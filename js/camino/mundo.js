// El mundo del camino por México: el país entero como un diorama de juguete (SPEC §2, §4.7 y §8.6).
// Código propio, sin librerías. Los contornos son los de data/mapa-mexico.json (Natural Earth, dominio público) y las paradas se
// colocan con las coordenadas de sus datos; todo lo demás (relieve, colores, árboles, nubes) es dibujo con volumen hecho con código.
//
// Convenciones: x_mundo = x_mapa·ESCALA − 80, z_mundo = y_mapa·ESCALA − 51,2; +y arriba, norte = −z, este = +x (mano derecha, como WebGL).
// Todo se calcula una sola vez al crear el mundo (≈ 0,2 s). Lo que se llama seguido (tierra, altura, estado) no reserva memoria.
import { m4 } from './mates.js';
import { color, cinta, cilindro, esfera, prisma, caja, plano, unir, transformar, extruirAnillo, montana } from './mallas.js';
import { crearProyector, puntoEnAnillo } from './geo.js';
import { emblemaDe, sinFondo } from './emblemas.js';
import { frondoso as arbolFrondoso, pino as arbolPino, palma as arbolPalma } from './arboles.js';

export const ESCALA = 160 / 10000, ANCHO = 160, FONDO = 102.4, RADIO_PARADA = 1.0;

// ------------------------------------------------------------------ rejilla de la máscara de tierra
const OX = -ANCHO / 2, OZ = -FONDO / 2, C = 0.5;            // origen y tamaño de celda (unidades de mundo)
const NX = Math.ceil(ANCHO / C), NZ = Math.ceil(FONDO / C), N = NX * NZ;
const NIVEL_MAR = 0, BASE_Y = -0.15;                          // el mar está en y = 0; los bloques de los estados empiezan un poco más abajo
const MAR_RGB = [0.16, 0.52, 0.72];
const SEPARACION_MIN = 2.6;                                   // distancia mínima entre dos paradas (SPEC §2)

// ------------------------------------------------------------------ relieve y bioma de cada estado
// h = altura de la mesa (0,15–0,9) según su fama: sierras y altiplano más altos; costas, selvas y la península, bajos.
// c = color de su tapa (el bioma); el costado es más oscuro, de tierra.
const ESTADOS_INFO = {
  'baja-california': { h: 0.34, b: 'desierto', c: '#e2c280' },
  'baja-california-sur': { h: 0.2, b: 'desierto', c: '#e8cf8e' },
  sonora: { h: 0.3, b: 'desierto', c: '#dfb96f' },
  chihuahua: { h: 0.6, b: 'desierto', c: '#d6b06a' },
  coahuila: { h: 0.42, b: 'desierto', c: '#d9bb78' },
  'nuevo-leon': { h: 0.52, b: 'sierra', c: '#bfb06c' },
  tamaulipas: { h: 0.2, b: 'costa', c: '#b3c474' },
  sinaloa: { h: 0.28, b: 'costa', c: '#9fc667' },
  durango: { h: 0.85, b: 'sierra', c: '#6f9d55' },
  zacatecas: { h: 0.7, b: 'altiplano', c: '#c9b66c' },
  'san-luis-potosi': { h: 0.56, b: 'altiplano', c: '#bfb56d' },
  nayarit: { h: 0.34, b: 'costa', c: '#8ac469' },
  jalisco: { h: 0.62, b: 'sierra', c: '#84b55b' },
  aguascalientes: { h: 0.6, b: 'altiplano', c: '#d2b872' },
  guanajuato: { h: 0.66, b: 'altiplano', c: '#c6b86e' },
  queretaro: { h: 0.62, b: 'altiplano', c: '#bcb46f' },
  hidalgo: { h: 0.7, b: 'altiplano', c: '#aeb46c' },
  colima: { h: 0.22, b: 'costa', c: '#78c26a' },
  michoacan: { h: 0.64, b: 'sierra', c: '#76ad59' },
  'estado-de-mexico': { h: 0.9, b: 'sierra', c: '#98b463' },
  cdmx: { h: 0.82, b: 'altiplano', c: '#d4ad7a' },
  morelos: { h: 0.5, b: 'altiplano', c: '#8cbf63' },
  tlaxcala: { h: 0.8, b: 'altiplano', c: '#c2b873' },
  puebla: { h: 0.86, b: 'sierra', c: '#a6b566' },
  veracruz: { h: 0.25, b: 'selva', c: '#63b04f' },
  guerrero: { h: 0.52, b: 'sierra', c: '#6aa75c' },
  oaxaca: { h: 0.76, b: 'sierra', c: '#7fa956' },
  chiapas: { h: 0.6, b: 'selva', c: '#5aa75a' },
  tabasco: { h: 0.15, b: 'selva', c: '#4fb056' },
  campeche: { h: 0.17, b: 'selva', c: '#5db25c' },
  yucatan: { h: 0.15, b: 'selva', c: '#9bc060' },
  'quintana-roo': { h: 0.15, b: 'selva', c: '#56b86a' },
};
const INFO_DEFECTO = { h: 0.4, b: 'altiplano', c: '#c9b873' };
const infoDe = (id) => ESTADOS_INFO[id] || INFO_DEFECTO;
/** Relieve y bioma de un estado: { h, b, c } (altura de su mesa, bioma y color de su tapa). Copia: no se puede cambiar la tabla. */
export const infoEstado = (id) => ({ ...infoDe(id) });

// Cruces de mar de verdad (transbordadores que existen): La Paz–Topolobampo, La Paz–Mazatlán, Santa Rosalía–Guaymas y Cozumel–Playa del Carmen.
// Son atajos para el camino a pie: la península se une a Sonora por el delta del Colorado y daría una vuelta enorme.
const TRANSBORDADORES = [
  { id: 'la-paz-topolobampo', a: [-110.31, 24.15], b: [-109.05, 25.6] },
  { id: 'la-paz-mazatlan', a: [-110.31, 24.15], b: [-106.45, 23.2] },
  { id: 'santa-rosalia-guaymas', a: [-112.27, 27.34], b: [-110.9, 27.92] },
  { id: 'cozumel-playa-del-carmen', a: [-86.95, 20.5], b: [-87.07, 20.63] },
];

// ------------------------------------------------------------------ utilidades pequeñas
const fin = (x, d) => (Number.isFinite(x) ? x : d);
const mezcla = (a, b, t) => a + (b - a) * t;
const suave01 = (t) => { const u = t <= 0 ? 0 : t >= 1 ? 1 : t; return u * u * (3 - 2 * u); };
/** Generador pseudoaleatorio con semilla (mulberry32): el mismo mundo siempre sale igual. */
function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const celdaDe = (x, z) => {
  const i = Math.floor((x - OX) / C), j = Math.floor((z - OZ) / C);
  return i >= 0 && j >= 0 && i < NX && j < NZ ? j * NX + i : -1;
};

// ------------------------------------------------------------------ cielo, luz y niebla según la hora (0..24)
// Cada fila: hora, cielo arriba, horizonte, color de la luz, ambiente, suelo, niebla.
const CLAVES = [
  [0, [0.04, 0.06, 0.17], [0.10, 0.14, 0.29], [0.24, 0.29, 0.50], [0.17, 0.20, 0.34], [0.10, 0.11, 0.17], [0.09, 0.12, 0.25]],
  [5.5, [0.05, 0.07, 0.19], [0.12, 0.16, 0.31], [0.25, 0.30, 0.50], [0.18, 0.21, 0.35], [0.11, 0.12, 0.18], [0.10, 0.13, 0.26]],
  [6.8, [0.38, 0.50, 0.78], [1.00, 0.68, 0.46], [0.95, 0.62, 0.42], [0.46, 0.49, 0.63], [0.38, 0.31, 0.29], [0.97, 0.73, 0.56]],
  [9, [0.28, 0.56, 0.92], [0.74, 0.88, 0.98], [0.64, 0.60, 0.52], [0.58, 0.64, 0.74], [0.45, 0.40, 0.36], [0.80, 0.90, 0.98]],
  [16, [0.28, 0.56, 0.92], [0.74, 0.88, 0.98], [0.64, 0.60, 0.52], [0.58, 0.64, 0.74], [0.45, 0.40, 0.36], [0.80, 0.90, 0.98]],
  [18.2, [0.36, 0.43, 0.74], [1.00, 0.63, 0.39], [0.96, 0.58, 0.34], [0.51, 0.47, 0.59], [0.41, 0.31, 0.27], [0.96, 0.67, 0.51]],
  [19.8, [0.14, 0.15, 0.36], [0.58, 0.32, 0.40], [0.50, 0.36, 0.50], [0.30, 0.28, 0.44], [0.20, 0.17, 0.24], [0.52, 0.34, 0.42]],
  [21.5, [0.05, 0.07, 0.19], [0.12, 0.16, 0.31], [0.25, 0.30, 0.50], [0.18, 0.21, 0.35], [0.11, 0.12, 0.18], [0.10, 0.13, 0.26]],
  [24, [0.04, 0.06, 0.17], [0.10, 0.14, 0.29], [0.24, 0.29, 0.50], [0.17, 0.20, 0.34], [0.10, 0.11, 0.17], [0.09, 0.12, 0.25]],
];
const mezclaV = (a, b, t) => [mezcla(a[0], b[0], t), mezcla(a[1], b[1], t), mezcla(a[2], b[2], t)];

