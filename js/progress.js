// =====================================================================
// NAFAS-TB · js/progress.js
// Timer, skor, badge, log interaksi, penyimpanan localStorage, ekspor JSON.
// =====================================================================
const KEY = 'nafas_tb_progress_v1';
const KEY_HASIL = 'nafas_tb_hasil_list_v1';

export const STASIUN = [
  { id: 1, judul: 'Agen & Droplet Nuclei', est: 2, badge: 'Pemburu Droplet' },
  { id: 2, judul: 'Patogenesis: Inhalasi → Granuloma', est: 2.5, badge: null },
  { id: 3, judul: 'Lab Ventilasi Wells-Riley', est: 3, badge: 'Arsitek Ventilasi' },
  { id: 4, judul: 'Investigasi Kontak', est: 3, badge: 'Detektif Kontak' },
  { id: 5, judul: 'Simulator Epidemi Kota', est: 3, badge: 'Perencana Eliminasi' },
  { id: 6, judul: 'Dashboard Surveilans', est: 1.5, badge: 'Analis Surveilans' },
  { id: 7, judul: 'Uji Visual & Refleksi', est: 2.5, badge: null },
];

export const INTERAKSI = {
  A: 'Manipulasi ventilasi (Stasiun 3)',
  B: 'Prediksi progresi pejamu (Stasiun 2)',
  C: 'Prioritas investigasi kontak (Stasiun 4)',
  D: 'Alokasi anggaran intervensi (Stasiun 5)',
  E: 'Bandingkan 3 ruangan (Stasiun 7)',
};

function kosong() {
  return {
    versi: 1, aplikasi: 'NAFAS-TB',
    identitas: { nama: '', nim: '', kelas: '' },
    mode: 'misi', mulai: null, selesai: null, detikAktif: 0,
    stasiun: Object.fromEntries(STASIUN.map((s) => [s.id, { status: s.id === 1 ? 'buka' : 'kunci', mulai: null, selesai: null, detik: 0, skor: 0 }])),
    interaksi: {}, pretest: null, posttest: null, rubrikAI: [], badge: [], miskonsepsi: [], refleksi: '', log: [],
  };
}

let state = muat();
const listeners = new Set();

function muat() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && s.versi === 1) return { ...kosong(), ...s }; }
  } catch (e) { console.warn('Progres tidak dapat dimuat', e); }
  return kosong();
}
export function simpan() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn('Gagal menyimpan progres', e); }
  listeners.forEach((fn) => fn(state));
}
export const get = () => state;
export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function reset() { state = kosong(); simpan(); }
export function setIdentitas(identitas) { state.identitas = { ...state.identitas, ...identitas }; simpan(); }
export function setMode(mode) {
  state.mode = mode;
  if (mode === 'bebas') Object.values(state.stasiun).forEach((s) => { if (s.status === 'kunci') s.status = 'buka'; });
  simpan();
}
export function mulaiMisi() { if (!state.mulai) state.mulai = new Date().toISOString(); simpan(); }

export function catat(jenis, data = {}) {
  state.log.push({ t: new Date().toISOString(), detik: Math.round(state.detikAktif), jenis, ...data });
  if (state.log.length > 400) state.log.shift();
  simpan();
}

export function masukStasiun(id) {
  const s = state.stasiun[id];
  if (!s) return;
  if (!s.mulai) s.mulai = new Date().toISOString();
  catat('masuk_stasiun', { stasiun: id });
}
export function tickStasiun(id, dt) { const s = state.stasiun[id]; if (s && s.status !== 'selesai') s.detik += dt; }
export function tickGlobal(dt) { if (state.mulai && !state.selesai) state.detikAktif += dt; }

export function statusStasiun(id) { return state.stasiun[id]?.status || 'kunci'; }
export function bisaMasuk(id) { return state.mode === 'bebas' || statusStasiun(id) !== 'kunci'; }

