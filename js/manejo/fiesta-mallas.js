// Carreras de fiesta (SPEC-manejo-carreras §9): las mallas de las piñatitas de premio y de los objetos que se ven en la pista. Todo es
// dibujo original con primitivas (cajas, cilindros y esferas), sin texturas ni marcas. Lógica pura: sin DOM ni WebGL (la escena las sube).
//
// Ejes de cada malla: base en y = 0 (la piñatita y la sombrilla dicen dónde va su y = 0), «adelante» = −z (igual que los vehículos), así se colocan con
// m4.componer({ t: [x, y, z], ry: rumbo }).
import { m4 } from '../camino/mates.js';
import { caja, cilindro, esfera, unir, transformar } from '../camino/mallas.js';

const T = (m, o) => transformar(m, m4.componer(o));
const ROSA = [0.84, 0.25, 0.5], AMARILLO = [0.98, 0.8, 0.2], TURQUESA = [0.16, 0.66, 0.7], BLANCO = [0.97, 0.96, 0.93], ROJO = [0.86, 0.18, 0.14];
const NARANJA = [0.96, 0.5, 0.14], VERDE = [0.2, 0.62, 0.32], MORADO = [0.55, 0.32, 0.78], AZUL = [0.2, 0.5, 0.92], CAFE = [0.38, 0.24, 0.12];
const PAPEL = [ROSA, AMARILLO, TURQUESA, NARANJA, VERDE, MORADO, AZUL, ROJO];

/** Piñatita de premio: estrella de piñata (bola con 7 picos de papel de colores y sus flecos) colgada de un mecate.
 *  El centro de la bola queda en y = 0 y el mecate sube 2,2 m; la escena la cuelga sobre la pista (los colores varían con `k`). */
export function mallaPinatita(k = 0) {
  const kk = ((k % 4) + 4) % 4, cuerpo = [ROSA, TURQUESA, AMARILLO, MORADO][kk];
  const partes = [esfera(0.42, 6, 10, cuerpo, { suave: true }), T(caja(0.04, 2.2, 0.04, CAFE), { t: [0, 0.38, 0] })];
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, -0.7, 0], [-0.7, -0.7, 0], [0, -1, 0]];
  dirs.forEach(([x, y, z], i) => {
    const c = PAPEL[(i + kk * 2) % PAPEL.length];
    // el cono nace en y=0 y apunta a +y: se acuesta hacia su dirección
    const rz = -Math.atan2(x, y), rx = Math.atan2(z, Math.hypot(x, y));
    partes.push(T(cilindro(0, 0.16, 0.55, 6, c), { t: [x * 0.36, y * 0.36, z * 0.36], rx, rz }));
    partes.push(T(caja(0.05, 0.26, 0.05, PAPEL[(i + 3) % PAPEL.length]), { t: [x * 0.92, y * 0.92 - 0.26, z * 0.92] })); // fleco
  });
  return unir(partes);
}

/** Cohete de colores (de los de feria): tubo de cartón a rayas con punta, aletas y su vara larga atrás, acostado hacia −z. */
export function mallaCohete() {
  const partes = [];
  for (let i = 0; i < 4; i++) partes.push(T(cilindro(0.17, 0.17, 0.26, 10, i % 2 ? BLANCO : ROJO), { t: [0, 0, 0.52 - 0.26 * i], rx: -Math.PI / 2 }));
  partes.push(T(cilindro(0, 0.17, 0.34, 10, AMARILLO), { t: [0, 0, -0.52], rx: -Math.PI / 2 }));
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) partes.push(T(caja(y ? 0.05 : 0.22, y ? 0.22 : 0.05, 0.28, AZUL), { t: [x * 0.17, y * 0.17 - (y ? 0.11 : 0.025), 0.42] }));
  partes.push(T(caja(0.05, 0.05, 1.3, CAFE), { t: [0, -0.025, 1.3] })); // la vara de carrizo
  return unir(partes);
}

/** Globo de agua: esfera azul clarita un poco estirada, con su nudito. */
export function mallaGlobo() {
  return unir([T(esfera(0.42, 7, 10, [0.45, 0.72, 0.98], { suave: true }), { t: [0, 0.42, 0], e: [1, 1.12, 1] }), T(esfera(0.07, 4, 6, [0.3, 0.55, 0.9]), { t: [0, 0.92, 0] })]);
}

/** Palomitas regadas en el piso: un montoncito de palomitas (posiciones fijas) y su bolsita a rayas tirada de lado. */
export function mallaPalomitas() {
  const partes = [];
  let q = 777;
  const rnd = () => { q = (q * 1103515245 + 12345) >>> 0; return q / 4294967296; };
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, r = 1.9 * Math.sqrt(rnd());
    partes.push(T(esfera(0.1 + rnd() * 0.05, 3, 5, i % 5 ? [0.99, 0.96, 0.86] : [0.98, 0.84, 0.42]), { t: [Math.cos(a) * r, 0.08, Math.sin(a) * r] }));
  }
  const bolsa = [];
  for (let i = 0; i < 4; i++) bolsa.push(T(caja(0.1, 0.5, 0.36, i % 2 ? BLANCO : ROJO), { t: [-0.15 + i * 0.1, 0, 0] }));
  partes.push(T(unir(bolsa), { t: [0.4, 0.18, -0.3], rz: Math.PI / 2, ry: 0.5 }));
  return unir(partes);
}

/** Nube de confeti: papelitos de colores quietos en el aire, en una bola de ~3,5 m (posiciones fijas, sin azar del sistema). */
export function mallaConfeti() {
  const partes = [];
  let s = 12345;
  const rnd = () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 3.4 * Math.sqrt(rnd()), y = 0.3 + rnd() * 2.6;
    partes.push(T(caja(0.2, 0.03, 0.14, PAPEL[i % PAPEL.length]), { t: [Math.cos(a) * r, y, Math.sin(a) * r], ry: rnd() * 3, rx: rnd() * 1.2, rz: rnd() * 1.2 }));
  }
  return unir(partes);
}

/** Sombrilla de feria: techito de gajos de colores (radio 1) con su palo; la base del techo en y = 0 y el palo baja 0,6 m.
 *  La escena la pone sobre el vehículo mientras protege. */
export function mallaSombrilla() {
  const partes = [cilindro(0, 1, 0.38, 8, AMARILLO), T(cilindro(0, 0.62, 0.24, 8, ROSA), { t: [0, 0.15, 0] }), T(esfera(0.06, 4, 6, ROJO), { t: [0, 0.4, 0] })];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    partes.push(T(esfera(0.07, 4, 6, PAPEL[i % PAPEL.length]), { t: [Math.cos(a) * 0.98, -0.02, Math.sin(a) * 0.98] }));
  }
  partes.push(T(caja(0.05, 0.62, 0.05, CAFE), { t: [0, -0.6, 0] }));
  return unir(partes);
}
