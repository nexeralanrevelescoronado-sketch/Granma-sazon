// Barranca de Huentitán: el mundo 3D hecho con código (ilustración, no foto ni modelo de nadie). Mallas puras, sin DOM ni WebGL:
// se prueban en Node. Lo dibuja `escena.js` con el motor realista (render.js) o, sin WebGL2, con el renderer del Camino.
//
// El cañón es el de verdad: su forma sale del relieve del INEGI (relieve-datos.js), a escala real, con el río Santiago unos 500 m abajo.
// Las tres rutas (ruta.js) van por la pared de este lado. Cerca de cada ruta el terreno sigue el perfil de la ruta (una zanja con taludes
// a los lados, como un corte en la ladera) y lejos sigue el relieve: roca rojiza, pasto seco, árboles de ramas torcidas y cerros al fondo.
// Todo lo que se repite (durmientes, rodillos, piedras, árboles) se une en pocas mallas: una llamada de dibujo por grupo.
import { m4 } from '../camino/mates.js';
import { color, caja, cilindro, esfera, montana, unir, transformar } from '../camino/mallas.js';
import { frondoso, matorral } from '../camino/arboles.js';
import { RUTAS, perfil, cercano } from './ruta.js';
import { MAT, material, unirR, agruparR } from './material.js';
import { azar, ruido, fbm, normalesDeCaras, Constructor, tubo, roca, piedrita, cajaIrregular, macolla, matorral as matorralTarjetas, arbol, PALETAS } from './vegetal.js';
import { ALTURAS_B64, REJILLA, RIO as RIO_PUNTOS } from './relieve-datos.js';
export { azar, ruido };

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const suave = (x, a, b) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mez = color.mezclar;

// ------------------------------------------------------------------------------------- el cañón (relieve real del INEGI)
// Las alturas salen del Continuo de Elevaciones Mexicano 3.0 del INEGI (ver relieve-datos.js y scripts/barranca-relieve.mjs): rejilla de
// 20 m alrededor de Las Vías, a escala real. y = 0 es el inicio de Las Vías; el río Santiago corre unos 500 m más abajo.
const ALT = (() => {
  const bin = typeof atob === 'function' ? atob(ALTURAS_B64) : Buffer.from(ALTURAS_B64, 'base64').toString('binary');
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  const q = new Uint16Array(b.buffer, 0, b.length >> 1), out = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) out[i] = REJILLA.base + q[i] * REJILLA.escala;
  return out;
})();
/** Altura del relieve real en (x, z), interpolada (fuera de la rejilla se toma la orilla). */
export function alturaRelieve(x, z) {
  const { x0, z0, celda, nx, nz } = REJILLA;
  const fx = lim((x - x0) / celda, 0, nx - 1.001), fz = lim((z - z0) / celda, 0, nz - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), a = fx - i, c = fz - j, k = j * nx + i;
  return (ALT[k] * (1 - a) + ALT[k + 1] * a) * (1 - c) + (ALT[k + nx] * (1 - a) + ALT[k + nx + 1] * a) * c;
}
/** Extensión de la rejilla del relieve real (m del juego). */
export const EXTENSION = Object.freeze({ x0: REJILLA.x0, x1: REJILLA.x0 + (REJILLA.nx - 1) * REJILLA.celda, z0: REJILLA.z0, z1: REJILLA.z0 + (REJILLA.nz - 1) * REJILLA.celda });

const CAUCE = RIO_PUNTOS.map((p) => ({ x: p[0], z: p[1], y: p[2] }));
const enCauce = (x) => { const f = lim((x - CAUCE[0].x) / (CAUCE[1].x - CAUCE[0].x), 0, CAUCE.length - 1.001), k = Math.floor(f); return { a: CAUCE[k], b: CAUCE[k + 1], t: f - k }; };
/** El río Santiago: ancho del agua y altura promedio de su superficie (la real baja poco a poco: ver `rioY`). */
export const RIO = Object.freeze({ ancho: 44, y: CAUCE.reduce((s, p) => s + p.y, 0) / CAUCE.length });
/** Dónde corre el río (z del centro) a la altura de x. */
export const rioZ = (x) => { const { a, b, t } = enCauce(x); return a.z + (b.z - a.z) * t; };
/** Altura de la superficie del río a la altura de x. */
export const rioY = (x) => { const { a, b, t } = enCauce(x); return a.y + (b.y - a.y) * t; };

/** Altura del cañón sin las rutas: el relieve real con un poco de detalle fino (piedras y bordos que la rejilla de 20 m no tiene). */
export function alturaCanon(x, z) {
  const h = alturaRelieve(x, z) + (fbm(x / 26, z / 26) - 0.5) * 3.2;
  return bajoRio(x, z, h);
}

/** El cauce queda debajo del agua: cerca del río ninguna ladera (ni el talud de una ruta) puede tapar la cinta de agua. */
export function bajoRio(x, z, h) {
  const dz = Math.abs(z - rioZ(x));
  return dz < RIO.ancho * 0.75 ? Math.min(h, rioY(x) - 3 + dz * 0.05) : h;
}

/** El talud a un lado del camino: cuánto sube el terreno a `d` metros del centro (con un poco de ruido). */
export function talud(d, x = 0, z = 0) {
  const e = Math.max(0, d - 2.4);
  // suave: con el relieve real la vía va por la ladera abierta, no metida en una zanja
  return e * 0.3 + e * e * 0.007 + (e > 0 ? (fbm(x / 7, z / 7) - 0.5) * Math.min(1, e / 4) * 1.6 : 0);
}

const PERFILES = RUTAS.map((r) => perfil(r));
export const perfiles = () => PERFILES;

/** Altura del mundo en (x, z): cerca de una ruta manda su perfil (con el talud), lejos manda el cañón. */
export function alturaMundo(x, z, hundir = 0) {
  let mejor = null, pfMejor = null;
  for (const pf of PERFILES) { const c = cercano(pf, x, z, 6); if (!mejor || c.d < mejor.d) { mejor = c; pfMejor = pf; } }
  const canon = alturaCanon(x, z);
  // más allá del inicio o del final de la ruta no hay talud que suba: el piso sigue plano (solo cuenta cuánto se está al lado) y el terreno cae
  // hacia el cañón; así la ruta no termina contra un muro y desde ella se ve abrirse el cañón con el río al fondo
  const mas = mejor.i === 0 || mejor.i >= pfMejor.n - 1, rh = pfMejor.rs[mejor.i] * RAD;
  const along = (x - pfMejor.xs[mejor.i]) * Math.sin(rh) - (z - pfMejor.zs[mejor.i]) * Math.cos(rh);
  const pasado = mas && (mejor.i === 0 ? along < 0 : along > 0.01), dT = pasado ? Math.abs(mejor.u) : mejor.d;
  const cerca = mejor.y + talud(dT, x, z);
  const w = pasado ? suave(mejor.d, 10, 30) : suave(mejor.d, 20, 70);     // pasado el final (tras un descanso plano) la ladera cae pronto hacia el cañón
  let h = cerca + (canon - cerca) * w;
  if (mejor.d > 3.2) h = bajoRio(x, z, h); // fuera del camino, el talud de la ruta no tapa el río
  // bajo la franja detallada de la ruta (±21 m) el terreno se esconde de sobra: con la mitad del talud y `hundir` metros más abajo, así
  // ni la malla gruesa de los teléfonos modestos (celdas de 14 m, que unen puntos de los dos lados de la zanja) asoma encima de las vías
  // (se toma lo más bajo de la ruta en ±14 m: entre dos vértices la malla es una recta y, donde la pendiente cambia, pasaría por encima)
  if (hundir && mejor.d < 23) {
    let yMin = mejor.y;
    for (let i = Math.max(0, mejor.i - 14); i <= Math.min(pfMejor.n, mejor.i + 14); i++) if (pfMejor.ys[i] < yMin) yMin = pfMejor.ys[i];
    h = Math.min(h, yMin + talud(mejor.d, x, z) * 0.5 - hundir);
  }
  return h;
}

// ------------------------------------------------------------------------------------- utilidades de malla
/** Normales suaves a partir de las caras (promedio por vértice). */
function normales(pos, idx) {
  const nor = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const A = idx[i] * 3, B = idx[i + 1] * 3, C = idx[i + 2] * 3;
    const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2];
    const wx = pos[C] - pos[A], wy = pos[C + 1] - pos[A + 1], wz = pos[C + 2] - pos[A + 2];
    const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    for (const q of [A, B, C]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; }
  }
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]);
    if (l > 1e-9) { nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; } else { nor[i] = 0; nor[i + 1] = 1; nor[i + 2] = 0; }
  }
  return nor;
}
const malla = (pos, col, idx) => {
  const P = pos instanceof Float32Array ? pos : new Float32Array(pos), n = P.length / 3;
  const I = n <= 65535 ? new Uint16Array(idx) : new Uint32Array(idx);
  return { pos: P, nor: normales(P, I), col: col instanceof Float32Array ? col : new Float32Array(col), idx: I };
};
const pon = (m, x, y, z, o = {}) => transformar(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));
/** Parte una lista de mallas en grupos de menos de `max` vértices y une cada grupo (para no pasar de índices de 16 bits). */
export function agrupar(lista, max = 60000) {
  const out = []; let actual = [], n = 0;
  for (const m of lista) {
    const v = m.pos.length / 3;
    if (n + v > max && actual.length) { out.push(unir(actual)); actual = []; n = 0; }
    actual.push(m); n += v;
  }
  if (actual.length) out.push(unir(actual));
  return out;
}

