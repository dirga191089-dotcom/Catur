/* simpan.js: semua data aplikasi disimpan sebagai pasangan kunci dan isi bercap waktu.
   Lapisan 1: IndexedDB di perangkat ini. Lapisan 2 (bila ada): basis data halaman Claude,
   atau Google Apps Script milik sendiri untuk menyamakan laptop dan ponsel.

   Tiap catatan menyimpan { v: isi, t: kapan diubah, kt: t terakhir yang sudah sama dengan awan }.
   Kalau kt berbeda dari t, perubahannya belum terkirim ("kotor"). Kalau dua perangkat sama-sama
   mengubah, isinya digabung per hari atau per soal, jadi latihan di ponsel tidak menghapus latihan di laptop. */
(function (root) {
'use strict';
const peta = new Map();          // k -> {v, t, kt}
const pendengar = new Set();
let idb = null, awan = null, status = { mode: 'lokal', ket: 'Tersimpan di perangkat ini' };
const antre = new Set(); let menulis = false;

const kabar = (k, asal) => pendengar.forEach(f => { try { f(k, asal); } catch (e) { console.error(e); } });
const sendiriSaja = k => k === 'gs' || k === 'perangkat';      // hanya berlaku di perangkat ini
const kotor = x => x.kt !== x.t;
const klon = v => v === undefined || v === null ? null : JSON.parse(JSON.stringify(v));

/* ---------- IndexedDB ---------- */
function bukaIDB() {
  return new Promise(r => {
    let q; try { q = indexedDB.open('pantau-catur', 1); } catch (e) { return r(null); }
    q.onupgradeneeded = () => q.result.createObjectStore('kv', { keyPath: 'k' });
    q.onsuccess = () => r(q.result); q.onerror = () => r(null); q.onblocked = () => r(null);
    setTimeout(() => r(null), 4000);
  });
}
function idbSemua() {
  return new Promise(r => {
    if (!idb) return r([]);
    try { const q = idb.transaction('kv').objectStore('kv').getAll(); q.onsuccess = () => r(q.result || []); q.onerror = () => r([]); } catch (e) { r([]); }
  });
}
function idbTulis(k) {
  const x = peta.get(k);
  if (!idb) { try { if (!k.startsWith('arsip-')) localStorage.setItem('pc:' + k, JSON.stringify(x)); } catch (e) { /* penuh atau diblokir */ } return; }
  try { idb.transaction('kv', 'readwrite').objectStore('kv').put({ k, v: x.v, t: x.t, kt: x.kt }); } catch (e) { console.warn('IndexedDB', e); }
}

/* ---------- menggabung dua versi yang sama-sama berubah ---------- */
const gabungKunci = (l, b, pilih) => { const o = Object.assign({}, l); for (const k in b) o[k] = k in o ? pilih(o[k], b[k]) : b[k]; return o; };
function gabung(k, sini, sana) {
  const [lama, baru] = sini.t >= sana.t ? [sana, sini] : [sini, sana], L = lama.v, B = baru.v, awal = k.split('-')[0];
  if (awal === 'anak') return sini.kt === undefined ? sana.v : B;             // profil yang baru dibuat di sini kalah dari yang sudah lama dipakai
  if (L === null || B === null || typeof L !== 'object' || typeof B !== 'object') return B;
  const banyak = (a, b) => (b.n || 0) >= (a.n || 0) ? b : a, ada = (b, a) => b !== undefined ? b : a;
  switch (awal) {
    case 'log': return gabungKunci(L, B, (a, b) => { const o = Object.assign({}, a, b, { s: Object.assign({}, a.s, b.s) }); for (const z of ['c', 'w']) if (ada(b[z], a[z]) !== undefined) o[z] = ada(b[z], a[z]); return o; });
    case 'lat': return gabungKunci(L, B, (a, b) => gabungKunci(a, b, banyak));
    case 'srs': return gabungKunci(L, B, (a, b) => b[2] >= a[2] ? b : a);
    case 'akhir': case 'buka': case 'model': return gabungKunci(L, B, (a, b) => { const x = Object.assign({}, banyak(a, b)); if (a.lulus || b.lulus) x.lulus = true; if (a.p !== undefined) x.p = Math.max(a.p, b.p || 0); return x; });
    case 'uji': case 'pz': return Object.assign({}, L, B);
    case 'koor': return (L.maks || 0) > (B.maks || 0) ? L : B;
    case 'rs': return banyak(L, B);
    case 'arsip': return (L.g || []).length > (B.g || []).length ? L : B;
    default: return B;
  }
}
/* menerima satu catatan dari awan; hasilnya true bila isi di sini berubah */
function terima(k, v, t) {
  const a = peta.get(k), d = { v: klon(v), t: t || 0 };
  if (!a) { peta.set(k, { v: d.v, t: d.t, kt: d.t }); idbTulis(k); return true; }
  if (a.t === d.t) { if (kotor(a)) { a.kt = a.t; idbTulis(k); } return false; }
  if (!kotor(a)) { if (d.t < a.t) return false; peta.set(k, { v: d.v, t: d.t, kt: d.t }); idbTulis(k); return true; }
  const g = gabung(k, a, d), sama = JSON.stringify(g) === JSON.stringify(d.v);
  peta.set(k, sama ? { v: d.v, t: d.t, kt: d.t } : { v: g, t: Math.max(a.t, d.t) + 1, kt: d.t }); idbTulis(k); if (!sama && awan) { antre.add(k); kuras(); }
  return JSON.stringify(g) !== JSON.stringify(a.v);
}
const beres = (k, t) => { const x = peta.get(k); if (x) { x.kt = t; idbTulis(k); } };

/* ---------- basis data halaman Claude ---------- */
const idDok = k => k.replace(/[^A-Za-z0-9_\-.~:@+]/g, '_');
/* hasil: 'ok' tersambung, 'lama' belum menjawab dalam 10 detik (tetap ditunggu), 'tidak' tidak tersedia */
async function sambungClaude() {
  for (let i = 0; i < 20 && !(root.claude && root.claude.use); i++) await new Promise(r => setTimeout(r, 150));
  if (!root.claude || !root.claude.use) { atur('claude', 'Penyimpanan Claude tidak tersedia. Perubahan hanya ada di perangkat ini.'); return 'tidak'; }
  const kerja = sambungAwan(), batas = new Promise(r => setTimeout(() => r('lama'), 10000)), h = await Promise.race([kerja, batas]);
  if (h === 'lama' && !awan) atur('claude', 'Penyimpanan Claude belum menjawab. Perubahan disimpan di perangkat ini dulu.');
  return h;
}
async function sambungAwan() {
  let db = null; try { db = await root.claude.use('db'); } catch (e) { /* tidak tersedia */ }
  if (!db) { atur('claude', 'Penyimpanan Claude tidak tersedia di tampilan ini. Perubahan hanya ada di perangkat ini.'); return 'tidak'; }
  const kol = db.collection('kv'); let pertama = true;
  return new Promise(selesai => {
    kol.onSnapshot(s => {
      const pasti = !(s.metadata && s.metadata.fromCache);
      if (pertama && !pasti) return;                                            // tunggu jawaban pasti sebelum menggabung
      for (const d0 of pertama ? s.docs : s.docChanges().filter(c => c.type !== 'removed').map(c => c.doc)) {
        const d = d0.data(); if (!d || typeof d.k !== 'string' || sendiriSaja(d.k)) continue;
        if (terima(d.k, d.v, d.t) && !pertama) kabar(d.k, 'awan');
      }
      if (pertama) {
        pertama = false; awan = { tulis: (k, x) => kol.doc(idDok(k)).set({ k, v: x.v === undefined ? null : x.v, t: x.t }) };
        for (const [k, x] of peta) if (!sendiriSaja(k) && kotor(x)) antre.add(k);
        atur('claude', 'Tersimpan di akun Claude Anda, sama di laptop dan ponsel'); kuras(); kabar('*', 'awan'); selesai('ok');
      }
    }, e => { awan = null; atur('claude', 'Penyimpanan Claude terputus. Perubahan disimpan di perangkat ini.'); console.warn('db', e); selesai('tidak'); });
  });
}
async function kuras() {
  if (menulis || !awan) return; menulis = true;
  while (antre.size && awan) {
    const k = antre.values().next().value, x = peta.get(k); antre.delete(k); if (!x || !kotor(x)) continue; const t = x.t;
    try { await awan.tulis(k, x); beres(k, t); }
    catch (e) {
      if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { antre.add(k); await new Promise(r => setTimeout(r, 2500 + Math.random() * 1500)); }
      else { console.warn('gagal menyimpan ke awan', k, e); if (e && e.code === 'quota_exceeded') atur('claude', 'Penyimpanan Claude penuh. Perubahan baru hanya ada di perangkat ini.'); }
    }
  }
  menulis = false;
}

/* ---------- Google Apps Script milik sendiri (opsional) ----------
   Selalu ambil dulu, gabungkan, baru kirim yang kotor. */
let gsTunda = 0, gsJalan = false, gsLagi = false;
const gsAtur = () => { const x = peta.get('gs'); return x && x.v && x.v.url ? x.v : null; };
const gsLewati = k => sendiriSaja(k) || k.startsWith('arsip-');                 // partai diambil sendiri oleh tiap perangkat
const gsTulis = v => { peta.set('gs', { v, t: Date.now() }); idbTulis('gs'); };
async function gsMinta(g, sejak, data) {
  let r, j; try { r = await fetch(g.url, { method: 'POST', body: JSON.stringify({ kunci: g.kunci, sejak, data }) }); } catch (e) { throw new Error('Alamatnya tidak bisa dihubungi'); }
  try { j = await r.json(); } catch (e) { throw new Error('Jawabannya bukan dari Kode.gs. Cek akses Web App: Siapa saja'); }
  if (!j.ok) throw new Error(j.pesan || 'Ditolak'); return j;
}
async function sinkronGS() {
  const g = gsAtur(); if (!g) return null; if (gsJalan) { gsLagi = true; return null; } gsJalan = true;
  try {
    const j = await gsMinta(g, g.sejak || 0, []); let n = 0;
    for (const d of j.data || []) if (!gsLewati(d.k) && terima(d.k, d.v, d.t)) n++;
    const kirim = [...peta].filter(([k, x]) => !gsLewati(k) && kotor(x)).map(([k, x]) => ({ k, v: x.v, t: x.t }));
    for (let i = 0; i < kirim.length; i += 60) { const p = kirim.slice(i, i + 60); await gsMinta(g, j.waktu + 1e9, p); p.forEach(d => beres(d.k, d.t)); }
    if (gsAtur()) gsTulis(Object.assign({}, gsAtur(), { sejak: j.waktu, terakhir: Date.now(), galat: null }));
    atur('gs', 'Tersambung ke Google Sheet Anda'); if (n) kabar('*', 'gs');
    return { ok: true, terima: n, kirim: kirim.length };
  } catch (e) {
    const p = String(e.message || e); if (gsAtur()) gsTulis(Object.assign({}, gsAtur(), { galat: p })); atur('gs', 'Sinkronisasi gagal: ' + p); return { ok: false, pesan: p };
  } finally { gsJalan = false; if (gsLagi) { gsLagi = false; jadwalGS(); } }
}
/* sambungan baru: anggap semua catatan di sini belum pernah dikirim. Kalau gagal, pengaturan lama kembali. */
async function sambungGS(url, kunci) {
  const lama = gsAtur(), kt = new Map([...peta].map(([k, x]) => [k, x.kt])); gsTulis({ url, kunci, sejak: 0 });
  for (const [k, x] of peta) if (!gsLewati(k)) x.kt = undefined;
  const r = await sinkronGS();
  if (!r || !r.ok) { for (const [k, x] of peta) if (x.kt === undefined) x.kt = kt.get(k); gsTulis(lama); atur(lama ? 'gs' : 'lokal', lama ? 'Tersambung ke Google Sheet Anda' : 'Tersimpan di perangkat ini'); }
  return r;
}
function jadwalGS() { if (!gsAtur()) return; clearTimeout(gsTunda); gsTunda = setTimeout(sinkronGS, 3500); }

function atur(mode, ket) { status = { mode, ket }; kabar('#status', 'lokal'); }

/* ---------- antarmuka ---------- */
const Simpan = {
  async siap() {
    idb = await bukaIDB();
    if (idb) for (const x of await idbSemua()) peta.set(x.k, { v: x.v, t: x.t || 0, kt: x.kt });
    else try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('pc:')) peta.set(k.slice(3), JSON.parse(localStorage.getItem(k))); } } catch (e) { /* diblokir */ }
    if (gsAtur()) { atur('gs', 'Tersambung ke Google Sheet Anda'); setTimeout(sinkronGS, 1200); }
    document.addEventListener('visibilitychange', () => { if (gsAtur() && document.visibilityState === 'visible') sinkronGS(); });
  },
  sambung: sambungClaude, sambungGS, sinkronGS, gabung,
  ambil(k, bawaan) { const x = peta.get(k); return x && x.v !== null && x.v !== undefined ? x.v : bawaan; },
  taruh(k, v) {
    const a = peta.get(k); peta.set(k, { v, t: Math.max(Date.now(), a ? a.t + 1 : 0), kt: a ? a.kt : undefined }); idbTulis(k);
    if (!sendiriSaja(k)) { if (awan) { antre.add(k); kuras(); } else if (!gsLewati(k)) jadwalGS(); } kabar(k, 'lokal'); return v;
  },
  hapus(k) { Simpan.taruh(k, null); },
  daftar(awalan) { const o = []; for (const [k, x] of peta) if (k.startsWith(awalan) && x.v !== null && x.v !== undefined) o.push(k); return o; },
  dengar(f) { pendengar.add(f); return () => pendengar.delete(f); },
  get status() { return status; },
  ekspor() { const o = {}; for (const [k, x] of peta) if (k !== 'gs' && x.v !== null && x.v !== undefined) o[k] = { v: x.v, t: x.t }; return { aplikasi: 'pantau-catur', versi: 1, dibuat: new Date().toISOString(), data: o }; },
  impor(o) {
    if (!o || o.aplikasi !== 'pantau-catur' || !o.data) throw new Error('Ini bukan berkas cadangan Pantau Catur.'); let n = 0;
    for (const k in o.data) {
      const x = o.data[k], a = peta.get(k); if (!x || typeof x.t !== 'number' || k === 'gs') continue;
      if (!a || a.v === null || x.t >= a.t) { peta.set(k, { v: x.v, t: a ? Math.max(x.t, a.t + 1) : x.t, kt: a ? a.kt : undefined }); idbTulis(k); if (awan && !sendiriSaja(k)) antre.add(k); n++; }
    }
    kuras(); jadwalGS(); kabar('*', 'impor'); return n;
  }
};
root.Simpan = Simpan;
})(window);
