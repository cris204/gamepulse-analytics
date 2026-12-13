import { matchesQuerySchema } from "@/lib/contracts/matches-query";
import type { AnalyticsRepository } from "./analytics-repository";
import { jsonFromRepository, parseQuery } from "./api-handler";
import type { MatchesResponseBody } from "./api-types";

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
  const parsed = parseQuery(url, matchesQuerySchema);
  if (!parsed.ok) return parsed.response;
  const query = parsed.query;

  return jsonFromRepository("/api/matches", async () => {
    const page = await getRepository().getMatches(query);
    const body: MatchesResponseBody = {
      data: page.items,
      meta: {
        page: page.page,
        pageSize: page.pageSize,
        total: page.total,
        totalPages: page.totalPages,
        query,
        dataset: page.meta,
      },
    };
    return { body, dataset: page.meta };
  });
}
