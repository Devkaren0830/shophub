import { useEffect, useState } from "react";
import { getReviews, saveReview, canReview } from "../common/api/reviews";
import { useAuth } from "../context/AuthContext";

const Stars = ({ value }) => (
  <span className="stars-wrapper">
    {"★".repeat(value)}
    {"☆".repeat(5 - value)}
  </span>
);

// Reseñas del producto: lista pública y formulario para usuarios con sesión
export default function ProductReviews({ productId, onChange }) {
  const { isAuthenticated, userData } = useAuth();
  const [data, setData] = useState({ reviews: [], count: 0, rating: 0 });
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const [allowed, setAllowed] = useState(false);

  const load = async () => {
    try {
      setData(await getReviews(productId));
    } catch (e) {
      console.error("Error al cargar reseñas:", e);
    }
  };

  useEffect(() => {
    load();
  }, [productId]);

  useEffect(() => {
    if (!isAuthenticated) {
      setAllowed(false);
      return;
    }
    canReview(productId)
      .then(setAllowed)
      .catch(() => setAllowed(false));
  }, [productId, isAuthenticated]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating) {
      setMsg("Elige de 1 a 5 estrellas.");
      return;
    }
    setSending(true);
    try {
      await saveReview(productId, rating, comment);
      setMsg("¡Gracias por tu reseña!");
      setComment("");
      await load();
      onChange?.();
    } catch (err) {
      setMsg(err.response?.data?.error || "No se pudo enviar la reseña.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="reviews-section" onClick={(e) => e.stopPropagation()}>
      <h4 className="reviews-title">
        Reseñas{" "}
        {data.count > 0 && (
          <span className="reviews-avg">
            ★ {data.rating} · {data.count}
          </span>
        )}
      </h4>

      {data.reviews.length === 0 ? (
        <p className="reviews-empty">Aún no hay reseñas. ¡Sé el primero!</p>
      ) : (
        <ul className="reviews-list">
          {data.reviews.map((r) => (
            <li key={r.id} className="review-item">
              <div className="review-top">
                <b>{r.user_name || "Cliente"}</b>
                <Stars value={r.rating} />
              </div>
              {r.comment && <p>{r.comment}</p>}
              <small>
                {new Date(r.created_at).toLocaleDateString("es-CO")}
              </small>
            </li>
          ))}
        </ul>
      )}

      {isAuthenticated && allowed ? (
        <form className="review-form" onSubmit={submit}>
          <div className="review-stars-input" role="radiogroup" aria-label="Calificación">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                type="button"
                key={n}
                className={n <= rating ? "on" : ""}
                onClick={() => setRating(n)}
                aria-label={`${n} ${n === 1 ? "estrella" : "estrellas"}`}
              >
                ★
              </button>
            ))}
          </div>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder={`Cuéntanos tu experiencia${userData?.name ? `, ${userData.name}` : ""}`}
          />
          <button type="submit" className="review-submit" disabled={sending}>
            {sending ? "Enviando..." : "Publicar reseña"}
          </button>
          {msg && <p className="review-msg">{msg}</p>}
        </form>
      ) : (
        <p className="reviews-empty">
          {isAuthenticated
            ? "Podrás dejar tu reseña cuando recibas este producto."
            : "Inicia sesión para dejar tu reseña."}
        </p>
      )}
    </div>
  );
}
