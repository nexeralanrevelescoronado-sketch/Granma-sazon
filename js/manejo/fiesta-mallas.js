// Carreras de fiesta (SPEC-manejo-carreras §9): las mallas de las cajas sorpresa y de los objetos que se ven en la pista. Todo es
// dibujo original con primitivas (cajas, cilindros y esferas), sin texturas ni marcas. Lógica pura: sin DOM ni WebGL (la escena las sube).
//
// Ejes de cada malla: base en y = 0 (salvo el escudo, centrado), «adelante» = −z (igual que los vehículos), así se colocan con
// m4.componer({ t: [x, y, z], ry: rumbo }).
import { m4 } from '../camino/mates.js';
import { caja, cilindro, esfera, unir, transformar } from '../camino/mallas.js';

const T = (m, o) => transformar(m, m4.componer(o));
const ROSA = [0.84, 0.25, 0.5], AMARILLO = [0.98, 0.8, 0.2], TURQUESA = [0.16, 0.66, 0.7], BLANCO = [0.97, 0.96, 0.93], ROJO = [0.86, 0.18, 0.14];
const NARANJA = [0.96, 0.5, 0.14], VERDE = [0.2, 0.62, 0.32], MORADO = [0.55, 0.32, 0.78], AZUL = [0.2, 0.5, 0.92], CAFE = [0.38, 0.24, 0.12];
const PAPEL = [ROSA, AMARILLO, TURQUESA, NARANJA, VERDE, MORADO, AZUL, ROJO];

/** Caja sorpresa: regalo de 1,1 m con listones en cruz y moño (los colores varían con `k`). */
export function mallaRegalo(k = 0) {
  const fondo = [ROSA, TURQUESA, AMARILLO, MORADO][((k % 4) + 4) % 4];
  const liston = fondo === AMARILLO ? ROSA : AMARILLO;
  return unir([
    caja(1.1, 1.1, 1.1, fondo),
    caja(1.14, 1.12, 0.22, liston), caja(0.22, 1.12, 1.14, liston),
    T(esfera(0.2, 5, 8, liston), { t: [-0.16, 1.2, 0], e: [1.3, 0.8, 0.7] }),
    T(esfera(0.2, 5, 8, liston), { t: [0.16, 1.2, 0], e: [1.3, 0.8, 0.7] }),
  ]);
}

/** Cohete de feria: tubo de cartón a rayas con punta y aletas, acostado hacia −z. */
export function mallaCohete() {
  const partes = [];
  for (let i = 0; i < 4; i++) partes.push(T(cilindro(0.17, 0.17, 0.26, 10, i % 2 ? BLANCO : ROJO), { t: [0, 0, 0.52 - 0.26 * i], rx: -Math.PI / 2 }));
  partes.push(T(cilindro(0, 0.17, 0.34, 10, AMARILLO), { t: [0, 0, -0.52], rx: -Math.PI / 2 }));
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) partes.push(T(caja(y ? 0.05 : 0.22, y ? 0.22 : 0.05, 0.28, AZUL), { t: [x * 0.17, y * 0.17 - (y ? 0.11 : 0.025), 0.42] }));
  return T(unir(partes), { t: [0, 0, 0] });
}

/** Globo de agua: esfera azul clarita un poco estirada, con su nudito. */
export function mallaGlobo() {
  return unir([T(esfera(0.42, 7, 10, [0.45, 0.72, 0.98], { suave: true }), { t: [0, 0.42, 0], e: [1, 1.12, 1] }), T(esfera(0.07, 4, 6, [0.3, 0.55, 0.9]), { t: [0, 0.92, 0] })]);
}

/** Cáscara de plátano tirada en el piso: tres hojas amarillas abiertas y la puntita café. */
export function mallaCascara() {
  const hojas = [0, 2.1, 4.2].map((a) => T(esfera(0.3, 5, 8, AMARILLO), { t: [Math.sin(a) * 0.28, 0.06, Math.cos(a) * 0.28], ry: a, e: [0.45, 0.22, 1.2] }));
  return unir([...hojas, T(esfera(0.16, 5, 8, [0.95, 0.88, 0.45]), { t: [0, 0.1, 0] }), T(caja(0.08, 0.12, 0.08, CAFE), { t: [0, 0.12, 0] })]);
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

/** Escudo de piñata: burbuja rosa centrada (la escena la escala al vehículo y la dibuja translúcida), con picos de piñata alrededor. */
export function mallaEscudo() {
  const picos = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    picos.push(T(cilindro(0, 0.12, 0.34, 6, PAPEL[i % PAPEL.length]), { t: [Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92], rz: -Math.cos(a) * Math.PI / 2, rx: Math.sin(a) * Math.PI / 2 }));
  }
  return unir([esfera(1, 8, 14, [1, 0.55, 0.78], { suave: true }), ...picos]);
}
