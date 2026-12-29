# Architecture

## Layers

```
UI (features/*, components/*)
   │  reads via useCollection / useList / useSnapshot, writes via useCreate / useUpdate / useRemove
   ▼
TanStack Query cache  (key: ["lifeos", workspace, collection])
   │
   ▼
DataAdapter interface (lib/data/adapter.ts)
   ├── LocalAdapter     → localStorage, one document per workspace  (today)
   └── SupabaseAdapter  → Postgres via supabase-js + RLS            (Phase 2)

Pure domain logic (lib/insights/*): no React, no storage, fully unit-tested
```

- **Features never touch storage directly.** Adding Supabase means implementing `DataAdapter` and returning it from `adapterFor()` in `lib/data/registry.ts`.
- **Insights are pure functions** over a `Snapshot` (`today`, `hour`, `profile`, and every collection). The dashboard, briefing, notifications, score and (later) the AI assistant all reason over the same snapshot, so they can't disagree.
- **Workspaces.** `demo` is seeded by `buildDemo()` relative to today; `personal` starts empty. They're separate storage namespaces, and the choice lives in UI preferences (`lib/prefs.ts`).

## Key modules

| Path | Responsibility |
|---|---|
| `lib/data/collections.ts` | The single list of persisted collections and their types |
| `lib/data/hooks.ts` | Query/mutation hooks; error toasts on failed writes |
| `lib/data/use-snapshot.ts` | Loads every collection as one snapshot; re-keys on day rollover |
| `lib/insights/goals.ts` | Progress roll-up (milestones → children → manual), cycle-safe tree, lineage, neglect detection |
| `lib/insights/habits.ts` | Scheduled-day streaks, consistency, most-missed weekday |
| `lib/insights/tasks.ts` | Priority ordering, dependencies, today's agenda, recurrence |
| `lib/insights/score.ts` | Weighted daily score; unmeasurable signals are excluded, not scored zero |
| `lib/insights/briefing.ts` | Deterministic, fact-only daily briefing |
| `lib/integrations.ts` | Integration registry with real status checks |
| `app/nav.ts` | Navigation and module status (`live` / `preview` / `planned`) |

## Database

Schema: `supabase/migrations/20261229000000_init.sql`

```
auth.users ─┬─ profiles (1:1)
            ├─ goals ──┬── goals (parent_id, self-reference)
            │          └── goal_milestones
            ├─ tasks ──┬── goals (goal_id)
            │          └── task_dependencies (task_id → depends_on_id)
            ├─ habits ─┬── goals (goal_id)
            │          └── habit_logs
            ├─ focus_sessions ── tasks (task_id)
            ├─ study_sessions, cfa_topics
            ├─ transactions, budgets
            ├─ workouts, body_metrics, meals, water_logs
            ├─ skills, job_applications, life_events
            └─ integration_connections
```

Every relationship is a composite `(id, user_id)` foreign key. `ON DELETE SET NULL (goal_id)` (Postgres 15+) clears the link without nulling ownership.

### Mapping notes for the Supabase adapter

| TypeScript | SQL |
|---|---|
| camelCase fields | snake_case columns |
| `Goal.milestones[]` | `goal_milestones` rows ordered by `position` |
| `Task.dependsOn[]` | `task_dependencies` rows |
| `Profile.workHours` | `work_hours jsonb` |

## Design system

- Tokens are defined once in `src/index.css` (`:root` for light, `.dark` for dark) and exposed to Tailwind through `@theme inline`. Components use roles (`bg-card`, `text-muted-foreground`), never raw hex.
- Each life area has a fixed identity colour (`lib/insights/areas.ts`). Colour follows the entity, never its rank.
- Charts follow one spec: hairline solid gridlines, recessive axes, bars ≤ 24px with 4px rounded ends, 2px lines, a dashed reference line carrying a name and number, text in ink tokens (never the series colour), a legend for two or more series, and a screen-reader table for every chart. The categorical palette passes the colour-blind and contrast validator on both card surfaces.
- Status colours (good, warning, serious, critical) are reserved and always paired with an icon or label.
- Motion: 150–220ms ease-out transitions; respects `prefers-reduced-motion`.
