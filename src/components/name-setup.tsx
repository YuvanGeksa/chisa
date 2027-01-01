"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NameSetup() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const preferredName = name.trim().replace(/\s+/gu, " ");
    if (!preferredName || preferredName.length > 40) {
      setError("Nama panggilan harus berisi 1–40 karakter.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/profile/name", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: preferredName }),
      });
      const result = (await response.json().catch(() => null)) as { error?: string } | null;

      if (!response.ok) {
        const message = result?.error === "guest_auth_not_enabled"
          ? "Mode tamu belum diaktifkan di Supabase. Aktifkan Anonymous Sign-Ins pada pengaturan Authentication."
          : result?.error === "profile_storage_unavailable"
            ? "Database Chisa belum siap. Migration Supabase perlu diterapkan sebelum nama bisa disimpan."
            : result?.error === "session_unavailable"
              ? "Sesi tamu belum berhasil dibuat. Periksa koneksi lalu coba lagi."
              : "Nama belum berhasil disimpan. Coba lagi.";
        setError(message);
        setSaving(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Koneksi bermasalah. Nama belum tersimpan, coba lagi.");
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 px-6 py-12">
      <div className="space-y-3">
        <p className="text-sm uppercase tracking-[0.2em] text-mute">Chisa</p>
        <h1 className="font-serif text-4xl">Sebelum kita ngobrol…</h1>
        <p className="text-mute">Chisa boleh tahu kamu ingin dipanggil siapa? Nama ini disimpan bersama sesi chat-mu supaya Chisa bisa mengingatnya saat kamu kembali.</p>
      </div>

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="preferred-name" className="block text-sm text-mute">Nama panggilan</label>
        <input
          id="preferred-name"
          name="name"
          autoComplete="nickname"
          autoFocus
          required
          minLength={1}
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Kamu ingin dipanggil apa?"
          className="w-full rounded-2xl border border-mute/40 bg-transparent px-4 py-3 outline-none focus:border-paper"
        />
        {error && <p role="alert" className="text-sm text-thread">{error}</p>}
        <button
          type="submit"
          disabled={saving || !name.trim()}
          className="w-full rounded-full bg-paper px-5 py-3 font-medium text-ink disabled:opacity-50"
        >
          {saving ? "Menyimpan…" : "Mulai ngobrol"}
        </button>
      </form>
      <p className="text-xs text-mute">Tanpa Google, email, password, atau proses login. Sesi tamu disimpan oleh Supabase di browser ini.</p>
    </main>
  );
}
