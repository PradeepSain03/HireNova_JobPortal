/**
 * Centralized API client built on native `fetch` (no axios).
 *
 * - Base URL from `VITE_API_BASE_URL` (fallback: http://localhost:8000/api/v1)
 * - Cookies always sent (`credentials: "include"` == axios `withCredentials`)
 * - JSON request/response handling (FormData passed through untouched)
 * - Request timeout via AbortController
 * - Request/response interceptor chains
 * - Normalized `ApiError` (server `message`, `status`, raw `data`)
 */

const DEFAULT_TIMEOUT_MS = 15000;

export const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || "http://localhost:8000/api/v1"
).replace(/\/+$/, "");

/** Error thrown for network failures, timeouts, and non-2xx responses. */
export class ApiError extends Error {
  constructor(message, { status = 0, data = null, url = "" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.url = url;
  }
}

/* ----------------------------- interceptors ----------------------------- */

const requestInterceptors = []; // (config, url) => config | void (may be async)
const responseInterceptors = []; // { onFulfilled?, onRejected? } (may be async)

/** Register a request interceptor. Returns an unregister function. */
export function addRequestInterceptor(fn) {
  requestInterceptors.push(fn);
  return () => {
    const i = requestInterceptors.indexOf(fn);
    if (i !== -1) requestInterceptors.splice(i, 1);
  };
}

/** Register response interceptors. Returns an unregister function. */
export function addResponseInterceptor(onFulfilled, onRejected) {
  const entry = { onFulfilled, onRejected };
  responseInterceptors.push(entry);
  return () => {
    const i = responseInterceptors.indexOf(entry);
    if (i !== -1) responseInterceptors.splice(i, 1);
  };
}

/* ------------------------------- helpers -------------------------------- */

function buildUrl(url, query) {
  const full = /^https?:\/\//i.test(url)
    ? url
    : `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;

  if (!query) return full;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) value.forEach((v) => params.append(key, String(v)));
    else params.append(key, String(value));
  }
  const qs = params.toString();
  if (!qs) return full;
  return `${full}${full.includes("?") ? "&" : "?"}${qs}`;
}

function hasHeader(headers, name) {
  const lower = name.toLowerCase();
  return Object.keys(headers).some((k) => k.toLowerCase() === lower);
}

async function runRejected(err) {
  for (const { onRejected } of responseInterceptors) {
    if (onRejected) {
      const result = await onRejected(err);
      if (result !== undefined) return result; // interceptor recovered
    }
  }
  throw err;
}

/* ------------------------------ core call ------------------------------- */

/**
 * @param {string} url Absolute URL or path relative to API_BASE_URL.
 * @param {object} [options]
 * @param {string} [options.method="GET"]
 * @param {any}    [options.body]         JSON-serializable, string, or FormData
 * @param {object} [options.headers]
 * @param {object} [options.query]        querystring params
 * @param {number} [options.timeout=15000]
 * @param {string} [options.credentials="include"]
 * @param {AbortSignal} [options.signal]
 * @returns {Promise<{ ok: boolean, status: number, data: any, headers: Headers, url: string }>}
 */
export async function apiRequest(url, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    query,
    timeout = DEFAULT_TIMEOUT_MS,
    credentials = "include",
    signal,
    ...rest
  } = options;

  const finalUrl = buildUrl(url, query);

  let config = { method, headers: { ...headers }, body, credentials, ...rest };

  // request interceptors
  for (const interceptor of requestInterceptors) {
    const patched = await interceptor(config, finalUrl);
    if (patched) config = patched;
  }

  // body handling: JSON-stringify objects; NEVER set Content-Type for FormData
  if (config.body != null && !(config.body instanceof FormData)) {
    if (typeof config.body !== "string" && !hasHeader(config.headers, "Content-Type")) {
      config.headers["Content-Type"] = "application/json";
    }
    if (typeof config.body !== "string") config.body = JSON.stringify(config.body);
  }

  // timeout + external abort signal
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  }
  config.signal = controller.signal;

  let response;
  try {
    response = await fetch(finalUrl, config);
  } catch (err) {
    clearTimeout(timer);
    const aborted = err?.name === "AbortError";
    return runRejected(
      new ApiError(aborted ? `Request to ${finalUrl} timed out or was aborted` : `Network error calling ${finalUrl}`, {
        url: finalUrl,
      })
    );
  }
  clearTimeout(timer);

  // parse body (tolerate empty / non-JSON)
  let data = null;
  if (response.status !== 204) {
    const text = await response.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }
  }

  if (!response.ok) {
    const message =
      (data && (data.message || data.error)) ||
      `Request failed with status ${response.status}`;
    return runRejected(new ApiError(message, { status: response.status, data, url: finalUrl }));
  }

  let result = { ok: true, status: response.status, data, headers: response.headers, url: finalUrl };
  for (const { onFulfilled } of responseInterceptors) {
    if (onFulfilled) result = (await onFulfilled(result)) ?? result;
  }
  return result;
}

/* --------------------------- convenience verbs -------------------------- */

export const apiGet = (url, options = {}) => apiRequest(url, { ...options, method: "GET" });
export const apiPost = (url, body, options = {}) => apiRequest(url, { ...options, method: "POST", body });
export const apiPut = (url, body, options = {}) => apiRequest(url, { ...options, method: "PUT", body });
export const apiPatch = (url, body, options = {}) => apiRequest(url, { ...options, method: "PATCH", body });
export const apiDelete = (url, options = {}) => apiRequest(url, { ...options, method: "DELETE" });
