import { FlaskConical, ShieldCheck } from "lucide-react";
import type { DataMode } from "@/lib/contracts/schemas";

export function DataModeBadge({
  mode,
  provenance,
}: {
  mode: DataMode;
  provenance: "synthetic" | "riot-api";
}) {
  const synthetic = provenance === "synthetic";
  const Icon = synthetic ? FlaskConical : ShieldCheck;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
        synthetic ? "border-warn/40 text-warn" : "border-accent/40 text-accent"
      }`}
      title={
        synthetic
          ? "All numbers come from a deterministic synthetic dataset, not a real player."
          : "Private data from the owner's account."
      }
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {synthetic ? "Synthetic demo data" : `${mode === "private" ? "Private" : "Demo"} data`}
    </span>
  );
}
