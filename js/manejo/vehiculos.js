// Vehículos de «Manejar por México» (SPEC-manejo §4.4): un carro deportivo y una moto de pista (y, para el tránsito de la carretera, un sedán y una camioneta; y, para el mar, una lancha y una moto acuática), ORIGINALES (nada de marcas, logotipos ni
// formas copiadas de un carro o una moto de verdad), armados con primitivas y color por vértice con sombreado plano.
//
// Lógica PURA (sin DOM ni WebGL). Los modelos miran a −z, el origen está en el suelo al centro (1 unidad = 1 metro, +y arriba, +x a la
// derecha de quien mira hacia adelante). La escena los dibuja con m4.componer({ t, ry: rumbo }) y gira cada rueda alrededor de x.
//
//   mallaVehiculo(tipo, { color }) → { cuerpo, rueda, ruedas: [{x, y, z, delantera, lado}], piloto?, ojo: [x, y, z], largo, ancho, alto, agua }
//   · Agua (SPEC-manejo-mar-en-vivo §3): 'lancha' y 'motoagua' dan `{ cuerpo, rueda: null, ruedas: [], piloto, estela, ojo, largo, ancho, alto,
//     agua: true }`. El origen queda en la línea de flotación, al centro, mirando a −z; el `color` pinta el casco y la franja. `piloto` es una
//     persona sentada con chaleco salvavidas naranja (gorra en la lancha, casco ligero en la moto). `estela`: malla plana (y = 0,03) de espuma en V
//     que nace en la popa (z ≥ 0) y mide 1 de largo en +z y 1 de ancho total: la escena la escala con la velocidad. Los de tierra traen `agua: false`.
//   · `cuerpo`: todo lo que no gira ni es el piloto (carrocería, vidrios, faros, calaveras, alerón, tablero y volante, o en la moto el
//     carenado, el tanque, el asiento, el manubrio, las horquillas y el escape).
//   · `rueda`: UNA malla (llanta oscura + rin claro con cinco rayos oscuros para que se note que gira), centrada en su eje, que va a
//     lo largo de x; la escena la dibuja en cada `ruedas[i]`. Es simétrica de izquierda a derecha, así que `lado` solo dice de qué lado va
//     (-1 izquierda, 1 derecha); la moto tiene las dos ruedas en el centro y las marca con lado 1.
//   · `piloto` (solo la moto): sentado y agachado, con casco de visor oscuro, chamarra y guantes; malla aparte porque la escena lo ladea
//     junto con la moto.
//   · `ojo`: el punto de vista de primera persona (la cabeza de quien maneja), dentro de la caja del vehículo.
import { color, cilindro, esfera, toro, unir, transformar } from '../camino/mallas.js';
import { m4 } from '../camino/mates.js';

const H = color.hex, aclarar = color.aclarar, oscurecer = color.oscurecer;
const TAU = Math.PI * 2;
const c01 = (x) => (x > 0 ? (x < 1 ? x : 1) : 0);

// ------------------------------------------------------------------------------------------------ constructor de mallas
/** Acumula caras planas (cada una con su normal) y las pasa a arreglos tipados con el formato de mallas.js. */
class Cons {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.n = 0; }
  _v(p, n, c) {
    this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(c01(c[0]), c01(c[1]), c01(c[2]));
    return this.n++;
  }
  /** Polígono convexo plano; `hint` = hacia dónde mira (se corrige el giro si hace falta). */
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
  /** Caja alineada a los ejes con las seis caras. */
  caja(x0, y0, z0, x1, y1, z1, c) {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (y0 > y1) [y0, y1] = [y1, y0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    const q = (a, b, d, e, h) => this.poli([a, b, d, e], h, c);
    q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0]);
    q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1]);
    q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1]);
    q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0]);
    q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0]);
    q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0]);
  }
  /** Caja orientada: centro, tres ejes unitarios perpendiculares y las semi-medidas a lo largo de cada uno. */
  cajaO(c, ex, ey, ez, hx, hy, hz, col) {
    const P = (sx, sy, sz) => [c[0] + ex[0] * hx * sx + ey[0] * hy * sy + ez[0] * hz * sz, c[1] + ex[1] * hx * sx + ey[1] * hy * sy + ez[1] * hz * sz, c[2] + ex[2] * hx * sx + ey[2] * hy * sy + ez[2] * hz * sz];
    for (const s of [-1, 1]) {
      this.poli([P(s, -1, -1), P(s, 1, -1), P(s, 1, 1), P(s, -1, 1)], ex.map((v) => v * s), col);
      this.poli([P(-1, s, -1), P(1, s, -1), P(1, s, 1), P(-1, s, 1)], ey.map((v) => v * s), col);
      this.poli([P(-1, -1, s), P(1, -1, s), P(1, 1, s), P(-1, 1, s)], ez.map((v) => v * s), col);
    }
  }
  /** Barra de sección cuadrada de `a` a `b` con `g` de grueso. */
  barra(a, b, g, col) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]);
    if (!(l > 1e-6)) return;
    const ey = d.map((v) => v / l), arriba = Math.abs(ey[1]) > 0.95 ? [1, 0, 0] : [0, 1, 0];
    let ex = [arriba[1] * ey[2] - arriba[2] * ey[1], arriba[2] * ey[0] - arriba[0] * ey[2], arriba[0] * ey[1] - arriba[1] * ey[0]];
    const le = Math.hypot(ex[0], ex[1], ex[2]); ex = ex.map((v) => v / le);
    const ez = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
    this.cajaO([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], ex, ey, ez, g / 2, l / 2, g / 2, col);
  }
  /**
   * Cuerpo «loft»: secciones trapezoidales a lo largo de z. Cada sección { z, wb, wt, yb, yt }: semiancho abajo (wb) y arriba (wt), y de
   * abajo (yb) y de arriba (yt). Lleva los dos costados, el techo y las dos tapas; el fondo no se dibuja.
   */
  loft(est, col) {
    for (let k = 0; k < est.length - 1; k++) {
      const a = est[k], b = est[k + 1];
      this.poli([[-a.wt, a.yt, a.z], [a.wt, a.yt, a.z], [b.wt, b.yt, b.z], [-b.wt, b.yt, b.z]], [0, 1, 0], col);
      this.poli([[a.wb, a.yb, a.z], [a.wt, a.yt, a.z], [b.wt, b.yt, b.z], [b.wb, b.yb, b.z]], [1, 0, 0], col);
      this.poli([[-a.wb, a.yb, a.z], [-a.wt, a.yt, a.z], [-b.wt, b.yt, b.z], [-b.wb, b.yb, b.z]], [-1, 0, 0], col);
    }
    const f = est[0], u = est[est.length - 1];
    this.poli([[-f.wb, f.yb, f.z], [f.wb, f.yb, f.z], [f.wt, f.yt, f.z], [-f.wt, f.yt, f.z]], [0, 0, -1], col);
    this.poli([[-u.wb, u.yb, u.z], [u.wb, u.yb, u.z], [u.wt, u.yt, u.z], [-u.wt, u.yt, u.z]], [0, 0, 1], col);
  }
  malla() {
    const n = this.n;
    return {
      pos: Float32Array.from(this.pos), nor: Float32Array.from(this.nor), col: Float32Array.from(this.col),
      idx: n <= 65535 ? Uint16Array.from(this.idx) : Uint32Array.from(this.idx),
    };
  }
}

