import { z } from "zod";
import { matchIdSchema } from "@/lib/contracts/match-id";
import type { AnalyticsRepository } from "./analytics-repository";
import { jsonFromRepository, notFoundResponse, parseQuery } from "./api-handler";
import type { MatchDetailResponseBody } from "./api-types";

/** The endpoint takes no query parameters; any parameter is rejected like an unknown one. */
const noQuerySchema = z.object({});

/**
 * GET /api/matches/[matchId]: one match with its metrics and data availability.
 * A malformed ID and an ID absent from the dataset both return 404, without echoing the ID.
 */
export async function handleMatchDetailRequest(
  url: URL,
  rawMatchId: string,
  getRepository: () => AnalyticsRepository,
): Promise<Response> {
  const parsedQuery = parseQuery(url, noQuerySchema);
  if (!parsedQuery.ok) return parsedQuery.response;

  const matchId = matchIdSchema.safeParse(rawMatchId);
  if (!matchId.success) return notFoundResponse();

  return jsonFromRepository("/api/matches/[matchId]", async () => {
    const detail = await getRepository().getMatch(matchId.data);
    if (detail === null) return null;
    const { meta, ...data } = detail;
    const body: MatchDetailResponseBody = { data, meta: { dataset: meta } };
    return { body, dataset: meta };
  });
}
