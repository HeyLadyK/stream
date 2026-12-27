/* Sub perks on Lady K's channel, run by themselves:
     - "Customize my dude (subs)": any sub changes their dude for free
     - "Free doodle (Tier 2 and 3)": Tier 2 one a calendar month, Tier 3 one a stream
   Both are channel point rewards that cost 1 point, and the point goes straight back. Anyone who isn't allowed one gets
   the point back too, and the chat bot says why. The tier comes from Twitch at that moment, so nothing has to be kept up.
   Kept: a scrambled viewer number with the month or stream a free doodle was used in. Nothing else about anyone.
   Settings and wording: perks-config.js. The chat bot: bot.js. Page for Lady K: /perks?key=<overlay key> */

import { PERKS } from "./perks-config.js";
import { getSetting } from "./twitch.js";
import { put, helix, saveTokens } from "./tokens.js";
import { say } from "./bot.js";
import { mayHaveDude, forgetOn } from "./dudes.js";

export const NEEDS = ["channel:manage:redemptions", "channel:read:subscriptions", "channel:bot", "user:bot", "user:read:chat", "user:write:chat"];
const enc = new TextEncoder();
const channel = env => getSetting(env.DB, "twitch_channel");
export const rewardIds = async env => { try { return JSON.parse(await getSetting(env.DB, "reward_ids")) || {}; } catch (e) { return {}; } };

// called once from the sign-in in twitch.js, with Twitch's token answer
export const onConnected = (env, tokens) => saveTokens(env, tokens);

const tables = new WeakMap();
function table(db) {
  if (!tables.has(db)) tables.set(db, db.prepare("CREATE TABLE IF NOT EXISTS free_doodles (who TEXT NOT NULL, period TEXT NOT NULL, rid TEXT NOT NULL UNIQUE, stream TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (who, period))")
    .run().catch(e => { tables.delete(db); throw e; }));
  return tables.get(db);
}
async function scramble(env, id) {
  const k = await crypto.subtle.importKey("raw", enc.encode("lady-k viewers\n" + env.TWITCH_CLIENT_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(String(id)))).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
}
export const month = (t = Date.now()) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: PERKS.timezone, year: "numeric", month: "2-digit" }).formatToParts(t).map(x => [x.type, x.value])); return `${p.year}-${p.month}`; };

// 0 = not a sub, 1 to 3 = the tier, null = Twitch didn't answer. Prime and gifted subs count as the tier Twitch gives them
export async function tierOf(env, userId, f = fetch) {
  const me = await channel(env);
  const r = await helix(env, "owner", "GET", `subscriptions?broadcaster_id=${encodeURIComponent(me)}&user_id=${encodeURIComponent(userId)}`, null, f);
  if (r.status !== 200) return null;
  return r.data[0] ? Math.min(3, Math.max(1, Math.round(Number(r.data[0].tier) / 1000) || 1)) : 0;
}
export async function liveNow(env, f = fetch) {   // { id, started } while the stream is on, null when it's off, undefined if Twitch didn't answer
  const r = await helix(env, "app", "GET", `streams?user_id=${encodeURIComponent(await channel(env))}`, null, f);
  if (r.status !== 200) return undefined;
  const s = r.data.find(x => x.type === "live"); return s ? { id: String(s.id), started: Date.parse(s.started_at) } : null;
}
const giveBack = async (env, ev, f) => (await helix(env, "owner", "PATCH", `channel_points/custom_rewards/redemptions?id=${encodeURIComponent(ev.id)}&broadcaster_id=${encodeURIComponent(ev.broadcaster_user_id)}&reward_id=${encodeURIComponent(ev.reward.id)}`, { status: "CANCELED" }, f)).status;

/* A channel point redeem has arrived. Gives back the event for the usual dude code to carry on with, or null when it's
   been dealt with here. Twitch can send one twice: the second time comes out the same and nothing is said again. */
