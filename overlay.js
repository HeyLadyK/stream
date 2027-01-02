/* HeyLadyK overlay: everything that moves. Settings live in config.js (window.HLK). */
(() => {
const C = window.HLK || {};
const $ = id => document.getElementById(id);
const stage = $("stage"), fx = $("fx"), popups = $("popups");
// where the cards are right now, for the Doodle Dudes page (its own OBS source on top of this one), so nobody up there stands in front of one
try {
  let was = "", going = 0; const tellPops = () => { try {
    const now = JSON.stringify([...popups.children].map(p => [p.offsetLeft, p.offsetTop, p.offsetWidth, p.offsetHeight]).filter(r => r[2] && r[3]));
    if (now !== was) { was = now; localStorage.setItem("hlk-pops", now); }
    if (!popups.children.length) { clearInterval(going); going = 0; } } catch (e) {} };
  new MutationObserver(() => { tellPops(); if (!going && popups.children.length) going = setInterval(tellPops, 400); }).observe(popups, { childList: true }); tellPops();
} catch (e) {}
const DEMO = location.hash.includes("demo") || window.HLK_DEMO === true;
// desk mode (?desk=1): sits on top of Lady K's Etch A Sketch desk page, so no wall, frame, VCR, radio or taskbar of its own;
// that page's own TV and radio stay in charge of the sound, and the !sound and reward switches are passed up to it
const DESK = /[?&]desk=1\b/.test(location.search) || window.HLK_DESK === true;
if (DESK) document.documentElement.classList.add("desk");
function toDesk(user, text) { try { parent.postMessage({ hlk: "command", user: String(user || "chat"), text: String(text || "") }, "*"); } catch (e) {} }
// wrap mode (?wrap=1): shown inside Lady K's small stream file on her PC, which plays the Do It, Lady! clip
// and can carry the Streamer.bot connection if the browser won't let this page reach it directly
const WRAP = /[?&]wrap=1\b/.test(location.search);
// game mode (?game=1): the gaming scene. Lady K's ViewSonic monitor is the big frame and her game capture shows through
// its screen; no Etch A Sketch, no doodle notes, no longplays, and the TV and radio stay quiet under her game's own sound
const GAME = !DESK && (/[?&]game=1\b/.test(location.search) || window.HLK_GAME === true);
if (GAME) document.documentElement.classList.add("gamer");
// OBS tells a browser source when its scene goes on or off air. When both scenes' sources are loaded, only the one on air
// shows alerts and answers chat, so nothing happens twice (best of all, tick "Shutdown source when not visible" in OBS)
let ONAIR = true;
const PREVIEW = window.HLK_PREVIEW === true;           // the claude.ai preview: no network, stills instead of video
const rand = n => Math.floor(Math.random() * n);
const pick = a => a[rand(a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const clean = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 140);
const ok = item => item && (item.rights !== "unclear" || C.allowUnclear);
/* ---------- speeds (config.js "speed"): everything slow and calm, alerts one at a time ---------- */
const SP = Object.assign({ alertSeconds: 8, readSeconds: 20, inOutSeconds: 1.2, flybySeconds: 14, tickerSeconds: 90, gapSeconds: 2, chatInSeconds: 0.8, demoChatSeconds: 9 }, C.speed || {});
const ALERT = SP.alertSeconds / 9, FLY = SP.flybySeconds / 6.5, GAP = SP.gapSeconds * 1000, INOUT = SP.inOutSeconds * 1000;
const hold = ms => ms === "read" ? READ : Math.round(ms * ALERT);   // the old times were written for a 9-second alert
const READ = (SP.readSeconds || 20) * 1000;   // cards with something to read: magazine pages, recipes, ads, classifieds, horoscopes
document.documentElement.style.setProperty("--in", SP.inOutSeconds + "s");
document.documentElement.style.setProperty("--out", SP.inOutSeconds + "s");
document.documentElement.style.setProperty("--chatIn", SP.chatInSeconds + "s");
document.documentElement.style.setProperty("--tick", SP.tickerSeconds + "s");
let busyUntil = 0, pumpTimer = null, inJob = false, openJobs = 0; const jobs = [];
function busy(ms) { if (!inJob && !openJobs) return; busyUntil = Math.max(busyUntil, Date.now() + ms + GAP); }
function pump() {
  clearTimeout(pumpTimer); if (!jobs.length) return;
  const w = busyUntil - Date.now(); if (w > 0) { pumpTimer = setTimeout(pump, w); return; }
  const job = jobs.shift(); inJob = true; let r; try { r = job(); } catch (e) {} inJob = false;
  if (r && r.then) {   // waits on the Archive (a magazine page) or runs a while (static): hold the line until it's done
    openJobs++; busyUntil = Math.max(busyUntil, Date.now() + 15000);
    const done = () => { openJobs--; if (!document.querySelector("[data-q]")) busyUntil = Date.now() + GAP; pump(); };
    r.then(done, done); return;
  }
  pump();
}
const asset = path => (window.HLK_ASSETS || {})[path] || path;   // the preview build swaps in its own copies

/* ---------- fit the 1920 x 1080 stage to whatever size the page is ---------- */
function fit() { const s = Math.min(innerWidth / 1920, innerHeight * (DEMO ? .7 : 1) / 1080); stage.style.transform = `scale(${s})`; }
addEventListener("resize", fit); fit();

/* ---------- the wall, with the iPad hole ---------- */
// the iPad shows through the Etch A Sketch's screen, the same spot as on the desk page
// in game mode the hole is the monitor's screen: the frame (art/monitor-big.webp, made at 3.4 times the 375 px picture) sits at
// gameFrame's x and y, and its screen opening is at (85, 47) to (337, 261) in the small picture
const GF = Object.assign({ x: 46, y: 16, scale: 3.2 }, C.gameFrame || {});
const P = GAME ? { x: Math.round(GF.x + 85 * GF.scale), y: Math.round(GF.y + 47 * GF.scale), w: Math.round(252 * GF.scale), h: Math.round(214 * GF.scale) }
  : C.deskHole || { x: 200, y: 223, w: 844, h: 594 };
if (DESK) document.documentElement.classList.add("lay");   // on the desk: chat strips on the Etch A Sketch, notes and computer beside it
// chatBox: false in config.js: no CHAT.TXT box on the drawing layout, a bigger computer in its place (overlay.css, html.nochat).
// Only the box is hidden: chat is still read, so the ink bottle, welcomes, commands and requests carry on.
const NOCHAT = !DESK && !GAME && C.chatBox === false;
if (NOCHAT) document.documentElement.classList.add("nochat");
// bigComputer: true in config.js (with chatBox false): the computer fills the right side and the TV plays on its screen (overlay.css, html.bigpc)
const BIG = NOCHAT && C.bigComputer === true;
if (BIG) document.documentElement.classList.add("bigpc");
if (GAME) {
  const f = el("img"); f.id = "gameFrame"; f.alt = ""; f.src = asset("art/monitor-big.webp");
  Object.assign(f.style, { left: GF.x + "px", top: GF.y + "px", width: Math.round(375 * GF.scale) + "px" }); stage.insertBefore(f, $("collage"));
  if (DEMO) { const h = el("div", "", `Your game shows here\nOBS: x ${P.x}, y ${P.y}, ${P.w} × ${P.h}`); h.id = "holeNote"; Object.assign(h.style, { left: P.x + "px", top: P.y + "px", width: P.w + "px", height: P.h + "px" }); stage.insertBefore(h, f); }
}
if (!DESK && !GAME) {   // on its own page, the overlay brings its own Etch A Sketch (photo by Etcha, CC BY-SA 3.0); the desk page has its own
  const EW = 1180, ES = EW / 969, ex = P.x - Math.round(136 * ES), ey = P.y - Math.round(142 * ES);
  const etch = el("img"); etch.id = "etch"; etch.alt = ""; etch.src = asset("art/etch.webp");
  Object.assign(etch.style, { left: ex + "px", top: ey + "px", width: EW + "px" }); stage.insertBefore(etch, $("collage"));   // under every window and pop-up
  stage.appendChild($("notes"));   // sticky notes sit on the Etch A Sketch's red bottom edge, between the knobs
  if (DEMO) { const h = el("div", "", `Your iPad mirroring shows here\nOBS: x ${P.x}, y ${P.y}, ${P.w} × ${P.h}`); h.id = "holeNote"; Object.assign(h.style, { left: P.x + "px", top: P.y + "px", width: P.w + "px", height: P.h + "px" }); stage.insertBefore(h, etch); }
}
// Starting Soon, Be Right Back and the end card show inside this screen (cover.html, worked by !starting, !brb, !ending and
// !back from Lady K and mods), under the Etch A Sketch's frame and every alert. coverInOverlay: false in config.js turns it off.
if (C.coverInOverlay !== false && !DESK && !PREVIEW) {
  const cf = el("iframe"); cf.id = "coverFrame"; cf.title = "starting, be right back and ending"; cf.setAttribute("scrolling", "no");
  cf.src = asset("cover.html") + `?embed=1&w=${P.w}&h=${P.h}&v=5`;
  Object.assign(cf.style, { position: "absolute", left: P.x + "px", top: P.y + "px", width: P.w + "px", height: P.h + "px", border: "0", background: "transparent", pointerEvents: "none" });
  stage.insertBefore(cf, GAME ? $("gameFrame") : $("etch"));
}
const wall = $("wall");
// three wall choices; pick one in config.js (background: "pasteup", "fancyfree" or "stars")
const WALLS = {
  pasteup:   { file: "art/wall/newsprint.jpg", size: "900px", color: "#e9e0c8", name: "Paste-up", credit: "old newsprint" },
  fancyfree: { file: "art/wall/fancyfree-charcoal.jpg", size: "300px", color: "#2b2b2d", name: "Fancy-Free", credit: "Westinghouse Micarta \u201cFancy-Free\u201d laminate, 1956" },
  stars:     { file: "art/wall/foil-shining-stars.jpg", size: "300px", color: "#c9cdb8", name: "Shining Stars", credit: "Garrison-Wagner Christmas catalog, 1941" }
};
function setWall(key) {
  const w = WALLS[key] || WALLS.pasteup;
  wall.style.setProperty("--wall", `url("${asset(w.file)}")`); wall.style.setProperty("--wallSize", w.size); wall.style.setProperty("--wallColor", w.color);
  stage.dataset.wall = key in WALLS ? key : "pasteup";
}
setWall(C.background || "pasteup");
// The look (config.js look). "afterdark": colors from Mondo 2000 issue 14 (1995), a wall drawn for Lady K and her own ads
// for the ad reward. "paper": the old look (the background wall above and the 1920s print ads).
// ?look=paper, ?look=afterdark or ?look=b (the Sunrise sample) on the address tries one without changing config.js.
const LOOKS = {
  afterdark: { wall: "art/afterdark/wall.png", color: "#1d2226", t1: "#1d2226", t2: "#bf749a", paper: "#ebe4d7", ads: C.houseAds },
  b: { wall: "samples/look-b.png", color: "#365f61", t1: "#2c5153", t2: "#cc5660", paper: "#f7e2a3",
       ads: [{ file: "samples/ad-b-1.png", title: "Lady K prints" }, { file: "samples/ad-b-2.png", title: "Request a doodle" }] }
};
LOOKS.a = LOOKS.afterdark;
// "paint": a gold and olive painted wall (a piece of a 1996 magazine painting, not public domain) with rusty red and cream
LOOKS.paint = { wall: "art/paint/wall.jpg", size: "1920px", color: "#2a1a0e", t1: "#2a1a0e", t2: "#b0432d", paper: "#efe3c4", ads: C.paintAds, name: "Gold Paint" };
// "black": an ink black wall with small gray and red marks (made for Lady K), the same rusty red and cream, and her gold ads
LOOKS.black = { wall: "art/black/wall.jpg", size: "1920px", color: "#191617", t1: "#2a1a0e", t2: "#b0432d", paper: "#efe3c4", ads: C.paintAds, name: "Ink Black" };
const LOOKNAME = (location.search.match(/[?&]look=(\w+)/) || [])[1] || C.look || "paper";
const LOOK = LOOKS[LOOKNAME];
stage.style.setProperty("--paper", `url("${asset("art/wall/newsprint.jpg")}")`);
if (LOOK) {
  WALLS.look = { file: LOOK.wall, size: LOOK.size || "640px", color: LOOK.color, name: LOOK.name || "After Dark", credit: LOOK.name ? "painted wall" : "drawn for Lady K, colors from Mondo 2000" }; setWall("look");
  document.documentElement.style.setProperty("--title1", LOOK.t1); document.documentElement.style.setProperty("--title2", LOOK.t2);
  if (LOOK.ads && LOOK.ads.length) C.printAds = LOOK.ads.map(a => C.doodleBy === "powerup" && /ad-doodle\.png$/.test(a.file) ? { ...a, file: a.file.replace(/\.png$/, "-powerup.png") } : a);   // the doodle ad names the Power-up once doodleBy is "powerup"
  stage.style.setProperty("--paper", `linear-gradient(${LOOK.paper}, ${LOOK.paper})`);
  document.documentElement.classList.add("look-dark", "look-" + LOOKNAME);
}
const hole = `polygon(evenodd, 0 0, 1920px 0, 1920px 1080px, 0 1080px, 0 0, ${P.x}px ${P.y}px, ${P.x}px ${P.y + P.h}px, ${P.x + P.w}px ${P.y + P.h}px, ${P.x + P.w}px ${P.y}px, ${P.x}px ${P.y}px)`;
// the chrome bezel round the iPad, see-through in the middle
const bez = $("bezel");
Object.assign(bez.style, { left: P.x - 22 + "px", top: P.y - 22 + "px", width: P.w + 44 + "px", height: P.h + 22 + 78 + "px" });
const bw = P.w + 44, bh = P.h + 100;
bez.style.clipPath = `polygon(evenodd, 0 0, ${bw}px 0, ${bw}px ${bh}px, 0 ${bh}px, 0 0, 22px 22px, 22px ${P.h + 22}px, ${P.w + 22}px ${P.h + 22}px, ${P.w + 22}px 22px, 22px 22px)`;
wall.style.clipPath = hole;
// the name plate (frameLabel and frameTagline in config.js)
$("labelText").textContent = C.frameLabel != null ? C.frameLabel : "HeyLadyK"; $("labelSub").textContent = C.frameTagline || "";
if (!C.frameLabel && C.frameLabel != null) bez.querySelector(".plate").hidden = true;
$("trayText").textContent = C.trayText != null ? C.trayText : "MIC OFF \u00b7 TYPE IN CHAT";
// banner sits inside the bezel, over the top of the drawing; it needs to be outside the clip
const banner = $("banner"); stage.appendChild(banner);
Object.assign(banner.style, { left: P.x + "px", top: P.y + "px", width: P.w + "px", right: "auto" });

/* ---------- magazine covers, whole ---------- */
// Galaxy Science Fiction covers, 1951 to 1952 (public domain), shown as full taped pages
const COVER = {
  ship: "art/covers/galaxy-1951-05.jpg", rocketship: "art/covers/galaxy-1952-05.jpg", rocket: "art/covers/galaxy-1951-07.jpg",
  robot: "art/covers/galaxy-1952-07.jpg", shocked: "art/covers/galaxy-1952-01.jpg", kids: "art/covers/galaxy-1951-07.jpg",
  saucer: "art/covers/galaxy-1952-05.jpg", zeppelin: "art/covers/galaxy-1951-10.jpg", taxi: "art/covers/galaxy-1952-06.jpg",
  city: "art/covers/galaxy-1951-04.jpg", camera: "art/covers/galaxy-1952-08.jpg", alien: "art/covers/galaxy-1952-08.jpg"
};
// a real magazine picture for an alert (config.js alertPictures), with its source in small print
function pic(key) {
  const a = (C.alertPictures || {})[key]; if (!a || !a.file) return null;
  const f = el("figure", "apic"); const img = el("img"); img.src = asset(a.file); img.alt = a.what || ""; img.onerror = () => f.remove();
  f.append(img); if (a.source) f.appendChild(el("figcaption", "", a.source)); return f;
}
function withPic(key, nodes) { const f = pic(key); return f ? [f, ...nodes] : nodes; }
function cutout(name, w) {   // a whole cover, taped, w pixels wide
  const d = el("div", "cut page"); d.style.width = w + "px";
  const img = el("img"); img.alt = ""; img.src = asset(COVER[name] || name || COVER.ship);
  d.append(img, el("div", "tape")); return d;
}
// covers taped round the edges, out of the way of the windows: [cover, x, y, width, tilt]
const collage = $("collage");
// With wallArt in config.js, Lady K's own pieces take those spots and change by themselves: one spot every artMinutes,
// taking turns, every piece once before any repeats, a slow cross-fade with no sound, and never while an alert is up.
const ART = (C.wallArt || []).filter(Boolean);
const spots = ART.length ? (GAME ? [[1786, 14, 120, 6], [1790, 214, 116, -5]] : BIG ? [[1338, 12, 222, -2], [1620, 12, 222, 2]] : [[1758, 16, 146, 5], [1766, 238, 140, -4]]) : [];
(ART.length ? spots.map(s => [null, ...s]) : (C.decorations || [["robot", 1786, 14, 120, 6], ["ship", 1790, 218, 114, -5]])).forEach(([n, x, y, w, r]) => {
  const c = n ? cutout(n, w) : artFrame(w); c.style.cssText += `;left:${x}px;top:${y}px;transform:rotate(${r}deg);--r2:${-r / 2}deg`; collage.appendChild(c);
});
function artFrame(w) {   // a taped paper frame, 4:5 like the art, holding one piece
  const d = el("div", "cut page art"); d.style.width = w + "px"; d.style.height = Math.round((w - 14) * 1.25 + 14) + "px";
  d.appendChild(el("div", "tape")); return d;
}
function nextArt() {
  let r = (() => { try { return JSON.parse(localStorage.getItem("hlk-art")); } catch (e) { return null; } })();
  if (!r || !Array.isArray(r.order) || r.order.length !== ART.length || r.i >= ART.length) {
    const last = r && r.order ? r.order[r.order.length - 1] : -1, order = ART.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    r = { order, i: 0 };
  }
  try { localStorage.setItem("hlk-art", JSON.stringify({ order: r.order, i: r.i + 1 })); } catch (e) {}
  return ART[r.order[r.i]];
}
function showArt(frame, fade) {   // the new piece fades in over the old one, then the old one goes
  const shown = [...document.querySelectorAll("#collage .art img")].map(i => i.dataset.src);
  let f = nextArt(); if (ART.length > shown.length && shown.includes(f)) f = nextArt();   // not the same piece in both spots
  const img = el("img"); img.alt = ""; img.dataset.src = f; img.src = asset(f);
  const old = [...frame.querySelectorAll("img")];
  img.style.opacity = fade ? 0 : 1; frame.insertBefore(img, frame.querySelector(".tape"));
  if (!fade) return old.forEach(o => o.remove());
  img.onload = () => { requestAnimationFrame(() => { img.style.opacity = 1; }); setTimeout(() => old.forEach(o => o.remove()), 3000); };
  img.onerror = () => img.remove();   // a piece that won't load: the old one stays up
}
if (ART.length) {
  const frames = [...document.querySelectorAll("#collage .art")]; frames.forEach(fr => showArt(fr, false));
  const ART_MS = (+C.artMinutes > 0 ? +C.artMinutes : 5) * 60000; let turn = 0;
  const tick = () => {
    if (document.querySelector("#popups > *") || busyUntil > Date.now()) return setTimeout(tick, 10000);   // wait for the alert to finish
    const open = frames.filter(fr => fr.style.visibility !== "hidden");   // a frame the NEW! frame stands in for is skipped
    if (open.length) showArt(open[turn++ % open.length], true); setTimeout(tick, ART_MS);
  };
  setTimeout(tick, ART_MS);
}
/* ---------- popups ---------- */
function popup({ title = "MESSAGE.TXT", x, y, w = 520, html, node, ms = 9000, cls = "" }) {
  const p = el("section", "win pop " + cls); p.style.cssText = `left:${x ?? P.x + P.w / 2 - w / 2}px;top:${y ?? 200}px;width:${w}px;z-index:5`;
  const h = el("header"); h.append(el("b", "", title)); const ctl = el("span", "ctl"); ctl.innerHTML = "<i>_</i><i>□</i><i>×</i>"; h.appendChild(ctl);
  const body = el("div", "body"); if (node) body.appendChild(node); else if (html) body.append(...html);
  p.append(h, body); popups.appendChild(p);
  if (inJob || openJobs) p.dataset.q = 1;
  if (ms) { setTimeout(() => close(p), hold(ms)); busy(hold(ms) + INOUT); } else busy(20000);
  return p;
}
function close(p) { if (!p.isConnected) return; p.classList.add("out"); setTimeout(() => p.remove(), INOUT + 50); if (p.dataset.q) { busyUntil = Math.min(busyUntil, Date.now() + INOUT + GAP); pump(); } }
const line = (tag, text, cls) => el(tag, cls, text);

/* ---------- archive.org lookups ---------- */
const metaCache = {};
async function meta(id) {
  if (PREVIEW) throw new Error("preview");
  if (!metaCache[id]) metaCache[id] = fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`).then(r => r.json());
  return metaCache[id];
}
async function fileFor(item, kind = "video") {
  if (item.src) return { url: item.src, length: item.length || 0 };
  const m = await meta(item.id); const files = m.files || [];
  const want = kind === "video" ? [/512Kb MPEG4/i, /h\.264/i, /MPEG4/i] : [/VBR MP3/i, /MP3/i, /Ogg/i];
  for (const re of want) {
    const f = files.find(f => re.test(f.format || "") && (kind !== "video" || /\.mp4$/i.test(f.name)));
    if (f) return { url: `https://archive.org/download/${encodeURIComponent(item.id)}/${f.name.split("/").map(encodeURIComponent).join("/")}`, length: +f.length || 0, server: m };
  }
  throw new Error("no playable file in " + item.id);
}

/* ---------- the TV: the Lady K TV stations (tv/stations.js) on one shared clock ---------- */
// Every station runs on the same clock, so flipping away and back lands partway through a show, like real TV.
// Nothing changes station by itself: only chat, a redeem or a vote does.
const TVD = window.LADYK_TV || { stations: [] };
const EPOCH = Date.parse(TVD.epoch || "2026-12-24T00:00:00Z"), LEVEL = TVD.level || -21.3;
const stations = (TVD.stations || []).filter(st => st.episodes && st.episodes.length);
stations.forEach(st => { st._total = st.episodes.reduce((t, e) => t + (+e.length || 0), 0) || 1; });
// each full pass of a station plays in a new order, the same on every open page and every reload (like the decade radio),
// so a show doesn't come back at the same hour every morning. The same series doesn't play twice in a row where it can be helped.
function tvOrder(st, cycle) {
  if (st._oc === cycle) return st._ord;
  const out = shuffled(st.episodes, seeded(`tv:${st.id}:${cycle}:${st.episodes.length}`));
  for (let i = 1; i < out.length; i++) if (out[i].series && out[i].series === out[i - 1].series) {
    let j = i + 1; while (j < out.length && out[j].series === out[i - 1].series) j++;
    if (j < out.length) [out[i], out[j]] = [out[j], out[i]];
  }
  let t = 0; st._cum = out.map(e => { const a = t; t += +e.length || 0; return a; }); st._ord = out; st._oc = cycle; return out;
}
const tapeStill = $("tapeStill"), scr = document.querySelector("#vcr .screen");
// Two players: tapeA asks the Archive for permission to level its sound (most of its servers say yes); a show whose
// server doesn't answer plays in tapeB instead, where it can only be turned down when it's loud, not up when it's quiet
const tapeA = $("tape"), tapeB = tapeA.cloneNode(); tapeB.id = "tapeB"; tapeA.after(tapeB); tapeB.hidden = true;
tapeA.crossOrigin = "anonymous";
let tape = tapeA;
const noCors = new Set();
let nowSt = stations.find(st => st.name === C.tvStart || st.id === C.tvStart) || stations[0] || null;
if (nowSt && nowSt.risky) nowSt = stations.find(st => !st.risky) || nowSt;   // the TV never opens on Dial-Up Dreams
let nowEp = null, replayUntil = 0;
const broken = new Set();
const osdDate = $("osdDate"), osdMode = $("osdMode"), osdCount = $("osdCount");
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const yearOf = e => (String(e && e.date || "").match(/\d{4}/) || [""])[0];
const epName = e => e ? [e.series, e.title].filter(Boolean).join(": ") : "";
function camDate(e) { const d = new Date(); return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, " ")} ${yearOf(e) || 1989}`; }
function onAir(st, ms = Date.now()) {
  const T = (ms - EPOCH) / 1000, cycle = Math.floor(T / st._total), pos = T - cycle * st._total, ord = tvOrder(st, cycle);
  let lo = 0, hi = ord.length - 1;
  while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (st._cum[mid] <= pos) lo = mid; else hi = mid - 1; }
  return { i: lo, ep: ord[lo], offset: pos - st._cum[lo] };
}
function playable(st) {   // the show that's on now, or the next one that loads if it has gone from the Archive
  const now = onAir(st); if (!broken.has(now.ep.src)) return now;
  const ord = st._ord;
  for (let k = 1; k < ord.length; k++) { const j = (now.i + k) % ord.length, e = ord[j]; if (!broken.has(e.src)) return { i: j, ep: e, offset: now.offset % Math.max(1, e.length) }; }
  return now;
}
function stationCard(st, e) {   // the station's name and group over the picture for a few seconds when it changes
  const c = $("stationCard"); if (!c || !st) return;
  c.replaceChildren(el("b", "", st.name), el("span", "", st.group), el("i", "", [epName(e), yearOf(e)].filter(Boolean).join(" · ")));
  c.classList.add("on"); clearTimeout(c._t); c._t = setTimeout(() => c.classList.remove("on"), 7000);
}
// play a TV player. Only a browser that refuses sound without a click (NotAllowedError) gets it muted; a play that's cut off
// because the next show is loading (AbortError) changes nothing, so the sound doesn't go out when a new show starts
function playTape(v) { v.play().catch(e => { if (e && e.name === "NotAllowedError" && v === tape) { v.muted = true; v.play().catch(() => {}); } }); }
function showOn(now) {   // put a show on the screen, at the right second
  nowEp = now.ep; levelTV(now.ep);
  const want = noCors.has(now.ep.src) || !actx ? tapeB : tapeA;
  const swap = tape !== want;   // the levels are set once the new player has its show: a play() before that is cut off, and used to mute it
  if (swap) { tape.pause(); tape.removeAttribute("src"); tape.dataset.src = ""; tape.hidden = true; tape = want; tape.hidden = false; }
  $("tapeInfo").textContent = `${nowSt.name} · ${epName(now.ep)}${yearOf(now.ep) ? " · " + yearOf(now.ep) : ""}`;
  osdDate.textContent = camDate(now.ep);
  if (PREVIEW) { tape.removeAttribute("src"); tapeStill.src = (window.HLK_STILLS || {}).vhs || ""; return; }
  tapeStill.src = "";
  const seek = () => { try { tape.currentTime = Math.max(0, now.offset); } catch (e) {} applyLevels(); playTape(tape); };
  if (tape.dataset.src === now.ep.src && tape.readyState >= 1) return seek();
  tape.dataset.src = now.ep.src; tape.onloadedmetadata = seek; tape.src = now.ep.src;
  if (swap) applyLevels();
}
async function tuneTV(st, how = "surf") {
  if (!st) return; nowSt = st;
  if (!DEMO && !PREVIEW) store("hlk-tv-station", st.id);   // Starting Soon opens on the same station
  scr.classList.add("surf"); osdMode.textContent = "CH ▲";
  await wait(900);
  const now = playable(st); showOn(now); stationCard(st, now.ep);
  await wait(500); scr.classList.remove("rew", "surf"); osdMode.textContent = "PLAY ▶";
  ticker();
}
[tapeA, tapeB].forEach(v => {
  v.onended = () => { if (v === tape && nowSt) showOn(playable(nowSt)); };
  v.onerror = () => { const bad = v.dataset.src;
    if (/[?&]debug=1\b/.test(location.search)) addLine("", `TV ${v.id} error ${v.error ? v.error.code + " " + (v.error.message || "") : "?"} ${v === tape ? "active" : "idle"} ${(bad || "").slice(-28)}`, null, null, true);
    if (v !== tape || !bad || !v.getAttribute("src")) return;
    if (v === tapeA) noCors.add(bad); else broken.add(bad);   // try the plain player first, then give up on that show
    v.dataset.src = ""; setTimeout(() => nowSt && showOn(playable(nowSt)), v === tapeA ? 100 : 1200); };
});
// stay on the shared clock (after a rewind it replays a little, then catches back up)
setInterval(() => {
  if (!nowSt || PREVIEW || DESK || Date.now() < replayUntil) return;
  const now = playable(nowSt);
  if (now.ep.src !== tape.dataset.src) return showOn(now);
  if (!tape.paused && tape.readyState >= 1 && Math.abs(tape.currentTime - now.offset) > 8) { try { tape.currentTime = now.offset; } catch (e) {} }
}, 5000);
const squash = x => String(x || "").toLowerCase().replace(/[^a-z0-9]/g, "");
function nextStation(d = 1) { const i = stations.indexOf(nowSt); return stations[(i + d + stations.length) % stations.length]; }
function findStation(q) {   // a station by name, number or id; a group name gives the next station in that group
  q = squash(q); if (!q) return null;
  if (q === "next" || q === "up") return nextStation(1);
  if (q === "back" || q === "down" || q === "previous") return nextStation(-1);
  const g = stations.filter(st => squash(st.group) === q || (q.length >= 3 && squash(st.group).startsWith(q)));
  if (g.length && !stations.some(st => squash(st.name) === q || st.id === q)) { const i = g.indexOf(nowSt); return g[(i + 1) % g.length]; }
  return stations.find(st => st.id === q || squash(st.name) === q) || stations.find(st => st.id.startsWith(q) || squash(st.name).startsWith(q))
    || (/^\d+$/.test(q) ? stations[+q - 1] : null) || null;
}
function changeStation(user, q) {   // chat or a redeem flips the TV
  const st = q ? findStation(q) : nextStation(1);
  if (!st) { addLine("", `No station called "${clean(q).slice(0, 24)}". Type !stations for the list`, null, null, true); return false; }
  if (st !== nowSt) { tuneTV(st); if (user) addLine("", `${user} turned the TV to ${st.name} (${st.group})`, null, null, true); }
  return true;
}
setInterval(() => { const s = Math.floor(tape.currentTime || 0); osdCount.textContent = `SP ${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 1000);
// snow
const snow = $("snow"), sx = snow.getContext("2d"), simg = sx.createImageData(160, 120);
(function noise() { const d = simg.data; for (let i = 0; i < d.length; i += 4) { const v = rand(255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } sx.putImageData(simg, 0, 0); setTimeout(() => requestAnimationFrame(noise), 70); })();

/* ---------- the little computer ---------- */
const games = C.games || [];
const game = $("game"), gameStill = $("gameStill");
let nowGame = null;
$("gameCredit").textContent = games.length ? (C.gameCredit || "") : "";
if (!games.length) $("computer").style.display = "none";
if (NOCHAT) document.querySelector("#computer .monitor").src = asset("art/monitor-big.webp");   // the same picture at 3.4 times, so it stays sharp shown bigger
// the big computer: the TV's screen (picture, its words and the station card) moves into the monitor's glass, warped with it,
// and the TV's caption goes under the monitor; overlay.css shows the TV or the game by the sound (html.tvshown)
if (BIG) { $("glass").appendChild(scr); document.querySelector("#computer .gamecap").appendChild($("tapeInfo")); }
// warp the game into the monitor's screen: map the glass box onto the four screen corners (a CSS perspective transform)
(function fitGlass() {
  const g = $("glass"); if (!g) return; const k = 300 / 375;   // the monitor is shown at 300 px wide
  const Q = [[85, 47], [336, 54], [336, 257], [85, 260]].map(([x, y]) => [x * k, y * k]);
  const w = 400, h = 300;
  // solve the homography that sends (0,0) (w,0) (w,h) (0,h) to the four corners
  const src = [[0, 0], [w, 0], [w, h], [0, h]], A = [], b = [];
  for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = Q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
  for (let i = 0; i < 8; i++) { let m = i; for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[m][i])) m = r;
    [A[i], A[m]] = [A[m], A[i]]; [b[i], b[m]] = [b[m], b[i]];
    for (let r = 0; r < 8; r++) if (r !== i) { const f = A[r][i] / A[i][i]; for (let c = i; c < 8; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  const [a1, a2, a3, b1, b2, b3, c1, c2] = b.map((v, i) => v / A[i][i]);
  g.style.transform = `matrix3d(${a1},${b1},0,${c1},${a2},${b2},0,${c2},0,0,1,0,${a3},${b3},0,1)`;
})();
function findGame(q) {   // "sly", "kirby", "gba" or a year: the closest match, or null
  const w = clean(q || "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim(); if (!w) return null;
  const f = g => `${g.title} ${g.sys} ${g.year}`.toLowerCase().replace(/[^a-z0-9 ]/g, "");
  const hits = games.filter(g => f(g).includes(w)); return hits.length ? pick(hits) : null;
}
// The games change by themselves: a random one every gameMinutes (config.js), every game once before any repeats,
// and the place in the order survives a refresh. Viewers can't change them; you and your mods can with !game.
const GAME_MS = (+C.gameMinutes > 0 ? +C.gameMinutes : 20) * 60000;
let gameTimer = null, gameWatch = null;
function nextGame() {
  if (!games.length) return null;
  let r = load("hlk-games", null);
  if (!r || !Array.isArray(r.order) || r.order.length !== games.length || r.i >= games.length) {
    const last = r && r.order ? r.order[r.order.length - 1] : -1, order = games.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    r = { order, i: 0 };
  }
  store("hlk-games", { order: r.order, i: r.i + 1 }); return games[r.order[r.i]];
}
// a game too quiet to hear well (config.js games, lufs, more than 4 dB under soundLevel) is passed over while the game sound is on
const quietGame = g => !!(g && g.lufs != null && g.lufs < (C.soundLevel ?? -24) - 4);
function nextLoud() { let g = nextGame(); for (let i = 0; i < games.length && quietGame(g); i++) g = nextGame(); return g; }
function autoGame() {   // the next game on the timer; waits while an alert or redeem is on screen, so nothing jumps under it
  clearTimeout(gameTimer); if (GAME || !games.length) return;
  if (popups.children.length || busyUntil > Date.now()) { gameTimer = setTimeout(autoGame, 10000); return; }
  playGame(soundMode === "game" ? nextLoud() : nextGame());
}
function swapGame(user, q) {   // !game from you and your mods (there's no viewer reward for it)
  if (GAME || !games.length) return; const g = findGame(q) || nextGame();
  playGame(g); if (user) addLine("", `${user} put ${g.title} (${g.sys}) in the computer`, null, null, true);
}
async function playGame(g) {
  if (!g || GAME) return; nowGame = g;
  clearTimeout(gameTimer); gameTimer = setTimeout(autoGame, GAME_MS);   // a new game, by hand or by the timer, gets the full time
  clearTimeout(gameWatch); const skip = () => { if (nowGame === g) { clearTimeout(gameWatch); playGame(nextGame()); } }; $("gameName").textContent = `${g.sys} · ${g.title}`.toUpperCase().slice(0, 34);
  $("gameCredit").textContent = g.credit || C.gameCredit || "";
  if (window.HLKT && ONAIR && !DEMO && !PREVIEW) HLKT.game(`${g.title} (${g.sys})`);
  try {
    if (PREVIEW) throw new Error("preview");
    const f = await fileFor(g); if (nowGame !== g) return; game.src = f.url; gameStill.src = "";
    gameWatch = setTimeout(skip, 45000);   // a file that never starts playing: on to the next game
    game.onplaying = () => clearTimeout(gameWatch);
    game.onloadedmetadata = () => { game.currentTime = (game.duration || 600) * Math.random() * .8; game.play().catch(() => {}); };
    game.onended = skip; game.onerror = () => setTimeout(skip, 2000);
  } catch (e) { game.removeAttribute("src"); gameStill.src = (window.HLK_STILLS || {}).game || ""; if (!PREVIEW) gameWatch = setTimeout(skip, 3000); }
  if (soundMode === "game") applyLevels();   // the next game's own loudness
  ticker();
}

/* ---------- sound: TV on or Radio on, one turns the other off ---------- */
// Volumes (config.js "volumes"), the radio stations and Lofi Girl. On the desk page this overlay stays silent apart from
// its alert sounds: the desk plays the TV and the radio itself.
const VOL = Object.assign({ tv: 1, radio: 1, alerts: 1, game: 1 }, C.volumes || {});
try { Object.assign(VOL, JSON.parse(localStorage.getItem("hlk-volumes") || "{}")); } catch (e) {}   // !vol from you or a mod
const radios = (C.radio || []).filter(ok).filter(r => r.type !== "off");
let nowRadio = radios.find(r => r.name === C.radioStart) || radios[0];
// the gaming layout starts on config.js gameSound ("radio", "tv" or "off") at gameSoundLevel, a little under the game's own sound
const GL = GAME ? Math.max(0, Math.min(1, C.gameSoundLevel ?? 0.7)) : 1;
const GS_MS = Math.max(1, +C.gameSoundMinutes || 5) * 60000; let gsBack = null, gsTimer = null;   // the Game Sound reward (gameSound, further down)
let soundMode = GAME ? (["radio", "tv", "off"].includes(C.gameSound) ? C.gameSound : "radio") : "radio", hushed = false, ducked = 0, duckTimer = null;
const radioA = new Audio(), radioB = new Audio(); radioA.crossOrigin = "anonymous";   // the same two-player idea as the TV
let radioAudio = radioA;
let decNow = null, decRun = null, decGuess = null, decHeard = [];   // the decade stations (further down)
const clamp01 = v => Math.max(0, Math.min(1, v));
// Even loudness: everything that makes sound is set to one level, config.js soundLevel (-24 LUFS), measured with
// tools/levels.html. Songs go through the leveller (it comes out near -15 LUFS, so a trim brings it down to the level).
// Archive's video servers don't allow the leveller, so TV shows and ads are only turned down from their measured
// loudness (tv/stations.js, config.js "lufs"); a show quieter than the level stays a little quiet. OBS adds the gain back
// (README: a Gain filter of about +8 dB on this browser source). Each alert's loudest moment sits alertLevel dB under the music, which dips a little under it.
const TARGET = C.soundLevel ?? -24, dbTo = db => Math.pow(10, db / 20);
// each alert sound's loudest moment lands alertLevel dB under the music (config.js alertLevel, alertLoudness)
const alertGain = f => { const name = String(f || "").split("/").pop().replace(/\.\w+$/, ""); return dbTo(TARGET + (C.alertLevel ?? -4) - ((C.alertLoudness || {})[name] ?? -17)); };
const DIP = C.alertDip ?? 0.8;
const YT = dbTo(TARGET + 14.5);           // Lofi Girl's player at full volume was matched to -14.5 LUFS
let actx = null, mix = null, legTV = null, legRadio = null, radioMeter = null;
function audioChain() {
  if (actx || DESK || PREVIEW) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    mix = actx.createGain(); const lim = actx.createDynamicsCompressor();
    lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
    const trim = actx.createGain(); trim.gain.value = dbTo(TARGET + 15);   // the leveller comes out near -15 LUFS
    mix.connect(lim); lim.connect(trim); trim.connect(actx.destination);
    const leg = media => {
      const src = actx.createMediaElementSource(media), hp = actx.createBiquadFilter(), pre = actx.createGain(), shelf = actx.createBiquadFilter(), comp = actx.createDynamicsCompressor();
      hp.type = "highpass"; hp.frequency.value = 60; shelf.type = "highshelf"; shelf.frequency.value = 6000; shelf.gain.value = 0;
      comp.threshold.value = -30; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.4;
      src.connect(hp); hp.connect(pre); pre.connect(shelf); shelf.connect(comp); comp.connect(mix); return { pre, shelf, hp };
    };
    legTV = leg(tapeA); legRadio = leg(radioA);
    // the radio's old records (config.js radioCleanup): a pop softener and a hiss filter go in between the rumble filter and the leveller
    const lp = actx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 20000; lp.Q.value = Math.SQRT1_2;
    legRadio.hp.disconnect(legRadio.pre); legRadio.hp.connect(lp); lp.connect(legRadio.pre); legRadio.lp = lp;
    if (CLEAN.on && actx.audioWorklet) actx.audioWorklet.addModule(asset("radio/cleanup-worklet.js?v=1")).then(() => {
      const dc = new AudioWorkletNode(actx, "hlk-declick");
      legRadio.hp.disconnect(lp); legRadio.hp.connect(dc); dc.connect(lp); legRadio.dc = dc; radioClean(decNow && nowRadio && nowRadio.type === "decades" ? decNow : null);
    }).catch(() => {});   // no pop softener in a browser that can't run it; the hiss filter still works
    radioMeter = actx.createAnalyser(); radioMeter.fftSize = 2048; legRadio.hp.connect(radioMeter);   // hears songs with no measured loudness
    if (nowEp) levelTV(nowEp); levelRadio(nowRadio, nowRadio && nowRadio.type === "decades" ? decNow : null);
  } catch (e) { actx = null; }
}
const preGain = lufs => lufs == null ? 1 : Math.max(0.2, Math.min(4, Math.pow(10, (LEVEL - lufs) / 20)));
function setPre(leg, lufs) {
  if (!leg) return; const g = preGain(lufs), t = actx.currentTime;
  leg.pre.gain.setTargetAtTime(g, t, 0.05);
  leg.shelf.gain.setTargetAtTime(g > 1.5 ? -Math.min(6, 10 * Math.log10(g)) : 0, t, 0.05);   // a quiet old print gets boosted, so take the edge off its hiss
}
function levelTV(e) { if (actx) setPre(legTV, e && e.lufs); }
function levelRadio(r, song) { if (!actx) return; radioClean(song); setPre(legRadio, r && r.lufs != null ? r.lufs - cleanLift(song) : -14); }
// how hard the radio cleans up a song. Only the scratchy 78s get it (their archive.org names start with 78_); later records are
// left as they are. The hiss filter takes away a little loudness, so the song is lifted by that much to stay at the level.
const CLEAN = (() => { const m = { off: null, light: { k: 20, hz: 9000, db: 0.1 }, medium: { k: 14, hz: 7000, db: 0.2 }, strong: { k: 12, hz: 5500, db: 0.35 } };
  const v = m[String(C.radioCleanup ?? "medium").toLowerCase()]; return v ? Object.assign({ on: true }, v) : { on: false }; })();
const scratchy = song => !!(song && CLEAN.on && /^78_/.test(song.id || ""));
const cleanLift = song => scratchy(song) ? CLEAN.db : 0;
function radioClean(song) {
  if (!legRadio || !legRadio.lp) return; const on = scratchy(song), t = actx.currentTime;
  legRadio.lp.frequency.setTargetAtTime(on ? CLEAN.hz : 20000, t, 0.05);
  if (legRadio.dc) legRadio.dc.port.postMessage({ k: on ? CLEAN.k : 0 });
}
const radioLufs = () => nowRadio && nowRadio.type === "decades" ? (decNow && decNow.l != null ? decNow.l : decGuess) : nowRadio && nowRadio.lufs;
const plainGain = lufs => Math.min(1, dbTo(TARGET - (lufs == null ? -14 : lufs)));   // turned down to the level; a player can't go over full volume
let ytNow = null, ytFade = null;
function ytVolume(v) {   // Lofi Girl's player only takes a volume, so fades are done in small steps
  const fr = $("radioFrame"), from = ytNow == null ? v : ytNow; clearInterval(ytFade); let k = 0;
  ytFade = setInterval(() => { k++; ytNow = Math.round(from + (v - from) * k / 5); try { fr.contentWindow.postMessage({ hlk: "radio", cmd: "volume", v: ytNow }, "*"); } catch (e) {} if (k >= 5) clearInterval(ytFade); }, 100);
}
function radioLevel() { return hushed || soundMode !== "radio" ? 0 : VOL.radio * (ducked ? DIP : 1); }
function applyLevels() {
  const k = hushed ? 0 : ducked ? DIP : 1;   // the Do It, Lady! clip fades everything out; an alert sound dips it a little
  if (actx) mix.gain.setTargetAtTime(k, actx.currentTime, 0.12);
  const rOn = soundMode === "radio" ? VOL.radio * GL : 0;
  if (actx && radioAudio === radioA) radioA.volume = clamp01(rOn); else fadeEl(radioAudio, clamp01(rOn * k * plainGain(radioLufs())));
  if (actx && tape === tapeA) tapeA.volume = clamp01(VOL.tv * GL); else fadeEl(tape, clamp01(VOL.tv * GL * k * plainGain(nowEp && nowEp.lufs)));
  ytVolume(soundMode === "radio" ? Math.round(Math.min(100, (C.lofiGirlVolume || 95) * YT * VOL.radio * GL * k)) : 0);   // YouTube can't be measured here; set from its -14 LUFS
  const tvOn = !DESK && soundMode === "tv";
  tape.muted = !tvOn;
  if (tvOn) playTape(tape);
  document.documentElement.classList.toggle("tvdark", soundMode === "radio" && C.tvPictureWhenRadio === "dark");
  document.documentElement.classList.toggle("tvshown", BIG && soundMode === "tv");   // the big computer: the TV while its sound is on, the games otherwise
  // the game on the computer (the Game Sound reward): heard only in "game" mode, turned down to the level from its measured loudness
  // (config.js games, lufs). Archive's video servers don't allow the leveller, so a quiet game stays a little quiet, like the TV.
  if (!DESK && !GAME) { const gOn = soundMode === "game"; game.muted = !gOn; if (gOn) fadeEl(game, clamp01(VOL.game * k * plainGain(nowGame && nowGame.lufs != null ? nowGame.lufs : C.gameLufs ?? -16))); else game.volume = 0; }
}
function duck(ms) {   // music dips a little under an alert sound
  if (DESK) { try { parent.postMessage({ hlk: "duck", ms }, "*"); } catch (e) {} return; }
  ducked++; applyLevels(); clearTimeout(duckTimer); duckTimer = setTimeout(() => { ducked = 0; applyLevels(); }, ms);
}
function label() {
  const t = $("taskRadio"); if (!t) return;
  const song = soundMode === "radio" && nowRadio && nowRadio.type === "decades" && decNow ? decNow : null;
  t.textContent = soundMode === "tv" ? "📺 TV on" : soundMode === "game" ? "🎮 Game sound on" : soundMode === "off" ? (GAME ? "🎮 Game sound only" : "🔇 Sound off")
    : nowRadio && nowRadio.type === "decades" ? "📻 " + nowRadio.name + (song ? ": " + songLine(song) : "") : "📻 Radio on: " + (nowRadio ? nowRadio.name : "");
  t.title = song ? songLine(song) + (song.c ? ` (${song.c}, from archive.org)` : " (from archive.org)") : soundMode === "radio" && nowRadio ? nowRadio.credit || "" : "";
  try { ticker(); } catch (e) {}   // the radio part of the bottom line follows the song
}
async function tuneRadio(r) {
  if (!r || DESK) return; nowRadio = r; label(); levelRadio(r); const fr = $("radioFrame");
  if (soundMode !== "radio") return;   // remembered for when the radio comes back on
  if (PREVIEW) return;
  radioA.pause(); radioB.pause(); radioA.onended = radioA.onerror = radioB.onended = radioB.onerror = null; radioAudio = actx ? radioA : radioB; decNow = null; decRun = null;
  if (r.type === "youtube") { radioAudio.removeAttribute("src"); ytNow = null; fr.src = "radio.html#" + (r.station || "lofigirl"); fr.onload = () => applyLevels(); return; }
  fr.removeAttribute("src");
  if (r.type === "page" && r.url) { fr.src = r.url; return; }
  if (r.type === "decades") return decTune(r);
  let list = [];
  if (r.type === "archive") { try {   // every song in the album, one after another, starting at a random one
    const m = await meta(r.id); const fs = (m.files || []).filter(f => /VBR MP3|^MP3$/i.test(f.format || "")).sort((a, b) => a.name.localeCompare(b.name));
    list = fs.length ? fs.map(f => `https://archive.org/download/${encodeURIComponent(r.id)}/${f.name.split("/").map(encodeURIComponent).join("/")}`) : [(await fileFor(r, "audio")).url];
  } catch (e) { return; } }
  if (r.type === "files") list = (r.files || []).slice();
  if (!list.length || nowRadio !== r || soundMode !== "radio") return;
  let i = rand(list.length);
  const play = () => { radioAudio.loop = list.length === 1; radioAudio.onended = next; radioAudio.onerror = err; radioAudio.src = list[i]; applyLevels(); radioAudio.play().catch(() => {}); };
  const next = () => { if (nowRadio !== r) return; i = (i + 1) % list.length; play(); };
  const err = () => { if (nowRadio !== r) return;
    if (radioAudio === radioA) { radioA.onerror = null; radioA.pause(); radioA.removeAttribute("src"); radioAudio = radioB; return play(); }   // that server won't allow levelling: play it plain
    if (list.length > 1) setTimeout(next, 1500); };
  play();
}
// ---------- the decade radio stations (config.js radio, type "decades") ----------
// Nonstop stations, never an album front to back: every song on the station is shuffled, with real recordings from those
// years coming first (two of them to each newer song in the old style). Tuning in drops into a song already playing, on a clock
// every scene shares, then the songs follow on one after another. The songs are in radio/decades.js and play straight from
// archive.org. Lady K's own Archive links (my-radio.html, kept in this browser's storage on her PC) join a station, and songs
// she removes there are skipped. A song that won't play, or stops, is skipped.
const DEC = window.HLK_DECADES || {};
const DEC_EPOCH = Date.parse("2026-12-26T00:00:00Z");
const decBad = new Set();   // songs that wouldn't play since the overlay opened
const lsJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
const songKey = s => s.id + "/" + s.f;
const songLine = s => `${s.t}${s.a ? " · " + s.a : ""}${s.y ? " (" + s.y + ")" : ""}`;
const decURL = s => `https://archive.org/download/${encodeURIComponent(s.id)}/${String(s.f).split("/").map(encodeURIComponent).join("/")}`;
function decHidden(s) {
  const t = (s.t || "").toLowerCase();
  return lsJSON("hlk-radio-hidden", []).some(h => { h = String(h || "").toLowerCase().trim(); return h && (h === songKey(s).toLowerCase() || h === s.id.toLowerCase() || h === t); });
}
function decPool(st) {
  const mine = ((lsJSON("hlk-radio-mine", {}) || {})[st] || []).filter(s => s && s.id && s.f).map(s => Object.assign({ p: 1, mine: 1, s: 200 }, s));
  const seen = new Set();
  return (DEC[st] || []).concat(mine).filter(s => { const k = songKey(s); if (seen.has(k) || decBad.has(k) || decHidden(s)) return false; seen.add(k); return true; });
}
function seeded(str) {   // the same shuffle on every scene and every reload
  let a = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { a = Math.imul(a ^ str.charCodeAt(i), 3432918353); a = a << 13 | a >>> 19; }
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const shuffled = (list, rnd) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function decOrder(st, pool, cycle) {
  const rnd = seeded(`${st}:${cycle}:${pool.length}`), real = shuffled(pool.filter(s => s.p), rnd), style = shuffled(pool.filter(s => !s.p), rnd), out = [];
  while (real.length || style.length) { if (real.length) out.push(real.shift()); if (real.length) out.push(real.shift()); if (style.length) out.push(style.shift()); }
  for (let i = 1; i < out.length - 1; i++) if (out[i].a && out[i].a === out[i - 1].a) [out[i], out[i + 1]] = [out[i + 1], out[i]];   // no artist twice in a row
  return out;
}
const decLen = s => Math.max(30, +s.s || 200);
function decClock(st, pool) {   // where the station is right now
  const total = pool.reduce((n, s) => n + decLen(s), 0); if (!total) return null;
  let t = (Date.now() - DEC_EPOCH) / 1000; const cycle = Math.floor(t / total); t -= cycle * total;
  const order = decOrder(st, pool, cycle); let i = 0;
  while (i < order.length - 1 && t >= decLen(order[i])) { t -= decLen(order[i]); i++; }
  return { st, cycle, i, order, at: t };
}
function decTune(r) {
  const pool = decPool(r.station);
  if (!pool.length) { const fb = radios.find(x => x.name === (r.fallback || C.radioStart)) || radios.find(x => x.type !== "decades"); if (fb && fb !== r) { nowRadio = fb; label(); return tuneRadio(fb); } return; }
  decRun = decClock(r.station, pool); decPlay(r, decRun.order[decRun.i], decRun.at, false);
}
function decNext(r, bad) {
  if (nowRadio !== r || soundMode !== "radio" || !decRun) return;
  if (bad && decNow) { decBad.add(songKey(decNow)); if (DEMO) addLine("", `Skipped "${decNow.t}": it wouldn't play`, null, null, true); }
  const pool = decPool(r.station); if (!pool.length) return decTune(r);
  decRun.i++;
  if (decRun.i >= decRun.order.length || bad) {   // a new round, or the songs changed: shuffle again, keep going without repeats
    const last = decNow;
    if (decRun.i >= decRun.order.length) { decRun.cycle++; decRun.i = 0; }
    decRun.order = decOrder(r.station, pool, decRun.cycle);
    if (decRun.i >= decRun.order.length) decRun.i = 0;
    if (last && decRun.order[decRun.i] && songKey(decRun.order[decRun.i]) === songKey(last)) decRun.i = (decRun.i + 1) % decRun.order.length;
  }
  decPlay(r, decRun.order[decRun.i], 0, false);
}
function decPlay(r, song, at, plain) {
  if (!song || nowRadio !== r) return;
  decNow = song; decGuess = null; decHeard = []; label();
  radioA.onended = radioA.onerror = radioA.onloadedmetadata = radioB.onended = radioB.onerror = radioB.onloadedmetadata = null; radioA.pause(); radioB.pause();
  radioAudio = actx && !plain ? radioA : radioB; const a = radioAudio; a.loop = false;
  levelRadio({ lufs: song.l != null ? song.l : -18 }, song);
  a.onloadedmetadata = () => { if (at > 3 && a.duration && at < a.duration - 8) try { a.currentTime = at; } catch (e) {} };
  a.onended = () => { if (decNow === song) decNext(r); };
  a.onerror = () => { if (decNow !== song || nowRadio !== r) return;
    if (a === radioA) { radioA.removeAttribute("src"); return decPlay(r, song, at, true); }   // that server won't allow levelling: play it plain
    decNext(r, true); };
  a.src = decURL(song); a._since = Date.now(); a._last = -1; a._stuck = 0; applyLevels(); a.play().catch(() => {});
}
// a stuck song (no progress for 20 seconds while it should be playing) is skipped; a song with no measured loudness is
// listened to for a few seconds and evened out from what was heard
setInterval(() => {
  if (!nowRadio || nowRadio.type !== "decades" || soundMode !== "radio" || !decNow || PREVIEW) return;
  const a = radioAudio;
  if (a.paused && !hushed && a.src && Date.now() - (a._since || 0) > 8000) a.play().catch(() => {});   // nudged back on if it stopped by itself
  if (!a.paused && !hushed) {
    if (a.currentTime === a._last) { if (++a._stuck >= 4) { a._stuck = 0; decNext(nowRadio, true); return; } } else { a._stuck = 0; a._last = a.currentTime; }
  }
  if (decNow.l == null && a === radioA && radioMeter && !a.paused && a.currentTime > 2) {
    const buf = new Float32Array(radioMeter.fftSize); radioMeter.getFloatTimeDomainData(buf);
    let e = 0; for (const v of buf) e += v * v; const db = 10 * Math.log10(e / buf.length + 1e-12);
    if (db > -60) { decHeard.push(db); if (decHeard.length > 12) decHeard.shift(); }
    if (decHeard.length >= 3) { decGuess = 10 * Math.log10(decHeard.reduce((n, d) => n + Math.pow(10, d / 10), 0) / decHeard.length) + 1; setPre(legRadio, decGuess); }
  }
}, 5000);
addEventListener("storage", e => {   // Lady K changed her songs on my-radio.html: the station picks them up without a reload
  if (e.key !== "hlk-radio-mine" && e.key !== "hlk-radio-hidden") return;
  if (!nowRadio || nowRadio.type !== "decades" || soundMode !== "radio" || !decRun) return;
  if (decNow && decHidden(decNow)) return decNext(nowRadio, false);
  const pool = decPool(nowRadio.station); if (!pool.length) return;
  decRun.order = decOrder(nowRadio.station, pool, decRun.cycle);
  const at = decNow ? decRun.order.findIndex(s => songKey(s) === songKey(decNow)) : -1; if (at >= 0) decRun.i = at;
});
// "Change the Channel" while the radio is on: the next station on the dial (config.js radioDial)
let dialCard = null;
function nextRadio(user, text) {
  const dial = (C.radioDial || []).map(n => radios.find(r => r.name === n)).filter(r => r && (r.type !== "decades" || decPool(r.station).length));
  let r = radioNamed(text);
  if (!r) { let i = dial.indexOf(nowRadio); if (i < 0) i = dial.findIndex(d => d.fallback && nowRadio && d.fallback === nowRadio.name); r = dial.length ? dial[(i + 1) % dial.length] : null; }
  if (!r) return;
  nowRadio = r; setSound("radio", null);
  addLine("", `${user} tuned the radio to ${r.name}`, null, null, true);
  setTimeout(() => { if (dialCard && dialCard.isConnected) close(dialCard); dialCard = popup({ title: "RADIO.DIAL", w: 460, x: 1200, y: 40, ms: 7000, html: withPic("channel", [line("h3", r.name), line("div", r.type === "decades" && decNow ? "Now playing: " + songLine(decNow) : r.type === "decades" ? "Tuning in…" : "Lofi, nonstop", "big")]) }); }, 900);
}
function songCard() {
  const s = nowRadio && nowRadio.type === "decades" && soundMode === "radio" ? decNow : null;
  popup({ title: "NOW.PLAYING", w: 480, x: 1200, y: 40, ms: 8000, html: [line("h3", s ? s.t : nowRadio && soundMode === "radio" ? nowRadio.name : "The TV is on"), line("div", s ? `${s.a || ""}${s.y ? ", " + s.y : ""} · ${nowRadio.name}` : "", "big")].concat(s && s.c ? [line("div", `${s.c}, from archive.org`)] : s ? [line("div", "from archive.org")] : []) });
}
// Lofi Girl's page reports back; if YouTube won't play it, the radio falls back to the CC0 lofi album
addEventListener("message", e => {
  const d = e.data || {};
  if (d.hlk === "radio-status") { if (d.state === "playing") applyLevels(); if (d.state === "error" && nowRadio && nowRadio.type === "youtube") { const fb = radios.find(r => r.name === nowRadio.fallback) || radios.find(r => r.type !== "youtube"); if (fb) { addLine("", `${nowRadio.name} isn't playing, so the radio switched to ${fb.name}`, null, null, true); tuneRadio(fb); } } }
  if (d.hlk === "hush" && e.source === parent) hush(!!d.on);
  if (d.hlk === "clip" && e.source === parent && clipWait) {   // Lady K's stream file reports on the Do It, Lady! clip
    clearTimeout(clipWait.t);
    if (d.state === "playing") clipWait.t = setTimeout(() => { const w = clipWait; clipWait = null; if (w) hush(false); }, 130000);
    if (d.state === "ended") { clipWait = null; hush(false); }
    if (d.state === "failed") { const w = clipWait; clipWait = null; w.card(); }
  }
  if (d.hlk === "sb" && e.source === parent && Bridge.cur) Bridge.cur.got(d);
});
let clipWait = null;
function setSound(mode, user, fromGameSound) {
  if (mode !== "tv" && mode !== "radio" && mode !== "off" && mode !== "game") mode = soundMode === "radio" ? "tv" : "radio";   // a swap; from quiet it starts the radio
  if (DESK) return mode === "off" || mode === "game" ? null : toDesk(user || "chat", mode === "tv" ? "!tv" : "!radio");
  if (!fromGameSound) { clearTimeout(gsTimer); gsBack = null; }   // TV or Radio, !tv, !radio or !quiet: the game sound's time is over
  soundMode = mode;
  if (mode === "radio") { tuneRadio(nowRadio); if (user) addLine("", `${user} turned the radio on`, null, null, true); }
  else { radioA.pause(); radioB.pause(); $("radioFrame").removeAttribute("src"); if (user) addLine("", mode === "tv" ? `${user} turned the TV on` : `${user} turned the TV and radio off`, null, null, true); }
  label(); applyLevels(); ticker();
}
// The Game Sound reward (config.js gameSoundMinutes): the old game on the computer is heard for a few minutes in place of the
// radio or the TV, then whatever was on before comes back by itself. Another redeem while it's on starts the minutes again;
// it never turns someone else's off. TV or Radio, !tv, !radio and !quiet end it early. It stays on when the game changes.
// In the gaming layout there's no old game, so it turns the radio or TV off for the same time and Lady K's own game is heard alone.
// !gamesound (you and your mods) does the same, and !gamesound off ends it.
function gameSound(user, on = true) {
  if (DESK) return;
  const want = GAME ? "off" : "game", n = Math.round(GS_MS / 60000), mins = n + (n === 1 ? " minute" : " minutes");
  if (!on) { if (soundMode !== want) return; const back = gsBack || (GAME ? (["radio", "tv"].includes(C.gameSound) ? C.gameSound : "radio") : "radio"); clearTimeout(gsTimer); gsBack = null; setSound(back, null, true);
    if (user) addLine("", `${user} turned the game sound off`, null, null, true); return; }
  if (!GAME && !games.length) return;
  if (soundMode !== want) { gsBack = soundMode; setSound(want, null, true); }
  if (!GAME && quietGame(nowGame)) playGame(nextLoud());   // a game you'd barely hear: on to one with sound
  else if (!gsBack) gsBack = GAME ? (["radio", "tv"].includes(C.gameSound) ? C.gameSound : "radio") : "radio";   // already quiet by !quiet: the music comes back after
  clearTimeout(gsTimer); gsTimer = setTimeout(() => gameSound(null, false), GS_MS);
  if (user) addLine("", GAME ? `${user} turned the music off for ${mins}, so only the game is heard` : `${user} turned the game sound on for ${mins}`, null, null, true);
}
// everything goes quiet (the Do It, Lady! clip), and alerts wait their turn until it's over
const sounds = new Set();
function fadeEl(m, to) { clearInterval(m._fade); const from = m.volume; if (Math.abs(from - to) < 0.01) { m.volume = to; return; } let k = 0; m._fade = setInterval(() => { k++; try { m.volume = clamp01(from + (to - from) * k / 5); } catch (e) {} if (k >= 5) clearInterval(m._fade); }, 100); }
function hush(on) {
  if (hushed === on) return; hushed = on; applyLevels();
  document.querySelectorAll(".pop video, .pop audio").forEach(m => { if (on) { m._vol = m.volume; fadeEl(m, 0); } else if (m._vol != null) fadeEl(m, m._vol); });
  if (on) sounds.forEach(a => fadeEl(a, 0));
  if (on) busyUntil = Infinity; else { busyUntil = Date.now() + GAP; pump(); }
}
// one short sound per alert (config.js alertSounds), a little under the music, never over the clip
function sfx(key) {
  const f = (C.alertSounds || {})[key]; if (!f || hushed || PREVIEW) return;
  const a = new Audio(asset(f)); a.volume = clamp01(VOL.alerts * alertGain(f)); sounds.add(a); a.onended = () => sounds.delete(a);
  a.play().then(() => duck(Math.max(1500, (a.duration || 2) * 1000 + 300))).catch(() => sounds.delete(a));
}

/* ---------- ticker ---------- */
function ticker() {   // the line along the bottom: what's on now, then where to find Lady K. A part with nothing in it is left out.
  const T = Object.assign({ tip: "heyladyk-shop.fourthwall.com/pages/tip", shop: "heyladyk-shop.fourthwall.com", instagram: "instagram.com/ladyk_art" }, C.tickerLinks || {});
  const up = doodles[0], song = nowRadio && nowRadio.type === "decades" && decNow ? decNow : null;
  const bits = [
    "MIC OFF · SAY HI IN CHAT",
    up && !GAME ? `NOW DRAWING: ${up.text}, for ${up.user}` : "",   // only while a doodle request is up, and not in the gaming layout
    `DOODLE REQUESTS: ${DOODLE_HOW} for a ${DOODLE_MIN}-minute sketch${doodles.length ? ` (${doodles.length} in line)` : ""}`,
    nowSt ? `NOW ON TV: ${nowSt.name}${nowEp ? ", " + epName(nowEp) : ""}` : "",
    !DESK && soundMode === "radio" && nowRadio ? `ON THE RADIO: ${nowRadio.name}${song ? ", " + songLine(song) : ""}` : "",
    nowGame ? `ON THE COMPUTER: ${nowGame.title} (${nowGame.sys}, ${nowGame.year})` : "",
    T.tip ? `Leave a tip and your name and message show on stream: ${T.tip}` : "",
    T.shop ? `Stickers and shirts with Lady K's drawings: ${T.shop}. Subs get 10% off` : "",
    T.instagram ? `Finished doodles go on Instagram: ${T.instagram}` : "",
    ...(window.HLKInk && HLKInk.now ? HLKInk.now.lines() : [])   // the ink bottle, and the line Twitch asks for beside a giveaway
  ].filter(Boolean);
  const text = bits.join("   ✦   "), box = $("tickerText");
  if (box.textContent !== text) box.textContent = text;
}

/* ---------- chat window ---------- */
const lines = $("lines");
function addLine(user, text, color, emotes, sys) {
  const li = el("li", sys ? "sys" : "");
  if (user) { const b = el("b", "", user + ": "); b.style.color = color || "#ffd27a"; li.appendChild(b); }
  appendWithEmotes(li, text, emotes);
  lines.appendChild(li); while (lines.children.length > 14) lines.firstChild.remove();
}
function appendWithEmotes(node, text, emotes) {
  if (!emotes) { node.appendChild(document.createTextNode(text)); return; }
  const marks = []; // "id:0-4,6-10/id2:..."
  emotes.split("/").forEach(e => { const [id, spots] = e.split(":"); (spots || "").split(",").forEach(s => { const [a, b] = s.split("-").map(Number); if (!isNaN(a)) marks.push([a, b, id]); }); });
  marks.sort((x, y) => x[0] - y[0]); const chars = [...text]; let i = 0;
  for (const [a, b, id] of marks) {
    if (a > i) node.appendChild(document.createTextNode(chars.slice(i, a).join("")));
    const img = el("img"); img.alt = chars.slice(a, b + 1).join(""); img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/1.0`; node.appendChild(img); i = b + 1;
  }
  if (i < chars.length) node.appendChild(document.createTextNode(chars.slice(i).join("")));
}

/* ---------- reactor ---------- */
let reactor = 0;
function charge(n) {
  if (window.HLKInk && HLKInk.now && HLKInk.now.on) return;   // the ink bottle is up in its place
  reactor += n; const goal = C.reactorGoal || 120;
  $("reactorFill").style.width = Math.min(100, reactor / goal * 100) + "%";
  if (reactor >= goal) { reactor = 0; setTimeout(() => $("reactorFill").style.width = "0%", 4000); FX.meltdown(); }
}

/* ---------- doodle requests: the Doodle Request Power-up (doodleBy "powerup"), or a cheer of doodleBits or more whose message says "doodle" (doodleBy "cheer") ---------- */
// Requests wait in line as sticky notes on the Etch A Sketch's bottom edge, oldest first, and survive a refresh
// (they're kept in this browser). Lady K or a mod: !done when the first one is drawn, !skip sends it to the back,
// !remove 3 takes out request 3. In OBS's Interact window, each note also has ✓ (drawn) and × (remove) on hover.
const DOODLE_BITS = C.doodleBits || 300;
const DOODLE_MIN = C.doodleMinutes || 10;   // each doodle is a quick sketch of this many minutes at most
const DOODLE_PU = C.doodleBy === "powerup";   // one switch: cheers stop adding doodles and every line names the Power-up
const DOODLE_TITLE = C.doodlePowerUp || "Doodle Request";
const DOODLE_HOW = DOODLE_PU ? `the ${DOODLE_TITLE} Power-up (${DOODLE_BITS} bits) with your idea` : `cheer ${DOODLE_BITS} bits with "doodle" and your idea`;
const DOODLE_NOTE = DOODLE_PU ? `Doodle requests are the ${DOODLE_TITLE} Power-up now (${DOODLE_BITS} bits): type your idea in its box` : `Doodle requests are ${DOODLE_BITS} bits for a ${DOODLE_MIN}-minute sketch: cheer ${DOODLE_BITS} with "doodle" and your idea`;
const sameTitle = (a, b) => String(a || "").toLowerCase().replace(/[^a-z0-9]/g, "") === String(b || "").toLowerCase().replace(/[^a-z0-9]/g, "");
// a Doodle Request Power-up from Twitch, by way of the shop-alerts Worker (shop.js). Twitch can send one twice: the Worker drops repeats by redemption,
// and this keeps the last few ids too, so a reload or a second scene can't add the same doodle again
const puSeen = (() => { try { return JSON.parse(localStorage.getItem("hlk-pu-seen") || "[]"); } catch (e) { return []; } })();
function powerUp(a) {
  if (!sameTitle(a.title, DOODLE_TITLE)) return;   // another Power-up: nothing here for it yet
  if (a.id) { if (puSeen.includes(a.id)) return; puSeen.push(a.id); puSeen.splice(0, Math.max(0, puSeen.length - 50)); try { localStorage.setItem("hlk-pu-seen", JSON.stringify(puSeen)); } catch (e) {} }
  doodleAdd(a.name || "someone", a.message, a.free ? 0 : a.bits || DOODLE_BITS);   // a sub's free doodle counts no bits
}
let doodles = (() => { try { return JSON.parse(localStorage.getItem("hlk-doodles") || "[]"); } catch (e) { return []; } })();
const saveDoodles = () => { try { localStorage.setItem("hlk-doodles", JSON.stringify(doodles)); } catch (e) {} };
function doodleText(text) {   // drop the cheermotes (Cheer300, BibleThump100...) and a leading "doodle:"
  return clean(String(text || "").split(/\s+/).filter(w => !/^[a-z]+\d+$/i.test(w)).join(" ").replace(/^doodle\b[\s:,.!-]*/i, "")) || "a surprise";
}
function renderDoodles() {
  const box = $("notes"); box.querySelectorAll(".note.doodle").forEach(n => n.remove()); if (DESK) return;
  const room = window.HLKInk && HLKInk.now && HLKInk.now.on ? 2 : 4;   // two notes when the ink bottle is beside them
  doodles.slice(0, room).forEach((d, i) => {
    const n = el("div", "note doodle" + (i === 0 ? " now" : ""));
    n.appendChild(el("b", "", i === 0 ? "NOW DRAWING" : i === room - 1 && doodles.length > room ? `UP NEXT · +${doodles.length - room} MORE` : "UP NEXT"));
    const t = el("span", "", d.text); if (d.text.length > 60) t.className = "long"; n.appendChild(t);
    n.appendChild(el("small", "", "— " + d.user));
    const ok = el("button", "ok", "✓"), no = el("button", "no", "×"); ok.title = "Drawn"; no.title = "Remove";
    ok.onclick = () => doodleDone(i, "you"); no.onclick = () => doodleRemove(i, "you"); n.append(ok, no);
    n.style.setProperty("--r", ((i * 7 + 3) % 9 - 4) + "deg"); box.appendChild(n);
  });
}
addEventListener("storage", e => { if (e.key !== "hlk-doodles") return; try { doodles = JSON.parse(e.newValue || "[]"); } catch (x) { return; } renderDoodles(); ticker(); });   // the other scene changed the line
function doodleAdd(user, text, bitsN) {
  const d = { user, text: doodleText(text) }; doodles.push(d); saveDoodles(); renderDoodles(); ticker();
  addLine("", `${user} requested a doodle: ${d.text} (#${doodles.length} in line${GAME ? ", saved for the next drawing stream" : ""})`, null, null, true);
  FX.doodle(user, d.text, bitsN);
}
function doodleDone(i, who) { const d = doodles.splice(i, 1)[0]; if (!d) return; if (window.HLKT && !DEMO) HLKT.doodle(d.user, d.text); saveDoodles(); renderDoodles(); ticker(); addLine("", i === 0 ? `Doodle for ${d.user} is done!` : `${who} marked ${d.user}'s doodle done`, null, null, true); }
function doodleRemove(i, who) { const d = doodles.splice(i, 1)[0]; if (!d) return; saveDoodles(); renderDoodles(); ticker(); addLine("", `${who} removed ${d.user}'s doodle request`, null, null, true); }

/* ---------- looping clips on rotation (hydrateClips, crewClips) ---------- */
// Every clip in the list plays once before any repeats, and the place in the order survives a refresh.
// Lady K's own voice on an alert (config.js alertVoices): one clip from the list, a different one each time, levelled like
// the other alert sounds and started a moment after the card's own sound. The card stays up until the clip has finished.
async function voiceFor(kind) {
  const f = nextIn("hlk-voice-" + kind, (C.alertVoices || {})[kind]); let a = null, dur = 0;
  if (f && !hushed && !PREVIEW) {
    a = new Audio(asset(f)); a.preload = "auto"; a.volume = clamp01(VOL.alerts * alertGain(f));
    await new Promise(r => { const t = setTimeout(r, 1500); a.oncanplaythrough = a.onerror = () => { clearTimeout(t); r(); }; a.load(); });
    dur = isFinite(a.duration) ? a.duration * 1000 : 0;
  }
  const delay = 900;
  return {
    ms: base => a ? Math.max(base, Math.ceil((dur + delay + 800) / ALERT)) : base,   // popup times are written for a 9-second alert
    play: () => { if (!a) return; setTimeout(() => { if (hushed) return; sounds.add(a); a.onended = () => sounds.delete(a); a.play().then(() => duck(Math.max(1500, dur + 300))).catch(() => sounds.delete(a)); }, delay); }
  };
}
function nextIn(key, list) {   // the next item from a shuffled list, every one once before any repeats, never the same twice in a row
  list = (list || []).filter(Boolean); if (!list.length) return null;
  let r = load(key, null);
  if (!r || !Array.isArray(r.order) || r.order.length !== list.length || r.i >= list.length) {
    const last = r && Array.isArray(r.order) && r.order.length ? r.order[Math.min(r.i, r.order.length) - 1] : -1, order = list.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    r = { order, i: 0 };
  }
  store(key, { order: r.order, i: r.i + 1 }); return list[r.order[r.i]];
}
function nextClip(key, clips) {
  if (!clips || !clips.length) return null;
  let r = load(key, null);
  if (!r || !Array.isArray(r.order) || r.order.length !== clips.length || r.i >= clips.length) {
    const last = r && r.order ? r.order[r.order.length - 1] : -1, order = clips.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = rand(i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    r = { order, i: 0 };
  }
  const v = el("video", "hydclip"); v.src = asset(clips[r.order[r.i]]); v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.play().catch(() => {});
  store(key, { order: r.order, i: r.i + 1 }); return v;
}

/* ---------- the effects (commands, redeems, alerts) ---------- */
// Doodle Dudes (dudes/) is its own page in OBS and shares this page's storage. It's asked whether this viewer's one is on screen, and
// answers with how long until he lets go (ms). No answer in time means he isn't.
const FARTDUDES = C.fartDudes === true || /[?&]dudes=1\b/.test(location.search);
function dudeFart(user) {
  const id = Date.now() + "-" + rand(1e6), read = () => { try { const r = JSON.parse(localStorage.getItem("hlk-fart-ans")); return r && r.id === id ? Math.max(0, Math.min(3000, +r.wait || 0)) : null; } catch (e) { return null; } };
  store("hlk-fart-cue", { id, user, at: Date.now() });
  return new Promise(res => { const t0 = Date.now(), t = setInterval(() => { const r = read(); if (r != null || Date.now() - t0 > 500) { clearInterval(t); res(r); } }, 20); });
}
const FX = {
  async transmission(user, text) {
    const msg = `INCOMING TRANSMISSION FROM ${user.toUpperCase()}:\n`; const body = clean(text) || "...beep...";
    banner.textContent = ""; const tp = pic("transmission"); if (tp) banner.appendChild(tp); const b = el("b", "", msg); banner.appendChild(b); banner.classList.add("on");
    busy(body.length * 80 + hold(9000) + INOUT);
    for (const ch of body) { banner.append(ch); await wait(80); }
    await wait(hold(9000)); banner.classList.remove("on");
  },
  channel(user, text) {
    if (!DESK && soundMode === "radio" && !(clean(text) && findStation(text))) return nextRadio(user, text);   // the radio is on: next radio station
    popup({ title: "CHANNEL.EXE", w: 420, y: 160, ms: 6000, html: withPic("channel", [line("h3", "Click!"), line("div", `${user} changed the channel`, "big")]) });
    if (DESK) { toDesk(user, clean(text) ? "!tv " + clean(text) : "!nextchannel"); return addLine("", `${user} changed the channel`, null, null, true); }
    const want = clean(text) && findStation(text) ? text : ""; changeStation(user, want); },
  rewind(user) {   // replays the last 20 seconds of the show, then catches back up with the station
    sfx("rewind"); scr.classList.add("rew"); osdMode.textContent = "◀◀ REW"; replayUntil = Date.now() + 26000;
    setTimeout(() => { try { tape.currentTime = Math.max(0, tape.currentTime - 20); } catch (e) {} scr.classList.remove("rew"); osdMode.textContent = "PLAY ▶"; }, 1800);
    if (user) addLine("", `${user} rewound the tape`, null, null, true);
  },
  async fly(name, user, dir = "lr", w = 300) {
    const f = el("div", "flyer"); const c = cutout(name, w); f.appendChild(c); if (user) f.appendChild(el("div", "tag", user)); fx.appendChild(f);
    const y = 120 + rand(600), up = dir === "up";
    const from = up ? `translate(${200 + rand(1300)}px, 1150px) rotate(-8deg)` : `translate(-${w + 60}px, ${y}px) rotate(${rand(10) - 5}deg)`;
    const to = up ? `translate(${400 + rand(1100)}px, -700px) rotate(6deg)` : `translate(2000px, ${y - 200 + rand(400)}px) rotate(${rand(10) - 5}deg)`;
    const dur = Math.round((up ? 4200 : 6500) * FLY); busy(dur);
    f.animate([{ transform: from }, { transform: to }], { duration: dur, easing: up ? "ease-in" : "ease-in-out" }).onfinish = () => f.remove();
  },
  ufo(user) {   // the family saucer flies in large, then bobs gently away into the distance, shrinking until it's gone
    const f = el("div", "flyer saucer"), img = el("img"); img.alt = ""; img.src = asset(C.saucerArt || "art/saucer.webp?v=2"); f.appendChild(img);
    if (user) f.appendChild(el("div", "tag", user)); fx.appendChild(f);
    const dur = Math.round(6500 * FLY), W0 = 520, sy = 460 + rand(180), vx = 1300 + rand(350), vy = 150 + rand(200), sx = -W0 / 2 - 80;
    const frames = []; for (let i = 0; i <= 80; i++) {
      const t = i / 80, p = 1 - Math.pow(1 - t, 2.2), sc = 1 - 0.96 * Math.pow(t, 1.3);   // quick to arrive, slow to fade into the distance
      const x = sx + (vx - sx) * p, y = sy + (vy - sy) * p + Math.sin(t * Math.PI * 2 * (dur / 2600)) * 22 * sc;   // one slow bob every 2.6 s
      frames.push({ offset: t, opacity: t > .9 ? (1 - t) * 10 : 1, transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)}) rotate(${(Math.sin(t * Math.PI * 2 * (dur / 2600) + 1) * 3).toFixed(2)}deg)` });
    }
    busy(dur);
    const k = (C.alertSounds || {}).ufo; let a = null;
    if (k && !hushed && !PREVIEW) { a = new Audio(asset(k)); a.loop = true; a.volume = clamp01(VOL.alerts * alertGain(k)); sounds.add(a); a.play().then(() => duck(dur)).catch(() => {}); }
    const t0 = performance.now(), fade = () => { if (!a) return; const t = (performance.now() - t0) / dur; if (t >= 1 || hushed) { a.pause(); sounds.delete(a); return; }
      a.volume = clamp01(VOL.alerts * alertGain(k) * (1 - 0.96 * Math.pow(t, 1.3)) * (t > .9 ? (1 - t) * 10 : 1)); requestAnimationFrame(fade); }; fade();
    f.animate(frames, { duration: dur, easing: "linear", fill: "forwards" }).onfinish = () => f.remove();
  },
  rocket(user, text) { FX.fly("rocket", clean(text) || user, "up", 200); },
  async static(user) {
    const cv = el("canvas", "static"); cv.width = 192; cv.height = 108; const g = cv.getContext("2d"), im = g.createImageData(192, 108); fx.appendChild(cv);
    const card = el("div", "standby"); const sp = pic("standby"); if (sp) card.appendChild(sp); card.append("PLEASE STAND BY"); card.appendChild(el("small", "", `${user} touched the antenna`)); fx.appendChild(card);
    const end = Date.now() + hold(3500); while (Date.now() < end) { const d = im.data; for (let i = 0; i < d.length; i += 4) { const v = rand(255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 235; } g.putImageData(im, 0, 0); await wait(60); }
    cv.remove(); card.remove();
  },
  hydrate(user) {   // one of the hydrateClips on rotation
    const media = nextClip("hlk-hydrate", C.hydrateClips);
    popup({ title: "REMINDER.TXT", w: media ? 476 : 420, y: 120, x: P.x + P.w - (media ? 516 : 460), html: (media ? [media] : withPic("hydrate", [])).concat([line("h3", "Drink some water, Lady K!"), line("div", `asks ${user}`)]) });
  },
  // Check In: a time card for a viewer who uses Lady K's Check In reward. Her Streamer.bot counts check-ins; when
  // config.js checkIn.countVariable names that count, the card shows it, otherwise it shows no number.
  checkin(user, n) {
    const t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    popup({ title: "TIME-CARD.TXT", w: 470, y: 150, x: P.x + P.w - 510, ms: 9000, html: withPic("checkin", [line("h3", `${user} checked in`),
      line("div", n ? `Check-in number ${n}. Punched in at ${t}.` : `Punched in at ${t}. Good to see you.`, "big")]) });
  },
  // Shop alerts (shop.js): a tip or an order from Lady K's Fourthwall shop. Only the name the person chose, their message,
  // the tip amount or what they bought ever reach this page. No name given: "Someone".
  async tip(a) {
    const v = await voiceFor("tip");
    const who = a.name || "Someone", amt = a.amount ? shopMoney(a.amount, a.currency) : "";
    const html = withPic("tip", [line("h3", "New tip"), line("div", amt ? `${who} tipped ${amt}` : `${who} sent a tip`, "big")]);
    if (a.message) html.push(line("div", `\u201c${a.message}\u201d`, "say"));
    if (a.test) html.push(line("div", "Test from Fourthwall", "small"));
    popup({ title: "TIP-JAR.TXT", w: 470, y: 150, x: P.x + P.w - 510, ms: v.ms(9000), cls: "shop", html }); v.play();
  },
  async order(a) {
    const v = await voiceFor("order");
    const who = a.name || "Someone", what = (a.qty > 1 ? `${a.qty} x ` : "") + (a.product || "something from the shop");
    const more = a.more ? ` and ${a.more} more ${a.more === 1 ? "thing" : "things"}` : "";
    const t = [line("h3", "New order"), line("div", `${who} bought ${what}${more}`, "big")];
    if (a.message) t.push(line("div", `\u201c${a.message}\u201d`, "say"));
    if (a.test) t.push(line("div", "Test from Fourthwall", "small"));
    let html = withPic("order", t);
    if (a.picture) {   // the product's own picture from the shop; the magazine picture if it won't load
      const f = el("figure", "apic"), img = el("img"); img.alt = a.product || ""; img.referrerPolicy = "no-referrer"; img.src = a.picture;
      img.onerror = () => { const m = pic("order"); if (m) f.replaceWith(m); else f.remove(); };
      f.append(img, el("figcaption", "", "From the Lady K shop")); html = [f, ...t];
    }
    popup({ title: "ORDER.TXT", w: 470, y: 150, x: P.x + P.w - 510, ms: v.ms(9000), cls: "shop", html }); v.play();
  },
  doitlady(user) {
    if (DESK) { toDesk(user, "!doitlady"); busy(4000); return; }   // the desk page plays the clip from Lady K's PC and hushes everything
    hush(true);   // everything fades out over about half a second; alerts wait until it's over
    let p = null, over = false;
    const done = () => { if (over) return; over = true; if (p) close(p); hush(false); };
    const card = () => { p = popup({ title: "DO-IT-LADY.EXE", w: 560, y: 160, ms: 0, html: [line("div", "DO IT, LADY!", "big")] }); setTimeout(done, 4500); };
    const play = () => {   // the clip itself, from clips/ on this site (0:20 to the end, levelled like everything else)
      const v = el("video"); v.src = asset(C.doItLadyClip || "clips/do-it-lady.mp4"); v.playsInline = true; v.volume = clamp01(plainGain(C.doItLadyLufs ?? -14.5));
      setTimeout(() => {
        p = popup({ title: "DO-IT-LADY.MP4", w: 660, x: P.x + P.w / 2 - 330, y: P.y + 60, node: v, ms: 0 });
        v.onended = done; v.onerror = () => { if (!over) { close(p); p = null; card(); } };
        v.play().catch(() => { if (!over) { close(p); p = null; card(); } });
      }, 550);
      setTimeout(done, 120000);
    };
    // inside Lady K's stream file, that file plays its own copy; if it can't, this page plays the one online
    if (WRAP) { clipWait = { card: play, t: setTimeout(() => { const w = clipWait; clipWait = null; if (w) play(); }, 4000) }; toDesk(user, "!doitlady"); return; }
    play();
  },
  meme(user, text) {
    const list = C.memes || []; if (!list.length) return FX.doitlady(user);
    const m = list.find(m => clean(text).toLowerCase().includes(m.name.toLowerCase())) || pick(list);
    const v = el("video"); v.src = m.file; v.autoplay = true; v.playsInline = true; v.volume = clamp01(plainGain(m.lufs));
    const p = popup({ title: (m.name || "MEME").toUpperCase() + ".EXE", w: 560, y: 160, node: v, ms: 0 }); v.onended = () => close(p); v.onerror = () => close(p); setTimeout(() => close(p), 20000);
  },
  classified(user) {
    const a = pick(C.classifieds || []); if (!a) return FX.page(user, "", "classified");
    const fig = el("figure", "adcard pop clip"); fig.style.margin = 0; const img = el("img"); img.src = asset(a.file); img.alt = a.title; img.onerror = () => fig.remove();
    fig.append(el("div", "tape"), img, el("figcaption", "", `${C.classifiedsFrom || "From an old magazine"} · for ${user}`));
    fig.style.cssText += `;left:${P.x + P.w / 2 - 260 + rand(120)}px;top:${120 + rand(80)}px;transform:rotate(${rand(9) - 4}deg)`;
    popups.appendChild(fig); setTimeout(() => close(fig), hold("read")); busy(hold("read") + INOUT);
  },
  printad(user) { const a = pick(C.printAds || []); if (!a) return; return showPage(a.file, `${a.title}${a.year ? ", " + a.year : ""} · asked for by ${user}`, "read", null, "ad"); },
  async page(user, text, list) {   // a page kept on this site (config.js pages); its sound plays once the picture has loaded
    const pool = []; (C.pages || []).filter(p => !list || p.kind === list).forEach(p => (p.files || (p.file ? [p.file] : [])).forEach(f => pool.push([f, p])));
    if (!pool.length) return;
    if (PREVIEW) { const s = (window.HLK_STILLS || {})[pool[0][1].kind]; if (s) showPage(s, `${pool[0][1].from} · for ${user}`, "read"); return; }
    for (let tries = 0; tries < 4 && pool.length; tries++) {
      const [f, pg] = pool.splice(rand(pool.length), 1)[0];
      if (await showPage(f, `${pg.from} · for ${user}`, "read", pg.crop, list === "recipe" ? "recipe" : "page")) return;
    }
  },
  commercial(user) {   // an old TV ad with its own sound; the TV or radio pauses and goes quiet, then comes back
    const S = C.screens || {};
    const list = (S.commercials && S.commercials.length ? S.commercials.filter(a => S.commercials90s !== false || !a.nineties) : (C.ads || []).filter(ok));
    const a = pick(list); if (!a) return;
    if (PREVIEW) { addLine("", "(commercial plays here in OBS)", null, null, true); return; }
    hush(true);   // the radio, the TV and alert sounds fade out; alerts wait until the ad is over
    const wasTV = !tape.paused, wasRadio = radioAudio.src && !radioAudio.paused;
    setTimeout(() => { if (!over) { if (wasTV) tape.pause(); if (wasRadio) radioAudio.pause(); } }, 600);
    let p = null, over = false;
    const done = () => { if (over) return; over = true; clearTimeout(cap); if (p) close(p);
      if (wasTV) tape.play().catch(() => {}); if (wasRadio) radioAudio.play().catch(() => {}); hush(false); };
    const cap = setTimeout(done, ((a.secs || 60) + 15) * 1000);   // never longer than the ad, whatever happens
    const v = el("video"); v.playsInline = true; v.preload = "auto";
    // levelled like everything else (about -14.5 LUFS); in the gaming layout it plays at the music's level, under the game's sound
    v.volume = clamp01(plainGain(a.lufs) * VOL.tv * (GAME ? (C.commercialSoundInGame ?? GL) : 1));
    v.src = a.src; v.onended = done; v.onerror = done;
    setTimeout(() => {
      if (over) return;
      const n = el("div"); n.append(v, line("div", `${a.title}, ${a.year} · for ${user}`));
      p = popup({ title: "COMMERCIAL BREAK", w: 640, x: P.x + P.w / 2 - 320, y: P.y + 50, node: n, ms: 0 });
      v.play().catch(() => { v.muted = true; v.play().catch(done); });
    }, 650);
  },
  meltdown() {
    document.querySelectorAll("#collage .cut").forEach(c => { c.classList.remove("wobble"); void c.offsetWidth; c.classList.add("wobble"); });
    popup({ title: "REACTOR.SYS", w: 520, y: 160, html: withPic("reactor", [line("h3", "Chat reactor critical!"), line("div", "You lot typed enough to launch the fleet.", "big")]), ms: 7000 });
    const colors = ["#e2382c", "#ffcf3a", "#9fd8c8", "#f2a7b5", "#2a8bd1", "#fff"];
    for (let i = 0; i < 90; i++) { const c = el("div", "confetti"); c.style.background = pick(colors); fx.appendChild(c);
      const x = rand(1920); c.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + rand(300) - 150}px,1100px) rotate(${rand(900)}deg)` }], { duration: (3000 + rand(2500)) * FLY, delay: rand(1200) * FLY }).onfinish = () => c.remove(); }
  },
  raid(user, n) {
    popup({ title: "INCOMING FLEET", w: 560, y: 160, html: withPic("raid", [line("h3", `${user} is landing`), line("div", `with ${n} passengers. Welcome, travellers!`, "big")]), ms: 10000 });
    FX.fly("ship", user, "lr", 240);
  },
  sub(user, what, gifted) {   // subs and resubs get one of the crewClips; a gifted sub keeps the Santa picture
    const v = gifted ? null : nextClip("hlk-crew", C.crewClips);
    popup({ title: "NEW CREW MEMBER", w: 500, y: 160, html: v ? [v, line("h3", user), line("div", what, "big")] : withPic(gifted ? "gift" : "sub", [line("h3", user), line("div", what, "big")]), ms: 9000 });
  },
  async fart(user) {
    // the face picture and who did it, with one of config.js fartSounds (a different one each time); with none listed, no sound
    const snd = nextIn("hlk-fart", C.fartSounds); let a = null, dur = 0;
    if (snd && !PREVIEW) {   // heard even while Do It, Lady! or a commercial has everything else quiet
      a = new Audio(asset(snd)); a.preload = "auto"; a.volume = clamp01(VOL.alerts * alertGain(snd));
      await new Promise(r => { const t = setTimeout(r, 1500); a.oncanplaythrough = a.onerror = () => { clearTimeout(t); r(); }; a.load(); });   // ready, so it starts with the picture
      dur = isFinite(a.duration) ? a.duration * 1000 : 0;
    }
    if (FARTDUDES) {   // their own Doodle Dude does it: no face. The sound lands on his puff; with nobody on screen it plays now, with the name
      const puff = PREVIEW ? null : await dudeFart(user); let tag = null;
      if (puff == null) { tag = el("div", "tag", `${user} did it`); tag.style.cssText = `position:absolute;left:${P.x + 40}px;top:${P.y + P.h - 70}px;background:#111;color:#fff;font:28px/1 VT323,monospace;padding:4px 10px`; fartLayer.appendChild(tag); } else await wait(puff);
      if (a) a.play().then(() => duck(Math.max(1500, dur + 300))).catch(() => {});
      const ms = Math.max(tag ? hold(5200) : 2600, dur + 600); await wait(ms); if (tag) tag.remove(); return;
    }
    const c = pic("fart") || cutout("shocked", 230); c.classList.add("fartpic");
    // over a commercial, clip or card it goes smaller, low on the left, so most of what's playing stays in view
    const over = !!popups.children.length, high = !!fartLayer.querySelector(".fartpic.low");   // a second one at once goes higher up
    const x = over ? P.x - 60 : P.x + 80 + rand(P.w - 420), y = over ? (high ? P.y - 60 : P.y + P.h - 330) : P.y + 120 + rand(P.h - 420); if (over && !high) c.classList.add("low");
    c.style.cssText += `;position:absolute;left:${x}px;top:${y}px;transform:rotate(${rand(14) - 7}deg)` + (over ? ";width:225px" : ""); fartLayer.appendChild(c);
    c.animate([{ transform: "scale(.2) rotate(-20deg)" }, { transform: "scale(1.08) rotate(4deg)" }, { transform: "scale(1) rotate(-3deg)" }], { duration: INOUT, easing: "ease-out" });
    const tag = el("div", "tag", `${user} did it`); tag.style.cssText = `position:absolute;left:${x}px;top:${y + (over ? 230 : 300)}px;background:#111;color:#fff;font:28px/1 VT323,monospace;padding:4px 10px`; fartLayer.appendChild(tag);
    if (a) a.play().then(() => duck(Math.max(1500, dur + 300))).catch(() => {});
    const ms = Math.max(hold(5200), dur + 600);   // the card stays up at least as long as the sound
    await wait(ms); [c, tag].forEach(n => n.remove());
  },
  doodle(user, text, n) {   // the painting whale (doodleClip in config.js), looping
    if (n !== 0) charge(Math.ceil((n || DOODLE_BITS) / 10));
    const t = [line("h3", "Doodle request!"), line("div", text, "big"), line("div", `from ${user} · a ${DOODLE_MIN}-minute sketch, coming up. Thank you!`)];
    let v = null; if (C.doodleClip) { v = el("video", "hydclip"); v.src = asset(C.doodleClip); v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.play().catch(() => {}); }
    popup({ title: "DOODLE.REQ", w: v ? 500 : 480, y: 150, ms: 8000, html: v ? [v].concat(t) : withPic("sticky", t) });
  },
  bits(user, n) { charge(Math.ceil(n / 10)); popup({ title: "BITS.DAT", w: 440, y: 180, ms: 6000, html: withPic("bits", [line("h3", `${n} bits`), line("div", `from ${user}. Thank you!`, "big")]) }); },
  horoscope(user, text) {
    const H = C.horoscope || {}; const signs = H.signs || []; if (!signs.length) return;
    const t = clean(text).toLowerCase();
    const s = signs.find(s => t.includes(s.sign.toLowerCase()) || (s.months || []).some(m => t.includes(m))) || pick(signs);
    const card = el("div", "horo pop");
    const hp = pic("horoscope"); if (hp) card.appendChild(hp); card.append(line("h4", "YOUR STARS"), line("h3", s.sign), line("div", s.dates, "dates"));
    s.lines.forEach(x => card.appendChild(line("p", x)));
    card.append(line("div", `for ${user}`, "for"), line("div", H.from || "", "src"));
    card.style.left = P.x + P.w / 2 - 220 + rand(80) + "px"; card.style.top = 80 + rand(60) + "px"; card.style.transform = `rotate(${rand(7) - 3}deg)`;
    popups.appendChild(card); setTimeout(() => close(card), hold("read")); busy(hold("read") + INOUT);
  }
};
// alerts and redeems wait their turn: each one starts after the one before has finished, plus a short gap
// each one's sound starts with its picture (config.js alertSounds); the fart, memes, commercials and Do It, Lady! bring their own
const SFX = { transmission: "transmission", channel: "channel", rocket: "rocket", static: "static", hydrate: "hydrate",
  classified: "classified", horoscope: "horoscope", meltdown: "reactor", raid: "raid", sub: "sub", bits: "bits", doodle: "sticky", checkin: "checkin", tip: "tip", order: "order" };
["transmission", "channel", "rocket", "ufo", "static", "hydrate", "doitlady", "meme", "printad", "page", "classified", "horoscope", "commercial",
 "meltdown", "raid", "sub", "bits", "doodle", "checkin", "tip", "order"].forEach(k => { const f = FX[k]; if (f) FX[k] = (...a) => { jobs.push(() => { const sk = typeof SFX[k] === "function" ? SFX[k](a) : SFX[k]; if (sk) sfx(sk); return f(...a); }); pump(); }; });
// FART doesn't wait its turn: it goes at once, over whatever is playing (a commercial, Do It, Lady!, a card), and the line behind it
// keeps its order and timing. Two can go at once; more wait for one of those to finish, in the order they came.
const fartLayer = el("div"); fartLayer.id = "fartfx"; fartLayer.style.cssText = "position:absolute;inset:0;pointer-events:none;z-index:5"; popups.after(fartLayer);
{ const go = FX.fart, waiting = []; let on = 0;
  const next = () => { while (on < 2 && waiting.length) { const a = waiting.shift(); on++; Promise.resolve().then(() => go(...a)).catch(() => {}).then(() => { on--; next(); }); } };
  FX.fart = (...a) => { waiting.push(a); next(); }; }
function showPage(url, caption, ms, crop, sound) {   // shows the page once its picture has loaded; false if it didn't
  if (!url) return Promise.resolve(false);
  return new Promise(res => {
    const img = el("img"); img.alt = caption; let fin = false;
    const fail = () => { if (fin) return; fin = true; res(false); };
    const t = setTimeout(fail, 8000);
    img.onerror = () => { clearTimeout(t); fail(); };
    img.onload = () => { clearTimeout(t); if (fin) return; fin = true;
      const fig = el("figure", "adcard pop"); fig.style.margin = 0; fig.append(img, el("figcaption", "", caption));
      fig.style.left = P.x + P.w / 2 - 280 + rand(80) + "px"; fig.style.top = 60 + rand(40) + "px"; fig.style.transform = `rotate(${rand(7) - 3}deg)`;
      if (inJob || openJobs) fig.dataset.q = 1;
      if (sound) sfx(sound);
      popups.appendChild(fig); setTimeout(() => close(fig), hold(ms)); busy(hold(ms) + INOUT); res(true); };
    img.src = asset(url);
  });
}
// the redeems a reward can be bound to, and what each one is called in chat
const REDEEMS = {
  transmission: FX.transmission, channel: FX.channel, rocket: FX.rocket, hydrate: FX.hydrate,
  static: FX.static, doitlady: FX.doitlady, meme: FX.meme, ad: FX.printad, commercial: FX.commercial, magazine: (u, t) => FX.page(u, t, "magazine"),
  classified: FX.classified, recipe: (u, t) => FX.page(u, t, "recipe"), horoscope: FX.horoscope,
  checkin: u => checkIn(u), surf: FX.channel, ufo: FX.ufo, fart: u => { lastFart(u); return FX.fart(u); }, vote: () => { if (!DESK) startPoll(); },
  // "TV or Radio": one press swaps to the other; typing tv or radio picks one, and a radio station's name tunes to it
  sound: (u, t) => {
    const r = radioNamed(t); if (r) { nowRadio = r; setSound("radio", u); return addLine("", `${u} tuned the radio to ${r.name}`, null, null, true); }
    setSound(/radio|music/i.test(t || "") ? "radio" : /tv|vcr/i.test(t || "") ? "tv" : "", u); },
  rewind: u => { if (!DESK) FX.rewind(u); },   // (Swap the Game is gone: the games change by themselves)
  gamesound: u => gameSound(u, true)   // "Game Sound": the old game on the computer is heard for a few minutes
};
function radioNamed(t) {   // a radio station from what someone typed, or null
  const a = clean(t || "").toLowerCase().trim(); if (!a || /^(radio|music|tv|vcr)$/.test(a)) return null; const q = a.replace(/^lofi girl\s*/, "");
  return radios.find(r => r.name.toLowerCase().startsWith(a)) || (q && radios.find(r => r.name.toLowerCase().includes(q))) || null;
}

/* ---------- polls ---------- */
let poll = null;
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function startPoll() {
  if (poll || stations.length < 2) return; sfx("poll");
  const pool = stations.filter(st => st !== nowSt), opts = []; while (opts.length < Math.min(3, pool.length)) { const t = pick(pool); if (!opts.includes(t)) opts.push(t); }
  const votes = new Map(); const list = el("ol"); opts.forEach(t => list.appendChild(el("li", "", `${t.name} (${t.group})`)));
  const tally = el("div", "big", "Type 1, 2 or 3 in chat");
  const p = popup({ title: "VOTE.EXE", w: 560, x: 1200, y: 40, html: [line("h3", "Which station next?"), list, tally], ms: 0 });
  poll = { opts, votes, tally };
  setTimeout(() => {
    const counts = opts.map((_, i) => [...votes.values()].filter(v => v === i).length);
    const win = counts.indexOf(Math.max(...counts)); tally.textContent = counts.some(Boolean) ? `Winner: ${opts[win].name}` : "No votes, so the TV stays put";
    if (counts.some(Boolean)) tuneTV(opts[win]);   // nobody voted: nothing changes by itself
    poll = null; setTimeout(() => close(p), 4000);
  }, (C.pollSeconds || 60) * 1000);
}

if (C.pollEveryMinutes && !DESK) setInterval(startPoll, C.pollEveryMinutes * 60000);

/* ---------- chat commands ---------- */
const last = {}, lastUser = {};
function cool(key, user, boss) {
  if (boss) return true; const now = Date.now(), cd = (C.cooldowns || {})[key] || 10;
  if (last[key] && now - last[key] < cd * 1000) return false;
  if (lastUser[user] && now - lastUser[user] < ((C.cooldowns || {}).everyone || 4) * 1000) return false;
  last[key] = now; lastUser[user] = now; return true;
}
let pendingBind = null;
const binds = (() => { try { return JSON.parse(localStorage.getItem("hlk-binds") || "{}"); } catch (e) { return {}; } })();
function handle(m) {
  const { user, text, boss } = m; const t = text.trim();
  // poll votes
  if (poll && /^[1-3]$/.test(t)) { const i = +t - 1; if (i < poll.opts.length) { poll.votes.set(user, i); const n = poll.votes.size; poll.tally.textContent = `${n} vote${n === 1 ? "" : "s"} in`; } return; }
  const cmd = t.match(/^!(\w+)\s*(.*)$/); if (!cmd) return;
  const [, c, arg] = [cmd[0], cmd[1].toLowerCase(), cmd[2]];
  if (c === "commands" || c === "help") return showHelp();
  if (c === "doodles" || c === "doodle") return addLine("", doodles.length ? `Doodle line: ${doodles.map((d, i) => `${i + 1}. ${d.text.slice(0, 30)} (${d.user})`).join(" · ").slice(0, 300)}` : `No doodle requests yet. ${DOODLE_PU ? `Use the ${DOODLE_TITLE} Power-up` : `Cheer ${DOODLE_BITS} bits`} with your idea`, null, null, true);
  if (boss && c === "done") return doodleDone(0, user);
  if (boss && c === "followcheck") return followCheck();
  if (boss && c === "skip") { const d = doodles.shift(); if (d) { doodles.push(d); saveDoodles(); renderDoodles(); addLine("", `${d.user}'s doodle moved to the back of the line`, null, null, true); } return; }
  if (boss && c === "remove") { const i = (parseInt(arg, 10) || 1) - 1; return doodleRemove(i, user); }
  // Channel points run the show: viewers keep the commands that only list things; the rest are for you and your mods.
  // config.js "viewerCommands: true" gives viewers every command again.
  if (!boss && !C.viewerCommands && !/^(stations|channels|whatson|nowplaying|song|lurk|doodles?)$/.test(c) && !((c === "tv" || c === "radio" || c === "channel") && /^list$/i.test(arg.trim()))) {
    if (/^(tv|vcr|radio|sound|channel|tape|rewind|ufo|rocket|static|poll|vote)$/.test(c) && cool("pointsHint", "", false))
      addLine("", "Channel points do that now. !commands shows the rewards", null, null, true);
    return;
  }
  if (DESK && /^(sound|tv|vcr|tape|rewind|radio|whatson|nowplaying)$/.test(c)) return;
  // !tv turns the TV on (and the radio off); !radio turns the radio on (and the TV off). !sound still works, quietly.
  if (c === "sound") { if (!cool("sound", user, boss)) return; const a = arg.toLowerCase(); return setSound(/radio|music|off/.test(a) ? "radio" : /tv|vcr|on/.test(a) ? "tv" : "", user); }
  // !tv turns the TV sound on; !tv spooky (a group) or !tv rocket club (a station) also flips to it
  if (c === "tv" || c === "vcr") { if (arg && /^list$/i.test(arg.trim())) return showStations(); if (arg && cool("tape", user, boss) && !changeStation(user, arg)) return; if (!cool("sound", user, boss)) return; return setSound("tv", user); }
  if (c === "stations" || c === "channels") return showStations();
  if ((c === "channel" || c === "tape") && cool("tape", user, boss)) { if (/^list$/i.test(arg.trim())) return showStations(); return changeStation(user, arg); }
  if (c === "rewind" && cool("tape", user, boss)) return FX.rewind(user);
  if (c === "game" && boss && games.length) return swapGame(user, arg);
  // !quiet (you and your mods): TV and radio off, for a game with its own music; !radio or !tv brings one back
  if (boss && (c === "quiet" || c === "mute")) return setSound("off", user);
  if (boss && c === "gamesound") return gameSound(user, !/^off$/i.test(arg.trim()));
  if (c === "radio") { if (arg === "list") return showRadio(); if (!cool("radio", user, boss)) return; const r = radioNamed(arg); if (r) nowRadio = r; setSound("radio", user); if (r) addLine("", `${user} tuned the radio to ${r.name}`, null, null, true); return; }
  if (c === "song") return songCard();
  if (boss && c === "nextsong") { if (nowRadio && nowRadio.type === "decades" && soundMode === "radio") { addLine("", `${user} skipped to the next song`, null, null, true); decNext(nowRadio, false); } return; }
  if (c === "whatson" || c === "nowplaying") return popup({ title: "WHATSON.TXT", w: 560, x: 1200, y: 40, ms: 9000, html: [line("div", `TV: ${nowSt ? nowSt.name + (nowEp ? ", " + epName(nowEp) : "") : "-"}`, "big"), line("div", `Computer: ${nowGame ? nowGame.title : "-"}`, "big"), line("div", soundMode === "tv" ? "Sound: the TV" : soundMode === "game" ? "Sound: the game" : `Radio: ${nowRadio ? nowRadio.name : ""}${nowRadio && nowRadio.type === "decades" && decNow ? " · " + songLine(decNow) : ""}`, "big")] });
  if (c === "ufo" && cool("ufo", user, boss)) return FX.ufo(user);
  if (c === "rocket" && cool("rocket", user, boss)) return FX.rocket(user, "");
  if (c === "static" && cool("static", user, boss)) return FX.static(user);
  if (c === "lurk") return addLine("", `${user} is lurking in the radar room`, null, null, true);
  // you and your mods only
  if (boss && c === "bind") { const name = arg.toLowerCase().trim(); if (REDEEMS[name]) { pendingBind = name; addLine("", `Redeem any text reward now to link it to "${name}"`, null, null, true); } else addLine("", `Effects: ${Object.keys(REDEEMS).join(", ")}`, null, null, true); return; }
  if (boss && c === "unbind") { for (const k in binds) delete binds[k]; try { localStorage.setItem("hlk-binds", "{}"); } catch (e) {} return addLine("", "All redeem links cleared", null, null, true); }
  if ((c === "poll" || c === "vote") && !DESK && (boss || cool("vote", user, boss))) return startPoll();
  // !vol tv 80 · !vol radio 60 · !vol alerts 40 (you and your mods): nudges a level and remembers it
  if (boss && (c === "vol" || c === "volume")) { const v = arg.toLowerCase().match(/^(tv|radio|alerts?|game)\s+(\d{1,3})$/); if (v) { VOL[v[1].startsWith("alert") ? "alerts" : v[1]] = Math.min(100, +v[2]) / 100; try { localStorage.setItem("hlk-volumes", JSON.stringify({ tv: VOL.tv, radio: VOL.radio, alerts: VOL.alerts, game: VOL.game })); } catch (e) {} applyLevels(); } return addLine("", `Volumes: TV ${Math.round(VOL.tv * 100)} · radio ${Math.round(VOL.radio * 100)} · game ${Math.round(VOL.game * 100)} · alerts ${Math.round(VOL.alerts * 100)}`, null, null, true); }
  if (boss && c === "fx" && REDEEMS[arg.split(" ")[0]]) return REDEEMS[arg.split(" ")[0]](user, arg.split(" ").slice(1).join(" "));
}
function showHelp() {
  if (!C.viewerCommands) {   // channel points run the show
    const ol = el("ol"); [
      "Change the Channel: the next TV station, or the next radio station while the radio is on",
      "TV or Radio: swaps the sound (type a radio station to tune it)",
      DESK ? "" : GAME ? "Game Sound: the music goes off for a few minutes, so only the game is heard" : "Game Sound: hear the old game on the computer for a few minutes",
      DESK ? "" : "Rewind the Tape",
      "Flying Saucer · Launch a Rocket · Please Stand By", DESK ? "" : "Vote on the Next Station, then type 1, 2 or 3",
      `Request a doodle: ${DOODLE_HOW} (a sketch of ${DOODLE_MIN} minutes at most)`,
      "Incoming Transmission · Hydrate Lady K · and more", DESK ? "!stations · !lurk" : "!stations · !whatson · !lurk"
    ].filter(Boolean).forEach(s => ol.appendChild(el("li", "", s)));
    return popup({ title: "COMMANDS.TXT", w: 560, x: 1200, y: 40, ms: 14000, html: [line("h3", "Channel points run the show"), ol] });
  }
  const ol = el("ol"); (DESK ? ["!tv turns the TV on · !radio turns the radio on", "!tv space · !tv spooky · !stations", "!game"] : ["!tv turns the TV on · !radio turns the radio on", "!tv space · !tv spooky · !tv cozy · !tv computing", "!stations · !radio list · !rewind", "!game"]).concat([ "!ufo · !rocket · !static", (DESK ? "!lurk" : "!whatson · !lurk"), "Channel points do even more"]).forEach(s => ol.appendChild(el("li", "", s)));
  popup({ title: "COMMANDS.TXT", w: 560, x: 1200, y: 40, ms: 12000, html: [line("h3", "Things you can do"), ol] });
}
function showStations() {   // the stations, by group
  const box = el("div", "stations"); [...new Set(stations.map(st => st.group))].forEach(g => {
    box.appendChild(el("h4", "", g)); stations.filter(st => st.group === g).forEach(st => box.appendChild(el("div", st === nowSt ? "on" : "", C.viewerCommands ? `!tv ${st.name.toLowerCase()}` : st.name)));
  });
  popup({ title: "STATIONS.TXT", w: 520, x: 1200, y: 40, ms: 14000, html: [line("h3", "Lady K TV"), box].concat(C.viewerCommands ? [] : [line("div", "Change the Channel and type a name or group")]) });
}
function showRadio() { const ol = el("ol"); radios.forEach(r => ol.appendChild(el("li", "", C.viewerCommands ? `!radio ${r.name.toLowerCase()}` : r.name))); popup({ title: "RADIO.TXT", w: 480, x: 1200, y: 40, ms: 10000, html: [line("h3", "Radio dial"), ol].concat(C.viewerCommands ? [] : [line("div", "TV or Radio and type a station's name")]) }); }
function redeem(m) {
  const id = m.reward; let name = (C.redeems || {})[id] || binds[id];
  if (!name && pendingBind) { binds[id] = name = pendingBind; pendingBind = null; try { localStorage.setItem("hlk-binds", JSON.stringify(binds)); } catch (e) {} addLine("", `Linked that reward to "${name}"`, null, null, true); }
  if (name && REDEEMS[name]) REDEEMS[name](m.user, m.text);
}

/* ---------- Twitch chat, read-only and anonymous ---------- */
function parse(raw) {
  const out = { tags: {} }; let s = raw;
  if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1).replace(/\\s/g, " ").replace(/\\:/g, ";"); }); s = s.slice(i + 1); }
  const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null;
  out.prefix = m[1]; out.cmd = m[2]; out.text = m[4] || ""; return out;
}
function onIrc(msg) {
  const from = (msg.prefix || "").split("!")[0].toLowerCase();
  const botLine = msg.cmd === "PRIVMSG" && /broadcaster/.test((msg.tags || {}).badges || "") && /^\[bot\]/i.test((msg.text || "").trim());   // Lady K's chat bot posts from her account, each line starting with [Bot]
  if (msg.cmd === "PRIVMSG" && (botLine || (C.bots || []).some(b => String(b).toLowerCase() === from))) return ONAIR ? addLine(msg.tags["display-name"] || from, msg.text, msg.tags.color, msg.tags.emotes) : undefined;   // a chat bot: its line shows in the chat and nothing else happens
  if (window.HLKT && !DEMO && !PREVIEW) HLKT.irc(msg);   // the stream's tally for the end credits (counted once, on air or not)
  if (!ONAIR) return;   // the other scene is on air and answers
  const t = msg.tags, user = t["display-name"] || (msg.prefix || "").split("!")[0];
  const badges = t.badges || "", boss = /broadcaster|moderator/.test(badges);
  if (msg.cmd === "PRIVMSG") {
    let text = msg.text; if (text.startsWith("\u0001ACTION ")) text = text.slice(8, -1);
    addLine(user, text, t.color, t.emotes); charge(1);
    // Lady K's own lines show in the chat like anyone's, with no welcome card; LADYK.TXT only if showMyTyping is on in config.js
    if (/broadcaster/.test(badges)) { if (C.showMyTyping && !text.startsWith("!") && !t["custom-reward-id"]) ladySays(text); }
    else greet(user, t["first-msg"] === "1");
    if (+t.bits > 0) {
      if (!DOODLE_PU && /doodle/i.test(text) && +t.bits >= DOODLE_BITS) doodleAdd(user, text, +t.bits);
      else { FX.bits(user, +t.bits); if (/doodle/i.test(text)) addLine("", DOODLE_NOTE, null, null, true); }
    }
    if (t["custom-reward-id"]) { if (!sbUp) redeem({ user, text, reward: t["custom-reward-id"] }); return; }
    handle({ user, text, boss });
  }
  if (msg.cmd === "USERNOTICE") {
    const id = t["msg-id"], login = t["msg-param-login"] || "";
    if (id === "sub" || id === "resub") { lastSub(user, ""); FX.sub(user, id === "resub" ? `${t["msg-param-cumulative-months"] || ""} months aboard` : "just subscribed"); }
    else if (id === "subgift") { const to = t["msg-param-recipient-display-name"] || t["msg-param-recipient-user-name"] || ""; if (to) lastSub(to, "gift"); FX.sub(to || "A new crew member", `gift from ${user}`, true); }
    else if (id === "submysterygift") gift(user, t["msg-param-mass-gift-count"]);
    else if (id === "raid") FX.raid(t["msg-param-displayName"] || login || user, +t["msg-param-viewerCount"] || 0);
    if (msg.text) addLine(user, msg.text, t.color, t.emotes);
  }
}
// welcome-back greetings: remembers who has chatted on earlier days (in this browser source's storage)
const seen = load("hlk-seen", {}), greeted = new Set(), today = new Date().toDateString();
function greet(user, firstEver) { if (greeted.has(user.toLowerCase())) return; jobs.push(() => greetNow(user, firstEver)); pump(); }
function greetNow(user, firstEver) {
  const key = user.toLowerCase(); if (greeted.has(key)) return; greeted.add(key);
  const s = seen[key] || { visits: 0, last: "" };
  if (s.last && s.last !== today) {
    if (countByBot()) { s.visits++; sfx("welcome-back"); popup({ title: "WELCOME-BACK.TXT", w: 480, x: 1200, y: 40, ms: 7000, html: withPic("welcome-back", [line("h3", `Welcome back, ${user}!`), line("div", "Your seat is warm.", "big")]) }); }   // Streamer.bot keeps the count
    else {
    s.visits++; sfx("welcome-back"); popup({ title: "WELCOME-BACK.TXT", w: 480, x: 1200, y: 40, ms: 7000, html: withPic("welcome-back", [line("h3", `Welcome back, ${user}!`), line("div", `Visit number ${s.visits + 1}. Your seat is warm.`, "big")]) }); }
  } else if (!s.last && firstEver) {
    sfx("hello"); popup({ title: "HELLO.TXT", w: 460, x: 1200, y: 40, ms: 7000, html: withPic("hello", [line("h3", "First transmission!"), line("div", C.viewerCommands ? `Welcome ${user}. Type !commands` : `Welcome ${user}. Channel points run the show (!commands lists them)`, "big")]) });
  }
  if (s.last !== today) { s.last = today; seen[key] = s; store("hlk-seen", seen); }
}
// Check In: one card per check-in. It counts as that viewer's hello for the day, so they don't also get a welcome-back card.
const countByBot = () => !!((C.checkIn || {}).countVariable);
function checkIn(user, userId) {
  const key = String(user).toLowerCase(); greeted.add(key);
  const s = seen[key] || { visits: 0, last: "" }; if (s.last && s.last !== today) s.visits++; s.last = today; seen[key] = s; store("hlk-seen", seen);
  const v = (C.checkIn || {}).countVariable;
  if (!v || !userId || !sbUp) return FX.checkin(user, 0);
  // wait a moment so Lady K's own Streamer.bot action has added this check-in, then ask Streamer.bot for the count
  setTimeout(() => sbAsk({ request: "TwitchGetUserGlobal", userId: String(userId), variable: v, persisted: true }, 1500).then(r => FX.checkin(user, findCount(r, v))), 1200);
}
function findCount(r, v) {   // the number Streamer.bot sent back for that variable, or 0 if there isn't one
  let found = 0; const walk = (o, hit) => { if (found || o == null) return; if (typeof o !== "object") { if (hit && /^\d+$/.test(String(o))) found = +o; return; }
    if (Array.isArray(o)) return o.forEach(x => walk(x, hit));
    const named = [o.name, o.variable, o.key].some(x => String(x || "").toLowerCase() === v.toLowerCase());
    for (const [k, x] of Object.entries(o)) walk(x, (hit || named) && /^value$/i.test(k) || (k.toLowerCase() === v.toLowerCase())); };
  walk(r, false); return found > 0 && found < 1e6 ? found : 0;
}
// Lady K's notepad: what you type in chat pops up big near the drawing (only with showMyTyping: true in config.js)
let ladyNote = null;
function ladySays(text) {
  if (ladyNote) close(ladyNote);
  ladyNote = popup({ title: "LADYK.TXT · Notepad", w: 620, x: P.x + 40, y: P.y + P.h - 230, ms: 14000, html: [line("div", clean(text), "big")] });
}

