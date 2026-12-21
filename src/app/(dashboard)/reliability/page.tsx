"use client";

import { DataQualityNotice } from "@/components/dashboard/data-quality-notice";
import { OperationalInsights } from "@/components/dashboard/operational-insights";
import { ServiceHealthTable } from "@/components/dashboard/service-health-table";
import { DashboardView } from "@/components/dashboard/top-header";

export default function ReliabilityPage() {
  return (
    <DashboardView
      title="Reliability"
      subtitle="Review operational findings, service health and data quality."
    >
      {({ data, isLoading, selectedService, selectService }) => (
        <>
          <OperationalInsights
            insights={data?.insights}
            selectedService={selectedService}
            onInspectService={selectService}
            isLoading={isLoading}
          />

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
