// Árboles del camino por México: un solo lugar para dibujarlos en el mapa 3D, en los emblemas, en la vista 360 y junto a los
// monumentos. Dibujo con volumen hecho con código (ILUSTRACIÓN: no son fotos ni modelos de nadie), sin librerías.
//
// Cada árbol se arma con la base en el origen (y = 0) y mide EXACTAMENTE `h` de alto; quien lo usa lo coloca y lo gira.
// Lo que los hace verse naturales: tronco que adelgaza y se ladea, ramas que salen de la horqueta, copa de varias masas en
// tres tonos (oscuro abajo, claro arriba, donde pega la luz), y que con otra `semilla` sale otro árbol (ninguno se repite).
//
//   detalle 0: lo mínimo (árboles de unos pocos píxeles: el mapa y los emblemas).
//   detalle 1: medio (árboles a lo lejos en la vista 360 y junto a los monumentos).
//   detalle 2: completo (los que quedan cerca de quien mira).
//
// Opciones comunes: { detalle, semilla, verdes: [oscuro, medio?, claro?], tronco, ancho }.
import { m4 } from './mates.js';
import { color, cilindro, esfera, prisma, unir, transformar } from './mallas.js';

const PI = Math.PI, TAU = PI * 2;
const acl = color.aclarar, osc = color.oscurecer, mez = color.mezclar;
const pon = (m, x = 0, y = 0, z = 0, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));
/** Azar repetible (misma semilla, mismo árbol). */
function azar(semilla) {
  let a = (Math.round(Number.isFinite(semilla) ? semilla : 1) * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** Un tramo de tronco o rama que va del punto a al b, más grueso en a. */
function tramo(a, b, r1, r2, lados, c1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6;
  return pon(cilindro(r2, r1, L, lados, c1), a[0], a[1], a[2], { rz: -Math.atan2(dx, dy), rx: Math.atan2(dz, Math.hypot(dx, dy)) });
}
/** Los tres tonos de la copa a partir de uno, dos o tres colores. */
function tonos(verdes, defecto) {
  const v = Array.isArray(verdes) && verdes.length && typeof verdes[0] !== 'number' ? verdes : verdes ? [verdes] : defecto;
  const medio = v[1] || acl(v[0], 0.1);
  return [v[0], medio, v[2] || acl(mez(medio, '#c9d96a', 0.18), 0.08)];
}
/** Deja la malla midiendo exactamente `h` de alto (la base sigue en y = 0). */
function aAltura(m, h) {
  let top = 0;
  for (let i = 1; i < m.pos.length; i += 3) if (m.pos[i] > top) top = m.pos[i];
  if (!(top > 0) || !(h > 0)) return m;
  const k = h / top;
  return transformar(m, m4.componer({ e: [k, k, k] }));
}
const nivel = (o) => (o && (o.detalle === 0 || o.detalle === 2) ? o.detalle : 1);

/**
 * Árbol de copa redonda (encino, fresno, laurel…): tronco ladeado, ramas y una copa de varias masas.
 * Triángulos aproximados: 56 (detalle 0), 110 (1), 190 (2).
 */
export function frondoso(h, o = {}) {
  const d = nivel(o), rnd = azar(o.semilla), [v0, v1, v2] = tonos(o.verdes, ['#3f7f45', '#4a8c4f']);
  const cafe = o.tronco || '#6b4a2f', ancho = (o.ancho || 1) * (0.92 + rnd() * 0.2);
  const hT = 0.3 + rnd() * 0.08, rT = 0.034, ladea = d ? 0.04 : 0.02;
  const lx = (rnd() - 0.5) * ladea, lz = (rnd() - 0.5) * ladea;
  const partes = [tramo([0, 0, 0], [lx, hT, lz], rT * 1.3, rT * 0.78, [3, 5, 6][d], cafe)];
  if (d === 2) partes.push(cilindro(rT * 1.25, rT * 2.1, 0.05, 5, osc(cafe, 0.12))); // el arranque de las raíces
  // las masas de la copa: una al centro y otras alrededor, unas más arriba (claras) y otras más abajo (oscuras)
  const R = 0.27 * ancho, cy = 0.64, masas = [[lx, cy, lz, R, v1]];
  const n = [2, 3, 5][d], g0 = rnd() * TAU;
  for (let i = 0; i < n; i++) {
    const a = g0 + (i / n) * TAU + (rnd() - 0.5) * 0.5, lejos = R * (0.66 + rnd() * 0.22);
    const sube = (i % 2 ? 0.28 : -0.16) * R + (rnd() - 0.5) * R * 0.3, r = R * (0.66 + rnd() * 0.16);
    masas.push([lx + Math.cos(a) * lejos, cy + sube, lz + Math.sin(a) * lejos, r, sube > 0.1 * R ? v2 : sube < -0.08 * R ? v0 : v1]);
  }
  if (d === 2) masas.push([lx + (rnd() - 0.5) * R * 0.4, cy + R * 0.58, lz + (rnd() - 0.5) * R * 0.4, R * 0.62, v2]); // la coronilla, a la luz
  const malla = [[[3, 6], [2, 6], [2, 4]], [[3, 6], [3, 5], [2, 6], [2, 5]], [[3, 8], [3, 6], [3, 6], [2, 6], [3, 6], [2, 6], [3, 6]]][d];
  masas.forEach(([x, y, z, r, c1], i) => {
    const [an, sg] = malla[Math.min(i, malla.length - 1)];
    partes.push(pon(esfera(r, an, sg, c1), x, y, z, { e: [1, 0.86, 1], ry: rnd() * TAU }));
  });
  // ramas: de la horqueta hacia las masas de alrededor (se asoman por debajo de la copa)
  for (let i = 1; i <= [0, 2, 3][d] && i < masas.length; i++) {
    const [x, y, z] = masas[i];
    partes.push(tramo([lx, hT * 0.9, lz], [lx + (x - lx) * 0.85, y - R * 0.15, lz + (z - lz) * 0.85], rT * 0.55, rT * 0.3, 3, osc(cafe, 0.08)));
  }
  return aAltura(unir(partes), h);
}

/**
 * Pino o abeto: tronco a la vista abajo y varios pisos de ramas, cada vez más chicos y más claros hacia la punta.
 * Triángulos aproximados: 36 (detalle 0), 76 (1), 104 (2).
 */
export function pino(h, o = {}) {
  const d = nivel(o), rnd = azar(o.semilla), [v0, v1, v2] = tonos(o.verdes, ['#2f6b43', '#3a7d4d']);
  const cafe = o.tronco || '#6b4426', ancho = (o.ancho || 1) * (0.94 + rnd() * 0.16);
  const pisos = [3, 4, 5][d], lados = [5, 7, 8][d], y0 = 0.15 + rnd() * 0.05, rB = 0.21 * ancho;
  const partes = [d ? cilindro(0.012, 0.03, 0.62, d === 2 ? 6 : 5, cafe) : cilindro(0, 0.034, 0.5, 3, cafe)];
  const tramoAlto = (1 - y0) / pisos;
  for (let i = 0; i < pisos; i++) {
    const f = pisos > 1 ? i / (pisos - 1) : 0, yb = y0 + tramoAlto * i * 0.94;
    const alto = i === pisos - 1 ? 1 - yb : tramoAlto * 1.75, r = rB * (1 - 0.7 * f) * (0.94 + rnd() * 0.12);
    const mueve = d ? r * 0.1 : 0;
    partes.push(pon(cilindro(0, r, alto, lados, f > 0.7 ? v2 : i % 2 ? v1 : v0), (rnd() - 0.5) * mueve, yb, (rnd() - 0.5) * mueve, { ry: rnd() * TAU }));
  }
  return aAltura(unir(partes), h);
}

/** Una hoja de palma que apunta a +z: de una pieza (detalle 0) o de dos, con la punta colgando. */
function hojaPalma(L, w, c1, c2, sube, cuelga, doble, grosor) {
  if (!doble) return pon(prisma([[-w / 2, 0], [w / 2, 0], [0, L]], grosor, c1), 0, 0, 0, { rx: cuelga });
  const L1 = L * 0.48, L2 = L * 0.66, wp = w * 0.5;
  return unir([
    pon(prisma([[-w * 0.16, 0], [w * 0.16, 0], [wp, L1], [-wp, L1]], grosor, c1), 0, 0, 0, { rx: -sube }),
    pon(prisma([[-wp, 0], [wp, 0], [0, L2]], grosor, c2), 0, Math.sin(sube) * L1, Math.cos(sube) * L1, { rx: cuelga }),
  ]);
}
/**
 * Palma: tronco curvo en tramos, penacho de hojas (unas paradas y otras colgando) y sus cocos.
 * Opciones propias: { giro (hacia dónde se inclina), inclina (cuánto, en partes del alto), hojas }.
 * Triángulos aproximados: 72 (detalle 0), 200 (1), 250 (2).
 */
export function palma(h, o = {}) {
  const d = nivel(o), rnd = azar(o.semilla), [v0, v1] = tonos(o.verdes, ['#3b9448', '#4aa655']);
  const cafe = o.tronco || '#9a6b3d', cafe2 = mez(cafe, '#5a3a1e', 0.25);
  const giro = Number.isFinite(o.giro) ? o.giro : rnd() * TAU, inclina = Number.isFinite(o.inclina) ? o.inclina : 0.04 + rnd() * 0.13;
  const hT = 0.8, tramos = [2, 3, 4][d], lados = [3, 4, 5][d], D = hT * inclina, dx = Math.sin(giro) * D, dz = Math.cos(giro) * D;
  const punto = (t) => [dx * t * t, hT * t, dz * t * t], radio = (t) => 0.034 - 0.016 * t;
  const partes = [];
  for (let k = 0; k < tramos; k++) {
    const t0 = k / tramos, t1 = (k + 1) / tramos;
    partes.push(tramo(punto(t0), punto(t1 + (k < tramos - 1 ? 0.02 : 0)), radio(t0) * (k ? 1 : 1.25), radio(t1), lados, k % 2 ? cafe2 : cafe));
  }
  const [tx, ty, tz] = punto(1), n = Number.isFinite(o.hojas) ? o.hojas : [6, 8, 10][d], L = 0.42, w = L * (d ? 0.4 : 0.4);
  for (let i = 0; i < n; i++) {
    const ry = (i / n) * TAU + giro + (d ? (rnd() - 0.5) * 0.3 : 0), largo = L * (0.88 + rnd() * 0.24);
    const sube = [0.6, 0.25, -0.05][i % 3] + (d ? (rnd() - 0.5) * 0.15 : 0), cuelga = d ? 0.55 + rnd() * 0.35 : i % 2 ? 0.62 : 0.3;
    partes.push(pon(hojaPalma(largo, w, i % 2 ? v1 : v0, i % 2 ? v0 : v1, sube, cuelga, d > 0, 0.012), tx, ty, tz, { ry }));
  }
  if (d) for (let i = 0; i < d + 1; i++) { const a = giro + i * 2.1; partes.push(pon(esfera(0.026, 2, 5, '#6e5230'), tx + Math.cos(a) * 0.03, ty - 0.035, tz + Math.sin(a) * 0.03)); }
  return aAltura(unir(partes), h);
}

/** Matorral bajo de varias masas (para el desierto y el altiplano). */
export function matorral(h, o = {}) {
  const rnd = azar(o.semilla), [v0, v1, v2] = tonos(o.verdes, ['#7a8f46', '#8a9a4f']);
  const partes = [pon(esfera(0.5, 2, 6, v1), 0, 0.35, 0, { e: [1.3, 0.7, 1.3], ry: rnd() * TAU })];
  for (let i = 0; i < 2; i++) { const a = rnd() * TAU, r = 0.3 + rnd() * 0.1; partes.push(pon(esfera(r, 2, 5, i ? v2 : v0), Math.cos(a) * 0.5, 0.3 + i * 0.1, Math.sin(a) * 0.5, { e: [1.2, 0.72, 1.2], ry: rnd() * TAU })); }
  return aAltura(unir(partes), h);
}
