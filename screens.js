/* HeyLadyK: Starting Soon (starting.html), Be Right Back (brb.html) and the end credits (credits.html).
   One OBS browser source each, 1920 x 1080. Settings are in config.js under "screens" and "credits". */
(function () {
  const C = window.HLK || {}, S = C.screens || {}, CR = C.credits || {}, T = window.HLKT;
  const MODE = document.body.dataset.screen, DEMO = T.DEMO, $ = id => document.getElementById(id);
  const GAME = /[?&]game=1\b/.test(location.search);   // the gaming versions: same addresses with ?game=1
  if (GAME) document.body.classList.add("gamer");
  const playingName = () => DEMO ? "Okami" : T.playing();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const stage = $("stage");
  const fit = () => { stage.style.transform = `scale(${Math.min(innerWidth / 1920, innerHeight / 1080)})`; };
  addEventListener("resize", fit); fit();
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const qs = new URLSearchParams(location.search);
  { const lk = qs.get("look") || C.look || "paper"; if (lk !== "paper") document.body.classList.add("look-dark", "look-" + lk); }   // config.js look
  const clock = t => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const ART = (C.wallArt || []).filter(Boolean);
  let onAir = true;
  addEventListener("obsSourceActiveChanged", e => { onAir = !!(e.detail && e.detail.active); radioLevel(); if (!onAir) stopAd(); });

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
  let radio = null, radioWanted = true;   // the radio stops while a commercial plays
  function radioLevel() {
    if (!radio) return; let vol = 1; try { vol = (JSON.parse(localStorage.getItem("hlk-volumes") || "{}").radio); } catch (e) {} if (!(vol >= 0)) vol = (C.volumes || {}).radio ?? 1;
    const on = onAir && radioWanted, v = on ? Math.round(Math.min(100, (C.lofiGirlVolume || 95) * Math.pow(10, ((C.soundLevel ?? -24) + 14.5) / 20) * vol)) : 0;
    try { radio.contentWindow.postMessage({ hlk: "radio", cmd: "volume", v }, "*"); radio.contentWindow.postMessage({ hlk: "radio", cmd: on ? "play" : "pause" }, "*"); } catch (e) {}
  }
  const station = MODE === "starting" ? "off" : (qs.get("radio") ?? S.radio ?? "lofigirl");   // Starting Soon has the TV's sound instead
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

  /* ================= STARTING SOON: Lady K's words, her TV with sound, her art and chat ================= */
  function startingWords() {
    $("swTitle").textContent = S.startingTitle || "Lady K is streaming soon";
    const g = GAME ? playingName() : "", gl = $("swGame");
    gl.textContent = g ? (S.startingGameLine || "This morning she's playing {game}.").replace("{game}", g) : ""; gl.style.display = g ? "" : "none";
    const body = $("swText"); const want = S.startingText || ""; if (body.dataset.t !== want) { body.dataset.t = want; body.textContent = "";
      want.split(/\n+/).forEach(par => body.appendChild(el("p", "", par))); }
  }
  // the TV: the overlay's Lady K TV stations on their shared clock, so switching scenes lands on the same show
  let actx = null;
  function leveledPair(box, before) {
    const A = el("video"), B = el("video"); A.crossOrigin = "anonymous";
    [A, B].forEach(v => { v.playsInline = true; v.preload = "auto"; v.style.display = "none"; box.insertBefore(v, before || null); });
    let g = null; try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const src = actx.createMediaElementSource(A); g = actx.createGain(); src.connect(g).connect(actx.destination); } catch (e) { g = null; }
    return { A, B, g };
  }
  addEventListener("pointerdown", () => { if (actx && actx.state === "suspended") actx.resume(); document.querySelectorAll("video").forEach(v => { if (!v.paused) v.muted = false; });
    if (DEMO && $("demoNote")) $("demoNote").textContent = "Demo: sound on."; }, true);
  const LEVEL = C.soundLevel ?? -24;   // the same level as the overlay (config.js soundLevel)
  const gainOf = lufs => Math.max(0.2, Math.min(9, Math.pow(10, (LEVEL - (lufs == null ? -14 : lufs)) / 20)));
  const volTV = () => { const v = load("hlk-volumes", {}).tv; return v >= 0 ? v : ((C.volumes || {}).tv ?? 1); };
  function startTV() {
    const TVD = window.LADYK_TV || { stations: [] }, EPOCH = Date.parse(TVD.epoch || "2026-12-24T00:00:00Z");
    const sts = (TVD.stations || []).filter(st => st.episodes && st.episodes.length && !st.risky); if (!sts.length) return;
    sts.forEach(st => { st._total = st.episodes.reduce((t, e) => t + (+e.length || 0), 0) || 1; });
    // the same new order each full pass as the overlay's TV (overlay.js tvOrder), so both show the same thing
    const seeded = str => { let a = 1779033703 ^ str.length; for (let i = 0; i < str.length; i++) { a = Math.imul(a ^ str.charCodeAt(i), 3432918353); a = a << 13 | a >>> 19; }
      return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
    const tvOrder = (st, cycle) => {
      if (st._oc === cycle) return st._ord;
      const rnd = seeded(`tv:${st.id}:${cycle}:${st.episodes.length}`), out = st.episodes.slice();
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      for (let i = 1; i < out.length; i++) if (out[i].series && out[i].series === out[i - 1].series) {
        let j = i + 1; while (j < out.length && out[j].series === out[i - 1].series) j++;
        if (j < out.length) [out[i], out[j]] = [out[j], out[i]];
      }
      let t = 0; st._cum = out.map(e => { const a = t; t += +e.length || 0; return a; }); st._ord = out; st._oc = cycle; return out; };
    const pickId = qs.get("tv") || S.startingStation || load("hlk-tv-station", "") || C.tvStart;
    const st = sts.find(x => x.id === pickId || x.name === pickId) || sts.find(x => x.name === C.tvStart) || sts[0];
    const scr = $("tvScreen"), pl = leveledPair(scr, $("tvCard")), broken = new Set(), noCors = new Set(); let cur = null, curSrc = "";
    const at = () => { const T = (Date.now() - EPOCH) / 1000, cycle = Math.floor(T / st._total), pos = T - cycle * st._total, ord = tvOrder(st, cycle); let i = 0; while (i + 1 < ord.length && st._cum[i + 1] <= pos) i++;
      for (let k = 0; k < ord.length; k++) { const j = (i + k) % ord.length; if (!broken.has(ord[j].src)) return { ep: ord[j], offset: k ? 0 : pos - st._cum[i] }; } return { ep: ord[i], offset: 0 }; };
    const yearOf = e => (String(e.date || "").match(/\d{4}/) || [""])[0];
    function show() {
      if (!onAir) { [pl.A, pl.B].forEach(v => v.pause()); return; }
      const now = at(), e = now.ep, v = noCors.has(e.src) || !pl.g ? pl.B : pl.A;
      $("tvInfo").textContent = [st.name, [e.series, e.title].filter(Boolean).join(": "), yearOf(e)].filter(Boolean).join(" · ");
      const g = gainOf(e.lufs) * volTV(); if (v === pl.A) { pl.g.gain.value = g; v.volume = 1; } else v.volume = Math.min(1, g);
      if (cur && cur !== v) { cur.pause(); cur.removeAttribute("src"); cur.style.display = "none"; curSrc = ""; }
      cur = v; v.style.display = "block";
      const seek = () => { try { v.currentTime = Math.max(0, now.offset); } catch (x) {} v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); };
      if (curSrc === e.src && v.readyState >= 1) return seek();
      curSrc = e.src; v.onloadedmetadata = seek; v.src = e.src;
    }
    [pl.A, pl.B].forEach(v => { v.onended = () => { if (v === cur) show(); };
      v.onerror = () => { if (v !== cur || !curSrc) return; if (v === pl.A) noCors.add(curSrc); else broken.add(curSrc); curSrc = ""; setTimeout(show, 1000); }; });
    setInterval(() => { if (!onAir || !cur) return show(); const now = at(); if (now.ep.src !== curSrc) return show();
      if (!cur.paused && cur.readyState >= 1 && Math.abs(cur.currentTime - now.offset) > 8) { try { cur.currentTime = now.offset; } catch (x) {} } if (cur.paused) show(); }, 5000);
    const c = $("tvCard"); c.replaceChildren(el("b", "", st.name), el("span", "", st.group)); c.classList.add("on"); setTimeout(() => c.classList.remove("on"), 8000);
    show();
  }

  /* ================= BE RIGHT BACK ================= */
  function snowBurst(ms) {
    const cv = $("snow"), x = cv.getContext && cv.getContext("2d"); if (!x) return wait(ms); cv.style.display = "block"; const img = x.createImageData(cv.width, cv.height); let stop = false;
    const frame = () => { if (stop) return; for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } x.putImageData(img, 0, 0); requestAnimationFrame(frame); };
    frame(); return wait(ms).then(() => { stop = true; cv.style.display = "none"; });
  }
  function brbTick() {
    const end = T.settings().brbEnd, left = end ? Math.round((end - Date.now()) / 1000) : 0;
    $("away").textContent = left > 0 ? `BACK IN ${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "";
    const g = GAME ? playingName() : ""; $("backTo").textContent = g ? `Back to ${g} in a moment` : "Lady K will be right back";
  }
  // the commercials: every one once, in a shuffled order that carries on between breaks, before any repeats
  const ADV = (S.commercials || []).filter(a => a && a.src && (S.commercials90s !== false || !a.nineties));
  function nextAd() {
    let r = load("hlk-brb-ads", null);
    if (!r || r.n !== ADV.length || !Array.isArray(r.order) || r.i >= r.order.length) {
      const o = ADV.map((_, i) => i); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      if (r && r.order && o.length > 1 && o[0] === r.order[r.order.length - 1]) o.push(o.shift());
      r = { n: ADV.length, order: o, i: 0 };
    }
    const a = ADV[r.order[r.i]]; r.i++; save("hlk-brb-ads", r); return a;
  }
  let advA = null, advB = null, gainA = null, stopNow = null;
  function players() { if (advA) return; const box = $("break"), p = leveledPair(box, box.querySelector(".cap")); advA = p.A; advB = p.B; gainA = p.g; }
  function stopAd() { if (stopNow) stopNow(false); }
  function playOn(v, a, leveled) {   // resolves "ended", "error" or "stalled"
    return new Promise(res => {
      let done = false, started = false; const fin = r => { if (done) return; done = true; clearTimeout(t1); clearTimeout(t2); v.onended = v.onerror = v.onplaying = null; v.pause(); v.removeAttribute("src"); v.load(); v.style.display = "none"; stopNow = null; res(r); };
      stopNow = () => fin("stopped");
      const g = gainOf(a.lufs) * volTV();
      if (leveled && gainA) { gainA.gain.value = g; v.volume = 1; } else v.volume = Math.min(1, g);
      v.onplaying = () => { started = true; v.style.display = "block"; };
      v.onended = () => fin("ended"); v.onerror = () => fin(started ? "ended" : "error");
      const t1 = setTimeout(() => { if (!started) fin("stalled"); }, 15000), t2 = setTimeout(() => fin("ended"), ((a.secs || 120) + 20) * 1000);
      v.src = a.src; v.muted = false;
      v.play().catch(() => { v.muted = true; v.play().catch(() => {}); if (DEMO && $("demoNote")) $("demoNote").textContent = "Demo: click once for sound."; });
    });
  }
  async function playAd(a) {
    players(); const cap = $("break").querySelector(".cap"); cap.textContent = "";
    cap.appendChild(el("b", "", "A WORD FROM OUR SPONSORS")); cap.appendChild(el("span", "", `${a.title}, ${a.year}`)); cap.appendChild(el("i", "", GAME && playingName() ? `BACK TO ${playingName().toUpperCase()} SOON` : "LADY K WILL BE RIGHT BACK"));
    $("break").querySelector("img").style.display = "none"; $("break").style.display = "block";
    let r = await playOn(gainA ? advA : advB, a, !!gainA);
    if (r === "error" && gainA) r = await playOn(advB, a, false);   // that server refused the leveller: play it plainly
    return r;
  }
  function showArt() {
    const b = $("break"), img = b.querySelector("img"), cap = b.querySelector(".cap"); cap.textContent = "";
    img.src = ART[Math.floor(Math.random() * ART.length)]; img.style.display = "block"; cap.appendChild(el("b", "", "FROM THE LADY K GALLERY")); cap.appendChild(el("i", "", "LADY K WILL BE RIGHT BACK"));
    b.style.display = "block";
  }
  const hideBreak = () => { $("break").style.display = "none"; };
  async function brbLoop() {
    const k = DEMO ? 0.3 : 1; let fails = 0, slot = 0;
    radioWanted = true; radioLevel(); await wait((S.brbCardSeconds ?? 15) * 1000 * k);
    for (;;) {
      if (!onAir) { await wait(2000); continue; }
      if (!ADV.length) {   // no commercials: the card with lofi, and a piece of Lady K's art now and then
        hideBreak(); radioWanted = true; radioLevel(); await wait(40000 * k);
        if (ART.length && onAir) { await snowBurst(500); showArt(); await wait((S.brbArtSeconds || 8) * 1000); hideBreak(); await snowBurst(400); }
        continue;
      }
      if (fails >= 3) {   // nothing loads: the card and lofi for a few minutes, then try again
        hideBreak(); radioWanted = true; radioLevel(); await wait(180000 * k); fails = 0; continue;
      }
      radioWanted = false; radioLevel(); slot++;
      if (ART.length && (S.brbArtEvery || 4) > 0 && slot % (S.brbArtEvery || 4) === 0) { await snowBurst(500); showArt(); await wait((S.brbArtSeconds || 8) * 1000); hideBreak(); }
      else {
        await snowBurst(600); const r = await playAd(nextAd());
        if (r === "stopped") { hideBreak(); continue; }
        if (r !== "ended") { fails++; hideBreak(); continue; }   // a dead file is skipped quietly
        fails = 0; hideBreak();
      }
      await snowBurst(500); await wait((S.brbFlashSeconds || 3) * 1000);   // Please Stand By flashes up between them
    }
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
      doodles: GAME ? [] : [{ u: "orbit_olive", t: "a ghost riding a rocket" }, { u: "TapeHead88", t: "a cat in a puffy spacesuit" }],
      fx: { fart: { total: 7, by: { cosmic_carl: 4, vhs_val: 3 } }, ufo: { total: 3, by: { moonbeam_mo: 2, radarlove: 1 } }, hydrate: { total: 2, by: { tapehead88: 2 } }, rocket: { total: 1, by: { vhs_val: 1 } } },
      games: GAME ? [] : ["Dig Dug (C64)", "Okami (PS2)"], played: GAME ? ["Okami"] : [], hidden: [] };
  }
  function nextShowLine() {
    const s = T.settings().nextShow; if (s === "off") return "";
    if (s) return /^next/i.test(s) ? s : `Next show: ${s}`;
    return CR.nextShow ?? "Next show: Friday at 6 AM, Saturday and Sunday at 7 AM Pacific. Follow so you don't miss it.";
  }
  function buildCredits() {
    const n = DEMO ? demoNight() : (T.night() || {}), reel = $("reel"); reel.textContent = "";
    const hid = new Set((n.hidden || []).map(T.low)), ok = u => u && !hid.has(T.low(u)) && !T.isBot(T.low(u)), nm = l => (n.names || {})[l] || l;
    const played = GAME ? ((n.played && n.played.length) ? n.played : (playingName() ? [playingName()] : [])) : [];
    const top = el("div"); top.appendChild(el("div", "cr-title", "LADY K TV PRESENTS"));
    top.appendChild(el("div", "cr-big", GAME ? (played.length === 1 ? played[0] : played.length ? "This Morning's Games" : "This Morning's Game") : "This Morning's Stream"));
    top.appendChild(el("div", "cr-date", new Date(n.start || Date.now()).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" }).toUpperCase()));
    reel.appendChild(top);
    const sec = (title, parts) => { parts = parts.filter(Boolean); if (!parts.length) return; const s = el("div", "cr-sec"); s.appendChild(el("h3", "", title)); parts.forEach(p => s.appendChild(p)); reel.appendChild(s); };
    const group = (label, items, cls = "cr-name") => { items = items.filter(Boolean); if (!items.length) return null; const g = el("div"); if (label) g.appendChild(el("h5", "", label)); items.forEach(i => g.appendChild(typeof i === "string" ? el("div", cls, i) : i)); return g; };
    const pair = (a, b) => { const d = el("div", "cr-pair"); d.appendChild(el("span", "", a)); d.appendChild(el("span", "", b)); return d; };

    if (GAME && played.length > 1) sec("NOW PLAYING", played.map(g => el("div", "cr-name", g)));
    sec(GAME ? "PLAYED BY" : "DRAWN AND HOSTED BY", [el("div", "cr-name", "Lady K")]);
    const subs = [], seenSub = new Set(); (n.subs || []).forEach(s => { const l = T.low(s.u); if (ok(s.u) && !seenSub.has(l)) { seenSub.add(l); subs.push(s.m > 1 ? `${s.u} (${s.m} months)` : s.u); } });
    const gifts = Object.entries(n.gifts || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]).map(([l, c]) => pair(nm(l), `${c} gift sub${c === 1 ? "" : "s"}`));
    const follows = (n.follows || []).filter(u => ok(u) && !/^someone$/i.test(u)), anon = +n.followsAnon || 0;   // follows whose name couldn't be read are only counted
    const chatters = Object.entries(n.chat || {}).filter(([l, c]) => c > 0 && ok(l)).sort((a, b) => b[1] - a[1]);
    const topN = chatters.slice(0, CR.topChatters || 5).map(([l]) => nm(l)), rest = chatters.length - topN.length;
    const starring = [group("New subscribers", subs), group("Gifted subs", gifts), group("New followers", follows.slice(0, 30)),
      follows.length > 30 || anon ? (follows.length ? el("div", "cr-small", `and ${Math.max(0, follows.length - 30) + anon} more new follower${Math.max(0, follows.length - 30) + anon === 1 ? "" : "s"}`)
        : group("New followers", [`${anon} new follower${anon === 1 ? "" : "s"}`])) : null,
      group("Top chatters", topN), rest > 0 ? el("div", "cr-small", `and ${rest} more in chat`) : null];
    if (!starring.some(Boolean)) starring.push(el("div", "cr-name", "You, for stopping by"));
    sec("STARRING", starring);
    sec("ART DEPARTMENT", [group("Doodles drawn this morning", (n.doodles || []).filter(d => ok(d.u)).map(d => { const g = el("div", "cr-doodle"); g.appendChild(el("div", "cr-name", `"${d.t}"`)); g.appendChild(el("div", "cr-small", `for ${d.u}`)); return g; })),
      group(GAME ? "Wall art" : "Wall art and everything else", ["Lady K"])]);
    const raids = (n.raids || []).filter(r => ok(r.u)).map(r => pair(r.u, r.n ? `raided with ${r.n}` : "raided"));
    const bits = Object.entries(n.bits || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]).map(([l, c]) => pair(nm(l), `${c} bits`));
    const fart = (n.fx || {}).fart, mostBy = f => { const e = Object.entries(f.by || {}).filter(([l]) => ok(l)).sort((a, b) => b[1] - a[1]); return e[0] && e[0][1] > 1 && (!e[1] || e[0][1] > e[1][1]) ? `, most by ${nm(e[0][0])}` : ""; };
    sec("STUNTS", [group("Raids", raids), group("Bits", bits), fart && fart.total ? group("", [pair("Official fart count", `${fart.total}${mostBy(fart)}`)]) : null]);
    const fx = {}; Object.entries(n.fx || {}).forEach(([k, f]) => { if (k === "fart" || !f.total) return; const lab = FXL[k] || k; fx[lab] = fx[lab] || { total: 0, by: {} }; fx[lab].total += f.total; Object.entries(f.by || {}).forEach(([u, c]) => fx[lab].by[u] = (fx[lab].by[u] || 0) + c); });
    sec("SPECIAL EFFECTS", Object.entries(fx).sort((a, b) => b[1].total - a[1].total).map(([lab, f]) => pair(lab, `${f.total}${mostBy(f)}`)));
    sec("ON THE MONITOR", (n.games || []).slice(0, 12).map(g => el("div", "cr-name", g)));
    if (!GAME) sec("MUSIC", [el("div", "cr-name", CR.music || "Lofi Girl"), el("div", "cr-small", CR.musicNote || "youtube.com/@LofiGirl")]);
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
    startingWords(); setInterval(startingWords, 5000); startTV();
    artRotate([$("artA"), $("artB")], S.artSeconds || 20);
    const tip = $("chatStrip"); if (tip) tip.appendChild(el("div", "tip", "MIC OFF · SAY HELLO IN CHAT"));
  }
  if (MODE === "brb") {
    brbTick(); setInterval(brbTick, 1000); brbLoop();
    const tip = $("chatStrip"); if (tip) tip.appendChild(el("div", "tip", "CHAT IS STILL OPEN · LADY K READS IT WHEN SHE'S BACK"));
  }
  if (MODE === "credits") { artRotate([$("artC")], S.creditsArtSeconds || 12); document.fonts && document.fonts.ready ? document.fonts.ready.then(rollCredits) : rollCredits(); }
  if (MODE !== "credits") T.listen(onChat); else T.listen(null);
  if (DEMO) {
    const n = el("div"); n.id = "demoNote"; n.textContent = MODE === "credits" ? "Demo: made-up names, rolling 3 times faster than on stream." : MODE === "brb" ? "Demo: click once for sound. The commercials start sooner than on stream." : GAME ? "Demo: made-up game name. Click once for the TV's sound." : "Demo: click once for the TV's sound."; document.body.appendChild(n);
    if (MODE !== "credits") { const people = ["moonbeam_mo", "TapeHead88", "vhs_val", "GlitterGhoul", "dawn_patrol"], lines = ["good morning!!", "coffee in hand ☕", "what are we drawing today?", "love these old ads", "hi from Ohio", "lurking with tea"];
      const go = () => chatLine(pick(people), pick(lines)); go(); setInterval(go, 6000); }
  }
})();
