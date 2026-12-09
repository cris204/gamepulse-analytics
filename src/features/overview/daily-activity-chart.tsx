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
import type { DailyActivityBucket } from "@/lib/metrics/activity";

const shortDate = (date: string) =>
  new Date(date + "T00:00:00.000Z").toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });

export function DailyActivityChart({ data }: { data: DailyActivityBucket[] }) {
  return (
    <div
      className="h-64 w-full"
      role="img"
      aria-label="Stacked bar chart of wins and losses per UTC day"
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid stroke="var(--gp-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={shortDate}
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
            labelFormatter={(label) => `${shortDate(String(label))} (UTC)`}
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
            fill="var(--gp-win)"
            isAnimationActive={false}
          />
          <Bar
            dataKey="losses"
            name="Losses"
            stackId="r"
            fill="var(--gp-loss)"
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
