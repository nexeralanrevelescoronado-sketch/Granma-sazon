// «Manejar», parte E: el mar (SPEC-manejo-mar-en-vivo §1). Una bahía de unos 1 400 × 1 400 m con playa al sur, un muelle de madera, un faro
// sobre rocas, dos islas con palmeras, rocas sueltas, barcos de pesca anclados, boyas (de canal, de «despacio» y del reto) y un circuito
// de puertas de boyas para jugar contra el reloj. Los nombres de los lugares son inventados y genéricos.
//
// Lógica PURA: sin DOM ni WebGL, módulo ES que corre igual en Node y en el navegador. Determinista: la misma `semilla` da el mismo mar
// (azar con semilla, nunca Math.random). Todo está dibujado con código (nada de fotos ni modelos de nadie).
//
// CONVENCIONES (SPEC §2): 1 unidad = 1 metro, +y arriba, norte = −z, este = +x. Rumbo `r`: adelante = (−sin r, 0, −cos r).
// La playa queda al SUR (z grande) y el mar abierto al norte. El agua está en y = 0.
//
// Lo que NO cambia con la semilla (para que el reto y la salida sean siempre los mismos): el tamaño de la bahía, dónde están las islas,
// el muelle, la salida y el circuito. Lo que sí cambia: el contorno de las islas y de la orilla, las palmeras, los barcos, los colores.
import { m4, clamp } from '../camino/mates.js';
import { color, caja as cajaMalla, cilindro, esfera, montana, unir, transformar } from '../camino/mallas.js';

// ------------------------------------------------------------------------------------------------ medidas
const LIM = 700;               // medio lado de la bahía (limites = ±700)
const BANDA_BAJO = 12;         // agua baja junto a la arena
const FONDO = -1.3;            // fondo de arena bajo el agua
const MUELLE = { x: 0, zFin: 413, ancho: 6, cubierta: 1.2 };   // cuerpo del muelle (la punta es una plataforma más ancha)
const PUNTA = { x0: -9, x1: 9, z0: 402, z1: 413 };
const DESPACIO = { x0: -230, x1: 230, z0: 440, limite: 15 };
const SALIDA = { x: 30, z: 424, rumbo: 0 };
/** Puntos de buceo (SPEC-manejo-buceo): boyas con la bandera roja de franja blanca, en agua honda y lejos de las islas, las otras boyas y los barcos. */
export const PUNTOS_BUCEO = [
  { id: 'buceo-palmas', x: 150, z: -230 },
  { id: 'buceo-chica', x: -250, z: 260 },
  { id: 'buceo-faro', x: -420, z: -180 },
];
/** Muellecitos de las islas (SPEC-manejo-isla): de madera, en la orilla de las islas con palmas y de cara a la bahía. Con la lancha casi
 *  parada en su punta sale «🏝️ Bajar a la isla». `a`: hacia dónde sale el muelle desde el centro de la isla (0 = +x, π/2 = +z). */
export const MUELLES_ISLA = [
  { id: 'isla-palmas', isla: 'palmas', a: Math.PI / 2 },
  { id: 'isla-chica', isla: 'chica', a: 0 },
];
const MUELLE_ISLA = { adentro: 3, afuera: 8, ancho: 2.4, cubierta: 0.75, llega: 3 }; // m desde la orilla: lo que entra en la arena, lo que sale al agua y dónde se para la lancha
const TAU = Math.PI * 2;

/** Puntos por donde pasa el circuito (centros de las puertas), en sentido contrario a las manecillas (por el este se va al norte). */
const RUTA = [[60, 330], [70, 150], [40, -60], [-20, -260], [-180, -340], [-290, -200], [-235, -20], [-175, 170], [-10, 360]];
const ANCHO_PUERTA = [18, 16, 16, 15, 16, 15, 16, 16, 16];

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);

/** Orilla de la playa: z donde empieza la arena, para cada x (ondulada). */
const orillaZ = (x, f) => 520 + 15 * Math.sin(x * 0.011 + f[0]) + 8 * Math.sin(x * 0.027 + f[1]) + 4 * Math.sin(x * 0.061 + f[2]);

// ------------------------------------------------------------------------------------------------ azar con semilla
function crearRng(semilla) {
  let a = (Math.floor(fin(semilla) ? semilla : 1) >>> 0) || 1;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------------------------------------ colores
const H = color.hex, mezcla = color.mezclar, aclarar = color.aclarar, oscurecer = color.oscurecer;
const C = {
  arenaSeca: H('#ecdba8'), arenaClara: H('#f1e4bd'), arenaMojada: H('#cdb98a'), arenaIsla: H('#e6d3a0'), pasto: H('#9fb06a'),
  turquesa: H('#58d6c8'), azul: H('#1b8fb5'), hondo: H('#14608f'), somero: H('#a9e0cf'),
  roca: H('#7d7a74'), rocaClara: H('#9a968c'), rocaOscura: H('#5d5b58'),
  madera: H('#a47a4d'), maderaClara: H('#b98d5a'), maderaOscura: H('#7a5636'), poste: H('#5e4129'),
  blanco: H('#f4f1e8'), rojo: H('#c8372d'), negro: H('#24262a'), cromo: H('#c9ced4'), cristal: H('#f6e29a'),
  verde: H('#2f9e55'), amarillo: H('#f2c230'), naranja: H('#ff7a1a'), tronco: H('#8a6a45'), hoja: H('#4f9a4a'),
};
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
function variar(c, rng, k = 0.06) {
  const t = (rng() - 0.5) * 2 * k;
  return t >= 0 ? aclarar(c, t) : oscurecer(c, -t);
}

// ------------------------------------------------------------------------------------------------ constructor de mallas
/** Acumula caras planas (cada cara con su normal) y las pasa a arreglos tipados con el formato de mallas.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  _v(p, n, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  /** Caja alineada a los ejes (sin fondo). Las medidas en cualquier orden. */
  caja(x0, y0, z0, x1, y1, z1, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const f = (a, b, d, e, n) => { const i = this.n; this._v(a, n, c); this._v(b, n, c); this._v(d, n, c); this._v(e, n, c); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
  }
  /** Triángulo por los dos lados (banderitas): dos caras con normales opuestas. */
  tri2(a, b, d, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) return;
    nx /= l; ny /= l; nz /= l;
    let i = this.n; this._v(a, [nx, ny, nz], c); this._v(b, [nx, ny, nz], c); this._v(d, [nx, ny, nz], c); this.idx.push(i, i + 1, i + 2);
    i = this.n; this._v(a, [-nx, -ny, -nz], c); this._v(d, [-nx, -ny, -nz], c); this._v(b, [-nx, -ny, -nz], c); this.idx.push(i, i + 1, i + 2);
  }
  malla() {
    return {
      pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col),
      idx: this.n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx),
    };
  }
}

