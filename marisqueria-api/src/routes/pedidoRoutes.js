import { Router } from "express";
import { z } from "zod";
import { pedidoController } from "../controllers/pedidoController.js";
import { validate, validateId } from "../middlewares/validate.js";
import { requireAuth, requireAdmin, requireRol } from "../middlewares/auth.js";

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
  estado: z.enum([
    "PENDIENTE_ACEPTACION", "ACEPTADO", "EN_PREPARACION",
    "LISTO_RECOGER", "EN_CAMINO", "ENTREGADO", "CANCELADO"
  ])
});

const cobrarSchema = z.object({
  metodoPago: z.enum(["EFECTIVO", "TARJETA", "TRANSFERENCIA"]),
  propina: z.number().min(0).optional(),
  montoRecibido: z.number().min(0).optional()
});

const soloPersonal = requireRol("ADMIN", "MESERO", "COCINA");
const soloCaja = requireRol("ADMIN", "MESERO");

router.use(requireAuth);
// Los clientes solo ven sus propios pedidos (el servicio filtra por usuario)
router.get("/", pedidoController.listar);
router.get("/:id", validateId, pedidoController.obtenerPorId);
router.get("/:id/ticket", validateId, pedidoController.ticket);
router.post("/", validate(crearPedidoSchema), pedidoController.crear);
router.patch("/:id/estado", soloPersonal, validateId, validate(estadoPedidoSchema), pedidoController.actualizarEstado);
router.post("/:id/cobrar", soloCaja, validateId, validate(cobrarSchema), pedidoController.cobrar);
router.delete("/:id", requireAdmin, validateId, pedidoController.eliminar);

export default router;
