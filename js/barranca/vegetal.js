// Barranca de Huentitán: generadores de vegetación y piedra del mundo realista. Código propio, sin librerías; funciones puras que arman
// mallas con los arreglos extra del contrato (js/barranca/material.js): mat (material por vértice), ao (oclusión horneada) y uv (dentro de
// una tarjeta de hojas o pasto). Todo sale de un `Constructor`: se le van agregando vértices y triángulos y al final `construir()` da la malla.
//
// Qué hay aquí:
//   azar, ruido, fbm        azar repetible y ruido de valor (lo usa también mundo.js)
//   Constructor             acumula vértices con mat/ao/uv y arma la malla (con normales suaves si se pide)
//   tubo                    cilindro que sigue una línea y se adelgaza (troncos, ramas, rodillos, tornillos)
//   roca, piedrita          rocas deformadas con ruido (no esferas lisas); caja irregular (durmientes, bloques de muro)
//   copa, matorral, macolla follaje y pasto hechos de TARJETAS recortadas por `uv`
//   arbol                   árbol de selva baja: tronco y ramas retorcidas, verde o seco
import { color } from '../camino/mallas.js';
import { MAT } from './material.js';

const TAU = Math.PI * 2;
export const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
export const suave = (x, a, b) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mez = color.mezclar;
const clamp01 = (c) => [lim(c[0], 0, 1), lim(c[1], 0, 1), lim(c[2], 0, 1)];

// ------------------------------------------------------------------------------------- azar y ruido
/** Azar repetible. */
export function azar(semilla) {
  let a = (Math.round(Number.isFinite(semilla) ? semilla : 1) * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Ruido de valor suave (0..1). */
export function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Ruido de tres octavas (0..1). */
export const fbm = (x, z) => ruido(x, z) * 0.55 + ruido(x * 2.1 + 17, z * 2.1 - 9) * 0.3 + ruido(x * 4.3 - 5, z * 4.3 + 3) * 0.15;
/** Ruido en 3D (0..1), hecho con dos de 2D. */
const ruido3 = (x, y, z) => (ruido(x + y * 5.37, z - y * 3.11) + ruido(z * 1.7 - y * 2.3 + 40, x * 1.3 + y * 4.1 - 13)) / 2;
/** Ruido por posición (el mismo punto da siempre lo mismo: las costuras de una malla no se abren). */
const hashPos = (x, y, z, s) => hash2(Math.round(x * 997) + s * 131, Math.round(y * 991) * 7 + Math.round(z * 983) * 13);

// ------------------------------------------------------------------------------------- vectores mínimos
const sum = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const res = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0]; };

/** Normales suaves a partir de las caras (promedio por vértice, ponderado por el área). */
export function normalesDeCaras(pos, idx, v0 = 0, i0 = 0) {
  const nor = new Float32Array(pos.length);
  for (let i = i0; i < idx.length; i += 3) {
    const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
    const wx = pos[C] - pos[A], wy = pos[C + 1] - pos[A + 1], wz = pos[C + 2] - pos[A + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const q of [A, B, C]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; }
  }
  for (let i = v0 * 3; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
    if (l > 1e-9) { nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } else { nor[i] = 0; nor[i + 1] = 1; nor[i + 2] = 0; }
  }
  return nor;
}