// ------------------------------------------------------------------------------------------------ ayudas de forma
/** Interpola una sección del loft a la profundidad z (para poner vidrios sobre la superficie). */
function seccionEn(est, z) {
  for (let k = 0; k < est.length - 1; k++) {
    const a = est[k], b = est[k + 1];
    if (z >= a.z - 1e-9 && z <= b.z + 1e-9) {
      const t = (z - a.z) / (b.z - a.z || 1), l = (p, q) => p + (q - p) * t;
      return { wb: l(a.wb, b.wb), wt: l(a.wt, b.wt), yb: l(a.yb, b.yb), yt: l(a.yt, b.yt) };
    }
  }
  return est[0];
}
/** Punto del costado derecho (s = 1) o izquierdo (s = −1) a la profundidad z y fracción t (0 abajo, 1 arriba), sacado `fuera` hacia afuera. */
function costado(est, s, z, t, fuera = 0.012) {
  const q = seccionEn(est, z);
  return [s * (q.wb + (q.wt - q.wb) * t + fuera), q.yb + (q.yt - q.yb) * t, z];
}
/** Rueda: llanta oscura, rin claro, cubo y cinco rayos (con ellos se ve girar). Centrada en el origen, eje a lo largo de x. */
function construirRueda(radio, ancho, rin) {
  const acostar = (m, largo) => transformar(transformar(m, m4.componer({ t: [0, -largo / 2, 0] })), m4.componer({ rz: Math.PI / 2 })); // centra el cilindro y lo pone con el eje en x
  const llanta = acostar(cilindro(radio, radio, ancho, 14, H('#1c1d20')), ancho);
  const aro = acostar(cilindro(rin, rin, ancho * 1.06, 10, H('#cfd4da')), ancho * 1.06);
  const cubo = acostar(cilindro(rin * 0.3, rin * 0.3, ancho * 1.16, 6, H('#3b3f46')), ancho * 1.16);
  const r = new Cons(), mitad = (ancho * 1.06 + 0.02) / 2;
  for (let k = 0; k < 5; k++) {
    const a = (TAU * k) / 5, ey = [0, Math.cos(a), Math.sin(a)], ez = [0, -Math.sin(a), Math.cos(a)], d = (rin + rin * 0.28) / 2;
    r.cajaO([0, ey[1] * d, ey[2] * d], [1, 0, 0], ey, ez, mitad, (rin * 0.96 - rin * 0.28) / 2, rin * 0.11, H('#2b2f36'));
  }
  return unir([llanta, aro, cubo, r.malla()]);
}

// ------------------------------------------------------------------------------------------------ carro deportivo
function deportivo(base) {
  const b = new Cons();
  const cuerpoC = base, oscuro = H('#1a1c20'), vidrio = H('#17222e'), techoC = oscurecer(base, 0.06);
  // Casco: cofre largo y bajo, cintura alta atrás.
  const casco = [
    { z: -2.2, wb: 0.70, wt: 0.62, yb: 0.32, yt: 0.52 },
    { z: -1.95, wb: 0.90, wt: 0.82, yb: 0.22, yt: 0.62 },
    { z: -1.2, wb: 0.93, wt: 0.86, yb: 0.2, yt: 0.74 },
    { z: -0.2, wb: 0.93, wt: 0.88, yb: 0.2, yt: 0.82 },
    { z: 0.9, wb: 0.93, wt: 0.89, yb: 0.2, yt: 0.86 },
    { z: 1.7, wb: 0.91, wt: 0.86, yb: 0.22, yt: 0.9 },
    { z: 2.15, wb: 0.84, wt: 0.74, yb: 0.3, yt: 0.84 },
    { z: 2.2, wb: 0.8, wt: 0.7, yb: 0.32, yt: 0.8 },
  ];
  b.loft(casco, cuerpoC);
  // Cabina: parabrisas inclinado, techo corto y vidrio trasero.
  const cabina = [
    { z: -0.62, wb: 0.80, wt: 0.78, yb: 0.8, yt: 0.81 },
    { z: 0.28, wb: 0.76, wt: 0.62, yb: 0.8, yt: 1.16 },
    { z: 0.95, wb: 0.76, wt: 0.62, yb: 0.8, yt: 1.16 },
    { z: 1.62, wb: 0.82, wt: 0.74, yb: 0.8, yt: 0.9 },
  ];
  b.loft(cabina, techoC);
  // Vidrios pegados a la cabina (el marco de carrocería queda alrededor: así salen los pilares).
  const parabrisas = (z0, z1) => { const A = seccionEn(cabina, z0), B = seccionEn(cabina, z1); b.poli([[-(A.wt - 0.06), A.yt + 0.012, z0], [A.wt - 0.06, A.yt + 0.012, z0], [B.wt - 0.06, B.yt + 0.012, z1], [-(B.wt - 0.06), B.yt + 0.012, z1]], [0, 1, -0.3], vidrio); };
  parabrisas(-0.5, 0.2);   // parabrisas
  parabrisas(1.0, 1.5);    // vidrio trasero
  for (const s of [-1, 1]) {
    b.poli([costado(cabina, s, 0.34, 0.14), costado(cabina, s, 0.86, 0.14), costado(cabina, s, 0.86, 0.88), costado(cabina, s, 0.34, 0.88)], [s, 0, 0], vidrio); // ventanilla
    b.poli([costado(cabina, s, 0.0, 0.14), costado(cabina, s, 0.26, 0.14), costado(cabina, s, 0.26, 0.88)], [s, 0, 0], vidrio);                                   // triángulo delantero
    b.poli([costado(cabina, s, 0.95, 0.14), costado(cabina, s, 1.3, 0.14), costado(cabina, s, 0.95, 0.7)], [s, 0, 0], vidrio);                                    // triángulo trasero
  }
  // Franja central en el cofre y la cajuela (en el color claro de la carrocería).
  const franja = aclarar(base, 0.8);
  for (const [z0, z1] of [[-2.1, -0.62], [1.62, 2.1]]) {
    const A = seccionEn(casco, z0), B = seccionEn(casco, z1);
    b.poli([[-0.09, A.yt + 0.01, z0], [0.09, A.yt + 0.01, z0], [0.09, B.yt + 0.01, z1], [-0.09, B.yt + 0.01, z1]], [0, 1, 0], franja);
  }
  // Frente: faros, parrilla y labio; atrás: calaveras, barra de luz, escapes, alerón.
  const faro = H('#fff4c8'), calavera = H('#d62a1c');
  for (const s of [-1, 1]) {
    b.caja(s * 0.34, 0.45, -2.23, s * 0.7, 0.57, -2.06, faro);
    b.caja(s * 0.46, 0.5, 2.11, s * 0.8, 0.66, 2.21, calavera);
    b.caja(s * 0.33, 0.24, 2.15, s * 0.47, 0.36, 2.24, H('#8e949c'));
  }
  b.caja(-0.3, 0.3, -2.23, 0.3, 0.42, -2.12, oscuro);
  b.caja(-0.82, 0.2, -2.24, 0.82, 0.27, -2.0, oscuro);
  b.caja(-0.44, 0.58, 2.12, 0.44, 0.63, 2.21, oscurecer(calavera, 0.35));
  b.caja(-0.84, 1.07, 1.85, 0.84, 1.13, 2.24, oscuro);            // ala
  for (const s of [-1, 1]) b.caja(s * 0.55 - 0.03, 0.88, 1.95, s * 0.55 + 0.03, 1.07, 2.12, oscuro);
  for (const s of [-1, 1]) b.caja(s * 0.36 - 0.14, 0.78, -1.3, s * 0.36 + 0.14, 0.84, -0.9, oscuro); // tomas de aire en el cofre
  // Huecos de las ruedas (rectángulos oscuros detrás de la llanta, a cada lado).
  for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) b.poli([[s * 0.955, 0.2, z - 0.4], [s * 0.955, 0.2, z + 0.4], [s * 0.955, 0.7, z + 0.4], [s * 0.955, 0.7, z - 0.4]], [s, 0, 0], oscuro);
  // Rayas de las puertas.
  for (const s of [-1, 1]) for (const z of [-0.12, 0.98]) b.poli([[s * 0.958, 0.3, z - 0.015], [s * 0.958, 0.3, z + 0.015], [s * 0.958, 0.72, z + 0.015], [s * 0.958, 0.72, z - 0.015]], [s, 0, 0], oscuro);
  // Interior: tablero, asientos y volante (para la vista de primera persona).
  const gris = H('#2b2d33');
  b.caja(-0.86, 0.6, -0.64, 0.86, 0.84, -0.34, gris);                       // tablero
  b.caja(-0.55, 0.84, -0.62, -0.2, 0.94, -0.46, H('#12141a'));              // tablero de instrumentos
  for (const s of [-1, 1]) {
    b.caja(s * 0.42 - 0.3, 0.3, 0.12, s * 0.42 + 0.3, 0.45, 0.74, gris);   // cojín
    b.caja(s * 0.42 - 0.3, 0.45, 0.66, s * 0.42 + 0.3, 0.98, 0.8, gris);   // respaldo
  }
  b.caja(-0.1, 0.3, -0.3, 0.1, 0.6, 0.7, H('#1f2126'));                     // consola
  const volante = transformar(toro(0.15, 0.022, 6, 14, H('#15161a')), m4.componer({ t: [-0.42, 0.8, -0.24], rx: 1.2 }));
  return { malla: unir([b.malla(), volante]), ojo: [-0.42, 1.07, 0.32], largo: 4.4, ancho: 1.9, alto: 1.2 };
}

