/* Lady K's Doodle Dudes: a little character for each viewer, strolling along the bottom of the stream. Everyone gets a plain one
   the first time they chat; channel points change his parts or make him bigger. A page of its own, so the overlay doesn't know about it and nothing here can change the overlay.
   Settings: dudes-config.js. Rewards come from Streamer.bot (the same connection the overlay uses); chat is read
   anonymously from Twitch, only to make a dude hop when his viewer says something. */
(() => {
const C = window.HLK || {}, D = window.HLK_DUDES || {};
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const rnd = (a, b) => a + Math.random() * (b - a);
const squash = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
const low = s => String(s || "").toLowerCase().replace(/^@/, "").trim();
const DEMO = location.hash.includes("demo"), GAME = /[?&]game=1\b/.test(location.search);
const GEAR = D.gear || {}, FEET = 0.94;
const SIZE = GAME ? D.sizeInGame || 150 : D.size || 170;
const HOP = Math.max(0, D.hopHeight == null ? 22 : D.hopHeight), SPEED = D.walkSpeed || 36, REST = D.restSeconds || [9, 26];
const MOST = Math.max(1, D.most || 10), QUIET = (D.quietMinutes || 120) * 60000;

/* ---------- where they may walk: along the top of the taskbar, left of the ticker and chat ---------- */
// top is the lowest edge of the iPad picture (or the game's screen); the strip is cut off there, so nothing can cover it
const LANE = GAME ? { x1: 62, x2: 1240, right: 1312, floor: 1037, top: 853 } : { x1: 62, x2: 1165, right: 1230, floor: 1037, top: 820 };
const yard = $("yard"), stage = $("stage");
Object.assign(yard.style, { top: LANE.top + "px", width: LANE.right + "px", height: LANE.floor + 6 - LANE.top + "px" });

/* ---------- the parts: Lady K's drawings, or plain gray stand-ins until there are any ---------- */
// Everything is drawn on one 2000 x 2000 canvas. One arm hangs from the shoulder dot and one leg from the hip dot; the page
// draws each twice, moves them to the edge of whichever body he has, and swings them from the dot to walk.
const U = 2000, SHOULDER = [1330, 1080], HIP = [1130, 1440], BRIM = 640;
const TYPES = ["body", "face", "hands", "legs"].filter(t => D.parts && D.parts[t]), PARTS = D.parts || {}, PICK = TYPES.filter(t => (D.choose || TYPES).includes(t)), PLAIN = D.plain || {}, GROW = D.growth || [1, 1.13, 1.26, 1.38];
const svg = body => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 2000" width="400" height="400">${body}</svg>`);
const GRAY = 'fill="#bdbdbd" stroke="#555" stroke-width="34" stroke-dasharray="90 50"', STICK = 'fill="none" stroke="#555" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"';
const LINE = 'fill="none" stroke="#444" stroke-width="40" stroke-linecap="round"', BLUE = 'fill="#9db8d6" stroke="#3c5876" stroke-width="30" stroke-dasharray="80 44"';
const LEG = `<path d="M1130 1440V1800" ${STICK}/>`, ARM = `<path d="M1330 1080Q1480 1110 1560 1230" ${STICK}/>`, dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#444"/>`;
const STANDIN = {   // simple test shapes, not art
  "body/heart": `<path d="M1000 860C900 590 560 640 600 960C630 1180 850 1360 1000 1500C1150 1360 1370 1180 1400 960C1440 640 1100 590 1000 860Z" ${GRAY}/>`,
  "body/banana": `<path d="M900 640C690 950 740 1350 1000 1500L1130 1480C960 1300 950 1000 1060 660Z" ${GRAY}/>`,
  "body/eyeball": `<circle cx="1000" cy="1070" r="410" ${GRAY}/>`,
  "body/coffin": `<path d="M800 650H1200L1390 900L1180 1480H820L610 900Z" ${GRAY}/>`,
  "face/happy": dot(910, 950, 42) + dot(1110, 950, 42) + `<path d="M880 1080Q1010 1200 1140 1080" ${LINE}/>`,
  "face/grumpy": dot(910, 970, 42) + dot(1110, 970, 42) + `<path d="M840 860L970 910M1180 860L1050 910M900 1130H1120" ${LINE}/>`,
  "face/sleepy": `<path d="M850 960H970M1050 960H1170" ${LINE}/>` + dot(1010, 1110, 48),
  "face/spooky": `<circle cx="900" cy="950" r="72" ${LINE}/><circle cx="1120" cy="950" r="72" ${LINE}/><path d="M870 1120L920 1170L970 1120L1020 1170L1070 1120L1120 1170" ${LINE}/>`,
  "hands/gloves": ARM + `<circle cx="1590" cy="1270" r="78" ${GRAY}/>`,
  "hands/claws": ARM + `<path d="M1560 1230L1680 1240M1560 1230L1640 1330M1560 1230L1560 1350" ${STICK}/>`,
  "hands/bones": ARM + dot(1540, 1290, 50) + dot(1620, 1240, 50),
  "legs/boots": LEG + `<rect x="1080" y="1700" width="250" height="180" ${GRAY}/>`,
  "legs/sneakers": LEG + `<ellipse cx="1200" cy="1820" rx="150" ry="60" ${GRAY}/>`,
  "legs/bird feet": LEG + `<path d="M1130 1800L1290 1850M1130 1800L1180 1855M1130 1800L1050 1850" ${STICK}/>`,
  "gear/top hat": `<rect x="790" y="250" width="420" height="330" ${BLUE}/><rect x="650" y="560" width="700" height="80" ${BLUE}/>`,
  "gear/bow tie": `<path d="M830 1210L1000 1280L830 1350Z M1170 1210L1000 1280L1170 1350Z" ${BLUE}/>`,
  "gear/balloon": `<path d="M1590 1270L1700 830" fill="none" stroke="#3c5876" stroke-width="22"/><circle cx="1700" cy="640" r="200" ${BLUE}/>`,
  "gear/roller skates": `<rect x="1050" y="1690" width="270" height="110" ${BLUE}/><circle cx="1110" cy="1845" r="36" fill="#3c5876"/><circle cx="1260" cy="1845" r="36" fill="#3c5876"/>`
};
const anyPart = { body: `<rect x="640" y="660" width="720" height="820" ${GRAY}/>`, face: STANDIN["face/happy"], hands: STANDIN["hands/gloves"], legs: STANDIN["legs/boots"], gear: `<rect x="860" y="380" width="280" height="260" ${BLUE}/>` };
const PIC = {}, FIT = {}, TOPS = {};   // id -> the picture; for a body, where its edges are; how far down a drawing starts
function pixels(src) {   // which of 200 x 200 squares have anything drawn in them; null if the picture won't load
  return new Promise(res => { const i = new Image(); i.onerror = () => res(null); i.onload = () => { try {
    const n = 200, cv = document.createElement("canvas"); cv.width = cv.height = n; const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n);
    const a = x.getImageData(0, 0, n, n).data; res((px, py) => px >= 0 && py >= 0 && px < U && py < U && a[(Math.floor(py / 10) * n + Math.floor(px / 10)) * 4 + 3] > 90); } catch (e) { res(null); } }; i.src = src; });
}
const first = (from, to, step, ok) => { for (let v = from; step > 0 ? v <= to : v >= to; v += step) if (ok(v)) return v; return null; };
function fitBody(op) {   // so any shape works: legs and arms start at the body's own edge, and a hat sits on its own top
  const f = { gap: 130, dy: 0, left: 670, right: 1330, top: 700, hat: 1000 }; if (!op) return f;
  for (let g = 130; g >= 20; g -= 10) { const l = first(1990, 700, -10, y => op(1000 - g, y)), r = first(1990, 700, -10, y => op(1000 + g, y)); if (l != null && r != null) { f.gap = g; f.dy = Math.max(-400, Math.min(450, HIP[1] + 40 - Math.min(l, r))); break; } }
  const rows = [1040, 1060, 1080, 1100, 1120], R = rows.map(y => first(1990, 0, -10, x => op(x, y))).filter(v => v != null), L = rows.map(y => first(0, 1990, 10, x => op(x, y))).filter(v => v != null);
  if (R.length) { f.right = Math.max(...R) - 45; f.left = Math.min(...L) + 45; if (f.left > f.right) f.left = f.right = (f.left + f.right) / 2; }
  const t = first(0, 1990, 10, y => first(820, 1180, 10, x => op(x, y)) != null);
  if (t != null) { f.top = t; const xs = []; for (let x = 700; x <= 1300; x += 10) if (op(x, t + 30)) xs.push(x); if (xs.length) f.hat = (xs[0] + xs[xs.length - 1]) / 2; }
  return f;
}
async function loadPart(type, name, file) {   // a drawing that won't load falls back to the stand-in, so a typo never leaves a blank
  const id = type + "/" + name, own = STANDIN[id] || anyPart[type]; let src = file || svg(own), op = await pixels(src);
  if (!op && file) { src = svg(own); op = await pixels(src); }
  PIC[id] = src; if (type === "body") FIT[name] = fitBody(op);
  const t = op && first(0, 1990, 10, y => first(0, 1990, 10, x => op(x, y)) != null); TOPS[id] = t == null ? 640 : t;
}

/* ---------- what a viewer typed ---------- */
// "banana, grumpy, top hat" -> body banana, face grumpy, wearing the top hat. Small misspellings count; words that mean nothing here are skipped.
const FILLER = new Set("a an the and or with my me i to be of on for it its him her them his in is as at so um no not dude guy body face hands hand arms arm legs leg feet foot please pls plz make give want have like some plus wearing big bigger tiny small little cool one new just can you".split(" "));
const REROLL = new Set(["surprise", "random", "anything", "whatever", "dealers choice", "idk"].map(squash));
const VOCAB = [];
PICK.forEach(t => Object.entries(PARTS[t] || {}).forEach(([n, d]) => [n, ...(d.words || [])].forEach(w => VOCAB.push({ w: squash(w), t, n }))));
Object.entries(GEAR).forEach(([n, d]) => [n, ...(d.words || [])].forEach(w => VOCAB.push({ w: squash(w), t: "gear", n })));
function apart(a, b) {   // how many letters two words are apart (a swapped pair counts as one)
  const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
function near(s) {   // the closest word that's close enough, or null
  if (s.length < 4) return null; let best = null, bd = 9;
  VOCAB.forEach(v => { if (v.w.length < 4) return; let d = apart(s, v.w); if (d > 1 && s.length >= 4 && v.w.startsWith(s)) d = 1.5;
    const ok = d <= 1.5 || (d === 2 && s.length >= 6 && v.w.length >= 6 && s[0] === v.w[0]); if (ok && d < bd) { bd = d; best = v; } });
  return best;
}
function read4(text) {
  const words = (String(text || "").slice(0, 200).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/['\u2019]/g, "").match(/[\p{L}\p{N}]+/gu) || []).slice(0, 24);
  const used = words.map(() => false), out = { parts: {}, gear: [], off: [], reroll: false, said: [] };
  const take = (v, i, n) => { for (let k = i; k < i + n; k++) used[k] = true;
    if (v.t === "gear") { const minus = i > 0 && /^(no|without|remove|minus)$/.test(words[i - 1]); const l = minus ? out.off : out.gear; if (!l.includes(v.n)) { l.push(v.n); out.said.push((minus ? "no " : "") + v.n); } }
    else if (!out.parts[v.t]) { out.parts[v.t] = v.n; out.said.push(v.n); } };   // two bodies typed: the first one counts
  const pass = (n, look) => { for (let i = 0; i + n <= words.length; i++) { if (used.slice(i, i + n).some(Boolean)) continue; const v = look(words.slice(i, i + n).join(""), n); if (v) take(v, i, n); } };
  const exact = s => VOCAB.find(v => v.w === s); pass(2, exact); pass(1, exact);
  words.forEach((w, i) => { if (!used[i] && REROLL.has(w)) { used[i] = true; out.reroll = true; } });
  words.forEach((w, i) => { if (FILLER.has(w)) used[i] = true; });
  pass(2, s => s.length >= 6 ? VOCAB.find(v => v.w.length >= 6 && apart(s, v.w) <= 1) : null); pass(1, near);
  return out;
}

/* ---------- who has a dude and what he looks like: kept in this browser's storage (OBS keeps it between streams) ---------- */
const KEY = DEMO ? "hlk-dudes-demo" : "hlk-dudes";
const blank = () => ({ v: 2, off: false, who: {}, done: [], links: {} });
let S = null;
function read() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.who) return Object.assign(blank(), s); } catch (e) {} return S || blank(); }
// read fresh, change, write: the drawing and gaming scenes can both be loaded, and both hear every redeem. A redeem is only
// counted once (its id is kept), and its random picks come from that id, so both pages always land on the same dude.
function change(fn) { S = read(); fn(S); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
S = read();
const BYE = 12 * 3600000, SAMESTREAM = 3 * 3600000;
const isOut = r => r && r.out && Date.now() - (r.at || 0) < Math.min(QUIET, SAMESTREAM);
const isPlain = r => !r.p && !r.big && !(r.g && Object.keys(r.g).length);
const looks = r => Object.fromEntries(TYPES.map(t => { const have = PARTS[t] || {}, want = r.p && r.p[t]; return [t, want && have[want] ? want : have[PLAIN[t]] ? PLAIN[t] : Object.keys(have)[0]]; }));

function find(login, name) {   // by Twitch login; a display name in another alphabet can differ from it
  const l = low(login), n = low(name); if (S.who[l]) return l; if (S.who[n]) return n; return l || n;
}
function touch(s, login, name) { const k = find(login, name), r = s.who[k] || (s.who[k] = { n: name || login }); r.n = name || r.n; r.at = Date.now(); r.out = true; delete r.bye; return [k, r]; }
function join(login, name) {   // !dude: he comes out as he is
  if (!low(login) && !low(name)) return; let k; change(s => { [k] = touch(s, login, name); }); const had = actors.has(k), a = show(k); if (a && had) a.hop(2);
}
function dice(str) {   // the same numbers every time for the same redeem
  let a = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { a = Math.imul(a ^ str.charCodeAt(i), 3432918353); a = a << 13 | a >>> 19; }
  return n => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return Math.floor(((t ^ t >>> 14) >>> 0) / 4294967296 * n); };
}
function once(s, key, k, kind, src) {   // false if this redeem has been counted, here, on the other scene's page, or by the other route (chat and Streamer.bot)
  const now = Date.now(), dup = s.done.some(d => d[0] === key || (d[1] === k && d[2] === kind && d[3] !== src && Math.abs(now - d[4]) < 10000));
  if (!s.done.some(d => d[0] === key)) s.done.push([key, k, kind, src, now]); if (s.done.length > 200) s.done.splice(0, s.done.length - 200); return !dup;
}
// a redeem always does something: what they typed, and a surprise for a body or face they left out and never picked before.
// Only an accessory typed: just that goes on, and he stays as he is
function redeem(kind, login, name, text, key, src) {
  if (!low(login) && !low(name)) return; let k, note = "", fresh = null, was = true;
  change(s => {
    const id = find(login, name); if (!once(s, key || `${id}:${kind}:${text}:${Math.floor(Date.now() / 5000)}`, id, kind, src || "cmd")) { k = null; return; }
    let r; [k, r] = touch(s, login, name); const roll = dice(key || id + Date.now());
    if (kind === "grow") { const top = GROW.length - 1; was = (r.big || 0) < top; r.big = Math.min(top, (r.big || 0) + 1); note = was ? "bigger" : "full size already"; return; }
    const want = read4(text), now = looks(r), had = r.p || {}, p = Object.assign({}, had, want.parts), got = [];
    const other = t => { const rest = Object.keys(PARTS[t] || {}).filter(n => n !== now[t]); if (rest.length) got.push(p[t] = rest[roll(rest.length)]); };   // never the one he has already
    r.g = r.g || {};
    if (want.reroll) {   // "surprise": something new for everything they didn't name
      PICK.forEach(t => { if (!want.parts[t]) other(t); });
      if (!want.gear.length) { const free = Object.keys(GEAR).filter(g => !r.g[GEAR[g].slot || g] && !want.off.includes(g)); if (free.length) { want.gear.push(free[roll(free.length)]); got.push(want.gear[0]); } }
    } else if (Object.keys(want.parts).length) PICK.forEach(t => { const all = Object.keys(PARTS[t] || {}); if (!p[t] && all.length) p[t] = all[roll(all.length)]; });
    else if (!want.said.length && PICK.length) { const open = PICK.filter(t => !had[t]); (open.length ? open : [PICK[roll(PICK.length)]]).forEach(other); }
    if (got.length) note = "surprise: " + got.join(", ");
    if (Object.keys(p).length) r.p = p; want.off.forEach(g => { const sl = GEAR[g].slot || g; if (r.g[sl] === g) delete r.g[sl]; }); want.gear.forEach(g => { r.g[GEAR[g].slot || g] = g; });
    fresh = want.gear[0] || null; note = note || want.said.slice(0, 3).join(", ");
  });
  if (!k) return sync(); const had = actors.has(k), a = show(k); if (!a) return;
  a.dress(had ? fresh : null, had && kind === "grow" && was); a.name(note); if (had) setTimeout(() => a.hop(was ? 1 : 3, true), 900);
}
const SKIP = new Set((D.skip || []).map(low));
function chatted(login, name, mine) {   // he hops. The first time someone chats they get a plain one, free; on later streams the same one comes back
  S = read(); let k = find(login, name), r = S.who[k];
  if (!r && (D.free === false || mine || SKIP.has(low(login)) || S.off)) return;
  if (r && r.bye && Date.now() - r.bye < BYE) return;
  if (!r || !isOut(r) || Date.now() - (r.at || 0) > 20000) change(s => { [k] = touch(s, login, name); });
  const had = actors.has(k), a = show(k); if (a && had) a.hop(1);
}
function sendOff(login) { let k; change(s => { k = find(login, login); const r = s.who[k]; if (r) { r.out = false; r.bye = Date.now(); } }); const a = actors.get(k); if (a) a.leave(); }

/* ---------- a dude on screen ---------- */
const actors = new Map();
const px = n => n.toFixed(2) + "px";
class Dude {
  constructor(k, x) {
    this.k = k; this.x = x; this.y = 0; this.dir = 1; this.mode = "walk"; this.t = 0; this.step = Math.random() * 6; this.hops = 0; this.hopT = 0; this.lastHop = 0;
    this.node = el("div", "dude"); this.fig = el("div", "fig"); this.tag = el("div", "tag"); this.node.append(this.fig, this.tag); yard.appendChild(this.node); this.dress(); this.go();
  }
  rec() { return S.who[this.k] || { n: this.k }; }
  worn() { const g = this.rec().g || {}; return Object.keys(GEAR).filter(id => g[GEAR[id].slot || id] === id); }
  sign() { const r = this.rec(); return JSON.stringify([looks(r), this.worn(), r.big || 0, r.n]); }
  dress(fresh, grew) {
    const r = this.rec(), L = looks(r), worn = this.worn(), was = this.box; this._w = this.sign();
    const box = this.box = SIZE * (GROW[Math.min(r.big || 0, GROW.length - 1)] || 1), u = this.u = box / U, f = this.f = FIT[L.body] || fitBody(null);
    this.glide = worn.some(id => GEAR[id].glide);
    Object.assign(this.fig.style, { width: box + "px", height: box + "px", left: -box / 2 + "px", top: LANE.floor - LANE.top - box * FEET + "px" });
    const img = (id, cls) => { const i = el("img", cls); i.alt = ""; i.src = PIC[id]; return i; };
    const on = slot => worn.filter(id => GEAR[id].slot === slot).map(id => img("gear/" + id, id === fresh ? "drop" : ""));
    const limb = (id, extra, at) => { const d = el("div", "limb"); d.style.transformOrigin = `${px(at[0] * u)} ${px(at[1] * u)}`; d.append(...extra, img(id)); return d; };
    const leg = () => { const d = limb("legs/" + L.legs, [], HIP); d.append(...on("feet")); return d; };
    this.legFar = leg(); this.legNear = leg(); this.armFar = limb("hands/" + L.hands, [], SHOULDER); this.armNear = limb("hands/" + L.hands, on("hand"), SHOULDER);
    const torso = this.torso = el("div", "limb"); torso.style.transformOrigin = `50% ${px((HIP[1] + 0) * u)}`;
    const face = L.face ? img("face/" + L.face) : el("i"), [fx, fy, fs] = (PARTS.body[L.body] || {}).face || [0, 0, 1]; face.style.transformOrigin = `50% ${px(1010 * u)}`; face.style.transform = `translate(${px(fx * u)}, ${px(fy * u)}) scale(${fs || 1})`;
    const hats = el("div", "limb"), lift = f.top + 25 - BRIM; hats.style.transform = `translate(${px((f.hat - 1000) * u)}, ${px(lift * u)})`; hats.append(...on("head"));
    const other = worn.filter(id => !["head", "neck", "hand", "feet"].includes(GEAR[id].slot)).map(id => img("gear/" + id, id === fresh ? "drop" : ""));
    torso.append(this.armFar, this.armNear, img("body/" + L.body), face, ...on("neck"), ...other, hats);
    this.fig.replaceChildren(this.legFar, this.legNear, torso);
    if (grew && was && this.fig.animate) this.fig.animate([{ scale: String(was / box) }, { scale: "1" }], { duration: 900, easing: "ease-in-out" });
    const top = Math.min(f.top, ...worn.filter(id => GEAR[id].slot === "head").map(id => TOPS["gear/" + id] + lift)) + f.dy;   // the name sits just above his hat, or his head
    this.tagY = Math.max(1, LANE.floor - LANE.top - box * (FEET - top / U) - 25); this.tag.style.top = this.tagY + "px"; this.name();
  }
  name(extra) {
    const n = this.rec().n || this.k; this.tag.replaceChildren(document.createTextNode(n.length > 18 ? n.slice(0, 17) + "\u2026" : n)); if (extra) this.tag.append(" ", el("b", "", "+ " + extra));
    this.half = this.tag.offsetWidth / 2; clearTimeout(this.nt); if (extra) this.nt = setTimeout(() => this.name(), 6000);
  }
  hop(n, now) { if (this.mode === "leave" || (!now && Date.now() - this.lastHop < 4000)) return; this.lastHop = Date.now(); this.hops = Math.max(this.hops, n); }
  go() { this.to = spot(this); this.mode = "walk"; if (Math.abs(this.to - this.x) > 2) this.dir = this.to > this.x ? 1 : -1; }
  leave() { this.mode = "leave"; this.to = -SIZE * 1.4; this.dir = -1; this.hops = 0; }
  tick(dt) {
    let y = 0, swing = 0, arms = 0, lean = 0; const u = this.u, f = this.f;
    if (this.mode === "rest") { this.t -= dt; if (this.t <= 0) this.go(); }
    if (this.mode !== "rest") {
      const v = SPEED * (this.glide ? 1.35 : 1) * dt, d = this.to - this.x; this.dir = d < 0 ? -1 : 1;
      if (Math.abs(d) <= v) { this.x = this.to; if (this.mode === "leave") { this.remove(); return; } this.mode = "rest"; this.t = rnd(REST[0], REST[1]); if (hidden(this.x)) this.t = 5; }
      else { this.x += Math.sign(d) * v; if (this.glide) lean = 3; else { this.step += dt * 4.6; const w = Math.sin(this.step); swing = 23 * w; arms = 13 * w; y = -2.5 * Math.abs(Math.cos(this.step)); lean = 1.6 * w; } }
    }
    let up = 0; const room = Math.max(5, Math.min(HOP, this.tagY - 2));
    if (this.hops > 0) { this.hopT += dt / 0.62; if (this.hopT >= 1) { this.hopT = 0; this.hops--; } else { up = Math.sin(Math.PI * this.hopT); y = -room * up; swing = swing * (1 - up) + 20 * up; } }
    this.node.style.transform = `translate(${this.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    this.fig.style.transform = `scaleX(${this.dir})`;
    this.legNear.style.transform = `translate(${px((1000 + f.gap - HIP[0]) * u)}, 0) rotate(${swing.toFixed(1)}deg)`;
    this.legFar.style.transform = `translate(${px((1000 - f.gap - HIP[0]) * u)}, 0) rotate(${(-swing).toFixed(1)}deg)`;
    this.torso.style.transform = `translate(0, ${px(f.dy * u)}) rotate(${lean.toFixed(1)}deg)`;
    this.armNear.style.transform = `translate(${px((f.right - SHOULDER[0]) * u)}, 0) rotate(${(-arms - 55 * up).toFixed(1)}deg)`;
    this.armFar.style.transform = `translate(${px((f.left - SHOULDER[0]) * u)}, 0) rotate(${(-arms + 55 * up).toFixed(1)}deg) scaleX(-1)`;
    const inn = Math.max(0, Math.min(1, 1 + this.x / (SIZE / 2)));   // the name stays readable at the edges, and slides off with him when he goes
    this.tag.style.left = Math.max(0, this.half + 4 - this.x) * inn + Math.min(0, LANE.right - 6 - this.half - this.x) + "px";
  }
  remove() { clearTimeout(this.nt); this.node.remove(); if (actors.get(this.k) === this) actors.delete(this.k); }
}
// a place to stand: away from the others, and not behind a doodle note if there's room elsewhere
let covered = [];   // [left, right] of each note
const hidden = x => covered.some(([a, b]) => x > a - 34 && x < b + 34);
function spot(me) {
  let best = me.x, score = -1e9;
  for (let i = 0; i < 40; i++) {
    const x = rnd(LANE.x1, LANE.x2); let near = 1e9; actors.forEach(o => { if (o !== me && o.mode !== "leave") near = Math.min(near, Math.abs((o.mode === "walk" ? o.to : o.x) - x)); });
    const s = Math.min(near, 130) - (hidden(x) ? 60 : 0) - (Math.abs(x - me.x) < 90 ? 40 : 0) + Math.random() * 12;
    if (s > score) { score = s; best = x; }
  }
  return best;
}
function show(k, at) {   // bring him on, from the left edge (or already standing there after a reload)
  if (S.off || !ready) return; let a = actors.get(k);
  if (a && a.mode !== "leave") return a;
  if (a) { a.mode = "walk"; a.go(); return a; }
  const here = [...actors.values()].filter(o => o.mode !== "leave");
  if (here.length >= MOST) here.sort((p, q) => (isPlain(q.rec()) - isPlain(p.rec())) || (p.rec().at || 0) - (q.rec().at || 0)).slice(0, here.length - MOST + 1).forEach(o => { o.leave(); });
  const line = Math.min(...[...actors.values()].filter(o => o.x < 0 && o.mode !== "leave").map(o => o.x - 95), -SIZE / 2);   // several at once come on in single file
  a = new Dude(k, at == null ? line : at); actors.set(k, a); return a;
}
function sync() {   // after a reload, or when the other scene's page changed something
  S = read(); if (!ready) return;
  if (S.off) return actors.forEach(a => a.leave());
  actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); else if (a._w !== a.sign()) a.dress(); });
  Object.entries(S.who).filter(([k, r]) => isOut(r) && !actors.has(k)).sort((p, q) => q[1].at - p[1].at).slice(0, Math.max(0, MOST - actors.size)).forEach(([k]) => { const a = show(k, 0); if (a) { a.x = spot(a); a.mode = "rest"; a.t = rnd(3, 15); } });
}

/* ---------- the doodle notes: he passes behind them, so the words stay readable ---------- */
// The overlay keeps its doodle line in the same storage. A hidden copy of the notes says where they sit.
let lastNotes = null;
function notes() {
  let raw = "[]"; if (!GAME) try { raw = localStorage.getItem("hlk-doodles") || "[]"; } catch (e) {}
  if (raw === lastNotes) return; lastNotes = raw;
  let list = []; try { list = JSON.parse(raw) || []; } catch (e) {}
  const box = $("notes"); box.replaceChildren();
  list.slice(0, 4).forEach((d, i) => { const n = el("div", "note"), t = String(d.text || ""); n.append(el("b", "", i === 0 ? "NOW DRAWING" : i === 3 && list.length > 4 ? `UP NEXT \u00b7 +${list.length - 4} MORE` : "UP NEXT"), el("span", t.length > 60 ? "long" : "", t), el("small", "", "\u2014 " + d.user));
    n._r = ((i * 7 + 3) % 9 - 4) * Math.PI / 180; box.appendChild(n); });
  mask();
}
function mask() {
  const box = $("notes"), W = LANE.right, H = LANE.floor + 6 - LANE.top; covered = [];
  let path = `M0 0H${W}V${H}H0Z`;
  [...box.children].forEach(n => { const w = n.offsetWidth + 6, h = n.offsetHeight + 6, cx = box.offsetLeft + n.offsetLeft + n.offsetWidth / 2, cy = box.offsetTop + n.offsetTop + n.offsetHeight / 2 - LANE.top, c = Math.cos(n._r), s = Math.sin(n._r);
    const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`);
    path += `M${pts.join("L")}Z`; covered.push([cx - w / 2, cx + w / 2]); });
  yard.style.clipPath = covered.length ? `path(evenodd, "${path}")` : "";
}

