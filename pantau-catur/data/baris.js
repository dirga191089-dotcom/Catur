/* Delapan baris menuju GM. Baris 2 dan 3 sama dengan buku 8 bulan yang sedang berjalan
   (16 November 2026 sampai 27 Juni 2027). Durasi Baris 4 ke atas adalah perkiraan. */
window.KUR = window.KUR || {};
KUR.BARIS = [
  {
    n: 1, nama: 'Kenal papan', dari: 0, ke: 800, ukur: 'rapid', minggu: 24, jam: 4,
    tujuan: 'Bisa memainkan partai penuh tanpa langkah ilegal dan memberi mat dengan menteri.',
    alokasi: { Taktik: 35, Endgame: 15, Main: 30, Belajar: 20 },
    ujian: [
      { k: 'rating', teks: 'Rata-rata rating 10 partai rapid terakhir di atas 800', min: 800, n: 10 },
      { k: 'soal', teks: '20 soal mat 1 langkah dan buah gratis, 16 benar', tema: ['mat1', 'gratis'], n: 20, min: 80 },
      { k: 'akhir', teks: 'Mat dengan menteri dan mat dengan dua benteng', id: ['mat_q', 'mat_rr'] },
      { k: 'manual', id: 'notasi1', teks: 'Menulis notasi satu partai penuh tanpa salah' }
    ],
    turnamen: 'Belum perlu. Cukup turnamen sekolah atau klub yang santai.',
    pelatih: 'Orang tua atau guru ekskul sudah cukup.',
    buku: ['Stappenmethode (Chess Steps) 1', 'Lichess Learn, gratis'],
    awas: 'Anak bosan karena terlalu banyak teori. Main dulu, jelaskan belakangan.'
  },
  {
    n: 2, nama: 'Berhenti kehilangan buah', dari: 800, ke: 1100, ukur: 'rapid', minggu: 12, jam: 8,
    tujuan: 'Tidak lagi kehilangan buah tanpa sengaja, dan menghukum buah lawan yang tidak dijaga.',
    alokasi: { Taktik: 25, Endgame: 10, Main: 35, Belajar: 20, Pembukaan: 10 },
    ujian: [
      { k: 'rating', teks: 'Rata-rata rating 20 partai rapid terakhir di atas 1.100', min: 1100, n: 20 },
      { k: 'soal', teks: '30 soal garpu, ikatan, tusukan, dan mat 2 langkah, 24 benar', tema: ['garpu', 'ikatan', 'tusukan', 'mat2'], n: 30, min: 80 },
      { k: 'akhir', teks: 'Tujuh posisi wajib raja, pion, dan benteng', id: ['mat_r', 'kotak', 'op1', 'op2', 'op3', 'op4', 'tepi'] },
      { k: 'blunder', teks: 'Kesalahan besar paling banyak 0,7 per partai di 10 partai yang dianalisis', max: 0.7, n: 10 },
      { k: 'tempo', teks: 'Memakai paling sedikit 40% waktu yang tersedia di partai rapid', min: 40, n: 10 }
    ],
    turnamen: 'Satu turnamen junior tiap 1 sampai 2 bulan.',
    pelatih: 'Dua kelas per minggu: strategi dan bedah partai.',
    buku: ['Stappenmethode 2 dan 3', 'Logical Chess: Move by Move (Chernev)'],
    awas: 'Bermain terlalu cepat. Waktu yang tidak dipakai tidak bernilai apa-apa.'
  },
  {
    n: 3, nama: 'Punya rencana', dari: 1100, ke: 1400, ukur: 'rapid', minggu: 21, jam: 9,
    tujuan: 'Bisa menjelaskan rencana dalam satu kalimat dan menuntaskan endgame dasar.',
    alokasi: { Taktik: 22, Endgame: 13, Main: 35, Belajar: 20, Pembukaan: 10 },
    ujian: [
      { k: 'rating', teks: 'Rata-rata rating 20 partai rapid terakhir di atas 1.400', min: 1400, n: 20 },
      { k: 'soal', teks: '30 soal campuran setingkat, 23 benar', tema: ['campur'], n: 30, min: 76 },
      { k: 'akhir', teks: 'Dua belas posisi wajib, termasuk Lucena dan Philidor', id: ['kunci', 'dari_e1', 'segitiga', 'terobosan', 'bahu', 'retistudy', 'pionjauh', 'qp_d', 'qp_a', 'lucena', 'philidor', 'gajahsalah'] },
      { k: 'blunder', teks: 'Kesalahan besar paling banyak 0,4 per partai di 10 partai yang dianalisis', max: 0.4, n: 10 },
      { k: 'waktu', teks: 'Tidak kalah karena waktu di 20 partai rapid terakhir', max: 0, n: 20 }
    ],
    turnamen: 'Kejurprov dan Kejurnas junior. Usahakan 20 sampai 30 partai klasik setahun.',
    pelatih: 'Dua kelas per minggu dengan pelatih bergelar.',
    buku: ['Stappenmethode 3 dan 4', "Silman's Complete Endgame Course, bagian sampai 1400"],
    awas: 'Menambah pembukaan baru terus-menerus. Satu repertoar yang dipahami lebih berguna.'
  },
  {
    n: 4, nama: 'Rating FIDE pertama', dari: 1400, ke: 1700, ukur: 'rapid', fide: [1660, 1760], minggu: 60, jam: 11, siklus: true,
    tujuan: 'Punya rating FIDE klasik dan bisa bertahan empat jam di satu partai.',
    alokasi: { Taktik: 22, Endgame: 14, Strategi: 18, Pembukaan: 12, Partai: 34 },
    ujian: [
      { k: 'rating', teks: 'Rata-rata rating 20 partai rapid terakhir di atas 1.700', min: 1700, n: 20 },
      { k: 'manual', id: 'fide1', teks: 'Rating FIDE klasik sudah terbit' },
      { k: 'soal', teks: '30 soal campuran tanpa petunjuk tema, 22 benar', tema: ['campur'], n: 30, min: 73 },
      { k: 'akhir', teks: 'Delapan posisi wajib benteng, gajah, dan pion', id: ['trebuchet', 'terlindung', 'belakangpion', 'terpotong', 'baris8', 'rvp', 'mat_bb', 'bedawarna'] },
      { k: 'manual', id: 'klasik4', teks: 'Paling sedikit 40 partai klasik dalam 12 bulan terakhir' }
    ],
    turnamen: '4 sampai 6 turnamen klasik ber-rating FIDE setahun, 40 sampai 50 partai.',
    pelatih: 'Pelatih FM atau IM, dua kelas per minggu.',
    buku: ['Seri Yusupov, tingkat Fundamentals', 'Stappenmethode 5', "Silman's Complete Endgame Course sampai 1800"],
    awas: 'Hanya main online. Rating FIDE dan kesabaran hanya tumbuh di papan sungguhan.'
  },
  {
    n: 5, nama: 'Menembus 2000', dari: 1700, ke: 2000, ukur: 'rapid', fide: [1760, 1970], minggu: 108, jam: 12, siklus: true,
    tujuan: 'Menguasai struktur pion, menghitung lima sampai enam langkah, dan punya repertoar lengkap.',
    alokasi: { Taktik: 20, Endgame: 15, Strategi: 18, Pembukaan: 15, Partai: 32 },
    ujian: [
      { k: 'fide', teks: 'Rating FIDE klasik 1.970 atau lebih', min: 1970 },
      { k: 'akhir', teks: 'Lima posisi wajib tingkat lanjut', id: ['pbt', 'sisipendek', 'vancura', 'saavedra', 'rvb'] },
      { k: 'manual', id: 'kalk5', teks: '6 soal kalkulasi sulit dalam 45 menit, 4 benar dengan variasi tertulis' },
      { k: 'manual', id: 'klasik5', teks: 'Paling sedikit 60 partai klasik dalam 12 bulan terakhir' }
    ],
    turnamen: '6 sampai 8 turnamen klasik setahun, termasuk ajang kelompok umur ASEAN atau Asia.',
    pelatih: 'IM dengan rencana tahunan. Tambah sparring yang ratingnya 100 sampai 200 di atas.',
    buku: ['Seri Yusupov, tingkat Beyond the Basics', '100 Endgames You Must Know (de la Villa)', 'Chess Structures (Flores Rios)', 'Zürich 1953 (Bronstein)'],
    awas: 'Menghafal pembukaan 20 langkah tanpa tahu rencana sesudahnya.'
  },
  {
    n: 6, nama: 'Master nasional ke FIDE Master', dari: 1970, ke: 2300, ukur: 'fide', minggu: 192, jam: 17, siklus: true,
    tujuan: 'Melewati WFM (2.100), WIM (2.200), sampai FM (2.300).',
    alokasi: { Kalkulasi: 22, Endgame: 15, Strategi: 17, Pembukaan: 18, Partai: 28 },
    ujian: [
      { k: 'fide', teks: 'Rating FIDE klasik 2.300 atau lebih', min: 2300 },
      { k: 'akhir', teks: 'Mat gajah dan kuda di bawah 50 langkah, dan Centurini', id: ['mat_bn', 'centurini'] },
      { k: 'manual', id: 'klasik6', teks: 'Paling sedikit 80 partai klasik dalam 12 bulan terakhir' },
      { k: 'manual', id: 'file6', teks: 'File repertoar lengkap untuk Putih dan Hitam, diperbarui tiap bulan' }
    ],
    turnamen: '8 sampai 10 turnamen klasik setahun, separuhnya di luar negeri.',
    pelatih: 'GM atau IM berpengalaman, plus sparring tetap. Mulai latihan fisik terjadwal.',
    buku: ["Dvoretsky's Endgame Manual", 'Seri Grandmaster Preparation (Aagaard)', 'Endgame Strategy (Shereshevsky)', 'My Great Predecessors (Kasparov)'],
    awas: 'Rating macet 6 sampai 12 bulan itu biasa di sini. Banyak pemain berhenti di fase ini.'
  },
  {
    n: 7, nama: 'International Master', dari: 2300, ke: 2400, ukur: 'fide', minggu: 144, jam: 19, siklus: true,
    tujuan: 'Rating 2.400 dan tiga norma IM. WGM (2.300 dan tiga norma) dilewati di jalan.',
    alokasi: { Kalkulasi: 22, Endgame: 13, Strategi: 17, Pembukaan: 22, Partai: 26 },
    ujian: [
      { k: 'fide', teks: 'Rating FIDE klasik 2.400 atau lebih', min: 2400 },
      { k: 'norma', teks: 'Tiga norma IM dari paling sedikit 27 partai', gelar: 'IM', n: 3 },
      { k: 'akhir', teks: 'Menteri lawan benteng, dan benteng 4 lawan 3', id: ['qvr', 'r4v3'] }
    ],
    turnamen: '9 sampai 11 turnamen setahun. Pilih yang memenuhi syarat norma: lawan bergelar dan minimal tiga federasi.',
    pelatih: 'Pelatih GM tetap dan pelatih pembukaan. Butuh sponsor untuk perjalanan.',
    buku: ["Dvoretsky's Analytical Manual", 'Positional Decision Making in Chess (Gelfand)', 'Thinking Inside the Box (Aagaard)'],
    awas: 'Mengejar norma di setiap turnamen. Norma datang saat kekuatannya sudah ada.'
  },
  {
    n: 8, nama: 'Grandmaster', dari: 2400, ke: 2500, ukur: 'fide', minggu: 168, jam: 20, siklus: true,
    tujuan: 'Rating 2.500 dan tiga norma GM dari paling sedikit 27 partai.',
    alokasi: { Kalkulasi: 20, Endgame: 12, Strategi: 15, Pembukaan: 27, Partai: 26 },
    ujian: [
      { k: 'fide', teks: 'Rating FIDE klasik 2.500 atau lebih', min: 2500 },
      { k: 'norma', teks: 'Tiga norma GM dari paling sedikit 27 partai', gelar: 'GM', n: 3 },
      { k: 'akhir', teks: 'Bertahan 50 langkah: benteng lawan benteng dan gajah', id: ['rbvr'] }
    ],
    turnamen: '10 sampai 12 turnamen setahun, termasuk turnamen tertutup norma GM dan liga beregu.',
    pelatih: 'Tim kecil: GM utama, pelatih pembukaan, sparring 2.500, pelatih fisik.',
    buku: ["Recognizing Your Opponent's Resources (Dvoretsky)", 'Dynamic Decision Making in Chess (Gelfand)', 'Partai pemain 2.700 ke atas tiap pekan'],
    awas: 'Sekolah, kesehatan, dan keuangan keluarga harus tetap berdiri tanpa gelar ini.'
  }
];

