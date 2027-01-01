/* Lady K shop alerts: a small Cloudflare Worker.
   Fourthwall sends a signed message here when someone tips or buys. This checks the signature, drops repeats,
   keeps only what the on-stream card shows (the name they chose, their message, the tip amount or what they bought)
   and hands that to the overlay when it asks. Emails, addresses, last names and order totals are never kept.

   Two secrets, set in Cloudflare (never in this file):
     FOURTHWALL_SECRET  the "secret token" from Fourthwall > Settings > For Developers
     OVERLAY_KEY        any long word you make up; the same word goes in the overlay's address in OBS
   Addresses:
     POST /fourthwall          where Fourthwall sends tips and orders
     GET  /events?key=&after=  what the overlay asks for every few seconds
     GET  /                    a plain "running" page that says whether both secrets are set
   Twitch Power-ups (Doodle Request) come in the same way: see twitch.js. */

import { receiveTwitch, connect, done, statusLines } from "./twitch.js";
import { tick } from "./bot.js";
import { perksPage } from "./perks-page.js";
import { menuEnded } from "./perks.js";
import { dudeInfo } from "./dudes.js";
import { allDudes, keepDudes, dudesLine, MAX as DUDES_MAX } from "./dude-backup.js";
import { inkState, inkTick, inkLine } from "./ink.js";
import { shopNew, shopNewLine } from "./shop-new.js";

const MAX_BODY = 256 * 1024;      // a real order message is far smaller
const KEEP = 200;                 // newest alerts kept; older ones are deleted
const KEEP_DAYS = 7;
const PAGE = 10;                  // alerts handed over per ask
const enc = new TextEncoder();

const tableReady = new WeakMap();   // the table is made once per database, the first time it's needed
function setup(db) {
  if (!tableReady.has(db)) tableReady.set(db, db.prepare(
    "CREATE TABLE IF NOT EXISTS alerts (seq INTEGER PRIMARY KEY AUTOINCREMENT, eid TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, body TEXT NOT NULL)"
  ).run().catch(e => { tableReady.delete(db); throw e; }));
  return tableReady.get(db);
}

/* ---------- tidy text from strangers before it can reach the stream ---------- */
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|io|gg|tv|co|me|ly|xyz|app|dev|link|info|biz|us|uk|ca|de|ru|shop|store|site|online|live|fm|be|to)\b(?:\/\S*)?/gi;
export function tidy(s, max) {
  let t = String(s ?? "").normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " ")
    .replace(LINK, " ").replace(/\s+/g, " ").trim();
  const chars = Array.from(t);
  if (chars.length > max) t = chars.slice(0, max - 1).join("").replace(/\s+\S*$/, "").trim() + "…";
  return t;
}
export function tidyName(s) {
  const t = tidy(s, 32);
  return /@/.test(String(s ?? "")) ? "" : t;   // someone who typed an email as their name shows as anonymous
}
const money = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const cur = c => (/^[A-Z]{3}$/.test(String(c || "")) ? String(c) : "USD");
const pictureOk = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)fourthwall\.com$/i.test(x.hostname); } catch (e) { return false; } };

/* ---------- keep only what a card shows ---------- */
export function forCard(ev) {
  const d = (ev && ev.data) || {};
  const base = { name: tidyName(d.username), message: tidy(d.message, 200), test: ev.testMode === true };
  if (ev.type === "DONATION") {
    const t = (d.amounts && d.amounts.total) || {};
    return { type: "tip", ...base, amount: money(t.value), currency: cur(t.currency) };
  }
  if (ev.type === "ORDER_PLACED") {
    const list = Array.isArray(d.offers) ? d.offers : Array.isArray(d.items) ? d.items : [];
    const items = list.map(o => {
      const v = o.variant || {};
      const pic = (o.primaryImage && o.primaryImage.url) || (o.image && o.image.url) || o.imageUrl || (typeof o.image === "string" ? o.image : "") || v.image || "";
      return { name: tidy(o.name || v.name || "", 60), qty: Math.max(1, Math.floor(Number(v.quantity || o.quantity) || 1)), picture: pictureOk(pic) ? pic : "" };
    }).filter(i => i.name);
    const first = items[0] || { name: "", qty: 1, picture: "" };
    return { type: "order", ...base, product: first.name, qty: first.qty, more: Math.max(0, items.length - 1), picture: first.picture };
  }
  return null;   // memberships, gifts and anything else: not an alert here
}

