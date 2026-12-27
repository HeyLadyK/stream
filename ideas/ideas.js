/* Doodle Slots, Lady K's drawing idea machine. Lady K types !theme to open a flash sheet, then the first people in chat each get a free spin,
   which lands on one thing to draw and one twist for it. It stops by itself when the sheet is full. A page of its own: nothing here can change the overlay.
   Ideas: ideas.txt. Settings: ideas-config.js. */
(function (root) {
"use strict";
const SIZES = ["big", "medium", "small"];
const squash = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

/* ---------- reading ideas.txt ---------- */
function parse(text) {
  const themes = [], notes = []; let t = null, size = "medium";
  String(text || "").split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(), n = i + 1; if (!line || line[0] === "#") return;
    if (line.startsWith("==")) { const name = line.replace(/^=+|=+$/g, "").trim(); if (!name) return notes.push(`Line ${n}: this theme has no name`); t = { name, big: [], medium: [], small: [] }; themes.push(t); size = "medium"; return; }
    if (!t) return notes.push(`Line ${n}: nothing is under a theme yet, so it was skipped`);
    const low = line.toLowerCase().replace(/:$/, ""); if (SIZES.includes(low)) { size = low; return; }
    const p = line.split("|").map(x => x.trim()).filter(Boolean); if (p.length < 2) return notes.push(`Line ${n}: "${line}" has no twist, so it was skipped`);
    t[size].push({ a: p[0], b: p.slice(1) });
  });
  return { themes: themes.filter(x => SIZES.some(s => x[s].length) || (notes.push(`"${x.name}" has no drawings under it`), false)), notes };
}

/* ---------- choosing ---------- */
const DULL = new Set("a an the and or with in on of for its it out by to from up at as is that are one two three still like tiny little big face made around over under being".split(" "));
const words = s => new Set(String(s).toLowerCase().match(/[a-z]+/g).filter(w => w.length > 2 && !DULL.has(w)).map(w => w.replace(/s$/, "")));
const key = (t, a, b) => squash(t) + "/" + squash(a) + "/" + squash(b);
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
function pickTheme(lib, state, rand) {   // not one of the last themes
  const keep = Math.min(lib.themes.length - 1, 16), last = new Set((state.themes || []).slice(-keep).map(squash)), fresh = lib.themes.filter(t => !last.has(squash(t.name)));
  return pick(fresh.length ? fresh : lib.themes, rand);
}
// one drawing: a thing that isn't on the sheet yet, with one of its own twists, not used lately, and as unlike the rest of the sheet as possible
function deal(lib, state, size, rand, skip) {
  const t = lib.themes.find(x => x.name === state.theme); if (!t) return null;
  const others = state.items.filter((_, i) => i !== skip), on = new Set(others.map(x => squash(x.a))); if (skip != null) on.add(squash(state.items[skip].a));
  const said = new Set(); others.forEach(x => [x.a, x.b].forEach(p => words(p).forEach(w => said.add(w))));
  const used = new Map((state.recent || []).map((k, i) => [k, i]));
  for (const relax of [false, true]) for (const s of [size, ...SIZES.filter(x => x !== size)]) {
    let best = [], low = 1e9;
    t[s].forEach(x => { if (!relax && on.has(squash(x.a))) return; x.b.forEach(b => {
      const k = key(t.name, x.a, b); if (others.some(o => o.k === k) || (skip != null && state.items[skip].k === k)) return;
      let score = used.has(k) ? 100 + used.get(k) / 1000 : 0; new Set([...words(x.a), ...words(b)]).forEach(w => { if (said.has(w)) score += 1; });
      if (score < low) { low = score; best = []; } if (score === low) best.push({ s, a: x.a, b, k }); }); });
    if (best.length) { const things = [...new Set(best.map(x => x.a))], a = pick(things, rand); return pick(best.filter(x => x.a === a), rand); }   // every thing has the same chance, however many twists it has
  }
  return null;
}
const nextSize = (state, plan) => {   // fill the gaps in the plan first
  const have = {}; state.items.forEach(x => { have[x.s] = (have[x.s] || 0) + 1; });
  const want = {}; for (const s of plan) { want[s] = (want[s] || 0) + 1; if ((have[s] || 0) < want[s]) return s; } return "small";
};
const logic = { parse, pickTheme, deal, nextSize, key, SIZES };
if (typeof module !== "undefined" && module.exports) { module.exports = logic; return; }

