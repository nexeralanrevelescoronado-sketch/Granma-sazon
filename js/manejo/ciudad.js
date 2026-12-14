// Ciudad de prueba de «Manejar por México» (SPEC-manejo §4.3): un pueblo mexicano en cuadrícula con plaza central (kiosco y jardín),
// templo de dos torres frente a la plaza, casas y edificios de colores, banquetas con árboles y postes, semáforos, ALTO, topes y una
// avenida perimetral con camellón. Afuera, pasto y cerros bajos para que el horizonte no se vea vacío.
//
// Lógica PURA: sin DOM ni WebGL, módulo ES que corre igual en Node y en el navegador. Determinista: la misma `semilla` da la misma ciudad
// (se usa un generador con semilla, nunca Math.random). Dibujo con volumen hecho con código (no son fotos ni modelos de nadie).
//
// CONVENCIONES (SPEC §2): 1 unidad = 1 metro, +y arriba, norte = −z, este = +x. Se circula por la DERECHA:
//   · en una calle vertical el tráfico que va al norte (dir [0,−1]) usa el carril del este (x > eje) y el que va al sur el del oeste;
//   · en una calle horizontal el que va al este (dir [1,0]) usa el carril del sur (z > eje) y el que va al oeste el del norte.
//   Cada línea de alto está en el carril que LLEGA al cruce y su `dir` es el sentido del tráfico que llega (apunta hacia el cruce).
// Rumbo: el vehículo mira hacia (−sin r, −cos r); un modelo hecho mirando a −z se dibuja con m4.componer({ t, ry: rumbo }).
//
// Piezas (todas en metros): calles de 12 m (dos carriles de 3), banquetas de 3 m, cuadras de 60 m de eje a eje, avenida perimetral de
// 17 m (2 + 2 carriles de 3,5 m con un camellón de 3 m en medio, que se interrumpe en cada cruce).
import { m4 } from '../camino/mates.js';
import { color, cilindro, esfera, montana, unir, transformar } from '../camino/mallas.js';
import { dibujarPuesto, MAQUINITAS_A } from './paradas.js';

// ------------------------------------------------------------------------------------------------ medidas
const PASO = 60;          // distancia entre ejes de calles
const HW_CALLE = 6;       // medio ancho del asfalto de una calle
const HW_AV = 8.5;        // medio ancho del asfalto de la avenida (2×3,5 por lado + camellón de 3)
const CAM = 1.5;          // medio ancho del camellón
const BANQ = 3;           // ancho de la banqueta
const H_BANQ = 0.16;      // altura del borde de la banqueta
const PISO = 3.3;         // altura de un piso
const MARGEN = 60;        // pasto entre la banqueta de la avenida y la orilla del mundo
const D_ALTO = 3.6;       // la línea de alto queda a esta distancia de la orilla del cruce (después de la cebra)
const CICLO = 25;         // para el desfase de los semáforos (s)

const TAU = Math.PI * 2;
const rumboDe = (dx, dz) => Math.atan2(-dx, -dz);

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

// ------------------------------------------------------------------------------------------------ colores
const H = color.hex, mezcla = color.mezclar, aclarar = color.aclarar, oscurecer = color.oscurecer;
/** Paleta de pueblo: cal, arena, ocre, terracota, salmón, rosa mexicano, añil, azul cielo, verde, amarillo maíz, menta… */
const FACHADAS = ['#f1e4c8', '#e8c98f', '#d9a23f', '#c4653f', '#e07a5f', '#d6407f', '#4f78b3', '#6aa3b5', '#5f9f6e', '#e9c46a', '#a8c58a', '#b9573a', '#f4d6c6', '#8fb8a9', '#e6b0a0', '#c9a0dc'].map(H);
const PUERTAS = ['#6b3f22', '#2f6f4e', '#2b5d8a', '#a63d2f', '#c99a1a', '#4a2f5e'].map(H);
const TOLDOS = ['#c0392b', '#2f6f4e', '#2b5d8a', '#e0a82e', '#d6407f'].map(H);
const C = {
  asfalto: H('#3a3c41'), banqueta: H('#cfc7b8'), borde: H('#aaa294'), blanco: H('#f2f0e8'), amarillo: H('#e9b824'),
  cristal: H('#31465e'), marco: H('#f7f0df'), tejas: H('#b5502f'), cal: H('#f1e4c8'), piedra: H('#e3d3b5'), camino: H('#cdb48f'),
  pasto: H('#6f9a4c'), tierra: H('#7a5a3c'), poste: H('#4b5057'), negro: H('#1d1f23'), luz: H('#fff1c2'),
};
/** Piedras del empedrado del pueblo (cantera gris, rosada y café). */
const PIEDRAS = ['#8f8578', '#968a7c', '#888074', '#9b8f81', '#8b7f71', '#938984'].map(H);
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);
/** Variación suave de un color (k = cuánto, ±). */
function variar(c, rng, k = 0.07) {
  const t = (rng() - 0.5) * 2 * k;
  return t >= 0 ? aclarar(c, t) : oscurecer(c, -t);
}

// ------------------------------------------------------------------------------------------------ constructor de mallas
/** Acumula caras planas (cada cara con su normal) y las pasa a arreglos tipados con el formato de mallas.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; this.extras = []; }
  _v(p, n, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  /** Polígono convexo plano (puntos [x,y,z] en orden). `hint` = hacia dónde mira; se corrige el giro si hace falta. */
  poli(pts, hint, c) {
    const k = pts.length;
    if (k < 3) return;
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < k; i++) {
      const a = pts[i], b = pts[(i + 1) % k];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const l = Math.hypot(nx, ny, nz);
    if (!(l > 1e-9)) return;
    nx /= l; ny /= l; nz /= l;
    let orden = pts;
    if (nx * hint[0] + ny * hint[1] + nz * hint[2] < 0) { orden = pts.slice().reverse(); nx = -nx; ny = -ny; nz = -nz; }
    const base = this.n, nn = [nx, ny, nz];
    for (const p of orden) this._v(p, nn, c);
    for (let i = 1; i < k - 1; i++) this.idx.push(base, base + i, base + i + 1);
  }
  /** Caja alineada a los ejes (sin fondo salvo `abajo`). Las medidas en cualquier orden. */
  caja(x0, y0, z0, x1, y1, z1, c, abajo = false) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const f = (a, b, d, e, n) => { const i = this.n; this._v(a, n, c); this._v(b, n, c); this._v(d, n, c); this._v(e, n, c); this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    if (abajo) f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }
  /** Rectángulo en el suelo (mira hacia arriba) a la altura y. */
  suelo(x0, z0, x1, z1, y, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const i = this.n, n = [0, 1, 0];
    this._v([x0, y, z1], n, c); this._v([x1, y, z1], n, c); this._v([x1, y, z0], n, c); this._v([x0, y, z0], n, c);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Disco vertical (polígono regular) en el punto (cx,cy,cz) mirando hacia (nx,nz). */
  disco(cx, cy, cz, nx, nz, r, lados, rot, c) {
    const rx = nz, rz = -nx, pts = [];
    for (let k = 0; k < lados; k++) {
      const a = rot + (TAU * k) / lados;
      pts.push([cx + rx * r * Math.cos(a), cy + r * Math.sin(a), cz + rz * r * Math.cos(a)]);
    }
    this.poli(pts, [nx, 0, nz], c);
  }
  malla() {
    const n = this.n;
    return {
      pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col),
      idx: n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx),
    };
  }
  /** La malla propia más las mallas sueltas (árboles, postes…) unidas en una sola. */
  todo() { return unir([this.malla(), ...this.extras]); }
}

/** Pone una malla de mallas.js con traslación y giro (rumbo `ry`) y escala. */
const poner = (lista, m, x, y, z, ry = 0, e = 1) => { lista.push(transformar(m, m4.componer({ t: [x, y, z], ry, e: [e, e, e] }))); };

// ------------------------------------------------------------------------------------------------ marcos de fachada
/** Marco local de una pared: O = esquina inicial, u = hacia la derecha de quien mira la pared, n = hacia afuera. */
function marco(lado, x0, z0, x1, z1) {
  switch (lado) {
    case 'n': return { O: [x1, z0], u: [-1, 0], n: [0, -1], w: x1 - x0 };
    case 's': return { O: [x0, z1], u: [1, 0], n: [0, 1], w: x1 - x0 };
    case 'e': return { O: [x1, z1], u: [0, -1], n: [1, 0], w: z1 - z0 };
    default: return { O: [x0, z0], u: [0, 1], n: [-1, 0], w: z1 - z0 };
  }
}
/** Punto del mundo a partir de (a a lo largo, y arriba, b hacia afuera) del marco F. */
const pt = (F, a, y, b) => [F.O[0] + F.u[0] * a + F.n[0] * b, y, F.O[1] + F.u[1] * a + F.n[1] * b];
/** Caja local (alineada a los ejes porque los marcos lo están). */
function cajaL(B, F, a0, y0, b0, a1, y1, b1, c) {
  const p = pt(F, a0, y0, b0), q = pt(F, a1, y1, b1);
  B.caja(p[0], p[1], p[2], q[0], q[1], q[2], c);
}
/** Rectángulo pegado a la pared (a la distancia b), mirando hacia afuera. */
function cuadL(B, F, a0, y0, a1, y1, b, c) {
  B.poli([pt(F, a0, y0, b), pt(F, a1, y0, b), pt(F, a1, y1, b), pt(F, a0, y1, b)], [F.n[0], 0, F.n[1]], c);
}
/** Puerta o ventana en arco: rectángulo hasta yTop y media circunferencia encima. */
function arcoL(B, F, a0, a1, y0, yTop, b, c, lados = 8) {
  const am = (a0 + a1) / 2, r = (a1 - a0) / 2, pts = [pt(F, a0, y0, b), pt(F, a1, y0, b)];
  for (let k = 0; k <= lados; k++) {
    const t = (Math.PI * k) / lados;
    pts.push(pt(F, am + r * Math.cos(t), yTop + r * Math.sin(t), b));
  }
  B.poli(pts, [F.n[0], 0, F.n[1]], c);
}
/** Disco pegado a la pared. */
function discoL(B, F, a, y, b, r, lados, c) {
  const p = pt(F, a, y, b);
  B.disco(p[0], p[1], p[2], F.n[0], F.n[1], r, lados, 0, c);
}

