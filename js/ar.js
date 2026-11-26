// =====================================================================
// NAFAS-TB · js/ar.js — Meja AR
// (1) WebXR immersive-ar + hit-test (Android ARCore): reticle di meja,
//     ketuk untuk menaruh model.
// (2) Fallback "AR Kamera" (iOS, dll.): video kamera belakang sebagai
//     latar + model 3D overlay (putar/cubit-zoom via OrbitControls).
// (3) Mode 3D saja bila kamera tidak tersedia.
// Model: Ruang Mini Penularan · Paru & Granuloma · Soal AR GenAI.
// =====================================================================
import * as THREE from 'three';
import { ARButton } from 'three/addons/webxr/ARButton.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as W from './world.js';
import * as UI from './ui.js';
import * as PG from './progress.js';
import * as AI from './ai.js';
import * as EPI from './epi.js';

const $ = UI.$;
let renderer, scene, camera, orbit, clock, reticle, hitSource = null, modeAR = null; // 'xr' | 'kamera' | '3d'
let modelRoot, modelAktif = null, tab = 'ruang', ditaruh = false;
const SKALA_XR = 0.22;

UI.initShell({ halaman: 'ar', konteks: () => ({ halaman: 'Meja AR', model: tab, mode: modeAR }) });

function init() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.xr.enabled = true;
  renderer.setClearColor(0x000000, 0);
  $('#ar-canvas-wrap').appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.01, 50);
  camera.position.set(0, 1.6, 3.2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.4));
  const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(2, 4, 3); scene.add(dl);
  clock = new THREE.Clock();

  modelRoot = new THREE.Group(); scene.add(modelRoot);
  const bayang = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }));
  bayang.rotation.x = -Math.PI / 2; bayang.position.y = 0.001; modelRoot.add(bayang);

  reticle = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);

  orbit = new OrbitControls(camera, renderer.domElement);
  orbit.target.set(0, 0.8, 0); orbit.enableDamping = true; orbit.minDistance = 1.2; orbit.maxDistance = 8; orbit.maxPolarAngle = Math.PI * 0.49;
  orbit.update();

  // ketuk untuk interaksi (mode kamera/3D)
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || renderer.xr.isPresenting) return;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 8) ketukLayar(e.clientX, e.clientY);
    down = null;
  });
  // controller XR (layar sentuh = input source "screen")
  const ctrl = renderer.xr.getController(0);
  ctrl.addEventListener('select', () => onSelectXR(ctrl));
  scene.add(ctrl);

  renderer.xr.addEventListener('sessionstart', () => {
    modeAR = 'xr'; ditaruh = false; modelRoot.visible = false; modelRoot.scale.setScalar(SKALA_XR);
    $('#ar-start').style.display = 'none'; $('#ar-video').style.display = 'none';
    hint('🖐️ Gerakkan ponsel perlahan untuk mendeteksi meja… lalu ketuk saat lingkaran teal muncul.', true);
    const sesi = renderer.xr.getSession();
    sesi.requestReferenceSpace('viewer').then((ref) => sesi.requestHitTestSource({ space: ref })).then((src) => { hitSource = src; }).catch((e) => console.warn('hit-test gagal', e));
    PG.catat('ar_mulai', { mode: 'xr' });
  });
  renderer.xr.addEventListener('sessionend', () => {
    hitSource = null; reticle.visible = false; modeAR = null; modelRoot.visible = true; modelRoot.scale.setScalar(1); modelRoot.position.set(0, 0, 0);
    $('#ar-start').style.display = 'flex'; hint('');
  });

  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  renderer.setAnimationLoop(loop);
  pasangUI();
  gantiTab('ruang');
}

