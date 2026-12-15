import type { MatchFilters } from "@/lib/contracts/matches-query";
import { buildHref } from "@/lib/url";

export type FilterKey = keyof MatchFilters;

const FILTER_KEYS: FilterKey[] = ["queue", "result", "role", "championId", "from", "to"];

/**
 * URL for one filter option: sets (or, with `undefined`, removes) a single filter,
 * keeps the other params (sort, other filters, pageSize) and resets to page 1.
 */
export function filterHref(
  pathname: string,
  params: Record<string, string>,
  key: FilterKey,
  value: string | number | undefined,
): string {
  return buildHref(pathname, params, { [key]: value, page: undefined });
}

/** URL that removes every filter but keeps sort and page size. */
export function clearFiltersHref(pathname: string, params: Record<string, string>): string {
  return buildHref(
    pathname,
    params,
    Object.fromEntries([...FILTER_KEYS.map((k) => [k, undefined]), ["page", undefined]]),
  );
}

/** Number of active filters, for labels such as "Filters (2)". */
export function countActiveFilters(filters: MatchFilters): number {
  return FILTER_KEYS.filter((k) => filters[k] !== undefined).length;
}