/* ---------- checks ---------- */
async function signedBy(secret, raw, header) {
  if (!secret || !header) return false;
  let sig;
  try { sig = Uint8Array.from(atob(String(header).trim()), c => c.charCodeAt(0)); } catch (e) { return false; }
  if (sig.length !== 32) return false;
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("HMAC", key, sig, raw);   // compares in constant time
}
async function sameKey(a, b) {
  if (!a || !b) return false;
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest("SHA-256", enc.encode(String(s)))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let diff = 0;
  for (let i = 0; i < p.length; i++) diff |= p[i] ^ q[i];
  return diff === 0;
}

const json = (obj, status = 200, extra = {}) => new Response(JSON.stringify(obj), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra }
});
const OPEN = { "access-control-allow-origin": "*" };

async function receive(req, env) {
  if (req.method !== "POST") return json({ error: "send a POST" }, 405, { allow: "POST" });
  const len = Number(req.headers.get("content-length") || 0);
  if (len > MAX_BODY) return json({ error: "too big" }, 413);
  const raw = await req.arrayBuffer();
  if (raw.byteLength > MAX_BODY) return json({ error: "too big" }, 413);
  if (!(await signedBy(env.FOURTHWALL_SECRET, raw, req.headers.get("x-fourthwall-hmac-sha256")))) return json({ error: "signature does not match" }, 401);
  let ev; try { ev = JSON.parse(new TextDecoder().decode(raw)); } catch (e) { return json({ error: "not JSON" }, 400); }
  const card = forCard(ev);
  if (!card) return json({ ok: true, ignored: String(ev.type || "") });
  const eid = String(ev.id || (ev.data && ev.data.id) || "").slice(0, 120);
  if (!eid) return json({ error: "no event id" }, 400);
  return json({ ok: true, repeat: !(await store(env, eid, card)) });
}

// one alert into the line the overlay reads; the same event id twice is kept once. true if it was new
async function store(env, eid, card) {
  await setup(env.DB);
  const now = Date.now();
  const r = await env.DB.prepare("INSERT OR IGNORE INTO alerts (eid, at, body) VALUES (?, ?, ?)").bind(eid, now, JSON.stringify(card)).run();
  const added = !!(r && r.meta && r.meta.changes);
  if (added) await env.DB.prepare("DELETE FROM alerts WHERE seq <= (SELECT MAX(seq) FROM alerts) - ? OR at < ?").bind(KEEP, now - KEEP_DAYS * 86400000).run();
  return added;
}

async function events(url, env) {
  if (!env.OVERLAY_KEY || String(env.OVERLAY_KEY).length < 8) return json({ error: "OVERLAY_KEY is not set in Cloudflare" }, 503, OPEN);
  if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
  await setup(env.DB);
  const top = await env.DB.prepare("SELECT COALESCE(MAX(seq), 0) AS latest FROM alerts").first();
  const latest = Number(top && top.latest) || 0;
  const after = Math.floor(Number(url.searchParams.get("after")));
  let list = [];
  if (Number.isFinite(after) && after >= 0 && after < latest) {
    const r = await env.DB.prepare("SELECT seq, at, body FROM alerts WHERE seq > ? ORDER BY seq LIMIT ?").bind(after, PAGE).all();
    list = (r.results || []).map(x => ({ seq: x.seq, at: x.at, ...JSON.parse(x.body) }));
  }
  return json({ now: Date.now(), latest, events: list }, 200, OPEN);
}

