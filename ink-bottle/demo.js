/* The ink bottle on the overlay's test page (#demo): a pretend Worker inside the page, with the same rules as the real one
   (shop-alerts/src/ink.js, which has its own tests). Kept in this browser only, so a reload can be tried too. */
window.HLKInkDemo = function (o) {
  "use strict";
  const KEY = "hlk-ink-demo", SIZE = 40, CAP = 5, fresh = () => ({ on: true, bits: true, stream: 1, bottle: 1, drops: { 1: 0 }, chatted: {}, joined: {}, odd: {}, ent: { 1: {} }, seq: 0, cheers: [], picks: [], n: 0, note: null });
  let s; try { s = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { s = fresh(); }
  let down = false; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} };
  const full = b => (s.drops[b] || 0) >= SIZE, into = () => { let b = s.bottle; while (full(b)) b++; return b; };
  const join = who => { for (const b of new Set([s.bottle, into()])) { const k = b + ":" + s.stream + ":" + who; if (s.joined[k]) continue; s.joined[k] = 1; const e = s.ent[b] = s.ent[b] || {}; e[who] = Math.min(CAP, (e[who] || 0) + 1); } };
  const add = n => { const b = into(); s.drops[b] = (s.drops[b] || 0) + n; };
  const act = {
    chat(who) { if (!s.on) return; const k = s.stream + ":" + who; join(who); if (!s.chatted[k]) { s.chatted[k] = 1; add(1); } },
    sub(who, n = 1) { if (!s.on) return; if (who) join(who); add(2 * n); },
    cheer(who, bits) { if (!s.on || !s.bits) return; join(who); const k = s.stream + ":" + who, was = s.odd[k] || 0; s.odd[k] = was + bits; add(Math.floor((was + bits) / 100) - Math.floor(was / 100)); s.cheers.push(++s.seq); s.cheers = s.cheers.slice(-5); },
    pick(again) {
      const open = s.picks.find(p => !p.done), b = again ? open && open.bottle : s.bottle; if (again && !open) return note("There's no unclaimed winner to pick again");
      if (!again && !full(b)) return note(`The ink bottle isn't full yet: ${Math.min(SIZE, s.drops[b] || 0)} of ${SIZE} drops`);
      const e = s.ent[b] || {}, hat = Object.entries(e).flatMap(([w, n]) => Array(n).fill(w)); if (!hat.length) return note(again ? "Nobody else is left in that bottle's drawing" : "The ink bottle is full, but nobody is in the drawing yet. Anyone who chats now is in");
      const name = hat[Math.floor(Math.random() * hat.length)], names = Object.keys(e).filter(w => w !== name).sort(() => Math.random() - .5).slice(0, 5); delete e[name];
      if (again) { open.turn++; open.name = name; open.names = names; return; }
      s.picks.forEach(p => { p.done = true; p.name = ""; }); s.picks.push({ bottle: b, turn: 1, prize: s.picks.some(p => p.prize === "sticker") ? "doodle" : "sticker", name, names }); s.bottle = b + 1; s.drops[s.bottle] = s.drops[s.bottle] || 0;
    },
    claimed() { const p = s.picks.find(x => !x.done); if (!p) return note("There's no unclaimed prize"); p.done = true; p.name = ""; delete s.ent[p.bottle]; note("Prize claimed. That bottle's names are cleared"); },
    stream() { s.stream++; }, on(v) { s.on = v; note(v ? "The ink bottle is on" : "The ink bottle is off"); }, bits(v) { s.bits = v; note(v ? "Bits add drops to the ink bottle" : "Bits don't count for the ink bottle now"); },
    reset() { s = fresh(); }
  };
  const note = text => { s.note = { id: String(++s.n), text }; }, TXT = { sticker: "one sticker", doodle: "a live doodle" };
  const state = () => { if (!s.on) return { on: false, note: s.note }; const p = s.picks.find(x => !x.done), prize = s.picks.some(x => x.prize === "sticker") ? "doodle" : "sticker";
    return { on: true, bits: s.bits, size: SIZE, bottle: s.bottle, level: Math.min(SIZE, s.drops[s.bottle] || 0), full: full(s.bottle), people: Object.keys(s.ent[s.bottle] || {}).length, prize, prizeText: TXT[prize], cheers: s.cheers, note: s.note, winner: p ? { id: p.bottle + "." + p.turn, name: p.name, names: p.names, prize: p.prize, prizeText: TXT[p.prize] } : null }; };
  const fetchImpl = async () => { if (down) throw new Error("dropped"); return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(state())) }; };

  function buttons(panel, chat) {
    const people = ["moonbeam_mo", "TapeHead88", "vhs_val", "cosmic_carl", "GlitterGhoul", "radarlove", "orbit_olive", "a_very_long_viewer_name_x"]; let k = 0, x = 0;
    const box = document.createElement("div"); box.id = "inkDemo"; const h = document.createElement("h4"); h.textContent = "Ink bottle (made-up viewers, nothing here touches the stream)"; const tell = document.createElement("p"); tell.id = "inkSaid"; tell.setAttribute("aria-live", "polite"); box.append(h);
    const btn = (label, fn) => { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => { fn(); save(); report(); if (window.HLKInk.now) window.HLKInk.now.ask(); }; box.append(b); };
    const report = () => { const e = s.ent[s.bottle] || {}; tell.textContent = `Stream ${s.stream}, bottle ${s.bottle}: ${Math.min(SIZE, s.drops[s.bottle] || 0)} of ${SIZE} drops. In the drawing: ${Object.entries(e).map(([w, n]) => `${w} (${n})`).join(", ") || "nobody"}. Next prize: ${s.on ? TXT[state().prize] : "off"}.`; };
    btn("A viewer's first chat", () => { const w = people[k++ % people.length]; chat(w, "morning!"); act.chat(w); }); btn("moonbeam_mo chats again", () => { chat("moonbeam_mo", "still here"); act.chat("moonbeam_mo"); });
    btn("cosmic_carl gives 50 Bits", () => act.cheer("cosmic_carl", 50)); btn("vhs_val gives 300 Bits", () => act.cheer("vhs_val", 300)); btn("radarlove subs", () => act.sub("radarlove")); btn("orbit_olive gifts 5 subs", () => act.sub("orbit_olive", 5)); btn("Hidden gift of 2", () => act.sub("", 2));
    btn("Fill it up", () => { act.chat("moonbeam_mo"); act.chat("cosmic_carl"); act.chat("vhs_val"); while (!full(s.bottle)) act.sub("late_larry" + (++x % 4)); });
    btn("Lady K types !pickwinner", () => act.pick()); btn("!repick", () => act.pick(true)); btn("!claimed", () => act.claimed()); btn("New stream", () => act.stream()); btn("Reload the page", () => { save(); setTimeout(() => location.reload(), 100); });
    btn("!bottle bits off", () => act.bits(false)); btn("!bottle bits on", () => act.bits(true)); btn("!bottle off", () => act.on(false)); btn("!bottle on", () => act.on(true)); btn("Connection drops for 20 seconds", () => { down = true; setTimeout(() => { down = false; if (window.HLKInk.now) window.HLKInk.now.ask(); }, 20000); }); btn("Start over", () => act.reset());
    box.append(tell); report(); panel.appendChild(box);
  }
  return { fetchImpl, buttons, act, get state() { return s; } };
};
