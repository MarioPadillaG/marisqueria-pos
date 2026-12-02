import "dotenv/config";
import express from "express";
import cors from "cors";
import https from "node:https";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import categoriaRoutes from "./routes/categoriaRoutes.js";
import platilloRoutes from "./routes/platilloRoutes.js";
import mesaRoutes from "./routes/mesaRoutes.js";
import pedidoRoutes from "./routes/pedidoRoutes.js";
import corteRoutes from "./routes/corteRoutes.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { securityHeaders, sanitizeInputs, csrfProtection, emitirCsrfCookie } from "./middlewares/security.js";
import { limiteApi } from "./middlewares/rateLimit.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Falla rápido si falta configuración crítica
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("FATAL: JWT_SECRET debe definirse en .env con mínimo 32 caracteres.");
  process.exit(1);
}

const frontPath = process.env.FRONT_PATH
  ? path.resolve(process.env.FRONT_PATH)
  : path.resolve(__dirname, "..", "..", "marisqueria-react", "dist");

const app = express();
const PORT = Number(process.env.PORT || 3000);
app.set("trust proxy", 1);

// CORS: solo orígenes autorizados, con credenciales (cookies)
const origenesPermitidos = new Set(
  (process.env.CORS_ORIGINS || "https://localhost:5173").split(",").map((o) => o.trim())
);
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || origenesPermitidos.has(origin)) return callback(null, true);
    callback(new Error("Origen no autorizado por CORS."));
  },
  credentials: true
}));

app.use(securityHeaders);          // CSP, X-Frame-Options, HSTS, Referrer-Policy, Permissions-Policy...
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(sanitizeInputs);           // anti-XSS en body/query/params
app.use("/api", limiteApi);

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mensaje: "API de PezGallo operando correctamente" });
});

// Endpoint público: el frontend obtiene su token CSRF (cookie SameSite=Strict + header X-CSRF-Token)
app.get("/api/csrf-token", (req, res) => {
  res.json({ csrfToken: emitirCsrfCookie(req, res) });
});

app.use("/api", csrfProtection);   // protege TODAS las rutas que modifican datos

app.use("/api/auth", authRoutes);
app.use("/api/categorias", categoriaRoutes);
app.use("/api/platillos", platilloRoutes);
app.use("/api/mesas", mesaRoutes);
app.use("/api/pedidos", pedidoRoutes);
app.use("/api/cortes", corteRoutes);

app.use("/api", (req, res) => res.status(404).json({ ok: false, error: "Ruta de API no encontrada." }));
app.use(express.static(frontPath));
app.use((req, res) => {
  const indexFile = path.join(frontPath, "index.html");
  if (!fs.existsSync(indexFile)) return res.status(404).json({ ok: false, error: "Frontend no encontrado." });
  res.sendFile(indexFile);
});
app.use(errorHandler);

const rutaKey = path.join(__dirname, "..", "certs", "key.pem");
const rutaCert = path.join(__dirname, "..", "certs", "cert.pem");

if (fs.existsSync(rutaKey) && fs.existsSync(rutaCert)) {
  https.createServer({ key: fs.readFileSync(rutaKey), cert: fs.readFileSync(rutaCert) }, app)
    .listen(PORT, () => console.log(`API HTTPS corriendo en https://localhost:${PORT}`));
} else {
  console.warn("ADVERTENCIA: no se encontraron certs/ (key.pem, cert.pem). Levantando HTTP — SOLO desarrollo local.");
  http.createServer(app).listen(PORT, () => console.log(`API HTTP (dev) corriendo en http://localhost:${PORT}`));
}