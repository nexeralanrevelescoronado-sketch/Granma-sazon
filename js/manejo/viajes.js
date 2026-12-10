// Viajes por carretera de «Manejar» (SPEC-manejo-carretera §4): qué lugares del Camino se pueden visitar, a cuáles se llega desde cada
// uno, qué paisaje lleva el camino y de qué lado se ve el mar. Lógica pura (sin DOM): se prueba en Node.
// Las distancias son las del Camino: kilómetros reales EN LÍNEA RECTA (gran círculo), no por carretera; el viaje en el juego está
// acortado y así se le dice a la persona. El paisaje es un dibujo que recuerda a la región, no la carretera real.
import { distanciaKm, semillaNum } from '../camino/destinos.js';
import { rumboEntre } from '../camino/distancias.js';

// Paisaje de cada estado (lo que más se ve en sus carreteras), con excepciones por lugar donde el estado engaña.
const PAISAJE_ESTADO = {
  'baja-california-sur': 'desierto', 'baja-california': 'desierto', sonora: 'desierto', chihuahua: 'desierto', coahuila: 'desierto',
  sinaloa: 'selva', durango: 'matorral', 'nuevo-leon': 'matorral', tamaulipas: 'matorral', 'san-luis-potosi': 'matorral',
  zacatecas: 'matorral', aguascalientes: 'matorral', guanajuato: 'matorral', queretaro: 'matorral',
  jalisco: 'agave', nayarit: 'selva', colima: 'selva', michoacan: 'bosque', 'estado-de-mexico': 'bosque',
  cdmx: 'valle', hidalgo: 'valle', puebla: 'valle', tlaxcala: 'valle', morelos: 'valle', oaxaca: 'valle',
  veracruz: 'selva', tabasco: 'selva', chiapas: 'selva', guerrero: 'selva', yucatan: 'selva', 'quintana-roo': 'selva', campeche: 'selva',
};
const PAISAJE_LUGAR = {
  chihuahua: 'bosque', batopilas: 'bosque', 'san-luis-potosi': 'selva', xilitla: 'selva', 'real-de-catorce': 'desierto',
  cuetzalan: 'bosque', mazamitla: 'bosque', tapalpa: 'bosque', chiapas: 'bosque', 'puerto-vallarta': 'selva', yelapa: 'selva',
  'san-sebastian-del-oeste': 'bosque', mascota: 'bosque', 'talpa-de-allende': 'bosque', tolantongo: 'matorral', 'el-fuerte': 'matorral',
  alamos: 'matorral', ajijic: 'agave', taxco: 'bosque', 'valle-de-bravo': 'bosque',
};
// Lugares a los que no se llega por carretera (isla, o solo en lancha).
const SIN_CARRETERA = new Set(['cozumel', 'yelapa', 'mexcaltitan']);
// Estados de la península de Baja California: entre ellos sí, con el resto del país no (hay mar de por medio).
const BAJA = new Set(['baja-california-sur', 'baja-california']);
// Hacia dónde queda el mar, por zona (rumbo en grados: 0 = norte, 90 = este).
const MAR_POR_ZONA = { noroeste: 270, occidente: 250, 'pacifico-sur': 200, golfo: 90, noreste: 90, peninsula: 70 };
const MAR_POR_LUGAR = { 'todos-santos': 270, 'cabo-san-lucas': 180, ensenada: 270, 'baja-california': 270, 'san-carlos': 220 };
const MAR_POR_ESTADO = { 'baja-california-sur': 90, sinaloa: 250, colima: 220, guerrero: 200, campeche: 270, yucatan: 0 };

const ok = (p) => !!p && typeof p.id === 'string' && Number.isFinite(p.lat) && Number.isFinite(p.lon);

/**
 * Lugares del Camino que se pueden visitar manejando: paradas y pueblos de `data/camino.json`, con nombre bilingüe.
 * → [{ id, nombre: { es, en }, estado, zona, lat, lon, playa }]
 */
