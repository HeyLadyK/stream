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
if (DEMO && D.testOnly) Object.assign(D, D.testOnly);   // settings being tried out, on the test page only
// On stream only what Lady K has drawn is there: a part with no file isn't on any menu, and nothing gray ever shows. The test page shows stand-ins too (?drawn=1: as on stream)
const ONLY = D.onlyDrawn !== false && (!DEMO || /[?&]drawn=1\b/.test(location.search));
if (ONLY) [...Object.values(D.parts || {}), D.gear || {}].forEach(set => Object.keys(set).forEach(n => { if (!set[n].file) delete set[n]; }));
const GEAR = D.gear || {}, FEET = 0.94;
const SIZE = GAME ? D.sizeInGame || 150 : D.size || 170;
const HOP = Math.max(0, D.hopHeight == null ? 22 : D.hopHeight), SPEED = D.walkSpeed || 36, REST = D.restSeconds || [9, 26], FLIP = D.flip === true, TURN = Math.max(.05, D.turnSeconds || .4), WAVE = D.waveSeconds == null ? 3 : D.waveSeconds;
const MOST = Math.max(1, D.most || 10), QUIET = (D.quietMinutes || 120) * 60000;

/* ---------- where they may walk: along the top of the taskbar, left of the ticker and chat ---------- */
// top is the lowest edge of the iPad picture (or the game's screen); the strip is cut off there, so nothing can cover it
const LANE = GAME ? { x1: 62, x2: 1240, right: 1312, floor: 1037, top: 853 } : { x1: 62, x2: 1165, right: 1230, floor: 1037, top: 820 };
const yard = $("yard"), stage = $("stage");
Object.assign(yard.style, { top: LANE.top + "px", width: LANE.right + "px", height: LANE.floor + 6 - LANE.top + "px" });
// the big entrance on a redeem: how big, where, how slow (dudes-config.js)
const BIG = D.show === false ? 0 : D.showSize || 460, [BX, BY] = (GAME ? D.showSpotInGame : D.showSpot) || [172, 800], FLOAT = D.floatSeconds || 2, PAUSE = D.pauseSeconds == null ? .9 : D.pauseSeconds, FALL = D.dropSeconds || 1, WAITING = D.showWaiting == null ? 4 : D.showWaiting;
const roof = $("roof"), upper = $("upper"); upper.style.top = LANE.top + "px"; upper.style.setProperty("--float", FLOAT + "s");
const front = $("show"); front.style.top = LANE.top + "px"; front.style.setProperty("--float", FLOAT + "s");

/* ---------- the parts: Lady K's drawings, or plain gray stand-ins until there are any ---------- */
// Everything is drawn on one 2000 x 2000 canvas. One arm hangs from the shoulder dot and one leg from the hip dot; the page
// draws each twice, moves them to the edge of whichever body he has, and swings them from the dot to walk.
const U = 2000, SHOULDER = [1330, 1080], HIP = [1130, 1440], BRIM = 640;
const TYPES = ["body", "face", "hands", "legs"].filter(t => D.parts && D.parts[t]), PARTS = D.parts || {}, PICK = TYPES.filter(t => (D.choose || TYPES).includes(t) && (/body|face/.test(t) || Object.keys(PARTS[t]).length > 1)), CORE = PICK.filter(t => t !== "legs"), PLAIN = D.plain || {}, GROW = D.growth || [1, 1.13, 1.26, 1.38];
// PICK: what viewers choose. Shoes (legs) join it by themselves once there are two pairs; until then they're nowhere on the menu. CORE: what a
// redeem fills in when it's left out. Shoes aren't: nobody's change unless they ask, or say "surprise"
// A sub's own shape (subShapes in dudes-config.js): a body only that viewer can pick, while they're a sub. It's kept with the other bodies
// under "own:theirname", and titled(id) is the name people see. The test page has a gray one for moonbeam_mo
const OWN = {}, isOwn = n => !!n && !!((PARTS.body || {})[n] || {}).own, titled = n => isOwn(n) ? PARTS.body[n].name : n;
Object.entries({ ...(DEMO && !ONLY ? { moonbeam_mo: { file: "", name: "custom shape" } } : {}), ...(D.subShapes || {}) }).forEach(([login, d]) => {
  const k = low(login); if (!k || !d || !PARTS.body || (ONLY && !d.file)) return; OWN[k] = "own:" + k; PARTS.body[OWN[k]] = { ...d, name: low(d.name) || "my shape", own: k }; });
const FLOATS = !!PARTS.legs && !Object.keys(PARTS.legs).length;   // no leg drawn yet: he floats just above the taskbar
const svg = body => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2000 2000" width="400" height="400">${body}</svg>`);
const GRAY = 'fill="#bdbdbd" stroke="#555" stroke-width="34" stroke-dasharray="90 50"', STICK = 'fill="none" stroke="#555" stroke-width="58" stroke-linecap="round" stroke-linejoin="round"';
const LINE = 'fill="none" stroke="#444" stroke-width="40" stroke-linecap="round"', BLUE = 'fill="#9db8d6" stroke="#3c5876" stroke-width="30" stroke-dasharray="80 44"';
const LEG = `<path d="M1130 1440V1800" ${STICK}/>`, ARM = `<path d="M1330 1080Q1480 1110 1560 1230" ${STICK}/>`, dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#444"/>`;
const STANDIN = {   // simple test shapes, not art
  "body/heart": `<path d="M1000 860C900 590 560 640 600 960C630 1180 850 1360 1000 1500C1150 1360 1370 1180 1400 960C1440 640 1100 590 1000 860Z" ${GRAY}/>`,
  "body/banana": `<path d="M900 640C690 950 740 1350 1000 1500L1130 1480C960 1300 950 1000 1060 660Z" ${GRAY}/>`,
  "body/own:moonbeam_mo": `<path d="M1000 640L1360 850V1290L1000 1500L640 1290V850Z" ${GRAY}/>`,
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
  "gear/crown": `<path d="M720 640V330L860 470L1000 270L1140 470L1280 330V640Z" fill="#f2c230" stroke="#7a5a10" stroke-width="34" stroke-linejoin="round"/>`,
  "gear/bow tie": `<path d="M830 1210L1000 1280L830 1350Z M1170 1210L1000 1280L1170 1350Z" ${BLUE}/>`,
  "gear/glasses": `<circle cx="890" cy="950" r="112" fill="none" stroke="#3c5876" stroke-width="40"/><circle cx="1130" cy="950" r="112" fill="none" stroke="#3c5876" stroke-width="40"/><path d="M1002 930H1018" fill="none" stroke="#3c5876" stroke-width="40"/>`,
  "extra/sleeping face": `<path d="M850 940Q910 1010 970 940M1050 940Q1110 1010 1170 940M965 1110Q1010 1140 1055 1110" ${LINE}/>`,
  "extra/boxers": `<path d="M650 1470H1350L1375 1745H1045L1000 1640L955 1745H625Z" ${GRAY}/><path d="M645 1535H1355" ${LINE}/>`,
  "extra/floating Z": `<path d="M680 600H1320V790L960 1210H1320V1400H680V1210L1040 790H680Z" ${GRAY}/>`,
  "extra/cloud": `<path d="M720 1190A150 150 0 0 1 730 890A210 210 0 0 1 1110 800A180 180 0 0 1 1330 960A130 130 0 0 1 1290 1190Z" ${GRAY}/>`,
  "gear/balloon": `<path d="M1590 1270L1700 830" fill="none" stroke="#3c5876" stroke-width="22"/><circle cx="1700" cy="640" r="200" ${BLUE}/>`,
  "gear/roller skates": `<rect x="1050" y="1690" width="270" height="110" ${BLUE}/><circle cx="1110" cy="1845" r="36" fill="#3c5876"/><circle cx="1260" cy="1845" r="36" fill="#3c5876"/>`
};
const INK = s => s.replace('stroke="#555" stroke-width="58"', 'stroke="#111" stroke-width="58"');   // black arms and legs, white shoes, as Lady K wants them
const anyPart = { body: `<rect x="640" y="660" width="720" height="820" ${GRAY}/>`, face: STANDIN["face/happy"], hands: INK(STANDIN["hands/gloves"]), legs: INK(STANDIN["legs/boots"]).replace("#bdbdbd", "#fff"), gear: `<rect x="860" y="380" width="280" height="260" ${BLUE}/>` };
const PIC = {}, FIT = {}, TOPS = {}, BOX = {};   // id -> the picture; for a body, where its edges are; how far down a drawing starts
function pixels(src) {   // which of 200 x 200 squares have anything drawn in them; null if the picture won't load
  return new Promise(res => { const i = new Image(); i.onerror = () => res(null); i.onload = () => { try {
    const n = 200, cv = document.createElement("canvas"); cv.width = cv.height = n; const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n);
    const a = x.getImageData(0, 0, n, n).data, op = (px, py) => px >= 0 && py >= 0 && px < U && py < U && a[(Math.floor(py / 10) * n + Math.floor(px / 10)) * 4 + 3] > 90; op.dots = a; res(op); } catch (e) { res(null); } }; i.src = src; });
}
// The thin cream edge that keeps the black arms, legs and outlines clear of a black wall. Each drawing gets a cream copy, a little fatter, made
// once here. A Dude is then two of himself: all the cream ones behind, moving exactly the same, and his drawings on top. So the edge runs around
// the whole of him with no lines where the parts meet, and nothing has to be worked out again while he walks
const EDGE = { on: false, wide: 1.3, color: "#faf3e0", ...(D.edge || {}) }, RIM = {};   // RIM: a drawing's address -> its cream copy
function rim(src) {
  if (!EDGE.on || !src || RIM[src]) return; return new Promise(res => { const i = new Image(); i.onerror = () => res(); i.onload = () => {
    try {
      const n = Math.min(600, i.naturalWidth || 600), r = EDGE.wide / (D.size || 170) * n, sheet = () => { const c = document.createElement("canvas"); c.width = c.height = n; return c; };
      const a = sheet(), x = a.getContext("2d", { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n); const d = x.getImageData(0, 0, n, n); for (let k = 3; k < d.data.length; k += 4) if (d.data[k] < 40) d.data[k] = 0; x.putImageData(d, 0, 0);   // stray faint dots would grow into specks
      const b = sheet(), y = b.getContext("2d"); [r, r / 2].forEach(q => { for (let k = 0; k < 24; k++) y.drawImage(a, q * Math.cos(k * Math.PI / 12), q * Math.sin(k * Math.PI / 12)); });
      y.globalCompositeOperation = "source-in"; y.fillStyle = EDGE.color; y.fillRect(0, 0, n, n); RIM[src] = b.toDataURL("image/png"); const p = new Image(); p.onload = p.onerror = () => res(); p.src = RIM[src];
    } catch (e) { res(); } }; i.src = src; });
}
// The streaker's pixel patch, like the blurred square on TV: a plain block of big squares in the colors of the body it sits on. The black outline is left
// out and the light and dark squares follow one set pattern, so there's never anything to make out in it. Always solid: whatever happens, it's there
function blocks(f, dots) {
  const [dx, dy, z] = f.boxers, W = 7, H = 4, c = 96 * (z || 1), x0 = 1000 + dx - W * c / 2, y0 = 1480 + dy - f.dy - 95 * (z || 1), cells = [], shade = [0, .2, -.13, .1, -.22, .28, -.06];
  for (let r = 0; r < H; r++) for (let k = 0; k < W; k++) { let n = 0, s = [0, 0, 0];
    if (dots) for (let y = y0 + r * c; y < y0 + r * c + c; y += 10) for (let x = x0 + k * c; x < x0 + k * c + c; x += 10) { const i = (Math.floor(y / 10) * 200 + Math.floor(x / 10)) * 4; if (x < 0 || x >= U || y < 0 || y >= U || dots[i + 3] < 200 || Math.max(dots[i], dots[i + 1], dots[i + 2]) < 80) continue; n++; for (let q = 0; q < 3; q++) s[q] += dots[i + q]; }
    cells.push([r, k, n > 12 ? s.map(v => v / n) : null]); }
  const main = [0, 1, 2].map(q => { const v = cells.filter(e => e[2]).map(e => e[2][q]).sort((a, b) => a - b); return v[v.length >> 1]; }); cells.forEach(e => { if (e[2] && Math.hypot(...e[2].map((v, q) => v - main[q])) > 45) e[2] = main; });   // a patch of another color would look like something
  const some = cells.filter(e => e[2]), near = (r, k) => some.length ? some.reduce((a, b) => Math.hypot(b[0] - r, b[1] - k) < Math.hypot(a[0] - r, a[1] - k) ? b : a)[2] : [189, 189, 189];
  return svg(cells.map(([r, k, own]) => { const t = shade[(k * 3 + r * 5) % 7], v = (own || near(r, k)).map(q => Math.round(t > 0 ? q + (255 - q) * t : q * (1 + t))); return `<rect x="${(x0 + k * c).toFixed(1)}" y="${(y0 + r * c).toFixed(1)}" width="${(c + 1).toFixed(1)}" height="${(c + 1).toFixed(1)}" fill="rgb(${v})"/>`; }).join(""));
}
const CLOSE = D.closer || {}, IN = [.64, .77];   // how far the arms and legs are tucked in behind the body, and the way the arm runs (right, down) from the shoulder
const first = (from, to, step, ok) => { for (let v = from; step > 0 ? v <= to : v >= to; v += step) if (ok(v)) return v; return null; };
function fitBody(op) {   // so any shape works: legs and arms start at the body's own edge, and a hat sits on its own top
  const f = { gap: 130, dy: 0, left: 670, right: 1330, top: 700, hat: 1000, face: [0, 0, 1], neck: [0, 0] }; if (!op) return f;
  for (let g = 130; g >= 20; g -= 10) { const l = first(1990, 700, -10, y => op(1000 - g, y)), r = first(1990, 700, -10, y => op(1000 + g, y)); if (l != null && r != null) { f.gap = g; f.dy = Math.max(-400, Math.min(450, HIP[1] + 40 - Math.min(l, r))); break; } }
  const rows = [1040, 1060, 1080, 1100, 1120], R = rows.map(y => first(1990, 0, -10, x => op(x, y))).filter(v => v != null), L = rows.map(y => first(0, 1990, 10, x => op(x, y))).filter(v => v != null);
  if (R.length) { f.right = Math.max(...R) - 45; f.left = Math.min(...L) + 45; if (f.left > f.right) f.left = f.right = (f.left + f.right) / 2; }
  const t = first(0, 1990, 10, y => first(820, 1180, 10, x => op(x, y)) != null);
  if (t != null) { f.top = t; const xs = []; for (let x = 700; x <= 1300; x += 10) if (op(x, t + 30)) xs.push(x); if (xs.length) f.hat = (xs[0] + xs[xs.length - 1]) / 2; }
  // a body drawn off the guide lines, or a narrow one: the face and a bow tie move onto it. One drawn on the guide is left exactly as it is
  const any = y => first(0, 1990, 10, x => op(x, y)) != null, y1 = first(0, 1990, 10, any), y2 = first(1990, 0, -10, any); if (y1 == null) return f;
  const at = (part, y0, slack) => { const y = y1 + (y2 - y1) * part, ls = [], rs = []; [-40, 0, 40].forEach(d => { const a = first(0, 1990, 10, x => op(x, y + d)), b = first(1990, 0, -10, x => op(x, y + d)); if (a != null) { ls.push(a); rs.push(b); } });
    if (!ls.length) return [0, 0, 1]; const l = Math.min(...ls), r = Math.max(...rs), dx = (l + r) / 2 - 1000, dy = y - y0; return [Math.abs(dx) > 60 ? dx : 0, Math.abs(dy) > slack ? dy : 0, Math.min(1, (r - l) / 380)]; };
  f.face = at(.43, 1010, 110); f.neck = at(.76, 1280, 110); f.low = y2; f.across = y => { const a = first(0, 1990, 10, x => op(x, y)), b = first(1990, 0, -10, x => op(x, y)); return a == null ? null : [a, b]; };
  return f;
}
// The bottom of the shoe, measured from the hip. A long shoe on a swinging leg would dip its toe into the taskbar, so that leg is pulled up by as much as it dips
const SOLES = {}, dip = (deg, sole = []) => { const a = deg * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); return sole.length ? Math.max(0, Math.max(...sole.map(p => p[0] * n + p[1] * c)) - Math.max(...sole.map(p => p[1]))) : 0; };
async function loadPart(type, name, file) {   // a drawing that won't load: tried again on stream, a stand-in on the test page
  const id = type + "/" + name, own = STANDIN[id] || anyPart[type]; let src = file || svg(ONLY ? "" : own), op = await pixels(src);
  for (let i = 0; ONLY && file && !op && i < 3; i++) { await new Promise(r => setTimeout(r, 1500)); op = await pixels(src); }
  if (!op && file && !ONLY) { src = svg(own); op = await pixels(src); }
  PIC[id] = src; if (op && !/^extra\/(cloud|floating)/.test(id)) await rim(src);
  if (type === "body") { const f = FIT[name] = { ...fitBody(op), ...(((PARTS.body || {})[name] || {}).fit || {}) }; if (FLOATS) f.dy += Math.max(0, 1770 - f.dy - (f.low || 1480)); f.arms = f.arms == null ? CLOSE.arms || 0 : f.arms; f.legs = FLOATS ? 0 : f.legs == null ? CLOSE.legs || 0 : f.legs; f.dy += f.legs;
    if (!f.boxers) { const w = f.across && f.across(Math.round((1500 - f.dy) / 10) * 10); f.boxers = w ? [(w[0] + w[1]) / 2 - 1000, 0, Math.max(.7, Math.min(1.15, (w[1] - w[0] + 40) / 700))] : [0, 0, 1]; }
    if (RUNS && PIXELS) { const at = PIC["extra/pixels " + name] = blocks(f, op && op.dots); await rim(at); } }
  if (type === "legs") { const sole = SOLES[name] = []; for (let x = 0; op && x < U; x += 20) { const y = first(1990, HIP[1] + 200, -10, v => op(x, v)); if (y != null) sole.push([x - HIP[0], y - HIP[1]]); } }
  const t = op && first(0, 1990, 10, y => first(0, 1990, 10, x => op(x, y)) != null); TOPS[id] = t == null ? 640 : t;
  if (t == null) { BOX[id] = [500, 500, 1500, 1500]; return; }   // where the drawing is on its canvas, so the menu can show it up close
  const row = y => first(0, 1990, 10, x => op(x, y)) != null, col = x => first(0, 1990, 10, y => op(x, y)) != null; BOX[id] = [first(0, 1990, 10, col), t, first(1990, 0, -10, col) + 10, first(1990, 0, -10, row) + 10];
  if (type === "legs") BOX[id][1] = Math.max(t, BOX[id][3] - 260);   // the menu shows the shoe, not the whole leg
}

