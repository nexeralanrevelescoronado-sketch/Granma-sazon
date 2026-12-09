// Monumentos grandes para la vista 360 «Mirar alrededor» del camino por México: la Minerva (Guadalajara), el Ángel de la
// Independencia (Ciudad de México), el Cristo de las Noas (Torreón), El Castillo de Chichén Itzá (Yucatán), el Pípila (Guanajuato),
// el Faro del Comercio (Monterrey) y la Catedral de Zacatecas. Dibujo con volumen hecho con código, sin fotos ni modelos de
// nadie: es ILUSTRACIÓN (la interfaz lo rotula «Imagen ilustrativa»). Son obras que se ven desde la vía pública.
//
// Medidas en METROS aproximados (la vista 360 se dibuja a escala de persona: el ojo va a 1,6 m). Cada monumento mira a +z: la vista
// 360 lo gira y lo pone en su lugar de modo que su +z apunte a quien lo ve.
// Devuelve { piezas:[{ malla, programa }], moviles:[{ malla, anima(t) → mat4, alfa?, tinte? }], alto, radio, distancia, nombre:{es,en}, tipo, sol?, ojo?, sinCerros? }.
//   ojo (opcional): a qué altura van los ojos de quien mira (m), si hace falta ver desde un poco más arriba.
//   sol (opcional): { rumbo, alto } en grados, relativos a quien mira: el sol se pone ahí (a contraluz) en lugar de la luz del día.
//   encuadre (opcional): a cuántas veces su alto se pone quien mira (por omisión 1,8 en un cerro y 1,15 en una glorieta).
//   sinCerros (opcional): true quita las montañas del horizonte detrás (La Minerva y el Ángel se recortan contra el cielo y el sol).
//   tipo 'glorieta': una fuente o glorieta en medio de la ciudad.  tipo 'cerro': en lo alto de un cerro, con la ciudad abajo.
//   tipo 'explanada': un edificio o una torre en su plaza (El Castillo, el Faro del Comercio, la Catedral de Zacatecas).
import { m4 } from './mates.js';
import { cilindro, esfera, caja, prisma, toro, unir, transformar } from './mallas.js';
import { frondoso, matorral, palma } from './arboles.js';

const PI = Math.PI, TAU = PI * 2, s = Math.sin, c = Math.cos;
const pon = (m, x = 0, y = 0, z = 0, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));
/** Un polígono parado (en el plano x-y), con `grosor` hacia −z. */
const lamina = (pts, grosor, c1) => pon(prisma(pts, grosor, c1), 0, 0, 0, { rx: -PI / 2 });
/** Un cilindro que va del punto a al punto b (para brazos, lanzas y piernas). */
function hueso(a, b, r1, r2, lados, c1) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1e-6;
  const rz = -Math.atan2(dx, dy), rx = Math.atan2(dz, Math.hypot(dx, dy));
  return pon(cilindro(r2, r1, L, lados, c1), a[0], a[1], a[2], { rz, rx });
}
const P = { x: 0, y: 0, z: 0, ry: 0, ey: 1 };
/** Parte que se mueve sola (ambiental): `f(t)` cambia P; devuelve siempre la misma matriz. */
function movil(malla, f) {
  const o = new Float32Array(16);
  return {
    malla,
    anima(t) {
      P.x = P.y = P.z = P.ry = 0; P.ey = 1; f(Number.isFinite(t) ? t : 0, P);
      const cy = c(P.ry), sy = s(P.ry);
      o.fill(0); o[0] = cy; o[2] = -sy; o[5] = P.ey; o[8] = sy; o[10] = cy; o[12] = P.x; o[13] = P.y; o[14] = P.z; o[15] = 1;
      return o;
    },
  };
}
/** Árbol de jardín (js/camino/arboles.js): tronco, ramas y copa de varias masas; cada lugar da un árbol distinto. */
const arbolito = (x, z, h = 6, verde = '#3f7f45') => pon(frondoso(h * 0.92, { detalle: 1, semilla: Math.round(Math.abs(x * 97 + z * 53 + h * 311)) + 1, verdes: [verde] }), x, 0, z, { ry: x * 1.7 + z * 0.9 });

// ------------------------------------------------------------------ Guadalajara: la Minerva
// El agua a contraluz se ve clara (la luz la atraviesa): se aclara con un tinte mayor que 1.
const BRILLO_AGUA = Object.freeze([1.7, 1.75, 1.8]);
function minerva() {
  const piedra = '#e6d9bd', piedra2 = '#d4c4a2', bronce = '#56644f', bronce2 = '#6c7a63', bronce3 = '#48553f';
  const R = 21; // la alberca grande: el agua queda casi a ras del suelo y se ve desde la calle
  const suelo = unir([
    pon(cilindro(48, 48, 0.04, 36, '#6a6a68'), 0, 0, 0),                   // la glorieta (calle)
    pon(cilindro(28, 28.4, 0.3, 36, '#7fb26a'), 0, 0, 0),                  // el jardín
    pon(cilindro(R, R + 0.4, 0.42, 36, piedra), 0, 0, 0),                  // el borde bajo de la alberca (el agua va encima, un poco adentro)
    pon(cilindro(6, 6.6, 1.2, 20, piedra2), 0, 0, 0),
    pon(cilindro(0.2, 0.26, 3.6, 6, piedra2), 0, 0.4, 12.5),               // el tubo de la fuente de campana (se ve a través del agua)
    // los árboles van detrás y a los lados: quien mira queda en +z y nada le tapa el agua
    ...Array.from({ length: 12 }, (_, i) => (i / 12) * TAU + 0.13).filter((a) => s(a) < 0.6).map((a, i) => arbolito(25 * c(a), 25 * s(a), 5.5 + (i % 3), i % 2 ? '#3f7f45' : '#4a8c4f')),
  ]);
  // el muro curvo de piedra detrás de la estatua, con su inscripción (como en la glorieta real, dibujado con formas propias)
  const muro = [];
  const A0 = PI * 1.11, A1 = PI * 1.89, NM = 7, RM = R - 1.4;
  for (let i = 0; i < NM; i++) {
    const a = A0 + ((i + 0.5) / NM) * (A1 - A0), L = 2 * RM * s((A1 - A0) / NM / 2) + 0.15, x = RM * c(a), z = RM * s(a), ry = -a - PI / 2;
    muro.push(pon(caja(L, 3.0, 0.7, piedra2), x, 0, z, { ry }), pon(caja(L + 0.1, 0.35, 0.9, '#efe4ca'), x, 3.0, z, { ry }));
    if (i >= 2 && i <= 4) muro.push(pon(caja(L * 0.8, 0.5, 0.08, '#8f7c58'), x - 0.39 * c(a), 2.15, z - 0.39 * s(a), { ry }));
  }
  const agua = pon(cilindro(R - 0.45, R - 0.45, 0.04, 36, '#4fb8d6'), 0, 0.42, 0);
  const pedestal = unir([
    pon(caja(9, 1.2, 9, piedra), 0, 1.2, 0), pon(caja(7, 1.2, 7, '#efe4ca'), 0, 2.4, 0),
    pon(caja(4.6, 13, 4.6, piedra), 0, 3.6, 0),
    pon(caja(2.8, 1.6, 0.12, '#c9b68c'), 0, 9.5, 2.34), pon(caja(2.8, 1.6, 0.12, '#c9b68c'), 0, 9.5, -2.34),
    pon(caja(5.6, 0.9, 5.6, '#efe4ca'), 0, 16.6, 0), pon(caja(3.9, 1.6, 3.9, piedra), 0, 17.5, 0),
  ]);
  const y0 = 19.1;
  const figura = unir([
    pon(cilindro(1.0, 1.6, 4.6, 12, bronce), 0, y0, 0),                    // la túnica
    ...[-0.9, -0.3, 0.3, 0.9].map((x) => pon(caja(0.12, 4.2, 0.18, bronce3), x, y0 + 0.2, 1.05 + 0.25 * (1 - Math.abs(x)))),
    pon(cilindro(0.78, 1.0, 1.9, 12, bronce2), 0, y0 + 4.6, 0),            // el torso
    pon(caja(2.3, 0.55, 1.0, bronce2), 0, y0 + 6.2, 0),                    // los hombros
    pon(cilindro(0.3, 0.32, 0.45, 8, bronce2), 0, y0 + 6.7, 0),
    pon(esfera(0.58, 3, 9, bronce2), 0, y0 + 7.55, 0),                     // la cabeza
    pon(esfera(0.66, 3, 9, bronce), 0, y0 + 7.75, -0.05, { e: [1, 0.72, 1.05] }), // el casco
    pon(lamina([[-0.1, 0], [0.1, 0], [0.16, 1.1], [-0.9, 1.3], [-1.2, 0.9]], 0.16, bronce3), 0.08, y0 + 7.95, -0.1, { ry: PI / 2 }), // la cresta del casco
    hueso([1.05, y0 + 6.2, 0], [1.75, y0 + 7.9, 0.15], 0.26, 0.22, 7, bronce2), // el brazo derecho sube a la lanza
    hueso([1.8, y0 - 0.2, 0.15], [1.8, y0 + 12.5, 0.15], 0.09, 0.09, 5, bronce3), // la lanza
    pon(cilindro(0, 0.24, 1.0, 5, bronce2), 1.8, y0 + 12.5, 0.15),
    hueso([-1.05, y0 + 6.2, 0], [-1.6, y0 + 4.1, 0.35], 0.26, 0.22, 7, bronce2), // el brazo izquierdo baja al escudo
    pon(cilindro(1.45, 1.45, 0.2, 16, bronce), -1.9, y0 + 2.6, 0.4, { rx: PI / 2 }), // el escudo
    pon(cilindro(0.35, 0.35, 0.3, 10, bronce2), -1.9, y0 + 2.6, 0.55, { rx: PI / 2 }),
  ]);
  // los chorros grandes: salen de la orilla, suben en arco (~6 m) y caen hacia el pedestal. Ninguno sale del lado de quien mira (+z),
  // donde va la campana.
  const arco = (t) => [18.5 - 11.5 * t, 0.4 + 0.6 * t + 24 * t * (1 - t)];
  const tramos = [];
  for (let i = 0; i < 5; i++) {
    const [x1, y1] = arco(i / 5), [x2, y2] = arco((i + 1) / 5);
    tramos.push(hueso([x1, y1, 0], [x2, y2, 0], 0.27 - i * 0.025, 0.25 - i * 0.025, 5, i % 2 ? '#dff4ff' : '#c4e9fb'));
  }
  const [xf, yf] = arco(1);
  tramos.push(pon(esfera(0.5, 2, 5, '#ffffff'), xf, yf - 0.3, 0, { e: [1.4, 0.6, 1.4] })); // la espuma donde cae
  const chorro = unir(tramos);
  const rumbos = Array.from({ length: 10 }, (_, k) => (k / 10) * TAU + 0.31).filter((a) => s(a) < 0.7);
  const moviles = rumbos.map((a, k) => ({ ...movil(chorro, (t, p) => { p.ry = -a; p.ey = 0.9 + 0.1 * s(t * 1.7 + k * 0.9); }), alfa: 0.72, tinte: BRILLO_AGUA })); // agua: algo transparente
  // la fuente de campana frente al pedestal: chorros finos que salen del agua y se juntan arriba, con el velo de agua que forman
  const zc = 12.5, top = [0, 3.75, zc];
  const campana = [
    pon(cilindro(2.1, 3.3, 1.3, 14, '#cfeefb'), 0, 0.4, zc), pon(cilindro(0.35, 2.1, 1.95, 14, '#e6f7ff'), 0, 1.7, zc),
    pon(cilindro(3.7, 4.0, 0.12, 14, '#ffffff'), 0, 0.4, zc),                          // la espuma donde cae
  ];
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU, A = [3.9 * c(a), 0.4, zc + 3.9 * s(a)], B = [2.7 * c(a), 2.9, zc + 2.7 * s(a)];
    campana.push(hueso(A, B, 0.07, 0.07, 3, '#f4fcff'), hueso(B, top, 0.07, 0.06, 3, '#f4fcff'));
  }
  // las caídas de agua del muro: velos finos que bajan de la orilla de arriba hasta la alberca
  for (let i = 1; i < NM; i += 1) {
    if (i === 3 || i === 4) continue; // al centro queda la inscripción
    const a = A0 + (i / NM) * (A1 - A0), x = (RM - 0.42) * c(a), z = (RM - 0.42) * s(a);
    campana.push(pon(caja(1.0, 2.6, 0.05, '#eaf8ff'), x, 0.4, z, { ry: -a - PI / 2 }));
  }
  moviles.push({ ...movil(unir(campana), (t, p) => { p.ey = 1 + 0.025 * s(t * 2.6); }), alfa: 0.5, tinte: BRILLO_AGUA });
  return {
    piezas: [{ malla: unir([suelo, unir(muro), pedestal, figura]), programa: 'solido' }, { malla: agua, programa: 'agua' }],
    moviles, alto: y0 + 13.5, radio: R + 0.4, distancia: 34, tipo: 'glorieta',
    ojo: 5, // se mira un poco desde arriba (como desde la orilla alta de la glorieta) para que se vea el agua de la alberca
    // el sol va detrás, un poco a un lado de la estatua (lejos de su etiqueta): el agua brilla a contraluz (rumbo y altura en grados, relativos a quien mira)
    sol: { rumbo: -8, alto: 22 },
    sinCerros: true, // sin montañas de fondo: detrás solo el cielo y el sol
    nombre: { es: 'La Minerva', en: 'La Minerva' },
  };
}

