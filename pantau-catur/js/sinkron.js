/* sinkron.js: menyamakan catatan dengan satu Google Spreadsheet milik sendiri.
   Ada dua jalan ke spreadsheet yang sama:
   - aplikasi di web dan ponsel lewat Apps Script (backend/Kode.gs), memakai alamat dan kunci dari tab Sambungan;
   - halaman Claude lewat konektor Google Sheets milik pengguna.

   Urutannya selalu: kirim yang belum terkirim, ambil yang belum dikenal, gabungkan, ulangi sampai sama.
   Tiap kiriman menyebut versi yang dijadikan dasar. Kalau di spreadsheet sudah ada versi lain, kiriman itu
   tidak disimpan; isi spreadsheet diambil dan digabung dulu. Jadi dua perangkat tidak saling menimpa. */
(function (root) {
'use strict';
const { Simpan } = root, { peta, idbTulis, terima, beres, kabar, sendiriSaja } = Simpan.dalam;
const VERSI_TABEL = 1, PER_BAGIAN = 200, KOLOM = 13, POTONG = 45000, SERVER = 'Google Sheets';
const ikut = k => !sendiriSaja(k) && k !== 'lembar' && k[0] !== '_' && !/(^|-)contoh(-|$)/.test(k);     // data contoh tidak ikut
const tunggu = ms => new Promise(r => setTimeout(r, ms));

/* isi catatan sebagai teks ASCII tanpa petik tunggal, supaya aman dipotong dan ditulis per sel */
const ascii = s => s.replace(/['\u007f-\uffff]/g, c => '\\u' + ('000' + c.charCodeAt(0).toString(16)).slice(-4));
const teksDari = v => ascii(JSON.stringify(v === undefined ? null : v));
/* sidik jari pendek; hitungannya sama persis dengan sidik_ di Kode.gs */
function sidik(teks) {
  let a = 0xdeadbeef, c = 0x41c6ce57;
  for (let i = 0; i < teks.length; i++) { const x = teks.charCodeAt(i); a = Math.imul(a ^ x, 2654435761); c = Math.imul(c ^ x, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(c ^ (c >>> 13), 3266489909); c = Math.imul(c ^ (c >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & c) + (a >>> 0)).toString(36);
}
class GalatSinkron extends Error { constructor(kode, pesan) { super(pesan); this.kode = kode; } }

/* ================= mesin sinkron ================= */
function kemas(f, muat) {
  const o = []; let n = 0;
  for (const [k, x] of peta) {
    if (!ikut(k) || x[f] === x.t) continue; const teks = teksDari(x.v);
    if (o.length && (n + teks.length > muat || o.length >= 60)) break;
    n += teks.length; o.push({ k, t: x.t, d: x[f] === undefined ? null : x[f], teks });
  }
  return o;
}
const daftarTahu = f => { const o = {}; for (const [k, x] of peta) if (ikut(k) && x[f] !== undefined) o[k] = x[f]; return o; };
const sidikPeta = (f, dikirim) => { const o = []; for (const [k, x] of peta) if (ikut(k)) { const t = dikirim.has(k) ? dikirim.get(k) : x[f]; if (t !== undefined) o.push(k + ':' + t); } return sidik(o.sort().join('\n')); };
const adaKotor = f => { for (const [k, x] of peta) if (ikut(k) && x[f] !== x.t) return true; return false; };

async function putar(T, f, lapor) {
  let masuk = 0, keluar = 0, penuh = !!T.penuh;
  for (let i = 0; i < 80; i++) {
    const paket = kemas(f, T.muat), dikirim = new Map(paket.map(d => [d.k, d.t]));
    const j = await T.tukar({ tahu: penuh ? daftarTahu(f) : null, sidik: penuh ? null : sidikPeta(f, dikirim), data: paket });
    for (const k of j.diterima || []) if (dikirim.has(k)) { beres(k, dikirim.get(k), f); keluar++; }
    for (const k of j.hilang || []) { const x = peta.get(k); if (x && !dikirim.has(k)) { x[f] = undefined; idbTulis(k); } }          // barisnya terhapus di spreadsheet: kirim lagi
    for (const d of j.data || []) {
      if (!ikut(d.k)) continue; let v; try { v = JSON.parse(d.teks); } catch (e) { const x = peta.get(d.k); if (x) { x[f] = d.t; if (x.t === d.t) x.t++; idbTulis(d.k); } continue; }   // baris rusak: timpa dengan yang di sini
      if (terima(d.k, v, d.t, f)) masuk++;
    }
    if (lapor) lapor(masuk, keluar);
    if (j.beda && !penuh) { penuh = true; continue; }
    if (j.lagi || adaKotor(f)) continue;
    return { ok: true, terima: masuk, kirim: keluar, tabel: j.tabel || null };
  }
  throw new GalatSinkron('ramai', 'Datanya terus berubah. Coba lagi sebentar lagi');
}

/* tab yang enak dibaca. Hanya bagian yang berbeda yang dikirim. */
let buatTabel = null, capTabel = '';
async function kirimTabel(T, f, punya) {
  if (!buatTabel) return; const cap = sidikPeta(f, new Map()) + JSON.stringify(punya || 0); if (cap === capTabel) return;
  if (punya && punya.v > VERSI_TABEL) return;                                  // ditulis aplikasi yang lebih baru
  const lama = punya && punya.v === VERSI_TABEL && punya.t || {}, catatan = { v: VERSI_TABEL, t: {} }, semua = {}, kirim = [];
  for (const x of buatTabel()) {
    const bagian = []; for (let i = 0; i * PER_BAGIAN < x.baris.length; i++) bagian.push({ i, baris: x.baris.slice(i * PER_BAGIAN, (i + 1) * PER_BAGIAN) });
    const s = bagian.map(b => sidik(JSON.stringify(b.baris))), z = lama[x.nama]; catatan.t[x.nama] = { n: x.baris.length, s };
    const dasar = { nama: x.nama, kepala: x.kepala, tanggal: x.tanggal, n: x.baris.length }; semua[x.nama] = Object.assign({ lengkap: true, bagian }, dasar);
    if (z && z.n === x.baris.length && z.s.join() === s.join()) continue;
    const beda = T.penuh || !z ? bagian : bagian.filter((b, i) => z.s[i] !== s[i]); kirim.push(Object.assign({ lengkap: beda.length === bagian.length, bagian: beda }, dasar));
  }
  if (kirim.length) { const j = await T.tabel({ tabel: kirim, catatan }); if (j.ulang && j.ulang.length) await T.tabel({ tabel: j.ulang.map(n => semua[n]), catatan }); }
  capTabel = sidikPeta(f, new Map()) + JSON.stringify(kirim.length ? catatan : punya || 0);
}

/* ================= jalan 1: Apps Script ================= */
function lewatSkrip(g) {
  const minta = async (isi, ke) => {
    let r, j; const henti = typeof AbortController === 'function' ? new AbortController() : null, w = henti && setTimeout(() => henti.abort(), 90000);
    try { r = await fetch(g.url, { method: 'POST', body: JSON.stringify(Object.assign({ kunci: g.kunci }, isi)), signal: henti ? henti.signal : undefined }); }
    catch (e) { throw navigator.onLine === false ? new GalatSinkron('luring', 'Sedang tanpa internet') : new GalatSinkron('jaringan', 'Skrip Google tidak bisa dihubungi. Di jendela Deploy, "Who has access" harus Anyone'); }
    finally { clearTimeout(w); }
    try { j = await r.json(); } catch (e) { throw new GalatSinkron('bukan', 'Jawabannya bukan dari Kode.gs. Alamatnya harus berakhiran /exec dan "Who has access" harus Anyone'); }
    if (!j.ok) { if (j.kode === 'sibuk' && !ke) { await tunggu(2500 + Math.random() * 2500); return minta(isi, 1); } throw new GalatSinkron(j.kode || 'skrip', j.pesan || 'Ditolak'); }
    return j;
  };
  return { muat: 1200000, tukar: m => minta(m), tabel: m => minta(m) };
}

/* ================= jalan 2: konektor Google Sheets di Claude ================= */
const PESAN = {
  needs_reauth: 'Konektor Google Sheets perlu disambungkan ulang di Settings, Connectors', server_not_connected: 'Konektor Google Sheets belum tersambung di akun Claude ini. Sambungkan di Settings, Connectors', server_not_found: 'Konektor Google Sheets tidak ditemukan di akun Claude ini',
  selection_required: 'Ada lebih dari satu konektor Google Sheets. Pilih salah satu saat Claude bertanya', approval_required: 'Izin belum diberikan. Coba lagi, lalu pilih Allow', not_in_manifest: 'Izin belum diberikan. Coba lagi, lalu pilih Allow', consent_required: 'Izin belum diberikan. Coba lagi, lalu pilih Allow',
  blocked_by_policy: 'Konektor Google Sheets tidak tersedia di tampilan ini', not_granted: 'Konektor Google Sheets tidak tersedia di tampilan ini', capability_disabled: 'Konektor Google Sheets tidak tersedia di tampilan ini', rate_limited: 'Google Sheets sedang membatasi permintaan. Dicoba lagi nanti', response_too_large: 'Datanya terlalu besar untuk sekali ambil'
};
const polos = x => String(x === undefined || x === null ? '' : x).replace(/^'/, '');
const angka = x => Number(String(x === undefined || x === null ? '' : x).replace(/\D/g, '')) || 0;
const kepalaData = ['kunci', 'diubah', 'diterima', 'panjang'].concat(Array.from({ length: KOLOM - 4 }, (_, i) => 'isi ' + (i + 1)));
const sel = z => z === '' || z === null || z === undefined ? {} : { userEnteredValue: typeof z === 'number' ? { numberValue: z } : { stringValue: String(z) } };
const barisSel = a => ({ values: a.map(sel) });
function barisData(k, t, teks) { const o = [k, t, Date.now(), teks.length]; for (let i = 0; i < teks.length; i += POTONG) o.push(teks.slice(i, i + POTONG)); if (o.length > KOLOM) throw new GalatSinkron('besar', 'Data "' + k + '" terlalu besar'); while (o.length < KOLOM) o.push(''); return o; }

/* jawaban konektor bisa berupa objek, teks JSON, daftar blok, atau dibungkus dalam {content: ...} */
function kupas(p) {
  for (let i = 0; i < 6 && p; i++) {
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } } else if (Array.isArray(p)) p = (p.find(x => x && x.type === 'text') || {}).text;
    else if (!p.values && !p.sheets && !p.replies && p.content !== undefined) p = p.content; else break;
  }
  return p && typeof p === 'object' && !Array.isArray(p) ? p : null;
}
function lewatKonektor(mcp, id) {
  let P = null, muatAmbil = 250000;
  const minta = async (alat, isi) => {
    let r; try { r = await mcp.callTool(SERVER, alat, Object.assign({ spreadsheetId: id }, isi), { cache: false }); }
    catch (e) { const k = e && e.code || 'lain'; throw new GalatSinkron(k, PESAN[k] || (k === 'tool_error' ? 'Google Sheets menolak: ' + String(e.message || '').replace(/\s+/g, ' ').slice(0, 140) : 'Google Sheets sedang tidak menjawab. Dicoba lagi nanti')); }
    return kupas(r && (r.payload !== undefined ? r.payload : r.structuredContent !== undefined ? r.structuredContent : r.content)) || {};
  };
  const aneh = () => new GalatSinkron('bentuk', 'Jawaban Google Sheets tidak dikenali');
  const nilai = async a1 => { const p = await minta('get_values', { range: a1 }), v = p.valueRange || p; if (!v.values && !v.range) throw aneh(); return v.values || []; };
  async function info() {
    if (P) return P; const o = {};
    const j = await minta('get_spreadsheet', { fields: ['sheets.properties'] }); if (!Array.isArray(j.sheets)) throw aneh();
    for (const s of j.sheets) { const x = s.properties || {}, g = x.gridProperties || {}; o[x.title] = { id: x.sheetId || 0, baris: g.rowCount || 1000, kolom: g.columnCount || 26 }; }
    if (!o.data) {
      let i = 7001; while (Object.values(o).some(x => x.id === i)) i++;
      await tulis([{ addSheet: { properties: { sheetId: i, title: 'data', gridProperties: { rowCount: 1000, columnCount: KOLOM, frozenRowCount: 1 } } } }, { updateCells: { start: { sheetId: i, rowIndex: 0, columnIndex: 0 }, rows: [barisSel(kepalaData)], fields: 'userEnteredValue' } }, { repeatCell: { range: { sheetId: i, startRowIndex: 1, startColumnIndex: 1, endColumnIndex: 4 }, cell: { userEnteredFormat: { numberFormat: { type: 'NUMBER', pattern: '0' } } }, fields: 'userEnteredFormat.numberFormat' } }]);
      o.data = { id: i, baris: 1000, kolom: KOLOM };
    }
    return (P = o);
  }
  /* satu panggilan memuat paling banyak sekitar 900 KB */
  async function tulis(req) { let b = [], n = 0; for (const r of req) { const z = JSON.stringify(r).length; if (b.length && n + z > 900000) { await minta('update_spreadsheet', { requests: b }); b = []; n = 0; } b.push(r); n += z; } if (b.length) await minta('update_spreadsheet', { requests: b }); }
  async function daftar() { const m = new Map(); (await nilai("'data'!A2:D")).forEach((x, i) => { const k = polos(x[0]), t = angka(x[1]), a = m.get(k); if (k && (!a || t > a.t)) m.set(k, { r: i + 2, t, n: angka(x[3]) }); }); return m; }
  const tulisData = (D, w) => {
    const lama = w.filter(d => d.r), baru = w.filter(d => !d.r), o = lama.map(d => ({ updateCells: { start: { sheetId: D.id, rowIndex: d.r - 1, columnIndex: 0 }, rows: [barisSel(d.isi)], fields: 'userEnteredValue' } }));
    for (let i = 0; i < baru.length;) { const k = []; let n = 0; while (i < baru.length && (!k.length || n + baru[i].isi[3] < 500000)) { n += baru[i].isi[3]; k.push(barisSel(baru[i++].isi)); } o.push({ appendCells: { sheetId: D.id, rows: k, fields: 'userEnteredValue' } }); }
    return o;
  };
  return {
    penuh: true, muat: 700000,
    async tukar(m) {
      const D = (await info()).data, letak = await daftar(), diterima = new Set(), bentrok = new Set(), w = [];
      for (const d of m.data) { const a = letak.get(d.k); if (a && a.t !== d.t && a.t !== d.d) { bentrok.add(d.k); continue; } if (!a || a.t !== d.t) w.push({ r: a ? a.r : 0, isi: barisData(d.k, d.t, d.teks) }); diterima.add(d.k); }
      if (w.length) {
        await tulis(tulisData(D, w)); const kini = await daftar();                  // baca lagi: yang tidak tersimpan, atau keburu ditimpa perangkat lain, tidak dianggap terkirim
        for (const x of w) { const a = kini.get(x.isi[0]); if (!a) throw new GalatSinkron('tulis', 'Spreadsheet tidak menyimpan catatannya'); if (a.t !== x.isi[1]) { diterima.delete(x.isi[0]); bentrok.add(x.isi[0]); letak.set(x.isi[0], a); } }
      }
      const perlu = [...letak].filter(([k, a]) => k[0] !== '_' && (bentrok.has(k) || (!diterima.has(k) && m.tahu[k] !== a.t))).map(([k, a]) => Object.assign({ k }, a)).sort((a, b) => a.r - b.r), data = []; let total = 0, i = 0;
      while (i < perlu.length && total < 1500000) {
        const blok = [perlu[i++]]; let n = blok[0].n; while (i < perlu.length && perlu[i].r === blok[blok.length - 1].r + 1 && n + perlu[i].n <= muatAmbil && blok.length < 60) { n += perlu[i].n; blok.push(perlu[i++]); }
        let v; try { v = await nilai("'data'!E" + blok[0].r + ':M' + blok[blok.length - 1].r); }
        catch (e) {
          if (e.kode !== 'response_too_large') throw e; muatAmbil = Math.max(20000, muatAmbil / 3); if (blok.length > 1) { i -= blok.length; continue; }
          v = [[]]; for (const c of 'EFGHIJKLM') v[0].push(((await nilai("'data'!" + c + blok[0].r))[0] || [''])[0]);                  // satu catatan besar: sel demi sel
        }
        blok.forEach((b, j) => data.push({ k: b.k, t: b.t, teks: (v[j] || []).map(polos).join('') })); total += n;
      }
      let tabel = null; const z = letak.get('_tabel'); if (z) try { tabel = JSON.parse(((await nilai("'data'!E" + z.r + ':M' + z.r))[0] || []).map(polos).join('')); } catch (e) { /* ditulis ulang nanti */ }
      return { diterima: [...diterima], data, lagi: i < perlu.length, hilang: Object.keys(m.tahu).filter(k => !letak.has(k)), tabel };
    },
    async tabel(m) {
      const o = await info(), req = [];
      for (const x of m.tabel) {
        const lebar = x.kepala.length; let s = o[x.nama];
        if (!s) { let i = 7101; while (Object.values(o).some(z => z.id === i)) i++; s = o[x.nama] = { id: i, baris: Math.max(1000, x.n + 200), kolom: lebar }; req.push({ addSheet: { properties: { sheetId: i, title: x.nama, gridProperties: { rowCount: s.baris, columnCount: lebar, frozenRowCount: 1 } } } }, { repeatCell: { range: { sheetId: i, startRowIndex: 1, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { numberFormat: { type: 'DATE_TIME', pattern: x.tanggal } } }, fields: 'userEnteredFormat.numberFormat' } }); }
        if (s.baris < x.n + 1) { const t = x.n + 1 - s.baris + 200; req.push({ appendDimension: { sheetId: s.id, dimension: 'ROWS', length: t } }); s.baris += t; }
        if (s.kolom < lebar) { req.push({ appendDimension: { sheetId: s.id, dimension: 'COLUMNS', length: lebar - s.kolom } }); s.kolom = lebar; }
        req.push({ updateCells: { start: { sheetId: s.id, rowIndex: 0, columnIndex: 0 }, rows: [barisSel(x.kepala)], fields: 'userEnteredValue' } });
        for (const p of x.bagian) req.push({ updateCells: { start: { sheetId: s.id, rowIndex: 1 + p.i * PER_BAGIAN, columnIndex: 0 }, rows: p.baris.map(barisSel), fields: 'userEnteredValue' } });
        if (s.baris > x.n + 1) req.push({ repeatCell: { range: { sheetId: s.id, startRowIndex: x.n + 1, endRowIndex: s.baris, startColumnIndex: 0, endColumnIndex: lebar }, cell: {}, fields: 'userEnteredValue' } });
      }
      const z = (await daftar()).get('_tabel'); await tulis(req.concat(tulisData(o.data, [{ r: z ? z.r : 0, isi: barisData('_tabel', Date.now(), JSON.stringify(m.catatan)) }]))); return { ok: true };
    }
  };
}

/* ================= keadaan dan jadwal ================= */
const ambilGS = () => { const x = peta.get('gs'); return x && x.v && (x.v.url || x.v.cara === 'konektor') ? x.v : null; };
const taruhGS = v => { peta.set('gs', { v, t: Date.now() }); idbTulis('gs'); };
const penanda = g => g && g.cara === 'konektor' ? 'ks' : 'kt';
let jalan = false, lagi = false, jam = 0, gagal = 0, coba = 0, teks = '';
const siar = () => kabar('#sinkron', 'lokal');

async function transport(g) {
  if (g.cara !== 'konektor') return lewatSkrip(g);
  const mcp = root.claude && root.claude.use ? await root.claude.use('mcp') : null; if (!mcp) throw new GalatSinkron('not_granted', PESAN.not_granted);
  if (!transport.k || transport.k.id !== g.id || transport.k.mcp !== mcp) transport.k = { id: g.id, mcp, t: lewatKonektor(mcp, g.id) }; return transport.k.t;
}
/* menyamakan sekarang. Hasilnya {ok, terima, kirim} atau {ok:false, pesan}. */
async function sekarang() {
  const g = ambilGS(); if (!g) return null; if (jalan) { lagi = true; return null; }
  jalan = true; coba = Date.now(); clearTimeout(jam); siar(); const f = penanda(g);
  try {
    const T = await transport(g), r = await putar(T, f, (a, b) => { teks = a || b ? a + ' diterima, ' + b + ' dikirim' : ''; siar(); });
    await kirimTabel(T, f, r.tabel); gagal = 0;
    if (ambilGS()) taruhGS(Object.assign({}, ambilGS(), { terakhir: Date.now(), galat: null, kode: null })); if (r.terima) kabar('*', 'gs'); return r;
  } catch (e) {
    if (g.cara === 'konektor') transport.k = null; gagal++; const p = String(e && e.message || e); if (!(e instanceof GalatSinkron)) console.warn('sinkron', e);
    if (ambilGS()) taruhGS(Object.assign({}, ambilGS(), { galat: p, kode: e.kode || 'lain' })); return { ok: false, pesan: p, kode: e.kode };
  } finally { jalan = false; teks = ''; siar(); if (lagi) { lagi = false; jadwal(); } }
}
/* kode galat yang tidak hilang sendiri: jangan diulang tanpa ditekan orangnya */
const MACET = ['kunci', 'needs_reauth', 'server_not_connected', 'server_not_found', 'selection_required', 'approval_required', 'not_in_manifest', 'consent_required', 'blocked_by_policy', 'not_granted', 'capability_disabled'];
function jadwal(ms) {
  const g = ambilGS(); if (!g || MACET.includes(g.kode)) return; clearTimeout(jam);
  jam = setTimeout(sekarang, ms || (g.cara === 'konektor' ? 6000 : 3500) * Math.min(20, Math.pow(2, gagal)));
}
/* sambungan baru: anggap semua catatan di sini belum pernah dikirim. Kalau gagal, pengaturan lama kembali. */
async function sambung(baru) {
  const lama = ambilGS(), f = penanda(baru), tanda = new Map([...peta].map(([k, x]) => [k, x[f]])); for (let i = 0; jalan && i < 200; i++) await tunggu(100);
  taruhGS(baru); capTabel = ''; for (const [k, x] of peta) if (ikut(k)) x[f] = undefined;
  const r = await sekarang();
  if (!r || !r.ok) { for (const [k, x] of peta) if (x[f] === undefined && tanda.has(k)) x[f] = tanda.get(k); taruhGS(lama); } else for (const [k, x] of peta) if (ikut(k)) idbTulis(k);
  siar(); return r || { ok: false, pesan: 'Sedang menyamakan. Coba lagi sebentar' };
}

/* tautan sambung: alamat skrip dan kunci dibawa setelah tanda pagar, jadi tidak pernah dikirim ke server mana pun */
function uraiTautan(s) {
  const m = /sambung=([^~\s]+)~([A-Za-z0-9_-]{16,64})/.exec(String(s || '')); if (!m) return null; let url; try { url = decodeURIComponent(m[1]); } catch (e) { return null; }
  return /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|a\/[^/]+\/macros|macros)\/s\/[\w-]+\/exec$/.test(url) ? { url, kunci: m[2] } : null;
}
const buatTautan = g => location.origin + location.pathname.replace(/[^/]*$/, '') + 'sambung.html#sambung=' + encodeURIComponent(g.url) + '~' + g.kunci;

const Sinkron = {
  mulai() {
    Simpan.dengar((k, asal) => { if (k[0] === '#' || !ambilGS() || (asal !== 'lokal' && asal !== 'awan' && asal !== 'impor') || (k !== '*' && !ikut(k))) return; jadwal(asal === 'awan' ? 15000 : 0); });
    if (ambilGS()) jadwal(1200);
    document.addEventListener('visibilitychange', () => { const g = ambilGS(); if (!g) return; if (document.visibilityState === 'visible') jadwal(400); else if (adaKotor(penanda(g)) && !MACET.includes(g.kode)) sekarang(); });
    addEventListener('online', () => jadwal(800));
    setInterval(() => { const g = ambilGS(); if (g && !jalan && document.visibilityState === 'visible' && Date.now() - Math.max(coba, g.terakhir || 0) > (g.cara === 'konektor' ? 120000 : 75000) * Math.min(8, gagal + 1)) jadwal(10); }, 30000);
  },
  sekarang, uraiTautan, sidik, ascii, ikut,
  sambungSkrip: (url, kunci) => sambung({ url, kunci }), sambungKonektor: id => sambung({ cara: 'konektor', id }),
  putus() { clearTimeout(jam); taruhGS(null); siar(); },
  aturTabel(f) { buatTabel = f; },
  get tautan() { const g = ambilGS(); return g && g.url ? buatTautan(g) : ''; },
  get info() { const g = ambilGS(); return g ? { cara: g.cara || 'skrip', id: g.id, terakhir: g.terakhir || 0, galat: g.galat || null, kode: g.kode || null, jalan, teks } : null; }
};
root.Sinkron = Sinkron;
})(window);
