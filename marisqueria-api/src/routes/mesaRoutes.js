import { Router } from "express";
import { z } from "zod";
import { mesaController } from "../controllers/mesaController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const crearMesaSchema = z.object({
  numero: z.number().int().positive(),
  capacidad: z.number().int().min(1).max(20),
  meseroId: z.number().int().positive().nullable().optional()
});

const estadoMesaSchema = z.object({
  estado: z.enum(["DISPONIBLE", "OCUPADA", "RESERVADA", "LIMPIEZA"])
});

const asignarMeseroSchema = z.object({
  meseroId: z.number().int().positive().nullable()
});

router.get("/", requireAuth, mesaController.listar);
router.get("/:id", requireAuth, validateId, mesaController.obtenerPorId);
router.post("/", requireAuth, requireAdmin, validate(crearMesaSchema), mesaController.crear);
router.patch("/:id/estado", requireAuth, validateId, validate(estadoMesaSchema), mesaController.actualizarEstado);
router.patch("/:id/mesero", requireAuth, requireAdmin, validateId, validate(asignarMeseroSchema), mesaController.asignarMesero);
router.delete("/:id", requireAuth, requireAdmin, validateId, mesaController.eliminar);

export default router;