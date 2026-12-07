import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { authenticator } from "otplib";
import qrcode from "qrcode";
import { OAuth2Client } from "google-auth-library";
import prisma from "../lib/prisma.js";
import { AppError } from "../middlewares/errorHandler.js";
import { sha256, tokensIguales, aleatorioBase64url, cifrarAesGcm, descifrarAesGcm } from "../lib/crypto.js";
import { enviarCorreo } from "../lib/mailer.js";
import { registrarAuditoria } from "./auditoriaService.js";

authenticator.options = { window: 1 };

const ACCESS_TTL_SEG = 15 * 60;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 15 * 60 * 1000;

function jwtSecret() {
  const secreto = process.env.JWT_SECRET;
  if (!secreto || secreto.length < 32) throw new Error("JWT_SECRET debe tener mínimo 32 caracteres.");
  return secreto;
}

function firmarAccessToken(usuario) {
  return jwt.sign(
    { sub: usuario.id, nombre: usuario.nombre, username: usuario.username, email: usuario.email, rol: usuario.rol, typ: "access" },
    jwtSecret(),
    { expiresIn: ACCESS_TTL_SEG }
  );
}

function firmarTokenMfa(usuario, tipo) {
  return jwt.sign({ sub: usuario.id, typ: tipo }, jwtSecret(), { expiresIn: tipo === "mfa_setup" ? "10m" : "5m" });
}

function verificarTokenMfa(token, tipoEsperado) {
  try {
    const payload = jwt.verify(token, jwtSecret());
    if (payload.typ !== tipoEsperado) throw new Error();
    return payload.sub;
  } catch {
    throw new AppError("Token de verificación inválido o expirado. Inicia sesión de nuevo.", 401);
  }
}

function usuarioPublico(usuario) {
  return {
    id: usuario.id, nombre: usuario.nombre, username: usuario.username,
    email: usuario.email, rol: usuario.rol, totpEnabled: usuario.totpEnabled,
    emailVerificado: usuario.emailVerificado
  };
}

async function crearSesion(usuario, req) {
  const accessToken = firmarAccessToken(usuario);
  const refreshRaw = aleatorioBase64url(48);
  await prisma.refreshToken.create({
    data: {
      usuarioId: usuario.id,
      tokenHash: sha256(refreshRaw),
      expiraEn: new Date(Date.now() + REFRESH_TTL_MS),
      ip: req.ip ?? null,
      userAgent: (req.headers["user-agent"] || "").slice(0, 255)
    }
  });
  return { accessToken, refreshRaw, usuario: usuarioPublico(usuario) };
}

async function revocarSesiones(usuarioId) {
  await prisma.refreshToken.updateMany({
    where: { usuarioId, revocadoEn: null },
    data: { revocadoEn: new Date() }
  });
}

function verificarCodigoTotp(usuario, codigo) {
  // 1) Código TOTP normal
  try {
    if (usuario.totpSecret && authenticator.check(codigo, descifrarAesGcm(usuario.totpSecret))) {
      return { ok: true, esRespaldo: false };
    }
  } catch { /* seguir con códigos de respaldo */ }

  // 2) Códigos de respaldo (hash único, de un solo uso)
  const respaldos = JSON.parse(usuario.totpBackupCodes || "[]");
  const hashIngresado = sha256(codigo.toUpperCase());
  const indice = respaldos.findIndex((h) => tokensIguales(h, hashIngresado));
  if (indice === -1) return { ok: false };
  respaldos.splice(indice, 1);
  return { ok: true, esRespaldo: true, respaldosRestantes: respaldos };
}

