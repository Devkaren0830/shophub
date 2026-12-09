import { useState } from "react";
import { saveReview } from "../common/api/reviews";
import "../styles/reviewModal.css";

const LABELS = ["", "Malo", "Regular", "Bueno", "Muy bueno", "Excelente"];

// Ventana para calificar un producto recibido (crea o actualiza la reseña)
export default function ReviewModal({ item, existing, onClose, onSaved }) {
  const [rating, setRating] = useState(existing?.rating || 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(existing?.comment || "");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setError("Elige de 1 a 5 estrellas.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await saveReview(item.product_id, rating, comment);
      onSaved({ product_id: item.product_id, rating, comment });
    } catch (err) {
      setError(err.response?.data?.error || "No se pudo enviar la reseña.");
    } finally {
      setSending(false);
    }
  };

  const shown = hover || rating;

  return (
    <div className="review-overlay" onClick={onClose}>
      <form
        className="review-modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <button type="button" className="review-close" onClick={onClose} aria-label="Cerrar">
          ✕
        </button>
        <h3>{existing ? "Editar tu reseña" : "¿Qué tal estuvo tu compra?"}</h3>
        <div className="review-product">
          {item.image && <img src={item.image} alt="" />}
          <span>{item.name}</span>
        </div>

        <div className="review-stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              type="button"
              key={n}
              className={n <= shown ? "on" : ""}
              onMouseEnter={() => setHover(n)}
              onClick={() => setRating(n)}
              aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
            >
              ★
            </button>
          ))}
          <span className="review-label">{LABELS[shown]}</span>
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Cuéntanos qué te pareció (opcional): calidad, entrega, si lo recomendarías..."
        />
        {error && <p className="review-error">{error}</p>}
        <button type="submit" className="review-send" disabled={sending}>
          {sending ? "Enviando..." : existing ? "Guardar cambios" : "Publicar reseña"}
        </button>
      </form>
    </div>
  );
}
