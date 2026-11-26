// =====================================================================
// NAFAS-TB · js/epi.js
// Mesin hitung epidemiologi: Wells-Riley, ACH ruang, model S-L-I-R,
// R efektif. Semua kunci jawaban kuantitatif dihitung DI SINI
// (bukan oleh GenAI) sebagai pengaman halusinasi.
// =====================================================================

/** Asumsi pedagogis default (bisa diubah pengguna di Stasiun 3 / Lab Kalkulator). */
export const ASUMSI = {
  q: 10,          // quanta/jam per sumber (asumsi pedagogis)
  p: 0.48,        // laju napas m³/jam (istirahat/aktivitas ringan)
  efisiensiMasker: { tidak: 0, bedah: 0.5, N95: 0.9 },
  standarIsolasiACH: 12, // rekomendasi ruang isolasi airborne (WHO/CDC)
};

/** Komponen ventilasi kamar kos 3×3×2,7 m (asumsi pedagogis). */
export const ACH_KOMPONEN = {
  dasar: 0.5,   // kebocoran alami (ruang tertutup)
  jendela: 2.5, // per jendela dibuka (ventilasi silang sederhana)
  pintu: 1.5,
  exhaust: 6,
  uvgi: 6,      // "ACH ekuivalen" dari UVGI ruang atas
};

export function efisiensi(jenis, eff = ASUMSI.efisiensiMasker) {
  const v = eff[jenis];
  return typeof v === 'number' ? Math.min(Math.max(v, 0), 0.99) : 0;
}

/**
 * Persamaan Wells-Riley.  P = 1 − exp(−I·q·p·t / Q)
 * @returns {{P:number,dosis:number,qe:number,pe:number,Q:number}}
 */
export function wellsRiley({
  I = 1, q = ASUMSI.q, p = ASUMSI.p, t = 1, Q,
  maskerSumber = 'tidak', maskerPenerima = 'tidak', eff = ASUMSI.efisiensiMasker,
}) {
  const qe = q * (1 - efisiensi(maskerSumber, eff));
  const pe = p * (1 - efisiensi(maskerPenerima, eff));
  const Qs = Math.max(Number(Q) || 0, 0.001);
  const dosis = (I * qe * pe * t) / Qs;
  return { P: 1 - Math.exp(-dosis), dosis, qe, pe, Q: Qs };
}

export const volumeRuang = (l, w, h) => l * w * h;
export const ventilasiQ = (volume, ach) => volume * ach;

/** ACH total ruang Stasiun 3 dari status objek. */
export function hitungACH({ jendelaTerbuka = 0, pintuTerbuka = false, exhaust = false, uvgi = false } = {}) {
  const ventilasi = ACH_KOMPONEN.dasar + jendelaTerbuka * ACH_KOMPONEN.jendela +
    (pintuTerbuka ? ACH_KOMPONEN.pintu : 0) + (exhaust ? ACH_KOMPONEN.exhaust : 0);
  const eACH = ventilasi + (uvgi ? ACH_KOMPONEN.uvgi : 0);
  return { ventilasi, eACH };
}

/** Risiko satu ruangan berskema 6.2. */
export function risikoRuang(r, opsi = {}) {
  const volume = volumeRuang(r.panjang_m, r.lebar_m, r.tinggi_m);
  const res = wellsRiley({
    I: r.sumber, t: r.jam, Q: ventilasiQ(volume, r.ach),
    maskerSumber: r.masker_sumber, maskerPenerima: r.masker_penerima,
    q: opsi.q ?? ASUMSI.q, p: opsi.p ?? ASUMSI.p, eff: opsi.eff ?? ASUMSI.efisiensiMasker,
  });
  const rentan = Math.max(r.orang - r.sumber, 0);
  return { ...res, volume, rentan, kasusBaru: res.P * rentan };
}

/** Kunci soal visual: label ruangan dengan P tertinggi/terendah (dihitung aplikasi). */
export function kunciVisual(ruangan, jenis = 'tertinggi') {
  const hasil = ruangan.map((r) => ({ label: r.label, ...risikoRuang(r) }));
  const urut = [...hasil].sort((a, b) => a.P - b.P);
  const pilih = jenis === 'terendah' ? urut[0] : urut[urut.length - 1];
  return { kunci: pilih.label, hasil };
}

// ---------------------------------------------------------------------
// Model kompartemen S-L-I-R edukatif (BUKAN model resmi program)
// S rentan · L laten (ILTB) · I TB aktif · R diobati/sembuh · T tuntas TPT
// (R dan T ditampilkan bersama sebagai "biru" di kota)
// ---------------------------------------------------------------------
export const SLIR_DASAR = {
  N: 100000,
  mu: 1 / 70,     // kematian/kelahiran alami per tahun
  f: 0.1,         // proporsi progresi cepat setelah infeksi
  eps: 0.0015,    // laju reaktivasi laten per tahun
  x: 0.35,        // kerentanan relatif reinfeksi (L dan R)
  delta: 0.8,     // laju deteksi & mulai pengobatan per tahun
  s: 0.86,        // keberhasilan pengobatan
  gamma: 0.1,     // sembuh spontan per tahun
  muTB: 0.12,     // kematian akibat TB per tahun (tanpa pengobatan)
  rho: 0.005,     // kekambuhan dari R per tahun
  tau: 0.004,     // laju TPT (laten → terlindungi) per tahun
  beta: 10,       // dikalibrasi otomatis
};

