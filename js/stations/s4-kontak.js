// =====================================================================
// Stasiun 4 — Investigasi Kontak (Interaksi C)
// Skenario dari GenAI (atau bank offline) → DIRENDER menjadi ruangan
// 3D: ukuran ruang, jendela, figur kontak (tinggi sesuai usia), ikon
// faktor risiko. Mahasiswa memilah kontak ke 3 keranjang, memilih
// tindakan, menulis alasan → dinilai GenAI (rubrik 0–3).
// =====================================================================
import { TINDAKAN } from '../ai.js';

const IKON_SETTING = { rumah: '🏠', kos: '🛏️', pesantren: '🕌', lapas: '🔒', kelas: '🏫', angkot: '🚐', puskesmas: '🏥', pabrik: '🏭' };
function ikonFaktor(f) {
  const t = f.toLowerCase();
  if (/hiv|odhiv/.test(t)) return '🧬'; if (/diabetes|dm/.test(t)) return '🩸'; if (/balita|bayi/.test(t)) return '👶';
  if (/gizi|malnutrisi/.test(t)) return '🍚'; if (/rokok|perokok/.test(t)) return '🚬'; if (/lansia/.test(t)) return '👴';
  if (/hamil|kehamilan/.test(t)) return '🤰'; if (/tnf|steroid|imuno/.test(t)) return '💊'; return '⚠️';
}
const KERANJANG = [
  { id: 'tinggi', label: '🔴 Prioritas Tinggi', warna: 0xdc2626 },
  { id: 'sedang', label: '🟠 Prioritas Sedang', warna: 0xf97316 },
  { id: 'pantau', label: '⚪ Pemantauan', warna: 0x94a3b8 },
];

