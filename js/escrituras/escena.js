// La escena 3D de «El Camino de las Escrituras»: el mapa de las tierras bíblicas, el sendero que se ilumina y el pastor con su rebaño.
// Usa el motor propio del camino por México (js/camino/: render, cámara, ritmo, mallas) sin librerías.
//
//   montarEscena(contenedor, { mundo, sendero, lugares, opciones }) → escena | null (sin WebGL)
//     mundo    = armarMundo(mapa)                       (js/escrituras/mundo.js)
//     sendero  = armarSendero(…)                        (js/escrituras/sendero.js)
//     lugares  = colocarLugares(lista, mundo)           (cada lugar con su x, z ya en el mundo)
//     opciones = { s, reducir, ligero, alFallar }
//   escena.caminarA(s, { animar })      el pastor camina hasta `s` (unidades de sendero); el tramo andado se ilumina
//   escena.fijarEstados({ leidos:Set(lugar), actual })   color de banderines y rótulos (por leer, leyendo, leído)
//   escena.modoMapa(b) · enfocarLugar(id) · seguirPastor() · alTocarLugar(fn) · margenes() · reservar() · pausar() · destruir()
//
// MOVIMIENTO (piso de la app): solo se mueve lo que es actuación de los personajes (el pastor y las ovejas caminan cuando la persona
// marca su lectura; en reposo respiran despacio) y lo que la persona mueve con el dedo. Con «reducir movimiento» nada se mueve solo:
// el pastor aparece ya en su lugar. Con la pestaña oculta o fuera de pantalla no se dibuja.
import { crearRenderer, mallaSombra } from '../camino/render.js';
import { crearCamara, proyectarConMatriz } from '../camino/camara.js';
import { crearRitmo, crearGobernador } from '../camino/ritmo.js';
import { m4, clamp } from '../camino/mates.js';
import { cinta, unir, transformar, toro } from '../camino/mallas.js';
import { mallasPastor, mallaOveja, mallaBarca, mallaLugar, mallaBanderin } from './rebano.js';
import { tramosAndados } from './sendero.js';
import { REGIONES, aMundo } from './geografia.js';
import { u, Ln } from '../state.js';

const ZOOM_INICIAL = 22;       // distancia de «seguir»: se ve al pastor y unos 150 km a la redonda
const ALTURA_FOCO = 0.6;
const PX_PASTOR = 46;          // alto mínimo (px) con el que se ve el pastor: de lejos crece para no volverse un punto
const K_PASTOR_MAX = 4;
const PX_AQUI = 24;            // más chico que esto: sale la marca «aquí vas»
const DT_MAX = 0.05;
const MS_LENTO = 24, SEG_LENTO = 1.6, ESPERA_CONTEXTO = 3000;
const ANCHOS = [0.16, 0.42, 1.1, 2.6];           // ancho de la cinta del sendero según lo lejos que esté la cámara
const CORTES = [30, 80, 210];                    // distancia de cámara a la que se pasa al ancho siguiente
const COLOR_TENUE = [0.99, 0.95, 0.85], COLOR_ORO = [1.0, 0.76, 0.2];
const TINTE = { porLeer: [0.93, 0.91, 0.86], leyendo: [0.96, 0.4, 0.3], leido: [1.0, 0.8, 0.28] };
const ESCALA_LUGAR = [0, 0.8, 0.6, 0.5];         // por importancia n = 1, 2, 3
const N_OVEJAS = 6;
// Formación del rebaño: [atrás sobre el sendero, a un lado] al caminar; [ángulo, radio] alrededor del pastor al parar; [x, z] en la barca.
const FILA = [[0.75, 0.3], [1.15, -0.32], [1.6, 0.22], [2.0, -0.26], [2.45, 0.34], [0.95, -0.05]];
const RUEDA = [[2.3, 0.75], [3.5, 0.8], [1.5, 0.95], [4.3, 0.95], [2.9, 1.25], [3.9, 0.62]];
const BANCA = [[-0.26, 0.45], [0.26, 0.5], [-0.28, 0.95], [0.27, 1.0], [0, 1.32], [0.02, 0.72]];
const K_OVEJA = [1, 0.96, 1.04, 0.92, 1, 0.66];  // la última es el corderito
const ID_ESTILO = 'esc3d-estilo';

const CSS = `
.es3-lienzo{position:absolute;inset:0;width:100%;height:100%;display:block;background:#bfe0f2;outline:none;touch-action:none}
.es3-capa{position:absolute;inset:0;overflow:hidden;pointer-events:none;contain:layout paint}
.es3-et{position:absolute;left:0;top:0;margin:0;padding:0;border:0;background:none;font:inherit;color:inherit;text-align:left;pointer-events:none;cursor:pointer;-webkit-tap-highlight-color:transparent;will-change:transform;z-index:2}
.es3-et[data-m="0"]{display:none}
.es3-caja{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 10px 3px 4px;border-radius:15px;background:rgba(255,249,236,.96);color:#43291a;border:1px solid rgba(67,41,26,.3);box-shadow:0 1px 0 rgba(67,41,26,.2),0 4px 10px rgba(30,20,10,.26);font:700 12px/1.15 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;white-space:nowrap;pointer-events:auto;transform-origin:50% 100%}
.es3-caja::before{content:"";position:absolute;inset:-8px -5px}
.es3-pin{flex:none;display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#8a7a68;color:#fff;font-size:10px;font-weight:800;line-height:1}
.es3-tx{display:flex;flex-direction:column;gap:1px}
.es3-hoy{font-weight:500;font-size:11.5px;font-style:normal;color:#6b5546;max-width:190px;overflow:hidden;text-overflow:ellipsis}
.es3-leyendo .es3-pin{background:#c2452f}
.es3-leido .es3-pin{background:#b27a0a}
.es3-et[data-m="1"]{z-index:1}
.es3-et[data-m="1"] .es3-tx{display:none}
.es3-et[data-m="1"] .es3-caja{padding:0;min-height:0;width:22px;height:22px;border-radius:50%;justify-content:center;gap:0;background:rgba(255,249,236,.92)}
.es3-et[data-m="1"] .es3-caja::before{inset:-11px}
.es3-et[data-m="1"] .es3-pin{width:16px;height:16px;font-size:9px}
.es3-sel .es3-caja{box-shadow:0 0 0 3px rgba(37,111,105,.8),0 4px 10px rgba(30,20,10,.26)}
.es3-sel,.es3-leyendo{z-index:3}
.es3-et:focus-visible .es3-caja{outline:3px solid #256F69;outline-offset:2px}
.es3-reg{position:absolute;left:0;top:0;display:none;flex-direction:column;align-items:center;gap:1px;color:rgba(74,46,27,.78);font:800 11px/1.1 Georgia,"Times New Roman",serif;letter-spacing:.16em;text-align:center;white-space:nowrap;text-shadow:0 0 3px rgba(255,248,235,.95),0 0 6px rgba(255,248,235,.8);will-change:transform;z-index:0}
.es3-reg[data-v="1"]{display:flex}
.es3-reg i{font:italic 500 10px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.02em;opacity:.92}
.es3-rn1{font-size:13px}
.es3-rn3{font-size:10px;letter-spacing:.1em}
.es3-mar{color:rgba(22,78,112,.85);font-style:italic}
.es3-aqui{position:absolute;left:0;top:0;display:none;align-items:center;gap:5px;height:24px;padding:0 9px 0 4px;border-radius:12px;background:#256F69;color:#fff;border:2px solid #fff;font:800 11px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;white-space:nowrap;box-shadow:0 2px 6px rgba(30,20,10,.4);will-change:transform;z-index:4}
.es3-aqui::before{content:"";width:12px;height:12px;border-radius:50%;background:#ffd166}
@media (prefers-reduced-motion:no-preference){
  .es3-caja{transition:transform 160ms cubic-bezier(.23,1,.32,1)}
}
@media (hover:hover) and (pointer:fine){.es3-et:hover .es3-caja{transform:scale(1.05)}}
.es3-et:active .es3-caja{transform:scale(.97)}
.es3-quieto .es3-caja{transition:none!important}
`;

