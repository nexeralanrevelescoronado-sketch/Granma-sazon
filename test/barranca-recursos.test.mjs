// Barranca de Huentitán: lector de glTF (js/barranca/gltf.js) y carga de las piezas CC0 (js/barranca/recursos.js), sin navegador ni red.
// Los GLB de las pruebas se arman aquí mismo (un cuadro con normales, uv, índices y una imagen PNG diminuta). Si ya existe la carpeta
// assets/barranca/ del repositorio, además se leen sus GLB reales y se revisan sus límites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerGlb, aMalla } from '../js/barranca/gltf.js';
import { cargarRecursos } from '../js/barranca/recursos.js';
import { MAT } from '../js/barranca/material.js';
import { empaquetar } from '../js/barranca/render.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

// ------------------------------------------------------------------------------------------ constructores de archivos de prueba
const crcTabla = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = crcTabla[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
/** PNG RGBA válido de w×h (un degradado). */
function crearPng(w = 4, h = 4) {
  const trozo = (tipo, datos) => {
    const t = Buffer.from(tipo, 'latin1'), d = Buffer.from(datos), largo = Buffer.alloc(4), crc = Buffer.alloc(4);
    largo.writeUInt32BE(d.length); crc.writeUInt32BE(crc32(Buffer.concat([t, d])));
    return Buffer.concat([largo, t, d, crc]);
  };
  const cab = Buffer.alloc(13); cab.writeUInt32BE(w, 0); cab.writeUInt32BE(h, 4); cab[8] = 8; cab[9] = 6;
  const crudo = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * (w * 4 + 1) + 1 + x * 4; crudo[o] = x * 60; crudo[o + 1] = y * 60; crudo[o + 2] = 128; crudo[o + 3] = 255; }
  return new Uint8Array(Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', cab), trozo('IDAT', deflateSync(crudo)), trozo('IEND', [])]));
}
const rellena = (n) => (4 - (n % 4)) % 4;
function empaca(json, bin) {
  const j = Buffer.from(JSON.stringify(json), 'utf8'), jp = Buffer.concat([j, Buffer.alloc(rellena(j.length), 0x20)]);
  const b = bin ? Buffer.concat([Buffer.from(bin), Buffer.alloc(rellena(bin.length))]) : null;
  const total = 12 + 8 + jp.length + (b ? 8 + b.length : 0), cab = Buffer.alloc(12);
  cab.writeUInt32LE(0x46546c67, 0); cab.writeUInt32LE(2, 4); cab.writeUInt32LE(total, 8);
  const tj = Buffer.alloc(8); tj.writeUInt32LE(jp.length, 0); tj.writeUInt32LE(0x4e4f534a, 4);
  const partes = [cab, tj, jp];
  if (b) { const tb = Buffer.alloc(8); tb.writeUInt32LE(b.length, 0); tb.writeUInt32LE(0x004e4942, 4); partes.push(tb, b); }
  const buf = Buffer.concat(partes);
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
}
/**
 * Un cuadro de 2 de ancho por 4 de alto (y de 1 a 5, z = 0), con normales +z, uv, índices y la imagen PNG como color base.
 * Opciones: normales, uv, indices ('u8' | 'u16' | 'u32' | null), nodo (lo que se agrega al nodo), imagen, modo, extra(json).
 */
function cuadroGlb({ normales = true, uv = true, indices = 'u16', nodo = {}, imagen = true, modo, extra } = {}) {
  const trozos = [], vistas = [], accs = [];
  const agrega = (bytes, target) => { const off = trozos.reduce((s, t) => s + t.length, 0); trozos.push(Buffer.concat([Buffer.from(bytes), Buffer.alloc(rellena(bytes.byteLength))])); vistas.push({ buffer: 0, byteOffset: off, byteLength: bytes.byteLength, ...(target ? { target } : {}) }); return vistas.length - 1; };
  const pos = Float32Array.of(0, 1, 0, 2, 1, 0, 2, 5, 0, 0, 5, 0);
  accs.push({ bufferView: agrega(new Uint8Array(pos.buffer), 34962), componentType: 5126, count: 4, type: 'VEC3', min: [0, 1, 0], max: [2, 5, 0] });
  const atr = { POSITION: 0 };
  if (normales) { accs.push({ bufferView: agrega(new Uint8Array(Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1).buffer), 34962), componentType: 5126, count: 4, type: 'VEC3' }); atr.NORMAL = accs.length - 1; }
  if (uv) { accs.push({ bufferView: agrega(new Uint8Array(Float32Array.of(0, 1, 1, 1, 1, 0, 0, 0).buffer), 34962), componentType: 5126, count: 4, type: 'VEC2' }); atr.TEXCOORD_0 = accs.length - 1; }
  const prim = { attributes: atr, material: 0 };
  if (modo !== undefined) prim.mode = modo;
  if (indices) {
    const ix = [0, 1, 2, 0, 2, 3], arr = indices === 'u8' ? Uint8Array.from(ix) : indices === 'u32' ? Uint32Array.from(ix) : Uint16Array.from(ix);
    accs.push({ bufferView: agrega(new Uint8Array(arr.buffer), 34963), componentType: indices === 'u8' ? 5121 : indices === 'u32' ? 5125 : 5123, count: 6, type: 'SCALAR' });
    prim.indices = accs.length - 1;
  }
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, ...nodo }], meshes: [{ primitives: [prim] }], accessors: accs, bufferViews: vistas, buffers: [{ byteLength: 0 }] };
  if (imagen) {
    const png = crearPng(); json.images = [{ bufferView: agrega(png), mimeType: 'image/png' }]; json.textures = [{ source: 0 }];
    json.materials = [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 } } }];
  } else json.materials = [{ pbrMetallicRoughness: {} }];
  const bin = Buffer.concat(trozos); json.buffers[0].byteLength = bin.length;
  if (extra) extra(json);
  return empaca(json, bin);
}
const maxY = (p) => { let m = -Infinity; for (let i = 1; i < p.length; i += 3) m = Math.max(m, p[i]); return m; };
const minY = (p) => { let m = Infinity; for (let i = 1; i < p.length; i += 3) m = Math.min(m, p[i]); return m; };
const rango = (p, eje) => { let a = Infinity, b = -Infinity; for (let i = eje; i < p.length; i += 3) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return [a, b]; };

