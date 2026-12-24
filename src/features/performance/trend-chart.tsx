"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatNumber, formatPercent, formatShortUtcDate } from "@/lib/format";
import type { TrendPoint } from "@/lib/metrics/performance";

const METRICS = {
  winRate: { name: "Win rate", format: (value: number) => formatPercent(value) },
  kda: { name: "KDA", format: (value: number) => formatNumber(value, 2) },
} as const;

/** One rolling metric per match. Matches before the first full window have no point. */
export function TrendChart({
  data,
  metric,
  windowSize,
}: {
  data: TrendPoint[];
  metric: keyof typeof METRICS;
  windowSize: number;
}) {
  const { name, format } = METRICS[metric];
  const dates = new Map(data.map((point) => [point.matchNumber, point.startedAt.slice(0, 10)]));
  return (
    <div
      className="h-56 w-full"
      role="img"
      aria-label={`Line chart of ${name} over the last ${windowSize} matches, match by match`}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }}>
          <CartesianGrid stroke="var(--gp-border)" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="matchNumber"
            tickFormatter={(n) => `#${n}`}
            tick={{ fill: "var(--gp-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: "var(--gp-border)" }}
            minTickGap={24}
          />
          <YAxis
            domain={metric === "winRate" ? [0, 100] : [0, "auto"]}
            ticks={metric === "winRate" ? [0, 25, 50, 75, 100] : undefined}
            tickFormatter={(value) => (metric === "winRate" ? `${value}%` : String(value))}
            tick={{ fill: "var(--gp-muted)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
          />
          {metric === "winRate" && <ReferenceLine y={50} stroke="var(--gp-muted)" />}
          <Tooltip
            cursor={{ stroke: "var(--gp-muted)" }}
            labelFormatter={(n) =>
              `Match #${n}, ${formatShortUtcDate(dates.get(Number(n)) ?? "")} (UTC)`
            }
            formatter={(value) => format(Number(value))}
            contentStyle={{
              background: "var(--gp-panel-raised)",
              border: "1px solid var(--gp-border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelStyle={{ color: "var(--gp-text)" }}
            itemStyle={{ color: "var(--gp-text)" }}
          />
          <Line
            dataKey={(point: TrendPoint) => point.window?.[metric] ?? null}
            name={name}
            stroke="var(--gp-series)"
            strokeWidth={2}
            dot={{ r: 2, fill: "var(--gp-series)", strokeWidth: 0 }}
            activeDot={{ r: 5 }}
            connectNulls={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
