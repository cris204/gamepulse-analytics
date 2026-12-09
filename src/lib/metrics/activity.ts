import type { MatchFact } from "@/lib/contracts/schemas";
import { hasValidDuration, isEligible } from "./overview";

export interface DailyActivityBucket {
  /** UTC calendar date, YYYY-MM-DD. */
  date: string;
  matches: number;
  wins: number;
  losses: number;
  playtimeSec: number;
}

const DAY_MS = 86_400_000;

/**
 * Eligible matches grouped by UTC start date over [rangeStart, rangeEnd).
 * Includes a date spine so days without games appear as explicit zeros.
 */
export function computeDailyActivity(
  facts: MatchFact[],
  rangeStart: string,
  rangeEnd: string,
): DailyActivityBucket[] {
  const startMs = Date.parse(rangeStart.slice(0, 10) + "T00:00:00.000Z");
  const endMs = Date.parse(rangeEnd);
  const buckets = new Map<string, DailyActivityBucket>();
  for (let t = startMs; t < endMs; t += DAY_MS) {
    const date = new Date(t).toISOString().slice(0, 10);
    buckets.set(date, { date, matches: 0, wins: 0, losses: 0, playtimeSec: 0 });
  }
  for (const fact of facts) {
    if (!isEligible(fact)) continue;
    const bucket = buckets.get(fact.startedAt.slice(0, 10));
    if (!bucket) continue; // outside the stated range
    bucket.matches += 1;
    if (fact.win) bucket.wins += 1;
    else bucket.losses += 1;
    if (hasValidDuration(fact)) bucket.playtimeSec += fact.durationSec;
  }
  return [...buckets.values()];
}

/** Collapse daily buckets into ISO weeks starting Monday (UTC). */
export function toWeeklyActivity(daily: DailyActivityBucket[]): DailyActivityBucket[] {
  const weeks = new Map<string, DailyActivityBucket>();
  for (const day of daily) {
    const d = new Date(day.date + "T00:00:00.000Z");
    const mondayOffset = (d.getUTCDay() + 6) % 7;
    const weekStart = new Date(d.getTime() - mondayOffset * DAY_MS).toISOString().slice(0, 10);
    const week = weeks.get(weekStart) ?? {
      date: weekStart,
      matches: 0,
      wins: 0,
      losses: 0,
      playtimeSec: 0,
    };
    week.matches += day.matches;
    week.wins += day.wins;
    week.losses += day.losses;
    week.playtimeSec += day.playtimeSec;
    weeks.set(weekStart, week);
  }
  return [...weeks.values()];
}
