// Validador del catálogo de destinos del camino por México (SPEC §8.5). Sin dependencias.
// Uso: node scripts/validar-destinos.mjs [archivo.json]     (sin argumentos: scripts/datos/camino-destinos/destinos.json)
// Sale con código 1 si hay errores. Lo usan también test/camino-destinos-datos.test.mjs y, si se quiere, scripts/build.mjs.
// Comprueba el catálogo contra el mapa real (data/mapa-mexico.json) con la MISMA proyección que usa el mundo 3D (js/camino/geo.js).
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearProyector, estadoEn } from '../js/camino/geo.js';
import { INTERESES, ZONAS } from '../js/camino/destinos.js'; // las taxonomías viven en un solo lugar (SPEC §8.2): aquí solo se comparan

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ARCHIVO_DESTINOS = join(R, 'scripts/datos/camino-destinos/destinos.json');

/* ---------- Reglas fijas (SPEC §2, §4.8 y §8.5) ---------- */

/** Separación mínima entre cualquier par de paradas o destinos: 2,6 unidades de mundo = 2,6 / ESCALA (160/10000) = 162,5 unidades de mapa (≈ 51 km). */
export const DIST_MIN_MAPA = 162.5;
/** Unidades de mapa → km aproximados (la proyección es conforme y a esta latitud casi no deforma): 1 unidad = 1 / 0,00315626 m. */
const KM_POR_UNIDAD = 1 / 0.00315626 / 1000;
/** Dos destinos de la misma familia de emblema más cerca que esto (≈ 150 km) deben ser distintos: otra variante (SPEC §4.8). */
export const VECINO_VARIANTE = 480;
/** Una parada a menos de esto de la costa (unidades de mapa) da un aviso: el mundo la rasteriza en celdas de 0,5 unidades de mundo (≈ 31 de mapa). */
export const MARGEN_COSTA_AVISO = 4;
export const MIN_DESTINOS = 40, MAX_DESTINOS = 48, MIN_POR_ETIQUETA = 3;
export const TIPOS = ['ciudad', 'pueblo-magico', 'puerto', 'isla', 'rincon'];
/** Las 12 familias de emblema para los destinos (SPEC §4.8; las exporta js/camino/emblemas.js). */
export const FAMILIAS = ['pueblo', 'cabanas', 'playa', 'bahia', 'cenote', 'selva', 'colonial', 'isla', 'lago', 'pena', 'termal', 'sierra'];
/** Estados (ids de data/mapa-mexico.json) de cada zona: la tabla del §8.2, los 32 sin repetir. */
export const ESTADOS_POR_ZONA = {
  noroeste: ['baja-california', 'baja-california-sur', 'sonora', 'sinaloa'],
  norte: ['chihuahua', 'durango', 'coahuila', 'zacatecas'],
  noreste: ['nuevo-leon', 'tamaulipas'],
  occidente: ['jalisco', 'nayarit', 'colima', 'michoacan', 'aguascalientes'],
  centro: ['cdmx', 'estado-de-mexico', 'morelos', 'puebla', 'tlaxcala', 'hidalgo', 'queretaro', 'guanajuato', 'san-luis-potosi'],
  golfo: ['veracruz', 'tabasco'],
  'pacifico-sur': ['guerrero', 'oaxaca', 'chiapas'],
  peninsula: ['yucatan', 'campeche', 'quintana-roo'],
};
export const zonaDeEstado = (estado) => Object.keys(ESTADOS_POR_ZONA).find((z) => ESTADOS_POR_ZONA[z].includes(estado)) || null;

const CAMPOS = ['id', 'estado', 'region', 'ciudad', 'lugar', 'tipo', 'zona', 'intereses', 'lon', 'lat', 'emblema', 'granma'];
// La app es familiar (skill contenido-granma): ningún nombre de alcohol ni de marca. Se buscan al inicio de palabra, sin acentos ni mayúsculas.
const ALCOHOL = ['tequila', 'mezcal', 'cerveza', 'cerveceria', 'beer', 'vino', 'vinedo', 'vinicola', 'winery', 'wine', 'pulque', 'licor', 'liquor', 'whisky', 'vodka', 'brandy', 'sotol', 'bacanora', 'raicilla', 'cantina', 'brindis', 'borrach', 'cheve', 'chela', 'michelada', 'margarita', 'tabentun', 'xtabentun', 'destileria', 'parras', 'valle de guadalupe'];
const ALCOHOL_EXACTO = ['ron']; // «ron» solo como palabra entera (no «Ronda»)
const MARCAS = ['coca-cola', 'coca cola', 'pepsi', 'oxxo', 'walmart', 'starbucks', 'mcdonald', 'burger king', 'kfc', 'uber', 'netflix', 'disney', 'instagram', 'facebook', 'tiktok', 'whatsapp', 'google', 'apple', 'nike', 'adidas', 'bimbo', 'sabritas', 'volaris', 'aeromexico', 'tripadvisor', 'airbnb', 'hilton', 'marriott', 'sheraton', 'hyatt', 'club med', 'six flags'];

