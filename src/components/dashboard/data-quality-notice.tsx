"use client";

import { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight, Database } from "lucide-react";
import type { DataQualitySummary } from "@/lib/opspulse-analytics";

export function DataQualityNotice({
  dataQuality,
  isLoading,
}: {
  dataQuality?: DataQualitySummary;
  isLoading?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  if (isLoading || !dataQuality) {
    return null;
  }

  return (
    <section
      aria-label="Data Quality Notice"
      className="rounded-lg border border-slate-200/80 bg-white"
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-3 px-4 py-4 sm:px-6 text-left transition-colors hover:bg-slate-50/80"
      >
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          {dataQuality.totalIssues > 0 ? (
            <AlertTriangle
              className="h-4 w-4 text-amber-600 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <Database className="h-4 w-4 text-slate-400 shrink-0" aria-hidden="true" />
          )}
          <span className="text-xs font-semibold text-slate-800">
            Data Quality Notice
          </span>
          <span className="text-xs text-slate-600">
            {dataQuality.totalIssues > 0
              ? `${dataQuality.totalIssues} ${dataQuality.totalIssues === 1 ? "issue" : "issues"} in this selection`
              : "No telemetry anomalies detected in current window"}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 shrink-0">
          <span>{expanded ? "Hide details" : "Show details"}</span>
          {expanded ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-200 px-5 py-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Duplicate Records
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {dataQuality.duplicateRecords}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Conflicting Records
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {dataQuality.conflictingRecords}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Missing P95 Values
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {dataQuality.missingP95Values}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Negative Cost Values
              </div>
              <div className="mt-1 text-lg font-semibold text-amber-700 tabular-nums">
                {dataQuality.negativeCostValues}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
              <div className="text-[11px] font-medium text-slate-500">
                Missing Coverage
              </div>
              <div className="mt-1 text-lg font-semibold text-slate-900 tabular-nums">
                {dataQuality.missingDailyCoverage}
              </div>
            </div>
          </div>

          {dataQuality.details.length > 0 && (
            <div className="mt-4 max-h-56 overflow-y-auto rounded-lg border border-slate-200/80">
              <ul className="divide-y divide-slate-200/70 text-xs">
                {dataQuality.details.map((detail, idx) => (
                  <li
                    key={`${detail.type}-${detail.serviceSlug}-${detail.metricDate}-${idx}`}
                    className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900">
                        {detail.serviceName}
                      </span>{" "}
                      <span className="text-slate-400">·</span>{" "}
                      <span className="font-mono text-slate-500">
                        {detail.metricDate}
                      </span>
                      <p className="text-slate-600">{detail.description}</p>
                    </div>
                    <span className="w-fit rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-600 shrink-0">
                      {detail.type.replace("_", " ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