/* ---------- the page ---------- */
const C = root.HLK || {}, D = root.HLK_IDEAS || {}, DEMO = location.hash.includes("demo");
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
const PLAN = (D.plan || []).filter(s => SIZES.includes(s)), FREE = D.mode !== "points", MOST = Math.max(1, FREE ? D.freeSpins || 6 : D.most || 12), HOURS = (D.streamHours || 8) * 3600000, IO = D.inOutSeconds || 1.2;
const M = Object.assign({ x: 1066, y: 470, w: 486 }, D.machine), P = Object.assign({ x: 1064, y: 300, w: 152 }, D.slipAt);
const mac = $("machine"), slip = $("slip"), stage = $("stage"), lever = document.querySelector(".lever");
Object.assign(mac.style, { left: M.x + "px", top: M.y + "px", width: M.w + "px" }); Object.assign(slip.style, { left: P.x + "px", top: P.y + "px", width: P.w + "px" });
stage.style.setProperty("--io", IO + "s");
let lib = { themes: [], notes: [] };

/* the sheet is kept in this browser's storage: OBS keeps it through a refresh and from one stream to the next */
const KEY = DEMO ? "hlk-ideas-demo2" : "hlk-ideas";
const blank = () => ({ v: 1, theme: "", items: [], recent: [], themes: [], done: [], off: false, seen: [], live: 0, round: null });
let S = blank(); try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && Array.isArray(s.items)) S = Object.assign(blank(), s); } catch (e) {}
function save() { S.recent = S.recent.slice(-700); S.done = S.done.slice(-60); S.themes = S.themes.slice(-30); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (api.onChange) api.onChange(); }

/* ---------- sound: soft clicks as the words pass, a low note when they stop ---------- */
let ac = null; const VOL = Math.max(0, Math.min(1, D.volume == null ? 0.05 : D.volume));
function blip(freq, long, loud, type) {
  if (!VOL) return; try { ac = ac || new (root.AudioContext || root.webkitAudioContext)(); if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type || "triangle"; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .7, t + long);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(VOL * loud, t + .006); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + long + .02); } catch (e) {}
}

