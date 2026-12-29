/* simpan.js: semua data aplikasi disimpan sebagai pasangan kunci dan isi bercap waktu.
   Lapisan 1: IndexedDB di perangkat ini. Lapisan 2 di halaman Claude: basis data halaman itu.
   Google Spreadsheet milik sendiri diurus sinkron.js.

   Tiap catatan menyimpan { v: isi, t: kapan diubah, kt, ks }. kt adalah t terakhir yang sudah sama dengan
   awan (basis data Claude, atau spreadsheet lewat Apps Script), ks sama untuk spreadsheet lewat konektor.
   Kalau penanda itu berbeda dari t, perubahannya belum terkirim. Kalau dua perangkat sama-sama mengubah,
   isinya digabung per hari atau per soal, jadi latihan di ponsel tidak menghapus latihan di laptop. */
(function (root) {
'use strict';
const peta = new Map();          // k -> {v, t, kt, ks}
const pendengar = new Set();
let idb = null, awan = null, status = { mode: 'lokal', ket: 'Tersimpan di perangkat ini' };
const antre = new Set(); let menulis = false;

const kabar = (k, asal) => pendengar.forEach(f => { try { f(k, asal); } catch (e) { console.error(e); } });
const sendiriSaja = k => k === 'gs' || k === 'perangkat';      // hanya berlaku di perangkat ini
const diAmbilLagi = k => k.startsWith('arsip-');               // besar, dan selalu bisa diambil lagi dari spreadsheet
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
  try { idb.transaction('kv', 'readwrite').objectStore('kv').put({ k, v: x.v, t: x.t, kt: x.kt, ks: x.ks }); } catch (e) { console.warn('IndexedDB', e); }
}

/* ---------- menggabung dua versi yang sama-sama berubah ---------- */
const gabungKunci = (l, b, pilih) => { const o = Object.assign({}, l); for (const k in b) o[k] = k in o ? pilih(o[k], b[k]) : b[k]; return o; };
function gabung(k, sini, sana, f) {
  const [lama, baru] = sini.t >= sana.t ? [sana, sini] : [sini, sana], L = lama.v, B = baru.v, awal = k.split('-')[0];
  if (awal === 'anak') return sini[f || 'kt'] === undefined && sana.v ? sana.v : B;   // profil yang baru dibuat di sini kalah dari yang sudah lama dipakai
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
    case 'arsip': { const a = (sini.v.g || []), b = (sana.v.g || []); return a.length !== b.length ? (a.length > b.length ? sini.v : sana.v) : (sini.v.w || 0) > (sana.v.w || 0) + 9e7 ? sini.v : sana.v; }  // isi sama: pakai yang di awan, supaya tidak bolak-balik
    default: return B;
  }
}
/* menerima satu catatan dari awan. f adalah penanda awan mana (kt atau ks). Hasilnya true bila isi di sini berubah. */
function terima(k, v, t, f) {
  f = f || 'kt'; const a = peta.get(k), d = { v: klon(v), t: t || 0 };
  const taruhAwan = x => { x[f] = d.t; if (f === 'ks' && diAmbilLagi(k)) x.kt = x.t; peta.set(k, x); idbTulis(k); if (f === 'ks' && awan && kotor(x)) { antre.add(k); kuras(); } };
  if (!a) { taruhAwan({ v: d.v, t: d.t }); return true; }
  if (a.t === d.t) { if (a[f] !== a.t) { a[f] = a.t; idbTulis(k); } return false; }
  if (a[f] === a.t) {                                                          // di sini tidak ada perubahan yang belum terkirim
    if (d.t < a.t) { if (f === 'ks' || !awan) { a[f] = d.t; idbTulis(k); } return false; }   // awan mundur ke versi lama: kirim lagi yang di sini
    taruhAwan({ v: d.v, t: d.t, kt: a.kt, ks: a.ks }); return true;
  }
  const g = gabung(k, a, d, f), sama = JSON.stringify(g) === JSON.stringify(d.v);
  taruhAwan(sama ? { v: d.v, t: d.t, kt: a.kt, ks: a.ks } : { v: g, t: Math.max(a.t, d.t) + 1, kt: a.kt, ks: a.ks });
  if (!sama && f === 'kt' && awan) { antre.add(k); kuras(); }
  return JSON.stringify(g) !== JSON.stringify(a.v);
}
const beres = (k, t, f) => { const x = peta.get(k); if (x) { x[f || 'kt'] = t; idbTulis(k); } };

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

function atur(mode, ket) { status = { mode, ket }; kabar('#status', 'lokal'); }

/* ---------- antarmuka ---------- */
const Simpan = {
  async siap() {
    idb = await bukaIDB();
    if (idb) for (const x of await idbSemua()) peta.set(x.k, { v: x.v, t: x.t || 0, kt: x.kt, ks: x.ks });
    else try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('pc:')) peta.set(k.slice(3), JSON.parse(localStorage.getItem(k))); } } catch (e) { /* diblokir */ }
  },
  sambung: sambungClaude, gabung,
  dalam: { peta, idbTulis, terima, beres, kabar, atur, sendiriSaja },             // dipakai sinkron.js
  ambil(k, bawaan) { const x = peta.get(k); return x && x.v !== null && x.v !== undefined ? x.v : bawaan; },
  taruh(k, v) {
    const a = peta.get(k); peta.set(k, { v, t: Math.max(Date.now(), a ? a.t + 1 : 0), kt: a ? a.kt : undefined, ks: a ? a.ks : undefined }); idbTulis(k);
    if (!sendiriSaja(k) && awan) { antre.add(k); kuras(); } kabar(k, 'lokal'); return v;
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
      if (!a || a.v === null || x.t >= a.t) { peta.set(k, { v: x.v, t: a ? Math.max(x.t, a.t + 1) : x.t, kt: a ? a.kt : undefined, ks: a ? a.ks : undefined }); idbTulis(k); if (awan && !sendiriSaja(k)) antre.add(k); n++; }
    }
    kuras(); kabar('*', 'impor'); return n;
  }
};
root.Simpan = Simpan;
})(window);
