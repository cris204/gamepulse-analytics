import { getAnalyticsRepository } from "@/services";
import { handleMatchesRequest } from "@/services/matches-api";

/**
 * GET /api/matches?page=&pageSize=&sort=&dir=&queue=&result=&role=
 * Paginated match history; see src/services/matches-api.ts for the contract.
 * Reading the request URL makes this handler run at request time (Cache Components).
 */
export async function GET(request: Request): Promise<Response> {
  return handleMatchesRequest(new URL(request.url), getAnalyticsRepository);
}
