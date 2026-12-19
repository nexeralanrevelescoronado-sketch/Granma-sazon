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
    // empedrado entre los rieles, guarnición de concreto con la orilla redondeada y gastada, y tierra con hierba seca más afuera
    centro = [[1.38, 0.085, 'empvia'], [1.47, 0.17, 'concreto'], [1.56, 0.235, 'concreto'], [1.76, 0.262, 'concreto'], [1.96, 0.24, 'concreto'], [2.07, 0.18, 'concreto'], [2.16, 0.06, 'tierra'], [2.45, 0.12, 'tierra']];
  } else if (piso === 'empedrado') {
    centro = [[0.8, 0.06, 'empedrado'], [1.6, 0.02, 'empedrado'], [1.8, 0.14, 'concreto'], [2.4, 0.18, 'tierra']];
  } else {
    centro = [[0.7, 0.02, 'tierra'], [1.3, 0.05, 'tierra'], [2.2, 0.16, 'tierra']];
  }
  const der = [...centro, ...t];
  const izq = der.map(([u, h, c]) => [-u, h, c]).reverse();
  return [...izq, [0, piso === 'vias' ? 0.09 : piso === 'empedrado' ? 0.08 : 0.04, piso === 'vias' ? 'empvia' : piso === 'empedrado' ? 'empedrado' : 'tierra'], ...der];
}
/**
 * Color del empedrado de Las Vías (piedra volcánica gris oscura y café, juntas de tierra, alguna piedra rojiza o clara y gastada): sirve de
 * color de vértice de la malla de piso. En el plan B (sin texturas) es lo que se ve entre y debajo de las piedras 3D, así que ya lee como empedrado.
 */
