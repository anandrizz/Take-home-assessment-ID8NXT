import { Activity, AlertTriangle, CircleAlert, DollarSign, Timer } from "lucide-react";
import type { DashboardKpis } from "@/lib/opspulse-analytics";
import { formatCompactNumber, formatCurrencyUsd } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

export function KpiCards({
  kpis,
  dayCount,
  isLoading,
}: {
  kpis?: DashboardKpis;
  dayCount?: number;
  isLoading?: boolean;
}) {
  const panels =
    "grid min-h-31 grid-cols-1 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-2 md:grid-cols-4";
  if (!kpis || isLoading) {
    return (
      <section className={panels} aria-label="Key operational metrics loading">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="m-5 h-20 animate-pulse rounded bg-slate-100" />
        ))}
      </section>
    );
  }

  const count = kpis.excludedNegativeCostCount;
  const metrics = [
    {
      label: "Total Requests",
      icon: Activity,
      value: formatCompactNumber(kpis.totalRequests),
      detail: `${kpis.totalRequests.toLocaleString("en-US")} requests · last ${dayCount} days`,
    },
    {
      label: "Error Rate",
      icon: CircleAlert,
      value: `${kpis.errorRatePct.toFixed(2)}%`,
      badge: <StatusBadge status={kpis.errorRateStatus} />,
      detail: `${kpis.totalErrors.toLocaleString("en-US")} errors ÷ ${formatCompactNumber(kpis.totalRequests)} requests`,
    },
    {
      label: "P95 Latency",
      icon: Timer,
      value: kpis.avgP95LatencyMs === null ? "—" : `${kpis.avgP95LatencyMs} ms`,
      detail: `Mean of ${kpis.p95SampleCount} daily P95 values · last ${dayCount} days`,
    },
    {
      label: "Total Cost",
      icon: DollarSign,
      value: formatCurrencyUsd(kpis.totalCostUsd),
      detail: count ? (
        <span className="flex items-start gap-1 text-amber-700">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" />
          {count} negative {count === 1 ? "record" : "records"} excluded (
          {formatCurrencyUsd(kpis.excludedNegativeCostSum)})
        </span>
      ) : (
        "Valid infrastructure spend in USD"
      ),
    },
  ];
  return (
    <section className={panels} aria-label="Key operational metrics">
      {metrics.map(({ label, icon: Icon, value, badge, detail }) => (
        <div
          key={label}
          className="border-slate-200 p-5 not-first:border-t sm:even:border-l sm:nth-2:border-t-0 md:not-first:border-t-0 md:not-first:border-l"
        >
          <div className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-slate-600">
            <Icon
              className="size-3.5 text-blue-600"
              aria-hidden="true"
              strokeWidth={2.4}
            />
            {label}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 text-2xl font-semibold tracking-tight tabular-nums">
            {value}
            {badge}
          </div>
          <div className="mt-1 text-xs leading-4 text-slate-500">{detail}</div>
        </div>
      ))}
    </section>
  );
}
