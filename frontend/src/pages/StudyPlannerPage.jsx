import { useState } from "react";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

export function StudyPlannerPage() {
  const { data: tasks, setData, loading, error, refetch } = useApi(() => api.getStudyPlan(), []);
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusMessage, setStatusMessage] = useState("");

  const handleToggle = async (task) => {
    const nextCompleted = !task.completed;
    setData((prev) =>
      (prev || []).map((item) =>
        item.id === task.id ? { ...item, completed: nextCompleted } : item
      )
    );
    try {
      await api.toggleStudyTask(task.id, nextCompleted);
      setStatusMessage(
        `Day ${task.day_number} (${task.topic}) marked ${nextCompleted ? "completed" : "pending"}.`
      );
    } catch {
      refetch();
      setStatusMessage("Could not update task status. Please try again.");
    }
  };

  const completedCount = (tasks || []).filter((t) => t.completed).length;
  const totalCount = (tasks || []).length;
  const progressPct = totalCount ? Math.round((completedCount / totalCount) * 100) : 0;

  const filteredTasks = (tasks || []).filter((t) =>
    priorityFilter === "All" ? true : t.priority === priorityFilter
  );

  return (
    <div>
      <PageHeader
        title="Personalized Study Planner"
        subtitle="7-day targeted preparation roadmap generated from your identified interview weaknesses."
        isDemo={Boolean(tasks?.some((t) => t.is_demo))}
      />

      {loading && <LoadingSkeleton rows={5} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && tasks && (
        <div className="space-y-6">
          {/* Progress Overview */}
          <div className="surface-card rounded-xl p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-100">Sprint Progress</h2>
                <p className="text-xs text-slate-400">
                  {completedCount} of {totalCount} daily modules completed — changes persist in SQLite
                </p>
              </div>
              <span className="font-mono text-2xl font-bold text-sky-400 tabular-nums">
                {progressPct}%
              </span>
            </div>
            <div
              className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-800"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Study plan completion"
            >
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-1.5" role="group" aria-label="Filter by priority">
                {["All", "High", "Medium"].map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setPriorityFilter(level)}
                    aria-pressed={priorityFilter === level}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                      priorityFilter === level
                        ? "bg-sky-500 font-semibold text-slate-950"
                        : "border border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    {level === "All" ? "All Priorities" : `${level} Priority`}
                  </button>
                ))}
              </div>

              {statusMessage && (
                <p role="status" aria-live="polite" className="text-xs text-emerald-300">
                  {statusMessage}
                </p>
              )}
            </div>
          </div>

          {/* Task Cards */}
          <div className="space-y-3">
            {filteredTasks.map((task) => (
              <div
                key={task.id}
                className={`surface-card rounded-xl p-4 transition ${
                  task.completed ? "opacity-80" : "hover:border-slate-600/50"
                }`}
              >
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    aria-pressed={task.completed}
                    aria-label={`Mark Day ${task.day_number}: ${task.topic} as ${
                      task.completed ? "incomplete" : "complete"
                    }`}
                    className="mt-0.5 rounded-full p-0.5 text-slate-400 hover:text-sky-400"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <Circle className="h-6 w-6 text-slate-500" aria-hidden="true" />
                    )}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge variant="info">Day {task.day_number}</StatusBadge>
                        <h3
                          className={`text-sm font-semibold sm:text-base ${
                            task.completed ? "text-slate-400 line-through" : "text-slate-100"
                          }`}
                        >
                          {task.topic}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusBadge variant={task.priority === "High" ? "warning" : "neutral"}>
                          {task.priority}
                        </StatusBadge>
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-400 tabular-nums">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          {task.estimated_minutes} min
                        </span>
                      </div>
                    </div>

                    <p className="mt-1.5 text-xs font-medium text-sky-300/90">{task.focus_area}</p>
                    <p className="mt-1 text-sm text-slate-300">{task.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
