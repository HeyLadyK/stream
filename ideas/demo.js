/* The test page for Doodle Slots (ideas/#demo). The overlay's own demo runs behind it, and every button goes
   through the same code a real redeem or a typed command would. Its sheet is saved apart from the real one. */
window.HLK_IDEAS_DEMO = api => {
  const $ = id => document.getElementById(id), stage = $("stage"), panel = $("panel"), back = $("back");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const f = el("iframe"); f.title = "The overlay's demo"; f.src = "../index.html#demo"; back.appendChild(f); back.hidden = false; panel.hidden = false;
  const fit = () => { const s = Math.min(1, document.documentElement.clientWidth / 1920, Math.max(.3, (innerHeight - 190) / 1080)); stage.style.transform = `scale(${s})`; panel.style.top = Math.round(1080 * s) + "px"; }; addEventListener("resize", fit); fit();
  const people = ["moonbeam_mo", "TapeHead88", "GlitterGhoul", "radarlove", "orbit_olive", "vhs_val", "cosmic_carl", "a_very_long_viewer_name"]; let who = 0;
  const row = t => { panel.appendChild(el("h4", "", t)); const d = el("div"); panel.appendChild(d); return d; };
  const btn = (d, t, fn, cls) => { const b = el("button", cls || "", t); b.type = "button"; b.onclick = fn; d.appendChild(b); return b; };
  const type = t => { api.irc({ cmd: "PRIVMSG", text: t, tags: { badges: "broadcaster/1" } }); $("said").textContent = "Lady K types " + t; };
  panel.appendChild(el("h1", "", "Doodle Slots"));
  panel.appendChild(el("p", "", "The test page for Doodle Slots. Nothing here touches the stream or Twitch. The sheet stays until a new theme is spun."));
  let d = row("Spin");
  btn(d, "A viewer redeems a spin", () => { const n = people[who++ % people.length]; api.redeemed({ id: "demo" + Math.random(), title: window.HLK_IDEAS.reward, name: n }); $("said").textContent = n + ' redeemed "' + window.HLK_IDEAS.reward + '"'; }, "go");
  btn(d, "New sheet, random theme", () => type("!theme"));
  const sel = el("select"); sel.setAttribute("aria-label", "Pick a theme"); sel.appendChild(new Option("New sheet, pick the theme...", "")); api.lib().themes.forEach(t => sel.appendChild(new Option(t.name, t.name))); sel.onchange = () => { if (sel.value) type("!theme " + sel.value); sel.value = ""; }; d.appendChild(sel);
  btn(d, "Show the whole sheet", () => type("!sheet")); btn(d, "Put the machine away now", () => { api.hurry = api.isBusy(); });
  const said = el("div"); said.id = "said"; said.setAttribute("aria-live", "polite"); panel.appendChild(said);
  const h = el("h4"); panel.appendChild(h); const sheet = el("ol"); panel.appendChild(sheet);
  const show = () => { const S = api.S(); h.textContent = S.theme ? "The sheet: " + S.theme : "The sheet is empty"; sheet.replaceChildren(); S.items.forEach((x, i) => { const li = el("li", x.drawn ? "drawn" : ""); li.append(el("span", "", `${x.a}, ${x.b} (${x.s})`)); btn(li, x.drawn ? "Not drawn" : "Drawn", () => type("!drawn " + (i + 1))); btn(li, "Spin again", () => type("!respin " + (i + 1))); sheet.appendChild(li); }); };
  api.onChange = show; show();
  d = row("What Lady K and her mods can type"); [["!theme", "new sheet with a random theme"], ["!theme valentine", "new sheet with that theme"], ["!spin", "add a drawing"], ["!respin 3", "replace number 3"], ["!drawn", "cross off the one that's up"], ["!sheet", "show the whole sheet"], ["!sheet off, !sheet on", "hide it all, bring it back"]].forEach(([a, b]) => { const p = el("p"); p.append(el("b", "", a), ": " + b); d.appendChild(p); });
  const L = api.lib(), count = L.themes.reduce((n, t) => n + ["big", "medium", "small"].reduce((m, s) => m + t[s].reduce((k, x) => k + x.b.length, 0), 0), 0);
  d = row("The ideas"); const p = el("p", "", `${count} ideas in ${L.themes.length} themes. `), a = el("a", "", "Read them all"); a.href = "ideas.txt"; p.appendChild(a); d.appendChild(p); L.notes.forEach(n => d.appendChild(el("p", "", n)));
};
