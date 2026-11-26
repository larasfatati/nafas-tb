// =====================================================================
// NAFAS-TB · js/data-tb.js
// DATA_TB — angka surveilans untuk Stasiun 6 & materi.
// DOSEN: perbarui angka di sini. Setiap entri WAJIB punya sumber & tahun.
// Angka antarsumber bisa berbeda; catatan ditampilkan di aplikasi.
// =====================================================================
export const DATA_TB = {
  diperbarui: '2026-11',
  indonesia: [
    { id: 'peringkat', label: 'Peringkat beban TB dunia', nilai: 'Ke-2 (setelah India)', detail: '±10% kasus TB global', sumber: 'WHO Global TB Report 2025', tahunData: 2024 },
    { id: 'kasus', label: 'Estimasi kasus TB per tahun', nilai: '±1,08–1,1 juta', angka: 1090000, sumber: 'WHO Global TB Report 2025', tahunData: 2024, catatan: 'Rentang berbeda antarsumber/metode estimasi.' },
    { id: 'insidens', label: 'Insidens TB', nilai: '±371 per 100.000', angka: 371, sumber: 'WHO Global TB Report 2025', tahunData: 2024 },
    { id: 'kematian', label: 'Estimasi kematian TB', nilai: '±118–126 ribu', angka: 122000, sumber: 'WHO Global TB Report 2025; Kemenkes RI', tahunData: 2024, catatan: 'Angka berbeda antarsumber (WHO vs laporan nasional).' },
    { id: 'asimtomatik', label: 'Pasien TB tanpa gejala khas (survei prevalensi)', nilai: '±35%', angka: 35, sumber: 'Survei Prevalensi TB Nasional, Kemenkes RI', tahunData: 2013, catatan: 'Menunjukkan pentingnya skrining aktif dengan rontgen dada.' },
    { id: 'notifikasi', label: 'Cakupan penemuan & notifikasi', nilai: '±80% dari estimasi', angka: 80, sumber: 'Kemenkes RI – SITB', tahunData: 2025 },
    { id: 'tpt', label: 'Cakupan TPT kontak serumah', nilai: '±8% (target 72%)', angka: 8, target: 72, sumber: 'Kemenkes RI – SITB (per Agustus 2025)', tahunData: 2025 },
    { id: 'target', label: 'Target eliminasi 2030', nilai: '65 per 100.000', angka: 65, sumber: 'Perpres No. 67 Tahun 2021', tahunData: 2030 },
  ],
  global: [
    { id: 'gsakit', label: 'Orang jatuh sakit TB (global)', nilai: '±10,6 juta', angka: 10600000, sumber: 'WHO Global TB Report 2026', tahunData: 2025, catatan: 'Dosen: verifikasi terhadap rilis WHO terbaru.' },
    { id: 'gmati', label: 'Kematian TB (global)', nilai: '±1,1 juta', angka: 1100000, sumber: 'WHO Global TB Report 2026', tahunData: 2025, catatan: 'Dosen: verifikasi terhadap rilis WHO terbaru.' },
  ],
  // Tren insidens ilustratif per 100.000 (untuk grafik layar besar)
  trenInsidens: {
    tahun: [2015, 2017, 2019, 2021, 2022, 2023, 2024],
    nilai: [395, 391, 387, 385, 385, 387, 371],
    sumber: 'Estimasi WHO (dibulatkan, ilustratif)',
  },
  // Cascade of care — ILUSTRASI pedagogis berbasis angka program (per 100 estimasi kasus)
  cascade: [
    { id: 'estimasi', label: 'Estimasi kasus', nilai: 100, si: 'Model estimasi beban (WHO/Kemenkes) memakai data notifikasi, survei prevalensi, dan data vital. Kualitas data SITB menentukan akurasi estimasi.' },
    { id: 'terduga', label: 'Terduga diperiksa', nilai: 88, si: 'Pencatatan terduga TB di SITB (form TBC.06) dan skrining aktif dengan rontgen + CAD (computer-aided detection) memperlebar jaring penemuan.' },
    { id: 'diagnosis', label: 'Terdiagnosis', nilai: 83, si: 'Hasil TCM terhubung ke SITB (interoperabilitas alat lab) mengurangi hilangnya hasil pemeriksaan yang tidak ditindaklanjuti.' },
    { id: 'notifikasi', label: 'Ternotifikasi di SITB', nilai: 80, si: 'Wajib lapor (mandatory notification) termasuk fasyankes swasta/DPM; integrasi SITB–SATUSEHAT mencegah underreporting.' },
    { id: 'mulai', label: 'Mulai pengobatan', nilai: 76, si: 'Pelacakan pasien "initial loss to follow-up": SITB menandai pasien terdiagnosis yang belum memulai OAT.' },
    { id: 'sukses', label: 'Sembuh / pengobatan lengkap', nilai: 66, si: 'Pengingat minum obat (SMS/aplikasi), pencatatan PMO, dan pelacakan mangkir otomatis meningkatkan keberhasilan pengobatan.' },
  ],
  daftarPustaka: [
    'World Health Organization. Global Tuberculosis Report 2025. Geneva: WHO; 2025.',
    'World Health Organization. Global Tuberculosis Report 2026. Geneva: WHO; 2026.',
    'Kementerian Kesehatan RI. Pedoman Nasional Pelayanan Kedokteran Tata Laksana Tuberkulosis (KMK HK.01.07/MENKES/755/2019).',
    'Peraturan Presiden RI Nomor 67 Tahun 2021 tentang Penanggulangan Tuberkulosis.',
    'Kementerian Kesehatan RI. Petunjuk Teknis Penanganan Infeksi Laten Tuberkulosis (ILTB). Jakarta: Kemenkes; 2020.',
    'Riley EC, Murphy G, Riley RL. Airborne spread of measles in a suburban elementary school. Am J Epidemiol. 1978;107(5):421–432.',
    'WHO. Consolidated guidelines on tuberculosis. Module 1: Prevention – Infection prevention and control. Geneva: WHO; 2022.',
  ],
};
