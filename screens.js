/* HeyLadyK: Starting Soon (starting.html), Be Right Back (brb.html) and the end credits (credits.html).
   One OBS browser source each, 1920 x 1080. Settings are in config.js under "screens" and "credits". */
(function () {
  const C = window.HLK || {}, S = C.screens || {}, CR = C.credits || {}, T = window.HLKT;
  const MODE = document.body.dataset.screen, DEMO = T.DEMO, $ = id => document.getElementById(id);
  const stage = $("stage");
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
  addEventListener("resize", fit); fit();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const qs = new URLSearchParams(location.search);
  const clock = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const ART = (C.wallArt || []).filter(Boolean), ADS = (C.printAds || []).filter(a => a && a.file);
  let onAir = true;
  addEventListener("obsSourceActiveChanged", e => { onAir = !!(e.detail && e.detail.active); if (onAir && MODE === "starting") freshCountdown(); radioLevel(); });

  /* ---------- Lady K's art, cross-fading in taped frames ---------- */
  let artI = Math.floor(Math.random() * Math.max(1, ART.length));
  function artIn(frame) {
    if (!ART.length) { frame.style.display = "none"; return; }
    const src = ART[artI++ % ART.length], others = [...document.querySelectorAll(".art img")].map(i => i.dataset.src);
    if (ART.length > 2 && others.includes(src)) return artIn(frame);
    const old = [...frame.querySelectorAll("img")], img = new Image(); img.dataset.src = src; img.alt = ""; img.style.opacity = 0;
    img.onload = () => { requestAnimationFrame(() => { img.style.opacity = 1; }); setTimeout(() => old.forEach(o => o.remove()), 3000); };
    img.onerror = () => img.remove(); img.src = src; frame.insertBefore(img, frame.querySelector(".tape"));
  }
  function artRotate(frames, seconds) {
    frames.forEach(artIn); if (ART.length < 2) return; let turn = 0;
    setInterval(() => artIn(frames[turn++ % frames.length]), seconds * 1000);
  }

  /* ---------- the radio: Lofi Girl, as on the overlay ---------- */
  let radio = null;
  function radioLevel() {
    if (!radio) return; let vol = 1; try { vol = (JSON.parse(localStorage.getItem("hlk-volumes") || "{}").radio); } catch (e) {} if (!(vol >= 0)) vol = (C.volumes || {}).radio ?? 1;
    const v = onAir ? Math.round(Math.min(100, (C.lofiGirlVolume || 95) * vol)) : 0;
    try { radio.contentWindow.postMessage({ hlk: "radio", cmd: "volume", v }, "*"); radio.contentWindow.postMessage({ hlk: "radio", cmd: onAir ? "play" : "pause" }, "*"); } catch (e) {}
  }
  const station = qs.get("radio") ?? S.radio ?? "lofigirl";
  if (station && station !== "off") {
    radio = el("iframe"); radio.title = "radio"; radio.allow = "autoplay"; radio.src = "radio.html#" + station;
    radio.style.cssText = "position:absolute;width:4px;height:4px;left:-10px;top:-10px;opacity:0;border:0";
    radio.onload = () => setTimeout(radioLevel, 1500); document.body.appendChild(radio);
    addEventListener("message", e => { if (e.data && e.data.hlk === "radio-status" && e.data.state === "playing") radioLevel(); });
  }

  /* ---------- chat strip (Starting Soon and BRB): the newest few lines ---------- */
  function chatLine(user, text) {
    const box = $("chatStrip"); if (!box || !text || text.startsWith("!")) return;
    const d = el("div", "say"); d.appendChild(el("b", "", user + ": ")); d.appendChild(document.createTextNode(text.replace(/\s+/g, " ").slice(0, 140)));
    box.appendChild(d); const says = box.querySelectorAll(".say"); if (says.length > 2) says[0].remove();
    setTimeout(() => { d.style.opacity = 0; setTimeout(() => d.remove(), 1600); }, (S.chatSeconds || 40) * 1000);
  }
  function onChat(m) {
    if (m.cmd !== "PRIVMSG") return; const t = m.tags || {}, user = t["display-name"] || (m.prefix || "").split("!")[0];
    if (T.isBot(T.low(user))) return; let text = m.text; if (text.startsWith("\u0001ACTION ")) text = text.slice(8, -1);
    chatLine(user, text);
  }

  /* ================= STARTING SOON ================= */
  const MINUTES = () => { const q = parseFloat(qs.get("minutes")); return q >= 0 ? q : (+S.countdownMinutes >= 0 ? +S.countdownMinutes : 5); };
  function freshCountdown() {   // a countdown that ended more than 10 minutes ago (or never started) starts again
    const s = T.settings(); if (!s.countdownEnd || Date.now() - s.countdownEnd > 600000) T.setSettings(x => { x.countdownEnd = Date.now() + MINUTES() * 60000; });
  }
  let demoEnd = Date.now() + MINUTES() * 60000;
  function tick() {
    const end = DEMO ? demoEnd : (T.settings().countdownEnd || Date.now()), left = Math.max(0, Math.round((end - Date.now()) / 1000));
    const c = $("count"); if (left > 0) { c.className = ""; c.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; }
    else { c.className = "soon"; c.textContent = "ANY MINUTE NOW"; }
    $("signLabel").textContent = left > 0 ? "SIGNING ON IN" : "STAND BY FOR";
  }
  const LABELS = ["NEXT", "THEN", "LATER", "LATER", "LATER", "LATER", "LATER", "LATER", "LATER", "LATER", "LATER", "LATER"];
  const DEMO_LINEUP = ["Coffee and a warm-up sketch", "Doodle requests from chat", "A haunted diner, inked and colored"];
  function programs() {
    const s = T.settings(), end = DEMO ? demoEnd : (s.countdownEnd || Date.now());
    const lineup = DEMO ? DEMO_LINEUP : (s.lineup && s.lineup.length ? s.lineup : (S.lineup || []));
    const rows = [{ t: clock(end), h: "Sign-on", p: "Good morning from Lady K TV" }];
    lineup.forEach((x, i) => { const m = String(x).match(/^(\d{1,2}(?::\d{2})?\s*(?:[ap]\.?m\.?)?)\s+(.+)$/i); rows.push(m ? { t: m[1].toUpperCase(), h: m[2] } : { t: LABELS[i], h: x }); });
    let doodles = []; try { doodles = DEMO ? [{ user: "orbit_olive", text: "a ghost riding a rocket" }, { user: "TapeHead88", text: "a cat in a puffy spacesuit" }] : JSON.parse(localStorage.getItem("hlk-doodles") || "[]"); } catch (e) {}
    doodles.slice(0, 4).forEach((d, i) => rows.push({ t: i ? "" : "SKETCH", h: d.text, p: `A doodle for ${d.user}` }));
    if (doodles.length > 4) rows.push({ t: "", h: `And ${doodles.length - 4} more doodles`, p: "From the request line" });
    const all = (S.allMorning || ["Lady K TV|On the VCR: Space, Spooky, Cozy and Computing", "Longplays|Old games on the monitor", "Lofi Girl|On the radio, all morning",
      `Doodle requests|Cheer ${C.doodleBits || 300} bits with "doodle" and your idea for a ${C.doodleMinutes || 10}-minute sketch`, "Channel points|Run the show: saucers, rockets, old ads and more"]);
    all.forEach((x, i) => { const [h, p] = String(x).split("|"); rows.push({ t: i ? "" : "ALL MORNING", all: true, h, p }); });
    return rows;
  }
  let rowsKey = "", scrollY = 0, scrollH = 0, lastT = 0;
  function renderListings() {
    const rows = programs(), key = JSON.stringify(rows); if (key === rowsKey) return; rowsKey = key;
    const box = $("rows"); box.textContent = "";
    const add = () => rows.forEach(r => { const d = el("div", "row"); d.appendChild(el("div", "t" + (r.all ? " all" : ""), r.t || "")); const b = el("div"); b.appendChild(el("h4", "", r.h)); if (r.p) b.appendChild(el("p", "", r.p)); d.appendChild(b); box.appendChild(d); });
    add(); const h = box.scrollHeight, view = $("view").clientHeight;
    if (h > view) { scrollH = h; add(); } else { scrollH = 0; scrollY = 0; box.style.transform = ""; }   // too long to fit: it scrolls slowly, round and round
  }
  function scroll(now) {
    if (scrollH) { const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0; scrollY = (scrollY + dt * (S.scrollSpeed || 22)) % scrollH; $("rows").style.transform = `translateY(${-scrollY.toFixed(1)}px)`; }
    lastT = now; requestAnimationFrame(scroll);
  }

  /* ================= BE RIGHT BACK ================= */
  function snowBurst(ms) {
    const cv = $("snow"), x = cv.getContext && cv.getContext("2d"); if (!x) return Promise.resolve(); cv.style.display = "block"; const img = x.createImageData(cv.width, cv.height); let stop = false;
    const frame = () => { if (stop) return; for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); requestAnimationFrame(frame); };
    frame(); return new Promise(r => setTimeout(() => { stop = true; cv.style.display = "none"; r(); }, ms));
  }
  let breakTurn = 0, adI = Math.floor(Math.random() * Math.max(1, ADS.length)), brbArtI = Math.floor(Math.random() * Math.max(1, ART.length));
  async function commercial() {
    const useArt = ART.length && (!ADS.length || breakTurn++ % 2 === 1);
    const b = $("break"), img = b.querySelector("img"), cap = b.querySelector(".cap"); cap.textContent = "";
    if (useArt) { img.src = ART[brbArtI++ % ART.length]; cap.appendChild(el("b", "", "FROM THE LADY K GALLERY")); }
    else if (ADS.length) { const a = ADS[adI++ % ADS.length]; img.src = a.file; cap.appendChild(el("b", "", "A WORD FROM OUR SPONSORS")); cap.appendChild(el("span", "", `${a.title}, ${a.year}`)); }
    else return;
    await snowBurst(900); b.style.display = "block";
    setTimeout(async () => { await snowBurst(700); b.style.display = "none"; }, (S.brbShowSeconds || 14) * 1000 * (DEMO ? 0.5 : 1));
  }
  function brbTick() {
    const end = T.settings().brbEnd, left = end ? Math.round((end - Date.now()) / 1000) : 0;
    $("away").textContent = left > 0 ? `BACK IN ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "";
  }

  /* ================= CREDITS ================= */
  const FXL = { ufo: "Flying saucers sighted", rocket: "Rockets launched", static: "Please Stand By", hydrate: "Hydration breaks", doitlady: "Do It, Lady!",
    transmission: "Incoming transmissions", channel: "Channel changes", surf: "Channel changes", rewind: "Tapes rewound", meme: "Memes", ad: "Old ads read",
    commercial: "Commercial breaks", magazine: "Magazine pages", classified: "Classifieds", recipe: "Recipes", horoscope: "Horoscopes read", vote: "Station votes", sound: "TV and radio swaps" };
  function demoNight() {
    return { start: Date.now() - 7200000, chat: { moonbeam_mo: 41, tapehead88: 33, vhs_val: 21, glitterghoul: 17, radarlove: 12, orbit_olive: 9, cosmic_carl: 4, quiet_quinn: 1 },
      names: { moonbeam_mo: "moonbeam_mo", tapehead88: "TapeHead88", vhs_val: "vhs_val", glitterghoul: "GlitterGhoul", radarlove: "radarlove", orbit_olive: "orbit_olive", cosmic_carl: "cosmic_carl", quiet_quinn: "quiet_quinn", spaceagesally: "SpaceAgeSally" },
      follows: ["quiet_quinn", "PancakeGhost", "dawn_patrol"], subs: [{ u: "vhs_val", m: 1 }, { u: "GlitterGhoul", m: 14 }], gifts: { radarlove: 5 },
      raids: [{ u: "SpaceAgeSally", n: 23 }], bits: { orbit_olive: 600, tapehead88: 300 },
      doodles: [{ u: "orbit_olive", t: "a ghost riding a rocket" }, { u: "TapeHead88", t: "a cat in a puffy spacesuit" }],
      fx: { fart: { total: 7, by: { cosmic_carl: 4, vhs_val: 3 } }, ufo: { total: 3, by: { moonbeam_mo: 2, radarlove: 1 } }, hydrate: { total: 2, by: { tapehead88: 2 } }, rocket: { total: 1, by: { vhs_val: 1 } } },
      games: ["Dig Dug (C64)", "Okami (PS2)"], hidden: [] };
  }
  function nextShowLine() {
    const s = T.settings().nextShow; if (s === "off") return "";
    if (s) return /^next/i.test(s) ? s : `Next show: ${s}`;
    return CR.nextShow ?? "Next show: some early morning soon. Follow so you don't miss it.";
  }
  function buildCredits() {
    const n = DEMO ? demoNight() : (T.night() || {}), reel = $("reel"); reel.textContent = "";
    const hid = new Set((n.hidden || []).map(T.low)), ok = u => u && !hid.has(T.low(u)) && !T.isBot(T.low(u)), nm = l => (n.names || {})[l] || l;
    const top = el("div"); top.appendChild(el("div", "cr-title", "LADY K TV PRESENTS")); top.appendChild(el("div", "cr-big", "This Morning's Stream"));
    top.appendChild(el("div", "cr-date", new Date(n.start || Date.now()).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }).toUpperCase()));
    reel.appendChild(top);
    const sec = (title, parts) => { parts = parts.filter(Boolean); if (!parts.length) return; const s = el("div", "cr-sec"); s.appendChild(el("h3", "", title)); parts.forEach(p => s.appendChild(p)); reel.appendChild(s); };
    const group = (label, items, cls = "cr-name") => { items = items.filter(Boolean); if (!items.length) return null; const g = el("div"); if (label) g.appendChild(el("h5", "", label)); items.forEach(i => g.appendChild(typeof i === "string" ? el("div", cls, i) : i)); return g; };
    const pair = (a, b) => { const d = el("div", "cr-pair"); d.appendChild(el("span", "", a)); d.appendChild(el("span", "", b)); return d; };

    sec("DRAWN AND HOSTED BY", [el("div", "cr-name", "Lady K")]);
    const subs = [], seenSub = new Set(); (n.subs || []).forEach(s => { const l = T.low(s.u); if (ok(s.u) && !seenSub.has(l)) { seenSub.add(l); subs.push(s.m > 1 ? `${s.u} (${s.m} months)` : s.u); } });
    const gifts = Object.entries(n.gifts || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]).map(([l, c]) => pair(nm(l), `${c} gift sub${c === 1 ? "" : "s"}`));
    const follows = (n.follows || []).filter(ok);
    const chatters = Object.entries(n.chat || {}).filter(([l, c]) => c > 0 && ok(l)).sort((a, b) => b[1] - a[1]);
    const topN = chatters.slice(0, CR.topChatters || 5).map(([l]) => nm(l)), rest = chatters.length - topN.length;
    const starring = [group("New subscribers", subs), group("Gifted subs", gifts), group("New followers", follows.slice(0, 30)),
      follows.length > 30 ? el("div", "cr-small", `and ${follows.length - 30} more new followers`) : null,
      group("Top chatters", topN), rest > 0 ? el("div", "cr-small", `and ${rest} more in chat`) : null];
    if (!starring.some(Boolean)) starring.push(el("div", "cr-name", "You, for stopping by"));
    sec("STARRING", starring);
    sec("ART DEPARTMENT", [group("Doodles drawn this morning", (n.doodles || []).filter(d => ok(d.u)).map(d => { const g = el("div", "cr-doodle"); g.appendChild(el("div", "cr-name", `"${d.t}"`)); g.appendChild(el("div", "cr-small", `for ${d.u}`)); return g; })),
      group("Wall art and everything else", ["Lady K"])]);
    const raids = (n.raids || []).filter(r => ok(r.u)).map(r => pair(r.u, r.n ? `raided with ${r.n}` : "raided"));
    const bits = Object.entries(n.bits || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]).map(([l, c]) => pair(nm(l), `${c} bits`));
    const fart = (n.fx || {}).fart, mostBy = f => { const e = Object.entries(f.by || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]); return e[0] && e[0][1] > 1 && (!e[1] || e[0][1] > e[1][1]) ? `, most by ${nm(e[0][0])}` : ""; };
    sec("STUNTS", [group("Raids", raids), group("Bits", bits), fart && fart.total ? group("", [pair("Official fart count", `${fart.total}${mostBy(fart)}`)]) : null]);
    const fx = {}; Object.entries(n.fx || {}).forEach(([k, f]) => { if (k === "fart" || !f.total) return; const lab = FXL[k] || k; fx[lab] = fx[lab] || { total: 0, by: {} }; fx[lab].total += f.total; Object.entries(f.by || {}).forEach(([u, c]) => fx[lab].by[u] = (fx[lab].by[u] || 0) + c); });
    sec("SPECIAL EFFECTS", Object.entries(fx).sort((a, b) => b[1].total - a[1].total).map(([lab, f]) => pair(lab, `${f.total}${mostBy(f)}`)));
    sec("ON THE MONITOR", (n.games || []).slice(0, 12).map(g => el("div", "cr-name", g)));
    sec("MUSIC", [el("div", "cr-name", CR.music || "Lofi Girl"), el("div", "cr-small", CR.musicNote || "youtube.com/@LofiGirl")]);
    const end = el("div", "cr-end"); end.appendChild(el("div", "thanks", "Thanks for watching!"));
    if (CR.shop) { const s = el("div", "shop", "Prints and more at"); s.appendChild(el("b", "", CR.shop)); end.appendChild(s); }
    const next = nextShowLine(); if (next) end.appendChild(el("div", "next", next));
    end.appendChild(el("div", "off", "THIS CONCLUDES OUR BROADCAST MORNING")); reel.appendChild(end);
    return end;
  }
  function rollCredits() {   // roll up slowly, stop on the thank-you card, hold, then roll again with the latest tally
    const end = buildCredits(), reel = $("reel"), speed = (CR.speed || 30) * (DEMO ? 3 : 1);
    const stopAt = -(end.offsetTop + end.offsetHeight / 2 - 540), startAt = 1080; let y = startAt, last = 0;
    reel.style.opacity = 1; reel.style.transition = "";
    const step = now => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now; y = Math.max(stopAt, y - dt * speed); reel.style.transform = `translateY(${y.toFixed(1)}px)`;
      if (y > stopAt) return requestAnimationFrame(step);
      setTimeout(() => { reel.style.transition = "opacity 2s"; reel.style.opacity = 0; setTimeout(rollCredits, 2200); }, (CR.holdSeconds || 40) * 1000 * (DEMO ? 0.25 : 1));
    };
    requestAnimationFrame(step);
  }

  /* ---------- start ---------- */
  if (MODE === "starting") {
    if (!DEMO) freshCountdown(); tick(); setInterval(tick, 1000);
    renderListings(); setInterval(renderListings, 15000); requestAnimationFrame(scroll);
    artRotate([$("artA"), $("artB")], S.artSeconds || 20);
    const tip = $("chatStrip"); if (tip) tip.appendChild(el("div", "tip", "MIC OFF · SAY GOOD MORNING IN CHAT"));
  }
  if (MODE === "brb") {
    brbTick(); setInterval(brbTick, 1000);
    const every = (S.brbCutSeconds || 40) * 1000 * (DEMO ? 0.3 : 1); setTimeout(function cut() { if (onAir) commercial(); setTimeout(cut, every); }, every);
    const tip = $("chatStrip"); if (tip) tip.appendChild(el("div", "tip", "CHAT IS STILL OPEN · LADY K READS IT WHEN SHE'S BACK"));
  }
  if (MODE === "credits") { artRotate([$("artC")], S.creditsArtSeconds || 12); document.fonts && document.fonts.ready ? document.fonts.ready.then(rollCredits) : rollCredits(); }
  if (MODE !== "credits") T.listen(onChat); else T.listen(null);
  if (DEMO) {
    const n = el("div"); n.id = "demoNote"; n.textContent = MODE === "credits" ? "Demo: made-up names, rolling 3 times faster than on stream." : MODE === "brb" ? "Demo: cuts to an ad or Lady K's art come faster than on stream. Click once for the radio." : "Demo: made-up lineup and doodles. Click once for the radio."; document.body.appendChild(n);
    if (MODE !== "credits") { const people = ["moonbeam_mo", "TapeHead88", "vhs_val", "GlitterGhoul", "dawn_patrol"], lines = ["good morning!!", "coffee in hand ☕", "what are we drawing today?", "the listings are so cute", "hi from Ohio", "lurking with tea"];
      const go = () => chatLine(pick(people), pick(lines)); go(); setInterval(go, 6000); }
  }
})();
