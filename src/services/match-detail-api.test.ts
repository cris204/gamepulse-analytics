import { afterEach, describe, expect, it, vi } from "vitest";
import type { AnalyticsRepository } from "./analytics-repository";
import type { ApiErrorBody, MatchDetailResponseBody } from "./api-types";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";
import { handleMatchDetailRequest } from "./match-detail-api";

const demo = createDemoRepository();

function get(matchId: string, query = "", getRepository: () => AnalyticsRepository = () => demo) {
  const url = new URL(`http://localhost/api/matches/${encodeURIComponent(matchId)}${query}`);
  return handleMatchDetailRequest(url, matchId, getRepository);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/matches/[matchId]: success", () => {
  it("returns the match, its metrics and availability in the { data, meta } envelope", async () => {
    const response = await get("DEMO_0014");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    const body = (await response.json()) as MatchDetailResponseBody;
    expect(body.data.match.matchId).toBe("DEMO_0014");
    expect(body.data.metrics.kda).toBeNull();
    expect(body.data.availability).toEqual({ scoreboard: false, timeline: false });
    expect(body.meta.dataset.mode).toBe("demo");
  });
});

describe("GET /api/matches/[matchId]: errors", () => {
  it.each(["DEMO_9999", "not a match", "<script>alert(1)</script>"])(
    "returns 404 not_found for %j without echoing it",
    async (matchId) => {
      const response = await get(matchId);
      expect(response.status).toBe(404);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const text = await response.text();
      expect(text).not.toContain(matchId);
      expect((JSON.parse(text) as ApiErrorBody).error.code).toBe("not_found");
    },
  );

  it("rejects any query parameter with 400", async () => {
    const response = await get("DEMO_0014", "?page=2");
    expect(response.status).toBe(400);
    const body = (await response.json()) as ApiErrorBody;
    expect(body.error.code).toBe("invalid_query");
    expect(body.error.issues?.[0].message).toBe("This endpoint takes no query parameters.");
  });

  it("returns 503 when the data source is unavailable", async () => {
    const response = await get("DEMO_0014", "", () => {
      throw new DataSourceUnavailableError("Private data mode is not implemented yet");
    });
    expect(response.status).toBe(503);
  });

  it("returns a generic 500 for unexpected errors, without leaking internals", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing: AnalyticsRepository = {
      ...demo,
      async getMatch() {
        throw new Error("connection to postgres://secret-host failed");
      },
    };
    const response = await get("DEMO_0014", "", () => failing);
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("postgres");
    expect(log).toHaveBeenCalledOnce();
  });
});