/* ---------- the reels ---------- */
function fit(cell, h) { let s = parseFloat(getComputedStyle(cell).fontSize); while (s > 18 && (cell.firstChild.offsetHeight > h - 10 || cell.firstChild.scrollWidth > cell.clientWidth - 30)) { s -= 1; cell.style.fontSize = s + "px"; } }
function still(reel, text) { const h = reel.clientHeight, st = reel.firstElementChild; st.getAnimations().forEach(a => a.cancel()); st.style.transform = ""; st.replaceChildren(cell(text, h)); fit(st.firstChild, h); }
function cell(text, h) { const c = el("div", "cell"); c.style.height = h + "px"; c.appendChild(el("span", "", text)); return c; }
async function roll(reel, from, others, land, seconds) {
  const h = reel.clientHeight, st = reel.firstElementChild, all = [land, ...others, from || ""]; st.getAnimations().forEach(a => a.cancel());
  st.replaceChildren(...all.map(t => cell(t, h))); [...st.children].forEach(c => fit(c, h));
  const top = -(all.length - 1) * h, a = st.animate([{ transform: `translateY(${top}px)` }, { transform: "translateY(0)" }], { duration: seconds * 1000, easing: "cubic-bezier(.35,.05,.25,1)", fill: "forwards" });
  let row = all.length - 1, going = true; const watch = () => { if (!going) return; const y = new DOMMatrixReadOnly(getComputedStyle(st).transform).m42, r = Math.round(-y / h); if (r !== row) { row = r; blip(520, .05, .55); } requestAnimationFrame(watch); }; watch();
  await Promise.race([a.finished.catch(() => {}), wait(seconds + 1)]); going = false; st.style.transform = "translateY(0)"; a.cancel(); still(reel, land); blip(196, .35, 1, "sine");
}
const some = (list, n, not) => { const l = list.filter(x => x !== not), out = []; while (l.length && out.length < n) out.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return out; };
function pull() { lever.classList.add("pull"); setTimeout(() => lever.classList.remove("pull"), 900); }
const SAY = { big: "Big one", medium: "Medium", small: "Small" }, short = n => { const a = Array.from(String(n || "")); return a.length > 20 ? a.slice(0, 19).join("") + "\u2026" : a.join(""); };
const showing = () => !mac.classList.contains("away");
async function bring() { slip.classList.add("away"); if (!showing()) { mac.classList.remove("away"); await wait(IO); } }
function top() { $("kicker").textContent = "Doodle Slots"; $("theme").textContent = S.theme; $("theme").style.fontSize = S.theme.length > 18 ? "28px" : ""; }
function mode(list) { $("list").hidden = !list; $("face").hidden = list; $("face").style.display = list ? "none" : ""; if (!list) mac.style.top = M.y + "px"; }

async function themeSpin(name, by, before) {
  const t = (name && lib.themes.find(x => squash(x.name) === squash(name))) || pickTheme(lib, S, Math.random), was = before || S.theme;
  Object.assign(S, { theme: "", items: [] }); mode(false); $("face").classList.add("one"); $("kicker").textContent = "Theme for the next sheet"; $("theme").textContent = "Doodle Slots"; $("theme").style.fontSize = ""; $("what").textContent = ""; $("who").textContent = by ? "spun by " + short(by) : "";
  still($("r1"), was); await bring(); pull(); await wait(.4);
  await roll($("r1"), was, some(lib.themes.map(x => x.name), 8, t.name), t.name, D.spinSeconds || 4.5);
  S.theme = t.name; S.themes.push(t.name); if (S.round) S.round.picked = true; save(); $("what").textContent = "Theme picked";
}
async function drawSpin(at, by, login) {   // at: the place on the sheet to replace, or null for a new one. login: whose free spin this is
  const mine = sheetNo;
  const again = at != null && S.items[at], size = again ? S.items[at].s : nextSize(S, PLAN);
  const it = deal(lib, S, size, Math.random, again ? at : null); if (!it) return;
  if (again) by = by || S.items[at].by;
  const t = lib.themes.find(x => x.name === S.theme), all = SIZES.flatMap(s => t[s]);
  mode(false); $("face").classList.remove("one"); top(); $("what").textContent = again ? "Spinning again" : "Spinning"; $("who").textContent = by ? (login ? "spun by " : "for ") + short(by) : "";
  still($("r1"), ""); still($("r2"), ""); await bring(); pull(); await wait(.4);
  const sec = D.spinSeconds || 4.5;
  await Promise.all([roll($("r1"), "", some(all.map(x => x.a), 7, it.a), it.a, sec * .75), roll($("r2"), "", some(all.flatMap(x => x.b), 9, it.b), it.b, sec)]);
  if (mine !== sheetNo) return;   // !theme was typed while the words were rolling: this one belongs to the old sheet
  it.by = by || ""; if (login) S.round.waiting = S.round.waiting.filter(p => p.l !== login); if (again) S.items[at] = it; else S.items.push(it); S.recent.push(it.k); save();
  $("kicker").textContent = `${SAY[it.s]}, number ${(again ? at : S.items.length - 1) + 1}${FREE ? " of " + MOST : ""}`; $("what").textContent = by ? "" : "Added to the sheet";   // the name gets the whole bottom line
}
async function showList(full) {
  top(); mode(true); const box = $("list"); box.replaceChildren(); box.classList.toggle("many", S.items.length > 6);
  const ol = el("ol"); S.items.forEach((x, i) => { const li = el("li", x.drawn ? "drawn" : ""); li.append(el("b", "", String(i + 1)), el("span", "", `${x.a}, ${x.b}`)); ol.appendChild(li); });
  if (S.items.length) box.appendChild(ol); else box.append("Nothing on the sheet yet.");
  $("what").textContent = full ? "The sheet is full" : S.items.length ? `${S.items.filter(x => x.drawn).length} of ${S.items.length} drawn` : ""; $("who").textContent = "";
  mac.style.top = Math.max(20, Math.min(M.y, 1026 - mac.offsetHeight)) + "px";   // a long list grows upward, so it never covers the taskbar
  await bring();
}

