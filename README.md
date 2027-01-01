# Chisa P3

Chisa adalah website chatbot sederhana dengan Google authentication, Gemini, conversation history, greeting per kunjungan, preferred name, dan model 3D Chisa.

Repository ini berisi source aplikasi Next.js; folder `starter/` hanya berisi referensi lama dan bukan source runtime utama.

## Stack

- Next.js App Router + TypeScript
- Supabase Auth (Google OAuth) + PostgreSQL
- Gemini melalui `@google/genai`
- React Three Fiber, Three.js, dan Drei untuk viewer GLB
- Deployment web/API: Vercel

## Menjalankan lokal

Gunakan Node.js 24.x sesuai `package.json`. Repository ZIP ini tidak menyertakan `package-lock.json`, jadi gunakan `npm install` untuk membuat dependency tree lokal.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Isi `.env.local`:

| Variable | Keterangan |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL Supabase |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key Supabase. Kode juga menerima `NEXT_PUBLIC_SUPABASE_ANON_KEY` untuk project lama. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key untuk menyimpan pesan assistant melewati RLS. Jangan pernah memakai prefix `NEXT_PUBLIC_`. |
| `GEMINI_API_KEY` | API key Google AI Studio, server-only. |
| `GEMINI_MODEL` | Opsional; default `gemini-3.5-flash-lite`. |

## Supabase setup

1. Buat project Supabase.
2. Jalankan migration dalam `supabase/migrations/` sesuai urutan nama file.
3. Aktifkan provider Google di Supabase Auth.
4. Konfigurasikan Google OAuth Client ID/Secret pada Supabase.
5. Tambahkan callback URL Supabase yang ditampilkan pada dashboard ke Authorized redirect URIs Google.
6. Atur Site URL dan Redirect URLs untuk localhost serta domain deployment.
7. Ambil URL, publishable key, dan service role key dari dashboard Supabase. Simpan service role hanya sebagai environment variable server.

Migration aktif membuat tabel `profiles`, `conversations`, dan `messages`, termasuk policy RLS. Jangan gunakan `starter/supabase/schema.sql` sebagai pengganti migration aktif.

## Gemini setup

Buat API key di Google AI Studio dan isi `GEMINI_API_KEY`. Kode memanggil model `GEMINI_MODEL` (default `gemini-3.5-flash-lite`) dari Route Handler server. API key tidak boleh dikirim ke browser.

## Model 3D

File model sudah tersedia di:
- `assets/chisa/chisa_wuthering_waves_character_graceful_fighter.glb` — asset sumber.
- `public/models/chisa/chisa.glb` — file yang dimuat oleh website.

Viewer menggunakan URL `/models/chisa/chisa.glb`. Model ini tidak menyertakan animation clip sehingga ditampilkan statis. Lihat `assets/chisa/README.md` dan `references/RESEARCH_NOTES.md` untuk catatan model serta atribusi.

## Perintah pemeriksaan

```bash
npm run lint
npm run typecheck
npm run build
```

Tidak ada test suite otomatis khusus chatbot pada repository saat ini. Uji OAuth, CRUD database, greeting, dan Gemini secara live membutuhkan konfigurasi Supabase/Google yang valid.

## Di luar scope

Voice generation, VoxCPM, GPU inference, TTS, dan provider AI alternatif tidak dibutuhkan untuk menjalankan chatbot. File legacy terkait yang masih ada di repository bukan dependency runtime chatbot.
