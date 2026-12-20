const API_URL = import.meta.env.VITE_API_URL || "";

export function getToken() {
  return localStorage.getItem("chorus_token");
}

export function setToken(token) {
  if (token) localStorage.setItem("chorus_token", token);
  else localStorage.removeItem("chorus_token");
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed.");
    error.status = response.status;
    if (response.status === 401 && token && token === getToken()) {
      window.dispatchEvent(new Event("chorus:expired"));
    }
    throw error;
  }
  return data;
}

export const mediaUrl = (path) => path?.startsWith("/uploads/") ? API_URL + path : path;

