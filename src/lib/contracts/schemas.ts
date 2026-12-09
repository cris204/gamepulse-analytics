import { z } from "zod";

/** Export contract versions this app understands. Unknown versions are rejected. */
export const SUPPORTED_SCHEMA_VERSIONS = ["1.0.0"] as const;

export const dataModeSchema = z.enum(["demo", "private"]);
export type DataMode = z.infer<typeof dataModeSchema>;

export const roleSchema = z.enum(["TOP", "JUNGLE", "MIDDLE", "BOTTOM", "UTILITY", "UNKNOWN"]);
export type Role = z.infer<typeof roleSchema>;

const nonNegativeInt = z.number().int().nonnegative();
const isoUtc = z.iso.datetime({ offset: false });

export const manifestSchema = z.object({
  schemaVersion: z.enum(SUPPORTED_SCHEMA_VERSIONS),
  metricVersion: z.string().min(1),
  mode: dataModeSchema,
  provenance: z.enum(["synthetic", "riot-api"]),
  generator: z.string().optional(),
  seed: z.number().int().optional(),
  runId: z.string().optional(),
  generatedAt: isoUtc,
  sourceMaxMatchAt: isoUtc.nullable(),
  rangeStart: isoUtc,
  rangeEnd: isoUtc,
  files: z.array(
    z.object({
      name: z.string().min(1),
      rows: nonNegativeInt,
      sha256: z.string().regex(/^[a-f0-9]{64}$/),
    }),
  ),
});
export type Manifest = z.infer<typeof manifestSchema>;

export const rankSnapshotSchema = z.object({
  queueId: nonNegativeInt,
  tier: z.string().min(1),
  division: z.string().nullable(),
  leaguePoints: nonNegativeInt,
  wins: nonNegativeInt,
  losses: nonNegativeInt,
  observedAt: isoUtc,
});
export type RankSnapshot = z.infer<typeof rankSnapshotSchema>;

export const playerSchema = z.object({
  playerId: z.string().min(1),
  displayName: z.string().min(1),
  tagLine: z.string().min(1),
  platform: z.string().min(1),
  summonerLevel: nonNegativeInt.nullable(),
  profileIconId: nonNegativeInt.nullable(),
  rank: rankSnapshotSchema.nullable(),
});
export type Player = z.infer<typeof playerSchema>;

/**
 * One row per owner and match (Gold `player_match_facts`).
 * `null` means unavailable, never zero.
 */
export const matchFactSchema = z.object({
  matchId: z.string().min(1),
  startedAt: isoUtc,
  durationSec: z.number().int().nullable(),
  queueId: nonNegativeInt,
  championId: nonNegativeInt,
  championName: z.string().min(1),
  role: roleSchema,
  win: z.boolean().nullable(),
  isRemake: z.boolean(),
  kills: nonNegativeInt,
  deaths: nonNegativeInt,
  assists: nonNegativeInt,
  laneMinions: nonNegativeInt.nullable(),
  neutralMinions: nonNegativeInt.nullable(),
  goldEarned: nonNegativeInt.nullable(),
  damageToChampions: nonNegativeInt.nullable(),
  teamKills: nonNegativeInt.nullable(),
});
export type MatchFact = z.infer<typeof matchFactSchema>;

export const matchFactsSchema = z
  .array(matchFactSchema)
  .refine((rows) => new Set(rows.map((r) => r.matchId)).size === rows.length, {
    message: "matchId must be unique",
  });
