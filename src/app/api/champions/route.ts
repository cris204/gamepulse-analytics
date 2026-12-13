import { getAnalyticsRepository } from "@/services";
import { handleChampionsRequest } from "@/services/champions-api";

/** GET /api/champions — see docs/api.md. Logic lives in src/services/champions-api.ts. */
export async function GET(request: Request) {
  return handleChampionsRequest(new URL(request.url), getAnalyticsRepository);
}
