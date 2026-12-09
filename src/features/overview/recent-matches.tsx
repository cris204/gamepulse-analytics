import { EmptyState, Panel } from "@/components/ui/panel";
import type { MatchFact } from "@/lib/contracts/schemas";
import { formatDuration, formatKda, formatUtcDateTime } from "@/lib/format";
import { queueLabel, roleLabel } from "@/lib/game/lol";
import { matchKda, totalCs } from "@/lib/metrics/overview";

function ResultTag({ match }: { match: MatchFact }) {
  if (match.isRemake) {
    return (
      <span className="rounded border border-line px-1.5 py-0.5 text-[11px] font-medium text-muted">
        Remake
      </span>
    );
  }
  if (match.win === null) {
    return <span className="text-[11px] text-muted">Unknown</span>;
  }
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
        match.win ? "bg-win/15 text-win" : "bg-loss/15 text-loss"
      }`}
    >
      {match.win ? "Win" : "Loss"}
    </span>
  );
}

export function RecentMatches({ matches }: { matches: MatchFact[] }) {
  return (
    <Panel
      title="Recent matches"
      description="Newest first. Remakes are listed but excluded from metrics."
    >
      {matches.length === 0 ? (
        <EmptyState title="No matches" message="The dataset contains no matches yet." />
      ) : (
        <ul className="-my-2 divide-y divide-line">
          {matches.map((m) => {
            const cs = totalCs(m);
            return (
              <li key={m.matchId} className="flex items-center gap-3 py-2.5">
                <span
                  className={`h-9 w-1 shrink-0 rounded-full ${
                    m.isRemake || m.win === null ? "bg-line" : m.win ? "bg-win" : "bg-loss"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate text-sm font-medium">{m.championName}</span>
                    <ResultTag match={m} />
                  </div>
                  <p className="truncate text-xs text-muted">
                    {queueLabel(m.queueId)} · {roleLabel(m.role)} ·{" "}
                    <time dateTime={m.startedAt}>{formatUtcDateTime(m.startedAt)}</time>
                  </p>
                </div>
                <div className="text-right text-xs tabular-nums">
                  <p className="text-sm font-medium">
                    {m.kills}/{m.deaths}/{m.assists}
                  </p>
                  <p className="text-muted">
                    {formatKda(matchKda(m), m.deaths)} KDA
                    <span className="hidden sm:inline">
                      {" "}
                      · {cs ?? "—"} CS · {formatDuration(m.durationSec)}
                    </span>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