// ------------------------------------------------------------------ Ciudad de México: el Ángel de la Independencia
function angel() {
  const piedra = '#e7dcc4', piedra2 = '#d6c8aa', oro = '#e2b23c', oro2 = '#c99a2e', bronce = '#4f5a48';
  const suelo = unir([
    pon(cilindro(50, 50, 0.04, 40, '#6a6a68'), 0, 0, 0),
    pon(cilindro(26, 26.4, 0.3, 40, '#7fb26a'), 0, 0, 0),
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + 0.3; return arbolito(22 * c(a), 22 * s(a), 6 + (i % 3), i % 2 ? '#3f7f45' : '#4a8c4f'); }),
    ...[0, 1, 2, 3].map((i) => { const a = (i / 4) * TAU + PI / 4; return pon(cilindro(3, 3.2, 0.5, 12, '#e8a0a8'), 17 * c(a), 0.3, 17 * s(a)); }),
  ]);
  const base = unir([
    pon(caja(22, 1, 22, piedra2), 0, 0.3, 0), pon(caja(18, 1, 18, piedra), 0, 1.3, 0), pon(caja(14, 4.2, 14, piedra), 0, 2.3, 0),
    pon(caja(15, 0.6, 15, '#efe4ca'), 0, 6.5, 0), pon(caja(8.5, 4, 8.5, piedra), 0, 7.1, 0), pon(caja(9.5, 0.6, 9.5, '#efe4ca'), 0, 11.1, 0),
  ]);
  // las cuatro figuras sentadas de las esquinas (bronce oscuro)
  const sentadas = unir([0, 1, 2, 3].map((i) => {
    const a = (i / 4) * TAU + PI / 4, x = 7.6 * c(a), z = 7.6 * s(a);
    return unir([pon(caja(2, 1.3, 2, piedra2), x, 6.5, z), pon(cilindro(0.55, 0.85, 1.8, 8, bronce), x, 7.8, z), pon(esfera(0.42, 2, 7, bronce), x, 9.95, z)]);
  }));
  const columna = unir([
    pon(cilindro(2.3, 2.5, 2.2, 16, piedra), 0, 11.7, 0),
    pon(cilindro(1.7, 1.95, 24, 16, '#efe6d0'), 0, 13.9, 0),
    ...[19, 25, 31].map((y) => pon(toro(1.85, 0.22, 6, 16, oro2), 0, y, 0)),
    pon(caja(4.4, 1.4, 4.4, piedra), 0, 37.9, 0), pon(cilindro(1.4, 1.65, 1.5, 12, piedra2), 0, 39.3, 0),
  ]);
  const y0 = 40.8;
  const victoria = unir([
    pon(cilindro(0.55, 0.95, 3.3, 10, oro), 0, y0, 0), pon(cilindro(0.48, 0.58, 1.3, 10, oro), 0, y0 + 3.3, 0), pon(esfera(0.42, 3, 8, oro), 0, y0 + 5.05, 0),
    pon(lamina([[0, 0], [0.6, 0.4], [2.6, 2.4], [3.2, 3.6], [1.6, 2.0], [0.2, 1.2]], 0.16, oro2), 0.15, y0 + 3.4, -0.45, { ry: -0.35 }),  // ala derecha
    pon(lamina([[0, 0], [-0.6, 0.4], [-2.6, 2.4], [-3.2, 3.6], [-1.6, 2.0], [-0.2, 1.2]], 0.16, oro2), -0.15, y0 + 3.4, -0.45, { ry: 0.35 }), // ala izquierda
    hueso([0.5, y0 + 4.3, 0.1], [1.1, y0 + 6.4, 0.3], 0.18, 0.15, 6, oro),                                // brazo con la corona de laurel
    pon(toro(0.55, 0.12, 5, 12, '#7a9a3c'), 1.15, y0 + 6.5, 0.3, { rx: PI / 2 }),
    hueso([-0.5, y0 + 4.3, 0.1], [-1.0, y0 + 2.9, 0.5], 0.18, 0.15, 6, oro),                              // brazo con la cadena rota
    ...[0, 1, 2].map((k) => pon(toro(0.16, 0.05, 4, 8, oro2), -1.05, y0 + 2.6 - k * 0.3, 0.5, { rz: k % 2 ? PI / 2 : 0 })),
  ]);
  const paloma = unir([pon(esfera(0.35, 2, 6, '#fffdf4'), 0, 0, 0, { e: [1.4, 0.8, 1] }), lamina([[0, 0], [1.2, 0.2], [0.2, 0.5]], 0.05, '#ece8dc'), lamina([[0, 0], [-1.2, 0.2], [-0.2, 0.5]], 0.05, '#ece8dc')]);
  const vuelo = (r, alto, v, ph) => movil(paloma, (t, p) => { const a = t * v + ph; p.x = r * c(a); p.z = r * s(a); p.y = alto + 0.6 * s(t * 1.3 + ph); p.ry = -a - PI / 2; });
  return {
    piezas: [{ malla: unir([suelo, base, sentadas, columna, victoria]), programa: 'solido' }],
    moviles: [vuelo(14, 22, 0.25, 0), vuelo(18, 30, -0.2, 2)], alto: y0 + 7, radio: 12, distancia: 46, tipo: 'glorieta',
    sol: { rumbo: 12, alto: 26 }, // el sol detrás y un poco a la derecha: el oro de la Victoria brilla contra el cielo
    sinCerros: true, // sin montañas de fondo: la Victoria se recorta contra el cielo
    nombre: { es: 'El Ángel de la Independencia', en: 'The Angel of Independence' },
  };
}

// ------------------------------------------------------------------ Torreón: el Cristo de las Noas
const BRILLO_CONCRETO = Object.freeze([1.85, 1.85, 1.8]); // realce del concreto blanco a contraluz
// Medidas tomadas de una foto de referencia (que no se usa ni se sube): figura blanca de unos 21,8 m, brazos abiertos casi horizontales
// (envergadura ≈ 17 m), túnica larga que se ensancha hacia la base con pliegues verticales, cabeza con cabello largo y barba, reja
// negra alrededor del pie y, en la explanada, un muro bajo de piedra (quien mira no puede rodear la estatua, así que no lleva espalda detallada). Es ilustración: no una fotografía.
function cristoNoas() {
  const blanco = '#f6f1e6', sombra = '#e0d7c6', piedra = '#d3cab7', hierro = '#262626', concreto = '#8f897c';
  const H = 21.8, yb = 0.75;                                   // alto de la figura y dónde empieza (sobre la plataforma)
  const espejo = (pts) => pts.map(([x, y]) => [-x, y]).reverse();
  /** Un polígono (x, altura sobre la base) con `grueso` de fondo, centrado en z = zc. */
  const parado = (pts, grueso, color, zc = 0) => pon(lamina(pts, grueso, color), 0, yb, zc + grueso / 2);
  // --- la explanada: plaza ancha, muro bajo de piedra a los lados y atrás, plataforma de dos escalones y la reja negra
  const muro = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TAU;
    if (s(a) > 0.45) continue;                                   // el frente (donde está quien mira) queda abierto
    muro.push(pon(caja(7.8, 1.05, 0.95, piedra), 43 * c(a), 0.3, 43 * s(a), { ry: -a - PI / 2 }));
  }
  const reja = [], N = 20, R = 7.2, cuerda = 2 * R * s(PI / N), rr = R * c(PI / N);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU, b = ((i + 0.5) / N) * TAU;
    reja.push(pon(caja(0.14, 1.6, 0.14, hierro), R * c(a), yb, R * s(a)));
    for (const y of [0.45, 1.35]) reja.push(pon(caja(cuerda, 0.1, 0.1, hierro), rr * c(b), yb + y, rr * s(b), { ry: -b - PI / 2 }));
  }
  const plaza = unir([
    pon(cilindro(44, 45, 0.3, 36, concreto), 0, 0, 0),
    pon(cilindro(9.4, 9.9, 0.3, 28, '#bcb4a2'), 0, 0.3, 0), pon(cilindro(8.2, 8.5, 0.15, 28, '#b1a995'), 0, 0.6, 0),
    ...muro, ...reja,
    arbolito(-19, -5, 5, '#6a8a4f'), arbolito(20, -3, 5.5, '#5f7f4a'), arbolito(-27, 4, 4.5, '#6a8a4f'),
  ]);
  // --- el cuerpo: la túnica larga (un trapecio que se ensancha hacia abajo) y sus pliegues
  const tunica = [[0.6, 20.0], [2.4, 19.35], [2.3, 17.6], [2.55, 12], [2.95, 6], [3.4, 0], [-3.4, 0], [-2.95, 6], [-2.55, 12], [-2.3, 17.6], [-2.4, 19.35], [-0.6, 20.0]];
  const pliegues = [-0.78, -0.3, 0.3, 0.78].map((f) => parado([[f * 2.2 - 0.09, 17.2], [f * 2.2 + 0.09, 17.2], [f * 3.2 + 0.1, 0.6], [f * 3.2 - 0.1, 0.6]], 0.16, sombra, 1.1));
  const cuello = parado([[-0.95, 19.95], [0.95, 19.95], [0, 17.7]], 0.12, sombra, 1.12);      // el escote en V
  // --- los brazos abiertos: casi horizontales, anchos en el hombro y finos en la muñeca; la mano con los dedos
  const brazo = [[1.8, 20.05], [6.9, 19.8], [7.7, 19.45], [7.7, 18.55], [6.9, 18.5], [2.2, 17.6], [1.8, 17.6]];
  const mano = [[7.6, 19.5], [8.3, 19.15], [8.75, 18.75], [8.5, 18.3], [7.6, 18.55]];                 // la palma abierta, un poco caída
  const manos = [parado(mano, 0.8, blanco), parado(espejo(mano), 0.8, blanco)];
  const pulgares = [1, -1].map((sg) => hueso([sg * 7.7, 19.4, 0.25], [sg * 8.4, 19.65, 0.6], 0.17, 0.11, 5, blanco)); // el pulgar, un poco al frente
  // --- la cabeza: rostro, barba, nariz y el cabello largo que cae sobre los hombros
  const cabeza = unir([
    pon(esfera(0.85, 3, 10, blanco), 0, yb + 20.95, 0.05, { e: [0.95, 1.1, 0.95] }),
    pon(esfera(0.55, 2, 8, sombra), 0, yb + 20.2, 0.6, { e: [1, 1.15, 0.7] }),               // la barba
    pon(cilindro(0, 0.13, 0.4, 5, blanco), 0, yb + 20.95, 0.75, { rx: PI / 2 }),                // la nariz
    pon(esfera(1.0, 3, 10, sombra), 0, yb + 21.0, -0.3, { e: [1, 1.05, 0.9] }),                  // el cabello
    parado([[-0.95, 20.9], [0.95, 20.9], [1.35, 19.3], [-1.35, 19.3]], 0.5, sombra, -0.6),
    pon(cilindro(0.4, 0.46, 0.6, 8, blanco), 0, yb + 19.7, 0),
  ]);
  // más pliegues y detalle: un cinturón de tela, pliegues en las mangas, dedos, pies y mechones
  const masPliegues = [-0.55, 0.55, -1.0, 1.0].map((f) => parado([[f * 2.2 - 0.07, 11.8], [f * 2.2 + 0.07, 11.8], [f * 3.1 + 0.08, 0.9], [f * 3.1 - 0.08, 0.9]], 0.14, sombra, 1.12));
  const cinto = parado([[-2.72, 11.3], [2.72, 11.3], [2.78, 10.5], [-2.78, 10.5]], 0.2, sombra, 1.1);
  const mangaA = [[2.6, 19.35], [6.8, 19.1], [6.8, 18.95], [2.6, 19.2]], mangaB = [[2.6, 18.55], [6.7, 18.8], [6.7, 18.65], [2.6, 18.4]];
  const mangas = [mangaA, mangaB].flatMap((pts) => [parado(pts, 1.4, sombra), parado(espejo(pts), 1.4, sombra)]);
  const dedos = [1, -1].flatMap((sg) => [[18.9, 0.0], [18.7, 0.0], [18.5, 0.0], [18.3, 0.0]].map(([y0], i) =>
    hueso([sg * 8.5, yb + y0, 0.1], [sg * (9.45 - i * 0.12), yb + y0 - 0.5 - i * 0.05, 0.12], 0.13, 0.08, 5, blanco)));
  const pies = [-1, 1].map((sg) => pon(esfera(0.62, 2, 6, sombra), sg * 1.15, yb + 0.28, 1.9, { e: [0.75, 0.45, 1.5] }));
  const mechones = [-1.05, -0.62, 0.62, 1.05].map((x) => hueso([x, yb + 20.4, 0.3], [x * 1.15, yb + 19.2, 0.32], 0.1, 0.07, 5, '#c7bda9'));
  const cristo = unir([
    parado(tunica, 2.3, blanco), ...pliegues, ...masPliegues, cinto, cuello,
    parado(brazo, 1.3, blanco), parado(espejo(brazo), 1.3, blanco), ...mangas, ...manos, ...pulgares, ...dedos,
    cabeza, ...pies, ...mechones,
  ]);
  const ave = unir([pon(esfera(0.3, 2, 6, '#5b4636'), 0, 0, 0, { e: [1.5, 0.7, 1] }), lamina([[0, 0], [1.4, 0.3], [0.2, 0.4]], 0.05, '#4a382b'), lamina([[0, 0], [-1.4, 0.3], [-0.2, 0.4]], 0.05, '#4a382b')]);
  return {
    // la estatua va como pieza fija con `tinte` > 1: a contraluz el concreto blanco se vería gris, y así se ve blanco como el real
    piezas: [{ malla: plaza, programa: 'solido' }],
    moviles: [{ ...movil(cristo, () => {}), tinte: BRILLO_CONCRETO }, movil(ave, (t, p) => { const a = t * 0.18; p.x = 20 * c(a); p.z = 20 * s(a); p.y = 28 + 1.5 * s(t * 0.9); p.ry = -a - PI / 2; })],
    alto: yb + H + 0.1, radio: 9, distancia: 28, tipo: 'cerro', encuadre: 1.3, // se ve más de cerca, como desde la explanada
    sol: { rumbo: -32, alto: 34 }, // el sol detrás, arriba a la izquierda de la mano (que no la tape)
    nombre: { es: 'El Cristo de las Noas', en: 'The Christ of Las Noas' },
  };
}

