// =====================================================================
// NAFAS-TB · js/world.js
// Pustaka model 3D PROSEDURAL (tanpa file .glb): manusia, ruangan,
// partikel, papan teks (canvas texture, terbaca di VR), gauge risiko,
// paru & granuloma, basil MTB, pepohonan, rumah genteng, gerobak.
// =====================================================================
import * as THREE from 'three';
import { risikoRuang } from './epi.js';

// ---------------------------------------------------------------------
// Registri objek interaktif (dipakai raycaster di main.js / ar.js)
// ---------------------------------------------------------------------
export const interaktif = [];
/** Tandai objek dapat dipilih (klik/ketuk/gaze/controller). */
export function jadikanInteraktif(obj, onSelect, tip = '') {
  obj.userData.onSelect = onSelect; obj.userData.tip = tip;
  if (!interaktif.includes(obj)) interaktif.push(obj);
  return obj;
}
export function hapusInteraktif(root) {
  root.traverse((o) => { const i = interaktif.indexOf(o); if (i >= 0) interaktif.splice(i, 1); });
}
/** Cari pemilik onSelect terdekat dari objek hasil raycast. */
export function cariHandler(o) {
  while (o) { if (o.userData?.onSelect && o.visible !== false) return o; o = o.parent; }
  return null;
}
export function terlihat(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

export const mat = (color, opt = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0.05, flatShading: true, ...opt });
export const WARNA = { teal: 0x0d9488, langit: 0x0ea5e9, oranye: 0xf97316, merah: 0xdc2626, kuning: 0xeab308, hijau: 0x16a34a, biru: 0x2563eb, slate: 0x0f172a, putih: 0xf8fafc, genteng: 0xb45309, kayu: 0x8b5a2b };

// ---------------------------------------------------------------------
// Papan teks canvas (terbaca di VR)
// ---------------------------------------------------------------------
export function bungkusTeks(ctx, teks, maxW) {
  const out = [];
  for (const par of String(teks).split('\n')) {
    let baris = '';
    for (const kata of par.split(' ')) {
      const uji = baris ? `${baris} ${kata}` : kata;
      if (ctx.measureText(uji).width > maxW && baris) { out.push(baris); baris = kata; } else baris = uji;
    }
    out.push(baris);
  }
  return out;
}
export function buatPapan({ lebar = 2.4, tinggi = 1.4, px = 512, latar = 'rgba(15,23,42,0.92)', aksen = '#14b8a6' } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * tinggi / lebar);
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lebar, tinggi), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  const papan = {
    mesh, canvas: c, ctx: g, tex,
    tulis(judul, isi = '', opsi = {}) {
      const W = c.width, H = c.height, pad = W * 0.05;
      g.clearRect(0, 0, W, H);
      g.fillStyle = opsi.latar || latar; rounded(g, 0, 0, W, H, W * 0.04); g.fill();
      g.fillStyle = opsi.aksen || aksen; g.fillRect(0, 0, W, H * 0.035);
      let y = pad + H * 0.03;
      g.fillStyle = '#ffffff'; g.font = `800 ${Math.round(W * 0.058)}px 'Plus Jakarta Sans', sans-serif`; g.textBaseline = 'top';
      for (const l of bungkusTeks(g, judul, W - pad * 2)) { g.fillText(l, pad, y); y += W * 0.07; }
      y += W * 0.015;
      g.fillStyle = '#e2e8f0'; g.font = `500 ${Math.round(W * (opsi.kecil ? 0.036 : 0.042))}px 'Plus Jakarta Sans', sans-serif`;
      for (const l of bungkusTeks(g, isi, W - pad * 2)) { if (y > H - pad) break; g.fillText(l, pad, y); y += W * (opsi.kecil ? 0.048 : 0.056); }
      tex.needsUpdate = true;
    },
  };
  return papan;
}
function rounded(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

/** Label sprite (selalu menghadap kamera). */
export function labelSprite(teks, { warna = '#ffffff', latar = 'rgba(15,23,42,0.85)', skala = 0.5, font = 44 } = {}) {
  const c = document.createElement('canvas'); const g = c.getContext('2d');
  g.font = `700 ${font}px 'Plus Jakarta Sans', sans-serif`;
  const w = Math.ceil(g.measureText(teks).width) + 40; c.width = w; c.height = font + 30;
  g.font = `700 ${font}px 'Plus Jakarta Sans', sans-serif`;
  g.fillStyle = latar; rounded(g, 0, 0, w, c.height, 18); g.fill();
  g.fillStyle = warna; g.textBaseline = 'middle'; g.fillText(teks, 20, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true }));
  s.scale.set(skala * w / c.height, skala, 1);
  return s;
}
/** Sprite emoji (ikon faktor risiko melayang). */
export function emojiSprite(emoji, skala = 0.35) {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d');
  g.font = '72px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 48, 54);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true })); s.scale.set(skala, skala, 1);
  return s;
}

