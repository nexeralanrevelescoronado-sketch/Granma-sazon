// Pistas de carreras de «Manejar por México» (SPEC-manejo-carreras §2): arrancones de 201 y 402 m (dos carriles, árbol de luces) y tres
// circuitos cerrados (El Óvalo, Circuito de las Curvas y Calle cerrada del Centro) con tribunas, señales, banderas y papel picado.
//
// Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador. Determinista: la forma de cada pista es fija y la `semilla` solo
// cambia detalles (colores de la gente, árboles, banderitas). Nunca se usa Math.random.
//
// CONVENCIONES (SPEC-manejo §2): 1 unidad = 1 m, +y arriba, norte = −z, este = +x. Rumbo r: adelante = (−sin r, 0, −cos r), crece al girar a
// la izquierda. La derecha de quien avanza con rumbo r es (cos r, 0, −sin r). `lado` > 0 = a la derecha viendo hacia donde avanza la pista.
//
// Decisiones propias (dentro del contrato):
//  · Todas las pistas empiezan en (0, 0) mirando al NORTE y su recta de salida es exactamente norte-sur: así las tribunas, la torre, el
//    pórtico y los letreros de la salida son cajas alineadas a los ejes (las cajas del juego son siempre alineadas a los ejes).
//  · Los circuitos son trayectos exactos (rectas y arcos de círculo, o un polígono con las esquinas redondeadas) muestreados cada ~2 m
//    (el paso es largo/N, N entero, para cerrar justo). `puntoEn(s).rumbo` NO se envuelve: sigue creciendo (o bajando) ±2π por vuelta, continuo
//    también en s < 0 (≈ 0 en la recta de salida) y s ≥ largo; quien compare rumbos con el de un auto debe normalizar la diferencia a (−π, π].
//  · Lo que está en curvas o en diagonal se pone lejos (≥ 10 m de la orilla) o con cuadritos de 0,6 m, nunca como una caja larga.
//  · Parrilla de circuito: filas de 2 a s = −6 y −14, en lado ±3,2 (así hay ≥ 6 m entre autos). El jugador sale por dentro de la última fila.
//    Árbol de luces: `rumbo` = hacia donde MIRAN las luces (hacia quien sale: π, porque la pista corre al norte). Cada luz trae además
//    `lado` (−1 | +1: el carril o lado del árbol al que pertenece).
//  · Extras sin costo para quien no los use: `semilla`, `curvas` (lista de arcos {s0, s1, radio, giro (+1 izq / −1 der), angulo}), `paso`.
//  · Letreros: cifras y pictogramas de bloques (flechas, cuadros, chevrones) y las letras M, E, T, A de «META»: sin fuentes ni marcas.
import { m4, clamp } from '../camino/mates.js';
import { color, montana, unir, transformar, cilindro, esfera } from '../camino/mallas.js';
import { crearMar } from './mar.js';

// ------------------------------------------------------------------------------------------------ catálogo
export const PISTAS = [
  { id: 'arrancon-201', nombre: { es: 'Arrancón de 201 m', en: '201 m drag strip' }, clase: 'arrancon',
    descripcion: { es: 'Dos carriles, una recta corta y el árbol de luces. ¡Sal con la verde!', en: 'Two lanes, a short straight and the light tree. Go on green!' } },
  { id: 'arrancon-402', nombre: { es: 'Arrancón de 402 m', en: '402 m drag strip' }, clase: 'arrancon',
    descripcion: { es: 'La recta larga de un cuarto de milla: acelera a fondo y frena en la zona de frenado.', en: 'The long quarter-mile straight: floor it and brake in the stopping zone.' } },
  { id: 'ovalo', nombre: { es: 'El Óvalo', en: 'The Oval' }, clase: 'circuito',
    descripcion: { es: 'Dos rectas largas y dos curvas amplias. Tres vueltas contra tres rivales.', en: 'Two long straights and two wide turns. Three laps against three rivals.' } },
  { id: 'curvas', nombre: { es: 'Circuito de las Curvas', en: 'Curves Circuit' }, clase: 'circuito',
    descripcion: { es: 'Curvas abiertas, curvas cerradas y una chicana. Dos vueltas, ¡frena a tiempo!', en: 'Wide turns, tight turns and a chicane. Two laps, brake in time!' } },
  { id: 'calle', nombre: { es: 'Calle cerrada del Centro', en: 'Downtown Closed Street' }, clase: 'circuito',
    descripcion: { es: 'Las calles del Centro cerradas para la fiesta: esquinas redondas y casas de colores.', en: 'Downtown streets closed for the party: round corners and colorful houses.' } },
  { id: 'regata', nombre: { es: 'Regata de la Bahía', en: 'Bay Regatta' }, clase: 'circuito', agua: true,
    descripcion: { es: 'En lancha o moto acuática por mar abierto: sigue las boyas, dos vueltas contra tres rivales.', en: 'By motorboat or water bike on open sea: follow the buoys, two laps against three rivals.' } },
  { id: 'rio-cascada', nombre: { es: 'Río de la Cascada', en: 'Waterfall River' }, clase: 'circuito', agua: true, objetos: true,
    descripcion: { es: 'Tres vueltas por un río con cueva, cascada, rampas y piñatitas de premio. ¡A pasar por debajo del agua!', en: 'Three laps down a river with a cave, a waterfall, ramps and prize piñatas. Drive right under the falls!' } },
  { id: 'feria', nombre: { es: 'Circuito de la Feria', en: 'Fair Circuit' }, clase: 'circuito', objetos: true,
    descripcion: { es: 'Tres vueltas por la feria con túnel, cascada, rampas y piñatitas de premio. ¡Hay rueda de la fortuna y papel picado!', en: 'Three laps through the fair with a tunnel, a waterfall, ramps and prize piñatas. Look for the big wheel and the paper flags!' } },
];

const PI = Math.PI, TAU = PI * 2;
const PASO = 2;                      // paso del trazo (m)
const D0 = 80;                       // la salida está a 80 m del inicio de la recta principal de los circuitos
const num = (x, d) => (Number.isFinite(x) ? x : d);
const mod = (a, n) => ((a % n) + n) % n;

// ------------------------------------------------------------------------------------------------ definiciones
// Polígonos en (x este, n norte). El primer lado va siempre al norte. Los radios son por vértice.
const DEFS = {
  'arrancon-201': { id: 'arrancon-201', clase: 'arrancon', largo: 201, vueltas: 1, rivales: 1, ancho: 10 },
  'arrancon-402': { id: 'arrancon-402', clase: 'arrancon', largo: 402, vueltas: 1, rivales: 1, ancho: 10 },
  ovalo: {
    id: 'ovalo', clase: 'circuito', vueltas: 3, rivales: 3, ancho: 12, acot: 9,
    cmds: [['r', 380], ['a', 110, PI], ['r', 380], ['a', 110, PI]],
  },
  curvas: {
    id: 'curvas', clase: 'circuito', vueltas: 2, rivales: 3, ancho: 12, acot: 9, chicana: [4, 5],
    verts: [[0, 0], [0, 560], [300, 640], [520, 480], [560, 260], [500, 200], [560, 40], [300, -60]],
    radios: [70, 90, 60, 120, 45, 45, 70, 40],
  },
  calle: {
    id: 'calle', clase: 'circuito', vueltas: 2, rivales: 3, ancho: 11, acot: 7.5, calle: true,
    verts: [[0, 0], [0, 400], [330, 400], [330, 200], [200, 200], [200, 0]],
    radios: [20, 20, 20, 20, 20, 20],
  },
  // regata: en el mar de crearMar, al norte de la bahía (z −260…−600), en agua honda: el faro queda al oeste y la roca grande
  // en medio del circuito, lejos de las boyas
  regata: {
    id: 'regata', clase: 'circuito', agua: true, vueltas: 2, rivales: 3, ancho: 24, acot: 24,
    verts: [[-250, 260], [-250, 600], [60, 560], [290, 600], [290, 280], [30, 320]],
    radios: [60, 60, 90, 60, 60, 90],
  },
  // río de la cascada: al este de la bahía (x 450…630), en agua honda, lejos de la regata (que va al norte-oeste) y de las islas
  'rio-cascada': {
    id: 'rio-cascada', clase: 'circuito', agua: true, objetos: true, vueltas: 3, rivales: 3, ancho: 24, acot: 24,
    verts: [[450, -60], [450, 630], [570, 630], [630, 550], [630, 0], [570, -60]],
    radios: [60, 70, 90, 90, 90, 70],
  },
  // feria: pasos al norte, un escalón al este y vuelta por el sur; todas las rectas corren al norte-sur o al este-oeste
  feria: {
    id: 'feria', clase: 'circuito', objetos: true, vueltas: 3, rivales: 3, ancho: 12, acot: 9,
    verts: [[0, 0], [0, 520], [300, 520], [300, 330], [560, 330], [560, 0]],
    radios: [70, 70, 60, 60, 60, 70],
  },
};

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

// ------------------------------------------------------------------------------------------------ colores
const H = color.hex, mezcla = color.mezclar, aclarar = color.aclarar, oscurecer = color.oscurecer;
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const lm = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function variar(c, rng, k = 0.07) { const t = (rng() - 0.5) * 2 * k; return t >= 0 ? aclarar(c, t) : oscurecer(c, -t); }
const C = {
  asfalto: H('#3b3e43'), grava: H('#8d8672'), banqueta: H('#a8a39a'), concreto: H('#9a978f'), blanco: H('#f2f0e8'), negro: H('#1d1f23'),
  rojo: H('#c0392b'), amarillo: H('#e9b824'), verde: H('#2f8f4e'), azul: H('#1f5fa8'), gris: H('#6a6e74'), metal: H('#7d838b'),
  arena: H('#e3cf9d'), hule: H('#2c2e32'), naranja: H('#f0731c'), cristal: H('#31465e'), crema: H('#f1e4c8'),
};
const PAPEL = ['#d6407f', '#e9c46a', '#2f6f4e', '#4f78b3', '#e07a5f', '#8fb8a9', '#c9a0dc', '#f4a261'].map(H);
const GENTE = ['#d6407f', '#e9c46a', '#2f8f4e', '#4f78b3', '#e07a5f', '#8fb8a9', '#c9a0dc', '#f4d6c6', '#b9573a', '#fff1c2', '#6aa3b5', '#a63d2f'].map(H);
const PIELES = ['#f1c9a5', '#d9a37a', '#b57a52', '#8a5a3a', '#e8b98f'].map(H);
const FACHADAS = ['#f1e4c8', '#e8c98f', '#d9a23f', '#c4653f', '#e07a5f', '#d6407f', '#4f78b3', '#6aa3b5', '#5f9f6e', '#e9c46a', '#a8c58a', '#b9573a', '#f4d6c6', '#8fb8a9', '#e6b0a0', '#c9a0dc'].map(H);

