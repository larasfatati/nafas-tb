// =====================================================================
// NAFAS-TB · js/ai.js
// Lapisan Generative AI: provider (Gemini / OpenAI-compatible / proxy),
// prompt sistem, ekstraksi & validasi JSON, retry 1×, fallback offline,
// pembatasan kuota, status indikator.
// =====================================================================
import { SKENARIO, SOAL_VISUAL, BANK_SOAL, AIRA_OFFLINE, AIRA_DEFAULT, AIRA_MEDIS, nilaiAlasanOffline, REFLEKSI_OFFLINE } from './scenario-bank.js';
import { kunciVisual } from './epi.js';

const KEY = 'nafas_tb_ai_settings_v1';
const BATAS_SESI = 15;

export const PROMPT = {
  skenario: 'Anda adalah epidemiolog TB Indonesia. Buat SATU skenario investigasi kontak TB yang realistis untuk konteks Indonesia (nama dan setting lokal, mis. Gresik/Jawa Timur). Variasikan setting, jumlah kontak (4–8), dan faktor risiko. Keluarkan HANYA JSON sesuai skema. Jangan sertakan teks lain.',
  visual: 'Buat soal perbandingan risiko penularan TB airborne berupa 3 ruangan berbeda yang dapat dirender 3D. Variasikan volume, ACH, jumlah orang, durasi, dan masker sehingga jawabannya tidak trivial. Keluarkan HANYA JSON.',
  pg: 'Anda dosen Epidemiologi Penyakit Menular untuk mahasiswa S1 Informatika Kesehatan semester 3 di Indonesia. Buat soal pilihan ganda konseptual tentang tuberkulosis (airborne, patogenesis, ILTB vs TB aktif, Wells-Riley, investigasi kontak, TPT, surveilans/SITB) yang konsisten dengan pedoman WHO dan Kemenkes RI, level Taksonomi Bloom C2–C4. Keluarkan HANYA JSON.',
  rubrik: 'Nilai alasan mahasiswa dengan rubrik 0–3 (0 = tidak relevan, 1 = menyebut faktor tanpa logika, 2 = logis tetapi kurang lengkap, 3 = logis, lengkap, berbasis faktor risiko & durasi paparan). Beri umpan balik ≤ 60 kata, nada suportif, identifikasi miskonsepsi bila ada. Keluarkan JSON: { "skor": 0-3, "umpan_balik": string, "miskonsepsi": [string], "saran_belajar": string }.',
  aira: 'Anda adalah asisten AI yang berperan sebagai Ibu Fatati (Fatati Larasati, S.KM., M.Epid.), dosen Epidemiologi Penyakit Menular di Universitas Sunan Gresik. Sapa diri Anda "Ibu" atau "Ibu Fatati" dan sapa mahasiswa dengan "Anda". Hangat, ramah, memakai analogi sehari-hari khas Indonesia, berbahasa Indonesia baku yang santai. Gaya Sokratik: JANGAN langsung memberi jawaban kuis; bertanya balik dan beri petunjuk bertahap. Hanya bahas TB dan epidemiologi penyakit menular; jika ada keluhan medis pribadi, arahkan ke Puskesmas/fasilitas kesehatan. Ingatkan bahwa angka dari model di aplikasi adalah ilustrasi edukatif. Jawaban maksimal 120 kata. Keluarkan JSON: { "jawaban": string }.',
  refleksi: 'Anda asisten AI yang berperan sebagai Ibu Fatati (Fatati Larasati, S.KM., M.Epid.), dosen Universitas Sunan Gresik. Tanggapi refleksi satu kalimat mahasiswa Informatika Kesehatan tentang apa yang akan ia lakukan berbeda. Beri apresiasi spesifik, satu saran konkret terkait sistem informasi TB (mis. SITB, kualitas data, pelacakan mangkir), ≤ 60 kata. Keluarkan JSON: { "tanggapan": string }.',
};

