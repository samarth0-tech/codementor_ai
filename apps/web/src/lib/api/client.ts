import { ApiError, parseErrorResponse } from "./errors";
import { emitToast } from "./toast-bus";

function notifyOnTransientError(error: ApiError): void {
  if (error.status === 429 || error.code === "RATE_LIMITED") {
    emitToast({
      tone: "warning",
      title: "Rate limit reached",
      message: error.message || "Too many requests. Please wait a moment before trying again.",
    });
    return;
  }
  if (
    error.status === 0 ||
    error.status === 502 ||
    error.status === 503 ||
    error.status === 504 ||
    error.code === "BACKEND_UNAVAILABLE" ||
    error.code === "NETWORK_ERROR"
  ) {
    emitToast({
      tone: "warning",
      title: "Server waking up",
      message:
        "The backend is warming up or temporarily unreachable. Please retry in a few seconds.",
    });
  }
}

/**
 * Browser-side API client. The browser only ever talks to OUR Next.js server (/api/backend/*),
 * which forwards to Express. There are no tokens here: the Auth.js cookie is sent automatically.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body !== undefined && !(init.body instanceof FormData) && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  let res: Response;
  try {
    res = await fetch(`/api/backend${path}`, { ...init, headers });
  } catch {
    const err = new ApiError(
      0,
      "NETWORK_ERROR",
      "Could not reach the server. Check your connection.",
    );
    notifyOnTransientError(err);
    throw err;
  }
  if (!res.ok) {
    const err = await parseErrorResponse(res);
    notifyOnTransientError(err);
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  put: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, {
      method: "PATCH",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};
