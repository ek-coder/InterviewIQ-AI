import { useState } from "react";
import { Check, Cpu, FileText, Mic, MessageSquare, Sparkles } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";

const INTERVIEW_MODES = [
  { id: "Technical Interview", desc: "DSA, core CS, SQL, and system fundamentals." },
  { id: "Project Defense", desc: "Deep-dive architecture & design tradeoffs from your docs." },
  { id: "AI/ML Interview", desc: "Modeling, RAG pipelines, evaluation, and LLM systems." },
  { id: "Resume-Based Interview", desc: "Personalized probes anchored to your resume claims." },
  { id: "HR Interview", desc: "Behavioral STAR questions and leadership alignment." },
  { id: "Full Mock Interview", desc: "End-to-end mixed round combining all areas." },
];

export function CreateInterviewPage() {
  const { data: documents } = useApi(() => api.getDocuments("All"), []);

  const [interviewType, setInterviewType] = useState("Project Defense");
  const [company, setCompany] = useState("TechNova Labs");
  const [role, setRole] = useState("AI Developer");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [questionCount, setQuestionCount] = useState(6);
  const [mode, setMode] = useState("Text");
  const [selectedDocIds, setSelectedDocIds] = useState([1, 2, 3]);
  const [launchFeedback, setLaunchFeedback] = useState(false);

  const toggleDoc = (id) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setLaunchFeedback(true);
  };

  return (
    <div>
      <PageHeader
        title="Configure Mock Interview"
        subtitle="Select your target role, interview mode, difficulty, and RAG context documents for a personalized session."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Configuration Column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Mode Selector */}
          <section className="surface-card rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-100">1. Interview Mode</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Choose the interview style and evaluation rubric focus.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {INTERVIEW_MODES.map((item) => {
                const selected = interviewType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setInterviewType(item.id)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-3.5 text-left transition ${
                      selected
                        ? "border-sky-500/50 bg-sky-500/10"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-100">{item.id}</span>
                      {selected && <Check className="h-4 w-4 text-sky-400" aria-hidden="true" />}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Role, Company, Difficulty */}
          <section className="surface-card rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-100">2. Role & Parameters</h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="target-company" className="block text-xs font-medium text-slate-300">
                  Target Company
                </label>
                <input
                  id="target-company"
                  type="text"
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="target-role" className="block text-xs font-medium text-slate-300">
                  Target Job Role
                </label>
                <input
                  id="target-role"
                  type="text"
                  required
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="difficulty-select" className="block text-xs font-medium text-slate-300">
                  Difficulty Level
                </label>
                <select
                  id="difficulty-select"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label htmlFor="question-count" className="block text-xs font-medium text-slate-300">
                  Number of Questions ({questionCount})
                </label>
                <input
                  id="question-count"
                  type="range"
                  min={4}
                  max={12}
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="mt-3 w-full accent-sky-400"
                />
              </div>
            </div>

            <div className="mt-5">
              <span className="block text-xs font-medium text-slate-300">Interaction Mode</span>
              <div className="mt-2 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setMode("Text")}
                  aria-pressed={mode === "Text"}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition ${
                    mode === "Text"
                      ? "border-sky-500/50 bg-sky-500/12 text-sky-300"
                      : "border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <MessageSquare className="h-4 w-4" aria-hidden="true" />
                  Text Interview
                </button>
                <button
                  type="button"
                  onClick={() => setMode("Voice")}
                  aria-pressed={mode === "Voice"}
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition ${
                    mode === "Voice"
                      ? "border-sky-500/50 bg-sky-500/12 text-sky-300"
                      : "border-slate-800 bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <Mic className="h-4 w-4" aria-hidden="true" />
                  Voice Interview (Whisper + Piper)
                </button>
              </div>
            </div>
          </section>

          {/* Context Document Selection */}
          <section className="surface-card rounded-xl p-5">
            <h2 className="text-base font-semibold text-slate-100">3. RAG Grounding Documents</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Select which knowledge base documents the AI interviewer should retrieve from.
            </p>
            <div className="mt-4 space-y-2">
              {(documents || []).map((doc) => {
                const checked = selectedDocIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border p-3 transition ${
                      checked
                        ? "border-sky-500/40 bg-sky-500/8"
                        : "border-slate-800 bg-slate-900/50 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDoc(doc.id)}
                        className="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-sky-400"
                      />
                      <FileText className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-100">{doc.title}</p>
                        <p className="text-xs text-slate-400">
                          {doc.category} · {doc.chunk_count} vector chunks
                        </p>
                      </div>
                    </div>
                    <StatusBadge variant="neutral">{doc.file_type}</StatusBadge>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Blueprint Summary */}
        <aside className="space-y-4">
          <div className="surface-card sticky top-24 rounded-xl p-5">
            <div className="flex items-center gap-2 text-sky-400">
              <Cpu className="h-4.5 w-4.5" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-100">Session Blueprint</h2>
            </div>

            <dl className="mt-4 space-y-3 border-t border-slate-800 pt-4 text-xs">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Mode</dt>
                <dd className="font-medium text-slate-100">{interviewType}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Role</dt>
                <dd className="font-medium text-slate-100">{role || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Company</dt>
                <dd className="font-medium text-slate-100">{company || "—"}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Difficulty</dt>
                <dd className="font-medium text-slate-100">{difficulty}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Questions</dt>
                <dd className="font-mono font-medium text-slate-100 tabular-nums">
                  {questionCount} adaptive Qs
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Channel</dt>
                <dd className="font-medium text-slate-100">{mode}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Context Docs</dt>
                <dd className="font-mono font-medium text-sky-300 tabular-nums">
                  {selectedDocIds.length} selected
                </dd>
              </div>
            </dl>

            <button
              type="submit"
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Launch Adaptive Interview
            </button>

            {launchFeedback && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-200"
              >
                Configuration validated for <strong>{role}</strong> at <strong>{company}</strong>.
                Live adaptive question generation connects on Day 4 (
                <code className="font-mono">feature/interview-engine</code>).
              </div>
            )}
          </div>
        </aside>
      </form>
    </div>
  );
}
