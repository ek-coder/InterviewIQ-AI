import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Award, CalendarCheck, Flame, Target, TrendingUp } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { MetricCard } from "../components/MetricCard";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="surface-elevated rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-slate-100">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-sky-400 tabular-nums">
        {payload[0].value} / 100
      </p>
    </div>
  );
}

export function AnalyticsPage() {
  const { data, loading, error, refetch } = useApi(() => api.getAnalytics(), []);

  return (
    <div>
      <PageHeader
        title="Performance Analytics"
        subtitle="Track score progression, topic-wise mastery, strengths, and recurring knowledge gaps."
        isDemo={Boolean(data?.is_demo_data)}
        actions={
          <Link
            to="/study-planner"
            className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400 sm:text-sm"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            Open Study Plan
          </Link>
        }
      />

      {loading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && data && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total Sessions"
              value={data.total_interviews}
              icon={Target}
              accent="sky"
            />
            <MetricCard
              label="Average Score"
              value={`${data.average_score}/100`}
              icon={Award}
              accent="emerald"
            />
            <MetricCard
              label="Personal Best"
              value={`${data.best_score}/100`}
              icon={Flame}
              accent="amber"
            />
            <MetricCard
              label="Net Improvement"
              value={`+${data.score_improvement} pts`}
              trend="First to latest session"
              icon={TrendingUp}
              accent="emerald"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Score Trend */}
            <div className="surface-card rounded-xl p-5">
              <h2 className="text-base font-semibold text-slate-100">Score Trend Over Time</h2>
              <p className="text-xs text-slate-400">Trajectory across evaluated mock rounds</p>
              <div className="mt-4 h-64 w-full" role="img" aria-label="Score trend line chart">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={data.score_progression}
                    margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                  >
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
                    <Tooltip content={<CustomTooltip />} />
                    <Line
                      type="monotone"
                      dataKey="score"
                      stroke="#38BDF8"
                      strokeWidth={2.5}
                      isAnimationActive={false}
                      dot={{ r: 4, fill: "#38BDF8", stroke: "#090D16", strokeWidth: 2 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Topic Mastery Bar Chart */}
            <div className="surface-card rounded-xl p-5">
              <h2 className="text-base font-semibold text-slate-100">Topic-Wise Mastery</h2>
              <p className="text-xs text-slate-400">Average performance grouped by interview domain</p>
              <div className="mt-4 h-64 w-full" role="img" aria-label="Topic mastery bar chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.topic_mastery}
                    margin={{ top: 10, right: 12, left: -16, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                    <XAxis
                      dataKey="topic"
                      interval={0}
                      stroke="#64748B"
                      tick={{ fill: "#94A3B8", fontSize: 10 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      stroke="#64748B"
                      tick={{ fill: "#94A3B8", fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false}>
                      {data.topic_mastery.map((entry) => (
                        <Cell
                          key={entry.topic}
                          fill={
                            entry.score >= 82
                              ? "#10B981"
                              : entry.score >= 72
                              ? "#38BDF8"
                              : "#F59E0B"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Strengths vs Weaknesses */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="surface-card rounded-xl p-5">
              <h2 className="text-base font-semibold text-emerald-300">Verified Strengths</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Concepts you consistently explained with clarity and depth.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.strong_topics.map((topic) => (
                  <StatusBadge key={topic} variant="success">
                    {topic}
                  </StatusBadge>
                ))}
              </div>
            </div>

            <div className="surface-card rounded-xl p-5">
              <h2 className="text-base font-semibold text-amber-300">Priority Improvement Areas</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Topics scheduled for follow-up drills in your Study Planner.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.weak_topics.map((topic) => (
                  <StatusBadge key={topic} variant="warning">
                    {topic}
                  </StatusBadge>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
