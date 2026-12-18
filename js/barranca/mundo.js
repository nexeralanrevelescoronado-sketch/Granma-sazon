// Barranca de Huentitán: el mundo 3D hecho con código (ilustración, no foto ni modelo de nadie). Mallas puras, sin DOM ni WebGL:
// se prueban en Node. Lo dibuja `escena.js` con el renderer del Camino (js/camino/render.js).
//
// El cañón corre de oeste a este con el río al fondo; las tres rutas (ruta.js) bajan por la pared sur. Cerca de cada ruta el
// terreno sigue el perfil de la ruta (una zanja con taludes a los lados, como un corte en la ladera) y lejos sigue la forma del
// cañón: paredes en escalones de roca rojiza, pasto seco, árboles de ramas torcidas y montañas azuladas al fondo.
// Todo lo que se repite (durmientes, rodillos, piedras, árboles) se une en pocas mallas: una llamada de dibujo por grupo.
import { m4 } from '../camino/mates.js';
import { color, caja, cilindro, esfera, montana, unir, transformar } from '../camino/mallas.js';
import { frondoso, matorral } from '../camino/arboles.js';
import { RUTAS, perfil, cercano } from './ruta.js';

const RAD = Math.PI / 180, TAU = Math.PI * 2;
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const suave = (x, a, b) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mez = color.mezclar;

// ------------------------------------------------------------------------------------- el cañón
export const RIO = Object.freeze({ y: -133, ancho: 34, z0: -230, onda: 22, largoOnda: 240, x0: 218 });
export const CANON = Object.freeze({ hondo: 137, mitad: 330, escalon: 17 });
/** Dónde corre el río (z del centro) a la altura de x. */
export const rioZ = (x) => RIO.z0 + RIO.onda * Math.sin((x - RIO.x0) / RIO.largoOnda);

