import { mesaService } from "../services/mesaService.js";

export const mesaController = {
  async listar(req, res, next) {
    try {
      const data = await mesaService.listar(req.query.estado, req.query.meseroId);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async obtenerPorId(req, res, next) {
    try {
      const data = await mesaService.obtenerPorId(req.params.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async crear(req, res, next) {
    try {
      const data = await mesaService.crear(req.body);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async actualizarEstado(req, res, next) {
    try {
      const data = await mesaService.actualizarEstado(req.params.id, req.body.estado);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async asignarMesero(req, res, next) {
    try {
      const data = await mesaService.asignarMesero(req.params.id, req.body.meseroId);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async eliminar(req, res, next) {
    try {
      await mesaService.eliminar(req.params.id);
      res.json({ ok: true, mensaje: "Mesa eliminada." });
    } catch (error) {
      next(error);
    }
  }
};