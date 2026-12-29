/* catur.js: aturan catur lengkap tanpa pustaka luar.
   Langkah legal, FEN, SAN, PGN (termasuk jam %clk dari chess.com), notasi Indonesia. */
(function (root) {
'use strict';

const AWAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6, HITAM = 8;
const HURUF = ['', 'p', 'n', 'b', 'r', 'q', 'k'];
const KODE = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
const NILAI = [0, 1, 3, 3, 5, 9, 0];
const GESER = {
  2: [-33, -31, -18, -14, 14, 18, 31, 33],
  3: [-17, -15, 15, 17],
  4: [-16, -1, 1, 16],
  5: [-17, -16, -15, -1, 1, 15, 16, 17],
  6: [-17, -16, -15, -1, 1, 15, 16, 17]
};
/* papan 0x88: indeks = baris*16 + lajur, baris 0 = baris 1 */
const idx = s => (s.charCodeAt(1) - 49) * 16 + s.charCodeAt(0) - 97;
const nama = i => String.fromCharCode(97 + (i & 15)) + String.fromCharCode(49 + (i >> 4));
/* hak rokade: 1 K, 2 Q, 4 k, 8 q */
const HAK = {}; HAK[idx('a1')] = 2; HAK[idx('h1')] = 1; HAK[idx('e1')] = 3;
HAK[idx('a8')] = 8; HAK[idx('h8')] = 4; HAK[idx('e8')] = 12;

class Catur {
  constructor(fen) { this.muat(fen || AWAL); }

  muat(fen) {
    const b = fen.trim().split(/\s+/);
    this.p = new Int8Array(128);
    this.raja = [-1, -1];
    let r = 7, f = 0;
    for (const c of b[0]) {
      if (c === '/') { r--; f = 0; }
      else if (c >= '1' && c <= '8') f += +c;
      else {
        const t = KODE[c.toLowerCase()], h = c === c.toLowerCase() ? HITAM : 0;
        if (!t || f > 7 || r < 0) throw new Error('FEN tidak sah');
        const i = r * 16 + f; this.p[i] = t | h;
        if (t === K) this.raja[h ? 1 : 0] = i;
        f++;
      }
    }
    if (this.raja[0] < 0 || this.raja[1] < 0) throw new Error('FEN tanpa raja');
    this.putih = (b[1] || 'w') === 'w';
    const c = b[2] || '-';
    this.hak = (c.includes('K') ? 1 : 0) | (c.includes('Q') ? 2 : 0) | (c.includes('k') ? 4 : 0) | (c.includes('q') ? 8 : 0);
    this.ep = b[3] && b[3] !== '-' ? idx(b[3]) : -1;
    this.setengah = +(b[4] || 0); this.nomor = +(b[5] || 1);
    this.tumpuk = []; this.kunci = [this._kunci()];
    return this;
  }

  fen() {
    let s = '';
    for (let r = 7; r >= 0; r--) {
      let k = 0;
      for (let f = 0; f < 8; f++) {
        const x = this.p[r * 16 + f];
        if (!x) { k++; continue; }
        if (k) { s += k; k = 0; }
        const h = HURUF[x & 7]; s += x & HITAM ? h : h.toUpperCase();
      }
      if (k) s += k;
      if (r) s += '/';
    }
    const c = (this.hak & 1 ? 'K' : '') + (this.hak & 2 ? 'Q' : '') + (this.hak & 4 ? 'k' : '') + (this.hak & 8 ? 'q' : '');
    return s + (this.putih ? ' w ' : ' b ') + (c || '-') + ' ' + (this.ep >= 0 ? nama(this.ep) : '-') + ' ' + this.setengah + ' ' + this.nomor;
  }
  _kunci() { return this.fen().split(' ').slice(0, 4).join(' '); }

  /* isi petak: {w, t} atau null */
  isi(s) { const x = this.p[idx(s)]; return x ? { w: !(x & HITAM), t: HURUF[x & 7] } : null; }
  semua() {
    const o = [];
    for (let i = 0; i < 128; i++) if (!(i & 0x88) && this.p[i]) o.push({ s: nama(i), w: !(this.p[i] & HITAM), t: HURUF[this.p[i] & 7] });
    return o;
  }
  get giliran() { return this.putih ? 'w' : 'b'; }

  diserang(i, olehPutih) {
    const p = this.p, h = olehPutih ? 0 : HITAM;
    const d = olehPutih ? -16 : 16;
    for (const x of [d - 1, d + 1]) { const j = i + x; if (!(j & 0x88) && p[j] === (P | h)) return true; }
    for (const x of GESER[2]) { const j = i + x; if (!(j & 0x88) && p[j] === (N | h)) return true; }
    for (const x of GESER[6]) { const j = i + x; if (!(j & 0x88) && p[j] === (K | h)) return true; }
    for (const x of GESER[3]) { let j = i + x; while (!(j & 0x88)) { const y = p[j]; if (y) { if (y === (B | h) || y === (Q | h)) return true; break; } j += x; } }
    for (const x of GESER[4]) { let j = i + x; while (!(j & 0x88)) { const y = p[j]; if (y) { if (y === (R | h) || y === (Q | h)) return true; break; } j += x; } }
    return false;
  }
  /* petak asal semua penyerang */
  penyerang(s, olehPutih) {
    const i = idx(s), p = this.p, h = olehPutih ? 0 : HITAM, o = [], d = olehPutih ? -16 : 16;
    for (const x of [d - 1, d + 1]) { const j = i + x; if (!(j & 0x88) && p[j] === (P | h)) o.push(nama(j)); }
    for (const x of GESER[2]) { const j = i + x; if (!(j & 0x88) && p[j] === (N | h)) o.push(nama(j)); }
    for (const x of GESER[6]) { const j = i + x; if (!(j & 0x88) && p[j] === (K | h)) o.push(nama(j)); }
    for (const t of [B, R]) for (const x of GESER[t]) { let j = i + x; while (!(j & 0x88)) { const y = p[j]; if (y) { if (y === (t | h) || y === (Q | h)) o.push(nama(j)); break; } j += x; } }
    return o;
  }
  skak() { return this.diserang(this.raja[this.putih ? 0 : 1], !this.putih); }

  _semu(asal, jenis, ke) {
    const p = this.p, h = this.putih ? 0 : HITAM, o = [];
    const tambah = (a, b, pr, tanda) => { if (ke === undefined || ke === b) o.push({ a, b, x: p[a], c: tanda === 'e' ? (P | (h ^ HITAM)) : p[b], pr: pr || 0, tanda: tanda || '' }); };
    for (let i = asal === undefined ? 0 : asal, z = asal === undefined ? 128 : asal + 1; i < z; i++) {
      if (i & 0x88) { i += 7; continue; }
      const x = p[i]; if (!x || (x & HITAM) !== h) continue;
      const t = x & 7; if (jenis && t !== jenis) continue;
      if (t === P) {
        const d = this.putih ? 16 : -16, mulai = this.putih ? 1 : 6, ujung = this.putih ? 7 : 0;
        const maju = (j, tanda) => { if ((j >> 4) === ujung) for (const q of [Q, R, B, N]) tambah(i, j, q, tanda); else tambah(i, j, 0, tanda); };
        let j = i + d;
        if (!(j & 0x88) && !p[j]) { maju(j); if ((i >> 4) === mulai && !p[j + d]) tambah(i, j + d, 0, 'd'); }
        for (const s of [d - 1, d + 1]) { j = i + s; if (j & 0x88) continue; if (p[j] && (p[j] & HITAM) !== h) maju(j); else if (j === this.ep) tambah(i, j, 0, 'e'); }
      } else if (t === N || t === K) {
        for (const s of GESER[t]) { const j = i + s; if (!(j & 0x88) && (!p[j] || (p[j] & HITAM) !== h)) tambah(i, j); }
        if (t === K) {
          const w = this.putih, dasar = w ? 0 : 112;
          if (i === dasar + 4 && !this.diserang(i, !w)) {
            if (this.hak & (w ? 1 : 4) && !p[i + 1] && !p[i + 2] && p[i + 3] === (R | h) && !this.diserang(i + 1, !w) && !this.diserang(i + 2, !w)) tambah(i, i + 2, 0, 'k');
            if (this.hak & (w ? 2 : 8) && !p[i - 1] && !p[i - 2] && !p[i - 3] && p[i - 4] === (R | h) && !this.diserang(i - 1, !w) && !this.diserang(i - 2, !w)) tambah(i, i - 2, 0, 'q');
          }
        }
      } else for (const s of GESER[t]) { let j = i + s; while (!(j & 0x88)) { if (!p[j]) tambah(i, j); else { if ((p[j] & HITAM) !== h) tambah(i, j); break; } j += s; } }
    }
    return o;
  }

  _buat(m) {
    const p = this.p, h = this.putih ? 0 : HITAM, w = this.putih;
    this.tumpuk.push({ m, hak: this.hak, ep: this.ep, s: this.setengah, n: this.nomor });
    p[m.b] = m.pr ? (m.pr | h) : m.x; p[m.a] = 0;
    if (m.tanda === 'e') p[m.b + (w ? -16 : 16)] = 0;
    else if (m.tanda === 'k') { p[m.b - 1] = p[m.b + 1]; p[m.b + 1] = 0; }
    else if (m.tanda === 'q') { p[m.b + 1] = p[m.b - 2]; p[m.b - 2] = 0; }
    if ((m.x & 7) === K) this.raja[w ? 0 : 1] = m.b;
    if (HAK[m.a]) this.hak &= ~HAK[m.a];
    if (HAK[m.b]) this.hak &= ~HAK[m.b];
    this.ep = -1;
    if (m.tanda === 'd') {
      const l = P | (h ^ HITAM);
      if ((!((m.b - 1) & 0x88) && p[m.b - 1] === l) || (!((m.b + 1) & 0x88) && p[m.b + 1] === l)) this.ep = m.b + (w ? -16 : 16);
    }
    this.setengah = (m.x & 7) === P || m.c ? 0 : this.setengah + 1;
    if (!w) this.nomor++;
    this.putih = !w;
  }
  _batal() {
    const u = this.tumpuk.pop(); if (!u) return null;
    const m = u.m, p = this.p; this.putih = !this.putih;
    const w = this.putih;
    p[m.a] = m.x; p[m.b] = m.tanda === 'e' ? 0 : m.c;
    if (m.tanda === 'e') p[m.b + (w ? -16 : 16)] = m.c;
    else if (m.tanda === 'k') { p[m.b + 1] = p[m.b - 1]; p[m.b - 1] = 0; }
    else if (m.tanda === 'q') { p[m.b - 2] = p[m.b + 1]; p[m.b + 1] = 0; }
    if ((m.x & 7) === K) this.raja[w ? 0 : 1] = m.a;
    this.hak = u.hak; this.ep = u.ep; this.setengah = u.s; this.nomor = u.n;
    return m;
  }
  _sah(m) { this._buat(m); const a = !this.diserang(this.raja[this.putih ? 1 : 0], this.putih); this._batal(); return a; }
  _legal(asal, jenis, ke) { return this._semu(asal, jenis, ke).filter(m => this._sah(m)); }

  _san(m) {
    let s;
    if (m.tanda === 'k') s = 'O-O'; else if (m.tanda === 'q') s = 'O-O-O';
    else {
      const t = m.x & 7;
      if (t === P) s = (m.c ? nama(m.a)[0] + 'x' : '') + nama(m.b) + (m.pr ? '=' + HURUF[m.pr].toUpperCase() : '');
      else {
        const lain = this._legal(undefined, t, m.b).filter(o => o.a !== m.a);
        let d = '';
        if (lain.length) {
          const a = nama(m.a);
          if (!lain.some(o => nama(o.a)[0] === a[0])) d = a[0];
          else if (!lain.some(o => nama(o.a)[1] === a[1])) d = a[1];
          else d = a;
        }
        s = HURUF[t].toUpperCase() + d + (m.c ? 'x' : '') + nama(m.b);
      }
    }
    this._buat(m);
    if (this.skak()) s += this._adaLangkah() ? '+' : '#';
    this._batal();
    return s;
  }
  _adaLangkah() { for (const m of this._semu()) if (this._sah(m)) return true; return false; }
  _keluar(m, san) {
    return { dari: nama(m.a), ke: nama(m.b), buah: HURUF[m.x & 7], makan: m.c ? HURUF[m.c & 7] : null, promosi: m.pr ? HURUF[m.pr] : null, tanda: m.tanda, w: !(m.x & HITAM), san: san || this._san(m), uci: nama(m.a) + nama(m.b) + (m.pr ? HURUF[m.pr] : '') };
  }

  langkah(asal) { return this._legal(asal ? idx(asal) : undefined).map(m => this._keluar(m)); }
  tujuan(asal) { return this._legal(idx(asal)).map(m => ({ ke: nama(m.b), makan: !!m.c, promosi: !!m.pr })); }

  _cari(x) {
    if (typeof x === 'object') x = x.dari + x.ke + (x.promosi || '');
    if (/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(x)) {
      const a = idx(x.slice(0, 2)), b = idx(x.slice(2, 4)), pr = x[4] ? KODE[x[4]] : 0;
      return this._legal(a, undefined, b).find(m => m.pr === pr) || null;
    }
    const s = x.replace(/[+#!?]+$/g, '').replace(/[+#]/g, '').replace(/0/g, 'O');
    if (s === 'O-O' || s === 'O-O-O') return this._legal(this.raja[this.putih ? 0 : 1], K).find(m => m.tanda === (s.length === 3 ? 'k' : 'q')) || null;
    const g = /^([KQRBN])?([a-h])?([1-8])?x?([a-h][1-8])(?:=?([QRBN]))?$/.exec(s);
    if (!g) return null;
    const t = g[1] ? KODE[g[1].toLowerCase()] : P, pr = g[5] ? KODE[g[5].toLowerCase()] : 0;
    return this._legal(undefined, t, idx(g[4])).find(m => m.pr === pr && (!g[2] || nama(m.a)[0] === g[2]) && (!g[3] || nama(m.a)[1] === g[3])) || null;
  }
  jalan(x, tanpaSan) {
    const m = this._cari(x); if (!m) return null;
    const k = tanpaSan ? this._keluar(m, '-') : this._keluar(m);
    this._buat(m); this.kunci.push(this._kunci());
    return k;
  }
  batal() { const m = this._batal(); if (m) this.kunci.pop(); return m; }

  mat() { return this.skak() && !this._adaLangkah(); }
  pat() { return !this.skak() && !this._adaLangkah(); }
  kurangBahan() {
    const s = this.semua().filter(x => x.t !== 'k');
    if (!s.length) return true;
    if (s.length === 1) return s[0].t === 'n' || s[0].t === 'b';
    if (s.every(x => x.t === 'b')) { const w = x => (x.s.charCodeAt(0) + x.s.charCodeAt(1)) % 2; return s.every(x => w(x) === w(s[0])); }
    return false;
  }
  ulang3() { const k = this.kunci[this.kunci.length - 1]; let n = 0; for (const x of this.kunci) if (x === k) n++; return n >= 3; }
  remis() { return this.pat() ? 'pat' : this.kurangBahan() ? 'buah tidak cukup' : this.ulang3() ? 'posisi berulang tiga kali' : this.setengah >= 100 ? 'aturan 50 langkah' : null; }
  selesai() { return this.mat() ? 'mat' : this.remis(); }

  /* selisih materi dari sisi putih */
  materi() { let n = 0; for (let i = 0; i < 128; i++) if (!(i & 0x88) && this.p[i]) n += this.p[i] & HITAM ? -NILAI[this.p[i] & 7] : NILAI[this.p[i] & 7]; return n; }
  /* jumlah perwira kedua pihak tanpa pion, untuk menentukan fase */
  perwira() { let n = 0; for (let i = 0; i < 128; i++) if (!(i & 0x88)) { const t = this.p[i] & 7; if (t > 1 && t < 6) n += NILAI[t]; } return n; }
  /* hasil bersih tukar-menukar di petak tujuan, dari sisi yang jalan */
  tukar(uci) {
    const m = this._cari(uci); if (!m) return -99;
    const g = (m.c ? NILAI[m.c & 7] : 0) + (m.pr ? NILAI[m.pr] - 1 : 0);
    this._buat(m);
    let terbaik = 0;
    const balas = this._legal(undefined, undefined, m.b).sort((a, b) => NILAI[a.x & 7] - NILAI[b.x & 7]);
    if (balas.length) { const r = balas[0]; terbaik = Math.max(0, this.tukar(nama(r.a) + nama(r.b) + (r.pr ? HURUF[r.pr] : ''))); }
    this._batal();
    return g - terbaik;
  }
  salin() { const c = new Catur(this.fen()); return c; }

  /* uci[] menjadi SAN[] dari posisi ini */
  uciKeSan(daftar) { const c = this.salin(), o = []; for (const u of daftar) { const m = c.jalan(u); if (!m) break; o.push(m.san); } return o; }
}

/* ---------- PGN ---------- */
function jamKeDetik(s) { const b = s.split(':').map(Number); return b.length === 3 ? b[0] * 3600 + b[1] * 60 + b[2] : b.length === 2 ? b[0] * 60 + b[1] : b[0]; }

function bacaPGN(teks) {
  const tag = {}; let m; const rt = /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm;
  while ((m = rt.exec(teks))) tag[m[1]] = m[2].replace(/\\(.)/g, '$1');
  const isi = teks.replace(rt, ' ');
  const lk = []; let hasil = '*', i = 0;
  const n = isi.length;
  while (i < n) {
    const c = isi[i];
    if (c === '{') {
      const j = isi.indexOf('}', i); const k = isi.slice(i + 1, j < 0 ? n : j);
      if (lk.length) {
        const q = /\[%clk\s+([\d:.]+)\]/.exec(k); if (q) lk[lk.length - 1].jam = jamKeDetik(q[1]);
        const e = /\[%eval\s+(#?-?[\d.]+)/.exec(k); if (e) lk[lk.length - 1].ev = e[1];
      }
      i = j < 0 ? n : j + 1;
    } else if (c === ';') { const j = isi.indexOf('\n', i); i = j < 0 ? n : j + 1; }
    else if (c === '(') { let d = 1; i++; while (i < n && d) { if (isi[i] === '(') d++; else if (isi[i] === ')') d--; else if (isi[i] === '{') { const j = isi.indexOf('}', i); i = j < 0 ? n : j; } i++; } }
    else if (/\s/.test(c)) i++;
    else {
      let j = i; while (j < n && !/[\s{(;]/.test(isi[j])) j++;
      let t = isi.slice(i, j); i = j === i ? i + 1 : j;
      if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(t)) { hasil = t; continue; }
      if (t[0] === '$') continue;
      t = t.replace(/^\d+\.+/, '');
      if (t && /^[KQRBNa-hO0]/.test(t)) lk.push({ san: t.replace(/[!?]+$/, '') });
    }
  }
  return { tag, langkah: lk, hasil: tag.Result || hasil };
}
function pisahPGN(teks) {
  const t = teks.replace(/\r/g, ''); const p = t.split(/\n(?=\[Event )/).map(x => x.trim()).filter(x => /\[\w+ "/.test(x));
  return p;
}

/* ---------- Notasi Indonesia: R raja, M menteri, B benteng, G gajah, K kuda ---------- */
const ID = { K: 'R', Q: 'M', R: 'B', B: 'G', N: 'K' };
const notasi = { bahasa: 'id' };
function tulis(san) {
  if (!san || notasi.bahasa !== 'id') return san;
  if (san[0] === 'O') return san.replace(/O/g, '0');
  return san.replace(/^([KQRBN])/, (_, a) => ID[a]).replace(/=([QRBN])/, (_, a) => '=' + ID[a]);
}
const NAMA_BUAH = { p: 'pion', n: 'kuda', b: 'gajah', r: 'benteng', q: 'menteri', k: 'raja' };

root.Catur = Catur;
root.PGN = { baca: bacaPGN, pisah: pisahPGN, detik: jamKeDetik };
root.Notasi = { tulis, atur: b => { notasi.bahasa = b; }, get bahasa() { return notasi.bahasa; }, NAMA_BUAH, NILAI: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 } };
Catur.AWAL = AWAL;
if (typeof module !== 'undefined' && module.exports) module.exports = { Catur, PGN: root.PGN, Notasi: root.Notasi };
})(typeof window !== 'undefined' ? window : globalThis);
