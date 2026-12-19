// Barranca de Huentitán: dibuja el mundo de `mundo.js` y a la excursionista de `personaje.js` con el motor realista propio
// (js/barranca/render.js: luz física, texturas generadas por código, sombras suaves, niebla exponencial, curva de tono ACES y, en equipos
// fuertes, oclusión en pantalla, bloom y profundidad de campo). Sin WebGL2 se usa el renderer del Camino (js/camino/render.js) con el mundo
// sencillo de antes: plan B que se ve bien y funciona igual.
// Dos cámaras: tercera persona (de espaldas, orbital libre 360°) y primera persona (a la altura de los ojos, inclinada con la pendiente,
// con el balanceo de la cabeza al caminar y las manos a la vista al escalar). Las cuentas de cámara son puras y se prueban en Node.
//
// Piso de movimiento: lo que se mueve es lo que la persona hace (caminar, escalar, girar la cámara) y la respiración de la excursionista al
// descansar (reposo lento). Con «reducir movimiento» no se balancea nada: ni brazos, ni piernas, ni la cabeza en primera persona.
import { m4, clamp } from '../camino/mates.js';
import { crearRenderer, mallaSombra } from '../camino/render.js';
import { crearGobernador } from '../camino/ritmo.js';
import { crearRendererReal } from './render.js';
import { armarMundo, alturaMundo, INST_ALTO } from './mundo.js';
import { cargarRecursos } from './recursos.js';
import { excursionista, pose, localPartes, manoPrimera, poseManos, cabeceo } from './personaje.js';

const RAD = Math.PI / 180;
const norm = (d) => { const l = Math.hypot(...d); return d.map((v) => v / l); };
// Cuánta de la irradiancia de los armónicos del cielo CC0 se usa como luz ambiente (ver `conLuz`).
const LUZ_AMBIENTE_CIELO = 0.3;
// Plan B (renderer del Camino): la tarde nublada de la primera versión.
export const AMBIENTE = Object.freeze({
  cielo: { arriba: [0.4, 0.5, 0.72], horizonte: [0.9, 0.79, 0.68] },
  luz: { dir: norm([-0.84, 0.42, 0.38]), color: [0.94, 0.68, 0.48], ambiente: [0.55, 0.57, 0.67], suelo: [0.42, 0.35, 0.3], sombra: 0.8, resplandor: 0.5 },
  niebla: { color: [0.7, 0.74, 0.82], inicio: 140, fin: 1750 },
  nubes: 0.5,
});
// Motor realista: día nublado y difuso. Mucha luz de cielo, un sol tenue y alto que apenas marca sombras suaves, y la niebla
// azul grisácea (#9eaab3, valor del SPEC) que le da profundidad y escala al cañón. Si llega el cielo CC0, la luz difusa sale de él.
export const AMBIENTE_REAL = Object.freeze({
  cielo: { arriba: [0.55, 0.61, 0.69], horizonte: [0.75, 0.78, 0.81] },
  luz: { dir: norm([-0.45, 0.8, 0.4]), color: [0.92, 0.88, 0.82], ambiente: [0.66, 0.7, 0.76], suelo: [0.44, 0.4, 0.34] },
  niebla: { color: [0x9e / 255, 0xaa / 255, 0xb3 / 255], densidad: 0.0009 },   // el río (a ~700 m de Las Vías) se alcanza a ver entre la bruma
  nubes: 0.85,
  exposicion: 1.05,
  post: { bloom: 0.12, umbral: 0.9 },   // valores del SPEC (solo se nota en calidad 2)
});
export const PITCH_MIN = -20, PITCH_MAX = 70, DIST_MIN = 2.4, DIST_MAX = 9;

/** Vector hacia donde mira una cámara con rumbo `yaw` (0 = norte = −z) y `pitch` (+ = mirando hacia abajo). */
export function direccion(yaw, pitch) {
  const y = yaw * RAD, p = pitch * RAD;
  return [Math.sin(y) * Math.cos(p), -Math.sin(p), -Math.cos(y) * Math.cos(p)];
}

/**
 * Cámara de tercera persona: orbita alrededor de la excursionista. `yaw` y `pitch` en grados (yaw absoluto), `dist` en metros.
 * `suelo(x, z)` da la altura del terreno: la cámara nunca entra en la ladera (sube por encima). Devuelve { ojo, mira, foco }.
 */