// ------------------------------------------------------------------------------------------------ moto de pista
function moto(base) {
  const b = new Cons();
  const carena = base, acento = aclarar(base, 0.28), oscuro = H('#1a1c20'), motor = H('#3a3d44'), plata = H('#9aa0a8'), vidrio = H('#1b2a3a');
  // Carenado delantero, tanque y cola.
  b.loft([
    { z: -1.0, wb: 0.06, wt: 0.05, yb: 0.52, yt: 0.66 },
    { z: -0.8, wb: 0.15, wt: 0.13, yb: 0.46, yt: 0.92 },
    { z: -0.45, wb: 0.22, wt: 0.17, yb: 0.42, yt: 1.0 },
    { z: -0.15, wb: 0.2, wt: 0.15, yb: 0.42, yt: 0.92 },
  ], carena);
  b.loft([
    { z: -0.38, wb: 0.17, wt: 0.12, yb: 0.72, yt: 0.99 },
    { z: -0.05, wb: 0.19, wt: 0.14, yb: 0.7, yt: 1.02 },
    { z: 0.25, wb: 0.17, wt: 0.12, yb: 0.7, yt: 0.93 },
  ], acento);
  b.loft([
    { z: 0.55, wb: 0.14, wt: 0.12, yb: 0.72, yt: 0.9 },
    { z: 1.0, wb: 0.09, wt: 0.07, yb: 0.8, yt: 0.96 },
  ], carena);
  b.loft([{ z: -0.64, wb: 0.1, wt: 0.08, yb: 0.92, yt: 0.95 }, { z: -0.42, wb: 0.09, wt: 0.05, yb: 0.95, yt: 1.14 }], vidrio); // parabrisas
  b.caja(-0.14, 0.78, 0.2, 0.14, 0.87, 0.78, H('#25272c'));          // asiento
  b.caja(-0.07, 0.7, -1.04, 0.07, 0.8, -0.96, H('#fff4c8'));         // faro
  b.caja(-0.07, 0.8, 0.99, 0.07, 0.9, 1.05, H('#d62a1c'));           // luz trasera
  // Motor, escape, pedales y cadena.
  b.caja(-0.15, 0.22, -0.3, 0.15, 0.62, 0.4, motor);
  b.caja(-0.12, 0.5, -0.38, 0.12, 0.72, -0.1, oscurecer(motor, 0.15));
  b.barra([0.17, 0.25, -0.2], [0.2, 0.3, 0.95], 0.08, plata);
  b.caja(0.16, 0.26, 0.93, 0.25, 0.35, 1.04, oscurecer(plata, 0.3));
  for (const s of [-1, 1]) b.caja(s * 0.2 - 0.03, 0.33, 0.3, s * 0.2 + 0.03, 0.4, 0.5, plata); // estriberas
  // Horquilla (con inclinación), manubrio bajo, puños, guardafangos y brazos traseros.
  for (const s of [-1, 1]) {
    b.barra([s * 0.1, 0.32, -0.7], [s * 0.09, 0.98, -0.53], 0.06, plata);
    b.barra([s * 0.1, 0.4, 0.2], [s * 0.1, 0.32, 0.7], 0.06, oscuro);
    b.caja(s * 0.38 - 0.04, 0.96, -0.58, s * 0.38 + 0.04, 1.04, -0.46, oscuro); // puño
  }
  b.barra([-0.36, 1.0, -0.52], [0.36, 1.0, -0.52], 0.035, oscuro);
  b.caja(-0.1, 0.66, -0.98, 0.1, 0.72, -0.42, carena);
  b.caja(-0.1, 0.66, 0.5, 0.1, 0.7, 1.0, carena);

  // Piloto: sentado, agachado hacia el manubrio, con casco de visor oscuro, chamarra y guantes.
  const p = new Cons(), chamarra = H('#e0701f'), pantalon = H('#25282e'), guante = H('#f2f2f2'), bota = H('#15161a'), casco = H('#f4f4f2');
  const cadera = [0, 0.9, 0.42], hombros = [0, 1.2, -0.04];
  const torso = [(cadera[0] + hombros[0]) / 2, (cadera[1] + hombros[1]) / 2, (cadera[2] + hombros[2]) / 2];
  const dt = [hombros[0] - cadera[0], hombros[1] - cadera[1], hombros[2] - cadera[2]], lt = Math.hypot(...dt), ey = dt.map((v) => v / lt);
  p.cajaO(torso, [1, 0, 0], ey, [0, -ey[2], ey[1]], 0.2, lt / 2 + 0.04, 0.13, chamarra);
  for (const s of [-1, 1]) {
    p.barra([s * 0.2, 1.17, -0.06], [s * 0.34, 1.0, -0.52], 0.1, chamarra);                  // brazo
    p.caja(s * 0.34 - 0.055, 0.95, -0.6, s * 0.34 + 0.055, 1.06, -0.45, guante);              // guante
    p.barra([s * 0.14, 0.88, 0.42], [s * 0.22, 0.68, -0.18], 0.14, pantalon);                 // muslo
    p.barra([s * 0.22, 0.68, -0.18], [s * 0.24, 0.4, 0.3], 0.11, pantalon);                   // pierna
    p.caja(s * 0.24 - 0.06, 0.3, 0.2, s * 0.24 + 0.06, 0.42, 0.52, bota);                     // bota
  }
  p.caja(-0.21, 1.13, -0.1, 0.21, 1.27, 0.0, oscurecer(chamarra, 0.15));                      // cuello de la chamarra
  const centroCasco = [0, 1.38, -0.2];
  const cascoM = transformar(esfera(0.17, 5, 10, casco, { suave: true }), m4.componer({ t: centroCasco, e: [0.92, 1, 1.08] }));
  p.caja(-0.105, 1.34, -0.385, 0.105, 1.42, -0.29, H('#0e1218'));                             // visor oscuro
  p.caja(-0.02, 1.5, -0.34, 0.02, 1.555, -0.08, chamarra);                                       // franja del casco
  return { malla: b.malla(), piloto: unir([p.malla(), cascoM]), ojo: [0, 1.42, -0.12], largo: 2.1, ancho: 0.8, alto: 1.56 };
}

