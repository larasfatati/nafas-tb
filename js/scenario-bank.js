// =====================================================================
// NAFAS-TB · js/scenario-bank.js
// Bank cadangan OFFLINE: 12 skenario investigasi kontak, 20 soal PG,
// pre-test, set soal visual 3 ruangan, profil pejamu (Stasiun 2),
// basis pengetahuan Ibu Fatati (mode offline), dan penilai rubrik heuristik.
// DOSEN: tambah skenario baru dengan menyalin salah satu objek di SKENARIO.
// =====================================================================

const K = (id, nama, usia, hubungan, jam, faktor = [], gejala = []) =>
  ({ id, nama, usia, hubungan, jam_paparan_per_hari: jam, faktor_risiko: faktor, gejala });

export const SKENARIO = [
  {
    judul: 'Batuk Lama di Rumah Petak Kroman', setting: 'rumah',
    narasi: 'Pak Slamet (48), buruh pelabuhan Gresik, batuk 6 minggu dan berat badan turun. TCM: MTB terdeteksi, rifampisin sensitif. Ia tinggal di rumah petak 2 kamar bersama keluarga besar dengan satu jendela yang jarang dibuka.',
    ruang: { panjang_m: 6, lebar_m: 4, tinggi_m: 2.8, jumlah_jendela: 2, jendela_terbuka: 0, ach: 0.8 },
    kasus_indeks: { nama: 'Pak Slamet', usia: 48, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 6, kavitas: true },
    kontak: [
      K('K1', 'Bu Sri', 45, 'istri, sekamar', 12, ['diabetes melitus'], ['batuk 2 minggu']),
      K('K2', 'Dimas', 3, 'cucu, serumah', 14, ['balita'], []),
      K('K3', 'Rina', 19, 'anak, serumah', 8, [], []),
      K('K4', 'Mbah Ponirah', 72, 'ibu mertua, serumah', 16, ['lansia', 'malnutrisi'], ['demam malam']),
      K('K5', 'Pak Darto', 50, 'rekan kerja', 4, ['perokok'], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2', 'K4'], prioritas_sedang: ['K3'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K4: ['skrining gejala', 'rontgen dada', 'TCM'], K3: ['skrining gejala', 'uji infeksi (TST/IGRA)', 'TPT'], K5: ['skrining gejala'] },
      pembahasan: 'Kasus indeks sangat infeksius (TCM positif, kavitas, batuk 6 minggu). Kontak serumah yang bergejala (Bu Sri, Mbah Ponirah) harus segera diperiksa TCM. Balita serumah prioritas tinggi untuk TPT setelah TB aktif disingkirkan.',
    },
  },
  {
    judul: 'Kamar Kos Mahasiswa Sumber', setting: 'kos',
    narasi: 'Fajar (21), mahasiswa, batuk 4 minggu, BTA positif. Ia tinggal di kos 3×3 m berdua dengan teman sekamar; kos berlantai dua dengan lorong sempit dan 12 penghuni.',
    ruang: { panjang_m: 3, lebar_m: 3, tinggi_m: 2.7, jumlah_jendela: 1, jendela_terbuka: 0, ach: 0.5 },
    kasus_indeks: { nama: 'Fajar', usia: 21, hasil_lab: 'BTA positif', lama_batuk_minggu: 4, kavitas: false },
    kontak: [
      K('K1', 'Rizal', 21, 'teman sekamar', 10, ['perokok'], ['batuk 1 minggu']),
      K('K2', 'Yoga', 22, 'tetangga kamar', 3, [], []),
      K('K3', 'Bu Kos (Bu Har)', 55, 'pemilik kos', 1, ['diabetes melitus'], []),
      K('K4', 'Andi', 20, 'teman sekelas', 2, ['HIV positif'], []),
      K('K5', 'Lutfi', 23, 'penghuni lantai 2', 0.5, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K4'], prioritas_sedang: ['K2', 'K3'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala', 'uji infeksi (TST/IGRA)'], K3: ['skrining gejala', 'rontgen dada'], K5: ['skrining gejala'] },
      pembahasan: 'Teman sekamar bergejala dengan paparan 10 jam/hari adalah prioritas utama. Andi ODHIV walau paparan singkat berisiko tinggi progresi sehingga wajib skrining dan TPT bila TB aktif disingkirkan.',
    },
  },
  {
    judul: 'Asrama Santri Putra', setting: 'pesantren',
    narasi: 'Ustadz Hamid melaporkan santri Ilham (15) batuk 5 minggu, TCM MTB terdeteksi. Satu kamar asrama 8×5 m dihuni 20 santri, tidur berjajar, jendela ditutup karena dingin malam.',
    ruang: { panjang_m: 8, lebar_m: 5, tinggi_m: 3, jumlah_jendela: 4, jendela_terbuka: 1, ach: 1.5 },
    kasus_indeks: { nama: 'Ilham', usia: 15, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 5, kavitas: true },
    kontak: [
      K('K1', 'Zaki', 14, 'teman tidur sebelah', 10, ['malnutrisi'], ['batuk 3 minggu', 'berat badan turun']),
      K('K2', 'Fauzan', 15, 'satu kamar', 10, [], []),
      K('K3', 'Ustadz Hamid', 38, 'pembina asrama', 3, ['perokok'], []),
      K('K4', 'Bilal', 12, 'satu kamar', 10, [], ['demam']),
      K('K5', 'Bu Aminah', 50, 'juru masak', 1, ['diabetes melitus'], []),
      K('K6', 'Rafi', 16, 'beda kamar, satu kelas', 4, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K4', 'K2'], prioritas_sedang: ['K3', 'K6'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada', 'TCM'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K3: ['skrining gejala', 'rontgen dada'], K6: ['skrining gejala', 'uji infeksi (TST/IGRA)'], K5: ['skrining gejala'] },
      pembahasan: 'Hunian padat dengan paparan malam panjang. Santri bergejala (Zaki, Bilal) diperiksa TCM. Kontak sekamar tanpa gejala dievaluasi untuk TPT. Pertimbangkan skrining massal satu asrama.',
    },
  },
  {
    judul: 'Blok Hunian Lapas', setting: 'lapas',
    narasi: 'Warga binaan Bambang (34) di blok C, batuk 8 minggu, BTA positif dengan kavitas. Sel 6×4 m dihuni 14 orang, ventilasi hanya jeruji kecil di atas.',
    ruang: { panjang_m: 6, lebar_m: 4, tinggi_m: 3, jumlah_jendela: 1, jendela_terbuka: 1, ach: 1 },
    kasus_indeks: { nama: 'Bambang', usia: 34, hasil_lab: 'BTA positif', lama_batuk_minggu: 8, kavitas: true },
    kontak: [
      K('K1', 'Hendra', 29, 'satu sel', 20, ['HIV positif'], ['batuk 2 minggu']),
      K('K2', 'Joko', 41, 'satu sel', 20, ['perokok'], []),
      K('K3', 'Agus', 52, 'satu sel', 20, ['diabetes melitus'], []),
      K('K4', 'Petugas Wahyu', 30, 'sipir blok', 2, [], []),
      K('K5', 'Tono', 25, 'blok sebelah', 1, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2', 'K3'], prioritas_sedang: ['K4'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K3: ['skrining gejala', 'rontgen dada', 'TPT'], K4: ['skrining gejala', 'uji infeksi (TST/IGRA)'], K5: ['skrining gejala'] },
      pembahasan: 'Lapas adalah setting berisiko sangat tinggi: paparan 20 jam/hari dan kasus indeks berkavitas. ODHIV bergejala harus segera TCM. Seluruh penghuni sel layak skrining rontgen.',
    },
  },
  {
    judul: 'Kelas Pagi Program Studi', setting: 'kelas',
    narasi: 'Dosen tamu, Pak Yusuf (44), terdiagnosis TB paru klinis (rontgen sugestif, BTA negatif) setelah mengajar 3 minggu. Kelas 10×8 m, AC split, jendela tertutup permanen.',
    ruang: { panjang_m: 10, lebar_m: 8, tinggi_m: 3.2, jumlah_jendela: 4, jendela_terbuka: 0, ach: 1 },
    kasus_indeks: { nama: 'Pak Yusuf', usia: 44, hasil_lab: 'klinis', lama_batuk_minggu: 3, kavitas: false },
    kontak: [
      K('K1', 'Nadia', 20, 'mahasiswa baris depan', 2, [], []),
      K('K2', 'Bagus', 21, 'asisten dosen', 4, ['perokok'], ['batuk 2 minggu']),
      K('K3', 'Ibu Lina', 47, 'istri (serumah)', 12, ['diabetes melitus'], []),
      K('K4', 'Aisyah', 4, 'anak (serumah)', 12, ['balita'], []),
      K('K5', 'Reza', 20, 'mahasiswa baris belakang', 2, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K3', 'K4', 'K2'], prioritas_sedang: ['K1'], pemantauan: ['K5'],
      tindakan: { K3: ['skrining gejala', 'rontgen dada'], K4: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala', 'rontgen dada', 'TCM'], K1: ['skrining gejala'], K5: ['skrining gejala'] },
      pembahasan: 'Kasus indeks klinis cenderung kurang infeksius dibanding terkonfirmasi bakteriologis, tetapi kontak serumah tetap prioritas. Anak balita serumah perlu TPT setelah TB aktif disingkirkan; asisten bergejala perlu TCM.',
    },
  },
  {
    judul: 'Angkot Lyn Gresik–Surabaya', setting: 'angkot',
    narasi: 'Sopir angkot Pak Kasim (51), batuk 7 minggu, TCM MTB terdeteksi. Ia bekerja 10 jam/hari, kaca jendela sering ditutup saat hujan. Penumpang langganan dan kernet ikut terpapar.',
    ruang: { panjang_m: 3.5, lebar_m: 1.6, tinggi_m: 1.4, jumlah_jendela: 4, jendela_terbuka: 2, ach: 8 },
    kasus_indeks: { nama: 'Pak Kasim', usia: 51, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 7, kavitas: true },
    kontak: [
      K('K1', 'Udin', 24, 'kernet', 10, ['perokok'], ['batuk 3 minggu']),
      K('K2', 'Bu Tini', 39, 'penumpang langganan (pedagang)', 1.5, [], []),
      K('K3', 'Salsa', 17, 'pelajar langganan', 1, [], []),
      K('K4', 'Bu Kasim', 49, 'istri, serumah', 12, ['diabetes melitus'], []),
      K('K5', 'Arif', 2, 'cucu, serumah', 10, ['balita'], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K4', 'K5'], prioritas_sedang: ['K2'], pemantauan: ['K3'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada'], K5: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala'], K3: ['skrining gejala'] },
      pembahasan: 'Walau angkot berventilasi lebih baik saat jendela terbuka, kernet terpapar lama dan bergejala. Kontak serumah (istri dengan DM, cucu balita) tetap prioritas tinggi.',
    },
  },
  {
    judul: 'Ruang Tunggu Puskesmas', setting: 'puskesmas',
    narasi: 'Bu Wati (37) menunggu 3 jam di ruang tunggu Puskesmas yang padat sebelum terdiagnosis TB (TCM MTB terdeteksi). Ruang 8×6 m, kipas angin, jendela sebagian terbuka.',
    ruang: { panjang_m: 8, lebar_m: 6, tinggi_m: 3, jumlah_jendela: 4, jendela_terbuka: 2, ach: 4 },
    kasus_indeks: { nama: 'Bu Wati', usia: 37, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 5, kavitas: false },
    kontak: [
      K('K1', 'Pak Rahman (suami)', 40, 'suami, serumah', 12, ['perokok'], []),
      K('K2', 'Kirana', 1, 'anak, serumah', 16, ['balita'], []),
      K('K3', 'Ibu hamil antre ANC', 28, 'pengunjung', 3, ['kehamilan'], []),
      K('K4', 'Mas Doni', 33, 'pengunjung ODHIV (klinik PDP)', 3, ['HIV positif'], []),
      K('K5', 'Petugas loket', 26, 'petugas', 6, [], []),
      K('K6', 'Pak Yanto', 60, 'pengunjung', 2, ['lansia'], ['batuk 4 minggu']),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2', 'K6', 'K4'], prioritas_sedang: ['K3', 'K5'], pemantauan: [],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K6: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada', 'TPT'], K3: ['skrining gejala', 'rujuk'], K5: ['skrining gejala', 'uji infeksi (TST/IGRA)'] },
      pembahasan: 'Kontak serumah tetap prioritas utama. Di fasyankes, pengunjung rentan (ODHIV) dan yang bergejala perlu ditelusuri. Pelajaran PPI: triase batuk & pemisahan pasien batuk di ruang tunggu.',
    },
  },
  {
    judul: 'Lini Jahit Pabrik Garmen', setting: 'pabrik',
    narasi: 'Operator jahit Mbak Rini (29) batuk 5 minggu, BTA positif. Lini produksi 20×10 m, 60 pekerja, shift 8 jam, exhaust sering mati untuk hemat listrik.',
    ruang: { panjang_m: 20, lebar_m: 10, tinggi_m: 4, jumlah_jendela: 6, jendela_terbuka: 1, ach: 2 },
    kasus_indeks: { nama: 'Mbak Rini', usia: 29, hasil_lab: 'BTA positif', lama_batuk_minggu: 5, kavitas: false },
    kontak: [
      K('K1', 'Mbak Eka', 27, 'sebelah meja jahit', 8, ['malnutrisi'], ['batuk 2 minggu']),
      K('K2', 'Mbak Dewi', 31, 'satu lini', 8, [], []),
      K('K3', 'Pak Mandor', 45, 'pengawas lini', 4, ['diabetes melitus'], []),
      K('K4', 'Rafa', 4, 'anak (serumah)', 12, ['balita'], []),
      K('K5', 'Mbak Yuli', 26, 'lini lain, satu kantin', 1, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K4'], prioritas_sedang: ['K2', 'K3'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala', 'rontgen dada'], K3: ['skrining gejala', 'rontgen dada'], K5: ['skrining gejala'] },
      pembahasan: 'Pekerja di sebelah meja yang bergejala dan malnutrisi diprioritaskan. Anak balita serumah prioritas tinggi untuk TPT. Pabrik perlu program TB di tempat kerja (skrining berkala, exhaust menyala).',
    },
  },
  {
    judul: 'Rumah Panggung Nelayan Ujungpangkah', setting: 'rumah',
    narasi: 'Pak Rofiq (60), nelayan perokok berat, batuk 10 minggu dan sesak. TCM MTB terdeteksi, resistan rifampisin (TB RO). Rumah 7×5 m dihuni 6 orang.',
    ruang: { panjang_m: 7, lebar_m: 5, tinggi_m: 2.8, jumlah_jendela: 3, jendela_terbuka: 1, ach: 2 },
    kasus_indeks: { nama: 'Pak Rofiq', usia: 60, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 10, kavitas: true },
    kontak: [
      K('K1', 'Bu Rofiq', 57, 'istri', 14, ['diabetes melitus'], []),
      K('K2', 'Hafiz', 30, 'anak, ikut melaut', 12, ['perokok'], ['batuk 3 minggu']),
      K('K3', 'Nayla', 6, 'cucu', 12, [], []),
      K('K4', 'Zidan', 1, 'cucu', 14, ['balita', 'gizi kurang'], []),
      K('K5', 'Pak RT', 55, 'tetangga, sering ngopi', 1, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K2', 'K4', 'K1', 'K3'], prioritas_sedang: [], pemantauan: ['K5'],
      tindakan: { K2: ['skrining gejala', 'rontgen dada', 'TCM'], K4: ['skrining gejala', 'rontgen dada', 'rujuk'], K1: ['skrining gejala', 'rontgen dada', 'TCM'], K3: ['skrining gejala', 'rontgen dada', 'rujuk'], K5: ['skrining gejala'] },
      pembahasan: 'Kasus TB RO: kontak bergejala wajib TCM (yang juga mendeteksi resistansi rifampisin). TPT untuk kontak TB RO memerlukan regimen khusus, sehingga balita/anak dirujuk ke dokter spesialis/TAK.',
    },
  },
  {
    judul: 'Pondok Pesantren Putri – Kamar Tahfidz', setting: 'pesantren',
    narasi: 'Santriwati Aulia (17) batuk 4 minggu, TCM MTB terdeteksi. Kamar 6×4 m dihuni 12 santri, sering mengaji bersama dengan suara keras di ruang tertutup.',
    ruang: { panjang_m: 6, lebar_m: 4, tinggi_m: 2.8, jumlah_jendela: 2, jendela_terbuka: 0, ach: 0.7 },
    kasus_indeks: { nama: 'Aulia', usia: 17, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 4, kavitas: false },
    kontak: [
      K('K1', 'Nisa', 16, 'teman sekamar', 12, [], ['batuk 2 minggu', 'keringat malam']),
      K('K2', 'Hana', 15, 'teman sekamar', 12, ['malnutrisi'], []),
      K('K3', 'Ustadzah Laila', 30, 'pembina, ODHIV', 3, ['HIV positif'], []),
      K('K4', 'Zahra', 17, 'satu halaqah', 3, [], []),
      K('K5', 'Bu Kantin', 48, 'penjual kantin', 0.5, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2', 'K3'], prioritas_sedang: ['K4'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K3: ['skrining gejala', 'rontgen dada', 'TPT'], K4: ['skrining gejala', 'uji infeksi (TST/IGRA)'], K5: ['skrining gejala'] },
      pembahasan: 'Mengaji/bernyanyi bersama meningkatkan emisi droplet nuclei. Teman sekamar bergejala diperiksa TCM; santri malnutrisi dan pembina ODHIV prioritas tinggi untuk TPT setelah TB aktif disingkirkan.',
    },
  },
  {
    judul: 'Kontrakan Pekerja Smelter', setting: 'kos',
    narasi: 'Pekerja proyek Dedi (26) asal Madura, batuk 6 minggu, BTA positif. Kontrakan 4×4 m dihuni 5 pekerja bergantian shift, kasur selalu dipakai, jendela menghadap tembok.',
    ruang: { panjang_m: 4, lebar_m: 4, tinggi_m: 2.6, jumlah_jendela: 1, jendela_terbuka: 0, ach: 0.6 },
    kasus_indeks: { nama: 'Dedi', usia: 26, hasil_lab: 'BTA positif', lama_batuk_minggu: 6, kavitas: true },
    kontak: [
      K('K1', 'Holis', 28, 'satu kontrakan', 10, ['perokok', 'malnutrisi'], ['batuk 3 minggu']),
      K('K2', 'Sanusi', 35, 'satu kontrakan', 10, ['diabetes melitus'], []),
      K('K3', 'Rudi', 24, 'satu kontrakan (shift malam)', 6, [], []),
      K('K4', 'Mandor Eko', 40, 'mandor proyek', 2, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2'], prioritas_sedang: ['K3'], pemantauan: ['K4'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TCM'], K2: ['skrining gejala', 'rontgen dada', 'TPT'], K3: ['skrining gejala', 'rontgen dada'], K4: ['skrining gejala'] },
      pembahasan: 'Ruang sempit tanpa ventilasi silang dengan kasus berkavitas. Holis bergejala dengan dua faktor risiko diperiksa TCM; Sanusi dengan DM berisiko progresi sehingga dievaluasi TPT.',
    },
  },
  {
    judul: 'Rumah Susun Sederhana Sewa', setting: 'rumah',
    narasi: 'Ibu Marni (33), ODHIV yang baru memulai ARV, terdiagnosis TB (TCM MTB terdeteksi) setelah batuk 3 minggu. Unit rusun 5×4 m dihuni 4 orang.',
    ruang: { panjang_m: 5, lebar_m: 4, tinggi_m: 2.7, jumlah_jendela: 2, jendela_terbuka: 1, ach: 2.5 },
    kasus_indeks: { nama: 'Ibu Marni', usia: 33, hasil_lab: 'TCM MTB terdeteksi', lama_batuk_minggu: 3, kavitas: false },
    kontak: [
      K('K1', 'Pak Herman', 36, 'suami, ODHIV', 12, ['HIV positif'], []),
      K('K2', 'Bayu', 8, 'anak', 12, [], ['batuk 2 minggu', 'nafsu makan turun']),
      K('K3', 'Citra', 3, 'anak', 14, ['balita'], []),
      K('K4', 'Bu Sumi', 62, 'tetangga, pengasuh siang', 6, ['lansia'], []),
      K('K5', 'Pak Satpam', 45, 'satpam rusun', 0.5, [], []),
    ],
    kunci: {
      prioritas_tinggi: ['K1', 'K2', 'K3'], prioritas_sedang: ['K4'], pemantauan: ['K5'],
      tindakan: { K1: ['skrining gejala', 'rontgen dada', 'TPT'], K2: ['skrining gejala', 'rontgen dada', 'TCM'], K3: ['skrining gejala', 'rontgen dada', 'TPT'], K4: ['skrining gejala', 'rontgen dada'], K5: ['skrining gejala'] },
      pembahasan: 'Suami ODHIV dan balita prioritas tinggi untuk TPT setelah TB aktif disingkirkan. Anak bergejala diperiksa (TCM/rontgen, pertimbangkan sistem skoring TB anak). Pengasuh lansia dengan paparan 6 jam/hari: prioritas sedang.',
    },
  },
];

// ---------------------------------------------------------------------
// Profil pejamu untuk Stasiun 2 (Interaksi B)
// ---------------------------------------------------------------------
export const PROFIL_PEJAMU = [
  { id: 'hiv', label: 'ODHIV, CD4 180 sel/µL, belum ARV', ikon: '🧬', jawaban: 'pecah', faktor: 'Imunosupresi (HIV) melemahkan sel T CD4 yang menjaga granuloma. Risiko progresi ILTB → TB aktif hingga ±20 kali lipat dibanding orang tanpa HIV.' },
  { id: 'balita', label: 'Balita 2 tahun, kontak serumah', ikon: '👶', jawaban: 'pecah', faktor: 'Sistem imun balita belum matang; risiko progresi cepat dan TB berat (meningitis, milier) tinggi. Karena itu balita kontak serumah prioritas TPT.' },
  { id: 'dm', label: 'Diabetes melitus tidak terkontrol (HbA1c 10%)', ikon: '🩸', jawaban: 'pecah', faktor: 'Hiperglikemia mengganggu fungsi makrofag dan sel T; risiko TB aktif ±3 kali lipat.' },
  { id: 'gizi', label: 'Malnutrisi berat (IMT 16)', ikon: '🍚', jawaban: 'pecah', faktor: 'Kurang gizi menurunkan imunitas seluler; termasuk penyumbang terbesar kasus TB yang dapat dicegah di tingkat populasi.' },
  { id: 'rokok', label: 'Perokok berat 20 batang/hari, 50 tahun', ikon: '🚬', jawaban: 'pecah', faktor: 'Asap rokok merusak klirens mukosilier dan fungsi makrofag alveolar; risiko TB ±2 kali lipat.' },
  { id: 'sehat', label: 'Dewasa sehat 25 tahun, gizi baik', ikon: '💪', jawaban: 'bertahan', faktor: 'Pada orang imunokompeten, granuloma umumnya terkendali. Risiko seumur hidup reaktivasi ILTB hanya ±5–10%, sebagian besar dalam 2 tahun pertama.' },
  { id: 'remaja', label: 'Remaja 17 tahun sehat, BCG saat bayi', ikon: '🎒', jawaban: 'bertahan', faktor: 'Remaja imunokompeten umumnya mengendalikan infeksi. BCG terutama melindungi anak dari TB berat, perlindungan pada dewasa terbatas.' },
  { id: 'steroid', label: 'Pasien artritis dengan obat anti-TNF', ikon: '💊', jawaban: 'pecah', faktor: 'TNF-α penting untuk mempertahankan struktur granuloma; obat anti-TNF meningkatkan risiko reaktivasi sehingga skrining ILTB wajib sebelum terapi.' },
];

// ---------------------------------------------------------------------
// Pre-test (3 soal) — paralel konseptual dengan post-test
// ---------------------------------------------------------------------
export const PRETEST = [
  { teks: 'Partikel yang paling berperan dalam penularan TB secara airborne adalah…', opsi: ['Droplet besar >100 µm yang jatuh dalam 1 m', 'Droplet nuclei 1–5 µm yang melayang lama', 'Debu rumah biasa', 'Cairan tubuh melalui sentuhan'], kunci: 1, pembahasan: 'Droplet nuclei 1–5 µm dapat melayang berjam-jam dan mencapai alveolus.' },
  { teks: 'Seseorang dengan infeksi laten TB (ILTB)…', opsi: ['Selalu menularkan ke orang lain', 'Tidak bergejala dan tidak menular', 'Pasti menjadi TB aktif dalam 1 tahun', 'Sudah kebal sehingga tidak perlu dipantau'], kunci: 1, pembahasan: 'ILTB tidak bergejala dan tidak menular, tetapi dapat reaktivasi menjadi TB aktif.' },
  { teks: 'Menambah ventilasi ruangan (ACH lebih tinggi) menurunkan risiko penularan karena…', opsi: ['Membunuh semua bakteri seketika', 'Mengencerkan dan membuang konsentrasi droplet nuclei di udara', 'Membuat droplet menjadi lebih besar', 'Menaikkan suhu ruangan'], kunci: 1, pembahasan: 'Q (ventilasi) berada di penyebut Wells-Riley: makin besar Q, makin kecil dosis quanta yang terhirup.' },
];

// ---------------------------------------------------------------------
// Bank 20 soal pilihan ganda (C2–C4)
// ---------------------------------------------------------------------
export const BANK_SOAL = [
  { teks: 'Mycobacterium tuberculosis disebut "basil tahan asam" karena…', opsi: ['Hidup di lambung', 'Dinding sel kaya asam mikolat yang menahan pewarna setelah dicuci asam-alkohol', 'Tumbuh cepat di media asam', 'Menghasilkan asam laktat'], kunci: 1, pembahasan: 'Lapisan lilin asam mikolat membuat basil mempertahankan warna karbol fuchsin pada pewarnaan Ziehl-Neelsen.', level_bloom: 'C2' },
  { teks: 'Masker bedah pada pasien TB batuk terutama berfungsi untuk…', opsi: ['Melindungi pasien dari infeksi lain', 'Kontrol sumber: menahan droplet saat batuk sehingga emisi berkurang', 'Menyaring 95% partikel bagi pemakai', 'Menggantikan pengobatan'], kunci: 1, pembahasan: 'Masker bedah efektif sebagai source control; respirator N95 untuk perlindungan pemakai (petugas).', level_bloom: 'C2' },
  { teks: 'Menurut Wells-Riley, jika durasi paparan dilipatgandakan sementara faktor lain tetap, maka…', opsi: ['Dosis quanta tetap', 'Dosis quanta dua kali lipat, P naik tetapi tidak tepat dua kali', 'P tepat dua kali lipat', 'P turun'], kunci: 1, pembahasan: 'Dosis = Iqpt/Q linear terhadap t, tetapi P = 1 − e^(−dosis) tidak linear (jenuh).', level_bloom: 'C4' },
  { teks: 'Ruang A: 30 m³, ACH 2. Ruang B: 60 m³, ACH 1. Dengan sumber dan durasi sama, risiko…', opsi: ['A lebih tinggi', 'B lebih tinggi', 'Sama, karena Q keduanya 60 m³/jam', 'Tidak bisa dibandingkan'], kunci: 2, pembahasan: 'Q = ACH × volume; keduanya 60 m³/jam sehingga P sama.', level_bloom: 'C4' },
  { teks: 'Faktor pejamu yang paling kuat meningkatkan risiko progresi ILTB menjadi TB aktif adalah…', opsi: ['Golongan darah O', 'Infeksi HIV dengan CD4 rendah', 'Tinggi badan', 'Riwayat vaksin BCG'], kunci: 1, pembahasan: 'HIV meningkatkan risiko progresi hingga ±20 kali lipat.', level_bloom: 'C2' },
  { teks: 'Dalam segitiga epidemiologi TB, "kepadatan hunian dan ventilasi buruk" termasuk faktor…', opsi: ['Agen', 'Pejamu', 'Lingkungan', 'Vektor'], kunci: 2, pembahasan: 'Kondisi fisik ruang adalah faktor lingkungan yang memengaruhi konsentrasi droplet nuclei.', level_bloom: 'C2' },
  { teks: 'Granuloma pada TB berperan sebagai…', opsi: ['Tempat basil berkembang biak bebas', 'Struktur imun yang "mengurung" basil sehingga infeksi terkendali', 'Tumor ganas', 'Alat transportasi basil ke otak'], kunci: 1, pembahasan: 'Granuloma membatasi basil; jika imunitas melemah, granuloma dapat mencair dan membentuk kavitas.', level_bloom: 'C2' },
  { teks: 'Mengapa pasien dengan kavitas paru lebih infeksius?', opsi: ['Kavitas berisi banyak basil dan berhubungan dengan bronkus sehingga basil mudah dikeluarkan saat batuk', 'Kavitas membuat pasien demam', 'Kavitas mengandung virus', 'Kavitas tidak berhubungan dengan saluran napas'], kunci: 0, pembahasan: 'Kavitas memiliki beban basil sangat tinggi dan terbuka ke bronkus.', level_bloom: 'C3' },
  { teks: 'Kontak berikut yang PALING diprioritaskan untuk TPT setelah TB aktif disingkirkan adalah…', opsi: ['Rekan kerja dewasa sehat, paparan 1 jam/minggu', 'Balita serumah dengan pasien TB paru terkonfirmasi bakteriologis', 'Tetangga beda RT', 'Penumpang bus sekali jalan'], kunci: 1, pembahasan: 'Balita serumah berisiko tinggi progresi cepat dan TB berat.', level_bloom: 'C3' },
  { teks: 'Tes cepat molekuler (TCM) memiliki keunggulan dibanding BTA mikroskopis karena…', opsi: ['Lebih murah di semua kondisi', 'Lebih sensitif dan sekaligus mendeteksi resistansi rifampisin', 'Tidak memerlukan sampel dahak', 'Dapat membedakan ILTB dan TB aktif dari darah'], kunci: 1, pembahasan: 'TCM (mis. Xpert MTB/RIF) mendeteksi DNA MTB dan mutasi gen rpoB.', level_bloom: 'C2' },
  { teks: 'Hasil TST/IGRA positif pada kontak tanpa gejala dengan rontgen normal menunjukkan…', opsi: ['TB aktif, harus OAT lengkap', 'Infeksi laten TB; kandidat TPT', 'Tidak pernah terinfeksi', 'TB resistan obat'], kunci: 1, pembahasan: 'TST/IGRA mendeteksi respons imun (infeksi), bukan penyakit aktif.', level_bloom: 'C3' },
  { teks: 'Penemuan kasus aktif (active case finding) berbeda dari pasif karena…', opsi: ['Menunggu pasien datang ke fasyankes', 'Petugas mendatangi kelompok berisiko untuk skrining, termasuk yang belum bergejala khas', 'Hanya memeriksa pasien rawat inap', 'Hanya dilakukan di laboratorium'], kunci: 1, pembahasan: 'ACF menjangkau kasus yang tidak mencari pengobatan; penting karena ±35% kasus tidak bergejala khas.', level_bloom: 'C2' },
  { teks: 'Dalam model S-L-I-R, meningkatkan laju deteksi kasus terutama berdampak dengan cara…', opsi: ['Memindahkan S langsung ke R', 'Memperpendek durasi infeksius (I) sehingga penularan berkurang', 'Menambah jumlah laten', 'Mengurangi kelahiran'], kunci: 1, pembahasan: 'Durasi infeksius D = 1/(laju keluar I); deteksi lebih cepat menurunkan R efektif.', level_bloom: 'C4' },
  { teks: 'Target eliminasi TBC 2030 Indonesia (Perpres 67/2021) untuk insidens adalah…', opsi: ['0 per 100.000', '65 per 100.000 penduduk', '371 per 100.000', '190 per 100.000'], kunci: 1, pembahasan: 'Target insidens 65/100.000 dan kematian 6/100.000 pada 2030.', level_bloom: 'C1' },
  { teks: 'SITB dalam program TB berfungsi terutama untuk…', opsi: ['Mendiagnosis TB secara otomatis', 'Pencatatan dan pelaporan kasus TB berbasis web serta pelacakan pengobatan', 'Mengganti tenaga kesehatan', 'Membuat vaksin'], kunci: 1, pembahasan: 'SITB = Sistem Informasi Tuberkulosis untuk pencatatan, pelaporan, dan monitoring program.', level_bloom: 'C2' },
  { teks: 'Hierarki pengendalian infeksi TB di fasyankes dari yang paling utama adalah…', opsi: ['APD → lingkungan → administratif', 'Administratif → lingkungan → APD', 'Lingkungan → APD → administratif', 'Hanya APD'], kunci: 1, pembahasan: 'Kontrol administratif (triase, pemisahan, pengobatan cepat) paling berdampak, lalu lingkungan (ventilasi, UVGI), lalu APD.', level_bloom: 'C2' },
  { teks: 'UVGI ruang atas mengurangi risiko penularan TB dengan cara…', opsi: ['Menambah oksigen', 'Menginaktivasi droplet nuclei di udara bagian atas ruangan (setara menambah ACH)', 'Menghangatkan ruangan', 'Membunuh basil di dalam paru'], kunci: 1, pembahasan: 'UVGI memberi "ACH ekuivalen" dengan menginaktivasi mikroorganisme di udara.', level_bloom: 'C2' },
  { teks: 'Pengobatan TB sensitif obat lini pertama umumnya berlangsung minimal…', opsi: ['1 minggu', '6 bulan', '1 bulan', '5 tahun'], kunci: 1, pembahasan: 'Regimen standar 2RHZE/4RH selama 6 bulan.', level_bloom: 'C1' },
  { teks: 'Seorang mahasiswa berkata, "TB hanya menular lewat alat makan." Respons epidemiologis yang tepat adalah…', opsi: ['Benar, karena TB adalah penyakit saluran cerna', 'Keliru; TB paru menular melalui udara (droplet nuclei), bukan alat makan', 'Benar jika alat makan tidak dicuci', 'Keliru; TB menular lewat nyamuk'], kunci: 1, pembahasan: 'Miskonsepsi umum. Berbagi alat makan bukan jalur penularan utama TB paru.', level_bloom: 'C4' },
  { teks: 'Kebocoran terbesar pada cascade of care TB Indonesia umumnya terjadi di tahap…', opsi: ['Sukses pengobatan → selesai', 'Estimasi kasus → ternotifikasi (kasus tidak ditemukan/tidak dilaporkan)', 'Notifikasi → mulai obat saja', 'Tidak ada kebocoran'], kunci: 1, pembahasan: 'Sekitar 20% estimasi kasus belum ditemukan/ternotifikasi ("missing cases").', level_bloom: 'C4' },
];

// ---------------------------------------------------------------------
// Set soal visual 3 ruangan (fallback generator 6.2)
// ---------------------------------------------------------------------
const R = (label, nama, panjang_m, lebar_m, tinggi_m, ach, orang, sumber, jam, masker_sumber = 'tidak', masker_penerima = 'tidak') =>
  ({ label, nama, panjang_m, lebar_m, tinggi_m, ach, orang, sumber, jam, masker_sumber, masker_penerima });

export const SOAL_VISUAL = [
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERTINGGI?', jenis: 'tertinggi', ruangan: [
    R('A', 'Kamar kos tertutup', 3, 3, 2.7, 0.5, 2, 1, 8), R('B', 'Kelas ber-AC', 10, 8, 3, 1, 40, 1, 4), R('C', 'Ruang tunggu berjendela', 8, 6, 3, 6, 25, 1, 2)],
    pembahasan: 'Volume kecil + ACH sangat rendah + durasi panjang membuat konsentrasi quanta di kamar kos jauh lebih tinggi meski orangnya sedikit.' },
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERENDAH?', jenis: 'terendah', ruangan: [
    R('A', 'Angkot jendela terbuka', 3.5, 1.6, 1.4, 20, 10, 1, 1), R('B', 'Asrama tertutup', 8, 5, 3, 1, 20, 1, 9), R('C', 'Klinik dengan N95', 5, 4, 3, 2, 4, 1, 3, 'bedah', 'N95')],
    pembahasan: 'Kombinasi masker bedah pada sumber dan N95 pada penerima menurunkan q dan p sekaligus; angkot berventilasi tinggi tetapi volumenya sangat kecil.' },
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERTINGGI?', jenis: 'tertinggi', ruangan: [
    R('A', 'Sel lapas', 6, 4, 3, 1, 14, 1, 20), R('B', 'Pabrik dengan exhaust', 20, 10, 4, 6, 60, 2, 8), R('C', 'Rumah petak', 6, 4, 2.8, 0.8, 6, 1, 12)],
    pembahasan: 'Sel lapas memiliki paparan 20 jam dengan ventilasi rendah. Pabrik punya 2 sumber tetapi volumenya besar dan exhaust menyala.' },
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERENDAH?', jenis: 'terendah', ruangan: [
    R('A', 'Ruang isolasi 12 ACH', 4, 4, 3, 12, 2, 1, 8), R('B', 'Ruang rapat tertutup', 6, 5, 3, 1, 10, 1, 2), R('C', 'Kamar kos + masker bedah sumber', 3, 3, 2.7, 3, 2, 1, 8, 'bedah')],
    pembahasan: 'Ruang isolasi ber-ACH 12 (standar airborne) memberi Q = 576 m³/jam, terbesar di antara ketiganya.' },
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERTINGGI?', jenis: 'tertinggi', ruangan: [
    R('A', 'Kamar besar tertutup', 6, 5, 3, 0.5, 4, 1, 8), R('B', 'Kamar kecil jendela terbuka', 3, 3, 2.7, 4, 2, 1, 8), R('C', 'Musala kecil', 5, 5, 3, 2, 30, 1, 1)],
    pembahasan: 'Kamar besar: Q = 45 m³/jam; kamar kecil terbuka: Q = 97 m³/jam. Volume besar belum tentu aman bila tertutup!' },
  { pertanyaan: 'Ruangan mana yang memberi risiko infeksi per orang TERENDAH?', jenis: 'terendah', ruangan: [
    R('A', 'Kelas jendela terbuka 3 jam', 9, 7, 3, 5, 35, 1, 3), R('B', 'Mobil travel AC 6 jam', 4, 1.8, 1.4, 3, 8, 1, 6), R('C', 'Kamar dengan exhaust', 4, 3, 2.7, 8, 3, 1, 10)],
    pembahasan: 'Kelas jendela terbuka memiliki Q ≈ 945 m³/jam. Mobil travel kecil dengan resirkulasi AC memberi risiko tinggi walau ACH 3.' },
];