// ------------------------------------------------------------------------------------- el terreno lejano
const C = {
  roca: ['#8d5f45', '#9b6b4d', '#7c5541', '#a77a58'], pasto: '#a6935b', pastoVerde: '#6e7c3c', verdeRio: '#4f7339',
  concreto: '#a29d92', grava: '#7b7166', oxido: '#6e4632', oxidoClaro: '#8c6a55', tierra: '#9a7d5c', empedrado: '#857a6d',
};
/** Color del terreno según la pendiente (`ny`: normal hacia arriba), la altura y el ruido. */
function colorTerreno(x, y, z, ny) {
  const n = fbm(x / 23, z / 23), capa = Math.floor((y + 900) / 9) % 4;
  const roca = mez(C.roca[capa], C.roca[(capa + 1) % 4], n);
  const pasto = mez(C.pasto, C.pastoVerde, lim(n * 1.4 - 0.2 + (y < RIO.y + 70 ? 0.35 : 0), 0, 1));
  const k = suave(ny, 0.62, 0.84);                    // empinado = roca; tendido = pasto
  let c = mez(roca, pasto, k);
  if (y < RIO.y + 6) c = mez(c, C.verdeRio, 0.5);
  return mez(c, [n, n, n], 0.06);
}

/**
 * Terreno del cañón en una cuadrícula (lado `lado` m, celdas de `celda` m) centrada en (cx, cz). Cerca de las rutas se hunde un poco
 * para que la franja detallada de cada ruta quede encima sin asomarse.
 */
export const CERCA = Object.freeze({ cx: -80, cz: -480, lado: 1600 });
export function terreno({ cx = CERCA.cx, cz = CERCA.cz, lado = CERCA.lado, celda = 10, realista = false } = {}) {
  const n = Math.round(lado / celda) + 1, pos = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), idx = [];
  const x0 = cx - lado / 2, z0 = cz - lado / 2;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = x0 + i * celda, z = z0 + j * celda, k = (j * n + i) * 3;
    pos[k] = x; pos[k + 1] = alturaMundo(x, z, 2); pos[k + 2] = z;
  }
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const m = malla(pos, col, idx);
  for (let v = 0; v < n * n; v++) { const c = colorTerreno(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2], m.nor[3 * v + 1]); m.col.set(c, 3 * v); }
  if (realista) { m.mat = new Uint8Array(n * n).fill(MAT.TERRENO); m.ao = aoCuadricula(pos, n, n, 0.07, 0.5); }   // rincones y pie de talud, más oscuros
  return m;
}

/**
 * El resto del relieve real (toda la rejilla del INEGI, celdas de `celda` m) alrededor del terreno cercano: la otra pared del cañón y la
 * meseta. Donde ya hay terreno cercano no se dibuja (y lo que queda encimado se hunde unos metros para que nunca asome).
 */
export function terrenoLejano({ celda = 40, realista = false } = {}) {
  const { x0, x1, z0, z1 } = EXTENSION, nx = Math.round((x1 - x0) / celda) + 1, nz = Math.round((z1 - z0) / celda) + 1;
  const ax = CERCA.cx - CERCA.lado / 2, bx = CERCA.cx + CERCA.lado / 2, az = CERCA.cz - CERCA.lado / 2, bz = CERCA.cz + CERCA.lado / 2;
  const dentro = (x, z, m = 0) => x > ax + m && x < bx - m && z > az + m && z < bz - m;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3), idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * celda, z = z0 + j * celda, k = (j * nx + i) * 3;
    pos[k] = x; pos[k + 1] = alturaCanon(x, z) - (dentro(x, z, -celda) ? 6 : 0); pos[k + 2] = z;
  }
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const xa = x0 + i * celda, za = z0 + j * celda;
    if (dentro(xa, za) && dentro(xa + celda, za + celda)) continue;   // celda tapada por el terreno cercano
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const m = malla(pos, col, idx);
  for (let v = 0; v < nx * nz; v++) { const c = colorTerreno(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2], m.nor[3 * v + 1]); m.col.set(c, 3 * v); }
  if (realista) { m.mat = new Uint8Array(nx * nz).fill(MAT.TERRENO); m.ao = aoCuadricula(pos, nx, nz, 0.05, 0.4); }
  return m;
}

/** Montañas azuladas alrededor (lejos, para el horizonte). */
export function montanasLejanas(semilla = 7) {
  const rnd = azar(semilla), partes = [];
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU + rnd() * 0.2, r = 1050 + rnd() * 500, cx = 40 + Math.cos(a) * r, cz = -230 + Math.sin(a) * r * 0.85;
    partes.push(pon(montana(260 + rnd() * 220, 110 + rnd() * 170, mez('#6c7a88', '#7f8a7a', rnd()), { semilla: i + 3, lados: 14, anillos: 4 }), cx, -40, cz));
  }
  return unir(partes);
}

/** El río: una cinta de agua por el fondo del cañón. */
export function rio({ desde = EXTENSION.x0, hasta = EXTENSION.x1, paso = 20 } = {}) {
  const pos = [], col = [], idx = [];
  let k = 0;
  for (let x = desde; x <= hasta; x += paso) {
    const z = rioZ(x), dz = (rioZ(x + 1) - rioZ(x - 1)) / 2, l = Math.hypot(1, dz), nx = -dz / l, nz = 1 / l, w = RIO.ancho / 2;
    const y = rioY(x);
    pos.push(x + nx * w, y, z + nz * w, x - nx * w, y, z - nz * w);
    col.push(0.27, 0.45, 0.43, 0.27, 0.45, 0.43);
    if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1);
    k++;
  }
  // la cara de arriba debe mirar hacia +y: se corrige el orden si quedó al revés
  const m = malla(pos, col, idx);
  if (m.nor[1] < 0) { for (let i = 0; i < m.idx.length; i += 3) { const s = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = s; } m.nor = normales(m.pos, m.idx); }
  return m;
}

// ------------------------------------------------------------------------------------- la franja de cada ruta
/**
 * Corte transversal de la ruta según su piso: [u (m, + derecha), altura sobre el perfil, color]. Va de −20 a 20 m: el piso del
 * camino, las cunetas de concreto (en las vías) y los taludes que suben a los lados.
 */
function corte(piso) {
  const lados = [3.2, 5, 7.5, 10.5, 14, 17.5, 21];
  const t = lados.map((u) => [u, null, 'talud']);
  let centro;
  if (piso === 'vias') {
    centro = [[1.45, 0.04, 'grava'], [1.6, 0.2, 'concreto'], [1.72, -0.14, 'concreto'], [2.05, -0.14, 'concreto'], [2.18, 0.24, 'concreto'], [2.45, 0.26, 'concreto']];
  } else if (piso === 'empedrado') {
    centro = [[0.8, 0.06, 'empedrado'], [1.6, 0.02, 'empedrado'], [1.8, 0.14, 'concreto'], [2.4, 0.18, 'tierra']];
  } else {
    centro = [[0.7, 0.02, 'tierra'], [1.3, 0.05, 'tierra'], [2.2, 0.16, 'tierra']];
  }
  const der = [...centro, ...t];
  const izq = der.map(([u, h, c]) => [-u, h, c]).reverse();
  return [...izq, [0, piso === 'empedrado' ? 0.08 : 0.04, piso === 'vias' ? 'grava' : piso === 'empedrado' ? 'empedrado' : 'tierra'], ...der];
}
function colorPiso(clave, x, z, s) {
  const n = ruido(x * 1.7, z * 1.7), m = ruido(x / 6, z / 6);
  switch (clave) {
    case 'grava': return mez(C.grava, '#958a7c', n);
    case 'concreto': return mez(mez(C.concreto, '#7d796f', m * 0.7), '#5d6a3d', ruido(x / 3, z / 3) > 0.72 ? 0.35 : 0); // con musgo a ratos
    case 'empedrado': return mez(mez(C.empedrado, '#a39684', n), '#5a5148', (Math.sin(s * 5.2) * Math.sin(x * 4.1 + z * 3.3) > 0.55) ? 0.45 : 0);
    case 'tierra': return mez(C.tierra, '#86694b', n);
    default: return null;
  }
}

/** Punto de la ruta que sigue derecho (y plano) antes del inicio y después del final: para que haya piso detrás de la cámara. */
export function puntoExtendido(pf, s, q = {}) {
  const sc = Math.min(Math.max(s, 0), pf.largo);
  pf.puntoEn(sc, q);
  const extra = s - sc;
  if (extra) { const h = q.rumbo * RAD; q.x += Math.sin(h) * extra; q.z -= Math.cos(h) * extra; q.grados = 0; }
  return q;
}
export const ANTES = 14, DESPUES = 10;

