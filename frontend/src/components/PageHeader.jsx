import { StatusBadge } from "./StatusBadge";

export function PageHeader({ title, subtitle, isDemo = false, actions = null }) {
  return (
    <div className="mb-6 flex flex-col gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-50 sm:text-[1.75rem]">
            {title}
          </h1>
          {isDemo && (
            <StatusBadge variant="warning" title="Sample seed data for Day 1 foundation">
              Demo Data
            </StatusBadge>
          )}
        </div>
        {subtitle && <p className="max-w-2xl text-sm text-slate-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}