/* Kebiasaan berpikir, satu per minggu, berputar */
KUR.KEBIASAAN = [
  ['Sebut balasan terkuat lawan', 'Sebelum menyentuh buah, bisikkan satu balasan lawan yang paling mengganggu.'],
  ['Tangan di pangkuan', 'Buah baru disentuh setelah keputusan selesai di kepala.'],
  ['Lihat semua skak', 'Tiap giliran, daftar skak untukmu dan untuk lawan. Butuh lima detik.'],
  ['Buah mana yang tidak dijaga', 'Cari buah tanpa penjaga di kedua sisi, setiap kali lawan selesai jalan.'],
  ['Lirik jam tiap lima langkah', 'Bandingkan sisa waktu dengan patokan di lembar latihan.'],
  ['Cari yang lebih baik', 'Sudah ketemu langkah bagus? Beri diri 20 detik untuk mencari satu lagi.'],
  ['Lawan mau apa', 'Setelah lawan jalan, jawab dulu: apa yang berubah dan apa ancamannya.'],
  ['Hitung sampai tenang', 'Berhenti menghitung hanya saat tidak ada lagi skak atau makan.'],
  ['Satu kalimat rencana', 'Di langkah 12 sampai 15, ucapkan rencanamu dalam satu kalimat.'],
  ['Buah terburuk dulu', 'Kalau bingung, perbaiki buah yang paling tidak berguna.'],
  ['Unggul berarti sederhana', 'Setelah unggul, tukar buah dan matikan permainan balik lawan.'],
  ['Napas setelah kesalahan', 'Setelah langkah buruk, tarik napas tiga kali. Partai dimulai lagi dari posisi ini.'],
  ['Cek petak yang ditinggalkan', 'Sebelum buah pergi, lihat apa yang tadinya ia jaga.'],
  ['Jangan dorong pion di depan raja', 'Kecuali ada alasan yang bisa kamu sebutkan.'],
  ['Skak dan makan milik lawan', 'Setelah memilih langkah, periksa semua skak dan makan yang dimiliki lawan.'],
  ['Pakai waktu di titik balik', 'Langkah biasa boleh cepat. Saat struktur atau materi berubah, pikirkan paling sedikit satu menit.']
];

