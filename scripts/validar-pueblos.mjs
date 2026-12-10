// Validador de los pueblos y playas «ligeros» del Camino (scripts/datos/camino-pueblos.json). Sin dependencias.
// Un pueblo ligero es un pin en el mapa con su nombre: no tiene sello ni misiones (el contenido llega por tandas). Por eso no sigue la
// regla de 49 km de las paradas; solo pide no quedar dentro del emblema de una parada ni encima de otro pueblo.
// Uso: node scripts/validar-pueblos.mjs   (sale con código 1 si hay errores). Lo usa también scripts/validar-camino.mjs (armarCamino).
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearProyector, estadoEn } from '../js/camino/geo.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Unidades de mapa por unidad de mundo (js/camino/mundo.js: ESCALA = 160 / 10000). */
const MAPA_POR_MUNDO = 10000 / 160;
/** Un pueblo queda fuera del emblema de una parada (radio 1 de mundo, ≈ 19 km) con margen: 1,3 de mundo ≈ 24 km. */
export const SEP_PARADA = 1.3;
/** Dos pueblos no se enciman: 0,3 de mundo ≈ 6 km (el pin mide ~0,2). */
export const SEP_PUEBLO = 0.3;
export const TIPOS_PUEBLO = ['pueblo', 'playa'];
export const MAX_PUEBLOS = 600;
const CAMPOS = ['id', 'nombre', 'estado', 'tipo', 'lat', 'lon', 'fuente'];
const PROHIBIDAS = ['tequila', 'mezcal', 'cerveza', 'vino', 'pulque', 'licor', 'whisky', 'diablo', 'muerte', 'muerto', 'sangre', 'guerra', 'batalla', 'veneno', 'cartel', 'narco', 'oxxo', 'walmart', 'coca-cola', 'pepsi'];
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * @param datos     el JSON de scripts/datos/camino-pueblos.json
 * @param ctx       { mapa, paradas:[{ id, lon, lat }] } (las paradas de la ruta y los destinos, para la separación)
 * @returns { errores:[], avisos:[] }
 */
export function validarPueblos(datos, { mapa, paradas = [] }) {
  const errores = [], avisos = [];
  if (!datos || !Array.isArray(datos.pueblos)) return { errores: ['camino-pueblos.json: falta «pueblos» (lista)'], avisos };
  if (datos.pueblos.length > MAX_PUEBLOS) errores.push(`pueblos: como máximo ${MAX_PUEBLOS} (hay ${datos.pueblos.length})`);
  const proy = crearProyector(mapa.proy), estados = new Set(mapa.estados.map((e) => e.id));
  const aMundo = (lon, lat) => { const [x, y] = proy(lon, lat); return [x / MAPA_POR_MUNDO, y / MAPA_POR_MUNDO]; };
  const idsParada = new Set(paradas.map((p) => p.id));
  const fijas = paradas.filter((p) => Number.isFinite(p.lon) && Number.isFinite(p.lat)).map((p) => ({ id: p.id, w: aMundo(p.lon, p.lat) }));
  const vistos = new Set(), puestos = [];
  for (const p of datos.pueblos) {
    const id = p && typeof p.id === 'string' ? p.id : '(sin id)', e = (m) => errores.push(`pueblo ${id}: ${m}`);
    if (!p || typeof p !== 'object') { e('debe ser un objeto'); continue; }
    for (const k of Object.keys(p)) if (!CAMPOS.includes(k)) e(`campo que no existe en el esquema: «${k}»`);
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 40) e('id: minúsculas, números y guiones (máx. 40)');
    if (vistos.has(id)) e('id repetido'); vistos.add(id);
    if (idsParada.has(id)) e('id igual al de una parada');
    if (typeof p.nombre !== 'string' || !p.nombre.trim() || p.nombre.length > 40) e('nombre: el nombre del lugar como se escribe (máx. 40)');
    if (!estados.has(p.estado)) e(`estado «${p.estado}» no existe en data/mapa-mexico.json`);
    if (!TIPOS_PUEBLO.includes(p.tipo)) e(`tipo: ${TIPOS_PUEBLO.join(' | ')}`);
    if (typeof p.fuente !== 'string' || !/^https:\/\/www\.google\.com\/maps\?q=-?\d/.test(p.fuente)) e('fuente: el enlace de Google Maps de la coordenada');
    const nombre = norm(p.nombre);
    for (const w of PROHIBIDAS) if (new RegExp(`(^|[^a-z])${w}`).test(nombre)) e(`nombre con una palabra que no va en la app: «${w}»`);
    if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || p.lat < 14 || p.lat > 33 || p.lon < -118 || p.lon > -86) { e('lat y lon: una coordenada dentro de México'); continue; }
    const [mx, my] = proy(p.lon, p.lat), donde = estadoEn(mapa, mx, my);
    if (!donde) avisos.push(`pueblo ${id}: la coordenada cae en el mar del mapa (el mundo lo acerca a tierra)`);
    else if (donde.id !== p.estado) e(`la coordenada cae en ${donde.id}, no en ${p.estado}`);
    const w = aMundo(p.lon, p.lat);
    for (const f of fijas) { const d = Math.hypot(w[0] - f.w[0], w[1] - f.w[1]); if (d < SEP_PARADA) e(`a ${(d * 18.8).toFixed(0)} km de la parada «${f.id}»: queda dentro de su emblema (mínimo ≈ 24 km)`); }
    for (const q of puestos) { const d = Math.hypot(w[0] - q.w[0], w[1] - q.w[1]); if (d < SEP_PUEBLO) e(`encimado con «${q.id}» (a ${(d * 18.8).toFixed(1)} km; mínimo ≈ 6 km)`); }
    puestos.push({ id, w });
  }
  return { errores, avisos };
}

/** Lo que va a data/camino.json: sin la fuente (se queda en los datos de origen). */
export const pueblosParaApp = (datos) => (datos && Array.isArray(datos.pueblos) ? datos.pueblos : []).map(({ id, nombre, estado, tipo, lat, lon }) => ({ id, nombre, estado, tipo, lat, lon }));

// --- línea de comandos
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const leer = (r) => JSON.parse(readFileSync(join(R, r), 'utf8'));
  const archivo = 'scripts/datos/camino-pueblos.json';
  if (!existsSync(join(R, archivo))) { console.log('sin pueblos'); process.exit(0); }
  const base = leer('scripts/datos/camino/base.json'), dest = existsSync(join(R, 'scripts/datos/camino-destinos/destinos.json')) ? leer('scripts/datos/camino-destinos/destinos.json') : { paradas: [] };
  const datos = leer(archivo);
  const { errores, avisos } = validarPueblos(datos, { mapa: leer('data/mapa-mexico.json'), paradas: [...base.paradas, ...dest.paradas] });
  for (const a of avisos) console.log('  ⚠ ' + a);
  for (const x of errores) console.log('  ✘ ' + x);
  console.log(`${errores.length ? '✘' : '✔'} ${archivo}: ${datos.pueblos.length} pueblos, ${errores.length} error(es), ${avisos.length} aviso(s)`);
  process.exit(errores.length ? 1 : 0);
}
