/* statistik.js: mengubah daftar partai menjadi angka, lalu angka menjadi temuan yang bisa dikerjakan.
   Setiap temuan membawa bukti, kekuatan data, dan latihan yang menjawabnya. */
(function (root) {
'use strict';
const H = 86400, KUR = root.KUR;
const rata = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const median = a => { if (!a.length) return 0; const b = a.slice().sort((x, y) => x - y), n = b.length >> 1; return b.length % 2 ? b[n] : (b[n - 1] + b[n]) / 2; };
const persen = (a, b) => b ? Math.round(100 * a / b) : 0;
const hariIso = t => KUR.iso(new Date(t * 1000));

/* ---------- turunan per partai (dihitung sekali) ---------- */
const memo = new WeakMap();
function rinci(g) {
  let x = memo.get(g); if (x) return x;
  const n = g.s ? g.s.split(' ').length : 0, lk = g.w ? Math.ceil(n / 2) : Math.floor(n / 2);
  x = { n: lk, penuh: Math.ceil(n / 2), hari: hariIso(g.t), jam: new Date(g.t * 1000).getHours(), kel: root.CC.keluarga(g.e) };
  if (g.c && g.c.length && g.d) {
    const w = []; let s = g.d; for (const c of g.c) { w.push(Math.max(0, s + g.n - c)); s = c; }
    w[0] = Math.max(0, g.d - g.c[0]);
    x.waktu = w; const inti = w.slice(5);
    x.tempo = inti.length >= 5 ? rata(inti) : null;
    x.terpakai = Math.min(1, w.reduce((a, b) => a + b, 0) / (g.d + g.n * w.length));
    x.sisa = g.c[g.c.length - 1];
    x.kilat = inti.length ? inti.filter(z => z < 3).length / inti.length : 0;
    x.lama = w.reduce((a, b) => a + b, 0) + (g.o || []).reduce((a, c, i, r) => a + Math.max(0, (i ? r[i - 1] : g.d) + g.n - c), 0);
  } else x.lama = g.st && g.t > g.st && g.t - g.st < 4 * 3600 ? g.t - g.st : 0;
  memo.set(g, x); return x;
}

/* ---------- ringkasan ---------- */
function performa(gs) {
  const z = gs.filter(g => g.ro); if (z.length < 3) return null;
  const p = Math.min(.97, Math.max(.03, rata(z.map(g => g.h)))); return Math.round(rata(z.map(g => g.ro)) - 400 * Math.log10(1 / p - 1));
}
function ringkas(gs) {
  const m = gs.filter(g => g.h === 1).length, r = gs.filter(g => g.h === .5).length, k = gs.length - m - r, R = gs.map(rinci), berjam = R.filter(x => x.tempo !== null && x.tempo !== undefined);
  const kalah = gs.filter(g => g.h === 0), ak = gs.filter(g => g.ak);
  return {
    n: gs.length, m, r, k, skor: gs.length ? Math.round(100 * (m + r / 2) / gs.length) : null, perf: performa(gs), lawan: Math.round(rata(gs.filter(g => g.ro).map(g => g.ro))) || null,
    tempo: berjam.length ? rata(berjam.map(x => x.tempo)) : null, terpakai: berjam.length ? Math.round(100 * rata(berjam.map(x => x.terpakai))) : null,
    kalahWaktu: kalah.filter(g => g.a === 'timeout').length, akurasi: ak.length ? Math.round(rata(ak.map(g => g.ak)) * 10) / 10 : null, nAk: ak.length,
    menit: Math.round(R.reduce((a, x) => a + (x.lama || 0), 0) / 60), langkah: gs.length ? Math.round(rata(R.map(x => x.penuh))) : null
  };
}
const kelompok = (gs, f) => { const o = new Map(); for (const g of gs) { const k = f(g); if (!o.has(k)) o.set(k, []); o.get(k).push(g); } return o; };

/* saringan: masa dalam hari (0 = semua), kelas waktu */
function saring(gs, masa, kelas, sampai) {
  const z = sampai || Date.now() / 1000, a = masa ? z - masa * H : 0;
  return gs.filter(g => g.t > a && g.t <= z + 60 && !g.v && (!kelas || kelas === 'semua' || g.k === kelas));
}

/* ---------- deret rating ---------- */
function deretRating(gs, kelas) {
  const z = gs.filter(g => g.k === kelas && g.r && !g.v), o = []; let h = null;
  for (const g of z) { const d = rinci(g).hari; if (d !== h) { o.push({ hari: d, t: g.t, r: g.ra, n: 1, maks: g.ra, min: g.ra }); h = d; } else { const x = o[o.length - 1]; x.r = g.ra; x.t = g.t; x.n++; x.maks = Math.max(x.maks, g.ra); x.min = Math.min(x.min, g.ra); } }
  return o;
}
function selisihRating(gs, kelas, masa) {
  const z = gs.filter(g => g.k === kelas && g.r && !g.v); if (!z.length) return null;
  const batas = Date.now() / 1000 - masa * H, lama = z.filter(g => g.t <= batas), dlm = z.filter(g => g.t > batas); if (!dlm.length) return 0;
  const a = lama.length ? lama[lama.length - 1].ra : dlm[0].ra; return z[z.length - 1].ra - a;
}
const rataTerakhir = (gs, kelas, n) => { const z = gs.filter(g => g.k === kelas && g.r && !g.v).slice(-n); return { n: z.length, r: z.length ? Math.round(rata(z.map(g => g.ra))) : null }; };

/* ---------- potongan untuk layar Pantau ---------- */
function perPekan(gs, jumlah) {
  const o = []; const a = KUR.senin(new Date());
  for (let i = jumlah - 1; i >= 0; i--) { const s = KUR.tambah(a, -7 * i), z = KUR.tambah(s, 7), x = gs.filter(g => { const d = new Date(g.t * 1000); return d >= new Date(s.getFullYear(), s.getMonth(), s.getDate()) && d < new Date(z.getFullYear(), z.getMonth(), z.getDate()); }); o.push({ mulai: s, m: x.filter(g => g.h === 1).length, r: x.filter(g => g.h === .5).length, k: x.filter(g => g.h === 0).length }); }
  return o;
}
const NAMA_AKHIR = { checkmated: 'skak mat', resigned: 'menyerah', timeout: 'waktu habis', abandoned: 'ditinggalkan', agreed: 'sepakat remis', repetition: 'posisi berulang', stalemate: 'pat', insufficient: 'buah tidak cukup', '50move': 'aturan 50 langkah', timevsinsufficient: 'waktu habis, buah lawan tidak cukup' };
function caraAkhir(gs, h) { const z = gs.filter(g => g.h === h), o = kelompok(z, g => g.a || 'lain'); return [...o].map(([k, v]) => ({ k, nama: NAMA_AKHIR[k] || 'lainnya', n: v.length, p: persen(v.length, z.length) })).sort((a, b) => b.n - a.n); }
function pembukaan(gs) {
  const o = [];
  for (const w of [1, 0]) for (const [k, v] of kelompok(gs.filter(g => g.w === w && g.e), g => rinci(g).kel)) {
    const r = ringkas(v), rincian = [...kelompok(v, g => root.CC.namaBuka(g.e))].map(([nama, x]) => ({ nama, n: x.length, skor: ringkas(x).skor })).sort((a, b) => b.n - a.n);
    o.push({ w, nama: k, n: v.length, m: r.m, r: r.r, k: r.k, skor: r.skor, akurasi: r.akurasi, rincian, jalur: ((root.CC.JALUR[k] || {})[w ? 'w' : 'b']) || null });
  }
  return o.sort((a, b) => b.n - a.n);
}
function lawan(gs) {
  const P = [['Lebih lemah 100+', d => d <= -100], ['Setingkat', d => d > -100 && d < 100], ['Lebih kuat 100+', d => d >= 100]];
  return P.map(([nama, f]) => { const x = gs.filter(g => g.ro && g.ra && f(g.ro - g.ra)); return Object.assign({ nama }, ringkas(x)); });
}
/* sisa waktu rata-rata di langkah 10, 20, 30, 40, sebagai persen dari waktu awal */
function sisaWaktu(gs) {
  const z = gs.filter(g => g.c && g.d >= 600);
  return [10, 20, 30, 40].map((m, i) => { const x = z.filter(g => g.c.length >= m).map(g => 100 * g.c[m - 1] / g.d); return { langkah: m, n: x.length, p: x.length ? Math.round(rata(x)) : null, patokan: [80, 55, 33, 18][i] }; });
}
function perJam(gs) { const P = [['Pagi', 5, 11], ['Siang', 11, 15], ['Sore', 15, 18], ['Malam', 18, 21], ['Larut', 21, 29]]; return P.map(([nama, a, b]) => { const x = gs.filter(g => { let h = rinci(g).jam; if (h < 5) h += 24; return h >= a && h < b; }); return Object.assign({ nama, a, b }, ringkas(x)); }); }

/* sesi bermain: jeda kurang dari 45 menit dianggap satu sesi */
function sesiMain(gs) {
  const o = []; let s = null;
  for (const g of gs) { const mulai = g.st || g.t - 300; if (!s || mulai - s.akhir > 2700) { s = { g: [], akhir: 0 }; o.push(s); } s.g.push(g); s.akhir = g.t; }
  return o;
}
function runtun(gs) { let x = 0, a = 0, b = null; for (const g of gs) { if (g.h === 0) { x++; if (x > a) { a = x; b = g; } } else x = 0; } return { terpanjang: a, akhir: b, kini: x }; }

/* ---------- papan 64 hari ---------- */
function papan64(gs, log, tgl) {
  const o = [], per = kelompok(gs, g => rinci(g).hari), z = tgl || new Date();
  for (let i = 63; i >= 0; i--) { const d = KUR.tambah(z, -i), h = KUR.iso(d), x = per.get(h) || [], l = (log && log[h]) || null; o.push({ d, h, partai: x.length, m: x.filter(g => g.h === 1).length, k: x.filter(g => g.h === 0).length, latihan: l ? l.bagian : 0, libur: l ? l.libur : false }); }
  return o;
}

/* ---------- peringatan tujuh hari ---------- */
function peringatan(gs, batas, kini) {
  const B = Object.assign({ partai: 6, malam: 21, turun: 60, beruntun: 4 }, batas), z = kini || Date.now() / 1000, m = gs.filter(g => g.t > z - 7 * H && !g.v), o = [], per = kelompok(m, g => rinci(g).hari);
  const larut = m.filter(g => { const h = rinci(g).jam; return h >= B.malam || h < 5; });
  if (larut.length) { const a = larut[larut.length - 1]; o.push({ k: 'malam', berat: 2, judul: larut.length + ' partai setelah pukul ' + String(B.malam).padStart(2, '0') + '.00', isi: 'Terakhir ' + new Date(a.t * 1000).toLocaleString('id-ID', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '. Skornya ' + ringkas(larut).skor + '%.' }); }
  for (const [h, x] of per) if (x.length > B.partai) o.push({ k: 'banyak', berat: 1, judul: x.length + ' partai dalam sehari', isi: KUR.panjang(KUR.dari(h)) + '. Batas yang Anda atur ' + B.partai + ' partai.' });
  for (const s of sesiMain(m)) { const r = runtun(s.g); if (r.terpanjang >= B.beruntun) o.push({ k: 'beruntun', berat: 3, judul: 'Kalah ' + r.terpanjang + ' kali beruntun dalam satu sesi', isi: KUR.panjang(KUR.dari(rinci(r.akhir).hari)) + '. Setelah dua kali kalah, berhenti 30 menit.' }); }
  for (const k of ['rapid', 'blitz', 'bullet']) { const d = selisihRating(gs.filter(g => g.t <= z), k, 7); if (d !== null && d <= -B.turun) o.push({ k: 'turun', berat: 2, judul: 'Rating ' + k + ' turun ' + -d + ' poin dalam 7 hari', isi: 'Lihat dulu apakah penyebabnya lelah atau satu pembukaan tertentu.' }); }
  const cepat = m.filter(g => g.k === 'rapid' && g.h === 0 && rinci(g).terpakai !== undefined && rinci(g).terpakai < .25 && rinci(g).n >= 12);
  if (cepat.length >= 2) o.push({ k: 'buru', berat: 3, judul: cepat.length + ' kekalahan rapid dengan waktu hampir utuh', isi: 'Lebih dari 75% waktunya tidak dipakai. Ini kebiasaan yang paling murah diperbaiki.' });
  const t = m.filter(g => g.a === 'abandoned' && g.h === 0); if (t.length) o.push({ k: 'tinggal', berat: 1, judul: t.length + ' partai ditinggalkan', isi: 'Bisa karena sinyal, bisa karena kesal. Tanyakan.' });
  return o.sort((a, b) => b.berat - a.berat);
}

/* ---------- temuan ---------- */
const kuat = n => n >= 30 ? 'kuat' : n >= 12 ? 'cukup' : 'tipis';
/* gs sudah disaring; an: peta id partai -> hasil analisis mesin */
function temuan(gs, an, opsi) {
  const o = [], T = x => o.push(x), R = gs.filter(g => g.k === 'rapid'), semua = ringkas(gs), rr = ringkas(R), op = opsi || {};
  if (gs.length < 4) return o;
  // 1. pemakaian waktu
  const jamR = R.filter(g => rinci(g).terpakai !== undefined && rinci(g).n >= 12);
  if (jamR.length >= 5) {
    const p = Math.round(100 * rata(jamR.map(g => rinci(g).terpakai))), kl = jamR.filter(g => g.h === 0), pk = kl.length ? Math.round(100 * rata(kl.map(g => rinci(g).terpakai))) : null, tempo = Math.round(rata(jamR.map(g => rinci(g).tempo || 0)));
    if (p < 45) T({ k: 'tempo', nilai: 95 - p, jenis: 'lemah', judul: 'Bermain terlalu cepat di rapid', bukti: 'Rata-rata hanya ' + p + '% waktu yang dipakai, ' + tempo + ' detik per langkah' + (pk !== null ? '. Saat kalah: ' + pk + '%' : '') + '.', saran: 'Dari langkah 8 sampai 30, paling sedikit ' + Math.max(15, Math.round(tempo * 1.6)) + ' detik per langkah. Sebutkan balasan terkuat lawan dulu.', data: kuat(jamR.length), n: jamR.length, aksi: { k: 'soal', tema: ['bertahan', 'campur'], n: 6, judul: '6 soal pelan, minimal 20 detik per soal', minDetik: 20 } });
    else if (p >= 60 && rr.kalahWaktu <= 1) T({ k: 'tempo', nilai: 20, jenis: 'kuat', judul: 'Waktu dipakai dengan baik', bukti: p + '% waktu terpakai, ' + tempo + ' detik per langkah.', saran: 'Pertahankan. Simpan waktu untuk tiga posisi kritis.', data: kuat(jamR.length), n: jamR.length });
  }
  // 2. kalah waktu
  if (semua.k >= 5 && semua.kalahWaktu / semua.k >= .15) T({ k: 'waktu', nilai: 60 + 80 * semua.kalahWaktu / semua.k, jenis: 'lemah', judul: persen(semua.kalahWaktu, semua.k) + '% kekalahan karena waktu habis', bukti: semua.kalahWaktu + ' dari ' + semua.k + ' kekalahan.', saran: 'Lihat jam tiap lima langkah. Pakai format dengan tambahan waktu, misalnya 15+10.', data: kuat(semua.k), n: semua.k, aksi: { k: 'lawan', posisi: 'perwira', tingkat: 4, menit: 5, judul: 'Menangkan posisi unggul dalam 5 menit' } });
  // 3. analisis mesin
  const A = gs.map(g => an && an[g.i]).filter(x => x && x.ring);
  if (A.length >= 3) {
    const n = A.length, besar = A.reduce((a, x) => a + x.ring.besar, 0), f = { buka: 0, tengah: 0, akhir: 0 }, jn = {}; let cepat = 0, tot = 0;
    A.forEach(x => { for (const k in f) f[k] += (x.ring.fase || {})[k] || 0; x.km.forEach(m => { if (m.b >= 2) { tot++; jn[m.j] = (jn[m.j] || 0) + 1; if (m.dt !== null && m.dt !== undefined && m.dt < 8) cepat++; } }); });
    const per = besar / n, batas = op.batasBlunder || .7;
    if (per > batas) T({ k: 'blunder', nilai: 70 + 20 * Math.min(2, per - batas), jenis: 'lemah', judul: (Math.round(per * 10) / 10).toLocaleString('id-ID') + ' kesalahan besar per partai', bukti: besar + ' kesalahan besar di ' + n + ' partai yang dianalisis. Target tingkat ini paling banyak ' + String(batas).replace('.', ',') + '.', saran: 'Sebelum jalan, cek semua skak dan makan yang dimiliki lawan.', data: kuat(n), n, aksi: { k: 'sendiri', n: 6, judul: '6 soal dari kesalahanmu sendiri' } });
    if (tot >= 6 && cepat / tot >= .5) T({ k: 'buru', nilai: 88, jenis: 'lemah', judul: persen(cepat, tot) + '% kesalahan dimainkan di bawah 8 detik', bukti: cepat + ' dari ' + tot + ' kesalahan. Masalahnya kebiasaan, bukan pengetahuan.', saran: 'Tangan di pangkuan sampai tiga pertanyaan terjawab.', data: kuat(tot), n: tot, aksi: { k: 'sendiri', n: 6, judul: '6 soal dari kesalahanmu sendiri', minDetik: 15 } });
    const J = Object.entries(jn).sort((a, b) => b[1] - a[1])[0];
    const NJ = { hilang: ['Buah diberikan gratis', 'gratis', 'Hitung penyerang dan penjaga sebelum buah pindah.'], lewat: ['Hadiah lawan tidak diambil', 'gratis', 'Setelah lawan jalan, tanya: apa yang baru saja tidak dijaga?'], matkena: ['Terlambat melihat ancaman mat', 'bertahan', 'Lihat semua skak milik lawan lebih dulu.'], matlewat: ['Mat yang terlewat', 'mat2', 'Lihat semua skak milikmu, termasuk yang tampak mengorbankan buah.'], taktik: ['Kena taktik lawan', 'bertahan', 'Cari garpu, ikatan, dan tusukan yang tersedia untuk lawan.'] };
    if (J && NJ[J[0]] && J[1] >= 4 && J[1] / tot >= .3) T({ k: 'jenis-' + J[0], nilai: 72, jenis: 'lemah', judul: NJ[J[0]][0], bukti: J[1] + ' dari ' + tot + ' kesalahan termasuk jenis ini.', saran: NJ[J[0]][2], data: kuat(tot), n: tot, aksi: { k: 'soal', tema: [NJ[J[0]][1]], n: 8, judul: '8 soal ' + KUR.namaTema(NJ[J[0]][1]).toLowerCase() } });
    const F = Object.entries(f).sort((a, b) => b[1] - a[1])[0], ft = f.buka + f.tengah + f.akhir; if (ft >= 8 && F[1] / ft >= .55) T({ k: 'fase', nilai: 50, jenis: 'lemah', judul: persen(F[1], ft) + '% kesalahan terjadi di ' + { buka: 'pembukaan', tengah: 'permainan tengah', akhir: 'endgame' }[F[0]], bukti: F[1] + ' dari ' + ft + ' kesalahan.', saran: { buka: 'Ulang jalur yang sering muncul, berhenti di langkah 8 untuk mengecek ancaman.', tengah: 'Ucapkan rencana satu kalimat di langkah 12 sampai 15.', akhir: 'Aktifkan raja dan hitung pion bebas sebelum menukar buah terakhir.' }[F[0]], data: kuat(ft), n: ft, aksi: F[0] === 'akhir' ? { k: 'akhir', id: [], judul: 'Posisi endgame wajib' } : F[0] === 'buka' ? { k: 'buka', id: [], judul: 'Ulang repertoar' } : { k: 'soal', tema: ['tenang', 'campur'], n: 8, judul: '8 soal langkah tenang' } });
  }
  // 4. pembukaan bocor dan pembukaan andalan
  const P = pembukaan(gs).filter(x => x.n >= 5 && x.nama !== 'Lainnya' && x.nama !== 'Tidak dikenal');
  const buruk = P.filter(x => x.skor <= 38).sort((a, b) => (a.skor - semua.skor) * a.n - (b.skor - semua.skor) * b.n)[0];
  if (buruk) T({ k: 'buka', nilai: 45 + (50 - buruk.skor) + Math.min(15, buruk.n), jenis: 'lemah', judul: (buruk.w ? 'Putih' : 'Hitam') + ' di ' + buruk.nama + ' hanya ' + buruk.skor + '%', bukti: buruk.m + ' menang, ' + buruk.r + ' remis, ' + buruk.k + ' kalah.', saran: 'Latih jalurnya, lalu cek di langkah berapa partai mulai memburuk.', data: kuat(buruk.n), n: buruk.n, aksi: { k: 'buka', id: buruk.jalur || [], judul: buruk.jalur ? 'Latih jalur ' + buruk.nama : 'Buka daftar jalur' } });
  const bagus = P.filter(x => x.skor >= 62).sort((a, b) => b.skor * b.n - a.skor * a.n)[0];
  if (bagus) T({ k: 'andalan', nilai: 25, jenis: 'kuat', judul: 'Andalan: ' + bagus.nama + ' sebagai ' + (bagus.w ? 'Putih' : 'Hitam'), bukti: bagus.skor + '% dari ' + bagus.n + ' partai.', saran: 'Mainkan ini saat butuh hasil.', data: kuat(bagus.n), n: bagus.n });
  // 5. warna
  const W = ringkas(gs.filter(g => g.w)), Bk = ringkas(gs.filter(g => !g.w));
  if (W.n >= 10 && Bk.n >= 10 && Math.abs(W.skor - Bk.skor) >= 15) { const l = W.skor < Bk.skor ? 'Putih' : 'Hitam'; T({ k: 'warna', nilai: 30 + Math.abs(W.skor - Bk.skor), jenis: 'lemah', judul: l + ' tertinggal ' + Math.abs(W.skor - Bk.skor) + ' poin persen', bukti: 'Putih ' + W.skor + '%, Hitam ' + Bk.skor + '%.', saran: 'Tambah satu sesi pembukaan untuk ' + l + ' pekan ini.', data: kuat(Math.min(W.n, Bk.n)), n: W.n + Bk.n, aksi: { k: 'buka', id: [], warna: l === 'Putih' ? 'w' : 'b', judul: 'Repertoar ' + l } }); }
  // 6. miniatur
  const mini = gs.filter(g => g.h === 0 && rinci(g).penuh <= 20 && g.a !== 'abandoned'); if (semua.k >= 6 && mini.length / semua.k >= .3) T({ k: 'mini', nilai: 55, jenis: 'lemah', judul: persen(mini.length, semua.k) + '% kekalahan selesai sebelum langkah 20', bukti: mini.length + ' dari ' + semua.k + ' kekalahan.', saran: 'Sepuluh langkah pertama: tengah, buah keluar, rokade. Tidak ada serangan sebelum rokade.', data: kuat(semua.k), n: semua.k, aksi: { k: 'buka', id: [], judul: 'Ulang repertoar' } });
  // 7. setelah kalah langsung main lagi
  let ln = 0, ls = 0; for (let i = 1; i < gs.length; i++) if (gs[i - 1].h === 0 && (gs[i].st || gs[i].t - 300) - gs[i - 1].t < 300) { ln++; ls += gs[i].h; }
  if (ln >= 8 && 100 * ls / ln <= semua.skor - 10) T({ k: 'tilt', nilai: 58, jenis: 'lemah', judul: 'Main lagi segera setelah kalah merugikan', bukti: 'Skor ' + Math.round(100 * ls / ln) + '% di ' + ln + ' partai yang dimulai kurang dari 5 menit setelah kalah, padahal rata-ratanya ' + semua.skor + '%.', saran: 'Setelah kalah: berdiri, minum, tulis satu pelajaran, baru putuskan main lagi.', data: kuat(ln), n: ln });
  // 8. lawan lebih lemah
  const L = lawan(gs); if (L[0].n >= 8 && L[0].skor < 60) T({ k: 'bawah', nilai: 40, jenis: 'lemah', judul: 'Kehilangan poin dari lawan yang lebih lemah', bukti: 'Skor ' + L[0].skor + '% dari ' + L[0].n + ' partai.', saran: 'Tidak perlu taktik hebat. Tunggu lawan salah, ambil, lalu tukar buah.', data: kuat(L[0].n), n: L[0].n, aksi: { k: 'soal', tema: ['gratis'], n: 10, judul: '10 soal buah gratis' } });
  if (L[2].n >= 5 && L[2].skor >= 40) T({ k: 'atas', nilai: 30, jenis: 'kuat', judul: 'Berani lawan pemain yang lebih kuat', bukti: 'Skor ' + L[2].skor + '% dari ' + L[2].n + ' partai lawan rating 100 poin di atas.', saran: 'Beri lebih banyak lawan seperti ini.', data: kuat(L[2].n), n: L[2].n });
  // 9. terlalu banyak catur kilat
  const kilat = gs.filter(g => g.k === 'blitz' || g.k === 'bullet').length; if (gs.length >= 15 && kilat / gs.length > .5) T({ k: 'kilat', nilai: 48, jenis: 'lemah', judul: persen(kilat, gs.length) + '% partainya catur cepat', bukti: kilat + ' dari ' + gs.length + ' partai adalah blitz atau bullet.', saran: 'Satu partai 15+10 yang dibedah lebih berguna daripada lima blitz.', data: kuat(gs.length), n: gs.length });
  // 10. rekor
  const top = gs.filter(g => g.h === 1 && g.ro).sort((a, b) => b.ro - a.ro)[0]; if (top && top.ro - top.ra >= 80) T({ k: 'rekor', nilai: 22, jenis: 'kuat', judul: 'Menang lawan rating ' + top.ro.toLocaleString('id-ID'), bukti: new Date(top.t * 1000).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' }) + ', ' + (top.ro - top.ra) + ' poin di atas ratingnya sendiri.', saran: 'Bedah partai ini bersama. Apa yang dilakukan dengan benar?', data: 'cukup', n: 1, partai: top.i });
  return o.sort((a, b) => b.nilai - a.nilai);
}

/* kalimat utama untuk judul layar Pantau */
function kalimat(gs, semuaPartai, kelas, masa) {
  const k = kelas === 'semua' ? 'rapid' : kelas, d = masa ? selisihRating(semuaPartai, k, masa) : null, r = ringkas(gs), t = temuan(gs, null).find(x => x.jenis === 'lemah');
  if (!gs.length) return 'Belum ada partai di rentang ini';
  let a; if (d === null || !masa) a = 'Skor ' + r.skor + '% dari ' + r.n + ' partai'; else if (d >= 10) a = kapital(k) + ' naik ' + d + ' poin'; else if (d <= -10) a = kapital(k) + ' turun ' + -d + ' poin'; else a = kapital(k) + ' stabil, skor ' + r.skor + '%';
  const E = { tempo: 'waktunya jarang dipakai', waktu: 'sering kalah waktu', buka: 'satu pembukaan bocor', mini: 'banyak kalah cepat', tilt: 'main lagi setelah kalah merugikan', warna: 'satu warna tertinggal', bawah: 'poin hilang dari lawan lemah', kilat: 'terlalu banyak catur cepat' };
  return a + (t && E[t.k] ? (d >= 10 ? ', tetapi ' : ', ') + E[t.k] : '');
}
const kapital = s => s.charAt(0).toUpperCase() + s.slice(1);

root.Stat = { rata, median, persen, rinci, ringkas, saring, kelompok, deretRating, selisihRating, rataTerakhir, perPekan, caraAkhir, pembukaan, lawan, sisaWaktu, perJam, sesiMain, runtun, papan64, peringatan, temuan, kalimat, kuat, NAMA_AKHIR, hariIso };
})(window);
