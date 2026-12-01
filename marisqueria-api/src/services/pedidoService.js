import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

const includePedido = {
  mesa: {
    include: {
      mesero: { select: { id: true, nombre: true } }
    }
  },
  mesero: { select: { id: true, nombre: true, username: true } },
  detalles: { include: { platillo: { select: { id: true, nombre: true } } } }
};

export const pedidoService = {
  async listar({ estado, mesaId, meseroId }) {
    const where = {};
    if (estado) where.estado = estado;
    if (mesaId) where.mesaId = Number(mesaId);
    if (meseroId) where.meseroId = Number(meseroId);

    return prisma.pedido.findMany({
      where,
      include: includePedido,
      orderBy: { createdAt: "desc" }
    });
  },

  async obtenerPorId(id) {
    const pedido = await prisma.pedido.findUnique({
      where: { id },
      include: includePedido
    });
    if (!pedido) throw new AppError("Pedido no encontrado.", 404);
    return pedido;
  },

  async crear({ mesaId, clienteNombre, notas, items, meseroId }, usuarioActual) {
    return prisma.$transaction(async (tx) => {
      let mesa = null;
      if (mesaId) {
        mesa = await tx.mesa.findUnique({ where: { id: mesaId } });
        if (!mesa) throw new AppError("La mesa indicada no existe.", 404);
      }

      const platilloIds = items.map((i) => i.platilloId);
      const platillos = await tx.platillo.findMany({
        where: { id: { in: platilloIds } }
      });

      if (platillos.length !== new Set(platilloIds).size) {
        throw new AppError("Uno o más platillos no existen.", 400);
      }

      const platilloMap = Object.fromEntries(platillos.map((p) => [p.id, p]));
      let total = 0;

      const detallesData = items.map((item) => {
        const platillo = platilloMap[item.platilloId];
        if (!platillo.disponible) {
          throw new AppError(`El platillo "${platillo.nombre}" no está disponible.`, 400);
        }

        const precioUnitario = Number(platillo.precio);
        const subtotal = precioUnitario * item.cantidad;
        total += subtotal;

        return {
          platilloId: platillo.id,
          cantidad: item.cantidad,
          precioUnitario,
          subtotal
        };
      });

      // Si es mesero, queda a su nombre; si es admin, toma el mesero asignado a la mesa o el indicado
      const meseroFinalId =
        usuarioActual.rol === "MESERO"
          ? usuarioActual.id
          : (meseroId ?? mesa?.meseroId ?? usuarioActual.id);

      const pedido = await tx.pedido.create({
        data: {
          mesaId: mesaId ?? null,
          meseroId: meseroFinalId,
          clienteNombre,
          notas,
          total,
          detalles: { create: detallesData }
        },
        include: includePedido
      });

      if (mesaId) {
        await tx.mesa.update({
          where: { id: mesaId },
          data: { estado: "OCUPADA" }
        });
      }

      return pedido;
    });
  },

  async actualizarEstado(id, estado, metodoPago) {
    if (estado === "PAGADO" && !metodoPago) {
      throw new AppError("Debes seleccionar una forma de pago para cobrar el pedido.", 400);
    }

    return prisma.$transaction(async (tx) => {
      const data = { estado };
      if (estado === "PAGADO") {
        data.metodoPago = metodoPago;
        data.pagadoAt = new Date();
      }

      const pedido = await tx.pedido.update({
        where: { id },
        data,
        include: includePedido
      });

      if (pedido.mesaId && (estado === "PAGADO" || estado === "CANCELADO")) {
        await tx.mesa.update({
          where: { id: pedido.mesaId },
          data: { estado: estado === "PAGADO" ? "LIMPIEZA" : "DISPONIBLE" }
        });
      }

      return pedido;
    });
  },

  async obtenerTicket(id) {
    const pedido = await this.obtenerPorId(id);
    const fechaBase = pedido.pagadoAt || pedido.createdAt;
    const fechaObj = new Date(fechaBase);

    return {
      folio: `MAR-${String(pedido.id).padStart(5, "0")}`,
      pedidoId: pedido.id,
      fecha: fechaObj.toLocaleDateString("es-MX", { dateStyle: "medium" }),
      hora: fechaObj.toLocaleTimeString("es-MX", { timeStyle: "short" }),
      mesa: pedido.mesa ? `Mesa ${pedido.mesa.numero}` : "Para llevar",
      mesero: pedido.mesero?.nombre || pedido.mesa?.mesero?.nombre || "General",
      cliente: pedido.clienteNombre || "Público general",
      metodoPago: pedido.metodoPago || "PENDIENTE",
      estado: pedido.estado,
      items: pedido.detalles.map((d) => ({
        cantidad: d.cantidad,
        nombre: d.platillo.nombre,
        precioUnitario: Number(d.precioUnitario),
        subtotal: Number(d.subtotal)
      })),
      total: Number(pedido.total)
    };
  },

  async eliminar(id) {
    return prisma.pedido.delete({ where: { id } });
  }
};