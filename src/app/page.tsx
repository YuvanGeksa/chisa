
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  DeleteButton,
  Drawer,
  ScrollToEnd,
  Time,
} from "@/components/chat-client";
import { ChisaPanel } from "@/components/chisa-panel";
import { Greeter } from "@/components/greeter";
import { ChatVisitProvider } from "@/components/chat-visit";
import { SpeakButton } from "@/components/speak-button";
import { Composer, RetryButton } from "@/components/composer";
import { createClient } from "@/lib/supabase/server";
import { logSupabaseError } from "@/lib/supabase/diagnostics";
import { NameSetup } from "@/components/name-setup";
import {
  deleteConversation,
  renameConversation,
} from "./actions";

const errors: Record<string, string> = {
  rename: "Nama percakapan gagal diubah.",
  delete: "Percakapan gagal dihapus.",
  notfound: "Percakapan tidak ditemukan.",
  quota: "Kuota Gemini sedang habis. Pesanmu sudah tersimpan.",
  ai: "Chisa belum bisa membalas. Pesanmu sudah tersimpan.",
};

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    c?: string;
    error?: string;
    new?: string;
  }>;
}) {
  const supabase = await createClient();

  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;

  if (!userId) {
    return <NameSetup />;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("preferred_name")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    logSupabaseError({
      operation: "load_profile",
      table: "profiles",
      error: profileError,
    });

    return <StorageUnavailable />;
  }

  if (!profile) {
    return <StorageUnavailable />;
  }

  if (!profile.preferred_name?.trim()) {
    return <NameSetup />;
  }

  const { c, error, new: newChat } = await searchParams;

  const voice = Boolean(
    process.env.VOXCPM_SERVICE_URL &&
    process.env.VOXCPM_INTERNAL_SECRET,
  );

  const {
    data: list,
    error: listError,
  } = await supabase
    .from("conversations")
    .select("id,title")
    .order("updated_at", { ascending: false })
    .limit(100);

  if (listError) {
    logSupabaseError({
      operation: "list_conversations",
      table: "conversations",
      error: listError,
    });

    throw new Error("CONVERSATIONS_LOAD_FAILED");
  }

  let active: {
    id: string;
    title: string;
  } | null = null;

  if (c) {
    const {
      data,
      error: activeError,
    } = await supabase
      .from("conversations")
      .select("id,title")
      .eq("id", c)
      .maybeSingle();

    if (activeError) {
      logSupabaseError({
        operation: "get_conversation",
        table: "conversations",
        error: activeError,
      });

      throw new Error("CONVERSATION_LOAD_FAILED");
    }

    if (!data) {
      redirect("/?error=notfound");
    }

    active = data;
  }

  return (
    <div className="flex h-dvh">
      <Drawer>
        <Link
          href="/?new=1"
          className="rounded-xl bg-paper px-4 py-2 text-center font-medium text-ink"
        >
          Percakapan baru
        </Link>

        <nav
          aria-label="Percakapan"
          className="flex-1 overflow-y-auto"
        >
          {list.length === 0 && (
            <p className="px-3 text-sm text-mute">
              Belum ada percakapan.
            </p>
          )}

          {list.map((item) => (
            <Link
              key={item.id}
              href={`/?c=${item.id}`}
              aria-current={
                item.id === active?.id ? "page" : undefined
              }
              className="block truncate rounded-lg px-3 py-2 aria-[current=page]:bg-mute/20"
            >
              {item.title}
            </Link>
          ))}
        </nav>
      </Drawer>

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-mute/20 py-3 pl-14 pr-4 md:pl-4">
          <div className="min-w-0 flex-1">
            <h1 className="font-serif text-2xl">
              Chisa
            </h1>

            <p className="truncate text-sm text-mute">
              {active?.title ?? "Percakapan baru"}
            </p>
          </div>

          {!voice && (
            <span className="text-xs text-mute">
              Suara belum aktif
            </span>
          )}

          {active && (
            <details key={active.id} className="relative">
              <summary className="cursor-pointer text-sm">
                Kelola
              </summary>

              <div className="absolute right-0 z-10 mt-2 w-64 space-y-3 rounded-xl border border-mute/30 bg-ink p-3">
                <form
                  action={renameConversation.bind(null, active.id)}
                  className="flex gap-2"
                >
                  <input
                    name="title"
                    defaultValue={active.title}
                    key={active.title}
                    required
                    maxLength={80}
                    aria-label="Nama percakapan"
                    className="min-w-0 flex-1 rounded-lg border border-mute/40 bg-transparent px-2 py-1"
                  />

                  <button>Simpan</button>
                </form>

                <form action={deleteConversation.bind(null, active.id)}>
                  <DeleteButton />
                </form>
              </div>
            </details>
          )}
        </header>

        {error && errors[error] && (
          <p role="alert" className="px-4 py-2 text-thread">
            {errors[error]}
          </p>
        )}

        <ChatVisitProvider
          key={`${userId}:${active?.id ?? (newChat === "1" ? "new-chat" : "new")}`}
          userId={userId}
          conversationId={active?.id ?? null}
          forceNew={newChat === "1"}
        >
          <Greeter conversationId={active?.id ?? null} />

          <div className="flex min-h-0 flex-1 flex-col lg:flex-row-reverse">
            <ChisaPanel />

            <div className="flex min-h-0 min-w-0 flex-1 flex-col">
              <div className="flex-1 overflow-y-auto p-4">
                {active ? (
                  <Suspense
                    key={active.id}
                    fallback={
                      <p className="text-mute">
                        Memuat pesan…
                      </p>
                    }
                  >
                    <Messages id={active.id} voice={voice} />
                  </Suspense>
                ) : (
                  <p className="text-mute">
                    Tulis apa saja untuk mulai ngobrol dengan Chisa.
                  </p>
                )}
              </div>

              <Composer
                key={active?.id ?? "new"}
                conversationId={active?.id ?? null}
              />
            </div>
          </div>
        </ChatVisitProvider>
      </main>
    </div>
  );
}

