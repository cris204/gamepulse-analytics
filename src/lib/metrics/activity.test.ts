import { describe, expect, it } from "vitest";
import type { MatchFact } from "@/lib/contracts/schemas";
import {
  computeActivityForDays,
  computeDailyActivity,
  coveredRange,
  datasetDays,
  summarizeActivity,
  toWeeklyActivity,
} from "./activity";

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

describe("activity day ranges", () => {
  const dataset = { from: "2026-11-02", to: "2026-11-10" };

  it("turns the exclusive dataset end into its last covered day", () => {
    expect(datasetDays("2026-11-02T00:00:00.000Z", "2026-11-11T00:00:00.000Z")).toEqual(dataset);
    expect(datasetDays("2026-11-02T00:00:00.000Z", "2026-11-10T08:00:00.000Z")).toEqual(dataset);
  });

  it.each([
    [{}, dataset],
    [{ from: "2026-11-05" }, { from: "2026-11-05", to: "2026-11-10" }],
    [{ to: "2026-11-05" }, { from: "2026-11-02", to: "2026-11-05" }],
    [{ from: "2020-01-01", to: "2030-01-01" }, dataset],
    [
      { from: "2026-11-10", to: "2026-11-20" },
      { from: "2026-11-10", to: "2026-11-10" },
    ],
    [{ from: "2026-11-11" }, null],
    [{ to: "2026-11-01" }, null],
  ])("covers %j with %j", (requested, expected) => {
    expect(coveredRange(requested, dataset)).toEqual(expected);
  });

  it("includes the last day of an inclusive range", () => {
    const days = computeActivityForDays([fact("2026-11-03T23:59:59.999Z")], {
      from: "2026-11-02",
      to: "2026-11-03",
    });
    expect(days.map((d) => [d.date, d.matches])).toEqual([
      ["2026-11-02", 0],
      ["2026-11-03", 1],
    ]);
  });
});

describe("summarizeActivity", () => {
  it("counts active days and picks the earliest busiest day on a tie", () => {
    const daily = computeActivityForDays(
      [fact("2026-11-03T10:00:00.000Z"), fact("2026-11-05T10:00:00.000Z", { durationSec: null })],
      { from: "2026-11-02", to: "2026-11-05" },
    );
    const summary = summarizeActivity(daily);
    expect(summary).toMatchObject({ matches: 2, playtimeSec: 1800, days: 4, activeDays: 2 });
    expect(summary.busiestDay?.date).toBe("2026-11-03");
  });

  it("has no busiest day without matches", () => {
    expect(summarizeActivity([])).toEqual({
      matches: 0,
      playtimeSec: 0,
      days: 0,
      activeDays: 0,
      busiestDay: null,
    });
  });
});
