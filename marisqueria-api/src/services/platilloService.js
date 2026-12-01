import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

export const platilloService = {
  async listar({ categoriaId, disponible, picante, search, page = 1, limit = 10 }) {
    const where = {};

    if (categoriaId) where.categoriaId = Number(categoriaId);
    if (disponible !== undefined) where.disponible = disponible === "true";
    if (picante !== undefined) where.picante = picante === "true";
    if (search) {
      where.OR = [
        { nombre: { contains: search } },
        { descripcion: { contains: search } }
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const take = Number(limit);

    const [items, total] = await Promise.all([
      prisma.platillo.findMany({
        where,
        include: { categoria: { select: { id: true, nombre: true } } },
        orderBy: { id: "asc" },
        skip,
        take
      }),
      prisma.platillo.count({ where })
    ]);

    return {
      items,
      paginacion: {
        total,
        pagina: Number(page),
        limite: take,
        totalPaginas: Math.ceil(total / take)
      }
    };
  },

  async obtenerPorId(id) {
    const platillo = await prisma.platillo.findUnique({
      where: { id },
      include: { categoria: true }
    });
    if (!platillo) throw new AppError("Platillo no encontrado.", 404);
    return platillo;
  },

  async crear(data) {
    const categoria = await prisma.categoria.findUnique({
      where: { id: data.categoriaId }
    });
    if (!categoria) throw new AppError("La categoría indicada no existe.", 400);

    return prisma.platillo.create({
      data,
      include: { categoria: true }
    });
  },

  async actualizar(id, data) {
    if (data.categoriaId) {
      const categoria = await prisma.categoria.findUnique({
        where: { id: data.categoriaId }
      });
      if (!categoria) throw new AppError("La categoría indicada no existe.", 400);
    }

    return prisma.platillo.update({
      where: { id },
      data,
      include: { categoria: true }
    });
  },

  async eliminar(id) {
    return prisma.platillo.delete({ where: { id } });
  }
};