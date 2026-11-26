// =====================================================================
// NAFAS-TB · js/main.js
// Taman NAFAS: inisialisasi scene, kontrol (desktop/mobile/VR gaze),
// navigasi & penguncian stasiun, onboarding, pre-test, jejak cahaya,
// petunjuk otomatis Ibu Fatati (asisten AI).
// =====================================================================
import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import * as W from './world.js';
import * as PG from './progress.js';
import * as UI from './ui.js';
import * as AI from './ai.js';
import * as EPI from './epi.js';
import { PRETEST } from './scenario-bank.js';
import { buat as buatS1 } from './stations/s1-agen.js';
import { buat as buatS2 } from './stations/s2-patogenesis.js';
import { buat as buatS3 } from './stations/s3-ventilasi.js';
import { buat as buatS4 } from './stations/s4-kontak.js';
import { buat as buatS5 } from './stations/s5-kota.js';
import { buat as buatS6 } from './stations/s6-surveilans.js';
import { buat as buatS7 } from './stations/s7-uji.js';

const $ = UI.$;
const loadBar = $('#load-bar i'), loadTeks = $('#load-teks');
function setLoad(p, teks) { if (loadBar) loadBar.style.width = `${Math.round(p * 100)}%`; if (loadTeks && teks) loadTeks.textContent = teks; }
function tampilError(pesan) {
  const box = $('#err-box'); const ld = $('#loading');
  if (ld) ld.style.display = 'flex';
  if (box) { box.style.display = 'block'; box.innerHTML = `<div class="peringatan"><b>Ups, Taman NAFAS belum bisa dimuat 😔</b><br>${UI.esc(pesan)}<br><br>Coba muat ulang halaman, gunakan Chrome/Edge versi terbaru, atau buka <a href="materi.html">Materi &amp; Soal</a> dan <a href="ar.html">Meja AR</a>.</div>`; }
}
window.addEventListener('error', (e) => { console.error(e.error || e.message); if (!window.__nafasSiap) tampilError(e.message || 'Kesalahan tak terduga.'); });
window.addEventListener('unhandledrejection', (e) => { console.error(e.reason); if (!window.__nafasSiap) tampilError(String(e.reason?.message || e.reason)); });

const SENTUH = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
const MOBILE = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || SENTUH;
if (SENTUH) document.body.classList.add('sentuh');
export const MAKS_PARTIKEL = () => (UI.pref.kurangiGerak ? 0.3 : 1) * (MOBILE ? 3000 : 6000);

// ---------------------------------------------------------------------
// Renderer, scene, kamera
// ---------------------------------------------------------------------
let renderer, scene, camera, rig, labelRenderer, clock;
const stasiun = []; // {meta, obj, group, papan, judulPapan, view}
let aktif = null;
const RADIUS = 25;

async function init() {
  setLoad(0.05, 'Menyiapkan renderer…');
  const uji = document.createElement('canvas');
  if (!(uji.getContext('webgl2') || uji.getContext('webgl'))) throw new Error('Browser/perangkat ini tidak mendukung WebGL.');

  renderer = new THREE.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, MOBILE ? 1.5 : 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.xr.enabled = true;
  $('#scene-wrap').appendChild(renderer.domElement);

  labelRenderer = new CSS2DRenderer({ element: $('#label-layer') });
  labelRenderer.setSize(innerWidth, innerHeight);

  scene = new THREE.Scene();
  scene.background = langit();
  scene.fog = new THREE.Fog(0xcfeefc, 45, 110);
  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 300);
  camera.position.set(0, 1.6, 0);
  rig = new THREE.Group(); rig.add(camera); scene.add(rig);
  rig.position.set(0, 0, 9);

  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x65a30d, 1.1));
  const mat = new THREE.DirectionalLight(0xfff7e6, 1.6); mat.position.set(20, 30, 10); scene.add(mat);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));
  clock = new THREE.Clock();

  setLoad(0.15, 'Membangun alun-alun kampung…');
  bangunLingkungan();
  await jeda();

  const ctxDasar = { THREE, scene, camera, renderer, W, PG, UI, AI, EPI, CSS2DObject, maksPartikel: MAKS_PARTIKEL, mobile: MOBILE };
  const pembuat = [buatS1, buatS2, buatS3, buatS4, buatS5, buatS6, buatS7];
  for (let i = 0; i < 7; i++) {
    const meta = PG.STASIUN[i];
    setLoad(0.2 + (i / 7) * 0.7, `Membangun Stasiun ${meta.id}: ${meta.judul}…`);
    bangunStasiun(meta, pembuat[i], ctxDasar, i);
    await jeda();
  }
  setLoad(0.95, 'Menyiapkan kontrol…');
  pasangKontrol();
  pasangVR();
  buatHUD();
  buatJejak();
  addEventListener('resize', onResize);
  renderer.setAnimationLoop(loop);
  setLoad(1, 'Siap!');
  window.__nafasSiap = true;
  setTimeout(() => { $('#loading').style.display = 'none'; mulaiAlur(); }, 250);
}
const jeda = () => new Promise((r) => setTimeout(r, 0));

