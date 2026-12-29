/* Lady K's Twitch Power-ups, straight from Twitch (no Streamer.bot).
   Twitch sends a signed message here (EventSub, webhook) each time a viewer uses a custom Power-up such as Doodle
   Request. This checks Twitch's signature, drops repeats, keeps only the viewer's display name, what they typed
   and which Power-up it was, and puts it in the same line the overlay already reads for tips and orders.

   Two more secrets, set in Cloudflare (never in this file), from the free Twitch app Lady K registers:
     TWITCH_CLIENT_ID      the app's Client ID
     TWITCH_CLIENT_SECRET  the app's Client Secret (the secret Twitch signs its messages with is made from it)
   Addresses:
     GET  /twitch/connect?key=<overlay key>  Lady K opens this once: a page says what the app may do, then Twitch asks her to allow it
     GET  /twitch/done                       where Twitch sends her back; this signs up for the Power-up messages
     POST /twitch                            where Twitch sends Power-ups
   Her sign-in is kept, encrypted, by tokens.js (through onConnected in perks.js), for sub tiers and giving points back.
   The same sign-in lets the chat bot (bot.js) read her chat and post from her account, each line starting with [Bot].
   Channel point redeems come the same way, as "redeem" cards: { type: "redeem", id, title, login, name, message }.
   The overlay skips them; the Doodle Dudes page uses them. */

import { perkRedeem, onConnected } from "./perks.js";
import { onChat } from "./bot.js";
import { inkChat, inkNotice, inkPowerUp, subsStopped, NOTICES } from "./ink.js";

const enc = new TextEncoder();
const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, "0")).join("");
const SCOPES = ["bits:read", "channel:manage:redemptions", "channel:read:subscriptions", "channel:bot", "user:bot", "user:read:chat", "user:write:chat", "moderator:read:followers"];
const WHY = {   // what Twitch's permission screen lists, in plain words, for the page before it
  "bits:read": "See when someone uses Bits or the Doodle Request Power-up, so the doodle shows on stream.",
  "channel:manage:redemptions": "See channel point rewards being used, make the reward buttons you press on the perks page, and give a sub's point back.",
  "channel:read:subscriptions": "See who subscribes and at which tier, so sub perks go to the right people.",
  "channel:bot": "Let this app into your chat, so the chat bot can work there.",
  "user:bot": "Let this app's chat bot use your account in chat. It does nothing until you turn it on at /perks.",
  "user:read:chat": "Read your chat, so someone typing !perks gets an answer, and the bot only posts when people are chatting.",
  "user:write:chat": "Post in your chat from your account. Only the bot's messages, each starting with [Bot], and only after you turn them on at /perks.",
  "moderator:read:followers": "Check whether someone in chat follows you, because Doodle Dudes are for followers. It asks about one person at a time and keeps no list."
};
const NAMES = { "channel.custom_power_up_redemption.add": "Doodle Request and other Power-ups", "channel.channel_points_custom_reward_redemption.add": "Channel point rewards", "channel.chat.message": "Chat, for the bot and !perks" };
const SUBSCRIBE = [{ type: "channel.custom_power_up_redemption.add", version: "1" }, { type: "channel.channel_points_custom_reward_redemption.add", version: "1" }, { type: "channel.chat.message", version: "1", reader: true }];
const MAX_AGE = 10 * 60000;   // Twitch's advice: turn away anything older than 10 minutes (a replay)

async function hmac(key, text) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(text)));
}
// the secret Twitch signs with: made from the client secret, so Lady K has one fewer thing to copy
export const eventsubSecret = env => hmac(String(env.TWITCH_CLIENT_SECRET || ""), "lady-k eventsub");
const ready = env => !!(env.TWITCH_CLIENT_ID && env.TWITCH_CLIENT_SECRET && String(env.TWITCH_CLIENT_SECRET).length >= 10);
// which of the two Twitch settings Cloudflare doesn't have, by name only (never a value)
export const twitchMissing = env => [!env.TWITCH_CLIENT_ID && "TWITCH_CLIENT_ID", !(env.TWITCH_CLIENT_SECRET && String(env.TWITCH_CLIENT_SECRET).length >= 10) && "TWITCH_CLIENT_SECRET"].filter(Boolean);
const missingLine = env => "Missing in Cloudflare (Settings > Variables and Secrets, add as a Secret): " + twitchMissing(env).join(" and ") + ".";

