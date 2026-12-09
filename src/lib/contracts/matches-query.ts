import { z } from "zod";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;
export const DEFAULT_SORT = "date";
export const DEFAULT_DIR = "desc";

export const dirSchema = z.enum(["asc", "desc"]);
export const sortSchema = z.enum(["date", "kda"]);
export type Dir = z.infer<typeof dirSchema>;
export type Sort = z.infer<typeof sortSchema>;

export function toggleDirection(dir: Dir): Dir {
  return dir === "asc" ? "desc" : "asc";
}

export function nextSort(
  current: { sort: Sort; dir: Dir },
  clicked: Sort,
): { sort: Sort; dir: Dir } {
  if (current.sort === clicked) {
    return { sort: clicked, dir: toggleDirection(current.dir) };
  }
  return { sort: clicked, dir: DEFAULT_DIR };
}

/**
 * Query for the paginated match history. Parses raw URL search params (strings).
 * Filters (queue, champion, result, date range) are added in a later P2 slice.
 * Sorting is limited to a small allowlist of fields, and the direction is either "asc" or "desc".
 */
export const matchesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  sort: sortSchema.default(DEFAULT_SORT),
  dir: dirSchema.default(DEFAULT_DIR),
});

export type MatchesQuery = z.infer<typeof matchesQuerySchema>;
