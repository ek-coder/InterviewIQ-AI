import { useState } from "react";
import { CheckCircle2, RefreshCw, Save, Server } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

const DEFAULT_SETTINGS = {
  candidate_name: "",
  target_role: "",
  llm_provider: "gemini",
  gemini_model: "gemini-2.5-flash",
  ollama_model: "llama3.1:8b",
  default_difficulty: "Intermediate",
  voice_mode_enabled: "true",
  stt_engine: "faster-whisper",
  tts_engine: "piper",
};

export function SettingsPage() {
  const { data: health, refetch: refetchHealth } = useApi(() => api.getHealth(), []);
  const { data: settingsData, loading, error, refetch } = useApi(() => api.getSettings(), []);

  const [draft, setDraft] = useState({});
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState("");

  const form = {
    ...DEFAULT_SETTINGS,
    ...(settingsData?.settings || {}),
    ...draft,
  };

  const handleChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setSaveNotice("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveNotice("");
    try {
      await api.updateSettings(form);
      setSaveNotice("Preferences saved to SQLite database.");
    } catch (err) {
      setSaveNotice(err?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Platform Settings"
        subtitle="Configure LLM providers, voice interview engines, candidate profile, and verify backend connectivity."
      />

      {/* Live Backend Diagnostics */}
      <section className="surface-card mb-6 rounded-xl p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-400 border border-emerald-500/20">
              <Server className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-slate-100">Backend Connection</h2>
                <StatusBadge variant={health?.database_connected ? "success" : "danger"}>
                  {health?.database_connected ? "Healthy" : "Unavailable"}
                </StatusBadge>
              </div>
              <p className="mt-1 text-xs text-slate-400">
                FastAPI v{health?.version || "—"} · Environment:{" "}
                <span className="font-mono text-slate-300">{health?.environment || "—"}</span> ·
                SQLite:{" "}
                <span className="font-mono text-slate-300">
                  {health?.database_connected ? "Connected" : "Offline"}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={refetchHealth}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Test Health
          </button>
        </div>
      </section>

      {loading && <LoadingSkeleton rows={3} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && (
        <form onSubmit={handleSave} className="surface-card rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Candidate & AI Preferences</h2>
            <p className="text-xs text-slate-400">
              API keys remain safely in server-side{" "}
              <code className="font-mono text-slate-300">.env</code> files and are never exposed in
              the browser.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="candidate-name" className="block text-xs font-medium text-slate-300">
                Candidate Name
              </label>
              <input
                id="candidate-name"
                type="text"
                value={form.candidate_name}
                onChange={(e) => handleChange("candidate_name", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="default-role" className="block text-xs font-medium text-slate-300">
                Default Target Role
              </label>
              <input
                id="default-role"
                type="text"
                value={form.target_role}
                onChange={(e) => handleChange("target_role", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="llm-provider" className="block text-xs font-medium text-slate-300">
                Primary LLM Provider
              </label>
              <select
                id="llm-provider"
                value={form.llm_provider}
                onChange={(e) => handleChange("llm_provider", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              >
                <option value="gemini">Google Gemini API (Free Tier)</option>
                <option value="ollama">Local Ollama (Offline)</option>
              </select>
            </div>

            <div>
              <label htmlFor="gemini-model" className="block text-xs font-medium text-slate-300">
                Gemini Model
              </label>
              <input
                id="gemini-model"
                type="text"
                value={form.gemini_model}
                onChange={(e) => handleChange("gemini_model", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="stt-engine" className="block text-xs font-medium text-slate-300">
                Speech-to-Text Engine (Day 6)
              </label>
              <select
                id="stt-engine"
                value={form.stt_engine}
                onChange={(e) => handleChange("stt_engine", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              >
                <option value="faster-whisper">Faster-Whisper (Local)</option>
                <option value="browser-speech">Web Speech API (Fallback)</option>
              </select>
            </div>

            <div>
              <label htmlFor="tts-engine" className="block text-xs font-medium text-slate-300">
                Text-to-Speech Engine (Day 6)
              </label>
              <select
                id="tts-engine"
                value={form.tts_engine}
                onChange={(e) => handleChange("tts_engine", e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
              >
                <option value="piper">Piper TTS (Local Neural Voice)</option>
                <option value="browser-tts">Browser SpeechSynthesis (Fallback)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-5">
            <div role="status" aria-live="polite" className="text-xs text-emerald-300">
              {saveNotice && (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  {saveNotice}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:opacity-60"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