function connect(channel) {
  let ws, tries = 0;
  const go = () => {
    try { ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"); } catch (e) { return again(); }
    ws.onopen = () => { tries = 0; ws.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + (10000 + rand(80000))); ws.send("JOIN #" + channel); addLine("", `Tuned in to #${channel}`, null, null, true); };
    ws.onmessage = e => e.data.split("\r\n").forEach(l => { if (!l) return; if (l.startsWith("PING")) return ws.send("PONG :tmi.twitch.tv"); const m = parse(l); if (m) onIrc(m); });
    ws.onclose = again;
  };
  const again = () => setTimeout(go, Math.min(30000, 2000 * ++tries));
  go();
}

/* ---------- Streamer.bot (optional): redeems by name, follows, and replies in chat ---------- */
const SB = C.streamerbot || {}; let sbWs = null, sbUp = false; const sbWait = {};
function sbAsk(req, ms) {   // a request to Streamer.bot and its answer (null if none comes in time)
  return new Promise(res => { if (!sbUp) return res(null); const id = "hlk-" + Date.now() + "-" + rand(1e6); sbWait[id] = res;
    setTimeout(() => { if (sbWait[id]) { delete sbWait[id]; res(null); } }, ms || 1500);
    try { sbWs.send(JSON.stringify(Object.assign({ id }, req))); } catch (e) { delete sbWait[id]; res(null); } });
}
const titleMap = {}; for (const [k, v] of Object.entries(C.redeemTitles || {})) titleMap[k.toLowerCase().replace(/[^a-z0-9]/g, "")] = v;
function say(text) { if (sbUp && SB.sayAction) sbWs.send(JSON.stringify({ request: "DoAction", id: "say" + Date.now(), action: { name: SB.sayAction }, args: { message: text } })); }
async function sbAuth(info) {
  const enc = s => new TextEncoder().encode(s), b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const secret = b64(await crypto.subtle.digest("SHA-256", enc((SB.password || "") + info.salt)));
  return b64(await crypto.subtle.digest("SHA-256", enc(secret + info.challenge)));
}
// Inside Lady K's stream file, newer browsers may stop an online page from reaching Streamer.bot on her PC. If the direct
// connection fails twice there, the file on her PC makes the connection instead and passes everything through.
class Bridge {
  constructor(url) { this.readyState = 0; Bridge.cur = this; try { parent.postMessage({ hlk: "sb-open", url }, "*"); } catch (e) {} }
  send(data) { try { parent.postMessage({ hlk: "sb-send", data }, "*"); } catch (e) {} }
  close() { try { parent.postMessage({ hlk: "sb-close" }, "*"); } catch (e) {} }
  got(d) { if (d.type === "open") { this.readyState = 1; this.onopen && this.onopen(); } if (d.type === "message") this.onmessage && this.onmessage({ data: d.data }); if (d.type === "close") { this.readyState = 3; Bridge.cur = null; this.onclose && this.onclose(); } }
}
// one Streamer.bot event (Twitch follows and channel-point rewards). The name is read by tally.js, from any shape Streamer.bot sends
function sbEvent(m) {
    const ev = m.event; if (!ev || ev.source !== "Twitch") return; const d = m.data || {};
    const who = window.HLKT ? HLKT.sbUser(d) : { name: d.user_name || d.userName || d.displayName || "", id: d.user_id || d.userId || "" }, user = who.name || "someone";
    if (ev.type === "Follow" && !d.isTest && !who.name) { try { localStorage.setItem("hlk-sb-shape", JSON.stringify({ at: Date.now(), keys: window.HLKT ? HLKT.sbShape(d) : Object.keys(d) })); } catch (x) {} }
    if (window.HLKT) { HLKT.sbUp = true; if (ev.type === "Follow" && !d.isTest) { HLKT.follow(who.name, who.id); if (who.name) HLKT.lastSet("follow", who.name); }
      if (ev.type === "RewardRedemption") HLKT.redeem(user, (d.reward && d.reward.title) || d.rewardTitle || d.title || "", (d.reward && d.reward.id) || d.rewardId, d.id || d.redemptionId); }
    if (!ONAIR) return;
    if (ev.type === "Follow") { renderLast(); return followed(who.name); }
    if (ev.type === "RewardRedemption") {
      const title = (d.reward && d.reward.title) || d.rewardTitle || d.title || ""; const id = (d.reward && d.reward.id) || d.rewardId;
      const name = titleMap[title.toLowerCase().replace(/[^a-z0-9]/g, "")] || (C.redeems || {})[id] || binds[id];
      if (name === "checkin") return checkIn(user, who.id);
      if (name && REDEEMS[name]) REDEEMS[name](user, d.user_input || d.userInput || d.input || "");
    }
}
function sbConnect() {
  let tries = 0, direct = true, fails = 0;
  const go = () => {
    let opened = false;
    try { sbWs = WRAP && !direct ? new Bridge(SB.url || "ws://127.0.0.1:8080/") : new WebSocket(SB.url || "ws://127.0.0.1:8080/"); } catch (e) { if (WRAP) direct = false; return again(); }
    const sub = () => sbWs.send(JSON.stringify({ request: "Subscribe", id: "hlk-sub", events: { Twitch: ["RewardRedemption", "Follow"] } }));
    let hello = false;
    sbWs.onopen = () => (opened = true) && setTimeout(() => { if (!hello && sbWs.readyState === 1) { sub(); sbUp = true; addLine("", "Streamer.bot connected", null, null, true); } }, 1500);
    sbWs.onmessage = async e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.request === "Hello") { hello = true; if (m.authentication) { sbWs.send(JSON.stringify({ request: "Authenticate", id: "hlk-auth", authentication: await sbAuth(m.authentication) })); } sub(); sbUp = true; tries = 0; addLine("", "Streamer.bot connected", null, null, true); return; }
      if (m.id && sbWait[m.id]) { const f = sbWait[m.id]; delete sbWait[m.id]; return f(m); }
      sbEvent(m);
    };
    sbWs.onclose = () => { sbUp = false; if (window.HLKT) HLKT.sbUp = false; if (WRAP && direct && !opened && ++fails >= 2) direct = false; again(); };
  };
  const again = () => setTimeout(go, Math.min(60000, 3000 * ++tries));
  go();
}
/* ---------- the taskbar labels: the last follower, sub and fart (config.js recentLabels) ---------- */
// Each keeps its name until the next one comes in, across streams and OBS refreshes (kept by tally.js). Hidden viewers
// (!credits hide) and chat bots never show, and a label with no name yet stays out of the bar.
const LAST_ON = C.recentLabels !== false && !DESK;
// The drawing layout (config.js recentCards): the same three as paper cards on the Etch A Sketch's top edge, above the Doodle Dudes' heads
const LAST_CARDS = LAST_ON && !GAME && C.recentCards !== false && $("etch");
if (LAST_CARDS) { const r = $("recent"); r.classList.add("cards"); stage.insertBefore(r, $("collage")); }
function fitName(b) {   // a long name gets smaller until it fits, then is cut short with "..."
  b.style.fontSize = ""; let px = parseFloat(getComputedStyle(b).fontSize);
  while (b.scrollWidth > b.clientWidth + 1 && px > 19) { px -= 1; b.style.fontSize = px + "px"; }
}
function lastSub(u, note) { if (window.HLKT && u) HLKT.lastSet("sub", u, note); renderLast(); }
function lastFart(u) { if (window.HLKT && u && !/^someone$/i.test(u)) HLKT.lastSet("fart", u); renderLast(); }
function renderLast() {
  const box = $("recent"); if (!box) return; if (!LAST_ON || !window.HLKT) { box.hidden = true; return; }
  const l = HLKT.lastRead(), n = HLKT.night() || {}, hid = new Set((n.hidden || []).map(HLKT.low)); let any = false;
  box.querySelectorAll(".last").forEach(s => {
    const e = l[s.dataset.k], show = !!(e && e.name && !hid.has(HLKT.low(e.name)) && !HLKT.isBot(HLKT.low(e.name)));
    s.hidden = !show; if (show) { any = true; s.querySelector("b").textContent = e.name; if (s.dataset.k === "sub") s.querySelector("i").textContent = e.note === "gift" ? "Gifted sub" : "New sub"; }
  });
  box.hidden = !any; if (LAST_CARDS && any) box.querySelectorAll(".last:not([hidden]) b").forEach(fitName);   // measured once it shows
}
renderLast(); addEventListener("storage", e => { if (!e.key || /^hlk-(last|night)/.test(e.key)) renderLast(); }); setInterval(renderLast, 30000);
// !followcheck (Lady K or a mod): when a follow came with no name we could read, this shows the names of its fields (never the values)
function followCheck() {
  let s = null; try { s = JSON.parse(localStorage.getItem("hlk-sb-shape")); } catch (e) {}
  const txt = s ? `Last nameless follow, ${new Date(s.at).toLocaleString()}: ${(s.keys || []).join(", ")}` : "Every follow so far came with a name.";
  popup({ title: "FOLLOWCHECK.TXT", w: 640, x: 1200, y: 40, ms: 30000, html: [line("h3", "Follow check"), line("div", txt)] });
}
function gift(user, count) { jobs.push(() => { sfx("gift"); popup({ title: "GIFT DROP", w: 480, y: 160, ms: 8000, html: withPic("gift", [line("h3", `${user} is gifting`), line("div", `${count} subs to the crew`, "big")]) }); }); pump(); }
function followed(user) { jobs.push(() => { sfx("follow"); const v = nextClip("hlk-crew", C.crewClips), t = [line("h3", "New follower"), line("div", user ? `${user} tuned in. Thank you!` : "A new follower tuned in. Thank you!", "big")];
  return popup({ title: "NEW SIGNAL", w: v ? 480 : 440, y: 160, ms: 7000, html: v ? [v, ...t] : withPic("follow", t) }); }); pump(); }
