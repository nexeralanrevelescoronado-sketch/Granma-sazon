// Cámara del camino por México (SPEC §4.5): matemática separable (probada en Node) y entrada con pointer events.
// Código propio, sin librerías.
//
// MODELO
//   La cámara ORBITA un punto del suelo (`objetivo`, con una altura `y` a la altura del pecho del monito). Tiene tres
//   números del usuario: `yaw` (hacia dónde mira, como un RUMBO: 0 mira al norte −z y crece hacia el este +x), `pitch`
//   (elevación del ojo sobre el horizonte, 18°–72°) y la distancia. Ojo = objetivo + (−sin yaw·cos pitch, sin pitch, cos yaw·cos pitch)·dist.
//   `yaw()` se usa para convertir el joystick: arriba en pantalla = hacia el rumbo `yaw()`; es decir, con la entrada (ix, iy)
//   (iy > 0 = arriba) el movimiento de mundo es  x = ix·cos(yaw) + iy·sin(yaw),  z = ix·sin(yaw) − iy·cos(yaw).
//
// MODOS
//   'seguir'  el objetivo sigue al monito (`seguir(x, z, rumbo)`); distancia 4–130 (la del usuario, «nominal»).
//   'mapa'    encuadra el mundo ENTERO (los cuatro rincones, también en pantalla vertical) con la distancia que haga falta.
//   'parada'  encuadra un lugar (`fijarModo('parada', [x, z], radio)`): lo que usa «Ver en el mapa» del navegador de destinos.
//
// GESTOS (celular): un dedo arrastra (en «seguir» y «parada» gira e inclina; en «mapa» MUEVE el mapa); dos dedos pellizcan para acercar y, si los
// giran, giran el mapa; un toque corto avisa dónde fue (`alTocar`) para que la escena mande al monito a ese lugar; doble toque = vista inicial.
//
// SUAVIZADO: resorte críticamente amortiguado (solución exacta, sin rebotes y sin depender de la tasa de cuadros). La distancia se
// suaviza en logaritmo (un zoom se siente parejo, de 14 a 340 sin «lanzarse»). Con `reducir` TODO salta a su destino: nada se
// mueve solo. Lo que la persona hace con el dedo (arrastrar, pellizcar) siempre va 1:1, con o sin `reducir`.
//
// «Distancia efectiva» vs «nominal»: en pantallas verticales el ojo se aleja un poco (y el campo de visión se abre) para que el
// ancho visible no se encoja; la nominal (4–130) es la que mueve la persona y la que se limita.
import { m4, clamp } from './mates.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const DIST_MIN = 4, DIST_MAX = 130;
export const PITCH_MIN = 18 * RAD, PITCH_MAX = 72 * RAD;
export const FOV_BASE = 40 * RAD; // vertical, para pantallas horizontales
const DIST_SEGUIR = 14, PITCH_SEGUIR = 52 * RAD, PITCH_MAPA = 66 * RAD, PITCH_PARADA = 46 * RAD;
const ALTURA_FOCO = 0.6;   // el monito mide 1,1: se mira a la altura del pecho
const ALTURA_TOPE = 3.4;   // los emblemas llegan a 3,2: al encuadrar se cuenta esa altura
const MARGEN_ENCUADRE = 0.94; // del borde de la pantalla (1 = justo el borde)
const UMBRAL_ARRASTRE = 6; // px antes de que un toque cuente como arrastre
const K_YAW = 0.0058, K_PITCH = 0.0045; // rad por píxel
const RUBBER_MAX = 0.12; // rad (~7°): lo máximo que el pitch cede más allá de su límite mientras el dedo empuja
const MODOS = ['seguir', 'mapa', 'parada'];
// Anticipación en «seguir»: la cámara mira un poco por delante, lo que el monito avanzaría en HORIZONTE_LEAD segundos a la velocidad que lleva
// DE VERDAD (no hacia donde apunta: contra la orilla del mar no se asoma). Se suaviza con un resorte crítico, tope y escala con el zoom.
const HORIZONTE_LEAD = 0.14, LEAD_MAX = 1.9, RESP_LEAD = 0.5, SALTO_VEL = 40; // s, unidades, s, u/s (más rápido que esto es un salto, no un paso)

const fin = (x, d) => (Number.isFinite(x) ? x : d);
const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
/** Lleva un ángulo a (−π, π]. */
const envolver = (a) => { const r = a - TAU * Math.floor((a + Math.PI) / TAU); return r; };

// ------------------------------------------------------------------------------------------ matemática pura
/**
 * Resorte críticamente amortiguado, solución exacta: mueve `e.x` hacia `meta` sin rebotar (partiendo del reposo) y sin importar
 * el tamaño de `dt`. `respuesta` (s) es el tiempo aproximado en llegar (como la «response» de los resortes de Apple).
 * `e` = { x, v } se modifica en sitio (sin reservar memoria). Devuelve el nuevo x.
 */
export function resorteCritico(e, meta, respuesta, dt) {
  if (!(dt > 0)) return e.x;
  if (!(respuesta > 1e-4)) { e.x = meta; e.v = 0; return e.x; }
  const w = TAU / respuesta, ex = Math.exp(-w * dt), d = e.x - meta, c = e.v + w * d;
  e.x = meta + (d + c * dt) * ex;
  e.v = (e.v - w * c * dt) * ex;
  return e.x;
}

