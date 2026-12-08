// URL del servidor:
//  - desarrollo (npm run dev)   -> frontend/.env.development  (localhost)
//  - producción (npm run build) -> frontend/.env.production   (Render)
// Si VITE_SERVER_URL no existe, se elige según el modo.
const fallback = import.meta.env.PROD ? "https://shophub-api-ktxe.onrender.com" : "http://localhost:3000";
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL || fallback).replace(/\/$/, "");
export const API_URL = import.meta.env.VITE_API_URL || `${SERVER_URL}/api`;
