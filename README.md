# LIFEOS

A personal life operating system. LIFEOS connects career, learning, money, health, habits, goals and daily work in one place, so the question *"what should I do today?"* has an answer grounded in what you're actually trying to become.

Built with React 19, TypeScript (strict), Vite, Tailwind CSS 4, shadcn-style Radix components, TanStack Query, Recharts and Lucide. Supabase (Postgres plus row-level security) is the planned cloud backend.

> **Status: Phase 1 complete, Phase 2 core features working locally.** See [DEVELOPMENT.md](DEVELOPMENT.md) for exactly what works, what's read-only, and what isn't built yet.

## What works today

| Area | State |
|---|---|
| Dashboard: greeting, live clock (profile timezone), priorities, due-today, calendar, habits, goals, learning, finance, health, productivity score, daily briefing | ✅ Live |
| Tasks: priorities, due dates, time blocks, recurrence, dependencies, goal links | ✅ Live |
| Habits: morning/evening routines, schedules, streaks, 14-day backfill grid, missed-day analysis | ✅ Live |
| Goals: lifetime → daily hierarchy, milestones, roll-up progress, linked tasks | ✅ Live |
| Focus: Pomodoro timer that logs focus and study sessions | ✅ Live |
| Onboarding & editable profile (unknowns stay unknown) | ✅ Live |
| Demo workspace (clearly labelled sample data) and personal workspace (kept separate) | ✅ Live |
| Search / command palette (Ctrl/⌘ K), global quick-add, notification centre, dark & light themes | ✅ Live |
| JSON backup export and import (validated) | ✅ Live |
| Career, Learning (CFA), Finance, Fitness, Nutrition, Lifestyle | 👁 Read-only views of stored data; editing is Phase 3 |
| Daily planner | 👁 Time-blocked view of today; the schedule generator is Phase 4 |
| AI assistant, Analytics | ⏳ Phase 4. The pages say so plainly. |
| Supabase sign-in and sync | ⏳ Schema and RLS are ready and tested; the adapter is Phase 2 |

## Quick start

Requirements: **Node 22.12+** (CI uses Node 24) and npm.

```bash
git clone <your-repo-url> lifeos
cd lifeos
npm install
npm run dev          # http://localhost:5173
```

On first launch, choose **Explore the demo** (sample data) or **Set up my LIFEOS** (a short onboarding). Both run entirely in your browser; no backend is needed.

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check, then production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Strict TypeScript check only |
| `npm test` | Unit and UI-flow tests (Vitest + Testing Library) |

## Environment variables

Copy `.env.example` to `.env.local`. Every variable is optional.

| Variable | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon (public) key. Safe in the browser because RLS restricts every row to its owner |
| `VITE_BASE` | Base path for sub-path hosting, e.g. `/lifeos/` (set automatically by the Pages workflow) |

**Never** put a service-role key, an AI provider key, or any other secret in a `VITE_` variable: Vite inlines those into the public bundle. Server secrets belong in Supabase Edge Function secrets (see [SECURITY.md](SECURITY.md)).

## Database setup (Supabase)

The schema lives in [`supabase/migrations/`](supabase/migrations/). It covers 20 tables, owner-only row-level security on every table, and composite foreign keys so that no row can reference another user's data.

1. Create a project at [supabase.com](https://supabase.com) (Postgres 15 or newer).
2. Apply the migration, either:
   - **CLI:** `npx supabase link --project-ref <ref>` then `npx supabase db push`, or
   - **Dashboard:** open SQL Editor, paste `supabase/migrations/20261229000000_init.sql`, and run it.
3. Under Authentication → Providers, enable Email (magic link) and/or Google.
4. Put the project URL and anon key into `.env.local`.

Settings → Integrations will then show Supabase as *Ready to enable*. Sign-in and sync are Phase 2 work; until then data stays in local storage (see DEVELOPMENT.md).

The full schema is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md#database).

## Deployment (GitHub Pages)

1. Push the repository to GitHub with `main` as the default branch.
2. In the repository, open Settings → Pages → Build and deployment and set Source to **GitHub Actions**.
3. Optional: under Settings → Secrets and variables → Actions → **Variables**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Push to `main`. [`deploy.yml`](.github/workflows/deploy.yml) tests, builds with the right base path, and publishes to `https://<user>.github.io/<repo>/`.

[`ci.yml`](.github/workflows/ci.yml) runs the type-check, tests and build on every pull request.

The app uses hash routing (`/#/tasks`), so deep links work on Pages without server rewrites. Backend services (Supabase, Edge Functions) are deployed separately and never from this static site.

## Project structure

```
src/
  app/            routes and navigation registry
  components/
    ui/           design-system primitives (button, card, dialog, menu, inputs…)
    layout/       app shell, sidebar, topbar, command palette, quick-add, notifications
    charts/       shared chart chrome (axes, tooltip, accessible table view)
  features/       one folder per module (dashboard, tasks, habits, goals, focus, …)
  lib/
    data/         storage adapter interface, local adapter, demo seed, query hooks, backup
    insights/     pure domain logic: streaks, goal roll-up, score, briefing, finance
  types/          domain model
supabase/migrations/   Postgres schema plus RLS
docs/                  architecture, integrations
```

## Documentation

- [DEVELOPMENT.md](DEVELOPMENT.md): completed work, remaining work, known limitations
- [SECURITY.md](SECURITY.md): data handling, secrets, RLS, threat model
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): layers, data flow, database, design system
- [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md): setup for each planned integration