if (SB.on && !PREVIEW && !DEMO) sbConnect();

/* ---------- shop alerts: tips and orders from Lady K's Fourthwall shop (shop.js and the shop-alerts Worker) ---------- */
// Off unless the OBS address has ?shop=<Worker address>&shopkey=<key>. The key lives only in OBS, never in these files.
// ?shop=demo on the #demo page runs the same path against a pretend Worker inside the page.
function shopMoney(n, cur) { try { return new Intl.NumberFormat(undefined, { style: "currency", currency: cur || "USD" }).format(n); } catch (e) { return "$" + Number(n).toFixed(2); } }
const SHOPQ = new URLSearchParams(location.search), SHOPC = C.shopAlerts || {};
let shopDemo = null;
function shopAlert(a) { if (!ONAIR) return; if (a.type === "redeem") return; if (a.type === "powerup") return powerUp(a); if (a.type === "tip") FX.tip(a); else FX.order(a); }
if (window.HLKShop && SHOPQ.get("shop") && SHOPC.on !== false && !PREVIEW) {
  let fetchImpl, seen = false;
  if (SHOPQ.get("shop") === "demo") {   // a pretend Worker: the #demo buttons drop made-up tips and orders into it
    const list = []; let down = false;
    shopDemo = { add: e => list.push({ seq: list.length + 1, at: Date.now(), ...e }), drop: v => { down = v; } };
    fetchImpl = async u => { if (down) throw new Error("dropped");
      const q = new URLSearchParams(String(u).split("?")[1] || ""), after = Number(q.get("after"));
      return { ok: true, status: 200, json: async () => ({ now: Date.now(), latest: list.length, events: after >= 0 ? list.filter(e => e.seq > after).slice(0, 10) : [] }) }; };
  }
  HLKShop.start({ base: SHOPQ.get("shop"), key: SHOPQ.get("shopkey") || "", fetchImpl, everySeconds: SHOPC.checkSeconds || 5,
    showMessages: SHOPC.showMessages !== false, maxMessage: SHOPC.maxMessage || 100, onAlert: shopAlert,
    onState: st => {
      if (st === "connected" && !seen) { seen = true; addLine("", "Shop alerts connected", null, null, true); }
      if (st === "wrong key") addLine("", "Shop alerts: the key in the OBS address doesn't match the one in Cloudflare", null, null, true);
      if (DEMO) addLine("", "Shop alerts: " + st, null, null, true);
    } });
}

