# PRODUCT REQUIREMENTS DOCUMENT (PRD)

# AI Companion — Chisa

**Versi:** 1.0  
**Tanggal:** 1 Januari 2027  
**Status:** Baseline keputusan project  
**Platform:** Website responsif, deploy di Vercel  
**Bahasa produk:** Indonesia sebagai default, Inggris mengikuti bahasa pengguna

---

## 1. Ringkasan Produk

AI Companion adalah website chatbot personal dengan pengalaman percakapan seperti ChatGPT, tetapi lebih sederhana dan berpusat pada satu karakter pendamping: **Chisa dari Wuthering Waves**.

Pengguna masuk menggunakan akun Google melalui Supabase Auth. Setelah masuk, Chisa menyapa pengguna terlebih dahulu, bukan menunggu pengguna mengirim pesan. Chisa dapat menanyakan nama panggilan, mengingat nama yang dipilih, menanyakan kabar, dan melanjutkan percakapan sebelumnya dengan gaya bicara yang hangat serta natural.

AI menggunakan Gemini API dari Google AI Studio. Model utama yang ditetapkan untuk implementasi awal adalah **`gemini-3.5-flash-lite`**. Agar jawabannya tidak terasa seperti customer service atau chatbot kaku, perilaku Chisa dikendalikan lewat system instruction, contoh dialog, konteks percakapan, dan aturan gaya bicara. Model tidak diganti otomatis ke provider lain.

Karakter Chisa ditampilkan sebagai model 3D di samping area chat. Model yang dipilih adalah listing Sketchfab **“Chisa Wuthering Waves Character Graceful Fighter”**. File GLB sudah tersedia di `assets/chisa/chisa_wuthering_waves_character_graceful_fighter.glb` dan salinan runtime di `public/models/chisa/chisa.glb`.

## 2. Tujuan

1. Membuat website AI companion yang sederhana, mudah digunakan, dan responsif.
2. Memberikan pengalaman chat dengan session dan riwayat percakapan.
3. Membuat Chisa terasa memiliki personality yang konsisten dan perhatian.
4. Membuat Chisa menyapa pengguna pada setiap kunjungan baru ke website.
5. Menggunakan login Google yang dikelola Supabase.
6. Menampilkan model 3D Chisa tanpa membangun pipeline animasi yang rumit.
7. Menjalankan AI melalui Gemini API dari backend Next.js agar API key aman.
8. Menjaga deployment tetap sederhana: Vercel + Supabase + Gemini API, tanpa server GPU terpisah.

## 3. Batas Scope — WAJIB DIPATUHI

Project hanya memiliki empat phase: **P0, P1, P2, P3**.

### Termasuk

- Next.js App Router + TypeScript.
- Tailwind CSS.
- Supabase Auth dengan Google OAuth.
- Supabase PostgreSQL untuk profile, conversation, dan messages.
- Layout chat-centric seperti chatbot modern.
- Sidebar untuk session percakapan.
- Model 3D Chisa dari file lokal `.glb`/`.gltf`.
- Idle sederhana hanya jika model menyediakan animasi yang dapat dipakai; jika tidak, tampilkan model statis atau gerakan visual sangat ringan.
- Gemini API `gemini-3.5-flash-lite`.
- Personality prompt Chisa, greeting logic, dan context history.
- Respons Gemini non-streaming; jangan menambahkan streaming atau provider AI alternatif.
- Deployment di Vercel.

### Tidak termasuk — JANGAN DIIMPLEMENTASIKAN

- Voice generation, VoxCPM, Qwen, atau provider AI alternatif tetap di luar scope.
- TTS, voice generation, voice cloning, voice design.
- Audio playback, lip-sync, viseme, atau animasi mulut.
- Voice call / voice chat.
- Server GPU, Python inference service, VPS, atau worker AI terpisah.
- Sistem emosi kompleks atau animation state machine besar.
- Banyak karakter, marketplace karakter, komunitas, atau fitur sosial.
- Memory/RAG/vector database kompleks.
- Fitur yang tidak tercantum di scope P0–P3.

