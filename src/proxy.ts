import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isProductionDeployment, siteUrl } from "@/lib/site-url";
import { supabaseEnv } from "@/lib/supabase/env";

const ALTERNATE_PRODUCTION_HOSTS = new Set([
  "chisa-bot-yopanajah.vercel.app",
  "chisa-bot-git-main-yopanajah.vercel.app",
]);

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const production = isProductionDeployment();

  // A previous OAuth configuration delivered the one-time code to the root path.
  // Move it to the callback without ever rendering the code in the application.
  if (production && path === "/" && request.nextUrl.searchParams.has("code")) {
    const callback = new URL("/auth/callback", siteUrl());
    callback.search = request.nextUrl.search;
    return NextResponse.redirect(callback);
  }

  // The alternate Vercel alias is attached to the same production project. Move
  // requests to the canonical host before auth exchange so PKCE cookies are
  // created on chisa-bot.vercel.app, not on the alias host.
  if (production && ALTERNATE_PRODUCTION_HOSTS.has(request.nextUrl.hostname.toLowerCase())) {
    const canonical = new URL(siteUrl());
    canonical.pathname = path;
    canonical.search = request.nextUrl.search;
    return NextResponse.redirect(canonical);
  }

  // The callback route owns the PKCE exchange and cookie write.
  if (path === "/auth/callback") {
    return NextResponse.next({ request });
  }

  // Current Vercel Preview has no Supabase credentials (Production-scoped only).
  // Let the public login screen render without borrowing the production database.
  if (process.env.VERCEL_ENV === "preview" && path === "/login" && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const { url, key } = supabaseEnv();
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers?: Record<string, string>) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const target = !data?.claims && path === "/" ? "/login" : data?.claims && path === "/login" ? "/" : null;
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
  return redirect;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|glb)$).*)"] };
