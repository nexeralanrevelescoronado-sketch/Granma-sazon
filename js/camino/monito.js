// El monito del camino: un muñeco de bloques redondeados armado con código (SPEC §4.9). Código propio, sin modelos ni librerías.
// Mide 1,1 de alto, tiene los pies en y = 0 y mira hacia −z (rumbo 0 = norte); la escena lo pone con Traslación(x, y, z)·giroY(−rumbo).
//
// Cada `parte` es una malla ya colocada en la pose de reposo del muñeco; `pose()` devuelve, para cada una, la matriz `modelo` que la lleva
// a su sitio en ese cuadro (relativa al muñeco; la escena le antepone la matriz del muñeco). `pose()` NO reserva memoria: devuelve SIEMPRE
// el mismo arreglo de { id, modelo } con las mismas matrices reescritas, así que hay que leerlas (o copiarlas) antes de la siguiente llamada.
import { m4 } from './mates.js';
import { color, caja, cilindro, esfera, prisma, unir, transformar } from './mallas.js';
import { PIELES } from '../mipersonaje.js';

export const ALTURA = 1.1;

/** Los 5 accesorios que se ganan con sellos (los mismos ids y números que ACCESORIOS_SELLOS de juego.js). */
export const ACCESORIOS = [
  { id: 'sombrero', sellos: 3, es: 'Sombrero de paja', en: 'Straw hat' },
  { id: 'mochila', sellos: 7, es: 'Mochila de caminante', en: 'Hiker\'s backpack' },
  { id: 'baston', sellos: 11, es: 'Bastón de caminante con listón', en: 'Walking stick with a ribbon' },
  { id: 'rebozo', sellos: 15, es: 'Rebozo de colores', en: 'Colorful rebozo shawl' },
  { id: 'corona-flores', sellos: 20, es: 'Corona de flores de cempasúchil', en: 'Marigold flower crown' },
];

// ------------------------------------------------------------------ colores de la ropa (se parecen a los de «Mi personaje»)
// [torso, parte de abajo, acento]; `falda` = lleva falda cuando el cuerpo es de mujer.
const CREMA = '#FAF3E3', TERRA = '#C8553D', VERDE = '#2E8B83', OLLA = '#F2A93B', NOCHE = '#1F2A44', PLATA = '#D8DEE4', CAFE = '#4A2E1B';
const ROPA = {
  blusa: { c: [CREMA, '#2E6F6A', '#D63F8C'], falda: true },
  delantal: { c: [CREMA, '#2E6F6A', TERRA], falda: true },
  rebozo: { c: [CREMA, '#2E6F6A', '#B3472F'], falda: true },
  sombrero: { c: [CREMA, '#7A5A36', '#B3472F'], falda: false },
  cintas: { c: [TERRA, '#2E6F6A', OLLA], falda: true },
  sarape: { c: [CREMA, '#3B4A6B', '#D63F8C'], falda: false },
  china: { c: ['#FFFDF7', VERDE, TERRA], falda: true },
  charro: { c: [CAFE, NOCHE, PLATA], falda: false },
  mariachi: { c: [NOCHE, NOCHE, PLATA], falda: false },
  catrina: { c: ['#D6286F', '#B01E5A', '#FFC933'], falda: true },
  fiesta: { c: ['#8E3B8E', '#8E3B8E', OLLA], falda: true },
  campeon: { c: ['#D62828', '#D62828', OLLA], falda: false },
  caperucita: { c: [CREMA, '#3F6B3A', '#D0382B'], falda: true },
  bosque: { c: ['#3F6B3A', CAFE, CREMA], falda: true },
  pirata: { c: [CREMA, NOCHE, TERRA], falda: false },
  luchador: { c: ['#256F69', '#256F69', TERRA], falda: false },
  quijote: { c: ['#AEB6BF', '#8B95A1', '#D9A441'], falda: false },
  sancho: { c: ['#8A6A3F', '#6E5230', '#B3472F'], falda: false },
  alicia: { c: ['#3F6FB5', '#FFFDF7', '#F4C95D'], falda: true },
  pinocho: { c: ['#D0382B', '#3F6FB5', '#F4C95D'], falda: false },
};
const PELO = '#2B1A12', PIEL_DEFECTO = '#E8B98D', ZAPATO = '#3A2416';

