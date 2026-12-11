import type { MatchFact } from "@/lib/contracts/schemas";
import type { DatasetMeta } from "./analytics-repository";
import type { MatchesQuery } from "@/lib/contracts/matches-query";

/** Stable, documented error codes. Messages are generic and never echo request input. */
export type ApiErrorCode = "invalid_query" | "data_source_unavailable" | "internal_error";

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
