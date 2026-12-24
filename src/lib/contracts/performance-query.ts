import { z } from "zod";
import { isOrderedRange, queueParamSchema, RANGE_ORDER_ISSUE } from "./matches-query";

/** Rolling window sizes on offer; a fixed list keeps the parameter bounded. */
export const WINDOW_SIZES = [5, 10, 20] as const;
export const DEFAULT_WINDOW = 10;

const windowParamSchema = z
  .enum(WINDOW_SIZES.map(String), `Window must be one of: ${WINDOW_SIZES.join(", ")}`)
  .transform(Number);

/**
 * Query for the performance page: rolling window, queue and an inclusive UTC day range. Filters
 * apply first, so windows and streaks run over consecutive matches in scope.
 */
export const performanceQuerySchema = z
  .object({
    window: windowParamSchema.default(DEFAULT_WINDOW),
    queue: queueParamSchema.optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
  })
  .refine(isOrderedRange, RANGE_ORDER_ISSUE);

export type PerformanceQuery = z.infer<typeof performanceQuerySchema>;

/** Serializes a validated query into URL params for links, omitting the default window. */
export function performanceLinkParams(query: PerformanceQuery): Record<string, string> {
  const params: Record<string, string> = {};
  if (query.window !== DEFAULT_WINDOW) params.window = String(query.window);
  if (query.queue !== undefined) params.queue = String(query.queue);
  if (query.from !== undefined) params.from = query.from;
  if (query.to !== undefined) params.to = query.to;
  return params;
}
