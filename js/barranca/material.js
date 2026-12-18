// Barranca de Huentitán, motor realista: el CONTRATO entre las mallas (mundo.js, personaje) y el renderer (render.js).
// Código propio, sin librerías. Funciones puras: se prueban en Node.
//
// Una malla de la barranca es la de siempre ({ pos, nor, col, idx }, ver js/camino/mallas.js) con tres arreglos más, todos opcionales:
//   mat  Uint8Array(n)        material de cada vértice (ver MAT). Sin él: MAT.BASE (color del vértice con luz física).
//   ao   Float32Array(n)      oclusión ambiental horneada, 0 (rincón oscuro) .. 1 (al aire libre). Sin él: 1.
//   uv   Float32Array(2n)     coordenadas 0..1 DENTRO de una tarjeta (hojas, pasto): el renderer recorta la forma con ellas. Sin él: 0.
// El renderer viejo del Camino (js/camino/render.js) ignora los tres: la misma malla sirve de plan B en WebGL1.
//
// Cada material dice cómo se ve de cerca (textura generada por código en el shader), qué tan áspero es y si brilla como metal.
// El COLOR base lo sigue dando el color del vértice: así cada piedra, durmiente o árbol conserva su variación.
import { m4 } from '../camino/mates.js';
import { unir, transformar } from '../camino/mallas.js';

export const MAT = Object.freeze({
  BASE: 0,        // color del vértice, áspero (lo que no tiene material propio)
  TERRENO: 1,     // laderas: roca en capas donde es empinado, tierra seca y pasto ralo donde es tendido (según la normal)
  GRAVA: 2,       // lecho de la vía: piedras sueltas (celdas) con tierra entre ellas
  CONCRETO: 3,    // cunetas y durmientes: poros, grietas, manchas de agua y musgo en lo bajo
  OXIDO: 4,       // rieles y fierros viejos: óxido en capas, escurrimientos; casi nada de metal a la vista
  ACERO: 5,       // la cara de arriba del riel, pulida por el uso: metal gris que brilla
  METAL: 6,       // rodillos y soportes: fierro pintado con óxido que asoma, tornillos
  CORTEZA: 7,     // troncos y ramas: corteza con surcos
  HOJA: 8,        // tarjetas de follaje: forma recortada con `uv`, luz que traspasa la hoja (doble cara)
  PASTO: 9,       // tarjetas de pasto seco: briznas recortadas con `uv` (doble cara)
  PIEDRA: 10,     // muros, peñascos y piedras sueltas: roca con vetas y líquenes
  TELA: 11,       // ropa y mochila: tejido fino
  PIEL: 12,       // piel: lisa, un poco de brillo suave
  CUERO: 13,      // botas, correas: cuero gastado con brillo
  EMPEDRADO: 14,  // camino empedrado: piedras redondeadas con juntas de tierra
  TIERRA: 15,     // vereda y tierra suelta: grumos y huellas
  HOJARASCA: 16,  // hojas secas en el piso: manchas de hojitas
  AGUA: 17,       // el río
  LONA: 18,       // lonas de los puestos y de los descansos: tela gruesa plastificada (el color lo da el vértice: amarilla u oscura)
  LAMINA: 19,     // lámina acanalada de los puestos: ondas, óxido en las orillas
  MADERA: 20,     // postes, tablas y mostradores: vetas y desgaste
  MALLA: 21,      // malla ciclónica: rombos de alambre recortados con `uv` (doble cara, como las hojas)
  MODELO: 22,     // piezas CC0 cargadas (glTF): el color sale de su propia textura con `uv`; sin ella, del color del vértice
});
export const N_MAT = 23;
/** Materiales con forma recortada por `uv`: se dibujan por las dos caras y proyectan sombra recortada. */
export const RECORTADOS = Object.freeze([MAT.HOJA, MAT.PASTO, MAT.MALLA]);

const nV = (m) => Math.floor(m.pos.length / 3);

