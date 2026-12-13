import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { matchFactsSchema, type MatchFact } from "@/lib/contracts/schemas";
import {
  MIN_CHAMPION_GAMES,
  computeChampionStats,
  pickHighlights,
  type ChampionStats,
} from "./champions";
import { computeOverview } from "./overview";

const facts = matchFactsSchema.parse(
  JSON.parse(
    readFileSync(join(__dirname, "..", "..", "..", "data", "demo", "match-facts.json"), "utf8"),
  ),
);

const stats = computeChampionStats(facts);
const byName = (name: string) => {
  const found = stats.find((s) => s.championName === name);
  if (!found) throw new Error(`No stats for ${name}`);
  return found;
};

/** A valid fact built from a fixture row, with overrides; for edge cases the fixture lacks. */
const base = facts[0];
function fact(overrides: Partial<MatchFact>): MatchFact {
  return { ...base, ...overrides };
}

describe("computeChampionStats on the demo fixture", () => {
  it("returns one row per champion played", () => {
    expect(stats).toHaveLength(7);
    expect(new Set(stats.map((s) => s.championId)).size).toBe(7);
  });

  it("orders by eligible games (most first), breaking ties by name", () => {
    // Ezreal and Thresh tie at 6; Lee Sin and Lux tie at 4.
    expect(stats.map((s) => [s.championName, s.metrics.matches])).toEqual([
      ["Ahri", 13],
      ["Garen", 11],
      ["Ezreal", 6],
      ["Thresh", 6],
      ["Lee Sin", 4],
      ["Lux", 4],
      ["Jinx", 3],
    ]);
  });

  it("counts only eligible games; the remake is reported as excluded", () => {
    const ezreal = byName("Ezreal");
    expect(ezreal.metrics.matches).toBe(6);
    expect(ezreal.metrics.excludedMatches).toBe(1);
  });

  it("computes metrics with the overview rules (ratio of sums)", () => {
    const ahri = byName("Ahri");
    expect(ahri.championId).toBe(103);
    expect(ahri.metrics.wins).toBe(5);
    expect(ahri.metrics.winRate).toBeCloseTo((5 / 13) * 100, 10);
    // Same numbers as running the overview on Ahri's matches alone.
    expect(ahri.metrics).toEqual(computeOverview(facts.filter((f) => f.championId === 103)));
  });

  it("flags champions below the minimum sample, whatever their results", () => {
    expect(MIN_CHAMPION_GAMES).toBe(5);
    const leeSin = byName("Lee Sin");
    expect(leeSin.metrics.winRate).toBe(75); // looks great, but only 4 games
    expect(leeSin.lowSample).toBe(true);
    expect(byName("Thresh").lowSample).toBe(false);
    expect(stats.filter((s) => s.lowSample).map((s) => s.championName)).toEqual([
      "Lee Sin",
      "Lux",
      "Jinx",
    ]);
  });

  it("is consistent with the overview: per-champion totals add up to the whole", () => {
    const overview = computeOverview(facts);
    const sum = (pick: (s: (typeof stats)[number]) => number) =>
      stats.reduce((total, s) => total + pick(s), 0);
    expect(sum((s) => s.metrics.matches)).toBe(overview.matches); // 47
    expect(sum((s) => s.metrics.wins)).toBe(overview.wins);
    expect(sum((s) => s.metrics.excludedMatches)).toBe(overview.excludedMatches);
    expect(sum((s) => s.metrics.totalKills)).toBe(overview.totalKills);
  });
});

