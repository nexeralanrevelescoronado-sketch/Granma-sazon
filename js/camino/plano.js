// Mapa plano del camino por México (SPEC §4.13): el respaldo sin WebGL (teléfonos viejos, «modo ligero» o contexto 3D perdido).
// Es EL MISMO JUEGO: usa el mismo `juego` (joystick, teclas, caminar solo, misiones, sellos) y ofrece la MISMA API que la escena 3D
// (`escena3d.js`), así `vistas/camino.js` y `ui.js` no distinguen una de otra. Código propio, sin librerías.
//
// QUÉ DIBUJA
//   - Un SVG con los 32 estados (`mapa.estados`, los mismos contornos y los mismos colores de bioma que el mundo 3D), una sombra suave
//     que les da cuerpo de juguete, la ruta dorada punteada, la cinta de «navegar» (coral) y la de «Mi viaje» (violeta), un halo en los
//     lugares resaltados y un punto en cada parada. El mar es el fondo del contenedor.
//   - Las ciudades son BOTONES HTML (las mismas etiquetas que en 3D: rótulo completo, pin o nada, con reparto sin encimarse).
//   - El monito es un `<div>` con su dibujo (`svgPersonaje`) que se mueve con `transform: translate()`.
//
// VISTA: el norte siempre arriba (`yaw()` = 0). Hay tres modos como en la cámara 3D: 'seguir' (centrada en el monito), 'mapa' (todo el país)
// y 'parada' (un lugar). Se arrastra para recorrer el mapa, se pellizca o se usa la rueda para acercar (y +/− en el teclado).
// MOVIMIENTO: con `reducir` la vista salta a su destino y el monito no rebota; lo que la persona hace con el dedo siempre va 1:1.
// RENDIMIENTO: nada se reserva por cuadro en el bucle (se reutilizan los mismos arreglos); el DOM solo se toca si algo cambió.
import { u } from '../state.js';
import { esc } from '../util.js';

export const ESCALA = 160 / 10000, ANCHO = 160, FONDO = 102.4;
export const MAR = '#2985b8';                 // = MAR_RGB [0.16, 0.52, 0.72] de mundo.js
export const COLOR_DEFECTO = '#c9b873';
/** Color de la tapa de cada estado (su bioma). DUPLICADO de ESTADOS_INFO de mundo.js; `test/camino-ui.test.mjs` vigila que no se desvíen. */
export const COLORES_ESTADO = {
  'baja-california': '#e2c280', 'baja-california-sur': '#e8cf8e', sonora: '#dfb96f', chihuahua: '#d6b06a', coahuila: '#d9bb78', 'nuevo-leon': '#bfb06c',
  tamaulipas: '#b3c474', sinaloa: '#9fc667', durango: '#6f9d55', zacatecas: '#c9b66c', 'san-luis-potosi': '#bfb56d', nayarit: '#8ac469', jalisco: '#84b55b',
  aguascalientes: '#d2b872', guanajuato: '#c6b86e', queretaro: '#bcb46f', hidalgo: '#aeb46c', colima: '#78c26a', michoacan: '#76ad59',
  'estado-de-mexico': '#98b463', cdmx: '#d4ad7a', morelos: '#8cbf63', tlaxcala: '#c2b873', puebla: '#a6b566', veracruz: '#63b04f', guerrero: '#6aa75c',
  oaxaca: '#7fa956', chiapas: '#5aa75a', tabasco: '#4fb056', campeche: '#5db25c', yucatan: '#9bc060', 'quintana-roo': '#56b86a',
};

// ------------------------------------------------------------------ constantes de ajuste
const S_MAX = 40;            // px por unidad de mundo al acercar al máximo
const S_SEGUIR_MIN = 8, S_SEGUIR_MAX = 24, VISTA_SEGUIR = 30; // en «seguir» se ven ~30 unidades del lado corto
const S_PARADA = 17;         // al encuadrar un lugar
const MARGEN_FIT = 0.96;     // del espacio libre que ocupa el país entero en modo mapa
const D_ETIQ_LEJOS = 8.5;    // por debajo de esta escala (px/unidad) solo se rotulan los lugares importantes
const UMBRAL_ARRASTRE = 6;   // px antes de que un toque cuente como arrastre
const DT_MAX = 0.05;
const ID_BOB = 3;            // px que rebota el monito al caminar
const ALTO_MONO = 64, ANCHO_MONO = 40;

