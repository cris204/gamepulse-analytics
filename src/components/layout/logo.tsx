/** Abstract pulse mark: a rounded tile with a heartbeat line. Original artwork. */
export function Logo({ withText = true }: { withText?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="8" fill="var(--gp-panel-raised)" />
        <rect
          x="1"
          y="1"
          width="30"
          height="30"
          rx="8"
          fill="none"
          stroke="var(--gp-border)"
          strokeWidth="1.5"
        />
        <path
          d="M5 17h5l2.5-6 4 11 3-8 1.5 3H27"
          fill="none"
          stroke="var(--gp-accent)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {withText && (
        <span className="text-base font-semibold tracking-tight">
          Game<span className="text-accent">Pulse</span>
        </span>
      )}
    </span>
  );
}
