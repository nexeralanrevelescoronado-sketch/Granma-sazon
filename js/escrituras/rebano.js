// El pastor, sus ovejas, la barca y los caseríos de «El Camino de las Escrituras».
// Dibujo propio hecho con figuras simples (cajas, cilindros, esferas): un pastor de juguete, no la imagen de nadie.
// Estilo de ilustración: colores cálidos y un contorno oscuro alrededor de cada figura (un «casco» apenas más grande
// y volteado que va dentro de la misma malla; no hace falta ningún programa especial para dibujarlo).
//
// Todas las figuras miran hacia −z (el norte) con los pies en y = 0, como pide el motor (ver js/camino/mates.js).
import { caja, cilindro, esfera, prisma, unir, transformar } from '../camino/mallas.js';
import { m4 } from '../camino/mates.js';

const TINTA = [0.27, 0.17, 0.12];
const P = { // paleta
  tunica: [0.95, 0.89, 0.76], manto: [0.74, 0.36, 0.24], faja: [0.5, 0.3, 0.2], piel: [0.87, 0.67, 0.5], barba: [0.36, 0.24, 0.17], pano: [0.98, 0.96, 0.9],
  cinta: [0.3, 0.42, 0.55], madera: [0.6, 0.41, 0.25], maderaOscura: [0.44, 0.29, 0.18], lana: [0.99, 0.97, 0.92], lanaSombra: [0.93, 0.9, 0.84], cara: [0.33, 0.26, 0.23],
  adobe: [0.93, 0.82, 0.64], adobe2: [0.87, 0.74, 0.55], techo: [0.78, 0.5, 0.34], cupula: [0.96, 0.93, 0.86], piedra: [0.72, 0.68, 0.62], tienda: [0.86, 0.72, 0.52], tienda2: [0.64, 0.4, 0.3],
  vela: [0.98, 0.95, 0.86], oro: [0.98, 0.78, 0.25],
};
const T = (m, o) => transformar(m, m4.componer(o));

/**
 * Agrega el contorno de dibujo a una malla SUAVE: copia sus vértices empujados `grosor` hacia afuera, con los triángulos volteados y
 * de color tinta. Como el motor no dibuja las caras que dan la espalda, del casco solo asoma el borde: una línea alrededor de la figura.
 */
export function conContorno(m, grosor = 0.02, tinta = TINTA) {
  const n = m.pos.length / 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { pos[3 * i + k] = m.pos[3 * i + k] + m.nor[3 * i + k] * grosor; nor[3 * i + k] = -m.nor[3 * i + k]; col[3 * i + k] = tinta[k]; }
  const idx = m.idx.slice();
  for (let t = 0; t + 2 < idx.length; t += 3) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  return unir([m, { pos, nor, col, idx }]);
}
const S = { suave: true };

