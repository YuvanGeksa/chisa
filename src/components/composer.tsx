"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useChatVisit } from "./chat-visit";

type ChatResult = { id?: string; error?: string; pending?: boolean; status: number };

async function postChat(payload: object): Promise<ChatResult> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = (await response.json().catch(() => null)) as Omit<ChatResult, "status"> | null;
  return { ...(result ?? {}), status: response.status };
}

export function RetryButton({ conversationId }: { conversationId: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const router = useRouter();

  const retry = () =>
    start(async () => {
      const result = await postChat({ conversationId, retry: true }).catch(() => null);
      setError(result?.error ?? (result ? "" : "Koneksi bermasalah."));
      router.refresh();
    });

  return (
    <div className="text-sm">
      <button onClick={retry} disabled={pending} className="text-thread">
        {pending ? "Chisa sedang mengetik…" : "Minta Chisa membalas"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export function Composer({ conversationId }: { conversationId: string | null }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [requestId, setRequestId] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();
  const { ensureGreeting } = useChatVisit();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (pending || !text.trim()) return;
    setError("");

    start(async () => {
      try {
        // Share the greeting request with Greeter. The first user message is held
        // until the greeting endpoint returns its conversation ID.
        const greetingConversationId = await ensureGreeting();
        const targetConversationId = conversationId ?? greetingConversationId;
        const idempotencyKey = requestId ?? crypto.randomUUID();
        setRequestId(idempotencyKey);

        const result = await postChat({
          conversationId: targetConversationId,
          content: text,
          requestId: idempotencyKey,
        });

        if (!result.id) {
          setError(result.error ?? "Pesan gagal dikirim.");
          return;
        }

        setText("");
        setRequestId(null);
        setError(result.error ?? "");
        if (!conversationId) {
          router.push(`/?c=${result.id}${result.error ? `&error=${result.status === 429 ? "quota" : "ai"}` : ""}`);
        } else {
          router.refresh();
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Koneksi bermasalah. Coba lagi.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="border-t border-mute/20 p-3">
      {error && <p role="alert" className="mb-2 text-sm text-thread">{error}</p>}
      <div className="flex items-end gap-2">
        <textarea
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setRequestId(null);
          }}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing &&
              window.matchMedia("(pointer: fine)").matches
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          readOnly={pending}
          maxLength={4000}
          rows={2}
          aria-label="Pesan"
          placeholder="Tulis pesan"
          className="min-w-0 flex-1 resize-none rounded-2xl border border-mute/40 bg-transparent px-4 py-2"
        />
        <button disabled={pending || !text.trim()} className="rounded-full bg-paper px-4 py-2 font-medium text-ink disabled:opacity-50">
          {pending ? "Mengirim…" : "Kirim"}
        </button>
      </div>
    </form>
  );
}