const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const esc = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const coma = (n, d = 1) => n.toFixed(d).replace('.', ',');
const esObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const esTexto = (s, max = 80) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
const dosDecimales = (x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Carga lo que el validador necesita del repo: el mapa, la base de la ruta y el proyector. */
export function cargarContexto() {
  const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
  const base = JSON.parse(readFileSync(join(R, 'scripts/datos/camino/base.json'), 'utf8'));
  return { mapa, base };
}

/** Lee el catálogo de un archivo JSON (lanza si no existe o no es JSON). */
export function leerCatalogo(archivo = ARCHIVO_DESTINOS) {
  return JSON.parse(readFileSync(archivo, 'utf8'));
}

/**
 * Valida el catálogo completo (SPEC §8.5). Devuelve { errores:[], avisos:[], resumen }.
 * Nunca lanza por datos malos: todo lo que encuentra va a `errores` con el id del lugar para saber dónde mirar.
 */
export function validarDestinos(catalogo, ctx = cargarContexto()) {
  const errores = [], avisos = [];
  const err = (m) => errores.push(m), av = (m) => avisos.push(m);
  const { mapa, base } = ctx;
  const resumen = { destinos: 0, porZona: {}, porInteres: {}, porTipo: {}, porFamilia: {}, distMinMapa: null };
  if (!esObj(catalogo)) { err('El catálogo debe ser un objeto { fmt, nota, intereses, zonas, principales, paradas }'); return { errores, avisos, resumen }; }

  const proyectar = crearProyector(mapa.proy);
  const estados = new Map(mapa.estados.map((e) => [e.id, e]));
  const rutaIds = Array.isArray(base.ruta) ? base.ruta : base.paradas.map((p) => p.id);
  const baseDe = new Map(base.paradas.map((p) => [p.id, p]));
  const zonaIds = ZONAS.map((z) => z.id), interesIds = INTERESES.map((i) => i.id);

  // Cabecera
  if (catalogo.fmt !== 1) err('fmt debe ser 1');
  if (!esTexto(catalogo.nota, 2000)) err('nota: texto corto que explica de dónde salen los datos');
  if (!iguales(catalogo.intereses, INTERESES)) err('intereses: deben ser EXACTAMENTE los del §8.2 (los mismos de js/camino/destinos.js: id, es, en y emoji, en ese orden)');
  if (!iguales(catalogo.zonas, ZONAS)) err('zonas: deben ser EXACTAMENTE las del §8.2 (las mismas de js/camino/destinos.js: id, es y en, en ese orden)');
  // La tabla de estados por zona tiene que cubrir los 32 estados del mapa, sin repetir (si no, «zona coherente» no significa nada)
  const todosEstados = Object.values(ESTADOS_POR_ZONA).flat();
  if (new Set(todosEstados).size !== todosEstados.length || todosEstados.length !== estados.size || todosEstados.some((e) => !estados.has(e))) err('tabla estado→zona: no coincide con los estados de data/mapa-mexico.json');

  /* ---------- Los destinos ---------- */
  const lista = Array.isArray(catalogo.paradas) ? catalogo.paradas : null;
  if (!lista) { err('paradas: debe ser una lista de destinos'); return { errores, avisos, resumen }; }
  resumen.destinos = lista.length;
  if (lista.length < MIN_DESTINOS || lista.length > MAX_DESTINOS) err(`paradas: debe haber entre ${MIN_DESTINOS} y ${MAX_DESTINOS} destinos (hay ${lista.length})`);

  const vistos = new Set(), puntos = []; // puntos: todos los lugares con posición válida (ruta + destinos), para las distancias
  for (const p of lista) {
    const id = esObj(p) && typeof p.id === 'string' ? p.id : '(sin id)';
    const e = (m) => err(`${id}: ${m}`), a = (m) => av(`${id}: ${m}`);
    if (!esObj(p)) { err(`${id}: cada destino debe ser un objeto`); continue; }
    for (const k of Object.keys(p)) if (!CAMPOS.includes(k)) e(`campo que no existe en el esquema: «${k}»`);
    for (const k of CAMPOS) if (!(k in p)) e(`falta el campo «${k}»`);

    // id
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || id.length > 40) e('id: minúsculas, números y guiones, sin acentos (máx. 40)');
    if (vistos.has(id)) e('id repetido'); vistos.add(id);
    if (rutaIds.includes(id)) e('id igual al de una parada de la ruta');

    // estado y zona
    if (!estados.has(p.estado)) e(`estado «${p.estado}» no existe en data/mapa-mexico.json`);
    if (p.region !== null) e('region debe ser null (las recetas por región solo las tienen las paradas de la ruta)');
    if (!ZONAS.some((z) => z.id === p.zona)) e(`zona «${p.zona}» no es una de: ${zonaIds.join(', ')}`);
    else if (estados.has(p.estado) && p.zona !== zonaDeEstado(p.estado)) e(`zona «${p.zona}» no corresponde a ${p.estado} (le toca «${zonaDeEstado(p.estado)}», tabla del §8.2)`);

    // textos
    if (!esTexto(p.ciudad, 60)) e('ciudad: el nombre como se escribe (máx. 60)');
    if (!esObj(p.lugar) || !esTexto(p.lugar.es, 60) || !esTexto(p.lugar.en, 60)) e('lugar: { es, en } con el estado');
    else if (estados.has(p.estado)) {
      const n = estados.get(p.estado).nombre;
      if (!norm(p.lugar.es).includes(norm(n.es)) || !norm(p.lugar.en).includes(norm(n.en))) e(`lugar: debe traer el nombre del estado («${n.es}» / «${n.en}»)`);
    }
    if (!TIPOS.includes(p.tipo)) e(`tipo «${p.tipo}» no es uno de: ${TIPOS.join(', ')}`);

    // intereses
    if (!Array.isArray(p.intereses) || p.intereses.length < 1 || p.intereses.length > 3) e('intereses: de 1 a 3 (el principal primero)');
    else {
      for (const i of p.intereses) if (!interesIds.includes(i)) e(`interés «${i}» no es uno de: ${interesIds.join(', ')}`);
      if (new Set(p.intereses).size !== p.intereses.length) e('intereses repetidos');
    }

    // emblema
    if (!esObj(p.emblema)) e('emblema: { familia, variante }');
    else {
      if (!FAMILIAS.includes(p.emblema.familia)) e(`emblema.familia «${p.emblema.familia}» no es una de: ${FAMILIAS.join(', ')}`);
      if (!Number.isInteger(p.emblema.variante) || p.emblema.variante < 0 || p.emblema.variante > 3) e('emblema.variante: entero de 0 a 3');
      for (const k of Object.keys(p.emblema)) if (k !== 'familia' && k !== 'variante') e(`emblema: campo que no existe «${k}»`);
    }
    if (!Array.isArray(p.granma) || p.granma.some((x) => typeof x !== 'string')) e('granma: lista (puede ir vacía) de ids de la Historia 4');

    // nombres sin alcohol ni marcas
    const nombres = norm([p.ciudad, p.lugar && p.lugar.es, p.lugar && p.lugar.en, id].join(' | '));
    for (const w of ALCOHOL) if (new RegExp(`(^|[^a-z])${esc(w)}`).test(nombres)) e(`nada de alcohol en los nombres (app para toda la familia): «${w}»`);
    for (const w of ALCOHOL_EXACTO) if (new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(nombres)) e(`nada de alcohol en los nombres (app para toda la familia): «${w}»`);
    for (const w of MARCAS) if (new RegExp(`(^|[^a-z])${esc(w)}`).test(nombres)) e(`nada de marcas comerciales en los nombres: «${w}»`);

    // posición: dentro de SU estado (y por tanto en tierra)
    if (!Number.isFinite(p.lon) || !Number.isFinite(p.lat)) { e('lon y lat deben ser números'); continue; }
    if (p.lon < -119 || p.lon > -86 || p.lat < 14 || p.lat > 33) e(`lon/lat (${p.lon}, ${p.lat}) fuera de México`);
    if (!dosDecimales(p.lon) || !dosDecimales(p.lat)) e('lon y lat con 2 decimales como máximo');
    const [x, y] = proyectar(p.lon, p.lat);
    const donde = estadoEn(mapa, x, y);
    if (!donde) e(`el punto (${p.lon}, ${p.lat}) cae al mar: muévelo unas centésimas hacia adentro y anótalo`);
    else if (donde.id !== p.estado) e(`el punto (${p.lon}, ${p.lat}) cae en ${donde.id}, no en ${p.estado}`);
    else {
      // Aviso (no error): pegado a la costa, el mundo 3D lo puede dejar en una celda de mar al rasterizar
      let pegado = false;
      for (let r = 1; r <= MARGEN_COSTA_AVISO && !pegado; r++) for (let g = 0; g < 360 && !pegado; g += 30) if (!estadoEn(mapa, x + r * Math.cos((g * Math.PI) / 180), y + r * Math.sin((g * Math.PI) / 180))) pegado = true;
      if (pegado) a(`a menos de ${MARGEN_COSTA_AVISO} unidades de mapa de la costa: el mundo debe acercarlo a tierra firme al rasterizar`);
    }
    puntos.push({ id, nivel: 'destino', x, y, p });
  }

  // La ruta también ocupa lugar: sus 20 paradas cuentan para la separación
  for (const id of rutaIds) { const b = baseDe.get(id); if (b) { const [x, y] = proyectar(b.lon, b.lat); puntos.push({ id, nivel: 'ruta', x, y }); } }

  /* ---------- Separación mínima entre cualquier par (ruta incluida) ---------- */
  let minDist = Infinity;
  for (let i = 0; i < puntos.length; i++) for (let j = i + 1; j < puntos.length; j++) {
    const A = puntos[i], B = puntos[j];
    if (A.nivel === 'ruta' && B.nivel === 'ruta') continue; // la ruta ya viene validada por validar-camino
    if (A.id === B.id) continue;
    const d = Math.hypot(A.x - B.x, A.y - B.y);
    if (d < minDist) minDist = d;
    if (d < DIST_MIN_MAPA) err(`${A.id} y ${B.id}: a ${coma(d)} unidades de mapa (≈ ${Math.round(d * KM_POR_UNIDAD)} km); el mínimo es ${coma(DIST_MIN_MAPA)} (2,6 unidades de mundo): quita o mueve uno`);
  }
  resumen.distMinMapa = Number.isFinite(minDist) ? Math.round(minDist * 10) / 10 : null;

  /* ---------- Vecinos de la misma familia: otra variante ---------- */
  const conEmblema = puntos.filter((q) => q.p && esObj(q.p.emblema) && FAMILIAS.includes(q.p.emblema.familia));
  for (let i = 0; i < conEmblema.length; i++) for (let j = i + 1; j < conEmblema.length; j++) {
    const A = conEmblema[i], B = conEmblema[j];
    if (A.p.emblema.familia !== B.p.emblema.familia || A.p.emblema.variante !== B.p.emblema.variante) continue;
    if (Math.hypot(A.x - B.x, A.y - B.y) < VECINO_VARIANTE) err(`${A.id} y ${B.id}: vecinos con el mismo emblema (${A.p.emblema.familia}, variante ${A.p.emblema.variante}); cambia la variante de uno para que no se vean iguales`);
  }

  /* ---------- Las 20 paradas de la ruta: zona e intereses ---------- */
  const principales = catalogo.principales;
  const zonaDe = new Map(), interesesDe = new Map(); // lugar → datos, para contar la cobertura
  if (!esObj(principales)) err('principales: { <idRuta>: { zona, intereses } } para cada parada de la ruta');
  else {
    for (const id of rutaIds) {
      const q = principales[id], e = (m) => err(`principales.${id}: ${m}`);
      if (!esObj(q)) { e('falta (zona e intereses de esta parada de la ruta)'); continue; }
      const estadoRuta = baseDe.get(id) && baseDe.get(id).estado;
      if (!ZONAS.some((z) => z.id === q.zona)) e(`zona «${q.zona}» no es una de: ${zonaIds.join(', ')}`);
      else if (estadoRuta && q.zona !== zonaDeEstado(estadoRuta)) e(`zona «${q.zona}» no corresponde a ${estadoRuta} (le toca «${zonaDeEstado(estadoRuta)}»)`);
      if (!Array.isArray(q.intereses) || q.intereses.length < 1 || q.intereses.length > 3) e('intereses: de 1 a 3');
      else {
        for (const i of q.intereses) if (!interesIds.includes(i)) e(`interés «${i}» no es uno de: ${interesIds.join(', ')}`);
        if (new Set(q.intereses).size !== q.intereses.length) e('intereses repetidos');
      }
      for (const k of Object.keys(q)) if (k !== 'zona' && k !== 'intereses') e(`campo que no existe: «${k}»`);
      zonaDe.set(id, q.zona); interesesDe.set(id, Array.isArray(q.intereses) ? q.intereses : []);
    }
    for (const k of Object.keys(principales)) if (!rutaIds.includes(k)) err(`principales.${k}: no es una parada de la ruta`);
  }
  for (const p of lista) if (esObj(p)) { zonaDe.set(p.id, p.zona); interesesDe.set(p.id, Array.isArray(p.intereses) ? p.intereses : []); }

  /* ---------- Cobertura: cada interés y cada zona con al menos 3 lugares (ruta + destinos) ---------- */
  for (const z of zonaIds) { const n = [...zonaDe.values()].filter((x) => x === z).length; resumen.porZona[z] = n; if (n < MIN_POR_ETIQUETA) err(`la zona «${z}» tiene ${n} lugares (ruta + destinos); necesita al menos ${MIN_POR_ETIQUETA}`); }
  for (const i of interesIds) { const n = [...interesesDe.values()].filter((x) => x.includes(i)).length; resumen.porInteres[i] = n; if (n < MIN_POR_ETIQUETA) err(`el interés «${i}» tiene ${n} lugares (ruta + destinos); necesita al menos ${MIN_POR_ETIQUETA}`); }
  for (const p of lista) if (esObj(p)) {
    resumen.porTipo[p.tipo] = (resumen.porTipo[p.tipo] || 0) + 1;
    if (esObj(p.emblema)) resumen.porFamilia[p.emblema.familia] = (resumen.porFamilia[p.emblema.familia] || 0) + 1;
  }

  /* ---------- Mazamitla: el primero que pidió el dueño ---------- */
  const maza = lista.find((p) => esObj(p) && p.id === 'mazamitla');
  if (!maza) err('mazamitla: tiene que estar (Mazamitla, Jalisco, Pueblo Mágico de cabañas entre pinos)');
  else {
    if (maza.estado !== 'jalisco') err('mazamitla: el estado es jalisco');
    if (maza.tipo !== 'pueblo-magico') err('mazamitla: el tipo es pueblo-magico');
    if (!esObj(maza.emblema) || maza.emblema.familia !== 'cabanas') err('mazamitla: el emblema es la familia «cabanas»');
  }

  return { errores, avisos, resumen };
}

