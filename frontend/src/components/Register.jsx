import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/login.css";
import { register as registerApi } from "../common/api/auth";
import { useAuth } from "../context/AuthContext";

const NAME_REGEX = /^[a-záéíóúñA-ZÁÉÍÓÚÑ\s]+$/;

const initialForm = {
  nombre: "",
  apellido: "",
  telefono: "",
  email: "",
  password: "",
  confirmPassword: "",
  role: "cliente",
};

export default function Register() {
  const { requestVerificationEmail } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Mismas reglas que valida el backend (validatorUser.js)
  const validateForm = () => {
    const e = {};
    if (form.nombre.trim().length < 3) e.nombre = "Mínimo 3 caracteres";
    else if (!NAME_REGEX.test(form.nombre)) e.nombre = "Solo letras";

    if (form.apellido.trim().length < 3) e.apellido = "Mínimo 3 caracteres";
    else if (!NAME_REGEX.test(form.apellido)) e.apellido = "Solo letras";

    if (!/^\d{10}$/.test(form.telefono)) e.telefono = "Deben ser 10 dígitos";

    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = "Correo inválido";

    const p = form.password;
    if (p.length < 8) e.password = "Mínimo 8 caracteres";
    else if (!/[A-Z]/.test(p)) e.password = "Debe incluir una mayúscula";
    else if (!/[a-z]/.test(p)) e.password = "Debe incluir una minúscula";
    else if (!/[0-9]/.test(p)) e.password = "Debe incluir un número";
    else if (!/[^a-zA-Z0-9]/.test(p))
      e.password = "Debe incluir un carácter especial";

    if (form.confirmPassword !== form.password)
      e.confirmPassword = "Las contraseñas no coinciden";

    return e;
  };

  const handleChange = (ev) => {
    const { name, value } = ev.target;
    setForm((f) => ({
      ...f,
      [name]: name === "telefono" ? value.replace(/\D/g, "").slice(0, 10) : value,
    }));
    if (errors[name] || errors.general) {
      setErrors((er) => ({ ...er, [name]: "", general: "" }));
    }
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // El backend valida nombre/apellido/telefono y guarda name/phone/role.
    const payload = {
      nombre: form.nombre.trim(),
      apellido: form.apellido.trim(),
      telefono: form.telefono,
      name: `${form.nombre.trim()} ${form.apellido.trim()}`,
      phone: form.telefono,
      role: form.role,
      email: form.email.trim(),
      password: form.password,
    };

    setIsLoading(true);
    try {
      await registerApi(payload);
      // Guardamos el payload para poder reenviar el código desde la verificación.
      requestVerificationEmail({
        email: payload.email,
        status: true,
        payload,
      });
      navigate("/verifyAccount");
    } catch (error) {
      const data = error?.response?.data;
      if (data?.errors?.length) {
        const fieldErrors = {};
        data.errors.forEach((x) => {
          fieldErrors[x.campo] = x.mensaje;
        });
        setErrors(fieldErrors);
      } else {
        setErrors({
          general:
            data?.message || "No se pudo crear la cuenta. Intenta de nuevo.",
        });
      }
    }
    setIsLoading(false);
  };

  const field = (name, label, type = "text", placeholder = "") => (
    <div className="form-group">
      <label htmlFor={name} className="form-label">
        {label}
      </label>
      <input
        type={type}
        id={name}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        className={`form-input ${errors[name] ? "error" : ""}`}
        inputMode={name === "telefono" ? "numeric" : undefined}
      />
      {errors[name] && <span className="error-message">{errors[name]}</span>}
    </div>
  );

  return (
    <div className="login-container">
      <div className="login-wrapper">
        <div className="login-image-section">
          <img
            src="/banner-bg.png"
            alt="Shopping"
            className="login-image"
          />
          <div className="login-overlay">
            <span className="login-brand">Shop<i>Hub</i></span>
            <h1>Crea tu cuenta.</h1>
            <p>Guarda tus favoritos, sigue tus pedidos y compra más rápido.</p>
          </div>
        </div>

        <div className="login-form-section">
          <div className="form-container">
            <div className="form-header">
              <h2>Crear Cuenta</h2>
              <p>Te enviaremos un código de verificación a tu correo</p>
            </div>

            <form onSubmit={handleSubmit} className="login-form" noValidate>
              {errors.general && (
                <div className="error-banner">
                  <span>⚠️ {errors.general}</span>
                </div>
              )}

              {field("nombre", "👤 Nombre", "text", "Karen")}
              {field("apellido", "👤 Apellido", "text", "López")}
              {field("telefono", "📱 Teléfono", "text", "3001234567")}
              {field("email", "📧 Email", "email", "ejemplo@correo.com")}

              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  🔐 Contraseña
                </label>
                <div className="password-input-wrapper">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Mayúscula, minúscula, número y símbolo"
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

              {field(
                "confirmPassword",
                "🔐 Confirmar contraseña",
                showPassword ? "text" : "password",
                "Repite la contraseña",
              )}

              <div className="form-group">
                <label htmlFor="role" className="form-label">
                  🏷️ Tipo de cuenta
                </label>
                <select
                  id="role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  className="form-input"
                >
                  <option value="cliente">Cliente (quiero comprar)</option>
                  <option value="vendedor">Vendedor (quiero vender)</option>
                </select>
              </div>

              <button
                type="submit"
                className="login-button"
                disabled={isLoading}
              >
                {isLoading ? "Creando cuenta..." : "Crear Cuenta"}
              </button>
            </form>

            <div className="signup-section">
              <p>
                ¿Ya tienes cuenta? <Link to="/login">Inicia sesión</Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
