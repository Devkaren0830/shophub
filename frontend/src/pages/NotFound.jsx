import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/notFound.css";

const NotFound = () => {
  const navigate = useNavigate();

  return (
    <div className="not-found-container">
      <div className="not-found-content">
        <div className="not-found-image">
          <span className="error-code">404</span>
          <div className="animated-circles">
            <div className="circle"></div>
            <div className="circle"></div>
            <div className="circle"></div>
          </div>
        </div>
        <div className="not-found-text">
          <h1>¡Ups! Página no encontrada</h1>
          <p>
            Parece que la página que buscas se ha ido de compras o nunca existió. 
            No te preocupes, puedes volver al inicio con un solo clic.
          </p>
        </div>
        <div className="not-found-actions">
          <button className="primary-btn" onClick={() => navigate("/")}>
            Volver al Inicio
          </button>
          <button className="secondary-btn" onClick={() => navigate(-1)}>
            Página Anterior
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFound;