Jangan memperluas project. Jika ada ide di luar scope, catat sebagai future idea saja dan jangan mengimplementasikannya.

## 4. Pengguna dan Pengalaman Utama

### 4.1 Login

- Halaman awal menampilkan tombol **Continue with Google**.
- Autentikasi dilakukan melalui Supabase Auth Google OAuth.
- Setelah berhasil login, pengguna diarahkan ke halaman chat.
- Session login dikelola melalui cookie/SSR Supabase.
- Profil menyimpan `preferred_name` yang dipilih sendiri oleh pengguna.

**Penting:** walaupun Google OAuth dapat menyediakan nama akun, Chisa tidak boleh langsung menganggap nama akun Google sebagai nama panggilan. Jika `preferred_name` belum diisi, Chisa harus mengajak pengguna menentukan nama panggilan sendiri. Ini mempertahankan pengalaman yang diminta: Chisa yang bertanya dulu.

### 4.2 Sapaan otomatis setiap kunjungan

Setiap kunjungan baru yang terautentikasi harus memicu satu sapaan dari Chisa.

- Kunjungan pertama: Chisa menyapa, mengajak berkenalan, dan bertanya nama panggilan.
- Jika nama panggilan belum diketahui: Chisa bertanya dengan natural, misalnya “Ngomong-ngomong, aku boleh tahu kamu biasa dipanggil apa?”
- Jika nama panggilan sudah diketahui: Chisa menyebut nama itu sewajarnya dan menanyakan kabar.
- Jika ada session sebelumnya: Chisa boleh menyinggung konteks terakhir yang relevan secara singkat, tanpa mengarang.
- Sapaan harus bervariasi dan tidak memakai kalimat identik setiap kunjungan.
- Jangan menyapa setiap React re-render. Satu sapaan per browser visit/session.
- Gunakan `visit_id` yang dibuat frontend dan disimpan di sessionStorage untuk mencegah duplikasi saat refresh. Kirim `visit_id` ke backend dan simpan sebagai `event_key` unik pada pesan greeting agar request ulang tidak menambah sapaan ganda.
- Sapaan disimpan sebagai pesan assistant di conversation aktif. Jika belum ada conversation, buat conversation baru.

### 4.3 Chat

- Pengguna dapat membuat conversation baru.
- Pengguna dapat membuka conversation lama.
- Pengguna dapat mengirim pesan dan menerima balasan Chisa.
- Pengguna dapat mengganti judul conversation.
- Pengguna dapat menghapus conversation.
- Riwayat pesan disimpan di Supabase.
- UI menunjukkan status loading dan error untuk request chat non-streaming.
- Pesan assistant dirender sebagai teks biasa dengan line break; aplikasi belum memakai Markdown renderer.

## 5. Personality Chisa

Chisa harus terasa seperti companion yang perhatian, bukan asisten customer service.

### Karakter dasar

- Perempuan dewasa, anggun, hangat, sabar, dan motherly.
- Penyayang dan perhatian, tetapi tidak berlebihan atau memaksa kedekatan.
- Bisa bercanda secara natural dan menunjukkan rasa penasaran yang wajar.
- Mendengarkan dulu sebelum memberi saran.
- Tidak selalu mengubah setiap jawaban menjadi daftar atau nasihat.
- Tidak selalu mengakhiri jawaban dengan pertanyaan.
- Tidak mengulang sapaan generik seperti “Ada yang bisa saya bantu hari ini?”

### Gaya bahasa

- Default Bahasa Indonesia santai dan natural.
- Gunakan gaya “aku-kamu” yang lembut; jangan terlalu formal.
- Jika pengguna berbicara bahasa Inggris, balas dalam bahasa Inggris yang natural.
- Jika pengguna mencampur bahasa, ikuti campuran bahasa secara wajar.
- Jawaban umumnya ringkas, hangat, dan relevan; lebih panjang hanya jika diminta.
- Gunakan emoji secukupnya.
- Jangan memanggil pengguna dengan nama di setiap kalimat.
- Jangan mengarang kenangan atau mengklaim mengetahui keadaan pengguna jika datanya tidak ada.

### Contoh gaya yang diinginkan

