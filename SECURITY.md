# Security

LIFEOS holds sensitive personal data: finances, health, career plans. This document says how that data is protected and which rules contributors must follow.

## Reporting

If you find a vulnerability, open a private security advisory on the GitHub repository rather than a public issue.

## Data handling today (local mode)

- All data is stored in the browser's `localStorage` under `lifeos:data:<workspace>:v1`. Nothing is sent to any server.
- The demo and personal workspaces use separate storage keys and never mix.
- Backups are plain JSON files that **you** download. Treat them like any other sensitive document. They aren't encrypted.
- Anyone with access to your unlocked browser profile can read local data. Use OS-level account security.

## Secrets

| Value | Where it may live | Notes |
|---|---|---|
| Supabase URL, anon key | `VITE_` env vars, GitHub Actions *variables* | Designed to be public; RLS is the protection |
| Supabase service-role key | **Never in this repo or any `VITE_` var** | Edge Functions only, via `supabase secrets set` |
| Claude / AI provider API key | **Edge Function secrets only** | The browser calls the function, which calls the provider |
| OAuth client secrets (Google etc.) | **Edge Function secrets only** | Token exchange happens server-side |
| OAuth refresh tokens | Server-only table without client grants | Never returned to the browser |

Vite inlines every `VITE_*` variable into the public JavaScript bundle. CI does not inject any secret into the build.

## Database protections

From `supabase/migrations/20261229000000_init.sql`:

- **RLS enabled and forced** on every table, with owner-only `select / insert / update / delete` policies (`user_id = auth.uid()`).
- `user_id` defaults to `auth.uid()`, and the insert policy rejects rows written for anyone else.
- **Composite foreign keys** `(id, user_id)`, so a row can't link to another user's goal, task or habit even if the id is known.
- `anon` has no table privileges.
- `integration_connections` is read-only for users; only server functions write it.
- Check constraints bound every numeric input (progress 0–100, minutes, weights and so on).

These guarantees were tested against a real Postgres engine (PGlite) with two users; see DEVELOPMENT.md, Phase 2.

## Product rules

- LIFEOS **never asks for bank passwords, card numbers, UPI PINs or net-banking credentials.** Finance data comes from manual entry or statement files.
- The assistant must label stored facts versus assumptions, must not invent metrics, and must not claim an action happened unless it was saved.
- Integrations show their real status. Nothing is shown as connected unless it is.

## Frontend hygiene

- React escapes all rendered text; there is no `dangerouslySetInnerHTML`.
- Imported backups are schema-validated (zod) before they replace any data, and need confirmation.
- Forms validate length and range on the client, and the database enforces the same bounds.
- No third-party scripts, trackers, analytics or web fonts are loaded.

## Contributor checklist

- [ ] No secrets in code, `.env*` files committed, or `VITE_` variables
- [ ] New tables: RLS enabled and forced, four owner policies, composite FKs for relations
- [ ] New integrations: status reported honestly through `src/lib/integrations.ts`
- [ ] No new network calls from the browser to third parties without documenting them here
