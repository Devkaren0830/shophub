import jwt from "jsonwebtoken";

export const validateToken = (req, res, next) => {
  if (!req.body?.token && !req.headers?.authorization) {
    return res.status(401).json({ message: "Token no proporcionado" });
  }
  const authHeader = req.headers.authorization
    ? req.headers.authorization
    : req.body.token;
  if (!authHeader) {
    return res.status(401).json({ message: "Token no proporcionado" });
  }

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Formato inválido" });
  }

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Formato inválido" });
  }

  const token = authHeader.split(" ")[1].trim();

  if (!token) {
    return res.status(401).json({ message: "Token vacío" });
  }

  try {
    const decoded = jwt.verify(token, process.env.SECRET_KEY);
    req.user = decoded;
    next();
  } catch (error) {
    console.log("ERROR VERIFY:", error.message);
    return res.status(401).json({ message: "Token inválido" });
  }
};