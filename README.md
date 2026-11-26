# 🫁 NAFAS-TB — Laboratorium Imersif Epidemiologi Tuberkulosis

> *"Lihat yang tak terlihat: jejak droplet nuclei, dari satu batuk hingga satu kota."*

Media pembelajaran **VR + AR + Generative AI** untuk mata kuliah **Epidemiologi Penyakit Menular** (Airborne Disease: Tuberkulosis), S1 Informatika Kesehatan, Universitas Sunan Gresik. Dosen pengampu: **Fatati Larasati, S.KM., M.Epid.** (Dosen, Universitas Sunan Gresik). Tutor AI di dalam aplikasi berpersona **Ibu Fatati**.

Aplikasi web statis: **tanpa build step, tanpa server, tanpa aset .glb**. Semua model 3D dibuat secara prosedural dengan Three.js.

| Halaman | Isi |
|---|---|
| `index.html` | **Taman NAFAS** (VR): alun-alun 3D dengan 7 stasiun, Misi Utama 15–20 menit, mode VR (WebXR) + gaze 1,5 detik |
| `ar.html` | **Meja AR**: WebXR `immersive-ar` + hit-test (Android/ARCore), fallback **AR Kamera** (iPhone), dan mode 3D |
| `materi.html` | 7 materi ringkas, Lab Kalkulator Wells-Riley, bank 20 soal, generator soal AI (PG & visual 3D), glosarium, pustaka |
| `dosen.html` | Rekap hasil: impor banyak file JSON, rata-rata interaksi A–E, miskonsepsi tersering, ekspor CSV |

---

## 1. Deploy ke GitHub Pages (±3 menit)

1. Buat repositori baru di GitHub, misalnya `nafas-tb`.
2. Unggah **seluruh isi folder ini** (termasuk `css/` dan `js/`) ke root repositori, lewat *Add file → Upload files* atau dengan git:
   ```bash
   git init && git add . && git commit -m "NAFAS-TB"
   ```
   ```bash
   git branch -M main && git remote add origin https://github.com/USERNAME/nafas-tb.git && git push -u origin main
   ```
3. Buka **Settings → Pages** → *Source*: **Deploy from a branch** → Branch **main**, folder **/ (root)** → **Save**.
4. Tunggu 1–2 menit. Aplikasi tersedia di `https://USERNAME.github.io/nafas-tb/`.

> **WebXR & kamera membutuhkan HTTPS.** GitHub Pages sudah HTTPS. Untuk uji lokal gunakan `localhost`, misalnya `python3 -m http.server 8000`, lalu buka `http://localhost:8000`. Membuka file langsung (`file://`) **tidak akan berfungsi** karena ES module diblokir browser.

Pustaka dimuat dari CDN dengan versi dikunci: Three.js **0.160.0** (import map) dan Chart.js **4.4.1** dari `cdn.jsdelivr.net`, serta font Google *Plus Jakarta Sans* & *JetBrains Mono*. Perangkat mahasiswa perlu internet saat pertama kali membuka.

---

## 2. Mengaktifkan Generative AI (opsional)

Tanpa pengaturan apa pun, **semua fitur tetap berjalan** memakai bank offline (12 skenario, 20 soal PG, 6 set soal visual, penilai rubrik heuristik, jawaban Ibu Fatati offline). Indikator di menu bar: `📦 Offline` atau `🤖 AI aktif (sisa kuota)`.

Buka **☰ Menu → ⚙️ Pengaturan AI** (atau klik indikator AI):

| Provider | Isi |
|---|---|
| **Google Gemini API** (default) | *Nama model* (sesuai dokumentasi Google AI Studio) + *API key* |
| **Endpoint kompatibel OpenAI** | *Base URL* (mis. `https://api.provider.com/v1`), *nama model*, *API key*. Aplikasi memanggil `POST {baseUrl}/chat/completions` |
| **URL proxy kustom** | *URL proxy* (mis. Cloudflare Worker kampus). API key boleh kosong |

Klik **🧪 Uji koneksi** untuk memastikan. Nama model **tidak ditanam di kode**; isi sesuai model yang tersedia untuk akun Anda.

⚠️ **Keamanan API key.** Key disimpan di `localStorage` perangkat dan dikirim langsung dari browser. Jangan bagikan perangkat yang menyimpan key pribadi. **Untuk kelas, gunakan proxy** agar key tidak pernah sampai ke perangkat mahasiswa.

### Contoh proxy Cloudflare Worker (key tersimpan di server)

1. Buat Worker baru di dashboard Cloudflare. Di *Settings → Variables*, tambahkan secret `GEMINI_KEY` dan variabel `MODEL` (nama model Gemini).
2. Tempel kode berikut, lalu *Deploy*:

```js
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': 'https://USERNAME.github.io', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });
    const { system, user, temperature = 0.8 } = await req.json();
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${env.MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: 'user', parts: [{ text: user }] }],
        generationConfig: { temperature, responseMimeType: 'application/json' },
      }),
    });
    const j = await r.json();
    const text = j?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
    return new Response(JSON.stringify({ text }), { status: r.ok ? 200 : 502, headers: { ...cors, 'Content-Type': 'application/json' } });
  },
};
```

