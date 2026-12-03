import jwt from "jsonwebtoken";
import { AppError } from "./errorHandler.js";

function jwtSecret() {
  const secreto = process.env.JWT_SECRET;
  if (!secreto || secreto.length < 32) {
    throw new Error("JWT_SECRET debe definirse en .env con mínimo 32 caracteres.");
  }
  return secreto;
}

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const bearer = header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = req.cookies?.pg_access || bearer;

  if (!token) {
    return next(new AppError("Debes iniciar sesión para realizar esta acción.", 401));
  }

  try {
    const payload = jwt.verify(token, jwtSecret());
    if (payload.typ !== "access") throw new Error("tipo incorrecto");
    req.user = { ...payload, id: payload.sub }; // el JWT guarda el id en "sub"
    next();
  } catch {
    return next(new AppError("Sesión inválida o expirada. Inicia sesión nuevamente.", 401));
  }
}

export function requireRol(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return next(new AppError("Acceso restringido: no tienes el rol requerido.", 403));
    }
    next();
  };
}

export const requireAdmin = requireRol("ADMIN");