"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnalyticsCharts } from "@/components/dashboard/analytics-charts";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { DashboardView } from "@/components/dashboard/top-header";
import { formatCompactNumber, formatCurrencyUsd } from "@/lib/utils";

export default function UsageAnalyticsPage() {
  return (
    <DashboardView
      title="Usage Analytics"
      subtitle="Compare request volume and infrastructure spend across services."
    >
      {({ data, isLoading }) => (
        <>
          <KpiCards
            kpis={data?.kpis}
            dayCount={data?.timeSeries.length}
            isLoading={isLoading}
          />

          {isLoading && (
            <div aria-hidden="true" className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="h-84 animate-pulse rounded-xl bg-slate-200/70" />
              <div className="h-84 animate-pulse rounded-xl bg-slate-200/70" />
            </div>
          )}
          {!isLoading && data && data.services.length > 0 && (
            <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-sm font-semibold text-slate-900">
                  Requests by Service
                </h2>
                <p className="mb-4 text-xs text-slate-500">
                  Total request volume per service in selected window
                </p>
                <div className="h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.services}
                      margin={{ top: 6, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "var(--muted)" }}
                        tickLine={false}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <YAxis
                        tickFormatter={(v) => formatCompactNumber(Number(v))}
                        tick={{ fontSize: 11, fill: "var(--muted)" }}
                        tickLine={false}
                        axisLine={false}
                        width={52}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                        }}
                        itemStyle={{ color: "var(--foreground)" }}
                        cursor={{ fill: "var(--background)" }}
                        isAnimationActive={false}
                        formatter={(value) => [
                          Number(value).toLocaleString("en-US"),
                          "Requests",
                        ]}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="totalRequests"
                        fill="#2563EB"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-sm font-semibold text-slate-900">
                  Valid Spend by Service (USD)
                </h2>
                <p className="mb-4 text-xs text-slate-500">
                  Excludes invalid negative cost records
                </p>
                <div className="h-[240px] w-full min-w-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.services}
                      margin={{ top: 6, right: 12, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="var(--border)"
                      />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "var(--muted)" }}
                        tickLine={false}
                        axisLine={{ stroke: "#E2E8F0" }}
                      />
                      <YAxis
                        tickFormatter={(v) => `$${Number(v).toLocaleString()}`}
                        tick={{ fontSize: 11, fill: "var(--muted)" }}
                        tickLine={false}
                        axisLine={false}
                        width={56}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--surface)",
                          borderColor: "var(--border)",
                        }}
                        itemStyle={{ color: "var(--foreground)" }}
                        cursor={{ fill: "var(--background)" }}
                        isAnimationActive={false}
                        formatter={(value) => [
                          formatCurrencyUsd(Number(value)),
                          "Total Cost",
                        ]}
                      />
                      <Bar
                        isAnimationActive={false}
                        dataKey="totalCostUsd"
                        fill="var(--foreground)"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </section>
          )}

          <AnalyticsCharts timeSeries={data?.timeSeries} isLoading={isLoading} />
        </>
      )}
    </DashboardView>
  );
}