// ------------------------------------------------------------------------------------------------ autos del tránsito (carretera, parte B)
/** Sedán de cuatro puertas ≈ 4,5 × 1,8 × 1,45: cofre, cabina con vidrios, defensas, faros, calaveras, espejos e interior. Sin marcas. */
function sedan(base) {
  const b = new Cons();
  const oscuro = H('#1a1c20'), vidrio = H('#1d2b3a'), techoC = oscurecer(base, 0.05), gris = H('#2b2d33'), cromo = H('#aeb4bc');
  // Casco: cofre largo, cintura recta y cajuela corta.
  const casco = [
    { z: -2.25, wb: 0.72, wt: 0.68, yb: 0.4, yt: 0.64 },
    { z: -2.1, wb: 0.87, wt: 0.83, yb: 0.3, yt: 0.7 },
    { z: -1.2, wb: 0.9, wt: 0.86, yb: 0.28, yt: 0.8 },
    { z: -0.65, wb: 0.9, wt: 0.87, yb: 0.28, yt: 0.85 },
    { z: 1.5, wb: 0.9, wt: 0.87, yb: 0.28, yt: 0.88 },
    { z: 2.1, wb: 0.88, wt: 0.82, yb: 0.3, yt: 0.84 },
    { z: 2.25, wb: 0.8, wt: 0.74, yb: 0.38, yt: 0.78 },
  ];
  b.loft(casco, base);
  // Cabina: parabrisas inclinado, techo y vidrio trasero que baja a la cajuela.
  const cabina = [
    { z: -0.65, wb: 0.8, wt: 0.76, yb: 0.85, yt: 0.87 },
    { z: 0.0, wb: 0.78, wt: 0.64, yb: 0.85, yt: 1.43 },
    { z: 0.95, wb: 0.78, wt: 0.64, yb: 0.85, yt: 1.43 },
    { z: 1.65, wb: 0.8, wt: 0.72, yb: 0.85, yt: 0.89 },
  ];
  b.loft(cabina, techoC);
  const cristal = (z0, z1) => { const A = seccionEn(cabina, z0), B = seccionEn(cabina, z1); b.poli([[-(A.wt - 0.06), A.yt + 0.012, z0], [A.wt - 0.06, A.yt + 0.012, z0], [B.wt - 0.06, B.yt + 0.012, z1], [-(B.wt - 0.06), B.yt + 0.012, z1]], [0, 1, 0], vidrio); };
  cristal(-0.58, -0.05); cristal(1.02, 1.6);
  for (const s of [-1, 1]) {
    for (const [z0, z1] of [[-0.28, 0.46], [0.56, 1.28]]) { // ventanillas de las puertas delanteras y traseras (el pilar queda entre las dos)
      b.poli([costado(cabina, s, z0, 0.12), costado(cabina, s, z1, 0.12), costado(cabina, s, z1, 0.88), costado(cabina, s, z0, 0.88)], [s, 0, 0], vidrio);
    }
    // faros, calaveras, defensas y espejos
    b.caja(s * 0.36, 0.5, -2.2, s * 0.8, 0.62, -2.04, H('#fff4c8'));
    b.caja(s * 0.4, 0.52, 2.2, s * 0.82, 0.66, 2.28, H('#d62a1c'));
    b.caja(s * 0.84, 0.9, -0.5, s * 0.94, 1.0, -0.3, techoC);
    // huecos oscuros detrás de cada rueda (los arcos) y manijas de las puertas
    for (const z of [-1.35, 1.35]) b.poli([[s * 0.905, 0.2, z - 0.4], [s * 0.905, 0.2, z + 0.4], [s * 0.905, 0.62, z + 0.4], [s * 0.905, 0.62, z - 0.4]], [s, 0, 0], oscuro);
    for (const z of [0.3, 1.0]) b.caja(s * 0.9, 0.7, z - 0.1, s * 0.93, 0.74, z + 0.1, cromo);
  }
  b.caja(-0.34, 0.42, -2.26, 0.34, 0.56, -2.1, oscuro);                  // parrilla
  b.caja(-0.88, 0.26, -2.28, 0.88, 0.4, -2.04, cromo);                   // defensa delantera
  b.caja(-0.88, 0.26, 2.04, 0.88, 0.4, 2.28, cromo);                     // defensa trasera
  // Interior: tablero, asientos, banca y volante (vista de primera persona).
  b.caja(-0.8, 0.62, -0.62, 0.8, 0.84, -0.34, gris);
  for (const s of [-1, 1]) {
    b.caja(s * 0.4 - 0.28, 0.32, 0.0, s * 0.4 + 0.28, 0.46, 0.55, gris);
    b.caja(s * 0.4 - 0.28, 0.46, 0.5, s * 0.4 + 0.28, 1.0, 0.62, gris);
  }
  b.caja(-0.76, 0.34, 0.95, 0.76, 0.48, 1.4, gris);                       // banca trasera
  b.caja(-0.76, 0.48, 1.36, 0.76, 0.98, 1.5, gris);
  const volante = transformar(toro(0.17, 0.022, 6, 14, H('#15161a')), m4.componer({ t: [-0.4, 0.86, -0.2], rx: 1.1 }));
  return { malla: unir([b.malla(), volante]), ojo: [-0.4, 1.12, 0.22], largo: 4.5, ancho: 1.8, alto: 1.45 };
}

