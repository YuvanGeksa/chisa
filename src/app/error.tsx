"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <h1 className="font-serif text-3xl">Chisa belum bisa memuat chat</h1>
      <p role="alert" className="max-w-md text-mute">Penyimpanan percakapan sedang tidak tersedia. Periksa koneksi dan konfigurasi Supabase, lalu coba lagi.</p>
      <button onClick={() => reset()} className="rounded-full border border-mute/40 px-5 py-2">Coba lagi</button>
    </main>
  );
}