/* ---------- which redeem each part belongs to ---------- */
// Twitch rewards each have one set price, so each price is a redeem of its own with its own parts (tiers in dudes-config.js). The
// first one has every part that doesn't say otherwise. One with no reward name or no parts yet shows nowhere.
const TIERS = D.tiers || { basic: { reward: Object.keys(D.rewards || {}).find(t => D.rewards[t] === "customize") || "Customize my dude", cost: 0 } }, BASIC = Object.keys(TIERS)[0];
const partOf = (t, n) => (t === "gear" ? GEAR : PARTS[t] || {})[n] || {}, tierOf = (t, n) => TIERS[partOf(t, n).tier] ? partOf(t, n).tier : BASIC;
const ITEMS = Object.keys(TIERS).filter(q => TIERS[q].reward).flatMap(q => [...PICK, "gear"].flatMap(t => Object.keys(t === "gear" ? GEAR : PARTS[t] || {}).filter(n => tierOf(t, n) === q && !(t === "body" && isOwn(n))).map(name => ({ q, t, name })))).map((x, i) => ({ ...x, n: i + 1 }));
const ownItem = k => OWN[k] ? [{ q: tierOf("body", OWN[k]), t: "body", name: OWN[k], n: ITEMS.length + 1 }] : [];   // the number after all the others, so theirs stay the same
const REWARDS = { ...(D.rewards || {}) }; Object.entries(TIERS).forEach(([q, x]) => { if (x.reward) REWARDS[x.reward] = q === BASIC ? "customize" : "customize:" + q; });

/* ---------- what a viewer typed ---------- */
// "banana, grumpy, top hat" -> body banana, face grumpy, wearing the top hat. Small misspellings count; words that mean nothing here are skipped.
const FILLER = new Set("a an the and or with my me i to be of on for it its him her them his in is as at so um no not dude guy body face hands hand arms arm legs leg feet foot please pls plz make give want have like some plus wearing big bigger tiny small little cool one new just can you".split(" "));
const SHOES = PICK.includes("legs") ? ["shoe", "shoes"] : []; SHOES.forEach(w => FILLER.add(w));
const REROLL = new Set(["surprise", "random", "anything", "whatever", "dealers choice", "idk"].map(squash));
const VOCAB = [];
PICK.forEach(t => Object.entries(PARTS[t] || {}).forEach(([n, d]) => [t === "body" && isOwn(n) ? d.name : n, ...(d.words || [])].forEach(w => VOCAB.push({ w: squash(w), t, n, own: t === "body" ? d.own : null }))));
Object.entries(GEAR).forEach(([n, d]) => [n, ...(d.words || [])].forEach(w => VOCAB.push({ w: squash(w), t: "gear", n })));
const LONG = Math.max(2, ...[...PICK.flatMap(t => Object.entries(PARTS[t] || {}).map(([n, d]) => (t === "body" && isOwn(n) ? d.name : n))), ...Object.keys(GEAR)].map(n => n.split(/\s+/).length));   // words in the longest name
function apart(a, b) {   // how many letters two words are apart (a swapped pair counts as one)
  const d = [...Array(a.length + 1)].map((_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) { d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1); }
  return d[a.length][b.length];
}
function near(s, vocab) {   // the closest word that's close enough, or null
  if (s.length < 4) return null; let best = null, bd = 9;
  vocab.forEach(v => { if (v.w.length < 4) return; let d = apart(s, v.w); if (d > 1 && s.length >= 4 && v.w.startsWith(s)) d = 1.5;
    const ok = d <= 1.5 || (d === 2 && s.length >= 6 && v.w.length >= 6 && s[0] === v.w[0]); if (ok && d < bd) { bd = d; best = v; } });
  return best;
}
function read4(text, small, k) {   // small: the only little words that may stand beside a pick (for chat, where people also just talk). k: whose dude it's for
  const vocab = [...VOCAB.filter(v => v.own && v.own === k), ...VOCAB.filter(v => !v.own)];   // a sub's own shape is only a word when it's for them
  const words = (String(text || "").slice(0, 200).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/['\u2019]/g, "").match(/[\p{L}\p{N}]+/gu) || []).slice(0, 24);
  const used = words.map(() => false), out = { parts: {}, gear: [], off: [], reroll: false, said: [] };
  const take = (v, i, n) => { for (let k = i; k < i + n; k++) used[k] = true;
    if (v.t === "gear") { const minus = i > 0 && /^(no|without|remove|minus)$/.test(words[i - 1]); const l = minus ? out.off : out.gear;
      const all = minus ? [v.n, ...Object.keys(GEAR).filter(g => g !== v.n && (GEAR[g].slot || g) === (GEAR[v.n].slot || v.n) && squash(g).endsWith(v.w))] : [v.n];   // "no shades" takes off any pair of shades
      all.forEach(n => { if (!l.includes(n)) { l.push(n); out.said.push((minus ? "no " : "") + n); } }); }
    else if (!out.parts[v.t]) { const back = v.t === "legs" && /^(no|without|remove|minus)$/.test(words[i - 1] || "") && (D.plain || {}).legs, to = back || v.n;   // "no pink shoes" puts the usual ones back on
      out.parts[v.t] = to; out.said.push(titled(to)); } };   // two bodies typed: the first one counts
  const pass = (n, look) => { for (let i = 0; i + n <= words.length; i++) { if (used.slice(i, i + n).some(Boolean)) continue; const v = look(words.slice(i, i + n).join(""), n); if (v) take(v, i, n); } };
  const exact = s => vocab.find(v => v.w === s); for (let n = LONG; n > 0; n--) pass(n, exact);   // the longest names first, so "polka dot bow tie" isn't the plain one
  words.forEach((w, i) => { if (!used[i] && REROLL.has(w)) { used[i] = true; out.reroll = true; } });
  words.forEach((w, i) => { if ((small || FILLER).has(w)) used[i] = true; });
  for (let n = LONG; n > 1; n--) pass(n, s => s.length >= 6 ? vocab.find(v => v.w.length >= 6 && apart(s, v.w) <= 1) : null); pass(1, s => near(s, vocab));
  out.left = used.filter(u => !u).length; return out;
}

/* ---------- who has a dude and what he looks like: kept in this browser's storage (OBS keeps it between streams) ---------- */
const KEY = DEMO ? "hlk-dudes-demo" : "hlk-dudes";
const blank = () => ({ v: 2, off: false, who: {}, done: [], links: {}, shows: [], menus: [], board: { until: 0 } });
let S = null;
function read() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.who) return Object.assign(blank(), s); } catch (e) {} return S || blank(); }
// read fresh, change, write: the drawing and gaming scenes can both be loaded, and both hear every redeem. A redeem is only
// counted once (its id is kept), and its random picks come from that id, so both pages always land on the same dude.
function change(fn) {
  S = read(); const was = new Map(Object.entries(S.who).map(([k, r]) => [k, dressed(r)])); fn(S);
  for (const [k, r] of Object.entries(S.who)) { if (ids.has(k)) r.id = ids.get(k); if (dressed(r) !== (was.get(k) || "")) r.m = Date.now(); }   // m: when he last changed. The newest copy of him is the one that counts
  store();
}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const ids = new Map(), dressed = r => isPlain(r) ? "" : JSON.stringify([r.p, r.g, r.big]);   // ids: each viewer's Twitch number, from their chat
S = read();
const BYE = 12 * 3600000, SAMESTREAM = 3 * 3600000;
const isOut = r => r && r.out && Date.now() - (r.at || 0) < Math.min(QUIET, SAMESTREAM);
const isPlain = r => !r.p && !r.big && !(r.g && Object.keys(r.g).length);
const looks = r => Object.fromEntries(TYPES.map(t => { const have = PARTS[t] || {}, want = r.p && r.p[t]; return [t, want && have[want] ? want : have[PLAIN[t]] ? PLAIN[t] : Object.keys(have)[0]]; }));

const wears = r => { const g = r.g || {}; return Object.keys(GEAR).filter(id => g[GEAR[id].slot || id] === id); };
const outfit = r => ({ L: looks(r), worn: wears(r) });

