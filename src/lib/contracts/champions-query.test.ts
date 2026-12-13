import { describe, expect, it } from "vitest";
import { championsQuerySchema } from "./champions-query";

describe("championsQuerySchema", () => {
  it("means 'all matches' when no filter is given", () => {
    expect(championsQuerySchema.parse({})).toEqual({});
  });

  it("accepts the same queue and role values as the match history", () => {
    expect(championsQuerySchema.parse({ queue: "420", role: "MIDDLE" })).toEqual({
      queue: 420,
      role: "MIDDLE",
    });
  });

  it.each([{ queue: "" }, { queue: "abc" }, { queue: "-1" }, { role: "UNKNOWN" }, { role: "mid" }])(
    "rejects invalid params %o",
    (params) => {
      expect(championsQuerySchema.safeParse(params).success).toBe(false);
    },
  );

  it("drops filters that do not apply to champions instead of using them", () => {
    expect(championsQuerySchema.parse({ result: "win", championId: "103" })).toEqual({});
  });
});
