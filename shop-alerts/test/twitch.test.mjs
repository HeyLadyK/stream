// Twitch Power-ups: made-up EventSub messages signed the way Twitch signs them.
import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../src/index.js";
import { done } from "../src/twitch.js";
import { fakeD1, KEY, ask } from "./helpers.mjs";
const twitchLink = async r => r.headers.get("location") || ((await r.text()).match(/id="go" href="([^"]+)"/) || [])[1].replace(/&amp;/g, "&");

const CID = "abc123clientid", CSECRET = "made-up-client-secret-0987654321";
const env = () => ({ DB: fakeD1(), FOURTHWALL_SECRET: "x".repeat(20), OVERLAY_KEY: KEY, TWITCH_CLIENT_ID: CID, TWITCH_CLIENT_SECRET: CSECRET });
const subSecret = createHmac("sha256", CSECRET).update("lady-k eventsub").digest("hex");
const BASE = "https://alerts.example.workers.dev";

function twitch(e, kind, body, { id = "msg-" + Math.random(), ts = new Date().toISOString().replace("Z", "123456Z"), secret = subSecret, sig } = {}) {
  const raw = JSON.stringify(body);
  const s = sig ?? "sha256=" + createHmac("sha256", secret).update(id + ts + raw).digest("hex");
  return worker.fetch(new Request(BASE + "/twitch", { method: "POST", body: raw, headers: {
    "Twitch-Eventsub-Message-Id": id, "Twitch-Eventsub-Message-Timestamp": ts, "Twitch-Eventsub-Message-Signature": s,
    "Twitch-Eventsub-Message-Type": kind, "content-type": "application/json" } }), e);
}
const powerUp = (rid, extra = {}) => ({
  subscription: { id: "sub1", type: "channel.custom_power_up_redemption.add", version: "1", status: "enabled" },
  event: { id: rid, broadcaster_user_id: "1337", broadcaster_user_login: "ladyk", broadcaster_user_name: "LadyK",
    user_id: "9001", user_login: "moth_lantern", user_name: "Moth_Lantern", user_input: "dagger, red", status: "fulfilled",
    custom_power_up: { id: "pu1", title: "Doodle Request", bits: 300, prompt: "Name one thing and one color" }, redeemed_at: new Date().toISOString(), ...extra } });

test("Twitch's address check gets the challenge back as plain text", async () => {
  const e = env();
  const r = await twitch(e, "webhook_callback_verification", { challenge: "pogchamp-kappa-123", subscription: { type: "channel.custom_power_up_redemption.add" } });
  assert.equal(r.status, 200); assert.equal(await r.text(), "pogchamp-kappa-123");
  assert.equal(r.headers.get("content-type"), "text/plain");
});

test("a Doodle Request Power-up is kept with only the name, the words and which Power-up", async () => {
  const e = env();
  assert.equal((await twitch(e, "notification", powerUp("red-1"))).status, 204);
  const a = (await (await ask(worker, e, 0)).json()).events[0];
  assert.equal(a.type, "powerup"); assert.equal(a.title, "Doodle Request"); assert.equal(a.bits, 300);
  assert.equal(a.name, "Moth_Lantern"); assert.equal(a.message, "dagger, red"); assert.equal(a.id, "red-1");
  const stored = e.DB.raw.prepare("SELECT body FROM alerts").all().map(x => x.body).join(" ");
  for (const bad of ["9001", "moth_lantern", "1337"]) assert.ok(!stored.includes(bad), "kept " + bad);
});

test("the same redemption sent twice (Twitch retries) is kept once", async () => {
  const e = env();
  await twitch(e, "notification", powerUp("same-1"), { id: "m1" });
  await twitch(e, "notification", powerUp("same-1"), { id: "m2" });
  assert.equal((await (await ask(worker, e, 0)).json()).latest, 1);
});

test("forged, wrong-secret, changed and old messages are turned away", async () => {
  const e = env();
  assert.equal((await twitch(e, "notification", powerUp("f1"), { secret: "not-the-secret-at-all" })).status, 403);
  assert.equal((await twitch(e, "notification", powerUp("f2"), { sig: "sha256=" + "0".repeat(64) })).status, 403);
  assert.equal((await twitch(e, "notification", powerUp("f3"), { sig: "" })).status, 403);
  assert.equal((await twitch(e, "notification", powerUp("f4"), { ts: new Date(Date.now() - 11 * 60000).toISOString() })).status, 403);
  assert.equal((await (await ask(worker, e, -1)).json()).latest, 0);
});

test("links and odd characters are taken out of what the viewer typed", async () => {
  const e = env();
  await twitch(e, "notification", powerUp("l1", { user_input: "snake www.badsite.com \u202e rose", user_name: "a@b.com" }));
  const a = (await (await ask(worker, e, 0)).json()).events[0];
  assert.equal(a.message, "snake rose"); assert.equal(a.name, "");
});

test("once connected, Power-ups from any other channel are ignored", async () => {
  const e = env();
  e.DB.raw.exec("CREATE TABLE settings (k TEXT PRIMARY KEY, v TEXT NOT NULL); INSERT INTO settings VALUES ('twitch_channel', '4242')");
  await twitch(e, "notification", powerUp("o1"));
  assert.equal((await (await ask(worker, e, -1)).json()).latest, 0);
});

