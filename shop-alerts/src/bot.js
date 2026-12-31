/* Lady K's chat bot. It writes from her own Twitch account, and every message starts with [Bot] so viewers know she didn't type it.
   It does two things:
     - while she's live, posts one message about every 15 minutes, taking turns (bot-messages.js). When nobody has chatted since its last one,
       it still posts, but only once an hour (quietMinutes), so a quiet stream hears from it without the chat filling up with bot lines.
       Off until she presses "Turn the bot's messages on" on /perks.
     - answers !perks. Until she presses "Turn the sub perks on" there, only she and her mods get an answer.
   Her one sign-in at /twitch/connect covers it (user:bot, user:read:chat, user:write:chat, channel:bot); there is no second account.
   Her own [Bot] lines don't count as somebody chatting and never set off a command. */

import { PERKS } from "./perks-config.js";
import { BOT } from "./bot-messages.js";
import { getSetting, eventsubSecret } from "./twitch.js";
import { put, helix } from "./tokens.js";
import { liveNow } from "./perks.js";
import { noteMod } from "./dudes.js";

export const TAG = "[Bot]";   // the start of every message it writes
export const isBotLine = text => String(text || "").trim().toLowerCase().startsWith(TAG.toLowerCase());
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
  const me = await getSetting(env.DB, "twitch_channel");
  if (!me) return false;
  const r = await helix(env, "app", "POST", "chat/messages", { broadcaster_id: me, sender_id: me, message: Array.from(TAG + " " + String(text)).slice(0, 500).join(""), ...(replyTo ? { reply_parent_message_id: replyTo } : {}) }, f);
  const sent = r.status === 200 && r.data[0] && r.data[0].is_sent === true;
  await put(env.DB, "bot_note", sent ? "last message sent" : "last message not sent: " + (r.data[0] && r.data[0].drop_reason ? r.data[0].drop_reason.code : "Twitch said " + r.status));
  return !!sent;
}

/* ---------- a line of chat (EventSub channel.chat.message) ---------- */
let noted = 0;
export async function onChat(env, ev, f = fetch) {
  const me = await getSetting(env.DB, "twitch_channel"), text = String((ev.message && ev.message.text) || "").trim();
  if (!me || String(ev.broadcaster_user_id) !== me) return;
  if (String(ev.chatter_user_id) === me && isBotLine(text)) return;   // the bot's own line: not somebody chatting, never a command
  if (ev.source_broadcaster_user_id && String(ev.source_broadcaster_user_id) !== me) return;   // a shared chat: somebody else's viewers
  await noteMod(env, ev);
  const now = Date.now();
  if (now - noted > 60000) { noted = now; await put(env.DB, "last_chat", now); }
  if (!/^!perks\b/i.test(text)) return;
  const hers = (ev.badges || []).some(b => ["broadcaster", "moderator", "lead_moderator"].includes(b.set_id));
  if (!hers && !(await perksOn(env))) return;
  if (now - Number(await getSetting(env.DB, "last_answer") || 0) < PERKS.answerSeconds * 1000) return;
  await put(env.DB, "last_answer", now);
  await say(env, PERKS.perksLine, ev.message_id, f);
}

