import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site-url";

export async function GET(request: NextRequest) {
  const destination = siteUrl();
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    console.warn("[auth.oauth] callback_missing_code");
    return NextResponse.redirect(new URL("/login?error=oauth", destination));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      // Do not log the authorization code, tokens, or provider response payload.
      console.error("[auth.oauth] callback_exchange_failed", {
        code: error.code ?? "unknown",
        message: error.message,
      });
      return NextResponse.redirect(new URL("/login?error=oauth", destination));
    }

    return NextResponse.redirect(new URL("/", destination));
  } catch (error) {
    console.error("[auth.oauth] callback_unexpected_failure", {
      message: error instanceof Error ? error.message : "unknown_error",
    });
    return NextResponse.redirect(new URL("/login?error=oauth", destination));
  }
}
