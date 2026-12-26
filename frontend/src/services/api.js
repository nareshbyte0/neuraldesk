const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

export function getToken() {
  return localStorage.getItem("neuraldesk-token");
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }
  return data;
}

export async function streamChatMessage(conversationId, payload, { onChunk, onSources, onDone, onError }) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}/conversations/${conversationId}/messages/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || `Stream failed (${response.status})`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      const lines = part.split("\n");
      let event = "message";
      let dataStr = "";
      for (const line of lines) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        if (line.startsWith("data:")) dataStr += line.slice(5).trim();
      }
      if (!dataStr) continue;
      const parsed = JSON.parse(dataStr);
      if (event === "chunk") onChunk?.(parsed.text);
      else if (event === "sources") onSources?.(parsed.sources);
      else if (event === "done") onDone?.(parsed);
      else if (event === "error") onError?.(new Error(parsed.message));
    }
  }
}

export const authApi = {
  register: (body) => apiFetch("/auth/register", { method: "POST", body: JSON.stringify(body) }),
  verifyOtp: (body) => apiFetch("/auth/verify-otp", { method: "POST", body: JSON.stringify(body) }),
  resendOtp: (body) => apiFetch("/auth/resend-otp", { method: "POST", body: JSON.stringify(body) }),
  login: (body) => apiFetch("/auth/login", { method: "POST", body: JSON.stringify(body) }),
  forgotPassword: (body) => apiFetch("/auth/forgot-password", { method: "POST", body: JSON.stringify(body) }),
  resetPassword: (body) => apiFetch("/auth/reset-password", { method: "POST", body: JSON.stringify(body) }),
  me: () => apiFetch("/auth/me"),
  updateMe: (body) => apiFetch("/auth/me", { method: "PATCH", body: JSON.stringify(body) }),
  updatePassword: (body) => apiFetch("/auth/password", { method: "PATCH", body: JSON.stringify(body) }),
};

export const workspaceApi = {
  list: () => apiFetch("/workspaces"),
  create: (body) => apiFetch("/workspaces", { method: "POST", body: JSON.stringify(body) }),
  get: (id) => apiFetch(`/workspaces/${id}`),
  update: (id, body) => apiFetch(`/workspaces/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  remove: (id) => apiFetch(`/workspaces/${id}`, { method: "DELETE" }),
  createCollection: (wsId, body) =>
    apiFetch(`/workspaces/${wsId}/collections`, { method: "POST", body: JSON.stringify(body) }),
};

export const documentApi = {
  list: (wsId) => apiFetch(`/workspaces/${wsId}/documents`),
  upload: (wsId, file, collectionId = "") => {
    const fd = new FormData();
    fd.append("file", file);
    if (collectionId) fd.append("collectionId", collectionId);
    return apiFetch(`/workspaces/${wsId}/documents`, { method: "POST", body: fd });
  },
  retry: (docId) => apiFetch(`/documents/${docId}/retry`, { method: "POST" }),
  remove: (docId) => apiFetch(`/documents/${docId}`, { method: "DELETE" }),
  download: async (docId, filename = "document", preview = false) => {
    const response = await fetch(
      `${API_BASE_URL}/documents/${docId}/download${preview ? "?preview=true" : ""}`,
      { headers: getToken() ? { Authorization: `Bearer ${getToken()}` } : {} }
    );
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.message || `Download failed (${response.status})`);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    if (preview) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    }
    return blob;
  },
};

export const chatApi = {
  list: (wsId) => apiFetch(`/workspaces/${wsId}/conversations`),
  create: (wsId, body = {}) =>
    apiFetch(`/workspaces/${wsId}/conversations`, { method: "POST", body: JSON.stringify(body) }),
  get: (convId) => apiFetch(`/conversations/${convId}`),
  rename: (convId, title) =>
    apiFetch(`/conversations/${convId}`, { method: "PATCH", body: JSON.stringify({ title }) }),
  remove: (convId) => apiFetch(`/conversations/${convId}`, { method: "DELETE" }),
};

export const searchApi = {
  semantic: (body) => apiFetch("/search/semantic", { method: "POST", body: JSON.stringify(body) }),
};

export const studyToolsApi = {
  summarize: (docId, mode = "short") =>
    apiFetch(`/documents/${docId}/summarize`, { method: "POST", body: JSON.stringify({ mode }) }),
  generateQuiz: (docId, body = {}) =>
    apiFetch(`/documents/${docId}/generate-quiz`, { method: "POST", body: JSON.stringify(body) }),
  listQuizzes: (docId) => apiFetch(`/documents/${docId}/quizzes`),
  submitAttempt: (quizId, answers) =>
    apiFetch(`/quizzes/${quizId}/attempt`, { method: "POST", body: JSON.stringify({ answers }) }),
  generateFlashcards: (docId, body = {}) =>
    apiFetch(`/documents/${docId}/generate-flashcards`, { method: "POST", body: JSON.stringify(body) }),
  listFlashcards: (docId) => apiFetch(`/documents/${docId}/flashcards`),
  compare: (wsId, documentIds) =>
    apiFetch(`/workspaces/${wsId}/compare-documents`, {
      method: "POST",
      body: JSON.stringify({ documentIds }),
    }),
};

export const analyticsApi = {
  overview: () => apiFetch("/analytics/overview"),
  usage: () => apiFetch("/analytics/usage"),
};
