// Lógica del juego «El camino por México» (SPEC §4.10, §5, §8): movimiento con colisión, caminar solo, sellos, XP, insignias,
// accesorios y «Mi viaje». Lógica pura: sin DOM, sin WebGL y sin importar state.js; todo lo de afuera llega por parámetro
// (ganarXP, darInsignia, guardar, ahora), así se prueba en Node. Las paradas son datos (la ruta y los destinos): nada asume cuántas hay.
//
// Convenciones (SPEC §2): x al este, z al sur; rumbo 0 mira al norte (-z) y crece hacia el este.
// Guardado en S.camino = { v:1, sellos:{}, pos:null|{x,z,rumbo}, ligero:false, visto:false, intereses:[], viaje:null|{ids,intereses,zona} }.
//   sellos[id] se crea con la primera misión que se completa (para no perder el avance a medias):
//     { fecha, estrellas, misiones:{comer,palabras,visitar}, perfectas:{comer,palabras,visitar} }
//   El SELLO de pasaporte existe cuando las tres misiones están completas (ahí `fecha` deja de ser null); juego.sellos() devuelve solo esos.
import { armarViaje, distanciaKm } from './destinos.js';
import { resorteCritico } from './camara.js';
import { MISIONES, limpiarSello, limpiarViaje } from './mezcla.js'; // el guardado se limpia y se mezcla en mezcla.js (lo comparten state.js y cuenta.js)
export { MISIONES };

export const VEL = 8.0;          // u/s a pie (el país mide 160 unidades de ancho)
export const VEL_PRISA = 14.0;   // u/s al «caminar solo»
export const RADIO_PARADA = 1.0; // llegada: la postal se abre sola
export const RADIO_AVISO = 1.6;  // aviso «Entrar a …»

/** Sellos totales (de cualquier lugar) que piden los accesorios del monito. Los mismos ids que ACCESORIOS de monito.js. */
export const ACCESORIOS_SELLOS = Object.freeze({ sombrero: 3, mochila: 7, baston: 11, rebozo: 15, 'corona-flores': 20 });
/** Sellos que piden las insignias «viajero» (de cualquier lugar) y «explorador» (solo de destinos); «pasaporte» pide todos los de la ruta. */
export const INSIGNIAS_SELLOS = Object.freeze({ viajero: 5, explorador: 10 });
export const XP_ACIERTO = 3, XP_SELLO = 15;

