/* chesscom.js: mengambil dan merapikan data dari API publik chess.com.
   API ini hanya baca, tanpa kunci dan tanpa kata sandi. Permintaan dikirim satu per satu,
   karena permintaan paralel bisa dijawab 429. Data di sana bisa terlambat 12 sampai 24 jam. */
(function (root) {
'use strict';
const API = 'https://api.chess.com/pub/player/';
const S = () => root.Simpan;
let rantai = Promise.resolve();
const tunggu = ms => new Promise(r => setTimeout(r, ms));

class GalatCC extends Error { constructor(kode, pesan) { super(pesan); this.kode = kode; } }

/* satu per satu, dengan jeda dan ulang saat 429 */
function ambil(url) {
  const kerja = async () => {
    for (let i = 0; i < 4; i++) {
      let r;
      try { r = await fetch(url, { cache: 'no-cache', headers: { Accept: 'application/json' } }); }
      catch (e) { throw new GalatCC('jaringan', 'chess.com tidak bisa dihubungi dari halaman ini.'); }
      if (r.status === 429) { await tunggu(1500 * (i + 1) * (i + 1)); continue; }
      if (r.status === 404) throw new GalatCC('tidakada', 'Username tidak ditemukan di chess.com.');
      if (!r.ok) throw new GalatCC('http', 'chess.com menjawab galat ' + r.status + '.');
      const j = await r.json(); await tunggu(120); return j;
    }
    throw new GalatCC('sibuk', 'chess.com sedang membatasi permintaan. Coba lagi beberapa menit lagi.');
  };
  const p = rantai.then(kerja, kerja); rantai = p.catch(() => {}); return p;
}

/* ---------- pembukaan ---------- */
const KELUARGA = [
  ['Italia', /^(Italian-Game|Giuoco|Evans-Gambit|Two-Knights)/], ['Spanyol', /^Ruy-Lopez/], ['Skotlandia', /^(Scotch|Goring)/], ['Empat Kuda', /^(Four-Knights|Three-Knights)/],
  ['Petrov', /^(Petrov|Russian)/], ['Philidor', /^Philidor/], ['Ponziani', /^Ponziani/], ['Gambit Raja', /^Kings-Gambit/], ['Wina', /^Vienna/], ['Pembukaan Gajah', /^Bishops-Opening/],
  ['Partai Tengah dan Denmark', /^(Center-Game|Danish)/], ['Sisilia', /^Sicilian/], ['Prancis', /^French/], ['Caro-Kann', /^Caro-Kann/], ['Skandinavia', /^Scandinavian/],
  ['Pirc dan Modern', /^(Pirc|Modern-Defense|Kings-Pawn-Opening-Pirc)/], ['Alekhine', /^Alekhine/], ['Pion raja lainnya', /^(Kings-Pawn|Nimzowitsch-Defense|Owens|Elephant|Latvian|St-George)/],
  ['Gambit Menteri', /^(Queens-Gambit|Tarrasch|Albin|Chigorin)/], ['Slav', /^(Slav|Semi-Slav)/], ['London', /^(London|Queens-Pawn-Opening-Accelerated-London|Queens-Pawn-Opening-Zukertort-Variation-London)/],
  ['Hindia Raja', /^(Kings-Indian|East-Indian)/], ['Nimzo dan Ratu Hindia', /^(Nimzo-Indian|Queens-Indian|Bogo)/], ['Grünfeld', /^Grunfeld/], ['Benoni', /^(Benoni|Benko|Old-Benoni)/],
  ['Belanda', /^Dutch/], ['Hindia lainnya', /^(Indian|Trompowsky|Budapest|Old-Indian)/], ['Pion menteri lainnya', /^(Queens-Pawn|Colle|Blackmar|Englund|Rapport)/], ['Inggris', /^English-Opening/], ['Réti', /^(Reti|Zukertort)/]
];
const JALUR = {
  Italia: { w: ['italia', 'italia6', 'kd4'], b: ['hitalia', 'hitaliad4', 'hevans'] }, Spanyol: { w: ['hspanyol'], b: ['hspanyol', 'hspanyoltukar', 'hspanyole5'] },
  Skotlandia: { b: ['hskotlandia', 'hskotlandia6', 'hskotlandiab3', 'hskotgambit', 'hgoring'] }, 'Empat Kuda': { b: ['hempatkuda', 'hempatkudad4'] }, Petrov: { w: ['petrov', 'petrovjebak'] },
  Philidor: { w: ['philidor', 'philidorgg4'] }, Ponziani: { b: ['hponziani'] }, 'Gambit Raja': { b: ['hgambitraja'] }, Wina: { b: ['hwina'] }, 'Pembukaan Gajah': { b: ['hgajah'] },
  'Partai Tengah dan Denmark': { b: ['htengah', 'hdenmark'] }, Sisilia: { w: ['alapind5', 'alapinkf6', 'alapinkc6', 'alapine6'] }, Prancis: { w: ['prancis'] }, 'Caro-Kann': { w: ['karo'] },
  Skandinavia: { w: ['skandi', 'skandikf6'] }, 'Pirc dan Modern': { w: ['pirc'] }, Alekhine: { w: ['alekhine'] }, 'Pion raja lainnya': { w: ['kd4', 'italia'], b: ['hmh5', 'hitalia'] },
  'Gambit Menteri': { b: ['hgambitmenteri', 'hgmjebak', 'hgmtukar'] }, London: { b: ['hlondon'] }, 'Pion menteri lainnya': { b: ['hcolle', 'hlondon'] }, Inggris: { b: ['hinggris'] }, 'Réti': { b: ['hinggris'] }
};
const akhirUrl = u => u ? decodeURIComponent(String(u).split('/').pop()) : '';
function namaBuka(e) { if (!e) return 'Tidak dikenal'; const o = []; for (const k of e.split('-')) { if (/^\d/.test(k) || /^\.\.\./.test(k)) break; o.push(k); } return o.join(' ') || 'Tidak dikenal'; }
function keluarga(e) { for (const [n, r] of KELUARGA) if (r.test(e || '')) return n; return e ? 'Lainnya' : 'Tidak dikenal'; }

/* ---------- merapikan satu partai ---------- */
const bulat = x => Math.round(x * 10) / 10;
function waktuPGN(tgl, jam) { if (!tgl || !jam) return 0; const [y, m, d] = tgl.split('.').map(Number), [h, i, s] = jam.split(':').map(Number); return y ? Date.UTC(y, m - 1, d, h || 0, i || 0, s || 0) / 1000 : 0; }
function kelasWaktu(d, n) { const t = d + 40 * n; return t < 180 ? 'bullet' : t < 600 ? 'blitz' : 'rapid'; }

function dariPGN(teks, user, g) {
  const p = root.PGN.baca(teks), T = p.tag, u = user.toLowerCase();
  const wn = (g && g.white && g.white.username) || T.White || '', bn = (g && g.black && g.black.username) || T.Black || '';
  const w = wn.toLowerCase() === u ? 1 : bn.toLowerCase() === u ? 0 : -1; if (w < 0) return null;
  const tc = (g && g.time_control) || T.TimeControl || ''; const harian = tc.includes('/');
  const [dasar, inc] = harian ? [0, 0] : tc.split('+').map(Number).concat(0);
  const hasil = T.Result || p.hasil, h = hasil === '1/2-1/2' ? .5 : (hasil === '1-0') === (w === 1) ? 1 : 0;
  if (hasil === '*') return null;
  let a = '';
  if (g && g.white) { const saya = w ? g.white.result : g.black.result, dia = w ? g.black.result : g.white.result; a = h === 1 ? dia : saya; }
  else { const s = (T.Termination || '').toLowerCase(); a = /checkmate/.test(s) ? 'checkmated' : /on time/.test(s) ? 'timeout' : /resign/.test(s) ? 'resigned' : /abandon/.test(s) ? 'abandoned' : /repetition/.test(s) ? 'repetition' : /stalemate/.test(s) ? 'stalemate' : /insufficient/.test(s) ? (/timeout|time/.test(s) ? 'timevsinsufficient' : 'insufficient') : /50/.test(s) ? '50move' : /agree/.test(s) ? 'agreed' : ''; }
  const mulai = waktuPGN(T.UTCDate || T.Date, T.UTCTime || T.StartTime), akhir = (g && g.end_time) || waktuPGN(T.EndDate || T.UTCDate || T.Date, T.EndTime) || mulai;
  const c = [], o = []; let adaJam = true;
  p.langkah.forEach((x, i) => { if (x.jam === undefined) adaJam = false; else ((i % 2 === 0) === (w === 1) ? c : o).push(bulat(x.jam)); });
  const url = (g && g.url) || T.Link || '', aturan = (g && g.rules) || (T.Variant ? T.Variant.toLowerCase() : 'chess');
  const x = {
    i: (url.split('/').pop() || (akhir + '-' + (w ? bn : wn))).replace(/[^\w-]/g, ''), u: url, t: akhir, st: mulai || 0,
    k: harian ? 'daily' : (g && g.time_class) || kelasWaktu(dasar || 600, inc || 0), d: dasar || 0, n: inc || 0, r: g ? (g.rated ? 1 : 0) : 1, w,
    ra: +((g && (w ? g.white : g.black).rating) || (w ? T.WhiteElo : T.BlackElo)) || 0, ro: +((g && (w ? g.black : g.white).rating) || (w ? T.BlackElo : T.WhiteElo)) || 0,
    l: w ? bn : wn, h, a, e: akhirUrl((g && g.eco) || T.ECOUrl), s: p.langkah.map(z => z.san).join(' ')
  };
  if (aturan !== 'chess') x.v = aturan;
  if (adaJam && c.length && !harian) { x.c = c; x.o = o; }
  if (g && g.accuracies) { x.ak = bulat(w ? g.accuracies.white : g.accuracies.black); x.al = bulat(w ? g.accuracies.black : g.accuracies.white); }
  return x;
}

/* ---------- arsip per bulan ---------- */
const PER = 80;
const kunciBulan = (u, b) => 'arsip-' + u.toLowerCase() + '-' + b;
const bulanDari = t => { const d = new Date(t * 1000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
let tembolok = {};
/* Yang isinya tidak berubah tidak ditulis ulang, supaya tidak ada yang perlu dikirim ke spreadsheet. */
const tutupBulan = b => { const [y, m] = b.split('-').map(Number); return Date.UTC(y, m, 1) + 36 * 36e5; };
function simpanBulan(user, bln, partai, tanda) {
  const k = kunciBulan(user, bln), lama = S().ambil(k + '.0', null), n = Math.max(1, Math.ceil(partai.length / PER)), tutup = tutupBulan(bln), sama = (a, b) => a && JSON.stringify(a.g) === JSON.stringify(b);
  for (let i = 0; i < n; i++) {
    const g = partai.slice(i * PER, (i + 1) * PER), a = i ? S().ambil(k + '.' + i, null) : lama;
    if (sama(a, g) && (i || (a.n === n && ((a.w || 0) > tutup || (tanda.w || 0) <= tutup)))) continue;
    S().taruh(k + '.' + i, Object.assign({ g }, i ? {} : Object.assign({ n }, tanda)));
  }
  if (lama && lama.n > n) for (let i = n; i < lama.n; i++) S().hapus(k + '.' + i);
  delete tembolok[user.toLowerCase()];
}
function bacaBulan(user, bln) { const k = kunciBulan(user, bln), a = S().ambil(k + '.0', null); if (!a) return null; let g = a.g || []; for (let i = 1; i < (a.n || 1); i++) g = g.concat((S().ambil(k + '.' + i, { g: [] }) || {}).g || []); return { g, tanda: a }; }
/* semua partai anak, urut waktu */
function semua(user) {
  if (!user) return []; const u = user.toLowerCase();
  if (tembolok[u]) return tembolok[u];
  const lihat = new Set(), o = [];
  for (const k of S().daftar('arsip-' + u + '-')) if (/^\d{4}-\d\d\.\d+$/.test(k.slice(7 + u.length))) for (const g of (S().ambil(k, {}) || {}).g || []) if (!lihat.has(g.i)) { lihat.add(g.i); o.push(g); }
  o.sort((a, b) => a.t - b.t); return (tembolok[u] = o);
}
const bersih = () => { tembolok = {}; };

/* tarik data terbaru. lapor(teks, bagian) dipanggil untuk menampilkan kemajuan */
async function segarkan(user, opsi) {
  const u = user.trim().toLowerCase(), o = Object.assign({ bulan: 12, lapor: () => {} }, opsi), kini = Date.now();
  o.lapor('Membaca profil', .03);
  const pr = await ambil(API + encodeURIComponent(u)); const st = await ambil(API + encodeURIComponent(u) + '/stats');
  const kel = x => x ? { r: x.last && x.last.rating, rd: x.last && x.last.rd, t: x.last && x.last.date, max: x.best && x.best.rating, mt: x.best && x.best.date, m: x.record && x.record.win, k: x.record && x.record.loss, d: x.record && x.record.draw } : null;
  const data = {
    user: pr.username || u, nama: pr.name || '', avatar: pr.avatar || '', online: pr.last_online || 0, gabung: pr.joined || 0, status: pr.status || '', url: pr.url || 'https://www.chess.com/member/' + u,
    rapid: kel(st.chess_rapid), blitz: kel(st.chess_blitz), bullet: kel(st.chess_bullet), daily: kel(st.chess_daily),
    puzzle: st.tactics && st.tactics.highest ? { max: st.tactics.highest.rating, t: st.tactics.highest.date } : null,
    rush: st.puzzle_rush && st.puzzle_rush.best ? { skor: st.puzzle_rush.best.score, coba: st.puzzle_rush.best.total_attempts } : null, fide: st.fide || pr.fide || 0, waktu: kini
  };
  S().taruh('cc-' + u, data);
  /* jejak harian untuk rating puzzle tertinggi, karena API tidak memberi riwayat puzzle */
  if (data.puzzle) { const j = S().ambil('pz-' + u, {}), h = root.KUR.iso(new Date()); if (j[h] !== data.puzzle.max) S().taruh('pz-' + u, Object.assign({}, j, { [h]: data.puzzle.max })); }
  o.lapor('Membaca daftar arsip', .08);
  const ar = ((await ambil(API + encodeURIComponent(u) + '/games/archives')).archives || []).map(x => x.split('/').slice(-2).join('-')).sort();
  const pilih = ar.slice(-o.bulan).reverse(); let baru = 0, ke = 0;
  for (const b of pilih) {
    ke++;
    const lama = bacaBulan(u, b), [y, m] = b.split('-').map(Number);
    if (lama && lama.tanda.w > tutupBulan(b) && !o.paksa) continue;                 // bulan lampau yang sudah lengkap
    o.lapor('Mengambil partai ' + root.KUR.BULAN[m - 1] + ' ' + y, .08 + .9 * ke / pilih.length);
    const j = await ambil(API + encodeURIComponent(u) + '/games/' + b.replace('-', '/'));
    const g = (j.games || []).map(x => { try { return x.pgn ? dariPGN(x.pgn, u, x) : null; } catch (e) { return null; } }).filter(Boolean);
    baru += Math.max(0, g.length - (lama ? lama.g.length : 0));
    simpanBulan(u, b, g, { w: kini, asal: 'api' });
    if (o.tiap) o.tiap();
  }
  o.lapor('Selesai', 1);
  return { baru, bulan: pilih.length, arsip: ar.length };
}

/* impor manual: PGN dari chess.com, atau JSON dari alamat API */
function impor(teks, user) {
  const u = user.trim().toLowerCase(); let g = [], lain = null; const t = teks.trim();
  if (!t) throw new Error('Isinya kosong.');
  if (t[0] === '{') {
    let j; try { j = JSON.parse(t); } catch (e) { throw new Error('JSON-nya terpotong. Salin ulang seluruh isi halaman.'); }
    if (Array.isArray(j.games)) g = j.games.map(x => x.pgn ? dariPGN(x.pgn, u, x) : null).filter(Boolean);
    else if (j.chess_rapid || j.chess_blitz || j.chess_bullet || j.tactics) lain = j;
    else throw new Error('Ini bukan data partai atau statistik chess.com.');
  } else g = root.PGN.pisah(t).map(x => { try { return dariPGN(x, u, null); } catch (e) { return null; } }).filter(Boolean);
  if (lain) {
    const lamaC = S().ambil('cc-' + u, { user: u }), kel = x => x ? { r: x.last && x.last.rating, t: x.last && x.last.date, max: x.best && x.best.rating, mt: x.best && x.best.date, m: x.record && x.record.win, k: x.record && x.record.loss, d: x.record && x.record.draw } : null;
    S().taruh('cc-' + u, Object.assign({}, lamaC, { rapid: kel(lain.chess_rapid), blitz: kel(lain.chess_blitz), bullet: kel(lain.chess_bullet), daily: kel(lain.chess_daily), puzzle: lain.tactics && lain.tactics.highest ? { max: lain.tactics.highest.rating, t: lain.tactics.highest.date } : null, waktu: Date.now() }));
    return { statistik: true, baru: 0, total: 0 };
  }
  if (!g.length) throw new Error('Tidak ada partai atas nama ' + user + ' di data ini.');
  /* PGN tanpa tautan tidak membawa nomor partai: kenali partai yang sama dari lawan, warna, dan langkahnya */
  const ada = new Map(semua(u).map(x => [x.l.toLowerCase() + x.w + x.s, x]));
  g = g.filter(x => { const y = ada.get(x.l.toLowerCase() + x.w + x.s); return !y || y.i === x.i || Math.abs(y.t - x.t) > 129600; });
  const per = {}; g.forEach(x => (per[bulanDari(x.t)] = per[bulanDari(x.t)] || []).push(x)); let baru = 0;
  for (const b in per) { const l = bacaBulan(u, b), m = new Map((l ? l.g : []).map(x => [x.i, x])), n0 = m.size; per[b].forEach(x => m.set(x.i, x)); baru += m.size - n0; simpanBulan(u, b, [...m.values()].sort((a, z) => a.t - z.t), { w: 0, asal: 'impor' }); }
  const c = S().ambil('cc-' + u, null); if (!c || c.dariImpor) { const o = { user: u, waktu: Date.now(), dariImpor: true, url: 'https://www.chess.com/member/' + u }; for (const k of ['rapid', 'blitz', 'bullet', 'daily']) { const z = semua(u).filter(x => x.k === k && x.r); if (z.length) { const a = z[z.length - 1]; o[k] = { r: a.ra, t: a.t, max: Math.max(...z.map(x => x.ra)) }; } } S().taruh('cc-' + u, o); }
  return { baru, total: g.length };
}

root.CC = { API, GalatCC, segarkan, impor, semua, bersih, dariPGN, keluarga, namaBuka, JALUR, bacaBulan, simpanBulan, bulanDari };
})(window);
