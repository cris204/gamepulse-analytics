import { describe, expect, it } from "vitest";
import { ariaSort, sortHref } from "./sort-links";

describe("sortHref", () => {
  it("omits default values: clicking Date from KDA goes back to a clean URL", () => {
    expect(sortHref("/matches", { sort: "kda" }, { sort: "kda", dir: "desc" }, "date")).toBe(
      "/matches",
    );
  });

  it("starts a new column descending (default dir is omitted)", () => {
    expect(sortHref("/matches", {}, { sort: "date", dir: "desc" }, "kda")).toBe(
      "/matches?sort=kda",
    );
  });

  it("flips the direction of the active column", () => {
    expect(sortHref("/matches", { sort: "kda" }, { sort: "kda", dir: "desc" }, "kda")).toBe(
      "/matches?dir=asc&sort=kda",
    );
  });

  it("keeps other params and resets to page 1", () => {
    expect(
      sortHref("/matches", { pageSize: "50", page: "3" }, { sort: "date", dir: "desc" }, "kda"),
    ).toBe("/matches?pageSize=50&sort=kda");
  });
});

describe("ariaSort", () => {
  it.each([
    ["kda", "desc", "kda", "descending"],
    ["kda", "asc", "kda", "ascending"],
    ["kda", "asc", "date", "none"],
  ] as const)("%s/%s, column %s -> %s", (sort, dir, column, expected) => {
    expect(ariaSort({ sort, dir }, column)).toBe(expected);
  });
});
