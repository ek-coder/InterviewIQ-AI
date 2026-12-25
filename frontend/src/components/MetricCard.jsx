export function MetricCard({ label, value, helper, icon: Icon, trend = null, accent = "sky" }) {
  const accentClasses = {
    sky: "bg-sky-500/10 text-sky-300 border-sky-500/20",
    emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/20",
    amber: "bg-amber-500/10 text-amber-300 border-amber-500/20",
    slate: "bg-slate-700/40 text-slate-300 border-slate-600/40",
  };

  return (
    <div className="surface-card flex flex-col justify-between rounded-xl p-5 transition-colors duration-150 hover:border-slate-600/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-50 tabular-nums sm:text-[1.75rem]">
            {value}
          </p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${accentClasses[accent] || accentClasses.sky}`}
            aria-hidden="true"
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {(helper || trend) && (
        <div className="mt-3.5 flex flex-col gap-0.5 border-t border-slate-800/70 pt-2.5 text-xs">
          {trend && (
            <span className="font-medium text-emerald-400 tabular-nums">{trend}</span>
          )}
          {helper && <span className="text-slate-400">{helper}</span>}
        </div>
      )}
    </div>
  );
}
