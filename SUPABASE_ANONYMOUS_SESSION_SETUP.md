# Supabase Anonymous Session Setup — Chisa P3

Chisa tidak lagi memiliki halaman login, tombol Google, email, atau password. Pengunjung cukup mengisi nama panggilan. Di belakang layar, Supabase Auth membuat **anonymous user** dan menyimpan session melalui cookie `@supabase/ssr`.

## 1. Aktifkan Anonymous Sign-Ins

1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan pilih project yang sama dengan `NEXT_PUBLIC_SUPABASE_URL` pada Vercel Production.
2. Buka **Authentication → Sign In / Providers**.
3. Cari **Anonymous Sign-Ins** / **Allow anonymous sign-ins**, lalu aktifkan.
4. Simpan perubahan.

Untuk Supabase lokal, aktifkan juga pengaturan ini pada `supabase/config.toml`:

```toml
[auth]
enable_anonymous_sign_ins = true
```

Jika setting ini tidak aktif, endpoint `/api/profile/name` akan mengembalikan error aman `guest_auth_not_enabled` dan UI akan meminta admin mengaktifkan mode tamu.

## 2. Pastikan migrations sudah diterapkan

Jalankan empat migration aktif secara berurutan dari folder `supabase/migrations/`:

1. `20270101000000_profiles.sql`
2. `20270101010000_chat.sql`
3. `20270101020000_ai.sql`
4. `20270101030000_message_event_keys.sql`

Migrations ini membuat tabel profile/chat serta RLS. Anonymous users menggunakan PostgreSQL role `authenticated`, sehingga policy ownership yang memakai `auth.uid()` tetap membatasi setiap pengguna ke datanya sendiri. Jangan membuat policy `anon` terbuka dan jangan menonaktifkan RLS.

## 3. Environment variables

Pada Vercel project Production yang menjalankan Chisa, pastikan:

- `NEXT_PUBLIC_SUPABASE_URL` — URL project Supabase yang benar.
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — publishable key dari project yang sama (atau fallback `NEXT_PUBLIC_SUPABASE_ANON_KEY` untuk project lama).
- `SUPABASE_SERVICE_ROLE_KEY` — server-only, tanpa prefix `NEXT_PUBLIC_`.
- `GEMINI_API_KEY` — server-only.

Tidak ada Client ID/Secret Google OAuth atau application callback URL yang dibutuhkan aplikasi ini.

## 4. Session dan riwayat chat

- Anonymous session dibuat saat pengunjung mengirim nama pertamanya, bukan setiap page load.
- Jika session cookie masih ada dan valid, API memakai UID yang sama dan tidak memanggil `signInAnonymously()` lagi.
- Nama disimpan pada `profiles.preferred_name`; chat API dan greeting API menolak memanggil Gemini sebelum nama tersedia.
- Percakapan yang sudah ada dipakai kembali saat halaman dibuka lagi. Percakapan baru hanya dibuat lewat tindakan eksplisit pengguna atau saat belum ada percakapan.
- Jika pengguna menghapus cookie/browser data atau memakai perangkat lain, identitas anonymous lama tidak dapat dipulihkan tanpa metode login. Ini batasan bawaan anonymous auth.
- Supabase menyimpan anonymous users di `auth.users` dan tidak membersihkannya otomatis. Pertimbangkan CAPTCHA/Turnstile dan rate limit. Cleanup hanya boleh memakai kebijakan retensi yang disetujui, karena menghapus user dapat menghapus profile dan riwayat chat terkait.

## 5. Verifikasi manual

1. Buka `https://chisa-bot.vercel.app` pada browser baru/private window.
2. Pastikan tidak ada halaman login atau tombol Google.
3. Isi nama panggilan dan pilih **Mulai ngobrol**.
4. Periksa bahwa profile tersimpan dan Chisa menyapa dengan nama tersebut.
5. Kirim pesan, refresh halaman, lalu pastikan UID dan riwayat conversation tetap sama.
6. Buka tab baru pada browser yang sama. Pastikan session tetap digunakan dan tidak membuat conversation baru secara otomatis.
7. Coba API chat sebelum nama tersimpan; server harus menolak request dan tidak memanggil Gemini.

Uji di atas membutuhkan Supabase Anonymous Sign-Ins yang diaktifkan, migrations yang sudah diterapkan, dan environment variable server yang benar.
