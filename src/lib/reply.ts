import "server-only";
import { GoogleGenAI } from "@google/genai";
import { createClient as createAdmin } from "@supabase/supabase-js";
import { CHISA_SYSTEM_INSTRUCTION } from "./chisa-persona";
import { supabaseEnv } from "./supabase/env";
import { logSupabaseError } from "./supabase/diagnostics";
import type { createClient } from "./supabase/server";

type Db = Awaited<ReturnType<typeof createClient>>;
type ReplyResult = { conversationId: string; duplicate: boolean; pending?: boolean };

const PENDING_CONTENT = "__CHISA_PENDING_REPLY__";
const NAME_RULE = [
  "PENYIMPANAN NAMA:",
  "Hanya jika pengguna pada pesan terakhirnya jelas menyebut nama panggilan yang ia inginkan, tambahkan baris terakhir persis [[NAMA:namanya]].",
  "Selain itu jangan pernah menulis marker tersebut.",
  "Jangan mengatakan bahwa nama sudah tersimpan atau akan diingat; cukup tanggapi nama itu secara natural. Aplikasi akan menyimpan nama setelah balasan dibuat.",
].join(" ");

function preferredNameFromMarker(raw: string) {
  const match = raw.match(/\[\[NAMA:([^\]\r\n]{1,40})\]\]\s*$/u);
  if (!match) return null;
  const candidate = match[1].trim();
  return /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9 .'-]{0,39}$/u.test(candidate) ? candidate : null;
}

function withTimeout<T>(promise: Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("AI_TIMEOUT")), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

export async function replyAsChisa(
  db: Db,
  userId: string,
  conversationId: string,
  eventKey: string,
  greeting = false,
): Promise<ReplyResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!apiKey || !serviceKey) throw new Error("AI_CONFIGURATION");

  let url: string;
  try {
    ({ url } = supabaseEnv());
  } catch {
    throw new Error("AI_CONFIGURATION");
  }
  const admin = createAdmin(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Reserve the assistant turn before calling Gemini. The unique event_key prevents
  // concurrent requests/retries from creating duplicate greeting or chat replies.
  let reservation = await admin
    .from("messages")
    .insert({ conversation_id: conversationId, role: "assistant", content: PENDING_CONTENT, event_key: eventKey })
    .select("id")
    .single();

  if (reservation.error?.code === "23505") {
    const { data: existing, error } = await admin
      .from("messages")
      .select("conversation_id,content,created_at")
      .eq("event_key", eventKey)
      .maybeSingle();
    if (error) {
      logSupabaseError({ operation: "find_existing_assistant_event", table: "messages", error });
      throw error;
    }
    if (existing?.content === PENDING_CONTENT) {
      const age = Date.now() - new Date(existing.created_at).getTime();
      if (Number.isFinite(age) && age > 35_000) {
        // Recover a reservation left behind by a terminated server request.
        const { error: cleanupError } = await admin
          .from("messages")
          .delete()
          .eq("event_key", eventKey)
          .eq("content", PENDING_CONTENT);
        if (cleanupError) {
          logSupabaseError({ operation: "cleanup_stale_assistant_event", table: "messages", error: cleanupError });
          throw cleanupError;
        }
        reservation = await admin
          .from("messages")
          .insert({ conversation_id: existing.conversation_id, role: "assistant", content: PENDING_CONTENT, event_key: eventKey })
          .select("id")
          .single();
      } else {
        return { conversationId: existing.conversation_id, duplicate: true, pending: true };
      }
    } else if (existing) {
      return { conversationId: existing.conversation_id, duplicate: true, pending: false };
    }
  }

  if (reservation.error?.code === "23505") {
    const { data: concurrent, error } = await admin
      .from("messages")
      .select("conversation_id,content")
      .eq("event_key", eventKey)
      .maybeSingle();
    if (error) {
      logSupabaseError({ operation: "find_concurrent_assistant_event", table: "messages", error });
      throw error;
    }
    if (concurrent) {
      return {
        conversationId: concurrent.conversation_id,
        duplicate: true,
        pending: concurrent.content === PENDING_CONTENT,
      };
    }
  }

  if (reservation.error || !reservation.data) {
    if (reservation.error && reservation.error.code !== "23505") {
      logSupabaseError({ operation: "reserve_assistant_message", table: "messages", error: reservation.error });
    }
    throw reservation.error ?? new Error("AI_RESERVATION_FAILED");
  }
  const reservationId = reservation.data.id;

  try {
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("preferred_name")
      .eq("id", userId)
      .maybeSingle();
    if (profileError) {
      logSupabaseError({ operation: "get_profile_for_reply", table: "profiles", error: profileError });
      throw profileError;
    }

    const { data: rows, error: messagesError } = await db
      .from("messages")
      .select("role,content")
      .eq("conversation_id", conversationId)
      .neq("content", PENDING_CONTENT)
      .order("created_at", { ascending: false })
      .limit(14);
    if (messagesError) {
      logSupabaseError({ operation: "get_reply_history", table: "messages", error: messagesError });
      throw messagesError;
    }

    const transcript = [...(rows ?? [])]
      .reverse()
      .map((message) => `${message.role === "assistant" ? "Chisa" : "Pengguna"}: ${message.content}`)
      .join("\n");

    const ai = new GoogleGenAI({ apiKey });
    const interaction = await withTimeout(
      ai.interactions.create({
        model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
        system_instruction: CHISA_SYSTEM_INSTRUCTION + "\n\n" + NAME_RULE,
        input: [
          `Nama panggilan terkonfirmasi: ${profile?.preferred_name ?? "belum diketahui"}`,
          `Riwayat terbaru:\n${transcript || "(belum ada)"}`,
          greeting
            ? "EVENT: VISIT_GREETING. Pengguna baru membuka website. Buat satu sapaan singkat yang bervariasi."
            : "Balas pesan terakhir pengguna sebagai Chisa.",
        ].join("\n\n"),
        generation_config: { thinking_level: "minimal", max_output_tokens: 550 },
        store: false,
      }),
      25_000,
    );

    const raw = typeof interaction.output_text === "string" ? interaction.output_text : "";
    // Strip valid and malformed trailing markers so internal metadata never leaks into chat.
    let text = raw.replace(/\[\[NAMA:[^\]]*(?:\]\]|$)/gu, "").trim().slice(0, 4000);
    if (!text) throw new Error("AI_EMPTY_RESPONSE");

    const preferredName = greeting ? null : preferredNameFromMarker(raw);
    if (preferredName) {
      const { data: updatedProfile, error: updateError } = await db
        .from("profiles")
        .update({ preferred_name: preferredName })
        .eq("id", userId)
        .select("id")
        .maybeSingle();

      if (updateError) {
        logSupabaseError({ operation: "save_preferred_name", table: "profiles", error: updateError });
      }
      if (updateError || !updatedProfile) {
        text = `Senang kenalan, ${preferredName}. Ada kendala saat menyimpan nama panggilanmu, jadi nama itu belum tersimpan untuk kunjungan berikutnya.`;
      }
    }

    const { data: savedMessage, error: saveError } = await admin
      .from("messages")
      .update({ content: text })
      .eq("id", reservationId)
      .eq("content", PENDING_CONTENT)
      .select("id")
      .maybeSingle();
    if (saveError) logSupabaseError({ operation: "save_assistant_reply", table: "messages", error: saveError });
    if (saveError || !savedMessage) throw saveError ?? new Error("AI_MESSAGE_SAVE_FAILED");
    return { conversationId, duplicate: false };
  } catch (error) {
    const { error: cleanupError } = await admin.from("messages").delete().eq("id", reservationId).eq("content", PENDING_CONTENT);
    if (cleanupError) logSupabaseError({ operation: "cleanup_failed_assistant_reservation", table: "messages", error: cleanupError });
    throw error;
  }
}