/* Syarat gelar FIDE. Sumber: FIDE Title Regulations 2024 (berlaku 1 Januari 2024) */
KUR.GELAR = [
  { g: 'WCM', nama: 'Woman Candidate Master', r: 2000 },
  { g: 'WFM', nama: 'Woman FIDE Master', r: 2100 },
  { g: 'CM', nama: 'Candidate Master', r: 2200 },
  { g: 'WIM', nama: 'Woman International Master', r: 2200, norma: 3, perf: 2250, lawan: 2030 },
  { g: 'WGM', nama: 'Woman Grandmaster', r: 2300, norma: 3, perf: 2400, lawan: 2180 },
  { g: 'FM', nama: 'FIDE Master', r: 2300 },
  { g: 'IM', nama: 'International Master', r: 2400, norma: 3, perf: 2450, lawan: 2230 },
  { g: 'GM', nama: 'Grandmaster', r: 2500, norma: 3, perf: 2600, lawan: 2380 }
];
/* Jalur gelar langsung dari kelompok umur, kategori putri. Sumber: tabel FIDE berlaku 1 Januari 2026 */
KUR.LANGSUNG = [
  ['ASEAN KU 8, 10, 12', 'Emas, perak, atau perunggu', 'WCM'],
  ['ASEAN KU 14, 16', 'Juara bersama; perak atau perunggu', 'WFM; WCM'],
  ['ASEAN KU 18', 'Emas atau perak; perunggu', 'WFM; WCM'],
  ['ASEAN KU 20', 'Emas; perak atau perunggu', 'norma WIM; WFM'],
  ['Asia KU 7 sampai 11', 'Emas, perak, atau perunggu', 'WCM'],
  ['Asia KU 12 sampai 15', 'Juara bersama; perak atau perunggu', 'WFM; WCM'],
  ['Asia KU 18', 'Emas; perak atau perunggu', 'WIM; WFM'],
  ['Dunia KU 7 sampai 11', 'Emas, perak, atau perunggu', 'WCM'],
  ['Dunia KU 12, 13', 'Juara bersama; perak atau perunggu', 'WFM; WCM'],
  ['Dunia KU 14 sampai 17', 'Emas; perak atau perunggu', 'WIM; WFM'],
  ['Dunia KU 18', 'Emas; perak atau perunggu', 'WGM; WIM']
];
/* Rating minimum supaya gelar langsung aktif penuh; di bawah itu gelarnya bersyarat */
KUR.MIN_LANGSUNG = { WCM: 1800, WFM: 1900, WIM: 2000, WGM: 2100, CM: 2000, FM: 2100, IM: 2200, GM: 2300 };

/* Padanan rating rapid chess.com ke FIDE dan Lichess rapid. Sumber: ChessGoals, pembaruan Juli 2026 */
KUR.PADANAN = [[815, 0, 1290], [905, 0, 1360], [995, 0, 1425], [1085, 0, 1490], [1170, 0, 1555], [1255, 0, 1615], [1340, 1660, 1680], [1420, 1670, 1740], [1500, 1685, 1795], [1580, 1710, 1850], [1655, 1740, 1905], [1730, 1780, 1960], [1800, 1820, 2015], [1870, 1865, 2065], [1935, 1915, 2115], [1995, 1965, 2165], [2055, 2020, 2215], [2110, 2075, 2260], [2165, 2135, 2310], [2215, 2190, 2355], [2260, 2245, 2400], [2300, 2300, 2445], [2340, 2350, 2490], [2375, 2400, 2530], [2405, 2445, 2575], [2430, 2485, 2615]];