// ------------------------------------------------------------------------------------------ gltf.js
test('leerGlb lee un GLB mínimo: posiciones, normales, uv, índices u16 y la imagen PNG', () => {
  const g = leerGlb(cuadroGlb());
  assert.equal(g.mallas.length, 1);
  const m = g.mallas[0];
  assert.ok(m.pos instanceof Float32Array && m.pos.length === 12);
  assert.ok(m.nor instanceof Float32Array && m.nor.length === 12 && m.nor[2] === 1);
  assert.ok(m.uv instanceof Float32Array && m.uv.length === 8);
  assert.ok(m.idx instanceof Uint16Array);
  assert.deepEqual(Array.from(m.idx), [0, 1, 2, 0, 2, 3]);
  assert.equal(g.imagen.mime, 'image/png');
  assert.deepEqual(Array.from(g.imagen.bytes.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);   // firma PNG intacta
});

test('leerGlb sin imagen devuelve imagen: null, y sin normales ni uv, nulos', () => {
  const g = leerGlb(cuadroGlb({ imagen: false, normales: false, uv: false }));
  assert.equal(g.imagen, null);
  assert.equal(g.mallas[0].nor, null);
  assert.equal(g.mallas[0].uv, null);
});

test('leerGlb acepta índices u8, u32 y la falta de índices', () => {
  for (const tipo of ['u8', 'u32']) {
    const m = leerGlb(cuadroGlb({ indices: tipo })).mallas[0];
    assert.deepEqual(Array.from(m.idx), [0, 1, 2, 0, 2, 3], tipo);
    assert.ok(m.idx instanceof Uint16Array || m.idx instanceof Uint32Array);
  }
  // sin índices: se toma 0..n-1 (3 vértices = un triángulo); con 4 vértices no son triángulos completos y se rechaza
  const tri = cuadroGlb({ indices: null, extra: (j) => { j.accessors[0].count = 3; j.accessors[1].count = 3; j.accessors[2].count = 3; } });
  assert.deepEqual(Array.from(leerGlb(tri).mallas[0].idx), [0, 1, 2]);
  assert.throws(() => leerGlb(cuadroGlb({ indices: null })), /múltiplo de 3/);
});

test('leerGlb aplica la matriz o el TRS del nodo a posiciones y normales', () => {
  // traslación (10, 0, 0) y escala 2
  const a = leerGlb(cuadroGlb({ nodo: { translation: [10, 0, 0], scale: [2, 2, 2] } })).mallas[0];
  assert.deepEqual(rango(a.pos, 0), [10, 14]);
  assert.deepEqual(rango(a.pos, 1), [2, 10]);
  // la misma idea con matriz (column-major)
  const b = leerGlb(cuadroGlb({ nodo: { matrix: [2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 10, 0, 0, 1] } })).mallas[0];
  assert.deepEqual(Array.from(b.pos), Array.from(a.pos));
  // giro de 90° alrededor de x: la normal +z pasa a −y y el alto se vuelve profundidad
  const s = Math.SQRT1_2, c = leerGlb(cuadroGlb({ nodo: { rotation: [s, 0, 0, s] } })).mallas[0];
  assert.ok(Math.abs(c.nor[1] + 1) < 1e-6 && Math.abs(c.nor[2]) < 1e-6);
  assert.ok(rango(c.pos, 1)[1] - rango(c.pos, 1)[0] < 1e-5);
});

test('leerGlb lee atributos entrelazados con byteStride y uv normalizadas de u8', () => {
  // un solo bufferView con stride 32: posición (12) + normal (12) + uv f32 (8)
  const datos = new ArrayBuffer(4 * 32), dv = new DataView(datos);
  const P = [0, 1, 0, 2, 1, 0, 2, 5, 0, 0, 5, 0], U = [0, 1, 1, 1, 1, 0, 0, 0];
  for (let v = 0; v < 4; v++) {
    for (let k = 0; k < 3; k++) dv.setFloat32(v * 32 + 4 * k, P[3 * v + k], true);
    dv.setFloat32(v * 32 + 12 + 8, 1, true);
    dv.setFloat32(v * 32 + 24, U[2 * v], true); dv.setFloat32(v * 32 + 28, U[2 * v + 1], true);
  }
  const ix = Uint16Array.of(0, 1, 2, 0, 2, 3);
  const bin = Buffer.concat([Buffer.from(datos), Buffer.from(ix.buffer)]);
  const json = { asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3 }] }],
    accessors: [{ bufferView: 0, byteOffset: 0, componentType: 5126, count: 4, type: 'VEC3' }, { bufferView: 0, byteOffset: 12, componentType: 5126, count: 4, type: 'VEC3' },
      { bufferView: 0, byteOffset: 24, componentType: 5126, count: 4, type: 'VEC2' }, { bufferView: 1, componentType: 5123, count: 6, type: 'SCALAR' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 128, byteStride: 32 }, { buffer: 0, byteOffset: 128, byteLength: 12 }], buffers: [{ byteLength: bin.length }] };
  const m = leerGlb(empaca(json, bin)).mallas[0];
  assert.deepEqual(Array.from(m.pos), P);
  assert.deepEqual(Array.from(m.nor), [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  assert.deepEqual(Array.from(m.uv), U);
  // uv como u8 normalizado: 255 → 1
  const u8 = Buffer.from([0, 255, 255, 255, 255, 0, 0, 0]);
  const bin2 = Buffer.concat([Buffer.from(Float32Array.of(0, 1, 0, 2, 1, 0, 2, 5, 0, 0, 5, 0).buffer), u8, Buffer.from(Uint16Array.of(0, 1, 2, 0, 2, 3).buffer)]);
  const j2 = { asset: { version: '2.0' }, nodes: [{ mesh: 0 }], scenes: [{ nodes: [0] }], meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2 }] }],
    accessors: [{ bufferView: 0, componentType: 5126, count: 4, type: 'VEC3' }, { bufferView: 1, componentType: 5121, normalized: true, count: 4, type: 'VEC2' }, { bufferView: 2, componentType: 5123, count: 6, type: 'SCALAR' }],
    bufferViews: [{ buffer: 0, byteOffset: 0, byteLength: 48 }, { buffer: 0, byteOffset: 48, byteLength: 8 }, { buffer: 0, byteOffset: 56, byteLength: 12 }], buffers: [{ byteLength: bin2.length }] };
  assert.deepEqual(Array.from(leerGlb(empaca(j2, bin2)).mallas[0].uv), [0, 1, 1, 1, 1, 0, 0, 0]);
});

