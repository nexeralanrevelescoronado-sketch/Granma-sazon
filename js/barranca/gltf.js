// Barranca de Huentitán: lector propio de glTF 2.0 binario (.glb) para las piezas CC0 (tambo, matorrales, roca).
// Código propio, sin librerías ni DOM: todo es función pura y se prueba en Node (test/barranca-recursos.test.mjs).
//
// Qué entiende (lo que traen los GLB reducidos con Blender, ver assets/barranca/README.md):
//   - Cabecera GLB (magia «glTF», versión 2) con su trozo JSON y su trozo BIN.
//   - Mallas de triángulos (mode 4) con POSITION, NORMAL y TEXCOORD_0 opcionales, con o sin índices.
//   - Accessors con componentes f32, normalizados (i8, u8, i16, u16) y con `byteStride`; índices u8, u16 o u32.
//   - Nodos con `matrix` o con translation / rotation / scale, anidados: las matrices se aplican a la malla.
//   - La imagen de color base embebida (PNG o JPEG) o dada como data URI.
// Qué NO entiende (y lanza un Error en español): accessors dispersos (sparse), compresión (Draco, meshopt), imágenes en archivo
// aparte, modos distintos de triángulos. Ante cualquier cosa rara se lanza un Error: quien llama (recursos.js) lo atrapa y se queda
// con lo dibujado con código.
import { MAT } from './material.js';

const MAGIA = 0x46546c67, TROZO_JSON = 0x4e4f534a, TROZO_BIN = 0x004e4942;
const TIPOS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };
const COMP = {
  5120: { n: 1, f: 'getInt8', norm: (v) => Math.max(v / 127, -1) },
  5121: { n: 1, f: 'getUint8', norm: (v) => v / 255 },
  5122: { n: 2, f: 'getInt16', norm: (v) => Math.max(v / 32767, -1) },
  5123: { n: 2, f: 'getUint16', norm: (v) => v / 65535 },
  5125: { n: 4, f: 'getUint32', norm: (v) => v / 4294967295 },
  5126: { n: 4, f: 'getFloat32', norm: (v) => v },
};
const falla = (msg) => { throw new Error(`glTF: ${msg}`); };
const esObj = (x) => x !== null && typeof x === 'object';

// ------------------------------------------------------------------------------------------ matrices 4×4 (column-major)
const ID = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function deNodo(n) {
  if (n.matrix !== undefined) {
    if (!Array.isArray(n.matrix) || n.matrix.length !== 16 || !n.matrix.every(Number.isFinite)) falla('la matriz de un nodo no es válida');
    return n.matrix.slice();
  }
  const t = n.translation || [0, 0, 0], q = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1];
  if (![t, s].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) || !Array.isArray(q) || q.length !== 4 || !q.every(Number.isFinite)) falla('un nodo tiene traslación, giro o escala inválidos');
  let [x, y, z, w] = q; const l = Math.hypot(x, y, z, w) || 1; x /= l; y /= l; z /= l; w /= l;
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    t[0], t[1], t[2], 1,
  ];
}
/** Matriz de normales (inversa transpuesta de la parte 3×3), sin normalizar; con reflejo se conserva «hacia afuera». */
function matNormal(m) {
  const a = m[0], d = m[1], g = m[2], b = m[4], e = m[5], h = m[6], c = m[8], f = m[9], i = m[10];
  const c00 = e * i - f * h, c01 = f * g - d * i, c02 = d * h - e * g, c10 = c * h - b * i, c11 = a * i - c * g, c12 = b * g - a * h, c20 = b * f - c * e, c21 = c * d - a * f, c22 = a * e - b * d;
  const sg = a * c00 + b * c01 + c * c02 < 0 ? -1 : 1;
  return [c00 * sg, c10 * sg, c20 * sg, c01 * sg, c11 * sg, c21 * sg, c02 * sg, c12 * sg, c22 * sg];
}