function langit() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#38bdf8'); gr.addColorStop(0.55, '#bae6fd'); gr.addColorStop(1, '#f0fdfa');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function bangunLingkungan() {
  const tanah = new THREE.Mesh(new THREE.CircleGeometry(120, 48), W.mat(0x84cc16)); tanah.rotation.x = -Math.PI / 2; scene.add(tanah);
  const alun = new THREE.Mesh(new THREE.CircleGeometry(RADIUS + 9, 56), W.mat(0xd6d3d1)); alun.rotation.x = -Math.PI / 2; alun.position.y = 0.01; scene.add(alun);
  const rumput = new THREE.Mesh(new THREE.RingGeometry(6, RADIUS - 8, 48), W.mat(0x65a30d)); rumput.rotation.x = -Math.PI / 2; rumput.position.y = 0.02; scene.add(rumput);
  // jalan setapak dari pusat ke tiap stasiun
  for (let i = 0; i < 7; i++) {
    const a = sudut(i);
    const jalan = new THREE.Mesh(new THREE.PlaneGeometry(2.2, RADIUS - 12), W.mat(0xe7e5e4));
    jalan.rotation.x = -Math.PI / 2; jalan.rotation.z = -a;
    jalan.position.set(Math.sin(a) * (RADIUS / 2 + 1), 0.03, -Math.cos(a) * (RADIUS / 2 + 1)); scene.add(jalan);
  }
  // Pos Ibu Fatati di tengah
  const pos = new THREE.Group();
  const lantai = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.25, 8), W.mat(0x0f766e)); lantai.position.y = 0.12; pos.add(lantai);
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3), W.mat(W.WARNA.kayu)); const a = (i / 4) * Math.PI * 2 + Math.PI / 4; t.position.set(Math.cos(a) * 2.2, 1.6, Math.sin(a) * 2.2); pos.add(t); }
  const atap = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.6, 4), W.mat(W.WARNA.genteng)); atap.position.y = 3.8; atap.rotation.y = Math.PI / 4; pos.add(atap);
  const aira = W.buatManusia({ usia: 32, baju: 0xffffff, nama: 'Ibu Fatati' }); aira.position.set(0, 0.25, 0); aira.userData.manusia.setMasker('tidak'); pos.add(aira);
  const jas = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.75, 8), W.mat(0xf8fafc)); jas.position.y = 1.05; aira.add(jas);
  const papan = W.labelSprite('👩🏽‍🏫 Pos Ibu Fatati · klik untuk bertanya', { skala: 0.45 }); papan.position.y = 2.6; pos.add(papan);
  W.jadikanInteraktif(aira, () => UI.bukaChat('Halo! Ada yang ingin didiskusikan? Ceritakan dulu apa yang sudah Anda pahami 🙂'), 'Tanya Ibu Fatati');
  scene.add(pos);
  // batu teleport 1–7 (berguna di VR)
  for (let i = 0; i < 7; i++) {
    const a = sudut(i);
    const batu = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.2, 10), W.mat(0x14b8a6, { emissive: 0x0f766e, emissiveIntensity: 0.4 }));
    batu.position.set(Math.sin(a) * 4.6, 0.1, -Math.cos(a) * 4.6); scene.add(batu);
    const lbl = W.labelSprite(`${i + 1}`, { skala: 0.4 }); lbl.position.set(batu.position.x, 0.75, batu.position.z); scene.add(lbl);
    W.jadikanInteraktif(batu, () => teleport(i + 1), `Teleport ke Stasiun ${i + 1}`);
  }
  // pepohonan, rumah genteng, gerobak, lampu
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + 0.05, r = RADIUS + 12 + (i % 3) * 5;
    const rumah = W.buatRumah([0xfef3c7, 0xfde68a, 0xe0f2fe, 0xfce7f3, 0xdcfce7][i % 5], 1 + (i % 2) * 0.2);
    rumah.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); rumah.lookAt(0, 0, 0); scene.add(rumah);
  }
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * Math.PI * 2, r = 9 + Math.random() * (RADIUS - 18);
    if (Math.abs(((a + Math.PI / 7) % (Math.PI * 2 / 7)) - Math.PI / 7) < 0.15) continue;
    const p = W.buatPohon(2.5 + Math.random() * 2); p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); scene.add(p);
  }
  for (let i = 0; i < 26; i++) { const a = Math.random() * Math.PI * 2, r = RADIUS + 22 + Math.random() * 25; const p = W.buatPohon(3 + Math.random() * 3); p.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); scene.add(p); }
  const ger = W.buatGerobak(); ger.position.set(6.5, 0, 4); ger.rotation.y = -0.8; scene.add(ger);
  for (let i = 0; i < 7; i++) { const a = sudut(i) + Math.PI / 7; const l = W.buatLampuJalan(); l.position.set(Math.sin(a) * (RADIUS - 2), 0, -Math.cos(a) * (RADIUS - 2)); scene.add(l); }
  // bola tutorial
  const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 2), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.8 }));
  orb.position.set(0, 1.5, 5.2); orb.visible = false; scene.add(orb);
  W.jadikanInteraktif(orb, () => tutorial.selesaikan('klik'), 'Ketuk bola NAFAS');
  tutorial.orb = orb;
}
const sudut = (i) => (i / 7) * Math.PI * 2;

