"use client";

export default function ErrorPage() {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <p role="alert">Data gagal dimuat. Periksa koneksi dan pastikan migration sudah dijalankan.</p>
      <button onClick={() => window.location.reload()} className="rounded-full border border-mute/40 px-5 py-2">Coba lagi</button>
    </main>
  );
}
