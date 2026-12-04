// Mallas 3D propias del camino: primitivas, extrusión de los estados del mapa y utilidades para armar los dioramas.
// Código propio, sin librerías ni modelos de nadie (SPEC §2 y §4.3). Estilo «diorama de juguete»: formas simples con
// sombreado plano.
//
// FORMATO DE MALLA (el que usan todos los módulos):
//   { pos: Float32Array(3n), nor: Float32Array(3n), col: Float32Array(3n) /* rgb 0..1 por vértice */, idx: Uint16Array | Uint32Array }
//   idx es Uint16Array si la malla tiene ≤ 65 535 vértices y Uint32Array si tiene más. Los triángulos son de cara
//   anti-horaria vista desde afuera: la normal geométrica es cruz(p1−p0, p2−p0). Una malla vacía (0 vértices) es válida.
//
// CONVENCIONES
//   - Mundo: +y arriba, norte = −z, este = +x. Las primitivas tienen el origen en la BASE (y = 0) y están centradas en x y z,
//     salvo `esfera` (centro en el origen). `toro` yace plano (eje y) con su punto más bajo en y = 0.
//   - `c` es [r,g,b] (0..1) o '#rrggbb'. Si no sirve se usa un gris.
//   - `opc.suave = true` comparte vértices y promedia normales (redondo); por defecto es PLANO (cada cara con su normal).
//   - Entradas raras (NaN, negativos, cantidades de lados absurdas) se acotan: nunca salen NaN ni índices fuera de rango.
//   - Nada se guarda entre llamadas: cada función solo reserva su resultado, así que sirve para armar cintas cortas
//     una y otra vez (la de «navegar» se reemplaza cada vez que cambia el destino).
import { areaConSigno, triangular } from './triangular.js';

const TAU = Math.PI * 2;
const MIN_CRUZ = 1e-12; // caras con área menor se descartan (degeneradas)
const GRIS = [0.7, 0.7, 0.7];

// ---------------------------------------------------------------- entradas
const dim = (x, d) => (Number.isFinite(x) ? Math.abs(x) : d);
const ent = (x, min, max, d) => (Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : d);
const lim01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);

// ---------------------------------------------------------------- color
function leerHex(h) {
  if (typeof h !== 'string') return null;
  let s = h.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, (ch) => ch + ch);
  if (!/^[0-9a-f]{6}$/i.test(s)) return null;
  return [parseInt(s.slice(0, 2), 16) / 255, parseInt(s.slice(2, 4), 16) / 255, parseInt(s.slice(4, 6), 16) / 255];
}

/** Acepta '#rrggbb' (o '#rgb') o [r,g,b]; devuelve [r,g,b] nuevo, acotado a 0..1. Si no sirve, `defecto`. */
function aRGB(c, defecto = GRIS) {
  const h = leerHex(c);
  if (h) return h;
  if (c && typeof c !== 'string' && c.length >= 3 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Number.isFinite(c[2])) {
    return [lim01(c[0]), lim01(c[1]), lim01(c[2])];
  }
  return defecto.slice();
}

export const color = {
  /** '#rrggbb' → [r,g,b] de 0 a 1 (también '#rgb'). Un valor que no es un color da gris. */
  hex: (h) => leerHex(h) || GRIS.slice(),
  /** Mezcla a→b: t = 0 es a, t = 1 es b. Acepta hex o [r,g,b]. */
  mezclar(a, b, t) {
    const A = aRGB(a), B = aRGB(b), k = lim01(Number.isFinite(t) ? t : 0);
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k];
  },
  /** Acerca el color al negro: k = 0 no cambia, k = 1 es negro. */
  oscurecer: (c, k) => color.mezclar(c, [0, 0, 0], k),
  /** Acerca el color al blanco: k = 0 no cambia, k = 1 es blanco. */
  aclarar: (c, k) => color.mezclar(c, [1, 1, 1], k),
};

// ---------------------------------------------------------------- armado de mallas
/** Acumula vértices e índices en arreglos normales y al final los pasa a arreglos tipados del tamaño justo. */
class Acum {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  v(x, y, z, nx, ny, nz, c) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c[0], c[1], c[2]);
    return this.n++;
  }
  t(a, b, c) { this.idx.push(a, b, c); }
  malla() {
    return {
      pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col),
      idx: this.n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx),
    };
  }
}

const vacia = () => new Acum().malla();

/**
 * Convierte vértices «lógicos» y caras en una malla.
 *  L: [x,y,z,…] vértices lógicos. F: [a,b,c,…] triángulos (cualquier giro). R: [rx,ry,rz,…] hacia dónde mira cada cara
 *  (aproximado, hacia afuera); según eso se corrige el giro de cada triángulo. c: color. suave: compartir y promediar.
 *  normalDe(x,y,z): normal exacta de un vértice en modo suave (opcional; si no, promedio de las caras).
 * Plano: cada cara usa su normal; los vértices de caras con la misma normal (los dos triángulos de un lado de una caja) se sueldan.
 */
