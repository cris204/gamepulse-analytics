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
