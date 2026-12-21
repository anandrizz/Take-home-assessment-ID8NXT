"use client";

import { AlertCircle, RotateCcw } from "lucide-react";

export function ErrorBanner({
  hasData,
  onRetry,
}: {
  hasData: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
          aria-hidden="true"
        />
        <div>
          <p className="text-sm font-medium text-red-900">
            {hasData ? "Couldn’t refresh metrics" : "Couldn’t load metrics"}
          </p>
          <p className="mt-0.5 text-xs text-red-700">
            {hasData && "Showing the last successful results. "}
            Check your connection and retry. If this continues, contact your
            administrator.
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 shrink-0"
      >
        <RotateCcw className="h-3.5 w-3.5" />
        <span>Retry</span>
      </button>
    </div>
  );
}