// ------------------------------------------------------------------------------------- el constructor de mallas
/** Acumula vértices (con material, oclusión y uv) y triángulos; `construir()` entrega la malla con arreglos tipados. */
export class Constructor {
  constructor() { this.reiniciar(); this.hechas = []; }
  reiniciar() { this.pos = []; this.nor = []; this.col = []; this.mat = []; this.ao = []; this.uv = []; this.idx = []; this.n = 0; this.conUv = false; }
  /** Si ya hay más de `max` vértices, cierra la malla actual y empieza otra (así ninguna pasa de los índices de 16 bits). Se llama entre objeto y objeto. */
  punto(max = 58000) { if (this.n > max) { this.hechas.push(this.construir()); this.reiniciar(); } }
  /** Todas las mallas armadas (las cerradas con `punto` y la actual). */
  todo(o) { const out = [...this.hechas]; if (this.n) out.push(this.construir(o)); return out; }
  /** Agrega un vértice y devuelve su índice. `c` es [r,g,b] 0..1. */
  v(x, y, z, nx, ny, nz, c, mat = 0, ao = 1, u = 0, w = 0) {
    const l = Math.hypot(nx, ny, nz) || 1;
    this.pos.push(x, y, z); this.nor.push(nx / l || 0, ny / l, nz / l);
    this.col.push(lim(c[0], 0, 1), lim(c[1], 0, 1), lim(c[2], 0, 1));
    this.mat.push(mat); this.ao.push(lim(ao, 0, 1)); this.uv.push(u, w);
    return this.n++;
  }
  t(a, b, c) { this.idx.push(a, b, c); }
  /** Cuadrilátero a, b, c, d en sentido antihorario (dos triángulos). */
  q(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  /** Recalcula las normales de los vértices desde `v0` con las caras desde el índice `i0` (para mallas suaves dentro de un constructor mixto). */
  suavizar(v0, i0) {
    const nor = normalesDeCaras(Float32Array.from(this.pos), this.idx, v0, i0);
    for (let i = v0 * 3; i < nor.length; i++) this.nor[i] = nor[i];
  }
  get vacio() { return this.n === 0; }
  construir({ normales = false } = {}) {
    const n = this.n, pos = Float32Array.from(this.pos), idx = n <= 65535 ? new Uint16Array(this.idx) : new Uint32Array(this.idx);
    const m = { pos, nor: normales ? normalesDeCaras(pos, idx) : Float32Array.from(this.nor), col: Float32Array.from(this.col), idx, mat: Uint8Array.from(this.mat), ao: Float32Array.from(this.ao) };
    if (this.conUv) m.uv = Float32Array.from(this.uv);
    return m;
  }
}

// ------------------------------------------------------------------------------------- tubos
/**
 * Tubo que pasa por los puntos `pts` ([x,y,z]) con radio `radios` (número o lista, uno por punto). o: { col (color o fn(t) → color), mat, ao (número o
 * fn(t)), tapaIni, tapaFin, k (curvatura del brillo) }. t va de 0 a 1 a lo largo del tubo.
 */
export function tubo(b, pts, radios, lados, o = {}) {
  const n = pts.length;
  if (n < 2) return;
  const col0 = typeof o.col === 'string' ? color.hex(o.col) : o.col, mat = o.mat ?? MAT.BASE, colf = typeof col0 === 'function' ? col0 : () => col0 || [0.5, 0.5, 0.5], aof = typeof o.ao === 'function' ? o.ao : () => (o.ao ?? 1);
  const rad = (i) => (Array.isArray(radios) ? radios[i] : radios);
  let T = norm(res(pts[1], pts[0]));
  let N = Math.abs(T[1]) < 0.9 ? norm(cruz([0, 1, 0], T)) : norm(cruz([1, 0, 0], T));
  const base = b.n, anillos = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)];
    T = norm(res(c, a));
    N = norm(res(N, mul(T, dot(N, T))));
    const B = cruz(T, N), t = i / (n - 1), cc = colf(t), A = aof(t), r = rad(i);
    for (let j = 0; j < lados; j++) {
      const an = (j / lados) * TAU, d = sum(mul(N, Math.cos(an)), mul(B, Math.sin(an)));
      b.v(pts[i][0] + d[0] * r, pts[i][1] + d[1] * r, pts[i][2] + d[2] * r, d[0], d[1], d[2], cc, mat, A);
    }
    anillos.push({ T, i0: base + i * lados });
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < lados; j++) {
    const j1 = (j + 1) % lados, a0 = base + i * lados + j, a1 = base + i * lados + j1, b0 = base + (i + 1) * lados + j, b1 = base + (i + 1) * lados + j1;
    b.t(a0, a1, b1); b.t(a0, b1, b0);
  }
  const tapa = (i, signo) => {
    const T0 = anillos[i].T, c = pts[i], cc = colf(i / (n - 1)), A = aof(i / (n - 1)), cv = b.v(c[0], c[1], c[2], T0[0] * signo, T0[1] * signo, T0[2] * signo, cc, mat, A);
    // anillo propio de la tapa (normal hacia afuera del extremo)
    const i0 = b.n;
    for (let j = 0; j < lados; j++) { const q = anillos[i].i0 + j; b.v(b.pos[3 * q], b.pos[3 * q + 1], b.pos[3 * q + 2], T0[0] * signo, T0[1] * signo, T0[2] * signo, cc, mat, A); }
    for (let j = 0; j < lados; j++) { const j1 = (j + 1) % lados; if (signo > 0) b.t(cv, i0 + j, i0 + j1); else b.t(cv, i0 + j1, i0 + j); }
  };
  if (o.tapaFin) tapa(n - 1, 1);
  if (o.tapaIni) tapa(0, -1);
}

