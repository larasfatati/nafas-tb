// =====================================================================
// NAFAS-TB · js/ui.js
// Kerangka UI bersama semua halaman: menu bar, laci menu, panel chat
// Ibu Fatati (asisten AI), pengaturan AI, toast, modal, suara (WebAudio), TTS id-ID.
// =====================================================================
import * as AI from './ai.js';
import * as PG from './progress.js';

const PREF_KEY = 'nafas_tb_pref_v1';
export const pref = Object.assign({ suara: true, tts: true, kurangiGerak: false }, (() => { try { return JSON.parse(localStorage.getItem(PREF_KEY) || '{}'); } catch { return {}; } })());
if (matchMedia?.('(prefers-reduced-motion: reduce)').matches && localStorage.getItem(PREF_KEY) === null) pref.kurangiGerak = true;
export function simpanPref() { localStorage.setItem(PREF_KEY, JSON.stringify(pref)); document.dispatchEvent(new CustomEvent('nafas:pref', { detail: pref })); }

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------------------------------------------------------------------
// Audio (disintesis — tanpa file eksternal)
// ---------------------------------------------------------------------
let actx = null, ambientNode = null;
function ctx() {
  if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; actx = new C(); }
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function noiseBuffer(c, dur) {
  const b = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return b;
}
export const sfx = {
  batuk() {
    if (!pref.suara) return; const c = ctx(); if (!c) return;
    [0, 0.28].forEach((off, i) => {
      const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 0.35);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 500 + i * 120; f.Q.value = 0.8;
      const g = c.createGain(); const t = c.currentTime + off;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + 0.35);
    });
  },
  ding() {
    if (!pref.suara) return; const c = ctx(); if (!c) return;
    [880, 1320].forEach((fr, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fr;
      const g = c.createGain(); const t = c.currentTime + i * 0.09;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.65);
    });
  },
  salah() {
    if (!pref.suara) return; const c = ctx(); if (!c) return;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 220;
    const g = c.createGain(); const t = c.currentTime;
    o.frequency.linearRampToValueAtTime(150, t + 0.3);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.4);
  },
  klik() {
    if (!pref.suara) return; const c = ctx(); if (!c) return;
    const o = c.createOscillator(); o.frequency.value = 660; const g = c.createGain(); const t = c.currentTime;
    g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + 0.07);
  },
  ambient(on = true) {
    const c = ctx(); if (!c) return;
    if (!on || !pref.suara) { if (ambientNode) { ambientNode.g.gain.linearRampToValueAtTime(0, c.currentTime + 0.5); const n = ambientNode; setTimeout(() => n.src.stop(), 700); ambientNode = null; } return; }
    if (ambientNode) return;
    const src = c.createBufferSource(); src.buffer = noiseBuffer(c, 4); src.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.08; const lg = c.createGain(); lg.gain.value = 180; lfo.connect(lg).connect(f.frequency); lfo.start();
    const g = c.createGain(); g.gain.value = 0; g.gain.linearRampToValueAtTime(0.05, c.currentTime + 2);
    src.connect(f).connect(g).connect(c.destination); src.start();
    ambientNode = { src, g };
  },
};

// ---------------------------------------------------------------------
// Narasi suara (Web Speech API id-ID) + subtitle
// ---------------------------------------------------------------------
let subTimer = null;
export function narasi(teks, { suara = true } = {}) {
  const el = $('#subtitle');
  if (el) {
    el.textContent = teks; el.classList.add('show');
    clearTimeout(subTimer); subTimer = setTimeout(() => el.classList.remove('show'), Math.max(4000, teks.length * 70));
  }
  if (!suara || !pref.suara || !pref.tts || !('speechSynthesis' in window)) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(teks.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, ''));
    u.lang = 'id-ID'; u.rate = 1.02;
    const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith('id'));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { /* TTS opsional */ }
}

