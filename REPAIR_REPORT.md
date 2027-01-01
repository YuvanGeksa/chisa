# Chisa P3 — Google OAuth Repair Report

**Scope:** ZIP working copy only. No GitHub commit, push, repository mutation, Supabase dashboard mutation, or Vercel deployment was performed.

## 1. Root cause analysis

The reported response is:

```json
{
  "code": 400,
  "error_code": "validation_failed",
  "msg": "Unsupported provider: provider is not enabled"
}
```

This response occurs when the Supabase Auth project receiving the request does not offer the requested Google provider. The failure occurs before the browser is redirected to Google's account-selection page. The leading explanation is that Google is disabled on that Supabase project, or that the deployed website is configured with a different Supabase project URL/key than the project being checked in the dashboard.

The uploaded ZIP contains no real `.env` / `.env.local` file and no live Vercel environment values. Therefore, the actual Production project ref and remote provider state cannot be independently verified from this archive. The source cannot enable a hosted Supabase provider or create valid Google OAuth credentials.

**Finding:** no confirmed defect was found in the existing Google provider identifier or PKCE callback flow. The outstanding live blocker is external configuration.

`BLOCKED — Google provider must be enabled in Supabase Dashboard.`

If Google is already enabled in a Supabase project, verify that the Vercel Production `NEXT_PUBLIC_SUPABASE_URL` and public key point to that exact project.

## 2. Files inspected

- `package.json`
- `.env.example`
- `README.md`
- `src/app/login/login-button.tsx`
- `src/app/login/page.tsx`
- `src/app/auth/callback/route.ts`
- `src/lib/supabase/client.ts`
- `src/lib/supabase/server.ts`
- `src/lib/supabase/env.ts`
- `src/proxy.ts`
- Supabase migration files under `supabase/migrations/`
- Supabase service-role-key usage and imports under `src/`
- Original ZIP inventory, including `assets/` and `public/models/`

## 3. Authentication flow audit

1. The login button uses `createClient()` from `src/lib/supabase/client.ts`.
2. The browser client is created with `createBrowserClient` from `@supabase/ssr`.
3. The login button requests `provider: "google"` and uses the real browser origin to form `/auth/callback`.
4. Supabase Auth must have Google enabled on the project addressed by the configured URL. The reported `Unsupported provider` response means the request is rejected before the Google redirect.
5. With the SSR browser client, Supabase uses the PKCE flow and stores the code verifier in cookies.
6. Supabase's provider callback is separate: Google returns to Supabase's `/auth/v1/callback`; Supabase then sends the browser to the application callback.
7. `src/app/auth/callback/route.ts` creates the server-side SSR client and exchanges the returned authorization code with `exchangeCodeForSession(code)`.
8. On successful exchange, the route redirects to the app root. On failure or missing code, it redirects to `/login?error=oauth`.
9. `src/lib/supabase/server.ts` reads/writes the Supabase session through Next.js cookies. `src/proxy.ts` refreshes auth state with `getClaims()` and forwards refreshed cookies.

The callback, server cookie adapter, and Proxy follow the Supabase SSR/PKCE pattern and were not rewritten unnecessarily. The browser client, server client, and Proxy all call the same `supabaseEnv()` helper, so the application source does not define separate project URLs for browser and server use.

## 4. Files modified

### `src/lib/supabase/env.ts`

