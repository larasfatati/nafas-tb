// =====================================================================
// Stasiun 3 — Ruang Penularan: Lab Ventilasi Wells-Riley (Interaksi A)
// Kamar kos 3×3×2,7 m: jendela/pintu bisa dibuka, exhaust, UVGI,
// masker, jumlah penghuni, durasi. Partikel & gauge real time.
// =====================================================================
export function buat(ctx) {
  const { THREE, W, UI, PG, EPI } = ctx;
  const el = ctx.el;
  const L = 3, Wd = 3, H = 2.7, VOL = L * Wd * H;
  const KONTAK_AWAL = 3;
  const s = { kontak: KONTAK_AWAL, jam: 8, maskerSumber: 'tidak', maskerKontak: 'tidak', exhaust: false, uvgi: false, q: EPI.ASUMSI.q, effBedah: 0.5, effN95: 0.9 };
  let ruang, exhaust, uvgi, gauge, indeks, orangKontak = [], awan, langkah = [], tercapai = false, dikunci = false, pernahAwal = false;
  let spawnAkum = 0;

  function build(g) {
    ruang = W.buatRuangan({ panjang: L, lebar: Wd, tinggi: H, jendela: 2, terbuka: 0, pintu: true });
    ruang.group.position.set(-0.6, 0.2, 0); g.add(ruang.group);
    ruang.jendela.forEach((j, i) => W.jadikanInteraktif(j.kusen, () => toggleJendela(i), `Jendela ${i + 1}: buka/tutup`));
    W.jadikanInteraktif(ruang.pintu.engsel, () => togglePintu(), 'Pintu: buka/tutup');
    exhaust = W.buatExhaust(); exhaust.group.position.set(L / 2 - 0.1, 2.2, -0.7); exhaust.group.rotation.y = -Math.PI / 2; ruang.group.add(exhaust.group);
    W.jadikanInteraktif(exhaust.group, () => { s.exhaust = !s.exhaust; catatLangkah(s.exhaust ? 'Exhaust ON' : 'Exhaust OFF'); hitung(); }, 'Exhaust fan: nyala/mati');
    uvgi = W.buatUVGI(); uvgi.group.position.set(-L / 2 + 0.1, 2.45, 0); uvgi.group.rotation.y = 0; ruang.group.add(uvgi.group);
    W.jadikanInteraktif(uvgi.group, () => { s.uvgi = !s.uvgi; catatLangkah(s.uvgi ? 'UVGI ON' : 'UVGI OFF'); hitung(); }, 'Lampu UVGI ruang atas');
    // kasur & meja (dekor)
    const kasur = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.9), W.mat(0x93c5fd)); kasur.position.set(-0.9, 0.18, -0.4); ruang.group.add(kasur);
    const meja = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.5), W.mat(W.WARNA.kayu)); meja.position.set(1.0, 0.35, -1.15); ruang.group.add(meja);
    indeks = W.buatManusia({ usia: 21, indeks: true, nama: 'Kasus indeks' });
    indeks.position.set(-0.9, 0.05, 0.5); indeks.rotation.y = Math.PI / 4; ruang.group.add(indeks);
    W.jadikanInteraktif(indeks, () => { s.maskerSumber = putarMasker(s.maskerSumber); catatLangkah(`Masker sumber: ${s.maskerSumber}`); hitung(); render(); }, 'Kasus indeks: ganti masker');
    const lb = ctx.label('🔴 Kasus indeks <small>BTA+</small>', 'merah'); lb.position.set(0, 1.95, 0); indeks.add(lb);
    for (let i = 0; i < 6; i++) {
      const o = W.buatManusia({ usia: 20 + i, baju: [0x0ea5e9, 0x16a34a, 0xeab308, 0xa855f7, 0x14b8a6, 0xf472b6][i] });
      const slot = [[0.6, 0.6], [0.2, -0.6], [1.1, 0.0], [0.0, 1.1], [1.1, 1.1], [-0.2, 0.0]][i];
      o.position.set(slot[0], 0.05, slot[1]); o.lookAt(ruang.group.position.x + indeks.position.x, 0, indeks.position.z); o.rotation.x = 0; o.rotation.z = 0;
      o.rotation.y = Math.atan2(indeks.position.x - slot[0], indeks.position.z - slot[1]);
      ruang.group.add(o); orangKontak.push(o);
      W.jadikanInteraktif(o, () => { s.maskerKontak = putarMasker(s.maskerKontak); catatLangkah(`Masker kontak: ${s.maskerKontak}`); hitung(); render(); }, 'Penghuni: ganti masker (semua kontak)');
    }
    gauge = W.buatGauge({ lebar: 1.6 }); gauge.mesh.position.set(2.6, 2.4, 1.6); gauge.mesh.rotation.y = -0.4; g.add(gauge.mesh);
    // tombol 3D +/- penghuni & durasi (VR)
    const pan = new THREE.Group(); pan.position.set(2.6, 1.15, 1.6); pan.rotation.y = -0.4; g.add(pan);
    const tm = W.tombol3D('➖ orang', () => ubahKontak(-1), { lebar: 0.75, tinggi: 0.28 }); tm.position.set(-0.4, 0.3, 0); pan.add(tm);
    const tp = W.tombol3D('➕ orang', () => ubahKontak(1), { lebar: 0.75, tinggi: 0.28 }); tp.position.set(0.4, 0.3, 0); pan.add(tp);
    const jm = W.tombol3D('➖ jam', () => ubahJam(-1), { lebar: 0.75, tinggi: 0.28, warna: '#0ea5e9' }); jm.position.set(-0.4, -0.05, 0); pan.add(jm);
    const jp = W.tombol3D('➕ jam', () => ubahJam(1), { lebar: 0.75, tinggi: 0.28, warna: '#0ea5e9' }); jp.position.set(0.4, -0.05, 0); pan.add(jp);
    awan = new W.AwanPartikel(Math.min(1200, Math.round(ctx.maksPartikel() / 4)), { ukuran: 0.05 });
    ruang.group.add(awan.points);
    ctx.tulisPapan('Stasiun 3 · Lab Ventilasi', 'TANTANGAN: turunkan risiko infeksi di bawah 5% TANPA mengusir penghuni. Klik jendela, pintu, exhaust, lampu UVGI, atau orang (ganti masker).');
    hitung();
  }

  const putarMasker = (m) => (m === 'tidak' ? 'bedah' : m === 'bedah' ? 'N95' : 'tidak');
  function toggleJendela(i) {
    const j = ruang.jendela[i]; j.set(!j.terbuka);
    catatLangkah(`Jendela ${i + 1} ${j.terbuka ? 'dibuka' : 'ditutup'}`);
    if (j.terbuka) UI.toast('Wah, jendelanya terbuka! Lihat partikelnya mulai kabur 🌬️', 'ok');
    hitung(); render();
  }
  function togglePintu() { ruang.pintu.set(!ruang.pintu.terbuka); catatLangkah(`Pintu ${ruang.pintu.terbuka ? 'dibuka' : 'ditutup'}`); hitung(); render(); }
  function ubahKontak(d) { s.kontak = Math.max(1, Math.min(6, s.kontak + d)); catatLangkah(`Penghuni rentan: ${s.kontak}`); if (s.kontak < KONTAK_AWAL) UI.toast('⚠️ Mengurangi penghuni = "mengusir penghuni". Tantangan meminta tanpa itu!', 'warn'); hitung(); render(); }
  function ubahJam(d) { s.jam = Math.max(1, Math.min(12, s.jam + d)); catatLangkah(`Durasi: ${s.jam} jam`); hitung(); render(); }
  function catatLangkah(teks) { langkah.push({ t: Math.round(PG.get().detikAktif), aksi: teks }); PG.catat('s3_langkah', { aksi: teks }); }

  let hasil = {};
  function hitung() {
    const jendelaTerbuka = ruang.jendela.filter((j) => j.terbuka).length;
    const ach = EPI.hitungACH({ jendelaTerbuka, pintuTerbuka: ruang.pintu.terbuka, exhaust: s.exhaust, uvgi: s.uvgi });
    const eff = { tidak: 0, bedah: s.effBedah, N95: s.effN95 };
    const wr = EPI.wellsRiley({ I: 1, q: s.q, p: EPI.ASUMSI.p, t: s.jam, Q: EPI.ventilasiQ(VOL, ach.eACH), maskerSumber: s.maskerSumber, maskerPenerima: s.maskerKontak, eff });
    hasil = { ...wr, ach, jendelaTerbuka, kasus: wr.P * s.kontak };
    gauge.set(wr.P, `Risiko per orang · ${s.jam} jam · ${String(ach.eACH.toFixed(1)).replace('.', ',')} ACH`);
    // visual
    orangKontak.forEach((o, i) => { o.visible = i < s.kontak; o.userData.manusia.setMasker(s.maskerKontak); });
    indeks.userData.manusia.setMasker(s.maskerSumber);
    exhaust.lampu.material.color.set(s.exhaust ? 0x22c55e : 0x64748b);
    uvgi.tabung.material.color.set(s.uvgi ? 0xc084fc : 0x475569);
    uvgi.cahaya.material.opacity = s.uvgi ? 0.18 : 0;
    const ok = wr.P < 0.05 && s.kontak >= KONTAK_AWAL;
    if (ok && !tercapai) { tercapai = true; UI.sfx.ding(); UI.toast('🎉 Risiko < 5% tanpa mengusir penghuni! Kunci jawaban Anda di panel.', 'ok', 5000); }
    if (!ok) tercapai = false;
    if (ctx.aktif()) renderAngka();
  }

  function renderAngka() {
    const box = el.querySelector('#s3-angka'); if (!box) { render(); return; }
    const kb = el.querySelector('#s3-kunci'); if (kb) kb.disabled = !tercapai;
    const h = hasil;
    box.innerHTML = `
      <div class="grid3">
        <div class="stat"><b>${EPI.pct(h.P)}</b><span>P infeksi/orang</span></div>
        <div class="stat"><b>${h.kasus.toFixed(2).replace('.', ',')}</b><span>perkiraan kasus baru</span></div>
        <div class="stat"><b>${h.ach.eACH.toFixed(1).replace('.', ',')}</b><span>ACH (eACH)</span></div>
        <div class="stat"><b>${EPI.num(h.Q, 0)}</b><span>Q m³/jam</span></div>
        <div class="stat"><b>${h.qe.toFixed(1).replace('.', ',')}</b><span>q efektif</span></div>
        <div class="stat"><b>${h.pe.toFixed(3).replace('.', ',')}</b><span>p efektif</span></div>
      </div>
      <div class="kecil" style="margin-top:6px">Pembanding standar ruang isolasi airborne: ≥12 ACH</div>
      <div class="progress" title="ACH vs 12"><i style="width:${Math.min(100, (h.ach.eACH / 12) * 100)}%;background:${h.ach.eACH >= 12 ? '#16a34a' : '#f97316'}"></i></div>
      <div class="${tercapai ? 'sukses' : 'info'}">${tercapai ? '✅ Target tercapai: risiko < 5% dan penghuni tetap ≥ 3.' : `🎯 Target: P &lt; 5% dengan penghuni ≥ ${KONTAK_AWAL}. Saat ini ${EPI.pct(h.P)}.`}</div>`;
  }

  function render() {
    const tog = (id, on, label) => `<button class="btn ${on ? '' : 'btn-ghost'} btn-kecil" data-t="${id}">${on ? '✅' : '⬜'} ${label}</button>`;
    el.innerHTML = `
      <p class="kecil">Kamar kos 3×3×2,7 m (${VOL.toFixed(1).replace('.', ',')} m³), 1 kasus indeks BTA+. Klik objek di ruangan <b>atau</b> gunakan kontrol di bawah.</p>
      <div id="s3-angka"></div>
      <div class="kartu"><h4>🪟 Ventilasi & lingkungan</h4><div class="baris">
        ${tog('j0', ruang.jendela[0].terbuka, 'Jendela 1')}${tog('j1', ruang.jendela[1].terbuka, 'Jendela 2')}${tog('pintu', ruang.pintu.terbuka, 'Pintu')}${tog('ex', s.exhaust, 'Exhaust')}${tog('uv', s.uvgi, 'UVGI')}
      </div></div>
      <div class="kartu"><h4>😷 Masker & penghuni</h4>
        <div class="grid2">
          <label>Masker kasus indeks<select id="s3-ms">${['tidak', 'bedah', 'N95'].map((m) => `<option ${s.maskerSumber === m ? 'selected' : ''} value="${m}">${m === 'tidak' ? 'Tanpa masker' : m}</option>`).join('')}</select></label>
          <label>Masker kontak<select id="s3-mk">${['tidak', 'bedah', 'N95'].map((m) => `<option ${s.maskerKontak === m ? 'selected' : ''} value="${m}">${m === 'tidak' ? 'Tanpa masker' : m}</option>`).join('')}</select></label>
        </div>
        <label>Penghuni rentan: <b class="angka">${s.kontak}</b> orang<input type="range" id="s3-n" min="1" max="6" value="${s.kontak}"></label>
        <label>Durasi paparan: <b class="angka">${s.jam}</b> jam/hari<input type="range" id="s3-t" min="1" max="12" value="${s.jam}"></label>
      </div>
      <details class="kartu"><summary><b>🧮 Lihat Rumus & asumsi</b></summary>
        <div class="rumus">P = 1 − exp(−I·q·p·t / Q)<br>Q = ACH × V<br>q' = q × (1 − eff_masker_sumber)<br>p' = p × (1 − eff_masker_penerima)<br>Kasus baru ≈ P × jumlah rentan</div>
        <p class="kecil">I = 1 sumber; p = 0,48 m³/jam; ACH dasar 0,5 + jendela 2,5/buah + pintu 1,5 + exhaust 6 + UVGI 6 (eACH). <b>Semua angka berlabel asumsi pedagogis.</b></p>
        <div class="grid3">
          <label>q (quanta/jam) <span class="tag tag-oranye">asumsi pedagogis</span><input type="number" id="s3-q" min="1" max="100" step="1" value="${s.q}"></label>
          <label>Eff. bedah <span class="tag tag-oranye">asumsi</span><input type="number" id="s3-eb" min="0" max="0.95" step="0.05" value="${s.effBedah}"></label>
          <label>Eff. N95 <span class="tag tag-oranye">asumsi</span><input type="number" id="s3-en" min="0" max="0.99" step="0.05" value="${s.effN95}"></label>
        </div>
        <button class="btn btn-ghost btn-kecil" id="s3-uji">🧪 Uji contoh: 27 m³, ACH 1, t = 8 jam</button><div id="s3-ujihasil" class="kecil"></div>
      </details>
      <div class="kartu"><h4>📝 Langkah yang Anda ambil (${langkah.length})</h4><div class="kecil" style="max-height:90px;overflow:auto">${langkah.slice(-8).map((l) => `• ${UI.esc(l.aksi)}`).join('<br>') || 'Belum ada.'}</div></div>
      ${dikunci ? '<div class="sukses">✅ Jawaban terkunci. Anda tetap bisa bereksperimen. Lanjut ke Stasiun 4 ➜</div>' : `<button class="btn btn-oranye w100" id="s3-kunci" ${tercapai ? '' : 'disabled'}>🔒 Kunci solusi saya</button>`}`;
    renderAngka();
    UI.$$('[data-t]', el).forEach((b) => {
      b.onclick = () => {
        const t = b.dataset.t;
        if (t === 'j0') toggleJendela(0); else if (t === 'j1') toggleJendela(1); else if (t === 'pintu') togglePintu();
        else if (t === 'ex') { s.exhaust = !s.exhaust; catatLangkah(`Exhaust ${s.exhaust ? 'ON' : 'OFF'}`); hitung(); render(); }
        else if (t === 'uv') { s.uvgi = !s.uvgi; catatLangkah(`UVGI ${s.uvgi ? 'ON' : 'OFF'}`); hitung(); render(); }
      };
    });
    el.querySelector('#s3-ms').onchange = (e) => { s.maskerSumber = e.target.value; catatLangkah(`Masker sumber: ${s.maskerSumber}`); hitung(); };
    el.querySelector('#s3-mk').onchange = (e) => { s.maskerKontak = e.target.value; catatLangkah(`Masker kontak: ${s.maskerKontak}`); hitung(); };
    el.querySelector('#s3-n').onchange = (e) => ubahKontak(+e.target.value - s.kontak);
    el.querySelector('#s3-t').onchange = (e) => ubahJam(+e.target.value - s.jam);
    el.querySelector('#s3-n').oninput = (e) => { e.target.previousElementSibling.textContent = e.target.value; };
    el.querySelector('#s3-t').oninput = (e) => { e.target.previousElementSibling.textContent = e.target.value; };
    const num = (id, key, lo, hi) => { el.querySelector(id).onchange = (e) => { const v = Number(e.target.value); if (Number.isFinite(v)) { s[key] = Math.min(hi, Math.max(lo, v)); catatLangkah(`Asumsi ${key} = ${s[key]}`); hitung(); } }; };
    num('#s3-q', 'q', 1, 100); num('#s3-eb', 'effBedah', 0, 0.95); num('#s3-en', 'effN95', 0, 0.99);
    el.querySelector('#s3-uji').onclick = () => {
      const r = EPI.wellsRiley({ I: 1, q: 10, p: 0.48, t: 8, Q: 27 * 1 });
      el.querySelector('#s3-ujihasil').innerHTML = `Dosis = 1×10×0,48×8 / 27 = ${r.dosis.toFixed(3).replace('.', ',')} → P = 1 − e^(−${r.dosis.toFixed(3).replace('.', ',')}) = <b>${EPI.pct(r.P, 1)}</b> (≈ 0,76 ✔)`;
    };
    el.querySelector('#s3-kunci')?.addEventListener('click', kunci);
  }

  function kunci() {
    if (!tercapai || dikunci) return;
    dikunci = true;
    const jenis = new Set();
    if (hasil.ach.ventilasi > EPI.ACH_KOMPONEN.dasar) jenis.add('ventilasi');
    if (s.uvgi) jenis.add('UVGI');
    if (s.maskerSumber !== 'tidak' || s.maskerKontak !== 'tidak') jenis.add('masker');
    if (s.jam < 8) jenis.add('durasi');
    const skor = jenis.size >= 2 && (jenis.has('ventilasi') || jenis.has('UVGI')) ? 3 : 2;
    PG.catatInteraksi('A', { skor, benar: true, pilihan: { ...s, jendela: hasil.jendelaTerbuka, pintu: ruang.pintu.terbuka }, detail: { P: hasil.P, eACH: hasil.ach.eACH, jumlahLangkah: langkah.length, jenisIntervensi: [...jenis], langkah: langkah.slice(-30) } });
    UI.toast(skor === 3 ? '🏗️ Kombinasi pengendalian lingkungan + lainnya: sesuai hierarki pengendalian infeksi!' : 'Tercapai! Tips: kombinasikan kontrol lingkungan (ventilasi/UVGI) dengan masker untuk solusi lebih tangguh.', 'ok', 5500);
    ctx.selesai(skor);
    render();
  }

  function update(dt, t) {
    ruang.update(dt);
    if (s.exhaust) exhaust.baling.rotation.z += dt * 18;
    W.animasiManusia(indeks, t, dt);
    if (!pernahAwal) {
      pernahAwal = true;
      for (let i = 0; i < 500 * (UI.pref.kurangiGerak ? 0.3 : 1); i++) awan.spawn((Math.random() - 0.5) * 2.8, 0.3 + Math.random() * 2.2, (Math.random() - 0.5) * 2.8, 0, 0, 0, 1, 0xf97316);
    }
    if (Math.random() < dt * 0.3) { indeks.userData.manusia.batuk = 0.6; }
    // laju emisi ∝ q efektif; laju pembuangan ∝ eACH (waktu dipercepat)
    const faktor = UI.pref.kurangiGerak ? 0.3 : 1;
    spawnAkum += hasil.qe * 4 * faktor * dt;
    const mulut = indeks.localToWorld(indeks.userData.manusia.mulut.clone()); const lok = ruang.group.worldToLocal(mulut);
    while (spawnAkum >= 1) { spawnAkum -= 1; awan.spawn(lok.x, lok.y, lok.z, (Math.random() - 0.2) * 0.6, (Math.random() - 0.3) * 0.3, (Math.random() - 0.2) * 0.6, 1, 0xf97316); }
    const bukaan = ruang.bukaan();
    if (s.exhaust) bukaan.push(exhaust.group.position.clone());
    const laju = hasil.ach.ventilasi * 0.1 * dt;
    const lajuUV = s.uvgi ? EPI.ACH_KOMPONEN.uvgi * 0.1 * dt * 2.5 : 0;
    const hx = L / 2 - 0.1, hz = Wd / 2 - 0.1;
    awan.update(dt, (i, o) => {
      const p = awan.pos, v = awan.vel;
      if (awan.keluar[i]) {
        if (awan.umur[i] > 6) return false;
        const tgt = bukaan[awan.keluar[i] - 1];
        if (!tgt) return false;
        const dx = tgt.x - p[o], dy = tgt.y - p[o + 1], dz = tgt.z - p[o + 2]; const d = Math.hypot(dx, dy, dz);
        if (d < 0.15) return false;
        v[o] = (dx / d) * 1.8; v[o + 1] = (dy / d) * 1.8; v[o + 2] = (dz / d) * 1.8;
        return true;
      }
      v[o] += (Math.random() - 0.5) * 0.6 * dt; v[o + 1] += (Math.random() - 0.5) * 0.4 * dt; v[o + 2] += (Math.random() - 0.5) * 0.6 * dt;
      v[o] *= 0.99; v[o + 1] *= 0.99; v[o + 2] *= 0.99;
      if (p[o] < -hx || p[o] > hx) { v[o] *= -1; p[o] = Math.max(-hx, Math.min(hx, p[o])); }
      if (p[o + 2] < -hz || p[o + 2] > hz) { v[o + 2] *= -1; p[o + 2] = Math.max(-hz, Math.min(hz, p[o + 2])); }
      if (p[o + 1] < 0.1 || p[o + 1] > H - 0.05) { v[o + 1] *= -1; p[o + 1] = Math.max(0.1, Math.min(H - 0.05, p[o + 1])); }
      if (lajuUV && p[o + 1] > 2.1 && Math.random() < lajuUV * 4) { awan.col.set([0.75, 0.5, 1], o); return false; }
      if (Math.random() < laju) {
        if (bukaan.length) { awan.keluar[i] = 1 + Math.floor(Math.random() * bukaan.length); awan.umur[i] = 0; awan.col.set([0.4, 0.75, 1], o); }
        else return false; // kebocoran alami
      }
      return true;
    });
  }

  return {
    build, update,
    petunjuk: 'Q (ventilasi) ada di penyebut rumus. Buka kedua jendela & pintu, nyalakan exhaust, lalu kombinasikan dengan masker bedah pada kasus indeks.',
    masuk() { render(); UI.narasi('Stasiun 3, Lab Ventilasi. Tantangan: turunkan risiko di bawah lima persen tanpa mengusir penghuni.'); },
  };
}