function colorEmpVia(x, z, s) {
  const n = ruido(x * 3.1, z * 3.1), g = ruido(x * 7.7 + 4, z * 7.7), cel = ruido(x * 3.9 + 9, z * 3.9 + s * 0.0);
  let c = mez(mez('#3e3a36', '#6e675e', n), '#5e4a3b', cel > 0.55 ? 0.55 : 0);   // gris volcánico con parches café
  if (cel < 0.12) c = mez(c, '#7a4a3a', 0.6);                                       // alguna rojiza
  if (g > 0.9) c = mez(c, '#9a948a', 0.5);                                          // alguna clara y lisa por el paso
  return mez(c, '#3a3128', ruido(x * 11 + 2, z * 11) > 0.7 ? 0.45 : 0);             // juntas de tierra
}
function colorPiso(clave, x, z, s) {
  const n = ruido(x * 1.7, z * 1.7), m = ruido(x / 6, z / 6);
  switch (clave) {
    case 'grava': return mez(C.grava, '#958a7c', n);
    case 'empvia': return colorEmpVia(x, z, s);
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

/**
 * Lo que va sobre la vía en el plan B (sin texturas ni materiales): franjas de piedra a ras, adoquines 3D del tramo cercano, hojitas secas, los dos rieles
 * y los rodillos negros del cable al centro. Es el mismo empedrado del motor realista (`empedradoVias`), sin las propiedades que el renderer viejo no entiende.
 */
export function vias(pf, calidad = 2) {
  const partes = [], q = {}, rnd = azar(11), K = [0.55, 0.8, 1][calidad] ?? 1;
  const { tiras, piedras } = empedradoVias(pf, K, calidad, rnd, true);
  partes.push(...tiras.map(sinExtras), ...piedras.map(sinExtras));
  for (const u of [-0.72, 0.72]) partes.push(riel(pf, u, 0.1, 0.25, 0.075, C.oxido, C.oxidoClaro));
  const rod = cilindro(0.1, 0.1, 0.62, 10, '#2a2521'), banda = cilindro(0.106, 0.106, 0.15, 10, '#a32a22'), base = caja(0.08, 0.2, 0.12, '#4e3426');
  for (let s = 5, i = 0; s < pf.largo - 2; s += 7, i++) {
    pf.puntoEn(s, q);
    const h = -q.rumbo * RAD;
    partes.push(pon(rod, q.x, q.y + 0.27, q.z, { ry: h, rz: Math.PI / 2, e: [1, 1, 1] }) );
    if (i % 2) partes.push(pon(banda, q.x, q.y + 0.27, q.z, { ry: h, rz: Math.PI / 2, e: [1, 1, 1] }));
    for (const u of [-0.36, 0.36]) {
      const rx = Math.cos(q.rumbo * RAD), rz = Math.sin(q.rumbo * RAD);
      partes.push(pon(base, q.x + rx * u, q.y + 0.15, q.z + rz * u, { ry: h, rx: q.grados * RAD }));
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
const MAT_ZONA = { empvia: MAT.EMPEDRADO, grava: MAT.GRAVA, lip: MAT.CONCRETO, pared: MAT.CONCRETO, suelo: MAT.CONCRETO, tierra: MAT.TIERRA, borde: MAT.TIERRA, orilla: MAT.TIERRA, talud: MAT.TERRENO, empedrado: MAT.EMPEDRADO };
const AO_ZONA = { empvia: 0.95, grava: 0.92, lip: 1, pared: 0.62, suelo: 0.45, tierra: 0.5, borde: 0.9, orilla: 0.7, talud: 1, empedrado: 0.95 };
/** Nodos de la mitad derecha del corte: [u, zona, altura base (null = talud)]. */
function mitadCorte(piso) {
  const t = [3.2, 5, 7.5, 10.5, 14, 17.5, 21].map((u) => [u, 'talud', null]);
  if (piso === 'vias') {
    // el piso entre los rieles es empedrado; a cada lado una guarnición de concreto gastado con la orilla redondeada; más afuera, tierra con hierba seca
    return [[0.36, 'empvia', 0.09], [0.72, 'empvia', 0.09], [1.08, 'empvia', 0.09], [1.38, 'empvia', 0.085],
      [1.47, 'lip', 0.17], [1.56, 'lip', 0.235], [1.76, 'lip', 0.262], [1.96, 'lip', 0.24], [2.07, 'lip', 0.18], [2.16, 'pared', 0.06],
      [2.34, 'orilla', 0.1], [2.7, 'orilla', 0.14], ...t];
  }
  if (piso === 'empedrado') return [[0.8, 'empedrado', 0.06], [1.6, 'empedrado', 0.02], [1.8, 'lip', 0.14], [2.4, 'tierra', 0.18], ...t];
  return [[0.7, 'tierra', 0.02], [1.3, 'tierra', 0.05], [2.2, 'tierra', 0.16], ...t];
}
function corteReal(piso) {
  const der = mitadCorte(piso), centro = piso === 'vias' ? 0.09 : piso === 'empedrado' ? 0.08 : 0.04;
  const izq = der.map(([u, z, h]) => [-u, z, h]).reverse();
  const zc = piso === 'vias' ? 'empvia' : piso === 'empedrado' ? 'empedrado' : 'tierra';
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
    case 'tierra': case 'orilla': return n.h + (ruido(x * 3.1, z * 3.1) - 0.5) * 0.04;
    case 'empedrado': return n.h + (ruido(x * 4.2, z * 4.2) - 0.5) * 0.05;
    case 'empvia': return n.h + (ruido(x * 3.6, z * 3.6) - 0.5) * 0.05 + (ruido(x * 9.5, z * 9.5) - 0.5) * 0.015;   // piedras a distinta altura, gastadas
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
    case 'empvia': return colorEmpVia(x, z, s);
    case 'tierra': case 'borde': return mez('#9a7d5c', '#7c6347', n);
    case 'orilla': return mez(mez('#8d8060', '#6f6350', n), '#76704f', ruido(x * 0.9, z * 0.9) > 0.55 ? 0.45 : 0);   // orilla de Las Vías: tierra seca con hierba pajiza, no naranja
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
      let a = zonaB === 'talud' ? ao[v] * (0.78 + 0.22 * suave(Math.abs(nd.u), 3.2, 8)) : AO_ZONA[nd.zona] * ((zonaB === 'grava' || zonaB === 'empvia') ? (0.85 + 0.15 * ruido(x * 5, z * 5)) * (Math.abs(Math.abs(nd.u) - 0.72) < 0.15 ? 0.78 : 1) : 1);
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
const BASE_RIEL = 0.1;    // el patín descansa sobre el empedrado y sobre las franjas de piedra (que quedan a ras del piso)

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

/** Rodillo central del cable: cilindro negro (a veces con banda roja pintada) sobre un marquito de dos soportes con tornillos. */
function rodillo(B, mc, rnd) {
  const { P, R, U, F } = mc, en = (u, h, f = 0) => [P[0] + R[0] * u + U[0] * h + F[0] * f, P[1] + R[1] * u + U[1] * h + F[1] * f, P[2] + R[2] * u + U[2] * h + F[2] * f];
  const negro = mez('#211e1b', '#302a25', rnd()), brillo = mez(negro, '#5a5148', 0.2), oxi = mez('#3f2a1e', '#5b3d2d', rnd());
  const L = 0.05, eje = 0.22 + L;   // el marco descansa sobre las piedras (que quedan entre 9 y 14 cm sobre el perfil)
  tubo(B, [en(-0.31, eje), en(0.31, eje)], 0.1, 10, { col: (t) => mez(brillo, negro, Math.abs(t - 0.5) * 1.6), mat: MAT.METAL, ao: (t) => 0.7 + 0.3 * Math.sin(Math.PI * t), tapaIni: true, tapaFin: true });
  if (rnd() < 0.6) tubo(B, [en(-0.075, eje), en(0.075, eje)], 0.106, 10, { col: mez('#9c2a20', '#b8352a', rnd()), mat: MAT.METAL, ao: 0.9 });   // banda roja
  for (const sg of [-1, 1]) tubo(B, [en(sg * 0.295, eje), en(sg * 0.262, eje)], 0.148, 9, { col: mez(oxi, '#2a1d15', 0.25), mat: MAT.METAL, ao: 0.85, tapaFin: true });   // pestañas
  const ex = F, ey = U, ez = V3.cruz(ex, ey);
  const col = ['#4e3426', '#6a4a36'];
  cajaIrregular(B, en(0, 0.065 + L), ex, ey, ez, { largo: 0.22, alto: 0.05 + L * 2, ancho: 0.8, cols: col, mat: MAT.METAL, chip: 0.01, ruido: 0.003, res: { x: 1, z: 2, y: 1 }, semilla: 3 });   // placa base
  for (const sg of [-1, 1]) {
    cajaIrregular(B, en(sg * 0.345, 0.185 + L), ex, ey, ez, { largo: 0.16, alto: 0.26, ancho: 0.035, cols: col, mat: MAT.METAL, chip: 0.012, ruido: 0.003, res: { x: 1, z: 1, y: 2 }, semilla: 5 });          // soportes
    for (const f of [-0.055, 0.055]) tubo(B, [en(sg * 0.365, 0.2 + L, f), en(sg * 0.385, 0.2 + L, f)], 0.017, 5, { col: '#8a7a6a', mat: MAT.METAL, ao: 0.9, tapaFin: true });    // tornillos
  }
}

/** Hojarasca en manchones: parches planos de hojitas secas pegados al piso. */
function hojarasca(B, x, y, z, r, rnd) {
  const lados = 7, c = B.v(x, y, z, 0, 1, 0, mez('#6a4e2c', '#54402a', rnd()), MAT.HOJARASCA, 0.9), base = B.n;
  for (let i = 0; i < lados; i++) {
    const a = (i / lados) * Math.PI * 2 + rnd() * 0.5, rr = r * (0.6 + rnd() * 0.5);
    B.v(x + Math.cos(a) * rr, y - 0.01, z + Math.sin(a) * rr * 0.8, 0, 1, 0, mez('#5e4528', '#7a5a34', rnd()), MAT.HOJARASCA, 0.75);
  }
  for (let i = 0; i < lados; i++) B.t(c, base + ((i + 1) % lados), base + i);
}

// ---- el empedrado de Las Vías: franjas de piedra a ras, adoquines 3D cerca de la cámara y hojarasca quieta
/** Hasta dónde (m desde el inicio) hay adoquines 3D por calidad; más lejos el empedrado es la textura con el relieve de la malla de piso. */
export const ADOQUINES_HASTA = Object.freeze([10, 28, 40]);
/** Lo mismo en el plan B (renderer viejo, sin instancias ni texturas): menos piedras para no pasar su presupuesto de triángulos. */
const ADOQUINES_HASTA_B = [6, 14, 20];
/** Hasta dónde hay hojitas sueltas una por una (más lejos solo manchones de hojarasca). */
const HOJITAS_HASTA = [14, 36, 56];
let NODOS_VIAS = null;
/** Altura del piso de Las Vías a `u` (sobre el perfil), interpolada entre los nodos del corte igual que la malla de piso. */
function hCorteVias(u, P, R) {
  const nodos = NODOS_VIAS || (NODOS_VIAS = corteReal('vias').nodos);
  let i = 0; while (i < nodos.length - 2 && nodos[i + 1].u < u) i++;
  const a = nodos[i], b = nodos[i + 1], t = lim((u - a.u) / (b.u - a.u), 0, 1);
  return alturaNodo(a, P[0] + R[0] * a.u, P[2] + R[2] * a.u) * (1 - t) + alturaNodo(b, P[0] + R[0] * b.u, P[2] + R[2] * b.u) * t;
}
/** Marco local (centro, derecha, arriba, adelante) también antes del inicio y después del final de la ruta. */
function marcoExt(pf, s) {
  if (s >= 0 && s <= pf.largo) return marco(pf, s);
  const c = puntoExtendido(pf, s, {}), a = puntoExtendido(pf, s - 0.6, {}), b = puntoExtendido(pf, s + 0.6, {});
  const F = V3.norm([b.x - a.x, b.y - a.y, b.z - a.z]), h = c.rumbo * RAD, R = [Math.cos(h), 0, Math.sin(h)], U = V3.norm(V3.cruz(R, F));
  return { P: [c.x, c.y, c.z], R, U, F, rumbo: c.rumbo };
}

/**
 * Adoquín: piedra baja e irregular de 5 a 7 lados con la cara de arriba casi plana, el hombro redondeado y gastado y la base enterrada
 * (de 16 a 22 vértices y de 25 a 35 triángulos según sus lados). Se arma en el marco local de la vía (`mc`), a `u` m del centro y `f` m adelante, con su base a `hs` sobre el perfil.
 */
function adoquin(B, mc, u, f, hs, rx, rz, vis, giro, rnd, col, mat) {
  const n = 5 + Math.floor(rnd() * 3), v0 = B.n, i0 = B.idx.length, cs = Math.cos(giro), sn = Math.sin(giro), enterrado = 0.045;   // 5 a 7 lados: no todas son hexágonos
  const en = (a, b, h) => {
    const lu = u + a * cs - b * sn, lf = f + a * sn + b * cs;
    return [mc.P[0] + mc.R[0] * lu + mc.F[0] * lf + mc.U[0] * h, mc.P[1] + mc.R[1] * lu + mc.F[1] * lf + mc.U[1] * h, mc.P[2] + mc.R[2] * lu + mc.F[2] * lf + mc.U[2] * h];
  };
  const oscuro = (c, k) => mez(c, '#1c1814', k);
  const cima = hs + vis, topC = en(0, 0, cima + (rnd() - 0.5) * 0.008);
  B.v(topC[0], topC[1], topC[2], 0, 1, 0, col, mat, 1);
  const ang = [], rad = [];
  for (let i = 0; i < n; i++) { ang.push(((i + (rnd() - 0.5) * 0.7) / n) * Math.PI * 2); rad.push(0.7 + 0.42 * rnd()); }
  for (let i = 0; i < n; i++) { const p = en(Math.cos(ang[i]) * rx * rad[i] * 0.7, Math.sin(ang[i]) * rz * rad[i] * 0.7, cima - vis * 0.06 * rnd()); B.v(p[0], p[1], p[2], 0, 1, 0, mez(col, '#b8b0a2', 0.1 * rnd()), mat, 1); }   // cara de arriba, un poco más clara por el paso
  for (let i = 0; i < n; i++) { const p = en(Math.cos(ang[i]) * rx * rad[i], Math.sin(ang[i]) * rz * rad[i], hs + vis * 0.5); B.v(p[0], p[1], p[2], 0, 1, 0, oscuro(col, 0.1), mat, 0.85); }                   // hombro redondeado
  for (let i = 0; i < n; i++) { const p = en(Math.cos(ang[i]) * rx * rad[i] * 1.08, Math.sin(ang[i]) * rz * rad[i] * 1.08, hs - enterrado); B.v(p[0], p[1], p[2], 0, 1, 0, oscuro(col, 0.4), mat, 0.5); } // base enterrada, oscura
  const girar = V3.cruz(mc.R, mc.F)[0] * mc.U[0] + V3.cruz(mc.R, mc.F)[1] * mc.U[1] + V3.cruz(mc.R, mc.F)[2] * mc.U[2] < 0;      // si el marco es zurdo, se invierte el sentido de las caras
  const tri = (a, b, c) => (girar ? B.t(a, c, b) : B.t(a, b, c));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, c0 = v0 + 1, h0 = v0 + 1 + n, b0 = v0 + 1 + 2 * n;
    tri(v0, c0 + i, c0 + j);
    tri(c0 + i, h0 + i, h0 + j); tri(c0 + i, h0 + j, c0 + j);
    tri(h0 + i, b0 + i, b0 + j); tri(h0 + i, b0 + j, h0 + j);
  }
  B.suavizar(v0, i0);
}
/** Color de una piedra del empedrado: casi siempre gris volcánico, a veces café, alguna rojiza y alguna clara y lisa; cada una con su tono. */
function colorAdoquin(rnd) {
  const r = rnd();
  if (r < 0.55) return { c: mez('#3b3835', '#58534d', rnd()), mat: MAT.PIEDRA };
  if (r < 0.84) return { c: mez('#4a3d33', '#67564a', rnd()), mat: MAT.PIEDRA };
  if (r < 0.9) return { c: mez('#56392f', '#684539', rnd()), mat: MAT.PIEDRA };      // alguna rojiza, apagada
  return { c: mez('#6a665e', '#827d73', rnd()), mat: MAT.CONCRETO };                  // lisa y gastada por el paso (más rara y menos clara)
}
/** Hojita seca: rombo de 2 triángulos pegado al piso, café, quieto. */
function hojita(B, mc, u, f, h, ang, largo, rnd) {
  const cs = Math.cos(ang), sn = Math.sin(ang), an = largo * 0.4;
  const en = (a, b) => { const lu = u + a * cs - b * sn, lf = f + a * sn + b * cs; return [mc.P[0] + mc.R[0] * lu + mc.F[0] * lf + mc.U[0] * h, mc.P[1] + mc.R[1] * lu + mc.F[1] * lf + mc.U[1] * h, mc.P[2] + mc.R[2] * lu + mc.F[2] * lf + mc.U[2] * h]; };
  const c = mez(mez('#7e6338', '#a38a5c', rnd()), rnd() < 0.3 ? '#4e3a22' : '#b3a07a', rnd() < 0.3 ? 0.5 : 0.18), v = [en(largo / 2, 0), en(0, an / 2), en(-largo / 2, 0), en(0, -an / 2)];
  const i0 = B.n;
  for (const p of v) B.v(p[0], p[1], p[2], mc.U[0], mc.U[1], mc.U[2], c, MAT.HOJARASCA, 0.9);
  const girar = V3.cruz(mc.R, mc.F)[0] * mc.U[0] + V3.cruz(mc.R, mc.F)[1] * mc.U[1] + V3.cruz(mc.R, mc.F)[2] * mc.U[2] < 0;
  if (girar) { B.t(i0, i0 + 2, i0 + 1); B.t(i0, i0 + 3, i0 + 2); } else { B.t(i0, i0 + 1, i0 + 2); B.t(i0, i0 + 2, i0 + 3); }
}

/**
 * El suelo de Las Vías sobre la malla de piso: franjas de piedra clara a ras del empedrado cada ~0,85 m (en la foto del lugar no hay durmientes
 * sobresalientes), los adoquines 3D del tramo cercano (entre franja y franja, en hileras de piedras de 20 a 35 cm con juntas) y la hojarasca
 * seca regada. Devuelve { tiras: [mallas de las franjas], piedras: [mallas de adoquines y hojas] }. Solo el piso: no mueve nada.
 */
export function empedradoVias(pf, K, calidad, rnd, planB = false) {
  const BS = new Constructor(), BA = new Constructor(), BH = new Constructor();
  const sep = calidad === 0 ? 1.25 : 0.84, res = calidad === 0 || planB ? { x: 2, z: 1, y: 1 } : { x: 4, z: 1, y: 1 };
  const tiras = [], hasta = (planB ? ADOQUINES_HASTA_B : ADOQUINES_HASTA)[calidad] ?? 40, hojitasHasta = (planB ? ADOQUINES_HASTA_B : HOJITAS_HASTA)[calidad] ?? 56;
  for (let s = -6, i = 0; s < pf.largo - 0.2; s += sep * (0.94 + rnd() * 0.12), i++) {
    const mc = marcoExt(pf, s), tw = (rnd() - 0.5) * 0.06, c = Math.cos(tw), sn = Math.sin(tw);
    const ex = V3.norm(V3.sum(V3.mul(mc.R, c), V3.mul(mc.F, sn))), ey = mc.U, ez = V3.cruz(ex, ey), alto = 0.07, ancho = 0.24 + rnd() * 0.12;
    const h = 0.118 + (rnd() - 0.5) * 0.012 - alto / 2;                  // la cara de arriba queda a ras del empedrado (a ~12 cm del perfil)
    const o = [mc.P[0] + ey[0] * h, mc.P[1] + ey[1] * h, mc.P[2] + ey[2] * h];
    const claro = rnd() < 0.7 ? (planB ? mez('#857e72', '#6b655a', rnd()) : mez(mez('#aaa295', '#8a8376', rnd()), '#5a5248', rnd() * 0.25)) : mez('#6f6a60', '#58544c', rnd());   // concreto o piedra clara y empolvada; alguna oscura
    cajaIrregular(BS, o, ex, ey, ez, { largo: 2.84 * (0.98 + rnd() * 0.04), alto, ancho, cols: [claro, mez(claro, '#4a463e', 0.4)], mat: MAT.CONCRETO, chip: 0.025, ruido: 0.006, res, grieta: rnd() < 0.3 ? 1 : 0, semilla: i * 7 + 1, mancha: 0.5 });
    BS.punto();
    tiras.push({ s, ancho });
  }
  // adoquines: entre cada par de franjas, una o dos hileras de piedras de ancho distinto que llenan de lado a lado
  for (let j = 0; j + 1 < tiras.length; j++) {
    const a = tiras[j], b = tiras[j + 1], sA = a.s + a.ancho / 2 + 0.025, sB = b.s - b.ancho / 2 - 0.025, g = sB - sA;
    if (sA > hasta) break;
    if (g < 0.2) continue;
    const filas = Math.max(1, Math.round(g / 0.28)), paso = g / filas;
    for (let r = 0; r < filas; r++) {
      const sc = sA + (r + 0.5) * paso, mc = marcoExt(pf, sc), rz = paso / 2 * 0.95;
      let u = -1.4 + (rnd() - 0.5) * 0.06;
      while (u < 1.36) {
        let ancho = 0.22 + rnd() * 0.2; if (u + ancho > 1.42) ancho = 1.42 - u; if (ancho < 0.12) break;   // la última piedra se queda en el empedrado: no trepa a la guarnición
        const uc = u + ancho / 2, hs = hCorteVias(uc, mc.P, mc.R), { c, mat } = colorAdoquin(rnd);
        let vis = 0.012 + rnd() * rnd() * 0.06 + (mat === MAT.CONCRETO ? 0.004 : 0);
        if (Math.abs(Math.abs(uc) - 0.72) < ancho / 2 + 0.09) vis = Math.min(vis, 0.01);   // bajo el patín del riel la piedra queda a ras: no lo atraviesa
        adoquin(BA, mc, uc, (rnd() - 0.5) * 0.03, hs, ancho / 2 * 0.96, rz * (0.85 + rnd() * 0.2), vis, (rnd() - 0.5) * 0.5, rnd, c, mat);
        BA.punto();
        u += ancho + 0.012 + rnd() * 0.02;
      }
    }
  }
  // hojitas secas sueltas sobre el empedrado y contra las guarniciones: más en las orillas, donde el paso las arrima
  const porMetro = Math.round((planB ? 14 : 26) * K);
  for (let s = -4; s < Math.min(hojitasHasta, pf.largo); s += 1) for (let k = 0; k < porMetro; k++) {
    const ss = s + rnd(), mc = marcoExt(pf, ss), u = rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 1) * (1.15 + rnd() * 0.3) : (rnd() - 0.5) * 2.7;
    hojita(BH, mc, u, 0, hCorteVias(u, mc.P, mc.R) + 0.03 + (ss < hasta ? 0.02 : 0), rnd() * Math.PI, 0.05 + rnd() * 0.06, rnd);
    BH.punto();
  }
  return { tiras: BS.todo(), piedras: [...BA.todo(), ...BH.todo()] };
}

/** Todo lo que va sobre la vía. Devuelve { solidas: [mallas], pastos: [mallas de tarjetas] }. */
function viasReal(pf, K, calidad) {
  const rnd = azar(11), BR = new Constructor(), BM = new Constructor(), BP = new Constructor(), BG = new Constructor();
  const { tiras, piedras } = empedradoVias(pf, K, calidad, rnd);
  rielReal(BR, pf, -0.72, 0, calidad === 0 ? 2 : 1.5); rielReal(BR, pf, 0.72, 1, calidad === 0 ? 2 : 1.5);
  // rodillos del cable cada ~9 m
  for (let s = 5; s < pf.largo - 2; s += 9) { rodillo(BM, marco(pf, s), rnd); BM.punto(); }
  // piedritas sueltas 3D (fuera del empedrado 3D) y manchones de hojarasca; el empedrado lleva los suyos
  const cantidad = Math.max(1, Math.round(0.9 * K)), hasta = ADOQUINES_HASTA[calidad] ?? 40;
  for (let s = 0; s < pf.largo; s += 1) for (let k = 0; k < cantidad; k++) {
    const ss = s + rnd(), mc = marco(pf, Math.min(ss, pf.largo)), u = rnd() < 0.8 ? (rnd() - 0.5) * 2.7 : (rnd() < 0.5 ? -1 : 1) * (2.4 + rnd() * 3.5);
    if (Math.abs(u) < 1.4 && ss < hasta + 1) continue;                            // donde hay adoquines 3D no se encima gravilla
    const x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u;
    const y = Math.abs(u) < 2.6 ? mc.P[1] + hCorteVias(u, mc.P, mc.R) : mc.P[1] + talud(Math.abs(u), x, z);
    if (Math.abs(u) > 1.45 && Math.abs(u) < 2.4 && rnd() < 0.7) continue;      // la guarnición casi no lleva piedras
    piedrita(BP, x, y + 0.01, z, 0.04 + rnd() * rnd() * 0.1, rnd, [mez('#5a544c', '#7a7064', rnd()), mez('#7a7064', '#8f8474', rnd())]);
    BP.punto();
  }
  const manchas = Math.round(2.6 * K * pf.largo / 3);
  for (let i = 0; i < manchas; i++) {
    const ss = rnd() * pf.largo, mc = marco(pf, ss), orilla = rnd() < 0.3, u = orilla ? (rnd() < 0.5 ? -1 : 1) * (1.15 + rnd() * 0.5) : (rnd() - 0.5) * 4.6, x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u;
    if (Math.abs(u) < 2.2 && ss < hasta + 1) continue;   // sobre las piedras 3D y la guarnición solo van hojitas sueltas: un manchón plano se vería como un parche
    const y = mc.P[1] + (Math.abs(u) < 2.6 ? hCorteVias(u, mc.P, mc.R) : talud(Math.abs(u), x, z)) + 0.03;
    hojarasca(BP, x, y, z, 0.15 + rnd() * 0.3, rnd);
    BP.punto();
  }
  // hierba seca en la tierra de las orillas y en las juntas entre el empedrado y la guarnición
  const hierbas = Math.round(pf.largo / 2.2 * K);
  for (let i = 0; i < hierbas; i++) {
    const mc = marco(pf, rnd() * pf.largo), lado = rnd() < 0.5 ? -1 : 1, enOrilla = rnd() < 0.75, u = lado * (enOrilla ? 2.25 + rnd() * 0.5 : 1.36 + rnd() * 0.08);
    const x = mc.P[0] + mc.R[0] * u, z = mc.P[2] + mc.R[2] * u, y = mc.P[1] + hCorteVias(u, mc.P, mc.R);
    macolla(BG, { x, y, z, alto: 0.22 + rnd() * 0.3, ancho: 0.2 + rnd() * 0.15, n: 3, rnd });
    BG.punto();
  }
  return { solidas: [...tiras, ...BR.todo(), ...BM.todo(), ...BP.todo(), ...piedras], pastos: BG.todo() };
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
function vegetacionReal(pf, B, dens, semilla = 5, inst = null, cuota = null, vetos = []) {
  const rnd = azar(semilla + Math.floor(pf.largo)), q = {};
  // Algunos matorrales y piedras junto a la ruta (de 3,8 a 10 m del centro, donde se ven) pasan a `instancias`: se dibujan igual, pero en una pieza
  // aparte (`reemplazo`) que la escena esconde cuando llega el modelo CC0 de ese tipo. Elegir no gasta azar: lo que se dibuja no cambia.
  // Junto a un puesto o un descanso (VETO m) no se dibuja vegetación: va a unas mallas de descarte, así el azar que sigue es el mismo de siempre.
  const VETO = 3.6, vetado = (x, z) => vetos.some((v) => Math.hypot(v[0] - x, v[1] - z) < VETO);
  const SCR = { tronco: new Constructor(), hojas: new Constructor(), pasto: new Constructor(), rocas: new Constructor() };
  const limpiarSCR = () => { for (const k in SCR) SCR[k].reiniciar(); };
  const elegir = (clase, x, y, z, au, alto) => {
    if (!inst || !cuota || au < 3.8 || au > 10 || vetado(x, z)) return null;
    const tipo = clase === 'roca' ? 'roca' : cuota.matorral1 >= cuota.matorral2 ? 'matorral1' : 'matorral2';
    if (!(cuota[tipo] > 0) || Math.abs(y + 0.05 - alturaMundo(x, z)) > 0.2) return null;
    for (const o of inst.todos) if (Math.hypot(o[0] - x, o[1] - z) < 7) return null;
    if (!lejosDeRutas(x, z, 3.4)) return null;
    cuota[tipo]--; inst.todos.push([x, z]);
    inst.lista[tipo].push({ x, y, z, ry: clase === 'roca' ? 0 : ruido(x * 3.1, z * 2.7) * TAU, e: alto / INST_ALTO[tipo] });
    return inst.reemp[tipo];
  };
  const sitio = (s, u) => {
    pf.puntoEn(s, q);
    const h = q.rumbo * RAD, x = q.x + Math.cos(h) * u, z = q.z + Math.sin(h) * u;
    return { x, z, y: Math.abs(u) <= 20.5 ? q.y + talud(Math.abs(u), x, z) - 0.05 : alturaMundo(x, z) - 0.2, base: q.y };
  };
  const paleta = () => PAL_ARBOL[Math.floor(rnd() * PAL_ARBOL.length)];
  const poner = (x, y, z, u, lejos) => {
    const tipo = rnd(), au = Math.abs(u), BB = vetado(x, z) ? SCR : B;
    if (tipo < (lejos ? 0.2 : 0.17) && au > 4.8) {
      arbol(BB.tronco, BB.hojas, { x, y, z, alto: 4 + rnd() * 4.5, semilla: Math.floor(rnd() * 99999), seco: rnd() < 0.32, paleta: paleta(), detalle: au < 12 && dens > 0.7 && !lejos ? 2 : 1, ancho: 0.9 + rnd() * 0.5 });
      BB.tronco.punto(); BB.hojas.punto();
    } else if (tipo < 0.45) {
      const r = 0.6 + rnd() * 0.9, dest = elegir('matorral', x, y, z, au, 1.15 * r) || BB.hojas;
      matorralTarjetas(dest, { x, y, z, r, rnd, n: Math.round((9 + rnd() * 7) * Math.min(1, dens + 0.15)), paleta: paleta() });
      dest.punto();
    } else if (tipo < 0.58) {
      const r = 0.3 + rnd() * 0.8, cols = ROCAS[Math.floor(rnd() * ROCAS.length)], giro = rnd() * 6.28, semilla = Math.floor(rnd() * 999);
      const dest = (r >= 0.55 && elegir('roca', x, y, z, au, 0.45 * r)) || BB.rocas;
      if (dest !== BB.rocas) inst.lista.roca[inst.lista.roca.length - 1].ry = giro;
      roca(dest, { x, y, z, rx: r * 1.2, ry: r * 0.7, rz: r, giro, semilla, nivel: 1, cols, ent: 0.3 });
      dest.punto();
    } else {
      const k = 2 + Math.floor(rnd() * 3 * dens + 0.5);
      for (let i = 0; i < k; i++) { macolla(BB.pasto, { x: x + (rnd() - 0.5) * 1.0, y, z: z + (rnd() - 0.5) * 1.0, alto: 0.35 + rnd() * 0.5, ancho: 0.35 + rnd() * 0.3, n: 3, rnd }); BB.pasto.punto(); }
    }
    if (BB === SCR) limpiarSCR();
  };
  for (let s = 1; s < pf.largo; s += 1.9 / dens) for (const lado of [-1, 1]) {
    const u = lado * (rnd() < 0.5 ? 2.9 + rnd() * 3.2 : 5 + rnd() * 15.5), p = sitio(s, u);
    poner(p.x, p.y, p.z, u, false);
  }
  // peñascos grandes en las laderas (rocas del tamaño de una camioneta o más), con piedras caídas alrededor
  for (let s = 3; s < pf.largo; s += 9 / dens) {
    const lado = rnd() < 0.5 ? -1 : 1, u = lado * (7 + rnd() * 13), p = sitio(s + rnd() * 4, u), r = 1.4 + rnd() * 2.2, cols = ROCAS[Math.floor(rnd() * ROCAS.length)];
    const BR = vetado(p.x, p.z) ? SCR.rocas : B.rocas;
    roca(BR, { x: p.x, y: p.y + 0.2, z: p.z, rx: r * 1.15, ry: r * 0.95, rz: r, giro: rnd() * 6.28, semilla: Math.floor(rnd() * 999), nivel: r > 2.5 ? 2 : 1, cols, ent: 0.35, filo: 0.45 });
    for (let k = 0; k < 1; k++) roca(BR, { x: p.x + (rnd() - 0.5) * r * 3, y: p.y, z: p.z + (rnd() - 0.5) * r * 3, rx: r * 0.35, ry: r * 0.25, rz: r * 0.3, giro: rnd() * 6.28, semilla: Math.floor(rnd() * 999), nivel: 1, cols, ent: 0.3 });
    BR.punto(); if (BR === SCR.rocas) limpiarSCR();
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
  const solidas = [], hojas = [], pastos = [], inst = crearInst(), cuotas = CUOTAS_INST[calidad] ?? CUOTAS_INST[2];
  const nuevo = escenarioNuevo(calidad, true, inst);   // puestos, descansos, barandales y malla (los tambos van a `inst`); antes que la vegetación para que esta lo respete
  const B = { tronco: new Constructor(), hojas: new Constructor(), pasto: new Constructor(), rocas: new Constructor() };
  for (const [k, pf] of PERFILES.entries()) {
    const esVias = pf.ruta.piso === 'vias';
    // las rutas reales son largas (la del río pasa de un kilómetro): fuera de Las Vías la franja va con muestras más espaciadas
    add(franjaReal(pf, esVias ? (calidad === 0 ? 1.6 : 1.1) : (calidad === 0 ? 3 : 2)), 'solido', { detalle: true });
    if (esVias) { const v = viasReal(pf, K, calidad); solidas.push(...v.solidas); pastos.push(...v.pastos); }
    if (pf.ruta.piso !== 'vereda') solidas.push(...murosReal(pf, K));
    if (pf.ruta.piso === 'vereda') { solidas.push(...escalonesReal(pf)); solidas.push(...puenteReal(pf)); }
    vegetacionReal(pf, B, K * (esVias ? 1.2 : 0.17), 5, inst, { matorral1: cuotas[k][0], matorral2: cuotas[k][1], roca: cuotas[k][2] }, nuevo.vetos);
  }
  solidas.push(...nuevo.solidas);
  if (calidad > 0) arbolesCanonReal(calidad === 1 ? 110 : 150, B);
  solidas.push(...B.tronco.todo(), ...B.rocas.todo());
  hojas.push(...B.hojas.todo(), ...nuevo.doble); pastos.push(...B.pasto.todo());
  add(agruparR(solidas));
  add(agruparR(hojas), 'solido', { doble: true });
  add(agruparR(pastos), 'solido', { doble: true });
  // las piezas procedurales de lo que también existe como modelo CC0: la escena las esconde cuando llega el modelo y dibuja las instancias
  for (const tipo of ['tambo', 'roca']) add(agruparR(inst.reemp[tipo].todo()), 'solido', { reemplazo: tipo });
  for (const tipo of ['matorral1', 'matorral2']) add(agruparR(inst.reemp[tipo].todo()), 'solido', { doble: true, reemplazo: tipo });
  return { piezas, perfiles: PERFILES, instancias: inst.lista };
}

// ------------------------------------------------------------------------------------- escenario nuevo: puestos, barandales, malla, descansos y tambos
// Todo con código y con los materiales nuevos (LONA, LAMINA, MADERA, MALLA, OXIDO, METAL). Nada flota (todo se apoya en `alturaMundo`) ni
// toca la franja de ±2,4 m de las rutas. Los tambos van como `instancias` (para el modelo CC0) y como pieza procedural de reemplazo.
const SUBE = [0, 1, 0];
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const difAng = (a, b) => ((a - b + 540) % 360) - 180;
/** Alto (m) de cada modelo CC0 del manifiesto: la escala `e` de una instancia lo multiplica. */
export const INST_ALTO = Object.freeze({ tambo: 0.9, matorral1: 1.2, matorral2: 1.0, roca: 0.8 });
/** Cuántas instancias por calidad (0, 1, 2) y por ruta (empedrado, vías, río): [matorral1, matorral2, roca]. Con los tambos de los descansos
 *  suman 12 / 25 / 34 (el presupuesto es 15 en calidad 0 y 37 en calidad 2). */
const CUOTAS_INST = [
  [[1, 1, 1], [1, 1, 1], [1, 0, 1]],
  [[2, 2, 2], [2, 2, 2], [1, 1, 2]],
  [[3, 3, 3], [3, 3, 3], [2, 2, 3]],
];
const crearInst = () => ({
  lista: { tambo: [], matorral1: [], matorral2: [], roca: [] }, todos: [],
  reemp: { tambo: new Constructor(), matorral1: new Constructor(), matorral2: new Constructor(), roca: new Constructor() },
});

/** Punto de la ruta en `s` (también pasado el final, donde sigue derecha) con sus ejes horizontales: derecha R y adelante F. */
function puntoRuta(pf, s) {
  const q = puntoExtendido(pf, s, {}), h = q.rumbo * RAD;
  return { x: q.x, y: q.y, z: q.z, rumbo: q.rumbo, R: [Math.cos(h), 0, Math.sin(h)], F: [Math.sin(h), 0, -Math.cos(h)] };
}
/** Altura de la franja de la ruta a `u` metros del centro (entre la cuneta, a 2,4 m, y el talud, a 3,2 m, se interpolan como en la malla). */
function sueloRuta(m, u) {
  const au = Math.abs(u), x = m.x + m.R[0] * u, z = m.z + m.R[2] * u;
  if (au >= 3.2) return m.y + talud(au, x, z);
  const t = lim((au - 2.4) / 0.8, 0, 1);
  return m.y + 0.18 * (1 - t) + talud(3.2, x, z) * t;
}
/** Lado de la caída (+1 derecha, −1 izquierda) en `s`: el que tiene el relieve real más bajo a 14 y 20 m. */
function ladoCaida(pf, s) {
  const m = puntoRuta(pf, s);
  let suma = 0;
  for (const u of [14, 20]) for (const lado of [1, -1]) suma += lado * alturaCanon(m.x + m.R[0] * u * lado, m.z + m.R[2] * u * lado);
  return suma < 0 ? 1 : -1;
}
/** ¿A `s` y de ese lado no hay muro bajo? (los muros del Empedrado salen donde el mismo ruido pasa de 0,55; aquí se pide un margen). */
const sinMuro = (pf, s, lado) => ruido(s / 18 + lado * 7, pf.largo) < 0.48;
const lejosDeRutas = (x, z, d = 2.7) => PERFILES.every((p) => cercano(p, x, z, 3).d >= d);

/**
 * Caja plana con sus caras (sin la de abajo salvo `abajo`) en el marco derecho (ex, ey, ez), de largo L (ex), alto H (ey) y ancho W (ez), centrada
 * en c. Normales duras. La oclusión sube desde `aoA` en `suelo` hasta 1 a `aoAlto` m más arriba (y `aoAbajo` multiplica la cara de abajo).
 */
function cajaR(B, c, ex, ey, ez, L, H, W, col, mat, o = {}) {
  const h = [L / 2, H / 2, W / 2], E = [ex, ey, ez], { aoA = 0.62, aoAlto = 0.7, abajo = false, col2 = col, aoAbajo = 1, aoTodo = 1 } = o;
  let y0 = Infinity, y1 = -Infinity;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const y = c[1] + ex[1] * sx * h[0] + ey[1] * sy * h[1] + ez[1] * sz * h[2];
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  const suelo = o.suelo ?? y0;
  for (let a = 0; a < 3; a++) for (const sg of [1, -1]) {
    if (a === 1 && sg < 0 && !abajo) continue;
    const t1 = E[(a + 1) % 3], t2 = E[(a + 2) % 3], n = V3.mul(E[a], sg);
    const [u, v, hu, hv] = sg > 0 ? [t1, t2, h[(a + 1) % 3], h[(a + 2) % 3]] : [t2, t1, h[(a + 2) % 3], h[(a + 1) % 3]];
    const ce = V3.sum(c, V3.mul(E[a], sg * h[a])), ids = [];
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = V3.sum(ce, V3.sum(V3.mul(u, su * hu), V3.mul(v, sv * hv)));
      const ao = lim(aoA + (1 - aoA) * (p[1] - suelo) / aoAlto, aoA, 1) * (a === 1 && sg < 0 ? aoAbajo : 1) * aoTodo;
      ids.push(B.v(p[0], p[1], p[2], n[0], n[1], n[2], mez(col, col2, lim((p[1] - y0) / Math.max(1e-4, y1 - y0), 0, 1)), mat, ao));
    }
    B.q(ids[0], ids[1], ids[2], ids[3]);
  }
}
/** Poste vertical cuadrado de `y0` a `y1` en (x, z). */
const posteR = (B, x, y0, y1, z, g, col, mat, o = {}) => cajaR(B, [x, (y0 + y1) / 2, z], [1, 0, 0], SUBE, [0, 0, 1], g, y1 - y0, g, col, mat, { suelo: y0 + 0.2, ...o });
/** Barra entre dos puntos (travesaño, riel): sección g × g2, la cara «arriba» mira hacia +y. */
function barraR(B, a, b, g, g2, col, mat, o = {}) {
  const d = resta(b, a), L = Math.hypot(d[0], d[1], d[2]);
  if (L < 1e-4) return;
  const ex = V3.mul(d, 1 / L), ey0 = resta(SUBE, V3.mul(ex, ex[1])), l = Math.hypot(ey0[0], ey0[1], ey0[2]);
  const ey = l > 1e-4 ? V3.mul(ey0, 1 / l) : [1, 0, 0];
  cajaR(B, V3.mul(V3.sum(a, b), 0.5), ex, ey, V3.cruz(ex, ey), L, g, g2, col, mat, o);
}

/**
 * Lona tensada entre cuatro esquinas (P00, P10 a lo largo de s; P01, P11 a lo largo de t) con una panza al centro (`sag` m) y un poco de arruga.
 * Lleva dos pieles (arriba y abajo, la de abajo más oscura) para verse desde los dos lados con el renderer de una cara.
 */
function lonaR(B, P00, P10, P11, P01, col, { n = 4, sag = 0.08, rnd, aoArriba = 0.95, aoAbajo = 0.5 } = {}) {
  const v0 = B.n, i0 = B.idx.length, N = n + 1;
  const nrm = V3.cruz(resta(P10, P00), resta(P01, P00)), arriba = nrm[1] >= 0;
  const punto = (s, t) => {
    const a = V3.sum(V3.mul(P00, 1 - s), V3.mul(P10, s)), b = V3.sum(V3.mul(P01, 1 - s), V3.mul(P11, s)), p = V3.sum(V3.mul(a, 1 - t), V3.mul(b, t));
    p[1] += -sag * 16 * s * (1 - s) * t * (1 - t) + (ruido(p[0] * 3.1, p[2] * 2.7) - 0.5) * 0.03;
    return p;
  };
  for (const piel of [0, 1]) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const p = punto(i / n, j / n), c = mez(col, [0.05, 0.05, 0.04], piel ? 0.28 : 0), r = rnd ? (rnd() - 0.5) * 0.06 : 0;
      B.v(p[0], p[1] - (piel ? 0.012 : 0), p[2], 0, piel ? -1 : 1, 0, [c[0] + r, c[1] + r, c[2] + r], MAT.LONA, piel ? aoAbajo : aoArriba);
    }
    const base = v0 + piel * N * N;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = base + j * N + i, b = a + 1, c = a + N + 1, d = a + N;
      if (arriba !== !!piel) B.q(a, b, c, d); else B.q(a, d, c, b);
    }
  }
  B.suavizar(v0, i0);
}

/** Tambo procedural (el que se ve mientras no llega el modelo CC0): cuerpo de lámina pintada con tres aros, en (x, y, z), `e` veces de 0,9 m. */
function tamboProc(B, x, y, z, e, k) {
  const r = 0.29 * e, h = INST_ALTO.tambo * e, pintura = ['#35566e', '#8a3b2c', '#3f5a43', '#6b6a55'][k % 4];
  const col = mez(pintura, '#6e4632', 0.18), oscuro = mez(pintura, '#1e1b17', 0.45);
  tubo(B, [[x, y - 0.03, z], [x, y + h, z]], r, 10, { col, mat: MAT.METAL, ao: (t) => 0.55 + 0.45 * Math.min(1, t * 2.4), tapaFin: true });
  for (const f of [0.12, 0.5, 0.88]) tubo(B, [[x, y + h * f - 0.022 * e, z], [x, y + h * f + 0.022 * e, z]], r * 1.045, 10, { col: oscuro, mat: MAT.METAL, ao: 0.8 });
}
/** Pone un tambo: instancia para el modelo CC0 más su pieza procedural en el mismo lugar (o, en el plan B, solo la procedural en `B`). */
function ponerTambo(B, inst, x, y, z, e, k) {
  const ry = ruido(x * 3.3, z * 2.9) * TAU;
  if (inst) { inst.lista.tambo.push({ x, y, z, ry, e }); tamboProc(inst.reemp.tambo, x, y, z, e, k); inst.reemp.tambo.punto(); }
  else { tamboProc(B, x, y, z, e, k); B.punto(); }
}

// ---- los puestos de la cima de Las Vías
/** Dónde van: [s, u] (u + a la derecha de la vía). Cerca de la cima (y ≈ 0), a 6-7 m del centro (la franja del camino es de ±2,4 m). */
const PUESTOS_VIAS = [[339.5, 6.3], [345, -6.4], [349.5, 7.2]];
/** Un puesto rústico: cubierta de tablas sobre pilotes, postes, techo de lámina con lona amarilla, paredes de lámina y mostrador. `fa`: hacia dónde mira. */
function puestoLona(B, cx, cz, fa, rnd) {
  const ez = V3.norm([fa[0], 0, fa[2]]), ex = V3.norm(V3.cruz(SUBE, ez));
  const en = (lx, y, lz) => [cx + ex[0] * lx + ez[0] * lz, y, cz + ex[2] * lx + ez[2] * lz];
  const sue = (lx, lz) => { const p = en(lx, 0, lz); return alturaMundo(p[0], p[2]); };
  const W = 2.6, D = 1.8, mad = (a = '#6e5238', b = '#8a6a46') => mez(a, b, rnd());
  let gMax = -1e9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) gMax = Math.max(gMax, sue(sx * W / 2, sz * D / 2));
  const yD = gMax + 0.14, roofY = (lz) => yD + 2.12 - 0.22 * lz;
  const caja = (lx, y, lz, L, H, Wd, col, mat, o) => cajaR(B, en(lx, y, lz), ex, SUBE, ez, L, H, Wd, col, mat, o);
  caja(0, yD - 0.04, 0, W + 0.2, 0.08, D + 0.2, mad(), MAT.MADERA, { suelo: yD - 0.3, abajo: true, aoA: 0.5 });                       // cubierta de tablas
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                                                                  // pilotes hasta el suelo
    const lx = sx * (W / 2 - 0.05), lz = sz * (D / 2 - 0.05), g = sue(lx, lz) - 0.2;
    caja(lx, (g + yD - 0.08) / 2, lz, 0.1, yD - 0.08 - g, 0.1, mad('#5e4630', '#76593b'), MAT.MADERA, { suelo: g + 0.2 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {                                                                                  // postes del techo
    const lz = sz * 0.76, top = roofY(lz) - 0.01;
    caja(sx * 1.22, (yD + top) / 2, lz, 0.09, top - yD, 0.09, mad(), MAT.MADERA, { suelo: yD, aoAlto: 1.2 });
  }
  const eyT = V3.norm(V3.sum(SUBE, V3.mul(ez, 0.22))), ezT = V3.cruz(ex, eyT);                                                             // techo de lámina, más bajo al frente
  cajaR(B, en(0, roofY(0) + 0.035, -0.02), ex, eyT, ezT, 3.0, 0.035, 2.3, mez(mez('#9aa0a2', '#8d6a4c', rnd() * 0.7), '#6e4632', 0.1), MAT.LAMINA, { suelo: yD + 1, aoA: 0.9, abajo: true, aoAbajo: 0.5 });
  const lamina = () => mez(['#8f9598', '#6f8a8c', '#9b7155', '#a39d8e'][Math.floor(rnd() * 4)], '#6e4632', rnd() * 0.25);
  for (const sx of [-1, 1]) caja(sx * 0.65, yD + 0.12 + 0.75, -0.86, 1.3, 1.5, 0.03, lamina(), MAT.LAMINA, { suelo: yD, aoA: 0.5, aoAlto: 1.6 });   // pared del fondo
  const lado = rnd() < 0.5 ? -1 : 1;
  caja(lado * 1.3, yD + 0.12 + 0.68, -0.05, 0.03, 1.36, 1.55, lamina(), MAT.LAMINA, { suelo: yD, aoA: 0.5, aoAlto: 1.6 });                     // pared de un lado
  caja(0, yD + 0.43, 0.62, 2.35, 0.86, 0.5, mad('#765a3c', '#5e4630'), MAT.MADERA, { suelo: yD, aoA: 0.55, aoAlto: 0.9 });                     // mostrador
  caja(0, yD + 0.885, 0.62, 2.5, 0.05, 0.64, mad('#8a6a46', '#9a7a52'), MAT.MADERA, { suelo: yD + 0.7, aoA: 0.85, abajo: true });
  for (let k = 0; k < 3; k++) {                                                                                                         // cajones de fruta sobre el mostrador
    const t = 0.3 + rnd() * 0.12, lx = -0.9 + k * 0.85 + (rnd() - 0.5) * 0.2;
    caja(lx, yD + 0.91 + t / 2, 0.6 + (rnd() - 0.5) * 0.1, t + 0.06, t, t, mad('#a98456', '#8e6c42'), MAT.MADERA, { suelo: yD + 0.9, aoA: 0.7, aoAlto: 0.4 });
  }
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) caja(sx * 0.75, yD + 0.22 + k * 0.4, -0.56, 0.5, 0.4, 0.45, mad('#9a7a50', '#7e6038'), MAT.MADERA, { suelo: yD, aoA: 0.5, aoAlto: 0.8 });   // cajones al fondo
  // lona amarilla: del fondo del techo hasta el toldo que sobresale al frente
  const yL = (lz) => roofY(lz) + 0.08 - 0.09 * Math.max(0, lz - 1.1), amarilla = mez('#d9a514', '#c68f0d', rnd() * 0.5);
  lonaR(B, en(-1.6, yL(-0.55), -0.55), en(1.6, yL(-0.55), -0.55), en(1.6, yL(1.5), 1.5), en(-1.6, yL(1.5), 1.5), amarilla, { n: 4, sag: 0.07, rnd });
  const yE = yL(1.5);
  lonaR(B, en(-1.6, yE, 1.5), en(1.6, yE, 1.5), en(1.6, yE - 0.3, 1.5), en(-1.6, yE - 0.3, 1.5), mez(amarilla, '#9a6a08', 0.25), { n: 3, sag: 0, rnd, aoArriba: 0.85 });   // vuelo
  for (const sx of [-1, 1]) { const lx = sx * 1.45, g = sue(lx, 1.42) - 0.15; caja(lx, (g + yE - 0.04) / 2, 1.42, 0.06, yE - 0.04 - g, 0.06, mad('#5e4630', '#76593b'), MAT.MADERA, { suelo: g + 0.15 }); }   // pies del toldo
}

// ---- las zonas de descanso del Camino Empedrado
/** Lugares llanos del lado del monte (el contrario a la caída), en rectas, lejos de otras piernas del zigzag: [{ s, x, z }]. */
function sitiosDescanso(pf) {
  const out = [];
  for (let s = 120; s < pf.largo - 40; s += 4) {
    if (out.length && s - out[out.length - 1].s < 130) continue;
    if (Math.abs(difAng(puntoRuta(pf, s - 8).rumbo, puntoRuta(pf, s + 8).rumbo)) > 3) continue;
    const m = puntoRuta(pf, s), lado = -ladoCaida(pf, s), u = lado * 5.6, cx = m.x + m.R[0] * u, cz = m.z + m.R[2] * u, g0 = alturaMundo(cx, cz);
    let bien = true;
    for (const [dx, dz] of [[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2], [1.6, 1.6], [-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6]]) {
      const x = cx + dx, z = cz + dz, c = cercano(pf, x, z, 3);
      if (Math.abs(alturaMundo(x, z) - g0) > 1.5 || Math.abs(c.i - s) > 14 || !lejosDeRutas(x, z, 3.0)) { bien = false; break; }
    }
    if (bien) out.push({ s, x: cx, z: cz });
  }
  return out;
}
/** Un descanso: cuatro postes, lona oscura, una mesa de tabla sobre dos tambos y (con `asiento`) un tercero de banco. El marco sigue la curva de nivel. */
function descanso(B, inst, sitio, asiento, rnd, k0) {
  const { x: cx, z: cz } = sitio, h = (x, z) => alturaMundo(x, z);
  const gx = (h(cx + 1.5, cz) - h(cx - 1.5, cz)) / 3, gz = (h(cx, cz + 1.5) - h(cx, cz - 1.5)) / 3, l = Math.hypot(gx, gz);
  const ez = l > 0.02 ? V3.norm([-gx, 0, -gz]) : [1, 0, 0], ex = V3.norm(V3.cruz(SUBE, ez));
  const en = (lx, y, lz) => [cx + ex[0] * lx + ez[0] * lz, y, cz + ex[2] * lx + ez[2] * lz];
  const sue = (lx, lz) => { const p = en(lx, 0, lz); return h(p[0], p[2]); };
  const mad = () => mez('#6e5238', '#8a6a46', rnd());
  const caja = (lx, y, lz, L, H, Wd, col, mat, o) => cajaR(B, en(lx, y, lz), ex, SUBE, ez, L, H, Wd, col, mat, o);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const lx = sx * 1.45, lz = sz * 1.1, g = sue(lx, lz);
    caja(lx, (g - 0.2 + g + 2.25) / 2, lz, 0.1, 2.45, 0.1, mad(), MAT.MADERA, { suelo: g, aoAlto: 1.4 });
  }
  const P = (sx, sz) => { const lx = sx * 1.62, lz = sz * 1.28; return en(lx, sue(lx, lz) + 2.3, lz); };
  lonaR(B, P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), mez('#2f3437', '#3a4144', rnd()), { n: 4, sag: 0.1, rnd, aoAbajo: 0.45 });
  // mesa: la tabla descansa justo sobre dos tambos (cada uno se escala para llegar a la misma altura aunque el suelo no sea parejo)
  const tx = [-0.55, 0.55], lzM = -0.15, gs = tx.map((lx) => sue(lx, lzM)), yT = Math.max(...gs) + INST_ALTO.tambo * 0.95;
  tx.forEach((lx, i) => { const p = en(lx, 0, lzM); ponerTambo(B, inst, p[0], gs[i], p[2], (yT - gs[i]) / INST_ALTO.tambo, k0 + i); });
  caja(0, yT + 0.025, lzM, 1.6, 0.05, 0.56, mad(), MAT.MADERA, { suelo: yT - 0.1, aoA: 0.8, abajo: true });
  if (asiento) { const p = en(-0.1, 0, 0.8); ponerTambo(B, inst, p[0], h(p[0], p[2]), p[2], 0.55, k0 + 2); }
  const lc = -1.1, gc = sue(lc, -0.75);
  caja(lc, gc + 0.19, -0.75, 0.42, 0.38, 0.42, mad(), MAT.MADERA, { suelo: gc, aoA: 0.5 });                                              // un cajón a un lado
  caja(lc + 0.05, gc + 0.57, -0.72, 0.36, 0.36, 0.36, mad(), MAT.MADERA, { suelo: gc + 0.2, aoA: 0.75 });
}