function armar(L, F, R, c, suave, normalDe) {
  const nl = L.length / 3, nf = F.length / 3;
  const G = new Float64Array(nf * 3), bueno = new Uint8Array(nf);
  for (let f = 0; f < nf; f++) {
    const a = F[3 * f] * 3, b = F[3 * f + 1] * 3, d = F[3 * f + 2] * 3;
    const e1x = L[b] - L[a], e1y = L[b + 1] - L[a + 1], e1z = L[b + 2] - L[a + 2];
    const e2x = L[d] - L[a], e2y = L[d + 1] - L[a + 1], e2z = L[d + 2] - L[a + 2];
    let gx = e1y * e2z - e1z * e2y, gy = e1z * e2x - e1x * e2z, gz = e1x * e2y - e1y * e2x;
    if (!(Math.hypot(gx, gy, gz) > MIN_CRUZ)) continue; // cara sin área (o con NaN)
    if (gx * R[3 * f] + gy * R[3 * f + 1] + gz * R[3 * f + 2] < 0) { // mira hacia adentro: se invierte el giro
      const t = F[3 * f + 1]; F[3 * f + 1] = F[3 * f + 2]; F[3 * f + 2] = t;
      gx = -gx; gy = -gy; gz = -gz;
    }
    G[3 * f] = gx; G[3 * f + 1] = gy; G[3 * f + 2] = gz; bueno[f] = 1;
  }

  const A = new Acum();
  if (!suave) {
    const cab = new Int32Array(nl).fill(-1), enlace = []; // por vértice lógico: cadena de vértices de salida con distinta normal
    for (let f = 0; f < nf; f++) {
      if (!bueno[f]) continue;
      const l = Math.hypot(G[3 * f], G[3 * f + 1], G[3 * f + 2]);
      const nx = G[3 * f] / l, ny = G[3 * f + 1] / l, nz = G[3 * f + 2] / l;
      for (let k = 0; k < 3; k++) {
        const lg = F[3 * f + k];
        let o = cab[lg];
        while (o >= 0) {
          const ex = A.nor[3 * o] - nx, ey = A.nor[3 * o + 1] - ny, ez = A.nor[3 * o + 2] - nz;
          if (ex * ex + ey * ey + ez * ez < 1e-10) break;
          o = enlace[o];
        }
        if (o < 0) { o = A.v(L[3 * lg], L[3 * lg + 1], L[3 * lg + 2], nx, ny, nz, c); enlace[o] = cab[lg]; cab[lg] = o; }
        A.idx.push(o);
      }
    }
    return A.malla();
  }

  // Normal de cada vértice = suma de las normales de sus caras ponderadas por el ÁNGULO que la cara forma ahí. Así el
  // resultado no depende de cómo se partió un cuadrilátero en dos triángulos (en una caja da la diagonal exacta de la esquina).
  const acc = new Float64Array(nl * 3), usado = new Uint8Array(nl);
  for (let f = 0; f < nf; f++) {
    if (!bueno[f]) continue;
    const l = Math.hypot(G[3 * f], G[3 * f + 1], G[3 * f + 2]);
    for (let k = 0; k < 3; k++) {
      const lg = F[3 * f + k], o1 = F[3 * f + ((k + 1) % 3)] * 3, o2 = F[3 * f + ((k + 2) % 3)] * 3, p = lg * 3;
      const ux = L[o1] - L[p], uy = L[o1 + 1] - L[p + 1], uz = L[o1 + 2] - L[p + 2];
      const vx = L[o2] - L[p], vy = L[o2 + 1] - L[p + 1], vz = L[o2 + 2] - L[p + 2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      const ang = Math.atan2(Math.hypot(cx, cy, cz), ux * vx + uy * vy + uz * vz);
      acc[p] += (G[3 * f] / l) * ang; acc[p + 1] += (G[3 * f + 1] / l) * ang; acc[p + 2] += (G[3 * f + 2] / l) * ang; usado[lg] = 1;
    }
  }
  const mapa = new Int32Array(nl).fill(-1);
  for (let lg = 0; lg < nl; lg++) {
    if (!usado[lg]) continue;
    let nx = acc[3 * lg], ny = acc[3 * lg + 1], nz = acc[3 * lg + 2];
    if (normalDe) {
      const e = normalDe(L[3 * lg], L[3 * lg + 1], L[3 * lg + 2]);
      if (e && Math.hypot(e[0], e[1], e[2]) > 1e-9) { nx = e[0]; ny = e[1]; nz = e[2]; }
    }
    const l = Math.hypot(nx, ny, nz);
    if (l > 1e-9) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 1; nz = 0; } // caras que se anulan entre sí: hacia arriba
    mapa[lg] = A.v(L[3 * lg], L[3 * lg + 1], L[3 * lg + 2], nx, ny, nz, c);
  }
  for (let f = 0; f < nf; f++) if (bueno[f]) A.t(mapa[F[3 * f]], mapa[F[3 * f + 1]], mapa[F[3 * f + 2]]);
  return A.malla();
}

/** Agrega un triángulo con su dirección «hacia afuera». */
const tri = (F, R, a, b, c, rx, ry, rz) => { F.push(a, b, c); R.push(rx, ry, rz); };
/** Agrega un cuadrilátero (a,b,c,d en orden alrededor) como dos triángulos con la misma dirección «hacia afuera». */
const cuad = (F, R, a, b, c, d, rx, ry, rz) => { tri(F, R, a, b, c, rx, ry, rz); tri(F, R, a, c, d, rx, ry, rz); };

