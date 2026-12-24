import Link from "next/link";

export interface SegmentedOption {
  label: string;
  href: string;
  active: boolean;
}

/** One choice out of a few, as links: works without client JavaScript and is shareable. */
export function SegmentedLinks({ label, options }: { label: string; options: SegmentedOption[] }) {
  return (
    <div role="group" aria-label={label}>
      <p className="mb-1 text-xs text-muted">{label}</p>
      <ul className="flex flex-wrap gap-1">
        {options.map((option) => (
          <li key={option.label}>
            <Link
              href={option.href}
              aria-current={option.active ? "true" : undefined}
              className={`inline-block rounded-md border px-2.5 py-1 text-xs ${
                option.active
                  ? "border-accent bg-panel-raised font-semibold text-ink"
                  : "border-line text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
