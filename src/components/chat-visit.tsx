"use client";

import { createContext, useCallback, useContext, useRef } from "react";

type ChatVisitValue = { ensureGreeting: () => Promise<string | null> };
const ChatVisitContext = createContext<ChatVisitValue | null>(null);

export function ChatVisitProvider({
  conversationId,
  userId,
  forceNew = false,
  children,
}: {
  conversationId: string | null;
  userId: string;
  forceNew?: boolean;
  children: React.ReactNode;
}) {
  const greetingPromise = useRef<Promise<string> | null>(null);
  const greetedKey = `chisa_greeted:${userId}`;
  const visitKey = `chisa_visit_id:${userId}`;

  const ensureGreeting = useCallback((): Promise<string | null> => {
    if (greetingPromise.current) return greetingPromise.current;
    const alreadyGreeted = sessionStorage.getItem(greetedKey) === "1";
    if (alreadyGreeted && conversationId) return Promise.resolve(conversationId);
    if (alreadyGreeted && forceNew) return Promise.resolve(null);

    let visitId = sessionStorage.getItem(visitKey);
    if (!visitId) {
      visitId = crypto.randomUUID();
      sessionStorage.setItem(visitKey, visitId);
    }

    const task = (async () => {
      const response = await fetch("/api/greeting", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ visitId, conversationId, forceNew }),
      });
      const result = (await response.json().catch(() => null)) as { id?: string; error?: string; pending?: boolean } | null;
      if (!response.ok || !result?.id) throw new Error(result?.error ?? "Sapaan gagal dimuat.");
      if (result.pending) throw new Error("Sapaan masih diproses. Tunggu sebentar, lalu coba lagi.");
      sessionStorage.setItem(greetedKey, "1");
      return result.id;
    })();

    greetingPromise.current = task;
    void task.catch(() => {
      if (greetingPromise.current === task) greetingPromise.current = null;
    });
    return task;
  }, [conversationId, forceNew, greetedKey, visitKey]);

  return (
    <ChatVisitContext.Provider value={{ ensureGreeting }}>
      {children}
    </ChatVisitContext.Provider>
  );
}

export function useChatVisit() {
  const context = useContext(ChatVisitContext);
  if (!context) throw new Error("ChatVisitProvider belum dipasang.");
  return context;
}
