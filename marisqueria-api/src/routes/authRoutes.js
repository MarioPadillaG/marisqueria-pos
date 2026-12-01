import { Router } from "express";
import { z } from "zod";
import { authController } from "../controllers/authController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const loginSchema = z.object({
  username: z.string().min(2).max(50),
  password: z.string().min(4).max(100)
});

const crearUsuarioSchema = z.object({
  nombre: z.string().min(2).max(100),
  username: z.string().min(3).max(50),
  password: z.string().min(4).max(100),
  rol: z.enum(["ADMIN", "MESERO"]).default("MESERO")
});

router.post("/login", validate(loginSchema), authController.login);
router.get("/me", requireAuth, authController.perfil);
router.get("/meseros", requireAuth, authController.listarMeseros);
router.get("/usuarios", requireAuth, requireAdmin, authController.listarUsuarios);
router.post("/usuarios", requireAuth, requireAdmin, validate(crearUsuarioSchema), authController.crearUsuario);
router.delete("/usuarios/:id", requireAuth, requireAdmin, validateId, authController.eliminarUsuario);

export default router;