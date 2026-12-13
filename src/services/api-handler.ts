import type { z } from "zod";
import type { DatasetMeta } from "./analytics-repository";
import type { ApiErrorBody, ApiErrorCode, ApiIssue } from "./api-types";
import { DataSourceUnavailableError } from "./errors";

/**
 * Shared steps of every GET endpoint: read the query, validate it against an allowlisted Zod
 * schema, call the repository and map failures to the documented error envelope.
 */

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

export function errorResponse(
  status: number,
  code: ApiErrorCode,
  message: string,
  issues?: ApiIssue[],
): Response {
  const body: ApiErrorBody = { error: { code, message, ...(issues ? { issues } : {}) } };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Validated query, or the 400 response to send instead. */
type ParseResult<T> = { ok: true; query: T } | { ok: false; response: Response };

/**
 * Validates the URL query against `schema`. Unknown params are rejected rather than ignored, so a
 * typo like `?champion=` is not silently dropped; their names are not echoed back, only the
 * allowlist is. Zod messages describe the expected value, never the received input.
 */
export function parseQuery<S extends z.ZodObject>(url: URL, schema: S): ParseResult<z.infer<S>> {
  const params = firstValues(url.searchParams);
  const allowed = Object.keys(schema.shape);

  const unknown = Object.keys(params).filter((key) => !allowed.includes(key));
  if (unknown.length > 0) {
    return {
      ok: false,
      response: errorResponse(400, "invalid_query", "The query contains unknown parameters.", [
        { param: "(unknown)", message: `Allowed parameters: ${allowed.join(", ")}.` },
      ]),
    };
  }

  const parsed = schema.safeParse(params);
  if (!parsed.success) {
    return {
      ok: false,
      response: errorResponse(
        400,
        "invalid_query",
        "One or more query parameters are invalid.",
        parsed.error.issues.map((issue) => ({
          param: issue.path.join("."),
          message: issue.message,
        })),
      ),
    };
  }
  return { ok: true, query: parsed.data };
}

/**
 * Runs the repository call and sends its body as JSON. Synthetic demo data is public and changes
 * only on regeneration, so shared caches may keep it briefly; anything else (private data) must
 * never be stored by a shared cache. Failures become 503 (data source) or a generic 500.
 */
export async function jsonFromRepository<T>(
  endpoint: string,
  load: () => Promise<{ body: T; dataset: DatasetMeta }>,
): Promise<Response> {
  try {
    const { body, dataset } = await load();
    const cacheControl = dataset.mode === "demo" ? "public, max-age=300" : "private, no-store";
    return Response.json(body, { headers: { "Cache-Control": cacheControl } });
  } catch (error) {
    if (error instanceof DataSourceUnavailableError) {
      return errorResponse(503, "data_source_unavailable", "The data source is not available.");
    }
    // Log server-side for debugging; the client gets a generic message, never internals.
    console.error(`GET ${endpoint} failed`, error);
    return errorResponse(500, "internal_error", "Unexpected error.");
  }
}
