"use client";

import { ErrorBanner } from "@/components/dashboard/error-banner";
import { RefreshControl } from "@/components/dashboard/top-header";
import { Database, ShieldCheck } from "lucide-react";
import { useDashboardData } from "@/hooks/use-dashboard-data";

export default function SettingsPage() {
  const query = useDashboardData("30d", "all");
  const { data, isFetching, isError, refresh } = query;

  return (
    <div className="space-y-5">
      <header className="flex flex-col gap-3 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Settings
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Telemetry source, caching policy and health thresholds.
          </p>
        </div>
        <RefreshControl {...query} />
      </header>

      {isError && !isFetching && <ErrorBanner hasData={!!data} onRetry={refresh} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <Database className="h-4 w-4 text-blue-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Data Source Connection
            </h2>
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Active Source</dt>
              <dd className="font-mono font-medium text-slate-900">
                {data?.meta.dataSource ?? "—"}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Records Evaluated</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {data?.meta.recordCount ?? "—"}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">Date Window</dt>
              <dd className="font-mono text-slate-900">
                {data?.meta.startDate
                  ? `${data.meta.startDate} – ${data.meta.endDate}`
                  : "—"}
              </dd>
            </div>
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            Refresh checks all services for the last 30 days of available telemetry.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-slate-900">
              Health &amp; Caching Policy
            </h2>
          </div>
          <dl className="mt-4 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Data stays fresh for</dt>
              <dd className="font-medium text-slate-900">30 seconds</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Refetch on Window Focus</dt>
              <dd className="font-medium text-slate-900">Disabled</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-slate-500">Critical Error Threshold</dt>
              <dd className="font-medium text-slate-900">
                &ge; 2.50% or &ge; 2&times; SLO
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