export const authService = {
  async registro({ nombre, username, email, password }, req) {
    const existe = await prisma.usuario.findFirst({ where: { OR: [{ username }, { email }] } });
    if (existe) throw new AppError("El nombre de usuario o correo ya están registrados.", 409);

    const hash = await bcrypt.hash(password, 10);
    const usuario = await prisma.usuario.create({
      data: { nombre, username, email, password: hash, rol: "CLIENTE", emailVerificado: false }
    });
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "USUARIO_REGISTRO", entidad: "Usuario", entidadId: usuario.id });
    return crearSesion(usuario, req);
  },

  async login({ username, password }, req) {
    const usuario = await prisma.usuario.findUnique({ where: { username } });
    if (!usuario || !usuario.activo || !(await bcrypt.compare(password, usuario.password))) {
      throw new AppError("Usuario o contraseña incorrectos.", 401);
    }

    const esEmpleado = usuario.rol !== "CLIENTE";
    if (esEmpleado && !usuario.totpEnabled) {
      // Obligamos a los empleados a activar MFA en su primer acceso
      return { estado: "MFA_SETUP", setupToken: firmarTokenMfa(usuario, "mfa_setup") };
    }
    if (usuario.totpEnabled) {
      return { estado: "MFA", mfaToken: firmarTokenMfa(usuario, "mfa_pending") };
    }
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "USUARIO_LOGIN", entidad: "Usuario", entidadId: usuario.id });
    return { estado: "OK", ...(await crearSesion(usuario, req)) };
  },

  async verificarMfa({ mfaToken, codigo }, req) {
    const usuarioId = verificarTokenMfa(mfaToken, "mfa_pending");
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario || !usuario.activo) throw new AppError("Cuenta no disponible.", 403);

    const verificacion = verificarCodigoTotp(usuario, String(codigo).trim());
    if (!verificacion.ok) throw new AppError("Código de verificación incorrecto.", 401);

    if (verificacion.esRespaldo) {
      await prisma.usuario.update({
        where: { id: usuario.id },
        data: { totpBackupCodes: JSON.stringify(verificacion.respaldosRestantes) }
      });
    }
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "USUARIO_LOGIN_MFA", entidad: "Usuario", entidadId: usuario.id });
    return { estado: "OK", ...(await crearSesion(usuario, req)) };
  },

  async loginGoogle({ credential }, req) {
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new AppError("Inicio de sesión con Google no configurado.", 503);
    }
    let payload;
    try {
      const cliente = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
      const ticket = await cliente.verifyIdToken({ idToken: credential, audience: process.env.GOOGLE_CLIENT_ID });
      payload = ticket.getPayload();
    } catch {
      throw new AppError("No pudimos verificar tu identidad con Google.", 401);
    }
    if (!payload?.email) throw new AppError("Google no proporcionó un correo válido.", 401);

    let usuario = await prisma.usuario.findUnique({ where: { email: payload.email } });

    if (!usuario) {
      // Alta automática con cuenta común de Google
      const base = payload.email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 40) || "usuario";
      let username = base;
      let i = 1;
      while (await prisma.usuario.findUnique({ where: { username } })) {
        username = `${base}${++i}`;
      }
      usuario = await prisma.usuario.create({
        data: {
          nombre: (payload.name || payload.email).slice(0, 100),
          username,
          email: payload.email,
          password: await bcrypt.hash(aleatorioBase64url(48), 10), // aleatoria: no usable para login por password
          rol: "CLIENTE",
          emailVerificado: Boolean(payload.email_verified)
        }
      });
      await registrarAuditoria({ req, usuarioId: usuario.id, accion: "USUARIO_REGISTRO_GOOGLE", entidad: "Usuario", entidadId: usuario.id });
    }

    if (!usuario.activo) throw new AppError("Esta cuenta está desactivada.", 403);
    if (usuario.totpEnabled) {
      return { estado: "MFA", mfaToken: firmarTokenMfa(usuario, "mfa_pending") };
    }
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "USUARIO_LOGIN_GOOGLE", entidad: "Usuario", entidadId: usuario.id });
    return { estado: "OK", ...(await crearSesion(usuario, req)) };
  },

  async refrescar(req) {
    const raw = req.cookies?.pg_refresh;
    if (!raw) throw new AppError("Sesión expirada. Inicia sesión nuevamente.", 401);

    const token = await prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(raw) },
      include: { usuario: true }
    });
    if (!token) throw new AppError("Sesión inválida.", 401);

    if (token.revocadoEn) {
      // Posible robo de token: revocamos todas las sesiones del usuario
      await revocarSesiones(token.usuarioId);
      throw new AppError("Sesión comprometida. Inicia sesión nuevamente.", 401);
    }
    if (token.expiraEn < new Date()) throw new AppError("Sesión expirada. Inicia sesión nuevamente.", 401);
    if (!token.usuario.activo) throw new AppError("Cuenta desactivada.", 403);

    // Rotación: el refresh token anterior queda revocado y se emite uno nuevo
    await prisma.refreshToken.update({ where: { id: token.id }, data: { revocadoEn: new Date() } });
    return crearSesion(token.usuario, req);
  },

  async cerrarSesion(req) {
    const raw = req.cookies?.pg_refresh;
    if (raw) {
      await prisma.refreshToken.updateMany({
        where: { tokenHash: sha256(raw), revocadoEn: null },
        data: { revocadoEn: new Date() }
      });
    }
    return { mensaje: "Sesión cerrada correctamente." };
  },

  async solicitarReset({ email }, req) {
    const respuesta = { mensaje: "Si el correo está registrado, enviaremos las instrucciones en unos minutos." };
    const usuario = await prisma.usuario.findUnique({ where: { email } });
    if (!usuario || !usuario.activo) return respuesta; // no revelar existencia

    const raw = aleatorioBase64url(32);
    await prisma.passwordResetToken.create({
      data: { usuarioId: usuario.id, tokenHash: sha256(raw), expiraEn: new Date(Date.now() + RESET_TTL_MS) }
    });
    const enlace = `${process.env.FRONT_URL}/restablecer?token=${raw}`;
    await enviarCorreo({
      para: email,
      asunto: "Restablece tu contraseña — PezGallo",
      html: `<p>Hola ${usuario.nombre},</p><p>Recibimos una solicitud para restablecer tu contraseña. Si fuiste tú, usa este enlace (válido 15 minutos):</p><p><a href="${enlace}">${enlace}</a></p><p>Si no fuiste tú, ignora este correo. Tu contraseña no cambiará.</p>`
    });
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "PASSWORD_RESET_SOLICITADO", entidad: "Usuario", entidadId: usuario.id });
    return respuesta;
  },

  async restablecerPassword({ token, password }, req) {
    const registro = await prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256(token) },
      include: { usuario: true }
    });
    if (!registro || registro.usadoEn || registro.expiraEn < new Date()) {
      throw new AppError("El enlace es inválido o ya expiró.", 400);
    }
    const hash = await bcrypt.hash(password, 10);
    await prisma.$transaction([
      prisma.passwordResetToken.update({ where: { id: registro.id }, data: { usadoEn: new Date() } }),
      prisma.usuario.update({ where: { id: registro.usuarioId }, data: { password: hash } })
    ]);
    await revocarSesiones(registro.usuarioId);
    await registrarAuditoria({ req, usuarioId: registro.usuarioId, accion: "PASSWORD_RESET_COMPLETADO", entidad: "Usuario", entidadId: registro.usuarioId });
    return { mensaje: "Tu contraseña fue actualizada. Inicia sesión con tus nuevas credenciales." };
  },

  async configurarTotp({ setupToken }, req) {
    const usuarioId = verificarTokenMfa(setupToken, "mfa_setup");
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario || usuario.totpEnabled) throw new AppError("No se puede configurar MFA.", 400);

    const secreto = authenticator.generateSecret();
    await prisma.usuario.update({ where: { id: usuario.id }, data: { totpSecret: cifrarAesGcm(secreto) } });
    const otpauth = authenticator.keyuri(usuario.email, "PezGallo", secreto);
    const qr = await qrcode.toDataURL(otpauth);
    return { qr, otpauth };
  },

  async activarTotp({ setupToken, codigo }, req) {
    const usuarioId = verificarTokenMfa(setupToken, "mfa_setup");
    const usuario = await prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario?.totpSecret) throw new AppError("Primero debes generar tu código QR.", 400);

    if (!authenticator.check(String(codigo).trim(), descifrarAesGcm(usuario.totpSecret))) {
      throw new AppError("El código no coincide. Escanea el QR e inténtalo de nuevo.", 400);
    }

    const codigosRespaldo = Array.from({ length: 8 }, () =>
      aleatorioBase64url(5).replace(/[-_]/g, "x").toUpperCase().slice(0, 10)
    );
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: {
        totpEnabled: true,
        totpBackupCodes: JSON.stringify(codigosRespaldo.map((c) => sha256(c)))
      }
    });
    await registrarAuditoria({ req, usuarioId: usuario.id, accion: "MFA_ACTIVADO", entidad: "Usuario", entidadId: usuario.id });
    return { codigosRespaldo }; // se muestran UNA sola vez
  },

  async listarUsuarios() {
    return prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        username: true,
        email: true,
        rol: true,
        activo: true,
        totpEnabled: true
      },
      orderBy: { id: "asc" }
    });
  },

  async crearUsuarioAdmin({ nombre, username, email, password, rol }, req) {
    const existe = await prisma.usuario.findFirst({ where: { OR: [{ username }, { email }] } });
    if (existe) throw new AppError("El nombre de usuario o correo ya están registrados.", 409);

    const hash = await bcrypt.hash(password, 10);
    const usuario = await prisma.usuario.create({
      data: { nombre, username, email, password: hash, rol, emailVerificado: true }
    });
    await registrarAuditoria({
      req,
      usuarioId: req.user?.id ?? null,
      accion: "USUARIO_CREADO_ADMIN",
      entidad: "Usuario",
      entidadId: usuario.id
    });
    return usuarioPublico(usuario);
  }
};