// ---------------------------------------------------------------------
// Mulai mode
// ---------------------------------------------------------------------
async function pasangUI() {
  const box = $('#ar-tombol');
  let dukungXR = false;
  try { dukungXR = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')); } catch { dukungXR = false; }
  if (dukungXR) {
    const b = ARButton.createButton(renderer, { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: $('#ar-overlay') } });
    b.textContent = '🟢 Mulai AR (WebXR)';
    const obs = new MutationObserver(() => { if (/START AR/i.test(b.textContent)) b.textContent = '🟢 Mulai AR (WebXR)'; if (/STOP AR/i.test(b.textContent)) b.textContent = '⏹️ Hentikan AR'; });
    obs.observe(b, { childList: true, subtree: true, characterData: true });
    box.prepend(b);
  } else {
    $('#ar-info-dukung').innerHTML = '📵 WebXR AR tidak didukung di perangkat/browser ini (mis. iPhone/Safari atau desktop). Gunakan <b>AR Kamera</b>, kamera belakang sebagai latar dengan model 3D di atasnya.';
  }
  $('#btn-kamera').onclick = mulaiKamera;
  $('#btn-3d').onclick = () => { modeAR = '3d'; bingkai(); $('#ar-start').style.display = 'none'; document.body.style.background = 'radial-gradient(circle at 50% 40%, #1e3a5f, #0f172a)'; hint('Seret untuk memutar, cubit/scroll untuk zoom, ketuk model untuk berinteraksi.'); PG.catat('ar_mulai', { mode: '3d' }); };
  $('#btn-kembali').onclick = () => { berhentiKamera(); $('#ar-start').style.display = 'flex'; };
  UI.$$('#ar-tabs button').forEach((b) => { b.onclick = () => gantiTab(b.dataset.tab); });
}

let stream = null;
async function mulaiKamera() {
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Browser tidak mendukung akses kamera');
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
    const v = $('#ar-video'); v.srcObject = stream; v.style.display = 'block'; await v.play();
    modeAR = 'kamera'; $('#ar-start').style.display = 'none';
    bingkai();
    hint('📷 Arahkan kamera ke meja. Seret untuk memutar, cubit untuk zoom, ketuk model untuk berinteraksi.');
    PG.catat('ar_mulai', { mode: 'kamera' });
  } catch (e) {
    UI.toast(`Kamera tidak dapat dibuka (${UI.esc(e.message || e.name)}). Beralih ke mode 3D.`, 'warn', 5000);
    $('#btn-3d').click();
  }
}
function berhentiKamera() { stream?.getTracks().forEach((t) => t.stop()); stream = null; $('#ar-video').style.display = 'none'; modeAR = null; }

let hintTimer = null;
function hint(teks, tangan = false) {
  const h = $('#ar-hint');
  if (!teks) { h.style.display = 'none'; return; }
  h.style.display = 'block'; h.innerHTML = `${tangan ? '<span class="ikon-tangan">🖐️</span><br>' : ''}${teks}`;
  clearTimeout(hintTimer); if (!tangan) hintTimer = setTimeout(() => { h.style.display = 'none'; }, 7000);
}