test('aMalla: mide el alto pedido, base en y = 0, centro en x = z = 0, material MODELO, gris neutro y ao 1', () => {
  const m = aMalla(leerGlb(cuadroGlb()), { alto: 2 });
  for (const k of ['pos', 'nor', 'col', 'idx', 'mat', 'ao', 'uv']) assert.ok(m[k], k);
  assert.ok(Math.abs(maxY(m.pos) - 2) < 1e-6, 'alto 2');
  assert.ok(Math.abs(minY(m.pos)) < 1e-6, 'base en 0');
  const [x0, x1] = rango(m.pos, 0), [z0, z1] = rango(m.pos, 2);
  assert.ok(Math.abs(x0 + x1) < 1e-6 && Math.abs(z0 + z1) < 1e-6, 'centrado en x y z');
  assert.ok(Math.abs(x1 - x0 - 1) < 1e-6, 'escala pareja: 2 de ancho × (2/4) = 1');
  assert.ok(m.mat.every((v) => v === MAT.MODELO));
  assert.ok(m.col.every((v) => v === 0.5));
  assert.ok(m.ao.every((v) => v === 1));
  assert.equal(m.pos.length, 12); assert.equal(m.col.length, 12); assert.equal(m.uv.length, 8); assert.equal(m.mat.length, 4);
  assert.ok(empaquetar(m), 'el motor acepta la malla');
});