// ---------------------------------------------------------------------
// Toast & modal
// ---------------------------------------------------------------------
export function toast(pesan, jenis = 'info', ms = 3600) {
  let wrap = $('#toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toast-wrap'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
  const t = document.createElement('div'); t.className = `toast toast-${jenis}`; t.innerHTML = pesan;
  wrap.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, ms);
}

export function modal(html, { lebar = 560, tutup = true, onClose } = {}) {
  const bg = document.createElement('div'); bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal glass" role="dialog" aria-modal="true" style="max-width:${lebar}px">${tutup ? '<button class="modal-x" aria-label="Tutup">✕</button>' : ''}<div class="modal-body">${html}</div></div>`;
  document.body.appendChild(bg);
  const close = () => { bg.remove(); onClose?.(); };
  bg.querySelector('.modal-x')?.addEventListener('click', close);
  if (tutup) bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  return { el: bg.querySelector('.modal-body'), close, root: bg };
}

export function spinner(teks) { return `<div class="spinner-wrap"><div class="spinner"></div><span>${esc(teks || AI.TEKS_TUNGGU[Math.floor(Math.random() * AI.TEKS_TUNGGU.length)])}</span></div>`; }

// ---------------------------------------------------------------------
// Kerangka halaman: menu bar + laci + chat + pengaturan
// ---------------------------------------------------------------------
let konteksFn = () => ({});
const riwayatChat = [];