const SKEMA_SKENARIO = `{"judul": string, "setting": "rumah"|"kos"|"pesantren"|"lapas"|"kelas"|"angkot"|"puskesmas"|"pabrik", "narasi": string (<=60 kata), "ruang": {"panjang_m": number, "lebar_m": number, "tinggi_m": number, "jumlah_jendela": int, "jendela_terbuka": int, "ach": number}, "kasus_indeks": {"nama": string, "usia": int, "hasil_lab": "TCM MTB terdeteksi"|"BTA positif"|"klinis", "lama_batuk_minggu": int, "kavitas": boolean}, "kontak": [{"id": "K1", "nama": string, "usia": int, "hubungan": string, "jam_paparan_per_hari": number, "faktor_risiko": [string], "gejala": [string]}], "kunci": {"prioritas_tinggi": [id], "prioritas_sedang": [id], "pemantauan": [id], "tindakan": {"K1": [string]}, "pembahasan": string}}`;
const SKEMA_VISUAL = `{"pertanyaan": string, "jenis": "tertinggi"|"terendah", "ruangan": [{"label": "A", "nama": string, "panjang_m": n, "lebar_m": n, "tinggi_m": n, "ach": n, "orang": int, "sumber": int, "jam": n, "masker_sumber": "tidak"|"bedah"|"N95", "masker_penerima": "tidak"|"bedah"|"N95"} x3 (label A,B,C)], "pembahasan": string}`;
const SKEMA_PG = `{"soal": [{"teks": string, "opsi": [4 string], "kunci": 0-3, "pembahasan": string, "level_bloom": "C2"|"C3"|"C4"}]}`;
export const TINDAKAN = ['skrining gejala', 'rontgen dada', 'TCM', 'uji infeksi (TST/IGRA)', 'TPT', 'rujuk'];

// ---------------------------------------------------------------------
// Pengaturan
// ---------------------------------------------------------------------
export function getSettings() {
  try { return { provider: 'gemini', apiKey: '', model: '', baseUrl: '', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return { provider: 'gemini', apiKey: '', model: '', baseUrl: '' }; }
}
export function saveSettings(s) { localStorage.setItem(KEY, JSON.stringify(s)); emitStatus(); }
export function aiTersedia() {
  const s = getSettings();
  if (!s.model && s.provider !== 'proxy') return false;
  if (s.provider === 'proxy') return !!s.baseUrl;
  if (s.provider === 'openai') return !!s.apiKey && !!s.baseUrl;
  return !!s.apiKey;
}
function hitungPanggilan() { return Number(sessionStorage.getItem('nafas_ai_calls') || 0); }
function tambahPanggilan() { sessionStorage.setItem('nafas_ai_calls', String(hitungPanggilan() + 1)); }
export function sisaKuota() { return Math.max(0, BATAS_SESI - hitungPanggilan()); }

const statusListeners = new Set();
let statusTerakhir = { aktif: false, pesan: '' };
export function onStatus(fn) { statusListeners.add(fn); fn(status()); return () => statusListeners.delete(fn); }
export function status() {
  const aktif = aiTersedia() && sisaKuota() > 0;
  return { aktif, label: aktif ? '🤖 AI aktif' : '📦 Mode offline (bank soal)', sisa: sisaKuota(), pesan: statusTerakhir.pesan };
}
function emitStatus(pesan) { if (pesan !== undefined) statusTerakhir.pesan = pesan; const s = status(); statusListeners.forEach((f) => f(s)); }

// ---------------------------------------------------------------------
// Pemanggilan provider
// ---------------------------------------------------------------------
async function panggilMentah({ system, user, temperature = 0.9 }) {
  const s = getSettings();
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 30000);
  try {
    if (s.provider === 'gemini') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(s.model)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const j = await res.json();
      return j?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    }
    if (s.provider === 'openai') {
      const base = s.baseUrl.replace(/\/+$/, '');
      const kirim = (withFormat) => fetch(`${base}/chat/completions`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.apiKey}` },
        body: JSON.stringify({
          model: s.model, temperature,
          messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
          ...(withFormat ? { response_format: { type: 'json_object' } } : {}),
        }),
      });
      let res = await kirim(true);
      if (res.status === 400) res = await kirim(false); // endpoint yang tidak mendukung response_format
      if (!res.ok) throw new Error(`OpenAI-compatible HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const j = await res.json();
      return j?.choices?.[0]?.message?.content || '';
    }
    // proxy kustom: { system, user, model, json:true } → { text } | bentuk Gemini | bentuk OpenAI
    const res = await fetch(s.baseUrl, {
      method: 'POST', signal: ctrl.signal,
      headers: { 'Content-Type': 'application/json', ...(s.apiKey ? { Authorization: `Bearer ${s.apiKey}` } : {}) },
      body: JSON.stringify({ system, user, model: s.model || undefined, json: true, temperature }),
    });
    if (!res.ok) throw new Error(`Proxy HTTP ${res.status}`);
    const j = await res.json();
    return j.text ?? j?.candidates?.[0]?.content?.parts?.[0]?.text ?? j?.choices?.[0]?.message?.content ?? JSON.stringify(j);
  } finally { clearTimeout(to); }
}