// ------------------------------------------------------------------------------------- rocas
let ICO = null;
/** Icosaedro subdividido `nivel` veces (0 = 20 caras, 1 = 80, 2 = 320): { v: [[x,y,z]...], f: [[a,b,c]...] }, caras antihorarias vistas de fuera. */
export function icosfera(nivel = 1) {
  ICO = ICO || {};
  if (ICO[nivel]) return ICO[nivel];
  const t = (1 + Math.sqrt(5)) / 2;
  let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  for (let k = 0; k < nivel; k++) {
    const cache = new Map(), nf = [];
    const medio = (a, c) => {
      const key = a < c ? a * 100000 + c : c * 100000 + a;
      let i = cache.get(key);
      if (i === undefined) { v.push(norm(mul(sum(v[a], v[c]), 0.5))); i = v.length - 1; cache.set(key, i); }
      return i;
    };
    for (const [a, c, d] of f) { const ab = medio(a, c), bc = medio(c, d), ca = medio(d, a); nf.push([a, ab, ca], [c, bc, ab], [d, ca, bc], [ab, bc, ca]); }
    f = nf;
  }
  return (ICO[nivel] = { v, f });
}

/**
 * Roca deformada con ruido: radios (rx, ry, rz) en metros, giro `ry`, enterrada `ent` (fracción de la altura bajo el suelo). Colores por capas
 * (las vetas de la roca) y oclusión horneada: lo bajo, más oscuro. o: { x, y, z, rx, ry, rz, giro, semilla, nivel, cols: [a, b], ent, filo }
 */
export function roca(b, o) {
  const { x, y, z, rx = 1, ry = 0.8, rz = 1, giro = 0, semilla = 1, nivel = 1, cols = ['#8a7a68', '#a08a72'], ent = 0.25, filo = 0.3, mat = MAT.PIEDRA } = o;
  const ico = icosfera(nivel), i0 = b.idx.length, v0 = b.n, cs = Math.cos(giro), sn = Math.sin(giro), c1 = color.hex(cols[0]), c2 = color.hex(cols[1]);
  const s = semilla * 3.7;
  for (const d of ico.v) {
    const g = ruido3(d[0] * 1.9 + s, d[1] * 1.9, d[2] * 1.9 - s), h = ruido3(d[0] * 4.4 - s, d[1] * 4.4 + s, d[2] * 4.4);
    let r = 1 + (g - 0.5) * 0.8 * filo * 2 + (h - 0.5) * 0.22;
    const dy = d[1] > 0.55 ? d[1] * 0.82 : d[1];            // arriba más plana
    // capas: la altura se aplana en escalones suaves, como los estratos
    const estrato = Math.round(dy * 3.2) / 3.2;
    const py = (dy * 0.7 + estrato * 0.3) * ry * r, px = d[0] * rx * r, pz = d[2] * rz * r;
    const wx = x + px * cs + pz * sn, wz = z - px * sn + pz * cs, wy = y + py - ry * ent;
    const k = ruido3(d[0] * 2.2 + 9, d[1] * 6 + s, d[2] * 2.2) , cc = mez(mez(c1, c2, k), [0.3, 0.26, 0.22], lim((0.45 - d[1]) * 0.3, 0, 0.3));
    b.v(wx, wy, wz, d[0], d[1], d[2], cc, mat, 0.5 + 0.5 * suave(d[1], -0.7, 0.5));
  }
  for (const [a, c, e] of ico.f) b.t(v0 + a, v0 + c, v0 + e);
  b.suavizar(v0, i0);
}

