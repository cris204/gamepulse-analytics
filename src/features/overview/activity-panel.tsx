import { Panel } from "@/components/ui/panel";
import { formatPlaytime, formatUtcDate } from "@/lib/format";
import { toWeeklyActivity, type DailyActivityBucket } from "@/lib/metrics/activity";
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
  const activeDays = daily.filter((d) => d.matches > 0).length;
  const busiest = daily.reduce<DailyActivityBucket | null>(
    (best, d) => (d.matches > (best?.matches ?? 0) ? d : best),
    null,
  );
  const weeks = toWeeklyActivity(daily);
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
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left tabular-nums">
            <caption className="sr-only">Weekly activity (weeks start Monday, UTC)</caption>
            <thead className="text-muted">
              <tr>
                <th scope="col" className="py-1 pr-4 font-medium">
                  Week of
                </th>
                <th scope="col" className="py-1 pr-4 font-medium">
                  Matches
                </th>
                <th scope="col" className="py-1 pr-4 font-medium">
                  Wins
                </th>
                <th scope="col" className="py-1 pr-4 font-medium">
                  Losses
                </th>
                <th scope="col" className="py-1 font-medium">
                  Playtime
                </th>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={w.date} className="border-t border-line">
                  <td className="py-1 pr-4">{formatUtcDate(w.date)}</td>
                  <td className="py-1 pr-4">{w.matches}</td>
                  <td className="py-1 pr-4">{w.wins}</td>
                  <td className="py-1 pr-4">{w.losses}</td>
                  <td className="py-1">{formatPlaytime(w.playtimeSec)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Panel>
  );
}
