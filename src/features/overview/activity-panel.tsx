import { Panel } from "@/components/ui/panel";
import { ActivityTable } from "@/features/activity/activity-table";
import { formatUtcDate } from "@/lib/format";
import {
  summarizeActivity,
  toWeeklyActivity,
  type DailyActivityBucket,
} from "@/lib/metrics/activity";
import { DailyActivityChart } from "./daily-activity-chart";

export function ActivityPanel({
  daily,
  rangeStart,
  rangeEnd,
}: {
  daily: DailyActivityBucket[];
  rangeStart: string;
  rangeEnd: string;
}) {
  const { activeDays, busiestDay: busiest } = summarizeActivity(daily);
  const lastInclusiveDay = new Date(Date.parse(rangeEnd) - 1).toISOString();

  return (
    <Panel
      title="Daily activity"
      description={`Eligible matches per UTC day, ${formatUtcDate(rangeStart)} – ${formatUtcDate(lastInclusiveDay)}`}
    >
      <DailyActivityChart data={daily} />
      <p className="mt-3 text-xs text-muted">
        Played on {activeDays} of {daily.length} days
        {busiest && `; busiest day ${formatUtcDate(busiest.date)} with ${busiest.matches} matches`}.
        Days without matches are shown as zero.
      </p>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted hover:text-ink">
          View weekly data table
        </summary>
        <div className="mt-2">
          <ActivityTable buckets={toWeeklyActivity(daily)} by="week" />
        </div>
      </details>
    </Panel>
  );
}
