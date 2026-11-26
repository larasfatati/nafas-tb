// =====================================================================
// NAFAS-TB · js/dosen.js — Rekap hasil mahasiswa
// Sumber: (1) localStorage perangkat ini, (2) impor banyak file JSON.
// Tampilan: tabel rekap, rata-rata per interaksi, miskonsepsi tersering
// (grafik batang Chart.js), ekspor CSV.
// =====================================================================
import * as UI from './ui.js';
import * as PG from './progress.js';

const $ = UI.$;
UI.initShell({ halaman: 'dosen', konteks: () => ({ halaman: 'Rekap Dosen' }) });

let data = [];
let chartInt = null, chartMis = null;

function kunci(d) { return `${d.identitas?.nim || ''}|${d.identitas?.nama || ''}|${d.mulai || ''}`; }
function tambah(list, sumber) {
  let baru = 0;
  for (const d of list) {
    if (!d || d.aplikasi !== 'NAFAS-TB' || !d.identitas) continue;
    const k = kunci(d); const i = data.findIndex((x) => kunci(x) === k);
    const item = { ...d, _sumber: sumber, ringkasan: d.ringkasan || hitungRingkasan(d) };
    if (i >= 0) data[i] = item; else { data.push(item); baru++; }
  }
  return baru;
}
function hitungRingkasan(d) {
  const pre = d.pretest ? d.pretest.skor / d.pretest.maks : null, post = d.posttest ? d.posttest.skor / d.posttest.maks : null;
  const nGain = pre !== null && post !== null ? (pre >= 1 ? 0 : (post - pre) / (1 - pre)) : null;
  const rub = d.rubrikAI?.length ? d.rubrikAI.reduce((a, b) => a + b.skor, 0) / d.rubrikAI.length : null;
  const si = Object.values(d.interaksi || {}).reduce((a, b) => a + b.skor, 0);
  return { pre, post, nGain, rubrik: rub, skorInteraksi: si, total: (d.pretest?.skor || 0) + si + (d.posttest?.skor || 0) + (rub ? Math.round(rub) : 0), maks: 26, durasiMenit: (d.detikAktif || 0) / 60 };
}

