# Starter Reference (Legacy)

Folder ini berisi contoh awal yang dipakai saat menyiapkan project, bukan source runtime aplikasi saat ini.

Source aplikasi aktif berada di `src/`. Database schema dan policy yang dipakai aplikasi berada di `supabase/migrations/`; jangan mengganti atau menggabungkannya dengan `starter/supabase/schema.sql` tanpa audit migration terlebih dahulu.

Isi referensi:
- `starter/src/lib/chisa-persona.ts`: baseline persona lama; source aktif ada di `src/lib/chisa-persona.ts`.
- `starter/src/lib/gemini.ts`: contoh helper Gemini lama; source aktif ada di `src/lib/reply.ts`.
- `starter/src/components/ChisaViewer.example.tsx`: contoh viewer GLB lama; viewer aktif ada di `src/components/chisa-viewer.tsx`.
- `starter/src/lib/voxcpm.ts`: artefak eksperimen lama, tidak dipakai chatbot aktif.
- `starter/supabase/schema.sql`: schema awal, bukan migration production.

Untuk menjalankan dan mengonfigurasi aplikasi, ikuti `README.md` root. Jangan menyalin kode starter di atas source aktif secara otomatis.
