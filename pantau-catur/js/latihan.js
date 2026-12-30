/* latihan.js: tujuh alat latihan. Semua hasilnya dicatat per hari dan per tema,
   karena API chess.com tidak memberi riwayat puzzle. */
(function (root) {
'use strict';
const { Catur, Papan, Notasi, Mesin, KUR, Simpan } = root;
const esc = root.Grafik.esc, N = s => Notasi.tulis(s);
const kapital = s => s.charAt(0).toUpperCase() + s.slice(1);
const hariIni = () => KUR.iso(new Date());
const acak = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/* ---------- penyimpanan hasil ---------- */
const L = {
  kunci: (j, id) => j + '-' + id,
  baca: (j, id) => Simpan.ambil(j + '-' + id, {}),
  catat(id, tema, benar, ms) {
    const h = hariIni(), k = 'lat-' + id + '-' + h.slice(0, 7), o = Object.assign({}, Simpan.ambil(k, {})), d = Object.assign({}, o[h]);
    for (const t of [].concat(tema)) { const x = Object.assign({ n: 0, b: 0, ms: 0 }, d[t]); x.n++; if (benar) x.b++; x.ms += Math.min(ms || 0, 6e5); d[t] = x; }
    o[h] = d; Simpan.taruh(k, o);
  },
  /* jumlah per tema dalam n hari terakhir */
  rekap(id, n) {
    const o = {}; let total = { n: 0, b: 0, ms: 0 }, hari = 0; const batas = KUR.iso(KUR.tambah(new Date(), -(n || 30) + 1));
    for (const k of Simpan.daftar('lat-' + id + '-')) { const m = Simpan.ambil(k, {}); for (const h in m) if (h >= batas) { hari++; for (const t in m[h]) { const x = m[h][t], y = o[t] = o[t] || { n: 0, b: 0, ms: 0 }; y.n += x.n; y.b += x.b; y.ms += x.ms; if (t === '_soal') { total.n += x.n; total.b += x.b; total.ms += x.ms; } } } }
    return { tema: o, total, hari };
  }
};

/* ---------- jarak ulang (kotak Leitner) ---------- */
const JARAK = [1, 3, 7, 16, 35, 80];
const Srs = {
  semua: id => Simpan.ambil('srs-' + id, {}),
  nilai(id, soal, benar) {
    const s = Object.assign({}, Srs.semua(id)), x = s[soal] || [0, '', 0, 0]; let k = x[0]; k = benar ? (x[2] ? Math.min(JARAK.length - 1, k + 1) : 2) : 0;
    s[soal] = [k, KUR.iso(KUR.tambah(new Date(), JARAK[k])), x[2] + 1, x[3] + (benar ? 1 : 0)]; Simpan.taruh('srs-' + id, s);
  },
  tempo(id, awalan) { const h = hariIni(), s = Srs.semua(id); return Object.keys(s).filter(k => s[k][1] <= h && (awalan ? k.startsWith(awalan) : !k.startsWith('g:'))).sort((a, b) => s[a][0] - s[b][0] || (s[a][1] < s[b][1] ? -1 : 1)); }
};

/* rating soal pribadi, supaya tingkat kesulitan mengikuti anak */
const Rs = {
  ambil: a => Simpan.ambil('rs-' + a.id, { r: { 1: 550, 2: 800, 3: 1100, 4: 1400, 5: 1700 }[KUR.posisi(a, new Date()).b] || 1800, n: 0 }),
  ubah(a, soal, benar) { const x = Rs.ambil(a), e = 1 / (1 + Math.pow(10, (soal - x.r) / 400)), k = x.n < 30 ? 32 : 16; Simpan.taruh('rs-' + a.id, { r: Math.round(Math.max(350, Math.min(2500, x.r + k * ((benar ? 1 : 0) - e)))), n: x.n + 1 }); }
};

/* ---------- memilih soal ---------- */
const petaSoal = () => { if (!petaSoal.m) petaSoal.m = new Map(root.SOAL.map(p => [p.i, p])); return petaSoal.m; };
function pilihSoal(a, o) {
  const id = a.id, s = Srs.semua(id), h = hariIni(), tema = o.tema || ['campur'], campur = tema.includes('campur'), r = Rs.ambil(a).r + (o.sulit ? 120 : 0), n = o.n || 10;
  const cocok = root.SOAL.filter(p => campur || p.t.some(t => tema.includes(t)));
  const tempo = cocok.filter(p => s[p.i] && s[p.i][1] <= h), baru = cocok.filter(p => !s[p.i]), lain = cocok.filter(p => s[p.i] && s[p.i][1] > h);
  const dekat = x => acak(x.slice()).sort((p, q) => Math.abs(p.r - r) - Math.abs(q.r - r) + (Math.random() - .5) * 260);
  let pilih = dekat(tempo).slice(0, Math.ceil(n * .4)); pilih = pilih.concat(dekat(baru).slice(0, n - pilih.length)); if (pilih.length < n) pilih = pilih.concat(dekat(lain).slice(0, n - pilih.length));
  if (campur) { const u = [], g = {}; for (const p of pilih) { const t = p.t[0]; g[t] = (g[t] || 0) + 1; u.push(p); } pilih = u; }
  return acak(pilih);
}

/* ---------- kerangka layar ---------- */
function arena(w, o) {
  w.innerHTML = '<section class="arena"><header class="ar-k"><button class="tb balik" type="button">' + root.IKON('kiri') + '<span>' + esc(o.balik || 'Kembali') + '</span></button><h1>' + esc(o.judul) + '</h1><span class="ar-h" aria-live="polite"></span></header><div class="ar-b"><div class="ar-p"><div class="ar-atas"></div><div class="ar-papan"></div><div class="ar-bawah"></div></div><div class="ar-s"></div></div></section>';
  const q = s => w.querySelector(s); q('.balik').onclick = o.keluar;
  return { w, hitung: q('.ar-h'), papan: q('.ar-papan'), sisi: q('.ar-s'), atas: q('.ar-atas'), bawah: q('.ar-bawah') };
}
const tombol = (id, teks, k) => '<button type="button" class="tb ' + (k || '') + '" data-a="' + id + '">' + teks + '</button>';
const sambung = (e, m) => { e.onclick = z => { const b = z.target.closest('[data-a]'); if (b && m[b.dataset.a]) m[b.dataset.a](b); }; };
const jamTeks = d => { d = Math.max(0, d); const m = Math.floor(d / 60), s = Math.floor(d % 60); return m + ':' + String(s).padStart(2, '0'); };

function penutup(ar, o) {
  ar.hitung.textContent = ''; ar.sisi.innerHTML = '<div class="hasil"><p class="hs-b">' + esc(o.besar) + '</p><p class="hs-j">' + esc(o.judul) + '</p>' + (o.rinci || []).map(x => '<p>' + x + '</p>').join('') + '<div class="aksi">' + (o.lagi ? tombol('lagi', o.teksLagi || 'Ulangi', '') : '') + tombol('selesai', 'Selesai', 'utama') + '</div></div>';
  sambung(ar.sisi, { lagi: o.lagi, selesai: o.keluar }); const b = ar.sisi.querySelector('.utama'); if (b) b.focus({ preventScroll: true });
}

/* ================= 1. soal taktik ================= */
function soal(w, a, o, kx) {
  let berhenti = null;
  const D = o.daftar || pilihSoal(a, o), ar = arena(w, { judul: o.judul || (o.tema && !o.tema.includes('campur') ? o.tema.map(KUR.namaTema).join(', ') : 'Soal campuran'), keluar: () => { if (berhenti) berhenti(); kx.keluar(); } });
  if (!D.length) { ar.sisi.innerHTML = '<p class="kosong">Belum ada soal untuk tema ini di bank soal.</p>'; return; }
  const petunjuk = !(o.tema || ['campur']).includes('campur'); let i = 0, benar = 0, waktu = [], mulaiT = 0, langkah = 0, salah = 0, c0, detik = null, kunciT = null, habis = o.jam ? o.jam * 60 : 0, tamat = false;
  const P = new Papan(ar.papan, { bisa: null, label: 'Papan soal', onLangkah: coba });
  berhenti = () => { tamat = true; clearInterval(detik); clearInterval(kunciT); };
  if (habis) detik = setInterval(() => { habis--; ar.hitung.textContent = jamTeks(habis) + ' tersisa'; if (habis <= 0) { waktu.length = Math.max(waktu.length, i); akhir(); } }, 1000);

  function mulai() {
    const p = D[i]; c0 = new Catur(p.f); langkah = 0; salah = 0; P.o.arah = c0.putih ? 'w' : 'b'; P._koordinat(); P.atur(p.f, { diam: true });
    if (!habis) ar.hitung.textContent = 'Soal ' + (i + 1) + ' dari ' + D.length;
    const mat = p.t.find(t => /^mat\d/.test(t)), tujuan = mat && petunjuk ? 'Mat dalam ' + mat[3] + (mat === 'mat4' ? ' langkah atau lebih' : ' langkah') : p.t.includes('bertahan') && petunjuk ? 'Satu langkah menyelamatkan posisi' : 'Cari langkah terbaik';
    ar.sisi.innerHTML = '<p class="gil"><i class="' + (c0.putih ? 'pt' : 'ht') + '"></i>' + (c0.putih ? 'Putih' : 'Hitam') + ' jalan</p><h2>' + tujuan + '</h2><p class="ket" aria-live="polite">' + (o.minDetik ? '' : 'Lihat semua skak, semua makan, lalu semua ancaman.') + '</p><div class="aksi">' + tombol('bantu', 'Beri petunjuk') + tombol('lihat', 'Lihat jawaban') + '</div>';
    sambung(ar.sisi, { bantu, lihat }); mulaiT = Date.now(); clearInterval(kunciT);
    if (o.minDetik) { let s = o.minDetik; P.aturBisa(null); const T = () => { ket('Papan terbuka dalam ' + s + ' detik. Sebutkan dulu: skak apa, makan apa, ancaman apa?'); if (s-- <= 0) { clearInterval(kunciT); P.aturBisa(c0.putih ? 'w' : 'b'); ket('Sekarang jalankan pilihanmu.'); } }; T(); kunciT = setInterval(T, 1000); }
    else P.aturBisa(c0.putih ? 'w' : 'b');
  }
  const ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  function bantu() { const p = D[i], u = p.m[langkah], b = P.c.isi(u.slice(0, 2)); salah = Math.max(salah, 1); ket(langkah === 0 && !salah ? '' : 'Perhatikan ' + Notasi.NAMA_BUAH[b.t] + ' di ' + u.slice(0, 2) + '.'); P.aturTanda({ [u.slice(0, 2)]: 'bantu' }); }
  function coba(uci, c) {
    const p = D[i], mau = p.m[langkah]; let ok = uci === mau;
    if (!ok) { const z = c.salin(); z.jalan(uci); if (z.mat()) ok = true; }
    if (!ok) {
      salah++; const z = c.salin(), m = z.jalan(uci); P.aturTanda({ [uci.slice(2, 4)]: 'salah' }); setTimeout(() => !tamat && P.aturTanda({}), 700);
      ket(salah >= 2 ? 'Masih belum. Coba petunjuk, atau lihat jawabannya.' : N(m.san) + ' belum tepat. Apa balasan lawan setelah itu?', 'buruk');
      if (Mesin.jalan && salah === 1) { const f = z.fen(), saat = i; Mesin.nilai(f, { d: 9, ms: 500, p: 3 }).then(b => { if (b && b[0] && !tamat && saat === i && salah === 1 && !b[0].pv[0].startsWith('(')) { const s = z.uciKeSan(b[0].pv.slice(0, 1))[0]; if (s) ket(N(m.san) + ' belum tepat. Lawan menjawab ' + N(s) + '.', 'buruk'); } }); }
      return false;
    }
    setTimeout(() => lanjutkan(uci), 0); return true;
  }
  function lanjutkan(uci) {
    const p = D[i]; langkah++;
    if (P.c.mat() || langkah >= p.m.length) return beres(true);
    P.aturBisa(null); ket('Benar. Lanjutkan.', 'baik'); setTimeout(() => { if (tamat) return; P.jalankan(p.m[langkah]); langkah++; P.aturBisa(c0.putih ? 'w' : 'b'); }, 480);
  }
  function lihat() { salah = 9; P.aturBisa(null); clearInterval(kunciT); const p = D[i]; const s = () => { if (tamat) return; if (langkah >= p.m.length) return beres(false); P.jalankan(p.m[langkah]); langkah++; setTimeout(s, 650); }; s(); }
  function beres() {
    const p = D[i], ms = Date.now() - mulaiT, bagus = salah === 0; P.aturBisa(null); waktu.push(ms); if (bagus) benar++;
    Srs.nilai(a.id, p.i, bagus); Rs.ubah(a, p.r, bagus); L.catat(a.id, ['_soal'].concat(p.t.filter(t => t !== 'akhir')), bagus, ms); if (kx.maju) kx.maju(i + 1, benar);
    const san = c0.uciKeSan(p.m.concat(p.x || [])), n = p.m.length, tema = p.t.filter(t => !['tenang', 'tukar', 'campur'].includes(t)).map(KUR.namaTema);
    const teks = san.map((s, k) => (k === n ? '<span class="lanj">lalu ' : '') + '<b class="nt">' + esc(N(s)) + '</b>').join(' ') + (san.length > n ? '</span>' : '');
    ar.sisi.innerHTML = '<p class="cap ' + (bagus ? 'baik' : 'buruk') + '">' + (bagus ? 'Benar' : salah === 9 ? 'Ini jawabannya' : 'Akhirnya benar') + '</p><h2>' + esc(tema.length ? tema.join(', ') : 'Langkah terbaik') + '</h2><p class="garis">' + teks + '</p><p class="ket">' + (bagus && ms < 6000 && p.r > 600 ? 'Dijawab dalam ' + Math.round(ms / 1000) + ' detik. Cepat dan benar, tetapi tetap cek balasan lawan.' : bagus ? 'Waktu ' + Math.round(ms / 1000) + ' detik.' : 'Soal ini akan muncul lagi besok.') + '</p><div class="aksi">' + tombol('ulang', 'Lihat lagi') + tombol('lanjut', i + 1 < D.length ? 'Soal berikutnya' : 'Lihat hasil', 'utama') + '</div>';
    sambung(ar.sisi, { lanjut: () => { i++; i < D.length ? mulai() : akhir(); }, ulang: () => { P.atur(p.f, { diam: true }); let k = 0; const s = () => { if (tamat || k >= p.m.length) return; P.jalankan(p.m[k++]); setTimeout(s, 700); }; setTimeout(s, 500); } });
    ar.sisi.querySelector('.utama').focus({ preventScroll: true });
  }
  function akhir() {
    berhenti(); const n = waktu.length, r = Rs.ambil(a).r, dt = Math.round(waktu.reduce((x, y) => x + y, 0) / Math.max(1, n) / 1000), p = Math.round(100 * benar / Math.max(1, n)); if (kx.selesai) kx.selesai({ n, b: benar });
    penutup(ar, { besar: benar + ' dari ' + n, judul: p >= 80 ? 'Target 80% tercapai.' : 'Target 80% belum tercapai. Besok temanya diulang.', rinci: ['Rata-rata ' + dt + ' detik per soal.', 'Tingkat soalmu sekarang ' + r.toLocaleString('id-ID') + '.'], keluar: kx.keluar, lagi: () => soal(w, a, Object.assign({}, o, { daftar: null, judul: o.daftar ? null : o.judul }), kx), teksLagi: 'Satu set lagi' });
  }
  mulai();
}

/* ================= 2. soal dari partai sendiri ================= */
function daftarSendiri(a) {
  const o = [], u = a.username.toLowerCase(), s = Srs.semua(a.id), h = hariIni(), G = new Map(root.CC.semua(a.username).map(g => [g.i, g]));
  for (const k of Simpan.daftar('an-' + u + '-')) { const x = Simpan.ambil(k), g = G.get(k.slice(4 + u.length)); if (!x || !g) continue; for (const m of x.km) if (m.pv && m.pv.length && m.b >= 2) { const id = 'g:' + g.i + ':' + m.p, z = s[id]; o.push({ id, m, g, baru: !z, tempo: !z || z[1] <= h, kotak: z ? z[0] : -1 }); } }
  return o.sort((x, y) => (y.tempo - x.tempo) || (x.kotak - y.kotak) || (y.m.b - x.m.b) || (y.g.t - x.g.t));
}
function sendiri(w, a, o, kx) {
  const D = daftarSendiri(a).filter(x => o.satu ? x.id === o.satu : !o.partai || o.partai.includes(x.g.i)).slice(0, o.n || 6), ar = arena(w, { judul: 'Soal dari partaimu sendiri', keluar: () => { tamat = true; Mesin.batal('sendiri'); kx.keluar(); } }); let i = 0, benar = 0, tamat = false, mulaiT = 0, salah = 0, kunciT = null;
  if (!D.length) { ar.papan.innerHTML = Papan.mini(Catur.AWAL); ar.sisi.innerHTML = '<h2>Belum ada kesalahan yang dianalisis</h2><p>Soal di sini diambil dari partaimu di chess.com. Jalankan analisis dulu di menu Partai.</p><div class="aksi">' + tombol('ke', 'Buka Partai', 'utama') + '</div>'; sambung(ar.sisi, { ke: () => { location.hash = '#partai'; } }); return; }
  Mesin.siap().catch(() => {});
  const P = new Papan(ar.papan, { bisa: null, label: 'Papan soal', onLangkah: coba }), ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  function mulai() {
    const { m, g } = D[i], c = new Catur(m.f), arah = g.w ? 'w' : 'b'; salah = 0; P.o.arah = arah; P._koordinat(); P.atur(m.f, { diam: true }); ar.hitung.textContent = 'Posisi ' + (i + 1) + ' dari ' + D.length;
    ar.sisi.innerHTML = '<p class="gil"><i class="' + (c.putih ? 'pt' : 'ht') + '"></i>' + (c.putih ? 'Putih' : 'Hitam') + ' jalan, langkah ' + m.no + '</p><h2>Lawan ' + esc(g.l) + ', ' + new Date(g.t * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' }) + '</h2><p>Di partai kamu memainkan <b class="nt">' + esc(N(m.m)) + '</b>. Cari yang lebih baik.</p><p class="ket" aria-live="polite"></p><div class="aksi">' + tombol('lihat', 'Lihat jawaban') + '</div>';
    sambung(ar.sisi, { lihat: () => { salah = 9; beres(); } }); mulaiT = Date.now(); clearInterval(kunciT);
    if (o.minDetik) { let s = o.minDetik; const T = () => { ket('Papan terbuka dalam ' + s + ' detik. Apa ancaman lawan?'); if (s-- <= 0) { clearInterval(kunciT); P.aturBisa(arah); ket('Sekarang jalankan pilihanmu.'); } }; T(); kunciT = setInterval(T, 1000); } else P.aturBisa(arah);
  }
  function coba(uci, c) {
    const { m, g } = D[i]; if (uci === m.pv[0]) { setTimeout(beres, 0); return true; }
    if (uci === m.u) { salah++; ket('Itu langkah yang kamu mainkan waktu itu. Cari yang lain.', 'buruk'); return false; }
    const z = c.salin(), mv = z.jalan(uci); if (z.mat()) { setTimeout(beres, 0); return true; } P.aturBisa(null); ket('Mesin memeriksa ' + N(mv.san) + '.');
    const k = Mesin.kurva(g.ra), saat = i;
    Mesin.nilai(z.fen(), { d: 12, ms: 1200, p: 3, tanda: 'sendiri' }).then(b => {
      if (tamat || saat !== i) return; const sisi = g.w ? 1 : -1, nilai = b && b[0] ? -Mesin.angka(b[0]) : null, turun = nilai === null ? 99 : Mesin.peluang(m.a * sisi, k) - Mesin.peluang(nilai, k);
      if (turun <= Mesin.ambang(k).kurang) { P.jalankan(uci); beres(N(mv.san) + ' juga bagus.'); }
      else { salah++; const s = b && b[0] ? z.uciKeSan(b[0].pv.slice(0, 1))[0] : null; ket(N(mv.san) + ' belum cukup' + (s ? '. Lawan menjawab ' + N(s) : '') + '.', 'buruk'); P.aturBisa(g.w ? 'w' : 'b'); P._gambar(); }
    }).catch(() => { P.aturBisa(g.w ? 'w' : 'b'); ket('Mesin belum siap. Coba langkah terbaik menurutmu.', 'buruk'); });
    return false;
  }
  function beres(tambahan) {
    clearInterval(kunciT); const { m, id } = D[i], ok = salah === 0, c = new Catur(m.f), san = c.uciKeSan(m.pv); if (ok) benar++; P.aturBisa(null); Srs.nilai(a.id, id, ok); L.catat(a.id, ['_sendiri'], ok, Date.now() - mulaiT); if (kx.maju) kx.maju(i + 1, benar);
    if (salah === 9) { P.jalankan(m.pv[0]); }
    ar.sisi.innerHTML = '<p class="cap ' + (ok ? 'baik' : 'buruk') + '">' + (ok ? 'Benar' : salah === 9 ? 'Ini jawabannya' : 'Akhirnya benar') + '</p>' + (tambahan ? '<p>' + esc(tambahan) + '</p>' : '') + '<p class="garis">' + san.slice(0, 5).map(s => '<b class="nt">' + esc(N(s)) + '</b>').join(' ') + '</p><p class="ket">' + esc(Mesin.jelaskan(m)) + '</p><div class="aksi">' + tombol('lanjut', i + 1 < D.length ? 'Posisi berikutnya' : 'Lihat hasil', 'utama') + '</div>';
    sambung(ar.sisi, { lanjut: () => { i++; if (i < D.length) mulai(); else { if (kx.selesai) kx.selesai({ n: D.length, b: benar }); penutup(ar, { besar: benar + ' dari ' + D.length, judul: 'Kesalahan lama yang sekarang kamu jawab benar.', rinci: ['Yang masih salah akan muncul lagi besok.'], keluar: kx.keluar }); } } }); ar.sisi.querySelector('.utama').focus({ preventScroll: true });
  }
  mulai();
}

/* ================= 3. endgame lawan mesin ================= */
const petaAkhir = () => new Map(root.AKHIR.map(x => [x.i, x]));
function akhir(w, a, o, kx) {
  const M = petaAkhir(), D = (o.id && o.id.length ? o.id : wajib(a)).map(i => M.get(i)).filter(Boolean); let i = 0, lulus = 0; const ar = arena(w, { judul: 'Endgame lawan mesin', keluar: () => { tamat = true; Mesin.batal('akhir'); kx.keluar(); } }); let tamat = false, sesiNo = 0;
  const P = new Papan(ar.papan, { bisa: null, label: 'Papan endgame', onLangkah: () => true, setelah: anakJalan }); let c0, x, n, awalNilai, rusak;
  const ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  const T = { mat: 'Skak matkan lawan', promosi: 'Menangkan posisi ini', unggul: 'Menangkan posisi ini', remis: 'Pertahankan remis' };
  function mulai() {
    x = D[i]; sesiNo++; n = 0; rusak = false; c0 = new Catur(x.f); P.o.arah = x.s; P._koordinat(); P.atur(x.f, { diam: true }); ar.hitung.textContent = 'Posisi ' + (i + 1) + ' dari ' + D.length; const st = L.baca('akhir', a.id)[x.i] || { run: 0 };
    ar.sisi.innerHTML = '<p class="gil"><i class="' + (x.s === 'w' ? 'pt' : 'ht') + '"></i>Kamu ' + (x.s === 'w' ? 'Putih' : 'Hitam') + '</p><h2>' + esc(x.j) + '</h2><p><b>' + T[x.g] + '.</b> ' + esc(x.p) + '</p><p class="ket" aria-live="polite">Mesin catur sedang disiapkan.</p><p class="run">' + (st.lulus ? 'Sudah lulus' : 'Benar beruntun ' + (st.run || 0) + ' dari 2') + '</p><div class="aksi">' + tombol('kunci', 'Beri petunjuk') + tombol('ulang', 'Ulangi') + (D.length > 1 ? tombol('lewat', 'Posisi lain') : '') + '</div>';
    sambung(ar.sisi, { kunci: () => ket(esc(x.k)), ulang: mulai, lewat: () => { i = (i + 1) % D.length; mulai(); } });
    const no = sesiNo; Mesin.siap().then(() => { if (tamat || no !== sesiNo) return; ket(x.g === 'remis' ? 'Bertahan ' + (x.n || 20) + ' langkah atau capai remis.' : 'Main sampai menang.'); if ((P.c.putih ? 'w' : 'b') === x.s) P.aturBisa(x.s); else mesinJalan(no); }).catch(e => ket('Mesin catur tidak bisa berjalan di peramban ini. ' + esc(e.message), 'buruk'));
  }
  async function anakJalan(uci) {
    n++; P.aturBisa(null); const no = sesiNo, h = P.c.selesai(); if (h) return tutup(h);
    const naik = uci.length === 5; const b = await Mesin.nilai(P.c.fen(), { d: 14, ms: 1500, p: 3, tanda: 'akhir' }); if (tamat || no !== sesiNo || !b || !b[0]) return;
    const v = -Mesin.angka(b[0]);                                    // dari sisi anak
    if (x.g !== 'remis' && x.c !== 0 && v < 100) return gagal('Langkah ini melepas kemenangan.', b[0]);
    if (x.g === 'remis' && v < -300) return gagal('Setelah ini posisimu kalah.', b[0]);
    if ((x.g === 'promosi' && naik && v > 500) || (x.g === 'unggul' && v > 700 && (naik || v > 9000))) return berhasil('Cukup. Dari sini kemenangannya sederhana.');
    if (x.g === 'remis' && n >= (x.n || 20)) return berhasil('Bertahan ' + n + ' langkah.');
    setTimeout(() => { if (tamat || no !== sesiNo) return; const u = b[0].pv[0]; P.jalankan(u); const g = P.c.selesai(); if (g) return tutup(g); P.aturBisa(x.s); ket(x.g === 'remis' ? 'Langkah ' + n + ' dari ' + (x.n || 20) + '.' : 'Bagus, masih menang.', 'baik'); }, 350);
  }
  async function mesinJalan(no) { const b = await Mesin.nilai(P.c.fen(), { d: 12, ms: 1000, p: 3, tanda: 'akhir' }); if (tamat || no !== sesiNo || !b || !b[0]) return; P.jalankan(b[0].pv[0]); P.aturBisa(x.s); }
  function tutup(h) { const putihKalah = P.c.putih; if (h === 'mat') return (putihKalah ? 'b' : 'w') === x.s ? berhasil('Skak mat.') : gagal('Kamu kena mat.'); return x.g === 'remis' ? berhasil('Remis: ' + h + '.') : gagal('Remis: ' + h + '.'); }
  const simpan = ok => { const s = Object.assign({}, L.baca('akhir', a.id)), z = Object.assign({ n: 0, b: 0, run: 0 }, s[x.i]); z.n++; if (ok) { z.b++; z.run++; } else z.run = 0; if (z.run >= 2) z.lulus = true; z.t = Date.now(); s[x.i] = z; Simpan.taruh('akhir-' + a.id, s); L.catat(a.id, ['_akhir'], ok, 0); return z; };
  function berhasil(t) { const z = simpan(true); lulus++; if (kx.maju) kx.maju(lulus, lulus); P.aturBisa(null); ar.sisi.innerHTML = '<p class="cap baik">Berhasil</p><h2>' + esc(x.j) + '</h2><p>' + esc(t) + '</p><p class="run">' + (z.lulus ? 'Lulus: dua kali benar berturut-turut.' : 'Benar beruntun ' + z.run + ' dari 2') + '</p><div class="aksi">' + tombol('ulang', z.lulus ? 'Main lagi' : 'Ulangi sekali lagi', z.lulus ? '' : 'utama') + tombol('lanjut', i + 1 < D.length ? 'Posisi berikutnya' : 'Selesai', z.lulus ? 'utama' : '') + '</div>'; aksiAkhir(); }
  function gagal(t, b) { simpan(false); P.aturBisa(null); const s = b ? P.c.uciKeSan(b.pv.slice(0, 1))[0] : null; if (b) P.aturPanah([{ dari: b.pv[0].slice(0, 2), ke: b.pv[0].slice(2, 4), w: 'buruk' }]); ar.sisi.innerHTML = '<p class="cap buruk">Belum</p><h2>' + esc(x.j) + '</h2><p>' + esc(t) + (s ? ' Lawan menjawab ' + esc(N(s)) + '.' : '') + '</p><p>' + esc(x.k) + '</p><div class="aksi">' + tombol('lanjut', i + 1 < D.length ? 'Posisi berikutnya' : 'Selesai') + tombol('ulang', 'Coba lagi', 'utama') + '</div>'; aksiAkhir(); }
  function aksiAkhir() { sambung(ar.sisi, { ulang: mulai, lanjut: () => { if (i + 1 < D.length) { i++; mulai(); } else { if (kx.selesai) kx.selesai({ n: D.length, b: Math.min(lulus, D.length) }); kx.keluar(); } } }); const u = ar.sisi.querySelector('.utama'); if (u) u.focus({ preventScroll: true }); }
  mulai();
}
/* posisi wajib sampai baris sekarang, yang belum lulus lebih dulu */
function wajib(a) { const b = KUR.posisi(a, new Date()).b, s = L.baca('akhir', a.id); return root.AKHIR.filter(x => x.b <= b).sort((p, q) => ((s[p.i] || {}).lulus ? 1 : 0) - ((s[q.i] || {}).lulus ? 1 : 0) || p.b - q.b).map(x => x.i); }

/* ================= 4. jalur pembukaan ================= */
function buka(w, a, o, kx) {
  const M = new Map(root.BUKA.map(x => [x.i, x])), b = KUR.posisi(a, new Date()).b, st = () => L.baca('buka', a.id); let D = (o.id && o.id.length ? o.id.map(i => M.get(i)).filter(Boolean) : root.BUKA.filter(x => x.b <= b && (!o.warna || x.s === o.warna)).sort((p, q) => ((st()[p.i] || {}).t || 0) - ((st()[q.i] || {}).t || 0)).slice(0, 8));
  let i = 0, ke = 0, salah = 0, total = 0, tamat = false; const ar = arena(w, { judul: 'Jalur pembukaan', keluar: () => { tamat = true; kx.keluar(); } }), P = new Papan(ar.papan, { bisa: null, label: 'Papan pembukaan', onLangkah: coba });
  let x, L0; const ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  function mulai() { x = D[i]; L0 = x.m.split(' '); ke = 0; salah = 0; P.o.arah = x.s; P._koordinat(); P.atur(Catur.AWAL, { diam: true }); ar.hitung.textContent = 'Jalur ' + (i + 1) + ' dari ' + D.length; gambar(); ket('Mainkan langkah ' + (x.s === 'w' ? 'Putih' : 'Hitam') + ' dari ingatan.'); giliran(); }
  function gambar() { const g = []; for (let k = 0; k < ke; k++) g.push((k % 2 ? '' : '<span class="no">' + (k / 2 + 1) + '.</span>') + '<b class="nt">' + esc(N(L0[k])) + '</b>'); ar.sisi.innerHTML = '<p class="gil"><i class="' + (x.s === 'w' ? 'pt' : 'ht') + '"></i>Kamu ' + (x.s === 'w' ? 'Putih' : 'Hitam') + '</p><h2>' + esc(x.j) + '</h2><p class="garis">' + (g.join(' ') || '&nbsp;') + '</p><p class="ket" aria-live="polite"></p><div class="aksi">' + tombol('bantu', 'Beri petunjuk') + tombol('ulang', 'Ulangi') + (D.length > 1 ? tombol('lewat', 'Jalur lain') : '') + '</div>'; sambung(ar.sisi, { bantu, ulang: mulai, lewat: () => { i = (i + 1) % D.length; mulai(); } }); }
  function giliran() { if (tamat) return; if (ke >= L0.length) return selesai(); const w0 = ke % 2 === 0; if (w0 === (x.s === 'w')) P.aturBisa(x.s); else { P.aturBisa(null); const y = x, k0 = ke; setTimeout(() => { if (tamat || y !== x || k0 !== ke) return; const m = P.c._cari(L0[ke]); P.jalankan(P.c._keluar(m, '-').uci); ke++; gambar(); giliran(); }, 420); } }
  function bantu() { const m = P.c._keluar(P.c._cari(L0[ke]), '-'); salah++; ket('Langkahnya <b class="nt">' + esc(N(L0[ke])) + '</b>.'); P.aturPanah([{ dari: m.dari, ke: m.ke }]); }
  function coba(uci) { const m = P.c._keluar(P.c._cari(L0[ke]), '-'); if (uci !== m.uci) { salah++; P.aturTanda({ [uci.slice(2, 4)]: 'salah' }); setTimeout(() => !tamat && P.aturTanda({}), 600); ket(salah > 1 ? 'Belum. ' + kapital(Notasi.NAMA_BUAH[m.buah]) + ' yang bergerak.' : 'Bukan itu jalurnya. Ingat idenya: ' + esc(x.p), 'buruk'); return false; } setTimeout(() => { ke++; gambar(); ket('Tepat.', 'baik'); giliran(); }, 0); return true; }
  function selesai() {
    P.aturBisa(null); const s = Object.assign({}, st()), z = Object.assign({ n: 0, b: 0, run: 0 }, s[x.i]), ok = salah === 0; z.n++; z.t = Date.now(); if (ok) { z.b++; z.run++; } else z.run = 0; if (z.run >= 3) z.lulus = true; s[x.i] = z; Simpan.taruh('buka-' + a.id, s); L.catat(a.id, ['_buka'], ok, 0); if (ok) total++; if (kx.maju) kx.maju(i + 1, total);
    const g = L0.map((v, k) => (k % 2 ? '' : '<span class="no">' + (k / 2 + 1) + '.</span>') + '<b class="nt">' + esc(N(v)) + '</b>').join(' ');
    ar.sisi.innerHTML = '<p class="cap ' + (ok ? 'baik' : 'buruk') + '">' + (ok ? 'Tanpa salah' : salah + ' kali salah atau dibantu') + '</p><h2>' + esc(x.j) + '</h2><p class="garis">' + g + '</p><p><b>Rencana:</b> ' + esc(x.p) + '</p><p class="run">' + (z.lulus ? 'Hafal: tiga kali tanpa salah.' : 'Tanpa salah beruntun ' + z.run + ' dari 3') + '</p><div class="aksi">' + tombol('ulang', 'Ulangi jalur ini', ok ? '' : 'utama') + tombol('lanjut', i + 1 < D.length ? 'Jalur berikutnya' : 'Selesai', ok ? 'utama' : '') + '</div>';
    sambung(ar.sisi, { ulang: mulai, lanjut: () => { if (i + 1 < D.length) { i++; mulai(); } else { if (kx.selesai) kx.selesai({ n: D.length, b: total }); kx.keluar(); } } }); ar.sisi.querySelector('.utama').focus({ preventScroll: true });
  }
  mulai();
}

/* ================= 5. partai model: tebak langkah ================= */
function model(w, a, o, kx) {
  const x = root.MODEL.find(z => z.i === o.id) || root.MODEL[0], S = x.m.split(' '), sisi = x.s, mulaiKe = (x.dari - 1) * 2 + (sisi === 'w' ? 0 : 1); let ke = 0, skor = 0, maks = 0, tamat = false, tebakan = 0;
  const ar = arena(w, { judul: x.p + ' lawan ' + x.h, keluar: () => { tamat = true; Mesin.batal('model'); kx.keluar(); } }), P = new Papan(ar.papan, { arah: sisi, bisa: null, label: 'Papan partai model', onLangkah: coba }); Mesin.siap().catch(() => {});
  const ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  function gambar() { const d = Math.max(0, ke - 8 - ke % 2), g = []; for (let k = d; k < ke; k++) g.push((k % 2 ? '' : '<span class="no">' + (k / 2 + 1) + '.</span>') + '<b class="nt">' + esc(N(S[k])) + '</b>'); ar.hitung.textContent = maks ? 'Skor ' + skor + ' dari ' + maks : ''; ar.sisi.innerHTML = '<p class="gil">' + esc(x.w + ', ' + x.y) + '</p><h2>' + esc(x.t) + '</h2><p class="garis">' + (d ? '<span class="no">...</span> ' : '') + (g.join(' ') || '&nbsp;') + '</p><p class="ket" aria-live="polite"></p><div class="aksi"></div>'; }
  const aksi = (h, m) => { const e = ar.sisi.querySelector('.aksi'); e.innerHTML = h; sambung(e, m); };
  function maju() { if (tamat) return; if (ke >= S.length) return selesai(); if (ke < mulaiKe || (ke % 2 === 0) !== (sisi === 'w')) { const k = ke; setTimeout(() => { if (tamat || k !== ke) return; P.jalankan(P.c._keluar(P.c._cari(S[ke]), '-').uci); ke++; gambar(); maju(); }, ke < mulaiKe ? 260 : 520); return; } tebakan = 0; P.aturBisa(sisi); ket('Giliranmu. Apa yang dimainkan ' + esc(sisi === 'w' ? x.p : x.h) + '?'); aksi(tombol('lihat', 'Lihat langkahnya') + tombol('henti', 'Cukup sampai sini'), { lihat: () => tampil(0, 'Langkahnya '), henti: selesai }); }
  function tampil(n, t) { P.aturBisa(null); maks += 3; skor += n; const u = P.c._keluar(P.c._cari(S[ke]), '-').uci; P.jalankan(u); ke++; gambar(); ket(t + '<b class="nt">' + esc(N(S[ke - 1])) + '</b>. ' + (n === 3 ? 'Tiga poin.' : n ? n + ' poin.' : ''), n >= 2 ? 'baik' : ''); setTimeout(maju, n === 3 ? 650 : 1300); }
  function coba(uci, c) {
    const benar = c._keluar(c._cari(S[ke]), '-').uci; if (uci === benar) { setTimeout(() => { maks += 3; skor += 3 - Math.min(2, tebakan); ke++; gambar(); ket('Tepat, sama dengan ' + esc(sisi === 'w' ? x.p : x.h) + '.', 'baik'); setTimeout(maju, 650); }, 0); return true; }
    const z = c.salin(), mv = z.jalan(uci), f0 = c.fen(); if (z.mat()) { setTimeout(() => { skor += 3; maks += 3; ket('Mat! Bahkan lebih cepat dari partainya.', 'baik'); selesai(); }, 0); return true; }
    if (!Mesin.jalan) { tebakan++; ket(N(mv.san) + ' bukan langkah partainya. Coba lagi atau lihat jawabannya.', 'buruk'); return false; }
    P.aturBisa(null); ket('Membandingkan ' + N(mv.san) + '.'); const k = ke;
    Promise.all([Mesin.nilai(f0, { d: 12, ms: 900, p: 3, tanda: 'model' }), Mesin.nilai(z.fen(), { d: 11, ms: 900, p: 3, tanda: 'model' })]).then(([p, q]) => { if (tamat || k !== ke) return; const l = p && q && p[0] && q[0] ? Mesin.peluang(Mesin.angka(p[0]), .0034) - Mesin.peluang(-Mesin.angka(q[0]), .0034) : 99; if (l <= 5) tampil(2, N(mv.san) + ' juga kuat. Di partai: '); else { tebakan++; if (tebakan >= 2) tampil(0, 'Langkah partainya '); else { ket(N(mv.san) + (l > 15 ? ' jauh lebih lemah.' : ' sedikit lebih lemah.') + ' Satu tebakan lagi.', 'buruk'); P.aturBisa(sisi); P._gambar(); } } }).catch(() => { P.aturBisa(sisi); });
    return false;
  }
  function selesai() { tamat = true; const p = maks ? Math.round(100 * skor / maks) : 0; if (maks) { const s = Object.assign({}, L.baca('model', a.id)), z = s[x.i] || {}; s[x.i] = { p: Math.max(p, z.p || 0), n: (z.n || 0) + 1, t: Date.now() }; Simpan.taruh('model-' + a.id, s); } if (kx.selesai) kx.selesai({ n: 1, b: 1, persen: p }); penutup(ar, { besar: maks ? p + '%' : 'Selesai', judul: x.t, rinci: [esc(x.l), maks ? 'Skor ' + skor + ' dari ' + maks + '.' : ''].filter(Boolean), keluar: kx.keluar, lagi: () => model(w, a, o, kx) }); }
  gambar(); ket('Pembukaan diputar dulu sampai langkah ' + x.dari + '.'); maju();
}

/* ================= 6. main lawan mesin dengan jam ================= */
const POSISI = {
  awal: ['Posisi awal', Catur.AWAL], perwira: ['Unggul satu kuda', 'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'], pion: ['Endgame pion, unggul satu pion', '8/5pk1/6p1/7p/P6P/6P1/5PK1/8 w - - 0 1'],
  benteng: ['Endgame benteng, unggul satu pion', '4r3/5pk1/6p1/7p/P6P/6P1/5PK1/R7 w - - 0 1'], duapion: ['Unggul dua pion', 'r4rk1/pp3pp1/2n4p/8/8/2N2P2/PPPP2PP/R4RK1 w - - 0 1']
};
function lawan(w, a, o, kx) {
  const ar = arena(w, { judul: 'Main lawan mesin', keluar: () => { tamat = true; clearInterval(detik); Mesin.batal('lawan'); kx.keluar(); } }); let tamat = false, detik = null, P = null, jm, sisi, tk, riw = [];
  const s0 = { posisi: o.fen ? 'khusus' : o.posisi || 'awal', tingkat: o.tingkat || 4, menit: o.menit === undefined ? 10 : o.menit, warna: o.warna || 'w' };
  function atur() {
    ar.papan.innerHTML = Papan.mini(o.fen || POSISI[s0.posisi === 'khusus' ? 'awal' : s0.posisi][1], s0.warna);
    ar.sisi.innerHTML = '<h2>Atur partai</h2><form class="form"><label for="lw-p">Mulai dari</label><select id="lw-p">' + (o.fen ? '<option value="khusus" selected>Posisi dari partaimu</option>' : '') + Object.entries(POSISI).map(([k, v]) => '<option value="' + k + '"' + (s0.posisi === k ? ' selected' : '') + '>' + v[0] + '</option>').join('') + '</select><label for="lw-t">Tingkat mesin</label><select id="lw-t">' + [1, 2, 3, 4, 5, 6, 7, 8].map(t => '<option' + (t === s0.tingkat ? ' selected' : '') + ' value="' + t + '">' + t + (t === 1 ? ', paling mudah' : t === 8 ? ', paling kuat' : '') + '</option>').join('') + '</select><label for="lw-m">Waktumu</label><select id="lw-m">' + [0, 3, 4, 5, 6, 10, 15, 30].map(m => '<option value="' + m + '"' + (m === s0.menit ? ' selected' : '') + '>' + (m ? m + ' menit' : 'Tanpa jam') + '</option>').join('') + '</select><label for="lw-w">Warnamu</label><select id="lw-w"><option value="w"' + (s0.warna === 'w' ? ' selected' : '') + '>Putih</option><option value="b"' + (s0.warna === 'b' ? ' selected' : '') + '>Hitam</option></select><button class="tb utama" type="submit">Mulai</button></form><p class="ket">Tidak ada langkah yang bisa ditarik kembali, sama seperti di turnamen.</p>';
    ar.sisi.querySelector('form').onsubmit = e => { e.preventDefault(); const v = i => ar.sisi.querySelector('#' + i).value; mulai(v('lw-p') === 'khusus' ? o.fen : cermin(POSISI[v('lw-p')][1], v('lw-p') !== 'awal' && v('lw-w') === 'b'), +v('lw-t'), +v('lw-m'), v('lw-w')); };
  }
  /* posisi unggul dibalik kalau anak memilih Hitam */
  function cermin(f, ya) { if (!ya) return f; const b = f.split(' '), t = b[0].split('/').reverse().join('/').replace(/[a-zA-Z]/g, c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()); return t + ' b ' + (b[2] === '-' ? '-' : 'KQkq') + ' - 0 1'; }
  function mulai(fen, t, menit, warna) {
    tk = t; sisi = warna; riw = []; jm = menit * 60; ar.papan.innerHTML = ''; P = new Papan(ar.papan, { fen, arah: sisi, bisa: null, label: 'Papan lawan mesin', onLangkah: () => true, setelah: () => { catat(); lanjut(); } });
    ar.sisi.innerHTML = '<p class="gil"><i class="' + (sisi === 'w' ? 'pt' : 'ht') + '"></i>Kamu ' + (sisi === 'w' ? 'Putih' : 'Hitam') + ', mesin tingkat ' + t + '</p>' + (menit ? '<p class="jam-b">' + jamTeks(jm) + '</p>' : '') + '<p class="garis"></p><p class="ket" aria-live="polite">Mesin catur sedang disiapkan.</p><div class="aksi">' + tombol('nyerah', 'Menyerah') + '</div>'; sambung(ar.sisi, { nyerah: () => akhiri(false, 'Kamu menyerah.') });
    Mesin.siap().then(() => { if (tamat) return; ket(''); if (menit) detik = setInterval(() => { if ((P.c.putih ? 'w' : 'b') === sisi) { jm--; const e = ar.sisi.querySelector('.jam-b'); if (e) { e.textContent = jamTeks(jm); e.classList.toggle('kritis', jm < 30); } if (jm <= 0) akhiri(false, 'Waktumu habis.'); } }, 1000); lanjut(); }).catch(e => ket('Mesin catur tidak bisa berjalan di peramban ini. ' + esc(e.message), 'buruk'));
  }
  const ket = (t, k) => { const e = ar.sisi.querySelector('.ket'); if (e) { e.innerHTML = t; e.className = 'ket ' + (k || ''); } };
  function catat(m) { const t = P.suara.textContent; riw.push(t); const e = ar.sisi.querySelector('.garis'); if (e) e.innerHTML = riw.slice(-10).map(x => '<b class="nt">' + esc(x) + '</b>').join(' '); }
  async function lanjut() {
    if (tamat) return; const h = P.c.selesai(); if (h) return h === 'mat' ? akhiri((P.c.putih ? 'b' : 'w') === sisi, 'Skak mat.') : akhiri(null, 'Remis: ' + h + '.');
    if ((P.c.putih ? 'w' : 'b') === sisi) return P.aturBisa(sisi);
    P.aturBisa(null); const t0 = Date.now(), u = await Mesin.main(P.c.fen(), tk, 'lawan'); if (tamat || !u) return; setTimeout(() => { if (tamat) return; P.jalankan(u); catat(); lanjut(); }, Math.max(0, 500 - (Date.now() - t0)));
  }
  function akhiri(menang, t) { if (tamat) return; clearInterval(detik); P.aturBisa(null); Mesin.batal('lawan'); tamat = true; L.catat(a.id, ['_lawan'], menang === true, 0); if (kx.selesai) kx.selesai({ n: 1, b: menang ? 1 : 0 }); penutup(ar, { besar: menang === null ? 'Remis' : menang ? 'Menang' : 'Kalah', judul: t, rinci: jm > 0 ? ['Sisa waktumu ' + jamTeks(jm) + '.'] : [], keluar: kx.keluar, lagi: () => lawan(w, a, o, kx), teksLagi: 'Main lagi' }); }
  atur();
}

/* ================= 7. cari petak ================= */
function koordinat(w, a, o, kx) {
  const ar = arena(w, { judul: 'Cari petak', keluar: () => { tamat = true; clearInterval(T); kx.keluar(); } }); let tamat = false, T = null, sisa = 30, n = 0, s = 0, mau = '', jalan = false, putaran = 0; const P = new Papan(ar.papan, { koordinat: false, label: 'Papan cari petak', onKetuk: ketuk }); P.atur('8/8/8/8/8/8/8/k6K w - - 0 1', { diam: true }); P.lBuah.style.display = 'none';
  const rek = () => Simpan.ambil('koor-' + a.id, { maks: 0 });
  const awal = () => { ar.sisi.innerHTML = '<h2>30 detik, sebanyak mungkin</h2><p>Nama petak muncul, sentuh petaknya di papan.</p><p class="run">Rekor ' + rek().maks + '</p><div class="aksi">' + tombol('mulai', 'Mulai', 'utama') + '</div>'; sambung(ar.sisi, { mulai }); };
  function mulai() { jalan = true; sisa = 30; n = s = 0; P.aturArah(putaran % 2 ? 'b' : 'w'); putaran++; ar.sisi.innerHTML = '<p class="target nt"></p><p class="ket" aria-live="polite"></p>'; baru(); T = setInterval(() => { sisa--; ar.hitung.textContent = sisa + ' detik'; if (sisa <= 0) habis(); }, 1000); }
  function baru() { let z; do z = 'abcdefgh'[Math.floor(Math.random() * 8)] + (1 + Math.floor(Math.random() * 8)); while (z === mau); mau = z; ar.sisi.querySelector('.target').textContent = z; }
  function ketuk(p) { if (!jalan) return; if (p === mau) { n++; P.aturTanda({ [p]: 'benar' }); baru(); } else { s++; P.aturTanda({ [p]: 'salah' }); } setTimeout(() => !tamat && P.aturTanda({}), 180); ar.sisi.querySelector('.ket').textContent = n + ' benar' + (s ? ', ' + s + ' salah' : ''); }
  function habis() { clearInterval(T); jalan = false; const r = rek(), rekor = n > r.maks; Simpan.taruh('koor-' + a.id, { maks: Math.max(n, r.maks), t: Date.now() }); L.catat(a.id, ['_koordinat'], true, 0); if (kx.maju) kx.maju(putaran, putaran); if (putaran >= (o.n || 3) && kx.selesai) kx.selesai({ n: putaran, b: putaran }); ar.sisi.innerHTML = '<div class="hasil"><p class="hs-b">' + n + '</p><p class="hs-j">' + (rekor ? 'Rekor baru!' : 'Rekormu ' + r.maks) + '</p><div class="aksi">' + tombol('lagi', 'Putaran berikutnya', 'utama') + tombol('selesai', 'Selesai') + '</div></div>'; sambung(ar.sisi, { lagi: mulai, selesai: kx.keluar }); }
  awal();
}

/* pintu masuk */
function jalankan(w, a, aksi, kx) {
  root.scrollTo(0, 0);
  switch (aksi.k) {
    case 'ulang': {                                          // yang jatuh tempo dulu, sisanya soal campuran setingkat
      const M = petaSoal(), n = aksi.n || 8, d = Srs.tempo(a.id).map(i => M.get(i)).filter(Boolean).slice(0, n), ada = new Set(d.map(p => p.i));
      const isi = d.concat(d.length < n ? pilihSoal(a, { tema: ['campur'], n: n * 2 }).filter(p => !ada.has(p.i)).slice(0, n - d.length) : []);
      return soal(w, a, { judul: d.length ? d.length < n ? d.length + ' soal jatuh tempo, sisanya campuran' : 'Soal jatuh tempo' : 'Soal campuran', tema: ['campur'], daftar: isi }, kx);
    }
    case 'soal': return soal(w, a, aksi, kx);
    case 'sendiri': return sendiri(w, a, aksi, kx);
    case 'akhir': return akhir(w, a, aksi, kx);
    case 'buka': return buka(w, a, aksi, kx);
    case 'model': return model(w, a, aksi, kx);
    case 'lawan': return lawan(w, a, aksi, kx);
    case 'koordinat': return koordinat(w, a, aksi, kx);
  }
}
root.Latihan = { jalankan, L, Srs, Rs, daftarSendiri, wajib, POSISI };
})(window);
