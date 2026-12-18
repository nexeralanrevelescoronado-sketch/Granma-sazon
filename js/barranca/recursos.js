// Barranca de Huentitán: carga en segundo plano de las piezas CC0 de Poly Haven (cielo, texturas PBR y modelos glTF reducidos).
// Los archivos viven en el mismo sitio (`assets/barranca/`, ver su README.md y LICENCIAS.md): nunca se pide nada a Poly Haven.
//
// IDEA: la escena sale de inmediato con lo dibujado con código; esto la mejora si llega. Por eso `cargarRecursos`:
//   - NUNCA rechaza: cada pieza se carga por su lado y lo que falle queda en `faltan` con UN solo console.info por pieza;
//   - con ahorro de datos (`navigator.connection.saveData`) no baja nada y devuelve todo vacío;
//   - es inyectable (`cargar`, `decodificar`) para probarlo en Node sin red ni navegador.
//
// Devuelve { cielo: { imagen, escala, sh } | null,
//            texturas: { [idMaterial]: { albedo, normal, rugosidad, metros } },
//            modelos: { [tipo]: { malla, imagen } | null },
//            faltan: [nombres] }
//   `texturas` se arma con `manifiesto.materiales` (nombre de MAT → nombre de textura); varios materiales pueden compartir la misma
//   textura (OXIDO y METAL) y entonces comparten los mismos objetos de imagen: el motor los sube una sola vez.
//   `modelos[tipo].imagen` es la imagen decodificada del color base (o null si el GLB no trae una).
//   Los nombres de `faltan` son «manifiesto», «cielo», «textura:<nombre>[:normal|:rugosidad]» y «modelo:<tipo>[:textura]».
import { MAT } from './material.js';
import { leerGlb, aMalla } from './gltf.js';

const TIEMPO_MAX_MS = 25000;                       // una pieza que no contesta en este tiempo se da por faltante
const SIN_CONVERTIR = Object.freeze({ colorSpaceConversion: 'none', premultiplyAlpha: 'none' });   // normales y rugosidad: datos, no color

const esObj = (x) => x !== null && typeof x === 'object';
const textoDe = (e) => { try { return e && e.message ? String(e.message) : String(e); } catch (x) { return 'error'; } };

/** ¿La persona pidió ahorrar datos? (Chrome y Android; en los demás navegadores no existe y se baja normal.) */
export function ahorroDeDatos() {
  try {
    const n = typeof navigator !== 'undefined' ? navigator : null;
    const c = n && (n.connection || n.mozConnection || n.webkitConnection);
    return !!(c && c.saveData === true);
  } catch (e) { return false; }
}

const decodificarPorOmision = (blob, opciones) => createImageBitmap(blob, opciones);

/** Una promesa con tope de tiempo (limpia su temporizador para no dejar nada vivo). */
function conTiempo(promesa, ms, que) {
  let t = null;
  const limite = new Promise((_, rechazar) => { t = setTimeout(() => rechazar(new Error(`${que}: tardó más de ${Math.round(ms / 1000)} s`)), ms); });
  return Promise.race([Promise.resolve(promesa), limite]).finally(() => clearTimeout(t));
}

/**
 * Carga todo lo que haya en `base`. Opciones:
 *   base        carpeta de los archivos (con diagonal final). Por omisión 'assets/barranca/'.
 *   cargar      (url) → Promesa de algo con ok/json()/blob()/arrayBuffer() como fetch. Por omisión fetch.
 *   decodificar (blob, opciones?) → Promesa de la imagen decodificada. Por omisión createImageBitmap.
 *   saveData    fuerza el ahorro de datos (para pruebas); por omisión lo lee del navegador.
 *   alPieza     (tipo, nombre, datos) se llama cuando llega cada pieza, para subirla al motor sin esperar a las demás.
 *   tiempoMs    tope por archivo.
 */