function find(login, name) {   // by Twitch login; a display name in another alphabet can differ from it
  const l = low(login), n = low(name); if (S.who[l]) return l; if (S.who[n]) return n; return l || n;
}
function touch(s, login, name) { const k = find(login, name), r = s.who[k] || (s.who[k] = { n: name || login }); r.n = name || r.n; r.at = Date.now(); r.out = true; delete r.bye; return [k, r]; }
function join(login, name) {   // !dude: he comes out as he is
  if (!low(login) && !low(name)) return; let k; change(s => { [k] = touch(s, login, name); }); const had = actors.has(k), a = show(k); if (a && had) a.hop(2);
}
// Twitch gives everyone a number that stays when they change their name: whoever comes back under a new one keeps theirs
function linked(login, name, uid) {
  if (!/^\d{1,20}$/.test(uid || "")) return; S = read(); const k = find(login, name), r = S.who[k], old = Object.keys(S.who).find(x => x !== k && S.who[x].id === uid);
  ids.set(k, uid); if (!old) { if (r && r.id !== uid) change(() => {}); return; }
  ids.delete(old); change(s => { const a = s.who[old], b = s.who[k] || { out: false, at: a.at, bye: a.bye }, x = { ...a, ...b, n: name || login }; delete s.who[old];
    if (a.p || b.p) x.p = { ...a.p, ...b.p }; if (a.g || b.g) x.g = { ...a.g, ...b.g }; if (a.big || b.big) x.big = Math.min(GROW.length - 1, (a.big || 0) + (b.big || 0)); if (!x.bye) delete x.bye; s.who[k] = x; });
  if (ready && (actors.has(old) || actors.has(k))) sync();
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
// A crown is for subs. Twitch marks subs on every chat line, a typed reward's own line included; badge remembers the last one seen.
const badge = new Map(), asked = new Map(), forSubs = g => !!(GEAR[g] && GEAR[g].subs), subOnly = w => [...w.gear.filter(forSubs), ...(isOwn(w.parts.body) ? [w.parts.body] : [])];
const withhold = (w, no) => { w.gear = w.gear.filter(g => !no.includes(g)); if (no.includes(w.parts.body)) delete w.parts.body; w.said = w.said.filter(x => !no.map(titled).includes(x)); return titled(no[0]) + " is for subs"; };
function badges(login, name, sub) {
  S = read(); const k = find(login, name); badge.set(k, sub); const r = S.who[k], ask = asked.get(k), a = actors.get(k); if (!r) return;
  if (sub && ask && Date.now() - ask[1] < 60000) { asked.delete(k); change(s => { const x = s.who[k], from = outfit(x); x.g = x.g || {}; ask[0].forEach(g => { if (isOwn(g)) x.p = { ...x.p, body: g }; else x.g[GEAR[g].slot || g] = g; }); plan(s, k, from, ask[0].map(g => (isOwn(g) ? "body/" : "gear/") + g), ask[0].map(titled).join(", ")); }); shows(); }   // the redeem got here before the line that says they're a sub: the crown floats in now
  else if (!sub && (Object.values(r.g || {}).some(forSubs) || isOwn((r.p || {}).body))) { change(s => { const x = s.who[k], g = x.g || {}; Object.keys(g).forEach(sl => { if (forSubs(g[sl])) delete g[sl]; }); if (isOwn((x.p || {}).body)) { delete x.p.body; if (!Object.keys(x.p).length) delete x.p; } }); if (a && !a.act && a.mode !== "leave") a.dress(); }   // the sub ended
}
function redeem(what, login, name, text, key, src, sub) {   // what: grow, customize, or customize:<tier>
  if (!low(login) && !low(name)) return; let k, note = "", was = true; const [kind, tier = BASIC] = what.split(":"), mine = (t, n) => tierOf(t, n) === tier;
  if (kind === "customize" && MENU && !/^(cmd|menu)$/.test(src || "cmd")) { const w = read4(text, null, find(login, name)); if (!w.said.length && !w.reroll) return openMenu(login, name, key, src, tier); }   // nothing typed with it: the menu pops up
  change(s => {
    const id = find(login, name); if (!once(s, key || `${id}:${kind}:${text}:${Math.floor(Date.now() / 5000)}`, id, src === "menu" ? "picks" : kind, src || "cmd")) { k = null; return; }
    let r; [k, r] = touch(s, login, name); const roll = dice(key || id + Date.now());
    if (kind === "grow") { const top = GROW.length - 1; was = (r.big || 0) < top; r.big = Math.min(top, (r.big || 0) + 1); note = was ? "bigger" : "full size already"; return; }
    const want = read4(text, null, id), subOk = sub || badge.get(k), no = subOk ? [] : subOnly(want), from = outfit(r), now = from.L, had = r.p || {};
    if (src && src !== "cmd") keepTo(want, tier);   // a redeem only covers its own parts; Lady K and her mods can give any
    if (no.length) { note = withhold(want, no); if (subOk !== false) asked.set(k, [no, Date.now()]); }
    const p = Object.assign({}, had, want.parts), got = [];
    const other = t => { const rest = Object.keys(PARTS[t] || {}).filter(n => n !== now[t] && mine(t, n) && !(t === "body" && isOwn(n))); if (rest.length) got.push(p[t] = rest[roll(rest.length)]); };   // never the one he has already
    r.g = r.g || {};
    if (want.reroll) {   // "surprise": something new for everything they didn't name
      PICK.forEach(t => { if (!want.parts[t]) other(t); });
      if (!want.gear.length) { const free = Object.keys(GEAR).filter(g => !forSubs(g) && mine("gear", g) && !r.g[GEAR[g].slot || g] && !want.off.includes(g)); if (free.length) { want.gear.push(free[roll(free.length)]); got.push(want.gear[0]); } }
    } else if (src === "menu") { /* just what they picked: the rest of him stays as it is */ } else if (CORE.some(t => want.parts[t])) CORE.forEach(t => { const all = Object.keys(PARTS[t] || {}).filter(n => mine(t, n) && !(t === "body" && isOwn(n))); if (!p[t] && all.length) p[t] = all[roll(all.length)]; });
    else if (!want.said.length && CORE.length && !(no.length && subOk !== false)) { const open = CORE.filter(t => !had[t]); (open.length ? open : [CORE[roll(CORE.length)]]).forEach(other); }
    if (got.length) note = (note ? note + ", so a surprise: " : "surprise: ") + got.join(", ");
    if (Object.keys(p).length) r.p = p; want.off.forEach(g => { const sl = GEAR[g].slot || g; if (r.g[sl] === g) delete r.g[sl]; }); want.gear.forEach(g => { r.g[GEAR[g].slot || g] = g; });
    note = note || want.said.slice(0, 3).join(", ");
    plan(s, k, from, [...PICK.filter(t => want.parts[t]).map(t => t + "/" + want.parts[t]), ...want.gear.map(g => "gear/" + g)], note, key);
  });
  if (!k) return sync(); if (kind !== "grow") return shows();
  const had = actors.has(k), a = show(k); if (!a) return;
  if (!a.act) a.dress(null, had && was); a.name(note); if (had) setTimeout(() => a.hop(was ? 1 : 3, true), 900);
}

function keepTo(want, tier) {   // drops parts that belong to another redeem, and says which one the first of them is in
  const out = [...Object.entries(want.parts), ...want.gear.map(g => ["gear", g])].filter(([t, n]) => tierOf(t, n) !== tier); if (!out.length) return "";
  out.forEach(([t, n]) => { if (t === "gear") want.gear = want.gear.filter(g => g !== n); else delete want.parts[t]; want.said = want.said.filter(x => x !== titled(n)); });
  const at = TIERS[tierOf(...out[0])].reward; return titled(out[0][1]) + (at ? " is in " + at : " isn't out yet");
}

/* ---------- the pick menu ---------- */
// "Customize my dude" puts a menu up with the viewer's name on it. Every part has a number, straight from dudes-config.js. Only
// that viewer's chat counts. They get two minutes for the first pick, and each pick gives them another minute; then he makes his big entrance.
// Viewers see the stream late and take a while to read it. So someone who picked nothing before it closed can still type their numbers for a
// few minutes: the menu comes back up for them, and only after that do the points go back.
// Two viewers can use the same menu at once: it lists both names, each with their own picks and their own time.
const MENU = D.menu === false ? 0 : (D.menuSeconds || 120) * 1000, NEXT = (D.menuNextSeconds || 60) * 1000, LATE = (D.menuLateSeconds == null ? 15 : D.menuLateSeconds) * 1000, FORGIVE = Math.max(LATE, (D.menuLateMinutes == null ? 3 : D.menuLateMinutes) * 60000), NAMES = D.menuNames || 3;
const GROUP = { body: "body", bodies: "body", face: "face", faces: "face", hat: "gear", hats: "gear", accessory: "gear", accessories: "gear", extra: "gear", extras: "gear", gear: "gear" }, HEADS = { body: "Body", face: "Face", hands: "Arms", legs: "Shoes", gear: "Accessories" };
SHOES.forEach(w => { GROUP[w] = "legs"; });
const SMALL = new Set((SHOES.join(" ") + " a an the and or with my i want have give me please pls plz no not plus wearing body face number type typed ok okay").trim().split(" ")), DONE = /^(done|finished|finish)$/;
function menuRead(text, tier = BASIC, k = "") {   // "2 5 8", "face 2, hat 1", "banana, grumpy", "no 8", "done". Null when it's just someone chatting
  const w = String(text || "").replace(/@\S+/g, " ").toLowerCase().match(/\p{L}[\p{L}\p{M}'\u2019]*|\d+/gu) || [], out = []; let done = false;
  for (let i = 0; i < w.length; i++) {
    if (DONE.test(w[i])) { done = true; if (/^(im|i'm|i\u2019m|all)$/.test(out[out.length - 1] || "")) out.pop(); continue; }
    const g = GROUP[w[i]], n = g && /^\d/.test(w[i + 1] || "") ? w[++i] : /^\d/.test(w[i]) ? w[i] : null; if (n == null) { out.push(w[i]); continue; }
    const its = [...ITEMS, ...ownItem(k)].filter(x => x.t === (n === w[i] && g ? g : x.t)), own = its.filter(x => x.q === tier), hit = own.find(x => x.n === +n) || (g && own[+n - 1]) || its.find(x => x.n === +n); out.push(hit ? titled(hit.name) : "?" + n);   // "face 5" and "face 2" can both mean the second face
  }
  let got = read4(out.join(" "), SMALL, k);
  const bodied = w => VOCAB.some(v => v.t === "body" && v.w === squash(w || ""));
  if (SHOES.length && got.left) got = read4(out.map((x, i) => PARTS.legs[x + " shoes"] && !SHOES.includes(out[i + 1]) && !bodied(out[i + 1]) ? x + " shoes" : x).join(" "), SMALL, k);   // "pink" is the pink shoes, "pink donut" isn't
  const many = got.said.length + (got.reroll ? 1 : 0);
  return (many || done) && (!got.left || (many > 1 && got.left === 1)) ? { ...got, done } : null;
}
const span = m => picksOf(m).length ? NEXT : MENU, shown = m => m.until > Date.now(), over = m => m.until && Date.now() > m.until + (picksOf(m).length ? LATE : FORGIVE);
const picksOf = m => [...PICK.map(t => titled(m.parts[t])).filter(Boolean), ...m.gear, ...m.off.map(g => "no " + g), ...(m.reroll ? ["surprise"] : [])];
function openMenu(login, name, key, src, tier = BASIC) {
  let fresh = true, extra = false; const now = Date.now();
  change(s => { const k = find(login, name), id = key || k + ":menu:" + Math.floor(now / 5000); if (!once(s, id, k, "menu", src || "cmd")) { fresh = false; return; }
    const mine = s.menus.find(m => m.k === k); if (mine) { extra = true; if (mine.until) mine.until = now + span(mine); return; }   // they already have one up
    s.menus.push({ id, k, q: tier, login: login || name, name: name || login, at: now, until: 0, parts: {}, gear: [], off: [], reroll: false, sub: false, note: "" }); });
  const no = S.off || !ITEMS.some(x => x.q === tier);
  if (fresh && (extra || no)) { if (no) change(s => { s.menus = s.menus.filter(m => m.id !== key); }); used(key, false); }
  menus();
}
function picked(login, name, text, sub) {   // a chat line from someone whose menu is up. True if it was a pick
  S = read(); const k = find(login, name); if (!S.menus.some(m => m.k === k)) return false;
  const got = menuRead(text, S.menus.find(m => m.k === k).q, k); if (!got) return false; let end = null;
  change(s => { const m = s.menus.find(x => x.k === k); if (!m) return; const slot = g => GEAR[g].slot || g; m.sub = sub; m.note = keepTo(got, m.q);
    const no = sub ? [] : subOnly(got); if (no.length) m.note = withhold(got, no);
    Object.assign(m.parts, got.parts); got.gear.forEach(g => { m.gear = [...m.gear.filter(x => slot(x) !== slot(g)), g]; m.off = m.off.filter(x => x !== g); });
    got.off.forEach(g => { m.gear = m.gear.filter(x => x !== g); if (!m.off.includes(g)) m.off.push(g); }); m.reroll = m.reroll || got.reroll;
    m.until = Date.now() + span(m); if (got.done) end = m.id; });
  if (end) shut(end); menus(); return true;
}
function shut(id) {   // time's up, or they typed done
  let m; change(s => { m = s.menus.find(x => x.id === id); s.menus = s.menus.filter(x => x.id !== id); }); if (!m) return;
  const list = picksOf(m); used(id, list.length > 0); if (list.length) redeem("customize:" + m.q, m.login, m.name, list.join(", "), "menu" + id, "menu", m.sub);
}
let wasOn = 0;   // when the entrance that's on now began
function menus() {   // twice a second: who's up, whose time is over
  if (!ready || !MENU) return; S = read(); const now = Date.now(), on = !!onNow; if (S.off) { S.menus.forEach(m => used(m.id, false)); if (S.menus.length) change(s => { s.menus = []; }); return draw([]); }
  if (!on) S.menus.filter(over).forEach(m => shut(m.id));
  // the entrance uses the same corner. The menu steps aside for it, and whoever was picking gets their full time again after
  if (wasOn && !on && S.menus.some(m => m.until > wasOn)) change(s => s.menus.forEach(m => { if (m.until > wasOn) m.until = now + span(m); })); wasOn = on ? wasOn || now : 0;
  const live = S.menus.filter(shown), wait = S.menus.filter(m => !m.until), q = (live[0] || wait[0] || {}).q, other = wait.findIndex(m => m.q !== q), go = wait.slice(0, Math.max(0, Math.min(NAMES - live.length, other < 0 ? 9 : other))).map(m => m.id);
  if (!on && go.length) change(s => { s.board.until = 0; s.menus.forEach(m => { if (go.includes(m.id)) m.until = now + MENU; }); });   // names share a menu when it's the same redeem; a different one waits for this to close
  const up = on ? [] : S.menus.filter(m => m.until > now); draw(up, S.menus.filter(m => !m.until).length, !on && !up.length && S.board.until > now ? S.board.until : 0);
}
// !menu, free for anyone: every part, grouped by the redeem it belongs to, to look at before spending points. A redeemed menu always comes first
const LOOK = (D.lookSeconds || 45) * 1000, LOOKREST = (D.lookCooldownMinutes == null ? 3 : D.lookCooldownMinutes) * 60000, LOOKWORD = low(D.lookCommand == null ? "!menu" : D.lookCommand);
function board(boss) {
  S = read(); const now = Date.now(); if (!MENU || S.off || onNow || line.length || S.menus.some(m => !m.until || shown(m)) || S.board.until > now || (!boss && now - S.board.until < LOOKREST)) return;
  change(s => { s.board.until = now + LOOK; }); menus();
}
const HUGE = D.menuBig === true && ((GAME ? D.menuBigBoxInGame : D.menuBigBox) || [68, 30, 1114, 800]);
const thumb = (t, x) => { const th = el("div", "th"), i = el("img"), [x1, y1, x2, y2] = BOX[t + "/" + x.name], z = 1 / Math.max(x2 - x1, y2 - y1, 300); i.alt = ""; i.src = PIC[t + "/" + x.name];
  Object.assign(i.style, { width: U * z * 100 + "%", left: 50 - (x1 + x2) / 2 * z * 100 + "%", top: 50 - (y1 + y2) / 2 * z * 100 + "%" }); th.append(i); return th; };
// The big menu's grid. Each kind of part under its own word, next to each other when there's room. The cells are as big as they can be, and
// get smaller by themselves as Lady K draws more. counts: how many parts of each kind -> { cell, high, spots: [{ x, y, cells: [[x, y]] }] }
function grid(counts, W, H) {
  const HEAD = 34, GAP = 8, APART = 34;
  for (let cell = 210; ; cell -= 2) {
    const high = Math.round(cell * .82), per = Math.max(1, Math.floor((W + GAP) / (cell + GAP))), wide = n => Math.min(n, per) * (cell + GAP) - GAP; let x = 0, y = 0, tall = 0; const spots = [];
    for (const n of counts) { if (x && x + APART + wide(n) > W) { y += tall + 10; x = tall = 0; } else if (x) x += APART;
      spots.push({ x, y, w: wide(n), cells: [...Array(n)].map((_, i) => [x + i % per * (cell + GAP), y + HEAD + Math.floor(i / per) * (high + GAP)]) }); x += wide(n); tall = Math.max(tall, HEAD + Math.ceil(n / per) * (high + GAP)); }
    if (y + tall <= H || cell <= 70) return { cell, high, spots };
  }
}
const LOOKBIG = !!HUGE && D.lookBig !== false;   // !menu comes up in the same big layout
function drawBig(box, up, more, list, own, eg, look) {
  const [L, T, W, H] = HUGE, solo = up.length === 1 ? picksOf(up[0]) : [], top = el("div", "top" + (up.length > 1 || (look && Object.keys(TIERS).filter(q => list.some(x => x.q === q)).length > 1) ? " many" : "")), foot = el("div", "foot"), kids = [top, foot];
  Object.assign(box.style, { left: L + "px", top: T + "px", width: W + "px", height: H + "px" }); top.append(el("h1", "", (look && D.lookTitle) || D.menuTitle || "Customize your dude"));
  const sold = look ? Object.keys(TIERS).filter(q => list.some(x => x.q === q)) : [null];   // someone only looking sees every reward with its cost, and how to get one
  if (look) { sold.forEach(q => top.append(timed(TIERS[q].reward, TIERS[q].cost ? TIERS[q].cost.toLocaleString("en-US") + " channel points" : "", look, LOOK))); foot.append(el("p", "how", howToGet())); }
  else { up.forEach(m => top.append(whoRow(m))); foot.append(el("p", "how", (D.menuHow || "Type the numbers you want in chat, like {eg}.").replace("{eg}", eg))); if (more) foot.append(el("p", "next", "+ " + more + " waiting")); foot.append(el("p", "end", D.menuDone || "Type done when you're finished")); }
  const kinds = [...sold.flatMap((q, n) => [...PICK, "gear"].map(t => [t, (HEADS[t] || t) + (n && TIERS[q].cost ? ", " + TIERS[q].cost.toLocaleString("en-US") + " points" : ""), list.filter(x => x.t === t && !x.only && (!q || x.q === q))])), ...own.map(m => ["body", up.length > 1 ? "Only for " + m.only : "Only for you", list.filter(x => x.only === m.only)])].filter(k => k[2].length);
  const g = grid(kinds.map(k => k[2].length), W - 10 - 28, H - 10 - 112 - 76 - 20); box.style.setProperty("--cell", g.cell + "px");
  kinds.forEach(([t, head, its], n) => { const at = g.spots[n], h = el("h2", "", head), put = (e, x, y) => Object.assign(e.style, { left: 14 + x + "px", top: 112 + 12 + y + "px" }); put(h, at.x, at.y); h.style.width = at.w + "px"; kids.push(h);
    its.forEach((x, i) => { const word = (t === "gear" && GEAR[x.name].menu) || titled(x.name), d = el("div", "it" + (solo.includes(titled(x.name)) ? " on" : "")), name = el("span", "", word); put(d, ...at.cells[i]); d.style.width = g.cell + "px"; d.style.height = g.high + "px";
      name.style.fontSize = Math.min(g.cell * .2, (g.cell - 10) / (word.length * .41)).toFixed(1) + "px"; d.append(el("b", "", x.n), thumb(t, x), name); if (t === "gear" && forSubs(x.name)) d.append(el("em", "", "subs")); kids.push(d); }); });
  box.replaceChildren(...kids); behind();
}
const timed = (name, note, until, long) => { const d = el("div", "who"), bar = el("i"), left = Math.max(0, until - Date.now()); d.append(el("b", "", name), el("span", "", note), bar); bar.style.setProperty("--from", Math.min(1, left / long)); bar.style.animationDuration = left + "ms"; return d; };
const whoRow = m => timed(m.name, m.note || picksOf(m).join(", ") || "picking\u2026", m.until, span(m));
const howToGet = () => (D.lookHow || "To dress yours up, redeem {reward} with channel points. Then type your numbers in chat.").replace("{reward}", (TIERS[BASIC] || {}).reward || "it");
// An alert's card comes up over the drawing too. It stays in front: the big menu has a gap where the card is, and whoever is picking gets time back after
let blocked = false;
function behind() {
  const box = $("menu"), big = HUGE && box.classList.contains("big"), [L, T, W, H] = HUGE || [], hit = big ? pops.filter(([l, t, r, b]) => l < L + W && r > L && t < T + H && b > T) : [], up = big && box.classList.contains("up");
  box.style.clipPath = hit.length ? `path(evenodd, "M-20 -20H${W + 20}V${H + 20}H-20Z${hit.map(([l, t, r, b]) => `M${l - L} ${t - T}H${r - L}V${b - T}H${l - L}Z`).join("")}")` : "";
  if (blocked && !hit.length && S.menus.some(shown)) change(s => s.menus.forEach(m => { if (shown(m)) m.until = Math.max(m.until, Date.now() + Math.min(40000, span(m))); })); blocked = !!(up && hit.length);
}
const [MX, MY, MW, MH] = (GAME ? D.menuBoxInGame : D.menuBox) || [6, 10, 190, 800]; let drawn = "";
function draw(up, more = 0, look = 0) {
  const mine = up.flatMap(m => badge.get(m.k) === false ? [] : ownItem(m.k).map(x => ({ ...x, only: m.name }))).filter(x => x.q === up[0].q), box = $("menu"), key = JSON.stringify([up, more, look, mine]); if (key === drawn) return; drawn = key; box.classList.toggle("up", !!(up.length || look)); if (!up.length && !look) return;   // it fades with what was on it
  Object.assign(box.style, { left: MX + "px", top: MY + "px", width: MW + "px" }); const solo = up.length === 1 ? picksOf(up[0]) : [], kids = [el("h1", "", (look && D.lookTitle) || D.menuTitle || "Customize your dude")], q = up.length ? up[0].q : null, list = q ? [...ITEMS.filter(x => x.q === q), ...mine] : ITEMS;
  up.forEach(m => kids.push(whoRow(m)));
  const eg = PICK.concat("gear").map(t => list.filter(x => x.t === t && !x.only && !(t === "gear" && forSubs(x.name)))).filter(l => l.length).map(l => l[Math.min(1, l.length - 1)].n).join("\u00a0");
  const huge = up.length ? !!HUGE : LOOKBIG; box.classList.toggle("big", huge); if (huge) return drawBig(box, up, more, list, mine, eg, up.length ? 0 : look); box.style.height = ""; box.style.clipPath = "";
  if (more) kids.push(el("p", "next", "+ " + more + " more waiting"));
  kids.push(el("p", "how", (look ? howToGet() : D.menuHow || "Type the numbers you want in chat, like {eg}.").replace("{eg}", eg)));
  if (!look) kids.push(el("p", "end", D.menuDone || "Type done when you're finished"));
  Object.keys(TIERS).forEach(tier => { if (look && list.some(x => x.q === tier)) kids.push(el("h3", "", TIERS[tier].reward), el("p", "cost", TIERS[tier].cost ? TIERS[tier].cost.toLocaleString("en-US") + " points" : ""));
   [...[...PICK, "gear"].map(t => [t, HEADS[t] || t, x => x.t === t && !x.only]), ...mine.map(m => ["body", up.length > 1 ? "Only for " + m.only : "Only for you", x => x.only === m.only])].forEach(([t, head, ok]) => { const its = list.filter(x => ok(x) && x.q === tier); if (!its.length) return; kids.push(el("h2", "", head));
    its.forEach(x => { const d = el("div", "it" + (solo.includes(titled(x.name)) ? " on" : "")); d.append(el("b", "", x.n), thumb(t, x), el("span", ...(w => [w.length > 13 ? "long two" : w.length > 8 ? "long" : "", w])((t === "gear" && GEAR[x.name].menu) || titled(x.name)))); if (t === "gear" && forSubs(x.name)) d.append(el("em", "", "subs")); kids.push(d); }); }); });
  box.replaceChildren(...kids); let h = 50; do box.style.setProperty("--row", h + "px"); while (box.offsetHeight > MH && (h -= 2) >= 20);   // more parts: smaller rows, so it always fits
}
// The Worker can give the points back when nothing was picked, and tick the redeem off when something was
function used(key, yes, tries = 0) {
  const [base, word] = workerAt(); if (!/^wk/.test(key || "") || !base) return;
  fetch(`${base}/used?key=${encodeURIComponent(word)}`, { method: "POST", body: JSON.stringify({ id: key.slice(2), picked: yes }) }).then(r => { if (r.status >= 500) throw 0; }).catch(() => { if (tries < 3) setTimeout(() => used(key, yes, tries + 1), 4000 * (tries + 1)); });
}

/* ---------- the big entrance ---------- */
// A redeem writes down what changed, next to the dudes themselves, so the drawing and gaming scenes both play it.
function plan(s, k, from, picks, note, key) {
  s.shows.push({ id: key || k + Date.now() + Math.random(), k, from, to: outfit(s.who[k]), picks, note, at: Date.now() }); s.shows.splice(0, Math.max(0, s.shows.length - 20));
}
const PART = t => t.slice(0, t.indexOf("/")), NAME = t => t.slice(t.indexOf("/") + 1);
function steps(from, to, picks) {   // one thing at a time: the body, the face, then each accessory
  const out = [], cur = { L: { ...from.L }, worn: [...from.worn] }, slot = g => GEAR[g].slot || g, same = TYPES.every(t => from.L[t] === to.L[t]) && String(from.worn) === String(to.worn);
  const moves = t => from.L[t] !== to.L[t] || (same && picks.includes(t + "/" + to.L[t]));   // picking what he already has still shows it
  const step = (fly, off) => out.push({ fly, off, look: { L: { ...cur.L }, worn: [...cur.worn] } });
  TYPES.filter(moves).forEach(t => { const old = cur.L[t]; cur.L[t] = to.L[t]; step(t + "/" + to.L[t], (t === "face" || t === "legs") && old && old !== to.L[t] && !moves("body") ? [t + "/" + old] : []); if (t === "body" && moves("face")) out[out.length - 1].look.L.face = null; });
  const added = to.worn.filter(g => !from.worn.includes(g) || (same && picks.includes("gear/" + g))), lost = from.worn.filter(g => !to.worn.includes(g));
  lost.filter(g => !added.some(a => slot(a) === slot(g))).forEach(g => { cur.worn = cur.worn.filter(x => x !== g); step(null, ["gear/" + g]); });
  added.forEach(g => { const old = lost.filter(x => slot(x) === slot(g)); cur.worn = [...cur.worn.filter(x => x !== g && !old.includes(x)), g]; step("gear/" + g, old.map(x => "gear/" + x)); });
  return out;
}
const VIEW = new Map(), line = [], played = new Set(S.shows.map(x => x.id)); let onNow = null;   // VIEW: how someone waiting for their turn looks until then
function shows() {   // whatever has been redeemed and not shown on this page yet
  if (!ready) return;
  S.shows.filter(x => !played.has(x.id)).forEach(x => {
    played.add(x.id); if (S.off || !S.who[x.k]) return;
    const list = BIG ? steps(x.from, x.to, x.picks) : [], mine = (onNow && onNow.k === x.k && onNow.open && onNow) || line.find(q => q.k === x.k);
    if (list.length && mine) { mine.steps.push(...list); mine.note = x.note; return; }   // the same viewer again: it joins the one that's on or waiting
    if (list.length && line.length < WAITING) { line.push({ k: x.k, steps: list, note: x.note, at: Date.now() }); if (!VIEW.has(x.k)) VIEW.set(x.k, x.from); return; }
    onTheSpot(x.k, x.to.worn.find(g => !x.from.worn.includes(g)), x.note);
  });
  next();
}
function onTheSpot(k, fresh, note) { const had = actors.has(k), a = show(k); if (!a) return; a.dress(had ? fresh : null); a.name(note); if (had) setTimeout(() => a.hop(1, true), 900); }
function next() {
  if ([...actors.values()].some(a => a.bolt)) return;   // somebody is on a streak lap: his turn comes right after
  while (!onNow && line.length) {
    const q = line.shift(), late = Date.now() - q.at > 120000, here = actors.has(q.k), a = !late && show(q.k, BX);
    if (!a) { VIEW.delete(q.k); if (late) { const b = show(q.k); if (b) b.dress(); } continue; }   // the page was asleep (another scene was up): he just has his things on
    onNow = q; q.open = true; a.star(q, here);
  }
}
const SKIP = new Set([...(D.skip || []), ...(C.bots || [])].map(low));
function chatted(login, name, mine, uid, sure, words, id) {   // he hops. The first time someone chats they get a plain one, free; on later streams the same one comes back
  S = read(); let k = find(login, name), r = S.who[k];
  if (!r && (D.free === false || mine || SKIP.has(low(login)) || S.off)) return;
  if (r && r.bye && Date.now() - r.bye < BYE) return; const asked = Date.now();
  const on = info => {   // info: what the Worker says about this viewer, or null when it can't say (then everyone gets one)
    if (D.followersOnly !== false && !sure && info && info.follows === false) return;
    S = read(); r = S.who[k = find(login, name)]; const had = actors.has(k), tell = !had && !mine && info && info.customize && untold(r);
    if (tell || !r || !isOut(r) || Date.now() - (r.at || 0) > 20000) change(s => { let x; [k, x] = touch(s, login, name); if (tell) x.told = Date.now(); });
    const a = show(k); if (a && had) a.hop(1); else if (a && tell) greet(a);
    if (a && words && !unsaid.some(([test, at]) => at > asked && test({ id }, a))) a.say(words, id);
  };
  const wait = actors.has(k) ? null : about(uid); if (wait) wait.then(on); else on(null);
}
// The shop-alerts Worker says whether someone follows, and whether "Customize my dude" is on. Only asked when somebody walks on, never
// kept anywhere, and no answer (not connected, Twitch down) means dudes walk out for everyone and nobody is told to redeem anything.
const heardOf = new Map(); let pretend = { follows: true, customize: true };   // pretend: for the test page
function about(uid) {
  if (DEMO) return Promise.resolve(pretend); const [base, key] = workerAt(); if (!base || !/^\d+$/.test(uid || "")) return null;
  const had = heardOf.get(uid); if (had && Date.now() - had[0] < 60000) return had[1]; if (heardOf.size > 500) heardOf.clear();
  const late = new Promise(res => setTimeout(() => res(null), 4000)), said = fetch(`${base}/dude?key=${encodeURIComponent(key)}&id=${uid}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
  const p = Promise.race([said, late]); heardOf.set(uid, [Date.now(), p]); return p;
}
const workerAt = () => { const q = new URLSearchParams(location.search), b = (q.get("shop") || "").replace(/\/+$/, ""); return [/^https:\/\//.test(b) ? b : "", q.get("shopkey") || ""]; };

/* ---------- a new viewer's dude says how to dress him ---------- */
const HINT = D.hint === false ? 0 : D.hintSeconds || 12; let telling = null;
// once for each viewer, while the reward is on, and only if they've never changed him. One bubble at a time
const untold = r => HINT && !telling && (!r || (isPlain(r) && (!r.told || Date.now() - r.told < 10000)));
function greet(a) {
  if (telling || a.act) return; telling = a; a.to = Math.max(LANE.x1 + 30, pile() + 45); a.mode = "walk"; a.dir = 1;
}
function bubble(a) {   // he has stopped at the left: the words come up beside him, over nothing but the strip he walks on
  const b = $("hint"), [x, y] = String(D.hintText || "Redeem {reward} to dress me up.").split("{reward}"); b.replaceChildren(x, el("b", "", TIERS[BASIC].reward), y || "");
  b.style.left = a.x + a.box * .3 + "px"; b.style.top = LANE.floor - 54 + "px"; b.classList.add("up");
}
function hush(a) { if (telling !== a) return; telling = null; $("hint").classList.remove("up"); }
function sendOff(login) { let k; change(s => { k = find(login, login); const r = s.who[k]; if (r) { r.out = false; r.bye = Date.now(); } }); const a = actors.get(k); if (a) a.leave(); }

/* ---------- the FART reward: the viewer's own dude does it ---------- */
// It's Lady K's own reward, heard from Streamer.bot like the others (its title comes from redeemTitles in ../config.js), so there is
// nothing to set up. The overlay plays the sound, and each time it picks one it moves its place in "hlk-fart" in the storage both
// pages share. That's the cue here, so he goes when the sound does, even if other alerts were in line first. This page plays no sound.
const GAS = D.fart || {}, FARTS = new Set(Object.entries(C.redeemTitles || {}).filter(([, v]) => v === "fart").map(([t]) => squash(t))), PUFF = GAS.puffAfter == null ? .6 : GAS.puffAfter;
const cue = () => { try { return localStorage.getItem("hlk-fart"); } catch (e) { return null; } }; let heard = cue(), heardAt = 0; const gas = [], gassed = [];
const bound = id => { try { return ((C.redeems || {})[id] || JSON.parse(localStorage.getItem("hlk-binds") || "{}")[id]) === "fart"; } catch (e) { return false; } };   // linked in the overlay with !bind fart
function gassy(login, name, src) {
  if (GAS.on === false || (!DEMO && C.fartDudes !== true)) return; S = read(); const k = find(login, name), now = Date.now();   // until fartDudes is on, the overlay's own card does it
  if (gassed.some(g => g.k === k && g.src !== src && now - g.at < 10000)) return; gassed.push({ k, src, at: now }); if (gassed.length > 20) gassed.shift();
  gas.push({ k, at: now, wait: heard == null ? 1500 : 20000 }); if (now - heardAt < 1500) { heardAt = 0; toot(gas.shift().k); } sniff();
}
function sniff() {   // has the overlay just started a sound? With no overlay about, he goes without one
  const c = cue(), now = Date.now(); if (c !== heard) { heard = c; if (gas.length) toot(gas.shift().k); else heardAt = now; }
  while (gas.length && now - gas[0].at > gas[0].wait) toot(gas.shift().k);
}
function toot(k) { const a = actors.get(k); if (!S.off && a) { a.wake(); a.toot(); } }
// With fartDudes on in ../config.js the overlay shows no face picture. It asks here first ("hlk-fart-cue": whose turn it is); the answer
// ("hlk-fart-ans") says he's on screen and how long until the puff, so the sound lands on it. No answer: the overlay writes the name instead.
let lastCue = null;
function called() {
  let raw = null, q; try { raw = localStorage.getItem("hlk-fart-cue"); } catch (e) {} if (raw === lastCue) return; lastCue = raw;
  try { q = JSON.parse(raw); } catch (e) {} if (!q || !q.id || Date.now() - q.at > 3000 || GAS.on === false) return; S = read();
  let k = find(q.user, q.user); if (!actors.has(k)) k = [...actors.keys()].find(x => low((S.who[x] || {}).n) === low(q.user)) || k;
  for (let i = gas.length - 1; i >= 0; i--) if (gas[i].k === k) gas.splice(i, 1); gassed.push({ k, src: "cue", at: Date.now() }); heardAt = 0;
  toot(k); const a = actors.get(k); if (a && a.gas) try { localStorage.setItem("hlk-fart-ans", JSON.stringify({ id: q.id, wait: Math.round(Math.max(0, PUFF - a.gas.t) * 1000) })); } catch (e) {}
}

/* ---------- a watch streak: one lap of the stream behind a pixel patch ---------- */
// Twitch puts a notice in chat when a viewer shares that they've watched a few streams in a row (at most once each stream). Theirs then stops, takes off
// his shoes and bow tie, and runs once around the whole stream with his arms up and a pixel patch low on his body, like on TV. There's nothing under it:
// it's just his body. cover in dudes-config.js: "pixels", or "boxers" for Lady K's own drawing of a pair, and without that drawing those never show on stream.
// on: true, "test" (the test page only) or false. Lady K and her mods: !streaker off and !streaker on
const STREAK = { on: false, cover: "pixels", boxers: "", foot: "", least: 3, size: 1.2, speed: 330, standSeconds: 1.6, says: "{n} in a row!", ...(D.streak || {}) };
const PIXELS = STREAK.cover !== "boxers", RUNS = (STREAK.on === true || (STREAK.on === "test" && DEMO && !ONLY)) && (PIXELS || !ONLY || !!STREAK.boxers), laps = [], shared = new Set(); let lapped = 0;
function streaking(m) {
  const t = m.tags, login = t.login || "", name = t["display-name"] || login, n = parseInt(t["msg-param-value"], 10) || 0, id = t["msg-param-id"] || t.id || login + n;
  if (!RUNS || S.off || S.clad || !login || n < STREAK.least || shared.has(id) || SKIP.has(low(login))) return; shared.add(id); const marks = t.badges || "", sub = /(^|,)(subscriber|founder|moderator|broadcaster)\//.test(marks);
  chatted(login, name, /broadcaster/.test(marks), t["user-id"], sub); if (laps.length < 12) laps.push({ login, name, n, at: Date.now() });   // nobody of theirs out yet: he comes on, if they get one, and runs
}
function runs() {   // twice a second. One at a time, and never while someone is picking, being dressed or doing a FART
  const q = laps[0], now = Date.now(), all = [...actors.values()]; if (!q) return; if (S.off || S.clad || now - q.at > 600000) { laps.shift(); return; }
  const a = actors.get(find(q.login, q.name)); if (!a || a.mode === "leave") { if (now - q.at > 8000) laps.shift(); return; }
  if (now - lapped < 3000 || onNow || line.length || S.menus.length || $("menu").classList.contains("up") || gas.length || all.some(o => o.bolt || o.gas) || telling === a || a.leap || a.act) return;
  if (a.bed || a.sit || a.lift) return a.wake(); laps.shift(); a.streak(q.n);
}
function clothed() { if (!S.clad) return; laps.length = 0; actors.forEach(a => { if (a.bolt && !a.bolt.over && !a.bolt.clad) { a.bolt.clad = true; a.dress(); } }); }   // !streaker off: whoever is out there gets his things back at once and finishes his way home
function lap(a) {   // the way round: up over the computer, along the top of the drawing screen, down the left side, and back to where he was
  const ring = ROAM ? GAME ? ["floor", "chat", "lip", "back"] : ["floor", "knob", "monitor", "lip", "knob2"] : ["floor"], out = [], way = (p, q) => { for (const [f, t, x0, x1, turn] of WAYS) { if (f === p && t === q) return { x0, x1, turn }; if (f === q && t === p) return { x0: x1, x1: x0, turn }; } };
  const home = Math.max(LANE.x1 + 60, Math.min(LANE.x2, a.x)), good = ring.length > 1 && ring.every((p, i) => SPOTS[p] && way(p, ring[(i + 1) % ring.length])); let at = a.on;
  if (!good) return [{ x: LANE.x2 }, { x: LANE.x1 + 30 }, { x: home }];
  if (!ring.includes(at)) { const w = path(a, at, "floor"); if (w) { out.push({ x: w.x0 }, { to: w.to, x1: w.x1, turn: w.turn }); at = w.to; } }
  const i0 = Math.max(0, ring.indexOf(at)); for (let i = 0; i < ring.length; i++) { const p = ring[(i0 + i) % ring.length], q = ring[(i0 + i + 1) % ring.length], w = way(p, q), [lo, hi] = SPOTS[p].x;
    if (/monitor|chat/.test(p)) out.push({ x: lo + (hi - lo) * .72 }); out.push({ x: w.x0 }, { to: q, x1: w.x1, turn: w.turn }); }   // on the computer he runs out along it and back
  out.push({ x: at === "floor" ? home : Math.max(SPOTS[at].x[0], Math.min(SPOTS[at].x[1], a.x)) }); return out;
}

/* ---------- what they say in chat, in a small bubble by their own dude ---------- */
// Plain text only. It comes up a moment after it's typed, so a chat bot that deletes messages gets there first, and it goes at once when the
// message is deleted or its viewer is timed out or banned. He stands still while it's up. It never covers a doodle note, another bubble or the drawing.
const SAY = D.chat === false ? 0 : (D.chatSeconds || 9) * 1000, SAYWAIT = (D.chatWaitSeconds == null ? 1 : D.chatWaitSeconds) * 1000, talk = $("talk"); talk.style.top = LANE.top + "px"; let noteBoxes = [];
function spoken(m) {   // a chat line as he'd say it, or "" when there's nothing to show
  let t = m.text.replace(/^\u0001ACTION /, "").replace(/\u0001$/, ""); const c = [...t];
  String(m.tags.emotes || "").split("/").forEach(e => (e.split(":")[1] || "").split(",").forEach(r => { const [a, b] = r.split("-").map(Number); for (let i = a; i <= b && i < c.length; i++) c[i] = ""; }));   // emotes would only show as their code names
  t = c.join("").replace(/(https?:\/\/|www\.)\S+/gi, "(link)").replace(/\b[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|tv|gg|ly|io|co|me|xyz|link|shop|ru|info)(\/\S*)?\b/gi, "(link)").replace(/[\p{C}]/gu, " ").replace(/(\p{M})\p{M}+/gu, "$1").replace(/\s+/g, " ").trim();
  const max = D.chatLetters || 80; if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(t)) return ""; const l = [...t]; return l.length <= max ? t : l.slice(0, max).join("").replace(/\s+\S{0,12}$/, "") + "\u2026";
}
function unsay(test) { actors.forEach(a => { if (a.words && test(a.words, a)) a.quiet(); }); unsaid.push([test, Date.now()]); if (unsaid.length > 20) unsaid.shift(); }
const unsaid = [];   // a message can be deleted while the Worker is still being asked about its viewer
function place(a, b) {   // the first spot that's free: over his name, else low down beside him. False when there's none
  const high = a.up(), W = high ? 1914 : LANE.right, H = LANE.floor - LANE.top - a.alt, lid = high ? 6 - LANE.top : 0, busy = high ? KEEP().map(([l, t, r, b]) => [l, t - LANE.top, r, b - LANE.top]) : pile() ? [...noteBoxes, [0, H - NEST.top(), pile(), H]] : [...noteBoxes], hit = (l, t, w, h) => busy.some(r => l < r[2] + 4 && l + w > r[0] - 4 && t < r[3] + 4 && t + h > r[1] - 4);
  actors.forEach(o => { if (o !== a && o.words && o.words.rect) busy.push(o.words.rect); }); const hint = $("hint"); if (hint.classList.contains("up")) busy.push([hint.offsetLeft, hint.offsetTop - LANE.top, hint.offsetLeft + hint.offsetWidth, hint.offsetTop - LANE.top + hint.offsetHeight]);
  const set = (cls, l, t, w, h) => { b.className = "say " + cls; b.style.left = l + "px"; b.style.top = t + "px"; b.style.setProperty("--tail", Math.max(12, Math.min(w - 12, a.x - l)) + "px"); a.words.rect = [l, t, l + w, t + h]; return true; };
  const over = a.tagY - a.want[1], lines = Math.min(2, Math.floor((over - a.alt - lid - 17) / 20)); actors.forEach(o => { if (o !== a && o.half && o.mode !== "nap" && !o.act) { const [l, t, r, b] = plate(o); busy.push([l, t - LANE.top, r, b - LANE.top]); } }); if (lines > 0) { b.className = "say over"; b.style.setProperty("--lines", lines); const w = b.offsetWidth, h = b.offsetHeight, t = over - a.alt - h - 7;
    if (t >= lid) for (const s of [.5, .25, .75, .08, .92]) { const l = Math.max(4, Math.min(W - w - 4, a.x - w * s)); if (!hit(l, t, w, h)) return set("over", l, t, w, h); } }
  b.className = "say low"; const w = b.offsetWidth, h = b.offsetHeight, t = H - h - 3, side = a.box * .3; if (a.x + side + w < W - 4 && !hit(a.x + side, t, w, h)) return set("low right", a.x + side, t, w, h);
  if (a.x - side - w > 4 && !hit(a.x - side - w, t, w, h)) return set("low left", a.x - side - w, t, w, h); return false;
}

/* ---------- a dude on screen ---------- */
const actors = new Map();
const px = n => n.toFixed(2) + "px";
const TAG = 41, TAGBIG = 50, TAGLOUD = 46;   // how much room a name takes above his head: walking about, at the big entrance, on FART (the sizes are in index.html)
class Dude {
  constructor(k, x) {
    this.k = k; this.x = x; this.y = 0; this.lift = 0; this.sit = 0; this.on = "floor"; this.alt = 0; this.leap = null; this.goal = null; this.via = null; this.tries = 0;   // on: which edge he stands on, alt: how high that is. lift: how far up the pile he is. sit: 0 standing, 1 sitting asleep
    this.nudge = 0; this.rise = 0; this.want = [0, 0];   // where his name is, beside or above its usual place, and where it's going
    this.dir = 1; this.way = null; this.pace = 0; this.mode = "walk"; this.t = 0; this.step = Math.random() * 6; this.hops = 0; this.hopT = 0; this.lastHop = 0;
    this.node = el("div", "dude"); this.fig = el("div", "fig"); this.tag = el("div", "tag"); this.node.append(this.fig, this.tag); yard.appendChild(this.node); this.dress(); this.go();
  }
  rec() { return S.who[this.k] || { n: this.k }; }
  worn() { return wears(this.rec()); }
  sign() { const r = this.rec(); return JSON.stringify([looks(r), this.worn(), r.big || 0, r.n]); }
  usual() { return SIZE * (GROW[Math.min(this.rec().big || 0, GROW.length - 1)] || 1); }
  dress(fresh, grew, fly, off = []) {
    const { L, worn } = this.undressed(VIEW.get(this.k) || outfit(this.rec())), was = this.box, act = this.act, body = fly && PART(fly) === "body"; this._w = this.sign();
    const box = this.box = act ? BIG : this.usual(), u = this.u = box / U, f = this.f = FIT[L.body] || fitBody(null);
    this.glide = worn.some(id => GEAR[id].glide);
    Object.assign(this.fig.style, { width: box + "px", height: box + "px", left: -box / 2 + "px", top: LANE.floor - LANE.top - box * FEET + "px" });
    const img = (id, cls) => { const i = el("img", cls); i.alt = ""; i.src = PIC[id]; return i; };
    const cls = id => id === fly ? "float" : body ? "late" : off.includes(id) ? PART(id) === "gear" ? "away" : "gone" : "", gear = id => img("gear/" + id, id === fresh ? "drop" : cls("gear/" + id));
    const all = [...off.filter(id => PART(id) === "gear").map(NAME), ...worn], on = slot => all.filter(id => GEAR[id].slot === slot).map(gear);
    const limb = (id, extra, at) => { const d = el("div", "limb"); d.style.transformOrigin = `${px(at[0] * u)} ${px(at[1] * u)}`; d.append(...extra, img(id, cls(id))); return d; };
    this.sole = SOLES[L.legs]; const leg = () => { if (!L.legs) return el("div", "limb"); const d = limb("legs/" + L.legs, off.filter(id => PART(id) === "legs").map(id => img(id, "gone")), HIP); d.append(...on("feet")); return d; };
    this.legFar = leg(); this.legNear = leg(); this.armFar = limb("hands/" + L.hands, [], SHOULDER); this.armNear = limb("hands/" + L.hands, on("hand"), SHOULDER);
    const torso = this.torso = el("div", "limb"); torso.style.transformOrigin = `50% ${px((HIP[1] + 0) * u)}`;
    const eyes = this.dozing() ? dreamy(L) : L.face && "face/" + L.face, before = this.blink; this.blink = null;
    const face = el("div", "limb"), [fx, fy, fs] = (PARTS.body[L.body] || {}).face || f.face; face.style.transformOrigin = `50% ${px(1010 * u)}`; face.style.transform = `translate(${px(fx * u)}, ${px(fy * u)}) scale(${fs || 1})`; face.append(...[...off.filter(id => PART(id) === "face"), ...(before && before !== eyes ? [before] : [])].map(id => img(id, id === before ? "gone" : cls(id))), ...(eyes ? [img(eyes, before && before !== eyes ? "fade" : cls(eyes))] : []), ...on("eyes"));   // glasses move with the face
    const hats = el("div", "limb"), lift = f.top + 25 - BRIM; hats.style.transform = `translate(${px((f.hat - 1000) * u)}, ${px(lift * u)})`; hats.append(...on("head"));
    const neck = el("div", "limb"); neck.style.transformOrigin = `50% ${px(1280 * u)}`; neck.style.transform = `translate(${px(f.neck[0] * u)}, ${px(f.neck[1] * u)}) scale(${f.neck[2] || 1})`; neck.append(...on("neck"));
    const other = all.filter(id => !["head", "neck", "eyes", "hand", "feet"].includes(GEAR[id].slot)).map(gear);
    torso.append(this.armFar, this.armNear, img("body/" + L.body, cls("body/" + L.body)), ...this.cover(f, u, img, off.length, L.body), face, neck, ...other, hats);
    this.fig.replaceChildren(this.legFar, this.legNear, torso); this.edged();
    if (grew && was && !act && this.fig.animate) this.fig.animate([{ scale: String(was / box) }, { scale: "1" }], { duration: 900, easing: "ease-in-out" });
    const top = this.top = Math.min(f.top, ...worn.filter(id => GEAR[id].slot === "head").map(id => TOPS["gear/" + id] + lift)) + f.dy;   // the name sits just above his hat, or his head
    this.tagY = Math.max(1, LANE.floor - LANE.top - box * (FEET - top / U) - TAG); this.tag.style.top = this.tagY + "px"; this.name();
  }
  edged() {   // the cream copies, put together just as he is. twins: the ones that move with him
    this.twins = []; if (!EDGE.on) return; const moves = [this.legFar, this.legNear, this.torso, this.armFar, this.armNear], back = el("div", "limb edge");
    const copy = n => { if (n.tagName === "IMG") { const s = RIM[n.getAttribute("src")]; if (!s) return null; const i = el("img", n.className); i.alt = ""; i.decoding = "sync"; i.src = s; return i; }
      const c = el("div", n.className); c.style.cssText = n.style.cssText; c.append(...[...n.children].map(copy).filter(Boolean)); if (moves.includes(n)) this.twins.push([n, c]); return c; };
    back.append(...[...this.fig.children].map(copy).filter(Boolean)); this.fig.prepend(back);
  }
  // on a watch streak lap: the pixel patch (or the boxers) on, shoes and everything but a hat or glasses off. clad: !streaker off in the middle, so he runs home dressed. His own look isn't touched, so it comes back as it was
  undressed(o) { return !this.bolt || this.bolt.over || this.bolt.clad ? o : { L: { ...o.L, legs: PIC["legs/bare foot"] ? "bare foot" : PLAIN.legs || o.L.legs }, worn: o.worn.filter(id => /^(head|eyes)$/.test(GEAR[id].slot)) }; }
  cover(f, u, img, fresh, body) {
    if (!this.bolt || this.bolt.over || this.bolt.clad) return []; if (PIXELS) return [img("extra/pixels " + body, "")]; const d = el("div", "limb"), [x, y, z] = f.boxers; d.style.transformOrigin = `50% ${px(1480 * u)}`; d.style.transform = `translate(${px(x * u)}, ${px((y - f.dy) * u)}) scale(${z || 1})`; d.append(img("extra/boxers", fresh ? "drop" : "")); return [d]; }
  name(extra, off) {
    const run = this.bolt; if (run && run.n) { extra = String(STREAK.says).replace("{n}", run.n); off = true; }
    const n = this.rec().n || this.k, room = Math.max(16, 34 - Math.min(18, n.length)); if (extra && extra.length > room) extra = extra.slice(0, room - 1).replace(/[\s,:]+\S*$/, "") + "\u2026";   // a surprise with everything in it would be wider than the stream has room for
    this.tag.replaceChildren(document.createTextNode(n.length > 18 ? n.slice(0, 17) + "\u2026" : n)); if (extra) this.tag.append(" ", el("b", "", (off ? "" : "+ ") + extra));
    const [most, size, least] = this.act ? [330, 35, 26] : this.gas ? [300, 32, 24] : run ? [360, 32, 22] : [extra ? 300 : 212, 28, 22]; this.tag.style.fontSize = ""; const wide = this.tag.offsetWidth; if (wide > most) this.tag.style.fontSize = Math.max(least, size * most / wide).toFixed(1) + "px";   // a very long one gets a little smaller, on one line, so the big one covers less of the drawing too
    this.half = this.tag.offsetWidth / 2; clearTimeout(this.nt); if (extra && !run) this.nt = setTimeout(() => this.name(), 6000);
  }
  dozing() { return !!this.bed && this.bed.phase === "asleep"; }
  // nobody has heard from his viewer for a while: over to the corner, up onto the pile, down on his bottom, eyes shut. now: he's there already (after a reload)
  nod(now) {
    this.down(); hush(this); this.quiet(); this.hops = 0; BED.push(this); const [x, h, dir] = nest(BED.length - 1); this.bed = { phase: "go", t: 0 };
    if (!now) { this.mode = "walk"; this.to = x; return; }
    this.mode = "nap"; this.x = x; this.lift = h; this.dir = dir; this.way = null; this.sit = 1; this.tuck(); this.bed.phase = "asleep"; this.node.classList.add("nap"); this.dress();
  }
  tuck() { const i = BED.indexOf(this); $("bed").appendChild(this.node); this.node.style.zIndex = NEST.z[i]; Object.assign(this.bed, { t: 0, x0: this.x, h0: this.lift, to: nest(i) }); }
  move() { if (this.bed.phase === "go") { this.to = nest(BED.indexOf(this))[0]; return; } this.bed.next = true; }   // someone under him got up: he comes down into that place
  wake() {   // his viewer is back
    const b = this.bed; if (!b) return; const i = BED.indexOf(this), last = BED.pop(); if (last !== this) { BED[i] = last; last.move(); }
    const shut = this.dozing(); this.bed = null; this.mode = "rest"; this.t = 2.5; if (b.phase === "go") return; this.node.style.zIndex = ""; this.node.classList.remove("nap"); this.home(); if (shut) { this.blink = dreamy(looks(this.rec())); this.dress(); }
  }
  nap(dt) {
    const b = this.bed, e = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }; b.t += dt; if (b.next && (b.phase === "asleep" || b.phase === "sit")) { b.next = false; this.tuck(); b.phase = b.phase === "asleep" ? "asleep" : "sit"; b.slide = true; }
    const [x, h, dir] = b.to;
    if (b.phase === "climb" || b.slide) { const long = b.slide ? 2.2 : 1.6, p = e(b.t / long); this.x = b.x0 + (x - b.x0) * p; this.lift = b.h0 + (h - b.h0) * p + (h > b.h0 ? 10 * Math.sin(Math.PI * p) : 0); if (b.t >= long) { this.dir = dir; b.t = 0; if (b.slide) b.slide = false; else b.phase = "sit"; } }
    else if (b.phase === "sit") { this.sit = Math.min(1, this.sit + dt / 1.8); if (this.sit >= 1 && b.t > 2.6) { this.blink = "face/" + looks(this.rec()).face; b.phase = "asleep"; this.node.classList.add("nap"); this.dress(); } }
  }
  hop(n, now) { if (this.act || this.gas || this.bolt || this.leap || this.mode === "leave" || (!now && Date.now() - this.lastHop < 4000)) return; this.lastHop = Date.now(); this.hops = Math.max(this.hops, n); }
  go() { if (this.trip()) return; this.to = spot(this); this.mode = "walk"; if (Math.abs(this.to - this.x) > 2) this.dir = this.to > this.x ? 1 : -1; }
  say(text, id) { if (!SAY || !text || this.mode === "leave") return; this.quiet(); const now = Date.now(); this.words = { text, id, from: now + SAYWAIT, next: 0, coming: this.x < 85 }; }
  quiet() { const w = this.words; if (!w) return; this.words = null; if (w.el) { w.el.classList.remove("up"); setTimeout(() => w.el.remove(), 500); } }
  chat() {
    const w = this.words, now = Date.now(); if (w.el) { if (now > w.until) this.quiet(); return; }
    if (now < w.from || now < w.next) return; if (now - w.from > (w.coming ? 15000 : 7000)) return this.quiet();   // no free spot in time: old words are worse than none
    if (this.act || this.gas || this.bolt || this.leap || this.mode === "leave" || (this.x < 85 && !this.up()) || (telling === this && this.mode !== "rest")) return; w.next = now + 500;
    const b = el("div", "say"); b.append(el("span", "", w.text)); talk.append(b); if (!place(this, b)) { b.remove(); return; }
    w.el = b; w.until = now + SAY; void b.offsetWidth; b.classList.add("up"); if (telling !== this) this.mode = "rest"; this.via = null; this.t = Math.max(this.mode === "rest" ? this.t : 0, SAY / 1000 + .5);
  }
  // he stops, gets bigger so everyone sees whose he is, bends forward, and a small cloud puffs out behind. Then back to his own size and on he walks
  toot() {
    this.wake();
    if (this.act || this.gas || this.bolt || this.mode === "leave") return; hush(this); this.quiet(); this.hops = 0; this.hopT = 0;
    const tall = this.box * (FEET - this.top / U), high = this.up(), big = Math.max(1, Math.min(GAS.size || 1.6, ((high ? LANE.floor - this.alt : LANE.floor - LANE.top) - 32) / tall)), R = LANE.right, x = this.x;
    if (high) this.dir = x > 1700 || (this.on === "lip" && x > 700) ? 1 : x < 300 || this.on === "knob" ? -1 : this.dir;   // the cloud goes where there's room for it
    else if (x < 200) this.dir = -1; else if (x > R - 200) this.dir = 1;   // near an edge he turns, so the cloud has room
    this.gas = { t: 0, at: Date.now(), big, x0: x, x1: high ? x : Math.max(125, Math.min(R - 125, x)), end: PUFF + 1.9 };
    const c = this.puff = el("div", "puff"), i = el("img"), [x1, y1, x2, y2] = BOX["extra/cloud"], z = 1 / Math.max(x2 - x1, y2 - y1, 300); i.alt = ""; i.src = PIC["extra/cloud"];
    Object.assign(i.style, { width: U * z * 100 + "%", left: 50 - (x1 + x2) / 2 * z * 100 + "%", top: 50 - (y1 + y2) / 2 * z * 100 + "%" }); c.append(i); this.node.prepend(c);
    if (!high) front.appendChild(this.node); this.node.classList.add("loud"); this.name();   // in front of the doodle notes for these few seconds
  }
  calm(on) {
    if (!this.gas) return; this.gas = null; this.puff.remove(); this.node.classList.remove("loud"); this.tag.style.top = this.tagY + "px"; if (!on) return;
    this.home(); this.name(); if (!this.leap) { if (this.up()) { this.mode = "rest"; this.t = 2; } else this.go(); }
  }
  // ---- a watch streak: one lap of the whole stream, arms up ----
  streak(n) {
    this.wake(); hush(this); this.quiet(); this.hops = 0; this.hopT = 0; this.hello = null; this.goal = this.via = null; const away = this.x < LANE.x1, r = this.rec(), was = outfit(r);
    const tall = this.box * (FEET - this.top / U + (this.f.legs || 0) / U); this.bolt = { n, t: 0, k: 0, x0: this.x, late: away, steps: lap(this), big: 1 }; const high = Math.min(LANE.floor - LANE.top, ...this.bolt.steps.filter(q => q.to).map(q => Math.min(...SPOTS[q.to].y) - 26));
    this.bolt.big = Math.max(.75, Math.min(STREAK.size || 1.2, (high - TAGLOUD - 12) / tall));   // his name stays in the picture all the way round
    if (away) { this.bolt.t = 9; this.dir = 1; } this.mode = "bolt"; this.node.classList.add("loud"); if (this.up()) this.home(); else front.appendChild(this.node);   // in front of the doodle notes for these few seconds, as on FART
    const now = this.undressed(was); this.dress(null, false, null, away ? [] : [...was.worn.filter(g => !now.worn.includes(g)).map(g => "gear/" + g), ...(now.L.legs !== was.L.legs ? ["legs/" + was.L.legs] : [])]);
  }
  lap(dt) {   // one moment of it: how far he's into it (0 to 1), and how high he is in a leap
    const b = this.bolt, e = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }; b.t += dt; let air = 0;
    if (b.over) { b.k = 1 - e(b.t / .5); if (b.t > .5) this.dressed(); return [b.k, 0, 0]; }
    b.k = e((b.t - .5) / .5); if (b.t < STREAK.standSeconds) return [b.k, 0, 0];
    const s = b.steps[0]; if (!s) { b.over = true; b.t = 0; this.dress(); return [1, 0, 0]; }
    if (s.to == null) { const v = (STREAK.speed || 330) * dt, d = s.x - this.x; if (Math.abs(d) > 1) this.dir = d < 0 ? -1 : 1; if (Math.abs(d) <= v) { this.x = s.x; b.steps.shift(); } else this.x += Math.sign(d) * v; }
    else {
      if (!this.leap) { const y0 = edge(this.on, this.x), y1 = edge(s.to, s.x1); this.leap = { ...s, x0: this.x, y0, y1, t: 0, long: .4 + (Math.abs(y1 - y0) + .4 * Math.abs(s.x1 - this.x)) / 620 }; this.on = s.to; this.home(); lastLeap = Date.now(); }
      const l = this.leap; l.t += dt; const p = Math.min(1, l.t / l.long), rise = l.y1 < l.y0, [x, y] = arc(l, rise ? p : 1 - p, rise); this.x = x; this.alt = LANE.floor - y; if (Math.abs(l.x1 - l.x0) > 8) this.dir = l.x1 > l.x0 ? 1 : -1; air = Math.sin(Math.PI * p);
      if (p >= 1) { this.leap = null; this.x = l.x1; this.alt = this.on === "floor" ? 0 : LANE.floor - l.y1; this.home(); b.steps.shift(); }
    }
    return [1, 1, air];
  }
  dressed(quick) { if (!this.bolt) return; this.bolt = null; this.node.classList.remove("loud"); this.tag.style.top = this.tagY + "px"; this.home(); if (quick) this.dress(); this.name(); if (this.mode === "bolt") { this.mode = "rest"; this.t = 3; } lapped = Date.now(); setTimeout(next, 800); }
  leave() { this.wake(); hush(this); this.quiet(); this.dressed(true); this.calm(true); if (this.act) { this.act.steps = []; this.act.bye = true; return; } this.mode = "leave"; this.via = this.goal = null; if (this.up()) { this.gone = 0; return; } this.to = -SIZE * 1.4; this.dir = -1; this.hops = 0; }
  // his turn: up from the bottom (or out of nowhere), dressed one thing at a time, then down again
  star(q, here) {
    this.wake(); hush(this); this.quiet(); this.calm(); if (this.up()) { here = false; this.down(); this.x = BX; }   // from up on an edge he fades in at the spot, so he never crosses the drawing
    const s0 = this.box / BIG; this.act = q; q.x0 = this.x; q.s0 = s0; q.phase = here ? "rise" : "in"; q.t = 0; this.hops = 0; this.hopT = 0; this.dir = 1; this.mode = "rest"; this.t = 0;
    front.appendChild(this.node); this.node.classList.add("big");
    if (!here && q.steps[0].fly && PART(q.steps[0].fly) === "body") { this.dress(); this.piece(); } else { this.dress(); if (!here) this.fig.classList.add("fade"); }
  }
  piece() {   // the next thing they picked
    const q = this.act, s = q.steps.shift(); this.fig.classList.remove("fade", "gone"); VIEW.set(this.k, s.look); q.phase = "piece"; q.t = 0; q.long = (s.fly ? FLOAT : 1.1) + PAUSE + (q.steps.length ? 0 : .6); this.dress(null, false, s.fly, s.off); this.name(s.fly ? titled(NAME(s.fly)) : "no " + NAME(s.off[0]), !s.fly);
  }
  turn(dt) {   // [how far up his feet are, how big he is] at this moment
    const q = this.act, up = LANE.floor - BY, ease = p => p * p * (3 - 2 * p), small = this.usual() / BIG; q.t += dt;
    if (q.phase === "rise") { const p = Math.min(1, q.t / 1.3), e = ease(p); this.x = q.x0 + (BX - q.x0) * e; if (p >= 1) this.after(); return [up * e, q.s0 + (1 - q.s0) * e]; }
    if (q.phase === "drop") { const p = Math.min(1, q.t / FALL); if (p >= 1) { this.land(); return [0, 1]; } return [up * (1 - p * p), 1 + (small - 1) * ease(p)]; }
    if ((q.phase === "in" && q.t > 1.3) || (q.phase === "swap" && q.t > .5) || (q.phase === "piece" && q.t > q.long)) this.after();
    return [up, 1];
  }
  after() {
    const q = this.act; if (!q.steps.length) { q.phase = "drop"; q.t = 0; q.open = false; return; }
    if (q.phase !== "swap" && q.steps[0].fly && PART(q.steps[0].fly) === "body") { q.phase = "swap"; q.t = 0; this.fig.classList.remove("fade"); this.fig.classList.add("gone"); return; }   // the old one fades, then the new body comes
    this.piece();
  }
  land() {
    const q = this.act; this.act = null; onNow = null; const again = line.some(x => x.k === this.k); if (!again) VIEW.delete(this.k);
    this.fig.classList.remove("fade", "gone"); this.node.classList.remove("big"); yard.appendChild(this.node); this.dress(); if (q.note) this.name(q.note, /^(no |\S+ is for subs)/.test(q.note)); if (q.bye || S.off) this.leave(); else { this.go(); this.hop(1, true); } setTimeout(next, 800);
  }
  // ---- up on the edges of things ----
  up() { return this.on !== "floor" || !!this.leap; }
  home() {   // the layer he belongs in. Moving there would play old fades and drops once more, so those are cleared first
    const to = this.up() ? upper : this.bolt ? front : yard; if (this.node.parentNode === to) return;
    [...this.fig.querySelectorAll("img")].forEach(i => { if (i.classList.contains("gone") || i.classList.contains("away")) i.remove(); else i.classList.remove("drop", "float", "late", "fade"); }); to.appendChild(this.node);
  }
  down() { if (this.up()) { this.on = "floor"; this.alt = 0; this.leap = this.goal = this.via = null; this.node.style.opacity = ""; this.gone = null; this.home(); } this.goal = this.via = null; }
  half2() { return this.usual() * .37; }   // half as wide as he is with his arms out
  trip() {   // should he be off to another edge? Then he walks to where he can leap from
    this.via = null; if (!ROAM || S.off || this.bed || this.act || this.gas || this.leap || this.words || telling === this || this.mode === "leave" || (!this.up() && (this.hello != null || this.x < LANE.x1))) return false;
    const mine = SPOTS[this.on], sleepy = this.up() && mayNap(this) && NAPS && Date.now() - ((S.who[this.k] || {}).at || 0) > NAPMS;
    if (S.menus.some(m => m.k === this.k) || sleepy || (this.up() && !fits(this, this.on))) this.goal = this.up() ? "floor" : null;
    if (!this.goal || this.goal === this.on) {
      this.goal = null; const ups = [...actors.values()].filter(a => a !== this && (a.up() || a.goal && a.goal !== "floor")).length;
      if (this.up() ? Math.random() < (mine.x[1] - mine.x[0] > 60 ? .5 : 0) : ups >= ROAM.most || Math.random() >= ROAM.chance) return false;
      const can = Object.keys(SPOTS).filter(n => n !== this.on && (n === "floor" ? this.up() : SPOTS[n].like && taken(n, this) < SPOTS[n].seats) && path(this, this.on, n)); if (!can.length) return false;
      let sum = 0; const w = can.map(n => sum += n === "floor" ? 2 : SPOTS[n].like), pick = Math.random() * sum; this.goal = can[w.findIndex(v => pick < v)];
    }
    const way = path(this, this.on, this.goal); if (!way || [...actors.values()].some(a => a !== this && a.on === this.on && a.via && Math.abs(a.via.x0 - way.x0) < 80)) { this.goal = null; return false; }   // no queues
    this.via = way; this.to = way.x0; this.mode = "walk"; if (Math.abs(this.to - this.x) > 2) this.dir = this.to > this.x ? 1 : -1; return true;
  }
  jump() {   // he's at the edge. One in the air at a time, and only onto a place with room
    const w = this.via, now = Date.now(); let x1 = w.x1; this.mode = "rest"; this.t = 1.2;
    if (!path(this, this.on, w.to) || now - lastLeap < ROAM.gapSeconds * 1000 || [...actors.values()].some(a => a.leap) || (w.to !== "floor" && (taken(w.to, this) >= SPOTS[w.to].seats || (x1 = landing(this, w)) == null))) { if (++this.tries > 8) { this.tries = 0; this.goal = null; } return; }
    this.tries = 0; lastLeap = now; const y0 = edge(this.on, this.x), y1 = edge(w.to, x1); this.leap = { ...w, x1, x0: this.x, y0, y1, t: 0, long: .9 + (Math.abs(y1 - y0) + .4 * Math.abs(x1 - this.x)) / ROAM.leapSpeed }; this.on = w.to; this.via = null; this.home();
  }
  fly(dt) {   // up in an arc, a soft landing. Coming down is the same way back
    const l = this.leap; l.t += dt; const p = Math.min(1, l.t / l.long), rise = l.y1 < l.y0, [x, y] = arc(l, rise ? p : 1 - p, rise); this.x = x; this.alt = LANE.floor - y; if (Math.abs(l.x1 - l.x0) > 8) this.dir = l.x1 > l.x0 ? 1 : -1;
    if (p >= 1) { this.leap = null; this.x = l.x1; this.alt = LANE.floor - l.y1; if (this.on === "floor") this.alt = 0; this.home(); this.mode = "rest"; this.t = this.goal && this.goal !== this.on ? rnd(2, 4) : wide(this.on) ? rnd(.8, 1.8) : rnd(REST[0], REST[1]) * .8; if (this.goal === this.on) this.goal = null; }
    return Math.min(1, Math.sin(Math.PI * p) * 1.5);
  }
  tick(dt) {
    if (this.up() && this.mode === "leave" && !this.act) { this.gone = (this.gone || 0) + dt; this.node.style.opacity = Math.max(0, 1 - this.gone).toFixed(2); if (this.gone >= 1) { this.remove(); return; } }   // sent off from up there: he fades
    let air = 0; if (this.leap && !this.gas && !this.act && !this.bolt && this.mode !== "leave") air = this.fly(dt);
    if (this.words) this.chat(); if (this.mode === "nap") this.nap(dt); else if (this.sit || this.lift) { this.sit = Math.max(0, this.sit - dt / .9); this.lift = Math.max(0, this.lift - dt * 110); }
    let y = 0, swing = 0, arms = 0, lean = 0, big = 1, steps = false;
    if (this.act) { const [h, s] = this.turn(dt); y = -h; big = s; this.step += dt * 1.6; if (this.act) { arms = 5 * Math.sin(this.step); lean = .8 * Math.sin(this.step * .7); this.tag.style.top = LANE.floor - LANE.top - this.box * big * (FEET - this.top / U) - TAGBIG + "px"; } } const u = this.u, f = this.f, g = this.gas; let bend = 0;
    if (g) {
      if (!g.t && Date.now() - g.at > 3000) this.calm(true);   // the page was asleep, and the sound is long over
      else {
        const e = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }, t = g.t += dt, q = t - PUFF, kick = q > 0 ? Math.exp(-q * 3) : 0, grown = e(t / .4);
        big = 1 + (g.big - 1) * grown * (1 - e((t - g.end) / .6)); bend = e((t - PUFF + .4) / .38) * (1 - e((t - g.end + .3) / .5)); this.x = g.x0 + (g.x1 - g.x0) * grown;
        lean = 34 * bend + 6 * kick * Math.sin(q * 24); y = -7 * kick * Math.abs(Math.sin(q * 12)); swing = -7 * bend;
        const w = this.box * g.big, s = this.puff.style, far = w * (.2 + .28 * (1 - Math.exp(-Math.max(0, q) * 2.6))), size = w * .38;
        s.width = s.height = px(size); s.opacity = q > 0 ? 1 - e((q - 1.2) / .8) : 0; s.transform = `translate(${px(-this.dir * far - size / 2)}, ${px(LANE.floor - LANE.top - w * .27 - size / 2 - 16 * e(q / 2))}) scale(${this.dir * (.25 + .75 * e(q / .35))}, ${.25 + .75 * e(q / .35)})`;
        this.tag.style.top = Math.max(1, LANE.floor - LANE.top - this.box * big * (FEET - this.top / U) - TAGLOUD) + "px"; if (t > g.end + .6) this.calm(true);
      }
    }
    let both = 0, flap = 0;   // both hands up in the air
    if (this.bolt) {
      const n = this.bolt.big, [k, run, high] = this.lap(dt), w = Math.sin(this.step += dt * (run ? 17 : 5)); both = k; flap = 13 * Math.sin(this.step * .9); big = 1 + (n - 1) * k; swing = run ? 34 * w * (1 - high) + 30 * high : 0; lean = run * 8 * (1 - high) + 2.5 * w * k; y = -7 * run * (1 - high) * Math.abs(Math.cos(this.step));
      this.tag.style.top = Math.max(1, LANE.floor - LANE.top - this.box * big * (FEET - (this.top - (f.legs || 0) * k) / U) - TAGLOUD) + "px";
    }
    if (!this.act && !g && !this.leap && this.mode === "rest") { this.t -= dt; if (this.t <= 0) { hush(this); this.go(); } }
    if (!this.act && !g && !this.leap && this.mode !== "rest" && this.mode !== "nap" && this.mode !== "bolt" && !this.sit && !(this.up() && this.mode === "leave")) {
      const v = SPEED * (this.glide ? 1.35 : 1) * dt * (FLIP ? 1 : Math.max(.2, this.pace)), d = this.to - this.x; this.dir = d < 0 ? -1 : 1;
      if (Math.abs(d) <= v) { this.x = this.to; if (this.via) this.jump(); else if (this.mode === "leave") { this.remove(); return; } if (this.bed) { this.mode = "nap"; this.tuck(); this.bed.phase = "climb"; } else { this.mode = "rest"; if (telling === this) { this.dir = 1; this.t = HINT; bubble(this); } else this.t = hidden(this.x) || glass(this.x) ? 5 : rnd(REST[0], REST[1]); } }
      else { this.x += Math.sign(d) * v; if (this.glide) lean = 3; else if (FLOATS) lean = 4; else { this.step += dt * 4.6; steps = true; const w = Math.sin(this.step); swing = 18 * w; arms = 13 * w; y = -2.5 * Math.abs(Math.cos(this.step)); lean = 1.6 * w; } }
    }
    if (!FLIP && !this.act && !g && this.mode !== "bolt") {   // he starts and stops softly, and leans a little into the way he walks
      this.pace = Math.max(0, Math.min(1, this.pace + (steps ? dt : -dt) / .35)); const k = this.pace;
      if (steps) { swing *= k; arms *= k; y *= k; lean = (lean + 2.5) * k; } else if (k && this.mode === "rest" && !this.sit) { const w = Math.sin(this.step); swing = 18 * w * k; arms = 13 * w * k; y = -2.5 * Math.abs(Math.cos(this.step)) * k; lean = (1.6 * w + 2.5) * k; }
    }
    if (FLOATS && !this.act && !g) { const t = this.bob = (this.bob || Math.random() * 6) + dt * 1.7; y -= 3 + 3 * Math.sin(t); arms += 6 * Math.sin(t + 1); lean += 1.5 * Math.sin(t * .6); }   // a slow bob
    let up = 0; const room = Math.max(5, Math.min(HOP, this.tagY - this.rise - 2));
    if (this.hops > 0 && this.sit < .3) { this.hopT += dt / 0.62; if (this.hopT >= 1) { this.hopT = 0; this.hops--; } else { up = Math.sin(Math.PI * this.hopT); y = -room * up; swing = swing * (1 - up) + 20 * up; } }
    if (air) { up = air; swing = 16 * air; lean = 3 * air; }
    if (this.on !== "floor" && !this.leap) this.alt = LANE.floor - edge(this.on, this.x);
    const s = this.sit * this.sit * (3 - 2 * this.sit); if (s) { const i = Math.max(0, BED.indexOf(this)); big *= 1 + (NEST.size / this.usual() - 1) * s; this.breath = (this.breath || Math.random() * 6) + dt * 1.5; lean = lean * (1 - s) + s * (NEST.tilt[i] + Math.sin(this.breath)); swing *= 1 - s; y += (380 - (f.legs || 0)) * u * big * s; } y -= this.lift + (this.act ? 0 : this.alt);   // asleep: everyone the same size, breathing slowly
    let wave = 0, sway = 0;   // the first time he's out where people can see him, he puts a hand up and waves, once
    if (this.hello != null && !this.act && !g && !s && !this.bed && this.mode !== "leave" && (this.hello || (this.x > 70 && !hidden(this.x)))) {
      const h = this.hello += dt, e = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }; wave = e(h / .6) * (1 - e((h - WAVE + .6) / .6)); sway = 14 * Math.sin(Math.max(0, h - .5) * 6); if (h >= WAVE) this.hello = null;
    }
    this.node.style.transform = `translate(${this.x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    // Turning around: the body, the face and what he wears stay as drawn, and only the legs and shoes turn, one foot after the other.
    // side goes softly from -1 (left) to 1 (right). flip: true in dudes-config.js mirrors all of him at once instead
    const soft = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };
    this.way = FLIP || this.way == null ? this.dir : this.way + Math.max(-2 * dt / TURN, Math.min(2 * dt / TURN, this.dir - this.way)); const turned = (this.way + 1) / 2, side = FLIP ? 1 : soft(turned) * 2 - 1;
    const foot = late => { if (FLIP) return ""; const k = soft(turned * 1.5 - late) * 2 - 1; return ` scaleX(${((k < 0 ? -1 : 1) * Math.max(.5, Math.abs(k))).toFixed(3)})`; };
    this.fig.style.transform = `scale(${((FLIP ? this.dir : 1) * big).toFixed(4)}, ${big.toFixed(4)})`;
    const tuck = f.gap * s;   // asleep, the leg at the back comes in under him, so its top end doesn't stick out behind
    this.legNear.style.transform = `translate(${px((1000 + f.gap - tuck * Math.max(0, -side) - HIP[0]) * u)}, ${px(-dip(swing, this.sole) * u * (1 - s) + (f.legs || 0) * s * u)})${foot(0)} rotate(${(swing - 84 * s).toFixed(1)}deg)`;
    this.legFar.style.transform = `translate(${px((1000 - f.gap + tuck * Math.max(0, side) - HIP[0]) * u)}, ${px(-dip(-swing, this.sole) * u * (1 - s) + (f.legs || 0) * s * u)})${foot(.5)} rotate(${(-swing - 70 * s).toFixed(1)}deg)`;
    if (!FLIP) { this.legNear.style.zIndex = side < 0 ? 0 : 1; this.legFar.style.zIndex = side < 0 ? 1 : 0; this.torso.style.zIndex = 2; }   // the front foot is on top
    this.torso.style.transform = `translate(${px(-130 * bend * side * u)}, ${px((f.dy - (f.legs || 0) * both) * u)}) rotate(${(lean * side).toFixed(1)}deg)`;
    const ax = (f.arms || 0) * IN[0] * u, ay = (f.arms || 0) * IN[1] * u, still = 1 - s, out = still * (1 - wave) * (1 - both), low = (f.legs || 0) * .65 * bend * u;   // the arm he waves with comes all the way out, so the hand is clear of his face. Asleep both do, so no hand shows through a hole. Bent forward they come up a little, off the floor
    this.armNear.style.transform = `translate(${px((f.right - SHOULDER[0]) * u - ax * out)}, ${px(-ay * out - low)}) rotate(${((-arms * side - 55 * up + 22 * bend + 95 * s) * (1 - wave) * (1 - both) + (sway - 98) * wave + (flap - 98) * both).toFixed(1)}deg)`;
    this.armFar.style.transform = `translate(${px((f.left - SHOULDER[0]) * u + ax * still * (1 - both))}, ${px(-ay * still * (1 - both) - low)}) rotate(${((-arms * side + 55 * up - 22 * bend - 95 * s) * (1 - both) + (98 + flap) * both).toFixed(1)}deg) scaleX(-1)`;
    this.twins.forEach(([n, c]) => { c.style.transform = n.style.transform; });
    const inn = Math.max(0, Math.min(1, 1 + this.x / (SIZE / 2)));   // the name stays readable at the edges, and slides off with him when he goes
    const [nx, ny] = this.act || g || s || this.bolt ? [0, 0] : this.want, glide = (v, to, fast) => v + Math.max(-fast * dt, Math.min(fast * dt, (to - v) * Math.min(1, dt * 6))); this.nudge = glide(this.nudge, nx, 120); this.rise = glide(this.rise, ny, 110); const at = this.x + this.nudge;
    const off = this.nudge + Math.max(0, this.half + 4 - at) * inn + Math.min(0, (this.up() ? 1914 : LANE.right - 6) - this.half - at), tall = this.rise > 12 ? Math.round(this.rise) : 0; this.tag.style.left = off.toFixed(1) + "px";
    if (tall || this.stem) { this.stem = tall; this.tag.style.setProperty("--stem", tall + "px"); this.tag.style.setProperty("--at", (-off).toFixed(1) + "px"); }   // a name that's up higher gets a little post down to its Dude
    this.tag.style.transform = `translate(-50%, ${(-this.rise).toFixed(1)}px)`;
  }
  remove() { this.wake(); hush(this); this.quiet(); clearTimeout(this.nt); this.node.remove(); if (actors.get(this.k) === this) actors.delete(this.k); }
}
// Names never sit on somebody's face or on each other if there's any room: a name slides a little to the side (always still over its own Dude), or goes
// up over the one beside it. Four times a second everyone's gets the best free place, and it glides there
const plate = (a, [dx, up] = a.want) => { const R = a.up() ? 1914 : LANE.right - 6, x = Math.min(R - a.half, Math.max(a.half + 4, a.x + dx)), y = LANE.top + a.tagY - a.alt - up; return [x - a.half - 3, y, x + a.half + 3, y + TAG - 1]; };
function labels() {
  const all = [...actors.values()], on = all.filter(a => a.half && !a.act && !a.gas && !a.bolt && !a.sit && a.mode !== "nap").sort((a, b) => a.x - b.x), put = [], lap = (p, q) => { const w = Math.min(p[2], q[2]) - Math.max(p[0], q[0]), h = Math.min(p[3], q[3]) - Math.max(p[1], q[1]); return w > 0 && h > 3 ? w : 0; };
  const heads = all.filter(a => !a.act && !a.bolt).map(a => { const y = LANE.floor - a.alt - a.lift; return [a, [a.x - a.box * .19, y - a.box * (FEET - a.top / U), a.x + a.box * .19, y - a.box * .2]]; }), said = all.filter(a => a.words && a.words.rect && a.words.el).map(a => { const [l, t, r, b] = a.words.rect; return [l, t + LANE.top, r, b + LANE.top]; });
  // twice through: first each next to the ones left of it, then everyone once more, knowing where all the others went
  for (const again of [false, true]) on.forEach((a, i) => {
    const far = Math.max(0, a.half - 14), most = Math.min(82, a.up() ? LANE.top + a.tagY - a.alt - 4 : a.tagY - 1), rest = put.filter((q, j) => j !== i && (again || j < i)), y0 = plate(a, [0, 0])[1]; let best = [0, 0], low = 1e9;
    for (const up of new Set([0, ...rest.map(q => Math.ceil(y0 + TAG - q[1]))])) { if (up < 0 || up > most) continue;
      for (let d = 0; d <= far; d += 12) for (const dx of d ? [d, -d] : [0]) {
        const p = plate(a, [dx, up]); let c = d * .2 + up * .6 + Math.abs(dx - a.want[0]) * .15 + (Math.abs(up - a.want[1]) > 6 ? 8 : 0); if (c >= low) continue;
        [...rest, ...said].forEach(q => { const w = lap(p, q); if (w) c += 60 + w * 3; }); heads.forEach(([o, q]) => { if (o !== a) { const w = lap(p, q); if (w) c += 50 + w * 2; } }); if (c < low) { low = c; best = [dx, up]; }
      } }
    a.want = best; put[i] = plate(a);
  });
}
/* ---------- the nap corner: quiet ones go and sleep in a small pile at the left ---------- */
// Three rows, so the whole pile stays in the strip under the drawing and the pick menu. When somebody gets up, the one on top takes the empty place.
const NAP = D.nap || {}, NAPMS = (NAP.minutes || 10) * 60000, NAPS = NAP.on === false || (ONLY && !NAP.z) ? 0 : Math.max(0, Math.min(6, NAP.most == null ? 6 : NAP.most)), BED = [];
const NEST = { size: SIZE * (NAP.size || 1), spots: [[0, 0, 1], [1, 0, 1], [.5, 1, 1], [2, 0, -1], [1.5, 1, -1], [1, 2, 1]], tilt: [-7, 5, -5, 7, 6, -9], z: [3, 4, 2, 5, 2, 1], top: () => NEST.size * .45 + (BED.length ? Math.max(...BED.map((a, i) => nest(i)[1])) : 0) };
function nest(i) { const [c, r, dir] = NEST.spots[i], k = NEST.size / 170; return [(46 + 62 * c) * k, 50 * r * k, dir]; }
const pile = () => BED.length ? Math.max(...BED.map((a, i) => nest(i)[0])) + NEST.size * .24 : 0;   // how far right it reaches
function naps() {   // once a second
  if (!ready || !NAPS || S.off) return; const now = Date.now(), quiet = a => now - ((S.who[a.k] || {}).at || 0); actors.forEach(a => { if (a.bed && (quiet(a) < NAPMS || S.menus.some(m => m.k === a.k))) a.wake(); });
  if (onNow || BED.length >= NAPS || BED.some(a => a.bed.phase === "go" || a.bed.phase === "climb")) return;   // one at a time
  const tired = [...actors.values()].filter(a => !a.bed && !a.up() && a.mode === "rest" && mayNap(a) && quiet(a) > NAPMS).sort((p, q) => quiet(q) - quiet(p))[0]; if (tired) tired.nod();
}
const dreamy = L => !ONLY || NAP.face ? "extra/sleeping face" : (n => n && "face/" + n)(((PARTS.face || {})[NAP.until] || {}).file ? NAP.until : L.face);   // what's on their face asleep. Until the sleeping one is drawn: nap.until, or the face they picked
const mayNap = a => (NAP.mine || a.k !== low(C.channel)) && !a.act && !a.bolt && !a.gas && !a.words && telling !== a && !VIEW.has(a.k) && !S.menus.some(m => m.k === a.k);
let lastZ = 0, whoseZ = 0;
function zs() {   // one Z at a time drifts up from the pile, each from the next one asleep
  const up = BED.filter(a => a.dozing() && !a.bed.slide), now = Date.now(); if (!up.length || now - lastZ < (NAP.zSeconds || 2) * 1000) return; lastZ = now; const a = up[whoseZ++ % up.length];
  const z = el("div", "z"), i = el("img"), [x1, y1, x2, y2] = BOX["extra/floating Z"], k = 1 / Math.max(x2 - x1, y2 - y1, 300), wide = NEST.size * .27; i.alt = ""; i.src = PIC["extra/floating Z"];
  Object.assign(i.style, { width: U * k * 100 + "%", left: 50 - (x1 + x2) / 2 * k * 100 + "%", top: 50 - (y1 + y2) / 2 * k * 100 + "%" }); z.append(i);
  const left = Math.max(14, Math.min(180 - wide - 14, a.x + a.dir * wide * .5 - wide / 2)); z.style.setProperty("--lane", (whoseZ % 2 ? 30 : 104) - left + "px");   // two lanes, so they don't run into each other
  Object.assign(z.style, { width: wide + "px", height: wide + "px", left: left + "px", top: LANE.floor - a.lift - NEST.size * (1500 - a.f.top - a.f.dy) / U - wide + "px" }); $("zs").append(z); setTimeout(() => z.remove(), 7200);
}
/* ---------- up on the edges of things ---------- */
// Every edge they can stand on, in the overlay's own places (1920 x 1080). x: from, to. y: how high it is at both ends (feet). seats: how many at once.
// like: how much they like it (0: only on the way somewhere). ways: from one edge to another, where they leap from and to, and when on the way up they
// move across (turn, 0 to 1), so nobody passes in front of the drawing or the game. side: the lane beside the drawing it goes up through
const ROAM = D.roam && D.roam.on !== false && (D.roam.on !== "test" || DEMO) ? { most: 4, chance: .4, gapSeconds: 5, leapSpeed: 240, ...D.roam } : null;
const HOLE = GAME ? [[318, 168], [1124, 190], [1124, 851], [318, 851]] : [[200, 223], [1044, 223], [1044, 817], [200, 817]], WORDS = GAME ? [1322, 480, 1900, 936] : C.chatBox === false ? null : [1576, 530, 1896, 974];   // the words in the chat window, where there is one
const BIGPC = !GAME && C.chatBox === false && C.bigComputer === true;   // the big computer on the right, with the art frames above it (../config.js). Without it the older places count
const SPOTS = GAME ? {
  floor: { x: [LANE.x1, LANE.x2], y: [LANE.floor, LANE.floor] },
  chat: { x: [1385, 1850], y: [444, 444], seats: 2, like: 3 }, lip: { x: [385, 1060], y: [167, 187], seats: 3, like: 4 }, back: { x: [84, 96], y: [259, 259], seats: 1, like: 1, corner: true }
} : {
  floor: { x: [LANE.x1, LANE.x2], y: [LANE.floor, LANE.floor] },
  knob: { x: [1132, 1140], y: [866, 867], seats: 1, like: .5 },
  ...(BIGPC ? { monitor: { x: [1354, 1854], y: [300, 320], seats: 2, like: 2 }, ticker: { x: [1285, 1865], y: [988, 988], seats: 3, like: 5 } } : { monitor: { x: [1415, 1765], y: [472, 486], seats: 3, like: 5 } }),   // on the big one they stand in front of the art frames, so only two at a time
  lip: { x: [255, 990], y: [217, 215], seats: 3, like: 4 }, knob2: { x: [106, 112], y: [876, 875], seats: 1, like: .5, corner: true }
};
if (!GAME && WORDS) delete SPOTS.monitor;   // chatBox: true in ../config.js: the computer is small again and stands elsewhere
const WAYS = (GAME ? [["floor", "chat", 1232, 1400, .62, 1318 - 1232], ["chat", "lip", 1390, 1050, .42], ["back", "lip", 90, 390, .35], ["floor", "back", 90, 90, 0]]
  : [["floor", "knob", 1160, 1136, 0, 92], ...(BIGPC ? [["knob", "monitor", 1136, 1375, .25], ["monitor", "lip", 1375, 985, .1], ["floor", "ticker", 1158, 1300, 0]] : [["knob", "monitor", 1136, 1420, .25], ["monitor", "lip", 1420, 985, .1]]), ["knob2", "lip", 109, 262, .72, 91], ["floor", "knob2", 128, 109, 0, 72]]).filter(([a, b]) => SPOTS[a] && SPOTS[b]);   // a box that leaves the overlay: take its line out of SPOTS, and nobody goes there
let lastLeap = 0, pops = [];
const range = n => SPOTS[n].x, wide = n => n !== "floor" && range(n)[1] - range(n)[0] > 200;
const doors = n => WAYS.flatMap(([a, b, xa, xb]) => a === n ? [xa] : b === n ? [xb] : []);   // where they leap on and off: nobody stands about there
const edge = (n, x) => { const s = SPOTS[n], [a, b] = s.x, p = b > a ? Math.max(0, Math.min(1, (x - a) / (b - a))) : 0; return s.y[0] + (s.y[1] - s.y[0]) * p; };
const taken = (n, me) => [...actors.values()].filter(a => a !== me && a.mode !== "leave" && (a.on === n || (a.leap && a.leap.to === n))).length;
const fits = (me, n) => n === "floor" || (edge(n, SPOTS[n].x[0]) - me.box * (FEET - me.top / U) - TAG > 2 && !(SPOTS[n].corner && (BED.length || S.menus.length)));   // his name still shows, and the corner is free of the pile and the pick menu
function path(me, from, to) {   // the first leap on the shortest way there
  const w = me.half2(), next = {}, seen = new Set([from]), q = [from];
  while (q.length) { const at = q.shift(); if (at === to) return next[at];
    for (const [a, b, xa, xb, turn, room] of WAYS) { if (room && w > room && to !== "floor") continue; for (const [f, t, x0, x1] of [[a, b, xa, xb], [b, a, xb, xa]]) if (f === at && !seen.has(t) && (to === "floor" || fits(me, t))) { seen.add(t); next[t] = next[at] || { to: t, x0, x1, turn }; q.push(t); } } }
  return null;
}
function landing(me, w) {   // where he comes down: further in when somebody stands there. null: no room
  const [lo, hi] = range(w.to), inn = w.x1 < (lo + hi) / 2 ? 1 : -1; if (!wide(w.to)) return w.x1;
  for (const by of [0, 125, 250]) { const x = Math.max(lo, Math.min(hi, w.x1 + inn * by)); if (![...actors.values()].some(a => a !== me && a.on === w.to && a.mode !== "leave" && Math.abs((a.mode === "walk" ? a.to : a.x) - x) < 100)) return x; } return null;
}
function arc(l, q, rise) {   // q: 0 at the lower end, 1 at the upper one
  const lo = rise ? [l.x0, l.y0] : [l.x1, l.y1], hi = rise ? [l.x1, l.y1] : [l.x0, l.y0], soft = p => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); }, over = 24, top = hi[1] - over, k = .8;
  return [lo[0] + (hi[0] - lo[0]) * soft((q - l.turn) / (1 - l.turn)), q < k ? lo[1] + (top - lo[1]) * Math.sin(Math.PI / 2 * soft(q / k) ** .9) : top + over * soft((q - k) / (1 - k))];
}
const KEEP = () => { const h = HOLE, box = $("menu"), up = box.classList.contains("up"); return [[h[0][0], Math.max(h[0][1], h[1][1]), h[1][0], h[2][1]], ...(WORDS ? [WORDS] : []), ...pops, ...(up ? [[box.offsetLeft, box.offsetTop, box.offsetLeft + box.offsetWidth, box.offsetTop + box.offsetHeight]] : [])]; };
function cards() {   // the overlay's open cards: whoever is up there goes behind them
  let raw = "[]"; try { raw = localStorage.getItem("hlk-pops") || "[]"; } catch (e) {} if (raw === cards.was) return; cards.was = raw;
  try { pops = JSON.parse(raw).filter(r => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite)).slice(0, 8).map(([x, y, w, h]) => [x - 14, y - 14, x + w + 14, y + h + 14]); } catch (e) { pops = []; }
  for (let i = 0; i < pops.length; i++) for (let j = i + 1; j < pops.length; j++) { const [a, b] = [pops[i], pops[j]]; if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) { pops[i] = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; pops.splice(j, 1); i = -1; break; } }   // two that overlap count as one
  behind(); const T = LANE.top; upper.style.clipPath = pops.length ? `path(evenodd, "M-100 ${-T - 100}H2020V${1180 - T}H-100Z${pops.map(([l, t, r, b]) => `M${l} ${t - T}H${r}V${b - T}H${l}Z`).join("")}")` : "";
}
{ const [l, t, r, b] = WORDS || []; roof.style.clipPath = `path(evenodd, "M0 0H1920V1080H0Z${"M" + HOLE.map(p => p.join(" ")).join("L")}Z${WORDS ? `M${l} ${t}H${r}V${b}H${l}Z` : ""}")`; }   // never over the drawing, the game or the chat's words
// a place to stand: away from the others, and not behind a doodle note if there's room elsewhere
let covered = [];   // [left, right] of each note
let inkUp = false; const CARD = [740, 906, 236, 140, -2], GLASS = [886, 1036];   // the overlay's ink bottle (../ink-bottle/): its card (middle, size, turn), which they pass behind, and the bottle, which they pass in front of
const glass = x => inkUp && x > GLASS[0] - 40 && x < GLASS[1] + 40;
const hidden = x => covered.some(([a, b]) => x > a - 34 && x < b + 34);
function spot(me) {
  let best = me.x, score = -1e9; const high = me.on !== "floor", [lo, hi] = high ? range(me.on) : [0, 0], gates = high && wide(me.on) ? doors(me.on) : [];
  for (let i = 0; i < 40; i++) {
    const x = high ? rnd(lo, hi) : rnd(Math.max(LANE.x1, pile() + 40), LANE.x2); let near = 1e9; actors.forEach(o => { if (o !== me && o.on === me.on && o.mode !== "leave") near = Math.min(near, Math.abs((o.mode === "walk" ? o.to : o.x) - x) * 130 / Math.max(130, me.half + o.half + 10)); });   // room for both names, if there is any
    const s = Math.min(near, 130) - (high ? gates.some(g => Math.abs(g - x) < 100) ? 80 : 0 : hidden(x) ? (inkUp ? 95 : 60) : glass(x) ? 45 : 0) - (Math.abs(x - me.x) < 90 ? 40 : 0) + Math.random() * 12;
    if (s > score) { score = s; best = x; }
  }
  return best;
}
function show(k, at) {   // bring him on, from the left edge (or already standing there after a reload)
  if (S.off || !ready) return; let a = actors.get(k);
  if (a && a.mode !== "leave") { a.wake(); return a; }
  if (a) { a.mode = "walk"; a.gone = null; a.node.style.opacity = ""; if (a.leap) a.mode = "rest"; else a.go(); return a; }
  const here = [...actors.values()].filter(o => o.mode !== "leave");
  if (here.length >= MOST) here.filter(o => !VIEW.has(o.k) && !o.bolt).sort((p, q) => (!!q.bed - !!p.bed) || (isPlain(q.rec()) - isPlain(p.rec())) || (p.rec().at || 0) - (q.rec().at || 0)).slice(0, here.length - MOST + 1).forEach(o => { o.leave(); });
  const line = Math.min(...[...actors.values()].filter(o => o.x < 0 && o.mode !== "leave").map(o => o.x - 95), -SIZE / 2);   // several at once come on in single file
  a = new Dude(k, at == null ? line : at); a.hello = at == null && WAVE ? 0 : null; actors.set(k, a); return a;
}
function sync() {   // after a reload, or when the other scene's page changed something
  S = read(); if (!ready) return;
  if (S.off) { menus(); line.splice(0).forEach(q => { if (!onNow || q.k !== onNow.k) VIEW.delete(q.k); }); return actors.forEach(a => a.leave()); }
  clothed(); shows(); menus();
  actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); else if (!a.act && a._w !== a.sign()) a.dress(); });
  Object.entries(S.who).filter(([k, r]) => isOut(r) && !actors.has(k) && !VIEW.has(k)).sort((p, q) => q[1].at - p[1].at).slice(0, Math.max(0, MOST - actors.size)).forEach(([k, r]) => { if (r.told && Date.now() - r.told < 10000 && untold(r)) { const a = show(k); if (a) greet(a); return; }   // the other scene's page just heard them
    const a = show(k, 0); if (a && Date.now() - (r.at || 0) > NAPMS && BED.length < NAPS && mayNap(a)) return a.nod(true); if (a) { a.x = spot(a); a.mode = "rest"; a.t = rnd(3, 15); } });
  actors.forEach(a => { if (!a.bed && !a.act && a.mode === "rest" && !a.sit && a.t < 15 && a.x < pile() && Date.now() - born < 3000) a.x = spot(a); });   // just loaded: nobody starts out in front of the pile
}

