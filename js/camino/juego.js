// Lógica del juego «El camino por México» (SPEC §4.10, §5, §8): movimiento con colisión, caminar solo, sellos, XP, insignias,
// accesorios y «Mi viaje». Lógica pura: sin DOM, sin WebGL y sin importar state.js; todo lo de afuera llega por parámetro
// (ganarXP, darInsignia, guardar, ahora), así se prueba en Node. Las paradas son datos (la ruta y los destinos): nada asume cuántas hay.
//
// Convenciones (SPEC §2): x al este, z al sur; rumbo 0 mira al norte (-z) y crece hacia el este.
// Guardado en S.camino = { v:1, sellos:{}, pos:null|{x,z,rumbo}, ligero:false, visto:false, intereses:[], viaje:null|{ids,intereses,zona} }
//   y, solo cuando la persona los usa (SPEC §14, solo en el teléfono: js/cuenta.js los quita antes de subir): viajero:'excursionista'|'monito'
//   (de fábrica la excursionista, así que sin la llave) y vehiculos:{ en:null|'carro'|'moto', carro:null|{x,z,rumbo}, moto:null|{x,z,rumbo} }.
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

// Modos de viaje (SPEC §14): a pie, trotando, en carro o en moto. `vel` en u/s.
export const VEL_TROTE = 12.0, VEL_CARRO = 22.0, VEL_MOTO = 20.0;
export const MODOS = Object.freeze({ pie: Object.freeze({ vel: VEL }), trote: Object.freeze({ vel: VEL_TROTE }), carro: Object.freeze({ vel: VEL_CARRO }), moto: Object.freeze({ vel: VEL_MOTO }) });
export const RADIO_SUBIR = 2.2;  // a esta distancia (u) del vehículo estacionado se puede subir
export const GIRO_CARRO = 3.2, GIRO_MOTO = 4.2; // tope de giro del rumbo en vehículo (rad/s), con peso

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
const RESP_VEH = { carro: 0.45, moto: 0.35 };   // s: tiempo aproximado del resorte de la velocidad en vehículo (con peso)
const GIROS = { carro: GIRO_CARRO, moto: GIRO_MOTO };
const SEPARACION = { carro: 0.9, moto: 0.65 };  // u: de la persona al centro del vehículo estacionado (al bajar por la puerta izquierda)
const MEDIO_LARGO = { carro: 1.3, moto: 0.6 };  // u: del centro a la punta del vehículo (para que estacionado nunca quede con una punta en el mar)
const DIST_TRAER = { carro: 1.9, moto: 1.4 };   // u: a qué distancia de la persona se estaciona «Traer mi carro/moto»
const SUAVE_GIRO = 0.1;                         // s: suavizado de jugador.giro
const TAU = Math.PI * 2;
const envolver = (a) => a - TAU * Math.floor((a + Math.PI) / TAU); // un ángulo a (−π, π]
const TIPOS_VEH = ['carro', 'moto'];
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
function normalizar(S, conocidas, hoy, tierra = () => true) {
  const firma = (c) => { try { return JSON.stringify(c && [c.v, c.sellos, c.pos, c.ligero, c.visto, c.intereses, c.viaje, c.viajero, c.vehiculos]); } catch { return '?'; } };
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
  // lo del SPEC §14 solo existe si es válido (de fábrica no hay llave, así el guardado de siempre queda igual)
  if (c.viajero !== 'excursionista' && c.viajero !== 'monito') delete c.viajero;
  const vh = limpiarVehiculos(c.vehiculos, tierra);
  if (vh) c.vehiculos = vh; else delete c.vehiculos;
  return antes !== firma(c);
}

