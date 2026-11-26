// =====================================================================
// Stasiun 5 — Simulator Epidemi Kota & Intervensi (Interaksi D)
// Miniatur kota 3D (InstancedMesh) berwarna sesuai kompartemen
// S (hijau) · L (kuning) · I (merah) · R/T (biru). Anggaran 100 poin.
// =====================================================================
const INTERVENSI = [
  { id: 'acf', label: '🔎 Penemuan kasus aktif (ACF)', ket: 'mempercepat deteksi → memperpendek masa infeksius' },
  { id: 'tpt', label: '💊 Cakupan TPT', ket: 'laten → terlindungi, mencegah reaktivasi' },
  { id: 'ventilasi', label: '🪟 Ventilasi & perumahan', ket: 'menurunkan laju kontak efektif β' },
  { id: 'pmo', label: '🤝 Pendampingan minum obat (PMO)', ket: 'menaikkan keberhasilan pengobatan, mengurangi kambuh' },
  { id: 'gizi', label: '🍚 Gizi', ket: 'menurunkan progresi ke TB aktif' },
];
const TARGET_2030 = 65;

export function buat(ctx) {
  const { THREE, W, UI, PG, EPI } = ctx;
  const el = ctx.el;
  const NR = 100;
  let rumah, atap, urutan = [], dasar, eq, pembagi, berjalan = false, hasil = null, chart = null, prediksi = '', perbandingan = null, tahunTampil = 0, papanTahun;
  const alokasi = { acf: 0, tpt: 0, ventilasi: 0, pmo: 0, gizi: 0 };

  function build(g) {
    const beta = EPI.kalibrasiBeta(371);
    dasar = { ...EPI.SLIR_DASAR, beta };
    eq = EPI.keseimbangan(dasar).st;
    pembagi = EPI.indeksPenularan(dasar, eq);
    const kota = new THREE.Group(); kota.scale.setScalar(0.72); kota.position.z = -0.8; g.add(kota);
    const alas = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.25, 8.6), W.mat(0x57534e)); alas.position.y = 0.32; kota.add(alas);
    const geoR = new THREE.BoxGeometry(0.5, 0.45, 0.5), geoA = new THREE.ConeGeometry(0.42, 0.32, 4);
    rumah = new THREE.InstancedMesh(geoR, new THREE.MeshStandardMaterial({ flatShading: true }), NR);
    atap = new THREE.InstancedMesh(geoA, W.mat(W.WARNA.genteng), NR);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 4);
    for (let i = 0; i < NR; i++) {
      const x = (i % 10) * 0.8 - 3.6 + ((Math.floor(i / 10) % 2) * 0.1), z = Math.floor(i / 10) * 0.8 - 3.6;
      m.compose(new THREE.Vector3(x, 0.67, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.8 + ((i * 7) % 5) * 0.12, 1)); rumah.setMatrixAt(i, m);
      m.compose(new THREE.Vector3(x, 1.08 + ((i * 7) % 5) * 0.05, z), q, new THREE.Vector3(1, 1, 1)); atap.setMatrixAt(i, m);
      rumah.setColorAt(i, new THREE.Color(0x16a34a));
    }
    kota.add(rumah, atap);
    // urutan acak tetap agar warna "menyebar" natural
    urutan = [...Array(NR).keys()].sort(() => Math.random() - 0.5);
    papanTahun = W.buatPapan({ lebar: 2.6, tinggi: 1.0, px: 512 });
    papanTahun.mesh.position.set(3.4, 2.6, 2.8); papanTahun.mesh.rotation.y = -0.5; g.add(papanTahun.mesh);
    const tombol = W.tombol3D('▶️ Jalankan 10 tahun', () => jalankan(), { lebar: 1.8, warna: '#f97316' });
    tombol.position.set(3.4, 1.7, 2.8); tombol.rotation.y = -0.5; g.add(tombol);
    warnai(eq);
    papanTahun.tulis('Tahun 0 · tanpa intervensi', `Insidens ±${Math.round(371)} per 100.000/tahun. Target 2030: ${TARGET_2030}.`);
    ctx.tulisPapan('Stasiun 5 · Kota Simulasi', 'Alokasikan 100 poin anggaran ke 5 intervensi, lalu jalankan 10 tahun. Warna rumah: 🟩 rentan 🟨 laten 🟥 TB aktif 🟦 diobati/terlindungi. Model edukatif S-L-I-R.');
  }

  function warnai(st) {
    const N = st.S + st.L + st.I + st.R + (st.T || 0);
    const nI = Math.max(st.I > 0 ? 1 : 0, Math.round((st.I / N) * 100 * 25));
    const nL = Math.round((st.L / N) * 100), nR = Math.round(((st.R + (st.T || 0)) / N) * 100);
    const c = new THREE.Color();
    urutan.forEach((idx, k) => {
      let w = 0x16a34a;
      if (k < nI) w = 0xdc2626; else if (k < nI + nL) w = 0xeab308; else if (k < nI + nL + nR) w = 0x2563eb;
      rumah.setColorAt(idx, c.set(w));
    });
    rumah.instanceColor.needsUpdate = true;
  }

  const sisa = () => 100 - Object.values(alokasi).reduce((a, b) => a + b, 0);

  function jalankan() {
    if (berjalan) return;
    if (!ctx.aktif()) return;
    berjalan = true;
    const p = EPI.parameterIntervensi(dasar, alokasi);
    const dasarRun = EPI.simulasiSLIR(dasar, eq, 10);
    const run = EPI.simulasiSLIR(p, eq, 10);
    hasil = { p, dasarRun, run, rEff: run.rEffMentah / pembagi, dicegah: dasarRun.kasusTotal - run.kasusTotal, turun: 1 - run.insidens[10] / dasarRun.insidens[10], alokasi: { ...alokasi } };
    PG.catat('s5_jalankan', { alokasi: { ...alokasi }, insidens10: run.insidens[10] });
    tahunTampil = 0;
    render();
    const step = () => {
      tahunTampil++;
      warnai(run.komposisi[tahunTampil]);
      papanTahun.tulis(`Tahun ${tahunTampil}`, `Insidens ${Math.round(run.insidens[tahunTampil])} per 100.000 (tanpa intervensi: ${Math.round(dasarRun.insidens[tahunTampil])}). Target: ${TARGET_2030}.`);
      perbaruiChart(tahunTampil);
      if (tahunTampil < 10) setTimeout(step, UI.pref.kurangiGerak ? 120 : 450);
      else { berjalan = false; selesaiRun(); }
    };
    setTimeout(step, 300);
  }

  function selesaiRun() {
    // bandingkan intervensi tunggal (50 poin) untuk refleksi "strategi terbaik"
    perbandingan = INTERVENSI.map((iv) => {
      const r = EPI.simulasiSLIR(EPI.parameterIntervensi(dasar, { [iv.id]: 50 }), eq, 10);
      return { ...iv, ins: r.insidens[10], dicegah: hasil.dasarRun.kasusTotal - r.kasusTotal };
    }).sort((a, b) => a.ins - b.ins);
    UI.narasi(`Simulasi selesai. Insidens tahun ke-10: ${Math.round(hasil.run.insidens[10])} per seratus ribu.`);
    render();
  }

  function kunciJawaban() {
    if (!prediksi) { UI.toast('Pilih dulu intervensi tunggal yang Anda prediksi paling berdampak.', 'warn'); return; }
    const terbaik = perbandingan[0].id;
    const benar = prediksi === terbaik;
    const pakai = 100 - sisa();
    const skor = (pakai >= 90 ? 1 : 0) + (hasil.turun >= 0.5 ? 1 : 0) + (benar ? 1 : 0);
    if (!benar) PG.tambahMiskonsepsi(`Memprediksi ${prediksi.toUpperCase()} sebagai intervensi tunggal terbaik (model: ${terbaik.toUpperCase()})`);
    PG.catatInteraksi('D', { skor, benar, pilihan: { alokasi: hasil.alokasi, prediksi }, detail: { insidens10: hasil.run.insidens[10], penurunan: hasil.turun, rEff: hasil.rEff, kasusDicegah: hasil.dicegah, terbaikModel: terbaik } });
    hasil.dikunci = { skor, benar, terbaik };
    if (benar) UI.sfx.ding(); else UI.sfx.salah();
    ctx.selesai(skor);
    render();
  }

  function perbaruiChart(sampai = 10) {
    const kanvas = el.querySelector('#s5-chart'); if (!kanvas || !window.Chart || !hasil) return;
    const data = {
      labels: hasil.run.tahun.map((t) => `Th ${t}`),
      datasets: [
        { label: 'Tanpa intervensi', data: hasil.dasarRun.insidens.map(Math.round), borderColor: '#94a3b8', borderDash: [6, 4], pointRadius: 0, tension: 0.3 },
        { label: 'Strategi Anda', data: hasil.run.insidens.slice(0, sampai + 1).map(Math.round), borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,.15)', fill: true, pointRadius: 2, tension: 0.3 },
        { label: 'Target eliminasi (65)', data: hasil.run.tahun.map(() => TARGET_2030), borderColor: '#16a34a', pointRadius: 0, borderWidth: 2 },
      ],
    };
    if (chart && chart.canvas === kanvas) { chart.data = data; chart.update('none'); return; }
    chart?.destroy();
    chart = new window.Chart(kanvas, {
      type: 'line', data,
      options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { labels: { color: '#e2e8f0', boxWidth: 12, font: { size: 11 } } } },
        scales: { x: { ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(148,163,184,.15)' } }, y: { beginAtZero: true, title: { display: true, text: 'Insidens /100.000/th', color: '#cbd5e1' }, ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(148,163,184,.15)' } } } },
    });
  }

  function render() {
    const s = sisa();
    el.innerHTML = `
      <p class="kecil">Kota fiktif 100.000 penduduk, insidens awal ±371/100.000 (setara estimasi Indonesia). <b>Model edukatif</b>, bukan proyeksi resmi.</p>
      <div class="kecil">🟩 Rentan (S) · 🟨 Laten (L) · 🟥 TB aktif (I, diperbesar 25× agar terlihat) · 🟦 Diobati/terlindungi (R)</div>
      <div class="kartu"><h4>💰 Anggaran: <span class="angka" style="color:${s < 0 ? '#f87171' : '#5eead4'}">${s}</span> / 100 poin tersisa</h4>
      ${INTERVENSI.map((iv) => `<label>${iv.label}: <b class="angka">${alokasi[iv.id]}</b><input type="range" min="0" max="50" step="5" value="${alokasi[iv.id]}" data-iv="${iv.id}" ${berjalan || hasil?.dikunci ? 'disabled' : ''}><span class="kecil">${iv.ket}</span></label>`).join('')}
      <p class="kecil">Maks. 50 poin per intervensi. Efek tiap intervensi berkurang (diminishing returns) seiring poin bertambah.</p>
      <button class="btn btn-oranye w100" id="s5-run" ${berjalan || s < 0 || hasil?.dikunci ? 'disabled' : ''}>${berjalan ? '⏳ Kota beranimasi…' : '▶️ Jalankan 10 tahun'}</button></div>
      ${hasil ? `<div style="height:220px;position:relative"><canvas id="s5-chart"></canvas></div>` : ''}
      ${hasil && !berjalan ? `
        <div class="grid2" style="margin-top:8px">
          <div class="stat"><b>${Math.round(hasil.run.insidens[10])}</b><span>insidens th-10 (/100.000)</span></div>
          <div class="stat"><b>${Math.round(hasil.turun * 100)}%</b><span>penurunan vs tanpa intervensi</span></div>
          <div class="stat"><b>${hasil.rEff.toFixed(2).replace('.', ',')}</b><span>perkiraan R efektif (dasar 1,00)</span></div>
          <div class="stat"><b>${EPI.num(hasil.dicegah)}</b><span>kasus dicegah (10 th)</span></div>
        </div>
        <div class="${hasil.run.insidens[10] <= TARGET_2030 ? 'sukses' : 'info'}">${hasil.run.insidens[10] <= TARGET_2030 ? '🎯 Target eliminasi tercapai di kota simulasi!' : `Belum mencapai target 65. Pelajaran: eliminasi butuh kombinasi intervensi berskala besar dan waktu panjang (reservoir infeksi laten).`}</div>
        ${!hasil.dikunci ? `<div class="kartu"><h4>🤔 Keputusan: intervensi TUNGGAL mana yang paling besar dampaknya dalam 10 tahun?</h4>
          <select id="s5-pred"><option value="">— pilih —</option>${INTERVENSI.map((iv) => `<option value="${iv.id}" ${prediksi === iv.id ? 'selected' : ''}>${iv.label}</option>`).join('')}</select>
          <div class="baris"><button class="btn" id="s5-kunci">🔒 Kunci & bandingkan</button><button class="btn btn-ghost" id="s5-ulang">🔁 Ubah alokasi & jalankan lagi</button></div></div>`
        : `<div class="kartu"><h4>📊 Perbandingan intervensi tunggal (50 poin)</h4>${perbandingan.map((p, i) => `<div class="kecil">${i === 0 ? '🥇' : `${i + 1}.`} ${p.label}: insidens th-10 <b class="angka">${Math.round(p.ins)}</b>${p.id === prediksi ? ' ← pilihan Anda' : ''}</div><div class="progress"><i style="width:${Math.max(4, (1 - p.ins / 371) * 100 * 1.6)}%"></i></div>`).join('')}
          <div class="${hasil.dikunci.benar ? 'sukses' : 'peringatan'}">${hasil.dikunci.benar ? '✅ Prediksi Anda sesuai model.' : `❌ Menurut model, yang paling berdampak adalah ${perbandingan[0].label}.`} Menemukan dan mengobati kasus lebih cepat memotong rantai penularan langsung; TPT dampaknya lebih lambat tetapi penting jangka panjang. Skor Interaksi D: <b>${hasil.dikunci.skor}/3</b>.</div></div>`}` : ''}`;
    UI.$$('[data-iv]', el).forEach((r) => {
      r.oninput = () => {
        const id = r.dataset.iv; const lain = 100 - sisa() - alokasi[id];
        alokasi[id] = Math.min(+r.value, 100 - lain); r.value = alokasi[id];
        r.previousElementSibling.textContent = alokasi[id];
        el.querySelector('.kartu h4 .angka').textContent = sisa();
      };
      r.onchange = () => render();
    });
    el.querySelector('#s5-run')?.addEventListener('click', jalankan);
    el.querySelector('#s5-pred')?.addEventListener('change', (e) => { prediksi = e.target.value; });
    el.querySelector('#s5-kunci')?.addEventListener('click', kunciJawaban);
    el.querySelector('#s5-ulang')?.addEventListener('click', () => { hasil = null; warnai(eq); render(); });
    if (hasil) perbaruiChart(berjalan ? tahunTampil : 10);
  }

  return {
    view: { pos: new THREE.Vector3(0, 0, 8.6), look: new THREE.Vector3(0, -0.6, 0) },
    build, petunjuk: 'gunakan seluruh 100 poin. Pikirkan intervensi mana yang paling cepat mengurangi jumlah orang di kotak merah (TB aktif).',
    update(dt, t) { atap.rotation.y = 0; },
    masuk() { render(); UI.narasi('Stasiun 5. Anda kepala dinas kesehatan kota. Alokasikan seratus poin anggaran, lalu jalankan simulasi sepuluh tahun.'); },
  };
}
