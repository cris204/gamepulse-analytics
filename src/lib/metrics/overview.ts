import type { MatchFact } from "@/lib/contracts/schemas";

/**
 * Metric version 1.0.0 — see docs/metrics.md.
 * Aggregates are ratios of sums (never averages of per-match ratios).
 * `null` means undefined/unavailable (e.g. zero eligible matches, zero deaths).
 */
export interface OverviewMetrics {
  /** Distinct eligible matches (remakes and unknown results excluded). */
  matches: number;
  wins: number;
  losses: number;
  /** Matches excluded from comparable metrics (remakes, unknown result). */
  excludedMatches: number;
  /** Percent 0–100. */
  winRate: number | null;
  /** (kills + assists) / deaths over the window; null when deaths = 0. */
  kda: number | null;
  totalKills: number;
  totalDeaths: number;
  totalAssists: number;
  avgKills: number | null;
  avgDeaths: number | null;
  avgAssists: number | null;
  /** Matches with a positive duration, used as denominator for rates. */
  rateSampleMatches: number;
  csPerMin: number | null;
  goldPerMin: number | null;
  damagePerMin: number | null;
  /** Sum of valid match durations in seconds. */
  playtimeSec: number;
}

export function isEligible(fact: MatchFact): boolean {
  return !fact.isRemake && fact.win !== null;
}

export function kdaLabel(fact: MatchFact): string {
  if (isEligible(fact) === false) return "—";
  const kda = matchKda(fact);
  if (kda === null) return "Perfect";
  return kda.toFixed(2);
}

export function hasValidDuration(fact: MatchFact): fact is MatchFact & { durationSec: number } {
  return fact.durationSec !== null && fact.durationSec > 0;
}

export function totalCs(fact: MatchFact): number | null {
  if (fact.laneMinions === null && fact.neutralMinions === null) return null;
  return (fact.laneMinions ?? 0) + (fact.neutralMinions ?? 0);
}

function ratio(numerator: number, denominator: number): number | null {
  return denominator > 0 ? numerator / denominator : null;
}

/** Per-minute rate using only rows where both value and duration are valid. */
function perMinute(facts: MatchFact[], value: (f: MatchFact) => number | null): number | null {
  let sum = 0;
  let minutes = 0;
  for (const fact of facts) {
    const v = value(fact);
    if (v === null || !hasValidDuration(fact)) continue;
    sum += v;
    minutes += fact.durationSec / 60;
  }
  return ratio(sum, minutes);
}

export function computeOverview(allFacts: MatchFact[]): OverviewMetrics {
  const facts = allFacts.filter(isEligible);
  const wins = facts.filter((f) => f.win === true).length;
  const totalKills = facts.reduce((s, f) => s + f.kills, 0);
  const totalDeaths = facts.reduce((s, f) => s + f.deaths, 0);
  const totalAssists = facts.reduce((s, f) => s + f.assists, 0);
  const timed = facts.filter(hasValidDuration);

  return {
    matches: facts.length,
    wins,
    losses: facts.length - wins,
    excludedMatches: allFacts.length - facts.length,
    winRate: facts.length > 0 ? (wins / facts.length) * 100 : null,
    kda: ratio(totalKills + totalAssists, totalDeaths),
    totalKills,
    totalDeaths,
    totalAssists,
    avgKills: ratio(totalKills, facts.length),
    avgDeaths: ratio(totalDeaths, facts.length),
    avgAssists: ratio(totalAssists, facts.length),
    rateSampleMatches: timed.length,
    csPerMin: perMinute(facts, totalCs),
    goldPerMin: perMinute(facts, (f) => f.goldEarned),
    damagePerMin: perMinute(facts, (f) => f.damageToChampions),
    playtimeSec: timed.reduce((s, f) => s + f.durationSec, 0),
  };
}

/** Per-match KDA. Zero deaths returns null (displayed as "Perfect"). */
export function matchKda(fact: MatchFact): number | null {
  return ratio(fact.kills + fact.assists, fact.deaths);
}

/**
 * Weighted kill participation over a window, in percent:
 * sum(kills + assists) / sum(teamKills) * 100.
 * Uses only eligible matches whose teamKills is known and > 0 (same rows in numerator
 * and denominator). Returns null when no such match exists.
 * Different from the mean of per-match participation — see docs/metrics.md.
 */
export function aggregateKillParticipation(facts: MatchFact[]): number | null {
  let killsAndAssists = 0;
  let teamKills = 0;

  for (const fact of facts) {
    if (!isEligible(fact)) {
      continue;
    }

    if (fact.teamKills === null || fact.teamKills <= 0) {
      continue;
    }
    killsAndAssists += fact.kills + fact.assists;
    teamKills += fact.teamKills;
  }

  const fraction = ratio(killsAndAssists, teamKills);
  return fraction === null ? null : fraction * 100;
}

/** Per-match kill participation in percent; null when team kills unknown or zero. */
export function killParticipation(fact: MatchFact): number | null {
  if (fact.teamKills === null || fact.teamKills === 0) return null;
  return ((fact.kills + fact.assists) / fact.teamKills) * 100;
}