/** Resistencia progresiva más allá de un límite (el «rubber band» de iOS): nunca pasa de `dim`·`c`/… y crece cada vez más despacio. */
export function rubberband(exceso, dim, c = 0.55) {
  const x = Math.abs(exceso);
  return Math.sign(exceso) * ((x * dim * c) / (dim + c * x));
}

/** Campo de visión vertical según el aspecto: fijo en horizontal y más abierto (con tope de 62°) en vertical, para no ver un pasillo. */
export function fovParaAspecto(aspecto) {
  const a = aspecto > 0 && Number.isFinite(aspecto) ? aspecto : 1;
  const t = Math.min(Math.tan(FOV_BASE / 2) * (a < 1 ? Math.pow(a, -0.5) : 1), Math.tan(31 * RAD));
  return 2 * Math.atan(t);
}
/** Cuánto se aleja el ojo en pantallas verticales (1 en horizontal). */
export const factorAspecto = (aspecto) => (aspecto > 0 && aspecto < 1 ? Math.pow(aspecto, -0.5) : 1);

/** Posición del ojo para un objetivo (ox,oy,oz), un rumbo de mirada, una elevación y una distancia. */
export function posicionOjo(ox, oy, oz, yaw, pitch, dist, salida = [0, 0, 0]) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  salida[0] = ox - Math.sin(yaw) * cp * dist; salida[1] = oy + sp * dist; salida[2] = oz + Math.cos(yaw) * cp * dist;
  return salida;
}

/** Matriz de vista (column-major) de la órbita, escrita en `s` sin reservar memoria. Equivale a m4.mirarA(ojo, objetivo). */
export function matrizVista(ox, oy, oz, yaw, pitch, dist, s = new Float32Array(16)) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // Base de la cámara: derecha r, arriba u y adelante f (en mundo); la vista usa r, u y −f como filas.
  const rx = cy, rz = sy, ux = sy * sp, uy = cp, uz = -cy * sp, fx = sy * cp, fy = -sp, fz = -cy * cp;
  const ex = ox - fx * dist, ey = oy - fy * dist, ez = oz - fz * dist;
  s[0] = rx; s[1] = ux; s[2] = -fx; s[3] = 0;
  s[4] = 0; s[5] = uy; s[6] = -fy; s[7] = 0;
  s[8] = rz; s[9] = uz; s[10] = -fz; s[11] = 0;
  s[12] = -(rx * ex + rz * ez); s[13] = -(ux * ex + uy * ey + uz * ez); s[14] = fx * ex + fy * ey + fz * ez; s[15] = 1;
  return s;
}

/**
 * Menor distancia (≥ `min`) a la que TODOS los puntos [x,y,z,…] (`pts`, `n` puntos) caben dentro de la pantalla (|ndc| ≤ margen)
 * para una cámara que orbita (ox,oy,oz) con ese rumbo y esa elevación. Búsqueda binaria: más lejos siempre cabe más.
 */
export function distanciaParaEncuadrar(pts, n, ox, oy, oz, yaw, pitch, aspecto, { margen = MARGEN_ENCUADRE, min = DIST_MIN, max = 4000 } = {}) {
  const th = Math.tan(fovParaAspecto(aspecto) / 2), tx = th * (aspecto > 0 ? aspecto : 1);
  const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rx = cy, rz = sy, ux = sy * sp, uy = cp, uz = -cy * sp, fx = sy * cp, fy = -sp, fz = -cy * cp;
  const cabe = (D) => {
    const ex = ox - fx * D, ey = oy - fy * D, ez = oz - fz * D;
    for (let i = 0; i < n; i++) {
      const qx = pts[3 * i] - ex, qy = pts[3 * i + 1] - ey, qz = pts[3 * i + 2] - ez;
      const zc = qx * fx + qy * fy + qz * fz;
      if (!(zc > 0.05)) return false;
      if (Math.abs((qx * rx + qz * rz) / (zc * tx)) > margen) return false;
      if (Math.abs((qx * ux + qy * uy + qz * uz) / (zc * th)) > margen) return false;
    }
    return true;
  };
  if (!cabe(max)) return max;
  if (cabe(min)) return min;
  let lo = min, hi = max;
  for (let i = 0; i < 42; i++) { const mid = (lo + hi) / 2; if (cabe(mid)) hi = mid; else lo = mid; }
  return hi;
}

/** Extremos (mínimo y máximo) de la altura en pantalla (ndc, −1..1) de los puntos vistos desde la órbita. Sirve para centrar un encuadre en vertical. */
export function extremosNdcY(pts, n, ox, oy, oz, yaw, pitch, dist, aspecto, salida = [0, 0]) {
  const th = Math.tan(fovParaAspecto(aspecto) / 2);
  const sy = Math.sin(yaw), cy = Math.cos(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const ux = sy * sp, uy = cp, uz = -cy * sp, fx = sy * cp, fy = -sp, fz = -cy * cp;
  const ex = ox - fx * dist, ey = oy - fy * dist, ez = oz - fz * dist;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < n; i++) {
    const qx = pts[3 * i] - ex, qy = pts[3 * i + 1] - ey, qz = pts[3 * i + 2] - ez;
    const zc = Math.max(0.05, qx * fx + qy * fy + qz * fz), v = (qx * ux + qy * uy + qz * uz) / (zc * th);
    if (v < lo) lo = v; if (v > hi) hi = v;
  }
  salida[0] = lo; salida[1] = hi;
  return salida;
}

