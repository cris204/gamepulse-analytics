import { getAnalyticsRepository } from "@/services";
import { handleMatchDetailRequest } from "@/services/match-detail-api";

/**
 * GET /api/matches/[matchId]
 * One match with its metrics; see src/services/match-detail-api.ts for the contract.
 * `[matchId]` is a dynamic segment: this file serves /api/matches/DEMO_0001, /api/matches/DEMO_0002…
 */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/matches/[matchId]">,
): Promise<Response> {
  const { matchId } = await ctx.params;
  return handleMatchDetailRequest(new URL(request.url), matchId, getAnalyticsRepository);
}
