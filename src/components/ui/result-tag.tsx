import type { MatchFact } from "@/lib/contracts/schemas";

export function ResultTag({ match }: { match: MatchFact }) {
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
