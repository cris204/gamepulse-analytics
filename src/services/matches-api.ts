import type { ApiErrorBody, ApiErrorCode, ApiIssue, MatchesResponseBody } from "./api-types";
import { matchesQuerySchema } from "@/lib/contracts/matches-query";
import type { AnalyticsRepository } from "./analytics-repository";
import { DataSourceUnavailableError } from "./errors";

/** Query parameters the endpoint accepts; derived from the schema so new filters are picked up. */
const ALLOWED_PARAMS = Object.keys(matchesQuerySchema.shape);

/**
 * First value of each query parameter, like `flattenParams` does for pages
 * (`?page=2&page=3` -> "2"). `Object.fromEntries` would keep the last one instead.
 */
export function firstValues(searchParams: URLSearchParams): Record<string, string> {
  const params: Record<string, string> = {};
  for (const [key, value] of searchParams) {
    if (!(key in params)) params[key] = value;
  }
  return params;
}

function errorResponse(status: number, code: ApiErrorCode, message: string, issues?: ApiIssue[]) {
  const body: ApiErrorBody = { error: { code, message, ...(issues ? { issues } : {}) } };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * GET /api/matches: validates the query, asks the repository for one page and wraps it in the
 * `{ data, meta }` envelope. Errors use `{ error: { code, message } }`:
 * 400 invalid or unknown params, 503 data source unavailable, 500 anything unexpected.
 * The repository is passed in so tests can simulate failures.
 */
export async function handleMatchesRequest(
  url: URL,
  getRepository: () => AnalyticsRepository,
): Promise<Response> {
  const params = firstValues(url.searchParams);

  // Unknown params are rejected rather than ignored, so a typo like `?champion=` is not silently
  // dropped. Their names are not echoed back: only the allowlist is.
  const unknown = Object.keys(params).filter((key) => !ALLOWED_PARAMS.includes(key));
  if (unknown.length > 0) {
    return errorResponse(400, "invalid_query", "The query contains unknown parameters.", [
      { param: "(unknown)", message: `Allowed parameters: ${ALLOWED_PARAMS.join(", ")}.` },
    ]);
  }

  const parsed = matchesQuerySchema.safeParse(params);
  if (!parsed.success) {
    return errorResponse(
      400,
      "invalid_query",
      "One or more query parameters are invalid.",
      // Zod messages describe the expected value, not the received input.
      parsed.error.issues.map((issue) => ({
        param: issue.path.join("."),
        message: issue.message,
      })),
    );
  }

  try {
    const page = await getRepository().getMatches(parsed.data);
    const body: MatchesResponseBody = {
      data: page.items,
      meta: {
        page: page.page,
        pageSize: page.pageSize,
        total: page.total,
        totalPages: page.totalPages,
        query: parsed.data,
        dataset: page.meta,
      },
    };
    // Synthetic demo data is public and changes only on regeneration, so shared caches may keep
    // it briefly. Anything else (private data) must never be stored by a shared cache.
    const cacheControl = page.meta.mode === "demo" ? "public, max-age=300" : "private, no-store";
    return Response.json(body, { headers: { "Cache-Control": cacheControl } });
  } catch (error) {
    if (error instanceof DataSourceUnavailableError) {
      return errorResponse(503, "data_source_unavailable", "The data source is not available.");
    }
    // Log server-side for debugging; the client gets a generic message, never internals.
    console.error("GET /api/matches failed", error);
    return errorResponse(500, "internal_error", "Unexpected error.");
  }
}
