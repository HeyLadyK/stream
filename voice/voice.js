/* Lady K's voice lines, the playing side. One line plays at a time, the music dips under it, and Stop ends it.
   HLKVoice.player  plays the clips (the overlay and the test page both use it)
   HLKVoice.link    the overlay's side: while the buttons page is open on her phone, asks the shop-alerts Worker once a second
                    whether a button was pressed. With no phone open it doesn't ask at all. */
(function (root) {
  "use strict";
  const AGAIN = 1500;        // the same button twice this fast counts as one press
  const LONGEST = 45000;     // a line that never reports its end is let go after this

  /* o.lines, o.volume() 0..1, o.dip(on), and maybe: o.asset(path), o.next(key, list), o.standIns, o.onState(state), o.makeAudio(src) */
  function player(o) {
    const asset = o.asset || (p => p), make = o.makeAudio || (src => new Audio(src));
    const turn = {}, next = o.next || ((key, list) => { turn[key] = ((turn[key] ?? -1) + 1) % list.length; return list[turn[key]]; });
    const files = l => (o.standIns ? (l.clips || []).length ? l.clips : l.stand : l.clips) || [];
    const find = id => (o.lines || []).find(l => l.id === id && files(l).length);
    let cur = null, wait = null, lastId = "", lastAt = -1e9, got = 0;
    const tell = () => { try { o.onState && o.onState(state()); } catch (e) {} };
    const state = () => ({ on: cur ? cur.n : 0, id: cur ? cur.id : "", next: wait ? wait.id : "", nextN: wait ? wait.n : 0, got });
    function play(p) {
      const l = find(p.id); if (!l) { cur = null; return finish(); }
      const a = make(asset(next("hlk-line-" + l.id, files(l)))), me = cur = { n: p.n, id: p.id, a };
      const over = () => { if (cur === me) { clearTimeout(me.cap); cur = null; finish(); } };
      me.cap = setTimeout(() => { try { a.pause(); } catch (e) {} over(); }, LONGEST); me.cap.unref && me.cap.unref();
      a.volume = Math.max(0, Math.min(1, o.volume ? o.volume() : 1)); a.onended = a.onerror = over;
      o.dip && o.dip(true); tell();
      Promise.resolve(a.play()).catch(over);
    }
    function finish() {
      if (wait) { const w = wait; wait = null; return play(w); }
      o.dip && o.dip(false); tell();
    }
    return {
      // a press while a line is playing waits for it to finish; a newer press takes the waiting place
      press(id, n) {
        n = n || got + 1; if (n > got) got = n;
        const now = Date.now(); if (!find(id) || (id === lastId && now - lastAt < AGAIN)) return tell();
        lastId = id; lastAt = now;
        if (cur) { wait = { id, n }; tell(); } else play({ id, n });
      },
      stop(n) {
        if (n > got) got = n; wait = null; lastId = ""; const c = cur; if (!c) return tell();
        clearTimeout(c.cap); c.a.onended = c.a.onerror = null; cur = null; let k = 0; const v = c.a.volume;   // a short fade, so it doesn't click off
        const t = setInterval(() => { k++; c.a.volume = Math.max(0, v * (1 - k / 5)); if (k >= 5) { clearInterval(t); try { c.a.pause(); } catch (e) {} } }, 30);
        finish();
      },
      ready() { (o.lines || []).forEach(l => files(l).forEach(f => { const a = make(asset(f)); a.preload = "auto"; a.load && a.load(); })); },   // fetched ahead, so a press starts at once
      state
    };
  }

  /* o.base, o.key, o.player, o.onAir(). wake() is called by the shop alerts' regular check when the phone page is open */
  function link(o) {
    const base = String(o.base || "").replace(/\/+$/, ""), f = o.fetchImpl || ((u, i) => root.fetch(u, i));
    const every = o.everyMs || 1000, later = o.setTimeoutImpl || ((fn, ms) => setTimeout(fn, ms));
    let running = false, after = 0, fails = 0;
    async function ask() {
      if (!running) return;
      if (o.onAir && !o.onAir()) { running = false; return; }   // the other scene is on air and answers
      const s = o.player.state();
      try {
        const r = await f(`${base}/voice/next?key=${encodeURIComponent(o.key || "")}&after=${after}&on=${s.on}`, { cache: "no-store" });
        if (!r.ok) throw new Error("status " + r.status);
        const j = await r.json(); fails = 0;
        for (const p of j.presses || []) {
          if (!(p.n > after)) continue; after = p.n;
          if (p.line === "stop") o.player.stop(p.n); else o.player.press(p.line, p.n);
        }
        if (!j.phone && !o.player.state().on) { running = false; return; }   // the phone page was closed
      } catch (e) { if (++fails > 20) { running = false; return; } }   // the regular check wakes it again
      later(ask, fails ? Math.min(10000, every * (1 + fails)) : every);
    }
    return { wake() { if (running || (o.onAir && !o.onAir())) return; running = true; fails = 0; o.player.ready(); ask(); }, get running() { return running; } };
  }

  const api = { player, link };
  root.HLKVoice = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
