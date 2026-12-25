export function StatusBadge({ children, variant = "neutral", className = "" }) {
  const variants = {
    neutral: "bg-slate-800/80 text-slate-300 border-slate-700/80",
    info: "bg-sky-500/12 text-sky-300 border-sky-500/25",
    success: "bg-emerald-500/12 text-emerald-300 border-emerald-500/25",
    warning: "bg-amber-500/12 text-amber-300 border-amber-500/25",
    danger: "bg-rose-500/12 text-rose-300 border-rose-500/25",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium tracking-wide ${variants[variant] || variants.neutral} ${className}`}
    >
      {children}
    </span>
  );
}
