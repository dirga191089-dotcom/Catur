/* mesin.js: Stockfish 10 berjalan di Web Worker, jadi analisis terjadi di perangkat ini
   dan tidak ada partai yang dikirim ke mana pun. */
(function (root) {
'use strict';
const { Catur, Notasi } = root;
let kerja = null, janji = null, gagal = null, aktif = null; const antre = [];
const dasar = (document.currentScript && document.currentScript.src || '').replace(/js\/mesin\.js.*$/, '');

function muatSumber() {
  if (root.SF_SRC) return Promise.resolve();
  return new Promise((r, x) => { const s = document.createElement('script'); s.src = dasar + 'vendor/stockfish-sumber.js'; s.onload = r; s.onerror = () => x(new Error('Berkas mesin catur tidak ditemukan')); document.head.appendChild(s); });
}
function siap() {
  if (janji) return janji;
  janji = muatSumber().then(() => new Promise((r, x) => {
    const url = URL.createObjectURL(new Blob([root.SF_SRC], { type: 'text/javascript' }));
    kerja = new Worker(url); const batas = setTimeout(() => x(new Error('Mesin catur tidak menjawab')), 30000);
    kerja.onerror = e => { clearTimeout(batas); x(new Error(e.message || 'Mesin catur gagal berjalan')); };
    kerja.onmessage = e => { const l = typeof e.data === 'string' ? e.data : ''; if (l === 'uciok') { kirim('setoption name Hash value 16'); kirim('isready'); } else if (l === 'readyok') { clearTimeout(batas); kerja.onmessage = terima; r(); } };
    kirim('uci');
  })).catch(e => { gagal = e; janji = null; throw e; });
  return janji;
}
const kirim = s => kerja && kerja.postMessage(s);

function terima(e) {
  const l = typeof e.data === 'string' ? e.data : (e.data && e.data.data) || ''; if (!aktif) return;
  if (l.startsWith('info ') && l.includes(' pv ')) {
    const d = +(/ depth (\d+)/.exec(l) || [0, 0])[1], k = +(/ multipv (\d+)/.exec(l) || [0, 1])[1], s = / score (cp|mate) (-?\d+)/.exec(l), pv = / pv (.+)$/.exec(l);
    if (s && pv && !/ (lower|upper)bound/.test(l)) { aktif.h[k - 1] = { d, cp: s[1] === 'cp' ? +s[2] : null, mat: s[1] === 'mate' ? +s[2] : null, pv: pv[1].trim().split(/\s+/) }; if (aktif.maju) aktif.maju(aktif.h); }
  } else if (l.startsWith('bestmove')) { const a = aktif; aktif = null; a.r({ baris: a.h.filter(Boolean), terbaik: (l.split(' ')[1] || '').replace('(none)', '') }); lanjut(); }
}
let skillKini = null, pvKini = null;
function lanjut() {
  if (aktif || !antre.length) return;
  antre.sort((a, b) => b.p - a.p || a.no - b.no); const t = antre.shift(); aktif = { h: [], r: t.r, maju: t.maju, tanda: t.tanda };
  const sk = t.skill === undefined ? 20 : t.skill, mp = t.mpv || 1;
  if (sk !== skillKini) { kirim('setoption name Skill Level value ' + sk); skillKini = sk; }
  if (mp !== pvKini) { kirim('setoption name MultiPV value ' + mp); pvKini = mp; }
  kirim('position fen ' + t.fen); kirim('go depth ' + t.d + (t.ms ? ' movetime ' + t.ms : ''));
}
let no = 0;
async function tugas(o) { await siap(); return new Promise(r => { antre.push(Object.assign({ p: 1, no: no++, r }, o)); lanjut(); }); }
function batal(tanda) { for (let i = antre.length - 1; i >= 0; i--) if (!tanda || antre[i].tanda === tanda) { antre[i].r(null); antre.splice(i, 1); } if (aktif && (!tanda || aktif.tanda === tanda)) kirim('stop'); }

/* nilai posisi dari pihak yang jalan */
const nilai = (fen, o) => tugas(Object.assign({ fen, d: 12 }, o)).then(x => x && x.baris);
const TINGKAT = [null, [0, 1], [2, 2], [4, 3], [7, 4], [10, 6], [14, 8], [17, 11], [20, 15]];
const main = (fen, t, tanda) => tugas({ fen, d: TINGKAT[t][1], skill: TINGKAT[t][0], p: 3, ms: 1500, tanda }).then(x => x && x.terbaik);

/* ---------- peluang menang menurut tingkat pemain ----------
   Lawan setingkat 1.000 tidak menuntaskan keunggulan seperti pemain 2.200, jadi kurvanya lebih landai. */
const kurva = r => Math.min(.00368, Math.max(.0022, .0022 + ((r || 1000) - 800) / 1200 * .0015));
const angka = b => b.mat !== null ? (b.mat > 0 ? 10000 - b.mat : -10000 - b.mat) : b.cp;
const peluang = (cp, k) => cp > 9000 ? 99.5 : cp < -9000 ? .5 : 100 / (1 + Math.exp(-k * cp));
const ambang = k => ({ besar: 50 - 100 / (1 + Math.exp(k * 250)), salah: 50 - 100 / (1 + Math.exp(k * 130)), kurang: 50 - 100 / (1 + Math.exp(k * 70)) });
const teksNilai = (cp, putih) => { const x = putih ? cp : -cp; if (Math.abs(x) > 9000) return (x > 0 ? '+' : '-') + 'M' + (10000 - Math.abs(x)); return (x > 0 ? '+' : x < 0 ? '-' : '') + (Math.abs(x) / 100).toFixed(1).replace('.', ','); };

/* ---------- analisis satu partai ---------- */
function jenisSalah(c0, uci, balasan, terbaik, cpSblm, cpSsdh, untungDariLawan) {
  if (cpSsdh < -9000 && cpSblm > -9000) return 'matkena';
  if (cpSblm > 9990 && cpSsdh < 9000) return 'matlewat';
  const c1 = c0.salin(); c1.jalan(uci, true);
  if (balasan && balasan.length) {
    const g = c1.tukar(balasan[0]), makan = c1.isi(balasan[0].slice(2, 4));
    if (makan && g >= 2) return untungDariLawan ? 'lewat' : 'hilang';
    const m0 = c1.materi() * (c0.putih ? 1 : -1), z = c1.salin(); for (const u of balasan.slice(0, 5)) if (!z.jalan(u, true)) break;
    if (m0 - z.materi() * (c0.putih ? 1 : -1) >= 2) return untungDariLawan ? 'lewat' : 'taktik';
  }
  if (untungDariLawan) return 'lewat';
  if (terbaik && terbaik.length && c0.isi(terbaik[0].slice(2, 4)) && c0.tukar(terbaik[0]) >= 2) return 'lewat';
  return 'posisi';
}

async function analisis(g, o) {
  o = Object.assign({ d: 12, ms: 700, maju: () => {}, tanda: 'analisis' }, o); await siap();
  const c = new Catur(), san = g.s.split(' '), pos = [{ fen: c.fen() }], k = kurva(g.ra), T = ambang(k);
  for (const s of san) { const m = c.jalan(s, true); if (!m) break; pos.push({ fen: c.fen(), uci: m.uci, san: s, w: m.w }); }
  const v = new Array(pos.length).fill(null), pv = [], akhir = new Catur(pos[pos.length - 1].fen).selesai();
  for (let i = 0; i < pos.length; i++) {
    if (o.henti && o.henti()) return null;
    if (i === pos.length - 1 && akhir) { v[i] = akhir === 'mat' ? (pos[i].fen.split(' ')[1] === 'w' ? -10000 : 10000) : 0; continue; }
    const b = await nilai(pos[i].fen, { d: i < 6 ? Math.min(10, o.d) : o.d, ms: o.ms, p: 0, tanda: o.tanda }); if (!b) return null;
    if (b[0]) { v[i] = angka(b[0]) * (pos[i].fen.split(' ')[1] === 'w' ? 1 : -1); pv[i] = b[0].pv; } else v[i] = i ? v[i - 1] : 0;
    o.maju((i + 1) / pos.length);
  }
  const km = [], ring = { besar: 0, salah: 0, kurang: 0, fase: { buka: 0, tengah: 0, akhir: 0 } }, ak = [], sisi = g.w ? 1 : -1, det = g.c && g.d ? root.Stat.rinci(g).waktu : null;
  for (let i = 1; i < pos.length; i++) {
    if (pos[i].w !== !!g.w) continue;
    const a = peluang(v[i - 1] * sisi, k), z = peluang(v[i] * sisi, k), l = Math.max(0, a - z);
    ak.push(Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * l) - 3.1669)));
    const berat = l >= T.besar ? 3 : l >= T.salah ? 2 : l >= T.kurang ? 1 : 0; if (!berat || (pv[i - 1] && pv[i - 1][0] === pos[i].uci)) continue;
    if (berat === 1) { ring.kurang++; continue; }
    const c0 = new Catur(pos[i - 1].fen), hadiah = i >= 2 && peluang(v[i - 1] * sisi, k) - peluang(v[i - 2] * sisi, k) >= T.salah, no = Math.ceil(i / 2);
    const fase = no <= 10 ? 'buka' : c0.perwira() <= 24 ? 'akhir' : 'tengah'; ring.fase[fase]++; ring[berat === 3 ? 'besar' : 'salah']++;
    const ke = Math.floor((i - 1) / 2);
    km.push({ p: i, no, b: berat, j: jenisSalah(c0, pos[i].uci, pv[i], pv[i - 1], v[i - 1] * sisi, v[i] * sisi, hadiah), l: Math.round(l), f: pos[i - 1].fen, m: pos[i].san, u: pos[i].uci, pv: (pv[i - 1] || []).slice(0, 7), bl: (pv[i] || []).slice(0, 6), a: v[i - 1], z: v[i], dt: det && det[ke] !== undefined ? Math.round(det[ke]) : null, fase });
  }
  ring.akurasi = ak.length ? Math.round(ak.reduce((x, y) => x + y, 0) / ak.length * 10) / 10 : null; ring.n = ak.length;
  return { d: o.d, t: Date.now(), v: v.map(x => Math.max(-10000, Math.min(10000, Math.round(x)))), km, ring };
}

