/* A small QR code maker (byte mode, medium error correction, versions 1 to 10), so the voice buttons' phone link
   never has to go to anyone else's website to become a square code. */
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
const align = v => v === 1 ? [] : v < 7 ? [6, v * 4 + 10] : [6, v * 2 + 8, v * 4 + 10];
function rawBits(v) { let r = (16 * v + 128) * v + 64; if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; } return r; }
function checkBytes(data, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = g.concat(0); g.forEach((c, j) => { h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = Array(n).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < n; i++) r[i] ^= mul(g[i + 1], f); } return r;
}
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)]; let v = 1, room = 0;
  for (; v <= 10; v++) { room = Math.floor(rawBits(v) / 8) - ECC[v] * BLOCKS[v]; if (bytes.length + (v < 10 ? 2 : 3) <= room) break; }
  if (v > 10) throw new Error("too long");
  const bits = [], add = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  add(4, 4); add(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => add(b, 8)); add(0, Math.min(4, room * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let p = 0xec; data.length < room; p ^= 0xec ^ 0x11) data.push(p);
  const nb = BLOCKS[v], total = Math.floor(rawBits(v) / 8), short = nb - total % nb, len = Math.floor(total / nb) - ECC[v], blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len + (i < short ? 0 : 1)); blocks.push([d, checkBytes(d, ECC[v])]); }
  const all = []; for (let i = 0; i <= len; i++) blocks.forEach(b => { if (i < b[0].length) all.push(b[0][i]); }); for (let i = 0; i < ECC[v]; i++) blocks.forEach(b => all.push(b[1][i]));

  const S = v * 4 + 17, m = Array.from({ length: S }, () => Array(S).fill(0)), fixed = m.map(r => r.map(() => false));
  const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < S && y < S) { m[y][x] = d ? 1 : 0; fixed[y][x] = true; } };
  for (let i = 0; i < S; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [S - 4, 3], [3, S - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  const A = align(v), e = A.length - 1;
  A.forEach((cx, i) => A.forEach((cy, j) => { if ((!i && !j) || (!i && j === e) || (i === e && !j)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  const format = mask => { let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537); const f = (mask << 10 | r) ^ 0x5412, b = i => (f >> i) & 1;   // medium error correction is 00
    for (let i = 0; i <= 5; i++) set(8, i, b(i)); set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) set(S - 1 - i, 8, b(i)); for (let i = 8; i < 15; i++) set(8, S - 15 + i, b(i)); set(8, S - 8, 1); };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const f = v << 12 | r; for (let i = 0; i < 18; i++) { const a = S - 11 + i % 3, b = Math.floor(i / 3); set(a, b, (f >> i) & 1); set(b, a, (f >> i) & 1); } }
  let k = 0;
  for (let right = S - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let q = 0; q < S; q++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? S - 1 - q : q; if (!fixed[y][x] && k < all.length * 8) { m[y][x] = (all[k >> 3] >> (7 - (k & 7))) & 1; k++; } } }
  const MASK = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = i => { for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (!fixed[y][x] && !MASK[i](x, y)) m[y][x] ^= 1; };
  const score = () => { let p = 0, dark = 0; const T = m[0].map((_, x) => m.map(r => r[x]));
    for (const g of [m, T]) for (const row of g) { let run = 1; for (let i = 1; i <= S; i++) { if (i < S && row[i] === row[i - 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } } const s = row.join(""); for (const pat of ["10111010000", "00001011101"]) for (let i = s.indexOf(pat); i >= 0; i = s.indexOf(pat, i + 1)) p += 40; }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + Math.floor(Math.abs(dark * 20 / (S * S) - 10)) * 10; };
  let best = 0, low = Infinity; for (let i = 0; i < 8; i++) { flip(i); format(i); const s = score(); if (s < low) { low = s; best = i; } flip(i); }
  flip(best); format(best); return m;
}
export function qrSvg(text) {
  const m = qr(text), n = m.length + 8; let d = "";
  m.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Square code with your phone link"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
}
