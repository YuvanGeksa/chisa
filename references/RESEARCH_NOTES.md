# Research Notes — AI Companion Chisa

Tanggal pengecekan: 1 Januari 2027.

## 1. Gemini model

**Model ID yang dipilih:** `gemini-3.5-flash-lite`

Dokumentasi resmi Google AI Studio saat pengecekan menampilkan model ini sebagai model stabil dan memiliki tombol “Try in Google AI Studio”. Model code yang benar adalah persis `gemini-3.5-flash-lite`.

Sifat model menurut dokumentasi:
- Model low-latency dan cost-effective untuk workload high-throughput.
- Input: teks, gambar, video, audio, PDF; output: teks.
- Context limit tercantum 1,048,576 token; maximum output 65,536 token.
- System instruction didukung.
- Thinking didukung.
- Audio generation dan Live API tidak didukung pada model ini.
- Harga/free-tier dan kuota dapat berubah; cek halaman pricing dan dashboard AI Studio pada saat deploy.
- Dokumentasi menyatakan `temperature`, `top_p`, dan `top_k` diabaikan untuk Gemini 3.5 dan model yang lebih baru. Jangan berharap parameter tersebut mengubah karakter respons.

Untuk chatbot companion, model ini bukan model yang secara khusus ditujukan untuk roleplay. Personality harus dibentuk dengan system instruction, contoh dialog, context history, dan test cases.

### Cara panggil API

Dokumentasi AI Studio saat ini menganjurkan SDK JavaScript `@google/genai` dan Interactions API. Contoh resmi menggunakan:

```ts
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});
const interaction = await ai.interactions.create({
  model: "gemini-3.5-flash-lite",
  input: "Hello",
  system_instruction: "You are a warm, natural companion.",
  generation_config: {
    thinking_level: "minimal",
    max_output_tokens: 500,
  },
});

console.log(interaction.output_text);
```

Untuk production Next.js, instantiate SDK hanya pada server dan berikan `apiKey: process.env.GEMINI_API_KEY` secara eksplisit. Jangan import file tersebut ke Client Component.

### Dokumen resmi

- Models: https://aistudio.google.com/docs/models
- Model page: https://aistudio.google.com/docs/models/gemini-3.5-flash-lite
- Getting started: https://aistudio.google.com/docs/get-started?lang=node
- Text generation / system instructions: https://aistudio.google.com/docs/text-generation
- Pricing: https://aistudio.google.com/docs/pricing
- API keys: https://aistudio.google.com/apikey

## 2. Google Auth dengan Supabase

Gunakan Supabase Auth social login provider `google`, melalui `signInWithOAuth({ provider: 'google' })`. Untuk Next.js App Router dan cookie-based SSR gunakan `@supabase/ssr` bersama `@supabase/supabase-js`.

Referensi resmi:
- Supabase Google OAuth: https://supabase.com/docs/guides/auth/social-login/auth-google
- Supabase Next.js quickstart: https://supabase.com/docs/guides/auth/quickstarts/nextjs

Pengaturan dashboard yang dibutuhkan:
1. Buat OAuth client Google di Google Cloud Console.
2. Masukkan Google Client ID dan Client Secret pada Supabase Auth > Providers > Google.
3. Salin callback URL yang ditampilkan Supabase ke Authorized redirect URIs di Google Cloud.
4. Atur Site URL dan Redirect URLs di Supabase untuk domain Vercel dan local development.
5. Simpan nilai URL dan publishable key Supabase di environment variables Vercel.

## 3. Next.js dan Vercel

Gunakan App Router dan Route Handlers untuk endpoint server. `GEMINI_API_KEY` harus hanya server-side. Next.js mengirim env variable ke browser bila diberi prefix `NEXT_PUBLIC_`; karena itu jangan pernah memberi prefix tersebut pada Gemini key atau Supabase secret/service-role key.

Referensi resmi:
- Next.js Route Handlers: https://nextjs.org/docs/app/getting-started/route-handlers
- Next.js environment variables: https://nextjs.org/docs/app/guides/environment-variables
- Next.js project structure: https://nextjs.org/docs/app/getting-started/project-structure
- Vercel: https://vercel.com/docs

## 4. React Three Fiber / Three.js

Gunakan React Three Fiber untuk mengintegrasikan Three.js ke React, serta `@react-three/drei` untuk helper GLTF. File GLB sebaiknya ditempatkan pada `public/models/chisa/chisa.glb` dan dimuat dari URL `/models/chisa/chisa.glb`.

Referensi:
- React Three Fiber: https://r3f.docs.pmnd.rs/getting-started/introduction
- R3F loading models: https://r3f.docs.pmnd.rs/tutorials/loading-models
- Drei: https://github.com/pmndrs/drei
- Three.js GLTFLoader: https://threejs.org/docs/#examples/en/loaders/GLTFLoader

## 5. Model Chisa yang dipilih

Listing Sketchfab yang dipilih pengguna:

**Chisa Wuthering Waves Character Graceful Fighter**  
Creator pada listing: `naziafaiz`  
URL: https://sketchfab.com/3d-models/chisa-wuthering-waves-character-graceful-fighter-7e16d31a04994b829e10a90cb569698e

Info yang tampil pada hasil listing ketika dicek:
- Download 3D Model tersedia pada listing.
- 95.8k triangles.
- 48.6k vertices.
- Listing menyebut lisensi “CC Attribution / Creative Commons Attribution”.

Verifikasi file yang ada di repository:
- Source asset tersedia di `assets/chisa/chisa_wuthering_waves_character_graceful_fighter.glb`.
- File runtime yang sama tersedia di `public/models/chisa/chisa.glb`; keduanya identik pada pemeriksaan SHA-256.
- File adalah GLB 2.0 berukuran sekitar 7.3 MB, dengan 7 mesh, 7 material, 7 texture/image, dan tidak memiliki animation clip.
- Metadata GLB menyebut creator `naziafaiz`, source listing Sketchfab di atas, dan lisensi `CC-BY-4.0`.
- Viewer aplikasi memuat `/models/chisa/chisa.glb`. Mesh bounds menunjukkan sumbu tinggi berada pada Z; viewer memutar model ke sumbu Y-up agar kamera menghadap sisi depan. Karena tidak ada animation clip, model ditampilkan statis.

Lisensi uploader tidak otomatis membuktikan uploader memiliki hak untuk melisensikan IP Chisa/Wuthering Waves milik Kuro Games. Sebelum website dipublikasikan luas atau digunakan komersial, periksa ketentuan atribusi dan hak atas IP karakter. Jangan menganggap pemeriksaan struktur GLB sebagai audit legal.

## 6. Prinsip prompt agar Gemini tidak kaku

- Tetapkan gaya sebagai companion, bukan customer service.
- Gunakan contoh balasan yang natural untuk curhat, small talk, bercanda, dan bilingual.
- Batasi panjang jawaban default.
- Jangan memaksa pertanyaan di akhir setiap jawaban.
- Ikuti bahasa user.
- Gunakan nama panggilan hanya setelah user mengonfirmasi.
- Kirim 12–16 pesan terakhir, bukan seluruh percakapan tanpa batas.
- Uji dengan kumpulan skenario dan revisi prompt, bukan mengandalkan parameter temperature.
