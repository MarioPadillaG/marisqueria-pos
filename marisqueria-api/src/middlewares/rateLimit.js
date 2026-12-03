import rateLimit from "express-rate-limit";

const base = { standardHeaders: true, legacyHeaders: false };
const enProduccion = process.env.NODE_ENV === "production";

export const limiteApi = rateLimit({
  ...base, windowMs: 60 * 1000, max: 300,
  message: { ok: false, error: "Demasiadas solicitudes. Intenta de nuevo en un minuto." }
});

// Solo cuenta intentos FALLIDOS: un login o código MFA correcto no gasta intentos.
export const limiteLogin = rateLimit({
  ...base,
  windowMs: 2 * 60 * 1000,
  max: enProduccion ? 10 : 1000,
  skipSuccessfulRequests: true,
  message: { ok: false, error: "Demasiados intentos de acceso. Intenta en 2 minutos." }
});

export const limiteReset = rateLimit({
  ...base,
  windowMs: 60 * 60 * 1000,
  max: enProduccion ? 5 : 1000,
  message: { ok: false, error: "Has solicitado demasiados correos de recuperación. Intenta en una hora." }
});