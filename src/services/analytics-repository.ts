import type { DataMode, MatchFact, Player } from "@/lib/contracts/schemas";
import type { DailyActivityBucket } from "@/lib/metrics/activity";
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

/**
 * Data-source boundary for the UI. Demo (fixtures) and private (Gold export / Postgres)
 * implementations must return identical contracts; metric logic lives in src/lib/metrics.
 */
export interface AnalyticsRepository {
  getMeta(): Promise<DatasetMeta>;
  getPlayer(): Promise<Player>;
  getOverview(options?: { recentLimit?: number }): Promise<Overview>;
}
