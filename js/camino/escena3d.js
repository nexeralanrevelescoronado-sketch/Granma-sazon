// Escena 3D del camino por México (SPEC §4.6, §8.3, §8.6): el pegamento entre el renderer, la cámara, el mundo, el monito y el juego.
// Código propio, sin librerías. Dibujo con volumen hecho con código (no es una foto).
//
// QUÉ HACE CADA CUADRO (en este orden)
//   1. Llama a los `alCuadro(fn)` que registró la vista (ahí la vista corre `juego.paso(dt, entrada)`: un solo bucle y una sola pausa).
//   2. Lee `juego.jugador`, suaviza el giro y la altura del monito sobre el relieve, y mueve la cámara (seguir / mapa / parada).
//   3. Arma la lista de objetos: capas del mundo, emblemas, monito, sombras de contacto, nubes, halos de resalte y las cintas de
//      «navegar» (`juego.ruta()`) y «Mi viaje» (`juego.viaje.activo()`), que se reponen SOLO cuando cambia su trayecto.
//   4. Coloca las ETIQUETAS HTML de cada parada (botones) proyectadas desde la cámara, sin que se encimen de forma ilegible.
//
// PRESUPUESTO DE DIBUJO (SPEC §1: ≤ 80 llamadas): todos los emblemas fijos van en UNA malla (otra para los atenuados por el filtro);
// sus partes móviles se dibujan una por una solo cerca de la cámara (y con movimiento permitido); de lejos van fundidas en pose de reposo.
//
// MOVIMIENTO (SPEC §1): con `reducir` no se animan nubes, olas ni partes móviles de los emblemas, el halo no late y la cámara salta;
// lo que la persona provoca (caminar, arrastrar la cámara) sí se mueve. Con la pestaña oculta o fuera de pantalla el bucle se pausa.
// Con `reducir`, además, un cuadro idéntico al anterior no se vuelve a dibujar (nada se mueve solo: no hay nada que gastar).
//
// DESVIACIONES / EXTENSIONES respecto al SPEC (todas opcionales; no cambian nada de lo que otros módulos esperan):
//   - `montarEscena(contenedor, { mundo, camino, monito, juego, opciones })`: `camino` (data/camino.json) da el nombre de cada ciudad
//     y el orden de la ruta para las etiquetas; sin él se usan los ids. `opciones` admite además `alFallar(motivo)`, `hora`, `calidadAuto`.
//   - `montarEscena(…, { viajero, vehiculos: { carro, moto } })` (SPEC §14): `viajero` tiene el mismo contrato que `monito` (si no viene, se usa el
//     monito: todo como antes) y `vehiculos` son los de `vehiculo-camino.js`. Se suben a la GPU una sola vez; el estacionado se dibuja en su lugar
//     con su sombra de contacto y el que se maneja, en la posición del jugador, con la persona encima (moto) o adentro (carro: se desvanece al
//     cerrar la puerta). El gesto de subir y bajar (≤ 0,5 s, ease-out) lo lleva esta escena al oír los eventos `subir` y `bajar` del juego.
//   - API extra: `cambiarViajero(v)` y `cambiarVehiculos({carro, moto})` (como `cambiarMonito`), `yaw()` (para el joystick), `reservar({abajo,arriba,izq,der})` (px que tapa una hoja: la escena corre el encuadre),
//     `margenes({arriba,abajo})` (px que tapan las barras fijas del HUD: el monito se encuadra en el espacio libre),
//     `cambiarMonito(m)` (al ganar un accesorio), `hora(h)`, `calidad(n)`, `reducirMovimiento(b)`, `estadisticas()`, `alFallar(fn)`.
//   - El CSS de las etiquetas lo inyecta este módulo (clases `cm3d-*`) y lo quita al destruir; así no depende de css/camino.css.
import { m4, clamp } from './mates.js';
import { crearRenderer, mallaSombra } from './render.js';
import { crearCamara, proyectarConMatriz } from './camara.js';
import { crearRitmo, crearGobernador } from './ritmo.js';
import { unir, transformar, teñir, toro, cilindro } from './mallas.js';
import { u } from '../state.js';
import { ajustarZonasTactiles } from './plano.js';
import { crearParticulas, PRESUPUESTO, TOPE, DIST_MAX_CAMARA_HOJAS } from './particulas.js';
import { asientoDe } from './viajera.js';

// ------------------------------------------------------------------ constantes de ajuste
const COLOR_NAVEGAR = '#ff6f59', COLOR_VIAJE = '#7a5cd6';   // cinta de «navegar» (coral) y de «Mi viaje» (violeta); la ruta es dorada
const COLOR_ATENUADO = '#d6dde3', K_ATENUADO = 0.58;          // cuánto se aclara y se desatura un emblema que no coincide con el filtro
const D_MOVILES = 46;        // por debajo de esta distancia de cámara las partes móviles se animan una por una
const MAX_MOVILES = 24;      // tope de partes móviles dibujadas por cuadro
const MAX_SOMBRAS = 10;      // sombras de contacto de emblemas cercanos (la del monito va aparte)
const D_NUBES = [22, 46];    // las nubes se funden entre estas distancias de cámara (cerca estorbarían la vista)
const MAX_ET_PUEBLOS = 8;   // etiquetas de pueblos ligeros a la vez (se reutilizan)
const D_ET_PUEBLOS = 62;    // con la cámara más lejos que esto (como las paradas no importantes), los pueblos se ven sin nombre
const D_ETIQ_TODAS = 62;     // más cerca: etiquetas de todas las paradas cercanas; más lejos: solo las importantes
const ALTURA_FOCO = 0.6;     // la cámara mira a la altura del pecho del monito
const PX_MONO = 48;          // alto mínimo (px CSS) con el que se ve el monito: en pantallas verticales la cámara se aleja y sin esto sería un puntito
const K_MONO_MAX = 3.2;      // cuánto puede crecer el monito para cumplirlo (más lejos, ya se ve el punto «tú estás aquí»)
const PX_YO = 26;            // por debajo de este alto el monito se ve diminuto: sale la marca «tú estás aquí»
const YAW_LADO = 1.2;        // rad (~69°): al enfocar un lugar donde está el monito, la cámara lo mira desde este ángulo y el monito no tapa el emblema
const DT_MAX = 0.05;
const DUR_GESTO = 0.5;       // s: subir o bajar de un vehículo (SPEC §14.2: ≤ 0,6 s), con ease-out
const ALEJA_VEL = 0.4;       // en vehículo la cámara se aleja hasta 40 % más a toda velocidad (SPEC §14.1)
const ALEJA_FIJA = 1.2;      // con «reducir movimiento»: distancia fija en vehículo, sin animar
const CADERA_MONITO = 0.46;  // altura de la cadera del monito (no se sienta): se «sienta» a media altura del cuerpo
const TIPOS_V = ['carro', 'moto']; // constante: nada de arreglos nuevos dentro del bucle de dibujo
const MAX_DIST_VEH = 70;     // un vehículo estacionado más lejos que esto del foco no se dibuja
const FACTOR_GRUPO = 0.41;     // en «Todo el mapa» los pines amontonados se agrupan mientras se pueda acercar más (0,4 es lo más cerca)
const UMBRAL_ACTIVIDAD = 1e-4; // un cambio menor que esto entre dos cuadros (la cola de un resorte de la cámara) no cuenta como movimiento
let recordada = null;          // { n, tope, techo }: la calidad que aguantó este aparato en la última visita (memoria de la sesión, no se guarda)
const MS_LENTO = 24, SEG_LENTO = 1.6;   // cuadros > 24 ms sostenidos durante este tiempo bajan la calidad un escalón
const ESPERA_CONTEXTO = 3000;           // si el contexto perdido no vuelve en 3 s se avisa para pasar al plano
const ID_ESTILO = 'cm3d-estilo';

const CSS = `
.cm3d-lienzo{position:absolute;inset:0;width:100%;height:100%;display:block;background:#bfe0f2;outline:none;touch-action:none}
.cm3d-etiquetas{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:layout paint}
.cm3d-et{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;pointer-events:none;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform}
.cm3d-et[data-m="0"]{display:none}
.cm3d-caja{position:relative;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px 0 3px;border-radius:13px;background:rgba(255,248,235,.96);color:#4A2E1B;border:1px solid rgba(74,46,27,.3);box-shadow:0 1px 0 rgba(74,46,27,.22),0 4px 10px rgba(30,20,10,.28);font:700 12px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.01em;white-space:nowrap;pointer-events:auto;transform-origin:50% 100%}
.cm3d-caja::before{content:"";position:absolute;inset:var(--zt,-10px) var(--zr,-6px) var(--zb,-10px) var(--zl,-6px)}
.cm3d-caja::after{content:"";position:absolute;left:50%;bottom:-5px;width:8px;height:8px;margin-left:-4px;background:inherit;border:inherit;border-top:0;border-left:0;transform:rotate(45deg) scale(.85);border-radius:0 0 3px 0;z-index:-1}
.cm3d-pin{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#A8412B;color:#fff;font-size:11px;font-weight:800}
.cm3d-destino .cm3d-pin{background:#256F69}
.cm3d-destino .cm3d-pin::after{content:"";width:6px;height:6px;border-radius:50%;background:#fff}
.cm3d-viaje .cm3d-pin{background:#6b4fc4}
.cm3d-sello .cm3d-pin{background:#2F7D4F}
.cm3d-et[data-m="1"]{z-index:1}
.cm3d-et[data-m="1"] .cm3d-nom{display:none}
.cm3d-et[data-m="1"] .cm3d-caja{padding:0;width:24px;height:24px;border-radius:50%;justify-content:center}
.cm3d-et[data-m="1"] .cm3d-caja::before{inset:var(--zt,-11px) var(--zr,-11px) var(--zb,-11px) var(--zl,-11px)}
.cm3d-et[data-m="1"] .cm3d-caja::after{display:none}
.cm3d-res .cm3d-caja{background:#F2A93B;border-color:#8F3A27;transform:scale(1.14)}
.cm3d-dim{opacity:.4}
.cm3d-cerca .cm3d-caja,.cm3d-sel .cm3d-caja{box-shadow:0 0 0 3px rgba(46,139,131,.75),0 4px 10px rgba(30,20,10,.28)}
.cm3d-res,.cm3d-cerca,.cm3d-sel{z-index:2}
.cm3d-et:focus-visible .cm3d-caja{outline:3px solid #256F69;outline-offset:2px}
/* globito de un grupo de lugares amontonados en «Todo el mapa»: tocarlo acerca el mapa ahí */
.cm3d-grupo{position:absolute;left:0;top:0;display:none;min-width:26px;height:26px;margin:0;padding:0 7px;border:2px solid #fff;border-radius:13px;background:#256F69;color:#fff;font:800 12px/22px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center;white-space:nowrap;pointer-events:auto;cursor:pointer;z-index:3;box-shadow:0 2px 6px rgba(30,20,10,.35);-webkit-tap-highlight-color:transparent;touch-action:manipulation;will-change:transform}
.cm3d-grupo::before{content:"";position:absolute;inset:-9px}
.cm3d-grupo[data-v="1"]{display:block}
.cm3d-grupo:focus-visible{outline:3px solid #A8412B;outline-offset:2px}
/* pueblos ligeros: pin pequeño con su nombre (sin número ni sello) */
.cm3d-pueblo .cm3d-caja{height:22px;padding:0 8px 0 2px;font-size:11px;background:rgba(255,252,244,.94)}
.cm3d-pueblo .cm3d-pin{width:18px;height:18px;background:#C98B2E;font-size:11px}
.cm3d-yo{position:absolute;left:0;top:0;width:18px;height:18px;margin:0;border-radius:50%;background:#2E8B83;border:3px solid #fff;box-shadow:0 2px 6px rgba(30,20,10,.4);pointer-events:none;will-change:transform;display:none}
@media (prefers-reduced-motion:no-preference){
  .cm3d-et{transition:opacity 200ms cubic-bezier(.23,1,.32,1)}
  .cm3d-caja{transition:transform 200ms cubic-bezier(.23,1,.32,1)}
  .cm3d-et:active .cm3d-caja{transition-duration:120ms}
}
@media (prefers-reduced-motion:no-preference){.cm3d-grupo{transition:scale 120ms cubic-bezier(.23,1,.32,1)}.cm3d-grupo:active{scale:.94}}
@media (hover:hover) and (pointer:fine){.cm3d-et:hover .cm3d-caja{transform:scale(1.06)}.cm3d-res:hover .cm3d-caja{transform:scale(1.18)}}
.cm3d-et:active .cm3d-caja{transform:scale(.96)}
.cm3d-quieto .cm3d-et,.cm3d-quieto .cm3d-caja,.cm3d-quieto .cm3d-grupo{transition:none!important}
`;

