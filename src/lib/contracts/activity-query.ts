import { z } from "zod";
import { isOrderedRange, queueParamSchema, RANGE_ORDER_ISSUE } from "./matches-query";

export const DEFAULT_ACTIVITY_PERIOD = "day";
export const activityPeriodSchema = z.enum(["day", "week"]);
export type ActivityPeriod = z.infer<typeof activityPeriodSchema>;

/**
 * Query for the activity page: bucket size, queue and an inclusive UTC day range, with the same
 * validators and meaning as the match history.
 */
export const activityQuerySchema = z
  .object({
    by: activityPeriodSchema.default(DEFAULT_ACTIVITY_PERIOD),
    queue: queueParamSchema.optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine(isOrderedRange, RANGE_ORDER_ISSUE);

export type ActivityQuery = z.infer<typeof activityQuerySchema>;

/** Serializes a validated query into URL params for links, omitting the default period. */
export function activityLinkParams(query: ActivityQuery): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.by !== DEFAULT_ACTIVITY_PERIOD) params.by = query.by;
  if (query.queue !== undefined) params.queue = String(query.queue);
  if (query.from !== undefined) params.from = query.from;
  if (query.to !== undefined) params.to = query.to;
  return params;
}