// ------------------------------------------------------------------------------------------------ constructor de mallas
/** Acumula caras planas (cada cara con su normal) y las pasa a arreglos tipados con el formato de mallas.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  _v(x, y, z, nx, ny, nz, c) {
    this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  /** Polígono convexo plano con un color por vértice (`cs` = lista) o uno solo (`cs` = [r,g,b]). `hint` = hacia dónde mira. */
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
  /** Visible por los dos lados (banderitas). */
  doble(pts, hint, cs) { this.poliC(pts, hint, cs); this.poliC(pts, [-hint[0], -hint[1], -hint[2]], cs); }
  /** Rectángulo plano en el suelo (mira hacia arriba) a la altura y. */
  suelo(x0, z0, x1, z1, y, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const i = this.n;
    this._v(x0, y, z1, 0, 1, 0, c); this._v(x1, y, z1, 0, 1, 0, c); this._v(x1, y, z0, 0, 1, 0, c); this._v(x0, y, z0, 0, 1, 0, c);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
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
  /** Copia una malla pequeña (con `n`) con posición, giro, escala y tinte multiplicativo. */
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
const proto = (m) => { m.n = m.pos.length / 3; return m; };

// ------------------------------------------------------------------------------------------------ marcos orientados
/** Marco local: `ua` a lo largo, `ub` a lo ancho (vectores unitarios en x,z). P(a, y, b) = punto del mundo. */
function crearMarco(x, z, ua, ub) {
  const P = (a, y, b) => [x + ua[0] * a + ub[0] * b, y, z + ua[1] * a + ub[1] * b];
  return { x, z, ua, ub, P };
}
/** Caja orientada: de (a0,y0,b0) a (a1,y1,b1), con color `c` (y opcionalmente `cTop`). */
function cajaO(B, F, a0, y0, b0, a1, y1, b1, c, cTop) {
  if (a0 > a1) [a0, a1] = [a1, a0];
  if (y0 > y1) [y0, y1] = [y1, y0];
  if (b0 > b1) [b0, b1] = [b1, b0];
  const P = F.P, { ua, ub } = F;
  B.poli([P(a0, y1, b0), P(a1, y1, b0), P(a1, y1, b1), P(a0, y1, b1)], [0, 1, 0], cTop || c);
  B.poli([P(a1, y0, b0), P(a1, y0, b1), P(a1, y1, b1), P(a1, y1, b0)], [ua[0], 0, ua[1]], c);
  B.poli([P(a0, y0, b0), P(a0, y0, b1), P(a0, y1, b1), P(a0, y1, b0)], [-ua[0], 0, -ua[1]], c);
  B.poli([P(a0, y0, b1), P(a1, y0, b1), P(a1, y1, b1), P(a0, y1, b1)], [ub[0], 0, ub[1]], c);
  B.poli([P(a0, y0, b0), P(a1, y0, b0), P(a1, y1, b0), P(a0, y1, b0)], [-ub[0], 0, -ub[1]], c);
}
/** Caja alineada a los ejes que encierra el rectángulo (a0..a1, b0..b1) del marco. */
function aabbDe(F, a0, b0, a1, b1) {
  const q = [F.P(a0, 0, b0), F.P(a1, 0, b0), F.P(a1, 0, b1), F.P(a0, 0, b1)];
  return { x0: Math.min(...q.map((p) => p[0])), z0: Math.min(...q.map((p) => p[2])), x1: Math.max(...q.map((p) => p[0])), z1: Math.max(...q.map((p) => p[2])) };
}

// ------------------------------------------------------------------------------------------------ cifras y letras de bloques (3×5)
const GLIFOS = {
  0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001',
  5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111',
  M: '101111111101101', E: '111100110100111', T: '111010010010010', A: '010101111101101',
};
/** Dibuja `texto` (cifras o META) en bloques: `pl(pts, c)` pinta un polígono con puntos [a, y]. Centrado en (cx, cy). */
function cifras(pl, texto, cx, cy, celda, c) {
  const t = String(texto).split('').filter((ch) => GLIFOS[ch]).join('');
  if (!t) return;
  const ancho = t.length * 3 * celda + (t.length - 1) * celda, a0 = cx - ancho / 2;
  for (let d = 0; d < t.length; d++) {
    const m = GLIFOS[t[d]], ox = a0 + d * 4 * celda;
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

// ------------------------------------------------------------------------------------------------ trayectos exactos (rectas y arcos)
/** Segmentos { t: 'r'|'a', x, z, r, len, k, s0 } a partir de comandos [['r', largo], ['a', radio, ángulo con signo (+ = izquierda)]]. */
function segsDeComandos(cmds) {
  const segs = [];
  let x = 0, z = 0, r = 0, s = 0;
  for (const c of cmds) {
    if (c[0] === 'r') {
      segs.push({ t: 'r', x, z, r, len: c[1], k: 0, s0: s });
      x += -Math.sin(r) * c[1]; z += -Math.cos(r) * c[1]; s += c[1];
    } else {
      const R = c[1], ang = c[2], k = Math.sign(ang) / R, len = R * Math.abs(ang);
      segs.push({ t: 'a', x, z, r, len, k, s0: s, radio: R, ang: Math.abs(ang), giro: Math.sign(ang) });
      x += (Math.cos(r + k * len) - Math.cos(r)) / k; z -= (Math.sin(r + k * len) - Math.sin(r)) / k; r += k * len; s += len;
    }
  }
  return segs;
}
/** Polígono con las esquinas redondeadas (cierra exacto). verts en (x, n). Empieza en el primer lado, después de la esquina 0. */
function segsDePoligono(V, R) {
  const n = V.length, P = V.map(([x, nn]) => [x, -nn]), rum = [], lado = [];
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1];
    lado[i] = Math.hypot(dx, dz); rum[i] = Math.atan2(-dx, -dz);
  }
  const giro = [], tg = [];
  for (let i = 0; i < n; i++) {
    let d = rum[i] - rum[(i - 1 + n) % n];
    while (d > PI) d -= TAU;
    while (d <= -PI) d += TAU;
    giro[i] = d; tg[i] = R[i] * Math.tan(Math.abs(d) / 2);
  }
  const cmds = [], quedan = [];
  for (let i = 0; i < n; i++) {
    const largoRecta = lado[i] - tg[i] - tg[(i + 1) % n];
    quedan.push(largoRecta);
    cmds.push(['r', largoRecta]);
    cmds.push(['a', R[(i + 1) % n], giro[(i + 1) % n]]);
  }
  const segs = segsDeComandos(cmds);
  // los arcos se numeran con el vértice al que pertenecen (para saber cuál es la chicana)
  let q = 0;
  for (const sg of segs) if (sg.t === 'a') { sg.v = (q + 1) % n; q++; }
  const ini = P[0], t0 = tg[0], d = [-Math.sin(rum[0]), -Math.cos(rum[0])];
  const desx = ini[0] + d[0] * t0 - segs[0].x, desz = ini[1] + d[1] * t0 - segs[0].z;
  for (const sg of segs) { sg.x += desx; sg.z += desz; }
  segs.minimo = Math.min(...quedan);
  return segs;
}
function evalSegs(segs, s) {
  let i = 0;
  while (i < segs.length - 1 && s >= segs[i + 1].s0) i++;
  const g = segs[i], u = s - g.s0;
  if (g.t === 'r') return { x: g.x - Math.sin(g.r) * u, z: g.z - Math.cos(g.r) * u, T: g.r };
  return { x: g.x + (Math.cos(g.r + g.k * u) - Math.cos(g.r)) / g.k, z: g.z - (Math.sin(g.r + g.k * u) - Math.sin(g.r)) / g.k, T: g.r + g.k * u };
}

// ------------------------------------------------------------------------------------------------ geometría: arrancón (recta al norte)
function crearGeoRecta(largo) {
  const S0 = -60, S1 = largo + 300;
  const puntoEn = (s) => ({ x: 0, z: -clamp(num(s, 0), S0, S1), rumbo: 0 });
  const trazo = [];
  for (let s = S0; s <= S1 + 1e-9; s += PASO) trazo.push(0, -s);
  return {
    cerrada: false, largo, S0, S1, paso: PASO, puntoEn,
    lateral: (s, lado) => ({ x: lado, z: -clamp(num(s, 0), S0, S1), rumbo: 0 }),
    proyectar: (x, z) => ({ s: -num(z, 0), lado: num(x, 0), tx: 0, tz: -1 }),
    cerca: (x, z) => { const s = clamp(-z, S0, S1); return { s: -z, dist: Math.hypot(x, z + s), lado: x }; },
    curvaturaEn: () => 0,
    superficie: (x) => { const d = Math.abs(num(x, 0)); return d <= 5 ? 'asfalto' : d <= 6.5 ? 'acotamiento' : 'tierra'; },
    trazo: Float32Array.from(trazo),
    limites: { x0: -120, z0: -S1 - 120, x1: 120, z1: -S0 + 120 },
    pts: [[0, -S0], [0, -S1]],
    curvas: [], enRecta: () => true,
  };
}

// ------------------------------------------------------------------------------------------------ geometría: circuito cerrado
function crearGeoCircuito(segs, semiAsfalto, semiAcot, enSuLugar = false) {
  const ult = segs[segs.length - 1], total = ult.s0 + ult.len;
  const giroTotal = segs.reduce((a, g) => a + g.k * g.len, 0);
  const N = Math.round(total / PASO), paso = total / N, largo = total;
  const X = new Float64Array(N + 1), Z = new Float64Array(N + 1), T = new Float64Array(N + 1);
  for (let i = 0; i <= N; i++) {
    let sp = D0 + i * paso, extra = 0;
    if (sp >= total) { sp -= total; extra = giroTotal; }
    const p = evalSegs(segs, sp);
    X[i] = p.x; Z[i] = p.z; T[i] = p.T + extra;
  }
  // la salida va en el origen; la regata se queda donde está su polígono (en mar abierto, lejos de las islas)
  const ox = enSuLugar ? 0 : X[0], oz = enSuLugar ? 0 : Z[0];
  for (let i = 0; i <= N; i++) { X[i] -= ox; Z[i] -= oz; }
  const T0 = T[0];
  if (Math.abs(T0) > 1e-9) for (let i = 0; i <= N; i++) T[i] -= T0; // la recta principal mira al norte
  const arcos = segs.filter((g) => g.t === 'a').map((g) => ({
    s0: mod(g.s0 - D0, largo), s1: mod(g.s0 - D0, largo) + g.len, radio: g.radio, giro: g.giro, angulo: g.ang, v: g.v,
  }));
  const rectas = segs.filter((g) => g.t === 'r').map((g) => ({ s0: g.s0 - D0, len: g.len }));
  const puntoEn = (s) => {
    const s0 = num(s, 0), vueltas = Math.floor(s0 / largo), ss = s0 - vueltas * largo, i = Math.min(Math.floor(ss / paso), N - 1), u = (ss - i * paso) / paso;
    // el rumbo sigue creciendo (o bajando) vuelta tras vuelta: en s < 0 vale ≈ 0 en la recta de salida y en s ≥ largo ≈ ±2π
    return { x: X[i] + (X[i + 1] - X[i]) * u, z: Z[i] + (Z[i + 1] - Z[i]) * u, rumbo: T[i] + (T[i + 1] - T[i]) * u + vueltas * giroTotal };
  };
  const lateral = (s, lado) => { const p = puntoEn(s), r = p.rumbo; return { x: p.x + Math.cos(r) * lado, z: p.z - Math.sin(r) * lado, rumbo: r }; };
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < N; i++) { minX = Math.min(minX, X[i]); maxX = Math.max(maxX, X[i]); minZ = Math.min(minZ, Z[i]); maxZ = Math.max(maxZ, Z[i]); }
  const limites = { x0: minX - 120, z0: minZ - 120, x1: maxX + 120, z1: maxZ + 120 };
  // rejilla de segmentos (celdas de 40 m)
  const CELDA = 40, rej = new Map();
  const clave = (ix, iz) => (ix + 4000) * 8192 + (iz + 4000);
  for (let i = 0; i < N; i++) {
    const ix0 = Math.floor((Math.min(X[i], X[i + 1]) - limites.x0) / CELDA), ix1 = Math.floor((Math.max(X[i], X[i + 1]) - limites.x0) / CELDA);
    const iz0 = Math.floor((Math.min(Z[i], Z[i + 1]) - limites.z0) / CELDA), iz1 = Math.floor((Math.max(Z[i], Z[i + 1]) - limites.z0) / CELDA);
    for (let a = ix0; a <= ix1; a++) for (let b = iz0; b <= iz1; b++) { const k = clave(a, b), l = rej.get(k); if (l) l.push(i); else rej.set(k, [i]); }
  }
  const mej = { i: 0, t: 0, d2: Infinity, ex: 0, ez: 0, rx: 1, rz: 0 };
  const evaluar = (i, x, z) => {
    const ax = X[i], az = Z[i], dx = X[i + 1] - ax, dz = Z[i + 1] - az, L2 = dx * dx + dz * dz;
    let t = L2 > 0 ? ((x - ax) * dx + (z - az) * dz) / L2 : 0;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - (ax + dx * t), ez = z - (az + dz * t), d2 = ex * ex + ez * ez;
    if (d2 < mej.d2) { const L = Math.sqrt(L2) || 1; mej.d2 = d2; mej.i = i; mej.t = t; mej.ex = ex; mej.ez = ez; mej.rx = -dz / L; mej.rz = dx / L; }
  };
  const buscar = (x, z, pista) => {
    mej.d2 = Infinity;
    if (Number.isFinite(pista)) {
      const i0 = Math.min(Math.floor(mod(pista, largo) / paso), N - 1);
      for (let k = -30; k <= 30; k++) evaluar((i0 + k + N) % N, x, z);
      const off = mod(mej.i - i0 + N / 2, N) - N / 2;
      if (mej.d2 <= 2500 && Math.abs(off) < 29) return mej;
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
    for (let i = 0; i < N; i++) evaluar(i, x, z);
    return mej;
  };
  const sDe = () => { const s = mej.i * paso + mej.t * paso; return s >= largo ? s - largo : s; };
  const proyectar = (x, z, pista) => {
    x = num(x, 0); z = num(z, 0);
    buscar(x, z, pista);
    const i = mej.i, h = T[i] + (T[i + 1] - T[i]) * mej.t, d = Math.sqrt(mej.d2);
    return { s: sDe(), lado: mej.ex * mej.rx + mej.ez * mej.rz >= 0 ? d : -d, tx: -Math.sin(h), tz: -Math.cos(h) };
  };
  const superficie = (x, z) => {
    buscar(num(x, 0), num(z, 0));
    return mej.d2 <= semiAsfalto * semiAsfalto ? 'asfalto' : mej.d2 <= semiAcot * semiAcot ? 'acotamiento' : 'tierra';
  };
  const cerca = (x, z) => { buscar(x, z); const d = Math.sqrt(mej.d2); return { s: sDe(), dist: d, lado: mej.ex * mej.rx + mej.ez * mej.rz >= 0 ? d : -d }; };
  const curvaturaEn = (s) => { const i = Math.min(Math.floor(mod(num(s, 0), largo) / paso), N - 1); return (T[i + 1] - T[i]) / paso; };
  const trazo = new Float32Array(N * 2);
  const pts = [];
  for (let i = 0; i < N; i++) { trazo[2 * i] = X[i]; trazo[2 * i + 1] = Z[i]; pts.push([X[i], Z[i]]); }
  const enRecta = (s, m = 3) => !arcos.some((a) => { const d = mod(s - a.s0 + m, largo); return d <= a.s1 - a.s0 + 2 * m; });
  return { cerrada: true, largo, N, paso, puntoEn, lateral, proyectar, superficie, cerca, curvaturaEn, trazo, limites, pts, curvas: arcos, rectas, enRecta, giroTotal };
}

// ------------------------------------------------------------------------------------------------ plantas, gente y piezas pequeñas
function protoArbol(rng, tipo) {
  if (tipo === 0) { // pino
    const v = variar(H('#2f6b43'), rng, 0.06);
    return proto(unir([cilindro(0.15, 0.22, 1.6, 5, H('#5d3d24')), transformar(cilindro(0, 1.7, 5.5, 7, v), m4.componer({ t: [0, 1.2, 0] }))]));
  }
  const v = variar(tipo === 1 ? H('#4f7f3c') : H('#7ea05a'), rng, 0.07);
  return proto(unir([cilindro(0.2, 0.3, 2.6, 5, H('#5d4630')), transformar(esfera(2.0, 3, 7, v), m4.componer({ t: [0, 3.9, 0], e: [1, 0.85, 1] }))]));
}
const protoCono = () => proto(unir([cilindro(0.04, 0.2, 0.6, 6, C.naranja), cilindro(0.26, 0.26, 0.04, 6, H('#d96a1c'))]));
const protoLlantas = () => proto(unir([cilindro(0.45, 0.45, 0.9, 8, C.hule), transformar(cilindro(0.47, 0.47, 0.14, 8, C.blanco), m4.componer({ t: [0, 0.4, 0] }))]));

function persona(B, x, y, z, rng) {
  const c = GENTE[Math.floor(rng() * GENTE.length)], piel = PIELES[Math.floor(rng() * PIELES.length)];
  B.caja(x - 0.19, y, z - 0.12, x + 0.19, y + 0.55, z + 0.12, c);
  B.caja(x - 0.1, y + 0.58, z - 0.1, x + 0.1, y + 0.78, z + 0.1, piel);
}

/** Tribuna escalonada con gente quieta: `F` apunta a lo largo (ua) y hacia afuera de la pista (ub). Devuelve la caja que ocupa. */
function tribuna(B, F, largoT, filas, rng) {
  const PROF = 1.4, ALTO = 0.8, concreto = C.concreto;
  for (let r = 0; r < filas; r++) {
    cajaO(B, F, 0, 0, r * PROF, largoT, (r + 1) * ALTO, (r + 1) * PROF, r % 2 ? oscurecer(concreto, 0.08) : concreto, aclarar(concreto, 0.1));
    for (let a = 0.5; a < largoT - 0.3; a += 0.72) {
      if (rng() < 0.12) continue;
      const q = F.P(a + (rng() - 0.5) * 0.12, (r + 1) * ALTO, r * PROF + PROF * 0.55);
      persona(B, q[0], q[1], q[2], rng);
    }
  }
  const alto = filas * ALTO + 3.2, bf = filas * PROF;
  cajaO(B, F, -0.1, alto, 0, largoT + 0.1, alto + 0.2, bf, C.rojo, aclarar(C.rojo, 0.1)); // techo
  for (let a = 0; a <= largoT; a += 6) cajaO(B, F, a - 0.08, 0, bf - 0.16, a + 0.08, alto, bf, C.metal);
  for (let k = 0; k < Math.floor(largoT / 3); k++) cajaO(B, F, k * 3, alto + 0.01, 0, k * 3 + 1.5, alto + 0.21, bf, C.blanco); // franjas del toldo
  return aabbDe(F, 0, 0, largoT, bf);
}
/** Torre de control: base, cabina con vidrios, techo, antena y banderita. Devuelve la caja que ocupa. */
function torre(B, F, rng) {
  const crema = C.crema;
  cajaO(B, F, 0, 0, 0, 5, 3.2, 5, crema, aclarar(crema, 0.05));
  cajaO(B, F, 0.4, 3.2, 0.4, 4.6, 6.6, 4.6, aclarar(crema, 0.04));
  cajaO(B, F, -0.4, 6.6, -0.4, 5.4, 7.0, 5.4, C.rojo);
  const P = F.P, { ub } = F;
  for (const [a0, a1, y0, y1, c] of [[0.8, 4.2, 4.2, 5.8, C.cristal], [0.8, 4.2, 1.0, 2.2, C.cristal]]) {
    B.poli([P(a0, y0, 0.0 - 0.012), P(a1, y0, -0.012), P(a1, y1, -0.012), P(a0, y1, -0.012)], [-ub[0], 0, -ub[1]], c);
  }
  cajaO(B, F, 2.4, 7.0, 2.4, 2.6, 9.4, 2.6, C.metal);
  const ban = PAPEL[Math.floor(rng() * PAPEL.length)];
  B.doble([P(2.6, 9.4, 2.5), P(4.0, 9.1, 2.5), P(2.6, 8.8, 2.5)], [0, 0, 1], ban);
  return aabbDe(F, -0.4, -0.4, 5.4, 5.4);
}
/** Banderita en asta. */
function bandera(B, x, z, rng) {
  B.caja(x - 0.05, 0, z - 0.05, x + 0.05, 6, z + 0.05, C.metal);
  const c = PAPEL[Math.floor(rng() * PAPEL.length)];
  B.doble([[x, 5.9, z], [x + 1.5, 5.7, z], [x + 1.4, 5.0, z], [x, 5.1, z]], [0, 0, 1], c);
}
/** Tira de papel picado entre dos postes (x0,z0)→(x1,z1) a la altura y, con un poco de panza. */
function papelPicado(B, x0, z0, x1, z1, y, rng) {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L / 0.6)), alto = 0.5;
  const pt = (t) => [x0 + (x1 - x0) * t, y - 0.7 * Math.sin(PI * t), z0 + (z1 - z0) * t];
  const nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
  for (const [x, z] of [[x0, z0], [x1, z1]]) B.caja(x - 0.06, 0, z - 0.06, x + 0.06, y + 0.3, z + 0.06, C.metal);
  for (let k = 0; k < n; k++) {
    const a = pt(k / n), b = pt((k + 1) / n), c = PAPEL[Math.floor(rng() * PAPEL.length)];
    B.doble([a, [a[0], a[1] + 0.04, a[2]], [b[0], b[1] + 0.04, b[2]], b], [nx, 0, nz], C.blanco);
    const m = pt((k + 0.5) / n), w = (L / n) * 0.45, ux = (x1 - x0) / L, uz = (z1 - z0) / L;
    B.doble([[m[0] - ux * w, m[1], m[2] - uz * w], [m[0] + ux * w, m[1], m[2] + uz * w], [m[0], m[1] - alto * (0.8 + 0.4 * rng()), m[2]]], [nx, 0, nz], c);
  }
}
/** Viga con cuadros blanco y negro (portal de meta) a lo ancho (eje b) entre -bmax y bmax. */
function viga(B, F, bmax, y0, y1) {
  cajaO(B, F, -0.4, y0, -bmax, 0.4, y1, bmax, C.negro);
  const n = Math.max(2, Math.round((2 * bmax) / 0.8)), w = (2 * bmax) / n, P = F.P;
  for (const sa of [-1, 1]) for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) {
    if ((r + k) % 2) continue;
    const ya = y0 + (r * (y1 - y0)) / 2, yb = y0 + ((r + 1) * (y1 - y0)) / 2, b0 = -bmax + k * w, b1 = b0 + w;
    B.poli([P(sa * 0.41, ya, b0), P(sa * 0.41, ya, b1), P(sa * 0.41, yb, b1), P(sa * 0.41, yb, b0)], [F.ua[0] * sa, 0, F.ua[1] * sa], C.blanco);
  }
}
/** Placa sobre dos postes: frente hacia (nx, nz) (hacia quien la lee). `dibujar(pl, ancho, alto)` pinta sobre la cara con puntos [a, y]. */
function placa(B, x, z, nx, nz, y0, ancho, alto, fondo, borde, dibujar) {
  const ua = [nz, -nx], ub = [nx, nz], F = crearMarco(x, z, ua, ub);
  cajaO(B, F, -ancho / 2 - 0.08, y0 - 0.08, -0.07, ancho / 2 + 0.08, y0 + alto + 0.08, 0.0, borde);
  cajaO(B, F, -ancho / 2, y0, -0.05, ancho / 2, y0 + alto, 0.05, fondo);
  for (const sa of [-1, 1]) cajaO(B, F, sa * ancho * 0.3 - 0.05, 0, -0.08, sa * ancho * 0.3 + 0.05, y0, -0.02, C.metal);
  if (dibujar) dibujar((pts, c) => B.poli(pts.map(([a, y]) => F.P(a, y0 + y, 0.06)), [ub[0], 0, ub[1]], c), ancho, alto);
}
const dibujaCifras = (txt, c, k = 0.3) => (pl, w, h) => cifras(pl, txt, 0, h / 2, Math.min(k, w / (txt.length * 4 + 1), h / 6), c);
const dibujaFlecha = (dir, c) => (pl, w, h) => {
  const L = w * 0.34, s = dir;
  pl([[-L * s, h * 0.42], [L * 0.2 * s, h * 0.42], [L * 0.2 * s, h * 0.58], [-L * s, h * 0.58]], c);
  pl([[L * 0.2 * s, h * 0.2], [L * 0.2 * s, h * 0.8], [L * 1.0 * s, h * 0.5]], c);
};
const dibujaChevrones = (c) => (pl, w, h) => {
  for (const dy of [0, 0.3]) pl([[-w * 0.3, h * (0.62 - dy)], [w * 0.3, h * (0.62 - dy)], [0, h * (0.32 - dy * 0.5)]], c);
};
const dibujaCuadros = (c1, c2) => (pl, w, h) => {
  const nx = 8, ny = 4, cw = (w * 0.9) / nx, ch = (h * 0.9) / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const a = -w * 0.45 + i * cw, y = h * 0.05 + j * ch;
    pl([[a, y], [a + cw, y], [a + cw, y + ch], [a, y + ch]], (i + j) % 2 ? c1 : c2);
  }
};

