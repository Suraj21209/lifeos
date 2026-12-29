import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePrefs } from "@/lib/prefs";
import type { Profile } from "@/types/domain";
import type { CollectionName, Collections, NewRecord, RecordPatch } from "./collections";
import { adapterFor } from "./registry";
import { toast } from "@/components/ui/toaster";

export function useWorkspace() {
  const { workspace } = usePrefs();
  return workspace ?? "demo";
}

export function useAdapter() {
  return adapterFor(useWorkspace());
}

export const collectionKey = (ws: string, name: CollectionName) => ["lifeos", ws, name] as const;
export const profileKey = (ws: string) => ["lifeos", ws, "profile"] as const;

export function useCollection<K extends CollectionName>(name: K) {
  const ws = useWorkspace();
  const adapter = adapterFor(ws);
  return useQuery({ queryKey: collectionKey(ws, name), queryFn: () => adapter.list(name) });
}

/** Convenience: the list (or empty while loading) for read-mostly views. */
export function useList<K extends CollectionName>(name: K): Collections[K][] {
  return useCollection(name).data ?? [];
}

function useInvalidate(name: CollectionName) {
  const qc = useQueryClient();
  const ws = useWorkspace();
  return () => qc.invalidateQueries({ queryKey: collectionKey(ws, name) });
}

const onError = (err: unknown) => toast({ title: "Couldn't save", body: err instanceof Error ? err.message : String(err), tone: "critical" });

export function useCreate<K extends CollectionName>(name: K) {
  const adapter = useAdapter();
  const invalidate = useInvalidate(name);
  return useMutation({ mutationFn: (input: NewRecord<K>) => adapter.create(name, input), onSuccess: invalidate, onError });
}

export function useUpdate<K extends CollectionName>(name: K) {
  const adapter = useAdapter();
  const invalidate = useInvalidate(name);
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: RecordPatch<K> }) => adapter.update(name, id, patch),
    onSuccess: invalidate,
    onError,
  });
}

export function useRemove(name: CollectionName) {
  const adapter = useAdapter();
  const invalidate = useInvalidate(name);
  return useMutation({ mutationFn: (id: string) => adapter.remove(name, id), onSuccess: invalidate, onError });
}

export function useProfile() {
  const ws = useWorkspace();
  const adapter = adapterFor(ws);
  return useQuery({ queryKey: profileKey(ws), queryFn: () => adapter.getProfile() });
}

export function useSaveProfile() {
  const qc = useQueryClient();
  const ws = useWorkspace();
  const adapter = adapterFor(ws);
  return useMutation({
    mutationFn: (p: Profile) => adapter.saveProfile(p),
    onSuccess: () => qc.invalidateQueries({ queryKey: profileKey(ws) }),
    onError,
  });
}
