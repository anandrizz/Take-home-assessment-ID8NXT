export interface ServiceDefinition {
  slug: string;
  name: string;
  ownerTeam: string;
  tier: "Tier 0" | "Tier 1" | "Tier 2";
  endpointPrefix: string;
  sloP95Ms: number;
  sloErrorRatePct: number;
}

export interface RawDailyMetricRecord {
  id: string;
  serviceSlug: string;
  metricDate: string; // YYYY-MM-DD
  requests: number;
  errors: number;
  p95LatencyMs: number | null;
  costUsd: number;
  sourceBatch: string;
}

export const SERVICE_DEFINITIONS: ServiceDefinition[] = [
  {
    slug: "auth-gateway",
    name: "Auth Gateway",
    ownerTeam: "Identity Platform",
    tier: "Tier 0",
    endpointPrefix: "/v2/auth/*",
    sloP95Ms: 80,
    sloErrorRatePct: 0.5,
  },
  {
    slug: "search-api",
    name: "Search",
    ownerTeam: "Discovery & Indexing",
    tier: "Tier 1",
    endpointPrefix: "/v1/search/*",
    sloP95Ms: 220,
    sloErrorRatePct: 1.5,
  },
  {
    slug: "billing-core",
    name: "Billing Core",
    ownerTeam: "Revenue Systems",
    tier: "Tier 0",
    endpointPrefix: "/v1/billing/*",
    sloP95Ms: 180,
    sloErrorRatePct: 1.0,
  },
  {
    slug: "checkout-service",
    name: "Checkout",
    ownerTeam: "Commerce Core",
    tier: "Tier 0",
    endpointPrefix: "/v2/checkout/*",
    sloP95Ms: 150,
    sloErrorRatePct: 0.8,
  },
  {
    slug: "analytics-ingest",
    name: "Analytics Ingest",
    ownerTeam: "Data Telemetry",
    tier: "Tier 2",
    endpointPrefix: "/v1/events/*",
    sloP95Ms: 120,
    sloErrorRatePct: 1.2,
  },
  {
    slug: "notifications",
    name: "Notifications",
    ownerTeam: "Messaging Infra",
    tier: "Tier 2",
    endpointPrefix: "/v1/notify/*",
    sloP95Ms: 250,
    sloErrorRatePct: 1.5,
  },
];

// Deterministic 30-day window ending 2026-12-20
export const DATASET_DATES: string[] = Array.from({ length: 30 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 10, 21 + i)); // Nov 21, 2026 + i days
  return date.toISOString().slice(0, 10);
});

