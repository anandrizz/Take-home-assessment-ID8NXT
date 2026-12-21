"use client";

import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import type { DashboardPayload, DateRangePreset } from "@/lib/opspulse-analytics";

export function useDashboardData(range: DateRangePreset, service: string) {
  const query = useQuery<DashboardPayload>({
    queryKey: ["opspulse-dashboard", range, service],
    queryFn: async ({ signal }) => {
      const params = new URLSearchParams({ range, service });
      const res = await fetch(`/api/dashboard?${params}`, {
        cache: "no-store",
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      });
      if (!res.ok) throw new Error("Metrics unavailable");
      const payload: DashboardPayload = await res.json();
      if (payload.meta.range !== range || payload.meta.selectedService !== service) {
        throw new Error("Unexpected metrics scope");
      }
      return payload;
    },
    // Surface a recoverable error even if the browser reports it is offline.
    networkMode: "always",
  });

  async function refresh() {
    if (query.isFetching) return;
    toast.dismiss("metrics-refresh");
    const result = await query.refetch({ cancelRefetch: false });
    // The observer may have switched filters while the request was running.
    const meta = result.data?.meta;
    if (
      result.isSuccess &&
      meta?.range === range &&
      meta.selectedService === service &&
      result.dataUpdatedAt !== query.dataUpdatedAt
    ) {
      toast.success("Metrics refreshed", { id: "metrics-refresh" });
    }
  }

  return { ...query, refresh };
}
