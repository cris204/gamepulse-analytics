import { describe, expect, it } from "vitest";
import { matchesQuerySchema, nextSort, toLinkParams, toggleDirection } from "./matches-query";

describe("matchesQuerySchema", () => {
  it("applies defaults for empty params", () => {
    expect(matchesQuerySchema.parse({})).toEqual({
      page: 1,
      pageSize: 20,
      sort: "date",
      dir: "desc",
    });
  });

  it("accepts an allowed sort field and direction", () => {
    expect(matchesQuerySchema.parse({ sort: "kda", dir: "asc" })).toEqual({
      page: 1,
      pageSize: 20,
      sort: "kda",
      dir: "asc",
    });
  });

  it.each([
    { page: "0" },
    { page: "-1" },
    { page: "abc" },
    { page: "1.5" },
    { pageSize: "101" },
    // (3) Sort fields outside the allowlist, including object internals.
    { sort: "cs" },
    { sort: "__proto__" },
    { sort: "" },
    // (1) "asc" is valid; these are not.
    { dir: "up" },
    { dir: "DESC" },
    // Filters: queue must be a numeric ID; "" must not become queue 0.
    { queue: "" },
    { queue: "-1" },
    { queue: "abc" },
    { queue: "4.5" },
    { queue: " 420" },
    { queue: "9999999" },
    // Remakes are not a result filter; values are case-sensitive.
    { result: "remake" },
    { result: "WIN" },
    // Roles use data values (UTILITY, not SUPPORT); UNKNOWN is not filterable.
    { role: "mid" },
    { role: "SUPPORT" },
    { role: "UNKNOWN" },
  ])("rejects invalid params %o", (params) => {
    expect(matchesQuerySchema.safeParse(params).success).toBe(false);
  });

  it("coerces string params from the URL", () => {
    expect(matchesQuerySchema.parse({ page: "2", pageSize: "50" })).toEqual({
      page: 2,
      pageSize: 50,
      sort: "date",
      dir: "desc",
    });
  });
});

describe("matchesQuerySchema filters", () => {
  it("leaves filters undefined when absent (no filter = all matches)", () => {
    const query = matchesQuerySchema.parse({});
    expect(query.queue).toBeUndefined();
    expect(query.result).toBeUndefined();
    expect(query.role).toBeUndefined();
  });

  it("parses queue as a number and accepts allowed result and role values", () => {
    expect(matchesQuerySchema.parse({ queue: "420", result: "win", role: "MIDDLE" })).toMatchObject(
      { queue: 420, result: "win", role: "MIDDLE" },
    );
  });

  it("accepts queue 0 when it is explicit", () => {
    expect(matchesQuerySchema.parse({ queue: "0" }).queue).toBe(0);
  });
});

describe("toLinkParams", () => {
  it("omits defaults and page", () => {
    expect(toLinkParams(matchesQuerySchema.parse({ page: "3" }))).toEqual({});
  });

  it("serializes every non-default value as a string", () => {
    const query = matchesQuerySchema.parse({
      page: "2",
      pageSize: "50",
      sort: "kda",
      dir: "asc",
      queue: "440",
      result: "loss",
      role: "UTILITY",
    });
    expect(toLinkParams(query)).toEqual({
      pageSize: "50",
      sort: "kda",
      dir: "asc",
      queue: "440",
      result: "loss",
      role: "UTILITY",
    });
  });
});

describe("toggleDirection", () => {
  it("flips asc and desc", () => {
    expect(toggleDirection("asc")).toBe("desc");
    expect(toggleDirection("desc")).toBe("asc");
  });
});

describe("nextSort (header click rule)", () => {
  it.each([
    // [current sort, current dir, clicked column, expected sort, expected dir]
    ["date", "desc", "kda", "kda", "desc"], // new column starts descending
    ["kda", "asc", "date", "date", "desc"], // ...even if the previous column was ascending
    ["kda", "desc", "kda", "kda", "asc"], // same column flips direction
    ["kda", "asc", "kda", "kda", "desc"], // ...in both directions
    ["date", "desc", "date", "date", "asc"],
  ] as const)("%s/%s + click on %s -> %s/%s", (sort, dir, clicked, expectedSort, expectedDir) => {
    expect(nextSort({ sort, dir }, clicked)).toEqual({ sort: expectedSort, dir: expectedDir });
  });

  it("does not mutate the current state", () => {
    const current = { sort: "kda", dir: "desc" } as const;
    nextSort(current, "kda");
    expect(current).toEqual({ sort: "kda", dir: "desc" });
  });
});

describe("matchesQuerySchema with championId filter", () => {
  it("accepts a valid championId", () => {
    const query = matchesQuerySchema.parse({ championId: "103" });
    expect(query.championId).toBe(103);
  });
  it("rejects invalid championId values", () => {
    expect(matchesQuerySchema.safeParse({ championId: "0" }).success).toBe(false);
    expect(matchesQuerySchema.safeParse({ championId: "-1" }).success).toBe(false);
    expect(matchesQuerySchema.safeParse({ championId: "abc" }).success).toBe(false);
    expect(matchesQuerySchema.safeParse({ championId: "1.5" }).success).toBe(false);
  });
});

describe("matchesQuerySchema with date range filter", () => {
  it("keeps from and to as YYYY-MM-DD strings", () => {
    const query = matchesQuerySchema.parse({ from: "2026-12-01", to: "2026-12-05" });
    expect(query.from).toBe("2026-12-01");
    expect(query.to).toBe("2026-12-05");
  });

  it("accepts an open-ended range and a single-day range", () => {
    expect(matchesQuerySchema.safeParse({ from: "2026-12-01" }).success).toBe(true);
    expect(matchesQuerySchema.safeParse({ to: "2026-12-05" }).success).toBe(true);
    expect(matchesQuerySchema.safeParse({ from: "2026-12-01", to: "2026-12-01" }).success).toBe(
      true,
    );
  });

  it.each([
    "1", // new Date("1") would be 2001-01-01
    "12/01/2026",
    "Dec 1 2026",
    "2026-12-1",
    "2026-02-30", // does not exist; must not roll over to March
    "2026-12-01T00:00:00Z", // a datetime, not a calendar day
    "",
  ])("rejects %j as a date", (value) => {
    expect(matchesQuerySchema.safeParse({ from: value }).success).toBe(false);
    expect(matchesQuerySchema.safeParse({ to: value }).success).toBe(false);
  });

  it("rejects from after to, reporting the issue on to", () => {
    const parsed = matchesQuerySchema.safeParse({ from: "2026-12-05", to: "2026-12-01" });
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues.map((i) => i.path)).toEqual([["to"]]);
  });

  it("serializes the range back into link params unchanged", () => {
    const query = matchesQuerySchema.parse({ from: "2026-12-01", to: "2026-12-05", page: "2" });
    expect(toLinkParams(query)).toEqual({ from: "2026-12-01", to: "2026-12-05" });
  });
});
