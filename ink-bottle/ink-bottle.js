/* The ink bottle on stream. It asks the shop-alerts Worker how full the bottle is, and draws it on the red edge under
   Lady K's drawing (gaming layout: small, where the old chat bar was). The counting and the pick happen in the Worker.
   Runs only with the overlay's own OBS address (?shop=...&shopkey=...). Until the Worker answers "on", and whenever it
   says "off", the Atomic Chat Reactor bar shows as before. If the Worker can't be reached, the bottle stays as it was.
   Looks: config.js inkBottle. Numbers and rules: shop-alerts/src/ink-config.js */
(function (root) {
  "use strict";
  const num = v => Math.max(0, Math.floor(Number(v) || 0));
  const say = (s, max) => (root.HLKShop ? root.HLKShop.tidy(s, max) : String(s == null ? "" : s).slice(0, max));

  /* ---------- the drawing: one see-through picture, with the ink kept inside its lines ---------- */
  // Which pixels are inside the glass: see-through ones that can't be reached from the picture's edge. If the outline has a
  // gap, see-through ones with a line to the left, to the right and below. a: how solid each pixel is, 0 to 255
  function inside(a, w, h) {
    const n = w * h, solid = i => a[i] >= 128, out = new Uint8Array(n), todo = [];
    const go = i => { if (!out[i] && !solid(i)) { out[i] = 1; todo.push(i); } };
    for (let x = 0; x < w; x++) { go(x); go(n - w + x); } for (let y = 0; y < h; y++) { go(y * w); go(y * w + w - 1); }
    while (todo.length) { const i = todo.pop(), x = i % w; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (i >= w) go(i - w); if (i < n - w) go(i + w); }
    let m = new Uint8Array(n), got = 0; for (let i = 0; i < n; i++) if (!solid(i) && !out[i]) { m[i] = 1; got++; }
    if (got < n * .08) {
      m = new Uint8Array(n); got = 0; const below = new Uint8Array(w);
      for (let y = h - 1; y >= 0; y--) {
        let l = -1, r = -1; for (let x = 0; x < w; x++) if (solid(y * w + x)) { if (l < 0) l = x; r = x; }
        for (let x = 0; x < w; x++) { if (solid(y * w + x)) below[x] = 1; else if (below[x] && x > l && x < r && l >= 0) { m[y * w + x] = 1; got++; } }
      }
    }
    return got >= n * .08 ? m : null;
  }
  // the biggest piece of the inside: the body and neck. A rim drawn as its own closed shape stays glass and never gets ink
  function body(m, w, h) {
    const n = w * h, seen = new Uint8Array(n); let best = null;
    for (let s = 0; s < n; s++) { if (!m[s] || seen[s]) continue; const blob = [s]; seen[s] = 1;
      for (let k = 0; k < blob.length; k++) { const i = blob[k], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < n && m[j] && !seen[j]) { seen[j] = 1; blob.push(j); } }
      if (!best || blob.length > best.length) best = blob; }
    const out = new Uint8Array(n); if (best) best.forEach(i => { out[i] = 1; }); return out;
  }
  // lines and shines drawn inside the glass, touching none of its outline: the ink goes behind those too
  function highlights(m, w, h) {
    const n = w * h, seen = new Uint8Array(n), out = new Uint8Array(n), near = (i, f) => { const x = i % w; if (x) f(i - 1); if (x < w - 1) f(i + 1); if (i >= w) f(i - w); if (i < n - w) f(i + w); };
    const beside = new Uint8Array(n); for (let i = 0; i < n; i++) if (!m[i]) near(i, j => { if (m[j]) beside[i] = 1; });
    for (let s = 0; s < n; s++) { if (!beside[s] || seen[s]) continue; const blob = [s]; seen[s] = 1; let edge = false;
      for (let k = 0; k < blob.length; k++) { const i = blob[k], x = i % w; if (!x || x === w - 1 || i < w || i >= n - w) edge = true; near(i, j => { if (!m[j] && !seen[j]) { seen[j] = 1; blob.push(j); } }); }
      if (!edge) blob.forEach(i => { out[i] = 1; }); }
    return out;
  }
  // how high the ink stands when that share of the inside is full, so every drop adds the same amount of ink
  function levels(m, w, h) {
    const row = new Array(h).fill(0); let all = 0; for (let i = 0; i < m.length; i++) if (m[i]) { row[Math.floor(i / w)]++; all++; }
    const top = row.findIndex(Boolean); let bottom = h - 1; while (bottom > 0 && !row[bottom]) bottom--;
    return { top, bottom: bottom + 1, at(share) { let left = all * Math.min(1, Math.max(0, share)); for (let y = bottom; y >= top; y--) { if (left <= row[y]) return y + 1 - left / (row[y] || 1); left -= row[y]; } return top; } };
  }

  const picture = src => new Promise(done => { if (!src) return done(null); const i = new Image(); if (/^http/.test(location.protocol)) i.crossOrigin = "anonymous"; i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });

  // the canvas: headroom on top for falling drops and the splash
  function Bottle(o) {
    const W = o.width, H = o.height, HEAD = o.headroom, S = 2, cv = document.createElement("canvas"); cv.width = W * S; cv.height = (H + HEAD) * S; cv.style.width = W + "px"; cv.style.height = H + HEAD + "px"; cv.className = "inkCanvas";
    const g = cv.getContext("2d"), ink = document.createElement("canvas"), ig = ink.getContext("2d"), only = document.createElement("canvas"), og = only.getContext("2d"), lit = document.createElement("canvas"), lg = lit.getContext("2d");
    let boxed = false, art = null, box = null, mask = null, inkMask = null, shine = null, lv = null, splash = null, shown = 0, drops = [], rise = null, burst = null, raf = 0;
    const waits = []; let era = 0;   // set() starts a new era: whatever was still falling no longer counts
    async function load() {
      art = (await picture(o.art)) || (await picture(o.standIn)); splash = (await picture(o.splashArt)) || (await picture(o.splashStandIn)); if (!art) return;
      const nw = art.naturalWidth || 640, nh = art.naturalHeight || 720, k = Math.min(W * S / nw, H * S / nh); box = { w: Math.round(nw * k), h: Math.round(nh * k) }; box.x = Math.round((W * S - box.w) / 2); box.y = (H + HEAD) * S - box.h;
      ink.width = only.width = lit.width = box.w; ink.height = only.height = lit.height = box.h; let m = null;
      try { ig.clearRect(0, 0, box.w, box.h); ig.drawImage(art, 0, 0, box.w, box.h); const d = ig.getImageData(0, 0, box.w, box.h).data, a = new Uint8Array(box.w * box.h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; m = inside(a, box.w, box.h); } catch (e) {}
      if (!m) { boxed = true; m = new Uint8Array(box.w * box.h); const b = o.insideBox; for (let y = Math.round(b[1] * box.h); y < b[3] * box.h; y++) for (let x = Math.round(b[0] * box.w); x < b[2] * box.w; x++) m[y * box.w + x] = 1; }
      const b = boxed ? m : body(m, box.w, box.h); lv = levels(b, box.w, box.h);   // levels from the body, so a full bottle fills it
      const spots = highlights(b, box.w, box.h);
      // a little under the lines, so no pale rim shows between ink and line, and under highlights drawn on the glass. The ink's edge
      // grows less on a small bottle, so it can't reach past a thin line into the rim
      const paint = (keep, grow) => { const id = ig.createImageData(box.w, box.h);
        for (let y = 0; y < box.h; y++) for (let x = 0; x < box.w; x++) { const i = y * box.w + x; if (!keep(i)) continue;
          for (let dy = -grow; dy <= grow; dy++) for (let dx = -grow; dx <= grow; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < box.w && Y < box.h) id.data[(Y * box.w + X) * 4 + 3] = 255; } }
        const c = document.createElement("canvas"); c.width = box.w; c.height = box.h; c.getContext("2d").putImageData(id, 0, 0); return c; };
      mask = paint(i => m[i] || spots[i], 3); inkMask = paint(i => b[i] || spots[i], Math.max(1, Math.min(3, Math.round(box.h / 140))));
      // her shine lines inside the glass, in a pale tone, shown only where they cross the ink (black on black would vanish)
      if (!boxed) { try { const d = ig.getImageData(0, 0, box.w, box.h); ig.clearRect(0, 0, box.w, box.h); ig.drawImage(art, 0, 0, box.w, box.h); const a = ig.getImageData(0, 0, box.w, box.h), out = ig.createImageData(box.w, box.h); let any = false;
        for (let i = 0; i < spots.length; i++) if (spots[i] && a.data[i * 4 + 3]) { out.data.set([226, 232, 224, a.data[i * 4 + 3]], i * 4); any = true; }
        if (any) { shine = document.createElement("canvas"); shine.width = box.w; shine.height = box.h; shine.getContext("2d").putImageData(out, 0, 0); } ig.putImageData(d, 0, 0); } catch (e) {} }
    }
    const ready = load().then(() => draw(), () => {});
    const surface = share => lv.at(share * o.fullShare);
    function draw(now) {
      if (!art) return; now = now || performance.now(); let busy = false; g.clearRect(0, 0, cv.width, cv.height);
      if (rise) { const t = Math.min(1, (now - rise.t0) / rise.ms), e = t < .5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2; shown = rise.from + (rise.to - rise.from) * e; if (t < 1) busy = true; else { shown = rise.to; rise = null; } }
      ig.globalCompositeOperation = "source-over"; ig.clearRect(0, 0, box.w, box.h); if (o.glass && !boxed) { ig.fillStyle = o.glass; ig.fillRect(0, 0, box.w, box.h); }
      ig.globalCompositeOperation = "destination-in"; ig.drawImage(mask, 0, 0); ig.globalCompositeOperation = "source-over";
      og.globalCompositeOperation = "source-over"; og.clearRect(0, 0, box.w, box.h);   // the ink on its own, kept to the body and neck
      const y = surface(shown), wave = box.w / 160;
      for (const d of drops.slice()) {   // one drop: hangs a moment, then falls to the ink
        const t = (now - d.t0) / o.dropMs; if (t < 0) { busy = true; continue; } if (t >= 1) { drops.splice(drops.indexOf(d), 1); if (d.done) d.done(); busy = true; continue; } busy = true;
        const top = box.y - HEAD * S * .55, end = box.y + y, k = t < .3 ? 0 : (t - .3) / .7, py = top + (end - top) * k * k, r = Math.min(1, t / .25) * box.w * .045, x = box.x + box.w / 2;
        for (const [c, ox, oy] of [[g, 0, 0], [og, box.x, box.y]]) { c.fillStyle = o.ink; c.beginPath(); c.moveTo(x - ox, py - oy - r * 2.4); c.quadraticCurveTo(x - ox + r * .35, py - oy - r * 1.2, x - ox + r * .87, py - oy - r * .5); c.arc(x - ox, py - oy, r, -.52, Math.PI + .52); c.quadraticCurveTo(x - ox - r * .35, py - oy - r * 1.2, x - ox, py - oy - r * 2.4); c.fill(); if (c === g) { c.save(); c.globalCompositeOperation = "destination-out"; c.fillRect(0, box.y + lv.top, cv.width, cv.height); c.restore(); } }
      }
      if (shown > 0) { const p = new Path2D(); p.moveTo(0, y); for (let x = 0; x <= box.w; x += 4) p.lineTo(x, y + Math.sin(x / box.w * Math.PI * 4) * 2.2 * wave); og.strokeStyle = o.inkLine; og.lineWidth = 4 * wave; og.stroke(p); p.lineTo(box.w, box.h); p.lineTo(0, box.h); og.fillStyle = o.ink; og.fill(p); og.stroke(p); }
      og.globalCompositeOperation = "destination-in"; og.drawImage(inkMask, 0, 0); og.globalCompositeOperation = "source-over"; ig.drawImage(only, 0, 0);
      if (burst) { const t = (now - burst.t0) / burst.ms; if (t < 1) { busy = true; const show = Math.min(1, t / .22, (1 - t) / .4), size = .75 + .25 * Math.min(1, t / .3);
        if (splash) { const sw = box.w * .82 * size, sh = Math.min(sw * (splash.naturalHeight || 60) / (splash.naturalWidth || 100), (HEAD * S + lv.top) * .98); g.globalAlpha = Math.max(0, show); g.drawImage(splash, box.x + (box.w - sw) / 2, box.y + lv.top - sh, sw, sh); g.globalAlpha = 1; } } else { const d = burst.done; burst = null; if (d) d(); busy = true; } }
      g.drawImage(ink, box.x, box.y); g.drawImage(art, box.x, box.y, box.w, box.h);
      if (shine && shown > 0) { lg.globalCompositeOperation = "source-over"; lg.clearRect(0, 0, box.w, box.h); lg.drawImage(shine, 0, 0); lg.globalCompositeOperation = "destination-in"; lg.drawImage(only, 0, 0); lg.globalCompositeOperation = "source-over"; g.drawImage(lit, box.x, box.y); }
      if (busy && !raf) raf = requestAnimationFrame(t => { raf = 0; draw(t); });
    }
    const kick = () => { if (art && !raf) raf = requestAnimationFrame(t => { raf = 0; draw(t); }); };
    // one thing at a time, in order
    let doing = false; const next = () => { if (doing || !waits.length) return; doing = true; waits.shift()(() => { doing = false; next(); }); };
    const queue = fn => { waits.push(done => { let over = false; fn(() => { if (over) return; over = true; done(); }, () => over); }); next(); };   // each says it's done once
    const lift = (to, ms, done) => { rise = { from: shown, to, ms, t0: performance.now() }; kick(); setTimeout(done, ms + 50); };
    return { el: cv, ready,
      set(share) { era++; waits.length = 0; drops.length = 0; rise = null; shown = share; ready.then(kick); },
      drop(to, big) { queue((done, over) => ready.then(() => { if (!art) return done(); const mine = era, d = { t0: performance.now(), done: () => (mine === era ? lift(to, big ? 2400 : 700, done) : done()) }; drops.push(d); kick();
        setTimeout(() => { if (over()) return; if (drops.includes(d)) drops.splice(drops.indexOf(d), 1); if (mine === era) { rise = null; shown = to; kick(); } done(); }, o.dropMs + 4000); })); },   // OBS stops drawing a hidden page: then the ink is simply put where it belongs
      splash() { if (waits.length > 6) return; queue((done, over) => ready.then(() => { if (!art) return done(); const b = burst = { t0: performance.now(), ms: o.splashMs, done }; kick(); setTimeout(() => { if (over()) return; if (burst === b) burst = null; kick(); done(); }, o.splashMs + 4000); })); },
      get level() { return shown; } };
  }

  /* ---------- on the overlay ---------- */
  // api: { config, game, stage, onair(), popup, addLine, queue(fn), changed(), secondsToMs(s) }
  function start(api) {
    const C = Object.assign({ on: true, art: "", splashArt: "", ink: "#17161f", inkLine: "#5a5876", glass: "#e9f1ea", fullShare: .94, checkSeconds: 6, winnerSeconds: 20, nameSeconds: 1.5, dropSeconds: 1.4, splashSeconds: 2.6,
      insideBox: [.15, .3, .85, .92], free: "", twitchLine: "" }, api.config || {});
    if (!C.on) return null;
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const dir = "ink-bottle/", look = (width, height, headroom) => Bottle({ width, height, headroom, art: C.art, standIn: dir + "bottle-stand-in.svg", splashArt: C.splashArt, splashStandIn: dir + "splash-stand-in.svg",
      ink: C.ink, inkLine: C.inkLine, glass: C.glass, fullShare: C.fullShare, insideBox: C.insideBox, dropMs: C.dropSeconds * 1000, splashMs: C.splashSeconds * 1000 });
    const wrap = el("div", "inkBottle" + (api.game ? " small" : "")), tag = el("div", "inkTag"), bottle = api.game ? look(64, 62, 16) : look(150, 146, 40);
    const T = { head: el("b", "", "Ink bottle"), count: el("span", "count"), prize: el("span", "prize"), hint: el("span", "hint") }; tag.append(T.head, T.count, T.prize, T.hint); wrap.append(tag, bottle.el); wrap.hidden = true;
    api.stage.appendChild(wrap);
    let last = null, on = false, cheer = 0, noteId = "", wonId = "", secret = false, held = null;   // secret: a winner is picked and the card hasn't said who yet, so the full bottle stays up till then

    const words = s => {
      T.count.textContent = `${s.level} of ${s.size} drops`; T.prize.textContent = "Prize: " + s.prizeText;
      T.hint.textContent = s.full ? "Winner picked soon" : s.winner ? "Last winner: " + s.winner.name : "Chat to add a drop"; T.hint.classList.toggle("long", T.hint.textContent.length > 21);
    };
    function winner(w) {
      const node = el("div", "inkWin"), pic = look(200, 190, 4), name = el("h3", "roll", ""), what = el("div", "what", ""), claim = el("div", "claim", ""), small = el("div", "legal", C.twitchLine); pic.set(1);
      node.append(pic.el, name, what, claim, el("hr"), small); const names = (w.names || []).map(n => say(n, 32)).filter(Boolean).slice(0, 5), each = C.nameSeconds * 1000, roll = names.length * each;
      const done = () => { name.className = ""; name.textContent = `${w.name} wins!`; name.classList.toggle("long", name.textContent.length > 20); what.textContent = "Prize: " + w.prizeText; claim.textContent = "Say hi in chat within 7 days to claim it."; };
      if (names.length) { what.textContent = "In the drawing"; names.forEach((n, i) => setTimeout(() => { name.textContent = n; }, i * each)); setTimeout(done, roll); } else done();
      api.popup({ title: "INK-BOTTLE.TXT", w: 520, y: api.game ? 200 : 236, cls: "ink", node, ms: roll + C.winnerSeconds * 1000 });
      setTimeout(() => { api.addLine(`${w.name} wins ${w.prizeText} from the ink bottle.`); secret = false; const s = held; held = null; if (s) show(s); }, roll);
    }
    function show(s) {
      if (s.note && s.note.id !== noteId) { if (noteId !== "" || last) { if (api.onair()) api.addLine(say(s.note.text, 140)); } }
      noteId = s.note ? s.note.id : noteId || "none";
      if (!s.on) { last = last || {}; secret = false; held = null; if (on) { on = false; wrap.hidden = true; document.documentElement.classList.remove("inked"); api.changed(); } last.off = true; return; }
      s = { ...s, size: Math.max(1, num(s.size)), level: num(s.level), prizeText: say(s.prizeText, 40), winner: s.winner ? { ...s.winner, name: say(s.winner.name, 32) || "someone", prizeText: say(s.winner.prizeText, 40) } : null };
      const top = Math.max(0, ...(s.cheers || []).map(num)), share = s.level / s.size, first = !on || !last || last.off, moved = !first && last.bottle === s.bottle;
      if (secret) { held = s; T.hint.textContent = "Picking a winner"; return; }
      if (!first && s.winner && s.winner.id !== wonId) { wonId = s.winner.id; if (api.onair()) { secret = true; held = s; cheer = Math.max(cheer, top); T.hint.textContent = "Picking a winner"; T.hint.classList.remove("long"); api.queue(() => winner(s.winner)); return; } }
      if (!on) { on = true; wrap.hidden = false; document.documentElement.classList.add("inked"); }
      if (first) { bottle.set(share); wonId = s.winner ? s.winner.id : ""; }   // just opened, or just switched on: show it as it is, and don't play an old winner again
      else {
        if (s.bits !== false) (s.cheers || []).filter(c => num(c) > cheer).slice(0, 3).forEach(() => bottle.splash());
        if (!moved) bottle.set(share);
        else if (s.level > last.level) { bottle.drop(share, s.level - last.level > 2); if (api.onair()) api.addLine(s.full && !last.full ? "The ink bottle is full." : `The ink bottle is at ${s.level} of ${s.size} drops.`); }
        else if (s.level < last.level) bottle.set(share);
      }
      cheer = Math.max(cheer, top); last = s; words(s); if (first) api.changed();
    }
    let fails = 0, stopped = false, timer = 0; const base = String(api.base || "").replace(/\/+$/, ""), f = api.fetchImpl || ((u, i) => root.fetch(u, i));
    async function ask() {
      if (stopped) return; clearTimeout(timer);
      try { const r = await f(`${base}/bottle?key=${encodeURIComponent(api.key || "")}`, { cache: "no-store" }); if (!r.ok) throw new Error("status " + r.status); const j = await r.json(); if (typeof j.on !== "boolean") throw new Error("not the bottle"); fails = 0; show(j); }
      catch (e) { fails++; }
      timer = setTimeout(ask, (fails ? Math.min(60, C.checkSeconds * Math.pow(2, Math.min(fails, 4))) : Math.max(3, C.checkSeconds)) * 1000);
    }
    const me = { get on() { return on; }, get state() { return last; }, ask, stop() { stopped = true; clearTimeout(timer); },
      // the line along the bottom of the screen
      lines() { return on ? [`INK BOTTLE: say hi once a stream to add a drop. ${C.free}`.trim(), C.twitchLine] : []; } };
    root.HLKInk.now = me; ask(); return me;
  }

  root.HLKInk = { start, Bottle, inside, body, levels, highlights, now: null };
  if (typeof module !== "undefined" && module.exports) module.exports = root.HLKInk;
})(typeof window !== "undefined" ? window : globalThis);
