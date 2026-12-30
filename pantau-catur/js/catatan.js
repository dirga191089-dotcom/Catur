/* catatan.js: satu pintu untuk catatan latihan harian. Membaca catatan, menilai apakah satu bagian sudah
   selesai, dan menyusun tabel Latihan, Partai, dan Soal untuk Google Spreadsheet. */
(function (root) {
'use strict';
const { KUR, Simpan, CC, Stat } = root;
const kunciLog = (a, h) => 'log-' + a.id + '-' + h.slice(0, 7);
const hari = (a, h) => (Simpan.ambil(kunciLog(a, h), {}) || {})[h] || { s: {} };
const kunciAn = (a, g) => 'an-' + a.username.toLowerCase() + '-' + g.i;

let memo = new Map(); const bersih = () => { memo = new Map(); };
function partaiPada(a, h) {
  if (!a || !a.username) return []; const G = CC.semua(a.username); let m = memo.get(a.username);
  if (!m || m.n !== G.length) memo.set(a.username, m = { n: G.length, p: Stat.kelompok(G, g => Stat.rinci(g).hari) }); return m.p.get(h) || [];
}

/* apakah satu bagian sudah selesai: dicentang, dikerjakan di aplikasi, atau terbaca dari chess.com */
function status(a, b, h, partaiHari) {
  const s = hari(a, h).s || {}, m = /^(lemah|sendiri)(\d+)$/.exec(b.id); let x = s[b.id];
  if (x === undefined && m) x = s[(m[1] === 'lemah' ? 'sendiri' : 'lemah') + m[2]];           // bagian yang sama, isinya berganti setelah data chess.com masuk
  if (x === 0) return { ya: false }; if (x === 1) return { ya: true };
  if (x && typeof x === 'object') return { ya: x.n >= (x.t || 1), teks: !x.n ? '' : x.n < (x.t || 1) ? x.n + ' dari ' + x.t : x.b !== undefined ? x.b + '/' + x.n : '' };
  const oto = { ya: true, teks: 'otomatis', auto: true };
  if (b.j === 'catat' && hari(a, h).c) return oto;
  if (b.auto === 'partai') {                                                                   // satu partai yang dua kali lebih panjang dihitung dua
    const t = b.kali || 1, n = partaiHari.reduce((a, g) => a + (g.d ? Math.floor((g.d / 60 + g.n * 40 / 60) / (b.minTotal - .5)) : 0), 0);
    if (n >= t) return oto; if (n) return { ya: false, teks: n + ' dari ' + t };
  }
  if (b.j === 'bedah' && partaiHari.some(g => { const x = Simpan.ambil(kunciAn(a, g), null); return x && !x.o; })) return oto;   // x.o: dianalisis otomatis, jadi belum tentu dibedah anak
  return { ya: false };
}

/* ================= tabel untuk spreadsheet =================
   Isinya hanya bergantung pada catatan, bukan pada tanggal hari ini atau perangkatnya,
   supaya laptop dan ponsel menghasilkan tabel yang sama persis. */
const seri = (y, m, d, j, i) => Date.UTC(y, m - 1, d, j || 0, i || 0) / 864e5 + 25569;        // nomor tanggal ala spreadsheet
const seriHari = h => seri(...h.split('-').map(Number)), seriJam = t => { const d = new Date(t * 1000); return seri(d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes()); };
const LAIN = { _akhir: 'Endgame lawan mesin', _buka: 'Jalur pembukaan', _koordinat: 'Cari petak', _lawan: 'Main lawan mesin', _sendiri: 'Soal dari partai sendiri' };
const JENIS = { rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Harian' }, RASA = { senang: 'Senang', biasa: 'Biasa', capek: 'Capek' };
const besar = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

function tabel() {
  CC.bersih(); bersih();                                                       // catatan bisa baru saja datang dari perangkat lain
  const anak = Simpan.daftar('anak-').map(k => Simpan.ambil(k)).filter(a => a && !a.contoh).sort((a, b) => (a.dibuat || 0) - (b.dibuat || 0) || (a.id < b.id ? -1 : 1)), L = [], P = [], S = [];
  anak.forEach((a, u) => {
    const bulan = j => Object.assign({}, ...Simpan.daftar(j + '-' + a.id + '-').map(k => Simpan.ambil(k, {}))), log = bulan('log'), lat = bulan('lat');
    for (const h of [...new Set(Object.keys(log).concat(Object.keys(lat)))].filter(x => /^\d{4}-\d\d-\d\d$/.test(x)).sort()) {
      const s = KUR.sesi(a, KUR.dari(h), {}), p = partaiPada(a, h), l = log[h] || {}, z = lat[h] || {}, so = z._soal || { n: 0, b: 0 }, ya = s.blok.map(b => status(a, b, h, p).ya), n = ya.filter(Boolean).length, t = seriHari(h);
      if (n || l.c || l.w || Object.keys(z).length) L.push([t, u, [t, a.nama, s.pos.b, s.pos.m, s.libur ? 'Libur' : s.judul, n, s.blok.length, s.blok.reduce((m, b, i) => m + (ya[i] ? b.menit : 0), 0), s.menit, so.n, so.b, RASA[l.w] || '', l.c || '']]);
      for (const k of Object.keys(z).sort()) if (k !== '_soal' && z[k].n) S.push([t, u, [t, a.nama, LAIN[k] || besar(KUR.namaTema(k)), z[k].n, z[k].b, z[k].ms ? Math.round(z[k].ms / z[k].n / 1000) : '']]);
    }
    if (a.username) for (const g of CC.semua(a.username)) P.push([g.t, u, [seriJam(g.t), a.nama, (JENIS[g.k] || g.k) + (g.v ? ', ' + g.v : '') + (g.r ? '' : ', tanpa rating'), g.d ? Math.round(g.d / 6) / 10 + '+' + g.n : 'harian', g.w ? 'Putih' : 'Hitam', g.l, g.ra || '', g.ro || '', g.h === 1 ? 'Menang' : g.h === .5 ? 'Remis' : 'Kalah', besar(Stat.NAMA_AKHIR[g.a] || ''), g.s ? Math.ceil(g.s.split(' ').length / 2) : 0, g.ak || '', g.e ? CC.namaBuka(g.e) : '', g.u || '']]);
  });
  const urut = d => d.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  return [
    { nama: 'Latihan', tanggal: 'dd/mm/yyyy', kepala: ['Tanggal', 'Anak', 'Baris', 'Pekan', 'Latihan', 'Selesai', 'Bagian', 'Menit', 'Menit rencana', 'Soal', 'Soal benar', 'Perasaan', 'Pelajaran hari itu'], baris: urut(L) },
    { nama: 'Partai', tanggal: 'dd/mm/yyyy hh:mm', kepala: ['Tanggal', 'Anak', 'Jenis', 'Waktu', 'Warna', 'Lawan', 'Rating', 'Rating lawan', 'Hasil', 'Cara selesai', 'Langkah', 'Akurasi', 'Pembukaan', 'Tautan'], baris: urut(P) },
    { nama: 'Soal', tanggal: 'dd/mm/yyyy', kepala: ['Tanggal', 'Anak', 'Tema', 'Dikerjakan', 'Benar', 'Detik per soal'], baris: urut(S) }
  ];
}
root.Catatan = { kunciLog, hari, kunciAn, partaiPada, status, bersih, tabel };
})(window);
