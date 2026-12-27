// The whole path with a real network connection: Fourthwall-style message -> Worker -> the overlay's shop.js.
// The Worker runs inside a small local web server here; shop.js asks it the same way the overlay does in OBS.
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createRequire } from "node:module";
import worker from "../src/index.js";
import { fakeD1, SECRET, KEY, donation, order, sign } from "./helpers.mjs";
const shop = createRequire(import.meta.url)("../../shop.js");
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve(env, port = 0) {
  const server = http.createServer(async (req, res) => {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const r = await worker.fetch(new Request("http://127.0.0.1" + req.url, { method: req.method, headers: req.headers, body: req.method === "GET" ? undefined : body }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(Buffer.from(await r.arrayBuffer()));
  });
  return new Promise(ok => server.listen(port, "127.0.0.1", () => ok(server)));
}
const stop = s => new Promise(ok => { s.closeAllConnections(); s.close(() => ok()); });
async function send(port, ev, secret = SECRET) {
  const body = JSON.stringify(ev);
  const r = await fetch(`http://127.0.0.1:${port}/fourthwall`, { method: "POST", headers: { "content-type": "application/json", "x-fourthwall-hmac-sha256": sign(body, secret) }, body });
  return r.status;
}
async function until(fn, ms = 8000) { const end = Date.now() + ms; while (Date.now() < end) { if (fn()) return true; await sleep(50); } return false; }

test("tips and orders reach the overlay once each, nothing old is replayed, and a dropped connection catches up", async () => {
  const env = { DB: fakeD1(), FOURTHWALL_SECRET: SECRET, OVERLAY_KEY: KEY };
  let server = await serve(env); const port = server.address().port;
  assert.equal(await send(port, donation("before-start")), 200);   // sent before the overlay opened: must not pop up

  const got = [], states = [];
  const c = shop.start({ base: `http://127.0.0.1:${port}/`, key: KEY, everySeconds: 2, onAlert: a => got.push(a), onState: s => states.push(s) });
  assert.ok(await until(() => states.includes("connected")), "connected");
  assert.equal(c.after, 1);

  assert.equal(await send(port, donation("tip-1")), 200);
  assert.equal(await send(port, donation("tip-1")), 200);          // Fourthwall retrying the same tip
  assert.equal(await send(port, order("order-1")), 200);
  assert.equal(await send(port, donation("forged"), "wrong-secret"), 401);
  assert.ok(await until(() => got.length >= 2), "both arrived");
  await sleep(2500);
  assert.deepEqual(got.map(a => a.type), ["tip", "order"]);
  assert.equal(got[0].name, "Moth Lantern"); assert.equal(got[0].amount, 5);
  assert.equal(got[1].product, "Heart Eyes Sticker"); assert.equal(got[1].more, 1);

  // the connection drops: the overlay carries on and keeps trying
  await stop(server);
  assert.ok(await until(() => states.at(-1) === "can't reach"), "noticed the drop");
  // a tip comes in while the overlay can't connect (the Worker keeps it), then the connection comes back
  server = await serve(env, port);
  assert.equal(await send(port, donation("tip-during-drop")), 200);
  assert.ok(await until(() => got.length >= 3, 40000), "caught up after the drop");
  assert.equal(states.at(-1), "connected");
  await sleep(2500);
  assert.equal(got.length, 3, "nothing doubled");
  c.stop(); await stop(server);
});

test("a wrong key in the OBS address is reported and shows nothing", async () => {
  const env = { DB: fakeD1(), FOURTHWALL_SECRET: SECRET, OVERLAY_KEY: KEY };
  const server = await serve(env); const port = server.address().port;
  const got = [], states = [];
  const c = shop.start({ base: `http://127.0.0.1:${port}`, key: "not-the-key", everySeconds: 2, onAlert: a => got.push(a), onState: s => states.push(s) });
  await send(port, donation("w1"));
  assert.ok(await until(() => states.includes("wrong key")));
  await sleep(1000); assert.equal(got.length, 0);
  c.stop(); await stop(server);
});

test("the overlay's own tidy-up: hidden messages, emails as names, outside pictures", () => {
  const a = shop.card({ type: "tip", seq: 1, name: "a@b.co", message: "visit www.x.com now", amount: "3.5", currency: "usd" }, { showMessages: true });
  assert.equal(a.name, ""); assert.equal(a.message, "visit now"); assert.equal(a.amount, 3.5); assert.equal(a.currency, "USD");
  const b = shop.card({ type: "order", seq: 2, name: "Sam", message: "hi", product: "Mug", picture: "https://evil.example/a.jpg" }, { showMessages: false });
  assert.equal(b.message, ""); assert.equal(b.picture, ""); assert.equal(b.qty, 1);
});
