import { z } from "zod";

export const MAX_PAGE_SIZE = 100;
export const DEFAULT_PAGE_SIZE = 20;

/**
 * Query for the paginated match history. Parses raw URL search params (strings).
 * Filters (queue, champion, result, date range) are added in a later P2 slice.
 */
export const matchesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});

export type MatchesQuery = z.infer<typeof matchesQuerySchema>;
