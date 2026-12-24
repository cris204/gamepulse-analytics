import manifestJson from "../../data/demo/manifest.json";
import matchFactsJson from "../../data/demo/match-facts.json";
import playerJson from "../../data/demo/player.json";
import {
  manifestSchema,
  matchFactsSchema,
  playerSchema,
  type MatchFact,
} from "@/lib/contracts/schemas";
import type { ActivityQuery } from "@/lib/contracts/activity-query";
import type { ChampionsQuery } from "@/lib/contracts/champions-query";
import type { PerformanceQuery } from "@/lib/contracts/performance-query";
import {
  computeActivityForDays,
  computeDailyActivity,
  coveredRange,
  datasetDays,
  summarizeActivity,
  toWeeklyActivity,
} from "@/lib/metrics/activity";
import { computeChampionStats } from "@/lib/metrics/champions";
import { computeMatchDetailMetrics } from "@/lib/metrics/match-detail";
import { computeOverview, isEligible, matchKda } from "@/lib/metrics/overview";
import {
  computeDurationPerformance,
  computeRolePerformance,
  computeStreaks,
  computeTrend,
} from "@/lib/metrics/performance";
import type { Dir, MatchFilters, MatchesQuery, Sort } from "@/lib/contracts/matches-query";
import type {
  ActivityResult,
  AnalyticsRepository,
  ChampionOption,
  ChampionsResult,
  DatasetMeta,
  MatchDetail,
  MatchPage,
  Overview,
  PerformanceResult,
} from "./analytics-repository";

/** Newest first; match ID breaks ties so ordering is stable. */
export function sortByRecency(facts: MatchFact[]): MatchFact[] {
  return [...facts].sort((a, b) =>
    a.startedAt === b.startedAt
      ? b.matchId.localeCompare(a.matchId)
      : b.startedAt.localeCompare(a.startedAt),
  );
}

/** Compares two numbers without subtraction, so Infinity vs Infinity is a tie (0), not NaN. */
function compareNumbers(x: number, y: number): number {
  return x < y ? -1 : x > y ? 1 : 0;
}

/** KDA used for sorting eligible matches: Perfect (zero deaths) ranks above every number. */
function kdaSortValue(match: MatchFact): number {
  return matchKda(match) ?? Infinity;
}

/** Newest first, then matchId: a total order that never depends on the sort direction. */
function compareRecency(a: MatchFact, b: MatchFact): number {
  return a.startedAt === b.startedAt
    ? b.matchId.localeCompare(a.matchId)
    : b.startedAt.localeCompare(a.startedAt);
}

/**
 * Match history order:
 * 1. (KDA only) eligible matches before ineligible ones, in both directions;
 * 2. the sort value, in the requested direction;
 * 3. tie-break: most recent first, then matchId.
 */
export function compareMatches(a: MatchFact, b: MatchFact, sort: Sort, dir: Dir): number {
  if (sort === "kda") {
    const groupDiff = (isEligible(a) ? 0 : 1) - (isEligible(b) ? 0 : 1);
    if (groupDiff !== 0) return groupDiff;
  }

  const valueDiff =
    sort === "date"
      ? a.startedAt.localeCompare(b.startedAt)
      : compareNumbers(kdaSortValue(a), kdaSortValue(b));
  if (valueDiff !== 0) return dir === "asc" ? valueDiff : -valueDiff;

  return compareRecency(a, b);
}

/**
 * Whether a match passes every active filter (an undefined filter accepts everything).
 * A result filter only matches eligible matches, so remakes never count as a loss.
 */
export function matchesFilters(match: MatchFact, filters: MatchFilters): boolean {
  if (filters.queue !== undefined && match.queueId !== filters.queue) return false;
  if (filters.role !== undefined && match.role !== filters.role) return false;
  if (filters.result !== undefined) {
    if (!isEligible(match)) return false;
    if (match.win !== (filters.result === "win")) return false;
  }
  if (filters.from !== undefined && match.startedAt.slice(0, 10) < filters.from) return false;
  if (filters.to !== undefined && match.startedAt.slice(0, 10) > filters.to) return false;
  if (filters.championId !== undefined && match.championId !== filters.championId) return false;
  return true;
}

/** Distinct champions in the facts, with match counts, sorted by name. */
export function championOptions(facts: MatchFact[]): ChampionOption[] {
  const byId = new Map<number, ChampionOption>();
  for (const fact of facts) {
    const option = byId.get(fact.championId);
    if (option) option.matches += 1;
    else
      byId.set(fact.championId, {
        championId: fact.championId,
        championName: fact.championName,
        matches: 1,
      });
  }
  return [...byId.values()].sort((a, b) => a.championName.localeCompare(b.championName, "en"));
}

export function createDemoRepository(): AnalyticsRepository {
  // Validate once at module boundary; invalid fixtures fail loudly instead of rendering wrong numbers.
  const manifest = manifestSchema.parse(manifestJson);
  if (manifest.mode !== "demo" || manifest.provenance !== "synthetic") {
    throw new Error("Demo repository requires a synthetic demo manifest");
  }
  const player = playerSchema.parse(playerJson);
  const facts = matchFactsSchema.parse(matchFactsJson);
  const factsById = new Map(facts.map((fact) => [fact.matchId, fact]));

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
        recentMatches: [...facts].sort(compareRecency).slice(0, recentLimit),
        dailyActivity: computeDailyActivity(facts, manifest.rangeStart, manifest.rangeEnd),
        meta,
      };
    },
    async getMatches(query: MatchesQuery): Promise<MatchPage> {
      const { page, pageSize, sort, dir } = query;
      // Filter, then sort, then paginate: total and totalPages describe the filtered set.
      const sorted = facts
        .filter((m) => matchesFilters(m, query))
        .sort((a, b) => compareMatches(a, b, sort, dir));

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
    async getFilterOptions() {
      return { champions: championOptions(facts) };
    },
    async getChampions(query: ChampionsQuery): Promise<ChampionsResult> {
      // Same filter rule as the match history, so both pages agree on which matches count.
      const inScope = facts.filter((m) => matchesFilters(m, query));
      return {
        champions: computeChampionStats(inScope),
        matchesInScope: inScope.length,
        meta,
      };
    },
    async getActivity(query: ActivityQuery): Promise<ActivityResult> {
      const datasetRange = datasetDays(manifest.rangeStart, manifest.rangeEnd);
      const range = coveredRange(query, datasetRange);
      const inScope = facts.filter((m) => matchesFilters(m, query));
      const daily = range === null ? [] : computeActivityForDays(inScope, range);
      const { matches, rateSampleMatches } = computeOverview(inScope);
      return {
        buckets: query.by === "week" ? toWeeklyActivity(daily) : daily,
        summary: summarizeActivity(daily),
        matchesWithoutDuration: matches - rateSampleMatches,
        range,
        datasetRange,
        meta,
      };
    },
    async getPerformance(query: PerformanceQuery): Promise<PerformanceResult> {
      const inScope = facts.filter((m) => matchesFilters(m, query));
      return {
        overall: computeOverview(inScope),
        trend: computeTrend(inScope, query.window),
        streaks: computeStreaks(inScope),
        roles: computeRolePerformance(inScope),
        durations: computeDurationPerformance(inScope),
        meta,
      };
    },
    async getMatch(matchId: string): Promise<MatchDetail | null> {
      const match = factsById.get(matchId);
      if (match === undefined) return null;
      return {
        match,
        metrics: computeMatchDetailMetrics(match),
        // Synthetic facts hold only the owner's row: no other participants, no timeline.
        availability: { scoreboard: false, timeline: false },
        meta,
      };
    },
  };
}
