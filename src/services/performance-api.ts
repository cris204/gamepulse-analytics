import { performanceQuerySchema } from "@/lib/contracts/performance-query";
import { MIN_GROUP_GAMES } from "@/lib/metrics/performance";
import type { AnalyticsRepository } from "./analytics-repository";
import { jsonFromRepository, parseQuery } from "./api-handler";
import type { PerformanceResponseBody } from "./api-types";

/** GET /api/performance: rolling trend, streaks and role/duration groups, in the shared envelope. */
export async function handlePerformanceRequest(
  url: URL,
  getRepository: () => AnalyticsRepository,
): Promise<Response> {
  const parsed = parseQuery(url, performanceQuerySchema);
  if (!parsed.ok) return parsed.response;
  const query = parsed.query;

  return jsonFromRepository("/api/performance", async () => {
    const { meta: dataset, ...data } = await getRepository().getPerformance(query);
    const body: PerformanceResponseBody = {
      data,
      meta: { minGames: MIN_GROUP_GAMES, query, dataset },
    };
    return { body, dataset };
  });
}