/** La franja detallada de una ruta (piso, cunetas y taludes), barriendo el corte a lo largo del perfil (y unos metros antes y después). */
export function franja(pf, { paso = 1, realista = false } = {}) {
  if (realista) return franjaReal(pf, paso);
  const sec = corte(pf.ruta.piso), m = sec.length, pos = [], col = [], idx = [];
  const q = {};
  let filas = 0;
  for (let s = -ANTES; s <= pf.largo + DESPUES + 1e-6; s += paso) {
    puntoExtendido(pf, s, q);
    const h = q.rumbo * RAD, rx = Math.cos(h), rz = Math.sin(h);
    for (const [u, alto, clave] of sec) {
      const x = q.x + rx * u, z = q.z + rz * u;
      const y = q.y + (alto === null ? talud(Math.abs(u), x, z) : alto);
      pos.push(x, y, z);
      const c = colorPiso(clave, x, z, s);
      col.push(...(c || [0, 0, 0]));
    }
    filas++;
  }
  for (let f = 0; f < filas - 1; f++) for (let k = 0; k < m - 1; k++) {
    const a = f * m + k, b = a + 1, c = a + m, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const M = malla(pos, col, idx);
  if (M.nor[1] < 0) { for (let i = 0; i < M.idx.length; i += 3) { const s = M.idx[i + 1]; M.idx[i + 1] = M.idx[i + 2]; M.idx[i + 2] = s; } M.nor = normales(M.pos, M.idx); }
  // los taludes llevan el color del terreno según su pendiente (ya con las normales)
  for (let v = 0; v < M.pos.length / 3; v++) {
    const k = v % m;
    if (sec[k][1] === null) M.col.set(colorTerreno(M.pos[3 * v], M.pos[3 * v + 1], M.pos[3 * v + 2], M.nor[3 * v + 1]), 3 * v);
  }
  return M;
}

/** Barre un rectángulo pequeño (un riel) a lo largo de la ruta, en `u` (lado) y entre las alturas y0..y1 sobre el perfil. */
function riel(pf, u, y0, y1, ancho, c1, c2) {
  const pos = [], col = [], idx = [], q = {}, w = ancho / 2;
  let f = 0;
  const A = color.hex(c1), B = color.hex(c2);
  for (let s = 0; s <= pf.largo + 1e-6; s += 1) {
    pf.puntoEn(Math.min(s, pf.largo), q);
    const h = q.rumbo * RAD, rx = Math.cos(h), rz = Math.sin(h), x = q.x + rx * u, z = q.z + rz * u;
    for (const [du, dy, c] of [[-w, y0, A], [-w, y1, B], [w, y1, B], [w, y0, A]]) { pos.push(x + rx * du, q.y + dy, z + rz * du); col.push(...c); }
    if (f) { const a = (f - 1) * 4, b = f * 4; for (let k = 0; k < 3; k++) idx.push(a + k, b + k, a + k + 1, a + k + 1, b + k, b + k + 1); }
    f++;
  }
  const M = malla(pos, col, idx);
  return M;
}

/** Lo que va sobre la vía: durmientes, los dos rieles y los rodillos del cable al centro. */
export function vias(pf) {
  const partes = [], q = {}, rnd = azar(11);
  const dur = caja(2.25, 0.15, 0.34, '#8f887c');
  for (let s = 0.4; s < pf.largo; s += 0.85) {
    pf.puntoEn(s, q);
    const c = mez('#8d867a', '#6f675d', rnd()), x = (rnd() - 0.5) * 0.08;
    partes.push(pon(teñido(dur, c), q.x, q.y + 0.02, q.z, { ry: -q.rumbo * RAD + (rnd() - 0.5) * 0.05, rx: q.grados * RAD, e: [1 + x, 1, 1] }));
  }
  for (const u of [-0.72, 0.72]) partes.push(riel(pf, u, 0.16, 0.31, 0.075, C.oxido, C.oxidoClaro));
  const rod = cilindro(0.1, 0.1, 0.62, 10, '#5b3d2d'), base = caja(0.08, 0.2, 0.12, '#4e3426');
  for (let s = 5; s < pf.largo - 2; s += 7) {
    pf.puntoEn(s, q);
    const h = -q.rumbo * RAD;
    partes.push(pon(rod, q.x, q.y + 0.24, q.z, { ry: h, rz: Math.PI / 2, e: [1, 1, 1] }) );
    for (const u of [-0.36, 0.36]) {
      const rx = Math.cos(q.rumbo * RAD), rz = Math.sin(q.rumbo * RAD);
      partes.push(pon(base, q.x + rx * u, q.y + 0.1, q.z + rz * u, { ry: h, rx: q.grados * RAD }));
    }
  }
  return agrupar(partes);
}
const teñido = (m, c) => { const out = { pos: m.pos, nor: m.nor, col: new Float32Array(m.col.length), idx: m.idx }; for (let i = 0; i < out.col.length; i += 3) out.col.set(c, i); return out; };

/** Muros bajos de piedra a los lados del camino (por tramos, como bardas viejas que sostienen la ladera). */
export function muros(pf, semilla = 31) {
  const rnd = azar(semilla), partes = [], q = {}, bloque = caja(1.12, 0.72, 0.5, '#8a7f70');
  const u0 = pf.ruta.piso === 'vias' ? 2.95 : 2.75;
  for (let s = 0.6; s < pf.largo - 0.6; s += 1.16) {
    pf.puntoEn(s, q);
    if (pf.ruta.piso === 'vias' && s > 40) break;                 // en las vías solo cerca de la entrada
    const h = q.rumbo * RAD, rx = Math.cos(h), rz = Math.sin(h);
    for (const lado of [-1, 1]) {
      if (ruido(s / 18 + lado * 7, pf.largo) < 0.42) continue;      // la barda va por tramos, no corrida
      const x = q.x + rx * u0 * lado, z = q.z + rz * u0 * lado, y = q.y + talud(u0, x, z) - 0.12;
      const c = mez(mez('#8a7f70', '#a39684', rnd()), '#6f6a4a', rnd() < 0.2 ? 0.35 : 0);
      partes.push(pon(teñido(bloque, c), x, y, z, { ry: -h + (rnd() - 0.5) * 0.06, e: [1, 0.85 + rnd() * 0.35, 1] }));
      if (rnd() < 0.5) partes.push(pon(teñido(bloque, mez(c, '#5e564c', 0.25)), x + rx * 0.05 * lado, y + 0.7, z + rz * 0.05 * lado, { ry: -h + (rnd() - 0.5) * 0.1, e: [0.55 + rnd() * 0.4, 0.5, 0.9] }));
    }
  }
  return agrupar(partes);
}

/** Escalones de piedra en la vereda del río (donde baja más). */
export function escalones(pf) {
  const partes = [], q = {}, rnd = azar(23), esc = caja(1.5, 0.18, 0.4, '#7d7468');
  for (let s = 1; s < pf.largo; s += 1.3) {
    pf.puntoEn(s, q);
    if (Math.abs(q.grados) < 14) continue;
    partes.push(pon(teñido(esc, mez('#7d7468', '#958b7c', rnd())), q.x, q.y - 0.06, q.z, { ry: -q.rumbo * RAD }));
  }
  return agrupar(partes);
}

/** Árboles, matorrales, piedras y pasto a los lados de una ruta (y en el cañón, lejos). */
export function vegetacion(pf, semilla = 5) {
  const rnd = azar(semilla + pf.largo), partes = [], q = {};
  const secos = [['#5f6b34', '#77824a', '#9aa063'], ['#4f6531', '#667a3c', '#8c9759'], ['#6d6a3c', '#86834d', '#a8a46a']];
  for (let s = 1; s < pf.largo; s += 2.2) {
    pf.puntoEn(s, q);
    const h = q.rumbo * RAD, rx = Math.cos(h), rz = Math.sin(h);
    for (const lado of [-1, 1]) {
      const r = rnd();
      const u = lado * (r < 0.45 ? 2.9 + rnd() * 3 : 5 + rnd() * 14);
      const x = q.x + rx * u, z = q.z + rz * u, y = q.y + talud(Math.abs(u), x, z) - 0.05;
      const tipo = rnd();
      if (tipo < 0.28 && Math.abs(u) > 4.5) {
        partes.push(pon(frondoso(4 + rnd() * 5, { detalle: Math.abs(u) < 10 ? 2 : 1, semilla: Math.floor(s * 13 + lado * 7), verdes: secos[Math.floor(rnd() * 3)], tronco: '#5a4433', ancho: 1.2 + rnd() * 0.5 }), x, y, z, { ry: rnd() * TAU }));
      } else if (tipo < 0.62) {
        partes.push(pon(matorral(0.7 + rnd() * 1.1, { semilla: Math.floor(s * 31 + lado), verdes: secos[Math.floor(rnd() * 3)] }), x, y, z, { ry: rnd() * TAU }));
      } else if (tipo < 0.8) {
        const r0 = 0.3 + rnd() * 0.9;
        partes.push(pon(esfera(r0, 3, 6, mez('#7e7365', '#9a8e7f', rnd())), x, y + r0 * 0.25, z, { e: [1.3, 0.62, 1], ry: rnd() * TAU }));
      } else {
        for (let k = 0; k < 3; k++) partes.push(pon(cilindro(0, 0.09, 0.4 + rnd() * 0.35, 3, mez(C.pasto, '#c9b77d', rnd())), x + (rnd() - 0.5) * 0.6, y, z + (rnd() - 0.5) * 0.6, { rz: (rnd() - 0.5) * 0.4, rx: (rnd() - 0.5) * 0.4 }));
      }
    }
  }
  return agrupar(partes);
}

/** Árboles sueltos en el cañón, lejos de las rutas (detalle bajo: se ven de lejos). */
export function arbolesCanon(cantidad = 520, semilla = 41) {
  const rnd = azar(semilla), partes = [], secos = [['#4f6431', '#61763b'], ['#5d6a35', '#748244'], ['#456034', '#58733f']];
  let puestos = 0, intentos = 0;
  while (puestos < cantidad && intentos < cantidad * 6) {
    intentos++;
    const x = CERCA.cx - CERCA.lado / 2 + rnd() * CERCA.lado, z = CERCA.cz - CERCA.lado / 2 + rnd() * CERCA.lado;
    let lejos = true;
    for (const pf of PERFILES) if (cercano(pf, x, z, 8).d < 24) { lejos = false; break; }
    if (!lejos) continue;
    const y = alturaMundo(x, z), yx = alturaMundo(x + 3, z), yz = alturaMundo(x, z + 3);
    if (Math.hypot(yx - y, yz - y) / 3 > 0.9 || y < rioY(x) + 2) continue; // en la roca casi vertical o en el agua no
    partes.push(pon(frondoso(5 + rnd() * 6, { detalle: 0, semilla: intentos, verdes: secos[puestos % 3], ancho: 1.3 }), x, y - 0.3, z, { ry: rnd() * TAU }));
    puestos++;
  }
  return agrupar(partes);
}

/** Un puente colgante al final de la vereda del río (ilustración). */
export function puente(pf) {
  const q = pf.puntoEn(pf.largo, {}), zc = rioZ(q.x), partes = [];
  const largo = RIO.ancho + 24, x = q.x, z0 = zc - largo / 2, y = rioY(q.x) + 6;
  partes.push(pon(caja(2.2, 0.18, largo, '#6d5440'), x, y, zc));
  for (const zz of [z0, z0 + largo]) for (const u of [-1.3, 1.3]) partes.push(pon(caja(0.35, 7.5, 0.35, '#5c5f63'), x + u, y - 1, zz));
  for (const u of [-1.3, 1.3]) {
    for (let k = 0; k < 16; k++) { // el cable cuelga en curva entre las torres
      const t0 = k / 16, t1 = (k + 1) / 16, ya = y + 6 - 5.2 * Math.sin(Math.PI * t0), yb = y + 6 - 5.2 * Math.sin(Math.PI * t1);
      const za = z0 + largo * t0, zb = z0 + largo * t1, L = Math.hypot(zb - za, yb - ya);
      partes.push(pon(caja(0.06, 0.06, L, '#3d3f42'), x + u, (ya + yb) / 2 - 0.03, (za + zb) / 2, { rx: -Math.atan2(yb - ya, zb - za) }));
      partes.push(pon(caja(0.03, Math.max(0.1, (ya + yb) / 2 - y), 0.03, '#4a4c50'), x + u, y + 0.18, (za + zb) / 2));
    }
  }
  return unir(partes);
}

// ------------------------------------------------------------------------------------- MUNDO REALISTA (materiales, oclusión horneada y tarjetas)
// Las mismas formas de siempre, pero cada malla lleva `mat` (qué material es), `ao` (oclusión horneada) y, las hojas y el pasto, `uv`.
const V3 = {
  sum: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  cruz: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};
/** Si la malla mira hacia abajo, le da la vuelta a sus triángulos (la superficie debe verse desde arriba). */
function orientarArriba(m) {
  let ny = 0;
  for (let i = 0; i < m.nor.length; i += 3) ny += m.nor[i + 1];
  if (ny >= 0) return m;
  for (let i = 0; i < m.idx.length; i += 3) { const s = m.idx[i + 1]; m.idx[i + 1] = m.idx[i + 2]; m.idx[i + 2] = s; }
  m.nor = normalesDeCaras(m.pos, m.idx);
  return m;
}
/** Cuánto se mete cada vértice de una cuadrícula n×n (concavidad: rincones y pie de talud) → oclusión 0..1. */
function aoCuadricula(pos, nx, nz, fuerza, tope) {
  const ao = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const y = pos[(j * nx + i) * 3 + 1];
    const H = (a, b) => pos[((lim(j + b, 0, nz - 1)) * nx + lim(i + a, 0, nx - 1)) * 3 + 1];
    const prom = (H(-1, 0) + H(1, 0) + H(0, -1) + H(0, 1) + H(-1, -1) * 0.7 + H(1, 1) * 0.7 + H(-1, 1) * 0.7 + H(1, -1) * 0.7) / 6.8;
    ao[j * nx + i] = 1 - lim((prom - y) * fuerza, 0, tope);
  }
  return ao;
}

