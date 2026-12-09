import { UserRound } from "lucide-react";
import type { Player } from "@/lib/contracts/schemas";
import { formatUtcDateTime } from "@/lib/format";
import { queueLabel } from "@/lib/game/lol";

const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

export function ProfileCard({ player }: { player: Player }) {
  const { rank } = player;
  return (
    <section
      aria-label="Player profile"
      className="flex flex-wrap items-center gap-4 rounded-xl border border-line bg-panel p-4"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-panel-raised">
        <UserRound className="h-7 w-7 text-muted" aria-hidden="true" />
      </div>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold">
          {player.displayName}
          <span className="font-normal text-muted"> #{player.tagLine}</span>
        </h1>
        <p className="text-sm text-muted">
          {player.platform}
          {player.summonerLevel !== null && ` · Level ${player.summonerLevel}`}
        </p>
      </div>
      <div className="ml-auto text-right">
        {rank ? (
          <>
            <p className="text-sm font-semibold">
              {titleCase(rank.tier)} {rank.division ?? ""}
              <span className="font-normal text-muted"> · {rank.leaguePoints} LP</span>
            </p>
            <p className="text-xs text-muted">
              {queueLabel(rank.queueId)} · observed {formatUtcDateTime(rank.observedAt)}
            </p>
          </>
        ) : (
          <p className="text-xs text-muted">No rank snapshot observed</p>
        )}
      </div>
    </section>
  );
}