/** Azar repetible. */
export function azar(semilla) {
  let a = (Math.round(Number.isFinite(semilla) ? semilla : 1) * 2654435761) >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const hash2 = (i, j) => { let h = (i * 374761393 + j * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Ruido de valor suave (0..1). */
export function ruido(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(i, j), b = hash2(i + 1, j), c = hash2(i, j + 1), d = hash2(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, z) => ruido(x, z) * 0.55 + ruido(x * 2.1 + 17, z * 2.1 - 9) * 0.3 + ruido(x * 4.3 - 5, z * 4.3 + 3) * 0.15;

/** Altura del cañón sin las rutas: paredes en escalones (las capas de roca) y un poco de ruido. */
export function alturaCanon(x, z) {
  const dz = Math.abs(z - rioZ(x)), t = lim(dz / CANON.mitad, 0, 1);
  let h = -CANON.hondo * Math.pow(1 - t, 1.35);
  // escalones: cada `escalon` metros la pared se aplana un poco (cornisas) y luego cae
  const q = h / CANON.escalon, piso = Math.floor(q), f = q - piso;
  h = (piso + suave(f, 0.25, 0.75) * 0.75 + f * 0.25) * CANON.escalon;
  const n = fbm(x / 90, z / 90) - 0.5;
  h += n * (t < 1 ? 9 : 16) + (t >= 1 ? (dz - CANON.mitad) * 0.02 : 0);
  if (dz < RIO.ancho * 0.7) h = Math.min(h, RIO.y - 4 + dz * 0.06); // el cauce queda debajo del agua
  return h;
}

/** El talud a un lado del camino: cuánto sube el terreno a `d` metros del centro (con un poco de ruido). */
export function talud(d, x = 0, z = 0) {
  const e = Math.max(0, d - 2.4);
  return e * 0.36 + e * e * 0.022 + (e > 0 ? (fbm(x / 7, z / 7) - 0.5) * Math.min(1, e / 4) * 1.6 : 0);
}

const PERFILES = RUTAS.map((r) => perfil(r));
export const perfiles = () => PERFILES;

/** Altura del mundo en (x, z): cerca de una ruta manda su perfil (con el talud), lejos manda el cañón. */
export function alturaMundo(x, z, hundir = 0) {
  let mejor = null, pfMejor = null;
  for (const pf of PERFILES) { const c = cercano(pf, x, z, 6); if (!mejor || c.d < mejor.d) { mejor = c; pfMejor = pf; } }
  const canon = alturaCanon(x, z);
  const cerca = mejor.y + talud(mejor.d, x, z);
  const w = suave(mejor.d, 26, 110);
  let h = cerca + (canon - cerca) * w;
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
  const n = fbm(x / 23, z / 23), capa = Math.floor((y + 300) / 9) % 4;
  const roca = mez(C.roca[capa], C.roca[(capa + 1) % 4], n);
  const pasto = mez(C.pasto, C.pastoVerde, lim(n * 1.4 - 0.2 + (y < -95 ? 0.35 : 0), 0, 1));
  const k = suave(ny, 0.62, 0.84);                    // empinado = roca; tendido = pasto
  let c = mez(roca, pasto, k);
  if (y < RIO.y + 6) c = mez(c, C.verdeRio, 0.5);
  return mez(c, [n, n, n], 0.06);
}

/**
 * Terreno del cañón en una cuadrícula (lado `lado` m, celdas de `celda` m) centrada en (cx, cz). Cerca de las rutas se hunde un poco
 * para que la franja detallada de cada ruta quede encima sin asomarse.
 */
export function terreno({ cx = 40, cz = -60, lado = 1400, celda = 10 } = {}) {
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
export function rio({ desde = -900, hasta = 1000, paso = 20 } = {}) {
  const pos = [], col = [], idx = [];
  let k = 0;
  for (let x = desde; x <= hasta; x += paso) {
    const z = rioZ(x), dz = (rioZ(x + 1) - rioZ(x - 1)) / 2, l = Math.hypot(1, dz), nx = -dz / l, nz = 1 / l, w = RIO.ancho / 2;
    pos.push(x + nx * w, RIO.y, z + nz * w, x - nx * w, RIO.y, z - nz * w);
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
export function franja(pf, { paso = 1 } = {}) {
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
    const x = -620 + rnd() * 1300, z = -720 + rnd() * 1300;
    let lejos = true;
    for (const pf of PERFILES) if (cercano(pf, x, z, 8).d < 24) { lejos = false; break; }
    if (!lejos) continue;
    const y = alturaMundo(x, z), yx = alturaMundo(x + 3, z), yz = alturaMundo(x, z + 3);
    if (Math.hypot(yx - y, yz - y) / 3 > 0.9 || y < RIO.y + 2) continue; // en la roca casi vertical o en el agua no
    partes.push(pon(frondoso(5 + rnd() * 6, { detalle: 0, semilla: intentos, verdes: secos[puestos % 3], ancho: 1.3 }), x, y - 0.3, z, { ry: rnd() * TAU }));
    puestos++;
  }
  return agrupar(partes);
}

/** Un puente colgante al final de la vereda del río (ilustración). */
export function puente(pf) {
  const q = pf.puntoEn(pf.largo, {}), zc = rioZ(q.x), partes = [];
  const largo = RIO.ancho + 24, x = q.x, z0 = zc - largo / 2, y = RIO.y + 6;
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

// ------------------------------------------------------------------------------------- la excursionista (ilustración)
export const ESTATURA = 1.72;
/** Partes del personaje con su pivote: cada una se mueve con su propia matriz (piernas y brazos se balancean). */
export function excursionista() {
  const piel = '#b57d5c', pantalon = '#4c4e3b', camisa = '#58664f', mochila = '#6a6942', botas = '#3a2e25', pelo = '#2a221d';
  const desde = (m, dy) => transformar(m, m4.componer({ t: [0, dy, 0] }));
  const pierna = unir([desde(caja(0.15, 0.82, 0.17, pantalon), -0.82), pon(caja(0.17, 0.12, 0.26, botas), 0, -0.9, -0.04)]);
  const brazo = unir([desde(caja(0.11, 0.36, 0.12, camisa), -0.36), desde(caja(0.095, 0.28, 0.1, piel), -0.66), pon(esfera(0.06, 3, 6, piel), 0, -0.7, 0)]);
  const torso = unir([
    pon(caja(0.42, 0.62, 0.24, camisa), 0, 0.88, 0),
    pon(caja(0.36, 0.08, 0.22, '#3e3a2e'), 0, 0.86, 0),                      // el cinturón
    pon(caja(0.08, 0.6, 0.03, '#3b3a2a'), -0.12, 0.92, -0.125), pon(caja(0.08, 0.6, 0.03, '#3b3a2a'), 0.12, 0.92, -0.125), // tirantes de la mochila
    pon(caja(0.38, 0.54, 0.24, mochila), 0, 0.94, 0.24),                     // la mochila, en la espalda
    pon(caja(0.3, 0.2, 0.05, color.oscurecer(mochila, 0.15)), 0, 1.0, 0.375),  // su bolsa de enfrente
    pon(cilindro(0.08, 0.08, 0.4, 8, '#4f6a7a'), -0.2, 1.5, 0.24, { rz: Math.PI / 2 }), // el tapete enrollado
    pon(caja(0.1, 0.1, 0.1, piel), 0, 1.5, 0),                                 // cuello
    pon(esfera(0.125, 4, 8, piel), 0, 1.64, 0),
    pon(esfera(0.13, 3, 8, pelo), 0, 1.68, 0.02, { e: [1, 0.75, 1] }),        // el pelo
  ]);
  return {
    torso: { malla: torso, pivote: [0, 0, 0] },
    piernaI: { malla: pierna, pivote: [-0.1, 0.9, 0] }, piernaD: { malla: pierna, pivote: [0.1, 0.9, 0] },
    brazoI: { malla: brazo, pivote: [-0.28, 1.44, 0] }, brazoD: { malla: brazo, pivote: [0.28, 1.44, 0] },
  };
}

/**
 * Pose del personaje según lo que hace: ángulos (rad) de cada parte. `fase` avanza con el paso. Con `quieto` (reducir movimiento) no
 * se balancea nada: solo se inclina hacia la pendiente.
 */
export function pose(estado, fase, grados = 0, quieto = false) {
  const s = Math.sin(fase), c = Math.cos(fase);
  const p = { inclina: 0, piernaI: 0, piernaD: 0, brazoI: 0, brazoD: 0, alto: 0 };
  if (estado === 'escalando' || estado === 'colgado') {
    p.inclina = -lim(Math.abs(grados) * RAD * 0.55, 0.2, 0.6);
    const m = quieto || estado === 'colgado' ? 0 : 0.28;
    p.brazoI = 2.35 + s * m; p.brazoD = 2.35 - s * m;
    p.piernaI = -0.35 + s * m * 1.4; p.piernaD = -0.35 - s * m * 1.4;
    p.alto = -0.18;
    return p;
  }
  if (estado === 'resbalando') { p.inclina = 0.25; p.brazoI = 1.2; p.brazoD = 1.4; p.piernaI = -0.5; p.piernaD = -0.2; return p; }
  const k = estado === 'trotando' ? 0.62 : estado === 'caminando' ? 0.42 : 0;
  const a = quieto ? 0 : k;
  p.piernaI = s * a; p.piernaD = -s * a;
  p.brazoI = -s * a * 0.8; p.brazoD = s * a * 0.8;
  p.inclina = -lim(grados * RAD * 0.25, -0.12, 0.18) - (estado === 'trotando' ? 0.08 : 0);
  p.alto = quieto ? 0 : Math.abs(c) * (estado === 'trotando' ? 0.05 : estado === 'caminando' ? 0.025 : 0);
  return p;
}

// ------------------------------------------------------------------------------------- todo junto
/**
 * Arma el mundo completo: { piezas: [{ malla, programa }], perfiles }. `calidad` 0 (teléfono modesto) quita los árboles lejanos y hace
 * el terreno más grueso.
 */
export function armarMundo({ calidad = 2 } = {}) {
  const piezas = [];
  const add = (lista, programa = 'solido', extra = {}) => { for (const m of Array.isArray(lista) ? lista : [lista]) if (m && m.idx.length) piezas.push({ malla: m, programa, ...extra }); };
  add(terreno({ celda: calidad === 0 ? 14 : 10 }), 'solido', { detalle: true });
  add(montanasLejanas());
  add(rio(), 'agua');
  for (const pf of PERFILES) {
    add(franja(pf), 'solido', { detalle: true });
    if (pf.ruta.piso === 'vias') add(vias(pf));
    if (pf.ruta.piso !== 'vereda') add(muros(pf));
    if (pf.ruta.piso === 'vereda') { add(escalones(pf)); add(puente(pf)); }
    add(vegetacion(pf));
  }
  if (calidad > 0) add(arbolesCanon(calidad === 1 ? 320 : 520));
  return { piezas, perfiles: PERFILES };
}
