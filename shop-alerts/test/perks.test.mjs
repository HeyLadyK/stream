// Sub perks and the chat bot, against a pretend Twitch that keeps rewards, subs, redeems and chat.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../src/index.js";
import { tick } from "../src/bot.js";
import { month } from "../src/perks.js";
import { PERKS } from "../src/perks-config.js";
import { BOT as TALK } from "../src/bot-messages.js";
import { fakeD1, KEY, ask } from "./helpers.mjs";
const twitchLink = async r => r.headers.get("location") || ((await r.text()).match(/id="go" href="([^"]+)"/) || [])[1].replace(/&amp;/g, "&");

const CID = "abc123clientid", CSECRET = "made-up-client-secret-0987654321", BASE = "https://alerts.example.workers.dev";
const subSecret = createHmac("sha256", CSECRET).update("lady-k eventsub").digest("hex");
const ME = "1337";

function twitchWorld() {
  const w = { subs: {}, live: null, rewards: [], back: [], used: [], said: [], eventsub: [], who: { id: ME, login: "ladyk" }, down: false, expireOwner: false, refreshes: 0, calls: 0 };
  w.fetch = async (u, o = {}) => {
    w.calls++; const url = new URL(u), res = (j, s = 200) => new Response(s === 204 ? null : JSON.stringify(j), { status: s }), body = o.body ? String(o.body) : "";
    if (url.pathname === "/oauth2/token") {
      if (body.includes("refresh_token&") || body.includes("grant_type=refresh_token")) { w.refreshes++; w.expireOwner = false; return res({ access_token: "owner-2", refresh_token: "r-2", expires_in: 14000 }); }
      if (body.includes("authorization_code")) return res({ access_token: "sign-in", refresh_token: "r-1", expires_in: 14000, scope: ["bits:read", "channel:manage:redemptions", "channel:read:subscriptions", "channel:bot", "user:bot", "user:read:chat", "user:write:chat", ...(w.oldSignIn ? [] : ["moderator:read:followers"])] });
      return res({ access_token: "app-1", expires_in: 5000000 });
    }
    const tok = o.headers.authorization.slice(7), p = url.pathname.replace("/helix/", ""), q = url.searchParams, owner = tok === "sign-in" || tok === "owner-2";
    if (p === "users") return res({ data: [w.who] });
    if (w.expireOwner && tok === "sign-in") return res({ message: "Invalid OAuth token" }, 401);
    if (w.down) return res({}, 503);
    if (p === "subscriptions") { assert.ok(owner, "tiers need her token"); const id = q.get("user_id"); const d = id ? (w.subs[id] ? [{ user_id: id, tier: w.subs[id] }] : []) : Object.entries(w.subs).map(([user_id, tier]) => ({ user_id, tier })); return res({ data: d, pagination: {} }); }
    if (p === "channels/followers") { assert.ok(owner, "followers need her token"); assert.ok(!w.oldSignIn, "never asked without the permission"); assert.ok(q.get("user_id"), "one viewer at a time, never the list"); w.asked = (w.asked || 0) + 1; if (w.noFollowers) return res({}, 503); return res({ total: 9, data: (w.fans || []).includes(q.get("user_id")) ? [{ user_id: q.get("user_id") }] : [] }); }
    if (p === "streams") { assert.equal(tok, "app-1"); return res({ data: w.live ? [{ id: w.live.id, type: "live", started_at: new Date(w.live.started).toISOString() }] : [] }); }
    if (p === "channel_points/custom_rewards") { assert.ok(owner);
      if (o.method === "GET") return res({ data: w.rewards });
      if (o.method === "POST") { const b = JSON.parse(body); if (w.taken === b.title) return res({ message: "CREATE_CUSTOM_REWARD_DUPLICATE_REWARD" }, 400); const r = { id: "rw" + (w.rewards.length + 1), ...b }; w.rewards.push(r); return res({ data: [r] }); }
      if (o.method === "PATCH") { const r = w.rewards.find(x => x.id === q.get("id")); Object.assign(r, JSON.parse(body)); return res({ data: [r] }); } }
    if (p === "channel_points/custom_rewards/redemptions") { assert.ok(owner); const st = JSON.parse(body).status, rid = q.get("id"); if (w.wrongReward && w.wrongReward !== q.get("reward_id")) return res({}, 404); if (w.back.includes(rid) || w.used.includes(rid)) return res({}, 400); (st === "CANCELED" ? w.back : w.used).push(rid); return res({ data: [{ user_login: "u9", user_name: "U9" }] }); }
    if (p === "chat/messages") { assert.equal(tok, "app-1", "the bot badge needs the app's token"); const b = JSON.parse(body); assert.equal(b.sender_id, ME, "the bot posts from her account"); assert.ok(b.message.startsWith("[Bot] "), "every line starts with [Bot]"); w.said.push(b.message.slice(6)); return res({ data: [{ message_id: "x", is_sent: true }] }); }
    if (p === "eventsub/subscriptions") { const b = JSON.parse(body); w.eventsub.push(b); return res({ data: [{}] }, 202); }
    return res({}, 404);
  };
  return w;
}
// everything through the worker's real addresses, with the pretend Twitch in place of the internet
async function set(t, { made = true, on = true, old = false } = {}) {
  const w = twitchWorld(); w.oldSignIn = old; const real = globalThis.fetch; globalThis.fetch = w.fetch; t.after(() => { globalThis.fetch = real; });
  const e = { DB: fakeD1(), FOURTHWALL_SECRET: "x".repeat(20), OVERLAY_KEY: KEY, TWITCH_CLIENT_ID: CID, TWITCH_CLIENT_SECRET: CSECRET };
  const go = async (path, o) => worker.fetch(new Request(BASE + path, o), e);
  const signIn = async path => { const r = await go(path + "?key=" + KEY); const st = new URL(await twitchLink(r)).searchParams; const d = await go("/twitch/done?code=c0de&state=" + st.get("state")); return { scope: st.get("scope"), status: d.status, text: await d.text() }; };
  const press = async what => (await go("/perks", { method: "POST", body: new URLSearchParams({ key: KEY, do: what }) })).text();
  w.conn = await signIn("/twitch/connect");
  if (made) await press("make"); if (made && on) await press("on");
  const send = async (type, event) => { const raw = JSON.stringify({ subscription: { type }, event }), id = "m" + Math.random(), ts = new Date().toISOString();
    return worker.fetch(new Request(BASE + "/twitch", { method: "POST", body: raw, headers: { "Twitch-Eventsub-Message-Id": id, "Twitch-Eventsub-Message-Timestamp": ts, "Twitch-Eventsub-Message-Type": "notification",
      "Twitch-Eventsub-Message-Signature": "sha256=" + createHmac("sha256", subSecret).update(id + ts + raw).digest("hex") } }), e); };
  let n = 0;
  const redeem = async (title, user, text = "dagger, red", rid = "red-" + ++n) => { const rw = w.rewards.find(r => r.title === title) || { id: "hand-made", title }; const r = await send("channel.channel_points_custom_reward_redemption.add", { id: rid, broadcaster_user_id: ME, user_id: user, user_login: "u" + user, user_name: "U" + user, user_input: text, status: "unfulfilled", reward: { id: rw.id, title: rw.title, cost: rw.cost } }); assert.equal(r.status, 204); return rid; };
  const chat = (text, badges = [], user = "70") => send("channel.chat.message", { broadcaster_user_id: ME, chatter_user_id: user, message_id: "msg", message: { text }, badges: badges.map(set_id => ({ set_id, id: "1", info: "" })) });
  const cards = async () => (await (await ask(worker, e, 0)).json()).events;
  const past = (k, ms) => e.DB.raw.prepare("UPDATE settings SET v = ? WHERE k = ?").run(String(Date.now() - ms), k);
  return { w, e, go, press, redeem, chat, cards, signIn, past };
}
const SUBD = PERKS.rewards.subDoodle.title, SUBC = PERKS.rewards.subCustomize.title;
const HOUR = 3600000;