const fin = (x, d) => (Number.isFinite(x) ? x : d);
const ahora = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const suave01 = (t) => { const k = t <= 0 ? 0 : t >= 1 ? 1 : t; return k * k * (3 - 2 * k); };
const difAng = (a, b) => { const d = (b - a) % (Math.PI * 2); return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d; };
const vacia = (m) => !m || !m.pos || m.pos.length === 0 || !m.idx || m.idx.length === 0;
const TRI_VACIO = () => ({ pos: new Float32Array(9), nor: Float32Array.of(0, 1, 0, 0, 1, 0, 0, 1, 0), col: new Float32Array(9), idx: Uint16Array.of(0, 1, 2) });

/** T(x,y,z)·Ry(ry)·Rx(rx)·S(k) sin reservar memoria. */
function matPose(o, x, y, z, ry, rx, k, ky = k) {
  const cy = Math.cos(ry), sy = Math.sin(ry), cx = Math.cos(rx), sx = Math.sin(rx);
  o[0] = cy * k; o[1] = 0; o[2] = -sy * k; o[3] = 0;
  o[4] = sy * sx * ky; o[5] = cx * ky; o[6] = cy * sx * ky; o[7] = 0;
  o[8] = sy * cx * k; o[9] = -sx * k; o[10] = cy * cx * k; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}
function matEsc(o, x, y, z, sx, sy, sz) {
  o[0] = sx; o[1] = 0; o[2] = 0; o[3] = 0; o[4] = 0; o[5] = sy; o[6] = 0; o[7] = 0; o[8] = 0; o[9] = 0; o[10] = sz; o[11] = 0;
  o[12] = x; o[13] = y; o[14] = z; o[15] = 1;
  return o;
}

/** Pone cada lugar en el mundo: { …lugar, x, z } (los puertos se corren lo mínimo a tierra firme). Es la misma cuenta que usa el sendero. */
export function colocarLugares(lista, mundo) {
  return (Array.isArray(lista) ? lista : []).filter((l) => l && typeof l.id === 'string' && Number.isFinite(l.lon) && Number.isFinite(l.lat)).map((l) => {
    const p = aMundo(l.lon, l.lat), q = mundo.aTierraFirme(p[0], p[1]);
    return { ...l, x: q[0], z: q[1] };
  });
}

