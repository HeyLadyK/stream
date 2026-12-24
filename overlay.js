/* HeyLadyK overlay: everything that moves. Settings live in config.js (window.HLK). */
(() => {
const C = window.HLK || {};
const $ = id => document.getElementById(id);
const stage = $("stage"), fx = $("fx"), popups = $("popups");
const DEMO = location.hash.includes("demo") || window.HLK_DEMO === true;
// desk mode (?desk=1): sits on top of Lady K's Etch A Sketch desk page, so no wall, frame, VCR, radio or taskbar of its own;
// that page's own TV and radio stay in charge of the sound, and the !sound and reward switches are passed up to it
const DESK = /[?&]desk=1\b/.test(location.search) || window.HLK_DESK === true;
if (DESK) document.documentElement.classList.add("desk");
function toDesk(user, text) { try { parent.postMessage({ hlk: "command", user: String(user || "chat"), text: String(text || "") }, "*"); } catch (e) {} }
const PREVIEW = window.HLK_PREVIEW === true;           // the claude.ai preview: no network, stills instead of video
const rand = n => Math.floor(Math.random() * n);
const pick = a => a[rand(a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const clean = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 140);
const ok = item => item && (item.rights !== "unclear" || C.allowUnclear);
/* ---------- speeds (config.js "speed"): everything slow and calm, alerts one at a time ---------- */
const SP = Object.assign({ alertSeconds: 18, inOutSeconds: 1.2, flybySeconds: 14, tickerSeconds: 90, gapSeconds: 2, chatInSeconds: 0.8, demoChatSeconds: 9 }, C.speed || {});
const ALERT = SP.alertSeconds / 9, FLY = SP.flybySeconds / 6.5, GAP = SP.gapSeconds * 1000, INOUT = SP.inOutSeconds * 1000;
const hold = ms => Math.round(ms * ALERT);   // the old times were written for a 9-second alert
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
const P = C.deskHole || { x: 200, y: 223, w: 844, h: 594 };
if (DESK) document.documentElement.classList.add("lay");   // on the desk: chat strips on the Etch A Sketch, notes and computer beside it
if (!DESK) {   // on its own page, the overlay brings its own Etch A Sketch (photo by Etcha, CC BY-SA 3.0); the desk page has its own
  const EW = 1180, ES = EW / 969, ex = P.x - Math.round(136 * ES), ey = P.y - Math.round(142 * ES);
  const etch = el("img"); etch.id = "etch"; etch.alt = ""; etch.src = asset("art/etch.webp");
  Object.assign(etch.style, { left: ex + "px", top: ey + "px", width: EW + "px" }); stage.insertBefore(etch, $("collage"));   // under every window and pop-up
  stage.appendChild($("notes"));   // sticky notes sit on the Etch A Sketch's red bottom edge, between the knobs
  if (DEMO) { const h = el("div", "", `Your iPad mirroring shows here\nOBS: x ${P.x}, y ${P.y}, ${P.w} × ${P.h}`); h.id = "holeNote"; Object.assign(h.style, { left: P.x + "px", top: P.y + "px", width: P.w + "px", height: P.h + "px" }); stage.insertBefore(h, etch); }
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
stage.style.setProperty("--paper", `url("${asset("art/wall/newsprint.jpg")}")`);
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
(C.decorations || [["robot", 1786, 14, 120, 6], ["ship", 1790, 218, 114, -5]]).forEach(([n, x, y, w, r]) => {
  const c = cutout(n, w); c.style.cssText += `;left:${x}px;top:${y}px;transform:rotate(${r}deg);--r2:${-r / 2}deg`; collage.appendChild(c);
});
const FACES = [ // portraits for crew badges: x0, y0, size (fractions of cover width)
  ["art/covers/galaxy-1952-08.jpg", .08, .45, .36], ["art/covers/galaxy-1952-07.jpg", .5, .3, .3], ["art/covers/galaxy-1951-07.jpg", .6, .63, .17],
  ["art/covers/galaxy-1951-07.jpg", .74, .63, .17], ["art/covers/galaxy-1952-06.jpg", .3, .5, .14], ["art/covers/galaxy-1952-06.jpg", .37, .5, .14],
  ["art/covers/galaxy-1952-01.jpg", .2, .48, .3], ["art/covers/galaxy-1951-04.jpg", .14, .44, .3], ["art/covers/galaxy-1952-05.jpg", .1, .58, .25]
];
function face(i) {
  const [file, x0, y0, s] = FACES[i % FACES.length]; const d = el("div", "face"), img = el("img");
  img.onload = () => { const iw = (DESK ? 62 : 44) / s, ih = iw * img.naturalHeight / img.naturalWidth; Object.assign(img.style, { width: iw + "px", height: ih + "px", left: -x0 * iw + "px", top: -y0 * ih + "px" }); };
  img.src = asset(file); d.appendChild(img); return d;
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

/* ---------- the VCR ---------- */
const tapes = (C.tapes || []).filter(ok);
const tape = $("tape"), tapeStill = $("tapeStill"), scr = document.querySelector("#vcr .screen");
let nowTape = null, recent = [];
const osdDate = $("osdDate"), osdMode = $("osdMode"), osdCount = $("osdCount");
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
function camDate(t) { const d = new Date(); return `${MONTHS[d.getMonth()]} ${String(d.getDate()).padStart(2, " ")} ${t && t.year ? t.year : 1989}`; }
async function playTape(t, how = "surf") {
  if (!t) return;
  nowTape = t; recent = [t, ...recent.filter(x => x !== t)].slice(0, 4);
  scr.classList.add(how === "rew" ? "rew" : "surf"); osdMode.textContent = how === "rew" ? "◀◀ REW" : "CH ▲";
  await wait(1100);
  $("tapeInfo").textContent = `${t.title} · ${t.year} · ${t.source || "archive.org"}${t.rights === "pd" ? " · public domain" : ""}`;
  osdDate.textContent = camDate(t);
  try {
    if (PREVIEW) throw new Error("preview");
    const f = await fileFor(t);
    tape.src = f.url; tapeStill.src = "";
    tape.onloadedmetadata = () => { const L = tape.duration || f.length || 0; if (L > 240) tape.currentTime = L * (.05 + Math.random() * .7); tape.play().catch(() => {}); };
    tape.onended = () => nextTape();
    tape.onerror = () => { setTimeout(nextTape, 1500); };
  } catch (e) { tape.removeAttribute("src"); tapeStill.src = t.still || (window.HLK_STILLS || {}).vhs || ""; }
  await wait(500); scr.classList.remove("rew", "surf"); osdMode.textContent = "PLAY ▶";
  ticker();
}
function nextTape(cat) {
  let pool = tapes.filter(t => !recent.includes(t));
  if (cat) { const c = pool.filter(t => t.cat === cat || String(t.year).startsWith(cat.replace(/s$/, "").slice(0, 3))); if (c.length) pool = c; }
  return playTape(pick(pool.length ? pool : tapes), "surf");
}
setInterval(() => { const s = Math.floor(tape.currentTime || (Date.now() / 1000) % 3600); osdCount.textContent = `SP ${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }, 1000);
// snow
const snow = $("snow"), sx = snow.getContext("2d"), simg = sx.createImageData(160, 120);
(function noise() { const d = simg.data; for (let i = 0; i < d.length; i += 4) { const v = rand(255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } sx.putImageData(simg, 0, 0); setTimeout(() => requestAnimationFrame(noise), 70); })();

/* ---------- the little computer ---------- */
const games = C.games || [];
const game = $("game"), gameStill = $("gameStill");
let nowGame = null;
$("gameCredit").textContent = games.length ? (C.gameCredit || "") : "";
if (!games.length) $("computer").style.display = "none";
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
async function playGame(g) {
  if (!g) return; nowGame = g; $("gameName").textContent = `${g.sys} · ${g.title}`.toUpperCase().slice(0, 34);
  try {
    if (PREVIEW) throw new Error("preview");
    const f = await fileFor(g); game.src = f.url; gameStill.src = "";
    game.onloadedmetadata = () => { game.currentTime = (game.duration || 600) * Math.random() * .8; game.play().catch(() => {}); };
    game.onended = () => playGame(pick(games)); game.onerror = () => setTimeout(() => playGame(pick(games)), 2000);
  } catch (e) { game.removeAttribute("src"); gameStill.src = (window.HLK_STILLS || {}).game || ""; }
  ticker();
}

/* ---------- sound: TV on or Radio on, one turns the other off ---------- */
// Volumes (config.js "volumes"), the radio stations and Lofi Girl. On the desk page this overlay stays silent apart from
// its alert sounds: the desk plays the TV and the radio itself.
const VOL = Object.assign({ tv: 1, radio: 1, alerts: 0.6 }, C.volumes || {});
const radios = (C.radio || []).filter(ok).filter(r => r.type !== "off");
let nowRadio = radios.find(r => r.name === C.radioStart) || radios[0];
let soundMode = "radio", hushed = false, ducked = 0, duckTimer = null;
const radioAudio = new Audio(); radioAudio.loop = true;
const clamp01 = v => Math.max(0, Math.min(1, v));
function radioLevel() { return hushed || soundMode !== "radio" ? 0 : VOL.radio * (ducked ? 0.55 : 1); }
function applyLevels() {
  radioAudio.volume = clamp01(radioLevel() * 0.8);
  const fr = $("radioFrame"); try { fr.contentWindow.postMessage({ hlk: "radio", cmd: "volume", v: Math.round(radioLevel() * 55) }, "*"); } catch (e) {}
  const tvOn = !DESK && !hushed && soundMode === "tv";
  tape.muted = !tvOn; tape.volume = clamp01(VOL.tv * (C.tvVolume == null ? 0.8 : C.tvVolume) * (ducked ? 0.55 : 1));
  if (tvOn) tape.play().catch(() => { tape.muted = true; tape.play().catch(() => {}); });
  document.documentElement.classList.toggle("tvdark", soundMode === "radio" && C.tvPictureWhenRadio === "dark");
}
function duck(ms) {   // music dips a little under an alert sound
  if (DESK) { try { parent.postMessage({ hlk: "duck", ms }, "*"); } catch (e) {} return; }
  ducked++; applyLevels(); clearTimeout(duckTimer); duckTimer = setTimeout(() => { ducked = 0; applyLevels(); }, ms);
}
function label() {
  const t = $("taskRadio"); if (!t) return;
  t.textContent = soundMode === "tv" ? "📺 TV on" : "📻 Radio on: " + (nowRadio ? nowRadio.name : "");
  t.title = soundMode === "radio" && nowRadio ? nowRadio.credit || "" : "";
}
async function tuneRadio(r) {
  if (!r || DESK) return; nowRadio = r; label(); const fr = $("radioFrame");
  if (soundMode !== "radio") return;   // remembered for when the radio comes back on
  if (PREVIEW) return;
  radioAudio.pause(); radioAudio.onended = radioAudio.onerror = null;
  if (r.type === "youtube") { radioAudio.removeAttribute("src"); fr.src = "radio.html#" + (r.station || "lofigirl"); fr.onload = () => applyLevels(); return; }
  fr.removeAttribute("src");
  if (r.type === "page" && r.url) { fr.src = r.url; return; }
  let list = [];
  if (r.type === "archive") { try {   // every song in the album, one after another, starting at a random one
    const m = await meta(r.id); const fs = (m.files || []).filter(f => /VBR MP3|^MP3$/i.test(f.format || "")).sort((a, b) => a.name.localeCompare(b.name));
    list = fs.length ? fs.map(f => `https://archive.org/download/${encodeURIComponent(r.id)}/${f.name.split("/").map(encodeURIComponent).join("/")}`) : [(await fileFor(r, "audio")).url];
  } catch (e) { return; } }
  if (r.type === "files") list = (r.files || []).slice();
  if (!list.length || nowRadio !== r || soundMode !== "radio") return;
  let i = rand(list.length); radioAudio.loop = list.length === 1;
  const next = () => { if (nowRadio !== r) return; i = (i + 1) % list.length; radioAudio.src = list[i]; radioAudio.play().catch(() => {}); };
  radioAudio.onended = next; radioAudio.onerror = () => { if (list.length > 1) setTimeout(next, 1500); };
  radioAudio.src = list[i]; applyLevels(); radioAudio.play().catch(() => {});
}
// Lofi Girl's page reports back; if YouTube won't play it, the radio falls back to the CC0 lofi album
addEventListener("message", e => {
  const d = e.data || {};
  if (d.hlk === "radio-status") { if (d.state === "playing") applyLevels(); if (d.state === "error" && nowRadio && nowRadio.type === "youtube") { const fb = radios.find(r => r.name === nowRadio.fallback) || radios.find(r => r.type !== "youtube"); if (fb) { addLine("", `${nowRadio.name} isn't playing, so the radio switched to ${fb.name}`, null, null, true); tuneRadio(fb); } } }
  if (d.hlk === "hush" && e.source === parent) hush(!!d.on);
});
function setSound(mode, user) {
  if (mode !== "tv" && mode !== "radio") mode = soundMode === "tv" ? "radio" : "tv";
  if (DESK) return toDesk(user || "chat", mode === "tv" ? "!tv" : "!radio");
  soundMode = mode;
  if (mode === "radio") { tuneRadio(nowRadio); if (user) addLine("", `${user} turned the radio on`, null, null, true); }
  else { radioAudio.pause(); $("radioFrame").removeAttribute("src"); if (user) addLine("", `${user} turned the TV on`, null, null, true); }
  label(); applyLevels(); ticker();
}
// everything goes quiet (the Do It, Lady! clip), and alerts wait their turn until it's over
function hush(on) {
  hushed = on; applyLevels();
  if (on) busyUntil = Infinity; else { busyUntil = Date.now() + GAP; pump(); }
}
// one short sound per alert (config.js alertSounds), a little under the music, never over the clip
function sfx(key) {
  const f = (C.alertSounds || {})[key]; if (!f || hushed || PREVIEW) return;
  const a = new Audio(asset(f)); a.volume = clamp01(VOL.alerts); a.play().then(() => duck(Math.max(1500, (a.duration || 2) * 1000 + 300))).catch(() => {});
}

/* ---------- ticker ---------- */
function ticker() {
  const bits = [
    "MIC OFF · SAY HI IN CHAT", "!tape changes the VCR", "!tape 50s  !tape 80s  !tape 90s",
    games.length ? "!game swaps the cartridge" : "", radios.length > 1 ? "!radio list for the stations" : "",
    soundMode === "tv" ? "!radio turns the music back on" : "!tv turns the TV sound on",
    "!ufo  !rocket  !static", "!commands for the whole list",
    nowTape ? `NOW ON THE VCR: ${nowTape.title} (${nowTape.year})` : "",
    nowGame ? `ON THE COMPUTER: ${nowGame.title} (${nowGame.sys}, ${nowGame.year})` : ""
  ].filter(Boolean);
  $("tickerText").textContent = bits.join("   ✦   ");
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
  reactor += n; const goal = C.reactorGoal || 120;
  $("reactorFill").style.width = Math.min(100, reactor / goal * 100) + "%";
  if (reactor >= goal) { reactor = 0; setTimeout(() => $("reactorFill").style.width = "0%", 4000); FX.meltdown(); }
}

/* ---------- crew ---------- */
const crew = [];
function addCrew(name, note) {
  if (crew.includes(name)) return; crew.push(name);
  const b = el("div", "badge"); b.append(face(crew.length - 1), el("span", "", name)); b.title = note || "";
  const box = $("badges"); box.appendChild(b); while (box.children.length > (DESK ? 8 : 10)) box.firstChild.remove();
}

/* ---------- the effects (commands, redeems, alerts) ---------- */
const NOTES = [];
const FX = {
  sticky(user, text) {
    sfx("sticky"); const n = el("div", "note", clean(text) || "hi!"); n.style.setProperty("--r", (rand(9) - 4) + "deg"); n.appendChild(el("small", "", "— " + user));
    const box = $("notes"); box.appendChild(n); NOTES.push(n); if (NOTES.length > 6) NOTES.shift().remove();
    setTimeout(() => { n.remove(); }, 10 * 60 * 1000);
  },
  async transmission(user, text) {
    const msg = `INCOMING TRANSMISSION FROM ${user.toUpperCase()}:\n`; const body = clean(text) || "...beep...";
    banner.textContent = ""; const tp = pic("transmission"); if (tp) banner.appendChild(tp); const b = el("b", "", msg); banner.appendChild(b); banner.classList.add("on");
    busy(body.length * 80 + hold(9000) + INOUT);
    for (const ch of body) { banner.append(ch); await wait(80); }
    await wait(hold(9000)); banner.classList.remove("on");
  },
  channel(user, text) { popup({ title: "CHANNEL.EXE", w: 420, y: 160, ms: 6000, html: withPic("channel", [line("h3", "Click!"), line("div", `${user} changed the channel`, "big")]) });
    if (DESK) { toDesk(user, clean(text) ? "!tv " + clean(text) : "!nextchannel"); return addLine("", `${user} changed the channel`, null, null, true); } const t = clean(text).toLowerCase(); const cat = (t.match(/50s|80s|90s|nasa|space/) || [])[0]; nextTape(cat === "nasa" || cat === "space" ? "90s" : cat); addLine("", `${user} changed the channel`, null, null, true); },
  rewind(user) { sfx("rewind"); const t = pick(tapes.filter(x => x !== nowTape)); playTape(t, "rew"); },
  async fly(name, user, dir = "lr", w = 300) {
    const f = el("div", "flyer"); const c = cutout(name, w); f.appendChild(c); if (user) f.appendChild(el("div", "tag", user)); fx.appendChild(f);
    const y = 120 + rand(600), up = dir === "up";
    const from = up ? `translate(${200 + rand(1300)}px, 1150px) rotate(-8deg)` : `translate(-${w + 60}px, ${y}px) rotate(${rand(10) - 5}deg)`;
    const to = up ? `translate(${400 + rand(1100)}px, -700px) rotate(6deg)` : `translate(2000px, ${y - 200 + rand(400)}px) rotate(${rand(10) - 5}deg)`;
    const dur = Math.round((up ? 4200 : 6500) * FLY); busy(dur);
    f.animate([{ transform: from }, { transform: to }], { duration: dur, easing: up ? "ease-in" : "ease-in-out" }).onfinish = () => f.remove();
  },
  ufo(user) { FX.fly(pick(["saucer", "zeppelin", "ship"]), user, "lr", 240); },
  rocket(user, text) { FX.fly("rocket", clean(text) || user, "up", 200); },
  async static(user) {
    const cv = el("canvas", "static"); cv.width = 192; cv.height = 108; const g = cv.getContext("2d"), im = g.createImageData(192, 108); fx.appendChild(cv);
    const card = el("div", "standby"); const sp = pic("standby"); if (sp) card.appendChild(sp); card.append("PLEASE STAND BY"); card.appendChild(el("small", "", `${user} touched the antenna`)); fx.appendChild(card);
    const end = Date.now() + hold(3500); while (Date.now() < end) { const d = im.data; for (let i = 0; i < d.length; i += 4) { const v = rand(255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 235; } g.putImageData(im, 0, 0); await wait(60); }
    cv.remove(); card.remove();
  },
  crew(user) { addCrew(user, "joined"); popup({ title: "CREW.LOG", w: 460, y: 180, html: withPic("crew", [line("h3", "Welcome aboard"), line("div", `${user} joined the crew`, "big")]) }); },
  hydrate(user) { popup({ title: "REMINDER.TXT", w: 420, y: 120, x: P.x + P.w - 460, html: withPic("hydrate", [line("h3", "Drink some water, Lady K!"), line("div", `asks ${user}`)]) }); },
  doitlady(user) {
    if (DESK) { toDesk(user, "!doitlady"); busy(4000); return; }   // the desk page plays the clip from Lady K's PC and hushes everything
    hush(true); busyUntil = 0; busy(25000);
    const v = el("video"); v.src = C.doItLadyClip || "clips/do-it-lady.mp4"; v.autoplay = true; v.playsInline = true;
    const p = popup({ title: "DO-IT-LADY.EXE", w: 560, y: 160, node: v, ms: 0 });
    let over = false; const done = () => { if (over) return; over = true; close(p); hush(false); }; v.onended = done; v.onerror = () => { v.replaceWith(line("div", "DO IT, LADY!", "big")); setTimeout(done, 4000); }; setTimeout(done, 120000);
  },
  meme(user, text) {
    const list = C.memes || []; if (!list.length) return FX.doitlady(user);
    const m = list.find(m => clean(text).toLowerCase().includes(m.name.toLowerCase())) || pick(list);
    const v = el("video"); v.src = m.file; v.autoplay = true; v.playsInline = true;
    const p = popup({ title: (m.name || "MEME").toUpperCase() + ".EXE", w: 560, y: 160, node: v, ms: 0 }); v.onended = () => close(p); v.onerror = () => close(p); setTimeout(() => close(p), 20000);
  },
  classified(user) {
    const a = pick(C.classifieds || []); if (!a) return FX.page(user, "", "classified");
    const fig = el("figure", "adcard pop clip"); fig.style.margin = 0; const img = el("img"); img.src = asset(a.file); img.alt = a.title; img.onerror = () => fig.remove();
    fig.append(el("div", "tape"), img, el("figcaption", "", `${C.classifiedsFrom || "From an old magazine"} · for ${user}`));
    fig.style.cssText += `;left:${P.x + P.w / 2 - 260 + rand(120)}px;top:${120 + rand(80)}px;transform:rotate(${rand(9) - 4}deg)`;
    popups.appendChild(fig); setTimeout(() => close(fig), hold(14000)); busy(hold(14000) + INOUT);
  },
  printad(user) { const a = pick(C.printAds || []); if (!a) return; showPage(a.file, `${a.title}, ${a.year} · asked for by ${user}`, 12000); },
  async page(user, text, list) {
    const pool = (C.pages || []).filter(p => !list || p.kind === list); const pg = pick(pool); if (!pg) return;
    if (PREVIEW) { const s = (window.HLK_STILLS || {})[pg.kind]; if (s) showPage(s, `${pg.from} · for ${user}`, 14000); return; }
    let url = pg.file, n = 0;
    if (pg.range) n = pg.range[0] + rand(pg.range[1] - pg.range[0] + 1);
    if (pg.fromEnd) { try { const m = await meta(pg.id); const count = +(m.metadata && m.metadata.imagecount) || 0; if (!count) return; n = count - pg.fromEnd[1] + rand(pg.fromEnd[1] - pg.fromEnd[0] + 1); } catch (e) { return; } }
    if (!url && pg.id) url = `https://archive.org/download/${encodeURIComponent(pg.id)}/page/n${n}_w900.jpg`;
    showPage(url, `${pg.from} · for ${user}`, 14000, pg.crop);
  },
  commercial(user) {
    const a = pick((C.ads || []).filter(ok)); if (!a) return;
    const v = el("video"); v.muted = true; v.autoplay = true; v.playsInline = true;
    if (PREVIEW) { addLine("", "(commercial plays here in OBS)", null, null, true); return; }
    v.src = a.src; const n = el("div"); n.append(v, line("div", `${a.title}, ${a.year}`));
    const p = popup({ title: "COMMERCIAL BREAK", w: 600, y: 140, node: n, ms: 0 }); v.onended = () => close(p); v.onerror = () => close(p); setTimeout(() => close(p), 70000);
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
  sub(user, what) {
    addCrew(user, what);
    popup({ title: "NEW CREW MEMBER", w: 500, y: 160, html: withPic("sub", [line("h3", user), line("div", what, "big")]), ms: 9000 });
  },
  fart(user) {
    // a shocked face from a 1952 cover, a halftone green cloud, and a comic burst. Lady K's own sound plays from Streamer.bot.
    const c = pic("fart") || cutout("shocked", 230); c.classList.add("fartpic");
    const x = P.x + 80 + rand(P.w - 420), y = P.y + 120 + rand(P.h - 420);
    c.style.cssText += `;position:absolute;left:${x}px;top:${y}px;transform:rotate(${rand(14) - 7}deg)`; fx.appendChild(c);
    c.animate([{ transform: "scale(.2) rotate(-20deg)" }, { transform: "scale(1.08) rotate(4deg)" }, { transform: "scale(1) rotate(-3deg)" }], { duration: INOUT, easing: "ease-out" });
    const puffs = [];
    for (let i = 0; i < 9; i++) {
      const p = el("div"); const s = 90 + rand(130);
      p.style.cssText = `position:absolute;left:${x + 60 + rand(240)}px;top:${y + 140 + rand(160)}px;width:${s}px;height:${s * .8}px;border-radius:50%;` +
        `background:radial-gradient(circle,#8fb84a 0 30%,transparent 31%) 0 0/9px 9px,radial-gradient(ellipse,#b9d86a,#7ea43c 70%,transparent 72%);opacity:.92;mix-blend-mode:multiply`;
      fx.appendChild(p); puffs.push(p);
      p.animate([{ transform: "scale(.1)", opacity: 0 }, { transform: "scale(1)", opacity: .92, offset: .2 }, { transform: `translate(${rand(200) - 100}px,-${120 + rand(160)}px) scale(1.6)`, opacity: 0 }], { duration: (3800 + rand(1200)) * ALERT, delay: i * 180, easing: "ease-out", fill: "forwards" });
    }
    const burst = el("div", "", pick(["PHEW!", "P.U.!", "PFFT!", "OH NO!"]));
    burst.style.cssText = `position:absolute;left:${x + 170}px;top:${y - 40}px;padding:24px 30px;font:64px/1 "Atomic Age",sans-serif;color:#e2382c;background:#ffe14d;` +
      `clip-path:polygon(50% 0,61% 22%,85% 6%,78% 32%,100% 38%,80% 54%,96% 76%,70% 70%,62% 100%,48% 76%,30% 96%,28% 70%,0 78%,18% 54%,2% 32%,26% 30%,18% 4%,40% 22%);text-shadow:3px 3px 0 #fff`;
    fx.appendChild(burst); burst.animate([{ transform: "scale(0) rotate(-30deg)" }, { transform: "scale(1.2) rotate(6deg)" }, { transform: "scale(1) rotate(-4deg)" }], { duration: INOUT, delay: 300, fill: "both" });
    const tag = el("div", "tag", `${user} did it`); tag.style.cssText = `position:absolute;left:${x}px;top:${y + 300}px;background:#111;color:#fff;font:28px/1 VT323,monospace;padding:4px 10px`; fx.appendChild(tag);
    busy(hold(5200)); setTimeout(() => [c, burst, tag, ...puffs].forEach(n => n.remove()), hold(5200));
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
    popups.appendChild(card); setTimeout(() => close(card), hold(15000)); busy(hold(15000) + INOUT);
  }
};
// alerts and redeems wait their turn: each one starts after the one before has finished, plus a short gap
// each one's sound starts with its picture (config.js alertSounds); the fart, memes, commercials and Do It, Lady! bring their own
const SFX = { transmission: "transmission", channel: "channel", rocket: "rocket", ufo: "ufo", static: "static", crew: "crew", hydrate: "hydrate",
  printad: "ad", page: a => a[2] === "recipe" ? "recipe" : "page", classified: "classified", horoscope: "horoscope", meltdown: "reactor", raid: "raid", sub: "sub", bits: "bits" };
["transmission", "channel", "rocket", "ufo", "static", "crew", "hydrate", "doitlady", "meme", "printad", "page", "classified", "horoscope", "commercial",
 "meltdown", "raid", "sub", "fart", "bits"].forEach(k => { const f = FX[k]; if (f) FX[k] = (...a) => { jobs.push(() => { const sk = typeof SFX[k] === "function" ? SFX[k](a) : SFX[k]; if (sk) sfx(sk); return f(...a); }); pump(); }; });
function showPage(url, caption, ms, crop) {
  if (!url) return; const fig = el("figure", "adcard pop"); fig.style.margin = 0;
  const img = el("img"); img.src = asset(url); img.alt = caption; img.onerror = () => fig.remove();
  fig.append(img, el("figcaption", "", caption));
  fig.style.left = P.x + P.w / 2 - 280 + rand(80) + "px"; fig.style.top = 60 + rand(40) + "px"; fig.style.transform = `rotate(${rand(7) - 3}deg)`;
  if (inJob || openJobs) fig.dataset.q = 1;
  popups.appendChild(fig); setTimeout(() => close(fig), hold(ms)); busy(hold(ms) + INOUT);
}
// the redeems a reward can be bound to, and what each one is called in chat
const REDEEMS = {
  sticky: FX.sticky, transmission: FX.transmission, channel: FX.channel, rocket: FX.rocket, crew: FX.crew, hydrate: FX.hydrate,
  static: FX.static, doitlady: FX.doitlady, meme: FX.meme, ad: FX.printad, commercial: FX.commercial, magazine: (u, t) => FX.page(u, t, "magazine"),
  classified: FX.classified, recipe: (u, t) => FX.page(u, t, "recipe"), horoscope: FX.horoscope,
  surf: FX.channel, ufo: FX.ufo, fart: FX.fart, vote: () => { if (!DESK) startPoll(); },
  sound: (u, t) => setSound(/radio|music/i.test(t || "") ? "radio" : /tv|vcr/i.test(t || "") ? "tv" : "", u)   // "TV or Radio": one press swaps to the other
};

/* ---------- polls ---------- */
let poll = null;
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
function startPoll() {
  if (poll || tapes.length < 2) return; sfx("poll");
  const opts = []; while (opts.length < Math.min(3, tapes.length)) { const t = pick(tapes); if (!opts.includes(t) && t !== nowTape) opts.push(t); }
  const votes = new Map(); const list = el("ol"); opts.forEach(t => list.appendChild(el("li", "", `${t.title} (${t.year})`)));
  const tally = el("div", "big", "Type 1, 2 or 3 in chat");
  const p = popup({ title: "VOTE.EXE", w: 560, x: 1200, y: 40, html: [line("h3", "What's next on the VCR?"), list, tally], ms: 0 });
  poll = { opts, votes, tally };
  setTimeout(() => {
    const counts = opts.map((_, i) => [...votes.values()].filter(v => v === i).length);
    const win = counts.indexOf(Math.max(...counts)); tally.textContent = counts.some(Boolean) ? `Winner: ${opts[win].title}` : "No votes, so this tape keeps playing";
    if (counts.some(Boolean)) playTape(opts[win], "surf");   // nobody voted: nothing changes by itself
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
  if (DESK && /^(sound|tv|vcr|tape|rewind|radio|whatson|nowplaying)$/.test(c)) return;
  // !tv turns the TV on (and the radio off); !radio turns the radio on (and the TV off). !sound still works, quietly.
  if (c === "sound") { if (!cool("sound", user, boss)) return; const a = arg.toLowerCase(); return setSound(/radio|music|off/.test(a) ? "radio" : /tv|vcr|on/.test(a) ? "tv" : "", user); }
  if (c === "tv" || c === "vcr") { if (!cool("sound", user, boss)) return; const cat = (arg.toLowerCase().match(/50s|80s|90s/) || [])[0]; if (cat && cool("tape", user, boss)) nextTape(cat); return setSound("tv", user); }
  if (c === "tape" && cool("tape", user, boss)) { const a = arg.toLowerCase(); if (a === "list") return showTapes(); return nextTape((a.match(/50s|80s|90s/) || [])[0]); }
  if (c === "rewind" && cool("tape", user, boss)) return FX.rewind(user);
  if (c === "game" && games.length && cool("game", user, boss)) return playGame(pick(games.filter(g => g !== nowGame)));
  if (c === "radio") { if (arg === "list") return showRadio(); if (!cool("radio", user, boss)) return; const q = arg.toLowerCase().replace(/^lofi girl\s*/, ""); const r = arg ? radios.find(r => r.name.toLowerCase().startsWith(arg.toLowerCase())) || radios.find(r => r.name.toLowerCase().includes(q)) : null; if (r) nowRadio = r; setSound("radio", user); if (r) addLine("", `${user} tuned the radio to ${r.name}`, null, null, true); return; }
  if (c === "whatson" || c === "nowplaying") return popup({ title: "WHATSON.TXT", w: 560, x: 1200, y: 40, ms: 9000, html: [line("div", `VCR: ${nowTape ? nowTape.title + " (" + nowTape.year + ")" : "-"}`, "big"), line("div", `Computer: ${nowGame ? nowGame.title : "-"}`, "big"), line("div", soundMode === "tv" ? "Sound: the TV" : `Radio: ${nowRadio ? nowRadio.name : ""}`, "big")] });
  if (c === "ufo" && cool("ufo", user, boss)) return FX.ufo(user);
  if (c === "rocket" && cool("rocket", user, boss)) return FX.rocket(user, "");
  if (c === "static" && cool("static", user, boss)) return FX.static(user);
  if (c === "lurk") return addLine("", `${user} is lurking in the radar room`, null, null, true);
  // you and your mods only
  if (boss && c === "bind") { const name = arg.toLowerCase().trim(); if (REDEEMS[name]) { pendingBind = name; addLine("", `Redeem any text reward now to link it to "${name}"`, null, null, true); } else addLine("", `Effects: ${Object.keys(REDEEMS).join(", ")}`, null, null, true); return; }
  if (boss && c === "unbind") { for (const k in binds) delete binds[k]; try { localStorage.setItem("hlk-binds", "{}"); } catch (e) {} return addLine("", "All redeem links cleared", null, null, true); }
  if ((c === "poll" || c === "vote") && !DESK && (boss || cool("vote", user, boss))) return startPoll();
  if (boss && c === "fx" && REDEEMS[arg.split(" ")[0]]) return REDEEMS[arg.split(" ")[0]](user, arg.split(" ").slice(1).join(" "));
}
function showHelp() {
  const ol = el("ol"); (DESK ? ["!tv turns the TV on · !radio turns the radio on", "!tv space · !tv spooky · !stations", "!game"] : ["!tv turns the TV on · !radio turns the radio on", "!radio list · !tape 50s / 80s / 90s · !rewind", "!game"]).concat([ "!ufo · !rocket · !static", (DESK ? "!lurk" : "!whatson · !lurk"), "Channel points do even more"]).forEach(s => ol.appendChild(el("li", "", s)));
  popup({ title: "COMMANDS.TXT", w: 560, x: 1200, y: 40, ms: 12000, html: [line("h3", "Things you can do"), ol] });
}
function showTapes() { const ol = el("ol"); ["50s", "80s", "90s"].forEach(k => ol.appendChild(el("li", "", `!tape ${k} · ${tapes.filter(t => t.cat === k).length} tapes`))); popup({ title: "TAPES.TXT", w: 480, x: 1200, y: 40, ms: 9000, html: [line("h3", "The tape shelf"), ol] }); }
function showRadio() { const ol = el("ol"); radios.forEach(r => ol.appendChild(el("li", "", `!radio ${r.name.toLowerCase()}`))); popup({ title: "RADIO.TXT", w: 480, x: 1200, y: 40, ms: 10000, html: [line("h3", "Radio dial"), ol] }); }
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
  const t = msg.tags, user = t["display-name"] || (msg.prefix || "").split("!")[0];
  const badges = t.badges || "", boss = /broadcaster|moderator/.test(badges);
  if (msg.cmd === "PRIVMSG") {
    let text = msg.text; if (text.startsWith("\u0001ACTION ")) text = text.slice(8, -1);
    addLine(user, text, t.color, t.emotes); charge(1);
    if (/broadcaster/.test(badges) && !text.startsWith("!") && !t["custom-reward-id"]) ladySays(text);
    else greet(user, t["first-msg"] === "1");
    if (+t.bits > 0) FX.bits(user, +t.bits);
    if (t["custom-reward-id"]) { if (!sbUp) redeem({ user, text, reward: t["custom-reward-id"] }); return; }
    handle({ user, text, boss });
  }
  if (msg.cmd === "USERNOTICE") {
    const id = t["msg-id"], login = t["msg-param-login"] || "";
    if (id === "sub" || id === "resub") FX.sub(user, id === "resub" ? `${t["msg-param-cumulative-months"] || ""} months aboard` : "just subscribed");
    else if (id === "subgift") FX.sub(t["msg-param-recipient-display-name"] || "someone", `gift from ${user}`);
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
    s.visits++; sfx("welcome-back"); popup({ title: "WELCOME-BACK.TXT", w: 480, x: 1200, y: 40, ms: 7000, html: withPic("welcome-back", [line("h3", `Welcome back, ${user}!`), line("div", `Visit number ${s.visits + 1}. Your seat is warm.`, "big")]) });
  } else if (!s.last && firstEver) {
    sfx("hello"); popup({ title: "HELLO.TXT", w: 460, x: 1200, y: 40, ms: 7000, html: withPic("hello", [line("h3", "First transmission!"), line("div", `Welcome ${user}. Type !commands`, "big")]) });
  }
  if (s.last !== today) { s.last = today; seen[key] = s; store("hlk-seen", seen); }
}
// Lady K's notepad: what you type in chat pops up big near the drawing, since the mic is off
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
const SB = C.streamerbot || {}; let sbWs = null, sbUp = false;
const titleMap = {}; for (const [k, v] of Object.entries(C.redeemTitles || {})) titleMap[k.toLowerCase().replace(/[^a-z0-9]/g, "")] = v;
function say(text) { if (sbUp && SB.sayAction) sbWs.send(JSON.stringify({ request: "DoAction", id: "say" + Date.now(), action: { name: SB.sayAction }, args: { message: text } })); }
async function sbAuth(info) {
  const enc = s => new TextEncoder().encode(s), b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
  const secret = b64(await crypto.subtle.digest("SHA-256", enc((SB.password || "") + info.salt)));
  return b64(await crypto.subtle.digest("SHA-256", enc(secret + info.challenge)));
}
function sbConnect() {
  let tries = 0;
  const go = () => {
    try { sbWs = new WebSocket(SB.url || "ws://127.0.0.1:8080/"); } catch (e) { return again(); }
    const sub = () => sbWs.send(JSON.stringify({ request: "Subscribe", id: "hlk-sub", events: { Twitch: ["RewardRedemption", "Follow"] } }));
    let hello = false;
    sbWs.onopen = () => setTimeout(() => { if (!hello && sbWs.readyState === 1) { sub(); sbUp = true; addLine("", "Streamer.bot connected", null, null, true); } }, 1500);
    sbWs.onmessage = async e => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.request === "Hello") { hello = true; if (m.authentication) { sbWs.send(JSON.stringify({ request: "Authenticate", id: "hlk-auth", authentication: await sbAuth(m.authentication) })); } sub(); sbUp = true; tries = 0; addLine("", "Streamer.bot connected", null, null, true); return; }
      const ev = m.event; if (!ev || ev.source !== "Twitch") return; const d = m.data || {};
      const user = d.user_name || d.userName || (d.user && (d.user.name || d.user.display_name)) || d.displayName || "someone";
      if (ev.type === "Follow") return followed(user);
      if (ev.type === "RewardRedemption") {
        const title = (d.reward && d.reward.title) || d.rewardTitle || d.title || ""; const id = (d.reward && d.reward.id) || d.rewardId;
        const name = titleMap[title.toLowerCase().replace(/[^a-z0-9]/g, "")] || (C.redeems || {})[id] || binds[id];
        if (name && REDEEMS[name]) REDEEMS[name](user, d.user_input || d.userInput || d.input || "");
      }
    };
    sbWs.onclose = () => { sbUp = false; again(); };
  };
  const again = () => setTimeout(go, Math.min(60000, 3000 * ++tries));
  go();
}
function gift(user, count) { jobs.push(() => { sfx("gift"); popup({ title: "GIFT DROP", w: 480, y: 160, ms: 8000, html: withPic("gift", [line("h3", `${user} is gifting`), line("div", `${count} subs to the crew`, "big")]) }); }); pump(); }
function followed(user) { jobs.push(() => sfx("follow") || popup({ title: "NEW SIGNAL", w: 440, y: 160, ms: 7000, html: withPic("follow", [line("h3", "New follower"), line("div", `${user} tuned in. Thank you!`, "big")]) })); pump(); }
if (SB.on && !PREVIEW && !DEMO) sbConnect();

/* ---------- start ---------- */
setInterval(() => { const d = new Date(); $("clock").textContent = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }, 1000);
if (DESK) { tape.muted = true; ticker(); playGame(pick(games)); }
else { ticker(); nextTape(); playGame(pick(games)); label(); tuneRadio(nowRadio); }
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
  const firstClick = () => { removeEventListener("pointerdown", firstClick, true); if (soundMode === "radio") tuneRadio(nowRadio); applyLevels(); note.textContent = "🔊 Sound on. TV on and Radio on below swap between them, like !tv and !radio in chat."; };
  addEventListener("pointerdown", firstClick, true);
  const wrow = el("div", "walls"); wrow.appendChild(el("b", "", "Wall: "));
  Object.entries(WALLS).forEach(([k, w]) => { const b = el("button", "", w.name); b.title = w.credit; b.onclick = () => { setWall(k); wrow.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }; if (k === (stage.dataset.wall || "pasteup")) b.classList.add("on"); wrow.appendChild(b); });
  panel.appendChild(wrow);
  panel.appendChild(el("h4", "", "Try a redeem or alert"));
  const btns = {
    "Sticky note": () => FX.sticky(pick(people), "draw a ghost in a rocket"), "Transmission": () => FX.transmission(pick(people), "greetings from the moon base, keep drawing"),
    "Change channel": () => FX.channel(pick(people), "50s"), "Rewind": () => FX.rewind(), "Launch rocket": () => FX.rocket(pick(people), ""), "UFO": () => FX.ufo(pick(people)),
    "Static": () => FX.static(pick(people)), "Join the crew": () => FX.crew(pick(people)), "Hydrate": () => FX.hydrate(pick(people)), "Do it lady": () => FX.doitlady(pick(people)),
    "Funny old ad": () => FX.printad(pick(people)), "Magazine page": () => FX.page(pick(people), "", "magazine"), "Classified": () => FX.classified(pick(people)),
    "Recipe": () => FX.page(pick(people), "", "recipe"), "Horoscope": () => FX.horoscope(pick(people), pick(["", "", "I'm a Leo", "gemini", "born in march"])),
    "Vote": () => startPoll(), "New sub": () => FX.sub(pick(people), "just subscribed"),
    "Raid": () => FX.raid("SpaceAgeSally", 23), "Bits": () => FX.bits(pick(people), 500), "Fart": () => FX.fart(pick(people)), "Reactor": () => FX.meltdown(), "Welcome back": () => { seen["regular_rita"] = { visits: 4, last: "Mon Jan 01 2001" }; greet("regular_rita"); }, "TV on": () => setSound("tv", "you"), "Radio on": () => setSound("radio", "you"), "Lady K types": () => ladySays("thanks for the raid!! this ghost is getting a hat"), "!game": () => playGame(pick(games)), "!commands": () => showHelp()
  };
  for (const [label, fn] of Object.entries(btns)) { const b = el("button", "", label); b.type = "button"; b.onclick = fn; panel.appendChild(b); }
}
window.HLK_FX = FX;
})();
