import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  FileText,
  FolderOpen,
  Layers,
  Loader2,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { api } from "../services/api";
import { useApi } from "../hooks/useApi";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { ErrorBanner, LoadingSkeleton } from "../components/FeedbackStates";

const UPLOAD_CATEGORIES = ["Resume", "Job Description", "Project", "Company", "Technical Notes"];
const FILTER_CATEGORIES = ["All", ...UPLOAD_CATEGORIES];
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  const kb = bytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`;
}

function getStatusBadgeMeta(status) {
  if (status === "indexed") return { variant: "success", label: "Indexed" };
  if (status === "extracted") return { variant: "info", label: "Extracted" };
  if (status === "processing") return { variant: "warning", label: "Processing" };
  return { variant: "danger", label: "Failed" };
}

export function KnowledgeBasePage() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Resume");
  const [customTitle, setCustomTitle] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [uploadJobs, setUploadJobs] = useState([]);
  const [actionBanner, setActionBanner] = useState(null);

  // Viewer modal state
  const [viewingDoc, setViewingDoc] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState("");
  const [copiedText, setCopiedText] = useState(false);
  const [updatingCategory, setUpdatingCategory] = useState(false);

  // Delete confirmation modal state
  const [deletingDoc, setDeletingDoc] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fileInputRef = useRef(null);

  const { data: documents, loading, error, refetch } = useApi(
    () => api.getDocuments(selectedCategory),
    [selectedCategory]
  );

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (deletingDoc && !isDeleting) setDeletingDoc(null);
        else if (viewingDoc) setViewingDoc(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deletingDoc, isDeleting, viewingDoc]);

  const filteredDocs = (documents || []).filter((doc) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      doc.title.toLowerCase().includes(q) ||
      doc.filename.toLowerCase().includes(q) ||
      doc.category.toLowerCase().includes(q)
    );
  });

  const totalWords = (documents || []).reduce((acc, doc) => acc + (doc.word_count || 0), 0);
  const totalChunks = (documents || []).reduce((acc, doc) => acc + (doc.chunk_count || 0), 0);

  const processFiles = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setActionBanner(null);

    for (let idx = 0; idx < files.length; idx += 1) {
      const file = files[idx];
      const jobId = `${file.name}-${Date.now()}-${idx}`;
      const lowerName = file.name.toLowerCase();
      const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

      if (!hasValidExt) {
        setUploadJobs((prev) => [
          {
            id: jobId,
            name: file.name,
            status: "failed",
            message: "Unsupported format. Allowed: PDF, DOCX, TXT, MD.",
          },
          ...prev.slice(0, 4),
        ]);
        continue;
      }

      if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
        setUploadJobs((prev) => [
          {
            id: jobId,
            name: file.name,
            status: "failed",
            message:
              file.size <= 0
                ? "File is empty (0 bytes)."
                : "File exceeds the 10 MB upload limit.",
          },
          ...prev.slice(0, 4),
        ]);
        continue;
      }

      setUploadJobs((prev) => [
        {
          id: jobId,
          name: file.name,
          status: "processing",
          message: `Uploading to ${uploadCategory} & extracting text...`,
        },
        ...prev.slice(0, 4),
      ]);

      try {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("category", uploadCategory);
        if (files.length === 1 && customTitle.trim()) {
          formData.append("title", customTitle.trim());
        }

        const created = await api.uploadDocument(formData);
        setUploadJobs((prev) =>
          prev.map((job) =>
            job.id === jobId
              ? {
                  ...job,
                  status: created.status === "failed" ? "failed" : "success",
                  message:
                    created.status === "failed"
                      ? created.error_message || "Could not extract readable text."
                      : `Extracted ${created.word_count.toLocaleString()} words (${created.chunk_count} chunks ready).`,
                }
              : job
          )
        );
        if (files.length === 1) setCustomTitle("");
        refetch();
      } catch (err) {
        setUploadJobs((prev) =>
          prev.map((job) =>
            job.id === jobId
              ? {
                  ...job,
                  status: "failed",
                  message: err?.message || "Upload failed.",
                }
              : job
          )
        );
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    processFiles(event.dataTransfer?.files);
  };

  const handleOpenViewer = async (doc) => {
    setViewingDoc({ ...doc, extracted_text: "" });
    setLoadingDetail(true);
    setDetailError("");
    setCopiedText(false);
    try {
      const detail = await api.getDocument(doc.id);
      setViewingDoc(detail);
    } catch (err) {
      setDetailError(err?.message || "Failed to load document contents.");
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCopyText = async () => {
    if (!viewingDoc?.extracted_text) return;
    try {
      await navigator.clipboard.writeText(viewingDoc.extracted_text);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      setCopiedText(false);
    }
  };

  const handleRecategorize = async (newCategory) => {
    if (!viewingDoc || newCategory === viewingDoc.category) return;
    setUpdatingCategory(true);
    try {
      const updated = await api.updateDocument(viewingDoc.id, { category: newCategory });
      setViewingDoc(updated);
      refetch();
      setActionBanner({
        type: "success",
        text: `Moved "${updated.title}" to ${updated.category}.`,
      });
    } catch (err) {
      setDetailError(err?.message || "Could not update category.");
    } finally {
      setUpdatingCategory(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingDoc) return;
    setIsDeleting(true);
    try {
      await api.deleteDocument(deletingDoc.id);
      setActionBanner({
        type: "success",
        text: `Deleted "${deletingDoc.title}" from your knowledge base.`,
      });
      if (viewingDoc?.id === deletingDoc.id) {
        setViewingDoc(null);
      }
      setDeletingDoc(null);
      refetch();
    } catch (err) {
      setActionBanner({
        type: "error",
        text: err?.message || "Failed to delete document.",
      });
      setDeletingDoc(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="RAG Knowledge Base"
        subtitle="Upload resumes, job descriptions, project documentation, and technical notes. Text is automatically extracted for grounded mock interviews."
        isDemo={Boolean(documents?.some((d) => d.is_demo))}
      />

      {/* Upload Panel */}
      <section aria-label="Upload documents" className="surface-card mb-6 rounded-xl p-5">
        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="upload-category" className="block text-xs font-medium text-slate-300">
              Document Category
            </label>
            <select
              id="upload-category"
              value={uploadCategory}
              onChange={(e) => setUploadCategory(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
            >
              {UPLOAD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="upload-title" className="block text-xs font-medium text-slate-300">
              Document Title <span className="text-slate-500">(optional for single upload)</span>
            </label>
            <input
              id="upload-title"
              type="text"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="e.g. AutismAI Architecture Spec"
              className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
        </div>

        <label
          htmlFor="kb-file-upload"
          onDragEnter={handleDragOver}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-8 text-center transition ${
            isDragging
              ? "border-sky-400 bg-sky-500/12"
              : "border-slate-700 bg-slate-900/40 hover:border-sky-500/50 hover:bg-slate-900/70"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-sky-500/25 bg-sky-500/12 text-sky-400">
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-slate-100">
            {isDragging
              ? "Release files to upload and extract text"
              : "Drag and drop PDF, DOCX, TXT, or MD files here, or click to browse"}
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Supports single or multiple files up to 10 MB each · Stored privately in local SQLite
          </p>
          <input
            ref={fileInputRef}
            id="kb-file-upload"
            type="file"
            multiple
            accept=".pdf,.docx,.txt,.md"
            className="sr-only"
            onChange={(e) => processFiles(e.target.files)}
          />
        </label>

        {/* Live Processing Status Queue */}
        {uploadJobs.length > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 space-y-2 border-t border-slate-800/80 pt-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Recent Ingestion Activity
              </p>
              <button
                type="button"
                onClick={() => setUploadJobs([])}
                className="text-xs text-slate-400 hover:text-slate-200"
              >
                Clear
              </button>
            </div>
            {uploadJobs.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {job.status === "processing" ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" aria-hidden="true" />
                  ) : job.status === "success" ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                  )}
                  <span className="truncate font-mono text-slate-200">{job.name}</span>
                </div>
                <span
                  className={
                    job.status === "failed"
                      ? "text-rose-300"
                      : job.status === "success"
                      ? "text-emerald-300"
                      : "text-sky-300"
                  }
                >
                  {job.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {actionBanner && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm ${
            actionBanner.type === "error"
              ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
          }`}
        >
          <span>{actionBanner.text}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-slate-800/60"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar + Quick Stats */}
      <section className="mb-5 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Document categories">
          {FILTER_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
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

        <div className="flex flex-wrap items-center justify-between gap-3 xl:justify-end">
          <div className="flex items-center gap-2.5 text-xs text-slate-400 font-mono tabular-nums">
            <span>{(documents || []).length} docs</span>
            <span aria-hidden="true">·</span>
            <span>{totalWords.toLocaleString()} words</span>
            <span aria-hidden="true">·</span>
            <span>{totalChunks} chunks</span>
          </div>

          <div className="relative w-full sm:w-56">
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
        </div>
      </section>

      {loading && <LoadingSkeleton rows={4} />}
      {error && <ErrorBanner message={error} onRetry={refetch} />}

      {!loading && !error && (
        <div className="surface-card overflow-hidden rounded-xl">
          {filteredDocs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <FolderOpen className="h-10 w-10 text-slate-600" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-200">
                No documents match this filter
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Upload a PDF, DOCX, or TXT file above, or switch categories.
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
                    <th className="px-4 py-3.5">Extracted</th>
                    <th className="px-4 py-3.5">Size</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredDocs.map((doc) => {
                    const badge = getStatusBadgeMeta(doc.status);
                    return (
                      <tr key={doc.id} className="transition hover:bg-slate-800/30">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-800/80 text-sky-400">
                              <FileText className="h-4 w-4" aria-hidden="true" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="truncate font-medium text-slate-100">{doc.title}</p>
                                {doc.is_demo && <StatusBadge variant="warning">Demo</StatusBadge>}
                              </div>
                              <p className="truncate font-mono text-xs text-slate-400">
                                {doc.filename}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge variant="neutral">{doc.category}</StatusBadge>
                        </td>
                        <td className="px-4 py-4 font-mono text-xs text-slate-300">
                          {doc.file_type}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-mono text-xs text-slate-300 tabular-nums">
                            <span>{(doc.word_count || 0).toLocaleString()} words</span>
                            <span className="mt-0.5 flex items-center gap-1 text-slate-400">
                              <Layers className="h-3 w-3 text-slate-500" aria-hidden="true" />
                              {doc.chunk_count} chunks
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 font-mono text-xs text-slate-400 tabular-nums">
                          {formatBytes(doc.file_size_bytes)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge variant={badge.variant} title={doc.error_message || undefined}>
                            {badge.label}
                          </StatusBadge>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenViewer(doc)}
                              aria-label={`View ${doc.title}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
                            >
                              <Eye className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingDoc(doc)}
                              aria-label={`Delete ${doc.title}`}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Document Reader & Metadata Modal */}
      {viewingDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="viewer-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => setViewingDoc(null)}
        >
          <div
            className="surface-card flex max-h-[88vh] w-full max-w-3xl flex-col rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-800 px-6 py-4">
              <div className="min-w-0">
                <h2 id="viewer-modal-title" className="truncate text-lg font-bold text-slate-50">
                  {viewingDoc.title}
                </h2>
                <p className="mt-0.5 truncate font-mono text-xs text-slate-400">
                  {viewingDoc.filename} · {viewingDoc.file_type} ·{" "}
                  {formatBytes(viewingDoc.file_size_bytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingDoc(null)}
                aria-label="Close document viewer"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 bg-slate-900/50 px-6 py-3 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label htmlFor="viewer-category-select" className="text-slate-400">
                  Category:
                </label>
                <select
                  id="viewer-category-select"
                  value={viewingDoc.category}
                  disabled={updatingCategory}
                  onChange={(e) => handleRecategorize(e.target.value)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-100"
                >
                  {UPLOAD_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <span className="font-mono text-slate-400 tabular-nums">
                  {(viewingDoc.word_count || 0).toLocaleString()} words ·{" "}
                  {(viewingDoc.char_count || 0).toLocaleString()} chars ·{" "}
                  {viewingDoc.chunk_count} chunks
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyText}
                disabled={!viewingDoc.extracted_text}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 disabled:opacity-40"
              >
                {copiedText ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    Copy Text
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {loadingDetail ? (
                <div className="flex items-center gap-2 text-sm text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-400" aria-hidden="true" />
                  Loading extracted text...
                </div>
              ) : detailError ? (
                <p className="text-sm text-rose-300">{detailError}</p>
              ) : viewingDoc.error_message ? (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
                  {viewingDoc.error_message}
                </div>
              ) : viewingDoc.extracted_text ? (
                <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
                  {viewingDoc.extracted_text}
                </pre>
              ) : (
                <p className="text-sm text-slate-400">No extracted text available.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingDoc && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          aria-describedby="delete-dialog-desc"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          onClick={() => !isDeleting && setDeletingDoc(null)}
        >
          <div
            className="surface-card w-full max-w-md rounded-2xl p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="delete-dialog-title" className="text-base font-bold text-slate-50">
              Delete Document?
            </h2>
            <p id="delete-dialog-desc" className="mt-2 text-sm text-slate-300">
              Remove <strong className="text-slate-100">{deletingDoc.title}</strong> (
              <span className="font-mono text-xs">{deletingDoc.filename}</span>) from your
              knowledge base? This also removes the uploaded file from disk.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeletingDoc(null)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rose-400 disabled:opacity-60"
              >
                {isDeleting ? "Deleting..." : "Delete Document"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
