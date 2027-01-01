"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useChatVisit } from "./chat-visit";

export function Greeter({ conversationId }: { conversationId: string | null }) {
  const router = useRouter();
  const { ensureGreeting } = useChatVisit();
  const [note, setNote] = useState("Chisa sedang menyapa…");
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    ensureGreeting()
      .then((id) => {
        if (cancelled) return;
        setNote("");
        if (!id) return;
        const composer = document.querySelector<HTMLTextAreaElement>("textarea");
        if (!conversationId && id !== conversationId && !composer?.value && document.activeElement !== composer) {
          router.replace(`/?c=${id}`);
        }
        router.refresh();
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setFailed(true);
        setNote(error instanceof Error ? error.message : "Sapaan gagal dimuat.");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt, conversationId, ensureGreeting, router]);

  if (!note) return null;
  return (
    <div className="flex items-center gap-3 px-4 py-2 text-sm text-mute">
      <p role={failed ? "alert" : "status"}>{note}</p>
      {failed && (
        <button
          type="button"
          className="text-thread underline"
          onClick={() => {
            setFailed(false);
            setNote("Chisa sedang menyapa…");
            setAttempt((value) => value + 1);
          }}
        >
          Coba lagi
        </button>
      )}
    </div>
  );
}
