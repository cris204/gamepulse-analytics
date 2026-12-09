import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { buildHref } from "@/lib/url";

const itemClass =
  "inline-flex items-center gap-1 rounded-lg border border-line px-3 py-1.5 text-sm";

/**
 * Previous/next pagination driven by the `page` URL param, so every page has a shareable URL
 * and works without client-side JavaScript. Other params (filters, pageSize) are preserved.
 */
export function Pagination({
  pathname,
  params,
  page,
  totalPages,
}: {
  pathname: string;
  /** Current validated params, used to keep filters when changing page. */
  params: Record<string, string>;
  page: number;
  totalPages: number;
}) {
  const hasPrevious = page > 1;
  const hasNext = page < totalPages;
  // Page 1 is the default, so its URL omits the param.
  const hrefFor = (target: number) =>
    buildHref(pathname, params, { page: target === 1 ? undefined : target });

  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
      {hasPrevious ? (
        <Link href={hrefFor(page - 1)} className={`${itemClass} hover:bg-panel-raised`}>
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </Link>
      ) : (
        <span className={`${itemClass} text-muted/50`} aria-disabled="true">
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Previous
        </span>
      )}

      <p className="text-sm text-muted tabular-nums" aria-current="page">
        Page {page} of {totalPages}
      </p>

      {hasNext ? (
        <Link href={hrefFor(page + 1)} className={`${itemClass} hover:bg-panel-raised`}>
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={`${itemClass} text-muted/50`} aria-disabled="true">
          Next
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  );
}
