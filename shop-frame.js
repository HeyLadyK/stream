/* Lady K's NEW! frame: the right-hand art frame shows the products in her shop's NEW! collection, one at a time.
   Settings: shopFrame in config.js. The list comes from the shop-alerts Worker (/shop-new), which reads Fourthwall's
   Storefront API with a token kept only in Cloudflare. It runs only with the overlay's own OBS address (?shop=...&shopkey=...),
   and on the #demo page with made-up copies of a few products. Whenever there is nothing to show (no token yet, the shop
   can't be reached before a first list, an empty collection), the frame keeps her art, exactly as before. */
(function () {
  "use strict";
  const C = window.HLK || {}, SF = C.shopFrame || {};
  const DEMO = location.hash.includes("demo") || window.HLK_DEMO === true, PREVIEW = window.HLK_PREVIEW === true;
  const DESK = /[?&]desk=1\b/.test(location.search) || window.HLK_DESK === true;
  const GAME = !DESK && (/[?&]game=1\b/.test(location.search) || window.HLK_GAME === true);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  if (!SF.on || PREVIEW || DESK || (GAME && SF.inGame === false) || !(C.wallArt || []).filter(Boolean).length) return;
  const spot = document.querySelectorAll("#collage .art")[1]; if (!spot) return;
  const Q = new URLSearchParams(location.search);
  const base = String(Q.get("shop") || "").replace(/\/+$/, ""), key = Q.get("shopkey") || "";
  const demo = DEMO && (!base || base === "demo");
  if (!demo && !/^https:\/\//i.test(base)) return;

  const EVERY = Math.max(10, +SF.seconds || 30) * 1000, REFRESH = Math.max(5, +SF.refreshMinutes || 30) * 60000;
  const pictureOk = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)fourthwall\.com$/i.test(x.hostname); } catch (e) { return false; } };
  const text = (s, max) => { const c = Array.from(String(s == null ? "" : s).replace(/\s+/g, " ").trim()); return c.length > max ? c.slice(0, max - 1).join("") + "\u2026" : c.join(""); };
  const clean = list => (Array.isArray(list) ? list : []).filter(p => p && p.name && pictureOk(p.img))
    .slice(0, 12).map(p => ({ name: text(p.name, 48), price: text(p.price, 16), img: p.img }));

  // the frame: same place, size and tilt as the art frame it stands in for
  const box = el("div", "cut page shopnew" + (spot.offsetWidth < 160 ? " small" : ""));
  box.style.cssText = spot.style.cssText;
  const pics = el("div", "pics"), name = el("div", "nm"), price = el("div", "pr");
  box.append(el("div", "tape"), el("div", "hd", SF.title || "NEW!"), pics, name, price);

  let list = [], turn = 0, up = false, timer = null;
  function draw(fade) {
    const p = list[turn % list.length]; if (!p) return;
    const img = el("img"); img.alt = ""; img.src = p.img; img.style.opacity = fade ? 0 : 1;
    const old = [...pics.querySelectorAll("img")]; pics.appendChild(img);
    const words = () => { name.textContent = p.name; price.textContent = p.price; };
    if (!fade) { old.forEach(o => o.remove()); return words(); }
    img.onload = () => { requestAnimationFrame(() => { img.style.opacity = 1; }); words(); setTimeout(() => old.forEach(o => o.remove()), 3000); };
    img.onerror = () => img.remove();   // a picture that won't load: the last product stays up
  }
  function next() {
    if (!up) return;
    if (document.querySelector("#popups > *")) { timer = setTimeout(next, 5000); return; }   // never mid-alert
    if (list.length > 1) { turn++; draw(true); }
    timer = setTimeout(next, EVERY);
  }
  function use(fresh) {
    fresh = clean(fresh);
    if (!fresh.length) {   // nothing to show: the art comes back
      if (up) { clearTimeout(timer); box.remove(); spot.style.visibility = ""; up = false; }
      list = []; return;
    }
    const same = JSON.stringify(fresh) === JSON.stringify(list); list = fresh;
    if (!up) { spot.parentNode.appendChild(box); spot.style.visibility = "hidden"; up = true; turn = 0; draw(false); timer = setTimeout(next, EVERY); }
    else if (!same) { turn = turn % list.length; }
  }

  const SAMPLE = [   // the #demo page only: made-up copies of a few real NEW! products
    ["Last F*ck Duck Tee", "$26", "f27eb1e2-0d01-4e04-a0ed-0a981f3162a1"], ["Feed Me Mug", "from $18", "dd1986ab-f08c-438c-8ba8-77a2ed7e931d"],
    ["About to Raise Hell Sticker", "from $7", "a7bcb63a-cec6-46fc-80f4-696ff02251b0"], ["Last F*ck Duck Mug", "from $18", "c7201e8e-b94e-44ec-86fa-c1ea150c7755"],
    ["About to Raise Hell Tee", "$26", "37646d63-2aa2-4bca-8f89-223fb7bfbd71"], ["Feed Me Sticker", "from $7", "c8a8cddd-8c5e-40ff-ab4d-ee215f2d75ff"]
  ].map(([n, p, id]) => ({ name: n, price: p, img: "https://cdn.fourthwall.com/customizations/sh_df9dc8ab-b18b-4045-a4a4-bc0744cbf1a2/" + id + ".webp" }));

  async function load() {
    if (demo) return use(SAMPLE);
    try {
      const r = await fetch(`${base}/shop-new?key=${encodeURIComponent(key)}`, { cache: "no-store" });
      if (r.ok) { const j = await r.json(); use(j && j.on ? j.products : []); }
      // a wrong key or an error: keep whatever shows now (art, or the last good list)
    } catch (e) { /* the Worker can't be reached: keep whatever shows now */ }
  }
  load(); setInterval(load, REFRESH);
  window.HLKShopFrame = { use };   // for the #demo buttons
})();
