/* The test page for Lady K's dudes (dudes/#demo): the overlay's own demo runs behind them, and every button goes through the
   same code a real redeem or chat line would. Its dudes are saved apart from the real ones. */
window.HLK_DUDES_DEMO = api => {
  const $ = id => document.getElementById(id), stage = $("stage"), panel = $("panel"), back = $("back");
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const f = el("iframe"); f.title = "The overlay's demo"; f.src = "../index.html" + (api.GAME ? "?game=1" : "") + "#demo"; back.appendChild(f); back.hidden = false; panel.hidden = false;
  const fit = () => { const s = Math.min(1, document.documentElement.clientWidth / 1920); stage.style.transform = `scale(${s})`; panel.style.top = Math.round(1080 * s) + "px"; };
  addEventListener("resize", fit); fit();
  const people = ["moonbeam_mo", "TapeHead88", "GlitterGhoul", "radarlove", "orbit_olive", "vhs_val", "cosmic_carl", "a_very_long_viewer_name", "Pip", "regular_rita", "sleepy_sam", "last_in_line"];
  let who = people[0];
  const said = el("div"); said.id = "said"; said.setAttribute("aria-live", "polite"); const tell = t => { said.textContent = t; };
  const row = title => { panel.appendChild(el("h4", "", title)); const d = el("div"); panel.appendChild(d); return d; };
  const btn = (d, text, fn) => { const b = el("button", "", text); b.type = "button"; b.onclick = fn; d.appendChild(b); return b; };
  // a made-up Streamer.bot redeem and a made-up Twitch chat line, shaped like the real ones
  const redeem = (name, title) => { const ok = api.redeemed({ user_login: name.toLowerCase(), user_name: name, reward: { id: "demo", title }, id: "demo" + Math.random() }); tell(ok ? `${name} redeemed "${title}"` : `"${title}" isn't one of the dude rewards, so nothing happened`); };
  const type = (name, text, badges = "") => { api.irc({ cmd: "PRIVMSG", prefix: `${name.toLowerCase()}!x@x`, text, tags: { "display-name": name, badges } }); tell(`${name}: ${text}`); };

  panel.appendChild(el("p", "", "The gray block on sticks is only a stand-in for Lady K's drawing. Nothing here touches the stream."));
  const nav = el("p"); [["Drawing layout", "?#demo", !api.GAME], ["Gaming layout", "?game=1#demo", api.GAME]].forEach(([t, h, on], i) => { if (i) nav.append(" \u00b7 "); if (on) nav.append(el("b", "", t)); else { const a = el("a", "", t); a.href = h; nav.append(a); } }); panel.appendChild(nav);
  let d = row("1. Pick a viewer");
  people.slice(0, 5).forEach(p => { const b = btn(d, p, () => { who = p; d0.querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); }); if (p === who) b.className = "on"; }); const d0 = d;
  d = row("2. That viewer redeems a reward, or chats");
  Object.keys(api.REWARDS).forEach(t => btn(d, t, () => redeem(who, t)));
  btn(d, "Says hi in chat (hop)", () => type(who, "hi everyone!"));
  panel.appendChild(said);
  d = row("3. More to try");
  btn(d, "A crowd: 12 viewers at once", () => { const t = Object.keys(api.REWARDS); people.forEach((p, i) => setTimeout(() => { redeem(p, t[0]); if (i % 2) redeem(p, t[1 + (i >> 1) % (t.length - 1)]); }, i * 700)); });
  btn(d, "Reload the page (they keep their gear)", () => location.reload());
  btn(d, "A mod types !dude bye", () => type("mod_mel", "!dude bye @" + who, "moderator/1"));
  btn(d, "Lady K types !dudes off", () => type("LadyK", "!dudes off", "broadcaster/1")); btn(d, "Lady K types !dudes on", () => type("LadyK", "!dudes on", "broadcaster/1"));
  btn(d, "A viewer types !dudes off (ignored)", () => type("vhs_val", "!dudes off"));
  btn(d, "Start over", () => { localStorage.removeItem(api.KEY); location.reload(); });
  const press = t => { try { const b = [...f.contentDocument.querySelectorAll("#demoPanel button")].find(b => b.textContent === t); if (b) b.click(); tell(b ? `Overlay: ${t}` : "The overlay is still loading"); } catch (e) { tell("The overlay behind isn't reachable here"); } };
  d = row("4. With the overlay's own alerts and notes");
  (api.GAME ? [] : [["Add a doodle note", "Doodle request"], ["Take a doodle note off", "Mod types !done"]]).concat([["Hydrate alert", "Hydrate"], ["Magazine page", "Magazine page"], ["Horoscope", "Horoscope"], ["Flying saucer", "UFO"]]).forEach(([t, b]) => btn(d, t, () => press(b)));

  // try drawings straight from the iPad or PC: the files stay in this browser, nothing is uploaded
  d = row("5. Try your own drawings");
  d.appendChild(el("p", "", "Pick all the PNGs together. They're only shown on this page, never uploaded, and a reload clears them. Files numbered by Procreate are read in this order: 1 standing, 2 first step, 3 second step, 4 hop, then 5 top hat, 6 roller skates, 7 balloon, 8 bow tie. Names with those words in them work too."));
  const inp = el("input"); inp.type = "file"; inp.accept = "image/png,image/webp"; inp.multiple = true; inp.setAttribute("aria-label", "Your drawings"); d.appendChild(inp);
  const tried = el("div"); tried.id = "tried"; d.appendChild(tried);
  const ORDER = ["stand", "walk1", "walk2", "hop", "tophat", "skates", "balloon", "bowtie"], SAY = { stand: "standing", walk1: "first step", walk2: "second step", hop: "hop" };
  const slotOf = name => { const q = name.toLowerCase().replace(/\.\w+$/, ""), s = q.replace(/[^a-z0-9]/g, "");
    if (/stand/.test(s)) return "stand"; if (/(walk|step)0*1$/.test(s)) return "walk1"; if (/(walk|step)0*2$/.test(s)) return "walk2"; if (/(^|[^a-z])(hop|jump)([^a-z]|$)/.test(q)) return "hop";
    const g = Object.keys(api.GEAR).find(id => s.includes(id) || s.includes((api.GEAR[id].name || "").toLowerCase().replace(/[^a-z0-9]/g, ""))) || (/hat/.test(s) && "tophat") || (/skate/.test(s) && "skates"); if (g) return g;
    const n = q.match(/(\d+)\D*$/); return n ? ORDER[+n[1] - 1] || null : null; };
  const look = file => new Promise(res => { const url = URL.createObjectURL(file), i = new Image(); i.onerror = () => res(null); i.onload = () => { const c = document.createElement("canvas"); c.width = c.height = 40; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 40, 40); res({ url, w: i.naturalWidth, h: i.naturalHeight, solid: x.getImageData(0, 0, 1, 1).data[3] > 250 }); }; i.src = url; });
  inp.onchange = async () => {
    const got = {}, lines = [], sizes = new Set();
    for (const file of [...inp.files]) { const s = slotOf(file.name) || ORDER.find(o => !got[o]), p = s && await look(file);   // a name that says nothing takes the next empty place
      if (!s) { lines.push(`${file.name}: no place left for this one`); continue; } if (!p) { lines.push(`${file.name}: couldn't be opened`); continue; }
      got[s] = p.url; sizes.add(p.w + " x " + p.h); lines.push(`${file.name}: ${SAY[s] || api.GEAR[s].name}${p.solid ? " (its background isn't see-through: hide the Background layer and export again)" : ""}${p.w !== p.h ? " (not a square canvas)" : ""}`); }
    if (sizes.size > 1) lines.push(`These have different sizes (${[...sizes].join(", ")}), so gear may not line up. Export them all from one canvas.`);
    if (got.stand || got.walk1) await api.loadSet("dude", { stand: got.stand || got.walk1, walk1: got.walk1, walk2: got.walk2, hop: got.hop });
    for (const id of Object.keys(api.GEAR)) if (got[id]) await api.loadSet(id, got[id]);
    api.dressAll(); if (!api.actors.size) redeem(who, Object.keys(api.REWARDS)[0]); tried.textContent = lines.join("\n") || "No pictures picked";
  };
  window.HLK_DUDES_API = api;
};