// A contraluz la piedra se vería casi negra: la obra va como pieza con `tinte` > 1 (igual que el Cristo de las Noas) y conserva su color.
const BRILLO_PIEDRA = Object.freeze([1.9, 1.88, 1.82]);
const fija = (malla) => ({ ...movil(malla, () => {}), tinte: BRILLO_PIEDRA });
/** Un ave que planea en círculos (ambiental). */
const aveQuePlanea = (color, r, alto, v, ph = 0) => {
  const ave = unir([pon(esfera(0.3, 2, 6, color), 0, 0, 0, { e: [1.5, 0.7, 1] }), lamina([[0, 0], [1.4, 0.3], [0.2, 0.4]], 0.05, color), lamina([[0, 0], [-1.4, 0.3], [-0.2, 0.4]], 0.05, color)]);
  return movil(ave, (t, p) => { const a = t * v + ph; p.x = r * c(a); p.z = r * s(a); p.y = alto + 1.2 * s(t * 0.9 + ph); p.ry = -a - PI / 2; });
};

// ------------------------------------------------------------------ Yucatán: El Castillo (Templo de Kukulcán), en Chichén Itzá
// Medidas de en.wikipedia.org (consultado el 2026-12-09): base de unos 55 m por lado, 24 m de alto sin el templo y unos 30 m con él,
// nueve terrazas y cuatro escaleras de 91 escalones. Aquí cada escalera lleva 12 peldaños gruesos (se leen como escalera sin gastar
// triángulos); en la del frente, al pie de las alfardas, las dos cabezas de serpiente.
function castillo() {
  const piedra = '#cfc5ab', piedra2 = '#bdb296', piedra3 = '#a99e84', hueco = '#3a332b';
  const B = 55.3, ALTO = 24, N = 9, ARRIBA = 19.5;
  const terrazas = [];
  for (let j = 0; j < N; j++) { // cada terraza es una pirámide truncada de 4 lados (con sus paredes en talud)
    const w0 = B - (j * (B - ARRIBA)) / N, w1 = B - ((j + 1) * (B - ARRIBA)) / N + 0.9, h = ALTO / N;
    terrazas.push(pon(cilindro((w1 / 2) * Math.SQRT2, (w0 / 2) * Math.SQRT2, h, 4, j % 2 ? piedra : piedra2), 0, j * h, 0, { ry: PI / 4 }));
  }
  // una escalera (del lado +z): peldaños desde el suelo hasta la plataforma de arriba, con sus alfardas a los lados
  const P = 12, hP = ALTO / P, z0 = ARRIBA / 2 - 0.5, zPie = B / 2 + 3.2, ancho = 8.4;
  const escalera = [];
  for (let i = 0; i < P; i++) {
    const zf = zPie - (i * (zPie - ARRIBA / 2)) / P, fondo = zf - z0;
    escalera.push(pon(caja(ancho, hP, fondo, i % 2 ? piedra : '#d8cfb6'), 0, i * hP, z0 + fondo / 2));
    for (const sx of [-1, 1]) escalera.push(pon(caja(1.0, hP + 0.45, fondo, piedra3), sx * (ancho / 2 + 0.5), i * hP, z0 + fondo / 2));
  }
  const escaleras = unir([0, 1, 2, 3].map((k) => pon(unir(escalera), 0, 0, 0, { ry: (k * PI) / 2 })));
  // las cabezas de serpiente al pie de la escalera del frente
  const serpientes = unir([-1, 1].map((sx) => unir([
    pon(caja(2.0, 1.7, 2.6, piedra2), sx * (ancho / 2 + 0.5), 0, zPie + 1.0),
    pon(caja(1.7, 0.3, 0.12, hueco), sx * (ancho / 2 + 0.5), 0.5, zPie + 2.32),            // la boca
    pon(caja(0.35, 0.3, 0.1, hueco), sx * (ancho / 2 + 0.5) - 0.45, 1.2, zPie + 2.32),    // los ojos
    pon(caja(0.35, 0.3, 0.1, hueco), sx * (ancho / 2 + 0.5) + 0.45, 1.2, zPie + 2.32),
  ])));
  // el templo de arriba: un cuerpo con tres puertas al frente y su cornisa
  const templo = unir([
    pon(caja(12.5, 5.2, 12.5, piedra), 0, ALTO, 0),
    ...[-3.3, 0, 3.3].map((x) => pon(caja(1.6, 3.2, 0.15, hueco), x, ALTO, 6.27)),
    pon(caja(13.4, 0.8, 13.4, piedra2), 0, ALTO + 5.2, 0),
  ]);
  const suelo = unir([
    pon(cilindro(80, 80, 0.06, 36, '#93b86c'), 0, 0, 0),                    // la explanada de pasto
    pon(caja(B + 4, 0.12, B + 4, '#c8bd9c'), 0, 0, 0),                      // el desplante de piedra
    ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU + 0.2; return s(a) < 0.55 ? arbolito(62 * c(a), 62 * s(a), 7 + (i % 3), i % 2 ? '#3f7f45' : '#4a8c4f') : null; }).filter(Boolean),
  ]);
  return {
    piezas: [{ malla: suelo, programa: 'solido' }],
    moviles: [fija(unir([unir(terrazas), escaleras, serpientes, templo])), aveQuePlanea('#3b332c', 30, 42, 0.16), aveQuePlanea('#2f2924', 38, 48, -0.12, 2)],
    alto: ALTO + 6, radio: B / 2 + 5, distancia: 62, tipo: 'explanada', encuadre: 3.5, // es más ancha que alta: se mira desde lejos, en la explanada
    sol: { rumbo: -24, alto: 30 },
    nombre: { es: 'Pirámide de Kukulcán', en: 'Pyramid of Kukulcán' }, // corto: la etiqueta cabe en un celular de 390 px
  };
}

