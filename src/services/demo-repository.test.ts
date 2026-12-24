import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { MatchesQuery } from "@/lib/contracts/matches-query";
import { manifestSchema, matchFactsSchema } from "@/lib/contracts/schemas";
import { computeChampionStats } from "@/lib/metrics/champions";
import { createDemoRepository, matchesFilters } from "./demo-repository";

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

describe("demo repository sorting", () => {
  const repo = createDemoRepository();

  // pageSize 100 returns the whole dataset (48) in one page, so the global order can be checked.
  async function sortedIds(sort: "date" | "kda", dir: "asc" | "desc"): Promise<string[]> {
    const result = await repo.getMatches({ page: 1, pageSize: 100, sort, dir });
    return result.items.map((m) => m.matchId);
  }

  // Fixture facts used below (deterministic dataset):
  // - Perfect (0 deaths): DEMO_0032 (Nov 19), DEMO_0014 (Nov 2)
  // - Ineligible (remake): DEMO_0007
  // - Highest numeric KDA: DEMO_0006 (24.00)
  // - Lowest numeric KDA, tied at 0.625: DEMO_0045 (Dec 2), DEMO_0038 (Nov 25); next DEMO_0012
  // - Tied at 8.00: DEMO_0047 (Dec 4), DEMO_0031 (Nov 18), DEMO_0015 (Nov 2)
  const TIED_AT_8 = ["DEMO_0015", "DEMO_0031", "DEMO_0047"];

  describe("by KDA, descending", () => {
    it("puts Perfect first, most recent Perfect on top", async () => {
      const ids = await sortedIds("kda", "desc");
      expect(ids.slice(0, 2)).toEqual(["DEMO_0032", "DEMO_0014"]);
    });

    it("follows Perfect with the highest numeric KDA", async () => {
      const ids = await sortedIds("kda", "desc");
      expect(ids[2]).toBe("DEMO_0006");
    });

    it("always puts ineligible matches last", async () => {
      const ids = await sortedIds("kda", "desc");
      expect(ids.at(-1)).toBe("DEMO_0007");
    });

    it("breaks KDA ties by most recent first", async () => {
      const ids = await sortedIds("kda", "desc");
      expect(ids.filter((id) => TIED_AT_8.includes(id))).toEqual([
        "DEMO_0047",
        "DEMO_0031",
        "DEMO_0015",
      ]);
    });

    it("keeps every match exactly once", async () => {
      const ids = await sortedIds("kda", "desc");
      expect(ids).toHaveLength(48);
      expect(new Set(ids).size).toBe(48);
    });
  });

  describe("by KDA, ascending", () => {
    it("starts with the lowest numeric KDA, tie broken by most recent first", async () => {
      const ids = await sortedIds("kda", "asc");
      expect(ids.slice(0, 3)).toEqual(["DEMO_0045", "DEMO_0038", "DEMO_0012"]);
    });

    it("puts Perfect after every numeric KDA, but before ineligible matches", async () => {
      const ids = await sortedIds("kda", "asc");
      expect(ids.slice(-3)).toEqual(["DEMO_0032", "DEMO_0014", "DEMO_0007"]);
    });

    it("keeps the tie-break (most recent first) independent of direction", async () => {
      const ids = await sortedIds("kda", "asc");
      expect(ids.filter((id) => TIED_AT_8.includes(id))).toEqual([
        "DEMO_0047",
        "DEMO_0031",
        "DEMO_0015",
      ]);
    });

    it("keeps every match exactly once", async () => {
      const ids = await sortedIds("kda", "asc");
      expect(new Set(ids).size).toBe(48);
    });
  });

  describe("by date", () => {
    it("descending is newest first (default order)", async () => {
      const ids = await sortedIds("date", "desc");
      expect([ids[0], ids.at(-1)]).toEqual(["DEMO_0048", "DEMO_0001"]);
    });

    it("ascending is oldest first, remakes keep their chronological place", async () => {
      const ids = await sortedIds("date", "asc");
      expect([ids[0], ids.at(-1)]).toEqual(["DEMO_0001", "DEMO_0048"]);
      expect(ids.indexOf("DEMO_0007")).toBe(6);
    });
  });
});

