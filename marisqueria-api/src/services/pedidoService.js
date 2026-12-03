import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

const ESTADOS_ACTIVOS = ["PENDIENTE_ACEPTACION", "ACEPTADO", "EN_PREPARACION", "LISTO_RECOGER", "EN_CAMINO"];

const includePedido = {
  mesa: { include: { mesero: { select: { id: true, nombre: true } } } },
  mesero: { select: { id: true, nombre: true, username: true } },
  detalles: { include: { platillo: { select: { id: true, nombre: true } } } },
  pagos: true
};

function folioNuevo() {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `MAR-${t}${r}`; // máx. 15 caracteres (columna de 20)
}

const pagoAprobado = (pedido) => pedido.pagos?.find((p) => p.estado === "APROBADO") ?? null;

// Agrega campos derivados del pago (el pago vive en la tabla "pagos", no en el pedido)
function decorar(pedido) {
  const pago = pagoAprobado(pedido);
  return {
    ...pedido,
    pagado: Boolean(pago),
    metodoPago: pago?.metodo ?? null,
    pagadoAt: pago?.createdAt ?? null
  };
}

async function liberarMesaSiNoHayPedidos(tx, mesaId, pedidoIdExcluido) {
  const abiertos = await tx.pedido.count({
    where: {
      mesaId,
      id: { not: pedidoIdExcluido },
      OR: [
        { estado: { in: ESTADOS_ACTIVOS } },
        { estado: "ENTREGADO", pagos: { none: { estado: "APROBADO" } } }
      ]
    }
  });
  if (abiertos === 0) {
    await tx.mesa.update({ where: { id: mesaId }, data: { estado: "DISPONIBLE" } });
  }
}