/** Camioneta (pick-up) ≈ 5,2 × 1,9 × 1,8: cabina alta con vidrios, caja de carga abierta con su compuerta, defensas grandes, faros y calaveras. Sin marcas. */
function camioneta(base) {
  const b = new Cons();
  const oscuro = H('#1a1c20'), vidrio = H('#1d2b3a'), techoC = oscurecer(base, 0.05), gris = H('#2b2d33'), cromo = H('#aeb4bc'), caja = H('#3b3d42');
  // Parte delantera: cofre alto y cabina; atrás, el costado de la caja.
  const frente = [
    { z: -2.6, wb: 0.8, wt: 0.78, yb: 0.52, yt: 0.92 },
    { z: -2.45, wb: 0.94, wt: 0.92, yb: 0.4, yt: 1.0 },
    { z: -1.3, wb: 0.95, wt: 0.93, yb: 0.4, yt: 1.08 },
    { z: 0.6, wb: 0.95, wt: 0.93, yb: 0.4, yt: 1.1 },
  ];
  b.loft(frente, base);
  const lado = [{ z: 0.6, wb: 0.95, wt: 0.93, yb: 0.4, yt: 0.92 }, { z: 2.5, wb: 0.95, wt: 0.93, yb: 0.42, yt: 0.92 }];
  b.loft(lado, base);
  b.poli([[-0.84, 0.935, 0.72], [0.84, 0.935, 0.72], [0.84, 0.935, 2.46], [-0.84, 0.935, 2.46]], [0, 1, 0], caja);   // piso de la caja
  for (const s of [-1, 1]) b.caja(s * 0.95, 0.92, 0.7, s * 0.85, 1.26, 2.58, base); // paredes de la caja
  b.caja(-0.95, 0.5, 2.46, 0.95, 1.26, 2.58, techoC);                     // compuerta
  b.caja(-0.95, 0.92, 0.6, 0.95, 1.34, 0.72, base);                      // pared contra la cabina
  // Cabina alta con vidrios.
  const cabina = [
    { z: -1.05, wb: 0.87, wt: 0.85, yb: 1.08, yt: 1.12 },
    { z: -0.4, wb: 0.86, wt: 0.78, yb: 1.08, yt: 1.8 },
    { z: 0.38, wb: 0.86, wt: 0.78, yb: 1.08, yt: 1.8 },
    { z: 0.56, wb: 0.87, wt: 0.82, yb: 1.08, yt: 1.74 },
  ];
  b.loft(cabina, techoC);
  const A = seccionEn(cabina, -0.95), B = seccionEn(cabina, -0.45);
  b.poli([[-(A.wt - 0.07), A.yt + 0.012, -0.95], [A.wt - 0.07, A.yt + 0.012, -0.95], [B.wt - 0.07, B.yt + 0.012, -0.45], [-(B.wt - 0.07), B.yt + 0.012, -0.45]], [0, 1, 0], vidrio); // parabrisas
  b.poli([[-0.6, 1.26, 0.572], [0.6, 1.26, 0.572], [0.6, 1.68, 0.572], [-0.6, 1.68, 0.572]], [0, 0, 1], vidrio);                                                              // vidrio trasero
  for (const s of [-1, 1]) {
    b.poli([costado(cabina, s, -0.3, 0.12), costado(cabina, s, 0.32, 0.12), costado(cabina, s, 0.32, 0.88), costado(cabina, s, -0.3, 0.88)], [s, 0, 0], vidrio);
    b.caja(s * 0.95, 1.38, -0.9, s * 0.98, 1.52, -0.68, techoC);                     // espejo
    b.caja(s * 0.42, 0.62, -2.6, s * 0.86, 0.76, -2.4, H('#fff4c8'));                                  // faro
    b.caja(s * 0.78, 0.64, 2.56, s * 0.94, 0.9, 2.6, H('#d62a1c'));                                     // calavera
    for (const z of [-1.55, 1.65]) b.poli([[s * 0.955, 0.2, z - 0.48], [s * 0.955, 0.2, z + 0.48], [s * 0.955, 0.8, z + 0.48], [s * 0.955, 0.8, z - 0.48]], [s, 0, 0], oscuro); // arcos
    b.caja(s * 0.95, 0.9, -0.1, s * 0.975, 0.96, 0.3, cromo);                               // manija
  }
  b.caja(-0.4, 0.58, -2.62, 0.4, 0.84, -2.42, oscuro);                   // parrilla
  b.caja(-0.97, 0.3, -2.62, 0.97, 0.5, -2.4, cromo);                      // defensa delantera
  b.caja(-0.97, 0.3, 2.46, 0.97, 0.5, 2.62, cromo);                      // defensa trasera
  // Interior (primera persona): tablero, asientos y volante.
  b.caja(-0.82, 1.08, -0.8, 0.82, 1.3, -0.5, gris);
  for (const s of [-1, 1]) {
    b.caja(s * 0.4 - 0.3, 0.82, -0.2, s * 0.4 + 0.3, 0.98, 0.34, gris);
    b.caja(s * 0.4 - 0.3, 0.98, 0.26, s * 0.4 + 0.3, 1.58, 0.4, gris);
  }
  const volante = transformar(toro(0.19, 0.024, 6, 14, H('#15161a')), m4.componer({ t: [-0.4, 1.3, -0.42], rx: 1.1 }));
  return { malla: unir([b.malla(), volante]), ojo: [-0.4, 1.5, -0.1], largo: 5.2, ancho: 1.9, alto: 1.8 };
}

// ------------------------------------------------------------------------------------------------ lancha y moto acuática (mar)
const PIEL = '#c98e63', CHALECO = '#f2701a', CROMO = '#aeb4bc';
/** Esfera achatada/estirada puesta en `c` (para cabezas, gorras y cascos). */
function bola(r, c, e, col) { return transformar(esfera(r, 5, 10, col, { suave: true }), m4.componer({ t: c, e })); }

/** Estela: espuma plana (y = 0,03) en V que nace en la popa (z ≥ 0) y mide 1 de largo (+z) por 1 de ancho total. Casi blanca con un toque azul. */
function estelaMalla() {
  const b = new Cons(), y = 0.03;
  const cerca = H('#f4fbff'), media = H('#dcefff'), lejos = H('#bfe0f5');
  const tira = (x0, z0, x1, z1, g0, g1) => b.poli([[x0 - g0, y, z0], [x0 + g0, y, z0], [x1 + g1, y, z1], [x1 - g1, y, z1]], [0, 1, 0], media);
  b.poli([[-0.1, y, 0], [0.1, y, 0], [0.3, y, 1], [-0.3, y, 1]], [0, 1, 0], cerca);          // estela central, la más blanca
  for (const s of [-1, 1]) {
    tira(s * 0.14, 0, s * 0.44, 1, 0.05, 0.06);                                              // brazo de la V
    tira(s * 0.18, 0.1, s * 0.34, 0.55, 0.02, 0.025);                                         // hilo de espuma entre el brazo y el centro
  }
  // Manchas de espuma sueltas, más azuladas hacia el final.
  const parche = (cx, cz, r, col) => b.poli([[cx - r, y, cz], [cx, y, cz - r * 0.8], [cx + r, y, cz], [cx, y, cz + r * 0.8]], [0, 1, 0], col);
  parche(0, 0.35, 0.06, cerca); parche(-0.18, 0.72, 0.05, lejos); parche(0.18, 0.78, 0.05, lejos); parche(0, 0.95, 0.06, lejos);
  return b.malla();
}

