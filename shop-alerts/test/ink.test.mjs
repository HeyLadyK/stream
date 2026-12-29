// The ink bottle, through the Worker's real addresses with made-up Twitch messages: chat, Bits, subs, a full bottle, a pick, a new stream.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../src/index.js";
import { INK } from "../src/ink-config.js";
import { inkTick, forget, draw, tickets, listenSubs } from "../src/ink.js";
import { fakeD1, KEY, ask } from "./helpers.mjs";

const CID = "abc123clientid", CSECRET = "made-up-client-secret-0987654321", BASE = "https://alerts.example.workers.dev", ME = "1337";
const subSecret = createHmac("sha256", CSECRET).update("lady-k eventsub").digest("hex");
const MIN = 60000, DAY = 86400000;

async function set(t, { live = true, connected = true } = {}) {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-12-29T14:00:00Z") });
  const w = { live: null, eventsub: [], refuse: false, down: false }, real = globalThis.fetch;
  globalThis.fetch = async (u, o = {}) => { const p = new URL(u).pathname, res = (j, s = 200) => new Response(JSON.stringify(j), { status: s });
    if (p === "/oauth2/token") return res({ access_token: "app-1", expires_in: 5000000 });
    if (w.down) return res({}, 503);
    if (p === "/helix/streams") return res({ data: w.live ? [{ id: w.live.id, type: "live", started_at: new Date(w.live.started).toISOString() }] : [] });
    if (p === "/helix/eventsub/subscriptions") { w.eventsub.push(JSON.parse(o.body)); return res({ data: [{}] }, w.refuse ? 403 : 202); }
    return res({}, 404); };
  t.after(() => { globalThis.fetch = real; });
  const e = { DB: fakeD1(), FOURTHWALL_SECRET: "x".repeat(20), OVERLAY_KEY: KEY, TWITCH_CLIENT_ID: CID, TWITCH_CLIENT_SECRET: CSECRET };
  e.DB.raw.exec("CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)");
  if (connected) for (const [k, v] of [["twitch_channel", ME], ["origin", BASE], ["bot_hears", "yes"]]) e.DB.raw.prepare("INSERT INTO settings VALUES (?, ?)").run(k, v);
  const go = (path, o) => worker.fetch(new Request(BASE + path, o), e), state = async () => (await go("/bottle?key=" + KEY)).json();
  let n = 0; const later = ms => t.mock.timers.tick(ms);
  const send = async (type, event, kind = "notification") => { const raw = JSON.stringify({ subscription: { type, status: "enabled" }, event }), id = "m" + ++n, ts = new Date().toISOString();
    const r = await worker.fetch(new Request(BASE + "/twitch", { method: "POST", body: raw, headers: { "Twitch-Eventsub-Message-Id": id, "Twitch-Eventsub-Message-Timestamp": ts, "Twitch-Eventsub-Message-Type": kind,
      "Twitch-Eventsub-Message-Signature": "sha256=" + createHmac("sha256", subSecret).update(id + ts + raw).digest("hex") } }), e); assert.equal(r.status, 204); };
  const chat = (user, text = "morning", o = {}) => send("channel.chat.message", { broadcaster_user_id: ME, chatter_user_id: user, chatter_user_login: o.login || "u" + user, chatter_user_name: o.login || "U" + user, message_id: o.mid || "c" + ++n,
    message: { text, fragments: o.fragments || [{ type: "text", text }] }, badges: (o.badges || []).map(set_id => ({ set_id })), ...(o.bits ? { cheer: { bits: o.bits } } : {}), ...(o.from ? { source_broadcaster_user_id: o.from } : {}) });
  const cheer = (user, bits, words = "", mid) => chat(user, `Cheer${bits} ${words}`.trim(), { bits, mid, fragments: [{ type: "cheermote", text: "Cheer" + bits }, ...(words ? [{ type: "text", text: " " + words }] : [])] });
  const notice = (type, user, extra = {}, mid) => send("channel.chat.notification", { broadcaster_user_id: ME, chatter_user_id: user, chatter_user_login: user && "u" + user, chatter_user_name: user && "U" + user, chatter_is_anonymous: !user, message_id: mid || "n" + ++n, notice_type: type, ...extra });
  const boss = (text, mid) => chat(ME, text, { badges: ["broadcaster"], mid }), mod = text => chat("44", text, { badges: ["moderator"] });
  const start = (id = "s" + ++n) => { w.live = { id, started: Date.now() - 1000 }; later(MIN + 1); }, stop = () => { w.live = null; later(MIN + 1); };
  const newStream = () => { stop(); later(DAY); start(); };
  if (live) start();
  const inIt = async bottle => Object.fromEntries((await tickets(e, bottle)).map(x => [x.name, x.n]));
  const fill = async (drops = INK.size, user = "900") => { for (let k = 0; k < drops; k += 2) await notice("sub", user); };
  return { w, e, go, state, later, send, chat, cheer, notice, boss, mod, start, stop, newStream, inIt, fill, n: () => ++n };
}

