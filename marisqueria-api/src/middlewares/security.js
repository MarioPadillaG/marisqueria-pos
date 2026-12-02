import crypto from "crypto";
import helmet from "helmet";
import { AppError } from "./errorHandler.js";

export const CSRF_COOKIE_NAME = "marisqueria_csrf";

const METODOS_SEGUROS = new Set(["GET", "HEAD", "OPTIONS"]);
const CAMPOS_SIN_SANITIZAR = new Set(["password", "imagenUrl"]);

export function esPeticionHttps(req) {
  return Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
}

// 1. Encabezados de seguridad (CSP, X-Frame-Options, HSTS, Referrer, Permissions, X-XSS-Protection)
const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://accounts.google.com"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "https:", "data:", "https://*.googleusercontent.com"],
      connectSrc: [
        "'self'",
        "https://accounts.google.com",
        "https://localhost:3000",
        "https://localhost:5173",
        "http://localhost:3000",
        "http://localhost:5173"
      ],
      fontSrc: ["'self'", "data:"],
      frameSrc: ["'self'", "https://accounts.google.com"],
      frameAncestors: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"]
    }
  },
  frameguard: { action: "deny" },
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true
  },
  crossOriginResourcePolicy: { policy: "same-site" }
});

export function securityHeaders(req, res, next) {
  helmetMiddleware(req, res, (err) => {
    if (err) return next(err);
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader(
      "Permissions-Policy",
      "geolocation=(), microphone=(), camera=(), payment=(), usb=()"
    );
    next();
  });
}

// 2. Sanitización anti-XSS / inyección de código en entradas
function limpiarTexto(valor) {
  return valor
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<\/?[^>]+(>|$)/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+\s*=/gi, "")
    .trim();
}

function sanitizarEnSitio(obj) {
  if (!obj || typeof obj !== "object") return;

  for (const key of Object.keys(obj)) {
    if (CAMPOS_SIN_SANITIZAR.has(key)) continue;

    const valor = obj[key];
    if (typeof valor === "string") {
      obj[key] = limpiarTexto(valor);
    } else if (Array.isArray(valor)) {
      for (let i = 0; i < valor.length; i++) {
        if (typeof valor[i] === "string") {
          valor[i] = limpiarTexto(valor[i]);
        } else if (valor[i] && typeof valor[i] === "object") {
          sanitizarEnSitio(valor[i]);
        }
      }
    } else if (valor && typeof valor === "object") {
      sanitizarEnSitio(valor);
    }
  }
}

export function sanitizeInputs(req, res, next) {
  sanitizarEnSitio(req.body);
  sanitizarEnSitio(req.query);
  sanitizarEnSitio(req.params);
  next();
}

// 3. Protección CSRF (Double Submit Cookie con comparación en tiempo constante)
export function emitirCsrfCookie(req, res, forzarNuevo = false) {
  const existente = req.cookies?.[CSRF_COOKIE_NAME];
  const token =
    !forzarNuevo && existente && /^[a-f0-9]{64}$/i.test(existente)
      ? existente
      : crypto.randomBytes(32).toString("hex");

  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false, // El frontend debe poder leerla para enviarla en X-CSRF-Token
    secure: esPeticionHttps(req),
    sameSite: "strict",
    path: "/",
    maxAge: 12 * 60 * 60 * 1000
  });

  return token;
}

export function csrfProtection(req, res, next) {
  if (METODOS_SEGUROS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.get("X-CSRF-Token");

  if (!cookieToken || !headerToken) {
    return next(
      new AppError("Solicitud bloqueada: falta token de seguridad CSRF.", 403)
    );
  }

  const bufCookie = Buffer.from(String(cookieToken));
  const bufHeader = Buffer.from(String(headerToken));

  if (
    bufCookie.length !== bufHeader.length ||
    !crypto.timingSafeEqual(bufCookie, bufHeader)
  ) {
    return next(
      new AppError("Solicitud bloqueada: token CSRF inválido.", 403)
    );
  }

  next();
}