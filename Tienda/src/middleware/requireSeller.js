import User from "../models/user.js";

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