/** Tombol 3D (untuk keputusan di VR). */
export function tombol3D(teks, onSelect, { warna = '#0d9488', lebar = 1.2, tinggi = 0.34 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * tinggi / lebar); const g = c.getContext('2d');
  const gambar = (aktif = false) => {
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = aktif ? '#f97316' : warna; rounded(g, 4, 4, c.width - 8, c.height - 8, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 4; g.stroke();
    g.fillStyle = '#fff'; g.font = `800 ${Math.round(c.height * 0.42)}px 'Plus Jakarta Sans', sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(teks, c.width / 2, c.height / 2 + 2, c.width - 30);
    tex.needsUpdate = true;
  };
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.BoxGeometry(lebar, tinggi, 0.05), [mat(0x1e293b), mat(0x1e293b), mat(0x1e293b), mat(0x1e293b), new THREE.MeshBasicMaterial({ map: tex }), mat(0x1e293b)]);
  gambar(); m.userData.gambar = gambar;
  return jadikanInteraktif(m, onSelect, teks);
}

// ---------------------------------------------------------------------
// Manusia low-poly
// ---------------------------------------------------------------------
export function tinggiDariUsia(usia) {
  if (usia < 2) return 0.8; if (usia < 5) return 1.0; if (usia < 9) return 1.2; if (usia < 13) return 1.45; if (usia < 17) return 1.6; if (usia >= 65) return 1.58; return 1.7;
}
const KULIT = [0xc68642, 0xa0662f, 0xe0ac69, 0x8d5524];
export function buatManusia({ usia = 30, baju = 0x0ea5e9, nama = '', indeks = false, kulit } = {}) {
  const H = tinggiDariUsia(usia);
  const g = new THREE.Group(); g.name = nama || 'orang';
  const s = H / 1.7;
  const mKulit = mat(kulit ?? KULIT[Math.floor(Math.random() * KULIT.length)]);
  const mBaju = mat(indeks ? 0xdc2626 : baju);
  const mCelana = mat(0x334155);
  const kakiGeo = new THREE.CylinderGeometry(0.07 * s, 0.06 * s, 0.8 * s, 6);
  [-0.09, 0.09].forEach((x) => { const k = new THREE.Mesh(kakiGeo, mCelana); k.position.set(x * s, 0.4 * s, 0); g.add(k); });
  const badan = new THREE.Mesh(new THREE.CapsuleGeometry(0.17 * s, 0.38 * s, 2, 8), mBaju); badan.position.y = 1.08 * s; g.add(badan);
  const lenganGeo = new THREE.CylinderGeometry(0.05 * s, 0.045 * s, 0.55 * s, 6);
  const lengan = [-0.24, 0.24].map((x) => { const p = new THREE.Group(); p.position.set(x * s, 1.32 * s, 0); const l = new THREE.Mesh(lenganGeo, mBaju); l.position.y = -0.27 * s; p.add(l); g.add(p); return p; });
  const kepala = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15 * s, 1), mKulit); kepala.position.y = 1.52 * s; g.add(kepala);
  const rambut = new THREE.Mesh(new THREE.SphereGeometry(0.155 * s, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x1f2937)); rambut.position.y = 1.55 * s; g.add(rambut);
  [-0.05, 0.05].forEach((x) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018 * s, 6, 4), mat(0x111111)); m.position.set(x * s, 1.54 * s, 0.135 * s); g.add(m); });
  // masker
  const masker = new THREE.Mesh(new THREE.BoxGeometry(0.2 * s, 0.1 * s, 0.06 * s), mat(0xffffff)); masker.position.set(0, 1.47 * s, 0.13 * s); masker.visible = false; g.add(masker);
  // cincin lantai (prioritas)
  const cincin = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.36, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.9 }));
  cincin.rotation.x = -Math.PI / 2; cincin.position.y = 0.02; cincin.visible = false; g.add(cincin);
  g.userData.manusia = {
    tinggi: H, kepala, lengan, badan, masker, cincin, mulut: new THREE.Vector3(0, 1.47 * s, 0.18 * s),
    setMasker(jenis) {
      masker.visible = jenis !== 'tidak';
      masker.material.color.set(jenis === 'N95' ? 0x93c5fd : 0xe0f2fe);
      masker.scale.set(jenis === 'N95' ? 1.1 : 1, jenis === 'N95' ? 1.25 : 1, jenis === 'N95' ? 1.6 : 1);
    },
    setCincin(warna) { cincin.visible = !!warna; if (warna) cincin.material.color.set(warna); },
    batuk: 0,
  };
  return g;
}
/** Animasi kecil manusia (napas, batuk). Panggil setiap frame. */
export function animasiManusia(g, t, dt) {
  const m = g.userData.manusia; if (!m) return;
  m.badan.scale.x = 1 + Math.sin(t * 2 + g.id) * 0.02;
  if (m.batuk > 0) {
    m.batuk -= dt; const k = Math.sin((1 - m.batuk) * 20) * 0.15;
    m.kepala.rotation.x = Math.abs(k); m.lengan[1].rotation.x = -1.2;
  } else { m.kepala.rotation.x *= 0.9; m.lengan[1].rotation.x *= 0.9; }
}
export function posisiMulutDunia(g) { const v = g.userData.manusia.mulut.clone(); return g.localToWorld(v); }

// ---------------------------------------------------------------------
// Awan partikel (THREE.Points) dengan daur hidup
// ---------------------------------------------------------------------
let teksturBulat = null;
function teksturPartikel() {
  if (teksturBulat) return teksturBulat;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  teksturBulat = new THREE.CanvasTexture(c); return teksturBulat;
}
export class AwanPartikel {
  constructor(maks, { ukuran = 0.06 } = {}) {
    this.maks = maks;
    this.pos = new Float32Array(maks * 3); this.col = new Float32Array(maks * 3);
    this.vel = new Float32Array(maks * 3); this.umur = new Float32Array(maks); this.jenis = new Uint8Array(maks); this.hidup = new Uint8Array(maks);
    this.keluar = new Uint8Array(maks);
    for (let i = 0; i < maks; i++) this.pos[i * 3 + 1] = -999;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
    this.points = new THREE.Points(geo, new THREE.PointsMaterial({ size: ukuran, map: teksturPartikel(), vertexColors: true, transparent: true, depthWrite: false, sizeAttenuation: true }));
    this.points.frustumCulled = false;
    this.cursor = 0; this.jumlahHidup = 0;
  }
  spawn(x, y, z, vx, vy, vz, jenis, warna) {
    for (let n = 0; n < this.maks; n++) {
      const i = (this.cursor + n) % this.maks;
      if (!this.hidup[i]) {
        this.cursor = (i + 1) % this.maks;
        this.hidup[i] = 1; this.jenis[i] = jenis; this.umur[i] = 0; this.keluar[i] = 0;
        this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
        const c = new THREE.Color(warna); this.col.set([c.r, c.g, c.b], i * 3);
        this.jumlahHidup++;
        return i;
      }
    }
    return -1;
  }
  bunuh(i) { if (this.hidup[i]) { this.hidup[i] = 0; this.pos[i * 3 + 1] = -999; this.jumlahHidup--; } }
  bersihkan() { for (let i = 0; i < this.maks; i++) this.bunuh(i); }
  /** fn(i, p(offset), dt) → false untuk membunuh partikel */
  update(dt, fn) {
    for (let i = 0; i < this.maks; i++) {
      if (!this.hidup[i]) continue;
      this.umur[i] += dt;
      const o = i * 3;
      this.pos[o] += this.vel[o] * dt; this.pos[o + 1] += this.vel[o + 1] * dt; this.pos[o + 2] += this.vel[o + 2] * dt;
      if (fn && fn(i, o, dt) === false) this.bunuh(i);
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------
// Gauge risiko 3D (canvas)
// ---------------------------------------------------------------------
export function buatGauge({ lebar = 1.2 } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 340; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(lebar, lebar * 340 / 512), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  const set = (P, sub = '') => {
    g.clearRect(0, 0, 512, 340);
    g.fillStyle = 'rgba(15,23,42,.92)'; rounded(g, 0, 0, 512, 340, 30); g.fill();
    const cx = 256, cy = 230, r = 170;
    const seg = [[0, 0.05, '#16a34a'], [0.05, 0.2, '#eab308'], [0.2, 0.5, '#f97316'], [0.5, 1, '#dc2626']];
    for (const [a, b, w] of seg) { g.beginPath(); g.strokeStyle = w; g.lineWidth = 36; g.arc(cx, cy, r, Math.PI + a * Math.PI, Math.PI + b * Math.PI); g.stroke(); }
    const ang = Math.PI + Math.min(Math.max(P, 0), 1) * Math.PI;
    g.strokeStyle = '#fff'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(ang) * (r - 20), cy + Math.sin(ang) * (r - 20)); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.fill();
    g.font = "800 64px 'JetBrains Mono', monospace"; g.textAlign = 'center'; g.fillText(`${(P * 100).toFixed(1).replace('.', ',')}%`, cx, cy + 82);
    g.font = "600 26px 'Plus Jakarta Sans', sans-serif"; g.fillStyle = '#cbd5e1'; g.fillText(sub || 'Risiko infeksi per orang', cx, 40);
    tex.needsUpdate = true;
  };
  set(0);
  return { mesh, set };
}

// ---------------------------------------------------------------------
// Ruangan (dinding dengan jendela yang bisa dibuka)
// ---------------------------------------------------------------------
/**
 * @param {{panjang:number, lebar:number, tinggi:number, jendela:number, terbuka:number, pintu?:boolean, depanTransparan?:boolean}} o
 * Sumbu: panjang = sumbu X, lebar = sumbu Z. Depan = +Z.
 */
export function buatRuangan(o) {
  const { panjang: L, lebar: W, tinggi: H } = o;
  const g = new THREE.Group();
  const mDinding = mat(0xf5e6c8, { side: THREE.DoubleSide });
  const mDepan = mat(0xf5e6c8, { transparent: true, opacity: o.depanTransparan === false ? 1 : 0.28, side: THREE.DoubleSide, depthWrite: false });
  const lantai = new THREE.Mesh(new THREE.BoxGeometry(L, 0.06, W), mat(0xd6b98c)); lantai.position.y = 0.03; g.add(lantai);
  // pola ubin
  const ubin = new THREE.GridHelper(Math.max(L, W), Math.round(Math.max(L, W) / 0.5), 0xb08d5a, 0xb08d5a); ubin.position.y = 0.065; ubin.scale.set(L / Math.max(L, W), 1, W / Math.max(L, W)); g.add(ubin);
  const tebal = 0.08;
  const dindingBelakang = new THREE.Mesh(new THREE.BoxGeometry(L, H, tebal), mDinding); dindingBelakang.position.set(0, H / 2, -W / 2); g.add(dindingBelakang);
  const kiri = new THREE.Mesh(new THREE.BoxGeometry(tebal, H, W), mDinding); kiri.position.set(-L / 2, H / 2, 0); g.add(kiri);
  const kanan = new THREE.Mesh(new THREE.BoxGeometry(tebal, H, W), mDinding); kanan.position.set(L / 2, H / 2, 0); g.add(kanan);
  const depan = new THREE.Mesh(new THREE.BoxGeometry(L, H, tebal), mDepan); depan.position.set(0, H / 2, W / 2); depan.renderOrder = 2; g.add(depan);
  // plafon setengah (agar terlihat dari atas tetap terbuka)
  const list = new THREE.Mesh(new THREE.BoxGeometry(L + 0.1, 0.08, W + 0.1), mat(0x92400e)); list.position.y = H; list.scale.set(1, 1, 1); list.visible = false; g.add(list);
  const listTepi = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)), new THREE.LineBasicMaterial({ color: 0x92400e })); listTepi.position.y = H / 2; g.add(listTepi);

  // jendela: didistribusikan di dinding kiri, belakang, kanan
  const jendela = [];
  const n = Math.max(0, Math.min(o.jendela ?? 1, 8));
  const slot = [];
  const dindingList = [['belakang', L], ['kiri', W], ['kanan', W]];
  for (let i = 0; i < n; i++) slot.push(dindingList[i % 3][0]);
  const perDinding = { belakang: 0, kiri: 0, kanan: 0 };
  const totalPer = { belakang: slot.filter((s) => s === 'belakang').length, kiri: slot.filter((s) => s === 'kiri').length, kanan: slot.filter((s) => s === 'kanan').length };
  const jw = Math.min(0.9, Math.min(L, W) / 3), jh = Math.min(1.0, H * 0.4);
  slot.forEach((dinding, idx) => {
    const k = perDinding[dinding]++; const tot = totalPer[dinding];
    const panjangDinding = dinding === 'belakang' ? L : W;
    const posAlong = -panjangDinding / 2 + (panjangDinding * (k + 1)) / (tot + 1);
    const kusen = new THREE.Group();
    const kaca = new THREE.Mesh(new THREE.PlaneGeometry(jw, jh), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, side: THREE.DoubleSide }));
    const bingkai = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(jw, jh, 0.02)), new THREE.LineBasicMaterial({ color: 0x78350f }));
    // daun jendela berengsel di sisi kiri
    const daun = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(jw, jh, 0.04), mat(0x8b5a2b)); panel.position.x = jw / 2; daun.add(panel);
    const kacaDaun = new THREE.Mesh(new THREE.PlaneGeometry(jw * 0.7, jh * 0.7), new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide })); kacaDaun.position.set(jw / 2, 0, 0.025); daun.add(kacaDaun);
    daun.position.x = -jw / 2;
    kusen.add(kaca, bingkai, daun);
    const y = H * 0.55;
    if (dinding === 'belakang') { kusen.position.set(posAlong, y, -W / 2 + 0.06); }
    else if (dinding === 'kiri') { kusen.position.set(-L / 2 + 0.06, y, posAlong); kusen.rotation.y = Math.PI / 2; }
    else { kusen.position.set(L / 2 - 0.06, y, posAlong); kusen.rotation.y = -Math.PI / 2; }
    g.add(kusen);
    const j = { kusen, daun, kaca, terbuka: idx < (o.terbuka || 0), dinding, target: 0 };
    j.set = (buka) => { j.terbuka = buka; j.target = buka ? -1.9 : 0; kaca.material.color.set(buka ? 0x38bdf8 : 0x7dd3fc); };
    j.set(j.terbuka); daun.rotation.y = j.target;
    jendela.push(j);
  });
  // pintu (depan, kanan)
  let pintu = null;
  if (o.pintu) {
    const pw = 0.85, ph = Math.min(2.05, H - 0.2);
    const engsel = new THREE.Group(); engsel.position.set(L / 2 - 0.25 - pw, 0, W / 2 + 0.02);
    const daunPintu = new THREE.Mesh(new THREE.BoxGeometry(pw, ph, 0.05), mat(0x92400e)); daunPintu.position.set(pw / 2, ph / 2, 0); engsel.add(daunPintu);
    const gagang = new THREE.Mesh(new THREE.SphereGeometry(0.04), mat(0xfacc15, { metalness: 0.6 })); gagang.position.set(pw - 0.1, ph * 0.48, 0.05); engsel.add(gagang);
    g.add(engsel);
    pintu = { engsel, daun: daunPintu, terbuka: false, target: 0 };
    pintu.set = (buka) => { pintu.terbuka = buka; pintu.target = buka ? 1.6 : 0; };
  }
  const update = (dt) => {
    for (const j of jendela) j.daun.rotation.y += (j.target - j.daun.rotation.y) * Math.min(1, dt * 6);
    if (pintu) pintu.engsel.rotation.y += (pintu.target - pintu.engsel.rotation.y) * Math.min(1, dt * 6);
  };
  /** Posisi lokal titik keluar udara (jendela/pintu terbuka). */
  const bukaan = () => {
    const out = [];
    for (const j of jendela) if (j.terbuka) out.push(j.kusen.position.clone());
    if (pintu?.terbuka) out.push(new THREE.Vector3(pintu.engsel.position.x + 0.42, 1.0, W / 2));
    return out;
  };
  return { group: g, jendela, pintu, update, bukaan, L, W, H };
}

// ---------------------------------------------------------------------
// Kipas exhaust & lampu UVGI
// ---------------------------------------------------------------------
export function buatExhaust() {
  const g = new THREE.Group();
  const kotak = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.12), mat(0xe2e8f0)); g.add(kotak);
  const baling = new THREE.Group();
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.01), mat(0x64748b)); b.position.x = 0.1; const p = new THREE.Group(); p.rotation.z = (i * Math.PI) / 2; p.add(b); baling.add(p); }
  baling.position.z = 0.07; g.add(baling);
  const lampu = new THREE.Mesh(new THREE.SphereGeometry(0.03), new THREE.MeshBasicMaterial({ color: 0x64748b })); lampu.position.set(0.2, 0.2, 0.07); g.add(lampu);
  return { group: g, baling, lampu, nyala: false };
}
export function buatUVGI() {
  const g = new THREE.Group();
  const rumah = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 0.16), mat(0xe2e8f0)); g.add(rumah);
  const tabung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), new THREE.MeshBasicMaterial({ color: 0x475569 })); tabung.rotation.z = Math.PI / 2; tabung.position.y = -0.08; g.add(tabung);
  const cahaya = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.5, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  cahaya.rotation.z = Math.PI / 2; cahaya.position.x = 0.9; cahaya.scale.set(0.6, 2.6, 0.25); g.add(cahaya);
  return { group: g, tabung, cahaya };
}

// ---------------------------------------------------------------------
// Basil Mycobacterium tuberculosis
// ---------------------------------------------------------------------
export function buatBasil(skala = 1) {
  const g = new THREE.Group();
  const inti = new THREE.Mesh(new THREE.CapsuleGeometry(0.22 * skala, 1.1 * skala, 6, 16), new THREE.MeshStandardMaterial({ color: 0x7c3aed, roughness: 0.4, emissive: 0x2e1065 }));
  const lilin = new THREE.Mesh(new THREE.CapsuleGeometry(0.3 * skala, 1.15 * skala, 6, 16), new THREE.MeshStandardMaterial({ color: 0x22c55e, transparent: true, opacity: 0.35, roughness: 0.2, depthWrite: false }));
  const tonjolan = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.04 * skala, 6, 4), mat(0x86efac));
    const a = Math.random() * Math.PI * 2, y = (Math.random() - 0.5) * 1.2 * skala;
    b.position.set(Math.cos(a) * 0.3 * skala, y, Math.sin(a) * 0.3 * skala); tonjolan.add(b);
  }
  g.add(inti, lilin, tonjolan);
  g.rotation.z = Math.PI / 2.4;
  return { group: g, inti, lilin, tonjolan };
}

// ---------------------------------------------------------------------
// Paru-paru, bronkiolus, alveolus, makrofag, granuloma (Stasiun 2 & AR)
// ---------------------------------------------------------------------
export function buatModelParu(skala = 1) {
  const root = new THREE.Group(); root.scale.setScalar(skala);
  const merahMuda = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6, transparent: true, opacity: 0.85, flatShading: true });
  // Tahap A: paru utuh
  const paru = new THREE.Group();
  const lobusArr = [];
  const trakea = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.7, 10), mat(0xfbcfe8)); trakea.position.y = 1.55; paru.add(trakea);
  [-1, 1].forEach((sisi) => {
    const lobus = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12), merahMuda.clone()); lobus.scale.set(0.8, 1.35, 0.7); lobus.position.set(sisi * 0.5, 0.75, 0); paru.add(lobus);
    lobus.userData.sisi = sisi; lobusArr.push(lobus);
    const bronkus = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.5, 8), mat(0xfbcfe8)); bronkus.position.set(sisi * 0.22, 1.2, 0); bronkus.rotation.z = sisi * 0.9; paru.add(bronkus);
  });
  // lesi apeks (untuk reaktivasi)
  const lesi = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0xfde68a)); lesi.position.set(0.55, 1.25, 0.25); lesi.visible = false; paru.add(lesi);
  root.add(paru);

  // Tahap B: alveolus + makrofag (zoom)
  const alv = new THREE.Group(); alv.visible = false;
  const kantong = new THREE.Mesh(new THREE.SphereGeometry(0.9, 18, 14, 0, Math.PI * 1.6), new THREE.MeshStandardMaterial({ color: 0xfda4af, side: THREE.DoubleSide, transparent: true, opacity: 0.55, roughness: 0.5 }));
  kantong.position.y = 0.9; alv.add(kantong);
  const kapiler = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 6, 40), mat(0xdc2626)); kapiler.position.y = 0.9; kapiler.rotation.x = Math.PI / 2.3; alv.add(kapiler);
  const makrofag = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.6, flatShading: true })); makrofag.position.set(0, 0.7, 0.2); alv.add(makrofag);
  const basilKecil = [];
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.1, 3, 6), mat(0x7c3aed)); b.position.set((Math.random() - 0.5) * 1.2, 1.6 + Math.random() * 0.5, (Math.random() - 0.5) * 0.6); b.rotation.z = Math.random() * 3; alv.add(b); basilKecil.push(b); }
  root.add(alv);

  // Tahap C: granuloma
  const gran = new THREE.Group(); gran.visible = false;
  const kaseosa = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), mat(0xfef3c7)); kaseosa.position.y = 0.9; gran.add(kaseosa);
  const selImun = [];
  for (let i = 0; i < 46; i++) {
    const phi = Math.acos(2 * Math.random() - 1), th = Math.random() * Math.PI * 2, r = 0.42 + Math.random() * 0.25;
    const sel = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + Math.random() * 0.04, 0), mat(i % 3 === 0 ? 0x60a5fa : i % 3 === 1 ? 0xa78bfa : 0x34d399));
    sel.position.set(Math.sin(phi) * Math.cos(th) * r, 0.9 + Math.cos(phi) * r, Math.sin(phi) * Math.sin(th) * r);
    sel.userData.asal = sel.position.clone(); gran.add(sel); selImun.push(sel);
  }
  const fibrosis = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), new THREE.MeshStandardMaterial({ color: 0xe5e7eb, transparent: true, opacity: 0, wireframe: true })); fibrosis.position.y = 0.9; gran.add(fibrosis);
  const basilGran = [];
  for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.08, 3, 6), mat(0x7c3aed)); b.position.set((Math.random() - 0.5) * 0.3, 0.9 + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3); b.userData.asal = b.position.clone(); gran.add(b); basilGran.push(b); }
  root.add(gran);

  const TAHAP = [
    { judul: 'Inhalasi', isi: 'Droplet nuclei 1–5 µm terhirup melewati trakea dan bronkus, lolos dari bulu getar, lalu mencapai alveolus.' },
    { judul: 'Fagositosis', isi: 'Makrofag alveolar "menelan" basil. Pada banyak orang, basil langsung dihancurkan.' },
    { judul: 'Basil bertahan', isi: 'Dinding lilin asam mikolat membantu basil bertahan dan berkembang biak DI DALAM makrofag.' },
    { judul: 'Rekrutmen sel imun', isi: 'Sel T, makrofag lain, dan sel epiteloid berdatangan mengepung lokasi infeksi (imunitas seluler).' },
    { judul: 'Granuloma terbentuk', isi: 'Terbentuk "penjara" granuloma dengan inti nekrosis kaseosa. Basil terkurung: ini infeksi laten (ILTB), tidak bergejala, tidak menular.' },
    { judul: 'Dua jalan', isi: 'TERKENDALI: granuloma mengeras (fibrosis/kalsifikasi) → ILTB. REAKTIVASI: imunitas turun → granuloma mencair, membentuk kavitas yang terhubung bronkus → basil keluar saat batuk = TB aktif & MENULAR.' },
  ];
  const state = { tahap: 0, hasil: null, t: 0, belah: false };
  /** Belah paru: lobus bergeser & menipis sehingga bronkus/lesi terlihat. */
  const belah = (on) => { state.belah = on; };
  const setTahap = (i) => {
    state.tahap = i;
    paru.visible = i === 0 || state.hasil === 'pecah';
    alv.visible = i >= 1 && i <= 2;
    gran.visible = i >= 3 && !(state.hasil === 'pecah' && i >= 6);
    lesi.visible = state.hasil === 'pecah';
    if (i >= 3) selImun.forEach((s, k) => { s.visible = i >= 4 || k % 2 === 0; });
    fibrosis.material.opacity = 0;
    return TAHAP[Math.min(i, TAHAP.length - 1)];
  };
  const setHasil = (h) => { state.hasil = h; state.t = 0; };
  const update = (dt, t) => {
    state.t += dt;
    lobusArr.forEach((l) => {
      const tx = l.userData.sisi * (state.belah ? 0.95 : 0.5);
      l.position.x += (tx - l.position.x) * Math.min(1, dt * 4);
      l.rotation.y += ((state.belah ? l.userData.sisi * 0.6 : 0) - l.rotation.y) * Math.min(1, dt * 4);
      l.material.opacity += ((state.belah ? 0.45 : 0.85) - l.material.opacity) * Math.min(1, dt * 4);
    });
    if (alv.visible) {
      basilKecil.forEach((b, k) => {
        const tujuan = state.tahap >= 2 ? makrofag.position : new THREE.Vector3(Math.sin(t + k) * 0.5, 0.9 + Math.cos(t * 0.7 + k) * 0.3, 0.2);
        b.position.lerp(state.tahap >= 1 ? new THREE.Vector3(tujuan.x + Math.sin(k) * 0.1, tujuan.y + Math.cos(k) * 0.1, tujuan.z) : b.position, dt * 1.5);
      });
      makrofag.scale.setScalar(1 + Math.sin(t * 3) * 0.04 + (state.tahap >= 2 ? 0.15 : 0));
      makrofag.material.color.set(state.tahap >= 2 ? 0x818cf8 : 0x60a5fa);
    }
    if (gran.visible) {
      gran.rotation.y += dt * 0.3;
      const pecah = state.hasil === 'pecah', tahan = state.hasil === 'bertahan';
      selImun.forEach((s) => {
        const target = s.userData.asal.clone();
        if (pecah) target.sub(new THREE.Vector3(0, 0.9, 0)).multiplyScalar(1 + Math.min(state.t, 3) * 0.5).add(new THREE.Vector3(0, 0.9, 0));
        if (tahan) target.sub(new THREE.Vector3(0, 0.9, 0)).multiplyScalar(0.85).add(new THREE.Vector3(0, 0.9, 0));
        s.position.lerp(target, dt * 2);
      });
      kaseosa.material.color.set(pecah ? 0x78350f : tahan ? 0xf1f5f9 : 0xfef3c7);
      kaseosa.scale.setScalar(pecah ? 1 + Math.min(state.t, 3) * 0.4 : 1);
      fibrosis.material.opacity = tahan ? Math.min(state.t / 2, 0.7) : 0;
      basilGran.forEach((b, k) => {
        if (pecah) { b.position.y += dt * (0.3 + k * 0.05); b.position.x += Math.sin(t * 3 + k) * dt * 0.2; if (b.position.y > 2.3) b.position.copy(b.userData.asal); }
        else b.position.lerp(b.userData.asal, dt * 2);
      });
    }
    if (lesi.visible) lesi.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
  };
  return { root, TAHAP, setTahap, setHasil, update, state, belah };
}

// ---------------------------------------------------------------------
// Ruangan mini (Stasiun 7, AR, materi): diorama dengan partikel
// ---------------------------------------------------------------------
export function buatRuangMini(spec, { skalaMaks = 1.4, partikel = 160 } = {}) {
  const res = risikoRuang(spec);
  const g = new THREE.Group();
  const besar = Math.max(spec.panjang_m, spec.lebar_m);
  const k = skalaMaks / Math.max(besar, 3);
  const L = spec.panjang_m * k, W = spec.lebar_m * k, H = spec.tinggi_m * k;
  const alas = new THREE.Mesh(new THREE.CylinderGeometry(skalaMaks * 0.8, skalaMaks * 0.85, 0.08, 24), mat(0x334155)); alas.position.y = -0.04; g.add(alas);
  const kotak = new THREE.Group(); g.add(kotak);
  const lantai = new THREE.Mesh(new THREE.BoxGeometry(L, 0.02, W), mat(0xd6b98c)); kotak.add(lantai);
  const kaca = new THREE.Mesh(new THREE.BoxGeometry(L, H, W), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide })); kaca.position.y = H / 2; kotak.add(kaca);
  const tepi = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(L, H, W)), new THREE.LineBasicMaterial({ color: 0x0f766e })); tepi.position.y = H / 2; kotak.add(tepi);
  // orang (titik figur sederhana)
  const nTampil = Math.min(spec.orang, 24);
  for (let i = 0; i < nTampil; i++) {
    const sumber = i < spec.sumber;
    const tinggi = Math.min(1.7 * k, H * 0.8);
    const o = new THREE.Group();
    const badan = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * tinggi, 0.07 * tinggi, tinggi * 0.7, 6), mat(sumber ? 0xdc2626 : 0x0ea5e9)); badan.position.y = tinggi * 0.35; o.add(badan);
    const kepala = new THREE.Mesh(new THREE.SphereGeometry(0.1 * tinggi, 8, 6), mat(0xe0ac69)); kepala.position.y = tinggi * 0.82; o.add(kepala);
    const m = sumber ? spec.masker_sumber : spec.masker_penerima;
    if (m !== 'tidak') { const mk = new THREE.Mesh(new THREE.BoxGeometry(0.14 * tinggi, 0.07 * tinggi, 0.06 * tinggi), mat(m === 'N95' ? 0x93c5fd : 0xffffff)); mk.position.set(0, tinggi * 0.78, 0.09 * tinggi); o.add(mk); }
    const kol = Math.ceil(Math.sqrt(nTampil)); const r = Math.floor(i / kol), c = i % kol;
    o.position.set(-L / 2 + (L * (c + 0.5)) / kol, 0.01, -W / 2 + (W * (r + 0.5)) / Math.ceil(nTampil / kol));
    kotak.add(o);
  }
  // panah ventilasi
  const nPanah = Math.min(6, Math.round(spec.ach / 2));
  for (let i = 0; i < nPanah; i++) {
    const p = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    p.rotation.z = -Math.PI / 2; p.position.set(L / 2 + 0.08, H * (0.25 + 0.5 * (i / Math.max(1, nPanah - 1 || 1))), (i % 2 ? 1 : -1) * W * 0.2); kotak.add(p);
  }
  // partikel: kepadatan ∝ konsentrasi relatif (dosis per jam) dibatasi
  const konsentrasi = (spec.sumber * 10 * (1 - ({ tidak: 0, bedah: 0.5, N95: 0.9 }[spec.masker_sumber] || 0))) / Math.max(spec.ach * spec.panjang_m * spec.lebar_m * spec.tinggi_m, 1);
  const n = Math.max(6, Math.min(partikel, Math.round(Math.sqrt(konsentrasi) * partikel * 1.3)));
  const awan = new AwanPartikel(n, { ukuran: 0.045 });
  for (let i = 0; i < n; i++) awan.spawn((Math.random() - 0.5) * L * 0.95, Math.random() * H * 0.95, (Math.random() - 0.5) * W * 0.95, (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.05, 1, 0xf97316);
  kotak.add(awan.points);
  const lbl = labelSprite(`${spec.label} · ${spec.nama}`, { skala: 0.16, font: 40 }); lbl.position.y = H + 0.22; g.add(lbl);
  const update = (dt) => {
    awan.update(dt, (i, o) => {
      if (Math.abs(awan.pos[o]) > L * 0.48) awan.vel[o] *= -1;
      if (awan.pos[o + 1] < 0.02 || awan.pos[o + 1] > H * 0.97) awan.vel[o + 1] *= -1;
      if (Math.abs(awan.pos[o + 2]) > W * 0.48) awan.vel[o + 2] *= -1;
      return true;
    });
  };
  return { group: g, kotak, update, hasil: res, label: lbl, ukuran: { L, W, H } };
}

// ---------------------------------------------------------------------
// Pemandangan kampung kota (low-poly)
// ---------------------------------------------------------------------
export function buatPohon(tinggi = 3) {
  const g = new THREE.Group();
  const batang = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, tinggi * 0.45, 6), mat(0x7c4a1e)); batang.position.y = tinggi * 0.22; g.add(batang);
  const warna = [0x15803d, 0x16a34a, 0x22c55e][Math.floor(Math.random() * 3)];
  for (let i = 0; i < 3; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(tinggi * (0.32 - i * 0.06), 0), mat(warna)); d.position.y = tinggi * (0.55 + i * 0.18); g.add(d); }
  return g;
}
export function buatRumah(warnaDinding = 0xfef3c7, skala = 1) {
  const g = new THREE.Group(); g.scale.setScalar(skala);
  const d = new THREE.Mesh(new THREE.BoxGeometry(3, 2.2, 2.6), mat(warnaDinding)); d.position.y = 1.1; g.add(d);
  const atap = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.4, 4), mat(WARNA.genteng)); atap.position.y = 2.9; atap.rotation.y = Math.PI / 4; atap.scale.set(1.05, 1, 0.9); g.add(atap);
  const pintu = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.4, 0.05), mat(0x78350f)); pintu.position.set(0, 0.7, 1.31); g.add(pintu);
  [-0.95, 0.95].forEach((x) => { const j = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.05), mat(0x7dd3fc)); j.position.set(x, 1.3, 1.31); g.add(j); });
  return g;
}
export function buatGerobak() {
  const g = new THREE.Group();
  const bak = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 0.8), mat(0x0ea5e9)); bak.position.y = 0.85; g.add(bak);
  const kaca = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.5, 0.7), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.4 })); kaca.position.y = 1.45; g.add(kaca);
  const atap = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 1.1), mat(0xdc2626)); atap.position.y = 1.95; g.add(atap);
  [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.2), mat(0x92400e)); t.position.set(x * 1.05, 1.4, z * 1.3); g.add(t); });
  [-0.5, 0.5].forEach((z) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 14), mat(0x1f2937)); r.position.set(0.3, 0.3, z); g.add(r); });
  const lbl = labelSprite('🍜 Bakso Pak Gresik', { skala: 0.3 }); lbl.position.y = 2.3; g.add(lbl);
  return g;
}
export function buatLampuJalan() {
  const g = new THREE.Group();
  const tiang = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.4, 6), mat(0x334155)); tiang.position.y = 1.7; g.add(tiang);
  const kap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfef9c3 })); kap.position.y = 3.45; g.add(kap);
  return g;
}
