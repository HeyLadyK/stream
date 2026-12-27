/* Lady K's chat bot: a Twitch account of its own that this Worker writes from. It does two things:
     - while she's live, posts one message about every 15 minutes, taking turns (bot-messages.js), and only if somebody has chatted since the last one.
       Off until she presses "Turn the bot's messages on" on /perks.
     - answers !perks. Until she presses "Turn the sub perks on" there, only she and her mods get an answer.
   No password or token of the bot's account is kept: Twitch remembers that it allowed this app (user:bot, user:read:chat, user:write:chat).
   Addresses: GET /twitch/connect-bot?key=<overlay key>, opened while signed in to Twitch as the bot. Twitch sends it back to /twitch/done. */

import { PERKS } from "./perks-config.js";
import { BOT } from "./bot-messages.js";
import { getSetting, eventsubSecret } from "./twitch.js";
import { put, helix } from "./tokens.js";
import { liveNow } from "./perks.js";

const SCOPES = ["user:bot", "user:read:chat", "user:write:chat"];
const enc = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
async function stamp(env, t) {
  const k = await crypto.subtle.importKey("raw", enc.encode(env.TWITCH_CLIENT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode("bot state." + t))).slice(0, 32);
}
export const perksOn = async env => (await getSetting(env.DB, "perks_on")) === "yes";
export const botOn = async env => (await getSetting(env.DB, "bot_on")) === "yes";
// the messages as they stand now: her buttons first, then the setting in the file
export async function messages(env) {
  const perks = await perksOn(env), out = [];
  for (const m of BOT.messages) { const set = await getSetting(env.DB, "msg_" + m.id); out.push({ id: m.id, name: m.name, on: set ? set === "yes" : !!m.on, text: perks && m.withPerks ? m.withPerks : m.text }); }
  return out;
}
// whose turn it is: the next one after the last posted that is on
export async function nextMessage(env) {
  const lastId = await getSetting(env.DB, "last_msg"), all = await messages(env), last = all.findIndex(m => m.id === lastId), order = all.slice(last + 1).concat(all.slice(0, last + 1));
  return order.find(m => m.on) || null;
}

/* ---------- saying something ---------- */
export async function say(env, text, replyTo, f = fetch) {
  const [me, bot] = [await getSetting(env.DB, "twitch_channel"), await getSetting(env.DB, "bot_id")];
  if (!me || !bot) return false;
  const r = await helix(env, "app", "POST", "chat/messages", { broadcaster_id: me, sender_id: bot, message: Array.from(String(text)).slice(0, 500).join(""), ...(replyTo ? { reply_parent_message_id: replyTo } : {}) }, f);
  const sent = r.status === 200 && r.data[0] && r.data[0].is_sent === true;
  await put(env.DB, "bot_note", sent ? "last message sent" : "last message not sent: " + (r.data[0] && r.data[0].drop_reason ? r.data[0].drop_reason.code : "Twitch said " + r.status));
  return !!sent;
}

/* ---------- a line of chat (EventSub channel.chat.message) ---------- */
let noted = 0;
export async function onChat(env, ev, f = fetch) {
  const bot = await getSetting(env.DB, "bot_id"), me = await getSetting(env.DB, "twitch_channel");
  if (!bot || String(ev.chatter_user_id) === bot || String(ev.broadcaster_user_id) !== me) return;
  if (ev.source_broadcaster_user_id && String(ev.source_broadcaster_user_id) !== me) return;   // a shared chat: somebody else's viewers
  const now = Date.now();
  if (now - noted > 60000) { noted = now; await put(env.DB, "last_chat", now); }
  if (!/^!perks\b/i.test(String((ev.message && ev.message.text) || "").trim())) return;
  const hers = (ev.badges || []).some(b => ["broadcaster", "moderator", "lead_moderator"].includes(b.set_id));
  if (!hers && !(await perksOn(env))) return;
  if (now - Number(await getSetting(env.DB, "last_answer") || 0) < PERKS.answerSeconds * 1000) return;
  await put(env.DB, "last_answer", now);
  await say(env, PERKS.perksLine, ev.message_id, f);
}

