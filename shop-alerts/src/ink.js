/* The ink bottle: chat fills it a drop at a time, and a full one waits until Lady K picks a winner.
   Counted here and not in OBS, so a reload, a second scene or a restart loses nothing and nothing counts twice.
     - chat, Bits: Twitch's chat messages, which the bot already gets (channel.chat.message), and Power-ups
     - subs: Twitch's chat notices (channel.chat.notification). This signs up for them by itself: it needs no new permission
   Only while the stream is live. Lady K, her [Bot] lines, other bots and ! commands never count.
   Kept for each bottle: who took part (Twitch number and name) and what they added. Cleared once the prize is claimed.
   GET /bottle?key=<overlay key> is what the overlay asks for. It never hands out the list, only the count and the winner.
   Numbers and switches: ink-config.js. */

import { INK } from "./ink-config.js";
import { getSetting, eventsubSecret } from "./twitch.js";
import { put, helix } from "./tokens.js";
import { liveNow, month } from "./perks.js";

export const NOTICES = "channel.chat.notification";
const num = v => Math.max(0, Math.floor(Number(v) || 0));
const bossy = ev => (ev.badges || []).some(b => ["broadcaster", "moderator", "lead_moderator"].includes(b.set_id));

/* ---------- the two tables ---------- */
const tables = new WeakMap();
function table(db) {
  if (!tables.has(db)) tables.set(db, (async () => {
    await db.prepare("CREATE TABLE IF NOT EXISTS ink_log (seq INTEGER PRIMARY KEY AUTOINCREMENT, eid TEXT NOT NULL UNIQUE, bottle INTEGER NOT NULL, stream INTEGER NOT NULL, kind TEXT NOT NULL, uid TEXT NOT NULL, name TEXT NOT NULL, bits INTEGER NOT NULL, drops INTEGER NOT NULL, entries INTEGER NOT NULL, at INTEGER NOT NULL)").run();
    await db.prepare("CREATE TABLE IF NOT EXISTS ink_picks (bottle INTEGER PRIMARY KEY, turn INTEGER NOT NULL, prize TEXT NOT NULL, month TEXT NOT NULL, name TEXT NOT NULL, names TEXT NOT NULL, at INTEGER NOT NULL, done INTEGER NOT NULL)").run();
    await db.prepare("CREATE TABLE IF NOT EXISTS ink_wait (mid TEXT PRIMARY KEY, item TEXT NOT NULL, at INTEGER NOT NULL)").run();
  })().catch(e => { tables.delete(db); throw e; }));
  return tables.get(db);
}
const ask = (env, sql, a) => a.length ? env.DB.prepare(sql).bind(...a) : env.DB.prepare(sql);
const all = async (env, sql, ...a) => (await ask(env, sql, a).all()).results || [];
const one = (env, sql, ...a) => ask(env, sql, a).first();
const run = async (env, sql, ...a) => { const r = await ask(env, sql, a).run(); return Number(r && r.meta && r.meta.changes) || 0; };

/* ---------- switches ---------- */
export const inkOn = async env => { const s = await getSetting(env.DB, "ink_on"); return s ? s === "yes" : INK.on; };
export const bitsOn = async env => { const s = await getSetting(env.DB, "ink_bits"); return s ? s === "yes" : INK.bits; };

/* ---------- is she live, and which stream is it ---------- */
const memory = new WeakMap();
const mem = env => { if (!memory.has(env.DB)) memory.set(env.DB, { live: undefined, until: 0, seen: 0 }); return memory.get(env.DB); };
export const forget = env => memory.delete(env.DB);   // for the tests: a fresh Worker
async function readStream(env) { try { return JSON.parse(await getSetting(env.DB, "ink_stream")) || {}; } catch (e) { return {}; } }
async function streamNow(env, f) {   // { n, started } while live, null when off air, undefined if Twitch didn't answer
  const m = mem(env), now = Date.now();
  if (now >= m.until) { m.live = await liveNow(env, f); m.until = now + (m.live ? 60000 : 15000); m.fresh = true; }
  if (!m.live) return m.live;
  const s = await readStream(env); let n = s.n || 0;
  if (s.id !== m.live.id && !(s.id && now - s.seen < INK.sameStreamMinutes * 60000)) n++;   // a drop-out and back is the same stream
  if (s.id !== m.live.id || now - s.seen > 60000) await put(env.DB, "ink_stream", JSON.stringify({ id: m.live.id, n, seen: now }));
  return { n, started: m.live.started };
}

