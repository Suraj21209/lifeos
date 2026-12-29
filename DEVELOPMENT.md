# Development log

Last updated: 2026-12-29

## How to verify a phase

Run these before marking any phase done:

```bash
npm run typecheck   # strict TS, zero errors
npm test            # unit + UI-flow tests
npm run build       # production bundle
npm run preview     # then check the UI at desktop and mobile widths, dark and light
```

## Phase 1: foundation ✅ complete

- [x] Vite + React 19 + strict TypeScript (`noUncheckedIndexedAccess`, `verbatimModuleSyntax`)
- [x] Tailwind 4 design system: semantic tokens for dark (default) and light themes, chart palette validated for colour-blind separation on both surfaces, status colours always paired with an icon or label
- [x] shadcn-style primitives on Radix: button, card, badge, inputs, select, dialog/sheet, dropdown menu, popover, tooltip, tabs, switch, checkbox, progress, toasts
- [x] App shell: collapsible sidebar, mobile drawer, sticky topbar, command palette (Ctrl/⌘ K), global quick-add, notification centre, theme switcher
- [x] Dashboard: greeting, live clock in the profile timezone, today's priorities, tasks due, interactive month calendar, habit check-in, goal progress, learning chart, finance summary with budgets, health summary with steps chart, productivity score, rule-based daily briefing
- [x] Demo workspace: generated relative to today, deterministic, labelled with a persistent banner, stored separately from personal data
- [x] Hash routing for GitHub Pages; route-level code splitting
- [x] Verified UI at 1440px and 375px, dark and light (headless Edge screenshots)

## Phase 2: core data ✅ mostly complete (local)

- [x] Storage adapter interface (`src/lib/data/adapter.ts`) with a localStorage implementation; all UI goes through TanStack Query hooks, so swapping the backend doesn't touch features
- [x] Postgres schema + RLS migration (`supabase/migrations/`), **tested** on Postgres via PGlite: owner isolation, cross-user foreign-key protection, impersonated inserts rejected, `ON DELETE SET NULL (col)` keeps ownership intact
- [x] Onboarding: 5 steps covering profile, work and rhythm, learning, optional money and health, focus areas and opt-in starter goals; zod validation
- [x] Editable profile in Settings (every field; blank means unknown)
- [x] Goals: 7 horizons, hierarchy with cycle-safe roll-up, milestones, status changes, linked tasks, detail sheet
- [x] Tasks: quick-add, full form, priority, area, due date, time block, estimate, recurrence (next occurrence created on completion), dependencies (blocked tasks can't be completed), goal links, reschedule, grouping and filters
- [x] Habits: create/edit/archive/delete, routines, weekday schedules, multi-count targets, streaks that count only scheduled days, 14-day backfill grid, 30-day consistency, most-missed weekday
- [x] Focus timer: persists across navigation and reloads, logs focus sessions and optionally study sessions, browser notification on completion
- [x] Backup export and import (schema-validated)
- [ ] **Supabase adapter + sign-in screen.** Map camelCase ↔ snake_case, `dependsOn` ↔ `task_dependencies`, and `milestones` ↔ `goal_milestones`; add a magic-link auth page and a one-time "upload local data" migration
- [ ] Offline queue / conflict handling for the Supabase adapter

## Phase 3: life modules ⏳ next

Read-only views already render stored data. Editing still to build:

- [ ] Career: skills editor, applications pipeline (kanban), certifications, portfolio, interview prep, salary history (user-entered), target companies, JD gap analysis
- [ ] Learning: topic progress and confidence editing, study calendar, notes/revision tracker, mock exams and quizzes, spaced-repetition queue, technical roadmap
- [ ] Finance: transaction entry, CSV statement import, budgets editor, savings targets, emergency fund, net worth, investments, subscriptions
- [ ] Fitness: workout logging, exercise library, planner, weight/sleep/recovery logging
- [ ] Nutrition: meal logging, food database, meal planner, user-defined targets, water, grocery list
- [ ] Lifestyle: trips and budgets, bucket list, wishlist, important dates, reminders

## Phase 4: intelligence ⏳

- [ ] Daily planning engine: deterministic schedule generator (work and sleep anchors from the profile, priority and estimate packing, capacity cap, buffers), accept/edit/move, reschedule incomplete, end-of-day review, weekly planning
- [ ] AI assistant through a Supabase Edge Function (server-side Claude key) that labels claims as data or assumption and proposes, never silently applies
- [ ] Analytics: trends, comparisons, habit heatmap, savings progression (score weights are already customisable)
- [ ] Weekly and monthly reviews

## Phase 5: hardening ⏳

- [ ] Integrations (see docs/INTEGRATIONS.md)
- [ ] E2E tests in a real browser (Playwright)
- [ ] Performance: virtualise long lists; lazy-load Recharts per card
- [ ] Security audit pass against SECURITY.md
- [ ] PWA / offline install

## Known limitations

- **Data is per-browser** until the Supabase adapter lands. Clearing site data deletes it, so export a backup regularly (Settings → Workspace & data).
- **Day boundaries use the browser's local timezone.** The clock and greeting use the profile timezone. These match unless you travel; a full timezone-aware day key is planned with sync.
- **Recurring tasks** create the next occurrence only when you complete one; skipped occurrences don't backfill.
- **Notifications** are derived in-app; there are no push notifications when the tab is closed.
- **Chart entry animations are off.** They didn't finish rendering in headless verification and re-animate on every data change.
- **The focus timer's completion** is detected while a LIFEOS tab is open; if every tab is closed, the block is logged the next time you open the Focus page.
- **Bundle:** the Recharts chunk is about 133 kB gzipped and loads with the dashboard.
- **CFA topic weights** are the published Level 1 ranges at build time; verify them against your exam window.