/* ---------- penjelasan dengan kalimat ---------- */
const N = s => Notasi.tulis(s), B = Notasi.NAMA_BUAH;
function jelaskan(m) {
  const c = new Catur(m.f), c1 = c.salin(); const mv = c1.jalan(m.u), bl = c1.uciKeSan(m.bl), pv = c.uciKeSan(m.pv), t = m.bl[0], kena = t ? c1.isi(t.slice(2, 4)) : null, o = [];
  if (m.j === 'matkena') o.push('Setelah ini lawan bisa memaksa mat, mulai dengan ' + N(bl[0]) + '.');
  else if (m.j === 'matlewat') o.push('Kamu punya mat paksa di sini: ' + pv.map(N).join(' ') + '.');
  else if (m.j === 'hilang' && kena) o.push(kena && t.slice(2, 4) === mv.ke ? kapital(B[mv.promosi || mv.buah]) + ' masuk ke ' + mv.ke + ', petak yang bisa dimakan lawan: ' + N(bl[0]) + '.' : kapital(B[kena.t]) + ' di ' + t.slice(2, 4) + ' ditinggal tanpa cukup penjaga: ' + N(bl[0]) + '.');
  else if (m.j === 'taktik') o.push('Ini memberi lawan taktik yang memenangkan materi: ' + bl.slice(0, 3).map(N).join(' ') + '.');
  else if (m.j === 'lewat') o.push('Langkah lawan sebelumnya memberi peluang dan tidak diambil.');
  else o.push('Tidak ada buah yang langsung hilang, tetapi posisimu memburuk.');
  if (m.j !== 'matlewat' && pv.length) o.push('Lebih baik ' + N(pv[0]) + (pv.length > 2 ? ', misalnya ' + pv.slice(0, 5).map(N).join(' ') : '') + '.');
  if (m.dt !== null && m.dt !== undefined) o.push(m.dt < 8 ? 'Dimainkan hanya dalam ' + m.dt + ' detik.' : m.dt > 45 ? 'Kamu berpikir ' + m.dt + ' detik, jadi ini soal cara menghitung, bukan terburu-buru.' : '');
  return o.filter(Boolean).join(' ');
}
const kapital = s => s.charAt(0).toUpperCase() + s.slice(1);
const NAMA_SALAH = { hilang: 'Buah gratis', taktik: 'Kena taktik', lewat: 'Peluang terlewat', matkena: 'Kena mat', matlewat: 'Mat terlewat', posisi: 'Posisi memburuk' };