/* ---------- redeems and chat ---------- */
const rewards = {}; for (const [k, v] of Object.entries(D.rewards || {})) rewards[squash(k)] = v;
let botUp = false;
function redeemed(d) {   // a Streamer.bot RewardRedemption
  const title = (d.reward && d.reward.title) || d.rewardTitle || d.title || "", what = rewards[squash(title)]; if (!what) return false;
  const u = d.user || {}, name = d.user_name || d.userName || u.name || u.display_name || d.displayName || "", login = d.user_login || d.userLogin || u.login || name, id = d.id || d.redemptionId;
  redeem(what, login, name, d.user_input || d.userInput || d.input || "", id ? "sb" + id : null, "sb"); return true;
}
// For Lady K and her mods: !dude · !dude banana, grumpy · !dude give @name banana · !dude grow @name · !dude bye @name · !dudes off · !dudes on
// !dudes link customize (or grow), then redeem that reward once: from then on it works through chat, without Streamer.bot.
// Twitch only puts a redeem in chat when the reward asks for text, so that has to be on.
function command(text, login, name, id) {
  const m = text.trim().match(/^!(dudes?)\b\s*(.*)$/i); if (!m) return false; const arg = m[2].trim(), key = id ? "cmd" + id : null;
  if (/^off$/i.test(arg)) { change(s => { s.off = true; }); actors.forEach(a => a.leave()); return true; }
  if (/^on$/i.test(arg)) { change(s => { s.off = false; }); sync(); return true; }
  const l = arg.match(/^link\s+(customize|grow)$/i); if (l) { change(s => { s.pend = [l[1].toLowerCase(), Date.now()]; }); return true; }
  const p = arg.match(/^(bye|give|grow)\s+@?(\S+)\s*(.*)$/i), who = p && ((S.who[low(p[2])] || {}).n || p[2].replace(/^@/, ""));
  if (p && /bye/i.test(p[1])) { sendOff(p[2]); return true; }
  if (p && /grow/i.test(p[1])) { redeem("grow", p[2], who, "", key, "cmd"); return true; }
  if (p) { if (p[3]) redeem("customize", p[2], who, p[3], key, "cmd"); else join(p[2], who); return true; }
  if (/^grow$/i.test(arg)) redeem("grow", login, name, "", key, "cmd"); else if (arg) redeem("customize", login, name, arg, key, "cmd"); else join(login, name); return true;
}
function parse(raw) {
  const out = { tags: {} }; let s = raw;
  if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1).replace(/\\s/g, " ").replace(/\\:/g, ";"); }); s = s.slice(i + 1); }
  const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null;
  out.prefix = m[1]; out.cmd = m[2]; out.text = m[4] || ""; return out;
}
function irc(m) {
  if (m.cmd !== "PRIVMSG") return; const login = (m.prefix || "").split("!")[0], name = m.tags["display-name"] || login;
  const badges = m.tags.badges || "", mine = /broadcaster/.test(badges), rid = m.tags["custom-reward-id"];
  if (rid) {   // a reward with text, straight from chat: it carries the reward's id but not its name, so it has to be linked once
    if (S.pend && Date.now() - S.pend[1] < 300000) change(s => { if (s.pend) { s.links[rid] = s.pend[0]; delete s.pend; } });
    const kind = S.links[rid]; if (kind && !botUp) return redeem(kind, login, name, m.text, m.tags.id ? "irc" + m.tags.id : null, "irc");
    if (kind) return;
  }
  if (/broadcaster|moderator/.test(badges) && command(m.text, login, name, m.tags.id)) return;
  chatted(login, name, mine);
}
function chat(channel) {
  let ws, tries = 0;
  const go = () => {
    try { ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"); } catch (e) { return again(); }
    ws.onopen = () => { tries = 0; ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000))); ws.send("JOIN #" + channel); };
    ws.onmessage = e => e.data.split("\r\n").forEach(l => { if (!l) return; if (l.startsWith("PING")) return ws.send("PONG :tmi.twitch.tv"); const m = parse(l); if (m) irc(m); });
    ws.onclose = again;
  };
  const again = () => setTimeout(go, Math.min(30000, 2000 * ++tries));
  go();
}
const SB = C.streamerbot || {};
async function answer(info) {
  const enc = s => new TextEncoder().encode(s), b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const secret = b64(await crypto.subtle.digest("SHA-256", enc((SB.password || "") + info.salt)));
  return b64(await crypto.subtle.digest("SHA-256", enc(secret + info.challenge)));
}
function bot() {   // Streamer.bot on her PC: only listens for redeems, never sends anything but the request to listen
  let ws, tries = 0;
  const go = () => {
    try { ws = new WebSocket(SB.url || "ws://127.0.0.1:8080/"); } catch (e) { return again(); }
    let asked = false; const sub = () => { if (asked) return; asked = true; botUp = true; tries = 0; ws.send(JSON.stringify({ request: "Subscribe", id: "hlkd-sub", events: { Twitch: ["RewardRedemption"] } })); };
    ws.onopen = () => setTimeout(() => { if (ws.readyState === 1) sub(); }, 1500);
    ws.onmessage = async e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.request === "Hello") { if (m.authentication) ws.send(JSON.stringify({ request: "Authenticate", id: "hlkd-auth", authentication: await answer(m.authentication) })); return sub(); }
      if (m.event && m.event.source === "Twitch" && m.event.type === "RewardRedemption") redeemed(m.data || {});
    };
    ws.onclose = () => { botUp = false; again(); };
  };
  const again = () => setTimeout(go, Math.min(60000, 3000 * ++tries));
  go();
}