function buildRawMetrics(): RawDailyMetricRecord[] {
  const records: RawDailyMetricRecord[] = [];
  let seq = 1;

  DATASET_DATES.forEach((dateStr, dayIndex) => {
    const isWeekend = dayIndex % 7 === 0 || dayIndex % 7 === 6;
    const weekendFactor = isWeekend ? 0.84 : 1.04;
    const wave = Math.sin(dayIndex * 0.45) * 0.06;

    // 1. Auth Gateway: steady, healthy
    {
      const requests = Math.round(420_000 * weekendFactor * (1 + wave));
      const errors = Math.round(requests * (0.0016 + (dayIndex % 4) * 0.0001));
      records.push({
        id: `rec-${seq++}`,
        serviceSlug: "auth-gateway",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs: Number((41 + Math.sin(dayIndex * 0.7) * 4).toFixed(1)),
        costUsd: Number((requests * 0.00024).toFixed(2)),
        sourceBatch: `batch-${dateStr}`,
      });
    }

    // 2. Search: Significant deterioration in the final 10 days (dayIndex >= 20)
    {
      const isDegradedWindow = dayIndex >= 20;
      const degradationStep = isDegradedWindow ? (dayIndex - 19) / 10 : 0;
      const requests = Math.round(285_000 * weekendFactor * (1 + wave * 1.1));
      const errorRatio = isDegradedWindow
        ? 0.024 + degradationStep * 0.036 // jumps from ~0.6% to ~2.4%-6.0%
        : 0.0055 + (dayIndex % 3) * 0.0005;
      const errors = Math.round(requests * errorRatio);
      const p95LatencyMs = isDegradedWindow
        ? Number((310 + degradationStep * 215 + (dayIndex % 2) * 28).toFixed(1))
        : Number((132 + Math.cos(dayIndex * 0.5) * 11).toFixed(1));

      records.push({
        id: `rec-${seq++}`,
        serviceSlug: "search-api",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs,
        costUsd: Number((requests * 0.00062).toFixed(2)),
        sourceBatch: `batch-${dateStr}`,
      });
    }

    // 3. Billing Core: moderate traffic, 1 latency spike on day 14, negative cost anomaly on day 18
    {
      const requests = Math.round(145_000 * weekendFactor * (1 + wave * 0.8));
      const hasSpike = dayIndex === 14;
      const errors = Math.round(requests * (hasSpike ? 0.028 : 0.0085));
      const p95LatencyMs = hasSpike
        ? 342.5
        : Number((148 + Math.sin(dayIndex * 0.6) * 14).toFixed(1));
      const costUsd =
        dayIndex === 18
          ? -142.5 // Invalid negative cost record (preserved for Data Quality)
          : Number((requests * 0.00095).toFixed(2));

      records.push({
        id: `rec-${seq++}`,
        serviceSlug: "billing-core",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs,
        costUsd,
        sourceBatch: `batch-${dateStr}`,
      });
    }

    // 4. Checkout: healthy, 1 missing P95 on day 9
    {
      const requests = Math.round(190_000 * weekendFactor * (1 + wave));
      const errors = Math.round(requests * (0.0042 + (dayIndex % 5) * 0.0003));
      const p95LatencyMs =
        dayIndex === 9
          ? null
          : Number((108 + Math.cos(dayIndex * 0.4) * 9).toFixed(1));

      records.push({
        id: `rec-${seq++}`,
        serviceSlug: "checkout-service",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs,
        costUsd: Number((requests * 0.00072).toFixed(2)),
        sourceBatch: `batch-${dateStr}`,
      });
    }

    // 5. Analytics Ingest: highest volume, duplicate on day 11, conflicting record on day 24
    {
      const requests = Math.round(1_150_000 * weekendFactor * (1 + wave * 1.2));
      const errors = Math.round(requests * (0.0065 + (dayIndex % 4) * 0.0006));
      const p95LatencyMs = Number((88 + Math.sin(dayIndex * 0.8) * 10).toFixed(1));
      const costUsd = Number((requests * 0.00018).toFixed(2));

      const primaryRecord: RawDailyMetricRecord = {
        id: `rec-${seq++}`,
        serviceSlug: "analytics-ingest",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs,
        costUsd,
        sourceBatch: `batch-${dateStr}`,
      };
      records.push(primaryRecord);

      // Exact duplicate record on day 11
      if (dayIndex === 11) {
        records.push({
          ...primaryRecord,
          id: `rec-${seq++}`,
          sourceBatch: `batch-${dateStr}-retry`,
        });
      }

      // Conflicting service/date record on day 24
      if (dayIndex === 24) {
        records.push({
          id: `rec-${seq++}`,
          serviceSlug: "analytics-ingest",
          metricDate: dateStr,
          requests: requests + 42_500,
          errors: errors + 310,
          p95LatencyMs: Number(((p95LatencyMs ?? 90) + 14.2).toFixed(1)),
          costUsd: Number((costUsd + 7.65).toFixed(2)),
          sourceBatch: `batch-${dateStr}-backfill`,
        });
      }
    }

    // 6. Notifications: missing coverage on day 16, missing P95 on day 6 and day 22
    if (dayIndex !== 16) {
      const requests = Math.round(98_000 * weekendFactor * (1 + wave * 0.7));
      const errors = Math.round(requests * (0.0115 + (dayIndex % 3) * 0.001));
      const p95LatencyMs =
        dayIndex === 6 || dayIndex === 22
          ? null
          : Number((176 + Math.sin(dayIndex * 0.5) * 18).toFixed(1));

      records.push({
        id: `rec-${seq++}`,
        serviceSlug: "notifications",
        metricDate: dateStr,
        requests,
        errors,
        p95LatencyMs,
        costUsd: Number((requests * 0.00035).toFixed(2)),
        sourceBatch: `batch-${dateStr}`,
      });
    }
  });

  return records;
}

export const RAW_DAILY_METRICS: RawDailyMetricRecord[] = buildRawMetrics();
