import { afterEach, describe, expect, it, vi } from "vitest";
import type { AnalyticsRepository } from "./analytics-repository";
import type { ApiErrorBody, ChampionsResponseBody } from "./api-types";
import { handleChampionsRequest } from "./champions-api";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";

const demo = createDemoRepository();

function get(query: string, getRepository: () => AnalyticsRepository = () => demo) {
  return handleChampionsRequest(new URL(`http://localhost/api/champions${query}`), getRepository);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("GET /api/champions: success", () => {
  it("returns every champion with the dataset in the { data, meta } envelope", async () => {
    const response = await get("");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    const body = (await response.json()) as ChampionsResponseBody;
    expect(body.data.map((c) => c.championName)).toEqual([
      "Ahri",
      "Garen",
      "Ezreal",
      "Thresh",
      "Lee Sin",
      "Lux",
      "Jinx",
    ]);
    expect(body.meta).toMatchObject({ matchesInScope: 48, minGames: 5, query: {} });
    expect(body.meta.dataset.mode).toBe("demo");
  });

  it("serves the same numbers as the repository (the page uses the same call)", async () => {
    const body = (await (await get("?queue=420&role=MIDDLE")).json()) as ChampionsResponseBody;
    const expected = await demo.getChampions({ queue: 420, role: "MIDDLE" });
    // JSON round-trip: what the client receives is exactly the repository result.
    expect(body.data).toEqual(JSON.parse(JSON.stringify(expected.champions)));
    expect(body.meta.query).toEqual({ queue: 420, role: "MIDDLE" });
    expect(body.meta.matchesInScope).toBe(9);
  });

  it("returns an empty list, not an error, when nothing matches", async () => {
    const response = await get("?queue=450&role=MIDDLE");
    expect(response.status).toBe(200);
    const body = (await response.json()) as ChampionsResponseBody;
    expect(body.data).toEqual([]);
    expect(body.meta.matchesInScope).toBe(0);
  });
});

describe("GET /api/champions: errors", () => {
  it.each(["?queue=abc", "?queue=", "?role=UNKNOWN", "?role=mid"])(
    "rejects %s with 400 invalid_query",
    async (query) => {
      const response = await get(query);
      expect(response.status).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(((await response.json()) as ApiErrorBody).error.code).toBe("invalid_query");
    },
  );

  it.each(["?result=win", "?championId=103", "?page=2"])(
    "rejects %s: match-history params do not apply here",
    async (query) => {
      const response = await get(query);
      expect(response.status).toBe(400);
      const body = (await response.json()) as ApiErrorBody;
      expect(body.error.issues?.[0].message).toBe("Allowed parameters: queue, role.");
    },
  );

  it("returns 503 when the data source is unavailable", async () => {
    const response = await get("", () => {
      throw new DataSourceUnavailableError("Private data mode is not implemented yet");
    });
    expect(response.status).toBe(503);
    expect(((await response.json()) as ApiErrorBody).error.code).toBe("data_source_unavailable");
  });

  it("returns a generic 500 for unexpected errors, without leaking internals", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing: AnalyticsRepository = {
      ...demo,
      async getChampions() {
        throw new Error("connection to postgres://secret-host failed");
      },
    };
    const response = await get("", () => failing);
    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain("postgres");
  });
});
