// Lady K's voice buttons: phone -> Worker -> the overlay's voice.js, with the keys, repeats, late presses and reloads.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import worker from "../src/index.js";
import { phoneKey } from "../src/voice.js";
import { fakeD1, KEY } from "./helpers.mjs";
const V = createRequire(import.meta.url)("../../voice/voice.js");
const W = "https://alerts.example.workers.dev", sleep = ms => new Promise(r => setTimeout(r, ms));
const setup = async () => { const env = { DB: fakeD1(), OVERLAY_KEY: KEY }; return { env, t: await phoneKey(env) }; };
const get = async (env, p) => { const r = await worker.fetch(new Request(W + p), env); return { status: r.status, j: await r.json().catch(() => null) }; };
const post = async (env, p, b) => { const r = await worker.fetch(new Request(W + p, { method: "POST", body: typeof b === "string" ? b : JSON.stringify(b) }), env); return { status: r.status, j: await r.json(), h: r.headers }; };
const press = (env, t, line, id) => post(env, "/voice/press", { t, line, id: id || "press-" + Math.random().toString(36).slice(2) });
const next = (env, after = 0, on = 0, key = KEY) => get(env, `/voice/next?key=${key}&after=${after}&on=${on}`);

test("only the phone's own key presses buttons, and it opens nothing else", async () => {
  const { env, t } = await setup();
  assert.equal((await press(env, "guess", "welcome")).status, 401);
  assert.equal((await press(env, undefined, "welcome")).status, 401);
  assert.equal((await press(env, KEY, "welcome")).status, 401);
  assert.equal((await post(env, "/voice/state", { t: "guess" })).status, 401);
  assert.equal((await next(env, 0, 0, t)).status, 401);
  assert.equal((await get(env, `/events?key=${t}&after=0`)).status, 401);
  assert.equal((await worker.fetch(new Request(`${W}/perks?key=${t}`), env)).status, 401);
  assert.equal((await worker.fetch(new Request(`${W}/voice?key=${t}`), env)).status, 401);
  assert.deepEqual((await next(env)).j.presses, []);
  const ok = await press(env, t, "welcome"); assert.equal(ok.status, 200); assert.equal(ok.h.get("access-control-allow-origin"), "*");
  assert.deepEqual((await next(env)).j, { presses: [{ n: 1, line: "welcome" }], phone: true });
  assert.notEqual(t, await phoneKey({ OVERLAY_KEY: KEY + "2" }));
});
test("a short or missing overlay key turns the buttons off", async () => {
  for (const OVERLAY_KEY of [undefined, "short"]) assert.equal((await post({ DB: fakeD1(), OVERLAY_KEY }, "/voice/press", { t: "x", line: "welcome", id: "abcdefg" })).status, 503);
});
test("odd input is refused", async () => {
  const { env, t } = await setup();
  for (const line of ["", "<b>", "../x", "a".repeat(30)]) assert.equal((await press(env, t, line)).status, 400);
  assert.equal((await press(env, t, "welcome", "x")).status, 400);
  assert.equal((await post(env, "/voice/press", "{")).status, 400);
  assert.equal((await post(env, "/voice/press", "x".repeat(500))).status, 413);
  assert.equal((await get(env, "/voice/press")).status, 405);
});
test("the same press sent twice counts once, a reloaded overlay doesn't repeat it, and a late one is dropped", async () => {
  const { env, t } = await setup();
  const a = await press(env, t, "welcome", "same-press"), b = await press(env, t, "welcome", "same-press"); assert.equal(a.j.n, b.j.n);
  assert.equal((await next(env)).j.presses.length, 1);
  assert.deepEqual((await next(env, 0)).j.presses, []);
  await press(env, t, "bye"); env.DB.raw.prepare("UPDATE voice SET at = at - 20000").run();
  assert.deepEqual((await next(env, 1)).j.presses, []);
});
test("the phone hears what the overlay is doing, and the regular check says when the page is open", async () => {
  const { env, t } = await setup();
  const ev = () => get(env, `/events?key=${KEY}&after=-1&voice=1`);
  assert.equal((await ev()).j.phone, false);
  assert.equal("phone" in (await get(env, `/events?key=${KEY}&after=-1`)).j, false);
  assert.deepEqual((await post(env, "/voice/state", { t })).j, { overlay: false, on: 0, got: 0 });
  assert.equal((await ev()).j.phone, true);
  const { j: { n } } = await press(env, t, "welcome"); await next(env); await next(env, n, n);
  assert.deepEqual((await post(env, "/voice/state", { t })).j, { overlay: true, on: n, got: n });
  await next(env, n, 0); assert.equal((await post(env, "/voice/state", { t })).j.on, 0);
  await post(env, "/voice/state", { t, bye: true }); assert.equal((await ev()).j.phone, false);
});
test("her page shows the link with the phone's key, never the overlay key", async () => {
  const { env, t } = await setup();
  const r = await worker.fetch(new Request(`${W}/voice?key=${KEY}`), env), html = await r.text();
  assert.equal(r.status, 200); assert.match(html, /<svg/);
  assert.ok(html.includes(`https://heyladyk.github.io/stream/voice/#w=alerts.example.workers.dev&amp;t=${t}`));
  assert.ok(!html.includes(KEY));
});

