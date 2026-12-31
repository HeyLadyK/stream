/* /perks?key=<overlay key>: Lady K's page for the sub perks and the bot. Looking changes nothing; every change is a button. */
import { PERKS } from "./perks-config.js";
import { getSetting, twitchMissing } from "./twitch.js";
import { put, helix } from "./tokens.js";
import { NEEDS, rewardIds, makeRewards, switchRewards, wanted } from "./perks.js";
import { BOT } from "./bot-messages.js";
import { canAsk } from "./dudes.js";
import { page, perksOn, botOn, messages, lastLook } from "./bot.js";

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export async function perksPage(req, url, env, sameKey, f = fetch) {
  let key = url.searchParams.get("key"), act = "", said = [];
  if (req.method === "POST") { const b = new URLSearchParams(await req.text()); key = b.get("key"); act = b.get("do"); }
  if (!(await sameKey(key, env.OVERLAY_KEY))) return page("Wrong key", ["Put your overlay key after key= in the address."], 401);
  if (twitchMissing(env).length) return page("Sub perks", ["Cloudflare is missing " + twitchMissing(env).join(" and ") + ". Add it in the Worker's Settings > Variables and Secrets, as a Secret, then reload this page."], 503);
  const get = k => getSetting(env.DB, k), me = await get("twitch_channel");
  if (act === "make") said = await makeRewards(env, f);
  if (act === "on" || act === "off") { const ok = await switchRewards(env, true, act === "on", f); if (act === "off" || ok) await put(env.DB, "perks_on", act === "on" ? "yes" : "no"); said = [ok ? "Sub perks are " + act + "." : act === "on" ? "Not turned on: make the rewards first." : "The bot is quiet, but Twitch didn't switch both rewards off. Check them in Twitch."]; }
  if (act === "dudes-on" || act === "dudes-off") { const on = act === "dudes-on"; said = [(await switchRewards(env, false, on, f)) ? "Doodle Dude rewards are " + (on ? "on." : "off.") : "Twitch didn't switch them. Make the rewards first."]; }
  if (act === "bot-on" || act === "bot-off") { await put(env.DB, "bot_on", act === "bot-on" ? "yes" : "no"); said = ["The bot's messages are " + act.slice(4) + "."]; }
  const one = /^msg-(on|off)-(\w+)$/.exec(act), its = one && BOT.messages.find(m => m.id === one[2]);
  if (its) { await put(env.DB, "msg_" + its.id, one[1] === "on" ? "yes" : "no"); said = [its.name + " is " + one[1] + "."]; }
  const talk = await botOn(env), lines = await messages(env);
  const scopes = (await get("owner_scopes")).split(" "), missing = NEEDS.filter(s => !scopes.includes(s)), ids = await rewardIds(env), on = await perksOn(env), hears = await get("bot_hears");
  let counts = "";
  if (me && !missing.length) { const n = [0, 0, 0]; let c = "", more = false;
    for (let i = 0; i < 5; i++) { const r = await helix(env, "owner", "GET", `subscriptions?broadcaster_id=${me}&first=100${c ? "&after=" + c : ""}`, null, f); if (r.status !== 200) { n[0] = -1; break; }
      r.data.forEach(s => { if (s.user_id !== me) n[Math.min(3, Math.max(1, Number(s.tier) / 1000)) - 1]++; }); c = (r.body.pagination || {}).cursor || ""; more = !!c; if (!c) break; }
    if (n[0] >= 0) counts = `Subs right now: ${n[0]} at Tier 1, ${n[1]} at Tier 2, ${n[2]} at Tier 3${more ? " (of the first 500)" : ""}.`; }
  const btn = (d, t) => `<form method="post" action="/perks"><input type="hidden" name="key" value="${esc(key)}"><input type="hidden" name="do" value="${d}"><button>${t}</button></form>`;
  const made = wanted().every(([k]) => ids[k]);
  return page("Sub perks and the chat bot", [
    ...said.map(s => `<p><b>${esc(s)}</b></p>`),
    `<h2>Connections</h2>`,
    !me ? "Your channel: not connected yet. Open /twitch/connect." : missing.length ? `Your channel: ${esc(await get("twitch_login"))}, but Twitch still needs: ${missing.join(", ")}. Open /twitch/connect again.` : `Your channel: ${esc(await get("twitch_login"))}, connected. ${counts}`,
    ...(me && !missing.length ? [(await canAsk(env)) ? "Doodle Dudes for followers only: on." : `Doodle Dudes for followers only: not yet, so everyone who chats gets one. It needs one more Twitch permission: <a href="/twitch/connect?key=${encodeURIComponent(key)}">connect once more</a>. Everything else keeps working until you do.`] : []),
    me ? `The bot (posts from your account, each line starting with [Bot]): hears chat: ${esc(hears || "not yet")}. ${esc(await get("bot_note"))}` : "The bot: connect your channel first.",
    `<h2>The rewards</h2><ul>${wanted().map(([k, w]) => `<li>${esc(w.title)}: ${w.cost} ${w.cost === 1 ? "point, given back" : "points"}${ids[k] ? " (made)" : ""}</li>`).join("")}</ul>`,
    me && !missing.length ? (made ? btn("dudes-on", "Turn the two Doodle Dude rewards on") + btn("dudes-off", "Turn the two Doodle Dude rewards off") + btn("make", "Update the rewards (wording and text box only)") : btn("make", "Make these rewards on Twitch, switched off")) : "Connect your channel to make them.",
    `<h2>Sub perks: ${on ? "on" : "off"}</h2>`, "On means the two sub rewards show in your channel points menu, and the bot answers this when someone types !perks:", `<p><i>${esc(PERKS.perksLine)}</i></p>`,
    btn(on ? "off" : "on", on ? "Turn the sub perks off" : "Turn the sub perks on"),
    `<h2>The bot's messages: ${talk ? "on" : "off"}</h2>`, `While you're live, the bot posts one of these about every ${BOT.everyMinutes} minutes, taking turns, starting ${BOT.firstAfterMinutes} minutes in. It skips the ones that are off. When nobody has chatted since its last message, it waits ${BOT.quietMinutes} minutes instead.`,
    esc(await lastLook(env)),
    ...lines.map(m => `<p><b>${esc(m.name)}: ${m.on ? "on" : "off"}</b><br><i>${esc(m.text)}</i></p>` + btn(`msg-${m.on ? "off" : "on"}-${m.id}`, `Turn ${esc(m.name)} ${m.on ? "off" : "on"}`)),
    btn(talk ? "bot-off" : "bot-on", talk ? "Turn the bot's messages off" : "Turn the bot's messages on")]);
}
