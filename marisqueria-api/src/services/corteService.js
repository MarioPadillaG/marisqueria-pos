import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

function fechaLocalHoy() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function rangoDelDia(fechaStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaStr)) {
    throw new AppError("La fecha debe tener formato YYYY-MM-DD.", 400);
  }
  const inicio = new Date(`${fechaStr}T00:00:00`);
  const fin = new Date(`${fechaStr}T23:59:59.999`);
  return { inicio, fin };
}

export const corteService = {
  async resumenPorDia(fechaInput) {
    const fechaDia = fechaInput || fechaLocalHoy();
    const { inicio, fin } = rangoDelDia(fechaDia);

    const [pedidosPagados, cancelados, cortesGuardados] = await Promise.all([
      prisma.pedido.findMany({
        where: {
          estado: "PAGADO",
          OR: [
            { pagadoAt: { gte: inicio, lte: fin } },
            { pagadoAt: null, updatedAt: { gte: inicio, lte: fin } }
          ]
        },
        include: {
          mesa: { select: { id: true, numero: true } },
          mesero: { select: { id: true, nombre: true } },
          detalles: { include: { platillo: { select: { id: true, nombre: true } } } }
        },
        orderBy: { pagadoAt: "desc" }
      }),
      prisma.pedido.count({
        where: {
          estado: "CANCELADO",
          updatedAt: { gte: inicio, lte: fin }
        }
      }),
      prisma.corteCaja.findMany({
        where: { fechaDia },
        include: { usuario: { select: { id: true, nombre: true } } },
        orderBy: { createdAt: "desc" }
      })
    ]);

    let totalVentas = 0;
    let totalEfectivo = 0;
    let totalTarjeta = 0;
    let totalTransferencia = 0;
    const porMeseroMap = new Map();

    for (const p of pedidosPagados) {
      const monto = Number(p.total);
      totalVentas += monto;

      if (p.metodoPago === "EFECTIVO") totalEfectivo += monto;
      else if (p.metodoPago === "TARJETA") totalTarjeta += monto;
      else if (p.metodoPago === "TRANSFERENCIA") totalTransferencia += monto;

      const meseroNombre = p.mesero?.nombre || "Sin asignar";
      const actual = porMeseroMap.get(meseroNombre) || {
        mesero: meseroNombre,
        pedidos: 0,
        total: 0
      };
      actual.pedidos += 1;
      actual.total += monto;
      porMeseroMap.set(meseroNombre, actual);
    }

    return {
      fechaDia,
      totalVentas,
      totalEfectivo,
      totalTarjeta,
      totalTransferencia,
      totalPedidos: pedidosPagados.length,
      totalCancelados: cancelados,
      porMesero: Array.from(porMeseroMap.values()),
      pedidos: pedidosPagados,
      cortesGuardados
    };
  },

  async guardarCorte({ fechaDia, observaciones }, usuarioId) {
    const resumen = await this.resumenPorDia(fechaDia);

    return prisma.corteCaja.create({
      data: {
        fechaDia: resumen.fechaDia,
        totalVentas: resumen.totalVentas,
        totalEfectivo: resumen.totalEfectivo,
        totalTarjeta: resumen.totalTarjeta,
        totalTransferencia: resumen.totalTransferencia,
        totalPedidos: resumen.totalPedidos,
        observaciones: observaciones || null,
        usuarioId
      },
      include: {
        usuario: { select: { id: true, nombre: true } }
      }
    });
  },

  async historial() {
    return prisma.corteCaja.findMany({
      include: { usuario: { select: { id: true, nombre: true } } },
      orderBy: { createdAt: "desc" },
      take: 30
    });
  }
};