// ---------------------------------------------------------------------
// Paviliun stasiun
// ---------------------------------------------------------------------
function bangunStasiun(meta, pembuat, ctxDasar, i) {
  const a = sudut(i);
  const group = new THREE.Group();
  group.position.set(Math.sin(a) * RADIUS, 0, -Math.cos(a) * RADIUS);
  group.lookAt(0, 0, 0);
  group.userData.stasiunId = meta.id;
  scene.add(group);
  // platform & atap joglo
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.9, 0.2, 10), W.mat(0xe7e5e4)); plat.position.y = 0.1; group.add(plat);
  const tepi = new THREE.Mesh(new THREE.TorusGeometry(6.7, 0.07, 6, 40), W.mat(0x0d9488)); tepi.rotation.x = Math.PI / 2; tepi.position.y = 0.21; group.add(tepi);
  for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 5), W.mat(W.WARNA.kayu)); const b = (k / 6) * Math.PI * 2; t.position.set(Math.cos(b) * 6.1, 2.6, Math.sin(b) * 6.1); group.add(t); }
  const atap = new THREE.Mesh(new THREE.ConeGeometry(7.6, 2.4, 6, 1, true), W.mat(W.WARNA.genteng, { side: THREE.DoubleSide })); atap.position.y = 6.2; group.add(atap);
  const puncak = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.2, 6), W.mat(0x7c2d12)); puncak.position.y = 7.8; group.add(puncak);

  const judul = W.buatPapan({ lebar: 4.4, tinggi: 1.1, px: 768 });
  judul.mesh.position.set(0, 4.5, 6.4); group.add(judul.mesh);
  const papan = W.buatPapan({ lebar: 2.6, tinggi: 1.9, px: 640 });
  papan.mesh.position.set(-5.0, 1.9, 3.0); papan.mesh.rotation.y = 0.75; group.add(papan.mesh);
  const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0), W.mat(0x334155)); tiang.position.set(-5.0, 0.5, 3.0); group.add(tiang);
  W.jadikanInteraktif(judul.mesh, () => teleport(meta.id), `Masuk ke Stasiun ${meta.id}`);

  const el = document.createElement('div'); el.className = 'st-isi';
  const st = { meta, group, papan, judul, el, view: { pos: new THREE.Vector3(0, 0, 8.2), look: new THREE.Vector3(0, 1.3, 0) }, waktuPetunjuk: false };
  // desktop: panel di kanan → geser pandangan agar objek tampil di kiri panel
  const geserX = () => (innerWidth > 860 ? 1.9 : 0);
  const ctx = {
    ...ctxDasar, el, papan, group, id: meta.id,
    aktif: () => aktif === st,
    selesai: (skor) => selesaikanStasiun(meta.id, skor),
    tulisPapan: (j, isi, opsi) => papan.tulis(j, isi, opsi),
    teleportLokal: (pos, look) => teleportKe(group.localToWorld(pos.clone()), group.localToWorld(look.clone())),
    label: (html, kelas = '') => { const d = document.createElement('div'); d.className = `label3d ${kelas}`; d.innerHTML = html; const o = new CSS2DObject(d); labelList.push(o); return o; },
    hapusLabel: (o) => { const k = labelList.indexOf(o); if (k >= 0) labelList.splice(k, 1); o.element?.remove(); o.parent?.remove(o); },
  };
  st.obj = pembuat(ctx);
  st.obj.build(group);
  if (st.obj.view) st.view = st.obj.view;
  st.lihat = () => st.view.look.clone().add(new THREE.Vector3(geserX(), innerWidth > 860 ? 0 : -0.4, 0));
  stasiun.push(st);
  perbaruiJudul(st);
}
const labelList = [];
function perbaruiJudul(st) {
  const s = PG.statusStasiun(st.meta.id);
  const ikon = s === 'selesai' ? '✅' : (PG.bisaMasuk(st.meta.id) ? '▶️' : '🔒');
  st.judul.tulis(`${ikon} ${st.meta.id} · ${st.meta.judul}`, `±${String(st.meta.est).replace('.', ',')} menit · ${s === 'selesai' ? 'Selesai' : PG.bisaMasuk(st.meta.id) ? 'Terbuka, ayo masuk!' : `Selesaikan Stasiun ${st.meta.id - 1} dulu`}`, { aksen: s === 'selesai' ? '#16a34a' : PG.bisaMasuk(st.meta.id) ? '#0d9488' : '#64748b' });
}

function selesaikanStasiun(id, skor) {
  const sebelum = PG.statusStasiun(id);
  PG.selesaiStasiun(id, skor);
  stasiun.forEach(perbaruiJudul);
  perbaruiHUD();
  if (sebelum !== 'selesai') {
    UI.sfx.ding();
    const meta = PG.STASIUN.find((x) => x.id === id);
    UI.toast(`✅ Stasiun ${id} selesai! Skor ${skor}/3${meta.badge && skor >= 2 ? ` · 🏅 Badge "${meta.badge}"` : ''}`, 'ok', 5000);
    if (id < 7) UI.narasi(`Hebat! Ikuti jejak cahaya ke Stasiun ${id + 1}: ${PG.STASIUN[id].judul}.`);
  }
}

