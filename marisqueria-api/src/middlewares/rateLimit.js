import rateLimit from "express-rate-limit";

const base = { standardHeaders: true, legacyHeaders: false };

export const limiteApi = rateLimit({
  ...base, windowMs: 60 * 1000, max: 300,
  message: { ok: false, error: "Demasiadas solicitudes. Intenta de nuevo en un minuto." }
});

export const limiteLogin = rateLimit({
  ...base, windowMs: 15 * 60 * 1000, max: 5,
  message: { ok: false, error: "Demasiados intentos de acceso. Intenta en 15 minutos." }
});

export const limiteReset = rateLimit({
  ...base, windowMs: 60 * 60 * 1000, max: 3,
  message: { ok: false, error: "Has solicitado demasiados correos de recuperación. Intenta en una hora." }
});