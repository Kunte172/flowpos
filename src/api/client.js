const API_URL = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");

let accessToken = null;
let refreshPromise = null;

export function setAccessToken(token) {
  accessToken = token;
}

async function parseResponse(response) {
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "Yêu cầu không thành công");
    error.status = response.status;
    error.code = data.code;
    error.requestId = data.requestId || response.headers.get("x-request-id");
    error.details = data.issues || data.errors;
    if (response.status >= 500 && error.requestId) error.message = `${error.message} (Mã lỗi: ${error.requestId})`;
    throw error;
  }
  return data;
}

async function send(path, options = {}) {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });
}

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = send("/api/auth/refresh", { method: "POST" })
      .then(parseResponse)
      .then((data) => {
        setAccessToken(data.accessToken);
        return data;
      })
      .catch((error) => {
        setAccessToken(null);
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiFetch(path, options = {}, retry = true) {
  let response = await send(path, options);
  if (response.status === 401 && retry && path !== "/api/auth/refresh") {
    await refreshAccessToken();
    response = await send(path, options);
  }
  return parseResponse(response);
}
