import { corteService } from "../services/corteService.js";

export const corteController = {
  async resumen(req, res, next) {
    try {
      const data = await corteService.resumenPorDia(req.query.fecha);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async guardar(req, res, next) {
    try {
      const data = await corteService.guardarCorte(req.body, req.user.id);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async historial(req, res, next) {
    try {
      const data = await corteService.historial();
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  }
};