/* A private copy of the Doodle Dudes, in case OBS loses its own (a new computer, or its browser data cleared).
   The page in OBS stays the real one. It sends a viewer's here when their outfit changes, and asks for them all when it starts.
   Kept for each: Twitch login, the name they show, their Twitch number (so a new name keeps the same one), the parts they picked
   and how big he is. Nothing they typed. Only handed out to whoever has the overlay key.
   The newest change wins, one viewer at a time. An empty page has nothing to send, so it can't wipe anything, and an older copy
   (another computer, the other layout) can't replace a newer one.
     GET  /dudes?key=<overlay key>   { dudes: [{ k, n, id, p, g, big, m }] }     m: when the outfit changed
     POST /dudes?key=<overlay key>   the same shape, 50 at most */

const MOST = 50, ALL = 5000, NAME = /^[\p{L}\p{M}\p{N}_ .-]{1,40}$/u;
export const MAX = 40000;   // letters in one POST

const tables = new WeakMap();
function table(db) {
  if (!tables.has(db)) tables.set(db, (async () => {
    await db.prepare("CREATE TABLE IF NOT EXISTS dudes (login TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, look TEXT NOT NULL, m INTEGER NOT NULL)").run();
    await db.prepare("CREATE INDEX IF NOT EXISTS dudes_uid ON dudes (uid)").run();
  })().catch(e => { tables.delete(db); throw e; }));
  return tables.get(db);
}
const text = v => String(v ?? "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, "").trim().slice(0, 40);
const words = o => Object.fromEntries(Object.entries(o && typeof o === "object" && !Array.isArray(o) ? o : {}).slice(0, 8)
  .filter(([k, v]) => /^[a-z ]{1,20}$/i.test(k) && typeof v === "string" && v.length <= 40).map(([k, v]) => [k, text(v)]));
export function clean(x, now = Date.now()) {   // null when it isn't one
  const k = text(x && x.k).toLowerCase(), m = Math.floor(Number(x && x.m)); if (!NAME.test(k) || !(m > 0)) return null;
  return { login: k, uid: /^\d{1,20}$/.test(x.id || "") ? String(x.id) : "", name: text(x.n) || k, m: Math.min(m, now),
    look: JSON.stringify({ p: words(x.p), g: words(x.g), big: Math.max(0, Math.min(9, Math.floor(Number(x.big) || 0))) }) };
}

export async function allDudes(env) {
  await table(env.DB);
  const r = await env.DB.prepare("SELECT login, uid, name, look, m FROM dudes ORDER BY m DESC LIMIT ?").bind(ALL).all();
  return { dudes: (r.results || []).map(d => ({ k: d.login, n: d.name, id: d.uid, ...JSON.parse(d.look), m: d.m })) };
}
export async function keepDudes(env, list) {
  const rows = new Map(); (Array.isArray(list) ? list : []).slice(0, MOST).forEach(x => { const c = clean(x); if (c) rows.set(c.login, c); });
  if (!rows.size) return { ok: true, kept: 0 };
  await table(env.DB);
  // newer than what's here, or the same with a Twitch number it didn't have. Not when the same viewer is here under a newer name
  const r = await env.DB.prepare(`INSERT INTO dudes (login, uid, name, look, m)
    SELECT x.value ->> 'login', x.value ->> 'uid', x.value ->> 'name', x.value ->> 'look', x.value ->> 'm' FROM json_each(?) AS x
    WHERE NOT EXISTS (SELECT 1 FROM dudes d WHERE d.uid <> '' AND d.uid = x.value ->> 'uid' AND d.login <> x.value ->> 'login' AND d.m >= x.value ->> 'm')
    ON CONFLICT (login) DO UPDATE SET uid = CASE WHEN excluded.uid <> '' THEN excluded.uid ELSE dudes.uid END, name = excluded.name, look = excluded.look, m = excluded.m
    WHERE excluded.m > dudes.m OR (excluded.m = dudes.m AND dudes.uid = '' AND excluded.uid <> '')`).bind(JSON.stringify([...rows.values()])).run();
  // someone with a new Twitch name: the row under the old one goes
  await env.DB.prepare("DELETE FROM dudes WHERE uid <> '' AND EXISTS (SELECT 1 FROM dudes d WHERE d.uid = dudes.uid AND d.login <> dudes.login AND d.m > dudes.m)").run();
  return { ok: true, kept: Number(r && r.meta && r.meta.changes) || 0 };
}
export async function dudesLine(env) {   // for the Worker's own page: only how many
  try { if (!env.DB) return ""; await table(env.DB); const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM dudes").first(); return "Doodle Dudes backed up: " + (Number(r && r.n) || 0) + "\n"; } catch (e) { return ""; }
}
