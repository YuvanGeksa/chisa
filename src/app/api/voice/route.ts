import { createClient } from "@/lib/supabase/server";
import { logSupabaseError } from "@/lib/supabase/diagnostics";

export const maxDuration = 60;

export async function POST(request: Request) {
  const db = await createClient();
  const { data: auth } = await db.auth.getClaims();
  if (!auth?.claims) return new Response(null, { status: 401 });
  const base = process.env.VOXCPM_SERVICE_URL;
  const secret = process.env.VOXCPM_INTERNAL_SECRET;
  if (!base || !secret) return new Response(null, { status: 503 });

  const body = (await request.json().catch(() => null)) as { messageId?: unknown } | null;
  const { data, error } = await db.from("messages").select("content").eq("id", String(body?.messageId)).eq("role", "assistant").maybeSingle();
  if (error) {
    logSupabaseError({ operation: "get_voice_message", table: "messages", error });
    return new Response(null, { status: 500 });
  }
  if (!data) return new Response(null, { status: 404 });

  const upstream = await fetch(`${base.replace(/\/$/, "")}/v1/speech`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-internal-secret": secret },
    body: JSON.stringify({ text: String(data.content).slice(0, 1800) }),
    signal: AbortSignal.timeout(55_000),
  }).catch(() => null);
  if (!upstream?.ok) return new Response(null, { status: 502 });
  return new Response(upstream.body, { headers: { "content-type": "audio/wav", "cache-control": "no-store" } });
}