// ---- the playing side
class FakeAudio { constructor(src) { this.src = src; this.volume = 1; FakeAudio.all.push(this); } play() { this.playing = true; return FakeAudio.refuse ? Promise.reject(new Error("no")) : Promise.resolve(); } pause() { this.playing = false; } end() { this.playing = false; this.onended && this.onended(); } }
const LINES = [{ id: "a", clips: ["a1", "a2"] }, { id: "b", clips: ["b1"] }, { id: "c", clips: ["c1"] }, { id: "none", clips: [], stand: ["s1"] }];
function make(o = {}) { FakeAudio.all = []; FakeAudio.refuse = false; const dips = [], p = V.player({ lines: LINES, volume: () => 0.4, dip: x => dips.push(x), makeAudio: s => new FakeAudio(s), ...o }); return { p, dips, playing: () => FakeAudio.all.filter(a => a.playing).map(a => a.src) }; }

test("one line at a time: the next waits, the newest press takes the waiting place, takes rotate, the music comes back at the end", () => {
  const { p, dips, playing } = make();
  p.press("a", 1); p.press("a", 2); assert.deepEqual(playing(), ["a1"]); assert.equal(p.state().next, "");
  p.press("b", 3); p.press("c", 4); assert.deepEqual(playing(), ["a1"]); assert.equal(p.state().next, "c");
  FakeAudio.all[0].end(); assert.deepEqual(playing(), ["c1"]); assert.equal(dips.at(-1), true);
  p.press("a", 5); FakeAudio.all[1].end(); assert.deepEqual(playing(), ["a2"]);
  FakeAudio.all[2].end(); assert.deepEqual(playing(), []); assert.equal(dips.at(-1), false); assert.equal(FakeAudio.all[0].volume, 0.4);
});
test("stop ends the line and clears the one waiting; a line with no recording never plays", async () => {
  const { p, dips, playing } = make();
  p.press("none", 1); assert.deepEqual(playing(), []); assert.deepEqual(dips, []);
  p.press("a", 2); p.press("b", 3); p.stop(4); assert.equal(dips.at(-1), false); assert.equal(p.state().on, 0);
  await sleep(250); assert.deepEqual(playing(), []);
  p.press("a", 5); assert.equal(p.state().on, 5);
});
test("a clip that won't play lets the music back up", async () => {
  const { p, dips } = make(); FakeAudio.refuse = true; p.press("a", 1); await sleep(5); assert.equal(p.state().on, 0); assert.equal(dips.at(-1), false);
});
test("phone to overlay, whole path: wakes with the page, plays, reports, stops, and goes quiet when the page closes", async () => {
  const { env, t } = await setup(), { p, playing } = make(); let asks = 0, air = true;
  const fetchImpl = u => { asks++; return worker.fetch(new Request(u), env); };
  const l = V.link({ base: W, key: KEY, player: p, fetchImpl, everyMs: 20, onAir: () => air });
  await press(env, t, "a"); l.wake(); await sleep(150);
  assert.deepEqual(playing(), ["a1"]); assert.equal((await post(env, "/voice/state", { t })).j.on, 1);
  await press(env, t, "stop"); await sleep(400); assert.deepEqual(playing(), []);
  await post(env, "/voice/state", { t, bye: true }); await sleep(80); assert.equal(l.running, false);
  const n = asks; await sleep(120); assert.equal(asks, n);
  air = false; l.wake(); assert.equal(l.running, false);
});
