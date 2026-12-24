import { getAnalyticsRepository } from "@/services";
import { handlePerformanceRequest } from "@/services/performance-api";

/** GET /api/performance — see docs/api.md. Logic lives in src/services/performance-api.ts. */
export async function GET(request: Request) {
  return handlePerformanceRequest(new URL(request.url), getAnalyticsRepository);
}
