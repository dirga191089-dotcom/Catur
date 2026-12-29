/* sw.js: menyimpan berkas aplikasi supaya tetap terbuka tanpa internet.
   Data chess.com tidak disimpan di sini; aplikasi menyimpannya sendiri di IndexedDB.
   Kalau berkas aplikasi diganti, naikkan nomor versi di bawah. */
const VERSI = 'pantau-catur-5';
const INTI = ['./', 'manifest.webmanifest', 'css/app.css', 'fonts/archivo.woff2', 'fonts/plexmono.woff2',
  'data/buah.js', 'data/baris.js', 'data/minggu.js', 'data/silabus.js', 'data/soal.js', 'data/akhir.js', 'data/buka.js', 'data/model.js', 'data/contoh.js',
  'js/catur.js', 'js/kurikulum.js', 'js/simpan.js', 'js/sinkron.js', 'js/chesscom.js', 'js/statistik.js', 'js/catatan.js', 'js/mesin.js', 'js/papan.js', 'js/grafik.js', 'js/qr.js', 'js/latihan.js', 'js/app.js',
  'vendor/stockfish-sumber.js', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'ikon/ikon-512.png'];
const DASAR = new URL('./', self.location).pathname;

/* sebagian hosting mengalihkan index.html ke /. Jawaban hasil pengalihan tidak boleh dipakai untuk membuka halaman, jadi disalin dulu. */
const polos = async r => r.redirected ? new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers }) : r;
async function simpan(c, kunci, permintaan) { const r = await fetch(permintaan); if (r.ok) await c.put(kunci, await polos(r.clone())); return r; }

self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(VERSI);
  await Promise.all(INTI.map(async u => { const r = await simpan(c, u, new Request(u, { cache: 'reload' })); if (!r.ok) throw new Error(u + ' ' + r.status); }));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('pantau-catur-') && k !== VERSI) await caches.delete(k);
  await self.clients.claim();
})()));

/* tampilkan yang tersimpan, lalu perbarui diam-diam */
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  const halaman = e.request.mode === 'navigate'; if (halaman && u.pathname !== DASAR && u.pathname !== DASAR + 'index.html') return;
  const kunci = halaman ? './' : e.request;
  e.respondWith((async () => {
    const c = await caches.open(VERSI), ada = await c.match(kunci, { ignoreSearch: true }), baru = simpan(c, kunci, halaman ? './' : e.request).catch(() => null);
    if (ada) { e.waitUntil(baru); return ada; }
    const r = await baru; return r ? polos(r) : Response.error();
  })());
});