// ---- barandales oxidados y malla ciclónica del lado de la caída
/** Barandales por tramos (postes cada bahía y dos tubos) del lado de la caída, donde no hay muro, en los trozos que marca el ruido. */
function barandales(B, pf, calidad, reserva, rnd) {
  const bahia = calidad === 0 ? 3 : 2.2, U = 2.85;
  let previo = 0;
  const poste = (m, lado) => { const u = lado * U, x = m.x + m.R[0] * u, z = m.z + m.R[2] * u, g = sueloRuta(m, u); return { x, z, g }; };
  for (let s = 6; s + bahia < pf.largo - 8; s += bahia) {
    const sc = s + bahia / 2, lado = ladoCaida(pf, sc);
    const ok = ruido(sc / 30 + 9.1, 3.3) > 0.58 && !reserva.some((r) => sc > r[0] && sc < r[1]) && [-0.8, 0.5, bahia - 0.5, bahia + 0.8].every((d) => sinMuro(pf, s + d, lado));
    const a = ok && poste(puntoRuta(pf, s), lado), b = ok && poste(puntoRuta(pf, s + bahia), lado);
    if (!ok || !lejosDeRutas(a.x, a.z) || !lejosDeRutas(b.x, b.z)) { previo = 0; continue; }
    const oxi = () => mez(mez('#5b3d2d', '#8c5a3e', rnd()), '#4f3224', rnd() * 0.4);
    for (const p of previo === lado ? [b] : [a, b]) posteR(B, p.x, p.g - 0.2, p.g + 0.95, p.z, 0.07, oxi(), MAT.OXIDO);
    for (const alto of [0.92, 0.48]) barraR(B, [a.x, a.g + alto, a.z], [b.x, b.g + alto, b.z], 0.045, 0.045, oxi(), MAT.OXIDO, { suelo: Math.min(a.g, b.g) + 0.2, aoA: 0.8 });
    B.punto();
    previo = lado;
  }
}
/** Dónde va la malla: la primera recta con 13 m del lado de la caída y sin muro. */
function sitioMalla(pf, bahias) {
  const largo = bahias * 2.2;
  for (let s = 90; s < pf.largo - largo - 20; s += 2) {
    const lado = ladoCaida(pf, s + largo / 2);
    if (ladoCaida(pf, s) !== lado || ladoCaida(pf, s + largo) !== lado) continue;
    if (Math.abs(difAng(puntoRuta(pf, s).rumbo, puntoRuta(pf, s + largo).rumbo)) > 4) continue;
    let bien = true;
    for (let d = -1; d <= largo + 1 && bien; d += 2) {
      const m = puntoRuta(pf, s + d);
      bien = sinMuro(pf, s + d, lado) && lejosDeRutas(m.x + m.R[0] * 3 * lado, m.z + m.R[2] * 3 * lado, 2.9);
    }
    if (bien) return { s0: s, s1: s + largo, lado, bahias };
  }
  return null;
}
/** Malla ciclónica de 2 m: postes y tubo de arriba en `B` (METAL); los rombos, en `Bd` como tarjetas de MALLA (uv 0..1 por celda). Sin `Bd` (plan B): postes y dos travesaños. */
function mallaCiclonica(B, Bd, pf, sitio, calidad, rnd) {
  const { s0, lado, bahias } = sitio, bahia = 2.2, U = 3.0, alto = 2.0, nc = calidad === 0 ? 6 : 8, nr = calidad === 0 ? 6 : 7;
  const galv = () => mez('#8d9296', '#6f757a', rnd() * 0.6);
  const pos = (s) => { const m = puntoRuta(pf, s), u = lado * U; return { x: m.x + m.R[0] * u, z: m.z + m.R[2] * u, g: sueloRuta(m, u), R: m.R }; };
  for (let b = 0; b <= bahias; b++) { const p = pos(s0 + b * bahia); posteR(B, p.x, p.g - 0.2, p.g + alto + 0.15, p.z, 0.07, galv(), MAT.METAL, { aoAlto: 1.2 }); B.punto(); }
  const rieles = Bd ? [alto + 0.1] : [alto + 0.1, alto * 0.5, 0.12];
  for (let b = 0; b < bahias; b++) {
    const p0 = pos(s0 + b * bahia), p1 = pos(s0 + (b + 1) * bahia);
    for (const y of rieles) barraR(B, [p0.x, p0.g + y, p0.z], [p1.x, p1.g + y, p1.z], 0.05, 0.05, galv(), MAT.METAL, { suelo: Math.min(p0.g, p1.g) + 0.2 });
  }
  if (!Bd) return;
  Bd.conUv = true;
  const nx = [-lado * pos(s0).R[0], 0, -lado * pos(s0).R[2]], total = bahias * nc;
  for (let i = 0; i < total; i++) {
    const a = pos(s0 + (i / nc) * bahia), c = pos(s0 + ((i + 1) / nc) * bahia);
    for (let k = 0; k < nr; k++) {
      const f0 = k / nr, f1 = (k + 1) / nr, col = mez('#9aa0a4', '#7c8286', rnd() * 0.5), ao0 = 0.75 + 0.25 * f0, ao1 = 0.75 + 0.25 * f1;
      const q = (p, f, ao, u, w) => Bd.v(p.x, p.g + 0.05 + (alto - 0.05) * f, p.z, nx[0], 0, nx[2], col, MAT.MALLA, ao, u, w);
      const v00 = q(a, f0, ao0, 0, 0), v10 = q(c, f0, ao0, 1, 0), v11 = q(c, f1, ao1, 1, 1), v01 = q(a, f1, ao1, 0, 1);
      if (lado > 0) Bd.q(v00, v01, v11, v10); else Bd.q(v00, v10, v11, v01);
    }
    Bd.punto();
  }
}

