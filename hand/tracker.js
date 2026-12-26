/* Lady K drawing hand: finds where the pencil is in a picture of the iPad screen.
   It looks for Procreate's brush cursor (a small dark dot sitting on the light canvas that has just appeared or moved).
   When the dot can't be seen (on dark linework, or too small), it falls back to the newest marks on the canvas.
   Big changes (panning, zooming, undo, menus) are ignored, and the hand hides when nothing is happening.
   Works in a browser (window.HandTracker) and in node (module.exports) for testing. */
(function (root) {
  function HandTracker(opts) {
    this.o = Object.assign({
      dark: 90,          // a pixel darker than this (0-255) can be the cursor
      light: 150,        // the canvas and light sketch lines are lighter than this
      ring: 0.8,         // share of light pixels needed around a dot
      maxDot: 0.03,      // the biggest dot, as a share of the picture's width
      ageMs: 700,        // a dark speck that has sat still longer than this is part of the drawing
      inkDrop: 35,       // how much darker a pixel must get to count as a new mark
      viewChange: 0.04,  // more than this share of the canvas changing at once is a pan, zoom, undo or menu
      hideMs: 900,       // hide the hand after this long with nothing seen
      maxJump: 0.3,      // the pencil can't jump further than this share of the width between pictures
      crop: null         // {x, y, w, h} as shares of the picture: only look here (null finds the canvas by itself)
    }, opts || {});
    this.reset();
  }
  HandTracker.prototype.reset = function () {
    this.w = 0; this.h = 0; this.L = null; this.prevL = null; this.age = null; this.lastT = 0;
    this.pos = null; this.seenT = -1e9; this.box = null;
  };
  HandTracker.prototype.process = function (rgba, w, h, t) {
    const o = this.o, n = w * h;
    if (w !== this.w || h !== this.h) { this.reset(); this.w = w; this.h = h; this.age = new Float32Array(n); }
    const L = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) L[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
    const dt = this.lastT ? Math.min(500, t - this.lastT) : 0; this.lastT = t;
    // where the canvas is: the rows and columns that are mostly light
    let box = this.findBox(L, w, h);
    const prev = this.prevL; this.prevL = L;
    const age = this.age;
    for (let i = 0; i < n; i++) age[i] = L[i] < o.dark ? age[i] + dt : 0;
    if (!box || !prev) return this.out(t, null);
    // how much of the canvas changed since the last picture
    let changed = 0, area = 0, sx = 0, sy = 0, sn = 0;
    for (let y = box.y0; y < box.y1; y++) for (let x = box.x0, i = y * w + box.x0; x < box.x1; x++, i++) {
      area++; const d = prev[i] - L[i];
      if (d > o.inkDrop || d < -o.inkDrop) changed++;
      if (d > o.inkDrop && L[i] < 215 && prev[i] > o.light) { sx += x; sy += y; sn++; }
    }
    if (changed > area * o.viewChange) { this.pos = null; this.seenT = -1e9; return this.out(t, null, "view"); }
    // light pixels counted fast with a summed table
    const S = new Uint32Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += L[y * w + x] > o.light ? 1 : 0; S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + row; } }
    const lightIn = (x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]; };
    // small dark blobs on the canvas, surrounded by light, that are new
    const maxD = Math.max(3, Math.round(w * o.maxDot)), seen = new Uint8Array(n), stack = new Int32Array(n);
    let best = null;
    for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) {
      const i0 = y * w + x; if (seen[i0] || L[i0] >= o.dark) continue;
      let sp = 0, cnt = 0, ax = 0, ay = 0, ag = 0, bx0 = x, bx1 = x, by0 = y, by1 = y, big = false; stack[sp++] = i0; seen[i0] = 1;
      while (sp) {
        const i = stack[--sp], px = i % w, py = (i - px) / w; cnt++; ax += px; ay += py; ag += age[i];
        if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py;
        if (bx1 - bx0 > maxD || by1 - by0 > maxD) big = true;
        const nb = [i - 1, i + 1, i - w, i + w];
        for (let k = 0; k < 4; k++) { const q = nb[k]; if (q < 0 || q >= n || seen[q] || L[q] >= o.dark) continue; if ((k < 2) && Math.abs((q % w) - px) !== 1) continue; seen[q] = 1; stack[sp++] = q; }
      }
      if (big) continue;
      const r = Math.max(2, Math.round(Math.max(bx1 - bx0, by1 - by0) * 0.8) + 2);
      const ringArea = (bx1 - bx0 + 1 + 2 * r) * (by1 - by0 + 1 + 2 * r) - (bx1 - bx0 + 1) * (by1 - by0 + 1);
      const lit = lightIn(bx0 - r, by0 - r, bx1 + 1 + r, by1 + 1 + r) - lightIn(bx0, by0, bx1 + 1, by1 + 1);
      if (lit < ringArea * o.ring) continue;
      const meanAge = ag / cnt; if (meanAge > o.ageMs) continue;
      const c = { x: ax / cnt, y: ay / cnt, age: meanAge, size: cnt };
      if (this.pos) { c.d = Math.hypot(c.x - this.pos.x * w, c.y - this.pos.y * h); if (c.d > w * o.maxJump) continue; }
      else c.d = meanAge;
      if (!best || c.d < best.d) best = c;
    }
    if (best) return this.out(t, { x: best.x / w, y: best.y / h }, "dot");
    if (sn >= 2) return this.out(t, { x: sx / sn / w, y: sy / sn / h }, "ink");
    return this.out(t, null);
  };
  HandTracker.prototype.findBox = function (L, w, h) {
    const o = this.o;
    if (o.crop) return { x0: Math.round(o.crop.x * w), y0: Math.round(o.crop.y * h), x1: Math.round((o.crop.x + o.crop.w) * w), y1: Math.round((o.crop.y + o.crop.h) * h) };
    const rows = new Float32Array(h), cols = new Float32Array(w);
    for (let y = 0; y < h; y++) for (let x = 0, i = y * w; x < w; x++, i++) if (L[i] > o.light) { rows[y]++; cols[x]++; }
    const run = (a, len, min) => { let bs = -1, be = -1, s = -1; for (let i = 0; i <= len; i++) { if (i < len && a[i] >= min) { if (s < 0) s = i; } else if (s >= 0) { if (i - s > be - bs) { bs = s; be = i; } s = -1; } } return bs < 0 ? null : [bs, be]; };
    const ry = run(rows, h, w * 0.4), rx = run(cols, w, h * 0.3);
    if (!ry || !rx || ry[1] - ry[0] < h * 0.2 || rx[1] - rx[0] < w * 0.2) return null;
    const m = 2; return { x0: rx[0] + m, y0: ry[0] + m, x1: rx[1] - m, y1: ry[1] - m };
  };
  HandTracker.prototype.out = function (t, p, why) {
    if (p) {
      if (this.pos && t - this.seenT < 400) { const k = 0.65; this.pos = { x: this.pos.x + (p.x - this.pos.x) * k, y: this.pos.y + (p.y - this.pos.y) * k }; }
      else this.pos = p;
      this.seenT = t;
    }
    const visible = !!this.pos && t - this.seenT < this.o.hideMs;
    return { visible, x: this.pos ? this.pos.x : 0.5, y: this.pos ? this.pos.y : 0.5, by: p ? why : (why || null), raw: p };
  };
  if (typeof module !== "undefined" && module.exports) module.exports = HandTracker; else root.HandTracker = HandTracker;
})(this);
