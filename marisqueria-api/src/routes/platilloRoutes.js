import { Router } from "express";
import { z } from "zod";
import { platilloController } from "../controllers/platilloController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const crearPlatilloSchema = z.object({
  nombre: z.string().min(2).max(120),
  descripcion: z.string().optional(),
  precio: z.number().positive(),
  imagenUrl: z.string().url().optional(),
  disponible: z.boolean().optional(),
  picante: z.boolean().optional(),
  categoriaId: z.number().int().positive()
});

const actualizarPlatilloSchema = crearPlatilloSchema.partial();

router.get("/", platilloController.listar);
router.get("/:id", validateId, platilloController.obtenerPorId);
router.post("/", requireAuth, requireAdmin, validate(crearPlatilloSchema), platilloController.crear);
router.put("/:id", requireAuth, requireAdmin, validateId, validate(actualizarPlatilloSchema), platilloController.actualizar);
router.delete("/:id", requireAuth, requireAdmin, validateId, platilloController.eliminar);

export default router;