// ---------------------------------------------------------------------
// Panel stasiun & HUD
// ---------------------------------------------------------------------
const panel = { root: null, body: null, judul: null };
function buatHUD() {
  panel.root = $('#panel-st'); panel.body = $('#panel-body'); panel.judul = $('#panel-judul');
  $('#panel-min').onclick = () => panel.root.classList.toggle('mini');
  $('#panel-x').onclick = () => { panel.root.classList.remove('buka'); };
  $('#hud-toggle').onclick = () => $('#hud').classList.toggle('buka');
  perbaruiHUD();
  PG.onChange(() => perbaruiHUD());
}
function perbaruiHUD() {
  const s = PG.get();
  const selesai = Object.values(s.stasiun).filter((x) => x.status === 'selesai').length;
  $('#hud-progress i').style.width = `${(selesai / 7) * 100}%`;
  $('#hud-teks').textContent = `${selesai}/7 stasiun · ${s.mode === 'bebas' ? 'Eksplorasi Bebas' : 'Misi Utama'}`;
  $('#hud-daftar').innerHTML = PG.STASIUN.map((m) => {
    const st = PG.statusStasiun(m.id);
    const ikon = st === 'selesai' ? '✅' : PG.bisaMasuk(m.id) ? '▶️' : '🔒';
    return `<li data-id="${m.id}" class="${aktif?.meta.id === m.id ? 'aktif' : ''}"><span>${ikon}</span><span>${m.id}. ${m.judul}</span><span class="est">${String(m.est).replace('.', ',')}′</span></li>`;
  }).join('');
  UI.$$('#hud-daftar li').forEach((li) => { li.onclick = () => { $('#hud').classList.toggle('buka', false); teleport(+li.dataset.id); }; });
}
function bukaPanel(st) {
  panel.judul.innerHTML = `${st.meta.id}. ${UI.esc(st.meta.judul)} <span class="kecil">· ±${String(st.meta.est).replace('.', ',')} mnt</span>`;
  panel.body.replaceChildren(st.el);
  panel.root.classList.add('buka'); panel.root.classList.remove('mini');
}
function aktifkan(st) {
  if (aktif === st) return;
  if (aktif) aktif.obj.keluar?.();
  aktif = st;
  if (!st) { panel.root.classList.add('mini'); perbaruiHUD(); return; }
  if (!PG.bisaMasuk(st.meta.id)) {
    panel.judul.textContent = `🔒 Stasiun ${st.meta.id} terkunci`;
    const kunci = document.createElement('div');
    kunci.innerHTML = `<p>Selesaikan <b>Stasiun ${st.meta.id - 1}</b> terlebih dahulu. Ikuti jejak cahaya di lantai ✨</p><button class="btn" id="ke-terbuka">➜ Ke stasiun terbuka</button>`;
    panel.body.replaceChildren(kunci); panel.root.classList.add('buka'); panel.root.classList.remove('mini');
    kunci.querySelector('#ke-terbuka').onclick = () => teleport(stasiunBerikut());
    perbaruiHUD();
    return;
  }
  PG.masukStasiun(st.meta.id);
  bukaPanel(st);
  st.obj.masuk?.();
  perbaruiHUD();
}
function stasiunBerikut() {
  for (const m of PG.STASIUN) if (PG.statusStasiun(m.id) !== 'selesai' && PG.bisaMasuk(m.id)) return m.id;
  return 7;
}

// ---------------------------------------------------------------------
// Teleport & gerak
// ---------------------------------------------------------------------
function teleportKe(posDunia, lihatDunia) {
  rig.position.set(posDunia.x, 0, posDunia.z);
  const dx = lihatDunia.x - posDunia.x, dz = lihatDunia.z - posDunia.z;
  kontrol.yaw = Math.atan2(-dx, -dz); kontrol.pitch = -0.08;
  terapkanOrientasi();
}
function teleport(id) {
  const st = stasiun.find((s) => s.meta.id === id); if (!st) return;
  if (!PG.bisaMasuk(id)) { UI.toast(`🔒 Stasiun ${id} masih terkunci. Selesaikan Stasiun ${id - 1} dulu.`, 'warn'); }
  teleportKe(st.group.localToWorld(st.view.pos.clone()), st.group.localToWorld(st.lihat()));
  aktifkan(st);
}

const kontrol = { yaw: 0, pitch: 0, maju: 0, samping: 0, keys: {}, joy: { x: 0, y: 0 }, gyro: false, gyroData: null, gyroYaw0: 0 };
function terapkanOrientasi() {
  if (renderer.xr.isPresenting) return;
  rig.rotation.y = kontrol.yaw;
  if (kontrol.gyro && kontrol.gyroData) {
    const { alpha, beta, gamma } = kontrol.gyroData;
    const orient = THREE.MathUtils.degToRad(screen.orientation?.angle ?? window.orientation ?? 0);
    const e = new THREE.Euler(THREE.MathUtils.degToRad(beta), THREE.MathUtils.degToRad(alpha) - kontrol.gyroYaw0, -THREE.MathUtils.degToRad(gamma), 'YXZ');
    camera.quaternion.setFromEuler(e);
    camera.quaternion.multiply(new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)));
    camera.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -orient));
  } else {
    camera.rotation.set(kontrol.pitch, 0, 0, 'YXZ');
  }
}