// ---------------------------------------------------------------- primitivas
/** Caja de ancho (x) × alto (y) × fondo (z), centrada en x y z, con la base en y = 0. */
export function caja(ancho, alto, fondo, c, opc = {}) {
  const w = dim(ancho, 1) / 2, h = dim(alto, 1), d = dim(fondo, 1) / 2, col = aRGB(c);
  const L = [], F = [], R = [];
  for (let ix = 0; ix < 2; ix++) for (let iy = 0; iy < 2; iy++) for (let iz = 0; iz < 2; iz++) L.push(ix ? w : -w, iy ? h : 0, iz ? d : -d);
  const k = (ix, iy, iz) => ix * 4 + iy * 2 + iz;
  for (let s = 0; s < 2; s++) {
    const g = s ? 1 : -1;
    cuad(F, R, k(s, 0, 0), k(s, 0, 1), k(s, 1, 1), k(s, 1, 0), g, 0, 0); // ±x
    cuad(F, R, k(0, s, 0), k(0, s, 1), k(1, s, 1), k(1, s, 0), 0, g, 0); // ±y
    cuad(F, R, k(0, 0, s), k(0, 1, s), k(1, 1, s), k(1, 0, s), 0, 0, g); // ±z
  }
  return armar(L, F, R, col, !!(opc && opc.suave));
}

/**
 * Montaña de verdad (no pirámide): laderas cóncavas que suben a una cumbre, contorno irregular con lomos y barrancas, cumbre un poco
 * descentrada y color que aclara con la altura (opc.nieve = fracción de altura desde donde hay nieve). Determinista (opc.semilla).
 * Base en y = 0, radio `radio` (medio), cumbre en `alto`. Pocas caras: opc.lados (12) × opc.anillos (4).
 */