// Peso al «caminar solo» (opcional, `fijarPeso(true)`): arranca con un resorte crítico y se frena al acercarse al emblema, en vez de ir a
// VEL_PRISA parejo y parar en seco. Apagado por defecto: sin peso el caminar solo es el de siempre (lo que las pruebas miden).
const RESP_AUTO = 0.22;       // s: tiempo aproximado en alcanzar la velocidad que toca
const FRENADO_K = 5.5;       // 1/s: a esta distancia del alto, la velocidad tope es distancia × K (se frena en los últimos ~2,5 u)
const VEL_MIN_AUTO = 1.8;    // u/s: nunca baja de aquí, así siempre llega
const SUBPASO = 0.2;         // un paso largo se parte en pedazos de esto, así nunca atraviesa un angosto de mar
const DT_MAX = 1;            // un cuadro más largo (pestaña dormida) se recorta
const ZONA_MUERTA = 0.02;    // el joystick temblando no cuenta como entrada
const LLEGADA = 0.92;        // al caminar solo se frena a este tanto del radio: junto al emblema (huella ≤ 0,85), no encima
const GUARDAR_CADA_MS = 1500;
const MAX_HUERFANOS = 100;   // sellos de ids que ya no existen en el camino que se conservan (por si vuelven en otra versión)
const AGUA_CADA_MS = 3000;
const KM_POR_UNIDAD = 19.8;  // si no hay con qué calibrar: 1 unidad del mundo = 62,5 del mapa × 316,8 m
const ACC_IDS = Object.keys(ACCESORIOS_SELLOS);

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const esObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const textos = (a, max = 12) => (Array.isArray(a) ? [...new Set(a.filter((s) => typeof s === 'string' && s))].slice(0, max) : []);
const redondear = (v) => Math.round(v * 1000) / 1000;
const seguro = (f, ...a) => { try { return f(...a); } catch { return undefined; } };
const fechaDe = (ms) => { const d = new Date(fin(ms) ? ms : Date.now()); const dd = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${dd(d.getMonth() + 1)}-${dd(d.getDate())}`; };

/* ---------- Guardado: leer lo que haya sin lanzar nunca ---------- */

const completo = (s) => !!s && MISIONES.every((m) => s.misiones?.[m] === true);
/** El sello de un id, mirando solo lo propio (un id como «constructor» no debe encontrar nada en Object.prototype). */
const deId = (sellos, id) => (Object.hasOwn(sellos, id) ? sellos[id] : undefined);

/** Deja S.camino con su forma completa conservando lo que sirva. Devuelve true si tuvo que arreglar algo (para guardar). */
function normalizar(S, conocidas, hoy) {
  const firma = (c) => { try { return JSON.stringify(c && [c.v, c.sellos, c.pos, c.ligero, c.visto, c.intereses, c.viaje]); } catch { return '?'; } };
  const antes = firma(S.camino);
  if (!esObj(S.camino)) S.camino = {};
  const c = S.camino, sellos = {};
  if (esObj(c.sellos)) {
    let sueltos = 0; // ids que no existen en el camino (de otra versión): se guardan a lo más MAX_HUERFANOS para que lo guardado no crezca sin tope
    for (const id of Object.keys(c.sellos)) {
      if (id === '__proto__') continue;
      if (conocidas.size && !conocidas.has(id) && ++sueltos > MAX_HUERFANOS) continue;
      const s = limpiarSello(c.sellos[id], hoy); if (s) sellos[id] = s;
    }
  }
  c.v = 1;
  c.sellos = sellos;
  c.pos = esObj(c.pos) && fin(c.pos.x) && fin(c.pos.z) ? { x: c.pos.x, z: c.pos.z, rumbo: num(c.pos.rumbo) } : null;
  c.ligero = c.ligero === true;
  c.visto = c.visto === true;
  c.intereses = textos(c.intereses);
  c.viaje = limpiarViaje(c.viaje, conocidas);
  return antes !== firma(c);
}

/* ---------- El juego ---------- */

/**
 * @param mundo  el mundo 3D (js/camino/mundo.js): usa mundo.paradas [{ id, x, z, radio }], mundo.terreno.{ tierra, camino } y mundo.spawn
 * @param camino data/camino.json: { ruta:[ids], paradas:[{ id, nivel, estado, lon, lat, zona, intereses, … }] }
 * @param S      el estado de la app (se guarda en S.camino)
 */
export function crearJuego(parametros) {
  let { mundo, camino, S, ganarXP = () => 0, darInsignia = () => false, guardar = () => {}, ahora = () => Date.now() } = esObj(parametros) ? parametros : {};
  if (!esObj(S)) S = {};
  const tiempo = () => { const v = seguro(ahora); return fin(v) ? v : Date.now(); };

  /* Datos: el mundo da dónde está cada parada; el camino, qué es */
  const enMundo = (Array.isArray(mundo?.paradas) ? mundo.paradas : []).filter((p) => p && typeof p.id === 'string' && fin(p.x) && fin(p.z));
  const porId = new Map(enMundo.map((p) => [p.id, p]));
  const datos = (Array.isArray(camino?.paradas) ? camino.paradas : []).filter((p) => p && typeof p.id === 'string');
  const rutaIds = Array.isArray(camino?.ruta) ? camino.ruta.filter((i) => typeof i === 'string') : datos.filter((p) => p.nivel === 'ruta').map((p) => p.id);
  const rutaSet = new Set(rutaIds);
  const conocidas = new Set([...datos.map((p) => p.id), ...porId.keys(), ...rutaIds]);
  const radioDe = (p) => (fin(p.radio) && p.radio > 0 ? p.radio : RADIO_PARADA);
  const n = enMundo.length, pid = enMundo.map((p) => p.id), px = Float64Array.from(enMundo, (p) => p.x), pz = Float64Array.from(enMundo, (p) => p.z), pr = Float64Array.from(enMundo, radioDe);

  const T = mundo?.terreno;
  const tierra = typeof T?.tierra === 'function' ? (x, z) => !!T.tierra(x, z) : () => true;

  if (normalizar(S, conocidas, fechaDe(tiempo()))) seguro(guardar);
  const cam = () => { if (!esObj(S.camino)) normalizar(S, conocidas, fechaDe(tiempo())); return S.camino; };

  /* Calibración km: la distancia real entre ciudades (lon/lat) contra su distancia en el mundo; la mediana de todos los pares */
  const kmPorUnidad = (() => {
    const q = [];
    for (let i = 0; i < datos.length; i++) for (let j = i + 1; j < datos.length; j++) {
      const a = porId.get(datos[i].id), b = porId.get(datos[j].id);
      if (!a || !b) continue;
      const dw = Math.hypot(a.x - b.x, a.z - b.z), km = distanciaKm(datos[i], datos[j]);
      if (dw >= 2 && fin(km)) q.push(km / dw);
    }
    if (!q.length) return KM_POR_UNIDAD;
    q.sort((a, b) => a - b);
    return q[q.length >> 1];
  })();

  /* Eventos */
  const oyentes = new Set();
  const emitir = (ev) => { for (const f of oyentes) seguro(f, ev); };
  const alEvento = (fn) => { if (typeof fn !== 'function') return () => {}; oyentes.add(fn); return () => oyentes.delete(fn); };

  /* Jugador */
  const jugador = { x: 0, z: 0, rumbo: 0, vel: 0, moviendo: false, enAgua: false, cruzando: false };
  let ultX = 0, ultZ = 0, ultR = 0;      // la última tierra pisada (a dónde vuelve el monito si se corta un cruce de mar)
  let auto = false, meta = null, trayecto = null;
  let peso = false; const velAuto = { x: 0, v: 0 }; // el peso del caminar solo y su velocidad (resorte)
  let ultAgua = -Infinity, aguaPrevia = false, ultGuardado = -Infinity;

  /** Un lugar junto al emblema (al borde de su huella) que sea tierra: primero al sur (la cámara lo ve de frente), luego alrededor. */
  const DIRS = [[0, 1], [0.7071, 0.7071], [-0.7071, 0.7071], [1, 0], [-1, 0], [0.7071, -0.7071], [-0.7071, -0.7071], [0, -1]];
  function lugarJunto(p) {
    const r0 = radioDe(p) * LLEGADA;
    // primero al borde de la huella; si ahí es mar (un islote), más cerca del emblema y, al final, su centro
    for (const f of [1, 0.75, 0.5, 0.25]) {
      const r = r0 * f;
      for (const [dx, dz] of DIRS) { const x = p.x + dx * r, z = p.z + dz * r; if (tierra(x, z)) return { x, z, rumbo: Math.atan2(-dx, dz) }; }
    }
    return { x: p.x, z: p.z, rumbo: 0 };
  }
  const poner = (q) => { jugador.x = ultX = q.x; jugador.z = ultZ = q.z; jugador.rumbo = ultR = q.rumbo; jugador.vel = 0; jugador.moviendo = false; jugador.enAgua = false; jugador.cruzando = false; };

  (function inicio() {
    const g = cam().pos;
    if (g && tierra(g.x, g.z)) return poner(g);
    const sp = esObj(mundo?.spawn) && fin(mundo.spawn.x) && fin(mundo.spawn.z) ? mundo.spawn : (porId.get(rutaIds[0]) || enMundo[0] || { x: 0, z: 0 });
    for (const p of enMundo) if (Math.hypot(p.x - sp.x, p.z - sp.z) < radioDe(p) * 0.5) return poner(lugarJunto(p)); // el inicio no cae dentro de un emblema
    poner({ x: sp.x, z: sp.z, rumbo: 0 });
  })();

  /* Qué parada está cerca (sin reservar memoria: se llama cada cuadro) */
  function masCerca(radioFijo) {
    let mejor = -1, md = Infinity;
    for (let i = 0; i < n; i++) {
      const dx = px[i] - jugador.x, dz = pz[i] - jugador.z, d2 = dx * dx + dz * dz, r = radioFijo || pr[i];
      if (d2 <= r * r + 1e-9 && d2 < md) { md = d2; mejor = i; }
    }
    return mejor < 0 ? null : pid[mejor];
  }
  const cerca = () => masCerca(0);
  const avisar = () => masCerca(RADIO_AVISO);

  /* Guardar la posición (aparte, con límite de frecuencia) y todo lo demás */
  function guardarPos(forzar = false) {
    const c = cam(), p = c.pos;
    const cambio = !p || Math.abs(p.x - jugador.x) > 0.01 || Math.abs(p.z - jugador.z) > 0.01 || Math.abs(p.rumbo - jugador.rumbo) > 0.05;
    if (!cambio) return false;
    const t = tiempo();
    if (t < ultGuardado) ultGuardado = -Infinity; // el reloj retrocedió (ajuste de hora): el límite empieza de nuevo
    if (!forzar && t - ultGuardado < GUARDAR_CADA_MS) return false;
    c.pos = { x: redondear(jugador.x), z: redondear(jugador.z), rumbo: redondear(jugador.rumbo) };
    ultGuardado = t;
    seguro(guardar);
    return true;
  }
  const persistir = () => { const c = cam(); c.pos = { x: redondear(jugador.x), z: redondear(jugador.z), rumbo: redondear(jugador.rumbo) }; ultGuardado = tiempo(); seguro(guardar); };

  /* ---------- Caminar solo ---------- */

  const leerPunto = (p) => {
    if (Array.isArray(p)) return fin(p[0]) && fin(p[1]) ? [p[0], p[1], p.cruce === true || p[2] === true] : null;
    return esObj(p) && fin(p.x) && fin(p.z) ? [p.x, p.z, p.cruce === true] : null;
  };

  /** Si se corta el caminar en medio del mar (un cruce), el monito vuelve a la última orilla: nunca queda atrapado. */
  function sinAuto() {
    auto = false; jugador.cruzando = false;
    if (!tierra(jugador.x, jugador.z)) { jugador.x = ultX; jugador.z = ultZ; jugador.rumbo = ultR; }
  }
  function cancelar() { sinAuto(); meta = null; trayecto = null; jugador.vel = 0; jugador.moviendo = false; }
  const caminando = () => (auto ? meta : null);
  /** Activa o apaga el peso del caminar solo (la vista lo apaga con «reducir movimiento»). */
  function fijarPeso(b) { peso = !!b; }

  function autocaminar(id) {
    const venia = auto; // si ya iba caminando solo y cambia de destino, conserva la velocidad (no se frena para volver a arrancar)
    sinAuto(); meta = null; trayecto = null;
    if (!venia) { velAuto.x = 0; velAuto.v = 0; }
    const dest = porId.get(id);
    if (!dest) { emitir({ tipo: 'sinCamino', id }); return false; }
    if (Math.hypot(dest.x - jugador.x, dest.z - jugador.z) <= radioDe(dest)) { emitir({ tipo: 'llegar', id }); return true; } // ya está ahí
    const crudo = seguro(() => T.camino(jugador.x, jugador.z, dest.x, dest.z));
    const pts = (Array.isArray(crudo) ? crudo : []).map(leerPunto).filter(Boolean);
    if (!pts.length) { emitir({ tipo: 'sinCamino', id }); return false; }
    if (Math.hypot(pts[0][0] - jugador.x, pts[0][1] - jugador.z) > 1e-4) pts.unshift([jugador.x, jugador.z, false]); // empieza donde está
    const u = pts[pts.length - 1];
    if (Math.hypot(u[0] - dest.x, u[1] - dest.z) > 1e-4) pts.push([dest.x, dest.z, false]);                       // y termina en el centro del destino
    const m = pts.length, ax = new Float64Array(m), az = new Float64Array(m), acum = new Float64Array(m), cruce = new Uint8Array(m);
    for (let i = 0; i < m; i++) {
      ax[i] = pts[i][0]; az[i] = pts[i][1]; cruce[i] = pts[i][2] ? 1 : 0;
      acum[i] = i ? acum[i - 1] + Math.hypot(ax[i] - ax[i - 1], az[i] - az[i - 1]) : 0;
    }
    trayecto = { id, n: m, ax, az, acum, cruce, total: acum[m - 1], idx: 1, cx: dest.x, cz: dest.z, alto: radioDe(dest) * LLEGADA, puntos: pts.map((q) => [q[0], q[1]]), kmX: NaN, kmZ: NaN, km: 0 };
    meta = id; auto = true;
    return true;
  }

  function llegarAMeta() {
    const id = meta;
    auto = false; meta = null; trayecto = null; jugador.cruzando = false;
    // nunca se queda en el mar (un emblema en un islote): si donde se frenó no es tierra, junto al emblema
    if (!tierra(jugador.x, jugador.z)) { const dest = porId.get(id), q = dest && lugarJunto(dest); if (q && tierra(q.x, q.z)) poner(q); else { jugador.x = ultX; jugador.z = ultZ; jugador.rumbo = ultR; } }
    guardarPos(true); // al llegar se guarda ya (el guardado periódico puede ir hasta ~1,5 s atrás: cerrar la app justo al llegar dejaba un punto del camino, a veces en el mar)
    emitir({ tipo: 'llegar', id });
  }

  /** Avanza `dt` segundos por el trayecto. Se frena al entrar al círculo de llegada (junto al emblema). */
  function pasoAuto(dt) {
    const R = trayecto;
    let vel = VEL_PRISA;
    if (peso) { // arranque y frenado suaves: la velocidad persigue un tope que baja al acercarse al alto
      const a = Math.min(R.idx, R.n - 1), falta = R.acum[R.n - 1] - R.acum[a] + Math.hypot(R.ax[a] - jugador.x, R.az[a] - jugador.z) - R.alto;
      const tope = Math.max(VEL_MIN_AUTO, Math.min(VEL_PRISA, falta * FRENADO_K));
      resorteCritico(velAuto, tope, RESP_AUTO, Math.min(dt, 0.1));
      vel = Math.min(VEL_PRISA, Math.max(VEL_MIN_AUTO * 0.5, velAuto.x));
    }
    let resto = vel * dt, recorrido = 0;
    while (resto > 1e-9 && auto) {
      const tx = R.ax[R.idx], tz = R.az[R.idx], dx = tx - jugador.x, dz = tz - jugador.z, d = Math.hypot(dx, dz);
      if (d < 1e-9) { if (++R.idx >= R.n) { llegarAMeta(); break; } continue; }
      const ux = dx / d, uz = dz / d;
      // ¿en este tramo entra al círculo de llegada? (recta contra círculo)
      const wx = jugador.x - R.cx, wz = jugador.z - R.cz, c = wx * wx + wz * wz - R.alto * R.alto, b = ux * wx + uz * wz;
      let avance = Math.min(resto, d), llega = false;
      if (c <= 0) { avance = 0; llega = true; }
      else { const disc = b * b - c; if (disc >= 0) { const s = -b - Math.sqrt(disc); if (s >= 0 && s <= avance) { avance = s; llega = true; } } }
      jugador.cruzando = !!(R.cruce[R.idx] || R.cruce[R.idx - 1]);
      jugador.x += ux * avance; jugador.z += uz * avance; jugador.rumbo = Math.atan2(ux, -uz);
      resto -= avance; recorrido += avance;
      if (llega) { llegarAMeta(); break; }
      if (avance >= d - 1e-9 && ++R.idx >= R.n) { llegarAMeta(); break; }
    }
    jugador.moviendo = recorrido > 1e-9; jugador.vel = jugador.moviendo ? (peso ? Math.max(0.3, vel / VEL_PRISA) : 1) : 0; jugador.enAgua = false; // con peso el paso sigue a la velocidad
  }

  /* ---------- Caminar a mano ---------- */

  function pasoManual(dt, ex, ez, m) {
    const ux = ex / m, uz = ez / m, largo = VEL * m * dt, pasos = Math.max(1, Math.ceil(largo / SUBPASO)), p = largo / pasos;
    let movio = false, choco = false;
    jugador.rumbo = Math.atan2(ux, -uz); // mira hacia donde empuja la persona, aunque el mar no la deje avanzar
    for (let i = 0; i < pasos; i++) {
      const x = jugador.x + ux * p, z = jugador.z + uz * p;
      if (tierra(x, z)) { jugador.x = x; jugador.z = z; movio = true; continue; }
      choco = true;
      // el paso cae al mar: desliza por la orilla, primero por el eje al que más empuja; si ninguno es tierra, se queda
      const xPrimero = Math.abs(ux) >= Math.abs(uz);
      const tx = ux !== 0 && tierra(x, jugador.z), tz = uz !== 0 && tierra(jugador.x, z);
      if (xPrimero ? tx : !tz && tx) { jugador.x = x; movio = true; }
      else if (tz) { jugador.z = z; movio = true; }
      else break; // atorado contra la orilla: los pasos que faltan darían lo mismo
    }
    jugador.moviendo = movio; jugador.vel = movio ? m : 0; jugador.enAgua = choco; jugador.cruzando = false;
    if (choco && !aguaPrevia) { const t = tiempo(); if (t - ultAgua >= AGUA_CADA_MS) { ultAgua = t; emitir({ tipo: 'agua' }); } }
  }

  /**
   * Un cuadro de juego. `entrada` ya viene en ejes de MUNDO (x este, z sur), magnitud ≤ 1; cualquier entrada a mano corta el caminar solo.
   * dt en segundos (se recorta a 1 s; un valor raro no hace nada).
   */
  function paso(dt, entrada) {
    if (!(typeof dt === 'number' && dt > 0 && fin(dt))) return;
    const t = Math.min(dt, DT_MAX);
    let ex = num(entrada?.x), ez = num(entrada?.z), m = Math.hypot(ex, ez);
    if (m > 1) { ex /= m; ez /= m; m = 1; }
    const aMano = m >= ZONA_MUERTA;
    if (aMano) { if (auto) sinAuto(); pasoManual(t, ex, ez, m); }
    else if (auto) pasoAuto(t);
    else { jugador.vel = 0; jugador.moviendo = false; jugador.enAgua = false; jugador.cruzando = false; }
    aguaPrevia = jugador.enAgua;
    if (tierra(jugador.x, jugador.z)) { ultX = jugador.x; ultZ = jugador.z; ultR = jugador.rumbo; }
    else if (!auto) { jugador.x = ultX; jugador.z = ultZ; jugador.rumbo = ultR; jugador.enAgua = true; } // red de seguridad: nunca queda en el mar
    // llegó a mano al destino que traía (la cinta de navegar ya no hace falta)
    if (meta && !auto && cerca() === meta) { const id = meta; meta = null; trayecto = null; emitir({ tipo: 'llegar', id }); }
  }

  /** «Llegar en camión»: aparece junto al emblema del destino al instante. El que llama pone el fundido. */
  function viajar(id) {
    const dest = porId.get(id);
    if (!dest) return false;
    cancelar();
    const q = lugarJunto(dest);
    if (tierra(q.x, q.z)) poner(q); // si alrededor del emblema no hay nada de tierra, se queda donde estaba (nunca en el mar)
    guardarPos(true);
    emitir({ tipo: 'llegar', id, viaje: true });
    return true;
  }

  /** La ruta por tierra al destino activo: `puntos` es el trayecto completo (no cambia mientras se camina) y `km` lo que falta desde donde está. */
  function ruta() {
    const R = trayecto;
    if (!meta || !R) return null;
    if (jugador.x !== R.kmX || jugador.z !== R.kmZ) { // solo se recalcula si se movió
      let mejor = Infinity, resto = R.total;
      for (let i = 1; i < R.n; i++) {
        const x0 = R.ax[i - 1], z0 = R.az[i - 1], sx = R.ax[i] - x0, sz = R.az[i] - z0, l2 = sx * sx + sz * sz;
        const t = l2 > 0 ? Math.max(0, Math.min(1, ((jugador.x - x0) * sx + (jugador.z - z0) * sz) / l2)) : 0;
        const d = Math.hypot(jugador.x - (x0 + sx * t), jugador.z - (z0 + sz * t));
        if (d < mejor - 1e-9) { mejor = d; resto = (R.acum[i] - R.acum[i - 1]) * (1 - t) + (R.total - R.acum[i]) + d; }
      }
      R.kmX = jugador.x; R.kmZ = jugador.z; R.km = Math.max(0, resto - R.alto) * kmPorUnidad; // hasta donde se frena (junto al emblema): al llegar faltan 0
    }
    return { id: meta, puntos: R.puntos, km: R.km };
  }

  /* ---------- Sellos, XP, insignias, accesorios ---------- */

  const tieneSello = (id) => completo(deId(cam().sellos, id));
  const copia = (s) => ({ fecha: s.fecha, estrellas: s.estrellas, misiones: { ...s.misiones } });

  /** Solo los sellos ya ganados (las tres misiones completas), con su fecha y estrellas. */
  function sellos() {
    const r = {}, S0 = cam().sellos;
    for (const id of Object.keys(S0)) if (completo(S0[id])) r[id] = copia(S0[id]);
    return r;
  }
  /** Cómo va una parada aunque aún no tenga sello: { comer, palabras, visitar, perfectas:{…}, estrellas, sello }. */
  function misiones(id) {
    const s = deId(cam().sellos, id);
    return { comer: !!s?.misiones.comer, palabras: !!s?.misiones.palabras, visitar: !!s?.misiones.visitar, perfectas: { ...(s?.perfectas || { comer: false, palabras: false, visitar: false }) }, estrellas: s?.estrellas || 0, sello: completo(s) };
  }

  let nuevosAcc = [];
  function contar() {
    const S0 = cam().sellos;
    let total = 0, enRuta = 0, enDestinos = 0, estrellas = 0;
    for (const id of conocidas) {
      const s = deId(S0, id);
      if (!s) continue;
      estrellas += s.estrellas;
      if (completo(s)) { total++; if (rutaSet.has(id)) enRuta++; else enDestinos++; }
    }
    return { total, enRuta, enDestinos, estrellas };
  }
  function progreso() {
    const c = contar();
    return { sellos: c.total, total: conocidas.size, sellosRuta: c.enRuta, totalRuta: rutaSet.size, sellosDestinos: c.enDestinos, estrellas: c.estrellas,
      accesorios: ACC_IDS.filter((a) => c.total >= ACCESORIOS_SELLOS[a]), nuevosAccesorios: nuevosAcc.slice() };
  }

  /**
   * Se terminó una misión (la persona contestó todas, equivocándose o no: se reintenta sin castigo).
   * XP: +3 por respuesta a la primera, solo la primera vez que se completa esa misión; +15 por el primer sello de la parada. Nunca se resta.
   * Estrellas de la parada = misiones sin ningún error; repetir mejora y nunca baja. `sello` es true solo la vez que se gana el sello.
   * → { sello, estrellas, xp, accesorios:[ids nuevos], insignias:[ids nuevas] }
   */
  function misionCompleta(id, mision, resultado) {
    const nada = { sello: false, estrellas: 0, xp: 0, accesorios: [], insignias: [] };
    if (!conocidas.has(id) || !MISIONES.includes(mision)) return nada;
    const total = Math.max(0, Math.min(99, Math.floor(num(resultado?.total))));
    const aciertos = Math.max(0, Math.min(total, Math.floor(num(resultado?.aciertosALaPrimera))));
    const c = cam();
    let s = deId(c.sellos, id);
    if (!s) s = c.sellos[id] = { fecha: null, estrellas: 0, misiones: { comer: false, palabras: false, visitar: false }, perfectas: { comer: false, palabras: false, visitar: false } };
    const antes = contar().total, eraSello = completo(s), primera = s.misiones[mision] !== true;
    s.misiones[mision] = true;
    if (total > 0 && aciertos === total) s.perfectas[mision] = true;
    s.estrellas = MISIONES.filter((m) => s.perfectas[m]).length;
    let xp = primera ? XP_ACIERTO * aciertos : 0;
    const nuevoSello = !eraSello && completo(s);
    if (nuevoSello) { s.fecha = fechaDe(tiempo()); xp += XP_SELLO; }
    if (xp > 0) seguro(ganarXP, xp);

    const ahoraC = contar(), accesorios = [], insignias = [];
    if (nuevoSello) {
      for (const a of ACC_IDS) if (antes < ACCESORIOS_SELLOS[a] && ahoraC.total >= ACCESORIOS_SELLOS[a]) accesorios.push(a);
      const dar = (ins) => { if (seguro(darInsignia, ins) === true) insignias.push(ins); };
      if (ahoraC.total >= INSIGNIAS_SELLOS.viajero) dar('viajero');
      if (rutaSet.size && ahoraC.enRuta >= rutaSet.size) dar('pasaporte');
      if (ahoraC.enDestinos >= INSIGNIAS_SELLOS.explorador) dar('explorador');
    }
    nuevosAcc = accesorios;
    persistir();
    if (nuevoSello) emitir({ tipo: 'sello', id, estrellas: s.estrellas });
    for (const a of accesorios) emitir({ tipo: 'accesorio', id: a });
    if (insignias.includes('pasaporte')) emitir({ tipo: 'pasaporte' });
    return { sello: nuevoSello, estrellas: s.estrellas, xp, accesorios, insignias };
  }

  /* ---------- Reto de la vista 360 (opcional: no cuenta para el sello) ---------- */

  // Lo hecho vive en S.miradas = { [id]: { fecha, perfecto } }; se limpia al leerlo (nunca crece con basura ni ids raros).
  const conReto = new Set(datos.filter((p) => esObj(p.mirador) && Array.isArray(p.mirador.reto) && p.mirador.reto.length).map((p) => p.id));
  const miradas = () => {
    if (!esObj(S.miradas)) S.miradas = {};
    const m = S.miradas;
    for (const k of Object.keys(m)) if (k === '__proto__' || !esObj(m[k]) || typeof m[k].fecha !== 'string') delete m[k];
    return m;
  };
  /** Cómo va el reto de una parada: { hay, hecho, perfecto }. */
  function reto(id) {
    const r = Object.hasOwn(miradas(), id) ? S.miradas[id] : null;
    return { hay: conReto.has(id), hecho: !!r, perfecto: !!(r && r.perfecto) };
  }
  /** Cuántos retos van hechos y cuántos hay. */
  const progresoRetos = () => ({ hechos: [...conReto].filter((id) => Object.hasOwn(miradas(), id)).length, total: conReto.size });
  /**
   * Se terminó el reto de una parada. XP: +3 por respuesta a la primera, solo la primera vez. Repetirlo puede volverlo «perfecto», nunca lo baja.
   * Insignias: «Ojo de mirador» con el primero y «Guía de monumentos» con todos. → { primera, perfecto, xp, insignias:[ids nuevas] }
   */
  function retoCompleto(id, resultado) {
    const nada = { primera: false, perfecto: false, xp: 0, insignias: [] };
    if (!conReto.has(id)) return nada;
    const total = Math.max(0, Math.min(9, Math.floor(num(resultado?.total))));
    const aciertos = Math.max(0, Math.min(total, Math.floor(num(resultado?.aciertosALaPrimera))));
    const m = miradas(), antes = Object.hasOwn(m, id) ? m[id] : null, perfecto = !!(antes && antes.perfecto) || (total > 0 && aciertos === total);
    m[id] = { fecha: antes ? antes.fecha : fechaDe(tiempo()), perfecto };
    const xp = antes ? 0 : XP_ACIERTO * aciertos;
    if (xp > 0) seguro(ganarXP, xp);
    const insignias = [], dar = (ins) => { if (seguro(darInsignia, ins) === true) insignias.push(ins); };
    dar('ojo-mirador');
    if (progresoRetos().hechos >= conReto.size) dar('guia-monumentos');
    seguro(guardar);
    return { primera: !antes, perfecto, xp, insignias };
  }

  /* ---------- Mi viaje y «siguiente» ---------- */

  /** (lon, lat) aproximadas de donde está el monito: la parada más cercana más el desplazamiento (solo sirve para decir «lo más cercano a mí»). */
  function lonLatDelJugador() {
    let mejor = null, md = Infinity;
    for (const d of datos) {
      const w = porId.get(d.id);
      if (!w || !fin(d.lon) || !fin(d.lat)) continue;
      const dd = (w.x - jugador.x) ** 2 + (w.z - jugador.z) ** 2;
      if (dd < md) { md = dd; mejor = { d, w }; }
    }
    if (!mejor) return null;
    const dx = (jugador.x - mejor.w.x) * kmPorUnidad, dz = (jugador.z - mejor.w.z) * kmPorUnidad; // km al este y al sur
    return { lat: mejor.d.lat - dz / 111.19, lon: mejor.d.lon + dx / (111.32 * Math.cos((mejor.d.lat * Math.PI) / 180)) };
  }

  let contadorArmar = 0, ultimoArmado = null, refViaje = null, congelado = null;
  const viaje = {
    /** Propone hasta `max` lugares según intereses y zona. NO lo activa. `semilla` (opcional) cambia la propuesta; `excluir` (ids) sirve para «Cambiar uno»; `desde` ({lon,lat}) para armar desde otro punto. */
    armar(opciones) {
      const { intereses = [], zona = null, max = 5, semilla, excluir = [], desde } = esObj(opciones) ? opciones : {};
      const ints = textos(intereses), z = typeof zona === 'string' && zona ? zona : null;
      ultimoArmado = { intereses: ints, zona: z };
      return armarViaje(datos, { intereses: ints, zona: z, desde: desde || lonLatDelJugador(), sellos: sellos(), max, semilla: semilla === undefined ? contadorArmar++ : semilla, excluir });
    },
    /** Guarda «Mi viaje». Ignora ids que no existen; devuelve false (y no cambia nada) si no queda ninguno. */
    activar(ids, extra) {
      const lista = [...new Set(Array.isArray(ids) ? ids.filter((i) => typeof i === 'string' && conocidas.has(i)) : [])].slice(0, 12);
      if (!lista.length) return false;
      const base = esObj(extra) ? extra : ultimoArmado || {};
      cam().viaje = { ids: lista, intereses: textos(base.intereses ?? cam().intereses), zona: typeof base.zona === 'string' && base.zona ? base.zona : null };
      persistir();
      return true;
    },
    /** Los ids de Mi viaje (lista fija: no se modifica) o null. */
    activo() {
      const v = cam().viaje;
      if (!esObj(v) || !Array.isArray(v.ids)) return null;
      if (v.ids !== refViaje) { refViaje = v.ids; congelado = Object.freeze(v.ids.filter((i) => conocidas.has(i))); }
      return congelado.length ? congelado : null;
    },
    quitar() { cam().viaje = null; refViaje = congelado = null; persistir(); },
  };

  /** Mi viaje (si hay): el primer destino sin sello; si no queda ninguno o no hay viaje, la primera parada de la ruta sin sello; si no, null. */
  function siguiente() {
    const mi = viaje.activo();
    if (mi) for (const id of mi) if (!tieneSello(id)) return id;
    for (const id of rutaIds) if (!tieneSello(id)) return id;
    return null;
  }

  return {
    jugador, paso, autocaminar, cancelar, caminando, fijarPeso, viajar, ruta, cerca, avisar, siguiente, progreso, viaje,
    misionCompleta, sellos, misiones, tieneSello, guardarPos, alEvento, kmPorUnidad, reto, retoCompleto, progresoRetos,
  };
}