// ------------------------------------------------------------------ utilidades puras (probadas en Node)
const fin = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const clamp = (x, a, b) => (!(x > a) ? a : x > b ? b : x);
const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const bonito = (id) => String(id || '').replace(/-/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const f2 = (n) => (Math.round(n * 100) / 100).toString();
export const colorDe = (id) => (Object.prototype.hasOwnProperty.call(COLORES_ESTADO, id) ? COLORES_ESTADO[id] : COLOR_DEFECTO);

/** Un anillo plano [x0,y0,x1,y1,…] del mapa (unidades 0–10000) → texto de trazo SVG en unidades de MUNDO. '' si no sirve. */
export function anilloAPath(anillo, escala = ESCALA) {
  if (!anillo || typeof anillo.length !== 'number' || anillo.length < 6) return '';
  const n = anillo.length >> 1;
  let d = '';
  for (let i = 0; i < n; i++) {
    const x = anillo[2 * i], y = anillo[2 * i + 1];
    if (!Number.isFinite(x) || !Number.isFinite(y)) return '';
    d += `${i ? 'L' : 'M'}${f2(x * escala - ANCHO / 2)} ${f2(y * escala - FONDO / 2)}`;
  }
  return `${d}Z`;
}
/** Los estados del mapa listos para dibujar: [{ id, d, color }] y `todo` (todos juntos en un solo trazo, para la sombra). */
export function geometriaEstados(mapa) {
  const estados = [], partes = [];
  for (const e of Array.isArray(mapa && mapa.estados) ? mapa.estados : []) {
    if (!e || typeof e.id !== 'string') continue;
    const d = (Array.isArray(e.anillos) ? e.anillos : []).map((a) => anilloAPath(a)).filter(Boolean).join('');
    if (!d) continue;
    estados.push({ id: e.id, d, color: colorDe(e.id) });
    partes.push(d);
  }
  return { estados, todo: partes.join('') };
}
/** Un trazo de línea [[x,z],…] → 'M…L…' (acepta también { x, z }). '' si hay menos de 2 puntos válidos. */
export function lineaAPath(puntos) {
  let d = '', n = 0;
  for (const p of Array.isArray(puntos) ? puntos : []) {
    const x = Array.isArray(p) ? p[0] : p && p.x, z = Array.isArray(p) ? p[1] : p && p.z;
    if (!Number.isFinite(x) || !Number.isFinite(z)) continue;
    d += `${n ? 'L' : 'M'}${f2(x)} ${f2(z)}`; n++;
  }
  return n >= 2 ? d : '';
}
/** El centro de la vista nunca se sale del mundo. */
export function limitarCentro(cx, cz) {
  return { x: clamp(fin(cx, 0), -ANCHO / 2, ANCHO / 2), z: clamp(fin(cz, 0), -FONDO / 2, FONDO / 2) };
}
/** Escala (px por unidad) con la que el país ENTERO cabe en un espacio libre de `w × h` px. */
export function escalaAjustada(w, h, margen = MARGEN_FIT) {
  const a = Math.max(1, fin(w, 1)), b = Math.max(1, fin(h, 1));
  return Math.max(1.5, Math.min((a * margen) / ANCHO, (b * margen) / FONDO));
}
/** Escala del modo «seguir»: se ven unas 30 unidades del lado corto, ni muy cerca ni muy lejos. */
export function escalaSeguir(w, h) {
  return clamp(Math.min(Math.max(1, fin(w, 1)), Math.max(1, fin(h, 1))) / VISTA_SEGUIR, S_SEGUIR_MIN, S_SEGUIR_MAX);
}
/** Mundo → pantalla. `v` = { cx, cz, s } (centro en unidades y px/unidad); (px0, py0) = dónde cae el centro en pantalla. */
export function mundoAPantalla(x, z, v, px0, py0, salida = { x: 0, y: 0 }) {
  salida.x = (x - v.cx) * v.s + px0; salida.y = (z - v.cz) * v.s + py0;
  return salida;
}
/** Pantalla → mundo (lo contrario). */
export function pantallaAMundo(sx, sy, v, px0, py0, salida = { x: 0, z: 0 }) {
  salida.x = (sx - px0) / v.s + v.cx; salida.z = (sy - py0) / v.s + v.cz;
  return salida;
}
/** Cambia la escala de `v` a `nueva` (limitada) dejando EL MISMO punto del mundo bajo el dedo/cursor (sx, sy). Modifica `v` y lo devuelve. */
export function anclarZoom(v, px0, py0, sx, sy, nueva, sMin = 1, sMax = S_MAX) {
  const ns = clamp(fin(nueva, v.s), sMin, Math.max(sMin, sMax)), wx = (sx - px0) / v.s + v.cx, wz = (sy - py0) / v.s + v.cz;
  v.s = ns; v.cx = wx - (sx - px0) / ns; v.cz = wz - (sy - py0) / ns;
  const c = limitarCentro(v.cx, v.cz); v.cx = c.x; v.cz = c.z;
  return v;
}

/**
 * Reparto de rótulos sin que se encimen (el mismo de la escena 3D). Se llama `reiniciar()`, y luego `colocar` por cada etiqueta en orden de
 * prioridad: → 2 rótulo completo, 1 pin (24 px), 0 oculto. `sx, sy` es el punto del lugar en pantalla; `w, h` el tamaño del rótulo completo.
 * Un pin importante que no cabe se queda encima (sin reservar espacio). No reserva memoria al usarse.
 */
export function crearRepartidor(max = 160) {
  const x0 = new Float32Array(max), x1 = new Float32Array(max), y0 = new Float32Array(max), y1 = new Float32Array(max);
  let np = 0;
  const libre = (a, b, c, d) => { for (let q = 0; q < np; q++) if (a < x1[q] && c > x0[q] && b < y1[q] && d > y0[q]) return false; return true; };
  const guardar = (a, b, c, d) => { if (np < max) { x0[np] = a; y0[np] = b; x1[np] = c; y1[np] = d; np++; } };
  return {
    reiniciar() { np = 0; },
    get ocupados() { return np; },
    colocar(sx, sy, w, h, importante) {
      let a = sx - w / 2 - 3, c = sx + w / 2 + 3, d = sy - 4, b = d - h - 2;
      if (libre(a, b, c, d)) { guardar(a, b, c, d); return 2; }
      a = sx - 8; c = sx + 8; d = sy - 9; b = d - 16;
      const cabe = libre(a, b, c, d);
      if (!cabe && !importante) return 0;
      if (cabe) guardar(a, b, c, d);
      return 1;
    },
  };
}

/**
 * Zonas táctiles de las etiquetas sin encimarse. Cada etiqueta tiene su caja visible (`vx, vy, vw, vh` en px) y un margen táctil por lado
 * (`zt, zr, zb, zl`): 10/6 px en un rótulo completo (`vm` = 2) y 11 px en un pin (`vm` = 1). Si dos zonas se tocan, los lados que se miran se
 * recortan hasta la mitad del hueco que hay entre las dos cajas visibles (nunca por debajo de 0), así cada toque cae en UNA sola etiqueta; una
 * etiqueta sin vecinos conserva su zona completa (≥ 44 px). Los márgenes salen en pasos de 2 px hacia abajo (la zona nunca crece de más y
 * no cambia a cada cuadro). `et` = lista de etiquetas, `idx` = cuáles están colocadas (Int16Array o arreglo), `n` = cuántas. No reserva memoria.
 */
export function ajustarZonasTactiles(et, idx, n) {
  for (let a = 0; a < n; a++) { const e = et[idx[a]], pin = e.vm === 1; e.zt = e.zb = pin ? 11 : 10; e.zr = e.zl = pin ? 11 : 6; }
  for (let a = 0; a < n; a++) {
    const A = et[idx[a]];
    for (let b = a + 1; b < n; b++) {
      const B = et[idx[b]];
      const ox = Math.min(A.vx + A.vw + A.zr, B.vx + B.vw + B.zr) - Math.max(A.vx - A.zl, B.vx - B.zl);
      const oy = Math.min(A.vy + A.vh + A.zb, B.vy + B.vh + B.zb) - Math.max(A.vy - A.zt, B.vy - B.zt);
      if (ox <= 0 || oy <= 0) continue;
      const gx = Math.max(A.vx - (B.vx + B.vw), B.vx - (A.vx + A.vw)), gy = Math.max(A.vy - (B.vy + B.vh), B.vy - (A.vy + A.vh));
      if (gx >= gy) {
        const m = Math.max(0, gx) / 2;
        if (A.vx <= B.vx) { if (A.zr > m) A.zr = m; if (B.zl > m) B.zl = m; } else { if (B.zr > m) B.zr = m; if (A.zl > m) A.zl = m; }
      } else {
        const m = Math.max(0, gy) / 2;
        if (A.vy <= B.vy) { if (A.zb > m) A.zb = m; if (B.zt > m) B.zt = m; } else { if (B.zb > m) B.zb = m; if (A.zt > m) A.zt = m; }
      }
    }
  }
  for (let a = 0; a < n; a++) {
    const e = et[idx[a]];
    const pin = e.vm === 1, dt = pin ? 11 : 10, dr = pin ? 11 : 6, q = (v, d) => (v >= d ? d : Math.floor(v / 2) * 2);
    const t = q(e.zt, dt), r = q(e.zr, dr), b = q(e.zb, dt), l = q(e.zl, dr);
    e.zt = t; e.zr = r; e.zb = b; e.zl = l;
    if (e.zk0 !== t || e.zk1 !== r || e.zk2 !== b || e.zk3 !== l) {
      e.zk0 = t; e.zk1 = r; e.zk2 = b; e.zk3 = l;
      const st = e.el && e.el.style;
      if (st) { st.setProperty('--zt', `${-t}px`); st.setProperty('--zr', `${-r}px`); st.setProperty('--zb', `${-b}px`); st.setProperty('--zl', `${-l}px`); }
    }
  }
}

/**
 * El mapa pequeño de «Armar mi viaje» (vista previa): los estados con sus colores, la línea del viaje en su orden y cada lugar con su número.
 * `crearMiniMapa(mapa)` arma los estados una vez y devuelve `(puntos) => svg`, con `puntos` = [{ x, z, n }] en unidades de mundo.
 */
export function crearMiniMapa(mapa) {
  const geo = geometriaEstados(mapa);
  const base = geo.estados.map((e) => `<path d="${e.d}" fill="${e.color}"/>`).join('');
  return (puntos) => {
    const pts = (Array.isArray(puntos) ? puntos : []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z));
    const linea = lineaAPath(pts);
    const marcas = pts.map((p, i) => `<g><circle cx="${f2(p.x)}" cy="${f2(p.z)}" r="4.6" fill="#6b4fc4" stroke="#fff" stroke-width="1.2"/><text x="${f2(p.x)}" y="${f2(p.z + 2.1)}" text-anchor="middle" font-size="6" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${Number.isInteger(p.n) ? p.n : i + 1}</text></g>`).join('');
    return `<svg class="cm-mini-svg" viewBox="${-ANCHO / 2} ${-FONDO / 2} ${ANCHO} ${FONDO}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><rect x="${-ANCHO / 2}" y="${-FONDO / 2}" width="${ANCHO}" height="${FONDO}" fill="${MAR}"/>${base}${linea ? `<path d="${linea}" fill="none" stroke="#6b4fc4" stroke-width="1.6" stroke-dasharray="3 2.4" stroke-linecap="round" stroke-linejoin="round"/>` : ''}${marcas}</svg>`;
  };
}