- Trims configured URL/key values.
- Prefers `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Falls back to `NEXT_PUBLIC_SUPABASE_ANON_KEY` when the publishable key is missing **or blank**. The previous nullish-coalescing logic did not fall back for a blank string.
- Retains a non-secret configuration error if neither public key is supplied.
- Does not read or return `SUPABASE_SERVICE_ROLE_KEY`.

### `src/app/login/login-button.tsx`

- Keeps Google as the sole provider and preserves the existing button styling/layout.
- Retains redirect construction from `window.location.origin`.
- Detects the `Unsupported provider` / `provider is not enabled` response and displays an actionable Supabase configuration message.
- Uses a generic message for other startup failures and logs only a safe error category, not the raw error object or credentials.

### `src/lib/reply.ts`

- Added the `server-only` boundary because this module reads `SUPABASE_SERVICE_ROLE_KEY` and is used by server Route Handlers. The key remains server-side only.

### Added documentation

- `SUPABASE_GOOGLE_OAUTH_SETUP.md`
- `REPAIR_REPORT.md` (this file)

`src/app/auth/callback/route.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/proxy.ts`, `.env.example`, migrations, and the login page markup were inspected and left unchanged because no confirmed change was needed there.

## 5. Environment configuration audit

| Variable | Source behavior / finding |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Shared by browser client, server client, Proxy, and server-side admin client URL lookup. Must identify the project where Google is enabled. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Preferred public key variable. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supported legacy fallback when the publishable key is absent or blank. |
| `SUPABASE_SERVICE_ROLE_KEY` | Used in `src/lib/reply.ts` for server-side database writes; protected by `server-only`; it is not used by browser Supabase clients. |

The ZIP has only empty/example environment declarations, so no real project URL or key values were available to compare. Environment values from Vercel Production must be checked manually against the Supabase project dashboard.

## 6. Validation results

**Runtime available in this sandbox:** Node.js `v22.16.0`, not the required Node.js 24.x.

| Check | Result | Detail |
|---|---|---|
| ZIP extraction / source inspection | PASS | Original project structure was extracted and audited. |
| Changed TypeScript/TSX syntax transpilation | PASS | Global TypeScript transpilation completed without syntax diagnostics for the three changed source files. This is syntax-level validation, not a full project typecheck. |
| Public-key fallback behavior | PASS | Exercised publishable-key precedence, blank-publishable fallback to legacy anon key, and missing-key error behavior. |
| `npm install` | BLOCKED | Attempt timed out while reaching the package registry; dependencies were not installed. No generated lockfile was added. |
| Node.js 24.x | BLOCKED | Node 24 was not preinstalled; `npx node@24 --version` timed out while attempting retrieval. |
| `npm run typecheck` | NOT RUN TO COMPLETION | Script stopped at `next: not found` because dependencies were not installed. |
| `npm run lint` | NOT RUN TO COMPLETION | Script stopped at `eslint: not found` because dependencies were not installed. |
| `npm run build` | NOT RUN TO COMPLETION | Script stopped at `next: not found` because dependencies were not installed. |
| Supabase local Auth configuration | NOT VERIFIED | No real Supabase project credentials or local Supabase configuration were supplied. |
| Live Google OAuth | NOT TESTED | Requires Google Client ID/Secret, enabled Google provider in the correct hosted Supabase project, and matching Vercel Production environment values. |

No TypeScript, ESLint, or production build success is claimed. Re-run all three commands under Node.js 24.x after dependencies can be installed.

## 7. External configuration still required

1. Enable Google under Supabase Authentication → Sign In / Providers on the project used by Production.
2. Create a Google OAuth Web application client and add the exact Supabase provider callback URL to its Authorized redirect URIs.
3. Store the Google Client ID and Secret in the Supabase Google provider settings and save.
4. Set Supabase Site URL and Additional Redirect URLs to the production website/application callback documented in `SUPABASE_GOOGLE_OAUTH_SETUP.md`.
5. Verify Vercel Production's Supabase URL and public key belong to that same Supabase project; keep the service-role key server-only.
6. Redeploy Vercel after changing Production environment variables.
7. Test the complete live login flow.

## 8. Supplied archive limitation: Chisa GLB

The uploaded ZIP does **not** contain the Chisa GLB model. `assets/chisa/` contains only `.gitkeep` and its README; `public/models/chisa/` contains only `.gitkeep`. The README names model paths, but the actual `.glb` bytes were absent from the input archive. The repair preserves the files that were supplied and does not invent or substitute a model. Add the original GLB from the trusted project asset source before publishing if the website needs that model.

## 9. Output hygiene

The repaired ZIP is built from the supplied archive's working copy. It excludes `node_modules/`, `.next/`, `.git/`, cache/build artifacts, and real `.env` files. `.env.example` is retained. No commits, pushes, or deployments were performed.