/**
 * Cielo, luz y niebla para una hora del día (0..24; amanecer ≈ 6–8, día, tarde ≈ 18–20, noche). `luz.dir` apunta HACIA la luz
 * (siempre con y > 0: de noche es la luna). Sirve para cambiar la hora sin rehacer el mundo.
 */
export function ambienteDe(hora) {
  const h = ((fin(hora, 12) % 24) + 24) % 24;
  let k = 0;
  while (k < CLAVES.length - 2 && h >= CLAVES[k + 1][0]) k++;
  const A = CLAVES[k], B = CLAVES[k + 1], t = suave01((h - A[0]) / (B[0] - A[0]));
  const col = (q) => mezclaV(A[q], B[q], t);
  // Dirección: el sol sale por el este, sube y se pone por el oeste; de noche, una luna fija (la luz nunca viene de abajo).
  const dia = suave01((h - 5.6) / 1.6) * (1 - suave01((h - 18) / 1.8));
  const az = Math.PI * Math.min(1, Math.max(0, (h - 6) / 12)), el = 0.28 + 0.92 * Math.sin(az);
  const sol = [Math.cos(az) * 0.85, Math.sin(el), 0.38], luna = [-0.3, 0.85, 0.4];
  const d = mezclaV(luna, sol, dia), l = Math.hypot(d[0], d[1], d[2]) || 1;
  return {
    hora: h,
    cielo: { arriba: col(1), horizonte: col(2) },
    luz: { dir: [d[0] / l, d[1] / l, d[2] / l], color: col(3), ambiente: col(4), suelo: col(5) },
    niebla: { color: col(6), inicio: 40, fin: 220 },
  };
}

// ------------------------------------------------------------------ cálculo de la máscara de tierra por barrido
/** Rellena `tierra` (0/1) y `est` (índice de estado + 1, 0 = mar). Barrido por filas con la regla par-impar; el primer estado que cubre una celda se la queda. */
function rasterizar(mapa, tierra, est) {
  const filas = Array.from({ length: NZ }, () => []);
  mapa.estados.forEach((e, ie) => {
    for (const r of e.anillos) {
      const n = r.length >> 1;
      let zmin = NZ, zmax = -1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        let x0 = r[2 * i] * ESCALA + OX, z0 = r[2 * i + 1] * ESCALA + OZ, x1 = r[2 * j] * ESCALA + OX, z1 = r[2 * j + 1] * ESCALA + OZ;
        if (z0 === z1) continue;
        if (z0 > z1) { let q = x0; x0 = x1; x1 = q; q = z0; z0 = z1; z1 = q; }
        const a = Math.max(0, Math.ceil((z0 - OZ) / C - 0.5)), b = Math.min(NZ - 1, Math.ceil((z1 - OZ) / C - 0.5) - 1);
        for (let jr = a; jr <= b; jr++) { const z = OZ + (jr + 0.5) * C; filas[jr].push(x0 + ((x1 - x0) * (z - z0)) / (z1 - z0)); }
        if (a < zmin) zmin = a;
        if (b > zmax) zmax = b;
      }
      for (let jr = Math.max(0, zmin); jr <= zmax; jr++) {
        const xs = filas[jr];
        if (!xs.length) continue;
        xs.sort((p, q) => p - q);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const ia = Math.max(0, Math.ceil((xs[k] - OX) / C - 0.5)), ib = Math.min(NX - 1, Math.ceil((xs[k + 1] - OX) / C - 0.5) - 1);
          for (let ii = ia; ii <= ib; ii++) { const c = jr * NX + ii; if (!tierra[c]) { tierra[c] = 1; est[c] = ie + 1; } }
        }
        xs.length = 0;
      }
    }
  });
}

/** Distancia de cada celda de tierra a la celda de mar más cercana (unidades de mundo); 0 en el mar. Transformada de distancia en dos pasadas. */
function distanciaAlMar(tierra, d) {
  const BIG = 1e6, D = 1.41421356;
  for (let c = 0; c < N; c++) d[c] = tierra[c] ? BIG : 0;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const c = j * NX + i; if (!d[c]) continue;
    let v = d[c];
    if (i === 0 || j === 0) v = 1; // el borde de la rejilla cuenta como mar
    else {
      v = Math.min(v, d[c - 1] + 1, d[c - NX] + 1, d[c - NX - 1] + D);
      if (i + 1 < NX) v = Math.min(v, d[c - NX + 1] + D);
    }
    d[c] = v;
  }
  for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) {
    const c = j * NX + i; if (!d[c]) continue;
    let v = d[c];
    if (i === NX - 1 || j === NZ - 1) v = 1;
    else {
      v = Math.min(v, d[c + 1] + 1, d[c + NX] + 1, d[c + NX + 1] + D);
      if (i > 0) v = Math.min(v, d[c + NX - 1] + D);
    }
    d[c] = v;
  }
  for (let c = 0; c < N; c++) d[c] *= C;
}

/** Componentes conexos (8 vecinos) de la tierra: devuelve { comp: Int32Array, tam: [...] }. */
function componentes(tierra) {
  const comp = new Int32Array(N).fill(-1), tam = [], pila = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (!tierra[s] || comp[s] >= 0) continue;
    const id = tam.length; let n = 0, sp = 0;
    pila[sp++] = s; comp[s] = id;
    while (sp) {
      const c = pila[--sp]; n++;
      const x = c % NX, z = (c / NX) | 0;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const xx = x + dx, zz = z + dz;
        if (xx < 0 || zz < 0 || xx >= NX || zz >= NZ) continue;
        const d = zz * NX + xx;
        if (tierra[d] && comp[d] < 0) { comp[d] = id; pila[sp++] = d; }
      }
    }
    tam.push(n);
  }
  return { comp, tam };
}

// ------------------------------------------------------------------ mallas de apoyo (acumulador propio, sin reservar de más)
class Malla {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  v(x, y, z, nx, ny, nz, c) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.col.push(c[0], c[1], c[2]); return this.n++; }
  t(a, b, c) { this.idx.push(a, b, c); }
  /** Triángulo que mira hacia +y sea cual sea el orden en que se dieron los vértices. */
  tArriba(a, b, c) {
    const p = this.pos, ny = (p[3 * b + 2] - p[3 * a + 2]) * (p[3 * c] - p[3 * a]) - (p[3 * b] - p[3 * a]) * (p[3 * c + 2] - p[3 * a + 2]);
    if (!(Math.abs(ny) > 1e-15)) return;
    if (ny > 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }
  malla() {
    const idx = this.n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx);
    return { pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col), idx };
  }
}
const vacia = () => ({ pos: new Float32Array(0), nor: new Float32Array(0), col: new Float32Array(0), idx: new Uint16Array(0) });

