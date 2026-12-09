import User from "../models/user.js";
import pool from "../config/db_conection.js";

// Solo deja pasar a cuentas con rol "vendedor". Consulta el rol en la BD
// (el token no lo incluye), así que funciona con sesiones ya abiertas.
export const requireSeller = async (req, res, next) => {
  try {
    const user = await User.findById(req.user?.id).select("role");
    if (user?.role !== "vendedor") {
      return res.status(403).json({ message: "Solo para vendedores" });
    }
    next();
  } catch {
    return res.status(403).json({ message: "No autorizado" });
  }
};

// El producto debe existir y ser del vendedor (los productos de ejemplo sin
// dueño, id_user NULL, los puede gestionar cualquier vendedor).
export const requireProductOwner = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_user FROM Products WHERE id = ?",
      [req.params.id],
    );
    if (!rows.length) {
      return res.status(404).json({ message: "Producto no encontrado" });
    }
    const owner = rows[0].id_user;
    if (owner && String(owner) !== String(req.user.id)) {
      return res
        .status(403)
        .json({ message: "Este producto pertenece a otro vendedor" });
    }
    next();
  } catch (error) {
    console.error("Error verificando dueño del producto:", error);
    return res.status(500).json({ message: "Error interno del servidor" });
  }
};