test('aMalla calcula las normales cuando el modelo no las trae', () => {
  const m = aMalla(leerGlb(cuadroGlb({ normales: false })), { alto: 1 });
  assert.equal(m.nor.length, 12);
  for (let i = 0; i < 4; i++) {
    assert.ok(Math.abs(m.nor[3 * i]) < 1e-6 && Math.abs(m.nor[3 * i + 1]) < 1e-6 && Math.abs(m.nor[3 * i + 2] - 1) < 1e-6, `normal ${i} = +z`);
  }
});

test('aMalla sin uv deja ceros; con uv fuera de 0..1 las corre al cuadro unidad', () => {
  assert.ok(aMalla(leerGlb(cuadroGlb({ uv: false })), { alto: 1 }).uv.every((v) => v === 0));
  const g = leerGlb(cuadroGlb());
  g.mallas[0].uv = Float32Array.from(g.mallas[0].uv, (v) => v + 3);      // 3..4
  const uv = aMalla(g, { alto: 1 }).uv;
  assert.ok(uv.every((v) => v >= 0 && v <= 1));
});

test('aMalla une varias primitivas en una sola malla con índices desplazados', () => {
  const g = leerGlb(cuadroGlb());
  const m0 = g.mallas[0], m1 = { ...m0, pos: Float32Array.from(m0.pos, (v, i) => (i % 3 === 0 ? v + 5 : v)) };
  const m = aMalla({ mallas: [m0, m1], imagen: null }, { alto: 4 });
  assert.equal(m.pos.length, 24);
  assert.deepEqual(Array.from(m.idx.subarray(6)), [4, 5, 6, 4, 6, 7]);
});

