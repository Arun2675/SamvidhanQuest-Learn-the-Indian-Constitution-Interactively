// In development Vite proxies /api to the Express server (see vite.config.js).
// In production set VITE_API_URL to the deployed server, e.g. https://samvidhanquest-api.onrender.com
const BASE = (import.meta.env?.VITE_API_URL ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const UNREACHABLE =
  "Can't reach the SamvidhanQuest server. Make sure it is running (cd server && npm run dev) and try again.";

async function request(path, { method = 'GET', body, signal } = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError('NETWORK_ERROR', UNREACHABLE);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* non-JSON body */
  }

  if (!res.ok) {
    if (data?.error) throw new ApiError(data.error.code, data.error.message, res.status);
    // The dev proxy answers 5xx with no JSON when the API server is down.
    if (res.status >= 500) throw new ApiError('NETWORK_ERROR', UNREACHABLE, res.status);
    throw new ApiError(`HTTP_${res.status}`, `Request failed (${res.status}).`, res.status);
  }
  if (!data) throw new ApiError('BAD_RESPONSE', 'The server sent an unreadable response.', res.status);
  return data;
}

export const api = {
  health: (signal) => request('/api/health', { signal }),
  cases: (signal) => request('/api/cases', { signal }),
  tutor: (messages, signal) => request('/api/tutor', { method: 'POST', body: { messages }, signal }),
  bonusQuiz: (levelId, signal) => request('/api/quiz/bonus', { method: 'POST', body: { levelId }, signal }),
  explainCase: (caseId, signal) => request('/api/cases/explain', { method: 'POST', body: { caseId }, signal }),
};
