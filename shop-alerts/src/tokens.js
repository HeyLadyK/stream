/* Lady K's Twitch sign-in, kept so the Worker can check sub tiers and give channel points back.
   The app's own token can't do either; Twitch wants hers. It's kept in the database encrypted with a key made from the
   Twitch client secret, so a copy of the database alone is no use to anyone. Nothing here is ever sent to a page.
   If she disconnects the app on Twitch, Twitch refuses the token and everything that needs it stops. */

import { getSetting } from "./twitch.js";

const enc = new TextEncoder();
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b)));
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export async function put(db, k, v) {   // getSetting (twitch.js) makes the table
  await getSetting(db, k);
  await db.prepare("INSERT INTO settings (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(k, String(v)).run();
}
async function lock(env) {
  const raw = await crypto.subtle.digest("SHA-256", enc.encode("lady-k tokens\n" + env.TWITCH_CLIENT_SECRET));
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}
async function seal(env, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + "." + b64(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await lock(env), enc.encode(JSON.stringify(obj))));
}
async function open(env, s) {
  try { const [iv, body] = String(s).split(".");
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: un64(iv) }, await lock(env), un64(body)))); }
  catch (e) { return null; }   // nothing saved, or the client secret was changed since: she connects again
}

const form = o => ({ method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(o) });
const soon = s => Date.now() + Math.max(60, Number(s) || 0) * 1000 - 5 * 60000;   // renew 5 minutes early

// tokens: Twitch's own answer from the sign-in { access_token, refresh_token, expires_in, scope }
export async function saveTokens(env, tokens) {
  await put(env.DB, "owner_token", await seal(env, { a: tokens.access_token, r: tokens.refresh_token, until: soon(tokens.expires_in) }));
  await put(env.DB, "owner_scopes", [].concat(tokens.scope || []).join(" "));
}
export async function ownerToken(env, f = fetch, renew = false) {
  const t = await open(env, await getSetting(env.DB, "owner_token"));
  if (!t) return "";
  if (!renew && t.a && Date.now() < t.until) return t.a;
  const r = await f("https://id.twitch.tv/oauth2/token", form({ grant_type: "refresh_token", refresh_token: t.r, client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET }));
  if (!r.ok) { if (r.status === 400 || r.status === 401) await put(env.DB, "owner_token", ""); return ""; }
  const j = await r.json();
  await put(env.DB, "owner_token", await seal(env, { a: j.access_token, r: j.refresh_token || t.r, until: soon(j.expires_in) }));
  return j.access_token;
}
export async function appToken(env, f = fetch, renew = false) {
  const t = await open(env, await getSetting(env.DB, "app_token"));
  if (!renew && t && t.a && Date.now() < t.until) return t.a;
  const r = await f("https://id.twitch.tv/oauth2/token", form({ grant_type: "client_credentials", client_id: env.TWITCH_CLIENT_ID, client_secret: env.TWITCH_CLIENT_SECRET }));
  if (!r.ok) return "";
  const j = await r.json();
  await put(env.DB, "app_token", await seal(env, { a: j.access_token, until: soon(j.expires_in) }));
  return j.access_token;
}
// one Twitch API call. as "owner" (Lady K's sign-in) or "app". A refused token is renewed once. -> { status, data, body }
export async function helix(env, as, method, path, body, f = fetch) {
  const get = as === "owner" ? ownerToken : appToken;
  for (let go = 0; ; go++) {
    const tok = await get(env, f, go > 0);
    if (!tok) return { status: 401, data: [], body: {} };
    const r = await f("https://api.twitch.tv/helix/" + path, { method, headers: { authorization: "Bearer " + tok, "client-id": env.TWITCH_CLIENT_ID, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (r.status === 401 && go === 0) continue;
    let j = {}; try { j = await r.json(); } catch (e) {}
    return { status: r.status, data: Array.isArray(j.data) ? j.data : [], body: j };
  }
}