/** Ambil objek JSON dari teks (menangani pagar ```json dan teks pengantar). */
export function ekstrakJSON(teks) {
  if (typeof teks !== 'string') return teks;
  let t = teks.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch { /* lanjut */ }
  const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a >= 0 && b > a) return JSON.parse(t.slice(a, b + 1));
  throw new Error('Respons bukan JSON');
}

/**
 * Panggil AI → parse → validasi. Retry 1× bila gagal. Kembalikan null bila
 * AI tidak tersedia / gagal (pemanggil wajib memakai fallback).
 */
export async function mintaJSON({ system, user, validasi, temperature }) {
  if (!aiTersedia()) return null;
  if (sisaKuota() <= 0) { emitStatus('Kuota AI sesi ini habis (maks. 15). Beralih ke bank offline.'); return null; }
  for (let percobaan = 1; percobaan <= 2; percobaan++) {
    try {
      tambahPanggilan(); emitStatus('');
      const teks = await panggilMentah({ system, user: percobaan === 2 ? `${user}\n\nPENTING: respons sebelumnya tidak valid. Keluarkan HANYA JSON valid sesuai skema.` : user, temperature });
      const obj = ekstrakJSON(teks);
      const hasil = validasi ? validasi(obj) : obj;
      if (hasil) return hasil;
      console.warn(`[AI] percobaan ${percobaan}: JSON tidak lolos validasi`, obj);
    } catch (e) {
      console.warn(`[AI] percobaan ${percobaan} gagal:`, e.message);
      emitStatus(`AI gagal: ${e.message.slice(0, 80)}`);
    }
    if (sisaKuota() <= 0) break;
  }
  return null;
}

// ---------------------------------------------------------------------
// Validator manual
// ---------------------------------------------------------------------
const isNum = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const isStr = (v, max = 2000) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const clamp = (v, lo, hi) => Math.min(Math.max(Number(v), lo), hi);
const SETTING = ['rumah', 'kos', 'pesantren', 'lapas', 'kelas', 'angkot', 'puskesmas', 'pabrik'];
const MASKER = ['tidak', 'bedah', 'N95'];

export function validasiSkenario(o) {
  if (!o || typeof o !== 'object') return null;
  if (!isStr(o.judul, 200) || !SETTING.includes(o.setting) || !isStr(o.narasi, 800)) return null;
  const r = o.ruang;
  if (!r || !isNum(r.panjang_m, 1, 30) || !isNum(r.lebar_m, 1, 30) || !isNum(r.tinggi_m, 1, 10) || !isNum(r.ach, 0, 20)) return null;
  // dimensi bangunan 2–30 m kecuali angkot (kabin kendaraan)
  if (o.setting !== 'angkot' && (r.panjang_m < 2 || r.lebar_m < 2)) return null;
  r.jumlah_jendela = Math.round(clamp(r.jumlah_jendela ?? 1, 0, 8));
  r.jendela_terbuka = Math.round(clamp(r.jendela_terbuka ?? 0, 0, r.jumlah_jendela));
  const ki = o.kasus_indeks;
  if (!ki || !isStr(ki.nama, 80) || !isNum(ki.usia, 0, 110)) return null;
  if (!['TCM MTB terdeteksi', 'BTA positif', 'klinis'].includes(ki.hasil_lab)) ki.hasil_lab = 'klinis';
  ki.lama_batuk_minggu = Math.round(clamp(ki.lama_batuk_minggu ?? 2, 0, 52));
  ki.kavitas = !!ki.kavitas;
  if (!Array.isArray(o.kontak) || o.kontak.length < 3 || o.kontak.length > 10) return null;
  const ids = new Set();
  for (const [i, k] of o.kontak.entries()) {
    if (!isStr(k.nama, 80) || !isNum(k.usia, 0, 110)) return null;
    k.id = isStr(k.id, 6) ? k.id : `K${i + 1}`;
    if (ids.has(k.id)) k.id = `K${i + 1}`;
    ids.add(k.id);
    k.hubungan = isStr(k.hubungan, 120) ? k.hubungan : 'kontak';
    k.jam_paparan_per_hari = clamp(k.jam_paparan_per_hari ?? 1, 0, 24);
    k.faktor_risiko = Array.isArray(k.faktor_risiko) ? k.faktor_risiko.filter((x) => isStr(x, 60)).slice(0, 4) : [];
    k.gejala = Array.isArray(k.gejala) ? k.gejala.filter((x) => isStr(x, 60)).slice(0, 4) : [];
  }
  // Validasi kunci: setiap id tepat satu kali. Jika tidak, hitung kunci berbasis aturan.
  const kc = o.kunci || {};
  const semua = [...(kc.prioritas_tinggi || []), ...(kc.prioritas_sedang || []), ...(kc.pemantauan || [])];
  const valid = semua.length === ids.size && new Set(semua).size === ids.size && semua.every((x) => ids.has(x));
  if (!valid) {
    console.warn('[AI] kunci prioritas tidak konsisten → memakai kunci berbasis aturan aplikasi');
    o.kunci = { ...kunciAturan(o), pembahasan: isStr(kc.pembahasan) ? kc.pembahasan : kunciAturan(o).pembahasan };
  }
  if (!o.kunci.tindakan || typeof o.kunci.tindakan !== 'object') o.kunci.tindakan = kunciAturan(o).tindakan;
  if (!isStr(o.kunci.pembahasan)) o.kunci.pembahasan = kunciAturan(o).pembahasan;
  o.sumber = 'ai';
  return o;
}