export function lugaresManejo(camino) {
  const out = [], vistos = new Set();
  const zonaPorEstado = {};
  for (const p of (camino && Array.isArray(camino.paradas)) ? camino.paradas : []) if (p && p.estado && p.zona) zonaPorEstado[p.estado] = p.zona;
  const poner = (l) => { if (ok(l) && !vistos.has(l.id) && !SIN_CARRETERA.has(l.id)) { vistos.add(l.id); out.push(l); } };
  for (const p of (camino && Array.isArray(camino.paradas)) ? camino.paradas : []) {
    if (!p) continue;
    const n = typeof p.ciudad === 'string' && p.ciudad ? p.ciudad : (p.lugar && p.lugar.es) || p.id;
    poner({ id: p.id, nombre: { es: n, en: n }, estado: p.estado || '', zona: p.zona || '', lat: p.lat, lon: p.lon,
      playa: Array.isArray(p.intereses) && p.intereses.includes('playa') });
  }
  for (const p of (camino && Array.isArray(camino.pueblos)) ? camino.pueblos : []) {
    if (!p) continue;
    const n = typeof p.nombre === 'string' && p.nombre ? p.nombre : p.id;
    poner({ id: p.id, nombre: { es: n, en: n }, estado: p.estado || '', zona: zonaPorEstado[p.estado] || '', lat: p.lat, lon: p.lon, playa: p.tipo === 'playa' });
  }
  return out;
}

/** ¿Hay carretera entre los dos? (no a islas, y la península de Baja California solo consigo misma) */
export function hayCarretera(a, b) {
  if (!ok(a) || !ok(b) || a.id === b.id) return false;
  if (SIN_CARRETERA.has(a.id) || SIN_CARRETERA.has(b.id)) return false;
  return BAJA.has(a.estado) === BAJA.has(b.estado);
}

/** Los `n` lugares más cercanos a `origen` a los que se llega por carretera, a ≤ `max` km en línea recta: [{ lugar, km }]. */
export function viajesDesde(origen, lugares, { n = 4, max = 450, min = 15 } = {}) {
  if (!ok(origen) || !Array.isArray(lugares)) return [];
  const out = [];
  for (const l of lugares) {
    if (!hayCarretera(origen, l)) continue;
    const km = distanciaKm(origen, l);
    if (Number.isFinite(km) && km >= min && km <= 1200) out.push({ lugar: l, km: Math.round(km) });
  }
  out.sort((a, b) => a.km - b.km || a.lugar.id.localeCompare(b.lugar.id));
  // lo cercano; y si un lugar está aislado (Ensenada: lo más cercano por carretera queda lejos), al menos los dos más cercanos
  const cerca = out.filter((v) => v.km <= max);
  return (cerca.length ? cerca : out.slice(0, 2)).slice(0, Math.max(0, n));
}

/** Paisaje de un lugar (uno de PAISAJES de carretera.js). */
export function paisajeDe(l) {
  if (!l) return 'valle';
  return PAISAJE_LUGAR[l.id] || PAISAJE_ESTADO[l.estado] || 'valle';
}

/**
 * De qué lado se ve el mar al ir de `o` a `d` ('izq' | 'der'), o null si el destino no es de playa. Se compara el rumbo del viaje con el
 * rumbo hacia donde queda el mar en la región del destino.
 */
export function costaDe(o, d) {
  if (!ok(o) || !ok(d) || !d.playa) return null;
  const mar = MAR_POR_LUGAR[d.id] ?? MAR_POR_ESTADO[d.estado] ?? MAR_POR_ZONA[d.zona];
  const viaje = rumboEntre(o, d);
  if (!Number.isFinite(mar) || !Number.isFinite(viaje)) return 'der';
  const dif = (((mar - viaje) % 360) + 360) % 360; // 0..360: lo que hay que girar a la derecha para ver el mar
  return dif > 0 && dif < 180 ? 'der' : 'izq';
}

/** Todo lo que necesita crearCarretera para el viaje de `o` a `d`. */
export function planViaje(o, d) {
  if (!hayCarretera(o, d)) return null;
  return {
    origen: { id: o.id, nombre: o.nombre }, destino: { id: d.id, nombre: d.nombre },
    km: Math.max(1, Math.round(distanciaKm(o, d))), semilla: semillaNum('viaje', o.id, d.id),
    paisaje: [paisajeDe(o), paisajeDe(d)], costa: costaDe(o, d),
  };
}

/** Semilla de la ciudad de un lugar (para pasear al llegar): siempre la misma para el mismo lugar. */
export const semillaCiudad = (id) => (semillaNum('ciudad', id) % 100000) + 1;