// ------------------------------------------------------------------ utilidades pequeñas
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const suave01 = (t) => { const k = t <= 0 ? 0 : t >= 1 ? 1 : t; return k * k * (3 - 2 * k); };
const pausaCorta = () => new Promise((r) => setTimeout(r, 0));
/** Ángulo más corto entre dos rumbos (−π, π]. */
const difAng = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
const bonito = (id) => String(id || '').replace(/-/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const vacia = (m) => !m || !m.pos || m.pos.length === 0 || !m.idx || m.idx.length === 0;

/** Escribe T(x,y,z)·Ry(ry)·Rx(rx)·S(k) en `o` sin reservar memoria (la misma cuenta que m4.componer). */
function matPose(o, x, y, z, ry, rx, k) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  o[0] = cy * k; o[1] = 0; o[2] = -sy * k; o[3] = 0;
  o[4] = sy * sx * k; o[5] = cx * k; o[6] = cy * sx * k; o[7] = 0;
  o[8] = sy * cx * k; o[9] = -sx * k; o[10] = cy * cx * k; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
/** T(x,y,z)·Ry(ry)·S(sx,1,sz) sin reservar memoria: la sombra de contacto de un vehículo, un óvalo girado hacia donde mira. */
function matSombraOrientada(o, x, y, z, ry, sx, sz) {
  const c = Math.cos(ry), sn = Math.sin(ry);
  o[0] = c * sx; o[1] = 0; o[2] = -sn * sx; o[3] = 0; o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0; o[8] = sn * sz; o[9] = 0; o[10] = c * sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
/** Traslación pura en `o` sin reservar memoria. */
function matTrasl(o, x, y, z) {
  o[0] = 1; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 0; o[5] = 1; o[6] = 0; o[7] = 0; o[8] = 0; o[9] = 0; o[10] = 1; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
const sentable = (m) => m.partes.some((pt) => pt.id === 'espinillaI'); // la excursionista se sienta; el monito no (queda de pie a media altura)
const esVeh = (t) => t === 'carro' || t === 'moto';
/** T(x,y,z)·S(sx,sy,sz) sin reservar memoria. */
function matEsc(o, x, y, z, sx, sy, sz) {
  o[0] = sx; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 0; o[5] = sy; o[6] = 0; o[7] = 0; o[8] = 0; o[9] = 0; o[10] = sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}

// ------------------------------------------------------------------ montaje
/**
 * @param contenedor  elemento donde vive la escena (se le pone `position:relative` si estaba estático)
 * @param opciones    { reducir, ligero, hora, calidadAuto, alFallar }
 * (también `viajero` y `vehiculos: { carro, moto }` en el objeto de arriba, SPEC §14)
 * @returns la escena, o null si no hay WebGL
 */
export async function montarEscena(contenedor, { mundo, camino = null, monito, viajero = null, vehiculos = null, juego, opciones = {} } = {}) {
  if (!contenedor || typeof contenedor.appendChild !== 'function') throw new TypeError('montarEscena: falta el contenedor');
  if (!mundo || !Array.isArray(mundo.capas) || !Array.isArray(mundo.paradas)) throw new TypeError('montarEscena: falta el mundo');
  const personaje = viajero && typeof viajero.pose === 'function' && Array.isArray(viajero.partes) ? viajero : monito; // quien viaja: la viajera o, si no viene, el monito de siempre
  if (!personaje || typeof personaje.pose !== 'function' || !Array.isArray(personaje.partes)) throw new TypeError('montarEscena: falta el monito');
  if (!juego || !juego.jugador || typeof juego.ruta !== 'function') throw new TypeError('montarEscena: falta el juego');
  const op = opciones && typeof opciones === 'object' ? opciones : {};
  const doc = contenedor.ownerDocument || document;
  // Si algo lanza a medio armar, se deshace lo que ya existía (renderer y contexto WebGL, oyentes, <style>, nodos) y se relanza: no queda nada colgado.
  const sobras = [];
  try {

  // ---------------------------------------------------------------- nodos
  const lienzo = doc.createElement('canvas');
  lienzo.className = 'cm3d-lienzo';
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute('aria-label', u('Mapa 3D de México con tu monito. Arrastra para girar, pellizca para acercar.', 'A 3D map of Mexico with your little traveler. Drag to turn, pinch to zoom.'));
  const caja = doc.createElement('div');
  caja.className = 'cm3d-etiquetas';
  caja.setAttribute('role', 'group');
  caja.setAttribute('aria-label', u('Lugares del mapa', 'Places on the map'));
  const marcaYo = doc.createElement('div');
  marcaYo.className = 'cm3d-yo';
  marcaYo.setAttribute('aria-hidden', 'true');
  let estilo = doc.getElementById(ID_ESTILO), estiloMio = false;
  if (!estilo) { estilo = doc.createElement('style'); estilo.id = ID_ESTILO; estilo.textContent = CSS; doc.head.appendChild(estilo); estiloMio = true; }
  const posPrevia = contenedor.style.position;
  let posCambiada = false;
  try { if ((doc.defaultView || window).getComputedStyle(contenedor).position === 'static') { contenedor.style.position = 'relative'; posCambiada = true; } } catch { /* sin estilos: se deja */ }
  contenedor.appendChild(lienzo);
  caja.appendChild(marcaYo);
  contenedor.appendChild(caja);
  const limpiarNodos = () => {
    lienzo.remove(); caja.remove();
    if (estiloMio && estilo.parentNode) estilo.remove();
    if (posCambiada) contenedor.style.position = posPrevia;
  };
  sobras.push(limpiarNodos);

  // ---------------------------------------------------------------- renderer
  const ligero = !!op.ligero;
  const r = crearRenderer(lienzo, { dpiMax: ligero ? 1.25 : 2, pixelesMax: ligero ? 1.1e6 : 2.2e6, antialias: !ligero });
  if (!r) { limpiarNodos(); return null; }
  sobras.push(() => r.destruir());

  let destruido = false, pausado = false, enPantalla = true, raf = 0, ultTs = 0, tTotal = 0, tPose = 0;
  let reducirOp = !!op.reducir, reducir = reducirOp;
  const mql = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mql && mql.matches) reducir = true;
  caja.classList.toggle('cm3d-quieto', reducir);

  const escuchas = [];     // [{ destino, tipo, fn, opc }] para quitarlos todos al destruir
  const escuchar = (destino, tipo, fn, opc) => { if (!destino) return; destino.addEventListener(tipo, fn, opc); escuchas.push({ destino, tipo, fn, opc }); };
  sobras.push(() => { for (const { destino, tipo, fn, opc } of escuchas) { try { destino.removeEventListener(tipo, fn, opc); } catch { /* ya no está */ } } escuchas.length = 0; });
  const oyentesCuadro = [], oyentesFallo = [];
  const avisarFallo = (motivo) => { for (const f of oyentesFallo.slice()) { try { f(motivo); } catch { /* un oyente que falla no tumba a los demás */ } } if (typeof op.alFallar === 'function') { try { op.alFallar(motivo); } catch { /* idem */ } } };

  // ---------------------------------------------------------------- cámara (nace «saltada» sobre el monito: sin viaje desde el origen)
  const T = mundo.terreno || {};
  const alturaEn = (x, z) => fin(typeof T.alturaSuave === 'function' ? T.alturaSuave(x, z) : typeof T.altura === 'function' ? T.altura(x, z) : 0, 0);
  const J = juego.jugador;
  let rumboS = fin(J.rumbo, 0), yS = alturaEn(fin(J.x, 0), fin(J.z, 0));
  const camara = crearCamara({ canvas: lienzo, mundo: { ancho: fin(mundo.ancho, 160), fondo: fin(mundo.fondo, 102.4) }, reducir: true });
  sobras.push(() => camara.destruir());
  camara.seguir(fin(J.x, 0), fin(J.z, 0), rumboS, yS + ALTURA_FOCO);
  camara.reducirMovimiento(reducir);

  // ---------------------------------------------------------------- escena (cielo, luz, niebla)
  const fijarAmbiente = (a) => r.fijarEscena({ cielo: a.cielo, luz: a.luz, niebla: a.niebla, nubes: 0.3 });
  fijarAmbiente({ cielo: mundo.cielo, luz: mundo.luz, niebla: mundo.niebla });

  // ---------------------------------------------------------------- datos de las paradas
  const paradas = mundo.paradas.filter((p) => p && typeof p.id === 'string' && Number.isFinite(p.x) && Number.isFinite(p.z));
  const NP = paradas.length;
  const datos = new Map(((camino && camino.paradas) || []).map((p) => [p.id, p]));
  const idsRuta = Array.isArray(camino && camino.ruta) ? camino.ruta : paradas.filter((p) => p.nivel === 'ruta').map((p) => p.id);
  const numRuta = new Map(idsRuta.map((id, i) => [id, i + 1]));
  const porId = new Map(paradas.map((p, i) => [p.id, i]));

  // Mallas de cada parada, ya colocadas en el mundo (se hacen una vez; el filtro solo las reparte en dos grupos).
  const posEst = new Array(NP), posMov = new Array(NP), dimEst = new Array(NP), dimMov = new Array(NP);
  const Tp = new Array(NP);
  for (let i = 0; i < NP; i++) {
    const p = paradas[i], em = p.emblema || { estatica: null, moviles: [], altura: 2 };
    Tp[i] = m4.trasladar(p.x, fin(p.y, 0), p.z);
    posEst[i] = em.estatica ? transformar(em.estatica, Tp[i]) : null;
    posMov[i] = (em.moviles || []).map((mv) => transformar(mv.malla, m4.multiplicar(Tp[i], mv.anima(0))));
  }
  await pausaCorta();
  if (destruido) return null;
  const atenuar = (m) => teñir(m, COLOR_ATENUADO, K_ATENUADO);

  // ---------------------------------------------------------------- subir mallas
  const capasGL = [];
  for (const c of mundo.capas) { if (vacia(c.malla)) continue; const id = r.subir(c.malla); if (id >= 0) capasGL.push({ id, programa: c.programa === 'agua' ? 'agua' : 'solido', nombre: c.id }); }
  const subirVacia = () => r.subir({ pos: new Float32Array(9), nor: Float32Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0), col: new Float32Array(9), idx: Uint16Array.of(0, 1, 2) }, { dinamica: true });
  // Grupos de emblemas fijos: «normal» (todos, o los que coinciden con el filtro) y «atenuado» (el resto); lo mismo para las partes móviles en reposo.
  const gr = { estN: subirVacia(), estA: subirVacia(), movN: subirVacia(), movA: subirVacia(), halo: subirVacia(), aro: subirVacia(), n: [0, 0, 0, 0, 0, 0] };
  // Partes móviles: una malla por parte, en el origen de su emblema (se dibujan una por una solo cerca de la cámara).
  const movOrigen = paradas.map((p) => ((p.emblema && p.emblema.moviles) || []).map((mv) => r.subir(mv.malla)));
  const matMov = paradas.map((p) => ((p.emblema && p.emblema.moviles) || []).map(() => new Float32Array(16)));

  // Sombras de contacto y marca del monito.
  const idSombra = r.subir(mallaSombra());
  const idAnillo = r.subir(toro(0.52, 0.05, 5, 28, '#fff8e7'));
  // partículas (fase 3): polvo en los pasos y hojas con el viento. Dos mallas fijas que se reescriben cada cuadro; si el aparato no las
  // puede dibujar, la escena sigue igual sin ellas. Con «reducir movimiento» no existen (ni se simulan ni se dibujan).
  const sisPart = crearParticulas();
  const hPolvo = typeof r.subirParticulas === 'function' ? r.subirParticulas(TOPE.polvo) : null;
  const hHojas = hPolvo ? r.subirParticulas(TOPE.hojas) : null;
  const obPolvo = { tinte: [0.96, 0.89, 0.76], haz: [0.25, 0, 0] }, obHojas = { tinte: [0.88, 0.62, 0.24], haz: [0.07, 0, 0] };   // haz[0] = tamaño máximo de un cuadrito
  const cupoPart = { polvo: 0, hojas: 0 }, ctxPart = { x: 0, z: 0, suelo: alturaEn, enAgua: false, escala: 1, t: 0, cupo: cupoPart, polvoOk: false, hojasOk: false, arboles: mundo.arboles || null };
  const mMono = new Float32Array(16), mAnillo = new Float32Array(16), mSombraMono = new Float32Array(16);
  const mSombraE = Array.from({ length: MAX_SOMBRAS }, () => new Float32Array(16));

  // Monito.
  let mono = personaje, idsMono = [];
  const bufMono = [];
  let ordenPose = [];   // posición de cada parte de `pose()` dentro de `partes` (casi siempre la misma, pero no se asume)
  const subirMonito = () => {
    idsMono = mono.partes.map((pt) => r.subir(pt.malla));
    bufMono.length = 0; for (let i = 0; i < mono.partes.length; i++) bufMono.push(new Float32Array(16));
    const p0 = mono.pose(0, 0); ordenPose = p0.map((q, i) => { const k = mono.partes.findIndex((pt) => pt.id === q.id); return k >= 0 ? k : i; });
  };
  const quitarMonito = () => { for (const id of idsMono) r.quitar(id); idsMono = []; };
  subirMonito();
  if (typeof mono.fijarReducir === 'function') mono.fijarReducir(reducir);

  // Vehículos (SPEC §14): el carro y la moto, subidos una sola vez. Cada uno lleva su estado reutilizable (nada se reserva por cuadro).
  const vehs = { carro: null, moto: null };
  const mVeh = new Float32Array(16), mAsiento = new Float32Array(16), mPers = new Float32Array(16), mSombraV = [new Float32Array(16), new Float32Array(16)];
  const quitarVehiculo = (t) => { const e = vehs[t]; if (e) { for (const id of e.ids) r.quitar(id); vehs[t] = null; } };
  function subirVehiculo(t, v) {
    quitarVehiculo(t);
    if (!v || typeof v.pose !== 'function' || !Array.isArray(v.partes) || !v.partes.length || v.partes[0].id !== 'cuerpo' || !v.asiento || !fin(v.largo, 0) || !fin(v.ancho, 0) || !fin(v.radioRueda, 0)) return;
    const e = { v, tipo: t, ids: v.partes.map((pt) => r.subir(pt.malla)), buf: v.partes.map(() => new Float32Array(16)), orden: [],
      est: { x: 0, y: 0, z: 0, rumbo: 0, inclina: 0, cabeceo: 0, giroRuedas: 0, volante: 0 }, px: NaN, pz: NaN, velPrev: 0, cabS: 0, incS: 0, volS: 0, mundo: { x: 0, y: 0, z: 0, rumbo: 0 } };
    e.orden = v.pose(e.est).map((q, i) => { const k = v.partes.findIndex((pt) => pt.id === q.id); return k >= 0 ? k : i; });
    if (typeof v.fijarReducir === 'function') v.fijarReducir(reducir);
    vehs[t] = e;
  }
  function subirVehiculos(vs) { const o = vs && typeof vs === 'object' ? vs : {}; subirVehiculo('carro', o.carro); subirVehiculo('moto', o.moto); }
  subirVehiculos(vehiculos);
  sobras.push(() => { quitarVehiculo('carro'); quitarVehiculo('moto'); });

  // Subir y bajar (SPEC §14.2): un gesto corto que lleva esta escena. `gesto` = { tipo, modo, t, dx, dz } mientras dura; con «reducir» no hay gesto.
  let gesto = null, alfaPers = 1, alejaS = 1;
  let ultJx = fin(J.x, 0), ultJz = fin(J.z, 0);   // dónde se dibujó la persona en el cuadro anterior (de ahí «camina» a la puerta al subir)

  // Nubes (las anima este módulo solo con movimiento permitido).
  const nubes = (mundo.nubes || []).filter((n) => n && n.malla && !vacia(n.malla)).map((n) => ({ id: r.subir(n.malla), x: n.x, y: n.y, z: n.z, vel: fin(n.vel, 0.3), m: m4.trasladar(n.x, n.y, n.z) }));

  // Cintas de «navegar» y de «Mi viaje»: una malla cada una que se REEMPLAZA solo al cambiar el trayecto.
  const cinta = { nav: { id: -1, ref: null, k: 1, activa: false }, viaje: { id: -1, ref: null, k: 1, activa: false } };
  let kCinta = 1;       // ancho de las cintas: más gruesas en el mapa de lejos (solo se reconstruyen al cambiar de modo)
  let versionCintas = 0;

  // ---------------------------------------------------------------- resalte por interés
  let resalte = null, versionRes = 0, sucioEmblemas = true;
  const esRes = (i) => !resalte || resalte.has(paradas[i].id);
  function reconstruirEmblemas() {
    sucioEmblemas = false;
    const eN = [], eA = [], mN = [], mA = [], halos = [], aros = [];
    for (let i = 0; i < NP; i++) {
      const res = esRes(i);
      if (posEst[i]) { if (res) eN.push(posEst[i]); else eA.push(dimEst[i] || (dimEst[i] = atenuar(posEst[i]))); }
      if (posMov[i].length) { if (res) mN.push(...posMov[i]); else mA.push(...(dimMov[i] || (dimMov[i] = posMov[i].map(atenuar)))); }
      if (resalte && res) {
        const p = paradas[i], y = fin(p.y, 0);
        halos.push(transformar(cilindro(1.45, 1.45, 0.03, 28, '#ffd86b'), m4.trasladar(p.x, y + 0.015, p.z)));
        aros.push(transformar(toro(1.42, 0.06, 4, 28, '#fff3b0'), m4.trasladar(p.x, y + 0.02, p.z)));
      }
    }
    const poner = (k, id, lista) => { const m = unir(lista); gr.n[k] = lista.length ? 1 : 0; if (lista.length) r.reemplazar(id, m); };
    poner(0, gr.estN, eN); poner(1, gr.estA, eA); poner(2, gr.movN, mN); poner(3, gr.movA, mA); poner(4, gr.halo, halos); poner(5, gr.aro, aros);
  }

  // ---------------------------------------------------------------- etiquetas HTML
  const et = new Array(NP);
  const claseBase = (p) => `cm3d-et cm3d-${p.nivel === 'destino' ? 'destino' : 'ruta'}`;
  let viajeSet = new Set(), viajeRef = null, viajeOrden = new Map();
  function refrescarEtiqueta(i) {
    const e = et[i], p = paradas[i];
    let sello = false;
    try { sello = !!juego.tieneSello(p.id); } catch { sello = false; }
    const d = datos.get(p.id), nombre = (d && d.ciudad) || bonito(p.id);
    const n = numRuta.get(p.id), v = viajeOrden.get(p.id);
    const txt = sello ? '✓' : v ? String(v) : n ? String(n) : '';
    if (e.pinTxt !== txt) { e.pinTxt = txt; e.pin.textContent = txt; }
    if (e.nombre !== nombre) { e.nombre = nombre; e.nom.textContent = nombre; }
    const cl = `${claseBase(p)}${sello ? ' cm3d-sello' : ''}${v ? ' cm3d-viaje' : ''}`;
    e.clBase = cl;
    const aria = [nombre];
    if (n) aria.push(u(`parada ${n} de ${idsRuta.length}`, `stop ${n} of ${idsRuta.length}`));
    if (v) aria.push(u(`en tu viaje, lugar ${v}`, `in your trip, place ${v}`));
    if (sello) aria.push(u('con sello', 'stamped'));
    aria.push(u('caminar hasta aquí', 'walk here'));
    const a = aria.join(', ');
    if (e.aria !== a) { e.aria = a; e.el.setAttribute('aria-label', a); }
    e.clase = ''; // fuerza a reaplicar las clases en el próximo cuadro
  }
  for (let i = 0; i < NP; i++) {
    const p = paradas[i], el = doc.createElement('button');
    el.type = 'button'; el.className = claseBase(p); el.dataset.id = p.id; el.dataset.m = '0';
    const cj = doc.createElement('span'); cj.className = 'cm3d-caja';
    const pin = doc.createElement('span'); pin.className = 'cm3d-pin'; pin.setAttribute('aria-hidden', 'true');
    const nom = doc.createElement('span'); nom.className = 'cm3d-nom'; nom.setAttribute('aria-hidden', 'true');
    cj.append(pin, nom); el.appendChild(cj); caja.appendChild(el);
    el.style.visibility = 'hidden'; el.dataset.m = '2';
    const gr = doc.createElement('button'); gr.type = 'button'; gr.className = 'cm3d-grupo'; gr.dataset.grupo = String(i); gr.dataset.v = '0'; caja.appendChild(gr);
    et[i] = { el, cj, pin, nom, gr, id: p.id, nivel: p.nivel === 'destino' ? 'destino' : 'ruta', w: 80, h: 26, modo: 0, marcas: -1, imp: false, fijo: false, clase: '', clBase: '', pinTxt: null, nombre: null, aria: null, tx: NaN, ty: NaN, sx: 0, sy: 0, prio: 0, ancla: fin(p.y, 0) + fin(p.emblema && p.emblema.altura, 2) + 0.25,
      gN: 0, gx: 0, gz: 0, gFirma: 0, gAria: -1, gDe: -1, gVis: false, gTx: NaN, gTy: NaN, gTxt: '', gcx: 0, gcz: 0 };
  }
  function actualizarViaje() {
    const ids = typeof juego.viaje?.activo === 'function' ? juego.viaje.activo() : null;
    if (ids === viajeRef) return false;
    viajeRef = ids; viajeSet = new Set(ids || []); viajeOrden = new Map((ids || []).map((id, k) => [id, k + 1]));
    return true;
  }
  actualizarViaje();
  for (let i = 0; i < NP; i++) refrescarEtiqueta(i);
  // Se mide el ancho de cada etiqueta una vez (con el nombre puesto): después el cuadro no toca el layout.
  for (let i = 0; i < NP; i++) { const b = et[i].cj.getBoundingClientRect(); if (b.width > 0) { et[i].w = Math.ceil(b.width); et[i].h = Math.ceil(b.height) || 26; } et[i].el.style.visibility = ''; et[i].el.dataset.m = '0'; }
  // ---------------------------------------------------------------- pueblos ligeros (SPEC §11)
  // Todos sus pines van en una sola malla. Se rotulan solo los más cercanos al punto que mira la cámara, con unas pocas etiquetas que se
  // reutilizan: así el mapa aguanta cientos de pueblos sin llenar la página de botones.
  const pueblos = Array.isArray(mundo.pueblos) ? mundo.pueblos.filter((q) => q && Number.isFinite(q.x) && Number.isFinite(q.z)) : [];
  const idPueblos = pueblos.length && mundo.mallaPueblos && !vacia(mundo.mallaPueblos) ? r.subir(mundo.mallaPueblos) : -1;
  const etP = [];
  for (let k = 0; k < Math.min(MAX_ET_PUEBLOS, pueblos.length); k++) {
    const el = doc.createElement('button'); el.type = 'button'; el.className = 'cm3d-et cm3d-pueblo'; el.dataset.m = '0'; el.dataset.pueblo = '';
    const cj = doc.createElement('span'); cj.className = 'cm3d-caja';
    const pin = doc.createElement('span'); pin.className = 'cm3d-pin'; pin.setAttribute('aria-hidden', 'true');
    const nom = doc.createElement('span'); nom.className = 'cm3d-nom'; nom.setAttribute('aria-hidden', 'true');
    cj.append(pin, nom); el.appendChild(cj); caja.appendChild(el);
    etP.push({ el, pin, nom, i: -1, vis: false, tx: NaN, ty: NaN });
  }
  const candP = [], dP = new Float64Array(pueblos.length), pu = new Float32Array(MAX_ET_PUEBLOS * 4);
  let npRes = 0; // rótulos de paradas ya colocados en este cuadro (los pueblos se acomodan alrededor)
  /** Rotula los pueblos más cercanos a lo que mira la cámara (solo de cerca: en «Todo el mapa» se ven sus pines, sin nombre). */
  function etiquetasPueblos(vp, foco, fx, fz) {
    if (!etP.length) return;
    const ver = camara.modo !== 'mapa' && foco < D_ET_PUEBLOS, R = clamp(foco * 0.9, 10, 40), R2 = R * R;
    candP.length = 0;
    if (ver) for (let i = 0; i < pueblos.length; i++) { const q = pueblos[i], d = (q.x - fx) ** 2 + (q.z - fz) ** 2; if (d < R2) { dP[i] = d; candP.push(i); } }
    if (candP.length > 1) candP.sort((a, b) => dP[a] - dP[b]);
    let nPu = 0, c = 0;
    for (let k = 0; k < etP.length; k++) {
      const e = etP[k];
      let vis = false;
      // cada etiqueta toma el siguiente pueblo cercano que sí quepa en pantalla
      while (!vis && c < candP.length) {
        const i = candP[c++], q = pueblos[i];
        proyectarConMatriz(vp, q.x, fin(q.y, 0) + 0.72, q.z, W, H, tmpP);
        // no se encima con los botones fijos de arriba y abajo ni con los rótulos de las paradas (un toque nunca cae en otro botón)
        const an = 34 + q.nombre.length * 7.2, x0 = tmpP.x - an / 2, x1 = tmpP.x + an / 2, y0 = tmpP.y - 26, y1 = tmpP.y;
        const ar = Math.max(fin(reservaHoja.arriba, 0), barraArriba), ab = Math.max(fin(reservaHoja.abajo, 0), barraAbajo);
        let libreP = tmpP.visible && x0 >= 4 && x1 <= W - 4 && y0 >= ar + 4 && y1 <= H - ab - 4;
        for (let r = 0; libreP && r < npRes; r++) if (x0 < rx1[r] && x1 > rx0[r] && y0 < ry1[r] && y1 > ry0[r]) libreP = false;
        for (let r = 0; libreP && r < nPu; r++) if (x0 < pu[r * 4 + 2] && x1 > pu[r * 4] && y0 < pu[r * 4 + 3] && y1 > pu[r * 4 + 1]) libreP = false;
        if (libreP) {
          pu[nPu * 4] = x0; pu[nPu * 4 + 1] = y0; pu[nPu * 4 + 2] = x1; pu[nPu * 4 + 3] = y1; nPu++;
          vis = true;
          if (e.i !== i) {
            e.i = i; e.pin.textContent = q.tipo === 'playa' ? '🌴' : '🏡'; e.nom.textContent = q.nombre; e.el.dataset.pueblo = q.id;
            e.el.setAttribute('aria-label', u(`${q.nombre}: ${q.tipo === 'playa' ? 'playa' : 'pueblo'}. Toca para ver qué es.`, `${q.nombre}: ${q.tipo === 'playa' ? 'beach' : 'town'}. Tap to see what it is.`));
          }
          if (!(Math.abs(tmpP.x - e.tx) <= 0.3 && Math.abs(tmpP.y - e.ty) <= 0.3)) { /* con NaN al inicio también entra */ e.tx = tmpP.x; e.ty = tmpP.y; e.el.style.transform = `translate(${tmpP.x.toFixed(1)}px,${tmpP.y.toFixed(1)}px) translate(-50%,-100%)`; }
        }
      }
      if (vis !== e.vis) { e.vis = vis; e.el.dataset.m = vis ? '2' : '0'; }
    }
  }
  const idBoton = (ev) => { const b = ev.target && ev.target.closest ? ev.target.closest('button[data-id]') : null; return b ? b.dataset.id : null; };
  escuchar(caja, 'click', (ev) => {
    if (destruido) return;
    const g = ev.target && ev.target.closest ? ev.target.closest('button[data-grupo]') : null;
    if (g) { abrirGrupo(+g.dataset.grupo); return; }
    const pb = ev.target && ev.target.closest ? ev.target.closest('button[data-pueblo]') : null;
    if (pb) { if (pb.dataset.pueblo && typeof op.alPueblo === 'function') { try { op.alPueblo(pb.dataset.pueblo); } catch { /* la hoja no se pudo abrir: no se rompe la escena */ } } return; }
    const id = idBoton(ev); if (id) { try { juego.autocaminar(id); } catch { /* el juego no pudo: no se rompe la escena */ } }
  });
  /** Tocar el globito «+N»: el mapa se acerca al centro del grupo (la mitad de lejos cada vez), y ahí los lugares ya se separan. */
  function abrirGrupo(i) {
    const e = et[i];
    if (!e || !e.gN || camara.modo !== 'mapa' || typeof camara.acercarMapa !== 'function') return;
    camara.acercarMapa(e.gcx, e.gcz, Math.max(0.4, fin(camara.factor && camara.factor(), 1) * 0.5));
    est.gruposAbiertos++; forzar = true;
  }

  let seleccion = null, enPostal = false, asoma = 0;
  let cercaId = null;

  /* ---- tocar un lugar del mundo (el emblema o su rincón, no solo la etiqueta) manda al monito para allá ---- */
  let alLugar = null; // lo pone la vista: la interfaz cierra hojas, sale del modo mapa y avisa «Rumbo a …»
  const RADIO_TOQUE = 40; // px CSS: el dedo no es un punto
  const tmpA = { x: 0, y: 0, visible: false, d: 0 }, tmpB = { x: 0, y: 0, visible: false, d: 0 };
  /** El lugar cuyo emblema (del suelo a lo alto) queda más cerca del toque (x, y en px del canvas), si hay uno a menos de RADIO_TOQUE. */
  function lugarEnPantalla(x, y) {
    let mejor = null, md = RADIO_TOQUE * RADIO_TOQUE;
    for (let i = 0; i < NP; i++) {
      const p = paradas[i];
      proyectarConMatriz(vpE, p.x, fin(p.y, 0), p.z, W, H, tmpA); // la matriz que se dibujó (con el corrimiento de encuadre), la misma de las etiquetas
      proyectarConMatriz(vpE, p.x, et[i].ancla, p.z, W, H, tmpB);
      if (!tmpA.visible && !tmpB.visible) continue;
      const sx = tmpB.x - tmpA.x, sy = tmpB.y - tmpA.y, l2 = sx * sx + sy * sy;
      const t = l2 > 1e-6 ? clamp(((x - tmpA.x) * sx + (y - tmpA.y) * sy) / l2, 0, 1) : 0;
      const dx = x - (tmpA.x + sx * t), dy = y - (tmpA.y + sy * t), d2 = dx * dx + dy * dy;
      if (d2 < md) { md = d2; mejor = p.id; }
    }
    return mejor;
  }
  const quitarToque = camara.alTocar((t) => {
    if (destruido || enPostal || W <= 0 || H <= 0) return;
    const b = lienzo.getBoundingClientRect(), id = lugarEnPantalla(t.x - b.left, t.y - b.top);
    if (!id) return;
    try { if (alLugar) alLugar(id); else juego.autocaminar(id); } catch { /* el juego no pudo: no se rompe la escena */ }
  });
  sobras.push(quitarToque);

  // ---------------------------------------------------------------- tamaño, visibilidad y bucle
  let W = 0, H = 0, forzar = true, ultMarco = 0;

  // ---------------------------------------------------------------- calidad adaptable
  // El gobernador (ritmo.js) baja un escalón con cuadros lentos sostenidos y prueba a subir cuando todo va holgado. Lo aprendido se recuerda
  // mientras la app siga abierta (solo en memoria, nada se guarda): al volver a entrar no se repite el tropiezo del principio.
  const calidadAuto = op.calidadAuto !== false;
  const techoCal = ligero ? 1 : 2;
  const gob = crearGobernador({ techo: techoCal, piso: 0, msLento: MS_LENTO, segLento: SEG_LENTO, recordado: calidadAuto && recordada && recordada.techo === techoCal ? recordada : null });
  let nivelCal = gob.nivel, ahorro = gob.ahorro, emaDib = 0;
  if (nivelCal !== 2) r.calidad(nivelCal);
  function medirCarga(d, paso) {
    if (!calidadAuto) return;
    const cambio = gob.medir(d, paso);
    if (!cambio) return;
    const nv = gob.nivel;
    if (nv !== nivelCal) { nivelCal = nv; r.calidad(nivelCal); }
    ahorro = gob.ahorro; forzar = true;
  }

  // ---------------------------------------------------------------- ritmo de dibujo (tope de cuadros por segundo)
  // Con actividad (dedo, teclas, monito o cámara en movimiento) ~60 cuadros/s aunque la pantalla sea de 120; en reposo ~30.
  const ritmo = crearRitmo();
  let tsCuadro = ahora(), ultRaf = 0, ultMedida = 0, medirSiguiente = false;
  const despertar = () => ritmo.despertar(ahora());
  for (const tipo of ['pointerdown', 'keydown', 'wheel', 'touchstart']) escuchar(doc, tipo, despertar, { capture: true, passive: true });

  function medir() {
    const rect = contenedor.getBoundingClientRect();
    const w = Math.floor(rect.width), h = Math.floor(rect.height);
    if (w === W && h === H) return;
    W = w; H = h;
    aplicarReserva();
    if (W > 0 && H > 0) r.redimensionar(W, H);
    forzar = true;
    evaluar();
  }
  let ro = null, io = null;
  sobras.push(() => { if (ro) ro.disconnect(); if (io) io.disconnect(); });
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(medir); ro.observe(contenedor); }
  else escuchar(window, 'resize', medir);
  if (typeof IntersectionObserver === 'function') { io = new IntersectionObserver((es) => { const v = es.length ? es[es.length - 1].isIntersecting : true; if (v !== enPantalla) { enPantalla = v; evaluar(); } }); io.observe(contenedor); }
  escuchar(doc, 'visibilitychange', () => evaluar());
  if (mql && typeof mql.addEventListener === 'function') escuchar(mql, 'change', () => fijarReducir(reducirOp || mql.matches));
  const hayCuadroUtil = () => !destruido && !pausado && !doc.hidden && enPantalla && W > 0 && H > 0 && !r.perdido();
  function evaluar() {
    if (hayCuadroUtil()) { if (!raf) { ultTs = 0; ultRaf = 0; ultMedida = 0; medirSiguiente = false; ritmo.reiniciar(); gob.respiro(0.6); raf = requestAnimationFrame(cuadro); } }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  // Contexto perdido: se espera hasta 3 s A QUE LA PESTAÑA SE VEA (con la pestaña oculta el plazo no corre: el navegador no devuelve el contexto
  // hasta que vuelve); si pasan sin que regrese, se avisa a la vista para que pase al mapa plano. Al volver a verse, el plazo empieza de nuevo.
  let temporizadorContexto = 0;
  const armarPlazoContexto = () => {
    clearTimeout(temporizadorContexto); temporizadorContexto = 0;
    if (destruido || doc.hidden || !r.perdido()) return;
    temporizadorContexto = setTimeout(() => { temporizadorContexto = 0; if (!destruido && !doc.hidden && r.perdido()) avisarFallo('contexto'); }, ESPERA_CONTEXTO);
  };
  sobras.push(() => clearTimeout(temporizadorContexto));
  r.alPerder(() => { forzar = true; evaluar(); armarPlazoContexto(); });
  r.alRecuperar(() => { clearTimeout(temporizadorContexto); temporizadorContexto = 0; forzar = true; sucioEmblemas = true; evaluar(); });
  escuchar(doc, 'visibilitychange', armarPlazoContexto);

  // ---------------------------------------------------------------- eventos del juego
  let saludoHasta = 0, celebrarHasta = 0, relojEv = 0;
  const quitarEvento = typeof juego.alEvento === 'function' ? juego.alEvento((ev) => {
    if (!ev || destruido) return;
    if (ev.tipo === 'llegar') saludoHasta = relojEv + 1.8;
    if (ev.tipo === 'sello') { celebrarHasta = relojEv + 1.8; const i = porId.get(ev.id); if (i !== undefined) refrescarEtiqueta(i); }
    if (ev.tipo === 'pasaporte') celebrarHasta = relojEv + 3.2;
    if ((ev.tipo === 'subir' || ev.tipo === 'bajar') && esVeh(ev.vehiculo)) {
      gesto = reducir ? null : { tipo: ev.tipo, modo: ev.vehiculo, t: 0, dx: ultJx, dz: ultJz };
      if (reducir) alfaPers = ev.tipo === 'subir' && ev.vehiculo === 'carro' ? 0 : 1;
    }
    forzar = true;
  }) : () => {};
  sobras.push(() => { try { quitarEvento(); } catch { /* ya no está */ } if (raf) cancelAnimationFrame(raf); raf = 0; });

  // ---------------------------------------------------------------- piezas del cuadro (memoria de trabajo: nada se reserva por cuadro)
  const pool = [], objetos = [];
  let nPool = 0;
  function ob(id, programa, modelo, tinte, alfa, decal, haz) {
    let o = pool[nPool];
    if (!o) o = pool[nPool] = { id: 0, modelo: null, tinte: null, programa: 'solido', alfa: NaN, decal: false, haz: null };
    nPool++; o.id = id; o.programa = programa; o.modelo = modelo; o.tinte = tinte || null; o.alfa = alfa === undefined ? NaN : alfa; o.decal = !!decal; o.haz = haz || null;
    objetos.push(o);
  }
  const Ps = new Float32Array(16), vpE = new Float32Array(16);
  const off = { x: 0, y: 0, tx: 0, ty: 0 };           // corrimiento del encuadre (en NDC) cuando una hoja tapa parte de la pantalla
  const tmpP = { x: 0, y: 0, visible: false, d: 0 }, tmpYo = { x: 0, y: 0, visible: false, d: 0 };
  const colocadas = new Int16Array(Math.max(1, NP));
  const orden = new Int16Array(Math.max(1, NP)), rx0 = new Float32Array(Math.max(1, NP)), ry0 = new Float32Array(Math.max(1, NP)), rx1 = new Float32Array(Math.max(1, NP)), ry1 = new Float32Array(Math.max(1, NP));
  const firma = new Float64Array(64);
  const firmaPrev = new Float64Array(64);
  const est = { fps: 0, objetos: 0, nivel: nivelCal, cuadros: 0, omitidos: 0, saltados: 0, grupos: 0, gruposAbiertos: 0 };
  const dueno = new Int16Array(Math.max(1, NP)); // de quién es cada recuadro reservado (para saber a qué lugar se suma un pin amontonado)

  function ponerModo(e, modo) {
    if (e.modo === modo) return;
    e.modo = modo; e.el.dataset.m = String(modo);
    if (modo !== 0) e.tx = e.ty = NaN;
  }

  // ---------------------------------------------------------------- el cuadro
  /** Cinta de «navegar»: se reemplaza solo cuando cambia el trayecto (la referencia a `puntos`). */
  function cintaNavegarAlDia() {
    const rt = juego.ruta();
    const c = cinta.nav;
    if (!rt || !Array.isArray(rt.puntos) || rt.puntos.length < 2) { if (c.activa || c.ref) { c.activa = false; c.ref = null; versionCintas++; } return; }
    if (rt.puntos !== c.ref || c.k !== kCinta) {
      c.ref = rt.puntos; c.k = kCinta;
      const m = mundo.cintaNavegar(rt.puntos, { color: COLOR_NAVEGAR, ancho: 0.26 * kCinta, alto: 0.035 });
      if (vacia(m)) c.activa = false;
      else { if (c.id < 0) c.id = r.subir(m, { dinamica: true }); else r.reemplazar(c.id, m); c.activa = true; }
      versionCintas++;
    }
  }
  /** Cinta de «Mi viaje»: une los destinos del viaje por tierra, en su orden. */
  function cintaViajeAlDia(cambioViaje) {
    const ids = viajeRef, c = cinta.viaje;
    if (!cambioViaje && c.ref === ids && c.k === kCinta) return;
    c.ref = ids; c.k = kCinta; versionCintas++;
    if (!ids || ids.length < 2) { c.activa = false; return; }
    const pts = [];
    let prev = null;
    for (const id of ids) {
      const i = porId.get(id); if (i === undefined) continue;
      const p = paradas[i];
      if (prev) {
        let seg = [];
        try { seg = T.camino(prev.x, prev.z, p.x, p.z) || []; } catch { seg = []; }
        for (const q of seg) { const ult = pts[pts.length - 1]; if (ult && !q.cruce && Math.hypot(ult[0] - q[0], ult[1] - q[1]) < 1e-6) continue; pts.push(q); }
      } else pts.push([p.x, p.z]);
      prev = p;
    }
    const m = pts.length >= 2 ? mundo.cintaNavegar(pts, { color: COLOR_VIAJE, ancho: 0.3 * kCinta, alto: 0.03 }) : null;
    if (vacia(m)) { c.activa = false; return; }
    if (c.id < 0) c.id = r.subir(m, { dinamica: true }); else r.reemplazar(c.id, m);
    c.activa = true;
  }

  const optPose = { saludo: false, celebrar: false, modo: 'pie', trota: false, sube: 1, giro: 0 }; // se reescribe cada cuadro (nada se reserva)
  /**
   * Pone un vehículo en su lugar: estado (ruedas, volante, inclinación, cabeceo), matrices a escala kM y dibujo con su sombra de contacto.
   * `manejado`: lo maneja la persona (ruedas y suspensión siguen su marcha); estacionado, quieto. Deja en `e.mundo` dónde quedó.
   */
  function ponerVehiculo(e, n, x, y, z, rumbo, manejado, kM, dt, vel, giro) {
    const v = e.v, es = e.est, m = e.mundo;
    m.x = x; m.y = y; m.z = z; m.rumbo = rumbo;
    if (manejado) {
      if (Number.isFinite(e.px) && !reducir && dt > 0) { // las ruedas giran con la distancia recorrida (hacia adelante = más giro)
        const dx = x - e.px, dz = z - e.pz;
        if (dx * dx + dz * dz < 9) es.giroRuedas = (es.giroRuedas + (dx * Math.sin(rumbo) - dz * Math.cos(rumbo)) / Math.max(1e-3, v.radioRueda * kM)) % (Math.PI * 2);
      }
      e.px = x; e.pz = z;
      const k = reducir || dt <= 0 ? 1 : 1 - Math.exp(-dt * 12);
      const dv = dt > 0 ? (vel - e.velPrev) / dt : 0; e.velPrev = vel;
      e.volS += (clamp(giro * 0.18, -0.6, 0.6) - e.volS) * k;
      e.incS += ((e.tipo === 'moto' && !reducir ? giro * 0.085 * (0.35 + 0.65 * vel) : 0) - e.incS) * k;
      e.cabS += ((e.tipo === 'carro' && !reducir ? clamp(dv * 0.01, -0.03, 0.03) : 0) - e.cabS) * k;
    } else { e.px = e.pz = NaN; e.velPrev = 0; e.volS = e.incS = e.cabS = 0; }
    es.x = 0; es.y = 0; es.z = 0; es.rumbo = rumbo; es.inclina = reducir ? 0 : e.incS; es.cabeceo = reducir ? 0 : e.cabS; es.volante = e.volS;
    const pose = v.pose(es);
    matPose(mVeh, x, y, z, 0, 0, kM);
    for (let i = 0; i < pose.length && i < e.ids.length; i++) { m4.multiplicar(mVeh, pose[i].modelo, e.buf[i]); ob(e.ids[e.orden[i]], 'solido', e.buf[i], null); }
    ob(idSombra, 'sombra', matSombraOrientada(mSombraV[n], x, y + 0.025, z, -rumbo, v.ancho * 0.57 * kM, v.largo * 0.55 * kM), null);
  }

  function dibujarCuadro(dtReal, dt) {
    relojEv += dt;
    const D0 = ahora();
    for (let i = 0; i < oyentesCuadro.length; i++) { try { oyentesCuadro[i](dt, tTotal); } catch (e) { try { console.warn('escena3d: alCuadro falló', e); } catch { /* sin consola */ } } }
    if (destruido) return;

    // --- jugador: giro y altura suaves (con «reducir» saltan: la persona ya lo está moviendo ella)
    const jx = fin(J.x, 0), jz = fin(J.z, 0), moviendo = !!J.moviendo, vel = clamp(fin(J.vel, 0), 0, 1);
    const yObj = alturaEn(jx, jz);
    if (reducir) { rumboS = fin(J.rumbo, rumboS); yS = yObj; }
    else { rumboS += difAng(rumboS, fin(J.rumbo, rumboS)) * (1 - Math.exp(-dt * 16)); yS += (yObj - yS) * (1 - Math.exp(-dt * 14)); }
    asoma += ((J.enAgua ? 1 : 0) - asoma) * (reducir ? 1 : 1 - Math.exp(-dt * 10));
    cercaId = juego.cerca();
    const modoJ = esVeh(J.modo) ? J.modo : 'pie', giroJ = fin(J.giro, 0), vh = typeof juego.vehiculos === 'function' ? juego.vehiculos() : null;
    // el gesto de subir o bajar avanza solo con movimiento permitido (con «reducir» ya saltó a su final); la persona del carro se desvanece al cerrar la puerta
    if (gesto) { gesto.t += dt; if (reducir || gesto.t >= DUR_GESTO) gesto = null; }
    const alfaMeta = modoJ === 'carro' && !(gesto && gesto.tipo === 'subir') ? 0 : 1;
    alfaPers = reducir ? alfaMeta : alfaPers + (alfaMeta - alfaPers) * (1 - Math.exp(-dt * 18));
    if (Math.abs(alfaPers - alfaMeta) < 0.004) alfaPers = alfaMeta;

    // --- cámara: en vehículo se aleja con la velocidad (suavizada; con «reducir», distancia fija por modo sin animar)
    const alejaMeta = modoJ === 'pie' ? 1 : reducir ? ALEJA_FIJA : 1 + ALEJA_VEL * vel;
    alejaS = reducir ? alejaMeta : alejaS + (alejaMeta - alejaS) * (1 - Math.exp(-dt * 2.5));
    if (typeof camara.alejar === 'function') camara.alejar(alejaS);
    camara.seguir(jx, jz, rumboS, yS + ALTURA_FOCO);
    camara.actualizar(dt);
    const M = camara.matrices(W / H);
    const V = M.vista, P = M.proyeccion, foco = M.foco;
    const sel = seleccion !== null && camara.modo === 'parada' ? paradas[porId.get(seleccion)] : null;
    const fx = sel ? sel.x : jx, fz = sel ? sel.z : jz;      // el punto que mira la cámara (para dejar de dibujar lo lejano)
    // corrimiento de encuadre cuando una hoja tapa parte de la pantalla
    if (reducir) { off.x = off.tx; off.y = off.ty; }
    else {
      const k = 1 - Math.exp(-dt * 9);
      off.x += (off.tx - off.x) * k; off.y += (off.ty - off.y) * k;
      if (Math.abs(off.x - off.tx) < 1e-4) off.x = off.tx;
      if (Math.abs(off.y - off.ty) < 1e-4) off.y = off.ty;
    }
    Ps.set(P); Ps[8] = -off.x; Ps[9] = -off.y;
    m4.multiplicar(Ps, V, vpE);

    // --- cintas, viaje y emblemas
    kCinta = camara.modo === 'mapa' ? 2.4 : 1;
    const cambioViaje = actualizarViaje();
    if (cambioViaje) for (let i = 0; i < NP; i++) refrescarEtiqueta(i);
    cintaViajeAlDia(cambioViaje);
    cintaNavegarAlDia();
    if (sucioEmblemas) reconstruirEmblemas();

    // --- ¿cambió algo? Con «reducir» nada se mueve solo: un cuadro igual al anterior no se vuelve a dibujar.
    const sal = saludoHasta > relojEv || enPostal, cel = celebrarHasta > relojEv;
    // La misma firma dice si hay actividad (algo se movió de verdad): entonces se dibuja a ritmo completo; si no, al de reposo.
    {
      let k = 0;
      for (let i = 0; i < 16; i++) firma[k++] = V[i];
      for (let i = 0; i < 16; i++) firma[k++] = Ps[i];
      firma[k++] = jx; firma[k++] = jz; firma[k++] = rumboS; firma[k++] = vel; firma[k++] = asoma; firma[k++] = versionRes; firma[k++] = versionCintas;
      firma[k++] = sal ? 1 : 0; firma[k++] = cel ? 1 : 0; firma[k++] = W; firma[k++] = H; firma[k++] = cercaId ? 1 : 0; firma[k++] = nivelCal; firma[k++] = sel ? 1 : 0;
      // vehículos: quién se maneja, el gesto, el desvanecido, la cámara alejada y dónde está cada uno estacionado
      firma[k++] = modoJ === 'carro' ? 1 : modoJ === 'moto' ? 2 : 0; firma[k++] = gesto ? gesto.t + 1 : 0; firma[k++] = alfaPers; firma[k++] = alejaS; firma[k++] = giroJ;
      for (const t of TIPOS_V) { const q = vh && vh[t]; firma[k++] = q ? q.x : 0; firma[k++] = q ? q.z : 0; firma[k++] = q ? q.rumbo : 0; }
      let igual = !forzar, movido = false;
      for (let i = 0; i < k; i++) {
        const d = firma[i] - firmaPrev[i];
        if (d !== 0) { igual = false; if (d > UMBRAL_ACTIVIDAD || d < -UMBRAL_ACTIVIDAD) { movido = true; break; } }
      }
      if (movido || moviendo || cel || (sal && !enPostal)) ritmo.despertar(tsCuadro);
      if (reducir && igual) { est.omitidos++; return; }
      firmaPrev.set(firma);
    }
    forzar = false;
    est.cuadros++;

    // --- objetos del cuadro
    objetos.length = 0; nPool = 0;
    for (const c of capasGL) ob(c.id, c.programa, null, null);
    if (gr.n[0]) ob(gr.estN, 'solido', null, null);
    if (gr.n[1]) ob(gr.estA, 'solido', null, null);
    if (idPueblos >= 0) ob(idPueblos, 'solido', null, null);

    // partes móviles: de cerca una por una y animadas (solo con movimiento permitido); de lejos, fundidas en su pose de reposo
    const animarMov = !reducir && !ahorro && foco < D_MOVILES;
    if (!animarMov) { if (gr.n[2]) ob(gr.movN, 'solido', null, null); }
    else {
      const R = Math.max(14, foco * 1.15), R2 = R * R;
      let usados = 0;
      for (let i = 0; i < NP && usados < MAX_MOVILES; i++) {
        const p = paradas[i], dx = p.x - fx, dz = p.z - fz;
        if (dx * dx + dz * dz > R2 || !esRes(i)) continue;
        const lista = p.emblema.moviles, ids = movOrigen[i];
        for (let k = 0; k < lista.length && usados < MAX_MOVILES; k++) {
          const o = matMov[i][k];
          o.set(lista[k].anima(tTotal)); o[12] += p.x; o[13] += fin(p.y, 0); o[14] += p.z;
          ob(ids[k], 'solido', o, null); usados++;
        }
      }
      // las que están fuera de ese radio (o atenuadas) no se animan: quedan en su pose de reposo, fundidas
      if (usados < MAX_MOVILES && gr.n[2] && NP > 0) ob(gr.movN, 'solido', null, null);
    }
    if (gr.n[3]) ob(gr.movA, 'solido', null, null);

    // halos del filtro por interés (laten despacio; con «reducir», quietos)
    if (resalte) {
      const late = reducir ? 1 : 0.84 + 0.16 * Math.sin(tTotal * 2.4);
      if (gr.n[4]) ob(gr.halo, 'solido', null, null, 0.34 * late, true);
      if (gr.n[5]) ob(gr.aro, 'solido', null, null, 0.85 * late, true);
    }

    // sombras de contacto: los emblemas más cercanos al foco
    let ns = 0;
    for (let i = 0; i < NP && ns < MAX_SOMBRAS; i++) {
      const p = paradas[i];
      if (Math.abs(p.x - fx) > 16 || Math.abs(p.z - fz) > 16) continue;
      ob(idSombra, 'sombra', matEsc(mSombraE[ns], p.x, fin(p.y, 0) + 0.025, p.z, 1.1, 1, 1.1), null); ns++;
    }

    // cintas de «navegar» y «Mi viaje»
    if (cinta.nav.activa) ob(cinta.nav.id, 'solido', null, null, undefined, true);
    if (cinta.viaje.activa) ob(cinta.viaje.id, 'solido', null, null, undefined, true);

    // nubes: se funden con la distancia de la cámara (de cerca taparían la vista)
    const aN = suave01((foco - D_NUBES[0]) / (D_NUBES[1] - D_NUBES[0])) * (camara.modo === 'mapa' ? 0.6 : 1);
    if (aN > 0.03 && !ahorro) {
      const lim = fin(mundo.ancho, 160) / 2 + 24;
      for (const n of nubes) {
        if (!reducir) { n.x += n.vel * dt; if (n.x > lim) n.x -= lim * 2; }
        n.m[12] = n.x; n.m[13] = n.y; n.m[14] = n.z;
        ob(n.id, 'solido', n.m, null, aN >= 0.999 ? undefined : aN);
      }
    }

    // monito (o viajera): pose, escala según su tamaño en pantalla (de lejos o en pantalla vertical sería un puntito), marca en el piso y sombra.
    // pxMono = alto aproximado (px CSS) con la escala 1 y el escorzo de la vista de arriba. La misma escala kM va a personaje y vehículo.
    const pxMono = (0.7 * 1.1 * H) / (2 * Math.tan(M.fov / 2) * Math.max(foco, 1e-3));
    const kM = clamp(PX_MONO / Math.max(pxMono, 1e-3), 1, K_MONO_MAX);
    tPose += dt * (moviendo ? 1.7 : 1);

    // vehículos: el que se maneja va donde va la persona; el estacionado, donde lo dejó (solo si queda cerca de lo que mira la cámara)
    const cerrada = camara.modo === 'mapa';
    for (let n = 0; n < 2; n++) {
      const t = n === 0 ? 'carro' : 'moto', e = vehs[t];
      if (!e) continue;
      const manejado = modoJ === t, q = vh && vh[t];
      if (manejado) ponerVehiculo(e, n, jx, yS, jz, rumboS, true, kM, dt, vel, giroJ);
      else if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) {
        const dx = q.x - fx, dz = q.z - fz;
        if ((!cerrada && dx * dx + dz * dz <= MAX_DIST_VEH * MAX_DIST_VEH) || (gesto && gesto.modo === t)) ponerVehiculo(e, n, q.x, alturaEn(q.x, q.z), q.z, fin(q.rumbo, 0), false, kM, dt, 0, 0);
        else { e.px = e.pz = NaN; e.mundo.x = q.x; e.mundo.y = alturaEn(q.x, q.z); e.mundo.z = q.z; e.mundo.rumbo = fin(q.rumbo, 0); }
      } else e.px = e.pz = NaN;
    }

    // la persona: a pie, o sobre/dentro del vehículo (también mientras dura el gesto de subir o bajar)
    const tm = modoJ !== 'pie' ? modoJ : gesto ? gesto.modo : 'pie', ev = tm !== 'pie' ? vehs[tm] : null;
    optPose.saludo = sal && !moviendo && !ev; optPose.celebrar = cel && !ev; optPose.trota = !!J.trota && modoJ === 'pie'; optPose.giro = giroJ;
    let sombraMono = true, kAnillo = kM;
    if (ev) {
      const rider = sentable(mono) ? asientoDe(tm) : null, asi = ev.v.asiento, cad = rider ? rider.cadera : CADERA_MONITO, pta = rider ? rider.puerta : 0.5;
      matTrasl(mAsiento, asi.x, asi.y - cad, asi.z);
      m4.multiplicar(ev.buf[0], mAsiento, mPers); // el cuerpo del vehículo (con su inclinación y su escala) lleva a la persona
      let sube = 1;
      if (gesto) {
        const pg = clamp(gesto.t / DUR_GESTO, 0, 1), fa = 1 - (1 - pg) * (1 - pg) * (1 - pg), sub = gesto.tipo === 'subir';
        sube = sub ? fa : 1 - fa;
        // la persona va (o viene) caminando entre donde estaba (o queda) y la puerta; al terminar, encaja con el cuerpo del vehículo (o con su sitio a pie)
        const cr = Math.cos(ev.mundo.rumbo), sr = Math.sin(ev.mundo.rumbo), lx = (asi.x - pta) * kM, lz = asi.z * kM;
        const pwx = ev.mundo.x + lx * cr - lz * sr, pwz = ev.mundo.z + lx * sr + lz * cr, kk = sub ? 1 - fa : fa;
        mPers[12] += ((sub ? gesto.dx : jx) - pwx) * kk; mPers[14] += ((sub ? gesto.dz : jz) - pwz) * kk;
      }
      optPose.modo = tm; optPose.sube = sube;
      sombraMono = false; kAnillo = kM * clamp(ev.v.largo * 0.55 / 0.52, 1, 3.5);
      const pose = mono.pose(tPose, vel, optPose);
      if (alfaPers > 0.02) for (let i = 0; i < pose.length && i < idsMono.length; i++) { if (pose[i].visible === false) continue; const a = pose[i].alfa !== undefined && pose[i].alfa < 0.98 ? Math.min(alfaPers, pose[i].alfa) : alfaPers; m4.multiplicar(mPers, pose[i].modelo, bufMono[i]); ob(idsMono[ordenPose[i]], 'solido', bufMono[i], null, a < 0.999 ? a : undefined); }
    } else {
      optPose.modo = 'pie'; optPose.sube = 1;
      const pose = mono.pose(tPose, vel, optPose);
      matPose(mMono, jx, yS, jz, -rumboS, -0.26 * asoma, kM);
      for (let i = 0; i < pose.length && i < idsMono.length; i++) { if (pose[i].visible === false) continue; m4.multiplicar(mMono, pose[i].modelo, bufMono[i]); ob(idsMono[ordenPose[i]], 'solido', bufMono[i], null); }
    }
    ob(idAnillo, 'solido', matEsc(mAnillo, jx, yS + 0.03, jz, kAnillo, 1, kAnillo), null, 0.92, true);
    if (sombraMono) ob(idSombra, 'sombra', matEsc(mSombraMono, jx, yS + 0.025, jz, 0.46 * kM, 1, 0.46 * kM), null);
    ultJx = jx; ultJz = jz;

    // partículas: solo con movimiento permitido y calidad ≥ 1; el polvo en la cámara que sigue al monito, las hojas solo de cerca
    if (hPolvo && !reducir && nivelCal > 0) {
      const cupo = PRESUPUESTO[Math.min(nivelCal, PRESUPUESTO.length - 1)], sigue = camara.modo === 'seguir';
      cupoPart.polvo = cupo.polvo; cupoPart.hojas = ahorro ? 0 : cupo.hojas;
      const kPol = kM * (modoJ === 'carro' ? 1.8 : modoJ === 'moto' ? 1.2 : 1); // las llantas levantan más polvo que unos pasos (más rápido, más polvo: lo mide particulas.js)
      ctxPart.x = jx; ctxPart.z = jz; ctxPart.enAgua = !!J.enAgua || !!J.cruzando; ctxPart.escala = kPol; ctxPart.t = tTotal;
      ctxPart.polvoOk = sigue; ctxPart.hojasOk = sigue && foco < DIST_MAX_CAMARA_HOJAS;
      sisPart.paso(dt, ctxPart);
      const pp = sisPart.polvo, ph = sisPart.hojas;
      obPolvo.haz[0] = 0.25 * kPol;   // el polvo más grande mide ~0,24 × la escala del monito; el tamaño de cada uno se manda como fracción de este
      for (let i = 0; i < pp.n; i++) hPolvo.escribir(i, pp.x[i], pp.y[i], pp.z[i], pp.tam[i] / obPolvo.haz[0], pp.alfa[i], pp.ang[i] / 6.2831853, false);
      for (let i = 0; i < ph.n; i++) hHojas.escribir(i, ph.x[i], ph.y[i], ph.z[i], ph.tam[i] / obHojas.haz[0], ph.alfa[i], ph.ang[i] / 6.2831853, true);
      hPolvo.enviar(pp.n); hHojas.enviar(ph.n);
      if (pp.n && foco < 90) ob(hPolvo.id, 'particulas', null, obPolvo.tinte, 1, false, obPolvo.haz);
      if (ph.n && foco < DIST_MAX_CAMARA_HOJAS * 1.4) ob(hHojas.id, 'particulas', null, obHojas.tinte, 1, false, obHojas.haz);
    } else if (sisPart.polvo.n || sisPart.hojas.n) sisPart.limpiar();

    r.dibujar({ vista: V, proyeccion: Ps, ojo: M.ojo, tiempo: reducir ? 2.4 : tTotal, objetos, foco });
    est.objetos = objetos.length;

    // --- etiquetas y marca «tú estás aquí» (solo cuando el monito se ve diminuto: mapa o muy lejos)
    actualizarEtiquetas(vpE, foco, jx, jz, fx, fz);
    etiquetasPueblos(vpE, foco, fx, fz); est.foco = foco;
    if (pxMono * kM < PX_YO) {
      proyectarConMatriz(vpE, jx, yS + 0.9, jz, W, H, tmpYo);
      if (tmpYo.visible) { marcaYo.style.display = 'block'; marcaYo.style.transform = `translate(${(tmpYo.x - 9).toFixed(1)}px,${(tmpYo.y - 9).toFixed(1)}px)`; } else marcaYo.style.display = 'none';
    } else if (marcaYo.style.display !== 'none') marcaYo.style.display = 'none';

    // --- calidad adaptable: cuadros lentos de forma sostenida bajan la resolución y, al final, el antialias
    // --- lo que tardó en salir este cuadro se mide en el siguiente cuadro del navegador (ver `cuadro`): de ahí sale la calidad adaptable
    est.cpu = ahora() - D0;
    medirSiguiente = true;
    if (dtReal > 0 && dtReal < 0.25) { emaDib = emaDib ? emaDib * 0.9 + dtReal * 0.1 : dtReal; est.fps = 1 / emaDib; }
    est.nivel = nivelCal;
  }

  /**
   * Coloca cada etiqueta: proyección, quién se ve y un reparto voraz por prioridad para que no se encimen.
   * Cada una intenta primero el rótulo completo; si no cabe, queda como pin numerado (24 px) y, si ni el pin cabe, solo sigue visible si es importante
   * (de la ruta, resaltada, elegida, cercana o de «Mi viaje»); las demás se esconden. Los pines van por encima de los rótulos (z-index) para que
   * el número de una parada nunca quede tapado.
   */
  function actualizarEtiquetas(vp, foco, jx, jz, fx, fz) {
    const mapaLejos = camara.modo === 'mapa' || foco > D_ETIQ_TODAS;
    const Rcerca = clamp(foco * 3.2, 28, 72), Rc2 = Rcerca * Rcerca;
    let nc = 0, masCercana = -1, mcd = Infinity;
    for (let i = 0; i < NP; i++) { const p = paradas[i], d = (p.x - jx) ** 2 + (p.z - jz) ** 2; if (d < mcd) { mcd = d; masCercana = i; } }
    for (let i = 0; i < NP; i++) {
      const e = et[i], p = paradas[i];
      const res = !!(resalte && resalte.has(p.id)), enViaje = viajeSet.has(p.id);
      const importante = e.nivel === 'ruta' || res || enViaje || p.id === seleccion || p.id === cercaId || i === masCercana;
      e.imp = importante;
      e.fijo = res || p.id === seleccion || p.id === cercaId; // estos nunca se esconden en un grupo
      e.gN = 0; e.gx = p.x; e.gz = p.z; e.gFirma = 0; e.gDe = -1;
      proyectarConMatriz(vp, p.x, e.ancla, p.z, W, H, tmpP);
      let ok = tmpP.visible;
      if (ok && mapaLejos && !importante) ok = false;
      if (ok && !mapaLejos && !importante) { const dx = p.x - fx, dz = p.z - fz; if (dx * dx + dz * dz > Rc2) ok = false; }
      if (!ok) { ponerModo(e, 0); continue; }
      e.sx = tmpP.x; e.sy = tmpP.y;
      // clases: solo se arma el texto cuando cambia algo (nada de cadenas nuevas por cuadro)
      const marcas = (res ? 1 : 0) | (resalte && !res ? 2 : 0) | (p.id === cercaId ? 4 : 0) | (p.id === seleccion ? 8 : 0);
      if (marcas !== e.marcas || e.clase === '') {
        e.marcas = marcas;
        e.clase = `${e.clBase}${marcas & 1 ? ' cm3d-res' : ''}${marcas & 2 ? ' cm3d-dim' : ''}${marcas & 4 ? ' cm3d-cerca' : ''}${marcas & 8 ? ' cm3d-sel' : ''}`;
        e.el.className = e.clase;
      }
      const dd = Math.hypot(p.x - jx, p.z - jz);
      e.prio = (p.id === seleccion ? 1000 : p.id === cercaId ? 900 : res ? 500 : 0) + (enViaje ? 250 : 0) + (e.nivel === 'ruta' ? 120 : 40) - Math.min(dd, 200) * 0.2 + (e.modo === 2 ? 14 : 0);
      let j = nc++;
      while (j > 0 && et[orden[j - 1]].prio < e.prio) { orden[j] = orden[j - 1]; j--; }
      orden[j] = i;
    }
    let np = 0, nColoc = 0;
    const choca = (x0, y0, x1, y1) => { for (let q = 0; q < np; q++) if (x0 < rx1[q] && x1 > rx0[q] && y0 < ry1[q] && y1 > ry0[q]) return q; return -1; };
    const libre = (x0, y0, x1, y1) => choca(x0, y0, x1, y1) < 0;
    // En «Todo el mapa», un pin que no cabe se suma al lugar que lo tapa (globito «+N») en vez de encimarse; ya acercado del todo, no.
    const agrupar = camara.modo === 'mapa' && fin(typeof camara.factor === 'function' ? camara.factor() : 1, 1) > FACTOR_GRUPO;
    for (let k = 0; k < nc; k++) {
      const i = orden[k], e = et[i];
      // rótulo completo: el recuadro ocupado lleva 3 px de aire a los lados
      let modo = 0, ww = e.w, hh = e.h;
      let x0 = e.sx - ww / 2 - 3, x1 = e.sx + ww / 2 + 3, y1 = e.sy - 4, y0 = y1 - hh - 2;
      if (libre(x0, y0, x1, y1)) modo = 2;
      else {
        ww = 24; hh = 24; // pin: se reserva solo su núcleo (16 px) para que dos pines vecinos puedan convivir un poco encimados
        x0 = e.sx - 8; x1 = e.sx + 8; y1 = e.sy - 9; y0 = y1 - 16;
        const q = choca(x0, y0, x1, y1);
        if (q >= 0 && agrupar && !e.fijo) {
          const d = et[dueno[q]], p = paradas[i];
          d.gN++; d.gx += p.x; d.gz += p.z; d.gFirma = (d.gFirma * 31 + i + 1) % 1000003; e.gDe = dueno[q];
          ponerModo(e, 0); continue;
        }
        modo = q < 0 || e.imp ? 1 : 0;
      }
      if (modo === 0) { ponerModo(e, 0); continue; }
      if (modo === 2 || libre(x0, y0, x1, y1)) { rx0[np] = x0; rx1[np] = x1; ry0[np] = y0; ry1[np] = y1; dueno[np] = i; np++; } // un pin importante que no cabe se queda encima sin reservar
      ponerModo(e, modo);
      const tx = Math.round((e.sx - ww / 2) * 2) / 2, ty = Math.round((e.sy - hh - 5) * 2) / 2;
      if (tx !== e.tx || ty !== e.ty) { e.tx = tx; e.ty = ty; e.el.style.transform = `translate(${tx}px,${ty}px)`; }
      e.vx = tx; e.vy = ty; e.vw = ww; e.vh = hh; e.vm = modo; colocadas[nColoc++] = i;
    }
    npRes = np;
    ajustarZonasTactiles(et, colocadas, nColoc); // los toques de dos etiquetas vecinas no se encimen
    ponerGrupos();
  }
  /** Los globitos «+N»: en la esquina de arriba del lugar que se quedó con el grupo. Solo se toca el DOM cuando algo cambia. */
  function ponerGrupos() {
    let vis = 0;
    for (let i = 0; i < NP; i++) {
      const e = et[i], con = e.gN > 0 && e.modo !== 0;
      if (!con) { if (e.gVis) { e.gVis = false; e.gr.dataset.v = '0'; } continue; }
      vis++;
      e.gcx = e.gx / (e.gN + 1); e.gcz = e.gz / (e.gN + 1);
      const txt = `+${e.gN}`;
      if (txt !== e.gTxt) { e.gTxt = txt; e.gr.textContent = txt; }
      if (e.gFirma !== e.gAria) {
        e.gAria = e.gFirma;
        const nombres = [];
        for (let k = 0; k < NP && nombres.length < 3; k++) if (k !== i && et[k].gDe === i) nombres.push(et[k].nombre || bonito(et[k].id));
        const resto = e.gN - nombres.length;
        e.gr.setAttribute('aria-label', u(`Acercar el mapa: ${e.nombre} y ${e.gN} lugar${e.gN === 1 ? '' : 'es'} más aquí (${nombres.join(', ')}${resto > 0 ? '…' : ''})`, `Zoom in: ${e.nombre} and ${e.gN} more place${e.gN === 1 ? '' : 's'} here (${nombres.join(', ')}${resto > 0 ? '…' : ''})`));
      }
      const tx = Math.round(e.vx + e.vw - 12), ty = Math.round(e.vy - 14);
      if (!e.gVis) { e.gVis = true; e.gr.dataset.v = '1'; e.gTx = e.gTy = NaN; }
      if (tx !== e.gTx || ty !== e.gTy) { e.gTx = tx; e.gTy = ty; e.gr.style.transform = `translate(${tx}px,${ty}px)`; }
    }
    est.grupos = vis;
  }

  function cuadro(ts) {
    raf = 0;
    if (!hayCuadroUtil()) return;
    raf = requestAnimationFrame(cuadro);
    // calidad adaptable: el tiempo entre un cuadro dibujado y el siguiente aviso del navegador es lo que tardó en salir
    const dRaf = ultRaf ? (ts - ultRaf) / 1000 : 0;
    ultRaf = ts;
    // (los plazos del gobernador corren en tiempo real: se le pasa también cuánto pasó desde la medición anterior, porque en reposo o en
    //  pantallas rápidas solo se mide un aviso de cada varios)
    if (medirSiguiente) { medirSiguiente = false; medirCarga(dRaf, ultMedida ? (ts - ultMedida) / 1000 : dRaf); ultMedida = ts; }
    // tope de cuadros: si todavía no toca (reposo a ~30, actividad a ~60), este aviso se deja pasar sin hacer nada
    if (!ritmo.toca(ts, forzar)) { est.saltados++; return; }
    if (!ultTs) ultTs = ts;
    const dtReal = (ts - ultTs) / 1000;
    ultTs = ts;
    const dt = clamp(dtReal, 0, DT_MAX);
    tTotal += dt;
    tsCuadro = ts;
    try { dibujarCuadro(dtReal, dt); fallos = 0; }
    catch (err) {
      try { console.warn('escena3d: error en el cuadro', err); } catch { /* sin consola */ }
      if (++fallos >= 8) { pausado = true; evaluar(); avisarFallo('error'); }
    }
  }
  let fallos = 0;

  // ---------------------------------------------------------------- API
  function fijarReducir(b) {
    reducir = !!b;
    caja.classList.toggle('cm3d-quieto', reducir);
    camara.reducirMovimiento(reducir);
    if (typeof mono.fijarReducir === 'function') mono.fijarReducir(reducir);
    for (const t of TIPOS_V) { const e = vehs[t]; if (e && typeof e.v.fijarReducir === 'function') e.v.fijarReducir(reducir); }
    if (reducir) gesto = null;
    forzar = true;
  }
  function modoMapa(b = true) {
    seleccion = b ? null : seleccion;
    enPostal = false;
    camara.fijarModo(b ? 'mapa' : 'seguir');
    if (!b) seleccion = null;
    forzar = true;
  }
  function enfocar(id) {
    const i = porId.get(id);
    if (i === undefined) return false;
    const p = paradas[i];
    seleccion = id;
    // Si el monito está junto al emblema (acaba de llegar), la cámara lo mira desde un lado: así el monito no tapa el dibujo.
    // Se elige el lado que menos gira la cámara; si el monito está lejos (p. ej. «Ver en el mapa») no se toca el rumbo.
    const extra = { y: fin(p.y, 0) };
    const mx = fin(J.x, 0) - p.x, mz = fin(J.z, 0) - p.z;
    if (mx * mx + mz * mz < 2.4 * 2.4) {
      const th = Math.atan2(mx, mz), actual = -camara.yaw();   // acimut del monito y de la cámara alrededor del lugar: (sin θ, cos θ) = (−sin yaw, cos yaw)
      const a = th + YAW_LADO, b = th - YAW_LADO;
      extra.yaw = -(Math.abs(difAng(actual, a)) <= Math.abs(difAng(actual, b)) ? a : b);
    }
    camara.fijarModo('parada', [p.x, p.z], 2.9, extra);
    forzar = true;
    return true;
  }
  function entrar(id) { const ok = enfocar(id); if (ok) enPostal = true; return ok; }
  function salir() { enPostal = false; seleccion = null; camara.fijarModo('seguir'); forzar = true; }
  function resaltar(ids) {
    const lista = Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : null;
    resalte = lista && lista.length ? new Set(lista) : null;
    versionRes++; sucioEmblemas = true; forzar = true;
  }
  // Lo que tapan las barras fijas de la interfaz (arriba: estado y botones; abajo: «Entrar a…», el joystick y los dos botones) y lo que tapa una hoja:
  // el encuadre se centra en el espacio que queda libre, así el monito nunca queda escondido detrás de un botón.
  let reservaHoja = { abajo: 0, arriba: 0, izq: 0, der: 0 }, barraArriba = 0, barraAbajo = 0;
  function aplicarReserva() {
    const r = reservaHoja, ab = Math.max(fin(r.abajo, 0), barraAbajo), ar = Math.max(fin(r.arriba, 0), barraArriba);
    off.ty = H > 0 ? clamp((ab - ar) / H, -0.9, 0.9) : 0;
    off.tx = W > 0 ? clamp((fin(r.izq, 0) - fin(r.der, 0)) / W, -0.9, 0.9) : 0;
    forzar = true;
  }
  function reservar({ abajo = 0, arriba = 0, izq = 0, der = 0 } = {}) { reservaHoja = { abajo, arriba, izq, der }; aplicarReserva(); }
  function margenes({ arriba = 0, abajo = 0 } = {}) { barraArriba = Math.max(0, fin(arriba, 0)); barraAbajo = Math.max(0, fin(abajo, 0)); aplicarReserva(); }
  function cambiarMonito(nuevo) {
    if (!nuevo || typeof nuevo.pose !== 'function' || !Array.isArray(nuevo.partes)) return false;
    quitarMonito(); mono = nuevo; subirMonito(); gesto = null;
    if (typeof mono.fijarReducir === 'function') mono.fijarReducir(reducir);
    forzar = true;
    return true;
  }

  /** Cambia los vehículos (el carro o la moto que eligió la persona); el que no viene se queda como estaba. */
  function cambiarVehiculos(nuevos) {
    if (!nuevos || typeof nuevos !== 'object') return false;
    for (const t of TIPOS_V) if (t in nuevos) subirVehiculo(t, nuevos[t]);
    forzar = true;
    return true;
  }

  function destruir() {
    if (destruido) return;
    destruido = true;
    if (calidadAuto) recordada = { ...gob.recordar(), techo: techoCal };
    if (raf) cancelAnimationFrame(raf);
    raf = 0; clearTimeout(temporizadorContexto);
    try { quitarEvento(); } catch { /* ya no está */ }
    for (const { destino, tipo, fn, opc } of escuchas) { try { destino.removeEventListener(tipo, fn, opc); } catch { /* ya no está */ } }
    escuchas.length = 0;
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    camara.destruir();
    r.destruir();
    oyentesCuadro.length = 0; oyentesFallo.length = 0; objetos.length = 0; pool.length = 0;
    limpiarNodos();
  }

  // ---------------------------------------------------------------- arranque: un primer cuadro ya (sin esperar a rAF) y después el bucle
  medir();
  reconstruirEmblemas();
  if (W > 0 && H > 0) { try { dibujarCuadro(0, 0); } catch (err) { try { console.warn('escena3d: primer cuadro', err); } catch { /* sin consola */ } } }
  evaluar();

  return {
    tipo: '3d', canvas: lienzo, etiquetas: caja, camara,
    entrar, salir, modoMapa, enfocar, resaltar, reservar, margenes, cambiarMonito, cambiarViajero: cambiarMonito, cambiarVehiculos, reducirMovimiento: fijarReducir,
    pausar(b = true) { pausado = !!b; if (!pausado) forzar = true; evaluar(); },
    alCuadro(fn) { if (typeof fn !== 'function') return () => {}; oyentesCuadro.push(fn); return () => { const i = oyentesCuadro.indexOf(fn); if (i >= 0) oyentesCuadro.splice(i, 1); }; },
    /** `fn(id)` se llama cuando la persona toca un lugar del mundo (su emblema); sin esto, el monito camina directo. */
    alTocarLugar(fn) { alLugar = typeof fn === 'function' ? fn : null; return () => { if (alLugar === fn) alLugar = null; }; },
    /** Solo para pruebas y la interfaz: el lugar que queda bajo un punto del canvas (px CSS del canvas), o null. */
    lugarEn: lugarEnPantalla,
    alFallar(fn) { if (typeof fn !== 'function') return () => {}; oyentesFallo.push(fn); return () => { const i = oyentesFallo.indexOf(fn); if (i >= 0) oyentesFallo.splice(i, 1); }; },
    yaw: () => camara.yaw(),
    modo: () => camara.modo,
    hora(h) { const a = mundo.ambiente ? mundo.ambiente(h) : null; if (a) { fijarAmbiente(a); forzar = true; } },
    calidad(n) { gob.fijar(clamp(Math.round(fin(n, 2)), 0, techoCal)); nivelCal = gob.nivel; ahorro = gob.ahorro; r.calidad(nivelCal); forzar = true; },
    estadisticas: () => ({ ...r.estadisticas(), foco: est.foco, modo: camara.modo, fps: est.fps, objetos: est.objetos, nivel: nivelCal, cuadros: est.cuadros, omitidos: est.omitidos, saltados: est.saltados, cpu: est.cpu || 0, polvo: sisPart.polvo.n, hojas: sisPart.hojas.n, ahorro, activo: ritmo.activo(ahora()), tope: gob.tope, grupos: est.grupos, gruposAbiertos: est.gruposAbiertos }),
    renderer: r,
    destruir,
  };
  } catch (e) {
    for (let i = sobras.length - 1; i >= 0; i--) { try { sobras[i](); } catch { /* ya no está */ } }
    throw e;
  }
}