/** Copia la malla con el material `mat` en todos sus vértices (y `ao` fijo o por vértice, y `uv` si se pasa). No muta la original. */
export function material(m, mat, { ao = 1, uv = null } = {}) {
  const n = nV(m), out = { pos: m.pos, nor: m.nor, col: m.col, idx: m.idx };
  out.mat = new Uint8Array(n).fill(mat | 0);
  if (typeof ao === 'number') out.ao = new Float32Array(n).fill(Math.min(1, Math.max(0, ao)));
  else if (ao && ao.length >= n) out.ao = Float32Array.from(ao.subarray ? ao.subarray(0, n) : ao.slice(0, n));
  else out.ao = new Float32Array(n).fill(1);
  if (uv && uv.length >= 2 * n) out.uv = Float32Array.from(uv.subarray ? uv.subarray(0, 2 * n) : uv.slice(0, 2 * n));
  else if (m.uv) out.uv = m.uv;
  return out;
}

/** Hornea oclusión: `fn(x, y, z, nx, ny, nz, i)` → 0..1 por vértice (se multiplica por la que ya tenga). Devuelve una copia. */
export function conAo(m, fn) {
  const n = nV(m), ao = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = fn(m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2], m.nor[3 * i], m.nor[3 * i + 1], m.nor[3 * i + 2], i);
    const base = m.ao ? m.ao[i] : 1;
    ao[i] = Math.min(1, Math.max(0, (Number.isFinite(v) ? v : 1) * base));
  }
  return { ...m, ao };
}

/** Como `unir` de mallas.js, pero conserva mat, ao y uv (con sus valores por omisión donde falten). */
export function unirR(lista) {
  const ms = (Array.isArray(lista) ? lista : []).filter((m) => m && m.pos && m.idx && m.pos.length);
  const base = unir(ms);
  const n = nV(base), mat = new Uint8Array(n), ao = new Float32Array(n).fill(1), uv = new Float32Array(2 * n);
  let o = 0, conUv = false;
  for (const m of ms) {
    const k = nV(m);
    if (m.mat) mat.set(m.mat.subarray(0, k), o);
    if (m.ao) ao.set(m.ao.subarray(0, k), o);
    if (m.uv) { uv.set(m.uv.subarray(0, 2 * k), 2 * o); conUv = true; }
    o += k;
  }
  base.mat = mat; base.ao = ao;
  if (conUv) base.uv = uv;
  return base;
}

/** Como `transformar` de mallas.js, conservando mat, ao y uv. */
export function transformarR(m, M) {
  const t = transformar(m, M);
  if (m.mat) t.mat = m.mat;
  if (m.ao) t.ao = m.ao;
  if (m.uv) t.uv = m.uv;
  return t;
}

/** Coloca una malla: t = [x, y, z], giros en radianes y escala `e`. */
export const ponR = (m, x, y, z, o = {}) => transformarR(m, m4.componer({ t: [x, y, z], ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, e: o.e || [1, 1, 1] }));

/** Parte una lista en grupos de menos de `max` vértices y une cada grupo (índices de 16 bits, una llamada de dibujo por grupo). */
export function agruparR(lista, max = 60000) {
  const out = []; let actual = [], n = 0;
  for (const m of lista) {
    if (!m || !m.pos || !m.pos.length) continue;
    const v = nV(m);
    if (n + v > max && actual.length) { out.push(unirR(actual)); actual = []; n = 0; }
    actual.push(m); n += v;
  }
  if (actual.length) out.push(unirR(actual));
  return out;
}

/** Revisa los arreglos extra: [] si todo está bien, si no una lista de problemas (para las pruebas). */
export function validarExtras(m) {
  const n = nV(m), mal = [];
  if (m.mat && (m.mat.length < n || Array.prototype.some.call(m.mat.subarray(0, n), (v) => v >= N_MAT))) mal.push('mat');
  if (m.ao && (m.ao.length < n || Array.prototype.some.call(m.ao.subarray(0, n), (v) => !(v >= 0 && v <= 1)))) mal.push('ao');
  if (m.uv && (m.uv.length < 2 * n || Array.prototype.some.call(m.uv.subarray(0, 2 * n), (v) => !Number.isFinite(v)))) mal.push('uv');
  return mal;
}