// ------------------------------------------------------------------ piezas de decoración (se construyen una vez y se copian muchas)
const H = color.hex;
function piezas() {
  // árboles (js/camino/arboles.js) con lo mínimo de detalle: aquí miden unos cuantos píxeles y se copian miles de veces
  const pino = (v1, v2, semilla, ancho = 1.15) => sinFondo(arbolPino(0.57, { detalle: 0, semilla, verdes: [v1, v2], ancho }));
  const copa = (v1, v2, semilla, ancho = 0.82) => sinFondo(arbolFrondoso(0.44, { detalle: 0, semilla, verdes: [v1, v2], ancho }));
  const palma = (semilla, inclina) => sinFondo(arbolPalma(0.46, { detalle: 0, semilla, inclina, hojas: 6 }));
  const cactus = () => sinFondo(unir([
    cilindro(0.04, 0.048, 0.32, 5, '#3f8a4a'),
    transformar(cilindro(0.03, 0.03, 0.1, 5, '#4a9a52'), m4.componer({ t: [-0.07, 0.15, 0], rz: Math.PI / 2 })),
    transformar(cilindro(0.028, 0.03, 0.13, 5, '#4a9a52'), m4.trasladar(-0.12, 0.15, 0)),
    transformar(cilindro(0.028, 0.028, 0.08, 5, '#4a9a52'), m4.componer({ t: [0.05, 0.1, 0], rz: -Math.PI / 2 })),
    transformar(cilindro(0.026, 0.028, 0.11, 5, '#4a9a52'), m4.trasladar(0.09, 0.1, 0)),
  ]));
  const agave = () => sinFondo(unir([0, 1, 2, 3, 4, 5].map((i) => transformar(cilindro(0, 0.045, 0.24, 4, i % 2 ? '#5e9f8a' : '#6aae98'), m4.componer({ t: [0, 0.02, 0], ry: (i * Math.PI) / 3, rx: 0.0 })))
    .map((m, i) => transformar(m, m4.componer({ t: [Math.sin((i * Math.PI) / 3) * 0.05, 0, Math.cos((i * Math.PI) / 3) * 0.05], rx: 0, rz: 0, e: [1, 1, 1] })))));
  const roca = () => transformar(montana(0.13, 0.11, '#9a8f84', { semilla: 6, lados: 7, anillos: 2 }), m4.componer({ t: [0, 0.0, 0] }));
  const cerro = (c1, c2) => sinFondo(unir([
    montana(0.5, 0.7, c1, { semilla: 3, nieve: 0.84 }),
    transformar(montana(0.28, 0.38, c2, { semilla: 4 }), m4.trasladar(0.32, 0, 0.08)),
  ]));
  const volcan = () => sinFondo(unir([
    montana(0.62, 0.82, '#7d6a5e', { semilla: 9, nieve: 0.78, lados: 14 }),
  ]));
  return {
    pino: [pino('#2f6b43', '#3a7d4d', 3), pino('#285c52', '#33766a', 8, 1), pino('#4a8a4a', '#5a9a52', 13), pino('#356f48', '#44855a', 21, 1.3), pino('#2a6248', '#3a7d5c', 34, 0.95)],
    copa: [copa('#3f8a4a', '#4f9b56', 5), copa('#2f7a54', '#3f8a5f', 9), copa('#5fa04a', '#6fb055', 14), copa('#4a9050', '#5ea85c', 22, 0.95), copa('#3a8058', '#4c9868', 31, 0.75)],
    palma: [palma(4, 0.06), palma(11, 0.14), palma(19, 0.2)], cactus: [cactus()], agave: [agave()], roca: [roca()],
    cerro: [cerro('#8a7d72', '#7a6e66'), cerro('#7f8a7a', '#6f7a6a'), cerro('#9a8672', '#8a7662')],
    volcan: [volcan()],
  };
}

/** Qué se siembra en cada bioma: [pieza, probabilidad acumulada, escala mínima, escala máxima]. */
const SIEMBRA = {
  desierto: [['cactus', 0.4, 0.9, 1.5], ['roca', 0.6, 0.8, 1.5]],
  sierra: [['pino', 0.55, 0.8, 1.5], ['cerro', 0.63, 0.8, 1.6], ['roca', 0.72, 0.7, 1.3]],
  altiplano: [['agave', 0.3, 0.9, 1.4], ['cactus', 0.42, 0.8, 1.2], ['roca', 0.5, 0.7, 1.3], ['pino', 0.58, 0.7, 1.1]],
  selva: [['copa', 0.62, 0.9, 1.6], ['palma', 0.76, 0.9, 1.5]],
  costa: [['palma', 0.45, 0.9, 1.5], ['copa', 0.62, 0.8, 1.3], ['roca', 0.68, 0.7, 1.2]],
};