// ------------------------------------------------------------------ armado de piezas
const pon = (m, x = 0, y = 0, z = 0, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));
const sombreado = (c, k) => color.oscurecer(c, k);

/** El color de piel: un '#rrggbb' o el id de «Mi personaje» ('p1'…'p6'). */
function colorPiel(p) {
  if (typeof p === 'string' && /^p[1-6]$/.test(p)) return (PIELES.find((x) => x.id === p) || { color: PIEL_DEFECTO }).color;
  return typeof p === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(p) ? p : PIEL_DEFECTO;
}

/** Peinado como geometría sencilla, alrededor de la cabeza (centro en (0, 0.87, 0), radio 0,14, cara hacia −z). */
function peinadoDe(id) {
  const cy = 0.87, r = 0.14;
  // gorro: una esfera un poco más grande, corrida hacia atrás y arriba, que deja libre la cara
  const gorro = (k = 1.1, dz = 0.03, dy = 0.025) => pon(esfera(r * k, 3, 8, PELO), 0, cy + dy, dz, { e: [1.02, 1, 1.03] });
  switch (id) {
    case 'suelto': return unir([gorro(1.12, 0.035, 0.02), pon(caja(0.27, 0.34, 0.07, PELO), 0, 0.55, 0.115), pon(caja(0.06, 0.26, 0.06, PELO), -0.13, 0.66, 0.02), pon(caja(0.06, 0.26, 0.06, PELO), 0.13, 0.66, 0.02)]);
    case 'chongo': return unir([gorro(1.1, 0.03, 0.02), pon(esfera(0.07, 3, 6, PELO), 0, cy + 0.145, 0.06)]);
    case 'corto': return gorro(1.07, 0.02, 0.012);
    case 'chino': return unir([gorro(1.08, 0.025, 0.015), ...[[-0.11, 0.07, -0.01], [0.11, 0.07, -0.01], [0, 0.12, -0.04], [-0.09, 0.1, 0.07], [0.09, 0.1, 0.07], [0, 0.1, 0.1]].map(([x, y, z]) => pon(esfera(0.055, 2, 6, PELO), x, cy + y, z))]);
    case 'trenzas':
    default: return unir([gorro(1.1, 0.03, 0.02), ...[-1, 1].flatMap((s) => [pon(cilindro(0.032, 0.036, 0.13, 5, PELO), s * 0.125, 0.62, 0.05), pon(cilindro(0.028, 0.034, 0.12, 5, sombreado(PELO, -0.0)), s * 0.125, 0.5, 0.06), pon(esfera(0.034, 2, 5, '#D63F8C'), s * 0.125, 0.5, 0.06)])]);
  }
}