test('errores en español con archivos que no son GLB o están dañados', () => {
  const casos = {
    'basura': () => leerGlb(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]).buffer),
    'muy corto': () => leerGlb(new ArrayBuffer(4)),
    'no es un buffer': () => leerGlb('hola'),
    'versión 1': () => { const b = cuadroGlb(); new DataView(b).setUint32(4, 1, true); return leerGlb(b); },
    'truncado': () => leerGlb(cuadroGlb().slice(0, 100)),
    'sin mallas': () => leerGlb(empaca({ asset: { version: '2.0' } }, null)),
    'sparse': () => leerGlb(cuadroGlb({ extra: (j) => { j.accessors[0].sparse = { count: 1, indices: {}, values: {} }; } })),
    'modo de líneas': () => leerGlb(cuadroGlb({ modo: 1 })),
    'JSON roto': () => { const b = new Uint8Array(cuadroGlb().slice(0)); b[22] = 0x7b; b[23] = 0x7b; return leerGlb(b.buffer); },
    'imagen en archivo aparte': () => leerGlb(cuadroGlb({ extra: (j) => { j.images = [{ uri: 'textura.png' }]; } })),
    'accessor fuera del buffer': () => leerGlb(cuadroGlb({ extra: (j) => { j.accessors[0].count = 9999; } })),
    'extensión obligatoria': () => leerGlb(cuadroGlb({ extra: (j) => { j.extensionsRequired = ['KHR_draco_mesh_compression']; } })),
  };
  for (const [nombre, f] of Object.entries(casos)) {
    assert.throws(f, (e) => e instanceof Error && /(glTF|GLB|glb)/i.test(e.message), nombre);
  }
  assert.throws(() => aMalla({ mallas: [] }), /glTF/);
  assert.throws(() => aMalla({ mallas: [{ pos: Float32Array.of(0, 1, 0, 1, 1, 0, 0, 1, 1), idx: Uint16Array.of(0, 1, 2) }] }), /altura/);   // plano: sin alto
});

test('un índice fuera de rango se rechaza', () => {
  const g = cuadroGlb({ indices: 'u8' });
  // el último índice (3) pasa a 9: el accessor existe pero apunta a un vértice que no hay
  const u = new Uint8Array(g), dv = new DataView(g);
  const largoJson = dv.getUint32(12, true), iniBin = 20 + largoJson + 8;
  // en el BIN los índices u8 siguen a posiciones (48), normales (48) y uv (32)
  u[iniBin + 128 + 5] = 9;
  assert.throws(() => leerGlb(g), /fuera de rango/);
});

