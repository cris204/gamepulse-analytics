import { describe, expect, it } from "vitest";
import { activityLinkParams, activityQuerySchema } from "@/lib/contracts/activity-query";
import { handleActivityRequest } from "./activity-api";
import type { AnalyticsRepository } from "./analytics-repository";
import type { ActivityResponseBody, ApiErrorBody } from "./api-types";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";

const demo = createDemoRepository();

function get(query: string, getRepository: () => AnalyticsRepository = () => demo) {
  return handleActivityRequest(new URL(`http://localhost/api/activity${query}`), getRepository);
}

describe("activity link params", () => {
  it("omits the default period and keeps the filters", () => {
    expect(activityLinkParams(activityQuerySchema.parse({ by: "day" }))).toEqual({});
    const params = { by: "week", queue: "420", from: "2026-12-01", to: "2026-12-05" };
    expect(activityLinkParams(activityQuerySchema.parse(params))).toEqual(params);
  });
});

describe("GET /api/activity", () => {
  it("returns daily buckets for the whole dataset by default", async () => {
    const response = await get("");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    const body = (await response.json()) as ActivityResponseBody;
    expect(body.data.buckets).toHaveLength(47);
    expect(body.data.summary.matches).toBe(47);
    expect(body.meta).toMatchObject({
      timezone: "UTC",
      query: { by: "day" },
      range: { from: "2026-10-20", to: "2026-12-05" },
    });
  });

  it("returns 200 with a null range outside the dataset", async () => {
    const response = await get("?from=2027-01-01");
    expect(response.status).toBe(200);
    const body = (await response.json()) as ActivityResponseBody;
    expect(body.meta.range).toBeNull();
    expect(body.data.buckets).toEqual([]);
  });

  it.each([
    "?by=month",
    "?queue=",
    "?from=2026-02-30",
    "?from=2026-12-05&to=2026-12-01",
    "?role=TOP",
  ])("rejects %s with 400", async (query) => {
    const response = await get(query);
    expect(response.status).toBe(400);
    expect(((await response.json()) as ApiErrorBody).error.code).toBe("invalid_query");
  });

  it("returns 503 when the data source is unavailable", async () => {
    const response = await get("", () => {
      throw new DataSourceUnavailableError("not configured");
    });
    expect(response.status).toBe(503);
  });
});