/** Copia muchas piezas en una sola malla: cada una con su posición, escala, giro y un toque de color (sin dibujar una por una). */
function instanciar(lista) {
  let nv = 0, ni = 0;
  for (const it of lista) { nv += it.p.pos.length / 3; ni += it.p.idx.length; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = nv <= 65535 ? new Uint16Array(ni) : new Uint32Array(ni);
  let vo = 0, io = 0;
  for (const it of lista) {
    const p = it.p, n = p.pos.length / 3, cs = Math.cos(it.ry), sn = Math.sin(it.ry), s = it.s, t = it.tinte;
    for (let i = 0; i < n; i++) {
      const x = p.pos[3 * i], y = p.pos[3 * i + 1], z = p.pos[3 * i + 2], o = 3 * (vo + i);
      pos[o] = s * (cs * x + sn * z) + it.x; pos[o + 1] = s * y + it.y; pos[o + 2] = s * (-sn * x + cs * z) + it.z;
      const nx = p.nor[3 * i], nz = p.nor[3 * i + 2];
      nor[o] = cs * nx + sn * nz; nor[o + 1] = p.nor[3 * i + 1]; nor[o + 2] = -sn * nx + cs * nz;
      col[o] = Math.min(1, p.col[3 * i] * t[0]); col[o + 1] = Math.min(1, p.col[3 * i + 1] * t[1]); col[o + 2] = Math.min(1, p.col[3 * i + 2] * t[2]);
    }
    for (let i = 0; i < p.idx.length; i++) idx[io + i] = p.idx[i] + vo;
    vo += n; io += p.idx.length;
  }
  return { pos, nor, col, idx };
}

// ------------------------------------------------------------------ el mundo
/**
 * @param {{ mapa:object, camino:object, hora?:number }} datos  `mapa` = data/mapa-mexico.json; `camino` = data/camino.json (o cualquier objeto con
 *   `ruta` (ids en orden) y `paradas` [{ id, nivel, estado, lon, lat, emblema }]); `hora` 0..24.
 */
/** Tamaño de los pines de los pueblos ligeros (la malla mide ~0,4 de alto; con esto, ~0,9: se ven en el mapa sin tapar a las paradas, que miden ~2). */
const ESCALA_PIN = 2.2;
/** Pin de pueblo: una casita blanca de techo de teja sobre una base redonda. Pocas caras (≈ 70 vértices). */
function pinPueblo() {
  return unir([
    cilindro(0.17, 0.19, 0.035, 12, '#efe2c4'),
    transformar(caja(0.2, 0.15, 0.18, '#f8f2e4'), m4.trasladar(0, 0.035, 0)),
    transformar(cilindro(0, 0.17, 0.12, 4, '#c4553a'), m4.componer({ t: [0, 0.185, 0], ry: Math.PI / 4 })),
    transformar(caja(0.05, 0.085, 0.012, '#7a4b2a'), m4.trasladar(0, 0.035, 0.093)),
  ]);
}
/** Pin de playa: una palmera sobre una base de arena (≈ 90 vértices). */
function pinPlaya() {
  return unir([
    cilindro(0.17, 0.19, 0.035, 12, '#f1d9a2'),
    transformar(cilindro(0.022, 0.032, 0.34, 6, '#8a5a32'), m4.componer({ t: [0, 0.035, 0], rz: 0.12 })),
    transformar(cilindro(0, 0.18, 0.055, 7, '#3f9a4a'), m4.trasladar(0.04, 0.36, 0)),
    transformar(cilindro(0.18, 0.1, 0.03, 7, '#2f8040'), m4.trasladar(0.04, 0.33, 0)),
    transformar(esfera(0.035, 4, 6, '#6b4a2a'), m4.trasladar(0.06, 0.335, 0.03)),
  ]);
}

export function crearMundo({ mapa, camino: datosCamino, hora = 12 } = {}) {
  if (!mapa || !Array.isArray(mapa.estados) || !mapa.proy) throw new TypeError('crearMundo: falta el mapa (data/mapa-mexico.json)');
  const paradasDatos = datosCamino && Array.isArray(datosCamino.paradas) ? datosCamino.paradas : [];
  const idsRuta = datosCamino && Array.isArray(datosCamino.ruta) ? datosCamino.ruta : paradasDatos.filter((p) => p.nivel === 'ruta').map((p) => p.id);
  const proy = crearProyector(mapa.proy);
  const aMundo = (lon, lat) => { const [x, y] = proy(lon, lat); return [x * ESCALA + OX, y * ESCALA + OZ]; };

  // --- máscara de tierra y distancia al mar
  const tierraG = new Uint8Array(N), estG = new Uint8Array(N), dMar = new Float32Array(N), bordeG = new Uint8Array(N);
  rasterizar(mapa, tierraG, estG);
  distanciaAlMar(tierraG, dMar);
  const calcularBorde = () => {
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const c = j * NX + i; let b = 0;
      for (let dz = -1; dz <= 1 && !b; dz++) for (let dx = -1; dx <= 1; dx++) {
        const x = i + dx, z = j + dz;
        if (x < 0 || z < 0 || x >= NX || z >= NZ) { b = 1; break; }
        if (estG[z * NX + x] !== estG[c]) { b = 1; break; }
      }
      bordeG[c] = b;
    }
  };
  calcularBorde();
  // plataformas: un disco de tierra junto al emblema de las paradas que quedan en un islote tan chico que no hay dónde pararse a su lado
  // (Cozumel). El emblema dibuja su propia base redonda sobre el mar, así que el disco coincide con lo que se ve.
  const plataformas = [];
  // anillos con su caja envolvente (para la prueba exacta en las celdas de orilla)
  const anillos = [];
  mapa.estados.forEach((e, ie) => {
    for (const r of e.anillos) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < r.length; i += 2) { x0 = Math.min(x0, r[i]); x1 = Math.max(x1, r[i]); y0 = Math.min(y0, r[i + 1]); y1 = Math.max(y1, r[i + 1]); }
      anillos.push({ ie, r, x0, y0, x1, y1 });
    }
  });
  const estadoExacto = (x, z) => {
    const mx = (x - OX) / ESCALA, my = (z - OZ) / ESCALA;
    for (const a of anillos) if (mx >= a.x0 && mx <= a.x1 && my >= a.y0 && my <= a.y1 && puntoEnAnillo(mx, my, a.r)) return a.ie;
    return -1;
  };
  /** Índice del estado en ese punto (−1 = mar): la celda si está lejos de toda orilla, la prueba exacta si no. */
  const estadoBase = (x, z) => {
    if (!(x === x) || !(z === z)) return -1;
    const c = celdaDe(x, z);
    if (c < 0) return -1;
    return bordeG[c] ? estadoExacto(x, z) : estG[c] - 1;
  };
  const estadoIdx = (x, z) => {
    const e = estadoBase(x, z);
    if (e >= 0 || !plataformas.length) return e;
    for (const q of plataformas) if ((x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) <= q.r * q.r) return q.ie;
    return -1;
  };
  const alturaDeIdx = (ie) => (ie < 0 ? NIVEL_MAR : infoDe(mapa.estados[ie].id).h);
  const hCelda = new Float32Array(N);
  for (let c = 0; c < N; c++) hCelda[c] = estG[c] ? infoDe(mapa.estados[estG[c] - 1].id).h : NIVEL_MAR;

  const terrenoBase = {
    tierra: (x, z) => estadoIdx(x, z) >= 0,
    altura: (x, z) => alturaDeIdx(estadoIdx(x, z)),
    estado: (x, z) => { const i = estadoIdx(x, z); return i >= 0 ? mapa.estados[i].id : null; },
    /** Distancia a la orilla (unidades de mundo): 0 en el mar. */
    margen: (x, z) => { const c = celdaDe(x, z); return c < 0 ? 0 : dMar[c]; },
    /** Altura con las orillas entre estados suavizadas (bilineal sobre la rejilla): para que el monito suba y baje sin saltos. */
    alturaSuave(x, z) {
      const fx = (x - OX) / C - 0.5, fz = (z - OZ) / C - 0.5, i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j;
      let suma = 0, peso = 0;
      for (let q = 0; q < 4; q++) {
        const ii = i + (q & 1), jj = j + (q >> 1);
        if (ii < 0 || jj < 0 || ii >= NX || jj >= NZ) continue;
        const c = jj * NX + ii; if (!tierraG[c]) continue;
        const w = ((q & 1) ? tx : 1 - tx) * ((q >> 1) ? tz : 1 - tz);
        suma += hCelda[c] * w; peso += w;
      }
      return peso > 1e-6 ? suma / peso : alturaDeIdx(estadoIdx(x, z));
    },
  };
  const { tierra: tierraEn, altura: alturaEn } = terrenoBase;

  /** Celda de tierra más cercana al punto (dentro de `radio` unidades), con preferencia por `comp` si se da. -1 si no hay. */
  function tierraCercana(x, z, radio = 6) {
    const c0 = celdaDe(x, z);
    if (c0 >= 0 && tierraG[c0] && tierraEn(x, z)) return c0;
    const ci = Math.floor((x - OX) / C), cj = Math.floor((z - OZ) / C), R = Math.ceil(radio / C);
    let mejor = -1, md = Infinity;
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const c = j * NX + i; if (!tierraG[c]) continue;
      const d = Math.hypot(OX + (i + 0.5) * C - x, OZ + (j + 0.5) * C - z);
      if (d < md && d <= radio) { md = d; mejor = c; }
    }
    return mejor;
  }
  const centroX = (c) => OX + ((c % NX) + 0.5) * C, centroZ = (c) => OZ + (((c / NX) | 0) + 0.5) * C;

  // --- paradas: se colocan con sus coordenadas y se llevan, si hace falta, un poco hacia tierra adentro (queda anotado en `anclajes`)
  const indiceEstado = new Map(mapa.estados.map((e, i) => [e.id, i]));
  const colocadas = [];
  const anclajes = [];
  for (const p of paradasDatos) {
    const [wx, wz] = aMundo(fin(p.lon, 0), fin(p.lat, 0));
    const objetivo = indiceEstado.has(p.estado) ? indiceEstado.get(p.estado) : -1;
    const ci = Math.floor((wx - OX) / C), cj = Math.floor((wz - OZ) / C), R = 20;
    let mejor = -1, ms = Infinity;
    for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
      const i = ci + di, j = cj + dj;
      if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
      const c = j * NX + i;
      if (!tierraG[c] || (objetivo >= 0 && estG[c] - 1 !== objetivo)) continue;
      const x = OX + (i + 0.5) * C, z = OZ + (j + 0.5) * C, d = Math.hypot(x - wx, z - wz);
      let s = d + Math.max(0, 0.9 - dMar[c]) * 1.4;            // lejos de la orilla: que el emblema (radio 0,85) quede sobre tierra
      for (const q of colocadas) { const dd = Math.hypot(x - q.x, z - q.z); if (dd < SEPARACION_MIN) s += (SEPARACION_MIN - dd) * 2; }
      if (s < ms) { ms = s; mejor = c; }
    }
    let x = wx, z = wz;
    if (mejor >= 0) {
      const cx = centroX(mejor), cz = centroZ(mejor);
      const ok = tierraEn(wx, wz) && (objetivo < 0 || estadoIdx(wx, wz) === objetivo) && dMar[celdaDe(wx, wz)] >= 0.9;
      if (!ok) { x = cx; z = cz; }
    }
    const desvio = Math.hypot(x - wx, z - wz);
    if (desvio > 1e-6) anclajes.push({ id: p.id, desvio: Math.round(desvio * 100) / 100 });
    colocadas.push({ id: p.id, x, z });
  }

  // --- plataformas junto a los emblemas que no tienen tierra a su alrededor (se agregan a la máscara y se recalcula lo que depende de ella)
  {
    const RIM = RADIO_PARADA * 0.92, anillo = [[0, 1], [0.7071, 0.7071], [-0.7071, 0.7071], [1, 0], [-1, 0], [0.7071, -0.7071], [-0.7071, -0.7071], [0, -1]];
    for (const q of colocadas) {
      let k = 0;
      for (const [dx, dz] of anillo) if (tierraEn(q.x + dx * RIM, q.z + dz * RIM)) k++;
      const ie = estadoIdx(q.x, q.z);
      if (k < 3 && ie >= 0) plataformas.push({ id: q.id, x: q.x, z: q.z, r: RADIO_PARADA, ie });
    }
    if (plataformas.length) {
      for (const q of plataformas) {
        const i0 = Math.max(0, Math.floor((q.x - q.r - OX) / C)), i1 = Math.min(NX - 1, Math.floor((q.x + q.r - OX) / C));
        const j0 = Math.max(0, Math.floor((q.z - q.r - OZ) / C)), j1 = Math.min(NZ - 1, Math.floor((q.z + q.r - OZ) / C));
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const c = j * NX + i;
          if (tierraG[c] || Math.hypot(OX + (i + 0.5) * C - q.x, OZ + (j + 0.5) * C - q.z) > q.r) continue;
          tierraG[c] = 1; estG[c] = q.ie + 1; hCelda[c] = infoDe(mapa.estados[q.ie].id).h;
        }
      }
      distanciaAlMar(tierraG, dMar);
      calcularBorde();
    }
  }

  // --- componentes de tierra
  const { comp, tam } = componentes(tierraG);
  let principal = 0;
  tam.forEach((t, i) => { if (t > tam[principal]) principal = i; });

  // --- transbordadores (extremos en tierra) y cruces automáticos para las islas con parada
  const enlaces = [];
  const celdaDeParada = (q) => tierraCercana(q.x, q.z, 4);
  for (const t of TRANSBORDADORES) {
    const [ax, az] = aMundo(t.a[0], t.a[1]), [bx, bz] = aMundo(t.b[0], t.b[1]);
    const a = tierraCercana(ax, az, 5), b = tierraCercana(bx, bz, 5);
    if (a >= 0 && b >= 0 && a !== b) enlaces.push({ id: t.id, a, b });
  }
  const compsConParada = new Set(colocadas.map(celdaDeParada).filter((c) => c >= 0).map((c) => comp[c]));
  for (const k of compsConParada) {
    if (k === principal) continue;
    if (enlaces.some((e) => comp[e.a] === k || comp[e.b] === k)) continue;
    let mejor = null, md = Infinity;
    const propias = []; for (let c = 0; c < N; c++) if (comp[c] === k) propias.push(c);
    for (let c = 0; c < N; c++) {
      if (comp[c] !== principal) continue;
      for (const a of propias) { const d = Math.hypot(((a % NX) - (c % NX)), (((a / NX) | 0) - ((c / NX) | 0))); if (d < md) { md = d; mejor = { id: 'cruce-' + k, a, b: c }; } }
    }
    if (mejor) enlaces.push(mejor);
  }
  const barcos = new Map(); // celda → [[celda destino, costo en celdas]]
  for (const e of enlaces) {
    const costo = Math.hypot((e.a % NX) - (e.b % NX), ((e.a / NX) | 0) - ((e.b / NX) | 0)) * 1.05;
    if (!barcos.has(e.a)) barcos.set(e.a, []);
    if (!barcos.has(e.b)) barcos.set(e.b, []);
    barcos.get(e.a).push([e.b, costo]); barcos.get(e.b).push([e.a, costo]);
  }

  // --- camino a pie: A* de 8 vecinos sobre la máscara, con aristas de transbordador, y suavizado con línea de vista exacta
  const gC = new Float32Array(N), padre = new Int32Array(N), porBarco = new Uint8Array(N), vista = new Uint32Array(N), cerrado = new Uint32Array(N);
  let marca = 0;
  const CAP = 8 * N;
  const hf = new Float32Array(CAP), hn = new Int32Array(CAP);
  let hl = 0;
  const empujar = (f, n) => {
    let i = hl++;
    while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; hf[i] = hf[p]; hn[i] = hn[p]; i = p; }
    hf[i] = f; hn[i] = n;
  };
  const sacar = () => {
    const n = hn[0], f = hf[--hl], nn = hn[hl];
    let i = 0;
    for (;;) {
      let h = 2 * i + 1; if (h >= hl) break;
      if (h + 1 < hl && hf[h + 1] < hf[h]) h++;
      if (hf[h] >= f) break;
      hf[i] = hf[h]; hn[i] = hn[h]; i = h;
    }
    hf[i] = f; hn[i] = nn;
    return n;
  };
  const DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
  const penal = (c) => (dMar[c] <= 0.5 ? 1.35 : dMar[c] <= 1 ? 1.12 : 1);
  /** Celdas del camino más corto de `s` a `t` (con marcas de barco), o null si no hay. */
  function rutaCeldas(s, t) {
    marca++;
    const tx = t % NX, tz = (t / NX) | 0;
    hl = 0; gC[s] = 0; vista[s] = marca; padre[s] = -1; porBarco[s] = 0;
    empujar(Math.hypot((s % NX) - tx, ((s / NX) | 0) - tz), s);
    let encontrado = false;
    while (hl > 0) {
      const c = sacar();
      if (cerrado[c] === marca) continue;
      cerrado[c] = marca;
      if (c === t) { encontrado = true; break; }
      const x = c % NX, z = (c / NX) | 0, g0 = gC[c];
      for (let k = 0; k < 8; k++) {
        const xx = x + DX[k], zz = z + DZ[k];
        if (xx < 0 || zz < 0 || xx >= NX || zz >= NZ) continue;
        const d = zz * NX + xx;
        if (!tierraG[d] || cerrado[d] === marca) continue;
        if (k >= 4 && (!tierraG[z * NX + xx] || !tierraG[zz * NX + x])) continue; // sin cortar esquinas de mar
        const g = g0 + (k >= 4 ? 1.41421356 : 1) * penal(d);
        if (vista[d] !== marca || g < gC[d]) {
          vista[d] = marca; gC[d] = g; padre[d] = c; porBarco[d] = 0;
          empujar(g + Math.hypot(xx - tx, zz - tz), d);
        }
      }
      const bs = barcos.get(c);
      if (bs) for (const [d, costo] of bs) {
        if (cerrado[d] === marca) continue;
        const g = g0 + costo;
        if (vista[d] !== marca || g < gC[d]) {
          vista[d] = marca; gC[d] = g; padre[d] = c; porBarco[d] = 1;
          empujar(g + Math.hypot((d % NX) - tx, ((d / NX) | 0) - tz), d);
        }
      }
    }
    if (!encontrado) return null;
    const celdas = [];
    for (let c = t; c !== -1; c = padre[c]) celdas.push([c, porBarco[c]]);
    return celdas.reverse();
  }
  /** ¿Se puede ir en línea recta de (ax,az) a (bx,bz) pisando solo tierra? (muestras cada ≈ 0,04 con la prueba exacta: no se cuela ni una lengüeta de mar). */
  function lineaLibre(ax, az, bx, bz) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.04));
    for (let i = 1; i < n; i++) { const t = i / n; if (!tierraEn(ax + (bx - ax) * t, az + (bz - az) * t)) return false; }
    return true;
  }
  /** Marca un punto de llegada de un cruce de mar: se puede leer como [x, z, true], como p.cruce o como { x, z, cruce:true }. */
  const puntoCruce = (x, z) => { const p = [x, z, true]; p.x = x; p.z = z; p.cruce = true; return p; };

  /** Quita los puntos que sobran de una polilínea: de cada punto salta al más lejano que se alcanza en línea recta por tierra. */
  function suavizar(p) {
    const out = [p[0]];
    let i = 0;
    while (i < p.length - 1) {
      let j = i + 1;
      for (let q = i + 2; q < p.length; q++) if (lineaLibre(p[i][0], p[i][1], p[q][0], p[q][1])) j = q;
      out.push(p[j]); i = j;
    }
    return out;
  }
  /** Camino por tierra de (x0,z0) a (x1,z1): [[x,z],…] con las esquinas suavizadas; la llegada de cada tramo de mar (transbordador) va marcada con `cruce`. [] si no hay. */
  function camino(x0, z0, x1, z1) {
    if (![x0, z0, x1, z1].every(Number.isFinite)) return [];
    const s = tierraCercana(x0, z0, 4), t = tierraCercana(x1, z1, 4);
    if (s < 0 || t < 0) return [];
    const celdas = rutaCeldas(s, t);
    if (!celdas) return [];
    // Tandas a pie separadas por los transbordadores: cada una se suaviza por su cuenta.
    const tandas = [];
    let cur = [];
    for (const [c, bar] of celdas) { if (bar) { tandas.push(cur); cur = []; } cur.push([centroX(c), centroZ(c)]); }
    tandas.push(cur);
    if (tierraEn(x0, z0) && Math.hypot(x0 - tandas[0][0][0], z0 - tandas[0][0][1]) > 0.01) tandas[0].unshift([x0, z0]);
    const ult = tandas[tandas.length - 1];
    if (tierraEn(x1, z1) && Math.hypot(x1 - ult[ult.length - 1][0], z1 - ult[ult.length - 1][1]) > 0.01) ult.push([x1, z1]);
    const salida = [];
    tandas.forEach((tanda, k) => {
      const pts = suavizar(tanda);
      pts.forEach((q, i) => {
        const u = salida[salida.length - 1];
        const nuevo = k > 0 && i === 0 ? puntoCruce(q[0], q[1]) : q;
        if (u && !nuevo.cruce && Math.hypot(u[0] - q[0], u[1] - q[1]) < 1e-6) return;
        salida.push(nuevo);
      });
    });
    return salida.length >= 2 ? salida : [[x0, z0], [x1, z1]];
  }
  const terreno = { ...terrenoBase, camino };

  // --- paradas con sus emblemas
  const paradas = paradasDatos.map((p, i) => {
    const c = colocadas[i];
    return { id: p.id, nivel: p.nivel === 'destino' ? 'destino' : 'ruta', estado: p.estado || null, x: c.x, z: c.z, y: alturaEn(c.x, c.z), radio: RADIO_PARADA, emblema: emblemaDe(p.emblema) };
  });
  // --- pueblos ligeros (SPEC §11): un pin con su nombre, sin sello ni misiones. No siguen la regla de separación de las paradas (eso lo
  // cuida scripts/validar-pueblos.mjs); si su coordenada cae en el mar del mapa se acercan a la tierra de su estado más cercana.
  const pueblos = [];
  for (const q of datosCamino && Array.isArray(datosCamino.pueblos) ? datosCamino.pueblos : []) {
    if (!q || typeof q.id !== 'string' || !Number.isFinite(q.lon) || !Number.isFinite(q.lat)) continue;
    let [x, z] = aMundo(q.lon, q.lat);
    const objetivo = indiceEstado.has(q.estado) ? indiceEstado.get(q.estado) : -1;
    if (!tierraEn(x, z) || (objetivo >= 0 && estadoIdx(x, z) !== objetivo)) {
      const ci = Math.floor((x - OX) / C), cj = Math.floor((z - OZ) / C), RB = 6;
      let mejor = -1, md = Infinity;
      for (let dj = -RB; dj <= RB; dj++) for (let di = -RB; di <= RB; di++) {
        const i = ci + di, j = cj + dj;
        if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
        const c = j * NX + i;
        if (!tierraG[c] || (objetivo >= 0 && estG[c] - 1 !== objetivo)) continue;
        const d = Math.hypot(OX + (i + 0.5) * C - x, OZ + (j + 0.5) * C - z);
        if (d < md) { md = d; mejor = c; }
      }
      if (mejor < 0) continue;                                    // sin tierra de su estado cerca: no se pone (lo avisa el validador)
      x = centroX(mejor); z = centroZ(mejor);
    }
    pueblos.push({ id: q.id, nombre: String(q.nombre || q.id), estado: q.estado || null, tipo: q.tipo === 'playa' ? 'playa' : 'pueblo', x, z, y: alturaEn(x, z) });
  }
  const porId = new Map(paradas.map((p) => [p.id, p]));
  const spawnP = porId.get(idsRuta[0]) || paradas[0] || { x: 0, z: 0 };
  const spawn = { x: spawnP.x, z: spawnP.z };

  // --- la ruta sugerida: un tramo entre cada par de paradas consecutivas
  const tramos = {}, ruta = [], rutaMarcada = [];
  for (let i = 0; i + 1 < idsRuta.length; i++) {
    const a = porId.get(idsRuta[i]), b = porId.get(idsRuta[i + 1]);
    if (!a || !b) continue;
    const pts = camino(a.x, a.z, b.x, b.z);
    tramos[`${a.id}>${b.id}`] = pts;
    for (const q of pts) {
      const u = rutaMarcada[rutaMarcada.length - 1];
      if (u && Math.hypot(u[0] - q[0], u[1] - q[1]) < 1e-6 && !q.cruce) continue;
      rutaMarcada.push(q); ruta.push([q[0], q[1]]);
    }
  }

  // --- cintas sobre el relieve (la ruta dorada y la de «navegar»): siguen la altura de cada estado y suben el escalón en la frontera
  const normalizar = (puntos) => {
    const out = [];
    for (const p of Array.isArray(puntos) ? puntos : []) {
      if (Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])) out.push({ x: p[0], z: p[1], cruce: p.cruce === true || p[2] === true });
      else if (p && typeof p === 'object' && Number.isFinite(p.x) && Number.isFinite(p.z)) out.push({ x: p.x, z: p.z, cruce: p.cruce === true });
    }
    return out;
  };
  /** Polilíneas de tierra [[x,z,y],…] (con el escalón en cada frontera) y tramos de mar [{a,b}] de una lista de puntos. */
  function trazar(pts, paso = 0.45) {
    const tierraL = [], mar = [];
    let cur = null;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (i === 0) { cur = [[p.x, p.z, alturaEn(p.x, p.z)]]; continue; }
      const q = pts[i - 1];
      if (p.cruce) { if (cur.length > 1) tierraL.push(cur); mar.push({ a: [q.x, q.z], b: [p.x, p.z] }); cur = [[p.x, p.z, alturaEn(p.x, p.z)]]; continue; }
      const L = Math.hypot(p.x - q.x, p.z - q.z), n = Math.max(1, Math.ceil(L / paso));
      let ux = q.x, uz = q.z, uy = alturaEn(ux, uz);
      for (let k = 1; k <= n; k++) {
        const x = q.x + ((p.x - q.x) * k) / n, z = q.z + ((p.z - q.z) * k) / n, y = alturaEn(x, z);
        if (Math.abs(y - uy) > 0.02) { // frontera entre estados: se busca el borde y se sube el escalón pegado a la pared
          let lo = 0, hi = 1;
          for (let b = 0; b < 8; b++) { const m = (lo + hi) / 2, mx = ux + (x - ux) * m, mz = uz + (z - uz) * m; if (Math.abs(alturaEn(mx, mz) - uy) > 0.02) hi = m; else lo = m; }
          const ex = ux + (x - ux) * lo, ez = uz + (z - uz) * lo, dx = x - ux, dz = z - uz, l = Math.hypot(dx, dz) || 1;
          cur.push([ex, ez, uy], [ex + (dx / l) * 0.035, ez + (dz / l) * 0.035, y]);
        }
        cur.push([x, z, y]); ux = x; uz = z; uy = y;
      }
    }
    if (cur && cur.length > 1) tierraL.push(cur);
    return { tierraL, mar };
  }
  const RAYA = [0.75, 0.62, 0.52];
  /** Los tramos de mar (transbordador): rayitas sobre el agua y una lanchita en medio. */
  function marcaDeMar(tramosMar, c1, c2) {
    const piezasMar = [];
    for (const { a, b } of tramosMar) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      const n = Math.max(2, Math.floor(L / 0.75));
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t;
        if (tierraEn(x, z)) continue;
        piezasMar.push(transformar(caja(0.14, 0.03, 0.4, c1), m4.componer({ t: [x, 0.03, z], ry: Math.atan2(dx, dz) })));
      }
      const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if (!tierraEn(mx, mz)) {
        const lancha = unir([prisma([[-0.12, 0.3], [0.12, 0.3], [0.15, -0.05], [0, -0.38], [-0.15, -0.05]], 0.1, c2), transformar(caja(0.16, 0.12, 0.16, '#ffffff'), m4.trasladar(0, 0.1, 0.1)), transformar(caja(0.04, 0.2, 0.04, '#a63d2f'), m4.trasladar(0, 0.1, 0.1))]);
        piezasMar.push(transformar(lancha, m4.componer({ t: [mx, 0.02, mz], ry: Math.atan2(-dx, -dz) })));
      }
    }
    return piezasMar;
  }
  const cintaSobreRelieve = (puntos, ancho, alto, c1, c2) => {
    const { tierraL, mar } = trazar(normalizar(puntos));
    return unir([...tierraL.map((l) => cinta(l, ancho, alto, c1, { y0: 0.012 })), ...marcaDeMar(mar, c1, c2 || color.oscurecer(c1, 0.25))]);
  };
  /** Cinta para «navegar» y «Mi viaje»: sigue el camino sobre el relieve y marca los cruces de mar con rayitas y una lanchita. Devuelve una malla pequeña (vacía con menos de 2 puntos). */
  function cintaNavegar(puntos, { color: c1 = '#ff6f59', ancho = 0.24, alto = 0.03 } = {}) {
    const pts = normalizar(puntos);
    return pts.length < 2 ? vacia() : cintaSobreRelieve(pts.map((p) => (p.cruce ? puntoCruce(p.x, p.z) : [p.x, p.z])), ancho, alto, c1);
  }

  // --- capas
  const capas = [];
  capas.push({ id: 'mar', programa: 'agua', malla: transformar(plano(900, 700, MAR_RGB), m4.trasladar(0, NIVEL_MAR, 0)) });

  // aguas bajas: una franja turquesa que se desvanece en el mar al alejarse de cada orilla
  {
    const A = new Malla(), SEA = [0.16, 0.52, 0.72];
    // Cada banda va un poquito más alta que la de afuera: donde dos orillas se juntan (bahías angostas) gana siempre la más cercana a su costa
    // y no quedan parches oscuros de la banda exterior encima de la clara.
    const bandas = [[-0.05, [0.56, 0.9, 0.84], 0.028], [0.55, [0.31, 0.72, 0.8], 0.024], [1.6, SEA, 0.02]];
    for (const e of mapa.estados) for (const r of e.anillos) {
      const n = r.length >> 1; if (n < 3) continue;
      const wx = new Float64Array(n), wz = new Float64Array(n);
      for (let i = 0; i < n; i++) { wx[i] = r[2 * i] * ESCALA + OX; wz[i] = r[2 * i + 1] * ESCALA + OZ; }
      let area = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += wx[i] * wz[j] - wx[j] * wz[i]; }
      const sg = area > 0 ? 1 : -1, ex = new Float64Array(n), ez = new Float64Array(n);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = wx[j] - wx[i], dz = wz[j] - wz[i], l = Math.hypot(dx, dz) || 1; ex[i] = (sg * dz) / l; ez[i] = (-sg * dx) / l; }
      const vx = new Float64Array(n), vz = new Float64Array(n), vk = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const p = (i + n - 1) % n, sx = ex[p] + ex[i], sz = ez[p] + ez[i], l = Math.hypot(sx, sz);
        if (l < 1e-9) { vx[i] = ex[i]; vz[i] = ez[i]; vk[i] = 1; } else { vx[i] = sx / l; vz[i] = sz / l; vk[i] = 1 / Math.max(vx[i] * ex[i] + vz[i] * ez[i], 0.55); }
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const mx = (wx[i] + wx[j]) / 2 + ex[i] * 0.3, mz = (wz[i] + wz[j]) / 2 + ez[i] * 0.3;
        if (tierraEn(mx, mz)) continue; // esta orilla da a otro estado: no hay mar
        const filas = bandas.map(([off, c1, y]) => [
          A.v(wx[i] + vx[i] * vk[i] * off, y, wz[i] + vz[i] * vk[i] * off, 0, 1, 0, c1),
          A.v(wx[j] + vx[j] * vk[j] * off, y, wz[j] + vz[j] * vk[j] * off, 0, 1, 0, c1),
        ]);
        for (let b = 0; b + 1 < filas.length; b++) { const [a0, b0] = filas[b], [a1, b1] = filas[b + 1]; A.tArriba(a0, b0, b1); A.tArriba(a0, b1, a1); }
      }
    }
    capas.push({ id: 'aguas-bajas', programa: 'agua', malla: A.malla() });
  }

  // estados: cada uno extruido con su altura y el color de su bioma; las paredes se ven
  {
    const ms = [];
    for (const e of mapa.estados) {
      const info = infoDe(e.id), cTapa = H(info.c), cLado = color.mezclar(color.oscurecer(info.c, 0.28), '#6b4a2f', 0.3);
      for (const r of e.anillos) ms.push(extruirAnillo(r, info.h - BASE_Y, { escala: ESCALA, dx: OX, dz: OZ, y0: BASE_Y, cTapa, cLado }));
    }
    capas.push({ id: 'estados', programa: 'solido', malla: unir(ms) });
  }

  // bordes: una línea clara sobre el filo de cada estado. Solo lleva la cara de arriba (los costados de un listón tan bajo no se ven),
  // con los vértices compartidos entre tramos: cuesta una sexta parte de lo que costaría con `cinta` y deja presupuesto para el resto.
  {
    const B = new Malla(), semi = 0.035, cBorde = [1, 0.957, 0.839];
    for (const e of mapa.estados) {
      const y = infoDe(e.id).h + 0.012;
      for (const r of e.anillos) {
        const px = [], pz = [];
        for (let i = 0; i < r.length; i += 2) {
          const x = r[i] * ESCALA + OX, z = r[i + 1] * ESCALA + OZ, k = px.length;
          if (k && Math.hypot(x - px[k - 1], z - pz[k - 1]) < 1e-6) continue;
          px.push(x); pz.push(z);
        }
        const n = px.length;
        if (n < 3) continue;
        const ex = new Float64Array(n), ez = new Float64Array(n); // perpendicular unitaria de la arista i → i+1
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = px[j] - px[i], dz = pz[j] - pz[i], l = Math.hypot(dx, dz) || 1; ex[i] = -dz / l; ez[i] = dx / l; }
        const ini = B.n;
        for (let i = 0; i < n; i++) {
          const p = (i + n - 1) % n, sx = ex[p] + ex[i], sz = ez[p] + ez[i], l = Math.hypot(sx, sz);
          let nx = ex[i], nz = ez[i], k = 1;
          if (l > 1e-9) { nx = sx / l; nz = sz / l; k = 1 / Math.max(nx * ex[i] + nz * ez[i], 0.4); } // inglete acotado, como en `cinta`
          B.v(px[i] + nx * semi * k, y, pz[i] + nz * semi * k, 0, 1, 0, cBorde);
          B.v(px[i] - nx * semi * k, y, pz[i] - nz * semi * k, 0, 1, 0, cBorde);
        }
        for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = ini + 2 * i, b = ini + 2 * j; B.tArriba(a, a + 1, b + 1); B.tArriba(a, b + 1, b); }
      }
    }
    capas.push({ id: 'bordes', programa: 'solido', malla: B.malla() });
  }

  // ruta dorada (solo la ruta sugerida) y marcas de los cruces de mar
  capas.push({ id: 'ruta', programa: 'solido', malla: cintaSobreRelieve(rutaMarcada.map((q) => (q.cruce ? puntoCruce(q[0], q[1]) : [q[0], q[1]])), 0.3, 0.035, '#f4b942', '#d98a2b') });
  {
    const tr = enlaces.map((e) => ({ a: [centroX(e.a), centroZ(e.a)], b: [centroX(e.b), centroZ(e.b)] }));
    capas.push({ id: 'cruces', programa: 'solido', malla: unir(marcaDeMar(tr, '#fff4d6', '#2f8fb8')) });
  }

  // decoración: árboles, cactus, agaves, cerros y volcanes según el bioma; lejos de las paradas y de la ruta
  const arbolesHoja = [];   // [x, z, y, alto] de cada árbol con copa (frondoso y palma): ahí nacen las hojas de la fase 3
  {
    const P = piezas(), rnd = azar(20261203), lista = [];
    const bloqueo = new Uint8Array(N);
    const marcar = (x, z, radio) => {
      const ci = Math.floor((x - OX) / C), cj = Math.floor((z - OZ) / C), R = Math.ceil(radio / C);
      for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) {
        const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NX || j >= NZ) continue;
        if (Math.hypot(OX + (i + 0.5) * C - x, OZ + (j + 0.5) * C - z) <= radio) bloqueo[j * NX + i] = 1;
      }
    };
    for (const p of paradas) marcar(p.x, p.z, 1.55);
    for (const p of pueblos) marcar(p.x, p.z, 0.4);
    for (let i = 0; i + 1 < rutaMarcada.length; i++) {
      const a = rutaMarcada[i], b = rutaMarcada[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.25));
      for (let k = 0; k <= n; k++) marcar(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 0.45);
    }
    const poner = (nombre, x, z, esc, y) => {
      if (nombre === 'copa' || nombre === 'palma') arbolesHoja.push(x, z, y, (nombre === 'copa' ? 0.44 : 0.46) * esc);   // de aquí salen las hojas que lleva el viento
      const v = P[nombre], q = v[Math.floor(rnd() * v.length) % v.length], t = 0.88 + rnd() * 0.24;
      lista.push({ p: q, x, y, z, s: esc, ry: rnd() * Math.PI * 2, tinte: [t * (0.96 + rnd() * 0.08), t, t * (0.96 + rnd() * 0.08)] });
    };
    // volcanes y cerros conocidos (con su nieve)
    for (const [lon, lat, esc] of [[-98.62, 19.02, 1.5], [-97.27, 19.03, 1.6], [-99.76, 19.11, 1.2], [-103.62, 19.51, 1.2], [-98.64, 19.18, 1.3]]) {
      const [x, z] = aMundo(lon, lat);
      if (!tierraEn(x, z) || terrenoBase.margen(x, z) < 1) continue;
      const c = celdaDe(x, z); if (c < 0 || bloqueo[c]) continue;
      poner('volcan', x, z, esc, alturaEn(x, z)); marcar(x, z, 1.2);
    }
    const G = 1.7;
    for (let gz = OZ + G / 2; gz < OZ + FONDO; gz += G) for (let gx = OX + G / 2; gx < OX + ANCHO; gx += G) {
      const x = gx + (rnd() - 0.5) * G * 0.8, z = gz + (rnd() - 0.5) * G * 0.8, c = celdaDe(x, z), r1 = rnd(), r2 = rnd();
      if (c < 0 || !tierraG[c] || bordeG[c] || bloqueo[c]) continue;
      const tabla = SIEMBRA[infoDe(mapa.estados[estG[c] - 1].id).b] || SIEMBRA.altiplano;
      for (const [nombre, hasta, e0, e1] of tabla) if (r1 < hasta) { poner(nombre, x, z, e0 + r2 * (e1 - e0), hCelda[c]); break; }
    }
    capas.push({ id: 'decoracion', programa: 'solido', malla: instanciar(lista) });
  }

  // --- nubes: lentas, altas y blandas (la escena las mueve solo con movimiento permitido)
  const nubes = [];
  {
    const rnd = azar(77031);
    const trozo = (c1) => unir([
      transformar(esfera(0.5, 2, 6, c1), m4.componer({ e: [1.5, 0.8, 1] })), transformar(esfera(0.4, 2, 6, color.aclarar(c1, 0.04)), m4.trasladar(0.7, 0.08, 0.1)),
      transformar(esfera(0.36, 2, 6, c1), m4.trasladar(-0.75, -0.02, -0.05)), transformar(esfera(0.3, 2, 6, color.aclarar(c1, 0.06)), m4.trasladar(0.15, 0.3, -0.1)),
    ]);
    for (let i = 0; i < 12; i++) {
      const e = 1.6 + rnd() * 2.2;
      nubes.push({ malla: transformar(trozo('#ffffff'), m4.componer({ e: [e, e * 0.8, e], ry: rnd() * 3 })), x: OX + rnd() * ANCHO, y: 7 + rnd() * 4, z: OZ + rnd() * FONDO, vel: 0.18 + rnd() * 0.4 });
    }
  }

  // --- todos los emblemas fijos en una sola malla (opcional: un solo dibujo en vez de uno por parada)
  let fijos = null;
  const emblemasFijos = () => (fijos ||= unir(paradas.map((p) => transformar(p.emblema.estatica, m4.trasladar(p.x, p.y, p.z)))));

  // --- los pines de los pueblos, todos en una sola malla (un solo dibujo): casita para los pueblos, palmera para las playas
  const pines = { pueblo: pinPueblo(), playa: pinPlaya() };
  const mallaPueblos = pueblos.length ? unir(pueblos.map((p, i) => transformar(pines[p.tipo], m4.componer({ t: [p.x, p.y, p.z], ry: ((i * 2.399) % 6.283), e: [ESCALA_PIN, ESCALA_PIN, ESCALA_PIN] })))) : null;

  const ambiente = ambienteDe(hora);
  return {
    ancho: ANCHO, fondo: FONDO, escala: ESCALA, hora: ambiente.hora,
    capas, paradas, pueblos, mallaPueblos, terreno, ruta, tramos, cintaNavegar, emblemasFijos, nubes, spawn,
    /** Árboles con copa, para las hojas: Float32Array [x, z, y, alto] × n (no se modifica). */
    arboles: Float32Array.from(arbolesHoja),
    cielo: ambiente.cielo, luz: ambiente.luz, niebla: ambiente.niebla, ambiente: ambienteDe,
    /** Lo que se movió de su coordenada original para caer sobre tierra firme (id y distancia en unidades de mundo). */
    anclajes,
    /** Cruces de mar que usa el camino a pie: [{ id, a:[x,z], b:[x,z] }]. */
    cruces: enlaces.map((e) => ({ id: e.id, a: [centroX(e.a), centroZ(e.a)], b: [centroX(e.b), centroZ(e.b)] })),
  };
}

