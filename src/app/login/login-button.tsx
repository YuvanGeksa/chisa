"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { siteUrl } from "@/lib/site-url";

export default function LoginButton() {
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function login() {
    setBusy(true);
    setErrorMessage(null);

    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: new URL("/auth/callback", siteUrl()).toString() },
      });

      if (error) throw error;
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      const providerDisabled = /unsupported provider|provider is not enabled/i.test(message);

      // Keep logs useful without printing raw error objects or configuration data.
      console.error(
        "Google OAuth sign-in could not start:",
        providerDisabled ? "provider_not_enabled" : "request_failed",
      );

      setErrorMessage(
        providerDisabled
          ? "Login Google belum diaktifkan pada project Supabase yang digunakan website ini. Aktifkan provider Google di dashboard Supabase yang sesuai."
          : "Tidak bisa memulai login Google. Periksa koneksi dan konfigurasi Auth Supabase, lalu coba lagi.",
      );
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={login} disabled={busy} className="rounded-full bg-paper px-5 py-3 font-medium text-ink disabled:opacity-60">
        {busy ? "Membuka Google…" : "Masuk dengan Google"}
      </button>
      {errorMessage && <p role="alert" className="text-thread">{errorMessage}</p>}
    </>
  );
}