// ------------------------------------------------------------------------------------------ el pastor (mide ~1,05)
/** Devuelve { cuerpo, brazo }: el cuerpo entero y, aparte, el brazo con el cayado (se mece al andar). El brazo gira sobre el hombro, en (0.2, 0.66, 0). */
export function mallasPastor() {
  const pies = [T(caja(0.1, 0.06, 0.18, P.maderaOscura, S), { t: [-0.08, 0, -0.03] }), T(caja(0.1, 0.06, 0.18, P.maderaOscura, S), { t: [0.08, 0, -0.03] })];
  const tunica = T(cilindro(0.15, 0.25, 0.62, 12, P.tunica, S), { t: [0, 0.05, 0] });
  const faja = T(cilindro(0.176, 0.19, 0.06, 12, P.faja, S), { t: [0, 0.37, 0] });
  const manto = T(cilindro(0.13, 0.215, 0.26, 12, P.manto, S), { t: [0, 0.45, 0.01] });
  const cuello = T(cilindro(0.06, 0.07, 0.06, 8, P.piel, S), { t: [0, 0.7, 0] });
  const cabeza = T(esfera(0.135, 8, 12, P.piel, S), { t: [0, 0.87, 0] });
  const barba = T(esfera(0.1, 6, 10, P.barba, S), { t: [0, 0.8, -0.06], e: [1, 0.85, 0.8] });
  const pano = T(esfera(0.15, 8, 12, P.pano, S), { t: [0, 0.9, 0.035], e: [1.02, 0.98, 1] });
  const caida = T(caja(0.25, 0.3, 0.07, P.pano, S), { t: [0, 0.62, 0.115], rx: -0.12 });
  const cinta = T(cilindro(0.152, 0.152, 0.035, 12, P.cinta, S), { t: [0, 0.93, 0.03], rx: -0.14 });
  const brazoIzq = T(cilindro(0.045, 0.055, 0.3, 8, P.tunica, S), { t: [-0.2, 0.36, 0], rz: 0.14 });
  const manoIzq = T(esfera(0.05, 5, 8, P.piel, S), { t: [-0.245, 0.36, 0] });
  const cuerpo = conContorno(unir([...pies, tunica, faja, manto, cuello, cabeza, barba, pano, caida, cinta, brazoIzq, manoIzq]), 0.022);

  // brazo derecho + cayado (origen en el hombro)
  const brazo = T(cilindro(0.045, 0.055, 0.3, 8, P.tunica, S), { t: [0.05, -0.27, -0.1], rx: 0.5, rz: -0.25 });
  const mano = T(esfera(0.05, 5, 8, P.piel, S), { t: [0.13, -0.24, -0.2] });
  const vara = T(cilindro(0.022, 0.026, 1.12, 7, P.madera, S), { t: [0.13, -0.66, -0.2] });
  const gancho = [];
  for (let i = 0; i < 6; i++) { // el gancho del cayado: seis tramitos en arco hacia el frente
    const a0 = (Math.PI * i) / 6, r = 0.085;
    gancho.push(T(cilindro(0.02, 0.022, 0.052, 6, P.madera, S), { t: [0.13, 0.46 + Math.sin(a0) * r, -0.2 - r + Math.cos(a0) * r], rx: -(a0 + Math.PI / 12) }));
  }
  return { cuerpo, brazo: conContorno(unir([brazo, mano, vara, ...gancho]), 0.016), hombro: [0.2, 0.66, 0] };
}

// ------------------------------------------------------------------------------------------ las ovejas (largo ~0,5)
export function mallaOveja() {
  const lana = [
    T(esfera(0.17, 7, 10, P.lana, S), { t: [0, 0.27, 0.02], e: [1, 0.92, 1.25] }),
    T(esfera(0.11, 6, 8, P.lana, S), { t: [0.07, 0.36, -0.08] }), T(esfera(0.11, 6, 8, P.lana, S), { t: [-0.07, 0.36, -0.07] }),
    T(esfera(0.115, 6, 8, P.lanaSombra, S), { t: [0.06, 0.34, 0.12] }), T(esfera(0.115, 6, 8, P.lana, S), { t: [-0.06, 0.35, 0.11] }),
    T(esfera(0.06, 5, 7, P.lana, S), { t: [0, 0.3, 0.24] }),                                   // la colita
    T(esfera(0.075, 5, 8, P.lana, S), { t: [0, 0.43, -0.2] }),                                  // el copete
  ];
  const cabeza = T(esfera(0.085, 7, 10, P.cara, S), { t: [0, 0.34, -0.25], e: [0.9, 0.95, 1.15] });
  const orejas = [T(esfera(0.04, 4, 6, P.cara, S), { t: [0.09, 0.36, -0.21], e: [1.5, 0.5, 0.8] }), T(esfera(0.04, 4, 6, P.cara, S), { t: [-0.09, 0.36, -0.21], e: [1.5, 0.5, 0.8] })];
  const patas = [[0.08, -0.1], [-0.08, -0.1], [0.08, 0.13], [-0.08, 0.13]].map(([x, z]) => T(cilindro(0.028, 0.024, 0.16, 6, P.cara, S), { t: [x, 0, z] }));
  return conContorno(unir([...lana, cabeza, ...orejas, ...patas]), 0.018);
}

