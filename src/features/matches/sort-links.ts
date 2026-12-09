import {
  DEFAULT_DIR,
  DEFAULT_SORT,
  nextSort,
  type Dir,
  type Sort,
} from "@/lib/contracts/matches-query";
import { buildHref } from "@/lib/url";

/**
 * URL a sortable column links to: applies the header click rule (`nextSort`), keeps the
 * other validated params, omits default values and resets to page 1.
 */
export function sortHref(
  pathname: string,
  params: Record<string, string>,
  current: { sort: Sort; dir: Dir },
  clicked: Sort,
): string {
  const next = nextSort(current, clicked);
  return buildHref(pathname, params, {
    sort: next.sort === DEFAULT_SORT ? undefined : next.sort,
    dir: next.dir === DEFAULT_DIR ? undefined : next.dir,
    page: undefined,
  });
}

/** Value for the `aria-sort` attribute of a sortable column header. */
export function ariaSort(
  current: { sort: Sort; dir: Dir },
  column: Sort,
): "ascending" | "descending" | "none" {
  if (current.sort !== column) return "none";
  return current.dir === "asc" ? "ascending" : "descending";
}
