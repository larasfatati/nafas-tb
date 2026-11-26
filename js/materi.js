// =====================================================================
// NAFAS-TB · js/materi.js — Materi ringkas, Lab Kalkulator Wells-Riley,
// Bank 20 soal, Generator soal AI (PG + visual 3D), Glosarium, Pustaka.
// =====================================================================
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as UI from './ui.js';
import * as AI from './ai.js';
import * as EPI from './epi.js';
import * as W from './world.js';
import * as PG from './progress.js';
import { BANK_SOAL } from './scenario-bank.js';
import { DATA_TB } from './data-tb.js';

const $ = UI.$;
let topikAktif = 0;
UI.initShell({ halaman: 'materi', konteks: () => ({ halaman: 'Materi & Soal', topik: TOPIK[topikAktif]?.judul }) });

// ---------------------------------------------------------------------
// 7 topik (≤250 kata, SVG inline, "Tahukah Anda?")
// ---------------------------------------------------------------------
const svgAirborne = `<svg viewBox="0 0 520 170" role="img" aria-label="Droplet besar jatuh dekat sumber, droplet nuclei melayang jauh">
  <rect width="520" height="170" rx="12" fill="#0b1324"/><line x1="0" y1="150" x2="520" y2="150" stroke="#475569"/>
  <circle cx="50" cy="70" r="16" fill="#e0ac69"/><rect x="38" y="86" width="24" height="64" rx="10" fill="#dc2626"/>
  ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${80 + i * 22}" cy="${80 + i * 14}" r="${7 - i * 0.6}" fill="#2563eb"/>`).join('')}
  ${Array.from({ length: 18 }, (_, i) => `<circle cx="${110 + (i * 23) % 380}" cy="${30 + ((i * 37) % 90)}" r="3" fill="#f97316"/>`).join('')}
  <text x="70" y="145" fill="#93c5fd" font-size="12">droplet &gt;5 µm jatuh &lt;1–2 m</text>
  <text x="300" y="22" fill="#fdba74" font-size="12">droplet nuclei 1–5 µm melayang berjam-jam</text></svg>`;
const svgSegitiga = `<svg viewBox="0 0 520 200" role="img" aria-label="Segitiga epidemiologi: agen, pejamu, lingkungan">
  <rect width="520" height="200" rx="12" fill="#0b1324"/><polygon points="260,25 90,175 430,175" fill="none" stroke="#14b8a6" stroke-width="3"/>
  <circle cx="260" cy="25" r="8" fill="#a855f7"/><circle cx="90" cy="175" r="8" fill="#0ea5e9"/><circle cx="430" cy="175" r="8" fill="#16a34a"/>
  <text x="275" y="30" fill="#e9d5ff" font-size="13">AGEN: M. tuberculosis (BTA+, kavitas)</text>
  <text x="20" y="160" fill="#bae6fd" font-size="13">PEJAMU: imunitas, HIV, DM, gizi</text>
  <text x="330" y="196" fill="#bbf7d0" font-size="13">LINGKUNGAN: ventilasi, kepadatan</text>
  <text x="200" y="120" fill="#fdba74" font-size="13">→ droplet nuclei (udara)</text></svg>`;
const svgRiwayat = `<svg viewBox="0 0 520 170" role="img" aria-label="Riwayat alamiah: paparan, infeksi laten, TB aktif">
  <rect width="520" height="170" rx="12" fill="#0b1324"/>
  ${[['Paparan', 20, '#64748b'], ['Infeksi laten (ILTB)', 160, '#eab308'], ['TB aktif', 360, '#dc2626']].map(([t, x, c]) => `<rect x="${x}" y="60" width="140" height="50" rx="10" fill="${c}"/><text x="${x + 70}" y="90" fill="#0f172a" font-size="13" font-weight="700" text-anchor="middle">${t}</text>`).join('')}
  <path d="M160 85 L 300 85" stroke="#fff" stroke-width="0"/><text x="140" y="50" fill="#cbd5e1" font-size="11">±25–30% kontak erat terinfeksi</text>
  <text x="315" y="50" fill="#fca5a5" font-size="11">5–10% seumur hidup (↑ HIV, DM, gizi, rokok)</text>
  <text x="170" y="140" fill="#cbd5e1" font-size="11">TPT memutus jalur laten → aktif</text></svg>`;
const svgWR = `<svg viewBox="0 0 520 140" role="img" aria-label="Rumus Wells-Riley"><rect width="520" height="140" rx="12" fill="#0b1324"/>
  <text x="260" y="55" fill="#fff" font-size="26" text-anchor="middle" font-family="JetBrains Mono, monospace">P = 1 − e^(−I·q·p·t / Q)</text>
  <text x="260" y="95" fill="#5eead4" font-size="13" text-anchor="middle">I sumber · q quanta/jam · p laju napas · t durasi · Q = ACH × volume</text>
  <text x="260" y="120" fill="#fdba74" font-size="12" text-anchor="middle">↑Q (ventilasi) dan ↓t (durasi) menurunkan risiko</text></svg>`;
const svgAlur = `<svg viewBox="0 0 520 150" role="img" aria-label="Alur diagnosis TB"><rect width="520" height="150" rx="12" fill="#0b1324"/>
  ${[['Skrining gejala / rontgen', 10], ['TCM (Xpert)', 185], ['MTB+ → OAT; RR → TB RO', 330]].map(([t, x], i) => `<rect x="${x}" y="50" width="${i === 2 ? 180 : 160}" height="46" rx="10" fill="${['#0ea5e9', '#0d9488', '#dc2626'][i]}"/><text x="${x + (i === 2 ? 90 : 80)}" y="78" fill="#fff" font-size="12" text-anchor="middle" font-weight="700">${t}</text>`).join('')}
  <text x="260" y="125" fill="#cbd5e1" font-size="12" text-anchor="middle">Kontak tanpa TB aktif → evaluasi TPT</text></svg>`;
const svgPPI = `<svg viewBox="0 0 520 170" role="img" aria-label="Hierarki pengendalian infeksi"><rect width="520" height="170" rx="12" fill="#0b1324"/>
  <polygon points="260,15 400,155 120,155" fill="none" stroke="#475569"/>
  <rect x="200" y="30" width="120" height="34" fill="#0d9488"/><text x="260" y="52" fill="#fff" font-size="12" text-anchor="middle">Administratif</text>
  <rect x="165" y="72" width="190" height="34" fill="#0ea5e9"/><text x="260" y="94" fill="#fff" font-size="12" text-anchor="middle">Lingkungan (ventilasi, UVGI)</text>
  <rect x="130" y="114" width="260" height="34" fill="#f97316"/><text x="260" y="136" fill="#fff" font-size="12" text-anchor="middle">APD (respirator N95)</text></svg>`;
const svgCascade = `<svg viewBox="0 0 520 170" role="img" aria-label="Cascade of care TB"><rect width="520" height="170" rx="12" fill="#0b1324"/>
  ${DATA_TB.cascade.map((c, i) => `<rect x="${20 + i * 82}" y="${150 - c.nilai * 1.2}" width="64" height="${c.nilai * 1.2}" fill="${i ? '#0d9488' : '#64748b'}"/><text x="${52 + i * 82}" y="${143 - c.nilai * 1.2}" fill="#fff" font-size="11" text-anchor="middle">${c.nilai}</text>`).join('')}
  <text x="260" y="165" fill="#cbd5e1" font-size="10" text-anchor="middle">estimasi → terduga → diagnosis → notifikasi SITB → mulai OAT → sukses (ilustrasi)</text></svg>`;

const TOPIK = [
  { judul: 'M. tuberculosis & airborne vs droplet', ikon: '🦠', svg: svgAirborne,
    isi: `<p><i>Mycobacterium tuberculosis</i> adalah basil aerob berbentuk batang, tumbuh lambat (membelah ±18–24 jam), dan <b>tahan asam</b> karena dinding selnya kaya <b>asam mikolat</b>. Karena itu pemeriksaan mikroskopis memakai pewarnaan Ziehl-Neelsen (BTA), dan pengobatan membutuhkan waktu lama.</p>
      <p>Penularan <b>droplet</b> terjadi lewat percikan besar (&gt;5 µm) yang jatuh dalam jarak 1–2 meter, misalnya pada influenza. TB paru menular secara <b>airborne</b>: percikan kecil menguap menjadi <b>droplet nuclei</b> berukuran 1–5 µm yang melayang berjam-jam, menyebar ke seluruh ruangan, dan cukup kecil untuk mencapai alveolus.</p>
      <p>Implikasinya: menjaga jarak 1 m saja tidak cukup. Pasien batuk memakai <b>masker bedah</b> sebagai kontrol sumber, petugas memakai <b>respirator N95</b> yang rapat, dan ruangan butuh ventilasi baik.</p>`,
    tahu: 'Satu batuk dapat menghasilkan ±3.000 droplet, dan bicara selama 5 menit menghasilkan jumlah yang setara. Bernyanyi di ruang tertutup termasuk aktivitas berisiko tinggi.' },
  { judul: 'Rantai penularan & segitiga epidemiologi', ikon: '🔺', svg: svgSegitiga,
    isi: `<p>Rantai penularan TB: <b>sumber</b> (pasien TB paru aktif, terutama terkonfirmasi bakteriologis atau berkavitas) → <b>jalan keluar</b> (batuk, bicara, bersin) → <b>transmisi</b> (droplet nuclei di udara) → <b>jalan masuk</b> (inhalasi) → <b>pejamu rentan</b>.</p>
      <p>Segitiga epidemiologi menjelaskan interaksi tiga unsur. <b>Agen</b>: beban basil dan virulensi. <b>Pejamu</b>: status imun (HIV, diabetes, gizi, usia, rokok). <b>Lingkungan</b>: ventilasi, kepadatan hunian, lama paparan, dan sinar matahari.</p>
      <p>Memutus satu mata rantai sudah menurunkan penularan: mengobati sumber secepatnya (paling efektif), memperbaiki ventilasi, memakai masker, dan melindungi pejamu rentan dengan TPT.</p>`,
    tahu: 'Pasien TB yang mulai minum OAT efektif dengan cepat menjadi jauh kurang infeksius, dalam hitungan hari hingga minggu. Menemukan dan mengobati kasus adalah bentuk pencegahan terbaik.' },
  { judul: 'Riwayat alamiah: ILTB vs TB aktif', ikon: '⏳', svg: svgRiwayat,
    isi: `<p>Setelah terhirup, basil difagositosis makrofag alveolar. Pada sebagian orang basil bertahan, memicu imunitas seluler, dan terbentuk <b>granuloma</b>. Kondisi ini disebut <b>infeksi laten TB (ILTB)</b>: tidak bergejala, tidak menular, rontgen umumnya normal, tetapi uji TST/IGRA positif.</p>
      <p>Sekitar 5–10% orang dengan ILTB berkembang menjadi <b>TB aktif</b> seumur hidupnya, sebagian besar dalam 2 tahun pertama. Risiko progresi meningkat tajam pada <b>HIV</b> (hingga ±20×), <b>balita</b>, <b>diabetes</b> (±3×), <b>malnutrisi</b>, <b>merokok</b> (±2×), dan pengguna obat imunosupresan (anti-TNF, steroid).</p>
      <p>Pada TB aktif, granuloma dapat mencair membentuk <b>kavitas</b> yang terhubung ke bronkus, sehingga basil keluar saat batuk. Gejala khas: batuk ≥2 minggu, demam, keringat malam, berat badan turun.</p>`,
    tahu: 'Diperkirakan sekitar seperempat penduduk dunia pernah terinfeksi M. tuberculosis. Reservoir laten inilah yang membuat eliminasi TB butuh waktu panjang.' },
  { judul: 'Ventilasi, kepadatan & Wells-Riley', ikon: '🪟', svg: svgWR,
    isi: `<p>Model <b>Wells-Riley</b> memperkirakan peluang infeksi airborne di satu ruangan: <span class="mono">P = 1 − exp(−I·q·p·t/Q)</span>. I = jumlah sumber infeksius, q = laju emisi "quanta" infeksius per jam, p = laju napas (±0,48 m³/jam), t = durasi paparan (jam), dan Q = laju ventilasi (m³/jam) = ACH × volume ruang.</p>
      <p>Pelajaran kuncinya: risiko naik bila sumber lebih banyak/infeksius dan paparan lebih lama, dan turun bila <b>ventilasi</b> lebih besar. Volume besar tanpa pergantian udara tetap berisiko. Masker menurunkan q (pada sumber) atau p efektif (pada penerima).</p>
      <p>Ruang isolasi airborne direkomendasikan <b>≥12 ACH</b>. Kepadatan hunian meningkatkan jumlah orang terpapar dan sering diiringi ventilasi buruk. Model ini menyederhanakan kenyataan (udara dianggap tercampur sempurna), sehingga nilai q dalam aplikasi adalah <b>asumsi pedagogis</b>.</p>`,
    tahu: 'Persamaan ini berasal dari studi wabah campak di sebuah sekolah di New York (Riley dkk., 1978) dan kini dipakai luas untuk TB dan COVID-19.' },
  { judul: 'Penemuan kasus & investigasi kontak', ikon: '🔎', svg: svgAlur,
    isi: `<p><b>Penemuan pasif</b> menunggu pasien datang ke fasyankes. <b>Penemuan aktif</b> (ACF) mendatangi kelompok berisiko: kontak serumah, ODHIV, warga lapas, pesantren, permukiman padat. Karena sekitar 35% pasien TB tidak bergejala khas, skrining dengan <b>rontgen dada</b> sangat membantu.</p>
      <p><b>Investigasi kontak</b> menelusuri orang di sekitar kasus indeks. Prioritas tinggi diberikan pada: kontak <b>bergejala</b>, <b>balita</b>, <b>ODHIV</b>, dan kontak <b>serumah</b> atau dengan paparan lama terhadap kasus terkonfirmasi bakteriologis/berkavitas.</p>
      <p>Alur diagnosis: skrining gejala/rontgen → <b>Tes Cepat Molekuler (TCM)</b> yang sekaligus mendeteksi resistansi rifampisin. Kontak tanpa TB aktif dievaluasi untuk <b>TPT</b>; uji TST/IGRA membantu memastikan infeksi laten.</p>`,
    tahu: 'Di Indonesia, target minimal adalah menyisir sedikitnya 20 kontak per kasus indeks, mencakup kontak serumah dan kontak erat di sekitarnya.' },
  { judul: 'Pengobatan, TPT, BCG & PPI', ikon: '💊', svg: svgPPI,
    isi: `<p><b>OAT</b> untuk TB sensitif obat diberikan minimal 6 bulan (fase intensif 2 bulan RHZE + lanjutan 4 bulan RH). Kepatuhan dijaga dengan <b>PMO</b>/pendampingan dan pengingat digital. <b>TB resistan obat (TB RO)</b> memerlukan regimen khusus dan dapat muncul akibat pengobatan tidak tuntas.</p>
      <p><b>Terapi Pencegahan TBC (TPT)</b> diberikan pada ILTB, terutama kontak serumah dan ODHIV, setelah TB aktif disingkirkan. Contoh regimen: 3HP (isoniazid + rifapentin mingguan 3 bulan), 3HR, atau 6H. <b>BCG</b> melindungi anak dari TB berat tetapi perlindungannya pada dewasa terbatas.</p>
      <p><b>Pencegahan & pengendalian infeksi (PPI)</b> mengikuti hierarki: administratif (triase batuk, pemisahan, diagnosis & pengobatan cepat) → lingkungan (ventilasi, UVGI) → APD (respirator N95).</p>`,
    tahu: 'Regimen TPT jangka pendek seperti 3HP hanya 12 dosis mingguan, sehingga tingkat penyelesaiannya jauh lebih baik daripada isoniazid 6 bulan.' },
  { judul: 'Surveilans, SITB & target 2030', ikon: '📊', svg: svgCascade,
    isi: `<p><b>Surveilans TB</b> mengumpulkan, mengolah, dan menganalisis data kasus untuk tindakan. Di Indonesia, pencatatan dan pelaporan dilakukan melalui <b>SITB (Sistem Informasi Tuberkulosis)</b> berbasis web, mencakup terduga, pemeriksaan laboratorium, notifikasi, pengobatan, investigasi kontak, dan TPT.</p>
      <p>Indikator program meliputi: cakupan penemuan/notifikasi (treatment coverage), angka keberhasilan pengobatan, cakupan TPT, cakupan investigasi kontak, dan proporsi TB RO yang memulai pengobatan. <b>Cascade of care</b> menunjukkan kebocoran pasien dari estimasi kasus hingga sembuh.</p>
      <p>Perpres 67/2021 menargetkan <b>eliminasi TBC 2030</b>: insidens 65 per 100.000 dan kematian 6 per 100.000 penduduk. Tenaga informatika kesehatan berperan memastikan kualitas data, interoperabilitas (TCM–SITB–SATUSEHAT), dashboard, dan sistem pelacakan mangkir.</p>`,
    tahu: `Indonesia saat ini menempati peringkat ke-2 beban TB dunia (${DATA_TB.indonesia[0].sumber}). Setiap kasus yang tidak tercatat adalah "missing case" yang tetap menularkan.` },
];

const GLOSARIUM = [
  ['ACH', 'Air Changes per Hour: berapa kali volume udara ruangan diganti per jam.'], ['BTA', 'Basil Tahan Asam; pemeriksaan mikroskopis dahak.'],
  ['Droplet nuclei', 'Sisa droplet yang mengering, berukuran 1–5 µm, dan melayang lama di udara.'], ['eACH', 'ACH ekuivalen, termasuk efek UVGI/filtrasi.'],
  ['Granuloma', 'Kumpulan sel imun yang mengurung basil; inti nekrosis kaseosa.'], ['IGRA', 'Interferon-Gamma Release Assay: tes darah untuk infeksi TB.'],
  ['ILTB', 'Infeksi Laten TB: terinfeksi tanpa sakit, tidak menular.'], ['Insidens', 'Jumlah kasus baru per populasi per periode (mis. per 100.000/tahun).'],
  ['Kavitas', 'Rongga di paru akibat granuloma mencair; sangat infeksius.'], ['Kasus indeks', 'Kasus TB pertama yang memicu investigasi kontak.'],
  ['OAT', 'Obat Anti Tuberkulosis.'], ['PMO', 'Pengawas Menelan Obat / pendamping minum obat.'],
  ['Quanta', 'Satuan dosis infeksius hipotetis dalam model Wells-Riley.'], ['R efektif', 'Rata-rata kasus sekunder per kasus pada kondisi saat ini.'],
  ['SITB', 'Sistem Informasi Tuberkulosis, aplikasi pencatatan dan pelaporan TB nasional.'], ['TCM', 'Tes Cepat Molekuler (mis. Xpert MTB/RIF).'],
  ['TPT', 'Terapi Pencegahan TBC untuk ILTB.'], ['TST', 'Tuberculin Skin Test (uji Mantoux).'], ['UVGI', 'Ultraviolet Germicidal Irradiation.'],
];

// ---------------------------------------------------------------------
function renderTopik() {
  $('#topik-grid').innerHTML = TOPIK.map((t, i) => `<button class="${i === topikAktif ? 'aktif' : ''}" data-i="${i}">${t.ikon} <b>${i + 1}.</b> ${t.judul}</button>`).join('');
  UI.$$('#topik-grid button').forEach((b) => { b.onclick = () => { topikAktif = +b.dataset.i; renderTopik(); PG.catat('materi_topik', { topik: topikAktif + 1 }); }; });
  const t = TOPIK[topikAktif];
  const kata = t.isi.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  $('#artikel').innerHTML = `<h2>${t.ikon} ${topikAktif + 1}. ${t.judul}</h2><div class="kecil">±${kata} kata · ${Math.max(1, Math.round(kata / 200))} menit baca</div>${t.svg}${t.isi}<div class="tahukah">💡 <b>Tahukah Anda?</b> ${t.tahu}</div>
    <div class="baris"><button class="btn btn-ghost btn-kecil" id="t-prev" ${topikAktif === 0 ? 'disabled' : ''}>⬅️ Sebelumnya</button><button class="btn btn-ghost btn-kecil" id="t-next" ${topikAktif === TOPIK.length - 1 ? 'disabled' : ''}>Berikutnya ➡️</button><button class="btn btn-ghost btn-kecil" id="t-aira">🤖 Diskusikan dengan Ibu Fatati</button></div>`;
  $('#t-prev').onclick = () => { topikAktif--; renderTopik(); };
  $('#t-next').onclick = () => { topikAktif++; renderTopik(); };
  $('#t-aira').onclick = () => UI.bukaChat(`Kita sedang membahas "${t.judul}". Menurut Anda, poin terpenting dari topik ini apa? Ceritakan dengan bahasa Anda sendiri dulu 🙂`);
}

// ---------------------------------------------------------------------
// Lab Kalkulator Wells-Riley
// ---------------------------------------------------------------------
function renderKalkulator() {
  const f = $('#kalk');
  f.innerHTML = `
    <div class="grid3">
      <label>Panjang (m)<input type="number" name="l" value="3" min="1" max="30" step="0.1"></label>
      <label>Lebar (m)<input type="number" name="w" value="3" min="1" max="30" step="0.1"></label>
      <label>Tinggi (m)<input type="number" name="h" value="3" min="1" max="10" step="0.1"></label>
      <label>ACH<input type="number" name="ach" value="1" min="0.1" max="30" step="0.1"></label>
      <label>Sumber (I)<input type="number" name="I" value="1" min="1" max="20"></label>
      <label>Durasi t (jam)<input type="number" name="t" value="8" min="0.1" max="24" step="0.1"></label>
      <label>q quanta/jam <span class="tag tag-oranye">asumsi</span><input type="number" name="q" value="10" min="1" max="200"></label>
      <label>p m³/jam<input type="number" name="p" value="0.48" min="0.1" max="3" step="0.01"></label>
      <label>Orang rentan<input type="number" name="n" value="3" min="1" max="200"></label>
      <label>Masker sumber<select name="ms"><option value="tidak">tidak</option><option value="bedah">bedah (0,5)</option><option value="N95">N95 (0,9)</option></select></label>
      <label>Masker penerima<select name="mp"><option value="tidak">tidak</option><option value="bedah">bedah (0,5)</option><option value="N95">N95 (0,9)</option></select></label>
    </div>
    <div id="kalk-hasil"></div>`;
  const hitung = () => {
    const v = Object.fromEntries(new FormData(f));
    const n = (k) => Number(v[k]);
    const vol = n('l') * n('w') * n('h'); const Q = vol * n('ach');
    const r = EPI.wellsRiley({ I: n('I'), q: n('q'), p: n('p'), t: n('t'), Q, maskerSumber: v.ms, maskerPenerima: v.mp });
    $('#kalk-hasil').innerHTML = `<div class="grid3" style="margin-top:8px">
      <div class="stat"><b>${EPI.pct(r.P, 2)}</b><span>P infeksi per orang</span></div>
      <div class="stat"><b>${(r.P * n('n')).toFixed(2).replace('.', ',')}</b><span>perkiraan kasus baru</span></div>
      <div class="stat"><b>${EPI.num(Q, 1)}</b><span>Q (m³/jam)</span></div></div>
      <div class="rumus">V = ${EPI.num(vol, 2)} m³ · Q = ${EPI.num(n('ach'), 1)} × ${EPI.num(vol, 2)} = ${EPI.num(Q, 1)} m³/jam<br>dosis = ${n('I')} × ${EPI.num(r.qe, 2)} × ${EPI.num(r.pe, 3)} × ${EPI.num(n('t'), 1)} / ${EPI.num(Q, 1)} = ${EPI.num(r.dosis, 3)}<br>P = 1 − e^(−${EPI.num(r.dosis, 3)}) = <b>${EPI.num(r.P, 4)}</b></div>
      <p class="kecil">Uji acuan: 27 m³, ACH 1, I=1, q=10, p=0,48, t=8 → P ≈ 0,76. Angka q & efisiensi masker adalah asumsi pedagogis.</p>`;
  };
  f.oninput = hitung; hitung();
}

// ---------------------------------------------------------------------
// Latihan soal: bank offline & AI
// ---------------------------------------------------------------------
function mulaiLatihan(soal, judul) {
  const box = $('#latihan-box');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  UI.renderKuis(box, soal, {
    judul,
    onSelesai: ({ skor, maks }) => {
      PG.catat('latihan', { judul, skor, maks });
      box.innerHTML = `<div class="sukses"><h3>Skor latihan: ${skor}/${maks}</h3>${skor === maks ? 'Sempurna! 🎉' : 'Baca kembali pembahasan, lalu coba lagi. Latihan berulang memperkuat ingatan 💪'}</div>`;
    },
  });
}

// ---------------------------------------------------------------------
// Soal visual 3 ruangan (3D) — generator 6.2
// ---------------------------------------------------------------------
let v3 = null;
function siapkan3D() {
  const wrap = $('#visual-3d');
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  wrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1324);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x334155, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1); dl.position.set(3, 5, 4); scene.add(dl);
  const cam = new THREE.PerspectiveCamera(45, 2, 0.1, 50); cam.position.set(0, 3.4, 6.2);
  const orbit = new OrbitControls(cam, renderer.domElement); orbit.target.set(0, 0.6, 0); orbit.enableDamping = true; orbit.update();
  const grup = new THREE.Group(); scene.add(grup);
  const ukur = () => {
    const w = wrap.clientWidth, h = wrap.clientHeight; renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix();
    const d = Math.max(3.4, 4.0 / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect));
    cam.position.set(0, d * 0.45, d); orbit.update();
  };
  ukur(); addEventListener('resize', ukur);
  const ray = new THREE.Raycaster(); let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    for (const h of ray.intersectObjects(W.interaktif, true)) { const o = W.cariHandler(h.object); if (o) { o.userData.onSelect(o); break; } }
  });
  const clock = new THREE.Clock();
  v3 = { renderer, scene, cam, grup, mini: [] };
  renderer.setAnimationLoop(() => { const dt = Math.min(clock.getDelta(), 0.05); v3.mini.forEach((m) => m.update(dt)); orbit.update(); renderer.render(scene, cam); });
}
let soalV = null, terjawabV = false;
async function soalVisualBaru() {
  if (!v3) siapkan3D();
  $('#visual-teks').innerHTML = UI.spinner();
  soalV = await AI.buatSoalVisual(); terjawabV = false;
  v3.mini.forEach((m) => { W.hapusInteraktif(m.group); v3.grup.remove(m.group); });
  v3.mini = soalV.ruangan.map((r, i) => {
    const m = W.buatRuangMini(r, { skalaMaks: 1.0, partikel: 140 });
    m.group.position.set((i - 1) * 2.3, 0, 0); v3.grup.add(m.group);
    W.jadikanInteraktif(m.group, () => jawabV(i), r.label);
    return m;
  });
  tulisV();
}
function tulisV(hasil = '') {
  $('#visual-teks').innerHTML = `<div class="kecil">${soalV.sumber === 'ai' ? '🤖 Dibangkitkan AI' : '📦 Bank offline'} · kunci dihitung ulang Wells-Riley</div><p class="soal-teks">${UI.esc(soalV.pertanyaan)}</p>
    <div class="tabel-wrap"><table><tr><th></th><th>Nama</th><th>Ukuran</th><th>ACH</th><th>Orang/sumber</th><th>Jam</th><th>Masker S/P</th>${hasil ? '<th>P</th>' : ''}</tr>
    ${soalV.ruangan.map((r, i) => `<tr><td><b>${r.label}</b></td><td>${UI.esc(r.nama)}</td><td class="mono">${r.panjang_m}×${r.lebar_m}×${r.tinggi_m}</td><td class="mono">${r.ach}</td><td class="mono">${r.orang}/${r.sumber}</td><td class="mono">${r.jam}</td><td>${r.masker_sumber}/${r.masker_penerima}</td>${hasil ? `<td class="mono"><b>${EPI.pct(soalV.hasil[i].P)}</b></td>` : ''}</tr>`).join('')}</table></div>
    ${hasil || `<div class="ruang-pilih">${soalV.ruangan.map((r, i) => `<button class="btn-opsi" data-v="${i}">${r.label}</button>`).join('')}</div><p class="kecil">Klik ruangan di 3D atau tombol. Seret untuk memutar tampilan.</p>`}`;
  UI.$$('[data-v]').forEach((b) => { b.onclick = () => jawabV(+b.dataset.v); });
}
function jawabV(i) {
  if (terjawabV || !soalV) return;
  terjawabV = true;
  const benar = soalV.ruangan[i].label === soalV.kunci;
  if (benar) UI.sfx.ding(); else UI.sfx.salah();
  PG.catat('materi_soal_visual', { benar, sumber: soalV.sumber });
  tulisV(`<div class="${benar ? 'sukses' : 'peringatan'}">${benar ? '✅ Tepat!' : `❌ Jawaban: ruang ${soalV.kunci}.`} ${UI.esc(soalV.pembahasan || '')}</div>`);
}

// ---------------------------------------------------------------------
function init() {
  $('#cpmk-tahun').textContent = `Data diperbarui ${DATA_TB.diperbarui}`;
  renderTopik();
  renderKalkulator();
  $('#btn-bank').onclick = () => mulaiLatihan([...BANK_SOAL].sort(() => Math.random() - 0.5).slice(0, +$('#jumlah-bank').value), '📦 Latihan Bank Soal');
  $('#btn-bank-semua').onclick = () => mulaiLatihan(BANK_SOAL, '📚 Seluruh Bank Soal (20)');
  $('#btn-ai').onclick = async () => { $('#latihan-box').innerHTML = UI.spinner(); const s = await AI.buatSoalPG(5); mulaiLatihan(s, s[0]?.sumber === 'ai' ? '🤖 5 soal dari GenAI' : '📦 5 soal (mode offline)'); };
  $('#btn-visual').onclick = soalVisualBaru;
  $('#glosarium').innerHTML = GLOSARIUM.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  $('#pustaka').innerHTML = DATA_TB.daftarPustaka.map((p) => `<li>${UI.esc(p)}</li>`).join('');
  UI.$$('.tab-bar[data-tabs] button').forEach((b) => {
    b.onclick = () => {
      UI.$$('.tab-bar[data-tabs] button').forEach((x) => x.classList.toggle('aktif', x === b));
      UI.$$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== b.dataset.tab; });
      if (b.dataset.tab === 'visual' && !soalV) soalVisualBaru();
    };
  });
  const h = location.hash.replace('#', '');
  if (h) UI.$(`.tab-bar[data-tabs] button[data-tab="${h}"]`)?.click();
}
init();
