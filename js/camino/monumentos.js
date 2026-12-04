// Monumentos grandes para la vista 360 «Mirar alrededor» del camino por México: la Minerva (Guadalajara), el Ángel de la
// Independencia (Ciudad de México) y el Cristo de las Noas (Torreón). Dibujo con volumen hecho con código, sin fotos ni modelos de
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
import { m4 } from './mates.js';
import { cilindro, esfera, caja, prisma, toro, unir, transformar } from './mallas.js';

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
/** Árbol redondo de jardín. */
const arbolito = (x, z, h = 6, verde = '#3f7f45') => unir([pon(cilindro(0.25, 0.32, h * 0.45, 6, '#6b4a2f'), x, 0, z), pon(esfera(h * 0.32, 2, 7, verde), x, h * 0.62, z, { e: [1, 0.85, 1] })]);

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
  const cristo = unir([
    parado(tunica, 2.3, blanco), ...pliegues, cuello,
    parado(brazo, 1.3, blanco), parado(espejo(brazo), 1.3, blanco), ...manos, ...pulgares,
    cabeza,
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

const CONSTRUCTORES = { minerva, angel, 'cristo-noas': cristoNoas };
/** Qué monumento grande tiene cada parada (por id). */
export const MONUMENTO_DE = Object.freeze({ guadalajara: 'minerva', cdmx: 'angel', torreon: 'cristo-noas' });
/** Los nombres de los monumentos que existen. */
export const MONUMENTOS = Object.freeze(Object.keys(CONSTRUCTORES));
/** El monumento grande (o null si no hay uno con ese nombre). */
export function monumento(nombre) {
  const f = Object.prototype.hasOwnProperty.call(CONSTRUCTORES, nombre) ? CONSTRUCTORES[nombre] : null;
  return f ? f() : null;
}
