"use client";

import { useState } from "react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DailyTimeSeriesPoint } from "@/lib/opspulse-analytics";
import { formatCompactNumber } from "@/lib/utils";

interface SpikeDotProps {
  cx?: number;
  cy?: number;
  payload?: DailyTimeSeriesPoint;
  flag: "isErrorSpike" | "isLatencySpike";
  color: string;
}

function SpikeDot({ cx, cy, payload, flag, color }: SpikeDotProps) {
  if (cx === undefined || cy === undefined || !payload || !payload[flag]) {
    return null;
  }
  return (
    <g>
      <circle
        cx={cx}
        cy={cy}
        r={4}
        fill={color}
        stroke="var(--surface)"
        strokeWidth={1.75}
      />
    </g>
  );
}

function ChartTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: Array<{ payload: DailyTimeSeriesPoint; value: number | null }>;
  unit: "requests" | "errorRate" | "p95";
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 text-xs shadow-surface backdrop-blur-xs">
      <div className="font-semibold text-slate-900 tabular-nums">{point.date}</div>
      {unit === "requests" && (
        <div className="mt-1 text-slate-600 tabular-nums">
          Requests:{" "}
          <span className="font-semibold text-slate-950">
            {point.requests.toLocaleString("en-US")}
          </span>
        </div>
      )}
      {unit === "errorRate" && (
        <div className="mt-1 space-y-0.5 tabular-nums">
          <div className="text-slate-600">
            Error Rate:{" "}
            <span className="font-semibold text-slate-950">
              {point.errorRatePct.toFixed(2)}%
            </span>
          </div>
          <div className="text-slate-500">
            Errors: {point.errors.toLocaleString("en-US")}
          </div>
          {point.isErrorSpike && (
            <div className="pt-0.5 font-medium text-red-600">
              Unusual error spike detected
            </div>
          )}
        </div>
      )}
      {unit === "p95" && (
        <div className="mt-1 space-y-0.5 tabular-nums">
          <div className="text-slate-600">
            P95 Latency:{" "}
            <span className="font-semibold text-slate-950">
              {point.avgP95LatencyMs !== null ? `${point.avgP95LatencyMs} ms` : "Missing"}
            </span>
          </div>
          {point.avgP95LatencyMs === null && (
            <div className="text-slate-500">No P95 telemetry sample recorded</div>
          )}
          {point.isLatencySpike && (
            <div className="pt-0.5 font-medium text-red-600">Latency spike detected</div>
          )}
        </div>
      )}
    </div>
  );
}

const tick = { fontSize: 11, fill: "var(--muted)" };
const cursor = { stroke: "var(--muted)", strokeWidth: 1 };

const trends = [
  {
    key: "errorRatePct",
    title: "Error Rate Trend",
    subtitle: "Red markers show spikes · dotted line at 2%",
  },
  {
    key: "avgP95LatencyMs",
    title: "P95 Latency",
    subtitle: "Daily mean of available P95 · red markers show spikes",
  },
] as const;

export function AnalyticsCharts({
  timeSeries,
  isLoading,
}: {
  timeSeries?: DailyTimeSeriesPoint[];
  isLoading?: boolean;
}) {
  const [plotWidth, setPlotWidth] = useState(0);
  if (isLoading || !timeSeries) {
    return (
      <div className="grid grid-cols-2 gap-5" aria-label="Loading charts">
        <div className="col-span-2 h-97 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-80 animate-pulse rounded-lg bg-slate-200" />
        <div className="h-80 animate-pulse rounded-lg bg-slate-200" />
      </div>
    );
  }
  if (!timeSeries.length)
    return <p>No chart data for this selection. Try changing the dates.</p>;

  const step = Math.ceil(((timeSeries.length - 1) * 26) / Math.max(1, plotWidth - 86));
  return (
    <section
      aria-label="Operational time-series charts"
      className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2"
    >
      <div className="min-w-0 rounded-lg border border-slate-200 bg-white sm:col-span-2">
        <div className="panel-heading">
          <h2>Request Volume</h2>
          <p>Daily total requests, by date</p>
        </div>
        <div className="h-80 px-3 pt-6 pb-3">
          <ResponsiveContainer width="100%" height="100%" onResize={setPlotWidth}>
            <AreaChart
              data={timeSeries}
              margin={{ top: 12, right: 26, bottom: 0, left: 0 }}
            >
              <CartesianGrid vertical={false} stroke="var(--grid)" />
              <XAxis
                dataKey="label"
                angle={32}
                textAnchor="start"
                tick={{ ...tick, fontSize: 10.5 }}
                height={42}
                tickLine={false}
                axisLine={{ stroke: "var(--muted)" }}
                interval={Math.max(0, step - 1)}
              />
              <YAxis
                tickFormatter={(v) =>
                  v >= 1_000_000
                    ? `${(v / 1_000_000).toFixed(1)}M`
                    : formatCompactNumber(v)
                }
                tick={tick}
                tickLine={false}
                width={60}
                axisLine={{ stroke: "var(--muted)" }}
                domain={[
                  0,
                  (max: number) =>
                    max > 1_000_000 ? Math.ceil(max / 500_000) * 500_000 : max,
                ]}
              />
              <Tooltip
                isAnimationActive={false}
                cursor={cursor}
                content={<ChartTooltip unit="requests" />}
              />
              <Area
                type="linear"
                dataKey="requests"
                stroke="var(--chart-blue)"
                strokeWidth={1.8}
                fill="var(--chart-blue)"
                fillOpacity={0.075}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
      {trends.map(({ key, title, subtitle }) => {
        const error = key === "errorRatePct";
        return (
          <div key={key} className="min-w-0 rounded-lg border border-slate-200 bg-white">
            <div className="panel-heading">
              <h2>{title}</h2>
              <p>{subtitle}</p>
            </div>
            <div className="h-68 px-3 pt-5 pb-3">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={timeSeries}
                  margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
                >
                  <CartesianGrid vertical={false} stroke="var(--grid)" />
                  <XAxis
                    dataKey="label"
                    tick={tick}
                    minTickGap={20}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) =>
                      error ? `${Number(v).toFixed(1)}%` : `${v} ms`
                    }
                    tick={tick}
                    tickLine={false}
                    axisLine={false}
                    width={60}
                  />
                  {error && (
                    <ReferenceLine
                      y={2}
                      ifOverflow="extendDomain"
                      stroke="var(--chart-red)"
                      strokeDasharray="3 3"
                    />
                  )}
                  <Tooltip
                    isAnimationActive={false}
                    filterNull={false}
                    cursor={cursor}
                    content={<ChartTooltip unit={error ? "errorRate" : "p95"} />}
                  />
                  <Line
                    type="linear"
                    dataKey={key}
                    stroke={error ? "var(--foreground)" : "var(--chart-blue)"}
                    strokeWidth={1.8}
                    connectNulls={false}
                    isAnimationActive={false}
                    dot={(props) => (
                      <SpikeDot
                        key={props.index}
                        cx={props.cx}
                        cy={props.cy}
                        payload={props.payload}
                        flag={error ? "isErrorSpike" : "isLatencySpike"}
                        color="var(--chart-red)"
                      />
                    )}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        );
      })}
    </section>
  );
}
