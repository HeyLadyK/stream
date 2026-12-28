/* Lady K's voice buttons: a press on her phone goes in here, and the overlay picks it up about a second later.
     GET  /voice?key=<overlay key>   her page with the phone link and its square code
     POST /voice/press { t, id, line }  a button (line "stop" stops). t is the phone's own key
     POST /voice/state { t }            what the overlay is doing, for the phone page. Also says "the page is open"
     GET  /voice/next?key=&after=&on=   the overlay asking for presses
   The phone's key is made from the overlay key and can only press voice buttons: it can't read alerts, open /perks or
   touch Twitch. Changing OVERLAY_KEY in Cloudflare makes a new one and the old phone link stops working. */
import { getSetting } from "./twitch.js";
import { put } from "./tokens.js";
import { page } from "./bot.js";
import { qrSvg } from "./qr.js";

const BUTTONS = "https://heyladyk.github.io/stream/voice/";
const FRESH = 12000;          // a press older than this is dropped, so nothing plays late
const PHONE_OPEN = 90000;     // the phone page counts as open this long after it was last heard from
const enc = new TextEncoder();
const num = v => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 ? n : 0; };

const ready = new WeakMap();
function setup(db) {
  if (!ready.has(db)) ready.set(db, db.prepare("CREATE TABLE IF NOT EXISTS voice (n INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, line TEXT NOT NULL)").run()
    .catch(e => { ready.delete(db); throw e; }));
  return ready.get(db);
}
export async function phoneKey(env) {
  const k = await crypto.subtle.importKey("raw", enc.encode(String(env.OVERLAY_KEY)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode("lady-k voice buttons 1"))).slice(0, 16);
  return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function phoneOpen(env, now = Date.now()) { return now - (Number(await getSetting(env.DB, "voice_phone")) || 0) < PHONE_OPEN; }
async function overlaySays(env) { try { return JSON.parse(await getSetting(env.DB, "voice_overlay")) || {}; } catch (e) { return {}; } }

export async function voice(path, req, url, env, { sameKey, json, open }) {
  if (!env.OVERLAY_KEY || String(env.OVERLAY_KEY).length < 8) return json({ error: "OVERLAY_KEY is not set in Cloudflare" }, 503, open);
  const now = Date.now();

  if (path === "/voice") {
    if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return page("Wrong key", ["Put your overlay key after key= in the address."], 401);
    const link = `${BUTTONS}#w=${url.host}&t=${await phoneKey(env)}`;
    return page("Voice buttons", [
      "Point your phone's camera at this square and open the link. That's your buttons page. Keep it to yourself: anyone with it could press your buttons.",
      `<div style="max-width:300px;background:#fff;padding:12px;border-radius:6px">${qrSvg(link)}</div>`,
      `<p><a href="${link.replace(/&/g, "&amp;")}">Open the buttons on this computer</a>. There, the number keys press the buttons and 0 stops.</p>`,
      "Lost your phone? Change OVERLAY_KEY in Cloudflare and in your OBS addresses, and the old link stops working."]);
  }

  if (path === "/voice/next") {   // the overlay
    if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, open);
    await setup(env.DB);
    const was = await overlaySays(env), after = num(url.searchParams.get("after")), on = num(url.searchParams.get("on"));
    const from = Math.max(after, num(was.got));   // an overlay that was just reloaded doesn't repeat a line
    const r = await env.DB.prepare("SELECT n, line FROM voice WHERE n > ? AND at > ? ORDER BY n LIMIT 10").bind(from, now - FRESH).all();
    const presses = (r.results || []).map(x => ({ n: x.n, line: x.line })), got = presses.length ? presses[presses.length - 1].n : from;
    if (got !== num(was.got) || on !== num(was.on) || !(now - was.at < 10000)) await put(env.DB, "voice_overlay", JSON.stringify({ at: now, on, got }));
    return json({ presses, phone: await phoneOpen(env, now) }, 200, open);
  }

  // the phone
  if (req.method !== "POST") return json({ error: "send a POST" }, 405, { ...open, allow: "POST" });
  const raw = await req.text(); if (raw.length > 400) return json({ error: "too big" }, 413, open);
  let b; try { b = JSON.parse(raw) || {}; } catch (e) { return json({ error: "not JSON" }, 400, open); }
  if (!(await sameKey(b.t, await phoneKey(env)))) return json({ error: "wrong key" }, 401, open);
  const seen = Number(await getSetting(env.DB, "voice_phone")) || 0;
  if (path === "/voice/state") {
    if (b.bye === true) await put(env.DB, "voice_phone", "0"); else if (now - seen > 20000) await put(env.DB, "voice_phone", now);
    const o = await overlaySays(env);
    return json({ overlay: !!(now - o.at < 25000), on: num(o.on), got: num(o.got) }, 200, open);
  }
  if (path === "/voice/press") {
    const line = String(b.line || ""), pid = String(b.id || "");
    if (!/^[a-z0-9-]{1,24}$/.test(line) || !/^[\w-]{6,40}$/.test(pid)) return json({ error: "not a button" }, 400, open);
    if (now - seen > 20000) await put(env.DB, "voice_phone", now);
    await setup(env.DB);
    await env.DB.prepare("INSERT OR IGNORE INTO voice (pid, at, line) VALUES (?, ?, ?)").bind(pid, now, line).run();   // the same press sent twice is kept once
    const row = await env.DB.prepare("SELECT n FROM voice WHERE pid = ?").bind(pid).first();
    await env.DB.prepare("DELETE FROM voice WHERE n <= ?").bind(num(row && row.n) - 50).run();
    return json({ n: num(row && row.n) }, 200, open);
  }
  return json({ error: "not found" }, 404, open);
}