async function sameHex(a, b) {   // constant-time comparison
  const [x, y] = await Promise.all([a, b].map(s => crypto.subtle.digest("SHA-256", enc.encode(String(s || "")))));
  const p = new Uint8Array(x), q = new Uint8Array(y); let d = 0;
  for (let i = 0; i < p.length; i++) d |= p[i] ^ q[i];
  return d === 0 && !!a && !!b;
}
const when = s => Date.parse(String(s || "").replace(/(\.\d{3})\d+/, "$1"));   // Twitch sends nanoseconds; Date wants 3 digits

/* ---------- a few settings, kept in the same database ---------- */
const settingsReady = new WeakMap();
function settingsTable(db) {
  if (!settingsReady.has(db)) settingsReady.set(db, db.prepare("CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT NOT NULL)").run()
    .catch(e => { settingsReady.delete(db); throw e; }));
  return settingsReady.get(db);
}
export async function getSetting(db, k) { await settingsTable(db); const r = await db.prepare("SELECT v FROM settings WHERE k = ?").bind(k).first(); return r ? r.v : ""; }
async function setSetting(db, k, v) { await settingsTable(db); await db.prepare("INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, String(v)).run(); }

/* ---------- keep only what the overlay shows ---------- */
export function powerUpCard(ev, tidy, tidyName) {
  const p = ev.custom_power_up || {};
  return { type: "powerup", id: String(ev.id || "").slice(0, 80), title: tidy(p.title, 40), bits: Math.max(0, Math.floor(Number(p.bits) || 0)),
    name: tidyName(ev.user_name || ev.user_login), message: tidy(ev.user_input, 120), test: ev.user_id && ev.user_id === ev.broadcaster_user_id };
}
const REDEEM = "channel.channel_points_custom_reward_redemption.add";
export function redeemCard(ev, tidy, tidyName) {
  const p = ev.reward || {};
  return { type: "redeem", id: String(ev.id || "").slice(0, 80), title: tidy(p.title, 45), login: tidy(ev.user_login, 32), name: tidyName(ev.user_name || ev.user_login), message: tidy(ev.user_input, 200) };
}
const TYPES = { "channel.custom_power_up_redemption.add": powerUpCard, [REDEEM]: redeemCard };

// the ink bottle (ink.js) never gets in the way of the bot, doodles or rewards: a slip there is dropped, and nothing else notices
const ink = async (fn, ...a) => { try { await fn(...a); } catch (e) {} };

/* ---------- POST /twitch: Twitch's messages ---------- */
export async function receiveTwitch(req, env, { store, tidy, tidyName, json, maxBody }) {
  if (req.method !== "POST") return json({ error: "send a POST" }, 405, { allow: "POST" });
  if (!ready(env)) return json({ error: "Twitch app is not set up in Cloudflare" }, 503);
  const raw = await req.arrayBuffer();
  if (raw.byteLength > maxBody) return json({ error: "too big" }, 413);
  const h = n => req.headers.get(n) || "";
  const id = h("twitch-eventsub-message-id"), ts = h("twitch-eventsub-message-timestamp"), kind = h("twitch-eventsub-message-type");
  const body = new TextDecoder().decode(raw);
  const want = "sha256=" + await hmac(await eventsubSecret(env), id + ts + body);
  if (!id || !ts || !(await sameHex(want, h("twitch-eventsub-message-signature")))) return json({ error: "signature does not match" }, 403);
  const t = when(ts);
  if (!Number.isFinite(t) || Math.abs(Date.now() - t) > MAX_AGE) return json({ error: "too old" }, 403);
  let m; try { m = JSON.parse(body); } catch (e) { return json({ error: "not JSON" }, 400); }
  const sub = m.subscription || {};
  if (kind === "webhook_callback_verification") {   // Twitch checking this address is really ours
    await setSetting(env.DB, "twitch_status", "connected");
    const c = String(m.challenge || "");
    return new Response(c, { status: 200, headers: { "content-type": "text/plain", "content-length": String(enc.encode(c).length) } });
  }
  if (kind === "revocation" && sub.type === NOTICES) { await subsStopped(env); return new Response(null, { status: 204 }); }   // the ink bottle asks again by itself
  if (kind === "revocation") { await setSetting(env.DB, "twitch_status", "stopped by Twitch: " + String(sub.status || "unknown").slice(0, 40)); return new Response(null, { status: 204 }); }
  if (kind !== "notification") return new Response(null, { status: 204 });
  if (sub.type === "channel.chat.message") { await onChat(env, m.event || {}); await ink(inkChat, env, m.event || {}, tidyName); return new Response(null, { status: 204 }); }
  if (sub.type === NOTICES) { await ink(inkNotice, env, m.event || {}, tidyName); return new Response(null, { status: 204 }); }
  const make = TYPES[sub.type]; let ev = m.event || {};
  if (!make || !ev.id) return new Response(null, { status: 204 });
  const mine = await getSetting(env.DB, "twitch_channel");
  if (mine && String(ev.broadcaster_user_id) !== mine) return new Response(null, { status: 204 });   // not Lady K's channel
  if (sub.type === REDEEM && !(ev = await perkRedeem(env, ev, { store, tidy, tidyName }))) return new Response(null, { status: 204 });   // a sub perk, dealt with (perks.js)
  await store(env, "tw:" + String(ev.id).slice(0, 100), make(ev, tidy, tidyName));   // same redemption twice: kept once
  if (make === powerUpCard) await ink(inkPowerUp, env, ev, tidyName);
  return new Response(null, { status: 204 });
}

/* ---------- GET /twitch/connect and /twitch/done: Lady K's one-time sign-in ---------- */
const STATE_MINUTES = 15;
async function newState(env) { const t = Date.now().toString(36); return t + "." + (await hmac(env.TWITCH_CLIENT_SECRET, "state." + t)).slice(0, 32); }
async function goodState(env, s) {
  const [t, sig] = String(s || "").split(".");
  if (!t || !sig) return false;
  const age = Date.now() - parseInt(t, 36);
  return age >= 0 && age < STATE_MINUTES * 60000 && sameHex(sig, (await hmac(env.TWITCH_CLIENT_SECRET, "state." + t)).slice(0, 32));
}
const page = (title, lines, status = 200) => new Response(
  `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>` +
  `<body style="font:18px/1.5 system-ui,sans-serif;max-width:34em;margin:3em auto;padding:0 1em;background:#efe3c4;color:#2a1a0e">` +
  `<h1 style="font-size:1.4em">${title}</h1>${lines.map(l => `<p>${l}</p>`).join("")}</body>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" } });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export async function connect(url, env, sameKey) {
  if (!ready(env)) return page("Twitch app not set up", [missingLine(env)], 503);
  if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return page("Wrong key", ["Put your overlay key after key= in the address."], 401);
  const q = new URLSearchParams({ response_type: "code", client_id: env.TWITCH_CLIENT_ID, redirect_uri: url.origin + "/twitch/done",
    scope: SCOPES.join(" "), state: await newState(env), force_verify: "true" });
  const go = "https://id.twitch.tv/oauth2/authorize?" + q;
  return page("Connect your Twitch channel", [
    "Twitch will ask you to allow this app. Here is what each line on its screen is for:",
    ...SCOPES.map(s => "<b>" + esc(s) + "</b>: " + esc(WHY[s])),
    "Your sign-in is kept in this Worker's database, encrypted, so it can check sub tiers and followers and give points back. It is never shown on any page or sent anywhere else.",
    "The chat bot posts from your own account, and every message it writes starts with [Bot] so viewers know you didn't type it. It stays quiet until you turn it on at /perks.",
    "To disconnect later: on Twitch, Settings > Connections, find the app and choose Disconnect. Everything that needs it stops.",
    `<a id="go" href="${esc(go)}" style="font-weight:bold">Continue to Twitch</a> (this link works for 15 minutes)`]);
}

export async function done(url, env, f = fetch) {
  if (!ready(env)) return page("Twitch app not set up", [missingLine(env)], 503);
  if (url.searchParams.get("error")) return page("Not connected", ["Twitch said: " + esc(url.searchParams.get("error_description") || url.searchParams.get("error")).slice(0, 120)], 400);
  if (!(await goodState(env, url.searchParams.get("state")))) return page("That link ran out", ["Open the connect address again and allow the app within 15 minutes."], 400);
  const code = url.searchParams.get("code");
  if (!code) return page("Not connected", ["Twitch didn't send a code. Open the connect address again."], 400);
  const form = o => ({ method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o) });
  const id = env.TWITCH_CLIENT_ID, secret = env.TWITCH_CLIENT_SECRET;
  // 1. her sign-in: learns the channel's number, then onConnected keeps it, encrypted (tokens.js)
  const ut = await f("https://id.twitch.tv/oauth2/token", form({ client_id: id, client_secret: secret, code, grant_type: "authorization_code", redirect_uri: url.origin + "/twitch/done" }));
  if (!ut.ok) return page("Not connected", ["Twitch didn't accept the sign-in (" + ut.status + "). Check the app's OAuth Redirect URL is " + esc(url.origin) + "/twitch/done and try again."], 502);
  const tokens = await ut.json();
  const user = await (await f("https://api.twitch.tv/helix/users", { headers: { authorization: "Bearer " + tokens.access_token, "client-id": id } })).json();
  const me = (user.data || [])[0];
  if (!me || !me.id) return page("Not connected", ["Couldn't read the channel from Twitch. Try again."], 502);
  // 2. the app's own token signs up for the messages (Twitch checks the channel allowed the app in step 1)
  const at = await f("https://id.twitch.tv/oauth2/token", form({ client_id: id, client_secret: secret, grant_type: "client_credentials" }));
  if (!at.ok) return page("Not connected", ["Twitch didn't accept the app's Client ID and Secret (" + at.status + "). Check both in Cloudflare."], 502);
  const app = (await at.json()).access_token;
  await onConnected(env, tokens, me);
  await setSetting(env.DB, "twitch_channel", me.id); await setSetting(env.DB, "twitch_login", me.login || "");
  await setSetting(env.DB, "twitch_status", "waiting for Twitch to check this address");
  const results = [];
  for (const s of SUBSCRIBE) {
    const r = await f("https://api.twitch.tv/helix/eventsub/subscriptions", { method: "POST",
      headers: { authorization: "Bearer " + app, "client-id": id, "content-type": "application/json" },
      body: JSON.stringify({ type: s.type, version: s.version, condition: s.reader ? { broadcaster_user_id: me.id, user_id: me.id } : { broadcaster_user_id: me.id },
        transport: { method: "webhook", callback: url.origin + "/twitch", secret: await eventsubSecret(env) } }) });
    results.push({ name: NAMES[s.type] || s.type, ok: r.status === 202 || r.status === 409, again: r.status === 409, said: r.status });
    if (s.reader) { await setSetting(env.DB, "bot_hears", results.at(-1).ok ? "yes" : "no (Twitch said " + r.status + ")"); await setSetting(env.DB, "origin", url.origin); }
  }   // each is its own request, so Doodle Request works even if Twitch refuses another
  const all = results.every(x => x.ok), any = results.some(x => x.ok);
  if (all && results.every(x => x.again)) await setSetting(env.DB, "twitch_status", "connected");
  return page(all ? "Connected to Twitch" : any ? "Partly connected" : "Not connected yet", [
    ...results.map(x => `${esc(x.name)}: ${x.ok ? "coming to this Worker" : "Twitch said " + x.said + ". Open the connect address again in a minute."}`),
    `Channel: ${esc(me.login || "yours")}.`, "You can close this page."], any ? 200 : 502);
}

export async function statusLines(env) {
  if (!ready(env)) return "Twitch app set: NO, missing " + twitchMissing(env).join(" and ") + " (only needed for Twitch)\n";
  const login = env.DB ? await getSetting(env.DB, "twitch_login") : "";
  const st = env.DB ? await getSetting(env.DB, "twitch_status") : "";
  return "Twitch app set: yes\nTwitch Power-ups: " + (login ? `${st || "unknown"} (${login})` : "not connected yet") + "\n";
}
