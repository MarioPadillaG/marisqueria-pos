export class AppError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: err.message
    });
  }

  if (err.code === "P2002") {
    return res.status(409).json({
      ok: false,
      error: "Ya existe un registro con ese valor único."
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      ok: false,
      error: "Registro no encontrado."
    });
  }

  if (err.code === "P2003") {
    return res.status(400).json({
      ok: false,
      error: "No se puede completar la operación porque existen registros relacionados."
    });
  }

  console.error(err);
  return res.status(500).json({
    ok: false,
    error: "Error interno del servidor."
  });
}