// ------------------------------------------------------------------------------------------ lectura del contenedor
/** Separa la cabecera, el JSON y el BIN. Devuelve { json, bin: Uint8Array|null }. */
function trozos(buf) {
  if (!(buf instanceof ArrayBuffer) && !ArrayBuffer.isView(buf)) falla('no es un archivo binario (se esperaba un ArrayBuffer)');
  const ab = buf instanceof ArrayBuffer ? buf : buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  if (ab.byteLength < 20) falla('el archivo GLB es demasiado corto');
  const dv = new DataView(ab);
  if (dv.getUint32(0, true) !== MAGIA) falla('no es un archivo GLB (falta la marca «glTF»)');
  if (dv.getUint32(4, true) !== 2) falla(`versión ${dv.getUint32(4, true)} no soportada (solo glTF 2.0)`);
  const total = dv.getUint32(8, true);
  if (total > ab.byteLength) falla('el archivo GLB está truncado');
  let pos = 12, json = null, bin = null;
  while (pos + 8 <= total) {
    const largo = dv.getUint32(pos, true), tipo = dv.getUint32(pos + 4, true), ini = pos + 8;
    if (ini + largo > total) falla('un trozo del GLB se sale del archivo');
    if (tipo === TROZO_JSON && json === null) {
      let texto;
      try { texto = new TextDecoder('utf-8').decode(new Uint8Array(ab, ini, largo)); json = JSON.parse(texto); } catch (e) { falla('el JSON del GLB no se puede leer'); }
    } else if (tipo === TROZO_BIN && bin === null) bin = new Uint8Array(ab, ini, largo);
    pos = ini + ((largo + 3) & ~3);
  }
  if (!esObj(json)) falla('el GLB no trae el trozo JSON');
  if (!json.asset || String(json.asset.version).split('.')[0] !== '2') falla('el JSON no declara glTF 2.0');
  for (const k of ['buffers', 'bufferViews', 'accessors', 'meshes']) if (json[k] !== undefined && !Array.isArray(json[k])) falla(`«${k}» no es una lista`);
  if (json.extensionsRequired && json.extensionsRequired.length) falla(`usa extensiones que no se soportan (${json.extensionsRequired.join(', ')})`);
  return { json, bin };
}

/** Bytes de un bufferView: { bytes: Uint8Array, stride } */
function vista(json, bin, i) {
  const bv = json.bufferViews && json.bufferViews[i];
  if (!esObj(bv)) falla(`bufferView ${i} no existe`);
  if (bv.buffer !== 0) falla('solo se soporta el buffer embebido del GLB');
  if (!bin) falla('el GLB no trae el trozo BIN');
  const off = bv.byteOffset || 0, len = bv.byteLength;
  if (!Number.isInteger(len) || len < 0 || !Number.isInteger(off) || off < 0 || off + len > bin.byteLength) falla(`bufferView ${i} se sale del buffer`);
  return { bytes: new Uint8Array(bin.buffer, bin.byteOffset + off, len), stride: bv.byteStride || 0 };
}

/** Lee un accessor como lista plana de números (Float32Array para los atributos; el que pide `comoIndice` sale entero). */
function leerAccessor(json, bin, i, { comoIndice = false } = {}) {
  const ac = json.accessors && json.accessors[i];
  if (!esObj(ac)) falla(`accessor ${i} no existe`);
  if (ac.sparse) falla('los accessors dispersos (sparse) no se soportan');
  const comp = COMP[ac.componentType], k = TIPOS[ac.type];
  if (!comp || !k) falla(`accessor ${i}: tipo de dato desconocido`);
  const cuenta = ac.count;
  if (!Number.isInteger(cuenta) || cuenta < 0) falla(`accessor ${i}: cuenta inválida`);
  const sal = comoIndice ? (ac.componentType === 5125 ? new Uint32Array(cuenta * k) : new Uint16Array(cuenta * k)) : new Float32Array(cuenta * k);
  if (ac.bufferView === undefined) return sal;                         // sin bufferView: todo ceros, según la especificación
  const { bytes, stride: st } = vista(json, bin, ac.bufferView);
  const paso = st || comp.n * k, off = ac.byteOffset || 0;
  if (paso < comp.n * k) falla(`accessor ${i}: byteStride menor que el elemento`);
  if (cuenta && off + paso * (cuenta - 1) + comp.n * k > bytes.byteLength) falla(`accessor ${i} se sale de su bufferView`);
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), normalizado = ac.normalized === true && !comoIndice;
  for (let e = 0; e < cuenta; e++) {
    for (let j = 0; j < k; j++) {
      const v = dv[comp.f](off + e * paso + j * comp.n, true);
      sal[e * k + j] = normalizado ? comp.norm(v) : v;
    }
  }
  return sal;
}