// the Doodle Dudes page: a pick menu closed. { id: the redeem's id, picked: true or false }
async function menuUsed(req, url, env) {
  if (req.method !== "POST") return json({ error: "send a POST" }, 405, { ...OPEN, allow: "POST" });
  if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
  const raw = await req.text(); if (raw.length > 400) return json({ error: "too big" }, 413, OPEN);
  let b; try { b = JSON.parse(raw) || {}; } catch (e) { return json({ error: "not JSON" }, 400, OPEN); }
  return json({ ok: true, result: await menuEnded(env, b.id, b.picked === true) }, 200, OPEN);
}

// the Doodle Dudes page's private copy (dude-backup.js)
async function dudesCopy(req, url, env) {
  if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
  if (req.method === "GET") return json(await allDudes(env), 200, OPEN);
  if (req.method !== "POST") return json({ error: "send a GET or a POST" }, 405, { ...OPEN, allow: "GET, POST" });
  const raw = await req.text(); if (raw.length > DUDES_MAX) return json({ error: "too big" }, 413, OPEN);
  let b; try { b = JSON.parse(raw) || {}; } catch (e) { return json({ error: "not JSON" }, 400, OPEN); }
  return json(await keepDudes(env, b.dudes), 200, OPEN);
}

// Settings pasted into Cloudflare can carry a stray space or line break: read the Twitch two without it
function tidyEnv(env) {
  const e = Object.create(env || {});
  for (const k of ["TWITCH_CLIENT_ID", "TWITCH_CLIENT_SECRET"]) e[k] = String((env && env[k]) || "").trim();
  return e;
}

export default {
  async fetch(req, env) {
    env = tidyEnv(env);
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      if (path === "/fourthwall") return await receive(req, env);
      if (path === "/twitch") return await receiveTwitch(req, env, { store, tidy, tidyName, json, maxBody: MAX_BODY });
      if (path === "/twitch/connect") return await connect(url, env, sameKey);
      if (path === "/twitch/done") return await done(url, env);
      if (path === "/perks") return await perksPage(req, url, env, sameKey);
      if (path === "/used") return await menuUsed(req, url, env);
      if (path === "/dudes") return await dudesCopy(req, url, env);
      if (path === "/dude") {
        if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
        return json(await dudeInfo(env, url.searchParams.get("id")), 200, OPEN);
      }
      if (path === "/bottle") {   // the ink bottle: how full it is and the winner (ink.js)
        if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
        return json(await inkState(env), 200, OPEN);
      }
      if (path === "/shop-new") {   // the overlay's NEW! frame (shop-new.js)
        if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return json({ error: "wrong key" }, 401, OPEN);
        return json(await shopNew(env), 200, OPEN);
      }
      if (path === "/events") {
        if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...OPEN, "access-control-allow-methods": "GET" } });
        return await events(url, env);
      }
      if (path === "/") return new Response(
        "Lady K shop alerts: running.\n" +
        "Fourthwall secret token set: " + (env.FOURTHWALL_SECRET ? "yes" : "NO") + "\n" +
        "Overlay key set: " + (env.OVERLAY_KEY && String(env.OVERLAY_KEY).length >= 8 ? "yes" : "NO (8 characters or more)") + "\n" +
        "Database connected: " + (env.DB ? "yes" : "NO") + "\n" + await statusLines(env) + await inkLine(env) + await dudesLine(env) + await shopNewLine(env),
        { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
      return json({ error: "not found" }, 404);
    } catch (e) {
      return json({ error: "something went wrong here" }, 500);
    }
  },
  async scheduled(event, env, ctx) { const e = tidyEnv(env); ctx.waitUntil(tick(e)); ctx.waitUntil(inkTick(e).catch(() => {})); }   // the chat bot's timer (bot.js) and the ink bottle's (ink.js)
};