// ------------------------------------------------------------------------------------------------ la ciudad
const TOPE_VERTICES = 118000; // cada malla pública debe quedar bajo ~120 000 vértices

/**
 * Ciudad de prueba. `bloques` = manzanas por lado (3 a 8; 5 por defecto, de ~440 m por lado). Con muchas manzanas se baja el detalle
 * (ventanas con repisa, postigos, balcones, toldos…) hasta que cada malla quepa en el tope de vértices; es determinista igual.
 */
export function crearCiudad({ semilla = 1, bloques = 5, estilo = 'ciudad' } = {}) {
  const sem = Number.isFinite(semilla) ? Math.floor(semilla) : 1;
  const pueblo = estilo === 'pueblo';
  const N = Number.isFinite(bloques) ? Math.max(3, Math.min(8, Math.round(bloques))) : 5; // bloques por lado
  let c = null;
  for (const nivel of N <= 5 ? [2, 1, 0, -1, -2] : [1, 0, -1, -2]) {
    c = generar(sem, N, nivel, pueblo);
    if (c.mallas.edificios.pos.length / 3 <= TOPE_VERTICES && c.mallas.detalles.pos.length / 3 <= TOPE_VERTICES) break;
  }
  return c;
}

/** `nivel` de detalle: 2 todo; 1 sin repisas ni postigos; 0 sin travesaños, balcones ni toldos; −1 sin zócalo y árboles más espaciados; −2 sin cornisa. */
/** `pueblo`: el pueblo mágico (SPEC-manejo-lugares §2): calles empedradas sin rayas, sin semáforos (solo ALTO y topes), casas de uno o
 *  dos pisos con tejas y bugambilias, faroles, papel picado sobre las calles, sierra alrededor y velocidad de 30 (40 en la calzada). */
