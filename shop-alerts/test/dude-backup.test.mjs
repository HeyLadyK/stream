// The private copy of the Doodle Dudes: what's kept, who can read it, and that nothing newer or fuller is ever replaced
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { fakeD1, SECRET, KEY } from "./helpers.mjs";

const env = () => ({ DB: fakeD1(), FOURTHWALL_SECRET: SECRET, OVERLAY_KEY: KEY });
const at = (k = KEY) => "https://a.workers.dev/dudes?key=" + encodeURIComponent(k);
const send = (e, dudes, k) => worker.fetch(new Request(at(k), { method: "POST", body: typeof dudes === "string" ? dudes : JSON.stringify({ dudes }) }), e);
const get = async (e, k) => (await (await worker.fetch(new Request(at(k)), e)).json()).dudes;
const mo = (x = {}) => ({ k: "moonbeam", n: "MoonBeam", id: "11", p: { body: "heart", face: "sad" }, g: { neck: "striped bow tie" }, big: 1, m: 1000, ...x });

test("a dude comes back as he was sent, and nothing else is kept", async () => {
  const e = env(); assert.equal((await (await send(e, [mo({ said: "hello", at: 5, bye: 7 })])).json()).kept, 1);
  assert.deepEqual(await get(e), [mo()]);
  assert.ok(!JSON.stringify(e.DB.raw.prepare("SELECT * FROM dudes").all()).includes("hello"));
});
test("only with the overlay key", async () => {
  const e = env(); await send(e, [mo()]);
  assert.equal((await send(e, [mo()], "wrong-key")).status, 401); assert.equal((await worker.fetch(new Request(at("nope")), e)).status, 401);
  assert.equal((await worker.fetch(new Request(at(""), {}), { ...e, OVERLAY_KEY: "" })).status, 401);
  const r = await worker.fetch(new Request(at()), e); assert.equal(r.headers.get("access-control-allow-origin"), "*");
});
test("an empty copy and an older one replace nothing; a newer one does", async () => {
  const e = env(); await send(e, [mo({ m: 2000 }), { k: "vhs", p: { body: "sun" }, m: 500 }]);
  await send(e, []); await send(e, "{}"); assert.equal((await get(e)).length, 2);
  await send(e, [mo({ m: 1500, p: { body: "sun" }, g: {}, big: 0 })]); assert.equal((await get(e))[0].p.body, "heart");
  await send(e, [mo({ m: 3000, p: { body: "donut" } })]); assert.equal((await get(e))[0].p.body, "donut"); assert.equal((await get(e)).length, 2);
});
test("a new Twitch name takes the old row's place, and an old computer can't bring it back", async () => {
  const e = env(); await send(e, [mo()]); await send(e, [mo({ k: "moonbeam_two", n: "Moonbeam_Two", m: 2000 })]);
  assert.deepEqual((await get(e)).map(d => d.k), ["moonbeam_two"]);
  await send(e, [mo()]); assert.deepEqual((await get(e)).map(d => d.k), ["moonbeam_two"]);
});
test("the Twitch number can come later than the outfit, and isn't lost", async () => {
  const e = env(); await send(e, [mo({ id: "" })]); await send(e, [mo()]); assert.equal((await get(e))[0].id, "11");
  await send(e, [mo({ id: "", m: 2000 })]); assert.equal((await get(e))[0].id, "11");
});
test("junk is left out, a date in the future is today, and the big and the broken are refused", async () => {
  const e = env();
  await send(e, [null, 5, {}, { k: "x" }, { k: "<b>", m: 5 }, { k: "ok", m: 9e15, p: { body: "sun", "<i>": "x", face: { a: 1 } }, g: [1], big: 99, id: "1; drop" }]);
  const [d, ...rest] = await get(e); assert.equal(rest.length, 0); assert.ok(d.m <= Date.now()); assert.deepEqual([d.k, d.p, d.g, d.big, d.id], ["ok", { body: "sun" }, {}, 9, ""]);
  assert.equal((await send(e, "nope")).status, 400); assert.equal((await send(e, "x".repeat(50000))).status, 413);
  assert.equal((await worker.fetch(new Request(at(), { method: "DELETE" }), e)).status, 405);
});
test("the Worker's own page says how many, and no names", async () => {
  const e = env(); await send(e, [mo()]); const t = await (await worker.fetch(new Request("https://a.workers.dev/"), e)).text();
  assert.match(t, /Doodle Dudes backed up: 1\n/); assert.ok(!/moonbeam/i.test(t));
});