export async function cargarRecursos({ base = 'assets/barranca/', cargar = null, decodificar = decodificarPorOmision, saveData = null, alPieza = null, tiempoMs = TIEMPO_MAX_MS } = {}) {
  const sal = { cielo: null, texturas: {}, modelos: {}, faltan: [] };
  try {
    if (saveData === null ? ahorroDeDatos() : saveData) return sal;
    const traer = typeof cargar === 'function' ? cargar : (typeof fetch === 'function' ? (u) => fetch(u) : null);
    if (!traer) { avisar(sal, 'manifiesto', 'este navegador no puede pedir archivos'); return sal; }
    const dec = typeof decodificar === 'function' ? decodificar : decodificarPorOmision;
    const dir = String(base).endsWith('/') || base === '' ? String(base) : `${base}/`;
    const avisa = (tipo, nombre, datos) => { if (typeof alPieza === 'function') { try { alPieza(tipo, nombre, datos); } catch (e) { /* un aviso que falla no tumba la carga */ } } };

    // --- helpers de red: cada uno lanza si algo sale mal; quien lo llama decide a qué pieza culpar
    const pedir = async (ruta) => {
      const r = await conTiempo(traer(dir + ruta), tiempoMs, ruta);
      if (!r || r.ok === false) throw new Error(`${ruta}: no se pudo descargar${r && r.status ? ` (${r.status})` : ''}`);
      return r;
    };
    const imagen = async (ruta, opciones) => {
      const r = await pedir(ruta);
      const blob = await conTiempo(r.blob(), tiempoMs, ruta);
      return conTiempo(dec(blob, opciones), tiempoMs, `${ruta} (decodificar)`);
    };

    // --- manifiesto: sin él no hay nada que cargar
    let man = null;
    try {
      man = await (await pedir('manifiesto.json')).json();
      if (!esObj(man) || man.fmt !== 1) throw new Error('manifiesto.json: formato no reconocido');
    } catch (e) { avisar(sal, 'manifiesto', textoDe(e)); return sal; }

    // --- cada pieza por su lado, en paralelo
    const trabajos = [];

    if (esObj(man.cielo) && typeof man.cielo.archivo === 'string') {
      trabajos.push((async () => {
        try {
          const c = man.cielo, img = await imagen(c.archivo);
          const sh = Array.isArray(c.sh) && c.sh.length === 27 && c.sh.every(Number.isFinite) ? c.sh.slice() : null;
          const escala = Number.isFinite(c.escala) && c.escala > 0 ? c.escala : 1;
          sal.cielo = { imagen: img, escala, sh };
          avisa('cielo', 'cielo', sal.cielo);
        } catch (e) { avisar(sal, 'cielo', textoDe(e)); }
      })());
    }

    const texs = esObj(man.texturas) ? man.texturas : {}, mats = esObj(man.materiales) ? man.materiales : {};
    const hechas = {};                                                  // nombre de textura → { albedo, normal, rugosidad, metros } | null
    const usadas = new Set(Object.values(mats).filter((x) => typeof x === 'string'));
    for (const nombre of Object.keys(texs)) {
      const t = texs[nombre];
      if (!usadas.has(nombre) || !esObj(t) || typeof t.albedo !== 'string') continue;   // lo que ningún material usa no se baja
      trabajos.push((async () => {
        const [a, n, r] = await Promise.all([
          imagen(t.albedo).catch((e) => { avisar(sal, `textura:${nombre}`, textoDe(e)); return null; }),
          typeof t.normal === 'string' ? imagen(t.normal, SIN_CONVERTIR).catch((e) => { avisar(sal, `textura:${nombre}:normal`, textoDe(e)); return null; }) : null,
          typeof t.rugosidad === 'string' ? imagen(t.rugosidad, SIN_CONVERTIR).catch((e) => { avisar(sal, `textura:${nombre}:rugosidad`, textoDe(e)); return null; }) : null,
        ]);
        if (!a) { hechas[nombre] = null; return; }                       // sin albedo la textura no sirve: queda el dibujo con código
        const metros = Number.isFinite(t.metros) && t.metros > 0 ? t.metros : 1;
        hechas[nombre] = { albedo: a, normal: n, rugosidad: r, metros };
      })());
    }

    const mods = esObj(man.modelos) ? man.modelos : {};
    for (const tipo of Object.keys(mods)) {
      const m = mods[tipo];
      sal.modelos[tipo] = null;
      if (!esObj(m) || typeof m.archivo !== 'string') continue;
      trabajos.push((async () => {
        let malla = null, glb = null;
        try {
          const r = await pedir(m.archivo);
          glb = leerGlb(await conTiempo(r.arrayBuffer(), tiempoMs, m.archivo));
          malla = aMalla(glb, { alto: m.alto });
        } catch (e) { avisar(sal, `modelo:${tipo}`, textoDe(e)); return; }
        let img = null;
        if (glb.imagen) {
          try {
            const blob = new Blob([glb.imagen.bytes], { type: glb.imagen.mime });
            img = await conTiempo(dec(blob), tiempoMs, `${m.archivo} (textura)`);
          } catch (e) { avisar(sal, `modelo:${tipo}:textura`, textoDe(e)); }
        }
        sal.modelos[tipo] = { malla, imagen: img };
        avisa('modelo', tipo, sal.modelos[tipo]);
      })());
    }

    await Promise.all(trabajos);                                        // ninguna rechaza: todas atrapan lo suyo

    for (const nombreMat of Object.keys(mats)) {                        // nombre de material → id numérico con la textura que le toca
      const id = MAT[nombreMat], h = hechas[mats[nombreMat]];
      if (id === undefined || !h) continue;
      sal.texturas[id] = h;
    }
    if (Object.keys(sal.texturas).length) avisa('texturas', 'texturas', sal.texturas);
  } catch (e) {
    avisar(sal, 'manifiesto', textoDe(e));                              // por si algo no previsto escapa: nunca se rechaza
  }
  return sal;
}

/** Anota la pieza faltante y deja UN console.info discreto. */
function avisar(sal, nombre, motivo) {
  if (!sal.faltan.includes(nombre)) {
    sal.faltan.push(nombre);
    try { console.info(`barranca: pieza «${nombre}» no disponible (${motivo}); se queda lo dibujado con código`); } catch (e) { /* sin consola */ }
  }
}
