import { activityQuerySchema } from "@/lib/contracts/activity-query";
import type { AnalyticsRepository } from "./analytics-repository";
import { jsonFromRepository, parseQuery } from "./api-handler";
import type { ActivityResponseBody } from "./api-types";

/** GET /api/activity: games and playtime per UTC day or week, in the shared envelope. */
export async function handleActivityRequest(
  url: URL,
  getRepository: () => AnalyticsRepository,
): Promise<Response> {
  const parsed = parseQuery(url, activityQuerySchema);
  if (!parsed.ok) return parsed.response;
  const query = parsed.query;

  return jsonFromRepository("/api/activity", async () => {
    const result = await getRepository().getActivity(query);
    const body: ActivityResponseBody = {
      data: { summary: result.summary, buckets: result.buckets },
      meta: {
        range: result.range,
        datasetRange: result.datasetRange,
        matchesWithoutDuration: result.matchesWithoutDuration,
        timezone: "UTC",
        query,
        dataset: result.meta,
      },
    };
    return { body, dataset: result.meta };
  });
}
