import type { Role } from "@/lib/contracts/schemas";

/** Official queue IDs (https://static.developer.riotgames.com/docs/lol/queues.json). */
const QUEUE_LABELS: Record<number, string> = {
  400: "Normal Draft",
  420: "Ranked Solo/Duo",
  440: "Ranked Flex",
  450: "ARAM",
  490: "Quickplay",
};

/** Known queues, in the order the queue filter offers them. Unknown IDs still work via the URL. */
export const QUEUE_FILTER_OPTIONS = [420, 440, 400, 490, 450] as const;

export function queueLabel(queueId: number): string {
  return QUEUE_LABELS[queueId] ?? `Queue ${queueId}`;
}

const ROLE_LABELS: Record<Role, string> = {
  TOP: "Top",
  JUNGLE: "Jungle",
  MIDDLE: "Mid",
  BOTTOM: "Bot",
  UTILITY: "Support",
  UNKNOWN: "Unknown",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}