export async function perkRedeem(env, ev, { store, tidy, tidyName }, f = fetch) {
  const ids = await rewardIds(env), rid = ev.reward && ev.reward.id;
  const kind = Object.keys(ids).find(k => ids[k] === rid);
  const w = PERKS.rewards[kind] || {}; if (!kind) return ev;
  const owner = String(ev.user_id) === String(ev.broadcaster_user_id);   // Lady K trying it herself: always works, nothing is counted
  if (!w.perk) {   // the paid Doodle Dude rewards
    const stuck = ev.status === "fulfilled";   // it skipped the queue (a reward not updated yet): the points can't go back, so it counts
    if (!owner && !stuck && !(await mayHaveDude(env, ev, f))) { const s = await giveBack(env, ev, f); if (s >= 200 && s < 300) await say(env, `@${ev.user_name || ev.user_login} ${PERKS.say.notFollower}`, null, f); return null; }
    if (w.hold && !stuck) await helix(env, "owner", "PATCH", `channel_points/custom_rewards/redemptions?id=${encodeURIComponent(ev.id)}&broadcaster_id=${encodeURIComponent(ev.broadcaster_user_id)}&reward_id=${encodeURIComponent(rid)}`, { status: "FULFILLED" }, f);
    return ev;
  }
  const no = async why => { const s = await giveBack(env, ev, f); if (s >= 200 && s < 300) await say(env, `@${ev.user_name || ev.user_login} ${PERKS.say[why]}`, null, f); return null; };
  const tier = owner ? 3 : await tierOf(env, ev.user_id, f);
  if (tier === null) return no("trouble");
  if (kind === "subCustomize") {
    if (!tier) return no("notSub");
    await giveBack(env, ev, f);
    return { ...ev, reward: { ...ev.reward, title: PERKS.rewards.customize.title } };   // from here it's the same as the paid one
  }
  if (tier < 2) return no("tierOnly");
  if (!owner) {
    const live = await liveNow(env, f);
    if (live === undefined) return no("trouble");
    if (!live) return no("notLive");
    const used = await claim(env, ev, tier, live);
    if (used) return no(used);
  }
  await store(env, "tw:" + String(ev.id).slice(0, 100), { type: "powerup", id: String(ev.id).slice(0, 80), title: PERKS.doodlePowerUp, bits: 0, free: true,
    name: tidyName(ev.user_name || ev.user_login), message: tidy(ev.user_input, 120), test: owner });
  await giveBack(env, ev, f);
  return null;
}
// "" when this free doodle is theirs, or the reason it isn't. The database allows one row per viewer and month (or stream), so two at once can't both win
async function claim(env, ev, tier, live) {
  await table(env.DB);
  const who = await scramble(env, ev.user_id), now = Date.now(), period = tier === 3 ? "stream " + live.id : "month " + month(now), db = env.DB;
  const mine = await db.prepare("SELECT 1 AS yes FROM free_doodles WHERE rid = ?").bind(String(ev.id)).first();
  if (mine) return "";   // the same redeem again
  if (tier === 3) {   // the stream dropped and came back: Twitch calls it a new stream, but it's the same evening
    const last = await db.prepare("SELECT MAX(at) AS at FROM free_doodles WHERE who = ? AND period LIKE 'stream %'").bind(who).first();
    if (last && last.at && now - last.at < 3 * 3600000) return "usedStream";
  }
  if (PERKS.maxFreeDoodles > 0) {
    const n = await db.prepare("SELECT COUNT(*) AS n FROM free_doodles WHERE stream = ?").bind(live.id).first();
    if (n && n.n >= PERKS.maxFreeDoodles) return "full";
  }
  const r = await db.prepare("INSERT OR IGNORE INTO free_doodles (who, period, rid, stream, at) VALUES (?, ?, ?, ?, ?)").bind(who, period, String(ev.id), live.id, now).run();
  if (!(r && r.meta && r.meta.changes)) return tier === 3 ? "usedStream" : "usedMonth";
  await db.prepare("DELETE FROM free_doodles WHERE at < ?").bind(now - 70 * 86400000).run();
  return "";
}

