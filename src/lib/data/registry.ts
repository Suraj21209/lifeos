import type { Workspace } from "@/lib/prefs";
import type { DataAdapter } from "./adapter";
import { LocalAdapter } from "./local-adapter";
import { buildDemo } from "./demo-seed";

const adapters = new Map<Workspace, DataAdapter>();

/**
 * Resolve the adapter for a workspace. Both workspaces are browser-local today;
 * the personal workspace is where a Supabase adapter plugs in (Phase 2, see DEVELOPMENT.md).
 */
export function adapterFor(ws: Workspace): DataAdapter {
  let a = adapters.get(ws);
  if (!a) {
    a = ws === "demo" ? new LocalAdapter("demo", buildDemo) : new LocalAdapter("personal");
    adapters.set(ws, a);
  }
  return a;
}