test("connecting: one sign-in, eight permissions, chat asked for as her, sign-in kept encrypted", async t => {
  const { w, e, go } = await set(t, { made: false });
  assert.equal(w.conn.scope, "bits:read channel:manage:redemptions channel:read:subscriptions channel:bot user:bot user:read:chat user:write:chat moderator:read:followers"); assert.equal(w.conn.status, 200);
  assert.match(w.conn.text, /Connected to Twitch/); assert.match(w.conn.text, /Chat, for the bot and !perks: coming to this Worker/);
  const c = w.eventsub.find(x => x.type === "channel.chat.message"); assert.deepEqual(c.condition, { broadcaster_user_id: ME, user_id: ME });
  assert.equal(e.DB.raw.prepare("SELECT v FROM settings WHERE k='bot_hears'").get().v, "yes");
  const kept = JSON.stringify(e.DB.raw.prepare("SELECT * FROM settings").all()); for (const s of ["sign-in", "r-1", "app-1"]) assert.ok(!kept.includes(s), s);
  assert.equal(w.rewards.length, 0, "connecting makes no rewards");
  assert.equal((await go("/twitch/connect-bot?key=" + KEY)).status, 404, "no second account to connect");
});
test("her own [Bot] lines don't count as chatting and never answer themselves; her own typing does", async t => {
  const { w, e, chat } = await set(t);
  const last = () => (e.DB.raw.prepare("SELECT v FROM settings WHERE k='last_chat'").get() || {}).v;
  await chat("[Bot] Subs get 10% off the shop. Type !perks for the rest.", ["broadcaster"], ME); assert.equal(last(), undefined);
  await chat("[bot] !perks", ["broadcaster"], ME); assert.equal(w.said.length, 0);
  await chat("!perks", ["broadcaster"], ME); assert.deepEqual(w.said, [PERKS.perksLine]); assert.ok(last());
});
test("looking at the page changes nothing; the button makes four rewards, switched off, once", async t => {
  const { w, go, press } = await set(t, { made: false });
  assert.equal((await go("/perks?key=nope")).status, 401); const p = await (await go("/perks?key=" + KEY)).text();
  assert.equal(w.rewards.length, 0); for (const r of Object.values(PERKS.rewards)) assert.ok(p.includes(r.title));
  await press("make"); await press("make"); assert.equal(w.rewards.length, 4); assert.ok(w.rewards.every(r => r.is_enabled === false));
  await press("on"); assert.deepEqual(w.rewards.map(r => r.is_enabled), [false, false, true, true]);
  await press("dudes-on"); assert.ok(w.rewards.every(r => r.is_enabled)); await press("off"); assert.deepEqual(w.rewards.map(r => r.is_enabled), [true, true, false, false]);
});
test("rewards made before the pick menu: the button takes the text box off and changes nothing else", async t => {
  const { w, go, press } = await set(t, { made: false }); await press("make"); const [c, , sc, d] = w.rewards;
  for (const r of [c, sc]) Object.assign(r, { is_user_input_required: true, prompt: "Type the body", should_redemptions_skip_request_queue: r === c }); c.cost = 350; c.is_enabled = true; const others = JSON.stringify([w.rewards[1], d]);
  const page = await (await go("/perks?key=" + KEY)).text(); assert.match(page, /Update the rewards/); assert.equal(c.is_user_input_required, true, "looking changes nothing");
  const said = await press("make"); assert.match(said, /Customize my dude: updated/); assert.match(said, /Grow my dude: already made/); assert.equal(w.rewards.length, 4);
  assert.deepEqual([c.is_user_input_required, c.should_redemptions_skip_request_queue, c.cost, c.is_enabled, sc.is_user_input_required, sc.is_enabled], [false, false, 350, true, false, false]);
  assert.equal(JSON.stringify([w.rewards[1], d]), others); assert.equal(d.is_user_input_required, true, "a free doodle still says what to draw");
  assert.match(await press("make"), /Customize my dude: already made/); assert.ok(!/1,?000/.test(page), "the 1,000 one isn't on the page yet");
});
test("a pick menu that closes: picks tick the redeem off, nothing picked gives the points back, once", async t => {
  const { w, go } = await set(t); const used = (body, key = KEY) => go("/used?key=" + key, { method: "POST", body: JSON.stringify(body) }), what = async b => (await (await used(b)).json()).result;
  w.wrongReward = w.rewards[0].id;
  assert.equal((await used({ id: "redeem-0001", picked: false }, "nope")).status, 401); assert.equal((await go("/used?key=" + KEY)).status, 405); assert.equal((await go("/used?key=" + KEY, { method: "POST", body: "{" })).status, 400); assert.deepEqual([w.back, w.used], [[], []]);
  assert.equal(await what({ id: "redeem-0001", picked: true }), "used"); assert.equal(await what({ id: "redeem-0001", picked: false }), "nothing to do"); assert.deepEqual(w.used, ["redeem-0001"]); assert.equal(w.said.length, 0);
  assert.equal(await what({ id: "redeem-0002", picked: false }), "given back"); assert.equal(await what({ id: "redeem-0002", picked: false }), "nothing to do"); assert.deepEqual(w.back, ["redeem-0002"]); assert.deepEqual(w.said, ["@U9 " + PERKS.say.noPick]);
  assert.equal(await what({ id: "../x", picked: true }), "no id"); assert.equal(await what({ picked: true }), "no id");
});
const CUST = PERKS.rewards.customize.title, GROW = PERKS.rewards.grow.title;
test("dudes are for followers: the page is told, a redeem from someone who doesn't follow gives the points back", async t => {
  const { w, go, e, redeem, cards, chat } = await set(t); w.fans = ["11"]; w.subs = { 22: "1000" };
  const dude = async id => (await go("/dude?key=" + KEY + "&id=" + id)).json();
  assert.equal((await go("/dude?key=nope&id=11")).status, 401); assert.deepEqual(await dude("11"), { follows: true, customize: false }); assert.deepEqual(await dude("33"), { follows: false, customize: false }); assert.equal((await dude(ME)).follows, true); assert.equal((await dude("x;1")).follows, null);
  const n = w.asked; await dude("11"); await dude("33"); assert.equal(w.asked, n, "answers are remembered for a bit");
  await chat("hello", ["moderator"], "44");
  await redeem(CUST, "11", ""); await redeem(CUST, "22", ""); await redeem(CUST, "44", ""); await redeem(CUST, ME, ""); assert.equal((await cards()).length, 4, "followers, subs, mods and her"); assert.equal(w.back.length, 0);
  const no = await redeem(CUST, "33", ""), no2 = await redeem(GROW, "33", ""); assert.equal((await cards()).length, 4); assert.deepEqual(w.back, [no, no2]); assert.equal(w.said.at(-1), "@U33 " + PERKS.say.notFollower);
  const g = await redeem(GROW, "11", ""); assert.deepEqual(w.used, [g], "a grow that counts is ticked off"); assert.equal((await cards()).length, 5);
  const kept = JSON.stringify(e.DB.raw.prepare("SELECT * FROM settings").all()); assert.ok(!/"(11|33)"/.test(kept), "nothing about who follows is written down");
  w.noFollowers = true; await redeem(CUST, "55", ""); assert.equal((await cards()).length, 6, "Twitch down: it counts"); assert.equal((await dude("55")).follows, null);
});
test("before she signs in again: nothing is refused, and the page says what's missing", async t => {
  const { w, go, press, redeem, cards, signIn } = await set(t, { old: true }); w.fans = [];
  const page = async () => (await go("/perks?key=" + KEY)).text(); let p = await page(); assert.match(p, /followers only: not yet/); assert.match(p, /connect\?key=/); assert.match(p, /connected\. Subs right now/); assert.match(p, /Turn the sub perks off/);
  assert.equal((await (await go("/dude?key=" + KEY + "&id=33")).json()).follows, null); await redeem(CUST, "33", ""); assert.equal((await cards()).length, 1);
  w.oldSignIn = false; await signIn("/twitch/connect"); p = await page(); assert.match(p, /followers only: on/); assert.equal(w.rewards.length, 4, "her rewards stay"); await redeem(CUST, "33", ""); assert.equal((await cards()).length, 1);
  await press("dudes-on"); assert.equal((await (await go("/dude?key=" + KEY + "&id=33")).json()).customize, true, "the button counts right away");
});
test("the Doodle Dudes line starts on (Lady K okayed it Dec 29), with a button to turn it off", async t => {
  const { go } = await set(t); const m = TALK.messages.find(x => x.id === "dudes"); assert.equal(m.on, true); const p = await (await go("/perks?key=" + KEY)).text(); assert.match(p, /msg-off-dudes/); assert.ok(p.includes(m.text));
});
test("a reward already made by hand is reported, not duplicated", async t => {
  const { w, press } = await set(t, { made: false }); w.taken = PERKS.rewards.grow.title; assert.match(await press("make"), /Grow my dude: not made \(a reward with that name/);
});
test("free customize: any sub gets it and the point back; a non-sub gets the point back and a line in chat", async t => {
  const { w, redeem, cards } = await set(t); w.subs = { 1: "1000", 2: "2000" };
  const a = await redeem(SUBC, "1", "banana"), b = await redeem(SUBC, "9", "banana"), c = await redeem(SUBC, "1", "coffin");
  const got = await cards(); assert.deepEqual(got.map(x => [x.type, x.title, x.name, x.message]), [["redeem", "Customize my dude", "U1", "banana"], ["redeem", "Customize my dude", "U1", "coffin"]]);
  assert.deepEqual(w.back, [a, b, c]); assert.deepEqual(w.said, ["@U9 " + PERKS.say.notSub]);
});
test("Tier 2: one free doodle a month. Tier 1 and non-subs: none", async t => {
  const { w, redeem, cards, e } = await set(t); w.subs = { 1: "1000", 2: "2000" }; w.live = { id: "s1", started: Date.now() - HOUR };
  await redeem(SUBD, "2"); await redeem(SUBD, "2"); await redeem(SUBD, "1"); await redeem(SUBD, "9");
  let got = await cards(); assert.equal(got.length, 1); assert.equal(got[0].type, "powerup"); assert.equal(got[0].title, "Doodle Request"); assert.equal(got[0].free, true); assert.equal(got[0].message, "dagger, red");
  assert.equal(w.back.length, 4); assert.deepEqual(w.said, ["@U2 " + PERKS.say.usedMonth, "@U1 " + PERKS.say.tierOnly, "@U9 " + PERKS.say.tierOnly]);
  w.live = { id: "s2", started: Date.now() }; await redeem(SUBD, "2"); assert.equal((await cards()).length, 1, "a new stream doesn't give a Tier 2 another");
  e.DB.raw.exec("UPDATE free_doodles SET period = 'month 2020-01'"); await redeem(SUBD, "2"); assert.equal((await cards()).length, 2, "a new month does");
  assert.ok(!JSON.stringify(e.DB.raw.prepare("SELECT * FROM free_doodles").all()).includes('"2"'), "no plain viewer number kept");
});
test("Tier 3: one a stream, also when the stream drops and comes back", async t => {
  const { w, redeem, cards, e } = await set(t); w.subs = { 3: "3000" }; w.live = { id: "s1", started: Date.now() - HOUR };
  await redeem(SUBD, "3"); await redeem(SUBD, "3"); assert.equal((await cards()).length, 1); assert.equal(w.said[0], "@U3 " + PERKS.say.usedStream);
  w.live = { id: "s1b", started: Date.now() }; await redeem(SUBD, "3"); assert.equal((await cards()).length, 1);
  e.DB.raw.exec(`UPDATE free_doodles SET at = ${Date.now() - 20 * HOUR}`); w.live = { id: "s2", started: Date.now() }; await redeem(SUBD, "3"); assert.equal((await cards()).length, 2);
});
test("the same redeem sent twice by Twitch is one doodle, and two at once can't both win", async t => {
  const { w, redeem, cards } = await set(t); w.subs = { 2: "2000", 22: "2000" }; w.live = { id: "s1", started: Date.now() - HOUR };
  await redeem(SUBD, "2", "moth", "same"); await redeem(SUBD, "2", "moth", "same"); assert.equal((await cards()).length, 1); assert.equal(w.said.length, 0);
  await Promise.all([redeem(SUBD, "22", "a", "p1"), redeem(SUBD, "22", "b", "p2")]); assert.equal((await cards()).length, 2);
});
test("off the air, or when Twitch doesn't answer, the point goes back and the doodle isn't used up", async t => {
  const { w, redeem, cards } = await set(t); w.subs = { 2: "2000" };
  await redeem(SUBD, "2"); assert.equal(w.said[0], "@U2 " + PERKS.say.notLive); w.live = { id: "s1", started: Date.now() }; await redeem(SUBD, "2"); assert.equal((await cards()).length, 1);
  w.down = true; await redeem(SUBC, "2"); assert.equal((await cards()).length, 1);
});
test("a limit on free doodles per stream keeps the viewer's doodle for next time", async t => {
  const { w, redeem, cards } = await set(t); const was = PERKS.maxFreeDoodles; assert.equal(was, 3); PERKS.maxFreeDoodles = 1; t.after(() => { PERKS.maxFreeDoodles = was; });
  w.subs = { 2: "2000", 3: "3000" }; w.live = { id: "s1", started: Date.now() }; await redeem(SUBD, "3"); await redeem(SUBD, "2");
  assert.equal(w.said[0], "@U2 " + PERKS.say.full); w.live = { id: "s2", started: Date.now() }; await redeem(SUBD, "2"); assert.equal((await cards()).length, 2);
});
test("paid dude rewards pass straight through and keep their points; Lady K's own try always works", async t => {
  const { w, redeem, cards } = await set(t); w.fans = ["9"]; await redeem(PERKS.rewards.customize.title, "9", "banana"); assert.equal(w.back.length, 0);
  await redeem(SUBD, ME); await redeem(SUBD, ME); const got = await cards(); assert.equal(got.length, 3); assert.equal(got[1].test, true);
});
test("her sign-in renews itself when it runs out", async t => {
  const { w, redeem, cards } = await set(t); w.subs = { 1: "1000" }; w.expireOwner = true; await redeem(SUBC, "1"); assert.equal(w.refreshes, 1); assert.equal((await cards()).length, 1);
});
test("!perks: quiet for viewers until it's on, always answered for her and mods, not more than every 30 seconds", async t => {
  const { w, chat, press, past } = await set(t, { on: false });
  await chat("!perks"); assert.equal(w.said.length, 0); await chat("!perks", ["moderator"]); assert.deepEqual(w.said, [PERKS.perksLine]);
  await press("on"); await chat("!perks"); assert.equal(w.said.length, 1); past("last_answer", 31000); await chat("!perks please"); await chat("what perks"); await chat("[Bot] !perks", ["broadcaster"], ME); assert.equal(w.said.length, 2);
});
const heard = e => e.DB.raw.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('last_chat', ?)").run(String(Date.now()));
test("the bot's messages: only when on, live, 10 minutes in, 15 minutes apart; a quiet chat gets one an hour", async t => {
  const { w, e, press, past } = await set(t); const run = () => tick(e);
  w.live = { id: "s1", started: Date.now() - 5 * 60000 }; assert.equal(await run(), "messages are off", "the sub perks being on doesn't start them"); await press("bot-on");
  w.live = null; assert.equal(await run(), "not live"); w.live = { id: "s1", started: Date.now() - 5 * 60000 }; assert.equal(await run(), "just started");
  w.down = true; w.live.started -= 20 * 60000; assert.equal(await run(), "no answer from Twitch"); w.down = false;
  assert.equal(await run(), "posted into a quiet chat", "nobody has said a word yet: the first one still goes out 10 minutes in");
  assert.equal(await run(), "too soon"); past("last_post", 16 * 60000); assert.equal(await run(), "quiet chat", "still nobody: it waits for the hour");
  heard(e); assert.equal(await run(), "posted", "somebody chatted: back to every 15 minutes");
  past("last_post", 15 * 60000); past("last_chat", 20 * 60000); assert.equal(await run(), "quiet chat"); past("last_post", 60 * 60000); past("last_chat", 70 * 60000); assert.equal(await run(), "posted into a quiet chat");
  assert.equal(w.said.length, 3); past("last_post", 30 * 60000); assert.equal(await run(), "quiet chat", "never two quiet ones within the hour");
  await press("bot-off"); past("last_post", 60 * 60000); heard(e); assert.equal(await run(), "messages are off");
});
test("each look is saved, and /perks says it in plain words", async t => {
  const { w, e, press, past } = await set(t); w.live = { id: "s1", started: Date.now() - 30 * 60000 }; await tick(e);
  const perks = async () => (await (await worker.fetch(new Request(BASE + "/perks?key=" + KEY), e, { waitUntil() {} })).text()).replace(/&#39;|&apos;/g, "'");
  assert.match(await perks(), /Last look \(.+ Pacific\): the bot.s messages are off/); assert.match(await perks(), /hasn.t posted a message yet/);
  await press("bot-on"); await tick(e); assert.match(await perks(), /it posted a message \(nobody had chatted/); assert.match(await perks(), /last message went out/);
  past("last_post", 16 * 60000); await tick(e); assert.match(await perks(), /nobody had chatted since its last message, so it waits 60 minutes/);
});
test("the bot's messages take turns, skip what's off, and each has its own button", async t => {
  const { w, e, press, past } = await set(t, { on: false }); w.live = { id: "s1", started: Date.now() - HOUR }; const line = id => TALK.messages.find(m => m.id === id);
  await press("bot-on"); const go = async () => { past("last_post", 16 * 60000); heard(e); return tick(e); };
  heard(e); await tick(e); await go(); await go(); await go();
  assert.deepEqual(w.said, [line("socials").text, line("shop").text, line("subs").text, line("dudes").text], "tips and Doodle Slots start off");
  await press("msg-on-tips"); await press("msg-off-shop"); await press("msg-on-slots"); w.said.length = 0; await go(); await go(); await go(); await go();
  assert.deepEqual(w.said, [line("socials").text, line("tips").text, line("subs").text, line("slots").text]);
  for (const m of TALK.messages) await press("msg-off-" + m.id); assert.equal(await go(), "every message is off"); assert.equal(w.said.length, 4);
});
test("the subs message points to !perks only once the perks are on", async t => {
  const { w, e, press, past } = await set(t, { on: false }); w.live = { id: "s1", started: Date.now() - HOUR }; const subs = TALK.messages.find(m => m.id === "subs");
  for (const m of TALK.messages) if (m.id !== "subs") await press("msg-off-" + m.id);
  await press("bot-on"); heard(e); await tick(e); await press("on"); past("last_post", 16 * 60000); heard(e); await tick(e); assert.deepEqual(w.said, [subs.text, subs.withPerks]); assert.doesNotMatch(subs.text, /!perks/);
});
test("what the bot says fits Twitch's 500 characters, and months turn over on her clock", () => {
  for (const r of Object.values(PERKS.rewards)) assert.ok(r.prompt.length <= 200 && r.title.length <= 45, r.title);   // Twitch's limits
  for (const s of [PERKS.perksLine, ...Object.values(PERKS.say), ...TALK.messages.flatMap(m => [m.text, m.withPerks || ""])]) assert.ok(s.length < 470);
  assert.equal(month(Date.parse("2027-01-01T07:59:00Z")), "2026-12"); assert.equal(month(Date.parse("2027-01-01T08:01:00Z")), "2027-01");
});