/** Kunci prioritas berbasis aturan program (dipakai bila kunci AI tidak valid). */
export function kunciAturan(sk) {
  const tinggi = [], sedang = [], pantau = [], tindakan = {};
  const infeksius = sk.kasus_indeks.hasil_lab !== 'klinis' || sk.kasus_indeks.kavitas;
  for (const k of sk.kontak) {
    const f = k.faktor_risiko.join(' ').toLowerCase();
    const bergejala = k.gejala.length > 0;
    const rentanBerat = k.usia < 5 || /hiv|odhiv|anti-tnf|imunosupresi/.test(f);
    const rentan = /diabetes|dm|malnutrisi|gizi|perokok|rokok|lansia|hamil|kehamilan/.test(f);
    const erat = k.jam_paparan_per_hari >= 8 || /serumah|sekamar|satu kamar|satu sel|istri|suami|anak|cucu/.test(k.hubungan.toLowerCase());
    let level;
    if (bergejala || rentanBerat || (erat && (infeksius || rentan))) level = 'tinggi';
    else if (erat || rentan || k.jam_paparan_per_hari >= 3) level = 'sedang';
    else level = 'pantau';
    (level === 'tinggi' ? tinggi : level === 'sedang' ? sedang : pantau).push(k.id);
    const t = ['skrining gejala'];
    if (level !== 'pantau') t.push('rontgen dada');
    if (bergejala) t.push('TCM');
    else if (level === 'tinggi') t.push('TPT');
    else if (level === 'sedang') t.push('uji infeksi (TST/IGRA)');
    tindakan[k.id] = t;
  }
  return { prioritas_tinggi: tinggi, prioritas_sedang: sedang, pemantauan: pantau, tindakan, pembahasan: 'Kunci disusun dengan aturan: kontak bergejala, balita, ODHIV, dan kontak erat (serumah/≥8 jam/hari) dengan kasus infeksius diprioritaskan tinggi; kontak erat atau dengan faktor risiko lain prioritas sedang.' };
}

export function validasiVisual(o) {
  if (!o || !isStr(o.pertanyaan, 400) || !['tertinggi', 'terendah'].includes(o.jenis)) return null;
  if (!Array.isArray(o.ruangan) || o.ruangan.length !== 3) return null;
  const labels = ['A', 'B', 'C'];
  for (const [i, r] of o.ruangan.entries()) {
    r.label = labels[i];
    if (!isStr(r.nama, 80)) r.nama = `Ruang ${labels[i]}`;
    if (!isNum(r.panjang_m, 1, 30) || !isNum(r.lebar_m, 1, 30) || !isNum(r.tinggi_m, 1, 10)) return null;
    if (!isNum(r.ach, 0.1, 20) || !isNum(r.jam, 0.1, 24)) return null;
    r.orang = Math.round(clamp(r.orang, 2, 80)); r.sumber = Math.round(clamp(r.sumber, 1, Math.max(1, r.orang - 1)));
    r.masker_sumber = MASKER.includes(r.masker_sumber) ? r.masker_sumber : 'tidak';
    r.masker_penerima = MASKER.includes(r.masker_penerima) ? r.masker_penerima : 'tidak';
  }
  if (!isStr(o.pembahasan, 1500)) o.pembahasan = '';
  o.sumber = 'ai';
  return o;
}