export function buat(ctx) {
  const { THREE, W, UI, PG, AI } = ctx;
  const el = ctx.el;
  let root, sk = null, memuat = false, alokasi = {}, tindakan = {}, dipilih = null, hasilNilai = null, figur = {}, labelDibuat = [], ruangObj = null;
  let jumlahSkenario = 0;

  function build(g) {
    root = new THREE.Group(); g.add(root);
    ctx.tulisPapan('Stasiun 4 · Investigasi Kontak', 'Ibu Fatati menyiapkan kasus baru dari lapangan. Klik setiap figur untuk membuka kartu kontak, lalu tentukan prioritasnya.');
  }

  async function muatSkenario() {
    if (memuat) return;
    memuat = true;
    el.innerHTML = UI.spinner('Ibu Fatati sedang menyusun kasus dari lapangan… 🗺️');
    sk = await AI.buatSkenario();
    jumlahSkenario++;
    alokasi = {}; tindakan = {}; dipilih = null; hasilNilai = null;
    memuat = false;
    renderRuang();
    PG.catat('s4_skenario', { judul: sk.judul, setting: sk.setting, sumber: sk.sumber });
    ctx.tulisPapan(`${IKON_SETTING[sk.setting] || '📍'} ${sk.judul}`, `${sk.narasi}\n\nKasus indeks: ${sk.kasus_indeks.nama} (${sk.kasus_indeks.usia} th) · ${sk.kasus_indeks.hasil_lab}${sk.kasus_indeks.kavitas ? ' · kavitas' : ''} · batuk ${sk.kasus_indeks.lama_batuk_minggu} minggu`, { kecil: true });
    UI.narasi(`Kasus baru: ${sk.judul}. ${sk.narasi}`);
    render();
  }

  function bersihkanRuang() {
    labelDibuat.forEach((l) => ctx.hapusLabel(l)); labelDibuat = [];
    W.hapusInteraktif(root);
    while (root.children.length) root.remove(root.children[0]);
    figur = {};
  }

  function renderRuang() {
    bersihkanRuang();
    const r = sk.ruang;
    const skala = Math.min(1, 7 / r.panjang_m, 6 / r.lebar_m);
    const tinggi = Math.min(r.tinggi_m, 3.2);
    const L = r.panjang_m * skala, Wd = r.lebar_m * skala;
    ruangObj = W.buatRuangan({ panjang: Math.max(L, 2.2), lebar: Math.max(Wd, 1.8), tinggi: Math.max(tinggi, 1.6), jendela: r.jumlah_jendela, terbuka: r.jendela_terbuka, pintu: sk.setting !== 'angkot' });
    ruangObj.group.position.set(0, 0.2, -0.3);
    root.add(ruangObj.group);
    ruangObj.jendela.forEach((j, i) => W.jadikanInteraktif(j.kusen, () => UI.toast(`🪟 Jendela ${i + 1} ${j.terbuka ? 'terbuka' : 'tertutup'} (data skenario). ACH ruang ≈ ${String(r.ach).replace('.', ',')}.`), 'Jendela (dari data skenario)'));
    const lblR = W.labelSprite(`${IKON_SETTING[sk.setting] || ''} ${r.panjang_m}×${r.lebar_m}×${r.tinggi_m} m · ACH ${r.ach}${skala < 1 ? ` · skala 1:${(1 / skala).toFixed(1)}` : ''}`, { skala: 0.26 });
    lblR.position.set(0, Math.max(tinggi, 1.6) + 0.6, -0.3); root.add(lblR);
    const orang = [{ ...sk.kasus_indeks, id: 'IDX', indeks: true }, ...sk.kontak];
    const n = orang.length; const kol = Math.ceil(Math.sqrt(n * (L / Wd)));
    const baris = Math.ceil(n / kol);
    orang.forEach((o, i) => {
      const f = W.buatManusia({ usia: o.usia, indeks: !!o.indeks, baju: [0x0ea5e9, 0x16a34a, 0xeab308, 0xa855f7, 0x14b8a6, 0xf472b6, 0x6366f1, 0x84cc16][i % 8], nama: o.nama });
      const c = i % kol, rr = Math.floor(i / kol);
      const Lr = Math.max(L, 2.2), Wr = Math.max(Wd, 1.8);
      f.position.set(-Lr / 2 + (Lr * (c + 0.5)) / kol, 0.06, -Wr / 2 + (Wr * (rr + 0.5)) / baris);
      f.rotation.y = Math.atan2(-f.position.x * 0.3, 1);
      ruangObj.group.add(f);
      const H = f.userData.manusia.tinggi;
      const lbl = ctx.label(`${o.indeks ? '🔴 ' : ''}${UI.esc(o.nama)} <small>${o.usia} th${o.indeks ? ' · indeks' : ` · ${UI.esc(o.id)}`}</small>`, o.indeks ? 'merah' : '');
      lbl.position.set(0, H + 0.45, 0); f.add(lbl); labelDibuat.push(lbl);
      const ikon = [...(o.faktor_risiko || []).map(ikonFaktor), ...((o.gejala || []).length ? ['🤒'] : [])];
      ikon.slice(0, 3).forEach((e, k) => { const sp = W.emojiSprite(e, 0.32); sp.position.set((k - (Math.min(ikon.length, 3) - 1) / 2) * 0.34, H + 0.15, 0); f.add(sp); });
      if (o.indeks) { const sp = W.emojiSprite(sk.kasus_indeks.kavitas ? '🦠' : '😷', 0.36); sp.position.set(0, H + 0.15, 0); f.add(sp); }
      if (!o.indeks) { figur[o.id] = f; W.jadikanInteraktif(f, () => pilihKontak(o.id), `Kartu kontak: ${o.nama}`); }
      else W.jadikanInteraktif(f, () => { dipilih = 'IDX'; render(); }, `Kasus indeks: ${o.nama}`);
    });
    perbaruiCincin();
  }

  function perbaruiCincin() {
    for (const [id, f] of Object.entries(figur)) {
      const k = KERANJANG.find((x) => x.id === alokasi[id]);
      f.userData.manusia.setCincin(dipilih === id ? 0x38bdf8 : k ? k.warna : null);
    }
  }
  function pilihKontak(id) {
    dipilih = id; perbaruiCincin(); render();
    if (ctx.mobile) el.querySelector('#s4-kartu')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function taruh(id, keranjang) {
    alokasi[id] = keranjang; if (!tindakan[id]) tindakan[id] = new Set(['skrining gejala']);
    PG.catat('s4_alokasi', { id, keranjang });
    UI.sfx.klik(); perbaruiCincin(); render();
  }

  function kartuKontak(id) {
    if (id === 'IDX') {
      const k = sk.kasus_indeks;
      return `<div class="kartu" id="s4-kartu"><h4>🔴 Kasus indeks: ${UI.esc(k.nama)}, ${k.usia} th</h4>
        <span class="tag tag-merah">${UI.esc(k.hasil_lab)}</span>${k.kavitas ? '<span class="tag tag-merah">kavitas</span>' : ''}<span class="tag">batuk ${k.lama_batuk_minggu} minggu</span>
        <p class="kecil">${k.hasil_lab === 'klinis' ? 'Terdiagnosis klinis: umumnya kurang infeksius dibanding terkonfirmasi bakteriologis.' : 'Terkonfirmasi bakteriologis: lebih infeksius.'}${k.kavitas ? ' Kavitas = beban basil sangat tinggi.' : ''}</p></div>`;
    }
    const k = sk.kontak.find((x) => x.id === id); if (!k) return '';
    return `<div class="kartu" id="s4-kartu"><h4>🪪 ${UI.esc(k.id)} · ${UI.esc(k.nama)}, ${k.usia} th</h4>
      <div class="kecil">Hubungan: <b>${UI.esc(k.hubungan)}</b> · paparan <b class="angka">${String(k.jam_paparan_per_hari).replace('.', ',')}</b> jam/hari</div>
      <div>${k.faktor_risiko.length ? k.faktor_risiko.map((f) => `<span class="tag tag-oranye">${ikonFaktor(f)} ${UI.esc(f)}</span>`).join('') : '<span class="tag">tanpa faktor risiko tercatat</span>'}</div>
      <div>${k.gejala.length ? k.gejala.map((x) => `<span class="tag tag-merah">🤒 ${UI.esc(x)}</span>`).join('') : '<span class="tag">tanpa gejala</span>'}</div>
      ${hasilNilai ? '' : `<div class="baris">${KERANJANG.map((b) => `<button class="btn btn-kecil ${alokasi[id] === b.id ? '' : 'btn-ghost'}" data-taruh="${b.id}">${b.label}</button>`).join('')}</div>`}</div>`;
  }

  function render() {
    if (!ctx.aktif() && !el.isConnected) { /* tetap render agar siap saat dibuka */ }
    if (memuat) return;
    if (!sk) { el.innerHTML = `<p>Siap menerima kasus baru dari lapangan?</p><button class="btn" id="s4-muat">📥 Terima kasus</button><p class="kecil">${AI.status().label}</p>`; el.querySelector('#s4-muat').onclick = muatSkenario; return; }
    const belum = sk.kontak.filter((k) => !alokasi[k.id]);
    const prioritas = sk.kontak.filter((k) => alokasi[k.id] === 'tinggi' || alokasi[k.id] === 'sedang');
    el.innerHTML = `
      <div class="kecil">${sk.sumber === 'ai' ? '🤖 Skenario dibangkitkan AI' : '📦 Skenario bank offline'} · ${IKON_SETTING[sk.setting] || ''} ${UI.esc(sk.setting)}</div>
      <h3>${UI.esc(sk.judul)}</h3><p>${UI.esc(sk.narasi)}</p>
      ${dipilih ? kartuKontak(dipilih) : '<div class="info">👆 Klik figur di ruangan 3D (atau chip di bawah) untuk membuka kartu kontak.</div>'}
      <h4>1️⃣ Pilah kontak <span class="kecil">(seret chip ke keranjang, atau pilih chip lalu ketuk keranjang)</span></h4>
      <div class="chip-kontak" id="s4-belum">${belum.map((k) => chip(k)).join('') || '<span class="kecil">Semua kontak sudah dipilah ✔</span>'}</div>
      <div class="keranjang-wrap">${KERANJANG.map((b) => `<div class="keranjang ${b.id}" data-k="${b.id}"><h5>${b.label}</h5>${sk.kontak.filter((k) => alokasi[k.id] === b.id).map((k) => chip(k)).join('')}</div>`).join('')}</div>
      ${prioritas.length ? `<h4>2️⃣ Tindakan untuk kontak prioritas</h4>${prioritas.map((k) => `<div class="kartu"><b>${UI.esc(k.id)} · ${UI.esc(k.nama)}</b> <span class="kecil">(${alokasi[k.id]})</span><div class="baris">${TINDAKAN.map((t) => `<label class="toggle kecil" style="margin:2px 6px 2px 0"><input type="checkbox" data-tind="${k.id}" value="${t}" ${tindakan[k.id]?.has(t) ? 'checked' : ''} ${hasilNilai ? 'disabled' : ''}>${t}</label>`).join('')}</div></div>`).join('')}` : ''}
      <h4>3️⃣ Alasan singkat</h4>
      <textarea id="s4-alasan" maxlength="600" placeholder="Contoh: Dimas balita serumah dengan paparan 14 jam/hari, sehingga…" ${hasilNilai ? 'disabled' : ''}>${UI.esc(el.dataset.alasan || '')}</textarea>
      ${hasilNilai ? renderHasil() : `<button class="btn btn-oranye w100" id="s4-kirim" ${belum.length ? 'disabled' : ''}>📤 Kirim untuk dinilai${belum.length ? ` (${belum.length} kontak belum dipilah)` : ''}</button>`}`;
    pasangInteraksi();
  }
  const chip = (k) => `<span class="chip ${dipilih === k.id ? 'pilih' : ''}" draggable="${!hasilNilai}" data-id="${k.id}">${UI.esc(k.id)} · ${UI.esc(k.nama)} (${k.usia})</span>`;

  function pasangInteraksi() {
    el.querySelector('#s4-alasan')?.addEventListener('input', (e) => { el.dataset.alasan = e.target.value; });
    UI.$$('[data-taruh]', el).forEach((b) => { b.onclick = () => taruh(dipilih, b.dataset.taruh); });
    UI.$$('.chip', el).forEach((c) => {
      c.onclick = () => { if (!hasilNilai) pilihKontak(c.dataset.id); };
      c.ondragstart = (e) => { e.dataTransfer.setData('text/plain', c.dataset.id); };
    });
    UI.$$('.keranjang', el).forEach((k) => {
      k.ondragover = (e) => { e.preventDefault(); k.classList.add('over'); };
      k.ondragleave = () => k.classList.remove('over');
      k.ondrop = (e) => { e.preventDefault(); k.classList.remove('over'); const id = e.dataTransfer.getData('text/plain'); if (id && !hasilNilai) taruh(id, k.dataset.k); };
      k.onclick = (e) => { if (e.target.closest('.chip')) return; if (dipilih && dipilih !== 'IDX' && !hasilNilai) taruh(dipilih, k.dataset.k); };
    });
    UI.$$('[data-tind]', el).forEach((cb) => {
      cb.onchange = () => { const id = cb.dataset.tind; tindakan[id] = tindakan[id] || new Set(); if (cb.checked) tindakan[id].add(cb.value); else tindakan[id].delete(cb.value); };
    });
    el.querySelector('#s4-kirim')?.addEventListener('click', kirim);
    el.querySelector('#s4-baru')?.addEventListener('click', () => { el.dataset.alasan = ''; muatSkenario(); });
  }

  async function kirim() {
    const alasan = (el.dataset.alasan || '').trim();
    if (alasan.length < 15) { UI.toast('✍️ Tulis alasan minimal satu kalimat (≥15 karakter).', 'warn'); return; }
    const kunci = sk.kunci;
    const peta = {}; kunci.prioritas_tinggi.forEach((x) => { peta[x] = 'tinggi'; }); kunci.prioritas_sedang.forEach((x) => { peta[x] = 'sedang'; }); kunci.pemantauan.forEach((x) => { peta[x] = 'pantau'; });
    const urut = { tinggi: 0, sedang: 1, pantau: 2 };
    let poin = 0; const detail = [];
    for (const k of sk.kontak) {
      const a = alokasi[k.id], b = peta[k.id];
      const p = a === b ? 1 : Math.abs(urut[a] - urut[b]) === 1 ? 0.5 : 0;
      poin += p; detail.push({ id: k.id, pilih: a, kunci: b, poin: p });
      if (p === 0 && b === 'tinggi') PG.tambahMiskonsepsi(`Kontak berisiko tinggi (${k.faktor_risiko.join(', ') || k.hubungan}) dianggap prioritas rendah`);
    }
    const akurasi = poin / sk.kontak.length;
    const skorPrioritas = Math.round(akurasi * 3);
    // tindakan: cek kontak bergejala diberi TCM / rontgen
    const catTind = [];
    for (const k of sk.kontak) {
      const t = tindakan[k.id];
      if (k.gejala.length && alokasi[k.id] !== 'pantau' && t && !t.has('TCM') && !t.has('rontgen dada')) catTind.push(`${k.nama} bergejala: perlu rontgen/TCM sebelum TPT.`);
      if (k.gejala.length && t?.has('TPT') && !t.has('TCM') && !t.has('rontgen dada')) { catTind.push(`${k.nama}: TPT hanya diberikan setelah TB aktif disingkirkan.`); PG.tambahMiskonsepsi('Memberi TPT tanpa menyingkirkan TB aktif'); }
    }
    hasilNilai = { menunggu: true, akurasi, skorPrioritas, detail, catTind };
    render();
    const keputusan = Object.fromEntries(sk.kontak.map((k) => [k.id, { prioritas: alokasi[k.id], tindakan: [...(tindakan[k.id] || [])] }]));
    const rubrik = await AI.nilaiAlasan({ skenario: sk, keputusan, alasan });
    hasilNilai = { ...hasilNilai, menunggu: false, rubrik };
    PG.catatRubrik({ konteks: 'Stasiun 4', skor: rubrik.skor, umpan_balik: rubrik.umpan_balik, miskonsepsi: rubrik.miskonsepsi, sumber: rubrik.sumber, alasan });
    PG.catatInteraksi('C', { skor: skorPrioritas, benar: akurasi >= 0.8, pilihan: keputusan, detail: { akurasi, rubrik: rubrik.skor, skenario: sk.judul, sumberSkenario: sk.sumber } });
    if (skorPrioritas >= 2) UI.sfx.ding(); else UI.sfx.salah();
    ctx.selesai(Math.round((skorPrioritas + rubrik.skor) / 2));
    render();
  }

  function renderHasil() {
    const h = hasilNilai;
    if (h.menunggu) return UI.spinner('Ibu Fatati membaca alasan Anda… 🧐');
    const nama = (id) => sk.kontak.find((k) => k.id === id)?.nama || id;
    const lbl = { tinggi: '🔴 Tinggi', sedang: '🟠 Sedang', pantau: '⚪ Pantau' };
    return `<div class="kartu"><h4>📊 Hasil</h4>
      <div class="grid2"><div class="stat"><b>${Math.round(h.akurasi * 100)}%</b><span>ketepatan prioritas (skor ${h.skorPrioritas}/3)</span></div><div class="stat"><b>${h.rubrik.skor}/3</b><span>rubrik alasan ${h.rubrik.sumber === 'ai' ? '🤖' : '📦'}</span></div></div>
      <div class="tabel-wrap"><table><tr><th>Kontak</th><th>Pilihan Anda</th><th>Acuan</th><th>Tindakan acuan</th></tr>
      ${h.detail.map((d) => `<tr><td>${UI.esc(d.id)} ${UI.esc(nama(d.id))}</td><td>${lbl[d.pilih]} ${d.poin === 1 ? '✅' : d.poin ? '➖' : '❌'}</td><td>${lbl[d.kunci]}</td><td class="kecil">${UI.esc((sk.kunci.tindakan?.[d.id] || []).join(', '))}</td></tr>`).join('')}</table></div>
      ${h.catTind.length ? `<div class="peringatan">${h.catTind.map((x) => `• ${UI.esc(x)}`).join('<br>')}</div>` : ''}
      <div class="info"><b>👩🏽‍🏫 Umpan balik Ibu Fatati:</b> ${UI.esc(h.rubrik.umpan_balik)}${h.rubrik.miskonsepsi?.length ? `<br><b>Miskonsepsi:</b> ${h.rubrik.miskonsepsi.map(UI.esc).join('; ')}` : ''}${h.rubrik.saran_belajar ? `<br><b>Saran:</b> ${UI.esc(h.rubrik.saran_belajar)}` : ''}</div>
      <p class="kecil"><b>Pembahasan:</b> ${UI.esc(sk.kunci.pembahasan)}</p>
      <button class="btn btn-ghost" id="s4-baru">🎲 Skenario baru (latihan)</button></div>`;
  }

  return {
    build, petunjuk: 'utamakan balita, ODHIV, kontak serumah dengan paparan lama, dan kontak yang sudah bergejala. Kontak bergejala perlu TCM/rontgen dulu sebelum TPT.',
    update(dt, t) { if (ruangObj) ruangObj.update(dt); for (const f of Object.values(figur)) W.animasiManusia(f, t, dt); },
    masuk() { if (!sk && !memuat) muatSkenario(); else render(); },
  };
}
