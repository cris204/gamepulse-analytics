import manifestJson from "../../data/demo/manifest.json";
import matchFactsJson from "../../data/demo/match-facts.json";
import playerJson from "../../data/demo/player.json";
import {
  manifestSchema,
  matchFactsSchema,
  playerSchema,
  type MatchFact,
} from "@/lib/contracts/schemas";
import { computeDailyActivity } from "@/lib/metrics/activity";
import { computeOverview } from "@/lib/metrics/overview";
import type { MatchesQuery } from "@/lib/contracts/matches-query";
import type { AnalyticsRepository, DatasetMeta, MatchPage, Overview } from "./analytics-repository";

/** Newest first; match ID breaks ties so ordering is stable. */
export function sortByRecency(facts: MatchFact[]): MatchFact[] {
  return [...facts].sort((a, b) =>
    a.startedAt === b.startedAt
      ? b.matchId.localeCompare(a.matchId)
      : b.startedAt.localeCompare(a.startedAt),
  );
}

export function createDemoRepository(): AnalyticsRepository {
  // Validate once at module boundary; invalid fixtures fail loudly instead of rendering wrong numbers.
  const manifest = manifestSchema.parse(manifestJson);
  if (manifest.mode !== "demo" || manifest.provenance !== "synthetic") {
    throw new Error("Demo repository requires a synthetic demo manifest");
  }
  const player = playerSchema.parse(playerJson);
  const facts = matchFactsSchema.parse(matchFactsJson);

  const meta: DatasetMeta = {
    mode: manifest.mode,
    provenance: manifest.provenance,
    schemaVersion: manifest.schemaVersion,
    metricVersion: manifest.metricVersion,
    generatedAt: manifest.generatedAt,
    sourceMaxMatchAt: manifest.sourceMaxMatchAt,
    rangeStart: manifest.rangeStart,
    rangeEnd: manifest.rangeEnd,
    totalMatchRows: facts.length,
  };

  return {
    async getMeta() {
      return meta;
    },
    async getPlayer() {
      return player;
    },
    async getOverview({ recentLimit = 8 } = {}): Promise<Overview> {
      return {
        metrics: computeOverview(facts),
        recentMatches: sortByRecency(facts).slice(0, recentLimit),
        dailyActivity: computeDailyActivity(facts, manifest.rangeStart, manifest.rangeEnd),
        meta,
      };
    },
    async getMatches({ page, pageSize }: MatchesQuery): Promise<MatchPage> {
      const sorted = sortByRecency(facts);
      const start = (page - 1) * pageSize;
      return {
        items: sorted.slice(start, start + pageSize),
        page,
        pageSize,
        total: sorted.length,
        totalPages: Math.max(1, Math.ceil(sorted.length / pageSize)),
        meta,
      };
    },
  };
}