// ---------------------------------------------------------------------
// Basis pengetahuan Ibu Fatati (mode offline, gaya Sokratik)
// ---------------------------------------------------------------------
export const AIRA_OFFLINE = [
  { kunci: ['droplet nuclei', 'airborne', 'droplet', 'udara'], jawab: 'Pertanyaan bagus! Coba bayangkan asap obat nyamuk: partikelnya kecil, melayang lama, dan menyebar ke seluruh ruangan. Droplet nuclei 1–5 µm mirip itu. Menurutmu, kenapa ukuran kecil justru lebih berbahaya untuk paru-paru bagian dalam? 🤔' },
  { kunci: ['masker', 'n95', 'respirator', 'bedah'], jawab: 'Pikirkan arah alirannya: masker bedah pada pasien itu seperti tutup panci, menahan uap dari sumbernya. N95 pada petugas itu seperti saringan rapat untuk udara yang dihirup. Kalau Anda petugas di poli TB, mana yang Anda pakai dan mana yang diberikan ke pasien?' },
  { kunci: ['wells', 'riley', 'rumus', 'quanta', 'ach', 'ventilasi'], jawab: 'Lihat rumusnya: P = 1 − exp(−Iqpt/Q). Q ada di penyebut. Jadi kalau jendela dibuka dan Q naik dua kali lipat, apa yang terjadi pada dosis quanta? Coba uji langsung di Stasiun 3 🌬️' },
  { kunci: ['laten', 'iltb', 'aktif', 'granuloma'], jawab: 'Analogi saya: granuloma itu seperti penjara untuk basil. Selama penjaganya (sel T, makrofag) kuat, basil terkurung, inilah ILTB: tidak bergejala, tidak menular. Nah, faktor apa saja yang bisa membuat "penjaga penjara" ini lengah?' },
  { kunci: ['kontak', 'investigasi', 'prioritas', 'tpt', 'balita'], jawab: 'Saat memilah kontak, saya selalu bertanya 3 hal: seberapa dekat dan lama paparannya, seberapa rentan orangnya, dan apakah ia sudah bergejala. Dari kontak yang Anda lihat, siapa yang memenuhi lebih dari satu kriteria itu?' },
  { kunci: ['slir', 'model', 'simulasi', 'kota', 'insidens', 'r efektif'], jawab: 'Model S-L-I-R ini model edukatif, bukan proyeksi resmi. Coba perhatikan: intervensi mana yang langsung memperpendek waktu seseorang berada di kotak merah (I)? Itu biasanya paling cepat menurunkan R efektif.' },
  { kunci: ['sitb', 'informatika', 'sistem informasi', 'cascade', 'data', 'surveilans'], jawab: 'Sebagai calon tenaga informatika kesehatan, bayangkan setiap tahap cascade adalah "pipa". Data yang tidak tercatat di SITB = pasien yang hilang dari radar. Di tahap mana menurut Anda pencatatan otomatis (misalnya integrasi hasil TCM) paling menolong?' },
  { kunci: ['obat', 'oat', 'pengobatan', 'ro', 'resistan'], jawab: 'Pengobatan TB sensitif obat minimal 6 bulan. Kalau berhenti di tengah jalan, apa kemungkinan yang terjadi pada basil yang tersisa? Kaitkan dengan munculnya TB resistan obat (TB RO).' },
  { kunci: ['bcg', 'vaksin'], jawab: 'BCG sangat berguna mencegah TB berat (meningitis, milier) pada anak, tetapi perlindungannya pada dewasa terbatas. Jadi, apakah BCG cukup untuk menghentikan penularan di populasi dewasa? Apa yang dibutuhkan selain itu?' },
];
export const AIRA_DEFAULT = 'Ibu Fatati di sini 👩🏽‍🏫. Dalam mode offline Ibu punya jawaban terbatas, tetapi mari berpikir bersama: konsep mana yang sedang membingungkan, rantai penularan, ventilasi, investigasi kontak, model kota, atau surveilans? Ceritakan apa yang sudah Anda pahami dulu, nanti kita lanjutkan selangkah demi selangkah.';
export const AIRA_MEDIS = 'Saya tidak bisa memberi diagnosis pribadi. Jika Anda atau orang terdekat batuk ≥2 minggu, demam, keringat malam, atau berat badan turun, segera periksa ke Puskesmas/fasilitas kesehatan terdekat. Pemeriksaan TB di Puskesmas gratis 🙏';

