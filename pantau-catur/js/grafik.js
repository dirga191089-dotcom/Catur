/* grafik.js: grafik SVG digambar pada lebar aslinya, dengan keterangan saat disentuh atau diarahkan. */
(function (root) {
'use strict';
const KUR = root.KUR, NS = 'http://www.w3.org/2000/svg';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const s = (t, a, isi) => '<' + t + Object.entries(a).map(([k, v]) => ' ' + k + '="' + v + '"').join('') + (isi === undefined ? '/>' : '>' + isi + '</' + t + '>');
const angka = n => n.toLocaleString('id-ID');

/* satu kotak keterangan dipakai bersama */
let kotak = null;
function tip(html, x, y) {
  if (!kotak) { kotak = document.createElement('div'); kotak.className = 'tip'; kotak.setAttribute('role', 'status'); document.body.appendChild(kotak); }
  if (html === null) { kotak.hidden = true; return; }
  kotak.innerHTML = html; kotak.hidden = false; const r = kotak.getBoundingClientRect(), L = document.documentElement.clientWidth;
  kotak.style.left = Math.max(8, Math.min(L - r.width - 8, x - r.width / 2)) + 'px'; kotak.style.top = (y - r.height - 14 < 8 ? y + 18 : y - r.height - 14) + 'px';
}
addEventListener('scroll', () => kotak && (kotak.hidden = true), { passive: true, capture: true });

/* menggambar ulang saat lebar berubah */
function pasang(el, gambar) {
  let L = 0; const f = () => { const w = Math.floor(el.clientWidth); if (w > 40 && w !== L) { L = w; gambar(w); } };
  const ro = new ResizeObserver(f); ro.observe(el); f(); el._ro = ro;
}
const langkahBagus = (a, b, n) => { const d = (b - a) / n, p = Math.pow(10, Math.floor(Math.log10(d))), f = d / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; };

/* ---------- garis: rating dari waktu ke waktu ---------- */
function garis(el, o) {
  el.classList.add('grafik'); const D = o.deret.filter(d => d.titik.length);
  if (!D.length) { el.innerHTML = '<p class="kosong">' + esc(o.kosong || 'Belum ada data.') + '</p>'; return; }
  pasang(el, L => {
    const T = o.tinggi || 260, kr = 46, kn = o.ujung === false ? 14 : 62, at = 14, bw = 28, W = L - kr - kn, H = T - at - bw;
    const semua = D.flatMap(d => d.titik), x0 = o.dari || Math.min(...semua.map(p => p.x)), x1 = Math.max(o.sampai || 0, ...semua.map(p => p.x)) || x0 + 1;
    let y0 = Math.min(...semua.map(p => p.y)), y1 = Math.max(...semua.map(p => p.y)); if (o.acuan) { y1 = Math.max(y1, o.acuan.y > y1 + 260 ? y1 : o.acuan.y); y0 = Math.min(y0, o.acuan.y < y0 - 260 ? y0 : o.acuan.y); }
    if (y1 - y0 < 60) { const m = (y0 + y1) / 2; y0 = m - 30; y1 = m + 30; } const st = langkahBagus(y0, y1, 4); y0 = Math.floor(y0 / st) * st; y1 = Math.ceil(y1 / st) * st;
    const X = x => kr + (x1 === x0 ? W : (x - x0) / (x1 - x0) * W), Y = y => at + H - (y - y0) / (y1 - y0) * H; let g = '';
    for (let y = y0; y <= y1 + 1e-6; y += st) g += s('line', { x1: kr, x2: kr + W, y1: Y(y), y2: Y(y), class: 'kisi' }) + s('text', { x: kr - 8, y: Y(y) + 4, class: 'sb', 'text-anchor': 'end' }, angka(Math.round(y)));
    const hari = (x1 - x0) / 864e5, nT = Math.max(2, Math.min(6, Math.floor(W / 95))); const lihat = new Set();
    for (let i = 0; i < nT; i++) { const t = x0 + (x1 - x0) * i / (nT - 1), d = new Date(t), tx = hari > 300 ? KUR.BULAN[d.getMonth()].slice(0, 3) + ' ' + String(d.getFullYear()).slice(2) : d.getDate() + ' ' + KUR.BULAN[d.getMonth()].slice(0, 3); if (lihat.has(tx)) continue; lihat.add(tx); g += s('text', { x: X(t), y: T - 8, class: 'sb', 'text-anchor': i === 0 ? 'start' : i === nT - 1 ? 'end' : 'middle' }, tx); }
    if (o.acuan && o.acuan.y >= y0 && o.acuan.y <= y1) g += s('line', { x1: kr, x2: kr + W, y1: Y(o.acuan.y), y2: Y(o.acuan.y), class: 'acuan' }) + s('text', { x: kr + 4, y: Y(o.acuan.y) - 6, class: 'sb kuat' }, esc(o.acuan.nama + ' ' + angka(o.acuan.y)));
    const ujung = [];
    D.forEach(d => { const p = d.titik.map(q => [X(q.x), Y(q.y)]); if (o.isi !== false && D.length === 1) g += s('path', { d: 'M' + p.map(q => q.map(z => z.toFixed(1)).join(' ')).join('L') + 'L' + p[p.length - 1][0].toFixed(1) + ' ' + (at + H) + 'L' + p[0][0].toFixed(1) + ' ' + (at + H) + 'Z', class: 'isi ' + d.warna }); g += s('path', { d: 'M' + p.map(q => q.map(z => z.toFixed(1)).join(' ')).join('L'), class: 'gr ' + d.warna }); const z = p[p.length - 1]; g += s('circle', { cx: z[0], cy: z[1], r: 5, class: 'tt ' + d.warna }); ujung.push({ y: z[1], x: z[0], t: angka(d.titik[d.titik.length - 1].y), n: d.nama }); });
    if (o.ujung !== false) { ujung.sort((a, b) => a.y - b.y); let y = -99; ujung.forEach(u => { y = Math.max(y + 30, u.y); u.ly = Math.min(y, at + H); g += s('text', { x: u.x + 11, y: u.ly + 1, class: 'uj' }, u.t) + (D.length > 1 ? s('text', { x: u.x + 11, y: u.ly + 14, class: 'sb' }, esc(u.n)) : ''); }); }
    el.innerHTML = '<svg width="' + L + '" height="' + T + '" role="img" aria-label="' + esc(o.label || 'Grafik garis') + '">' + g + s('line', { class: 'silang', y1: at, y2: at + H, x1: -9, x2: -9 }) + '<g class="hv"></g></svg>';
    const svg = el.firstChild, sl = svg.querySelector('.silang'), hv = svg.querySelector('.hv');
    const gerak = e => { const r = svg.getBoundingClientRect(), t = x0 + (Math.min(W, Math.max(0, e.clientX - r.left - kr)) / W) * (x1 - x0); let isi = '', xx = 0, h = ''; D.forEach(d => { let b = d.titik[0]; for (const q of d.titik) if (Math.abs(q.x - t) < Math.abs(b.x - t)) b = q; xx = X(b.x); h += s('circle', { cx: xx, cy: Y(b.y), r: 5, class: 'tt ' + d.warna }); if (!isi) isi = '<b>' + new Date(b.x).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) + '</b>'; isi += '<span><i class="kn ' + d.warna + '"></i>' + esc(d.nama) + ' <b>' + angka(b.y) + '</b></span>' + (b.ket ? '<span>' + esc(b.ket) + '</span>' : ''); }); sl.setAttribute('x1', xx); sl.setAttribute('x2', xx); hv.innerHTML = h; tip(isi, r.left + xx, r.top + at + 10); };
    svg.addEventListener('pointermove', gerak); svg.addEventListener('pointerdown', gerak); svg.addEventListener('pointerleave', () => { tip(null); sl.setAttribute('x1', -9); sl.setAttribute('x2', -9); hv.innerHTML = ''; });
  });
}

/* ---------- kolom bertumpuk: menang, remis, kalah per pekan ---------- */
function pekan(el, data) {
  el.classList.add('grafik');
  pasang(el, L => {
    const T = 190, kr = 30, at = 10, bw = 26, W = L - kr - 6, H = T - at - bw, mx = Math.max(4, ...data.map(d => d.m + d.r + d.k)), st = Math.max(1, langkahBagus(0, mx, 3)), y1 = Math.ceil(mx / st) * st, B = W / data.length, lb = Math.min(24, B * .62), Y = v => at + H - v / y1 * H; let g = '';
    for (let y = 0; y <= y1; y += st) g += s('line', { x1: kr, x2: kr + W, y1: Y(y), y2: Y(y), class: 'kisi' }) + s('text', { x: kr - 7, y: Y(y) + 4, class: 'sb', 'text-anchor': 'end' }, y);
    const tiap = Math.ceil(data.length / Math.max(2, Math.floor(W / 70)));
    data.forEach((d, i) => { const x = kr + B * i + (B - lb) / 2; let y = 0; const S = [['k', d.k], ['r', d.r], ['m', d.m]].filter(z => z[1]); S.forEach(([c, v], j) => { const a = Y(y + v), h = Y(y) - a - (j < S.length - 1 ? 2 : 0), atas = j === S.length - 1, rr = atas ? Math.min(4, h) : 0; const yy = a + (j < S.length - 1 ? 2 : 0); if (h > 0) g += s('path', { d: 'M' + x + ' ' + (yy + h) + 'V' + (yy + rr) + 'q0 ' + -rr + ' ' + rr + ' ' + -rr + 'H' + (x + lb - rr) + 'q' + rr + ' 0 ' + rr + ' ' + rr + 'V' + (yy + h) + 'Z', class: 'h-' + c }); y += v; }); if ((data.length - 1 - i) % tiap === 0) g += s('text', { x: x + lb / 2, y: T - 8, class: 'sb', 'text-anchor': 'middle' }, KUR.pendek(d.mulai)); g += s('rect', { x: kr + B * i, y: at, width: B, height: H, fill: 'transparent', 'data-i': i }); });
    el.innerHTML = '<svg width="' + L + '" height="' + T + '" role="img" aria-label="Hasil partai per pekan">' + g + '</svg>';
    const svg = el.firstChild, f = e => { const i = e.target.dataset && e.target.dataset.i; if (i === undefined) return tip(null); const d = data[i], r = e.target.getBoundingClientRect(); tip('<b>Pekan ' + KUR.pendek(d.mulai) + '</b><span><i class="kn h-m"></i>Menang <b>' + d.m + '</b></span><span><i class="kn h-r"></i>Remis <b>' + d.r + '</b></span><span><i class="kn h-k"></i>Kalah <b>' + d.k + '</b></span>', r.left + r.width / 2, r.top + 20); };
    svg.addEventListener('pointermove', f); svg.addEventListener('pointerdown', f); svg.addEventListener('pointerleave', () => tip(null));
  });
}

/* ---------- penilaian mesin sepanjang partai ---------- */
function nilai(el, an, putih, kini, keKlik) {
  el.classList.add('grafik'); const k = root.Mesin.kurva(1500), v = an.v.map(x => root.Mesin.peluang(putih ? x : -x, k));
  pasang(el, L => {
    const T = 96, W = L, n = v.length - 1 || 1, X = i => i / n * W, Y = p => T - p / 100 * T; let d = 'M0 ' + T; v.forEach((p, i) => { d += 'L' + X(i).toFixed(1) + ' ' + Y(p).toFixed(1); }); d += 'L' + W + ' ' + T + 'Z';
    el.innerHTML = '<svg width="' + L + '" height="' + T + '" class="nl" role="img" aria-label="Peluang menang sepanjang partai">' + s('path', { d, class: 'nl-a' }) + s('line', { x1: 0, x2: W, y1: T / 2, y2: T / 2, class: 'kisi' }) + an.km.filter(m => m.b === 3).map(m => s('circle', { cx: X(m.p), cy: Y(v[m.p]), r: 4.5, class: 'tt h-k' })).join('') + s('line', { class: 'kini', x1: X(kini()), x2: X(kini()), y1: 0, y2: T }) + '</svg>';
    const svg = el.firstChild, p = e => { const r = svg.getBoundingClientRect(); return Math.max(0, Math.min(n, Math.round((e.clientX - r.left) / W * n))); };
    svg.addEventListener('pointermove', e => { const i = p(e), r = svg.getBoundingClientRect(); tip('<b>Langkah ' + Math.max(1, Math.ceil(i / 2)) + '</b><span>Peluang menang ' + Math.round(v[i]) + '%</span>', r.left + X(i), r.top); }); svg.addEventListener('pointerleave', () => tip(null)); svg.addEventListener('click', e => keKlik(p(e)));
    el._kini = () => { const l = svg.querySelector('.kini'); l.setAttribute('x1', X(kini())); l.setAttribute('x2', X(kini())); };
  });
}
/* detik per langkah */
function jam(el, waktu, keKlik) {
  el.classList.add('grafik');
  pasang(el, L => {
    const T = 84, kr = 30, bw = 18, H = T - bw - 6, mx = Math.max(20, Math.min(180, Math.max(...waktu))), B = (L - kr) / waktu.length, Y = v => 6 + H - Math.min(mx, v) / mx * H; let g = '';
    [0, Math.round(mx / 2), Math.round(mx)].forEach(y => { g += s('line', { x1: kr, x2: L, y1: Y(y), y2: Y(y), class: 'kisi' }) + s('text', { x: kr - 6, y: Y(y) + 4, class: 'sb', 'text-anchor': 'end' }, y); });
    waktu.forEach((v, i) => { const h = Math.max(1.5, Y(0) - Y(v)); g += s('rect', { x: kr + B * i + 1, y: Y(0) - h, width: Math.max(1, B - 2), height: h, rx: Math.min(2, B / 3), class: v < 4 ? 'h-k' : 'c-rapid' }); if ((i + 1) % 10 === 0) g += s('text', { x: kr + B * (i + .5), y: T - 4, class: 'sb', 'text-anchor': 'middle' }, i + 1); g += s('rect', { x: kr + B * i, y: 0, width: B, height: T - bw, fill: 'transparent', 'data-i': i }); });
    el.innerHTML = '<svg width="' + L + '" height="' + T + '" role="img" aria-label="Detik per langkah">' + g + '</svg>'; const svg = el.firstChild;
    svg.addEventListener('pointermove', e => { const i = e.target.dataset && e.target.dataset.i; if (i === undefined) return tip(null); const r = e.target.getBoundingClientRect(); tip('<b>Langkah ' + (+i + 1) + '</b><span>' + Math.round(waktu[i]) + ' detik</span>', r.left + r.width / 2, r.top + 10); }); svg.addEventListener('pointerleave', () => tip(null)); svg.addEventListener('click', e => { if (e.target.dataset.i !== undefined) keKlik(+e.target.dataset.i); });
  });
}

/* ---------- papan 64 hari ---------- */
function papan64(el, data) {
  el.className = 'p64'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Papan 64 hari terakhir: ' + data.filter(d => d.latihan >= .5).length + ' hari latihan, ' + data.filter(d => d.partai).length + ' hari bermain');
  el.innerHTML = data.map((d, i) => { const gelap = (Math.floor(i / 8) + i % 8) % 2, lv = d.latihan >= .99 ? 3 : d.latihan >= .5 ? 2 : d.latihan > 0 ? 1 : 0; return '<span class="pt' + (gelap ? ' g' : '') + ' l' + lv + (i === 63 ? ' kini' : '') + '" data-i="' + i + '">' + (d.partai ? '<i class="' + (d.m > d.k ? 'm' : d.m < d.k ? 'k' : 'r') + '"></i>' : '') + '</span>'; }).join('');
  const f = e => { const q = e.target.closest('.pt'); if (!q) return tip(null); const d = data[q.dataset.i], r = q.getBoundingClientRect(); tip('<b>' + KUR.panjang(d.d) + '</b><span>' + (d.libur ? 'Hari libur' : d.latihan ? 'Latihan ' + Math.round(d.latihan * 100) + '%' : 'Tidak ada latihan tercatat') + '</span><span>' + (d.partai ? d.partai + ' partai: ' + d.m + ' menang, ' + d.k + ' kalah' : 'Tidak ada partai') + '</span>', r.left + r.width / 2, r.top); };
  el.addEventListener('pointermove', f); el.addEventListener('pointerdown', f); el.addEventListener('pointerleave', () => tip(null));
}

/* baris batang HTML */
const batang = (r) => '<div class="btg">' + r.map(x => '<div class="bt"><span class="bn">' + esc(x.nama) + '</span><span class="bj"><i class="' + (x.warna || 'c-rapid') + '" style="width:' + Math.max(1, Math.min(100, x.p)) + '%"></i>' + (x.patok !== undefined ? '<u style="left:' + x.patok + '%"></u>' : '') + '</span><span class="bv">' + esc(x.nilai) + '</span></div>').join('') + '</div>';

root.Grafik = { garis, pekan, nilai, jam, papan64, batang, esc, tip };
})(window);