// ------------------------------------------------------------------ Guanajuato: el monumento al Pípila
// De cantera rosa, en lo alto del cerro, sobre la ciudad: un minero de pie, fuerte, con una antorcha en alto. Las fuentes dan entre 25
// y 28 m de alto en total (unos 16 m la figura con su antorcha) y dicen que está sobre tres escalones. No dicen en qué mano lleva la
// antorcha ni describen la losa como parte de la estatua, así que aquí no lleva losa y la antorcha va del lado que la etiqueta no tapa.
// Sin letras en el pedestal. Proporciones aproximadas: es ilustración, no fotografía.
function pipila() {
  const rosa = '#d9a08a', rosa2 = '#c88d77', rosa3 = '#e6b6a1', sombra = '#b97f6b', fuego = '#f0a43a', fuego2 = '#ffd874';
  // --- el mirador: piso de piedra, barandal bajo a los lados y atrás (el frente queda abierto), dos faroles
  const baranda = [];
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * TAU;
    if (s(a) > 0.4) continue;
    baranda.push(pon(caja(4.3, 0.9, 0.5, '#c9b9a0'), 20 * c(a), 0.1, 20 * s(a), { ry: -a - PI / 2 }), pon(caja(0.7, 1.25, 0.7, '#b8a78c'), 20 * c(a + TAU / 60), 0.1, 20 * s(a + TAU / 60)));
  }
  const farol = (x, z) => unir([pon(cilindro(0.12, 0.18, 5.2, 6, '#3a3a3a'), x, 0.1, z), pon(caja(0.7, 0.9, 0.7, '#f4e7b8'), x, 5.3, z), pon(cilindro(0, 0.6, 0.45, 4, '#3a3a3a'), x, 6.2, z, { ry: PI / 4 })]);
  const banca = (x, z, ry) => unir([pon(caja(3.2, 0.3, 0.9, '#8a6b4a'), x, 0.5, z, { ry }), pon(caja(0.3, 0.5, 0.8, '#5d5d5d'), x - 1.3 * c(ry), 0.1, z + 1.3 * s(ry), { ry }), pon(caja(0.3, 0.5, 0.8, '#5d5d5d'), x + 1.3 * c(ry), 0.1, z - 1.3 * s(ry), { ry })]);
  const escalinata = unir([...[0, 1, 2, 3, 4].map((i) => pon(caja(5.2, 0.34, 2.2 - i * 0.28, '#cdbb9d'), 0, 0.1 + i * 0.34, 9.9 + 2.9 - i * 0.55)),
    ...[-1, 1].map((sx) => pon(caja(0.6, 1.8, 3.6, '#b8a78c'), sx * 3.0, 0.1, 11.6))]);                     // la escalinata al frente, con sus muros a los lados
  const plaza = unir([pon(cilindro(21, 21.5, 0.1, 30, '#bfb19a'), 0, 0, 0), ...baranda, farol(-13, 3), farol(13, 3),
    escalinata, banca(-12, 12, 0.2), banca(12, 12, -0.2), banca(-9, -9, PI / 2), banca(9, -9, PI / 2),
    arbolito(-16, -8, 6, '#4f8a4c'), arbolito(16, -9, 6.5, '#5a944f'), arbolito(-17, 9, 5, '#4f8a4c')]);
  // --- el pedestal: tres escalones, zócalo, fuste en talud con su tablero al frente, cornisa y plinto
  const yF = 1.8 + 1.2, hF = 6.2;
  const pedestal = unir([
    pon(caja(17, 0.6, 17, '#b8a58a'), 0, 0.1, 0), pon(caja(13.6, 0.6, 13.6, '#c2ae92'), 0, 0.7, 0), pon(caja(10.6, 0.6, 10.6, '#ccb89b'), 0, 1.3, 0), // los tres escalones
    pon(caja(8.6, 1.2, 8.6, rosa2), 0, 1.9, 0),                                              // el zócalo
    pon(cilindro(3.25 * Math.SQRT2, 3.8 * Math.SQRT2, hF, 4, rosa), 0, yF + 0.1, 0, { ry: PI / 4 }), // el fuste, más ancho abajo
    pon(caja(3.8, 3.0, 0.2, sombra), 0, yF + 1.7, 3.55, { rx: -0.09 }),                      // el tablero del frente (sin letras)
    pon(caja(4.3, 0.3, 0.3, rosa3), 0, yF + 4.8, 3.5), pon(caja(4.3, 0.3, 0.3, rosa3), 0, yF + 1.3, 3.75),
    ...[-1, 1].map((sx) => pon(caja(0.5, hF - 0.4, 0.5, rosa2), sx * 3.25, yF + 0.3, 3.3, { rx: -0.09 })), // las pilastras de las esquinas
    pon(caja(7.8, 0.7, 7.8, rosa3), 0, yF + hF + 0.1, 0), pon(caja(6.4, 0.5, 6.4, rosa), 0, yF + hF + 0.8, 0),
  ]);
  const y0 = yF + hF + 1.3, K = 0.8;                                                        // donde pisa la figura y su escala (≈ 16 m con la antorcha)
  // --- la figura (se dibuja a 20 m y se reduce con K): piernas abiertas, un paso al frente, torso ancho, un brazo con el puño al
  //     frente y el otro en alto con la antorcha
  const pierna = (sx, pie, rod, cad) => unir([
    pon(caja(1.15, 0.6, 2.0, sombra), sx * Math.abs(pie[0]), 0, pie[2] + 0.35),              // la bota
    hueso([pie[0], 0.5, pie[2]], rod, 0.62, 0.72, 8, rosa2), pon(esfera(0.74, 2, 7, rosa2), rod[0], rod[1], rod[2]), // la espinilla y la rodilla
    hueso(rod, cad, 0.74, 0.95, 8, rosa2),                                                     // el muslo
  ]);
  const hombroA = [-2.3, 12.0, 0], codoA = [-3.0, 14.5, 0.3], manoA = [-3.1, 17.0, 0.6];   // el brazo de la antorcha
  const hombroB = [2.3, 12.0, 0], codoB = [3.0, 9.3, -0.2], manoB = [2.6, 7.8, 1.1];        // el brazo del puño
  const figura = pon(unir([
    pierna(1, [0.95, 0, 0.9], [1.0, 3.7, 0.9], [0.75, 7.3, 0.2]), pierna(-1, [-1.0, 0, -0.5], [-1.0, 3.7, -0.2], [-0.75, 7.3, 0]),
    pon(caja(3.0, 1.4, 1.8, rosa2), 0, 6.9, 0.05), pon(caja(3.15, 0.38, 1.95, sombra), 0, 8.2, 0.05), // la cadera y el cinturón
    pon(cilindro(2.05, 1.4, 3.5, 8, rosa), 0, 8.5, 0.05, { e: [1, 1, 0.72] }),             // el torso: cintura angosta, pecho ancho
    pon(caja(4.7, 0.9, 1.7, rosa), 0, 11.6, 0),                                             // los hombros
    ...[-1, 1].map((sx) => pon(esfera(0.95, 2, 7, rosa3), sx * 0.95, 10.9, 0.75, { e: [1, 0.75, 0.5] })), // el pecho
    pon(caja(0.14, 2.2, 0.1, sombra), 0, 8.6, 1.02),                                        // la línea del abdomen
    pon(cilindro(0.5, 0.6, 0.9, 8, rosa), 0, 12.4, 0.1),                                    // el cuello
    pon(esfera(1.0, 3, 9, rosa3), 0, 14.0, 0.2, { e: [0.9, 1.1, 0.95] }),                   // la cabeza
    pon(esfera(1.04, 3, 9, sombra), 0, 14.35, -0.12, { e: [0.96, 0.85, 1] }),               // el cabello
    pon(cilindro(0, 0.16, 0.42, 4, rosa), 0, 13.85, 1.05, { rx: PI / 2 }),                  // la nariz
    pon(caja(1.05, 0.14, 0.1, sombra), 0, 14.2, 1.08), pon(caja(0.6, 0.1, 0.1, sombra), 0, 13.35, 1.0), // las cejas y la boca
    ...[hombroA, hombroB].map((h) => pon(esfera(0.82, 2, 7, rosa3), h[0], h[1], h[2])),     // los hombros redondos
    hueso(hombroA, codoA, 0.7, 0.6, 7, rosa), pon(esfera(0.6, 2, 6, rosa), ...codoA), hueso(codoA, manoA, 0.58, 0.44, 7, rosa), pon(esfera(0.52, 2, 6, rosa3), ...manoA),
    hueso(hombroB, codoB, 0.7, 0.6, 7, rosa), pon(esfera(0.6, 2, 6, rosa), ...codoB), hueso(codoB, manoB, 0.58, 0.46, 7, rosa), pon(esfera(0.58, 2, 6, rosa3), ...manoB),
    ...[-0.36, -0.12, 0.12, 0.36].map((dx) => pon(esfera(0.17, 2, 5, rosa), manoB[0] + dx * 1.2, manoB[1] - 0.45, manoB[2] + 0.55)), // los nudillos del puño
    pon(caja(0.6, 0.45, 0.14, '#c9a64a'), 0, 8.2, 1.06),                                    // la hebilla del cinturón
    hueso([-3.05, 16.4, 0.55], [-3.2, 18.9, 0.7], 0.22, 0.3, 6, sombra),                    // el mango de la antorcha
    pon(cilindro(0.75, 0.32, 0.7, 7, rosa2), -3.2, 18.9, 0.7),                              // la copa
  ]), 0, y0, 0, { e: [K, K, K] });
  // la llama (piedra pintada): un cono naranja con otro amarillo dentro; se mece poquito
  const llama = unir([pon(cilindro(0, 0.62, 1.7, 6, fuego), 0, 0, 0), pon(cilindro(0, 0.36, 1.05, 5, fuego2), 0, 0.05, 0.22)]);
  return {
    piezas: [{ malla: plaza, programa: 'solido' }],
    moviles: [fija(unir([pedestal, figura])), { ...movil(llama, (t, p) => { p.x = -3.2 * K; p.y = y0 + 19.6 * K; p.z = 0.7 * K; p.ey = 1 + 0.06 * s(t * 3.1); }), tinte: BRILLO_PIEDRA }, aveQuePlanea('#5b4636', 18, 31, 0.2)],
    alto: y0 + 21.3 * K, radio: 9, distancia: 30, tipo: 'cerro', encuadre: 1.35,
    sol: { rumbo: 28, alto: 32 }, // el sol detrás y a la derecha: no tapa la antorcha
    nombre: { es: 'El Pípila', en: 'El Pípila' }, // corto: la etiqueta no le tapa la cara en un celular
  };
}

// ------------------------------------------------------------------ Monterrey: el Faro del Comercio, en la Macroplaza
// En en.wikipedia.org (consultado el 2026-12-09): diseño de Luis Barragán, construido en 1984, de 69,80 m de alto y 12,33 m de ancho,
// de concreto color naranja rojizo, con un rayo láser verde arriba. Detrás, el Cerro de la Silla con sus dos picos.
function faroComercio() {
  const naranja = '#cf5a2c', naranja2 = '#b84d24', piso = '#cbbfa6';
  const H = 69.8, W = 12.33;
  const suelo = unir([
    pon(cilindro(90, 90, 0.05, 36, piso), 0, 0, 0),                                          // la plaza
    ...[-1, 1].map((sx) => pon(caja(18, 0.5, 60, '#86b06a'), sx * 22, 0, -6)),              // los jardines a los lados
    ...Array.from({ length: 12 }, (_, i) => arbolito((i % 2 ? -1 : 1) * (18 + (i % 3) * 5), -30 + Math.floor(i / 2) * 9, 6 + (i % 3))),
    // la plaza con anillos de otro tono, escalones al pie del faro, faroles y bancas a los lados del camino
    pon(cilindro(60, 60, 0.08, 36, '#bfb293'), 0, 0.05, 0), pon(cilindro(34, 34, 0.1, 36, '#d6cab1'), 0, 0.1, 0),
    pon(caja(W + 9, 0.2, 9, '#c4b79d'), 0, 0, 1), pon(caja(W + 6.5, 0.2, 7, '#b9ab90'), 0, 0.2, 0.6),
    ...[-1, 1].flatMap((sx) => [8, 16, 24].flatMap((z) => [
      pon(cilindro(0.1, 0.14, 4.2, 6, '#3d3d3d'), sx * 9, 0, z), pon(esfera(0.3, 2, 6, '#fff2c4'), sx * 9, 4.4, z),
    ])),
    ...[-1, 1].flatMap((sx) => [12, 20].map((z) => pon(caja(0.6, 0.5, 2.2, '#8a7a5e'), sx * 6.5, 0, z))),
  ]);
  const faro = unir([
    ...Array.from({ length: 9 }, (_, i) => pon(caja(W + 0.15, 0.12, 2.65, naranja2), 0, 0.6 + (i + 1) * (H / 10), 0)), // juntas del concreto, cada ~7 m
    pon(caja(1.5, 0.9, 1.6, '#4a4a4a'), 0, H + 0.6, 0),                                      // la lámpara de arriba, de donde sale el rayo
    pon(caja(W + 3, 0.6, 6, '#b9ab90'), 0, 0, 0),                                            // el desplante
    pon(caja(W, H, 2.6, naranja), 0, 0.6, 0),                                                // la lámina alta
    pon(caja(0.9, H - 6, 2.7, naranja2), 0, 3.6, 0),                                         // la ranura vertical al centro (sombra)
    pon(caja(W + 0.2, 0.5, 2.8, naranja2), 0, H + 0.1, 0),                                   // el remate
  ]);
  // el Cerro de la Silla, lejos y detrás: dos picos con un hueco en medio (no cambia con el sol)
  const silla = unir([
    pon(cilindro(0, 230, 330, 7, '#7f8f7a'), -190, -20, -880), pon(cilindro(0, 260, 270, 7, '#8a9984'), 190, -20, -900),
    pon(cilindro(60, 320, 160, 8, '#76876f'), 0, -20, -900),
  ]);
  const laser = pon(cilindro(0.12, 0.12, 160, 4, '#7dff8a'), 0, 0, 0, { rx: -1.25 });       // un rayo fino que gira despacio, apenas visible de día
  return {
    piezas: [{ malla: unir([suelo, silla]), programa: 'solido' }],
    moviles: [fija(faro), { ...movil(laser, (t, p) => { p.y = H + 0.6; p.ry = t * 0.25; }), alfa: 0.45 }, aveQuePlanea('#4a4038', 30, 52, 0.15)],
    alto: H + 1, radio: 10, distancia: 40, tipo: 'explanada', encuadre: 1.05,
    sol: { rumbo: 30, alto: 24 },
    sinCerros: true, // al fondo va el Cerro de la Silla, no cerros genéricos
    nombre: { es: 'El Faro del Comercio', en: 'The Faro del Comercio' },
  };
}

