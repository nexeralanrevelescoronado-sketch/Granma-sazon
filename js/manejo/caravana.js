// Manejar: ir en caravana (SPEC-manejo-caravana). Lógica pura (sin DOM): hacia dónde queda el destino, quién va adelante y cuándo se llegó.
//
// Convenciones (las de todo el juego): rumbo r; adelante = (−sin r, −cos r) y derecha = (cos r, −sin r) en (x, z).
import { tipoDe } from './paradas.js';

export const RADIO_LLEGADA = 25;   // a menos de esto del destino, ya llegaste

/**
 * Ángulo (radianes) del destino visto desde el vehículo: 0 = enfrente, positivo = a la derecha, ±π = atrás.
 * Sirve para girar la flecha con `rotate()` (0 = arriba).
 */
export function rumboHacia(v, d) {
  if (!v || !d || ![v.x, v.z, d.x, d.z].every(Number.isFinite)) return 0;
  const r = Number.isFinite(v.rumbo) ? v.rumbo : 0, dx = d.x - v.x, dz = d.z - v.z;
  const frente = -Math.sin(r) * dx - Math.cos(r) * dz, derecha = Math.cos(r) * dx - Math.sin(r) * dz;
  if (Math.abs(frente) < 1e-9 && Math.abs(derecha) < 1e-9) return 0;
  return Math.atan2(derecha, frente);
}

/** Distancia en el piso (metros). */
export const distancia = (a, b) => (a && b && [a.x, a.z, b.x, b.z].every(Number.isFinite) ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity);

/** «85 m», «240 m» o «1.4 km» (redondeado para que no baile a cada cuadro). */
export function textoMetros(m, idioma = 'es') {
  if (!Number.isFinite(m)) return '';
  if (m < 1000) return `${Math.max(0, Math.round(m / 5) * 5)} m`;
  const km = (Math.round(m / 100) / 10).toFixed(1);
  return `${idioma === 'es' ? km.replace('.', ',') : km} km`;
}

/** «1.º», «2.º»… / «1st», «2nd»… */
export function ordinal(k, idioma = 'es') {
  if (idioma === 'es') return `${k}.º`;
  const d = k % 100;
  if (d >= 11 && d <= 13) return `${k}th`;
  return `${k}${['th', 'st', 'nd', 'rd'][k % 10] || 'th'}`;
}

/**
 * Dónde va cada persona de la caravana. Quien va de pasajera está donde va quien maneja; quien se bajó y va a pie (`pies`, de la sala),
 * donde camina ella y no donde dejó su vehículo.
 * @param {{ yo:number|null, propio:{x,z,rumbo}|null, autos:Array, viajes:Array, pies?:Array }} o
 * @returns {(n:number)=>{x:number,z:number,rumbo:number}|null}
 */
export function posiciones({ yo, propio, autos, viajes, pies = [] }) {
  const porN = new Map();
  for (const a of autos || []) if (a && Number.isInteger(a.n) && Number.isFinite(a.x) && Number.isFinite(a.z)) porN.set(a.n, a);
  for (const q of pies || []) if (q && Number.isInteger(q.n) && Number.isFinite(q.x) && Number.isFinite(q.z)) porN.set(q.n, q);
  const con = new Map((viajes || []).map((q) => [q.n, q.con]));
  const base = (n) => (n === yo ? (propio && Number.isFinite(propio.x) ? propio : null) : porN.get(n) || null);
  return (n) => base(con.has(n) ? con.get(n) : n);
}

/**
 * Quién va adelante: la guía y quienes la siguen, del más cerca del destino al más lejos (quien no tiene posición, al final).
 * @returns {Array<{ n:number, d:number }>}
 */
export function ordenCaravana({ lider, miembros, destino, posDe }) {
  const todos = [lider, ...(miembros || []).filter((n) => n !== lider)];
  return todos.map((n) => ({ n, d: distancia(posDe(n), destino) })).sort((a, b) => a.d - b.d || a.n - b.n);
}

/** Si ya llegaron todas (la guía y quienes la siguen y tienen posición). */
export function llegaronTodas(orden) {
  const con = (orden || []).filter((q) => Number.isFinite(q.d));
  return con.length > 1 && con.every((q) => q.d <= RADIO_LLEGADA);
}

/** Los destinos que se pueden elegir en este lugar (sus paradas), del más cerca al más lejos de `desde`. */
export function destinos(paradas, desde) {
  return (paradas || [])
    .filter((p) => p && typeof p.id === 'string' && tipoDe(p.tipo))
    .map((p) => ({ ...p, t: tipoDe(p.tipo), d: distancia(desde, p) }))
    .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id));
}
