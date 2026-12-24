"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ActivityPeriod } from "@/lib/contracts/activity-query";
import { formatShortUtcDate } from "@/lib/format";
import type { DailyActivityBucket } from "@/lib/metrics/activity";

/** Wins and losses per UTC day, or per week when the buckets are weekly. */
export function DailyActivityChart({
  data,
  by = "day",
}: {
  data: DailyActivityBucket[];
  by?: ActivityPeriod;
}) {
  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label={`Stacked bar chart of wins and losses per UTC ${by}`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid stroke="var(--gp-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={formatShortUtcDate}
            tick={{ fill: "var(--gp-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--gp-border)" }}
            minTickGap={24}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: "var(--gp-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--gp-panel-raised)" }}
            labelFormatter={(label) =>
              `${by === "week" ? "Week of " : ""}${formatShortUtcDate(String(label))} (UTC)`
            }
            contentStyle={{
              background: "var(--gp-panel-raised)",
              border: "1px solid var(--gp-border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--gp-text)" }}
          />
          <Legend wrapperStyle={{ fontSize: 12, color: "var(--gp-muted)" }} />
          <Bar
            dataKey="wins"
            name="Wins"
            stackId="r"
            maxBarSize={48}
            fill="var(--gp-win)"
            isAnimationActive={false}
          />
          <Bar
            dataKey="losses"
            name="Losses"
            stackId="r"
            maxBarSize={48}
            fill="var(--gp-loss)"
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
