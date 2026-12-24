import { describe, expect, it } from "vitest";
import { performanceLinkParams, performanceQuerySchema } from "@/lib/contracts/performance-query";
import type { AnalyticsRepository } from "./analytics-repository";
import type { ApiErrorBody, PerformanceResponseBody } from "./api-types";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";
import { handlePerformanceRequest } from "./performance-api";

const demo = createDemoRepository();

function get(query: string, getRepository: () => AnalyticsRepository = () => demo) {
  return handlePerformanceRequest(
    new URL(`http://localhost/api/performance${query}`),
    getRepository,
  );
}

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe("performance link params", () => {
  it("omits the default window and keeps the filters", () => {
    expect(performanceLinkParams(performanceQuerySchema.parse({ window: "10" }))).toEqual({});
    const params = { window: "20", queue: "420", from: "2026-11-01", to: "2026-12-05" };
    expect(performanceLinkParams(performanceQuerySchema.parse(params))).toEqual(params);
  });
});

describe("GET /api/performance", () => {
  it("returns the trend, streaks and groups with a default window of 10", async () => {
    const response = await get("");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    const { data, meta } = (await response.json()) as PerformanceResponseBody;
    expect(meta).toMatchObject({ minGames: 5, query: { window: 10 }, dataset: { mode: "demo" } });
    expect(data.trend).toHaveLength(47);
    expect(data.trend.filter((p) => p.window === null)).toHaveLength(9);
  });

  it("agrees with the overview, and every group adds up to it", async () => {
    const { data } = (await (await get("")).json()) as PerformanceResponseBody;
    const { metrics } = await demo.getOverview();
    expect(data.overall).toEqual(metrics);
    for (const groups of [data.roles, data.durations]) {
      expect(sum(groups.map((g) => g.metrics.matches))).toBe(metrics.matches);
      expect(sum(groups.map((g) => g.metrics.wins))).toBe(metrics.wins);
    }
  });

  it("applies the filters before the window", async () => {
    const { data } = (await (await get("?queue=420&window=20")).json()) as PerformanceResponseBody;
    expect(data.trend).toHaveLength(24);
    expect(data.trend.filter((p) => p.window !== null)).toHaveLength(5);
  });

  it("returns empty data, not an error, when no match passes the filters", async () => {
    const response = await get("?from=2027-01-01");
    expect(response.status).toBe(200);
    const { data } = (await response.json()) as PerformanceResponseBody;
    expect(data).toMatchObject({ trend: [], roles: [], durations: [], streaks: { current: null } });
  });

  it.each(["?window=0", "?window=7", "?window=1000", "?queue=", "?from=2026-02-30", "?role=TOP"])(
    "rejects %s with 400",
    async (query) => {
      const response = await get(query);
      expect(response.status).toBe(400);
      expect(((await response.json()) as ApiErrorBody).error.code).toBe("invalid_query");
    },
  );

  it("returns 503 when the data source is unavailable", async () => {
    const response = await get("", () => {
      throw new DataSourceUnavailableError("not configured");
    });
    expect(response.status).toBe(503);
  });
});
