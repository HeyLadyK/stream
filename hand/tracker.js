/* Lady K drawing hand: finds where the pencil is in a picture of the iPad screen.
   It looks for Procreate's brush cursor. First a small dark dot sitting on the light canvas that has just appeared or
   moved. Then, for an outline in any color (light on dark paint, colored, or a big ring at large brush sizes), any small
   shape that stands out from what's around it and has only just appeared, with the pencil at its middle.
   When neither can be seen, it falls back to the newest marks on the canvas.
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
      stand: 38,         // an outline pixel stands out from what's around it by this much in any color channel
      fresh: 160,        // ...and has only just appeared (ms): the outline moves every picture while drawing
      own: 24,           // the pixel itself changed by this much when it appeared (not just its neighbors)
      maxRing: 0.16,     // the biggest brush outline, as a share of the picture's width
      blurR: 6,          // how far around a pixel counts as "around it", in pixels at 640 wide
      crop: null         // {x, y, w, h} as shares of the picture: only look here (null finds the canvas by itself)
    }, opts || {});
    this.reset();
  }
  HandTracker.prototype.reset = function () {
    this.w = 0; this.h = 0; this.L = null; this.prevL = null; this.age = null; this.lastT = 0;
    this.pos = null; this.seenT = -1e9; this.box = null; this.prevC = null; this.fage = null; this.fresh = null;
  };
  HandTracker.prototype.process = function (rgba, w, h, t) {
    const o = this.o, n = w * h;
    if (w !== this.w || h !== this.h) { this.reset(); this.w = w; this.h = h; this.age = new Float32Array(n); this.fage = new Float32Array(n).fill(1e9); }
    const L = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) L[i] = (rgba[j] * 77 + rgba[j + 1] * 150 + rgba[j + 2] * 29) >> 8;
    const dt = this.lastT ? Math.min(500, t - this.lastT) : 0; this.lastT = t;
    // where the canvas is: the rows and columns that are mostly light
    let box = this.findBox(L, w, h);
    if (box) this.box = box; else box = this.box;   // a dark painting can hide the canvas's edges: keep the last place it was seen
    const prev = this.prevL; this.prevL = L;
    const pf = this.fresh, fresh = this.fresh = this.freshMask(rgba, w, h, dt);
    const age = this.age;
    for (let i = 0; i < n; i++) age[i] = L[i] < o.dark ? age[i] + dt : 0;
    if (!box || !prev) return this.out(t, null);
    // how much of the canvas changed since the last picture
    let changed = 0, area = 0, sx = 0, sy = 0, sn = 0;
    for (let y = box.y0; y < box.y1; y++) for (let x = box.x0, i = y * w + box.x0; x < box.x1; x++, i++) {
      area++; const d = prev[i] - L[i];
      if (d > o.inkDrop || d < -o.inkDrop) changed++;
      if (d > o.inkDrop && L[i] < 215 && prev[i] > o.light && !(pf && pf[i])) { sx += x; sy += y; sn++; }   // not where a light outline just moved off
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
      if (this.pos && t - this.seenT < 600) { c.d = Math.hypot(c.x - this.pos.x * w, c.y - this.pos.y * h); if (c.d > w * o.maxJump) continue; }
      else c.d = meanAge;   // after a pause (the pencil lifted) it can come back anywhere
      if (!best || c.d < best.d) best = c;
    }
    if (best) return this.out(t, { x: best.x / w, y: best.y / h }, "dot");
    if (sn >= 2) return this.out(t, { x: sx / sn / w, y: sy / sn / h }, "ink");   // new dark marks on the light canvas: the pencil is at the newest ones
    const ring = this.findOutline(fresh, w, h, box, t);   // hovering, or drawing where dark marks don't show
    if (ring) return this.out(t, { x: ring.x / w, y: ring.y / h }, "outline");
    return this.out(t, null);
  };
  // pixels that stand out from what's around them, in any color, and appeared just now (their own color changed)
  HandTracker.prototype.freshMask = function (rgba, w, h, dt) {
    const o = this.o, n = w * h, r = Math.max(2, Math.round(o.blurR * w / 640));
    const B = this.blur3(rgba, w, h, r), prev = this.prevC, fage = this.fage;
    const C = new Uint8Array(rgba.length); C.set(rgba); this.prevC = C;
    const mask = new Uint8Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const d = Math.max(Math.abs(rgba[j] - B[j]), Math.abs(rgba[j + 1] - B[j + 1]), Math.abs(rgba[j + 2] - B[j + 2]));
      if (d < o.stand) { fage[i] = 1e9; continue; }
      if (fage[i] >= 1e9) {   // newly standing out: fresh only if the pixel itself changed (a moving outline), not just its neighbors
        const ch = prev ? Math.max(Math.abs(rgba[j] - prev[j]), Math.abs(rgba[j + 1] - prev[j + 1]), Math.abs(rgba[j + 2] - prev[j + 2])) : 0;
        fage[i] = ch >= o.own ? 0 : 1e8;
      } else fage[i] += dt;
      if (fage[i] <= o.fresh) mask[i] = fage[i] === 0 ? 2 : 1;
    }
    return mask;
  };
  // a box blur of the three color channels, from one summed table per channel (cheap at any radius)
  HandTracker.prototype.blur3 = function (src, w, h, r) {
    const W1 = w + 1, S = this.sat && this.sat.length === W1 * (h + 1) * 3 ? this.sat : (this.sat = new Int32Array(W1 * (h + 1) * 3));
    for (let y = 0; y < h; y++) {
      let a = 0, b = 0, c = 0; const up = y * W1 * 3, me = (y + 1) * W1 * 3;
      for (let x = 0; x < w; x++) { const j = (y * w + x) * 4, k = (x + 1) * 3; a += src[j]; b += src[j + 1]; c += src[j + 2];
        S[me + k] = S[up + k] + a; S[me + k + 1] = S[up + k + 1] + b; S[me + k + 2] = S[up + k + 2] + c; }
    }
    const out = this.blurOut && this.blurOut.length === w * h * 4 ? this.blurOut : (this.blurOut = new Float32Array(w * h * 4));
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1), r0 = y0 * W1 * 3, r1 = y1 * W1 * 3;
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r) * 3, x1 = Math.min(w, x + r + 1) * 3, inv = 3 / ((y1 - y0) * (x1 - x0)), j = (y * w + x) * 4;
        out[j] = (S[r1 + x1] - S[r0 + x1] - S[r1 + x0] + S[r0 + x0]) * inv;
        out[j + 1] = (S[r1 + x1 + 1] - S[r0 + x1 + 1] - S[r1 + x0 + 1] + S[r0 + x0 + 1]) * inv;
        out[j + 2] = (S[r1 + x1 + 2] - S[r0 + x1 + 2] - S[r1 + x0 + 2] + S[r0 + x0 + 2]) * inv;
      }
    }
    return out;
  };
  // the fresh shapes: a dot or an outline (with at most a short bit of new line), small enough to be the brush
  HandTracker.prototype.findOutline = function (mask, w, h, box, t) {
    const o = this.o, n = w * h, maxR = Math.round(w * o.maxRing), seen = new Uint8Array(n), stack = new Int32Array(n);
    let best = null;
    for (let y = box.y0; y < box.y1; y++) for (let x = box.x0; x < box.x1; x++) {
      const i0 = y * w + x; if (!mask[i0] || seen[i0]) continue;
      let sp = 0, cnt = 0, wx = 0, wy = 0, ws = 0, nowN = 0, bx0 = x, bx1 = x, by0 = y, by1 = y, big = false, nx0 = w, nx1 = -1, ny0 = h, ny1 = -1; stack[sp++] = i0; seen[i0] = 1;
      while (sp) {
        const i = stack[--sp], px = i % w, py = (i - px) / w, now = mask[i] === 2, wt = now ? 1 : 0.04;   // the newest pixels lead: older ones are mostly the line just drawn
        cnt++; wx += px * wt; wy += py * wt; ws += wt;
        if (now) { nowN++; if (px < nx0) nx0 = px; if (px > nx1) nx1 = px; if (py < ny0) ny0 = py; if (py > ny1) ny1 = py; }
        if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py;
        if (bx1 - bx0 > maxR || by1 - by0 > maxR) big = true;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {   // gaps of a pixel or two (a dashed or faint outline) still join
          const qx = px + dx, qy = py + dy; if (qx < box.x0 || qy < box.y0 || qx >= box.x1 || qy >= box.y1) continue;
          const q = qy * w + qx; if (!mask[q] || seen[q]) continue; seen[q] = 1; stack[sp++] = q;
        }
      }
      if (big || cnt < 3 || nowN < 2) continue;
      const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, fill = cnt / (bw * bh);
      const ringLike = bw >= 8 && bh >= 8 && fill < 0.45 && bw / bh < 1.8 && bh / bw < 1.8;
      // an outline's middle is the bbox's middle; a dot's is its weighted center
      const nw = nx1 - nx0 + 1, nh = ny1 - ny0 + 1;
      const c = ringLike && nw > bw * 0.6 && nh > bh * 0.6 ? { x: (nx0 + nx1) / 2, y: (ny0 + ny1) / 2 } : ringLike ? { x: (bx0 + bx1) / 2, y: (by0 + by1) / 2 } : { x: wx / ws, y: wy / ws };
      c.size = cnt;
      if (this.pos && t - this.seenT < 600) { c.d = Math.hypot(c.x - this.pos.x * w, c.y - this.pos.y * h); if (c.d > w * o.maxJump) continue; }
      else c.d = -cnt;
      if (!best || c.d < best.d) best = c;
    }
    return best;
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