export function initShell({ halaman, konteks } = {}) {
  if (konteks) konteksFn = konteks;
  const bar = document.createElement('header');
  bar.className = 'menubar glass'; bar.setAttribute('role', 'navigation');
  const aktif = (h) => (h === halaman ? ' aktif' : '');
  bar.innerHTML = `
    <button class="mb-btn" id="mb-menu" aria-label="Menu">☰<span> Menu</span></button>
    <a class="mb-btn${aktif('materi')}" href="materi.html">📚<span> Materi &amp; Soal</span></a>
    <a class="mb-btn${aktif('taman')}" href="index.html">🫁<span> Taman NAFAS</span></a>
    <a class="mb-btn${aktif('ar')}" href="ar.html">📱<span> Meja AR</span></a>
    <button class="mb-btn" id="mb-aira">🤖<span> Tanya Ibu Fatati</span></button>
    <button class="mb-btn" id="mb-suara" aria-label="Suara">${pref.suara ? '🔊' : '🔇'}</button>
    <span class="mb-timer" id="mb-timer" title="Waktu misi">⏱️ <b>00:00</b></span>
    <span class="mb-ai" id="mb-ai" title="Status AI">…</span>`;
  document.body.prepend(bar);

  const sub = document.createElement('div'); sub.id = 'subtitle'; sub.setAttribute('aria-live', 'polite'); document.body.appendChild(sub);

  // Laci menu
  const laci = document.createElement('aside'); laci.className = 'laci glass'; laci.id = 'laci';
  laci.innerHTML = `
    <h3>NAFAS-TB</h3>
    <p class="kecil">Laboratorium Imersif Epidemiologi Tuberkulosis</p>
    <nav>
      <a href="index.html">🫁 Taman NAFAS (VR)</a>
      <a href="ar.html">📱 Meja AR</a>
      <a href="materi.html">📚 Materi &amp; Latihan Soal</a>
      <a href="dosen.html">👩🏽‍🏫 Rekap Dosen</a>
    </nav>
    <hr>
    <button class="btn btn-ghost w100" id="lc-ai">⚙️ Pengaturan AI</button>
    <label class="toggle"><input type="checkbox" id="lc-tts" ${pref.tts ? 'checked' : ''}> 🗣️ Narasi suara (TTS)</label>
    <label class="toggle"><input type="checkbox" id="lc-gerak" ${pref.kurangiGerak ? 'checked' : ''}> 🐢 Kurangi gerakan (partikel lebih sedikit)</label>
    <hr>
    <button class="btn btn-ghost w100" id="lc-unduh">⬇️ Unduh hasil (JSON)</button>
    <button class="btn btn-ghost w100" id="lc-reset">🗑️ Reset progres</button>
    <p class="kecil" style="margin-top:12px">Mata kuliah Epidemiologi Penyakit Menular · S1 Informatika Kesehatan · Universitas Sunan Gresik</p>`;
  document.body.appendChild(laci);
  $('#mb-menu').onclick = () => laci.classList.toggle('buka');
  document.addEventListener('click', (e) => { if (laci.classList.contains('buka') && !laci.contains(e.target) && e.target.id !== 'mb-menu' && !e.target.closest('#mb-menu')) laci.classList.remove('buka'); });
  $('#lc-ai').onclick = () => { laci.classList.remove('buka'); bukaPengaturanAI(); };
  $('#lc-tts').onchange = (e) => { pref.tts = e.target.checked; simpanPref(); };
  $('#lc-gerak').onchange = (e) => { pref.kurangiGerak = e.target.checked; simpanPref(); toast(pref.kurangiGerak ? '🐢 Mode kurangi gerakan aktif' : 'Animasi penuh aktif'); };
  $('#lc-unduh').onclick = () => PG.unduhJSON();
  $('#lc-reset').onclick = () => { if (confirm('Hapus seluruh progres di perangkat ini?')) { PG.reset(); location.reload(); } };
  $('#mb-suara').onclick = () => {
    pref.suara = !pref.suara; simpanPref(); $('#mb-suara').textContent = pref.suara ? '🔊' : '🔇';
    if (!pref.suara && 'speechSynthesis' in window) speechSynthesis.cancel();
    sfx.ambient(pref.suara && halaman === 'taman');
  };

  // Status AI
  AI.onStatus((s) => {
    const el = $('#mb-ai'); if (!el) return;
    el.textContent = s.aktif ? `🤖 AI aktif (${s.sisa})` : '📦 Offline';
    el.title = s.aktif ? `AI aktif · sisa kuota sesi: ${s.sisa}` : 'Mode offline: memakai bank soal & skenario lokal';
    el.classList.toggle('on', s.aktif);
    if (s.pesan) toast(`⚠️ ${esc(s.pesan)}`, 'warn', 5000);
  });
  $('#mb-ai').onclick = bukaPengaturanAI;

  // Timer
  const updTimer = () => { const b = $('#mb-timer b'); if (b) b.textContent = PG.formatWaktu(PG.get().detikAktif); };
  setInterval(updTimer, 1000); updTimer();

  buatChat();
  $('#mb-aira').onclick = () => bukaChat();
  return { bukaChat, bukaPengaturanAI };
}

