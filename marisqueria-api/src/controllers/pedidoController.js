import { pedidoService } from "../services/pedidoService.js";

export const pedidoController = {
  async listar(req, res, next) {
    try {
      const data = await pedidoService.listar(req.query);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async obtenerPorId(req, res, next) {
    try {
      const data = await pedidoService.obtenerPorId(req.params.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async crear(req, res, next) {
    try {
      const data = await pedidoService.crear(req.body, req.user);
      res.status(201).json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async actualizarEstado(req, res, next) {
    try {
      const data = await pedidoService.actualizarEstado(
        req.params.id,
        req.body.estado,
        req.body.metodoPago
      );
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async ticket(req, res, next) {
    try {
      const data = await pedidoService.obtenerTicket(req.params.id);
      res.json({ ok: true, data });
    } catch (error) {
      next(error);
    }
  },

  async eliminar(req, res, next) {
    try {
      await pedidoService.eliminar(req.params.id);
      res.json({ ok: true, mensaje: "Pedido eliminado." });
    } catch (error) {
      next(error);
    }
  }
};