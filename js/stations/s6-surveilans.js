// =====================================================================
// Stasiun 6 — Dashboard Surveilans TB Indonesia
// Ruang kontrol 3D: layar besar bertekstur canvas (grafik Chart.js),
// cascade of care 3D yang dapat diketuk (peran sistem informasi),
// mini-kuis kebocoran terbesar.
// =====================================================================
import { DATA_TB } from '../data-tb.js';

export function buat(ctx) {
  const { THREE, W, UI, PG } = ctx;
  const el = ctx.el;
  let layar, layarCtx, layarTex, batang = [], dipilih = null, dilihat = new Set(), salah = 0, selesai = false;

  function build(g) {
    const ruang = new THREE.Group(); g.add(ruang);
    const lantai = new THREE.Mesh(new THREE.BoxGeometry(9, 0.05, 6), W.mat(0x1e293b)); lantai.position.set(0, 0.23, -0.5); ruang.add(lantai);
    const dinding = new THREE.Mesh(new THREE.BoxGeometry(9, 4.2, 0.2), W.mat(0x0f172a)); dinding.position.set(0, 2.3, -3.5); ruang.add(dinding);
    const c = document.createElement('canvas'); c.width = 1600; c.height = 820; layarCtx = c.getContext('2d');
    layarTex = new THREE.CanvasTexture(c); layarTex.colorSpace = THREE.SRGBColorSpace;
    layar = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 3.9), new THREE.MeshBasicMaterial({ map: layarTex }));
    layar.position.set(0, 2.4, -3.38); ruang.add(layar);
    W.jadikanInteraktif(layar, () => UI.toast('📺 Semua angka mencantumkan sumber & tahun. Data dapat diperbarui dosen di js/data-tb.js'), 'Layar surveilans');
    // meja operator
    const meja = new THREE.Group(); meja.position.set(4.6, 0, 0.6); meja.rotation.y = -Math.PI / 2.4; ruang.add(meja);
    const atasMeja = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 0.8), W.mat(0x334155)); atasMeja.position.y = 0.6; meja.add(atasMeja);
    for (let i = -1; i <= 1; i++) { const mon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 0.05), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })); mon.position.set(i * 0.75, 1.25, -0.15); mon.rotation.x = -0.15; meja.add(mon); }
    // cascade 3D
    const n = DATA_TB.cascade.length;
    DATA_TB.cascade.forEach((tahap, i) => {
      const h = (tahap.nilai / 100) * 2.2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.75, h, 0.6), W.mat(i === 0 ? 0x64748b : 0x0d9488, { emissive: 0x000000 }));
      b.position.set((i - (n - 1) / 2) * 1.05, 0.25 + h / 2, -1.2); ruang.add(b);
      const lbl = W.labelSprite(`${tahap.nilai}`, { skala: 0.26 }); lbl.position.set(b.position.x, 0.25 + h + 0.25, -1.2); ruang.add(lbl);
      const lbl2 = W.labelSprite(tahap.label, { skala: 0.15, font: 34 }); lbl2.position.set(b.position.x, 0.5, -0.8); ruang.add(lbl2);
      W.jadikanInteraktif(b, () => pilihTahap(i), `Tahap: ${tahap.label}`);
      batang.push(b);
    });
    gambarLayar();
    ctx.tulisPapan('Stasiun 6 · Dashboard Surveilans', 'Ketuk setiap batang "cascade of care" untuk melihat peran sistem informasi (SITB). Lalu jawab: di tahap mana kebocoran terbesar?');
  }

  function gambarLayar() {
    const g = layarCtx, Wc = 1600, Hc = 820;
    g.fillStyle = '#020617'; g.fillRect(0, 0, Wc, Hc);
    g.fillStyle = '#14b8a6'; g.fillRect(0, 0, Wc, 10);
    g.fillStyle = '#fff'; g.font = "800 46px 'Plus Jakarta Sans', sans-serif"; g.fillText('📡 Dashboard Surveilans TB Indonesia', 40, 74);
    g.font = "500 24px 'Plus Jakarta Sans', sans-serif"; g.fillStyle = '#94a3b8'; g.fillText(`Data diperbarui: ${DATA_TB.diperbarui} · sumber tercantum per angka`, 40, 112);
    // grafik tren via Chart.js (offscreen) → disalin ke tekstur
    const off = document.createElement('canvas'); off.width = 780; off.height = 520;
    const gambarFakta = () => {
      let y = 170; const x0 = 860;
      g.font = "700 30px 'Plus Jakarta Sans', sans-serif"; g.fillStyle = '#5eead4'; g.fillText('Fakta kunci', x0, 160); y = 210;
      [...DATA_TB.indonesia, ...DATA_TB.global].slice(0, 9).forEach((d) => {
        g.font = "700 27px 'JetBrains Mono', monospace"; g.fillStyle = '#fb923c'; g.fillText(d.nilai, x0, y);
        g.font = "500 21px 'Plus Jakarta Sans', sans-serif"; g.fillStyle = '#e2e8f0'; g.fillText(`${d.label}`, x0, y + 26);
        g.fillStyle = '#64748b'; g.font = "400 17px 'Plus Jakarta Sans', sans-serif"; g.fillText(`${d.sumber} · data ${d.tahunData}`, x0, y + 47);
        y += 68;
      });
    };
    try {
      if (!window.Chart) throw new Error('Chart.js tidak tersedia');
      const ch = new window.Chart(off, {
        type: 'line',
        data: { labels: DATA_TB.trenInsidens.tahun, datasets: [
          { label: 'Insidens TB Indonesia /100.000', data: DATA_TB.trenInsidens.nilai, borderColor: '#f97316', backgroundColor: 'rgba(249,115,22,.2)', fill: true, borderWidth: 4, pointRadius: 5, tension: 0.3 },
          { label: 'Target 2030 (65)', data: DATA_TB.trenInsidens.tahun.map(() => 65), borderColor: '#16a34a', borderWidth: 3, pointRadius: 0, borderDash: [10, 6] },
        ] },
        options: { responsive: false, animation: false, devicePixelRatio: 1, plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 18 } } } },
          scales: { x: { ticks: { color: '#cbd5e1', font: { size: 16 } }, grid: { color: 'rgba(148,163,184,.2)' } }, y: { beginAtZero: true, max: 450, ticks: { color: '#cbd5e1', font: { size: 16 } }, grid: { color: 'rgba(148,163,184,.2)' } } } },
      });
      g.drawImage(off, 40, 150);
      ch.destroy();
    } catch (e) {
      // fallback gambar manual
      const d = DATA_TB.trenInsidens; g.strokeStyle = '#f97316'; g.lineWidth = 5; g.beginPath();
      d.nilai.forEach((v, i) => { const x = 80 + i * 110, y = 650 - v; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
    }
    g.font = "400 18px 'Plus Jakarta Sans', sans-serif"; g.fillStyle = '#64748b'; g.fillText(`Tren: ${DATA_TB.trenInsidens.sumber}`, 40, 700);
    gambarFakta();
    g.fillStyle = '#94a3b8'; g.font = "500 20px 'Plus Jakarta Sans', sans-serif";
    g.fillText('Catatan: angka estimasi dapat berbeda antarsumber/metode. Verifikasi ke rilis WHO & Kemenkes terbaru.', 40, 790);
    layarTex.needsUpdate = true;
  }

  function pilihTahap(i) {
    dipilih = i; dilihat.add(i);
    batang.forEach((b, k) => { b.material.emissive.set(k === i ? 0xf97316 : 0x000000); b.material.emissiveIntensity = 0.6; });
    const t = DATA_TB.cascade[i];
    ctx.tulisPapan(`${t.label}: ${t.nilai}`, t.si, { kecil: true });
    PG.catat('s6_tahap', { tahap: t.id });
    render();
  }

  function render() {
    const cas = DATA_TB.cascade;
    const kebocoran = cas.slice(1).map((t, i) => ({ dari: cas[i].label, ke: t.label, bocor: cas[i].nilai - t.nilai }));
    const opsi = [
      { id: 0, teks: 'Estimasi kasus → ternotifikasi di SITB (kasus belum ditemukan/dilaporkan)' },
      { id: 1, teks: 'Ternotifikasi → mulai pengobatan' },
      { id: 2, teks: 'Mulai pengobatan → sembuh/lengkap' },
      { id: 3, teks: 'Terdiagnosis → ternotifikasi' },
    ];
    el.innerHTML = `
      <div class="tabel-wrap"><table><tr><th>Indikator</th><th>Nilai</th><th>Sumber · tahun data</th></tr>
      ${[...DATA_TB.indonesia, ...DATA_TB.global].map((d) => `<tr><td>${UI.esc(d.label)}${d.catatan ? `<br><span class="kecil">ⓘ ${UI.esc(d.catatan)}</span>` : ''}</td><td class="mono">${UI.esc(d.nilai)}</td><td class="kecil">${UI.esc(d.sumber)} · ${d.tahunData}</td></tr>`).join('')}</table></div>
      <div class="kartu"><h4>💻 Sudut Informatika Kesehatan: cascade of care</h4>
      <p class="kecil">Per 100 estimasi kasus (ilustrasi pedagogis berbasis angka program). Ketuk batang di 3D atau tombol di bawah.</p>
      <div class="baris">${cas.map((t, i) => `<button class="btn btn-kecil ${dipilih === i ? '' : 'btn-ghost'}" data-c="${i}">${dilihat.has(i) ? '✔ ' : ''}${UI.esc(t.label)} (${t.nilai})</button>`).join('')}</div>
      ${dipilih !== null ? `<div class="info"><b>${UI.esc(cas[dipilih].label)}</b>: ${UI.esc(cas[dipilih].si)}${dipilih > 0 ? `<br><span class="kecil">Kebocoran dari tahap sebelumnya: <b>${cas[dipilih - 1].nilai - cas[dipilih].nilai}</b> per 100.</span>` : ''}</div>` : ''}
      <div class="kecil">Kebocoran antartahap: ${kebocoran.map((k) => `${k.bocor}`).join(' · ')}</div></div>
      <div class="kartu"><h4>❓ Di tahap mana kebocoran terbesar (kumulatif) terjadi?</h4>
      ${dilihat.size < 3 ? `<div class="kecil">Lihat minimal 3 tahap dulu (${dilihat.size}/3).</div>` : selesai ? `<div class="sukses">✅ Tepat. Sekitar 20 dari 100 estimasi kasus belum ternotifikasi ("missing cases"). Ini alasan skrining aktif dengan rontgen, wajib lapor fasyankes swasta, dan interoperabilitas SITB sangat penting.</div>` : opsi.map((o) => `<button class="btn-opsi" data-o="${o.id}">${UI.esc(o.teks)}</button>`).join('')}
      <div id="s6-umpan"></div></div>`;
    UI.$$('[data-c]', el).forEach((b) => { b.onclick = () => pilihTahap(+b.dataset.c); });
    UI.$$('[data-o]', el).forEach((b) => {
      b.onclick = () => {
        if (+b.dataset.o === 0) {
          selesai = true; UI.sfx.ding();
          const skor = salah === 0 ? 3 : salah === 1 ? 2 : 1;
          PG.catat('s6_kuis', { benar: true, salah });
          ctx.selesai(skor); render();
        } else {
          salah++; b.classList.add('salah'); b.disabled = true; UI.sfx.salah();
          el.querySelector('#s6-umpan').innerHTML = '<p class="kecil">❌ Hitung selisih kumulatif dari estimasi hingga ternotifikasi, lalu bandingkan dengan selisih tahap lain.</p>';
          PG.tambahMiskonsepsi('Mengira kebocoran terbesar cascade TB ada di tahap pengobatan, bukan penemuan kasus');
        }
      };
    });
  }

  return {
    build, petunjuk: 'jumlahkan kebocoran dari "Estimasi kasus" sampai "Ternotifikasi", lalu bandingkan dengan tahap lain.',
    update(dt, t) { batang.forEach((b, i) => { if (i === dipilih) b.scale.x = b.scale.z = 1 + Math.sin(t * 4) * 0.05; else b.scale.x = b.scale.z = 1; }); },
    masuk() { render(); UI.narasi('Stasiun 6, ruang kontrol surveilans. Ketuk setiap tahap cascade of care.'); },
  };
}