function turunan(st, p) {
  const { S, L, I, R } = st;
  const T = st.T || 0;
  const N = S + L + I + R + T;
  const lam = (p.beta * I) / N;
  const infBaru = lam * S;
  const reinfL = p.x * lam * L;
  const reinfR = p.x * lam * R;
  const reinfT = p.x * lam * T;
  const progCepat = p.f * infBaru + p.f * reinfL + p.f * reinfR + p.f * reinfT;
  const reaktivasi = p.eps * L;
  const kambuh = p.rho * R;
  const keluarI = (p.delta * p.s + p.gamma) * I;
  const matiTB = p.muTB * I;
  const dS = p.mu * N + matiTB - lam * S - p.mu * S; // kematian diganti kelahiran → N konstan
  const dL = (1 - p.f) * infBaru + (1 - p.f) * (reinfR + reinfT) - p.f * reinfL - reaktivasi - p.tau * L - p.mu * L;
  const dI = progCepat + reaktivasi + kambuh - keluarI - matiTB - p.mu * I;
  const dR = keluarI - reinfR - kambuh - p.mu * R;
  const dT = p.tau * L - reinfT - p.mu * T;
  return { dS, dL, dI, dR, dT, insidens: progCepat + reaktivasi + kambuh, infBaru, matiTB };
}

export function langkahSLIR(st, p, dt) {
  const d = turunan(st, p);
  return {
    st: {
      S: Math.max(st.S + d.dS * dt, 0), L: Math.max(st.L + d.dL * dt, 0),
      I: Math.max(st.I + d.dI * dt, 0), R: Math.max(st.R + d.dR * dt, 0),
      T: Math.max((st.T || 0) + d.dT * dt, 0),
    },
    insidens: d.insidens, matiTB: d.matiTB,
  };
}

export function keseimbangan(p, tahun = 400, dt = 0.1) {
  let st = { S: p.N * 0.7, L: p.N * 0.28, I: p.N * 0.004, R: p.N * 0.016, T: 0 };
  let ins = 0;
  for (let i = 0; i < tahun / dt; i++) { const r = langkahSLIR(st, p, dt); st = r.st; ins = r.insidens; }
  return { st, insidens: ins };
}

/** Cari β agar insidens keseimbangan ≈ target per 100.000 (default Indonesia ±371). */
export function kalibrasiBeta(target = 371, dasar = SLIR_DASAR) {
  let lo = 1, hi = 60;
  for (let k = 0; k < 28; k++) {
    const mid = (lo + hi) / 2;
    const ins = keseimbangan({ ...dasar, beta: mid }, 300, 0.2).insidens;
    if (ins < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

/** Terjemahkan alokasi anggaran (poin 0–50 per intervensi) menjadi parameter. */
export function parameterIntervensi(dasar, alokasi = {}) {
  const e = (k) => Math.sqrt(Math.min(Math.max(alokasi[k] || 0, 0), 50) / 50);
  const p = { ...dasar };
  p.delta = dasar.delta + 1.2 * e('acf');
  p.tau = dasar.tau + 0.06 * e('tpt');
  p.beta = dasar.beta * (1 - 0.3 * e('ventilasi'));
  p.s = Math.min(dasar.s + 0.1 * e('pmo'), 0.97);
  p.rho = dasar.rho * (1 - 0.5 * e('pmo'));
  p.f = dasar.f * (1 - 0.25 * e('gizi'));
  p.eps = dasar.eps * (1 - 0.25 * e('gizi'));
  p.cakupanTPT = 8 + 64 * e('tpt'); // % kontak serumah (ilustrasi)
  return p;
}

/**
 * Indeks penularan mentah (pendekatan generasi berikutnya, disederhanakan).
 * Gunakan rEfektif() yang sudah dinormalisasi: pada keseimbangan endemis R = 1.
 */
export function indeksPenularan(p, st) {
  const T = st.T || 0;
  const N = st.S + st.L + st.I + st.R + T;
  const D = 1 / (p.delta * p.s + p.gamma + p.mu + p.muTB);
  const peluangAktif = p.f + (1 - p.f) * (p.eps / (p.eps + p.tau + p.mu));
  return p.beta * D * ((st.S / N) * peluangAktif + p.x * p.f * ((st.L + st.R + T) / N)) * (1 + p.rho * 2);
}
/** R efektif ternormalisasi terhadap keseimbangan dasar (dasar = 1,00). */
export function rEfektif(p, st, pembagi = 1) {
  return indeksPenularan(p, st) / pembagi;
}

/** Jalankan simulasi N tahun dari keadaan awal. Mengembalikan insidens tahunan per 100.000. */
export function simulasiSLIR(p, awal, tahun = 10, dt = 0.05) {
  let st = { ...awal };
  const out = { tahun: [0], insidens: [], kasusAktif: [st.I], komposisi: [{ ...st }], kematian: 0, kasusTotal: 0 };
  const langkahPerTahun = Math.round(1 / dt);
  out.insidens.push(turunan(st, p).insidens);
  for (let y = 1; y <= tahun; y++) {
    let insTahun = 0, mati = 0;
    for (let i = 0; i < langkahPerTahun; i++) {
      const r = langkahSLIR(st, p, dt); st = r.st; insTahun += r.insidens * dt; mati += r.matiTB * dt;
    }
    out.tahun.push(y); out.insidens.push(insTahun); out.kasusAktif.push(st.I);
    out.komposisi.push({ ...st }); out.kematian += mati; out.kasusTotal += insTahun;
  }
  out.rEffMentah = indeksPenularan(p, st);
  out.akhir = st;
  return out;
}

/** Utilitas format. */
export const pct = (x, d = 1) => `${(x * 100).toFixed(d).replace('.', ',')}%`;
export const num = (x, d = 0) => Number(x).toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d });
