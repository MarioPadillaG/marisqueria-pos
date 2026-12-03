// En desarrollo, Vite reenvía /api a la API HTTPS. En producción la API sirve el frontend (mismo origen).
export const API = import.meta.env.VITE_API_URL || '/api';

export const ESTADOS = {
  PENDIENTE_ACEPTACION: 'Pendiente',
  ACEPTADO: 'Aceptado',
  EN_PREPARACION: 'En preparación',
  LISTO_RECOGER: 'Listo',
  EN_CAMINO: 'En camino',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
};

// Flujo del restaurante: Pendiente → En preparación → Listo → Entregado → (Cobrar)
export const SIGUIENTE = {
  PENDIENTE_ACEPTACION: 'EN_PREPARACION',
  ACEPTADO: 'EN_PREPARACION',
  EN_PREPARACION: 'LISTO_RECOGER',
  LISTO_RECOGER: 'ENTREGADO',
  EN_CAMINO: 'ENTREGADO',
};

export const ESTADOS_MESA = ['DISPONIBLE', 'OCUPADA', 'RESERVADA', 'LIMPIEZA'];
export const ETAPA_MESA = {
  DISPONIBLE: 'Disponible',
  OCUPADA: 'Ocupada',
  RESERVADA: 'Reservada',
  LIMPIEZA: 'Limpieza',
};

export const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
];

export const money = (n) =>
  Number(n || 0).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });

export const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

export function fechaHoyLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/* ---------- CSRF (double-submit cookie: cookie "marisqueria_csrf" + header X-CSRF-Token) ---------- */
const CSRF_COOKIE = 'marisqueria_csrf';

function leerCookie(nombre) {
  const par = document.cookie.split('; ').find((c) => c.startsWith(nombre + '='));
  return par ? decodeURIComponent(par.slice(nombre.length + 1)) : null;
}

async function obtenerCsrf() {
  const existente = leerCookie(CSRF_COOKIE);
  if (existente) return existente;
  const res = await fetch(`${API}/csrf-token`, { credentials: 'include' });
  const json = await res.json().catch(() => ({}));
  return leerCookie(CSRF_COOKIE) || json.csrfToken || '';
}

/* ---------- Renovación de sesión (el access token dura 15 min; el refresh va en cookie HttpOnly) ---------- */
let refrescando = null;

function refrescarSesion() {
  if (!refrescando) {
    refrescando = (async () => {
      try {
        const csrf = await obtenerCsrf();
        const res = await fetch(`${API}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'X-CSRF-Token': csrf },
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        setTimeout(() => {
          refrescando = null;
        }, 0);
      }
    })();
  }
  return refrescando;
}

const SIN_REFRESH = [
  '/auth/refresh', '/auth/login', '/auth/google', '/auth/registro', '/auth/logout',
  '/auth/mfa/verificar', '/auth/totp/configurar', '/auth/totp/activar',
  '/auth/password/reset-request', '/auth/password/reset-confirm',
];

export async function api(path, method = 'GET', body, reintento = false) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (method !== 'GET' && method !== 'HEAD') headers['X-CSRF-Token'] = await obtenerCsrf();

  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('No se pudo conectar con la API. ¿Está corriendo en https://localhost:3000?', 0);
  }

  const json = await res.json().catch(() => ({}));

  if (res.ok) return json;

  // Access token vencido: renovar una vez y repetir
  if (res.status === 401 && !reintento && !SIN_REFRESH.includes(path)) {
    if (await refrescarSesion()) return api(path, method, body, true);
    window.dispatchEvent(new Event('sesion-expirada'));
  }
  // Token CSRF viejo: pedir uno nuevo y repetir
  if (res.status === 403 && !reintento && /CSRF/i.test(json.error || '')) {
    document.cookie = `${CSRF_COOKIE}=; Max-Age=0; path=/`;
    return api(path, method, body, true);
  }

  const detalle = json.detalles?.map((d) => `${d.campo}: ${d.mensaje}`).join(' · ');
  throw new ApiError(detalle || json.error || `Error ${res.status}`, res.status);
}