/** Pone una malla de mallas.js con traslación, giro (rumbo `ry`, inclinación `rx`) y escala. */
const poner = (lista, m, x, y, z, ry = 0, e = 1, rx = 0) => { lista.push(transformar(m, m4.componer({ t: [x, y, z], ry, rx, e: [e, e, e] }))); };

/** Rejilla de ni × nj puntos; `f(i, j)` → { p: [x, y, z], c }. Normales suaves (promedio de las caras); las caras miran hacia arriba. */
function rejilla(ni, nj, f) {
  const n = ni * nj, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
    const k = (i * nj + j) * 3, r = f(i, j);
    pos[k] = r.p[0]; pos[k + 1] = r.p[1]; pos[k + 2] = r.p[2];
    col[k] = c01(r.c[0]); col[k + 1] = c01(r.c[1]); col[k + 2] = c01(r.c[2]);
  }
  const idx = [];
  const v = (i, j) => i * nj + j;
  for (let i = 0; i < ni - 1; i++) for (let j = 0; j < nj - 1; j++) {
    const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1);
    idx.push(a, c, b, a, d, c); // x hacia la derecha, z hacia abajo en pantalla: así mira hacia +y
  }
  return conNormales(pos, col, nor, idx);
}

/** Calcula normales suaves de una malla de triángulos (ponderadas por área) y arma la malla con el tipo de índice justo. */
function conNormales(pos, col, nor, idx) {
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const A = idx[t] * 3, B = idx[t + 1] * 3, D = idx[t + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
    const wx = pos[D] - pos[A], wy = pos[D + 1] - pos[A + 1], wz = pos[D + 2] - pos[A + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const q of [A, B, D]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; }
  }
  const N = pos.length / 3;
  for (let i = 0; i < N; i++) {
    const l = Math.hypot(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]);
    if (l > 1e-9) { nor[3 * i] /= l; nor[3 * i + 1] /= l; nor[3 * i + 2] /= l; } else { nor[3 * i] = 0; nor[3 * i + 1] = 1; nor[3 * i + 2] = 0; }
  }
  return { pos, nor, col, idx: N <= 65535 ? Uint16Array.from(idx) : Uint32Array.from(idx) };
}

// ------------------------------------------------------------------------------------------------ cálculos del circuito
const unit = (dx, dz) => { const l = Math.hypot(dx, dz); return l > 1e-9 ? [dx / l, dz / l] : [0, -1]; };

/** Puertas: centro, rumbo (el promedio entre cómo se llega y cómo se sale) y ancho. */
function armarPuertas() {
  const n = RUTA.length;
  return RUTA.map((p, i) => {
    const a = RUTA[(i + n - 1) % n], b = RUTA[(i + 1) % n];
    const e = unit(p[0] - a[0], p[1] - a[1]), s = unit(b[0] - p[0], b[1] - p[1]);
    const d = unit(e[0] + s[0], e[1] + s[1]);
    return { x: p[0], z: p[1], rumbo: Math.atan2(-d[0], -d[1]), ancho: ANCHO_PUERTA[i] };
  });
}