export function aiError(error: unknown) {
  const value = error as { status?: unknown; statusCode?: unknown; code?: unknown } | null;
  const status = Number(value?.status ?? value?.statusCode);
  const code = String(value?.code ?? value?.status ?? "");
  if (status === 429 || /RESOURCE_EXHAUSTED|\b429\b/i.test(code)) {
    return { status: 429, error: "Kuota Gemini sedang habis. Coba lagi nanti." };
  }
  if (error instanceof Error && error.message === "AI_TIMEOUT") {
    return { status: 504, error: "Chisa terlalu lama membalas. Coba lagi." };
  }
  if (error instanceof Error && error.message === "AI_CONFIGURATION") {
    return { status: 503, error: "Konfigurasi Gemini atau Supabase server belum lengkap." };
  }
  if (error instanceof Error && error.message === "AI_EMPTY_RESPONSE") {
    return { status: 502, error: "Chisa belum memberikan balasan. Coba lagi." };
  }
  if (error instanceof Error && error.message === "AI_MESSAGE_SAVE_FAILED") {
    return { status: 502, error: "Balasan Chisa gagal disimpan. Pesanmu tetap tersimpan; coba ulangi." };
  }
  if (status === 401 || status === 403 || status === 404) {
    return { status: 503, error: "Akses ke Gemini belum tersedia. Periksa API key dan model yang dikonfigurasi." };
  }
  // Avoid returning provider errors or request details to the browser.
  console.error("Chisa request failed:", { status: Number.isFinite(status) ? status : undefined, code });
  return { status: 502, error: "Chisa belum bisa membalas. Coba lagi." };
}

export const pendingReplyContent = PENDING_CONTENT;
