"use client";

import { useMemo, useRef, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ArrowUpDown, Search, X } from "lucide-react";
import type { ServiceHealthRow } from "@/lib/opspulse-analytics";
import { cn, formatCompactNumber, formatCurrencyUsd } from "@/lib/utils";
import { StatusBadge } from "./status-badge";

const columnHelper = createColumnHelper<ServiceHealthRow>();

function SortIcon({ direction }: { direction: false | "asc" | "desc" }) {
  if (direction === "asc") return <ArrowUp className="h-3.5 w-3.5 text-blue-600" />;
  if (direction === "desc") return <ArrowDown className="h-3.5 w-3.5 text-blue-600" />;
  return <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />;
}

export function ServiceHealthTable({
  services,
  selectedService,
  onSelectService,
  isLoading,
}: {
  services?: ServiceHealthRow[];
  selectedService: string;
  onSelectService: (slug: string) => void;
  isLoading?: boolean;
}) {
  const [sorting, setSorting] = useState<SortingState>([
    { id: "errorRatePct", desc: true },
  ]);
  const searchInput = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");

  function clearSearch() {
    setSearchQuery("");
    searchInput.current?.focus();
  }

  const filteredData = useMemo(() => {
    const list = services ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.ownerTeam.toLowerCase().includes(q) ||
        s.tier.toLowerCase().includes(q)
    );
  }, [services, searchQuery]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", {
        header: "Service",
        cell: (info) => {
          const row = info.row.original;
          return (
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-medium text-slate-900 truncate">{row.name}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 shrink-0">
                  {row.tier}
                </span>
              </div>
              <div className="text-xs text-slate-500 truncate">
                {row.ownerTeam} · <span className="font-mono">{row.endpointPrefix}</span>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor("totalRequests", {
        header: "Total Requests",
        cell: (info) => (
          <span className="font-medium text-slate-900 tabular-nums">
            {formatCompactNumber(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor("errorRatePct", {
        header: "Error Rate",
        cell: (info) => {
          const val = info.getValue();
          return (
            <span
              className={cn(
                "font-medium tabular-nums",
                val >= 2.5
                  ? "text-red-700"
                  : val >= 1.0
                    ? "text-amber-700"
                    : "text-slate-900"
              )}
            >
              {val.toFixed(2)}%
            </span>
          );
        },
      }),
      columnHelper.accessor((row) => row.avgP95LatencyMs ?? undefined, {
        id: "avgP95LatencyMs",
        sortUndefined: "last",
        sortDescFirst: true,
        header: "Avg P95 Latency",
        cell: (info) => {
          const val = info.getValue();
          return (
            <span className="text-slate-700 tabular-nums">
              {val !== undefined ? `${val} ms` : "—"}
            </span>
          );
        },
      }),
      columnHelper.accessor("totalCostUsd", {
        header: "Total Cost",
        cell: (info) => (
          <span className="text-slate-700 tabular-nums">
            {formatCurrencyUsd(info.getValue())}
          </span>
        ),
      }),
      columnHelper.accessor((row) => (row.daysCovered ? row.healthStatus : undefined), {
        id: "healthStatus",
        sortDescFirst: false,
        sortUndefined: "last",
        header: "Health",
        sortingFn: (a, b) => {
          const severity = { Critical: 0, Warning: 1, Healthy: 2 };
          return severity[a.original.healthStatus] - severity[b.original.healthStatus];
        },
        cell: (info) => <StatusBadge status={info.getValue() ?? null} />,
      }),
    ],
    []
  );

  const table = useReactTable({
    data: filteredData,
    getRowId: (service) => service.slug,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  if (isLoading) {
    return (
      <section className="rounded-lg border border-slate-200/80 bg-white p-6">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
        <div className="mt-4 space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 w-full animate-pulse rounded bg-slate-100" />
          ))}
        </div>
      </section>
    );
  }

  const order = sorting
    .map(({ id, desc }) => {
      const label = table.getColumn(id)?.columnDef.header;
      if (id === "healthStatus") return desc ? "Healthy first" : "Critical first";
      return `${label} ${desc ? "descending" : "ascending"}`;
    })
    .join(", then ");

  return (
    <section
      aria-label="Service health breakdown"
      className="overflow-hidden rounded-lg border border-slate-200/80 bg-white"
    >
      <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Service Health</h2>
          <p className="mt-1 text-xs text-slate-600">
            {selectedService === "all"
              ? "Select a row to filter this page to one service."
              : "Select the highlighted row to show all services on this page."}
          </p>
          <p
            role="status"
            aria-atomic="true"
            className="mt-1 text-xs text-slate-600 tabular-nums"
          >
            <span className="font-medium text-slate-800">
              {filteredData.length} of {services?.length}{" "}
              {services?.length === 1 ? "service" : "services"}
            </span>
            {" · "}
            {order ? `Sorted by ${order}` : "Default order"}
          </p>
        </div>

        <div className="relative w-full shrink-0 lg:w-64">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            ref={searchInput}
            type="text"
            onKeyDown={(e) => {
              if (e.key === "Escape") clearSearch();
            }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search this table"
            aria-label="Search this table by service, region or tier"
            className={cn(
              "h-10 w-full rounded-lg border pl-8 pr-9 text-base text-slate-900 placeholder:text-slate-500 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15 sm:h-9 sm:text-[13px]",
              searchQuery
                ? "border-blue-300 bg-blue-50"
                : "border-slate-200 bg-slate-50/70"
            )}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear service search"
              className="absolute right-0 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-600 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filteredData.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-sm font-medium text-slate-900">No matching services found</p>
          <p className="mt-1 text-xs text-slate-500">
            {searchQuery
              ? "Clear the table search or try another service, region or tier."
              : "Try another service or reset the page filters."}
          </p>
        </div>
      ) : (
        <>
          {/* Mobile card list */}
          <div className="divide-y divide-slate-200 sm:hidden">
            {table.getRowModel().rows.map((row) => {
              const svc = row.original;
              const isSelected = selectedService === svc.slug;
              return (
                <button
                  key={svc.slug}
                  aria-pressed={isSelected}
                  type="button"
                  onClick={() => onSelectService(isSelected ? "all" : svc.slug)}
                  className={cn(
                    "w-full px-4 py-3.5 text-left transition-colors",
                    isSelected ? "bg-blue-50/70" : "hover:bg-slate-50"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 truncate">
                        {svc.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {svc.ownerTeam} · {svc.tier}
                      </div>
                    </div>
                    <StatusBadge status={svc.daysCovered ? svc.healthStatus : null} />
                  </div>
                  {svc.daysCovered > 0 && (
                    <div className="mt-3 grid grid-cols-2 gap-2 text-xs tabular-nums">
                      <div>
                        <span className="text-slate-500">Requests: </span>
                        <span className="font-medium text-slate-800">
                          {formatCompactNumber(svc.totalRequests)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Error Rate: </span>
                        <span className="font-medium text-slate-800">
                          {svc.errorRatePct.toFixed(2)}%
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Avg P95: </span>
                        <span className="font-medium text-slate-800">
                          {svc.avgP95LatencyMs !== null
                            ? `${svc.avgP95LatencyMs} ms`
                            : "—"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Cost: </span>
                        <span className="font-medium text-slate-800">
                          {formatCurrencyUsd(svc.totalCostUsd)}
                        </span>
                      </div>
                    </div>
                  )}
                  <span className="mt-3 block text-xs font-medium text-blue-700">
                    {isSelected ? "Show all services" : "Filter page to this service"}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Desktop & Tablet table */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr
                    key={headerGroup.id}
                    className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500"
                  >
                    {headerGroup.headers.map((header) => {
                      const canSort = header.column.getCanSort();
                      const sorted = header.column.getIsSorted();
                      const next = header.column.getNextSortingOrder();
                      const action = !next
                        ? "Clear sort"
                        : header.id === "healthStatus"
                          ? next === "asc"
                            ? "Critical first"
                            : "Healthy first"
                          : next === "asc"
                            ? "Sort ascending"
                            : "Sort descending";
                      return (
                        <th
                          key={header.id}
                          scope="col"
                          aria-sort={
                            sorted && header.column.getSortIndex() === 0
                              ? sorted === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                          className={cn(
                            "px-4 py-1 font-medium whitespace-nowrap",
                            sorted && "bg-blue-50"
                          )}
                        >
                          {canSort ? (
                            <button
                              type="button"
                              onClick={header.column.getToggleSortingHandler()}
                              title={action}
                              aria-label={`${header.column.columnDef.header}. ${action}`}
                              className={cn(
                                "inline-flex min-h-9 items-center gap-1.5 rounded hover:text-blue-800",
                                sorted ? "font-semibold text-blue-800" : "text-slate-600"
                              )}
                            >
                              <span>
                                {flexRender(
                                  header.column.columnDef.header,
                                  header.getContext()
                                )}
                              </span>
                              <SortIcon direction={sorted} />
                            </button>
                          ) : (
                            flexRender(
                              header.column.columnDef.header,
                              header.getContext()
                            )
                          )}
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {table.getRowModel().rows.map((row) => {
                  const isSelected = selectedService === row.original.slug;
                  return (
                    <tr
                      key={row.id}
                      onClick={() =>
                        onSelectService(isSelected ? "all" : row.original.slug)
                      }
                      className={cn(
                        "cursor-pointer transition-colors focus-within:bg-blue-50",
                        isSelected
                          ? "bg-blue-50/60 hover:bg-blue-50/80"
                          : "hover:bg-slate-50/90"
                      )}
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3.5 align-middle">
                          {cell.column.id === "name" ? (
                            <button
                              type="button"
                              aria-pressed={isSelected}
                              aria-label={
                                isSelected
                                  ? `Show all services instead of ${row.original.name}`
                                  : `Filter page to ${row.original.name}`
                              }
                              className="rounded text-left"
                            >
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </button>
                          ) : !row.original.daysCovered &&
                            cell.column.id !== "healthStatus" ? (
                            "—"
                          ) : (
                            flexRender(cell.column.columnDef.cell, cell.getContext())
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