/* ---------- every 5 minutes (Cloudflare's timer) ---------- */
export async function tick(env, f = fetch) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET || !(await getSetting(env.DB, "bot_id"))) return "no bot";
  if ((await getSetting(env.DB, "bot_hears")) !== "yes") await listen(env, f);
  if (!(await botOn(env))) return "messages are off";
  const live = await liveNow(env, f); if (!live) return "not live";
  const now = Date.now(), last = Number(await getSetting(env.DB, "last_post") || 0), chat = Number(await getSetting(env.DB, "last_chat") || 0);
  if (now - live.started < BOT.firstAfterMinutes * 60000) return "just started";
  if (now - last < (BOT.everyMinutes - 1) * 60000) return "too soon";
  if (chat < Math.max(last, live.started)) return "nobody has chatted since";
  const m = await nextMessage(env); if (!m) return "every message is off";
  await put(env.DB, "last_post", now); await put(env.DB, "last_msg", m.id);
  return (await say(env, m.text, null, f)) ? "posted" : "not sent";
}
// ask Twitch to send chat here. Needs both sign-ins (hers allows a bot in, the bot's allows this app)
export async function listen(env, f = fetch) {
  const [me, bot, origin] = [await getSetting(env.DB, "twitch_channel"), await getSetting(env.DB, "bot_id"), await getSetting(env.DB, "origin")];
  if (!me || !bot || !origin) return false;
  const r = await helix(env, "app", "POST", "eventsub/subscriptions", { type: "channel.chat.message", version: "1", condition: { broadcaster_user_id: me, user_id: bot },
    transport: { method: "webhook", callback: origin + "/twitch", secret: await eventsubSecret(env) } }, f);
  const ok = r.status === 202 || r.status === 409;
  await put(env.DB, "bot_hears", ok ? "yes" : "no (Twitch said " + r.status + ")");
  return ok;
}

/* ---------- the bot account's one sign-in ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const page = (title, lines, status = 200) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title}</title>` +
  `<style>body{font:18px/1.5 system-ui,sans-serif;max-width:36em;margin:2em auto;padding:0 1em;background:#efe3c4;color:#2a1a0e}h1{font-size:1.5em}h2{font-size:1.15em;margin:1.6em 0 .3em}button{font:inherit;padding:.5em 1em;border:2px solid #2a1a0e;border-radius:4px;background:#fff8e8;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid #2a8bd1}form{margin:.6em 0}li{margin:.3em 0}</style>` +
  `<h1>${title}</h1>${lines.map(l => /^\s*</.test(l) ? l : `<p>${l}</p>`).join("")}</html>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-frame-options": "DENY" } });

export async function connectBot(url, env, sameKey) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET) return page("Twitch app not set up", ["Add TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET in Cloudflare first."], 503);
  if (!(await sameKey(url.searchParams.get("key"), env.OVERLAY_KEY))) return page("Wrong key", ["Put your overlay key after key= in the address."], 401);
  if (!(await getSetting(env.DB, "twitch_channel"))) return page("Connect your own channel first", ["Open /twitch/connect signed in as yourself, then come back here signed in as the bot."], 409);
  const t = Date.now().toString(36);
  const q = new URLSearchParams({ response_type: "code", client_id: env.TWITCH_CLIENT_ID, redirect_uri: url.origin + "/twitch/done", scope: SCOPES.join(" "), state: `bot.${t}.${await stamp(env, t)}`, force_verify: "true" });
  return new Response(null, { status: 302, headers: { location: "https://id.twitch.tv/oauth2/authorize?" + q, "cache-control": "no-store" } });
}
export const isBotDone = url => /^bot\./.test(url.searchParams.get("state") || "");
export async function botDone(url, env, f = fetch) {
  const [, t, sig] = url.searchParams.get("state").split("."), age = Date.now() - parseInt(t, 36);
  if (!sig || sig !== await stamp(env, t) || !(age >= 0 && age < 15 * 60000)) return page("That link ran out", ["Open the bot's connect address again and allow the app within 15 minutes."], 400);
  const code = url.searchParams.get("code");
  if (!code) return page("Not connected", ["Twitch said: " + esc(url.searchParams.get("error_description") || url.searchParams.get("error") || "no code").slice(0, 120)], 400);
  const r = await f("https://id.twitch.tv/oauth2/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET, code, grant_type: "authorization_code", redirect_uri: url.origin + "/twitch/done" }) });
  if (!r.ok) return page("Not connected", ["Twitch didn't accept the sign-in (" + r.status + "). Try the connect address again."], 502);
  const u = await (await f("https://api.twitch.tv/helix/users", { headers: { authorization: "Bearer " + (await r.json()).access_token, "client-id": env.TWITCH_CLIENT_ID } })).json();
  const bot = (u.data || [])[0]; if (!bot || !bot.id) return page("Not connected", ["Couldn't read the account from Twitch. Try again."], 502);
  if (String(bot.id) === await getSetting(env.DB, "twitch_channel")) return page("That's your own account", ["You're signed in to Twitch as " + esc(bot.login) + ". Sign in as the bot (a private window is easiest), then open the bot's connect address again."], 409);
  await put(env.DB, "bot_id", bot.id); await put(env.DB, "bot_login", bot.login || ""); await put(env.DB, "origin", url.origin); await put(env.DB, "bot_hears", "");
  const ok = await listen(env, f);
  return page(ok ? "The bot is connected" : "Almost connected", [ok ? `${esc(bot.login)} can now read and write in your chat. It stays quiet until you turn its messages on.` : "Twitch hasn't let the bot into your chat yet (" + esc(await getSetting(env.DB, "bot_hears")) + "). Open /twitch/connect once more as yourself; the bot tries again by itself within 5 minutes.", "Try it: type !perks in your own chat.", "You can close this page."]);
}
