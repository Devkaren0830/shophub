// URL del servidor. En producción se define con VITE_SERVER_URL (ver .env.example).
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || "http://localhost:3000").replace(/\/$/, "");
export const API_URL = import.meta.env.VITE_API_URL || `${SERVER_URL}/api`;