/* ---------- one thing at a time ---------- */
const line = []; let busy = false, sheetNo = 0, typed = 0;   // typed: 1 while a !spin is rolling
const upNext = () => S.items.findIndex(x => !x.drawn);
function slipNow() {
  const i = upNext(), x = S.items[i]; if (D.slip === false || S.off || !x) { slip.classList.add("away"); return; }
  slip.replaceChildren(el("small", "", S.theme), el("em", "", x.a), document.createTextNode(x.b), el("small", "n", `Number ${i + 1} of ${S.items.length}`)); const em = slip.querySelector("em"); for (let f = 21; f > 13 && em.scrollWidth > em.clientWidth; f--) em.style.fontSize = f - 1 + "px";   // a long word gets smaller, never split
  slip.classList.remove("away");
}
async function run() {
  if (busy) return; busy = true;
  let job; while ((job = line.shift() || freeJob())) {
    if (S.off && job.kind !== "list") continue;
    try {
      if (job.kind === "theme") await themeSpin(job.name, job.by, job.before);
      else if (job.kind === "free") { const n = sheetNo; await drawSpin(null, job.who.n, job.who.l); if (n === sheetNo && S.round.waiting[0] === job.who) { S.round.waiting.shift(); save(); } }
      else if (job.kind === "list") await showList();
      else if (job.kind === "again") { const at = job.at == null ? S.items.length - 1 : job.at; if (!S.items[at]) continue; await drawSpin(at, job.by); }
      else { if (!S.theme || !lib.themes.some(t => t.name === S.theme)) { await themeSpin("", job.by); await wait(4); }
        if (S.items.length >= MOST) await showList(true); else { typed = 1; await drawSpin(null, job.by); } }
    } catch (e) { console.error(e); if (job.kind === "free") S.round.waiting = S.round.waiting.filter(p => p !== job.who); }
    typed = 0; let left = D.holdSeconds || 20; const started = Date.now(); while ((Date.now() - started) / 1000 < (line.length || freeJob() ? Math.min(left, D.busyHoldSeconds || 11) : left) && !api.hurry) await wait(.25); api.hurry = false;
  }
  mac.classList.add("away"); await wait(IO * .6); busy = false; if (line.length || freeJob()) run(); else slipNow();
}
const add = job => { if (line.length < 20) line.push(job); run(); };

/* ---------- free spins for the first people in chat ----------
   S.seen is who has chatted this stream, in the order they came. S.round is the open sheet: got is everyone who has had a spin given to them,
   waiting is the ones whose drawing hasn't landed yet. All of it is saved as it changes, so a refresh carries on where it was: nobody
   gets a second spin, and nobody waiting loses theirs. */
