// The API address. Empty (or "/") means the same site, which is how a hosted site passes /api on to the server.
export const API = (import.meta.env.VITE_API_BASE || "").replace(/\/+$/, "");