/* ---------- the doodle notes: he passes behind them, so the words stay readable ---------- */
// The overlay keeps its doodle line in the same storage. A hidden copy of the notes says where they sit.
let lastNotes = null;
function notes() {
  let raw = "[]"; if (!GAME) try { raw = localStorage.getItem("hlk-doodles") || "[]"; } catch (e) {}
  if (raw === lastNotes) return; lastNotes = raw;
  let list = []; try { list = JSON.parse(raw) || []; } catch (e) {}
  const box = $("notes"), room = inkUp ? 2 : 4; box.replaceChildren(); box.classList.toggle("two", inkUp);   // two notes when the ink bottle is beside them, as on the overlay
  list.slice(0, room).forEach((d, i) => { const n = el("div", "note"), t = String(d.text || ""); n.append(el("b", "", i === 0 ? "NOW DRAWING" : i === room - 1 && list.length > room ? `UP NEXT \u00b7 +${list.length - room} MORE` : "UP NEXT"), el("span", t.length > 60 ? "long" : "", t), el("small", "", "\u2014 " + d.user));
    n._r = ((i * 7 + 3) % 9 - 4) * Math.PI / 180; box.appendChild(n); });
  mask();
}
function mask() {
  const box = $("notes"), W = LANE.right, H = LANE.floor + 6 - LANE.top; covered = []; noteBoxes = [];
  let path = `M0 0H${W}V${H}H0Z`;
  const papers = [...box.children].map(n => [box.offsetLeft + n.offsetLeft + n.offsetWidth / 2, box.offsetTop + n.offsetTop + n.offsetHeight / 2, n.offsetWidth, n.offsetHeight, n._r]); if (inkUp) papers.push([...CARD.slice(0, 4), CARD[4] * Math.PI / 180]);
  papers.forEach(([X, Y, pw, ph, turn]) => { const w = pw + 6, h = ph + 6, cx = X, cy = Y - LANE.top, c = Math.cos(turn), s = Math.sin(turn);
    const ex = (w * Math.abs(c) + h * Math.abs(s)) / 2, ey = (w * Math.abs(s) + h * Math.abs(c)) / 2; noteBoxes.push([cx - ex, cy - ey, cx + ex, cy + ey]);
    const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => `${(cx + x * c - y * s).toFixed(1)} ${(cy + x * s + y * c).toFixed(1)}`);
    path += `M${pts.join("L")}Z`; covered.push([cx - w / 2, cx + w / 2]); });
  yard.style.clipPath = covered.length ? `path(evenodd, "${path}")` : "";
}

