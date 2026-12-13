import { z } from "zod";
import { queueParamSchema, roleFilterSchema } from "./matches-query";

/**
 * Query for the champions page. Only queue and role filter it: a result filter would make every
 * win rate 100% or 0%, and a champion filter makes no sense on a list of champions.
 * Reuses the match history validators so both pages accept exactly the same values.
 */
export const championsQuerySchema = z.object({
  queue: queueParamSchema.optional(),
  role: roleFilterSchema.optional(),
});

export type ChampionsQuery = z.infer<typeof championsQuerySchema>;