// ------------------------------------------------------------------------------------------ la barca (eslora ~3,4)
export function mallaBarca() {
  const perfil = (k) => [[0, -1.7], [0.42, -1.15], [0.66, -0.3], [0.68, 0.6], [0.5, 1.4], [0, 1.6], [-0.5, 1.4], [-0.68, 0.6], [-0.66, -0.3], [-0.42, -1.15]].map(([x, z]) => [x * k, z * k]);
  const casco = T(prisma(perfil(1), 0.34, P.madera), { t: [0, -0.16, 0] });
  const borda = T(prisma(perfil(1.06), 0.07, P.maderaOscura), { t: [0, 0.16, 0] });
  const cubierta = T(prisma(perfil(0.9), 0.03, [0.74, 0.56, 0.38]), { t: [0, 0.205, 0] });
  const palo = T(cilindro(0.035, 0.045, 1.9, 7, P.maderaOscura), { t: [0, 0.2, -0.75] });
  const verga = T(cilindro(0.025, 0.025, 1.3, 6, P.maderaOscura), { t: [-0.65, 1.95, -0.75], rz: -Math.PI / 2 });
  const vela = T(caja(1.2, 1.2, 0.04, P.vela), { t: [0, 0.72, -0.78] });
  return unir([casco, borda, cubierta, palo, verga, vela]);
}

// ------------------------------------------------------------------------------------------ caseríos y señales de los lugares
const casa = (w, h, d, x, z, c = P.adobe) => unir([T(caja(w, h, d, c), { t: [x, 0, z] }), T(caja(w * 1.08, 0.035, d * 1.08, P.adobe2), { t: [x, h, z] })]);
/** El caserío de un lugar según su tipo ('ciudad', 'monte', 'region', 'rio', 'isla'); `grande` para las ciudades principales. Cabe en un círculo de radio ~0,6. */
export function mallaLugar(tipo, grande = false) {
  if (tipo === 'monte') { // un altar de piedras
    return unir([T(caja(0.42, 0.14, 0.34, P.piedra), {}), T(caja(0.3, 0.12, 0.26, [0.66, 0.62, 0.57]), { t: [0.02, 0.14, 0], ry: 0.3 }), T(caja(0.18, 0.1, 0.16, P.piedra), { t: [-0.01, 0.26, 0.01], ry: -0.2 })]);
  }
  if (tipo === 'region' || tipo === 'rio') { // un campamento de tiendas
    const tienda = (x, z, k, c) => T(prisma([[-0.24, 0], [0.24, 0], [0, 0.3]], 0.42, c), { t: [x, 0, z + 0.21 * k], rx: -Math.PI / 2, e: [k, k, k] });
    return unir([tienda(-0.2, 0.05, 1, P.tienda), tienda(0.25, -0.12, 0.85, P.tienda2), tienda(0.12, 0.3, 0.7, P.tienda)]);
  }
  if (tipo === 'isla') return unir([casa(0.26, 0.2, 0.24, -0.08, 0.02), T(esfera(0.11, 5, 8, P.cupula), { t: [-0.08, 0.2, 0.02] }), T(caja(0.3, 0.26, 0.26, P.piedra), { t: [0.24, 0, -0.1], ry: 0.5 })]);
  const k = grande ? 1.25 : 1;
  const m = unir([
    casa(0.3, 0.26, 0.28, -0.22, 0.08), casa(0.24, 0.36, 0.24, 0.1, -0.14, P.adobe2), casa(0.26, 0.2, 0.3, 0.26, 0.2), casa(0.2, 0.18, 0.2, -0.12, -0.26),
    T(esfera(0.1, 5, 8, P.cupula), { t: [0.1, 0.39, -0.14] }),
    ...(grande ? [T(cilindro(0.07, 0.08, 0.52, 8, P.adobe), { t: [-0.34, 0, -0.2] }), T(cilindro(0, 0.09, 0.12, 8, P.techo), { t: [-0.34, 0.52, -0.2] }), casa(0.22, 0.24, 0.22, 0.42, -0.12)] : []),
  ]);
  return k === 1 ? m : T(m, { e: [k, k, k] });
}
/** El banderín de un lugar donde se abre un libro: asta y pendón (se tiñe al dibujarlo: por leer, leyendo o leído). */
export function mallaBanderin() {
  return unir([T(cilindro(0.018, 0.022, 0.95, 6, P.maderaOscura), {}), T(prisma([[0, 0], [0.34, 0.1], [0, 0.2]], 0.02, [1, 1, 1]), { t: [0.018, 0.73, 0.01], rx: -Math.PI / 2 })]);
}
export const COLORES = P;
