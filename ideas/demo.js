/* The test page for Doodle Slots (ideas/#demo). The overlay's own demo runs behind it, and every button goes
   through the same code a real redeem or a typed command would. Its sheet is saved apart from the real one. */
window.HLK_IDEAS_DEMO = api => {
  const $ = id => document.getElementById(id), stage = $("stage"), panel = $("panel"), back = $("back");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const f = el("iframe"); f.title = "The overlay's demo"; f.src = "../index.html#demo"; back.appendChild(f); back.hidden = false; panel.hidden = false;
  const fit = () => { const s = Math.min(1, document.documentElement.clientWidth / 1920, Math.max(.3, (innerHeight - 190) / 1080)); stage.style.transform = `scale(${s})`; panel.style.top = Math.round(1080 * s) + "px"; }; addEventListener("resize", fit); fit();
  const people = ["moonbeam_mo", "TapeHead88", "GlitterGhoul", "radarlove", "orbit_olive", "vhs_val", "cosmic_carl", "a_very_long_viewer_name"], LINES = ["hi!", "good morning", "hello hello", "hey, what are we drawing?"];
  const told = t => { $("said").textContent = t; };
  const chat = (n, t, badges) => { api.irc({ cmd: "PRIVMSG", login: n.toLowerCase(), text: t, tags: { "display-name": n, badges: badges || "" } }); };
  const newcomer = () => people.find(n => !api.S().seen.some(p => p.l === n.toLowerCase())), done = n => api.S().seen.some(p => p.l === n.toLowerCase());
  function someone() { const n = newcomer(); if (!n) return told("Everyone pretend has said hi. Start the pretend stream over to go again."); const t = LINES[people.indexOf(n) % LINES.length]; chat(n, t); told(n + ": " + t); show(); }
  let timers = []; const stop = () => { timers.forEach(clearTimeout); timers = []; }, later = (s, fn) => timers.push(setTimeout(fn, s * 1000));
  function over() { stop(); localStorage.removeItem(api.KEY); location.reload(); }
  const row = t => { panel.appendChild(el("h4", "", t)); const d = el("div"); panel.appendChild(d); return d; };
  const btn = (d, t, fn, cls) => { const b = el("button", cls || "", t); b.type = "button"; b.onclick = fn; d.appendChild(b); return b; };
  const type = t => { chat("LadyK", t, "broadcaster/1"); $("said").textContent = "Lady K types " + t; };
  panel.appendChild(el("h1", "", "Doodle Slots"));
  panel.appendChild(el("p", "", "The test page for Doodle Slots, with pretend viewers. Nothing here touches the stream or Twitch. Lady K opens a sheet with !theme, and the first " + api.MOST + " people to say something in chat each get one free spin. The sheet stays until the next !theme."));
  let d = row("Watch a whole stream");
  btn(d, "Play it from the start", () => { sessionStorage.setItem("hlk-play", "1"); over(); }, "go");
  btn(d, "Skip ahead", () => { api.hurry = api.isBusy(); });
  d = row("Or do it yourself");
  btn(d, "Someone new says hi", someone);
  btn(d, "Someone says hi again", () => { const n = people.find(done); if (n) { chat(n, "me again"); told(n + ": me again. One spin each, so nothing happens."); } else told("Nobody has said hi yet."); });
  btn(d, "The chat bot talks", () => { chat("Nightbot", "Welcome in"); told("Nightbot: Welcome in. Bots don't get a spin."); });
  btn(d, "Lady K types !theme", () => type("!theme"));
  const sel = el("select"); sel.setAttribute("aria-label", "Pick a theme"); sel.appendChild(new Option("Lady K picks the theme...", "")); api.lib().themes.forEach(t => sel.appendChild(new Option(t.name, t.name))); sel.onchange = () => { if (sel.value) type("!theme " + sel.value); sel.value = ""; }; d.appendChild(sel);
  btn(d, "Lady K types !spin", () => type("!spin")); btn(d, "Show the whole sheet", () => type("!sheet"));
  btn(d, "Refresh the page like OBS does", () => location.reload()); btn(d, "Start the pretend stream over", over);
  const said = el("div"); said.id = "said"; said.setAttribute("aria-live", "polite"); panel.appendChild(said);
  panel.appendChild(el("h4", "", "Who has said hi, in order")); const who = el("ol"); panel.appendChild(who); const h = el("h4"); panel.appendChild(h); const sheet = el("ol"); panel.appendChild(sheet);
  const show = () => { const S = api.S(), R = S.round; who.replaceChildren(...S.seen.map(p => el("li", "", p.n + (!R ? ", waiting for Lady K to type !theme" : !R.got.includes(p.l) ? ", the spins were gone" : R.waiting.some(w => w.l === p.l) ? ", has a spin coming" : ", had a spin")))); h.textContent = S.theme ? "The sheet: " + S.theme : "The sheet is empty"; sheet.replaceChildren(); S.items.forEach((x, i) => { const li = el("li", x.drawn ? "drawn" : ""); li.append(el("span", "", `${x.a}, ${x.b} (${x.s}${x.by ? ", " + x.by : ""})`)); btn(li, x.drawn ? "Not drawn" : "Drawn", () => type("!drawn " + (i + 1))); btn(li, "Spin again", () => type("!respin " + (i + 1))); sheet.appendChild(li); }); };
  api.onChange = show; show();
  d = row("What Lady K and her mods can type"); [["!theme", "opens a new sheet with a random theme"], ["!theme valentine", "opens a new sheet with that theme"], ["!spin", "fills a spot nobody took (!spin 3 for three)"], ["!respin 3", "replace number 3"], ["!drawn", "cross off the one that's up"], ["!sheet", "show the whole sheet"], ["!sheet off, !sheet on", "hide it all, bring it back"]].forEach(([a, b]) => { const p = el("p"); p.append(el("b", "", a), ": " + b); d.appendChild(p); });
  const L = api.lib(), count = L.themes.reduce((n, t) => n + ["big", "medium", "small"].reduce((m, s) => m + t[s].reduce((k, x) => k + x.b.length, 0), 0), 0);
  d = row("The ideas"); const p = el("p", "", `${count} ideas in ${L.themes.length} themes. `), a = el("a", "", "Read them all"); a.href = "ideas.txt"; p.appendChild(a); d.appendChild(p); L.notes.forEach(n => d.appendChild(el("p", "", n)));
  if (sessionStorage.getItem("hlk-play")) { sessionStorage.removeItem("hlk-play");   // three people are here before !theme, the rest come in while it spins
    later(1, someone); later(3, someone); later(5, someone); later(8, () => type("!theme")); later(30, someone); later(45, () => chat("Nightbot", "Welcome in")); later(60, someone); later(80, someone); later(85, someone); }
};
