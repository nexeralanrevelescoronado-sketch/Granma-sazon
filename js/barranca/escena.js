// Barranca de Huentitán: dibuja el mundo de `mundo.js` con el renderer propio del Camino (js/camino/render.js) y las dos cámaras:
// tercera persona (la excursionista de espaldas, cámara orbital libre 360°) y primera persona (a la altura de los ojos, inclinada con la
// pendiente). Las cuentas de cámara son puras y se prueban en Node (`camaraTercera`, `camaraPrimera`); `crearEscena` es lo que toca WebGL.
//
// Piso de movimiento: lo que se mueve es lo que la persona hace (caminar, escalar, girar la cámara). Con «reducir movimiento» la
// excursionista no balancea brazos ni piernas (solo se inclina con la pendiente) y la cámara sigue sin suavizado. Sin librerías.
import { m4, clamp } from '../camino/mates.js';
import { crearRenderer, mallaSombra } from '../camino/render.js';
import { crearGobernador } from '../camino/ritmo.js';
import { armarMundo, alturaMundo, excursionista, pose } from './mundo.js';

const RAD = Math.PI / 180;
// La tarde nublada en la barranca: el sol bajo por el poniente (−x), luz cálida, cielo con nubes y horizonte claro. Valores propios
// (no se importa la paleta del mapa para no cargar todo el Camino al entrar directo a #/barranca).
const SOL = (() => { const d = [-0.84, 0.42, 0.38], l = Math.hypot(...d); return d.map((v) => v / l); })();
export const AMBIENTE = Object.freeze({
  cielo: { arriba: [0.4, 0.5, 0.72], horizonte: [0.9, 0.79, 0.68] },
  luz: { dir: SOL, color: [0.94, 0.68, 0.48], ambiente: [0.55, 0.57, 0.67], suelo: [0.42, 0.35, 0.3], sombra: 0.8, resplandor: 0.5 },
  niebla: { color: [0.7, 0.74, 0.82], inicio: 140, fin: 1750 },
  nubes: 0.5,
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

/** Cámara de primera persona: a la altura de los ojos; la mirada se inclina con la pendiente (hacia arriba al subir de frente). */
export function camaraPrimera(p, yaw, pitch, grados = 0, escalando = false) {
  const ojo = [p.x, p.y + (escalando ? 1.35 : 1.6), p.z];
  const incl = clamp(pitch - grados * 0.7, -75, 75), d = direccion(yaw, incl);
  return { ojo, mira: [ojo[0] + d[0], ojo[1] + d[1], ojo[2] + d[2]], foco: 0 };
}

/** Diferencia corta entre dos rumbos (−180..180). */
export const difRumbo = (a, b) => ((((b - a) % 360) + 540) % 360) - 180;

/**
 * Prepara el lienzo. Devuelve null si no hay WebGL (la vista muestra su plan B). o: { reducir }
 * La escena: { dibujar(estado), redimensionar(w, h), calidad(n), destruir(), estadisticas() }
 */
export function crearEscena(lienzo, o = {}) {
  const ligero = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const r = crearRenderer(lienzo, { dpiMax: ligero ? 1.25 : 2, pixelesMax: ligero ? 1.1e6 : 2.2e6, antialias: !ligero });
  if (!r) return null;
  const gob = crearGobernador({ techo: ligero ? 1 : 2, piso: 0, msLento: 24, segLento: 1.6 });
  let nivel = gob.nivel;
  if (nivel !== 2) r.calidad(nivel);

  // la tarde nublada: luz cálida y baja; la niebla azulada hace que las montañas del fondo se vean lejanas
  r.fijarEscena(AMBIENTE);

  // el mundo: pocas mallas grandes (una llamada de dibujo por grupo)
  const mundo = armarMundo({ calidad: Number.isFinite(o.calidadMundo) ? o.calidadMundo : ligero ? 0 : 2 });
  const estaticos = mundo.piezas.map((p) => ({ id: r.subir(p.malla), programa: p.programa, detalle: !!p.detalle }));
  const fig = excursionista(), partes = {};
  for (const k of Object.keys(fig)) partes[k] = { id: r.subir(fig[k].malla), piv: fig[k].pivote, m: new Float32Array(16) };
  const idSombra = r.subir(mallaSombra());

  const V = new Float32Array(16), P = new Float32Array(16), base = new Float32Array(16), tmp = new Float32Array(16), mSombra = new Float32Array(16);
  const objetos = [];
  let W = 1, H = 1;

  function redimensionar(w, h) { W = Math.max(1, w); H = Math.max(1, h); r.redimensionar(W, H); gob.respiro(1); }

  /**
   * e: { pos:{x,y,z,grados}, mira (rumbo hacia donde da la cara), estado, fase, camara: 'tercera'|'primera', yaw, pitch, dist, t, dt, reducir }
   * Devuelve la cámara usada (para pruebas y para el HUD).
   */
  function dibujar(e) {
    const p = e.pos, primera = e.camara === 'primera';
    const cam = primera ? camaraPrimera(p, e.yaw, e.pitch, (e.grados || 0) * Math.cos(difRumbo(e.mira, e.yaw) * RAD), e.estado === 'escalando' || e.estado === 'colgado')
      : camaraTercera(p, e.yaw, e.pitch, e.dist, (x, z) => alturaMundo(x, z));
    m4.mirarA(cam.ojo, cam.mira, [0, 1, 0], V);
    m4.perspectiva((primera ? 70 : 60) * RAD, W / H, primera ? 0.12 : 0.25, 3600, P);
    objetos.length = 0;
    for (const s of estaticos) objetos.push({ id: s.id, programa: s.programa, detalle: s.detalle });
    if (!primera) {
      const ps = pose(e.estado, e.fase || 0, e.grados || 0, !!e.reducir);
      m4.componer({ t: [p.x, p.y + ps.alto, p.z], ry: -e.mira * RAD, rx: ps.inclina }, base);
      for (const [k, pa] of Object.entries(partes)) {
        const ang = k === 'torso' ? 0 : ps[k] || 0;
        m4.componer({ t: pa.piv, rx: ang }, tmp);
        m4.multiplicar(base, tmp, pa.m);
        objetos.push({ id: pa.id, programa: 'solido', modelo: pa.m });
      }
      m4.componer({ t: [p.x, p.y + 0.04, p.z], ry: -e.mira * RAD, rx: (e.gradosSuelo || 0) * RAD, e: [0.42, 1, 0.5] }, mSombra);
      objetos.push({ id: idSombra, programa: 'sombra', modelo: mSombra });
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
    dibujar, redimensionar,
    calidad: (n) => { gob.fijar(n); nivel = gob.nivel; r.calidad(nivel); },
    alPerder: (fn) => r.alPerder(fn), alRecuperar: (fn) => r.alRecuperar(fn),
    estadisticas: () => r.estadisticas(),
    respiro: () => gob.respiro(1),
    destruir: () => r.destruir(),
  };
}
