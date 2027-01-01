# Chisa P3 — Anonymous Session Conversion Report

**Scope:** Uploaded ZIP working copy only. No GitHub commit/push, Supabase dashboard mutation, Vercel setting change, database migration, or deployment was performed.

## Product flow changed

- Removed the Google sign-in button and active OAuth code-exchange behavior.
- `/login` is now a compatibility redirect to `/`; old callback URLs are retired without displaying or exchanging their query string.
- First-time visitors see a preferred-name form. The chat UI and AI greeting are not rendered until `profiles.preferred_name` is present.
- Submitting the name reuses an existing Supabase session or creates one anonymous Supabase Auth user if the browser has no session.
- The resulting SSR session is persisted in Supabase cookies. Next.js `proxy.ts` refreshes existing sessions but never creates a new anonymous user on page load.
- The name is stored in `public.profiles.preferred_name` and supplied to the server-side Gemini context.
- Chat and greeting APIs enforce the name requirement server-side so a caller cannot bypass the onboarding UI and invoke Gemini first.
- Conversation boot logic continues to reuse the latest conversation unless the user explicitly requests a new conversation.

## Important constraints

Supabase anonymous users are stored in `auth.users` and are not automatically deleted. Refreshes reuse the existing cookie session; clearing browser data or switching devices creates a different anonymous identity. The Supabase project must have **Authentication → Sign In / Providers → Anonymous Sign-Ins** enabled. CAPTCHA/rate limiting should be considered to reduce abuse. No automatic cleanup job was added because deleting an Auth user may cascade to their profile and chat history.

The known production database issue remains separate: the four active migrations must still be applied to the confirmed Supabase project before profiles, conversations, and messages can be queried. This ZIP does not claim the production schema has been restored. If migrations are still absent, the app now displays a more explicit storage-not-ready state instead of the previous generic "Data gagal dimuat" screen.

## Files changed

- `src/proxy.ts` — refresh an existing Supabase session; no login redirects and no automatic guest creation on page requests.
- `src/components/name-setup.tsx` — name-first onboarding form.
- `src/app/api/profile/name/route.ts` — reuse/create one anonymous session and save the visitor's preferred name.
- `src/app/page.tsx` — gate chat UI on an authenticated guest session and saved preferred name; remove sign-out UI.
- `src/app/api/chat/route.ts` and `src/app/api/greeting/route.ts` — require a saved preferred name before accepting chat/greeting.
- `src/lib/reply.ts` — enforce the name requirement again before reserving an assistant message or calling Gemini; include the confirmed name in context.
- `src/lib/supabase/diagnostics.ts` — log safe error categories rather than raw PostgREST details/hints.
- `src/app/error.tsx` — replace the repeated generic data-load text with a more actionable message.
- `src/app/actions.ts` — missing sessions return to name onboarding rather than `/login`.
- `src/app/login/page.tsx` — compatibility redirect to `/`.
- `src/app/auth/callback/route.ts` — retire old OAuth callback URLs without exposing/exchanging the code.
- `src/lib/chisa-persona.ts` — align the persona with name-first onboarding.
- `.env.example`, `README.md`, `PRD.md`, `CODING_AGENT_PROMPT.md`, `references/RESEARCH_NOTES.md` — update auth documentation and remove OAuth-only app URL configuration.
- `SUPABASE_ANONYMOUS_SESSION_SETUP.md` — new dashboard and session setup guide.
- `REPAIR_REPORT.md` — this report.

Removed files: `src/app/login/login-button.tsx`, `src/app/auth/signout/route.ts`, `src/lib/site-url.ts`, and `SUPABASE_GOOGLE_OAUTH_SETUP.md`.

No existing migration was changed. All four active migration files were retained in their original order. `SUPABASE_SERVICE_ROLE_KEY` remains server-only in the `server-only` module `src/lib/reply.ts`.

## Validation

| Check | Result | Detail |
|---|---|---|
| TypeScript/TSX syntax transpilation | PASS | 25 source files transpiled; zero syntax diagnostics. This is not a full typecheck. |
| Static flow assertions | PASS | Confirmed no `signInWithOAuth` or Google provider call remains in runtime source; anonymous sign-in appears only in the name endpoint; name gating exists in page, chat API, greeting API, and reply service; sign-out endpoint/button removed; four migrations retained. |
| `npm run typecheck` | BLOCKED | `next: not found` because dependencies are not installed in this workspace. |
| `npm run lint` | BLOCKED | `eslint: not found` because dependencies are not installed in this workspace. |
| `npm run build` | BLOCKED | `next: not found` because dependencies are not installed in this workspace. |
| Required Node.js 24.x | NOT AVAILABLE | Workspace runtime is Node.js 22.16.0. |
| Live Supabase Anonymous Auth / RLS | NOT TESTED | Requires Anonymous Sign-Ins enabled, the four migrations applied, and live project access. |
| Gemini / refresh / conversation persistence browser tests | NOT TESTED | Requires configured production-like credentials and browser testing. |
| Production deployment | NOT PERFORMED | No deployment or external dashboard settings were changed. |

## Required external action

1. In the correct Supabase project, open **Authentication → Sign In / Providers** and enable **Anonymous Sign-Ins**.
2. Apply and verify the four existing migrations in `supabase/migrations/` against that same project. Do not disable RLS or use an unrestricted `anon` policy.
3. Redeploy a Preview first, then test name submission, session reuse after refresh, name-aware greeting, chat persistence, and RLS isolation.

The uploaded source archive does not contain the actual Chisa `.glb` model bytes; only `.gitkeep` placeholders exist under `assets/chisa/` and `public/models/chisa/`. This task did not invent or replace the model asset.