export function montana(radio, alto, c, opc = {}) {
  const r0 = dim(radio, 0.5), h = dim(alto, 1), col = aRGB(c);
  const n = ent(opc.lados, 5, 64, 12), R = ent(opc.anillos, 2, 12, 4);
  if (r0 === 0 || h === 0) return vacia();
  let z = (Number.isFinite(opc.semilla) ? Math.floor(opc.semilla) : 1) >>> 0 || 1;
  const rnd = () => { z = (z + 0x6D2B79F5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f1 = rnd() * TAU, f2 = rnd() * TAU, f3 = rnd() * TAU;
  const nieve = Number.isFinite(opc.nieve) ? lim01(opc.nieve) : 2;           // 2 = sin nieve
  const blanco = [0.95, 0.96, 0.98], base = col, alta = color.aclarar(col, 0.16), baja = color.oscurecer(col, 0.12);
  const pos = [], idx = [], cols = [];
  const cx = (rnd() - 0.5) * r0 * 0.22, cz = (rnd() - 0.5) * r0 * 0.22;       // la cumbre no queda justo al centro
  const lomo = (a) => 1 + 0.2 * Math.sin(2 * a + f1) + 0.14 * Math.sin(3 * a + f2) + 0.08 * Math.sin(5 * a + f3);
  for (let j = 0; j < R; j++) {
    const t = j / R, s = 1 - t;
    const y0 = h * (1 - Math.pow(s, 0.78));                                    // cóncava: empinada arriba, suave abajo
    for (let k = 0; k < n; k++) {
      const a = (TAU * k) / n, jit = 1 + (rnd() - 0.5) * 0.16 * (j ? 1 : 0.5);
      const rr = r0 * s * lomo(a) * jit;
      const y = y0 * (1 + (rnd() - 0.5) * 0.1 * (j ? 1 : 0)) * (j ? 1 : 0);
      pos.push(cx * t + rr * Math.cos(a), y, cz * t + rr * Math.sin(a));
      const f = y0 / h;
      let q = f < 0.45 ? color.mezclar(baja, base, f / 0.45) : color.mezclar(base, alta, (f - 0.45) / 0.55);
      if (f >= nieve) q = color.mezclar(q, blanco, lim01((f - nieve) / 0.1 + 0.55));
      cols.push(q[0], q[1], q[2]);
    }
  }
  const cima = pos.length / 3; pos.push(cx, h, cz);
  { const q = nieve < 1.5 ? blanco : alta; cols.push(q[0], q[1], q[2]); }
  const v = (j, k) => j * n + (k % n);
  for (let j = 0; j < R - 1; j++) for (let k = 0; k < n; k++) {
    const a = v(j, k), b = v(j, k + 1), d = v(j + 1, k + 1), e = v(j + 1, k);
    idx.push(a, d, b, a, e, d);                                                // hacia afuera (antihorario visto desde afuera)
  }
  for (let k = 0; k < n; k++) idx.push(v(R - 1, k), cima, v(R - 1, k + 1));
  const N = pos.length / 3, nor = new Float32Array(N * 3);
  for (let i = 0; i < idx.length; i += 3) {
    const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
    const wx = pos[C] - pos[A], wy = pos[C + 1] - pos[A + 1], wz = pos[C + 2] - pos[A + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const q of [A, B, C]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; }
  }
  for (let i = 0; i < N; i++) {
    const l = Math.hypot(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]);
    if (l > 1e-9) { nor[3 * i] /= l; nor[3 * i + 1] /= l; nor[3 * i + 2] /= l; } else { nor[3 * i] = 0; nor[3 * i + 1] = 1; nor[3 * i + 2] = 0; }
  }
  return { pos: new Float32Array(pos), nor, col: new Float32Array(cols), idx: N <= 65535 ? new Uint16Array(idx) : new Uint32Array(idx) };
}

/** Cilindro de radioAbajo (en y = 0) a radioArriba (en y = alto); con radioArriba = 0 es un cono. Tapas planas. */
export function cilindro(radioArriba, radioAbajo, alto, lados, c, opc = {}) {
  const ra = dim(radioArriba, 0.5), rb = dim(radioAbajo, 0.5), h = dim(alto, 1), n = ent(lados, 3, 256, 8), col = aRGB(c);
  if (ra === 0 && rb === 0) return vacia();
  const L = [], F = [], R = [];
  const anillo = (r, y) => { const i0 = L.length / 3; for (let k = 0; k < n; k++) L.push(r * Math.cos((TAU * k) / n), y, r * Math.sin((TAU * k) / n)); return i0; };
  const pico = (y) => { L.push(0, y, 0); return L.length / 3 - 1; }; // radio 0: un solo vértice en lugar de un anillo
  const abajo = rb > 0 ? anillo(rb, 0) : pico(0), arriba = ra > 0 ? anillo(ra, h) : pico(h);
  const ia = (k) => (rb > 0 ? abajo + (k % n) : abajo), it = (k) => (ra > 0 ? arriba + (k % n) : arriba);
  for (let k = 0; k < n; k++) {
    const m = (TAU * (k + 0.5)) / n;
    cuad(F, R, ia(k), ia(k + 1), it(k + 1), it(k), Math.cos(m), 0, Math.sin(m)); // el lado (un lado con radio 0 se vuelve triángulo)
  }
  const tapa = (r, y, sentido) => {
    const centro = L.length / 3; L.push(0, y, 0);
    const i0 = anillo(r, y);
    for (let k = 0; k < n; k++) tri(F, R, centro, i0 + k, i0 + ((k + 1) % n), 0, sentido, 0);
  };
  if (ra > 0) tapa(ra, h, 1);
  if (rb > 0) tapa(rb, 0, -1);
  return armar(L, F, R, col, !!(opc && opc.suave));
}

/** Esfera con el centro en el origen: `anillos` bandas de latitud y `segmentos` de longitud. */
export function esfera(radio, anillos, segmentos, c, opc = {}) {
  const r = dim(radio, 0.5), na = ent(anillos, 2, 128, 6), ns = ent(segmentos, 3, 256, 10), col = aRGB(c);
  if (r === 0) return vacia();
  const L = [0, r, 0], F = [], R = [];
  for (let i = 1; i < na; i++) {
    const fi = (Math.PI * i) / na, y = r * Math.cos(fi), rr = r * Math.sin(fi);
    for (let s = 0; s < ns; s++) L.push(rr * Math.cos((TAU * s) / ns), y, rr * Math.sin((TAU * s) / ns));
  }
  L.push(0, -r, 0);
  const sur = L.length / 3 - 1, anillo = (i, s) => 1 + (i - 1) * ns + (((s % ns) + ns) % ns);
  const centro = (...v) => { // hacia afuera = del origen al centro de la cara
    let x = 0, y = 0, z = 0; for (const i of v) { x += L[3 * i]; y += L[3 * i + 1]; z += L[3 * i + 2]; }
    return [x, y, z];
  };
  for (let s = 0; s < ns; s++) {
    tri(F, R, 0, anillo(1, s + 1), anillo(1, s), ...centro(0, anillo(1, s + 1), anillo(1, s)));
    tri(F, R, sur, anillo(na - 1, s), anillo(na - 1, s + 1), ...centro(sur, anillo(na - 1, s), anillo(na - 1, s + 1)));
  }
  for (let i = 1; i < na - 1; i++) for (let s = 0; s < ns; s++) {
    const a = anillo(i, s), b = anillo(i, s + 1), d = anillo(i + 1, s + 1), e = anillo(i + 1, s);
    cuad(F, R, a, b, d, e, ...centro(a, b, d, e));
  }
  return armar(L, F, R, col, !!(opc && opc.suave), (x, y, z) => [x, y, z]);
}

/** Polígono del suelo [[x,z],…] limpio: números finitos, sin repetidos seguidos y sin el punto de cierre. */
function puntosXZ(p) {
  const out = [];
  for (const q of Array.isArray(p) ? p : []) {
    if (!q || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
    const u = out[out.length - 1];
    if (!u || u[0] !== q[0] || u[1] !== q[1]) out.push([q[0], q[1]]);
  }
  if (out.length > 1 && out[0][0] === out[out.length - 1][0] && out[0][1] === out[out.length - 1][1]) out.pop();
  return out;
}

/** Prisma: el polígono [[x,z],…] (cualquier giro, puede ser cóncavo) levantado de y = 0 a y = alto, con tapas y paredes. */
export function prisma(poligonoXZ, alto, c, opc = {}) {
  const p = puntosXZ(poligonoXZ), n = p.length, h = dim(alto, 1), col = aRGB(c);
  if (n < 3) return vacia();
  const plano = new Float64Array(2 * n);
  p.forEach((q, i) => { plano[2 * i] = q[0]; plano[2 * i + 1] = q[1]; });
  const area = areaConSigno(plano);
  if (!(Math.abs(area) > 0)) return vacia();
  // Cuatro anillos de vértices lógicos: pared de abajo, pared de arriba, tapa de abajo y tapa de arriba.
  const L = [], F = [], R = [];
  for (const y of [0, h, 0, h]) for (const q of p) L.push(q[0], y, q[1]);
  const pb = (i) => i % n, pt = (i) => n + (i % n);
  const sg = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ex = p[j][0] - p[i][0], ez = p[j][1] - p[i][1];
    cuad(F, R, pb(i), pb(j), pt(j), pt(i), sg * ez, 0, -sg * ex); // hacia afuera del polígono
  }
  const t = triangular(plano);
  for (let k = 0; k < t.length; k += 3) {
    tri(F, R, 3 * n + t[k], 3 * n + t[k + 1], 3 * n + t[k + 2], 0, 1, 0);       // tapa de arriba (anillo 4)
    tri(F, R, 2 * n + t[k], 2 * n + t[k + 1], 2 * n + t[k + 2], 0, -1, 0);      // tapa de abajo (anillo 3)
  }
  return armar(L, F, R, col, !!(opc && opc.suave));
}

/** Rectángulo plano de ancho (x) × fondo (z) en y = 0, centrado, que mira hacia +y. */
export function plano(ancho, fondo, c, opc = {}) {
  const w = dim(ancho, 1) / 2, d = dim(fondo, 1) / 2, col = aRGB(c);
  const L = [-w, 0, -d, w, 0, -d, w, 0, d, -w, 0, d], F = [], R = [];
  cuad(F, R, 0, 1, 2, 3, 0, 1, 0);
  return armar(L, F, R, col, !!(opc && opc.suave));
}

/** Toro (dona) tendido: `radioMayor` del centro al centro del tubo, `radioMenor` del tubo; lados = vueltas del tubo, segmentos = vueltas del aro. Su parte baja toca y = 0. */
export function toro(radioMayor, radioMenor, lados, segmentos, c, opc = {}) {
  const R0 = dim(radioMayor, 0.5), r = dim(radioMenor, 0.15), nl = ent(lados, 3, 128, 8), ns = ent(segmentos, 3, 256, 16), col = aRGB(c);
  if (r === 0) return vacia();
  const L = [], F = [], R = [];
  for (let j = 0; j < ns; j++) for (let i = 0; i < nl; i++) {
    const ph = (TAU * j) / ns, th = (TAU * i) / nl;
    L.push((R0 + r * Math.cos(th)) * Math.cos(ph), r + r * Math.sin(th), (R0 + r * Math.cos(th)) * Math.sin(ph));
  }
  const vi = (j, i) => (j % ns) * nl + (i % nl);
  for (let j = 0; j < ns; j++) for (let i = 0; i < nl; i++) {
    const a = vi(j, i), b = vi(j + 1, i), d = vi(j + 1, i + 1), e = vi(j, i + 1);
    const ph = (TAU * (j + 0.5)) / ns; // del centro del tubo al centro de la cara = hacia afuera
    const cx = (L[3 * a] + L[3 * b] + L[3 * d] + L[3 * e]) / 4 - R0 * Math.cos(ph), cy = (L[3 * a + 1] + L[3 * b + 1] + L[3 * d + 1] + L[3 * e + 1]) / 4 - r, cz = (L[3 * a + 2] + L[3 * b + 2] + L[3 * d + 2] + L[3 * e + 2]) / 4 - R0 * Math.sin(ph);
    cuad(F, R, a, b, d, e, cx, cy, cz);
  }
  const normalDe = (x, y, z) => { // normal exacta: del centro del tubo al punto
    const h = Math.hypot(x, z);
    return h > 1e-9 ? [x - (R0 * x) / h, y - r, z - (R0 * z) / h] : [0, 1, 0];
  };
  return armar(L, F, R, col, !!(opc && opc.suave), normalDe);
}

/**
 * Listón elevado que sigue una polilínea del suelo [[x,z],…] (o [[x,z,y],…] para que siga el relieve).
 * `ancho` es el ancho total y `alto` lo que sube sobre su base. Las esquinas se unen en inglete (el borde del listón
 * sigue sin romperse; en vueltas muy cerradas el inglete se acota para que no salgan picos). Lleva tapa de arriba,
 * dos costados y las dos puntas; el fondo no se dibuja (queda pegado al piso). Con `opc.y0` se sube toda la cinta.
 * Menos de 2 puntos distintos: malla vacía.
 */
export function cinta(polilineaXZ, ancho, alto, c, opc = {}) {
  const semi = dim(ancho, 0.3) / 2, h = dim(alto, 0.05), col = aRGB(c), y0 = Number.isFinite(opc && opc.y0) ? opc.y0 : 0;
  if (!(semi > 0)) return vacia(); // sin ancho no hay listón (los dos costados quedarían encimados)
  const px = [], pz = [], py = [];
  for (const q of Array.isArray(polilineaXZ) ? polilineaXZ : []) {
    if (!q || !Number.isFinite(q[0]) || !Number.isFinite(q[1])) continue;
    const k = px.length;
    if (k && Math.hypot(q[0] - px[k - 1], q[1] - pz[k - 1]) < 1e-9) continue; // puntos repetidos: no aportan
    px.push(q[0]); pz.push(q[1]); py.push(y0 + (Number.isFinite(q[2]) ? q[2] : 0));
  }
  const n = px.length;
  if (n < 2) return vacia();
  // Dirección y lado «izquierdo» (perpendicular) de cada tramo.
  const dx = new Float64Array(n - 1), dz = new Float64Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    const ex = px[i + 1] - px[i], ez = pz[i + 1] - pz[i], l = Math.hypot(ex, ez);
    dx[i] = ex / l; dz[i] = ez / l;
  }
  const L = [], F = [], R = [];
  // Por punto: 4 vértices lógicos (izquierda/derecha × abajo/arriba) en este orden.
  for (let i = 0; i < n; i++) {
    let nx, nz, k = 1;
    const a = Math.min(i, n - 2), b = Math.max(i - 1, 0); // tramo siguiente (a) y previo (b); en las puntas es el mismo
    const ax = -dz[a], az = dx[a], bx = -dz[b], bz = dx[b]; // perpendiculares
    if (i === 0) { nx = ax; nz = az; } else if (i === n - 1) { nx = bx; nz = bz; } else {
      const sx = ax + bx, sz = az + bz, l = Math.hypot(sx, sz);
      if (l < 1e-9) { nx = ax; nz = az; } else { // inglete: el vector medio, alargado por 1/cos para conservar el ancho
        nx = sx / l; nz = sz / l;
        k = 1 / Math.max(nx * ax + nz * az, 0.4);
      }
    }
    const ox = nx * semi * k, oz = nz * semi * k;
    L.push(px[i] + ox, py[i], pz[i] + oz, px[i] + ox, py[i] + h, pz[i] + oz, px[i] - ox, py[i], pz[i] - oz, px[i] - ox, py[i] + h, pz[i] - oz);
  }
  const lb = (i) => 4 * i, lt = (i) => 4 * i + 1, rb = (i) => 4 * i + 2, rt = (i) => 4 * i + 3;
  for (let i = 0; i < n - 1; i++) {
    const nx = -dz[i], nz = dx[i];
    cuad(F, R, lt(i), rt(i), rt(i + 1), lt(i + 1), 0, 1, 0);          // tapa de arriba
    cuad(F, R, lb(i), lb(i + 1), lt(i + 1), lt(i), nx, 0, nz);         // costado izquierdo
    cuad(F, R, rb(i), rb(i + 1), rt(i + 1), rt(i), -nx, 0, -nz);       // costado derecho
  }
  cuad(F, R, lb(0), lt(0), rt(0), rb(0), -dx[0], 0, -dz[0]);                              // punta de salida
  cuad(F, R, lb(n - 1), lt(n - 1), rt(n - 1), rb(n - 1), dx[n - 2], 0, dz[n - 2]);        // punta de llegada
  return armar(L, F, R, col, !!(opc && opc.suave));
}

