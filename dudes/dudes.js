/* Lady K's dudes: a little character for each viewer who redeems one, strolling along the bottom of the stream in the gear
   they've redeemed. A page of its own, so the overlay doesn't know about it and nothing here can change the overlay.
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
const GEAR = D.gear || {}, FEET = D.feetLine || 0.94;
const SIZE = GAME ? D.sizeInGame || 150 : D.size || 170;
const HOP = Math.max(0, D.hopHeight == null ? 22 : D.hopHeight), SPEED = D.walkSpeed || 36, REST = D.restSeconds || [9, 26];
const MOST = Math.max(1, D.most || 10), QUIET = (D.quietMinutes || 120) * 60000;

/* ---------- where they may walk: along the top of the taskbar, left of the ticker and chat ---------- */
// top is the lowest edge of the iPad picture (or the game's screen); the strip is cut off there, so nothing can cover it
const LANE = GAME ? { x1: 62, x2: 1240, right: 1312, floor: 1037, top: 853 } : { x1: 62, x2: 1165, right: 1230, floor: 1037, top: 820 };
const yard = $("yard"), stage = $("stage");
Object.assign(yard.style, { top: LANE.top + "px", width: LANE.right + "px", height: LANE.floor + 6 - LANE.top + "px" });

/* ---------- the drawings, or plain gray stand-ins until there are any ---------- */
const POSES = ["stand", "walk1", "walk2", "hop"];
const svg = body => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 2000" width="400" height="400">${body}</svg>`);
const GRAY = 'fill="#bdbdbd" stroke="#555" stroke-width="34" stroke-dasharray="90 50"', STICK = 'fill="none" stroke="#555" stroke-width="60" stroke-linecap="round"';
const BLUE = 'fill="#9db8d6" stroke="#3c5876" stroke-width="30" stroke-dasharray="80 44"';
function standIn(pose) {   // a gray block on sticks: a test shape, not art
  const legs = { stand: "M860 1440V1850H960 M1140 1440V1850H1240", walk1: "M860 1440L690 1850H790 M1140 1440L1310 1830L1400 1780", walk2: "M860 1440L960 1850H1060 M1140 1440L1040 1700L900 1740",
    hop: "M860 1440L760 1640L860 1760 M1140 1440L1260 1640L1360 1740" }[pose];
  const arms = pose === "hop" ? "M690 1100L520 860 M1310 1100L1500 900" : "M690 1100L540 1330 M1310 1100L1480 1240";
  return svg(`<path d="${legs}" ${STICK}/><path d="${arms}" ${STICK}/><rect x="690" y="740" width="620" height="720" ${GRAY}/><circle cx="1060" cy="980" r="42" fill="#555"/><circle cx="1220" cy="980" r="42" fill="#555"/>`);
}
const GEAR_IN = {
  tophat: () => svg(`<rect x="790" y="370" width="420" height="330" ${BLUE}/><rect x="650" y="680" width="700" height="80" ${BLUE}/>`),
  bowtie: () => svg(`<path d="M780 1270L1000 1350L780 1430Z M1220 1270L1000 1350L1220 1430Z" ${BLUE}/>`),
  skates: () => svg([830, 1110].map(x => `<rect x="${x}" y="1740" width="230" height="80" ${BLUE}/><circle cx="${x + 50}" cy="1850" r="34" fill="#3c5876"/><circle cx="${x + 180}" cy="1850" r="34" fill="#3c5876"/>`).join("")),
  balloon: () => svg(`<path d="M1480 1240L1600 800" fill="none" stroke="#3c5876" stroke-width="22"/><circle cx="1600" cy="600" r="210" ${BLUE}/>`)
};
const genericGear = () => svg(`<rect x="860" y="460" width="280" height="260" ${BLUE}/>`);
// SETS: id -> { stand, walk1, walk2, hop } picture addresses, and how far down the canvas the drawing starts (for the name tag)
const SETS = {}, TOPS = {};
function setFrom(id, file) {
  const f = typeof file === "string" ? { stand: file } : file || {};
  const first = f.stand || f.walk1 || "";
  if (!first) return id === "dude" ? Object.fromEntries(POSES.map(p => [p, standIn(p)])) : Object.fromEntries(POSES.map(p => [p, (GEAR_IN[id] || genericGear)()]));
  const st = f.stand || first; return { stand: st, walk1: f.walk1 || st, walk2: f.walk2 || st, hop: f.hop || st };
}
function measure(src) {   // the first row with anything drawn on it, 0 to 1
  return new Promise(res => { const i = new Image(); i.onerror = () => res(null); i.onload = () => { try {
    const n = 120, cv = document.createElement("canvas"); cv.width = cv.height = n; const x = cv.getContext("2d"); x.drawImage(i, 0, 0, n, n); const a = x.getImageData(0, 0, n, n).data;
    for (let y = 0; y < n; y++) for (let k = 0; k < n; k++) if (a[(y * n + k) * 4 + 3] > 60) return res(y / n); res(null); } catch (e) { res(null); } }; i.src = src; });
}
async function loadSet(id, file) {   // a drawing that won't load falls back to the stand-in, so a typo never leaves a blank
  let s = setFrom(id, file), t = await measure(s.stand);
  if (t == null && file) { s = setFrom(id, null); t = await measure(s.stand); }
  SETS[id] = s; TOPS[id] = t == null ? (id === "dude" ? .36 : .5) : t;
}

