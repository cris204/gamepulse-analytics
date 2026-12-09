import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  detail,
  icon: Icon,
  definition,
}: {
  label: string;
  value: string;
  detail?: string;
  icon?: LucideIcon;
  /** Short metric definition, exposed as accessible description. */
  definition?: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4" title={definition}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium uppercase tracking-wide text-muted">{label}</h3>
        {Icon && <Icon className="h-4 w-4 text-muted" aria-hidden="true" />}
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums">{value}</p>
      {detail && <p className="mt-1 text-xs text-muted tabular-nums">{detail}</p>}
      {definition && <p className="sr-only">{definition}</p>}
    </div>
  );
}