const rata = (arr) => { const v = arr.filter((x) => x !== null && x !== undefined && Number.isFinite(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const f1 = (x, d = 1) => (x === null ? '–' : x.toFixed(d).replace('.', ','));

function render() {
  $('#jumlah').textContent = data.length;
  if (!data.length) {
    $('#tabel').innerHTML = '<p class="kecil">Belum ada data. Impor file JSON hasil mahasiswa atau muat dari perangkat ini.</p>';
    $('#ringkas').innerHTML = ''; chartInt?.destroy(); chartMis?.destroy(); chartInt = chartMis = null; return;
  }
  const kode = ['A', 'B', 'C', 'D', 'E'];
  $('#tabel').innerHTML = `<div class="tabel-wrap"><table>
    <tr><th>#</th><th>Nama</th><th>NIM</th><th>Kelas</th><th>Pre</th><th>Post</th><th>N-gain</th>${kode.map((k) => `<th>${k}</th>`).join('')}<th>Rubrik AI</th><th>Total</th><th>Durasi</th><th>Stasiun</th><th>Badge</th><th></th></tr>
    ${data.map((d, i) => {
      const r = d.ringkasan; const st = Object.values(d.stasiun || {}).filter((s) => s.status === 'selesai').length;
      return `<tr><td>${i + 1}</td><td>${UI.esc(d.identitas.nama)}</td><td class="mono">${UI.esc(d.identitas.nim)}</td><td>${UI.esc(d.identitas.kelas)}</td>
        <td class="mono">${d.pretest ? `${d.pretest.skor}/${d.pretest.maks}` : '–'}</td><td class="mono">${d.posttest ? `${d.posttest.skor}/${d.posttest.maks}` : '–'}</td><td class="mono">${f1(r.nGain, 2)}</td>
        ${kode.map((k) => `<td class="mono">${d.interaksi?.[k] ? d.interaksi[k].skor : '–'}</td>`).join('')}
        <td class="mono">${f1(r.rubrik)}</td><td class="mono"><b>${r.total}</b>/${r.maks}</td><td class="mono">${f1(r.durasiMenit)}′</td><td class="mono">${st}/7</td><td>${(d.badge || []).length}🏅</td>
        <td><button class="btn btn-ghost btn-kecil" data-detail="${i}">🔍</button></td></tr>`;
    }).join('')}</table></div>`;
  UI.$$('[data-detail]').forEach((b) => { b.onclick = () => detail(data[+b.dataset.detail]); });

  const rInt = kode.map((k) => rata(data.map((d) => d.interaksi?.[k]?.skor)));
  const nG = rata(data.map((d) => d.ringkasan.nGain));
  const dur = rata(data.map((d) => d.ringkasan.durasiMenit));
  const tamat = data.filter((d) => d.selesai).length;
  $('#ringkas').innerHTML = `<div class="grid3">
    <div class="stat"><b>${data.length}</b><span>mahasiswa</span></div>
    <div class="stat"><b>${f1(nG, 2)}</b><span>rata-rata N-gain</span></div>
    <div class="stat"><b>${f1(dur)}′</b><span>rata-rata durasi misi</span></div>
    <div class="stat"><b>${f1(rata(data.map((d) => d.ringkasan.pre * 100)), 0)}%</b><span>rata-rata pre-test</span></div>
    <div class="stat"><b>${f1(rata(data.map((d) => d.ringkasan.post * 100)), 0)}%</b><span>rata-rata post-test</span></div>
    <div class="stat"><b>${tamat}/${data.length}</b><span>menamatkan misi</span></div></div>
    <p class="kecil">${kode.map((k, i) => `${k} = ${PG.INTERAKSI[k]}: <b>${f1(rInt[i], 2)}</b>/3`).join(' · ')}</p>`;

  // grafik rata-rata per interaksi
  chartInt?.destroy();
  chartInt = new window.Chart($('#chart-int'), {
    type: 'bar',
    data: { labels: kode.map((k) => `${k}`), datasets: [{ label: 'Rata-rata skor (0–3)', data: rInt.map((x) => x ?? 0), backgroundColor: ['#0d9488', '#0ea5e9', '#f97316', '#a855f7', '#16a34a'] }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { title: (c) => PG.INTERAKSI[kode[c[0].dataIndex]] } } },
      scales: { y: { min: 0, max: 3, ticks: { color: '#cbd5e1' }, grid: { color: 'rgba(148,163,184,.2)' } }, x: { ticks: { color: '#cbd5e1' }, grid: { display: false } } } },
  });
  // miskonsepsi tersering
  const hit = {};
  data.forEach((d) => (d.miskonsepsi || []).forEach((m) => { const k = m.length > 70 ? `${m.slice(0, 68)}…` : m; hit[k] = (hit[k] || 0) + 1; }));
  const top = Object.entries(hit).sort((a, b) => b[1] - a[1]).slice(0, 10);
  chartMis?.destroy();
  $('#mis-kosong').style.display = top.length ? 'none' : 'block';
  chartMis = new window.Chart($('#chart-mis'), {
    type: 'bar',
    data: { labels: top.map(([k]) => k), datasets: [{ label: 'Jumlah mahasiswa', data: top.map(([, v]) => v), backgroundColor: '#f97316' }] },
    options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, ticks: { color: '#cbd5e1', precision: 0 }, grid: { color: 'rgba(148,163,184,.2)' } }, y: { ticks: { color: '#e2e8f0', font: { size: 11 } }, grid: { display: false } } } },
  });
}

