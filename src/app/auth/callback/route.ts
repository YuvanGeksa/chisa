import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/site-url";

function safeOAuthMessage(code?: string): string {
  if (code === "flow_state_not_found") {
    return "PKCE verifier cookie was not available for the callback.";
  }
  return "Supabase rejected the OAuth code exchange.";
}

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
      console.error("[auth.oauth] callback_exchange_failed", {
        code: error.code ?? "unknown",
        message: safeOAuthMessage(error.code),
      });
      return NextResponse.redirect(new URL("/login?error=oauth", destination));
    }

    return NextResponse.redirect(new URL("/", destination));
  } catch {
    console.error("[auth.oauth] callback_unexpected_failure", {
      code: "unknown",
      message: "Unexpected OAuth callback failure.",
    });
    return NextResponse.redirect(new URL("/login?error=oauth", destination));
  }
}
