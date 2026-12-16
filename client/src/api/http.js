export const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/+$/, "");

function normalizePath(path) {
  if (!path) return "/";
  return path.startsWith("/") ? path : `/${path}`;
}

export function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null) return;
    const normalized = String(value).trim();
    if (normalized !== "") {
      searchParams.set(key, normalized);
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

export async function request(
  path,
  { method = "GET", params, body, token, signal } = {},
) {
  const endpoint = `${API_BASE}${normalizePath(path)}${buildQueryString(params)}`;

  const headers = {
    Accept: "application/json",
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  const contentType = response.headers.get("content-type") || "";
  let data = null;

  if (response.status !== 204) {
    data = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  }

  if (!response.ok) {
    const message =
      (typeof data === "object" &&
        data !== null &&
        (data.message || data.error)) ||
      (typeof data === "string" && data.trim()) ||
      `Request failed with status ${response.status}`;

    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export const http = {
  get: (path, options = {}) => request(path, { ...options, method: "GET" }),
  post: (path, body, options = {}) =>
    request(path, { ...options, method: "POST", body }),
  patch: (path, body, options = {}) =>
    request(path, { ...options, method: "PATCH", body }),
  put: (path, body, options = {}) =>
    request(path, { ...options, method: "PUT", body }),
  delete: (path, options = {}) =>
    request(path, { ...options, method: "DELETE" }),
};