function detail(d) {
  UI.modal(`<h2>🔍 ${UI.esc(d.identitas.nama)} <span class="kecil">(${UI.esc(d.identitas.nim)})</span></h2>
    <h4>Interaksi</h4><table>${Object.values(d.interaksi || {}).map((x) => `<tr><td>${x.kode}</td><td>${UI.esc(x.nama || '')}</td><td class="mono">${x.skor}/3</td><td class="kecil">${x.percobaan || 1}× · ${new Date(x.waktu).toLocaleString('id-ID')}</td></tr>`).join('')}</table>
    <h4>Rubrik AI</h4>${(d.rubrikAI || []).map((r) => `<div class="kartu kecil"><b>${r.skor}/3</b> ${r.sumber === 'ai' ? '🤖' : '📦'} · "${UI.esc(r.alasan || '')}"<br>${UI.esc(r.umpan_balik || '')}</div>`).join('') || '<p class="kecil">–</p>'}
    <h4>Miskonsepsi</h4><div class="kecil">${(d.miskonsepsi || []).map((m) => `• ${UI.esc(m)}`).join('<br>') || '–'}</div>
    <h4>Refleksi</h4><p class="kecil">${UI.esc(d.refleksi || '–')}</p>
    <h4>Waktu per stasiun</h4><div class="kecil">${Object.entries(d.stasiun || {}).map(([k, s]) => `S${k}: ${Math.round(s.detik / 6) / 10}′ (${s.status})`).join(' · ')}</div>
    <h4>Log (20 terakhir)</h4><div class="kecil mono" style="max-height:180px;overflow:auto">${(d.log || []).slice(-20).map((l) => `${l.detik}s ${UI.esc(l.jenis)}`).join('<br>')}</div>`, { lebar: 720 });
}

function eksporCSV() {
  if (!data.length) { UI.toast('Belum ada data untuk diekspor.', 'warn'); return; }
  const kolom = ['nama', 'nim', 'kelas', 'pre', 'post', 'n_gain', 'A', 'B', 'C', 'D', 'E', 'rubrik_ai', 'total', 'durasi_menit', 'stasiun_selesai', 'badge', 'miskonsepsi', 'refleksi'];
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const baris = data.map((d) => {
    const r = d.ringkasan;
    return [d.identitas.nama, d.identitas.nim, d.identitas.kelas, d.pretest?.skor, d.posttest?.skor, r.nGain?.toFixed(3), ...['A', 'B', 'C', 'D', 'E'].map((k) => d.interaksi?.[k]?.skor), r.rubrik?.toFixed(2), r.total, r.durasiMenit?.toFixed(1),
      Object.values(d.stasiun || {}).filter((s) => s.status === 'selesai').length, (d.badge || []).join('; '), (d.miskonsepsi || []).join('; '), d.refleksi].map(q).join(',');
  });
  const blob = new Blob([`﻿${kolom.join(',')}\n${baris.join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `rekap_NAFAS-TB_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

$('#file').onchange = async (e) => {
  let ok = 0, gagal = 0;
  for (const f of e.target.files) {
    try { const j = JSON.parse(await f.text()); ok += tambah(Array.isArray(j) ? j : [j], f.name); } catch { gagal++; }
  }
  UI.toast(`📥 ${ok} hasil baru diimpor${gagal ? `, ${gagal} file gagal dibaca` : ''}.`, gagal ? 'warn' : 'ok');
  e.target.value = ''; render();
};
$('#btn-lokal').onclick = () => {
  const n = tambah(PG.daftarLokal(), 'perangkat ini');
  const kini = PG.eksporObjek(); const n2 = kini.identitas?.nama ? tambah([kini], 'sesi aktif') : 0;
  UI.toast(`💾 ${n + n2} hasil dimuat dari perangkat ini.`, 'ok'); render();
};
$('#btn-csv').onclick = eksporCSV;
$('#btn-kosong').onclick = () => { data = []; render(); };
const drop = $('#drop');
drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = async (e) => { e.preventDefault(); drop.classList.remove('over'); const dt = new DataTransfer(); [...e.dataTransfer.files].forEach((f) => dt.items.add(f)); $('#file').files = dt.files; $('#file').dispatchEvent(new Event('change')); };
render();
