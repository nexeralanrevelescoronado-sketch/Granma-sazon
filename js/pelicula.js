// La película de Granma: todas las recetas, una tras otra, con Granma cocinando cada paso. No es un archivo de video: son las escenas dibujadas de js/cocina.js
// puestas en fila con su tiempo, así pesa casi nada, funciona sin internet y sale en los dos idiomas.
// Aquí vive solo el guion (qué cuadro sigue, cuánto dura y qué dice Granma): son funciones puras, sin pantalla. La pantalla está en js/vistas/pelicula.js.
import { ACCIONES, accionDePaso } from './cocina.js';

/** Los tiempos (ms). Cada paso dura según lo largo de su texto, para que dé tiempo de leerlo: entre `min` y `max`. */
export const MS = { titulo: 5200, fin: 3600, min: 4500, max: 12000, base: 1800, porLetra: 60, fundido: 240 };

/** Los cuadros de una receta: su tarjeta de título, un cuadro por paso y la tarjeta de cierre. */
export const cuadrosDe = (r) => [{ tipo: 'titulo' }, ...r.pasos.map((_, i) => ({ tipo: 'paso', i })), { tipo: 'fin' }];
/** Cuánto dura un cuadro si nadie lo lee en voz alta. */
export const msDe = (c, r, idioma) => (c.tipo === 'titulo' ? MS.titulo : c.tipo === 'fin' ? MS.fin : Math.min(MS.max, Math.max(MS.min, MS.base + String(r.pasos[c.i]?.[idioma] || '').length * MS.porLetra)));
/** La acción de cocina de un cuadro de paso (la escena que se dibuja). */
export const accionDe = (c, r) => (c.tipo === 'paso' ? ACCIONES.find((a) => a.id === accionDePaso(r.pasos[c.i].es)) : null);
/** Lo que dice Granma en un cuadro (para la voz del teléfono). */
export const DESPEDIDA = { es: '¡Buen provecho!', en: 'Enjoy your meal!' };
export const textoDe = (c, r, idioma) => (c.tipo === 'titulo' ? `${r.nombre[idioma]}. ${r.resumen[idioma]}` : c.tipo === 'fin' ? DESPEDIDA[idioma] : r.pasos[c.i][idioma]);

/** Un lugar de la película es { r: número de receta, c: número de cuadro }. Devuelve un lugar válido (lo que venga dañado cae al principio). */
export function lugar(lista, p) {
  const r = Number.isInteger(p?.r) && p.r >= 0 && p.r < lista.length ? p.r : 0, n = cuadrosDe(lista[r]).length;
  return { r, c: Number.isInteger(p?.c) && p.c >= 0 && p.c < n ? p.c : 0 };
}
/** El cuadro que sigue (pasa a la receta siguiente al acabar una). Al final de la última receta devuelve null: se acabó la película. */
export function siguiente(lista, p) {
  const { r, c } = lugar(lista, p); if (c + 1 < cuadrosDe(lista[r]).length) return { r, c: c + 1 };
  return r + 1 < lista.length ? { r: r + 1, c: 0 } : null;
}
/** El cuadro de antes (desde el título de una receta va al cierre de la anterior). En el primer cuadro se queda ahí. */
export function anterior(lista, p) {
  const { r, c } = lugar(lista, p); if (c > 0) return { r, c: c - 1 };
  return r > 0 ? { r: r - 1, c: cuadrosDe(lista[r - 1]).length - 1 } : { r: 0, c: 0 };
}
/** Brinca de receta (d = 1 o -1), a su tarjeta de título. No se sale de la lista. */
export const otraReceta = (lista, p, d) => ({ r: Math.min(lista.length - 1, Math.max(0, lugar(lista, p).r + d)), c: 0 });
/** Dónde empieza la receta con ese id (si no existe, la primera). */
export const lugarDe = (lista, id) => ({ r: Math.max(0, lista.findIndex((x) => x.id === id)), c: 0 });

/** Cuánto dura una receta, y toda la película, sin voz (ms). */
export const duracionDe = (r, idioma) => cuadrosDe(r).reduce((t, c) => t + msDe(c, r, idioma), 0);
export const duracionTotal = (lista, idioma) => lista.reduce((t, r) => t + duracionDe(r, idioma), 0);
