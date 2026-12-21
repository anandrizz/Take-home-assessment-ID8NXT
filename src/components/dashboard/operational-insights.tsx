"use client";

import type { OperationalInsight } from "@/lib/opspulse-analytics";
import { StatusBadge } from "./status-badge";

export function OperationalInsights({
  insights = [],
  selectedService,
  onInspectService,
  isLoading,
  compact = false,
}: {
  selectedService: string;
  insights?: OperationalInsight[];
  onInspectService: (slug: string) => void;
  isLoading?: boolean;
  compact?: boolean;
}) {
  // Overview already reports excluded costs in the KPI strip.
  const findings = compact
    ? insights.filter((item) => item.severity !== "info")
    : insights;

  return (
    <section
      aria-label="What Needs Attention"
      className="min-w-0 rounded-lg border border-slate-200 bg-white"
    >
      <div className="panel-heading flex items-center justify-between gap-2">
        <div>
          <h2>What Needs Attention?</h2>
          <p>Final window vs early window</p>
        </div>
        {!isLoading && (
          <span className="shrink-0 text-xs text-slate-500">
            {findings.length}{" "}
            {compact ? "flagged" : findings.length === 1 ? "finding" : "findings"}
          </span>
        )}
      </div>
      {isLoading ? (
        <div className="m-4 h-72 animate-pulse rounded-lg bg-slate-100" />
      ) : findings.length === 0 ? (
        <p className="p-5 text-[13px] leading-5 text-slate-600">
          No {compact && "flagged "}findings for this selection. Check Service Health for
          current SLO status.
        </p>
      ) : (
        <div className={compact ? "space-y-4 p-4" : "grid gap-4 p-4 lg:grid-cols-2"}>
          {findings.map((item) => {
            const selected = selectedService === item.serviceSlug;
            const label = selected
              ? "Show all services"
              : `Filter page to ${item.serviceName}`;
            return (
              <article
                key={item.id}
                className="rounded-lg border border-slate-200 p-4 text-[13px] leading-5 text-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    title={label}
                    aria-label={label}
                    aria-pressed={selected}
                    onClick={() => onInspectService(selected ? "all" : item.serviceSlug)}
                    className="group rounded text-left"
                  >
                    <span className="block text-[11px] leading-4 tracking-wide text-slate-500 uppercase">
                      Service affected
                    </span>
                    <span className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-2 group-hover:text-blue-700">
                      {item.serviceName}
                      {selected && (
                        <span className="text-blue-700"> · Show all services</span>
                      )}
                    </span>
                  </button>
                  <StatusBadge
                    status={
                      item.severity === "critical"
                        ? "Critical"
                        : item.severity === "warning"
                          ? "Warning"
                          : "Notice"
                    }
                  />
                </div>
                <h3 className={compact ? "sr-only" : "mt-3 text-sm font-semibold"}>
                  {item.title}
                </h3>
                <dl className="mt-4 space-y-4">
                  <div>
                    <dt className="text-xs text-slate-500">What changed</dt>
                    <dd className="whitespace-pre-line leading-[18px]">
                      {item.whatChanged}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Why it matters</dt>
                    <dd>{item.whyItMatters}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Suggested investigation</dt>
                    <dd>{item.suggestedInvestigation}</dd>
                  </div>
                </dl>
                {item.comparison && (
                  <p className="mt-3.5 text-xs leading-4 text-slate-500">
                    Compared: {item.comparison}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
