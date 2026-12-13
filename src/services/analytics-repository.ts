import type { ChampionsQuery } from "@/lib/contracts/champions-query";
import type { MatchesQuery } from "@/lib/contracts/matches-query";
import type { DataMode, MatchFact, Player } from "@/lib/contracts/schemas";
import type { DailyActivityBucket } from "@/lib/metrics/activity";
import type { ChampionStats } from "@/lib/metrics/champions";
import type { OverviewMetrics } from "@/lib/metrics/overview";

/** Provenance/freshness metadata returned with every aggregate. */
export interface DatasetMeta {
  mode: DataMode;
  provenance: "synthetic" | "riot-api";
  schemaVersion: string;
  metricVersion: string;
  generatedAt: string;
  sourceMaxMatchAt: string | null;
  rangeStart: string;
  /** Exclusive. */
  rangeEnd: string;
  totalMatchRows: number;
}

export interface Overview {
  metrics: OverviewMetrics;
  recentMatches: MatchFact[];
  dailyActivity: DailyActivityBucket[];
  meta: DatasetMeta;
}

/** One page of match history. `total` counts all matching rows, not just this page. */
export interface MatchPage {
  items: MatchFact[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  meta: DatasetMeta;
}

/** A champion the owner has played, offered as a match history filter option. */
export interface ChampionOption {
  championId: number;
  championName: string;
  /** Matches with this champion in the whole dataset, remakes included. */
  matches: number;
}

/** Values the filters can offer, derived from the data rather than hard-coded. */
export interface MatchFilterOptions {
  /** Sorted by name. */
  champions: ChampionOption[];
}

/** Per-champion stats for the matches that pass the filters. */
export interface ChampionsResult {
  /** Most eligible games first, ties by name (see computeChampionStats). */
  champions: ChampionStats[];
  /** Matches that passed the filters, remakes included: the population behind the stats. */
  matchesInScope: number;
  meta: DatasetMeta;
}

/**
 * Data-source boundary for the UI. Demo (fixtures) and private (Gold export / Postgres)
 * implementations must return identical contracts; metric logic lives in src/lib/metrics.
 */
export interface AnalyticsRepository {
  getMeta(): Promise<DatasetMeta>;
  getPlayer(): Promise<Player>;
  getOverview(options?: { recentLimit?: number }): Promise<Overview>;
  /** Filtered, sorted (stable, see compareMatches) and paginated history. Includes remakes. */
  getMatches(query: MatchesQuery): Promise<MatchPage>;
  getFilterOptions(): Promise<MatchFilterOptions>;
  getChampions(query: ChampionsQuery): Promise<ChampionsResult>;
}