/** Un monito sencillo de respaldo (si la vista no manda el suyo). */
const MONITO_BASICO = `<svg viewBox="0 0 40 64" width="40" height="64" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><circle cx="20" cy="13" r="10" fill="#e8b48a"/><path d="M8 12a12 12 0 0 1 24 0c-4-3-8-4-12-4s-8 1-12 4Z" fill="#4a2e1b"/><rect x="9" y="25" width="22" height="22" rx="9" fill="#2e8b83"/><rect x="11" y="45" width="7" height="14" rx="3" fill="#4a2e1b"/><rect x="22" y="45" width="7" height="14" rx="3" fill="#4a2e1b"/></svg>`;

// ------------------------------------------------------------------ montaje
/**
 * @param contenedor  el elemento donde vive el mapa (la escena lo llena por completo)
 * @param o { mapa, mundo, camino?, juego, monito?, opciones: { reducir, svgMonito: () => html, margenes: { arriba, abajo }, alFallar } }
 * @returns la escena plana (`tipo:'plano'`) con la misma API que la 3D, o null si falta algo imprescindible
 */
export async function montarPlano(contenedor, { mapa, mundo, camino = null, juego, monito = null, opciones = {} } = {}) {
  if (!contenedor || typeof contenedor.appendChild !== 'function') throw new TypeError('montarPlano: falta el contenedor');
  if (!mapa || !Array.isArray(mapa.estados)) throw new TypeError('montarPlano: falta el mapa');
  if (!mundo || !Array.isArray(mundo.paradas)) throw new TypeError('montarPlano: falta el mundo');
  if (!juego || !juego.jugador || typeof juego.ruta !== 'function') throw new TypeError('montarPlano: falta el juego');
  const op = opciones && typeof opciones === 'object' ? opciones : {};
  const doc = contenedor.ownerDocument || document;
  const win = doc.defaultView || window;
  void monito;

  // ---------------------------------------------------------------- datos
  const paradas = mundo.paradas.filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z));
  const NP = paradas.length;
  const datos = new Map(((camino && camino.paradas) || []).map((p) => [p.id, p]));
  const idsRuta = Array.isArray(camino && camino.ruta) ? camino.ruta : paradas.filter((p) => p.nivel === 'ruta').map((p) => p.id);
  const numRuta = new Map(idsRuta.map((id, i) => [id, i + 1]));
  const porId = new Map(paradas.map((p, i) => [p.id, i]));
  const J = juego.jugador;
  const T = mundo.terreno || {};

  // ---------------------------------------------------------------- nodos
  const geo = geometriaEstados(mapa);
  const raiz = doc.createElement('div');
  raiz.className = 'cmp';
  raiz.dataset.modo = 'seguir';
  const puntosSvg = paradas.map((p) => `<path class="cmp-punto ${p.nivel === 'destino' ? 'cmp-p-destino' : 'cmp-p-ruta'}" data-id="${esc(p.id)}" d="M${f2(p.x)} ${f2(p.z)}h.001"/>`).join('');
  const rutaD = lineaAPath(Array.isArray(mundo.ruta) && mundo.ruta.length ? mundo.ruta : idsRuta.map((id) => { const i = porId.get(id); return i === undefined ? null : [paradas[i].x, paradas[i].z]; }).filter(Boolean));
  raiz.innerHTML = `<svg class="cmp-svg" xmlns="http://www.w3.org/2000/svg" role="img" focusable="false" aria-label="${esc(u('Mapa plano de México con tu monito. Arrastra para recorrerlo y pellizca para acercar.', 'A flat map of Mexico with your little traveler. Drag to move around and pinch to zoom.'))}">
    <g class="cmp-mundo">
      <path class="cmp-sombra" d="${geo.todo}" transform="translate(.35 .5)"/>
      ${geo.estados.map((e) => `<path class="cmp-estado" fill="${e.color}" d="${e.d}"/>`).join('')}
      <path class="cmp-ruta-fondo" d="${rutaD}"/>
      <path class="cmp-ruta" d="${rutaD}"/>
      <path class="cmp-viaje" d=""/>
      <path class="cmp-nav" d=""/>
      <g class="cmp-halos"></g>
      <g class="cmp-puntos">${puntosSvg}</g>
    </g></svg>`;
  const svg = raiz.querySelector('svg'), gMundo = raiz.querySelector('.cmp-mundo'), pViaje = raiz.querySelector('.cmp-viaje'), pNav = raiz.querySelector('.cmp-nav'), gHalos = raiz.querySelector('.cmp-halos');
  const puntos = [...raiz.querySelectorAll('.cmp-punto')];
  const caja = doc.createElement('div');
  caja.className = 'cmp-etiquetas';
  caja.setAttribute('role', 'group');
  caja.setAttribute('aria-label', u('Lugares del mapa', 'Places on the map'));
  const yo = doc.createElement('div');
  yo.className = 'cmp-yo';
  yo.setAttribute('aria-hidden', 'true');
  const yoDibujo = doc.createElement('div');
  yoDibujo.className = 'cmp-yo-dibujo';
  const ponerMonito = () => { let h = ''; try { h = typeof op.svgMonito === 'function' ? String(op.svgMonito() || '') : ''; } catch { h = ''; } yoDibujo.innerHTML = h || MONITO_BASICO; };
  ponerMonito();
  yo.appendChild(yoDibujo);
  // Mientras se maneja, la marca es el vehículo (🚗 o 🏍️) en lugar del monito (SPEC §14.1); con su texto para lector de pantalla.
  const yoVeh = doc.createElement('div');
  yoVeh.className = 'cmp-yo-veh';
  yoVeh.setAttribute('aria-hidden', 'true');
  yoVeh.style.cssText = 'position:absolute;left:0;top:0;width:40px;height:64px;display:none;align-items:flex-end;justify-content:center;font-size:34px;line-height:1;transform-origin:50% 100%';
  yo.appendChild(yoVeh);
  raiz.append(caja, yo);
  const posPrevia = contenedor.style.position;
  let posCambiada = false;
  try { if (win.getComputedStyle(contenedor).position === 'static') { contenedor.style.position = 'relative'; posCambiada = true; } } catch { /* sin estilos: se deja */ }
  contenedor.appendChild(raiz);
  const limpiarNodos = () => { raiz.remove(); if (posCambiada) contenedor.style.position = posPrevia; };

  // ---------------------------------------------------------------- estado de la vista
  let destruido = false, pausado = false, enPantalla = true, raf = 0, ultTs = 0, tTotal = 0, forzar = true;
  let reducirOp = !!op.reducir, reducir = reducirOp;
  const mql = typeof win.matchMedia === 'function' ? win.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mql && mql.matches) reducir = true;
  raiz.classList.toggle('cmp-quieto', reducir);
  const escuchas = [];
  const escuchar = (destino, tipo, fn, opc) => { if (!destino) return; destino.addEventListener(tipo, fn, opc); escuchas.push({ destino, tipo, fn, opc }); };
  const oyentesCuadro = [], oyentesFallo = [];

  let W = 0, H = 0;
  const base = { arriba: fin(op.margenes && op.margenes.arriba, 0), abajo: fin(op.margenes && op.margenes.abajo, 0), izq: 0, der: 0 };
  const res = { arriba: 0, abajo: 0, izq: 0, der: 0 };          // lo que tapa una hoja (meta)
  const efec = { arriba: 0, abajo: 0, izq: 0, der: 0 };         // lo que se aplica (suavizado)
  let px0 = 0, py0 = 0, libreW = 1, libreH = 1;
  const V = { cx: fin(J.x, 0), cz: fin(J.z, 0), s: 12 };        // la vista actual
  const M = { cx: V.cx, cz: V.cz, s: V.s };                     // a dónde va
  let modo = 'seguir', paradaId = null, seleccion = null, enPostal = false;
  const desf = { x: 0, z: 0 };                                  // cuánto se corrió la persona del centro del modo
  let kz = 1;                                                   // cuánto acercó o alejó (multiplica la escala del modo)
  let sFit = 4, sSeg = 12;

  function efecLimite(k) { efec[k] = Math.max(base[k], res[k]); }
  function recalcularMarco() {
    libreW = Math.max(120, W - efec.izq - efec.der);
    libreH = Math.max(120, H - efec.arriba - efec.abajo);
    px0 = efec.izq + libreW / 2; py0 = efec.arriba + libreH / 2;
    sFit = escalaAjustada(libreW, libreH);
    sSeg = escalaSeguir(libreW, libreH);
  }
  const centroDelModo = () => {
    if (modo === 'mapa') return { x: 0, z: 0 };
    if (modo === 'parada' && paradaId !== null) { const p = paradas[porId.get(paradaId)]; if (p) return { x: p.x, z: p.z }; }
    return { x: fin(J.x, 0), z: fin(J.z, 0) };
  };
  const escalaDelModo = () => (modo === 'mapa' ? sFit : modo === 'parada' ? Math.max(S_PARADA, sSeg) : sSeg);
  const sMinima = () => Math.min(sFit, escalaDelModo());
  function calcularMeta() {
    const c = centroDelModo(), cc = limitarCentro(c.x + desf.x, c.z + desf.z);
    M.cx = cc.x; M.cz = cc.z; M.s = clamp(escalaDelModo() * kz, sMinima(), S_MAX);
  }
  /** Después de mover la vista con el dedo: se anota cuánto se separó del centro del modo y de su escala. */
  function anotarDesfase() {
    const c = centroDelModo();
    desf.x = V.cx - c.x; desf.z = V.cz - c.z;
    kz = V.s / escalaDelModo();
  }
  function saltar() { calcularMeta(); V.cx = M.cx; V.cz = M.cz; V.s = M.s; forzar = true; }

  function medir() {
    const r = contenedor.getBoundingClientRect(), w = Math.floor(r.width), h = Math.floor(r.height);
    if (w === W && h === H) return;
    W = w; H = h; recalcularMarco(); forzar = true;
    if (W > 0 && H > 0 && ultTs === 0 && !raf) saltar();
    evaluar();
  }
  let ro = null, io = null;
  if (typeof win.ResizeObserver === 'function') { ro = new win.ResizeObserver(medir); ro.observe(contenedor); } else escuchar(win, 'resize', medir);
  if (typeof win.IntersectionObserver === 'function') { io = new win.IntersectionObserver((es) => { const v = es.length ? es[es.length - 1].isIntersecting : true; if (v !== enPantalla) { enPantalla = v; evaluar(); } }); io.observe(contenedor); }
  escuchar(doc, 'visibilitychange', () => evaluar());
  const hayCuadroUtil = () => !destruido && !pausado && !doc.hidden && enPantalla && W > 0 && H > 0;
  function evaluar() {
    if (hayCuadroUtil()) { if (!raf) { ultTs = 0; raf = win.requestAnimationFrame(cuadro); } }
    else if (raf) { win.cancelAnimationFrame(raf); raf = 0; }
  }

  // ---------------------------------------------------------------- etiquetas HTML (los mismos botones que en 3D)
  const et = new Array(NP);
  const claseBase = (p) => `cmp-et cmp-${p.nivel === 'destino' ? 'destino' : 'ruta'}`;
  let viajeSet = new Set(), viajeRef = null, viajeOrden = new Map();
  let resalte = null;
  function refrescarEtiqueta(i) {
    const e = et[i], p = paradas[i];
    let sello = false;
    try { sello = !!juego.tieneSello(p.id); } catch { sello = false; }
    const d = datos.get(p.id), nombre = (d && d.ciudad) || bonito(p.id);
    const n = numRuta.get(p.id), v = viajeOrden.get(p.id);
    const txt = sello ? '✓' : v ? String(v) : n ? String(n) : '';
    if (e.pinTxt !== txt) { e.pinTxt = txt; e.pin.textContent = txt; }
    if (e.nombre !== nombre) { e.nombre = nombre; e.nom.textContent = nombre; }
    e.clBase = `${claseBase(p)}${sello ? ' cmp-sello' : ''}${v ? ' cmp-viaje-n' : ''}`;
    const aria = [nombre];
    if (n) aria.push(u(`parada ${n} de ${idsRuta.length}`, `stop ${n} of ${idsRuta.length}`));
    if (v) aria.push(u(`en tu viaje, lugar ${v}`, `in your trip, place ${v}`));
    if (sello) aria.push(u('con sello', 'stamped'));
    aria.push(u('caminar hasta aquí', 'walk here'));
    const a = aria.join(', ');
    if (e.aria !== a) { e.aria = a; e.el.setAttribute('aria-label', a); }
    e.clase = ''; e.marcas = -1;
    const dot = puntos[i];
    if (dot) dot.setAttribute('class', `cmp-punto ${p.nivel === 'destino' ? 'cmp-p-destino' : 'cmp-p-ruta'}${sello ? ' cmp-p-sello' : ''}${v ? ' cmp-p-viaje' : ''}${resalte && !resalte.has(p.id) ? ' cmp-p-dim' : ''}`);
    forzar = true;
  }
  for (let i = 0; i < NP; i++) {
    const p = paradas[i], el = doc.createElement('button');
    el.type = 'button'; el.className = claseBase(p); el.dataset.id = p.id; el.dataset.m = '2'; el.style.visibility = 'hidden';
    const cj = doc.createElement('span'); cj.className = 'cmp-caja';
    const pin = doc.createElement('span'); pin.className = 'cmp-pin'; pin.setAttribute('aria-hidden', 'true');
    const nom = doc.createElement('span'); nom.className = 'cmp-nom'; nom.setAttribute('aria-hidden', 'true');
    cj.append(pin, nom); el.appendChild(cj); caja.appendChild(el);
    et[i] = { el, cj, pin, nom, id: p.id, nivel: p.nivel === 'destino' ? 'destino' : 'ruta', w: 80, h: 26, modo: 0, marcas: -1, imp: false, clase: '', clBase: '', pinTxt: null, nombre: null, aria: null, tx: NaN, ty: NaN, sx: 0, sy: 0, prio: 0 };
  }
  function actualizarViaje() {
    const ids = typeof (juego.viaje && juego.viaje.activo) === 'function' ? juego.viaje.activo() : null;
    if (ids === viajeRef) return false;
    viajeRef = ids; viajeSet = new Set(ids || []); viajeOrden = new Map((ids || []).map((id, k) => [id, k + 1]));
    // la línea del viaje: los destinos unidos por tierra, en su orden
    const pts = [];
    let prev = null;
    for (const id of ids || []) {
      const i = porId.get(id); if (i === undefined) continue;
      const p = paradas[i];
      if (prev) {
        let seg = [];
        try { seg = typeof T.camino === 'function' ? T.camino(prev.x, prev.z, p.x, p.z) || [] : [[prev.x, prev.z], [p.x, p.z]]; } catch { seg = [[prev.x, prev.z], [p.x, p.z]]; }
        for (const q of seg) pts.push(q);
      } else pts.push([p.x, p.z]);
      prev = p;
    }
    pViaje.setAttribute('d', lineaAPath(pts));
    for (let i = 0; i < NP; i++) refrescarEtiqueta(i);
    return true;
  }
  actualizarViaje();
  for (let i = 0; i < NP; i++) refrescarEtiqueta(i);
  // Se mide el ancho de cada rótulo una vez (con el nombre puesto): después el cuadro no toca el layout.
  for (let i = 0; i < NP; i++) {
    const e = et[i], b = e.cj.getBoundingClientRect();
    if (b.width > 0) { e.w = Math.ceil(b.width); e.h = Math.ceil(b.height) || 26; } else e.w = Math.ceil(30 + String(e.nombre || '').length * 6.6);
    e.el.style.visibility = ''; e.el.dataset.m = '0';
  }
  const idBoton = (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest('button[data-id]') : null; return b ? b.dataset.id : null; };
  escuchar(caja, 'click', (ev) => { const id = idBoton(ev); if (id && !destruido) { try { juego.autocaminar(id); } catch { /* el juego no pudo: no se rompe el mapa */ } } });

  // ---------------------------------------------------------------- eventos del juego
  const quitarEvento = typeof juego.alEvento === 'function' ? juego.alEvento((ev) => {
    if (!ev || destruido) return;
    if (ev.tipo === 'sello') { const i = porId.get(ev.id); if (i !== undefined) refrescarEtiqueta(i); }
    forzar = true;
  }) : () => {};

  // ---------------------------------------------------------------- entrada: arrastrar, pellizcar, rueda y teclas +/−
  const punteros = new Map();
  let arr = null, pell = null;
  const rectRaiz = () => raiz.getBoundingClientRect();
  function panPx(dx, dy) {
    V.cx -= dx / V.s; V.cz -= dy / V.s;
    const c = limitarCentro(V.cx, V.cz); V.cx = c.x; V.cz = c.z;
    anotarDesfase(); calcularMeta(); forzar = true;
  }
  function pellizcar() {
    const [a, b] = [...punteros.values()];
    const r = rectRaiz(), d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
    return { d, mx, my };
  }
  function iniciarPellizco() {
    const q = pellizco0();
    pell = { d0: Math.max(8, q.d), s0: V.s, wx: (q.mx - px0) / V.s + V.cx, wz: (q.my - py0) / V.s + V.cz };
  }
  const pellizco0 = pellizcar;
  function moverPellizco() {
    if (!pell || punteros.size < 2) return;
    const q = pellizcar();
    const ns = clamp(pell.s0 * (q.d / pell.d0), sMinima(), S_MAX);
    V.s = ns; V.cx = pell.wx - (q.mx - px0) / ns; V.cz = pell.wz - (q.my - py0) / ns;
    const c = limitarCentro(V.cx, V.cz); V.cx = c.x; V.cz = c.z;
    anotarDesfase(); calcularMeta(); forzar = true;
  }
  function alBajar(ev) {
    if (destruido || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    punteros.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (punteros.size === 1) arr = { id: ev.pointerId, ux: ev.clientX, uy: ev.clientY, activo: false };
    else if (punteros.size === 2) {
      if (arr && arr.activo) { try { raiz.releasePointerCapture(arr.id); } catch { /* ya no la tenía */ } }
      arr = null; iniciarPellizco();
      try { raiz.setPointerCapture(ev.pointerId); } catch { /* sin captura */ }
    }
  }
  function alMover(ev) {
    const p = punteros.get(ev.pointerId);
    if (!p) return;
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX; p.y = ev.clientY;
    if (pell) { moverPellizco(); return; }
    if (!arr || arr.id !== ev.pointerId) return;
    if (!arr.activo) {
      if (Math.hypot(ev.clientX - arr.ux, ev.clientY - arr.uy) < UMBRAL_ARRASTRE) return;
      arr.activo = true;
      try { raiz.setPointerCapture(ev.pointerId); } catch { /* sin captura */ }
      raiz.classList.add('cmp-arrastra');
      panPx(ev.clientX - arr.ux, ev.clientY - arr.uy); // lo recorrido hasta cruzar el umbral
      return;
    }
    panPx(dx, dy);
  }
  function alSoltar(ev) {
    if (!punteros.delete(ev.pointerId)) return;
    if (punteros.size < 2) pell = null;
    if (arr && arr.id === ev.pointerId) arr = null;
    if (!punteros.size) raiz.classList.remove('cmp-arrastra');
    try { raiz.releasePointerCapture(ev.pointerId); } catch { /* ya no la tenía */ }
  }
  function alRueda(ev) {
    if (destruido) return;
    ev.preventDefault();
    const r = rectRaiz(), k = Math.exp(-clamp(fin(ev.deltaY, 0), -240, 240) * 0.0016);
    anclarZoom(V, px0, py0, ev.clientX - r.left, ev.clientY - r.top, V.s * k, sMinima(), S_MAX);
    anotarDesfase(); calcularMeta(); forzar = true;
  }
  const escribiendo = (ev) => { const el = ev.target; return !!(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(el.tagName || ''))); };
  function alTecla(ev) {
    if (destruido || ev.ctrlKey || ev.metaKey || ev.altKey || escribiendo(ev)) return;
    const k = ev.key;
    if (k !== '+' && k !== '=' && k !== '-' && k !== '_') return;
    anclarZoom(V, px0, py0, px0, py0, V.s * (k === '+' || k === '=' ? 1.25 : 0.8), sMinima(), S_MAX);
    anotarDesfase(); calcularMeta(); forzar = true;
    ev.preventDefault();
  }
  escuchar(raiz, 'pointerdown', alBajar);
  escuchar(raiz, 'pointermove', alMover);
  escuchar(raiz, 'pointerup', alSoltar);
  escuchar(raiz, 'pointercancel', alSoltar);
  escuchar(raiz, 'lostpointercapture', alSoltar);
  escuchar(raiz, 'wheel', alRueda, { passive: false });
  escuchar(win, 'keydown', alTecla);

  // ---------------------------------------------------------------- el cuadro
  const reparto = crearRepartidor(Math.max(8, NP * 2));
  const orden = new Int16Array(Math.max(1, NP));
  const colocadas = new Int16Array(Math.max(1, NP));
  const tmp = { x: 0, y: 0 };
  let ultTx = NaN, ultTy = NaN, ultS = NaN, ultMonoX = NaN, ultMonoY = NaN, ultVolteo = 0, ultCerca = null, cercaId = null, ultNavRef = null;

  function aplicarVista() {
    const tx = px0 - V.cx * V.s, ty = py0 - V.cz * V.s;
    if (!(Math.abs(tx - ultTx) <= 0.04) || !(Math.abs(ty - ultTy) <= 0.04) || !(Math.abs(V.s - ultS) <= 1e-4)) { // con «!(… <=)» el primer cuadro (NaN) también se aplica
      ultTx = tx; ultTy = ty; ultS = V.s;
      gMundo.setAttribute('transform', `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${V.s.toFixed(4)})`);
      return true;
    }
    return false;
  }
  function cintaNavegarAlDia() {
    const rt = juego.ruta();
    const ref = rt && Array.isArray(rt.puntos) ? rt.puntos : null;
    if (ref === ultNavRef) return;
    ultNavRef = ref;
    pNav.setAttribute('d', ref ? lineaAPath(ref) : '');
  }
  function actualizarEtiquetas() {
    const mapaLejos = modo === 'mapa' || V.s < D_ETIQ_LEJOS;
    const jx = fin(J.x, 0), jz = fin(J.z, 0);
    let nc = 0, masCercana = -1, mcd = Infinity;
    for (let i = 0; i < NP; i++) { const p = paradas[i], d = (p.x - jx) ** 2 + (p.z - jz) ** 2; if (d < mcd) { mcd = d; masCercana = i; } }
    for (let i = 0; i < NP; i++) {
      const e = et[i], p = paradas[i];
      const resO = !!(resalte && resalte.has(p.id)), enViaje = viajeSet.has(p.id);
      const importante = e.nivel === 'ruta' || resO || enViaje || p.id === seleccion || p.id === cercaId || i === masCercana;
      e.imp = importante;
      mundoAPantalla(p.x, p.z, V, px0, py0, tmp);
      const dentro = tmp.x > -60 && tmp.x < W + 60 && tmp.y > -20 && tmp.y < H + 90;
      if (!dentro || (mapaLejos && !importante)) { ponerModo(e, 0); continue; }
      e.sx = tmp.x; e.sy = tmp.y;
      const marcas = (resO ? 1 : 0) | (resalte && !resO ? 2 : 0) | (p.id === cercaId ? 4 : 0) | (p.id === seleccion ? 8 : 0);
      if (marcas !== e.marcas || e.clase === '') {
        e.marcas = marcas;
        e.clase = `${e.clBase}${marcas & 1 ? ' cmp-res' : ''}${marcas & 2 ? ' cmp-dim' : ''}${marcas & 4 ? ' cmp-cerca' : ''}${marcas & 8 ? ' cmp-sel' : ''}`;
        e.el.className = e.clase;
      }
      const dd = Math.hypot(p.x - jx, p.z - jz);
      e.prio = (p.id === seleccion ? 1000 : p.id === cercaId ? 900 : resO ? 500 : 0) + (enViaje ? 250 : 0) + (e.nivel === 'ruta' ? 120 : 40) - Math.min(dd, 200) * 0.2 + (e.modo === 2 ? 14 : 0);
      let j = nc++;
      while (j > 0 && et[orden[j - 1]].prio < e.prio) { orden[j] = orden[j - 1]; j--; }
      orden[j] = i;
    }
    reparto.reiniciar();
    let nColoc = 0;
    for (let k = 0; k < nc; k++) {
      const e = et[orden[k]];
      const m = reparto.colocar(e.sx, e.sy, e.w, e.h, e.imp);
      if (m === 0) { ponerModo(e, 0); continue; }
      ponerModo(e, m);
      const ww = m === 2 ? e.w : 24, hh = m === 2 ? e.h : 24;
      const tx = Math.round((e.sx - ww / 2) * 2) / 2, ty = Math.round((e.sy - hh - 5) * 2) / 2;
      if (tx !== e.tx || ty !== e.ty) { e.tx = tx; e.ty = ty; e.el.style.transform = `translate(${tx}px,${ty}px)`; }
      e.vx = tx; e.vy = ty + ((e.marcas & 4) ? -80 : 0); e.vw = ww; e.vh = hh; e.vm = m; colocadas[nColoc++] = orden[k];
    }
    ajustarZonasTactiles(et, colocadas, nColoc); // los toques de dos etiquetas vecinas no se encimen
  }
  function ponerModo(e, m) {
    if (e.modo === m) return;
    e.modo = m; e.el.dataset.m = String(m);
    if (m !== 0) e.tx = e.ty = NaN;
  }
  let modoMarca = 'pie';
  /** Cambia la marca entre el monito y el vehículo solo cuando cambia el modo (nada de DOM por cuadro). */
  function ponerMarca() {
    const m = J.modo === 'carro' || J.modo === 'moto' ? J.modo : 'pie';
    if (m === modoMarca) return;
    modoMarca = m;
    const veh = m !== 'pie';
    yoDibujo.style.display = veh ? 'none' : '';
    yoVeh.style.display = veh ? 'flex' : 'none';
    yoVeh.textContent = m === 'carro' ? '🚗' : m === 'moto' ? '🏍️' : '';
    if (veh) {
      yo.setAttribute('role', 'img');
      yo.setAttribute('aria-label', m === 'carro' ? u('Vas manejando tu carro', 'You are driving your car') : u('Vas manejando tu moto', 'You are riding your motorcycle'));
      yo.removeAttribute('aria-hidden');
    } else { yo.removeAttribute('role'); yo.removeAttribute('aria-label'); yo.setAttribute('aria-hidden', 'true'); }
    ultMonoX = NaN; // fuerza a reponer la marca (y su volteo) en el siguiente cuadro
  }
  function ponerMonitoEnPantalla(bob) {
    ponerMarca();
    mundoAPantalla(fin(J.x, 0), fin(J.z, 0), V, px0, py0, tmp);
    // mira hacia donde camina (solo se voltea; es un dibujo de frente)
    const dirX = Math.sin(fin(J.rumbo, 0));
    const volteo = J.moviendo && Math.abs(dirX) > 0.3 ? (dirX < 0 ? -1 : 1) : ultVolteo || 1;
    const x = Math.round(tmp.x * 2) / 2, y = Math.round((tmp.y + bob) * 2) / 2;
    if (x !== ultMonoX || y !== ultMonoY || volteo !== ultVolteo) {
      ultMonoX = x; ultMonoY = y; ultVolteo = volteo;
      yo.style.transform = `translate(${x - ANCHO_MONO / 2}px,${y - ALTO_MONO + 4}px)`;
      if (yoDibujo.dataset.v !== String(volteo)) { yoDibujo.dataset.v = String(volteo); yoDibujo.style.transform = volteo < 0 ? 'scaleX(-1)' : 'none'; }
      if (yoVeh.dataset.v !== String(volteo)) { yoVeh.dataset.v = String(volteo); yoVeh.style.transform = volteo > 0 ? 'scaleX(-1)' : 'none'; } // los emojis miran a la izquierda
    }
  }

  function dibujarCuadro(dtReal, dt) {
    for (let i = 0; i < oyentesCuadro.length; i++) { try { oyentesCuadro[i](dt, tTotal); } catch (e) { try { console.warn('plano: alCuadro falló', e); } catch { /* sin consola */ } } }
    if (destruido) return;
    cercaId = juego.cerca();
    // si la persona se corrió del monito y este camina, la vista vuelve sola (despacio; con «reducir», de golpe)
    if (modo === 'seguir' && !arr && !pell && (desf.x || desf.z) && (J.moviendo || juego.caminando())) {
      if (reducir) { desf.x = desf.z = 0; } else { const k = Math.exp(-dt * 5); desf.x *= k; desf.z *= k; if (Math.abs(desf.x) + Math.abs(desf.z) < 0.01) desf.x = desf.z = 0; }
    }
    calcularMeta();
    // el espacio que tapa una hoja se suaviza (con «reducir», salta)
    let cambioMarco = false;
    for (const k of ['arriba', 'abajo', 'izq', 'der']) {
      const meta = Math.max(base[k], res[k]);
      if (efec[k] !== meta) {
        efec[k] = reducir || Math.abs(meta - efec[k]) < 0.5 ? meta : efec[k] + (meta - efec[k]) * (1 - Math.exp(-dt * 12));
        cambioMarco = true;
      }
    }
    if (cambioMarco) recalcularMarco();
    if (reducir) { V.cx = M.cx; V.cz = M.cz; V.s = M.s; }
    else {
      const kc = 1 - Math.exp(-dt * (modo === 'seguir' ? 14 : 9)), ks = 1 - Math.exp(-dt * 9);
      V.cx += (M.cx - V.cx) * kc; V.cz += (M.cz - V.cz) * kc;
      V.s = Math.exp(Math.log(V.s) + (Math.log(M.s) - Math.log(V.s)) * ks);
    }
    const movio = aplicarVista();
    if (movio || forzar || cambioMarco || cercaId !== ultCerca) { actualizarEtiquetas(); ultCerca = cercaId; }
    actualizarViaje(); cintaNavegarAlDia();
    const bob = !reducir && J.moviendo && modoMarca === 'pie' ? -Math.abs(Math.sin(tTotal * 9)) * ID_BOB : 0;
    ponerMonitoEnPantalla(bob);
    forzar = false;
    void dtReal;
  }

  function cuadro(ts) {
    raf = 0;
    if (!hayCuadroUtil()) return;
    raf = win.requestAnimationFrame(cuadro);
    if (!ultTs) ultTs = ts;
    const dtReal = (ts - ultTs) / 1000;
    ultTs = ts;
    const dt = clamp(dtReal, 0, DT_MAX);
    tTotal += dt;
    try { dibujarCuadro(dtReal, dt); fallos = 0; }
    catch (err) {
      try { console.warn('plano: error en el cuadro', err); } catch { /* sin consola */ }
      if (++fallos >= 8) { pausado = true; evaluar(); for (const f of oyentesFallo.slice()) { try { f('error'); } catch { /* idem */ } } }
    }
  }
  let fallos = 0;

  // ---------------------------------------------------------------- API (la misma que la escena 3D)
  function ponerModoVista(nuevo, id = null) {
    modo = nuevo; paradaId = id; raiz.dataset.modo = nuevo;
    desf.x = desf.z = 0; kz = 1;
    calcularMeta(); forzar = true;
  }
  function fijarReducir(b) {
    reducir = !!b; reducirOp = reducir;
    raiz.classList.toggle('cmp-quieto', reducir);
    if (reducir) saltar();
    forzar = true;
  }
  function modoMapa(b = true) {
    seleccion = null; enPostal = false;
    ponerModoVista(b ? 'mapa' : 'seguir');
  }
  function enfocar(id) {
    const i = porId.get(id);
    if (i === undefined) return false;
    seleccion = id;
    ponerModoVista('parada', id);
    return true;
  }
  function entrar(id) { const ok = enfocar(id); if (ok) enPostal = true; return ok; }
  function salir() { enPostal = false; seleccion = null; ponerModoVista('seguir'); }
  function resaltar(ids) {
    const lista = Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : null;
    resalte = lista && lista.length ? new Set(lista) : null;
    gHalos.innerHTML = resalte ? [...resalte].map((id) => { const i = porId.get(id); return i === undefined ? '' : `<circle class="cmp-halo" cx="${f2(paradas[i].x)}" cy="${f2(paradas[i].z)}" r="1.45"/>`; }).join('') : '';
    for (let i = 0; i < NP; i++) refrescarEtiqueta(i);
    forzar = true;
  }
  function reservar({ abajo = 0, arriba = 0, izq = 0, der = 0 } = {}) {
    res.abajo = Math.max(0, fin(abajo, 0)); res.arriba = Math.max(0, fin(arriba, 0)); res.izq = Math.max(0, fin(izq, 0)); res.der = Math.max(0, fin(der, 0));
    if (reducir) { for (const k of ['arriba', 'abajo', 'izq', 'der']) efecLimite(k); recalcularMarco(); calcularMeta(); }
    forzar = true;
  }
  /** Lo que tapa el HUD fijo (barras de arriba y de abajo): el monito y el «país entero» se centran en el espacio libre. */
  function margenes({ arriba = 0, abajo = 0 } = {}) {
    base.arriba = Math.max(0, fin(arriba, 0)); base.abajo = Math.max(0, fin(abajo, 0));
    for (const k of ['arriba', 'abajo']) efecLimite(k);
    recalcularMarco(); calcularMeta(); forzar = true;
  }
  function cambiarMonito() { ponerMonito(); forzar = true; return true; }

  const camara = {
    get modo() { return modo; },
    yaw: () => 0,
    saltar,
    reducirMovimiento: fijarReducir,
    seguir() { /* la vista sigue sola al jugador: aquí no hace falta */ },
    estado: () => ({ modo, vista: { cx: V.cx, cz: V.cz, s: V.s }, meta: { cx: M.cx, cz: M.cz, s: M.s }, kz, desfase: { x: desf.x, z: desf.z }, escalas: { fit: sFit, seguir: sSeg } }),
    destruir() { /* lo hace montarPlano.destruir */ },
  };

  function destruir() {
    if (destruido) return;
    destruido = true;
    if (raf) win.cancelAnimationFrame(raf);
    raf = 0;
    try { quitarEvento(); } catch { /* ya no está */ }
    for (const { destino, tipo, fn, opc } of escuchas) { try { destino.removeEventListener(tipo, fn, opc); } catch { /* ya no está */ } }
    escuchas.length = 0;
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    oyentesCuadro.length = 0; oyentesFallo.length = 0; punteros.clear();
    limpiarNodos();
  }

  // ---------------------------------------------------------------- arranque
  for (const k of ['arriba', 'abajo', 'izq', 'der']) efecLimite(k);
  medir();
  if (W > 0 && H > 0) { recalcularMarco(); saltar(); try { dibujarCuadro(0, 0); } catch (err) { try { console.warn('plano: primer cuadro', err); } catch { /* sin consola */ } } }
  evaluar();
  void svg; void enPostal; void ahora;

  return {
    tipo: 'plano', canvas: null, etiquetas: caja, camara, elemento: raiz,
    entrar, salir, modoMapa, enfocar, resaltar, reservar, margenes, cambiarMonito, reducirMovimiento: fijarReducir,
    pausar(b = true) { pausado = !!b; if (!pausado) forzar = true; evaluar(); },
    alCuadro(fn) { if (typeof fn !== 'function') return () => {}; oyentesCuadro.push(fn); return () => { const i = oyentesCuadro.indexOf(fn); if (i >= 0) oyentesCuadro.splice(i, 1); }; },
    alFallar(fn) { if (typeof fn !== 'function') return () => {}; oyentesFallo.push(fn); return () => { const i = oyentesFallo.indexOf(fn); if (i >= 0) oyentesFallo.splice(i, 1); }; },
    yaw: () => 0,
    modo: () => modo,
    hora() { /* el plano no cambia con la hora */ },
    calidad() { /* ni con la calidad */ },
    estadisticas: () => ({ fps: 0, objetos: NP, nivel: 0, cuadros: 0, omitidos: 0, cpu: 0, ahorro: false }),
    destruir,
  };
}
