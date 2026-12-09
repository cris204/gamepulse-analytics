import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import {
  aggregateKillParticipation,
  computeOverview,
  killParticipation,
  matchKda,
  totalCs,
} from "./overview";

let seq = 0;
function fact(overrides: Partial<MatchFact> = {}): MatchFact {
  seq += 1;
  return {
    matchId: `T_${seq}`,
    startedAt: "2026-11-01T10:00:00.000Z",
    durationSec: 1200,
    queueId: 420,
    championId: 103,
    championName: "Ahri",
    role: "MIDDLE",
    win: true,
    isRemake: false,
    kills: 0,
    deaths: 1,
    assists: 0,
    laneMinions: 0,
    neutralMinions: 0,
    goldEarned: 0,
    damageToChampions: 0,
    teamKills: 10,
    ...overrides,
  };
}

describe("computeOverview", () => {
  it("returns zero matches and null rates for an empty input", () => {
    const m = computeOverview([]);
    expect(m.matches).toBe(0);
    expect(m.winRate).toBeNull();
    expect(m.kda).toBeNull();
    expect(m.csPerMin).toBeNull();
    expect(m.avgKills).toBeNull();
    expect(m.playtimeSec).toBe(0);
  });

  it("computes win rate: 3 wins of 5 games = 60%", () => {
    const facts = [true, true, true, false, false].map((win) => fact({ win }));
    const m = computeOverview(facts);
    expect(m.matches).toBe(5);
    expect(m.wins).toBe(3);
    expect(m.losses).toBe(2);
    expect(m.winRate).toBeCloseTo(60);
  });

  it("computes KDA as ratio of sums: (10 + 15) / 5 = 5.0", () => {
    const m = computeOverview([
      fact({ kills: 8, deaths: 1, assists: 2 }),
      fact({ kills: 2, deaths: 4, assists: 13 }),
    ]);
    expect(m.kda).toBeCloseTo(5);
  });

  it("returns null KDA when total deaths are zero", () => {
    const m = computeOverview([fact({ kills: 5, deaths: 0, assists: 3 })]);
    expect(m.kda).toBeNull();
    expect(m.totalDeaths).toBe(0);
  });

  it("computes CS/min: 600 CS over 100 valid minutes = 6.0", () => {
    const m = computeOverview([
      fact({ laneMinions: 250, neutralMinions: 50, durationSec: 3000 }),
      fact({ laneMinions: 300, neutralMinions: 0, durationSec: 3000 }),
    ]);
    expect(m.csPerMin).toBeCloseTo(6);
  });

  it("excludes invalid durations from rates but keeps the match in counts", () => {
    const m = computeOverview([
      fact({ laneMinions: 600, durationSec: 6000, goldEarned: 40000 }),
      fact({ laneMinions: 999, durationSec: null, goldEarned: 99999 }),
      fact({ laneMinions: 999, durationSec: 0 }),
    ]);
    expect(m.matches).toBe(3);
    expect(m.rateSampleMatches).toBe(1);
    expect(m.csPerMin).toBeCloseTo(6);
    expect(m.goldPerMin).toBeCloseTo(400);
    expect(m.playtimeSec).toBe(6000);
  });

  it("excludes remakes and unknown results from comparable metrics", () => {
    const m = computeOverview([
      fact({ win: true, kills: 10 }),
      fact({ win: false, isRemake: true, kills: 50 }),
      fact({ win: null, kills: 50 }),
    ]);
    expect(m.matches).toBe(1);
    expect(m.excludedMatches).toBe(2);
    expect(m.totalKills).toBe(10);
    expect(m.winRate).toBe(100);
  });

  it("aggregates across multiple queues without double counting", () => {
    const m = computeOverview([fact({ queueId: 420 }), fact({ queueId: 450, win: false })]);
    expect(m.matches).toBe(2);
    expect(m.winRate).toBe(50);
  });
});

describe("per-match helpers", () => {
  it("matchKda is null for zero deaths", () => {
    expect(matchKda(fact({ kills: 3, deaths: 0, assists: 2 }))).toBeNull();
    expect(matchKda(fact({ kills: 3, deaths: 2, assists: 3 }))).toBe(3);
  });

  it("killParticipation is null when team kills are unknown or zero", () => {
    expect(killParticipation(fact({ teamKills: null }))).toBeNull();
    expect(killParticipation(fact({ teamKills: 0 }))).toBeNull();
    expect(killParticipation(fact({ kills: 2, assists: 3, teamKills: 10 }))).toBe(50);
  });

  it("totalCs is null only when both components are missing", () => {
    expect(totalCs(fact({ laneMinions: null, neutralMinions: null }))).toBeNull();
    expect(totalCs(fact({ laneMinions: 100, neutralMinions: null }))).toBe(100);
  });
});

describe("aggregateKillParticipation", () => {
  it("returns null for an empty input", () => {
    expect(aggregateKillParticipation([])).toBeNull();
  });

  it("is a ratio of sums: (2+3 + 6+4) / (10 + 20) = 50%", () => {
    const kp = aggregateKillParticipation([
      fact({ kills: 2, assists: 3, teamKills: 10 }), // 50% in this match
      fact({ kills: 6, assists: 4, teamKills: 20 }), // 50% in this match
    ]);
    expect(kp).toBeCloseTo(50);
  });

  it("differs from the mean of per-match values", () => {
    // Per-match: 100% and 25% -> mean 62.5%. Weighted: (5 + 5) / (5 + 20) = 40%.
    const kp = aggregateKillParticipation([
      fact({ kills: 5, assists: 0, teamKills: 5 }),
      fact({ kills: 1, assists: 4, teamKills: 20 }),
    ]);
    expect(kp).toBeCloseTo(40);
  });

  it("skips matches with unknown or zero team kills in BOTH numerator and denominator", () => {
    const kp = aggregateKillParticipation([
      fact({ kills: 3, assists: 2, teamKills: 10 }),
      fact({ kills: 99, assists: 99, teamKills: null }),
      fact({ kills: 99, assists: 99, teamKills: 0 }),
    ]);
    expect(kp).toBeCloseTo(50);
  });

  it("ignores remakes and unknown results", () => {
    const kp = aggregateKillParticipation([
      fact({ kills: 1, assists: 1, teamKills: 4 }),
      fact({ kills: 9, assists: 9, teamKills: 10, isRemake: true }),
      fact({ kills: 9, assists: 9, teamKills: 10, win: null }),
    ]);
    expect(kp).toBeCloseTo(50);
  });

  it("returns null when no match has usable team kills", () => {
    expect(aggregateKillParticipation([fact({ teamKills: null })])).toBeNull();
  });
});