/** Sistema de ejes de la vía en `s`: punto, derecha (horizontal), arriba (perpendicular a la pendiente) y adelante (siguiendo la pendiente). */
function marco(pf, s) {
  const c = pf.puntoEn(s, {}), a = pf.puntoEn(Math.max(0, s - 0.6), {}), b = pf.puntoEn(Math.min(pf.largo, s + 0.6), {});
  const F = V3.norm([b.x - a.x, b.y - a.y, b.z - a.z]), h = c.rumbo * RAD, R = [Math.cos(h), 0, Math.sin(h)], U = V3.norm(V3.cruz(R, F));
  return { P: [c.x, c.y, c.z], R, U, F, rumbo: c.rumbo };
}

// ---- el corte transversal de la ruta (con material y oclusión por zona)
const MAT_ZONA = { grava: MAT.GRAVA, lip: MAT.CONCRETO, pared: MAT.CONCRETO, suelo: MAT.CONCRETO, tierra: MAT.TIERRA, borde: MAT.TIERRA, talud: MAT.TERRENO, empedrado: MAT.EMPEDRADO };
const AO_ZONA = { grava: 0.92, lip: 1, pared: 0.62, suelo: 0.45, tierra: 0.5, borde: 0.9, talud: 1, empedrado: 0.95 };
/** Nodos de la mitad derecha del corte: [u, zona, altura base (null = talud)]. */
function mitadCorte(piso) {
  const t = [3.2, 5, 7.5, 10.5, 14, 17.5, 21].map((u) => [u, 'talud', null]);
  if (piso === 'vias') {
    return [[0.36, 'grava', 0.09], [0.72, 'grava', 0.09], [1.08, 'grava', 0.09], [1.4, 'grava', 0.08],
      [1.5, 'lip', 0.22], [1.64, 'lip', 0.23], [1.7, 'pared', -0.11], [1.78, 'suelo', -0.15], [1.86, 'tierra', -0.1], [2.02, 'tierra', -0.095],
      [2.1, 'suelo', -0.15], [2.16, 'pared', 0.2], [2.3, 'lip', 0.24], [2.54, 'lip', 0.22], [2.8, 'borde', 0.14], ...t];
  }
  if (piso === 'empedrado') return [[0.8, 'empedrado', 0.06], [1.6, 'empedrado', 0.02], [1.8, 'lip', 0.14], [2.4, 'tierra', 0.18], ...t];
  return [[0.7, 'tierra', 0.02], [1.3, 'tierra', 0.05], [2.2, 'tierra', 0.16], ...t];
}
function corteReal(piso) {
  const der = mitadCorte(piso), centro = piso === 'vias' ? 0.09 : piso === 'empedrado' ? 0.08 : 0.04;
  const izq = der.map(([u, z, h]) => [-u, z, h]).reverse();
  const zc = piso === 'vias' ? 'grava' : piso === 'empedrado' ? 'empedrado' : 'tierra';
  const nodos = [...izq, [0, zc, centro], ...der].map(([u, zona, h]) => ({ u, zona, h }));
  // la banda entre dos nodos toma el material de la zona del nodo que está más lejos del centro
  const bandas = [];
  for (let k = 0; k < nodos.length - 1; k++) bandas.push(MAT_ZONA[Math.abs(nodos[k].u) > Math.abs(nodos[k + 1].u) ? nodos[k].zona : nodos[k + 1].zona]);
  return { nodos, bandas };
}
/** Altura de un nodo del corte sobre el perfil (con el desgaste de cada zona). */
function alturaNodo(n, x, z) {
  if (n.h === null) return talud(Math.abs(n.u), x, z);
  switch (n.zona) {
    case 'grava': return n.h + (ruido(x * 2.3, z * 2.3) - 0.5) * 0.07 + (ruido(x * 7, z * 7) - 0.5) * 0.03;
    case 'lip': return n.h + (ruido(x * 1.3, z * 1.3) - 0.5) * 0.05 - (ruido(x * 0.8 + 5, z * 0.8) < 0.14 ? 0.12 : 0); // desportillado a ratos
    case 'tierra': return n.h + (ruido(x * 3.1, z * 3.1) - 0.5) * 0.04;
    case 'empedrado': return n.h + (ruido(x * 4.2, z * 4.2) - 0.5) * 0.05;
    default: return n.h;
  }
}
function colorZona(zona, x, z, s) {
  const n = ruido(x * 1.7, z * 1.7), m = ruido(x / 6, z / 6);
  switch (zona) {
    case 'grava': return mez(mez('#7b7166', '#9a8f80', n), '#5b5046', ruido(x * 0.7 + 3, z * 0.7) > 0.7 ? 0.45 : 0);
    case 'lip': case 'suelo': return mez(mez('#a29d92', '#7d796f', m * 0.8), '#5d6a3d', ruido(x / 3, z / 3) > 0.74 ? 0.3 : 0);
    case 'pared': return mez(mez('#8f8a80', '#6e6a60', m), '#4f5a34', ruido(x / 2, z / 2) > 0.6 ? 0.4 : 0.1);
    case 'empedrado': return mez(mez('#857a6d', '#a39684', n), '#5a5148', (Math.sin(s * 5.2) * Math.sin(x * 4.1 + z * 3.3) > 0.55) ? 0.45 : 0);
    case 'tierra': case 'borde': return mez('#9a7d5c', '#7c6347', n);
    default: return [0.5, 0.45, 0.4];
  }
}