/* The Doodle Dudes page says how a pick menu ended. Something picked: the redeem is ticked off. Nothing: the points go back.
   Twitch only allows this once for each redeem, so the drawing and gaming pages can both say it. */
export async function menuEnded(env, id, picked, f = fetch) {
  if (!/^[\w-]{8,80}$/.test(String(id || ""))) return "no id";
  const me = await channel(env), ids = await rewardIds(env);
  for (const [k, w] of Object.entries(PERKS.rewards)) if (w.menu && ids[k]) {
    const q = `channel_points/custom_rewards/redemptions?broadcaster_id=${me}&reward_id=${ids[k]}&id=${encodeURIComponent(id)}`;
    const r = await helix(env, "owner", "PATCH", q, { status: picked ? "FULFILLED" : "CANCELED" }, f);
    if (r.status !== 200 || !r.data[0]) continue;   // a sub's free one (already given back), another reward's, or already dealt with
    if (!picked) await say(env, `@${r.data[0].user_name || r.data[0].user_login} ${PERKS.say.noPick}`, null, f);
    return picked ? "used" : "given back";
  }
  return "nothing to do";
}

/* ---------- making the rewards and switching them ---------- */
export const wanted = () => Object.entries(PERKS.rewards).filter(([, w]) => !w.later);
// what a reward says and asks for. A perk or a menu one waits in the queue, because points can only be given back from there
const shape = w => ({ prompt: w.prompt, is_user_input_required: !!w.text, should_redemptions_skip_request_queue: !(w.perk || w.menu || w.hold) });
export async function makeRewards(env, f = fetch) {   // only from Lady K's button. New ones are made switched off; ones already made get their wording and text box brought up to date
  const me = await channel(env), ids = await rewardIds(env), out = [];
  const have = await helix(env, "owner", "GET", `channel_points/custom_rewards?broadcaster_id=${me}&only_manageable_rewards=true`, null, f);
  if (have.status !== 200) return ["Twitch said " + have.status + ". Connect again and allow every line."];
  for (const [k, w] of wanted()) {
    const old = have.data.find(x => x.id === ids[k]) || have.data.find(x => x.title.toLowerCase() === w.title.toLowerCase());
    if (old) {
      ids[k] = old.id; const now = shape(w);
      if (Object.keys(now).every(x => old[x] === now[x])) { out.push(`${w.title}: already made`); continue; }
      const r = await helix(env, "owner", "PATCH", `channel_points/custom_rewards?broadcaster_id=${me}&id=${old.id}`, now, f);
      out.push(`${w.title}: ${r.status === 200 ? "updated" : "not updated (Twitch said " + r.status + ")"}`); continue;
    }
    delete ids[k];
    const r = await helix(env, "owner", "POST", `channel_points/custom_rewards?broadcaster_id=${me}`, { title: w.title, cost: w.cost, is_enabled: false, ...shape(w) }, f);
    if (r.status === 200 && r.data[0]) { ids[k] = r.data[0].id; out.push(`${w.title}: made, switched off`); }
    else out.push(`${w.title}: not made (${/DUPLICATE/i.test(JSON.stringify(r.body)) ? "a reward with that name was made in Twitch; delete it there first" : "Twitch said " + r.status})`);
  }
  await put(env.DB, "reward_ids", JSON.stringify(ids));
  return out;
}
export async function switchRewards(env, perk, on, f = fetch) {
  const me = await channel(env), ids = await rewardIds(env); let ok = true; forgetOn(env);
  for (const [k, w] of wanted()) if (!!w.perk === perk) {
    if (!ids[k]) { ok = false; continue; }
    const r = await helix(env, "owner", "PATCH", `channel_points/custom_rewards?broadcaster_id=${me}&id=${ids[k]}`, { is_enabled: on }, f);
    if (r.status !== 200) ok = false;
  }
  return ok;
}
