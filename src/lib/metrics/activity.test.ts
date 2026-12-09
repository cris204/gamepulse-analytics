import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import { computeDailyActivity, toWeeklyActivity } from "./activity";

function fact(startedAt: string, overrides: Partial<MatchFact> = {}): MatchFact {
  return {
    matchId: startedAt,
    startedAt,
    durationSec: 1800,
    queueId: 420,
    championId: 1,
    championName: "X",
    role: "TOP",
    win: true,
    isRemake: false,
    kills: 0,
    deaths: 0,
    assists: 0,
    laneMinions: 0,
    neutralMinions: 0,
    goldEarned: 0,
    damageToChampions: 0,
    teamKills: 0,
    ...overrides,
  };
}

describe("computeDailyActivity", () => {
  const start = "2026-11-02T00:00:00.000Z"; // Monday
  const end = "2026-11-05T00:00:00.000Z"; // exclusive

  it("builds a zero-filled UTC date spine with exclusive end", () => {
    const days = computeDailyActivity([], start, end);
    expect(days.map((d) => d.date)).toEqual(["2026-11-02", "2026-11-03", "2026-11-04"]);
    expect(days.every((d) => d.matches === 0)).toBe(true);
  });

  it("buckets by UTC date and skips remakes and out-of-range matches", () => {
    const days = computeDailyActivity(
      [
        fact("2026-11-02T23:59:00.000Z"),
        fact("2026-11-03T00:01:00.000Z", { win: false }),
        fact("2026-11-03T10:00:00.000Z", { isRemake: true }),
        fact("2026-11-05T00:00:00.000Z"),
      ],
      start,
      end,
    );
    expect(days[0]).toMatchObject({ matches: 1, wins: 1, losses: 0, playtimeSec: 1800 });
    expect(days[1]).toMatchObject({ matches: 1, wins: 0, losses: 1 });
    expect(days[2].matches).toBe(0);
  });

  it("rolls daily buckets into Monday-start weeks", () => {
    const daily = computeDailyActivity(
      [fact("2026-11-08T12:00:00.000Z"), fact("2026-11-09T12:00:00.000Z")],
      "2026-11-07T00:00:00.000Z",
      "2026-11-10T00:00:00.000Z",
    );
    const weeks = toWeeklyActivity(daily);
    expect(weeks).toEqual([
      { date: "2026-11-02", matches: 1, wins: 1, losses: 0, playtimeSec: 1800 },
      { date: "2026-11-09", matches: 1, wins: 1, losses: 0, playtimeSec: 1800 },
    ]);
  });
});
