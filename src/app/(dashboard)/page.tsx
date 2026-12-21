"use client";

import { AnalyticsCharts } from "@/components/dashboard/analytics-charts";
import { DataQualityNotice } from "@/components/dashboard/data-quality-notice";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { OperationalInsights } from "@/components/dashboard/operational-insights";
import { ServiceHealthTable } from "@/components/dashboard/service-health-table";
import { DashboardView } from "@/components/dashboard/top-header";

export default function OverviewPage() {
  return (
    <DashboardView
      title="Overview"
      subtitle="Monitor service usage, reliability and operational health."
    >
      {({ data, isLoading, selectedService, selectService }) => (
        <>
          <KpiCards
            kpis={data?.kpis}
            dayCount={data?.timeSeries.length}
            isLoading={isLoading}
          />

          <div className="grid items-stretch gap-5 md:grid-cols-3">
            <div className="min-w-0 md:col-span-2">
              <AnalyticsCharts timeSeries={data?.timeSeries} isLoading={isLoading} />
            </div>
            <OperationalInsights
              insights={data?.insights}
              selectedService={selectedService}
              onInspectService={selectService}
              isLoading={isLoading}
              compact
            />
          </div>

          <ServiceHealthTable
            services={data?.services}
            selectedService={selectedService}
            onSelectService={selectService}
            isLoading={isLoading}
          />

          <DataQualityNotice dataQuality={data?.dataQuality} isLoading={isLoading} />
        </>
      )}
    </DashboardView>
  );
}
