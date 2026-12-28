// Cod QR, versiunea 8, nivel L, octeți (până la 192). Atât cât îi trebuie aplicației.
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d }
const inm = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;

export function corectie(date, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => h[j + 1] ^= inm(c, EXP[i])); g = h }
  const r = [...date, ...Array(n).fill(0)];
  for (let i = 0; i < date.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => r[i + j] ^= inm(c, f)) }
  return r.slice(date.length);
}
const bch = (d, g, n) => { let r = d << n; const l = 32 - Math.clz32(g); while (32 - Math.clz32(r) >= l) r ^= g << (32 - Math.clz32(r) - l); return d << n | r };
export const format = masca => bch(1 << 3 | masca, 0x537, 10) ^ 0x5412;
export const versiune = v => bch(v, 0x1f25, 12);

const MASTI = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2,
  (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];

export function qr(text) {
  const N = 49, DATE = 194, o = new TextEncoder().encode(text);
  if (o.length > 192) throw new Error('prea lung');
  let biti = '0100' + o.length.toString(2).padStart(8, '0') + [...o].map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  biti = biti.slice(0, DATE * 8); while (biti.length % 8) biti += '0';
  const d = biti.match(/.{8}/g).map(b => parseInt(b, 2));
  for (let i = 0; d.length < DATE; i++) d.push(i % 2 ? 17 : 236);
  const bl = [d.slice(0, 97), d.slice(97)], ec = bl.map(b => corectie(b, 24)), tot = [];
  for (let i = 0; i < 97; i++) bl.forEach(b => tot.push(b[i]));
  for (let i = 0; i < 24; i++) ec.forEach(b => tot.push(b[i]));

  const m = Array.from({ length: N }, () => Array(N).fill(null));
  const patrat = (r0, c0, n, f) => { for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r0 + r]?.[c0 + c] !== undefined) m[r0 + r][c0 + c] = f(r, c) };
  for (const [r, c] of [[-1, -1], [-1, N - 8], [N - 8, -1]]) patrat(r, c, 9, (a, b) => { const q = Math.max(Math.abs(a - 4), Math.abs(b - 4)); return q !== 2 && q < 4 });
  for (const r of [6, 24, 42]) for (const c of [6, 24, 42]) if (!((r === 6 && c !== 24) || (c === 6 && r !== 24))) patrat(r - 2, c - 2, 5, (a, b) => Math.max(Math.abs(a - 2), Math.abs(b - 2)) !== 1);
  for (let i = 8; i < N - 8; i++) { m[6][i] = i % 2 === 0; m[i][6] = i % 2 === 0 }
  const v = versiune(8);
  for (let i = 0; i < 18; i++) { const b = !!(v >> i & 1), r = Math.floor(i / 3), c = N - 11 + i % 3; m[r][c] = b; m[c][r] = b }
  const puneFormat = (z, k) => {
    const f = format(k), b = i => !!(f >> i & 1);
    for (let i = 0; i < 6; i++) z[i][8] = b(i);
    z[7][8] = b(6); z[8][8] = b(7); z[8][7] = b(8);
    for (let i = 9; i < 15; i++) z[8][14 - i] = b(i);
    for (let i = 0; i < 8; i++) z[8][N - 1 - i] = b(i);
    for (let i = 8; i < 15; i++) z[N - 15 + i][8] = b(i);
    z[N - 8][8] = true;
  };
  puneFormat(m, 0);
  const liber = m.map(r => r.map(x => x === null));
  let k = 0;
  for (let c = N - 1; c > 0; c -= 2) {
    if (c === 6) c = 5;
    const sus = (c + 1 & 2) === 0;
    for (let i = 0; i < N; i++) for (const cc of [c, c - 1]) {
      const r = sus ? N - 1 - i : i;
      if (liber[r][cc]) { m[r][cc] = !!(tot[k >> 3] >> (7 - (k & 7)) & 1); k++ }
    }
  }
  if (k !== 242 * 8) throw new Error('asezare ' + k);
  let bun = null, scor = Infinity;
  MASTI.forEach((f, i) => {
    const z = m.map((r, a) => r.map((x, b) => liber[a][b] ? x !== !f(a, b) : x)); puneFormat(z, i);
    let s = 0, negre = 0;
    for (let q = 0; q < 2; q++) for (let a = 0; a < N; a++) for (let b = 0, l = 0, u; b < N; b++) { const x = q ? z[b][a] : z[a][b]; if (x === u) { if (++l === 5) s += 3; else if (l > 5) s++ } else { u = x; l = 1 } }
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { negre += z[a][b]; if (a && b && z[a][b] === z[a - 1][b] && z[a][b] === z[a][b - 1] && z[a][b] === z[a - 1][b - 1]) s += 3 }
    s += Math.floor(Math.abs(negre * 20 - N * N * 10) / (N * N)) * 10;
    if (s < scor) { scor = s; bun = z }
  });
  return bun;
}
export function qrSvg(text) {
  const m = qr(text), n = m.length + 8; let d = '';
  m.forEach((r, y) => r.forEach((x, c) => { if (x) d += `M${c + 4} ${y + 4}h1v1h-1z` }));
  return `<svg viewBox="0 0 ${n} ${n}" role="img" aria-label="Cod QR" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
