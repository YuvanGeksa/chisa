# Supabase Google OAuth Setup — Chisa P3

Panduan ini mengaktifkan Google OAuth pada project Supabase yang benar untuk website Chisa P3. Perubahan source code atau deployment Vercel **tidak dapat** mengaktifkan provider Google pada project Supabase yang di-host.

## URL produksi yang harus dipakai

| Pengaturan | Nilai |
|---|---|
| Website origin | `https://chisa-bot.vercel.app` |
| Application callback | `https://chisa-bot.vercel.app/auth/callback` |
| Supabase OAuth callback | Salin URL yang ditampilkan di halaman konfigurasi provider Google Supabase; biasanya `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback` |

**Dua callback itu berbeda.** Google mengirim respons OAuth ke callback milik Supabase (`/auth/v1/callback`). Setelah Supabase menyelesaikan pertukaran OAuth, Supabase mengembalikan browser ke callback aplikasi (`/auth/callback`) yang menukar authorization code menjadi session PKCE.

## 1. Aktifkan Google pada project Supabase

1. Buka [Supabase Dashboard](https://supabase.com/dashboard).
2. Pilih project yang benar-benar dipakai website produksi. Cocokkan project ini dengan nilai `NEXT_PUBLIC_SUPABASE_URL` pada Vercel Production. URL tersebut berbentuk `https://<SUPABASE_PROJECT_REF>.supabase.co`.
3. Buka **Authentication → Sign In / Providers** (pada sebagian tampilan dashboard, labelnya dapat muncul sebagai **Authentication → Providers**).
4. Pilih **Google**.
5. Aktifkan toggle **Enable Sign in with Google**.
6. Biarkan halaman provider ini terbuka dan salin **Callback URL** yang ditampilkan Supabase. URL inilah yang nanti dimasukkan ke Google Cloud.
7. Setelah Client ID dan Client Secret Google tersedia, masukkan keduanya ke kolom Google provider di halaman ini.
8. Klik **Save**.

Jangan memasukkan Client ID/Secret ke source code, `.env.example`, atau variabel `NEXT_PUBLIC_*`. Client Secret dikelola oleh konfigurasi provider Supabase.

## 2. Buat OAuth Client ID di Google Cloud

1. Buka [Google Cloud Console — Credentials](https://console.cloud.google.com/apis/credentials) pada project Google Cloud yang akan digunakan.
2. Buka **Google Auth Platform → Clients** (atau halaman **Credentials**, tergantung tampilan console).
3. Pilih **Create Client** / **Create Credentials → OAuth client ID**.
4. Pilih application type **Web application** dan beri nama yang mudah dikenali, misalnya `Chisa P3 Production`.
5. Pada **Authorized JavaScript origins**, tambahkan persis:

   ```text
   https://chisa-bot.vercel.app
   ```

6. Pada **Authorized redirect URIs**, tambahkan persis callback URL yang disalin dari halaman Google provider Supabase pada langkah 1. Bentuk umumnya:

   ```text
   https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback
   ```

   Ganti placeholder dengan project ref yang benar. Jangan masukkan `https://chisa-bot.vercel.app/auth/callback` ke daftar redirect URI Google untuk integrasi Supabase ini.

7. Buat client, lalu salin **Client ID** dan **Client Secret** yang dihasilkan.
8. Kembali ke Supabase Dashboard → **Authentication → Sign In / Providers → Google**. Masukkan Client ID dan Client Secret tersebut, pastikan provider tetap aktif, lalu **Save**.

Redirect URI Google harus sama persis dengan URI Supabase yang disediakan dashboard—termasuk skema HTTPS, host, path, dan trailing slash bila ada.

## 3. Atur URL Configuration di Supabase

Pada project Supabase yang sama, buka **Authentication → URL Configuration**.

Atur:

**Site URL**

```text
https://chisa-bot.vercel.app
```

**Additional Redirect URLs** — tambahkan:

```text
https://chisa-bot.vercel.app/auth/callback
```

Simpan perubahan. Tambahkan `http://localhost:3000/auth/callback` dan origin localhost hanya bila memang akan menguji local development; URL localhost tidak diperlukan untuk login produksi.

## 4. Verifikasi Environment Variables di Vercel

1. Buka [Vercel Dashboard](https://vercel.com/dashboard), pilih project yang men-deploy `chisa-bot`.
2. Buka **Settings → Environment Variables**.
3. Periksa environment **Production**. Pastikan variabel berikut diset pada scope tersebut:

   | Variable | Ketentuan |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL dari project Supabase tempat Google provider diaktifkan. |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key dari project Supabase yang sama; ini nama utama yang dipakai source. |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Fallback opsional untuk project lama. Dipakai hanya jika publishable key kosong/tidak ada. |
   | `SUPABASE_SERVICE_ROLE_KEY` | Service-role secret dari project yang sama; server-side only, jangan beri prefix `NEXT_PUBLIC_`. |

4. Pastikan URL dan public key berasal dari **project Supabase yang sama**. Mengaktifkan Google di Project A tidak akan memperbaiki deployment yang memakai URL/key Project B.
5. Jika kedua public key disetel, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` yang tidak kosong akan dipilih lebih dulu. Jika kosong, source akan fallback ke `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
6. Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di client component, HTML, log, atau variable `NEXT_PUBLIC_*`. Source memakai key tersebut pada alur server untuk penyimpanan pesan assistant.
7. Setelah mengubah environment variable Vercel, lakukan **redeploy** deployment Production agar build/runtime terbaru memakai nilai tersebut.

## 5. Urutan uji setelah konfigurasi selesai

1. Pastikan Google provider tersimpan dalam keadaan aktif pada project Supabase yang URL-nya dipakai Production.
2. Pastikan Authorized redirect URI Google sama persis dengan callback URL Supabase.
3. Pastikan Site URL dan Additional Redirect URLs Supabase berisi URL produksi di atas.
4. Pastikan environment Production Vercel mengarah ke project dan public key yang sama, lalu redeploy bila ada perubahan.
5. Buka `https://chisa-bot.vercel.app/login`, pilih **Masuk dengan Google**, selesaikan pemilihan akun Google, dan pastikan browser kembali ke `/auth/callback` lalu diarahkan ke `/` dalam keadaan login.

## Diagnosis singkat

- `Unsupported provider: provider is not enabled`: Google provider belum aktif pada project Supabase yang menerima request, atau Vercel memakai URL project yang berbeda dari project yang sedang dikonfigurasi.
- `redirect_uri_mismatch` di Google: Authorized redirect URI Google tidak sama persis dengan Supabase callback URL.
- Kembali ke `/login?error=oauth`: periksa error callback, kesesuaian project/key, dan apakah alur PKCE dimulai dari browser client `@supabase/ssr`.
- Tidak ada konfigurasi di ZIP yang dapat menyalakan provider remote atau membuat Client ID/Secret. Aktifkan dan simpan konfigurasi dashboard secara manual.

## Referensi resmi

- [Supabase — Sign in with Google](https://supabase.com/docs/guides/auth/social-login/auth-google)
- [Supabase — Redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase — Creating a client for SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&router=app)
- [Google — OAuth 2.0 for Web Server Applications](https://developers.google.com/identity/protocols/oauth2/web-server)