// ------------------------------------------------------------------ Zacatecas: la catedral de cantera rosa
// Fachada labrada en tres cuerpos (columnas, nichos con figuras, relieves y cornisas), ventana redonda del coro al centro, portón de
// arco, remate con su cruz, dos torres de campanario de dos cuerpos con sus campanas y cupulines (se terminaron en épocas distintas)
// y la cúpula detrás. Las figuras de los nichos son bultos sencillos, sin rostro: no representan a nadie en particular.
// Proporciones aproximadas, vista desde la plaza: es ilustración, no fotografía.
function catedralZac() {
  const rosa = '#d98e86', rosa2 = '#c47870', rosa3 = '#e8a89f', claro = '#f2c4bb', hueco = '#3b2a26', azulejo = '#e2c27a', oro = '#e9b53f', madera = '#6a4630';
  /** Un vano de arco (rectángulo con medio punto arriba), pegado a una pared que mira a +z. */
  const arco = (ancho, alto, c1, g = 0.2) => unir([pon(caja(ancho, alto, g, c1), 0, 0, 0), pon(pon(cilindro(ancho / 2, ancho / 2, g, 6, c1), 0, 0, 0, { ry: PI / 6 }), 0, alto, 0, { rx: PI / 2 })]);
  const cruz = (x, y, z, k = 1) => unir([pon(caja(0.22 * k, 2.2 * k, 0.22 * k, oro), x, y, z), pon(caja(1.2 * k, 0.22 * k, 0.22 * k, oro), x, y + 1.3 * k, z)]);
  const pinaculo = (x, y, z, k = 1) => pon(cilindro(0, 0.4 * k, 1.8 * k, 4, claro), x, y, z, { ry: PI / 4 });
  const farol = (x, z) => unir([pon(cilindro(0.12, 0.18, 4.6, 5, '#3a3a3a'), x, 0, z), pon(caja(0.65, 0.8, 0.65, '#f4e7b8'), x, 4.6, z)]);
  const suelo = unir([
    pon(cilindro(70, 70, 0.05, 24, '#b9ab93'), 0, 0, 0),                                     // la plaza de cantera
    ...[-1, 1].map((sx) => pon(caja(14, 16, 36, '#e7d6b8'), sx * 36, 0, -14)),              // casonas a los lados
    ...[-1, 1].flatMap((sx) => [pon(caja(11, 0.5, 30, '#d9c7a6'), sx * 36, 16, -14), ...[0, 1, 2].map((k) => pon(caja(0.15, 3.2, 1.6, '#5a4636'), sx * 28.95, 7, -4 - k * 9))]), // sus cornisas y balcones
    pon(caja(44, 0.35, 7, '#c9b9a0'), 0, 0, 4.5), pon(caja(40, 0.35, 5, '#d4c5ad'), 0, 0.35, 3.5), // el atrio: dos escalones anchos
    farol(-21, 12), farol(21, 12),
  ]);
  const nave = unir([
    pon(caja(22, 18, 46, rosa2), 0, 0, -25),                                                 // la nave
    pon(cilindro(6.4, 6.4, 6, 12, rosa), 0, 18, -24), pon(esfera(6.4, 4, 12, azulejo), 0, 24, -24, { e: [1, 0.9, 1] }), // tambor y cúpula
    pon(cilindro(0.9, 1.3, 3, 8, rosa3), 0, 29.5, -24), cruz(0, 32.5, -24),
  ]);
  // --- la fachada: el muro, y al centro la portada de tres cuerpos, cada uno más angosto que el de abajo
  const fachada = [pon(caja(22, 26, 2.2, rosa), 0, 0.7, -1.1)];
  for (let k = 0; k < 3; k++) {
    const y = 2.7 + k * 7.6, ancho = 14 - k * 3, xs = [-1, -0.52, 0.52, 1].map((f) => f * (ancho / 2 - 0.7));
    fachada.push(pon(caja(ancho, 7, 0.8, rosa3), 0, y, 0.4));                                // el cuerpo labrado, un poco al frente
    fachada.push(pon(caja(ancho + 0.3, 0.45, 1.3, rosa2), 0, y, 0.5), pon(caja(ancho + 0.3, 0.4, 1.3, claro), 0, y + 6.3, 0.5)); // basas y capiteles (una banda corrida)
    for (const x of xs) fachada.push(pon(caja(0.62, 5.9, 0.62, rosa2), x, y + 0.45, 1.0));   // las columnas
    for (const sx of [-1, 1]) {                                                              // los nichos de arco con su figura
      const x = sx * (xs[2] + xs[3]) / 2;
      fachada.push(pon(arco(1.15, 2.3, hueco), x, y + 1.9, 0.86), pon(caja(0.55, 1.5, 0.3, claro), x, y + 1.95, 0.98), pon(esfera(0.26, 2, 5, claro), x, y + 3.7, 1.0));
      fachada.push(pon(caja(1.5, 0.22, 0.35, rosa2), x, y + 1.6, 0.95));                    // la repisa del nicho
    }
    // el labrado: relieves pequeños, claros y oscuros, alrededor del centro (como encaje de piedra)
    for (const [fx, fy, c1] of [[-0.3, 5.3, claro], [0.3, 5.3, claro]]) fachada.push(pon(caja(0.9, 0.5, 0.2, c1), fx * (xs[2] - xs[1]) * 1.2, y + fy, 0.86));
    fachada.push(pon(caja(ancho + 1, 0.5, 1.5, rosa2), 0, y + 7, 0.5), pon(caja(ancho + 1.4, 0.2, 1.7, claro), 0, y + 7.5, 0.5)); // la cornisa de cada cuerpo
    for (const sx of [-1, 1]) fachada.push(pinaculo(sx * (ancho / 2 + 0.2), y + 7.7, 0.6, 0.8));
  }
  // el portón de arco con sus hojas de madera, y la ventana redonda del coro con su marco labrado
  fachada.push(pon(arco(3.4, 3.6, hueco, 0.3), 0, 2.7, 0.86), pon(arco(2.8, 3.3, madera, 0.3), 0, 2.7, 0.93), pon(caja(0.12, 4.6, 0.32, hueco), 0, 2.7, 0.95));
  fachada.push(...[-1, 1].flatMap((sx) => [pon(caja(0.8, 1.0, 0.1, '#7d573d'), sx * 0.7, 3.2, 1.1), pon(caja(0.8, 1.0, 0.1, '#7d573d'), sx * 0.7, 4.6, 1.1)]));
  fachada.push(pon(cilindro(2.25, 2.25, 0.2, 10, claro), 0, 13.9, 0.7, { rx: PI / 2 }), pon(cilindro(1.8, 1.8, 0.25, 14, hueco), 0, 13.9, 0.82, { rx: PI / 2 }), pon(cilindro(1.1, 1.1, 0.3, 10, '#8fb7c9'), 0, 13.9, 0.9, { rx: PI / 2 }));
  fachada.push(pon(caja(3.4, 0.16, 0.12, claro), 0, 13.82, 1.1), pon(caja(0.16, 3.4, 0.12, claro), 0, 12.2, 1.1)); // la cruz de la ventana
  // el remate: un frontón escalonado con su nicho y la cruz
  fachada.push(pon(caja(6.4, 1.6, 1.4, rosa3), 0, 26.7, -0.4), pon(caja(4.4, 1.6, 1.3, rosa), 0, 28.3, -0.4), pon(caja(2.4, 1.5, 1.2, rosa3), 0, 29.9, -0.4), pon(arco(0.9, 1.1, hueco), 0, 28.5, 0.3), cruz(0, 31.4, -0.4, 1.1));
  // los paños lisos entre la portada y las torres: una ventana de arco en cada uno
  for (const sx of [-1, 1]) fachada.push(pon(arco(1.2, 2.2, hueco), sx * 9.2, 15, 0.02), pon(caja(1.9, 0.25, 0.3, claro), sx * 9.2, 14.7, 0.1));
  // --- las torres: base lisa con pilastras y cornisas, dos cuerpos de campanario con arcos y campana, pináculos, cupulín, linterna y cruz
  const torre = (x) => {
    const z = -3, piezas = [
      pon(caja(9, 24, 9, rosa), x, 0.7, z), pon(caja(9.6, 0.7, 9.6, rosa2), x, 0, z),                     // la base y su zócalo
      ...[-1, 1].map((sx) => pon(caja(0.9, 23.3, 0.5, rosa3), x + sx * 4.05, 0.7, z + 4.5)),            // pilastras de las esquinas
      pon(caja(9.4, 0.4, 9.4, rosa2), x, 12.4, z), pon(caja(1.3, 2.9, 0.2, hueco), x, 16.5, z + 4.52),    // una imposta a media altura y una ventana
      pon(caja(9.8, 0.7, 9.8, rosa2), x, 24.0, z), pon(caja(10.2, 0.25, 10.2, claro), x, 24.7, z),        // la cornisa de la base
      pon(caja(7.6, 7.0, 7.6, rosa3), x, 24.95, z), pon(caja(8.3, 0.6, 8.3, rosa2), x, 31.95, z), pon(caja(8.7, 0.22, 8.7, claro), x, 32.55, z), // primer cuerpo
      pon(caja(5.8, 5.0, 5.8, rosa3), x, 32.77, z), pon(caja(6.5, 0.5, 6.5, rosa2), x, 37.77, z),        // segundo cuerpo
      pon(esfera(2.7, 3, 8, azulejo), x, 38.2, z, { e: [1, 0.8, 1] }), pon(cilindro(0.5, 0.7, 1.3, 6, claro), x, 40.2, z), cruz(x, 41.5, z, 0.9), // cupulín, linterna y cruz
    ];
    for (let k = 0; k < 4; k++) {                                                            // en cada cara: un arco por cuerpo (la de atrás no se ve)
      if (k !== 2) piezas.push(pon(pon(arco(2.2, 3.6, hueco), 0, 0, 3.72), x, 26.3, z, { ry: (k * PI) / 2 }), pon(pon(arco(1.7, 2.6, hueco), 0, 0, 2.82), x, 33.7, z, { ry: (k * PI) / 2 }));
      const a = (k * PI) / 2 + PI / 4;                                                       // en cada esquina de adelante: su columna y sus pináculos
      if (s(a) > 0) piezas.push(pon(cilindro(0.34, 0.38, 6.6, 4, rosa2), x + 5.2 * c(a), 25.15, z + 5.2 * s(a)), pinaculo(x + 5.5 * c(a), 32.77, z + 5.5 * s(a)), pinaculo(x + 4.2 * c(a), 38.27, z + 4.2 * s(a), 0.8));
    }
    piezas.push(pon(esfera(0.75, 2, 6, '#b98a2e'), x, 27.6, z + 3.2, { e: [1, 1.15, 1] }), pon(caja(0.14, 0.9, 0.14, hueco), x, 28.9, z + 3.2)); // la campana que se ve al frente
    return unir(piezas);
  };
  return {
    piezas: [{ malla: suelo, programa: 'solido' }],
    moviles: [fija(unir([nave, unir(fachada), torre(-15.5), torre(15.5)])), aveQuePlanea('#fffdf4', 16, 30, 0.3), aveQuePlanea('#e7e3d6', 21, 36, -0.24, 1.5)],
    alto: 43.5, radio: 22, distancia: 46, tipo: 'explanada', encuadre: 2.0, // mide 40 m de torre a torre: desde el fondo de la plaza cabe completa
    sol: { rumbo: -30, alto: 28 },
    nombre: { es: 'La Catedral de Zacatecas', en: 'Zacatecas Cathedral' },
  };
}

/** Un vano de arco (rectángulo con medio punto arriba), pegado a una pared que mira a +z. */
const vano = (ancho, alto, c1, g = 0.2) => unir([pon(caja(ancho, alto, g, c1), 0, 0, 0), pon(pon(cilindro(ancho / 2, ancho / 2, g, 6, c1), 0, 0, 0, { ry: PI / 6 }), 0, alto, 0, { rx: PI / 2 })]);