export function validasiPG(o, n = 5) {
  const arr = Array.isArray(o?.soal) ? o.soal : null;
  if (!arr || arr.length < Math.min(n, 1)) return null;
  const ok = arr.filter((s) => isStr(s.teks, 600) && Array.isArray(s.opsi) && s.opsi.length === 4 && s.opsi.every((x) => isStr(x, 300)) && Number.isInteger(s.kunci) && s.kunci >= 0 && s.kunci <= 3)
    .map((s) => ({ ...s, pembahasan: isStr(s.pembahasan) ? s.pembahasan : '', level_bloom: /^C[1-6]$/.test(s.level_bloom) ? s.level_bloom : 'C2', sumber: 'ai' }));
  return ok.length >= Math.min(n, 3) ? ok.slice(0, n) : null;
}

export function validasiRubrik(o) {
  if (!o || !Number.isFinite(Number(o.skor))) return null;
  return {
    skor: Math.round(clamp(o.skor, 0, 3)), umpan_balik: isStr(o.umpan_balik) ? o.umpan_balik : 'Terima kasih atas alasannya.',
    miskonsepsi: Array.isArray(o.miskonsepsi) ? o.miskonsepsi.filter((x) => isStr(x, 200)).slice(0, 4) : [],
    saran_belajar: isStr(o.saran_belajar) ? o.saran_belajar : '', sumber: 'ai',
  };
}

// ---------------------------------------------------------------------
// Fitur GenAI (semua dengan fallback)
// ---------------------------------------------------------------------
const acak = (arr) => arr[Math.floor(Math.random() * arr.length)];
const salin = (o) => JSON.parse(JSON.stringify(o));
let skenarioTerakhir = -1;

export async function buatSkenario() {
  const settingAcak = acak(SETTING);
  const hasil = await mintaJSON({
    system: PROMPT.skenario,
    user: `Setting yang diminta kali ini: "${settingAcak}". Skema JSON:\n${SKEMA_SKENARIO}\nPilihan tindakan yang boleh dipakai: ${TINDAKAN.join(', ')}.`,
    validasi: validasiSkenario,
  });
  if (hasil) return hasil;
  let i; do { i = Math.floor(Math.random() * SKENARIO.length); } while (i === skenarioTerakhir && SKENARIO.length > 1);
  skenarioTerakhir = i;
  return { ...salin(SKENARIO[i]), sumber: 'offline' };
}

let visualTerakhir = -1;
/** Soal visual 3 ruangan; kunci SELALU dihitung ulang dengan Wells-Riley. */
export async function buatSoalVisual() {
  let soal = await mintaJSON({ system: PROMPT.visual, user: `Skema:\n${SKEMA_VISUAL}\nGunakan konteks ruangan di Indonesia.`, validasi: validasiVisual });
  if (!soal) {
    let i; do { i = Math.floor(Math.random() * SOAL_VISUAL.length); } while (i === visualTerakhir && SOAL_VISUAL.length > 1);
    visualTerakhir = i; soal = { ...salin(SOAL_VISUAL[i]), sumber: 'offline' };
  }
  const { kunci, hasil } = kunciVisual(soal.ruangan, soal.jenis);
  if (soal.kunci && soal.kunci !== kunci) console.info(`[Pengaman] kunci AI (${soal.kunci}) ≠ hitungan Wells-Riley (${kunci}); memakai hitungan aplikasi.`);
  soal.kunci = kunci; soal.hasil = hasil;
  return soal;
}

export async function buatSoalPG(n = 5) {
  const soal = await mintaJSON({ system: PROMPT.pg, user: `Buat ${n} soal. Skema:\n${SKEMA_PG}`, validasi: (o) => validasiPG(o, n) });
  if (soal) return soal;
  return [...BANK_SOAL].sort(() => Math.random() - 0.5).slice(0, n).map((s) => ({ ...s, sumber: 'offline' }));
}