describe("demo repository filters", () => {
  const repo = createDemoRepository();
  const all = (filters: Partial<MatchesQuery>) =>
    repo.getMatches({ page: 1, pageSize: 100, sort: "date", dir: "desc", ...filters });

  it("returns every match, remakes included, when no filter is set", async () => {
    expect((await all({})).total).toBe(48);
  });

  it("filters by queue and reports the filtered total", async () => {
    const result = await all({ queue: 420 });
    expect(result.total).toBe(25);
    expect(result.items.every((m) => m.queueId === 420)).toBe(true);
  });

  it("excludes the remake from result filters, so it is not counted as a loss", async () => {
    // DEMO_0007 is a remake with win === false in the fixture.
    const wins = await all({ result: "win" });
    const losses = await all({ result: "loss" });
    expect(wins.total).toBe(21);
    expect(losses.total).toBe(26);
    expect(losses.items.map((m) => m.matchId)).not.toContain("DEMO_0007");
  });

  it("filters by role; matches without a role only appear unfiltered", async () => {
    const mid = await all({ role: "MIDDLE" });
    expect(mid.total).toBe(16);
    expect(mid.items.every((m) => m.role === "MIDDLE")).toBe(true);
  });

  it("combines filters with AND", async () => {
    const result = await all({ queue: 420, result: "win", role: "MIDDLE" });
    expect(result.total).toBe(4);
  });

  it("returns an empty page, not an error, for a combination without matches", async () => {
    const result = await all({ queue: 450, role: "MIDDLE" }); // ARAM has no lane roles
    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
    expect(result.totalPages).toBe(1);
  });

  it("paginates the filtered set, not the whole dataset", async () => {
    const page3 = await repo.getMatches({
      page: 3,
      pageSize: 10,
      sort: "date",
      dir: "desc",
      queue: 420,
    });
    expect(page3.totalPages).toBe(3);
    expect(page3.items).toHaveLength(5);
  });

  it("keeps the requested order within the filtered set", async () => {
    const ids = (await all({ queue: 420, sort: "kda", dir: "desc" })).items.map((m) => m.matchId);
    const reference = (await all({ sort: "kda", dir: "desc" })).items
      .filter((m) => m.queueId === 420)
      .map((m) => m.matchId);
    expect(ids).toEqual(reference);
  });
});

describe("demo repository filter options", () => {
  it("lists each champion in the data once, sorted by name, with match counts", async () => {
    const { champions } = await createDemoRepository().getFilterOptions();
    expect(champions.map((c) => c.championName)).toEqual([
      "Ahri",
      "Ezreal",
      "Garen",
      "Jinx",
      "Lee Sin",
      "Lux",
      "Thresh",
    ]);
    expect(champions[0]).toEqual({ championId: 103, championName: "Ahri", matches: 13 });
    expect(new Set(champions.map((c) => c.championId)).size).toBe(champions.length);
    expect(champions.reduce((sum, c) => sum + c.matches, 0)).toBe(48);
  });
});

describe("demo Ahri matches", () => {
  it("returns only Ahri matches when filtered by championId", async () => {
    const { items } = await createDemoRepository().getMatches({
      page: 1,
      pageSize: 100,
      sort: "date",
      dir: "desc",
      championId: 103, // Ahri
    });
    expect(items.every((m) => m.championId === 103)).toBe(true);
    expect(items).toHaveLength(13);
  });
});

