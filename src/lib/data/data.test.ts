import { beforeEach, describe, expect, it } from "vitest";
import { LocalAdapter } from "./local-adapter";
import { parseBackup } from "./backup";
import { buildDemo } from "./demo-seed";

describe("LocalAdapter", () => {
  beforeEach(() => localStorage.clear());

  it("creates, updates, removes and persists across instances", async () => {
    const a = new LocalAdapter("test");
    const t = await a.create("lifeEvents", { title: "Trip", date: "2026-05-01", kind: "trip" });
    expect(t.id).toBeTruthy();
    await a.update("lifeEvents", t.id, { title: "Trip to Coorg" });
    const b = new LocalAdapter("test");
    expect((await b.list("lifeEvents"))[0]!.title).toBe("Trip to Coorg");
    await b.remove("lifeEvents", t.id);
    expect(await new LocalAdapter("test").list("lifeEvents")).toHaveLength(0);
  });

  it("keeps namespaces isolated", async () => {
    await new LocalAdapter("demo", buildDemo).list("tasks");
    expect(await new LocalAdapter("personal").list("tasks")).toHaveLength(0);
  });

  it("round-trips a backup and rejects foreign JSON", async () => {
    const a = new LocalAdapter("demo", buildDemo);
    const backup = await a.exportAll();
    const parsed = parseBackup(JSON.stringify(backup));
    const b = new LocalAdapter("restore");
    await b.importAll(parsed);
    expect((await b.list("goals")).length).toBe(backup.data.goals.length);
    expect(() => parseBackup('{"hello":1}')).toThrow(/Not a LIFEOS backup/);
    expect(() => parseBackup("not json")).toThrow(/not valid JSON/);
  });
});

describe("demo seed", () => {
  it("never fills in personal metrics the brief didn't provide", () => {
    const { profile, data } = buildDemo("2026-03-10");
    expect(profile.monthlyIncome).toBeNull();
    expect(profile.weightKg).toBeNull();
    expect(profile.heightCm).toBeNull();
    expect(profile.dietaryPreference).toBeNull();
    expect(profile.displayName).toBe("");
    expect(data.bodyMetrics.every((m) => m.weightKg === null)).toBe(true);
    expect(data.cfaTopics).toHaveLength(10);
  });
});