// ---------------------------------------------------------------- extrusión de los estados
/** Anillo plano limpio: arreglos Float64 de x e y (y también intercalados en `plano`), sin el punto de cierre repetido. null si no hay un anillo utilizable. */
function leerAnillo(anillo) {
  if (!anillo || typeof anillo.length !== 'number') return null;
  let n = Math.floor(anillo.length / 2);
  for (let i = 0; i < 2 * n; i++) if (!Number.isFinite(anillo[i])) return null;
  if (n > 3 && anillo[0] === anillo[2 * n - 2] && anillo[1] === anillo[2 * n - 1]) n--;
  if (n < 3) return null;
  const X = new Float64Array(n), Y = new Float64Array(n), plano = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) { X[i] = plano[2 * i] = anillo[2 * i]; Y[i] = plano[2 * i + 1] = anillo[2 * i + 1]; }
  return { X, Y, n, plano };
}

/** Mueve cada vértice `d` hacia afuera (en unidades del mapa; negativo = hacia adentro) con inglete acotado a 2·d. null si todas las aristas miden 0. */
function inflarAnillo(X, Y, n, d, area) {
  const sg = area >= 0 ? 1 : -1, ex = new Float64Array(n), ey = new Float64Array(n), ok = new Uint8Array(n);
  let alguna = false;
  for (let i = 0; i < n; i++) { // normal hacia afuera de la arista i → i+1
    const j = (i + 1) % n, tx = X[j] - X[i], ty = Y[j] - Y[i], l = Math.hypot(tx, ty);
    if (l > 1e-9) { ex[i] = (sg * ty) / l; ey[i] = (-sg * tx) / l; ok[i] = 1; alguna = true; }
  }
  if (!alguna) return null;
  const OX = new Float64Array(n), OY = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let b = (i + n - 1) % n, a = i;
    for (let g = 0; g < n && !ok[b]; g++) b = (b + n - 1) % n; // arista previa con largo
    for (let g = 0; g < n && !ok[a]; g++) a = (a + 1) % n;     // arista siguiente con largo
    let sx = ex[a] + ex[b], sy = ey[a] + ey[b];
    const l = Math.hypot(sx, sy);
    let k = 1;
    if (l < 1e-9) { sx = ex[a]; sy = ey[a]; } else {
      sx /= l; sy /= l;
      k = 1 / Math.max(sx * ex[a] + sy * ey[a], 0.5);
    }
    OX[i] = X[i] + sx * d * k; OY[i] = Y[i] + sy * d * k;
  }
  return { X: OX, Y: OY };
}