// Is the ink bottle up? The Worker says so (the overlay asks it the same), and the test page looks at the overlay behind it. No answer: as it was
function inked(on) { if (on === inkUp) return; inkUp = on; lastNotes = null; notes(); }
async function askInk() {
  if (GAME) return; const [at, key] = workerAt();
  if (at && key) { try { const r = await fetch(`${at}/bottle?key=${encodeURIComponent(key)}`, { cache: "no-store" }), j = r.ok ? await r.json() : {}; if (typeof j.on === "boolean") inked(j.on && (C.inkBottle || {}).on !== false); } catch (e) {} setTimeout(askInk, 20000); return; }
  if (DEMO) { try { const f = document.querySelector("iframe"); inked(!!f && f.contentDocument.documentElement.classList.contains("inked")); } catch (e) {} setTimeout(askInk, 1000); }
}

/* ---------- the private copy, in case OBS loses its own ---------- */
// The storage above is the real one. With ?shop= in the address, a viewer's goes to the shop-alerts Worker too when he changes: the name,
// the Twitch number, the parts and the size, nothing they typed. When this page starts it asks for them all and puts back whoever is
// missing or older here. One viewer at a time and the newest change wins, so an empty page or an old copy never replaces anything.
const SAFE = new Map(); let pulled = false, asking = false, askNext = 0;   // SAFE: what the Worker has of each one
const markOf = r => r.m + ":" + (r.id || "");
async function dudesAt(body) {   // null when there's no answer
  const [base, key] = workerAt(); if (DEMO || !base || !key) return null;
  const said = fetch(`${base}/dudes?key=${encodeURIComponent(key)}`, body ? { method: "POST", body: JSON.stringify(body) } : { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
  return Promise.race([said, new Promise(res => setTimeout(() => res(null), 6000))]);
}
function putBack(list) {
  S = read(); let some = false; const wear = (r, x) => { ["p", "g"].forEach(t => { if (x[t] && Object.keys(x[t]).length) r[t] = x[t]; else delete r[t]; }); if (x.big) r.big = x.big; else delete r.big; if (x.id) r.id = x.id; some = true; };
  list.forEach(x => {
    if (!x || !x.k || !(x.m > 0)) return; SAFE.set(x.k, markOf(x));
    const twin = x.id && Object.keys(S.who).find(y => y !== x.k && S.who[y].id === x.id), t = twin && S.who[twin];
    if (t) { if ((t.m || 0) >= x.m) return; if ((t.at || 0) > x.m) { wear(t, x); t.m = Date.now(); return; } delete S.who[twin]; }   // the same viewer, by another name
    const r = S.who[x.k]; if (r && (r.m || 0) >= x.m) return; const to = r || (S.who[x.k] = { n: x.n || x.k, out: false, at: x.m }); wear(to, x); to.m = x.m;
  });
  if (some) { store(); if (ready) sync(); }
}
async function backup() {
  if (asking || Date.now() < askNext) return; asking = true;
  try {
    if (!pulled) { const j = await dudesAt(); if (j && Array.isArray(j.dudes)) { putBack(j.dudes); pulled = true; } else askNext = Date.now() + 30000; return; }
    S = read(); const due = Object.entries(S.who).filter(([k, r]) => r.m && SAFE.get(k) !== markOf(r)).slice(0, 50); if (!due.length) return;
    const j = await dudesAt({ dudes: due.map(([k, r]) => ({ k, n: r.n, id: r.id, p: r.p, g: r.g, big: r.big, m: r.m })) });
    if (j && j.ok) due.forEach(([k, r]) => SAFE.set(k, markOf(r))); else askNext = Date.now() + 60000;
  } catch (e) { askNext = Date.now() + 60000; } finally { asking = false; }
}

/* ---------- redeems and chat ---------- */
const rewards = {}; for (const [k, v] of Object.entries(REWARDS)) rewards[squash(k)] = v;
let botUp = false;
function redeemed(d) {   // a Streamer.bot RewardRedemption
  const title = (d.reward && d.reward.title) || d.rewardTitle || d.title || "", what = rewards[squash(title)];
  const u = d.user || {}, name = d.user_name || d.userName || u.name || u.display_name || d.displayName || "", login = d.user_login || d.userLogin || u.login || name, id = d.id || d.redemptionId;
  if (FARTS.has(squash(title))) { gassy(login, name, "sb"); return true; }
  if (!what) return false; if (workerUp) return true;
  redeem(what, login, name, d.user_input || d.userInput || d.input || "", id ? "sb" + id : null, "sb"); return true;
}
// For Lady K and her mods: !streaker off · !streaker on · !dude · !dude banana, grumpy · !dude give @name banana · !dude grow @name · !dude bye @name · !dudes off · !dudes on
// !dude menu puts the pick menu up for whoever typed it, to try it without a redeem.
// !dudes link customize (or grow), then redeem that reward once: from then on it works through chat, without Streamer.bot.
// Twitch only puts a redeem in chat when the reward asks for text, so that has to be on.
function command(text, login, name, id) {
  const run = RUNS && text.trim().match(/^!streakers?\s+(on|off)$/i); if (run) { change(s => { if (/off/i.test(run[1])) s.clad = true; else delete s.clad; }); clothed(); return true; }
  const m = text.trim().match(/^!(dudes?)\b\s*(.*)$/i); if (!m) return false; const arg = m[2].trim(), key = id ? "cmd" + id : null;
  if (/^off$/i.test(arg)) { change(s => { s.off = true; }); sync(); return true; }
  if (/^on$/i.test(arg)) { change(s => { s.off = false; }); sync(); return true; }
  const l = arg.match(/^link\s+(customize|grow)$/i); if (l) { change(s => { s.pend = [l[1].toLowerCase(), Date.now()]; }); return true; }
  const p = arg.match(/^(bye|give|grow)\s+@?(\S+)\s*(.*)$/i), who = p && ((S.who[low(p[2])] || {}).n || p[2].replace(/^@/, ""));
  if (p && /bye/i.test(p[1])) { sendOff(p[2]); return true; }
  if (p && /grow/i.test(p[1])) { redeem("grow", p[2], who, "", key, "cmd"); return true; }
  if (p) { if (p[3]) redeem("customize", p[2], who, p[3], key, "cmd"); else join(p[2], who); return true; }
  if (/^menu$/i.test(arg) && MENU) { openMenu(login, name, key, "cmd"); return true; }
  if (/^grow$/i.test(arg)) redeem("grow", login, name, "", key, "cmd"); else if (arg) redeem("customize", login, name, arg, key, "cmd"); else join(login, name); return true;
}
function parse(raw) {
  const out = { tags: {} }; let s = raw;
  if (s[0] === "@") { const i = s.indexOf(" "); s.slice(1, i).split(";").forEach(kv => { const j = kv.indexOf("="); out.tags[kv.slice(0, j)] = kv.slice(j + 1).replace(/\\s/g, " ").replace(/\\:/g, ";"); }); s = s.slice(i + 1); }
  const m = s.match(/^:(\S+) (\S+) (\S+)(?: :(.*))?$/); if (!m) return null;
  out.prefix = m[1]; out.cmd = m[2]; out.text = m[4] || ""; return out;
}
function irc(m) {
  if (m.cmd === "CLEARMSG") return unsay(w => w.id && w.id === m.tags["target-msg-id"]);   // one message deleted
  if (m.cmd === "CLEARCHAT") return unsay((w, a) => !m.text || a.k === low(m.text));   // a timeout or a ban, or the whole chat cleared
  if (m.cmd === "USERNOTICE" && m.tags["msg-id"] === "viewermilestone" && m.tags["msg-param-category"] === "watch-streak") return streaking(m);
  if (m.cmd !== "PRIVMSG") return; const login = (m.prefix || "").split("!")[0], name = m.tags["display-name"] || login;
  const marks = m.tags.badges || "", mine = /broadcaster/.test(marks), rid = m.tags["custom-reward-id"];
  if (mine && /^\s*\[bot\]/i.test(m.text)) return;   // the chat bot posts from Lady K's own account: those lines aren't her talking
  const sub = mine || /(^|,)(subscriber|founder)\//.test(marks + "," + (m.tags["badge-info"] || "")); linked(login, name, m.tags["user-id"]); badges(login, name, sub);
  if (rid) {   // a reward with text, straight from chat: it carries the reward's id but not its name, so it has to be linked once
    if (S.pend && Date.now() - S.pend[1] < 300000) change(s => { if (s.pend) { s.links[rid] = s.pend[0]; delete s.pend; } });
    const kind = S.links[rid]; if (kind && !botUp && !workerUp) return redeem(kind, login, name, m.text, m.tags.id ? "irc" + m.tags.id : null, "irc");
    if (kind) return; if (!botUp && bound(rid)) gassy(login, name, "irc");
  }
  const boss = /broadcaster|moderator/.test(marks); if (boss && command(m.text, login, name, m.tags.id)) return;
  if (LOOKWORD && low(m.text).split(/\s/)[0] === LOOKWORD) { board(boss); return chatted(login, name, mine, m.tags["user-id"], boss || sub); }
  if (!picked(login, name, m.text, sub)) chatted(login, name, mine, m.tags["user-id"], boss || sub, rid || /^\s*!/.test(m.text) || (mine && !D.chatMine) ? "" : spoken(m), m.tags.id);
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

// Redeems by way of the shop-alerts Worker, the same line the overlay reads (../shop.js). On only with ?shop=<Worker address>&shopkey=<key> in the OBS address
let workerUp = false;   // once the Worker has brought a redeem, chat and Streamer.bot stop counting them, so nobody grows twice for one redeem
function worker() {
  const q = new URLSearchParams(location.search); if (!window.HLKShop || !/^https:\/\//.test(q.get("shop") || "")) return;
  window.HLKShop.start({ base: q.get("shop"), key: q.get("shopkey"), everySeconds: (C.shopAlerts || {}).checkSeconds || 5, onAlert: a => { if (a.type === "redeem") workerUp = true; hear(a); } });
}
function hear(a) { const what = a.type === "redeem" && rewards[squash(a.title)]; if (what) redeem(what, a.login || a.name, a.name || a.login, a.message, a.id ? "wk" + a.id : null, "wk"); }

/* ---------- start ---------- */
let ready = false, lastT = 0, sorted = 0; const born = Date.now();
function frame(t) { const dt = Math.min(.1, (t - lastT) / 1000 || 0); lastT = t; [...actors.values()].forEach(a => a.tick(dt)); if ((sorted += dt) >= .25) { sorted = 0; labels(); } requestAnimationFrame(frame); }
const dressAll = () => actors.forEach(a => a.dress());
async function start() {
  S = read(); const none = !Object.values(S.who).some(r => !isPlain(r)); Object.values(S.who).forEach(r => { if (!isPlain(r) && !r.m) r.m = r.at || Date.now(); }); store(); const back = backup();   // dressed before there was a copy: they go in it now
  askInk(); notes(); setInterval(notes, 1000); if (document.fonts && document.fonts.ready) { const again = () => { mask(); actors.forEach(a => a.name()); }; document.fonts.ready.then(again); if (document.fonts.load) document.fonts.load('700 28px "Atkinson Hyperlegible"').then(again, () => {}); }
  const all = []; TYPES.forEach(t => Object.entries(PARTS[t] || {}).forEach(([n, d]) => all.push(loadPart(t, n, d.file)))); Object.entries(GEAR).forEach(([n, d]) => all.push(loadPart("gear", n, d.file)));
  all.push(loadPart("extra", "cloud", GAS.cloud), loadPart("extra", "sleeping face", NAP.face), loadPart("extra", "floating Z", NAP.z)); if (RUNS) { if (!PIXELS) all.push(loadPart("extra", "boxers", STREAK.boxers)); if (STREAK.foot) all.push(loadPart("legs", "bare foot", STREAK.foot)); } await Promise.all(all); if (none) await back;   // nobody here: they may all be in the copy, so that comes first (it waits 6 seconds at most)
  change(s => { for (const [k, r] of Object.entries(s.who)) if (isPlain(r) && !r.bye && Date.now() - (r.at || 0) > 60 * 86400000) delete s.who[k]; });   // plain ones nobody has used in two months
  change(s => { s.menus = s.menus.filter(m => Date.now() - Math.max(m.at, m.until) < 1800000); });
  ready = true; sync(); requestAnimationFrame(frame); setInterval(menus, 500); setInterval(naps, 1000); if (RUNS) setInterval(runs, 500); setInterval(zs, 250); if (ROAM || HUGE) { cards(); setInterval(cards, 200); }
  setInterval(() => actors.forEach(a => { if (!isOut(S.who[a.k])) a.leave(); }), 30000);   // quiet for a long while: he strolls off
  addEventListener("storage", e => { if (e.key === KEY) sync(); if (e.key === "hlk-pops" && (ROAM || HUGE)) cards(); if (e.key === "hlk-fart-cue") called(); if (e.key === "hlk-fart") sniff(); }); setInterval(() => { called(); sniff(); }, 120);
  if (DEMO) return window.HLK_DUDES_DEMO && window.HLK_DUDES_DEMO(api);
  const chan = String(C.channel || "").toLowerCase().replace(/[^a-z0-9_]/g, ""); if (chan) chat(chan); if (SB.on) bot(); worker(); setInterval(backup, 5000);
}
const api = { RUNS, PIXELS, clothed, laps, runs, lap, labels, plate, EDGE, backup, linked, grid, HUGE, cards, BED, NAPMS, naps, mayNap, pile, pretend: x => { pretend = { ...pretend, ...x }; }, telling: () => telling, menuRead, picksOf, shut, menus, ITEMS, change, irc, redeemed, hear, line, VIEW, now: () => onNow, steps, S: () => S, read, read4, actors, sync, ONLY, FLOATS, loadPart, dressAll, looks, TYPES, PICK, PLAIN, PARTS, GEAR, OWN, titled, VOCAB, REWARDS, TIERS, KEY, GAME, FIT, LANE, SPOTS, WAYS, ROAM, HOLE, WORDS, arc, edge, path, taken, fits, cards, leapNow: () => { lastLeap = 0; } };
if (DEMO) { document.documentElement.classList.add("demo"); const s = el("script"); s.src = "demo.js?v=23"; s.onload = start; s.onerror = start; document.body.appendChild(s); }
else start();
})();
