import { describe, expect, it } from "vitest";
import { clearFiltersHref, countActiveFilters, filterHref } from "./filter-links";

describe("filterHref", () => {
  it("sets a filter, keeps the sort and resets to page 1", () => {
    expect(filterHref("/matches", { sort: "kda", page: "3" }, "queue", 420)).toBe(
      "/matches?queue=420&sort=kda",
    );
  });

  it("replaces the current value of the same filter", () => {
    expect(filterHref("/matches", { role: "TOP" }, "role", "MIDDLE")).toBe("/matches?role=MIDDLE");
  });

  it("removes the filter for the 'All' option", () => {
    expect(filterHref("/matches", { result: "win", queue: "420" }, "result", undefined)).toBe(
      "/matches?queue=420",
    );
  });
});

describe("clearFiltersHref", () => {
  it("removes every filter and the page, keeping sort and page size", () => {
    expect(
      clearFiltersHref("/matches", {
        queue: "450",
        role: "MIDDLE",
        result: "loss",
        page: "2",
        sort: "kda",
        pageSize: "50",
      }),
    ).toBe("/matches?pageSize=50&sort=kda");
  });
});

describe("countActiveFilters", () => {
  it("counts only defined filters", () => {
    expect(countActiveFilters({})).toBe(0);
    expect(countActiveFilters({ queue: 0, role: "TOP" })).toBe(2);
  });
});