// ------------------------------------------------------------------ Oaxaca: el Árbol del Tule, en el atrio de su iglesia
// Un ahuehuete (Taxodium mucronatum). Medidas de las fuentes consultadas el 2026-12-09 (en.wikipedia.org, Google Arts & Culture, Cultura
// Colectiva y otras): tronco de unos 14 m de diámetro, entre 35 y 42 m de alto según la fuente y una copa de unos 32 m. La edad (de unos
// 1,400 a más de 2,000 años) no está comprobada y no se pone. El tronco real es acanalado: aquí son nueve lóbulos pegados.
function arbolTule() {
  const corteza = '#7d6548', corteza2 = '#6c5540', corteza3 = '#8f7657', verde = ['#3a7440', '#4a8a4c', '#68a85a'];
  const iglesia = unir([
    pon(caja(15, 11, 26, '#eadcbc'), -39, 0, -8), pon(pon(prisma([[-7.8, 0], [7.8, 0], [0, 4.2]], 26.4, '#b9553a'), 0, 0, 13.2, { rx: -PI / 2 }), -39, 11, -8),
    pon(caja(5.4, 19, 5.4, '#eadcbc'), -39, 0, 8.4), pon(caja(6, 0.6, 6, '#cdbd98'), -39, 19, 8.4), pon(cilindro(0, 3.1, 3.6, 8, '#b9553a'), -39, 19.6, 8.4), pon(caja(0.16, 1.6, 0.16, '#3a3a3a'), -39, 23.2, 8.4),
    pon(vano(2.2, 3.4, '#3b2a26'), -31.45, 0, 2, { ry: PI / 2 }),
  ]);
  const atrio = unir([
    pon(cilindro(70, 70, 0.05, 24, '#9bb874'), 0, 0, 0),                                     // el pasto de la plaza
    pon(cilindro(27, 27, 0.14, 22, '#bfae82'), 0, 0, 0),                                     // el atrio de tierra alrededor del árbol
    pon(toro(27, 0.3, 3, 22, '#6b5a43'), 0, 0.5, 0),                                         // la barda baja que lo rodea
    pon(caja(5, 0.16, 38, '#d8cdb0'), 0, 0, 36),                                             // el camino de entrada
    ...Array.from({ length: 28 }, (_, i) => { const g = (i / 28) * TAU; return s(g) > 0.5 ? null : pon(cilindro(0.12, 0.14, 1.3, 5, '#5b4a37'), 17 * c(g), 0, 17 * s(g)); }).filter(Boolean), // los postes de la reja que protege el tronco
    ...[[-12, 24, 0.3], [12, 25, -0.3], [-22, 14, 1.2], [22, 12, -1.2]].map(([x, z, ry]) => pon(caja(3.2, 0.35, 0.9, '#8a6b4a'), x, 0.45, z, { ry })), // las bancas
    ...[[-30, 30], [30, 33], [-44, 26], [46, 20]].map(([x, z], i) => arbolito(x, z, 9 + (i % 2) * 2, ['#4a8a4c', '#3f7a45'][i % 2])),
  ]);
  const partes = [pon(cilindro(5.6, 6.4, 14, 12, corteza2), 0, 0, 0)];                      // el tronco central
  for (let i = 0; i < 9; i++) {                                                              // los lóbulos del tronco (acanalado)
    const a = (i / 9) * TAU, k = 0.9 + 0.1 * s(i * 2.3);
    partes.push(pon(cilindro(2.5 * k, 3.1 * k, 11.5 + 1.2 * s(i * 1.7), 8, i % 2 ? corteza : corteza3), 5.3 * c(a), 0, 5.3 * s(a)));
  }
  partes.push(pon(cilindro(6.0, 5.4, 1.8, 12, corteza2), 0, 13.5, 0));                      // donde el tronco se abre en ramas
  const puntas = [];
  for (let i = 0; i < 7; i++) {                                                              // las ramas gruesas
    const a = (i / 7) * TAU + 0.3, r = 7.5 + 2 * s(i * 1.9), y = 24 + 2.2 * s(i * 2.6), p = [r * c(a), y, r * s(a)];
    partes.push(hueso([0.6 * c(a), 13, 0.6 * s(a)], p, 2.3, 1.1, 6, corteza));
    puntas.push(p);
  }
  for (let i = 0; i < 5; i++) partes.push(hueso([puntas[i][0] * 0.55, 19, puntas[i][2] * 0.55], [puntas[i][0] * 1.35, 25 + s(i) * 2, puntas[i][2] * 1.35], 1.0, 0.5, 5, corteza3));
  // la copa: masas aplastadas en tres alturas y tres tonos (oscuro abajo y afuera, claro arriba, donde pega la luz)
  const masa = (x, y, z, r, c1, e = 0.74) => pon(esfera(r, 3, 8, c1), x, y, z, { e: [1, e, 1], ry: x + z });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; partes.push(masa(11 * c(a), 21.2 + s(i * 3.1), 11 * s(a), 5.3, verde[0], 0.7)); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; partes.push(masa(8 * c(a), 25.2 + 0.8 * s(i * 2.1), 8 * s(a), 7, verde[i % 2 ? 1 : 0])); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.9; partes.push(masa(4.3 * c(a), 30.4 + 0.7 * s(i * 1.3), 4.3 * s(a), 6.4, verde[1])); }
  partes.push(masa(0, 33.2, 0, 6.6, verde[2], 0.78), masa(3, 31.5, -2, 5, verde[2], 0.75));
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3; partes.push(hueso([6.2 * c(a), 3.4, 6.2 * s(a)], [10.2 * c(a), 0, 10.2 * s(a)], 1.5, 0.5, 5, '#5c4a38')); } // las raíces que salen al pie del tronco
  const arbol = pon(unir(partes), 0, 0.1, 0);
  const tinte = [1.45, 1.5, 1.38]; // a contraluz el árbol no se ve negro
  return {
    piezas: [{ malla: unir([atrio, iglesia]), programa: 'solido' }],
    moviles: [{ ...movil(arbol, () => {}), tinte }, aveQuePlanea('#3d3d3d', 24, 36, 0.2), aveQuePlanea('#5a5348', 30, 42, -0.16, 2)],
    alto: 38.4, radio: 22, distancia: 60, tipo: 'explanada', encuadre: 1.9,
    sol: { rumbo: -32, alto: 30 },
    nombre: { es: 'El Árbol del Tule', en: 'The Tule Tree' },
  };
}

// ------------------------------------------------------------------ Sinaloa: el Faro de Mazatlán, en la cima del Cerro del Crestón
// Según las fuentes consultadas el 2026-12-09 (lighthouse databases, en.wikipedia.org, Tus Buenas Noticias): una torre blanca y cuadrada
// con linterna roja, de entre 7 y 11 m, sobre un cerro de unos 157 m. Las fechas no coinciden (1828, 1879, 1892) y no se ponen.
function faroMazatlan() {
  const blanco = '#f3f0e8', blanco2 = '#dcd8cc', rojo = '#c4432f', rojo2 = '#a83626', roca = '#a39a86', roca2 = '#8c836f', hueco = '#2d2a28';
  const piso = unir([
    pon(cilindro(46, 52, 0.4, 20, '#b4a98c'), 0, -0.4, 0),                                   // la cima pelona del cerro
    pon(cilindro(14, 14, 0.12, 16, '#cfc6ae'), 0, 0, 0),                                     // el patio de piedra del faro
    ...[[-9, 7, 2.6, 5], [13, -4, 3.4, 6], [-20, -10, 4.2, 8], [18, 14, 2.4, 4], [-4, -18, 3.6, 7], [26, -14, 3, 5]].map(([x, z, r, h], i) => pon(cilindro(r * 0.5, r, h, 6, i % 2 ? roca : roca2), x, 0, z, { ry: i })),
    ...[[-17, 9], [22, 6], [8, -24], [-26, -2], [30, -22]].map(([x, z], i) => pon(matorral(2.4 + (i % 3) * 0.5, { semilla: i + 40 }), x, 0, z)),
    pon(caja(3.2, 0.16, 26, '#d8cdb0'), 6, 0, 16, { ry: -0.3 }),                             // el sendero que sube
    pon(caja(15, 0.9, 0.5, '#d4cab0'), 0, 0.1, 7.2), pon(caja(0.5, 0.9, 14, '#d4cab0'), -7.2, 0.1, 0.2), pon(caja(0.5, 0.9, 14, '#d4cab0'), 7.2, 0.1, 0.2), // el muro bajo del patio
    pon(caja(3.2, 2.6, 2.6, '#e8dfc8'), 11, 0, -10), pon(caja(3.5, 0.25, 2.9, '#a8553a'), 11, 2.6, -10),   // una caseta
    pon(cilindro(0.1, 0.15, 7, 5, '#5a5a5a'), -9, 0, -13), pon(caja(2.4, 0.08, 0.08, '#5a5a5a'), -9, 6.2, -13), pon(caja(1.6, 0.08, 0.08, '#5a5a5a'), -9, 5.4, -13), // la antena
  ]);
  const casa = unir([
    pon(caja(10, 4.2, 7, blanco), -14, 0, -6), pon(pon(prisma([[-5.4, 0], [5.4, 0], [0, 2.4]], 7.4, '#b9553a'), 0, 0, 3.7, { rx: -PI / 2 }), -14, 4.2, -6),
    pon(caja(1.2, 2.3, 0.2, hueco), -14, 0, -2.45), pon(caja(1.4, 1.2, 0.2, '#8fb7c9'), -17.5, 1.4, -2.45), pon(caja(1.4, 1.2, 0.2, '#8fb7c9'), -10.5, 1.4, -2.45),
  ]);
  const torre = [
    pon(caja(8, 1.0, 8, blanco2), 0, 0, 0),                                                  // el zócalo
    pon(cilindro(2.3, 3.4, 7.2, 4, blanco), 0, 1.0, 0, { ry: PI / 4 }),                     // la torre cuadrada, más angosta arriba
    pon(caja(0.9, 1.7, 0.2, hueco), 0, 1.0, 2.45), pon(caja(0.7, 1.1, 0.2, hueco), 0, 5.2, 2.0),
    pon(caja(5.6, 0.45, 5.6, blanco2), 0, 8.2, 0),                                           // la galería
    ...[-1, 1].flatMap((sx) => [pon(caja(5.6, 0.9, 0.12, blanco2), 0, 8.65, sx * 2.74), pon(caja(0.12, 0.9, 5.6, blanco2), sx * 2.74, 8.65, 0)]), // su barandal
    pon(cilindro(1.5, 1.5, 2.1, 8, rojo), 0, 8.65, 0), pon(cilindro(1.1, 1.1, 1.2, 8, '#ffe9a8'), 0, 9.0, 0), // la linterna roja, con su luz adentro
    pon(cilindro(0, 2.0, 1.2, 8, rojo2), 0, 10.75, 0), pon(esfera(0.28, 2, 5, rojo2), 0, 11.9, 0),
  ];
  return {
    piezas: [{ malla: unir([piso, casa]), programa: 'solido' }],
    moviles: [fija(unir(torre)), aveQuePlanea('#fffdf4', 16, 24, 0.35), aveQuePlanea('#d9d4c6', 22, 30, -0.28, 1.5)],
    alto: 12.2, radio: 8, distancia: 24, tipo: 'cerro', encuadre: 2.3,
    sol: { rumbo: -30, alto: 24 },
    nombre: { es: 'El Faro de Mazatlán', en: 'The Mazatlán Lighthouse' },
  };
}