// ------------------------------------------------------------------------------------------------ el mar
export function crearMar({ semilla = 1 } = {}) {
  const sem = fin(semilla) ? Math.floor(semilla) : 1;
  const rng = crearRng(sem);
  const fase = [rng() * TAU, rng() * TAU, rng() * TAU];
  const limites = { x0: -LIM, z0: -LIM, x1: LIM, z1: LIM };
  const orilla = (x) => orillaZ(x, fase);

  // ---------------------------------------------------------------------------------- islas y rocas
  /** Cada isla tiene contorno irregular R(a) (con la semilla), y se trata igual la arena, la roca del faro y las rocas sueltas. */
  const defIslas = [
    { id: 'palmas', tipo: 'isla', x: 260, z: -120, r: 85, alto: 2.4, palmas: 16 },
    { id: 'chica', tipo: 'isla', x: -330, z: 140, r: 52, alto: 2.0, palmas: 9 },
    { id: 'faro', tipo: 'faro', x: -440, z: -330, r: 36, alto: 3.4, palmas: 0 },
    { id: 'roca1', tipo: 'roca', x: 150, z: -390, r: 7, alto: 3.2, palmas: 0 },
    { id: 'roca2', tipo: 'roca', x: -90, z: -150, r: 5, alto: 2.4, palmas: 0 },
    { id: 'roca3', tipo: 'roca', x: 420, z: 120, r: 6, alto: 2.8, palmas: 0 },
    { id: 'roca4', tipo: 'roca', x: -520, z: 330, r: 8, alto: 3.4, palmas: 0 },
    { id: 'roca5', tipo: 'roca', x: 520, z: -330, r: 5, alto: 2.2, palmas: 0 },
    { id: 'roca6', tipo: 'roca', x: 330, z: 310, r: 6, alto: 2.6, palmas: 0 },
    { id: 'roca7', tipo: 'roca', x: -190, z: 420, r: 5, alto: 2.2, palmas: 0 },
  ];
  const islas = defIslas.map((d) => {
    const f1 = rng() * TAU, f2 = rng() * TAU, f3 = rng() * TAU, k = d.tipo === 'roca' ? 0.16 : 0.1;
    const radio = (a) => d.r * (1 + k * Math.sin(2 * a + f1) + k * 0.7 * Math.sin(3 * a + f2) + k * 0.4 * Math.sin(5 * a + f3));
    return { ...d, radio, rMax: d.r * (1 + k * 2.1) };
  });
  const enIsla = (is, x, z) => { // devuelve distancia a la orilla (negativa = adentro), o Infinity si está lejos
    const dx = x - is.x, dz = z - is.z, lim = is.rMax + BANDA_BAJO;
    if (dx * dx + dz * dz > lim * lim) return Infinity;
    return Math.hypot(dx, dz) - is.radio(Math.atan2(dz, dx));
  };

  /** 'agua' | 'bajo' | 'arena'. Fuera de la bahía todo cuenta como arena (nadie pasa de los límites). */
  function superficie(x, z) {
    if (!fin(x) || !fin(z)) return 'agua';
    if (x < -LIM || x > LIM || z < -LIM || z > LIM) return 'arena';
    const o = z - orilla(x);
    if (o >= 0) return 'arena';
    let r = o >= -BANDA_BAJO ? 'bajo' : 'agua';
    for (const is of islas) {
      const d = enIsla(is, x, z);
      if (d < 0) return 'arena';
      if (d < BANDA_BAJO) r = 'bajo';
    }
    return r;
  }

  /** Altura del agua (m), −0.35..0.35: tres olas que viajan en distintas direcciones. Barata y siempre finita. */
  function ola(x, z, t) {
    const X = num(x), Z = num(z), T = num(t);
    return 0.15 * Math.sin(0.052 * X + 0.021 * Z + 0.9 * T)
      + 0.12 * Math.sin(-0.017 * X + 0.061 * Z + 1.3 * T + 1.7)
      + 0.07 * Math.sin(0.093 * X - 0.047 * Z + 1.9 * T + 4.1);
  }

  /** Distancia aproximada a la tierra más cercana (m): sirve para teñir el agua (turquesa cerca, profundo lejos). */
  function distTierra(x, z) {
    let d = orilla(x) - z;
    for (const is of islas) {
      const dx = x - is.x, dz = z - is.z;
      d = Math.min(d, Math.hypot(dx, dz) - is.radio(Math.atan2(dz, dx)));
    }
    return Math.max(0, d);
  }

  // ---------------------------------------------------------------------------------- cajas
  const cajas = [];
  const pad = (a, p) => ({ x0: a.x0 - p, z0: a.z0 - p, x1: a.x1 + p, z1: a.z1 + p });
  // muelle: el cuerpo y la plataforma de la punta
  cajas.push({ x0: MUELLE.x - MUELLE.ancho / 2 - 0.5, z0: MUELLE.zFin, x1: MUELLE.x + MUELLE.ancho / 2 + 0.5, z1: orilla(MUELLE.x) });
  cajas.push({ x0: PUNTA.x0 - 0.5, z0: PUNTA.z0 - 0.5, x1: PUNTA.x1 + 0.5, z1: PUNTA.z1 + 0.5 });
  // islas y rocas: tiras de la forma real (cada tira solo cubre lo que está seguro adentro de la arena)
  for (const is of islas) {
    const paso = Math.max(2, is.r / 10), margen = 0.96;
    const dentro = (x, z) => Math.hypot(x - is.x, z - is.z) < is.radio(Math.atan2(z - is.z, x - is.x)) * margen;
    for (let z0 = is.z - is.rMax; z0 < is.z + is.rMax; z0 += paso) {
      const z1 = z0 + paso, zc = z0 + paso / 2;
      let ini = null;
      const paso2 = Math.max(0.5, is.r / 40);
      for (let x = is.x - is.rMax; x <= is.x + is.rMax + paso2; x += paso2) {
        const ok = x <= is.x + is.rMax && dentro(x, z0) && dentro(x, z1) && dentro(x, zc);
        if (ok && ini === null) ini = x;
        if (!ok && ini !== null) {
          const fx = x - paso2;
          if (fx - ini >= 1) cajas.push({ x0: ini, z0, x1: fx, z1 });
          ini = null;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------- circuito
  const puertas = armarPuertas();
  const reto = { puertas, vueltas: 1 };

  // ---------------------------------------------------------------------------------- barcos anclados
  const defBarcos = [
    { x: -150, z: 455, k: 0 }, { x: 175, z: 470, k: 1 }, { x: 320, z: 190, k: 2 },
  ];
  const barcos = defBarcos.map((b) => ({ ...b, rumbo: rng() * TAU, largo: 9 + rng() * 2.5, casco: [H('#f2f0e8'), H('#e9e2cf'), H('#dfeaf0')][b.k % 3], franja: [C.rojo, H('#2b6aa8'), H('#2f9e55')][b.k % 3] }));
  for (const b of barcos) { // la caja cubre el rectángulo girado del casco (≈ 10 × 3,6 m)
    const hl = b.largo / 2 + 0.3, hw = 1.9, s = Math.sin(b.rumbo), c = Math.cos(b.rumbo);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [lx, lz] of [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]]) {
      const wx = b.x + c * lx + s * lz, wz = b.z - s * lx + c * lz;
      x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
    }
    cajas.push({ x0, z0, x1, z1 });
  }

  // ---------------------------------------------------------------------------------- boyas
  const boyas = [];
  // límite del mundo: una línea de boyas de canal (rojas y verdes) a 30 m de la orilla de la bahía; el lado sur es la playa
  {
    let n = 0;
    const linea = (ax, az, bx, bz) => {
      const largo = Math.hypot(bx - ax, bz - az), k = Math.round(largo / 40);
      for (let i = 0; i <= k; i++) {
        const x = ax + ((bx - ax) * i) / k, z = az + ((bz - az) * i) / k;
        if (superficie(x, z) === 'agua') boyas.push({ x, z, tipo: 'canal', n: n++ });
      }
    };
    linea(-LIM + 30, -LIM + 30, LIM - 30, -LIM + 30);
    linea(-LIM + 30, -LIM + 30, -LIM + 30, LIM - 30);
    linea(LIM - 30, -LIM + 30, LIM - 30, LIM - 30);
  }
  // zona de «despacio»: boyas amarillas por el borde que da al mar y por los lados, hasta la arena
  {
    const z0 = DESPACIO.z0;
    for (let x = DESPACIO.x0; x <= DESPACIO.x1 + 0.1; x += 30) boyas.push({ x, z: z0, tipo: 'despacio' });
    for (const x of [DESPACIO.x0, DESPACIO.x1]) for (let z = z0 + 30; z < orilla(x) - 14; z += 30) boyas.push({ x, z, tipo: 'despacio' });
  }
  // puertas del reto: dos boyas naranjas por puerta
  puertas.forEach((p, i) => {
    const px = Math.cos(p.rumbo), pz = -Math.sin(p.rumbo); // perpendicular a la marcha
    for (const s of [-1, 1]) boyas.push({ x: p.x + px * s * p.ancho / 2, z: p.z + pz * s * p.ancho / 2, tipo: 'reto', n: i });
  });

  // ---------------------------------------------------------------------------------- lugares (letreros al pasar cerca)
  const isla = (id) => islas.find((i) => i.id === id);
  const lugares = [
    { id: 'muelle', x: 0, z: 440, radio: 60, nombre: { es: 'Muelle', en: 'Pier' } },
    { id: 'playa', x: 0, z: 540, radio: 90, nombre: { es: 'Playa', en: 'Beach' } },
    { id: 'faro', x: isla('faro').x, z: isla('faro').z, radio: 90, nombre: { es: 'Faro', en: 'Lighthouse' } },
    { id: 'palmas', x: isla('palmas').x, z: isla('palmas').z, radio: 140, nombre: { es: 'Isla de las Palmas', en: 'Palm Island' } },
    { id: 'chica', x: isla('chica').x, z: isla('chica').z, radio: 90, nombre: { es: 'Isla Chiquita', en: 'Little Island' } },
  ];

  // ---------------------------------------------------------------------------------- puntos de buceo (con la lancha parada junto a la boya se baja a buscar tesoros)
  const buceo = PUNTOS_BUCEO.filter((p) => superficie(p.x, p.z) === 'agua').map((p) => ({ ...p }));

  // ---------------------------------------------------------------------------------- muellecitos de las islas (con la lancha parada en la punta se baja a juntar lo del aguachile)
  const desembarco = MUELLES_ISLA.map((d) => {
    const is = isla(d.isla), ro = is.radio(d.a), ux = Math.cos(d.a), uz = Math.sin(d.a), M = MUELLE_ISLA;
    const en = (s) => [is.x + ux * (ro + s), is.z + uz * (ro + s)];
    const [ax, az] = en(-M.adentro), [bx, bz] = en(M.afuera), [x, z] = en(M.afuera + M.llega);
    const hx = Math.abs(uz) * (M.ancho / 2), hz = Math.abs(ux) * (M.ancho / 2); // medio ancho de lado (el muelle va derecho, en x o en z)
    const caja = { x0: Math.min(ax, bx) - hx, z0: Math.min(az, bz) - hz, x1: Math.max(ax, bx) + hx, z1: Math.max(az, bz) + hz };
    cajas.push({ ...caja });
    const lugar = lugares.find((l) => l.id === d.isla);
    return { id: d.id, isla: d.isla, a: d.a, x, z, caja, nombre: lugar ? { ...lugar.nombre } : { es: 'Isla', en: 'Island' } };
  });

  // ================================================================================== MALLAS
  const mallas = { suelo: construirSuelo(), mar: construirMar(), detalles: construirDetalles() };

  return {
    tipo: 'mar', semilla: sem, limites,
    salida: { ...SALIDA }, limite: 60,
    zonas: [{ x0: DESPACIO.x0, z0: DESPACIO.z0, x1: DESPACIO.x1, z1: LIM, limite: DESPACIO.limite }],
    cajas, topes: [], focos: [], cruces: [],
    superficie, ola, boyas, reto, lugares, buceo, desembarco, mallas,
  };

  // ---------------------------------------------------------------------------------- malla: fondo, playa, islas, cerros
  function construirSuelo() {
    const r = crearRng(sem * 7 + 11), partes = [];
    // fondo de arena bajo el agua (más oscuro y verdoso donde es profundo)
    {
      const xs = []; for (let x = -1100; x <= 1100; x += 100) xs.push(x);
      partes.push(rejilla(xs.length, xs.length, (i, j) => {
        const x = xs[i], z = xs[j], d = clamp(distTierra(x, z) / 400, 0, 1);
        return { p: [x, FONDO - 0.05, z], c: mezcla(H('#d6c593'), H('#58807f'), d) };
      }));
    }
    // playa del sur: de y = −1,3 mar adentro a −0,4 en la orilla, 0 en la línea del agua, hasta 1,5 tierra adentro
    {
      const offs = [-16, -9, -3, 0, 3.5, 20, 45, 90, 180];
      const alt = [FONDO, -1.0, -0.62, -0.4, 0.0, 0.7, 1.5, 1.7, 1.7];
      const nx = Math.round((2 * LIM) / 20) + 1;
      partes.push(rejilla(nx, offs.length, (i, j) => {
        const x = -LIM - 20 + i * ((2 * LIM + 40) / (nx - 1)), o = offs[j];
        const ruido = (Math.sin(x * 0.13 + j * 1.7) + Math.sin(x * 0.047 + j)) * 0.03;
        const seca = clamp((o - 3) / 60, 0, 1);
        const c = o < 0 ? mezcla(C.somero, C.arenaMojada, clamp((o + 16) / 16, 0, 1)) : mezcla(C.arenaMojada, mezcla(C.arenaClara, C.arenaSeca, seca), clamp(o / 8, 0, 1));
        return { p: [x, alt[j] + (j > 0 && j < 6 ? ruido : 0), orilla(x) + o], c: o > 120 ? mezcla(c, C.pasto, clamp((o - 120) / 60, 0, 0.6)) : c };
      }));
    }
    // islas, faro y rocas: anillos de la orilla hacia adentro, y dos anillos de agua baja hacia afuera
    for (const is of islas) partes.push(mallaIsla(is, r));
    // cerros detrás de la playa y montañas lejanas azuladas alrededor
    {
      const verdes = [H('#7c9a58'), H('#8a9e5c'), H('#9a9a5a'), H('#6f8f55'), H('#a08f58')];
      for (let k = 0; k < 11; k++) {
        const x = -900 + k * 180 + (r() - 0.5) * 80, z = 920 + r() * 140, rad = 120 + r() * 100, alto = 35 + r() * 55;
        partes.push(transformar(montana(rad, alto, verdes[Math.floor(r() * verdes.length)], { lados: 12, anillos: 4, semilla: sem * 31 + k }), m4.componer({ t: [x, -0.4, z], ry: r() * TAU })));
      }
      const lejos = [H('#7f93a8'), H('#8aa0b2'), H('#76899f')];
      for (let k = 0; k < 16; k++) {
        const a = (TAU * k) / 16 + (r() - 0.5) * 0.3, d = 1500 + r() * 400;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        if (z > 600) continue; // por el sur ya están los cerros
        partes.push(transformar(montana(180 + r() * 140, 70 + r() * 80, lejos[Math.floor(r() * 3)], { lados: 12, anillos: 4, semilla: sem * 17 + k }), m4.componer({ t: [x, -1, z], ry: r() * TAU })));
      }
    }
    return unir(partes);
  }

  /** Malla de una isla (arena), del faro (roca) o de una roca suelta. */
  function mallaIsla(is, r) {
    const K = is.tipo === 'roca' ? 20 : 36;
    const us = [0, 0.3, 0.6, 0.85, 1];
    const perfil = is.tipo === 'isla' ? [1, 0.85, 0.55, 0.22, 0] : [1, 0.92, 0.62, 0.28, 0];
    const fuera = [[5, -0.75], [14, FONDO]];
    const NJ = us.length + fuera.length, NI = K + 1; // la última columna repite la primera (cierra el anillo)
    const ruido = [];
    for (let k = 0; k < K; k++) ruido.push((r() - 0.5) * 2);
    const colorDe = (j, k) => {
      const u = j < us.length ? us[j] : 1;
      if (is.tipo !== 'isla') return variar(mezcla(C.rocaClara, C.rocaOscura, (1 - u) * 0.3 + (ruido[k % K] + 1) * 0.12), r, 0.02);
      if (j >= us.length) return mezcla(C.somero, C.arenaMojada, j === us.length ? 0.55 : 0.1);
      return mezcla(mezcla(C.pasto, C.arenaIsla, clamp(u * 1.4, 0, 1)), C.arenaClara, u > 0.8 ? 0.4 : 0);
    };
    const m = rejilla(NI, NJ, (i, j) => {
      const k = i % K, a = (TAU * k) / K, R = is.radio(a);
      let rad, y;
      if (j < us.length) {
        rad = us[j] * R;
        y = is.alto * perfil[j] * (is.tipo === 'isla' ? 1 : 1 + ruido[k] * 0.12 * (1 - us[j]));
        if (j > 0 && j < us.length - 1) y += ruido[k] * (is.tipo === 'isla' ? 0.12 : 0.3);
      } else { rad = R + fuera[j - us.length][0]; y = fuera[j - us.length][1]; }
      return { p: [is.x + Math.cos(a) * rad, y, is.z + Math.sin(a) * rad], c: colorDe(j, k) };
    });
    // la rejilla de arriba mira hacia +y con (x, z) = (i, j); aquí i es el ángulo y j el radio, así que el giro sale al revés: se invierte
    const idx = m.idx.slice();
    for (let t = 0; t + 2 < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
    return arriba({ pos: m.pos, col: m.col, idx });
  }

  /** Rehace las normales de una malla de relieve cuidando que miren hacia arriba (si salieron al revés se invierte el giro). */
  function arriba(m) {
    const nor = new Float32Array(m.pos.length);
    const idx = Array.from(m.idx);
    let ny = 0;
    for (let t = 0; t + 2 < idx.length; t += 3) {
      const A = idx[t] * 3, B = idx[t + 1] * 3, D = idx[t + 2] * 3;
      ny += (m.pos[B + 2] - m.pos[A + 2]) * (m.pos[D] - m.pos[A]) - (m.pos[B] - m.pos[A]) * (m.pos[D + 2] - m.pos[A + 2]);
    }
    if (ny < 0) for (let t = 0; t + 2 < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
    return conNormales(Float32Array.from(m.pos), Float32Array.from(m.col), nor, idx);
  }

  // ---------------------------------------------------------------------------------- malla: el agua
  function construirMar() {
    const N = 60, paso = (2 * LIM) / N;
    const colorAgua = (x, z) => {
      const d = distTierra(x, z);
      const c = mezcla(C.turquesa, C.azul, clamp(d / 300, 0, 1));
      return mezcla(c, C.hondo, clamp((d - 300) / 500, 0, 1));
    };
    const dentro = rejilla(N + 1, N + 1, (i, j) => { const x = -LIM + i * paso, z = -LIM + j * paso; return { p: [x, 0, z], c: colorAgua(x, z) }; });
    // anillo de afuera: cuatro cuadros enormes hasta el horizonte, siempre en el color de mar hondo
    const G = 3600, B = new Cons();
    const hondo = C.hondo;
    for (const [x0, z0, x1, z1] of [[-G, -G, G, -LIM], [-G, LIM, G, G], [-G, -LIM, -LIM, LIM], [LIM, -LIM, G, LIM]]) {
      const i = B.n, n = [0, 1, 0];
      B._v([x0, 0, z1], n, hondo); B._v([x1, 0, z1], n, hondo); B._v([x1, 0, z0], n, hondo); B._v([x0, 0, z0], n, hondo);
      B.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    }
    return unir([dentro, B.malla()]);
  }

  // ---------------------------------------------------------------------------------- malla: detalles
  function construirDetalles() {
    const r = crearRng(sem * 13 + 5), D = new Cons(), extras = [];
    const alturaPlaya = (o) => { // altura de la arena a o metros de la orilla (la misma curva del suelo)
      const offs = [-16, -9, -3, 0, 3.5, 20, 45, 90, 180], alt = [FONDO, -1.0, -0.62, -0.4, 0.0, 0.7, 1.5, 1.7, 1.7];
      if (o <= offs[0]) return alt[0];
      for (let k = 1; k < offs.length; k++) if (o <= offs[k]) return alt[k - 1] + ((alt[k] - alt[k - 1]) * (o - offs[k - 1])) / (offs[k] - offs[k - 1]);
      return alt[alt.length - 1];
    };

    // ---- palmeras (dos formas) ----
    const palmera = (alto, tono) => {
      const partes = [cilindro(0.15, 0.27, alto, 6, mezcla(C.tronco, C.maderaOscura, tono * 0.3))];
      partes.push(transformar(esfera(0.32, 3, 5, H('#6b4a2a')), m4.componer({ t: [0.1, alto - 0.1, 0.1] })));
      for (let k = 0; k < 7; k++) {
        const hoja = transformar(cajaMalla(0.8, 0.05, 3.6, mezcla(C.hoja, H('#2f7a3a'), (k % 3) * 0.25 + tono * 0.2)), m4.componer({ t: [0, 0, 1.8] }));
        partes.push(transformar(hoja, m4.componer({ t: [0, alto, 0], ry: (TAU * k) / 7, rx: 0.42 + (k % 2) * 0.22 })));
      }
      return unir(partes);
    };
    const palmeras = [palmera(6.5, 0), palmera(8.2, 0.5)];
    const ponerPalma = (x, y, z) => poner(extras, palmeras[r() < 0.5 ? 0 : 1], x, y, z, r() * TAU, 0.85 + r() * 0.35);

    // ---- sombrillas, palapas y toallas en la playa (en la arena seca, lejos del muelle) ----
    {
      const sombrilla = (c1) => unir([cilindro(0.035, 0.045, 2.4, 5, C.blanco), transformar(cilindro(0, 1.35, 0.55, 8, c1), m4.componer({ t: [0, 2.0, 0] }))]);
      const colores = [C.rojo, H('#2b6aa8'), C.amarillo, H('#d6407f'), C.verde];
      const protos = colores.map(sombrilla);
      let colocadas = 0;
      for (let k = 0; k < 90 && colocadas < 16; k++) {
        const x = -250 + r() * 500, o = 14 + r() * 40;
        if (Math.abs(x) < 16) continue;
        poner(extras, protos[Math.floor(r() * protos.length)], x, alturaPlaya(o) - 0.05, orilla(x) + o, r() * TAU, 1, (r() - 0.5) * 0.18);
        if (r() < 0.7) poner(extras, cajaMalla(1.7, 0.04, 0.8, variar(colores[Math.floor(r() * 5)], r, 0.1)), x + 1.2, alturaPlaya(o), orilla(x) + o + 0.9, r() * TAU);
        colocadas++;
      }
      // palapas: techo de palma sobre cuatro postes, con una banca
      const palapa = unir([
        ...[[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].map(([x, z]) => transformar(cilindro(0.09, 0.11, 2.4, 6, C.maderaOscura), m4.componer({ t: [x, 0, z] }))),
        transformar(cilindro(0, 3.1, 1.7, 8, H('#c9a45c')), m4.componer({ t: [0, 2.3, 0] })),
        transformar(cajaMalla(2.4, 0.3, 0.5, C.madera), m4.componer({ t: [0, 0, 0.9] })),
      ]);
      for (const [x, o] of [[-90, 20], [-140, 26], [95, 22], [150, 30]]) {
        poner(extras, palapa, x, alturaPlaya(o), orilla(x) + o, 0);
        cajas.push({ x0: x - 2.2, z0: orilla(x) + o - 2.2, x1: x + 2.2, z1: orilla(x) + o + 2.2 });
      }
      // palmeras de la playa (con una caja pequeña en el tronco)
      for (let k = 0; k < 28; k++) {
        const x = -330 + (660 * k) / 27 + (r() - 0.5) * 18, o = 52 + r() * 40;
        if (Math.abs(x) < 20) continue;
        ponerPalma(x, alturaPlaya(o) - 0.1, orilla(x) + o);
        cajas.push({ x0: x - 0.5, z0: orilla(x) + o - 0.5, x1: x + 0.5, z1: orilla(x) + o + 0.5 });
      }
    }

    // ---- palmeras de las islas ----
    for (const is of islas) {
      for (let k = 0; k < is.palmas; k++) {
        const a = r() * TAU, u = 0.15 + r() * 0.6, rad = u * is.radio(a);
        const y = is.alto * (1 - u * 1.1 + (u > 0.8 ? 0 : 0)) * 0.85;
        ponerPalma(is.x + Math.cos(a) * rad, Math.max(0.3, y) - 0.1, is.z + Math.sin(a) * rad);
      }
    }

    // ---- el muelle: cubierta de tablones, pilotes, barandal, lámparas ----
    {
      const zs = orilla(MUELLE.x), x0 = MUELLE.x - MUELLE.ancho / 2, x1 = MUELLE.x + MUELLE.ancho / 2, y = MUELLE.cubierta;
      const tablas = [C.madera, C.maderaClara, mezcla(C.madera, C.maderaOscura, 0.35)];
      let k = 0;
      for (let z = MUELLE.zFin; z < zs; z += 1.0, k++) D.caja(x0, y - 0.14, z, x1, y, Math.min(zs, z + 0.92), tablas[(k * 7 + (k >> 2)) % 3]);
      k = 0;
      for (let z = PUNTA.z0; z < PUNTA.z1; z += 1.0, k++) D.caja(PUNTA.x0, y - 0.14, z, PUNTA.x1, y, z + 0.92, tablas[(k * 5 + 1) % 3]);
      D.caja(x0 - 0.1, y - 0.5, MUELLE.zFin, x0 + 0.2, y - 0.14, zs, C.maderaOscura); // vigas laterales
      D.caja(x1 - 0.2, y - 0.5, MUELLE.zFin, x1 + 0.1, y - 0.14, zs, C.maderaOscura);
      const pilote = cilindro(0.2, 0.22, y + 0.2 - FONDO, 6, C.poste);
      for (let z = MUELLE.zFin + 1; z < zs - 6; z += 4) for (const x of [x0 + 0.3, x1 - 0.3]) poner(extras, pilote, x, FONDO, z);
      for (const x of [PUNTA.x0 + 0.5, 0, PUNTA.x1 - 0.5]) for (const z of [PUNTA.z0 + 0.5, PUNTA.z1 - 0.5]) poner(extras, pilote, x, FONDO, z);
      // barandal: postes cada 4 m y dos barras a cada lado del cuerpo; el contorno de la punta menos el lado que da a tierra
      const barandal = (ax, az, bx, bz) => {
        const largo = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(largo / 4));
        for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n; D.caja(x - 0.05, y, z - 0.05, x + 0.05, y + 1.05, z + 0.05, C.maderaOscura); }
        for (const h of [0.55, 1.0]) D.caja(Math.min(ax, bx) - 0.04, y + h, Math.min(az, bz) - 0.04, Math.max(ax, bx) + 0.04, y + h + 0.07, Math.max(az, bz) + 0.04, C.maderaClara);
      };
      barandal(x0, PUNTA.z1, x0, zs - 4); barandal(x1, PUNTA.z1, x1, zs - 4);
      barandal(PUNTA.x0, PUNTA.z0, PUNTA.x1, PUNTA.z0); barandal(PUNTA.x0, PUNTA.z0, PUNTA.x0, PUNTA.z1 - 1); barandal(PUNTA.x1, PUNTA.z0, PUNTA.x1, PUNTA.z1 - 1);
      // bolardos y lámparas en la punta
      for (const x of [PUNTA.x0 + 1.2, PUNTA.x1 - 1.2]) {
        D.caja(x - 0.15, y, PUNTA.z0 + 1.2, x + 0.15, y + 0.5, PUNTA.z0 + 1.5, C.negro);
        D.caja(x - 0.06, y, PUNTA.z1 - 1.5, x + 0.06, y + 2.8, PUNTA.z1 - 1.38, C.poste);
        D.caja(x - 0.16, y + 2.8, PUNTA.z1 - 1.6, x + 0.16, y + 3.05, PUNTA.z1 - 1.28, C.cristal);
      }
      // una banca y un cajón de pescador en la punta
      D.caja(-2.5, y, PUNTA.z0 + 4, 2.5, y + 0.45, PUNTA.z0 + 4.6, C.maderaClara);
      D.caja(3.5, y, PUNTA.z0 + 6, 5, y + 0.8, PUNTA.z0 + 7.4, H('#2b6aa8'));
    }

    // ---- el faro rojo y blanco sobre rocas ----
    {
      const f = isla('faro'), base = f.alto - 0.1, partes = [];
      let y = 0;
      for (let k = 0; k < 5; k++) { // cinco tramos que se afinan hacia arriba
        const r0 = 3.4 - k * 0.24, r1 = 3.4 - (k + 1) * 0.24;
        partes.push(transformar(cilindro(r1, r0, 4.2, 14, k % 2 === 0 ? C.rojo : C.blanco), m4.componer({ t: [0, y, 0] })));
        y += 4.2;
      }
      partes.push(transformar(cilindro(3.0, 3.0, 0.4, 14, C.negro), m4.componer({ t: [0, y, 0] }))); // galería
      for (let k = 0; k < 12; k++) { const a = (TAU * k) / 12; partes.push(transformar(cajaMalla(0.1, 0.9, 0.1, C.cromo), m4.componer({ t: [Math.cos(a) * 2.9, y + 0.4, Math.sin(a) * 2.9] }))); }
      y += 0.4;
      partes.push(transformar(cilindro(1.5, 1.5, 2.4, 12, C.cristal), m4.componer({ t: [0, y, 0] })));
      for (let k = 0; k < 4; k++) { const a = (TAU * k) / 4 + 0.4; partes.push(transformar(cajaMalla(0.16, 2.4, 0.16, C.blanco), m4.componer({ t: [Math.cos(a) * 1.5, y, Math.sin(a) * 1.5] }))); }
      y += 2.4;
      partes.push(transformar(cilindro(0, 2.1, 1.9, 12, C.rojo), m4.componer({ t: [0, y, 0] })));
      partes.push(transformar(cilindro(0.06, 0.06, 1.2, 5, C.negro), m4.componer({ t: [0, y + 1.9, 0] })));
      poner(extras, unir(partes), f.x, base, f.z);
      // casita del farero junto a la torre
      poner(extras, unir([cajaMalla(5, 2.8, 4, C.blanco), transformar(cilindro(0, 4.2, 1.5, 4, C.rojo), m4.componer({ t: [0, 2.8, 0], ry: Math.PI / 4 }))]), f.x + 9, base - 0.2, f.z + 3, 0.3);
      // rocas grandes alrededor de la orilla del islote
      for (let k = 0; k < 9; k++) {
        const a = (TAU * k) / 9 + r() * 0.5, rad = f.radio(a) * (0.6 + r() * 0.3);
        poner(extras, montana(2.5 + r() * 3, 2 + r() * 3.5, variar(C.roca, r, 0.1), { lados: 8, anillos: 3, semilla: sem * 5 + k }), f.x + Math.cos(a) * rad, 0.3 + f.alto * (1 - rad / f.radio(a)) * 0.6, f.z + Math.sin(a) * rad, r() * TAU);
      }
    }

    // ---- barcos de pesca anclados (casco, cabina, mástil y una boya de ancla) ----
    for (const b of barcos) {
      const L = b.largo / 2, casco = [[0, -L - 1.4], [1.35, -L + 1.6], [1.75, -0.5], [1.7, L - 0.6], [1.0, L], [-1.0, L], [-1.7, L - 0.6], [-1.75, -0.5], [-1.35, -L + 1.6]];
      const hull = (esc, alto, c) => prismaCasco(casco.map(([x, z]) => [x * esc, z * esc]), alto, c);
      const partes = [
        transformar(hull(1, 1.7, b.casco), m4.componer({ t: [0, -0.6, 0] })),
        transformar(hull(1.03, 0.22, b.franja), m4.componer({ t: [0, 0.55, 0] })),
        transformar(hull(0.86, 0.1, C.maderaClara), m4.componer({ t: [0, 1.1, 0] })),
        transformar(cajaMalla(2.3, 1.5, 2.6, mezcla(b.casco, C.blanco, 0.5)), m4.componer({ t: [0, 1.2, L * 0.25] })),
        transformar(cajaMalla(2.0, 0.5, 0.1, C.cristal), m4.componer({ t: [0, 1.9, L * 0.25 - 1.3] })),
        transformar(cajaMalla(2.5, 0.12, 2.8, b.franja), m4.componer({ t: [0, 2.7, L * 0.25] })),
        transformar(cilindro(0.07, 0.1, 5.2, 6, C.cromo), m4.componer({ t: [0, 1.1, -L * 0.45] })),
        transformar(cilindro(0.05, 0.05, 2.5, 5, C.cromo), m4.componer({ t: [0, 1.1, -L * 0.45], rx: -0.9 })),
        transformar(cajaMalla(0.5, 0.4, 0.5, C.naranja), m4.componer({ t: [1.2, 1.1, L - 1.2] })),
      ];
      poner(extras, unir(partes), b.x, 0, b.z, b.rumbo);
    }

    // ---- boyas ----
    {
      const canalR = unir([cilindro(0.3, 0.42, 1.0, 8, C.rojo), transformar(cilindro(0, 0.3, 0.45, 8, C.rojo), m4.componer({ t: [0, 1.0, 0] })), transformar(cilindro(0.46, 0.46, 0.14, 8, C.blanco), m4.componer({ t: [0, 0.1, 0] }))]);
      const canalV = unir([cilindro(0.3, 0.42, 1.0, 8, C.verde), transformar(cajaMalla(0.34, 0.34, 0.34, C.verde), m4.componer({ t: [0, 1.0, 0] })), transformar(cilindro(0.46, 0.46, 0.14, 8, C.blanco), m4.componer({ t: [0, 0.1, 0] }))]);
      const despacio = unir([cilindro(0.34, 0.42, 0.9, 8, C.amarillo), transformar(esfera(0.32, 3, 6, C.amarillo), m4.componer({ t: [0, 1.0, 0] })), transformar(cilindro(0.43, 0.43, 0.14, 8, C.negro), m4.componer({ t: [0, 0.4, 0] }))]);
      const puerta = unir([cilindro(0.32, 0.46, 1.1, 8, C.naranja), transformar(cilindro(0.47, 0.47, 0.16, 8, C.blanco), m4.componer({ t: [0, 0.35, 0] })), cilindro(0.03, 0.03, 2.8, 5, C.cromo)]);
      for (const b of boyas) {
        const p = b.tipo === 'canal' ? (b.n % 2 ? canalV : canalR) : b.tipo === 'despacio' ? despacio : puerta;
        poner(extras, p, b.x, -0.35, b.z);
        if (b.tipo === 'reto') { // banderita triangular arriba del palo
          D.tri2([b.x, 2.45 - 0.35, b.z], [b.x, 1.75 - 0.35, b.z], [b.x + 0.9, 2.1 - 0.35, b.z], C.naranja);
        }
      }
      // los muellecitos de las islas: tablones, vigas, pilotes y dos postes con su farolito en la punta
      {
        const M = MUELLE_ISLA, y = M.cubierta, tablas = [C.madera, C.maderaClara, mezcla(C.madera, C.maderaOscura, 0.35)];
        const pilote = cilindro(0.16, 0.18, y + 0.1 - FONDO, 6, C.poste);
        for (const d of desembarco) {
          const is = isla(d.isla), ro = is.radio(d.a), ux = Math.cos(d.a), uz = Math.sin(d.a), w = M.ancho / 2;
          const en = (s, lado = 0) => [is.x + ux * (ro + s) - uz * lado, is.z + uz * (ro + s) + ux * lado];
          const tabla = (s0, s1, l0, l1, y0, y1, c) => { const [ax, az] = en(s0, l0), [bx, bz] = en(s1, l1); D.caja(Math.min(ax, bx), y0, Math.min(az, bz), Math.max(ax, bx), y1, Math.max(az, bz), c); };
          let k = 0;
          for (let s = -M.adentro; s < M.afuera; s += 1, k++) tabla(s, s + 0.9, -w, w, y - 0.12, y, tablas[(k * 7 + (k >> 1)) % 3]);
          for (const l of [-w, w - 0.22]) tabla(-M.adentro, M.afuera, l, l + 0.22, y - 0.42, y - 0.12, C.maderaOscura); // las vigas de los lados
          for (let s = 0; s <= M.afuera; s += 4) for (const l of [-w + 0.2, w - 0.2]) { const [px, pz] = en(s, l); poner(extras, pilote, px, FONDO, pz); }
          for (const l of [-w + 0.15, w - 0.15]) { // los postes de la punta con su farolito
            tabla(M.afuera - 0.4, M.afuera - 0.25, l - 0.07, l + 0.07, y, y + 1.6, C.poste);
            tabla(M.afuera - 0.47, M.afuera - 0.18, l - 0.14, l + 0.14, y + 1.6, y + 1.82, C.cristal);
          }
        }
      }
      // las boyas de buceo: blancas, con su palo y la bandera roja con la franja blanca en diagonal
      const deBuceo = unir([cilindro(0.5, 0.62, 1.0, 10, C.blanco), transformar(cilindro(0.63, 0.63, 0.18, 10, C.rojo), m4.componer({ t: [0, 0.45, 0] })), cilindro(0.04, 0.04, 3.2, 5, C.cromo)]);
      for (const p of buceo) {
        poner(extras, deBuceo, p.x, -0.35, p.z);
        const x = p.x + 0.05, y1 = 2.75, y0 = 1.85, w = 1.3;
        D.tri2([x, y1, p.z], [x, y0, p.z], [x + w, y1, p.z], C.rojo); D.tri2([x + w, y1, p.z], [x, y0, p.z], [x + w, y0, p.z], C.rojo);
        for (const dz of [-0.03, 0.03]) { // la franja, por los dos lados
          D.tri2([x, y1, p.z + dz], [x + 0.26, y1, p.z + dz], [x + w, y0, p.z + dz], C.blanco); D.tri2([x, y1, p.z + dz], [x + w, y0, p.z + dz], [x + w - 0.26, y0, p.z + dz], C.blanco);
        }
      }
    }
    return unir([D.malla(), ...extras]);
  }
}

/** Prisma muy sencillo (casco): el polígono [[x,z],…] levantado de y = 0 a y = alto, con tapa de arriba y paredes. */
function prismaCasco(poli, alto, c) {
  const B = new Cons(), n = poli.length, col = c;
  // tapa de arriba como abanico desde el centro (el polígono es convexo)
  let cx = 0, cz = 0; for (const [x, z] of poli) { cx += x; cz += z; } cx /= n; cz /= n;
  const base = B.n;
  B._v([cx, alto, cz], [0, 1, 0], col);
  for (const [x, z] of poli) B._v([x, alto, z], [0, 1, 0], col);
  // el polígono se recorre en sentido horario visto desde arriba (x, z) → mira a +y con (centro, k+1, k)
  for (let k = 0; k < n; k++) B.idx.push(base, base + 1 + ((k + 1) % n), base + 1 + k);
  for (let k = 0; k < n; k++) {
    const a = poli[k], b = poli[(k + 1) % n];
    const ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez) || 1, nx = ez / l, nz = -ex / l; // hacia afuera (polígono horario)
    const i = B.n;
    B._v([a[0], 0, a[1]], [nx, 0, nz], col); B._v([b[0], 0, b[1]], [nx, 0, nz], col); B._v([b[0], alto, b[1]], [nx, 0, nz], col); B._v([a[0], alto, a[1]], [nx, 0, nz], col);
    B.idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
  }
  return fijarGiro(B.malla());
}

/** Voltea los triángulos cuyo giro contradice la normal que traen (así el orden de los puntos del polígono no importa). */
function fijarGiro(m) {
  const idx = m.idx.slice();
  for (let t = 0; t + 2 < idx.length; t += 3) {
    const A = idx[t] * 3, B = idx[t + 1] * 3, D = idx[t + 2] * 3;
    const ux = m.pos[B] - m.pos[A], uy = m.pos[B + 1] - m.pos[A + 1], uz = m.pos[B + 2] - m.pos[A + 2];
    const wx = m.pos[D] - m.pos[A], wy = m.pos[D + 1] - m.pos[A + 1], wz = m.pos[D + 2] - m.pos[A + 2];
    const gx = uy * wz - uz * wy, gy = uz * wx - ux * wz, gz = ux * wy - uy * wx;
    if (gx * m.nor[A] + gy * m.nor[A + 1] + gz * m.nor[A + 2] < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  }
  return { pos: m.pos, nor: m.nor, col: m.col, idx };
}