/**
 * Todo lo nuevo del escenario: { solidas: [mallas], doble: [mallas de malla ciclónica], vetos: [[x, z]] (puestos y descansos: la vegetación no se mete ahí) }. `inst` (el motor realista) recoge los tambos como
 * instancias con su pieza de reemplazo; sin él (plan B) los tambos y la malla (solo postes y travesaños) van en las mallas sólidas.
 */
function escenarioNuevo(calidad, realista, inst) {
  const Bs = new Constructor(), Bd = realista ? new Constructor() : null, rnd = azar(77), vetos = [];
  const pv = PERFILES.find((p) => p.ruta.piso === 'vias'), pe = PERFILES.find((p) => p.ruta.piso === 'empedrado');
  for (const [s, u] of calidad === 0 ? PUESTOS_VIAS.slice(0, 2) : PUESTOS_VIAS) {
    const m = puntoRuta(pv, s), x = m.x + m.R[0] * u, z = m.z + m.R[2] * u, lado = Math.sign(u);
    puestoLona(Bs, x, z, [-lado * m.R[0], 0, -lado * m.R[2]], rnd);
    Bs.punto(); vetos.push([x, z]);
  }
  const sitios = sitiosDescanso(pe), elegidos = calidad === 0 ? sitios.slice(0, 2) : sitios.slice(0, 3);
  elegidos.forEach((si, i) => { descanso(Bs, inst, si, calidad > 0, rnd, i * 3); Bs.punto(); vetos.push([si.x, si.z]); });
  const malla = sitioMalla(pe, calidad === 0 ? 5 : 6);
  if (malla) mallaCiclonica(Bs, Bd, pe, malla, calidad, rnd);
  barandales(Bs, pe, calidad, malla ? [[malla.s0 - 3, malla.s1 + 3]] : [], rnd);
  return { solidas: Bs.todo(), doble: Bd ? Bd.todo() : [], vetos };
}
/** La malla sin materiales extra (plan B: el renderer viejo solo entiende pos, nor, col e idx). */
const sinExtras = (m) => ({ pos: m.pos, nor: m.nor, col: m.col, idx: m.idx });