// ------------------------------------------------------------------------------------------ lectura pública
/**
 * Lee un GLB. Devuelve { mallas: [{ pos: Float32Array, nor: Float32Array|null, uv: Float32Array|null, idx: Uint16Array|Uint32Array }],
 * imagen: { mime, bytes: Uint8Array } | null }. Una malla por cada primitiva, con la matriz de su nodo ya aplicada a pos y nor.
 * Lanza un Error con mensaje en español ante cualquier cosa rara.
 */
export function leerGlb(arrayBuffer) {
  const { json, bin } = trozos(arrayBuffer);
  const meshes = json.meshes || [];
  if (!meshes.length) falla('el archivo no trae mallas');
  // recorrido de los nodos de la escena, acumulando matrices (con tope de profundidad por si hay ciclos)
  const pares = [];                                                     // { mesh, M }
  const nodos = Array.isArray(json.nodes) ? json.nodes : [];
  const visita = (i, padre, prof, vistos) => {
    const n = nodos[i];
    if (!esObj(n)) falla(`el nodo ${i} no existe`);
    if (prof > 64 || vistos.has(i)) falla('los nodos forman un ciclo');
    const M = mul(padre, deNodo(n));
    if (n.mesh !== undefined) pares.push({ mesh: n.mesh, M });
    if (n.children !== undefined && !Array.isArray(n.children)) falla('los hijos de un nodo no son una lista');
    const v2 = new Set(vistos).add(i);
    for (const h of n.children || []) visita(h, M, prof + 1, v2);
  };
  if (nodos.length) {
    let raices;
    if (Array.isArray(json.scenes) && json.scenes.length) {
      const esc = json.scenes[json.scene || 0];
      if (!esObj(esc) || !Array.isArray(esc.nodes)) falla('la escena no tiene nodos');
      raices = esc.nodes;
    } else {                                                             // sin escenas: los nodos que nadie tiene de hijo
      const hijos = new Set(); nodos.forEach((n) => (n && Array.isArray(n.children) ? n.children.forEach((h) => hijos.add(h)) : 0));
      raices = nodos.map((_, i) => i).filter((i) => !hijos.has(i));
    }
    for (const r of raices) visita(r, ID(), 0, new Set());
  } else meshes.forEach((_, i) => pares.push({ mesh: i, M: ID() }));
  if (!pares.length) falla('la escena no usa ninguna malla');

  const mallas = []; let materialUsado = null;
  for (const { mesh, M } of pares) {
    const me = meshes[mesh];
    if (!esObj(me) || !Array.isArray(me.primitives) || !me.primitives.length) falla(`la malla ${mesh} no tiene primitivas`);
    const N = matNormal(M);
    for (const pr of me.primitives) {
      if (!esObj(pr) || !esObj(pr.attributes)) falla('una primitiva no tiene atributos');
      if (pr.mode !== undefined && pr.mode !== 4) falla('solo se soportan mallas de triángulos');
      if (pr.attributes.POSITION === undefined) falla('una primitiva no tiene POSITION');
      if (pr.extensions && pr.extensions.KHR_draco_mesh_compression) falla('la compresión Draco no se soporta');
      const p0 = leerAccessor(json, bin, pr.attributes.POSITION);
      if (json.accessors[pr.attributes.POSITION].type !== 'VEC3') falla('POSITION debe ser VEC3');
      const n = p0.length / 3;
      for (let i = 0; i < p0.length; i++) if (!Number.isFinite(p0[i])) falla('hay posiciones que no son números');
      const pos = new Float32Array(p0.length);
      for (let i = 0; i < n; i++) {
        const x = p0[3 * i], y = p0[3 * i + 1], z = p0[3 * i + 2];
        pos[3 * i] = M[0] * x + M[4] * y + M[8] * z + M[12]; pos[3 * i + 1] = M[1] * x + M[5] * y + M[9] * z + M[13]; pos[3 * i + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      }
      let nor = null;
      if (pr.attributes.NORMAL !== undefined) {
        const n0 = leerAccessor(json, bin, pr.attributes.NORMAL);
        if (json.accessors[pr.attributes.NORMAL].type !== 'VEC3' || n0.length !== p0.length) falla('NORMAL no coincide con POSITION');
        nor = new Float32Array(n0.length);
        for (let i = 0; i < n; i++) {
          const x = n0[3 * i], y = n0[3 * i + 1], z = n0[3 * i + 2];
          let a = N[0] * x + N[3] * y + N[6] * z, b = N[1] * x + N[4] * y + N[7] * z, c = N[2] * x + N[5] * y + N[8] * z;
          const l = Math.hypot(a, b, c);
          if (l > 1e-8) { a /= l; b /= l; c /= l; } else { a = 0; b = 1; c = 0; }
          nor[3 * i] = a; nor[3 * i + 1] = b; nor[3 * i + 2] = c;
        }
      }
      let uv = null;
      if (pr.attributes.TEXCOORD_0 !== undefined) {
        uv = leerAccessor(json, bin, pr.attributes.TEXCOORD_0);
        if (json.accessors[pr.attributes.TEXCOORD_0].type !== 'VEC2' || uv.length !== 2 * n) falla('TEXCOORD_0 no coincide con POSITION');
      }
      let idx;
      if (pr.indices !== undefined) {
        const ac = json.accessors[pr.indices];
        if (!esObj(ac) || ac.type !== 'SCALAR' || ![5121, 5123, 5125].includes(ac.componentType)) falla('los índices deben ser u8, u16 o u32');
        const crudo = leerAccessor(json, bin, pr.indices, { comoIndice: true });
        idx = n <= 65536 ? Uint16Array.from(crudo) : Uint32Array.from(crudo);
      } else {
        idx = n <= 65536 ? new Uint16Array(n) : new Uint32Array(n);
        for (let i = 0; i < n; i++) idx[i] = i;
      }
      if (idx.length % 3) falla('la cantidad de índices no es múltiplo de 3');
      for (let i = 0; i < idx.length; i++) if (idx[i] >= n) falla('hay índices fuera de rango');
      mallas.push({ pos, nor, uv, idx });
      if (materialUsado === null && pr.material !== undefined) materialUsado = pr.material;
    }
  }
  return { mallas, imagen: imagenBase(json, bin, materialUsado) };
}

/** La imagen del color base: del material de la primera primitiva, o del primer material que tenga una. */
function imagenBase(json, bin, preferido) {
  const mats = Array.isArray(json.materials) ? json.materials : [];
  const texDe = (m) => (esObj(m) && esObj(m.pbrMetallicRoughness) && esObj(m.pbrMetallicRoughness.baseColorTexture) ? m.pbrMetallicRoughness.baseColorTexture.index : undefined);
  let ti = preferido !== null && mats[preferido] ? texDe(mats[preferido]) : undefined;
  if (ti === undefined) for (const m of mats) { const t = texDe(m); if (t !== undefined) { ti = t; break; } }
  if (ti === undefined) return null;
  const tex = json.textures && json.textures[ti];
  if (!esObj(tex) || tex.source === undefined) falla('la textura de color base no tiene imagen');
  const im = json.images && json.images[tex.source];
  if (!esObj(im)) falla('la imagen de la textura no existe');
  if (im.bufferView !== undefined) {
    const mime = im.mimeType;
    if (mime !== 'image/png' && mime !== 'image/jpeg' && mime !== 'image/webp') falla(`tipo de imagen no soportado (${mime})`);
    const { bytes } = vista(json, bin, im.bufferView);
    return { mime, bytes: bytes.slice() };
  }
  if (typeof im.uri === 'string' && im.uri.startsWith('data:')) {
    const m = /^data:([^;,]+);base64,(.*)$/s.exec(im.uri);
    if (!m) falla('la imagen en data URI no está en base64');
    let bin64;
    try { bin64 = atob(m[2]); } catch (e) { falla('la imagen en base64 está dañada'); }
    const bytes = new Uint8Array(bin64.length);
    for (let i = 0; i < bin64.length; i++) bytes[i] = bin64.charCodeAt(i);
    return { mime: m[1], bytes };
  }
  return falla('la imagen está en un archivo aparte (el GLB debe llevarla embebida)');
}

// ------------------------------------------------------------------------------------------ a malla de la barranca
/** Normales suaves por vértice (promedio de las normales de cara, ponderadas por el área). */
function calcularNormales(pos, idx) {
  const n = pos.length / 3, nor = new Float32Array(3 * n);
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], c = idx[t + 2];
    const ux = pos[3 * b] - pos[3 * a], uy = pos[3 * b + 1] - pos[3 * a + 1], uz = pos[3 * b + 2] - pos[3 * a + 2];
    const vx = pos[3 * c] - pos[3 * a], vy = pos[3 * c + 1] - pos[3 * a + 1], vz = pos[3 * c + 2] - pos[3 * a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const k of [a, b, c]) { nor[3 * k] += x; nor[3 * k + 1] += y; nor[3 * k + 2] += z; }
  }
  for (let i = 0; i < n; i++) {
    const l = Math.hypot(nor[3 * i], nor[3 * i + 1], nor[3 * i + 2]);
    if (l > 1e-12) { nor[3 * i] /= l; nor[3 * i + 1] /= l; nor[3 * i + 2] /= l; } else { nor[3 * i] = 0; nor[3 * i + 1] = 1; nor[3 * i + 2] = 0; }
  }
  return nor;
}

