import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  Circle,
  FileText,
  Info,
  Mic,
  TrendingUp,
  Upload,
} from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

function ScoreChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const point = payload[0].payload;
  return (
    <div className="surface-elevated rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">{point.company}</p>
      <p className="text-slate-400">{point.interview_type}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-sky-400 tabular-nums">
        {point.score} / 100
      </p>
    </div>
  );
}

const RUBRIC_LABELS = {
  technical_accuracy: "Technical Accuracy",
  communication: "Communication",
  completeness: "Answer Completeness",
  problem_solving: "Problem Solving",
  relevance: "Relevance",
};

export function DashboardPage() {
  const { data, setData, loading, error, refetch } = useApi(() => api.getDashboardStats(), []);

  const handleQuickToggleTask = async (task) => {
    const nextCompleted = !task.completed;
    // Optimistic update
    setData((prev) => {
      if (!prev) return prev;
      const updatedTasks = prev.study_plan_preview.map((t) =>
        t.id === task.id ? { ...t, completed: nextCompleted } : t
      );
      return { ...prev, study_plan_preview: updatedTasks };
    });
    try {
      await api.toggleStudyTask(task.id, nextCompleted);
      refetch();
    } catch {
      refetch();
    }
  };

  return (
    <div>
      <PageHeader
        title="Interview Readiness Overview"
        subtitle="Track your adaptive mock interview performance, knowledge base coverage, and personalized study roadmap."
        isDemo={Boolean(data?.is_demo_data)}
        actions={
          <>
            <Link
              to="/knowledge-base"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:text-sm"
            >
              <Upload className="h-4 w-4 text-slate-400" aria-hidden="true" />
              Upload Docs
            </Link>
            <Link
              to="/create-interview"
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 sm:text-sm"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              Start Mock Interview
            </Link>
          </>
        }
      />

      {data?.is_demo_data && (
        <div
          role="note"
          className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs text-amber-200/90 sm:text-sm"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p>
            <span className="font-semibold text-amber-200">Day 1 Workspace Preview:</span>{" "}
            Metrics below use clearly labelled sample data seeded in SQLite. Document ingestion
            (Day 2), RAG retrieval (Day 3), and adaptive interviews (Day 4) will populate live
            sessions automatically.
          </p>
        </div>
      )}

      {loading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <div className="space-y-6">
          {/* KPI Grid */}
          <section aria-label="Key performance indicators">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard
                label="Total Interviews"
                value={data.kpis.total_interviews}
                trend="5 modes practiced"
                helper="All saved sessions"
                icon={Mic}
                accent="sky"
              />
              <MetricCard
                label="Average Score"
                value={`${data.kpis.average_score}/100`}
                trend={
                  data.kpis.score_improvement >= 0
                    ? `+${data.kpis.score_improvement} pts trend`
                    : `${data.kpis.score_improvement} pts`
                }
                helper="Across rubric dimensions"
                icon={Award}
                accent="emerald"
              />
              <MetricCard
                label="Documents Indexed"
                value={data.kpis.documents_indexed}
                trend="Resume, JD, Projects"
                helper="Knowledge base ready"
                icon={FileText}
                accent="sky"
              />
              <MetricCard
                label="Study Plan Progress"
                value={`${data.kpis.study_completion_rate}%`}
                trend={`Focus: ${data.kpis.weakest_subject}`}
                helper="7-day prep sprint"
                icon={TrendingUp}
                accent="amber"
              />
            </div>
          </section>

          {/* Main Chart + Rubric & Quick Start */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Score Progression Chart */}
            <div className="surface-card rounded-xl p-5 lg:col-span-2">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Score Progression</h2>
                  <p className="text-xs text-slate-400">
                    Overall rubric score across recent mock interviews
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  Full analytics <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="h-64 w-full" role="img" aria-label="Line chart of mock interview score progression">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.score_progression}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="scoreAreaGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#38BDF8" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke="#64748B"
                      tick={{ fill: "#94A3B8", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[50, 100]}
                      stroke="#64748B"
                      tick={{ fill: "#94A3B8", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ScoreChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="score"
                      stroke="#38BDF8"
                      strokeWidth={2.5}
                      fill="url(#scoreAreaGradient)"
                      activeDot={{ r: 5, fill: "#38BDF8", stroke: "#090D16", strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Rubric Averages */}
            <div className="surface-card flex flex-col justify-between rounded-xl p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Evaluation Rubric</h2>
                <p className="text-xs text-slate-400">
                  Average dimension breakdown across sessions
                </p>

                <div className="mt-5 space-y-3.5">
                  {Object.entries(data.rubric_averages).map(([key, score]) => (
                    <div key={key}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-slate-300">{RUBRIC_LABELS[key] || key}</span>
                        <span className="font-mono font-semibold text-slate-100 tabular-nums">
                          {score}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            score >= 80
                              ? "bg-emerald-400"
                              : score >= 70
                              ? "bg-sky-400"
                              : "bg-amber-400"
                          }`}
                          style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-lg border border-slate-800 bg-slate-900/70 p-3.5">
                <p className="text-xs font-semibold text-slate-200">Quick Start Coach</p>
                <p className="mt-1 text-xs text-slate-400">
                  Target <span className="text-amber-300">{data.kpis.weakest_subject}</span> or
                  launch a project defense interview.
                </p>
                <Link
                  to="/create-interview"
                  className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-100 transition hover:bg-slate-700"
                >
                  Configure Session <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </section>

          {/* Bottom Grid: Recent Interviews + Knowledge & Study Plan */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Interviews */}
            <div className="surface-card rounded-xl p-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-slate-100">Recent Interviews</h2>
                  <p className="text-xs text-slate-400">Latest evaluated mock sessions</p>
                </div>
                <Link
                  to="/history"
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                >
                  View all <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="space-y-3">
                {data.recent_interviews.map((session) => (
                  <div
                    key={session.id}
                    className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3.5 transition hover:border-slate-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-100">
                          {session.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {session.company} · {session.role} · {session.mode}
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
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <StatusBadge variant="neutral">{session.interview_type}</StatusBadge>
                      <StatusBadge variant="neutral">{session.difficulty}</StatusBadge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Study Plan + Knowledge Base Summary */}
            <div className="space-y-6">
              {/* Interactive Study Plan Preview */}
              <div className="surface-card rounded-xl p-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="h-4.5 w-4.5 text-sky-400" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-semibold text-slate-100">
                        Personalized Study Plan
                      </h2>
                      <p className="text-xs text-slate-400">
                        Click a task to mark complete (persists to SQLite)
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/study-planner"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                  >
                    Full plan <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {data.study_plan_preview.map((task) => (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => handleQuickToggleTask(task)}
                      aria-pressed={task.completed}
                      className="flex w-full items-start gap-3 rounded-lg border border-slate-800/80 bg-slate-900/50 p-3 text-left transition hover:border-slate-700 hover:bg-slate-900"
                    >
                      {task.completed ? (
                        <CheckCircle2
                          className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-400"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-500"
                          aria-hidden="true"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm font-medium ${
                              task.completed ? "text-slate-400 line-through" : "text-slate-100"
                            }`}
                          >
                            Day {task.day_number}: {task.topic}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {task.estimated_minutes}m
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-400">{task.focus_area}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Indexed Knowledge Base Snapshot */}
              <div className="surface-card rounded-xl p-5">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-slate-100">Knowledge Base</h2>
                  </div>
                  <Link
                    to="/knowledge-base"
                    className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
                  >
                    Manage docs <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <ul className="divide-y divide-slate-800/70">
                  {data.recent_documents.slice(0, 3).map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-200">{doc.title}</p>
                        <p className="text-xs text-slate-400">
                          {doc.category} · {doc.file_type} · {doc.chunk_count} chunks
                        </p>
                      </div>
                      <StatusBadge
                        variant={
                          doc.status === "indexed"
                            ? "success"
                            : doc.status === "extracted"
                            ? "info"
                            : "danger"
                        }
                      >
                        {doc.status === "indexed"
                          ? "Indexed"
                          : doc.status === "extracted"
                          ? "Extracted"
                          : "Failed"}
                      </StatusBadge>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
