import { Router } from "express";
import { z } from "zod";
import { pedidoController } from "../controllers/pedidoController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin } from "../middlewares/auth.js";

const router = Router();

const crearPedidoSchema = z.object({
  mesaId: z.number().int().positive().optional(),
  meseroId: z.number().int().positive().optional(),
  clienteNombre: z.string().max(100).optional(),
  notas: z.string().max(255).optional(),
  items: z
    .array(
      z.object({
        platilloId: z.number().int().positive(),
        cantidad: z.number().int().min(1)
      })
    )
    .min(1, "El pedido debe incluir al menos un platillo.")
});

const estadoPedidoSchema = z.object({
  estado: z.enum(["PENDIENTE", "EN_PREPARACION", "SERVIDO", "PAGADO", "CANCELADO"]),
  metodoPago: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]).optional(),
  propina: z.number().min(0).optional(),
  montoRecibido: z.number().min(0).optional()
});

router.use(requireAuth);
router.get("/", pedidoController.listar);
router.get("/:id", validateId, pedidoController.obtenerPorId);
router.get("/:id/ticket", validateId, pedidoController.ticket);
router.post("/", validate(crearPedidoSchema), pedidoController.crear);
router.patch("/:id/estado", validateId, validate(estadoPedidoSchema), pedidoController.actualizarEstado);
router.delete("/:id", requireAdmin, validateId, pedidoController.eliminar);

export default router;