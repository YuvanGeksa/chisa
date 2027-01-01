
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logSupabaseError } from "@/lib/supabase/diagnostics";

export const dynamic = "force-dynamic";

const NAME_PATTERN = /^[\p{L}\p{M}0-9][\p{L}\p{M}0-9 .'-]{0,39}$/u;
const fail = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    name?: unknown;
  } | null;

  const name =
    typeof body?.name === "string"
      ? body.name.trim().replace(/\s+/gu, " ")
      : "";

  if (!NAME_PATTERN.test(name)) {
    return fail("invalid_name", 400);
  }

  const supabase = await createClient();

  // Read first so retries and page refreshes reuse the same anonymous identity.
  // Never create an anonymous user when a session cookie is already present.
  const { data: current, error: sessionReadError } =
    await supabase.auth.getSession();

  if (sessionReadError) {
    console.warn("[auth.guest] existing_session_read_failed", {
      code: sessionReadError.code ?? "unknown",
    });

    return fail("session_unavailable", 503);
  }

  let userId: string;

  if (current.session) {
    const { data: verified, error: claimsError } =
      await supabase.auth.getClaims();

    const verifiedUserId = verified?.claims?.sub;

    if (claimsError || !verifiedUserId) {
      console.warn("[auth.guest] existing_session_verification_failed", {
        code: claimsError?.code ?? "unknown",
      });

      return fail("session_unavailable", 503);
    }

    userId = verifiedUserId;
  } else {
    const { data: guest, error: guestError } =
      await supabase.auth.signInAnonymously();

    if (guestError || !guest.user?.id) {
      const disabled =
        guestError?.code === "anonymous_provider_disabled" ||
        /anonymous.*disabled/i.test(guestError?.message ?? "");

      console.warn("[auth.guest] anonymous_sign_in_failed", {
        code: guestError?.code ?? "unknown",
        reason: disabled
          ? "anonymous_sign_ins_disabled"
          : "provider_request_failed",
      });

      return fail(
        disabled ? "guest_auth_not_enabled" : "session_unavailable",
        503,
      );
    }

    userId = guest.user.id;
  }

  const { data: saved, error: saveError } = await supabase
    .from("profiles")
    .update({ preferred_name: name })
    .eq("id", userId)
    .select("id")
    .maybeSingle();

  if (saveError) {
    logSupabaseError({
      operation: "save_preferred_name",
      table: "profiles",
      error: saveError,
    });

    const schemaMissing =
      saveError.code === "PGRST205" || saveError.code === "42P01";

    return fail(
      schemaMissing
        ? "profile_storage_unavailable"
        : "profile_save_failed",
      503,
    );
  }

  if (!saved) {
    console.error("[supabase.database]", {
      operation: "save_preferred_name",
      table: "profiles",
      code: "PROFILE_ROW_MISSING",
      message: "profile_row_missing_for_guest_session",
    });

    return fail("profile_storage_unavailable", 503);
  }

  return NextResponse.json({ ok: true });
}
