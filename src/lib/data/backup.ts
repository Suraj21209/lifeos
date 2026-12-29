import { z } from "zod";
import { BACKUP_FORMAT, type Backup } from "./adapter";
import { COLLECTION_NAMES } from "./collections";

const recordSchema = z.object({ id: z.string(), createdAt: z.string(), updatedAt: z.string() }).passthrough();

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number().int().positive(),
  exportedAt: z.string(),
  profile: z.record(z.string(), z.unknown()).nullable(),
  data: z.object(Object.fromEntries(COLLECTION_NAMES.map((n) => [n, z.array(recordSchema).optional()]))),
});

/** Parse and structurally validate a backup file. Throws a readable error. */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  const result = backupSchema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`Not a LIFEOS backup${issue ? ` (${issue.path.join(".") || "root"}: ${issue.message})` : ""}.`);
  }
  return result.data as unknown as Backup;
}

export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