function lancha(base) {
  const b = new Cons();
  const crema = H('#f3eee2'), oscuro = H('#1a1c20'), vidrio = H('#1d3342'), gris = H('#2f3137'), franja = aclarar(base, 0.82), asiento = H('#e9e4d6');
  // Casco en V: proa afilada y alta, quilla angosta, popa ancha con espejo.
  const casco = [
    { z: -2.9, wb: 0.02, wt: 0.04, yb: 0.14, yt: 0.74 },
    { z: -2.4, wb: 0.12, wt: 0.46, yb: -0.02, yt: 0.7 },
    { z: -1.6, wb: 0.26, wt: 0.88, yb: -0.22, yt: 0.64 },
    { z: -0.6, wb: 0.36, wt: 1.1, yb: -0.32, yt: 0.58 },
    { z: 1.0, wb: 0.46, wt: 1.15, yb: -0.34, yt: 0.56 },
    { z: 2.9, wb: 0.5, wt: 1.1, yb: -0.28, yt: 0.58 },
  ];
  b.loft(casco, base);
  // Franja clara a lo largo de cada costado y borda blanca.
  for (const s of [-1, 1]) {
    b.poli([costado(casco, s, -2.3, 0.62, 0.015), costado(casco, s, 2.8, 0.62, 0.015), costado(casco, s, 2.8, 0.8, 0.015), costado(casco, s, -2.3, 0.8, 0.015)], [s, 0, 0], franja);
    b.poli([costado(casco, s, -2.3, 0.3, 0.015), costado(casco, s, 2.8, 0.3, 0.015), costado(casco, s, 2.8, 0.44, 0.015), costado(casco, s, -2.3, 0.44, 0.015)], [s, 0, 0], oscurecer(base, 0.3));
  }
  // Cubierta clara: proa, cabina y piso del puesto de mando.
  b.caja(-0.5, 0.56, -2.6, 0.5, 0.68, -1.0, crema);
  b.caja(-0.95, 0.5, -1.0, 0.95, 0.6, 2.6, crema);
  b.caja(-0.62, 0.62, -0.95, 0.62, 0.66, -0.2, H('#d8d2c2'));           // tapa de la cabina
  // Parabrisas: marco cromado y vidrio inclinado.
  const vz0 = -0.75, vz1 = -0.28, vy0 = 0.62, vy1 = 1.25;
  b.poli([[-0.9, vy0, vz0], [0.9, vy0, vz0], [0.8, vy1, vz1], [-0.8, vy1, vz1]], [0, 0.4, 1], vidrio);
  for (const s of [-1, 1]) b.barra([s * 0.9, vy0, vz0], [s * 0.8, vy1, vz1], 0.05, CROMO);
  b.barra([-0.8, vy1, vz1], [0.8, vy1, vz1], 0.05, CROMO);
  b.barra([-0.9, vy0, vz0], [0.9, vy0, vz0], 0.05, CROMO);
  // Consola con el volante, asientos de piloto y copiloto, y banca de popa.
  b.caja(-0.85, 0.6, -0.55, -0.05, 0.92, -0.2, gris);
  b.caja(-0.75, 0.92, -0.5, -0.45, 0.98, -0.3, H('#12141a'));            // tablero
  b.caja(0.1, 0.6, -0.5, 0.85, 0.88, -0.22, gris);                      // consola del copiloto
  for (const x of [-0.45, 0.45]) {
    b.caja(x - 0.3, 0.6, 0.0, x + 0.3, 0.84, 0.55, asiento);            // cojín
    b.caja(x - 0.3, 0.84, 0.5, x + 0.3, 1.24, 0.62, asiento);           // respaldo
    b.caja(x - 0.06, 0.6, 0.15, x + 0.06, 0.64, 0.4, gris);             // base
  }
  b.caja(-0.88, 0.6, 1.6, 0.88, 0.84, 2.35, asiento);                   // banca de popa
  b.caja(-0.88, 0.84, 2.25, 0.88, 1.12, 2.4, asiento);
  const volante = transformar(toro(0.17, 0.022, 6, 14, H('#15161a')), m4.componer({ t: [-0.45, 1.05, -0.25], rx: 1.0 }));
  // Barandal cromado de la proa.
  for (const [x0, z0, x1, z1] of [[-0.42, -2.0, -0.18, -2.5], [0.42, -2.0, 0.18, -2.5], [-0.18, -2.5, 0.18, -2.5]]) {
    b.barra([x0, 0.68, z0], [x0, 0.98, z0], 0.04, CROMO);
    if (x1 !== x0 || z1 !== z0) { b.barra([x0, 0.98, z0], [x1, 0.98, z1], 0.04, CROMO); b.barra([x1, 0.68, z1], [x1, 0.98, z1], 0.04, CROMO); }
  }
  b.barra([-0.18, 0.98, -2.5], [0.18, 0.98, -2.5], 0.04, CROMO);
  // Luces de navegación y cornamusa.
  b.caja(-0.6, 0.66, -2.0, -0.52, 0.72, -1.93, H('#d62a1c'));
  b.caja(0.52, 0.66, -2.0, 0.6, 0.72, -1.93, H('#1fa15a'));
  b.caja(-0.05, 0.68, -2.3, 0.05, 0.74, -2.15, CROMO);
  // Motor fuera de borda atrás: tapa, pata sumergida y hélice.
  b.caja(-0.24, 0.5, 2.92, 0.24, 1.08, 3.1, oscuro);
  b.caja(-0.2, 1.08, 2.94, 0.2, 1.16, 3.08, aclarar(base, 0.2));
  b.caja(-0.08, -0.6, 2.96, 0.08, 0.5, 3.1, oscurecer(gris, 0.2));
  b.caja(-0.2, -0.7, 2.94, 0.2, -0.58, 3.1, oscurecer(gris, 0.2));
  b.caja(-0.02, -0.82, 2.96, 0.02, -0.46, 3.1, CROMO);
  b.caja(-0.3, 0.46, 2.88, 0.3, 0.52, 2.92, gris);                      // soporte del motor

  // Piloto: sentado al volante con chaleco salvavidas naranja y gorra.
  const p = new Cons(), pantalon = H('#35506b'), camisa = H('#f2f2ee'), chaleco = H(CHALECO), piel = H(PIEL), gorraC = aclarar(base, 0.1);
  const px = -0.45, cadera = [px, 0.9, 0.28], hombros = [px, 1.34, 0.22];
  const dt = [hombros[0] - cadera[0], hombros[1] - cadera[1], hombros[2] - cadera[2]], lt = Math.hypot(...dt), ey = dt.map((v) => v / lt);
  p.cajaO([px, 1.12, 0.25], [1, 0, 0], ey, [0, -ey[2], ey[1]], 0.2, lt / 2 + 0.02, 0.12, camisa);           // torso
  p.cajaO([px, 1.14, 0.25], [1, 0, 0], ey, [0, -ey[2], ey[1]], 0.225, lt / 2 - 0.04, 0.14, chaleco);         // chaleco
  p.caja(px - 0.04, 1.2, 0.1, px + 0.04, 1.4, 0.12, H('#1a1c20'));                                           // cierre del chaleco
  for (const s of [-1, 1]) {
    p.barra([px + s * 0.22, 1.28, 0.2], [px + s * 0.2, 1.06, -0.2], 0.09, camisa);                           // brazo
    p.caja(px + s * 0.2 - 0.045, 1.0, -0.28, px + s * 0.2 + 0.045, 1.1, -0.18, piel);                       // mano
    p.barra([px + s * 0.12, 0.88, 0.3], [px + s * 0.14, 0.88, -0.24], 0.14, pantalon);                       // muslo
    p.barra([px + s * 0.14, 0.88, -0.24], [px + s * 0.15, 0.62, -0.26], 0.11, pantalon);                     // pierna
    p.caja(px + s * 0.15 - 0.06, 0.6, -0.4, px + s * 0.15 + 0.06, 0.66, -0.2, H('#f4f4f2'));                  // tenis
  }
  p.caja(px - 0.05, 1.34, 0.18, px + 0.05, 1.42, 0.28, piel);                                                // cuello
  const cabeza = bola(0.15, [px, 1.55, 0.22], [0.95, 1.05, 1], piel);
  const gorra = bola(0.16, [px, 1.6, 0.22], [1, 0.62, 1.02], gorraC);
  p.caja(px - 0.13, 1.6, -0.08, px + 0.13, 1.63, -0.02, gorraC);                                             // visera
  return { malla: unir([b.malla(), volante]), piloto: unir([p.malla(), cabeza, gorra]), estela: estelaMalla(), ojo: [px, 1.55, 0.22], largo: 6.2, ancho: 2.3, alto: 1.8 };
}

