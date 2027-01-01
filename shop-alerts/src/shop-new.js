// The overlay's NEW! frame: the products in the shop's NEW! collection, read from Fourthwall's Storefront API.
// Needs one setting typed into Cloudflare as a Secret: FOURTHWALL_STOREFRONT_TOKEN (Fourthwall: Settings, For developers,
// Storefront API, Create token). Without it, or when the shop can't be reached, the overlay keeps Lady K's art in that frame.
// The list is fetched at most once every REFRESH_MINUTES and the last good one is kept in the database, so a short Fourthwall
// outage changes nothing on stream.
export const SHOP_NEW = { collection: "new", refreshMinutes: 30, max: 12 };
const API = "https://storefront-api.fourthwall.com/v1/collections/";

const ready = new WeakMap();
function table(db) {
  if (!ready.has(db)) ready.set(db, db.prepare("CREATE TABLE IF NOT EXISTS shop_cache (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL)").run()
    .catch(e => { ready.delete(db); throw e; }));
  return ready.get(db);
}
const tokenOf = env => String((env && env.FOURTHWALL_STOREFRONT_TOKEN) || "").trim();

// product names and picture addresses from the shop are still tidied: plain text, no links, only Fourthwall's own pictures
const clean = (s, max) => {
  let t = String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, " ").replace(/\s+/g, " ").trim();
  const c = Array.from(t); if (c.length > max) t = c.slice(0, max - 1).join("").trim() + "\u2026"; return t;
};
const pictureOk = u => { try { const x = new URL(u); return x.protocol === "https:" && /(^|\.)fourthwall\.com$/i.test(x.hostname); } catch (e) { return false; } };
function money(v, cur) {
  const n = Number(v); if (!Number.isFinite(n) || n <= 0) return "";
  const s = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return cur === "USD" || !cur ? "$" + s : s + " " + cur;
}

// one product as the frame shows it: name, the lowest price ("from" when sizes cost different amounts) and the first picture
export function frameItem(p) {
  if (!p || p.type === "BUNDLE") return null;
  if (p.state && p.state.type && p.state.type !== "AVAILABLE") return null;
  if (p.access && p.access.type && p.access.type !== "PUBLIC") return null;
  const name = clean(p.name, 48); if (!name) return null;
  const imgs = (p.images || []).map(i => i && (i.transformedUrl || i.url)).filter(pictureOk);
  if (!imgs.length) return null;
  const prices = (p.variants || []).map(v => v && v.unitPrice).filter(u => u && Number(u.value) > 0);
  let price = "";
  if (prices.length) {
    const low = prices.reduce((a, b) => (Number(b.value) < Number(a.value) ? b : a));
    price = money(low.value, /^[A-Z]{3}$/.test(String(low.currency || "")) ? low.currency : "USD");
    if (price && prices.some(u => Number(u.value) !== Number(low.value))) price = "from " + price;
  }
  return { name, price, img: imgs[0] };
}

async function fetchList(env, f) {
  const u = API + encodeURIComponent(SHOP_NEW.collection) + "/products?storefront_token=" + encodeURIComponent(tokenOf(env)) + "&currency=USD&size=" + SHOP_NEW.max;
  const r = await f(u, { headers: { accept: "application/json" } });
  if (r.status === 401 || r.status === 403) throw Object.assign(new Error("token"), { why: "Fourthwall didn't accept the token" });
  if (r.status === 404) throw Object.assign(new Error("missing"), { why: "no collection called " + SHOP_NEW.collection });
  if (!r.ok) throw Object.assign(new Error("status"), { why: "Fourthwall answered " + r.status });
  const j = await r.json();
  return (j.results || []).map(frameItem).filter(Boolean).slice(0, SHOP_NEW.max);
}

// what the overlay asks for: { on, products, note }. on is false when there is nothing to show, and then the art stays.
export async function shopNew(env, f = fetch, now = Date.now()) {
  if (!tokenOf(env)) return { on: false, products: [], note: "no Storefront token in Cloudflare" };
  const db = env.DB; let kept = null;
  if (db) {
    await table(db);
    const row = await db.prepare("SELECT v, at FROM shop_cache WHERE k = 'new'").first();
    if (row) { try { kept = { list: JSON.parse(row.v), at: Number(row.at) }; } catch (e) { kept = null; } }
    if (kept && now - kept.at < SHOP_NEW.refreshMinutes * 60000) return { on: kept.list.length > 0, products: kept.list, note: "" };
  }
  try {
    const list = await fetchList(env, f);
    if (db) await db.prepare("INSERT INTO shop_cache (k, v, at) VALUES ('new', ?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v, at = excluded.at").bind(JSON.stringify(list), now).run();
    return { on: list.length > 0, products: list, note: list.length ? "" : "the NEW! collection has nothing to show" };
  } catch (e) {
    const why = e.why || "the shop couldn't be reached";
    if (kept && kept.list.length) return { on: true, products: kept.list, note: why + ", showing the last list" };
    return { on: false, products: [], note: why };
  }
}

// a line for the Worker's front page
export async function shopNewLine(env) {
  if (!tokenOf(env)) return "Shop NEW! frame: no Storefront token (the frame keeps the art)\n";
  try {
    if (!env.DB) return "Shop NEW! frame: token set\n";
    await table(env.DB);
    const row = await env.DB.prepare("SELECT v, at FROM shop_cache WHERE k = 'new'").first();
    if (!row) return "Shop NEW! frame: token set, not asked yet\n";
    const n = (JSON.parse(row.v) || []).length;
    return "Shop NEW! frame: " + n + " product" + (n === 1 ? "" : "s") + " (last read " + new Date(Number(row.at)).toISOString().slice(0, 16).replace("T", " ") + " UTC)\n";
  } catch (e) { return "Shop NEW! frame: token set\n"; }
}