function pasangKontrol() {
  const kanvas = renderer.domElement;
  let tekan = null;
  kanvas.addEventListener('pointerdown', (e) => {
    tekan = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, drag: false, id: e.pointerId };
    kanvas.setPointerCapture?.(e.pointerId);
    UI.sfx.ambient(true);
  });
  kanvas.addEventListener('pointermove', (e) => {
    if (tekan && e.pointerId === tekan.id) {
      const dx = e.clientX - tekan.x, dy = e.clientY - tekan.y;
      if (Math.hypot(e.clientX - tekan.x0, e.clientY - tekan.y0) > 6) tekan.drag = true;
      if (tekan.drag) {
        const k = e.pointerType === 'touch' ? 0.006 : 0.004;
        kontrol.yaw += dx * k; kontrol.pitch = THREE.MathUtils.clamp(kontrol.pitch + dy * k, -1.3, 1.3);
        terapkanOrientasi(); tutorial.selesaikan('lihat');
      }
      tekan.x = e.clientX; tekan.y = e.clientY;
    } else if (e.pointerType === 'mouse') hover(e);
  });
  const lepas = (e) => {
    if (tekan && !tekan.drag && e.type === 'pointerup') klikLayar(e.clientX, e.clientY);
    tekan = null;
  };
  kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas);
  kanvas.addEventListener('contextmenu', (e) => e.preventDefault());

  addEventListener('keydown', (e) => {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
    kontrol.keys[e.code] = true;
    if (/^Digit[1-7]$/.test(e.code)) teleport(+e.code.slice(5));
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) { tutorial.selesaikan('jalan'); UI.sfx.ambient(true); }
  });
  addEventListener('keyup', (e) => { kontrol.keys[e.code] = false; });
  addEventListener('blur', () => { kontrol.keys = {}; });

  // joystick virtual
  const joy = $('#joystick'), knob = $('#joystick i');
  let joyId = null;
  const joyGerak = (e) => {
    const r = joy.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy; const m = Math.hypot(dx, dy), max = r.width / 2 - 10;
    if (m > max) { dx *= max / m; dy *= max / m; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    kontrol.joy = { x: dx / max, y: dy / max };
    if (m > 10) tutorial.selesaikan('jalan');
  };
  joy.addEventListener('pointerdown', (e) => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); joyGerak(e); e.preventDefault(); });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyGerak(e); });
  const joyLepas = () => { joyId = null; knob.style.transform = ''; kontrol.joy = { x: 0, y: 0 }; };
  joy.addEventListener('pointerup', joyLepas); joy.addEventListener('pointercancel', joyLepas);

  // gyroscope (izin iOS)
  $('#btn-gyro').onclick = async () => {
    if (kontrol.gyro) { kontrol.gyro = false; $('#btn-gyro').style.background = ''; UI.toast('Gyroscope dimatikan. Geser layar untuk melihat.'); terapkanOrientasi(); return; }
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        const izin = await DeviceOrientationEvent.requestPermission(); if (izin !== 'granted') throw new Error('Izin sensor ditolak');
      }
      let dapat = false;
      const h = (e) => { if (e.alpha === null) return; if (!dapat) { dapat = true; kontrol.gyroYaw0 = THREE.MathUtils.degToRad(e.alpha) - kontrol.yaw * 0; } kontrol.gyroData = { alpha: e.alpha, beta: e.beta, gamma: e.gamma }; terapkanOrientasi(); tutorial.selesaikan('lihat'); };
      addEventListener('deviceorientation', h);
      kontrol.gyro = true; $('#btn-gyro').style.background = 'rgba(13,148,136,.8)';
      UI.toast('📱 Gyroscope aktif: gerakkan ponsel untuk melihat sekeliling.', 'ok');
      setTimeout(() => { if (!dapat) { kontrol.gyro = false; $('#btn-gyro').style.background = ''; UI.toast('Sensor gerak tidak tersedia di perangkat ini. Gunakan geser layar.', 'warn'); } }, 1500);
    } catch (err) { UI.toast(`Tidak bisa mengaktifkan gyroscope: ${UI.esc(err.message)}`, 'warn'); }
  };
  $('#btn-pusat').onclick = () => { teleportKe(new THREE.Vector3(0, 0, 9), new THREE.Vector3(0, 0, 0)); aktifkan(null); };
  $('#btn-next').onclick = () => teleport(stasiunBerikut());
  if (!SENTUH) $('#btn-gyro').style.display = 'none';
}

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function pilihDariRay(r) {
  const hits = r.intersectObjects(W.interaktif, true);
  for (const h of hits) {
    const o = W.cariHandler(h.object);
    if (o && W.terlihat(o)) return o;
  }
  return null;
}
function stasiunDari(o) { while (o) { if (o.userData.stasiunId) return o.userData.stasiunId; o = o.parent; } return null; }
function jalankanPilihan(o) {
  const sid = stasiunDari(o);
  const bolehTeleportJudul = o.userData.tip?.startsWith('Masuk ke Stasiun');
  if (sid && !PG.bisaMasuk(sid) && !bolehTeleportJudul) { UI.toast(`🔒 Stasiun ${sid} terkunci. Selesaikan Stasiun ${sid - 1} dulu.`, 'warn'); UI.sfx.salah(); return; }
  if (sid && aktif?.meta.id !== sid && !bolehTeleportJudul) aktifkan(stasiun.find((s) => s.meta.id === sid));
  UI.sfx.klik();
  try { o.userData.onSelect(o); } catch (e) { console.error(e); UI.toast('Terjadi kesalahan kecil pada interaksi ini.', 'err'); }
}
function klikLayar(x, y) {
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const o = pilihDariRay(ray);
  if (o) jalankanPilihan(o);
}
let hoverT = 0;
function hover(e) {
  const now = performance.now(); if (now - hoverT < 60) return; hoverT = now;
  ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const o = pilihDariRay(ray); const tip = $('#hover-tip');
  renderer.domElement.style.cursor = o ? 'pointer' : 'grab';
  if (o && o.userData.tip) { tip.style.display = 'block'; tip.textContent = o.userData.tip; tip.style.left = `${e.clientX + 14}px`; tip.style.top = `${e.clientY + 14}px`; }
  else tip.style.display = 'none';
}

