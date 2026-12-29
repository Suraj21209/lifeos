import { supabaseConfigured } from "./supabase";

export type IntegrationState = "connected" | "available" | "needs-setup" | "planned";

export interface Integration {
  id: string;
  name: string;
  category: "Backend" | "AI" | "Calendar & mail" | "Health" | "Finance" | "Context" | "Notifications";
  purpose: string;
  state: () => IntegrationState;
  /** Exactly what's missing, in plain words. */
  detail: () => string;
  setup: string;
}

/**
 * Integration registry. Each entry reports its real state. Nothing is shown as
 * connected unless it actually is. New integrations register here and get a
 * settings row automatically.
 */
export const INTEGRATIONS: Integration[] = [
  {
    id: "supabase",
    name: "Supabase (cloud sync & auth)",
    category: "Backend",
    purpose: "Account sign-in and Postgres storage with row-level security, so data follows you across devices.",
    state: () => (supabaseConfigured ? "available" : "needs-setup"),
    detail: () =>
      supabaseConfigured
        ? "Credentials found. The schema is ready (supabase/migrations); the sync adapter and sign-in screen are Phase 2 work, so data is still stored locally."
        : "VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are not set. Running in local mode.",
    setup: "docs/INTEGRATIONS.md#supabase",
  },
  {
    id: "claude",
    name: "Claude API (AI assistant)",
    category: "AI",
    purpose: "Narrative briefings, schedule suggestions and weekly reviews grounded in your stored data.",
    state: () => "planned",
    detail: () => "Not connected. The API key must live in a Supabase Edge Function secret, never in the browser. Planned for Phase 4.",
    setup: "docs/INTEGRATIONS.md#claude-api",
  },
  {
    id: "notifications",
    name: "Browser notifications",
    category: "Notifications",
    purpose: "Alerts when a focus block ends.",
    state: () => {
      if (typeof Notification === "undefined") return "needs-setup";
      return Notification.permission === "granted" ? "connected" : "available";
    },
    detail: () => {
      if (typeof Notification === "undefined") return "This browser doesn't support notifications.";
      if (Notification.permission === "granted") return "Permission granted. Used by the Focus timer.";
      if (Notification.permission === "denied") return "Blocked in browser settings. Allow notifications for this site to enable.";
      return "Permission not requested yet.";
    },
    setup: "docs/INTEGRATIONS.md#notifications",
  },
  {
    id: "google-calendar",
    name: "Google Calendar",
    category: "Calendar & mail",
    purpose: "Read meetings so the planner schedules around real commitments.",
    state: () => "planned",
    detail: () => "Not connected. Needs a Google Cloud OAuth client and a server-side token exchange.",
    setup: "docs/INTEGRATIONS.md#google-calendar--gmail",
  },
  {
    id: "gmail",
    name: "Gmail",
    category: "Calendar & mail",
    purpose: "Surface interview and application emails in Career.",
    state: () => "planned",
    detail: () => "Not connected. Uses the same OAuth setup as Google Calendar, read-only scopes only.",
    setup: "docs/INTEGRATIONS.md#google-calendar--gmail",
  },
  {
    id: "health-connect",
    name: "Google Fit / Health Connect",
    category: "Health",
    purpose: "Import steps, sleep and workouts.",
    state: () => "planned",
    detail: () => "Not connected. Health Connect is Android-only and needs a companion app; web import via exported files is the first step.",
    setup: "docs/INTEGRATIONS.md#health-data",
  },
  {
    id: "apple-health",
    name: "Apple Health",
    category: "Health",
    purpose: "Import workouts, sleep and body metrics.",
    state: () => "planned",
    detail: () => "Not connected. There's no web API, so the planned route is importing the Health export file.",
    setup: "docs/INTEGRATIONS.md#health-data",
  },
  {
    id: "finance-import",
    name: "Bank statement import (CSV)",
    category: "Finance",
    purpose: "Import transactions from statement files. Bank passwords are never needed.",
    state: () => "planned",
    detail: () => "Not built yet. CSV import is planned for Phase 3 Finance.",
    setup: "docs/INTEGRATIONS.md#financial-imports",
  },
  {
    id: "weather",
    name: "Weather",
    category: "Context",
    purpose: "Adjust outdoor workout suggestions to your local weather.",
    state: () => "planned",
    detail: () => "Not connected.",
    setup: "docs/INTEGRATIONS.md#weather",
  },
];
