// Manejar por México: el minimapa (SPEC-manejo-minimapa). Cuentas puras, sin DOM: qué se dibuja de cada lugar, cómo se pasa del mundo al
// mapa (con el frente del vehículo hacia arriba, o con el norte arriba si se pidió «reducir movimiento»), y dónde va un destino que queda
// fuera del mapa (en la orilla, del lado en que está). La vista (js/vistas/manejo-minimapa.js) solo dibuja lo que esto dice.
// Convención del juego: norte = −z; adelante = (−sin r, −cos r).

const fin = Number.isFinite;

/** Cuántos metros caben del centro a la orilla del mapa en cada lugar (la pista se ve completa). */
export const RADIO_LUGAR = Object.freeze({ ciudad: 120, carretera: 200, mar: 320 });

/**
 * Qué dibujar de un mundo. `calles`: rectángulos de la ciudad; `trazo`: el camino como línea (carretera y pista); `ancho`: del camino (m);
 * `paradas`: [{ x, z, tipo, id }]; `islas`: los lugares del mar [{ x, z, radio }]; `entero`: la pista cabe completa (el mapa no sigue al vehículo); `radio`: m del centro a la orilla.
 * @param {object} datos  el mundo (ciudad, carretera, pista o mar)
 */
export function planoDe(datos) {
  const d = datos || {};
  const tipo = d.tipo === 'pista' ? 'pista' : d.tipo === 'carretera' ? 'carretera' : d.tipo === 'mar' ? 'mar' : 'ciudad';
  const paradas = Array.isArray(d.paradas) ? d.paradas.filter((p) => p && fin(p.x) && fin(p.z)).map((p) => ({ x: p.x, z: p.z, tipo: p.tipo, id: p.id })) : [];
  const calles = Array.isArray(d.calles) ? d.calles.filter((c) => c && fin(c.x0) && fin(c.z0) && fin(c.x1) && fin(c.z1)) : [];
  const trazo = d.trazo && d.trazo.length >= 4 ? d.trazo : null;
  const ancho = fin(d.ancho) && d.ancho > 0 ? d.ancho : tipo === 'pista' ? 14 : 9;
  // en el mar, los lugares (muelle, playa, faro…) son manchas de tierra con su radio
  const islas = tipo === 'mar' && Array.isArray(d.lugares) ? d.lugares.filter((l) => l && fin(l.x) && fin(l.z) && fin(l.radio)).map((l) => ({ x: l.x, z: l.z, radio: l.radio })) : [];
  if (tipo === 'pista' && trazo) {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    for (let i = 0; i < trazo.length; i += 2) { x0 = Math.min(x0, trazo[i]); x1 = Math.max(x1, trazo[i]); z0 = Math.min(z0, trazo[i + 1]); z1 = Math.max(z1, trazo[i + 1]); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, radio = Math.max(40, Math.hypot(x1 - x0, z1 - z0) / 2 + ancho);
    return { tipo, calles, trazo, ancho, paradas, islas, entero: true, centro: { x: cx, z: cz }, radio, cerrada: !!d.cerrada };
  }
  return { tipo, calles, trazo, ancho, paradas, islas, entero: false, centro: null, radio: RADIO_LUGAR[tipo], cerrada: false };
}

/**
 * Del mundo al mapa. `tam`: lado del mapa (px); `radio`: m del centro a la orilla; `cx, cz`: centro (el vehículo o el de la pista);
 * `rumbo`: el del vehículo; `girar`: con el frente hacia arriba (si no, el norte arriba).
 * @returns {{ a(x:number, z:number): [number, number], k: number, c: number, giro: number }}  `giro`: cuánto se gira lo dibujado (rad)
 */
export function vista({ tam, radio, cx, cz, rumbo, girar }) {
  const c = tam / 2, k = c / Math.max(1, radio), g = girar && fin(rumbo) ? rumbo : 0, co = Math.cos(g), si = Math.sin(g);
  const X = fin(cx) ? cx : 0, Z = fin(cz) ? cz : 0;
  return {
    c, k, giro: g,
    a(x, z) { const dx = x - X, dz = z - Z; return [c + k * (dx * co - dz * si), c + k * (dx * si + dz * co)]; },
  };
}

/** Hacia dónde apunta el vehículo en el mapa (rad, 0 = arriba, a favor del reloj). Con el frente arriba siempre es 0. */
export function anguloVehiculo(rumbo, girar) { return girar || !fin(rumbo) ? 0 : -rumbo; }

/**
 * Un punto del mapa que se sale del círculo se pone en la orilla (a `margen` px), del lado en que está.
 * @returns {{ x: number, y: number, fuera: boolean, ang: number }}  `ang`: hacia dónde queda, desde el centro (0 = arriba)
 */
export function enOrilla(px, py, c, margen = 8) {
  const dx = px - c, dy = py - c, d = Math.hypot(dx, dy), max = c - margen, ang = Math.atan2(dx, -dy);
  if (!(d > max)) return { x: px, y: py, fuera: false, ang };
  return { x: c + (dx / d) * max, y: c + (dy / d) * max, fuera: true, ang };
}

/** Los puntos del trazo que caen cerca del mapa (para no dibujar kilómetros de carretera que no se ven), en tramos seguidos. */
export function tramosCerca(trazo, cx, cz, radio) {
  const out = [], r2 = (radio * 1.5) * (radio * 1.5);
  let cur = null;
  for (let i = 0; i < trazo.length; i += 2) {
    const dx = trazo[i] - cx, dz = trazo[i + 1] - cz;
    if (dx * dx + dz * dz <= r2) { if (!cur) { cur = []; out.push(cur); if (i >= 2) cur.push(trazo[i - 2], trazo[i - 1]); } cur.push(trazo[i], trazo[i + 1]); }
    else if (cur) { cur.push(trazo[i], trazo[i + 1]); cur = null; }
  }
  return out;
}