// ------------------------------------------------------------------------------------------------ carreras de fiesta (SPEC-manejo-carreras §9.1)
const RAMPA_LARGO = 8, RAMPA_ALTO = 1.2;
const ROCA = { clara: H('#a29b8e'), media: H('#8a847a'), oscura: H('#5f5a52'), hondo: H('#3d3a36') };
const AGUA_CAIDA = [H('#cfeef7'), H('#ffffff'), H('#aadbe8'), H('#e6f7fb')];
/** Dónde va cada cosa, en metros desde la meta (s): las rampas, las 3 filas de cajas sorpresa y las piezas de la pista. Todo sobre rectas. */
const PLAN = {
  'rio-cascada': { rampas: [210, 1050], filas: [290, 790, 1170], cueva: { s: 840, largo: 80 }, cascada: { s: 360, largo: 14 } },
  feria: { rampas: [430, 1410], filas: [200, 1170, 1650], cueva: { s: 868, largo: 80 }, cortina: 1520, cascada: 1690 },
};
const LADOS_SORPRESA = { tierra: [-4.5, -1.5, 1.5, 4.5], agua: [-7.5, -2.5, 2.5, 7.5] };
const lim12 = (v) => (Math.abs(v) < 1e-12 ? 0 : v);

/** Marco local sobre la pista en s: `ua` hacia adelante y `ub` a la derecha (exactos si la recta corre a los ejes). */
function marcoEn(geo, s) {
  const p = geo.puntoEn(s), q = Math.round(p.rumbo / (PI / 2)), r = Math.abs(p.rumbo - (q * PI) / 2) < 1e-6 ? (q * PI) / 2 : p.rumbo;
  return crearMarco(p.x, p.z, [lim12(-Math.sin(r)), lim12(-Math.cos(r))], [lim12(Math.cos(r)), lim12(-Math.sin(r))]);
}
/** Rampas y cajas sorpresa como datos (la escena las dibuja y la física las usa). */
function datosFiesta(geo, plan, semi, agua) {
  const rampas = plan.rampas.map((s) => {
    const F = marcoEn(geo, s), q = [F.P(0, 0, -semi), F.P(RAMPA_LARGO, 0, -semi), F.P(RAMPA_LARGO, 0, semi), F.P(0, 0, semi)];
    return { x0: Math.min(...q.map((a) => a[0])), z0: Math.min(...q.map((a) => a[2])), x1: Math.max(...q.map((a) => a[0])), z1: Math.max(...q.map((a) => a[2])), s };
  });
  const cajasSorpresa = plan.filas.flatMap((s) => LADOS_SORPRESA[agua ? 'agua' : 'tierra'].map((lado) => ({ s, lado })));
  return { rampas, cajasSorpresa };
}
/** Cuña de colores que sube de 0 a 1,2 m (rojo y blanco en tierra; amarilla y blanca con flotadores en el agua). */
function rampaMalla(B, F, semi, agua) {
  const y0 = agua ? 0.02 : 0.04, P = F.P, n = Math.max(2, Math.round((2 * semi) / (agua ? 3 : 2))), w = (2 * semi) / n;
  const c1 = agua ? C.amarillo : C.rojo;
  for (let k = 0; k < n; k++) {
    const b0 = -semi + k * w, b1 = b0 + w, c = k % 2 ? C.blanco : c1;
    B.poli([P(0, y0, b0), P(RAMPA_LARGO, RAMPA_ALTO, b0), P(RAMPA_LARGO, RAMPA_ALTO, b1), P(0, y0, b1)], [0, 1, 0], c);
    B.poli([P(RAMPA_LARGO, y0, b0), P(RAMPA_LARGO, y0, b1), P(RAMPA_LARGO, RAMPA_ALTO, b1), P(RAMPA_LARGO, RAMPA_ALTO, b0)], [F.ua[0], 0, F.ua[1]], oscurecer(c, 0.12));
  }
  for (const sg of [-1, 1]) B.poli([P(0, y0, sg * semi), P(RAMPA_LARGO, y0, sg * semi), P(RAMPA_LARGO, RAMPA_ALTO, sg * semi)], [F.ub[0] * sg, 0, F.ub[1] * sg], C.blanco);
  if (agua) { // el flotador: una caja blanca debajo y un bote amarillo en cada esquina
    cajaO(B, F, -0.2, -0.7, -semi - 0.3, RAMPA_LARGO + 0.2, 0.0, semi + 0.3, C.blanco, C.naranja);
    for (const a of [0.2, RAMPA_LARGO - 0.2]) for (const sg of [-1, 1]) cajaO(B, F, a - 0.3, -0.3, sg * (semi + 0.3) - 0.3, a + 0.3, 0.5, sg * (semi + 0.3) + 0.3, C.amarillo);
  }
}
/**
 * Macizo de roca con un arco abierto de lado a lado (cueva sobre el río o túnel dentro de un cerro). `F` mira a lo largo (ua) y a la derecha (ub);
 * `o`: abre (medio ancho de la abertura), hs (altura de donde arranca el arco), hp (altura de la cumbre del arco), ext (medio ancho de afuera),
 * alto (altura del macizo) y y0 (abajo). Devuelve las dos paredes como cajas alineadas a los ejes (fuera de la abertura).
 */