/** La franja realista de una ruta: cada zona (grava, cuneta, tierra, talud) es su propia tira con su material; normales duras entre zonas. */
function franjaReal(pf, paso) {
  const { nodos, bandas } = corteReal(pf.ruta.piso), m = nodos.length, q = {};
  const filas = [];
  for (let s = -ANTES; s <= pf.largo + DESPUES + 1e-6; s += paso) {
    puntoExtendido(pf, s, q);
    const h = q.rumbo * RAD, rx = Math.cos(h), rz = Math.sin(h), fila = new Float32Array(m * 3);
    for (let k = 0; k < m; k++) {
      const x = q.x + rx * nodos[k].u, z = q.z + rz * nodos[k].u;
      const y = q.y + alturaNodo(nodos[k], x, z);
      fila[3 * k] = x; fila[3 * k + 1] = Math.abs(nodos[k].u) > 3.2 ? bajoRio(x, z, y) : y; fila[3 * k + 2] = z;
    }
    filas.push({ p: fila, s });
  }
  const nf = filas.length, pos = new Float32Array(nf * m * 3), idx = [];
  filas.forEach((f, i) => pos.set(f.p, i * m * 3));
  for (let f = 0; f < nf - 1; f++) for (let k = 0; k < m - 1; k++) { const a = f * m + k; idx.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const I = new Uint32Array(idx);
  const G = normalesDeCaras(pos, I);
  const ao = aoCuadricula(pos, m, nf, 0.55, 0.5);       // concavidad: filas son «z», columnas «x» de la cuadrícula
  const B = new Constructor();
  for (let k = 0; k < m - 1; k++) {
    const mat = bandas[k], zonaB = Math.abs(nodos[k].u) > Math.abs(nodos[k + 1].u) ? nodos[k].zona : nodos[k + 1].zona, b0 = B.n, i0 = B.idx.length;
    for (let f = 0; f < nf; f++) for (const c of [k, k + 1]) {
      const v = f * m + c, x = pos[3 * v], y = pos[3 * v + 1], z = pos[3 * v + 2], nd = nodos[c];
      const col = nd.zona === 'talud' || zonaB === 'talud' ? colorTerreno(x, y, z, G[3 * v + 1]) : colorZona(zonaB, x, z, filas[f].s);
      let a = zonaB === 'talud' ? ao[v] * (0.78 + 0.22 * suave(Math.abs(nd.u), 3.2, 8)) : AO_ZONA[nd.zona] * (zonaB === 'grava' ? (0.85 + 0.15 * ruido(x * 5, z * 5)) * (Math.abs(Math.abs(nd.u) - 0.72) < 0.15 ? 0.78 : 1) : 1);
      if (zonaB !== 'talud') a *= 0.85 + 0.15 * ao[v];
      B.v(x, y, z, G[3 * v], G[3 * v + 1], G[3 * v + 2], col, mat, a);
    }
    for (let f = 0; f < nf - 1; f++) { const a = b0 + f * 2; B.t(a, a + 1, a + 2); B.t(a + 1, a + 3, a + 2); }
    if (mat !== MAT.TERRENO) { // normales duras entre zonas: se recalculan solo con las caras de esta tira
      const tmp = normalesDeCaras(Float32Array.from(B.pos), B.idx, b0, i0);
      for (let i = b0 * 3; i < tmp.length; i++) B.nor[i] = tmp[i];
    }
  }
  const out = B.construir();
  return orientarArriba(out);
}

// ---- las vías: durmientes, rieles con perfil, rodillos, piedritas y hojarasca
const PERFIL_RIEL = [[-0.07, 0], [-0.07, 0.018], [-0.014, 0.032], [-0.0125, 0.09], [-0.036, 0.108], [-0.038, 0.138], [-0.03, 0.152], [0.03, 0.152], [0.038, 0.138], [0.036, 0.108], [0.0125, 0.09], [0.014, 0.032], [0.07, 0.018], [0.07, 0]];
const AO_RIEL = [0.5, 0.55, 0.6, 0.65, 0.8, 0.95, 1, 0.95, 0.8, 0.65, 0.6, 0.55, 0.5];
const BASE_RIEL = 0.14;   // el patín descansa sobre la cara de arriba de los durmientes

/** Barre el perfil del riel a lo largo de la ruta en `u` (lado). La cara de arriba de la cabeza es ACERO; lo demás, OXIDO. */
function rielReal(B, pf, u, lado, paso = 1) {
  const filas = Math.ceil(pf.largo / paso) + 1, ns = PERFIL_RIEL.length - 1, rnd = azar(7 + lado * 3);
  for (let k = 0; k < ns; k++) {
    const P = PERFIL_RIEL[k], Q = PERFIL_RIEL[k + 1], du = Q[0] - P[0], dh = Q[1] - P[1], l = Math.hypot(du, dh), nu = -dh / l, nh = du / l;
    const arriba = k === 6, base = B.n;
    for (let f = 0; f < filas; f++) {
      const mc = marco(pf, Math.min(f * paso, pf.largo)), nor = [mc.R[0] * nu + mc.U[0] * nh, mc.R[1] * nu + mc.U[1] * nh, mc.R[2] * nu + mc.U[2] * nh];
      const veta = ruido(f * 0.31 + lado * 40, k * 1.7), parche = ruido(f * 1.9 + 11, k * 0.9 + lado);
      let col;
      if (arriba) col = mez(mez('#8d9296', '#b4b8ba', ruido(f * 0.5, 3)), '#6b5a4a', parche > 0.8 ? 0.55 : 0);   // gastada por las ruedas
      else col = mez(mez(mez('#6b4430', '#8c5a3e', veta), '#4f3224', parche * 0.45), '#a0653a', k === 4 || k === 5 ? 0.18 * veta : 0);
      for (const PP of [P, Q]) {
        const x = mc.P[0] + mc.R[0] * (u + PP[0]) + mc.U[0] * (BASE_RIEL + PP[1]), y = mc.P[1] + mc.R[1] * (u + PP[0]) + mc.U[1] * (BASE_RIEL + PP[1]), z = mc.P[2] + mc.R[2] * (u + PP[0]) + mc.U[2] * (BASE_RIEL + PP[1]);
        B.v(x, y, z, nor[0], nor[1], nor[2], col, arriba ? MAT.ACERO : MAT.OXIDO, AO_RIEL[k] * (0.9 + 0.1 * rnd()));
      }
    }
    for (let f = 0; f < filas - 1; f++) { const a0 = base + f * 2, a1 = a0 + 1, b0 = a0 + 2, b1 = a0 + 3; B.t(a0, a1, b1); B.t(a0, b1, b0); }
    B.punto();
  }
}

/** Rodillo central del cable: cilindro metálico con pestañas, sobre dos soportes con tornillos. */
function rodillo(B, mc, rnd) {
  const { P, R, U, F } = mc, en = (u, h, f = 0) => [P[0] + R[0] * u + U[0] * h + F[0] * f, P[1] + R[1] * u + U[1] * h + F[1] * f, P[2] + R[2] * u + U[2] * h + F[2] * f];
  const oxi = mez('#5b3d2d', '#7a4d33', rnd()), brillo = mez(oxi, '#8a7a6a', 0.18);
  const eje = 0.22;
  tubo(B, [en(-0.31, eje), en(0.31, eje)], 0.1, 10, { col: (t) => mez(brillo, oxi, Math.abs(t - 0.5) * 1.6), mat: MAT.METAL, ao: (t) => 0.7 + 0.3 * Math.sin(Math.PI * t), tapaIni: true, tapaFin: true });
  for (const sg of [-1, 1]) tubo(B, [en(sg * 0.295, eje), en(sg * 0.262, eje)], 0.148, 9, { col: mez(oxi, '#3f2a1e', 0.25), mat: MAT.METAL, ao: 0.85, tapaFin: true });   // pestañas
  const ex = F, ey = U, ez = V3.cruz(ex, ey);
  const col = ['#4e3426', '#6a4a36'];
  cajaIrregular(B, en(0, 0.065), ex, ey, ez, { largo: 0.22, alto: 0.05, ancho: 0.8, cols: col, mat: MAT.METAL, chip: 0.01, ruido: 0.003, res: { x: 1, z: 2, y: 1 }, semilla: 3 });   // placa base
  for (const sg of [-1, 1]) {
    cajaIrregular(B, en(sg * 0.345, 0.185), ex, ey, ez, { largo: 0.16, alto: 0.26, ancho: 0.035, cols: col, mat: MAT.METAL, chip: 0.012, ruido: 0.003, res: { x: 1, z: 1, y: 2 }, semilla: 5 });          // soportes
    for (const f of [-0.055, 0.055]) tubo(B, [en(sg * 0.365, 0.2, f), en(sg * 0.385, 0.2, f)], 0.017, 5, { col: '#8a7a6a', mat: MAT.METAL, ao: 0.9, tapaFin: true });    // tornillos
  }
}

/** Hojarasca en manchones: parches planos de hojitas secas pegados al piso. */
function hojarasca(B, x, y, z, r, rnd) {
  const lados = 7, c = B.v(x, y, z, 0, 1, 0, mez('#8a6a3a', '#6f5230', rnd()), MAT.HOJARASCA, 0.9), base = B.n;
  for (let i = 0; i < lados; i++) {
    const a = (i / lados) * Math.PI * 2 + rnd() * 0.5, rr = r * (0.6 + rnd() * 0.5);
    B.v(x + Math.cos(a) * rr, y - 0.01, z + Math.sin(a) * rr * 0.8, 0, 1, 0, mez('#7a5a30', '#9a7a45', rnd()), MAT.HOJARASCA, 0.75);
  }
  for (let i = 0; i < lados; i++) B.t(c, base + ((i + 1) % lados), base + i);
}

/** Todo lo que va sobre la vía. Devuelve { solidas: [mallas], pastos: [mallas de tarjetas] }. */
function viasReal(pf, K, calidad) {
  const rnd = azar(11), BS = new Constructor(), BR = new Constructor(), BM = new Constructor(), BP = new Constructor(), BG = new Constructor();
  const { nodos } = corteReal('vias');
  const hCorte = (u, P, R) => { // altura del piso a `u` (sobre el perfil): lo interpola entre nodos
    let i = 0; while (i < nodos.length - 2 && nodos[i + 1].u < u) i++;
    const a = nodos[i], b = nodos[i + 1], t = lim((u - a.u) / (b.u - a.u), 0, 1);
    return alturaNodo(a, P[0] + R[0] * a.u, P[2] + R[2] * a.u) * (1 - t) + alturaNodo(b, P[0] + R[0] * b.u, P[2] + R[2] * b.u) * t;
  };
  // durmientes: de concreto, agrietados, medio enterrados, con un poco de giro, altura y separación distintos
  const sep = calidad === 0 ? 1.25 : 0.84, res = calidad === 0 ? { x: 4, z: 2, y: 1 } : { x: 5, z: 3, y: 1 };
  for (let s = 0.5, i = 0; s < pf.largo - 0.2; s += sep * (0.94 + rnd() * 0.12), i++) {
    const mc = marco(pf, s), tw = (rnd() - 0.5) * 0.06, c = Math.cos(tw), sn = Math.sin(tw);
    const ex = V3.norm(V3.sum(V3.mul(mc.R, c), V3.mul(mc.F, sn))), ey = mc.U, ez = V3.cruz(ex, ey), alto = 0.19, h = 0.14 - alto / 2 + (rnd() - 0.5) * 0.02;
    const o = [mc.P[0] + ey[0] * h, mc.P[1] + ey[1] * h, mc.P[2] + ey[2] * h];
    const claro = mez('#7f796e', '#6b6356', rnd());   // concreto viejo y sucio (el motor le suma textura y luz de cielo)
    cajaIrregular(BS, o, ex, ey, ez, { largo: 2.25 * (0.97 + rnd() * 0.06), alto, ancho: 0.32 + rnd() * 0.05, cols: [claro, mez(claro, '#4a463e', 0.45)], mat: MAT.CONCRETO, chip: 0.04, ruido: 0.01, res, grieta: rnd() < 0.4 ? (rnd() < 0.3 ? 2 : 1) : 0, semilla: i * 7 + 1, mancha: 0.6 });
    BS.punto();
  }
  rielReal(BR, pf, -0.72, 0, calidad === 0 ? 2 : 1.5); rielReal(BR, pf, 0.72, 1, calidad === 0 ? 2 : 1.5);
  // rodillos del cable cada ~9 m
  for (let s = 5; s < pf.largo - 2; s += 9) { rodillo(BM, marco(pf, s), rnd); BM.punto(); }
  // piedritas sueltas 3D en el lecho y en el borde de las cunetas, y hojarasca en manchones
  const cantidad = Math.round(2.2 * K);
  for (let s = 0; s < pf.largo; s += 1) for (let k = 0; k < cantidad; k++) {
    const ss = s + rnd(), mc = marco(pf, Math.min(ss, pf.largo)), u = rnd() < 0.8 ? (rnd() - 0.5) * 2.7 : (rnd() < 0.5 ? -1 : 1) * (2.7 + rnd() * 3.5);
    const x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u;
    const y = Math.abs(u) < 2.6 ? mc.P[1] + hCorte(u, mc.P, mc.R) : mc.P[1] + talud(Math.abs(u), x, z);
    if (Math.abs(u) > 1.45 && Math.abs(u) < 2.65 && rnd() < 0.7) continue;      // la cuneta casi no lleva piedras: lleva tierra
    piedrita(BP, x, y + 0.01, z, 0.04 + rnd() * rnd() * 0.12, rnd, [mez('#7a7064', '#8f8474', rnd()), mez('#9a8e7e', '#a89c8a', rnd())]);
    BP.punto();
  }
  const manchas = Math.round(0.7 * K * pf.largo / 3);
  for (let i = 0; i < manchas; i++) {
    const ss = rnd() * pf.largo, mc = marco(pf, ss), u = (rnd() - 0.5) * 4.6, x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u;
    const y = mc.P[1] + (Math.abs(u) < 2.6 ? hCorte(u, mc.P, mc.R) : talud(Math.abs(u), x, z)) + 0.014;
    hojarasca(BP, x, y, z, 0.25 + rnd() * 0.5, rnd);
    BP.punto();
  }
  // hierbitas en las grietas de las cunetas y en el pie de los durmientes
  const hierbas = Math.round(pf.largo / 2.4 * K);
  for (let i = 0; i < hierbas; i++) {
    const mc = marco(pf, rnd() * pf.largo), lado = rnd() < 0.5 ? -1 : 1, enSuelo = rnd() < 0.55, u = lado * (enSuelo ? 1.82 + rnd() * 0.2 : 1.5 + rnd() * 1.0);
    const x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u, y = mc.P[1] + hCorte(u, mc.P, mc.R);
    macolla(BG, { x, y, z, alto: 0.22 + rnd() * 0.3, ancho: 0.2 + rnd() * 0.15, n: 3, rnd });
    BG.punto();
  }
  return { solidas: [...BS.todo(), ...BR.todo(), ...BM.todo(), ...BP.todo()], pastos: BG.todo() };
}

/** Muros bajos de piedra: bloques irregulares con esquinas gastadas. */
function murosReal(pf, K, semilla = 31) {
  const rnd = azar(semilla), B = new Constructor(), u0 = pf.ruta.piso === 'vias' ? 2.95 : 2.75;
  const largos = pf.largo > 500, resMuro = largos ? { x: 2, z: 2, y: 1 } : { x: 3, z: 2, y: 2 };   // en las rutas largas, menos piedras y más sencillas
  for (let s = 0.6; s < pf.largo - 0.6; s += 1.16) {
    if (pf.ruta.piso === 'vias' && s > 40) break;
    const mc = marco(pf, s);
    for (const lado of [-1, 1]) {
      if (ruido(s / 18 + lado * 7, pf.largo) < (largos ? 0.55 : 0.42)) continue;
      const x = mc.P[0] + mc.R[0] * u0 * lado, z = mc.P[2] + mc.R[2] * u0 * lado, y = mc.P[1] + talud(u0, x, z) - 0.12, tw = (rnd() - 0.5) * 0.08;
      const ex = V3.norm(V3.sum(V3.mul(mc.F, Math.cos(tw)), V3.mul(mc.R, Math.sin(tw)))), ey = [0, 1, 0], ez = V3.cruz(ex, ey);
      const c = mez(mez('#8a7f70', '#a39684', rnd()), '#6f6a4a', rnd() < 0.2 ? 0.35 : 0), alto = 0.62 + rnd() * 0.25;
      cajaIrregular(B, [x, y + alto / 2, z], ex, ey, ez, { largo: 1.12, alto, ancho: 0.5, cols: [c, mez(c, '#4a443b', 0.35)], mat: MAT.PIEDRA, chip: 0.07, ruido: 0.025, res: resMuro, grieta: rnd() < 0.2 ? 1 : 0, semilla: Math.floor(s * 5 + lado + semilla), mancha: 0.5 });
      if (rnd() < 0.5 * K + 0.1) cajaIrregular(B, [x + mc.R[0] * 0.05 * lado, y + alto + 0.2, z + mc.R[2] * 0.05 * lado], ex, ey, ez, { largo: 0.7 + rnd() * 0.4, alto: 0.4, ancho: 0.45, cols: [mez(c, '#5e564c', 0.25), c], mat: MAT.PIEDRA, chip: 0.07, ruido: 0.025, res: { x: 2, z: 2, y: 1 }, semilla: Math.floor(s * 9 + semilla), mancha: 0.3 });
      B.punto();
    }
  }
  return B.todo();
}

function escalonesReal(pf) {
  const rnd = azar(23), B = new Constructor();
  for (let s = 1; s < pf.largo; s += 1.3) {
    const mc = marco(pf, s);
    if (Math.abs(pf.puntoEn(s, {}).grados) < 14) continue;
    const ex = mc.R, ey = [0, 1, 0], ez = V3.cruz(ex, ey), c = mez('#7d7468', '#958b7c', rnd());
    cajaIrregular(B, [mc.P[0], mc.P[1] - 0.02, mc.P[2]], ex, ey, ez, { largo: 1.5, alto: 0.2, ancho: 0.42, cols: [c, mez(c, '#4a443b', 0.35)], mat: MAT.PIEDRA, chip: 0.04, ruido: 0.012, res: { x: 4, z: 2, y: 1 }, semilla: Math.floor(s * 11) + 1 });
    B.punto();
  }
  return B.todo();
}

// ---- vegetación y rocas por ruta
const PAL_ARBOL = [['#5f6b34', '#77824a', '#9aa063'], ['#4f6531', '#667a3c', '#8c9759'], ['#6d6a3c', '#86834d', '#a8a46a'], ['#62702f', '#7c8a42', '#a3a85a']];
const ROCAS = [['#8d5f45', '#a77a58'], ['#7a7064', '#968a7a'], ['#85624a', '#9c7b5a'], ['#6f675d', '#8a8070']];
/** Árboles, matorrales densos, peñascos y pasto a los lados de una ruta. B: { tronco, hojas, pasto, rocas } (constructores). */
function vegetacionReal(pf, B, dens, semilla = 5) {
  const rnd = azar(semilla + Math.floor(pf.largo)), q = {};
  const sitio = (s, u) => {
    pf.puntoEn(s, q);
    const h = q.rumbo * RAD, x = q.x + Math.cos(h) * u, z = q.z + Math.sin(h) * u;
    return { x, z, y: Math.abs(u) <= 20.5 ? q.y + talud(Math.abs(u), x, z) - 0.05 : alturaMundo(x, z) - 0.2, base: q.y };
  };
  const paleta = () => PAL_ARBOL[Math.floor(rnd() * PAL_ARBOL.length)];
  const poner = (x, y, z, u, lejos) => {
    const tipo = rnd(), au = Math.abs(u);
    if (tipo < (lejos ? 0.2 : 0.17) && au > 4.8) {
      arbol(B.tronco, B.hojas, { x, y, z, alto: 4 + rnd() * 4.5, semilla: Math.floor(rnd() * 99999), seco: rnd() < 0.32, paleta: paleta(), detalle: au < 12 && dens > 0.7 && !lejos ? 2 : 1, ancho: 0.9 + rnd() * 0.5 });
      B.tronco.punto(); B.hojas.punto();
    } else if (tipo < 0.45) {
      const r = 0.6 + rnd() * 0.9;
      matorralTarjetas(B.hojas, { x, y, z, r, rnd, n: Math.round((9 + rnd() * 7) * Math.min(1, dens + 0.15)), paleta: paleta() });
      B.hojas.punto();
    } else if (tipo < 0.58) {
      const r = 0.3 + rnd() * 0.8, cols = ROCAS[Math.floor(rnd() * ROCAS.length)];
      roca(B.rocas, { x, y, z, rx: r * 1.2, ry: r * 0.7, rz: r, giro: rnd() * 6.28, semilla: Math.floor(rnd() * 999), nivel: 1, cols, ent: 0.3 });
      B.rocas.punto();
    } else {
      const k = 2 + Math.floor(rnd() * 3 * dens + 0.5);
      for (let i = 0; i < k; i++) { macolla(B.pasto, { x: x + (rnd() - 0.5) * 1.0, y, z: z + (rnd() - 0.5) * 1.0, alto: 0.35 + rnd() * 0.5, ancho: 0.35 + rnd() * 0.3, n: 3, rnd }); B.pasto.punto(); }
    }
  };
  for (let s = 1; s < pf.largo; s += 1.9 / dens) for (const lado of [-1, 1]) {
    const u = lado * (rnd() < 0.5 ? 2.9 + rnd() * 3.2 : 5 + rnd() * 15.5), p = sitio(s, u);
    poner(p.x, p.y, p.z, u, false);
  }
  // peñascos grandes en las laderas (rocas del tamaño de una camioneta o más), con piedras caídas alrededor
  for (let s = 3; s < pf.largo; s += 9 / dens) {
    const lado = rnd() < 0.5 ? -1 : 1, u = lado * (7 + rnd() * 13), p = sitio(s + rnd() * 4, u), r = 1.4 + rnd() * 2.2, cols = ROCAS[Math.floor(rnd() * ROCAS.length)];
    roca(B.rocas, { x: p.x, y: p.y + 0.2, z: p.z, rx: r * 1.15, ry: r * 0.95, rz: r, giro: rnd() * 6.28, semilla: Math.floor(rnd() * 999), nivel: r > 2.5 ? 2 : 1, cols, ent: 0.35, filo: 0.45 });
    for (let k = 0; k < 1; k++) roca(B.rocas, { x: p.x + (rnd() - 0.5) * r * 3, y: p.y, z: p.z + (rnd() - 0.5) * r * 3, rx: r * 0.35, ry: r * 0.25, rz: r * 0.3, giro: rnd() * 6.28, semilla: Math.floor(rnd() * 999), nivel: 1, cols, ent: 0.3 });
    B.rocas.punto();
  }
  // más lejos (de 21 a 46 m): algo de monte para que la ladera no quede pelona
  for (let s = 2; s < pf.largo; s += 4.5 / dens) for (const lado of [-1, 1]) {
    const u = lado * (22 + rnd() * 24), p = sitio(s, u);
    poner(p.x, p.y, p.z, u, true);
  }
}

function arbolesCanonReal(cantidad, B, semilla = 41) {
  const rnd = azar(semilla);
  let puestos = 0, intentos = 0;
  while (puestos < cantidad && intentos < cantidad * 6) {
    intentos++;
    const x = CERCA.cx - CERCA.lado / 2 + rnd() * CERCA.lado, z = CERCA.cz - CERCA.lado / 2 + rnd() * CERCA.lado;
    let lejos = true;
    for (const pf of PERFILES) if (cercano(pf, x, z, 8).d < 48) { lejos = false; break; }
    if (!lejos) continue;
    const y = alturaMundo(x, z), yx = alturaMundo(x + 3, z), yz = alturaMundo(x, z + 3);
    if (Math.hypot(yx - y, yz - y) / 3 > 0.9 || y < rioY(x) + 2) continue;
    arbol(B.tronco, B.hojas, { x, y: y - 0.3, z, alto: 5 + rnd() * 6, semilla: intentos, seco: rnd() < 0.3, paleta: PAL_ARBOL[puestos % PAL_ARBOL.length], detalle: 0, ancho: 1.3 });
    B.tronco.punto(); B.hojas.punto();
    puestos++;
  }
}

/** Cordillera: montañas escarpadas alrededor del cañón (crestas de ruido en anillos cuadrados que arrancan en el borde del terreno). */
export function cordillera({ sectores = 160, anillos = 15, semilla = 3 } = {}) {
  // arranca en la orilla de la rejilla del relieve real y sigue hasta perderse en la niebla (lomas y cerros, no picos alpinos)
  const cx = (EXTENSION.x0 + EXTENSION.x1) / 2, cz = (EXTENSION.z0 + EXTENSION.z1) / 2, mitad = (EXTENSION.x1 - EXTENSION.x0) / 2, B = new Constructor(), pos = [];
  const nd0 = 1, nd1 = 2.2;
  for (let k = 0; k <= anillos; k++) {
    const nd = nd0 + ((nd1 - nd0) * k) / anillos;
    for (let j = 0; j < sectores; j++) {
      const a = (j / sectores) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), e = mitad / Math.max(Math.abs(dx), Math.abs(dz));
      const x = cx + dx * e * nd, z = cz + dz * e * nd, x1 = cx + dx * e, z1 = cz + dz * e;
      const h0 = alturaCanon(x1, z1) - 2, f = suave(nd, 1, 1.25), cresta = 1 - Math.abs(2 * fbm(x / 240 + semilla, z / 240) - 1);
      const alto = 260 * f * (0.18 + 0.82 * Math.pow(cresta, 1.5)) * (0.55 + 0.45 * suave(nd, 1.3, 2.2)) + 28 * f * fbm(x / 55, z / 55);
      pos.push(x, h0 + alto, z);
    }
  }
  const idx = [];
  for (let k = 0; k < anillos; k++) for (let j = 0; j < sectores; j++) {
    const a = k * sectores + j, b = k * sectores + ((j + 1) % sectores), c = a + sectores, d = b + sectores;
    idx.push(a, b, c, b, d, c);
  }
  const P = Float32Array.from(pos), I = new Uint16Array(idx), N = normalesDeCaras(P, I), n = P.length / 3;
  const col = new Float32Array(n * 3), ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const c = colorTerreno(P[3 * v], P[3 * v + 1] + 60, P[3 * v + 2], N[3 * v + 1]);
    col.set(mez(c, '#7a7d78', 0.25), 3 * v); ao[v] = 1;
  }
  const kk = aoCuadricula(P, sectores, anillos + 1, 0.05, 0.4);
  for (let v = 0; v < n; v++) ao[v] = kk[v];
  return orientarArriba({ pos: P, nor: N, col, idx: I, mat: new Uint8Array(n).fill(MAT.TERRENO), ao });
}

