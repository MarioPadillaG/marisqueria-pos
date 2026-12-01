import { Router } from "express";
import { z } from "zod";
import { categoriaController } from "../controllers/categoriaController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const crearCategoriaSchema = z.object({
  nombre: z.string().min(2).max(80),
  descripcion: z.string().max(255).optional(),
  activa: z.boolean().optional()
});

const actualizarCategoriaSchema = crearCategoriaSchema.partial();

router.get("/", categoriaController.listar);
router.get("/:id", validateId, categoriaController.obtenerPorId);
router.post("/", requireAuth, requireAdmin, validate(crearCategoriaSchema), categoriaController.crear);
router.put("/:id", requireAuth, requireAdmin, validateId, validate(actualizarCategoriaSchema), categoriaController.actualizar);
router.delete("/:id", requireAuth, requireAdmin, validateId, categoriaController.eliminar);

export default router;