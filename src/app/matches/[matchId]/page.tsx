import { Suspense } from "react";
import { notFound } from "next/navigation";
import { matchIdSchema } from "@/lib/contracts/match-id";
import { getAnalyticsRepository } from "@/services";
import { Panel } from "@/components/ui/panel";
import { ResultTag } from "@/components/ui/result-tag";
import { StatCard } from "@/components/ui/stat-card";
import {
  formatDuration,
  formatNumber,
  formatPercent,
  formatUtcDateTime,
  kdaLabel,
} from "@/lib/format";
import { queueLabel, roleLabel } from "@/lib/game/lol";

export default function MatchDetailPage({ params }: { params: Promise<{ matchId: string }> }) {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Match detail</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <MatchDetailPanel params={params} />
      </Suspense>
    </div>
  );
}

async function MatchDetailPanel({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  const parsed = matchIdSchema.safeParse(matchId);
  if (!parsed.success) notFound();

  const detail = await getAnalyticsRepository().getMatch(parsed.data);
  if (!detail) notFound();

  const { match, metrics } = detail;

  return (
    <>
      <Panel title={match.championName} action={<ResultTag match={match} />}>
        <p className="text-sm text-muted">
          {queueLabel(match.queueId)} · {roleLabel(match.role)} ·{" "}
          {formatDuration(match.durationSec)} · {formatUtcDateTime(match.startedAt)}
        </p>
      </Panel>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="KDA"
          value={kdaLabel(match)}
          detail={`${match.kills} / ${match.deaths} / ${match.assists}`}
        />
        <StatCard
          label="CS/min"
          value={formatNumber(metrics.csPerMin)}
          detail={`${metrics.cs ?? "—"} CS`}
        />
        <StatCard label="Damage/min" value={formatNumber(metrics.damagePerMin)} />
        <StatCard label="Kill participation" value={formatPercent(metrics.killParticipation)} />
      </div>
    </>
  );
}
