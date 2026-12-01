import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

const includeMesero = {
  mesero: { select: { id: true, nombre: true, username: true } }
};

export const mesaService = {
  async listar(estado, meseroId) {
    const where = {};
    if (estado) where.estado = estado;
    if (meseroId) where.meseroId = Number(meseroId);

    return prisma.mesa.findMany({
      where,
      include: includeMesero,
      orderBy: { numero: "asc" }
    });
  },

  async obtenerPorId(id) {
    const mesa = await prisma.mesa.findUnique({
      where: { id },
      include: {
        ...includeMesero,
        pedidos: {
          where: { estado: { in: ["PENDIENTE", "EN_PREPARACION", "SERVIDO"] } },
          include: { detalles: { include: { platillo: true } } }
        }
      }
    });
    if (!mesa) throw new AppError("Mesa no encontrada.", 404);
    return mesa;
  },

  async crear(data) {
    if (data.meseroId) {
      const mesero = await prisma.usuario.findUnique({ where: { id: data.meseroId } });
      if (!mesero) throw new AppError("El mesero indicado no existe.", 400);
    }
    return prisma.mesa.create({
      data,
      include: includeMesero
    });
  },

  async actualizarEstado(id, estado) {
    return prisma.mesa.update({
      where: { id },
      data: { estado },
      include: includeMesero
    });
  },

  async asignarMesero(id, meseroId) {
    if (meseroId !== null) {
      const mesero = await prisma.usuario.findUnique({ where: { id: meseroId } });
      if (!mesero) throw new AppError("El mesero indicado no existe.", 400);
    }
    return prisma.mesa.update({
      where: { id },
      data: { meseroId },
      include: includeMesero
    });
  },

  async eliminar(id) {
    return prisma.mesa.delete({ where: { id } });
  }
};