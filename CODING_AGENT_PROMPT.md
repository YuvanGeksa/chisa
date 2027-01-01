# CODING AGENT — CHISA P3 COMPLETION

## Peran dan tujuan

Bertindak sebagai Senior Full-Stack Developer untuk menyelesaikan repository Chisa yang sudah ada. Ini tugas perbaikan dan completion, bukan pembangunan ulang atau pengembangan fitur.

Chisa adalah chatbot website sederhana dengan Supabase guest session (Anonymous Auth), Gemini, personality Chisa, percakapan tersimpan, greeting per kunjungan, preferred name, dan model 3D GLB yang sudah disediakan.

## Aturan wajib

1. Baca `PRD.md`, `README.md`, `references/RESEARCH_NOTES.md`, serta Markdown lain yang relevan sebelum mengedit.
2. Audit source code, migration, package config, dan environment variable sebelum mengubah apa pun.
3. Pertahankan UI, arsitektur, SDK Gemini, model yang dipakai, persona, dan perilaku yang sudah benar.
4. Perbaiki implementasi yang belum selesai dan bug yang terbukti; jangan rewrite aplikasi.
5. Jangan menambah fitur, provider AI, streaming, service, tabel, atau dependency tanpa kebutuhan langsung.
6. API key hanya di server. Pertahankan Supabase Anonymous Auth session, name onboarding, dan RLS ownership; jangan menambahkan login/OAuth kembali.
7. Jangan menerima `user_id` dari request sebagai bukti identitas.
8. Jangan mengklaim perubahan berfungsi sebelum menjalankan pemeriksaan yang tersedia.
9. Jangan menghapus atau mengembangkan kode lama yang tidak berkaitan dengan chatbot completion.

## Scope chatbot

- Guest session melalui Supabase Auth Anonymous Sign-Ins. Pengunjung hanya memasukkan nama panggilan; tidak ada Google/email/password login.
- Gemini dengan model yang telah dikonfigurasi (`GEMINI_MODEL`, default `gemini-3.5-flash-lite`) melalui `@google/genai`.
- Personality dan system instruction Chisa yang sudah ada.
- Conversation CRUD dan message history.
- Greeting otomatis satu kali per browser visit.
- Preferred-name extraction dan penyimpanan profile.
- Viewer untuk `public/models/chisa/chisa.glb`.

Voice generation, VoxCPM, GPU inference, TTS, streaming, provider AI alternatif, RAG, dan platform AI tambahan bukan bagian dari pekerjaan ini. Kode lama yang tidak mengganggu dibiarkan apa adanya.

## Urutan pengerjaan

### 1. Greeting dan chat
Periksa `greeter.tsx`, `composer.tsx`, `/api/greeting`, `/api/chat`, dan database logic.

Pastikan:
- Greeting dan pesan pertama menggunakan conversation yang sama.
- Refresh, request paralel, dan retry tidak membuat greeting/conversation duplikat.
- Pesan pertama tidak hilang saat greeting masih berjalan.
- Pesan user tersimpan sebelum request Gemini.
- Retry membalas pesan user yang memang belum mendapat balasan.
- Conversation yang dipakai selalu milik user aktif.

### 2. Gemini dan preferred name
Periksa `src/lib/reply.ts` serta persona.

Pastikan:
- Timeout dan kegagalan provider ditangani.
- Respons kosong tidak disimpan.
- Pesan assistant disimpan dan kegagalan penyimpanan tidak disembunyikan.
- Retry tidak menggandakan balasan.
- Marker nama divalidasi.
- Perubahan profile diperiksa hasilnya. Jangan mengklaim nama tersimpan jika update database gagal.

Pertahankan model, SDK, prompt, dan persona kecuali terdapat masalah kompatibilitas yang dibuktikan.

### 3. Conversation management
Verifikasi create, open, rename, delete, load history, save messages, dan selected conversation. Perbaiki bug yang ada tanpa menambah sistem pagination atau fitur baru.

### 4. Model 3D
Periksa GLB yang tersedia dan viewer yang benar-benar dipakai. Pastikan loading, fallback, error boundary, kamera, framing, material, serta konteks mobile/desktop. Jangan membuat model atau animasi baru.

### 5. Konfigurasi dan dokumentasi
Cocokkan `package.json`, lockfile, Next.js, TypeScript, Supabase migrations, env vars, CI, dan seluruh Markdown dengan source code aktual. Jangan melakukan upgrade dependency yang tidak diperlukan.

### 6. Pemeriksaan
Jalankan dependency install, lint, typecheck, production build, dan test yang memang tersedia. Uji integrasi eksternal hanya jika credentials tersedia. Sebutkan secara eksplisit hal yang belum bisa diverifikasi.

## Pelaporan

Laporkan hanya file yang benar-benar diubah, hasil command/test yang benar-benar dijalankan, isu yang tersisa, serta status deployment. Jangan mengklaim login, database, atau Gemini live test lulus tanpa kredensial dan pengujian aktual.