function macizoConArco(B, F, L, o, rng) {
  const { abre, hs, hp, ext, alto, y0 } = o, P = F.P, { ua, ub } = F, K = 12;
  const roca = () => variar(ROCA.media, rng, 0.05);
  const arco = [];
  for (let k = 0; k <= K; k++) { const t = (PI * k) / K; arco.push([-abre * Math.cos(t), hs + (hp - hs) * Math.sin(t)]); }
  for (const [a, sg] of [[0, -1], [L, 1]]) { // las dos caras de la entrada y de la salida
    const hint = [ua[0] * sg, 0, ua[1] * sg], cara = (b0, y0_, b1, y1) => B.poli([P(a, y0_, b0), P(a, y0_, b1), P(a, y1, b1), P(a, y1, b0)], hint, roca());
    cara(-ext, y0, -abre, alto); cara(abre, y0, ext, alto);
    for (let i = 0; i < K; i++) B.poli([P(a, arco[i][1], arco[i][0]), P(a, arco[i + 1][1], arco[i + 1][0]), P(a, alto, arco[i + 1][0]), P(a, alto, arco[i][0])], hint, roca());
  }
  B.poli([P(0, alto, -ext), P(L, alto, -ext), P(L, alto, ext), P(0, alto, ext)], [0, 1, 0], ROCA.clara);
  for (const sg of [-1, 1]) {
    B.poli([P(0, y0, sg * ext), P(L, y0, sg * ext), P(L, alto, sg * ext), P(0, alto, sg * ext)], [ub[0] * sg, 0, ub[1] * sg], roca());
    B.poli([P(0, y0, sg * abre), P(L, y0, sg * abre), P(L, hs, sg * abre), P(0, hs, sg * abre)], [-ub[0] * sg, 0, -ub[1] * sg], ROCA.oscura); // pared de adentro
  }
  const bandas = Math.max(1, Math.round(L / 10));
  for (let q = 0; q < bandas; q++) for (let i = 0; i < K; i++) { // el techo de adentro, en bandas un poco distintas
    const a0 = (L * q) / bandas, a1 = (L * (q + 1)) / bandas, bm = (arco[i][0] + arco[i + 1][0]) / 2, ym = (arco[i][1] + arco[i + 1][1]) / 2;
    B.poli([P(a0, arco[i][1], arco[i][0]), P(a1, arco[i][1], arco[i][0]), P(a1, arco[i + 1][1], arco[i + 1][0]), P(a0, arco[i + 1][1], arco[i + 1][0])],
      [-ub[0] * bm, hp * 0.4 - ym, -ub[1] * bm], variar(ROCA.hondo, rng, 0.12));
  }
  return [aabbDe(F, 0, -ext, L, -abre), aabbDe(F, 0, abre, L, ext)];
}
/** Lomas de roca sobre un macizo (dentro de su planta, para que no queden colgando): una cada ~L/2 a lo largo. */
function lomasSobre(B, F, L, ext, alto, rng, sem) {
  const n = Math.max(1, Math.round(L / 40)), rad = ext * 0.6;
  for (let k = 0; k < n; k++) {
    const m = proto(montana(rad, alto * 0.7, variar(H('#7a8a74'), rng, 0.06), { semilla: 3 + k + (sem % 997), lados: 12, anillos: 4 })), c = F.P((L * (k + 0.5)) / n, alto - 0.6, 0);
    B.inst(m, c[0], c[1], c[2], rng() * TAU, 1, 1, 1);
  }
}
/** Cortina de agua clara: tiras verticales con huecos (solo dibujo; se cruza sin chocar). */
function cortinaAgua(B, F, a, b0, b1, yArriba, yAbajo, rng) {
  const P = F.P;
  for (let b = b0; b < b1 - 0.3; b += 1.2) {
    const w = 0.7 + 0.25 * rng(), aa = a + (rng() - 0.5) * 0.25, y1 = (typeof yArriba === 'function' ? yArriba(b + w / 2) : yArriba) - rng() * 0.3, y0 = yAbajo + rng() * 0.25;
    B.doble([P(aa, y1, b), P(aa, y1, b + w), P(aa, y0, b + w * 0.85), P(aa, y0, b + 0.05)], [F.ua[0], 0, F.ua[1]], AGUA_CAIDA[Math.floor(rng() * AGUA_CAIDA.length)]);
  }
}
/** Gotas de espuma blanca al pie de una cortina (parches planos poco altos). */
function espuma(B, F, a, b0, b1, y, rng) {
  for (let b = b0; b < b1 - 0.5; b += 1.6 + rng()) cajaO(B, F, a - 0.5 - rng() * 0.8, y, b, a + 0.5 + rng() * 0.8, y + 0.14, b + 0.9 + rng() * 0.8, C.blanco);
}
/** Rueda de la fortuna quieta en el plano x-y (eje a lo largo de z). Devuelve la caja de sus patas. */
function ruedaFortuna(B, x, z, rng) {
  const R = 11, hy = 13.5, N = 24, ancho = 0.45, zs = [z - 0.9, z + 0.9];
  for (const zz of zs) {
    for (let i = 0; i < N; i++) {
      const a0 = (TAU * i) / N, a1 = (TAU * (i + 1)) / N, cA = Math.cos(a0), sA = Math.sin(a0), cB = Math.cos(a1), sB = Math.sin(a1);
      B.doble([[x + (R - ancho) * cA, hy + (R - ancho) * sA, zz], [x + (R + ancho) * cA, hy + (R + ancho) * sA, zz], [x + (R + ancho) * cB, hy + (R + ancho) * sB, zz], [x + (R - ancho) * cB, hy + (R - ancho) * sB, zz]], [0, 0, 1], i % 2 ? C.blanco : C.rojo);
    }
    for (let i = 0; i < 12; i++) {
      const a = (TAU * i) / 12, c = Math.cos(a), sn = Math.sin(a), nx = -sn * 0.12, ny = c * 0.12;
      B.doble([[x + nx, hy + ny, zz], [x + R * c + nx, hy + R * sn + ny, zz], [x + R * c - nx, hy + R * sn - ny, zz], [x - nx, hy - ny, zz]], [0, 0, 1], C.metal);
    }
    for (const sg of [-1, 1]) B.doble([[x + sg * 5.4, 0, zz], [x + sg * 4.8, 0, zz], [x + sg * 0.3, hy, zz], [x - sg * 0.3, hy, zz]], [0, 0, 1], C.metal);
  }
  B.caja(x - 0.6, hy - 0.6, z - 1.0, x + 0.6, hy + 0.6, z + 1.0, C.negro);
  for (let i = 0; i < 12; i++) { // cabinas colgadas
    const a = (TAU * (i + 0.5)) / 12, cx = x + R * Math.cos(a), cy = hy + R * Math.sin(a), c = PAPEL[i % PAPEL.length];
    B.caja(cx - 0.8, cy - 1.9, z - 1.1, cx + 0.8, cy - 0.3, z + 1.1, c);
    B.caja(cx - 0.9, cy - 0.3, z - 1.2, cx + 0.9, cy - 0.15, z + 1.2, C.blanco);
  }
  for (const sg of [-1, 1]) B.caja(x + sg * 5.4 - 0.4, 0, z - 1.1, x + sg * 5.4 + 0.4, 0.4, z + 1.1, C.concreto);
  return { x0: x - 6.2, z0: z - 2.2, x1: x + 6.2, z1: z + 2.2 };
}
/** Puesto de feria con mostrador, mercancía de colores y un toldo de rayas. El frente mira hacia −z (`dir` = 1) o +z (−1). */
function puesto(B, x, z, A, Bd, dir, rng) {
  const F = crearMarco(x, z, [1, 0], [0, dir]), P = F.P, col = PAPEL[Math.floor(rng() * PAPEL.length)], col2 = PAPEL[Math.floor(rng() * PAPEL.length)];
  cajaO(B, F, 0, 0, Bd - 0.2, A, 2.6, Bd, oscurecer(col, 0.15));                       // pared del fondo
  cajaO(B, F, 0, 0, 0.2, A, 1.0, 0.9, H('#a47a4d'), H('#b98d5a'));           // mostrador
  for (let a = 0.4; a < A - 0.5; a += 0.8) cajaO(B, F, a, 1.0, 0.35, a + 0.4, 1.0 + 0.25 + rng() * 0.3, 0.75, PAPEL[Math.floor(rng() * PAPEL.length)]);
  for (const a of [0.05, A - 0.05]) cajaO(B, F, a - 0.05, 0, 0, a + 0.05, 2.9, 0.1, C.metal);
  const n = Math.max(2, Math.round(A / 0.6)), w = A / n;
  for (let k = 0; k < n; k++) B.doble([P(k * w, 2.9, 0), P((k + 1) * w, 2.9, 0), P((k + 1) * w, 2.5, Bd), P(k * w, 2.5, Bd)], [0, 1, 0], k % 2 ? C.blanco : col2);
  for (let k = 0; k < n; k++) B.doble([P(k * w, 2.9, 0), P((k + 1) * w, 2.9, 0), P((k + 1) * w, 2.65, -0.01), P(k * w, 2.65, -0.01)], [0, 0, dir], k % 2 ? C.blanco : col2);
  return aabbDe(F, 0, 0, A, Bd);
}

