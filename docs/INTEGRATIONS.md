# Integrations

Every integration is registered in `src/lib/integrations.ts` and reports its **real** status in Settings → Integrations. Nothing is marked connected unless it is.

Shared rule: provider secrets and OAuth tokens live **only** in Supabase Edge Functions. The browser talks to your functions, never directly to a provider with a secret.

## Supabase

**Status:** schema ready and tested; sign-in and sync adapter pending (Phase 2).

1. Create a Supabase project (Postgres 15+).
2. Apply `supabase/migrations/20261229000000_init.sql` (`npx supabase db push`, or paste it into the SQL Editor).
3. Enable the Email (magic link) and/or Google auth providers.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local`, and as GitHub Actions *variables* for Pages builds.

## Claude API

**Status:** not connected (Phase 4).

Plan: a Supabase Edge Function `assistant` that:
1. verifies the user's JWT;
2. loads only the records the question needs, under that user's RLS context;
3. calls the Claude API with a system prompt requiring every claim to be labelled *data* or *assumption*;
4. returns proposals, which the UI shows for confirmation before writing anything.

```bash
supabase secrets set ANTHROPIC_API_KEY=...
supabase functions deploy assistant
```

## Browser notifications

**Status:** works today. Click **Allow** in Settings → Integrations, or start a focus session. Used for focus-block completion. Background push (with the tab closed) needs a service worker and push service (Phase 5).

## Google Calendar & Gmail

**Status:** not connected.

Needs: a Google Cloud project, an OAuth consent screen, and an OAuth client with the Pages URL plus your Supabase function URL as redirect URIs. Use read-only scopes (`calendar.readonly`, `gmail.readonly`). The token exchange and refresh happen in an Edge Function; tokens go in a server-only table.

## Health data

**Status:** not connected.

- **Apple Health:** there's no web API. The planned route is importing the `export.zip` from the Health app and parsing workouts, sleep and steps client-side.
- **Google Fit / Health Connect:** Health Connect is Android-only and needs a companion app. A file-based import comes first.

## Financial imports

**Status:** not built (Phase 3). CSV statement import with a column-mapping step. LIFEOS will never ask for bank credentials, and screen-scraping aggregators are out of scope.

## Weather

**Status:** not connected. A keyless provider (e.g. Open-Meteo) can be called from the browser; if a keyed provider is chosen, proxy it through an Edge Function.
