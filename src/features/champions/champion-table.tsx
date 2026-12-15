import Link from "next/link";
import { EM_DASH, formatKda, formatNumber, formatPercent } from "@/lib/format";
import type { ChampionStats } from "@/lib/metrics/champions";
import { buildHref } from "@/lib/url";

const COLUMNS = ["Champion", "Games", "Win rate", "KDA", "CS/min", "Gold/min", "Damage/min"];

interface Props {
  champions: ChampionStats[];
  /** Current filters (queue, role); champion links keep them on the match history. */
  params: Record<string, string>;
}

/** KDA over a champion's games: "Perfect" with no deaths, "—" when there are no eligible games. */
function championKda({ metrics }: ChampionStats): string {
  return metrics.matches === 0 ? EM_DASH : formatKda(metrics.kda, metrics.totalDeaths);
}

/** Circle with the champion's initial (Riot icons are not used until their licence is checked). */
function ChampionInitial({ name }: { name: string }) {
  return (
    <span
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line bg-panel-raised text-xs font-semibold"
      aria-hidden="true"
    >
      {name.charAt(0)}
    </span>
  );
}

/** Text badge (not only color) for champions below the minimum sample. */
function LowSampleBadge() {
  return (
    <span
      className="rounded border border-warn/60 px-1.5 text-[10px] uppercase tracking-wide text-warn"
      title="Fewer than 5 eligible games: shown, but never highlighted as best"
    >
      Low sample
    </span>
  );
}

/** Champion name linking to its matches, with the same queue/role filters. */
function ChampionName({ stats, params }: { stats: ChampionStats; params: Record<string, string> }) {
  return (
    <span className="flex items-center gap-2">
      <ChampionInitial name={stats.championName} />
      <Link
        href={buildHref("/matches", params, { championId: stats.championId })}
        className="font-medium hover:text-accent hover:underline"
      >
        {stats.championName}
      </Link>
      {stats.lowSample && <LowSampleBadge />}
    </span>
  );
}

/**
 * Per-champion stats: a table on desktop (md and up) and compact cards on mobile.
 * Metrics follow docs/metrics.md (remakes excluded, rates as ratios of sums).
 */
export function ChampionTable({ champions, params }: Props) {
  return (
    <>
      <ul className="divide-y divide-line md:hidden">
        {champions.map((c) => (
          <li key={c.championId} className="py-3">
            <div className="flex items-center justify-between gap-2">
              <ChampionName stats={c} params={params} />
              <span className="text-sm tabular-nums">{c.metrics.matches} games</span>
            </div>
            <p className="mt-1 text-xs text-muted tabular-nums">
              {formatPercent(c.metrics.winRate)} WR · {championKda(c)} KDA ·{" "}
              {formatNumber(c.metrics.csPerMin)} CS/min
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm tabular-nums">
          <thead className="text-xs text-muted">
            <tr>
              {COLUMNS.map((col, i) => (
                <th
                  key={col}
                  scope="col"
                  className={`px-2 py-2 font-medium ${i > 0 ? "text-right" : ""} ${i > 3 ? "group-data-[details=hidden]:hidden" : ""}`}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {champions.map((c) => (
              <tr key={c.championId} className="border-t border-line">
                <th scope="row" className="px-2 py-2 text-left font-normal">
                  <ChampionName stats={c} params={params} />
                </th>
                <td className="px-2 py-2 text-right">{c.metrics.matches}</td>
                <td className="px-2 py-2 text-right">{formatPercent(c.metrics.winRate)}</td>
                <td className="px-2 py-2 text-right">{championKda(c)}</td>
                <td className="px-2 py-2 text-right group-data-[details=hidden]:hidden">
                  {formatNumber(c.metrics.csPerMin)}
                </td>
                <td className="px-2 py-2 text-right group-data-[details=hidden]:hidden">
                  {formatNumber(c.metrics.goldPerMin, 0)}
                </td>
                <td className="px-2 py-2 text-right group-data-[details=hidden]:hidden">
                  {formatNumber(c.metrics.damagePerMin, 0)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