function generar(sem, N, nivel, pueblo = false) {
  const rng = crearRng(sem);
  const c0 = Math.floor(N / 2);                              // índice de la cuadra de la plaza
  const VEL_AV = pueblo ? 40 : 60, VEL_CALLE = pueblo ? 30 : 40;  // el pueblo va despacito

  // Ejes de las calles: xs[i] (calles que van de norte a sur) y zs[j] (de este a oeste); la primera y la última son la avenida.
  const xs = [], zs = [], hw = [];
  for (let i = 0; i <= N; i++) { xs.push((i - c0) * PASO - PASO / 2); zs.push((i - c0) * PASO - PASO / 2); hw.push(i === 0 || i === N ? HW_AV : HW_CALLE); }
  const X0 = xs[0], X1 = xs[N], Z0 = zs[0], Z1 = zs[N];
  const ext = { x0: X0 - HW_AV - BANQ, z0: Z0 - HW_AV - BANQ, x1: X1 + HW_AV + BANQ, z1: Z1 + HW_AV + BANQ };
  const limites = { x0: ext.x0 - MARGEN, z0: ext.z0 - MARGEN, x1: ext.x1 + MARGEN, z1: ext.z1 + MARGEN };

  // Constructores de cada malla pública.
  const S = new Cons(), K = new Cons(), E = new Cons(), D = new Cons(); // suelo, calles, edificios, detalles
  const cajas = [], topes = [], senales = [], focos = [], lineasAlto = [], calles = [], zonas = [];
  const lamparas = []; // [x, y, z] de cada foco de farol o poste: de noche se encienden (SPEC-manejo-hora-clima)
  const paradas = []; // puestos para comer y el templo para mirar (SPEC-manejo-paradas): dónde orillarse y qué hay
  const ocupados = []; // [x, z, r]: cosas de la banqueta (postes, señales) para que los árboles no se les encimen
  const libre = (x, z, r) => !ocupados.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + r);
  const caja2 = (x, z, r) => cajas.push({ x0: x - r, z0: z - r, x1: x + r, z1: z + r });

  // ---------------------------------------------------------------------------------- cruces
  const plazaEsq = (i, j) => (i === c0 || i === c0 + 1) && (j === c0 || j === c0 + 1);
  const cruces = [], cruce = [];
  for (let i = 0; i <= N; i++) {
    cruce.push([]);
    for (let j = 0; j <= N; j++) {
      const av = i === 0 || i === N || j === 0 || j === N;
      const princ = i === c0 || i === c0 + 1 || j === c0 || j === c0 + 1;
      const semaforo = !pueblo && !plazaEsq(i, j) && (av || princ);
      const cr = { id: `c${i}_${j}`, x: xs[i], z: zs[j], semaforo, alto: !semaforo, fase: Math.round(rng() * CICLO * 100) / 100 };
      cruces.push(cr); cruce[i].push(cr);
    }
  }

  // ---------------------------------------------------------------------------------- calles (rectángulos de asfalto para el minimapa)
  for (let i = 1; i < N; i++) calles.push({ x0: xs[i] - HW_CALLE, z0: Z0, x1: xs[i] + HW_CALLE, z1: Z1, ancho: 2 * HW_CALLE });
  for (let j = 1; j < N; j++) calles.push({ x0: X0, z0: zs[j] - HW_CALLE, x1: X1, z1: zs[j] + HW_CALLE, ancho: 2 * HW_CALLE });
  const lado = HW_AV - CAM;
  for (const s of [-1, 1]) { // los dos carriles (de ida y de vuelta) de cada lado de la avenida; el camellón queda entre ellos
    const a = s < 0 ? -HW_AV : CAM, b = s < 0 ? -CAM : HW_AV;
    calles.push({ x0: X0 + a, z0: Z0 - HW_AV, x1: X0 + b, z1: Z1 + HW_AV, ancho: lado });
    calles.push({ x0: X1 + a, z0: Z0 - HW_AV, x1: X1 + b, z1: Z1 + HW_AV, ancho: lado });
    calles.push({ x0: X0 - HW_AV, z0: Z0 + a, x1: X1 + HW_AV, z1: Z0 + b, ancho: lado });
    calles.push({ x0: X0 - HW_AV, z0: Z1 + a, x1: X1 + HW_AV, z1: Z1 + b, ancho: lado });
  }

  for (const c of cruces) { // el cruce completo cuenta como calle (en la avenida su centro cae sobre el camellón, entre los carriles)
    const i = Number(c.id.slice(1, c.id.indexOf('_'))), j = Number(c.id.slice(c.id.indexOf('_') + 1));
    calles.push({ x0: c.x - hw[i], z0: c.z - hw[j], x1: c.x + hw[i], z1: c.z + hw[j], ancho: 2 * Math.min(hw[i], hw[j]) });
  }

  // ---------------------------------------------------------------------------------- asfalto
  // Bandas verticales completas y tramos horizontales entre ellas: nada se encima.
  const asf = (x0, z0, x1, z1) => (pueblo ? empedrado(x0, z0, x1, z1) : K.suelo(x0, z0, x1, z1, 0, variar(C.asfalto, rng, 0.015)));
  /** Empedrado: hileras de piedra de 1,5 m a lo ancho, cada hilera partida en piedras de ~2,6 m cuatrapeadas (cada piedra con su
   *  tono, todos cercanos para que se lea como piedra y no como franjas), y una cintilla de laja lisa al centro (a lo largo). */
  function empedrado(x0, z0, x1, z1) {
    const largoX = x1 - x0 >= z1 - z0, a0 = largoX ? x0 : z0, a1 = largoX ? x1 : z1, b0 = largoX ? z0 : x0, b1 = largoX ? z1 : x1;
    const n = Math.max(1, Math.round((a1 - a0) / 1.5)), w = (a1 - a0) / n;
    const m = Math.max(1, Math.round((b1 - b0) / 2.6)), q = (b1 - b0) / m;
    for (let k = 0; k < n; k++) {
      const t0 = a0 + k * w, t1 = t0 + w, corre = k % 2 ? q / 2 : 0;
      for (let r = 0; r <= m; r++) {
        const u0 = Math.max(b0, b0 + r * q - corre), u1 = Math.min(b1, b0 + (r + 1) * q - corre);
        if (u1 - u0 < 0.05) continue;
        const c = variar(PIEDRAS[Math.floor(rng() * PIEDRAS.length)], rng, 0.025);
        if (largoX) K.suelo(t0, u0, t1, u1, 0, c); else K.suelo(u0, t0, u1, t1, 0, c);
      }
    }
    if (b1 - b0 < 14) { // la cintilla solo en calles (en los cruces y la calzada ancha no)
      const m = (b0 + b1) / 2, c = H('#d9cdb6');
      if (largoX) K.suelo(a0, m - 0.6, a1, m + 0.6, 0.006, c); else K.suelo(m - 0.6, a0, m + 0.6, a1, 0.006, c);
    }
  }
  for (let i = 0; i <= N; i++) asf(xs[i] - hw[i], Z0 - HW_AV, xs[i] + hw[i], Z1 + HW_AV);
  for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) asf(xs[i] + hw[i], zs[j] - hw[j], xs[i + 1] - hw[i + 1], zs[j] + hw[j]);

  // ---------------------------------------------------------------------------------- líneas pintadas
  const raya = (x0, z0, x1, z1, c) => K.suelo(x0, z0, x1, z1, 0.02, c);
  /** Raya discontinua a lo largo de un tramo (eje 'z' o 'x') en la posición `p` de la otra coordenada. */
  function rayaDisc(eje, p, a, b, ancho, c, largo = 3, hueco = 3) {
    for (let t = a; t + largo <= b + 1e-6; t += largo + hueco) {
      if (eje === 'z') raya(p - ancho / 2, t, p + ancho / 2, t + largo, c); else raya(t, p - ancho / 2, t + largo, p + ancho / 2, c);
    }
  }
  const rayaSol = (eje, p, a, b, ancho, c) => (eje === 'z' ? raya(p - ancho / 2, a, p + ancho / 2, b, c) : raya(a, p - ancho / 2, b, p + ancho / 2, c));
  const margenLinea = D_ALTO + 0.5;
  // Calles verticales (norte-sur) y horizontales (este-oeste): entre un cruce y el siguiente, sin pintar dentro del cruce.
  // (el empedrado del pueblo no lleva rayas)
  for (let i = 0; i <= (pueblo ? -1 : N); i++) {
    for (let j = 0; j < N; j++) {
      const a = zs[j] + hw[j] + margenLinea, b = zs[j + 1] - hw[j + 1] - margenLinea;
      if (hw[i] === HW_AV) { // avenida: amarilla sólida junto al camellón, blanca discontinua entre carriles, blanca sólida junto a la banqueta
        for (const s of [-1, 1]) {
          rayaSol('z', xs[i] + s * (CAM + 0.25), a, b, 0.15, C.amarillo);
          rayaDisc('z', xs[i] + s * (CAM + 3.5), a, b, 0.14, C.blanco);
          rayaSol('z', xs[i] + s * (HW_AV - 0.3), a, b, 0.12, C.blanco);
        }
      } else rayaDisc('z', xs[i], a, b, 0.15, C.amarillo);
    }
  }
  for (let j = 0; j <= (pueblo ? -1 : N); j++) {
    for (let i = 0; i < N; i++) {
      const a = xs[i] + hw[i] + margenLinea, b = xs[i + 1] - hw[i + 1] - margenLinea;
      if (hw[j] === HW_AV) {
        for (const s of [-1, 1]) {
          rayaSol('x', zs[j] + s * (CAM + 0.25), a, b, 0.15, C.amarillo);
          rayaDisc('x', zs[j] + s * (CAM + 3.5), a, b, 0.14, C.blanco);
          rayaSol('x', zs[j] + s * (HW_AV - 0.3), a, b, 0.12, C.blanco);
        }
      } else rayaDisc('x', zs[j], a, b, 0.15, C.amarillo);
    }
  }

  // ---------------------------------------------------------------------------------- brazos de cada cruce: línea de alto, cebra, señales
  const BRAZOS = [
    { id: 'N', out: [0, -1], dir: [0, 1], eje: 'ns' }, { id: 'S', out: [0, 1], dir: [0, -1], eje: 'ns' },
    { id: 'O', out: [-1, 0], dir: [1, 0], eje: 'eo' }, { id: 'E', out: [1, 0], dir: [-1, 0], eje: 'eo' },
  ];
  const hayBrazo = (b, i, j) => (b.id === 'N' ? j > 0 : b.id === 'S' ? j < N : b.id === 'O' ? i > 0 : i < N);
  const mastiles = []; // [{x, z, largoBrazo...}] se dibujan después
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const cr = cruce[i][j], cx = xs[i], cz = zs[j];
      for (const b of BRAZOS) {
        if (!hayBrazo(b, i, j)) continue;
        const vert = b.id === 'N' || b.id === 'S';
        const e = vert ? hw[j] : hw[i];            // cuánto mide el cruce a lo largo del sentido de marcha
        const hwA = vert ? hw[i] : hw[j];          // medio ancho de la calle por la que se llega
        const cc = hwA === HW_AV ? CAM : 0;        // el camellón (si hay) no es parte de los carriles
        const rt = [-b.dir[1], b.dir[0]];          // derecha del sentido de marcha
        // Línea de alto: del borde del camellón (o el eje) a la banqueta, en el carril que llega.
        const px = cx + b.out[0] * (e + D_ALTO), pz = cz + b.out[1] * (e + D_ALTO);
        const x0 = px + rt[0] * cc, z0 = pz + rt[1] * cc, x1 = px + rt[0] * hwA, z1 = pz + rt[1] * hwA;
        lineasAlto.push({ cruce: cr.id, eje: b.eje, tipo: cr.semaforo ? 'semaforo' : 'alto', x0, z0, x1, z1, dir: [b.dir[0], b.dir[1]] });
        raya(Math.min(x0, x1) - (vert ? 0 : 0.2), Math.min(z0, z1) - (vert ? 0.2 : 0), Math.max(x0, x1) + (vert ? 0 : 0.2), Math.max(z0, z1) + (vert ? 0.2 : 0), C.blanco);
        // Paso de cebra: franjas largas en el sentido de la marcha, repartidas a lo ancho de la calle.
        for (let l = -hwA + 0.8; l <= (pueblo ? -99 : hwA - 0.79); l += 1.0) {
          if (cc && Math.abs(l) < cc + 0.5) continue; // en la avenida queda el camellón como isla
          const a0 = e + 0.5, a1 = e + 3.0;
          const sx = vert ? cx + l : cx + b.out[0] * a0, sz = vert ? cz + b.out[1] * a0 : cz + l;
          const ex = vert ? cx + l : cx + b.out[0] * a1, ez = vert ? cz + b.out[1] * a1 : cz + l;
          const ww = 0.25;
          if (vert) raya(sx - ww, Math.min(sz, ez), sx + ww, Math.max(sz, ez), C.blanco); else raya(Math.min(sx, ex), sz - ww, Math.max(sx, ex), sz + ww, C.blanco);
        }
        // Señales: ALTO (placa a la derecha, junto a la línea) o semáforo (poste en la esquina del otro lado del cruce).
        const rumbo = rumboDe(-b.dir[0], -b.dir[1]);                   // la placa mira hacia quien viene
        if (cr.semaforo) {
          const lat = cc + (hwA - cc) / 2;                             // centro de los carriles que llegan
          const along = e + 0.9;                                       // del otro lado del cruce (visto desde quien llega)
          const poste = [cx + b.dir[0] * along + rt[0] * (hwA + 1.3), cz + b.dir[1] * along + rt[1] * (hwA + 1.3)];
          const cab = [cx + b.dir[0] * along + rt[0] * lat, cz + b.dir[1] * along + rt[1] * lat];
          senales.push({ tipo: 'semaforo', x: poste[0], z: poste[1], rumbo });
          ocupados.push([poste[0], poste[1], 1.4]);
          mastiles.push({ poste, cab, rumbo, out: b.out, eje: b.eje, cruce: cr.id });
          for (const [color3, y] of [['rojo', 5.5], ['amarillo', 5.0], ['verde', 4.5]]) {
            focos.push({ cruce: cr.id, eje: b.eje, color: color3, x: cab[0] + b.out[0] * 0.36, y, z: cab[1] + b.out[1] * 0.36, rumbo });
          }
        } else {
          const sx = cx + b.out[0] * (e + D_ALTO - 0.5) + rt[0] * (hwA + 0.9), sz = cz + b.out[1] * (e + D_ALTO - 0.5) + rt[1] * (hwA + 0.9);
          senales.push({ tipo: 'alto', x: sx, z: sz, rumbo });
          ocupados.push([sx, sz, 1.2]);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------- topes
  const bultos = [];
  const tope = (cx, cz, vertical) => { // vertical: la calle va de norte a sur (el tope cruza de oeste a este)
    const r = vertical ? { x0: cx - HW_CALLE, z0: cz - 1.2, x1: cx + HW_CALLE, z1: cz + 1.2 } : { x0: cx - 1.2, z0: cz - HW_CALLE, x1: cx + 1.2, z1: cz + HW_CALLE };
    topes.push(r); bultos.push({ r, vertical, cx, cz });
  };
  const pcx = (xs[c0] + xs[c0 + 1]) / 2, pcz = (zs[c0] + zs[c0 + 1]) / 2;
  tope(pcx, zs[c0], false); tope(pcx, zs[c0 + 1], false); // lados norte y sur de la plaza (calles este-oeste)
  tope(xs[c0], pcz, true); tope(xs[c0 + 1], pcz, true);  // lados oeste y este (calles norte-sur)
  for (const ci of [c0, c0 + 1]) {
    for (const cj of [c0, c0 + 1]) {
      const sx = ci === c0 ? -1 : 1, sz = cj === c0 ? -1 : 1; // hacia afuera de la plaza
      tope(xs[ci], zs[cj] + sz * 22, true);                    // calle norte-sur que sigue más allá de la plaza
      tope(xs[ci] + sx * 22, zs[cj], false);                   // calle este-oeste que sigue más allá de la plaza
    }
  }
  for (const t of bultos) {
    const r = t.r;
    K.caja(r.x0, 0, r.z0, r.x1, 0.1, r.z1, variar(C.asfalto, rng, 0.02));
    // franjas amarillas encima, a lo ancho del tope
    const cuantas = 6;
    for (let k = 0; k < cuantas; k++) {
      if (t.vertical) { const x = r.x0 + ((k + 0.5) * (r.x1 - r.x0)) / cuantas; K.suelo(x - 0.45, r.z0 + 0.1, x + 0.45, r.z1 - 0.1, 0.103, C.amarillo); } else { const z = r.z0 + ((k + 0.5) * (r.z1 - r.z0)) / cuantas; K.suelo(r.x0 + 0.1, z - 0.45, r.x1 - 0.1, z + 0.45, 0.103, C.amarillo); }
    }
    // señal de tope 14 m antes, a la derecha, para cada sentido
    const dirs = t.vertical ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
    for (const d of dirs) {
      const rt = [-d[1], d[0]];
      senales.push({ tipo: 'tope', x: t.cx - d[0] * 14 + rt[0] * (HW_CALLE + 0.9), z: t.cz - d[1] * 14 + rt[1] * (HW_CALLE + 0.9), rumbo: rumboDe(-d[0], -d[1]) });
      ocupados.push([senales[senales.length - 1].x, senales[senales.length - 1].z, 1.2]);
    }
  }

  // ---------------------------------------------------------------------------------- señales de velocidad
  const veloc = (x, z, d, valor) => { senales.push({ tipo: 'velocidad', x, z, rumbo: rumboDe(-d[0], -d[1]), valor }); ocupados.push([x, z, 1.2]); };
  // Avenida (60): después de cada esquina, a la derecha, en cada sentido.
  {
    const o = HW_AV + 0.9, t = HW_AV + 11.5, V = VEL_AV;
    veloc(X0 + o, Z1 - t, [0, -1], V); veloc(X0 - o, Z0 + t, [0, 1], V);   // avenida del oeste: al norte (derecha = este), al sur (derecha = oeste)
    veloc(X1 + o, Z1 - t, [0, -1], V); veloc(X1 - o, Z0 + t, [0, 1], V);   // avenida del este
    veloc(X0 + t, Z0 + o, [1, 0], V); veloc(X1 - t, Z0 - o, [-1, 0], V);   // avenida del norte: al este (derecha = sur), al oeste (derecha = norte)
    veloc(X0 + t, Z1 + o, [1, 0], V); veloc(X1 - t, Z1 - o, [-1, 0], V);   // avenida del sur
  }
  // Calles (40): a la entrada de cada calle interior, viniendo de la avenida, a la derecha.
  for (let i = 1; i < N; i++) {
    veloc(xs[i] - HW_CALLE - 0.9, Z0 + HW_AV + 11.5, [0, 1], VEL_CALLE); // sur, viniendo del norte (derecha = oeste)
    veloc(xs[i] + HW_CALLE + 0.9, Z1 - HW_AV - 11.5, [0, -1], VEL_CALLE); // norte, viniendo del sur (derecha = este)
  }
  for (let j = 1; j < N; j++) {
    veloc(X0 + HW_AV + 11.5, zs[j] + HW_CALLE + 0.9, [1, 0], VEL_CALLE);  // este, viniendo del oeste (derecha = sur)
    veloc(X1 - HW_AV - 11.5, zs[j] - HW_CALLE - 0.9, [-1, 0], VEL_CALLE); // oeste, viniendo del este (derecha = norte)
  }

  // ---------------------------------------------------------------------------------- camellón de la avenida (sólido)
  const camBordes = H('#b9b1a2'), camTierra = H('#79a055');
  function camellon(eje, p, desde, hasta, cortes) {
    // cortes: ejes de las calles que la cruzan (el camellón se interrumpe ±HW_CALLE en cada una)
    const trozos = [];
    let a = desde;
    for (const c of cortes) { trozos.push([a, c - HW_CALLE]); a = c + HW_CALLE; }
    trozos.push([a, hasta]);
    for (const [t0, t1] of trozos) {
      if (t1 - t0 < 1) continue;
      const r = eje === 'z' ? { x0: p - CAM, z0: t0, x1: p + CAM, z1: t1 } : { x0: t0, z0: p - CAM, x1: t1, z1: p + CAM };
      cajas.push(r);
      D.caja(r.x0, 0, r.z0, r.x1, 0.28, r.z1, camBordes);
      D.caja(r.x0 + 0.2, 0.28, r.z0 + 0.2, r.x1 - 0.2, 0.34, r.z1 - 0.2, camTierra);
    }
  }
  const interX = xs.slice(1, N), interZ = zs.slice(1, N);
  camellon('z', X0, Z0 + HW_AV, Z1 - HW_AV, interZ); camellon('z', X1, Z0 + HW_AV, Z1 - HW_AV, interZ);
  camellon('x', Z0, X0 + HW_AV, X1 - HW_AV, interX); camellon('x', Z1, X0 + HW_AV, X1 - HW_AV, interX);

  // ---------------------------------------------------------------------------------- prototipos de árboles, postes y bancas
  const protoArbol = (verde, tipo = 'frondoso') => {
    const piezas = [cilindro(0.14, 0.24, tipo === 'cipres' ? 1.6 : 2.5, 6, H('#6b4a2f'))];
    if (tipo === 'cipres') piezas.push(transformar(cilindro(0, 1.15, 5.2, 7, verde), m4.componer({ t: [0, 1.0, 0] })));
    else {
      piezas.push(transformar(esfera(1.75, 4, 8, verde, { suave: true }), m4.componer({ t: [0, 3.7, 0], e: [1, 0.85, 1] })));
      piezas.push(transformar(esfera(1.1, 3, 7, aclarar(verde, 0.12), { suave: true }), m4.componer({ t: [0.7, 4.3, 0.4] })));
    }
    return unir(piezas);
  };
  const verdesArbol = [H('#4f8a3f'), H('#5e9a47'), H('#3f7a3a'), H('#6aa04b'), H('#7aa84a')];
  const arboles = verdesArbol.map((v) => protoArbol(v));
  arboles.push(protoArbol(H('#a98bd6')), protoArbol(H('#b79be0')));                          // jacarandas
  arboles.push(protoArbol(H('#e0702f')));                                                    // flamboyán
  arboles.push(protoArbol(H('#3e6b3d'), 'cipres'), protoArbol(H('#4a7a45'), 'cipres'));      // cipreses
  const elegirArbol = () => { const r = rng(); return r < 0.5 ? arboles[Math.floor(rng() * 5)] : r < 0.68 ? arboles[5 + Math.floor(rng() * 2)] : r < 0.78 ? arboles[7] : arboles[8 + Math.floor(rng() * 2)]; };
  const arbolEn = (lista, x, z, e = 1) => { poner(lista, elegirArbol(), x, 0.0, z, rng() * TAU, e * (0.85 + rng() * 0.35)); };
  const protoPoste = (() => {
    const b = new Cons();
    b.caja(-0.05, 6.0, -1.5, 0.05, 6.1, 0.05, C.poste);        // brazo hacia −z
    b.caja(-0.2, 5.85, -1.9, 0.2, 6.0, -1.3, C.luz);           // lámpara
    return unir([cilindro(0.07, 0.11, 6.1, 6, C.poste), b.malla()]);
  })();
  const protoFarol = (() => {
    const piezas = [cilindro(0.06, 0.1, 3.4, 6, H('#2f3237')), transformar(esfera(0.32, 3, 7, C.luz, { suave: true }), m4.componer({ t: [0, 3.7, 0] })), cilindro(0.2, 0.3, 0.18, 6, H('#2f3237'))];
    return unir(piezas);
  })();
  const protoBanca = (() => {
    const b = new Cons(), madera = H('#8a5a34'), hierro = H('#2f3237');
    b.caja(-1.0, 0.42, -0.25, 1.0, 0.5, 0.25, madera); b.caja(-1.0, 0.7, 0.22, 1.0, 1.0, 0.3, madera);
    b.caja(-0.9, 0, -0.2, -0.8, 0.42, 0.2, hierro); b.caja(0.8, 0, -0.2, 0.9, 0.42, 0.2, hierro);
    return b.malla();
  })();
  const protoTinaco = unir([cilindro(0.55, 0.6, 1.0, 7, H('#e4e6e8')), transformar(cilindro(0.1, 0.5, 0.25, 7, H('#c9ced2')), m4.componer({ t: [0, 1.0, 0] }))]);

  // ---------------------------------------------------------------------------------- manzanas
  const bloqueRect = (ix, iz) => ({ x0: xs[ix] + hw[ix], z0: zs[iz] + hw[iz], x1: xs[ix + 1] - hw[ix + 1], z1: zs[iz + 1] - hw[iz + 1] });
  const coloresAcera = [H('#cfc7b8'), H('#d4ccbd'), H('#c9c1b2')];
  const arbolesAcera = []; // [x, z]
  const banquetas = [];    // una por manzana: el rectángulo de la banqueta (borde exterior), su lote (el borde de adentro) y si es la plaza o el templo

  /** Una fachada completa: zócalo, cornisa, puerta, ventanas con marco, postigos, balcones y toldo. */
  function fachada(F, o) {
    const w = F.w, Hh = o.pisos * PISO + 0.4;
    const cZoc = oscurecer(mezcla(o.col, H('#6b5a4a'), 0.4), 0.1), cCor = aclarar(o.col, 0.42);
    if (nivel >= 0) cajaL(E, F, 0, 0, 0, w, 0.9, 0.07, cZoc);
    if (nivel >= -1) cajaL(E, F, 0, Hh - 0.5, 0, w, Hh + 0.06, 0.24, cCor);
    let pa0 = -99, pa1 = -99;
    if (o.puerta) {
      const ancho = w > 8.5 && rng() < 0.3 ? 2.8 : 1.5;
      const centro = 1.0 + ancho / 2 + rng() * Math.max(0, w - 2.0 - ancho);
      pa0 = centro - ancho / 2; pa1 = centro + ancho / 2;
      const cPuerta = PUERTAS[Math.floor(rng() * PUERTAS.length)];
      cuadL(E, F, pa0 - 0.15, 0, pa1 + 0.15, 2.75, 0.08, C.marco);
      cuadL(E, F, pa0, 0, pa1, 2.6, 0.09, cPuerta);
      cuadL(E, F, (pa0 + pa1) / 2 - 0.03, 0, (pa0 + pa1) / 2 + 0.03, 2.6, 0.1, oscurecer(cPuerta, 0.35)); // hendidura (puertas de dos hojas)
      cajaL(E, F, pa0 - 0.25, 2.75, 0, pa1 + 0.25, 2.92, 0.18, cCor);
    }
    const n = Math.max(1, Math.floor((w - 1.2) / (nivel >= 0 ? 3.0 : 4.2))), paso = w / n;
    const marcoVentana = rng() < 0.3 ? H(['#2b5d8a', '#2f6f4e', '#a63d2f'][Math.floor(rng() * 3)]) : C.marco;
    const postigo = rng() < 0.3 ? H(['#2f6f4e', '#2b5d8a', '#7a4a2b', '#a63d2f'][Math.floor(rng() * 4)]) : null;
    for (let f = 0; f < o.pisos; f++) {
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) * paso, a0 = a - 0.6, a1 = a + 0.6;
        if (f === 0 && o.puerta && !(a1 + 0.5 < pa0 || a0 - 0.5 > pa1)) continue;
        const y0 = f * PISO + (f === 0 ? 1.0 : 0.95), y1 = y0 + 1.5;
        cuadL(E, F, a0 - 0.12, y0 - 0.12, a1 + 0.12, y1 + 0.12, 0.04, marcoVentana);
        cuadL(E, F, a0, y0, a1, y1, 0.07, C.cristal);
        if (nivel >= 1) {
          cuadL(E, F, a - 0.03, y0, a + 0.03, y1, 0.09, marcoVentana);
          cuadL(E, F, a0, (y0 + y1) / 2 - 0.03, a1, (y0 + y1) / 2 + 0.03, 0.09, marcoVentana);
        }
        if (nivel >= 2) cajaL(E, F, a0 - 0.18, y0 - 0.12, 0, a1 + 0.18, y0, 0.22, cCor);
        if (postigo && nivel >= 2) { cuadL(E, F, a0 - 0.55, y0 - 0.05, a0 - 0.13, y1 + 0.05, 0.05, postigo); cuadL(E, F, a1 + 0.13, y0 - 0.05, a1 + 0.55, y1 + 0.05, 0.05, postigo); }
        if (f === 1 && o.balcones && nivel >= 0) { // balcón con barandal
          cajaL(E, F, a0 - 0.2, f * PISO + 0.1, 0, a1 + 0.2, f * PISO + 0.24, 0.8, cCor);
          cajaL(E, F, a0 - 0.2, f * PISO + 0.24, 0.74, a1 + 0.2, f * PISO + 1.1, 0.8, H('#2f3237'));
        }
      }
    }
    if (nivel >= 0 && o.toldo && o.pisos <= 2 && !(w < 7)) { // toldo de tienda sobre la planta baja
      const t0 = Math.max(0.3, (o.puerta ? pa1 + 0.5 : 0.5)), t1 = Math.min(w - 0.3, t0 + Math.max(2.8, w * 0.4));
      if (t1 - t0 > 2) E.poli([pt(F, t0, 2.95, 0.02), pt(F, t1, 2.95, 0.02), pt(F, t1, 2.5, 1.1), pt(F, t0, 2.5, 1.1)], [F.n[0], 0.8, F.n[1]], TOLDOS[Math.floor(rng() * TOLDOS.length)]);
    }
  }

  /** Un edificio: caja, fachada(s) a la calle, techo plano con tinaco o de tejas a dos aguas. */
  function edificio(ladoFrente, x0, z0, x1, z1, pisos, col, extremos) {
    const Hh = pisos * PISO + 0.4;
    E.caja(x0, 0, z0, x1, Hh, z1, col);
    const F = marco(ladoFrente, x0, z0, x1, z1);
    const op = { pisos, col, puerta: true, balcones: pisos >= 2 && rng() < 0.4, toldo: rng() < 0.22 };
    fachada(F, op);
    for (const ex of extremos) fachada(marco(ex, x0, z0, x1, z1), { pisos, col, puerta: false, balcones: false, toldo: false });
    const D0 = ladoFrente === 'n' || ladoFrente === 's' ? z1 - z0 : x1 - x0;
    if (pueblo && rng() < 0.3) bugambilia(F, pisos);
    if (pisos <= 2 && rng() < (pueblo ? 0.75 : 0.4)) { // techo de tejas a dos aguas con el caballete paralelo a la calle
      const alza = 1.5 + rng() * 0.8, w = F.w, cT = variar(C.tejas, rng, 0.06);
      E.poli([pt(F, 0, Hh, 0), pt(F, w, Hh, 0), pt(F, w, Hh + alza, -D0 / 2), pt(F, 0, Hh + alza, -D0 / 2)], [F.n[0], 1, F.n[1]], cT);
      E.poli([pt(F, 0, Hh + alza, -D0 / 2), pt(F, w, Hh + alza, -D0 / 2), pt(F, w, Hh, -D0), pt(F, 0, Hh, -D0)], [-F.n[0], 1, -F.n[1]], oscurecer(cT, 0.08));
      E.poli([pt(F, 0, Hh, 0), pt(F, 0, Hh, -D0), pt(F, 0, Hh + alza, -D0 / 2)], [-F.u[0], 0, -F.u[1]], col);
      E.poli([pt(F, w, Hh, 0), pt(F, w, Hh, -D0), pt(F, w, Hh + alza, -D0 / 2)], [F.u[0], 0, F.u[1]], col);
    } else if (rng() < 0.4) { // azotea con tinaco
      const p = pt(F, F.w * (0.3 + rng() * 0.4), Hh + 0.06, -D0 * 0.55);
      poner(E.extras, protoTinaco, p[0], p[1], p[2]);
    }
  }

  /** Bugambilia que cuelga de lo alto de una fachada: racimos de flores rosas y moradas con hojas (pueblo). */
  function bugambilia(F, pisos) {
    const Hh = pisos * PISO + 0.4, a = 0.8 + rng() * Math.max(0.5, F.w - 3.5), largo = 1.8 + rng() * 1.6;
    const flor = [H('#d6407f'), H('#c2378f'), H('#e05a9a'), H('#a8327a')], hoja = H('#4f7a3a');
    for (let k = 0; k < 9; k++) {
      const x = a + rng() * largo, y = Hh - 0.3 - rng() * (pisos > 1 ? 3.6 : 1.6), r = 0.25 + rng() * 0.3, c = k % 4 === 3 ? hoja : flor[Math.floor(rng() * flor.length)];
      cajaL(E, F, x - r, y - r, 0.05, x + r, y + r, 0.3 + rng() * 0.25, c);
    }
  }
  /** Reparte `largo` en tramos de 7 a 12 m. */
  function dividir(largo) {
    const n = Math.max(1, Math.round(largo / 9.5)), ws = [];
    let s = 0;
    for (let k = 0; k < n; k++) { const w = 0.78 + rng() * 0.5; ws.push(w); s += w; }
    return ws.map((w) => (w / s) * largo);
  }
  let ultimoColor = -1;
  const elegirColor = () => {
    let k = Math.floor(rng() * FACHADAS.length);
    if (k === ultimoColor) k = (k + 1 + Math.floor(rng() * 3)) % FACHADAS.length;
    ultimoColor = k;
    return variar(FACHADAS[k], rng, 0.07);
  };
  const elegirPisos = () => { const r = rng(); return pueblo ? (r < 0.45 ? 1 : 2) : r < 0.3 ? 1 : r < 0.74 ? 2 : r < 0.9 ? 3 : 4; };

  /** Casas pegadas en hilera por los cuatro lados de la manzana; el patio del centro no se ve. */
  function manzanaConCasas(lot) {
    const dn = 10 + rng() * 3, ds = 10 + rng() * 3, dw = 10 + rng() * 3, de = 10 + rng() * 3;
    const fila = (ladoFrente, desde, hasta, fijo0, fijo1, hacia, extremoIni, extremoFin) => {
      const ws = dividir(hasta - desde);
      let t = desde;
      ws.forEach((w, k) => {
        const a0 = t, a1 = t + w; t = a1;
        const ext = [];
        if (k === 0 && extremoIni) ext.push(extremoIni);
        if (k === ws.length - 1 && extremoFin) ext.push(extremoFin);
        if (hacia === 'x') edificio(ladoFrente, a0, fijo0, a1, fijo1, elegirPisos(), elegirColor(), ext);
        else edificio(ladoFrente, fijo0, a0, fijo1, a1, elegirPisos(), elegirColor(), ext);
      });
    };
    fila('n', lot.x0, lot.x1, lot.z0, lot.z0 + dn, 'x', 'o', 'e');
    fila('s', lot.x0, lot.x1, lot.z1 - ds, lot.z1, 'x', 'o', 'e');
    fila('o', lot.z0 + dn, lot.z1 - ds, lot.x0, lot.x0 + dw, 'z', null, null);
    fila('e', lot.z0 + dn, lot.z1 - ds, lot.x1 - de, lot.x1, 'z', null, null);
    // patio del centro: tierra apisonada con un árbol (no se ve desde la calle, pero cuenta para quien mira desde arriba)
    S.caja(lot.x0 + dw, H_BANQ, lot.z0 + dn, lot.x1 - de, H_BANQ + 0.02, lot.z1 - ds, C.tierra);
    cajas.push({ x0: lot.x0, z0: lot.z0, x1: lot.x1, z1: lot.z1 });
  }

  /** La plaza central: pavimento, caminos, cuatro jardines, kiosco, bancas, faroles y árboles. */
  function plaza(lot) {
    const cx = (lot.x0 + lot.x1) / 2, cz = (lot.z0 + lot.z1) / 2;
    S.caja(lot.x0, H_BANQ, lot.z0, lot.x1, 0.2, lot.z1, C.piedra);
    S.caja(lot.x0, 0.2, cz - 2, lot.x1, 0.22, cz + 2, C.camino);
    S.caja(cx - 2, 0.2, lot.z0, cx + 2, 0.22, lot.z1, C.camino);
    const flores = [H('#d6407f'), H('#e9b824'), H('#c0392b'), H('#f4f0e6')];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const gx = cx + sx * 11.5, gz = cz + sz * 11.5, m = 7.75;
        const bd = H('#d8c8a8'); // borde de piedra: cuatro tiras alrededor del pasto
        S.caja(gx - m, 0.2, gz - m, gx + m, 0.5, gz - m + 0.45, bd); S.caja(gx - m, 0.2, gz + m - 0.45, gx + m, 0.5, gz + m, bd);
        S.caja(gx - m, 0.2, gz - m + 0.45, gx - m + 0.45, 0.5, gz + m - 0.45, bd); S.caja(gx + m - 0.45, 0.2, gz - m + 0.45, gx + m, 0.5, gz + m - 0.45, bd);
        S.caja(gx - m + 0.45, 0.2, gz - m + 0.45, gx + m - 0.45, 0.43, gz + m - 0.45, variar(C.pasto, rng, 0.05));
        for (let k = 0; k < 3; k++) D.caja(gx - 5 + k * 3.4 + rng(), 0.43, gz + (k % 2 ? 4.8 : -5.2), gx - 3.6 + k * 3.4 + rng(), 0.6, gz + (k % 2 ? 5.8 : -4.2), flores[Math.floor(rng() * 4)]);
        for (const [dx, dz] of [[-3.2, -3.0], [3.4, 2.8]]) { arbolEn(D.extras, gx + dx, gz + dz, 1.15); caja2(gx + dx, gz + dz, 0.4); }
      }
    }
    // kiosco octagonal
    const gira = Math.PI / 8, y0 = 0.22, ko = [];
    const ocho = (r0, r1, alto, y, c) => poner(ko, cilindro(r0, r1, alto, 8, c), cx, y, cz, gira);
    ocho(7.0, 7.2, 0.25, y0, H('#cdbb98'));
    ocho(6.4, 6.6, 0.45, y0 + 0.25, H('#e8dcc0'));
    const piso = y0 + 0.7;
    for (let k = 0; k < 8; k++) {
      const a = gira + (TAU * k) / 8, px = cx + 5.4 * Math.cos(a), pz = cz + 5.4 * Math.sin(a);
      poner(ko, cilindro(0.2, 0.25, 3.4, 6, H('#f4ead2')), px, piso, pz);
      E.caja(px - 0.3, piso, pz - 0.3, px + 0.3, piso + 0.18, pz + 0.3, H('#d8c8a8'));
      E.caja(px - 0.3, piso + 3.3, pz - 0.3, px + 0.3, piso + 3.5, pz + 0.3, H('#d8c8a8'));
    }
    ocho(6.4, 6.4, 0.4, piso + 3.4, H('#d6407f'));       // viga en rosa mexicano
    ocho(0.35, 6.9, 2.8, piso + 3.8, C.tejas);            // techo
    poner(ko, esfera(0.45, 3, 6, H('#e9b824'), { suave: true }), cx, piso + 6.9, cz);
    poner(ko, cilindro(0.04, 0.06, 1.2, 5, H('#2f3237')), cx, piso + 7.1, cz);
    E.extras.push(...ko);
    cajas.push({ x0: cx - 6.5, z0: cz - 6.5, x1: cx + 6.5, z1: cz + 6.5 });
    // bancas junto a los caminos y faroles
    const bancas = [[9.5, 3.0, 0], [-9.5, 3.0, 0], [9.5, -3.0, Math.PI], [-9.5, -3.0, Math.PI], [3.0, 9.5, Math.PI / 2], [3.0, -9.5, Math.PI / 2], [-3.0, 9.5, -Math.PI / 2], [-3.0, -9.5, -Math.PI / 2]];
    for (const [bx, bz, r] of bancas) {
      poner(D.extras, protoBanca, cx + bx, 0.22, cz + bz, r);
      const horizontal = Math.abs(Math.sin(r)) < 0.5;
      cajas.push(horizontal ? { x0: cx + bx - 1.05, z0: cz + bz - 0.35, x1: cx + bx + 1.05, z1: cz + bz + 0.35 } : { x0: cx + bx - 0.35, z0: cz + bz - 1.05, x1: cx + bx + 0.35, z1: cz + bz + 1.05 });
    }
    for (const [fx, fz] of [[-16, -2.9], [16, 2.9], [2.9, -16], [-2.9, 16]]) { poner(D.extras, protoFarol, cx + fx, 0.22, cz + fz); caja2(cx + fx, cz + fz, 0.3); lamparas.push([cx + fx, 3.92, cz + fz, 0.22]); }
    // dos puestos en la orilla de la plaza, junto a un jardín, con el frente hacia la calle (este y oeste), lejos de los topes y de los
    // caminos; la banqueta queda libre: la gente pasa por enfrente, bajo la orilla del toldo
    const puestos = pueblo ? [['mercado', 1], ['dulceria', -1]] : [['tacos', 1], ['dulceria', -1]];
    for (const [tipo, sx] of puestos) {
      const borde = sx > 0 ? lot.x1 + BANQ : lot.x0 - BANQ, xf = (sx > 0 ? lot.x1 : lot.x0) - sx * 0.1, zp = cz + sx * 12;
      cajas.push(dibujarPuesto(D, { x: xf, z: zp, rumbo: -sx * Math.PI / 2, tipo, y0: 0.2, detalle: nivel }));
      ocupados.push([borde - sx * 1.5, zp, 4.0]); // sin árbol ni poste enfrente del puesto
      if (tipo === 'dulceria') { // ni encima de sus maquinitas (van a un lado del mostrador)
        const r = -sx * Math.PI / 2, ub = [-Math.sin(r), -Math.cos(r)], ua = [ub[1], -ub[0]], a = (MAQUINITAS_A[0] + MAQUINITAS_A[MAQUINITAS_A.length - 1]) / 2;
        ocupados.push([xf + ua[0] * a - ub[0] * 0.6, zp + ua[1] * a - ub[1] * 0.6, (MAQUINITAS_A[MAQUINITAS_A.length - 1] - MAQUINITAS_A[0]) / 2 + 0.9]);
      }
      paradas.push({ id: `${tipo}-plaza`, tipo, x: borde + sx * 2.2, z: zp, rumbo: -sx * Math.PI / 2, ...(tipo === 'dulceria' ? { mostrador: { x: xf, z: zp } } : {}) });
    }
  }

  /** El templo de dos torres frente a la plaza (su fachada mira al sur, hacia la plaza). */
  let templo = null;
  function construirTemplo(lot) {
    const cx = (lot.x0 + lot.x1) / 2, zf = lot.z1 - 7; // fachada
    const x0 = cx - 13, x1 = cx + 13, zi = zf - 32;
    const cal = H('#eadcc3'), ocre = H('#c79b5a'), oscuro = H('#2a2623'), madera = H('#5a3a22');
    // atrio empedrado
    S.caja(lot.x0, H_BANQ, lot.z0, lot.x1, 0.2, lot.z1, C.piedra);
    // cuerpo principal (nave) y torres
    E.caja(cx - 9.5, 0, zi, cx + 9.5, 11, zf, cal);
    const F = marco('s', x0, zi, x1, zf); // a de 0 a 26 de oeste a este; b hacia el sur
    // torres
    for (const ta of [0, 19.8]) {
      cajaL(E, F, ta, 0, -6.5, ta + 6.2, 17, 0.4, cal);
      cajaL(E, F, ta + 0.5, 17, -6.0, ta + 5.7, 22, 0.1, cal);
      cajaL(E, F, ta + 0.05, 22, -6.4, ta + 6.15, 22.55, 0.45, ocre);
      cajaL(E, F, ta - 0.1, 16.8, -6.6, ta + 6.3, 17.1, 0.55, ocre);
      const tx = x0 + ta + 3.1, tz = zf - 3.0;
      poner(E.extras, cilindro(0, 3.95, 5.0, 4, C.tejas), tx, 22.55, tz, Math.PI / 4);
      E.caja(tx - 0.12, 27.5, tz - 0.12, tx + 0.12, 29.3, tz + 0.12, H('#3a3530'));
      E.caja(tx - 0.55, 28.4, tz - 0.1, tx + 0.55, 28.6, tz + 0.1, H('#3a3530'));
      // vanos del campanario en las cuatro caras
      const fr = [marco('s', x0 + ta + 0.5, zf - 6.0, x0 + ta + 5.7, zf + 0.1), marco('n', x0 + ta + 0.5, zf - 6.0, x0 + ta + 5.7, zf + 0.1), marco('o', x0 + ta + 0.5, zf - 6.0, x0 + ta + 5.7, zf + 0.1), marco('e', x0 + ta + 0.5, zf - 6.0, x0 + ta + 5.7, zf + 0.1)];
      for (const f of fr) {
        const m = f.w / 2;
        arcoL(E, f, m - 1.25, m + 1.25, 17.6, 20.4, 0.03, ocre);
        arcoL(E, f, m - 1.0, m + 1.0, 17.6, 20.4, 0.06, oscuro);
      }
      // ventanitas altas en la torre
      cuadL(E, F, ta + 2.6, 11.5, ta + 3.6, 14, 0.43, oscuro);
    }
    // fachada central entre las torres
    cajaL(E, F, 6.2, 10.8, 0, 19.8, 11.25, 0.35, ocre);
    E.poli([pt(F, 3.5, 11, 0.02), pt(F, 22.5, 11, 0.02), pt(F, 13, 16.2, 0.02)], [0, 0, 1], cal);
    E.poli([pt(F, 6.2, 11.25, 0.37), pt(F, 19.8, 11.25, 0.37), pt(F, 13, 15.6, 0.37)], [0, 0, 1], aclarar(cal, 0.2));
    arcoL(E, F, 11.0, 15.0, 0, 4.6, 0.05, ocre);                       // marco de la puerta
    arcoL(E, F, 11.4, 14.6, 0, 4.6, 0.09, madera);                     // puerta
    cuadL(E, F, 12.97, 0, 13.03, 4.6, 0.1, oscurecer(madera, 0.4));
    for (let k = 0; k < 3; k++) cajaL(E, F, 10.0 - k * 0.35, 0, 0, 16.0 + k * 0.35, 0.16 * (3 - k), 0.5 + k * 0.5, H('#cfc2a8')); // escalones
    for (const ac of [8.3, 17.7]) { arcoL(E, F, ac - 0.9, ac + 0.9, 4.4, 6.6, 0.05, ocre); arcoL(E, F, ac - 0.7, ac + 0.7, 4.4, 6.6, 0.08, oscuro); }
    discoL(E, F, 13, 9.2, 0.05, 1.6, 14, ocre);                        // rosetón
    discoL(E, F, 13, 9.2, 0.08, 1.3, 14, H('#27415f'));
    discoL(E, F, 13, 9.2, 0.1, 0.35, 8, H('#f1e4c8'));
    // techo a dos aguas de la nave
    const rz0 = zi, rz1 = zf;
    E.poli([[cx - 9.5, 11, rz1], [cx - 9.5, 11, rz0], [cx, 16.2, rz0], [cx, 16.2, rz1]], [-1, 1, 0], C.tejas);
    E.poli([[cx + 9.5, 11, rz0], [cx + 9.5, 11, rz1], [cx, 16.2, rz1], [cx, 16.2, rz0]], [1, 1, 0], oscurecer(C.tejas, 0.08));
    E.poli([[cx - 9.5, 11, rz0], [cx + 9.5, 11, rz0], [cx, 16.2, rz0]], [0, 0, -1], cal);
    // cúpula de talavera con linternilla
    const dz = zf - 17;
    poner(E.extras, cilindro(5.6, 5.8, 5.0, 12, cal), cx, 12.4, dz);
    poner(E.extras, cilindro(5.9, 5.9, 0.4, 12, ocre), cx, 17.2, dz);
    poner(E.extras, esfera(5.4, 5, 12, H('#2c6fb0'), { suave: true }), cx, 17.6, dz);
    poner(E.extras, cilindro(1.0, 1.15, 2.0, 8, cal), cx, 22.6, dz);
    poner(E.extras, esfera(0.9, 3, 8, H('#2c6fb0'), { suave: true }), cx, 24.8, dz);
    E.caja(cx - 0.12, 25.5, dz - 0.12, cx + 0.12, 27.4, dz + 0.12, H('#3a3530'));
    E.caja(cx - 0.6, 26.4, dz - 0.1, cx + 0.6, 26.6, dz + 0.1, H('#3a3530'));
    for (let k = 0; k < 6; k++) { // ventanas de la nave (por los costados)
      const wz = zi + 4 + k * 4.4;
      for (const nx of [-1, 1]) {
        const fr = marco(nx < 0 ? 'o' : 'e', cx - 9.5, zi, cx + 9.5, zf);
        const a = nx < 0 ? wz - zi : zf - wz;
        arcoL(E, fr, a - 0.55, a + 0.55, 4.5, 6.8, 0.03, oscuro);
      }
    }
    // bardas del convento y del atrio
    const adobe = H('#d9c3a1'), cap = H('#b5522f');
    const muro = (a0, b0, a1, b1, alto) => { E.caja(a0, 0, b0, a1, alto, b1, adobe); E.caja(a0 - 0.1, alto, b0 - 0.1, a1 + 0.1, alto + 0.18, b1 + 0.1, cap); cajas.push({ x0: Math.min(a0, a1), z0: Math.min(b0, b1), x1: Math.max(a0, a1), z1: Math.max(b0, b1) }); };
    muro(lot.x0, lot.z0, lot.x1, lot.z0 + 0.5, 2.6);             // fondo
    muro(lot.x0, lot.z0, lot.x0 + 0.5, lot.z1, 2.6);              // oeste
    muro(lot.x1 - 0.5, lot.z0, lot.x1, lot.z1, 2.6);              // este
    muro(lot.x0, lot.z1 - 0.5, cx - 6, lot.z1, 1.1);              // frente, a un lado del portón
    muro(cx + 6, lot.z1 - 0.5, lot.x1, lot.z1, 1.1);              // frente, al otro lado
    cajas.push({ x0: cx - 13, z0: zi, x1: cx + 13, z1: zf + 0.4 });
    for (const sx of [-1, 1]) for (const zz of [zf + 2.8, zf - 10, zf - 22]) { arbolEn(D.extras, cx + sx * 17, zz, 1.2); caja2(cx + sx * 17, zz, 0.4); }
    templo = { x0: lot.x0, z0: lot.z0, x1: lot.x1, z1: lot.z1, fachada: { x: cx, z: zf }, torres: [x0 + 3.1, x0 + 19.8 + 3.1] };
    paradas.push({ id: 'templo', tipo: 'templo', x: cx, z: lot.z1 + BANQ + 2.5, rumbo: Math.PI }); // en la calle, frente al portón
  }

  // Manzanas: banqueta, árboles, edificios.
  let lotePlaza = null, loteTemplo = null;
  for (let ix = 0; ix < N; ix++) {
    for (let iz = 0; iz < N; iz++) {
      const r = bloqueRect(ix, iz), lot = { x0: r.x0 + BANQ, z0: r.z0 + BANQ, x1: r.x1 - BANQ, z1: r.z1 - BANQ };
      S.caja(r.x0, 0, r.z0, r.x1, H_BANQ, r.z1, coloresAcera[(ix + iz) % 3]);
      banquetas.push({ x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, lote: lot, plaza: ix === c0 && iz === c0, templo: ix === c0 && iz === c0 - 1 });
      if (ix === c0 && iz === c0) { lotePlaza = lot; plaza(lot); } else if (ix === c0 && iz === c0 - 1) { loteTemplo = lot; construirTemplo(lot); } else manzanaConCasas(lot);
      // árboles y postes de la banqueta (a 1,5 m del borde), saltando lo que ya ocupa el lugar
      const lados = [
        { d: [0, -1], x0: r.x0, z0: r.z0 + 1.5, x1: r.x1, z1: r.z0 + 1.5 }, { d: [0, 1], x0: r.x0, z0: r.z1 - 1.5, x1: r.x1, z1: r.z1 - 1.5 },
        { d: [-1, 0], x0: r.x0 + 1.5, z0: r.z0, x1: r.x0 + 1.5, z1: r.z1 }, { d: [1, 0], x0: r.x1 - 1.5, z0: r.z0, x1: r.x1 - 1.5, z1: r.z1 },
      ];
      for (const l of lados) {
        const largo = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), nT = Math.max(2, Math.floor((largo - 18) / (nivel >= 0 ? 12 : 18)) + 1), paso = (largo - 18) / (nT - 1);
        const ux = (l.x1 - l.x0) / largo, uz = (l.z1 - l.z0) / largo;
        for (let k = 0; k < nT; k++) {
          const t = 9 + k * paso, x = l.x0 + ux * t, z = l.z0 + uz * t;
          if (libre(x, z, 0.8)) { arbolEn(D.extras, x, z); arbolesAcera.push([x, z]); caja2(x, z, 0.35); ocupados.push([x, z, 1.2]); }
          if (k < nT - 1) {
            const tx = l.x0 + ux * (t + paso / 2), tz = l.z0 + uz * (t + paso / 2);
            if (libre(tx, tz, 0.8)) {
              const ry = rumboDe(l.d[0], l.d[1]);
              poner(D.extras, pueblo ? protoFarol : protoPoste, tx, 0, tz, ry); caja2(tx, tz, 0.3); ocupados.push([tx, tz, 1.0]);
              lamparas.push(pueblo ? [tx, 3.7, tz, 0] : [...m4.transformarPunto(m4.componer({ t: [tx, 0, tz], ry }), [0, 5.88, -1.6]), 0]);
            }
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------------------------- banquetas de afuera de la avenida
  const bo = coloresAcera[0];
  S.caja(ext.x0, 0, ext.z0, ext.x1, H_BANQ, ext.z0 + BANQ, bo);
  S.caja(ext.x0, 0, ext.z1 - BANQ, ext.x1, H_BANQ, ext.z1, bo);
  S.caja(ext.x0, 0, ext.z0 + BANQ, ext.x0 + BANQ, H_BANQ, ext.z1 - BANQ, bo);
  S.caja(ext.x1 - BANQ, 0, ext.z0 + BANQ, ext.x1, H_BANQ, ext.z1 - BANQ, bo);
  for (const l of [
    { x0: ext.x0 + 14, z0: ext.z0 + 1.5, x1: ext.x1 - 14, z1: ext.z0 + 1.5 }, { x0: ext.x0 + 14, z0: ext.z1 - 1.5, x1: ext.x1 - 14, z1: ext.z1 - 1.5 },
    { x0: ext.x0 + 1.5, z0: ext.z0 + 14, x1: ext.x0 + 1.5, z1: ext.z1 - 14 }, { x0: ext.x1 - 1.5, z0: ext.z0 + 14, x1: ext.x1 - 1.5, z1: ext.z1 - 14 },
  ]) {
    const largo = Math.hypot(l.x1 - l.x0, l.z1 - l.z0), ux = (l.x1 - l.x0) / largo, uz = (l.z1 - l.z0) / largo;
    for (let t = 0; t <= largo; t += 15) {
      const x = l.x0 + ux * t, z = l.z0 + uz * t;
      if (libre(x, z, 0.8)) { arbolEn(D.extras, x, z); caja2(x, z, 0.35); ocupados.push([x, z, 1.2]); }
    }
  }

  // ---------------------------------------------------------------------------------- semáforos (mástiles) y señales (postes con placa)
  const protoPosteSem = cilindro(0.1, 0.14, 6.0, 6, H('#3d4147'));
  for (const m of mastiles) {
    poner(D.extras, protoPosteSem, m.poste[0], 0, m.poste[1]);
    caja2(m.poste[0], m.poste[1], 0.3);
    const y = 5.9;
    D.caja(Math.min(m.poste[0], m.cab[0]) - 0.07, y - 0.07, Math.min(m.poste[1], m.cab[1]) - 0.07, Math.max(m.poste[0], m.cab[0]) + 0.07, y + 0.07, Math.max(m.poste[1], m.cab[1]) + 0.07, H('#3d4147'));
    // caja del semáforo con visera; los focos apagados se ven de su color oscuro (rojo, ámbar, verde) y la escena enciende el que toca en `focos`
    D.caja(m.cab[0] - 0.32, 4.05, m.cab[1] - 0.32, m.cab[0] + 0.32, 5.9, m.cab[1] + 0.32, C.negro);
    for (const [fy, apagado] of [[5.5, '#4a1712'], [5.0, '#4a3a10'], [4.5, '#103d24']]) {
      D.disco(m.cab[0] + m.out[0] * 0.325, fy, m.cab[1] + m.out[1] * 0.325, m.out[0], m.out[1], 0.23, 10, 0, H(apagado));
      D.caja(m.cab[0] + m.out[0] * 0.32 - (m.out[1] ? 0.26 : 0.0), fy + 0.21, m.cab[1] + m.out[1] * 0.32 - (m.out[0] ? 0.26 : 0.0), m.cab[0] + m.out[0] * 0.52 + (m.out[1] ? 0.26 : 0.0), fy + 0.25, m.cab[1] + m.out[1] * 0.52 + (m.out[0] ? 0.26 : 0.0), C.negro); // visera
    }
  }
  // Placas de las señales: octágono rojo (ALTO), círculo blanco con aro rojo (velocidad), rombo amarillo (tope).
  for (const s of senales) {
    if (s.tipo === 'semaforo') continue;
    const nx = -Math.sin(s.rumbo), nz = -Math.cos(s.rumbo);
    D.caja(s.x - 0.04, 0, s.z - 0.04, s.x + 0.04, 2.6, s.z + 0.04, H('#8c9096'));
    const px = s.x + nx * 0.06, pz = s.z + nz * 0.06, py = 2.25;
    if (s.tipo === 'alto') {
      D.disco(px, py, pz, nx, nz, 0.46, 8, Math.PI / 8, H('#c0392b'));
      D.disco(px + nx * 0.005, py, pz + nz * 0.005, nx, nz, 0.4, 8, Math.PI / 8, C.blanco);
      D.disco(px + nx * 0.01, py, pz + nz * 0.01, nx, nz, 0.35, 8, Math.PI / 8, H('#c0392b'));
      D.poli([[px - nz * 0.22 + nx * 0.015, py + 0.05, pz + nx * 0.22 + nz * 0.015], [px + nz * 0.22 + nx * 0.015, py + 0.05, pz - nx * 0.22 + nz * 0.015], [px + nz * 0.22 + nx * 0.015, py - 0.05, pz - nx * 0.22 + nz * 0.015], [px - nz * 0.22 + nx * 0.015, py - 0.05, pz + nx * 0.22 + nz * 0.015]], [nx, 0, nz], C.blanco);
    } else if (s.tipo === 'velocidad') {
      D.disco(px, py, pz, nx, nz, 0.42, 16, 0, H('#c0392b'));
      D.disco(px + nx * 0.005, py, pz + nz * 0.005, nx, nz, 0.32, 16, 0, C.blanco);
      // dos rayas negras simulan las cifras (sin texto: el dibujo basta)
      for (const o of [-0.1, 0.1]) D.poli([[px + (-nz) * (o - 0.035) + nx * 0.012, py + 0.14, pz + nx * (o - 0.035) + nz * 0.012], [px + (-nz) * (o + 0.035) + nx * 0.012, py + 0.14, pz + nx * (o + 0.035) + nz * 0.012], [px + (-nz) * (o + 0.035) + nx * 0.012, py - 0.14, pz + nx * (o + 0.035) + nz * 0.012], [px + (-nz) * (o - 0.035) + nx * 0.012, py - 0.14, pz + nx * (o - 0.035) + nz * 0.012]], [nx, 0, nz], C.negro);
    } else if (s.tipo === 'tope') {
      D.disco(px, py, pz, nx, nz, 0.6, 4, 0, C.negro);
      D.disco(px + nx * 0.005, py, pz + nz * 0.005, nx, nz, 0.52, 4, 0, C.amarillo);
      D.disco(px + nx * 0.01, py - 0.05, pz + nz * 0.01, nx, nz, 0.18, 8, 0, C.negro);
    }
  }

  // ---------------------------------------------------------------------------------- pueblo: papel picado sobre las calles
  if (pueblo) {
    const PAPEL = ['#d6407f', '#e9c46a', '#2f8f4e', '#4f78b3', '#e07a5f', '#8fb8a9', '#c9a0dc', '#f4a261'].map(H);
    /** Una tira de papel picado de (x0,z0) a (x1,z1) a la altura y, con su panza; las banderitas se ven por los dos lados. */
    const tira = (x0, z0, x1, z1, y) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.floor(L / 0.65)), ux = (x1 - x0) / L, uz = (z1 - z0) / L, nx = -uz, nz = ux;
      const p = (t) => [x0 + (x1 - x0) * t, y - 0.8 * Math.sin(Math.PI * t), z0 + (z1 - z0) * t];
      for (let k = 0; k < n; k++) {
        const a = p(k / n), b = p((k + 1) / n), c = PAPEL[Math.floor(rng() * PAPEL.length)];
        const cuerda = [a, [a[0], a[1] + 0.04, a[2]], [b[0], b[1] + 0.04, b[2]], b];
        D.poli(cuerda, [nx, 0, nz], C.blanco); D.poli(cuerda, [-nx, 0, -nz], C.blanco);
        const m = p((k + 0.5) / n), w = (L / n) * 0.42, alto = 0.5 + 0.1 * rng();
        const ban = [[m[0] - ux * w, m[1], m[2] - uz * w], [m[0] + ux * w, m[1], m[2] + uz * w], [m[0] + ux * w, m[1] - alto, m[2] + uz * w], [m[0] - ux * w, m[1] - alto, m[2] - uz * w]];
        D.poli(ban, [nx, 0, nz], c); D.poli(ban, [-nx, 0, -nz], c);
      }
    };
    const orilla = HW_CALLE + BANQ - 0.3; // de fachada a fachada
    for (let i = 1; i < N; i++) for (let j = 0; j < N; j++) for (const f of [0.33, 0.67]) { const z = zs[j] + (zs[j + 1] - zs[j]) * f; tira(xs[i] - orilla, z, xs[i] + orilla, z, 6.4); }
    for (let j = 1; j < N; j++) for (let i = 0; i < N; i++) for (const f of [0.33, 0.67]) { const x = xs[i] + (xs[i + 1] - xs[i]) * f; tira(x, zs[j] - orilla, x, zs[j] + orilla, 6.4); }
  }

  // ---------------------------------------------------------------------------------- orilla del mundo: cerca baja
  {
    const m = 0.6, cerca = H('#8a6a48');
    const lados = [[limites.x0 + m, limites.z0 + m, limites.x1 - m, limites.z0 + m], [limites.x0 + m, limites.z1 - m, limites.x1 - m, limites.z1 - m], [limites.x0 + m, limites.z0 + m, limites.x0 + m, limites.z1 - m], [limites.x1 - m, limites.z0 + m, limites.x1 - m, limites.z1 - m]];
    for (const [ax, az, bx, bz] of lados) {
      const largo = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / largo, uz = (bz - az) / largo;
      for (const y of [0.45, 0.9]) D.caja(Math.min(ax, bx) - 0.05, y, Math.min(az, bz) - 0.05, Math.max(ax, bx) + 0.05, y + 0.08, Math.max(az, bz) + 0.05, cerca);
      for (let t = 0; t <= largo; t += 8) { const x = ax + ux * t, z = az + uz * t; D.caja(x - 0.1, 0, z - 0.1, x + 0.1, 1.1, z + 0.1, oscurecer(cerca, 0.15)); }
    }
  }

  // ---------------------------------------------------------------------------------- pasto, cerros y árboles lejanos
  {
    const medio = Math.max(limites.x1 - limites.x0, limites.z1 - limites.z0) / 2;
    const mx = (limites.x0 + limites.x1) / 2, mz = (limites.z0 + limites.z1) / 2;
    const pastos = [H('#8aa65b'), H('#7d9c58'), H('#a3ad62'), H('#93a860'), H('#b8a45e')];
    const grande = medio + 1400;
    S.suelo(mx - grande, mz - grande, mx + grande, mz + grande, -0.25, mezcla(pastos[1], H('#9fb7c9'), 0.25));
    const teja = 40, n = Math.ceil((medio + 240) / teja);
    for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) S.suelo(mx + i * teja, mz + j * teja, mx + (i + 1) * teja, mz + (j + 1) * teja, -0.12, variar(pastos[Math.floor(rng() * 4)], rng, 0.03));
    const rb = (a) => medio / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); // distancia a la orilla en esa dirección
    const verdes = [H('#7c9a58'), H('#8a9e5c'), H('#9a9a5a'), H('#6f8f55'), H('#a08f58')];
    for (let k = 0; k < 24; k++) { // cerros cercanos y bajos
      const a = (TAU * k) / 24 + (rng() - 0.5) * 0.18, rad = 55 + rng() * 60, alto = (pueblo ? 40 : 14) + rng() * (pueblo ? 45 : 26), d = rb(a) + rad + 30 + rng() * 80;
      S.extras.push(transformar(montana(rad, alto, verdes[Math.floor(rng() * verdes.length)], { lados: 12, anillos: 4, semilla: sem * 31 + k }), m4.componer({ t: [mx + Math.cos(a) * d, -0.1, mz + Math.sin(a) * d], ry: rng() * TAU })));
    }
    const lejos = [H('#7f93a8'), H('#8aa0b2'), H('#76899f')];
    for (let k = 0; k < 14; k++) { // montañas lejanas azuladas
      const a = (TAU * k) / 14 + (rng() - 0.5) * 0.3, rad = 150 + rng() * 120, alto = 55 + rng() * 60, d = rb(a) + rad + 380 + rng() * 260;
      S.extras.push(transformar(montana(rad, alto, lejos[Math.floor(rng() * lejos.length)], { lados: 12, anillos: 4, semilla: sem * 17 + k }), m4.componer({ t: [mx + Math.cos(a) * d, -0.1, mz + Math.sin(a) * d], ry: rng() * TAU })));
    }
    for (let k = 0; k < (nivel >= 0 ? 70 : 20); k++) { // árboles de fondo, fuera de la orilla (no se alcanzan)
      const a = rng() * TAU, d = rb(a) + 12 + rng() * 150;
      arbolEn(D.extras, mx + Math.cos(a) * d, mz + Math.sin(a) * d, 1.5);
    }
  }

  // ---------------------------------------------------------------------------------- zonas, salida, resultado
  zonas.push({ x0: limites.x0, z0: limites.z0, x1: limites.x1, z1: Z0 + HW_AV, limite: VEL_AV });
  zonas.push({ x0: limites.x0, z0: Z1 - HW_AV, x1: limites.x1, z1: limites.z1, limite: VEL_AV });
  zonas.push({ x0: limites.x0, z0: Z0 + HW_AV, x1: X0 + HW_AV, z1: Z1 - HW_AV, limite: VEL_AV });
  zonas.push({ x0: X1 - HW_AV, z0: Z0 + HW_AV, x1: limites.x1, z1: Z1 - HW_AV, limite: VEL_AV });
  zonas.push({ x0: X0 + HW_AV, z0: Z0 + HW_AV, x1: X1 - HW_AV, z1: Z1 - HW_AV, limite: VEL_CALLE });
  // Sale en el carril de afuera de la avenida del sur, rumbo al este (a la derecha de quien va al este queda el sur).
  const salida = { x: (xs[0] + xs[1]) / 2, z: Z1 + HW_AV - 1.75, rumbo: -Math.PI / 2 };

  return {
    semilla: sem, bloques: N, estilo: pueblo ? 'pueblo' : 'ciudad',
    limites, salida, limite: VEL_CALLE, limiteAvenida: VEL_AV, zonas, calles, cruces, lineasAlto, senales, topes, cajas, focos, banquetas, paradas, lamparas,
    plaza: { x: pcx, z: pcz, lote: lotePlaza }, templo, loteTemplo,
    mallas: { suelo: S.todo(), calles: K.todo(), edificios: E.todo(), detalles: D.todo() },
  };
}
