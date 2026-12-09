import type { MatchFact } from "@/lib/contracts/schemas";
import { ResultTag } from "@/components/ui/result-tag";
import { formatDuration, formatUtcDateTime, kdaLabel } from "@/lib/format";
import { queueLabel, roleLabel } from "@/lib/game/lol";
import { totalCs } from "@/lib/metrics/overview";

const COLUMNS = ["Date", "Queue", "Champion", "Role", "Result", "K/D/A", "KDA", "CS", "Duration"];

/**
 * Match history: a table on desktop (md and up) and compact cards on mobile.
 * Remakes are listed with a label; missing values render as "—".
 */
export function MatchTable({ matches }: { matches: MatchFact[] }) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {matches.map((m) => (
          <li key={m.matchId} className="py-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-medium">{m.championName}</span>
                <ResultTag match={m} />
              </div>
              <span className="text-sm font-medium tabular-nums">
                {m.kills}/{m.deaths}/{m.assists}
              </span>
            </div>

            <p className="mt-1 text-xs text-muted">
              {queueLabel(m.queueId)} · {roleLabel(m.role)} ·{" "}
              <time dateTime={m.startedAt}>{formatUtcDateTime(m.startedAt)}</time>
            </p>

            <p className="mt-0.5 text-xs text-muted tabular-nums">
              {kdaLabel(m)} KDA · {totalCs(m) ?? "—"} CS · {formatDuration(m.durationSec)}
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs text-muted">
            <tr>
              {COLUMNS.map((col) => (
                <th key={col} scope="col" className="px-2 py-2 font-medium">
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matches.map((m) => (
              <tr key={m.matchId} className="border-t border-line">
                <td className="px-2 py-2 whitespace-nowrap">
                  <time dateTime={m.startedAt}>{formatUtcDateTime(m.startedAt)}</time>
                </td>
                <td className="px-2 py-2">{queueLabel(m.queueId)}</td>
                <td className="px-2 py-2">{m.championName}</td>
                <td className="px-2 py-2">{roleLabel(m.role)}</td>
                <td className="px-2 py-2">
                  <ResultTag match={m} />
                </td>
                <td className="px-2 py-2">
                  {m.kills}/{m.deaths}/{m.assists}
                </td>
                <td className="px-2 py-2">{kdaLabel(m)}</td>
                <td className="px-2 py-2">{totalCs(m) ?? "—"}</td>
                <td className="px-2 py-2">{formatDuration(m.durationSec)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
