import Link from "next/link";
import type { ChampionOption } from "@/services/analytics-repository";
import { filterHref } from "./filter-links";

interface Props {
  pathname: string;
  /** Current validated, non-default params (from toLinkParams). */
  params: Record<string, string>;
  champions: ChampionOption[];
  selected: number | undefined;
}

/**
 * Champion filter as a GET form: works without client JavaScript. The browser builds the URL
 * from the form fields, so every other param is carried in hidden inputs.
 */
export function ChampionFilter({ pathname, params, champions, selected }: Props) {
  return (
    <form method="get" action={pathname} className="flex flex-wrap items-end gap-2">
      {Object.entries(params)
        .filter(([key]) => key !== "championId")
        .map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}

      <div>
        <label htmlFor="champion-filter" className="mb-1 block text-xs text-muted">
          Champion
        </label>
        {/* defaultValue only applies when the select mounts; a new key remounts it when the selection changes. */}
        <select
          key={selected}
          id="champion-filter"
          name="championId"
          defaultValue={selected ?? ""}
          required
          className="rounded-md border border-line bg-panel px-2 py-1 text-xs"
        >
          <option value="" disabled>
            Choose a champion
          </option>
          {champions.map((champion) => (
            <option key={champion.championId} value={champion.championId}>
              {champion.championName}
            </option>
          ))}
        </select>
      </div>

      <button
        type="submit"
        className="rounded-md border border-line px-2.5 py-1 text-xs hover:text-ink"
      >
        Apply
      </button>
      {selected !== undefined && (
        <Link
          href={filterHref(pathname, params, "championId", undefined)}
          className="rounded-md border border-line px-2.5 py-1 text-xs hover:text-ink"
        >
          All champions
        </Link>
      )}
    </form>
  );
}
