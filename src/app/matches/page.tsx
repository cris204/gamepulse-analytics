import type { Metadata } from "next";
import { EmptyState, Panel } from "@/components/ui/panel";
import { MatchTable } from "@/features/matches/match-table";
import { matchesQuerySchema } from "@/lib/contracts/matches-query";
import { getAnalyticsRepository } from "@/services";

export const metadata: Metadata = { title: "Matches" };

export default async function MatchesPage() {
  // First page only for now; URL-driven filters and pagination arrive in the next P2 slice.
  const query = matchesQuerySchema.parse({});
  const result = await getAnalyticsRepository().getMatches(query);
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = from === 0 ? 0 : from + result.items.length - 1;

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <h1 className="text-xl font-semibold">Match history</h1>
      <Panel
        title="All matches"
        description={`Showing ${from}–${to} of ${result.total} matches, newest first. Remakes are listed but excluded from metrics.`}
      >
        {result.items.length === 0 ? (
          <EmptyState title="No matches" message="The dataset contains no matches yet." />
        ) : (
          <MatchTable matches={result.items} />
        )}
      </Panel>
    </div>
  );
}