/** Piedrita suelta (12 vértices, 20 triángulos): chata y torcida. */
export function piedrita(b, x, y, z, r, rnd, cols) {
  roca(b, { x, y, z, rx: r * (0.8 + rnd() * 0.6), ry: r * (0.45 + rnd() * 0.3), rz: r * (0.8 + rnd() * 0.5), giro: rnd() * TAU, semilla: Math.floor(rnd() * 500), nivel: 0, cols, ent: 0.35, filo: 0.5 });
}

/**
 * Caja irregular (durmiente de concreto, bloque de muro): esquinas despostilladas, bordes con ruido, grietas modeladas. Sin cara de abajo (va
 * enterrada). `ex, ey, ez` son los ejes locales (derecha, arriba y su producto) y `o` el centro.
 * p: { largo, alto, ancho, cols: [a, b], mat, chip, ruido, grieta (0..2), res: { x, z, y }, semilla, ao }
 */
export function cajaIrregular(b, o, ex, ey, ez, p) {
  const { largo: L, alto: H, ancho: W, cols = ['#8d867a', '#6f675d'], mat = MAT.CONCRETO, chip = 0.035, ruido: rz = 0.008, res = { x: 6, z: 3, y: 2 }, semilla = 1, mancha = 0.4 } = p;
  const rnd = azar(semilla), c1 = color.hex(cols[0]), c2 = color.hex(cols[1]);
  const xs = [], zs = [], ys = [];
  for (let i = 0; i <= res.x; i++) xs.push(-L / 2 + (L * i) / res.x);
  for (let i = 0; i <= res.z; i++) zs.push(-W / 2 + (W * i) / res.z);
  for (let i = 0; i <= res.y; i++) ys.push(-H / 2 + (H * i) / res.y);
  const grietas = [];
  for (let g = 0; g < (p.grieta || 0); g++) { const xc = (rnd() - 0.5) * L * 0.7; grietas.push(xc); xs.push(xc - 0.012, xc, xc + 0.012); }
  xs.sort((a, c) => a - c);
  const mundo = (lx, ly, lz) => [o[0] + ex[0] * lx + ey[0] * ly + ez[0] * lz, o[1] + ex[1] * lx + ey[1] * ly + ez[1] * lz, o[2] + ex[2] * lx + ey[2] * ly + ez[2] * lz];
  // desplazamiento determinista por posición local: las costuras entre caras coinciden
  const desplazar = (lx, ly, lz) => {
    const ax = L / 2 - Math.abs(lx), az = W / 2 - Math.abs(lz), ay = H / 2 - ly;
    let x = lx, y = ly, z = lz;
    const h1 = hashPos(lx, ly, lz, semilla), h2 = hashPos(lx + 1, ly, lz - 1, semilla + 3), h3 = hashPos(lx - 2, ly + 1, lz, semilla + 7);
    x += (h1 - 0.5) * rz * 2; y += (h2 - 0.5) * rz * 2; z += (h3 - 0.5) * rz * 2;
    // despostillado: lo más cercano a una esquina o arista de arriba se mete
    const borde = (ax < 0.02 ? 1 : 0) + (az < 0.02 ? 1 : 0) + (ay < 0.02 ? 1 : 0);
    if (borde >= 2) { const k = chip * (0.4 + 1.2 * h1); x -= Math.sign(lx) * k * (ax < 0.02 ? 1 : 0.3); z -= Math.sign(lz) * k * (az < 0.02 ? 1 : 0.3); y -= k * (ay < 0.02 ? 1 : 0.2); }
    else if (borde === 1 && h2 > 0.55) { const k = chip * 0.45 * h3; if (ay < 0.02) y -= k; else if (ax < 0.02) x -= Math.sign(lx) * k; else z -= Math.sign(lz) * k; }
    let cr = 0;
    if (ay < 0.02) for (const xc of grietas) if (Math.abs(lx - xc) < 1e-6) { y -= 0.03 + 0.012 * h1; z += (h2 - 0.5) * 0.05; cr = 1; }
    return [x, y, z, cr];
  };
  const cara = (listaU, listaV, f) => { // f(u, v) → [lx, ly, lz]; los ejes u×v dan la normal de afuera
    const base = b.n, i0 = b.idx.length, nu = listaU.length, nv = listaV.length;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const [lx0, ly0, lz0] = f(listaU[i], listaV[j]), [lx, ly, lz, cr] = desplazar(lx0, ly0, lz0), P = mundo(lx, ly, lz);
      const k = fbm(P[0] * 6 + semilla, P[2] * 6), cc = mez(mez(c1, c2, k), [0.22, 0.2, 0.17], mancha * lim((0.35 - (ly + H / 2) / H) * 1.2, 0, 1) * 0.6 + cr * 0.35);
      const ao = (0.4 + 0.6 * suave(ly, -H / 2, H / 2 * 0.9)) * (cr ? 0.55 : 1) * (0.88 + 0.12 * suave(Math.min(L / 2 - Math.abs(lx), 0.2), 0, 0.2));
      b.v(P[0], P[1], P[2], 0, 1, 0, cc, mat, ao * (p.ao ?? 1));
    }
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = base + j * nu + i; b.q(a, a + 1, a + nu + 1, a + nu); }
    return { base, i0 };
  };
  const v0 = b.n, i0 = b.idx.length;
  cara(xs, zs, (u, v) => [u, H / 2, W / 2 - (v + W / 2)]);                                       // arriba: u = x, v = −z
  cara(xs, ys, (u, v) => [u, v, W / 2]);                                                         // +z
  cara(ys, xs, (u, v) => [v, u, -W / 2]);                                                        // −z
  cara(ys, zs, (u, v) => [L / 2, u, v]);                                                         // +x
  cara(zs, ys, (u, v) => [-L / 2, v, u]);                                                        // −x
  b.suavizar(v0, i0);
}

