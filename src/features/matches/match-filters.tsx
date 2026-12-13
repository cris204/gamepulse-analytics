import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import {
  resultSchema,
  roleFilterSchema,
  type MatchFilters as Filters,
} from "@/lib/contracts/matches-query";
import { QUEUE_FILTER_OPTIONS, queueLabel, roleLabel } from "@/lib/game/lol";
import { countActiveFilters, filterHref, type FilterKey } from "./filter-links";

interface Option {
  label: string;
  /** `undefined` is the "All" option: it removes the filter from the URL. */
  value: string | number | undefined;
}

const RESULT_LABELS = { win: "Win", loss: "Loss" } as const;

const GROUPS: { key: FilterKey; label: string; options: Option[] }[] = [
  {
    key: "queue",
    label: "Queue",
    options: [
      { label: "All", value: undefined },
      ...QUEUE_FILTER_OPTIONS.map((id) => ({ label: queueLabel(id), value: id })),
    ],
  },
  {
    key: "result",
    label: "Result",
    options: [
      { label: "All", value: undefined },
      ...resultSchema.options.map((r) => ({ label: RESULT_LABELS[r], value: r })),
    ],
  },
  {
    key: "role",
    label: "Role",
    options: [
      { label: "All", value: undefined },
      ...roleFilterSchema.options.map((r) => ({ label: roleLabel(r), value: r })),
    ],
  },
];

/** Filter groups shown when a page does not choose its own. */
const DEFAULT_GROUPS: FilterKey[] = ["queue", "result", "role"];

interface Props {
  pathname: string;
  /** Current validated, non-default params; kept when a filter changes. */
  params: Record<string, string>;
  filters: Filters;
  /** Which groups to show, e.g. ["queue", "role"] on the champions page. */
  groups?: FilterKey[];
}

/** One row of filter links ("segmented control"). The active option is marked for assistive tech. */
function FilterGroups({ pathname, params, filters, groups = DEFAULT_GROUPS }: Props) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:gap-x-6">
      {GROUPS.filter((group) => groups.includes(group.key)).map((group) => (
        <div key={group.key} role="group" aria-label={`${group.label} filter`}>
          <p className="mb-1 text-xs text-muted">{group.label}</p>
          <ul className="flex flex-wrap gap-1">
            {group.options.map((option) => {
              const active = filters[group.key] === option.value;
              return (
                <li key={option.label}>
                  <Link
                    href={filterHref(pathname, params, group.key, option.value)}
                    aria-current={active ? "true" : undefined}
                    className={`inline-block rounded-md border px-2.5 py-1 text-xs ${
                      active
                        ? "border-accent bg-panel-raised font-semibold text-ink"
                        : "border-line text-muted hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * Queue, result and role filters as plain links: they work without client JavaScript and every
 * filtered view has a shareable URL. On mobile they live in a collapsible <details> drawer.
 * Pages pick the groups that apply to them with `groups`.
 */
export function MatchFilters(props: Props) {
  const active = countActiveFilters(props.filters);
  return (
    <>
      <details className="rounded-lg border border-line md:hidden" open={active > 0}>
        <summary className="flex cursor-pointer items-center gap-2 px-3 py-2 text-sm">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filters{active > 0 ? ` (${active} active)` : ""}
        </summary>
        <div className="border-t border-line px-3 py-3">
          <FilterGroups {...props} />
        </div>
      </details>
      <div className="hidden md:block">
        <FilterGroups {...props} />
      </div>
    </>
  );
}
