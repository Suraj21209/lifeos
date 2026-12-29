import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { toDayKey } from "@/lib/dates";
import type { Snapshot } from "@/lib/insights/snapshot";
import { useNow } from "@/hooks/use-now";
import { COLLECTION_NAMES, emptyDataset, type Dataset } from "./collections";
import { collectionKey, useProfile, useWorkspace } from "./hooks";
import { adapterFor } from "./registry";

/** All collections + profile as one snapshot for cross-module views (dashboard, briefing, notifications). */
export function useSnapshot(): { snapshot: Snapshot; isLoading: boolean; error: unknown } {
  const ws = useWorkspace();
  const adapter = adapterFor(ws);
  const now = useNow();
  const profile = useProfile();
  const results = useQueries({
    queries: COLLECTION_NAMES.map((name) => ({ queryKey: collectionKey(ws, name), queryFn: () => adapter.list(name) })),
  });
  const dataKey = results.map((r) => r.dataUpdatedAt).join(",");
  const today = toDayKey(now);
  const hour = now.getHours();

  const data = useMemo(() => {
    const d = emptyDataset();
    COLLECTION_NAMES.forEach((name, i) => {
      (d as Record<string, unknown>)[name] = results[i]?.data ?? [];
    });
    return d as Dataset;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey]);

  return {
    snapshot: useMemo(() => ({ today, hour, profile: profile.data ?? null, data }), [today, hour, profile.data, data]),
    isLoading: profile.isLoading || results.some((r) => r.isLoading),
    error: profile.error ?? results.find((r) => r.error)?.error ?? null,
  };
}
