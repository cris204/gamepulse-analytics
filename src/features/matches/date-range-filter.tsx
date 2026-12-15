import Link from "next/link";
import { buildHref } from "@/lib/url";

interface Props {
  pathname: string;
  /** Current validated, non-default params (from toLinkParams). */
  params: Record<string, string>;
  /** Current range from the URL (YYYY-MM-DD, inclusive UTC days); either side may be missing. */
  from: string | undefined;
  to: string | undefined;
}

const INPUT_CLASS = "rounded-md border border-line bg-panel px-2 py-1 text-xs";
const BUTTON_CLASS = "rounded-md border border-line px-2.5 py-1 text-xs hover:text-ink";

/**
 * Date range filter as a GET form: works without client JavaScript. The browser builds the URL
 * from the form fields, so every other param is carried in hidden inputs. Both days are required
 * because an empty date input would be sent as `from=` and fail validation; one-sided ranges
 * are still available through the URL.
 */
export function DateRangeFilter({ pathname, params, from, to }: Props) {
  const active = from !== undefined || to !== undefined;
  return (
    <form method="get" action={pathname} className="flex flex-wrap items-end gap-2">
      {Object.entries(params)
        .filter(([key]) => key !== "from" && key !== "to")
        .map(([key, value]) => (
          <input key={key} type="hidden" name={key} value={value} />
        ))}

      <div>
        <label htmlFor="from-filter" className="mb-1 block text-xs text-muted">
          From (UTC)
        </label>
        {/* defaultValue only applies on mount; a new key remounts the input when the URL changes. */}
        <input
          key={from}
          id="from-filter"
          type="date"
          name="from"
          defaultValue={from}
          max={to}
          required
          className={INPUT_CLASS}
        />
      </div>

      <div>
        <label htmlFor="to-filter" className="mb-1 block text-xs text-muted">
          To (UTC)
        </label>
        <input
          key={to}
          id="to-filter"
          type="date"
          name="to"
          defaultValue={to}
          min={from}
          required
          className={INPUT_CLASS}
        />
      </div>

      <button type="submit" className={BUTTON_CLASS}>
        Apply
      </button>
      {active && (
        <Link
          href={buildHref(pathname, params, { from: undefined, to: undefined, page: undefined })}
          className={BUTTON_CLASS}
        >
          All dates
        </Link>
      )}
    </form>
  );
}
