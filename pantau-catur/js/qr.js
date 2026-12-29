/* qr.js: pembuat kode QR kecil untuk tautan sambung. Mode byte, koreksi galat tingkat M, versi 1 sampai 20.
   Dibuat di perangkat ini juga, supaya kunci spreadsheet tidak pernah dikirim ke layanan pembuat QR. */
(function (root) {
'use strict';
const KOREKSI = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
/* aritmetika GF(256) */
const EKS = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EKS[i] = EKS[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x > 127 ? 285 : 0); }
const kali = (a, b) => a && b ? EKS[LOG[a] + LOG[b]] : 0;
function pembagi(n) { let p = [1]; for (let i = 0; i < n; i++) { const q = p.concat(0); for (let j = 0; j < p.length; j++) q[j + 1] ^= kali(p[j], EKS[i]); p = q; } return p.slice(1); }
function sisa(data, g) { const r = new Array(g.length).fill(0); for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= kali(c, f); }); } return r; }
/* banyaknya bit yang tersisa untuk data dan koreksi */
function bitMentah(v) { let n = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; n -= (25 * a - 10) * a - 55; if (v >= 7) n -= 36; } return n; }
const kataData = v => (bitMentah(v) >> 3) - KOREKSI[v] * BLOK[v];
function letakPola(v) { if (v === 1) return []; const n = Math.floor(v / 7) + 2, u = 17 + 4 * v, l = Math.ceil((u - 13) / (2 * n - 2)) * 2, o = [6]; for (let p = u - 7; o.length < n; p -= l) o.splice(1, 0, p); return o; }

function buat(teks) {
  const B = Array.from(new TextEncoder().encode(teks)); let v = 1; while (v <= 20 && 4 + (v < 10 ? 8 : 16) + 8 * B.length > 8 * kataData(v)) v++; if (v > 20) throw new Error('Teksnya terlalu panjang untuk kode QR');
  const bit = [], tulis = (x, n) => { for (let i = n - 1; i >= 0; i--) bit.push(x >>> i & 1); }; tulis(4, 4); tulis(B.length, v < 10 ? 8 : 16); B.forEach(b => tulis(b, 8));
  const muat = 8 * kataData(v); tulis(0, Math.min(4, muat - bit.length)); tulis(0, (8 - bit.length % 8) % 8); for (let i = 0; bit.length < muat; i++) tulis(i % 2 ? 17 : 236, 8);
  const kata = []; for (let i = 0; i < bit.length; i += 8) kata.push(parseInt(bit.slice(i, i + 8).join(''), 2));
  /* bagi menjadi blok, hitung koreksi, lalu selang-seling */
  const nb = BLOK[v], ek = KOREKSI[v], total = bitMentah(v) >> 3, pendek = nb - total % nb, lp = Math.floor(total / nb), g = pembagi(ek), blok = []; let k = 0;
  for (let i = 0; i < nb; i++) { const d = kata.slice(k, k += lp - ek + (i < pendek ? 0 : 1)); blok.push({ d, e: sisa(d, g) }); }
  const alir = []; for (let i = 0; i <= lp - ek; i++) blok.forEach(b => { if (i < b.d.length) alir.push(b.d[i]); }); for (let i = 0; i < ek; i++) blok.forEach(b => alir.push(b.e[i]));

  const u = 17 + 4 * v, M = Array.from({ length: u }, () => new Array(u).fill(0)), F = Array.from({ length: u }, () => new Array(u).fill(false)), isi = (x, y, h) => { M[y][x] = h ? 1 : 0; F[y][x] = true; };
  for (let i = 0; i < u; i++) { isi(6, i, i % 2 === 0); isi(i, 6, i % 2 === 0); }
  for (const [x, y] of [[3, 3], [u - 4, 3], [3, u - 4]]) for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const j = Math.max(Math.abs(a), Math.abs(b)), p = x + b, q = y + a; if (p >= 0 && p < u && q >= 0 && q < u) isi(p, q, j !== 2 && j !== 4); }
  const L = letakPola(v), z = L.length; for (let i = 0; i < z; i++) for (let j = 0; j < z; j++) if (!((i === 0 && j === 0) || (i === 0 && j === z - 1) || (i === z - 1 && j === 0))) for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) isi(L[i] + b, L[j] + a, Math.max(Math.abs(a), Math.abs(b)) !== 1);
  const format = m => { let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537; const b = (m << 10 | r) ^ 0x5412, t = i => (b >>> i & 1) === 1; /* tingkat M = 00 */
    for (let i = 0; i <= 5; i++) isi(8, i, t(i)); isi(8, 7, t(6)); isi(8, 8, t(7)); isi(7, 8, t(8)); for (let i = 9; i < 15; i++) isi(14 - i, 8, t(i)); for (let i = 0; i < 8; i++) isi(u - 1 - i, 8, t(i)); for (let i = 8; i < 15; i++) isi(8, u - 15 + i, t(i)); isi(8, u - 8, true); };
  format(0);
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const h = (b >>> i & 1) === 1, a = u - 11 + i % 3, c = Math.floor(i / 3); isi(a, c, h); isi(c, a, h); } }
  let i = 0; for (let x = u - 1; x >= 1; x -= 2) { if (x === 6) x = 5; for (let y = 0; y < u; y++) for (let j = 0; j < 2; j++) { const p = x - j, naik = (x + 1 & 2) === 0, q = naik ? u - 1 - y : y; if (!F[q][p] && i < alir.length * 8) { M[q][p] = alir[i >>> 3] >>> (7 - (i & 7)) & 1; i++; } } }
  const T = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const topeng = m => { for (let y = 0; y < u; y++) for (let x = 0; x < u; x++) if (!F[y][x] && T[m](x, y) === 0) M[y][x] ^= 1; };
  const denda = () => {
    let d = 0, hitam = 0; const garis = f => { for (let a = 0; a < u; a++) { let n = 1, s = ''; for (let b = 0; b < u; b++) { s += f(a, b); if (b && f(a, b) === f(a, b - 1)) { n++; if (n === 5) d += 3; else if (n > 5) d++; } else n = 1; } for (const p of ['10111010000', '00001011101']) for (let j = s.indexOf(p); j >= 0; j = s.indexOf(p, j + 1)) d += 40; } };
    garis((a, b) => M[a][b]); garis((a, b) => M[b][a]); for (let y = 0; y < u; y++) for (let x = 0; x < u; x++) { hitam += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) d += 3; }
    return d + Math.floor(Math.abs(hitam * 20 / (u * u) - 10)) * 10;
  };
  let baik = 0, min = Infinity; for (let m = 0; m < 8; m++) { topeng(m); format(m); const d = denda(); if (d < min) { min = d; baik = m; } topeng(m); } topeng(baik); format(baik); return M;
}
/* gambar SVG hitam di atas putih, dengan tepi kosong empat kotak seperti syaratnya */
function svg(teks, label) { const M = buat(teks), n = M.length + 8; let d = ''; M.forEach((r, y) => r.forEach((h, x) => { if (h) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; })); return '<svg viewBox="0 0 ' + n + ' ' + n + '" role="img" aria-label="' + (label || 'Kode QR') + '" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h' + n + 'v' + n + 'H0z"/><path fill="#000" d="' + d + '"/></svg>'; }
root.QR = { buat, svg };
})(window);
