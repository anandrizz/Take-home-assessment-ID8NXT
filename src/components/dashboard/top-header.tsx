"use client";

import { useId, useState, type ReactNode } from "react";
import * as Select from "@radix-ui/react-select";
import { Calendar, Check, ChevronDown, Server, RefreshCw, RotateCcw } from "lucide-react";
import { useDashboardData } from "@/hooks/use-dashboard-data";
import type { DashboardPayload, DateRangePreset } from "@/lib/opspulse-analytics";
import { cn } from "@/lib/utils";
import { ErrorBanner } from "./error-banner";

const ranges = [
  { value: "7d", label: "Last 7 days" },
  { value: "14d", label: "Last 14 days" },
  { value: "30d", label: "Last 30 days" },
];

function PageFilter({
  label,
  icon: Icon,
  value,
  options,
  onChange,
  disabled,
  title,
}: {
  label: string;
  icon: typeof Calendar;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  title?: string;
}) {
  const active = value !== "30d" && value !== "all";
  const selected = options.find((option) => option.value === value)?.label ?? value;
  return (
    <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger
        title={title}
        aria-label={`${label}, ${selected}`}
        className={cn(
          "inline-flex h-10 min-w-0 items-center gap-2 rounded-md border px-2.5 text-sm disabled:opacity-60 sm:h-8",
          label === "Filter by service" && "sm:min-w-38",
          active
            ? "border-blue-300 bg-blue-50 text-blue-800 hover:bg-blue-100"
            : "border-slate-200 bg-white text-slate-900 hover:bg-slate-50"
        )}
      >
        <Icon className="size-3.5 shrink-0 text-slate-500" aria-hidden="true" />
        <span className="truncate">
          <Select.Value>{selected}</Select.Value>
        </span>
        <Select.Icon className="ml-auto">
          <ChevronDown className="size-3.5 text-slate-500" />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          align="start"
          sideOffset={5}
          collisionPadding={10}
          className="z-50 max-h-[var(--radix-select-content-available-height)] min-w-[max(11rem,var(--radix-select-trigger-width))] overflow-hidden rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
        >
          <Select.Viewport>
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-[13px] font-medium text-slate-700 outline-none data-[highlighted]:bg-slate-100 data-[state=checked]:text-blue-700 sm:min-h-9"
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check className="size-4" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

export function RefreshControl({
  data,
  isFetching,
  isPending,
  refresh,
  failureCount,
}: Pick<
  ReturnType<typeof useDashboardData>,
  "data" | "isFetching" | "isPending" | "refresh" | "failureCount"
>) {
  const checked = data && new Date(data.meta.lastUpdated);
  const lastRead =
    checked &&
    checked.toLocaleDateString("en-US", {
      timeZone: "UTC",
      month: "short",
      day: "numeric",
      year: "numeric",
    }) +
      " · " +
      checked.toISOString().slice(11, 16);
  const status =
    isFetching || isPending
      ? failureCount
        ? "Retrying…"
        : data
          ? "Refreshing…"
          : "Loading…"
      : lastRead
        ? `${lastRead} UTC`
        : "Metrics unavailable";

  return (
    <button
      type="button"
      onClick={refresh}
      disabled={isFetching || !data}
      aria-label="Refresh metrics"
      title="Refresh metrics"
      className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-1 text-xs text-slate-500 hover:bg-slate-50 hover:text-blue-700"
    >
      <RefreshCw
        className={cn("size-3.5", isFetching && "animate-spin")}
        aria-hidden="true"
      />
      <span role="status" className="tabular-nums">
        {!isFetching && lastRead && "Updated "}
        <span className="text-slate-800">{status}</span>
      </span>
    </button>
  );
}

type PageState = {
  data?: DashboardPayload;
  isLoading: boolean;
  selectedService: string;
  selectService: (slug: string) => void;
};

export function DashboardView({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: (state: PageState) => ReactNode;
}) {
  const [range, setRange] = useState<DateRangePreset>("30d");
  const [selectedService, setSelectedService] = useState("all");
  const [previousOptions, setPreviousOptions] = useState<
    DashboardPayload["meta"]["availableServices"]
  >([]);
  const headingId = useId();
  const query = useDashboardData(range, selectedService);
  const { data, isError, isFetching, isPending, refresh } = query;
  const services = data?.meta.availableServices ?? previousOptions;
  const serviceName =
    selectedService === "all"
      ? "All services"
      : (services.find((s) => s.slug === selectedService)?.name ?? selectedService);
  const hasFilters = selectedService !== "all" || range !== "30d";

  function changeFilters(nextRange: DateRangePreset, slug: string) {
    // Keep only the options available while the new scope loads.
    setPreviousOptions(services);
    setRange(nextRange);
    setSelectedService(slug);
  }

  function selectService(slug: string) {
    changeFilters(range, slug);
    const heading = document.getElementById(headingId);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="space-y-5">
      <header className="space-y-5">
        <div>
          <h1
            id={headingId}
            tabIndex={-1}
            className="scroll-mt-20 text-xl font-semibold tracking-tight outline-none"
          >
            {title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div
          role="group"
          aria-label="Page filters"
          className="flex min-h-13 flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-slate-200 bg-white p-2"
        >
          <PageFilter
            label="Select date range"
            title={
              data?.meta.startDate
                ? `${data.meta.startDate} – ${data.meta.endDate}`
                : undefined
            }
            icon={Calendar}
            value={range}
            options={ranges}
            onChange={(value) => changeFilters(value as DateRangePreset, selectedService)}
          />
          <PageFilter
            label="Filter by service"
            icon={Server}
            value={selectedService}
            options={[
              { value: "all", label: "All services" },
              ...services.map((s) => ({ value: s.slug, label: s.name })),
            ]}
            disabled={!services.length && selectedService === "all"}
            onChange={(slug) => changeFilters(range, slug)}
          />
          <button
            disabled={!hasFilters}
            type="button"
            onClick={() => {
              changeFilters("30d", "all");
              document.getElementById(headingId)?.focus({ preventScroll: true });
            }}
            title="Show all services for the last 30 days"
            className="inline-flex min-h-8 items-center gap-1.5 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-50 disabled:text-slate-500 disabled:hover:bg-transparent"
          >
            <RotateCcw aria-hidden="true" className="size-3.5" />
            Reset filters
          </button>
          <div className="flex flex-wrap items-center gap-x-2 px-0.5 text-xs text-slate-500 md:ml-auto">
            <RefreshControl {...query} />
            <span aria-hidden="true" className="hidden text-slate-300 sm:inline">
              /
            </span>
            <span
              role="status"
              className="py-1"
              title={data ? `${data.meta.startDate} – ${data.meta.endDate}` : undefined}
            >
              Scope: <span className="text-slate-900">{serviceName}</span>
              {data?.meta.startDate && (
                <span className="sr-only">
                  , {data.meta.startDate} – {data.meta.endDate}
                </span>
              )}
            </span>
          </div>
        </div>
      </header>
      {isError && !isFetching && <ErrorBanner hasData={!!data} onRetry={refresh} />}
      {data?.meta.recordCount === 0 ? (
        <section
          className="rounded-xl border border-slate-200 bg-white p-8 text-center"
          role="status"
        >
          <h2 className="text-sm font-semibold">No telemetry for this selection</h2>
          <p className="mt-1 text-sm text-slate-600">
            {hasFilters
              ? "Reset the page filters or choose another service."
              : "Refresh to check for new records."}
          </p>
        </section>
      ) : (
        (isPending || data) &&
        children({ data, isLoading: isPending, selectedService, selectService })
      )}
    </div>
  );
}
