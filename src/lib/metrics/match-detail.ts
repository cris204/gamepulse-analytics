import type { MatchFact } from "@/lib/contracts/schemas";
import { hasValidDuration, isEligible, killParticipation, matchKda, totalCs } from "./overview";

/**
 * Metrics of one match, from the owner's fact row only. Same definitions as the aggregates
 * (docs/metrics.md) applied to a single row. `null` means unavailable, never zero.
 */
export interface MatchDetailMetrics {
  /** False for remakes and unknown results: shown, but excluded from comparable metrics. */
  eligible: boolean;
  /** (kills + assists) / deaths; null when deaths = 0 (displayed as "Perfect"). */
  kda: number | null;
  /** Lane + neutral minions; null when both are unknown. */
  cs: number | null;
  csPerMin: number | null;
  goldPerMin: number | null;
  damagePerMin: number | null;
  /** Percent 0–100; null when team kills are unknown or zero. */
  killParticipation: number | null;
}

function perMinute(value: number | null, fact: MatchFact): number | null {
  if (value === null || !hasValidDuration(fact)) return null;
  return value / (fact.durationSec / 60);
}

export function computeMatchDetailMetrics(fact: MatchFact): MatchDetailMetrics {
  const cs = totalCs(fact);
  return {
    eligible: isEligible(fact),
    kda: matchKda(fact),
    cs,
    csPerMin: perMinute(cs, fact),
    goldPerMin: perMinute(fact.goldEarned, fact),
    damagePerMin: perMinute(fact.damageToChampions, fact),
    killParticipation: killParticipation(fact),
  };
}
