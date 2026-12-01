import jwt from "jsonwebtoken";
import { AppError } from "./errorHandler.js";

const JWT_SECRET = process.env.JWT_SECRET || "marisqueria_secreto_super_seguro_2026";

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return next(new AppError("Debes iniciar sesión para realizar esta acción.", 401));
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return next(new AppError("Sesión inválida o expirada. Inicia sesión nuevamente.", 401));
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.rol !== "ADMIN") {
    return next(new AppError("Acceso restringido: solo administradores.", 403));
  }
  next();
}