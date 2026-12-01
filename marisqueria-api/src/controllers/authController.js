import { authService } from "../services/authService.js";

export const authController = {
  async login(req, res, next) {
    try {
      const data = await authService.login(req.body);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async perfil(req, res, next) {
    try {
      const data = await authService.perfil(req.user.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async listarMeseros(req, res, next) {
    try {
      const data = await authService.listarUsuarios("MESERO");
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async listarUsuarios(req, res, next) {
    try {
      const data = await authService.listarUsuarios(req.query.rol);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async crearUsuario(req, res, next) {
    try {
      const data = await authService.crearUsuario(req.body);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async eliminarUsuario(req, res, next) {
    try {
      await authService.eliminarUsuario(req.params.id, req.user.id);
      res.json({ ok: true, mensaje: "Usuario eliminado." });
    } catch (error) {
      next(error);
    }
  }
};