/** Lo que la ropa le pone en la cabeza (sombrero, capucha, corona, paliacate…); devuelve [] si no lleva nada. */
function tocadoDe(ropa, acento) {
  const cy = 0.87;
  switch (ropa) {
    case 'sombrero': return [pon(cilindro(0.27, 0.27, 0.025, 10, '#E6CB8A'), 0, cy + 0.085, 0), pon(cilindro(0.12, 0.14, 0.1, 8, '#DDBE78'), 0, cy + 0.09, 0), pon(cilindro(0.125, 0.125, 0.025, 8, '#B3472F'), 0, cy + 0.105, 0)];
    case 'charro': return [pon(cilindro(0.26, 0.26, 0.025, 10, CAFE), 0, cy + 0.085, 0), pon(cilindro(0.11, 0.14, 0.12, 8, CAFE), 0, cy + 0.09, 0), pon(cilindro(0.125, 0.125, 0.025, 8, PLATA), 0, cy + 0.11, 0)];
    case 'mariachi': return [pon(cilindro(0.26, 0.26, 0.025, 10, NOCHE), 0, cy + 0.085, 0), pon(cilindro(0.11, 0.14, 0.12, 8, NOCHE), 0, cy + 0.09, 0), pon(cilindro(0.125, 0.125, 0.025, 8, PLATA), 0, cy + 0.11, 0)];
    case 'caperucita': return [pon(esfera(0.158, 3, 8, '#D0382B'), 0, cy + 0.01, 0.03, { e: [1.05, 1.0, 1.07] })];
    case 'pirata': return [pon(esfera(0.15, 3, 8, TERRA), 0, cy + 0.04, 0.01, { e: [1.05, 0.7, 1.05] }), pon(caja(0.07, 0.06, 0.05, TERRA), 0.15, cy + 0.01, 0.1)];
    case 'catrina': case 'fiesta': return [...[0, 1, 2, 3, 4, 5].map((i) => pon(esfera(0.04, 2, 5, ['#FFC933', '#D63F8C', '#F7871F', '#7B2FBE', '#2FA6C8', '#4BAF5E'][i]), 0.145 * Math.sin((i * Math.PI * 2) / 6), cy + 0.11, 0.145 * Math.cos((i * Math.PI * 2) / 6)))];
    case 'quijote': return [pon(cilindro(0.12, 0.14, 0.1, 8, '#AEB6BF'), 0, cy + 0.1, 0), pon(cilindro(0.05, 0.05, 0.1, 5, '#D9A441'), 0, cy + 0.2, 0)];
    case 'campeon': return [pon(cilindro(0.15, 0.15, 0.03, 8, acento), 0, cy + 0.12, 0)];
    default: return [];
  }
}

/** Piezas de cada accesorio (en la pose de reposo) y a qué parte del cuerpo siguen. */
function accesorio(id) {
  switch (id) {
    case 'sombrero': return { sigue: 'cabeza', malla: unir([pon(cilindro(0.25, 0.25, 0.025, 10, '#E6CB8A'), 0, 0.93, 0), pon(cilindro(0.12, 0.13, 0.1, 8, '#DDBE78'), 0, 0.95, 0), pon(cilindro(0.13, 0.13, 0.025, 8, '#B3472F'), 0, 0.97, 0)]) };
    case 'mochila': return { sigue: 'torso', malla: unir([pon(caja(0.2, 0.26, 0.1, '#B3472F'), 0, 0.46, 0.135), pon(caja(0.14, 0.1, 0.05, '#8F3A27'), 0, 0.52, 0.2), pon(caja(0.04, 0.3, 0.025, '#7A5A36'), -0.07, 0.45, -0.1), pon(caja(0.04, 0.3, 0.025, '#7A5A36'), 0.07, 0.45, -0.1)]) };
    case 'baston': return { sigue: 'brazoD', malla: unir([pon(cilindro(0.016, 0.018, 0.95, 5, '#7A4A2B'), 0.235, 0, -0.1), pon(caja(0.025, 0.05, 0.12, '#D63F8C'), 0.235, 0.58, -0.1), pon(esfera(0.03, 2, 5, '#5A3A22'), 0.235, 0.96, -0.1)]) };
    case 'rebozo': return { sigue: 'torso', malla: unir([pon(caja(0.42, 0.07, 0.24, '#B3472F'), 0, 0.71, 0, { rz: 0.0 }), pon(caja(0.07, 0.34, 0.22, '#B3472F'), -0.14, 0.4, -0.0, { rz: 0.35 }), pon(caja(0.34, 0.05, 0.215, '#F2A93B'), 0, 0.62, 0, { rz: 0.0 }), pon(caja(0.05, 0.2, 0.05, '#2E8B83'), 0.0, 0.5, -0.12)]) };
    case 'corona-flores': return { sigue: 'cabeza', malla: unir([...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => pon(esfera(0.034, 2, 5, i % 2 ? '#F7871F' : '#FFB400'), 0.138 * Math.sin((i * Math.PI * 2) / 8), 0.985, 0.138 * Math.cos((i * Math.PI * 2) / 8))), pon(cilindro(0.135, 0.135, 0.012, 8, '#4BAF5E'), 0, 0.975, 0)]) };
    default: return null;
  }
}