test("Twitch stopping the subscription shows on the Worker's page", async () => {
  const e = env();
  await twitch(e, "revocation", { subscription: { type: "channel.custom_power_up_redemption.add", status: "authorization_revoked" } });
  const page = await (await worker.fetch(new Request(BASE + "/"), e)).text();
  assert.match(page, /Twitch app set: yes/);
});

test("connect needs the overlay key, then sends Lady K to Twitch asking for only the eight permissions it uses", async () => {
  const e = env();
  assert.equal((await worker.fetch(new Request(BASE + "/twitch/connect?key=nope"), e)).status, 401);
  const r = await worker.fetch(new Request(BASE + "/twitch/connect?key=" + KEY), e);
  assert.equal(r.status, 200);
  const html = await r.clone().text();
  for (const s of ["bits:read", "channel:manage:redemptions", "channel:read:subscriptions", "channel:bot", "encrypted", "Disconnect"]) assert.ok(html.includes(s), "page explains " + s);
  const to = new URL(await twitchLink(r));
  assert.equal(to.origin + to.pathname, "https://id.twitch.tv/oauth2/authorize");
  assert.equal(to.searchParams.get("scope"), "bits:read channel:manage:redemptions channel:read:subscriptions channel:bot user:bot user:read:chat user:write:chat moderator:read:followers"); assert.equal(to.searchParams.get("client_id"), CID);
  assert.equal(to.searchParams.get("redirect_uri"), BASE + "/twitch/done");
});

test("coming back from Twitch signs up for Power-ups with the app's token and keeps her sign-in only encrypted", async () => {
  const e = env();
  const st = new URL(await twitchLink(await worker.fetch(new Request(BASE + "/twitch/connect?key=" + KEY), e))).searchParams.get("state");
  const calls = [];
  const f = async (u, o = {}) => {
    calls.push({ u, o });
    const res = (j, s = 200) => new Response(JSON.stringify(j), { status: s });
    if (u.endsWith("/oauth2/token") && String(o.body).includes("authorization_code")) return res({ access_token: "user-token-xyz", refresh_token: "refresh-token-xyz", expires_in: 14000, scope: ["bits:read"] });
    if (u.endsWith("/oauth2/token")) return res({ access_token: "app-token-abc" });
    if (u.endsWith("/helix/users")) return res({ data: [{ id: "1337", login: "ladyk" }] });
    if (u.endsWith("/eventsub/subscriptions")) return res({ data: [{}] }, 202);
    return res({}, 404);
  };
  const r = await done(new URL(BASE + "/twitch/done?code=c0de&state=" + st), e, f);
  assert.equal(r.status, 200); assert.match(await r.text(), /Connected to Twitch/);
  const sub = calls.find(c => c.u.endsWith("/eventsub/subscriptions"));
  assert.equal(sub.o.headers.authorization, "Bearer app-token-abc");
  const b = JSON.parse(sub.o.body);
  assert.equal(b.type, "channel.custom_power_up_redemption.add"); assert.equal(b.condition.broadcaster_user_id, "1337");
  assert.equal(b.transport.callback, BASE + "/twitch"); assert.equal(b.transport.secret, subSecret);
  const kept = JSON.stringify(e.DB.raw.prepare("SELECT * FROM settings").all());
  for (const t of ["user-token-xyz", "refresh-token-xyz", "app-token-abc"]) assert.ok(!kept.includes(t), t + " kept in the open"); assert.ok(kept.includes("1337"));
});

test("if Twitch refuses the channel point subscription, Doodle Request still connects and the page says which", async () => {
  const e = env();
  const st = new URL(await twitchLink(await worker.fetch(new Request(BASE + "/twitch/connect?key=" + KEY), e))).searchParams.get("state");
  const f = async (u, o = {}) => {
    const res = (j, s = 200) => new Response(JSON.stringify(j), { status: s });
    if (u.endsWith("/oauth2/token")) return res({ access_token: "tok", refresh_token: "ref", expires_in: 14000, scope: ["bits:read"] });
    if (u.endsWith("/helix/users")) return res({ data: [{ id: "1337", login: "ladyk" }] });
    if (u.endsWith("/eventsub/subscriptions")) return JSON.parse(o.body).type.startsWith("channel.custom_power_up") ? res({ data: [{}] }, 202) : res({ message: "missing scope" }, 403);
    return res({}, 404);
  };
  const r = await done(new URL(BASE + "/twitch/done?code=c0de&state=" + st), e, f);
  const html = await r.text();
  assert.equal(r.status, 200); assert.match(html, /Partly connected/); assert.match(html, /Power-ups: coming to this Worker/); assert.match(html, /Channel point rewards: Twitch said 403/);
});

test("a made-up or stale return from Twitch is turned away", async () => {
  const e = env();
  const r = await done(new URL(BASE + "/twitch/done?code=c0de&state=abc.def"), e, async () => { throw new Error("should not call Twitch"); });
  assert.equal(r.status, 400);
});
