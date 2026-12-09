import { describe, expect, it } from "vitest";
import { matchesQuerySchema } from "./matches-query";

describe("matchesQuerySchema", () => {
  it("applies defaults for empty params", () => {
    expect(matchesQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it("coerces string params from the URL", () => {
    expect(matchesQuerySchema.parse({ page: "2", pageSize: "50" })).toEqual({
      page: 2,
      pageSize: 50,
    });
  });

  it.each([{ page: "0" }, { page: "-1" }, { page: "abc" }, { page: "1.5" }, { pageSize: "101" }])(
    "rejects invalid params %o",
    (params) => {
      expect(matchesQuerySchema.safeParse(params).success).toBe(false);
    },
  );
});
