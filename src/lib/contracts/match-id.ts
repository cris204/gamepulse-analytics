import { z } from "zod";

/**
 * Match ID from a URL path segment, e.g. "DEMO_0014" or a Riot ID such as "LA1_1234567890".
 * Letters, digits and underscores only, so a path value is never used as anything but a key.
 */
export const matchIdSchema = z.string().regex(/^[A-Za-z0-9_]{1,64}$/, "Invalid match ID");