// ------------------------------------------------------------------------------------- tarjetas (follaje y pasto)
/** Una tarjeta rectangular: base en `c` (o centrada con `ancla` 0.5), vectores R (ancho) y U (alto). uv 0..1; (0,0) abajo a la izquierda. */
export function tarjeta(b, o) {
  const { c, R, U, w, h, ancla = 0, nor, col, col2 = col, mat = MAT.HOJA, ao0 = 1, ao1 = 1 } = o;
  const o0 = mul(U, -ancla * h), P0 = sum(c, sum(o0, mul(R, -w / 2))), P1 = sum(c, sum(o0, mul(R, w / 2)));
  const P2 = sum(P1, mul(U, h)), P3 = sum(P0, mul(U, h));
  const n = nor || norm(cruz(R, U));
  b.conUv = true;
  const a = b.v(P0[0], P0[1], P0[2], n[0], n[1], n[2], col, mat, ao0, 0, 0), bb = b.v(P1[0], P1[1], P1[2], n[0], n[1], n[2], col, mat, ao0, 1, 0);
  const cc = b.v(P2[0], P2[1], P2[2], n[0], n[1], n[2], col2, mat, ao1, 1, 1), d = b.v(P3[0], P3[1], P3[2], n[0], n[1], n[2], col2, mat, ao1, 0, 1);
  b.q(a, bb, cc, d);
}

const VERDES = ['#5e6b32', '#6f7c3c', '#7d8a46', '#4e5f2c', '#8a8f4c', '#667a3c'];
const SECOS = ['#a89a52', '#9c8a4a', '#8a7a42', '#b2a45c'];
export const PALETAS = Object.freeze({ verdes: VERDES, secos: SECOS, pasto: ['#a6935b', '#c2b078', '#8e7d48', '#b4a068'], pastoBase: '#6a5e38' });

/** Base ortonormal (R, U) de una tarjeta cuya cara mira hacia `n`, con un giro `roll` alrededor de ella. */
function baseTarjeta(n, roll) {
  const ref = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0];
  const R0 = norm(cruz(ref, n)), U0 = cruz(n, R0), c = Math.cos(roll), s = Math.sin(roll);
  return { R: sum(mul(R0, c), mul(U0, s)), U: sum(mul(U0, c), mul(R0, -s)) };
}