/** El río con orillas poco profundas (más claras) y el centro más hondo. */
export function rioReal({ desde = EXTENSION.x0, hasta = EXTENSION.x1, paso = 10 } = {}) {
  const B = new Constructor(), cols = [[0.34, 0.5, 0.42], [0.2, 0.42, 0.42], [0.1, 0.3, 0.34], [0.2, 0.42, 0.42], [0.34, 0.5, 0.42]], dist = [1, 0.5, 0, -0.5, -1];
  let filas = 0;
  for (let x = desde; x <= hasta; x += paso) {
    const z = rioZ(x), dz = (rioZ(x + 1) - rioZ(x - 1)) / 2, l = Math.hypot(1, dz), nx = -dz / l, nz = 1 / l, w = RIO.ancho / 2;
    const y = rioY(x);
    for (let k = 0; k < 5; k++) B.v(x + nx * w * dist[k], y, z + nz * w * dist[k], 0, 1, 0, cols[k], MAT.AGUA, 1);
    if (filas) { const a = (filas - 1) * 5, b = filas * 5; for (let k = 0; k < 4; k++) { B.t(a + k, b + k, a + k + 1); B.t(a + k + 1, b + k, b + k + 1); } }
    filas++;
  }
  return orientarArriba(B.construir());
}

function puenteReal(pf) {
  const q = pf.puntoEn(pf.largo, {}), zc = rioZ(q.x), partes = [];
  const largo = RIO.ancho + 24, x = q.x, z0 = zc - largo / 2, y = rioY(q.x) + 6;
  const tablas = [pon(caja(2.2, 0.18, largo, '#6d5440'), x, y, zc)], hierro = [];
  for (const zz of [z0, z0 + largo]) for (const u of [-1.3, 1.3]) hierro.push(pon(caja(0.35, 7.5, 0.35, '#5c5f63'), x + u, y - 1, zz));
  for (const u of [-1.3, 1.3]) {
    for (let k = 0; k < 16; k++) {
      const t0 = k / 16, t1 = (k + 1) / 16, ya = y + 6 - 5.2 * Math.sin(Math.PI * t0), yb = y + 6 - 5.2 * Math.sin(Math.PI * t1);
      const za = z0 + largo * t0, zb = z0 + largo * t1, L = Math.hypot(zb - za, yb - ya);
      hierro.push(pon(caja(0.06, 0.06, L, '#3d3f42'), x + u, (ya + yb) / 2 - 0.03, (za + zb) / 2, { rx: -Math.atan2(yb - ya, zb - za) }));
      hierro.push(pon(caja(0.03, Math.max(0.1, (ya + yb) / 2 - y), 0.03, '#4a4c50'), x + u, y + 0.18, (za + zb) / 2));
    }
  }
  partes.push(material(unir(tablas), MAT.CORTEZA, { ao: 0.9 }), material(unir(hierro), MAT.METAL, { ao: 0.9 }));
  return partes;
}