3. Di aplikasi pilih **URL proxy kustom**, isi URL Worker (mis. `https://nafas-proxy.akun.workers.dev`), kosongkan API key, lalu simpan.

Kontrak proxy: aplikasi mengirim `POST {system, user, model?, json:true, temperature}` dan menerima `{ "text": "<string JSON>" }` (format respons Gemini/OpenAI juga diterima).

### Pengaman GenAI yang sudah ada
- Semua permintaan meminta **JSON murni** → di-parse → **divalidasi manual** (tipe, rentang: dimensi ruang 2–30 m, ACH 0–20, kontak 3–10) → bila gagal **coba ulang 1×** → bila tetap gagal **fallback ke bank offline**.
- **Kunci soal kuantitatif selalu dihitung ulang** oleh `js/epi.js` (Wells-Riley). Bila kunci AI berbeda, aplikasi memakai hasil hitungannya dan mencatat di console.
- Kunci prioritas skenario AI yang tidak konsisten diganti **kunci berbasis aturan** (`kunciAturan()` di `js/ai.js`).
- Kuota **maks. 15 panggilan per sesi** browser. Pertanyaan keluhan medis pribadi ke asisten Ibu Fatati diarahkan ke fasilitas kesehatan.

---

## 3. Memperbarui data surveilans (DATA_TB)

Semua angka Stasiun 6 dan materi ada di **`js/data-tb.js`**. Setiap entri memiliki `nilai`, `sumber`, `tahunData`, dan `catatan` opsional:

```js
{ id: 'insidens', label: 'Insidens TB', nilai: '±371 per 100.000', angka: 371, sumber: 'WHO Global TB Report 2025', tahunData: 2024 },
```

- Ubah `nilai`/`sumber`/`tahunData`, lalu ubah `diperbarui` di bagian atas.
- `trenInsidens` mengisi grafik layar besar; `cascade` mengisi batang *cascade of care* (nilai per 100 estimasi kasus + teks peran SI).
- `daftarPustaka` tampil di halaman Materi.
- Angka global "WHO Global TB Report 2026" diberi catatan *"Dosen: verifikasi terhadap rilis WHO terbaru"*. Mohon cek dan hapus catatan setelah diverifikasi.

Model kota di Stasiun 5 otomatis dikalibrasi ke insidens 371/100.000 (`kalibrasiBeta(371)` di `js/stations/s5-kota.js`). Ganti angka itu bila insidens berubah.

---

## 4. Menambah skenario & soal offline

Edit **`js/scenario-bank.js`**:

- **Skenario investigasi kontak**: salin satu objek di array `SKENARIO` dan ubah isinya. Gunakan helper `K(id, nama, usia, hubungan, jamPerHari, [faktor], [gejala])`. Pastikan setiap id kontak muncul **tepat satu kali** di `kunci.prioritas_tinggi | prioritas_sedang | pemantauan`. `setting` harus salah satu dari `rumah, kos, pesantren, lapas, kelas, angkot, puskesmas, pabrik`.
- **Soal PG**: tambahkan ke `BANK_SOAL` dengan format `{ teks, opsi:[4], kunci:0–3, pembahasan, level_bloom }`.
- **Soal visual 3 ruangan**: tambahkan ke `SOAL_VISUAL` dengan helper `R(label, nama, p, l, t, ach, orang, sumber, jam, maskerSumber, maskerPenerima)`. Kunci tidak perlu ditulis karena dihitung otomatis.
- **Profil pejamu Stasiun 2**: `PROFIL_PEJAMU` (`jawaban: 'pecah' | 'bertahan'`).
- **Pre-test**: `PRETEST` (3 soal).

Asumsi pedagogis (q = 10 quanta/jam, efisiensi masker bedah 0,5 / N95 0,9, komponen ACH kamar kos) ada di `js/epi.js` (`ASUMSI`, `ACH_KOMPONEN`).

---

## 5. Struktur file

```
index.html              Taman NAFAS (VR) + Misi Utama
ar.html                 Meja AR
materi.html             Materi, kalkulator, latihan, soal visual, glosarium
dosen.html              Rekap dosen
css/style.css           Gaya UI (palet teal/langit/oranye/merah/slate, glassmorphism)
js/main.js              Scene, kontrol (WASD/mouse, sentuh/joystick/gyro, VR gaze & controller), navigasi, onboarding
js/stations/s1-agen.js … s7-uji.js   Satu file per stasiun
js/ai.js                Lapisan GenAI: provider, prompt sistem, validasi JSON, retry, fallback, kuota
js/epi.js               Wells-Riley, ACH, model S-L-I-R(+T), R efektif
js/scenario-bank.js     Bank offline: 12 skenario, 20 soal, pre-test, 6 soal visual, profil pejamu, jawaban offline Ibu Fatati, rubrik heuristik
js/data-tb.js           DATA_TB (angka surveilans + sumber)
js/progress.js          Timer, skor, badge, log, localStorage, ekspor JSON
js/world.js             Pustaka model 3D prosedural (manusia, ruangan, partikel, gauge, paru, basil, papan teks VR)
js/ui.js                Menu bar, chat asisten AI Ibu Fatati, pengaturan AI, toast/modal, suara WebAudio, TTS id-ID
js/ar.js · js/materi.js · js/dosen.js   Logika halaman
```