describe("computeChampionStats edge cases", () => {
  it("returns an empty list for no matches", () => {
    expect(computeChampionStats([])).toEqual([]);
  });

  it("treats exactly the minimum as enough games", () => {
    const five = Array.from({ length: MIN_CHAMPION_GAMES }, (_, i) =>
      fact({ matchId: `T_FIVE_${i}`, championId: 1, championName: "Five" }),
    );
    const four = Array.from({ length: MIN_CHAMPION_GAMES - 1 }, (_, i) =>
      fact({ matchId: `T_FOUR_${i}`, championId: 2, championName: "Four" }),
    );
    const result = computeChampionStats([...five, ...four]);
    expect(result.map((s) => [s.championName, s.lowSample])).toEqual([
      ["Five", false],
      ["Four", true],
    ]);
  });

  it("keeps a champion with only remakes, with zero games, null rates and last place", () => {
    const result = computeChampionStats([
      fact({
        matchId: "T_PLAYED",
        championId: 1,
        championName: "Played",
        isRemake: false,
        win: true,
      }),
      fact({
        matchId: "T_REMAKE",
        championId: 2,
        championName: "Remade",
        isRemake: true,
        win: false,
      }),
    ]);
    expect(result.map((s) => s.championName)).toEqual(["Played", "Remade"]);
    const remade = result[1];
    expect(remade.metrics.matches).toBe(0);
    expect(remade.metrics.excludedMatches).toBe(1);
    expect(remade.metrics.winRate).toBeNull();
    expect(remade.lowSample).toBe(true);
  });

  it("does not mutate its input", () => {
    const input = [...facts];
    computeChampionStats(input);
    expect(input).toEqual(facts);
  });
});

describe("pickHighlights", () => {
  /** A champion row with chosen games, win rate and KDA (other metrics copied from Ahri). */
  const template = byName("Ahri");
  function row(name: string, games: number, winRate: number | null, kda: number | null) {
    return {
      championId: name.length * 1000 + games,
      championName: name,
      metrics: { ...template.metrics, matches: games, winRate, kda },
      lowSample: games < MIN_CHAMPION_GAMES,
    } satisfies ChampionStats;
  }

  it("picks the best win rate and KDA on the demo fixture, ignoring small samples", () => {
    const { bestWinRate, bestKda } = pickHighlights(stats);
    // Lee Sin has 75% but only 4 games, so Garen (54.5% in 11) is the best win rate.
    expect(bestWinRate?.championName).toBe("Garen");
    expect(bestKda?.championName).toBe("Ezreal"); // 6.57 in 6 games
  });

  it("recomputes with the filters: Solo/Duo only gives different winners", () => {
    const soloDuo = computeChampionStats(facts.filter((f) => f.queueId === 420));
    const { bestWinRate, bestKda } = pickHighlights(soloDuo);
    expect(bestWinRate?.championName).toBe("Ahri"); // 4 of 6
    expect(bestKda?.championName).toBe("Garen"); // 3.44 in 5 games
  });

  it("returns no highlight when no champion has enough games", () => {
    expect(pickHighlights([])).toEqual({ bestWinRate: undefined, bestKda: undefined });
    expect(pickHighlights([row("Few", 4, 100, 9)])).toEqual({
      bestWinRate: undefined,
      bestKda: undefined,
    });
  });

  it("breaks ties by more games, then by name", () => {
    const tiedGames = pickHighlights([row("Short", 5, 60, 3), row("Long", 10, 60, 3)]);
    expect(tiedGames.bestWinRate?.championName).toBe("Long");
    expect(tiedGames.bestKda?.championName).toBe("Long");

    const tiedAll = pickHighlights([row("Zed", 6, 50, 2), row("Annie", 6, 50, 2)]);
    expect(tiedAll.bestWinRate?.championName).toBe("Annie");
    expect(tiedAll.bestKda?.championName).toBe("Annie");
  });

  it("treats a Perfect KDA (no deaths) as higher than any number", () => {
    const { bestKda } = pickHighlights([row("Numeric", 8, 50, 12.5), row("Perfect", 5, 40, null)]);
    expect(bestKda?.championName).toBe("Perfect");
  });

  it("breaks ties between two Perfect KDAs like any other tie, in any input order", () => {
    const a = row("Annie", 6, 50, null);
    const z = row("Zed", 6, 50, null);
    expect(pickHighlights([a, z]).bestKda?.championName).toBe("Annie");
    expect(pickHighlights([z, a]).bestKda?.championName).toBe("Annie");
  });

  it("does not depend on input order and does not mutate it", () => {
    const input = [...stats].reverse();
    const copy = [...input];
    expect(pickHighlights(input)).toEqual(pickHighlights(stats));
    expect(input).toEqual(copy);
  });
});
