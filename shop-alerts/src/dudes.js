/* What the Doodle Dudes page asks when somebody new walks on: do they follow the channel, and is "Customize my dude" on.
   Doodle Dudes are for followers. Lady K, her mods and subs always have one.
   Following is asked of Twitch one viewer at a time, by their Twitch number, and only remembered for a few minutes in this
   Worker's memory: no list of followers is read, and nothing about who follows is written down.
   It needs one permission the first sign-in didn't have, moderator:read:followers. Until Lady K signs in once more at
   /twitch/connect, or whenever Twitch doesn't answer, the answer is null, "can't tell", and everyone gets a Doodle Dude. */

import { PERKS } from "./perks-config.js";
import { getSetting } from "./twitch.js";
import { put, helix } from "./tokens.js";
import { rewardIds, tierOf } from "./perks.js";

export const FOLLOWS = "moderator:read:followers";
export const canAsk = async env => (await getSetting(env.DB, "owner_scopes")).split(" ").includes(FOLLOWS);

const memory = new WeakMap();   // per database: { who: viewer number -> [answer, good until], on: [answer, good until] }
const mem = env => { if (!memory.has(env.DB)) memory.set(env.DB, { who: new Map(), on: null }); return memory.get(env.DB); };

export async function follows(env, userId, f = fetch) {   // true, false, or null when Twitch can't say
  const id = String(userId || ""), me = await getSetting(env.DB, "twitch_channel"), m = mem(env).who;
  if (!/^\d{1,20}$/.test(id) || !me) return null; if (id === me) return true;
  const had = m.get(id); if (had && Date.now() < had[1]) return had[0];
  if (!(await canAsk(env))) return null;
  const r = await helix(env, "owner", "GET", `channels/followers?broadcaster_id=${me}&user_id=${id}`, null, f); if (r.status !== 200) return null;
  const yes = r.data.some(x => String(x.user_id) === id); if (m.size > 2000) m.clear();
  m.set(id, [yes, Date.now() + (yes ? 10 : 1) * 60000]); return yes;   // a new follow counts within a minute
}
export async function customizeOn(env, f = fetch) {
  const m = mem(env), ids = await rewardIds(env); if (m.on && Date.now() < m.on[1]) return m.on[0]; if (!ids.customize) return null;
  const r = await helix(env, "owner", "GET", `channel_points/custom_rewards?broadcaster_id=${await getSetting(env.DB, "twitch_channel")}&id=${ids.customize}&only_manageable_rewards=true`, null, f);
  const x = r.status === 200 && r.data.find(y => y.id === ids.customize); if (!x) return null;
  const on = x.is_enabled === true && x.is_paused !== true; m.on = [on, Date.now() + 60000]; return on;
}
export const forgetOn = env => { mem(env).on = null; };   // she just pressed a button about it

// GET /dude?key=<overlay key>&id=<Twitch number>
export const dudeInfo = async (env, id, f = fetch) => { const [a, b] = await Promise.all([follows(env, id, f), customizeOn(env, f)]); return { follows: a, customize: b }; };

/* mods: chat says who they are, so no extra permission is needed. Only their Twitch numbers, which anyone can see in chat */
const mods = async env => { try { return JSON.parse(await getSetting(env.DB, "mods")) || []; } catch (e) { return []; } };
export async function noteMod(env, ev) {
  const id = String(ev.chatter_user_id || ""), is = (ev.badges || []).some(b => b.set_id === "moderator" || b.set_id === "lead_moderator"), m = mem(env); m.mods = m.mods || await mods(env);
  if (!id || is === m.mods.includes(id)) return; m.mods = is ? [...m.mods, id].slice(-100) : m.mods.filter(x => x !== id); await put(env.DB, "mods", JSON.stringify(m.mods));
}
// a Doodle Dude reward was redeemed: false only when this viewer surely isn't a follower, a sub, a mod or Lady K
export async function mayHaveDude(env, ev, f = fetch) {
  if (!PERKS.dudesForFollowers || (await follows(env, ev.user_id, f)) !== false) return true;
  return (await mods(env)).includes(String(ev.user_id)) || (await tierOf(env, ev.user_id, f)) !== 0;
}