/** Arma el mundo realista (materiales, oclusión horneada, tarjetas). */
function armarRealista(calidad) {
  const K = [0.55, 0.8, 1][calidad] ?? 1, piezas = [];
  const add = (lista, programa = 'solido', extra = {}) => { for (const m of Array.isArray(lista) ? lista : [lista]) if (m && m.idx.length) piezas.push({ malla: m, programa, ...extra }); };
  add(terreno({ celda: calidad === 0 ? 16 : 12, realista: true }), 'solido', { detalle: true });
  add(terrenoLejano({ celda: calidad === 0 ? 50 : 40, realista: true }));
  add(cordillera({ sectores: calidad === 0 ? 100 : 160, anillos: calidad === 0 ? 10 : 15 }));
  add(rioReal({ paso: calidad === 0 ? 16 : 10 }), 'agua');
  const solidas = [], hojas = [], pastos = [];
  const B = { tronco: new Constructor(), hojas: new Constructor(), pasto: new Constructor(), rocas: new Constructor() };
  for (const pf of PERFILES) {
    const esVias = pf.ruta.piso === 'vias';
    // las rutas reales son largas (la del río pasa de un kilómetro): fuera de Las Vías la franja va con muestras más espaciadas
    add(franjaReal(pf, esVias ? (calidad === 0 ? 1.6 : 1.1) : (calidad === 0 ? 3 : 2)), 'solido', { detalle: true });
    if (esVias) { const v = viasReal(pf, K, calidad); solidas.push(...v.solidas); pastos.push(...v.pastos); }
    if (pf.ruta.piso !== 'vereda') solidas.push(...murosReal(pf, K));
    if (pf.ruta.piso === 'vereda') { solidas.push(...escalonesReal(pf)); solidas.push(...puenteReal(pf)); }
    vegetacionReal(pf, B, K * (esVias ? 1.2 : 0.17));
  }
  if (calidad > 0) arbolesCanonReal(calidad === 1 ? 110 : 150, B);
  solidas.push(...B.tronco.todo(), ...B.rocas.todo());
  hojas.push(...B.hojas.todo()); pastos.push(...B.pasto.todo());
  add(agruparR(solidas));
  add(agruparR(hojas), 'solido', { doble: true });
  add(agruparR(pastos), 'solido', { doble: true });
  return { piezas, perfiles: PERFILES };
}

