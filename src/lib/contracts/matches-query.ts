import { z } from "zod";
import { roleSchema } from "@/lib/contracts/schemas";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;
export const DEFAULT_SORT = "date";
export const DEFAULT_DIR = "desc";

export const dirSchema = z.enum(["asc", "desc"]);
export const sortSchema = z.enum(["date", "kda"]);
export type Dir = z.infer<typeof dirSchema>;
export type Sort = z.infer<typeof sortSchema>;

export const resultSchema = z.enum(["win", "loss"]);
export const roleFilterSchema = roleSchema.exclude(["UNKNOWN"]);
export type ResultFilter = z.infer<typeof resultSchema>;
export type RoleFilter = z.infer<typeof roleFilterSchema>;

/**
 * Queue ID from the URL: digits only. `z.coerce.number()` would turn "" into 0
 * (`Number("") === 0`), silently filtering by queue 0, so the string is checked first.
 */
export const queueParamSchema = z
  .string()
  .regex(/^\d{1,6}$/, "Queue must be a numeric queue ID")
  .transform(Number);

/** Rule for a from/to range: an open side is valid; dates compare as YYYY-MM-DD strings. */
export function isOrderedRange(range: { from?: string; to?: string }): boolean {
  return !range.from || !range.to || range.from <= range.to;
}

/** Issue reported when `isOrderedRange` fails. */
export const RANGE_ORDER_ISSUE = { message: "from must be on or before to", path: ["to"] };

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
 * Sorting and filters are limited to allowlists. A missing filter means "all".
 * - result: "win" or "loss"; either one excludes remakes (they have no comparable result).
 * - role: the five lane roles; matches without a role (e.g. ARAM) only appear unfiltered.
 * - championId: positive integer.
 * - from / to: inclusive calendar days in UTC (YYYY-MM-DD); from must not be after to.
 */
export const matchesQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
    sort: sortSchema.default(DEFAULT_SORT),
    dir: dirSchema.default(DEFAULT_DIR),
    queue: queueParamSchema.optional(),
    result: resultSchema.optional(),
    role: roleFilterSchema.optional(),
    championId: z.coerce.number().int().min(1).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine(isOrderedRange, RANGE_ORDER_ISSUE);

export type MatchesQuery = z.infer<typeof matchesQuerySchema>;

/** Filter fields of the query; all optional. */
export type MatchFilters = Pick<
  MatchesQuery,
  "queue" | "result" | "role" | "championId" | "from" | "to"
>;

/**
 * Serializes a validated query back into URL params, omitting `page` and every default value,
 * so links stay short and equal queries produce equal URLs.
 */
export function toLinkParams(query: MatchesQuery): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.pageSize !== DEFAULT_PAGE_SIZE) params.pageSize = String(query.pageSize);
  if (query.sort !== DEFAULT_SORT) params.sort = query.sort;
  if (query.dir !== DEFAULT_DIR) params.dir = query.dir;
  if (query.queue !== undefined) params.queue = String(query.queue);
  if (query.result !== undefined) params.result = query.result;
  if (query.role !== undefined) params.role = query.role;
  if (query.championId !== undefined) params.championId = String(query.championId);
  if (query.from !== undefined) params.from = query.from;
  if (query.to !== undefined) params.to = query.to;
  return params;
}
