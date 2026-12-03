import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";
import { sha256, firmarEd25519 } from "../lib/crypto.js";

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
  return {
    inicio: new Date(`${fechaStr}T00:00:00`),
    fin: new Date(`${fechaStr}T23:59:59.999`)
  };
}

const redondear = (n) => Number(Number(n).toFixed(2));

export const corteService = {
  async resumenPorDia(fechaInput) {
    const fechaDia = fechaInput || fechaLocalHoy();
    const { inicio, fin } = rangoDelDia(fechaDia);

    // Las ventas salen de los pagos aprobados del día (la tabla "pagos")
    const [pagos, cancelados, cortesGuardados] = await Promise.all([
      prisma.pago.findMany({
        where: { estado: "APROBADO", createdAt: { gte: inicio, lte: fin } },
        include: {
          pedido: {
            include: {
              mesa: { select: { id: true, numero: true } },
              mesero: { select: { id: true, nombre: true } }
            }
          }
        },
        orderBy: { createdAt: "desc" }
      }),
      prisma.pedido.count({ where: { estado: "CANCELADO", updatedAt: { gte: inicio, lte: fin } } }),
      prisma.corteCaja.findMany({
        where: { fechaDia },
        include: { usuario: { select: { id: true, nombre: true } } },
        orderBy: { createdAt: "desc" }
      })
    ]);

    let totalVentas = 0, totalPropinas = 0, totalEfectivo = 0, totalTarjeta = 0, totalTransferencia = 0;
    const porMeseroMap = new Map();

    const pedidos = pagos.map((pago) => {
      const p = pago.pedido;
      const consumo = Number(p.total);
      const propina = Number(p.propina || 0);
      const cobrado = Number(pago.monto);

      totalVentas += consumo;
      totalPropinas += propina;
      if (pago.metodo === "EFECTIVO") totalEfectivo += cobrado;
      else if (pago.metodo === "TARJETA") totalTarjeta += cobrado;
      else if (pago.metodo === "TRANSFERENCIA") totalTransferencia += cobrado;

      const meseroNombre = p.mesero?.nombre || "Sin asignar";
      const fila = porMeseroMap.get(meseroNombre) || { mesero: meseroNombre, pedidos: 0, total: 0, propinas: 0 };
      fila.pedidos += 1;
      fila.total += consumo;
      fila.propinas += propina;
      porMeseroMap.set(meseroNombre, fila);

      return {
        id: p.id,
        folio: p.folio,
        mesa: p.mesa?.numero ?? null,
        mesero: meseroNombre,
        total: consumo,
        propina,
        metodoPago: pago.metodo,
        pagadoAt: pago.createdAt
      };
    });

    return {
      fechaDia,
      totalVentas: redondear(totalVentas),
      totalPropinas: redondear(totalPropinas),
      totalCobrado: redondear(totalVentas + totalPropinas),
      totalEfectivo: redondear(totalEfectivo),
      totalTarjeta: redondear(totalTarjeta),
      totalTransferencia: redondear(totalTransferencia),
      totalPedidos: pagos.length,
      totalCancelados: cancelados,
      porMesero: Array.from(porMeseroMap.values()).map((m) => ({
        ...m, total: redondear(m.total), propinas: redondear(m.propinas)
      })),
      pedidos,
      cortesGuardados
    };
  },

  async guardarCorte({ fechaDia, observaciones, efectivoContado, confirmarDuplicado }, usuarioId) {
    const resumen = await this.resumenPorDia(fechaDia);

    if (resumen.cortesGuardados.length > 0 && !confirmarDuplicado) {
      throw new AppError(
        `Ya existe un corte guardado para el día ${resumen.fechaDia}. Confirma si deseas registrar otro.`,
        409
      );
    }

    const contado = efectivoContado !== undefined && efectivoContado !== null ? redondear(efectivoContado) : null;
    const diferencia = contado !== null ? redondear(contado - resumen.totalEfectivo) : null;

    // Integridad (SHA-256) y autenticidad (firma Ed25519) del contenido del corte
    const contenido = {
      fechaDia: resumen.fechaDia,
      totalVentas: resumen.totalVentas,
      totalPropinas: resumen.totalPropinas,
      totalEfectivo: resumen.totalEfectivo,
      totalTarjeta: resumen.totalTarjeta,
      totalTransferencia: resumen.totalTransferencia,
      totalPedidos: resumen.totalPedidos,
      efectivoContado: contado,
      usuarioId
    };
    const hashContenido = sha256(JSON.stringify(contenido));
    const firma = firmarEd25519(hashContenido);

    return prisma.corteCaja.create({
      data: {
        fechaDia: resumen.fechaDia,
        totalVentas: resumen.totalVentas,
        totalPropinas: resumen.totalPropinas,
        totalEfectivo: resumen.totalEfectivo,
        totalTarjeta: resumen.totalTarjeta,
        totalTransferencia: resumen.totalTransferencia,
        efectivoContado: contado,
        diferencia,
        totalPedidos: resumen.totalPedidos,
        observaciones: observaciones || null,
        hashContenido,
        firma,
        usuarioId
      },
      include: { usuario: { select: { id: true, nombre: true } } }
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
