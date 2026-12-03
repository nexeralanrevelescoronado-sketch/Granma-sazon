// Mezcla del guardado de «El camino por México» entre dos copias (el teléfono y la cuenta, o dos pestañas). Lógica pura: sin DOM, sin red
// y sin importar state.js, así state.js, cuenta.js y juego.js la usan todos y se prueba en Node.
//
// Regla: NUNCA se pierde un sello ganado. Los sellos son la unión por id; en cada uno, las misiones y las perfectas son el «o» de los dos
// lados y la fecha es la más antigua. Lo demás (posición, modo ligero, Mi viaje, intereses) lo pone el lado que gana (`principal`).
export const MISIONES = ['comer', 'palabras', 'visitar'];

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
export const esObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
export const textos = (a, max = 12) => (Array.isArray(a) ? [...new Set(a.filter((s) => typeof s === 'string' && s))].slice(0, max) : []);
const pad = (n) => String(n).padStart(2, '0');
const hoyLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/** Un sello de lo guardado, limpio; null si no se puede entender. Tolera la forma vieja { fecha, estrellas } (sin misiones: se toma como completo). */
export function limpiarSello(v, hoy) {
  if (!esObj(v)) return null;
  const mis = esObj(v.misiones) ? v.misiones : null, per = esObj(v.perfectas) ? v.perfectas : null;
  const viejoCompleto = !mis && typeof v.fecha === 'string' && v.fecha !== '';
  let porRepartir = Math.max(0, Math.min(3, Math.floor(num(v.estrellas))));
  const misiones = {}, perfectas = {};
  for (const m of MISIONES) {
    misiones[m] = mis ? mis[m] === true : viejoCompleto;
    if (per) perfectas[m] = misiones[m] && per[m] === true;
    else { perfectas[m] = misiones[m] && porRepartir > 0; if (perfectas[m]) porRepartir--; }
  }
  const fecha = typeof v.fecha === 'string' && v.fecha ? v.fecha.slice(0, 32) : null;
  const listo = MISIONES.every((m) => misiones[m]);
  return { fecha: listo ? fecha || hoy : fecha, estrellas: MISIONES.filter((m) => perfectas[m]).length, misiones, perfectas };
}

/** «Mi viaje» limpio (con `conocidas`, solo ids que existen; sin ella, todos los textos); null si no queda nada. */
export function limpiarViaje(v, conocidas) {
  if (!esObj(v) || !Array.isArray(v.ids)) return null;
  const ids = [...new Set(v.ids.filter((i) => typeof i === 'string' && (!conocidas || !conocidas.size || conocidas.has(i))))].slice(0, 12);
  return ids.length ? { ids, intereses: textos(v.intereses), zona: typeof v.zona === 'string' && v.zona ? v.zona : null } : null;
}

const sellosDe = (c) => {
  const r = {};
  if (!esObj(c) || !esObj(c.sellos)) return r;
  for (const id of Object.keys(c.sellos)) if (id !== '__proto__') r[id] = c.sellos[id];
  return r;
};
const masVieja = (a, b) => (a && b ? (a <= b ? a : b) : a || b || null);

/**
 * Mezcla dos copias de S.camino. `principal` es la que gana en lo que no se puede juntar (posición, modo ligero, Mi viaje, intereses);
 * `otro` solo aporta sellos y misiones. Devuelve un objeto nuevo (no toca ninguno) con la forma completa; si uno no es un objeto, el otro limpio.
 */
export function mezclarCamino(principal, otro, hoy = hoyLocal()) {
  const a = esObj(principal) ? principal : null, b = esObj(otro) ? otro : null;
  const sa = sellosDe(a), sb = sellosDe(b), sellos = {};
  for (const id of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
    const x = limpiarSello(sa[id], hoy), y = limpiarSello(sb[id], hoy);
    if (!x || !y) { if (x || y) sellos[id] = x || y; continue; }
    const misiones = {}, perfectas = {};
    for (const m of MISIONES) { misiones[m] = x.misiones[m] || y.misiones[m]; perfectas[m] = misiones[m] && (x.perfectas[m] || y.perfectas[m]); }
    const listo = MISIONES.every((m) => misiones[m]);
    // la fecha del sello es la más antigua de las dos; si está completo y ninguna trae fecha, hoy (como limpiarSello)
    const fecha = masVieja(x.fecha, y.fecha);
    sellos[id] = { fecha: listo ? fecha || hoy : fecha, estrellas: MISIONES.filter((m) => perfectas[m]).length, misiones, perfectas };
  }
  const g = a || b || {};
  return {
    v: 1, sellos,
    pos: esObj(g.pos) && fin(g.pos.x) && fin(g.pos.z) ? { x: g.pos.x, z: g.pos.z, rumbo: num(g.pos.rumbo) } : null,
    ligero: g.ligero === true,
    visto: a?.visto === true || b?.visto === true,
    intereses: textos(g.intereses),
    viaje: limpiarViaje(g.viaje),
  };
}

/** ¿La mezcla trae algún sello o misión que `base` no tenía? (para saber si hay algo nuevo que subir o guardar) */
export function traeMas(mezclado, base) {
  const sb = sellosDe(base);
  for (const [id, s] of Object.entries(sellosDe(mezclado))) {
    const o = limpiarSello(sb[id], hoyLocal());
    if (!o) return true;
    if (MISIONES.some((m) => (s.misiones?.[m] === true && !o.misiones[m]) || (s.perfectas?.[m] === true && !o.perfectas[m]))) return true;
  }
  return false;
}
