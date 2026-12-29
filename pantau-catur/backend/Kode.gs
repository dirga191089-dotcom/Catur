/**
 * Pantau Catur: menyamakan data latihan antarperangkat lewat Google Spreadsheet ini.
 *
 * Cara pasang, sekali saja (langkah yang sama ada di tab "Sambungan"):
 *  1. Buka spreadsheet yang punya tab "Sambungan" (jangan membuat spreadsheet baru), lalu Extensions > Apps Script.
 *     Hapus isinya, tempel seluruh berkas ini, simpan.
 *  2. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Lalu Deploy.
 *  3. Salin alamat yang berakhiran /exec ke sel kuning di tab "Sambungan".
 *  4. Buka tautan di bawah sel itu dari tiap perangkat.
 *
 * Tidak ada kunci di berkas ini. Kuncinya dibaca dari tab "Sambungan", jadi berkas ini aman dilihat orang.
 * Siapa pun yang tahu alamat DAN kuncinya bisa membaca dan mengubah data latihan. Jangan dibagikan.
 * Skrip ini hanya menyentuh spreadsheet tempat ia dipasang.
 */
const PC = { lembar: 'data', kolom: 13, potong: 45000, kirim: 3000000, perBagian: 200, aplikasi: 'https://dirga191089-dotcom.github.io/Catur/pantau-catur/' };

function doGet() {
  const b = SpreadsheetApp.getActiveSpreadsheet(); if (!b.getRangeByName('KUNCI')) siapkan_(b);
  return ContentService.createTextOutput('Pantau Catur sudah terpasang. Salin alamat Web app yang berakhiran /exec ke sel kuning di tab Sambungan.');
}

/** Membuat tab Sambungan dengan kunci acak, kalau spreadsheet ini belum memilikinya. */
function siapkan_(b) {
  const s = b.getSheetByName('Sambungan') || b.insertSheet('Sambungan'), kunci = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '').slice(0, 32);
  s.getRange('A1:B4').setValues([['Sambungan Pantau Catur', ''], ['Alamat Web app', ''], ['Kunci', "'" + kunci], ['Tautan sambung', '']]);
  b.setNamedRange('KUNCI', s.getRange('B3')); s.getRange('B2').setBackground('#fff2a8'); s.setColumnWidth(1, 160); s.setColumnWidth(2, 560);
  s.getRange('B4').setFormula('=IF(B2="";"Isi alamat Web app dulu";HYPERLINK("' + PC.aplikasi + 'sambung.html#sambung="&ENCODEURL(TRIM(B2))&"~"&B3;"Buka Pantau Catur dan sambungkan"))');
}

function doPost(e) {
  let m;
  try { m = JSON.parse(e.postData.contents); } catch (x) { return jawab_({ ok: false, pesan: 'Permintaan tidak terbaca' }); }
  try {
    const b = SpreadsheetApp.getActiveSpreadsheet(), r = b.getRangeByName('KUNCI'), kunci = r ? String(r.getValue()).trim() : '';
    if (!r) return jawab_({ ok: false, kode: 'kunci', pesan: 'Skrip ini terpasang di spreadsheet lain yang tidak punya tab Sambungan. Buka spreadsheet yang punya tab Sambungan, lalu pasang skripnya dari Extensions, Apps Script di sana' });
    if (kunci.length < 16) return jawab_({ ok: false, kode: 'kunci', pesan: 'Kunci di tab Sambungan kosong atau kurang dari 16 karakter' });
    if (m.kunci !== kunci) return jawab_({ ok: false, kode: 'kunci', pesan: 'Kunci tidak cocok. Buka ulang tautan di tab Sambungan' });
    const gembok = LockService.getScriptLock();
    if (!gembok.tryLock(25000)) return jawab_({ ok: false, kode: 'sibuk', pesan: 'Sedang dipakai perangkat lain. Coba lagi' });
    try { return jawab_(m.tabel ? tabel_(b, m) : tukar_(b, m)); }
    finally { SpreadsheetApp.flush(); gembok.releaseLock(); }
  } catch (x) { return jawab_({ ok: false, pesan: String(x && x.message || x) }); }
}

