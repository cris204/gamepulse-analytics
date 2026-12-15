"use client";

import { useState } from "react";
export function DetailColumnsToggle({ children }: { children: React.ReactNode }) {
  const [showDetails, setShowDetails] = useState(true);
  return (
    <>
      <button
        type="button"
        onClick={() => setShowDetails((v) => !v)}
        aria-pressed={!showDetails}
        className="self-start rounded-lg border border-line bg-panel px-3 py-1 text-sm font-medium text-muted hover:bg-panel-raised hover:text-ink hidden md:block"
      >
        {showDetails ? "Hide per-minute stats" : "Show per-minute stats"}
      </button>
      <div className="group" data-details={showDetails ? "shown" : "hidden"}>
        <div>{children}</div>
      </div>
    </>
  );
}