// ------------------------------------------------------------------ Puebla: la catedral, frente al Zócalo
// Según las fuentes consultadas el 2026-12-09 (en.wikipedia.org, Mexico Desconocido, Programa Destinos México): obras desde 1575, consagrada
// en 1649, dos torres de unos 70 m (las fuentes dan de 69 a 74 m) terminadas mucho después, de cantera gris, estilo herreriano con
// barroco y neoclásico. Aquí: tres portadas, dos torres de campanario, y la cúpula de azulejo detrás. Proporciones aproximadas.
function catedralPuebla() {
  const gris = '#b6b3a5', gris2 = '#9d9a8d', gris3 = '#d0cdbf', hueco = '#2d2a28', madera = '#5b3d2a', azulejo = '#d2a63e', oro = '#e9b53f';
  const cruz = (x, y, z, k = 1) => unir([pon(caja(0.22 * k, 2.2 * k, 0.22 * k, oro), x, y, z), pon(caja(1.2 * k, 0.22 * k, 0.22 * k, oro), x, y + 1.3 * k, z)]);
  const farol = (x, z) => unir([pon(cilindro(0.12, 0.18, 4.8, 5, '#3a3a3a'), x, 0, z), pon(caja(0.7, 0.85, 0.7, '#f4e7b8'), x, 4.8, z)]);
  const suelo = unir([
    pon(cilindro(110, 110, 0.05, 24, '#bdb29b'), 0, 0, 0),                                   // el Zócalo
    ...[-1, 1].map((sx) => unir([pon(caja(16, 14, 52, '#e6cfa6'), sx * 54, 0, -10), pon(caja(16.6, 0.7, 52.6, '#c9ae86'), sx * 54, 14, -10),
      ...[0, 1, 2, 3].map((k) => pon(vano(3.2, 5.2, hueco), sx * 45.9, 0, -26 + k * 9, { ry: -sx * PI / 2 }))])), // los portales a los lados
    pon(caja(15, 1.3, 0.8, gris2), -15, 0, 15), pon(caja(15, 1.3, 0.8, gris2), 15, 0, 15),   // el muro bajo del atrio, con su entrada al centro
    ...[-22.5, -7.5, 7.5, 22.5].map((x) => pon(caja(0.9, 2.2, 0.9, gris3), x, 0, 15)),
    pon(caja(46, 0.35, 6, '#c9bfaa'), 0, 0, 10),                                              // el escalón del atrio
    farol(-28, 24), farol(28, 24),
    ...[[-34, 52], [34, 52], [-58, 44], [58, 44]].map(([x, z], i) => arbolito(x, z, 9 + (i % 2), '#4a8a4c')),
  ]);
  const nave = unir([
    pon(caja(30, 24, 52, gris2), 0, 0, -28), pon(caja(31, 0.8, 53, gris), 0, 24, -28),
    pon(cilindro(7.6, 7.6, 8, 12, gris), 0, 24.8, -30), pon(esfera(7.6, 4, 12, azulejo), 0, 32.8, -30, { e: [1, 0.95, 1] }), // el tambor y la cúpula de azulejo
    pon(cilindro(1.4, 1.8, 4, 8, gris3), 0, 39.4, -30), cruz(0, 43.4, -30, 1.1),
  ]);
  const fachada = [pon(caja(28.6, 26, 2.6, gris), 0, 0.5, -1.3), pon(caja(29.4, 0.9, 3, gris2), 0, 26.5, -1.3)];
  for (let x = -12.8; x <= 12.9; x += 3.2) fachada.push(pon(caja(0.55, 1.3, 0.55, gris3), x, 27.4, 0.1)); // la balaustrada de arriba
  // la portada de en medio: dos cuerpos con columnas, el portón de arco, una ventana y un frontón
  fachada.push(pon(caja(13, 10, 0.9, gris3), 0, 0.5, 0.45), pon(caja(11, 9, 0.9, gris3), 0, 10.7, 0.45), pon(caja(13.5, 0.5, 1.3, gris2), 0, 10.5, 0.5), pon(caja(11.5, 0.5, 1.3, gris2), 0, 19.7, 0.5));
  for (const x of [-5.6, -2.9, 2.9, 5.6]) fachada.push(pon(caja(0.9, 8.4, 0.9, gris2), x, 1.2, 1.0));
  for (const x of [-4.6, 4.6]) fachada.push(pon(caja(0.8, 7.2, 0.8, gris2), x, 11.4, 1.0), pon(vano(1.2, 2.6, hueco), x, 13.2, 0.95));
  fachada.push(pon(vano(4.2, 5.4, hueco, 0.3), 0, 0.5, 0.93), pon(vano(3.4, 4.8, madera, 0.3), 0, 0.5, 1.0), pon(vano(2.6, 4.2, hueco, 0.3), 0, 12.0, 0.95), pon(lamina([[-6, 0], [6, 0], [0, 3.6]], 1.2, gris3), 0, 20.2, 1.4));
  // las dos portadas de los lados
  for (const sx of [-1, 1]) {
    const x = sx * 10.6;
    fachada.push(pon(caja(5.2, 9.5, 0.8, gris3), x, 0.5, 0.4), pon(vano(2.4, 4.2, hueco, 0.3), x, 0.5, 0.8), pon(vano(1.9, 3.7, madera, 0.3), x, 0.5, 0.88),
      pon(caja(5.8, 0.4, 1.2, gris2), x, 10.0, 0.5), pon(lamina([[-2.9, 0], [2.9, 0], [0, 1.8]], 1.0, gris3), x, 10.4, 1.0), pon(vano(1.2, 2.4, hueco), x, 14, 0.02));
  }
  const torre = (x) => {
    const z = -5, P = [
      pon(caja(10, 38, 10, gris), x, 0.5, z), pon(caja(10.8, 1, 10.8, gris2), x, 0, z),
      ...[-1, 1].map((sx) => pon(caja(1, 37, 0.5, gris3), x + sx * 4.5, 1, z + 5.1)), pon(caja(10.6, 0.8, 10.6, gris2), x, 18, z), pon(caja(1.6, 3.2, 0.2, hueco), x, 26, z + 5.02),
      pon(caja(11, 1, 11, gris2), x, 38.5, z), pon(caja(11.4, 0.3, 11.4, gris3), x, 39.5, z),
      pon(caja(8.4, 13, 8.4, gris3), x, 39.8, z), pon(caja(9.2, 0.8, 9.2, gris2), x, 52.8, z), pon(caja(9.6, 0.3, 9.6, gris3), x, 53.6, z),
      pon(caja(6.6, 7.4, 6.6, gris3), x, 53.9, z), pon(caja(7.4, 0.7, 7.4, gris2), x, 61.3, z),
      pon(esfera(3.4, 3, 8, gris3), x, 62.6, z, { e: [1, 0.85, 1] }), pon(cilindro(0.7, 0.9, 2.2, 6, gris3), x, 65.0, z), cruz(x, 67.1, z, 0.9),
    ];
    for (let k = 0; k < 4; k++) if (k !== 2) P.push(pon(pon(vano(2.4, 5, hueco), 0, 0, 4.22), x, 41.6, z, { ry: (k * PI) / 2 }), pon(pon(vano(1.8, 3.4, hueco), 0, 0, 3.32), x, 55.4, z, { ry: (k * PI) / 2 }));
    for (const sx of [-1, 1]) P.push(pon(cilindro(0, 0.45, 2, 4, gris3), x + sx * 4.0, 53.7, z + 4.0, { ry: PI / 4 }), pon(cilindro(0, 0.36, 1.6, 4, gris3), x + sx * 3.1, 62.0, z + 3.1, { ry: PI / 4 }));
    return unir(P);
  };
  return {
    piezas: [{ malla: suelo, programa: 'solido' }],
    moviles: [fija(unir([nave, unir(fachada), torre(-19), torre(19)])), aveQuePlanea('#fffdf4', 26, 52, 0.28), aveQuePlanea('#e7e3d6', 34, 60, -0.22, 1.5)],
    alto: 69.5, radio: 28, distancia: 85, tipo: 'explanada', encuadre: 1.5,
    sol: { rumbo: -30, alto: 28 },
    nombre: { es: 'La Catedral de Puebla', en: 'Puebla Cathedral' },
  };
}

// ------------------------------------------------------------------ Baja California Sur: el Arco de Cabo San Lucas
// Según las fuentes consultadas el 2026-12-09 (en.wikipedia.org): una formación de roca granítica en la punta sur de la península,
// donde el Pacífico se junta con el Mar de Cortés, de unos 60 m según una fuente (no hay otra que lo confirme). Aquí: un arco de
// roca entre dos torres, islotes, una lancha que se mece y gaviotas. Proporciones aproximadas.
function arcoCabo() {
  const g1 = '#aaa497', g2 = '#8d877b', g3 = '#c2bcae', arena = '#e3d3a5', mar = '#2f8fb8';
  const col = [g1, g2, g3];
  const roca = (r1, r2, h, x, y, z, i, lados = 7) => pon(cilindro(r1, r2, h, lados, col[i % 3]), x, y, z, { ry: i * 0.7 });
  const roqueda = [
    roca(8, 10, 22, -17, 0, 0, 0), roca(4.8, 7.4, 17, -19, 21, -1, 1), roca(2.2, 4.6, 14, -20.5, 37, -1.5, 2),          // el lado alto, con su aguja
    roca(7, 9.6, 20, 17, 0, 0, 1), roca(3.6, 6, 14, 18.5, 19.5, -1, 0), roca(1.8, 3.4, 8, 19, 32, -1, 2),                // el lado bajo
    pon(cilindro(5.2, 5.2, 33, 8, g1), 16.5, 25, 0, { rz: PI / 2, e: [1, 1, 0.85] }),                                   // el puente de roca: el arco
    pon(cilindro(5.6, 5.6, 28, 8, g2), 14, 26.6, -2.5, { rz: PI / 2, e: [1, 0.8, 0.7] }),                              // su lomo, más atrás
    roca(9, 12, 10, -30, 0, 7, 2), roca(6, 8.5, 7, -36, 0, -6, 0), roca(5, 7, 6, 31, 0, 6, 1), roca(7, 10, 12, 28, 0, -9, 2),
    roca(4.4, 6.2, 5, -7, 0, 12, 1), roca(3.4, 5, 4, 8, 0, 14, 0),                                                      // las rocas al pie
    roca(8, 11, 16, 0, 0, -22, 0, 8), roca(5, 8, 13, -14, 0, -26, 1), roca(5.5, 8.5, 12, 14, 0, -25, 2),                   // el cuerpo de roca que sigue hacia la tierra
  ];
  const islotes = unir([roca(2.4, 3.6, 5, -46, -0.2, 20, 1, 6), roca(1.8, 2.8, 4, 42, -0.2, 24, 2, 6), roca(1.4, 2.2, 3, -54, -0.2, 6, 0, 6)]);
  const apoyo = unir([
    pon(cilindro(120, 120, 0.1, 28, mar), 0, 0.06, 0),                                       // el mar alrededor
    pon(cilindro(40, 44, 0.5, 18, arena), 0, 0, -30), pon(cilindro(18, 20, 0.3, 14, '#efe0b8'), -12, 0.4, -34), // la playita detrás
    ...[[-26, -46], [-14, -52], [-4, -50], [10, -54], [24, -48]].map(([x, z], i) => pon(matorral(2.2 + (i % 3) * 0.6, { semilla: i + 60 }), x, 0.4, z)),
  ]);
  const lancha = unir([
    pon(prisma([[-2.6, -1], [1.8, -1], [3.2, 0], [1.8, 1], [-2.6, 1]], 0.9, '#f4efe4'), 0, 0.2, 0), pon(caja(2.2, 1.3, 1.6, '#e7d9b6'), -0.6, 1.1, 0),
    pon(caja(3.4, 0.14, 2.2, '#2f8fb8'), -0.6, 2.4, 0),
  ]);
  return {
    piezas: [{ malla: apoyo, programa: 'agua' }, { malla: islotes, programa: 'solido' }],
    moviles: [fija(unir(roqueda)),
      movil(lancha, (t, p) => { const a = t * 0.1; p.x = 12 * c(a) + 4; p.z = 36 + 8 * s(a); p.y = 0.1 + 0.18 * s(t * 1.1); p.ry = -a - PI / 2; }),
      aveQuePlanea('#fffdf4', 20, 34, 0.3), aveQuePlanea('#d9d4c6', 28, 40, -0.24, 1.5), aveQuePlanea('#fffdf4', 16, 26, 0.36, 3)],
    alto: 46, radio: 30, distancia: 72, tipo: 'explanada', encuadre: 1.6,
    sol: { rumbo: 32, alto: 26 },
    nombre: { es: 'El Arco de Cabo San Lucas', en: 'The Arch of Cabo San Lucas' },
  };
}