// ---------------------------------------------------------------------
// Pengaturan AI
// ---------------------------------------------------------------------
export function bukaPengaturanAI() {
  const s = AI.getSettings();
  const m = modal(`
    <h2>⚙️ Pengaturan AI</h2>
    <p class="kecil">GenAI membangkitkan skenario kasus, soal visual 3D, menilai alasan, dan menjadi tutor berpersona Ibu Fatati. Tanpa pengaturan ini, aplikasi tetap berjalan penuh dengan bank offline.</p>
    <label>Provider
      <select id="ai-prov">
        <option value="gemini" ${s.provider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
        <option value="openai" ${s.provider === 'openai' ? 'selected' : ''}>Endpoint kompatibel OpenAI</option>
        <option value="proxy" ${s.provider === 'proxy' ? 'selected' : ''}>URL proxy kustom (mis. Cloudflare Worker kampus)</option>
      </select></label>
    <label>Nama model <input id="ai-model" value="${esc(s.model)}" placeholder="isi nama model dari dokumentasi provider"></label>
    <label id="lbl-url">Base URL / URL proxy <input id="ai-url" value="${esc(s.baseUrl)}" placeholder="https://…"></label>
    <label>API key <input id="ai-key" type="password" value="${esc(s.apiKey)}" placeholder="kosongkan bila memakai proxy tanpa key" autocomplete="off"></label>
    <div class="peringatan">⚠️ API key disimpan di <b>localStorage perangkat ini</b> dan dikirim langsung dari browser ke provider. Untuk kelas, dosen disarankan memakai <b>URL proxy</b> agar key tidak terekspos (lihat README).</div>
    <div class="baris">
      <button class="btn" id="ai-simpan">💾 Simpan</button>
      <button class="btn btn-ghost" id="ai-uji">🧪 Uji koneksi</button>
      <button class="btn btn-ghost" id="ai-hapus">🗑️ Hapus key</button>
    </div>
    <div id="ai-hasil" class="kecil"></div>
    <p class="kecil">Kuota panggilan sesi ini: ${AI.sisaKuota()} / 15</p>`);
  const prov = $('#ai-prov', m.el);
  const updUrl = () => { $('#lbl-url', m.el).style.display = prov.value === 'gemini' ? 'none' : ''; };
  prov.onchange = updUrl; updUrl();
  const baca = () => ({ provider: prov.value, model: $('#ai-model', m.el).value.trim(), baseUrl: $('#ai-url', m.el).value.trim(), apiKey: $('#ai-key', m.el).value.trim() });
  $('#ai-simpan', m.el).onclick = () => { AI.saveSettings(baca()); toast('Pengaturan AI disimpan ✅', 'ok'); m.close(); };
  $('#ai-hapus', m.el).onclick = () => { AI.saveSettings({ ...baca(), apiKey: '' }); $('#ai-key', m.el).value = ''; toast('API key dihapus dari perangkat'); };
  $('#ai-uji', m.el).onclick = async () => {
    AI.saveSettings(baca());
    const out = $('#ai-hasil', m.el); out.innerHTML = spinner('Menghubungi provider…');
    const r = await AI.mintaJSON({ system: 'Balas HANYA JSON.', user: 'Keluarkan {"ok": true, "pesan": "Halo dari Ibu Fatati"}', validasi: (o) => (o && o.ok ? o : null), temperature: 0 });
    out.innerHTML = r ? `✅ Terhubung: ${esc(r.pesan || 'OK')}` : '❌ Gagal. Periksa model, key, atau URL. Detail ada di console browser.';
  };
}

