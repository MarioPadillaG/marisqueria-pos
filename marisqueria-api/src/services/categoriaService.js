import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

export const categoriaService = {
  async listar() {
    return prisma.categoria.findMany({
      include: { _count: { select: { platillos: true } } },
      orderBy: { nombre: "asc" }
    });
  },

  async obtenerPorId(id) {
    const categoria = await prisma.categoria.findUnique({
      where: { id },
      include: { platillos: true }
    });
    if (!categoria) throw new AppError("Categoría no encontrada.", 404);
    return categoria;
  },

  async crear(data) {
    return prisma.categoria.create({ data });
  },

  async actualizar(id, data) {
    return prisma.categoria.update({ where: { id }, data });
  },

  async eliminar(id) {
    return prisma.categoria.delete({ where: { id } });
  }
};