function gerak(dt) {
  const k = kontrol.keys;
  let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) - kontrol.joy.y;
  let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + kontrol.joy.x;
  // thumbstick VR
  if (renderer.xr.isPresenting) {
    const sesi = renderer.xr.getSession();
    for (const src of sesi?.inputSources || []) {
      const ax = src.gamepad?.axes; if (!ax || ax.length < 4) continue;
      if (Math.abs(ax[3]) > 0.15) f -= ax[3]; if (Math.abs(ax[2]) > 0.15) s += ax[2];
    }
  }
  if (!f && !s) return;
  const kec = (k.ShiftLeft || k.ShiftRight ? 6 : 3.4) * dt;
  const arah = new THREE.Vector3(); camera.getWorldDirection(arah); arah.y = 0; arah.normalize();
  const kanan = new THREE.Vector3(-arah.z, 0, arah.x);
  rig.position.addScaledVector(arah, f * kec).addScaledVector(kanan, s * kec);
  const r = Math.hypot(rig.position.x, rig.position.z);
  if (r > 60) rig.position.multiplyScalar(60 / r);
}

function cekKedekatan() {
  const p = rig.position;
  let terdekat = null, dMin = Infinity;
  for (const st of stasiun) {
    const c = st.group.position; const d = Math.hypot(p.x - c.x, p.z - c.z);
    if (d < dMin) { dMin = d; terdekat = st; }
  }
  if (dMin < 9.2 && terdekat !== aktif) aktifkan(terdekat);
  else if (dMin > 12.5 && aktif) aktifkan(null);
}

// ---------------------------------------------------------------------
// WebXR VR: tombol, controller, gaze 1,5 detik
// ---------------------------------------------------------------------
let reticle, gazeRing, gazeTarget = null, gazeT = 0;
const GAZE_DETIK = 1.5;
async function pasangVR() {
  const slot = $('#vr-slot');
  let didukung = false;
  try { didukung = !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch { didukung = false; }
  if (didukung) {
    const b = VRButton.createButton(renderer); b.textContent = '🥽 Masuk VR'; slot.appendChild(b);
    const obs = new MutationObserver(() => { if (/ENTER VR/i.test(b.textContent)) b.textContent = '🥽 Masuk VR'; if (/EXIT VR/i.test(b.textContent)) b.textContent = '🚪 Keluar VR'; });
    obs.observe(b, { childList: true, characterData: true, subtree: true });
  } else {
    slot.innerHTML = `<div class="vr-msg">🥽 Mode VR headset tidak didukung di browser ini. Jelajahi dengan ${SENTUH ? 'joystick & geser layar' : 'mouse + W/A/S/D'}.</div>`;
    setTimeout(() => { slot.innerHTML = ''; }, 9000);
  }
  // reticle gaze
  reticle = new THREE.Mesh(new THREE.RingGeometry(0.012, 0.02, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true }));
  reticle.position.z = -1; reticle.renderOrder = 999; reticle.visible = false; camera.add(reticle);
  gazeRing = new THREE.Mesh(new THREE.RingGeometry(0.024, 0.034, 32, 1, 0, 0.01), new THREE.MeshBasicMaterial({ color: 0x14b8a6, depthTest: false, transparent: true }));
  gazeRing.position.z = -0.99; gazeRing.renderOrder = 1000; gazeRing.visible = false; camera.add(gazeRing);
  // controller
  const fac = new XRControllerModelFactory();
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i);
    const garis = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -6)]), new THREE.LineBasicMaterial({ color: 0x5eead4 }));
    c.add(garis); rig.add(c);
    c.addEventListener('select', () => {
      const m = new THREE.Matrix4().extractRotation(c.matrixWorld);
      ray.ray.origin.setFromMatrixPosition(c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(m);
      const o = pilihDariRay(ray); if (o) jalankanPilihan(o);
    });
    const grip = renderer.xr.getControllerGrip(i); grip.add(fac.createControllerModel(grip)); rig.add(grip);
  }
  renderer.xr.addEventListener('sessionstart', () => { reticle.visible = true; rig.rotation.y = kontrol.yaw; camera.rotation.set(0, 0, 0); UI.narasi('Mode VR aktif. Tatap objek selama 1,5 detik untuk memilih. Tatap papan judul stasiun untuk berpindah.'); });
  renderer.xr.addEventListener('sessionend', () => { reticle.visible = false; gazeRing.visible = false; terapkanOrientasi(); });
}
function updateGaze(dt) {
  if (!renderer.xr.isPresenting) return;
  const xrCam = renderer.xr.getCamera();
  const pos = new THREE.Vector3().setFromMatrixPosition(xrCam.matrixWorld);
  const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(xrCam.matrixWorld));
  ray.set(pos, dir);
  const o = pilihDariRay(ray);
  if (o !== gazeTarget) { gazeTarget = o; gazeT = 0; }
  if (o) {
    gazeT += dt;
    const p = Math.min(gazeT / GAZE_DETIK, 1);
    gazeRing.visible = true;
    gazeRing.geometry.dispose(); gazeRing.geometry = new THREE.RingGeometry(0.024, 0.034, 32, 1, Math.PI / 2, -p * Math.PI * 2);
    if (gazeT >= GAZE_DETIK) { jalankanPilihan(o); gazeT = -1.2; }
  } else gazeRing.visible = false;
}

