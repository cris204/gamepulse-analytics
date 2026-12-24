import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, Panel } from "@/components/ui/panel";
import { StatCard } from "@/components/ui/stat-card";
import { ActivityTable } from "@/features/activity/activity-table";
import { PlaytimeChart } from "@/features/activity/playtime-chart";
import { DateRangeFilter } from "@/features/matches/date-range-filter";
import { clearFiltersHref, countActiveFilters } from "@/features/matches/filter-links";
import { MatchFilters } from "@/features/matches/match-filters";
import { DailyActivityChart } from "@/features/overview/daily-activity-chart";
import {
  activityLinkParams,
  activityQuerySchema,
  DEFAULT_ACTIVITY_PERIOD,
  type ActivityPeriod,
} from "@/lib/contracts/activity-query";
import { EM_DASH, formatPlaytime, formatUtcDate } from "@/lib/format";
import { buildHref, flattenParams, type RawSearchParams } from "@/lib/url";
import { getAnalyticsRepository } from "@/services";

export const metadata: Metadata = { title: "Activity" };

const PATHNAME = "/activity";

const PERIODS: { value: ActivityPeriod; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
];

/** Static shell: rendered at build time. Only <ActivityReport> depends on the URL. */
export default function ActivityPage({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Activity</h1>
      <Suspense fallback={<ActivitySkeleton />}>
        <ActivityReport searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ActivityReport({ searchParams }: { searchParams: Promise<RawSearchParams> }) {
  const parsed = activityQuerySchema.safeParse(flattenParams(await searchParams));

  if (!parsed.success) {
    return (
      <Panel title="Activity">
        <EmptyState
          title="Invalid parameters"
          message="A period, queue or date value in the URL is not valid."
        />
        <p className="text-center text-sm">
          <Link href={PATHNAME} className="text-accent hover:underline">
            Reset activity
          </Link>
        </p>
      </Panel>
    );
  }

  const query = parsed.data;
  const { buckets, summary, range, datasetRange, matchesWithoutDuration } =
    await getAnalyticsRepository().getActivity(query);
  // Links carry only validated params; unknown URL input is never echoed back.
  const params = activityLinkParams(query);
  const filtered = countActiveFilters(query) > 0;
  const { by } = query;

  const datasetLabel = `${formatUtcDate(datasetRange.from)} – ${formatUtcDate(datasetRange.to)}`;
  // Days outside the dataset are unavailable; say so instead of drawing them as zero.
  const clipped =
    range !== null &&
    ((query.from !== undefined && query.from < range.from) ||
      (query.to !== undefined && query.to > range.to));

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Filters" description="All dates and weeks are in UTC. Weeks start on Monday.">
        <div className="flex flex-col gap-4">
          <PeriodToggle by={by} params={params} />
          <MatchFilters pathname={PATHNAME} params={params} filters={query} groups={["queue"]} />
          <DateRangeFilter pathname={PATHNAME} params={params} from={query.from} to={query.to} />
        </div>
      </Panel>

      {range === null ? (
        <Panel title="Games">
          <EmptyState
            title="No data for these dates"
            message={`The dataset only covers ${datasetLabel}. Other days are unavailable, not days without games.`}
          />
          <ClearFilters params={params} />
        </Panel>
      ) : summary.matches === 0 ? (
        <Panel title="Games">
          <EmptyState
            title="No matches"
            message="No match counted toward activity in this period. Remakes are excluded."
          />
          {filtered && <ClearFilters params={params} />}
        </Panel>
      ) : (
        <>
          {clipped && (
            <p className="text-xs text-warn">
              The dataset only covers {datasetLabel}. Days outside it are unavailable and are not
              shown.
            </p>
          )}
          <section
            aria-label="Activity summary"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
          >
            <StatCard label="Matches" value={String(summary.matches)} detail="Remakes excluded" />
            <StatCard
              label="Playtime"
              value={formatPlaytime(summary.playtimeSec)}
              detail={
                matchesWithoutDuration > 0
                  ? `Excludes ${matchesWithoutDuration} with unknown duration`
                  : undefined
              }
              definition="Sum of match durations, not time spent logged in or in queue."
            />
            <StatCard
              label="Active days"
              value={`${summary.activeDays} of ${summary.days}`}
              detail="Days with at least one match"
            />
            <StatCard
              label="Busiest day"
              value={summary.busiestDay ? formatUtcDate(summary.busiestDay.date) : EM_DASH}
              detail={
                summary.busiestDay
                  ? `${summary.busiestDay.matches} ${summary.busiestDay.matches === 1 ? "match" : "matches"}`
                  : undefined
              }
              definition="Day with the most matches; the earliest one on a tie."
            />
          </section>

          <Panel
            title={`Games per ${by}`}
            description={`${formatUtcDate(range.from)} – ${formatUtcDate(range.to)}. ${
              by === "week"
                ? "The first and last week may be partial."
                : "Days without matches are shown as zero."
            }`}
          >
            <DailyActivityChart data={buckets} by={by} />
          </Panel>
          <Panel title={`Playtime per ${by}`} description="Sum of match durations.">
            <PlaytimeChart data={buckets} by={by} />
          </Panel>
          <Panel title="Data table">
            <details open={by === "week"}>
              <summary className="mb-2 cursor-pointer text-xs text-muted hover:text-ink">
                {buckets.length} {by === "week" ? "weeks" : "days"}
              </summary>
              <ActivityTable buckets={buckets} by={by} />
            </details>
          </Panel>
        </>
      )}
    </div>
  );
}

function PeriodToggle({ by, params }: { by: ActivityPeriod; params: Record<string, string> }) {
  return (
    <div role="group" aria-label="Group by">
      <p className="mb-1 text-xs text-muted">Group by</p>
      <ul className="flex gap-1">
        {PERIODS.map(({ value, label }) => (
          <li key={value}>
            <Link
              href={buildHref(PATHNAME, params, {
                by: value === DEFAULT_ACTIVITY_PERIOD ? undefined : value,
              })}
              aria-current={by === value ? "true" : undefined}
              className={`inline-block rounded-md border px-2.5 py-1 text-xs ${
                by === value
                  ? "border-accent bg-panel-raised font-semibold text-ink"
                  : "border-line text-muted hover:text-ink"
              }`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ClearFilters({ params }: { params: Record<string, string> }) {
  return (
    <p className="text-center text-sm">
      <Link href={clearFiltersHref(PATHNAME, params)} className="text-accent hover:underline">
        Clear filters
      </Link>
    </p>
  );
}

function ActivitySkeleton() {
  return (
    <div
      className="h-96 animate-pulse rounded-xl border border-line bg-panel"
      role="status"
      aria-label="Loading activity"
    />
  );
}
