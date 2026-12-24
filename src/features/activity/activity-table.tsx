import type { ActivityPeriod } from "@/lib/contracts/activity-query";
import { formatPlaytime, formatUtcDate } from "@/lib/format";
import type { DailyActivityBucket } from "@/lib/metrics/activity";

const HEADERS = ["Matches", "Wins", "Losses", "Playtime"];

/** Text equivalent of the activity charts. */
export function ActivityTable({
  buckets,
  by,
}: {
  buckets: DailyActivityBucket[];
  by: ActivityPeriod;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs tabular-nums">
        <caption className="sr-only">
          {by === "week" ? "Weekly activity (weeks start Monday, UTC)" : "Daily activity (UTC)"}
        </caption>
        <thead className="text-muted">
          <tr>
            <th scope="col" className="py-1 pr-4 font-medium">
              {by === "week" ? "Week of" : "Day"}
            </th>
            {HEADERS.map((header) => (
              <th key={header} scope="col" className="py-1 pr-4 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {buckets.map((b) => (
            <tr key={b.date} className="border-t border-line">
              <th scope="row" className="py-1 pr-4 font-normal">
                {formatUtcDate(b.date)}
              </th>
              <td className="py-1 pr-4">{b.matches}</td>
              <td className="py-1 pr-4">{b.wins}</td>
              <td className="py-1 pr-4">{b.losses}</td>
              <td className="py-1 pr-4">{formatPlaytime(b.playtimeSec)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