export async function nilaiAlasan({ skenario, keputusan, alasan }) {
  const ringkas = {
    kasus_indeks: skenario.kasus_indeks, ruang: skenario.ruang,
    kontak: skenario.kontak.map((k) => ({ id: k.id, nama: k.nama, usia: k.usia, hubungan: k.hubungan, jam: k.jam_paparan_per_hari, faktor: k.faktor_risiko, gejala: k.gejala })),
    kunci_acuan: { tinggi: skenario.kunci.prioritas_tinggi, sedang: skenario.kunci.prioritas_sedang, pemantauan: skenario.kunci.pemantauan },
  };
  const hasil = await mintaJSON({
    system: PROMPT.rubrik, temperature: 0.3,
    user: `SKENARIO: ${JSON.stringify(ringkas)}\nKEPUTUSAN MAHASISWA: ${JSON.stringify(keputusan)}\nALASAN MAHASISWA: "${alasan}"`,
    validasi: validasiRubrik,
  });
  return hasil || nilaiAlasanOffline(alasan, { skenario, keputusan });
}

export async function tanyaAira(riwayat, konteks) {
  const terakhir = riwayat[riwayat.length - 1]?.text || '';
  if (/(saya|aku|ibu saya|bapak saya|anak saya).*(batuk|sakit|demam|sesak|keringat)|apakah saya (kena|terkena|sakit)/i.test(terakhir)) return { jawaban: AIRA_MEDIS, sumber: 'aturan' };
  const hasil = await mintaJSON({
    system: PROMPT.aira, temperature: 0.7,
    user: `KONTEKS APLIKASI: ${JSON.stringify(konteks)}\nRIWAYAT:\n${riwayat.slice(-8).map((m) => `${m.role === 'user' ? 'Mahasiswa' : 'Ibu Fatati'}: ${m.text}`).join('\n')}\n\nBalas pesan terakhir mahasiswa.`,
    validasi: (o) => (isStr(o?.jawaban, 3000) ? o : null),
  });
  if (hasil) return { ...hasil, sumber: 'ai' };
  return { jawaban: jawabOffline(terakhir, konteks), sumber: 'offline' };
}

function jawabOffline(teks, konteks) {
  const t = teks.toLowerCase();
  if (/sederhana/.test(t)) return 'Versi sederhananya: TB menular lewat udara seperti asap yang melayang. Makin sempit dan tertutup ruangannya, makin pekat "asap"-nya, makin besar peluang terhirup. Bagian mana yang ingin kita bedah lebih dalam? 🙂';
  if (/contoh di indonesia|indonesia/.test(t)) return 'Contoh nyata: kamar kos 3×3 m tanpa jendela terbuka, asrama pesantren yang padat, atau sel lapas. Indonesia peringkat ke-2 beban TB dunia. Dari contoh itu, faktor lingkungan apa yang paling mudah diubah?';
  if (/informatika/.test(t)) return 'Hubungannya erat! Investigasi kontak menghasilkan data yang harus tercatat di SITB agar kontak tidak "hilang". Coba pikirkan: data apa saja dari kartu kontak di Stasiun 4 yang perlu dicatat supaya TPT bisa dipantau?';
  const cocok = AIRA_OFFLINE.find((x) => x.kunci.some((k) => t.includes(k)));
  if (cocok) return cocok.jawab;
  if (konteks?.stasiun) return `Anda sedang di Stasiun ${konteks.stasiun}. ${AIRA_DEFAULT}`;
  return AIRA_DEFAULT;
}

export async function tanggapiRefleksi(teks) {
  const hasil = await mintaJSON({ system: PROMPT.refleksi, temperature: 0.7, user: `Refleksi mahasiswa: "${teks}"`, validasi: (o) => (isStr(o?.tanggapan, 1500) ? o : null) });
  return hasil ? { ...hasil, sumber: 'ai' } : { tanggapan: acak(REFLEKSI_OFFLINE), sumber: 'offline' };
}

export const TEKS_TUNGGU = [
  'Ibu Fatati sedang mengocok tabung reaksi… 🧪', 'Menghitung droplet nuclei satu per satu… 🌫️', 'Membuka jendela agar idenya segar… 🪟',
  'Menelusuri kontak di Gresik… 🗺️', 'Mewarnai basil tahan asam… 🔴', 'Menyeduh kopi epidemiolog… ☕',
];
