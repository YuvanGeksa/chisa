"use client";
import { useRef, useState } from "react";

const labels = { idle: "Putar suara", loading: "Menyiapkan suara…", playing: "Hentikan", failed: "Suara gagal, coba lagi" };

export function SpeakButton({ messageId }: { messageId: string }) {
  const [state, setState] = useState<keyof typeof labels>("idle");
  const audio = useRef<HTMLAudioElement | null>(null);

  async function toggle() {
    if (state === "playing") {
      audio.current?.pause();
      return setState("idle");
    }
    setState("loading");
    try {
      const res = await fetch("/api/voice", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messageId }) });
      if (!res.ok) throw new Error("voice");
      const player = new Audio(URL.createObjectURL(await res.blob()));
      player.onended = () => setState("idle");
      audio.current = player;
      await player.play();
      setState("playing");
    } catch {
      setState("failed");
    }
  }

  return <button onClick={toggle} disabled={state === "loading"} className="text-xs text-thread">{labels[state]}</button>;
}
