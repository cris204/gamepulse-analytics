"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ActivityPeriod } from "@/lib/contracts/activity-query";
import { formatPlaytime, formatShortUtcDate } from "@/lib/format";
import type { DailyActivityBucket } from "@/lib/metrics/activity";

/** Playtime per period, in hours. Separate from the games chart: the units differ. */
export function PlaytimeChart({ data, by }: { data: DailyActivityBucket[]; by: ActivityPeriod }) {
  return (
    <div className="h-56 w-full" role="img" aria-label={`Bar chart of playtime per UTC ${by}`}>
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
            tickFormatter={(hours) => `${hours}h`}
            tick={{ fill: "var(--gp-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "var(--gp-panel-raised)" }}
            labelFormatter={(label) =>
              `${by === "week" ? "Week of " : ""}${formatShortUtcDate(String(label))} (UTC)`
            }
            formatter={(hours) => formatPlaytime(Number(hours) * 3600)}
            contentStyle={{
              background: "var(--gp-panel-raised)",
              border: "1px solid var(--gp-border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--gp-text)" }}
            itemStyle={{ color: "var(--gp-text)" }}
          />
          <Bar
            dataKey={(bucket: DailyActivityBucket) => bucket.playtimeSec / 3600}
            name="Playtime"
            fill="var(--gp-series)"
            maxBarSize={48}
            radius={[3, 3, 0, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
