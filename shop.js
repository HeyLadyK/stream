/* Lady K shop alerts, the overlay's side: asks the shop-alerts Worker every few seconds for new tips, orders and Twitch Power-ups.
   Turned on only by the address in OBS: ...index.html?shop=<Worker address>&shopkey=<your overlay key>
   Without those, nothing here runs. If the Worker can't be reached, the overlay carries on and this keeps trying quietly. */
(function (root) {
  "use strict";
  const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|gg|tv|co|me|ly|xyz|app|dev|link|info|biz|us|uk|ca|de|ru|shop|store|site|online|live|fm|be|to)\b(?:\/\S*)?/gi;
  function tidy(s, max) {
    let t = String(s == null ? "" : s).normalize("NFC")
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " ")
      .replace(LINK, " ").replace(/\s+/g, " ").trim();
    const chars = Array.from(t);
    if (chars.length > max) t = chars.slice(0, max - 1).join("").replace(/\s+\S*$/, "").trim() + "\u2026";
    return t;
  }
  const pictureOk = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)fourthwall\.com$/i.test(x.hostname); } catch (e) { return false; } };

  // one alert as the cards use it, tidied again here in case anything slipped through
  function card(e, opt) {
    opt = opt || {};
    const name = /@/.test(String(e.name || "")) ? "" : tidy(e.name, 32);
    if (e.type === "powerup")   // a Twitch Power-up: the viewer's words are the request, so they always show (tidied, no links)
      return { type: "powerup", seq: e.seq, name, test: e.test === true, id: tidy(e.id, 80), title: tidy(e.title, 40),
        bits: Math.max(0, Math.floor(Number(e.bits) || 0)), free: e.free === true, message: tidy(e.message, 120) };
    if (e.type === "redeem")   // a channel point reward: the dudes page uses these, the overlay skips them
      return { type: "redeem", seq: e.seq, id: tidy(e.id, 80), title: tidy(e.title, 45), login: tidy(e.login, 32), name, message: tidy(e.message, 200) };
    const out = { type: e.type === "order" ? "order" : "tip", seq: e.seq, name, test: e.test === true,
      message: opt.showMessages === false ? "" : tidy(e.message, opt.maxMessage || 100) };
    if (out.type === "tip") {
      const n = Number(e.amount); out.amount = Number.isFinite(n) && n > 0 ? n : 0;
      out.currency = /^[A-Z]{3}$/.test(String(e.currency || "")) ? e.currency : "USD";
    } else {
      out.product = tidy(e.product, 60); out.qty = Math.max(1, Math.floor(Number(e.qty) || 1));
      out.more = Math.max(0, Math.floor(Number(e.more) || 0)); out.picture = pictureOk(e.picture) ? e.picture : "";
    }
    return out;
  }

  // the asking loop. fetchImpl and timers can be swapped for tests
  function start(o) {
    const base = String(o.base || "").replace(/\/+$/, "");
    const every = Math.max(2000, (o.everySeconds || 5) * 1000);
    const maxAge = (o.maxAgeMinutes || 10) * 60000;
    const f = o.fetchImpl || ((u, i) => root.fetch(u, i));
    const later = o.setTimeoutImpl || ((fn, ms) => setTimeout(fn, ms));
    const state = s => { if (s !== last) { last = s; try { o.onState && o.onState(s); } catch (e) {} } };
    let after = null, fails = 0, stopped = false, last = "";
    async function ask() {
      if (stopped) return;
      let soon = false;
      try {
        const r = await f(`${base}/events?key=${encodeURIComponent(o.key || "")}&after=${after == null ? -1 : after}${o.onPhone ? "&voice=1" : ""}`, { cache: "no-store" });
        if (r.status === 401) { fails++; state("wrong key"); }
        else if (!r.ok) throw new Error("status " + r.status);
        else {
          const j = await r.json(); const latest = Math.max(0, Math.floor(Number(j.latest) || 0));
          if (after == null || latest < after) after = latest;   // first ask, or the Worker started over: begin from now
          else for (const e of (j.events || [])) {
            if (!(e.seq > after)) continue;
            after = e.seq;
            if (Number(j.now) - Number(e.at) > maxAge) continue;   // missed while away for a long time: too late to thank on stream
            try { o.onAlert(card(e, o)); } catch (err) {}
          }
          if (j.phone && o.onPhone) try { o.onPhone(); } catch (err) {}   // her voice buttons page is open (voice/voice.js)
          soon = (j.events || []).length > 0 && after < latest;
          fails = 0; state("connected");
        }
      } catch (e) { fails++; state("can't reach"); }
      const wait = soon ? 300 : fails ? Math.min(60000, every * Math.pow(2, Math.min(fails, 4))) : every;
      if (!stopped) later(ask, wait);
    }
    ask();
    return { stop() { stopped = true; }, get after() { return after; } };
  }

  const api = { start, card, tidy };
  root.HLKShop = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
