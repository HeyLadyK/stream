// node --test test/   (no installs needed: Node 22 with its built-in SQLite)
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { fakeD1, SECRET, KEY, donation, order, post, ask, sign } from "./helpers.mjs";

const env = () => ({ DB: fakeD1(), FOURTHWALL_SECRET: SECRET, OVERLAY_KEY: KEY });

test("a correctly signed tip is kept, with only what the card needs", async () => {
  const e = env();
  const r = await post(worker, e, donation("ev1"));
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { ok: true, repeat: false });
  const j = await (await ask(worker, e, 0)).json();
  assert.equal(j.latest, 1);
  assert.equal(j.events.length, 1);
  const a = j.events[0];
  assert.equal(a.type, "tip"); assert.equal(a.name, "Moth Lantern"); assert.equal(a.message, "love the stream");
  assert.equal(a.amount, 5); assert.equal(a.currency, "USD");
  const stored = e.DB.raw.prepare("SELECT body FROM alerts").all().map(x => x.body).join(" ");
  assert.ok(!stored.includes("example.com"), "no email kept");
});

test("an order keeps the product and buyer's chosen name, never the address, last name, email or total", async () => {
  const e = env();
  assert.equal((await post(worker, e, order("ev2"))).status, 200);
  const a = (await (await ask(worker, e, 0)).json()).events[0];
  assert.equal(a.type, "order"); assert.equal(a.name, "Vhs Val"); assert.equal(a.product, "Heart Eyes Sticker");
  assert.equal(a.qty, 2); assert.equal(a.more, 1); assert.equal(a.picture, "https://imgproxy.fourthwall.com/abc.jpg");
  const stored = e.DB.raw.prepare("SELECT body FROM alerts").all().map(x => x.body).join(" ");
  for (const bad of ["Lastname", "Main St", "buyer@", "27.5", "F2LGPYCV", "00000"]) assert.ok(!stored.includes(bad), "kept " + bad);
});

test("wrong, missing or forged signatures are turned away and nothing is kept", async () => {
  const e = env();
  assert.equal((await post(worker, e, donation("x1"), { secret: "not-the-secret" })).status, 401);
  assert.equal((await post(worker, e, donation("x2"), { header: null })).status, 401);
  assert.equal((await post(worker, e, donation("x3"), { header: "bm90LWEtc2lnbmF0dXJl" })).status, 401);
  assert.equal((await post(worker, e, donation("x4"), { header: "%%%not base64%%%" })).status, 401);
  // a body changed after signing
  const body = JSON.stringify(donation("x5")); const sig = sign(body);
  const changed = body.replace("Moth Lantern", "Someone Else");
  assert.equal((await post(worker, e, changed, { header: sig })).status, 401);
  assert.equal((await (await ask(worker, e, -1)).json()).latest, 0);
  // and with no secret set in Cloudflare, nothing gets in
  const e2 = { ...env(), FOURTHWALL_SECRET: "" };
  assert.equal((await post(worker, e2, donation("x6"))).status, 401);
});

test("Fourthwall sending the same message again (a retry) shows once", async () => {
  const e = env();
  const first = await (await post(worker, e, donation("same"))).json();
  const again = await (await post(worker, e, donation("same"))).json();
  const third = await (await post(worker, e, donation("same"))).json();
  assert.equal(first.repeat, false); assert.equal(again.repeat, true); assert.equal(third.repeat, true);
  assert.equal((await (await ask(worker, e, 0)).json()).events.length, 1);
});

test("messages lose links and odd characters and are cut short; an email used as a name shows as anonymous", async () => {
  const e = env();
  const long = "this is a very long message ".repeat(20);
  await post(worker, e, donation("t1", { message: "check out https://spam.example/x and www.bad.site and buy.stuff.com/now ok\u202e\u0007", username: "me@mail.com" }));
  await post(worker, e, donation("t2", { message: long, username: "  Dot.com Dan  " }));
  await post(worker, e, donation("t3", { message: null, username: null, amounts: { total: { value: "abc" } } }));
  const ev = (await (await ask(worker, e, 0)).json()).events;
  assert.equal(ev[0].message, "check out and and ok"); assert.equal(ev[0].name, "");
  assert.ok(Array.from(ev[1].message).length <= 200 && ev[1].message.endsWith("\u2026"));
  assert.equal(ev[1].name, "Dan");
  assert.equal(ev[2].message, ""); assert.equal(ev[2].name, ""); assert.equal(ev[2].amount, null);
});

test("pictures are only kept from Fourthwall's own https addresses", async () => {
  const e = env();
  await post(worker, e, order("p1", { offers: [{ name: "Mug", primaryImage: { url: "http://imgproxy.fourthwall.com/a.jpg" }, variant: {} }] }));
  await post(worker, e, order("p2", { offers: [{ name: "Mug", primaryImage: { url: "https://evil.com/fourthwall.com.jpg" }, variant: {} }] }));
  await post(worker, e, order("p3", { offers: [{ name: "Mug", primaryImage: { url: "https://fourthwall.com.evil.net/a.jpg" }, variant: {} }] }));
  const ev = (await (await ask(worker, e, 0)).json()).events;
  assert.deepEqual(ev.map(x => x.picture), ["", "", ""]);
});

test("other Fourthwall messages (memberships, gifts) are accepted and ignored", async () => {
  const e = env();
  const r = await post(worker, e, { id: "m1", type: "SUBSCRIPTION_PURCHASED", data: { email: "x@y.z" } });
  assert.equal(r.status, 200); assert.equal((await r.json()).ignored, "SUBSCRIPTION_PURCHASED");
  assert.equal((await (await ask(worker, e, -1)).json()).latest, 0);
});

test("the overlay needs the right key; the first ask starts from now and replays nothing", async () => {
  const e = env();
  await post(worker, e, donation("k1")); await post(worker, e, donation("k2"));
  assert.equal((await ask(worker, e, 0, "wrong-key-here")).status, 401);
  assert.equal((await ask(worker, e, 0, "")).status, 401);
  const first = await (await ask(worker, e, -1)).json();
  assert.equal(first.latest, 2); assert.deepEqual(first.events, []);
  const r = await ask(worker, e, 1);
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
  assert.deepEqual((await r.json()).events.map(x => x.seq), [2]);
  const noKey = { ...env(), OVERLAY_KEY: "" };
  assert.equal((await ask(worker, noKey, 0)).status, 503);
});

test("big bodies, GETs to the receiver and unknown addresses are refused", async () => {
  const e = env();
  const big = JSON.stringify(donation("big", { message: "x".repeat(300000) }));
  assert.equal((await post(worker, e, big)).status, 413);
  assert.equal((await worker.fetch(new Request("https://a.workers.dev/fourthwall"), e)).status, 405);
  assert.equal((await worker.fetch(new Request("https://a.workers.dev/nope"), e)).status, 404);
  const home = await (await worker.fetch(new Request("https://a.workers.dev/"), e)).text();
  assert.match(home, /running/); assert.ok(!home.includes(SECRET) && !home.includes(KEY));
});

test("only the newest 200 alerts are kept", async () => {
  const e = env();
  for (let i = 0; i < 215; i++) await post(worker, e, donation("many" + i));
  const n = e.DB.raw.prepare("SELECT COUNT(*) AS n FROM alerts").get().n;
  assert.ok(n <= 201, "kept " + n);
  assert.equal((await (await ask(worker, e, -1)).json()).latest, 215);
});