/* ---------- ulasan satu partai: jalannya, momen terpenting, dan satu pelajaran ---------- */
const ATURAN = {
  hilang: 'Sebelum jalan, sebutkan buahmu yang tidak dijaga.', taktik: 'Sebelum jalan, cek semua skak dan semua makan milik lawan.', lewat: 'Setelah lawan jalan, tanya dulu: apa yang ia tinggalkan?',
  matkena: 'Kalau rajamu terbuka, cek semua skak lawan sebelum jalan.', matlewat: 'Saat raja lawan terbuka, hitung semua skak sampai habis.', posisi: 'Bandingkan dua langkah kandidat sebelum memilih.'
};
/* jenis kesalahan terbanyak, kesalahan besar dihitung lebih berat */
function pola(km) { const o = {}; for (const m of km) o[m.j] = (o[m.j] || 0) + m.b + m.l / 100; const j = Object.keys(o).sort((a, b) => o[b] - o[a])[0]; return j ? { j, n: km.filter(m => m.j === j).length, dari: km.length } : null; }
const cepat = km => { const t = km.filter(m => m.dt !== null && m.dt !== undefined); return { n: t.filter(m => m.dt < 8).length, dari: t.length }; };
function ulas(g, x) {
  const sisi = g.w ? 1 : -1, s = x.v.map(v => v * sisi), n = s.length, z = s[n - 1], L = 150, no = i => Math.max(1, Math.ceil(i / 2));
  const sejak = f => { let i = n; while (i > 0 && f(s[i - 1])) i--; return i < n ? i : null; }, unggul = sejak(v => v >= L), kalah = sejak(v => v <= -L);
  const puncak = (dari, arah) => { let i = 0; for (let k = 1; k < dari; k++) if (s[k] * arah > s[i] * arah) i = k; return i; };
  const besar = v => { const a = Math.abs(v); return a > 9000 ? 'ada mat paksa' : a >= 1000 ? 'telak' : 'sekitar ' + Math.round(a / 100) + ' poin'; };
  const o = [];
  if (g.h === 1) {
    if (g.a === 'timeout' && z <= -L) o.push('Menang karena waktu lawan habis, padahal posisinya sedang tertinggal ' + besar(z) + '.');
    else if (unggul !== null) { const b = puncak(unggul, -1); if (s[b] <= -L) o.push('Sempat tertinggal ' + (Math.abs(s[b]) > 9000 ? 'dan terancam mat' : besar(s[b])) + ' di langkah ' + no(b) + ', lalu berbalik.'); o.push('Unggul terus sejak langkah ' + no(unggul) + '.'); }
    else o.push('Menang dari posisi yang masih seimbang.');
  } else if (g.h === 0) {
    if (g.a === 'timeout' && z >= L) o.push('Kalah karena waktu habis, padahal sedang unggul ' + besar(z) + '.');
    else if (kalah !== null) { const b = puncak(kalah, 1); if (s[b] >= L) o.push('Sempat unggul' + (s[b] > 9000 ? ' dan punya mat paksa' : ' ' + besar(s[b])) + ' di langkah ' + no(b) + ', lalu lepas.'); o.push('Tertinggal terus sejak langkah ' + no(kalah) + '.'); }
    else o.push(g.a === 'timeout' ? 'Kalah karena waktu habis di posisi yang masih seimbang.' : 'Kalah dari posisi yang menurut mesin belum kalah.');
  } else { const a = puncak(n, 1), b = puncak(n, -1); o.push(s[a] >= 300 ? 'Remis, padahal sempat unggul' + (s[a] > 9000 ? ' dan punya mat paksa' : ' ' + besar(s[a])) + ' di langkah ' + no(a) + '.' : s[b] <= -300 ? 'Remis setelah sempat tertinggal ' + (s[b] < -9000 ? 'dan terancam mat' : besar(s[b])) + ' di langkah ' + no(b) + '.' : 'Seimbang hampir sepanjang partai.'); }
  const p = pola(x.km), c = cepat(x.km);
  return { cerita: o.join(' '), momen: x.km.slice().sort((a, b) => b.l - a.l).slice(0, 3).sort((a, b) => a.p - b.p), pelajaran: !p ? 'Tidak ada kesalahan berarti. Ulangi cara berpikir yang sama.' : c.n >= 2 && c.n * 2 >= c.dari ? c.n + ' dari ' + c.dari + ' kesalahan dimainkan di bawah 8 detik. Pakai waktunya. ' + ATURAN[p.j] : ATURAN[p.j] };
}

root.Mesin = { ATURAN, pola, cepat, ulas, siap, nilai, main, batal, analisis, jelaskan, peluang, kurva, ambang, angka, teksNilai, NAMA_SALAH, TINGKAT, get gagal() { return gagal; }, get jalan() { return !!kerja; } };
})(window);
