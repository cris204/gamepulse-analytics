import { dataModeSchema } from "@/lib/contracts/schemas";
import type { AnalyticsRepository } from "./analytics-repository";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";

let cached: AnalyticsRepository | null = null;

/**
 * Resolves the server-side data source from GAMEPULSE_DATA_MODE (default "demo").
 * Fail-closed: unknown modes throw, and "private" never silently falls back to demo.
 */
export function getAnalyticsRepository(): AnalyticsRepository {
  if (cached) return cached;
  const mode = dataModeSchema.parse(process.env.GAMEPULSE_DATA_MODE ?? "demo");
  if (mode === "private") {
    throw new DataSourceUnavailableError("Private data mode is not implemented yet (roadmap P6).");
  }
  cached = createDemoRepository();
  return cached;
}
