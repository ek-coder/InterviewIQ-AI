const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request(path, options = {}) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs || 15000);

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(options.headers || {}),
  };

  const url = `${API_BASE_URL}/api${path}`;
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers,
    });

    if (!response.ok) {
      let errorDetail = `Request failed (${response.status})`;
      try {
        const body = await response.json();
        if (body?.detail) errorDetail = body.detail;
      } catch {
        // Ignore non-JSON error body
      }
      throw new ApiError(errorDetail, response.status);
    }

    return await response.json();
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError("Request timed out while contacting the backend API.", 408);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const api = {
  getHealth: () => request("/health"),
  getDashboardStats: () => request("/dashboard/stats"),
  getDocuments: (category = "All", search = "") => {
    const params = new URLSearchParams();
    if (category && category !== "All") params.set("category", category);
    if (search && search.trim()) params.set("search", search.trim());
    const qs = params.toString();
    return request(`/documents${qs ? `?${qs}` : ""}`);
  },
  getDocument: (documentId) => request(`/documents/${documentId}`),
  uploadDocument: (formData) =>
    request("/documents/upload", {
      method: "POST",
      body: formData,
      timeoutMs: 30000,
    }),
  updateDocument: (documentId, payload) =>
    request(`/documents/${documentId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteDocument: (documentId) =>
    request(`/documents/${documentId}`, {
      method: "DELETE",
    }),
  getInterviews: (interviewType = "All") => {
    const query =
      interviewType && interviewType !== "All"
        ? `?interview_type=${encodeURIComponent(interviewType)}`
        : "";
    return request(`/interviews${query}`);
  },
  getAnalytics: () => request("/analytics"),
  getStudyPlan: () => request("/study-plan"),
  toggleStudyTask: (taskId, completed) =>
    request(`/study-plan/${taskId}`, {
      method: "PATCH",
      body: JSON.stringify({ completed }),
    }),
  getSettings: () => request("/settings"),
  updateSettings: (settings) =>
    request("/settings", {
      method: "PUT",
      body: JSON.stringify({ settings }),
    }),
};