// ------------------------------------------------------------------------------------- la excursionista
// Vive en personaje.js (cuerpo por partes, pose al caminar, escalar y descansar, y las manos de la primera persona); aquí solo se reexporta.
export { ESTATURA, excursionista, pose } from './personaje.js';

// ------------------------------------------------------------------------------------- todo junto
/**
 * Arma el mundo completo: { piezas: [{ malla, programa, detalle?, doble? }], perfiles }. `calidad` 0 (teléfono modesto) quita los árboles lejanos y baja
 * la densidad; 1 y 2 suben el detalle. Con `realista` (lo normal) todas las mallas llevan `mat`, `ao` y, las tarjetas de hojas y pasto, `uv` (esas van
 * aparte, con `doble: true`). Con `realista: false` sale el mundo de antes (plan B del renderer viejo, que no recorta tarjetas: sin ellas).
 */
export function armarMundo({ calidad = 2, realista = true } = {}) {
  if (realista) return armarRealista(calidad);
  const piezas = [];
  const add = (lista, programa = 'solido', extra = {}) => { for (const m of Array.isArray(lista) ? lista : [lista]) if (m && m.idx.length) piezas.push({ malla: m, programa, ...extra }); };
  add(terreno({ celda: calidad === 0 ? 16 : 10 }), 'solido', { detalle: true });
  add(terrenoLejano({ celda: calidad === 0 ? 50 : 40 }));
  add(montanasLejanas());
  add(rio(), 'agua');
  for (const pf of PERFILES) {
    add(franja(pf, { paso: pf.ruta.piso === 'vias' ? 1 : 2 }), 'solido', { detalle: true });
    if (pf.ruta.piso === 'vias') add(vias(pf));
    if (pf.ruta.piso !== 'vereda') add(muros(pf));
    if (pf.ruta.piso === 'vereda') { add(escalones(pf)); add(puente(pf)); }
    add(vegetacion(pf));
  }
  if (calidad > 0) add(arbolesCanon(calidad === 1 ? 220 : 320));
  return { piezas, perfiles: PERFILES };
}
