export const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const ESTADOS = {
  PENDIENTE: 'Pendiente',
  EN_PREPARACION: 'En preparación',
  SERVIDO: 'Servido',
  PAGADO: 'Pagado',
  CANCELADO: 'Cancelado',
};

export const SIGUIENTE = {
  PENDIENTE: 'EN_PREPARACION',
  EN_PREPARACION: 'SERVIDO',
  SERVIDO: 'PAGADO',
};

export const ESTADOS_MESA = ['DISPONIBLE', 'OCUPADA', 'RESERVADA', 'LIMPIEZA'];

export const METODOS_PAGO = [
  { value: 'EFECTIVO', label: 'Efectivo' },
  { value: 'TARJETA', label: 'Tarjeta' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
];

export const money = (n) =>
  Number(n || 0).toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
  });

export const safeUrl = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

export const getToken = () => localStorage.getItem('marisqueria_token');
export const setToken = (t) => localStorage.setItem('marisqueria_token', t);
export const clearToken = () => localStorage.removeItem('marisqueria_token');

export function fechaHoyLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function api(path, method = 'GET', body) {
  const token = getToken();
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`No se pudo conectar con la API. ¿Está corriendo en ${API}?`);
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detalle = json.detalles?.map((d) => `${d.campo}: ${d.mensaje}`).join(' · ');
    throw new Error(detalle || json.error || `Error ${res.status}`);
  }
  return json;
}