/* ---------- the ink bottle (ink-bottle/): chat fills it, a full one waits for Lady K to pick a winner ---------- */
let inkDemo = null;
if (window.HLKInk && !DESK && !PREVIEW && (DEMO || SHOPQ.get("shop"))) {
  const pretend = !SHOPQ.get("shop") || SHOPQ.get("shop") === "demo"; if (pretend && window.HLKInkDemo) inkDemo = HLKInkDemo();
  if (!pretend || inkDemo) HLKInk.start({ config: C.inkBottle, game: GAME, stage, base: SHOPQ.get("shop"), key: SHOPQ.get("shopkey") || "", fetchImpl: inkDemo ? inkDemo.fetchImpl : null, onair: () => ONAIR,
    popup: o => popup({ ...o, ms: o.ms / ALERT }), addLine: t => addLine("", t, null, null, true), queue: fn => { jobs.push(fn); pump(); }, changed: () => { ticker(); renderDoodles(); } });
}

/* ---------- on air or off air (OBS) ---------- */
addEventListener("obsSourceActiveChanged", e => { const on = !!(e.detail && e.detail.active); if (on === ONAIR) return; ONAIR = on; hush(!on); });

/* ---------- start ---------- */
setInterval(() => { const d = new Date(); $("clock").textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }, 1000);
renderDoodles();
if (DESK) { tape.muted = true; ticker(); playGame(nextGame()); }
else { audioChain(); ticker(); tuneTV(nowSt); if (!GAME) playGame(nextGame()); label(); tuneRadio(nowRadio);
  addEventListener("pointerdown", () => { audioChain(); if (actx && actx.state === "suspended") actx.resume(); }, true); }