describe("demo repository champions", () => {
  const repo = createDemoRepository();
  const allFacts = matchFactsSchema.parse(JSON.parse(read("match-facts.json")));
  const names = (result: Awaited<ReturnType<typeof repo.getChampions>>) =>
    result.champions.map((c) => [c.championName, c.metrics.matches]);

  it("aggregates every match when no filter is set", async () => {
    const result = await repo.getChampions({});
    expect(result.matchesInScope).toBe(48);
    expect(result.champions).toHaveLength(7);
    expect(result.champions[0].championName).toBe("Ahri");
    expect(result.meta.mode).toBe("demo");
  });

  it("filters by queue before aggregating", async () => {
    const result = await repo.getChampions({ queue: 420 });
    // 25 Solo/Duo matches, one of them the remake: 24 eligible games across champions.
    expect(result.matchesInScope).toBe(25);
    expect(names(result)).toEqual([
      ["Ahri", 6],
      ["Garen", 5],
      ["Ezreal", 4],
      ["Thresh", 4],
      ["Lux", 3],
      ["Jinx", 1],
      ["Lee Sin", 1],
    ]);
    // The minimum sample applies to the filtered games: Garen has 11 overall but 5 here.
    expect(result.champions.find((c) => c.championName === "Garen")?.lowSample).toBe(false);
    expect(result.champions.find((c) => c.championName === "Ezreal")?.lowSample).toBe(true);
  });

  it("filters by role; ARAM games (no lane role) drop out", async () => {
    const result = await repo.getChampions({ role: "MIDDLE" });
    expect(names(result)).toEqual([
      ["Ahri", 12], // 13 overall: one was ARAM
      ["Lux", 4],
    ]);
  });

  it("returns no champions, not an error, when nothing matches", async () => {
    const result = await repo.getChampions({ queue: 450, role: "MIDDLE" });
    expect(result.champions).toEqual([]);
    expect(result.matchesInScope).toBe(0);
  });

  it("agrees with the match history: same matches, same numbers", async () => {
    const query = { queue: 420, role: "MIDDLE" } as const; // 9 matches, 2 champions
    const [champions, history] = await Promise.all([
      repo.getChampions(query),
      repo.getMatches({ page: 1, pageSize: 100, sort: "date", dir: "desc", ...query }),
    ]);
    expect(champions.matchesInScope).toBe(history.total);
    expect(champions.champions).toEqual(
      computeChampionStats(allFacts.filter((m) => m.queueId === 420 && m.role === "MIDDLE")),
    );

    // The history returns the same matches in another order (date desc). Counts must match
    // exactly; per-minute rates only up to floating point, because sums in a different order
    // can differ in the last digits (e.g. 6.40501545860529 vs 6.405015458605289).
    const fromHistory = computeChampionStats(history.items);
    expect(fromHistory.map((c) => c.championId)).toEqual(
      champions.champions.map((c) => c.championId),
    );
    champions.champions.forEach(({ metrics }, i) => {
      const other = fromHistory[i].metrics;
      expect([metrics.matches, metrics.wins, metrics.excludedMatches, metrics.totalKills]).toEqual([
        other.matches,
        other.wins,
        other.excludedMatches,
        other.totalKills,
      ]);
      expect(metrics.csPerMin).toBeCloseTo(other.csPerMin ?? NaN, 9);
      expect(metrics.goldPerMin).toBeCloseTo(other.goldPerMin ?? NaN, 9);
      expect(metrics.damagePerMin).toBeCloseTo(other.damagePerMin ?? NaN, 9);
    });
  });
});

describe("demo repository date range filter", () => {
  const repo = createDemoRepository();
  const all = (filters: Partial<MatchesQuery>) =>
    repo.getMatches({ page: 1, pageSize: 100, sort: "date", dir: "desc", ...filters });
  const ids = async (filters: Partial<MatchesQuery>) =>
    (await all(filters)).items.map((m) => m.matchId);

  it("includes both boundary days (inclusive UTC calendar days)", async () => {
    // DEMO_0044 starts 2026-12-01T16:49Z, DEMO_0048 starts 2026-12-05T10:49Z.
    expect(await ids({ from: "2026-12-01", to: "2026-12-05" })).toEqual([
      "DEMO_0048",
      "DEMO_0047",
      "DEMO_0046",
      "DEMO_0045",
      "DEMO_0044",
    ]);
  });

  it("supports open-ended ranges", async () => {
    expect((await all({ from: "2026-12-01" })).total).toBe(5);
    expect((await all({ to: "2026-11-30" })).total).toBe(43);
  });

  it("selects a single day when from equals to", async () => {
    expect(await ids({ from: "2026-12-03", to: "2026-12-03" })).toEqual(["DEMO_0046"]);
  });

  it("combines the range with other filters", async () => {
    const result = await all({ from: "2026-12-01", queue: 450 });
    expect(result.items.every((m) => m.queueId === 450 && m.startedAt >= "2026-12-01")).toBe(true);
    expect(result.total).toBeLessThanOrEqual(5);
  });

  describe("day boundaries", () => {
    const [base] = matchFactsSchema.parse(JSON.parse(read("match-facts.json")));
    const at = (startedAt: string) => ({ ...base, startedAt });

    it("keeps the first and last millisecond of the range", () => {
      expect(matchesFilters(at("2026-12-01T00:00:00.000Z"), { from: "2026-12-01" })).toBe(true);
      expect(matchesFilters(at("2026-12-05T23:59:59.999Z"), { to: "2026-12-05" })).toBe(true);
    });

    it("drops the millisecond before from and after the end of to", () => {
      expect(matchesFilters(at("2026-11-30T23:59:59.999Z"), { from: "2026-12-01" })).toBe(false);
      expect(matchesFilters(at("2026-12-06T00:00:00.000Z"), { to: "2026-12-05" })).toBe(false);
    });
  });
});

