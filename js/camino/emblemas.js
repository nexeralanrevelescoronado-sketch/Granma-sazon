// Emblemas del camino por México: dioramas pequeños y de juguete (dibujo con volumen hecho con código: no son fotos).
// Los 20 de la ruta (SPEC §4.8) y las 12 FAMILIAS con 4 variantes para los destinos (§8). Código propio, sin modelos ni librerías.
//
// Cada emblema es { estatica: malla, moviles: [{ malla, anima(t) → mat4 }], altura }:
//   - base circular de radio ≤ 0,85 y altura ≤ 3,2; el origen está en el centro del disco, en y = 0 (la escena lo coloca en el suelo);
//   - ≤ 400 triángulos entre lo fijo y lo móvil, sombreado plano, paleta propia (se quitan las caras que miran hacia abajo: nunca se ven);
//   - los `moviles` son AMBIENTALES (aleteo, humo, bamboleo…): la escena solo los anima con movimiento permitido; con «reducir
//     movimiento» se quedan en su pose base, anima(0). Cada `anima` devuelve SIEMPRE la misma matriz (se reescribe en cada
//     llamada): léela antes de la siguiente. No reserva memoria por cuadro.
//   - los móviles se dibujan alrededor de su propio origen (el centro del emblema) y `anima` los coloca y los mueve.
import { m4 } from './mates.js';
import { color, caja, cilindro, esfera, prisma, toro, cinta, unir, transformar } from './mallas.js';

const H = color.hex, mezcla = color.mezclar, acl = color.aclarar, osc = color.oscurecer;
const TAU = Math.PI * 2, PI = Math.PI, s = Math.sin, c = Math.cos;

// ------------------------------------------------------------------ cómo se coloca y se anima
/** Coloca una malla: primero escala, luego gira (z, x, y) y por último traslada. */
const pon = (m, x = 0, y = 0, z = 0, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));
const P = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, ex: 1, ey: 1, ez: 1 };
/** Escribe en `o` la matriz Traslación·Ry·Rx·Rz·Escala (la misma cuenta que m4.componer) sin reservar memoria. */
function escribir(o) {
  const cx = c(P.rx), sx = s(P.rx), cy = c(P.ry), sy = s(P.ry), cz = c(P.rz), sz = s(P.rz);
  o[0] = (cy * cz + sy * sx * sz) * P.ex; o[1] = cx * sz * P.ex; o[2] = (-sy * cz + cy * sx * sz) * P.ex; o[3] = 0;
  o[4] = (-cy * sz + sy * sx * cz) * P.ey; o[5] = cx * cz * P.ey; o[6] = (sy * sz + cy * sx * cz) * P.ey; o[7] = 0;
  o[8] = sy * cx * P.ez; o[9] = -sx * P.ez; o[10] = cy * cx * P.ez; o[11] = 0;
  o[12] = P.x; o[13] = P.y; o[14] = P.z; o[15] = 1;
  return o;
}
/** Una parte que se mueve: `f(t, P)` cambia lo que haga falta de P (x, y, z, rx, ry, rz, ex, ey, ez); lo demás queda en reposo. */
function movil(malla, f) {
  const buf = new Float32Array(16);
  return { malla: sinFondo(malla), anima(t) { P.x = P.y = P.z = P.rx = P.ry = P.rz = 0; P.ex = P.ey = P.ez = 1; f(Number.isFinite(t) ? t : 0, P); return escribir(buf); } };
}

/** Quita los triángulos que miran recto hacia abajo (fondos de cajas y cilindros): nunca se ven y gastan presupuesto. */
export function sinFondo(m) {
  const n = m.pos.length / 3, nuevo = new Int32Array(n).fill(-1), tris = [];
  for (let t = 0; t < m.idx.length; t += 3) {
    const a = m.idx[t], b = m.idx[t + 1], d = m.idx[t + 2];
    if (m.nor[3 * a + 1] < -0.95 && m.nor[3 * b + 1] < -0.95 && m.nor[3 * d + 1] < -0.95) continue;
    tris.push(a, b, d);
  }
  let k = 0; for (const i of tris) if (nuevo[i] < 0) nuevo[i] = k++;
  const pos = new Float32Array(k * 3), nor = new Float32Array(k * 3), col = new Float32Array(k * 3);
  for (let i = 0; i < n; i++) { const j = nuevo[i]; if (j < 0) continue; for (let q = 0; q < 3; q++) { pos[3 * j + q] = m.pos[3 * i + q]; nor[3 * j + q] = m.nor[3 * i + q]; col[3 * j + q] = m.col[3 * i + q]; } }
  const idx = k <= 65535 ? new Uint16Array(tris.length) : new Uint32Array(tris.length);
  for (let i = 0; i < tris.length; i++) idx[i] = nuevo[tris[i]];
  return { pos, nor, col, idx };
}
/** Caja envolvente de una malla. */
function cajaDe(m) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], m.pos[i + k]); hi[k] = Math.max(hi[k], m.pos[i + k]); }
  return { lo, hi };
}
/** Huella máxima (radio del círculo que ocupa el emblema en el piso, SPEC §4.8). */
const HUELLA = 0.85;
/** Radio horizontal máximo de una malla, puesta con `M` (o tal cual si no hay matriz). */
function radioDe(m, M) {
  let r2 = 0;
  for (let i = 0; i < m.pos.length; i += 3) {
    const x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2];
    const X = M ? M[0] * x + M[4] * y + M[8] * z + M[12] : x, Z = M ? M[2] * x + M[6] * y + M[10] * z + M[14] : z;
    const d = X * X + Z * Z; if (d > r2) r2 = d;
  }
  return Math.sqrt(r2);
}
/** Arma el emblema: une lo fijo, lo encoge parejo si se pasa de la huella (0,85) y calcula la altura contando también lo móvil. */
function emblema(fijos, moviles = []) {
  let estatica = sinFondo(unir(fijos));
  let radio = radioDe(estatica, null);
  for (const mv of moviles) { for (let k = 0; k < 48; k++) radio = Math.max(radio, radioDe(mv.malla, mv.anima(k * 0.37))); mv.anima(0); }
  if (radio > HUELLA) {
    // Todo el diorama se achica por igual: la parte fija en su malla y las móviles escalando la matriz que devuelve `anima`.
    const k = HUELLA / radio;
    estatica = transformar(estatica, m4.componer({ e: [k, k, k] }));
    for (const mv of moviles) {
      const f = mv.anima;
      mv.anima = (t) => { const M = f(t); for (let i = 0; i < 15; i++) if (i !== 3 && i !== 7 && i !== 11) M[i] *= k; return M; };
    }
  }
  let alto = cajaDe(estatica).hi[1];
  for (const mv of moviles) {
    const b = cajaDe(mv.malla);
    for (let k = 0; k < 48; k++) {
      const M = mv.anima(k * 0.37);
      for (let q = 0; q < 8; q++) { const y = M[1] * (q & 1 ? b.hi[0] : b.lo[0]) + M[5] * (q & 2 ? b.hi[1] : b.lo[1]) + M[9] * (q & 4 ? b.hi[2] : b.lo[2]) + M[13]; if (y > alto) alto = y; }
    }
    mv.anima(0);
  }
  return { estatica, moviles, altura: Math.round((alto + 0.02) * 1000) / 1000 };
}

// ------------------------------------------------------------------ piezas comunes
/** Base de diorama: un disco bajo (el borde un poco más ancho abajo). */
const disco = (r, c1, h = 0.12, n = 14) => cilindro(r, r * 1.05, h, n, c1);
/** Roca baja y facetada (esfera chata) que se apoya en el piso y. */
const roca = (x, z, r, c1, y = 0.1, sy = 0.7, giro = 0) => pon(esfera(r, r >= 0.24 ? 3 : 2, 6, c1), x, y + r * sy * 0.55, z, { e: [1, sy, 1], ry: giro || x * 7 + z * 3 });
/** Pino de dos pisos con tronco (la base del terreno en `base`). */
const pino = (x, z, h, verde, verde2, base = 0.12) => unir([
  pon(caja(0.07, h * 0.3, 0.07, '#6b4426'), x, base, z),
  pon(cilindro(0, h * 0.27, h * 0.52, 6, verde), x, base + h * 0.18, z),
  pon(cilindro(0, h * 0.2, h * 0.46, 6, verde2 || verde), x, base + h * 0.5, z, { ry: 0.5 }),
]);
/** Hoja plana (triángulo delgado) que apunta hacia +z. */
const hoja = (l, w, c1, esp = 0.02) => prisma([[-w / 2, 0], [w / 2, 0], [0, l]], esp, c1);
/** Palma: tronco en dos tramos y 6 hojas caídas. */
function palma(x, z, h, giro = 0, inclina = 0.16, verde = '#3f9a4f', tronco = '#9a6b3d', base = 0.12, hojas = 6) {
  const dx = s(giro) * inclina * h, dz = c(giro) * inclina * h;
  const partes = [
    pon(cilindro(0.04, 0.058, h * 0.55, 4, tronco), x, base, z),
    pon(cilindro(0.032, 0.042, h * 0.5, 4, mezcla(tronco, '#5a3a1e', 0.25)), x + dx * 0.5, base + h * 0.52, z + dz * 0.5),
  ];
  for (let i = 0; i < hojas; i++) partes.push(pon(hoja(h * 0.5, h * 0.2, i % 2 ? acl(verde, 0.14) : verde), x + dx, base + h * 1.0, z + dz, { ry: (i * TAU) / hojas + giro, rx: 0.55 }));
  return unir(partes);
}
/** Pirámide de base rectangular w × d (techo de cuatro aguas). */
const pir = (w, d, h, c1) => pon(pon(cilindro(0, Math.SQRT1_2, h, 4, c1), 0, 0, 0, { ry: PI / 4 }), 0, 0, 0, { e: [w, 1, d] });
/** Casita de paredes lisas y techo de cuatro aguas, con su puerta; el frente mira a +z. */
const casa = (w, h, d, pared, techo, th = 0.2, puerta = '#5a3a22') => unir([
  caja(w, h, d, pared), pon(pir(w + 0.07, d + 0.07, th, techo), 0, h, 0), pon(caja(w * 0.22, h * 0.55, 0.02, puerta), 0, 0, d / 2),
]);
/** Techo de dos aguas (cumbrera a lo largo de z). */
const dosAguas = (w, d, h, c1, v = 0.04) => pon(prisma([[-w / 2 - v, 0], [w / 2 + v, 0], [0, h]], d + 2 * v, c1), 0, 0, d / 2 + v, { rx: -PI / 2 });
/** Arco (media dona gruesa) en el plano x–y, de grosor `g` en z; apoya en y = 0. */
function arco(R, r, g, c1, n = 4) {
  const pts = [];
  for (let i = 0; i <= n; i++) { const a = (PI * i) / n; pts.push([R * c(a), R * s(a)]); }
  for (let i = n; i >= 0; i--) { const a = (PI * i) / n; pts.push([r * c(a), r * s(a)]); }
  return pon(prisma(pts, g, c1), 0, 0, g / 2, { rx: -PI / 2 });
}
/** Ola: un listón corto y curvo que descansa sobre el agua. */
function ola(x, z, r = 0.18, giro = 0, c1 = '#ffffff', y = 0.12) {
  const pts = []; for (let i = 0; i <= 3; i++) { const a = -0.9 + (1.8 * i) / 3; pts.push([r * s(a), -r * 0.5 * c(a)]); }
  return pon(cinta(pts, 0.04, 0.012, c1), x, y, z, { ry: giro });
}
/** Gaviota o paloma: dos alas en V y un cuerpo diminuto; mira hacia −z. */
const ave = (c1 = '#ffffff') => unir([
  pon(hoja(0.17, 0.12, c1, 0.015), 0.01, 0, 0, { ry: PI / 2 + 0.5, rz: -0.3 }), pon(hoja(0.17, 0.12, c1, 0.015), -0.01, 0, 0, { ry: -PI / 2 - 0.5, rz: 0.3 }),
  pon(caja(0.045, 0.04, 0.1, acl(c1, 0.08)), 0, -0.01, -0.05),
]);
/** Mariposa: dos alas chatas en V (la escena las abre y las cierra escalando en x). */
const mariposa = (c1, c2 = '#2b1a12') => unir([
  pon(hoja(0.15, 0.12, c1, 0.012), 0.012, 0, 0, { ry: PI / 2 + 0.3, rz: -0.25 }), pon(hoja(0.15, 0.12, c1, 0.012), -0.012, 0, 0, { ry: -PI / 2 - 0.3, rz: 0.25 }),
  pon(caja(0.022, 0.022, 0.1, c2), 0, 0, -0.05),
]);
/** Humo o vapor: columna de bolitas que se achican hacia arriba (origen en la base). */
const humo = (n, r0, c1, alto = 0.5) => unir(Array.from({ length: n }, (_, i) => pon(esfera(r0 * (1 - 0.13 * i), 2, 6, i % 2 ? acl(c1, 0.1) : c1), i % 2 ? 0.03 : -0.03, r0 + (alto * i) / Math.max(1, n - 1), 0)));
/** Lanchita: casco de proa afilada con cabina; mira hacia −z; el agua llega a y = 0. */
const lancha = (c1, c2 = '#ffffff', esc = 1) => pon(unir([
  prisma([[-0.1, 0.18], [0.1, 0.18], [0.12, -0.05], [0, -0.22], [-0.12, -0.05]], 0.07, c1),
  pon(caja(0.1, 0.08, 0.1, c2), 0, 0.07, 0.05), pon(caja(0.14, 0.012, 0.22, osc(c1, 0.25)), 0, 0.06, 0.02),
]), 0, 0, 0, { e: [esc, esc, esc] });
/** Nubecita de tres bolas. */
const nube = (c1 = '#ffffff') => unir([pon(esfera(0.13, 3, 6, c1), 0, 0, 0, { e: [1.4, 0.8, 1] }), pon(esfera(0.1, 3, 6, acl(c1, 0.05)), 0.15, 0.03, 0.02), pon(esfera(0.09, 3, 6, c1), -0.16, -0.01, 0)]);
/** Estrellita-flor de cuatro puntas para adornos: un cuadro chato girado. */
const flor = (x, z, c1, y = 0.12, r = 0.04) => pon(caja(r * 2, r * 1.2, r * 2, c1), x, y, z, { ry: x * 5 });
/** Monta una pieza en un anillo alrededor del centro (devuelve [x, z] del paso i de n a radio r). */
const enRueda = (i, n, r, fase = 0) => [r * c(fase + (TAU * i) / n), r * s(fase + (TAU * i) / n)];

