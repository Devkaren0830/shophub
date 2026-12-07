import React from "react";
import "../styles/successAlert.css";

// Alerta estándar de éxito
const SuccessAlert = ({ onContinue, title, message, buttonText }) => {
  return (
    <div className="alert-overlay">
      <div className="alert-modal">
        <div className="alert-icon-wrapper">
          <div className="alert-icon-bg"></div>
          <div className="alert-icon-checkmark">✓</div>
        </div>
        <div className="alert-content">
          <h2>{title || "¡Acción Exitosa!"}</h2>
          <p>{message || "La operación se ha completado correctamente."}</p>
        </div>
        <button className="alert-button" onClick={onContinue}>
          {buttonText || "Continuar"}
        </button>
      </div>
    </div>
  );
};

// Alerta personalizada para mostrar el contenido del producto
export const ProductInfoAlert = ({ children, onClose }) => (
  <div className="alert-overlay" onClick={onClose}>
    {/* stopPropagation evita que el modal se cierre al hacer clic dentro de la tarjeta */}
    <div className="alert-modal product-info-modal" onClick={(e) => e.stopPropagation()}>
      {children}
    </div>
  </div>
);

export default SuccessAlert;
