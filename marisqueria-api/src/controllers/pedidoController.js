import { pedidoService } from "../services/pedidoService.js";

const manejar = (fn, status = 200) => async (req, res, next) => {
  try {
    const data = await fn(req);
    res.status(status).json({ ok: true, ...(data === undefined ? {} : { data }) });
  } catch (error) {
    next(error);
  }
};

export const pedidoController = {
  listar: manejar((req) => pedidoService.listar(req.query, req.user)),
  obtenerPorId: manejar((req) => pedidoService.obtenerPorId(req.params.id, req.user)),
  crear: manejar((req) => pedidoService.crear(req.body, req.user), 201),
  actualizarEstado: manejar((req) => pedidoService.actualizarEstado(req.params.id, req.body, req.user)),
  cobrar: manejar((req) => pedidoService.cobrar(req.params.id, req.body, req.user)),
  ticket: manejar((req) => pedidoService.obtenerTicket(req.params.id, req.user)),

  async eliminar(req, res, next) {
    try {
      await pedidoService.eliminar(req.params.id);
      res.json({ ok: true, mensaje: "Pedido eliminado." });
    } catch (error) {
      next(error);
    }
  }
};
