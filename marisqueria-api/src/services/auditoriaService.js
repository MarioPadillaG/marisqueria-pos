import prisma from "../lib/prisma.js";
import { sha256, firmarEd25519 } from "../lib/crypto.js";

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
    userAgent: req?.headers?.["user-agent"]?.slice(0, 255) ?? null,
    anterior: anterior?.hashCadena ?? "GENESIS"
  };

  const hashCadena = sha256(JSON.stringify(registro));
  const firma = firmarEd25519(hashCadena);

  return prisma.auditoria.create({
    data: { ...registro, hashCadena, firma }
  });
}