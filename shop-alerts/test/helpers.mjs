// Test helpers: a stand-in for Cloudflare's D1 database (real SQLite underneath) and signed Fourthwall messages.
import { DatabaseSync } from "node:sqlite";
import { createHmac } from "node:crypto";

export function fakeD1() {
  const db = new DatabaseSync(":memory:");
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async run() { const r = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    async all() { return { success: true, results: db.prepare(sql).all(...args) }; },
    async first() { return db.prepare(sql).get(...args) ?? null; }
  });
  return { prepare: sql => stmt(sql), raw: db };
}

export const SECRET = "test-secret-token-1234567890";
export const KEY = "pickled-onion-hat";
export const sign = (body, secret = SECRET) => createHmac("sha256", secret).update(body).digest("base64");

export function donation(id, extra = {}) {
  return { id, webhookId: "wcon_1", shopId: "sh_1", type: "DONATION", apiVersion: "V1", createdAt: new Date().toISOString(), testMode: false,
    data: { id: "don_" + id, shopId: "sh_1", status: "COMPLETED", email: "someone@example.com", username: "Moth Lantern", message: "love the stream",
      amounts: { total: { value: 5, currency: "USD" } }, createdAt: new Date().toISOString(), ...extra } };
}
export function order(id, extra = {}) {
  return { id, webhookId: "wcon_1", shopId: "sh_1", type: "ORDER_PLACED", apiVersion: "V1", createdAt: new Date().toISOString(), testMode: false,
    data: { id: "ord_" + id, friendlyId: "F2LGPYCV", status: "CONFIRMED", email: "buyer@example.com", username: "Vhs Val", message: "for my sister",
      billing: { address: { name: "Valerie Lastname", address1: "1 Main St", city: "Somewhere", zip: "00000" } },
      shipping: { address: { name: "Valerie Lastname", address1: "1 Main St", city: "Somewhere", zip: "00000" } },
      amounts: { subtotal: { value: 18 }, total: { value: 27.5, currency: "USD" } },
      offers: [
        { id: "of_1", name: "Heart Eyes Sticker", primaryImage: { url: "https://imgproxy.fourthwall.com/abc.jpg" }, variant: { id: "v1", name: "3 inch", quantity: 2, unitPrice: { value: 4 } } },
        { id: "of_2", name: "Krampusnacht Print", variant: { id: "v2", quantity: 1 } }
      ], ...extra } };
}

export function post(worker, env, ev, { secret = SECRET, header } = {}) {
  const body = typeof ev === "string" ? ev : JSON.stringify(ev);
  const h = { "content-type": "application/json" };
  const sig = header === undefined ? sign(body, secret) : header;
  if (sig !== null) h["x-fourthwall-hmac-sha256"] = sig;
  return worker.fetch(new Request("https://alerts.example.workers.dev/fourthwall", { method: "POST", headers: h, body }), env);
}
export function ask(worker, env, after, key = KEY) {
  return worker.fetch(new Request(`https://alerts.example.workers.dev/events?key=${encodeURIComponent(key)}&after=${after}`), env);
}
