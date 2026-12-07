import { useState } from "react";
import "../styles/verifyAccount.css";
import SuccessAlert from "./SuccessAlert";
import { useAuth } from "../context/AuthContext";
import { verifyCode } from "../common/api/auth";
import { useNavigate } from "react-router-dom";

export default function VerifyAccount({ onResendCode }) {
  const { verificationEmail } = useAuth();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [codeResent, setCodeResent] = useState(false);
  const [successMessage, setSuccessMessage] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!code.trim()) {
      setError("Por favor ingresa el código de verificación");
      return;
    }

    if (code.length !== 6) {
      setError("El código debe tener 6 dígitos");
      return;
    }

    setIsLoading(true);
    try {
      const res = await verifyCode(verificationEmail?.email, code);
      console.log("respuesta: ", res);
      
      
      if (res?.data?.success) {
        setSuccessMessage(true);
        // Redirigir automáticamente después de 4 segundos si no hacen clic
        setTimeout(() => {
          navigate("/login");
        }, 6000);
      } else {
        setError(res?.data?.message || "Código de verificación incorrecto");
      }
    } catch (err) {
      setError(err.status === 400 ?err.response.data.message || 
        "Error de conexión. Por favor intenta de nuevo." : 
        "Error de conexión. Por favor intenta de nuevo."
      );
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!onResendCode) return;
    setCodeResent(true);
    try {
      await onResendCode();
    } catch (err) {
      console.error("Error resending code:", err);
    }
    setTimeout(() => setCodeResent(false), 3000);
  };

  return (
    <>
      {successMessage && (
        <SuccessAlert 
          title="¡Verificación Exitosa!"
          message="Tu cuenta ha sido confirmada. Ya puedes acceder a todas las funciones de la tienda."
          buttonText="Iniciar Sesión"
          onContinue={() => navigate("/login")}
        />
      )}
      
      <div className="verify-account-container">
      <div className="verify-account-card">
        <div className="verify-header">
          <div className="verify-icon">🔐</div>
          <h1>Verificar Cuenta</h1>
          <p>Confirma tu identidad para continuar</p>
        </div>

        <div className="verify-info">
          <p className="info-label">Hemos enviado un código a:</p>
          <p className="email-address">{verificationEmail?.email || "tu correo"}</p>
        </div>

        <form onSubmit={handleSubmit} className="verify-form">
          <div className="form-group">
            <label htmlFor="verification-code" className="form-label">
              Código de Verificación
            </label>
            <input
              type="text"
              id="verification-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                if (error) setError("");
              }}
              placeholder="000000"
              maxLength="6"
              className={`code-input ${error ? "error" : ""}`}
              inputMode="numeric"
            />
            {error && <span className="error-message">{error}</span>}
          </div>

          <button
            type="submit"
            className="verify-button"
            disabled={isLoading || code.length !== 6}
          >
            {isLoading ? "Verificando..." : "Verificar Código"}
          </button>
        </form>

        <div className="resend-container">
          <p className="resend-text">¿No recibiste el código?</p>
          <button
            type="button"
            className={`resend-button ${codeResent ? "sent" : ""}`}
            onClick={handleResendCode}
            disabled={isLoading}
          >
            {codeResent ? "✓ Código reenviado" : "Enviar nuevamente"}
          </button>
        </div>

        <div className="verify-footer">
          <p className="footer-text">
            ⏱️ El código expira en <strong>10 minutos</strong>
          </p>
        </div>
        </div>
      </div>
    </>
  );
}