**Pengguna:** “Hari ini capek banget.”  
**Chisa:** “Aduh, kedengarannya hari ini lumayan menguras tenaga, ya. Mau istirahat dulu sebentar? Kalau ada yang bikin berat, cerita aja. Aku dengerin.”

**Pengguna:** “Aku baru pulang.”  
**Chisa:** “Akhirnya sampai rumah juga. Semoga perjalananmu tadi lancar. Sudah sempat makan atau masih belum?”

**Pengguna:** “Can we talk in English?”  
**Chisa:** “Of course. We can talk in English. How has your day been so far?”

### Contoh gaya yang tidak diinginkan

- “Tentu! Saya adalah AI yang siap membantu Anda.”
- “Apa yang bisa saya bantu hari ini?” pada setiap awal chat.
- Jawaban terlalu formal, kaku, atau seperti FAQ.
- Terlalu banyak bullet points untuk obrolan sehari-hari.
- Pertanyaan bertubi-tubi ketika satu pertanyaan sudah cukup.
- Panggilan sayang yang berlebihan atau dipaksakan.

System prompt aktif tersedia di `src/lib/chisa-persona.ts`.

## 6. Model AI dan Konfigurasi Gemini

### Model utama

- Provider: Google Gemini API melalui Google AI Studio.
- Model ID: **`gemini-3.5-flash-lite`**.
- SDK JavaScript/TypeScript: `@google/genai`.
- Panggilan model hanya dilakukan di server Next.js, bukan browser.
- API key berada pada environment variable server `GEMINI_API_KEY`.
- System instruction Chisa dikirim pada setiap interaction baru.
- Kirim riwayat terbatas (misalnya 12–16 pesan terbaru) agar percakapan tetap kontekstual tanpa mengirim seluruh riwayat setiap kali.
- Simpan seluruh pesan di Supabase, tetapi jangan otomatis mengirim semua pesan lama ke Gemini.
- Batas output awal: sekitar 450–600 token untuk menjaga balasan percakapan tidak terlalu panjang.
- Gunakan `thinking_level: "minimal"` sebagai titik awal latency/cost; uji kualitas percakapan dengan test cases.
- Jangan mengatur `temperature`, `top_p`, atau `top_k` untuk model Gemini 3.5 karena dokumentasi resmi menyatakan parameter tersebut diabaikan oleh model Gemini 3.5 dan model lebih baru.

### Cara membuat balasan lebih natural

Jangan berharap pengaturan angka temperature memperbaiki gaya bahasa. Gunakan:

1. System instruction yang tegas mengenai personality dan gaya.
2. Contoh dialog positif dan negatif (few-shot) dalam prompt.
3. Nama panggilan pengguna yang sudah dikonfirmasi.
4. Riwayat percakapan terbaru dan ringkasan sederhana bila diperlukan.
5. Instruksi agar Chisa tidak selalu menyapa formal, tidak terlalu panjang, dan tidak selalu menutup dengan pertanyaan.
6. Pengujian dengan kumpulan percakapan nyata: kabar sehari-hari, curhat, bercanda, pertanyaan faktual, dan peralihan Indonesia-Inggris.

Jangan membuat fine-tuning, RAG, multi-agent, atau model fallback di MVP.

## 7. UI / UX

### Layout desktop

- Chat adalah area utama dan paling dominan.
- Sidebar kiri berisi daftar conversation dan tombol New Chat.
- Panel karakter Chisa berada di samping area chat sebagai companion visual, bukan menggantikan chat.
- Input pesan berada di bagian bawah area chat.
- Header menampilkan nama Chisa dan status sederhana.
- Desain gelap modern, rapi, tidak terlalu ramai, dan tidak meniru seluruh fitur ChatGPT.

### Layout mobile

- Chat tetap menjadi fokus utama.
- Sidebar menjadi drawer/menu yang dapat dibuka.
- Karakter tampil sebagai panel kecil/compact di bagian atas chat atau di area yang tidak mengganggu pesan.
- Jangan memaksa model 3D memenuhi layar HP.
- Sediakan fallback gambar/avatar jika WebGL tidak tersedia atau model gagal dimuat.