// ------------------------------------------------------------------------------------------------ la pista
/**
 * Crea una pista (ver el contrato en SPEC-manejo-carreras §2). Un id que no existe da `arrancon-402`; una semilla rara no lanza.
 */
export function crearPista(id, { semilla = 1 } = {}) {
  const def = DEFS[id] || DEFS['arrancon-402'];
  const info = PISTAS.find((p) => p.id === def.id);
  const sem = ((Math.floor(num(semilla, 1)) >>> 0) ^ hashTexto(def.id)) >>> 0 || 1;
  if (def.agua) return crearRegata(def, info, sem, semilla);
  const arr = def.clase === 'arrancon';

  // ---------------------------------------------------------------------------------- geometría
  let geo, segs = null;
  if (arr) geo = crearGeoRecta(def.largo);
  else {
    segs = def.cmds ? segsDeComandos(def.cmds) : segsDePoligono(def.verts, def.radios);
    geo = crearGeoCircuito(segs, def.ancho / 2, def.acot);
  }
  const { largo, puntoEn, lateral, cerca, limites } = geo;
  const HALF = def.ancho / 2, ACO = arr ? 6.5 : def.acot;
  const fiesta = def.objetos ? datosFiesta(geo, PLAN[def.id], HALF, false) : { rampas: [], cajasSorpresa: [] };
  const cajas = [];
  const lamparas = []; // [x, y, z, ySuelo] de cada lámpara: de noche se encienden (SPEC-manejo-hora-clima)
  const ocupados = [];
  const caja2 = (x, z, r) => cajas.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r });
  const ocupa = (b) => { ocupados.push(b); cajas.push(b); };
  const choca = (x0, z0, x1, z1, m = 2) => ocupados.some((o) => x0 < o.x1 + m && x1 > o.x0 - m && z0 < o.z1 + m && z1 > o.z0 - m);
  const rectLibre = (x0, z0, x1, z1, minimo) => {
    for (const [x, z] of geo.pts) {
      const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
      if (dx * dx + dz * dz < minimo * minimo) return false;
    }
    return true;
  };
  const dirDe = (s) => { const r = puntoEn(s).rumbo; return [-Math.sin(r), -Math.cos(r)]; };

  // ---------------------------------------------------------------------------------- cintas sobre el trazo
  const muestras = (s0, s1, paso) => {
    const out = [s0];
    for (let q = Math.floor(s0 / paso) + 1; q * paso < s1 - 1e-6; q++) out.push(q * paso);
    out.push(s1);
    return out;
  };
  const pasoCinta = arr ? 150 : PASO;
  const cinta = (B, a, b, y, s0, s1, col) => {
    if (!(s1 - s0 > 1e-6)) return;
    const ms = muestras(s0, s1, pasoCinta), base = B.n;
    for (const s of ms) {
      const pa = lateral(s, a), pb = lateral(s, b), c = typeof col === 'function' ? col(s) : col;
      B._v(pa.x, y, pa.z, 0, 1, 0, c); B._v(pb.x, y, pb.z, 0, 1, 0, c);
    }
    for (let q = 0; q + 1 < ms.length; q++) { const a0 = base + 2 * q; B.idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
  };
  const franjas = (B, a, b, y, s0, s1, ancho, c1, c2) => {
    let k = 0;
    for (let s = s0; s < s1 - 1e-6; s += ancho, k++) {
      const e = Math.min(s + ancho, s1), p0 = lateral(s, a), p1 = lateral(s, b), p2 = lateral(e, b), p3 = lateral(e, a);
      B.poli([[p0.x, y, p0.z], [p1.x, y, p1.z], [p2.x, y, p2.z], [p3.x, y, p3.z]], [0, 1, 0], k % 2 ? c2 : c1);
    }
  };
  /** Cinta vertical (valla o muro) a `lado`, de s0 a s1: dos caras. */
  const pared = (B, lado, s0, s1, y0, y1, col) => {
    const ms = muestras(s0, s1, PASO);
    for (let q = 0; q + 1 < ms.length; q++) {
      const a = lateral(ms[q], lado), b = lateral(ms[q + 1], lado), c = typeof col === 'function' ? col(q) : col;
      B.doble([[a.x, y0, a.z], [b.x, y0, b.z], [b.x, y1, b.z], [a.x, y1, a.z]], [Math.cos(a.rumbo), 0, -Math.sin(a.rumbo)], c);
    }
  };

  // ---------------------------------------------------------------------------------- salida, parrilla, controles, meta
  let salida, parrilla;
  if (arr) {
    salida = { x: 2.5, z: 0, rumbo: 0 };
    parrilla = [{ x: -2.5, z: 0, rumbo: 0 }];
  } else {
    const dentro = geo.giroTotal > 0 ? -1 : 1;           // en un circuito que gira a la izquierda, por dentro es el lado −
    const slot = (s, lado) => { const p = lateral(s, lado); return { x: p.x, z: p.z, rumbo: p.rumbo }; };
    parrilla = [slot(-6, -3.2), slot(-6, 3.2), slot(-14, -dentro * 3.2)];
    salida = slot(-14, dentro * 3.2);
  }
  const meta = { s: arr ? def.largo : 0 };
  const controles = arr ? [] : [1, 2, 3, 4, 5].map((k) => (largo * k) / 6).concat([largo - 30]);

  // ---------------------------------------------------------------------------------- árbol de luces
  const luces = [];
  let arbol;
  if (arr) {
    const zA = 1.5;
    for (const lado of [-1, 1]) {
      for (let n = 1; n <= 5; n++) luces.push({ x: lado * 0.34, y: 3.6 - 0.5 * (n - 1), z: zA, color: n <= 3 ? 'amarillo' : n === 4 ? 'verde' : 'rojo', n, lado });
    }
    arbol = { x: 0, z: 1, rumbo: PI, luces };
  } else {
    for (const lado of [-1, 1]) {
      for (let n = 1; n <= 4; n++) luces.push({ x: lado * (4.3 - 0.8 * n), y: 6.1, z: 1.0, color: n <= 3 ? 'amarillo' : 'verde', n, lado });
    }
    arbol = { x: 0, z: 0, rumbo: PI, luces };
  }

  // ---------------------------------------------------------------------------------- malla: pista (calcomanía, y ≤ 0,03)
  const construirPista = () => {
    const B = new Cons(), ruido = crearRuido(sem + 11);
    const asf = (s) => mul(C.asfalto, 0.94 + 0.12 * ruido(s, 3, 22));
    if (arr) {
      const L = def.largo, S0 = -60, S1 = L + 300;
      cinta(B, -ACO, -5, 0.006, S0, S1, C.grava); cinta(B, 5, ACO, 0.006, S0, S1, C.grava);
      cinta(B, -5, 5, 0.010, S0, L, asf);
      cinta(B, -5, 5, 0.010, L, S1, (s) => mul(asf(s), 1.12));                 // zona de frenado: más clarita
      cinta(B, -0.09, 0.09, 0.022, S0, S1, C.blanco);                            // raya del centro
      for (const sg of [-1, 1]) cinta(B, sg * 4.85 - 0.07, sg * 4.85 + 0.07, 0.022, S0, S1, C.blanco);
      for (const c of [-2.5, 2.5]) cinta(B, c - 0.9, c + 0.9, 0.014, -1, 70, C.hule); // huellas de hule
      B.suelo(-5, -0.15, 5, 0.15, 0.026, C.blanco);                              // raya de salida
      B.suelo(-5, 1.85, 5, 2.15, 0.026, C.blanco);                               // raya previa
      for (let s = 50; s < L - 1; s += 50) for (const sg of [-1, 1]) B.suelo(sg * 4.2, -s - 0.1, sg * 5, -s + 0.1, 0.024, C.blanco);
      B.suelo(-6.5, -(S1 + 30), 6.5, -S1, 0.012, C.arena);                       // cama de arena
      // meta a cuadros
      const w = 10 / 20;
      for (let r = 0; r < 2; r++) for (let k = 0; k < 20; k++) B.suelo(-5 + k * w, -L - 0.6 + r * 0.6, -5 + (k + 1) * w, -L - 0.6 + (r + 1) * 0.6, 0.028, (r + k) % 2 ? C.negro : C.blanco);
      return B.malla();
    }
    // circuito
    const cAcot = def.calle ? C.banqueta : C.grava;
    cinta(B, -ACO, -HALF, 0.006, 0, largo, cAcot); cinta(B, HALF, ACO, 0.006, 0, largo, cAcot);
    cinta(B, -HALF, HALF, 0.010, 0, largo, asf);
    for (const sg of [-1, 1]) cinta(B, sg * (HALF - 0.35) - 0.07, sg * (HALF - 0.35) + 0.07, 0.022, 0, largo, C.blanco);
    if (!def.calle) {
      for (const a of geo.curvas) {
        if (a.radio > 160 || a.s1 - a.s0 < 20) continue;
        for (const sg of [-1, 1]) {
          if (sg > 0) franjas(B, HALF, HALF + 1.1, 0.016, a.s0 - 6, a.s1 + 6, 1.6, C.rojo, C.blanco);
          else franjas(B, -HALF - 1.1, -HALF, 0.016, a.s0 - 6, a.s1 + 6, 1.6, C.rojo, C.blanco);
        }
      }
    }
    // parrilla pintada: un marco blanco por lugar (la recta de salida va exacta al norte: x = lado, z = −s)
    for (const p of [...parrilla, salida]) {
      B.suelo(p.x - 1.1, p.z - 2.3, p.x + 1.1, p.z - 2.18, 0.026, C.blanco);
      B.suelo(p.x - 1.1, p.z - 2.3, p.x - 0.98, p.z - 1.4, 0.026, C.blanco);
      B.suelo(p.x + 0.98, p.z - 2.3, p.x + 1.1, p.z - 1.4, 0.026, C.blanco);
    }
    const n = 20, w = (2 * HALF) / n;
    for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) B.suelo(-HALF + k * w, -0.6 + r * 0.6, -HALF + (k + 1) * w, -0.6 + (r + 1) * 0.6, 0.028, (r + k) % 2 ? C.negro : C.blanco);
    return B.malla();
  };

  // ---------------------------------------------------------------------------------- malla: suelo (pasto y cerros)
  const construirSuelo = () => {
    const B = new Cons(), ruido = crearRuido(sem + 3), ruido2 = crearRuido(sem + 4), rng = crearRng(sem ^ 0x1234567);
    const marg = 500, x0 = limites.x0 - marg, z0 = limites.z0 - marg, W = limites.x1 - limites.x0 + 2 * marg, Hh = limites.z1 - limites.z0 + 2 * marg;
    let cel = 30; while ((W / cel + 1) * (Hh / cel + 1) > 30000) cel += 10;
    const nx = Math.ceil(W / cel), nz = Math.ceil(Hh / cel);
    const A = H('#6fa04a'), Bc = H('#5a8741'), M = H('#9aae5c');
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = x0 + i * cel, z = z0 + j * cel;
      let c = lm(A, Bc, c01(ruido(x, z, 90) * 1.4 - 0.2));
      c = lm(c, M, c01((ruido2(x, z, 60) - 0.55) * 3) * 0.5);
      B._v(x, 0, z, 0, 1, 0, mul(c, 0.88 + 0.24 * ruido2(x + 500, z - 300, 40)));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const v00 = j * (nx + 1) + i, v10 = v00 + 1, v01 = v00 + nx + 1, v11 = v01 + 1;
      B.idx.push(v00, v01, v10, v10, v01, v11);
    }
    const partes = [B.malla()];
    for (let q = 0, hechos = 0; q < 200 && hechos < 16; q++) {
      const x = x0 + 80 + rng() * (W - 160), z = z0 + 80 + rng() * (Hh - 160), rad = 100 + rng() * 150;
      if (cerca(x, z).dist < 220 + rad * 1.5) continue;
      const alto = rad * (0.35 + rng() * 0.4), pal = mezcla(H('#7a8a74'), H('#4a6f5c'), rng());
      const c = mezcla(variar(pal, rng, 0.08), H('#b6c3d4'), 0.1 + 0.3 * rng());
      partes.push(transformar(montana(rad, alto, c, { semilla: 1 + Math.floor(rng() * 1e6), lados: 14, anillos: 4 }), m4.componer({ t: [x, -1.5, z], ry: rng() * TAU })));
      hechos++;
    }
    return unir(partes);
  };

  // ---------------------------------------------------------------------------------- malla: detalles
  const construirDetalles = () => {
    const D = new Cons(), rng = crearRng(sem ^ 0x2545f491);
    const pArbol = [protoArbol(rng, 0), protoArbol(rng, 0), protoArbol(rng, 1), protoArbol(rng, 2)];
    const pCono = protoCono(), pLlantas = protoLlantas();
    const tinte = () => { const t = 0.88 + rng() * 0.22; return [t, t, t]; };
    const conos = (puntos) => { for (const p of puntos) D.inst(pCono, p.x, 0, p.z, 0, 1, 1, 1); };
    const arboles = (cuantos, ok) => {
      let hechos = 0;
      for (let q = 0; q < cuantos * 4 && hechos < cuantos; q++) {
        const x = limites.x0 + 60 + rng() * (limites.x1 - limites.x0 - 120), z = limites.z0 + 60 + rng() * (limites.z1 - limites.z0 - 120);
        const c = cerca(x, z), P = pArbol[Math.floor(rng() * pArbol.length)], e = 0.8 + rng() * 0.6;
        if (c.dist < 26 || !ok(x, z, c) || choca(x - 3, z - 3, x + 3, z + 3, 3)) continue;
        D.inst(P, x, 0, z, rng() * TAU, e, e * (0.9 + rng() * 0.3), e, tinte());
        if (c.dist < 45) caja2(x, z, 0.3);
        hechos++;
      }
    };

    if (arr) {
      const L = def.largo, S1 = L + 300, FIN = S1 + 30;
      // muros con franjas (la caja es una sola, larga, alineada a los ejes)
      for (const sg of [-1, 1]) {
        const x0 = sg > 0 ? 6.5 : -7.1, x1 = sg > 0 ? 7.1 : -6.5;
        for (let s = -30, k = 0; s < FIN; s += 6, k++) D.caja(x0, 0, -(Math.min(s + 6, FIN)), x1, 1.1, -s, k % 2 ? C.rojo : C.blanco);
        cajas.push({ x0, z0: -FIN, x1, z1: 30 });
      }
      // barrera de llantas al fondo
      for (let x = -6.2; x <= 6.3; x += 1.0) for (const dz of [0, 1.0]) D.inst(pLlantas, x, 0, -(FIN + 0.5 + dz), 0, 1, 1, 1);
      cajas.push({ x0: -7.1, z0: -(FIN + 2.2), x1: 7.1, z1: -FIN });
      // conos en la salida (fuera del asfalto)
      conos([-8, -4, 0, 4, 8].flatMap((s) => [{ x: -5.6, z: -s }, { x: 5.6, z: -s }]));
      // árbol de luces: poste y cajitas negras
      // delgado, como los de verdad: un poste y arriba la columna de luces (si fuera ancho taparía la vista de la salida)
      D.caja(-0.09, 0, 0.92, 0.09, 1.3, 1.08, C.negro);
      D.caja(-0.62, 1.3, 0.8, 0.62, 3.9, 1.2, C.negro);
      for (const l of luces) D.caja(l.x - 0.2, l.y - 0.2, 1.2, l.x + 0.2, l.y + 0.2, l.z, C.hule);
      // gradas con gente y torre de control (alineadas a los ejes)
      const largoT = Math.min(120, L - 60);
      ocupa(tribuna(D, crearMarco(10, -20, [0, -1], [1, 0]), largoT, 4, rng));
      ocupa(tribuna(D, crearMarco(-10, -Math.max(40, L - largoT - 20), [0, -1], [-1, 0]), largoT, 4, rng));
      ocupa(torre(D, crearMarco(-13, 14, [0, -1], [-1, 0]), rng));
      // letreros: distancia cada 50 m, meta y zona de frenado
      for (let s = 50; s <= L; s += 50) {
        if (Math.abs(s - L) < 1 && L % 50 !== 0) continue;
        for (const sg of [-1, 1]) placa(D, sg * 6.8, -s, -sg, 0, 1.3, 2.4, 1.6, C.azul, C.blanco, dibujaCifras(String(s), C.blanco, 0.26));
      }
      for (const sg of [-1, 1]) {
        placa(D, sg * 6.8, -(L - 25), -sg, 0, 1.3, 3.2, 1.6, C.blanco, C.negro, dibujaCifras('META', C.negro, 0.28));
        placa(D, sg * 6.8, -(L + 25), -sg, 0, 1.3, 3.2, 1.6, C.rojo, C.blanco, dibujaChevrones(C.blanco));
      }
      // portal de meta: columnas fuera de los muros y viga a cuadros
      const FM = crearMarco(0, -L, [0, -1], [1, 0]);
      for (const sg of [-1, 1]) cajaO(D, FM, -0.4, 0, sg * 7.9 - 0.4, 0.4, 6.4, sg * 7.9 + 0.4, C.negro);
      viga(D, FM, 8.3, 5.2, 6.4);
      // banderas y papel picado
      for (let s = -20; s <= L + 250; s += 50) for (const sg of [-1, 1]) bandera(D, sg * 8.6, -s, rng);
      for (const s of [-10, 30, 70, L - 60, L + 40, L + 160]) if (s > -50) papelPicado(D, -8.6, -s, 8.6, -s, 6.8, rng);
      arboles(60, (x, z) => z < 40 && z > -(S1 + 80));
      return D.malla();
    }

    // ------------------------------ circuito
    const R = geo.curvas, dentro = geo.giroTotal > 0 ? -1 : 1, ladoT = def.calle ? 1 : -dentro; // tribuna por fuera de la primera curva
    const fl = ACO + 1.3;
    const FL = (sg, a0, b0) => crearMarco(sg * b0, -a0, [0, -1], [sg, 0]);
    // tribuna y torre (en la recta de salida: alineadas a los ejes)
    ocupa(tribuna(D, FL(ladoT, -20, 15), 90, 4, rng));
    ocupa(torre(D, FL(-ladoT, 10, 14), rng));
    // pórtico de meta y de luces: columnas, viga a cuadros y tablero negro con las cajitas de las luces
    const FP = crearMarco(0, 0, [0, -1], [1, 0]);
    for (const sg of [-1, 1]) { cajaO(D, FP, -0.4, 0, sg * (ACO + 1.3) - 0.4, 0.4, 7.6, sg * (ACO + 1.3) + 0.4, C.negro); cajas.push({ x0: sg * (ACO + 1.3) - 0.4, z0: -0.4, x1: sg * (ACO + 1.3) + 0.4, z1: 0.4 }); }
    viga(D, FP, ACO + 1.7, 6.6, 7.6);
    for (const sg of [-1, 1]) cajaO(D, FP, -0.5, 5.6, sg * 4.4, 0.9, 6.6, sg * 0.9, C.negro);
    for (const l of luces) D.caja(l.x - 0.3, l.y - 0.3, 0.9, l.x + 0.3, l.y + 0.3, l.z, C.hule);
    // banderas y papel picado
    for (let s = -40; s <= 160; s += 20) for (const sg of [-1, 1]) bandera(D, sg * fl, -s, rng);
    const tiras = [-28, 28];
    if (def.calle) for (let s = 148; s < largo; s += 120) tiras.push(s);
    for (const s of tiras) {
      if (!geo.enRecta(s, 12)) continue;
      const a = lateral(s, -fl), b = lateral(s, fl);
      papelPicado(D, a.x, a.z, b.x, b.z, 7.2, rng);
    }
    // señales: flecha de curva, frenado 150/100/50 y conos de la chicana
    const hayChicana = (a) => (def.chicana || []).includes(a.v);
    for (const a of R) {
      if (a.angulo < 0.35) continue;
      const sg = a.giro;                                       // el lado de afuera de la curva (derecha si gira a la izquierda)
      const lado = sg * (ACO + 2.2);
      const colocar = (s, hacer) => {
        const ss = mod(s, largo);
        if (!geo.enRecta(ss, 4)) return;
        const p = lateral(ss, lado), f = dirDe(ss);
        if (choca(p.x - 1.5, p.z - 1.5, p.x + 1.5, p.z + 1.5, 1)) return;
        hacer(p, f);
      };
      colocar(a.s0 - 28, (p, f) => placa(D, p.x, p.z, -f[0], -f[1], 1.2, 2.2, 1.7, C.amarillo, C.negro, dibujaFlecha(-a.giro, C.negro)));
      if (a.radio <= 120 && a.angulo >= 0.5 && !(def.chicana && def.chicana[1] === a.v)) {
        for (const d of [150, 100, 50]) colocar(a.s0 - d, (p, f) => placa(D, p.x, p.z, -f[0], -f[1], 1.2, 2.0, 1.4, C.blanco, C.rojo, dibujaCifras(String(d), C.negro, 0.22)));
      }
      if (hayChicana(a)) {
        const apice = a.s0 + (a.s1 - a.s0) / 2, ps = [];
        for (let k = -2; k <= 2; k++) { const p = lateral(apice + k * 3.5, -sg * (HALF + 1.3)); ps.push({ x: p.x, z: p.z }); }
        conos(ps);
      }
    }
    // barreras de llantas por fuera de las curvas (a 16 m del centro: ≥ 10 m de la orilla), en grupos de 3 con una sola caja
    if (!def.calle) {
      for (const a of R) {
        if (a.radio > 150 || a.s1 - a.s0 < 60) continue;
        const largoA = a.s1 - a.s0, sg = a.giro, ini = a.s0 + largoA * 0.2, fin = a.s1 - largoA * 0.2;
        for (let s = ini; s + 2.2 < fin; s += 3.6) {
          const xs = [], zs = [];
          for (let k = 0; k < 3; k++) { const p = lateral(s + k * 1.1, sg * 16); D.inst(pLlantas, p.x, 0, p.z, 0, 1, 1, 1); xs.push(p.x); zs.push(p.z); }
          cajas.push({ x0: Math.min(...xs) - 0.5, z0: Math.min(...zs) - 0.5, x1: Math.max(...xs) + 0.5, z1: Math.max(...zs) + 0.5 });
        }
      }
    }
    // calle: vallas, casas de colores, postes de luz
    if (def.calle) {
      const metal = C.metal;
      for (const sg of [-1, 1]) {
        pared(D, sg * ACO, 0, largo, 0.15, 1.15, (q) => (q % 8 < 4 ? metal : aclarar(metal, 0.18)));
        for (const g of segs) {
          const sA = mod(g.s0 - D0, largo);
          if (g.t === 'r') { // rectas: una caja larga por lado (la calle va a los ejes)
            const p = lateral(sA, sg * ACO), q = lateral(sA + g.len, sg * ACO);
            cajas.push({ x0: Math.min(p.x, q.x) - 0.3, z0: Math.min(p.z, q.z) - 0.3, x1: Math.max(p.x, q.x) + 0.3, z1: Math.max(p.z, q.z) + 0.3 });
          } else { // esquinas redondeadas: cuadritos de 0,6 m seguidos
            const Rl = g.radio + g.giro * sg * ACO, paso = (1.2 * g.radio) / Rl;
            for (let s = 0.3; s < g.len; s += paso) { const p = lateral(sA + s, sg * ACO); caja2(p.x, p.z, 0.3); }
          }
        }
      }
      for (let k = 0; k < segs.length; k++) {
        const g = segs[k];
        if (g.t !== 'r') continue;
        const sA = g.s0 - D0;
        for (const sg of [-1, 1]) {
          let u = 8 + 4 * rng();
          while (u < g.len - 14) {
            const A = 12 + rng() * 10, Bd = 9 + rng() * 5, alto = 5.5 + rng() * 9, d0 = ACO + 2.5 + rng() * 1.5;
            if (u + A > g.len - 8) break;
            const p = lateral(sA + u, 0), r = p.rumbo, ua = [-Math.sin(r), -Math.cos(r)], dd = [Math.cos(r), -Math.sin(r)], ub = [dd[0] * sg, dd[1] * sg];
            const F = crearMarco(p.x + ub[0] * d0, p.z + ub[1] * d0, ua, ub), bx = aabbDe(F, 0, 0, A, Bd);
            if (rectLibre(bx.x0, bx.z0, bx.x1, bx.z1, d0 - 0.5) && !choca(bx.x0, bx.z0, bx.x1, bx.z1, 1.5)) {
              edificio(D, F, A, Bd, alto, rng);
              cajas.push(bx);
            }
            u += A + 2 + rng() * 5;
          }
        }
      }
      for (let s = 20; s < largo - 10; s += 45) {
        if (!geo.enRecta(s, 8)) continue;
        for (const sg of [-1, 1]) {
          const p = lateral(s + (sg > 0 ? 0 : 22), sg * (ACO + 1.1)), r = p.rumbo, ua = [-Math.sin(r), -Math.cos(r)], F = crearMarco(p.x, p.z, ua, [Math.cos(r) * sg, -Math.sin(r) * sg]);
          cajaO(D, F, -0.07, 0, -0.07, 0.07, 6.6, 0.07, C.metal);
          cajaO(D, F, -0.06, 6.5, -1.5, 0.06, 6.62, 0.06, C.metal);
          cajaO(D, F, -0.2, 6.38, -1.7, 0.2, 6.5, -1.3, H('#fff1c2'));
          lamparas.push([...F.P(0, 6.36, -1.5), 0]);
        }
      }
    } else {
      if (def.objetos) construirFeria(D, rng);
      arboles(150, () => true);
    }
    return D.malla();
  };

  /** Circuito de la Feria: rampas, túnel de cueva, cascada con estanque, cortina de agua, rueda de la fortuna, puestos y papel picado. */
  function construirFeria(D, rng) {
    const plan = PLAN[def.id], marco = (s) => marcoEn(geo, mod(s, largo));
    const poste = (F, a, b, alto, c) => { cajaO(D, F, a - 0.4, 0, b - 0.4, a + 0.4, alto, b + 0.4, c); cajas.push(aabbDe(F, a - 0.4, b - 0.4, a + 0.4, b + 0.4)); };
    // rampas: una cuña sobre el asfalto y un letrero de aviso 50 m antes
    for (const r of fiesta.rampas) {
      rampaMalla(D, marco(r.s), HALF, false);
      for (const sg of [-1, 1]) {
        const p = lateral(r.s - 50, sg * (ACO + 2.2)), f = dirDe(r.s - 50);
        placa(D, p.x, p.z, -f[0], -f[1], 1.2, 2.2, 1.7, C.amarillo, C.negro, dibujaChevrones(C.negro)); caja2(p.x, p.z, 0.5);
      }
    }
    // túnel de cueva dentro de un cerro (la abertura queda fuera del acotamiento: las paredes son cajas a ≥ 9,8 m del centro)
    {
      const { s, largo: L } = plan.cueva, F = marco(s), abre = ACO + 0.8, hs = 4.6, hp = 8.4, alto = 14, pTecho = proto(cilindro(0.55, 0, 2.2, 5, ROCA.oscura));
      for (const b of macizoConArco(D, F, L, { abre, hs, hp, ext: abre + 14, alto, y0: 0 }, rng)) ocupa(b);
      lomasSobre(D, F, L, abre + 14, alto, rng, sem);
      const techo = (b) => hs + (hp - hs) * Math.sqrt(Math.max(0, 1 - (b / abre) ** 2));
      for (let a = 5; a < L - 2; a += 7.5) for (const b of [-6, 0, 6]) { // estalactitas colgando del techo
        const bb = b + (rng() - 0.5) * 1.5, h = 1.2 + rng() * 1.3, q = F.P(a + (rng() - 0.5) * 2, techo(bb) - h + 0.2, bb);
        D.inst(pTecho, q[0], q[1], q[2], rng() * TAU, 1, h / 2.2, 1, [0.9, 0.9, 0.9]);
      }
      for (let a = 8; a < L; a += 16) for (const b of [-3.2, 3.2]) { // lámparas del techo (de noche se encienden)
        const q = F.P(a, 7.1, b); cajaO(D, F, a - 0.25, 7.0, b - 0.25, a + 0.25, 7.3, b + 0.25, H('#fff1c2')); lamparas.push([q[0], 7.0, q[2], 0]);
      }
      for (const sg of [-1, 1]) { // aviso en la boca de entrada
        const q = F.P(-12, 0, sg * (ACO + 2.2)), f = [F.ua[0], F.ua[1]];
        placa(D, q[0], q[2], -f[0], -f[1], 1.2, 2.2, 1.7, C.amarillo, C.negro, dibujaChevrones(C.negro)); caja2(q[0], q[2], 0.5);
      }
    }
    // cortina de agua que cruza la pista en un tramo (solo dibujo): dos postes, una viga y tiras que cuelgan
    {
      const F = marco(plan.cortina), b0 = -(ACO + 0.2), b1 = ACO + 0.2;
      for (const sg of [-1, 1]) poste(F, 0, sg * (ACO + 1.4), 8.2, C.metal);
      cajaO(D, F, -0.45, 7.2, -(ACO + 1.8), 0.45, 8.2, ACO + 1.8, C.rojo, aclarar(C.rojo, 0.1));
      cortinaAgua(D, F, 0, b0, b1, 7.2, 0.15, rng); cortinaAgua(D, F, 0.3, b0 + 0.6, b1, 7.0, 0.15, rng);
    }
    // cascada junto a la pista, por dentro del circuito: risco con una caída de agua y un estanque al pie
    {
      const F = marco(plan.cascada), o = F.P(0, 0, ACO + 28), Fr = crearMarco(o[0], o[2], F.ua, F.ub);
      ocupa(aabbDe(Fr, -9, 7, 9, 17));
      cajaO(D, Fr, -9, 0, 7, 9, 10, 17, variar(ROCA.media, rng, 0.05), ROCA.clara);
      cajaO(D, Fr, -7, 10, 8, 7, 11.5, 16, ROCA.clara);
      const cerro = proto(montana(5, 5, variar(H('#7a8a74'), rng, 0.06), { semilla: 11 + (sem % 997), lados: 10, anillos: 3 }));
      const c = Fr.P(0, 11.2, 12); D.inst(cerro, c[0], c[1], c[2], 0, 1, 1, 1);
      // la caída va pegada a la cara del risco que mira a la pista (b = 7): marco con `ua` hacia adentro del circuito
      const q = Fr.P(0, 0, 7), G = crearMarco(q[0], q[2], Fr.ub, [-Fr.ua[0], -Fr.ua[1]]);
      cortinaAgua(D, G, -0.05, -3.5, 3.5, 10.2, 0.25, rng);
      const pts = [], rim = [];
      for (let k = 0; k < 18; k++) { const t = (TAU * k) / 18; pts.push(Fr.P(Math.cos(t) * 8.5, 0.05, 1 + Math.sin(t) * 6.5)); rim.push(Fr.P(Math.cos(t) * 9.4, 0.04, 1 + Math.sin(t) * 7.4)); }
      D.poli(rim, [0, 1, 0], ROCA.clara); D.poli(pts, [0, 1, 0], H('#4aa8c8'));
      ocupados.push(aabbDe(Fr, -10, -7, 10, 7));
      espuma(D, G, -0.4, -3.5, 3.5, 0.06, rng);
    }
    // rueda de la fortuna quieta y puestos de colores en el centro del circuito
    {
      ocupa(ruedaFortuna(D, 150, -150, rng));
      const fila = (z0, dir, xs) => {
        for (const x0 of xs) {
          const bx = puesto(D, x0, z0, 4 + rng() * 1.5, 2.6, dir, rng);
          if (rectLibre(bx.x0, bx.z0, bx.x1, bx.z1, 24) && !choca(bx.x0, bx.z0, bx.x1, bx.z1, 1.5)) ocupa(bx);
        }
      };
      fila(-100, 1, [60, 72, 84, 210, 222, 234]); fila(-205, -1, [60, 72, 84, 210, 222, 234]);
    }
    // papel picado cruzando la pista cada tanto y banderas a lo largo de las rectas
    for (const s of [120, 480, 1200, 1470, 1780]) {
      if (!geo.enRecta(s, 12)) continue;
      const a = lateral(s, -(ACO + 1.3)), b = lateral(s, ACO + 1.3);
      papelPicado(D, a.x, a.z, b.x, b.z, 7.2, rng); caja2(a.x, a.z, 0.3); caja2(b.x, b.z, 0.3);
    }
    for (let s = 250; s < largo - 60; s += 60) {
      if (!geo.enRecta(s, 10)) continue;
      const p = lateral(s, (Math.floor(s / 60) % 2 ? 1 : -1) * (ACO + 2.4));
      if (choca(p.x - 1, p.z - 1, p.x + 1, p.z + 1, 1)) continue;
      bandera(D, p.x, p.z, rng); caja2(p.x, p.z, 0.25);
    }
  }

  /** Casa o edificio de colores con puerta, ventanas y pretil; el frente (−ub) mira a la calle. */
  function edificio(D, F, A, Bd, alto, rng) {
    const pared = FACHADAS[Math.floor(rng() * FACHADAS.length)], P = F.P, ub = F.ub;
    cajaO(D, F, 0, 0, 0, A, alto, Bd, pared, aclarar(pared, 0.05));
    cajaO(D, F, -0.05, alto, -0.05, A + 0.05, alto + 0.4, Bd + 0.05, aclarar(pared, 0.1));
    cajaO(D, F, -0.05, 0, -0.05, A + 0.05, 0.5, Bd + 0.05, oscurecer(pared, 0.18));
    const quad = (a0, y0, a1, y1, c, e = 0) => D.poli([P(a0, y0, -0.012 - e), P(a1, y0, -0.012 - e), P(a1, y1, -0.012 - e), P(a0, y1, -0.012 - e)], [-ub[0], 0, -ub[1]], c);
    const pu = [H('#6b3f22'), H('#2f6f4e'), H('#2b5d8a'), H('#a63d2f')][Math.floor(rng() * 4)], pa = A * (0.3 + 0.4 * rng());
    quad(pa - 0.6, 0, pa + 0.6, 2.2, pu, 0.005);
    const cols = Math.max(2, Math.floor(A / 3.6)), pisos = Math.max(1, Math.floor((alto - 1) / 3.2));
    for (let f = 0; f < pisos; f++) for (let k = 0; k < cols; k++) {
      const a = (k + 0.5) * (A / cols), y = (f === 0 ? 1.1 : 0.9 + f * 3.1);
      if (f === 0 && Math.abs(a - pa) < 1.6) continue;
      quad(a - 0.7, y, a + 0.7, y + 1.5, C.blanco, 0.004); quad(a - 0.6, y + 0.1, a + 0.6, y + 1.4, rng() < 0.2 ? H('#f6d47a') : C.cristal, 0.008);
    }
  }

  // ---------------------------------------------------------------------------------- armado final
  const mallas = { suelo: construirSuelo(), pista: construirPista(), detalles: construirDetalles() };
  // el último paso: cajas del circuito que hayan quedado sobre el asfalto se descartan (no debería haber ninguna)
  const cajasOk = cajas.filter((c) => c.x1 > c.x0 && c.z1 > c.z0);

  return {
    tipo: 'pista', id: def.id, nombre: info.nombre, descripcion: info.descripcion, clase: def.clase, cerrada: !arr, semilla: sem,
    vueltas: def.vueltas, rivales: def.rivales,
    largo: arr ? def.largo : largo, ancho: def.ancho, paso: geo.paso,
    trazo: geo.trazo, puntoEn, proyectar: geo.proyectar, curvaturaEn: geo.curvaturaEn, superficie: geo.superficie,
    limites, salida, parrilla, meta, controles, arbol, cajas: cajasOk, curvas: geo.curvas, lamparas,
    topes: [], cruces: [], lineasAlto: [], focos: [], zonas: [], limite: null,
    objetos: !!def.objetos, rampas: fiesta.rampas, cajasSorpresa: fiesta.cajasSorpresa,
    mallas,
  };
}