export const pedidoService = {
  async listar({ estado, mesaId, meseroId } = {}, usuario) {
    const where = {};
    if (estado) where.estado = estado;
    if (mesaId) where.mesaId = Number(mesaId);
    if (meseroId) where.meseroId = Number(meseroId);
    if (usuario?.rol === "CLIENTE") where.usuarioId = usuario.id; // un cliente solo ve lo suyo

    const pedidos = await prisma.pedido.findMany({
      where,
      include: includePedido,
      orderBy: { createdAt: "desc" },
      take: 200
    });
    return pedidos.map(decorar);
  },

  async obtenerPorId(id, usuario) {
    const pedido = await prisma.pedido.findUnique({ where: { id }, include: includePedido });
    if (!pedido || (usuario?.rol === "CLIENTE" && pedido.usuarioId !== usuario.id)) {
      throw new AppError("Pedido no encontrado.", 404);
    }
    return decorar(pedido);
  },

  async crear({ mesaId, clienteNombre, notas, items, meseroId }, usuarioActual) {
    const esCliente = usuarioActual.rol === "CLIENTE";

    return prisma.$transaction(async (tx) => {
      let mesa = null;
      const mesaIdFinal = esCliente ? null : (mesaId ?? null);
      if (mesaIdFinal) {
        mesa = await tx.mesa.findUnique({ where: { id: mesaIdFinal } });
        if (!mesa) throw new AppError("La mesa indicada no existe.", 404);
      }

      const platilloIds = items.map((i) => i.platilloId);
      const platillos = await tx.platillo.findMany({ where: { id: { in: platilloIds } } });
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
        const subtotal = Number((precioUnitario * item.cantidad).toFixed(2));
        total += subtotal;
        return {
          platilloId: platillo.id,
          cantidad: item.cantidad,
          precioUnitario,
          subtotal,
          nombreSnapshot: platillo.nombre,
          descripcionSnapshot: platillo.descripcion ?? null
        };
      });

      let meseroFinalId = null;
      let usuarioIdPedido = null;
      if (esCliente) {
        usuarioIdPedido = usuarioActual.id;
      } else if (usuarioActual.rol === "MESERO") {
        meseroFinalId = usuarioActual.id;
      } else {
        meseroFinalId = meseroId ?? mesa?.meseroId ?? usuarioActual.id;
      }

      const pedido = await tx.pedido.create({
        data: {
          folio: folioNuevo(),
          mesaId: mesaIdFinal,
          meseroId: meseroFinalId,
          usuarioId: usuarioIdPedido,
          clienteNombre,
          notas,
          modalidad: mesaIdFinal ? "EN_LOCAL" : "RECOGER",
          total: Number(total.toFixed(2)),
          detalles: { create: detallesData },
          historial: { create: [{ estado: "PENDIENTE_ACEPTACION", usuarioId: usuarioActual.id }] }
        },
        include: includePedido
      });

      if (mesaIdFinal) {
        await tx.mesa.update({ where: { id: mesaIdFinal }, data: { estado: "OCUPADA" } });
      }
      return decorar(pedido);
    });
  },

  async actualizarEstado(id, { estado }, usuario) {
    return prisma.$transaction(async (tx) => {
      const actual = await tx.pedido.findUnique({ where: { id }, include: { pagos: true } });
      if (!actual) throw new AppError("Pedido no encontrado.", 404);
      if (actual.estado === "CANCELADO") throw new AppError("El pedido ya está cancelado.", 400);
      if (estado === "CANCELADO" && pagoAprobado(actual)) {
        throw new AppError("Un pedido ya cobrado no se puede cancelar.", 400);
      }

      const pedido = await tx.pedido.update({
        where: { id },
        data: { estado, historial: { create: [{ estado, usuarioId: usuario?.id ?? null }] } },
        include: includePedido
      });

      if (estado === "CANCELADO" && pedido.mesaId) {
        await liberarMesaSiNoHayPedidos(tx, pedido.mesaId, id);
      }
      return decorar(pedido);
    });
  },

  async cobrar(id, { metodoPago, propina = 0, montoRecibido }, usuario) {
    return prisma.$transaction(async (tx) => {
      const actual = await tx.pedido.findUnique({ where: { id }, include: { pagos: true } });
      if (!actual) throw new AppError("Pedido no encontrado.", 404);
      if (actual.estado === "CANCELADO") throw new AppError("No se puede cobrar un pedido cancelado.", 400);
      if (pagoAprobado(actual)) throw new AppError("Este pedido ya fue cobrado.", 400);
      if (actual.estado !== "ENTREGADO") {
        throw new AppError("Solo se puede cobrar un pedido que ya fue entregado.", 400);
      }

      const propinaNum = Math.max(0, Number(Number(propina || 0).toFixed(2)));
      const totalConPropina = Number((Number(actual.total) + propinaNum).toFixed(2));

      let recibido = null;
      let cambio = null;
      if (metodoPago === "EFECTIVO") {
        recibido = montoRecibido !== undefined && montoRecibido !== null
          ? Number(Number(montoRecibido).toFixed(2))
          : totalConPropina;
        if (recibido + 0.005 < totalConPropina) {
          throw new AppError("El monto recibido en efectivo no puede ser menor al total a cobrar.", 400);
        }
        cambio = Math.max(0, Number((recibido - totalConPropina).toFixed(2)));
      }

      await tx.pago.create({
        data: {
          pedidoId: id,
          metodo: metodoPago,
          monto: totalConPropina,
          estado: "APROBADO",
          proveedor: "manual",
          creadoPorId: usuario?.id ?? null
        }
      });

      const pedido = await tx.pedido.update({
        where: { id },
        data: { propina: propinaNum, montoRecibido: recibido, cambio },
        include: includePedido
      });

      if (pedido.mesaId) {
        await tx.mesa.update({ where: { id: pedido.mesaId }, data: { estado: "LIMPIEZA" } });
      }
      return decorar(pedido);
    });
  },

  async obtenerTicket(id, usuario) {
    const pedido = await pedidoService.obtenerPorId(id, usuario);
    const fechaObj = new Date(pedido.pagadoAt || pedido.createdAt);
    const subtotal = Number(pedido.total);
    const propina = Number(pedido.propina || 0);

    return {
      folio: pedido.folio,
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
        nombre: d.nombreSnapshot || d.platillo?.nombre,
        precioUnitario: Number(d.precioUnitario),
        subtotal: Number(d.subtotal)
      })),
      subtotal,
      propina,
      total: Number((subtotal + propina).toFixed(2)),
      montoRecibido: pedido.montoRecibido !== null && pedido.montoRecibido !== undefined ? Number(pedido.montoRecibido) : null,
      cambio: pedido.cambio !== null && pedido.cambio !== undefined ? Number(pedido.cambio) : null
    };
  },

  async eliminar(id) {
    return prisma.pedido.delete({ where: { id } });
  }
};