async function Messages({
  id,
  voice,
}: {
  id: string;
  voice: boolean;
}) {
  const supabase = await createClient();

  const {
    data,
    error,
  } = await supabase
    .from("messages")
    .select("id,role,content,created_at")
    .eq("conversation_id", id)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    logSupabaseError({
      operation: "list_messages",
      table: "messages",
      error,
    });

    throw new Error("MESSAGES_LOAD_FAILED");
  }

  const messages = [...data]
    .filter(
      (message) =>
        message.content !== "__CHISA_PENDING_REPLY__",
    )
    .reverse();

  return (
    <div className="space-y-4">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`flex flex-col gap-1 ${
            m.role === "user"
              ? "items-end"
              : "items-start"
          }`}
        >
          <p
            className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 ${
              m.role === "user"
                ? "bg-thread/25"
                : "bg-mute/20"
            }`}
          >
            {m.content}
          </p>

          <Time iso={m.created_at} />

          {voice && m.role === "assistant" && (
            <SpeakButton messageId={m.id} />
          )}
        </div>
      ))}

      {messages.at(-1)?.role === "user" && (
        <RetryButton conversationId={id} />
      )}

      <ScrollToEnd marker={messages.at(-1)?.id ?? ""} />
    </div>
  );
}

function StorageUnavailable() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-4 px-6 text-center">
      <h1 className="font-serif text-3xl">
        Chisa belum siap
      </h1>

      <p className="text-mute">
        Penyimpanan Supabase belum tersedia. Database perlu memiliki
        tabel profiles, conversations, dan messages beserta policy
        RLS sebelum sesi chat bisa digunakan.
      </p>

      <p className="text-sm text-mute">
        Periksa bahwa empat migration di folder supabase/migrations
        sudah diterapkan ke project Supabase yang dipakai aplikasi.
      </p>

      <Link
        href="/"
        className="rounded-full border border-mute/40 px-5 py-2"
      >
        Coba lagi
      </Link>
    </main>
  );
}