/* ---------- Línea de comandos ---------- */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const archivo = process.argv[2] ? resolve(process.argv[2]) : ARCHIVO_DESTINOS;
  let catalogo;
  try { catalogo = leerCatalogo(archivo); } catch (x) { console.log(`✘ ${archivo}: no se pudo leer (${x.message})`); process.exit(1); }
  const { errores, avisos, resumen } = validarDestinos(catalogo);
  console.log(`${errores.length ? '✘' : '✔'} ${archivo}: ${resumen.destinos} destinos, ${errores.length} error(es), ${avisos.length} aviso(s)`);
  for (const x of errores) console.log('   ✘ ' + x);
  for (const x of avisos) console.log('   ⚠ ' + x);
  console.log('   por zona (ruta + destinos): ' + Object.entries(resumen.porZona).map(([k, v]) => `${k} ${v}`).join(' · '));
  console.log('   por interés (ruta + destinos): ' + Object.entries(resumen.porInteres).map(([k, v]) => `${k} ${v}`).join(' · '));
  console.log('   por tipo: ' + Object.entries(resumen.porTipo).map(([k, v]) => `${k} ${v}`).join(' · '));
  console.log('   por familia de emblema: ' + Object.entries(resumen.porFamilia).map(([k, v]) => `${k} ${v}`).join(' · '));
  if (resumen.distMinMapa !== null) console.log(`   distancia mínima entre lugares: ${coma(resumen.distMinMapa)} unidades de mapa (mínimo ${coma(DIST_MIN_MAPA)})`);
  process.exit(errores.length ? 1 : 0);
}