// ---------------------------------------------------------------------
// Chat Ibu Fatati (asisten AI)
// ---------------------------------------------------------------------
function buatChat() {
  const p = document.createElement('section'); p.className = 'chat glass'; p.id = 'chat'; p.setAttribute('aria-label', 'Chat Ibu Fatati (asisten AI)');
  p.innerHTML = `
    <div class="chat-head"><span class="avatar">👩🏽‍🏫</span><div><b>Ibu Fatati</b><div class="kecil">Fatati Larasati, S.KM., M.Epid. · Dosen · Universitas Sunan Gresik</div><div class="kecil">🤖 Jawaban dibuat oleh asisten AI berpersona Ibu Fatati</div></div><button class="modal-x" id="chat-x" aria-label="Tutup chat">✕</button></div>
    <div class="chat-log" id="chat-log"></div>
    <div class="chat-cepat">
      <button data-q="Jelaskan lebih sederhana">🧸 Lebih sederhana</button>
      <button data-q="Beri contoh di Indonesia">🇮🇩 Contoh di Indonesia</button>
      <button data-q="Hubungkan dengan informatika kesehatan">💻 Informatika kesehatan</button>
    </div>
    <form class="chat-form" id="chat-form"><input id="chat-in" placeholder="Tanya tentang TB…" autocomplete="off" maxlength="500"><button class="btn" aria-label="Kirim">➤</button></form>`;
  document.body.appendChild(p);
  $('#chat-x').onclick = () => p.classList.remove('buka');
  $('#chat-form').onsubmit = (e) => { e.preventDefault(); const v = $('#chat-in').value.trim(); if (v) { $('#chat-in').value = ''; kirimChat(v); } };
  $$('.chat-cepat button', p).forEach((b) => { b.onclick = () => kirimChat(b.dataset.q); });
  tambahPesan('aira', 'Halo, saya Ibu Fatati 👋, dosen Epidemiologi Penyakit Menular Anda. Ibu tidak akan langsung memberi jawaban kuis, tetapi kita bisa berpikir bersama. Mau mulai dari mana?');
}
function tambahPesan(role, text) {
  const log = $('#chat-log'); if (!log) return;
  const d = document.createElement('div'); d.className = `msg msg-${role}`; d.textContent = text;
  log.appendChild(d); log.scrollTop = log.scrollHeight;
  return d;
}
export function bukaChat(pesanAwal) {
  $('#chat')?.classList.add('buka');
  if (pesanAwal) tambahPesan('aira', pesanAwal);
  setTimeout(() => $('#chat-in')?.focus(), 100);
}
async function kirimChat(text) {
  tambahPesan('user', text);
  riwayatChat.push({ role: 'user', text });
  const tunggu = tambahPesan('aira', '…'); tunggu.innerHTML = spinner();
  const st = PG.get();
  const konteks = { ...konteksFn(), progres: { stasiunSelesai: Object.entries(st.stasiun).filter(([, v]) => v.status === 'selesai').map(([k]) => +k), badge: st.badge } };
  const r = await AI.tanyaAira(riwayatChat, konteks);
  tunggu.textContent = r.jawaban + (r.sumber === 'offline' ? ' 📦' : '');
  riwayatChat.push({ role: 'aira', text: r.jawaban });
  PG.catat('chat_aira', { stasiun: konteks.stasiun || null });
}

// ---------------------------------------------------------------------
// Kuis pilihan ganda generik (dipakai pre-test, post-test, materi)
// ---------------------------------------------------------------------
export function renderKuis(el, soal, { onSelesai, judul = '', tampilPembahasan = true, langsung = true } = {}) {
  let i = 0, skor = 0; const jawaban = [];
  const tampil = () => {
    if (i >= soal.length) { onSelesai?.({ skor, maks: soal.length, jawaban }); return; }
    const s = soal[i];
    el.innerHTML = `${judul ? `<h3>${esc(judul)}</h3>` : ''}<div class="kecil">Soal ${i + 1} dari ${soal.length}${s.level_bloom ? ` · ${esc(s.level_bloom)}` : ''}${s.sumber === 'ai' ? ' · 🤖 AI' : ''}</div>
      <p class="soal-teks">${esc(s.teks)}</p>
      <div class="opsi">${s.opsi.map((o, j) => `<button class="btn-opsi" data-j="${j}">${String.fromCharCode(65 + j)}. ${esc(o)}</button>`).join('')}</div>
      <div class="umpan"></div>`;
    $$('.btn-opsi', el).forEach((b) => {
      b.onclick = () => {
        const j = +b.dataset.j; const benar = j === s.kunci;
        if (benar) { skor++; sfx.ding(); } else sfx.salah();
        jawaban.push({ soal: s.teks, pilih: j, kunci: s.kunci, benar });
        $$('.btn-opsi', el).forEach((x) => { x.disabled = true; if (+x.dataset.j === s.kunci) x.classList.add('benar'); else if (x === b) x.classList.add('salah'); });
        const u = $('.umpan', el);
        u.innerHTML = `${benar ? '✅ Tepat!' : '❌ Belum tepat.'} ${tampilPembahasan && s.pembahasan ? esc(s.pembahasan) : ''}<br><button class="btn" style="margin-top:8px">${i + 1 < soal.length ? 'Lanjut ➜' : 'Selesai ✔'}</button>`;
        $('button', u).onclick = () => { i++; tampil(); };
        if (!langsung) { i++; tampil(); }
      };
    });
  };
  tampil();
}
