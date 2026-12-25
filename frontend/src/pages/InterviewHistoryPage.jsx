import { useState } from "react";
import { Clock, Search } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

const TYPES = [
  "All",
  "AI/ML Interview",
  "Project Defense",
  "Technical Interview",
  "Resume-Based Interview",
  "HR Interview",
];

export function InterviewHistoryPage() {
  const [selectedType, setSelectedType] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(null);

  const { data: sessions, loading, error, refetch } = useApi(
    () => api.getInterviews(selectedType),
    [selectedType]
  );

  const filtered = (sessions || []).filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.company.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q)
    );
  });

  const activeSession = filtered.find((s) => s.id === selectedId) || filtered[0] || null;

  return (
    <div>
      <PageHeader
        title="Interview History"
        subtitle="Review past mock interviews, rubric breakdowns, strong answers, and areas flagged for follow-up."
        isDemo={Boolean(sessions?.some((s) => s.is_demo))}
      />

      <section className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Interview type filter">
          {TYPES.map((type) => {
            const active = selectedType === type;
            return (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedType(type)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-sky-500 font-semibold text-slate-950"
                    : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company or role..."
            aria-label="Search interview history"
            className="w-full rounded-lg border border-slate-800 bg-slate-900/80 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>
      </section>

      {loading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          {/* Session List */}
          <div className="space-y-3 lg:col-span-2">
            {filtered.map((session) => {
              const isSelected = activeSession?.id === session.id;
              return (
                <button
                  key={session.id}
                  type="button"
                  onClick={() => setSelectedId(session.id)}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? "border-sky-500/50 bg-sky-500/10"
                      : "surface-card hover:border-slate-600/50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-100">
                        {session.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {session.company} · {session.role}
                      </p>
                    </div>
                    <StatusBadge
                      variant={
                        session.overall_score >= 82
                          ? "success"
                          : session.overall_score >= 72
                          ? "info"
                          : "warning"
                      }
                    >
                      <span className="font-mono tabular-nums">{session.overall_score}</span>
                    </StatusBadge>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                    <span>{session.interview_type}</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {session.duration_minutes}m
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Session Details */}
          <div className="lg:col-span-3">
            {activeSession ? (
              <div className="surface-card rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-50">{activeSession.title}</h2>
                      <StatusBadge variant="neutral">{activeSession.mode}</StatusBadge>
                      <StatusBadge variant="neutral">{activeSession.difficulty}</StatusBadge>
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      {activeSession.company} — {activeSession.role}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-wider text-slate-400">Overall Score</p>
                    <p className="font-mono text-3xl font-bold text-sky-400 tabular-nums">
                      {activeSession.overall_score}
                      <span className="text-base text-slate-500">/100</span>
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  {[
                    ["Accuracy", activeSession.technical_accuracy],
                    ["Clarity", activeSession.communication],
                    ["Complete", activeSession.completeness],
                    ["Solving", activeSession.problem_solving],
                    ["Relevance", activeSession.relevance],
                  ].map(([label, val]) => (
                    <div
                      key={label}
                      className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-center"
                    >
                      <p className="text-[11px] text-slate-400">{label}</p>
                      <p className="mt-1 font-mono text-base font-semibold text-slate-100 tabular-nums">
                        {val}%
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-5 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      AI Coach Summary
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                      {activeSession.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                      <p className="text-xs font-semibold text-emerald-300">Strong Topics</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeSession.strong_topics.map((topic) => (
                          <StatusBadge key={topic} variant="success">
                            {topic}
                          </StatusBadge>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3.5">
                      <p className="text-xs font-semibold text-amber-300">Needs Follow-Up</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeSession.weak_topics.map((topic) => (
                          <StatusBadge key={topic} variant="warning">
                            {topic}
                          </StatusBadge>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="surface-card rounded-xl p-10 text-center text-sm text-slate-400">
                No interview sessions match your filter.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
