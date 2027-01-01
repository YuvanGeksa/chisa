import "server-only";

const PRODUCTION_SITE_URL = "https://chisa-bot.vercel.app";
const PREVIEW_HOST_PATTERN = /^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.vercel\.app$/i;

/**
 * Returns a trusted application origin for server-created OAuth redirects.
 * Production is pinned to the canonical hostname; preview uses only Vercel's
 * deployment-provided hostname; local development stays on localhost.
 */
export function siteUrl(): string {
  if (process.env.VERCEL_ENV === "production") return PRODUCTION_SITE_URL;

  if (process.env.VERCEL_ENV === "preview") {
    const host = process.env.VERCEL_URL?.trim().toLowerCase();
    if (!host || !PREVIEW_HOST_PATTERN.test(host)) {
      throw new Error("PREVIEW_SITE_URL_UNAVAILABLE");
    }
    return `https://${host}`;
  }

  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  if (process.env.NODE_ENV === "production") return PRODUCTION_SITE_URL;
  return "http://localhost:3000";
}

export function authCallbackUrl(): string {
  return new URL("/auth/callback", siteUrl()).toString();
}

export function isProductionDeployment(): boolean {
  if (process.env.VERCEL_ENV) return process.env.VERCEL_ENV === "production";
  return process.env.NODE_ENV === "production";
}
