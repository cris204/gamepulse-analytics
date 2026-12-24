import { getAnalyticsRepository } from "@/services";
import { handleActivityRequest } from "@/services/activity-api";

/** GET /api/activity — see docs/api.md. Logic lives in src/services/activity-api.ts. */
export async function GET(request: Request) {
  return handleActivityRequest(new URL(request.url), getAnalyticsRepository);
}