// ------------------------------------------------------------------ el mundo en memoria (para no rehacerlo cada vez que se entra)
// Armar el mundo tarda ~0,2 s en una computadora y cerca de 1 s en un teléfono modesto. Como no cambia mientras no cambien sus datos, se
// guarda el último: volver a entrar al camino lo reutiliza (solo se recalculan cielo, luz y niebla para la hora de ese momento). Vive nada
// más en la memoria de la pestaña; unos minutos después de que nadie lo usa se suelta, para no ocupar memoria de más en teléfonos chicos.
const VIDA_MEMORIA_MS = 3 * 60 * 1000;
let enMemoria = null, usosMemoria = 0, relojMemoria = 0;
const pararReloj = () => { if (relojMemoria) { clearTimeout(relojMemoria); relojMemoria = 0; } };
/**
 * Como `crearMundo`, pero reutiliza el mundo ya armado si `mapa` y `camino` son LOS MISMOS objetos (los que da js/datos.js, que no se
 * modifican). Cada llamada cuenta un uso: quien lo pide llama a `soltarMundo()` al salir.
 * Devuelve una copia superficial con el ambiente de `hora`: las mallas, el terreno y las paradas se comparten (son de solo lectura).
 */
export function mundoEnMemoria({ mapa, camino, hora = 12 } = {}) {
  if (!enMemoria || enMemoria.mapa !== mapa || enMemoria.camino !== camino) enMemoria = { mapa, camino, mundo: crearMundo({ mapa, camino, hora }) };
  usosMemoria++; pararReloj();
  const a = ambienteDe(hora);
  return { ...enMemoria.mundo, hora: a.hora, cielo: a.cielo, luz: a.luz, niebla: a.niebla };
}
/** Quien pidió el mundo ya no lo usa. Cuando nadie lo usa, se suelta al cabo de `ms` (0 = ya). */
export function soltarMundo(ms = VIDA_MEMORIA_MS) {
  usosMemoria = Math.max(0, usosMemoria - 1);
  if (usosMemoria > 0) return;
  pararReloj();
  if (!(ms > 0)) { enMemoria = null; return; }
  relojMemoria = setTimeout(() => { relojMemoria = 0; if (usosMemoria <= 0) enMemoria = null; }, ms);
  if (relojMemoria && typeof relojMemoria.unref === 'function') relojMemoria.unref(); // en pruebas de Node no deja el proceso abierto
}
/** Solo para pruebas: ¿hay un mundo guardado? */
export const hayMundoEnMemoria = () => !!enMemoria;