/**
 * Extruye un anillo plano del mapa (unidades del mapa, y hacia abajo) a un bloque: tapa de arriba (triangulada) + paredes.
 * Se coloca en coordenadas de MUNDO: x_mundo = x·escala + dx, z_mundo = y·escala + dz; la base queda en y0 y la tapa en y0 + alto.
 *  - La tapa mira SIEMPRE a +y, sea cual sea el sentido del anillo; las paredes miran hacia AFUERA del anillo. Sin fondo.
 *  - `inflar` está en unidades del MAPA (antes de escalar): mueve el contorno hacia afuera (negativo, hacia adentro).
 *  - Sombreado plano (un `suave` no tiene efecto aquí). Colores: cTapa y cLado (por defecto un gris, y la pared más oscura).
 * Los vértices en línea recta no entran a la tapa (siguen en las paredes, con la misma forma exacta).
 */
export function extruirAnillo(anillo, alto, opc = {}) {
  const { cTapa, cLado, dx = 0, dz = 0, y0 = 0, inflar = 0 } = opc || {};
  const escala = Number.isFinite(opc && opc.escala) && opc.escala > 0 ? opc.escala : 1;
  const a0 = leerAnillo(anillo);
  if (!a0) return vacia();
  const area = areaConSigno(a0.plano);
  if (!(Math.abs(area) > 0)) return vacia();
  let X = a0.X, Y = a0.Y;
  const n = a0.n;
  if (Number.isFinite(inflar) && inflar !== 0) {
    const f = inflarAnillo(X, Y, n, inflar, area);
    if (!f) return vacia();
    X = f.X; Y = f.Y;
  }
  const baseY = Number.isFinite(y0) ? y0 : 0, H = dim(alto, 0), arriba = baseY + H;
  const ox = Number.isFinite(dx) ? dx : 0, oz = Number.isFinite(dz) ? dz : 0;
  const wx = new Float64Array(n), wz = new Float64Array(n);
  for (let i = 0; i < n; i++) { wx[i] = X[i] * escala + ox; wz[i] = Y[i] * escala + oz; }

  const cT = aRGB(cTapa), cL = cLado === undefined || cLado === null ? color.oscurecer(cT, 0.25) : aRGB(cLado, color.oscurecer(cT, 0.25));
  const A = new Acum();

  // Tapa: un vértice por punto usado (todos con normal +y, así se comparten), triángulos con el giro que mira hacia arriba.
  const plano = new Float64Array(2 * n);
  for (let i = 0; i < n; i++) { plano[2 * i] = X[i]; plano[2 * i + 1] = Y[i]; } // ya inflado, si hubo
  const t = triangular(plano), nuevo = new Int32Array(n).fill(-1);
  for (let k = 0; k < t.length; k += 3) {
    let a = t[k], b = t[k + 1], c = t[k + 2];
    const ny = (wz[b] - wz[a]) * (wx[c] - wx[a]) - (wx[b] - wx[a]) * (wz[c] - wz[a]); // componente y de la normal con este giro
    if (!(Math.abs(ny) > 1e-18)) continue;
    if (ny < 0) { const s = b; b = c; c = s; }
    for (const v of [a, b, c]) if (nuevo[v] < 0) nuevo[v] = A.v(wx[v], arriba, wz[v], 0, 1, 0, cT);
    A.t(nuevo[a], nuevo[b], nuevo[c]);
  }

  // Paredes: cuatro vértices por arista, normal horizontal hacia afuera.
  if (H > 0) {
    const sg = area > 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, ex = wx[j] - wx[i], ez = wz[j] - wz[i], l = Math.hypot(ex, ez);
      if (!(l > 1e-12)) continue;
      const nx = (sg * ez) / l, nz = (-sg * ex) / l; // hacia afuera
      const a = A.v(wx[i], baseY, wz[i], nx, 0, nz, cL), b = A.v(wx[j], baseY, wz[j], nx, 0, nz, cL);
      const c = A.v(wx[j], arriba, wz[j], nx, 0, nz, cL), d = A.v(wx[i], arriba, wz[i], nx, 0, nz, cL);
      // El giro (a,b,c) da la normal (−ez, 0, ex); si no coincide con la de afuera, se invierte.
      if (-ez * nx + ex * nz > 0) { A.t(a, b, c); A.t(a, c, d); } else { A.t(a, c, b); A.t(a, d, c); }
    }
  }
  return A.malla();
}

