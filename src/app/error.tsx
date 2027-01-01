"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // The digest is safe to correlate with server logs; never show raw errors to visitors.
    console.error("[app.error-boundary]", { digest: error.digest ?? "unavailable" });
  }, [error]);

  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6 text-center">
      <p role="alert">Data gagal dimuat. Periksa koneksi dan konfigurasi database, lalu coba lagi.</p>
      <button onClick={() => reset()} className="rounded-full border border-mute/40 px-5 py-2">Coba lagi</button>
    </main>
  );
}