export function camaraTercera(p, yaw, pitch, dist, suelo) {
  const mira = [p.x, p.y + 1.25, p.z], d = direccion(yaw, clamp(pitch, PITCH_MIN, PITCH_MAX)), L = clamp(dist, DIST_MIN, DIST_MAX);
  const ojo = [mira[0] - d[0] * L, mira[1] - d[1] * L, mira[2] - d[2] * L];
  if (typeof suelo === 'function') { const h = suelo(ojo[0], ojo[2]) + 0.5; if (ojo[1] < h) ojo[1] = h; }
  return { ojo, mira, foco: L };
}

/**
 * Cámara de primera persona: a la altura de los ojos; la mirada se inclina con la pendiente (hacia arriba al subir de frente).
 * `bob` (opcional, de `cabeceo`): { dy, rz } balanceo de la cabeza; sin él la cámara va fija.
 */
export function camaraPrimera(p, yaw, pitch, grados = 0, escalando = false, bob = null) {
  const ojo = [p.x, p.y + (escalando ? 1.35 : 1.6) + (bob ? bob.dy : 0), p.z];
  const incl = clamp(pitch - grados * 0.7, -75, 75), d = direccion(yaw, incl);
  const rz = bob ? bob.rz : 0, y = yaw * RAD;
  // «arriba» se ladea un poco con el paso (giro alrededor de la mirada): derecha = (cos y, 0, sin y)
  const arriba = rz ? [Math.cos(y) * Math.sin(rz), Math.cos(rz), Math.sin(y) * Math.sin(rz)] : [0, 1, 0];
  return { ojo, mira: [ojo[0] + d[0], ojo[1] + d[1], ojo[2] + d[2]], foco: 0, arriba };
}

/** Diferencia corta entre dos rumbos (−180..180). */
export const difRumbo = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;

/** ¿Hay WebGL2 en este aparato? (el motor realista lo necesita) */
function hayWebgl2() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (e) { return false; }
}

/**
 * Prepara el lienzo. Devuelve null si no hay WebGL (la vista muestra su plan B). o: { reducir, calidadMundo, motor: 'real'|'basico', alRecursos (se llama al llegar cada pieza CC0 para que la vista redibuje) }
 * La escena: { dibujar(estado), redimensionar(w, h), calidad(n), destruir(), estadisticas(), motor }
 */
