import type { MatchFact, Role } from "@/lib/contracts/schemas";
import { MIN_CHAMPION_GAMES } from "./champions";
import { computeOverview, hasValidDuration, isEligible, type OverviewMetrics } from "./overview";

/** Groups with fewer eligible games are flagged as a low sample, as on the champions page. */
export const MIN_GROUP_GAMES = MIN_CHAMPION_GAMES;

/** Oldest first; match ID breaks ties so windows and streaks are stable. */
function chronological(facts: MatchFact[]): MatchFact[] {
  return [...facts].sort(
    (a, b) => a.startedAt.localeCompare(b.startedAt) || a.matchId.localeCompare(b.matchId),
  );
}

/** One eligible match and the metrics of the window that ends with it. */
export interface TrendPoint {
  /** 1-based position among the eligible matches in scope. */
  matchNumber: number;
  matchId: string;
  startedAt: string;
  /** Null until a full window of matches exists: partial windows are never reported. */
  window: {
    /** Percent 0–100. */
    winRate: number;
    /** Ratio of sums over the window; null when it has zero deaths ("Perfect"). */
    kda: number | null;
  } | null;
}

/** Rolling metrics over the last `size` eligible matches, in chronological order. */
export function computeTrend(facts: MatchFact[], size: number): TrendPoint[] {
  const eligible = chronological(facts.filter(isEligible));
  return eligible.map((fact, i) => {
    const point = { matchNumber: i + 1, matchId: fact.matchId, startedAt: fact.startedAt };
    if (i + 1 < size) return { ...point, window: null };
    const { winRate, kda } = computeOverview(eligible.slice(i + 1 - size, i + 1));
    return { ...point, window: { winRate: winRate ?? 0, kda } };
  });
}

export interface Streaks {
  /** Run that ends with the latest match; null when there is none or its result is unknown. */
  current: { result: "win" | "loss"; length: number } | null;
  longestWin: number;
  longestLoss: number;
}

/**
 * Runs of equal results in chronological order. Remakes are skipped; an unknown result ends the
 * run, because nobody can tell whether it continued.
 */
export function computeStreaks(facts: MatchFact[]): Streaks {
  let current = null as Streaks["current"];
  let longestWin = 0;
  let longestLoss = 0;
  for (const fact of chronological(facts)) {
    if (fact.isRemake) continue;
    if (fact.win === null) {
      current = null;
      continue;
    }
    const result = fact.win ? "win" : "loss";
    current = { result, length: current?.result === result ? current.length + 1 : 1 };
    if (result === "win") longestWin = Math.max(longestWin, current.length);
    else longestLoss = Math.max(longestLoss, current.length);
  }
  return { current, longestWin, longestLoss };
}

/** Metrics of one group of matches; same rules as the overview. */
export interface PerformanceGroup<K extends string> {
  key: K;
  metrics: OverviewMetrics;
  /** True when metrics.matches < MIN_GROUP_GAMES. */
  lowSample: boolean;
}

/** One group per key, in the given order, leaving out groups without eligible matches. */
function groupBy<K extends string>(
  facts: MatchFact[],
  keys: readonly K[],
  keyOf: (fact: MatchFact) => K,
): PerformanceGroup<K>[] {
  return keys
    .map((key) => {
      const metrics = computeOverview(facts.filter((fact) => keyOf(fact) === key));
      return { key, metrics, lowSample: metrics.matches < MIN_GROUP_GAMES };
    })
    .filter((group) => group.metrics.matches > 0);
}

const ROLE_ORDER: readonly Role[] = ["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY", "UNKNOWN"];

/** Per role. Matches without a lane role (e.g. ARAM) stay visible as UNKNOWN. */
export function computeRolePerformance(facts: MatchFact[]): PerformanceGroup<Role>[] {
  return groupBy(facts, ROLE_ORDER, (fact) => fact.role);
}

/** Match length: under 25 minutes, 25 to under 35, 35 or more. */
export type DurationBand = "short" | "medium" | "long" | "unknown";
const DURATION_ORDER: readonly DurationBand[] = ["short", "medium", "long", "unknown"];

export function durationBand(fact: MatchFact): DurationBand {
  if (!hasValidDuration(fact)) return "unknown";
  if (fact.durationSec < 25 * 60) return "short";
  return fact.durationSec < 35 * 60 ? "medium" : "long";
}

export function computeDurationPerformance(facts: MatchFact[]): PerformanceGroup<DurationBand>[] {
  return groupBy(facts, DURATION_ORDER, durationBand);
}