// ------------------------------------------------------------------ los 20 emblemas de la ruta (uno por parada)
export const EMBLEMAS = {
  /** La Paz: la cola de una ballena sale de las olas y se mece. */
  ballena() {
    const gris = H('#5b84ad'), claro = H('#d3e6f2');
    const mar = disco(0.82, H('#2f9fc6'), 0.16, 16);
    const olas = unir([ola(0.45, 0.3, 0.2, 0.3, '#ffffff', 0.17), ola(-0.5, 0.2, 0.2, -0.6, '#e6f6fb', 0.17), ola(0.15, 0.62, 0.16, 0.1, '#ffffff', 0.17), ola(-0.25, -0.55, 0.2, 2.5, '#e6f6fb', 0.17), ola(0.5, -0.35, 0.16, 2, '#ffffff', 0.17)]);
    // Las aletas van casi horizontales y con las puntas hacia arriba (como una cola que se hunde): así se leen como cola desde cualquier rumbo.
    const mitad = (sg, c1, pts, dz = 0, dy = 0) => pon(prisma(pts.map(([x, z]) => [sg * x, z]), 0.07, c1), 0, 0.68 + dy, dz, { rz: sg * 0.38 });
    const ALETA = [[0, -0.02], [0.07, 0], [0.22, 0.13], [0.66, 0.32], [0.62, 0.42], [0.19, 0.28], [0, 0.22]];
    const PUNTA = [[0.1, 0.02], [0.24, 0.14], [0.6, 0.3], [0.56, 0.34], [0.2, 0.22], [0.1, 0.16]];
    const cola = unir([
      pon(cilindro(0.055, 0.17, 0.72, 7, gris), 0, 0, 0), pon(cilindro(0.04, 0.12, 0.6, 7, claro), 0, 0, 0.035, { e: [0.6, 1, 0.5] }),
      mitad(1, gris, ALETA), mitad(-1, gris, ALETA), mitad(1, claro, PUNTA, 0.0, 0.06), mitad(-1, claro, PUNTA, 0.0, 0.06),
    ]);
    return emblema([mar, olas, roca(-0.55, -0.1, 0.12, '#8a8f93', 0.15, 0.7)], [movil(cola, (t, p) => { p.y = 0.1 + 0.03 * s(t * 1.2); p.rx = 0.07 * s(t * 0.9); p.rz = 0.06 * s(t * 0.7 + 1); })]);
  },

  /** Ensenada: rocas con un hueco por donde sube y baja un chorro de agua blanca. */
  bufadora() {
    const mar = disco(0.82, H('#3a93b8'), 0.14, 16);
    const rocas = unir([
      ...Array.from({ length: 6 }, (_, i) => { const [x, z] = enRueda(i, 6, 0.5, 0.3); return roca(x, z, 0.17 + (i % 3) * 0.04, i % 2 ? '#7a6d62' : '#5f544c', 0.14, 0.7); }),
      roca(0.66, 0.34, 0.12, '#6e6258', 0.14), roca(-0.62, -0.4, 0.14, '#6e6258', 0.14),
      pon(cilindro(0.15, 0.15, 0.05, 8, '#1f2c35'), 0, 0.14, 0),
    ]);
    const olas = unir([ola(0.15, 0.7, 0.18, 0, '#ffffff', 0.15), ola(-0.55, 0.5, 0.16, 0.6, '#e6f6fb', 0.15), ola(0.62, -0.25, 0.15, 2, '#ffffff', 0.15)]);
    const chorro = unir([
      cilindro(0.07, 0.13, 0.8, 8, '#ffffff'), pon(esfera(0.14, 3, 6, '#eef9ff'), 0, 0.86, 0), pon(esfera(0.09, 3, 6, '#ffffff'), 0.1, 0.76, 0.03), pon(esfera(0.09, 3, 6, '#ffffff'), -0.1, 0.72, -0.04),
    ]);
    return emblema([mar, rocas, olas], [movil(chorro, (t, p) => { p.y = 0.17; p.ey = 0.45 + 0.55 * (0.5 + 0.5 * s(t * 1.7)); p.x = 0.02 * s(t * 0.6); })]);
  },

  /** Hermosillo: un saguaro con brazos, flores y un halcón que da vueltas. */
  saguaro() {
    const verde = H('#3f8a4a'), verde2 = H('#4f9b56');
    const arena = disco(0.82, H('#e7c88a'), 0.12, 14);
    const cactus = unir([
      pon(cilindro(0.15, 0.18, 1.55, 8, verde), 0, 0.12, 0), pon(esfera(0.155, 3, 6, verde2), 0, 1.7, 0, { e: [1, 0.9, 1] }),
      pon(cilindro(0.09, 0.09, 0.4, 6, verde), -0.27, 0.8, 0, { rz: PI / 2 }), pon(cilindro(0.085, 0.09, 0.55, 6, verde), -0.46, 0.72, 0), pon(esfera(0.088, 3, 6, verde2), -0.46, 1.29, 0),
      pon(cilindro(0.08, 0.08, 0.34, 6, verde), 0.24, 1.0, 0, { rz: -PI / 2 }), pon(cilindro(0.075, 0.08, 0.42, 6, verde), 0.4, 0.92, 0), pon(esfera(0.078, 3, 6, verde2), 0.4, 1.33, 0),
      flor(0, 0, '#f08aa8', 1.84, 0.035), flor(-0.46, 0, '#f08aa8', 1.37, 0.03), flor(0.4, 0, '#f6c445', 1.4, 0.03),
    ]);
    const piso = unir([roca(0.5, 0.45, 0.14, '#b79c78', 0.12), roca(-0.45, 0.5, 0.1, '#c2a57f', 0.12), pon(esfera(0.1, 3, 6, '#5aa05a'), 0.2, 0.2, 0.55, { e: [1, 0.8, 1] }), pon(esfera(0.07, 3, 6, '#6aae62'), -0.1, 0.17, 0.62)]);
    return emblema([arena, cactus, piso], [movil(ave('#5b4636'), (t, p) => { const a = t * 0.7; p.x = 0.62 * c(a); p.z = 0.62 * s(a); p.y = 2.5 + 0.05 * s(t * 2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
  },

  /** Creel: dos paredes escalonadas de la barranca, un río y un trencito sobre el puente. */
  barranca() {
    const arena = disco(0.84, H('#d9b27a'), 0.12, 14);
    const cols = ['#b8602f', '#cf7f3f', '#e3a35b'];
    const pared = (lado) => unir([
      pon(caja(0.5, 0.3, 0.95, cols[0]), lado * 0.5, 0.12, 0), pon(caja(0.38, 0.28, 0.85, cols[1]), lado * 0.56, 0.42, 0.02), pon(caja(0.26, 0.25, 0.7, cols[2]), lado * 0.62, 0.7, 0.04),
      pino(lado * 0.62, 0.15, 0.3, '#3b7d45', '#2f6a3a', 0.95), pino(lado * 0.66, -0.2, 0.24, '#4c8d4f', '#3b7d45', 0.95),
    ]);
    const rio = unir([pon(caja(0.2, 0.02, 1.5, '#4aa8c9'), 0, 0.12, 0), pon(caja(0.08, 0.025, 0.5, '#8bd3e6'), 0.03, 0.12, 0.2)]);
    const puente = unir([pon(caja(1.15, 0.04, 0.12, '#6b4a2e'), 0, 0.91, 0.1), pon(caja(0.03, 0.12, 0.03, '#5a3d27'), -0.5, 0.95, 0.07), pon(caja(0.03, 0.12, 0.03, '#5a3d27'), 0.5, 0.95, 0.07)]);
    const tren = unir([pon(caja(0.17, 0.1, 0.09, '#c8553d'), 0.2, 0.95, 0.1), pon(caja(0.07, 0.06, 0.08, '#f2c14e'), 0.2, 1.05, 0.1), pon(caja(0.14, 0.09, 0.08, '#e9b64a'), 0, 0.95, 0.1), pon(caja(0.14, 0.09, 0.08, '#4f9b6a'), -0.17, 0.95, 0.1)]);
    return emblema([arena, pared(-1), pared(1), rio, puente], [movil(tren, (t, p) => { p.x = 0.2 * s(t * 0.5); })]);
  },

  /** Mazatlán: faro de bandas rojas y blancas sobre una roca, con una gaviota. */
  faro() {
    const mar = disco(0.82, H('#2f9fc6'), 0.14, 16);
    const rocas = unir([roca(0, 0, 0.36, '#7a7068', 0.13, 0.9), roca(0.4, 0.25, 0.2, '#6b625b', 0.13), roca(-0.38, 0.28, 0.18, '#85796f', 0.13), roca(0.1, -0.45, 0.16, '#6b625b', 0.13)]);
    const y0 = 0.52, band = [['#c8453b', 0.2, 0.185], ['#fbf4e6', 0.185, 0.17], ['#c8453b', 0.17, 0.155], ['#fbf4e6', 0.155, 0.14]];
    const torre = unir(band.map(([c1, r1, r2], i) => pon(cilindro(r2, r1, 0.3, 8, c1), 0, y0 + 0.3 * i, 0)));
    const top = y0 + 1.2;
    const farola = unir([
      pon(cilindro(0.2, 0.2, 0.04, 8, '#4a3f3a'), 0, top, 0), pon(cilindro(0.085, 0.085, 0.17, 6, '#ffe9a0'), 0, top + 0.04, 0),
      pon(cilindro(0, 0.12, 0.14, 6, '#8f2f2a'), 0, top + 0.21, 0), pon(esfera(0.03, 3, 5, '#4a3f3a'), 0, top + 0.37, 0),
      pon(caja(0.06, 0.1, 0.02, '#3a2f2a'), 0, y0, 0.2), pon(caja(0.04, 0.05, 0.02, '#3a4a5a'), 0, y0 + 0.5, 0.18),
    ]);
    const olas = unir([ola(0.55, 0.5, 0.18, 0.3, '#ffffff', 0.15), ola(-0.55, 0.45, 0.16, 2.8, '#e6f6fb', 0.15), ola(0.2, -0.65, 0.16, 0.1, '#ffffff', 0.15)]);
    return emblema([mar, rocas, torre, farola, olas], [movil(ave('#ffffff'), (t, p) => { const a = t * 0.8; p.x = 0.6 * c(a); p.z = 0.6 * s(a); p.y = 1.55 + 0.06 * s(t * 2.2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
  },

  /** Durango: tres pinos sobre roca que se mecen con el viento. */
  pinos() {
    const suelo = disco(0.83, H('#7aa35b'), 0.12, 14);
    const rocas = unir([roca(0, 0.05, 0.38, '#8a8d8f', 0.12, 0.8), roca(0.45, 0.3, 0.2, '#777b7e', 0.12), roca(-0.45, 0.35, 0.16, '#989b9c', 0.12), roca(0.1, 0.55, 0.12, '#7d8183', 0.12)]);
    const copas = unir([pino(-0.12, -0.05, 1.55, '#2f6b43', '#3a7d4d', 0.5), pino(0.2, 0.15, 1.2, '#3a7d4d', '#478d58', 0.5), pino(-0.3, 0.3, 0.95, '#2a5f3b', '#347a49', 0.4)]);
    return emblema([suelo, rocas], [movil(copas, (t, p) => { p.rz = 0.03 * s(t * 1.1); p.rx = 0.02 * s(t * 0.9 + 1); })]);
  },

  /** Torreón: el Cristo de las Noas con los brazos abiertos en lo alto de su cerro, y casitas de la ciudad al pie. */
  'cristo-noas'() {
    const blanco = '#f1ece2', blanco2 = '#ddd6c8';
    const base = disco(0.84, H('#c9b07a'), 0.12, 14);
    const cerro = unir([pon(cilindro(0.26, 0.74, 0.62, 9, '#a98b5f'), 0, 0.12, -0.08), pon(cilindro(0.3, 0.3, 0.04, 9, '#d9cfbd'), 0, 0.74, -0.08), pon(cilindro(0.05, 0.12, 0.3, 6, '#5f9b55'), 0.5, 0.12, -0.5)]);
    const casitas = [[-0.55, 0.42, '#f2d08a'], [-0.25, 0.62, '#e8a0a8'], [0.2, 0.62, '#f6efe2'], [0.52, 0.38, '#9fc9d9']].map(([x, z, c1], i) => pon(casa(0.18, 0.13, 0.16, c1, '#c8553d', 0.08), x, 0.12, z, { ry: i * 0.4 }));
    const cristo = unir([
      pon(cilindro(0.09, 0.11, 0.16, 8, blanco2), 0, 0.78, -0.08), pon(cilindro(0.06, 0.13, 0.6, 7, blanco), 0, 0.94, -0.08), pon(cilindro(0.05, 0.06, 0.16, 7, blanco), 0, 1.54, -0.08),
      pon(esfera(0.06, 3, 6, blanco), 0, 1.78, -0.08), pon(caja(0.6, 0.05, 0.06, blanco), 0, 1.64, -0.08), pon(prisma([[-0.28, 0], [-0.08, 0], [-0.1, -0.1], [-0.26, -0.05]], 0.04, blanco2), 0, 1.66, -0.06, { rx: -PI / 2 }), pon(prisma([[0.08, 0], [0.28, 0], [0.26, -0.05], [0.1, -0.1]], 0.04, blanco2), 0, 1.66, -0.06, { rx: -PI / 2 }),
    ]);
    return emblema([base, cerro, ...casitas, cristo], [movil(ave('#5b4636'), (t, p) => { const a = t * 0.6; p.x = 0.66 * c(a); p.z = 0.66 * s(a); p.y = 1.95 + 0.05 * s(t * 2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
  },

  /** Monterrey: el cerro de la Silla (dos picos con un hueco en medio) sobre la ciudad. */
  'cerro-silla'() {
    const base = disco(0.84, H('#86b35f'), 0.12, 14);
    const cerro = unir([
      pon(cilindro(0, 0.8, 0.85, 8, '#5f9e5a'), 0, 0.12, -0.08), pon(cilindro(0.1, 0.38, 0.95, 7, '#9a8678'), -0.3, 0.55, -0.1), pon(cilindro(0, 0.36, 1.45, 7, '#8b7768'), 0.3, 0.5, -0.12, { ry: 0.4 }),
      pon(cilindro(0, 0.14, 0.2, 6, '#c9bcae'), 0.3, 1.78, -0.12), pon(cilindro(0, 0.17, 0.15, 6, '#b8a99b'), -0.3, 1.42, -0.1, { e: [1, 0.6, 1] }),
    ]);
    const ciudad = unir([[-0.4, 0.55, '#e7d3a9'], [-0.15, 0.62, '#d9a091'], [0.1, 0.55, '#c8d4a3'], [0.35, 0.6, '#e8c58a'], [0.55, 0.45, '#d9a091']].map(([x, z, c1], i) => pon(caja(0.14, 0.12 + (i % 3) * 0.07, 0.12, c1), x, 0.12, z)));
    return emblema([base, cerro, ciudad], [movil(nube('#ffffff'), (t, p) => { p.x = 0.7 * s(t * 0.25); p.y = 1.55; p.z = 0.25; })]);
  },

  /** Ciudad Valles: una cascada de dos caídas que cae a una poza turquesa. */
  cascada() {
    const base = disco(0.84, H('#78b05e'), 0.12, 14);
    const farallon = unir([
      pon(caja(1.3, 1.35, 0.42, '#8f8a74'), 0, 0.12, -0.45), pon(caja(0.9, 0.55, 0.5, '#9d9680'), -0.05, 0.12, -0.2), pon(caja(0.5, 0.15, 0.2, '#6aa95a'), -0.35, 1.47, -0.45),
      pon(esfera(0.2, 3, 6, '#4f9a55'), -0.45, 1.52, -0.4, { e: [1, 0.8, 1] }), pon(esfera(0.18, 3, 6, '#5faa5c'), 0.4, 1.5, -0.45, { e: [1, 0.8, 1] }), pon(esfera(0.17, 3, 6, '#4f9a55'), 0.5, 0.75, -0.1, { e: [1, 0.8, 1] }),
    ]);
    const agua = unir([
      pon(caja(0.28, 0.72, 0.04, '#d6f3fa'), 0.05, 0.76, -0.22), pon(caja(0.26, 0.5, 0.04, '#bfeaf5'), 0.05, 0.14, 0.07),
      pon(cilindro(0.5, 0.52, 0.03, 12, '#3ec9c0'), 0.05, 0.12, 0.3),
    ]);
    const rocas = unir([roca(-0.5, 0.35, 0.14, '#807a68', 0.12), roca(0.6, 0.4, 0.12, '#8f8a74', 0.12), pon(esfera(0.13, 3, 6, '#4f9a55'), -0.55, 0.25, 0.0, { e: [1, 0.8, 1] })]);
    const espuma = unir([pon(esfera(0.09, 3, 5, '#ffffff'), -0.08, 0.1, 0), pon(esfera(0.08, 3, 5, '#eef9ff'), 0.1, 0.12, 0.05), pon(esfera(0.07, 3, 5, '#ffffff'), 0.02, 0.13, -0.08)]);
    const brillo = pon(caja(0.1, 0.18, 0.045, '#ffffff'), 0, 0, 0);
    return emblema([base, farallon, agua, rocas], [
      movil(espuma, (t, p) => { p.x = 0.05; p.z = 0.1; p.y = 0.13; const k = 1 + 0.18 * s(t * 3); p.ex = p.ey = p.ez = k; }),
      movil(brillo, (t, p) => { const f = (t * 0.7) % 1; p.x = 0.05; p.y = 0.14 + 0.45 * (1 - f); p.z = 0.075; p.ey = Math.max(0.05, s(PI * f)); }),
    ]);
  },

  /** Zacatecas: catedral de cantera rosa con dos torres y palomas. */
  catedral() {
    const base = disco(0.84, H('#dccaa6'), 0.12, 14);
    const rosa = '#dc8b94', rosaOsc = '#c4707b', cr = '#fff1d0';
    const edificio = unir([
      pon(caja(0.62, 0.78, 0.5, rosa), 0, 0.12, 0), pon(dosAguas(0.64, 0.5, 0.2, '#b05a6a'), 0, 0.9, 0),
      pon(caja(0.2, 1.1, 0.24, rosa), -0.37, 0.12, 0.08), pon(caja(0.2, 1.1, 0.24, rosa), 0.37, 0.12, 0.08),
      pon(pir(0.24, 0.28, 0.34, '#a8485a'), -0.37, 1.22, 0.08), pon(pir(0.24, 0.28, 0.34, '#a8485a'), 0.37, 1.22, 0.08),
      pon(caja(0.02, 0.1, 0.02, '#e9b53f'), -0.37, 1.56, 0.08), pon(caja(0.07, 0.02, 0.02, '#e9b53f'), -0.37, 1.6, 0.08), pon(caja(0.02, 0.1, 0.02, '#e9b53f'), 0.37, 1.56, 0.08), pon(caja(0.07, 0.02, 0.02, '#e9b53f'), 0.37, 1.6, 0.08),
      pon(caja(0.2, 0.34, 0.03, '#4a3228'), 0, 0.12, 0.26), pon(cilindro(0.1, 0.1, 0.03, 8, '#4a3228'), 0, 0.46, 0.26, { rx: PI / 2 }),
      pon(cilindro(0.08, 0.08, 0.03, 8, cr), 0, 0.72, 0.26, { rx: PI / 2 }), pon(caja(0.1, 0.16, 0.025, rosaOsc), -0.37, 0.7, 0.21), pon(caja(0.1, 0.16, 0.025, rosaOsc), 0.37, 0.7, 0.21),
      pon(caja(0.5, 0.05, 0.12, '#cdb995'), 0, 0.12, 0.34), pon(caja(0.4, 0.05, 0.08, '#bfa982'), 0, 0.17, 0.32),
    ]);
    return emblema([base, edificio], [movil(unir([pon(ave('#fffdf4'), 0.55, 0, 0), pon(ave('#e7e3d6'), -0.5, 0.06, 0.1, { ry: PI })]), (t, p) => { p.y = 1.55 + 0.05 * s(t * 1.7); p.ry = t * 0.6; })]);
  },

  /** Guadalajara: la Minerva de bronce sobre su pedestal, en medio de la fuente de la glorieta. */
  minerva() {
    const piedra = '#e8dcc0', bronce = '#5e6c57', bronce2 = '#728068';
    const base = unir([disco(0.84, H('#8f8d86'), 0.1, 14), pon(cilindro(0.66, 0.68, 0.05, 14, '#7fb26a'), 0, 0.1, 0), pon(cilindro(0.5, 0.52, 0.1, 10, piedra), 0, 0.12, 0), pon(cilindro(0.45, 0.45, 0.03, 10, '#5fb8d6'), 0, 0.2, 0)]);
    const pedestal = unir([pon(caja(0.3, 0.12, 0.3, '#efe4ca'), 0, 0.2, 0), pon(caja(0.22, 0.62, 0.22, piedra), 0, 0.32, 0), pon(caja(0.28, 0.06, 0.28, '#efe4ca'), 0, 0.94, 0), pon(caja(0.2, 0.08, 0.2, piedra), 0, 1.0, 0)]);
    const figura = unir([
      pon(cilindro(0.06, 0.11, 0.42, 7, bronce), 0, 1.08, 0), pon(cilindro(0.045, 0.06, 0.16, 6, bronce2), 0, 1.5, 0), pon(esfera(0.055, 3, 6, bronce2), 0, 1.71, 0),
      pon(prisma([[-0.03, 0], [0.03, 0], [0.04, 0.07], [-0.04, 0.05]], 0.012, bronce), 0, 1.74, 0, { rx: -PI / 2, ry: PI / 2 }),
      pon(cilindro(0.01, 0.012, 0.95, 4, bronce), 0.09, 1.08, 0.02), pon(cilindro(0, 0.025, 0.07, 4, bronce2), 0.09, 2.03, 0.02), pon(cilindro(0.018, 0.02, 0.2, 4, bronce2), 0.05, 1.5, 0.02, { rz: -0.5 }),
      pon(cilindro(0.11, 0.11, 0.025, 10, bronce2), -0.11, 1.25, 0.02, { rz: PI / 2 }),
    ]);
    const chorro = unir([pon(cilindro(0.015, 0.03, 0.2, 5, '#e6f6fb'), 0, 0, 0), pon(esfera(0.04, 2, 5, '#ffffff'), 0, 0.2, 0)]);
    const fuentes = [0, 1, 2].map((k) => movil(chorro, (t, p) => { const a = (k * TAU) / 3 + 0.5; p.x = 0.36 * c(a); p.z = 0.36 * s(a); p.y = 0.2; p.ey = 0.75 + 0.25 * s(t * 2.2 + k); }));
    return emblema([base, pedestal, figura], fuentes);
  },

  /** Pátzcuaro: un oyamel lleno de mariposas monarca que aletean. */
  mariposas() {
    const base = disco(0.84, H('#82b865'), 0.12, 14);
    const arbol = unir([
      pon(cilindro(0.1, 0.15, 1.0, 6, '#6b4a2f'), 0, 0.12, 0), pon(esfera(0.5, 3, 7, '#2f6b45'), 0, 1.25, 0, { e: [1.2, 0.8, 1.2] }), pon(esfera(0.34, 3, 6, '#3a7d4d'), -0.32, 1.0, 0.12), pon(esfera(0.3, 3, 6, '#2a5f3b'), 0.34, 1.05, -0.1),
      pon(esfera(0.1, 3, 5, '#f08a24'), 0.1, 1.0, 0.45), pon(esfera(0.09, 3, 5, '#e87a1c'), -0.22, 0.95, 0.4), pon(esfera(0.08, 3, 5, '#f39a35'), 0.4, 1.35, 0.3),
      flor(0.5, 0.5, '#f6c445', 0.13), flor(-0.5, 0.55, '#f08aa8', 0.13), flor(0.62, -0.1, '#ffffff', 0.13), flor(-0.6, 0.0, '#f6c445', 0.13),
    ]);
    const vuelo = (r, alto, v, ph, c1) => movil(mariposa(c1), (t, p) => {
      const a = t * v + ph; p.x = r * c(a); p.z = r * s(a) * 0.8 + 0.1; p.y = alto + 0.1 * s(t * 2.1 + ph); p.ry = -a - PI / 2; p.ex = 0.45 + 0.55 * Math.abs(s(t * 11 + ph));
    });
    return emblema([base, arbol], [vuelo(0.65, 1.1, 0.8, 0, '#f08a24'), vuelo(0.5, 1.5, -1.0, 2, '#f39a35'), vuelo(0.7, 0.8, 0.9, 4, '#e87a1c')]);
  },

  /** CDMX: la columna de la Independencia con el ángel dorado y palomas. */
  angel() {
    const piedra = '#e8dcc0', oro = '#e9b53f';
    const base = unir([disco(0.84, H('#d6cbb2'), 0.1, 10), pon(cilindro(0.66, 0.74, 0.1, 8, piedra), 0, 0.1, 0, { ry: 0.4 }), pon(cilindro(0.5, 0.56, 0.1, 8, '#efe4ca'), 0, 0.2, 0, { ry: 0.4 }), pon(cilindro(0.34, 0.4, 0.14, 8, piedra), 0, 0.3, 0, { ry: 0.4 })]);
    const col = unir([
      pon(caja(0.34, 0.5, 0.34, '#efe4ca'), 0, 0.44, 0), pon(caja(0.4, 0.06, 0.4, piedra), 0, 0.94, 0), pon(cilindro(0.1, 0.12, 1.45, 8, '#f3e9d0'), 0, 1.0, 0), pon(cilindro(0.16, 0.12, 0.1, 8, piedra), 0, 2.45, 0),
      pon(caja(0.09, 0.24, 0.02, '#cdb995'), 0, 0.55, 0.18), pon(caja(0.09, 0.24, 0.02, '#cdb995'), 0, 0.55, -0.18),
    ]);
    const figura = unir([
      pon(cilindro(0.04, 0.09, 0.34, 6, oro), 0, 2.55, 0), pon(esfera(0.065, 3, 5, oro), 0, 2.93, 0), pon(hoja(0.34, 0.16, oro, 0.025), 0.05, 2.78, -0.02, { ry: PI / 2 + 0.45, rx: -0.5 }), pon(hoja(0.34, 0.16, oro, 0.025), -0.05, 2.78, -0.02, { ry: -PI / 2 - 0.45, rx: -0.5 }),
      pon(cilindro(0.015, 0.015, 0.22, 4, oro), 0.1, 2.8, 0.03, { rz: -0.4 }), pon(esfera(0.045, 3, 5, '#4f9b56'), 0.17, 3.03, 0.03, { e: [1.4, 0.5, 1.4] }),
    ]);
    const paloma = (r, alto, v, ph) => movil(ave('#fffdf4'), (t, p) => { const a = t * v + ph; p.x = r * c(a); p.z = r * s(a); p.y = alto + 0.05 * s(t * 2 + ph); p.ry = -a - PI / 2; p.rz = 0.15; });
    return emblema([base, col, figura], [paloma(0.7, 1.4, 0.7, 0), paloma(0.6, 1.9, -0.8, 2)]);
  },

  /** Pachuca: los prismas de basalto (columnas de seis lados) con una cascada al lado. */
  prismas() {
    const base = disco(0.84, H('#86a86a'), 0.12, 14);
    const gris = ['#6f7f8a', '#8d9aa3', '#7a8993', '#5f6e78'];
    const cols = [[-0.28, -0.1, 1.5, 0.15], [-0.05, -0.18, 1.25, 0.14], [0.2, -0.12, 1.0, 0.15], [-0.18, 0.1, 0.8, 0.14], [0.08, 0.06, 0.6, 0.13], [0.3, 0.12, 0.42, 0.13], [-0.42, 0.14, 0.5, 0.12]];
    const pil = cols.map(([x, z, h, r], i) => pon(cilindro(r, r, h, 6, gris[i % 4]), x, 0.12, z, { ry: i }));
    const cascada = unir([pon(caja(0.16, 0.8, 0.05, '#d6f3fa'), 0.5, 0.35, -0.12), pon(cilindro(0.3, 0.32, 0.03, 10, '#4cc3c0'), 0.55, 0.12, 0.2), pon(caja(0.3, 0.9, 0.22, '#7a8c77'), 0.55, 0.12, -0.3)]);
    const brillo = pon(caja(0.08, 0.16, 0.055, '#ffffff'), 0, 0, 0);
    return emblema([base, ...pil, cascada, roca(-0.6, 0.45, 0.13, '#8a8d8f', 0.12), roca(0.2, 0.55, 0.1, '#777b7e', 0.12)], [movil(brillo, (t, p) => { const f = (t * 0.6) % 1; p.x = 0.5; p.z = -0.095; p.y = 0.2 + 0.7 * (1 - f); p.ey = Math.max(0.05, s(PI * f)); })]);
  },

  /** Puebla: el Popocatépetl con su humito y la Iztaccíhuatl dormida. */
  volcanes() {
    const base = disco(0.84, H('#86b062'), 0.12, 14);
    const popo = unir([
      pon(cilindro(0.12, 0.5, 1.45, 8, '#8a6f5e'), -0.3, 0.12, 0.05), pon(cilindro(0.14, 0.2, 0.3, 8, '#fbfbfb'), -0.3, 1.27, 0.05, { ry: 0.2 }), pon(cilindro(0.09, 0.09, 0.04, 8, '#3a2e2a'), -0.3, 1.58, 0.05),
      pon(cilindro(0.2, 0.42, 0.3, 8, '#6aa05e'), -0.3, 0.12, 0.05),
    ]);
    const izta = unir([
      pon(cilindro(0, 0.3, 0.9, 7, '#9a7f6c'), 0.3, 0.12, -0.05, { e: [1.5, 1, 0.8] }), pon(cilindro(0, 0.2, 0.7, 6, '#8a6f5e'), 0.58, 0.12, -0.1, { e: [1.3, 1, 0.8] }), pon(cilindro(0, 0.22, 0.55, 6, '#9a7f6c'), 0.05, 0.12, -0.1, { e: [1.4, 1, 0.8] }),
      pon(cilindro(0, 0.16, 0.26, 7, '#ffffff'), 0.3, 0.76, -0.05, { e: [1.5, 1, 0.8] }), pon(cilindro(0, 0.11, 0.16, 6, '#ffffff'), 0.58, 0.66, -0.1, { e: [1.3, 1, 0.8] }),
    ]);
    const verde = unir([pino(0.45, 0.45, 0.4, '#3a7d4d', '#478d58'), pino(0.0, 0.5, 0.34, '#2f6b43', '#3a7d4d'), pino(-0.55, 0.45, 0.3, '#478d58', '#3a7d4d')]);
    return emblema([base, popo, izta, verde], [movil(humo(4, 0.1, '#d4d0cc', 0.6), (t, p) => { p.x = -0.3 + 0.06 * s(t * 0.9); p.y = 1.6; p.z = 0.05; p.ey = 0.85 + 0.2 * s(t * 1.3); p.rz = 0.08 * s(t * 0.8); })]);
  },

  /** Veracruz: un velero que se mece junto al muelle de madera. */
  velero() {
    const mar = disco(0.83, H('#2f9fc6'), 0.14, 16);
    const muelle = unir([pon(caja(0.9, 0.05, 0.24, '#8a5d3a'), -0.25, 0.3, 0.55), ...[-0.62, -0.28, 0.06].flatMap((x) => [pon(caja(0.05, 0.3, 0.05, '#5a3d27'), x, 0.1, 0.46), pon(caja(0.05, 0.3, 0.05, '#5a3d27'), x, 0.1, 0.64)]), pon(caja(0.1, 0.18, 0.1, '#e9b64a'), 0.15, 0.35, 0.55)]);
    const olas = unir([ola(0.5, -0.1, 0.2, 0.2, '#ffffff', 0.15), ola(-0.5, -0.3, 0.2, 2.4, '#e6f6fb', 0.15), ola(0.1, -0.6, 0.18, 0, '#ffffff', 0.15), ola(-0.1, 0.1, 0.12, 0.6, '#e6f6fb', 0.15)]);
    const barco = unir([
      prisma([[-0.17, 0.3], [0.17, 0.3], [0.2, -0.1], [0, -0.46], [-0.2, -0.1]], 0.13, '#c8553d'), pon(prisma([[-0.15, 0.27], [0.15, 0.27], [0.17, -0.1], [0, -0.4], [-0.17, -0.1]], 0.03, '#f4ead2'), 0, 0.13, 0),
      pon(cilindro(0.015, 0.02, 1.2, 4, '#6b4a2e'), 0, 0.13, 0), pon(prisma([[0, 0], [0.34, 0], [0, 1.0]], 0.015, '#fffaf0'), 0.02, 0.2, 0.0, { rx: -PI / 2, ry: -PI / 2 }),
      pon(prisma([[0, 0], [0.26, 0], [0, 0.78]], 0.015, '#f2c14e'), -0.02, 0.22, -0.02, { rx: -PI / 2, ry: PI / 2 }), pon(caja(0.14, 0.08, 0.12, '#fffaf0'), 0, 0.13, 0.17),
    ]);
    return emblema([mar, muelle, olas, pon(ave('#ffffff'), -0.62, 0.45, 0.46)], [movil(pon(barco, 0, -0.1, 0, { ry: 0 }), (t, p) => { p.x = 0.2; p.z = -0.1; p.y = 0.12 + 0.03 * s(t * 1.4); p.rz = 0.07 * s(t * 1.1); p.rx = 0.04 * s(t * 0.9 + 1); })]);
  },

  /** Oaxaca: el árbol del Tule, enorme y de tronco ancho, con dos personitas al pie. */
  tule() {
    const base = disco(0.84, H('#86b55f'), 0.12, 14);
    const arbol = unir([
      pon(cilindro(0.3, 0.4, 0.8, 10, '#8b6a48'), 0, 0.12, 0), ...[0, 1, 2, 3].map((i) => { const [x, z] = enRueda(i, 4, 0.36, 0.5); return pon(caja(0.14, 0.24, 0.14, '#7d5e3f'), x, 0.12, z, { ry: i * 0.8 }); }),
      pon(esfera(0.6, 3, 7, '#3f8a4a'), 0, 1.35, 0, { e: [1.15, 0.78, 1.15] }), pon(esfera(0.4, 3, 6, '#4f9b56'), -0.4, 1.15, 0.18), pon(esfera(0.38, 3, 6, '#357b40'), 0.42, 1.2, -0.12), pon(esfera(0.34, 3, 6, '#4f9b56'), 0.1, 1.2, 0.42),
    ]);
    const gente = unir([[0.5, 0.42, '#c8553d'], [0.64, 0.3, '#2e8b83']].flatMap(([x, z, c1]) => [pon(cilindro(0.025, 0.045, 0.14, 5, c1), x, 0.12, z), pon(esfera(0.035, 3, 5, '#b9785a'), x, 0.3, z)]));
    return emblema([base, arbol, gente, flor(-0.6, 0.45, '#f6c445', 0.13), flor(-0.5, 0.55, '#f08aa8', 0.13)], [movil(pon(esfera(0.06, 3, 5, '#4f9b56'), 0, 0, 0), (t, p) => { p.x = 0.05; p.y = 1.95 + 0.03 * s(t * 1.2); p.z = 0.1; })]);
  },

  /** Mérida: una pirámide escalonada de cuatro lados con su templo y escaleras. */
  piramide() {
    const base = disco(0.84, H('#78ab58'), 0.12, 14);
    const piedra = '#d8cba6', piedra2 = '#c4b58a';
    const tiers = [0.95, 0.82, 0.69, 0.56, 0.43].map((w, i) => pon(caja(w, 0.17, w, i % 2 ? piedra2 : piedra), 0, 0.12 + 0.17 * i, 0));
    const top = 0.12 + 0.17 * 5;
    const rampa = (z0, y0, z1, y1) => { const dz = z1 - z0, dy = y1 - y0, L = Math.hypot(dz, dy); return pon(caja(0.2, 0.04, L, '#ece2c2'), 0, (y0 + y1) / 2, (z0 + z1) / 2 + 0.02, { rx: Math.atan2(dy / L, -dz / L), e: [1, 1, 1] }); };
    const front = unir([0, 1, 2, 3].map((i) => pon(rampa(0.478, 0.12, 0.215, top - 0.02), 0, 0, 0, { ry: (i * PI) / 2 })));
    const templo = unir([pon(caja(0.3, 0.22, 0.3, piedra), 0, top, 0), pon(caja(0.34, 0.05, 0.34, piedra2), 0, top + 0.22, 0), pon(caja(0.12, 0.08, 0.04, '#3b3028'), 0, top, 0.15), pon(caja(0.18, 0.1, 0.1, piedra2), 0, top + 0.27, 0)]);
    const selva = unir([pon(esfera(0.18, 3, 6, '#3f8a4a'), 0.65, 0.3, 0.4, { e: [1, 1.2, 1] }), pon(esfera(0.15, 3, 6, '#4f9b56'), -0.65, 0.28, 0.3, { e: [1, 1.2, 1] }), pon(esfera(0.16, 3, 6, '#357b40'), -0.55, 0.28, -0.5, { e: [1, 1.2, 1] })]);
    return emblema([base, ...tiers, front, templo, selva], [movil(ave('#d9a35a'), (t, p) => { const a = t * 0.7; p.x = 0.65 * c(a); p.z = 0.65 * s(a); p.y = 1.5 + 0.05 * s(t * 2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
  },

  /** San Cristóbal: el cañón del Sumidero con su río y una lanchita. */
  canon() {
    const base = disco(0.84, H('#8aa86a'), 0.12, 14);
    const lado = (l) => unir([
      pon(caja(0.34, 1.35, 0.5, '#8d9a78'), l * 0.55, 0.12, -0.3), pon(caja(0.3, 1.0, 0.45, '#a39a84'), l * 0.52, 0.12, 0.2), pon(caja(0.22, 1.55, 0.3, '#7d8f6b'), l * 0.62, 0.12, -0.05), pon(caja(0.2, 0.5, 0.25, '#b0a78f'), l * 0.45, 0.12, 0.55),
      pino(l * 0.5, 0.2, 0.3, '#3b7d45', '#2f6a3a', 1.12), pino(l * 0.55, -0.35, 0.34, '#2f6a3a', '#3b7d45', 1.47), pino(l * 0.45, 0.55, 0.22, '#3b7d45', '#4c8d4f', 0.62),
    ]);
    const rio = unir([pon(caja(0.34, 0.02, 1.6, '#3f9fc7'), 0, 0.12, 0), pon(caja(0.08, 0.025, 0.5, '#8bd3e6'), -0.05, 0.12, -0.2)]);
    return emblema([base, lado(-1), lado(1), rio], [movil(lancha('#c8553d', '#ffffff', 0.85), (t, p) => { p.x = 0.04 * s(t * 0.8); p.z = 0.55 * s(t * 0.35); p.y = 0.13 + 0.012 * s(t * 2.5); p.ry = c(t * 0.35) > 0 ? PI : 0; })]);
  },

  /** Bacalar: la laguna de siete colores (aros de turquesa), una palma y un muelle. */
  laguna() {
    const base = disco(0.84, H('#f1e5bd'), 0.12, 14);
    const aros = unir([pon(cilindro(0.68, 0.68, 0.03, 10, '#9ae9e0'), 0, 0.12, 0), pon(cilindro(0.5, 0.5, 0.03, 10, '#4fd0d0'), 0, 0.15, 0), pon(cilindro(0.33, 0.33, 0.03, 8, '#269fd1'), 0, 0.18, 0), pon(cilindro(0.17, 0.17, 0.03, 6, '#2a62b8'), 0, 0.21, 0)]);
    const orilla = unir([palma(-0.55, 0.35, 0.8, 0.5, 0.16, undefined, undefined, 0.12, 5), palma(-0.62, 0.05, 0.6, 2.2, 0.16, undefined, undefined, 0.12, 5), pon(caja(0.5, 0.04, 0.1, '#8a5d3a'), 0.4, 0.2, 0.62, { ry: -0.5 }), pon(caja(0.04, 0.16, 0.04, '#5a3d27'), 0.2, 0.12, 0.7), pon(caja(0.04, 0.16, 0.04, '#5a3d27'), 0.58, 0.12, 0.45), roca(0.6, -0.3, 0.1, '#c9bda0', 0.12)]);
    const onda = toro(0.4, 0.015, 3, 9, '#ffffff');
    return emblema([base, aros, orilla], [movil(onda, (t, p) => { const k = 0.6 + 0.4 * (0.5 + 0.5 * s(t * 0.8)); p.y = 0.23; p.ex = p.ez = k; })]);
  },
};

// ------------------------------------------------------------------ las 12 familias de los destinos (4 variantes cada una)
/** Bolita barata (bipirámide de 6 lados) para piedritas, brasas, humo y flores. */
const bola = (x, y, z, r, c1, e = [1, 1, 1]) => pon(esfera(r, 2, 6, c1), x, y, z, { e });
/** Árbol redondo de copa de dos bolas. */
const arbol = (x, z, h, verde, verde2, base = 0.12) => unir([
  pon(caja(0.07, h * 0.5, 0.07, '#6b4426'), x, base, z), pon(esfera(h * 0.3, 3, 6, verde), x, base + h * 0.7, z, { e: [1, 0.85, 1] }), pon(esfera(h * 0.2, 3, 5, verde2 || verde), x + h * 0.14, base + h * 0.62, z + h * 0.08),
]);
/** Muelle de tablones sobre postes, de x0 a x1 en la fila z. */
const muelle = (x0, x1, z, c1 = '#8a5d3a') => {
  const w = x1 - x0, xm = (x0 + x1) / 2, pts = [x0 + 0.04, xm, x1 - 0.04];
  return unir([pon(caja(w, 0.045, 0.2, c1), xm, 0.3, z), ...pts.flatMap((x) => [pon(caja(0.05, 0.2, 0.05, '#5a3d27'), x, 0.12, z - 0.08), pon(caja(0.05, 0.2, 0.05, '#5a3d27'), x, 0.12, z + 0.08)])]);
};
/** Vela triangular de pie sobre el casco (origen en la cubierta). */
const vela = (alto, c1) => pon(prisma([[0, 0], [alto * 0.38, 0], [0, alto]], 0.015, c1), 0, 0, 0, { rx: -PI / 2, ry: -PI / 2 });

export const FAMILIAS_FN = {
  /** Casitas de teja con la torre de su iglesia. */
  pueblo(v) {
    const pa = [['#f4e6c8', '#f2c9a0', '#e9a99a'], ['#f6d9e0', '#f4e8a8', '#cde4f0'], ['#ecc98e', '#e8b07c', '#f4e2c0'], ['#f5f2ea', '#c9dcef', '#f0e0c0']][v];
    const te = ['#c8553d', '#b6482f', '#9f3f2c', '#2e6f8f'][v], su = ['#8fbf6a', '#a8c673', '#7fb069', '#9cc47a'][v];
    const e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(su), 0.12, 14);
    const igl = unir([
      pon(caja(0.36, 0.42, 0.44, acl(pa[0], 0.05)), -0.05 * e, 0.12, -0.3), pon(dosAguas(0.38, 0.44, 0.14, te), -0.05 * e, 0.54, -0.3), pon(caja(0.16, 0.8, 0.16, pa[0]), 0.17 * e, 0.12, -0.4), pon(pir(0.2, 0.2, 0.26, te), 0.17 * e, 0.92, -0.4),
      pon(caja(0.02, 0.12, 0.02, '#e9b53f'), 0.17 * e, 1.17, -0.4), pon(caja(0.07, 0.02, 0.02, '#e9b53f'), 0.17 * e, 1.22, -0.4), pon(caja(0.07, 0.1, 0.02, '#4a3228'), 0.17 * e, 0.78, -0.31),
    ]);
    const casas = unir([[-0.45, 0.12, 0.3, 0.24, 0.28, 0.3], [0.4, 0.28, 0.28, 0.2, 0.26, -0.3], [-0.05, 0.6, 0.3, 0.22, 0.26, 0.1]].map(([x, z, w, h, d, ry], i) => pon(casa(w, h, d, pa[i], te, 0.18), x * e, 0.12, z, { ry: ry * e + v * 0.1 })));
    return emblema([base, igl, casas, pon(caja(0.06, 0.2, 0.06, '#8a7f74'), -0.4 * e, 0.36, 0.1), arbol(0.55 * e, -0.35, 0.5, '#4f9b56', '#5faa5c'), flor(-0.1 * e, 0.35, v % 2 ? '#f08aa8' : '#f6c445', 0.13)],
      [movil(humo(3, 0.06, '#e4e0dc', 0.35), (t, p) => { p.x = -0.4 * e; p.y = 0.58; p.z = 0.1; p.ey = 0.8 + 0.25 * s(t * 1.1); p.rz = 0.1 * s(t * 0.8); })]);
  },

  /** Cabañas de troncos entre pinos, con fogata y humo (Mazamitla). */
  cabanas(v) {
    const pi = [['#2f6b43', '#3a7d4d'], ['#285c52', '#33766a'], ['#7f9a3f', '#9fb44d'], ['#c9822a', '#d9a03a']][v];
    const mad = [['#a0643a', '#8a5230'], ['#b9854f', '#9c6a3a'], ['#c49a6c', '#a97f52'], ['#8a5a3a', '#74482c']][v], tej = ['#b33f2e', '#56677a', '#2f6f5e', '#8c3a2a'][v];
    const e = v % 2 ? -1 : 1; // las variantes 1 y 3 van espejadas
    const base = disco(0.84, H(['#76ad62', '#62a06a', '#8fb25e', '#a8a85c'][v]), 0.12, 14);
    // Cabaña: hiladas de troncos que se cruzan en las esquinas, techo de dos aguas, chimenea, puerta y ventana encendida.
    const cab = (w, d, n, ry, x, z) => pon(unir([
      ...Array.from({ length: n }, (_, k) => pon(caja(w + (k % 2 ? 0.07 : 0), 0.085, d + (k % 2 ? 0 : 0.07), mad[k % 2]), 0, 0.085 * k, 0)),
      pon(dosAguas(w + 0.1, d + 0.1, 0.22, tej), 0, 0.085 * n, 0), pon(caja(0.07, 0.28, 0.07, '#8a7f74'), w * 0.25, 0.085 * n + 0.04, -d * 0.2),
      pon(caja(w * 0.26, 0.085 * n * 0.62, 0.02, '#4a2f1e'), 0, 0, d / 2 + 0.04), pon(caja(0.075, 0.075, 0.02, '#ffd978'), w * 0.33, 0.085 * n * 0.45, d / 2 + 0.04),
    ]), x, 0.12, z, { ry });
    const pinos = unir([pino(-0.6 * e, -0.3, 1.25, pi[0], pi[1]), pino(-0.02 * e, -0.58, 1.1, pi[1], pi[0]), pino(0.62 * e, -0.38, 0.95, pi[0], pi[1]), pino(-0.66 * e, 0.36, 0.7, pi[1], pi[0])]);
    const fuego = unir([bola(0.12 * e - 0.09, 0.17, 0.56, 0.06, '#8a8d8f', [1, 0.8, 1]), bola(0.12 * e + 0.09, 0.17, 0.58, 0.06, '#777b7e', [1, 0.8, 1]), pon(caja(0.14, 0.03, 0.03, '#5a3a22'), 0.12 * e, 0.14, 0.57, { ry: 0.5 }), pon(caja(0.14, 0.03, 0.03, '#6b4426'), 0.12 * e, 0.17, 0.57, { ry: -0.6 })]);
    const detalle = [
      () => unir([pon(caja(0.03, 0.34, 0.03, '#5a3d27'), 0.52 * e, 0.12, 0.5), pon(esfera(0.05, 2, 6, '#ffd978'), 0.52 * e, 0.5, 0.5)]),                                                      // farol
      () => unir([pon(caja(0.14, 0.05, 0.08, mad[0]), 0.52 * e, 0.12, 0.45), pon(caja(0.14, 0.05, 0.08, mad[1]), 0.52 * e, 0.17, 0.45), pon(caja(0.14, 0.05, 0.08, mad[0]), 0.52 * e, 0.22, 0.45)]),   // leña
      () => unir([pon(caja(0.03, 0.2, 0.03, '#5a3d27'), 0.52 * e, 0.12, 0.5), pon(caja(0.2, 0.1, 0.02, '#c9a56a'), 0.52 * e, 0.24, 0.5)]),                                                             // letrero
      () => unir([bola(0.48 * e, 0.17, 0.5, 0.06, '#f08a24', [1, 0.8, 1]), bola(0.6 * e, 0.16, 0.54, 0.05, '#e87a1c', [1, 0.8, 1])]),                                                                  // calabazas
    ][v]();
    return emblema([base, cab(0.44, 0.36, 4, -0.3 * e, -0.2 * e, 0.04), cab(0.34, 0.28, 4, 0.45 * e, 0.38 * e, 0.0), pinos, fuego, detalle], [
      movil(cilindro(0, 0.05, 0.15, 5, '#f59a2a'), (t, p) => { p.x = 0.12 * e; p.y = 0.17; p.z = 0.57; p.ey = 0.8 + 0.3 * s(t * 8) * s(t * 5.3); }),
      movil(humo(3, 0.055, '#d9d5d1', 0.34), (t, p) => { p.x = 0.12 * e; p.y = 0.3; p.z = 0.57; p.ey = 0.85 + 0.2 * s(t * 1.2); p.rz = 0.12 * s(t * 0.9); }),
    ]);
  },

  /** Palmeras, olas y una lanchita en una playa. */
  playa(v) {
    const mar = ['#3cc3d0', '#2fa0d6', '#52d1c0', '#2f8fcf'][v], arena = ['#f2dca4', '#f6e2b0', '#eed59a', '#f4e3b8'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(mar), 0.12, 14);
    const isla = unir([pon(cilindro(0.5, 0.55, 0.08, 10, arena), -0.18 * e, 0.12, -0.08), palma(-0.3 * e, -0.15, 0.85, 0.6 * e, 0.18, v === 2 ? '#4aa84f' : '#3f9a4f'), palma(-0.08 * e, 0.02, 0.68, -0.9 * e, 0.2, '#4aa84f'), roca(-0.45 * e, 0.2, 0.08, '#b9ae97', 0.18)]);
    const sombrilla = v % 2 === 1 ? unir([pon(caja(0.025, 0.4, 0.025, '#ffffff'), 0.1 * e, 0.2, 0.2), pon(cilindro(0, 0.2, 0.12, 6, v === 1 ? '#e8553d' : '#f6c445'), 0.1 * e, 0.55, 0.2)]) : pon(caja(0.22, 0.04, 0.1, '#f5ece0'), 0.1 * e, 0.2, 0.22, { ry: 0.3 });
    const olas = unir([ola(0.4 * e, 0.45, 0.2, 0.3, '#ffffff', 0.13), ola(0.55 * e, -0.25, 0.18, 2.4, '#e6f6fb', 0.13), ola(-0.2 * e, 0.68, 0.16, 0.1, '#ffffff', 0.13)]);
    return emblema([base, isla, sombrilla, olas], [movil(lancha(['#e8553d', '#2e8b83', '#f6c445', '#7a4fbf'][v]), (t, p) => { p.x = 0.5 * e; p.z = 0.1; p.y = 0.13 + 0.02 * s(t * 1.5); p.rz = 0.07 * s(t * 1.1); p.ry = 0.5 * s(t * 0.3) + (e < 0 ? 0.5 : -0.5); })]);
  },

  /** Muelle y barquitos en una bahía. */
  bahia(v) {
    const mar = ['#2f9fc6', '#3a86c8', '#2fb0b8', '#4a9bd4'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(mar), 0.14, 14);
    const bodega = unir([pon(caja(0.3, 0.22, 0.24, ['#f2d08a', '#e8a0a8', '#e9e0cd', '#b9d3df'][v]), 0.5 * e, 0.12, -0.45), pon(dosAguas(0.3, 0.24, 0.14, ['#c8553d', '#56677a', '#9f3f2c', '#2e6f8f'][v]), 0.5 * e, 0.34, -0.45), pon(caja(0.07, 0.12, 0.02, '#4a2f1e'), 0.5 * e, 0.12, -0.32)]);
    const faro = v === 2 ? unir([pon(cilindro(0.06, 0.09, 0.45, 6, '#fbf4e6'), -0.55, 0.12, -0.35), pon(cilindro(0.07, 0.07, 0.05, 6, '#c8453b'), -0.55, 0.57, -0.35), pon(cilindro(0, 0.08, 0.1, 6, '#8f2f2a'), -0.55, 0.62, -0.35)]) : v === 3 ? roca(-0.55, -0.35, 0.16, '#8a8d8f', 0.14) : pon(caja(0.1, 0.1, 0.1, '#e9b64a'), -0.1 * e, 0.34, 0.5);
    const botes = unir([pon(lancha(['#e8553d', '#3a6fb5', '#2e8b83', '#f6c445'][v], '#ffffff', 0.9), -0.1 * e, 0.01, 0.15, { ry: 1.3 }), pon(lancha(['#ffffff', '#f6c445', '#f2d08a', '#e8553d'][v], '#3a6fb5', 0.8), 0.15 * e, 0.01, 0.62, { ry: 1.7 })]);
    return emblema([base, muelle(-0.2 * e - 0.4, -0.2 * e + 0.4, 0.4), bodega, faro, ola(-0.5 * e, 0.4, 0.18, 0.4, '#ffffff', 0.15), ola(0.35 * e, 0.75, 0.15, 2.2, '#e6f6fb', 0.15), pon(ave('#ffffff'), -0.55 * e, 0.34, 0.32)],
      [movil(pon(botes, 0, 0.12, 0), (t, p) => { p.y = 0.03 * s(t * 1.3); p.rz = 0.05 * s(t * 1.1); p.rx = 0.03 * s(t * 0.9); })]);
  },

  /** Un cenote: pozo de agua turquesa entre rocas, raíces y una escalera. */
  cenote(v) {
    const agua = ['#3fd0d0', '#34b8e0', '#4fe0c8', '#2f9fd0'][v], piso = ['#6aa055', '#5f9a5a', '#7aa85a', '#8fae60'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(piso), 0.12, 14);
    const pozo = unir([pon(cilindro(0.4, 0.4, 0.02, 8, agua), 0, 0.12, 0), ...Array.from({ length: 8 }, (_, i) => { const [x, z] = enRueda(i, 8, 0.5, 0.2); return roca(x, z, 0.17 + (i % 3) * 0.02, i % 2 ? '#8a8d8f' : '#6f7376', 0.12, 0.85); })]);
    const verde = ['#3f8a4a', '#2f7a54', '#4f9b3f', '#5fa04a'][v];
    const arb = unir([pon(cilindro(0.06, 0.09, 0.8, 5, '#6b4426'), -0.58 * e, 0.12, -0.36), pon(esfera(0.34, 3, 6, verde), -0.58 * e, 0.98, -0.36, { e: [1.1, 0.8, 1.1] }), pon(esfera(0.22, 3, 5, acl(verde, 0.1)), -0.35 * e, 0.92, -0.2)]);
    const raices = unir([-0.1, 0.05, 0.18].map((dx, i) => pon(cilindro(0.01, 0.025, 0.5 + i * 0.1, 4, '#7a5532'), -0.38 * e + dx * e, 0.2, -0.22 + i * 0.07, { rz: 0.1 * (i - 1) })));
    const escalera = unir([0, 1, 2, 3].map((i) => pon(caja(0.14, 0.03, 0.06, '#8a5d3a'), 0.5 * e - i * 0.04 * e, 0.3 - i * 0.04, 0.36 + i * 0.07, { ry: 0.4 })));
    const adorno = v === 0 ? flor(0.62 * e, -0.3, '#f6c445', 0.13) : v === 1 ? unir([bola(0.62 * e, 0.2, -0.3, 0.08, '#4f9b56'), flor(0.7 * e, -0.2, '#f08aa8', 0.13)]) : v === 2 ? pon(cilindro(0, 0.07, 0.22, 5, '#b5a58a'), 0.1 * e, 0.62, -0.1) : unir([flor(0.62 * e, -0.3, '#ffffff', 0.13), flor(0.5 * e, -0.45, '#f08aa8', 0.13)]);
    return emblema([base, pozo, arb, raices, escalera, adorno], [movil(toro(0.22, 0.012, 3, 8, '#ffffff'), (t, p) => { const k = 0.7 + 0.3 * (0.5 + 0.5 * s(t * 0.9)); p.y = 0.14; p.ex = p.ez = k; })]);
  },

  /** Selva: un árbol grande, helechos y una cascadita. */
  selva(v) {
    const verde = ['#2f7a45', '#3a8a4a', '#2a6f4f', '#4a9a3f'][v], verde2 = ['#46955a', '#55a560', '#3f8a63', '#62ad4f'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(['#5f9a55', '#6aa55a', '#559a60', '#72a85a'][v]), 0.12, 14);
    const arb = unir([
      pon(cilindro(0.1, 0.16, 1.0, 6, '#7a5a3c'), -0.2 * e, 0.12, -0.1), ...[0, 1, 2].map((i) => { const [x, z] = enRueda(i, 3, 0.15, 1); return pon(caja(0.07, 0.3, 0.12, '#6a4c30'), -0.2 * e + x, 0.12, -0.1 + z, { ry: i * 2 }); }),
      pon(esfera(0.48, 3, 7, verde), -0.2 * e, 1.35, -0.1, { e: [1.15, 0.8, 1.15] }), pon(esfera(0.3, 3, 6, verde2), 0.12 * e, 1.15, 0.1), pon(esfera(0.28, 3, 6, verde2), -0.5 * e, 1.1, 0.0),
    ]);
    const helecho = (x, z, giro) => unir([0, 1, 2, 3].map((i) => pon(hoja(0.28, 0.1, i % 2 ? verde2 : verde, 0.015), x, 0.14, z, { ry: giro + i * 1.6, rx: 0.5 })));
    const agua = v === 2
      ? unir([pon(cilindro(0.3, 0.3, 0.025, 10, '#4fb8a8'), 0.35 * e, 0.12, 0.35), roca(0.1 * e, 0.45, 0.1, '#8a8d8f', 0.12)])
      : unir([pon(caja(0.26, 0.5, 0.2, '#7d8c78'), 0.5 * e, 0.12, -0.3), pon(caja(0.1, 0.4, 0.03, '#d6f3fa'), 0.5 * e, 0.2, -0.18), pon(cilindro(0.26, 0.26, 0.025, 10, '#4fb8a8'), 0.45 * e, 0.12, 0.08)]);
    const flores = [flor(0.1 * e, 0.6, '#f08a24', 0.13), flor(-0.5 * e, 0.45, '#e8344a', 0.13), flor(0.7 * e, 0.4, '#f6c445', 0.13), flor(-0.1 * e, 0.62, '#7a4fbf', 0.13)];
    const ave1 = v === 1 ? unir([pon(caja(0.07, 0.07, 0.12, '#1f1f24'), -0.5 * e, 0.8, 0.12), pon(cilindro(0, 0.03, 0.09, 4, '#f6a21c'), -0.5 * e, 0.83, 0.2, { rx: PI / 2 })]) : null;
    return emblema([base, arb, helecho(0.2 * e, 0.4, 0), helecho(-0.55 * e, 0.3, 1), agua, flores[v], flores[(v + 1) % 4], ...(ave1 ? [ave1] : [])], [movil(pon(caja(0.06, 0.16, 0.04, '#ffffff'), 0, 0, 0), (t, p) => { const f = (t * 0.7 + v * 0.2) % 1; p.x = v === 2 ? 0.35 * e : 0.5 * e; p.z = v === 2 ? 0.35 : -0.15; p.y = 0.25 + 0.4 * (1 - f); p.ey = v === 2 ? 0.01 : Math.max(0.05, s(PI * f)); })]);
  },

  /** Colonial: cúpula, arcos y casitas de colores alrededor de una plaza. */
  colonial(v) {
    const pa = ['#f2d08a', '#e8a0a8', '#9fc9d9', '#e9b488'][v], cu = ['#c8553d', '#2e8b83', '#d9a43a', '#6a4a8a'][v], cs = [['#e8a0a8', '#9fc9d9', '#f2e3b0'], ['#f2d08a', '#b8d8a8', '#f6efe2'], ['#e8a0a8', '#f2d08a', '#cfe7c6'], ['#9fc9d9', '#f2d08a', '#f6efe2']][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(['#d9cdb0', '#cfd6bd', '#d6c8b6', '#d4d0bc'][v]), 0.12, 14);
    const iglesia = unir([
      pon(caja(0.5, 0.42, 0.42, pa), 0, 0.12, -0.35), pon(cilindro(0.2, 0.2, 0.14, 8, acl(pa, 0.06)), 0, 0.54, -0.35), pon(esfera(0.2, 3, 8, cu), 0, 0.66, -0.35, { e: [1, 0.9, 1] }), pon(cilindro(0.04, 0.05, 0.12, 6, acl(pa, 0.2)), 0, 0.84, -0.35), pon(esfera(0.04, 2, 5, '#e9b53f'), 0, 0.98, -0.35),
      pon(caja(0.14, 0.7, 0.14, pa), 0.34 * e, 0.12, -0.2), pon(pir(0.18, 0.18, 0.22, cu), 0.34 * e, 0.82, -0.2), pon(caja(0.08, 0.1, 0.02, '#4a3228'), 0, 0.12, -0.13),
    ]);
    const portal = unir([...[-0.42, -0.21, 0, 0.21, 0.42].map((x) => pon(caja(0.045, 0.3, 0.07, '#f6efe2'), x * e - 0.1 * e, 0.12, 0.28)), pon(caja(0.95, 0.06, 0.12, cu), -0.1 * e, 0.42, 0.28)]);
    const casas = unir([[-0.55, -0.1, 0.2, 0.2, 0.22, 0.3], [0.58, 0.05, 0.2, 0.26, 0.22, -0.3]].map(([x, z, w, h, d, ry], i) => pon(casa(w, h, d, cs[i], ['#c8553d', '#9f3f2c', '#b6482f', '#8c3a2a'][(v + i) % 4], 0.16), x * e, 0.12, z, { ry })));
    const fuente = unir([pon(cilindro(0.1, 0.12, 0.08, 8, '#cfc6b2'), 0.15 * e, 0.12, 0.62), pon(cilindro(0.025, 0.025, 0.14, 6, '#cfc6b2'), 0.15 * e, 0.2, 0.62), pon(esfera(0.05, 2, 6, '#7fd0e0'), 0.15 * e, 0.36, 0.62)]);
    return emblema([base, iglesia, portal, casas, fuente, arbol(-0.55 * e, 0.5, 0.42, '#4f9b56', '#5faa5c')], [movil(pon(esfera(0.05, 2, 6, '#e9b53f'), 0, 0, 0), (t, p) => { p.x = 0.34 * e; p.y = 1.0 + 0.03 * s(t * 1.5); p.z = -0.2; })]);
  },

  /** Isla: un islote con palmeras, una palapa y un bote. */
  isla(v) {
    const mar = ['#2fa0d6', '#3cc3d0', '#2f8fcf', '#52d1c0'][v], arena = ['#f2dca4', '#f6e2b0', '#eed59a', '#f4e3b8'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(mar), 0.12, 14);
    const isla = unir([
      pon(cilindro(0.5, 0.56, 0.1, 10, arena), 0, 0.12, 0), pon(cilindro(0.34, 0.4, 0.05, 8, ['#7fbf6a', '#8fc872', '#74b562', '#9acb6f'][v]), 0, 0.22, 0),
      palma(-0.2 * e, 0.12, 0.9, 0.5 * e, 0.18), palma(0.05 * e, -0.2, 0.7, -0.8 * e, 0.2, '#4aa84f'),
      pon(cilindro(0.11, 0.11, 0.14, 6, ['#f2d08a', '#e8a0a8', '#e9e0cd', '#b9d3df'][v]), 0.22 * e, 0.26, 0.05), pon(cilindro(0, 0.17, 0.18, 6, ['#c9a56a', '#b8924f', '#d6b673', '#a8844a'][v]), 0.22 * e, 0.4, 0.05),
    ]);
    const olas = unir([ola(0.55 * e, 0.4, 0.18, 0.3, '#ffffff', 0.13), ola(-0.55 * e, -0.4, 0.18, 2.4, '#e6f6fb', 0.13), ola(0.1 * e, 0.72, 0.16, 0.1, '#ffffff', 0.13)]);
    const muelleI = v >= 2 ? pon(caja(0.34, 0.04, 0.1, '#8a5d3a'), 0.55 * e, 0.2, 0.15, { ry: 0.6 }) : roca(-0.62 * e, 0.3, 0.09, '#b9ae97', 0.14);
    return emblema([base, isla, olas, muelleI], [movil(lancha(['#e8553d', '#f6c445', '#7a4fbf', '#2e8b83'][v], '#ffffff', 0.9), (t, p) => { p.x = -0.55 * e; p.z = -0.1; p.y = 0.13 + 0.02 * s(t * 1.4); p.rz = 0.07 * s(t * 1.1); p.ry = e > 0 ? 1.0 : -1.0; })]);
  },

  /** Un lago con montañas, pinos y una barquita de vela. */
  lago(v) {
    const agua = ['#3a96d0', '#e8a35a', '#4aa8a8', '#7a8fd0'][v], mon = [['#8a96a3', '#7a8693'], ['#a07a6a', '#8a6658'], ['#6f8f7a', '#5f7f6a'], ['#8a7aa8', '#7a6a98']][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(['#7ab35c', '#a8b05a', '#6fa860', '#8aa86a'][v]), 0.12, 14);
    const lago = pon(cilindro(0.6, 0.6, 0.03, 12, agua), 0.05 * e, 0.12, 0.18);
    const montes = unir([
      pon(cilindro(0, 0.5, 1.3, 7, mon[0]), -0.3 * e, 0.12, -0.5), pon(cilindro(0, 0.42, 1.0, 7, mon[1]), 0.3 * e, 0.12, -0.55, { ry: 0.5 }), pon(cilindro(0, 0.32, 0.7, 6, mon[0]), 0.65 * e, 0.12, -0.2),
      pon(cilindro(0, 0.17, 0.3, 7, '#ffffff'), -0.3 * e, 1.12, -0.5), pon(cilindro(0, 0.14, 0.24, 7, '#ffffff'), 0.3 * e, 0.88, -0.55, { ry: 0.5 }),
    ]);
    const pinos = unir([pino(-0.7 * e, 0.4, 0.55, '#2f6b43', '#3a7d4d'), pino(-0.62 * e, 0.0, 0.46, '#3a7d4d', '#478d58'), pino(0.62 * e, 0.55, 0.4, '#2f6b43', '#3a7d4d')]);
    const barca = unir([prisma([[-0.07, 0.14], [0.07, 0.14], [0.08, -0.04], [0, -0.16], [-0.08, -0.04]], 0.05, ['#e8553d', '#3a6fb5', '#f6c445', '#ffffff'][v]), pon(cilindro(0.01, 0.012, 0.4, 4, '#6b4a2e'), 0, 0.05, 0), pon(vela(0.36, '#fffaf0'), 0, 0.08, 0.0)]);
    return emblema([base, lago, montes, pinos], [movil(barca, (t, p) => { p.x = (0.05 + 0.3 * s(t * 0.3)) * e; p.z = 0.25; p.y = 0.15 + 0.012 * s(t * 2); p.rz = 0.06 * s(t * 1.2); })]);
  },

  /** Peñas y monolitos: el arco de Cabo, la peña de Bernal y otras formas de roca. */
  pena(v) {
    const mar = '#2f9fc6', e = v % 2 ? -1 : 1;
    if (v === 0) { // el arco en el mar (Cabo San Lucas)
      const roc = ['#b79d7c', '#a58c6c'];
      const piezas = [
        disco(0.84, H(mar), 0.14, 14), pon(cilindro(0.22, 0.3, 1.1, 6, roc[0]), -0.32, 0.14, 0), pon(cilindro(0.2, 0.28, 0.78, 6, roc[1]), 0.34, 0.14, 0.04, { ry: 0.4 }), pon(prisma([[-0.42, 0], [0.42, 0], [0.4, 0.34], [0.22, 0.46], [-0.22, 0.46], [-0.4, 0.34]], 0.3, roc[0]), 0, 0.94, 0, { ry: 0 }),
        roca(0.62, 0.45, 0.15, '#8f8168', 0.14), roca(-0.6, 0.4, 0.12, '#9b8d72', 0.14), ola(0.1, 0.55, 0.22, 0.2, '#ffffff', 0.15), ola(-0.2, -0.55, 0.2, 2.8, '#e6f6fb', 0.15), ola(0.55, -0.35, 0.16, 2, '#ffffff', 0.15),
      ];
      return emblema(piezas, [movil(ave('#ffffff'), (t, p) => { const a = t * 0.8; p.x = 0.6 * c(a); p.z = 0.6 * s(a); p.y = 1.3 + 0.05 * s(t * 2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
    }
    if (v === 1) { // la peña de Bernal: un monolito muy alto sobre el pueblo
      const piezas = [disco(0.84, H('#9cc07a'), 0.12, 14), pon(cilindro(0.2, 0.46, 1.3, 8, '#c9b79c'), 0, 0.12, -0.05), pon(esfera(0.22, 3, 8, '#bcaa8f'), 0, 1.38, -0.05, { e: [1, 1.1, 1] }), pon(cilindro(0.1, 0.2, 0.5, 6, '#b8a68a'), 0.05, 1.38, -0.05),
        ...[[-0.55, 0.3, '#f2d08a'], [-0.32, 0.55, '#e8a0a8'], [0.1, 0.62, '#f6efe2'], [0.45, 0.45, '#9fc9d9'], [0.62, 0.15, '#f2d08a']].map(([x, z, c1], i) => pon(casa(0.2, 0.14, 0.18, c1, '#c8553d', 0.1), x, 0.12, z, { ry: i * 0.5 })), pino(-0.65, -0.2, 0.4, '#3a7d4d', '#478d58')];
      return emblema(piezas, [movil(nube('#ffffff'), (t, p) => { p.x = 0.55 * s(t * 0.22); p.y = 1.3; p.z = 0.3; })]);
    }
    if (v === 2) { // dos agujas rojizas del desierto
      const piezas = [disco(0.84, H('#e4c79a'), 0.12, 14), pon(cilindro(0.1, 0.26, 1.7, 6, '#b8603a'), -0.2, 0.12, 0), pon(cilindro(0.08, 0.22, 1.15, 6, '#c8704a'), 0.28, 0.12, 0.1, { ry: 0.5 }), pon(cilindro(0.05, 0.16, 0.6, 5, '#a8552f'), 0.0, 0.12, 0.4, { ry: 1.1 }),
        pon(cilindro(0.1, 0.1, 0.06, 6, '#d98a5a'), -0.2, 1.1, 0), pon(cilindro(0.08, 0.08, 0.05, 6, '#d98a5a'), 0.28, 0.85, 0.1), roca(0.6, 0.45, 0.12, '#c28a60', 0.12), roca(-0.6, 0.3, 0.1, '#d19a70', 0.12), pon(cilindro(0.04, 0.05, 0.28, 6, '#4f9b56'), -0.6, 0.12, 0.0)];
      return emblema(piezas, [movil(ave('#5b4636'), (t, p) => { const a = t * 0.7; p.x = 0.62 * c(a); p.z = 0.62 * s(a); p.y = 2.1 + 0.05 * s(t * 2); p.ry = -a - PI / 2; p.rz = 0.15; })]);
    }
    // v === 3: una mesa de cima plana con cactus
    const piezas = [disco(0.84, H('#dcc08c'), 0.12, 14), pon(cilindro(0.5, 0.6, 0.55, 8, '#c8794a'), 0, 0.12, -0.05), pon(cilindro(0.46, 0.5, 0.3, 8, '#d98d58'), 0, 0.67, -0.05), pon(cilindro(0.42, 0.42, 0.06, 8, '#e0b27a'), 0, 0.97, -0.05),
      pon(cilindro(0.04, 0.05, 0.34, 6, '#4f9b56'), 0.15, 1.03, 0), pon(cilindro(0.03, 0.03, 0.14, 6, '#4f9b56'), 0.07, 1.15, 0, { rz: PI / 2 }), roca(0.62, 0.4, 0.13, '#c28a60', 0.12), roca(-0.6, 0.45, 0.15, '#d19a70', 0.12), pon(cilindro(0.045, 0.06, 0.36, 6, '#4f9b56'), -0.6, 0.12, -0.35), bola(0.35, 0.2, 0.6, 0.08, '#6aae62', [1, 0.8, 1])];
    return emblema(piezas, [movil(nube('#ffffff'), (t, p) => { p.x = 0.6 * s(t * 0.25); p.y = 1.6; p.z = 0.2; })]);
  },

  /** Pozas termales en terrazas con vapor. */
  termal(v) {
    const agua = ['#6fd6d0', '#9fe0ee', '#5fc4a8', '#e9d8b0'][v], roc = ['#8a8d8f', '#9a8d84', '#7f8f84', '#8a7f78'][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(['#86b55f', '#8fb06a', '#6fa86a', '#9fb070'][v]), 0.12, 14);
    const pozas = unir([pon(cilindro(0.6, 0.62, 0.1, 10, roc), 0, 0.12, 0.05), pon(cilindro(0.52, 0.52, 0.03, 10, agua), 0.0, 0.22, 0.05), pon(cilindro(0.38, 0.4, 0.1, 8, roc), -0.1 * e, 0.22, -0.05), pon(cilindro(0.31, 0.31, 0.03, 8, acl(agua, 0.12)), -0.1 * e, 0.32, -0.05), pon(cilindro(0.2, 0.22, 0.1, 6, roc), -0.18 * e, 0.32, -0.12), pon(cilindro(0.15, 0.15, 0.03, 6, acl(agua, 0.2)), -0.18 * e, 0.42, -0.12)]);
    const aro = unir([...Array.from({ length: 5 }, (_, i) => { const [x, z] = enRueda(i, 5, 0.66, 0.4 + v); return roca(x * e, z + 0.05, 0.12 + (i % 2) * 0.03, roc, 0.12, 0.8); }), palma(0.55 * e, -0.3, 0.65, 0.8 * e, 0.18)]);
    const sombra = v === 3 ? unir([pon(cilindro(0.015, 0.015, 0.4, 4, '#6b4a2e'), 0.2 * e, 0.22, 0.4), pon(cilindro(0, 0.2, 0.1, 6, '#c9a56a'), 0.2 * e, 0.6, 0.4)]) : v === 2 ? unir([pon(caja(0.14, 0.05, 0.08, '#e8553d'), 0.15 * e, 0.22, 0.45), pon(caja(0.1, 0.05, 0.06, '#f6c445'), 0.0, 0.22, 0.5)]) : flor(0.2 * e, 0.45, v === 1 ? '#f08aa8' : '#f6c445', 0.13);
    return emblema([base, pozas, aro, sombra], [movil(humo(3, 0.08, '#f4f4f4', 0.4), (t, p) => { p.x = -0.1 * e; p.y = 0.34; p.z = -0.05; p.ey = 0.8 + 0.3 * s(t * 1.0); p.rz = 0.1 * s(t * 0.7); })]);
  },

  /** Sierra: montañas con pinos y nieve. */
  sierra(v) {
    const mon = [['#7f8fa3', '#6f7f93', '#ffffff'], ['#b0623a', '#9a5230', '#e6c9a0'], ['#5f8a6a', '#4f7a5a', '#e9f0e6'], ['#8a78a8', '#7a6898', '#f1e6f4']][v], pi = [['#2f6b43', '#3a7d4d'], ['#4f7a3f', '#5f8a4a'], ['#2a5f4b', '#347a60'], ['#3a6a55', '#4a7a65']][v], e = v % 2 ? -1 : 1;
    const base = disco(0.84, H(['#7aa35b', '#c2a572', '#6fa060', '#8a9d70'][v]), 0.12, 14);
    const montes = unir([
      pon(cilindro(0, 0.55, 1.5, 7, mon[0]), -0.15 * e, 0.12, -0.2), pon(cilindro(0, 0.46, 1.15, 7, mon[1]), 0.4 * e, 0.12, -0.3, { ry: 0.5 }), pon(cilindro(0, 0.4, 0.85, 6, mon[0]), -0.55 * e, 0.12, 0.05, { ry: 1 }),
      pon(cilindro(0, 0.2, 0.38, 7, mon[2]), -0.15 * e, 1.24, -0.2), pon(cilindro(0, 0.16, 0.3, 7, mon[2]), 0.4 * e, 0.97, -0.3, { ry: 0.5 }), pon(cilindro(0, 0.12, 0.2, 6, mon[2]), -0.55 * e, 0.77, 0.05, { ry: 1 }),
    ]);
    const bosque = unir([pino(0.1 * e, 0.4, 0.55, pi[0], pi[1]), pino(0.35 * e, 0.55, 0.45, pi[1], pi[0]), pino(-0.2 * e, 0.6, 0.4, pi[0], pi[1]), pino(0.6 * e, 0.2, 0.36, pi[1], pi[0])]);
    return emblema([base, montes, bosque], [movil(nube(['#ffffff', '#f6e3d0', '#e9f0f5', '#f1e1f0'][v]), (t, p) => { p.x = 0.65 * s(t * 0.2 + v); p.y = 1.7; p.z = 0.1; })]);
  },
};

// ------------------------------------------------------------------ interfaz pública
/** Las 12 familias (SPEC §4.8). */
export const FAMILIAS = ['pueblo', 'cabanas', 'playa', 'bahia', 'cenote', 'selva', 'colonial', 'isla', 'lago', 'pena', 'termal', 'sierra'];
/** Cuántas variantes tiene cada familia. */
export const VARIANTES = 4;
/** Los 20 emblemas únicos de la ruta, en el orden del trayecto. */
export const IDS_RUTA = Object.keys(EMBLEMAS);

/**
 * Emblema de una parada: 'ballena' (uno de la ruta) o { familia:'cabanas', variante:2 } (un destino).
 * Un emblema desconocido no rompe nada: cae a la familia 'pueblo'. Devuelve { estatica, moviles:[{ malla, anima(t) }], altura }.
 */
export function emblemaDe(e) {
  if (typeof e === 'string' && Object.prototype.hasOwnProperty.call(EMBLEMAS, e)) return EMBLEMAS[e]();
  const fam = e && typeof e === 'object' && FAMILIAS.includes(e.familia) ? e.familia : 'pueblo';
  const v = e && Number.isFinite(e.variante) ? ((Math.round(e.variante) % VARIANTES) + VARIANTES) % VARIANTES : 0;
  return FAMILIAS_FN[fam](v);
}