const SKIP = new Set([C.channel, ...(D.skip || [])].map(x => String(x || "").toLowerCase()).filter(Boolean));
const current = () => FREE && S.round && Date.now() - S.round.at < HOURS;
const freeJob = () => (current() && S.round.picked && !S.off && S.round.waiting.length ? { kind: "free", who: S.round.waiting[0] } : null);
const spots = () => MOST - S.items.length - typed - line.filter(j => j.kind === "draw").length - (current() ? S.round.waiting.length : 0);
function give() {   // hand the spins that are left to whoever came first
  if (!current() || S.round.closed) return; let any = false;
  for (const p of S.seen) { if (spots() <= 0) break; if (S.round.got.includes(p.l)) continue; S.round.got.push(p.l); S.round.waiting.push({ l: p.l, n: p.n }); any = true; }
  if (any) { save(); run(); }
}
function hello(login, name) {   // someone chatted
  if (!FREE || !onAir) return false; const l = String(login || "").toLowerCase(); if (!l || SKIP.has(l)) return false;
  const now = Date.now(); S.seen = S.seen.filter(p => now - p.t < HOURS); if (S.seen.length >= 60 || S.seen.some(p => p.l === l)) return false;
  S.seen.push({ l, n: String(name || login), t: now }); save(); give(); return true;
}
function openSheet(name) {   // !theme: a new sheet, open to the first people in chat
  const before = S.theme; sheetNo++; for (let i = line.length; i--;) if (line[i].kind !== "list") line.splice(i, 1); typed = 0;
  S.seen = S.seen.filter(p => Date.now() - p.t < HOURS); S.off = false; Object.assign(S, { theme: "", items: [], round: { at: Date.now(), want: name, picked: false, got: [], waiting: [], closed: false, live: onAir && inObs } }); save();
  line.unshift({ kind: "theme", name, before }); give(); run();
}
function carryOn() { if (current() && !S.round.picked && !line.some(j => j.kind === "theme")) line.unshift({ kind: "theme", name: S.round.want }); if (line.length || freeJob()) run(); }
/* Which stream is it? The same rule as the credits: OBS tells the page when it goes live, and going live after more than 30 minutes off air is a
   new stream, so the list of who has chatted starts empty. Chat while OBS is off air doesn't count. In a browser tab everything counts, for 8 hours. */
const inObs = !!root.obsstudio, SAME = (+(C.credits || {}).sameStreamMinutes > 0 ? +C.credits.sameStreamMinutes : 30) * 60000; let onAir = !inObs;
function live(is) {
  if (is && !onAir) { if (Date.now() - (S.live || 0) > SAME) { S.seen = []; if (S.round && S.round.live) S.round.closed = true; } if (S.round && !S.round.closed) S.round.live = true; }
  onAir = is; if (is) { S.live = Date.now(); save(); }
}
function watchObs() {
  const ask = () => { try { root.obsstudio.getStatus(s => { if (s && typeof s.streaming === "boolean") live(s.streaming); }); } catch (e) {} };
  ask(); setInterval(ask, 30000); root.addEventListener("obsStreamingStarted", () => live(true)); root.addEventListener("obsStreamingStopped", () => { onAir = false; });
}