describe("demo repository match detail", () => {
  const repo = createDemoRepository();

  it("returns the match, its metrics and no scoreboard or timeline", async () => {
    const detail = await repo.getMatch("DEMO_0014");
    expect(detail?.match.matchId).toBe("DEMO_0014");
    expect(detail?.match.deaths).toBe(0);
    expect(detail?.metrics.kda).toBeNull(); // Perfect KDA
    expect(detail?.availability).toEqual({ scoreboard: false, timeline: false });
    expect(detail?.meta.mode).toBe("demo");
  });

  it("marks the remake as not eligible", async () => {
    expect((await repo.getMatch("DEMO_0007"))?.metrics.eligible).toBe(false);
  });

  it("keeps unknown values null for the curated edge cases", async () => {
    expect((await repo.getMatch("DEMO_0023"))?.metrics.killParticipation).toBeNull();
    expect((await repo.getMatch("DEMO_0038"))?.metrics.csPerMin).toBeNull();
  });

  it("returns null for an ID that is not in the dataset", async () => {
    expect(await repo.getMatch("DEMO_9999")).toBeNull();
  });
});

describe("demo repository activity", () => {
  const repo = createDemoRepository();

  it("agrees with the overview over the whole dataset", async () => {
    const { summary, buckets, matchesWithoutDuration } = await repo.getActivity({ by: "day" });
    const { metrics, dailyActivity } = await repo.getOverview();
    expect(buckets).toEqual(dailyActivity);
    expect(summary.matches).toBe(metrics.matches);
    expect(summary.playtimeSec).toBe(metrics.playtimeSec);
    expect(matchesWithoutDuration).toBe(1); // DEMO_0038
  });

  it("keeps the same totals and summary when grouped by week", async () => {
    const day = await repo.getActivity({ by: "day", queue: 420 });
    const week = await repo.getActivity({ by: "week", queue: 420 });
    expect(week.summary).toEqual(day.summary);
    expect(week.buckets.length).toBeLessThan(day.buckets.length);
    expect(week.buckets.reduce((sum, b) => sum + b.matches, 0)).toBe(day.summary.matches);
  });

  it("filters by queue and range like the match history, minus remakes", async () => {
    const filters = { queue: 420, from: "2026-11-20", to: "2026-12-05" };
    const activity = await repo.getActivity({ by: "day", ...filters });
    const history = await repo.getMatches({
      page: 1,
      pageSize: 100,
      sort: "date",
      dir: "desc",
      ...filters,
    });
    expect(activity.summary.matches).toBe(history.items.filter((m) => !m.isRemake).length);
    expect(activity.buckets).toHaveLength(16);
  });

  it("reports days outside the dataset as unavailable, not as zeros", async () => {
    const clipped = await repo.getActivity({ by: "day", from: "2026-12-04", to: "2026-12-31" });
    expect(clipped.range).toEqual({ from: "2026-12-04", to: "2026-12-05" });
    expect(clipped.buckets).toHaveLength(2);
    const outside = await repo.getActivity({ by: "day", from: "2027-01-01" });
    expect(outside.range).toBeNull();
    expect(outside.buckets).toEqual([]);
  });
});
