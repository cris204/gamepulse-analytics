import type { MatchFact } from "@/lib/contracts/schemas";
import { isEligible, matchKda } from "@/lib/metrics/overview";

export const EM_DASH = "—";

export function formatNumber(value: number | null, digits = 1): string {
  if (value === null || !Number.isFinite(value)) return EM_DASH;
  return value.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPercent(value: number | null, digits = 1): string {
  return value === null ? EM_DASH : `${formatNumber(value, digits)}%`;
}

export function formatKda(value: number | null, deaths: number): string {
  if (value === null) return deaths === 0 ? "Perfect" : EM_DASH;
  return formatNumber(value, 2);
}

/** Per-match KDA for display: "—" for remakes/unknown results, "Perfect" for zero deaths. */
export function kdaLabel(fact: MatchFact): string {
  if (!isEligible(fact)) return EM_DASH;
  const kda = matchKda(fact);
  return formatKda(kda, fact.deaths);
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null || seconds <= 0) return EM_DASH;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatPlaytime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** Deterministic UTC formatting so server and client render identically. */
export function formatUtcDateTime(iso: string): string {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const time = d.toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${date}, ${time} UTC`;
}

export function formatUtcDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Month and day of a YYYY-MM-DD date, for chart axes. */
export function formatShortUtcDate(date: string): string {
  return new Date(`${date}T00:00:00.000Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
}
