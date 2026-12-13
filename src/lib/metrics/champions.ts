import type { MatchFact } from "@/lib/contracts/schemas";
import { computeOverview, type OverviewMetrics } from "./overview";

/** Champions with fewer eligible games are shown but flagged, and never highlighted as "best". */
export const MIN_CHAMPION_GAMES = 5;

export interface ChampionStats {
  championId: number;
  championName: string;
  /** Same rules as the overview; metrics.matches = eligible games on this champion. */
  metrics: OverviewMetrics;
  /** True when metrics.matches < MIN_CHAMPION_GAMES. */
  lowSample: boolean;
}

/** Per-champion metrics, most eligible games first, ties by name. */
export function computeChampionStats(facts: MatchFact[]): ChampionStats[] {
  const groupedFacts = facts.reduce((acc, fact) => {
    if (!acc.has(fact.championId)) {
      acc.set(fact.championId, []);
    }
    acc.get(fact.championId)?.push(fact);
    return acc;
  }, new Map<number, MatchFact[]>());

  const championStats = Array.from(groupedFacts.entries()).map(([championId, championFacts]) => {
    const championName = championFacts[0].championName;
    const metrics = computeOverview(championFacts);
    const lowSample = metrics.matches < MIN_CHAMPION_GAMES;

    return {
      championId,
      championName,
      metrics,
      lowSample,
    };
  });

  const sortedChampionStats = championStats.sort((a, b) => {
    if (b.metrics.matches !== a.metrics.matches) {
      return b.metrics.matches - a.metrics.matches; // Sort by matches descending
    }
    return a.championName.localeCompare(b.championName); // Sort by name ascending
  });

  return sortedChampionStats;
}

/** The champions shown as "best", chosen only among champions with enough games. */
export interface ChampionHighlights {
  bestWinRate?: ChampionStats;
  bestKda?: ChampionStats;
}

/** Compares without subtraction, so Infinity vs Infinity is a tie (0), not NaN. */
function compareNumbers(x: number, y: number): number {
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * The champion with the highest `value`; ties go to more games, then to the name.
 * Returns undefined for an empty list. The order of `candidates` never changes the result.
 */
function bestBy(
  candidates: ChampionStats[],
  value: (stats: ChampionStats) => number,
): ChampionStats | undefined {
  let best: ChampionStats | undefined;
  for (const current of candidates) {
    if (best === undefined) {
      best = current;
      continue;
    }
    const byValue = compareNumbers(value(current), value(best));
    const byGames = compareNumbers(current.metrics.matches, best.metrics.matches);
    const byName = best.championName.localeCompare(current.championName);
    if (byValue > 0 || (byValue === 0 && (byGames > 0 || (byGames === 0 && byName > 0)))) {
      best = current;
    }
  }
  return best;
}

/**
 * Best win rate and best KDA, chosen only among champions with enough games (not lowSample),
 * so a lucky 3-of-4 does not beat a solid record. A Perfect KDA (no deaths: kda is null with
 * games played) ranks above every number. Each highlight is undefined when nobody qualifies.
 */
export function pickHighlights(stats: ChampionStats[]): ChampionHighlights {
  const qualified = stats.filter((s) => !s.lowSample);
  return {
    // winRate is never null here (qualified champions have games); -Infinity keeps types simple.
    bestWinRate: bestBy(qualified, (s) => s.metrics.winRate ?? -Infinity),
    bestKda: bestBy(qualified, (s) => s.metrics.kda ?? Infinity),
  };
}