// ---------------------------------------------------------------------
// Jejak cahaya ke stasiun berikutnya
// ---------------------------------------------------------------------
let jejak = [];
function buatJejak() {
  const g = new THREE.CircleGeometry(0.22, 12);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.06; scene.add(m); jejak.push(m);
  }
}
function updateJejak(t) {
  const tujuanId = stasiunBerikut();
  const st = stasiun.find((s) => s.meta.id === tujuanId);
  const selesaiSemua = PG.get().selesai;
  const tujuan = st ? st.group.localToWorld(st.view.pos.clone()) : new THREE.Vector3();
  const dari = rig.position;
  const jarak = Math.hypot(tujuan.x - dari.x, tujuan.z - dari.z);
  const tampil = !selesaiSemua && jarak > 2.5;
  jejak.forEach((m, i) => {
    m.visible = tampil;
    if (!tampil) return;
    const f = (i + 1) / (jejak.length + 1);
    m.position.x = dari.x + (tujuan.x - dari.x) * f; m.position.z = dari.z + (tujuan.z - dari.z) * f;
    const fase = (t * 1.5 - i * 0.25) % 2;
    m.material.opacity = 0.25 + 0.65 * Math.max(0, 1 - Math.abs(fase - 0.5));
    m.scale.setScalar(0.7 + 0.5 * Math.max(0, 1 - Math.abs(fase - 0.5)));
  });
}

// ---------------------------------------------------------------------
// Loop utama
// ---------------------------------------------------------------------
let t = 0, akumDetik = 0;
const _v = new THREE.Vector3();
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05); t += dt;
  gerak(dt);
  for (const st of stasiun) {
    const d = st.group.position.distanceTo(rig.position);
    if (d < 30 || st === aktif) st.obj.update?.(dt, t, st === aktif);
  }
  if (tutorial.orb?.visible) { tutorial.orb.rotation.y += dt; tutorial.orb.position.y = 1.5 + Math.sin(t * 2) * 0.1; }
  updateGaze(dt);
  updateJejak(t);
  akumDetik += dt;
  if (akumDetik > 0.5) {
    cekKedekatan();
    PG.tickGlobal(akumDetik);
    if (aktif && PG.bisaMasuk(aktif.meta.id)) { PG.tickStasiun(aktif.meta.id, akumDetik); cekPetunjuk(aktif); }
    // label CSS2D: sembunyikan bila jauh
    camera.getWorldPosition(_v);
    for (const l of labelList) { const p = l.getWorldPosition(new THREE.Vector3()); l.visible = p.distanceTo(_v) < 14; }
    akumDetik = 0;
  }
  renderer.render(scene, camera);
  if (!renderer.xr.isPresenting) labelRenderer.render(scene, camera);
}
function cekPetunjuk(st) {
  const s = PG.get().stasiun[st.meta.id];
  if (st.waktuPetunjuk || s.status === 'selesai' || PG.get().mode === 'bebas') return;
  if (s.detik > st.meta.est * 60 * 1.5) {
    st.waktuPetunjuk = true;
    UI.bukaChat(`Sepertinya Stasiun ${st.meta.id} cukup menantang 😊. Petunjuk kecil: ${st.obj.petunjuk || 'baca papan informasi dan coba ketuk modelnya satu per satu.'} Mau saya bantu dengan pertanyaan pemandu?`);
    PG.catat('petunjuk_otomatis', { stasiun: st.meta.id });
  }
}
function onResize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
}

// ---------------------------------------------------------------------
// Onboarding: identitas → tutorial kontrol → pre-test → misi
// ---------------------------------------------------------------------
const tutorial = {
  aktif: false, langkah: { lihat: false, jalan: false, klik: false }, orb: null, el: null,
  mulai() {
    this.aktif = true; this.orb.visible = true;
    teleportKe(new THREE.Vector3(0, 0, 9), new THREE.Vector3(0, 0, 0));
    this.el = document.createElement('div'); this.el.className = 'glass'; this.el.id = 'tutorial';
    Object.assign(this.el.style, { position: 'fixed', top: '70px', left: '50%', transform: 'translateX(-50%)', zIndex: 45, padding: '12px 16px', width: 'min(420px, calc(100vw - 16px))' });
    this.render(); document.body.appendChild(this.el);
    UI.narasi(SENTUH ? 'Tutorial singkat: geser layar untuk melihat, gunakan joystick kiri untuk berjalan, lalu ketuk bola oranye.' : 'Tutorial singkat: seret mouse untuk melihat, tekan W A S D untuk berjalan, lalu klik bola oranye.');
    this.batas = setTimeout(() => this.selesai(), 45000);
  },
  render() {
    if (!this.el) return;
    const L = this.langkah; const c = (b) => (b ? '✅' : '⬜');
    this.el.innerHTML = `<b>🎮 Tutorial kontrol (±30 detik)</b>
      <div>${c(L.lihat)} ${SENTUH ? 'Geser layar (atau aktifkan 📱 gyro) untuk melihat sekeliling' : 'Seret mouse untuk melihat sekeliling'}</div>
      <div>${c(L.jalan)} ${SENTUH ? 'Gunakan joystick kiri bawah untuk berjalan' : 'Tekan W/A/S/D (atau panah) untuk berjalan'}</div>
      <div>${c(L.klik)} ${SENTUH ? 'Ketuk' : 'Klik'} bola oranye bercahaya 🟠</div>
      <div class="kecil">Tips: tombol angka 1–7 = teleport ke stasiun. Di VR, tatap objek 1,5 detik.</div>
      <div class="baris"><button class="btn btn-ghost btn-kecil" id="tut-skip">Lewati tutorial</button></div>`;
    this.el.querySelector('#tut-skip').onclick = () => this.selesai();
  },
  selesaikan(k) {
    if (!this.aktif || this.langkah[k]) return;
    this.langkah[k] = true; UI.sfx.klik(); this.render();
    if (k === 'klik') { UI.sfx.ding(); this.orb.visible = false; }
    if (Object.values(this.langkah).every(Boolean)) setTimeout(() => this.selesai(), 600);
  },
  selesai() {
    if (!this.aktif) return;
    this.aktif = false; clearTimeout(this.batas); this.orb.visible = false; this.el?.remove();
    PG.catat('tutorial_selesai', { langkah: this.langkah });
    mulaiPretest();
  },
};

