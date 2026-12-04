// Rumbos y lugares cercanos del camino por México (vista 360 y postal). La distancia es la de `destinos.js` (gran círculo con las
// coordenadas verificadas de cada lugar): kilómetros reales EN LÍNEA RECTA, no por carretera. Código propio, sin servicios de terceros.
import { distanciaKm } from './destinos.js';

const RAD = Math.PI / 180;
const coordOk = (p) => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;

/** Rumbo inicial de `a` hacia `b` en grados (0 = norte, 90 = este, 180 = sur, 270 = oeste). NaN si falta una coordenada. */
export function rumboEntre(a, b) {
  if (!coordOk(a) || !coordOk(b)) return NaN;
  const f1 = a.lat * RAD, f2 = b.lat * RAD, dl = (b.lon - a.lon) * RAD;
  const y = Math.sin(dl) * Math.cos(f2), x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}

const ROSA = [
  ['norte', 'north', 'N'], ['noreste', 'northeast', 'NE'], ['este', 'east', 'E'], ['sureste', 'southeast', 'SE'],
  ['sur', 'south', 'S'], ['suroeste', 'southwest', 'SO'], ['oeste', 'west', 'O'], ['noroeste', 'northwest', 'NO'],
];
/** Punto cardinal (de 8) para un rumbo en grados: { es, en, corto }. */
export function puntoCardinal(grados) {
  if (!Number.isFinite(grados)) return { es: '', en: '', corto: '' };
  const i = Math.round((((grados % 360) + 360) % 360) / 45) % 8;
  return { es: ROSA[i][0], en: ROSA[i][1], corto: ROSA[i][2] };
}

/**
 * Los `n` lugares más cercanos a `origen` (sin él mismo), con su distancia y su rumbo: [{ p, km, rumbo }], del más cercano al
 * más lejano. Los que no traen coordenadas se ignoran. `max` (km) deja fuera los más lejanos.
 */
export function cercanos(origen, lista, n = 6, { max = Infinity } = {}) {
  if (!coordOk(origen) || !Array.isArray(lista)) return [];
  const out = [];
  for (const p of lista) {
    if (!p || p === origen || (p.id && p.id === origen.id) || !coordOk(p)) continue;
    const km = distanciaKm(origen, p);
    if (Number.isFinite(km) && km <= max) out.push({ p, km, rumbo: rumboEntre(origen, p) });
  }
  out.sort((a, b) => a.km - b.km || String(a.p.id).localeCompare(String(b.p.id)));
  return out.slice(0, Math.max(0, n));
}
