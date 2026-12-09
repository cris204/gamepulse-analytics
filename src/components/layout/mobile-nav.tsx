"use client";

import { Menu, X } from "lucide-react";
import { useState } from "react";
import { SidebarNav } from "./sidebar-nav";

export function MobileNav() {
  const [open, setOpen] = useState(false);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="mobile-nav"
        className="rounded-lg border border-line p-2 text-muted hover:text-ink"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        <span className="sr-only">{open ? "Close navigation" : "Open navigation"}</span>
      </button>
      {open && (
        <nav
          id="mobile-nav"
          aria-label="Primary"
          className="absolute inset-x-0 top-full z-20 border-b border-line bg-panel p-3 shadow-lg"
        >
          <SidebarNav onNavigate={() => setOpen(false)} />
        </nav>
      )}
    </div>
  );
}
