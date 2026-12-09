import { describe, expect, it } from "vitest";
import { buildHref, flattenParams } from "./url";

describe("flattenParams", () => {
  it("keeps the first value of repeated params and drops undefined", () => {
    expect(flattenParams({ page: ["2", "3"], pageSize: "50", x: undefined })).toEqual({
      page: "2",
      pageSize: "50",
    });
  });
});

describe("buildHref", () => {
  it("preserves other params and overrides the updated one", () => {
    expect(buildHref("/matches", { pageSize: "50", page: "1" }, { page: 2 })).toBe(
      "/matches?page=2&pageSize=50",
    );
  });

  it("removes a key set to undefined and drops the '?' when empty", () => {
    expect(buildHref("/matches", { page: "3" }, { page: undefined })).toBe("/matches");
  });

  it("encodes values safely", () => {
    expect(buildHref("/matches", {}, { q: "a&b=c" })).toBe("/matches?q=a%26b%3Dc");
  });
});