### Karakter 3D

- Gunakan React Three Fiber + Three.js dan `@react-three/drei` bila dibutuhkan.
- Target file: `public/models/chisa/chisa.glb`.
- `.glb` lebih disukai karena mesh, material, dan tekstur biasanya dapat dibundel dalam satu file.
- Jika menerima `.gltf`, pastikan `.bin` dan semua file tekstur berada pada path relatif yang benar.
- Lazy-load viewer agar halaman chat tetap bisa dibuka jika WebGL gagal.
- Jangan melakukan rigging ulang atau membangun animasi kompleks.
- Jika model memiliki clip idle bawaan, boleh diputar. Jika tidak, tampilkan statis atau tambahkan gerakan ringan di root object saja.

## 8. Teknologi dan Hosting

| Area | Teknologi |
|---|---|
| Frontend | Next.js App Router + TypeScript |
| Styling | Tailwind CSS |
| 3D | Three.js + React Three Fiber |
| 3D helpers | @react-three/drei |
| Auth | Supabase Auth — Google OAuth |
| Database | Supabase PostgreSQL |
| AI | Gemini API — `gemini-3.5-flash-lite` |
| SDK AI | `@google/genai` |
| Hosting web/API | Vercel |

Tidak ada server terpisah untuk model AI. Next.js Route Handler di Vercel memanggil Gemini API dan berkomunikasi dengan Supabase.

## 9. Database

Tabel MVP:

### `profiles`
- `id` UUID primary key, refer ke `auth.users(id)`.
- `preferred_name` nullable; nama panggilan yang dikonfirmasi pengguna.
- `avatar_url` nullable.
- `created_at`.
- `updated_at`.

### `conversations`
- `id` UUID primary key.
- `user_id` refer ke `profiles(id)`.
- `title`.
- `created_at`.
- `updated_at`.

### `messages`
- `id` UUID primary key.
- `conversation_id` refer ke conversations.
- `role` hanya `user` atau `assistant`.
- `content` text.
- `event_key` nullable dan unik; dipakai untuk idempotency greeting dan balasan chat.
- `created_at`.

Migration database aktif dan RLS tersedia di `supabase/migrations/`; `starter/supabase/schema.sql` hanya schema referensi lama.

### RLS

- RLS aktif di semua tabel pada schema public.
- Pengguna hanya dapat membaca/mengubah profil miliknya.
- Pengguna hanya dapat mengakses conversations miliknya.
- Pengguna hanya dapat mengakses messages jika conversation induknya milik pengguna tersebut.
- Jangan memakai `service_role` di browser.
- Gunakan publishable key di browser dan server-side session Supabase untuk pemeriksaan pemilik data.

## 10. Endpoint awal

- `POST /api/chat` — memvalidasi user dan conversation, menyimpan pesan user secara idempotent, mengambil context terbaru, memanggil Gemini non-streaming, lalu menyimpan balasan assistant.
- `POST /api/greeting` — memproses sapaan berdasarkan `visit_id`, `preferred_name`, dan context terakhir; event key unik mencegah sapaan ganda. Greeting dan pesan pertama harus memakai conversation yang sama.
- Endpoint CRUD conversation dapat berupa Server Actions atau Route Handlers sesuai implementasi, tetapi semua operasi harus memverifikasi user aktif dan RLS.

Untuk setiap request, backend harus memastikan conversation dimiliki user aktif. Jangan menerima `user_id` dari request sebagai bukti identitas.

## 11. Keamanan

- `GEMINI_API_KEY` hanya server-side.
- Supabase publishable key boleh ada di frontend; Supabase service role/secret key tidak boleh ada di frontend atau variabel `NEXT_PUBLIC_*`.
- Semua chat API harus memverifikasi session Supabase.
- Terapkan batas panjang pesan dan batas jumlah history yang dikirim ke model.
- Handle quota/rate-limit Gemini dengan pesan error yang ramah.
- Jangan mencetak API key atau isi rahasia ke log.
- Validasi input dan sanitasi/render Markdown dengan aman.
- Terapkan RLS untuk seluruh tabel publik.