/**
 * Convierte lo que leyó `leerGlb` en UNA malla de la barranca { pos, nor, col, idx, mat, ao, uv }:
 *   - todas las primitivas se unen en una sola;
 *   - se escala para medir `alto` de alto (sin `alto` válido conserva su tamaño), con la base en y = 0 y el centro en x = z = 0;
 *   - `mat` es MAT.MODELO, `col` un gris neutro (0,5) y `ao` 1; si faltan normales se calculan; sin uv, ceros.
 * Las uv que se salen de 0..1 se corren al cuadro unidad (el motor empaca las uv en 0..1).
 */
export function aMalla(glb, { alto } = {}) {
  if (!esObj(glb) || !Array.isArray(glb.mallas) || !glb.mallas.length) throw new Error('glTF: no hay mallas que convertir');
  let n = 0, ni = 0;
  for (const m of glb.mallas) {
    if (!m || !m.pos || m.pos.length < 9 || m.pos.length % 3 || !m.idx || !m.idx.length) throw new Error('glTF: una malla está vacía o dañada');
    n += m.pos.length / 3; ni += m.idx.length;
  }
  const pos = new Float32Array(3 * n), nor = new Float32Array(3 * n), uv = new Float32Array(2 * n), idx = n <= 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
  let v0 = 0, i0 = 0, uMin = Infinity, uMax = -Infinity, vMin = Infinity, vMax = -Infinity, hayUv = false;
  for (const m of glb.mallas) {
    const k = m.pos.length / 3, nm = m.nor && m.nor.length === m.pos.length ? m.nor : calcularNormales(m.pos, m.idx);
    pos.set(m.pos, 3 * v0); nor.set(nm, 3 * v0);
    if (m.uv && m.uv.length === 2 * k) {
      uv.set(m.uv, 2 * v0); hayUv = true;
      for (let i = 0; i < k; i++) { const u = m.uv[2 * i], v = m.uv[2 * i + 1]; if (u < uMin) uMin = u; if (u > uMax) uMax = u; if (v < vMin) vMin = v; if (v > vMax) vMax = v; }
    }
    for (let i = 0; i < m.idx.length; i++) idx[i0 + i] = m.idx[i] + v0;
    v0 += k; i0 += m.idx.length;
  }
  if (hayUv && (uMin < 0 || uMax > 1 || vMin < 0 || vMax > 1)) {            // se corre al cuadro unidad si cabe; si no, se acota
    const du = uMin < 0 || uMax > 1 ? -Math.floor(uMin) : 0, dv = vMin < 0 || vMax > 1 ? -Math.floor(vMin) : 0;
    for (let i = 0; i < n; i++) { uv[2 * i] = Math.min(1, Math.max(0, uv[2 * i] + du)); uv[2 * i + 1] = Math.min(1, Math.max(0, uv[2 * i + 1] + dv)); }
  }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = pos[3 * i], y = pos[3 * i + 1], z = pos[3 * i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const alt = y1 - y0;
  if (!(alt > 1e-9)) throw new Error('glTF: el modelo no tiene altura');
  const e = Number.isFinite(alto) && alto > 0 ? alto / alt : 1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < n; i++) { pos[3 * i] = (pos[3 * i] - cx) * e; pos[3 * i + 1] = (pos[3 * i + 1] - y0) * e; pos[3 * i + 2] = (pos[3 * i + 2] - cz) * e; }
  return { pos, nor, col: new Float32Array(3 * n).fill(0.5), idx, mat: new Uint8Array(n).fill(MAT.MODELO), ao: new Float32Array(n).fill(1), uv };
}