export function selesaiStasiun(id, skor = 0) {
  const s = state.stasiun[id];
  if (!s) return;
  const sudah = s.status === 'selesai';
  s.status = 'selesai'; s.selesai = s.selesai || new Date().toISOString(); s.skor = Math.max(s.skor, skor);
  const next = state.stasiun[id + 1];
  if (next && next.status === 'kunci') next.status = 'buka';
  const meta = STASIUN.find((x) => x.id === id);
  if (!sudah && meta?.badge && skor >= 2) beriBadge(meta.badge);
  catat('selesai_stasiun', { stasiun: id, skor });
  if (id === 7) { state.selesai = state.selesai || new Date().toISOString(); state.mode = 'bebas'; setMode('bebas'); }
  simpan();
}

export function beriBadge(nama) { if (!state.badge.includes(nama)) { state.badge.push(nama); simpan(); return true; } return false; }

/** Catat hasil interaksi A–E: skor 0–3. */
export function catatInteraksi(kode, { skor, benar = null, pilihan = null, detail = null }) {
  const lama = state.interaksi[kode];
  state.interaksi[kode] = {
    kode, nama: INTERAKSI[kode], skor: Math.max(0, Math.min(3, Math.round(skor))), benar, pilihan, detail,
    waktu: new Date().toISOString(), percobaan: (lama?.percobaan || 0) + 1,
  };
  catat('interaksi', { kode, skor, benar, pilihan });
}
export function catatTes(jenis, { skor, maks, jawaban }) {
  state[jenis] = { skor, maks, jawaban, waktu: new Date().toISOString() };
  catat(jenis, { skor, maks });
}
export function catatRubrik(r) {
  state.rubrikAI.push({ ...r, waktu: new Date().toISOString() });
  (r.miskonsepsi || []).forEach((m) => tambahMiskonsepsi(m));
  simpan();
}
export function tambahMiskonsepsi(m) { if (m && !state.miskonsepsi.includes(m)) { state.miskonsepsi.push(m); simpan(); } }
export function setRefleksi(t) { state.refleksi = t; simpan(); }

export function ringkasan() {
  const pre = state.pretest ? state.pretest.skor / state.pretest.maks : null;
  const post = state.posttest ? state.posttest.skor / state.posttest.maks : null;
  let nGain = null;
  if (pre !== null && post !== null) nGain = pre >= 1 ? (post >= 1 ? 1 : 0) : (post - pre) / (1 - pre);
  const skorInteraksi = Object.values(state.interaksi).reduce((a, b) => a + b.skor, 0);
  const rubrik = state.rubrikAI.length ? state.rubrikAI.reduce((a, b) => a + (b.skor || 0), 0) / state.rubrikAI.length : null;
  const total = (state.pretest?.skor || 0) + skorInteraksi + (state.posttest?.skor || 0) + (rubrik ? Math.round(rubrik) : 0);
  const maks = 3 + 15 + 5 + 3;
  return { pre, post, nGain, skorInteraksi, rubrik, total, maks, durasiMenit: state.detikAktif / 60 };
}

export function eksporObjek() {
  return { ...state, ringkasan: ringkasan(), diekspor: new Date().toISOString(), userAgent: navigator.userAgent };
}
export function unduhJSON() {
  const data = eksporObjek();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  const nama = (state.identitas.nim || state.identitas.nama || 'mahasiswa').replace(/[^\w-]+/g, '_');
  a.href = URL.createObjectURL(blob); a.download = `NAFAS-TB_${nama}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  simpanKeDaftarLokal();
}
/** Simpan salinan hasil ke daftar lokal agar dosen.html di perangkat yang sama bisa membaca. */
export function simpanKeDaftarLokal() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY_HASIL) || '[]');
    const data = eksporObjek();
    const idx = list.findIndex((x) => x.identitas?.nim && x.identitas.nim === data.identitas.nim);
    if (idx >= 0) list[idx] = data; else list.push(data);
    localStorage.setItem(KEY_HASIL, JSON.stringify(list.slice(-200)));
  } catch (e) { console.warn(e); }
}
export function daftarLokal() { try { return JSON.parse(localStorage.getItem(KEY_HASIL) || '[]'); } catch { return []; } }

export function formatWaktu(detik) {
  const d = Math.max(0, Math.floor(detik));
  return `${String(Math.floor(d / 60)).padStart(2, '0')}:${String(d % 60).padStart(2, '0')}`;
}