/* ---------- which bottle ---------- */
async function bottles(env) {   // the one on stream, how full, and the one new drops go in (the next, while a full one waits)
  const p = await one(env, "SELECT COALESCE(MAX(bottle), 0) AS b FROM ink_picks"), now = num(p && p.b) + 1;
  const sums = new Map((await all(env, "SELECT bottle, SUM(drops) AS n FROM ink_log WHERE bottle >= ? GROUP BY bottle", now)).map(r => [r.bottle, num(r.n)]));
  let into = now; while ((sums.get(into) || 0) >= INK.size) into++;
  return { now, level: Math.min(INK.size, sums.get(now) || 0), full: into > now, into };
}

/* ---------- somebody took part ---------- */
// item: { mid, uid, name, chat, bits, subs, at }. uid is "" when Twitch hides who it was: drops, no entry
async function count(env, item, stream) {
  const add = (eid, kind, bottle, bits, drops, entries) => run(env, "INSERT OR IGNORE INTO ink_log (eid, bottle, stream, kind, uid, name, bits, drops, entries, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    eid, bottle, stream.n, kind, item.uid, item.name, bits, drops, entries, item.at);
  const b = await bottles(env), bits = (await bitsOn(env)) ? num(item.bits) : 0;
  if (!item.chat && !item.subs && !bits) return;
  if (item.uid) {   // in the drawing, once a stream: the bottle on stream until it's drawn, and the next one too when that's where the drops go
    await add(`in:${b.now}:${stream.n}:${item.uid}`, "in", b.now, 0, 0, INK.entries.perStream);
    if (b.into !== b.now) await add(`in:${b.into}:${stream.n}:${item.uid}`, "in", b.into, 0, 0, INK.entries.perStream);
  }
  if (item.chat) await add(`chat:${stream.n}:${item.uid}`, "chat", b.into, 0, INK.drops.chat, 0);
  if (item.subs) await add("sub:" + item.mid, "sub", b.into, 0, INK.drops.sub * item.subs, 0);
  if (bits) {
    await add("bits:" + item.mid, "bits", b.into, bits, 0, 0);
    // full hundreds, added up over the stream. Worked out from what's stored, so a repeat or two at once come out the same. A hidden cheerer counts alone
    const me = await one(env, "SELECT seq, bits FROM ink_log WHERE eid = ?", "bits:" + item.mid);
    const before = item.uid ? num((await one(env, "SELECT COALESCE(SUM(bits), 0) AS n FROM ink_log WHERE kind = 'bits' AND uid = ? AND stream = ? AND seq < ?", item.uid, stream.n, me.seq)).n) : 0;
    const hundreds = Math.floor((before + me.bits) / 100) - Math.floor(before / 100);
    await run(env, "UPDATE ink_log SET drops = ? WHERE seq = ?", hundreds * INK.drops.per100Bits, me.seq);
  }
}
async function takePart(env, item, f) {
  if (!(await inkOn(env))) return;
  await table(env.DB);
  const s = await streamNow(env, f);
  if (s && item.at >= s.started) { await waiting(env, s); return count(env, item, s); }
  // Twitch can take a minute to say she's live: keep it, and count it if it turns out the stream had started
  await run(env, "INSERT OR IGNORE INTO ink_wait (mid, item, at) VALUES (?, ?, ?)", item.mid, JSON.stringify(item), item.at);
}
async function waiting(env, s) {
  const m = mem(env); if (!m.fresh) return; m.fresh = false;
  for (const w of await all(env, "SELECT mid, item, at FROM ink_wait ORDER BY at")) {
    if (w.at >= s.started) await count(env, JSON.parse(w.item), s);
    await run(env, "DELETE FROM ink_wait WHERE mid = ?", w.mid);
  }
}

/* ---------- what Twitch sends ---------- */
const skips = (env, me, id, login) => String(id || "") === me || INK.skip.includes(String(login || "").toLowerCase());
export async function inkChat(env, ev, tidyName, f = fetch) {   // channel.chat.message
  const me = await getSetting(env.DB, "twitch_channel");
  if (!me || String(ev.broadcaster_user_id) !== me || (ev.source_broadcaster_user_id && String(ev.source_broadcaster_user_id) !== me)) return;
  const text = String((ev.message && ev.message.text) || "").trim();
  if (bossy(ev) && (await command(env, text, String(ev.message_id || ""), f))) return;
  if (skips(env, me, ev.chatter_user_id, ev.chatter_user_login)) return;
  // words of their own: not a command, not only pick menu numbers, not only cheermotes
  const parts = (ev.message && ev.message.fragments) || [], words = (parts.length ? parts.filter(p => p.type !== "cheermote").map(p => p.text).join(" ") : text).trim();
  const chat = !!words && !words.startsWith("!") && !/^[\d\s,.]+$/.test(words), bits = num(ev.cheer && ev.cheer.bits);
  if (!chat && !bits) return;
  await takePart(env, { mid: String(ev.message_id), uid: String(ev.chatter_user_id || ""), name: tidyName(ev.chatter_user_name || ev.chatter_user_login), chat, bits, subs: 0, at: Date.now() }, f);
}
export async function inkNotice(env, ev, tidyName, f = fetch) {   // channel.chat.notification
  const me = await getSetting(env.DB, "twitch_channel");
  if (!me || String(ev.broadcaster_user_id) !== me || (ev.source_broadcaster_user_id && String(ev.source_broadcaster_user_id) !== me)) return;
  // a gift of many comes as one notice with the total, then one for each person: only the total counts
  const subs = ev.notice_type === "sub" || ev.notice_type === "resub" ? 1 : ev.notice_type === "sub_gift" ? (ev.sub_gift && ev.sub_gift.community_gift_id ? 0 : 1)
    : ev.notice_type === "community_sub_gift" ? num(ev.community_sub_gift && ev.community_sub_gift.total) : 0;
  if (!subs || skips(env, me, ev.chatter_user_id, ev.chatter_user_login)) return;
  const hidden = ev.chatter_is_anonymous || !ev.chatter_user_id;
  await takePart(env, { mid: String(ev.message_id), uid: hidden ? "" : String(ev.chatter_user_id), name: hidden ? "" : tidyName(ev.chatter_user_name || ev.chatter_user_login), chat: false, bits: 0, subs, at: Date.now() }, f);
}
export async function inkPowerUp(env, ev, tidyName, f = fetch) {   // a Power-up such as Doodle Request
  const bits = num(ev.custom_power_up && ev.custom_power_up.bits), me = await getSetting(env.DB, "twitch_channel");
  if (!bits || !me || skips(env, me, ev.user_id, ev.user_login)) return;
  await takePart(env, { mid: "pu-" + ev.id, uid: String(ev.user_id || ""), name: tidyName(ev.user_name || ev.user_login), chat: false, bits, subs: 0, at: Date.now() }, f);
}

/* ---------- the drawing ---------- */
const prizeNow = async env => ((await one(env, "SELECT COUNT(*) AS n FROM ink_picks WHERE prize = 'sticker' AND month = ?", month())).n < INK.stickersPerMonth ? "sticker" : "doodle");
export async function tickets(env, bottle) {   // [{ uid, name, n }]: everyone in this bottle's drawing and their entries, the cap applied
  return (await all(env, "SELECT uid, MAX(name) AS name, SUM(entries) AS n FROM ink_log WHERE bottle = ? AND uid <> '' GROUP BY uid HAVING SUM(entries) > 0 ORDER BY uid", bottle))
    .map(r => ({ uid: r.uid, name: r.name || "someone", n: Math.min(INK.entries.cap, num(r.n)) }));
}
function below(n) {   // a fair whole number from 0 to n - 1
  const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n;
  do crypto.getRandomValues(a); while (a[0] >= top);
  return a[0] % n;
}
export function draw(list, roll = below) {
  let k = roll(list.reduce((s, t) => s + t.n, 0));
  for (const t of list) { if (k < t.n) return t; k -= t.n; }
}
function passing(list, won) {   // a few of the other names, in a random order, to go by before the winner's
  const rest = list.filter(t => t.uid !== won.uid).map(t => t.name);
  for (let i = rest.length - 1; i > 0; i--) { const j = below(i + 1); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  return JSON.stringify(rest.slice(0, 5));
}
async function pickWinner(env) {
  const b = await bottles(env);
  if (!b.full) return `The ink bottle isn't full yet: ${b.level} of ${INK.size} drops`;
  const list = await tickets(env, b.now);
  if (!list.length) return "The ink bottle is full, but nobody is in the drawing yet. Anyone who chats now is in";
  const won = draw(list), prize = await prizeNow(env);
  // one row per bottle: two people picking at once still make one winner
  await run(env, "INSERT OR IGNORE INTO ink_picks (bottle, turn, prize, month, name, names, at, done) VALUES (?, 1, ?, ?, ?, ?, ?, 0)", b.now, prize, month(), won.name, passing(list, won), Date.now());
  await run(env, "UPDATE ink_log SET entries = 0 WHERE bottle = ? AND uid = ? AND EXISTS (SELECT 1 FROM ink_picks WHERE bottle = ? AND name = ? AND turn = 1)", b.now, won.uid, b.now, won.name);   // out of any second drawing
  for (const old of await all(env, "SELECT bottle FROM ink_picks WHERE bottle < ? AND done = 0", b.now)) await clear(env, old.bottle);
  return "";
}
async function pickAgain(env) {   // the winner can't take it or didn't claim it: the same bottle and prize, someone else
  const p = await one(env, "SELECT bottle, turn FROM ink_picks WHERE done = 0 ORDER BY bottle DESC LIMIT 1");
  if (!p) return "There's no unclaimed winner to pick again";
  const list = await tickets(env, p.bottle);
  if (!list.length) return "Nobody else is left in that bottle's drawing";
  const won = draw(list);
  const ok = await run(env, "UPDATE ink_picks SET turn = turn + 1, name = ?, names = ?, at = ? WHERE bottle = ? AND turn = ? AND done = 0", won.name, passing(list, won), Date.now(), p.bottle, p.turn);
  if (ok) await run(env, "UPDATE ink_log SET entries = 0 WHERE bottle = ? AND uid = ?", p.bottle, won.uid);
  return "";
}
// the prize is dealt with: who was in that bottle is wiped. This stream's lines stay, without names, until the next one, so nobody adds a second drop today
async function clear(env, bottle) {
  const s = (await readStream(env)).n || 0;
  await run(env, "UPDATE ink_picks SET done = 1, name = '', names = '[]' WHERE bottle = ?", bottle);
  await run(env, "UPDATE ink_log SET name = '', entries = 0 WHERE bottle = ?", bottle);
  await run(env, "DELETE FROM ink_log WHERE bottle = ? AND stream <> ?", bottle, s);
}

/* ---------- Lady K's and her mods' commands ---------- */
async function command(env, text, mid, f) {
  const c = text.toLowerCase().replace(/\s+/g, " ").match(/^!(pickwinner|repick|claimed|bottle)(?: (.*))?$/); if (!c) return false;
  await table(env.DB);
  if (!(await run(env, "INSERT OR IGNORE INTO ink_log (eid, bottle, stream, kind, uid, name, bits, drops, entries, at) VALUES (?, 0, 0, 'said', '', '', 0, 0, 0, ?)", "said:" + mid, Date.now()))) return true;   // Twitch sent it twice
  const arg = (c[2] || "").trim(); let say = "";
  if (c[1] === "bottle" && /^(on|off)$/.test(arg)) { await put(env.DB, "ink_on", arg === "on" ? "yes" : "no"); say = arg === "on" ? "The ink bottle is on" : "The ink bottle is off"; }
  else if (c[1] === "bottle" && /^bits (on|off)$/.test(arg)) { await put(env.DB, "ink_bits", arg === "bits on" ? "yes" : "no"); say = arg === "bits on" ? "Bits add drops to the ink bottle" : "Bits don't count for the ink bottle now"; }
  else if (!(await inkOn(env))) say = "The ink bottle is off. !bottle on brings it back";
  else if (c[1] === "pickwinner") say = await pickWinner(env);
  else if (c[1] === "repick") say = await pickAgain(env);
  else if (c[1] === "claimed") {
    const p = await one(env, "SELECT bottle FROM ink_picks WHERE done = 0 ORDER BY bottle DESC LIMIT 1");
    if (p) { await clear(env, p.bottle); say = "Prize claimed. That bottle's names are cleared"; } else say = "There's no unclaimed prize";
  } else {
    const b = await bottles(env); say = `Ink bottle: ${b.level} of ${INK.size} drops, ${(await tickets(env, b.now)).length} in the drawing`;
  }
  if (say) await put(env.DB, "ink_note", JSON.stringify({ id: mid, text: say }));
  return true;
}

/* ---------- GET /bottle ---------- */
export async function inkState(env, f = fetch) {
  if (!(await inkOn(env))) return { on: false, note: await note(env) };
  await table(env.DB);
  const s = await getSetting(env.DB, "twitch_channel") ? await streamNow(env, f) : null; if (s) await waiting(env, s);
  await listenSubs(env, f);
  // the overlay asks every few seconds: add it all up again only when something changed, or once a minute (the free database counts every row read)
  const m = mem(env), bits = await bitsOn(env), said = await note(env), row = await one(env, "SELECT (SELECT MAX(seq) FROM ink_log) AS seq, (SELECT at FROM ink_log ORDER BY seq DESC LIMIT 1) AS at, (SELECT COUNT(*) || '.' || SUM(turn) || '.' || SUM(done) FROM ink_picks) AS picks");
  const mark = row.seq + "|" + row.picks; if (m.state && m.mark === mark && Date.now() < m.old) return { ...m.state, bits, note: said };
  const b = await bottles(env), p = await one(env, "SELECT bottle, turn, prize, name, names, at, done FROM ink_picks WHERE done = 0 ORDER BY bottle DESC LIMIT 1");
  const prize = await prizeNow(env);
  const recent = await all(env, "SELECT seq FROM ink_log WHERE kind = 'bits' ORDER BY seq DESC LIMIT 5");
  const state = { on: true, bits, size: INK.size, bottle: b.now, level: b.level, full: b.full, people: (await tickets(env, b.now)).length,
    prize, prizeText: INK.prizes[prize], cheers: recent.map(r => r.seq).reverse(), note: said,
    winner: p ? { id: p.bottle + "." + p.turn, name: p.name, prize: p.prize, prizeText: INK.prizes[p.prize], names: JSON.parse(p.names || "[]"), at: p.at } : null };
  if (Date.now() - num(row.at) > 5000) Object.assign(m, { state, mark, old: Date.now() + 60000 });   // not while a cheer may still be being added up
  return state;
}
const note = async env => { try { return JSON.parse(await getSetting(env.DB, "ink_note")) || null; } catch (e) { return null; } };

/* ---------- hearing about subs, and tidying up ---------- */
export async function listenSubs(env, f = fetch) {   // "yes" once Twitch has said yes; otherwise asks again every 5 minutes
  if ((await getSetting(env.DB, "ink_subs")) === "yes") return true;
  const [me, origin, tried] = [await getSetting(env.DB, "twitch_channel"), await getSetting(env.DB, "origin"), Number(await getSetting(env.DB, "ink_tried") || 0)];
  if (!me || !origin || Date.now() - tried < 4.5 * 60000) return false;
  await put(env.DB, "ink_tried", Date.now());
  const r = await helix(env, "app", "POST", "eventsub/subscriptions", { type: NOTICES, version: "1", condition: { broadcaster_user_id: me, user_id: me },
    transport: { method: "webhook", callback: origin + "/twitch", secret: await eventsubSecret(env) } }, f);
  const ok = r.status === 202 || r.status === 409;
  await put(env.DB, "ink_subs", ok ? "yes" : "no (Twitch said " + r.status + ")");
  return ok;
}
export const subsStopped = async env => { await put(env.DB, "ink_subs", "no (stopped by Twitch)"); await put(env.DB, "ink_tried", 0); };
export async function inkTick(env, f = fetch) {   // every 5 minutes, beside the bot's
  if (!env.DB || !env.TWITCH_CLIENT_ID || !(await getSetting(env.DB, "twitch_channel"))) return;
  await table(env.DB);
  const now = Date.now();
  if (await inkOn(env)) { await listenSubs(env, f); const s = await streamNow(env, f); if (s) await waiting(env, s); }
  await run(env, "DELETE FROM ink_wait WHERE at < ?", now - 15 * 60000);
  for (const p of await all(env, "SELECT bottle FROM ink_picks WHERE done = 0 AND at < ?", now - INK.keepDays * 86400000)) await clear(env, p.bottle);
  await run(env, "DELETE FROM ink_log WHERE stream < ? AND bottle IN (SELECT bottle FROM ink_picks WHERE done = 1)", (await readStream(env)).n || 0);
  await run(env, "DELETE FROM ink_log WHERE kind = 'said' AND at < ?", now - 86400000);
}
export async function inkLine(env) {   // one line for the Worker's own page
  if (!env.DB) return "";
  return `Ink bottle: ${(await inkOn(env)) ? "on" : "off"}. Hears subs: ${(await getSetting(env.DB, "ink_subs")) || "not asked yet"}\n`;
}
