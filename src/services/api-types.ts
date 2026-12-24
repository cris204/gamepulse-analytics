import type { MatchFact } from "@/lib/contracts/schemas";
import type {
  ActivityResult,
  DatasetMeta,
  MatchDetail,
  PerformanceResult,
} from "./analytics-repository";
import type { ActivityQuery } from "@/lib/contracts/activity-query";
import type { ChampionsQuery } from "@/lib/contracts/champions-query";
import type { PerformanceQuery } from "@/lib/contracts/performance-query";
import type { MatchesQuery } from "@/lib/contracts/matches-query";
import type { ChampionStats } from "@/lib/metrics/champions";

/** Stable, documented error codes. Messages are generic and never echo request input. */
export type ApiErrorCode =
  "invalid_query" | "not_found" | "data_source_unavailable" | "internal_error";

export interface ApiIssue {
  /** Query parameter the issue refers to, or "(unknown)" for parameters outside the allowlist. */
  param: string;
  message: string;
}

/** Error envelope for every API failure. */
export interface ApiErrorBody {
  error: { code: ApiErrorCode; message: string; issues?: ApiIssue[] };
}

/** Success envelope of GET /api/matches. */
export interface MatchesResponseBody {
  data: MatchFact[];
  meta: {
    page: number;
    pageSize: number;
    /** Matches that pass the filters in the whole dataset, not just this page. */
    total: number;
    totalPages: number;
    /** The validated query with defaults applied, so clients see exactly what was served. */
    query: MatchesQuery;
    dataset: DatasetMeta;
  };
}

/** Success envelope of GET /api/champions. */
export interface ChampionsResponseBody {
  /** Most eligible games first, ties by name. */
  data: ChampionStats[];
  meta: {
    /** Matches that pass the filters, remakes included. */
    matchesInScope: number;
    /** Eligible games below which a champion is flagged `lowSample`. */
    minGames: number;
    query: ChampionsQuery;
    dataset: DatasetMeta;
  };
}

/** Success envelope of GET /api/matches/[matchId]. */
export interface MatchDetailResponseBody {
  data: Omit<MatchDetail, "meta">;
  meta: { dataset: DatasetMeta };
}

/** Success envelope of GET /api/activity. */
export interface ActivityResponseBody {
  data: Pick<ActivityResult, "summary" | "buckets">;
  meta: Pick<ActivityResult, "range" | "datasetRange" | "matchesWithoutDuration"> & {
    timezone: "UTC";
    query: ActivityQuery;
    dataset: DatasetMeta;
  };
}

/** Success envelope of GET /api/performance. */
export interface PerformanceResponseBody {
  data: Omit<PerformanceResult, "meta">;
  meta: {
    /** Eligible games below which a group is flagged `lowSample`. */
    minGames: number;
    query: PerformanceQuery;
    dataset: DatasetMeta;
  };
}
