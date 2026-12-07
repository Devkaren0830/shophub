import { Navigate } from "react-router-dom";
import VerifyAccount from "../components/VerifyAccount";
import { useAuth } from "../context/AuthContext";
import { register } from "../common/api/auth";

export function VerifyEmail() {
  const { verificationEmail } = useAuth();

  if (!verificationEmail.status) return <Navigate to="/" />;

  // Reenviar el código = volver a llamar a /register con los mismos datos:
  // el backend genera un código nuevo para la cuenta pendiente.
  // Solo disponible si el usuario llegó desde el formulario de registro.
  const onResendCode = verificationEmail.payload
    ? () => register(verificationEmail.payload)
    : undefined;

  return <VerifyAccount onResendCode={onResendCode} />;
}