// ---------------------------------------------------------------------
// Interaksi
// ---------------------------------------------------------------------
const ray = new THREE.Raycaster();
function cariTarget() {
  for (const h of ray.intersectObjects(W.interaktif, true)) { const o = W.cariHandler(h.object); if (o && W.terlihat(o)) return o; }
  return null;
}
function ketukLayar(x, y) {
  ray.setFromCamera(new THREE.Vector2((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  const o = cariTarget();
  if (o) { UI.sfx.klik(); o.userData.onSelect(o); }
}
function onSelectXR(ctrl) {
  // 1) jika model sudah ditaruh & ray mengenai objek interaktif → interaksi
  if (ditaruh) {
    const m = new THREE.Matrix4().extractRotation(ctrl.matrixWorld);
    ray.ray.origin.setFromMatrixPosition(ctrl.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m);
    const o = cariTarget();
    if (o) { UI.sfx.klik(); o.userData.onSelect(o); return; }
  }
  // 2) taruh / pindahkan model di reticle
  if (reticle.visible) {
    reticle.matrix.decompose(modelRoot.position, new THREE.Quaternion(), new THREE.Vector3());
    const cam = renderer.xr.getCamera(); const cp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
    modelRoot.rotation.set(0, Math.atan2(cp.x - modelRoot.position.x, cp.z - modelRoot.position.z), 0);
    modelRoot.visible = true; ditaruh = true; UI.sfx.ding();
    hint('✅ Model ditaruh! Ketuk bagian model untuk berinteraksi. Ketuk meja di tempat lain untuk memindahkan.');
  }
}

// ---------------------------------------------------------------------
// Model AR
// ---------------------------------------------------------------------
function bersihkanModel() {
  if (!modelAktif) return;
  W.hapusInteraktif(modelAktif.group);
  modelRoot.remove(modelAktif.group);
  modelAktif = null;
}
/** Atur jarak kamera (mode kamera/3D) agar model pas di layar potret maupun lanskap. */
function bingkai() {
  if (renderer.xr.isPresenting) return;
  const jarak = (tab === 'soal' ? 4.6 : 3.4) * (camera.aspect < 1 ? 1 / Math.max(camera.aspect, 0.45) * 0.62 : 1);
  camera.position.set(0, jarak * 0.55, jarak); orbit.target.set(0, tab === 'soal' ? 0.4 : 0.8, 0); orbit.update();
}
function gantiTab(t) {
  tab = t;
  UI.$$('#ar-tabs button').forEach((b) => b.classList.toggle('aktif', b.dataset.tab === t));
  bersihkanModel();
  if (t === 'ruang') modelAktif = modelRuang();
  else if (t === 'paru') modelAktif = modelParu();
  else modelAktif = modelSoal();
  modelRoot.add(modelAktif.group);
  bingkai();
  PG.catat('ar_model', { model: t });
}

function modelRuang() {
  const g = new THREE.Group();
  const ruang = W.buatRuangan({ panjang: 3, lebar: 3, tinggi: 2.7, jendela: 2, terbuka: 0, pintu: true });
  ruang.group.scale.setScalar(0.42); g.add(ruang.group);
  const indeks = W.buatManusia({ usia: 30, indeks: true }); indeks.position.set(-0.8, 0.05, 0.3); ruang.group.add(indeks);
  const k1 = W.buatManusia({ usia: 22, baju: 0x0ea5e9 }); k1.position.set(0.7, 0.05, 0.5); k1.rotation.y = -1.2; ruang.group.add(k1);
  const k2 = W.buatManusia({ usia: 8, baju: 0x16a34a }); k2.position.set(0.5, 0.05, -0.7); k2.rotation.y = -0.6; ruang.group.add(k2);
  const gauge = W.buatGauge({ lebar: 1.2 }); gauge.mesh.position.set(0, 1.75, 0); g.add(gauge.mesh);
  const awan = new W.AwanPartikel(UI.pref.kurangiGerak ? 150 : 420, { ukuran: 0.05 }); ruang.group.add(awan.points);
  for (let i = 0; i < awan.maks * 0.8; i++) awan.spawn((Math.random() - 0.5) * 2.8, 0.2 + Math.random() * 2.3, (Math.random() - 0.5) * 2.8, 0, 0, 0, 1, 0xf97316);
  let hasil;
  const hitung = () => {
    const nj = ruang.jendela.filter((j) => j.terbuka).length;
    const ach = EPI.hitungACH({ jendelaTerbuka: nj, pintuTerbuka: ruang.pintu.terbuka });
    hasil = EPI.wellsRiley({ I: 1, t: 8, Q: ach.eACH * 24.3 }); hasil.ach = ach.eACH;
    gauge.set(hasil.P, `8 jam · ${ach.eACH.toFixed(1).replace('.', ',')} ACH`);
    info(`<b>🏠 Ruang Mini Penularan</b> · kamar 3×3×2,7 m · P infeksi/orang <b class="angka">${EPI.pct(hasil.P)}</b> · ACH ${hasil.ach.toFixed(1).replace('.', ',')}<br><span class="kecil">Ketuk jendela/pintu untuk membuka. Lihat partikel oranye tersapu keluar.</span>`);
  };
  ruang.jendela.forEach((j, i) => W.jadikanInteraktif(j.kusen, () => { j.set(!j.terbuka); if (j.terbuka) UI.toast('Wah, jendelanya terbuka! Lihat partikelnya mulai kabur 🌬️', 'ok'); hitung(); PG.catat('ar_jendela', { i, buka: j.terbuka }); }, `Jendela ${i + 1}`));
  W.jadikanInteraktif(ruang.pintu.engsel, () => { ruang.pintu.set(!ruang.pintu.terbuka); hitung(); }, 'Pintu');
  hitung();
  let spawn = 0;
  return {
    group: g,
    update(dt) {
      ruang.update(dt);
      const bukaan = ruang.bukaan();
      spawn += 30 * dt * (UI.pref.kurangiGerak ? 0.4 : 1);
      while (spawn >= 1) { spawn--; awan.spawn(-0.8, 1.45, 0.45, (Math.random() - 0.2) * 0.5, (Math.random() - 0.4) * 0.2, (Math.random() - 0.5) * 0.5, 1, 0xf97316); }
      const laju = hasil.ach * 0.1 * dt;
      awan.update(dt, (i, o) => {
        const p = awan.pos, v = awan.vel;
        if (awan.keluar[i]) {
          const tg = bukaan[awan.keluar[i] - 1]; if (!tg) return false;
          const dx = tg.x - p[o], dy = tg.y - p[o + 1], dz = tg.z - p[o + 2], d = Math.hypot(dx, dy, dz);
          if (d < 0.15 || awan.umur[i] > 6) return false;
          v[o] = dx / d * 1.8; v[o + 1] = dy / d * 1.8; v[o + 2] = dz / d * 1.8; return true;
        }
        v[o] += (Math.random() - 0.5) * 0.5 * dt; v[o + 1] += (Math.random() - 0.5) * 0.3 * dt; v[o + 2] += (Math.random() - 0.5) * 0.5 * dt;
        if (Math.abs(p[o]) > 1.4) v[o] = -Math.sign(p[o]) * Math.abs(v[o]);
        if (Math.abs(p[o + 2]) > 1.4) v[o + 2] = -Math.sign(p[o + 2]) * Math.abs(v[o + 2]);
        if (p[o + 1] < 0.1 || p[o + 1] > 2.6) v[o + 1] *= -1;
        if (Math.random() < laju) { if (bukaan.length) { awan.keluar[i] = 1 + Math.floor(Math.random() * bukaan.length); awan.umur[i] = 0; awan.col.set([0.4, 0.75, 1], o); } else return false; }
        return true;
      });
    },
  };
}

function modelParu() {
  const g = new THREE.Group();
  const paru = W.buatModelParu(0.85); g.add(paru.root);
  let langkah = 0; // 0 utuh · 1 belah · 2.. tahap 1..5 · 7 hasil
  const tampil = () => {
    if (langkah === 0) { paru.belah(false); paru.setHasil(null); paru.setTahap(0); info('<b>🫁 Paru & Granuloma</b><br><span class="kecil">Ketuk paru untuk MEMBELAHNYA, lalu ketuk lagi untuk mengikuti tahap inhalasi → granuloma → kavitas.</span>'); return; }
    if (langkah === 1) { paru.belah(true); paru.setTahap(0); info('<b>Paru dibelah</b>: tampak trakea & bronkus. Droplet nuclei 1–5 µm masuk sampai ke ujung saluran napas. <span class="kecil">Ketuk untuk zoom ke alveolus.</span>'); return; }
    if (langkah <= 6) { const T = paru.setTahap(langkah - 1); info(`<b>${langkah - 1 + 1}. ${T.judul}</b>: ${T.isi}`); UI.narasi(`${T.judul}. ${T.isi}`, { suara: true }); return; }
    const pecah = langkah === 7;
    paru.setTahap(4); paru.setHasil(pecah ? 'pecah' : 'bertahan');
    info(pecah ? '<b>💥 Reaktivasi → kavitas</b>: granuloma mencair, basil keluar ke bronkus → TB aktif & menular. <span class="kecil">Ketuk lagi: versi terkendali.</span>' : '<b>🛡️ Terkendali (ILTB)</b>: granuloma mengeras (fibrosis). Tidak bergejala, tidak menular. <span class="kecil">Ketuk lagi untuk mengulang.</span>');
  };
  W.jadikanInteraktif(paru.root, () => { langkah = (langkah + 1) % 9; tampil(); PG.catat('ar_paru', { langkah }); }, 'Ketuk: tahap berikutnya');
  tampil();
  return { group: g, update: (dt, t) => paru.update(dt, t) };
}

function modelSoal() {
  const g = new THREE.Group();
  let soal = null, rooms = [], terjawab = false, memuat = false;
  const muat = async () => {
    if (memuat) return; memuat = true;
    info(UI.spinner());
    soal = await AI.buatSoalVisual();
    rooms.forEach((r) => { W.hapusInteraktif(r.group); g.remove(r.group); });
    rooms = soal.ruangan.map((r, i) => {
      const m = W.buatRuangMini(r, { skalaMaks: 0.9, partikel: 110 });
      m.group.position.set((i - 1) * 1.5, 0, i === 1 ? -0.4 : 0.2); g.add(m.group);
      W.jadikanInteraktif(m.group, () => jawab(i), `Ruang ${r.label}`);
      return m;
    });
    terjawab = false; memuat = false;
    tulisSoal();
  };
  const tulisSoal = (extra = '') => info(`<b>🎲 Soal AR ${soal.sumber === 'ai' ? '🤖 AI' : '📦 offline'}</b>: ${UI.esc(soal.pertanyaan)}<br>
    <span class="kecil">${soal.ruangan.map((r) => `<b>${r.label}</b> ${UI.esc(r.nama)}: ${r.panjang_m}×${r.lebar_m}×${r.tinggi_m} m, ACH ${r.ach}, ${r.orang} org/${r.sumber} sumber, ${r.jam} jam, masker ${r.masker_sumber}/${r.masker_penerima}`).join(' · ')}</span>
    <br>${extra || '<span class="kecil">Kelilingi meja, lalu ketuk ruangan jawaban Anda.</span>'} <button class="btn btn-kecil btn-ghost" id="ar-soal-baru">🎲 Soal Baru</button>`, () => { $('#ar-soal-baru').onclick = muat; });
  const jawab = (i) => {
    if (terjawab || !soal) return;
    terjawab = true;
    const label = soal.ruangan[i].label, benar = label === soal.kunci;
    if (benar) UI.sfx.ding(); else UI.sfx.salah();
    rooms.forEach((r, k) => r.label.material.color.set(soal.ruangan[k].label === soal.kunci ? 0x4ade80 : k === i ? 0xf87171 : 0xffffff));
    if (!PG.get().interaksi.E) PG.catatInteraksi('E', { skor: benar ? 3 : 0, benar, pilihan: label, detail: { kunci: soal.kunci, sumber: soal.sumber, lokasi: 'AR' } });
    else PG.catat('ar_soal', { benar, pilihan: label, kunci: soal.kunci });
    tulisSoal(`${benar ? '✅ Tepat!' : `❌ Jawaban: ${soal.kunci}.`} P (Wells-Riley): ${soal.hasil.map((h) => `${h.label} ${EPI.pct(h.P)}`).join(' · ')}. ${UI.esc(soal.pembahasan || '')}`);
  };
  muat();
  return { group: g, update: (dt) => rooms.forEach((r) => r.update(dt)) };
}

function info(html, after) { const el = $('#ar-info'); el.innerHTML = html; after?.(); }

// ---------------------------------------------------------------------
function loop(time, frame) {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (frame && hitSource) {
    const ref = renderer.xr.getReferenceSpace();
    const hits = frame.getHitTestResults(hitSource);
    if (hits.length) {
      const pose = hits[0].getPose(ref);
      reticle.visible = true; reticle.matrix.fromArray(pose.transform.matrix);
      if (!ditaruh) hint('✅ Meja terdeteksi! Ketuk layar untuk menaruh model.');
    } else reticle.visible = false;
  }
  modelAktif?.update(dt, clock.elapsedTime);
  if (!renderer.xr.isPresenting) orbit.update();
  renderer.render(scene, camera);
}

try { init(); } catch (e) { console.error(e); UI.toast(`Meja AR gagal dimuat: ${UI.esc(e.message)}`, 'err', 8000); }