/* ---------- who has a dude and what he owns: kept in this browser's storage (OBS keeps it between streams) ---------- */
const KEY = DEMO ? "hlk-dudes-demo" : "hlk-dudes";
let S = null;
function read() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1 && s.who) return s; } catch (e) {} return S || { v: 1, off: false, who: {} }; }
// read fresh, change, write: the drawing and gaming scenes can both be loaded, and both hear every redeem, so every change
// here gives the same result when it happens twice
function change(fn) { S = read(); fn(S); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
S = read();
const BYE = 12 * 3600000, SAMESTREAM = 3 * 3600000;
const isOut = r => r && r.out && Date.now() - (r.at || 0) < Math.min(QUIET, SAMESTREAM);

function find(login, name) {   // by Twitch login; a display name in another alphabet can differ from it
  const l = low(login), n = low(name); if (S.who[l]) return l; if (S.who[n]) return n; return l || n;
}
function join(login, name, gearId) {   // the reward was redeemed: he comes out, with the gear if it was a gear reward
  if (!low(login) && !low(name)) return;
  let k; change(s => { k = find(login, name); const r = s.who[k] || (s.who[k] = { n: name || login, own: [], on: {} });
    r.n = name || r.n; r.at = Date.now(); r.out = true; delete r.bye;
    if (gearId && GEAR[gearId]) { if (!r.own.includes(gearId)) r.own.push(gearId); r.on[GEAR[gearId].slot || gearId] = gearId; } });
  const had = actors.has(k); show(k);
  const a = actors.get(k); if (a) { if (gearId && GEAR[gearId]) a.gear(gearId, had); else if (had) a.hop(2); }
}
function chatted(login, name) {   // he hops; if he owns a dude who isn't out yet this stream, the dude comes back
  S = read(); const k = find(login, name), r = S.who[k]; if (!r) return;
  if (r.bye && Date.now() - r.bye < BYE) return;
  const old = r.at || 0; if (!isOut(r) || Date.now() - old > 20000) change(s => { const q = s.who[k]; if (q) { q.at = Date.now(); q.out = true; if (name) q.n = name; } });
  show(k); const a = actors.get(k); if (a) a.hop(1);
}
function sendOff(login) { let k; change(s => { k = find(login, login); const r = s.who[k]; if (r) { r.out = false; r.bye = Date.now(); } }); const a = actors.get(k); if (a) a.leave(); return !!(k && S.who[k]); }

/* ---------- a dude on screen ---------- */
const actors = new Map();
class Dude {
  constructor(k, x) {
    this.k = k; this.x = x; this.y = 0; this.dir = 1; this.mode = "walk"; this.t = 0; this.step = 0; this.hops = 0; this.hopT = 0; this.lastHop = 0; this.gone = false; this.pose = "";
    this.node = el("div", "dude"); this.fig = el("div", "fig"); this.tag = el("div", "tag");
    Object.assign(this.fig.style, { width: SIZE + "px", height: SIZE + "px", left: -SIZE / 2 + "px", top: LANE.floor - LANE.top - SIZE * FEET + "px" });
    this.node.append(this.fig, this.tag); yard.appendChild(this.node); this.dress(); this.go();
  }
  rec() { return S.who[this.k] || { n: this.k, own: [], on: {} }; }
  worn() { const on = this.rec().on || {}; return Object.keys(GEAR).filter(id => on[GEAR[id].slot || id] === id); }   // in the order of the gear list
  dress(fresh) {
    const w = this.worn(), layers = [...w.filter(id => GEAR[id].behind), "dude", ...w.filter(id => !GEAR[id].behind)];
    this.glide = w.some(id => GEAR[id].glide); this.layers = layers; this.imgs = {}; this.fig.replaceChildren();
    layers.forEach(id => { const set = SETS[id]; if (!set) return; const box = el("div"); box.style.cssText = "position:absolute;inset:0"; if (id === fresh) box.className = "drop";
      const made = {}; this.imgs[id] = {};
      POSES.forEach(p => { let i = made[set[p]]; if (!i) { i = made[set[p]] = el("img"); i.alt = ""; i.src = set[p]; box.appendChild(i); } this.imgs[id][p] = i; }); this.fig.appendChild(box); });
    const top = Math.min(...layers.filter(id => id === "dude" || (GEAR[id].slot === "head")).map(id => TOPS[id] == null ? .36 : TOPS[id]));   // the name sits just above his hat, or his head
    this.tagY = LANE.floor - LANE.top - SIZE * (FEET - top) - 25; this.tag.style.top = Math.max(1, this.tagY) + "px";
    this.name(); const p = this.pose || "stand"; this.pose = ""; this.show(p);
  }
  name(extra) {
    const n = this.rec().n; this.tag.replaceChildren(document.createTextNode(n.length > 18 ? n.slice(0, 17) + "\u2026" : n)); if (extra) this.tag.append(" ", el("b", "", "+ " + extra));
    this.half = this.tag.offsetWidth / 2; clearTimeout(this.nt); if (extra) this.nt = setTimeout(() => this.name(), 6000);
  }
  gear(id, here) { this.dress(here ? id : null); this.name(GEAR[id].name || id); if (here) setTimeout(() => this.hop(1, true), 900); }
  show(p) { if (p === this.pose) return; this.pose = p; for (const id in this.imgs) { const set = this.imgs[id]; new Set(Object.values(set)).forEach(i => i.classList.remove("on")); if (set[p]) set[p].classList.add("on"); } }
  hop(n, now) { if (this.mode === "leave" || (!now && Date.now() - this.lastHop < 4000)) return; this.lastHop = Date.now(); this.hops = Math.max(this.hops, n); }
  go() { this.to = spot(this); this.mode = "walk"; if (Math.abs(this.to - this.x) > 2) this.dir = this.to > this.x ? 1 : -1; }
  leave() { this.mode = "leave"; this.to = -SIZE; this.dir = -1; this.hops = 0; }
  tick(dt) {
    let y = 0, pose = "stand";
    if (this.mode === "rest") { this.t -= dt; if (this.t <= 0) this.go(); }
    if (this.mode !== "rest") {
      const v = SPEED * (this.glide ? 1.35 : 1) * dt, d = this.to - this.x; this.dir = d < 0 ? -1 : 1;
      if (Math.abs(d) <= v) { this.x = this.to; if (this.mode === "leave") { this.remove(); return; } this.mode = "rest"; this.t = rnd(REST[0], REST[1]); if (hidden(this.x)) this.t = 5; }
      else { this.x += Math.sign(d) * v; if (!this.glide) { this.step += dt / 0.3; const f = Math.floor(this.step) % 4; pose = f === 0 ? "walk1" : f === 2 ? "walk2" : "stand"; if (f % 2) y = -2; } }
    }
    if (this.hops > 0) { this.hopT += dt / 0.62; pose = "hop"; if (this.hopT >= 1) { this.hopT = 0; this.hops--; } else y = -HOP * Math.sin(Math.PI * this.hopT); }
    this.show(pose);
    const lean = this.glide && this.mode !== "rest" ? 3 * this.dir : 0;
    this.node.style.transform = `translate(${this.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    this.fig.style.transform = `rotate(${lean}deg) scaleX(${this.dir})`;
    const inn = Math.max(0, Math.min(1, 1 + this.x / (SIZE / 2)));   // the name stays readable at the edges, and slides off with him when he goes
    this.tag.style.left = Math.max(0, this.half + 4 - this.x) * inn + Math.min(0, LANE.right - 6 - this.half - this.x) + "px";
  }
  remove() { this.gone = true; clearTimeout(this.nt); this.node.remove(); if (actors.get(this.k) === this) actors.delete(this.k); }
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
  if (here.length >= MOST) here.sort((p, q) => (p.rec().at || 0) - (q.rec().at || 0)).slice(0, here.length - MOST + 1).forEach(o => { o.leave(); });
  const line = Math.min(...[...actors.values()].filter(o => o.x < 0 && o.mode !== "leave").map(o => o.x - 95), -SIZE / 2);   // several at once come on in single file
  a = new Dude(k, at == null ? line : at); actors.set(k, a); return a;
}
function sync() {   // after a reload, or when the other scene's page changed something
  S = read(); if (!ready) return;
  if (S.off) return actors.forEach(a => a.leave());
  actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); else { const now = a.worn().join(); if (a._w !== now) { a._w = now; a.dress(); } } });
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
function redeemed(d) {   // a Streamer.bot RewardRedemption
  const title = (d.reward && d.reward.title) || d.rewardTitle || d.title || "", what = rewards[squash(title)]; if (!what) return false;
  const u = d.user || {}, name = d.user_name || d.userName || u.name || u.display_name || d.displayName || "", login = d.user_login || d.userLogin || u.login || name;
  join(login, name, what === "join" ? null : what); return true;
}
function gearNamed(t) { const q = squash(t); return q ? Object.keys(GEAR).find(id => squash(id) === q || squash(GEAR[id].name) === q) : null; }
// For Lady K and her mods: !dude · !dude top hat · !dude give @name top hat · !dude bye @name · !dudes off · !dudes on
function command(text, login, name) {
  const m = text.trim().match(/^!(dudes?)\b\s*(.*)$/i); if (!m) return false; const arg = m[2].trim();
  if (/^off$/i.test(arg)) { change(s => { s.off = true; }); actors.forEach(a => a.leave()); return true; }
  if (/^on$/i.test(arg)) { change(s => { s.off = false; }); sync(); return true; }
  const p = arg.match(/^(bye|give)\s+@?(\S+)\s*(.*)$/i);
  if (p && /bye/i.test(p[1])) { sendOff(p[2]); return true; }
  if (p) { const g = gearNamed(p[3]); if (!p[3] || g) join(p[2], (S.who[low(p[2])] || {}).n || p[2], g); return true; }
  const g = gearNamed(arg); if (!arg || g) join(login, name, g); return true;
}
function parse(raw) {
  const out = { tags: {} }; let s = raw;
  if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1).replace(/\\s/g, " ").replace(/\\:/g, ";"); }); s = s.slice(i + 1); }
  const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null;
  out.prefix = m[1]; out.cmd = m[2]; out.text = m[4] || ""; return out;
}
function irc(m) {
  if (m.cmd !== "PRIVMSG") return; const login = (m.prefix || "").split("!")[0], name = m.tags["display-name"] || login;
  if (/broadcaster|moderator/.test(m.tags.badges || "") && command(m.text, login, name)) return;
  chatted(login, name);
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
    let asked = false; const sub = () => { if (asked) return; asked = true; tries = 0; ws.send(JSON.stringify({ request: "Subscribe", id: "hlkd-sub", events: { Twitch: ["RewardRedemption"] } })); };
    ws.onopen = () => setTimeout(() => { if (ws.readyState === 1) sub(); }, 1500);
    ws.onmessage = async e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.request === "Hello") { if (m.authentication) ws.send(JSON.stringify({ request: "Authenticate", id: "hlkd-auth", authentication: await answer(m.authentication) })); return sub(); }
      if (m.event && m.event.source === "Twitch" && m.event.type === "RewardRedemption") redeemed(m.data || {});
    };
    ws.onclose = again;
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
  await Promise.all([loadSet("dude", D.art && D.art.stand ? D.art : null), ...Object.keys(GEAR).map(id => loadSet(id, GEAR[id].file))]);
  ready = true; sync(); requestAnimationFrame(frame);
  setInterval(() => actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); }), 30000);   // quiet for a long while: he strolls off
  addEventListener("storage", e => { if (e.key === KEY) sync(); });
  if (DEMO) return window.HLK_DUDES_DEMO && window.HLK_DUDES_DEMO(api);
  const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, ""); if (chan) chat(chan); if (SB.on) bot();
}
const api = { irc, redeemed, S: () => S, read, actors, sync, loadSet, dressAll, GEAR, REWARDS: D.rewards || {}, KEY, GAME, SETS, LANE };
if (DEMO) { document.documentElement.classList.add("demo"); const s = el("script"); s.src = "demo.js?v=2"; s.onload = start; s.onerror = start; document.body.appendChild(s); }
else start();
})();
