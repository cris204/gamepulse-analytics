import type { MatchFact } from "@/lib/contracts/schemas";

/**
 * Match history table.
 *
 * TODO(owner): build this component. Requirements:
 * - Desktop (md and up): a <table> with columns Date, Queue, Champion, Role, Result, K/D/A,
 *   KDA, CS, Duration. Use <th scope="col"> headers.
 * - Mobile (below md): one compact card per match instead of the table.
 * - Missing values (null) render as "—". Zero-death KDA renders as "Perfect".
 * - Remakes are shown with a "Remake" label (they are listed, but excluded from metrics).
 * - Numbers use `tabular-nums`. Dates are UTC.
 *
 * Helpers that already exist (reuse them, don't recompute metrics here):
 * - @/lib/format: formatUtcDateTime, formatDuration, formatKda
 * - @/lib/game/lol: queueLabel, roleLabel
 * - @/lib/metrics/overview: matchKda, totalCs
 * - The Win/Loss/Remake badge is `ResultTag` inside src/features/overview/recent-matches.tsx;
 *   move it to src/components/ui/ so both pages can share it.
 */
export function MatchTable({ matches }: { matches: MatchFact[] }) {
  // Placeholder so the page renders while the real table is built.
  return (
    <ul className="space-y-1 text-sm">
      {matches.map((m) => (
        <li key={m.matchId}>
          {m.matchId} · {m.championName}
        </li>
      ))}
    </ul>
  );
}
