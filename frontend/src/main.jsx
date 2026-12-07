import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./style.css";
import "./styles/atelier.css";

// Global fetch wrapper: redirige al inicio si el backend responde 401 (token expirado)
if (typeof window !== "undefined") {
  const _originalFetch = window.fetch.bind(window);
  window.fetch = async (...args) => {
    try {
      const res = await _originalFetch(...args);
      if (res && res.status === 401) {
        try {
          localStorage.removeItem("token");
        } catch (e) {
          /* ignore */
        }
        window.location.href = "/";
      }
      return res;
    } catch (err) {
      // network error or other
      throw err;
    }
  };
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
