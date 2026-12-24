import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Panel } from "@/components/ui/panel";
import { SegmentedLinks } from "@/components/ui/segmented-links";
import { StatCard } from "@/components/ui/stat-card";
import { DateRangeFilter } from "@/features/matches/date-range-filter";
import { clearFiltersHref, countActiveFilters } from "@/features/matches/filter-links";
import { MatchFilters } from "@/features/matches/match-filters";
import { BreakdownTable } from "@/features/performance/breakdown-table";
import { TrendChart } from "@/features/performance/trend-chart";
import {
  DEFAULT_WINDOW,
  performanceLinkParams,
  performanceQuerySchema,
  WINDOW_SIZES,
} from "@/lib/contracts/performance-query";
import { EM_DASH, formatNumber, formatPercent, formatUtcDate } from "@/lib/format";
import { roleLabel } from "@/lib/game/lol";
import type { DurationBand, Streaks, TrendPoint } from "@/lib/metrics/performance";
import { buildHref, flattenParams, type RawSearchParams } from "@/lib/url";
import { getAnalyticsRepository } from "@/services";

export const metadata: Metadata = { title: "Performance" };

const PATHNAME = "/performance";

const DURATION_LABELS: Record<DurationBand, string> = {
  short: "Under 25 min",
  medium: "25 to 35 min",
  long: "35 min or more",
  unknown: "Unknown length",
};

/** Static shell: rendered at build time. Only <PerformanceReport> depends on the URL. */
export default function PerformancePage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Performance</h1>
      <Suspense fallback={<PerformanceSkeleton />}>
        <PerformanceReport searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PerformanceReport({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const parsed = performanceQuerySchema.safeParse(flattenParams(await searchParams));

  if (!parsed.success) {
    return (
      <Panel title="Performance">
        <EmptyState
          title="Invalid parameters"
          message="A window, queue or date value in the URL is not valid."
        />
        <p className="text-center text-sm">
          <Link href={PATHNAME} className="text-accent hover:underline">
            Reset performance
          </Link>
        </p>
      </Panel>
    );
  }

  const query = parsed.data;
  const { overall, trend, streaks, roles, durations } =
    await getAnalyticsRepository().getPerformance(query);
  // Links carry only validated params; unknown URL input is never echoed back.
  const params = performanceLinkParams(query);
  const size = query.window;
  const latest = trend.at(-1)?.window ?? null;

  return (
    <div className="flex flex-col gap-6">
      <Panel
        title="Filters"
        description="Everything below uses only the matches that pass these filters. Remakes are excluded."
      >
        <div className="flex flex-col gap-4">
          <SegmentedLinks
            label="Rolling window"
            options={WINDOW_SIZES.map((n) => ({
              label: `${n} matches`,
              href: buildHref(PATHNAME, params, { window: n === DEFAULT_WINDOW ? undefined : n }),
              active: n === size,
            }))}
          />
          <MatchFilters pathname={PATHNAME} params={params} filters={query} groups={["queue"]} />
          <DateRangeFilter pathname={PATHNAME} params={params} from={query.from} to={query.to} />
        </div>
      </Panel>

      {overall.matches === 0 ? (
        <Panel title="Trends">
          <EmptyState title="No matches" message="No eligible match passes these filters." />
          {countActiveFilters(query) > 0 && (
            <p className="text-center text-sm">
              <Link
                href={clearFiltersHref(PATHNAME, params)}
                className="text-accent hover:underline"
              >
                Clear filters
              </Link>
            </p>
          )}
        </Panel>
      ) : (
        <>
          <section
            aria-label="Performance summary"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <StatCard
              label="Win rate"
              value={formatPercent(overall.winRate)}
              detail={`${overall.wins}W ${overall.losses}L over ${overall.matches} matches`}
            />
            <StatCard
              label={`Last ${size} matches`}
              value={formatPercent(latest?.winRate ?? null)}
              detail={latest ? "Win rate" : `Needs ${size} matches`}
            />
            <StatCard
              label="Current streak"
              value={streakLabel(streaks.current)}
              detail="Up to the latest match"
              definition="Consecutive matches with the same result. Remakes are skipped; an unknown result ends the streak."
            />
            <StatCard
              label="Longest streaks"
              value={`${streaks.longestWin}W / ${streaks.longestLoss}L`}
              detail="Most wins and losses in a row"
            />
          </section>

          {latest === null ? (
            <Panel title="Trends">
              <EmptyState
                title="Not enough matches"
                message={`A window of ${size} needs at least ${size} matches; these filters leave ${trend.length}. Try a smaller window.`}
              />
            </Panel>
          ) : (
            <>
              <Panel
                title="Rolling win rate"
                description={`Wins in the last ${size} matches, updated after each match. The line starts at match #${size}, the first full window.`}
              >
                <TrendChart data={trend} metric="winRate" windowSize={size} />
              </Panel>
              <Panel
                title="Rolling KDA"
                description={`(Kills + assists) / deaths over the last ${size} matches. A gap is a window without deaths.`}
              >
                <TrendChart data={trend} metric="kda" windowSize={size} />
              </Panel>
              <Panel title="Trend data">
                <TrendTable trend={trend} />
              </Panel>
            </>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel
              title="By role"
              description="Unknown groups matches without a lane role, such as ARAM."
              className="min-w-0"
            >
              <BreakdownTable
                caption="Performance by role"
                heading="Role"
                groups={roles}
                labelOf={roleLabel}
              />
            </Panel>
            <Panel
              title="By match length"
              description="Describes past matches; it does not show that length causes wins."
              className="min-w-0"
            >
              <BreakdownTable
                caption="Performance by match length"
                heading="Length"
                groups={durations}
                labelOf={(band) => DURATION_LABELS[band]}
              />
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}

function streakLabel(current: Streaks["current"]): string {
  if (current === null) return EM_DASH;
  const { result, length } = current;
  const noun =
    result === "win" ? (length === 1 ? "win" : "wins") : length === 1 ? "loss" : "losses";
  return `${length} ${noun}`;
}

/** Text equivalent of the trend charts, newest first. */
function TrendTable({ trend }: { trend: TrendPoint[] }) {
  const rows = trend.flatMap((point) => (point.window ? [{ ...point, window: point.window }] : []));
  return (
    <details>
      <summary className="cursor-pointer text-xs text-muted hover:text-ink">
        View {rows.length} {rows.length === 1 ? "window" : "windows"}
      </summary>
      <div className="mt-2 max-h-80 overflow-auto">
        <table className="w-full text-left text-xs tabular-nums">
          <caption className="sr-only">Rolling win rate and KDA, newest match first</caption>
          <thead className="text-muted">
            <tr>
              {["Match", "Date (UTC)", "Win rate", "KDA"].map((header) => (
                <th key={header} scope="col" className="py-1 pr-4 font-medium">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.reverse().map((row) => (
              <tr key={row.matchId} className="border-t border-line">
                <th scope="row" className="py-1 pr-4 font-normal">
                  #{row.matchNumber}
                </th>
                <td className="py-1 pr-4">{formatUtcDate(row.startedAt)}</td>
                <td className="py-1 pr-4">{formatPercent(row.window.winRate)}</td>
                <td className="py-1 pr-4">
                  {row.window.kda === null ? "Perfect" : formatNumber(row.window.kda, 2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

function PerformanceSkeleton() {
  return (
    <div
      className="h-96 animate-pulse rounded-xl border border-line bg-panel"
      role="status"
      aria-label="Loading performance"
    />
  );
}
