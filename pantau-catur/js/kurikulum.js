/* kurikulum.js: menyusun sesi latihan untuk tanggal apa pun, dari hari pertama sampai akhir Baris 8.
   Sumber isinya data/baris.js, data/minggu.js, dan data/silabus.js. */
(function (root) {
'use strict';
const KUR = root.KUR;
const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const JENIS = {
  taktik: 'Taktik dan endgame', partai: 'Partai latihan', kelas1: 'Kelas strategi', buka: 'Pembukaan dan perbaikan',
  libur: 'Libur', kelas2: 'Bedah partai', panjang: 'Partai panjang'
};
const POLA = ['taktik', 'partai', 'kelas1', 'buka', 'libur', 'kelas2', 'panjang'];
const TEMA = {
  gratis: ['Buah tidak dijaga', 'hangingPiece'], garpu: ['Garpu', 'fork'], ikatan: ['Ikatan', 'pin'], tusukan: ['Tusukan', 'skewer'],
  mat1: ['Mat 1 langkah', 'mateIn1'], mat2: ['Mat 2 langkah', 'mateIn2'], mat3: ['Mat 3 langkah', 'mateIn3'], mat4: ['Mat 4 langkah atau lebih', 'mateIn4'],
  terbuka: ['Serangan terbuka', 'discoveredAttack'], skakganda: ['Skak ganda', 'doubleCheck'], hapuspenjaga: ['Menghapus penjaga', 'capturingDefender'],
  barisbelakang: ['Mat baris belakang', 'backRankMate'], tercekik: ['Mat tercekik', 'smotheredMate'], pengalihan: ['Pengalihan', 'deflection'], umpan: ['Umpan', 'attraction'],
  terkurung: ['Buah terkurung', 'trappedPiece'], korban: ['Korban', 'sacrifice'], tenang: ['Langkah tenang', 'quietMove'], bertahan: ['Langkah bertahan', 'defensiveMove'],
  promosi: ['Promosi', 'promotion'], akhir: ['Taktik endgame', 'endgame'], tukar: ['Tukar yang untung', 'advantage'], campur: ['Campuran', 'mix'],
  'lx:anastasiaMate': ['Mat Anastasia', 'anastasiaMate'], 'lx:arabianMate': ['Mat Arab', 'arabianMate'], 'lx:bodenMate': ['Mat Boden', 'bodenMate'],
  'lx:dovetailMate': ['Mat ekor merpati', 'dovetailMate'], 'lx:hookMate': ['Mat kait', 'hookMate'], 'lx:doubleBishopMate': ['Mat dua gajah', 'doubleBishopMate'],
  'lx:intermezzo': ['Langkah sela', 'intermezzo'], 'lx:xRayAttack': ['Sinar-X', 'xRayAttack'], 'lx:attackingF2F7': ['Serangan f2 dan f7', 'attackingF2F7'],
  'lx:exposedKing': ['Raja terbuka', 'exposedKing'], 'lx:kingsideAttack': ['Serangan sayap raja', 'kingsideAttack'], 'lx:underPromotion': ['Promosi kurang', 'underPromotion'],
  'lx:zugzwang': ['Zugzwang', 'zugzwang'], 'lx:equality': ['Menyamakan posisi', 'equality'], 'lx:long': ['Variasi panjang', 'long']
};
const urlTema = t => 'https://lichess.org/training/' + (TEMA[t] ? TEMA[t][1] : 'mix');
const namaTema = t => TEMA[t] ? TEMA[t][0] : t;

/* ---------- tanggal (selalu waktu setempat) ---------- */
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const dari = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const tambah = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const indeksHari = d => (d.getDay() + 6) % 7;               // 0 Senin ... 6 Minggu
const senin = d => tambah(d, -indeksHari(d));
const selisihHari = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const panjang = d => HARI[indeksHari(d)] + ', ' + d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear();
const pendek = d => d.getDate() + ' ' + BULAN[d.getMonth()].slice(0, 3);
const bulanTahun = d => BULAN[d.getMonth()] + ' ' + d.getFullYear();

/* ---------- jadwal ---------- */
function mingguBaris(b, laju) {
  const x = KUR.BARIS[b - 1];
  return x.siklus ? Math.max(12, Math.round(x.minggu * (laju || 1) / 12) * 12) : x.minggu;
}
function jangkarAktif(p, t) {
  const j = (p.jangkar && p.jangkar.length ? p.jangkar : [{ t: iso(senin(new Date())), b: 1, m: 1 }]).slice().sort((a, b) => a.t < b.t ? -1 : 1);
  let a = j[0]; for (const x of j) if (x.t <= t) a = x;
  return a;
}
/* posisi kurikulum pada satu tanggal */
function posisi(p, tgl) {
  const t = iso(tgl), a = jangkarAktif(p, t), awal = senin(dari(a.t));
  let mg = Math.floor(selisihHari(awal, tgl) / 7);
  if (mg < 0) return { sebelum: true, mulai: awal, b: a.b, m: a.m, hari: indeksHari(tgl) };
  let b = a.b, m = (a.m || 1) - 1 + mg;
  while (b <= 8) { const n = mingguBaris(b, p.laju); if (m < n) return { b, m: m + 1, n, hari: indeksHari(tgl) }; m -= n; b++; }
  return { selesai: true, b: 8, m: mingguBaris(8, p.laju), n: mingguBaris(8, p.laju), hari: indeksHari(tgl) };
}
/* tanggal mulai dan selesai tiap baris */
function jadwalBaris(p) {
  const a = (p.jangkar || [])[(p.jangkar || []).length - 1] || { t: iso(senin(new Date())), b: 1, m: 1 };
  let d = tambah(senin(dari(a.t)), -((a.m || 1) - 1) * 7); const o = [];
  for (let b = 1; b <= 8; b++) {
    if (b < a.b) { o.push({ b, lewat: true }); continue; }
    const n = mingguBaris(b, p.laju), s = tambah(d, n * 7 - 1); o.push({ b, mulai: d, selesai: s, minggu: n }); d = tambah(s, 1);
  }
  return o;
}
function hariKe(p, tgl) {
  const a = (p.jangkar || [])[0]; if (!a) return null;
  const j = jadwalBaris(p), akhir = j[7].selesai, awal = senin(dari(a.t));
  return { ke: selisihHari(awal, tgl) + 1, total: selisihHari(awal, akhir) + 1 };
}

/* ---------- isi satu minggu ---------- */
function topik(daftar, w, L) {
  const n = daftar.length, i = Math.min(n - 1, Math.floor(w * n / L)), pertama = Math.ceil(i * L / n - 1e-9);
  return { i, x: daftar[i], langkah: w - pertama };
}
function isiMinggu(p, pos) {
  const B = KUR.BARIS[pos.b - 1], kb = KUR.KEBIASAAN[(pos.b * 5 + pos.m - 1) % KUR.KEBIASAAN.length];
  if (!B.siklus) {
    const g = KUR.MINGGU[pos.b][pos.m - 1];
    return { jenis: g.pola || (g.uji ? 'belajar' : 'belajar'), rinci: g, fokus: g.f, kebiasaan: kb, uji: g.uji || null };
  }
  const c = Math.floor((pos.m - 1) / 12), w = (pos.m - 1) % 12, siklus = pos.n / 12, L = siklus * 10;
  if (w === 10) return { jenis: 'ujian', fokus: 'Ujian siklus ' + (c + 1), siklus: c + 1, dari: siklus, kebiasaan: kb };
  if (w === 11) return { jenis: 'pulih', fokus: 'Pekan pemulihan', siklus: c + 1, dari: siklus, kebiasaan: kb };
  const k = c * 10 + w, S = KUR.SILABUS[pos.b], o = { jenis: 'belajar', siklus: c + 1, dari: siklus, pekan: w + 1, kebiasaan: kb };
  for (const t of ['T', 'A', 'S', 'P', 'M']) { const z = topik(S[t], k, L), th = KUR.TAHAP[t]; o[t] = { judul: z.x[0], inti: z.x[1], kait: z.x[2] || null, tahap: th[Math.min(z.langkah, th.length - 1)], langkah: z.langkah + 1 }; }
  if (pos.b >= 6) o.fase = w < 4 ? 'Akumulasi' : w < 8 ? 'Intensifikasi' : 'Turnamen';
  if (o.fase === 'Turnamen') o.jenis = 'turnamen';
  o.fokus = o.S.judul;
  return o;
}

/* ---------- pembuat blok ---------- */
const bl = (j, menit, judul, isi, aksi, lain) => Object.assign({ j, menit, judul, isi, aksi: aksi || null }, lain || {});
const kapital = s => s.charAt(0).toUpperCase() + s.slice(1);
function blSoal(menit, tema, isi) {
  const dalam = tema.filter(t => !t[0].startsWith('lx:') && t[0] !== 'koordinat'), luar = tema.filter(t => t[0].startsWith('lx:'));
  const o = [];
  if (dalam.length) {
    const n = dalam.reduce((a, t) => a + t[1], 0), m = luar.length ? Math.round(menit * n / tema.reduce((a, t) => a + t[1], 0)) : menit;
    o.push(bl('soal', m, dalam.map(t => namaTema(t[0]) + ' ' + t[1]).join(', '), isi || 'Tanpa batas waktu. Sebut jawabannya dulu, baru gerakkan buah. Target 80% benar.', { k: 'soal', tema: dalam.map(t => t[0]), n }));
  }
  if (luar.length) {
    const m = dalam.length ? Math.max(5, menit - o[0].menit) : menit;
    o.push(bl('luar', m, luar.map(t => namaTema(t[0]) + ' ' + t[1]).join(', '), 'Tema ini dikerjakan di Lichess, gratis tanpa batas. Catat jumlah yang benar.', { k: 'luar', tautan: luar.map(t => [namaTema(t[0]), urlTema(t[0])]) }));
  }
  return o;
}
const blAkhir = (menit, id, isi) => bl('akhir', menit, 'Endgame lawan mesin', isi || 'Lulus kalau benar dua kali berturut-turut.', { k: 'akhir', id });
const blBuka = (menit, id, isi) => bl('buka', menit, 'Latih jalur pembukaan', isi || 'Main tiap jalur tiga kali sambil menyebutkan rencananya.', { k: 'buka', id });
const blModel = (menit, id, isi) => bl('model', menit, 'Partai model: tebak langkah', isi || 'Tutup langkah berikutnya, tebak, lalu bandingkan.', { k: 'model', id });
const blSendiri = (menit, n) => bl('sendiri', menit, 'Soal dari partaimu sendiri', 'Posisi tempat kamu pernah salah. Cari langkah yang seharusnya.', { k: 'sendiri', n });
const blUlang = menit => bl('ulang', menit, 'Ulang soal yang jatuh tempo', 'Soal yang pernah salah muncul lagi dengan jarak yang makin panjang.', { k: 'ulang', n: 6 });
const blMain = (menit, dasar, inc, isi, judul, kali) => bl('main', menit, judul || 'Satu partai ' + dasar + '+' + inc, isi, { k: 'main', dasar, inc }, { auto: 'partai', minTotal: Math.min(25, dasar + inc * 40 / 60), kali: kali || 1 });
const blBedah = (menit, isi) => bl('bedah', menit, 'Bedah sendiri dulu', isi || 'Tandai tiga momen penting tanpa mesin, tulis pendapatmu, baru jalankan analisis.', { k: 'bedah' });
const blCatat = (menit, isi) => bl('catat', menit, 'Tulis satu pelajaran', isi || 'Satu kalimat saja: apa yang akan kulakukan berbeda besok.', { k: 'catat' });
const blBebas = (j, menit, judul, isi) => bl(j, menit, judul, isi, null);
const blLawan = (menit, isi, atur) => bl('lawan', menit, 'Latihan jam', isi, Object.assign({ k: 'lawan' }, atur || {}));
const kelas = (p, menit, isi) => bl('kelas', menit, p.pelatih === false ? 'Belajar bersama orang tua' : 'Kelas dengan pelatih', isi, null);
const blFisik = menit => blBebas('fisik', menit, 'Fisik', 'Lari, renang, atau badminton. Partai lima jam butuh badan yang kuat.');

function aturJam(teks) {
  if (/perwira/.test(teks)) return { posisi: 'perwira', tingkat: +(/tingkat (\d)/.exec(teks) || [0, 4])[1], menit: +(/(\d+) menit/.exec(teks) || [0, 5])[1] };
  if (/[Ee]ndgame pion/.test(teks)) return { posisi: 'pion', tingkat: 5, menit: 5 };
  if (/[Ee]ndgame benteng/.test(teks)) return { posisi: 'benteng', tingkat: 5, menit: 6 };
  if (/dua pion|kualitas/.test(teks)) return { posisi: 'duapion', tingkat: 6, menit: 5 };
  return {};
}

/* ---------- templat harian ---------- */
function harian1(p, jenis, g, pos) {
  const cerita = ['opera', 'legal', 'greco1', 'reti1910', 'edlasker', 'adams'], ko = g.t.filter(t => t[0] === 'koordinat'), so = g.t.filter(t => t[0] !== 'koordinat');
  const soal = ko.length ? [bl('koordinat', 10, 'Cari petak', 'Putaran 30 detik. Kalahkan rekormu sendiri.', { k: 'koordinat', n: ko[0][1] })] : blSoal(15, so, 'Pelan-pelan. Lihat semua skak dan semua makan dulu.');
  switch (jenis) {
    case 'taktik': return { judul: g.f, blok: [kelas({ pelatih: false }, 15, g.k), ...soal, blCatat(5, 'Ceritakan ke orang tua apa yang baru kamu pelajari.')] };
    case 'partai': return { judul: 'Main satu partai', blok: [blMain(25, 10, 5, 'Lawan orang tua, teman, atau bot. Tidak ada langkah yang ditarik kembali.'), blBebas('cerita', 5, 'Cerita partai', 'Bagian mana yang paling seru?')] };
    case 'kelas1': return { judul: g.f + ', lanjutan', blok: [blBebas('mini', 20, 'Permainan mini', g.main), ...soal.map(b => Object.assign({}, b, { menit: 15 }))] };
    case 'buka': return { judul: 'Main dan nilai sepuluh langkah pertama', blok: [blMain(30, 10, 5, 'Tiga aturan: kuasai tengah, keluarkan buah, rokade.'), g.b ? blBuka(10, g.b, 'Cukup lima langkah pertama.') : blBebas('nilai', 10, 'Nilai pembukaanmu', 'Beri bintang untuk tiap aturan yang diikuti.')] };
    case 'kelas2': return { judul: 'Partai penuh dan cerita partai terkenal', blok: [blMain(30, 15, 10, 'Partai terpanjang pekan ini.'), g.a ? blAkhir(15, g.a, 'Tiga kali, tanpa pat.') : blBebas('mini', 15, 'Permainan mini', g.main), blModel(15, cerita[(pos.m - 1) % cerita.length], 'Lihat bersama, tebak beberapa langkah.')] };
    case 'panjang': return { judul: g.uji ? 'Hari ujian kecil' : 'Catur keluarga', blok: g.uji ? [bl('uji', 30, 'Ujian', g.uji, { k: 'soal', tema: so.map(t => t[0]), n: 20 }), blCatat(5)] : [blBebas('mini', 25, 'Main dengan keluarga', 'Aturan bebas. Yang penting senang.'), blUlang(10), blCatat(5, 'Apa yang paling kamu suka pekan ini?')] };
  }
}

function harian23(p, jenis, g, pos, kx) {
  const uji = !!g.uji;
  if (g.pola === 'simulasi') switch (jenis) {
    case 'taktik': return { judul: '20 soal berjam dan posisi wajib', blok: [bl('soal', 30, '20 soal campuran dalam 30 menit', 'Seperti turnamen: tanpa petunjuk tema.', { k: 'soal', tema: ['campur'], n: 20, jam: 30 }), blAkhir(25, g.a, g.ax || 'Tiap posisi sekali, dengan jam.')] };
    case 'partai': return { judul: 'Sparring 90+30', blok: [blMain(150, 90, 30, g.sel, 'Sparring 90+30'), blCatat(5, 'Tulis sisa waktu di langkah 10, 20, 30, dan 40.')] };
    case 'kelas1': return { judul: 'Bedah sparring', blok: [kelas(p, 75, g.k), blSendiri(15, 5)] };
    case 'buka': return { judul: 'Persiapan ringan', blok: [g.b ? blBuka(25, g.b, 'Tiap jalur dimainkan sekali.') : bl('soal', 15, '10 soal mudah', g.bx, { k: 'soal', tema: ['mat1', 'gratis'], n: 10 })] };
    case 'kelas2': return { judul: g.sab ? 'Simulasi hari pertama' : 'Sparring kedua', blok: [blMain(150, 60, 30, g.sab || 'Sparring kedua atau turnamen.', g.sab ? 'Dua partai 60+30' : 'Partai 60+30'), blCatat(5)] };
    case 'panjang': return { judul: uji ? 'Simulasi hari kedua' : 'Bedah ringan', blok: uji ? [blMain(180, 60, 30, g.min, 'Dua partai 60+30'), blBebas('uji', 15, 'Hasil ujian', g.uji)] : [blBedah(30, g.min), blCatat(10)] };
  }
  if (g.pola === 'taper') switch (jenis) {
    case 'taktik': return { judul: g.n + ' soal dan posisi wajib', blok: [bl('soal', 20, g.n + ' soal, santai', 'Tanpa batas waktu. Tujuannya percaya diri.', { k: 'soal', tema: ['mat2', 'garpu', 'gratis'], n: g.n }), blAkhir(15, g.a, 'Sekali saja untuk tiap posisi.')] };
    case 'partai': return /15\+10/.test(g.sel) ? { judul: 'Dua partai, beban ringan', blok: [blMain(60, 15, 10, g.sel, 'Dua partai 15+10', 2)] } : { judul: 'Satu partai, beban ringan', blok: [blMain(90, 60, 30, g.sel, 'Partai latihan')] };
    case 'kelas1': return { judul: 'Kelas singkat', blok: [kelas(p, 60, g.k)] };
    case 'buka': return { judul: 'Ulang repertoar', blok: [g.b ? blBuka(25, g.b, 'Tidak ada jalur baru.') : blBebas('siap', 25, 'Persiapan', g.bx)] };
    case 'kelas2': return { judul: 'Ringan', blok: [blBebas('ringan', 60, 'Kegiatan hari ini', g.sab)] };
    case 'panjang': return { judul: 'Istirahat aktif', blok: [blBebas('ringan', 20, 'Kegiatan hari ini', g.min)] };
  }
  const n = pos.b === 2 ? 5 : 6;
  switch (jenis) {
    case 'taktik': return { judul: g.f, blok: [bl('soal', 5, 'Pemanasan: 5 mat satu langkah', 'Cepat tetapi tetap lihat semua skak.', { k: 'soal', tema: ['mat1'], n: 5 }), ...blSoal(23, g.t), blAkhir(15, g.a, g.ax), blCatat(3)] };
    case 'partai': return { judul: 'Dua partai, lalu cari kesalahanmu sendiri', blok: [blMain(60, 15, 10, g.sel, 'Dua partai 15+10', 2), blBedah(25), blCatat(5)] };
    case 'kelas1': return { judul: 'Kelas: ' + g.k.split('.')[0], blok: [kelas(p, 60, g.k), blBebas('pr', 25, 'Pekerjaan rumah', g.pr), blUlang(5)] };
    case 'buka': return { judul: g.b ? 'Pembukaan pekan ini' : 'Menambal repertoar', blok: [g.b ? blBuka(20, g.b) : bl('buka', 20, 'Menambal repertoar', g.bx, { k: 'buka', id: [] }), kx && kx.kelemahan ? kx.kelemahan(15) : blSendiri(15, n), blUlang(7), blCatat(3)] };
    case 'kelas2': return { judul: 'Bedah partai dan partai model', blok: [kelas(p, 75, 'Bedah partai Selasa. Orang tua atau pelatih bertanya: rencanamu apa di sini?'), g.m ? blModel(40, g.m) : blBebas('model', 40, 'Partai model', g.mx), blCatat(5)] };
    case 'panjang': return uji
      ? { judul: 'Ujian akhir bulan', blok: [bl('uji', 60, 'Ujian', g.uji, { k: 'soal', tema: g.t.map(t => t[0]).filter(t => !t.startsWith('lx:')).concat(['campur']).slice(0, 4), n: 20 }), blAkhir(25, g.a, 'Tiap posisi dua kali berturut-turut benar.'), blBebas('rapat', 15, 'Rapat 15 menit dengan orang tua', 'Baca laporan pekan ini. Pilih satu hal untuk bulan depan.')] }
      : { judul: 'Dua partai akhir pekan', blok: [blMain(90, 15, 10, 'Dua partai 15+10, atau turnamen kalau ada. Ini partai terpenting pekan ini.', 'Dua partai 15+10 atau turnamen', 2), blLawan(20, g.j, aturJam(g.j || '')), blBebas('rapat', 10, 'Rapat 10 menit dengan orang tua', 'Baca laporan pekan ini bersama.')] };
  }
}

function harianAtas(p, jenis, w, pos, kx) {
  const b = pos.b, B = KUR.BARIS[b - 1], T = w.T, A = w.A, S = w.S, P = w.P, M = w.M;
  const nSoal = b === 4 ? 12 : b === 5 ? 10 : 6;
  const taktik = m => bl('soal', m, T.judul, T.inti + ' ' + T.tahap, { k: 'soal', tema: [T.kait || 'campur'], n: nSoal, sulit: true });
  const akhir = m => A.kait ? bl('akhir', m, A.judul, A.inti + ' ' + A.tahap, { k: 'akhir', id: A.kait }) : blBebas('akhir', m, A.judul, A.inti + ' ' + A.tahap);
  const buka = m => P.kait ? bl('buka', m, P.judul, P.inti + ' ' + P.tahap, { k: 'buka', id: P.kait }) : blBebas('buka', m, P.judul, P.inti + ' ' + P.tahap);
  const model = m => M.kait ? bl('model', m, M.judul, M.inti + ' ' + M.tahap, { k: 'model', id: M.kait }) : blBebas('model', m, M.judul, M.inti + ' ' + M.tahap);
  const lemah = m => kx && kx.kelemahan ? kx.kelemahan(m) : blSendiri(m, 8);
  const sparring = m => blBebas('sparring', m, 'Sparring posisi', 'Main posisi dari topik "' + S.judul + '" dua kali, bergantian warna.');

  if (w.jenis === 'ujian') switch (jenis) {
    case 'taktik': return { judul: 'Ujian taktik', blok: [bl('uji', b >= 6 ? 120 : 60, 'Ujian taktik', 'Soal campuran, variasi ditulis penuh. Lulus kalau 70% benar.', { k: 'soal', tema: ['campur'], n: b >= 6 ? 12 : 20, sulit: true }), blCatat(5)] };
    case 'partai': return { judul: 'Partai penilaian', blok: [blMain(120, 60, 30, 'Lawan setingkat atau sedikit lebih kuat.', 'Partai penilaian 60+30'), blBedah(30)] };
    case 'kelas1': return { judul: 'Ujian strategi', blok: [kelas(p, 90, 'Enam posisi, 10 menit per posisi. Tulis rencana dua kalimat, lalu bahas.')] };
    case 'buka': return { judul: 'Ujian pembukaan', blok: [bl('buka', 40, 'Ujian pembukaan', 'Sepuluh jalur acak, paling banyak dua salah.', { k: 'buka', id: [] }), blUlang(15)] };
    case 'kelas2': return { judul: 'Ujian endgame', blok: [bl('uji', 60, 'Ujian endgame', 'Semua posisi wajib sampai tingkat ini, masing-masing sekali.', { k: 'akhir', id: [], ujian: true }), kelas(p, 45, 'Bedah partai penilaian.')] };
    case 'panjang': return { judul: 'Evaluasi siklus', blok: [blBebas('rapat', 45, 'Evaluasi siklus ' + w.siklus, 'Anak, orang tua, dan pelatih: apa yang naik, apa yang macet, apa yang dibuang. Cek syarat naik baris.'), blBebas('atur', 15, 'Susun turnamen', 'Pilih turnamen untuk 12 pekan ke depan.')] };
  }
  if (w.jenis === 'pulih') switch (jenis) {
    case 'taktik': return { judul: 'Soal ringan', blok: [bl('soal', 15, '10 soal mudah', 'Hanya untuk menjaga mata.', { k: 'soal', tema: ['mat1', 'mat2', 'garpu'], n: 10 })] };
    case 'partai': return { judul: 'Catur senang-senang', blok: [blBebas('bebas', 40, 'Catur acak, tandem, atau blitz dengan teman', 'Tidak dicatat dan tidak dianalisis.')] };
    case 'buka': return { judul: 'Soal ringan', blok: [bl('soal', 15, '10 soal mudah', 'Berhenti kapan saja kalau bosan.', { k: 'soal', tema: ['gratis', 'barisbelakang', 'mat2'], n: 10 })] };
    case 'kelas2': return { judul: 'Hari keluarga', blok: [blBebas('bebas', 60, 'Kegiatan di luar rumah', 'Tanpa catur.')] };
    default: return { judul: 'Libur', libur: true, blok: [] };
  }
  if (w.jenis === 'turnamen') switch (jenis) {
    case 'taktik': return { judul: 'Persiapan turnamen', blok: [blBebas('siap', 60, 'Persiapan lawan', 'Format tetap: kebiasaan lawan, jalur yang dipilih, dua ide, rencana cadangan.'), bl('soal', 20, '8 soal sedang', 'Pemanasan, jangan sampai lelah.', { k: 'soal', tema: ['campur'], n: 8 }), blFisik(30)] };
    case 'panjang': return { judul: 'Babak terakhir dan catatan', blok: [blBebas('babak', 240, 'Babak terakhir', 'Kalau tidak ada turnamen, mainkan satu partai klasik 90+30.'), blCatat(20, 'Tulis tiga keputusan terbaik dan tiga terburuk dari turnamen ini.')] };
    default: return { judul: 'Hari babak', blok: [bl('soal', 10, '5 soal mudah', 'Pemanasan sebelum babak.', { k: 'soal', tema: ['mat2', 'garpu'], n: 5 }), blBebas('siap', 45, 'Persiapan babak', 'Satu jalur, dua ide. Tidak ada hafalan baru.'), blBebas('babak', 240, 'Babak turnamen', 'Kalau tidak ada turnamen pekan ini, mainkan partai klasik lawan sparring.'), blBebas('pulih', 30, 'Setelah babak', 'Makan, jalan kaki, tinjau paling lama 15 menit.')] };
  }
  if (b === 4) switch (jenis) {
    case 'taktik': return { judul: T.judul, blok: [blUlang(5), taktik(30), bl('soal', 15, 'Kalkulasi tanpa menggerakkan buah', 'Tiga soal. Ucapkan variasi sampai posisi tenang.', { k: 'soal', tema: ['mat3', 'korban'], n: 3, sulit: true }), akhir(25), blCatat(5)] };
    case 'partai': return { judul: 'Satu partai panjang, lalu cari kesalahanmu sendiri', blok: [blMain(100, 45, 15, 'Kebiasaan pekan ini: ' + w.kebiasaan[0].toLowerCase() + '.'), blBedah(30)] };
    case 'kelas1': return { judul: S.judul, blok: [kelas(p, 85, S.inti + ' ' + S.tahap), blBebas('pr', 35, 'Pekerjaan rumah', 'Dua posisi bertema "' + S.judul + '": tulis rencana kedua pihak.')] };
    case 'buka': return { judul: P.judul, blok: [buka(35), lemah(20), blUlang(20), blCatat(5)] };
    case 'kelas2': return { judul: 'Bedah partai dan ' + M.judul, blok: [kelas(p, 80, 'Bedah partai Selasa dan partai turnamen terakhir.'), model(45), blCatat(5)] };
    case 'panjang': return { judul: 'Partai klasik akhir pekan', blok: [blMain(120, 60, 30, 'Turnamen, atau partai klasik lawan sparring.', 'Partai klasik'), blLawan(20, 'Endgame benteng unggul satu pion lawan mesin tingkat 6, waktu 6 menit.', { posisi: 'benteng', tingkat: 6, menit: 6 }), blBebas('rapat', 10, 'Rapat 10 menit dengan orang tua', 'Baca laporan pekan ini bersama.')] };
  }
  if (b === 5) switch (jenis) {
    case 'taktik': return { judul: T.judul, blok: [blUlang(10), taktik(45), akhir(40), blBebas('baca', 15, 'Baca strategi', S.judul + '. ' + S.inti)] };
    case 'partai': return { judul: 'Partai 60+30 dan analisis sendiri', blok: [blMain(100, 60, 30, 'Kebiasaan pekan ini: ' + w.kebiasaan[0].toLowerCase() + '.'), blBedah(30)] };
    case 'kelas1': return { judul: S.judul, blok: [kelas(p, 90, S.inti + ' ' + S.tahap), blBebas('pr', 45, 'Pekerjaan rumah', 'Tiga posisi bertema "' + S.judul + '", 10 menit per posisi, tertulis.')] };
    case 'buka': return { judul: P.judul, blok: [buka(50), lemah(25), model(30)] };
    case 'kelas2': return { judul: 'Analisis partai sendiri', blok: [kelas(p, 90, 'Bawa satu partai yang sudah kamu analisis sendiri tanpa mesin.'), sparring(60)] };
    case 'panjang': return { judul: 'Partai klasik akhir pekan', blok: [blMain(150, 90, 30, 'Turnamen, atau partai klasik lawan sparring yang lebih kuat.', 'Partai klasik'), blLawan(20, 'Posisi unggul dari partaimu sendiri lawan mesin tingkat 7, waktu 5 menit.', { posisi: 'duapion', tingkat: 7, menit: 5 }), blBebas('rapat', 10, 'Rapat pekan', 'Baca laporan pekan ini bersama.')] };
  }
  const f = { 6: [60, 60, 30, 80, 45, 45, 120, 60, 75, 75, 120, 60, 160], 7: [75, 60, 45, 120, 60, 30, 150, 60, 90, 60, 150, 60, 170], 8: [90, 75, 45, 150, 60, 30, 180, 60, 100, 60, 180, 60, 180] }[b];
  const tajam = w.fase === 'Intensifikasi';
  switch (jenis) {
    case 'taktik': return { judul: T.judul, blok: [taktik(f[0]), akhir(f[1]), blFisik(f[2]), blCatat(10)] };
    case 'partai': return { judul: P.judul, blok: [buka(f[3]), model(f[4]), bl('soal', f[5], 'Taktik cepat', tajam ? 'Dua belas soal dengan jam.' : 'Dua belas soal tanpa jam.', { k: 'soal', tema: ['campur'], n: 12, sulit: true, jam: tajam ? f[5] : 0 }), blCatat(10)] };
    case 'kelas1': return { judul: S.judul, blok: [kelas(p, f[6], S.inti + ' ' + S.tahap), blBebas('pr', f[7], 'Pekerjaan rumah', 'Empat posisi bertema "' + S.judul + '", tertulis, tanpa mesin.')] };
    case 'buka': return { judul: tajam ? 'Sparring dan ' + M.judul : S.judul + ' dan ' + M.judul, blok: [tajam ? sparring(f[8]) : blBebas('strategi', f[8], S.judul, S.inti + ' Kumpulkan contoh baru ke file sendiri.'), model(f[9]), lemah(20)] };
    case 'kelas2': return { judul: 'Analisis partai sendiri', blok: [blBebas('analisis', f[10], 'Analisis mendalam', 'Satu partai resmi. Tanpa mesin sampai semua pertanyaan tertulis.'), sparring(f[11])] };
    case 'panjang': return { judul: 'Latih tanding klasik', blok: [blMain(f[12], 90, 30, 'Lawan sparring setingkat atau lebih kuat.', 'Partai klasik 90+30'), blCatat(20, 'Tulis waktu yang dipakai di tiga posisi kritis.')] };
  }
}

const LOMBA = [
  blBebas('siap', 10, 'Pagi', 'Sarapan cukup. Lima sampai sepuluh soal mudah, paling lama 10 menit.'),
  blBebas('siap', 15, '30 menit sebelum babak', 'Lihat sekilas jalur pembukaan. Tidak ada hafalan baru. Toilet, minum, tiga napas panjang.'),
  blBebas('babak', 180, 'Selama babak', 'Tulis langkah lawan dulu. Cek tiga pertanyaan, jalan, tekan jam, tulis.'),
  blBebas('pulih', 20, 'Setelah babak', 'Salaman. Makan dan jalan kaki. Kalau kalah: 10 menit tanpa catur, satu kalimat pelajaran, selesai.'),
  blBebas('malam', 15, 'Malam', 'Tinjau paling lama 15 menit: satu hal bagus, satu hal untuk besok. Tidur lebih awal.')
];

function turnamenPada(p, t) { return (p.turnamen || []).find(x => x.dari <= t && t <= (x.sampai || x.dari)) || null; }
function turnamenDekat(p, tgl) {
  const t = iso(tgl); let o = null;
  for (const x of p.turnamen || []) if (x.dari > t) { const s = selisihHari(tgl, dari(x.dari)); if (!o || s < o.sisa) o = { x, sisa: s }; }
  return o;
}

/* sesi lengkap untuk satu tanggal */
function sesi(p, tgl, kx) {
  const pos = posisi(p, tgl), t = iso(tgl), pola = p.pola && p.pola.length === 7 ? p.pola : POLA, jenis = pola[indeksHari(tgl)];
  const o = { tanggal: t, pos, jenis, libur: false, blok: [], menit: 0 };
  if (pos.sebelum) return Object.assign(o, { judul: 'Program belum mulai', libur: true, tema: 'Mulai ' + panjang(pos.mulai) });
  const w = isiMinggu(p, pos); o.minggu = w; o.tema = w.fokus; o.kebiasaan = w.kebiasaan;
  const lomba = turnamenPada(p, t);
  if (lomba || w.jenis === 'lomba') return beriId(Object.assign(o, { judul: lomba ? lomba.nama : 'Hari Kejurnas', lomba: lomba || { nama: 'Kejurnas' }, blok: LOMBA.map(x => Object.assign({}, x)) }));
  if (w.jenis === 'libur') return Object.assign(o, { judul: 'Satu pekan tanpa catur', libur: true, tema: 'Libur penuh setelah Kejurnas' });
  const dekat = turnamenDekat(p, tgl);
  if (dekat && dekat.sisa <= 2 && jenis !== 'libur') {
    return beriId(Object.assign(o, { judul: 'Menjelang ' + dekat.x.nama, blok: [bl('soal', 15, '10 soal mudah', 'Tujuannya percaya diri, bukan belajar hal baru.', { k: 'soal', tema: ['mat1', 'mat2', 'gratis'], n: 10 }), bl('buka', 15, 'Lihat repertoar', 'Tiap jalur sekali, tanpa jalur baru.', { k: 'buka', id: [] }), blBebas('siap', 10, 'Siapkan tas', 'Pulpen, air, camilan, jaket. Tidur lebih awal.')] }));
  }
  if (jenis === 'libur') return Object.assign(o, { judul: 'Hari libur catur', libur: true });
  const h = pos.b === 1 ? harian1(p, jenis, w.rinci, pos) : pos.b <= 3 ? harian23(p, jenis, w.rinci, pos, kx) : harianAtas(p, jenis, w, pos, kx);
  o.judul = kapital(h.judul); o.libur = !!h.libur; o.blok = h.blok;
  if (dekat && dekat.sisa <= 21) o.dekat = dekat;
  return beriId(o);
}
function beriId(o) { o.blok.forEach((b, i) => { b.id = b.j + i; }); o.menit = o.blok.reduce((a, b) => a + b.menit, 0); return o; }

/* ringkasan satu pekan: tujuh sesi */
function pekan(p, tgl, kx) { const a = senin(tgl); return HARI.map((_, i) => sesi(p, tambah(a, i), kx)); }

/* berkas kalender .ics */
function ics(p, mulai, jumlah, jam) {
  const pad = n => String(n).padStart(2, '0'), esc = s => String(s).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Pantau Catur//ID', 'CALSCALE:GREGORIAN'];
  const [jj, mm] = (jam || '16:00').split(':').map(Number);
  for (let i = 0; i < jumlah; i++) {
    const d = tambah(mulai, i), s = sesi(p, d); if (s.libur || !s.blok.length) continue;
    const a = new Date(d.getFullYear(), d.getMonth(), d.getDate(), jj, mm), z = new Date(a.getTime() + s.menit * 6e4), f = x => x.getFullYear() + pad(x.getMonth() + 1) + pad(x.getDate()) + 'T' + pad(x.getHours()) + pad(x.getMinutes()) + '00';
    L.push('BEGIN:VEVENT', 'UID:pantau-' + s.tanggal + '-' + (p.id || 'anak'), 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(a), 'DTEND:' + f(z), 'SUMMARY:' + esc('Catur: ' + s.judul), 'DESCRIPTION:' + esc(s.blok.map((b, k) => (k + 1) + '. ' + b.judul + ' (' + b.menit + ' menit). ' + b.isi).join('\n')), 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(x => { let o = '', s = x; while (s.length > 73) { o += s.slice(0, 73) + '\r\n '; s = s.slice(73); } return o + s; }).join('\r\n');
}

/* baris yang cocok untuk rating rapid chess.com */
function barisUntuk(r) { return !r ? 1 : r < 800 ? 1 : r < 1100 ? 2 : r < 1400 ? 3 : r < 1700 ? 4 : r < 2000 ? 5 : 6; }
/* padanan rating */
function padanan(r) {
  const T = KUR.PADANAN; if (!r) return null;
  if (r < T[0][0]) return { fide: null, lichess: null, bawah: true };
  for (let i = 0; i < T.length - 1; i++) if (r <= T[i + 1][0]) { const f = (r - T[i][0]) / (T[i + 1][0] - T[i][0]), g = k => T[i][k] && T[i + 1][k] ? Math.round((T[i][k] + f * (T[i + 1][k] - T[i][k])) / 10) * 10 : null; return { fide: g(1), lichess: g(2) }; }
  const z = T[T.length - 1]; return { fide: z[1], lichess: z[2], atas: true };
}

Object.assign(KUR, { HARI, BULAN, JENIS, POLA, TEMA, urlTema, namaTema, iso, dari, tambah, indeksHari, senin, selisihHari, panjang, pendek, bulanTahun, mingguBaris, posisi, jadwalBaris, hariKe, isiMinggu, sesi, pekan, ics, barisUntuk, padanan, turnamenPada, turnamenDekat });
if (typeof module !== 'undefined' && module.exports) module.exports = KUR;
})(typeof window !== 'undefined' ? window : globalThis);