function motoagua(base) {
  const b = new Cons();
  const oscuro = H('#1a1c20'), gris = H('#33363d'), blanco = H('#f3f3ef'), acento = aclarar(base, 0.6);
  // Casco corto: proa levantada, fondo en V suave, popa ancha.
  const casco = [
    { z: -1.5, wb: 0.03, wt: 0.1, yb: 0.12, yt: 0.46 },
    { z: -1.0, wb: 0.18, wt: 0.36, yb: -0.08, yt: 0.52 },
    { z: -0.2, wb: 0.28, wt: 0.5, yb: -0.2, yt: 0.5 },
    { z: 0.8, wb: 0.32, wt: 0.52, yb: -0.22, yt: 0.46 },
    { z: 1.5, wb: 0.28, wt: 0.46, yb: -0.16, yt: 0.44 },
  ];
  b.loft(casco, base);
  // Capó delantero (en el acento claro) con el faro y la tapa del motor; carenado del manubrio.
  b.loft([
    { z: -1.15, wb: 0.12, wt: 0.1, yb: 0.5, yt: 0.62 },
    { z: -0.75, wb: 0.34, wt: 0.26, yb: 0.5, yt: 0.86 },
    { z: -0.25, wb: 0.36, wt: 0.26, yb: 0.5, yt: 0.9 },
    { z: 0.1, wb: 0.34, wt: 0.22, yb: 0.5, yt: 0.8 },
  ], acento);
  b.loft([{ z: -0.62, wb: 0.2, wt: 0.14, yb: 0.86, yt: 0.9 }, { z: -0.38, wb: 0.16, wt: 0.08, yb: 0.9, yt: 1.08 }], H('#1b2a3a')); // parabrisas
  b.caja(-0.1, 0.62, -1.16, 0.1, 0.68, -1.1, H('#fff4c8'));                // luz de proa
  // Asiento largo y respaldo corto.
  b.loft([{ z: 0.08, wb: 0.2, wt: 0.16, yb: 0.5, yt: 0.72 }, { z: 0.7, wb: 0.2, wt: 0.17, yb: 0.5, yt: 0.78 }, { z: 1.35, wb: 0.22, wt: 0.17, yb: 0.46, yt: 0.7 }], gris);
  b.caja(-0.16, 0.74, 1.3, 0.16, 0.9, 1.4, oscuro);
  // Plataformas para los pies con franja del color, y defensas de hule a los lados.
  for (const s of [-1, 1]) {
    b.caja(s * 0.3, 0.4, 0.15, s * 0.55, 0.48, 1.42, gris);
    b.caja(s * 0.5, 0.48, 0.15, s * 0.55, 0.52, 1.42, acento);
    b.barra([s * 0.55, 0.5, -0.7], [s * 0.56, 0.48, 1.4], 0.07, oscuro);         // defensa lateral
    b.barra([s * 0.55, 0.5, -0.7], [s * 0.08, 0.5, -1.38], 0.07, oscuro);        // defensa de proa
    b.poli([costado(casco, s, -0.7, 0.55, 0.012), costado(casco, s, 1.3, 0.55, 0.012), costado(casco, s, 1.3, 0.75, 0.012), costado(casco, s, -0.7, 0.75, 0.012)], [s, 0, 0], blanco); // franja blanca
  }
  // Manubrio: columna inclinada, barra y puños.
  b.barra([0, 0.82, -0.5], [0, 1.1, -0.36], 0.07, CROMO);
  b.barra([-0.34, 1.12, -0.34], [0.34, 1.12, -0.34], 0.04, oscuro);
  for (const s of [-1, 1]) {
    b.caja(s * 0.36 - 0.04, 1.08, -0.4, s * 0.36 + 0.04, 1.16, -0.28, oscuro);
    b.barra([s * 0.34, 1.12, -0.34], [s * 0.3, 1.2, -0.3], 0.03, CROMO);      // palanca
  }
  // Popa: tobera de la turbina, luz y placa de popa.
  const tobera = transformar(cilindro(0.1, 0.14, 0.2, 8, gris), m4.componer({ t: [0, 0.02, 1.3], rx: Math.PI / 2 }));
  b.caja(-0.12, -0.04, 1.4, 0.12, 0.14, 1.5, oscuro);
  b.caja(-0.08, 0.38, 1.44, 0.08, 0.44, 1.5, H('#d62a1c'));

  // Piloto: sentado, un poco inclinado hacia el manubrio; chaleco salvavidas, shorts y casco ligero.
  const p = new Cons(), chaleco = H(CHALECO), short = H('#2b4f7d'), piel = H(PIEL), cascoC = H('#f7f7f2');
  const cadera = [0, 0.82, 0.62], hombros = [0, 1.32, 0.2];
  const dt = [hombros[0] - cadera[0], hombros[1] - cadera[1], hombros[2] - cadera[2]], lt = Math.hypot(...dt), ey = dt.map((v) => v / lt);
  p.cajaO([0, 1.07, 0.41], [1, 0, 0], ey, [0, -ey[2], ey[1]], 0.22, lt / 2 + 0.03, 0.14, chaleco);           // torso con chaleco
  p.cajaO([0, 1.07, 0.41], [1, 0, 0], ey, [0, -ey[2], ey[1]], 0.07, lt / 2 - 0.1, 0.152, H('#fff0c8'));        // banda reflejante
  for (const s of [-1, 1]) {
    p.barra([s * 0.22, 1.28, 0.18], [s * 0.34, 1.12, -0.3], 0.09, piel);                                     // brazo
    p.caja(s * 0.34 - 0.05, 1.07, -0.37, s * 0.34 + 0.05, 1.17, -0.28, H('#1a1c20'));                         // guante
    p.barra([s * 0.14, 0.82, 0.62], [s * 0.34, 0.66, 0.1], 0.14, short);                                     // muslo
    p.barra([s * 0.34, 0.66, 0.1], [s * 0.4, 0.52, 0.5], 0.1, piel);                                         // pierna
    p.caja(s * 0.4 - 0.06, 0.48, 0.38, s * 0.4 + 0.06, 0.56, 0.64, H('#f4f4f2'));                             // tenis
  }
  p.caja(-0.05, 1.3, 0.12, 0.05, 1.38, 0.22, piel);
  const cabeza = bola(0.14, [0, 1.48, 0.1], [0.95, 1, 1.05], piel);
  const cascoM = bola(0.17, [0, 1.52, 0.1], [0.98, 0.9, 1.1], cascoC);
  p.caja(-0.1, 1.46, -0.1, 0.1, 1.54, -0.04, H('#12202e'));                                                  // visor corto
  p.caja(-0.02, 1.64, 0.0, 0.02, 1.69, 0.28, base);                                                          // franja del casco
  return { malla: unir([b.malla(), tobera]), piloto: unir([p.malla(), cabeza, cascoM]), estela: estelaMalla(), ojo: [0, 1.5, 0.1], largo: 3.1, ancho: 1.2, alto: 1.7 };
}