// ------------------------------------------------------------------------------------- la excursionista
// Vive en personaje.js (cuerpo por partes, pose al caminar, escalar y descansar, y las manos de la primera persona); aquí solo se reexporta.
export { ESTATURA, excursionista, pose } from './personaje.js';

// ------------------------------------------------------------------------------------- todo junto
/**
 * Arma el mundo completo: { piezas: [{ malla, programa, detalle?, doble?, reemplazo? }], perfiles, instancias }. `calidad` 0 (teléfono modesto) quita los árboles lejanos y baja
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
    if (pf.ruta.piso === 'vias') add(vias(pf, calidad));
    if (pf.ruta.piso !== 'vereda') add(muros(pf));
    if (pf.ruta.piso === 'vereda') { add(escalones(pf)); add(puente(pf)); }
    add(vegetacion(pf));
  }
  if (calidad > 0) add(arbolesCanon(calidad === 1 ? 220 : 320));
  // lo nuevo (puestos, descansos con tambos, barandales y postes de la malla), sin materiales: el renderer viejo no los entiende ni dibuja instancias
  add(escenarioNuevo(calidad, false, null).solidas.map(sinExtras));
  return { piezas, perfiles: PERFILES, instancias: { tambo: [], matorral1: [], matorral2: [], roca: [] } };
}

/** Para las pruebas: la franja y las piezas de Las Vías del motor realista, y el corte de la vía. */
export { viasReal, franjaReal, corteReal };
