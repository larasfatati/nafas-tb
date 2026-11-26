// =====================================================================
// Stasiun 2 — Patogenesis: Inhalasi → Granuloma (Interaksi B)
// Ketuk paru untuk maju tahap. Lalu prediksi nasib granuloma untuk
// 3 profil pejamu acak.
// =====================================================================
import { PROFIL_PEJAMU } from '../scenario-bank.js';

export function buat(ctx) {
  const { THREE, W, UI, PG } = ctx;
  const el = ctx.el;
  let model, tahap = 0, mulai = false;
  let profil = [], idx = 0, jawaban = [], fase = 'tahap'; // tahap | prediksi | hasil | selesai
  let tombolGrup;

  function build(g) {
    model = W.buatModelParu(1.35);
    model.root.position.set(0, 0.3, 0);
    g.add(model.root);
    const alas = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 0.3, 16), W.mat(0x334155)); alas.position.y = 0.25; g.add(alas);
    W.jadikanInteraktif(model.root, () => { if (fase === 'tahap') maju(); }, 'Ketuk: tahap berikutnya');
    model.setTahap(0);
    tombolGrup = new THREE.Group(); tombolGrup.position.set(0, 3.6, 1.2); tombolGrup.visible = false; g.add(tombolGrup);
    const bt = W.tombol3D('🛡️ Granuloma bertahan', () => prediksi('bertahan'), { lebar: 1.9, warna: '#16a34a' }); bt.position.x = -1.05; tombolGrup.add(bt);
    const bp = W.tombol3D('💥 Granuloma pecah', () => prediksi('pecah'), { lebar: 1.9, warna: '#dc2626' }); bp.position.x = 1.05; tombolGrup.add(bp);
    ctx.tulisPapan('Stasiun 2 · Patogenesis', 'Ketuk model paru untuk mengikuti perjalanan basil: inhalasi → makrofag → granuloma → laten atau aktif.');
  }

  function maju() {
    if (!mulai) { mulai = true; tahap = 0; }
    else if (tahap < model.TAHAP.length - 1) tahap++;
    const T = model.setTahap(tahap);
    ctx.tulisPapan(`${tahap + 1}. ${T.judul}`, T.isi, { kecil: true });
    UI.narasi(`${T.judul}. ${T.isi}`);
    PG.catat('s2_tahap', { tahap });
    if (tahap === model.TAHAP.length - 1) {
      fase = 'prediksi';
      profil = [...PROFIL_PEJAMU].sort(() => Math.random() - 0.5);
      // pastikan variasi: minimal satu "bertahan" dan satu "pecah"
      const bertahan = profil.find((p) => p.jawaban === 'bertahan'), pecah = profil.filter((p) => p.jawaban === 'pecah');
      profil = [bertahan, pecah[0], pecah[1]].sort(() => Math.random() - 0.5);
      idx = 0; jawaban = [];
      tombolGrup.visible = true;
    }
    render();
  }

  function prediksi(pilihan) {
    if (fase !== 'prediksi') return;
    const p = profil[idx];
    const benar = pilihan === p.jawaban;
    jawaban.push({ profil: p.id, pilihan, benar });
    if (benar) UI.sfx.ding(); else { UI.sfx.salah(); PG.tambahMiskonsepsi(`Salah memprediksi progresi pada profil: ${p.label}`); }
    model.setTahap(4); model.setHasil(p.jawaban);
    ctx.tulisPapan(p.jawaban === 'pecah' ? '💥 Reaktivasi → TB aktif' : '🛡️ Granuloma terkendali', p.faktor, { kecil: true });
    fase = 'hasil'; tombolGrup.visible = false;
    PG.catat('s2_prediksi', { profil: p.id, pilihan, benar });
    render(benar);
  }
  function berikut() {
    idx++;
    if (idx >= profil.length) {
      fase = 'selesai';
      const skor = jawaban.filter((j) => j.benar).length;
      PG.catatInteraksi('B', { skor, benar: skor === 3, pilihan: jawaban, detail: { jumlah: 3 } });
      ctx.selesai(skor);
      render(); return;
    }
    model.setHasil(null); model.setTahap(4);
    fase = 'prediksi'; tombolGrup.visible = true;
    render();
  }

  function render(benarTerakhir) {
    const T = model.TAHAP[tahap];
    let html = `<div class="tahap">${model.TAHAP.map((_, i) => `<i class="${mulai && i <= tahap ? 'on' : ''}"></i>`).join('')}</div>`;
    if (fase === 'tahap') {
      html += mulai ? `<h3>${tahap + 1}. ${T.judul}</h3><p>${T.isi}</p>` : '<p>👆 <b>Ketuk model paru</b> untuk memulai perjalanan basil dari udara ke alveolus.</p>';
      html += `<button class="btn" id="s2-lanjut">${mulai ? 'Tahap berikutnya ➜' : '▶️ Mulai'}</button>`;
    } else if (fase === 'prediksi' || fase === 'hasil') {
      const p = profil[idx];
      html += `<h3>🎯 Interaksi B · Prediksi progresi (${idx + 1}/3)</h3>
        <p class="kecil">Granuloma sudah terbentuk. Berdasarkan profil pejamu, apa yang paling mungkin terjadi?</p>
        <div class="kartu"><div style="font-size:2rem">${p.ikon}</div><b>${UI.esc(p.label)}</b></div>`;
      if (fase === 'prediksi') {
        html += `<div class="grid2"><button class="btn" style="background:#16a34a" data-p="bertahan">🛡️ Bertahan<br><span class="kecil" style="color:#fff">(infeksi laten terkendali)</span></button>
          <button class="btn btn-merah" data-p="pecah">💥 Pecah<br><span class="kecil" style="color:#fff">(risiko tinggi TB aktif)</span></button></div>`;
      } else {
        html += `<div class="${benarTerakhir ? 'sukses' : 'peringatan'}">${benarTerakhir ? '✅ Prediksi tepat!' : '❌ Belum tepat.'} <b>${p.jawaban === 'pecah' ? 'Risiko tinggi progresi ke TB aktif.' : 'Cenderung terkendali (ILTB).'}</b><br>${UI.esc(p.faktor)}</div>
          <button class="btn" id="s2-next">${idx < 2 ? 'Profil berikutnya ➜' : 'Lihat skor ✔'}</button>`;
      }
      html += '<p class="kecil">Catatan: "pecah" berarti risiko progresi jauh lebih tinggi, bukan kepastian. Pada orang sehat, risiko seumur hidup ±5–10%.</p>';
    } else {
      const skor = jawaban.filter((j) => j.benar).length;
      html += `<div class="sukses"><h3>Interaksi B selesai: ${skor}/3 tepat</h3>Faktor yang melemahkan imunitas seluler (HIV, usia balita, DM, malnutrisi, rokok, obat imunosupresan) meningkatkan risiko reaktivasi. Karena itu mereka menjadi prioritas investigasi kontak & TPT, yang akan Anda praktikkan di Stasiun 4.</div>
        <button class="btn btn-ghost" id="s2-ulang">🔁 Ulangi dengan profil lain</button>`;
    }
    el.innerHTML = html;
    el.querySelector('#s2-lanjut')?.addEventListener('click', maju);
    el.querySelector('#s2-next')?.addEventListener('click', berikut);
    el.querySelector('#s2-ulang')?.addEventListener('click', () => { tahap = model.TAHAP.length - 2; fase = 'tahap'; model.setHasil(null); maju(); });
    UI.$$('[data-p]', el).forEach((b) => { b.onclick = () => prediksi(b.dataset.p); });
  }

  return {
    build, petunjuk: 'ketuk model paru hingga tahap 6, lalu pikirkan apakah profil pejamu melemahkan imunitas seluler (sel T).',
    update(dt, t) { model.update(dt, t); model.root.rotation.y = Math.sin(t * 0.3) * 0.4; },
    masuk() { render(); if (!mulai) UI.narasi('Stasiun 2. Ketuk model paru untuk mengikuti perjalanan basil.'); },
  };
}