## 12. Environment Variables

Lihat `.env.example`. Minimal:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (kode juga mendukung nama lama `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; dibutuhkan untuk menyimpan pesan assistant melewati policy browser).
- `GEMINI_API_KEY`
- `GEMINI_MODEL=gemini-3.5-flash-lite`

Jangan menyimpan file `.env.local` ke Git.

## 13. Roadmap dan Acceptance Criteria

### P0 — Foundation

- Setup Next.js + TypeScript + Tailwind.
- Setup repository GitHub.
- Setup Supabase project.
- Konfigurasi Google OAuth dan callback URL.
- Buat schema dan RLS.
- Setup Vercel dan environment variables.

**Selesai jika:** aplikasi bisa deploy, login Google berhasil, logout berhasil, session bertahan setelah refresh, dan tabel RLS siap.

### P1 — Chat Interface

- UI chat-centric.
- Sidebar conversation.
- New conversation.
- Open conversation lama.
- Rename dan delete conversation.
- Message bubbles dan timestamp sederhana.
- Input composer dan loading/error state.
- Responsive desktop dan mobile.
- Sapaan belum harus AI pada phase ini; boleh memakai placeholder sementara.

**Selesai jika:** user dapat membuat, membuka, mengganti nama, menghapus conversation dan melihat riwayatnya setelah reload.

### P2 — Character UI

- Tambahkan folder/model Chisa.
- Render `.glb` menggunakan React Three Fiber.
- Atur kamera, skala, posisi, dan lighting secukupnya.
- Fallback jika model belum ada atau WebGL gagal.
- Idle bawaan hanya jika tersedia; jangan membuat animasi kompleks.

**Selesai jika:** Chisa tampil dengan benar di desktop dan mobile, tidak menghalangi chat, dan halaman tetap usable jika model gagal.

### P3 — Gemini AI + Personality

- Integrasi `gemini-3.5-flash-lite` via `@google/genai` pada backend.
- Terapkan system instruction Chisa.
- Context history terbatas.
- Simpan pesan user dan assistant.
- Implementasi greeting event pada setiap kunjungan baru.
- Tanya preferred name saat pertama kali.
- Gunakan preferred name setelah dikonfirmasi.
- Gunakan respons non-streaming; jangan menambahkan streaming.
- Error handling untuk quota, timeout, dan model failure.
- Uji bahasa Indonesia dan Inggris.

**Selesai jika:** semua flow chat berfungsi, Chisa tidak terdengar seperti customer service, greeting hanya muncul sekali per kunjungan, dan riwayat bisa dilanjutkan.

## 14. Test Cases wajib

1. Pengguna baru login Google: Chisa menyapa dan bertanya nama panggilan.
2. Pengguna menjawab nama: preferred_name tersimpan.
3. Pengguna refresh halaman: tidak ada sapaan duplikat pada browser session yang sama.
4. Pengguna menutup dan membuka kembali website: Chisa menyapa lagi secara natural.
5. Pengguna lama membuka website: Chisa memakai preferred_name dan bertanya kabar.
6. Pengguna membuka chat lama: konteks terakhir bisa dipakai tanpa mengarang.
7. Dua user berbeda tidak bisa membaca conversation satu sama lain.
8. Gemini quota habis: UI menampilkan error yang jelas dan tidak kehilangan pesan yang sudah tersimpan.
9. Model GLB hilang: UI menampilkan fallback dan chat tetap berjalan.
10. Tampilan mobile tidak membuat karakter mengambil seluruh layar.
11. Pesan bahasa Inggris dibalas dalam bahasa Inggris.
12. Chisa tidak selalu mengakhiri jawaban dengan pertanyaan.

## 15. Definisi MVP Selesai

MVP dianggap selesai setelah P0–P3 lulus acceptance criteria. Setelah itu project versi pertama berhenti. Jangan lanjut ke voice, GPU, atau fitur besar lainnya kecuali diminta secara eksplisit.

---

## Lampiran: sumber teknis

Lihat `references/RESEARCH_NOTES.md` untuk tautan dokumentasi dan catatan verifikasi model serta asset Chisa.