// ------------------------------------------------------------------------------------------ recursos.js
/** Un `cargar` falso con un manifiesto y archivos por ruta. `datos[ruta]` es un objeto (json), un ArrayBuffer (glb), un string (imagen) o un Error. */
function falso(datos, llamadas) {
  return async (url) => {
    llamadas && llamadas.push(url);
    const ruta = url.replace(/^.*assets\/barranca\//, '');
    const d = datos[ruta];
    if (d === undefined) return { ok: false, status: 404 };
    if (d instanceof Error) throw d;
    return { ok: true, json: async () => d, blob: async () => ({ ruta, tipo: 'blob' }), arrayBuffer: async () => d };
  };
}
const MANIFIESTO = () => ({
  fmt: 1,
  cielo: { archivo: 'cielo.webp', ancho: 8, alto: 4, escala: 1.7, sh: Array.from({ length: 27 }, (_, i) => i / 10), fuente: { id: 'x', url: 'u', licencia: 'CC0' } },
  texturas: {
    oxido: { albedo: 'tex/o-a.webp', normal: 'tex/o-n.webp', rugosidad: 'tex/o-r.webp', metros: 2 },
    grava: { albedo: 'tex/g-a.webp', normal: 'tex/g-n.webp', rugosidad: 'tex/g-r.webp', metros: 1.5 },
    sinuso: { albedo: 'tex/s-a.webp', normal: 'tex/s-n.webp', rugosidad: 'tex/s-r.webp', metros: 1 },
  },
  materiales: { OXIDO: 'oxido', METAL: 'oxido', GRAVA: 'grava', NOEXISTE: 'oxido' },
  modelos: { tambo: { archivo: 'modelos/tambo.glb', alto: 0.9 }, matorral1: { archivo: 'modelos/matorral1.glb', alto: 1.2 } },
});
const archivosBuenos = () => {
  const d = { 'manifiesto.json': MANIFIESTO(), 'cielo.webp': 1, 'modelos/tambo.glb': cuadroGlb(), 'modelos/matorral1.glb': cuadroGlb({ imagen: false }) };
  for (const t of ['o', 'g', 's']) for (const k of ['a', 'n', 'r']) d[`tex/${t}-${k}.webp`] = 1;
  return d;
};
const decodificar = async (blob, opciones) => ({ decodificada: blob.ruta || 'glb-imagen', opciones, ancho: 4 });
/** Cuenta los console.info mientras corre `f`. */
async function conInfo(f) {
  const orig = console.info, msgs = [];
  console.info = (...a) => { msgs.push(a.join(' ')); };
  try { return { r: await f(), msgs }; } finally { console.info = orig; }
}

test('cargarRecursos: todo bien — cielo, texturas por material, modelos y nada en faltan', async () => {
  const llamadas = [];
  const { r, msgs } = await conInfo(() => cargarRecursos({ cargar: falso(archivosBuenos(), llamadas), decodificar, saveData: false }));
  assert.deepEqual(r.faltan, []);
  assert.equal(msgs.length, 0, 'sin avisos si todo llega');
  assert.equal(r.cielo.escala, 1.7);
  assert.equal(r.cielo.sh.length, 27);
  assert.equal(r.cielo.imagen.decodificada, 'cielo.webp');
  // texturas: por id numérico de material; OXIDO y METAL comparten los mismos objetos de imagen; la que ningún material usa no se baja
  assert.deepEqual(Object.keys(r.texturas).map(Number).sort((a, b) => a - b), [MAT.GRAVA, MAT.OXIDO, MAT.METAL].sort((a, b) => a - b));
  assert.equal(r.texturas[MAT.OXIDO].albedo, r.texturas[MAT.METAL].albedo);
  assert.equal(r.texturas[MAT.OXIDO].metros, 2);
  assert.equal(r.texturas[MAT.GRAVA].metros, 1.5);
  assert.equal(r.texturas[MAT.GRAVA].albedo.decodificada, 'tex/g-a.webp');
  assert.ok(!llamadas.some((u) => /\/s-/.test(u)), 'lo que ningún material usa no se pide');
  // el albedo se decodifica con la opción por omisión; normal y rugosidad sin conversión de color
  assert.equal(r.texturas[MAT.OXIDO].albedo.opciones, undefined);
  assert.deepEqual(r.texturas[MAT.OXIDO].normal.opciones, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  assert.deepEqual(r.texturas[MAT.OXIDO].rugosidad.opciones, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  // modelos
  assert.deepEqual(Object.keys(r.modelos).sort(), ['matorral1', 'tambo']);
  assert.ok(Math.abs(maxY(r.modelos.tambo.malla.pos) - 0.9) < 1e-6);
  assert.ok(r.modelos.tambo.malla.mat.every((v) => v === MAT.MODELO));
  assert.equal(r.modelos.tambo.imagen.decodificada, 'glb-imagen');
  assert.equal(r.modelos.matorral1.imagen, null, 'un GLB sin textura da imagen: null');
  assert.ok(llamadas[0].endsWith('assets/barranca/manifiesto.json'), 'base por omisión');
});

test('cargarRecursos: las piezas que fallan quedan en faltan, con un console.info por pieza, y no rechaza', async () => {
  const d = archivosBuenos();
  d['cielo.webp'] = new Error('sin red');
  d['modelos/matorral1.glb'] = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]).buffer;   // GLB roto
  delete d['tex/g-n.webp'];                                                // 404
  const { r, msgs } = await conInfo(() => cargarRecursos({ cargar: falso(d), decodificar, saveData: false }));
  assert.equal(r.cielo, null);
  assert.equal(r.modelos.matorral1, null);
  assert.ok(r.modelos.tambo, 'lo demás sigue');
  assert.ok(r.texturas[MAT.OXIDO] && r.texturas[MAT.GRAVA], 'las texturas con albedo sirven aunque falte la normal');
  assert.equal(r.texturas[MAT.GRAVA].normal, null);
  assert.deepEqual([...r.faltan].sort(), ['cielo', 'modelo:matorral1', 'textura:grava:normal']);
  assert.equal(msgs.length, 3, 'un aviso por pieza faltante');
  assert.ok(msgs.every((m) => /barranca/.test(m)));
});

test('cargarRecursos: sin albedo la textura no sirve; si no decodifica la imagen, el modelo sale sin textura', async () => {
  const d = archivosBuenos();
  delete d['tex/g-a.webp'];
  const dec = async (blob, op) => { if (blob instanceof Blob) throw new Error('imagen dañada'); return decodificar(blob, op); };   // solo el Blob armado desde el GLB falla
  const { r } = await conInfo(() => cargarRecursos({ cargar: falso(d), decodificar: dec, saveData: false }));
  assert.equal(r.texturas[MAT.GRAVA], undefined);
  assert.ok(r.faltan.includes('textura:grava'));
  assert.ok(r.modelos.tambo && r.modelos.tambo.imagen === null, 'el modelo se queda con su malla');
  assert.ok(r.faltan.includes('modelo:tambo:textura'));
});

test('cargarRecursos nunca rechaza: sin manifiesto, manifiesto roto, cargar que truena, piezas que no contestan', async () => {
  for (const [nombre, opciones] of Object.entries({
    'sin manifiesto': { cargar: falso({}) },
    'manifiesto de otro formato': { cargar: falso({ 'manifiesto.json': { fmt: 9 } }) },
    'cargar truena': { cargar: () => { throw new Error('boom'); } },
    'cargar rechaza': { cargar: () => Promise.reject(new Error('boom')) },
    'respuesta rara': { cargar: async () => null },
    'decodificar truena': { cargar: falso(archivosBuenos()), decodificar: () => { throw new Error('boom'); } },
  })) {
    const { r } = await conInfo(() => cargarRecursos({ decodificar, saveData: false, ...opciones }));
    assert.ok(r && Array.isArray(r.faltan), nombre);
    assert.ok('cielo' in r && 'texturas' in r && 'modelos' in r, nombre);
  }
  const { r: a } = await conInfo(() => cargarRecursos({ cargar: falso({}), saveData: false }));
  assert.deepEqual(a.faltan, ['manifiesto']);
  assert.equal(a.cielo, null); assert.deepEqual(a.texturas, {}); assert.deepEqual(a.modelos, {});
  // una pieza que no contesta nunca se da por faltante al vencer el tiempo (el resto sigue)
  const d = archivosBuenos();
  const colgado = async (url) => (/cielo/.test(url) ? new Promise(() => {}) : falso(d)(url));
  const { r } = await conInfo(() => cargarRecursos({ cargar: colgado, decodificar, saveData: false, tiempoMs: 40 }));
  assert.ok(r.faltan.includes('cielo') && r.modelos.tambo);
});

test('cargarRecursos con ahorro de datos no baja nada y devuelve todo vacío', async () => {
  const llamadas = [];
  const { r, msgs } = await conInfo(() => cargarRecursos({ cargar: falso(archivosBuenos(), llamadas), decodificar, saveData: true }));
  assert.equal(llamadas.length, 0);
  assert.equal(msgs.length, 0);
  assert.deepEqual(r, { cielo: null, texturas: {}, modelos: {}, faltan: [] });
  // y lo lee del navegador (navigator.connection.saveData)
  const antes = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  try {
    Object.defineProperty(globalThis, 'navigator', { value: { connection: { saveData: true } }, configurable: true });
    const { r: r2 } = await conInfo(() => cargarRecursos({ cargar: falso(archivosBuenos(), llamadas), decodificar }));
    assert.equal(llamadas.length, 0, 'saveData del navegador');
    assert.deepEqual(r2, { cielo: null, texturas: {}, modelos: {}, faltan: [] });
  } finally {
    if (antes) Object.defineProperty(globalThis, 'navigator', antes); else delete globalThis.navigator;
  }
});

test('cargarRecursos avisa pieza por pieza con alPieza (para subirlas al motor sin esperar a las demás)', async () => {
  const vistas = [];
  await conInfo(() => cargarRecursos({ cargar: falso(archivosBuenos()), decodificar, saveData: false, alPieza: (tipo, nombre) => vistas.push(`${tipo}:${nombre}`) }));
  assert.ok(vistas.includes('cielo:cielo') && vistas.includes('modelo:tambo') && vistas.includes('texturas:texturas'));
  // un alPieza que truena no tumba la carga
  const { r } = await conInfo(() => cargarRecursos({ cargar: falso(archivosBuenos()), decodificar, saveData: false, alPieza: () => { throw new Error('x'); } }));
  assert.deepEqual(r.faltan, []);
});

// ------------------------------------------------------------------------------------------ la carpeta real (si ya existe)
const CARPETA = join(RAIZ, 'assets', 'barranca'), MANIFIESTO_REAL = join(CARPETA, 'manifiesto.json');
const hayReal = existsSync(MANIFIESTO_REAL);
const pesoCarpeta = (d) => readdirSync(d).reduce((s, n) => { const p = join(d, n), st = statSync(p); return s + (st.isDirectory() ? pesoCarpeta(p) : st.size); }, 0);

test('assets/barranca: cada GLB real se lee, mide lo que dice el manifiesto y no pasa del presupuesto de triángulos', { skip: !hayReal && 'aún no existe assets/barranca/manifiesto.json' }, () => {
  const man = JSON.parse(readFileSync(MANIFIESTO_REAL, 'utf8'));
  assert.equal(man.fmt, 1);
  for (const [tipo, m] of Object.entries(man.modelos)) {
    const b = readFileSync(join(CARPETA, m.archivo)), g = leerGlb(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
    assert.equal(g.mallas.length >= 1, true, tipo);
    const malla = aMalla(g, { alto: m.alto }), tri = malla.idx.length / 3;
    assert.ok(tri <= (tipo === 'tambo' ? 1500 : 1600), `${tipo}: ${tri} triángulos`);
    if (m.triangulos !== undefined) assert.equal(tri, m.triangulos, `${tipo}: triángulos del manifiesto`);
    assert.ok(Math.abs(maxY(malla.pos) - m.alto) < 1e-4 && Math.abs(minY(malla.pos)) < 1e-6, `${tipo}: alto ${m.alto} con la base en 0`);
    const [x0, x1] = rango(malla.pos, 0), [z0, z1] = rango(malla.pos, 2);
    assert.ok(Math.abs(x0 + x1) < 1e-4 && Math.abs(z0 + z1) < 1e-4, `${tipo}: centrado`);
    assert.ok(malla.nor.length === malla.pos.length && malla.nor.every(Number.isFinite), `${tipo}: normales`);
    assert.ok(g.imagen && /^image\/(png|jpeg)$/.test(g.imagen.mime), `${tipo}: trae su imagen de color base`);
    assert.ok(empaquetar(malla), `${tipo}: el motor la acepta`);
  }
});

test('assets/barranca: lo que dice el manifiesto existe y la carpeta cabe en 3,5 MB', { skip: !hayReal && 'aún no existe assets/barranca/manifiesto.json' }, () => {
  const man = JSON.parse(readFileSync(MANIFIESTO_REAL, 'utf8'));
  assert.ok(existsSync(join(CARPETA, man.cielo.archivo)));
  assert.equal(man.cielo.sh.length, 27);
  for (const [n, t] of Object.entries(man.texturas)) for (const k of ['albedo', 'normal', 'rugosidad']) assert.ok(existsSync(join(CARPETA, t[k])), `${n}.${k}`);
  for (const [mat, tex] of Object.entries(man.materiales)) { assert.ok(MAT[mat] !== undefined, `material ${mat}`); assert.ok(man.texturas[tex], `textura ${tex}`); }
  assert.ok(pesoCarpeta(CARPETA) <= 3.5 * 1024 * 1024, `la carpeta pesa ${(pesoCarpeta(CARPETA) / 1048576).toFixed(2)} MB`);
});
