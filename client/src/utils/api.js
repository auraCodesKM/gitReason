// All calls to our server go through apiFetch. credentials: "include" sends the login cookie.
export const API_URL = import.meta.env.VITE_API_URL || "";

export function apiUrl(path) {
  return `${API_URL}${path}`;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), { credentials: "include", ...options });
}
