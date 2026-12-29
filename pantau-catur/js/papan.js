/* papan.js: papan catur interaktif. Ketuk-ketuk, seret, atau papan ketik. */
(function (root) {
'use strict';
const { Catur, Notasi } = root;
const NAMA = Notasi.NAMA_BUAH;

/* gambar buah sebagai gaya, supaya satu gambar dipakai semua papan. Bentuknya bisa diganti di Atur. */
const SET = root.BUAH_SET, gaya = document.createElement('style'); document.head.appendChild(gaya);
const bentukBuah = n => SET[n] ? n : 'klasik';
const gambarBuah = (n, k) => 'url("data:image/svg+xml,' + encodeURIComponent(SET[bentukBuah(n)].svg[k]).replace(/'/g, '%27') + '")';
const pakaiBuah = n => { gaya.textContent = Object.keys(SET.klasik.svg).map(k => '.b-' + k + '{background-image:' + gambarBuah(n, k) + '}').join('\n'); };
pakaiBuah();
const kelas = (w, t) => 'b-' + (w ? 'w' : 'b') + t.toUpperCase();
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };

class Papan {
  constructor(wadah, o) {
    this.o = Object.assign({ arah: 'w', bisa: null, koordinat: true, onLangkah: null, label: 'Papan catur' }, o);
    this.akar = el('div', 'papan'); wadah.appendChild(this.akar);
    this.akar.tabIndex = 0; this.akar.setAttribute('role', 'application'); this.akar.setAttribute('aria-label', this.o.label + '. Panah untuk pindah petak, Enter untuk memilih.');
    this.lSorot = el('div', 'p-sorot'); this.lKoor = el('div', 'p-koor'); this.lBuah = el('div', 'p-buah'); this.lPanah = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.lPanah.setAttribute('viewBox', '0 0 8 8'); this.lPanah.setAttribute('class', 'p-panah'); this.lTanda = el('div', 'p-tanda');
    this.akar.append(this.lSorot, this.lKoor, this.lBuah, this.lPanah, this.lTanda);
    this.suara = el('div', 'sr'); this.suara.setAttribute('aria-live', 'polite'); wadah.appendChild(this.suara);
    this.c = new Catur(this.o.fen); this.kepingan = new Map(); this.pilih = null; this.kursor = null; this.terakhir = null; this.panah = []; this.tandaKhusus = {};
    this._koordinat(); this._gambar(true); this._acara();
  }
  /* petak -> kolom dan baris layar */
  xy(s) { const f = s.charCodeAt(0) - 97, r = s.charCodeAt(1) - 49; return this.o.arah === 'w' ? [f, 7 - r] : [7 - f, r]; }
  petak(x, y) { const f = this.o.arah === 'w' ? x : 7 - x, r = this.o.arah === 'w' ? 7 - y : y; return String.fromCharCode(97 + f) + (r + 1); }
  _koordinat() {
    this.lKoor.innerHTML = ''; if (!this.o.koordinat) return;
    for (let i = 0; i < 8; i++) {
      const a = el('i', 'k-f'), b = el('i', 'k-r'); a.textContent = this.petak(i, 7)[0]; b.textContent = this.petak(0, i)[1];
      a.style.left = i * 12.5 + '%'; b.style.top = i * 12.5 + '%'; a.classList.toggle('g', (i + 7) % 2 === 1); b.classList.toggle('g', i % 2 === 1); this.lKoor.append(a, b);
    }
  }
  _gambar(tanpaGerak) {
    const baru = new Map(); for (const x of this.c.semua()) baru.set(x.s, x);
    const lama = this.kepingan, sisa = [], perlu = [], hasil = new Map();
    for (const [s, k] of lama) { const n = baru.get(s); if (n && n.w === k.w && n.t === k.t) { hasil.set(s, k); baru.delete(s); } else sisa.push([s, k]); }
    for (const [s, n] of baru) perlu.push([s, n]);
    for (const [s, n] of perlu) {
      let i = sisa.findIndex(([, k]) => k.w === n.w && k.t === n.t); if (i < 0 && this._promo && this._promo.ke === s) i = sisa.findIndex(([z]) => z === this._promo.dari);
      let k; if (i >= 0) { k = sisa.splice(i, 1)[0][1]; if (k.t !== n.t) { k.e.className = 'bd ' + kelas(n.w, n.t); k.t = n.t; } }
      else { k = { w: n.w, t: n.t, e: el('div', 'bd ' + kelas(n.w, n.t)) }; this.lBuah.appendChild(k.e); }
      hasil.set(s, k);
    }
    for (const [, k] of sisa) k.e.remove();
    this._promo = null;
    if (tanpaGerak) this.akar.classList.add('diam');
    for (const [s, k] of hasil) { const [x, y] = this.xy(s); k.e.style.transform = 'translate(' + x * 100 + '%,' + y * 100 + '%)'; }
    if (tanpaGerak) { void this.akar.offsetWidth; this.akar.classList.remove('diam'); }
    this.kepingan = hasil; this._sorot();
  }
  _kotak(s, c, wadah) { const [x, y] = this.xy(s), e = el('div', c); e.style.transform = 'translate(' + x * 100 + '%,' + y * 100 + '%)'; (wadah || this.lSorot).appendChild(e); return e; }
  _sorot() {
    this.lSorot.innerHTML = ''; this.lTanda.innerHTML = '';
    if (this.terakhir) { this._kotak(this.terakhir.dari, 'sq akhir'); this._kotak(this.terakhir.ke, 'sq akhir'); }
    if (this.c.skak()) { const r = this.c.semua().find(x => x.t === 'k' && x.w === this.c.putih); if (r) this._kotak(r.s, 'sq skak'); }
    for (const s in this.tandaKhusus) this._kotak(s, 'sq ' + this.tandaKhusus[s]);
    if (this.pilih) { this._kotak(this.pilih, 'sq pilih'); for (const t of this.c.tujuan(this.pilih)) this._kotak(t.ke, 'ttk' + (t.makan ? ' mkn' : ''), this.lTanda); }
    if (this.kursor && this.fokus) this._kotak(this.kursor, 'sq kursor', this.lTanda);
    this._gambarPanah();
  }
  _gambarPanah() {
    this.lPanah.innerHTML = this.panah.map(p => { const [a, b] = this.xy(p.dari), [c, d] = this.xy(p.ke), dx = c - a, dy = d - b, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, x1 = a + .5 + ux * .28, y1 = b + .5 + uy * .28, x2 = c + .5 - ux * .32, y2 = d + .5 - uy * .32; return '<g class="pn ' + (p.w || 'baik') + '"><line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '"/><path d="M' + (c + .5 - ux * .06) + ' ' + (d + .5 - uy * .06) + 'L' + (x2 - uy * .2) + ' ' + (y2 + ux * .2) + 'L' + (x2 + uy * .2) + ' ' + (y2 - ux * .2) + 'Z"/></g>'; }).join('');
  }
  /* ganti posisi dari luar */
  atur(fen, o) { o = o || {}; this.c = new Catur(fen); this.pilih = null; this.terakhir = o.terakhir || null; this.panah = o.panah || []; this.tandaKhusus = o.tanda || {}; this._gambar(o.diam); }
  aturArah(a) { this.o.arah = a; this._koordinat(); this._gambar(true); }
  balik() { this.aturArah(this.o.arah === 'w' ? 'b' : 'w'); }
  aturPanah(p) { this.panah = p || []; this._gambarPanah(); }
  aturTanda(t) { this.tandaKhusus = t || {}; this._sorot(); }
  aturBisa(b) { this.o.bisa = b; this.pilih = null; this.akar.classList.toggle('main', !!b); this._sorot(); }
  /* jalankan langkah dari program, dengan animasi */
  jalankan(uci) { const m = this.c.jalan(uci); if (!m) return null; if (m.promosi) this._promo = m; this.terakhir = { dari: m.dari, ke: m.ke }; this.pilih = null; this.panah = []; this.tandaKhusus = {}; this._gambar(); this.suara.textContent = Notasi.tulis(m.san); return m; }
  _boleh(s) { const x = this.c.isi(s); return x && x.w === this.c.putih && (this.o.bisa === 'dua' || this.o.bisa === (x.w ? 'w' : 'b')); }

  async _coba(dari, ke) {
    const t = this.c.tujuan(dari).find(x => x.ke === ke); if (!t) return false;
    let pr = ''; if (t.promosi) { pr = await this._pilihPromosi(ke); if (!pr) { this._sorot(); return true; } }
    const uci = dari + ke + pr; this.pilih = null;
    if (this.o.onLangkah) { const h = this.o.onLangkah(uci, this.c); if (h === false) { this._gambar(); return true; } }
    this.jalankan(uci); if (this.o.setelah) this.o.setelah(uci, this.c); return true;
  }
  _pilihPromosi(ke) {
    return new Promise(r => {
      const [x, y] = this.xy(ke), w = this.c.putih, k = el('div', 'promo'); k.style.left = x * 12.5 + '%'; if (y < 4) k.style.top = '0'; else k.style.bottom = '0';
      const tutup = v => { k.remove(); document.removeEventListener('pointerdown', luar, true); r(v); }, luar = e => { if (!k.contains(e.target)) { e.preventDefault(); e.stopPropagation(); tutup(''); } };
      const u = ['q', 'n', 'r', 'b']; (y < 4 ? u : u.slice().reverse()).forEach(p => { const b = el('button', kelas(w, p)); b.type = 'button'; b.setAttribute('aria-label', 'Promosi menjadi ' + NAMA[p]); b.onclick = () => tutup(p); k.appendChild(b); });
      this.akar.appendChild(k); setTimeout(() => document.addEventListener('pointerdown', luar, true), 0); k.querySelector('button').focus({ preventScroll: true });
    });
  }
  _titik(e) { const r = this.akar.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : this.petak(x, y); }
  _acara() {
    let seret = null; const A = this.akar;
    A.addEventListener('pointerdown', e => {
      if (e.button || e.target.closest('.promo')) return; const s = this._titik(e); if (!s) return;
      if (this.o.onKetuk) { this.o.onKetuk(s); return; }
      if (!this.o.bisa) return;
      if (this.pilih && this.pilih !== s && this.c.tujuan(this.pilih).some(t => t.ke === s)) { e.preventDefault(); this._coba(this.pilih, s); return; }
      if (!this._boleh(s)) { this.pilih = null; this._sorot(); return; }
      e.preventDefault(); const sama = this.pilih === s; this.pilih = s; this._sorot();
      const k = this.kepingan.get(s), r = A.getBoundingClientRect(); seret = { s, k, r, sama, id: e.pointerId, x: e.clientX, y: e.clientY, jauh: false }; try { A.setPointerCapture(e.pointerId); } catch (z) { /* tidak didukung */ }
    });
    A.addEventListener('pointermove', e => {
      if (!seret || e.pointerId !== seret.id) return; const d = Math.hypot(e.clientX - seret.x, e.clientY - seret.y); if (!seret.jauh && d < 6) return; seret.jauh = true;
      const q = seret.r.width / 8; seret.k.e.classList.add('angkat'); seret.k.e.style.transform = 'translate(' + (e.clientX - seret.r.left - q / 2) + 'px,' + (e.clientY - seret.r.top - q * (e.pointerType === 'touch' ? .95 : .5)) + 'px)' + (e.pointerType === 'touch' ? ' scale(1.35)' : '');
      const t = this._titik(e); if (t !== seret.atas) { seret.atas = t; this.lTanda.querySelectorAll('.atas').forEach(z => z.remove()); if (t && t !== seret.s) this._kotak(t, 'sq atas', this.lTanda); }
    });
    const lepas = e => {
      if (!seret || e.pointerId !== seret.id) return; const z = seret; seret = null; z.k.e.classList.remove('angkat');
      if (!z.jauh) { if (z.sama) { this.pilih = null; this._sorot(); } return; }
      const t = e.type === 'pointerup' ? this._titik(e) : null, [x, y] = this.xy(z.s);
      const kembali = () => { z.k.e.style.transform = 'translate(' + x * 100 + '%,' + y * 100 + '%)'; };
      if (t && t !== z.s && this.c.tujuan(z.s).some(q => q.ke === t)) { A.classList.add('diam'); kembali(); this._coba(z.s, t).then(() => { void A.offsetWidth; A.classList.remove('diam'); }); } else { kembali(); this._sorot(); }
    };
    A.addEventListener('pointerup', lepas); A.addEventListener('pointercancel', lepas);
    A.addEventListener('focus', () => { this.fokus = A.matches(':focus-visible'); if (this.fokus && !this.kursor) this.kursor = this.o.arah === 'w' ? 'e2' : 'e7'; this._sorot(); });
    A.addEventListener('blur', () => { this.fokus = false; this._sorot(); });
    A.addEventListener('keydown', e => {
      if (e.target.closest('.promo')) return; const g = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (g && (this.o.bisa || this.o.onKetuk)) { e.preventDefault(); e.stopPropagation(); this.fokus = true; const [x, y] = this.xy(this.kursor || 'e4'); this.kursor = this.petak(Math.min(7, Math.max(0, x + g[0])), Math.min(7, Math.max(0, y + g[1]))); this._sorot(); const b = this.c.isi(this.kursor); this.suara.textContent = this.kursor + (b ? ', ' + NAMA[b.t] + (b.w ? ' putih' : ' hitam') : ', kosong'); }
      else if ((e.key === 'Enter' || e.key === ' ') && this.kursor) { e.preventDefault(); const s = this.kursor; if (this.o.onKetuk) return this.o.onKetuk(s); if (!this.o.bisa) return; if (this.pilih && this.c.tujuan(this.pilih).some(t => t.ke === s)) this._coba(this.pilih, s); else { this.pilih = this._boleh(s) ? s : null; this._sorot(); } }
      else if (e.key === 'Escape') { this.pilih = null; this._sorot(); }
    });
    A.addEventListener('contextmenu', e => e.preventDefault());
  }
  hancur() { this.akar.remove(); this.suara.remove(); }
}

/* papan kecil statis untuk daftar */
Papan.mini = (fen, arah, terakhir) => {
  const c = new Catur(fen), xy = s => { const f = s.charCodeAt(0) - 97, r = s.charCodeAt(1) - 49; return arah === 'b' ? [7 - f, r] : [f, 7 - r]; }, T = (s, k) => { const [x, y] = xy(s); return '<div class="' + k + '" style="transform:translate(' + x * 100 + '%,' + y * 100 + '%)"></div>'; };
  return '<div class="papan mini" aria-hidden="true"><div class="p-sorot">' + (terakhir ? T(terakhir.slice(0, 2), 'sq akhir') + T(terakhir.slice(2, 4), 'sq akhir') : '') + '</div><div class="p-buah">' + c.semua().map(x => T(x.s, 'bd ' + kelas(x.w, x.t))).join('') + '</div></div>';
};
Object.assign(Papan, { bentukBuah, gambarBuah, pakaiBuah });
root.Papan = Papan;
})(window);