// ---------------------------------------------------------------- utilidades
const esMalla = (m) => !!(m && m.pos && m.nor && m.col && m.idx && m.pos.length % 3 === 0);

/** Fusiona varias mallas en una sola (reindexa). Ignora lo que no sea una malla. Usa Uint32Array solo si pasa de 65 535 vértices. */
export function unir(mallas) {
  const ms = (Array.isArray(mallas) ? mallas : []).filter(esMalla);
  let nv = 0, ni = 0;
  for (const m of ms) { nv += m.pos.length / 3; ni += m.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const idx = nv <= 65535 ? new Uint16Array(ni) : new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const m of ms) {
    pos.set(m.pos, vo * 3); nor.set(m.nor, vo * 3); col.set(m.col, vo * 3);
    for (let i = 0; i < m.idx.length; i++) idx[io + i] = m.idx[i] + vo;
    vo += m.pos.length / 3; io += m.idx.length;
  }
  return { pos, nor, col, idx };
}

/**
 * Aplica una matriz 4×4 (column-major, de js/camino/mates.js) y devuelve una malla NUEVA. Las posiciones se transforman
 * completas y las normales con la inversa traspuesta (sirven las escalas no uniformes); si la matriz refleja (determinante
 * negativo) se invierte el giro de los triángulos para que sigan mirando hacia afuera. Una matriz inválida se toma como identidad.
 */
