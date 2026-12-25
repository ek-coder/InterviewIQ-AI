import { useState } from "react";
import { FileText, FolderOpen, Layers, Search, UploadCloud } from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

const CATEGORIES = ["All", "Resume", "Job Description", "Project", "Company", "Technical Notes"];

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
}

export function KnowledgeBasePage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [queuedNotice, setQueuedNotice] = useState("");

  const { data: documents, loading, error, refetch } = useApi(
    () => api.getDocuments(selectedCategory),
    [selectedCategory]
  );

  const filteredDocs = (documents || []).filter((doc) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.filename.toLowerCase().includes(q) ||
      doc.category.toLowerCase().includes(q)
    );
  });

  const handleSimulatedFileSelect = (event) => {
    const files = Array.from(event.target.files || []);
    if (files.length > 0) {
      setQueuedNotice(
        `Selected "${files[0].name}". Full PDF/DOCX text extraction and ChromaDB vector indexing will be enabled in Day 2 (Document Ingestion).`
      );
    }
  };

  return (
    <div>
      <PageHeader
        title="RAG Knowledge Base"
        subtitle="Manage your resumes, job descriptions, project documentation, and technical notes used to ground AI interview questions."
        isDemo={Boolean(documents?.some((d) => d.is_demo))}
      />

      {/* Upload Dropzone Preview */}
      <section aria-label="Upload documents" className="mb-6">
        <label
          htmlFor="kb-file-upload"
          className="surface-card flex cursor-pointer flex-col items-center justify-center rounded-xl border-dashed border-slate-700 px-6 py-8 text-center transition hover:border-sky-500/50 hover:bg-slate-900/60"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/12 text-sky-400 border border-sky-500/20">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-100">
            Drop PDF, DOCX, or TXT documents here, or click to browse
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Supports Resume, Job Description, Project Docs, Company Material, and Technical Notes
            (Day 2 activation)
          </p>
          <input
            id="kb-file-upload"
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            onChange={handleSimulatedFileSelect}
          />
        </label>

        {queuedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs text-sky-200"
          >
            {queuedNotice}
          </div>
        )}
      </section>

      {/* Filter & Search Bar */}
      <section className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Document categories">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? "bg-sky-500 text-slate-950 font-semibold"
                    : "border border-slate-800 bg-slate-900/70 text-slate-300 hover:bg-slate-800"
                }`}
              >
                {category}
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter documents..."
            aria-label="Filter documents"
            className="w-full rounded-lg border border-slate-800 bg-slate-900/80 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500/60"
          />
        </div>
      </section>

      {loading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && (
        <div className="surface-card overflow-hidden rounded-xl">
          {filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderOpen className="h-10 w-10 text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-200">No documents match this filter</p>
              <p className="mt-1 text-xs text-slate-400">
                Try switching categories or clearing the search box.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3.5">Document</th>
                    <th className="px-4 py-3.5">Category</th>
                    <th className="px-4 py-3.5">Format</th>
                    <th className="px-4 py-3.5">Chunks</th>
                    <th className="px-4 py-3.5">Size</th>
                    <th className="px-5 py-3.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredDocs.map((doc) => (
                    <tr key={doc.id} className="transition hover:bg-slate-800/30">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-sky-400">
                            <FileText className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div>
                            <p className="font-medium text-slate-100">{doc.title}</p>
                            <p className="font-mono text-xs text-slate-400">{doc.filename}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge variant="neutral">{doc.category}</StatusBadge>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-300">{doc.file_type}</td>
                      <td className="px-4 py-4">
                        <span className="inline-flex items-center gap-1 font-mono text-xs text-slate-300 tabular-nums">
                          <Layers className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                          {doc.chunk_count}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-slate-400 tabular-nums">
                        {formatBytes(doc.file_size_bytes)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <StatusBadge variant="success">{doc.status}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
