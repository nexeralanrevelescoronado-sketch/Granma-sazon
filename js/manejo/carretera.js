// Carretera entre dos lugares de «Manejar por México» (SPEC-manejo-carretera §2): dos carriles (uno por sentido), paisaje de la región
// dibujado con código (sahuaros, agaves en hileras, pinos, milpa, palmas…), señales, caseta de cobro, tránsito-listo (cajas y topes) y la
// entrada a la ciudad con su arco de bienvenida.
//
// Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador. Determinista: la misma `semilla` (más los ids de origen y destino)
// da la misma carretera; nunca se usa Math.random.
//
// CONVENCIONES (SPEC-manejo §2): 1 unidad = 1 m, +y arriba, norte = −z, este = +x. Rumbo r: adelante = (−sin r, 0, −cos r), crece al girar a
// la izquierda. La derecha de quien avanza con rumbo r es (cos r, 0, −sin r). `lado` > 0 = a la derecha viendo hacia el destino.
//
// Decisiones propias (dentro del contrato):
//  · El trazo termina siempre en rumbo CARDINAL (norte, este u oeste) en los últimos 300 m: así las casas, el arco y los topes de la
//    entrada quedan como cajas alineadas a los ejes sin sobrar nada (las cajas del juego son siempre alineadas a los ejes).
//  · Las cajas de la caseta son cuadritos de 0,6 m seguidos a lo largo de la isleta central (el trazo ahí puede ir en diagonal y una caja
//    grande alineada a los ejes invadiría el carril).
//  · `senal.valor`: velocidad = km/h; distancia = km que faltan; curva = +1 si la curva es a la derecha y −1 a la izquierda (visto por
//    quien lee la señal); `rumbo` de una señal = hacia dónde mira la placa (hacia quien llega), como en la ciudad.
//  · Pluma: `x, y, z` = su pivote (junto a la cabina); bajada, el brazo sale del pivote hacia la derecha del tránsito de su carril
//    (`rumbo` = el del tránsito de ese carril, así que el brazo apunta a la derecha de ese rumbo) y mide `largo`; sube girando en el eje
//    de la marcha.
import { m4, clamp } from '../camino/mates.js';
import { color, montana, unir, transformar } from '../camino/mallas.js';
import { dibujarPuesto } from './paradas.js';

export const PAISAJES = ['desierto', 'matorral', 'agave', 'bosque', 'valle', 'selva'];

// ------------------------------------------------------------------------------------------------ medidas
const PASO = 5;                  // distancia entre puntos del trazo (m)
const CARRIL = 3.6;              // ancho de un carril
const ACOT = 2.5;                // ancho del acotamiento
const ORILLA = CARRIL + ACOT;    // 6,1: donde termina el acotamiento
const X_CARRIL = 1.8;            // centro del carril derecho
const LIBRE = 12;                // el paisaje queda a más de esta distancia del centro
const KMAX = 1 / 220;            // curvatura máxima (radio mínimo 220 m)
const RAMPA = 12;                // pasos (60 m) para pasar de recta a curva cerrada
const TOPE_VERTICES = 116000;
const TOPE_GRANDES = 74000;     // el paisaje deja de poner plantas grandes al llegar aquí (el resto es para mechones y cercas)
const TOPE_MECHONES = 100000;    // cada malla pública debe quedar bajo ~120 000 vértices
const SEP_MIN = 165;             // separación entre tramos no vecinos (el contrato pide 160)
const SEP_VECINO = 400;          // tramos a menos de esta distancia por el camino son vecinos
const TUNEL_LARGO = 110, TUNEL_ANCHO = 7.6;   // sierra: túnel de 110 m; sus muros, a 7,6 m del centro (deja un andén de 1,5 m)
const MIRADOR_ANCHO = 12;        // sierra: el piso del mirador va del acotamiento 12 m hacia afuera (el parador del desierto mide lo mismo)
const LIM_DUNAS = 50;            // desierto: en la zona de dunas la arena cruza el camino y se va a 50 km/h
const LIM_MALECON = 40;          // malecón: avenida junto al mar con cruces peatonales, a 40 km/h todo el camino
const PASEO = 8;                 // malecón: el paseo (banqueta ancha) va del acotamiento 8 m hacia el mar; ahí está el barandal
const MAR_MALECON = 40;          // malecón: el agua empieza a 40 m del centro (entre el barandal y el agua, la playa)

const TAU = Math.PI * 2, MEDIO = Math.PI / 2;
const num = (x, d) => (Number.isFinite(x) ? x : d);

// ------------------------------------------------------------------------------------------------ azar con semilla
function crearRng(semilla) {
  let a = (Math.floor(Number.isFinite(semilla) ? semilla : 1) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashTexto(t) {
  let h = 2166136261 >>> 0;
  const s = String(t);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}
/** Ruido de valor suave (0..1) con semilla: f(x, z, escala). */
function crearRuido(semilla) {
  const h = (i, j) => {
    let t = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(semilla | 0, 1013904223)) | 0;
    t = Math.imul(t ^ (t >>> 13), 1274126177);
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  return (x, z, esc = 1) => {
    x /= esc; z /= esc;
    const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const suavizar = (t) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };

// ------------------------------------------------------------------------------------------------ colores
const H = color.hex, mezcla = color.mezclar, aclarar = color.aclarar, oscurecer = color.oscurecer;
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
function variar(c, rng, k = 0.07) { const t = (rng() - 0.5) * 2 * k; return t >= 0 ? aclarar(c, t) : oscurecer(c, -t); }
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
/** Mezcla rápida (sin validar) de dos colores [r,g,b]. */
const lm = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const C = {
  asfalto: H('#3b3e43'), acot: H('#585b61'), concreto: H('#8f8c84'), blanco: H('#f2f0e8'), amarillo: H('#e9b824'), negro: H('#1d1f23'),
  poste: H('#8c9096'), cal: H('#f1e4c8'), terracota: H('#c4653f'), rojo: H('#c0392b'), verde: H('#1f6e43'), azul: H('#1f5fa8'),
  cristal: H('#31465e'), gris: H('#6a6e74'),
};
const FACHADAS = ['#f1e4c8', '#e8c98f', '#d9a23f', '#c4653f', '#e07a5f', '#d6407f', '#4f78b3', '#6aa3b5', '#5f9f6e', '#e9c46a', '#a8c58a', '#b9573a', '#f4d6c6', '#8fb8a9', '#e6b0a0', '#c9a0dc'].map(H);
const PUERTAS = ['#6b3f22', '#2f6f4e', '#2b5d8a', '#a63d2f', '#c99a1a', '#4a2f5e'].map(H);
const TOLDOS = ['#c0392b', '#2f6f4e', '#2b5d8a', '#e0a82e', '#d6407f'].map(H);

/** Colores de cada paisaje: suelo, segundo tono del suelo, cerros lejanos y pasto. */
const PAL = {
  desierto: { suelo: H('#d6b583'), suelo2: H('#c79c68'), monte: H('#b98a62'), hierba: H('#b9a468') },
  matorral: { suelo: H('#c3a46c'), suelo2: H('#a98c58'), monte: H('#a58a66'), hierba: H('#9aa05a') },
  agave: { suelo: H('#b8683f'), suelo2: H('#a35a38'), monte: H('#7f8b78'), hierba: H('#a9a55e') },
  bosque: { suelo: H('#6c9a4b'), suelo2: H('#5a8741'), monte: H('#4a6f5c'), hierba: H('#6fa04a') },
  valle: { suelo: H('#b6a45f'), suelo2: H('#9fae5a'), monte: H('#7a8a74'), hierba: H('#9db15c') },
  selva: { suelo: H('#4f8a3f'), suelo2: H('#3f7a38'), monte: H('#3d6a48'), hierba: H('#3f9a3f') },
};

// ------------------------------------------------------------------------------------------------ constructor de mallas
/** Acumula caras planas (cada cara con su normal) y las pasa a arreglos tipados con el formato de mallas.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  _v(x, y, z, nx, ny, nz, c) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  /** Polígono convexo plano con un color por vértice (`cs` = lista de colores) o uno solo (`cs` = [r,g,b]). `hint` = hacia dónde mira. */
  poliC(pts, hint, cs) {
    const k = pts.length;
    if (k < 3) return;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < k; i++) {
      const a = pts[i], b = pts[(i + 1) % k];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-12)) return;
    nx /= l; ny /= l; nz /= l;
    const uno = typeof cs[0] === 'number';
    let orden = pts, cols = cs;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { orden = pts.slice().reverse(); if (!uno) cols = cs.slice().reverse(); nx = -nx; ny = -ny; nz = -nz; }
    const base = this.n;
    for (let i = 0; i < k; i++) this._v(orden[i][0], orden[i][1], orden[i][2], nx, ny, nz, uno ? cs : cols[i]);
    for (let i = 1; i < k - 1; i++) this.idx.push(base, base + i, base + i + 1);
  }
  poli(pts, hint, c) { this.poliC(pts, hint, c); }
  /** Igual que `poli` pero visible por los dos lados (hojas, banderitas). */
  doble(pts, hint, cs) { this.poliC(pts, hint, cs); this.poliC(pts, [-hint[0], -hint[1], -hint[2]], cs); }
  /** Rectángulo plano en el suelo (mira hacia arriba) a la altura y. */
  suelo(x0, z0, x1, z1, y, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const i = this.n, n = [0, 1, 0];
    this._v(x0, y, z1, 0, 1, 0, c); this._v(x1, y, z1, 0, 1, 0, c); this._v(x1, y, z0, 0, 1, 0, c); this._v(x0, y, z0, 0, 1, 0, c);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return n;
  }
  /** Caja alineada a los ejes (sin fondo). */
  caja(x0, y0, z0, x1, y1, z1, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    this.poli([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], c);
    this.poli([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], c);
    this.poli([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], c);
    this.poli([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], c);
    this.poli([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], c);
  }
  /** Copia una malla pequeña (otro `Cons`) con posición, giro, escala y tinte multiplicativo. */
  inst(P, x, y, z, ry, sx, sy, sz, tinte) {
    const co = Math.cos(ry), si = Math.sin(ry), base = this.n, np = P.n;
    const tr = tinte ? tinte[0] : 1, tg = tinte ? tinte[1] : 1, tb = tinte ? tinte[2] : 1;
    for (let i = 0; i < np; i++) {
      const px = P.pos[3 * i] * sx, py = P.pos[3 * i + 1] * sy, pz = P.pos[3 * i + 2] * sz;
      this.pos.push(x + co * px + si * pz, y + py, z - si * px + co * pz);
      let nx = P.nor[3 * i] / sx, ny = P.nor[3 * i + 1] / sy, nz = P.nor[3 * i + 2] / sz;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
      this.nor.push(co * nx + si * nz, ny, -si * nx + co * nz);
      this.col.push(c01(P.col[3 * i] * tr), c01(P.col[3 * i + 1] * tg), c01(P.col[3 * i + 2] * tb));
    }
    for (let j = 0; j < P.idx.length; j++) this.idx.push(P.idx[j] + base);
    this.n += np;
  }
  malla() {
    const n = this.n;
    return {
      pos: new Float32Array(this.pos), nor: new Float32Array(this.nor), col: new Float32Array(this.col),
      idx: n <= 65535 ? new Uint16Array(this.idx) : new Uint32Array(this.idx),
    };
  }
}

// ------------------------------------------------------------------------------------------------ piezas para dibujar plantas
const norm3 = (x, y, z) => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };

/** Tubo (tronco, brazo, rama) de `a` a `b` con radios `ra`→`rb`, `n` lados, color `c1`→`c2` y, si `punta` > 0, una punta cónica. */
function tubo(B, a, b, ra, rb, n, c1, c2, punta = 0, rot = 0) {
  let wx = b[0] - a[0], wy = b[1] - a[1], wz = b[2] - a[2];
  const L = Math.hypot(wx, wy, wz);
  if (!(L > 1e-9)) return;
  wx /= L; wy /= L; wz /= L;
  const ux = Math.abs(wy) < 0.9 ? 0 : 1, uy = Math.abs(wy) < 0.9 ? 1 : 0;
  const e1 = norm3(uy * wz, -ux * wz, ux * wy - uy * wx);
  const e2 = [wy * e1[2] - wz * e1[1], wz * e1[0] - wx * e1[2], wx * e1[1] - wy * e1[0]];
  const dir = (ang) => [e1[0] * Math.cos(ang) + e2[0] * Math.sin(ang), e1[1] * Math.cos(ang) + e2[1] * Math.sin(ang), e1[2] * Math.cos(ang) + e2[2] * Math.sin(ang)];
  const apex = [b[0] + wx * punta, b[1] + wy * punta, b[2] + wz * punta];
  for (let k = 0; k < n; k++) {
    const d0 = dir(rot + (TAU * k) / n), d1 = dir(rot + (TAU * (k + 1)) / n), dm = dir(rot + (TAU * (k + 0.5)) / n);
    const pa0 = [a[0] + d0[0] * ra, a[1] + d0[1] * ra, a[2] + d0[2] * ra], pa1 = [a[0] + d1[0] * ra, a[1] + d1[1] * ra, a[2] + d1[2] * ra];
    const pb0 = [b[0] + d0[0] * rb, b[1] + d0[1] * rb, b[2] + d0[2] * rb], pb1 = [b[0] + d1[0] * rb, b[1] + d1[1] * rb, b[2] + d1[2] * rb];
    const sh = k % 2 ? 0.88 : 1, s1 = mul(c1, sh), s2 = mul(c2, sh);
    B.poliC([pa0, pa1, pb1, pb0], dm, [s1, s1, s2, s2]);
    if (punta > 0) { const cp = aclarar(s2, 0.08); B.poliC([pb0, pb1, apex], [dm[0] + wx * 0.5, dm[1] + wy * 0.5, dm[2] + wz * 0.5], [s2, s2, cp]); }
  }
}
/** Cono (piso de pino, copa puntiaguda): `n` caras desde un anillo de radio r hasta la punta, a la altura h. */
function cono(B, cx, y, cz, r, h, n, cb, ct, rot = 0) {
  for (let k = 0; k < n; k++) {
    const a0 = rot + (TAU * k) / n, a1 = rot + (TAU * (k + 1)) / n, am = (a0 + a1) / 2;
    const sh = k % 2 ? 0.92 : 1;
    B.poliC([[cx + r * Math.cos(a0), y, cz + r * Math.sin(a0)], [cx + r * Math.cos(a1), y, cz + r * Math.sin(a1)], [cx, y + h, cz]], [Math.cos(am) * h, r * 0.8, Math.sin(am) * h], [mul(cb, sh), mul(cb, sh), mul(ct, sh)]);
  }
}
/** Cúpula baja (arbusto, copa chica, biznaga): anillo, anillo más chico y punta. */
function cupula(B, cx, cy, cz, r, h, n, cb, ct, rot = 0) {
  const cm = mezcla(cb, ct, 0.55);
  for (let k = 0; k < n; k++) {
    const a0 = rot + (TAU * k) / n, a1 = rot + (TAU * (k + 1)) / n, am = (a0 + a1) / 2;
    const p0 = [cx + r * Math.cos(a0), cy, cz + r * Math.sin(a0)], p1 = [cx + r * Math.cos(a1), cy, cz + r * Math.sin(a1)];
    const q0 = [cx + 0.7 * r * Math.cos(a0), cy + 0.62 * h, cz + 0.7 * r * Math.sin(a0)], q1 = [cx + 0.7 * r * Math.cos(a1), cy + 0.62 * h, cz + 0.7 * r * Math.sin(a1)];
    B.poliC([p0, p1, q1, q0], [Math.cos(am), 0.3, Math.sin(am)], [cb, cb, cm, cm]);
    B.poliC([q0, q1, [cx, cy + h, cz]], [Math.cos(am) * 0.5, 1, Math.sin(am) * 0.5], [cm, cm, ct]);
  }
}
/** Masa redonda aplastada (copa de árbol, roca grande, mata): 3 anillos y las dos puntas. */
function blob(B, cx, cy, cz, rx, ry, rz, n, cL, cH, rot = 0, bajo = true) {
  const R = [[-0.55, 0.82], [0.1, 1], [0.72, 0.72]];
  const col = (y) => mezcla(cL, cH, (y + 1) / 2);
  const anillo = R.map(([y, r]) => Array.from({ length: n }, (_, k) => { const a = rot + (TAU * k) / n; return [cx + rx * r * Math.cos(a), cy + ry * y, cz + rz * r * Math.sin(a)]; }));
  const abajo = [cx, cy - ry, cz], arriba = [cx, cy + ry, cz];
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, am = rot + (TAU * (k + 0.5)) / n, dx = Math.cos(am), dz = Math.sin(am);
    if (bajo) B.poliC([anillo[0][k], abajo, anillo[0][k1]], [dx, -1.2, dz], [col(-0.55), col(-1), col(-0.55)]);
    B.poliC([anillo[0][k], anillo[0][k1], anillo[1][k1], anillo[1][k]], [dx, 0.1, dz], [col(-0.55), col(-0.55), col(0.1), col(0.1)]);
    B.poliC([anillo[1][k], anillo[1][k1], anillo[2][k1], anillo[2][k]], [dx, 0.6, dz], [col(0.1), col(0.1), col(0.72), col(0.72)]);
    B.poliC([anillo[2][k], anillo[2][k1], arriba], [dx * 0.6, 1.4, dz * 0.6], [col(0.72), col(0.72), col(1)]);
  }
}
/** Hoja (cuadrilátero largo: base, dos puntos al medio y punta) que sale de `b` hacia `d`. */
function hoja(B, b, d, L, w, cb, cm, ct, dobl = false, cuelga = 0) {
  const [dx, dy, dz] = norm3(d[0], d[1], d[2]);
  let sx = dy * 0 - dz * 1, sz = dx * 1 - dy * 0; // side = cross(d, up)
  if (Math.hypot(sx, sz) < 1e-6) { sx = 1; sz = 0; }
  const ls = Math.hypot(sx, sz); sx /= ls; sz /= ls;
  const mid = [b[0] + dx * L * 0.5, b[1] + dy * L * 0.5, b[2] + dz * L * 0.5];
  const tip = [b[0] + dx * L, b[1] + dy * L - cuelga * L, b[2] + dz * L];
  const pts = [b, [mid[0] + sx * w / 2, mid[1], mid[2] + sz * w / 2], tip, [mid[0] - sx * w / 2, mid[1], mid[2] - sz * w / 2]];
  const hint = [dx * 0.7, 0.7, dz * 0.7], cs = [cb, cm, ct, cm];
  if (dobl) B.doble(pts, hint, cs); else B.poliC(pts, hint, cs);
}
/** Mide el alcance horizontal y la altura de una pieza (para no encimar nada al camino). */
function medir(P) {
  let r = 0, h = 0;
  for (let i = 0; i < P.n; i++) { r = Math.max(r, Math.hypot(P.pos[3 * i], P.pos[3 * i + 2])); h = Math.max(h, P.pos[3 * i + 1]); }
  P.r = r; P.h = h;
  return P;
}

