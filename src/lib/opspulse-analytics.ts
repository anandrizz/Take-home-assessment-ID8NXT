export type DateRangePreset = "7d" | "14d" | "30d";
export type HealthStatus = "Healthy" | "Warning" | "Critical";

export interface TelemetryRecord {
  date: string;
  service: string;
  region: string;
  requests: number;
  errors: number;
  p95_ms: number | null;
  cost_usd: number;
}

export interface ServiceMetadata {
  slug: string;
  name: string;
  region: string;
  tier: "Tier 0" | "Tier 1" | "Tier 2";
  sloP95Ms: number;
  sloErrorRatePct: number;
}

interface SupabaseServiceRow {
  slug: string;
  name: string;
  region: string;
  tier: string;
  slo_p95_ms: number;
  slo_error_rate_pct: number;
}

interface SupabaseMetricRow {
  service_slug: string;
  metric_date: string;
  region: string;
  requests: number;
  errors: number;
  p95_latency_ms: number | null;
  cost_usd: number;
}

async function fetchSupabaseTable<T>(table: string, query: string): Promise<T[]> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SECRET_KEY environment variables.");
  }

  const baseUrl = supabaseUrl.replace(/\/+$/, "");
  const res = await fetch(`${baseUrl}/rest/v1/${table}?${query}`, {
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      Accept: "application/json",
    },
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Supabase query failed for ${table} (${res.status}): ${body}`);
  }

  return (await res.json()) as T[];
}

export interface DashboardQuery {
  range?: DateRangePreset;
  service?: string;
}

export interface DashboardKpis {
  totalRequests: number;
  totalErrors: number;
  errorRatePct: number;
  errorRateStatus: HealthStatus;
  avgP95LatencyMs: number | null;
  p95SampleCount: number;
  p95AggregationMethod: string;
  totalCostUsd: number;
  excludedNegativeCostCount: number;
  excludedNegativeCostSum: number;
}

export interface DailyTimeSeriesPoint {
  date: string;
  label: string;
  requests: number;
  errors: number;
  errorRatePct: number;
  avgP95LatencyMs: number | null;
  isErrorSpike: boolean;
  isLatencySpike: boolean;
}

export interface ServiceHealthRow {
  slug: string;
  name: string;
  ownerTeam: string;
  tier: string;
  endpointPrefix: string;
  totalRequests: number;
  totalErrors: number;
  errorRatePct: number;
  avgP95LatencyMs: number | null;
  totalCostUsd: number;
  healthStatus: HealthStatus;
  sloP95Ms: number;
  sloErrorRatePct: number;
  daysCovered: number;
}

export interface OperationalInsight {
  id: string;
  severity: "critical" | "warning" | "info";
  serviceSlug: string;
  serviceName: string;
  title: string;
  whatChanged: string;
  whyItMatters: string;
  suggestedInvestigation: string;
  comparison?: string;
}

export interface DataQualityIssueDetail {
  type:
    | "duplicate"
    | "conflicting"
    | "missing_p95"
    | "negative_cost"
    | "missing_coverage";
  serviceSlug: string;
  serviceName: string;
  metricDate: string;
  description: string;
}

export interface DataQualitySummary {
  totalIssues: number;
  duplicateRecords: number;
  conflictingRecords: number;
  missingP95Values: number;
  negativeCostValues: number;
  missingDailyCoverage: number;
  details: DataQualityIssueDetail[];
}

export interface DashboardPayload {
  kpis: DashboardKpis;
  timeSeries: DailyTimeSeriesPoint[];
  services: ServiceHealthRow[];
  insights: OperationalInsight[];
  dataQuality: DataQualitySummary;
  meta: {
    lastUpdated: string;
    range: DateRangePreset;
    startDate: string;
    endDate: string;
    selectedService: string;
    availableServices: Array<{ slug: string; name: string; tier: string }>;
    dataSource: "supabase";
    recordCount: number;
  };
}

function formatShortDate(dateStr: string): string {
  const [, month, day] = dateStr.split("-");
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthIdx = Math.max(0, Math.min(11, Number(month) - 1));
  return `${monthNames[monthIdx]} ${Number(day)}`;
}

export function calculateHealthStatus(
  errorRatePct: number,
  avgP95LatencyMs: number | null,
  sloP95Ms: number,
  sloErrorRatePct: number
): HealthStatus {
  const p95Ratio = avgP95LatencyMs !== null ? avgP95LatencyMs / sloP95Ms : 0;
  const errRatio = errorRatePct / sloErrorRatePct;

  if (errRatio >= 2 || p95Ratio >= 1.5 || errorRatePct >= 2.5) {
    return "Critical";
  }
  if (errRatio >= 1 || p95Ratio >= 1.1 || errorRatePct >= 1.0) {
    return "Warning";
  }
  return "Healthy";
}

async function loadSourceData(): Promise<{
  serviceDefs: ServiceMetadata[];
  records: TelemetryRecord[];
  dataSource: "supabase";
}> {
  const [dbServices, dbMetrics] = await Promise.all([
    fetchSupabaseTable<SupabaseServiceRow>(
      "services",
      "select=slug,name,region,tier,slo_p95_ms,slo_error_rate_pct&order=id.asc"
    ),
    fetchSupabaseTable<SupabaseMetricRow>(
      "service_daily_metrics",
      "select=service_slug,metric_date,region,requests,errors,p95_latency_ms,cost_usd&order=metric_date.asc&limit=5000"
    ),
  ]);

  return {
    serviceDefs: dbServices.map((s) => ({
      slug: s.slug,
      name: s.name,
      region: s.region,
      tier: (s.tier as ServiceMetadata["tier"]) || "Tier 1",
      sloP95Ms: s.slo_p95_ms,
      sloErrorRatePct: s.slo_error_rate_pct,
    })),
    records: dbMetrics.map((m) => ({
      date: String(m.metric_date),
      service: m.service_slug,
      region: m.region,
      requests: m.requests,
      errors: m.errors,
      p95_ms: m.p95_latency_ms,
      cost_usd: m.cost_usd,
    })),
    dataSource: "supabase",
  };
}

export async function getDashboardData(
  query: DashboardQuery = {}
): Promise<DashboardPayload> {
  const range: DateRangePreset = query.range ?? "30d";
  const selectedService = query.service ?? "all";

  const { serviceDefs, records, dataSource } = await loadSourceData();
  const serviceMap = new Map(serviceDefs.map((s) => [s.slug, s]));

  const allDates = Array.from(new Set(records.map((r) => r.date))).sort();
  const daysCount = range === "7d" ? 7 : range === "14d" ? 14 : 30;
  const activeDates = allDates.slice(-daysCount);
  const activeDateSet = new Set(activeDates);
  const startDate = activeDates[0] ?? "";
  const endDate = activeDates[activeDates.length - 1] ?? "";

  const dateFilteredRecords = records.filter((r) => activeDateSet.has(r.date));
  const scopedRecords =
    selectedService === "all"
      ? dateFilteredRecords
      : dateFilteredRecords.filter(
          (r) => r.service.toLowerCase() === selectedService.toLowerCase()
        );

  // 1. KPIs
  let totalRequests = 0;
  let totalErrors = 0;
  let p95Sum = 0;
  let p95SampleCount = 0;
  let totalCostUsd = 0;
  let excludedNegativeCostCount = 0;
  let excludedNegativeCostSum = 0;
  const negativeCosts = new Map<string, TelemetryRecord[]>();

  for (const r of scopedRecords) {
    totalRequests += r.requests;
    totalErrors += r.errors;
    if (r.p95_ms !== null && Number.isFinite(r.p95_ms)) {
      p95Sum += r.p95_ms;
      p95SampleCount += 1;
    }
    if (r.cost_usd < 0) {
      excludedNegativeCostCount += 1;
      excludedNegativeCostSum += r.cost_usd;
      const slug = r.service.toLowerCase();
      const group = negativeCosts.get(slug) ?? [];
      group.push(r);
      negativeCosts.set(slug, group);
    } else {
      totalCostUsd += r.cost_usd;
    }
  }

  const errorRatePct = totalRequests > 0 ? (totalErrors / totalRequests) * 100 : 0;
  const errorRateStatus: HealthStatus =
    errorRatePct >= 2.5 ? "Critical" : errorRatePct >= 1.0 ? "Warning" : "Healthy";
  const avgP95LatencyMs =
    p95SampleCount > 0 ? Number((p95Sum / p95SampleCount).toFixed(1)) : null;

  // 2. Daily Time Series + Spike Detection
  const byDate = new Map<string, TelemetryRecord[]>();
  for (const d of activeDates) byDate.set(d, []);
  for (const r of scopedRecords) {
    const list = byDate.get(r.date);
    if (list) list.push(r);
  }

  const rawPoints = activeDates.map((date) => {
    const dayRecords = byDate.get(date) ?? [];
    const req = dayRecords.reduce((acc, r) => acc + r.requests, 0);
    const err = dayRecords.reduce((acc, r) => acc + r.errors, 0);
    const p95Values = dayRecords
      .map((r) => r.p95_ms)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const avgP95 =
      p95Values.length > 0
        ? Number((p95Values.reduce((a, b) => a + b, 0) / p95Values.length).toFixed(1))
        : null;
    return {
      date,
      label: formatShortDate(date),
      requests: req,
      errors: err,
      errorRatePct: req > 0 ? Number(((err / req) * 100).toFixed(2)) : 0,
      avgP95LatencyMs: avgP95,
    };
  });

  const errorRates = rawPoints.map((p) => p.errorRatePct);
  const errMean = errorRates.reduce((a, b) => a + b, 0) / Math.max(1, errorRates.length);
  const errStd = Math.sqrt(
    errorRates.reduce((a, b) => a + (b - errMean) ** 2, 0) /
      Math.max(1, errorRates.length)
  );

  const p95Points = rawPoints
    .map((p) => p.avgP95LatencyMs)
    .filter((v): v is number => v !== null);
  const p95Mean = p95Points.reduce((a, b) => a + b, 0) / Math.max(1, p95Points.length);
  const p95Std = Math.sqrt(
    p95Points.reduce((a, b) => a + (b - p95Mean) ** 2, 0) / Math.max(1, p95Points.length)
  );

  const timeSeries: DailyTimeSeriesPoint[] = rawPoints.map((p) => ({
    ...p,
    isErrorSpike:
      p.errorRatePct > errMean + Math.max(0.25, 1.35 * errStd) && p.errorRatePct >= 0.8,
    isLatencySpike:
      p.avgP95LatencyMs !== null &&
      p.avgP95LatencyMs > p95Mean + Math.max(25, 1.35 * p95Std),
  }));

  // 3. Service Health Table
  const targetServices =
    selectedService === "all"
      ? serviceDefs
      : serviceDefs.filter((s) => s.slug === selectedService);

  const serviceRows: ServiceHealthRow[] = targetServices.map((svc) => {
    const svcRecords = scopedRecords.filter(
      (r) => r.service.toLowerCase() === svc.slug.toLowerCase()
    );
    const req = svcRecords.reduce((a, r) => a + r.requests, 0);
    const err = svcRecords.reduce((a, r) => a + r.errors, 0);
    const p95Vals = svcRecords
      .map((r) => r.p95_ms)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const avgP95 =
      p95Vals.length > 0
        ? Number((p95Vals.reduce((a, b) => a + b, 0) / p95Vals.length).toFixed(1))
        : null;
    const cost = svcRecords.reduce((a, r) => a + (r.cost_usd >= 0 ? r.cost_usd : 0), 0);
    const errPct = req > 0 ? Number(((err / req) * 100).toFixed(2)) : 0;
    const uniqueDays = new Set(svcRecords.map((r) => r.date)).size;

    return {
      slug: svc.slug,
      name: svc.name,
      ownerTeam: svc.region,
      tier: svc.tier,
      endpointPrefix: `/${svc.slug}/*`,
      totalRequests: req,
      totalErrors: err,
      errorRatePct: errPct,
      avgP95LatencyMs: avgP95,
      totalCostUsd: Number(cost.toFixed(2)),
      healthStatus: calculateHealthStatus(
        errPct,
        avgP95,
        svc.sloP95Ms,
        svc.sloErrorRatePct
      ),
      sloP95Ms: svc.sloP95Ms,
      sloErrorRatePct: svc.sloErrorRatePct,
      daysCovered: uniqueDays,
    };
  });

  // 4. Operational Insights ("What Needs Attention?")
  const insights: OperationalInsight[] = [];
  const splitIndex = Math.max(
    1,
    activeDates.length - Math.min(10, Math.floor(activeDates.length / 3))
  );
  const baselineDates = new Set(activeDates.slice(0, splitIndex));
  const recentDates = new Set(activeDates.slice(splitIndex));

  for (const svc of targetServices) {
    const svcRecords = scopedRecords.filter(
      (r) => r.service.toLowerCase() === svc.slug.toLowerCase()
    );
    const baseRecs = svcRecords.filter((r) => baselineDates.has(r.date));
    const recentRecs = svcRecords.filter((r) => recentDates.has(r.date));

    if (baseRecs.length > 0 && recentRecs.length > 0) {
      const baseReq = baseRecs.reduce((a, r) => a + r.requests, 0);
      const baseErr = baseRecs.reduce((a, r) => a + r.errors, 0);
      const baseErrPct = baseReq > 0 ? (baseErr / baseReq) * 100 : 0;

      const recReq = recentRecs.reduce((a, r) => a + r.requests, 0);
      const recErr = recentRecs.reduce((a, r) => a + r.errors, 0);
      const recErrPct = recReq > 0 ? (recErr / recReq) * 100 : 0;

      const baseP95Vals = baseRecs
        .map((r) => r.p95_ms)
        .filter((v): v is number => v !== null);
      const recP95Vals = recentRecs
        .map((r) => r.p95_ms)
        .filter((v): v is number => v !== null);

      const baseP95 =
        baseP95Vals.length > 0
          ? baseP95Vals.reduce((a, b) => a + b, 0) / baseP95Vals.length
          : null;
      const recP95 =
        recP95Vals.length > 0
          ? recP95Vals.reduce((a, b) => a + b, 0) / recP95Vals.length
          : null;

      const errJump = recErrPct - baseErrPct;
      const p95JumpPct = baseP95 && recP95 ? ((recP95 - baseP95) / baseP95) * 100 : 0;

      if (errJump >= 0.8 || p95JumpPct >= 45) {
        const metric =
          errJump >= 0.8 && p95JumpPct >= 45
            ? "Error rate and P95 latency"
            : errJump >= 0.8
              ? "Error rate"
              : "P95 latency";
        insights.push({
          id: `insight-degradation-${svc.slug}`,
          severity: recErrPct >= 1.5 || p95JumpPct >= 100 ? "critical" : "warning",
          serviceSlug: svc.slug,
          serviceName: svc.name,
          title: `${metric} increased for ${svc.name} in the final ${recentDates.size} days`,
          whatChanged: [
            baseP95 !== null && recP95 !== null
              ? `P95 latency ${baseP95.toFixed(0)} ms → ${recP95.toFixed(0)} ms${baseP95 > 0 ? ` (${p95JumpPct >= 0 ? "+" : ""}${p95JumpPct.toFixed(0)}%)` : ""}`
              : "",
            `Error rate ${baseErrPct.toFixed(2)}% → ${recErrPct.toFixed(2)}% (${errJump >= 0 ? "+" : ""}${errJump.toFixed(2)} pts)`,
          ]
            .filter(Boolean)
            .join("\n"),
          whyItMatters: `Users may see delays or failed requests. The service targets are ${svc.sloErrorRatePct}% errors and ${svc.sloP95Ms} ms P95 latency.`,
          suggestedInvestigation: `Check ${svc.name} error logs and latency traces in ${svc.region} since ${activeDates[splitIndex]}. Review recent deployments and upstream timeouts. These metrics alone cannot confirm the cause.`,
          comparison: `${formatShortDate(startDate)}–${formatShortDate(activeDates[splitIndex - 1])} (first ${baselineDates.size} days) vs ${formatShortDate(activeDates[splitIndex])}–${formatShortDate(endDate)} (final ${recentDates.size} days)`,
        });
      }
    }
  }

  for (const [slug, group] of negativeCosts) {
    const service = serviceMap.get(slug);
    const amount = group.reduce((sum, record) => sum + record.cost_usd, 0);
    insights.push({
      id: `insight-negative-cost-${slug}`,
      severity: "info",
      serviceSlug: service?.slug ?? slug,
      serviceName: service?.name ?? group[0].service,
      title: "Negative costs excluded from spend totals",
      whatChanged: `Total cost excludes ${group.length} ${group.length === 1 ? "record" : "records"} totaling ${amount.toFixed(2)} USD.`,
      whyItMatters: "Negative amounts can understate infrastructure spend.",
      suggestedInvestigation: `Check the billing export for credits or sign errors, starting with ${group[0].date}.`,
    });
  }

  // 5. Data Quality Detection (non-destructive, inspects scopedRecords)
  const details: DataQualityIssueDetail[] = [];
  const seenKeys = new Map<string, TelemetryRecord[]>();

  for (const r of scopedRecords) {
    const normalizedSlug = r.service.toLowerCase();
    const key = `${normalizedSlug}::${r.date}`;
    const list = seenKeys.get(key) ?? [];
    list.push(r);
    seenKeys.set(key, list);

    if (r.p95_ms === null) {
      const svcName = serviceMap.get(normalizedSlug)?.name ?? r.service;
      details.push({
        type: "missing_p95",
        serviceSlug: normalizedSlug,
        serviceName: svcName,
        metricDate: r.date,
        description: `Missing P95 latency measurement (${r.region}); excluded from mean P95 calculation.`,
      });
    }

    if (r.cost_usd < 0) {
      const svcName = serviceMap.get(normalizedSlug)?.name ?? r.service;
      details.push({
        type: "negative_cost",
        serviceSlug: normalizedSlug,
        serviceName: svcName,
        metricDate: r.date,
        description: `Negative cost value ($${r.cost_usd.toFixed(2)}) detected; excluded from Total Cost KPI.`,
      });
    }
  }

  let duplicateRecords = 0;
  let conflictingRecords = 0;

  for (const [, group] of seenKeys.entries()) {
    if (group.length <= 1) continue;
    const first = group[0];
    const normalizedSlug = first.service.toLowerCase();
    const svcName = serviceMap.get(normalizedSlug)?.name ?? first.service;
    for (let i = 1; i < group.length; i++) {
      const item = group[i];
      const isExactDup =
        item.service === first.service &&
        item.requests === first.requests &&
        item.errors === first.errors &&
        item.p95_ms === first.p95_ms &&
        item.cost_usd === first.cost_usd;

      if (isExactDup) {
        duplicateRecords += 1;
        details.push({
          type: "duplicate",
          serviceSlug: normalizedSlug,
          serviceName: svcName,
          metricDate: item.date,
          description: `Exact duplicate record (${item.requests.toLocaleString()} requests, $${item.cost_usd.toFixed(2)}).`,
        });
      } else {
        conflictingRecords += 1;
        details.push({
          type: "conflicting",
          serviceSlug: normalizedSlug,
          serviceName: svcName,
          metricDate: item.date,
          description: `Conflicting record for ${item.date} (${item.service} vs ${first.service}): ${first.requests.toLocaleString()} vs ${item.requests.toLocaleString()} requests.`,
        });
      }
    }
  }

  let missingDailyCoverage = 0;
  for (const svc of targetServices) {
    for (const d of activeDates) {
      if (!seenKeys.has(`${svc.slug}::${d}`)) {
        missingDailyCoverage += 1;
        details.push({
          type: "missing_coverage",
          serviceSlug: svc.slug,
          serviceName: svc.name,
          metricDate: d,
          description: `No telemetry record received for ${svc.name} on ${d}.`,
        });
      }
    }
  }

  const missingP95Values = details.filter((d) => d.type === "missing_p95").length;
  const negativeCostValues = details.filter((d) => d.type === "negative_cost").length;

  return {
    kpis: {
      totalRequests,
      totalErrors,
      errorRatePct: Number(errorRatePct.toFixed(2)),
      errorRateStatus,
      avgP95LatencyMs,
      p95SampleCount,
      p95AggregationMethod: "Mean of available daily P95",
      totalCostUsd: Number(totalCostUsd.toFixed(2)),
      excludedNegativeCostCount,
      excludedNegativeCostSum: Number(excludedNegativeCostSum.toFixed(2)),
    },
    timeSeries,
    services: serviceRows,
    insights,
    dataQuality: {
      totalIssues:
        duplicateRecords +
        conflictingRecords +
        missingP95Values +
        negativeCostValues +
        missingDailyCoverage,
      duplicateRecords,
      conflictingRecords,
      missingP95Values,
      negativeCostValues,
      missingDailyCoverage,
      details,
    },
    meta: {
      lastUpdated: new Date().toISOString(),
      range,
      startDate,
      endDate,
      selectedService,
      availableServices: serviceDefs.map((s) => ({
        slug: s.slug,
        name: s.name,
        tier: s.tier,
      })),
      dataSource,
      recordCount: scopedRecords.length,
    },
  };
}