/**
 * Follaje: `n` tarjetas de hojas repartidas en un elipsoide (más hacia la cáscara). Las normales apuntan hacia afuera (luz suave de copa) y
 * el interior queda más oscuro. o: { c, rx, ry, rz, n, tam: [min, max], rnd, paleta, aoMin, sesgo }
 */
export function copa(b, o) {
  const { c, rx, ry = rx, rz = rx, n, tam = [0.5, 0.9], rnd, paleta = VERDES, aoMin = 0.42, mat = MAT.HOJA } = o;
  for (let i = 0; i < n; i++) {
    let d = norm([rnd() * 2 - 1, (rnd() * 2 - 1) * 0.85, rnd() * 2 - 1]);
    const r = Math.pow(rnd(), 0.4);
    const p = [c[0] + d[0] * rx * r, c[1] + d[1] * ry * r, c[2] + d[2] * rz * r];
    const normal = norm([d[0] + (rnd() - 0.5) * 0.9, d[1] * 0.6 + 0.45 + (rnd() - 0.5) * 0.7, d[2] + (rnd() - 0.5) * 0.9]);
    const { R, U } = baseTarjeta(norm([normal[0] + (rnd() - 0.5), normal[1] * 0.5 + (rnd() - 0.5), normal[2] + (rnd() - 0.5)]), rnd() * TAU);
    const sz = tam[0] + (tam[1] - tam[0]) * rnd(), dentro = lim(r, 0, 1);
    const cc = mez(paleta[Math.floor(rnd() * paleta.length)], paleta[Math.floor(rnd() * paleta.length)], rnd());
    const sombra = 0.8 + 0.2 * dentro, ao = aoMin + (1 - aoMin) * Math.pow(dentro, 1.2) * (0.75 + 0.25 * lim(d[1] * 0.5 + 0.5, 0, 1));
    tarjeta(b, { c: p, R, U, w: sz, h: sz, ancla: 0.5, nor: normal, col: mez(cc, [0, 0, 0], 1 - sombra), mat, ao0: ao, ao1: ao });
  }
}

/** Matorral denso: cúpula baja de tarjetas de hojas y un par de ramitas secas. o: { x, y, z, r, rnd, n, paleta } */
export function matorral(b, o) {
  const { x, y, z, r, rnd, n = 12, paleta = VERDES } = o;
  copa(b, { c: [x, y + r * 0.42, z], rx: r, ry: r * 0.55, rz: r * (0.8 + rnd() * 0.4), n, tam: [r * 0.55, r * 0.95], rnd, paleta, aoMin: 0.35 });
}

/**
 * Macolla de pasto: `n` tarjetas cruzadas de briznas, con la base más oscura (y con menos luz) y la punta clara. o: { x, y, z, alto, ancho, n, rnd,
 * cols: [colores de la punta], base }
 */
export function macolla(b, o) {
  const { x, y, z, alto, ancho, n = 3, rnd, cols = PALETAS.pasto, base = PALETAS.pastoBase, mat = MAT.PASTO } = o;
  const a0 = rnd() * Math.PI;
  const punta = mez(cols[Math.floor(rnd() * cols.length)], cols[Math.floor(rnd() * cols.length)], rnd()), pie = mez(base, punta, 0.2 + 0.2 * rnd());
  for (let i = 0; i < n; i++) {
    const a = a0 + (i * Math.PI) / n, R = [Math.cos(a), 0, Math.sin(a)], inc = (rnd() - 0.5) * 0.35, lado = a + Math.PI / 2;
    const U = norm([Math.cos(lado) * inc, 1, Math.sin(lado) * inc]);
    tarjeta(b, { c: [x, y - 0.03, z], R, U, w: ancho, h: alto * (0.8 + rnd() * 0.4), nor: [0, 1, 0], col: pie, col2: punta, mat, ao0: 0.5, ao1: 1 });
  }
}

// ------------------------------------------------------------------------------------- árboles de selva baja
/**
 * Árbol de selva baja caducifolia: tronco y ramas retorcidas (tubos ramificados) y copas de tarjetas de hojas. Troncos y ramas van al
 * constructor `bT` y las hojas a `bH` (otra pieza: se dibujan recortadas y por las dos caras). `seco` los deja sin hojas.
 * o: { x, y, z, alto, semilla, seco, paleta, lados, detalle (0 lejos, 1, 2 cerca), ancho }
 */
