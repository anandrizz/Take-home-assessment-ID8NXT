"use client";

import { ServiceHealthTable } from "@/components/dashboard/service-health-table";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { DashboardView } from "@/components/dashboard/top-header";
import { formatCompactNumber, formatCurrencyUsd } from "@/lib/utils";

export default function ServicesPage() {
  return (
    <DashboardView
      title="Services"
      subtitle="Compare service performance with error rate and latency targets."
    >
      {({ data, isLoading, selectedService, selectService }) => (
        <>
          {isLoading && (
            <div
              aria-hidden="true"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="h-48 animate-pulse rounded-xl bg-slate-200/70" />
              ))}
            </div>
          )}
          {!isLoading && data && (
            <section
              aria-label="Service SLO cards"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {data.services.map((svc) => (
                <div
                  key={svc.slug}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-sm font-semibold text-slate-900 truncate">
                        {svc.name}
                      </h2>
                      <p className="text-xs text-slate-500">
                        {svc.ownerTeam} · {svc.tier}
                      </p>
                    </div>
                    <StatusBadge status={svc.daysCovered ? svc.healthStatus : null} />
                  </div>

                  {svc.daysCovered === 0 ? (
                    <p className="mt-4 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
                      No telemetry for these dates.
                    </p>
                  ) : (
                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-3.5 text-xs tabular-nums">
                      <div>
                        <dt className="text-slate-500">Requests</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">
                          {formatCompactNumber(svc.totalRequests)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Error Rate / SLO</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">
                          {svc.errorRatePct.toFixed(2)}% / {svc.sloErrorRatePct}%
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Avg P95 / SLO</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">
                          {svc.avgP95LatencyMs !== null
                            ? `${svc.avgP95LatencyMs} ms`
                            : "—"}{" "}
                          / {svc.sloP95Ms} ms
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Valid Cost</dt>
                        <dd className="mt-0.5 font-semibold text-slate-900">
                          {formatCurrencyUsd(svc.totalCostUsd)}
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>
              ))}
            </section>
          )}

          <ServiceHealthTable
            services={data?.services}
            selectedService={selectedService}
            onSelectService={selectService}
            isLoading={isLoading}
          />
        </>
      )}
    </DashboardView>
  );
}