export async function montarEscena(contenedor, { mundo, sendero, lugares, opciones = {} } = {}) {
  if (!contenedor || typeof contenedor.appendChild !== 'function') throw new TypeError('escena: falta el contenedor');
  if (!mundo || !Array.isArray(mundo.capas)) throw new TypeError('escena: falta el mundo');
  if (!sendero || typeof sendero.posicion !== 'function') throw new TypeError('escena: falta el sendero');
  const op = opciones && typeof opciones === 'object' ? opciones : {};
  const doc = contenedor.ownerDocument || document;
  const sobras = [];
  try {
  // ---------------------------------------------------------------- nodos
  const lienzo = doc.createElement('canvas');
  lienzo.className = 'es3-lienzo';
  lienzo.setAttribute('role', 'img');
  lienzo.setAttribute('aria-label', u('Mapa 3D de las tierras de la Biblia con el pastor y su rebaño. Arrastra para girar, pellizca para acercar.', 'A 3D map of the lands of the Bible with the shepherd and his flock. Drag to turn, pinch to zoom.'));
  const capa = doc.createElement('div');
  capa.className = 'es3-capa';
  capa.setAttribute('role', 'group');
  capa.setAttribute('aria-label', u('Lugares del mapa', 'Places on the map'));
  const marcaAqui = doc.createElement('div');
  marcaAqui.className = 'es3-aqui';
  marcaAqui.textContent = u('Aquí vas', 'You are here');
  marcaAqui.setAttribute('aria-hidden', 'true');
  let estilo = doc.getElementById(ID_ESTILO), estiloMio = false;
  if (!estilo) { estilo = doc.createElement('style'); estilo.id = ID_ESTILO; estilo.textContent = CSS; doc.head.appendChild(estilo); estiloMio = true; }
  const posPrevia = contenedor.style.position;
  let posCambiada = false;
  try { if ((doc.defaultView || window).getComputedStyle(contenedor).position === 'static') { contenedor.style.position = 'relative'; posCambiada = true; } } catch { /* sin estilos */ }
  contenedor.appendChild(lienzo);
  contenedor.appendChild(capa);
  const limpiarNodos = () => { lienzo.remove(); capa.remove(); if (estiloMio && estilo.parentNode) estilo.remove(); if (posCambiada) contenedor.style.position = posPrevia; };
  sobras.push(limpiarNodos);

  // ---------------------------------------------------------------- renderer y cámara
  const ligero = !!op.ligero;
  const r = crearRenderer(lienzo, { dpiMax: ligero ? 1.25 : 2, pixelesMax: ligero ? 1.1e6 : 2.2e6, antialias: !ligero });
  if (!r) { limpiarNodos(); return null; }
  sobras.push(() => r.destruir());
  r.fijarEscena({ cielo: mundo.cielo, luz: mundo.luz, niebla: mundo.niebla });

  let destruido = false, pausado = false, enPantalla = true, raf = 0, ultTs = 0, tTotal = 0, W = 0, H = 0, forzar = true;
  let reducirOp = !!op.reducir, reducir = reducirOp;
  const mql = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mql && mql.matches) reducir = true;
  capa.classList.toggle('es3-quieto', reducir);
  const escuchas = [];
  const escuchar = (destino, tipo, fn, opc) => { if (!destino) return; destino.addEventListener(tipo, fn, opc); escuchas.push({ destino, tipo, fn, opc }); };
  sobras.push(() => { for (const { destino, tipo, fn, opc } of escuchas) { try { destino.removeEventListener(tipo, fn, opc); } catch { /* ya no está */ } } escuchas.length = 0; });
  const oyentesFallo = [];
  const avisarFallo = (motivo) => { for (const f of oyentesFallo.slice()) { try { f(motivo); } catch { /* sigue */ } } if (typeof op.alFallar === 'function') { try { op.alFallar(motivo); } catch { /* sigue */ } } };

  const suelo = (x, z) => Math.max(fin(mundo.altura(x, z), 0), 0);
  const camara = crearCamara({ canvas: lienzo, mundo: { ancho: mundo.ancho, fondo: mundo.fondo }, reducir: true, zoomInicial: ZOOM_INICIAL });
  sobras.push(() => camara.destruir());

  // ---------------------------------------------------------------- el mundo (lo que no cambia)
  const capasGL = [];
  for (const c of mundo.capas) {
    if (vacia(c.malla)) continue;
    const id = r.subir(c.malla);
    if (id >= 0) capasGL.push({ id, programa: c.programa === 'agua' ? 'agua' : 'solido', alfa: Number.isFinite(c.alfa) ? c.alfa : undefined, decal: !!c.decal });
  }

  // ---------------------------------------------------------------- lugares: caseríos (una sola malla) y banderines
  const L = (Array.isArray(lugares) ? lugares : []).filter((l) => l && Number.isFinite(l.x) && Number.isFinite(l.z));
  const NL = L.length, porId = new Map(L.map((l, i) => [l.id, i]));
  const yL = new Float32Array(NL), kL = new Float32Array(NL);
  // El caserío se dibuja a un lado del punto exacto: por el punto pasa el sendero y ahí se para el pastor. Como el pastor se
  // dibuja más grande que el mapa (si no, no se vería), los caseríos crecen con él de cerca; de lejos los reemplaza el rótulo.
  const cX = new Float32Array(NL), cZ = new Float32Array(NL), dX = new Float32Array(NL), dZ = new Float32Array(NL), sepL = new Float32Array(NL);
  const idMolde = new Int32Array(NL), giroL = new Float32Array(NL), matL = [];
  {
    const moldes = new Map();
    for (let i = 0; i < NL; i++) {
      const l = L[i], n = clamp(Math.round(fin(l.n, 3)), 1, 3), grande = n === 1 && l.tipo === 'ciudad', clave = `${l.tipo}|${grande}`;
      if (!moldes.has(clave)) moldes.set(clave, r.subir(mallaLugar(l.tipo, grande)));
      idMolde[i] = moldes.get(clave); kL[i] = ESCALA_LUGAR[n]; matL.push(new Float32Array(16));
      // a qué lado queda: siempre el mismo (sale de su posición) y siempre en tierra
      const giro0 = Math.abs(l.x * 12.9898 + l.z * 78.233) % 6.283;
      giroL[i] = giro0; sepL[i] = 1.25 * kL[i] + 0.35;
      for (let q = 0; q < 8; q++) {
        const g = giro0 + q * 0.7854, x = l.x + Math.cos(g) * sepL[i] * 2.2, z = l.z + Math.sin(g) * sepL[i] * 2.2;
        if (!mundo.enAgua(x, z) && mundo.sdf(x, z) > 0.25) { dX[i] = Math.cos(g); dZ[i] = Math.sin(g); break; }
      }
      cX[i] = l.x + dX[i] * sepL[i]; cZ[i] = l.z + dZ[i] * sepL[i]; yL[i] = suelo(cX[i], cZ[i]);
    }
  }
  let kCas = 1;
  /** Coloca los caseríos para este cuadro: crecen con el pastor y, al alejarse la cámara, vuelven a su punto exacto. */
  function colocarCaserios(kPastor, foco) {
    const cerca = 1 - suave01((foco - 100) / 60);
    kCas = clamp(kPastor * 0.85, 1, 3.4);
    for (let i = 0; i < NL; i++) {
      const d = sepL[i] * kCas * cerca;
      cX[i] = L[i].x + dX[i] * d; cZ[i] = L[i].z + dZ[i] * d; yL[i] = suelo(cX[i], cZ[i]);
    }
  }
  await new Promise((ok) => setTimeout(ok, 0));
  if (destruido) return null;
  const idBanderin = r.subir(mallaBanderin());
  const conLibro = [];   // lugares donde se abre algún libro: llevan banderín
  for (let i = 0; i < NL; i++) { const p = sendero.paradas.get(L[i].id); if (p && p.libros.length) conLibro.push({ i, m: new Float32Array(16), estado: 'porLeer' }); }
  let leidos = new Set(), actual = null, seleccion = null;

  // ---------------------------------------------------------------- el sendero: cinta tenue (todo el camino) y dorada (lo andado)
  const NT = sendero.tramos.length;
  const muestras = sendero.tramos.map((t) => {
    const n = Math.max(1, Math.ceil(t.largo / 1.2)), pts = new Array(n + 1);
    for (let i = 0; i <= n; i++) { const k = i / n; pts[i] = [t.ax + (t.bx - t.ax) * k, t.az + (t.bz - t.az) * k]; }
    return pts;
  });
  /** Los puntos de un tramo entre las fracciones k0..k1, con la altura que pide una cinta de ese ancho (que no se entierre en las laderas). */
  function puntosTramo(t, k0, k1, ancho, sube) {
    const T = sendero.tramos[t], base = muestras[t], n = base.length - 1, out = [];
    const nx = -(T.bz - T.az) / (T.largo || 1), nz = (T.bx - T.ax) / (T.largo || 1), lado = ancho * 0.45;
    const poner = (x, z) => out.push([x, z, Math.max(suelo(x, z), suelo(x + nx * lado, z + nz * lado), suelo(x - nx * lado, z - nz * lado)) + sube]);
    const en = (k) => poner(T.ax + (T.bx - T.ax) * k, T.az + (T.bz - T.az) * k);
    en(k0);
    for (let i = 1; i < n; i++) { const k = i / n; if (k > k0 + 1e-4 && k < k1 - 1e-4) poner(base[i][0], base[i][1]); }
    en(k1);
    return out;
  }
  const altoCinta = (ancho) => Math.min(0.022 * (ancho / ANCHOS[0]), 0.1);
  const tenueGL = new Array(ANCHOS.length).fill(-1);
  function tenueDe(nivel) {
    if (tenueGL[nivel] >= 0) return tenueGL[nivel];
    const a = ANCHOS[nivel], piezas = [];
    for (let t = 0; t < NT; t++) piezas.push(cinta(puntosTramo(t, 0, 1, a, 0.03), a, altoCinta(a), COLOR_TENUE));
    tenueGL[nivel] = r.subir(unir(piezas));
    return tenueGL[nivel];
  }
  const oro = { id: r.subir(TRI_VACIO(), { dinamica: true }), parcial: r.subir(TRI_VACIO(), { dinamica: true }), nivel: -1, firma: -1, hay: false, hayParcial: false, sParcial: NaN, nivelParcial: -1 };
  const andado = new Float32Array(NT);
  const oroTramo = ANCHOS.map(() => new Array(NT).fill(null));   // la cinta dorada de cada tramo completo, ya hecha (por ancho)
  function oroAlDia(nivel, s) {
    tramosAndados(sendero, s, andado);
    let firma = 0, parcialT = -1;
    for (let t = 0; t < NT; t++) { if (andado[t] >= 1) firma = (firma * 31 + t + 1) % 2147483647; else if (andado[t] !== 0) parcialT = t; }
    const a = ANCHOS[nivel] * 1.12, alto = altoCinta(a) * 1.9;
    if (firma !== oro.firma || nivel !== oro.nivel) {
      oro.firma = firma; oro.nivel = nivel;
      const piezas = [], hechas = oroTramo[nivel];
      for (let t = 0; t < NT; t++) if (andado[t] >= 1) piezas.push(hechas[t] || (hechas[t] = cinta(puntosTramo(t, 0, 1, a, 0.035), a, alto, COLOR_ORO)));
      oro.hay = piezas.length > 0;
      r.reemplazar(oro.id, oro.hay ? unir(piezas) : TRI_VACIO());
    }
    if (parcialT < 0) { oro.hayParcial = false; oro.sParcial = NaN; return; }
    if (oro.sParcial === s && oro.nivelParcial === nivel) return;
    oro.sParcial = s; oro.nivelParcial = nivel;
    const k = andado[parcialT], m = k > 0 ? cinta(puntosTramo(parcialT, 0, k, a, 0.035), a, alto, COLOR_ORO) : cinta(puntosTramo(parcialT, 1 + k, 1, a, 0.035), a, alto, COLOR_ORO);
    oro.hayParcial = !vacia(m);
    r.reemplazar(oro.parcial, oro.hayParcial ? m : TRI_VACIO());
  }

  // ---------------------------------------------------------------- el pastor, el rebaño y la barca
  const pastor = mallasPastor();
  const idCuerpo = r.subir(pastor.cuerpo), idBrazo = r.subir(pastor.brazo), idOveja = r.subir(mallaOveja()), idBarca = r.subir(mallaBarca());
  const idSombra = r.subir(mallaSombra()), idAro = r.subir(toro(0.62, 0.05, 5, 28, '#fff3c4'));
  const mCuerpo = new Float32Array(16), mBrazo = new Float32Array(16), mBarca = new Float32Array(16), mAro = new Float32Array(16), mSombra = new Float32Array(16), mTmp = new Float32Array(16), mHombro = new Float32Array(16);
  const ovejas = Array.from({ length: N_OVEJAS }, (_, i) => ({ x: 0, z: 0, y: 0, rumbo: 0, listo: false, m: new Float32Array(16), ms: new Float32Array(16), fase: i * 1.37 }));
  const pos = { x: 0, z: 0, rumbo: 0, paso: 0 }, posO = { x: 0, z: 0, rumbo: 0, paso: 0 };
  const sTope = sendero.largo;
  let sAct = clamp(fin(op.s, 0), 0, sTope), viaje = null;   // viaje = { s0, s1, t, T }
  let rumboS = sendero.posicion(sAct, pos).rumbo, yS = suelo(pos.x, pos.z), andar = 0, enBarca = mundo.enAgua(pos.x, pos.z) ? 1 : 0, sentido = 1, flota = enBarca > 0.5;
  camara.seguir(pos.x, pos.z, rumboS, yS + ALTURA_FOCO);
  camara.reducirMovimiento(reducir);

  // ---------------------------------------------------------------- rótulos: lugares (nombre antiguo + nombre de hoy) y regiones
  const hoyTxt = (o) => `${u('hoy', 'today')}: ${Ln(o)}`;
  const et = L.map((l, i) => {
    const el = doc.createElement('button');
    el.type = 'button'; el.className = 'es3-et'; el.dataset.m = '2'; el.style.visibility = 'hidden';
    const caja = doc.createElement('span'); caja.className = 'es3-caja';
    const pin = doc.createElement('span'); pin.className = 'es3-pin'; pin.setAttribute('aria-hidden', 'true');
    const p = sendero.paradas.get(l.id), nLibros = p ? p.libros.length : 0;
    pin.textContent = nLibros > 0 ? String(nLibros) : '';
    const tx = doc.createElement('span'); tx.className = 'es3-tx';
    const ant = doc.createElement('b'); ant.textContent = Ln(l.antiguo);
    const hoy = doc.createElement('i'); hoy.className = 'es3-hoy'; hoy.textContent = hoyTxt(l.hoy);
    tx.append(ant, hoy); caja.append(pin, tx); el.appendChild(caja);
    el.setAttribute('aria-label', `${Ln(l.antiguo)} — ${hoyTxt(l.hoy)}${nLibros ? u(`. Aquí se abren ${nLibros} libro${nLibros === 1 ? '' : 's'}.`, `. ${nLibros} book${nLibros === 1 ? '' : 's'} open${nLibros === 1 ? 's' : ''} here.`) : ''}`);
    el.addEventListener('click', (ev) => { ev.stopPropagation(); if (alLugar) { try { alLugar(l.id); } catch { /* la vista falló: la escena sigue */ } } });
    capa.appendChild(el);
    return { el, i, id: l.id, n: clamp(Math.round(fin(l.n, 3)), 1, 3), extra: !!l.extra, libros: nLibros, modo: 2, w: 120, h: 34, sx: 0, sy: 0, tx: NaN, ty: NaN, prio: 0, clase: '', marcas: -1, ancla: 0 };
  });
  const regiones = REGIONES.map((g) => {
    const el = doc.createElement('div');
    el.className = `es3-reg es3-rn${g.n}${g.mar ? ' es3-mar' : ''}`; el.dataset.v = '1'; el.style.visibility = 'hidden';
    el.setAttribute('aria-hidden', 'true');
    const b = doc.createElement('span'); b.textContent = Ln(g.antiguo);
    const i = doc.createElement('i'); i.textContent = hoyTxt(g.hoy);
    el.append(b, i); capa.appendChild(el);
    const p = aMundo(g.p[0], g.p[1]);
    return { el, x: p[0], z: p[1], y: suelo(p[0], p[1]), n: g.n, mar: !!g.mar, w: 120, h: 26, vis: true, tx: NaN, ty: NaN };
  });
  capa.appendChild(marcaAqui);
  // medidas (una sola vez, con todo en pantalla pero invisible)
  for (const e of et) { const c = e.el.firstChild; e.w = Math.ceil(c.offsetWidth) || 120; e.h = Math.ceil(c.offsetHeight) || 34; e.el.dataset.m = '0'; e.modo = 0; e.el.style.visibility = ''; }
  for (const g of regiones) { g.w = Math.ceil(g.el.offsetWidth) || 120; g.h = Math.ceil(g.el.offsetHeight) || 26; g.el.dataset.v = '0'; g.vis = false; g.el.style.visibility = ''; }
  let alLugar = null;

  // ---------------------------------------------------------------- calidad adaptable, ritmo y visibilidad
  const techoCal = ligero ? 1 : 2;
  const gob = crearGobernador({ techo: techoCal, piso: 0, msLento: MS_LENTO, segLento: SEG_LENTO });
  let nivelCal = gob.nivel, ahorro = gob.ahorro;
  if (nivelCal !== 2) r.calidad(nivelCal);
  const ritmo = crearRitmo();
  let tsCuadro = ahora(), ultRaf = 0, ultMedida = 0, medirSiguiente = false, fallos = 0;
  const despertar = () => ritmo.despertar(ahora());
  for (const tipo of ['pointerdown', 'keydown', 'wheel', 'touchstart']) escuchar(doc, tipo, despertar, { capture: true, passive: true });
  const off = { x: 0, y: 0, tx: 0, ty: 0 };
  let reservaHoja = { abajo: 0, arriba: 0, izq: 0, der: 0 }, barraArriba = 0, barraAbajo = 0;
  function aplicarReserva() {
    const q = reservaHoja, ab = Math.max(fin(q.abajo, 0), barraAbajo), ar = Math.max(fin(q.arriba, 0), barraArriba);
    off.ty = H > 0 ? clamp((ab - ar) / H, -0.9, 0.9) : 0;
    off.tx = W > 0 ? clamp((fin(q.izq, 0) - fin(q.der, 0)) / W, -0.9, 0.9) : 0;
    forzar = true;
  }
  function medir() {
    const rect = contenedor.getBoundingClientRect(), w = Math.floor(rect.width), h = Math.floor(rect.height);
    if (w === W && h === H) return;
    W = w; H = h; aplicarReserva();
    if (W > 0 && H > 0) r.redimensionar(W, H);
    forzar = true; evaluar();
  }
  let ro = null, io = null;
  sobras.push(() => { if (ro) ro.disconnect(); if (io) io.disconnect(); });
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(medir); ro.observe(contenedor); } else escuchar(window, 'resize', medir);
  if (typeof IntersectionObserver === 'function') { io = new IntersectionObserver((es) => { const v = es.length ? es[es.length - 1].isIntersecting : true; if (v !== enPantalla) { enPantalla = v; evaluar(); } }); io.observe(contenedor); }
  escuchar(doc, 'visibilitychange', () => evaluar());
  if (mql && typeof mql.addEventListener === 'function') escuchar(mql, 'change', () => fijarReducir(reducirOp || mql.matches));
  const hayCuadroUtil = () => !destruido && !pausado && !doc.hidden && enPantalla && W > 0 && H > 0 && !r.perdido();
  function evaluar() {
    if (hayCuadroUtil()) { if (!raf) { ultTs = 0; ultRaf = 0; ultMedida = 0; medirSiguiente = false; ritmo.reiniciar(); gob.respiro(0.6); raf = requestAnimationFrame(cuadro); } }
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  let temporizadorContexto = 0;
  const armarPlazoContexto = () => {
    clearTimeout(temporizadorContexto); temporizadorContexto = 0;
    if (destruido || doc.hidden || !r.perdido()) return;
    temporizadorContexto = setTimeout(() => { temporizadorContexto = 0; if (!destruido && !doc.hidden && r.perdido()) avisarFallo('contexto'); }, ESPERA_CONTEXTO);
  };
  sobras.push(() => { clearTimeout(temporizadorContexto); if (raf) cancelAnimationFrame(raf); raf = 0; });
  r.alPerder(() => { forzar = true; evaluar(); armarPlazoContexto(); });
  r.alRecuperar(() => { clearTimeout(temporizadorContexto); temporizadorContexto = 0; forzar = true; evaluar(); });
  escuchar(doc, 'visibilitychange', armarPlazoContexto);

  // ---------------------------------------------------------------- un toque en el mapa: el lugar más cercano al dedo
  const tmpP = { x: 0, y: 0, visible: false, d: 0 }, tmpQ = { x: 0, y: 0, visible: false, d: 0 };
  const Ps = new Float32Array(16), vpE = new Float32Array(16);
  function lugarEnPantalla(x, y) {
    let mejor = null, md = 30 * 30;
    for (let i = 0; i < NL; i++) {
      proyectarConMatriz(vpE, cX[i], yL[i] + 0.3, cZ[i], W, H, tmpP);
      if (!tmpP.visible) continue;
      const d2 = (tmpP.x - x) ** 2 + (tmpP.y - y) ** 2;
      if (d2 < md) { md = d2; mejor = L[i].id; }
    }
    return mejor;
  }
  sobras.push(camara.alTocar((t) => {
    if (destruido || W <= 0 || H <= 0 || !alLugar) return;
    const b = lienzo.getBoundingClientRect(), id = lugarEnPantalla(t.x - b.left, t.y - b.top);
    if (id) { try { alLugar(id); } catch { /* la vista falló: la escena sigue */ } }
  }));

  // ---------------------------------------------------------------- piezas del cuadro
  const pool = [], objetos = [];
  let nPool = 0;
  function ob(id, programa, modelo, tinte, alfa, decal) {
    let o = pool[nPool];
    if (!o) o = pool[nPool] = { id: 0, modelo: null, tinte: null, programa: 'solido', alfa: NaN, decal: false };
    nPool++; o.id = id; o.programa = programa; o.modelo = modelo; o.tinte = tinte || null; o.alfa = alfa === undefined ? NaN : alfa; o.decal = !!decal;
    objetos.push(o);
  }
  const firma = new Float64Array(48), firmaPrev = new Float64Array(48);
  const est = { fps: 0, objetos: 0, cuadros: 0, omitidos: 0, saltados: 0, etiquetas: 0 };
  let emaDib = 0;
  const NR = (et.length + regiones.length + 2) + 6;
  const orden = new Int16Array(Math.max(1, NL)), rx0 = new Float32Array(NR), ry0 = new Float32Array(NR), rx1 = new Float32Array(NR), ry1 = new Float32Array(NR);

  function ponerModo(e, modo) { if (e.modo !== modo) { e.modo = modo; e.el.dataset.m = String(modo); e.tx = NaN; } }

  /** Avanza la caminata y coloca al pastor, la barca y las ovejas. */
  function moverRebano(dt, k) {
    let moviendo = false;
    if (viaje) {
      if (reducir) { sAct = viaje.s1; viaje = null; }
      else {
        viaje.t += dt;
        const q = clamp(viaje.t / viaje.T, 0, 1), e = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q);   // arranca y frena suave
        sAct = viaje.s0 + (viaje.s1 - viaje.s0) * e;
        moviendo = q < 1;
        if (!moviendo) { sAct = viaje.s1; viaje = null; }
      }
    }
    sendero.posicion(sAct, pos);
    const rumboMeta = sentido > 0 ? pos.rumbo : pos.rumbo + Math.PI;
    const agua = mundo.enAgua(pos.x, pos.z);
    if (agua !== flota) { // con holgura: en la pura orilla no anda subiendo y bajando de la barca
      const sd = fin(mundo.sdf(pos.x, pos.z), agua ? -1 : 1);
      if (mundo.enLago(pos.x, pos.z) || (agua ? sd < -0.25 : sd > 0.1 || suelo(pos.x, pos.z) > 0.08)) flota = agua;
    }
    const kR = reducir ? 1 : 1 - Math.exp(-dt * 9);
    if (reducir) { rumboS = rumboMeta; andar = 0; enBarca = flota ? 1 : 0; }
    else {
      rumboS += difAng(rumboS, rumboMeta) * (1 - Math.exp(-dt * 10));
      andar += ((moviendo ? 1 : 0) - andar) * (1 - Math.exp(-dt * 6));
      enBarca += ((flota ? 1 : 0) - enBarca) * (1 - Math.exp(-dt * 5));
      if (Math.abs(enBarca - (flota ? 1 : 0)) < 0.004) enBarca = flota ? 1 : 0;
      if (andar < 0.003) andar = 0;
    }
    const b = suave01(enBarca), mece = reducir ? 0 : Math.sin(tTotal * 1.5) * 0.035 * b;
    const yBarca = 0.02 + mece, yCubierta = yBarca + 0.235 * k;
    const yPiso = suelo(pos.x, pos.z);
    yS += ((yPiso * (1 - b) + yCubierta * b) - yS) * kR;
    const fx = Math.sin(rumboS), fz = -Math.cos(rumboS), dx = Math.cos(rumboS), dz = Math.sin(rumboS);   // adelante y derecha
    const pasoF = sAct * 2.6, bote = reducir ? 0 : Math.abs(Math.sin(pasoF)) * 0.05 * andar * (1 - b);
    const respira = reducir ? 1 : 1 + Math.sin(tTotal * 1.4) * 0.012 * (1 - andar);
    matPose(mCuerpo, pos.x, yS + bote * k, pos.z, -rumboS, 0, k, k * respira);
    const giroBrazo = reducir ? 0 : Math.sin(pasoF) * 0.2 * andar * (1 - b) + Math.sin(tTotal * 1.1) * 0.025 * (1 - andar);
    m4.multiplicar(mCuerpo, matPose(mHombro, pastor.hombro[0], pastor.hombro[1], pastor.hombro[2], 0, giroBrazo, 1), mBrazo);
    if (b > 0.02) matPose(mBarca, pos.x, yBarca, pos.z, -rumboS, mece * 0.5, k * (0.86 + 0.14 * b));

    for (let i = 0; i < N_OVEJAS; i++) {
      const o = ovejas[i], ko = k * K_OVEJA[i];
      // en fila sobre el sendero (al caminar) o en rueda alrededor del pastor (al parar)
      const sO = clamp(sAct - sentido * FILA[i][0] * k, 0, sTope);
      sendero.posicion(sO, posO);
      const rO = sentido > 0 ? posO.rumbo : posO.rumbo + Math.PI;
      let filaX = posO.x + Math.cos(rO) * FILA[i][1] * k, filaZ = posO.z + Math.sin(rO) * FILA[i][1] * k;
      if (Math.abs(sO - sAct) < FILA[i][0] * k * 0.6) { filaX = pos.x - fx * FILA[i][0] * k + dx * FILA[i][1] * k; filaZ = pos.z - fz * FILA[i][0] * k + dz * FILA[i][1] * k; }   // al principio o al final del camino no hay sendero detrás
      const a = rumboS + RUEDA[i][0], rr = RUEDA[i][1] * k;
      const ruedaX = pos.x + Math.sin(a) * rr, ruedaZ = pos.z - Math.cos(a) * rr;
      const bx = pos.x + dx * BANCA[i][0] * k + -fx * BANCA[i][1] * k, bz = pos.z + dz * BANCA[i][0] * k + -fz * BANCA[i][1] * k;
      const tx = (ruedaX + (filaX - ruedaX) * andar) * (1 - b) + bx * b, tz = (ruedaZ + (filaZ - ruedaZ) * andar) * (1 - b) + bz * b;
      const rumboO = b > 0.5 ? rumboS : andar > 0.3 ? rO : rumboS + (i % 2 ? 0.5 : -0.4) + i * 0.21;
      if (!o.listo || reducir) { o.x = tx; o.z = tz; o.rumbo = rumboO; o.listo = true; }
      else {
        const ks = 1 - Math.exp(-dt * (andar > 0.3 || b > 0.02 ? 14 : 4.5));
        o.x += (tx - o.x) * ks; o.z += (tz - o.z) * ks; o.rumbo += difAng(o.rumbo, rumboO) * (1 - Math.exp(-dt * 7));
      }
      const yO = suelo(o.x, o.z) * (1 - b) + yCubierta * b;
      const brinco = reducir ? 0 : Math.abs(Math.sin(pasoF * 1.25 + o.fase)) * 0.085 * andar * (1 - b);
      const late = reducir ? 1 : 1 + Math.sin(tTotal * 1.7 + o.fase) * 0.018 * (1 - andar);
      o.y = yO;
      matPose(o.m, o.x, yO + brinco * ko, o.z, -o.rumbo, reducir ? 0 : -Math.sin(pasoF * 1.25 + o.fase) * 0.09 * andar * (1 - b), ko, ko * late);
    }
    return moviendo;
  }

  function dibujarCuadro(dtReal, dt) {
    const D0 = ahora();
    // --- tamaño del rebaño según cómo se ve en pantalla (con la cámara del cuadro anterior: cambia despacio)
    const E0 = camara.estado(), dist0 = Math.max(E0.dist, 1e-3);
    const fov0 = fin(ultFov, 0.7), px1 = (0.7 * 1.05 * H) / (2 * Math.tan(fov0 / 2) * dist0);
    const k = clamp(PX_PASTOR / Math.max(px1, 1e-3), 1, K_PASTOR_MAX);
    const moviendo = moverRebano(dt, k);

    // --- cámara
    camara.seguir(pos.x, pos.z, rumboS, yS + ALTURA_FOCO * k);
    camara.actualizar(dt);
    const M = camara.matrices(W / H);
    const V = M.vista, P = M.proyeccion, foco = M.foco;
    ultFov = M.fov;
    if (reducir) { off.x = off.tx; off.y = off.ty; }
    else {
      const kk = 1 - Math.exp(-dt * 9);
      off.x += (off.tx - off.x) * kk; off.y += (off.ty - off.y) * kk;
      if (Math.abs(off.x - off.tx) < 1e-4) off.x = off.tx;
      if (Math.abs(off.y - off.ty) < 1e-4) off.y = off.ty;
    }
    Ps.set(P); Ps[8] = -off.x; Ps[9] = -off.y;
    m4.multiplicar(Ps, V, vpE);

    // --- sendero: el ancho depende de lo lejos que esté la cámara
    let nivel = nivelCinta;   // con holgura: en el borde entre dos anchos no anda cambiando de uno a otro
    while (nivel < CORTES.length && foco > CORTES[nivel] * 1.08) nivel++;
    while (nivel > 0 && foco < CORTES[nivel - 1] * 0.92) nivel--;
    nivelCinta = nivel;
    oroAlDia(nivel, sAct);
    colocarCaserios(k, foco);

    // --- ¿cambió algo? (con «reducir» un cuadro igual al anterior no se vuelve a dibujar)
    {
      let q = 0;
      for (let i = 0; i < 16; i++) firma[q++] = V[i];
      for (let i = 0; i < 16; i++) firma[q++] = Ps[i];
      firma[q++] = sAct; firma[q++] = rumboS; firma[q++] = W; firma[q++] = H; firma[q++] = nivelCal; firma[q++] = versionEstados; firma[q++] = nivel; firma[q++] = enBarca; firma[q++] = andar;
      let igual = !forzar, movido = false;
      for (let i = 0; i < q; i++) { const d = firma[i] - firmaPrev[i]; if (d !== 0) { igual = false; if (d > 1e-4 || d < -1e-4) { movido = true; break; } } }
      if (movido || moviendo) ritmo.despertar(tsCuadro);
      if (reducir && igual) { est.omitidos++; return; }
      firmaPrev.set(firma);
    }
    forzar = false; est.cuadros++;

    // --- objetos
    objetos.length = 0; nPool = 0;
    for (const c of capasGL) ob(c.id, c.programa, null, null, c.alfa, c.decal);
    ob(tenueDe(nivel), 'solido', null, null, 0.86, true);
    if (oro.hay) ob(oro.id, 'solido', null, null, undefined, true);
    if (oro.hayParcial) ob(oro.parcial, 'solido', null, null, undefined, true);
    // caseríos y banderines: solo de cerca (de lejos los reemplaza el rótulo)
    if (foco < 170) {
      for (let i = 0; i < NL; i++) {
        const l = L[i];
        if (idMolde[i] < 0 || Math.abs(l.x - E0.objetivo[0]) > foco * 2.4 + 20 || Math.abs(l.z - E0.objetivo[2]) > foco * 2.4 + 20) continue;
        ob(idMolde[i], 'solido', matPose(matL[i], cX[i], yL[i], cZ[i], giroL[i], 0, kL[i] * kCas));
      }
    }
    if (foco < 150) {
      const kb = clamp(foco / 26, 1, 3.2);
      for (const bn of conLibro) {
        const l = L[bn.i];
        if (Math.abs(l.x - E0.objetivo[0]) > foco * 2.4 + 20 || Math.abs(l.z - E0.objetivo[2]) > foco * 2.4 + 20) continue;
        matPose(bn.m, cX[bn.i] + 0.42 * kL[bn.i] * kCas, yL[bn.i], cZ[bn.i] + 0.3 * kL[bn.i] * kCas, 0.5, 0, kb * 0.9);
        ob(idBanderin, 'solido', bn.m, TINTE[bn.estado]);
      }
    }
    // rebaño
    const b = suave01(enBarca);
    if (b > 0.02) ob(idBarca, 'solido', mBarca, null, b >= 0.98 ? undefined : b);
    else ob(idAro, 'solido', matEsc(mAro, pos.x, suelo(pos.x, pos.z) + 0.03, pos.z, k, 1, k), null, 0.9, true);
    if (b < 0.5) {
      ob(idSombra, 'sombra', matEsc(mSombra, pos.x, suelo(pos.x, pos.z) + 0.025, pos.z, 0.42 * k, 1, 0.42 * k), null);
      for (let i = 0; i < N_OVEJAS; i++) { const o = ovejas[i], ko = k * K_OVEJA[i]; ob(idSombra, 'sombra', matEsc(o.ms, o.x, suelo(o.x, o.z) + 0.025, o.z, 0.3 * ko, 1, 0.36 * ko), null); }
    }
    ob(idCuerpo, 'solido', mCuerpo, null);
    ob(idBrazo, 'solido', mBrazo, null);
    for (let i = 0; i < N_OVEJAS; i++) ob(idOveja, 'solido', ovejas[i].m, null);

    r.dibujar({ vista: V, proyeccion: Ps, ojo: M.ojo, tiempo: reducir ? 2.4 : tTotal, objetos, foco });
    est.objetos = objetos.length;

    actualizarRotulos(foco, k);
    // marca «aquí vas» cuando el pastor ya se ve diminuto
    if (px1 * k < PX_AQUI) {
      proyectarConMatriz(vpE, pos.x, yS + 1.1 * k, pos.z, W, H, tmpQ);
      if (tmpQ.visible) { marcaAqui.style.display = 'flex'; marcaAqui.style.transform = `translate(${(tmpQ.x - 12).toFixed(1)}px,${(tmpQ.y - 30).toFixed(1)}px)`; } else marcaAqui.style.display = 'none';
    } else if (marcaAqui.style.display !== 'none') marcaAqui.style.display = 'none';

    est.cpu = ahora() - D0;
    medirSiguiente = true;
    if (dtReal > 0 && dtReal < 0.25) { emaDib = emaDib ? emaDib * 0.9 + dtReal * 0.1 : dtReal; est.fps = 1 / emaDib; }
  }
  let ultFov = 0.7, nivelCinta = 0, versionEstados = 0;

  /** Reparto voraz por prioridad: rótulo completo (nombre antiguo + de hoy), si no cabe un punto, si no nada. Las regiones van al final. */
  function actualizarRotulos(foco, kPastor) {
    const lejos = camara.modo === 'mapa' || foco > 150;
    let nc = 0;
    for (let i = 0; i < NL; i++) {
      const e = et[i], l = L[i];
      proyectarConMatriz(vpE, cX[i], yL[i] + 0.75 * kL[i] * kCas + 0.25, cZ[i], W, H, tmpP);
      const esActual = l.id === actual, esSel = l.id === seleccion;
      let ok = tmpP.visible && tmpP.x > -40 && tmpP.x < W + 40 && tmpP.y > -10 && tmpP.y < H + 40;
      if (ok && e.extra && !esSel && foco > 90) ok = false;                 // las otras iglesias de Apocalipsis: solo de cerca
      if (ok && lejos && e.n === 3 && !esActual && !esSel && foco > 420) ok = false;
      if (!ok) { ponerModo(e, 0); continue; }
      e.sx = tmpP.x; e.sy = tmpP.y;
      const estado = esActual ? 2 : leidos.has(l.id) ? 1 : 0, marcas = estado | (esSel ? 4 : 0);
      if (marcas !== e.marcas) { e.marcas = marcas; e.el.className = `es3-et${estado === 2 ? ' es3-leyendo' : estado === 1 ? ' es3-leido' : ''}${esSel ? ' es3-sel' : ''}`; }
      const dd = Math.hypot(l.x - pos.x, l.z - pos.z);
      e.aqui = dd < 0.6 && !e.extra;
      e.prio = (esSel ? 2000 : 0) + (esActual ? 1500 : 0) + (e.aqui ? 1200 : 0) + (4 - e.n) * 100 + (e.libros ? 40 : 0) - Math.min(dd, 400) * 0.12 + (e.modo === 2 ? 12 : 0);
      let j = nc++;
      while (j > 0 && et[orden[j - 1]].prio < e.prio) { orden[j] = orden[j - 1]; j--; }
      orden[j] = i;
    }
    let np = 0, vis = 0, pastorX = NaN, pastorY0 = 0, pastorY1 = 0;
    const choca = (x0, y0, x1, y1) => { for (let q = 0; q < np; q++) if (x0 < rx1[q] && x1 > rx0[q] && y0 < ry1[q] && y1 > ry0[q]) return true; return false; };
    const reservar = (x0, y0, x1, y1) => { rx0[np] = x0; rx1[np] = x1; ry0[np] = y0; ry1[np] = y1; np++; };
    // los rótulos no se meten debajo de las barras ni de la hoja abierta
    {
      const q = reservaHoja, ar = Math.max(fin(q.arriba, 0), barraArriba), ab = Math.max(fin(q.abajo, 0), barraAbajo), de = fin(q.der, 0), iz = fin(q.izq, 0);
      if (ar > 0) reservar(-99, -99, W + 99, ar);
      if (ab > 0) reservar(-99, H - ab, W + 99, H + 99);
      if (de > 0) reservar(W - de, -99, W + 99, H + 99);
      if (iz > 0) reservar(-99, -99, iz, H + 99);
    }
    // el pastor no se tapa con rótulos
    proyectarConMatriz(vpE, pos.x, yS + 0.55 * kPastor, pos.z, W, H, tmpQ);
    if (tmpQ.visible) { pastorX = tmpQ.x; pastorY0 = tmpQ.y - 34; pastorY1 = tmpQ.y + 30; reservar(pastorX - 26, pastorY0, pastorX + 26, pastorY1); }
    for (let q = 0; q < nc; q++) {
      const e = et[orden[q]];
      let modo = 0, ww = e.w, hh = e.h;
      // el lugar donde va el pastor siempre dice su nombre: si el rótulo le caería encima, se sube arriba de él
      const importante = e.id === actual || e.id === seleccion || e.aqui;
      if (importante) {
        if (Math.abs(e.sx - pastorX) < ww / 2 + 29 && e.sy - hh - 6 < pastorY1 && e.sy > pastorY0) e.sy = pastorY0 + 1;
        e.sx = clamp(e.sx, ww / 2 + 6, Math.max(ww / 2 + 6, W - ww / 2 - 6));   // se corre para caber entero en pantalla
      }
      let x0 = e.sx - ww / 2 - 3, x1 = e.sx + ww / 2 + 3, y1 = e.sy - 3, y0 = y1 - hh - 3;
      const cabe = x0 > 2 && x1 < W - 2;
      if (cabe && !choca(x0, y0, x1, y1)) modo = 2;
      else {
        ww = 22; hh = 22; x0 = e.sx - 9; x1 = e.sx + 9; y1 = e.sy - 4; y0 = y1 - 18;
        if (!choca(x0, y0, x1, y1) || importante) modo = 1;
      }
      if (modo === 0) { ponerModo(e, 0); continue; }
      reservar(x0, y0, x1, y1);
      ponerModo(e, modo); vis++;
      const tx = Math.round((e.sx - ww / 2) * 2) / 2, ty = Math.round((e.sy - hh - 4) * 2) / 2;
      if (tx !== e.tx || ty !== e.ty) { e.tx = tx; e.ty = ty; e.el.style.transform = `translate(${tx}px,${ty}px)`; }
    }
    est.etiquetas = vis;
    for (const g of regiones) {
      let ok = g.n === 1 ? foco > 60 : g.n === 2 ? foco > 34 && foco < 620 : foco < 240;
      if (ok) { proyectarConMatriz(vpE, g.x, g.y + 0.1, g.z, W, H, tmpP); ok = tmpP.visible && tmpP.x > g.w / 2 && tmpP.x < W - g.w / 2 && tmpP.y > g.h && tmpP.y < H - 4; }
      if (ok) { const x0 = tmpP.x - g.w / 2 - 2, y0 = tmpP.y - g.h / 2 - 2; if (choca(x0, y0, x0 + g.w + 4, y0 + g.h + 4)) ok = false; else reservar(x0, y0, x0 + g.w + 4, y0 + g.h + 4); }
      if (ok !== g.vis) { g.vis = ok; g.el.dataset.v = ok ? '1' : '0'; g.tx = NaN; }
      if (!ok) continue;
      const tx = Math.round(tmpP.x - g.w / 2), ty = Math.round(tmpP.y - g.h / 2);
      if (tx !== g.tx || ty !== g.ty) { g.tx = tx; g.ty = ty; g.el.style.transform = `translate(${tx}px,${ty}px)`; }
    }
  }

  function cuadro(ts) {
    raf = 0;
    if (!hayCuadroUtil()) return;
    raf = requestAnimationFrame(cuadro);
    const dRaf = ultRaf ? (ts - ultRaf) / 1000 : 0;
    ultRaf = ts;
    if (medirSiguiente) {
      medirSiguiente = false;
      if (gob.medir(dRaf, ultMedida ? (ts - ultMedida) / 1000 : dRaf)) { if (gob.nivel !== nivelCal) { nivelCal = gob.nivel; r.calidad(nivelCal); } ahorro = gob.ahorro; forzar = true; }
      ultMedida = ts;
    }
    if (!ritmo.toca(ts, forzar)) { est.saltados++; return; }
    if (!ultTs) ultTs = ts;
    const dtReal = (ts - ultTs) / 1000;
    ultTs = ts;
    const dt = clamp(dtReal, 0, DT_MAX);
    tTotal += dt; tsCuadro = ts;
    try { dibujarCuadro(dtReal, dt); fallos = 0; }
    catch (err) {
      try { console.warn('escrituras: error en el cuadro', err); } catch { /* sin consola */ }
      if (++fallos >= 8) { pausado = true; evaluar(); avisarFallo('error'); }
    }
  }

  // ---------------------------------------------------------------- API
  function fijarReducir(b) { reducir = !!b; capa.classList.toggle('es3-quieto', reducir); camara.reducirMovimiento(reducir); forzar = true; }
  function caminarA(s, { animar = true } = {}) {
    const meta = clamp(fin(s, sAct), 0, sTope);
    if (Math.abs(meta - sAct) < 1e-6) { viaje = null; return; }
    sentido = meta >= sAct ? 1 : -1;
    if (!animar || reducir) { sAct = meta; viaje = null; for (const o of ovejas) o.listo = false; }
    else viaje = { s0: sAct, s1: meta, t: 0, T: clamp(Math.abs(meta - sAct) / 9, 1.4, 6) };
    forzar = true; ritmo.despertar(ahora()); evaluar();
  }
  function fijarEstados({ leidos: le, actual: ac } = {}) {
    leidos = le instanceof Set ? le : new Set(Array.isArray(le) ? le : []);
    actual = typeof ac === 'string' ? ac : null;
    for (const bn of conLibro) { const id = L[bn.i].id; bn.estado = id === actual ? 'leyendo' : leidos.has(id) ? 'leido' : 'porLeer'; }
    versionEstados++; forzar = true;
  }
  function modoMapa(b = true) {
    seleccion = null;
    camara.fijarModo(b ? 'mapa' : 'seguir');
    // en pantalla vertical el mapa entero queda como una franja: se acerca a donde va el pastor
    if (b && W > 0 && H > W) camara.acercarMapa(pos.x, pos.z, 0.5);
    forzar = true;
  }
  function enfocarLugar(id) {
    const i = porId.get(id);
    if (i === undefined) return false;
    seleccion = id;
    camara.fijarModo('parada', [L[i].x, L[i].z], 5.5, { y: yL[i] });
    forzar = true;
    return true;
  }
  function seguirPastor() { seleccion = null; camara.fijarModo('seguir'); forzar = true; }
  function destruir() {
    if (destruido) return;
    destruido = true;
    for (let i = sobras.length - 1; i >= 0; i--) { try { sobras[i](); } catch { /* ya no está */ } }
    sobras.length = 0; objetos.length = 0; pool.length = 0; oyentesFallo.length = 0;
  }

  // ---------------------------------------------------------------- arranque
  medir();
  if (W > 0 && H > 0) { try { dibujarCuadro(0, 0); } catch (err) { try { console.warn('escrituras: primer cuadro', err); } catch { /* sin consola */ } } }
  evaluar();

  return {
    tipo: '3d', canvas: lienzo, etiquetas: capa, camara,
    caminarA, fijarEstados, modoMapa, enfocarLugar, seguirPastor, reducirMovimiento: fijarReducir,
    caminando: () => !!viaje,
    s: () => sAct,
    modo: () => camara.modo,
    reservar({ abajo = 0, arriba = 0, izq = 0, der = 0 } = {}) { reservaHoja = { abajo, arriba, izq, der }; aplicarReserva(); },
    margenes({ arriba = 0, abajo = 0 } = {}) { barraArriba = Math.max(0, fin(arriba, 0)); barraAbajo = Math.max(0, fin(abajo, 0)); aplicarReserva(); },
    pausar(b = true) { pausado = !!b; if (!pausado) forzar = true; evaluar(); },
    alTocarLugar(fn) { alLugar = typeof fn === 'function' ? fn : null; return () => { if (alLugar === fn) alLugar = null; }; },
    alFallar(fn) { if (typeof fn !== 'function') return () => {}; oyentesFallo.push(fn); return () => { const i = oyentesFallo.indexOf(fn); if (i >= 0) oyentesFallo.splice(i, 1); }; },
    lugarEn: lugarEnPantalla,
    estadisticas: () => ({ ...r.estadisticas(), fps: est.fps, objetos: est.objetos, nivel: nivelCal, cuadros: est.cuadros, omitidos: est.omitidos, saltados: est.saltados, cpu: est.cpu || 0, ahorro, etiquetas: est.etiquetas, s: sAct, enBarca, pastor: [pos.x, yS, pos.z] }),
    renderer: r,
    destruir,
  };
  } catch (e) {
    for (let i = sobras.length - 1; i >= 0; i--) { try { sobras[i](); } catch { /* ya no está */ } }
    throw e;
  }
}