// ------------------------------------------------------------------------------------------------ la regata (carrera en el mar)
/**
 * Regata de la Bahía: el mismo contrato de pista, pero en el mar de crearMar (lancha o moto acuática). El trazo es un circuito
 * cerrado de 24 m de ancho marcado con dos filas de boyas; no hay asfalto: `superficie` y `ola` son las del mar, y fuera de las
 * boyas se puede navegar (solo se pierde tiempo). Salida, meta y árbol de luces van en un pórtico que flota sobre dos pontones.
 */
function crearRegata(def, info, sem, semilla) {
  const mar = crearMar({ semilla: num(semilla, 1) });
  const segs = segsDePoligono(def.verts, def.radios);
  const geo = crearGeoCircuito(segs, def.ancho / 2, def.acot, true);
  const { largo, puntoEn, lateral } = geo;
  const HALF = def.ancho / 2, dentro = geo.giroTotal > 0 ? -1 : 1;
  const plan = def.objetos ? PLAN[def.id] : null, fiesta = plan ? datosFiesta(geo, plan, HALF, true) : { rampas: [], cajasSorpresa: [] };
  // tramos del canal donde hay roca a los lados (cueva y cascada): ahí no van boyas
  const roca = plan ? [[plan.cueva.s - 3, plan.cueva.s + plan.cueva.largo + 3], [plan.cascada.s - 3, plan.cascada.s + plan.cascada.largo + 3]] : [];
  const slot = (s, lado) => { const p = lateral(s, lado); return { x: p.x, z: p.z, rumbo: p.rumbo }; };
  // las lanchas son largas (6,2 m): las filas de la parrilla van cada 12 m y bien separadas a los lados
  const parrilla = [slot(-8, -4.5), slot(-8, 4.5), slot(-20, -dentro * 4.5)];
  const salida = slot(-20, dentro * 4.5);
  const meta = { s: 0 };
  const controles = [1, 2, 3, 4, 5].map((k) => (largo * k) / 6).concat([largo - 30]);
  const p0 = puntoEn(0), GX = p0.x, GZ = p0.z, PORT = HALF + 2.5; // la recta de salida va exacta al norte (rumbo 0)
  const luces = [];
  for (const lado of [-1, 1]) for (let n = 1; n <= 4; n++) luces.push({ x: GX + lado * (4.3 - 0.8 * n), y: 6.1, z: GZ + 1.0, color: n <= 3 ? 'amarillo' : 'verde', n, lado });
  const arbol = { x: GX, z: GZ, rumbo: PI, luces };
  const cajas = mar.cajas.slice();

  const construirDetalles = () => {
    const D = new Cons(), rng = crearRng(sem ^ 0x51ed27);
    const boyaN = proto(unir([esfera(0.55, 6, 8, C.naranja), cilindro(0.1, 0.1, 0.5, 6, C.blanco)].map((m, i) => (i ? transformar(m, m4.componer({ t: [0, 0.5, 0] })) : m))));
    const boyaB = proto(unir([esfera(0.55, 6, 8, C.blanco), cilindro(0.1, 0.1, 0.5, 6, C.naranja)].map((m, i) => (i ? transformar(m, m4.componer({ t: [0, 0.5, 0] })) : m))));
    const boyaGrande = proto(unir([cilindro(1.0, 1.2, 2.6, 10, C.amarillo), transformar(cilindro(0.15, 0.15, 1.4, 6, C.negro), m4.componer({ t: [0, 2.6, 0] })), transformar(esfera(0.35, 6, 8, C.rojo), m4.componer({ t: [0, 4.1, 0] }))]));
    // dos filas de boyas que marcan el canal (cada 12 m, alternando colores); cerca del pórtico no van para que no estorben
    let k = 0;
    for (let s = 6; s < largo - 6; s += 12, k++) {
      if (s < 14 || s > largo - 14 || roca.some(([a, b]) => s >= a && s <= b)) continue;
      for (const sg of [-1, 1]) { const p = lateral(s, sg * (HALF + 1)); D.inst(k % 2 ? boyaB : boyaN, p.x, -0.15, p.z, 0, 1, 1, 1); }
    }
    // boya grande amarilla por fuera de cada vuelta: avisa que viene la curva
    for (const a of geo.curvas) {
      if (a.angulo < 0.3) continue;
      const p = lateral((a.s0 + a.s1) / 2, a.giro * (HALF + 5));
      D.inst(boyaGrande, p.x, -0.6, p.z, rng() * TAU, 1, 1, 1);
      cajas.push({ x0: p.x - 1.2, z0: p.z - 1.2, x1: p.x + 1.2, z1: p.z + 1.2 });
      // flecha que dice hacia dónde gira, 40 m antes, del lado de afuera
      const q = lateral(mod(a.s0 - 40, largo), a.giro * (HALF + 4)), r = q.rumbo, f = [-Math.sin(r), -Math.cos(r)];
      D.caja(q.x - 1.4, -0.4, q.z - 1.4, q.x + 1.4, 0.5, q.z + 1.4, C.blanco); // pontón de la señal
      placa(D, q.x, q.z, -f[0], -f[1], 1.0, 2.4, 1.6, C.amarillo, C.negro, dibujaFlecha(-a.giro, C.negro));
    }
    // pórtico de salida y meta sobre dos pontones (la recta va al norte: marco alineado a los ejes)
    const FP = crearMarco(GX, GZ, [0, -1], [1, 0]);
    for (const sg of [-1, 1]) {
      cajaO(D, FP, -2.2, -0.6, sg * PORT - 1.4, 2.2, 0.55, sg * PORT + 1.4, C.blanco, C.rojo);          // pontón
      cajaO(D, FP, -0.4, 0.55, sg * PORT - 0.4, 0.4, 7.6, sg * PORT + 0.4, C.negro);                    // columna
      cajas.push({ x0: GX + sg * PORT - 1.4, z0: GZ - 2.2, x1: GX + sg * PORT + 1.4, z1: GZ + 2.2 });
    }
    viga(D, FP, PORT + 0.4, 6.6, 7.6);
    for (const sg of [-1, 1]) cajaO(D, FP, -0.5, 5.6, sg * 4.4, 0.9, 6.6, sg * 0.9, C.negro);
    for (const l of luces) D.caja(l.x - 0.3, l.y - 0.3, GZ + 0.9, l.x + 0.3, l.y + 0.3, l.z, C.hule);
    // la raya de meta: una fila de boyitas a cuadros entre los pontones (flotan, no chocan)
    for (let b = -HALF + 0.6, i = 0; b <= HALF - 0.6; b += 1.2, i++) D.caja(GX + b - 0.5, -0.1, GZ - 0.5, GX + b + 0.5, 0.18, GZ + 0.5, i % 2 ? C.negro : C.blanco);
    // banderas y papel picado sobre los pontones de la salida
    for (const sg of [-1, 1]) for (const dz of [-1.6, 1.6]) bandera(D, GX + sg * (PORT + 1.0), GZ + dz, rng);
    papelPicado(D, GX - PORT - 1.1, GZ - 30, GX + PORT + 1.1, GZ - 30, 7.0, rng);
    for (const sg of [-1, 1]) D.caja(GX + sg * (PORT + 1.1) - 0.8, -0.5, GZ - 30.8, GX + sg * (PORT + 1.1) + 0.8, 0.3, GZ - 29.2, C.blanco);
    if (plan) construirRio(D, rng);
    return D.malla();
  };

  /** Río de la Cascada: rampas flotantes, cueva de roca sobre el canal y una cascada que cae de un risco y cruza el canal. */
  function construirRio(D, rng) {
    for (const r of fiesta.rampas) rampaMalla(D, marcoEn(geo, r.s), HALF, true);
    { // cueva: un arco de roca de 60 a 90 m sobre el canal; las paredes (cajas) quedan fuera del canal
      const { s, largo: L } = plan.cueva, F = marcoEn(geo, s), abre = HALF + 1, hs = 6, hp = 11, alto = 17, ext = abre + 12;
      for (const b of macizoConArco(D, F, L, { abre, hs, hp, ext, alto, y0: -1.3 }, rng)) cajas.push(b);
      lomasSobre(D, F, L, ext, alto, rng, sem);
      const pTecho = proto(cilindro(0.7, 0, 3, 5, ROCA.oscura)), techo = (b) => hs + (hp - hs) * Math.sqrt(Math.max(0, 1 - (b / abre) ** 2));
      for (let a = 5; a < L - 2; a += 7) for (const b of [-8, -3, 3, 8]) {
        const bb = b + (rng() - 0.5) * 1.5, h = 1.4 + rng() * 1.8, q = F.P(a + (rng() - 0.5) * 2, techo(bb) - h + 0.2, bb);
        D.inst(pTecho, q[0], q[1], q[2], rng() * TAU, 1, h / 3, 1, [0.9, 0.9, 0.9]);
      }
    }
    { // cascada: un risco con la cortina de agua pegada al frente, del borde de arriba hasta el agua; el canal pasa por debajo
      const { s, largo: L } = plan.cascada, F = marcoEn(geo, s), abre = HALF + 1, ext = abre + 12, alto = 18;
      for (const b of macizoConArco(D, F, L, { abre, hs: 6, hp: 10, ext, alto, y0: -1.3 }, rng)) cajas.push(b);
      lomasSobre(D, F, L, ext, alto, rng, sem + 1);
      cortinaAgua(D, F, -0.2, -(ext - 1), ext - 1, alto, 0.1, rng); cortinaAgua(D, F, -0.5, -(ext - 1.6), ext - 1.6, alto - 0.5, 0.1, rng);
      espuma(D, F, -1.2, -(ext - 1), ext - 1, -0.05, rng);
    }
  }

  const mallas = { suelo: mar.mallas.suelo, mar: mar.mallas.mar, detalles: unir([mar.mallas.detalles, construirDetalles()]) };
  return {
    tipo: 'mar', agua: true, id: def.id, nombre: info.nombre, descripcion: info.descripcion, clase: 'circuito', cerrada: true, semilla: sem,
    vueltas: def.vueltas, rivales: def.rivales, largo, ancho: def.ancho, paso: geo.paso,
    trazo: geo.trazo, puntoEn, proyectar: geo.proyectar, curvaturaEn: geo.curvaturaEn, superficie: mar.superficie, ola: mar.ola,
    limites: mar.limites, salida, parrilla, meta, controles, arbol, cajas, curvas: geo.curvas,
    topes: [], cruces: [], lineasAlto: [], focos: [], zonas: [], limite: null,
    objetos: !!def.objetos, rampas: fiesta.rampas, cajasSorpresa: fiesta.cajasSorpresa,
    mallas,
  };
}
