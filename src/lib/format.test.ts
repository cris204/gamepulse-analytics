import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import { formatDuration, formatKda, kdaLabel } from "./format";

function fact(overrides: Partial<MatchFact> = {}): MatchFact {
  return {
    matchId: "T_1",
    startedAt: "2026-11-01T10:00:00.000Z",
    durationSec: 1800,
    queueId: 420,
    championId: 103,
    championName: "Ahri",
    role: "MIDDLE",
    win: true,
    isRemake: false,
    kills: 3,
    deaths: 2,
    assists: 3,
    laneMinions: 150,
    neutralMinions: 10,
    goldEarned: 10000,
    damageToChampions: 15000,
    teamKills: 20,
    ...overrides,
  };
}

describe("kdaLabel", () => {
  it("formats a normal match with two decimals", () => {
    expect(kdaLabel(fact({ kills: 3, deaths: 2, assists: 3 }))).toBe("3.00");
  });

  it('shows "Perfect" for an eligible match without deaths', () => {
    expect(kdaLabel(fact({ kills: 5, deaths: 0, assists: 2 }))).toBe("Perfect");
  });

  it('shows "—" for a remake, even though it has zero deaths', () => {
    expect(kdaLabel(fact({ isRemake: true, kills: 0, deaths: 0, assists: 0 }))).toBe("—");
  });

  it('shows "—" when the result is unknown', () => {
    expect(kdaLabel(fact({ win: null }))).toBe("—");
  });

  it("uses the shared number formatter (thousands separator)", () => {
    expect(kdaLabel(fact({ kills: 1234, deaths: 1, assists: 0 }))).toBe("1,234.00");
  });
});

describe("formatKda", () => {
  it('returns "—" for an undefined ratio when there were deaths', () => {
    expect(formatKda(null, 3)).toBe("—");
  });
});

describe("formatDuration", () => {
  it.each([
    [1823, "30:23"],
    [65, "1:05"],
    [0, "—"],
    [null, "—"],
  ])("formats %s seconds as %s", (seconds, expected) => {
    expect(formatDuration(seconds)).toBe(expected);
  });
});
