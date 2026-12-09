import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import type { MatchFact } from "@/lib/contracts/schemas";
import { ResultTag } from "@/components/ui/result-tag";
import { formatDuration, formatUtcDateTime, kdaLabel } from "@/lib/format";
import { queueLabel, roleLabel } from "@/lib/game/lol";
import { totalCs } from "@/lib/metrics/overview";
import type { Dir, Sort } from "@/lib/contracts/matches-query";
import { ariaSort, sortHref } from "./sort-links";

interface Column {
  label: string;
  /** Present only for sortable columns. */
  sort?: Sort;
}

const COLUMNS: Column[] = [
  { label: "Date", sort: "date" },
  { label: "Queue" },
  { label: "Champion" },
  { label: "Role" },
  { label: "Result" },
  { label: "K/D/A" },
  { label: "KDA", sort: "kda" },
  { label: "CS" },
  { label: "Duration" },
];

const SORTABLE_COLUMNS = COLUMNS.filter((c): c is Column & { sort: Sort } => c.sort !== undefined);

interface SortState {
  pathname: string;
  /** Current validated, non-default URL params, kept when the order changes. */
  params: Record<string, string>;
  sort: Sort;
  dir: Dir;
}

/** Link that applies the header click rule; shows the active direction with an arrow. */
function SortLink({ label, column, state }: { label: string; column: Sort; state: SortState }) {
  const active = state.sort === column;
  const Icon = !active ? ArrowUpDown : state.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <Link
      href={sortHref(state.pathname, state.params, state, column)}
      className={`inline-flex items-center gap-1 hover:text-ink ${active ? "text-ink" : ""}`}
    >
      {label}
      <Icon className={`h-3.5 w-3.5 ${active ? "text-accent" : ""}`} aria-hidden="true" />
    </Link>
  );
}

/**
 * Match history: a table on desktop (md and up) and compact cards on mobile.
 * Date and KDA are sortable through links; remakes are listed with a label and
 * missing values render as "—".
 */
export function MatchTable({
  matches,
  pathname,
  params,
  sort,
  dir,
}: SortState & { matches: MatchFact[] }) {
  const state: SortState = { pathname, params, sort, dir };
  return (
    <>
      <nav
        aria-label="Sort matches"
        className="flex items-center gap-4 text-xs text-muted md:hidden"
      >
        <span>Sort by</span>
        {SORTABLE_COLUMNS.map((c) => (
          <SortLink key={c.sort} label={c.label} column={c.sort} state={state} />
        ))}
      </nav>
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
                <th
                  key={col.label}
                  scope="col"
                  className="px-2 py-2 font-medium"
                  aria-sort={col.sort ? ariaSort(state, col.sort) : undefined}
                >
                  {col.sort ? (
                    <SortLink label={col.label} column={col.sort} state={state} />
                  ) : (
                    col.label
                  )}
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
