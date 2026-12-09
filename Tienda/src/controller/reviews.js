import bd_consultas from "../config/db.js";
import pool from "../config/db_conection.js";
import User from "../models/user.js";

class ReviewController {
  db = new bd_consultas(pool);

  // ¿El usuario recibió (pedido "delivered") este producto?
  hasDelivered = async (userId, productId) => {
    const rows = await this.db.query(
      `SELECT oi.id FROM OrderItems oi
       JOIN Orders o ON o.id = oi.order_id
       WHERE o.user_id = ? AND o.status = 'delivered' AND oi.product_id = ?
       LIMIT 1`,
      [String(userId), productId],
    );
    return rows.length > 0;
  };

  canReview = async (req, res) => {
    try {
      const ok = await this.hasDelivered(req.user.id, req.params.id);
      res.status(200).json({ canReview: ok });
    } catch (error) {
      console.error("Error checking review permission:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  };

  // Reseñas del usuario (para saber qué productos ya calificó)
  getMyReviews = async (req, res) => {
    try {
      const rows = await this.db.query(
        "SELECT product_id, rating, comment FROM ProductReviews WHERE user_id = ?",
        [String(req.user.id)],
      );
      res.status(200).json(rows);
    } catch (error) {
      console.error("Error getting my reviews:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  };

  // Lista pública de reseñas de un producto + promedio
  getReviews = async (req, res) => {
    try {
      const { id } = req.params;
      const reviews = await this.db.query(
        "SELECT id, user_id, user_name, rating, comment, created_at FROM ProductReviews WHERE product_id = ? ORDER BY created_at DESC, id DESC",
        [id],
      );
      const count = reviews.length;
      const rating = count
        ? reviews.reduce((s, r) => s + r.rating, 0) / count
        : 0;
      res.status(200).json({
        reviews,
        count,
        rating: Math.round(rating * 10) / 10,
      });
    } catch (error) {
      console.error("Error getting reviews:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  };

  // Una reseña por usuario y producto (si ya existe, se actualiza)
  saveReview = async (req, res) => {
    try {
      const { id } = req.params;
      const userId = String(req.user.id);
      const rating = parseInt(req.body.rating);
      const comment = String(req.body.comment || "").trim().slice(0, 1000);

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return res
          .status(400)
          .json({ error: "La calificación debe ser de 1 a 5 estrellas" });
      }

      const product = await this.db.query(
        "SELECT id FROM Products WHERE id = ?",
        [id],
      );
      if (!product.length) {
        return res.status(404).json({ error: "Producto no encontrado" });
      }

      if (!(await this.hasDelivered(userId, id))) {
        return res.status(403).json({
          error: "Solo puedes reseñar productos de pedidos que ya te entregaron",
        });
      }

      let userName = "Cliente";
      try {
        const u = await User.findById(userId).select("name");
        if (u?.name) userName = u.name;
      } catch {
        // si falla la consulta se usa el nombre genérico
      }

      const existing = await this.db.query(
        "SELECT id FROM ProductReviews WHERE product_id = ? AND user_id = ?",
        [id, userId],
      );
      if (existing.length) {
        await this.db.query(
          "UPDATE ProductReviews SET rating = ?, comment = ?, user_name = ? WHERE id = ?",
          [rating, comment, userName, existing[0].id],
        );
        return res.status(200).json({ message: "Reseña actualizada" });
      }

      await this.db.save("ProductReviews", {
        product_id: id,
        user_id: userId,
        user_name: userName,
        rating,
        comment,
      });
      res.status(201).json({ message: "Reseña publicada" });
    } catch (error) {
      console.error("Error saving review:", error);
      res.status(500).json({ error: "Error interno del servidor" });
    }
  };
}

export default ReviewController;
