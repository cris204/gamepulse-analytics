import { Clock, Coins, Crosshair, Percent, Swords, Trophy } from "lucide-react";
import { StatCard } from "@/components/ui/stat-card";
import { ActivityPanel } from "@/features/overview/activity-panel";
import { ProfileCard } from "@/features/overview/profile-card";
import { RecentMatches } from "@/features/overview/recent-matches";
import {
  formatKda,
  formatNumber,
  formatPercent,
  formatPlaytime,
  formatUtcDate,
  formatUtcDateTime,
} from "@/lib/format";
import { getAnalyticsRepository } from "@/services";

export default async function OverviewPage() {
  const repo = getAnalyticsRepository();
  const [player, overview] = await Promise.all([repo.getPlayer(), repo.getOverview()]);
  const { metrics: m, meta } = overview;
  const rateNote =
    m.rateSampleMatches < m.matches
      ? `${m.rateSampleMatches} of ${m.matches} matches have a valid duration`
      : `Across ${m.matches} matches`;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <ProfileCard player={player} />

      <section aria-labelledby="kpi-heading">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="kpi-heading" className="text-sm font-semibold">
            Performance summary
          </h2>
          <p className="text-xs text-muted">
            All ingested matches · {formatUtcDate(meta.rangeStart)} to{" "}
            {formatUtcDate(new Date(Date.parse(meta.rangeEnd) - 1).toISOString())} · all queues
            {m.excludedMatches > 0 && ` · ${m.excludedMatches} excluded (remake/unknown result)`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <StatCard
            label="Matches"
            value={String(m.matches)}
            detail={`${m.wins}W ${m.losses}L`}
            icon={Swords}
            definition="Distinct eligible matches. Remakes and unknown results are excluded."
          />
          <StatCard
            label="Win rate"
            value={formatPercent(m.winRate)}
            detail={`${m.wins} of ${m.matches}`}
            icon={Trophy}
            definition="Wins divided by eligible matches, times 100."
          />
          <StatCard
            label="KDA"
            value={formatKda(m.kda, m.totalDeaths)}
            detail={`${formatNumber(m.avgKills)} / ${formatNumber(m.avgDeaths)} / ${formatNumber(m.avgAssists)} avg`}
            icon={Crosshair}
            definition="(Total kills + total assists) / total deaths over the window."
          />
          <StatCard
            label="CS / min"
            value={formatNumber(m.csPerMin)}
            detail={rateNote}
            icon={Percent}
            definition="Total lane + neutral minions divided by total valid minutes."
          />
          <StatCard
            label="Gold / min"
            value={formatNumber(m.goldPerMin, 0)}
            detail="In-game currency"
            icon={Coins}
            definition="Total gold earned divided by total valid minutes. Virtual in-game currency."
          />
          <StatCard
            label="Playtime"
            value={formatPlaytime(m.playtimeSec)}
            detail="Sum of match durations"
            icon={Clock}
            definition="Sum of valid match durations; not time logged in or in queue."
          />
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-5">
        <div className="min-w-0 xl:col-span-3">
          <ActivityPanel
            daily={overview.dailyActivity}
            rangeStart={meta.rangeStart}
            rangeEnd={meta.rangeEnd}
          />
        </div>
        <div className="min-w-0 xl:col-span-2">
          <RecentMatches matches={overview.recentMatches} />
        </div>
      </div>

      <footer className="border-t border-line pt-4 text-xs text-muted">
        Source:{" "}
        {meta.provenance === "synthetic" ? "deterministic synthetic fixture" : "Riot API export"} (
        {meta.totalMatchRows} match rows) · schema v{meta.schemaVersion} · metrics v
        {meta.metricVersion} · latest match{" "}
        {meta.sourceMaxMatchAt ? formatUtcDateTime(meta.sourceMaxMatchAt) : "—"} · generated{" "}
        {formatUtcDateTime(meta.generatedAt)}. All times UTC.
      </footer>
    </div>
  );
}
