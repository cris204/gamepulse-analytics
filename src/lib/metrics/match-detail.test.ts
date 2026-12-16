import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import { computeMatchDetailMetrics } from "./match-detail";
import { computeOverview } from "./overview";

function fact(overrides: Partial<MatchFact> = {}): MatchFact {
  return {
    matchId: "T_1",
    startedAt: "2026-11-01T10:00:00.000Z",
    durationSec: 1500, // 25 minutes
    queueId: 420,
    championId: 103,
    championName: "Ahri",
    role: "MIDDLE",
    win: true,
    isRemake: false,
    kills: 6,
    deaths: 3,
    assists: 9,
    laneMinions: 180,
    neutralMinions: 20,
    goldEarned: 10000,
    damageToChampions: 20000,
    teamKills: 30,
    ...overrides,
  };
}

describe("computeMatchDetailMetrics", () => {
  it("computes per-match KDA, CS and per-minute rates", () => {
    expect(computeMatchDetailMetrics(fact())).toEqual({
      eligible: true,
      kda: 5, // (6 + 9) / 3
      cs: 200,
      csPerMin: 8, // 200 / 25
      goldPerMin: 400,
      damagePerMin: 800,
      killParticipation: 50, // (6 + 9) / 30
    });
  });

  it("agrees with the window metrics computed over that single match", () => {
    const one = fact();
    const detail = computeMatchDetailMetrics(one);
    const window = computeOverview([one]);
    expect(detail.kda).toBe(window.kda);
    expect(detail.csPerMin).toBeCloseTo(window.csPerMin!, 9);
    expect(detail.goldPerMin).toBeCloseTo(window.goldPerMin!, 9);
    expect(detail.damagePerMin).toBeCloseTo(window.damagePerMin!, 9);
  });

  it("returns null KDA for zero deaths (shown as Perfect), never Infinity", () => {
    expect(computeMatchDetailMetrics(fact({ deaths: 0 })).kda).toBeNull();
  });

  it("returns null per-minute rates when the duration is unknown or zero", () => {
    for (const durationSec of [null, 0]) {
      const m = computeMatchDetailMetrics(fact({ durationSec }));
      expect(m.csPerMin).toBeNull();
      expect(m.goldPerMin).toBeNull();
      expect(m.damagePerMin).toBeNull();
      expect(m.cs).toBe(200); // the total itself is still known
    }
  });

  it("keeps unknown values as null instead of zero", () => {
    const m = computeMatchDetailMetrics(
      fact({ laneMinions: null, neutralMinions: null, goldEarned: null, teamKills: null }),
    );
    expect(m.cs).toBeNull();
    expect(m.csPerMin).toBeNull();
    expect(m.goldPerMin).toBeNull();
    expect(m.killParticipation).toBeNull();
  });

  it("returns null kill participation when the team had no kills", () => {
    expect(
      computeMatchDetailMetrics(fact({ kills: 0, assists: 0, teamKills: 0 })).killParticipation,
    ).toBeNull();
  });

  it("marks remakes and unknown results as not eligible", () => {
    expect(computeMatchDetailMetrics(fact({ isRemake: true, win: false })).eligible).toBe(false);
    expect(computeMatchDetailMetrics(fact({ win: null })).eligible).toBe(false);
  });
});