export function arbol(bT, bH, o) {
  const { x, y, z, alto = 6, semilla = 1, seco = false, detalle = 1, ancho = 1 } = o;
  const rnd = azar(semilla), paleta = o.paleta || VERDES;
  const cortezaA = seco ? ['#7a7064', '#8a8072'] : ['#5e4a38', '#6f5a45'];
  const lados = o.lados || (detalle >= 2 ? 6 : detalle === 1 ? 4 : 3), nivelMax = detalle >= 2 ? 2 : 1;
  const puntas = [], pTronco = [];
  const rama = (p, dir, largo, r0, nivel) => {
    const segs = nivel === 0 ? (detalle === 0 ? 3 : 5) : (detalle === 0 ? 2 : 3 + (nivel === 1 ? 1 : 0));
    const pts = [p], rad = [r0];
    let d = norm(dir), q = p;
    const giro = (rnd() - 0.5) * 1.2;
    for (let i = 1; i <= segs; i++) {
      const tw = giro * 0.35 + (rnd() - 0.5) * (nivel === 0 ? 0.55 : 0.8), cs = Math.cos(tw), sn = Math.sin(tw);
      d = norm([d[0] * cs - d[2] * sn + (rnd() - 0.5) * 0.35, d[1] + (nivel === 0 ? 0.1 : -0.05) + (rnd() - 0.5) * 0.25, d[0] * sn + d[2] * cs + (rnd() - 0.5) * 0.35]);
      q = sum(q, mul(d, largo / segs));
      pts.push(q); rad.push(r0 * (1 - 0.82 * (i / segs)) + 0.012);
    }
    const ca = mez(cortezaA[0], cortezaA[1], rnd());
    tubo(bT, pts, rad, lados, { col: (t) => mez(ca, '#3a2e24', (1 - t) * 0.25 * (nivel === 0 ? 1 : 0.4)), mat: MAT.CORTEZA, ao: (t) => (nivel === 0 ? 0.55 + 0.45 * suave(t, 0, 0.5) : 0.7 + 0.3 * t) });
    if (nivel === 0) for (const pt of pts) pTronco.push(pt);
    if (nivel < nivelMax) {
      const k = nivel === 0 ? (detalle === 0 ? 2 : 3 + Math.floor(rnd() * 2)) : 2;
      for (let m = 0; m < k; m++) {
        const i = nivel === 0 ? 2 + Math.floor(rnd() * (segs - 1)) : 1 + Math.floor(rnd() * Math.max(1, segs - 1)), base = pts[Math.min(i, segs)];
        const ang = rnd() * TAU, ab = nivel === 0 ? 0.9 + rnd() * 0.7 : 0.7 + rnd() * 0.6;
        rama(base, [Math.cos(ang) * ab, 0.55 + rnd() * 0.5 - nivel * 0.2, Math.sin(ang) * ab], largo * (0.5 + rnd() * 0.3), rad[Math.min(i, segs)] * 0.7, nivel + 1);
      }
    }
    if (nivel === nivelMax || segs <= 2) puntas.push(q);
    else if (rnd() < 0.55) puntas.push(q);
  };
  const r0 = (0.1 + alto * 0.022) * ancho;
  rama([x, y - 0.12, z], [(rnd() - 0.5) * 0.5, 1, (rnd() - 0.5) * 0.5], alto * 0.62, r0, 0);
  if (seco) return;
  // copas: en las puntas de las ramas (y una a media altura del tronco), con menos hojas lejos
  const tam = alto * 0.18, porCopa = detalle >= 2 ? 11 : detalle === 1 ? 8 : 5;
  const centros = puntas.slice(0, 9);
  if (pTronco.length) centros.push(pTronco[pTronco.length - 1]);
  for (const c of centros) copa(bH, { c: [c[0], c[1] + tam * 0.25, c[2]], rx: tam * 1.5, ry: tam * 0.95, rz: tam * 1.5, n: porCopa, tam: [tam * 0.85, tam * 1.3], rnd, paleta, aoMin: 0.4 });
}
