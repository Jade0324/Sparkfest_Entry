// Single place the frontend talks to the backend.
// Configure with VITE_API_URL (defaults to the local Spring Boot server).

export const API_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      signal,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError("Can't reach LORO's server. Is the backend running?", 0);
  }
  if (res.status === 204) return null;
  const text = await res.text();
  const data = text ? safeJson(text) : null;
  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status);
  }
  return data;
}

function safeJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const qs = (params) => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v);
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};

export const api = {
  children: {
    list: (opts) => request('/api/v1/children', opts),
    get: (id, opts) => request(`/api/v1/children/${id}`, opts),
    create: (child) => request('/api/v1/children', { method: 'POST', body: child }),
    update: (id, child) => request(`/api/v1/children/${id}`, { method: 'PUT', body: child }),
    remove: (id) => request(`/api/v1/children/${id}`, { method: 'DELETE' }),
    dashboard: (id, opts) => request(`/api/v1/children/${id}/dashboard`, opts),
    dictionary: (id, lang, opts) => request(`/api/v1/children/${id}/dictionary${qs({ lang })}`, opts),
    recommendations: (id, { count, category, lang } = {}, opts) =>
      request(`/api/v1/children/${id}/recommendations${qs({ count, category, lang })}`, opts),
    /** Partial update: language, speechRate, dailyGoalWords, dailyLimitMinutes, voiceDiary, aiConsent, theme. */
    settings: (id, patch) => request(`/api/v1/children/${id}/settings`, { method: 'PATCH', body: patch }),
    today: (id, opts) => request(`/api/v1/children/${id}/today`, opts),
    claimQuest: (id) => request(`/api/v1/children/${id}/quest/claim`, { method: 'POST' }),
    report: (id, opts) => request(`/api/v1/children/${id}/report`, opts),
    stories: (id, lang, opts) => request(`/api/v1/children/${id}/stories${qs({ lang })}`, opts),
    story: (id, storyId, lang, opts) => request(`/api/v1/children/${id}/stories/${storyId}${qs({ lang })}`, opts),
    completeStory: (id, storyId, lang) =>
      request(`/api/v1/children/${id}/stories/${storyId}/complete${qs({ lang })}`, { method: 'POST' }),
    voiceDiary: (id, opts) => request(`/api/v1/children/${id}/voice-diary`, opts),
    clipUrl: (id, clipId) => `${API_BASE}/api/v1/children/${id}/voice-diary/${clipId}/audio`,
    deleteVoiceDiary: (id) => request(`/api/v1/children/${id}/voice-diary`, { method: 'DELETE' }),
  },
  exercises: {
    categories: (opts) => request('/api/v1/exercises/categories', opts),
    list: ({ category, lang, size = 100 } = {}, opts) =>
      request(`/api/v1/exercises${qs({ category, lang, size })}`, opts),
  },
  sessions: {
    start: ({ childId, exerciseIds, count, language }) =>
      request('/api/v1/sessions', { method: 'POST', body: { childId, exerciseIds, count, language } }),
    get: (id, opts) => request(`/api/v1/sessions/${id}`, opts),
    complete: (id) => request(`/api/v1/sessions/${id}/complete`, { method: 'PATCH' }),
    cancel: (id) => request(`/api/v1/sessions/${id}/cancel`, { method: 'PATCH' }),
    attempt: (id, attempt) => request(`/api/v1/sessions/${id}/attempts`, { method: 'POST', body: attempt }),
  },
  tts: {
    status: () => request('/api/v1/tts/status'),
    /** → { audioBase64, mimeType, words: [{ text, start, end }], provider, cached } */
    line: (text, lang) => request('/api/v1/tts/line', { method: 'POST', body: { text, lang } }),
  },
};