/** Los vehículos guardados: solo posiciones numéricas que caen en tierra (si no, null). Devuelve null si no queda ninguno. */
function limpiarVehiculos(v, tierra) {
  if (!esObj(v)) return null;
  const propio = (k) => (Object.hasOwn(v, k) ? v[k] : null);
  const pos = (p) => (esObj(p) && typeof p.x === 'number' && fin(p.x) && typeof p.z === 'number' && fin(p.z) && tierra(p.x, p.z)
    ? { x: redondear(p.x), z: redondear(p.z), rumbo: redondear(envolver(num(p.rumbo))) } : null);
  const carro = pos(propio('carro')), moto = pos(propio('moto'));
  if (!carro && !moto) return null;
  const en = propio('en');
  return { en: (en === 'carro' && carro) || (en === 'moto' && moto) ? en : null, carro, moto };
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

  if (normalizar(S, conocidas, fechaDe(tiempo()), tierra)) seguro(guardar);
  const cam = () => { if (!esObj(S.camino)) normalizar(S, conocidas, fechaDe(tiempo()), tierra); return S.camino; };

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
  // `vel` es la fracción (0 a 1) de la velocidad máxima del modo en que va; `modo` 'pie' | 'carro' | 'moto'; `trota` solo a pie; `giro` es la velocidad
  // angular del rumbo (rad/s, suavizada y con tope) para que la escena incline la moto; a pie siempre 0.
  const jugador = { x: 0, z: 0, rumbo: 0, vel: 0, moviendo: false, enAgua: false, cruzando: false, modo: 'pie', trota: false, giro: 0 };
  let ultX = 0, ultZ = 0, ultR = 0;      // la última tierra pisada (a dónde vuelve el monito si se corta un cruce de mar)
  let auto = false, meta = null, trayecto = null;
  let peso = false; const velAuto = { x: 0, v: 0 }; // el peso del caminar solo y su velocidad (resorte)
  const veh = { en: null, carro: null, moto: null }; // vehículos { x, z, rumbo } (objetos estables); el que se maneja sigue a la persona
  const vv = { x: 0, v: 0 };                         // velocidad (u/s) del vehículo que se maneja, con su resorte (con peso)
  const vistaVeh = { en: null, carro: null, moto: null };
  let movioU = false, chocoU = false;                // resultado de avanzar()
  const colocarVeh = (t, x, z, rumbo) => { const q = veh[t] || (veh[t] = { x: 0, z: 0, rumbo: 0 }); q.x = x; q.z = z; q.rumbo = rumbo; return q; };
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
  const poner = (q) => { jugador.x = ultX = q.x; jugador.z = ultZ = q.z; jugador.rumbo = ultR = q.rumbo; jugador.vel = 0; jugador.moviendo = false; jugador.enAgua = false; jugador.cruzando = false; jugador.giro = 0; vv.x = vv.v = 0; };

  (function inicio() {
    const gv = cam().vehiculos; // ya limpio por normalizar(): solo posiciones en tierra y `en` solo si ese vehículo existe
    if (gv) { for (const t of TIPOS_VEH) if (gv[t]) colocarVeh(t, gv[t].x, gv[t].z, gv[t].rumbo); if (gv.en) { veh.en = gv.en; poner(veh[gv.en]); jugador.modo = gv.en; return; } }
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
    volcarVeh();
    ultGuardado = t;
    seguro(guardar);
    return true;
  }
  const persistir = () => { const c = cam(); c.pos = { x: redondear(jugador.x), z: redondear(jugador.z), rumbo: redondear(jugador.rumbo) }; volcarVeh(); ultGuardado = tiempo(); seguro(guardar); };
  /** Anota en S.camino.vehiculos dónde están el carro y la moto (el que se maneja, donde va la persona). Sin ninguno puesto, no hay llave. */
  function volcarVeh() {
    const c = cam();
    if (veh.en) colocarVeh(veh.en, jugador.x, jugador.z, jugador.rumbo);
    if (!veh.carro && !veh.moto) { delete c.vehiculos; return; }
    const r = (q) => (q ? { x: redondear(q.x), z: redondear(q.z), rumbo: redondear(q.rumbo) } : null);
    c.vehiculos = { en: veh.en, carro: r(veh.carro), moto: r(veh.moto) };
  }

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
  function cancelar() { sinAuto(); meta = null; trayecto = null; jugador.vel = 0; jugador.moviendo = false; vv.x = vv.v = 0; }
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
    bajarSola();
    guardarPos(true); // al llegar se guarda ya (el guardado periódico puede ir hasta ~1,5 s atrás: cerrar la app justo al llegar dejaba un punto del camino, a veces en el mar)
    emitir({ tipo: 'llegar', id });
  }

  /** Avanza `dt` segundos por el trayecto. Se frena al entrar al círculo de llegada (junto al emblema). */
  function pasoAuto(dt) {
    const R = trayecto;
    const vmax = jugador.modo === 'pie' ? VEL_PRISA : MODOS[jugador.modo].vel; // en vehículo, el caminar solo va a la velocidad del vehículo
    let vel = vmax;
    if (peso) { // arranque y frenado suaves: la velocidad persigue un tope que baja al acercarse al alto
      const a = Math.min(R.idx, R.n - 1), falta = R.acum[R.n - 1] - R.acum[a] + Math.hypot(R.ax[a] - jugador.x, R.az[a] - jugador.z) - R.alto;
      const tope = Math.max(VEL_MIN_AUTO, Math.min(vmax, falta * FRENADO_K));
      resorteCritico(velAuto, tope, RESP_AUTO, Math.min(dt, 0.1));
      vel = Math.min(vmax, Math.max(VEL_MIN_AUTO * 0.5, velAuto.x));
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
    jugador.moviendo = recorrido > 1e-9; jugador.vel = jugador.moviendo ? (peso ? Math.max(0.3, vel / vmax) : 1) : 0; jugador.enAgua = false; // con peso el paso sigue a la velocidad
    if (jugador.modo !== 'pie') { vv.x = jugador.moviendo ? vel : 0; vv.v = 0; } // si la persona toma el volante, sigue con esa velocidad
  }

  /* ---------- Caminar a mano ---------- */

  /** Avanza `largo` unidades hacia (ux, uz) en pasos cortos; si el paso cae al mar, desliza por la orilla. Deja el resultado en movioU / chocoU. */
  function avanzar(ux, uz, largo) {
    const pasos = Math.max(1, Math.ceil(largo / SUBPASO)), p = largo / pasos;
    let movio = false, choco = false;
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
    movioU = movio; chocoU = choco;
  }
  function avisarAgua() {
    if (chocoU && !aguaPrevia) { const t = tiempo(); if (t - ultAgua >= AGUA_CADA_MS) { ultAgua = t; emitir({ tipo: 'agua' }); } }
  }

  /** A pie, trotando o en vehículo sin peso: va hacia donde empuja la persona, a `vmax` u/s por la fuerza `m` (el rumbo cambia al instante). */
  function pasoManual(dt, ex, ez, m, vmax) {
    const ux = ex / m, uz = ez / m;
    jugador.rumbo = Math.atan2(ux, -uz); // mira hacia donde empuja la persona, aunque el mar no la deje avanzar
    avanzar(ux, uz, vmax * m * dt);
    jugador.moviendo = movioU; jugador.vel = movioU ? m : 0; jugador.enAgua = chocoU; jugador.cruzando = false;
    if (jugador.modo !== 'pie') { vv.x = movioU ? vmax * m : 0; vv.v = 0; }
    avisarAgua();
  }

  /**
   * En vehículo con peso: el rumbo gira hacia donde empuja la persona con un tope (rad/s), la velocidad sube y baja con un resorte crítico y,
   * al soltar, el vehículo sigue rodando un poco hacia donde miraba. `m` = 0 es soltar.
   */
  function pasoVehiculo(dt, ex, ez, m) {
    const modo = jugador.modo, vmax = MODOS[modo].vel;
    let objetivo = 0;
    if (m >= ZONA_MUERTA) {
      const dif = envolver(Math.atan2(ex, -ez) - jugador.rumbo), giro = Math.min(Math.abs(dif), GIROS[modo] * dt);
      jugador.rumbo = envolver(jugador.rumbo + Math.sign(dif) * giro);
      objetivo = m * vmax * (0.35 + 0.65 * Math.max(0, Math.cos(dif - Math.sign(dif) * giro))); // en una curva cerrada va más despacio
    }
    resorteCritico(vv, objetivo, RESP_VEH[modo], Math.min(dt, 0.1));
    if (vv.x < 0 || (objetivo === 0 && vv.x < 0.05)) vv.x = vv.v = 0;
    movioU = chocoU = false;
    if (vv.x > 0) avanzar(Math.sin(jugador.rumbo), -Math.cos(jugador.rumbo), vv.x * dt);
    if (!movioU) vv.x = vv.v = 0; // contra la orilla se frena
    jugador.moviendo = movioU; jugador.vel = Math.min(1, vv.x / vmax); jugador.enAgua = chocoU; jugador.cruzando = false;
    avisarAgua();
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
    const aMano = m >= ZONA_MUERTA, modo = jugador.modo, rumboAntes = jugador.rumbo;
    if (aMano) {
      if (auto) sinAuto();
      if (modo !== 'pie' && peso) pasoVehiculo(t, ex, ez, m);
      else pasoManual(t, ex, ez, m, modo === 'pie' ? (jugador.trota ? VEL_TROTE : VEL) : MODOS[modo].vel);
    }
    else if (auto) pasoAuto(t);
    else if (modo !== 'pie' && peso && vv.x > 0) pasoVehiculo(t, 0, 0, 0); // rueda un poco más después de soltar
    else { jugador.vel = 0; jugador.moviendo = false; jugador.enAgua = false; jugador.cruzando = false; vv.x = vv.v = 0; }
    aguaPrevia = jugador.enAgua;
    if (tierra(jugador.x, jugador.z)) { ultX = jugador.x; ultZ = jugador.z; ultR = jugador.rumbo; }
    else if (!auto) { jugador.x = ultX; jugador.z = ultZ; jugador.rumbo = ultR; jugador.enAgua = true; } // red de seguridad: nunca queda en el mar
    // el vehículo que se maneja va siempre donde va la persona, y el giro del rumbo (suavizado y con tope) es lo que la escena usa para inclinar la moto
    if (jugador.modo !== 'pie') {
      colocarVeh(jugador.modo, jugador.x, jugador.z, jugador.rumbo);
      const tope = GIROS[jugador.modo], dr = Math.max(-tope, Math.min(tope, envolver(jugador.rumbo - rumboAntes) / t));
      jugador.giro += (dr - jugador.giro) * (1 - Math.exp(-t / SUAVE_GIRO));
    } else jugador.giro = 0;
    // llegó a mano al destino que traía (la cinta de navegar ya no hace falta); en vehículo, la persona se baja sola
    if (meta && !auto && cerca() === meta) { const id = meta; meta = null; trayecto = null; bajarSola(); emitir({ tipo: 'llegar', id }); }
  }

  /* ---------- Carro y moto (SPEC §14) ---------- */

  const hayVeh = (t) => t === 'carro' || t === 'moto';
  /** ¿Cabe un vehículo en (x, z) mirando a `rumbo`? El centro y las dos puntas tienen que ser tierra. */
  function cabe(t, x, z, rumbo) {
    const l = MEDIO_LARGO[t], fx = Math.sin(rumbo) * l, fz = -Math.cos(rumbo) * l;
    return tierra(x, z) && tierra(x + fx, z + fz) && tierra(x - fx, z - fz);
  }
  /** Estaciona el vehículo en (x, z): si una punta quedaría en el mar (se manejó pegado a la orilla), lo corre a lo largo de su eje (atrás y luego adelante) hasta donde quepa entero. Sin lugar, se queda donde iba. */
  function estacionar(t, x, z, rumbo) {
    if (!cabe(t, x, z, rumbo)) {
      const l = MEDIO_LARGO[t], fx = Math.sin(rumbo), fz = -Math.cos(rumbo);
      for (let d = 0.2; d <= l * 1.6; d += 0.2) {
        if (cabe(t, x - fx * d, z - fz * d, rumbo)) return colocarVeh(t, x - fx * d, z - fz * d, rumbo);
        if (cabe(t, x + fx * d, z + fz * d, rumbo)) return colocarVeh(t, x + fx * d, z + fz * d, rumbo);
      }
    }
    return colocarVeh(t, x, z, rumbo);
  }
  /** Lugares junto a la persona, de la derecha en el sentido de su rumbo, luego la izquierda, atrás y adelante. */
  const alrededor = (d) => { const r = jugador.rumbo, c = Math.cos(r), s = Math.sin(r); return [[c * d, s * d], [-c * d, -s * d], [-s * d, c * d], [s * d, -c * d]]; };
  /** Deja el vehículo que se maneja donde está y pasa a la persona a pie en el mismo punto (sin eventos). */
  function soltarVeh() {
    const t = jugador.modo;
    estacionar(t, jugador.x, jugador.z, jugador.rumbo);
    veh.en = null; jugador.modo = 'pie'; jugador.trota = false; jugador.giro = 0; vv.x = vv.v = 0;
    return t;
  }
  function dejarVehiculo() { const t = soltarVeh(); emitir({ tipo: 'bajar', vehiculo: t }); }

  /** Llegó a una parada manejando: la persona se baja ahí mismo y el vehículo queda estacionado junto a ella. */
  function bajarSola() {
    const t = jugador.modo;
    if (t === 'pie') return;
    let q = null;
    for (const [dx, dz] of alrededor(SEPARACION[t])) if (cabe(t, jugador.x + dx, jugador.z + dz, jugador.rumbo)) { q = [jugador.x + dx, jugador.z + dz]; break; }
    const r = jugador.rumbo;
    estacionar(t, q ? q[0] : jugador.x, q ? q[1] : jugador.z, r); // sin lugar junto a ella, queda bajo ella (nunca con una punta en el mar)
    veh.en = null; jugador.modo = 'pie'; jugador.trota = false; jugador.giro = 0; jugador.vel = 0; jugador.moviendo = false; vv.x = vv.v = 0;
    persistir();
    emitir({ tipo: 'bajar', vehiculo: t });
  }

  /** ¿Está la persona, a pie, a ≤ RADIO_SUBIR del vehículo estacionado? */
  function puedeSubir(tipo) {
    const q = hayVeh(tipo) ? veh[tipo] : null;
    return jugador.modo === 'pie' && !!q && Math.hypot(q.x - jugador.x, q.z - jugador.z) <= RADIO_SUBIR;
  }
  function subir(tipo) {
    if (!puedeSubir(tipo)) return false;
    sinAuto(); // si iba caminando solo, se detiene (el destino y su ruta se conservan)
    poner(veh[tipo]); // la persona se acomoda: ella y el vehículo son un solo punto
    jugador.modo = tipo; jugador.trota = false; veh.en = tipo;
    persistir();
    emitir({ tipo: 'subir', vehiculo: tipo });
    return true;
  }
  /** La persona se baja por la puerta izquierda (o por donde haya tierra) y el vehículo se queda. false si no va en vehículo o no hay dónde pisar. */
  function bajar() {
    const t = jugador.modo;
    if (t === 'pie') return false;
    const s = SEPARACION[t];
    let q = null;
    const al = alrededor(s);
    for (const [dx, dz] of [al[1], al[0], al[2], al[3]]) { // izquierda, derecha, atrás, adelante
      if (tierra(jugador.x + dx, jugador.z + dz)) { q = [jugador.x + dx, jugador.z + dz]; break; }
    }
    if (!q) return false;
    sinAuto();
    const r = jugador.rumbo;
    soltarVeh(); // el vehículo se queda en su punto…
    jugador.x = ultX = q[0]; jugador.z = ultZ = q[1]; jugador.rumbo = ultR = r; jugador.vel = 0; jugador.moviendo = false; // …y ella en su puerta
    persistir();
    emitir({ tipo: 'bajar', vehiculo: t });
    return true;
  }
  /** «Traer mi carro/moto»: lo estaciona junto a la persona, sobre tierra. false si va en vehículo, el tipo no existe o no hay lugar. */
  function traer(tipo) {
    if (!hayVeh(tipo) || jugador.modo !== 'pie') return false;
    const r = jugador.rumbo;
    for (const f of [1, 0.75]) {
      for (const [dx, dz] of alrededor(DIST_TRAER[tipo] * f)) {
        if (!cabe(tipo, jugador.x + dx, jugador.z + dz, r)) continue;
        colocarVeh(tipo, jugador.x + dx, jugador.z + dz, r);
        persistir();
        emitir({ tipo: 'traer', vehiculo: tipo });
        return true;
      }
    }
    return false;
  }
  /** Trotar a pie (en vehículo no hay trote). Devuelve si quedó trotando. */
  function trotar(b) { jugador.trota = !!b && jugador.modo === 'pie'; return jugador.trota; }
  /** Dónde está cada vehículo y en cuál va la persona: { en, carro: {x,z,rumbo}|null, moto }. Siempre el mismo objeto (no reserva memoria); null = aún no lo ha traído. */
  function vehiculos() { vistaVeh.en = veh.en; vistaVeh.carro = veh.carro; vistaVeh.moto = veh.moto; return vistaVeh; }
  const viajero = () => (cam().viajero === 'monito' ? 'monito' : 'excursionista');
  /** Quién viaja: 'excursionista' (de fábrica) o 'monito'. Cambiarlo no borra nada. */
  function elegirViajero(v) {
    if (v !== 'excursionista' && v !== 'monito') return false;
    cam().viajero = v;
    seguro(guardar);
    return true;
  }

  /** «Llegar en camión»: aparece junto al emblema del destino al instante. El que llama pone el fundido. */
  function viajar(id) {
    const dest = porId.get(id);
    if (!dest) return false;
    cancelar();
    if (jugador.modo !== 'pie') dejarVehiculo(); // «Llegar en camión»: la persona se baja y el vehículo se queda donde estaba (para eso está «Traer mi carro»)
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
    jugador, paso, autocaminar, cancelar, caminando, fijarPeso, viajar, ruta, subir, bajar, traer, puedeSubir, trotar, vehiculos, viajero, elegirViajero, cerca, avisar, siguiente, progreso, viaje,
    misionCompleta, sellos, misiones, tieneSello, guardarPos, alEvento, kmPorUnidad, reto, retoCompleto, progresoRetos,
  };
}
