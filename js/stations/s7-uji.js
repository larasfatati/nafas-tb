// =====================================================================
// Stasiun 7 — Uji Visual & Refleksi (Interaksi E)
// 3 ruangan mini 3D dari generator GenAI 6.2 (kunci dihitung ulang
// Wells-Riley) → post-test (3 soal AI + 2 bank) → refleksi → layar akhir.
// =====================================================================
import { BANK_SOAL } from '../scenario-bank.js';

export function buat(ctx) {
  const { THREE, W, UI, PG, AI, EPI } = ctx;
  const el = ctx.el;
  let fase = 'awal', soal = null, mini = [], dipilih = null, putar = [0, 0, 0], hasilE = null, percobaanE = 0, wadah, postSoal = null, tanggapan = null;

  function build(g) {
    wadah = new THREE.Group(); g.add(wadah);
    for (let i = 0; i < 3; i++) {
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.9, 20), W.mat(0x334155)); ped.position.set((i - 1) * 3, 0.65, 0); g.add(ped);
      const tb = W.tombol3D(`Pilih ${'ABC'[i]}`, () => pilihRuang(i), { lebar: 0.9, tinggi: 0.3, warna: '#0ea5e9' }); tb.position.set((i - 1) * 3, 0.75, 1.27); g.add(tb);
    }
    ctx.tulisPapan('Stasiun 7 · Uji Visual', 'Tiga ruangan mini muncul di atas tiga alas. Putar, intip, lalu pilih ruangan sesuai pertanyaan. Setelah itu post-test & refleksi.');
  }

  async function soalBaru() {
    fase = 'memuat'; render();
    soal = await AI.buatSoalVisual();
    mini.forEach((m) => { W.hapusInteraktif(m.group); wadah.remove(m.group); });
    mini = soal.ruangan.map((r, i) => {
      const m = W.buatRuangMini(r, { skalaMaks: 1.1, partikel: ctx.mobile ? 90 : 160 });
      m.group.position.set((i - 1) * 3, 1.12, 0); wadah.add(m.group);
      W.jadikanInteraktif(m.group, () => pilihRuang(i), `Ruang ${r.label}: ${r.nama}`);
      return m;
    });
    dipilih = null; hasilE = null; putar = [0, 0, 0];
    fase = 'pilih';
    PG.catat('s7_soal', { sumber: soal.sumber, kunci: soal.kunci });
    UI.narasi(soal.pertanyaan);
    render();
  }

  function pilihRuang(i) {
    if (fase !== 'pilih' || !soal) return;
    dipilih = i;
    mini.forEach((m, k) => m.label.material.color.set(k === i ? 0xfacc15 : 0xffffff));
    render();
  }
  function kunciE() {
    if (dipilih === null) return;
    const label = soal.ruangan[dipilih].label; const benar = label === soal.kunci;
    percobaanE++;
    hasilE = { label, benar };
    if (benar) UI.sfx.ding(); else { UI.sfx.salah(); PG.tambahMiskonsepsi('Menilai risiko ruangan dari jumlah orang/ukuran saja tanpa memperhitungkan Q (ACH × volume) dan durasi'); }
    if (!PG.get().interaksi.E || percobaanE === 1) PG.catatInteraksi('E', { skor: benar ? 3 : 0, benar, pilihan: label, detail: { kunci: soal.kunci, sumber: soal.sumber, P: soal.hasil.map((h) => ({ label: h.label, P: h.P })) } });
    fase = 'hasilE'; render();
  }

  async function mulaiPost() {
    fase = 'memuatPost'; render();
    const ai = await AI.buatSoalPG(3);
    const sudah = new Set(ai.map((s) => s.teks));
    const bank = [...BANK_SOAL].filter((s) => !sudah.has(s.teks)).sort(() => Math.random() - 0.5).slice(0, 2);
    postSoal = [...ai.slice(0, 3), ...bank].slice(0, 5);
    fase = 'post'; render();
  }

  function render() {
    if (fase === 'awal') { el.innerHTML = `<p>Uji akhir terdiri atas: 1️⃣ perbandingan 3 ruangan 3D, 2️⃣ post-test 5 soal, 3️⃣ refleksi.</p><button class="btn" id="s7-mulai">🎲 Munculkan 3 ruangan</button><p class="kecil">${AI.status().label}</p>`; el.querySelector('#s7-mulai').onclick = soalBaru; return; }
    if (fase === 'memuat' || fase === 'memuatPost') { el.innerHTML = UI.spinner(); return; }
    if (fase === 'pilih' || fase === 'hasilE') {
      el.innerHTML = `<div class="kecil">${soal.sumber === 'ai' ? '🤖 Soal dibangkitkan AI · kunci dihitung ulang dengan Wells-Riley' : '📦 Soal bank offline · kunci dihitung Wells-Riley'}</div>
        <h3>🎯 Interaksi E</h3><p class="soal-teks">${UI.esc(soal.pertanyaan)}</p>
        <div class="tabel-wrap"><table><tr><th></th>${soal.ruangan.map((r) => `<th>${r.label}</th>`).join('')}</tr>
          <tr><td>Nama</td>${soal.ruangan.map((r) => `<td class="kecil">${UI.esc(r.nama)}</td>`).join('')}</tr>
          <tr><td>Ukuran (m)</td>${soal.ruangan.map((r) => `<td class="mono kecil">${r.panjang_m}×${r.lebar_m}×${r.tinggi_m}</td>`).join('')}</tr>
          <tr><td>ACH</td>${soal.ruangan.map((r) => `<td class="mono">${r.ach}</td>`).join('')}</tr>
          <tr><td>Orang (sumber)</td>${soal.ruangan.map((r) => `<td class="mono">${r.orang} (${r.sumber})</td>`).join('')}</tr>
          <tr><td>Durasi</td>${soal.ruangan.map((r) => `<td class="mono">${r.jam} jam</td>`).join('')}</tr>
          <tr><td>Masker S/P</td>${soal.ruangan.map((r) => `<td class="kecil">${r.masker_sumber}/${r.masker_penerima}</td>`).join('')}</tr>
          ${fase === 'hasilE' ? `<tr><td><b>P (hitung)</b></td>${soal.hasil.map((h) => `<td class="mono"><b>${EPI.pct(h.P)}</b></td>`).join('')}</tr>` : ''}
        </table></div>
        <div class="baris">${[0, 1, 2].map((i) => `<button class="btn btn-ghost btn-kecil" data-putar="${i}">🔄 Putar ${'ABC'[i]}</button>`).join('')}${[0, 1, 2].map((i) => `<button class="btn btn-ghost btn-kecil" data-intip="${i}">🔍 Intip ${'ABC'[i]}</button>`).join('')}</div>
        ${fase === 'pilih' ? `<div class="ruang-pilih">${soal.ruangan.map((r, i) => `<button class="btn-opsi ${dipilih === i ? 'pilih' : ''}" data-r="${i}">${r.label}</button>`).join('')}</div>
          <button class="btn btn-oranye w100" id="s7-kunciE" ${dipilih === null ? 'disabled' : ''}>🔒 Kunci pilihan</button>`
        : `<div class="${hasilE.benar ? 'sukses' : 'peringatan'}">${hasilE.benar ? '✅ Tepat!' : `❌ Jawaban: ruang ${soal.kunci}.`} Ingat Q = ACH × volume dan dosis ∝ t/Q. ${UI.esc(soal.pembahasan || '')}</div>
          <div class="baris"><button class="btn" id="s7-post">📝 Lanjut post-test</button><button class="btn btn-ghost" id="s7-baru">🎲 Soal Baru</button></div>`}`;
      UI.$$('[data-r]', el).forEach((b) => { b.onclick = () => pilihRuang(+b.dataset.r); });
      UI.$$('[data-putar]', el).forEach((b) => { b.onclick = () => { putar[+b.dataset.putar] += Math.PI / 2; }; });
      UI.$$('[data-intip]', el).forEach((b) => { b.onclick = () => { const i = +b.dataset.intip; ctx.teleportLokal(new THREE.Vector3((i - 1) * 3, 0, 2.6), new THREE.Vector3((i - 1) * 3, 1.0, 0)); }; });
      el.querySelector('#s7-kunciE')?.addEventListener('click', kunciE);
      el.querySelector('#s7-post')?.addEventListener('click', () => (PG.get().posttest ? (fase = 'refleksi', render()) : mulaiPost()));
      el.querySelector('#s7-baru')?.addEventListener('click', soalBaru);
      return;
    }
    if (fase === 'post') {
      el.innerHTML = '<div id="s7-kuis"></div>';
      UI.renderKuis(el.querySelector('#s7-kuis'), postSoal, {
        judul: '📝 Post-test (5 soal)',
        onSelesai: ({ skor, maks, jawaban }) => {
          PG.catatTes('posttest', { skor, maks, jawaban });
          jawaban.filter((j) => !j.benar).forEach((j) => PG.tambahMiskonsepsi(`Post-test: ${j.soal.slice(0, 80)}`));
          fase = 'refleksi'; render();
        },
      });
      return;
    }
    if (fase === 'refleksi') {
      el.innerHTML = `<h3>💭 Refleksi</h3><label>Lengkapi kalimat: <i>"Satu hal yang akan saya lakukan berbeda sebagai tenaga informatika kesehatan…"</i>
        <textarea id="s7-ref" maxlength="300">${UI.esc(PG.get().refleksi || '')}</textarea></label>
        ${tanggapan ? `<div class="info">👩🏽‍🏫 <b>Ibu Fatati:</b> ${UI.esc(tanggapan)}</div><button class="btn" id="s7-akhir">🏁 Lihat hasil akhir</button>` : '<button class="btn" id="s7-kirim">📤 Kirim ke Ibu Fatati</button>'}`;
      el.querySelector('#s7-kirim')?.addEventListener('click', async () => {
        const t = el.querySelector('#s7-ref').value.trim();
        if (t.length < 10) { UI.toast('Tulis refleksi minimal satu kalimat.', 'warn'); return; }
        PG.setRefleksi(t);
        el.querySelector('#s7-kirim').outerHTML = UI.spinner();
        const r = await AI.tanggapiRefleksi(t);
        tanggapan = r.tanggapan; PG.catat('refleksi', { sumber: r.sumber });
        render();
      });
      el.querySelector('#s7-akhir')?.addEventListener('click', layarAkhir);
      return;
    }
    if (fase === 'akhir') {
      el.innerHTML = '<div class="sukses">🎉 Misi tamat! Mode Eksplorasi Bebas aktif untuk semua stasiun.</div><button class="btn" id="s7-lagi">📊 Buka hasil akhir lagi</button> <button class="btn btn-ghost" id="s7-baru2">🎲 Latihan soal visual baru</button>';
      el.querySelector('#s7-lagi').onclick = layarAkhir;
      el.querySelector('#s7-baru2').onclick = soalBaru;
    }
  }

  function layarAkhir() {
    const e = PG.get().interaksi.E;
    ctx.selesai(e ? e.skor : 0);
    fase = 'akhir'; render();
    const s = PG.get(); const r = PG.ringkasan();
    const pct = (x) => (x === null ? '–' : `${Math.round(x * 100)}%`);
    const m = UI.modal(`
      <h2>🏁 Hasil Misi NAFAS-TB</h2>
      <p><b>${UI.esc(s.identitas.nama)}</b> · NIM ${UI.esc(s.identitas.nim)} · ${UI.esc(s.identitas.kelas)}</p>
      <div class="grid3">
        <div class="stat"><b>${r.total}/${r.maks}</b><span>skor total</span></div>
        <div class="stat"><b>${PG.formatWaktu(s.detikAktif)}</b><span>waktu tempuh</span></div>
        <div class="stat"><b>${r.nGain === null ? '–' : r.nGain.toFixed(2).replace('.', ',')}</b><span>N-gain (pre ${pct(r.pre)} → post ${pct(r.post)})</span></div>
      </div>
      <h4>Interaksi aktif</h4>
      <table>${['A', 'B', 'C', 'D', 'E'].map((k) => `<tr><td>${k}</td><td>${PG.INTERAKSI[k]}</td><td class="mono">${s.interaksi[k] ? `${s.interaksi[k].skor}/3` : '–'}</td></tr>`).join('')}
        <tr><td>AI</td><td>Rubrik alasan (rata-rata)</td><td class="mono">${r.rubrik === null ? '–' : `${r.rubrik.toFixed(1).replace('.', ',')}/3`}</td></tr></table>
      <h4>🏅 Badge</h4><div>${s.badge.length ? s.badge.map((b) => `<span class="tag tag-teal">🏅 ${UI.esc(b)}</span>`).join('') : '<span class="kecil">Belum ada badge.</span>'}</div>
      <h4>🧩 Ringkasan miskonsepsi</h4><div class="kecil">${s.miskonsepsi.length ? s.miskonsepsi.slice(0, 8).map((x) => `• ${UI.esc(x)}`).join('<br>') : 'Tidak terdeteksi miskonsepsi. Mantap!'}</div>
      ${s.refleksi ? `<h4>💭 Refleksi</h4><p class="kecil">"${UI.esc(s.refleksi)}"</p>` : ''}
      <div class="baris"><button class="btn" id="akhir-unduh">⬇️ Unduh Hasil (JSON)</button><button class="btn btn-ghost" id="akhir-cetak">🖨️ Cetak Sertifikat (PDF)</button></div>
      <p class="kecil">Kirim file JSON ke dosen untuk direkap di halaman dosen.html.</p>`, { lebar: 640 });
    m.el.querySelector('#akhir-unduh').onclick = () => PG.unduhJSON();
    m.el.querySelector('#akhir-cetak').onclick = () => cetakSertifikat();
    PG.simpanKeDaftarLokal();
    UI.narasi('Selamat! Misi NAFAS-TB tamat. Unduh hasil Anda dan kirimkan ke dosen.');
  }

  function cetakSertifikat() {
    const s = PG.get(); const r = PG.ringkasan();
    let box = document.getElementById('sertifikat');
    if (!box) { box = document.createElement('div'); box.id = 'sertifikat'; document.body.appendChild(box); }
    box.innerHTML = `<div class="bingkai">
      <div style="font-size:48px">🫁</div><h1>SERTIFIKAT PENYELESAIAN</h1>
      <p>NAFAS-TB — Laboratorium Imersif Epidemiologi Tuberkulosis</p>
      <p>diberikan kepada</p><h2 style="font-size:28px;margin:6px 0">${UI.esc(s.identitas.nama)}</h2>
      <p>NIM ${UI.esc(s.identitas.nim)} · Kelas ${UI.esc(s.identitas.kelas)}</p>
      <p>telah menyelesaikan Misi Utama mata kuliah Epidemiologi Penyakit Menular (Airborne Disease: Tuberkulosis)<br>S1 Informatika Kesehatan, Universitas Sunan Gresik</p>
      <table><tr><th>Skor total</th><td>${r.total}/${r.maks}</td><th>Waktu</th><td>${PG.formatWaktu(s.detikAktif)}</td></tr>
      <tr><th>Pre-test</th><td>${s.pretest ? `${s.pretest.skor}/${s.pretest.maks}` : '–'}</td><th>Post-test</th><td>${s.posttest ? `${s.posttest.skor}/${s.posttest.maks}` : '–'}</td></tr>
      <tr><th>Badge</th><td colspan="3">${s.badge.map(UI.esc).join(', ') || '–'}</td></tr></table>
      <p>Gresik, ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
      <p style="margin-top:50px">Dosen Pengampu<br><br><br><b>Fatati Larasati, S.KM., M.Epid.</b><br>Dosen · Universitas Sunan Gresik</p></div>`;
    window.print();
  }

  return {
    build, petunjuk: 'hitung Q = ACH × volume untuk tiap ruangan; dosis sebanding dengan sumber × jam ÷ Q. Masker menurunkan q dan p.',
    update(dt) { mini.forEach((m, i) => { m.update(dt); m.group.rotation.y += (putar[i] - m.group.rotation.y) * Math.min(1, dt * 4); if (dipilih === i) m.group.position.y = 1.12 + Math.sin(performance.now() / 250) * 0.04; }); },
    masuk() { render(); if (fase === 'awal') UI.narasi('Stasiun 7, Uji Visual dan Refleksi.'); },
  };
}
