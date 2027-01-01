import { NextResponse } from "next/server";
import { aiError, replyAsChisa } from "@/lib/reply";
import { createClient } from "@/lib/supabase/server";
import { logSupabaseError } from "@/lib/supabase/diagnostics";

export const maxDuration = 30;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type GreetingBody = { visitId?: unknown; conversationId?: unknown; forceNew?: unknown };

export async function POST(request: Request) {
  const db = await createClient();
  const { data: auth, error: authError } = await db.auth.getClaims();
  if (authError || !auth?.claims?.sub) return NextResponse.json({ error: "Sesi habis." }, { status: 401 });
  const userId = auth.claims.sub;

  const body = (await request.json().catch(() => null)) as GreetingBody | null;
  if (!body || typeof body.visitId !== "string" || !/^[\w-]{8,64}$/.test(body.visitId)) {
    return NextResponse.json({ error: "visit_id tidak valid." }, { status: 400 });
  }
  if (body.conversationId !== undefined && body.conversationId !== null &&
      (typeof body.conversationId !== "string" || !UUID.test(body.conversationId))) {
    return NextResponse.json({ error: "ID percakapan tidak valid." }, { status: 400 });
  }

  const eventKey = `${userId}:${body.visitId}`;

  // Fast path for refresh/retry. The unique event_key reservation below also
  // handles two requests arriving before either one has completed.
  const { data: done, error: lookupError } = await db
    .from("messages")
    .select("conversation_id,content")
    .eq("event_key", eventKey)
    .maybeSingle();
  if (lookupError) { logSupabaseError({ operation: "find_visit_greeting", table: "messages", error: lookupError }); return NextResponse.json({ error: "Sapaan gagal diperiksa." }, { status: 500 }); }
  if (done && done.content !== "__CHISA_PENDING_REPLY__") {
    return NextResponse.json({ id: done.conversation_id });
  }

  let id: string | undefined;
  let createdConversation = false;
  if (typeof body.conversationId === "string") {
    const { data: current, error } = await db
      .from("conversations")
      .select("id")
      .eq("id", body.conversationId)
      .maybeSingle();
    if (error) { logSupabaseError({ operation: "get_greeting_conversation", table: "conversations", error }); return NextResponse.json({ error: "Percakapan gagal dimuat." }, { status: 500 }); }
    if (!current) return NextResponse.json({ error: "Percakapan tidak ditemukan." }, { status: 404 });
    id = current.id;
  } else if (done) {
    id = done.conversation_id;
  } else if (body.forceNew !== true) {
    const { data: current, error } = await db
      .from("conversations")
      .select("id")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) { logSupabaseError({ operation: "get_greeting_conversation", table: "conversations", error }); return NextResponse.json({ error: "Percakapan gagal dimuat." }, { status: 500 }); }
    id = current?.id;
  }

  if (!id) {
    const { data: created, error } = await db
      .from("conversations")
      .insert({ user_id: userId, title: "Sapaan Chisa" })
      .select("id")
      .single();
    if (error) logSupabaseError({ operation: "create_greeting_conversation", table: "conversations", error });
    if (error || !created) return NextResponse.json({ error: "Gagal membuat percakapan." }, { status: 500 });
    id = created.id;
    createdConversation = true;
  }

  if (!id) return NextResponse.json({ error: "Gagal membuat percakapan." }, { status: 500 });
  const conversationId = id;

  try {
    const result = await replyAsChisa(db, userId, conversationId, eventKey, true);
    if (result.duplicate && result.conversationId !== conversationId && createdConversation) {
      const { error: cleanupError } = await db.from("conversations").delete().eq("id", conversationId);
      if (cleanupError) logSupabaseError({ operation: "cleanup_duplicate_greeting_conversation", table: "conversations", error: cleanupError });
    }
    return NextResponse.json({ id: result.conversationId, pending: result.pending ?? false });
  } catch (error) {
    if (createdConversation) {
      const { error: cleanupError } = await db.from("conversations").delete().eq("id", conversationId);
      if (cleanupError) logSupabaseError({ operation: "cleanup_failed_greeting_conversation", table: "conversations", error: cleanupError });
    }
    const result = aiError(error);
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
}
