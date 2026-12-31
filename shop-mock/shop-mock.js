// SHOP CAROUSEL MOCK-UP (test branch only, never on main until Lady K picks a spot).
// Add ?shopmock=frame, ?shopmock=screen or ?shopmock=tag to the overlay address to see one spot.
// Products here are a fixed sample of the shop's NEW! collection; the real one would come from the shop-alerts Worker.
(function () {
  const spot = new URLSearchParams(location.search).get("shopmock"); if (!spot) return;
  const CDN = "https://cdn.fourthwall.com/customizations/sh_df9dc8ab-b18b-4045-a4a4-bc0744cbf1a2/";
  const P = [
    ["Last F*ck Duck Tee", "$26", "f27eb1e2-0d01-4e04-a0ed-0a981f3162a1"],
    ["Feed Me Mug", "$18", "dd1986ab-f08c-438c-8ba8-77a2ed7e931d"],
    ["About to Raise Hell Sticker", "from $7", "a7bcb63a-cec6-46fc-80f4-696ff02251b0"],
    ["Last F*ck Duck Mug", "$18", "c7201e8e-b94e-44ec-86fa-c1ea150c7755"],
    ["About to Raise Hell Tee", "$26", "37646d63-2aa2-4bca-8f89-223fb7bfbd71"],
    ["Feed Me Sticker", "from $7", "c8a8cddd-8c5e-40ff-ab4d-ee215f2d75ff"]
  ].map(([name, price, id]) => ({ name, price, img: CDN + id + ".webp" }));
  const css = document.createElement("style"); css.textContent = `
    .smk { position:absolute; z-index:3; pointer-events:none; box-sizing:border-box; font-family:Tahoma, Verdana, sans-serif; color:#1d1a17; }
    .smk .hd { font-family:"Fontdiner Swanky", serif; color:#c7251b; }
    .smk img { display:block; object-fit:contain; background:#fff; }
    .smk .nm { font-weight:bold; line-height:1.1; }
    .smk .pr { color:#c7251b; font-weight:bold; }
    .smk-frame { background:#f3ead2; border:3px solid #1d1a17; box-shadow:4px 6px 0 rgba(0,0,0,.28); padding:8px 10px; text-align:center; }
    .smk-frame .hd { font-size:27px; line-height:1; margin:1px 0 5px; }
    .smk-frame img { width:156px; height:156px; margin:0 auto; border:2px solid #1d1a17; }
    .smk-frame .nm { font-size:17px; margin-top:5px; height:38px; display:flex; align-items:center; justify-content:center; }
    .smk-frame .pr { font-size:17px; }
    .smk-frame .dots { margin-top:3px; font-size:10px; letter-spacing:3px; color:#1d1a17; }
    .smk-tape { position:absolute; left:50%; top:-12px; width:80px; height:22px; margin-left:-40px; background:rgba(240,230,190,.75); transform:rotate(-3deg); }
    .smk-screen { background:#c0c0c0; padding:4px; box-shadow:inset -2px -2px 0 #3a3a3a, inset 2px 2px 0 #fff; }
    .smk-screen header { height:28px; background:linear-gradient(90deg,#000080,#1084d0); color:#fff; font:bold 18px Tahoma; display:flex; align-items:center; padding:0 6px; }
    .smk-screen .body { background:#f3ead2; padding:8px 10px; height:calc(100% - 28px); box-sizing:border-box; display:flex; flex-direction:column; justify-content:space-evenly; }
    .smk-screen .hd { font-size:32px; text-align:center; line-height:1; margin:0; }
    .smk-screen .row { display:flex; gap:10px; justify-content:center; }
    .smk-screen .it { width:136px; text-align:center; }
    .smk-screen img { width:136px; height:136px; border:2px solid #1d1a17; }
    .smk-screen .nm { font-size:15px; margin-top:5px; height:34px; overflow:hidden; }
    .smk-screen .pr { font-size:15px; }
    .smk-screen .ft { text-align:center; font:22px VT323, monospace; margin:0; }
    .smk-tag { background:#f3ead2; border:3px solid #1d1a17; border-radius:10px 10px 6px 6px; box-shadow:4px 6px 0 rgba(0,0,0,.28); padding:30px 6px 8px; text-align:center; }
    .smk-tag::before { content:""; position:absolute; left:50%; top:9px; width:12px; height:12px; margin-left:-6px; border-radius:50%; background:#000; border:2px solid #1d1a17; }
    .smk-tag::after { content:""; position:absolute; left:50%; top:-60px; width:2px; height:72px; background:#e8dcc0; }
    .smk-tag .hd { font-size:22px; line-height:1; margin-bottom:5px; }
    .smk-tag img { width:84px; height:84px; margin:0 auto; border:2px solid #1d1a17; }
    .smk-tag .nm { font-size:14px; margin-top:5px; }
    .smk-tag .pr { font-size:15px; margin-top:3px; }
  `; document.head.appendChild(css);
  const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
  const pic = p => { const i = el("img"); i.alt = ""; i.src = p.img; return i; };
  const stage = document.getElementById("stage");
  function place() {
    const R = n => document.querySelector(n) && document.querySelector(n).getBoundingClientRect();
    const sc = stage.getBoundingClientRect().width / 1920 || 1;
    const loc = r => ({ x: r.left / sc, y: r.top / sc, w: r.width / sc, h: r.height / sc });
    if (spot === "frame") {
      const fr = document.querySelectorAll("#collage .art")[1]; if (!fr) return;
      const d = el("div", "smk smk-frame"); d.style.cssText = `left:1620px;top:12px;width:222px;height:274px;transform:rotate(2deg)`;
      const p = P[0]; d.append(el("div", "smk-tape"), el("div", "hd", "NEW!"), pic(p), el("div", "nm", p.name), el("div", "pr", p.price));
      fr.style.visibility = "hidden"; stage.appendChild(d);
    } else if (spot === "screen") {
      const g = loc(R("#glass")); const d = el("div", "smk smk-screen");
      d.style.cssText = `left:${g.x + 6}px;top:${g.y + 6}px;width:${g.w - 12}px;height:${g.h - 12}px`;
      const body = el("div", "body"), row = el("div", "row");
      P.slice(0, 3).forEach(p => { const it = el("div", "it"); it.append(pic(p), el("div", "nm", p.name), el("div", "pr", p.price)); row.appendChild(it); });
      body.append(el("div", "hd", "New in the shop"), row, el("div", "ft", "heyladyk-shop.fourthwall.com"));
      const h = el("header"); h.textContent = "SHOP.EXE"; d.append(h, body); stage.appendChild(d);
    } else if (spot === "tag") {
      const b = loc(R("#bezel")), f = loc(R("#collage .art"));
      const w = 112, x = (b.x + b.w + f.x) / 2 - w / 2;
      const d = el("div", "smk smk-tag"); d.style.cssText = `left:${x}px;top:70px;width:${w}px;transform:rotate(-3deg);transform-origin:50% -60px`;
      const p = P[1]; d.append(el("div", "hd", "NEW!"), pic(p), el("div", "nm", p.name), el("div", "pr", p.price)); stage.appendChild(d);
    }
  }
  if (document.readyState === "complete") setTimeout(place, 800); else addEventListener("load", () => setTimeout(place, 800));
})();
