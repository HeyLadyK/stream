/* The test page for Lady K's dudes (dudes/#demo): the overlay's own demo runs behind them, and every button goes through the
   same code a real redeem or chat line would. Its dudes are saved apart from the real ones. */
window.HLK_DUDES_DEMO = api => {
  const $ = id => document.getElementById(id), stage = $("stage"), panel = $("panel"), back = $("back");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const f = el("iframe"); f.title = "The overlay's demo"; f.src = "../index.html" + (api.GAME ? "?game=1&dudes=1" : "?dudes=1") + "#demo"; back.appendChild(f); back.hidden = false; panel.hidden = false;
  const fit = () => { const s = Math.min(1, document.documentElement.clientWidth / 1920); stage.style.transform = `scale(${s})`; panel.style.top = Math.round(1080 * s) + "px"; };
  addEventListener("resize", fit); fit();
  const people = ["moonbeam_mo", "TapeHead88", "GlitterGhoul", "radarlove", "orbit_olive", "vhs_val", "cosmic_carl", "a_very_long_viewer_name", "Pip", "regular_rita", "sleepy_sam", "late_larry", "one_more_mo", "last_in_line"];
  let who = people[0];
  const said = el("div"); said.id = "said"; said.setAttribute("aria-live", "polite"); const tell = t => { said.textContent = t; };
  const row = title => { panel.appendChild(el("h4", "", title)); const d = el("div"); panel.appendChild(d); return d; };
  const btn = (d, text, fn) => { const b = el("button", "", text); b.type = "button"; b.onclick = fn; d.appendChild(b); return b; };
  const titleOf = kind => (Object.entries(api.REWARDS).find(([, v]) => v === kind) || [""])[0], CUSTOM = titleOf("customize"), GROW = titleOf("grow");
  // a made-up Streamer.bot redeem and a made-up Twitch chat line, shaped like the real ones
  const redeem = (name, title, text = "") => { api.redeemed({ user_login: name.toLowerCase(), user_name: name, user_input: text, reward: { id: "demo", title }, id: "demo" + Math.random() });
    const r = (api.S().who[name.toLowerCase()] || {}), L = api.looks(r); tell(`${name} redeemed "${title}"${text ? `: ${text}` : ""}. Now: ${api.TYPES.map(t => api.titled(L[t])).join(", ")}${Object.values(r.g || {}).map(g => ", " + g).join("")}${r.big ? `, grown ${r.big}x` : ""}`); };
  const type = (name, text, badges = "") => { api.irc({ cmd: "PRIVMSG", prefix: `${name.toLowerCase()}!x@x`, text, tags: { "display-name": name, badges, id: "demo" + Math.random() } }); tell(`${name}: ${text}`); };

  panel.appendChild(el("p", "", api.ONLY ? "This is what the stream shows: only the parts Lady K has drawn. Nothing here touches the stream." : "These are the Doodle Dudes. The gray shapes are only stand-ins for Lady K's drawings, and they never show on stream. Nothing here touches the stream."));
  const nav = el("p"); [["Drawing layout", "?#demo", !api.GAME && !api.ONLY], ["Gaming layout", "?game=1#demo", api.GAME], ["Only what's drawn, as on stream", "?drawn=1#demo", api.ONLY && !api.GAME]].forEach(([t, h, on], i) => { if (i) nav.append(" \u00b7 "); if (on) nav.append(el("b", "", t)); else { const a = el("a", "", t); a.href = h; nav.append(a); } }); panel.appendChild(nav);
  let d = row("1. Pick a viewer");
  people.slice(0, 5).forEach(p => { const b = btn(d, p, () => { who = p; d0.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }); if (p === who) b.className = "on"; }); const d0 = d;
  d = row("2. They chat, and a plain one walks out free");
  btn(d, "Says hi in chat", () => type(who, "hi everyone!")); let n = 0; const fresh = () => "new_viewer_" + (++n) + Math.floor(Math.random() * 90 + 10);
  btn(d, "A new follower says hi (he says how to dress him)", () => { api.pretend({ follows: true, customize: true }); type(fresh(), "hello, first time here!"); });
  btn(d, "The same with the reward off (no bubble)", () => { api.pretend({ follows: true, customize: false }); type(fresh(), "hello!"); });
  btn(d, "Someone who doesn't follow says hi (no dude)", () => { api.pretend({ follows: false, customize: true }); const v = fresh(); type(v, "hello!"); setTimeout(() => { api.pretend({ follows: true }); tell(v + " doesn't follow, so nobody walks out"); }, 300); });
  d = row("Their chat shows in a small bubble");
  const LINES = ["that cat is so good", "love the colors in this one", "good morning from Ohio! first coffee of the day and a drawing stream", "how long have you been drawing?", "\u2615\u2615\u2615"]; let ln = 0;
  btn(d, "Says something", () => type(who, LINES[ln++ % 5])); btn(d, "Says something long", () => type(who, "I tried drawing one of these last night and it took me three hours, how do you get the lines so smooth without lifting the pen?"));
  btn(d, "Five chat at once", () => people.slice(0, 5).forEach((p, i) => setTimeout(() => type(p, LINES[i]), i * 400)));
  btn(d, "Their last message is deleted", () => { const a = api.actors.get(who.toLowerCase()); if (a && a.words) api.irc({ cmd: "CLEARMSG", tags: { "target-msg-id": a.words.id }, text: "" }); tell(a && a.words === null ? "Gone from the screen too" : who + " has nothing up right now"); });
  btn(d, "They're timed out", () => { api.irc({ cmd: "CLEARCHAT", tags: {}, text: who.toLowerCase() }); tell(who + " timed out: their words are gone"); });
  d = row(`3. They redeem "${CUSTOM}", and the pick menu pops up`);
  btn(d, "Redeem", () => redeem(who, CUSTOM)); btn(d, "Skip ahead: the menu closes", () => { api.change(s => s.menus.forEach(m => { m.until = Math.min(m.until, Date.now()); })); api.menus(); tell("The menu closes. With picks made, he comes in 15 seconds later. With none, numbers typed in the next 3 minutes bring it back up"); });
  d = row("4. They pick by typing in chat");
  const box = el("input"); box.type = "text"; box.id = "typed"; box.maxLength = 200; box.placeholder = "2 5 8"; box.setAttribute("aria-label", "What the viewer types in chat"); d.appendChild(box);
  let badge = ""; const go = () => type(who, box.value || box.placeholder, badge); btn(d, "Type it", go); box.onkeydown = e => { if (e.key === "Enter") go(); };
  ["face 2, hat 1", "banana, aww", "no 8", "surprise", "done", "hi everyone, how are you"].forEach(t => btn(d, t, () => { box.value = t; go(); }));
  btn(d, "Not a sub: 9 (the crown)", () => { badge = ""; box.value = "9"; go(); }); btn(d, "A sub: 9 (the crown)", () => { type(who, "9", "subscriber/0"); });
  btn(d, "Someone else types 1 4", () => type(people[(people.indexOf(who) + 1) % 5], "1 4"));
  panel.appendChild(said);
  const names = t => Object.keys(t === "gear" ? api.GEAR : api.PARTS[t]).filter(n => t === "gear" ? !api.GEAR[n].subs : n === api.titled(n)).join(", ");
  panel.appendChild(el("p", "", [["Bodies", names("body")], ["Faces", names("face")], ["Shoes", api.PICK.includes("legs") ? names("legs") : ""], ["Accessories", names("gear")], ["For subs only", Object.keys(api.GEAR).filter(n => api.GEAR[n].subs).join(", ")]].filter(x => x[1]).map(x => x.join(": ") + ". ").join("") + (api.PICK.includes("legs") ? "The arms are the same on everyone." : "The arms and legs are the same on everyone.")));
  const [own, shape] = Object.entries(api.OWN)[0] || [];
  if (own) { d = row("A sub's own shape, drawn just for them"); const word = api.titled(shape), other = people.find(p => p.toLowerCase() !== own), me = people.find(p => p.toLowerCase() === own) || own;
    btn(d, me + ", a sub, redeems", () => { type(me, "hi!", "subscriber/3"); redeem(me, CUSTOM); }); btn(d, "They type its name and done", () => type(me, word + ", side eye, done", "subscriber/3"));
    btn(d, other + " redeems too (it isn't theirs)", () => { type(other, "hi!", "subscriber/3"); redeem(other, CUSTOM); }); btn(d, other + " types its name (nothing happens)", () => type(other, word, "subscriber/3"));
    btn(d, "Lady K puts it on them: !dude give", () => type("LadyK", `!dude give @${me} ${word}`, "broadcaster/1")); btn(d, "Their sub ended, and they chat", () => type(me, "hello again")); }
  d = row("5. !menu, free for anyone, to look before spending points");
  btn(d, "A viewer types !menu", () => type("vhs_val", "!menu")); btn(d, "Lady K types !menu (no wait between)", () => type("LadyK", "!menu", "broadcaster/1")); btn(d, "Lady K types !dude menu (a try without a redeem)", () => type("LadyK", "!dude menu", "broadcaster/1"));
  d = row("6. They redeem " + GROW); btn(d, GROW, () => redeem(who, GROW));
  d = row("7. They redeem FART");
  // (the overlay is opened with ?dudes=1, so it leaves its face picture out here even while the live one still shows it)
  const fart = name => { const had = api.actors.has(name.toLowerCase()); api.redeemed({ user_login: name.toLowerCase(), user_name: name, reward: { id: "demo", title: "FART" }, id: "demo" + Math.random() }); try { const t = f.contentWindow.HLK_TEST; if (t && t.fart) t.fart(name); else press("Fart"); } catch (e) { press("Fart"); }
    let n = 0; const fix = setInterval(() => { try { f.contentDocument.querySelectorAll(".tag").forEach(t => { if (/ did it$/.test(t.textContent)) t.textContent = name + " did it"; }); } catch (e) {} if (++n > 100) clearInterval(fix); }, 50);   // the overlay's own demo button makes up a name
    tell(had ? name + " redeemed FART" : name + " redeemed FART with nobody on screen, so the overlay plays the sound and writes the name"); };
  btn(d, "FART", () => fart(who)); btn(d, "Someone with nobody on screen", () => fart("just_lurking"));
  d = row("8. They go quiet, and nap in the left corner");
  // the ten minutes are skipped here: their last message is made to look older than it is
  const old = names => api.change(s => names.forEach((p, i) => { const r = s.who[p.toLowerCase()]; if (r) r.at = Date.now() - api.NAPMS - 60000 + i * 1000; }));
  const all = (names, then) => { names.forEach(p => { if (!api.actors.has(p.toLowerCase())) type(p, "hello!"); }); setTimeout(() => { old(names); names.forEach(p => { const a = api.actors.get(p.toLowerCase()); if (a && !a.act && !a.gas && !a.bed) { a.quiet(); if (a.x > 60) a.mode = "rest"; } }); then(); }, 200); };
  btn(d, "Quiet for ten minutes", () => all([who], () => tell(who + " has been quiet, so theirs walks over to the corner")));
  btn(d, "Six asleep already (skips the walk)", () => all(people.slice(0, 6), () => { people.slice(0, 6).forEach(p => { const a = api.actors.get(p.toLowerCase()); if (a && !a.bed && !a.act && api.BED.length < 6) a.nod(true); }); tell("Six quiet viewers, asleep in the corner"); }));
  btn(d, "They chat again (he wakes up)", () => type(who, "I'm back!"));
  if (api.RUNS) { d = row(api.PIXELS ? "A watch streak: one lap behind a pixel patch" : "A watch streak: one lap in his boxers (gray until Lady K has drawn them)");
    const streak = (name, n) => { api.irc({ cmd: "USERNOTICE", prefix: "tmi.twitch.tv", text: "", tags: { "msg-id": "viewermilestone", "msg-param-category": "watch-streak", "msg-param-value": String(n), "msg-param-id": "demo" + Math.random(), login: name.toLowerCase(), "display-name": name } }); tell(`${name} shares a watch streak: ${n} streams in a row`); };
    btn(d, "They share a streak of 5", () => streak(who, 5)); btn(d, "Three share at once (they take turns)", () => people.slice(1, 4).forEach((p, i) => streak(p, [3, 10, 25][i])));
    btn(d, "Someone who isn't on screen yet", () => streak(fresh(), 7));
    ["off", "on"].forEach(x => btn(d, "Lady K types !streaker " + x, () => type("LadyK", "!streaker " + x, "broadcaster/1"))); }
  d = row("9. They walk all over: up on the edges of things, never over the drawing or the chat");
  // the waits are skipped here: they set off for that place now
  const up = (n, place) => { api.S(); let c = 0; for (const a of api.actors.values()) { if (c >= n) break; if (a.act || a.gas || a.bed || a.leap || a.up() || a.x < 62) continue; const can = Object.keys(api.SPOTS).filter(x => api.SPOTS[x].like && api.path(a, "floor", x)); if (!can.length) continue; a.quiet(); a.hello = null; a.goal = place && can.includes(place) ? place : can[c % can.length]; a.x = Math.max(a.x, 1100); api.leapNow(); a.go(); c++; } return c; };
  if (api.ROAM) { btn(d, "One goes up (the walk to the edge is skipped)", () => { if (!api.actors.size) type(who, "hello!"); setTimeout(() => tell(up(1, "lip") ? "On his way up" : "Nobody at the bottom is free to go"), 300); });
    btn(d, "Four go up, one after the other", () => { people.slice(0, 5).forEach(p => { if (!api.actors.has(p.toLowerCase())) type(p, "hello!"); }); setTimeout(() => { up(4); tell("They leap one at a time, and stroll up there"); }, 9000); tell("They come in first"); });
    btn(d, "Everyone up there comes down", () => { api.leapNow(); api.actors.forEach(a => { if (a.up()) { a.goal = "floor"; if (!a.leap) { a.t = 0; } } }); tell("They come down one at a time"); }); }
  d = row("10. More to try");
  btn(d, "A crowd: 14 viewers chat", () => people.forEach((p, i) => setTimeout(() => { type(p, "hello!"); if (i % 4) redeem(p, CUSTOM, "surprise" + (i % 3 && Object.keys(api.GEAR).length ? ", " + Object.keys(api.GEAR)[i % Object.keys(api.GEAR).length] : "")); if (i % 5 === 1) redeem(p, GROW); }, i * 500)));
  btn(d, "Two redeem at once, and pick", () => { redeem("TapeHead88", CUSTOM); redeem("GlitterGhoul", CUSTOM); setTimeout(() => type("TapeHead88", api.ONLY ? "1 3" : "2 6"), 3000); setTimeout(() => type("GlitterGhoul", api.ONLY ? "4" : "3 5 7"), 5000); });
  btn(d, "Four come in at once (they take turns)", () => [["TapeHead88", "banana, aww"], ["GlitterGhoul", "top hat"], ["radarlove", "sun, side eye, bow tie"], ["orbit_olive", "surprise"]].forEach(([p, t]) => redeem(p, CUSTOM, t)));
  btn(d, "Reload the page (they stay as they are)", () => location.reload());
  btn(d, "A mod types !dude bye", () => type("mod_mel", "!dude bye @" + who, "moderator/1"));
  btn(d, "Lady K types !dudes off", () => type("LadyK", "!dudes off", "broadcaster/1")); btn(d, "Lady K types !dudes on", () => type("LadyK", "!dudes on", "broadcaster/1"));
  btn(d, "Lady K types !dude", () => type("LadyK", "!dude", "broadcaster/1")); btn(d, "A viewer types !dudes off (ignored)", () => type("vhs_val", "!dudes off"));
  btn(d, "The cream edge: on or off", () => { api.EDGE.on = !api.EDGE.on; api.dressAll(); tell("The cream edge is " + (api.EDGE.on ? "on" : "off")); });
  btn(d, "How smooth is it? (counts for ten seconds)", () => { let n = 0, slow = 0, last = 0, t0 = 0; tell("Counting\u2026"); const f = t => { if (!t0) t0 = t; else { n++; if (t - last > 34) slow++; } last = t; if (t - t0 < 10000) requestAnimationFrame(f); else tell(`${(n * 1000 / (t - t0)).toFixed(1)} pictures a second with ${api.actors.size} of them, ${slow} late, the cream edge ${api.EDGE.on ? "on" : "off"}`); }; requestAnimationFrame(f); });
  btn(d, "Start over", () => { localStorage.removeItem(api.KEY); location.reload(); });
  const press = t => { try { const b = [...f.contentDocument.querySelectorAll("#demoPanel button")].find(b => b.textContent === t); if (b) b.click(); tell(b ? `Overlay: ${t}` : "The overlay is still loading"); } catch (e) { tell("The overlay behind isn't reachable here"); } };
  d = row("11. With the overlay's own alerts and notes");
  (api.GAME ? [] : [["Add a doodle note", "Doodle request"], ["Take a doodle note off", "Mod types !done"]]).concat([["Hydrate alert", "Hydrate"], ["Magazine page", "Magazine page"], ["Horoscope", "Horoscope"], ["Shop tip", "Shop tip"], ["Commercial", "Commercial"], ["Flying saucer", "UFO"]]).forEach(([t, b]) => btn(d, t, () => press(b)));

  // try drawings straight from the iPad or PC: the files stay in this browser, nothing is uploaded
  const ORDER = [...api.TYPES.flatMap(t => Object.keys(api.PARTS[t]).filter(n => n === api.titled(n)).map(n => [t, n])), ...Object.keys(api.GEAR).map(n => ["gear", n]), ["extra", "sleeping face"], ["extra", "floating Z"], ["extra", "cloud"]];
  d = row("12. Try your own drawings");
  d.appendChild(el("p", "", "Pick the PNGs together. They're only shown on this page, never uploaded, and a reload clears them. A file with a part's name in it (banana, aww) goes to that part. Files numbered by Procreate are read in this order: " + ORDER.map(([, n], i) => `${i + 1} ${n}`).join(", ") + "."));
  const inp = el("input"); inp.type = "file"; inp.accept = "image/png,image/webp"; inp.multiple = true; inp.setAttribute("aria-label", "Your drawings"); d.appendChild(inp);
  const tried = el("div"); tried.id = "tried"; d.appendChild(tried);
  const squash = s => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const slotOf = name => { const q = name.toLowerCase().replace(/\.\w+$/, ""), s = squash(q);
    const hit = ORDER.filter(([t, n]) => s.includes(squash(n)) || (t === "legs" && n === api.PLAIN.legs && /^leg/.test(s))).sort((a, b) => b[1].length - a[1].length)[0]; if (hit) return hit;
    const n = q.match(/(\d+)\D*$/); return n && n[1].length < 4 ? ORDER[+n[1] - 1] || null : null; };
  const look = file => new Promise(res => { const url = URL.createObjectURL(file), i = new Image(); i.onerror = () => res(null); i.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 40; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 40, 40); res({ url, w: i.naturalWidth, h: i.naturalHeight, solid: x.getImageData(0, 0, 1, 1).data[3] > 250 }); }; i.src = url; });
  inp.onchange = async () => {
    const got = new Map(), lines = [], sizes = new Set();
    for (const file of [...inp.files]) { const s = slotOf(file.name) || ORDER.find(o => !got.has(o)), p = s && await look(file);   // a name that says nothing takes the next empty place
      if (!s) { lines.push(`${file.name}: no place left for this one`); continue; } if (!p) { lines.push(`${file.name}: couldn't be opened`); continue; }
      got.set(s, p.url); sizes.add(p.w + " x " + p.h); lines.push(`${file.name}: ${/gear|extra/.test(s[0]) ? "" : s[0] + ", "}${s[1]}${p.solid ? " (its background isn't see-through: hide the Background layer and export again)" : ""}${p.w !== p.h ? " (not a square canvas)" : ""}`); }
    if (sizes.size > 1) lines.push(`These have different sizes (${[...sizes].join(", ")}), so parts may not line up. Export them all from one canvas.`);
    for (const [[t, n], url] of got) await api.loadPart(t, n, url);
    api.dressAll(); if (!api.actors.size) type(who, "hi everyone!"); tried.textContent = lines.join("\n") || "No pictures picked";
  };
  window.HLK_DUDES_API = api;
};