---

## 6. Kontrol

| Perangkat | Cara |
|---|---|
| Desktop | Seret mouse = melihat · **W/A/S/D** atau panah = berjalan · **Shift** = lari · klik objek = interaksi · **1–7** = teleport stasiun |
| Ponsel | Geser layar = melihat · tombol **📱** = gyroscope (izin iOS diminta) · joystick kiri bawah = berjalan · ketuk objek · tombol **➜** = stasiun berikutnya, **🏠** = pusat |
| VR headset / Cardboard | Tombol **🥽 Masuk VR** · tatap objek **1,5 detik** (cincin progres di reticle) atau tekan trigger controller · tatap papan judul stasiun / batu bernomor untuk teleport · thumbstick = berjalan |

---

## 7. Daftar uji manual (kriteria penerimaan)

| # | Uji | Hasil yang diharapkan |
|---|---|---|
| 1 | Buka `index.html` di Chrome desktop & Chrome Android | Layar loading → taman 3D tampil; tidak ada error console aplikasi |
| 2 | Jalan dengan WASD/mouse; di ponsel geser + joystick + 📱 gyro; tombol VR di headset | Kamera bergerak; bila VR tidak didukung muncul pesan ramah |
| 3 | Kunjungi stasiun 1–7, ketuk model | Setiap ketukan memajukan satu tahap; papan 3D & panel ikut berubah |
| 4 | Interaksi A–E | Tercatat di `localStorage` (`interaksi.A…E`, skor 0–3) dan memberi umpan balik |
| 5 | Lab Wells-Riley: tombol "Uji contoh" / Kalkulator di Materi dengan 27 m³, ACH 1, I=1, q=10, p=0,48, t=8 | **P ≈ 0,759 (75,9%)** |
| 6 | Stasiun 3 default → buka 2 jendela + pintu + exhaust + UVGI + masker bedah sumber | P turun dari 95,8% ke **4,1%**; tombol "Kunci solusi" aktif |
| 7 | Isi API key → Stasiun 4 | Skenario AI dirender: ukuran ruang, jendela, nama/usia figur, ikon faktor risiko sesuai JSON |
| 8 | Stasiun 7 / Materi → 🎲 Soal Baru | Muncul 3 ruangan 3D baru; kunci = hasil Wells-Riley |
| 9 | Kirim alasan di Stasiun 4 | Skor rubrik 0–3 + umpan balik (🤖 AI atau 📦 heuristik) |
| 10 | Hapus API key / matikan internet ke API | Semua fitur tetap berjalan dengan bank offline |
| 11 | `ar.html` di Android (ARCore, Chrome) | Tombol "Mulai AR" → reticle di meja → ketuk menaruh model → ketuk jendela/paru/ruang |
| 12 | `ar.html` di iPhone | "AR Kamera": kamera belakang sebagai latar + model bisa diputar/cubit-zoom/diketuk |
| 13 | Misi utama oleh pengguna baru | Estimasi per stasiun 2+2,5+3+3+3+1,5+2,5 = 17,5 menit (+ onboarding 2 menit) |
| 14 | Layar akhir → Unduh Hasil (JSON) & Cetak Sertifikat | File `NAFAS-TB_<NIM>.json` terunduh; dialog cetak menampilkan sertifikat |
| 15 | `dosen.html` → impor beberapa JSON | Tabel rekap, rata-rata per interaksi, grafik miskonsepsi, ekspor CSV |
| 16 | Unggah ke GitHub Pages | Berjalan tanpa build step |

---

## 8. Catatan pedagogis & batasan

- Model Wells-Riley mengasumsikan udara tercampur sempurna. Nilai q dan efisiensi masker diberi label **asumsi pedagogis**.
- Model S-L-I-R(+T) di Stasiun 5 adalah **model edukatif**, bukan proyeksi resmi program. R efektif dinormalisasi sehingga keadaan endemis dasar = 1,00.
- Angka *cascade of care* adalah ilustrasi pedagogis berbasis angka program.
- Data mahasiswa hanya disimpan di perangkat (localStorage) dan file JSON yang diunduh. Tidak ada server pengumpul data.

## Daftar pustaka
Lihat `js/data-tb.js → daftarPustaka` (WHO Global TB Report 2025/2026, PNPK Tata Laksana TB Kemenkes, Juknis ILTB, Perpres 67/2021, Riley dkk. 1978, WHO Consolidated Guidelines Module 1 IPC).