/* ---------- every 5 minutes (Cloudflare's timer) ---------- */
// Each look is saved (bot_tick) with its time, and /perks shows it in plain words, so "why didn't it post?" can be read there.
export async function tick(env, f = fetch) {
  let why; try { why = await look(env, f); } catch (e) { why = "error"; }
  if (env.DB) { try { await put(env.DB, "bot_tick", JSON.stringify({ at: Date.now(), why })); } catch (e) {} }
  return why;
}
async function look(env, f) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_CLIENT_SECRET || !(await getSetting(env.DB, "twitch_channel"))) return "not connected";
  if ((await getSetting(env.DB, "bot_hears")) !== "yes") await listen(env, f);
  if (!(await botOn(env))) return "messages are off";
  const live = await liveNow(env, f); if (live === undefined) return "no answer from Twitch"; if (!live) return "not live";
  const now = Date.now(), last = Number(await getSetting(env.DB, "last_post") || 0), chat = Number(await getSetting(env.DB, "last_chat") || 0);
  if (now - live.started < BOT.firstAfterMinutes * 60000) return "just started";
  if (now - last < (BOT.everyMinutes - 1) * 60000) return "too soon";
  const quiet = chat < Math.max(last, live.started);   // nobody has chatted since its last message (or since going live)
  if (quiet && now - last < (BOT.quietMinutes - 1) * 60000) return "quiet chat";
  const m = await nextMessage(env); if (!m) return "every message is off";
  await put(env.DB, "last_post", now); await put(env.DB, "last_msg", m.id);
  return (await say(env, m.text, null, f)) ? (quiet ? "posted into a quiet chat" : "posted") : "not sent";
}
// what the last look found, in plain words for /perks
const WHY = {
  "not connected": "your channel isn't connected, so it can't post.",
  "messages are off": "the bot's messages are off (the button at the bottom of this page).",
  "no answer from Twitch": "Twitch didn't answer whether you're live, so it waited. It tries again in 5 minutes.",
  "not live": "you weren't live, so it waited.",
  "just started": `you had just gone live. It waits ${BOT.firstAfterMinutes} minutes before the first message.`,
  "too soon": `its last message was under ${BOT.everyMinutes} minutes ago.`,
  "quiet chat": `nobody had chatted since its last message, so it waits ${BOT.quietMinutes} minutes before the next one.`,
  "every message is off": "every message is switched off, so it had nothing to say.",
  "posted": "it posted a message.",
  "posted into a quiet chat": "it posted a message (nobody had chatted since the one before).",
  "not sent": "it tried to post, but Twitch didn't send it. The reason is just above.",
  "error": "something went wrong while it looked. It tries again in 5 minutes."
};
export async function lastLook(env) {
  let t = null; try { t = JSON.parse(await getSetting(env.DB, "bot_tick")); } catch (e) {}
  if (!t || !t.at) return "It hasn't looked yet. Cloudflare's timer runs every 5 minutes.";
  const when = new Date(t.at).toLocaleString("en-US", { timeZone: "America/Los_Angeles", weekday: "short", hour: "numeric", minute: "2-digit" });
  const post = Number(await getSetting(env.DB, "last_post") || 0), posted = post ? new Date(post).toLocaleString("en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  return `Last look (${when} Pacific): ${WHY[t.why] || t.why}${posted ? ` Its last message went out ${posted} Pacific.` : " It hasn't posted a message yet."}`;
}
// ask Twitch to send chat here again (connecting asks the first time; this is the fallback)
export async function listen(env, f = fetch) {
  const [me, origin] = [await getSetting(env.DB, "twitch_channel"), await getSetting(env.DB, "origin")];
  if (!me || !origin) return false;
  const r = await helix(env, "app", "POST", "eventsub/subscriptions", { type: "channel.chat.message", version: "1", condition: { broadcaster_user_id: me, user_id: me },
    transport: { method: "webhook", callback: origin + "/twitch", secret: await eventsubSecret(env) } }, f);
  const ok = r.status === 202 || r.status === 409;
  await put(env.DB, "bot_hears", ok ? "yes" : "no (Twitch said " + r.status + ")");
  return ok;
}

/* ---------- pages ---------- */
export const page = (title, lines, status = 200) => new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title}</title>` +
  `<style>body{font:18px/1.5 system-ui,sans-serif;max-width:36em;margin:2em auto;padding:0 1em;background:#efe3c4;color:#2a1a0e}h1{font-size:1.5em}h2{font-size:1.15em;margin:1.6em 0 .3em}button{font:inherit;padding:.5em 1em;border:2px solid #2a1a0e;border-radius:4px;background:#fff8e8;color:inherit;cursor:pointer}button:focus-visible{outline:3px solid #2a8bd1}form{margin:.6em 0}li{margin:.3em 0}</style>` +
  `<h1>${title}</h1>${lines.map(l => /^\s*</.test(l) ? l : `<p>${l}</p>`).join("")}</html>`,
  { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", "x-frame-options": "DENY" } });
