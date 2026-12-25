import { AlertTriangle, RefreshCw } from "lucide-react";

export function ErrorBanner({ message, onRetry }) {
  return (
    <div
      role="alert"
      className="surface-card flex flex-col gap-3 rounded-xl border-rose-500/30 bg-rose-950/20 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-rose-200">Unable to reach backend service</p>
          <p className="mt-0.5 text-xs text-rose-300/80">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading content">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div key={idx} className="surface-card h-28 animate-pulse rounded-xl p-5">
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-800" />
          </div>
        ))}
      </div>
      <div className="surface-card space-y-3 rounded-xl p-6">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-800/70" />
        ))}
      </div>
    </div>
  );
}
