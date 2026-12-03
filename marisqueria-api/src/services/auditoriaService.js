import prisma from "../lib/prisma.js";
import { sha256, firmarEd25519 } from "../lib/crypto.js";

// Cadena de hashes SHA-256 + firma Ed25519 por registro.
// El hash del registro anterior entra en el cálculo, pero no es una columna de la tabla.
export async function registrarAuditoria({ req = null, usuarioId = null, accion, entidad, entidadId = null, detalles = null }) {
  const anterior = await prisma.auditoria.findFirst({
    orderBy: { id: "desc" },
    select: { hashCadena: true }
  });

  const registro = {
    usuarioId,
    accion,
    entidad,
    entidadId,
    detalles,
    ip: req?.ip ?? null,
    userAgent: req?.headers?.["user-agent"]?.slice(0, 255) ?? null
  };

  const hashCadena = sha256(JSON.stringify({ ...registro, anterior: anterior?.hashCadena ?? "GENESIS" }));
  const firma = firmarEd25519(hashCadena);

  return prisma.auditoria.create({
    data: {
      ...registro,
      detalles: detalles ?? undefined, // Prisma no acepta null directo en campos Json
      hashCadena,
      firma
    }
  });
}
