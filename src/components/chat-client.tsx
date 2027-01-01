"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function Drawer({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} aria-label="Buka daftar percakapan" aria-expanded={open} className="fixed left-2 top-2 z-10 size-10 text-xl md:hidden">☰</button>
      {open && <button aria-label="Tutup daftar percakapan" onClick={() => setOpen(false)} className="fixed inset-0 z-20 bg-black/60 md:hidden" />}
      <aside
        onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
        className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-30 w-72 flex-col gap-3 border-r border-mute/20 bg-ink p-3 md:static md:flex`}
      >
        {children}
      </aside>
    </>
  );
}

const subscribe = () => () => {};

export function Time({ iso }: { iso: string }) {
  const label = useSyncExternalStore(
    subscribe,
    () => new Date(iso).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
    () => "",
  );
  return <time dateTime={iso} className="text-xs text-mute">{label}</time>;
}

export function ScrollToEnd({ marker }: { marker: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.scrollIntoView(), [marker]);
  return <div ref={ref} />;
}

export function DeleteButton() {
  return (
    <button onClick={(e) => { if (!window.confirm("Hapus percakapan ini beserta pesannya?")) e.preventDefault(); }} className="text-thread">
      Hapus percakapan
    </button>
  );
}
