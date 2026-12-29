// The ink bottle's drawing: finding the inside of the glass in a see-through picture, and how high the ink stands.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { inside, levels, highlights } = createRequire(import.meta.url)("../../ink-bottle/ink-bottle.js");
// "#" a drawn line, "." see-through
const pic = rows => { const w = rows[0].length, a = new Uint8Array(w * rows.length); rows.forEach((r, y) => [...r].forEach((c, x) => { a[y * w + x] = c === "#" ? 255 : 0; })); return [a, w, rows.length]; };
const show = (m, w) => m && Array.from({ length: m.length / w }, (_, y) => Array.from(m.slice(y * w, y * w + w), v => (v ? "o" : ".")).join(""));
const closed = ["............", "....####....", "....#..#....", ".####..####.", ".#........#.", ".#.##.....#.", ".#........#.", ".#........#.", ".##########.", "............"];
test("a closed outline: only the glass inside is found, and the shine inside it counts as glass to ink behind", () => {
  const [a, w, h] = pic(closed), m = inside(a, w, h);
  assert.deepEqual(show(m, w), ["............", "............", ".....oo.....", ".....oo.....", "..oooooooo..", "..o..ooooo..", "..oooooooo..", "..oooooooo..", "............", "............"]);
  assert.deepEqual(show(highlights(m, w, h), w).join("").match(/o/g).length, 2);
});
test("an outline with a gap at the top still finds the glass", () => {
  const [a, w, h] = pic(closed.map((r, y) => (y === 1 ? "....#..#...." : r))), m = inside(a, w, h);
  assert.equal(show(m, w)[4], "..oooooooo.."); assert.equal(show(m, w)[9], "............"); assert.ok(!show(m, w).some(r => r[0] === "o" || r[11] === "o"));
});
test("a picture with nothing see-through inside gives none, so the set box is used", () => { const [a, w, h] = pic(Array(10).fill("############")); assert.equal(inside(a, w, h), null); });
test("every drop adds the same amount of ink, empty to full", () => {
  const [a, w, h] = pic(closed), m = inside(a, w, h), l = levels(m, w, h), area = y => { let n = 0; for (let i = 0; i < m.length; i++) if (m[i]) n += Math.min(1, Math.max(0, Math.floor(i / w) + 1 - y)); return n; };
  assert.equal(l.at(0), l.bottom); assert.ok(l.at(1) <= l.top + .001); const all = area(0); for (let k = 0; k <= 40; k++) assert.ok(Math.abs(area(l.at(k / 40)) - all * k / 40) < .01, "drop " + k);
});
