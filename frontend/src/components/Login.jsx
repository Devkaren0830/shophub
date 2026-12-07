import { useState } from "react";
import "../styles/login.css";
import { login as loginApi } from "../common/api/auth";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const { login, requestVerificationEmail } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsLoading(true);

    try {
      const res = await loginApi(email, password);
      if (res?.data?.token) {
        login(res.data.user_, res.data.token);
        if (res.data.user_.role === "vendedor") {
          navigate("/dashboard");
        } else {
          navigate("/");
        }
      }
    } catch (error) {
      const data = error?.response?.data;
      if (error?.response?.status === 403 && data?.needsVerification) {
        // Cuenta creada pero sin verificar: llevar a la pantalla del código.
        // No hay payload guardado, así que el reenvío no estará disponible.
        requestVerificationEmail({ email, status: true });
        navigate("/verifyAccount");
        setIsLoading(false);
        return;
      }
      setErrors({
        general:
          error?.response?.status === 404 || error?.response?.status === 401
            ? data?.message || "Credenciales incorrectas."
            : "Error de servidor. Intenta de nuevo.",
      });
    }

    setIsLoading(false);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === "email") {
      setEmail(value);
      if (errors.email) setErrors({ ...errors, email: "" });
    } else if (name === "password") {
      setPassword(value);
      if (errors.password) setErrors({ ...errors, password: "" });
    }
  };

  return (
    <div className="login-container">
      <div className="login-wrapper">
        {/* Left Side - Imagen y mensaje */}
        <div className="login-image-section">
          <img
            src="/banner-bg.png"
            alt="Shopping"
            className="login-image"
          />
          <div className="login-overlay">
            <span className="login-brand">Shop<i>Hub</i></span>
            <h1>Bienvenida de vuelta.</h1>
            <p>Accede para ver tus pedidos, guardar favoritos y comprar más rápido.</p>
          </div>
        </div>

        {/* Right Side - Formulario de Login */}
        <div className="login-form-section">
          <div className="form-container">
            <div className="form-header">
              <h2>Inicia Sesión</h2>
              <p>Accede a tu cuenta</p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              {errors.general && (
                <div className="error-banner">
                  <span>⚠️ {errors.general}</span>
                </div>
              )}

              {/* Email */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">
                  📧 Email
                </label>
                <input
                  type="text"
                  id="email"
                  name="email"
                  value={email}
                  onChange={handleInputChange}
                  placeholder="ejemplo@correo.com"
                  className={`form-input ${errors.email ? "error" : ""}`}
                />
                {errors.email && (
                  <span className="error-message">{errors.email}</span>
                )}
              </div>

              {/* Contraseña */}
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  🔐 Contraseña
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={password}
                    onChange={handleInputChange}
                    placeholder="Mínimo 6 caracteres"
                    className={`form-input ${errors.password ? "error" : ""}`}
                  />
                  <button
                    type="button"
                    className="toggle-password-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    title={
                      showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                    }
                  >
                    {showPassword ? "👁️" : "👁️‍🗨️"}
                  </button>
                </div>
                {errors.password && (
                  <span className="error-message">{errors.password}</span>
                )}
              </div>

              {/* Opciones */}
              <div className="form-options">
                <label className="remember-me">
                  <input type="checkbox" />
                  <span>Recuérdame</span>
                </label>
                <a href="#" className="forgot-password">
                  ¿Olvidaste tu contraseña?
                </a>
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={isLoading}
              >
                {isLoading ? "Iniciando..." : "Iniciar Sesión"}
              </button>
            </form>

            <div className="signup-section">
              <p>
                ¿No tienes cuenta? <Link to="/register">Regístrate aquí</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
