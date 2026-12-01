import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";

const JWT_SECRET = process.env.JWT_SECRET || "marisqueria_secreto_super_seguro_2026";

const selectUsuario = {
  id: true,
  nombre: true,
  username: true,
  rol: true,
  activo: true,
  createdAt: true
};

export const authService = {
  async login({ username, password }) {
    const usuario = await prisma.usuario.findUnique({ where: { username } });
    if (!usuario || !usuario.activo) {
      throw new AppError("Usuario o contraseña incorrectos.", 401);
    }

    const valido = await bcrypt.compare(password, usuario.password);
    if (!valido) {
      throw new AppError("Usuario o contraseña incorrectos.", 401);
    }

    const payload = {
      id: usuario.id,
      nombre: usuario.nombre,
      username: usuario.username,
      rol: usuario.rol
    };

    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: "12h" });
    return { token, usuario: payload };
  },

  async perfil(id) {
    const usuario = await prisma.usuario.findUnique({
      where: { id },
      select: selectUsuario
    });
    if (!usuario) throw new AppError("Usuario no encontrado.", 404);
    return usuario;
  },

  async listarUsuarios(rol) {
    const where = {};
    if (rol) where.rol = rol;
    return prisma.usuario.findMany({
      where,
      select: selectUsuario,
      orderBy: { nombre: "asc" }
    });
  },

  async crearUsuario({ nombre, username, password, rol }) {
    const hash = await bcrypt.hash(password, 10);
    return prisma.usuario.create({
      data: { nombre, username, password: hash, rol },
      select: selectUsuario
    });
  },

  async eliminarUsuario(id, requesterId) {
    if (id === requesterId) {
      throw new AppError("No puedes eliminar tu propio usuario activo.", 400);
    }
    return prisma.usuario.delete({ where: { id } });
  }
};