export function transformar(m, mat4) {
  if (!esMalla(m)) return vacia();
  const k = mat4 && mat4.length === 16 && Array.prototype.every.call(mat4, Number.isFinite) ? mat4 : null;
  const n = m.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  const col = Float32Array.from(m.col), idx = m.idx.slice();
  if (!k) { pos.set(m.pos); nor.set(m.nor); return { pos, nor, col, idx }; }
  // Parte lineal 3×3 (column-major: k[0..2] primera columna, k[4..6] segunda, k[8..10] tercera).
  const a = k[0], b = k[4], c = k[8], d = k[1], e = k[5], f = k[9], g = k[2], h = k[6], i = k[10];
  // Cofactores: la inversa traspuesta es cof/det; el signo de det decide si se refleja.
  const c00 = e * i - f * h, c01 = f * g - d * i, c02 = d * h - e * g;
  const c10 = c * h - b * i, c11 = a * i - c * g, c12 = b * g - a * h;
  const c20 = b * f - c * e, c21 = c * d - a * f, c22 = a * e - b * d;
  const det = a * c00 + b * c01 + c * c02, signo = det < 0 ? -1 : 1;
  for (let v = 0; v < n; v++) {
    const x = m.pos[3 * v], y = m.pos[3 * v + 1], z = m.pos[3 * v + 2];
    pos[3 * v] = a * x + b * y + c * z + k[12]; pos[3 * v + 1] = d * x + e * y + f * z + k[13]; pos[3 * v + 2] = g * x + h * y + i * z + k[14];
    const nx = m.nor[3 * v], ny = m.nor[3 * v + 1], nz = m.nor[3 * v + 2];
    let tx = signo * (c00 * nx + c01 * ny + c02 * nz), ty = signo * (c10 * nx + c11 * ny + c12 * nz), tz = signo * (c20 * nx + c21 * ny + c22 * nz);
    const l = Math.hypot(tx, ty, tz);
    if (l > 1e-12) { tx /= l; ty /= l; tz /= l; } else { tx = 0; ty = 1; tz = 0; }
    nor[3 * v] = tx; nor[3 * v + 1] = ty; nor[3 * v + 2] = tz;
  }
  if (det < 0) for (let t = 0; t + 2 < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  return { pos, nor, col, idx };
}

/** Mezcla el color de todos los vértices hacia `c` (k = 1 los pinta de ese color, k = 0 no cambia nada). Devuelve una malla nueva. */
export function teñir(m, c, k = 1) {
  if (!esMalla(m)) return vacia();
  const t = lim01(Number.isFinite(k) ? k : 1), C = aRGB(c), col = new Float32Array(m.col.length);
  for (let i = 0; i < col.length; i += 3) for (let j = 0; j < 3; j++) col[i + j] = m.col[i + j] + (C[j] - m.col[i + j]) * t;
  return { pos: Float32Array.from(m.pos), nor: Float32Array.from(m.nor), col, idx: m.idx.slice() };
}

/** Cuántos vértices y triángulos tiene la malla. */
export function conteos(m) {
  if (!esMalla(m)) return { vertices: 0, triangulos: 0 };
  return { vertices: m.pos.length / 3, triangulos: Math.floor(m.idx.length / 3) };
}

/** Revisa que una malla sea válida; devuelve la lista de problemas (vacía si está bien). Sirve para las pruebas de los demás módulos. */
export function validar(m) {
  const mal = [];
  if (!esMalla(m)) return ['no es una malla'];
  const n = m.pos.length / 3;
  if (!(m.pos instanceof Float32Array) || !(m.nor instanceof Float32Array) || !(m.col instanceof Float32Array)) mal.push('pos, nor y col deben ser Float32Array');
  if (m.nor.length !== m.pos.length || m.col.length !== m.pos.length) mal.push('pos, nor y col no tienen el mismo largo');
  if (m.idx.length % 3) mal.push('idx no es múltiplo de 3');
  if (n <= 65535 ? !(m.idx instanceof Uint16Array) : !(m.idx instanceof Uint32Array)) mal.push(n <= 65535 ? 'idx debe ser Uint16Array' : 'idx debe ser Uint32Array');
  for (let i = 0; i < m.idx.length; i++) if (!(m.idx[i] < n)) { mal.push(`índice fuera de rango: ${m.idx[i]} de ${n}`); break; }
  for (let i = 0; i < m.pos.length; i++) if (!Number.isFinite(m.pos[i]) || !Number.isFinite(m.nor[i]) || !Number.isFinite(m.col[i])) { mal.push('hay NaN o infinitos'); break; }
  for (let v = 0; v < n; v++) {
    if (Math.abs(Math.hypot(m.nor[3 * v], m.nor[3 * v + 1], m.nor[3 * v + 2]) - 1) > 1e-4) { mal.push(`normal no unitaria en el vértice ${v}`); break; }
  }
  for (let i = 0; i < m.col.length; i++) if (!(m.col[i] >= 0 && m.col[i] <= 1)) { mal.push('color fuera de 0..1'); break; }
  return mal;
}
