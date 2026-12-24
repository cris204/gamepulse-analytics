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

/** Inclusive UTC calendar days, YYYY-MM-DD. */
export interface DayRange {
  from: string;
  to: string;
}

/** Days the dataset covers, from its half-open [rangeStart, rangeEnd) interval. */
export function datasetDays(rangeStart: string, rangeEnd: string): DayRange {
  return {
    from: rangeStart.slice(0, 10),
    to: new Date(Date.parse(rangeEnd) - 1).toISOString().slice(0, 10),
  };
}

/**
 * Part of the requested range that the dataset covers, or null when they do not overlap.
 * Days outside the dataset are unavailable, so they must not be reported as days with zero games.
 */
export function coveredRange(
  requested: { from?: string; to?: string },
  dataset: DayRange,
): DayRange | null {
  const from = requested.from && requested.from > dataset.from ? requested.from : dataset.from;
  const to = requested.to && requested.to < dataset.to ? requested.to : dataset.to;
  return from <= to ? { from, to } : null;
}

/** `computeDailyActivity` over inclusive days. */
export function computeActivityForDays(facts: MatchFact[], range: DayRange): DailyActivityBucket[] {
  const end = new Date(Date.parse(`${range.to}T00:00:00.000Z`) + DAY_MS).toISOString();
  return computeDailyActivity(facts, range.from, end);
}

export interface ActivitySummary {
  /** Eligible matches. */
  matches: number;
  playtimeSec: number;
  /** Days in the range, with or without games. */
  days: number;
  /** Days with at least one eligible match. */
  activeDays: number;
  /** Most matches in one day (the earliest one on a tie); null without matches. */
  busiestDay: DailyActivityBucket | null;
}

export function summarizeActivity(daily: DailyActivityBucket[]): ActivitySummary {
  let busiestDay: DailyActivityBucket | null = null;
  let matches = 0;
  let playtimeSec = 0;
  let activeDays = 0;
  for (const day of daily) {
    matches += day.matches;
    playtimeSec += day.playtimeSec;
    if (day.matches > 0) activeDays += 1;
    if (day.matches > (busiestDay?.matches ?? 0)) busiestDay = day;
  }
  return { matches, playtimeSec, days: daily.length, activeDays, busiestDay };
}