function mulaiAlur() {
  const s = PG.get();
  if (!s.identitas.nama) return formIdentitas();
  if (s.mode === 'misi' && !s.pretest) return tutorial.mulai();
  lanjutMisi(true);
}

function formIdentitas() {
  const m = UI.modal(`
    <div class="hero"><div style="font-size:2.6rem">🫁</div><h2>NAFAS-TB</h2><p class="tagline">"Lihat yang tak terlihat: jejak droplet nuclei, dari satu batuk hingga satu kota."</p></div>
    <p class="kecil">Laboratorium Imersif Epidemiologi Tuberkulosis · Epidemiologi Penyakit Menular · S1 Informatika Kesehatan, Universitas Sunan Gresik · Dosen: Fatati Larasati, S.KM., M.Epid.</p>
    <details><summary><b>🎯 Capaian pembelajaran</b></summary><ul class="cpmk kecil">
      <li>Menjelaskan rantai penularan TB secara airborne (agen, droplet nuclei, pejamu, lingkungan) dan riwayat alamiah TB (infeksi laten → TB aktif).</li>
      <li>Menganalisis faktor lingkungan (ventilasi, kepadatan, durasi paparan) dengan model Wells-Riley dan model kompartemen S-L-I-R.</li>
      <li>Menentukan prioritas investigasi kontak dan intervensi pengendalian TB berbasis data surveilans (termasuk SITB).</li></ul></details>
    <form id="f-id">
      <label>Nama lengkap <input name="nama" required maxlength="80" autocomplete="name"></label>
      <div class="grid2"><label>NIM <input name="nim" required maxlength="20" inputmode="numeric"></label><label>Kelas <input name="kelas" maxlength="20" placeholder="mis. IK-3A"></label></div>
      <p class="kecil">⏱️ Misi Utama ±15–20 menit: tutorial → pre-test 3 soal → 7 stasiun → post-test & refleksi. Data tersimpan di perangkat ini.</p>
      <div class="baris"><button class="btn" type="submit" name="mode" value="misi">🚀 Mulai Misi Utama</button>
      <button class="btn btn-ghost" type="submit" name="mode" value="bebas">🧭 Eksplorasi Bebas (dosen/demo)</button></div>
    </form>`, { tutup: false, lebar: 600 });
  const f = m.el.querySelector('#f-id');
  f.onsubmit = (e) => {
    e.preventDefault();
    const fd = new FormData(f); const mode = e.submitter?.value || 'misi';
    PG.setIdentitas({ nama: fd.get('nama').trim(), nim: fd.get('nim').trim(), kelas: fd.get('kelas').trim() });
    PG.setMode(mode); m.close(); UI.sfx.ambient(true);
    stasiun.forEach(perbaruiJudul); perbaruiHUD();
    if (mode === 'misi') tutorial.mulai();
    else { PG.mulaiMisi(); UI.toast('🧭 Mode Eksplorasi Bebas: semua stasiun terbuka.', 'ok'); lanjutMisi(); }
  };
}

function mulaiPretest() {
  const m = UI.modal('<div id="pre-box"></div>', { tutup: false });
  const box = m.el.querySelector('#pre-box');
  UI.renderKuis(box, PRETEST, {
    judul: '📝 Pre-test (3 soal)', tampilPembahasan: false,
    onSelesai: ({ skor, maks, jawaban }) => {
      PG.catatTes('pretest', { skor, maks, jawaban });
      box.innerHTML = `<h3>Pre-test selesai</h3><p>Skor Anda: <b class="angka">${skor}/${maks}</b>. Tidak apa-apa jika belum sempurna, kita akan membandingkannya dengan post-test nanti 📈</p><button class="btn" id="go">🫁 Mulai menjelajah</button>`;
      box.querySelector('#go').onclick = () => { m.close(); PG.mulaiMisi(); lanjutMisi(); };
    },
  });
}
function lanjutMisi(kembali = false) {
  const id = stasiunBerikut();
  UI.narasi(kembali ? `Selamat datang kembali! Lanjutkan ke Stasiun ${id}.` : 'Misi dimulai! Ikuti jejak cahaya kuning di lantai menuju Stasiun 1: Agen dan Droplet Nuclei.');
  if (PG.get().selesai) UI.toast('🎉 Misi sudah tamat. Mode Eksplorasi Bebas aktif.', 'ok');
}

// ---------------------------------------------------------------------
UI.initShell({ halaman: 'taman', konteks: () => ({ halaman: 'Taman NAFAS (VR)', stasiun: aktif ? `${aktif.meta.id}. ${aktif.meta.judul}` : 'alun-alun', mode: PG.get().mode }) });
init().catch((e) => { console.error(e); tampilError(e.message); });