/**
 * Menyimpan kiriman, lalu mengembalikan yang belum dikenal perangkat itu.
 * m.data: [{k, t, d, teks}]. d adalah versi yang dijadikan dasar. Kalau isi spreadsheet sudah versi lain,
 * kiriman itu tidak disimpan dan isi spreadsheet dikirim balik supaya digabung dulu.
 */
function tukar_(b, m) {
  const s = lembar_(b), kini = Date.now(), n = Math.max(0, s.getLastRow() - 1), isi = n ? s.getRange(2, 1, n, 4).getValues() : [];
  const letak = {}, diterima = {}, bentrok = {}, baru = [];
  isi.forEach((x, i) => { const k = polos_(x[0]); if (k && (letak[k] === undefined || Number(x[1]) > Number(isi[letak[k]][1]))) letak[k] = i; });
  (m.data || []).forEach(d => {
    if (!d || typeof d.k !== 'string' || !/^[^_]/.test(d.k) || d.k.length > 200 || typeof d.t !== 'number' || typeof d.teks !== 'string') return;
    const i = letak[d.k], ada = i === undefined ? null : Number(isi[i][1]);
    if (ada !== null && ada !== d.t && ada !== d.d) { bentrok[d.k] = true; return; }
    if (ada !== d.t) {
      const baris = baris_(d.k, d.t, kini, d.teks), kepala = [d.k, d.t, kini, d.teks.length];
      if (i === undefined) { letak[d.k] = isi.length; isi.push(kepala); baru.push(baris); }
      else if (i < n) { s.getRange(i + 2, 1, 1, PC.kolom).setValues([baris]); isi[i] = kepala; }
      else { baru[i - n] = baris; isi[i] = kepala; }
    }
    diterima[d.k] = true;
  });
  tambah_(s, baru);

  const tahu = m.tahu || null, perlu = [], ambil = []; let ukuran = 0, lagi = false, beda = false;
  Object.keys(letak).forEach(k => { if (k.charAt(0) !== '_' && (bentrok[k] || (tahu && !diterima[k] && tahu[k] !== Number(isi[letak[k]][1])))) perlu.push(k); });
  if (!tahu && m.sidik) beda = sidik_(Object.keys(letak).filter(k => k.charAt(0) !== '_').map(k => k + ':' + Number(isi[letak[k]][1])).sort().join('\n')) !== m.sidik;
  for (let i = 0; i < perlu.length; i++) { const z = Number(isi[letak[perlu[i]]][3]) || 0; if (ambil.length && ukuran + z > PC.kirim) { lagi = true; break; } ukuran += z; ambil.push(perlu[i]); }
  const semua = ambil.length > 8 ? s.getRange(2, 5, n, PC.kolom - 4).getValues() : null;
  const data = ambil.map(k => { const i = letak[k]; return { k: k, t: Number(isi[i][1]), teks: (semua ? semua[i] : s.getRange(i + 2, 5, 1, PC.kolom - 4).getValues()[0]).map(polos_).join('') }; });
  return {
    ok: true, waktu: kini, diterima: Object.keys(diterima), data: data, lagi: lagi, beda: beda,
    hilang: tahu ? Object.keys(tahu).filter(k => letak[k] === undefined) : [], tabel: bacaTabel_(s, isi, letak)
  };
}

