import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { manifestSchema, matchFactsSchema } from "@/lib/contracts/schemas";
import { createDemoRepository } from "./demo-repository";

const demoDir = join(__dirname, "..", "..", "data", "demo");
const read = (name: string) => readFileSync(join(demoDir, name), "utf8");

describe("demo fixture contract", () => {
  const manifest = manifestSchema.parse(JSON.parse(read("manifest.json")));

  it("is labeled as synthetic demo data", () => {
    expect(manifest.mode).toBe("demo");
    expect(manifest.provenance).toBe("synthetic");
  });

  it.each(manifest.files.map((f) => [f.name, f] as const))(
    "%s matches manifest row count and checksum",
    (name, entry) => {
      const text = read(name);
      expect(createHash("sha256").update(text, "utf8").digest("hex")).toBe(entry.sha256);
      const parsed = JSON.parse(text);
      expect(Array.isArray(parsed) ? parsed.length : 1).toBe(entry.rows);
    },
  );

  it("covers the curated edge cases", () => {
    const facts = matchFactsSchema.parse(JSON.parse(read("match-facts.json")));
    expect(facts.some((f) => f.isRemake)).toBe(true);
    expect(facts.some((f) => f.deaths === 0 && !f.isRemake)).toBe(true);
    expect(facts.some((f) => f.durationSec === null)).toBe(true);
    expect(facts.some((f) => f.teamKills === null)).toBe(true);
    expect(new Set(facts.map((f) => f.queueId)).size).toBeGreaterThan(2);
    expect(facts.some((f) => f.role === "UNKNOWN")).toBe(true);
  });

  it("rejects an unknown schema version", () => {
    expect(() => manifestSchema.parse({ ...manifest, schemaVersion: "9.9.9" })).toThrow();
  });

  it("rejects duplicate match IDs", () => {
    const facts = JSON.parse(read("match-facts.json"));
    expect(() => matchFactsSchema.parse([facts[0], facts[0]])).toThrow();
  });
});

describe("demo repository overview", () => {
  it("matches independently recomputed fixture totals", async () => {
    const facts = matchFactsSchema.parse(JSON.parse(read("match-facts.json")));
    const eligible = facts.filter((f) => !f.isRemake && f.win !== null);
    const { metrics, recentMatches, dailyActivity, meta } =
      await createDemoRepository().getOverview({ recentLimit: 5 });

    expect(meta.totalMatchRows).toBe(facts.length);
    expect(metrics.matches).toBe(eligible.length);
    expect(metrics.wins).toBe(eligible.filter((f) => f.win).length);
    expect(metrics.excludedMatches).toBe(facts.length - eligible.length);
    expect(dailyActivity.reduce((s, d) => s + d.matches, 0)).toBe(eligible.length);
    expect(recentMatches).toHaveLength(5);
    expect(recentMatches[0].startedAt).toBe(meta.sourceMaxMatchAt);
  });
});

describe("demo repository matches", () => {
  const repo = createDemoRepository();

  it("paginates with a stable newest-first order and a dataset-wide total", async () => {
    const first = await repo.getMatches({ page: 1, pageSize: 20, sort: "date", dir: "desc" });
    const last = await repo.getMatches({ page: 3, pageSize: 20, sort: "date", dir: "desc" });
    expect(first.total).toBe(48);
    expect(first.totalPages).toBe(3);
    expect(first.items).toHaveLength(20);
    expect(last.items).toHaveLength(8);
    const all = [
      ...first.items,
      ...(await repo.getMatches({ page: 2, pageSize: 20, sort: "date", dir: "desc" })).items,
      ...last.items,
    ];
    expect(new Set(all.map((m) => m.matchId)).size).toBe(48);
    for (let i = 1; i < all.length; i += 1) {
      expect(all[i - 1].startedAt >= all[i].startedAt).toBe(true);
    }
  });

  it("returns an empty page beyond the last one", async () => {
    const page = await repo.getMatches({ page: 99, pageSize: 20, sort: "kda", dir: "asc" });
    expect(page.items).toEqual([]);
    expect(page.total).toBe(48);
  });
});
