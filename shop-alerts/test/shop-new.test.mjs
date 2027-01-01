// The NEW! frame's product list (src/shop-new.js)
import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/index.js";
import { shopNew, frameItem, SHOP_NEW } from "../src/shop-new.js";
import { fakeD1, KEY, SECRET } from "./helpers.mjs";

const IMG = "https://cdn.fourthwall.com/customizations/sh_1/a.webp";
const product = (name, prices, extra = {}) => ({ type: "PRODUCT", name, state: { type: "AVAILABLE" }, access: { type: "PUBLIC" },
  images: [{ url: IMG }], variants: prices.map(v => ({ unitPrice: { value: v, currency: "USD" } })), ...extra });
const answer = (results, status = 200) => async () => ({ ok: status < 400, status, json: async () => ({ results }) });

test("a product keeps its name, lowest price and first Fourthwall picture", () => {
  assert.deepEqual(frameItem(product("Feed Me Mug", [18, 20])), { name: "Feed Me Mug", price: "from $18", img: IMG });
  assert.deepEqual(frameItem(product("Last F*ck Duck Tee", [26, 26])), { name: "Last F*ck Duck Tee", price: "$26", img: IMG });
  assert.equal(frameItem(product("Bundle", [5], { type: "BUNDLE" })), null);
  assert.equal(frameItem(product("Sold out", [5], { state: { type: "SOLD_OUT" } })), null);
  assert.equal(frameItem(product("Members", [5], { access: { type: "MEMBERS" } })), null);
  assert.equal(frameItem(product("Odd picture", [5], { images: [{ url: "https://example.com/x.png" }] })), null);
});

test("no token: nothing is asked and the frame keeps the art", async () => {
  let asked = false;
  const r = await shopNew({ DB: fakeD1() }, async () => { asked = true; });
  assert.equal(r.on, false); assert.equal(asked, false); assert.match(r.note, /token/);
});

test("the list is read once and kept for the refresh time", async () => {
  const env = { DB: fakeD1(), FOURTHWALL_STOREFRONT_TOKEN: "ptkn_test" }; let n = 0, url = "";
  const f = async u => { n++; url = u; return answer([product("Feed Me Sticker", [7, 8, 9])])(); };
  const t0 = Date.UTC(2027, 0, 1);
  const a = await shopNew(env, f, t0);
  assert.equal(a.on, true); assert.equal(a.products[0].price, "from $7");
  assert.match(url, /\/v1\/collections\/new\/products\?storefront_token=ptkn_test/);
  await shopNew(env, f, t0 + 60000); assert.equal(n, 1);
  await shopNew(env, f, t0 + SHOP_NEW.refreshMinutes * 60000 + 1); assert.equal(n, 2);
});

test("when Fourthwall can't be reached, the last good list stays up", async () => {
  const env = { DB: fakeD1(), FOURTHWALL_STOREFRONT_TOKEN: "ptkn_test" }; const t0 = Date.UTC(2027, 0, 1);
  await shopNew(env, answer([product("Feed Me Mug", [18])]), t0);
  const r = await shopNew(env, async () => { throw new Error("offline"); }, t0 + 31 * 60000);
  assert.equal(r.on, true); assert.equal(r.products[0].name, "Feed Me Mug"); assert.match(r.note, /last list/);
  const bad = await shopNew({ DB: fakeD1(), FOURTHWALL_STOREFRONT_TOKEN: "x" }, answer([], 401), t0);
  assert.equal(bad.on, false); assert.match(bad.note, /token/);
});

test("the /shop-new address needs the overlay key", async () => {
  const env = { DB: fakeD1(), OVERLAY_KEY: KEY, FOURTHWALL_SECRET: SECRET };
  assert.equal((await worker.fetch(new Request("https://w.example/shop-new?key=nope"), env)).status, 401);
  const ok = await worker.fetch(new Request("https://w.example/shop-new?key=" + KEY), env);
  assert.equal(ok.status, 200); const j = await ok.json(); assert.equal(j.on, false);
  const front = await (await worker.fetch(new Request("https://w.example/"), env)).text();
  assert.match(front, /Shop NEW! frame: no Storefront token/);
});
