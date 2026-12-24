import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import {
  computeDurationPerformance,
  computeRolePerformance,
  computeStreaks,
  computeTrend,
  durationBand,
} from "./performance";

/** Match number `n`, one per day, so a higher number is a later match. */
function fact(n: number, overrides: Partial<MatchFact> = {}): MatchFact {
  return {
    matchId: `T_${String(n).padStart(2, "0")}`,
    startedAt: `2026-11-${String(n).padStart(2, "0")}T10:00:00.000Z`,
    durationSec: 1800,
    queueId: 420,
    championId: 1,
    championName: "X",
    role: "TOP",
    win: true,
    isRemake: false,
    kills: 1,
    deaths: 1,
    assists: 1,
    laneMinions: 0,
    neutralMinions: 0,
    goldEarned: 0,
    damageToChampions: 0,
    teamKills: 10,
    ...overrides,
  };
}

/** "W" win, "L" loss, "R" remake (stored as a loss), "?" unknown result. */
const sequence = (results: string) =>
  [...results].map((r, i) =>
    fact(i + 1, { win: r === "?" ? null : r === "W", isRemake: r === "R" }),
  );

describe("computeTrend", () => {
  it("reports nothing until the window is full, then slides one match at a time", () => {
    const rates = computeTrend(sequence("WWLL"), 2).map((p) => p.window?.winRate ?? null);
    expect(rates).toEqual([null, 100, 50, 0]);
  });

  it("uses a ratio of sums for KDA, not an average of match KDAs", () => {
    const [, last] = computeTrend(
      [fact(1, { kills: 10, assists: 0, deaths: 1 }), fact(2, { kills: 0, assists: 2, deaths: 5 })],
      2,
    );
    expect(last.window?.kda).toBe(2); // 12 / 6, not (10 + 0.4) / 2
  });

  it("returns a null KDA for a window without deaths", () => {
    const [point] = computeTrend([fact(1, { deaths: 0 })], 1);
    expect(point.window).toEqual({ winRate: 100, kda: null });
  });

  it("sorts by time, then match ID, and leaves out remakes and unknown results", () => {
    const facts = sequence("WR?L");
    const tie = fact(4, { matchId: "T_03b", win: true });
    const trend = computeTrend([...facts, tie].reverse(), 1);
    expect(trend.map((p) => p.matchId)).toEqual(["T_01", "T_03b", "T_04"]);
    expect(trend.map((p) => p.matchNumber)).toEqual([1, 2, 3]);
  });
});

describe("computeStreaks", () => {
  it.each([
    ["", null, 0, 0],
    ["WWLWWWL", { result: "loss", length: 1 }, 3, 1],
    ["LLWW", { result: "win", length: 2 }, 2, 2],
    ["WRW", { result: "win", length: 2 }, 2, 0], // a remake neither counts nor breaks
    ["W?W", { result: "win", length: 1 }, 1, 0], // an unknown result ends the run
    ["WW?", null, 2, 0],
    ["R", null, 0, 0],
  ])("%j", (results, current, longestWin, longestLoss) => {
    expect(computeStreaks(sequence(results).reverse())).toEqual({
      current,
      longestWin,
      longestLoss,
    });
  });
});

describe("performance groups", () => {
  it("lists roles in lane order, keeps UNKNOWN last and drops empty groups", () => {
    const groups = computeRolePerformance([
      fact(1, { role: "UNKNOWN" }),
      fact(2, { role: "UTILITY" }),
      fact(3, { role: "TOP" }),
      fact(4, { role: "JUNGLE", isRemake: true }),
    ]);
    expect(groups.map((g) => g.key)).toEqual(["TOP", "UTILITY", "UNKNOWN"]);
  });

  it("flags groups below 5 games as a low sample", () => {
    expect(computeRolePerformance(sequence("WWWW"))[0].lowSample).toBe(true);
    expect(computeRolePerformance(sequence("WWWWW"))[0].lowSample).toBe(false);
  });

  it.each([
    [1499, "short"],
    [1500, "medium"],
    [2099, "medium"],
    [2100, "long"],
    [0, "unknown"],
    [null, "unknown"],
  ])("puts a duration of %j seconds in %s", (durationSec, band) => {
    expect(durationBand(fact(1, { durationSec }))).toBe(band);
  });

  it("assigns every eligible match to exactly one duration band", () => {
    const facts = [1000, 1600, 2500, null].map((durationSec, i) => fact(i + 1, { durationSec }));
    const groups = computeDurationPerformance(facts);
    expect(groups.map((g) => [g.key, g.metrics.matches])).toEqual([
      ["short", 1],
      ["medium", 1],
      ["long", 1],
      ["unknown", 1],
    ]);
  });
});