/** Escribe en `o` la matriz Traslación(t + p)·Ry·Rx·Rz·Traslación(−p): gira alrededor de la articulación p y luego desplaza. Sin reservar memoria. */
function articulacion(o, px, py, pz, rx, ry, rz, tx, ty, tz) {
  const cx = Math.cos(rx), sx = Math.sin(rx), cy = Math.cos(ry), sy = Math.sin(ry), cz = Math.cos(rz), sz = Math.sin(rz);
  const a = cy * cz + sy * sx * sz, b = cx * sz, c = -sy * cz + cy * sx * sz;
  const d = -cy * sz + sy * sx * cz, e = cx * cz, f = sy * sz + cy * sx * cz;
  const g = sy * cx, h = -sx, i = cy * cx;
  o[0] = a; o[1] = b; o[2] = c; o[3] = 0;
  o[4] = d; o[5] = e; o[6] = f; o[7] = 0;
  o[8] = g; o[9] = h; o[10] = i; o[11] = 0;
  o[12] = tx + px - (a * px + d * py + g * pz); o[13] = ty + py - (b * px + e * py + h * pz); o[14] = tz + pz - (c * px + f * py + i * pz); o[15] = 1;
  return o;
}

/**
 * @param {{ cuerpo?:'mujer'|'hombre', piel?:string, peinado?:string, ropa?:string }} cfg  lo que eligió la persona en «Mi personaje» (`piel` puede ser '#rrggbb' o 'p1'…'p6')
 * @param {{ sellos?:number, reducir?:boolean }} opc  `sellos`: cuántos lleva (3, 7, 11, 15 y 20 desbloquean un accesorio); `reducir`: «reducir movimiento»
 */
