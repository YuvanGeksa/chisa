import { NextResponse } from "next/server";
import { aiError, replyAsChisa } from "@/lib/reply";
import { createClient } from "@/lib/supabase/server";
import { logSupabaseError } from "@/lib/supabase/diagnostics";

export const maxDuration = 30;
const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type ChatBody = { conversationId?: unknown; content?: unknown; requestId?: unknown; retry?: unknown };

export async function POST(request: Request) {
  const db = await createClient();
  const { data: auth, error: authError } = await db.auth.getClaims();
  if (authError || !auth?.claims?.sub) return fail("Sesi habis. Masuk lagi.", 401);
  const userId = auth.claims.sub;

  const body = (await request.json().catch(() => null)) as ChatBody | null;
  if (!body || typeof body !== "object") return fail("Permintaan tidak valid.", 400);

  const rawId = body.conversationId;
  if (rawId !== undefined && rawId !== null && (typeof rawId !== "string" || !UUID.test(rawId))) {
    return fail("ID percakapan tidak valid.", 400);
  }
  let id = typeof rawId === "string" ? rawId : null;
  const retry = body.retry === true;

  let userMessageId: string;
  if (retry) {
    if (!id) return fail("Percakapan tidak ditemukan.", 400);
    const { data: conversation, error: conversationError } = await db
      .from("conversations")
      .select("id")
      .eq("id", id)
      .maybeSingle();
    if (conversationError) { logSupabaseError({ operation: "get_retry_conversation", table: "conversations", error: conversationError }); return fail("Percakapan gagal dimuat.", 500); }
    if (!conversation) return fail("Percakapan tidak ditemukan.", 404);

    const { data: latestUser, error } = await db
      .from("messages")
      .select("id")
      .eq("conversation_id", id)
      .eq("role", "user")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) { logSupabaseError({ operation: "get_latest_user_message", table: "messages", error }); return fail("Pesan gagal dimuat.", 500); }
    if (!latestUser) return fail("Tidak ada pesan yang perlu dibalas.", 409);
    userMessageId = latestUser.id;
  } else {
    const content = typeof body.content === "string" ? body.content.trim() : "";
    if (!content || content.length > 4000) return fail("Pesan harus 1–4000 karakter.", 400);
    if (typeof body.requestId !== "string" || !UUID.test(body.requestId)) {
      return fail("ID permintaan tidak valid. Coba kirim ulang.", 400);
    }

    const eventKey = `user:${userId}:${body.requestId}`;
    const { data: existingMessage, error: existingError } = await db
      .from("messages")
      .select("id,conversation_id,content")
      .eq("event_key", eventKey)
      .maybeSingle();
    if (existingError) { logSupabaseError({ operation: "find_idempotent_message", table: "messages", error: existingError }); return fail("Pesan gagal diperiksa.", 500); }

    if (existingMessage) {
      if (existingMessage.content !== content) return fail("ID permintaan sudah digunakan untuk pesan lain.", 409);
      if (id && existingMessage.conversation_id !== id) return fail("ID permintaan sudah digunakan.", 409);
      id = existingMessage.conversation_id;
      userMessageId = existingMessage.id;
    } else {
      let isNewConversation = false;
      if (id) {
        const { data: conversation, error } = await db
          .from("conversations")
          .select("id,title")
          .eq("id", id)
          .maybeSingle();
        if (error) { logSupabaseError({ operation: "get_conversation", table: "conversations", error }); return fail("Percakapan gagal dimuat.", 500); }
        if (!conversation) return fail("Percakapan tidak ditemukan.", 404);
        if (conversation.title === "Sapaan Chisa") {
          const { error: titleError } = await db.from("conversations").update({ title: content.slice(0, 80) }).eq("id", id);
          if (titleError) { logSupabaseError({ operation: "update_conversation_title", table: "conversations", error: titleError }); return fail("Judul percakapan gagal diperbarui.", 500); }
        }
      } else {
        const { data: conversation, error } = await db
          .from("conversations")
          .insert({ user_id: userId, title: content.slice(0, 80) })
          .select("id")
          .single();
        if (error) logSupabaseError({ operation: "create_conversation", table: "conversations", error });
        if (error || !conversation) return fail("Pesan gagal disimpan.", 500);
        id = conversation.id;
        isNewConversation = true;
      }

      const { data: inserted, error: insertError } = await db
        .from("messages")
        .insert({ conversation_id: id, role: "user", content, event_key: eventKey })
        .select("id")
        .single();

      if (insertError?.code === "23505") {
        const { data: duplicate, error: duplicateError } = await db
          .from("messages")
          .select("id,conversation_id,content")
          .eq("event_key", eventKey)
          .maybeSingle();
        if (duplicateError) logSupabaseError({ operation: "find_duplicate_message", table: "messages", error: duplicateError });
        if (!duplicate) {
          if (isNewConversation) {
            const { error: cleanupError } = await db.from("conversations").delete().eq("id", id);
            if (cleanupError) logSupabaseError({ operation: "cleanup_empty_conversation", table: "conversations", error: cleanupError });
          }
          return fail("Pesan gagal disimpan. Coba lagi.", 500);
        }
        if (duplicate.content !== content || (typeof rawId === "string" && duplicate.conversation_id !== rawId)) {
          if (isNewConversation) {
            const { error: cleanupError } = await db.from("conversations").delete().eq("id", id);
            if (cleanupError) logSupabaseError({ operation: "cleanup_empty_conversation", table: "conversations", error: cleanupError });
          }
          return fail("ID permintaan sudah digunakan untuk pesan lain.", 409);
        }
        if (isNewConversation && duplicate.conversation_id !== id) {
          const { error: cleanupError } = await db.from("conversations").delete().eq("id", id);
          if (cleanupError) logSupabaseError({ operation: "cleanup_duplicate_conversation", table: "conversations", error: cleanupError });
          id = duplicate.conversation_id;
        }
        userMessageId = duplicate.id;
      } else if (insertError || !inserted) {
        if (insertError) logSupabaseError({ operation: "insert_user_message", table: "messages", error: insertError });
        if (isNewConversation) {
          const { error: cleanupError } = await db.from("conversations").delete().eq("id", id);
          if (cleanupError) logSupabaseError({ operation: "cleanup_empty_conversation", table: "conversations", error: cleanupError });
        }
        return fail("Pesan gagal disimpan.", 500);
      } else {
        userMessageId = inserted.id;
      }
    }
  }

  if (!id) return fail("Percakapan tidak ditemukan.", 404);

  try {
    const result = await replyAsChisa(db, userId, id, `reply:${userMessageId}`);
    return NextResponse.json({ id, pending: result.pending ?? false });
  } catch (error) {
    const result = aiError(error);
    return NextResponse.json({ id, error: result.error }, { status: result.status });
  }
}