// ------------------------------------------------------------------ Chiapas: el Cañón del Sumidero
// Según las fuentes consultadas el 2026-12-09 (Ramsar, en.wikipedia.org, México Desconocido): paredes de roca de hasta 1,000 m, un río que
// se navega unos 32 km, parque nacional desde 1980. Aquí NO está a escala: las paredes se dibujan más bajas para que quepan en la
// pantalla. Un río que se curva entre dos paredes con franjas de roca, selva en las orillas, una lancha, zopilotes.
function sumidero() {
  const roca1 = '#8c8168', roca2 = '#a39578', roca3 = '#6f6a55', arriba = '#4f7a46';
  const az = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
  const rio = [[0, 90], [0, 50], [3, 20], [8, -10], [4, -40], [-6, -70], [-10, -100], [-6, -135]];
  const xr = (z) => { for (let i = 0; i < rio.length - 1; i++) if (z <= rio[i][1] && z >= rio[i + 1][1]) { const k = (rio[i][1] - z) / (rio[i][1] - rio[i + 1][1]); return rio[i][0] + k * (rio[i + 1][0] - rio[i][0]); } return 0; };
  const pared = (sx) => {
    const P = [];
    for (let i = 0; i < 9; i++) {
      const z = 40 - i * 18, x0 = xr(z) + sx * (21 + 3 * az(i + sx)), ancho = 24 + 8 * az(i + 9), h = 52 + 22 * az(i + 3 + sx * 5);
      const cx = x0 + sx * ancho / 2;
      P.push(pon(prisma([[-ancho / 2, -10], [ancho / 2, -9], [ancho / 2 - 3, 10], [-ancho / 2 + 2, 9]], h * 0.42, roca1), cx, 0, z),
        pon(prisma([[-ancho / 2 + 1, -9], [ancho / 2 - 2, -8], [ancho / 2 - 5, 9], [-ancho / 2 + 4, 8]], h * 0.3, roca2), cx + sx * 1.5, h * 0.42, z),
        pon(prisma([[-ancho / 2 + 3, -8], [ancho / 2 - 4, -7], [ancho / 2 - 7, 8], [-ancho / 2 + 6, 7]], h * 0.28, roca3), cx + sx * 3, h * 0.72, z),
        pon(prisma([[-ancho / 2 + 3, -8], [ancho / 2 - 4, -7], [ancho / 2 - 7, 8], [-ancho / 2 + 6, 7]], 1.4, arriba), cx + sx * 3, h, z));
      P.push(pon(frondoso(7 + 3 * az(i), { detalle: 0, semilla: i * 7 + sx + 5 }), xr(z) + sx * (14 + az(i + 4) * 3), 0, z + 5));
    }
    return P;
  };
  const cauce = unir([pon(caja(30, 0.2, 200, '#8d7f60'), 0, 0, -25)]);
  const agua = rio.slice(0, -1).map(([x, z], i) => { const [x2, z2] = rio[i + 1]; const L = Math.hypot(x2 - x, z2 - z); return pon(caja(14, 0.12, L + 1.5, '#3f8f7a'), (x + x2) / 2, 0.12, (z + z2) / 2, { ry: Math.atan2(x2 - x, z2 - z) }); });
  const lancha = unir([
    pon(prisma([[-2.4, -0.9], [2.0, -0.9], [3.2, 0], [2.0, 0.9], [-2.4, 0.9]], 0.9, '#e86a3a'), 0, 0.3, 0), pon(caja(3, 0.12, 1.9, '#f3efe2'), -0.6, 2.2, 0),
    pon(cilindro(0.08, 0.08, 1.9, 4, '#555'), -1.6, 0.9, 0.7), pon(cilindro(0.08, 0.08, 1.9, 4, '#555'), 0.4, 0.9, 0.7),
  ]);
  return {
    piezas: [{ malla: cauce, programa: 'solido' }, { malla: unir(agua), programa: 'agua' }],
    moviles: [{ ...movil(unir([...pared(-1), ...pared(1)]), () => {}), tinte: [1.7, 1.65, 1.55] },
      movil(lancha, (t, p) => { const u = (t * 0.012) % 1, z = 40 - u * 160; p.z = z; p.x = xr(z); p.y = 0.12 * s(t * 1.6); p.ry = PI + 0.12 * s(t * 0.5); }),
      aveQuePlanea('#2b2622', 30, 70, 0.22), aveQuePlanea('#3a342e', 38, 78, -0.17, 2), aveQuePlanea('#2b2622', 26, 60, 0.28, 4)],
    alto: 70, radio: 40, distancia: 120, tipo: 'explanada', encuadre: 1.25, sinCerros: true,
    sol: { rumbo: 30, alto: 30 },
    nombre: { es: 'El Cañón del Sumidero', en: 'Sumidero Canyon' },
  };
}

// ------------------------------------------------------------------ Palenque: el Templo de las Inscripciones
// Según las fuentes consultadas el 2026-12-09 (en.wikipedia.org, National Geographic, mayaruins.com): una pirámide de nueve niveles
// de unos 27 m (90 pies) con un templo arriba; su tumba interior se halló en 1952. Aquí: nueve terrazas, la escalera al frente, el
// templo con sus cinco entradas y su techo inclinado con cresta, rodeado de selva. Proporciones aproximadas.
function temploInscripciones() {
  const cal = '#d4cab0', cal2 = '#bdb296', cal3 = '#e4dcc6', hueco = '#2d2a28', techo = '#a79b80';
  const N = 9, W0 = 56, D0 = 38, paso = 3, zc = -D0 / 2, yT = N * paso;                         // nueve terrazas que se achican hacia arriba
  const base = [];
  for (let i = 0; i < N; i++) {
    const w = W0 - i * 4.4, d = D0 - i * 2.8, y = i * paso;
    base.push(pon(caja(w, paso, d, i % 2 ? cal2 : cal), 0, y, zc), pon(caja(w + 0.5, 0.3, d + 0.5, cal3), 0, y + paso - 0.3, zc));
  }
  const escalera = [];
  for (let i = 0; i < N * 3; i++) escalera.push(pon(caja(8.4, 1.02, 2.4, i % 2 ? cal3 : cal), 0, i, -1.4 * (i / 3) + 0.2)); // la escalera al frente, peldaño por peldaño
  escalera.push(pon(caja(1.1, 2, 0.1, cal2), -4.9, 0, 0.4), pon(caja(1.1, 2, 0.1, cal2), 4.9, 0, 0.4));
  const zf = zc + 4.7;                                                                         // el frente del templo
  const templo = [pon(caja(24, 0.9, 11, cal3), 0, yT, zc), pon(caja(22, 7.4, 9.4, cal), 0, yT + 0.9, zc)];
  for (let k = 0; k < 5; k++) templo.push(pon(vano(2.4, 4.6, hueco, 0.4), -8.4 + k * 4.2, yT + 0.9, zf + 0.05));               // las cinco entradas
  for (const x of [-10.6, -6.3, -2.1, 2.1, 6.3, 10.6]) templo.push(pon(caja(1.3, 5.6, 0.6, cal3), x, yT + 0.9, zf + 0.15));   // los pilares entre ellas
  templo.push(
    pon(caja(22.6, 0.7, 10, cal3), 0, yT + 8.3, zc),
    pon(lamina([[-10.4, 0], [10.4, 0], [8.2, 5], [-8.2, 5]], 9.6, techo), 0, yT + 9.0, zf + 0.2),                           // el techo inclinado
    pon(caja(16, 4.6, 1.2, cal2), 0, yT + 14.0, zc), pon(caja(14, 0.4, 1.4, cal3), 0, yT + 18.6, zc));                       // la cresta
  const selva = [[-44, -26], [-50, -8], [-40, 10], [44, -24], [50, -4], [42, 12], [-30, -44], [10, -48], [32, -42], [-58, -34], [58, -30]]
    .map(([x, z], i) => pon(frondoso(13 + 4 * (i % 3), { detalle: 1, semilla: 90 + i, verdes: ['#2f6b3a'] }), x, 0, z));
  const palmas = [[-36, 14], [38, 16], [-24, 22], [28, 24]].map(([x, z], i) => pon(palma(8 + i, { giro: i, inclina: 0.12, hojas: 8 }), x, 0, z));
  const suelo = unir([
    pon(cilindro(95, 98, 0.1, 24, '#6f9a52'), 0, 0, -10), pon(caja(64, 0.3, 46, '#a3a07e'), 0, 0, zc), pon(caja(14, 0.25, 44, '#bdb296'), 0, 0.05, 20),
    ...selva, ...palmas, ...[[-20, 8], [24, 10], [-34, 2], [32, 2]].map(([x, z], i) => pon(matorral(2.6, { semilla: i + 70 }), x, 0, z)),
  ]);
  return {
    piezas: [{ malla: suelo, programa: 'solido' }],
    moviles: [fija(unir([...base, ...escalera, ...templo])), aveQuePlanea('#2d6a3a', 22, 44, 0.3), aveQuePlanea('#c24a3a', 30, 52, -0.22, 1.7)],
    alto: 38, radio: 30, distancia: 74, tipo: 'explanada', encuadre: 1.9,
    sol: { rumbo: -30, alto: 30 },
    nombre: { es: 'El Templo de las Inscripciones', en: 'The Temple of the Inscriptions' },
  };
}

// ------------------------------------------------------------------ Hidalgo: los Prismas Basálticos de Santa María Regla
// Según las fuentes consultadas el 2026-12-09 (en.wikipedia.org, México Desconocido, Tus Buenas Noticias, la placa del geoparque): columnas
// de basalto de cinco a ocho lados, de hasta unos 40 m (las fuentes dan de 40 a 50), formadas hace unos 2.5 millones de años cuando
// la lava se enfrió, a un lado de una barranca por la que corre agua. Aquí: una pared de columnas, una cascada y su poza.
function prismasBasalticos() {
  const az = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };
  const tonos = ['#62605d', '#575553', '#6d6a66', '#4d4b49'];
  const columnas = [];
  const fila = (z, n, x0, paso, hBase, radio, k) => { for (let i = 0; i < n; i++) { const h = hBase * (0.55 + 0.45 * az(i * 3 + k)) + 3 * Math.sin(i * 0.5 + k); columnas.push(pon(cilindro(radio, radio * 1.04, Math.max(6, h), 6, tonos[(i + k) % 4]), x0 + i * paso, 0, z, { ry: az(i + k) })); } };
  fila(-8, 18, -34, 3.8, 42, 2.3, 4);              // la pared del fondo, la más alta
  fila(-4, 17, -30, 3.7, 38, 2.2, 1);
  fila(0, 16, -28, 3.8, 30, 2.1, 2);
  fila(3.6, 13, -26, 3.9, 22, 2.0, 3);             // las filas de adelante, más bajas
  for (let i = 0; i < 5; i++) columnas.push(pon(cilindro(1.8, 1.9, 10 + 6 * az(i + 7), 6, tonos[i % 4]), 20 + i * 3.7, 0, 8 + (i % 2) * 2, { ry: i }));  // las que quedaron tiradas junto al agua
  const suelo = unir([
    pon(cilindro(80, 84, 0.2, 22, '#7c7a5a'), 0, -0.1, -6), pon(cilindro(16, 18, 0.18, 18, '#3f7f86'), 14, 0.08, 20),   // la poza
    ...[[-38, 12], [-26, 22], [-48, 2], [44, 12], [54, 0], [36, 28], [-14, 30]].map(([x, z], i) => pon(frondoso(10 + 3 * (i % 3), { detalle: 1, semilla: 130 + i, verdes: ['#2f6b3a'] }), x, 0, z)),
    ...[[-8, 18], [26, 30], [2, 26], [42, 22]].map(([x, z], i) => pon(matorral(2.4, { semilla: i + 80 }), x, 0, z)),
  ]);
  const hilo = (x, w, h, sw) => movil(pon(caja(w, h, 0.5, '#eaf5f7'), 0, 0, 0), (t, p) => { p.x = x + 0.25 * s(t * sw); p.y = 0; p.z = 6.1; p.ey = 1 + 0.015 * s(t * 3 * sw); });
  const bruma = movil(pon(esfera(4.2, 2, 8, '#f3fafb'), 0, 0, 0, { e: [1.5, 0.45, 1] }), (t, p) => { p.x = 14; p.z = 8.2; p.y = 1 + 0.15 * s(t * 0.8); });
  return {
    piezas: [{ malla: suelo, programa: 'solido' }],
    moviles: [{ ...movil(unir(columnas), () => {}), tinte: [1.7, 1.7, 1.7] },
      { ...hilo(10, 3.2, 30, 1.7), alfa: 0.8, tinte: [1, 1, 1] }, { ...hilo(13.5, 1.8, 26, 2.1), alfa: 0.75 }, { ...hilo(7, 1.2, 22, 1.3), alfa: 0.75 },
      { ...bruma, alfa: 0.5 }, aveQuePlanea('#2b2622', 20, 52, 0.2), aveQuePlanea('#3a342e', 26, 58, -0.16, 2)],
    alto: 40, radio: 30, distancia: 56, tipo: 'explanada', encuadre: 1.35,
    sol: { rumbo: 30, alto: 30 },
    nombre: { es: 'Los Prismas Basálticos', en: 'The Basaltic Prisms' },
  };
}

const CONSTRUCTORES = { minerva, angel, 'cristo-noas': cristoNoas, castillo, pipila, 'faro-comercio': faroComercio, 'catedral-zacatecas': catedralZac, tule: arbolTule, 'faro-mazatlan': faroMazatlan, 'catedral-puebla': catedralPuebla, 'arco-cabo': arcoCabo, sumidero, 'templo-inscripciones': temploInscripciones, 'prismas-basalticos': prismasBasalticos };
/** Qué monumento grande tiene cada parada (por id). */
export const MONUMENTO_DE = Object.freeze({ guadalajara: 'minerva', cdmx: 'angel', torreon: 'cristo-noas', yucatan: 'castillo', guanajuato: 'pipila', monterrey: 'faro-comercio', zacatecas: 'catedral-zacatecas', oaxaca: 'tule', sinaloa: 'faro-mazatlan', puebla: 'catedral-puebla', 'cabo-san-lucas': 'arco-cabo', chiapas: 'sumidero', palenque: 'templo-inscripciones', hidalgo: 'prismas-basalticos' });
/** Los nombres de los monumentos que existen. */
export const MONUMENTOS = Object.freeze(Object.keys(CONSTRUCTORES));
/** El monumento grande (o null si no hay uno con ese nombre). */
export function monumento(nombre) {
  const f = Object.prototype.hasOwnProperty.call(CONSTRUCTORES, nombre) ? CONSTRUCTORES[nombre] : null;
  return f ? f() : null;
}