const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, "");
if (chan && !PREVIEW && !DEMO) connect(chan);
if (!chan || PREVIEW || DEMO) { addLine("", "Demo mode: fake chat below", null, null, true); demo(); }

/* ---------- demo: fake chat and a button for every effect ---------- */
function demo() {
  const people = ["moonbeam_mo", "TapeHead88", "vhs_val", "cosmic_carl", "GlitterGhoul", "radarlove", "orbit_olive"];
  // plain chatter only: in the demo nothing changes the tape, the game, the music or an effect unless you press a button
  const say = ["the space taxi!! 🚕", "this tape is so cozy", "what are you drawing?", "love the colors", "omg the computer", "hi from Ohio", "lurking with tea", "that ad is wild"];
  const fake = (user, text, extra = {}) => onIrc({ cmd: "PRIVMSG", prefix: user, text, tags: { "display-name": user, color: pick(["#ff8fa3", "#ffd27a", "#9fe7ff", "#b8ff9f", "#e0b3ff"]), ...extra } });
  setInterval(() => fake(pick(people), pick(say)), SP.demoChatSeconds * 1000);
  const panel = $("demoPanel"); if (!panel) return; panel.hidden = false;
  // browsers only play sound after a click, so the demo waits for one, then puts the lofi station on
  const note = el("div", "soundnote", "🔈 Click anywhere for sound (the radio starts on " + (nowRadio ? nowRadio.name : "the radio") + ")");
  panel.appendChild(note);
  const radioNote = el("div", "small"); radioNote.style.cssText = "font:13px monospace;margin:4px 0"; panel.appendChild(radioNote);
  setInterval(() => { const a = radioAudio; radioNote.textContent = nowRadio && nowRadio.type === "decades" && soundMode === "radio" && decNow
    ? `radio test: ${a.paused ? "paused" : "playing"} ${Math.floor(a.currentTime / 60)}:${String(Math.floor(a.currentTime % 60)).padStart(2, "0")} of ${a.duration ? Math.floor(a.duration / 60) + ":" + String(Math.floor(a.duration % 60)).padStart(2, "0") : "?"} · ${a === radioA ? "levelled" : "plain"} · loudness ${decNow.l != null ? decNow.l : decGuess != null ? "heard " + decGuess.toFixed(1) : "?"} LUFS · ${decPool(nowRadio.station).length} songs` : soundMode === "game" || (GAME && gsBack) ? `game sound test: ${GAME ? "music off" : (game.muted ? "muted" : "heard") + " at volume " + game.volume.toFixed(2) + " · " + (nowGame ? nowGame.title + ", " + nowGame.lufs + " LUFS" : "")} · back to ${gsBack || "?"} by itself` : ""; }, 1000);
  const firstClick = () => { removeEventListener("pointerdown", firstClick, true); if (soundMode === "radio") tuneRadio(nowRadio); applyLevels(); note.textContent = "🔊 Sound on. TV on and Radio on below swap between them, like the TV or Radio reward."; };
  addEventListener("pointerdown", firstClick, true);
  const wrow = el("div", "walls"); wrow.appendChild(el("b", "", "Wall: "));
  Object.entries(WALLS).forEach(([k, w]) => { const b = el("button", "", w.name); b.title = w.credit; b.onclick = () => { setWall(k); wrow.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }; if (k === (stage.dataset.wall || "pasteup")) b.classList.add("on"); wrow.appendChild(b); });
  panel.appendChild(wrow);
  window.HLK_TEST = { fart: FX.fart };   // for the Doodle Dudes test page
  if (inkDemo) inkDemo.buttons(panel, fake);
  panel.appendChild(el("h4", "", "Try a redeem or alert"));
  const btns = {
    "Doodle request": () => doodleAdd(pick(people), "Cheer300 doodle: a ghost riding a rocket", 300),
    "Cheer 100 doodle": () => { addLine("orbit_olive", "Cheer100 doodle a frog"); FX.bits("orbit_olive", 100); addLine("", DOODLE_NOTE, null, null, true); },
    "Mod types !done": () => { addLine("mod_mel", "!done"); handle({ user: "mod_mel", text: "!done", boss: true }); },
    "Transmission": () => FX.transmission(pick(people), "greetings from the moon base, keep drawing"),
    "Change channel": () => FX.channel(pick(people), ""), "Rewind": () => FX.rewind(), "Launch rocket": () => FX.rocket(pick(people), ""), "UFO": () => FX.ufo(pick(people)),
    "Static": () => FX.static(pick(people)), "Hydrate": () => FX.hydrate(pick(people)), "Do it lady": () => FX.doitlady(pick(people)),
    "Ad break": () => FX.printad(pick(people)), "Commercial": () => FX.commercial(pick(people)), "Magazine page": () => FX.page(pick(people), "", "magazine"), "Classified": () => FX.classified(pick(people)),
    "Recipe": () => FX.page(pick(people), "", "recipe"), "Horoscope": () => FX.horoscope(pick(people), pick(["", "", "I'm a Leo", "gemini", "born in march"])),
    "Space": () => FX.channel(pick(people), "space"), "Spooky": () => FX.channel(pick(people), "spooky"), "Cozy": () => FX.channel(pick(people), "cozy"),
    "Computing": () => FX.channel(pick(people), "computing"), "!stations": () => showStations(), "Mod types !game": () => swapGame("you", ""), "Mod types !quiet": () => handle({ user: "you", text: "!quiet", boss: true }), "TV or Radio": () => REDEEMS.sound(pick(people), ""), "Game Sound": () => REDEEMS.gamesound(pick(people), ""), "Mod types !gamesound off": () => handle({ user: "you", text: "!gamesound off", boss: true }),
    "Radio dial": () => { if (soundMode !== "radio") setSound("radio", null); FX.channel(pick(people), ""); },
    "Broken song": () => { if (nowRadio && nowRadio.type === "decades" && soundMode === "radio") decPlay(nowRadio, { id: "hlk-no-such-item-0000", f: "nothing.mp3", t: "A song that isn't there", a: "test", s: 60 }, 0, false); else addLine("", "Tune to a decade station first (Radio dial)", null, null, true); },
    "Mod types !nextsong": () => handle({ user: "you", text: "!nextsong", boss: true }), "!song": () => songCard(),
    "Viewer types !ufo": () => { addLine("vhs_val", "!ufo"); handle({ user: "vhs_val", text: "!ufo", boss: false }); },
    "Mod types !ufo": () => { addLine("mod_mel", "!ufo"); handle({ user: "mod_mel", text: "!ufo", boss: true }); },
    "Vote": () => startPoll(), "New sub": () => { const u = pick(people); lastSub(u, ""); FX.sub(u, "just subscribed"); }, "Follow": () => { const u = pick(people); HLKT.lastSet("follow", u); renderLast(); followed(u); }, "Gifted sub": () => { const u = pick(people); lastSub(u, "gift"); FX.sub(u, "gift from SpaceAgeSally", true); },
    "Raid": () => FX.raid("SpaceAgeSally", 23), "Check in": () => checkIn(pick(people)), "Bits": () => FX.bits(pick(people), 500), "Fart": () => REDEEMS.fart(pick(people)),
    "Streamer.bot follows": () => {   // the same follows in each shape Streamer.bot has sent, a repeat and one with no name, through the real handler
      const F = d => sbEvent({ event: { source: "Twitch", type: "Follow" }, data: d });
      [{ user_id: "11", user_login: "moonbeam_mo", user_name: "Moonbeam_Mo" }, { broadcaster: { name: "HeyLadyK" }, targetUser: { id: "12", login: "tapehead88", name: "TapeHead88" }, followedAt: "now" },
        { user: { id: "13", login: "vhs_val", name: "vhs_val" } }, { userName: "cosmic_carl", userId: "14" }, { displayName: "A_Really_Long_Follower_Name_25" },
        { user_id: "11", user_login: "moonbeam_mo", user_name: "Moonbeam_Mo" }, { broadcaster: { name: "HeyLadyK" }, followedAt: "now" }].forEach((d, i) => setTimeout(() => F(d), i * 300));
    },
    "Long sub name": () => lastSub("TheLongestTwitchName_1234", "gift"), "Empty the three labels": () => { try { localStorage.removeItem("hlk-last-demo"); } catch (e) {} renderLast(); }, "NEW! frame: shop empty": () => window.HLKShopFrame && HLKShopFrame.use([]), "Reactor": () => FX.meltdown(), "Welcome back": () => { seen["regular_rita"] = { visits: 4, last: "Mon Jan 01 2001" }; greet("regular_rita"); }, "TV on": () => setSound("tv", "you"), "Radio on": () => setSound("radio", "you"), "Lady K types": () => { const t = "thanks for the raid!! this ghost is getting a hat"; addLine("LadyK", t, "#e2382c"); if (C.showMyTyping) ladySays(t); }, "!commands": () => showHelp(),
    "Shop tip": () => shopTry({ type: "tip", name: pick(people), message: "love watching you draw", amount: 5, currency: "USD" }),
    "Shop tip, no name": () => shopTry({ type: "tip", name: "", message: "", amount: 12.5, currency: "USD" }),
    "Shop order": () => shopTry({ type: "order", name: pick(people), message: "for my sister", product: "Heart Eyes Sticker", qty: 2, more: 1, picture: "" }),
    "Shop order, long note": () => shopTry({ type: "order", name: "a@b.com", product: "Krampusnacht Print", qty: 1, more: 0, picture: "",
      message: "check www.example.com this is a really long message that goes on and on about how much I love the art and the music and the old ads and the little fart sounds" }),
    "Doodle Request Power-up": () => shopTry({ type: "powerup", id: "demo-" + Date.now(), title: "Doodle Request", bits: 300, name: pick(people), message: "dagger, red" }),
    "Same Power-up twice": () => { const e = { type: "powerup", id: "demo-twice-" + Date.now(), title: "Doodle Request", bits: 300, name: "radarlove", message: "snake around a rose" }; shopTry(e); shopTry({ ...e }); },
    "Lady K types !starting": () => bossSays("!starting"), "Mod types !brb": () => bossSays("!brb", true), "Lady K types !brb 1": () => bossSays("!brb 1"),
    "Lady K types !ending": () => bossSays("!ending"), "Lady K types !back": () => bossSays("!back"),
    "Shop connection drops": () => { if (shopDemo) { shopDemo.drop(true); setTimeout(() => shopDemo.drop(false), 15000); } else addLine("", "Open the demo with ?shop=demo to try this", null, null, true); }
  };
  // the screen commands go to the stream's tally as Lady K's (or a mod's) chat would, and the cover in the screen follows
  function bossSays(text, mod) { addLine(mod ? "mod_mel" : "LadyK", text, mod ? null : "#e2382c");
    if (window.HLKT) HLKT.irc({ cmd: "PRIVMSG", prefix: "x!x@x", text, tags: { "display-name": mod ? "mod_mel" : "LadyK", badges: mod ? "moderator/1" : "broadcaster/1", id: "demo" + Date.now() + rand(1e6) } }); }
  // with ?shop=demo the made-up alert goes through the pretend Worker and the same checks as the real thing
  function shopTry(e) { if (shopDemo) shopDemo.add(e); else shopAlert(HLKShop.card(e, { showMessages: SHOPC.showMessages !== false, maxMessage: SHOPC.maxMessage || 100 })); }
  for (const [label, fn] of Object.entries(btns)) { const b = el("button", "", label); b.type = "button"; b.onclick = fn; panel.appendChild(b); }
}
window.HLK_FX = FX;
})();