export function crearEscena(lienzo, o = {}) {
  const ligero = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const opR = { dpiMax: ligero ? 1.25 : 2, pixelesMax: ligero ? 1.1e6 : 2.2e6, antialias: !ligero };
  let r = null, real = false;
  if (o.motor !== 'basico') { r = crearRendererReal(lienzo, { ...opR, dpiMax: ligero ? 1.25 : 1.5 }); real = !!r; }   // el realista pinta más por píxel: 1,5 basta
  if (!r) r = crearRenderer(lienzo, opR);
  if (!r) return null;
  const gob = crearGobernador({ techo: ligero ? 1 : 2, piso: 0, msLento: 24, segLento: 1.6 });
  let nivel = gob.nivel;
  if (nivel !== 2) r.calidad(nivel);
  r.fijarEscena(real ? AMBIENTE_REAL : AMBIENTE);

  // el mundo: pocas mallas grandes (una llamada de dibujo por grupo)
  const mundo = armarMundo({ calidad: Number.isFinite(o.calidadMundo) ? o.calidadMundo : ligero ? 0 : 2, realista: real });
  const estaticos = mundo.piezas.map((p) => ({ id: r.subir(p.malla), programa: p.programa, detalle: !!p.detalle, doble: !!p.doble, reemplazo: p.reemplazo || null, oculto: false }));
  // quién camina: el excursionista ('el') o la excursionista ('ella'); cada figura se sube una vez y se guarda por si regresa
  const figuras = {};
  const subirFigura = (q) => {
    const f = excursionista(q), ids = {};
    for (const k of Object.keys(f)) ids[k] = r.subir(f[k].malla);
    return { fig: f, ids, manoI: r.subir(manoPrimera('izq', 0.3, q)), manoD: r.subir(manoPrimera('der', 0.3, q)) };   // cada mano se mueve por su lado
  };
  let quien = o.quien === 'ella' ? 'ella' : 'el';
  figuras[quien] = subirFigura(quien);
  let fig = figuras[quien].fig, idManoI = figuras[quien].manoI, idManoD = figuras[quien].manoD;
  const partes = {}, locales = {};
  for (const k of Object.keys(fig)) partes[k] = { id: figuras[quien].ids[k], m: new Float32Array(16) };
  const idSombra = r.subir(mallaSombra());

  const V = new Float32Array(16), P = new Float32Array(16), base = new Float32Array(16), mSombra = new Float32Array(16);
  const inv = new Float32Array(16), mManoI = new Float32Array(16), mManoD = new Float32Array(16);
  const objetos = [];
  let W = 1, H = 1;

  // ---- piezas CC0 (solo con el motor realista): llegan en segundo plano y mejoran lo dibujado con código; si algo falta, todo sigue igual
  let vivo = true, hayCielo = false, nTexturas = 0, faltan = [];
  const modelos = {};   // tipo → { id (malla), textura, instancias, doble } ya subidos al motor
  const aviso = typeof o.alRecursos === 'function' ? o.alRecursos : null;
  const nuevoCuadro = () => { if (vivo && aviso) { try { aviso(); } catch (e) { /* la vista ya no está */ } } };
  const mInst = new Float32Array(16);
  /** Sube el modelo CC0 de un tipo, arma sus matrices (la escala del mundo es sobre el alto nominal INST_ALTO) y esconde la pieza dibujada. */
  function ponerModelo(tipo, m) {
    if (!vivo || modelos[tipo] || !m || !m.malla) return;
    const lista = (mundo.instancias && mundo.instancias[tipo]) || [];
    if (!lista.length) return;
    let alto = 0; for (let i = 1; i < m.malla.pos.length; i += 3) if (m.malla.pos[i] > alto) alto = m.malla.pos[i];
    const k = (INST_ALTO[tipo] || alto) / (alto || 1);   // el modelo mide `alto`; en el mundo, e × alto nominal
    const mats = new Float32Array(16 * lista.length);
    lista.forEach((it, i) => { const s = it.e * k; m4.componer({ t: [it.x, it.y, it.z], ry: it.ry || 0, e: [s, s, s] }, mInst); mats.set(mInst, 16 * i); });
    const id = r.subir(m.malla), inst = r.instancias(mats), textura = m.imagen ? r.subirTextura(m.imagen) : undefined;
    if (inst < 0) return;
    modelos[tipo] = { id, instancias: inst, textura: textura >= 0 ? textura : undefined, doble: tipo.startsWith('matorral') };
    for (const s of estaticos) if (s.reemplazo === tipo) s.oculto = true;
  }
  // Los SH del cielo CC0 dan una irradiancia ≈3,6 veces la del hemisferio de antes (E arriba/π ≈ 1,27 contra ≈ 0,35): sin ajuste, la
  // escena sube de brillo y las sombras del sol desaparecen. `luz` baja solo la luz ambiente; el fondo y el reflejo quedan igual.
  const conLuz = (d) => (d && typeof d === 'object' ? { luz: LUZ_AMBIENTE_CIELO, ...d } : d);
  function alPieza(tipo, nombre, datos) {
    if (!vivo) return;
    if (tipo === 'cielo') hayCielo = !!r.cielo(conLuz(datos));
    else if (tipo === 'texturas') nTexturas = r.texturasMaterial(datos) || 0;
    else if (tipo === 'modelo') ponerModelo(nombre, datos);
    nuevoCuadro();
  }
  if (real && o.recursos !== false) {
    const cargar = typeof o.cargarRecursos === 'function' ? o.cargarRecursos : cargarRecursos;
    Promise.resolve().then(() => cargar({ alPieza })).then((rec) => {
      if (!vivo || !rec) return;
      faltan = Array.isArray(rec.faltan) ? rec.faltan.slice() : [];
      // por si el aviso por pieza no llegó (otro cargador): se sube lo que falte con el resultado final
      if (rec.cielo && !hayCielo) hayCielo = !!r.cielo(conLuz(rec.cielo));
      if (!nTexturas && rec.texturas && Object.keys(rec.texturas).length) nTexturas = r.texturasMaterial(rec.texturas) || 0;
      for (const [tipo, m] of Object.entries(rec.modelos || {})) ponerModelo(tipo, m);
      nuevoCuadro();
    }).catch((e) => { try { console.info('barranca: no se pudieron cargar las piezas CC0', e); } catch (x) { /* sin consola */ } });
  }

  function redimensionar(w, h) { W = Math.max(1, w); H = Math.max(1, h); r.redimensionar(W, H); gob.respiro(1); }

  /**
   * e: { pos:{x,y,z,grados}, mira (rumbo hacia donde da la cara), estado, fase, camara: 'tercera'|'primera', yaw, pitch, dist, t, dt, reducir }
   * Devuelve la cámara usada (para pruebas y para el HUD).
   */
  function dibujar(e) {
    const p = e.pos, primera = e.camara === 'primera', quieto = !!e.reducir;
    const agarra = e.estado === 'escalando' || e.estado === 'colgado';
    const cam = primera
      ? camaraPrimera(p, e.yaw, e.pitch, (e.grados || 0) * Math.cos(difRumbo(e.mira, e.yaw) * RAD), agarra, cabeceo(e.estado, e.fase || 0, quieto))
      : camaraTercera(p, e.yaw, e.pitch, e.dist, (x, z) => alturaMundo(x, z));
    m4.mirarA(cam.ojo, cam.mira, cam.arriba || [0, 1, 0], V);
    m4.perspectiva((primera ? 70 : 60) * RAD, W / H, primera ? 0.08 : 0.25, 3600, P);
    objetos.length = 0;
    for (const s of estaticos) if (!s.oculto) objetos.push({ id: s.id, programa: s.programa, detalle: s.detalle, doble: s.doble });
    for (const k in modelos) { const m = modelos[k]; objetos.push({ id: m.id, programa: 'solido', doble: m.doble, instancias: m.instancias, textura: m.textura }); }
    // la respiración al descansar usa el reloj (no la fase del paso): ~4 s por respiración, como quien recupera el aliento
    const ps = pose(e.estado, e.estado === 'descansando' || e.estado === 'quieto' ? (e.t || 0) * 1.6 : e.fase || 0, e.grados || 0, quieto);
    if (!primera) {
      m4.componer({ t: [p.x, p.y + (ps.alto || 0), p.z], ry: -e.mira * RAD, rx: ps.inclina || 0 }, base);
      localPartes(fig, ps, locales);
      for (const [k, pa] of Object.entries(partes)) {
        m4.multiplicar(base, locales[k], pa.m);
        objetos.push({ id: pa.id, programa: 'solido', modelo: pa.m });
      }
      m4.componer({ t: [p.x, p.y + 0.04, p.z], ry: -e.mira * RAD, rx: (e.gradosSuelo || 0) * RAD, e: [0.42, 1, 0.5] }, mSombra);
      objetos.push({ id: idSombra, programa: 'sombra', modelo: mSombra });
    } else {
      const manos = poseManos(e.estado, e.fase || 0, quieto);
      if (manos.visible) { // las manos van pegadas a la cámara: modelo = inversa(vista) · mano
        m4.invertir(V, inv);
        m4.multiplicar(inv, manos.izq, mManoI); m4.multiplicar(inv, manos.der, mManoD);
        objetos.push({ id: idManoI, programa: 'solido', modelo: mManoI, sinSombra: true }, { id: idManoD, programa: 'solido', modelo: mManoD, sinSombra: true });
      }
    }
    r.dibujar({ vista: V, proyeccion: P, ojo: cam.ojo, foco: cam.foco, tiempo: e.t || 0, objetos, sombras: { radio: 45 } });
    if (e.dt > 0) {
      const c = gob.medir(e.dt, e.dt);
      if (c && gob.nivel !== nivel) { nivel = gob.nivel; r.calidad(nivel); }
    }
    return cam;
  }

  return {
    perfiles: mundo.perfiles,
    motor: real ? 'real' : 'basico',
    dibujar, redimensionar,
    calidad: (n) => { gob.fijar(n); nivel = gob.nivel; r.calidad(nivel); },
    alPerder: (fn) => r.alPerder(fn), alRecuperar: (fn) => r.alRecuperar(fn),
    estadisticas: () => ({ ...r.estadisticas(), motor: real ? 'real' : 'basico', recursos: { cielo: hayCielo, texturas: nTexturas, modelos: Object.keys(modelos), faltan: faltan.slice() } }),
    respiro: () => gob.respiro(1),
    /** Cambia quién camina ('el' | 'ella'): misma pose y mismo lugar, solo cambia la figura. true si cambió. */
    cambiarFigura(q) {
      const k = q === 'ella' ? 'ella' : 'el';
      if (!vivo || k === quien) return false;
      if (!figuras[k]) figuras[k] = subirFigura(k);
      quien = k; fig = figuras[k].fig; idManoI = figuras[k].manoI; idManoD = figuras[k].manoD;
      for (const kk of Object.keys(partes)) partes[kk].id = figuras[k].ids[kk];
      return true;
    },
    figura: () => quien,
    destruir: () => { vivo = false; r.destruir(); },
  };
}
