import { describe, expect, it } from "vitest";
import { matchesQuerySchema } from "./matches-query";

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
