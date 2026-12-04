// Monumentos grandes para la vista 360 «Mirar alrededor» del camino por México: la Minerva (Guadalajara), el Ángel de la
// Independencia (Ciudad de México) y el Cristo de las Noas (Torreón). Dibujo con volumen hecho con código, sin fotos ni modelos de
// nadie: es ILUSTRACIÓN (la interfaz lo rotula «Imagen ilustrativa»). Son obras que se ven desde la vía pública.
//
// Medidas en METROS aproximados (la vista 360 se dibuja a escala de persona: el ojo va a 1,6 m). Cada monumento mira a +z (hacia
// quien lo ve cuando se coloca al norte); la vista 360 lo gira y lo pone en su lugar.
// Devuelve { piezas:[{ malla, programa }], moviles:[{ malla, anima(t) → mat4 }], alto, radio, distancia, nombre:{es,en}, tipo }.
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
function minerva() {
  const piedra = '#e6d9bd', piedra2 = '#d4c4a2', bronce = '#56644f', bronce2 = '#6c7a63', bronce3 = '#48553f';
  const suelo = unir([
    pon(cilindro(48, 48, 0.04, 40, '#6a6a68'), 0, 0, 0),                   // la glorieta (calle)
    pon(cilindro(28, 28.4, 0.3, 40, '#7fb26a'), 0, 0, 0),                  // el jardín
    pon(cilindro(17, 17.4, 0.55, 40, piedra), 0, 0, 0),                    // el borde de la fuente (bajo: desde la calle se ve el agua)
    pon(cilindro(6, 6.6, 1.2, 20, piedra2), 0, 0, 0),
    ...Array.from({ length: 12 }, (_, i) => (i / 12) * TAU + 0.13).filter((a) => s(a) > -0.6).map((a, i) => { return arbolito(22.5 * c(a), 22.5 * s(a), 5.5 + (i % 3), i % 2 ? '#3f7f45' : '#4a8c4f'); }),
  ]);
  const agua = pon(cilindro(16.4, 16.4, 0.05, 40, '#4fb8d6'), 0, 0.45, 0);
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
  // los chorros de la fuente: salen de la orilla del agua, suben en arco (~6 m) y caen hacia el pedestal
  const arco = (t) => [14.5 - 7.5 * t, 0.45 + 0.6 * t + 22 * t * (1 - t)];
  const tramos = [];
  for (let i = 0; i < 5; i++) {
    const [x1, y1] = arco(i / 5), [x2, y2] = arco((i + 1) / 5);
    tramos.push(hueso([x1, y1, 0], [x2, y2, 0], 0.27 - i * 0.025, 0.25 - i * 0.025, 5, i % 2 ? '#dff4ff' : '#c4e9fb'));
  }
  const [xf, yf] = arco(1);
  tramos.push(pon(esfera(0.5, 2, 5, '#ffffff'), xf, yf - 0.3, 0, { e: [1.4, 0.6, 1.4] })); // la espuma donde cae
  const chorro = unir(tramos);
  const moviles = Array.from({ length: 10 }, (_, k) => ({ ...movil(chorro, (t, p) => { p.ry = -(k / 10) * TAU - 0.31; p.ey = 0.9 + 0.1 * s(t * 1.7 + k * 0.9); }), alfa: 0.72 })); // agua: algo transparente
  return {
    piezas: [{ malla: unir([suelo, pedestal, figura]), programa: 'solido' }, { malla: agua, programa: 'agua' }],
    moviles, alto: y0 + 13.5, radio: 17.4, distancia: 40, tipo: 'glorieta',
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
    nombre: { es: 'El Ángel de la Independencia', en: 'The Angel of Independence' },
  };
}

// ------------------------------------------------------------------ Torreón: el Cristo de las Noas
function cristoNoas() {
  const blanco = '#efeae0', blanco2 = '#ddd5c6', piedra = '#d8d0c0';
  const plaza = unir([
    pon(cilindro(26, 27, 0.3, 36, '#d9cfbd'), 0, 0, 0),
    pon(cilindro(4.2, 4.6, 3, 14, piedra), 0, 0.3, 0), pon(cilindro(3.3, 3.5, 1.3, 14, blanco2), 0, 3.3, 0),
    ...[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * TAU; return pon(cilindro(0.9, 1.1, 0.5, 8, '#c9a56a'), 12 * c(a), 0.3, 12 * s(a)); }),
  ]);
  const y0 = 4.6;
  const cristo = unir([
    pon(cilindro(1.6, 2.7, 11, 14, blanco), 0, y0, 0),                          // la túnica
    ...[-1.2, -0.4, 0.4, 1.2].map((x) => pon(caja(0.18, 10, 0.3, blanco2), x, y0 + 0.4, 1.55 + 0.35 * (1.4 - Math.abs(x)))),
    pon(cilindro(1.3, 1.6, 3.2, 14, blanco), 0, y0 + 11, 0),                    // el torso
    pon(caja(4.2, 1.1, 1.9, blanco), 0, y0 + 13.6, 0),                          // los hombros
    pon(cilindro(0.5, 0.55, 0.8, 10, blanco), 0, y0 + 14.6, 0),
    pon(esfera(1.0, 3, 10, blanco), 0, y0 + 16.2, 0),                          // la cabeza
    pon(esfera(1.08, 3, 10, blanco2), 0, y0 + 16.35, -0.25, { e: [1, 1.05, 0.9] }), // el cabello
    hueso([2.0, y0 + 14.1, 0], [7.0, y0 + 12.4, 0.6], 0.62, 0.5, 8, blanco),      // brazos abiertos
    hueso([-2.0, y0 + 14.1, 0], [-7.0, y0 + 12.4, 0.6], 0.62, 0.5, 8, blanco),
    pon(esfera(0.55, 2, 7, blanco), 7.3, y0 + 12.3, 0.7), pon(esfera(0.55, 2, 7, blanco), -7.3, y0 + 12.3, 0.7),
    pon(lamina([[2.2, 0], [6.6, -1.5], [6.2, -2.4], [3.4, -3.6]], 0.3, blanco2), 0, y0 + 14.0, 0.45),  // las mangas que cuelgan
    pon(lamina([[-2.2, 0], [-6.6, -1.5], [-6.2, -2.4], [-3.4, -3.6]], 0.3, blanco2), 0, y0 + 14.0, 0.45),
  ]);
  const ave = unir([pon(esfera(0.3, 2, 6, '#5b4636'), 0, 0, 0, { e: [1.5, 0.7, 1] }), lamina([[0, 0], [1.4, 0.3], [0.2, 0.4]], 0.05, '#4a382b'), lamina([[0, 0], [-1.4, 0.3], [-0.2, 0.4]], 0.05, '#4a382b')]);
  return {
    piezas: [{ malla: unir([plaza, cristo]), programa: 'solido' }],
    moviles: [movil(ave, (t, p) => { const a = t * 0.18; p.x = 20 * c(a); p.z = 20 * s(a); p.y = 26 + 1.5 * s(t * 0.9); p.ry = -a - PI / 2; })],
    alto: y0 + 17.4, radio: 8, distancia: 30, tipo: 'cerro',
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
