import { Router } from "express";
import { z } from "zod";
import { corteController } from "../controllers/corteController.js";
import { validate } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const guardarCorteSchema = z.object({
  fechaDia: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  observaciones: z.string().max(255).optional(),
  efectivoContado: z.number().min(0).nullable().optional(),
  confirmarDuplicado: z.boolean().optional()
});

router.use(requireAuth, requireAdmin);
router.get("/resumen", corteController.resumen);
router.get("/", corteController.historial);
router.post("/", validate(guardarCorteSchema), corteController.guardar);

export default router;