/* ---------- where spins come from ---------- */
// A channel point redeem, from anywhere (the shop-alerts Worker will call this): { id, title, name, login }
function redeemed(ev) {   // only in the points mode
  if (FREE || !ev || squash(ev.title) !== squash(D.reward || "Doodle Slots")) return false;
  if (ev.id) { if (S.done.includes(ev.id)) return true; S.done.push(ev.id); save(); }
  add({ kind: "draw", by: String(ev.name || ev.login || "") }); return true;
}
// Lady K and her mods: !theme · !theme valentine · !spin · !spin 3 · !respin · !respin 3 · !drawn · !drawn 3 · !sheet · !sheet off · !sheet on
function command(text) {
  const m = String(text).trim().match(/^!(theme|spin|respin|drawn|sheet)\b\s*(.*)$/i); if (!m) return false; const what = m[1].toLowerCase(), arg = m[2].trim(), n = /^#?\d+$/.test(arg) ? +arg.replace("#", "") : null;
  if (what === "sheet") { if (/^off$/i.test(arg)) { S.off = true; line.length = 0; api.hurry = busy; save(); slipNow(); } else { if (S.off) { S.off = false; save(); slipNow(); carryOn(); } if (!/^on$/i.test(arg)) add({ kind: "list" }); } return true; }
  if (what === "theme") { const q = squash(arg), hit = q && (lib.themes.find(t => squash(t.name) === q) || lib.themes.find(t => squash(t.name).includes(q))); if (q && !hit) return true; if (FREE) { openSheet(hit ? hit.name : ""); return true; } add({ kind: "theme", name: hit ? hit.name : "" }); return true; }
  if (what === "spin" && FREE) {   // fills what's left of an open sheet
    if (!S.theme && !(S.round && !S.round.picked && current())) return true;
    let any = false; for (let i = 0; i < Math.min(n || 1, MOST) && spots() > 0; i++) { line.push({ kind: "draw" }); any = true; }
    if (any) run(); else if (S.items.length >= MOST) add({ kind: "list" }); return true;
  }
  if (what === "spin") { for (let i = 0; i < Math.min(n || 1, 6); i++) add({ kind: "draw" }); return true; }
  if (what === "respin") { if (n == null || S.items[n - 1]) add({ kind: "again", at: n == null ? null : n - 1 }); return true; }
  const i = n == null ? upNext() : n - 1; if (S.items[i]) { S.items[i].drawn = n == null ? true : !S.items[i].drawn; save(); if (!busy) slipNow(); } return true;
}
function parseIrc(raw) {
  const out = { tags: {} }; let s = raw; if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1); }); s = s.slice(i + 1); }
  const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null; out.login = m[1].split("!")[0]; out.cmd = m[2]; out.text = m[4] || ""; return out;
}
function irc(m) {
  if (!m || m.cmd !== "PRIVMSG") return false; const t = m.tags || {}, b = t.badges || "";
  if (!/broadcaster|bot-badge/.test(b) && !(t["source-room-id"] && t["source-room-id"] !== t["room-id"])) hello(m.login, t["display-name"] || m.login);   // not Lady K, not a bot, not another channel's shared chat
  return /broadcaster|moderator/.test(b) ? command(m.text) : false;
}
function chat(channel) {   // reads chat without signing in: who said something first, and Lady K's and her mods' commands
  let ws, tries = 0; const again = () => setTimeout(go, Math.min(30000, 2000 * ++tries));
  function go() { try { ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"); } catch (e) { return again(); }
    ws.onopen = () => { tries = 0; ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000))); ws.send("JOIN #" + channel); };
    ws.onmessage = e => String(e.data).split("\r\n").forEach(l => { if (!l) return; if (l.startsWith("PING")) return ws.send("PONG :tmi.twitch.tv"); irc(parseIrc(l)); }); ws.onclose = again; }
  go();
}

const api = { redeemed, command, irc, S: () => S, lib: () => lib, add, isBusy: () => busy, waits: () => !!(line.length || freeJob()), live, hello, FREE, line, hurry: false, onChange: null, KEY, MOST, PLAN };
root.HLK_IDEAS_API = api;
async function start() {
  try { const r = await fetch("ideas.txt", { cache: "no-cache" }); if (!r.ok) throw new Error("status " + r.status); lib = parse(await r.text()); } catch (e) { console.error("ideas.txt didn't load", e); }
  if (document.fonts) await Promise.race([Promise.all([document.fonts.load('36px "Fontdiner Swanky"'), document.fonts.load('28px "Special Elite"')]).catch(() => {}), wait(3)]);
  if (S.theme && !lib.themes.some(t => t.name === S.theme) && !S.items.length) S.theme = "";
  if (inObs && !DEMO) watchObs(); slipNow(); carryOn(); if (DEMO) return root.HLK_IDEAS_DEMO && root.HLK_IDEAS_DEMO(api);
  const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, ""); if (chan && lib.themes.length) chat(chan);
}
if (DEMO) { document.documentElement.classList.add("demo"); const s = el("script"); s.src = "demo.js?v=5"; s.onload = start; s.onerror = start; document.body.appendChild(s); } else start();
})(typeof window !== "undefined" ? window : globalThis);