test("chat adds one drop per person per stream, however much they say", async t => {
  const { chat, state, inIt } = await set(t);
  await chat("1"); await chat("1", "again"); await chat("1", "and again"); await chat("2");
  const s = await state(); assert.equal(s.on, true); assert.equal(s.level, 2); assert.equal(s.size, 40); assert.equal(s.people, 2); assert.equal(s.full, false); assert.equal(s.prizeText, "one sticker"); assert.equal(s.winner, null);
  assert.deepEqual(await inIt(1), { U1: 1, U2: 1 });
});
test("who and what doesn't count: Lady K, [Bot] lines, other bots, commands, menu numbers, a shared chat, a repeat from Twitch", async t => {
  const { chat, boss, state } = await set(t);
  await boss("hello all"); await boss("[Bot] Stickers are in the shop"); await chat("5", "hi", { login: "nightbot" }); await chat("6", "!lurk"); await chat("7", "2 5 8"); await chat("8", "hi", { from: "999" });
  assert.equal((await state()).level, 0); assert.equal((await state()).people, 0);
  await chat("9", "hi", { mid: "same" }); await chat("9", "hi", { mid: "same" }); assert.equal((await state()).level, 1);
});
test("a mod's chatting counts like anyone's", async t => { const { mod, state } = await set(t); await mod("hello"); assert.equal((await state()).level, 1); });
test("another stream: another drop and another entry, up to five entries; drops never stop", async t => {
  const { chat, newStream, state, inIt } = await set(t);
  for (let k = 1; k <= 7; k++) { await chat("1"); assert.equal((await state()).level, k); assert.equal((await inIt(1)).U1, Math.min(5, k)); await newStream(); }
});
test("Bits: a drop for each full 100, added up over the stream, and a splash for every cheer", async t => {
  const { cheer, state, newStream, inIt } = await set(t);
  await cheer("1", 50); let s = await state(); assert.equal(s.level, 0); assert.equal(s.cheers.length, 1);
  await cheer("1", 50); assert.equal((await state()).level, 1);
  await cheer("1", 250); assert.equal((await state()).level, 3); await cheer("1", 50); s = await state(); assert.equal(s.level, 4); assert.equal(s.cheers.length, 4);
  await cheer("2", 99); assert.equal((await state()).level, 4, "one person's odd Bits don't top up another's");
  assert.deepEqual(await inIt(1), { U1: 1, U2: 1 }, "in without chatting, one entry however many Bits");
  await newStream(); await cheer("1", 1); assert.equal((await state()).level, 4, "a new stream starts from nothing"); assert.equal((await inIt(1)).U1, 2);
});
test("Bits and words together: the chat drop, the Bits' drops, still one entry; Twitch sending it twice changes nothing", async t => {
  const { cheer, state, inIt } = await set(t);
  await cheer("1", 300, "love this", "x1"); await cheer("1", 300, "love this", "x1");
  const s = await state(); assert.equal(s.level, 4); assert.equal(s.cheers.length, 1); assert.deepEqual(await inIt(1), { U1: 1 });
});
test("subs: two drops each, one entry for the stream; gifts count for the giver only; many at once count once", async t => {
  const { notice, chat, state, inIt } = await set(t);
  await notice("sub", "1"); assert.equal((await state()).level, 2);
  await notice("resub", "2", {}, "r1"); await notice("resub", "2", {}, "r1"); assert.equal((await state()).level, 4);
  await notice("sub_gift", "3", { sub_gift: { recipient_user_id: "70", recipient_user_name: "Lucky", community_gift_id: null } }); assert.equal((await state()).level, 6);
  await notice("community_sub_gift", "3", { community_sub_gift: { id: "g", total: 5 } }); for (let k = 0; k < 5; k++) await notice("sub_gift", "3", { sub_gift: { recipient_user_id: "8" + k, community_gift_id: "g" } });
  assert.equal((await state()).level, 16); assert.deepEqual(await inIt(1), { U1: 1, U2: 1, U3: 1 });
  await chat("1"); assert.equal((await state()).level, 17, "a sub who also chats adds the chat drop"); assert.equal((await inIt(1)).U1, 1, "and still has one entry");
  await notice("raid", "5"); await notice("announcement", "5"); await notice("sub", ME); assert.equal((await state()).level, 17);
});
test("hidden gifts and cheers add drops and put nobody in the drawing", async t => {
  const { notice, state } = await set(t); await notice("community_sub_gift", null, { community_sub_gift: { id: "g", total: 3 } });
  const s = await state(); assert.equal(s.level, 6); assert.equal(s.people, 0);
});
test("at the cap of five, a stream, Bits and subs all still add drops", async t => {
  const { chat, cheer, notice, newStream, state, inIt } = await set(t);
  for (let k = 0; k < 5; k++) { await chat("1"); await newStream(); } assert.equal((await inIt(1)).U1, 5); assert.equal((await state()).level, 5);
  await chat("1"); assert.equal((await state()).level, 6); await cheer("1", 200); assert.equal((await state()).level, 8); await notice("sub", "1"); assert.equal((await state()).level, 10); assert.equal((await inIt(1)).U1, 5);
});
test("a Doodle Request Power-up counts its Bits, a sub's free doodle and Lady K's own don't, and the doodle still shows", async t => {
  const { send, state, e } = await set(t); const pu = (user, id, bits = 300) => send("channel.custom_power_up_redemption.add", { id, broadcaster_user_id: ME, user_id: user, user_login: "u" + user, user_name: "U" + user, user_input: "moth", custom_power_up: { title: "Doodle Request", bits } });
  await pu("1", "p1"); await pu("1", "p1"); await pu(ME, "p2"); const s = await state(); assert.equal(s.level, 3); assert.equal(s.people, 1); assert.equal((await (await ask(worker, e, 0)).json()).events.length, 2);
});
test("nothing counts off air; a hello in the first minute, before Twitch says she's live, counts once it does", async t => {
  const { chat, start, stop, state, later, w } = await set(t, { live: false });
  await chat("1"); assert.equal((await state()).level, 0); later(5 * MIN);
  w.live = null; await chat("2", "first!"); const heard = Date.now(); later(30000); w.live = { id: "s", started: heard - 5000 }; later(MIN);
  assert.equal((await state()).level, 1, "only the one who spoke after the stream began"); await stop(); await chat("3"); assert.equal((await state()).level, 1);
});
test("dropping out and coming back within half an hour is the same stream", async t => {
  const { chat, start, stop, state, later } = await set(t); await chat("1"); stop(); later(10 * MIN); start("other"); await chat("1"); assert.equal((await state()).level, 1);
  stop(); later(40 * MIN); start("third"); await chat("1"); assert.equal((await state()).level, 2);
});
test("a full bottle waits: nothing is picked, late chatters are still in, and new drops start the next one", async t => {
  const { chat, fill, state, later, inIt, e, boss } = await set(t);
  await chat("1"); await boss("!pickwinner"); assert.match((await state()).note.text, /isn't full yet: 1 of 40/); assert.equal((await state()).winner, null);
  await fill(40); let s = await state(); assert.equal(s.level, 40); assert.equal(s.full, true); later(3 * DAY); await inkTick(e); s = await state(); assert.equal(s.winner, null); assert.equal(s.bottle, 1);
  await chat("2"); assert.deepEqual(Object.keys(await inIt(1)).sort(), ["U1", "U2", "U900"]); assert.deepEqual(await inIt(2), { U2: 1 }); assert.equal((await state()).level, 40);
});
test("the pick: only Lady K or a mod, one winner, the sticker first, then the next bottle with its drops", async t => {
  const { chat, fill, state, boss, mod, n } = await set(t);
  await chat("1"); await fill(); await chat("2"); await chat("3", "!pickwinner"); assert.equal((await state()).winner, null, "a viewer can't");
  await boss("!pickwinner", "pick1"); await boss("!pickwinner", "pick1"); const s = await state();
  assert.ok(["U1", "U2", "U900"].includes(s.winner.name)); assert.equal(s.winner.id, "1.1"); assert.equal(s.winner.prizeText, "one sticker"); assert.equal(s.bottle, 2); assert.equal(s.level, 1, "the drop that came while it waited"); assert.equal(s.prizeText, "a live doodle", "one sticker a month");
  assert.equal(s.winner.names.length, 2); assert.ok(!s.winner.names.includes(s.winner.name)); assert.ok(!JSON.stringify(s).includes('"uid"'));
  await mod("!pickwinner"); assert.equal((await state()).winner.id, "1.1", "an empty next bottle can't be picked");
});
test("one sticker a month: the second bottle wins a doodle, and next month has a sticker again", async t => {
  const { fill, chat, state, boss, newStream, later } = await set(t); const seen = [];
  for (let k = 0; k < 2; k++) { await chat("1"); await fill(42); await boss("!pickwinner"); seen.push((await state()).winner.prize); await newStream(); }
  assert.deepEqual(seen, ["sticker", "doodle"]); later(3 * DAY); assert.equal((await state()).prize, "sticker");
});
test("picking again: somebody else, same prize, no second sticker used; claimed clears the names", async t => {
  const { chat, fill, state, boss, e, newStream } = await set(t); for (const u of ["1", "2", "3"]) await chat(u); await fill(38);
  await boss("!repick"); assert.match((await state()).note.text, /no unclaimed winner/); await boss("!pickwinner"); const won = new Set([(await state()).winner.name]);
  for (let k = 0; k < 3; k++) { await boss("!repick"); const x = (await state()).winner; assert.equal(x.prize, "sticker"); assert.ok(!won.has(x.name), "never the same person twice"); won.add(x.name); }
  await boss("!repick"); assert.match((await state()).note.text, /Nobody else/); assert.equal(e.DB.raw.prepare("SELECT COUNT(*) AS n FROM ink_picks WHERE prize='sticker'").get().n, 1);
  await boss("!claimed"); assert.equal((await state()).winner, null); const kept = () => JSON.stringify(e.DB.raw.prepare("SELECT * FROM ink_log WHERE kind <> 'said'").all()) + JSON.stringify(e.DB.raw.prepare("SELECT * FROM ink_picks").all());
  assert.ok(!/U1|U2|U3|U900/.test(kept()), "no names"); await chat("1"); assert.equal((await state()).level, 0, "still one drop a stream"); await newStream(); await state(); await inkTick(e); assert.ok(!/"uid":"[23]"/.test(kept()), "and no numbers after the next stream");
});
test("an unclaimed bottle's names go after 14 days", async t => {
  const { chat, fill, boss, state, later, e } = await set(t); await chat("1"); await fill(); await boss("!pickwinner"); later(13 * DAY); await inkTick(e); assert.ok((await state()).winner); later(2 * DAY); await inkTick(e); assert.equal((await state()).winner, null);
});
test("a bottle filled by hidden gifts alone waits for somebody to be in it", async t => {
  const { notice, boss, chat, state } = await set(t); await notice("community_sub_gift", null, { community_sub_gift: { id: "g", total: 20 } }); await boss("!pickwinner"); assert.match((await state()).note.text, /nobody is in the drawing/);
  await chat("1"); await boss("!pickwinner"); assert.equal((await state()).winner.name, "U1");
});
test("the draw follows the entries, and paying gives nobody more", async t => {
  const list = [{ uid: "a", n: 1 }, { uid: "b", n: 5 }, { uid: "c", n: 2 }]; assert.deepEqual([0, 1, 5, 6, 7].map(k => draw(list, () => k).uid), ["a", "b", "b", "c", "c"]);
  const got = { a: 0, b: 0, c: 0 }; for (let k = 0; k < 16000; k++) got[draw(list).uid]++; assert.ok(Math.abs(got.a - 2000) < 250 && Math.abs(got.b - 10000) < 400 && Math.abs(got.c - 4000) < 300, JSON.stringify(got));
  const { chat, cheer, notice, inIt } = await set(t); await chat("1"); await cheer("2", 3000); await notice("community_sub_gift", "3", { community_sub_gift: { id: "g", total: 2 } }); assert.deepEqual(await inIt(1), { U1: 1, U2: 1, U3: 1 });
});
test("switches: the whole bottle off and on, Bits off and on; off keeps nothing", async t => {
  const { chat, cheer, boss, state, e } = await set(t); await chat("1"); await boss("!bottle bits off"); await cheer("2", 500); let s = await state(); assert.equal(s.level, 1); assert.equal(s.bits, false); assert.equal(s.people, 1); assert.equal(s.cheers.length, 0);
  await cheer("2", 100, "hello"); assert.equal((await state()).level, 2, "their words still count"); await boss("!bottle bits on"); await cheer("3", 100); assert.equal((await state()).level, 3);
  await boss("!bottle off"); s = await state(); assert.deepEqual([s.on, s.note.text], [false, "The ink bottle is off"]); await chat("4"); await boss("!bottle on"); s = await state(); assert.equal(s.on, true); assert.equal(s.level, 3); assert.ok(!JSON.stringify(e.DB.raw.prepare("SELECT * FROM ink_wait").all()).includes("U4"));
  await boss("!bottle"); assert.match((await state()).note.text, /3 of 40 drops, 3 in the drawing/);
});
test("a restart of the Worker loses nothing and doubles nothing", async t => {
  const { chat, cheer, state, e } = await set(t); await chat("1"); await cheer("1", 60); forget(e); await chat("1"); await cheer("1", 60); assert.equal((await state()).level, 2);
});
test("two cheers and two picks at the same moment", async t => {
  const { cheer, chat, fill, boss, state, e } = await set(t); await chat("5"); await Promise.all([cheer("1", 60), cheer("1", 60), cheer("1", 80)]); assert.equal((await state()).level, 3);
  await fill(); await Promise.all([boss("!pickwinner"), boss("!pickwinner")]); assert.equal(e.DB.raw.prepare("SELECT COUNT(*) AS n FROM ink_picks").get().n, 1);
});
test("subs are asked for by themselves, with no press: once, again if Twitch says no, again if Twitch stops them", async t => {
  const { w, e, state, later, send, go } = await set(t); w.refuse = true; e.DB.raw.exec("DELETE FROM settings WHERE k IN ('ink_subs','ink_tried')"); w.eventsub.length = 0; forget(e);
  await state(); await state(); assert.equal(w.eventsub.length, 1); assert.match(await (await go("/")).text(), /Ink bottle: on\. Hears subs: no \(Twitch said 403\)/); later(5 * MIN); w.refuse = false; await inkTick(e); await inkTick(e); assert.equal(w.eventsub.length, 2);
  assert.deepEqual([w.eventsub[1].type, w.eventsub[1].condition], ["channel.chat.notification", { broadcaster_user_id: ME, user_id: ME }]); assert.match(await (await go("/")).text(), /Hears subs: yes/);
  await send("channel.chat.notification", {}, "revocation"); await state(); assert.equal(w.eventsub.length, 3);
});
test("the overlay's key guards it, it works before Twitch is connected, and a slip never stops chat, doodles or the bot", async t => {
  const { go, state, chat, e, send } = await set(t, { connected: false }); assert.equal((await go("/bottle?key=nope")).status, 401); assert.equal((await go("/bottle")).status, 401); assert.equal((await state()).level, 0);
  e.DB.raw.prepare("INSERT OR REPLACE INTO settings VALUES ('twitch_channel', ?)").run(ME); e.DB.raw.exec("DROP TABLE ink_log"); await chat("1"); await send("channel.custom_power_up_redemption.add", { id: "p9", broadcaster_user_id: ME, user_id: "1", user_name: "U1", custom_power_up: { title: "Doodle Request", bits: 300 } });
  assert.equal((await (await ask(worker, e, 0)).json()).events.length, 1);
});
test("asked again and again with nothing new, it reads next to nothing; anything new shows at once", async t => {
  const { chat, cheer, boss, state, later, e } = await set(t); for (let k = 0; k < 30; k++) await chat(String(100 + k)); later(6000); const first = await state();
  let big = 0; const real = e.DB.prepare; e.DB.prepare = sql => { if (/SUM\(drops\)|SUM\(entries\)/.test(sql)) big++; return real(sql); };
  for (let k = 0; k < 5; k++) { assert.deepEqual(await state(), first); later(6000); } assert.equal(big, 0); later(60000); await state(); assert.ok(big > 0);
  await chat("1"); assert.equal((await state()).level, 31); await cheer("1", 900); assert.equal((await state()).full, true); later(6000); await state(); await boss("!pickwinner"); assert.ok((await state()).winner); later(6000); await state(); await boss("!claimed"); assert.equal((await state()).winner, null); await boss("!bottle bits off"); assert.equal((await state()).bits, false);
});