/** Tab yang enak dibaca (Latihan, Partai, Soal). Hanya bagian yang berubah yang ditulis ulang. */
function tabel_(b, m) {
  const s = lembar_(b), ulang = [];
  m.tabel.forEach(x => {
    const lebar = x.kepala.length; let t = b.getSheetByName(x.nama); const lama = !!t; if (!t) t = b.insertSheet(x.nama);
    if (t.getMaxRows() < x.n + 1) t.insertRowsAfter(t.getMaxRows(), x.n + 1 - t.getMaxRows() + 200);
    if (t.getMaxColumns() < lebar) t.insertColumnsAfter(t.getMaxColumns(), lebar - t.getMaxColumns());
    t.getRange(1, 1, 1, lebar).setValues([x.kepala]);
    if (!lama) { t.setFrozenRows(1); t.getRange(1, 1, 1, lebar).setFontWeight('bold'); t.getRange(2, 1, t.getMaxRows() - 1, 1).setNumberFormat(x.tanggal); }
    x.bagian.forEach(p => { if (p.baris.length) t.getRange(2 + p.i * PC.perBagian, 1, p.baris.length, lebar).setValues(p.baris.map(r => r.map(teks_))); });
    const sisa = t.getLastRow() - 1 - x.n; if (sisa > 0) t.getRange(x.n + 2, 1, sisa, lebar).clearContent();
    /* kalau tab ini pernah diurutkan dengan tangan, tulisan sebagian jadi berantakan: minta tabel lengkapnya */
    if (!x.lengkap && x.n) { const w = t.getRange(2, 1, x.n, 1).getValues(); for (let i = 1; i < w.length; i++) if (!(w[i][0] >= w[i - 1][0])) { ulang.push(x.nama); break; } }
  });
  if (ulang.length) return { ok: true, ulang: ulang };
  const teks = JSON.stringify(m.catatan), n = Math.max(0, s.getLastRow() - 1), k = n ? s.getRange(2, 1, n, 1).getValues() : [], kini = Date.now(), baris = baris_('_tabel', kini, kini, teks);
  let i = -1; k.forEach((x, j) => { if (polos_(x[0]) === '_tabel') i = j; });
  if (i < 0) tambah_(s, [baris]); else s.getRange(i + 2, 1, 1, PC.kolom).setValues([baris]);
  return { ok: true };
}

function bacaTabel_(s, isi, letak) {
  const i = letak._tabel; if (i === undefined) return null;
  try { return JSON.parse(s.getRange(i + 2, 5, 1, PC.kolom - 4).getValues()[0].map(polos_).join('')); } catch (x) { return null; }
}

/** Teks yang bisa dibaca Sheets sebagai rumus, angka, atau tanggal diberi petik tunggal di depan, supaya tetap teks. */
function teks_(z) { return typeof z === 'string' && /^[=+\-@'\d]|^(true|false|jan|feb|mar|apr|mei|may|jun|jul|agu|aug|sep|okt|oct|nov|des|dec)/i.test(z) ? "'" + z : z; }

/** Membaca balik tanpa petik tunggal itu. Isi catatan sendiri tidak pernah memuat petik tunggal. */
function polos_(z) { return String(z).replace(/^'/, ''); }

/** Satu catatan menjadi satu baris: kunci, waktu ubah, waktu terima, panjang, lalu isinya dipotong per sel. */
function baris_(k, t, kini, teks) {
  const o = ["'" + k, t, kini, teks.length];
  for (let i = 0; i < teks.length; i += PC.potong) o.push("'" + teks.slice(i, i + PC.potong));
  if (o.length > PC.kolom) throw new Error('Data "' + k + '" terlalu besar untuk satu baris');
  while (o.length < PC.kolom) o.push('');
  return o;
}

function tambah_(s, baru) {
  if (!baru.length) return;
  const mulai = s.getLastRow() + 1, kurang = mulai + baru.length - 1 - s.getMaxRows();
  if (kurang > 0) s.insertRowsAfter(s.getMaxRows(), kurang + 200);
  s.getRange(mulai, 1, baru.length, PC.kolom).setValues(baru);
}

function lembar_(b) {
  let s = b.getSheetByName(PC.lembar); if (!s) s = b.insertSheet(PC.lembar);
  if (s.getMaxColumns() < PC.kolom) s.insertColumnsAfter(s.getMaxColumns(), PC.kolom - s.getMaxColumns());
  if (!s.getLastRow()) {
    s.getRange(1, 1, 1, PC.kolom).setValues([['kunci', 'diubah', 'diterima', 'panjang'].concat(Array.from({ length: PC.kolom - 4 }, (_, i) => 'isi ' + (i + 1)))]); s.setFrozenRows(1);
    s.getRange(2, 2, s.getMaxRows() - 1, 3).setNumberFormat('0');
  }
  return s;
}

/** Sidik jari pendek, sama persis dengan yang dihitung aplikasi. */
function sidik_(teks) {
  let a = 0xdeadbeef, c = 0x41c6ce57;
  for (let i = 0; i < teks.length; i++) { const x = teks.charCodeAt(i); a = Math.imul(a ^ x, 2654435761); c = Math.imul(c ^ x, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(c ^ (c >>> 13), 3266489909); c = Math.imul(c ^ (c >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & c) + (a >>> 0)).toString(36);
}

function jawab_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
