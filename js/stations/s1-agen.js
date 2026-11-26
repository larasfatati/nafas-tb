// =====================================================================
// Stasiun 1 — Agen & Droplet Nuclei
// Ketuk model → maju satu tahap. Mini-interaksi: pilih aktivitas
// (bicara/batuk/bersin/bernyanyi) → bandingkan jumlah partikel.
// =====================================================================
export function buat(ctx) {
  const { THREE, W, UI, PG } = ctx;
  const TAHAP = [
    { judul: '1. Kenali agennya', isi: 'Mycobacterium tuberculosis: basil berbentuk batang, TAHAN ASAM karena dinding selnya kaya lilin asam mikolat (lapisan hijau). Tumbuh sangat lambat (membelah ±18–24 jam), sehingga pengobatan pun lama (≥6 bulan).' },
    { judul: '2. Batuk, bicara, bersin', isi: 'Pasien TB paru aktif mengeluarkan percikan dahak saat batuk, bicara, bersin, atau bernyanyi. Pilih aktivitas di panel dan amati perbedaan jumlah partikelnya.' },
    { judul: '3. Droplet besar vs droplet nuclei', isi: 'Droplet besar (BIRU) jatuh dalam <1–2 m karena gravitasi. Air pada droplet kecil cepat menguap, menyisakan DROPLET NUCLEI 1–5 µm (ORANYE) yang berisi 1–3 basil.' },
    { judul: '4. Melayang lama', isi: 'Droplet nuclei sangat ringan sehingga melayang berjam-jam dan terbawa aliran udara ke seluruh ruangan. Inilah penularan AIRBORNE (bukan sekadar droplet). Jaga jarak 1 m saja tidak cukup!' },
    { judul: '5. Mencapai alveolus', isi: 'Hanya partikel kecil (1–5 µm) yang lolos dari hidung, bulu getar, dan lendir saluran napas hingga mencapai alveolus, tempat infeksi dimulai. Ingat: masker bedah = kontrol sumber (dipakai pasien); respirator N95 = melindungi pemakai (petugas).' },
  ];
  const AKTIVITAS = {
    bicara: { label: '🗣️ Bicara', besar: 14, nuclei: 40, kec: 1.2 },
    batuk: { label: '😷 Batuk', besar: 110, nuclei: 170, kec: 3.5 },
    bersin: { label: '🤧 Bersin', besar: 260, nuclei: 280, kec: 6 },
    bernyanyi: { label: '🎤 Bernyanyi', besar: 35, nuclei: 150, kec: 1.8 },
  };
  let tahap = -1, dicoba = new Set(), hitung = { besar: 0, nuclei: 0 }, sudahKuis = false;
  let basil, orang, awan, alveolus, grupAkt;
  const el = ctx.el;

  function build(g) {
    basil = W.buatBasil(1.1);
    basil.group.position.set(-2.4, 1.8, 0);
    g.add(basil.group);
    W.jadikanInteraktif(basil.group, () => maju(), 'Ketuk basil: tahap berikutnya');
    const alas = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.9, 12), W.mat(0x334155)); alas.position.set(-2.4, 0.55, 0); g.add(alas);
    const lb = W.labelSprite('Mycobacterium tuberculosis', { skala: 0.28 }); lb.position.set(-2.4, 3.0, 0); g.add(lb);

    orang = W.buatManusia({ usia: 40, indeks: true, nama: 'Pasien TB' });
    orang.position.set(0.2, 0.2, -0.6); orang.rotation.y = Math.PI / 2; g.add(orang);
    W.jadikanInteraktif(orang, () => { if (tahap < 1) maju(); else semprot(pilihanTerakhir || 'batuk'); }, 'Ketuk pasien: batuk');
    // penggaris lantai 1 m & 2 m
    for (let m = 1; m <= 4; m++) {
      const garis = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 2.2), new THREE.MeshBasicMaterial({ color: m <= 2 ? 0x0ea5e9 : 0xf97316 }));
      garis.rotation.x = -Math.PI / 2; garis.position.set(0.4 + m, 0.22, -0.6); g.add(garis);
      const l = W.labelSprite(`${m} m`, { skala: 0.22 }); l.position.set(0.4 + m, 0.45, 0.6); g.add(l);
    }
    // alveolus (target tahap 5)
    alveolus = new THREE.Group();
    const kantong = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshStandardMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.7 })); alveolus.add(kantong);
    const lbA = W.labelSprite('Alveolus', { skala: 0.22 }); lbA.position.y = 0.75; alveolus.add(lbA);
    alveolus.position.set(4.2, 2.2, -2.2); alveolus.visible = false; g.add(alveolus);

    awan = new W.AwanPartikel(Math.min(1400, Math.round(ctx.maksPartikel() / 3)), { ukuran: 0.07 });
    g.add(awan.points);
    // tombol aktivitas 3D (untuk VR)
    grupAkt = new THREE.Group(); grupAkt.position.set(2.2, 2.9, 1.6); grupAkt.visible = false; g.add(grupAkt);
    Object.entries(AKTIVITAS).forEach(([k, a], i) => {
      const b = W.tombol3D(a.label, () => semprot(k), { lebar: 1.0, tinggi: 0.3, warna: '#0ea5e9' });
      b.position.set((i - 1.5) * 1.08, 0, 0); grupAkt.add(b);
    });
    ctx.tulisPapan('Stasiun 1 · Agen & Droplet Nuclei', 'Ketuk basil ungu-hijau untuk memulai. Setiap ketukan memajukan satu tahap mekanisme.');
  }

  let pilihanTerakhir = null;
  function semprot(jenis) {
    if (tahap < 1) { maju(); return; }
    const a = AKTIVITAS[jenis]; pilihanTerakhir = jenis; dicoba.add(jenis);
    const faktor = UI.pref.kurangiGerak ? 0.35 : 1;
    const mulut = orang.localToWorld(orang.userData.manusia.mulut.clone());
    const lokal = awan.points.parent.worldToLocal(mulut);
    orang.userData.manusia.batuk = 0.6;
    if (jenis !== 'bicara' && jenis !== 'bernyanyi') UI.sfx.batuk();
    for (let i = 0; i < a.besar * faktor; i++) {
      const v = a.kec * (0.6 + Math.random() * 0.6);
      awan.spawn(lokal.x, lokal.y, lokal.z, v, Math.random() * 0.8, (Math.random() - 0.5) * v * 0.5, 0, 0x2563eb);
    }
    for (let i = 0; i < a.nuclei * faktor; i++) {
      const v = a.kec * (0.3 + Math.random() * 0.5);
      awan.spawn(lokal.x, lokal.y, lokal.z, v, (Math.random() - 0.3) * 0.5, (Math.random() - 0.5) * v * 0.8, 1, 0xf97316);
    }
    hitung = { besar: Math.round(a.besar * faktor), nuclei: Math.round(a.nuclei * faktor) };
    PG.catat('s1_aktivitas', { jenis });
    render();
  }

  function maju() {
    if (tahap >= TAHAP.length - 1) { render(); return; }
    tahap++;
    const T = TAHAP[tahap];
    ctx.tulisPapan(T.judul, T.isi, { kecil: true });
    UI.narasi(`${T.judul}. ${T.isi}`);
    grupAkt.visible = tahap >= 1;
    alveolus.visible = tahap >= 4;
    if (tahap === 1) semprot('batuk');
    if (tahap === 2) semprot('bersin');
    PG.catat('s1_tahap', { tahap });
    render();
  }

  function render() {
    const T = TAHAP[Math.max(tahap, 0)];
    el.innerHTML = `
      <div class="tahap">${TAHAP.map((_, i) => `<i class="${i <= tahap ? 'on' : ''}"></i>`).join('')}</div>
      ${tahap < 0 ? '<p>👆 <b>Ketuk basil</b> (batang ungu-hijau) di sebelah kiri atau tombol di bawah untuk memulai.</p>' : `<h3>${T.judul}</h3><p>${T.isi}</p>`}
      <div class="baris"><button class="btn" id="s1-lanjut" ${tahap >= TAHAP.length - 1 ? 'disabled' : ''}>${tahap < 0 ? '▶️ Mulai' : 'Tahap berikutnya ➜'}</button></div>
      ${tahap >= 1 ? `<div class="kartu"><h4>🧪 Mini-lab aktivitas</h4>
        <div class="baris">${Object.entries(AKTIVITAS).map(([k, a]) => `<button class="btn ${dicoba.has(k) ? 'btn-ghost' : 'btn-oranye'} btn-kecil" data-akt="${k}">${a.label}</button>`).join('')}</div>
        <div class="grid2"><div class="stat"><b style="color:#60a5fa">${hitung.besar}</b><span>🔵 droplet besar (jatuh)</span></div><div class="stat"><b style="color:#fb923c">${hitung.nuclei}</b><span>🟠 droplet nuclei (melayang)</span></div></div>
        <p class="kecil">Dicoba: ${dicoba.size}/4 aktivitas. Bernyanyi & bicara keras menghasilkan banyak droplet nuclei walau sedikit droplet besar. Jumlah partikel adalah ilustrasi relatif.</p></div>` : ''}
      ${tahap >= TAHAP.length - 1 && dicoba.size >= 2 && !sudahKuis ? kuis() : ''}
      ${tahap >= TAHAP.length - 1 && dicoba.size < 2 ? '<div class="info">Coba minimal 2 aktivitas berbeda untuk membuka cek pemahaman.</div>' : ''}
      ${sudahKuis ? '<div class="sukses">✅ Stasiun 1 selesai. Ikuti jejak cahaya ke Stasiun 2 ➜</div>' : ''}`;
    el.querySelector('#s1-lanjut')?.addEventListener('click', maju);
    UI.$$('[data-akt]', el).forEach((b) => { b.onclick = () => semprot(b.dataset.akt); });
    UI.$$('[data-k]', el).forEach((b) => { b.onclick = () => jawabKuis(+b.dataset.k, b); });
  }
  let salahKuis = 0;
  function kuis() {
    const opsi = ['Pasien dan petugas sama-sama cukup memakai masker kain', 'Pasien memakai masker bedah (kontrol sumber); petugas memakai respirator N95', 'Pasien memakai N95; petugas tidak perlu masker', 'Cukup menjaga jarak 1 meter tanpa masker'];
    return `<div class="kartu"><h4>🔍 Cek pemahaman</h4><p class="soal-teks">Di poli TB, kombinasi perlindungan yang paling tepat untuk menghadapi droplet nuclei adalah…</p>
      ${opsi.map((o, i) => `<button class="btn-opsi" data-k="${i}">${String.fromCharCode(65 + i)}. ${o}</button>`).join('')}<div id="s1-umpan"></div></div>`;
  }
  function jawabKuis(k, b) {
    const benar = k === 1;
    if (!benar) { salahKuis++; b.classList.add('salah'); b.disabled = true; UI.sfx.salah(); el.querySelector('#s1-umpan').innerHTML = '<p>❌ Belum tepat. Ingat: droplet nuclei melayang jauh melampaui 1 m, dan masker bedah tidak rapat untuk melindungi pemakai.</p>'; PG.tambahMiskonsepsi('Menganggap jaga jarak 1 m/masker kain cukup untuk TB airborne'); return; }
    sudahKuis = true;
    const skor = salahKuis === 0 ? 3 : salahKuis === 1 ? 2 : 1;
    UI.sfx.ding();
    ctx.selesai(skor);
    render();
  }

  function update(dt) {
    basil.group.rotation.y += dt * 0.5;
    W.animasiManusia(orang, performance.now() / 1000, dt);
    if (awan.jumlahHidup === 0) return;
    awan.update(dt, (i, o) => {
      const v = awan.vel, p = awan.pos;
      if (awan.jenis[i] === 0) {
        v[o + 1] -= 9.8 * dt; v[o] *= 1 - dt * 0.9; v[o + 2] *= 1 - dt * 0.9;
        if (p[o + 1] <= 0.22) return false;
      } else {
        v[o] *= 1 - dt * 1.6; v[o + 1] *= 1 - dt * 1.6; v[o + 2] *= 1 - dt * 1.6;
        v[o] += (0.12 + (Math.random() - 0.5) * 0.5) * dt; v[o + 1] += (Math.random() - 0.48) * 0.4 * dt; v[o + 2] += (Math.random() - 0.5) * 0.5 * dt;
        if (tahap >= 4 && Math.random() < 0.003) { const tx = 4.2 - p[o], ty = 2.2 - p[o + 1], tz = -2.2 - p[o + 2]; v[o] += tx * 0.05; v[o + 1] += ty * 0.05; v[o + 2] += tz * 0.05; }
        if (p[o + 1] < 0.3) v[o + 1] = Math.abs(v[o + 1]);
        if (awan.umur[i] > 30 || p[o] > 7) return false;
      }
      return true;
    });
    if (alveolus.visible) alveolus.scale.setScalar(1 + Math.sin(performance.now() / 400) * 0.06);
  }

  return {
    build, update, petunjuk: 'ketuk basil berulang kali hingga tahap 5, lalu coba dua aktivitas berbeda (misalnya batuk dan bernyanyi).',
    masuk() { render(); if (tahap < 0) UI.narasi('Stasiun 1. Ketuk basil Mycobacterium tuberculosis untuk memulai.'); },
  };
}