// ------------------------------------------------------------------------------------------------ plantas (prototipos)
function protoSahuaro(rng, alto, brazos) {
  const P = new Cons(), verde = variar(H('#4f8248'), rng, 0.06), claro = aclarar(verde, 0.12), r = 0.36 + rng() * 0.07;
  tubo(P, [0, 0, 0], [0, alto, 0], r * 1.1, r * 0.95, 6, oscurecer(verde, 0.12), verde, r * 0.8);
  const a0 = rng() * TAU;
  for (let i = 0; i < brazos; i++) {
    const a = a0 + i * (2.4 + rng() * 0.9), h0 = alto * (0.34 + 0.22 * rng()), d = 0.85 + rng() * 0.55;
    const codo = [Math.cos(a) * d, h0 + 0.25, Math.sin(a) * d], arriba = [codo[0], codo[1] + 0.9 + rng() * alto * 0.3, codo[2]];
    tubo(P, [Math.cos(a) * r * 0.5, h0, Math.sin(a) * r * 0.5], codo, r * 0.62, r * 0.58, 4, oscurecer(verde, 0.08), verde);
    tubo(P, [codo[0], codo[1] - 0.12, codo[2]], arriba, r * 0.58, r * 0.5, 4, verde, claro, r * 0.45);
  }
  return medir(P);
}
function protoBiznaga(rng) {
  const P = new Cons(), v = variar(H('#6b9a4f'), rng, 0.06);
  tubo(P, [0, 0, 0], [0, 0.62, 0], 0.38, 0.3, 8, oscurecer(v, 0.1), v, 0.1);
  cupula(P, 0, 0.64, 0, 0.17, 0.08, 6, H('#d9c25a'), H('#e8d46f'));
  return medir(P);
}
function protoRoca(rng, tono) {
  const P = new Cons(), c = variar(tono, rng, 0.08), n = 5, a0 = rng() * TAU;
  const abajo = [], arriba = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + (TAU * k) / n + (rng() - 0.5) * 0.4, rb = 0.85 + rng() * 0.3, rt = 0.45 + rng() * 0.3, hh = 0.55 + rng() * 0.35;
    abajo.push([Math.cos(a) * rb, 0, Math.sin(a) * rb]); arriba.push([Math.cos(a + 0.2) * rt, hh, Math.sin(a + 0.2) * rt]);
  }
  for (let k = 0; k < n; k++) {
    const k1 = (k + 1) % n, am = a0 + (TAU * (k + 0.5)) / n, sh = 0.82 + 0.3 * rng();
    P.poliC([abajo[k], abajo[k1], arriba[k1], arriba[k]], [Math.cos(am), 0.2, Math.sin(am)], [mul(c, sh * 0.8), mul(c, sh * 0.8), mul(c, sh), mul(c, sh)]);
  }
  P.poliC(arriba, [0, 1, 0], aclarar(c, 0.12));
  return medir(P);
}
function protoGobernadora(rng) {
  const P = new Cons(), v = variar(H('#8a9a52'), rng, 0.07);
  for (let i = 0; i < 3; i++) {
    const a = rng() * TAU, d = i ? 0.5 + rng() * 0.3 : 0, r = i ? 0.5 + rng() * 0.2 : 0.7 + rng() * 0.2;
    cupula(P, Math.cos(a) * d, 0, Math.sin(a) * d, r, r * 1.5, 5, oscurecer(v, 0.12), aclarar(v, 0.1), rng() * TAU);
  }
  return medir(P);
}
function protoMezquite(rng) {
  const P = new Cons(), tr = H('#5d4630'), v = variar(H('#7d8f4a'), rng, 0.06), alto = 3 + rng() * 1.2;
  const inc = (rng() - 0.5) * 0.9;
  tubo(P, [0, 0, 0], [inc * 0.5, alto * 0.55, 0], 0.17, 0.11, 5, tr, tr);
  tubo(P, [inc * 0.5, alto * 0.5, 0], [inc * 1.4, alto, (rng() - 0.5) * 0.8], 0.11, 0.06, 4, tr, tr);
  blob(P, inc * 1.2, alto * 0.95, 0, 2.2, 0.95, 2.1, 5, oscurecer(v, 0.15), aclarar(v, 0.1), rng() * TAU);
  return medir(P);
}
function protoYuca(rng) {
  const P = new Cons(), tr = H('#7b6444'), v = variar(H('#7d8f4a'), rng, 0.07), h = 0.9 + rng() * 1.1;
  tubo(P, [0, 0, 0], [(rng() - 0.5) * 0.3, h, 0], 0.13, 0.1, 4, tr, tr);
  const a0 = rng() * TAU, n = 12;
  for (let i = 0; i < n; i++) {
    const a = a0 + (TAU * i) / n, tilt = 0.5 + (i % 3) * 0.28;
    hoja(P, [0, h, 0], [Math.cos(a) * Math.cos(tilt), Math.sin(tilt), Math.sin(a) * Math.cos(tilt)], 0.95, 0.16, oscurecer(v, 0.2), v, aclarar(v, 0.1));
  }
  return medir(P);
}
function protoNopal(rng) {
  const P = new Cons(), v = variar(H('#5f8f5a'), rng, 0.07), n = 4 + Math.floor(rng() * 3);
  const palas = [[0, 0.1, 0, 0, 0.9]]; // x, y, z, giro, escala
  for (let i = 1; i < n; i++) { const p = palas[Math.floor(rng() * palas.length)]; palas.push([p[0] + (rng() - 0.5) * 0.9, p[1] + 0.55 + rng() * 0.3, p[2] + (rng() - 0.5) * 0.4, (rng() - 0.5) * 0.9, 0.55 + rng() * 0.3]); }
  for (const [x, y, z, g, e] of palas) {
    const pts = [], pts2 = [];
    for (let k = 0; k < 6; k++) {
      const a = (TAU * k) / 6, u = Math.cos(a) * 0.36 * e, w = Math.sin(a) * 0.5 * e + 0.5 * e;
      const px = x + u * Math.cos(g) - 0.0, py = y + w, pz = z + u * Math.sin(g) * 0.4;
      pts.push([px, py, pz]); pts2.push([px, py, pz]);
    }
    const cs = pts.map((p) => mezcla(oscurecer(v, 0.12), aclarar(v, 0.1), (p[1] - y) / (e * 1.05)));
    P.doble(pts, [0.3, 0, 1], cs);
    // pequeña tuna roja
    if (e > 0.6 && rng() < 0.6) cupula(P, x + 0.1, y + e * 1.0, z + 0.06, 0.07, 0.1, 4, H('#a82e4a'), H('#c4445f'));
  }
  return medir(P);
}
function protoAgave(rng, hojas, largo, azul, ancho = 0.2) {
  const P = new Cons(), v = variar(azul, rng, 0.05), a0 = rng() * TAU;
  for (let i = 0; i < hojas; i++) {
    const fila = i % 3, a = a0 + (TAU * i) / hojas + (rng() - 0.5) * 0.3;
    const tilt = [0.5, 0.95, 1.3][fila] + (rng() - 0.5) * 0.2, L = largo * [1, 0.92, 0.7][fila] * (0.9 + rng() * 0.2);
    hoja(P, [0, 0.05 + fila * 0.05, 0], [Math.cos(a) * Math.cos(tilt), Math.sin(tilt), Math.sin(a) * Math.cos(tilt)], L, largo * ancho, oscurecer(v, 0.2), v, aclarar(v, 0.12), false, 0.12);
  }
  return medir(P);
}
function protoPino(rng, alto, pisos) {
  const P = new Cons(), v0 = variar(H('#2f6b43'), rng, 0.06), v1 = aclarar(v0, 0.12), tr = H('#5d3d24');
  tubo(P, [0, 0, 0], [0, alto * 0.45, 0], 0.22, 0.12, 4, tr, tr);
  const y0 = alto * 0.16, paso = (alto - y0) / pisos, rB = alto * 0.22;
  for (let i = 0; i < pisos; i++) {
    const f = i / (pisos - 1 || 1), r = rB * (1 - 0.72 * f), yb = y0 + paso * i * 0.92, hh = paso * 1.7;
    cono(P, 0, yb, 0, r, hh, 7, mezcla(oscurecer(v0, 0.1), v1, f), mezcla(v0, aclarar(v1, 0.1), f), rng() * 0.8);
  }
  return medir(P);
}
function protoEncino(rng, alto) {
  const P = new Cons(), tr = H('#5d4630'), v = variar(H('#4f7f3c'), rng, 0.07), inc = (rng() - 0.5) * 0.5;
  tubo(P, [0, 0, 0], [inc, alto * 0.55, 0], 0.26, 0.16, 5, tr, tr);
  blob(P, inc, alto * 0.74, 0, alto * 0.4, alto * 0.3, alto * 0.4, 6, oscurecer(v, 0.15), aclarar(v, 0.16), rng() * TAU);
  blob(P, inc + alto * 0.2, alto * 0.62, alto * 0.12, alto * 0.24, alto * 0.18, alto * 0.24, 5, oscurecer(v, 0.18), v, rng() * TAU, false);
  return medir(P);
}
function protoPirul(rng, alto) {
  const P = new Cons(), tr = H('#6a4c34'), v = variar(H('#7ea05a'), rng, 0.06), inc = (rng() - 0.5) * 0.6;
  tubo(P, [0, 0, 0], [inc, alto * 0.55, 0], 0.24, 0.13, 5, tr, tr);
  blob(P, inc, alto * 0.72, 0, alto * 0.4, alto * 0.2, alto * 0.4, 6, v, aclarar(v, 0.12), rng() * TAU);
  // faldón que cae (las ramas colgantes del pirul)
  tubo(P, [inc, alto * 0.74, 0], [inc, alto * 0.74, 0], alto * 0.38, alto * 0.36, 8, v, v, 0.001);
  tubo(P, [inc, alto * 0.72, 0], [inc, alto * 0.42, 0], alto * 0.36, alto * 0.3, 8, aclarar(v, 0.05), oscurecer(v, 0.12));
  return medir(P);
}
function protoMaguey(rng) { // maguey de valle: agave grande de hojas verde grisáceo
  return protoAgave(rng, 14, 2.3, H('#6f9d8a'), 0.24);
}
function protoPalma(rng, alto) {
  const P = new Cons(), cafe = H('#9a6b3d'), cafe2 = mezcla(cafe, H('#5a3a1e'), 0.25), v0 = variar(H('#3b9448'), rng, 0.06), v1 = aclarar(v0, 0.14);
  const giro = rng() * TAU, inc = 0.04 + rng() * 0.12, dx = Math.sin(giro) * alto * inc, dz = Math.cos(giro) * alto * inc;
  const pt = (t) => [dx * t * t, alto * 0.88 * t, dz * t * t];
  const T = 3;
  for (let k = 0; k < T; k++) tubo(P, pt(k / T), pt((k + 1) / T + (k < T - 1 ? 0.02 : 0)), 0.2 - 0.07 * (k / T), 0.2 - 0.07 * ((k + 1) / T), 4, k % 2 ? cafe2 : cafe, k % 2 ? cafe : cafe2);
  const top = pt(1), n = 9, L = alto * 0.36;
  for (let i = 0; i < n; i++) {
    const a = giro + (TAU * i) / n + (rng() - 0.5) * 0.25, sube = [0.75, 0.35, 0.05][i % 3], dir = [Math.cos(a) * Math.cos(sube), Math.sin(sube), Math.sin(a) * Math.cos(sube)];
    hoja(P, top, dir, L * (0.9 + rng() * 0.25), 0.9, v0, v1, v0, true, 0.42);
  }
  cupula(P, top[0], top[1] - 0.4, top[2], 0.22, 0.3, 4, H('#6e5230'), H('#8a6a3c'));
  return medir(P);
}
function protoCeiba(rng, alto) { // árbol de copa ancha de la selva
  const P = new Cons(), tr = variar(H('#7b6a56'), rng, 0.06), v = variar(H('#3f8a3f'), rng, 0.07);
  tubo(P, [0, 0, 0], [0, alto * 0.62, 0], 0.55, 0.3, 6, oscurecer(tr, 0.1), tr);
  
  blob(P, 0, alto * 0.78, 0, alto * 0.5, alto * 0.24, alto * 0.5, 6, oscurecer(v, 0.2), aclarar(v, 0.12), rng() * TAU);
  blob(P, alto * 0.2, alto * 0.66, alto * 0.14, alto * 0.28, alto * 0.14, alto * 0.28, 5, oscurecer(v, 0.25), v, rng() * TAU, false);
  return medir(P);
}
function protoPlatano(rng) {
  const P = new Cons(), tr = H('#7da05a'), v0 = variar(H('#4aa83c'), rng, 0.07), h = 2.3 + rng() * 0.8, n = 7;
  tubo(P, [0, 0, 0], [0, h, 0], 0.18, 0.13, 5, mezcla(tr, H('#4f3a2a'), 0.35), tr);
  const a0 = rng() * TAU;
  for (let i = 0; i < n; i++) {
    const a = a0 + (TAU * i) / n, sube = 0.55 - (i % 3) * 0.35;
    hoja(P, [0, h, 0], [Math.cos(a) * Math.cos(sube), Math.sin(sube), Math.sin(a) * Math.cos(sube)], 2.0 + rng() * 0.5, 0.8, v0, aclarar(v0, 0.08), oscurecer(v0, 0.1), true, 0.35);
  }
  return medir(P);
}
function protoHelecho(rng) {
  const P = new Cons(), v = variar(H('#3f9a3f'), rng, 0.08), a0 = rng() * TAU, n = 9;
  for (let i = 0; i < n; i++) {
    const a = a0 + (TAU * i) / n, sube = 0.7 - (i % 3) * 0.2;
    hoja(P, [0, 0.05, 0], [Math.cos(a) * Math.cos(sube), Math.sin(sube), Math.sin(a) * Math.cos(sube)], 1.3, 0.34, oscurecer(v, 0.25), v, aclarar(v, 0.12), true, 0.3);
  }
  return medir(P);
}
function protoArbusto(rng, tono) {
  const P = new Cons(), v = variar(tono, rng, 0.08);
  blob(P, 0, 0.55, 0, 0.9 + rng() * 0.4, 0.55 + rng() * 0.2, 0.9 + rng() * 0.4, 6, oscurecer(v, 0.2), aclarar(v, 0.1), rng() * TAU, false);
  return medir(P);
}
function protoMata(rng, tono) { // mechón de pasto
  const P = new Cons(), v = variar(tono, rng, 0.1), a0 = rng() * TAU, n = 4;
  for (let i = 0; i < n; i++) {
    const a = a0 + (TAU * i) / n + (rng() - 0.5) * 0.5, sube = 1.1 + (rng() - 0.5) * 0.3;
    hoja(P, [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [Math.cos(a) * Math.cos(sube), Math.sin(sube), Math.sin(a) * Math.cos(sube)], 0.7 + rng() * 0.5, 0.16, oscurecer(v, 0.3), v, aclarar(v, 0.15), false, 0.15);
  }
  return medir(P);
}

/** Todos los prototipos (varias variantes de cada uno, para que no se repitan). */
function crearProtos(rng) {
  const mk = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const p = {
    sahuaro: mk(5, (i) => protoSahuaro(rng, 4 + rng() * 2.6, [0, 1, 2, 2, 1][i])),
    biznaga: mk(3, () => protoBiznaga(rng)),
    gobernadora: mk(3, () => protoGobernadora(rng)),
    mezquite: mk(3, () => protoMezquite(rng)),
    yuca: mk(3, () => protoYuca(rng)),
    nopal: mk(3, () => protoNopal(rng)),
    agave: mk(3, () => protoAgave(rng, 12, 1.15, H('#6f9aa8'))),
    agaveL: mk(2, () => protoAgave(rng, 7, 1.15, H('#6f9aa8'))),
    maguey: mk(3, () => protoMaguey(rng)),
    pino: mk(4, (i) => protoPino(rng, 7.5 + rng() * 3.5, 3 + (i % 2))),
    encino: mk(3, () => protoEncino(rng, 5 + rng() * 1.8)),
    pirul: mk(3, () => protoPirul(rng, 5.5 + rng() * 1.5)),
    palma: mk(4, () => protoPalma(rng, 7.5 + rng() * 3)),
    ceiba: mk(3, () => protoCeiba(rng, 9 + rng() * 3)),
    platano: mk(3, () => protoPlatano(rng)),
    helecho: mk(3, () => protoHelecho(rng)),
    rocaOcre: mk(4, () => protoRoca(rng, H('#b98355'))),
    rocaGris: mk(4, () => protoRoca(rng, H('#8a8478'))),
    rocaRoja: mk(3, () => protoRoca(rng, H('#9a5b3f'))),
  };
  for (const b of PAISAJES) {
    p['mata_' + b] = mk(4, () => protoMata(rng, PAL[b].hierba));
    p['arbusto_' + b] = mk(3, () => protoArbusto(rng, mezcla(PAL[b].hierba, H('#4f7f3c'), 0.5)));
  }
  return p;
}

// Qué crece en cada paisaje: [prototipo, peso, escala mín, escala máx, sólido]. `roca` cambia de color según el paisaje.
const PLANTAS = {
  desierto: [['sahuaro', 0.3, 0.8, 1.5, 1], ['biznaga', 0.2, 0.8, 1.6, 0], ['roca', 0.16, 0.5, 2.2, 0], ['gobernadora', 0.16, 0.8, 1.4, 0], ['mezquite', 0.06, 0.9, 1.3, 1], ['yuca', 0.12, 0.8, 1.4, 0]],
  matorral: [['gobernadora', 0.28, 0.8, 1.5, 0], ['yuca', 0.2, 0.8, 1.5, 0], ['nopal', 0.22, 0.8, 1.5, 0], ['roca', 0.1, 0.5, 2, 0], ['mezquite', 0.1, 0.9, 1.3, 1], ['biznaga', 0.1, 0.8, 1.5, 0]],
  agave: [['agave', 0.34, 0.8, 1.4, 0], ['roca', 0.1, 0.5, 2, 0], ['mezquite', 0.1, 0.9, 1.3, 1], ['nopal', 0.12, 0.8, 1.4, 0], ['gobernadora', 0.14, 0.8, 1.4, 0], ['pirul', 0.08, 0.8, 1.2, 1], ['yuca', 0.12, 0.8, 1.3, 0]],
  bosque: [['pino', 0.5, 0.75, 1.3, 1], ['encino', 0.24, 0.8, 1.3, 1], ['roca', 0.08, 0.5, 2, 0], ['arbusto', 0.18, 0.8, 1.5, 0]],
  valle: [['maguey', 0.2, 0.8, 1.4, 0], ['pirul', 0.2, 0.8, 1.3, 1], ['encino', 0.12, 0.8, 1.2, 1], ['nopal', 0.14, 0.8, 1.4, 0], ['arbusto', 0.16, 0.8, 1.4, 0], ['roca', 0.08, 0.5, 2, 0], ['mezquite', 0.1, 0.9, 1.3, 1]],
  selva: [['palma', 0.3, 0.8, 1.3, 1], ['ceiba', 0.18, 0.8, 1.3, 1], ['platano', 0.2, 0.8, 1.4, 0], ['helecho', 0.2, 0.8, 1.6, 0], ['arbusto', 0.12, 0.9, 1.6, 0]],
};
/** Árboles por kilómetro (por lado, en promedio) y mechones, antes de ajustar al presupuesto de vértices. */
const DENSIDAD = { desierto: 150, matorral: 170, agave: 115, bosque: 145, valle: 130, selva: 125 };
const MECHONES = 420;

// ------------------------------------------------------------------------------------------------ marcos orientados (casas, caseta, arco)
/** Marco local: `ua` a lo largo, `ub` a lo ancho (vectores unitarios en x,z). P(a, y, b) = punto del mundo. */
function crearMarco(x, z, ua, ub) {
  const P = (a, y, b) => [x + ua[0] * a + ub[0] * b, y, z + ua[1] * a + ub[1] * b];
  return { x, z, ua, ub, P };
}
/** Caja orientada: de (a0,y0,b0) a (a1,y1,b1), con color `c` (y opcionalmente `cTop` y `cAbajo`). */
function cajaO(B, F, a0, y0, b0, a1, y1, b1, c, cTop, cAbajo) {
  if (a0 > a1) [a0, a1] = [a1, a0];
  if (y0 > y1) [y0, y1] = [y1, y0];
  if (b0 > b1) [b0, b1] = [b1, b0];
  const P = F.P, { ua, ub } = F;
  B.poli([P(a0, y1, b0), P(a1, y1, b0), P(a1, y1, b1), P(a0, y1, b1)], [0, 1, 0], cTop || c);
  B.poli([P(a1, y0, b0), P(a1, y0, b1), P(a1, y1, b1), P(a1, y1, b0)], [ua[0], 0, ua[1]], c);
  B.poli([P(a0, y0, b0), P(a0, y0, b1), P(a0, y1, b1), P(a0, y1, b0)], [-ua[0], 0, -ua[1]], c);
  B.poli([P(a0, y0, b1), P(a1, y0, b1), P(a1, y1, b1), P(a0, y1, b1)], [ub[0], 0, ub[1]], c);
  B.poli([P(a0, y0, b0), P(a1, y0, b0), P(a1, y1, b0), P(a0, y1, b0)], [-ub[0], 0, -ub[1]], c);
  if (cAbajo) B.poli([P(a0, y0, b0), P(a1, y0, b0), P(a1, y0, b1), P(a0, y0, b1)], [0, -1, 0], cAbajo);
}
/** Caja alineada a los ejes que encierra el rectángulo (a0..a1, b0..b1) del marco. */
function aabbDe(F, a0, b0, a1, b1) {
  const q = [F.P(a0, 0, b0), F.P(a1, 0, b0), F.P(a1, 0, b1), F.P(a0, 0, b1)];
  return { x0: Math.min(...q.map((p) => p[0])), z0: Math.min(...q.map((p) => p[2])), x1: Math.max(...q.map((p) => p[0])), z1: Math.max(...q.map((p) => p[2])) };
}

// ------------------------------------------------------------------------------------------------ cifras de bloques (3×5) para las señales
const DIGITOS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
};
/** Dibuja `texto` (cifras) en bloques sobre un plano: `pl(pts, c)` pinta un polígono con puntos [a, y]. Centrado en (cx, cy). */
function cifras(pl, texto, cx, cy, celda, c) {
  const t = String(texto).replace(/[^0-9]/g, '');
  if (!t) return;
  const ancho = t.length * 3 * celda + (t.length - 1) * celda, a0 = cx - ancho / 2;
  for (let d = 0; d < t.length; d++) {
    const m = DIGITOS[t[d]], ox = a0 + d * 4 * celda;
    for (let f = 0; f < 5; f++) {
      let k = 0;
      while (k < 3) {
        if (m[f * 3 + k] === '1') {
          let j = k; while (j < 3 && m[f * 3 + j] === '1') j++;
          const y1 = cy + (2.5 - f) * celda, y0 = y1 - celda;
          pl([[ox + k * celda, y0], [ox + j * celda, y0], [ox + j * celda, y1], [ox + k * celda, y1]], c);
          k = j;
        } else k++;
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------ el trazo
/** Un recorrido posible: curvaturas por paso, con rectas fijas al inicio, en la caseta y al final, y una corrección que termina en rumbo cardinal.
 *  `sierra` (o null): { kmax, rampa, rectas: [[s0, s1], …] } para la carretera de montaña: curvas más cerradas y frecuentes, y rectas fijas
 *  donde van el túnel y los miradores. Con `suave: true` (el desierto) las curvas son las de siempre, las rectas salen más largas y
 *  seguidas, y las `rectas` fijas van donde están las dunas y el parador. */
function recorrido(rng, largo, sc, m, sierra = null) {
  const X = new Float64Array(m + 1), Z = new Float64Array(m + 1), T = new Float64Array(m + 1), K = new Float64Array(m);
  const iCorr = Math.max(1, Math.round((largo - 600) / PASO));
  const zonas = [[0, 150], [sc - 190, sc + 110], [iCorr * PASO - 80, iCorr * PASO], ...(sierra ? sierra.rectas : [])];
  const kmax = sierra ? sierra.kmax : KMAX, dK = kmax / (sierra ? sierra.rampa : RAMPA);
  const duro = !!sierra && !sierra.suave, llano = !!sierra && !!sierra.suave; // duro = la sierra; llano = el desierto
  let x = 0, z = 0, th = 0, k = 0, obj = 0, resta = 0, perfil = null, dt = 0;
  for (let i = 0; i < m; i++) {
    const s = i * PASO, seg = i === m - 1 ? largo - PASO * (m - 1) : PASO;
    if (i < iCorr) {
      const forzada = !rng || zonas.some(([a, b]) => s >= a && s < b);
      if (forzada) { obj = 0; resta = 0; }
      else if (resta <= 0) {
        if (duro ? rng() < 0.16 : llano ? rng() < 0.4 : rng() < (largo < 2600 ? 0.12 : 0.42)) { obj = 0; resta = duro ? 25 + rng() * 60 : llano ? 160 + rng() * 300 : 60 + rng() * (largo < 2600 ? 120 : 390); } // en los viajes cortos hay más curvas por metro
        else {
          const sg = rng() < clamp(0.5 - th * 0.45, 0.12, 0.88) ? 1 : -1, R = duro ? 1 / kmax + rng() * 140 : 230 + rng() * 420;
          const ang = Math.min(duro ? 0.35 + rng() * 0.8 : 0.2 + rng() * 0.65, Math.max(1.1 - sg * th, 0));
          if (ang < 0.12) { obj = 0; resta = 120; } else { obj = sg / R; resta = ang * R + 30; }
        }
      }
      const extra = k * (Math.abs(k) / dK + 1) / 2 * PASO; // lo que todavía girará mientras se endereza
      if (Math.abs(th + extra) > 1.12 && Math.sign(obj) === Math.sign(th + extra)) { obj = 0; resta = 80; }
      k += clamp(obj - k, -dK, dK);
      resta -= PASO;
    } else {
      if (i === iCorr) {
        dt = Math.round(th / MEDIO) * MEDIO;
        const d = dt - th;
        const kp = Math.abs(d) >= 0.2 ? 1 / 300 : Math.abs(d) / 60, lh = Math.abs(d) >= 0.2 ? Math.round((Math.abs(d) / kp - 60) / PASO) : 0;
        perfil = [];
        for (let j = 1; j <= RAMPA; j++) perfil.push(j / RAMPA);
        for (let j = 0; j < lh; j++) perfil.push(1);
        for (let j = RAMPA - 1; j >= 0; j--) perfil.push(j / RAMPA);
        const suma = perfil.reduce((a, b) => a + b, 0) * PASO;
        for (let j = 0; j < perfil.length; j++) perfil[j] = suma > 1e-9 ? perfil[j] * d / suma : 0; // el giro total es justo el que falta
      }
      const j = i - iCorr;
      k = perfil && j < perfil.length ? perfil[j] : 0;
      if (!perfil || j >= perfil.length) th = dt; // recta final en rumbo exacto
    }
    K[i] = k;
    const mid = th + (k * seg) / 2;
    x += -Math.sin(mid) * seg; z += -Math.cos(mid) * seg; th += k * seg;
    X[i + 1] = x; Z[i + 1] = z; T[i + 1] = th;
  }
  return { X, Z, T, K, m };
}
function separado(t) {
  const { X, Z, m } = t, lejos = Math.round(SEP_VECINO / PASO), d2 = SEP_MIN * SEP_MIN;
  for (let i = 0; i <= m; i++) for (let j = i + lejos + 1; j <= m; j++) { const dx = X[i] - X[j], dz = Z[i] - Z[j]; if (dx * dx + dz * dz < d2) return false; }
  return true;
}
function trazar(sem, largo, sc, sierra = null) {
  const m = Math.ceil(largo / PASO);
  for (let intento = 0; intento < 60; intento++) {
    const t = recorrido(crearRng(sem + intento * 7919), largo, sc, m, sierra);
    if (separado(t)) return t;
  }
  return recorrido(null, largo, sc, m, sierra);
}

/** Tramos de velocidad (km/h) a partir de la curvatura: 80 normal, 60 en curvas de radio < 400, 110 en rectas largas, 20 en la caseta y 40 en la entrada.
 *  En la sierra: 60 normal, 40 en curvas de radio < 260 y sin rectas de 110. */
function tramosDe(K, m, largo, sc, sierra = false) {
  const lab = new Array(m);
  const zero = Array.from(K, (k, i) => Math.abs(k) < 2e-4 && i * PASO < largo - 300 && !(i * PASO >= sc - 80 && i * PASO < sc + 30)); // la caseta y la entrada cortan las rectas
  const enRecta = new Array(m).fill(false);
  for (let i = 0; i < m;) {
    if (!zero[i]) { i++; continue; }
    let j = i; while (j < m && zero[j]) j++;
    if ((j - i) * PASO >= 700 && !sierra) for (let q = i; q < j; q++) enRecta[q] = true; // 700 m: con los 30 m de margen de cada curva quedan ≥ 640 m
    i = j;
  }
  const cerrada = new Array(m).fill(false); // curva de radio < 400 m, con 30 m de margen a cada lado (así una curva cerrada nunca queda en un tramo de 80)
  for (let i = 0; i < m; i++) if (Math.abs(K[i]) > 1 / (sierra ? 260 : 400)) for (let q = Math.max(0, i - 6); q <= Math.min(m - 1, i + 6); q++) cerrada[q] = true;
  for (let i = 0; i < m; i++) {
    const s = i * PASO;
    lab[i] = s >= largo - 300 ? 'e' : s >= sc - 80 && s < sc + 30 ? 'c' : cerrada[i] ? 'v' : enRecta[i] ? 'r' : 'n';
  }
  let runs = [];
  for (let i = 0; i < m;) { let j = i; while (j < m && lab[j] === lab[i]) j++; runs.push({ l: lab[i], i0: i, i1: j }); i = j; }
  const especial = (r) => r && (r.l === 'c' || r.l === 'e');
  for (let pasada = 0; pasada < 4; pasada++) {
    for (let q = 0; q < runs.length; q++) {
      const r = runs[q];
      if (especial(r) || (r.i1 - r.i0) * PASO >= 40 || runs.length < 2) continue;
      const prev = runs[q - 1], sig = runs[q + 1];
      if (prev && !especial(prev)) { prev.i1 = r.i1; runs.splice(q, 1); q--; }
      else if (sig && !especial(sig)) { sig.i0 = r.i0; runs.splice(q, 1); q--; }
    }
    const fus = [];
    for (const r of runs) { const u = fus[fus.length - 1]; if (u && u.l === r.l) u.i1 = r.i1; else fus.push({ ...r }); }
    runs = fus;
  }
  const lim = sierra ? { e: 40, c: 20, v: 40, r: 60, n: 60 } : { e: 40, c: 20, v: 60, r: 110, n: 80 };
  const tramos = [];
  for (const r of runs) {
    const t = { s0: r.i0 * PASO, s1: Math.min(r.i1 * PASO, largo), limite: lim[r.l] };
    const u = tramos[tramos.length - 1];
    if (u && u.limite === t.limite) u.s1 = t.s1; else tramos.push(t);
  }
  tramos[0].s0 = 0; tramos[tramos.length - 1].s1 = largo;
  return tramos;
}

/** Pone `limite` de s0 a s1 (encima de lo que hubiera) y junta los tramos vecinos con el mismo límite. */
function fijarTramo(tramos, s0, s1, limite) {
  const out = [];
  for (const t of tramos) {
    if (t.s1 <= s0 || t.s0 >= s1) { out.push(t); continue; }
    if (t.s0 < s0) out.push({ s0: t.s0, s1: s0, limite: t.limite });
    if (t.s1 > s1) out.push({ s0: s1, s1: t.s1, limite: t.limite });
  }
  out.push({ s0, s1, limite });
  out.sort((a, b) => a.s0 - b.s0);
  const res = [];
  for (const t of out) { const u = res[res.length - 1]; if (u && u.limite === t.limite && Math.abs(u.s1 - t.s0) < 1e-6) u.s1 = t.s1; else res.push({ ...t }); }
  // un pedazo de menos de 100 m entre dos tramos (lo que sobra de una recta) toma el límite más bajo de sus vecinos: no hay señales cada 40 m
  for (let q = 1; q < res.length - 1; q++) {
    const t = res[q];
    if (t.s1 - t.s0 >= 100 || t.limite === 20 || res[q - 1].limite === 20 || res[q + 1].limite === 20) continue;
    t.limite = Math.min(res[q - 1].limite, res[q + 1].limite);
  }
  const fin = [];
  for (const t of res) { const u = fin[fin.length - 1]; if (u && u.limite === t.limite) u.s1 = t.s1; else fin.push(t); }
  return fin;
}

// ------------------------------------------------------------------------------------------------ entradas
function lugar(l, es, en) {
  const nombre = l && l.nombre;
  const txt = (v, d) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 80) : d);
  return {
    id: l && l.id != null ? String(l.id) : '',
    nombre: { es: txt(typeof nombre === 'string' ? nombre : nombre && nombre.es, es), en: txt(typeof nombre === 'string' ? nombre : nombre && nombre.en, typeof nombre === 'string' ? nombre : (nombre && nombre.es) || en) },
  };
}
const pais1 = (p) => (PAISAJES.includes(p) ? p : 'valle');

// ------------------------------------------------------------------------------------------------ la carretera
/**
 * Crea la carretera (ver el contrato en SPEC-manejo-carretera §2). Entradas raras no lanzan: sin `km` válido se usa 100, sin lugares se
 * usan nombres genéricos, un paisaje que no existe cae en `valle`.
 */
export function crearCarretera(opciones = {}) {
  const o = opciones && typeof opciones === 'object' ? opciones : {};
  const origen = lugar(o.origen, 'Origen', 'Origin'), destino = lugar(o.destino, 'Destino', 'Destination');
  // la carretera de montaña (SPEC-manejo-lugares §3): curvas de sierra, pinos, cerros pegados al camino, defensas, miradores, túnel y neblina
  const sierra = o.estilo === 'montana';
  // el desierto (SPEC-manejo-lugares §4): rectas largas, una zona de dunas donde la arena cruza el camino (50 km/h) y un parador con palapa
  const dunas = o.estilo === 'desierto';
  // el malecón (SPEC-manejo-lugares §5): avenida junto al mar, paseo con palmas y faroles, playa, cruces peatonales con topes, muelle y faro
  const malecon = o.estilo === 'malecon';
  // la zona arqueológica (SPEC-manejo-lugares §6): camino llano entre milpas y magueyes que llega a un estacionamiento con mercado de artesanías,
  // un mirador y dos pirámides escalonadas inventadas (dibujadas con código: no son las de ninguna zona arqueológica real)
  const ruinas = o.estilo === 'arqueologica';
  const km = sierra ? 2.7 : dunas ? 3.2 : malecon ? 2.2 : ruinas ? 2.6 : Number.isFinite(o.km) && o.km > 0 ? o.km : 100; // en estos lugares los km son los del juego
  const largo = sierra ? 2700 : dunas ? 3200 : malecon ? 2200 : ruinas ? 2600 : clamp(km * 6, 1800, 4200);
  const semilla = Number.isFinite(o.semilla) ? Math.floor(o.semilla) : 1;
  const pp = sierra ? ['bosque', 'bosque'] : dunas ? ['desierto', 'desierto'] : malecon ? ['selva', 'selva'] : ruinas ? ['valle', 'valle'] : Array.isArray(o.paisaje) ? o.paisaje : typeof o.paisaje === 'string' ? [o.paisaje, o.paisaje] : ['valle', 'valle'];
  const paisaje = [pais1(pp[0]), pais1(pp[1] === undefined ? pp[0] : pp[1])];
  const costa = malecon ? 'der' : !sierra && !dunas && !ruinas && (o.costa === 'izq' || o.costa === 'der') ? o.costa : null;
  const costaS0 = malecon ? 0 : largo * 0.5;                    // desde dónde hay mar (en el malecón, todo el camino)
  const marD0 = malecon ? MAR_MALECON : 90;                     // a cuántos metros del centro empieza el agua
  const sem = (Math.imul(semilla | 0, 2654435761) ^ hashTexto(origen.id) ^ Math.imul(hashTexto(destino.id), 31)) >>> 0 || 1;

  const sc = Math.round((0.35 * largo) / PASO) * PASO;           // la caseta
  // sierra: el túnel (recto, 110 m) y dos miradores a la derecha (rectos, 50 m), lejos de la caseta y de la entrada
  const tunel = sierra ? { s0: Math.round((0.6 * largo) / PASO) * PASO, s1: Math.round((0.6 * largo) / PASO) * PASO + TUNEL_LARGO, ancho: TUNEL_ANCHO } : null;
  const miradores = sierra ? [0.2, 0.48].map((f) => { const sm = Math.round((f * largo) / PASO) * PASO; return { s: sm, s0: sm - 25, s1: sm + 25, lado: 1 }; }) : [];
  const enTunel = (s, mas = 0) => !!tunel && s > tunel.s0 - mas && s < tunel.s1 + mas;
  const enMirador = (s, mas = 0) => miradores.some((mi) => s > mi.s0 - mas && s < mi.s1 + mas);
  // desierto: el parador a la derecha (recto, 50 m) y la zona de dunas (recta, del 50 % al 68 % del camino)
  const paradores = dunas ? [0.24].map((f) => { const sm = Math.round((f * largo) / PASO) * PASO; return { s: sm, s0: sm - 25, s1: sm + 25, lado: 1 }; }) : [];
  const zonaDunas = dunas ? { s0: Math.round((0.5 * largo) / PASO) * PASO, s1: Math.round((0.68 * largo) / PASO) * PASO } : null;
  const enDunas = (s, mas = 0) => !!zonaDunas && s > zonaDunas.s0 - mas && s < zonaDunas.s1 + mas;
  // zona arqueológica: el estacionamiento a la derecha, 60 m de grava ya en la entrada (recta), con el mercado y el mirador
  const estacion = ruinas ? (() => { const sm = Math.round((largo - 200) / PASO) * PASO; return { s: sm, s0: sm - 30, s1: sm + 30, lado: 1 }; })() : null;
  /** Miradores, paradores y el estacionamiento: el piso de grava a la derecha, que cuenta como camino. */
  const apartaderos = miradores.concat(paradores, estacion ? [estacion] : []);
  const enApartadero = (s, mas = 0) => apartaderos.some((mi) => s > mi.s0 - mas && s < mi.s1 + mas);
  // malecón: cuatro cruces peatonales (con un tope antes de cada lado), el muelle y el faro en la punta, pasando la meta
  const cruces = malecon ? [0.18, 0.36, 0.6, 0.7].map((f) => Math.round((f * largo) / PASO) * PASO) : [];
  const sMuelle = malecon ? Math.round((0.47 * largo) / PASO) * PASO : null;
  const enCruce = (s, mas = 0) => cruces.some((c) => Math.abs(s - c) < 2 + mas);
  const tz = trazar(sem, largo, sc, sierra ? { kmax: 1 / 85, rampa: 6, rectas: [[tunel.s0 - 45, tunel.s1 + 35], ...miradores.map((mi) => [mi.s0 - 30, mi.s1 + 25])] }
    : dunas ? { kmax: KMAX, rampa: RAMPA, suave: true, rectas: [[zonaDunas.s0 - 60, zonaDunas.s1 + 40], ...paradores.map((pa) => [pa.s0 - 30, pa.s1 + 25])] }
    : malecon ? { kmax: 1 / 320, rampa: RAMPA, suave: true, rectas: [...cruces.map((c) => [c - 40, c + 40]), [sMuelle - 30, sMuelle + 30]] }
    : ruinas ? { kmax: 1 / 260, rampa: RAMPA, suave: true, rectas: [] } : null);
  const { X, Z, T, K, m } = tz;
  const sI = (i) => (i < m ? i * PASO : largo);                  // distancia a lo largo del punto i
  const lenSeg = (i) => (i < m - 1 ? PASO : largo - PASO * (m - 1));

  // ---------------------------------------------------------------------------------- consultas rápidas
  const puntoEn = (s) => {
    const ss = clamp(num(s, 0), 0, largo), i = Math.min(Math.floor(ss / PASO), m - 1), u = (ss - i * PASO) / lenSeg(i);
    return { x: X[i] + (X[i + 1] - X[i]) * u, z: Z[i] + (Z[i + 1] - Z[i]) * u, rumbo: T[i] + (T[i + 1] - T[i]) * u };
  };
  const derecha = (r) => [Math.cos(r), -Math.sin(r)];
  /** Punto del camino a la distancia s, desplazado `lado` metros a la derecha. */
  const lateral = (s, lado) => { const p = puntoEn(s), d = derecha(p.rumbo); return { x: p.x + d[0] * lado, z: p.z + d[1] * lado, rumbo: p.rumbo }; };

  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i <= m; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
  const limites = { x0: minX - 160, z0: minZ - 160, x1: maxX + 160, z1: maxZ + 160 };

  // rejilla de segmentos (celdas de 60 m) para buscar el punto más cercano del trazo
  const CELDA = 60, rej = new Map();
  const clave = (ix, iz) => (ix + 4000) * 8192 + (iz + 4000);
  for (let i = 0; i < m; i++) {
    const ix0 = Math.floor((Math.min(X[i], X[i + 1]) - limites.x0) / CELDA), ix1 = Math.floor((Math.max(X[i], X[i + 1]) - limites.x0) / CELDA);
    const iz0 = Math.floor((Math.min(Z[i], Z[i + 1]) - limites.z0) / CELDA), iz1 = Math.floor((Math.max(Z[i], Z[i + 1]) - limites.z0) / CELDA);
    for (let a = ix0; a <= ix1; a++) for (let b = iz0; b <= iz1; b++) { const k = clave(a, b); const l = rej.get(k); if (l) l.push(i); else rej.set(k, [i]); }
  }
  const mej = { i: 0, t: 0, d2: Infinity, ex: 0, ez: 0, rx: 1, rz: 0 };
  const evaluar = (i, x, z) => {
    const ax = X[i], az = Z[i], dx = X[i + 1] - ax, dz = Z[i + 1] - az, L2 = dx * dx + dz * dz;
    let t = L2 > 0 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - (ax + dx * t), ez = z - (az + dz * t), d2 = ex * ex + ez * ez;
    if (d2 < mej.d2) { const L = Math.sqrt(L2) || 1; mej.d2 = d2; mej.i = i; mej.t = t; mej.ex = ex; mej.ez = ez; mej.rx = -dz / L; mej.rz = dx / L; }
  };
  /** Busca el punto más cercano; deja el resultado en `mej` (i, t, d2, ex, ez, rx, rz). Con `pista` (un s anterior) mira solo cerca. */
  const buscar = (x, z, pista) => {
    mej.d2 = Infinity;
    if (Number.isFinite(pista)) {
      const i0 = clamp(Math.floor(pista / PASO), 0, m - 1);
      const lo = Math.max(0, i0 - 30), hi = Math.min(m - 1, i0 + 30);
      for (let i = lo; i <= hi; i++) evaluar(i, x, z);
      const alBorde = (mej.i <= lo + 1 && lo > 0) || (mej.i >= hi - 1 && hi < m - 1); // si lo mejor está en el borde de la ventana, puede haber algo mejor fuera
      if (mej.d2 <= 2500 && !alBorde) return mej;
      mej.d2 = Infinity;
    }
    const ix = Math.floor((x - limites.x0) / CELDA), iz = Math.floor((z - limites.z0) / CELDA);
    for (let r = 0; r <= 3; r++) {
      for (let a = ix - r; a <= ix + r; a++) for (let b = iz - r; b <= iz + r; b++) {
        if (r > 0 && Math.abs(a - ix) !== r && Math.abs(b - iz) !== r) continue;
        const l = rej.get(clave(a, b));
        if (l) for (let q = 0; q < l.length; q++) evaluar(l[q], x, z);
      }
      if (mej.d2 <= r * CELDA * r * CELDA) return mej;
    }
    mej.d2 = Infinity;
    for (let i = 0; i < m; i++) evaluar(i, x, z);
    return mej;
  };
  const proyectar = (x, z, pista) => {
    x = num(x, 0); z = num(z, 0);
    buscar(x, z, pista);
    const i = mej.i, t = mej.t, h = T[i] + (T[i + 1] - T[i]) * t, d = Math.sqrt(mej.d2);
    return { s: i * PASO + t * lenSeg(i), lado: mej.ex * mej.rx + mej.ez * mej.rz >= 0 ? d : -d, tx: -Math.sin(h), tz: -Math.cos(h) };
  };
  const superficie = (x, z) => {
    buscar(num(x, 0), num(z, 0));
    if (mej.d2 <= CARRIL * CARRIL) return 'asfalto';
    if (mej.d2 <= ORILLA * ORILLA) return 'acotamiento';
    if (apartaderos.length || tunel) { // el andén del túnel y el piso de los miradores y del parador también son camino
      const sP = mej.i * PASO + mej.t * lenSeg(mej.i), der = mej.ex * mej.rx + mej.ez * mej.rz >= 0, d = Math.sqrt(mej.d2);
      if (enTunel(sP) && d <= TUNEL_ANCHO) return 'acotamiento';
      if (der && enApartadero(sP) && d <= ORILLA + MIRADOR_ANCHO) return 'acotamiento';
    }
    return 'tierra';
  };
  /** Distancia al camino (m), distancia por el camino `s` y lado, sin crear objetos. */
  const cerca = (x, z) => {
    buscar(x, z);
    const d = Math.sqrt(mej.d2);
    return { s: mej.i * PASO + mej.t * lenSeg(mej.i), dist: d, lado: mej.ex * mej.rx + mej.ez * mej.rz >= 0 ? d : -d };
  };

  const tramos = malecon ? [{ s0: 0, s1: largo, limite: LIM_MALECON }]
    : dunas ? fijarTramo(tramosDe(K, m, largo, sc, false), zonaDunas.s0, zonaDunas.s1, LIM_DUNAS) : tramosDe(K, m, largo, sc, sierra);
  const sal = lateral(25, X_CARRIL);
  const salida = { x: sal.x, z: sal.z, rumbo: sal.rumbo };
  const sArco = largo - 90;                                   // el arco de bienvenida
  const meta = { s: largo - 60 };
  const mezclaBio = (s) => suavizar((s - (largo / 2 - 150)) / 300);

  // ---------------------------------------------------------------------------------- estado de lo que se va construyendo
  const cajas = [];
  const lamparas = []; // [x, y, z, ySuelo] de cada lámpara: de noche se encienden (SPEC-manejo-hora-clima)
  const piramides = []; // zona arqueológica: centro, medio lado de la base y alto de cada pirámide (para la QA y la cámara)
  const paradas = []; // dónde orillarse a comer o a mirar (SPEC-manejo-paradas): miradores, el puesto del parador y los del malecón
  const caja2 = (x, z, r) => cajas.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r });
  const senales = [];
  const rngD = crearRng(sem ^ 0x5bd1e995);

  // ---------------------------------------------------------------------------------- cintas sobre el camino
  /** Muestras de s entre s0 y s1 (cada 5 m más los extremos). */
  const muestras = (s0, s1) => {
    const out = [s0];
    for (let q = Math.floor(s0 / PASO) + 1; q * PASO < s1 - 1e-6; q++) out.push(q * PASO);
    out.push(s1);
    return out;
  };
  /** Franja entre los laterales a y b (a < b) de s0 a s1, a la altura y; `col(s)` da el color de cada muestra. */
  const cinta = (B, a, b, y, s0, s1, col) => {
    if (!(s1 - s0 > 1e-6)) return;
    const ms = muestras(s0, s1), base = B.n;
    for (let q = 0; q < ms.length; q++) {
      const s = ms[q], p = puntoEn(s), d = derecha(p.rumbo), c = typeof col === 'function' ? col(s) : col;
      B._v(p.x + d[0] * a, y, p.z + d[1] * a, 0, 1, 0, c);
      B._v(p.x + d[0] * b, y, p.z + d[1] * b, 0, 1, 0, c);
    }
    for (let q = 0; q + 1 < ms.length; q++) {
      const a0 = base + 2 * q, b0 = a0 + 1, a1 = a0 + 2, b1 = a0 + 3;
      B.idx.push(a0, b0, a1, b0, b1, a1);
    }
  };

  // ---------------------------------------------------------------------------------- malla: carretera
  const construirCarretera = () => {
    const B = new Cons(), ruido = crearRuido(sem + 11);
    const enConcreto = (s) => !malecon && s > sc - 14 && s < sc + 14;
    const asf = (s) => (enConcreto(s) ? C.concreto : mul(C.asfalto, 0.93 + 0.14 * ruido(s, 3, 22)));
    const tierraBorde = (s) => { const w = mezclaBio(s); return mezcla(mezcla(PAL[paisaje[0]].suelo, PAL[paisaje[1]].suelo, w), H('#8a7355'), 0.4); };
    for (const [s0, s1] of malecon ? [] : tunel ? [[0, tunel.s0], [tunel.s1, largo]] : [[0, largo]]) { // dentro del túnel no hay tierra a la orilla
      cinta(B, -ORILLA - 2.2, -ORILLA, 0.008, s0, s1, tierraBorde);
      cinta(B, ORILLA, ORILLA + 2.2, 0.008, s0, s1, tierraBorde);
    }
    cinta(B, -ORILLA, -CARRIL, 0.012, 0, largo, (s) => (enConcreto(s) ? mul(C.concreto, 0.9) : mul(C.acot, 0.94 + 0.1 * ruido(s, 9, 18))));
    cinta(B, CARRIL, ORILLA, 0.012, 0, largo, (s) => (enConcreto(s) ? mul(C.concreto, 0.9) : mul(C.acot, 0.94 + 0.1 * ruido(s, 5, 18))));
    cinta(B, -CARRIL, 0, 0.016, 0, largo, asf);
    cinta(B, 0, CARRIL, 0.016, 0, largo, (s) => mul(asf(s), 0.97));
    // línea blanca de la orilla
    for (const sg of [-1, 1]) cinta(B, sg * CARRIL - 0.07 + (sg > 0 ? -0.07 : 0.07), sg * CARRIL + 0.07 + (sg > 0 ? -0.07 : 0.07), 0.024, 0, largo, C.blanco);
    // doble raya amarilla: continua en curvas y cerca de la caseta, discontinua en las rectas
    const continua = (s) => Math.abs(K[Math.min(m - 1, Math.floor(s / PASO))]) > 1 / 1500 || (!malecon && s > sc - 250 && s < sc + 60) || enCruce(s, 28);
    for (const a of [-0.235, 0.105]) {
      let s = 0;
      while (s < largo) {
        if (continua(s)) {
          let e = s; while (e < largo && continua(e)) e = Math.min(largo, e + PASO);
          cinta(B, a, a + 0.13, 0.026, s, e, C.amarillo); s = e;
        } else {
          const e = Math.min(largo, s + 3.5);
          cinta(B, a, a + 0.13, 0.026, s, e, C.amarillo); s += 10.5;
        }
      }
    }
    if (apartaderos.length) {
      const grava = H(dunas ? '#c9b48f' : ruinas ? '#9a8f7c' : '#b3aa98'); // en la zona, tierra apisonada más oscura: se ven las rayas de los cajones
      for (const mi of apartaderos) { // el piso del mirador o del parador, con su entrada y su salida en diagonal
        const y = 0.011, A = ORILLA + MIRADOR_ANCHO, P3 = (sP, l) => { const q = lateral(sP, l); return [q.x, y, q.z]; };
        cinta(B, ORILLA, A, y, mi.s0, mi.s1, (sP) => mul(grava, 0.94 + 0.1 * ruido(sP, 13, 9)));
        B.poli([P3(mi.s0 - 14, ORILLA), P3(mi.s0, ORILLA), P3(mi.s0, A)], [0, 1, 0], grava);
        B.poli([P3(mi.s1, ORILLA), P3(mi.s1 + 14, ORILLA), P3(mi.s1, A)], [0, 1, 0], grava);
      }
    }
    if (dunas) { // la arena que el viento sube al camino: el acotamiento cubierto y lenguas de arena que entran a los carriles
      const arena = H('#dcc08f'), rA = crearRng(sem ^ 0x51a7e);
      for (const sg of [-1, 1]) cinta(B, sg > 0 ? CARRIL + 0.2 : -ORILLA, sg > 0 ? ORILLA : -CARRIL - 0.2, 0.03, zonaDunas.s0, zonaDunas.s1, (sP) => mul(arena, 0.93 + 0.1 * ruido(sP, 7, 5)));
      for (let sP = zonaDunas.s0 + 12; sP < zonaDunas.s1 - 16;) {
        const sg = rA() < 0.5 ? -1 : 1, w = 1.2 + rA() * 3.4, l = 5 + rA() * 9;
        cinta(B, sg > 0 ? CARRIL + 0.2 - w : -CARRIL - 0.2, sg > 0 ? CARRIL + 0.2 : -CARRIL - 0.2 + w, 0.032, sP, sP + l, (q) => mul(arena, 0.9 + 0.14 * ruido(q, 3, 11)));
        sP += l + 10 + rA() * 18;
      }
    }
    if (malecon) { // el paseo del malecón (hacia el mar) y la banqueta de enfrente, más altos que la calle y con su guarnición
      const piso = H('#e8dcc2'), junta = H('#cbb994'), cenefa = H('#c4653f'), guar = H('#e9e5dc'), banq = H('#cfc9bc'), y = 0.16;
      cinta(B, ORILLA + 0.3, ORILLA + PASEO, y, 0, largo, (sP) => mul(piso, 0.95 + 0.08 * ruido(sP, 21, 14)));
      cinta(B, ORILLA + 3.3, ORILLA + 3.9, y + 0.004, 0, largo, cenefa);                    // la cenefa de barro a lo largo del paseo
      for (let sP = 2; sP < largo - 1; sP += 4) cinta(B, ORILLA + 0.3, ORILLA + PASEO, y + 0.003, sP, sP + 0.12, junta); // juntas del piso
      cinta(B, -ORILLA - 4.5, -ORILLA - 0.3, y, 0, largo, (sP) => mul(banq, 0.95 + 0.08 * ruido(sP, 17, 12)));
      for (const sg of [-1, 1]) {
        cinta(B, sg > 0 ? ORILLA : -ORILLA - 0.3, sg > 0 ? ORILLA + 0.3 : -ORILLA, y + 0.002, 0, largo, guar);
        tiraS(B, sg * ORILLA, 0.012, sg * ORILLA, y + 0.002, 0, largo, mul(guar, 0.85), sg);
      }
      for (const c of cruces) for (let a = -ORILLA + 0.35; a < ORILLA - 0.5; a += 1.1) cinta(B, a, a + 0.55, 0.03, c - 2, c + 2, C.blanco); // cebra
    }
    if (sierra) {
      const anden = H('#9a968c'); // andenes del túnel (banqueta angosta junto a cada muro)
      cinta(B, -TUNEL_ANCHO - 0.4, -ORILLA, 0.03, tunel.s0, tunel.s1, anden);
      cinta(B, ORILLA, TUNEL_ANCHO + 0.4, 0.03, tunel.s0, tunel.s1, anden);
    }
    return B.malla();
  };

  // ---------------------------------------------------------------------------------- malla: suelo (terreno, cerros)
  const construirSuelo = () => {
    const B = new Cons(), ruido = crearRuido(sem + 3), ruido2 = crearRuido(sem + 4), rng = crearRng(sem ^ 0x1234567);
    const marg = 600;
    const x0 = limites.x0 - marg, z0 = limites.z0 - marg, W = limites.x1 - limites.x0 + 2 * marg, Hh = limites.z1 - limites.z0 + 2 * marg;
    let cel = 30; while ((W / cel + 1) * (Hh / cel + 1) > 30000) cel += 20;
    const nx = Math.ceil(W / cel), nz = Math.ceil(Hh / cel);
    // puntos del trazo cada 50 m (búsqueda gruesa para el color: no hace falta precisión)
    const gruesos = [];
    for (let i = 0; i <= m; i += 10) gruesos.push([X[i], Z[i], sI(i)]);
    const pa = PAL[paisaje[0]], pb = PAL[paisaje[1]], arena = H('#e3cf9d');
    const colorEn = (x, z) => {
      let d2 = Infinity, sN = 0;
      for (let q = 0; q < gruesos.length; q++) { const g = gruesos[q], dx = x - g[0], dz = z - g[1], t = dx * dx + dz * dz; if (t < d2) { d2 = t; sN = g[2]; } }
      const w = mezclaBio(sN);
      let c = lm(lm(pa.suelo, pb.suelo, w), lm(pa.suelo2, pb.suelo2, w), clamp(ruido(x, z, 120) * 1.5 - 0.25, 0, 1));
      c = lm(c, lm(pa.hierba, pb.hierba, w), clamp((ruido2(x, z, 75) - 0.52) * 3, 0, 1) * 0.6);   // manchones de pasto
      c = mul(c, 0.86 + 0.28 * ruido2(x + 500, z - 300, 42));
      const ls = Math.sqrt(d2);
      if (costa && sN >= costaS0) { // arena junto al mar: del lado de la costa (en la segunda mitad; en el malecón, todo el camino)
        const p = puntoEn(sN), dd = derecha(p.rumbo), lado = (x - p.x) * dd[0] + (z - p.z) * dd[1];
        if (malecon) c = lado > 0 ? lm(c, arena, clamp((ls - 12) / 3, 0, 1)) : lm(c, H('#b9b2a4'), clamp((44 - ls) / 10, 0, 1)); // del otro lado, la ciudad
        else if (costa === 'der' ? lado > 0 : lado < 0) c = lm(c, arena, clamp((ls - 25) / 55, 0, 1) * suavizar((sN - largo * 0.5) / 250));
      }
      return ls > 250 ? mul(c, 1 - 0.08 * clamp((ls - 250) / 500, 0, 1)) : c;
    };
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * cel, z = z0 + j * cel; B._v(x, 0, z, 0, 1, 0, colorEn(x, z)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v00 = j * (nx + 1) + i, v10 = v00 + 1, v01 = v00 + nx + 1, v11 = v01 + 1;
      B.idx.push(v00, v01, v10, v10, v01, v11);
    }
    // montañas lejanas: siempre a más de 250 m del trazo
    const partes = [B.malla()];
    const nMont = 18;
    for (let q = 0, hechos = 0; q < 160 && hechos < nMont; q++) {
      const s = -200 + rng() * (largo + 400), sg = rng() < 0.5 ? -1 : 1, rad = 110 + rng() * 180;
      const sd = clamp(s, 0, largo), dd = 250 + rad * 1.6 + rng() * 180, p = lateral(sd, sg * dd); // la base llega a ~1,5 radios
      if (costa && ((costa === 'der' && sg > 0) || (costa === 'izq' && sg < 0)) && s > costaS0 - largo * 0.08) continue;
      if (cerca(p.x, p.z).dist < 250 + rad * 1.6) continue;
      if (p.x < x0 + rad * 1.2 || p.x > x0 + W - rad * 1.2 || p.z < z0 + rad * 1.2 || p.z > z0 + Hh - rad * 1.2) continue;
      const w = mezclaBio(sd), pal = mezcla(PAL[paisaje[0]].monte, PAL[paisaje[1]].monte, w);
      const lejos = clamp((dd - 300) / 500, 0, 1), c = mezcla(variar(pal, rng, 0.08), H('#b6c3d4'), 0.1 + 0.25 * lejos);
      const alto = rad * (sierra ? 0.75 + rng() * 0.5 : 0.4 + rng() * 0.45), nieve = paisaje.includes('bosque') && alto > 150 && rng() < 0.3 ? 0.78 : undefined;
      partes.push(transformar(montana(rad, alto, c, { semilla: 1 + Math.floor(rng() * 1e6), lados: 14, anillos: 4, nieve }), m4.componer({ t: [p.x, -1.5, p.z], ry: rng() * TAU })));
      hechos++;
    }
    if (sierra) { // el túnel cruza la falda de una montaña: dos cerros altos a cada lado (su base no llega al camino)
      for (const f of [0.25, 0.75]) for (const sg of [-1, 1]) {
        const rad = 24, p = lateral(tunel.s0 + f * (tunel.s1 - tunel.s0), sg * (TUNEL_ANCHO + 14 + 1.5 * rad));
        partes.push(transformar(montana(rad, 52 + rng() * 14, mezcla(H('#56704b'), H('#7d8a8f'), 0.25 + rng() * 0.2), { semilla: 1 + Math.floor(rng() * 1e6), lados: 12, anillos: 4 }), m4.componer({ t: [p.x, -1, p.z], ry: rng() * TAU })));
      }
    }
    if (sierra) { // cerros de pinos y roca pegados al camino (la vista de los miradores queda abierta)
      for (let q = 0, hechos = 0; q < 500 && hechos < 36; q++) {
        const sP = rng() * largo, sg = rng() < 0.5 ? -1 : 1, rad = 28 + rng() * 42, alto = rad * (0.9 + rng() * 0.8);
        if ((sg > 0 && enMirador(sP, 110)) || sP > largo - 380) continue;
        const dd = 1.55 * rad + 20 + rng() * 50, p = lateral(sP, sg * dd);
        if (cerca(p.x, p.z).dist < 1.5 * rad + 18) continue;
        const c = mezcla(variar(H('#4f6b45'), rng, 0.1), H('#7d8a8f'), rng() * 0.35);
        partes.push(transformar(montana(rad, alto, c, { semilla: 1 + Math.floor(rng() * 1e6), lados: 12, anillos: 4 }), m4.componer({ t: [p.x, -1, p.z], ry: rng() * TAU })));
        hechos++;
      }
    }
    if (dunas) { // dunas de arena: lomas bajas y alargadas, juntas en la zona de dunas y sueltas en el resto (frente al parador no hay)
      for (let q = 0, hechos = 0; q < 700 && hechos < 48; q++) {
        const enZona = q % 3 !== 0, sP = enZona ? zonaDunas.s0 - 120 + rng() * (zonaDunas.s1 - zonaDunas.s0 + 240) : rng() * largo;
        const sg = rng() < 0.5 ? -1 : 1, rad = 20 + rng() * 38, alto = rad * (0.2 + rng() * 0.14);
        if ((sg > 0 && enApartadero(sP, 90)) || sP > largo - 380 || Math.abs(sP - sc) < 140) continue;
        const dd = 1.85 * rad + 14 + rng() * (enZona ? 30 : 170), p = lateral(sP, sg * dd);
        if (cerca(p.x, p.z).dist < 1.8 * rad + 12) continue;
        const c = variar(H('#e0c28c'), rng, 0.05);
        partes.push(transformar(montana(rad, alto, c, { semilla: 1 + Math.floor(rng() * 1e6), lados: 16, anillos: 5 }), m4.componer({ t: [p.x, -0.4, p.z], ry: rng() * TAU, e: [1.75, 1, 0.8] })));
        hechos++;
      }
    }
    return unir(partes);
  };

  // ---------------------------------------------------------------------------------- malla: mar
  const construirMar = () => {
    if (!costa) return null;
    const sg = costa === 'der' ? 1 : -1, C0 = 24, B = new Cons(), vistos = new Set();
    // en el malecón, la orilla del agua es una franja que sigue el camino (abajo) y la rejilla empieza debajo de ella
    const d0 = malecon ? marD0 + 50 - C0 : 90;
    const zonaAgua = (x, z) => {
      const c = cerca(x, z);
      return c.dist >= d0 && sg * c.lado > 0 && (malecon || (c.s >= largo * 0.5 - 60 && c.s <= largo - 30)) && c.dist <= 900;
    };
    const centros = [];
    const probar = (cx, cz) => {
      let bien = true;
      for (const [ex, ez] of [[0.5, 0.5], [-0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]]) if (!zonaAgua(cx + ex * C0, cz + ez * C0)) { bien = false; break; }
      if (bien) centros.push([cx, cz]);
    };
    if (malecon) { // todo el rededor del camino (también frente a la punta, donde está el faro)
      for (let ix = Math.floor((limites.x0 - 900) / C0); ix <= Math.ceil((limites.x1 + 900) / C0); ix++) for (let iz = Math.floor((limites.z0 - 900) / C0); iz <= Math.ceil((limites.z1 + 900) / C0); iz++) probar((ix + 0.5) * C0, (iz + 0.5) * C0);
    } else {
      for (let s = largo * 0.5 - 60; s <= largo - 30; s += C0) for (let d = 90; d <= 900; d += C0) {
        const p = lateral(s, sg * d), ix = Math.floor(p.x / C0), iz = Math.floor(p.z / C0), k = ix * 100003 + iz;
        if (vistos.has(k)) continue;
        vistos.add(k);
        probar((ix + 0.5) * C0, (iz + 0.5) * C0);
      }
    }
    for (const [cx, cz] of centros) {
      const c = cerca(cx, cz), prof = clamp((c.dist - marD0) / 500, 0, 1);
      const col = mezcla(mezcla(H('#5cc2c4'), H('#1f86ad'), prof), H('#176b94'), clamp((c.dist - 500) / 400, 0, 1));
      B.suelo(cx - C0 / 2, cz - C0 / 2, cx + C0 / 2, cz + C0 / 2, 0.2, col);
    }
    if (malecon) { // la orilla: arena mojada, espuma y el agua bajita y clara, siguiendo la curva del camino
      cinta(B, marD0 - 4, marD0 - 0.6, 0.02, 0, largo, H('#cbb487'));
      cinta(B, marD0 - 0.8, marD0 + 0.8, 0.215, 0, largo, H('#eef6f1'));
      cinta(B, marD0 + 0.6, marD0 + 18, 0.21, 0, largo, H('#7fd3c9'));
      cinta(B, marD0 + 18, marD0 + 50, 0.21, 0, largo, mezcla(H('#7fd3c9'), H('#5cc2c4'), 0.6));
    }
    return B.malla();
  };

  // ---------------------------------------------------------------------------------- malla: paisaje
  const construirPaisaje = (factor, protos) => {
    const B = new Cons(), rng = crearRng(sem ^ 0x2545f491), cajasP = [];
    const rocaDe = (b) => (b === 'desierto' ? 'rocaOcre' : b === 'agave' ? 'rocaRoja' : b === 'matorral' || b === 'valle' ? 'rocaOcre' : 'rocaGris');
    const ocupado = (tope) => B.n >= tope;
    const enCostaMar = (c) => costa && (costa === 'der' ? c.lado > 0 : c.lado < 0) && c.s > costaS0 - 100 && c.dist > (malecon ? ORILLA : 70);
    const entrada = (c) => c.s > largo - 330 && c.dist < 40;
    /** Sierra: lo que queda libre (el cerro del túnel, el piso del mirador y la vista enfrente de él). */
    const reservado = (c, arbol) => (ruinas && ((c.s > largo - 175 && c.dist < 150) || (c.lado > 0 && enApartadero(c.s, arbol ? 30 : 2) && c.dist < ORILLA + MIRADOR_ANCHO + 8))) || (malecon && c.lado < 0 && c.dist < 40) || (dunas && enDunas(c.s, 40) && c.dist < 160) || (dunas && c.lado > 0 && enApartadero(c.s, arbol ? 30 : 2) && c.dist < ORILLA + MIRADOR_ANCHO + 8) || sierra && ((enTunel(c.s, 16) && c.dist < TUNEL_ANCHO + 34) || (c.lado > 0 && enMirador(c.s, arbol ? 55 : 2) && c.dist < (arbol ? 150 : ORILLA + MIRADOR_ANCHO + 2)));
    const tinte = () => { const t = 0.88 + rng() * 0.22; return [t * (1 + (rng() - 0.5) * 0.08), t, t * (1 + (rng() - 0.5) * -0.08)]; };
    const sitio = (def, x, z, c) => {
      const [nombre, , e0, e1, solido] = def, b = c.bio;
      const clave = nombre === 'roca' ? rocaDe(b) : nombre === 'arbusto' ? 'arbusto_' + b : nombre;
      const pool = protos[clave];
      const P = pool[Math.floor(rng() * pool.length)], e = e0 + rng() * (e1 - e0);
      const xs = e * (0.9 + rng() * 0.2), ys = e * (0.88 + rng() * 0.24);
      if (c.dist < LIBRE + 0.4 + P.r * xs) return false;
      if (B.n + P.n > TOPE_VERTICES) return false;
      B.inst(P, x, 0, z, rng() * TAU, xs, ys, xs, tinte());
      if (solido && c.dist < 40) { const r = Math.max(0.3, 0.32 * xs); cajasP.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r }); }
      return true;
    };
    const elegir = (b) => {
      const lista = PLANTAS[b]; let t = rng(), a = 0;
      for (const d of lista) { a += d[1]; if (t <= a) return d; }
      return lista[lista.length - 1];
    };

    // 1. hileras y campos (agave y milpa) a los lados del camino
    campos(B, factor, protos, rng, cinta);

    // 2. plantas sueltas y grupos
    const nGrandes = Math.round((largo / 1000) * ((DENSIDAD[paisaje[0]] + DENSIDAD[paisaje[1]]) / 2) * factor * (sierra ? 1.7 : 1));
    for (let q = 0; q < nGrandes && !ocupado(TOPE_GRANDES); q++) {
      const s = rng() * largo, sg = rng() < 0.5 ? -1 : 1, u = rng(), d = 13.5 + Math.pow(u, 2.6) * 110;
      const grupo = u > 0.2 && rng() < 0.33 ? 2 + Math.floor(rng() * 4) : 1;
      const cx = lateral(s, sg * d);
      for (let g = 0; g < grupo; g++) {
        const a = rng() * TAU, r = g ? 2.5 + rng() * 5 : 0, x = cx.x + Math.cos(a) * r, z = cx.z + Math.sin(a) * r;
        const c = cerca(x, z);
        if (c.dist < LIBRE + 0.5 || enCostaMar(c) || entrada(c) || reservado(c, true) || Math.abs(c.s - sc) < 30 && c.dist < 22) continue;
        c.bio = rng() < mezclaBio(c.s) ? paisaje[1] : paisaje[0];
        sitio(elegir(c.bio), x, z, c);
      }
    }
    // 3. mechones de pasto, más cerca del camino
    const nMech = Math.round((largo / 1000) * MECHONES * 2 * factor);
    for (let q = 0; q < nMech && !ocupado(TOPE_MECHONES); q++) {
      const s = rng() * largo, sg = rng() < 0.5 ? -1 : 1, d = 12.8 + Math.pow(rng(), 2.2) * 50, p = lateral(s, sg * d);
      const c = cerca(p.x, p.z);
      if (enCostaMar(c) || entrada(c) || reservado(c, false)) continue;
      const bio = rng() < mezclaBio(c.s) ? paisaje[1] : paisaje[0], pool = protos['mata_' + bio], P = pool[Math.floor(rng() * pool.length)], e = 0.8 + rng() * 1.1;
      if (c.dist < LIBRE + 0.4 + P.r * e) continue;
      if (B.n + P.n > TOPE_VERTICES) break;
      B.inst(P, p.x, 0, p.z, rng() * TAU, e, e * (0.8 + rng() * 0.5), e, tinte());
    }
    // 4. cercas de alambre en tramos
    for (const sg of sierra || malecon ? [] : [-1, 1]) {
      let s = 60 + rng() * 300;
      while (s < largo - 520 && !ocupado(TOPE_VERTICES - 4000)) {
        if (rng() < 0.32) {
          const len = 90 + rng() * 170, e = Math.min(s + len, largo - 360);
          if (!(Math.abs(s - sc) < 170 || Math.abs(e - sc) < 170 || (s < sc && e > sc))) cerco(B, sg * 12.8, s, e, rng);
          s += len + 150 + rng() * 300;
        } else s += 220;
      }
    }
    return { malla: B.malla(), cajas: cajasP };
  };

  /** Cercas de alambre: postes cada 8 m y tres hilos entre ellos (a `lado` m del centro, de s0 a s1). */
  function cerco(B, lado, s0, s1, rng) {
    const madera = H('#6a4c34'), alambre = H('#b9bcc2');
    const pts = [];
    for (let s = s0; s <= s1; s += 8) pts.push(lateral(s, lado));
    for (const p of pts) { const c = cerca(p.x, p.z); if (c.dist < LIBRE + 0.3) return; }
    for (const p of pts) tubo(B, [p.x, 0, p.z], [p.x, 1.3 + (rng() - 0.5) * 0.12, p.z], 0.07, 0.06, 4, oscurecer(madera, 0.1), madera);
    for (let q = 0; q + 1 < pts.length; q++) {
      for (const y of [0.7, 1.2]) {
        const a = pts[q], b = pts[q + 1], hg = 0.035;
        const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
        B.doble([[a.x, y - hg, a.z], [b.x, y - hg, b.z], [b.x, y + hg, b.z], [a.x, y + hg, a.z]], [nx, 0, nz], alambre);
      }
    }
  }

  /** Campos de agave (hileras con tierra rojiza) y de milpa (surcos) en las zonas que les toca. */
  function campos(B, factor, protos, rng) {
    const ruido = crearRuido(sem + 21);
    let s = 90 + rng() * 100, presupuesto = (9000 * largo) / 1000 * factor + 4000; // vértices que pueden gastar las plantas de los campos
    while (s < largo - 420) {
      const bio = rng() < mezclaBio(s) ? paisaje[1] : paisaje[0];
      const len = 110 + rng() * 110;
      const sg = rng() < 0.5 ? -1 : 1, d0 = 14.5 + rng() * 7, ancho = (bio === 'agave' ? 34 : 38) + rng() * 28;
      const s0 = s, s1 = Math.min(s + len, largo - 360);
      const en = costa && (costa === 'der' ? sg > 0 : sg < 0) && s1 > costaS0;
      if ((bio === 'agave' || bio === 'valle') && rng() < (bio === 'agave' ? 0.85 : ruinas ? 0.95 : 0.7) && Math.abs((s0 + s1) / 2 - sc) > 170 && !en && s1 - s0 > 60 && presupuesto > 0) {
        const sueloC = bio === 'agave' ? H('#a85a3a') : H('#6b4a30'), a = sg > 0 ? d0 - 1.2 : -(d0 + ancho), b = sg > 0 ? d0 + ancho : -(d0 - 1.2);
        cinta(B, a, b, 0.06, s0, s1, (ss) => mul(sueloC, 0.92 + 0.16 * ruido(ss, sg * 7, 14)));
        const sep = bio === 'agave' ? 4.2 : 2.3, filas = Math.max(1, Math.floor(ancho / sep));
        for (let j = 0; j < filas; j++) {
          const dj = d0 + (j + 0.5) * sep, lado = sg * dj;
          if (bio === 'agave') {
            cinta(B, lado - 0.5, lado + 0.5, 0.065, s0, s1, mul(sueloC, 0.7));
            const cerrada = j < 6, paso = (cerrada ? 3.2 : 6.4) / Math.sqrt(factor), off = (j % 2) * paso / 2;
            for (let ss = s0 + 2 + off; ss < s1 - 2 && presupuesto > 0; ss += paso) {
              const p = lateral(ss, lado), c = cerca(p.x, p.z);
              if (c.dist < dj - 3 || c.dist < LIBRE + 2) continue;
              const pool = cerrada && j < 3 ? protos.agave : protos.agaveL, P = pool[Math.floor(rng() * pool.length)], e = 0.85 + rng() * 0.3;
              if (B.n + P.n > TOPE_VERTICES - 4000) return;
              const t = 0.9 + rng() * 0.16;
              B.inst(P, p.x + (rng() - 0.5) * 0.4, 0.04, p.z + (rng() - 0.5) * 0.4, rng() * TAU, e, e, e, [t, t, t]);
              presupuesto -= P.n;
            }
          } else {
            const paso = 8;
            for (let ss = s0; ss + paso <= s1 + 1e-6 && presupuesto > 0; ss += paso) {
              const pa = lateral(ss, lado), pb = lateral(ss + paso, lado), c = cerca(pa.x, pa.z);
              if (c.dist < dj - 3 || c.dist < LIBRE + 2) continue;
              if (B.n > TOPE_VERTICES - 4000) return;
              const da = derecha(pa.rumbo), db = derecha(pb.rumbo), hh = 1.1 + rng() * 0.45, base = mezcla(H('#4f8a3a'), H('#6aa046'), rng()), tope = mezcla(H('#8fbf55'), H('#d7c36a'), rng() < 0.2 ? 0.7 : rng() * 0.25);
              const L0 = [pa.x - da[0] * 0.55, 0.05, pa.z - da[1] * 0.55], R0 = [pa.x + da[0] * 0.55, 0.05, pa.z + da[1] * 0.55], T0 = [pa.x, 0.05 + hh, pa.z];
              const L1 = [pb.x - db[0] * 0.55, 0.05, pb.z - db[1] * 0.55], R1 = [pb.x + db[0] * 0.55, 0.05, pb.z + db[1] * 0.55], T1 = [pb.x, 0.05 + hh * (0.95 + rng() * 0.1), pb.z];
              B.poliC([L0, T0, T1, L1], [-da[0], 0.8, -da[1]], [base, tope, tope, base]);
              B.poliC([R0, R1, T1, T0], [da[0], 0.8, da[1]], [base, base, tope, tope]);
              presupuesto -= 8;
            }
          }
        }
        s += len + 60 + rng() * 140;
      } else s += len * 0.6 + 50;
    }
  }

  // ---------------------------------------------------------------------------------- malla: detalles (señales, caseta, arco, casas, postes)
  const letreros = [];
  const mkTexto = (es, en) => ({ es, en });
  const kmFaltan = (s) => Math.max(0, Math.round(km * (largo - s) / largo));
  const sKm = [300, Math.round(largo / 2)];            // donde hay letrero verde con los km que faltan
  for (const s of sKm) letreros.push({ s, sentido: 1, texto: mkTexto(`${destino.nombre.es} ${kmFaltan(s)} km`, `${destino.nombre.en} ${kmFaltan(s)} km`) });
  if (!malecon) letreros.push({ s: Math.max(40, sc - 250), sentido: 1, texto: mkTexto('Caseta a 1 km', 'Toll booth in 1 km') });
  letreros.push({ s: sArco, sentido: 1, texto: mkTexto(`Bienvenidos a ${destino.nombre.es}`, `Welcome to ${destino.nombre.en}`) });
  if (sierra) {
    for (const mi of miradores) letreros.push({ s: mi.s0 - 200, sentido: 1, texto: mkTexto('Mirador a 200 m: puedes orillarte a ver la sierra', 'Lookout in 200 m: you can pull over to see the mountains') });
    letreros.push({ s: tunel.s0 - 150, sentido: 1, texto: mkTexto('Túnel a 150 m: maneja con calma', 'Tunnel in 150 m: drive calmly') });
  }
  if (dunas) {
    for (const pa of paradores) letreros.push({ s: pa.s0 - 300, sentido: 1, texto: mkTexto('Parador a 300 m: descansa y toma agua', 'Rest stop in 300 m: take a break and drink water') });
    letreros.push({ s: zonaDunas.s0 - 220, sentido: 1, texto: mkTexto('Zona de dunas: arena en el camino, baja a 50', 'Dunes ahead: sand on the road, slow to 50') });
  }
  if (ruinas) {
    letreros.push({ s: estacion.s0 - 320, sentido: 1, texto: mkTexto('Zona arqueológica a 300 m: estaciónate a la derecha', 'Ancient ruins in 300 m: park on the right') });
  }
  if (malecon) {
    letreros.push({ s: 60, sentido: 1, texto: mkTexto('Malecón: 40 km/h y paso a los peatones', 'Seafront: 40 km/h, people cross here') });
    letreros.push({ s: cruces[0] - 110, sentido: 1, texto: mkTexto('Cruce peatonal con tope: baja despacito y cede el paso', 'Crosswalk with a speed bump: slow down and let people cross') });
    letreros.push({ s: sMuelle - 200, sentido: 1, texto: mkTexto('Muelle a 200 m: mira las lanchas', 'Pier in 200 m: look at the boats') });
  }
  letreros.sort((a, b) => a.s - b.s);

  const topes = [];
  const caseta = malecon ? null : (() => {
    const p = puntoEn(sc), d = derecha(p.rumbo);
    const pluma = (sentido) => {
      const q = lateral(sc, 0.65 * sentido);
      return { x: q.x, y: 1.05, z: q.z, rumbo: sentido > 0 ? p.rumbo : p.rumbo + Math.PI, largo: 2.6, sentido };
    };
    void d;
    return { s: sc, x: p.x, z: p.z, rumbo: p.rumbo, plumas: [pluma(1), pluma(-1)] };
  })();

  // señales: velocidad al inicio de cada tramo, curva antes de las curvas, caseta, distancia
  const lado7 = 7.4;
  const ponSenal = (tipo, s, sentido, valor) => {
    if (sierra && enTunel(s, 8)) s = sentido > 0 ? tunel.s0 - 12 : tunel.s1 + 12; // dentro del túnel no caben señales
    if (sentido > 0) { const mi = apartaderos.find((x) => s > x.s0 - 16 && s < x.s1 + 16); if (mi) s = mi.s0 - 20; } // ni en el mirador o el parador
    const q = lateral(clamp(s, 0, largo), lado7 * sentido);
    const rumbo = sentido > 0 ? q.rumbo + Math.PI : q.rumbo;
    const sg = { tipo, s: Math.round(s * 10) / 10, x: q.x, z: q.z, rumbo, sentido };
    if (valor !== undefined) sg.valor = valor;
    senales.push(sg);
    return sg;
  };
  ponSenal('velocidad', 40, 1, tramos.find((t) => 40 >= t.s0 && 40 < t.s1).limite);
  for (let q = 0; q < tramos.length; q++) {
    const t = tramos[q];
    if (q > 0 && t.s0 > 60 && t.limite !== 20) ponSenal('velocidad', t.s0 + 8, 1, t.limite);
    if (q > 0 && t.limite === 20) ponSenal('velocidad', t.s0 + 8, 1, 20);
    if (t.limite !== 20 && t.s1 < largo - 60) ponSenal('velocidad', t.s1 - 8, -1, t.limite);
    if (t.limite === (sierra ? 40 : 60)) { // la curva: hacia dónde gira (κ > 0 es a la izquierda)
      let suma = 0;
      for (let i = Math.floor(t.s0 / PASO); i < Math.min(m, Math.ceil(t.s1 / PASO)); i++) suma += K[i];
      const antes = sierra ? 45 : 110;
      if (Math.abs(suma) * PASO > 0.25) {
        const der = suma < 0 ? 1 : -1;
        if (t.s0 - antes > 10) ponSenal('curva', t.s0 - antes, 1, der);
        if (t.s1 + antes < largo - 320) ponSenal('curva', t.s1 + antes, -1, -der);
      }
    }
  }
  if (!malecon) ponSenal('caseta', Math.max(25, sc - 250), 1);
  if (malecon) {
    for (const c of cruces) { ponSenal('peatones', c - 45, 1); ponSenal('peatones', c + 45, -1); }
    for (const sP of [700, 1300]) ponSenal('velocidad', sP, 1, LIM_MALECON); // en el malecón se recuerda el límite cada tanto
  }
  for (const s of sKm) ponSenal('distancia', s, 1, kmFaltan(s));
  const arcoP = puntoEn(sArco);
  senales.push({ tipo: 'bienvenida', s: sArco, x: arcoP.x, z: arcoP.z, rumbo: arcoP.rumbo + Math.PI, sentido: 1 });
  senales.sort((a, b) => a.s - b.s);

  const construirDetalles = (protos) => {
    const D = new Cons(), rng = rngD;
    // ------------------------------ señales
    for (const sg of senales) {
      if (sg.tipo === 'bienvenida') continue;
      const nx = -Math.sin(sg.rumbo), nz = -Math.cos(sg.rumbo), rx = nz, rz = -nx;
      const P = (a, y, b) => [sg.x + rx * a + nx * b, y, sg.z + rz * a + nz * b];
      const pl = (pts, c, b) => D.poli(pts.map(([a, y]) => P(a, y, b)), [nx, 0, nz], c);
      const respaldo = (pts, b) => D.poli(pts.map(([a, y]) => P(a, y, b)), [-nx, 0, -nz], C.gris);
      const poste = (a, h) => { const q = P(a, 0, -0.08); D.caja(q[0] - 0.045, 0, q[2] - 0.045, q[0] + 0.045, h, q[2] + 0.045, C.poste); cajas.push({ x0: q[0] - 0.1, z0: q[2] - 0.1, x1: q[0] + 0.1, z1: q[2] + 0.1 }); };
      const disco = (cy, r, lados, rot, b, c, atras) => {
        const pts = Array.from({ length: lados }, (_, k) => { const a = rot + (TAU * k) / lados; return [r * Math.cos(a), cy + r * Math.sin(a)]; });
        pl(pts, c, b); if (atras) respaldo(pts, b - 0.02);
      };
      const rect = (a0, y0, a1, y1, b, c) => pl([[a0, y0], [a1, y0], [a1, y1], [a0, y1]], c, b);
      if (sg.tipo === 'velocidad') {
        poste(0, 2.75);
        disco(2.3, 0.5, 22, 0, 0, C.rojo, true); disco(2.3, 0.41, 22, 0, 0.012, C.blanco);
        cifras((pts, c) => pl(pts.map(([a, y]) => [a, y]), c, 0.024), sg.valor, 0, 2.3, 0.07, C.negro);
      } else if (sg.tipo === 'curva') {
        poste(0, 2.5);
        const cy = 2.2, d = sg.valor >= 0 ? 1 : -1, dm = (pts) => pts.map(([a, y]) => [a * d, cy + y]);
        disco(cy, 0.72, 4, 0, 0, C.negro, true); disco(cy, 0.64, 4, 0, 0.012, H('#f2c230'));
        const flecha = [
          [[-0.06, -0.32], [0.06, -0.32], [0.06, 0], [-0.06, 0]], [[-0.06, 0], [0.06, 0], [0.2, 0.14], [0.08, 0.14]],
          [[0.26, 0.26], [0.055, 0.225], [0.225, 0.055]],
        ];
        for (const f of flecha) pl(dm(f), C.negro, 0.024);
      } else if (sg.tipo === 'peatones') { // rombo amarillo con una persona caminando
        poste(0, 2.5);
        const cy = 2.2, Pp = (pts) => pts.map(([a, y]) => [a, cy + y]);
        disco(cy, 0.72, 4, 0, 0, C.negro, true); disco(cy, 0.64, 4, 0, 0.012, H('#f2c230'));
        disco(cy + 0.27, 0.075, 10, 0, 0.024, C.negro);                                               // cabeza
        pl(Pp([[-0.07, -0.05], [0.07, -0.05], [0.06, 0.18], [-0.06, 0.18]]), C.negro, 0.024);         // cuerpo
        pl(Pp([[-0.07, -0.05], [-0.01, -0.05], [-0.13, -0.33], [-0.2, -0.33]]), C.negro, 0.024);      // pierna de atrás
        pl(Pp([[0.01, -0.05], [0.07, -0.05], [0.2, -0.33], [0.13, -0.33]]), C.negro, 0.024);          // pierna de adelante
        pl(Pp([[0.05, 0.15], [0.09, 0.11], [0.2, 0.0], [0.16, -0.03]]), C.negro, 0.024);              // brazo
        pl(Pp([[-0.36, -0.42], [0.36, -0.42], [0.36, -0.37], [-0.36, -0.37]]), C.negro, 0.024);       // la raya del cruce
      } else if (sg.tipo === 'caseta') {
        poste(0, 2.5);
        const cy = 2.1;
        rect(-0.5, cy - 0.5, 0.5, cy + 0.5, 0, C.azul); respaldo([[-0.5, cy - 0.5], [0.5, cy - 0.5], [0.5, cy + 0.5], [-0.5, cy + 0.5]], -0.02);
        rect(-0.43, cy - 0.43, 0.43, cy + 0.43, 0.012, C.blanco); rect(-0.38, cy - 0.38, 0.38, cy + 0.38, 0.02, C.azul);
        rect(-0.3, cy - 0.05, 0.12, cy + 0.02, 0.03, C.blanco);          // la pluma
        rect(0.12, cy - 0.3, 0.27, cy + 0.2, 0.03, C.blanco);            // la cabina
        rect(-0.3, cy - 0.3, -0.24, cy + 0.02, 0.03, C.blanco);          // el poste
        rect(-0.3, cy - 0.3, 0.27, cy - 0.25, 0.03, C.blanco);           // el piso
      } else if (sg.tipo === 'distancia') {
        poste(-1.25, 3.0); poste(1.25, 3.0);
        const cy = 2.35;
        rect(-1.7, cy - 0.65, 1.7, cy + 0.65, 0, C.verde); respaldo([[-1.7, cy - 0.65], [1.7, cy - 0.65], [1.7, cy + 0.65], [-1.7, cy + 0.65]], -0.02);
        rect(-1.62, cy - 0.57, 1.62, cy + 0.57, 0.012, C.blanco); rect(-1.58, cy - 0.53, 1.58, cy + 0.53, 0.02, C.verde);
        cifras((pts, c) => pl(pts, c, 0.03), sg.valor, -0.95, cy - 0.12, 0.11, C.blanco);
        rect(-0.2, cy - 0.34, 0.0, cy - 0.28, 0.03, C.blanco); rect(-0.2, cy - 0.28, -0.14, cy - 0.1, 0.03, C.blanco);     // «km» a bloques
        rect(0.1, cy - 0.34, 0.16, cy - 0.1, 0.03, C.blanco);
        rect(-1.4, cy + 0.2, 0.9, cy + 0.34, 0.03, C.blanco);              // el nombre (rayas, el texto va en el tablero)
        rect(-1.4, cy + 0.36, 0.2, cy + 0.46, 0.03, mezcla(C.verde, C.blanco, 0.6));
        pl([[1.2, cy - 0.35], [1.4, cy - 0.05], [1.3, cy - 0.05], [1.3, cy + 0.3], [1.1, cy + 0.3], [1.1, cy - 0.05], [1.0, cy - 0.05]], C.blanco, 0.03); // flecha
      }
    }
    // ------------------------------ postes de kilometraje y fantasmas
    for (let s = 100; s < largo; s += 100) {
      if (malecon || enTunel(s, 4) || enMirador(s, 16)) continue;
      const q = lateral(s, 7.2), nx = -Math.sin(q.rumbo), nz = -Math.cos(q.rumbo);
      const F = crearMarco(q.x, q.z, [nx, nz], [-nz, nx]);
      cajaO(D, F, -0.07, 0, -0.13, 0.07, 1.0, 0.13, C.blanco, aclarar(C.blanco, 0.0));
      cajaO(D, F, -0.075, 0.78, -0.135, 0.075, 0.9, 0.135, H('#2c6fb0'));
    }
    for (let i = 4; i < m - 60; i++) {
      if (sierra || malecon || Math.abs(K[i]) <= 1 / 400 || i % 4) continue; // en la sierra van defensas metálicas (abajo)
      for (const sg of [-1, 1]) {
        const q = lateral(i * PASO, 6.9 * sg);
        D.caja(q.x - 0.05, 0, q.z - 0.05, q.x + 0.05, 0.9, q.z + 0.05, C.blanco);
        D.caja(q.x - 0.055, 0.55, q.z - 0.055, q.x + 0.055, 0.7, q.z + 0.055, H('#e07a1f'));
      }
    }
    // ------------------------------ caseta de cobro (el malecón no tiene)
    if (!malecon) {
      const p = puntoEn(sc), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ub = derecha(p.rumbo), F = crearMarco(p.x, p.z, ua, ub);
      const crema = H('#e8dcc0'), isla = H('#b9b4a8');
      cajaO(D, F, -11, 0, -0.65, 11, 0.18, 0.65, isla, aclarar(isla, 0.06));
      for (const sa of [-1, 1]) cajaO(D, F, sa * 9.6, 0.181, -0.66, sa * 11, 0.19, 0.66, C.amarillo);
      cajaO(D, F, -1.7, 0.18, -0.6, 1.7, 2.7, 0.6, crema);                                         // cabina
      cajaO(D, F, -2.3, 2.7, -1.15, 2.3, 2.86, 1.15, C.rojo, oscurecer(C.rojo, 0.1), oscurecer(C.rojo, 0.3));
      for (const sb of [-1, 1]) {
        D.poli([F.P(-1.2, 1.1, sb * 0.61), F.P(1.2, 1.1, sb * 0.61), F.P(1.2, 2.2, sb * 0.61), F.P(-1.2, 1.1 + 1.1, sb * 0.61)], [ub[0] * sb, 0, ub[1] * sb], C.cristal);
        D.poli([F.P(-1.35, 1.0, sb * 0.605), F.P(1.35, 1.0, sb * 0.605), F.P(1.35, 2.3, sb * 0.605), F.P(-1.35, 2.3, sb * 0.605)], [ub[0] * sb, 0, ub[1] * sb], C.blanco);
        cajaO(D, F, -0.15, 0.55, sb * 0.65, 0.15, 1.15, sb * 0.85, H('#3d4147'));                   // base de la pluma
      }
      // el techo de la plaza de cobro, sobre columnas fuera de los carriles
      cajaO(D, F, -4.5, 5.2, -8.2, 4.5, 5.7, 8.2, crema, aclarar(crema, 0.05), H('#9e947f'));
      for (const sa of [-1, 1]) D.poli([F.P(sa * 4.52, 5.25, -8.2), F.P(sa * 4.52, 5.25, 8.2), F.P(sa * 4.52, 5.65, 8.2), F.P(sa * 4.52, 5.65, -8.2)], [ua[0] * sa, 0, ua[1] * sa], C.terracota);
      for (const sa of [-3.2, 3.2]) for (const sb of [-4.3, 4.3]) {
        cajaO(D, F, sa - 0.3, 0, sb - 0.3, sa + 0.3, 5.2, sb + 0.3, H('#d9c9a3'));
        cajaO(D, F, sa - 0.4, 0, sb - 0.4, sa + 0.4, 0.5, sb + 0.4, H('#a89a78'));
        cajas.push(aabbDe(F, sa - 0.35, sb - 0.35, sa + 0.35, sb + 0.35));
      }
      // la cabina choca con cuadritos chicos y seguidos: como el trazo puede ir en diagonal, la caja alineada a los ejes de un cuadro grande
      // invadiría el carril (un auto por su carril, a 1,8 m del centro, debe pasar sin rozar)
      for (let t = -1.5; t <= 1.51; t += 0.5) cajas.push(aabbDe(F, t - 0.3, -0.3, t + 0.3, 0.3));
      // lucecitas de carril: verde (pasa) junto al techo, cara a quien llega
      for (const sb of [-1, 1]) {
        const sa = sb > 0 ? -1 : 1, disc = (r, c, dz) => D.poli(Array.from({ length: 10 }, (_, k) => F.P(sa * (4.53 + dz), 4.7 + r * Math.sin((TAU * k) / 10), sb * 1.8 + r * Math.cos((TAU * k) / 10))), [ua[0] * sa, 0, ua[1] * sa], c);
        disc(0.3, C.negro, 0); disc(0.22, H('#2ecc71'), 0.01);
      }
    }
    // ------------------------------ entrada a la ciudad: topes, casas, postes de luz, árboles
    {
      const sT = ruinas ? [largo - 290, largo - 140] : [largo - 220, largo - 140];
      const enEstacion = (s, sg, mas = 16) => ruinas && sg > 0 && s > estacion.s0 - mas && s < estacion.s1 + mas;
      for (const s of sT) {
        const p = puntoEn(s), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ub = derecha(p.rumbo), F = crearMarco(p.x, p.z, ua, ub);
        topes.push(aabbDe(F, -0.5, -CARRIL, 0.5, CARRIL));
        for (let k = 0; k < 9; k++) cajaO(D, F, -0.45, 0.0, -CARRIL + k * 0.8, 0.45, 0.09, -CARRIL + (k + 1) * 0.8, k % 2 ? C.negro : C.amarillo);
      }
      const nCasas = ruinas ? 3 : 5; // en la zona arqueológica, unas casitas a la izquierda y del otro lado el estacionamiento
      for (const sg of malecon || ruinas ? [-1] : [-1, 1]) { // en el malecón, del lado del mar está el paseo
        for (let k = 0; k < nCasas; k++) {
          const s = largo - 288 + k * 50 + (rng() - 0.5) * 12, p = puntoEn(s), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], dd = derecha(p.rumbo);
          const A = 8 + rng() * 3, Bd = 6 + rng() * 2, d0 = 15 + rng() * 6, alto = rng() < 0.3 ? 6.4 : 3.4 + rng() * 0.8;
          const ub = [dd[0] * sg, dd[1] * sg];
          const F = crearMarco(p.x + ub[0] * (d0 + Bd / 2), p.z + ub[1] * (d0 + Bd / 2), ua, ub);
          casa(D, F, A, Bd, alto, rng);
          cajas.push(aabbDe(F, -A / 2, -Bd / 2, A / 2, Bd / 2));
        }
      }
      // postes de luz
      const metal = H('#4b5057');
      for (let s = largo - 280; s < largo - 20; s += 40) for (const sg of [-1, 1]) {
        if (enEstacion(s, sg, 4)) continue; // el estacionamiento lleva sus propias lámparas
        const p = puntoEn(s + (sg > 0 ? 0 : 20)), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], dd = derecha(p.rumbo), ub = [dd[0] * sg, dd[1] * sg];
        const F = crearMarco(p.x + ub[0] * 8.6, p.z + ub[1] * 8.6, ua, ub);
        cajaO(D, F, -0.07, 0, -0.07, 0.07, 6.6, 0.07, metal);
        cajaO(D, F, -0.06, 6.5, -1.9, 0.06, 6.62, 0.06, metal);
        cajaO(D, F, -0.2, 6.38, -2.1, 0.2, 6.5, -1.7, H('#fff1c2'));
        lamparas.push([...F.P(0, 6.36, -1.9), 0]);
        cajas.push(aabbDe(F, -0.15, -0.15, 0.15, 0.15));
      }
      // árboles de calle
      const pool = protos.encino;
      for (let s = largo - 265; s < largo - 25; s += 50) for (const sg of malecon ? [-1] : [-1, 1]) {
        if (ruinas && (enEstacion(s + 25, sg) || s + 25 > largo - 150)) continue; // ni en el estacionamiento ni frente a las pirámides
        const q = lateral(s + 25 + (rng() - 0.5) * 6, sg * 12.9), P = pool[Math.floor(rng() * pool.length)], e = 0.8 + rng() * 0.3;
        D.inst(P, q.x, 0, q.z, rng() * TAU, e, e, e, [0.95, 1, 0.95]);
        cajas.push({ x0: q.x - 0.3, z0: q.z - 0.3, x1: q.x + 0.3, z1: q.z + 0.3 });
      }
    }
    // ------------------------------ arco de bienvenida
    {
      const p = puntoEn(sArco), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], ub = derecha(p.rumbo), F = crearMarco(p.x, p.z, ua, ub);
      const col = H(ruinas ? '#a3916f' : '#c4653f'), zocalo = H(ruinas ? '#776a52' : '#8e4a31'), cal = H(ruinas ? '#d9cdb1' : '#f1e4c8'); // en la zona, de piedra
      for (const sb of [-1, 1]) {
        cajaO(D, F, -0.85, 0, sb * 9.4 - 0.8, 0.85, 0.9, sb * 9.4 + 0.8, zocalo);
        cajaO(D, F, -0.7, 0.9, sb * 9.4 - 0.65, 0.7, 6.6, sb * 9.4 + 0.65, col);
        cajaO(D, F, -0.95, 6.6, sb * 9.4 - 0.9, 0.95, 7.7, sb * 9.4 + 0.9, cal);
        cajas.push(aabbDe(F, -0.85, sb * 9.4 - 0.8, 0.85, sb * 9.4 + 0.8));
      }
      cajaO(D, F, -0.7, 6.7, -10.4, 0.7, 7.7, 10.4, cal);
      const paleta = [H('#d6407f'), H('#e9c46a'), H('#2f6f4e'), H('#4f78b3'), H('#e07a5f')];
      for (const sa of [-1, 1]) {
        D.poli([F.P(sa * 0.72, 6.78, -8.6), F.P(sa * 0.72, 6.78, 8.6), F.P(sa * 0.72, 7.62, 8.6), F.P(sa * 0.72, 7.62, -8.6)], [ua[0] * sa, 0, ua[1] * sa], col);
        D.poli([F.P(sa * 0.73, 6.9, -8.5), F.P(sa * 0.73, 6.9, 8.5), F.P(sa * 0.73, 7.5, 8.5), F.P(sa * 0.73, 7.5, -8.5)], [ua[0] * sa, 0, ua[1] * sa], aclarar(cal, 0.05));
        for (let k = 0; k < 17; k++) { // greca de rombos
          const b = -8 + k, cc = paleta[k % paleta.length];
          D.poli([F.P(sa * 0.74, 7.2, b - 0.36), F.P(sa * 0.74, 6.95, b), F.P(sa * 0.74, 7.2, b + 0.36), F.P(sa * 0.74, 7.45, b)], [ua[0] * sa, 0, ua[1] * sa], cc);
        }
      }
      for (let k = 0; k < (ruinas ? 0 : 28); k++) { // papel picado colgando de la viga (en la zona arqueológica, no)
        const b = -9.5 + k * 0.7, cc = paleta[k % paleta.length], largoT = 0.55 + 0.15 * ((k * 7) % 3);
        D.doble([F.P(0, 6.7, b - 0.3), F.P(0, 6.7, b + 0.3), F.P(0, 6.7 - largoT, b)], [ua[0], 0, ua[1]], cc);
      }
    }
    if (sierra) construirSierra(D, protos, rng);
    if (dunas) construirParador(D, rng);
    if (malecon) construirMalecon(D, protos, rng);
    if (ruinas) construirRuinas(D, protos, rng);
    return D.malla();
  };

  /** Franja que sigue el camino de s0 a s1 entre los puntos (a0, y0) y (a1, y1) del corte (a = metros a la derecha del centro).
   *  `afuera` = el lado al que mira: +1 hacia la izquierda del avance del corte (de a0 a a1), −1 al revés. Se ve por los dos lados. */
  function tiraS(B, a0, y0, a1, y1, s0, s1, c, afuera = 1) {
    const da = a1 - a0, dy = y1 - y0, l = Math.hypot(da, dy) || 1, na = (-dy / l) * afuera, ny = (da / l) * afuera;
    const ms = muestras(s0, s1), base = B.n;
    for (const sP of ms) {
      const p = puntoEn(sP), d = derecha(p.rumbo), nx = d[0] * na, nz = d[1] * na;
      B._v(p.x + d[0] * a0, y0, p.z + d[1] * a0, nx, ny, nz, c);
      B._v(p.x + d[0] * a1, y1, p.z + d[1] * a1, nx, ny, nz, c);
    }
    for (let q = 0; q + 1 < ms.length; q++) {
      const i0 = base + 2 * q;
      B.idx.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2, i0, i0 + 2, i0 + 1, i0 + 1, i0 + 2, i0 + 3);
    }
  }
  /** Caja pequeña de choque centrada en (x, z). */
  const bloque = (x, z, r) => cajas.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r });

  /** Sierra: defensas metálicas del lado de afuera de las curvas, el túnel con su cerro y los dos miradores. */
  function construirSierra(D, protos, rng) {
    // ------------------------------ defensas (lámina y postes; choque cada 1,25 m)
    const acero = H('#b9c0c8'), posteD = H('#7f868e');
    for (let i = 2; i < m - 1; i++) {
      const s0 = i * PASO;
      if (Math.abs(K[i]) <= 1 / 400 || s0 > largo - 340 || enTunel(s0, 8) || Math.abs(s0 - sc) < 70) continue;
      const sg = K[i] > 0 ? 1 : -1; // κ > 0 gira a la izquierda: la defensa va a la derecha (afuera de la curva)
      if (sg > 0 && enMirador(s0, 16)) continue;
      const a = lateral(s0, sg * 7), b = lateral(s0 + PASO, sg * 7), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      D.doble([[a.x, 0.5, a.z], [b.x, 0.5, b.z], [b.x, 0.82, b.z], [a.x, 0.82, a.z]], [-dz / l * sg, 0, dx / l * sg], acero);
      D.doble([[a.x, 0.6, a.z], [b.x, 0.6, b.z], [b.x, 0.72, b.z], [a.x, 0.72, a.z]], [-dz / l * sg, 0, dx / l * sg], mul(acero, 0.86));
      D.caja(a.x - 0.07, 0, a.z - 0.07, a.x + 0.07, 0.78, a.z + 0.07, posteD);
      for (let t = 0; t < 4; t++) bloque(a.x + (dx * t) / 4, a.z + (dz * t) / 4, 0.35);
    }

    // ------------------------------ túnel: muros y bóveda por dentro, cerro por fuera, portales de piedra y lámparas
    const W = TUNEL_ANCHO, t0 = tunel.s0, t1 = tunel.s1;
    const dentro = [[-W, 0], [-W, 4.6], [-0.75 * W, 6.4], [-0.35 * W, 7.2], [0.35 * W, 7.2], [0.75 * W, 6.4], [W, 4.6], [W, 0]];
    const muroC = H('#8d8a83'), bovedaC = H('#6f6c66');
    for (let k = 0; k + 1 < dentro.length; k++) {
      const [a0, y0] = dentro[k], [a1, y1] = dentro[k + 1];
      tiraS(D, a0, y0, a1, y1, t0, t1, k === 0 || k === dentro.length - 2 ? muroC : bovedaC, -1);
    }
    const cerro = [[-W - 30, 0], [-W - 12, 11], [-W, 14], [W, 14], [W + 12, 11], [W + 30, 0]];
    for (let k = 0; k + 1 < cerro.length; k++) {
      const [a0, y0] = cerro[k], [a1, y1] = cerro[k + 1];
      tiraS(D, a0, y0, a1, y1, t0, t1, k === 2 ? H('#6f8a5e') : mezcla(H('#628054'), H('#8a8478'), k % 2 ? 0.3 : 0.12), 1);
    }
    for (let sP = t0 + 6; sP < t1 - 3; sP += 12) for (const sa of [-1, 1]) { // lámparas en la bóveda
      const q = lateral(sP, sa * 0.32 * W);
      D.caja(q.x - 0.18, 7.0, q.z - 0.18, q.x + 0.18, 7.18, q.z + 0.18, H('#fff1c1'));
      lamparas.push([q.x, 6.98, q.z, 0]);
    }
    const piedra = H('#667f58'), roca = H('#7f7b70'), cantera = H('#d8cbb4'); // el corte del cerro (verde y roca) y el marco claro de la boca
    for (const [sP, haciaAtras] of [[t0 - 0.03, 1], [t1 + 0.03, -1]]) {
      const p = puntoEn(sP), d = derecha(p.rumbo), fx = -Math.sin(p.rumbo) * -haciaAtras, fz = -Math.cos(p.rumbo) * -haciaAtras;
      const P = (a, y) => [p.x + d[0] * a, y, p.z + d[1] * a], hint = [fx, 0, fz];
      for (const sa of [-1, 1]) {
        const M = (a, y) => P(sa * a, y);
        D.doble([M(W + 30, 0), M(W, 0), M(W, 14), M(W + 12, 11)], hint, piedra);
        D.doble([M(W + 6, 0), M(W, 0), M(W, 9), M(W + 6, 7)], hint, roca); // roca expuesta junto a la boca
        D.doble([M(W, 7.2), M(W, 4.6), M(0.75 * W, 6.4)], hint, roca);
        D.doble([M(W, 7.2), M(0.75 * W, 6.4), M(0.35 * W, 7.2)], hint, roca);
        // marco de cantera alrededor de la boca (un poco hacia afuera para que se vea encima)
        const Q = (a, y) => { const q = P(sa * a, y); return [q[0] + fx * 0.06, q[1], q[2] + fz * 0.06]; };
        D.doble([Q(W + 1.4, 0), Q(W, 0), Q(W, 4.6), Q(W + 1.4, 5.1)], hint, cantera);
        D.doble([Q(W + 1.4, 5.1), Q(W, 4.6), Q(0.75 * W, 6.4), Q(0.75 * W + 0.9, 7.6)], hint, cantera);
        D.doble([Q(0.75 * W + 0.9, 7.6), Q(0.75 * W, 6.4), Q(0.35 * W, 7.2), Q(0.35 * W + 0.5, 8.5)], hint, cantera);
      }
      D.doble([P(-W, 7.2), P(W, 7.2), P(W, 9), P(-W, 9)], hint, roca);
      D.doble([P(-W, 9), P(W, 9), P(W, 14), P(-W, 14)], hint, piedra);
      const Q0 = (a, y) => { const q = P(a, y); return [q[0] + fx * 0.06, q[1], q[2] + fz * 0.06]; };
      D.doble([Q0(-0.35 * W - 0.5, 8.5), Q0(-0.35 * W, 7.2), Q0(0.35 * W, 7.2), Q0(0.35 * W + 0.5, 8.5)], hint, cantera);
      // choque: el frente del cerro a los dos lados de la boca
      const fuera = (a) => lateral(sP - 0.6 * haciaAtras, a);
      for (let a = W + 0.5; a <= W + 29; a += 1) for (const sa of [-1, 1]) { const q = fuera(sa * a); bloque(q.x, q.z, 0.5); }
    }
    for (let sP = t0; sP <= t1; sP += 1) for (const sa of [-1, 1]) { // muros por dentro y faldas del cerro por fuera
      const q = lateral(sP, sa * (W + 0.45)); bloque(q.x, q.z, 0.5);
      const f = lateral(sP, sa * (W + 27)); bloque(f.x, f.z, 0.5);
    }
    const pinos = protos.pino;
    for (let k = 0; k < 10; k++) { // pinos sobre el cerro
      const sP = t0 + 8 + rng() * (t1 - t0 - 16), sa = rng() < 0.5 ? -1 : 1, a = sa * (2 + rng() * (W + 6)), q = lateral(sP, a);
      const y = Math.abs(a) <= W ? 14 : 14 - ((Math.abs(a) - W) / 12) * 3;
      const P = pinos[Math.floor(rng() * pinos.length)], e = 0.8 + rng() * 0.4;
      D.inst(P, q.x, y - 0.3, q.z, rng() * TAU, e, e, e, [1, 1, 1]);
    }

    // ------------------------------ miradores: barandal de madera, dos bancas, un catalejo y su letrero café
    const madera = H('#7a5634'), maderaO = H('#5e4128'), cafe = H('#6b3f22');
    for (const mi of miradores) {
      { const q = lateral(mi.s, ORILLA + 4); paradas.push({ id: `mirador-${paradas.length + 1}`, tipo: 'mirador', x: q.x, z: q.z, rumbo: q.rumbo }); }
      const bord = ORILLA + MIRADOR_ANCHO - 0.4;
      for (let sP = mi.s0 - 10; sP <= mi.s1 + 10; sP += 2.5) {
        const q = lateral(sP, bord); D.caja(q.x - 0.07, 0, q.z - 0.07, q.x + 0.07, 1.1, q.z + 0.07, maderaO);
      }
      for (const y of [0.55, 0.98]) tiraS(D, bord, y, bord, y + 0.1, mi.s0 - 10, mi.s1 + 10, madera, 1);
      for (let sP = mi.s0 - 10; sP <= mi.s1 + 10; sP += 1) { const q = lateral(sP, bord); bloque(q.x, q.z, 0.35); }
      const p = puntoEn(mi.s), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], F = crearMarco(p.x, p.z, ua, derecha(p.rumbo));
      for (const a of [-9, 9]) { // bancas mirando a la sierra
        const b0 = ORILLA + 8;
        cajaO(D, F, a - 1.1, 0.42, b0, a + 1.1, 0.5, b0 + 0.5, madera);
        cajaO(D, F, a - 1.1, 0.5, b0 - 0.08, a + 1.1, 0.95, b0, madera);
        for (const pa of [-0.9, 0.9]) cajaO(D, F, a + pa - 0.06, 0, b0 + 0.05, a + pa + 0.06, 0.42, b0 + 0.45, maderaO);
        cajas.push(aabbDe(F, a - 1.1, b0 - 0.1, a + 1.1, b0 + 0.5));
      }
      { // catalejo en su poste
        const q = F.P(0, 0, bord - 1.2), r = F.P(0.25, 1.35, bord - 0.6);
        tubo(D, [q[0], 0, q[2]], [q[0], 1.15, q[2]], 0.06, 0.06, 6, H('#3d4147'), H('#3d4147'));
        tubo(D, [q[0], 1.15, q[2]], r, 0.09, 0.12, 8, H('#2c6fb0'), H('#2c6fb0'));
        bloque(q[0], q[2], 0.2);
      }
      { // letrero café de «mirador» (binoculares) a la entrada
        const sg = lateral(mi.s0 - 18, 7.4), rumbo = sg.rumbo + Math.PI, nx = -Math.sin(rumbo), nz = -Math.cos(rumbo), rx = nz, rz = -nx;
        const P = (a, y, bb = 0) => [sg.x + rx * a + nx * bb, y, sg.z + rz * a + nz * bb];
        for (const a of [-0.6, 0.6]) { const q = P(a, 0, -0.08); D.caja(q[0] - 0.045, 0, q[2] - 0.045, q[0] + 0.045, 2.6, q[2] + 0.045, C.poste); bloque(q[0], q[2], 0.1); }
        D.doble([P(-0.85, 1.55), P(0.85, 1.55), P(0.85, 2.75), P(-0.85, 2.75)], [nx, 0, nz], cafe);
        D.poli([P(-0.75, 1.65, 0.012), P(0.75, 1.65, 0.012), P(0.75, 2.65, 0.012), P(-0.75, 2.65, 0.012)], [nx, 0, nz], C.blanco);
        D.poli([P(-0.7, 1.7, 0.02), P(0.7, 1.7, 0.02), P(0.7, 2.6, 0.02), P(-0.7, 2.6, 0.02)], [nx, 0, nz], cafe);
        for (const a of [-0.24, 0.24]) D.poli(Array.from({ length: 12 }, (_, k) => { const t = (TAU * k) / 12; return P(a + 0.17 * Math.cos(t), 2.05 + 0.17 * Math.sin(t), 0.03); }), [nx, 0, nz], C.blanco);
        D.poli([P(-0.1, 2.12, 0.03), P(0.1, 2.12, 0.03), P(0.1, 2.3, 0.03), P(-0.1, 2.3, 0.03)], [nx, 0, nz], C.blanco);
      }
    }
  }

  /** Desierto: el parador (palapa, bancas, mesa, bote de basura y su letrero café) y unas estacas amarillas que marcan la orilla en las dunas. */
  function construirParador(D, rng) {
    const palma = H('#c79a52'), palmaO = H('#9c7438'), madera = H('#7a5634'), maderaO = H('#5e4128'), cafe = H('#6b3f22');
    for (const pa of paradores) {
      const p = puntoEn(pa.s), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], F = crearMarco(p.x, p.z, ua, derecha(p.rumbo)), b0 = ORILLA + 7;
      // palapa: cuatro horcones y techo de palma a cuatro aguas
      const A = 3.2, Bp = 2.6, hP = 2.5, hC = 3.9;
      for (const [a, b] of [[-A, b0 - Bp], [A, b0 - Bp], [-A, b0 + Bp], [A, b0 + Bp]]) {
        cajaO(D, F, a - 0.11, 0, b - 0.11, a + 0.11, hP, b + 0.11, madera, maderaO);
        const q = F.P(a, 0, b); bloque(q[0], q[2], 0.2);
      }
      const ex = 0.7, P = F.P, c0 = P(-A - ex, hP - 0.15, b0 - Bp - ex), c1 = P(A + ex, hP - 0.15, b0 - Bp - ex), c2 = P(A + ex, hP - 0.15, b0 + Bp + ex), c3 = P(-A - ex, hP - 0.15, b0 + Bp + ex);
      const k0 = P(-0.8, hC, b0), k1 = P(0.8, hC, b0);
      D.doble([c0, c1, k1, k0], [0, 1, 0], palma); D.doble([c2, c3, k0, k1], [0, 1, 0], palmaO);
      D.doble([c1, c2, k1], [0, 1, 0], palmaO); D.doble([c3, c0, k0], [0, 1, 0], palma);
      // mesa con dos bancas, a la sombra
      cajaO(D, F, -1.2, 0.72, b0 - 0.45, 1.2, 0.8, b0 + 0.45, madera);
      cajaO(D, F, -0.08, 0, b0 - 0.08, 0.08, 0.72, b0 + 0.08, maderaO);
      for (const sb of [-1, 1]) {
        cajaO(D, F, -1.1, 0.42, b0 + sb * 1.0 - 0.2, 1.1, 0.48, b0 + sb * 1.0 + 0.2, madera);
        for (const pa2 of [-0.9, 0.9]) cajaO(D, F, pa2 - 0.06, 0, b0 + sb * 1.0 - 0.06, pa2 + 0.06, 0.42, b0 + sb * 1.0 + 0.06, maderaO);
      }
      cajas.push(aabbDe(F, -1.2, b0 - 1.25, 1.2, b0 + 1.25));
      { // el puestito de la fonda, junto a la palapa, con el frente hacia el camino
        const q = lateral(pa.s + 8, ORILLA + 4.5), e = lateral(pa.s + 8, ORILLA + 2);
        cajas.push(dibujarPuesto(D, { x: q.x, z: q.z, rumbo: q.rumbo + Math.PI / 2, tipo: 'parador' }));
        paradas.push({ id: 'parador', tipo: 'parador', x: e.x, z: e.z, rumbo: q.rumbo + Math.PI / 2 });
      }
      { // bote de basura
        const q = F.P(A + 1.6, 0, b0 - Bp);
        tubo(D, [q[0], 0, q[2]], [q[0], 0.9, q[2]], 0.3, 0.3, 8, H('#2f6f4e'), H('#2b2e33'));
        bloque(q[0], q[2], 0.3);
      }
      { // letrero café de «parador» (una palapa en blanco) a la entrada
        const sg = lateral(pa.s0 - 18, 7.4), rumbo = sg.rumbo + Math.PI, nx = -Math.sin(rumbo), nz = -Math.cos(rumbo), rx = nz, rz = -nx;
        const Q = (a, y, bb = 0) => [sg.x + rx * a + nx * bb, y, sg.z + rz * a + nz * bb];
        for (const a of [-0.6, 0.6]) { const q = Q(a, 0, -0.08); D.caja(q[0] - 0.045, 0, q[2] - 0.045, q[0] + 0.045, 2.6, q[2] + 0.045, C.poste); bloque(q[0], q[2], 0.1); }
        D.doble([Q(-0.85, 1.55), Q(0.85, 1.55), Q(0.85, 2.75), Q(-0.85, 2.75)], [nx, 0, nz], cafe);
        D.poli([Q(-0.75, 1.65, 0.012), Q(0.75, 1.65, 0.012), Q(0.75, 2.65, 0.012), Q(-0.75, 2.65, 0.012)], [nx, 0, nz], C.blanco);
        D.poli([Q(-0.7, 1.7, 0.02), Q(0.7, 1.7, 0.02), Q(0.7, 2.6, 0.02), Q(-0.7, 2.6, 0.02)], [nx, 0, nz], cafe);
        D.poli([Q(-0.5, 2.25, 0.03), Q(0.5, 2.25, 0.03), Q(0, 2.5, 0.03)], [nx, 0, nz], C.blanco); // techo
        for (const a of [-0.4, 0.4]) D.poli([Q(a - 0.04, 1.85, 0.03), Q(a + 0.04, 1.85, 0.03), Q(a + 0.04, 2.25, 0.03), Q(a - 0.04, 2.25, 0.03)], [nx, 0, nz], C.blanco);
      }
    }
    // estacas amarillas cada 20 m a los dos lados de la zona de dunas: dicen dónde está la orilla aunque la tape la arena
    const amarillo = H('#e9b824');
    for (let sP = zonaDunas.s0; sP <= zonaDunas.s1; sP += 20) for (const sg of [-1, 1]) {
      const q = lateral(sP, sg * (ORILLA + 0.8));
      D.caja(q.x - 0.06, 0, q.z - 0.06, q.x + 0.06, 1.1, q.z + 0.06, amarillo);
      D.caja(q.x - 0.065, 0.85, q.z - 0.065, q.x + 0.065, 1.0, q.z + 0.065, C.blanco);
    }
    void rng;
  }

  /**
   * Una pirámide escalonada inventada (no copia ninguna real): `niveles` cuerpos de talud (pared inclinada) y tablero (pared recta con su
   * cornisa), una escalinata con alfardas al frente (el lado −a del marco) y un templo arriba. `h0`: medio lado de la base; `hl`: alto de cada
   * cuerpo; `paso`: cuánto se mete cada cuerpo. Devuelve el alto de la plataforma de arriba.
   */
  function piramide(D, F, h0, niveles, hl, paso) {
    const piedra = H('#a8977a'), talud = H('#9a896c'), arriba = H('#c7b797'), cornisa = H('#857458'), oscuro = H('#3b3127');
    const { ua, ub } = F, P = F.P;
    let hTop = h0, yTop = 0;
    for (let i = 0; i < niveles; i++) {
      const h = h0 - i * paso, y0 = i * hl, y1 = y0 + hl * 0.55, h2 = h - 0.9, t = mul(talud, 0.94 + 0.06 * (i % 2)), tb = mul(piedra, 0.95 + 0.05 * ((i + 1) % 2));
      // el talud: cuatro caras inclinadas
      D.poli([P(-h, y0, -h), P(-h, y0, h), P(-h2, y1, h2), P(-h2, y1, -h2)], [-ua[0], 0.6, -ua[1]], t);
      D.poli([P(h, y0, -h), P(h, y0, h), P(h2, y1, h2), P(h2, y1, -h2)], [ua[0], 0.6, ua[1]], t);
      D.poli([P(-h, y0, -h), P(h, y0, -h), P(h2, y1, -h2), P(-h2, y1, -h2)], [-ub[0], 0.6, -ub[1]], t);
      D.poli([P(-h, y0, h), P(h, y0, h), P(h2, y1, h2), P(-h2, y1, h2)], [ub[0], 0.6, ub[1]], t);
      // el tablero con su cornisa (la orilla de arriba se ve más oscura y marca cada cuerpo desde lejos)
      cajaO(D, F, -h2, y1, -h2, h2, y0 + hl - 0.3, h2, tb, arriba);
      cajaO(D, F, -h2 - 0.18, y0 + hl - 0.3, -h2 - 0.18, h2 + 0.18, y0 + hl, h2 + 0.18, cornisa, arriba);
      hTop = h2; yTop = y0 + hl;
    }
    // la escalinata del frente, escalón por escalón, con sus alfardas
    const n = Math.round(yTop / 0.9), anchoE = Math.max(2.2, h0 * 0.15), ext = h0 + 0.3, run = (ext - hTop) / n;
    for (let j = 0; j < n; j++) cajaO(D, F, -ext + j * run, 0, -anchoE, -hTop, (yTop * (j + 1)) / n, anchoE, j % 2 ? mul(arriba, 0.93) : arriba, arriba);
    for (const sb of [-1, 1]) {
      const b0 = sb * anchoE, b1 = sb * (anchoE + 0.8);
      D.poli([P(-ext - 0.2, 0.6, b0), P(-ext - 0.2, 0.6, b1), P(-hTop, yTop + 0.6, b1), P(-hTop, yTop + 0.6, b0)], [-ua[0], 0.8, -ua[1]], cornisa);
      D.poli([P(-ext - 0.2, 0, b1), P(-hTop, 0, b1), P(-hTop, yTop + 0.6, b1), P(-ext - 0.2, 0.6, b1)], [ub[0] * sb, 0, ub[1] * sb], talud);
      D.poli([P(-ext - 0.2, 0, b0), P(-ext - 0.2, 0, b1), P(-ext - 0.2, 0.6, b1), P(-ext - 0.2, 0.6, b0)], [-ua[0], 0, -ua[1]], cornisa);
    }
    // el templo de arriba: cuarto de piedra con su puerta al frente y el techo plano un poco más ancho
    const tA = hTop * 0.62, tB = hTop * 0.72, tH = Math.max(2.6, hl * 1.05);
    cajaO(D, F, -tA, yTop, -tB, tA, yTop + tH, tB, piedra, arriba);
    cajaO(D, F, -tA - 0.35, yTop + tH, -tB - 0.35, tA + 0.35, yTop + tH + 0.55, tB + 0.35, cornisa, arriba);
    const pu = Math.min(1.1, tB * 0.3);
    D.poli([P(-tA - 0.02, yTop, -pu), P(-tA - 0.02, yTop, pu), P(-tA - 0.02, yTop + tH * 0.68, pu), P(-tA - 0.02, yTop + tH * 0.68, -pu)], [-ua[0], 0, -ua[1]], oscuro);
    return yTop;
  }

  /** Zona arqueológica: el estacionamiento con su mercado de artesanías y el mirador, la gran plaza, la pirámide grande al fondo y la
   *  chica a la izquierda, y magueyes alrededor. Todo inventado: no es ninguna zona arqueológica real. */
  function construirRuinas(D, protos, rng) {
    const E = estacion, cafe = H('#6b4a30'), losa = H('#cbbd9c'), metal = H('#4b5057');
    // las rayitas blancas de los cajones, junto al camino
    for (let sP = E.s0 + 4; sP <= E.s1 - 4; sP += 3) cinta(D, ORILLA + 0.6, ORILLA + 5.2, 0.02, sP, sP + 0.12, C.blanco);
    // el mercado: tres puestos al fondo, con el frente hacia el camino; en el de en medio uno se baja a mirar
    for (const [k, ds] of [[0, 7], [1, 15], [2, 23]]) {
      const q = lateral(E.s0 + ds, ORILLA + MIRADOR_ANCHO - 2.6);
      cajas.push(dibujarPuesto(D, { x: q.x, z: q.z, rumbo: q.rumbo + Math.PI / 2, tipo: 'artesanias' }));
      if (k === 1) { const e = lateral(E.s0 + ds, ORILLA + 6); paradas.push({ id: 'artesanias', tipo: 'artesanias', x: e.x, z: e.z, rumbo: q.rumbo + Math.PI / 2 }); }
    }
    { // el mirador: una plataforma de piedra con su pretil, al final del estacionamiento, viendo hacia las pirámides
      const sM = E.s1 - 10, pM = puntoEn(sM), ua = [-Math.sin(pM.rumbo), -Math.cos(pM.rumbo)], dd = derecha(pM.rumbo), cen = lateral(sM, ORILLA + MIRADOR_ANCHO - 1.6);
      const F = crearMarco(cen.x, cen.z, ua, dd), piedra = H('#a8977a'), arriba = H('#c7b797');
      cajaO(D, F, -3, 0, -1.4, 3, 0.45, 1.4, piedra, arriba);
      cajaO(D, F, -3, 0.45, 1.15, 3, 1.05, 1.4, mul(piedra, 0.92), arriba);
      for (const a of [-3, 3]) cajaO(D, F, a - 0.25, 0.45, -1.4, a + 0.25, 1.05, 1.4, mul(piedra, 0.92), arriba);
      cajas.push(aabbDe(F, -3, -1.4, 3, 1.4));
      const e = lateral(sM, ORILLA + 6);
      paradas.push({ id: 'piramide', tipo: 'piramide', x: e.x, z: e.z, rumbo: pM.rumbo + Math.PI / 2 });
      // el letrero café con una pirámide en blanco, a la entrada del estacionamiento
      const sg = lateral(E.s0 - 18, 7.4), rumbo = sg.rumbo + Math.PI, nx = -Math.sin(rumbo), nz = -Math.cos(rumbo), rx = nz, rz = -nx;
      const Q = (a, y, bb = 0) => [sg.x + rx * a + nx * bb, y, sg.z + rz * a + nz * bb];
      for (const a of [-0.6, 0.6]) { const q = Q(a, 0, -0.08); D.caja(q[0] - 0.045, 0, q[2] - 0.045, q[0] + 0.045, 2.6, q[2] + 0.045, C.poste); bloque(q[0], q[2], 0.1); }
      D.doble([Q(-0.85, 1.55), Q(0.85, 1.55), Q(0.85, 2.75), Q(-0.85, 2.75)], [nx, 0, nz], cafe);
      D.poli([Q(-0.75, 1.65, 0.012), Q(0.75, 1.65, 0.012), Q(0.75, 2.65, 0.012), Q(-0.75, 2.65, 0.012)], [nx, 0, nz], C.blanco);
      D.poli([Q(-0.7, 1.7, 0.02), Q(0.7, 1.7, 0.02), Q(0.7, 2.6, 0.02), Q(-0.7, 2.6, 0.02)], [nx, 0, nz], cafe);
      for (const [w, y0] of [[0.55, 1.8], [0.4, 2.0], [0.26, 2.2], [0.12, 2.4]]) D.poli([Q(-w, y0, 0.03), Q(w, y0, 0.03), Q(w, y0 + 0.2, 0.03), Q(-w, y0 + 0.2, 0.03)], [nx, 0, nz], C.blanco);
    }
    // lámparas en las dos esquinas del fondo del estacionamiento
    for (const sP of [E.s0 + 1.5, E.s1 - 1.5]) {
      const p = puntoEn(sP), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], dd = derecha(p.rumbo), q = lateral(sP, ORILLA + MIRADOR_ANCHO - 0.5);
      const F = crearMarco(q.x, q.z, ua, [-dd[0], -dd[1]]);
      cajaO(D, F, -0.07, 0, -0.07, 0.07, 6.6, 0.07, metal);
      cajaO(D, F, -0.06, 6.5, -1.9, 0.06, 6.62, 0.06, metal);
      cajaO(D, F, -0.2, 6.38, -2.1, 0.2, 6.5, -1.7, H('#fff1c2'));
      lamparas.push([...F.P(0, 6.36, -1.9), 0]);
      cajas.push(aabbDe(F, -0.15, -0.15, 0.15, 0.15));
    }
    // la gran plaza de losas, pasando el final del camino
    const fin = puntoEn(largo), ua = [-Math.sin(fin.rumbo), -Math.cos(fin.rumbo)], dd = derecha(fin.rumbo);
    const PL = (a, b) => [fin.x + ua[0] * a + dd[0] * b, 0.02, fin.z + ua[1] * a + dd[1] * b];
    D.poli([PL(0.5, -58), PL(0.5, 58), PL(130, 58), PL(130, -58)], [0, 1, 0], losa);
    for (let a = 12; a < 130; a += 12) D.poli([PL(a, -58), PL(a, 58), PL(a + 0.25, 58), PL(a + 0.25, -58)], [0, 1, 0], mul(losa, 0.9)); // juntas
    // la pirámide grande al fondo, con la escalinata hacia quien llega
    {
      const cx = fin.x + ua[0] * 80 + dd[0] * 16, cz = fin.z + ua[1] * 80 + dd[1] * 16, F = crearMarco(cx, cz, ua, dd), h0 = 22;
      const alto = piramide(D, F, h0, 5, 3.6, 3.3);
      cajas.push(aabbDe(F, -h0 - 1.2, -h0, h0, h0));
      piramides.push({ x: cx, z: cz, medio: h0, alto });
    }
    // la pirámide chica, a la izquierda de la entrada, con la escalinata hacia el camino; con su pedacito de plaza
    {
      const c = lateral(largo - 112, -46), p = puntoEn(largo - 112), d2 = derecha(p.rumbo), ua2 = [-d2[0], -d2[1]], ub2 = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)];
      const F = crearMarco(c.x, c.z, ua2, ub2), h0 = 11;
      D.poli([F.P(-17, 0.02, -15), F.P(-17, 0.02, 15), F.P(14, 0.02, 15), F.P(14, 0.02, -15)], [0, 1, 0], losa);
      const alto = piramide(D, F, h0, 3, 3, 2.5);
      cajas.push(aabbDe(F, -h0 - 1.2, -h0, h0, h0));
      piramides.push({ x: c.x, z: c.z, medio: h0, alto });
    }
    // magueyes en las orillas de la plaza
    const pool = protos.maguey;
    for (let k = 0; k < 16; k++) {
      const a = 6 + rng() * 118, sg = k % 2 ? 1 : -1, b = sg * (60 + rng() * 8), q = PL(a, b), P = pool[Math.floor(rng() * pool.length)], e = 0.9 + rng() * 0.4;
      D.inst(P, q[0], 0, q[2], rng() * TAU, e, e, e, [0.95, 1, 0.95]);
    }
  }

  /** Malecón: el pretil hacia la playa, palmas en jardineras, faroles, bancas viendo al mar, sombrillas en la arena, los edificios de
   *  enfrente con tres hoteles, los topes de los cruces peatonales, el muelle con sus lanchas y el faro en la punta. */
  function construirMalecon(D, protos, rng) {
    const y = 0.16, blanco = H('#f3efe6'), capa = H('#7fa3b5'), barro = H('#b5502f'), tierraJ = H('#6b4a2e'), negroF = H('#2b2e33');
    const madera = H('#8a6a48'), maderaO = H('#5e4128'), luz = H('#fff1c2'), A = ORILLA + PASEO; // A: el pretil
    const marcoEn = (sP, lado, fuera = 1) => { const p = puntoEn(sP), ua = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], d = derecha(p.rumbo), ub = [d[0] * fuera, d[1] * fuera]; return crearMarco(p.x + d[0] * lado, p.z + d[1] * lado, ua, ub); };
    const sPuesto = sMuelle + 16; // el puesto de mariscos, en el paseo, pasando el muelle
    const ocupado = (sP, mas) => enCruce(sP, mas) || Math.abs(sP - sMuelle) < 4 + mas || Math.abs(sP - sPuesto) < 3 + mas;
    {
      const q = lateral(sPuesto, ORILLA + 4.1), e = lateral(sPuesto, ORILLA - 1.6), m = lateral(sMuelle, ORILLA - 1.6); // la gente camina a 8,3 y 9,1: pasa por enfrente
      cajas.push(dibujarPuesto(D, { x: q.x, z: q.z, rumbo: q.rumbo + Math.PI / 2, tipo: 'mariscos', y0: y }));
      paradas.push({ id: 'mariscos', tipo: 'mariscos', x: e.x, z: e.z, rumbo: q.rumbo + Math.PI / 2 });
      paradas.push({ id: 'muelle', tipo: 'muelle', x: m.x, z: m.z, rumbo: m.rumbo + Math.PI / 2 });
    }

    // ------------------------------ pretil: muro bajo y blanco entre el paseo y la playa (choca cada 2,5 m)
    cinta(D, A - 0.95, A - 0.35, y + 0.006, 0, largo, H('#bfae8c'));                     // la sombrita del pretil sobre el paseo
    tiraS(D, A - 0.35, y, A - 0.35, 0.95, 0, largo, H('#fbf8f1'), 1);
    tiraS(D, A - 0.42, 0.95, A - 0.42, 1.04, 0, largo, capa, 1);                        // el borde de la tapa, que se ve desde la calle
    cinta(D, A - 0.42, A + 0.09, 1.04, 0, largo, capa);
    tiraS(D, A + 0.05, 0.95, A + 0.05, 0, 0, largo, mul(blanco, 0.9), 1);
    for (let sP = 0; sP <= largo; sP += 2.5) { const q = lateral(sP, A - 0.15); bloque(q.x, q.z, 0.6); }

    // ------------------------------ palmas en jardineras de barro, a la mitad del paseo
    const palmas = protos.palma;
    for (let sP = 14; sP < largo - 10; sP += 22) {
      if (ocupado(sP, 5)) continue;
      const F = marcoEn(sP, ORILLA + 5.4), q = F.P(0, 0, 0), P = palmas[Math.floor(rng() * palmas.length)], e = 0.85 + rng() * 0.3;
      cajaO(D, F, -0.7, y, -0.7, 0.7, y + 0.4, 0.7, barro, tierraJ);
      D.inst(P, q[0], y + 0.4, q[2], rng() * TAU, e, e, e, [1, 1, 1]);
      bloque(q[0], q[2], 0.75);
    }
    // ------------------------------ faroles de dos brazos junto a la guarnición (en la entrada ya hay postes)
    for (let sP = 25; sP < largo - 290; sP += 30) {
      if (ocupado(sP, 3)) continue;
      const F = marcoEn(sP, ORILLA + 1.0), q = F.P(0, 0, 0);
      tubo(D, [q[0], y, q[2]], [q[0], 4.5, q[2]], 0.1, 0.06, 6, negroF, negroF);
      cajaO(D, F, -0.04, 4.36, -1.1, 0.04, 4.44, 1.1, negroF);
      for (const b of [-1.05, 1.05]) { cajaO(D, F, -0.18, 3.95, b - 0.18, 0.18, 4.36, b + 0.18, luz); cajaO(D, F, -0.24, 4.36, b - 0.24, 0.24, 4.46, b + 0.24, negroF); lamparas.push([...F.P(0, 4.15, b), y]); }
      bloque(q[0], q[2], 0.2);
    }
    // ------------------------------ bancas viendo al mar (el respaldo hacia la calle)
    for (let sP = 25; sP < largo - 20; sP += 44) {
      if (ocupado(sP, 4)) continue;
      const F = marcoEn(sP, A - 1.1);
      cajaO(D, F, -0.95, 0.44, -0.24, 0.95, 0.52, 0.24, madera);
      cajaO(D, F, -0.95, 0.6, -0.3, 0.95, 0.98, -0.24, madera);
      for (const a of [-0.8, 0.8]) cajaO(D, F, a - 0.05, y, -0.26, a + 0.05, 0.6, 0.22, negroF);
      cajas.push(aabbDe(F, -1, -0.32, 1, 0.3));
    }
    // ------------------------------ sombrillas y toallas en la arena
    const telas = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#f3efe6'].map(H);
    for (let sP = 20 + rng() * 20; sP < largo - 10; sP += 38 + rng() * 30) {
      if (Math.abs(sP - sMuelle) < 12) continue;
      const lado = A + 5 + rng() * (marD0 - A - 12), F = marcoEn(sP, lado), q = F.P(0, 0, 0), tela = telas[Math.floor(rng() * telas.length)];
      tubo(D, [q[0], 0, q[2]], [q[0], 2.3, q[2]], 0.04, 0.04, 4, blanco, blanco);
      tubo(D, [q[0], 1.85, q[2]], [q[0], 2.45, q[2]], 1.35, 0.05, 8, tela, aclarar(tela, 0.1));
      cajaO(D, F, -0.5, 0, 0.9, 0.5, 0.03, 2.5, telas[Math.floor(rng() * telas.length)]);
    }

    // ------------------------------ los edificios de enfrente: casas de uno y dos pisos, con calles que cruzan y tres hoteles
    const hoteles = [0.27, 0.53, 0.72].map((f) => Math.round(f * largo));
    const hotel = (sH, alto, pared) => {
      const Aw = 20, Bd = 14, F = marcoEn(sH, -(12 + Bd / 2), -1), ub = F.ub, fr = -Bd / 2 - 0.02;
      cajaO(D, F, -Aw / 2, 0, -Bd / 2, Aw / 2, alto, Bd / 2, pared, aclarar(pared, 0.05));
      cajaO(D, F, -Aw / 2 - 0.2, alto, -Bd / 2 - 0.2, Aw / 2 + 0.2, alto + 0.5, Bd / 2 + 0.2, aclarar(pared, 0.1));
      D.poli([F.P(-Aw / 2 + 2, 0.2, fr), F.P(Aw / 2 - 2, 0.2, fr), F.P(Aw / 2 - 2, 2.9, fr), F.P(-Aw / 2 + 2, 2.9, fr)], [-ub[0], 0, -ub[1]], C.cristal);
      for (let yv = 4; yv < alto - 1.6; yv += 3) {
        D.poli([F.P(-Aw / 2 + 0.8, yv, fr), F.P(Aw / 2 - 0.8, yv, fr), F.P(Aw / 2 - 0.8, yv + 1.6, fr), F.P(-Aw / 2 + 0.8, yv + 1.6, fr)], [-ub[0], 0, -ub[1]], C.cristal);
        cajaO(D, F, -Aw / 2 + 0.5, yv - 0.35, -Bd / 2 - 0.9, Aw / 2 - 0.5, yv - 0.2, -Bd / 2, blanco);
      }
      cajas.push(aabbDe(F, -Aw / 2, -Bd / 2, Aw / 2, Bd / 2));
    };
    hotel(hoteles[0], 24, H('#f4d6c6')); hotel(hoteles[1], 30, H('#f1e4c8')); hotel(hoteles[2], 21, H('#8fb8a9'));
    for (let sP = 26; sP < largo - 312;) {
      const Aw = 8.5 + rng() * 5.5, sC = sP + Aw / 2;
      const h = hoteles.find((x) => sP + Aw > x - 12 && sP < x + 12);
      if (h !== undefined) { sP = h + 13; continue; }
      if (enCruce(sC, Aw / 2 + 5)) { sP += 4; continue; }                         // frente a cada cruce, una calle
      if (rng() < 0.12) { sP += 13; continue; }                                    // y otras calles que llegan al malecón
      const Bd = 9 + rng() * 3, alto = rng() < 0.45 ? 6.5 + rng() * 0.6 : 3.6 + rng() * 0.7;
      const F = marcoEn(sC, -(11.4 + Bd / 2), -1);
      casa(D, F, Aw, Bd, alto, rng);
      cajas.push(aabbDe(F, -Aw / 2, -Bd / 2, Aw / 2, Bd / 2));
      sP += Aw + 0.3 + rng() * 1.2;
    }

    // ------------------------------ un tope antes de cada cruce peatonal, en los dos sentidos
    for (const c of cruces) for (const dS of [-9, 9]) {
      const F = marcoEn(c + dS, 0);
      topes.push(aabbDe(F, -0.5, -CARRIL, 0.5, CARRIL));
      for (let k = 0; k < 9; k++) cajaO(D, F, -0.45, 0, -CARRIL + k * 0.8, 0.45, 0.09, -CARRIL + (k + 1) * 0.8, k % 2 ? C.negro : C.amarillo);
    }

    // ------------------------------ el muelle de madera, con barandal, un farol en la punta y dos lanchas amarradas
    {
      const F = marcoEn(sMuelle, 0), b0 = A + 0.05, b1 = marD0 + 75;
      cajaO(D, F, -1.7, 0.86, b0, 1.7, 1.0, b1, madera, aclarar(madera, 0.06), maderaO);
      for (let b = b0 + 3; b <= b1; b += 6) for (const a of [-1.55, 1.55]) {
        const q = F.P(a, 0, b);
        tubo(D, [q[0], -0.6, q[2]], [q[0], 0.88, q[2]], 0.15, 0.15, 6, maderaO, maderaO);
        tubo(D, [q[0], 1.0, q[2]], [q[0], 1.9, q[2]], 0.06, 0.06, 4, madera, madera);
      }
      for (const a of [-1.55, 1.55]) cajaO(D, F, a - 0.06, 1.8, b0 + 3, a + 0.06, 1.92, b1, madera);
      const qf = F.P(0, 0, b1 - 1);
      tubo(D, [qf[0], 1.0, qf[2]], [qf[0], 3.6, qf[2]], 0.08, 0.06, 6, negroF, negroF);
      cajaO(D, crearMarco(qf[0], qf[2], F.ua, F.ub), -0.22, 3.6, -0.22, 0.22, 4.1, 0.22, luz, negroF);
      lamparas.push([qf[0], 3.85, qf[2], 1.0]);
      for (const [a, b, col] of [[3.7, b1 - 8, H('#2b5d8a')], [-3.9, b1 - 22, H('#c0392b')]]) {
        cajaO(D, F, a - 1.1, 0.12, b - 3, a + 1.1, 0.75, b + 3, blanco, aclarar(blanco, 0.02), col);
        cajaO(D, F, a - 1.13, 0.42, b - 3.02, a + 1.13, 0.58, b + 3.02, col);
        cajaO(D, F, a - 0.7, 0.75, b - 0.6, a + 0.7, 0.95, b + 0.6, madera);           // el asiento
        D.poli([F.P(a - 1.1, 0.75, b + 3), F.P(a + 1.1, 0.75, b + 3), F.P(a, 0.75, b + 4.4)], [0, 1, 0], blanco); // la proa
        for (const sa of [-1, 1]) D.doble([F.P(a + sa * 1.1, 0.12, b + 3), F.P(a + sa * 1.1, 0.75, b + 3), F.P(a, 0.75, b + 4.4)], [F.ua[0] * sa, 0, F.ua[1] * sa], col);
      }
    }

    // ------------------------------ el faro en la punta: una isla de roca y la torre blanca con franjas rojas
    {
      const p = puntoEn(largo), t = [-Math.sin(p.rumbo), -Math.cos(p.rumbo)], d = derecha(p.rumbo);
      const fx = p.x + t[0] * 70 + d[0] * 64, fz = p.z + t[1] * 70 + d[1] * 64, roca = H('#7d776c'), rocaC = H('#a19a8c');
      tubo(D, [fx, -0.6, fz], [fx, 3.4, fz], 15, 6.5, 9, mul(roca, 0.9), rocaC, 0, 0.3);
      tubo(D, [fx, 3.4, fz], [fx, 3.6, fz], 6.5, 0.1, 9, rocaC, rocaC);
      for (const [ox, oz, r, h2] of [[12, -9, 5, 2.4], [-11, 10, 4, 1.8], [9, 13, 3.4, 1.5], [-14, -6, 3, 1.3]]) tubo(D, [fx + ox, -0.6, fz + oz], [fx + ox, h2, fz + oz], r, r * 0.35, 7, roca, rocaC, 0, ox);
      const tramosF = [[3.5, 7.5, 2.2, 1.95, blanco], [7.5, 11.5, 1.95, 1.7, C.rojo], [11.5, 15.5, 1.7, 1.48, blanco], [15.5, 19.4, 1.48, 1.28, C.rojo]];
      for (const [y0, y1, r0, r1, col] of tramosF) tubo(D, [fx, y0, fz], [fx, y1, fz], r0, r1, 14, col, col);
      tubo(D, [fx, 19.4, fz], [fx, 19.75, fz], 2.0, 2.0, 14, negroF, negroF);                 // el balcón
      tubo(D, [fx, 19.75, fz], [fx, 21.6, fz], 1.05, 1.05, 10, luz, luz);                     // la linterna
      tubo(D, [fx, 21.6, fz], [fx, 21.7, fz], 1.35, 1.35, 10, C.rojo, C.rojo);
      tubo(D, [fx, 21.7, fz], [fx, 23.3, fz], 1.35, 0.12, 10, C.rojo, oscurecer(C.rojo, 0.1)); // el techo
      const Fc = crearMarco(fx + t[0] * 3.6, fz + t[1] * 3.6, t, d);
      cajaO(D, Fc, -1.6, 3.4, -2.2, 1.6, 6.2, 2.2, blanco, C.rojo);                          // la casita del farero
    }
    void y;
  }

  /** Una casita de pueblo: paredes de colores, techo de tejas o azotea con tinaco, puerta y ventanas hacia el camino. */
  function casa(D, F, A, Bd, alto, rng) {
    const pared = FACHADAS[Math.floor(rng() * FACHADAS.length)], puerta = PUERTAS[Math.floor(rng() * PUERTAS.length)], toldo = TOLDOS[Math.floor(rng() * TOLDOS.length)];
    const a0 = -A / 2, a1 = A / 2, b0 = -Bd / 2, b1 = Bd / 2, ub = F.ub, ua = F.ua, P = F.P;
    cajaO(D, F, a0, 0, b0, a1, alto, b1, pared, aclarar(pared, 0.04));
    cajaO(D, F, a0 - 0.05, 0, b0 - 0.05, a1 + 0.05, 0.55, b1 + 0.05, oscurecer(pared, 0.18)); // zócalo
    if (rng() < 0.55) { // dos aguas con tejas (cumbrera a lo largo del camino)
      const h = 1.5, teja = variar(H('#b5502f'), rng, 0.08), bm = 0;
      const ya = alto, yr = alto + h, ex = 0.4;
      D.poli([P(a0 - ex, ya, b0 - ex), P(a1 + ex, ya, b0 - ex), P(a1 + ex, yr, bm), P(a0 - ex, yr, bm)], [-ub[0], 0.8, -ub[1]], teja);
      D.poli([P(a0 - ex, ya, b1 + ex), P(a0 - ex, yr, bm), P(a1 + ex, yr, bm), P(a1 + ex, ya, b1 + ex)], [ub[0], 0.8, ub[1]], oscurecer(teja, 0.1));
      for (const sa of [-1, 1]) D.poli([P(sa * A / 2, ya, b0), P(sa * A / 2, ya, b1), P(sa * A / 2, yr - 0.05, bm)], [ua[0] * sa, 0, ua[1] * sa], pared);
    } else { // azotea con pretil y tinaco
      cajaO(D, F, a0 - 0.1, alto, b0 - 0.1, a1 + 0.1, alto + 0.35, b1 + 0.1, aclarar(pared, 0.08), oscurecer(pared, 0.25));
      const q = P(rng() * A * 0.4 - A * 0.2, alto + 0.35, rng() * Bd * 0.4 - Bd * 0.2);
      tubo(D, [q[0], q[1], q[2]], [q[0], q[1] + 1.1, q[2]], 0.55, 0.55, 8, H('#2b2e33'), H('#3d4147'), 0.15);
    }
    // frente (hacia el camino = −ub): puerta, ventanas y toldo
    const fr = (a, y, b = b0 - 0.012) => P(a, y, b);
    const quadF = (aa0, y0, aa1, y1, c, e = 0) => D.poli([fr(aa0, y0, b0 - 0.012 - e), fr(aa1, y0, b0 - 0.012 - e), fr(aa1, y1, b0 - 0.012 - e), fr(aa0, y1, b0 - 0.012 - e)], [-ub[0], 0, -ub[1]], c);
    const am = (rng() - 0.5) * A * 0.25;
    quadF(am - 0.55, 0, am + 0.55, 2.15, puerta, 0.005);
    for (const sa of [-1, 1]) {
      const wa = sa * A * 0.3 + am * 0.3;
      quadF(wa - 0.7, 1.05, wa + 0.7, 2.25, C.blanco, 0.004); quadF(wa - 0.6, 1.15, wa + 0.6, 2.15, C.cristal, 0.008);
    }
    if (alto > 5) for (const sa of [-1, 0, 1]) { const wa = sa * A * 0.3; quadF(wa - 0.6, 4.2, wa + 0.6, 5.4, C.blanco, 0.004); quadF(wa - 0.5, 4.3, wa + 0.5, 5.3, C.cristal, 0.008); }
    if (rng() < 0.6) D.poli([fr(a0 + 0.4, 2.55, b0 - 0.012), fr(a1 - 0.4, 2.55, b0 - 0.012), fr(a1 - 0.4, 2.3, b0 - 1.4), fr(a0 + 0.4, 2.3, b0 - 1.4)], [-ub[0] * 0.3, 1, -ub[1] * 0.3], toldo);
  }

  // ---------------------------------------------------------------------------------- armado final con presupuesto de vértices
  const protos = crearProtos(crearRng(sem ^ 0x7f4a7c15));
  const carreteraMalla = construirCarretera();
  const sueloMalla = construirSuelo();
  const marMalla = construirMar();
  const detallesMalla = construirDetalles(protos);
  const { malla: paisajeMalla, cajas: cajasPaisaje } = construirPaisaje(1, protos);
  for (const c of cajasPaisaje) cajas.push(c);

  const mallas = { suelo: sueloMalla, carretera: carreteraMalla, paisaje: paisajeMalla, detalles: detallesMalla };
  if (marMalla) mallas.mar = marMalla;

  return {
    tipo: 'carretera', estilo: sierra ? 'montana' : dunas ? 'desierto' : malecon ? 'malecon' : ruinas ? 'arqueologica' : 'carretera', semilla, origen, destino, km, largo, paisaje, costa, aguaD: costa ? marD0 : null, aguaS0: costa ? costaS0 : null, // aguaD: a cuántos metros del centro empieza el agua (para que nadie camine al mar)
    tunel: tunel && { s0: tunel.s0, s1: tunel.s1, ancho: tunel.ancho }, miradores: miradores.map((mi) => ({ s: mi.s, s0: mi.s0, s1: mi.s1, lado: mi.lado })),
    paradores: paradores.map((pa) => ({ s: pa.s, s0: pa.s0, s1: pa.s1, lado: pa.lado })), dunas: zonaDunas && { s0: zonaDunas.s0, s1: zonaDunas.s1, limite: LIM_DUNAS },
    ruinas: ruinas ? { estacionamiento: { s: estacion.s, s0: estacion.s0, s1: estacion.s1, lado: 1 }, piramides: piramides.map((q) => ({ ...q })) } : null,
    malecon: malecon ? { cruces: cruces.slice(), muelle: sMuelle, paseo: [ORILLA, ORILLA + PASEO], agua: marD0, limite: LIM_MALECON } : null,
    trazo: (() => { const t = new Float32Array((m + 1) * 2); for (let i = 0; i <= m; i++) { t[2 * i] = X[i]; t[2 * i + 1] = Z[i]; } return t; })(),
    puntoEn, proyectar, superficie,
    limites, salida, tramos, caseta, senales, letreros, meta, cajas, topes, paradas, lamparas,
    cruces: [], lineasAlto: [], focos: [], zonas: [],
    mallas,
  };
}
