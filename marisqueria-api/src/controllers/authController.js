import { z } from "zod";
import { authService } from "../services/authService.js";
import { esPeticionHttps } from "../middlewares/security.js";

const esquemaRegistro = z.object({
  nombre: z.string().min(2).max(100),
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_]+$/, "Solo letras, números y guion bajo"),
  email: z.string().email("Correo inválido").max(150),
  password: z.string().min(8).max(72)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Debe incluir mayúscula, minúscula y número")
});

const esquemaCrearUsuario = esquemaRegistro.extend({
  rol: z.enum(["MESERO", "ADMIN"])
});

const esquemaLogin = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

const esquemaReset = z.object({
  email: z.string().email()
});

const esquemaResetConfirm = z.object({
  token: z.string().min(20),
  password: z.string().min(8).max(72)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Debe incluir mayúscula, minúscula y número")
});

function cookiesSeguras(req) {
  return { httpOnly: true, secure: esPeticionHttps(req), sameSite: "strict" };
}

function ponerCookiesSesion(req, res, { accessToken, refreshRaw }) {
  res.cookie("pg_access", accessToken, { ...cookiesSeguras(req), path: "/", maxAge: 15 * 60 * 1000 });
  res.cookie("pg_refresh", refreshRaw, { ...cookiesSeguras(req), path: "/api/auth", maxAge: 7 * 24 * 60 * 60 * 1000 });
}

function limpiarCookiesSesion(res) {
  res.clearCookie("pg_access", { path: "/" });
  res.clearCookie("pg_refresh", { path: "/api/auth" });
}

function responderLogin(req, res, resultado) {
  if (resultado.estado === "OK") {
    ponerCookiesSesion(req, res, resultado);
    return res.json({ ok: true, estado: "OK", usuario: resultado.usuario });
  }
  const campo = resultado.estado === "MFA_SETUP" ? "setupToken" : "mfaToken";
  return res.json({ ok: true, estado: resultado.estado, [campo]: resultado[campo] });
}

export const authController = {
  async registro(req, res, next) {
    try {
      const datos = esquemaRegistro.parse(req.body);
      const resultado = await authService.registro(datos, req);
      ponerCookiesSesion(req, res, resultado);
      res.status(201).json({ ok: true, estado: "OK", usuario: resultado.usuario });
    } catch (error) { next(error); }
  },

  async login(req, res, next) {
    try {
      const datos = esquemaLogin.parse(req.body);
      const resultado = await authService.login(datos, req);
      responderLogin(req, res, resultado);
    } catch (error) { next(error); }
  },

  async google(req, res, next) {
    try {
      const { credential } = z.object({ credential: z.string().min(20) }).parse(req.body);
      const resultado = await authService.loginGoogle({ credential }, req);
      responderLogin(req, res, resultado);
    } catch (error) { next(error); }
  },

  async verificarMfa(req, res, next) {
    try {
      const datos = z.object({ mfaToken: z.string(), codigo: z.string().min(6).max(10) }).parse(req.body);
      const resultado = await authService.verificarMfa(datos, req);
      responderLogin(req, res, resultado);
    } catch (error) { next(error); }
  },

  async configurarTotp(req, res, next) {
    try {
      const datos = z.object({ setupToken: z.string() }).parse(req.body);
      const resultado = await authService.configurarTotp(datos, req);
      res.json({ ok: true, ...resultado });
    } catch (error) { next(error); }
  },

  async activarTotp(req, res, next) {
    try {
      const datos = z.object({ setupToken: z.string(), codigo: z.string().min(6).max(6) }).parse(req.body);
      const resultado = await authService.activarTotp(datos, req);
      res.json({ ok: true, ...resultado });
    } catch (error) { next(error); }
  },

  async refrescar(req, res, next) {
    try {
      const resultado = await authService.refrescar(req);
      ponerCookiesSesion(req, res, resultado);
      res.json({ ok: true, usuario: resultado.usuario });
    } catch (error) { limpiarCookiesSesion(res); next(error); }
  },

  async logout(req, res, next) {
    try {
      await authService.cerrarSesion(req);
      limpiarCookiesSesion(res);
      res.json({ ok: true, mensaje: "Sesión cerrada correctamente." });
    } catch (error) { next(error); }
  },

  async me(req, res) {
    res.json({ ok: true, usuario: req.user });
  },

  async solicitarReset(req, res, next) {
    try {
      const datos = esquemaReset.parse(req.body);
      const resultado = await authService.solicitarReset(datos, req);
      res.json({ ok: true, ...resultado });
    } catch (error) { next(error); }
  },

  async restablecerPassword(req, res, next) {
    try {
      const datos = esquemaResetConfirm.parse(req.body);
      const resultado = await authService.restablecerPassword(datos, req);
      limpiarCookiesSesion(res);
      res.json({ ok: true, ...resultado });
    } catch (error) { next(error); }
  },

  async listarUsuarios(req, res, next) {
    try {
      const data = await authService.listarUsuarios();
      res.json({ ok: true, data });
    } catch (error) { next(error); }
  },

  async crearUsuario(req, res, next) {
    try {
      const datos = esquemaCrearUsuario.parse(req.body);
      const usuario = await authService.crearUsuarioAdmin(datos, req);
      res.status(201).json({ ok: true, usuario });
    } catch (error) { next(error); }
  }
};