/** Proyecta (x,y,z) con la matriz vista-proyección `vp` a píxeles CSS; escribe en `salida` { x, y, visible, d } (d = profundidad de recorte w). */
export function proyectarConMatriz(vp, x, y, z, anchoCss, altoCss, salida = {}) {
  const w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
  if (!(w > 1e-6)) { salida.x = -9999; salida.y = -9999; salida.visible = false; salida.d = w; return salida; } // detrás de la cámara
  const nx = (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w, ny = (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w;
  salida.x = (nx * 0.5 + 0.5) * anchoCss; salida.y = (0.5 - ny * 0.5) * altoCss; salida.d = w;
  salida.visible = nx > -1.15 && nx < 1.15 && ny > -1.15 && ny < 1.15; // un poco de margen: una etiqueta a medio salir sigue viéndose
  return salida;
}

// ------------------------------------------------------------------------------------------ la cámara
/**
 * @param canvas   el canvas que recibe los gestos (en pruebas de Node, un objeto con addEventListener)
 * @param mundo    { ancho, fondo } del mundo (160 × 102,4)
 * @param reducir  true = sin movimiento automático (la cámara salta a su destino)
 * @param teclas   dónde escuchar el teclado (por defecto `window`; en Node, un objeto con addEventListener o nada)
 */
export function crearCamara({ canvas, mundo, reducir = false, teclas, zoomInicial } = {}) {
  // `zoomInicial` (opcional): la distancia de «seguir» con la que nace la cámara y a la que vuelve el doble toque (por omisión, 14).
  const ZOOM0 = clamp(fin(zoomInicial, DIST_SEGUIR), DIST_MIN, DIST_MAX);
  const W = Math.max(1, fin(mundo && mundo.ancho, 160)), F = Math.max(1, fin(mundo && mundo.fondo, 102.4));
  const diagonal = Math.hypot(W, F);
  let reducirMov = !!reducir, modo = 'seguir', aspectoUlt = 1.6;

  // Resortes (estado actual + velocidad) y destinos.
  const sx = { x: 0, v: 0 }, sy = { x: ALTURA_FOCO, v: 0 }, sz = { x: 0, v: 0 };
  const syaw = { x: 0, v: 0 }, spitch = { x: PITCH_SEGUIR, v: 0 }, slnd = { x: Math.log(ZOOM0), v: 0 };
  const meta = { x: 0, y: ALTURA_FOCO, z: 0, yaw: 0, pitch: PITCH_SEGUIR, lnd: Math.log(ZOOM0) };
  // Lo que pide la persona: zoom nominal (modo seguir), factor de zoom (mapa y parada) y lo de cada modo.
  const usuario = { zoomSeguir: ZOOM0, factor: 1, px: 0, pz: 0 }; // px, pz: cuánto se corrió el mapa (solo en modo mapa)
  const seg = { x: 0, z: 0, y: ALTURA_FOCO, rumbo: 0, px: NaN, pz: NaN };
  const leadX = { x: 0, v: 0 }, leadZ = { x: 0, v: 0 }; // cuánto se corre la mirada hacia adelante (resortes)
  const par = { x: 0, z: 0, y: 0, radio: 6 };   // y = altura del suelo en el lugar (los estados tienen relieve)
  let alejar = 1;            // factor de distancia que la escena pide en «seguir» (en vehículo la cámara se aleja con la velocidad); no toca el zoom de la persona
  let guardado = null;       // vista de «seguir» que se restaura al volver de «mapa» o «parada»
  let transicion = 0;        // segundos que quedan de la transición lenta entre modos
  let inercia = 0;           // velocidad angular (rad/s) que deja un arrastre al soltar
  const memoMapa = { asp: NaN, yaw: NaN, pitch: NaN, d: 0, ox: 0, oz: 0 };
  const extremos = [0, 0];                                     // el encuadre solo se recalcula si cambia algo
  const memoParada = { asp: NaN, yaw: NaN, pitch: NaN, x: NaN, z: NaN, y: NaN, r: NaN, d: 0 };
  const ojo = [0, 0, 0];
  const V = new Float32Array(16), P = new Float32Array(16), vpTmp = new Float32Array(16), Vt = new Float32Array(16), Pt = new Float32Array(16);
  const ptsMapa = new Float64Array([-W / 2, 0, -F / 2, W / 2, 0, -F / 2, W / 2, 0, F / 2, -W / 2, 0, F / 2,
    -W / 2, ALTURA_TOPE, -F / 2, W / 2, ALTURA_TOPE, -F / 2, W / 2, ALTURA_TOPE, F / 2, -W / 2, ALTURA_TOPE, F / 2]);
  const ptsParada = new Float64Array(30);
  const res = { vista: V, proyeccion: P, ojo, foco: DIST_SEGUIR, fov: FOV_BASE, cerca: 0.5, lejos: 300, aspecto: 1.6 };
  const escuchas = [];       // [{ destino, tipo, fn, opc }] para quitarlos todos al destruir
  const oyentesEntrada = [], oyentesToque = [];

  // ---------------------------------------------------------------- destinos de los resortes
  /** Distancia efectiva que encuadra el mundo entero y cuánto correr el objetivo (por el suelo) para que quede centrado en vertical. */
  function encuadreMapa() {
    const m = memoMapa;
    if (m.asp !== aspectoUlt || m.pitch !== meta.pitch) { // se encuadra con el norte arriba (yaw 0): al girar el mapa el zoom no cambia
      m.asp = aspectoUlt; m.yaw = 0; m.pitch = meta.pitch;
      const th = Math.tan(fovParaAspecto(aspectoUlt) / 2), sy = 0, cy = 1, sp = Math.sin(meta.pitch);
      let ox = 0, oz = 0, D = distanciaParaEncuadrar(ptsMapa, 8, ox, 0, oz, 0, meta.pitch, aspectoUlt, { min: 20, max: 4000 });
      for (let i = 0; i < 3; i++) { // con la perspectiva el mundo queda corrido hacia un lado: se corre el objetivo y se vuelve a encuadrar
        extremosNdcY(ptsMapa, 8, ox, 0, oz, 0, meta.pitch, D, aspectoUlt, extremos);
        const paso = ((extremos[0] + extremos[1]) / 2) * D * th / sp;
        ox += paso * sy; oz -= paso * cy;
        D = distanciaParaEncuadrar(ptsMapa, 8, ox, 0, oz, 0, meta.pitch, aspectoUlt, { min: 20, max: 4000 });
      }
      m.d = D; m.ox = ox; m.oz = oz;
    }
    return m;
  }
  /** Distancia efectiva que encuadra un círculo de `radio` alrededor de la parada (con el emblema en pie). */
  function distanciaParada() {
    const m = memoParada;
    if (m.asp !== aspectoUlt || m.yaw !== meta.yaw || m.pitch !== meta.pitch || m.x !== par.x || m.z !== par.z || m.y !== par.y || m.r !== par.radio) {
      m.asp = aspectoUlt; m.yaw = meta.yaw; m.pitch = meta.pitch; m.x = par.x; m.z = par.z; m.y = par.y; m.r = par.radio;
      let k = 0;
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ptsParada[k++] = par.x + Math.cos(a) * par.radio; ptsParada[k++] = par.y; ptsParada[k++] = par.z + Math.sin(a) * par.radio; }
      ptsParada[k++] = par.x; ptsParada[k++] = par.y + ALTURA_TOPE; ptsParada[k++] = par.z;
      ptsParada[k++] = par.x; ptsParada[k++] = par.y; ptsParada[k++] = par.z;
      m.d = distanciaParaEncuadrar(ptsParada, 10, par.x, par.y + ALTURA_FOCO, par.z, meta.yaw, meta.pitch, aspectoUlt, { min: DIST_MIN, max: 4000 });
    }
    return clamp(m.d, DIST_MIN, DIST_MAX);
  }
  function calcularMetas(dt) {
    meta.yaw = fin(meta.yaw, 0); meta.pitch = clamp(fin(meta.pitch, PITCH_SEGUIR), PITCH_MIN, PITCH_MAX);
    if (modo === 'seguir') {
      // Mira un poco hacia adelante según la velocidad real del monito; con «reducir» no hay anticipación.
      if (reducirMov) { leadX.x = leadZ.x = leadX.v = leadZ.v = 0; seg.px = seg.pz = NaN; }
      else {
        let tx = 0, tz = 0;
        if (dt > 1e-4 && Number.isFinite(seg.px)) {
          const vx = (seg.x - seg.px) / dt, vz = (seg.z - seg.pz) / dt, v = Math.hypot(vx, vz);
          if (v > 0.05 && v < SALTO_VEL) { // un salto (viajar en camión, volver del mapa) no es un paso: no se anticipa
            const k = Math.min(LEAD_MAX, v * HORIZONTE_LEAD) * clamp(usuario.zoomSeguir / DIST_SEGUIR, 0.35, 1.5) / v;
            tx = vx * k; tz = vz * k;
          }
        }
        seg.px = seg.x; seg.pz = seg.z;
        resorteCritico(leadX, tx, RESP_LEAD, dt); resorteCritico(leadZ, tz, RESP_LEAD, dt);
      }
      meta.x = seg.x + leadX.x; meta.z = seg.z + leadZ.x; meta.y = seg.y;
      meta.lnd = Math.log(clamp(usuario.zoomSeguir, DIST_MIN, DIST_MAX) * factorAspecto(aspectoUlt) * alejar);
    } else if (modo === 'mapa') {
      const e = encuadreMapa(), f = clamp(usuario.factor, 0.4, 1.3);
      limitarDesplazamiento();
      meta.x = e.ox + usuario.px; meta.z = e.oz + usuario.pz; meta.y = 0;
      meta.lnd = Math.log(e.d * f);
    } else {
      meta.x = par.x; meta.z = par.z; meta.y = par.y + ALTURA_FOCO;
      meta.lnd = Math.log(clamp(distanciaParada() * clamp(usuario.factor, 0.35, 2.5), DIST_MIN, DIST_MAX));
    }
  }
  function saltar() { // todo directo al destino (sin animar)
    sx.x = meta.x; sy.x = meta.y; sz.x = meta.z; syaw.x = meta.yaw; spitch.x = meta.pitch; slnd.x = meta.lnd;
    sx.v = sy.v = sz.v = syaw.v = spitch.v = slnd.v = 0;
  }

  // ---------------------------------------------------------------- API de modo
  /** `extra` (solo en 'parada', opcional): `yaw` = desde qué rumbo se mira el lugar (la escena lo usa para que el monito no tape el emblema) y `y` = altura del suelo ahí. */
  function fijarModo(m, objetivo, radio, extra) {
    const nuevo = MODOS.includes(m) ? m : 'seguir';
    if (modo === 'seguir' && nuevo !== 'seguir') guardado = { yaw: meta.yaw, pitch: meta.pitch, zoom: usuario.zoomSeguir };
    if (nuevo === 'seguir') {
      if (guardado && modo !== 'seguir') { meta.yaw = guardado.yaw; meta.pitch = guardado.pitch; usuario.zoomSeguir = guardado.zoom; }
      guardado = null;
    } else if (nuevo === 'mapa') {
      meta.yaw = 0; meta.pitch = PITCH_MAPA; usuario.factor = 1; // el mapa siempre con el norte arriba
    } else {
      if (Array.isArray(objetivo) && Number.isFinite(objetivo[0]) && Number.isFinite(objetivo[1])) { par.x = objetivo[0]; par.z = objetivo[1]; }
      else { par.x = sx.x; par.z = sz.x; }
      par.radio = radio > 0 && Number.isFinite(radio) ? radio : 6;
      if (modo !== 'parada') { meta.pitch = PITCH_PARADA; usuario.factor = 1; }
      par.y = extra && Number.isFinite(extra.y) ? extra.y : 0;
      if (extra && Number.isFinite(extra.yaw)) meta.yaw = extra.yaw;
    }
    modo = nuevo; inercia = 0; transicion = 1.4; usuario.px = usuario.pz = 0;
    if (reducirMov) { calcularMetas(0); saltar(); }
  }
  /** Vuelve a «seguir» con la vista inicial (lo que hace el doble toque). */
  function reencuadrar() {
    guardado = null;
    modo = 'seguir'; meta.yaw = 0; meta.pitch = PITCH_SEGUIR; usuario.zoomSeguir = ZOOM0; usuario.factor = 1; usuario.px = usuario.pz = 0; inercia = 0; transicion = 1.4;
    if (reducirMov) { calcularMetas(0); saltar(); }
  }
  function seguir(x, z, rumbo, y) {
    x = fin(x, seg.x); z = fin(z, seg.z);
    seg.x = x; seg.z = z; seg.rumbo = fin(rumbo, seg.rumbo); seg.y = fin(y, seg.y);
    if (modo === 'seguir' && reducirMov) { calcularMetas(0); saltar(); }
  }

  /**
   * Aleja la cámara de «seguir» multiplicando su distancia por `k` (1 a 2; 1 = sin cambio). Es aparte del zoom de la persona (`zoomSeguir`): pellizcar
   * sigue funcionando igual y lo que `estado().zoom` dice no cambia. Quien llama lo suaviza; con `reducir` la distancia salta a su destino.
   */
  function alejarCamara(k) {
    const n = clamp(fin(k, 1), 1, 2);
    if (n === alejar) return;
    alejar = n;
    if (modo === 'seguir' && reducirMov) { calcularMetas(0); saltar(); }
  }

  // ---------------------------------------------------------------- cuadro
  function actualizar(dt) {
    dt = clamp(fin(dt, 0), 0, 0.1);
    // Teclas Q/E (giro) y +/− (zoom): continuos mientras estén abajo, con un mínimo para que un toque cortísimo igual se note.
    const dq = duracionViva('q', dt), de = duracionViva('e', dt), dm = duracionViva('+', dt), dn = duracionViva('-', dt);
    for (const k of Object.keys(minimoTecla)) if (minimoTecla[k] > 0) minimoTecla[k] = Math.max(0, minimoTecla[k] - dt);
    if (de !== dq) { const d = (de - dq) * 2.2; meta.yaw += d; syaw.x += d; }
    if (dn !== dm) aplicarZoom(Math.exp((dn - dm) * 1.1), false);
    if (inercia !== 0 && !arrastre) { // lo que dejó un arrastre al soltar: se va apagando solo (y nunca con «reducir»)
      const d = inercia * dt; meta.yaw += d; syaw.x += d; inercia *= Math.exp(-dt * 4.2);
      if (Math.abs(inercia) < 0.02) inercia = 0;
    }
    calcularMetas(dt);
    if (reducirMov) { saltar(); transicion = 0; return; }
    syaw.x = meta.yaw + envolver(syaw.x - meta.yaw); // por el camino corto
    const rp = transicion > 0 ? 0.55 : 0.30, rv = transicion > 0 ? 0.6 : 0.42;
    transicion = Math.max(0, transicion - dt);
    resorteCritico(sx, meta.x, rp, dt); resorteCritico(sy, meta.y, rp, dt); resorteCritico(sz, meta.z, rp, dt);
    resorteCritico(syaw, meta.yaw, rv, dt); resorteCritico(spitch, meta.pitch, rv, dt); resorteCritico(slnd, meta.lnd, rv, dt);
  }

  /** Arma V y P para `aspecto` (con la pose actual) en las matrices dadas, y devuelve la distancia efectiva. */
  function armar(aspecto, Vo, Po, ojoOut) {
    const D = Math.exp(slnd.x), fov = fovParaAspecto(aspecto);
    const cerca = clamp(D * 0.05, 0.12, 12), lejos = D + diagonal * 1.25;
    matrizVista(sx.x, sy.x, sz.x, syaw.x, spitch.x, D, Vo);
    m4.perspectiva(fov, aspecto, cerca, lejos, Po);
    if (ojoOut) posicionOjo(sx.x, sy.x, sz.x, syaw.x, spitch.x, D, ojoOut);
    res.fov = fov; res.cerca = cerca; res.lejos = lejos;
    return D;
  }
  function matrices(aspecto) {
    const a = aspecto > 0 && Number.isFinite(aspecto) ? aspecto : aspectoUlt;
    aspectoUlt = a; res.aspecto = a;
    res.foco = armar(a, V, P, ojo);
    return res;
  }
  function proyectar(x, y, z, anchoCss, altoCss, salida) {
    const w = Math.max(1, fin(anchoCss, 1)), h = Math.max(1, fin(altoCss, 1)), a = w / h;
    let Vp = V, Pp = P;
    if (Math.abs(a - aspectoUlt) > 1e-6) { armar(a, Vt, Pt, null); Vp = Vt; Pp = Pt; armar(aspectoUlt, V, P, ojo); } // otro aspecto: se calcula aparte, sin tocar lo que ya se devolvió
    m4.multiplicar(Pp, Vp, vpTmp);
    return proyectarConMatriz(vpTmp, fin(x, 0), fin(y, 0), fin(z, 0), w, h, salida || {});
  }

  // ---------------------------------------------------------------- mover el mapa (solo en modo mapa)
  /** Cuánto se puede correr el mapa: con todo el mapa a la vista casi nada; cuanto más se acerca, más se puede recorrer (sin salirse del país). */
  /**
   * En «Todo el mapa»: acerca a un punto del suelo (`x`, `z`) con el factor de zoom `factor` (0,4 = lo más cerca; 1 = el país entero), sin
   * salir del modo mapa. Lo usa el globito de un grupo de lugares amontonados. Devuelve false si no está en modo mapa.
   */
  function acercarMapa(x, z, factor) {
    if (modo !== 'mapa' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
    const e = encuadreMapa();
    usuario.factor = clamp(fin(factor, usuario.factor), 0.4, 1.3);
    usuario.px = x - e.ox; usuario.pz = z - e.oz;
    limitarDesplazamiento(); inercia = 0;
    if (reducirMov) { calcularMetas(0); saltar(); }
    return true;
  }
  function limitarDesplazamiento() {
    const k = clamp(1 - usuario.factor, 0, 0.75), lx = (W / 2) * k + 3, lz = (F / 2) * k + 3;
    usuario.px = clamp(fin(usuario.px, 0), -lx, lx); usuario.pz = clamp(fin(usuario.pz, 0), -lz, lz);
  }
  /** Mueve el mapa 1:1 con el dedo: `dx`, `dy` son píxeles de pantalla. «Agarra» el suelo: el dedo a la derecha lleva el mapa a la derecha. */
  function panear(dx, dy) {
    const h = Math.max(120, fin(canvas && canvas.clientHeight, 600)), th = Math.tan(fovParaAspecto(aspectoUlt) / 2);
    const k = (2 * Math.exp(slnd.x) * th) / h, cy = Math.cos(meta.yaw), sy = Math.sin(meta.yaw), sp = Math.max(0.3, Math.sin(meta.pitch));
    usuario.px += -dx * k * cy + (dy * k / sp) * sy;
    usuario.pz += -dx * k * sy - (dy * k / sp) * cy;
    limitarDesplazamiento();
    calcularMetas(0); sx.x = meta.x; sx.v = 0; sz.x = meta.z; sz.v = 0; // va pegado al dedo, sin resorte
  }

  // ---------------------------------------------------------------- entrada: zoom, giro y teclas
  const avisar = (ev) => { for (const f of oyentesEntrada.slice()) { try { f(ev); } catch (e) { /* un oyente que falla no debe romper la cámara */ } } };
  const evento = (tipo) => ({ tipo, modo, yaw: meta.yaw, pitch: meta.pitch, dist: Math.exp(meta.lnd) });
  const limiteFactor = () => (modo === 'mapa' ? [0.4, 1.3] : [0.35, 2.5]);

  /** Multiplica la distancia por `k` (< 1 acerca). `directo` = sigue al dedo (sin resorte). */
  function aplicarZoom(k, directo) {
    if (!(k > 0) || !Number.isFinite(k)) return;
    if (modo === 'seguir') usuario.zoomSeguir = clamp(usuario.zoomSeguir * k, DIST_MIN, DIST_MAX);
    else { const [a, b] = limiteFactor(); usuario.factor = clamp(usuario.factor * k, a, b); }
    if (directo || reducirMov) { calcularMetas(0); slnd.x = meta.lnd; slnd.v = 0; }
  }
  /** Gira (yaw) e inclina (pitch) 1:1 con el dedo. El pitch cede un poco más allá de sus límites y vuelve al soltar (con «reducir», tope duro). */
  function aplicarArrastre(dyaw, dpitch) {
    meta.yaw += dyaw; syaw.x += dyaw; syaw.v = 0;
    arrastre.pitchCrudo += dpitch;
    const duro = clamp(arrastre.pitchCrudo, PITCH_MIN, PITCH_MAX), exceso = arrastre.pitchCrudo - duro;
    meta.pitch = duro;
    spitch.x = reducirMov ? duro : duro + rubberband(exceso, RUBBER_MAX); spitch.v = 0;
  }

  const abajoDesde = { q: false, e: false, '+': false, '-': false };
  const minimoTecla = { q: 0, e: 0, '+': 0, '-': 0 }; // segundos que faltan del mínimo de un toque (un toque cortísimo igual se nota)
  /** Cuántos segundos de este cuadro cuenta la tecla como apretada. */
  function duracionViva(k, dt) { return abajoDesde[k] ? dt : Math.min(dt, minimoTecla[k]); }
  function normalizarTecla(e) {
    const k = String(e.key || '').toLowerCase();
    if (k === 'q' || k === 'e') return k;
    if (k === '+' || k === '=' || k === 'add') return '+';
    if (k === '-' || k === '_' || k === 'subtract') return '-';
    return null;
  }
  function escribiendo(e) {
    const el = e.target;
    return !!(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(el.tagName || '')));
  }
  function alTeclaAbajo(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || escribiendo(e)) return;
    const k = normalizarTecla(e);
    if (!k) return;
    abajoDesde[k] = true; minimoTecla[k] = 0.11; // al menos ~110 ms de giro/zoom aunque el toque sea cortísimo
    if (!e.repeat) avisar(evento(k === 'q' || k === 'e' ? 'giro' : 'zoom'));
  }
  function alTeclaArriba(e) { const k = normalizarTecla(e); if (k) abajoDesde[k] = false; }
  function alPerderFoco() { for (const k of Object.keys(abajoDesde)) abajoDesde[k] = false; }

  // ---------------------------------------------------------------- entrada: pointer events
  const punteros = new Map();
  let arrastre = null, pellizco = null, ultimoToque = null;

  function alBajar(e) {
    if (e.pointerType === 'mouse' && e.button > 0) return; // solo el botón principal
    punteros.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { if (canvas.setPointerCapture) canvas.setPointerCapture(e.pointerId); } catch (err) { /* el puntero ya no existe */ }
    inercia = 0;
    const ts = fin(e.timeStamp, ahora());
    if (punteros.size === 1) arrastre = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, mov: false, t0: ts, tUlt: ts, vyaw: 0, pitchCrudo: meta.pitch };
    else if (punteros.size === 2) {
      arrastre = null; // dos dedos: ya no es un arrastre ni un toque
      const [a, b] = [...punteros.values()];
      pellizco = { d0: Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), zoom0: modo === 'seguir' ? usuario.zoomSeguir : usuario.factor, avisado: false, ang: Math.atan2(b.y - a.y, b.x - a.x), acum: 0, giro: false };
      ultimoToque = null;
    }
  }
  function alMover(e) {
    const p = punteros.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX; p.y = e.clientY;
    if (pellizco && punteros.size >= 2) {
      const [a, b] = [...punteros.values()], d = Math.max(8, Math.hypot(a.x - b.x, a.y - b.y)), r = d / pellizco.d0;
      if (!pellizco.avisado) { pellizco.avisado = true; avisar(evento('zoom')); }
      // giro: si los dos dedos se tuercen más de ~7° el mapa gira con ellos (el dedo en sentido del reloj gira la escena en sentido del reloj)
      const ang = Math.atan2(b.y - a.y, b.x - a.x), dAng = envolver(ang - pellizco.ang); pellizco.ang = ang;
      if (!pellizco.giro) { pellizco.acum += dAng; if (Math.abs(pellizco.acum) > 0.12) { pellizco.giro = true; avisar(evento('giro')); } }
      else if (dAng) { meta.yaw -= dAng; syaw.x -= dAng; syaw.v = 0; }
      const objetivoZoom = pellizco.zoom0 / r;
      if (modo === 'seguir') usuario.zoomSeguir = clamp(objetivoZoom, DIST_MIN, DIST_MAX);
      else { const [lo, hi] = limiteFactor(); usuario.factor = clamp(objetivoZoom, lo, hi); }
      calcularMetas(0); slnd.x = meta.lnd; slnd.v = 0; // el zoom con los dedos va pegado a ellos
      return;
    }
    if (!arrastre || arrastre.id !== e.pointerId) return;
    const dx = e.clientX - arrastre.x, dy = e.clientY - arrastre.y;
    if (!arrastre.mov) {
      if (Math.hypot(e.clientX - arrastre.x0, e.clientY - arrastre.y0) < UMBRAL_ARRASTRE) return; // todavía puede ser un toque
      arrastre.mov = true; ultimoToque = null; avisar(evento('giro'));
    }
    arrastre.x = e.clientX; arrastre.y = e.clientY;
    const ts = fin(e.timeStamp, ahora()), dts = Math.max(0.001, (ts - arrastre.tUlt) / 1000);
    if (modo === 'mapa') { arrastre.tUlt = ts; panear(dx, dy); return; } // «Todo el mapa»: un dedo lo recorre (para girarlo, dos dedos)
    const dyaw = -dx * K_YAW; // «agarra» el mundo: el dedo a la derecha lo gira hacia la derecha
    arrastre.vyaw = arrastre.vyaw * 0.6 + (dyaw / dts) * 0.4; arrastre.tUlt = ts;
    aplicarArrastre(dyaw, dy * K_PITCH);
  }
  function avisarToque(x, y) { for (const f of oyentesToque.slice()) { try { f({ x, y, modo }); } catch (err) { /* un oyente que falla no debe romper la cámara */ } } }
  function alSoltar(e) {
    if (!punteros.has(e.pointerId)) return;
    punteros.delete(e.pointerId);
    try { if (canvas.releasePointerCapture) canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ya soltado */ }
    const ts = fin(e.timeStamp, ahora());
    if (pellizco) {
      if (punteros.size < 2) {
        pellizco = null;
        const resto = [...punteros.entries()][0]; // el dedo que queda sigue como arrastre, sin salto
        arrastre = resto ? { id: resto[0], x0: resto[1].x, y0: resto[1].y, x: resto[1].x, y: resto[1].y, mov: true, t0: ts, tUlt: ts, vyaw: 0, pitchCrudo: meta.pitch } : null;
      }
      return;
    }
    if (arrastre && arrastre.id === e.pointerId) {
      const a = arrastre; arrastre = null;
      if (!a.mov) { // fue un toque: ¿es el segundo de un doble toque?
        if (ts - a.t0 < 350) {
          avisarToque(a.x0, a.y0);
          if (ultimoToque && ts - ultimoToque.t < 320 && Math.hypot(a.x0 - ultimoToque.x, a.y0 - ultimoToque.y) < 28) {
            ultimoToque = null; reencuadrar(); avisar(evento('reencuadre'));
          } else ultimoToque = { t: ts, x: a.x0, y: a.y0 };
        }
        return;
      }
      meta.pitch = clamp(a.pitchCrudo, PITCH_MIN, PITCH_MAX); // el pitch vuelve (con resorte) a su límite
      if (!reducirMov && modo !== 'mapa' && ts - a.tUlt < 90) inercia = clamp(a.vyaw, -5, 5); // si soltó con el dedo en movimiento, el giro sigue un poco
      avisar(evento('fin'));
    }
  }
  function alRueda(e) {
    if (e.preventDefault) e.preventDefault(); // la rueda hace zoom y no desplaza la página
    const unidad = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
    const dy = fin(e.deltaY, 0) * unidad * (e.ctrlKey ? 4 : 1);
    if (!dy) return;
    aplicarZoom(clamp(Math.exp(dy * 0.0015), 0.5, 2), false);
    avisar(evento('zoom'));
  }

  function escuchar(destino, tipo, fn, opc) {
    if (!destino || typeof destino.addEventListener !== 'function') return;
    destino.addEventListener(tipo, fn, opc);
    escuchas.push({ destino, tipo, fn, opc });
  }
  if (canvas) {
    if (canvas.style) {
      canvas.style.touchAction = 'none';            // los gestos son de la cámara: la página no se desplaza ni hace zoom
      canvas.style.userSelect = 'none'; canvas.style.webkitUserSelect = 'none'; canvas.style.webkitTouchCallout = 'none';
      canvas.style.webkitTapHighlightColor = 'transparent';
    }
    escuchar(canvas, 'pointerdown', alBajar);
    escuchar(canvas, 'pointermove', alMover);
    escuchar(canvas, 'pointerup', alSoltar);
    escuchar(canvas, 'pointercancel', alSoltar);
    escuchar(canvas, 'wheel', alRueda, { passive: false });
  }
  const destinoTeclas = teclas || (typeof window !== 'undefined' ? window : (canvas && canvas.ownerDocument && canvas.ownerDocument.defaultView) || null);
  escuchar(destinoTeclas, 'keydown', alTeclaAbajo);
  escuchar(destinoTeclas, 'keyup', alTeclaArriba);
  escuchar(destinoTeclas, 'blur', alPerderFoco);

  function destruir() {
    for (const { destino, tipo, fn, opc } of escuchas) { try { destino.removeEventListener(tipo, fn, opc); } catch (e) { /* ya no está */ } }
    escuchas.length = 0; oyentesEntrada.length = 0; oyentesToque.length = 0; punteros.clear(); arrastre = pellizco = null;
    for (const k of Object.keys(abajoDesde)) { abajoDesde[k] = false; minimoTecla[k] = 0; }
  }

  // Estado inicial coherente (antes del primer cuadro).
  calcularMetas(0); saltar();

  return {
    get modo() { return modo; },
    fijarModo, seguir, actualizar, matrices, proyectar, reencuadrar, acercarMapa, alejar: alejarCamara,
    /** El zoom de «Todo el mapa» o de una parada (1 = sin acercar; menos = más cerca). Sin reservar memoria. */
    factor: () => usuario.factor,
    /** Rumbo de la mirada (rad, (−π, π]); sirve para pasar el joystick a dirección de mundo. */
    yaw: () => envolver(syaw.x),
    /** Foto de la cámara (para pruebas e interfaz). `dist` es la distancia efectiva y `zoom` la nominal del modo seguir. */
    estado: () => ({ modo, objetivo: [sx.x, sy.x, sz.x], yaw: syaw.x, pitch: spitch.x, dist: Math.exp(slnd.x), zoom: usuario.zoomSeguir, factor: usuario.factor, desplazamiento: [usuario.px, usuario.pz], metas: { yaw: meta.yaw, pitch: meta.pitch, dist: Math.exp(meta.lnd), x: meta.x, z: meta.z } }),
    reducirMovimiento(b) { reducirMov = !!b; if (reducirMov) { inercia = 0; calcularMetas(0); saltar(); } },
    /** Un toque corto en el canvas (sin arrastre): `fn({ x, y, modo })` con x, y en píxeles de pantalla (clientX/clientY). Devuelve cómo quitarlo. */
    alTocar(fn) { if (typeof fn !== 'function') return () => {}; oyentesToque.push(fn); return () => { const i = oyentesToque.indexOf(fn); if (i >= 0) oyentesToque.splice(i, 1); }; },
    alCambiarEntrada(fn) { if (typeof fn !== 'function') return () => {}; oyentesEntrada.push(fn); return () => { const i = oyentesEntrada.indexOf(fn); if (i >= 0) oyentesEntrada.splice(i, 1); }; },
    destruir,
  };
}
