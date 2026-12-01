export function validate(schema, source = "body") {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const issues = result.error.issues ?? result.error.errors ?? [];
      return res.status(400).json({
        ok: false,
        error: "Datos de entrada inválidos.",
        detalles: issues.map((e) => ({
          campo: e.path.join("."),
          mensaje: e.message
        }))
      });
    }

    req[source] = result.data;
    next();
  };
}

export function validateId(req, res, next) {
  const id = Number(req.params.id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({
      ok: false,
      error: "El parámetro id debe ser un número entero positivo."
    });
  }

  req.params.id = id;
  next();
}