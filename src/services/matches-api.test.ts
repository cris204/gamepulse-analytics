import { afterEach, describe, expect, it, vi } from "vitest";
import type { AnalyticsRepository } from "./analytics-repository";
import type { ApiErrorBody, MatchesResponseBody } from "./api-types";
import { createDemoRepository } from "./demo-repository";
import { DataSourceUnavailableError } from "./errors";
import { firstValues } from "./api-handler";
import { handleMatchesRequest } from "./matches-api";

const demo = createDemoRepository();

function get(query: string, getRepository: () => AnalyticsRepository = () => demo) {
  return handleMatchesRequest(new URL(`http://localhost/api/matches${query}`), getRepository);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("firstValues", () => {
  it("keeps the first value of repeated params", () => {
    expect(firstValues(new URLSearchParams("page=2&page=3&sort=kda"))).toEqual({
      page: "2",
      sort: "kda",
    });
  });
});

describe("GET /api/matches: success", () => {
  it("returns the first page with defaults in the { data, meta } envelope", async () => {
    const response = await get("");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body = (await response.json()) as MatchesResponseBody;
    expect(body.data).toHaveLength(20);
    expect(body.meta).toMatchObject({ page: 1, pageSize: 20, total: 48, totalPages: 3 });
    expect(body.meta.query).toEqual({ page: 1, pageSize: 20, sort: "date", dir: "desc" });
    expect(body.meta.dataset.mode).toBe("demo");
  });

  it("applies filters, sort and pagination from the query", async () => {
    const body = (await (
      await get("?queue=420&result=win&role=MIDDLE&sort=kda&pageSize=2&page=2")
    ).json()) as MatchesResponseBody;
    expect(body.meta).toMatchObject({ page: 2, pageSize: 2, total: 4, totalPages: 2 });
    expect(body.data).toHaveLength(2);
  });

  it("returns an empty page, not an error, past the last page", async () => {
    const response = await get("?page=99");
    expect(response.status).toBe(200);
    const body = (await response.json()) as MatchesResponseBody;
    expect(body.data).toEqual([]);
    expect(body.meta.total).toBe(48);
  });

  it("lets shared caches keep public demo data briefly", async () => {
    expect((await get("")).headers.get("cache-control")).toBe("public, max-age=300");
  });

  it("never lets shared caches store non-demo data", async () => {
    const privateLike: AnalyticsRepository = {
      ...demo,
      async getMatches(query) {
        const page = await demo.getMatches(query);
        return { ...page, meta: { ...page.meta, mode: "private" } };
      },
    };
    const response = await get("", () => privateLike);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});

describe("GET /api/matches: errors", () => {
  it.each(["?page=0", "?pageSize=101", "?sort=cs", "?dir=up", "?queue=", "?role=UNKNOWN"])(
    "rejects %s with 400 invalid_query and the offending param",
    async (query) => {
      const response = await get(query);
      expect(response.status).toBe(400);
      expect(response.headers.get("cache-control")).toBe("no-store");
      const body = (await response.json()) as ApiErrorBody;
      expect(body.error.code).toBe("invalid_query");
      const param = query.slice(1).split("=")[0];
      expect(body.error.issues?.map((i) => i.param)).toContain(param);
    },
  );

  it("rejects unknown params without echoing their names", async () => {
    const response = await get("?champion=Ahri");
    expect(response.status).toBe(400);
    const text = await response.text();
    expect(text).not.toContain("champion=");
    expect(text).not.toContain("Ahri");
    const body = JSON.parse(text) as ApiErrorBody;
    expect(body.error.issues?.[0].message).toContain("Allowed parameters: page, pageSize");
  });

  it("never echoes invalid values back", async () => {
    const text = await (await get("?sort=%3Cscript%3Ealert(1)%3C%2Fscript%3E")).text();
    expect(text).not.toContain("<script>");
    expect(text).not.toContain("alert(1)");
  });

  it("returns 503 when the data source is unavailable", async () => {
    const response = await get("", () => {
      throw new DataSourceUnavailableError("Private data mode is not implemented yet");
    });
    expect(response.status).toBe(503);
    expect(((await response.json()) as ApiErrorBody).error.code).toBe("data_source_unavailable");
  });

  it("returns a generic 500 for unexpected errors, without leaking internals", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const failing: AnalyticsRepository = {
      ...demo,
      async getMatches() {
        throw new Error("connection to postgres://secret-host failed");
      },
    };
    const response = await get("", () => failing);
    expect(response.status).toBe(500);
    const text = await response.text();
    expect(text).not.toContain("postgres");
    expect((JSON.parse(text) as ApiErrorBody).error).toEqual({
      code: "internal_error",
      message: "Unexpected error.",
    });
    expect(log).toHaveBeenCalledOnce();
  });
});

describe("GET /api/matches: date range", () => {
  it("filters by inclusive from/to days and echoes them in meta.query", async () => {
    const response = await get("?from=2026-12-01&to=2026-12-05");
    expect(response.status).toBe(200);
    const body = (await response.json()) as MatchesResponseBody;
    expect(body.meta.total).toBe(5);
    expect(body.meta.query).toMatchObject({ from: "2026-12-01", to: "2026-12-05" });
  });

  it.each(["?from=2026-12-05&to=2026-12-01", "?from=2026-02-30", "?to=12%2F01%2F2026"])(
    "rejects %s with 400 invalid_query",
    async (query) => {
      const response = await get(query);
      expect(response.status).toBe(400);
      const body = (await response.json()) as ApiErrorBody;
      expect(body.error.code).toBe("invalid_query");
    },
  );

  it("reports an inverted range on the to param", async () => {
    const body = (await (await get("?from=2026-12-05&to=2026-12-01")).json()) as ApiErrorBody;
    expect(body.error.issues?.map((i) => i.param)).toEqual(["to"]);
  });
});
