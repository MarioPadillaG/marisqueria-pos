import { platilloService } from "../services/platilloService.js";

export const platilloController = {
  async listar(req, res, next) {
    try {
      const data = await platilloService.listar(req.query);
      res.json({ ok: true, ...data });
    } catch (error) {
      next(error);
    }
  },

  async obtenerPorId(req, res, next) {
    try {
      const data = await platilloService.obtenerPorId(req.params.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async crear(req, res, next) {
    try {
      const data = await platilloService.crear(req.body);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async actualizar(req, res, next) {
    try {
      const data = await platilloService.actualizar(req.params.id, req.body);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async eliminar(req, res, next) {
    try {
      await platilloService.eliminar(req.params.id);
      res.json({ ok: true, mensaje: "Platillo eliminado." });
    } catch (error) {
      next(error);
    }
  }
};