/* ---------- start ---------- */
let ready = false, lastT = 0;
function frame(t) { const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; [...actors.values()].forEach(a => a.tick(dt)); requestAnimationFrame(frame); }
const dressAll = () => actors.forEach(a => a.dress());
async function start() {
  notes(); setInterval(notes, 1000); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mask(); actors.forEach(a => a.name()); });
  const all = []; TYPES.forEach(t => Object.entries(PARTS[t] || {}).forEach(([n, d]) => all.push(loadPart(t, n, d.file)))); Object.entries(GEAR).forEach(([n, d]) => all.push(loadPart("gear", n, d.file)));
  await Promise.all(all);
  change(s => { for (const [k, r] of Object.entries(s.who)) if (isPlain(r) && !r.bye && Date.now() - (r.at || 0) > 60 * 86400000) delete s.who[k]; });   // plain ones nobody has used in two months
  ready = true; sync(); requestAnimationFrame(frame);
  setInterval(() => actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); }), 30000);   // quiet for a long while: he strolls off
  addEventListener("storage", e => { if (e.key === KEY) sync(); });
  if (DEMO) return window.HLK_DUDES_DEMO && window.HLK_DUDES_DEMO(api);
  const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, ""); if (chan) chat(chan); if (SB.on) bot();
}
const api = { irc, redeemed, S: () => S, read, read4, actors, sync, loadPart, dressAll, looks, TYPES, PICK, PARTS, GEAR, VOCAB, REWARDS: D.rewards || {}, KEY, GAME, FIT, LANE };
if (DEMO) { document.documentElement.classList.add("demo"); const s = el("script"); s.src = "demo.js?v=6"; s.onload = start; s.onerror = start; document.body.appendChild(s); }
else start();
})();