export function crearMonito(cfg = {}, { sellos = 0, reducir = false } = {}) {
  const hombre = cfg && cfg.cuerpo === 'hombre';
  const piel = colorPiel(cfg && cfg.piel);
  const ropaId = cfg && Object.prototype.hasOwnProperty.call(ROPA, cfg.ropa) ? cfg.ropa : 'blusa';
  const { c: [cTorso, cBajo, cAcento], falda } = ROPA[ropaId];
  const conFalda = !hombre && falda;
  const peinado = cfg && typeof cfg.peinado === 'string' ? cfg.peinado : 'trenzas';
  const oscuro = (c1) => sombreado(c1, 0.12);
  const sx = hombre ? 0.17 : 0.15; // medio hombro

  // --- piezas en la pose de reposo
  const torsoPartes = [
    pon(caja(sx * 2 + 0.02, 0.34, hombre ? 0.19 : 0.17, cTorso), 0, 0.42, 0),
    pon(caja(sx * 2 + 0.03, 0.05, hombre ? 0.2 : 0.18, oscuro(cTorso)), 0, 0.4, 0),
  ];
  if (ropaId === 'delantal') torsoPartes.push(pon(caja(0.17, 0.3, 0.012, cAcento), 0, 0.28, -0.1));
  if (ropaId === 'rebozo') torsoPartes.push(pon(caja(0.045, 0.4, 0.2, cAcento), -0.06, 0.4, 0, { rz: -0.55 }));
  if (ropaId === 'cintas') for (let i = 0; i < 3; i++) torsoPartes.push(pon(caja(0.02, 0.28, 0.01, ['#7BB662', '#D63F8C', OLLA][i]), -0.07 + i * 0.07, 0.28, -0.095));
  if (ropaId === 'sarape' || ropaId === 'mariachi' || ropaId === 'charro') torsoPartes.push(pon(caja(0.07, 0.34, 0.012, cAcento), 0, 0.42, -0.1));
  if (ropaId === 'china' || ropaId === 'catrina' || ropaId === 'fiesta') torsoPartes.push(pon(caja(sx * 2 + 0.03, 0.04, 0.19, cAcento), 0, 0.5, 0));
  if (ropaId === 'campeon' || ropaId === 'pirata' || ropaId === 'luchador') torsoPartes.push(pon(caja(sx * 2 + 0.03, 0.04, 0.19, cAcento), 0, 0.64, 0));
  if (ropaId === 'caperucita') torsoPartes.push(pon(prisma([[-0.2, 0], [0.2, 0], [0, 0.3]], 0.2, cAcento), 0, 0.66, 0, { rx: 0.0 }));
  const torso = unir(torsoPartes);

  const caraPartes = [
    pon(esfera(0.14, 4, 8, ropaId === 'luchador' ? cAcento : piel), 0, 0.87, 0, { e: [1, 1.05, 1] }),
    pon(caja(0.03, 0.035, 0.012, '#2B1A12'), -0.052, 0.875, -0.135), pon(caja(0.03, 0.035, 0.012, '#2B1A12'), 0.052, 0.875, -0.135),
    pon(caja(0.045, 0.014, 0.012, ropaId === 'luchador' ? '#2B1A12' : '#A4443A'), 0, 0.82, -0.138),
    pon(caja(0.035, 0.022, 0.01, color.mezclar(piel, '#E26A6A', 0.35)), -0.088, 0.83, -0.12), pon(caja(0.035, 0.022, 0.01, color.mezclar(piel, '#E26A6A', 0.35)), 0.088, 0.83, -0.12),
    pon(cilindro(0.04, 0.05, 0.06, 6, piel), 0, 0.76, 0),
  ];
  const cabeza = unir(caraPartes);
  const pelo = unir([peinadoDe(peinado), ...tocadoDe(ropaId, cAcento)]);

  // brazos: cuelgan del hombro (pivote); la mano es de piel
  const brazo = (s) => unir([
    pon(cilindro(0.05, 0.043, 0.2, 6, cTorso), s * (sx + 0.045), 0.54, 0), pon(cilindro(0.043, 0.036, 0.15, 6, ropaId === 'sombrero' || ropaId === 'delantal' ? piel : oscuro(cTorso)), s * (sx + 0.045), 0.4, 0),
    pon(esfera(0.045, 3, 6, piel), s * (sx + 0.045), 0.375, 0),
  ]);
  // piernas: cuelgan de la cadera (pivote)
  const pierna = (s) => unir([
    pon(cilindro(0.058, 0.05, 0.39, 6, conFalda ? piel : cBajo), s * 0.075, 0.05, 0), pon(caja(0.1, 0.06, 0.15, ZAPATO), s * 0.075, 0, -0.025),
  ]);
  const faldaMalla = conFalda ? unir([pon(cilindro(0.14, 0.215, 0.24, 8, cBajo), 0, 0.24, 0), pon(cilindro(0.216, 0.216, 0.025, 8, cAcento), 0, 0.24, 0)]) : null;

  // --- partes (el orden fija el de pose) y a quién sigue cada una
  const lista = [
    { id: 'torso', malla: torso, pivote: [0, 0.42, 0], sigue: 'torso' },
    { id: 'cabeza', malla: cabeza, pivote: [0, 0.78, 0], sigue: 'cabeza' },
    { id: 'pelo', malla: pelo, pivote: [0, 0.78, 0], sigue: 'cabeza' },
    { id: 'brazoI', malla: brazo(-1), pivote: [-(sx + 0.045), 0.72, 0], sigue: 'brazoI' },
    { id: 'brazoD', malla: brazo(1), pivote: [sx + 0.045, 0.72, 0], sigue: 'brazoD' },
    { id: 'piernaI', malla: pierna(-1), pivote: [-0.075, 0.42, 0], sigue: 'piernaI' },
    { id: 'piernaD', malla: pierna(1), pivote: [0.075, 0.42, 0], sigue: 'piernaD' },
  ];
  if (faldaMalla) lista.push({ id: 'falda', malla: faldaMalla, pivote: [0, 0.4, 0], sigue: 'falda' });
  const total = Number.isFinite(sellos) ? sellos : 0;
  for (const a of ACCESORIOS) {
    if (total < a.sellos) continue;
    const acc = accesorio(a.id);
    if (acc) lista.push({ id: a.id, malla: acc.malla, pivote: [0, 0.4, 0], sigue: acc.sigue });
  }
  const partes = lista.map(({ id, malla, pivote }) => ({ id, malla, pivote }));
  const sigue = lista.map((p) => p.sigue);

  // --- pose (sin reservar memoria)
  const salida = lista.map((p) => ({ id: p.id, modelo: new Float32Array(16) }));
  const M = { torso: new Float32Array(16), cabeza: new Float32Array(16), brazoI: new Float32Array(16), brazoD: new Float32Array(16), piernaI: new Float32Array(16), piernaD: new Float32Array(16), falda: new Float32Array(16) };
  const L = new Float32Array(16);
  const estado = { reducir: !!reducir, fase: 0, tPrev: NaN };
  const TAU = Math.PI * 2;

  function pose(t, vel = 0, { saludo = false, celebrar = false } = {}) {
    const tt = Number.isFinite(t) ? t : 0, v = Math.min(1, Math.max(0, Number.isFinite(vel) ? vel : 0));
    const dt = Number.isFinite(estado.tPrev) ? Math.min(0.1, Math.max(0, tt - estado.tPrev)) : 0;
    estado.tPrev = tt;
    const r = estado.reducir;
    // fase del paso: avanza más rápido cuanto más rápido camina (se integra para que no salte al cambiar la velocidad)
    estado.fase = (estado.fase + dt * (6 + 5 * v)) % TAU;
    const ph = estado.fase;
    let respira = 0, bob = 0, piernas = 0, brazos = 0, inclina = 0, saltoY = 0, brazoD = 0, brazoI = 0, ladeo = 0, cabeceo = 0;
    if (v > 0.02) {
      piernas = Math.sin(ph) * (r ? 0.12 : 0.75 * v);
      if (!r) { brazos = -Math.sin(ph) * 0.6 * v; bob = Math.abs(Math.sin(ph)) * 0.035 * v; inclina = -0.1 * v; ladeo = Math.sin(ph) * 0.03 * v; }
    } else if (!r) respira = Math.sin(tt * 2.2) * 0.006;
    brazoD = brazos; brazoI = -brazos;
    let rzD = 0.05, rzI = -0.05;
    if (saludo) { // brazo derecho arriba y, si hay movimiento permitido, una ondita
      brazoD = 0; rzD = 2.75 + (r ? 0 : Math.sin(tt * 9) * 0.3);
    }
    if (celebrar) { // salto con los brazos arriba
      rzD = 2.9 + (r ? 0 : Math.sin(tt * 14) * 0.15); rzI = -(2.9 + (r ? 0 : Math.sin(tt * 14 + 1.6) * 0.15)); brazoD = brazoI = 0;
      if (!r) { saltoY = 0.2 * Math.abs(Math.sin(tt * 5)); piernas = 0; cabeceo = Math.sin(tt * 10) * 0.05; }
    }
    const y = bob + respira + saltoY;
    // torso: se inclina al caminar alrededor de la cadera; el resto de lo de arriba lo sigue
    articulacion(M.torso, 0, 0.42, 0, inclina, 0, ladeo, 0, y, 0);
    articulacion(L, 0, 0.78, 0, cabeceo, 0, 0, 0, 0, 0); m4.multiplicar(M.torso, L, M.cabeza);
    articulacion(L, -(sx + 0.045), 0.72, 0, brazoI, 0, rzI, 0, 0, 0); m4.multiplicar(M.torso, L, M.brazoI);
    articulacion(L, sx + 0.045, 0.72, 0, brazoD, 0, rzD, 0, 0, 0); m4.multiplicar(M.torso, L, M.brazoD);
    articulacion(M.piernaI, -0.075, 0.42, 0, -piernas, 0, 0, 0, y, 0);
    articulacion(M.piernaD, 0.075, 0.42, 0, piernas, 0, 0, 0, y, 0);
    articulacion(M.falda, 0, 0.4, 0, 0, 0, ladeo * 1.5, 0, y, 0);
    for (let i = 0; i < salida.length; i++) salida[i].modelo.set(M[sigue[i]]);
    return salida;
  }

  return {
    altura: ALTURA,
    partes,
    pose,
    sombra: { radio: 0.3 },
    /** Enciende o apaga «reducir movimiento» sin volver a crear el muñeco. */
    fijarReducir(b) { estado.reducir = !!b; },
    /** Ids de los accesorios que lleva con los sellos dados. */
    accesorios: ACCESORIOS.filter((a) => total >= a.sellos).map((a) => a.id),
  };
}
