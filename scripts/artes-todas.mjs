// Todos los dibujos de los videos «Antes de leer» cargados de una vez, para las herramientas en Node (validador, build, pruebas, ver-artes).
// En la app no se usa: el reproductor carga solo los archivos del libro que se abre (cargarArtes en js/escrituras/escenas.js).
//   · MODULOS_ARTES: los archivos de js/escrituras/artes/ (sin «.js»);
//   · MODULO_DE: en qué archivo vive cada dibujo (los de escenas.js no están: se cargan siempre);
//   · REPETIDOS: dibujos con el mismo nombre en dos archivos (o en un archivo y en escenas.js): el validador lo marca como error.
import { readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ARTES, cargarArtes, MODULO_VALIDO } from '../js/escrituras/escenas.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'js', 'escrituras', 'artes');
export const MODULOS_ARTES = readdirSync(DIR).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).sort();
export const BASE_ARTES = new Set(Object.keys(ARTES));
export const MODULO_DE = {};
export const REPETIDOS = [];
for (const m of MODULOS_ARTES) {
  if (!MODULO_VALIDO.test(m)) { REPETIDOS.push(`archivo con nombre no válido: ${m}.js`); continue; }
  const mod = await import(pathToFileURL(join(DIR, `${m}.js`)).href);
  for (const grupo of Object.values(mod)) if (grupo && typeof grupo === 'object') for (const [n, f] of Object.entries(grupo)) {
    if (typeof f !== 'function') continue;
    if (BASE_ARTES.has(n) || MODULO_DE[n]) REPETIDOS.push(`${n} (${MODULO_DE[n] || 'escenas.js'} y ${m})`);
    else MODULO_DE[n] = m;
  }
}
await cargarArtes(MODULOS_ARTES.filter((m) => MODULO_VALIDO.test(m)));
export { ARTES };
