import { Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import "../styles/headerAdmin.css";

export default function HeaderAdmin({ user, onLogout }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="admin-header">
      <div className="header-content">
        <div className="logo-section">
          <div className="logo">
            <span className="logo-icon">🏪</span>
            <span className="logo-text">ShopHub Store</span>
          </div>
        </div>

        <div className="header-actions">
          <button
            onClick={toggleTheme}
            className="theme-toggle"
            title={`Cambiar a ${theme === "light" ? "modo oscuro" : "modo claro"}`}
          >
            {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
          </button>

          <div className="user-info">
            <span className="user-icon">👨‍💼</span>
            <div className="user-details">
              <span className="user-name">{user?.name}</span>
              <span className="user-role">Vendedor</span>
            </div>
          </div>

          <button className="logout-button" onClick={onLogout}>
            🚪 Cerrar Sesión
          </button>
        </div>
      </div>
    </header>
  );
}
