import { Router } from "express";
import { authController } from "../controllers/authController.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";
import { limiteLogin, limiteReset } from "../middlewares/rateLimit.js";

const router = Router();

router.post("/registro", authController.registro);
router.post("/login", limiteLogin, authController.login);
router.post("/google", limiteLogin, authController.google);
router.post("/mfa/verificar", limiteLogin, authController.verificarMfa);
router.post("/totp/configurar", authController.configurarTotp);
router.post("/totp/activar", authController.activarTotp);
router.post("/refresh", authController.refrescar);
router.post("/logout", authController.logout);
router.get("/me", requireAuth, authController.me);
router.post("/password/reset-request", limiteReset, authController.solicitarReset);
router.post("/password/reset-confirm", limiteReset, authController.restablecerPassword);
router.get("/google/client-id", (req, res) =>
  res.json({ ok: true, clientId: process.env.GOOGLE_CLIENT_ID || "" }));

// Gestión de usuarios (solo ADMIN)
router.get("/usuarios", requireAuth, requireAdmin, authController.listarUsuarios);
router.post("/usuarios", requireAuth, requireAdmin, authController.crearUsuario);

export default router;