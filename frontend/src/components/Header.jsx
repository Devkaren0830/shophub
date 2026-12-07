import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { Sun, Moon, ShoppingBag, User } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import "../styles/header.css";

export default function Header({
  user,
  onLogout,
  cartCount,
  onCartClick,
  onHomeClick,
  isMobileMenuOpen,
  setIsMobileMenuOpen,
}) {
  const { theme, toggleTheme } = useTheme();
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <nav className={`store-navbar ${isMobileMenuOpen ? "mobile-open" : ""}`}>
      <div className="navbar-content">
        <div className="nav-left">
          {!isMobileMenuOpen && (
            <button
              className="mobile-menu-btn"
              onClick={() => setIsMobileMenuOpen(true)}
              aria-label="Open Menu"
            >
              <div className="hamburger">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </button>
          )}

          <Link to="/" className="brand-logo" onClick={() => { onHomeClick(); setIsMobileMenuOpen(false); }}>
            <span>Shop<i>Hub</i></span>
          </Link>
        </div>

        <div className={`nav-links-container ${isMobileMenuOpen ? "active" : ""}`}>
          <div className="mobile-menu-header">
            <button
              className="close-menu-btn"
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label="Close Menu"
            >
              ✕
            </button>
          </div>
          <ul className="nav-links">
            <li>
              <Link to="/" className="nav-link" onClick={() => { onHomeClick(); setIsMobileMenuOpen(false); }}>
                Inicio
              </Link>
            </li>
            <li>
              <a href="#" className="nav-link" onClick={() => setIsMobileMenuOpen(false)}>
                Novedades
              </a>
            </li>
            <li>
              <a href="#" className="nav-link" onClick={() => setIsMobileMenuOpen(false)}>
                Colecciones
              </a>
            </li>
            <li>
              <a href="#" className="nav-link" onClick={() => setIsMobileMenuOpen(false)}>
                Ofertas
              </a>
            </li>
            <li className="mobile-only-actions">
              <button onClick={toggleTheme} className="mobile-action-btn">
                {theme === "light" ? "🌙 Modo Oscuro" : "☀️ Modo Claro"}
              </button>
              {user ? (
                <button onClick={onLogout} className="mobile-action-btn logout">
                  🚪 Cerrar Sesión
                </button>
              ) : (
                <Link to="/login" className="mobile-action-btn login" onClick={() => setIsMobileMenuOpen(false)}>
                  👤 Iniciar Sesión
                </Link>
              )}
            </li>
          </ul>
        </div>

        <div className="nav-actions">
          <button
            className="cart-trigger"
            onClick={onCartClick}
            title="Ver carrito"
          >
            <ShoppingBag size={18} className="cart-icon" />
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </button>

          {!isMobileMenuOpen && (
            <>
              {user ? (
                <div className="user-section" ref={profileMenuRef} style={{ position: "relative" }}>
                  <span className="user-name">{user?.name}</span>
                  <button
                    className="user-avatar-btn"
                    onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0 }}
                  >
                    <div className="user-avatar"><User size={16} /></div>
                  </button>

                  {isProfileMenuOpen && (
                    <div className="profile-dropdown-menu">
                      {user.role === "vendedor" && (
                        <Link to="/dashboard" className="dropdown-item" onClick={() => setIsProfileMenuOpen(false)}>
                          🏪 Panel de Administrador
                        </Link>
                      )}
                      <Link to="/myorders" className="dropdown-item" onClick={() => setIsProfileMenuOpen(false)}>
                        📦 Mis Órdenes
                      </Link>
                      <button 
                        className="dropdown-item logout-dropdown-item" 
                        onClick={() => { onLogout(); setIsProfileMenuOpen(false); }}
                      >
                        🚪 Cerrar Sesión
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="guest-actions">
                  <Link to="/login" className="login-link">
                    Iniciar Sesión
                  </Link>
                </div>
              )}

              <button
                onClick={toggleTheme}
                className="theme-toggle"
                title={`Cambiar a ${theme === "light" ? "modo oscuro" : "modo claro"}`}
              >
                {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
