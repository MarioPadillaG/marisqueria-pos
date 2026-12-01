import { categoriaService } from "../services/categoriaService.js";

export const categoriaController = {
  async listar(req, res, next) {
    try {
      const data = await categoriaService.listar();
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async obtenerPorId(req, res, next) {
    try {
      const data = await categoriaService.obtenerPorId(req.params.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async crear(req, res, next) {
    try {
      const data = await categoriaService.crear(req.body);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async actualizar(req, res, next) {
    try {
      const data = await categoriaService.actualizar(req.params.id, req.body);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async eliminar(req, res, next) {
    try {
      await categoriaService.eliminar(req.params.id);
      res.json({ ok: true, mensaje: "Categoría eliminada." });
    } catch (error) {
      next(error);
    }
  }
};