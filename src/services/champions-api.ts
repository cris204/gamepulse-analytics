import { championsQuerySchema } from "@/lib/contracts/champions-query";
import type { AnalyticsRepository } from "./analytics-repository";
import { jsonFromRepository, parseQuery } from "./api-handler";
import type { ChampionsResponseBody } from "./api-types";
import { MIN_CHAMPION_GAMES } from "@/lib/metrics/champions";

/**
 * GET /api/champions: per-champion stats for the matches that pass the queue/role filters, in the
 * same `{ data, meta }` envelope and with the same error codes as GET /api/matches.
 */
export async function handleChampionsRequest(
  url: URL,
  getRepository: () => AnalyticsRepository,
): Promise<Response> {
  const parsed = parseQuery(url, championsQuerySchema);
  if (!parsed.ok) return parsed.response;
  const query = parsed.query;

  return jsonFromRepository("/api/champions", async () => {
    const result = await getRepository().getChampions(query);
    const body: ChampionsResponseBody = {
      data: result.champions,
      meta: {
        matchesInScope: result.matchesInScope,
        minGames: MIN_CHAMPION_GAMES,
        query,
        dataset: result.meta,
      },
    };
    return { body, dataset: result.meta };
  });
}