// ---------------------------------------------------------------------
// Penilai rubrik heuristik (fallback 6.3 tanpa AI)
// ---------------------------------------------------------------------
export function nilaiAlasanOffline(teks = '', konteks = {}) {
  const t = teks.toLowerCase();
  const indikator = [
    { k: ['balita', 'anak', 'usia'], label: 'usia/balita' },
    { k: ['hiv', 'odhiv', 'imun', 'diabetes', 'dm', 'gizi', 'malnutrisi', 'rokok', 'perokok', 'lansia'], label: 'faktor risiko pejamu' },
    { k: ['jam', 'durasi', 'lama', 'serumah', 'sekamar', 'dekat', 'paparan'], label: 'durasi/kedekatan paparan' },
    { k: ['gejala', 'batuk', 'demam', 'keringat', 'berat badan'], label: 'gejala' },
    { k: ['tcm', 'bta', 'kavitas', 'infeksius', 'bakteriologis'], label: 'infeksiusitas kasus indeks' },
    { k: ['ventilasi', 'jendela', 'ach', 'udara', 'ruang'], label: 'lingkungan/ventilasi' },
  ];
  const ditemukan = indikator.filter((i) => i.k.some((w) => t.includes(w))).map((i) => i.label);
  const adaLogika = /(karena|sehingga|maka|oleh karena|sebab|jadi|akibat)/.test(t);
  const miskonsepsi = [];
  if (/alat makan|piring|gelas|sendok/.test(t)) miskonsepsi.push('Menganggap TB paru menular lewat alat makan');
  if (/keturunan|genetik|turunan/.test(t)) miskonsepsi.push('Menganggap TB penyakit keturunan');
  if (/bcg.*(kebal|aman)|sudah (di)?vaksin/.test(t)) miskonsepsi.push('Menganggap BCG membuat kebal sepenuhnya');
  if (/laten.*menular|iltb.*menular/.test(t) && !/tidak menular/.test(t)) miskonsepsi.push('Menganggap ILTB menular');
  let skor = 0;
  if (t.trim().length < 15 || ditemukan.length === 0) skor = 0;
  else if (!adaLogika || ditemukan.length === 1) skor = 1;
  else if (ditemukan.length < 3) skor = 2;
  else skor = 3;
  if (miskonsepsi.length && skor > 1) skor -= 1;
  const kurang = ['usia/balita', 'faktor risiko pejamu', 'durasi/kedekatan paparan', 'gejala'].filter((x) => !ditemukan.includes(x));
  const umpan = skor === 3
    ? `Mantap! Alasan Anda menyebut ${ditemukan.slice(0, 3).join(', ')} dengan logika yang runtut. Itu cara berpikir epidemiolog lapangan 👏`
    : skor === 2
      ? `Logikanya sudah jalan. Coba lengkapi dengan ${kurang.slice(0, 2).join(' dan ') || 'infeksiusitas kasus indeks'} agar prioritas makin kuat.`
      : skor === 1
        ? `Anda sudah menyebut ${ditemukan.join(', ') || 'beberapa hal'}, tetapi belum menjelaskan "mengapa". Gunakan kata "karena…" untuk menghubungkan faktor dengan risiko.`
        : 'Alasan masih terlalu singkat atau belum relevan. Sebutkan faktor seperti usia, HIV/DM, lama paparan, dan gejala, lalu hubungkan dengan risiko.';
  return { skor, umpan_balik: umpan, miskonsepsi, saran_belajar: kurang.length ? `Pelajari kembali Materi 5 (investigasi kontak), fokus pada: ${kurang.join(', ')}.` : 'Lanjutkan ke Materi 6 tentang TPT dan pengendalian infeksi.', sumber: 'offline' };
}

export const REFLEKSI_OFFLINE = [
  'Refleksi yang bermakna! Ingat, data yang rapi di SITB adalah "jendela yang dibuka" bagi program TB: tanpa data, kasus tak terlihat sama seperti droplet nuclei. Semangat! 🌬️',
  'Terima kasih sudah berefleksi. Setiap baris data yang Anda catat dengan benar bisa berarti satu kontak balita yang tidak terlewat untuk TPT. 💙',
  'Komitmen yang bagus! Coba wujudkan dalam satu langkah kecil minggu ini, misalnya mempelajari indikator program TB di dashboard SITB. 📊',
];