// ------------------------------------------------------------------------------------------------ API
const COLORES = { deportivo: '#e4572e', moto: '#1f7aa8', sedan: '#2f6db5', camioneta: '#b04a2f', lancha: '#1f6fb0', motoagua: '#e0701f' };

/** Malla de un vehículo: tipo 'deportivo' | 'moto' | 'sedan' | 'camioneta' | 'lancha' | 'motoagua' (cualquier otro se toma como deportivo). `color` (hex o [r,g,b]) pinta la carrocería. */
export function mallaVehiculo(tipo, { color: col } = {}) {
  const esMoto = tipo === 'moto';
  const elegido = col === undefined || col === null ? COLORES[COLORES[tipo] ? tipo : 'deportivo'] : col;
  const base = color.mezclar(elegido, elegido, 0); // hex o [r,g,b] → [r,g,b] (si no sirve, gris)
  if (tipo === 'lancha' || tipo === 'motoagua') {
    const q = tipo === 'lancha' ? lancha(base) : motoagua(base);
    return { cuerpo: q.malla, rueda: null, ruedas: [], piloto: q.piloto, estela: q.estela, ojo: q.ojo, largo: q.largo, ancho: q.ancho, alto: q.alto, agua: true };
  }
  if (esMoto) {
    const m = moto(base);
    return {
      cuerpo: m.malla, rueda: construirRueda(0.32, 0.16, 0.21),
      ruedas: [{ x: 0, y: 0.32, z: -0.7, delantera: true, lado: 1 }, { x: 0, y: 0.32, z: 0.7, delantera: false, lado: 1 }],
      piloto: m.piloto, ojo: m.ojo, largo: m.largo, ancho: m.ancho, alto: m.alto, agua: false,
    };
  }
  if (tipo === 'sedan') {
    const q = sedan(base);
    return {
      cuerpo: q.malla, rueda: construirRueda(0.32, 0.22, 0.2),
      ruedas: [
        { x: -0.79, y: 0.32, z: -1.35, delantera: true, lado: -1 }, { x: 0.79, y: 0.32, z: -1.35, delantera: true, lado: 1 },
        { x: -0.79, y: 0.32, z: 1.35, delantera: false, lado: -1 }, { x: 0.79, y: 0.32, z: 1.35, delantera: false, lado: 1 },
      ],
      ojo: q.ojo, largo: q.largo, ancho: q.ancho, alto: q.alto, agua: false,
    };
  }
  if (tipo === 'camioneta') {
    const q = camioneta(base);
    return {
      cuerpo: q.malla, rueda: construirRueda(0.38, 0.26, 0.24),
      ruedas: [
        { x: -0.8, y: 0.38, z: -1.55, delantera: true, lado: -1 }, { x: 0.8, y: 0.38, z: -1.55, delantera: true, lado: 1 },
        { x: -0.8, y: 0.38, z: 1.65, delantera: false, lado: -1 }, { x: 0.8, y: 0.38, z: 1.65, delantera: false, lado: 1 },
      ],
      ojo: q.ojo, largo: q.largo, ancho: q.ancho, alto: q.alto, agua: false,
    };
  }
  const d = deportivo(base);
  return {
    cuerpo: d.malla, rueda: construirRueda(0.34, 0.26, 0.22),
    ruedas: [
      { x: -0.84, y: 0.34, z: -1.3, delantera: true, lado: -1 }, { x: 0.84, y: 0.34, z: -1.3, delantera: true, lado: 1 },
      { x: -0.84, y: 0.34, z: 1.3, delantera: false, lado: -1 }, { x: 0.84, y: 0.34, z: 1.3, delantera: false, lado: 1 },
    ],
    ojo: d.ojo, largo: d.largo, ancho: d.ancho, alto: d.alto, agua: false,
  };
}

// ------------------------------------------------------------------------------------------------ asientos (aventón, SPEC-manejo-aventon)
// Dónde va sentada cada persona que se sube al vehículo de otra (en coordenadas del vehículo: −z es adelante). `x, y, z` es la cadera, `e` la
// escala de la figura (para que la cabeza no atraviese el techo) y `pierna` cuánto se doblan las piernas hacia adelante (radianes).
// `piloto` solo en el carro: el deportivo no trae a nadie al volante y, cuando lleva gente, se dibuja quien maneja.
// El servidor (servidor/salas/sala.js, CUPO_PASAJEROS) repite cuántos caben; la prueba revisa que coincidan.
export const ASIENTOS = Object.freeze({
  deportivo: {
    piloto: { x: -0.42, y: 0.47, z: 0.42, e: 0.74, pierna: 1.45 },
    pasajeros: [
      { x: 0.42, y: 0.47, z: 0.42, e: 0.74, pierna: 1.45 },  // copiloto
      { x: -0.36, y: 0.47, z: 1.12, e: 0.62, pierna: 1.4 },  // atrás a la izquierda
      { x: 0.36, y: 0.47, z: 1.12, e: 0.62, pierna: 1.4 },   // atrás a la derecha
    ],
  },
  moto: { piloto: null, pasajeros: [{ x: 0, y: 0.93, z: 0.78, e: 0.9, pierna: 0.55 }] },
  lancha: {
    piloto: null,
    pasajeros: [
      { x: 0.45, y: 0.86, z: 0.3, e: 0.9, pierna: 1.45 },    // copiloto
      { x: -0.45, y: 0.86, z: 1.95, e: 0.9, pierna: 1.45 },  // banca de popa
      { x: 0.45, y: 0.86, z: 1.95, e: 0.9, pierna: 1.45 },
    ],
  },
  motoagua: { piloto: null, pasajeros: [{ x: 0, y: 0.84, z: 1.0, e: 0.88, pierna: 0.6 }] },
});
/** Cuántas personas caben de pasajeras (además de quien maneja). */
export const cupoPasajeros = (tipo) => (ASIENTOS[tipo] ? ASIENTOS[tipo].pasajeros.length : 0);
