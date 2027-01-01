"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginButton() {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function login() {
    setBusy(true);
    setFailed(false);
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
      if (error) throw error;
    } catch (e) {
      console.error(e);
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={login} disabled={busy} className="rounded-full bg-paper px-5 py-3 font-medium text-ink disabled:opacity-60">
        {busy ? "Membuka Google…" : "Masuk dengan Google"}
      </button>
      {failed && <p role="alert" className="text-thread">Tidak bisa memulai login. Periksa koneksi lalu coba lagi.</p>}
    </>
  );
}
