// El camino por México (mapa 3D): el mundo (máscara de tierra, caminos a pie con cruces de mar, relieve, capas), los emblemas
// (20 de la ruta + 12 familias × 4 variantes) y el monito. Con los datos reales del mapa y de las paradas (los de destinos solo si existen).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { m4 } from '../js/camino/mates.js';
import { validar } from '../js/camino/mallas.js';
import { crearProyector, estadoEn } from '../js/camino/geo.js';
import { ESCALA, ANCHO, FONDO, RADIO_PARADA, crearMundo, ambienteDe } from '../js/camino/mundo.js';
import { EMBLEMAS, FAMILIAS, VARIANTES, IDS_RUTA, emblemaDe } from '../js/camino/emblemas.js';
import { ACCESORIOS, ALTURA, crearMonito } from '../js/camino/monito.js';
import { ACCESORIOS_SELLOS } from '../js/camino/juego.js';

const leer = (r) => JSON.parse(readFileSync(new URL(`../${r}`, import.meta.url), 'utf8'));
const mapa = leer('data/mapa-mexico.json');
const base = leer('scripts/datos/camino/base.json');
const hayDestinos = existsSync(new URL('../scripts/datos/camino-destinos/destinos.json', import.meta.url));
const destinos = hayDestinos ? leer('scripts/datos/camino-destinos/destinos.json') : { paradas: [] };
// Lo que necesita el mundo de cada parada: id, nivel, estado, lon, lat y emblema (el contenido del juego no hace falta).
const camino = { ruta: base.ruta, paradas: [...base.paradas.map((p) => ({ ...p, nivel: 'ruta' })), ...destinos.paradas.map((p) => ({ ...p, nivel: 'destino' }))] };
const proy = crearProyector(mapa.proy);
const aMundo = (lon, lat) => { const [x, y] = proy(lon, lat); return [x * ESCALA - ANCHO / 2, y * ESCALA - FONDO / 2]; };

// El mundo se crea una vez (cuesta unas décimas de segundo) y se mide el tiempo con varias vueltas.
const tiempos = [];
let mundo = null;
for (let i = 0; i < 3; i++) { const t0 = performance.now(); const m = crearMundo({ mapa, camino, hora: 12 }); tiempos.push(performance.now() - t0); mundo ||= m; }
const T = mundo.terreno, porId = new Map(mundo.paradas.map((p) => [p.id, p]));
const vertices = (m) => m.pos.length / 3, tris = (m) => m.idx.length / 3;

/** ¿Todos los puntos y segmentos del camino pisan tierra? (los tramos marcados `cruce` van por el mar y no cuentan). Devuelve '' si sí, o el problema. */
function pisaTierra(pts) {
  for (let i = 0; i < pts.length; i++) {
    const q = pts[i];
    if (!Number.isFinite(q[0]) || !Number.isFinite(q[1])) return 'NaN';
    if (!q.cruce && !T.tierra(q[0], q[1])) return `el punto ${i} está en el mar`;
    if (i > 0 && !q.cruce) {
      const a = pts[i - 1], L = Math.hypot(q[0] - a[0], q[1] - a[1]), n = Math.ceil(L / 0.05);
      for (let s = 1; s < n; s++) if (!T.tierra(a[0] + ((q[0] - a[0]) * s) / n, a[1] + ((q[1] - a[1]) * s) / n)) return `el tramo ${i - 1}→${i} cruza mar sin estar marcado`;
    }
  }
  return '';
}

// ------------------------------------------------------------------ el mundo
test('mundo: medidas y constantes (SPEC §2)', () => {
  assert.equal(ESCALA, 160 / 10000); assert.equal(ANCHO, 160); assert.equal(FONDO, 102.4); assert.equal(RADIO_PARADA, 1);
  assert.equal(mundo.ancho, 160); assert.equal(mundo.fondo, 102.4); assert.equal(mundo.escala, ESCALA);
  assert.ok(Math.abs(mapa.ancho * ESCALA - ANCHO) < 1e-9 && Math.abs(mapa.alto * ESCALA - FONDO) < 0.2, 'el mapa cabe en 160 × 102,4');
});

test('mundo: capas válidas (mar, aguas bajas, estados, bordes, ruta, decoración), ≤ 130 000 vértices y se crea en < 500 ms', () => {
  const ids = mundo.capas.map((c) => c.id);
  for (const id of ['mar', 'aguas-bajas', 'estados', 'bordes', 'ruta', 'decoracion']) assert.ok(ids.includes(id), `falta la capa ${id}`);
  assert.equal(new Set(ids).size, ids.length, 'ids de capa repetidos');
  let total = 0;
  for (const c of mundo.capas) {
    assert.ok(['solido', 'agua'].includes(c.programa), `${c.id}: programa ${c.programa}`);
    assert.deepEqual(validar(c.malla), [], `malla de ${c.id}`);
    total += vertices(c.malla);
  }
  assert.equal(mundo.capas.find((c) => c.id === 'mar').programa, 'agua');
  assert.equal(mundo.capas.find((c) => c.id === 'aguas-bajas').programa, 'agua');
  assert.equal(mundo.capas.find((c) => c.id === 'estados').programa, 'solido');
  assert.ok(total <= 130000, `vértices de las capas: ${total}`);
  const mejor = Math.min(...tiempos);
  assert.ok(mejor < 500, `crearMundo tardó ${mejor.toFixed(0)} ms (mejor de 3; ${tiempos.map((t) => t.toFixed(0)).join(', ')})`);
});

test('mundo: los 32 estados dan malla, con altura entre 0,15 y 0,9 y su propio bioma', () => {
  assert.equal(mapa.estados.length, 32);
  const alturas = new Set();
  for (const e of mapa.estados) {
    const [x, z] = aMundo(...[0, 0]).map(() => 0); void x; void z;
    // un punto dentro del estado: el primer vértice de su anillo mayor, movido un poco hacia el centro
    const r = e.anillos.reduce((a, b) => (b.length > a.length ? b : a)), [cx, cy] = e.centro;
    let px = cx * ESCALA - 80, pz = cy * ESCALA - 51.2;
    if (T.estado(px, pz) !== e.id) { // el centro cae en el hueco de otro estado: se busca un punto interior cerca de un vértice
      let hallado = false;
      for (let i = 0; i < r.length && !hallado; i += 2) for (const k of [0.02, 0.05, 0.1]) {
        const qx = (r[i] + (cx - r[i]) * k) * ESCALA - 80, qz = (r[i + 1] + (cy - r[i + 1]) * k) * ESCALA - 51.2;
        if (T.estado(qx, qz) === e.id) { px = qx; pz = qz; hallado = true; break; }
      }
      assert.ok(hallado, `no se encontró un punto dentro de ${e.id}`);
    }
    const h = T.altura(px, pz);
    assert.ok(h >= 0.15 - 1e-9 && h <= 0.9 + 1e-9, `${e.id}: altura ${h}`);
    alturas.add(h);
  }
  assert.ok(alturas.size >= 12, 'los estados tienen alturas distintas (sierras altas, costas bajas)');
  // cada estado tiene tierra propia en la máscara
  const con = new Set();
  for (let z = -51; z < 51; z += 0.25) for (let x = -80; x < 80; x += 0.25) { const e = T.estado(x, z); if (e) con.add(e); }
  assert.equal(con.size, 32);
  const estados = mundo.capas.find((c) => c.id === 'estados').malla;
  assert.ok(tris(estados) > 32 * 8, 'la capa de estados tiene tapas y paredes');
});

test('mundo: tierra() es falsa en el Pacífico, el Golfo de México, el Caribe y el Golfo de California, y verdadera en las ciudades', () => {
  for (const [n, lon, lat] of [['Pacífico', -112, 18], ['Golfo de México', -90, 24], ['Caribe', -85, 18], ['Golfo de California', -110.5, 26], ['Atlántico', -95, 23]]) {
    const [x, z] = aMundo(lon, lat);
    assert.equal(T.tierra(x, z), false, n); assert.equal(T.estado(x, z), null, n); assert.equal(T.altura(x, z), 0, n);
  }
  for (const [n, lon, lat] of [['CDMX', -99.13, 19.43], ['Guadalajara', -103.35, 20.67], ['Monterrey', -100.31, 25.67], ['Mérida', -89.62, 20.97]]) {
    const [x, z] = aMundo(lon, lat);
    assert.equal(T.tierra(x, z), true, n);
  }
  assert.equal(T.tierra(NaN, 0), false); assert.equal(T.tierra(1e9, 1e9), false); assert.equal(T.altura(NaN, NaN), 0);
});

test('mundo: todas las paradas y destinos caen en tierra y dentro de su estado (estadoEn), a ≥ 2,6 unidades unas de otras', () => {
  assert.equal(mundo.paradas.length, camino.paradas.length);
  assert.ok(new Set(mundo.paradas.map((p) => p.id)).size === mundo.paradas.length, 'ids repetidos');
  for (const p of mundo.paradas) {
    const e = estadoEn(mapa, (p.x + ANCHO / 2) / ESCALA, (p.z + FONDO / 2) / ESCALA);
    assert.ok(e && e.id === p.estado, `${p.id}: cae en ${e && e.id}, no en ${p.estado}`);
    assert.equal(T.tierra(p.x, p.z), true, `${p.id} en el mar`);
    assert.equal(T.estado(p.x, p.z), p.estado, `${p.id}: terreno.estado`);
    assert.equal(p.radio, RADIO_PARADA);
    assert.ok(p.nivel === 'ruta' || p.nivel === 'destino');
    assert.ok(Number.isFinite(p.y) && Math.abs(p.y - T.altura(p.x, p.z)) < 1e-9, `${p.id}: y`);
    // las paradas se llevan, a lo más, ~1 unidad (≈ 19 km) hacia tierra adentro desde sus coordenadas
    const [ox, oz] = aMundo(camino.paradas.find((q) => q.id === p.id).lon, camino.paradas.find((q) => q.id === p.id).lat);
    assert.ok(Math.hypot(p.x - ox, p.z - oz) <= 1.2, `${p.id}: se movió ${Math.hypot(p.x - ox, p.z - oz).toFixed(2)}`);
  }
  for (let i = 0; i < mundo.paradas.length; i++) for (let j = i + 1; j < mundo.paradas.length; j++) {
    const a = mundo.paradas[i], b = mundo.paradas[j];
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) >= 2.6 - 1e-9, `${a.id} y ${b.id} a ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(2)}`);
  }
  for (const a of mundo.anclajes) assert.ok(a.desvio <= 1.2 && camino.paradas.some((p) => p.id === a.id), 'anclaje anotado');
  assert.deepEqual(mundo.spawn, { x: porId.get(base.ruta[0]).x, z: porId.get(base.ruta[0]).z });
});

test('mundo: camino() une las paradas consecutivas de la ruta por tierra y `ruta`/`tramos` salen de ahí', () => {
  assert.equal(Object.keys(mundo.tramos).length, base.ruta.length - 1);
  for (let i = 0; i + 1 < base.ruta.length; i++) {
    const a = porId.get(base.ruta[i]), b = porId.get(base.ruta[i + 1]), pts = mundo.tramos[`${a.id}>${b.id}`];
    assert.ok(pts && pts.length >= 2, `tramo ${a.id}>${b.id}`);
    assert.equal(pisaTierra(pts), '', `tramo ${a.id}>${b.id}`);
    assert.ok(Math.hypot(pts[0][0] - a.x, pts[0][1] - a.z) < 0.6 && Math.hypot(pts[pts.length - 1][0] - b.x, pts[pts.length - 1][1] - b.z) < 0.6, `extremos de ${a.id}>${b.id}`);
    const largo = pts.reduce((s, q, k) => (k ? s + Math.hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]) : 0), 0);
    assert.ok(largo < 2.2 * Math.hypot(a.x - b.x, a.z - b.z) + 2, `${a.id}>${b.id}: dio una vuelta de ${largo.toFixed(1)} para ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(1)}`);
  }
  assert.ok(mundo.ruta.length >= base.ruta.length && mundo.ruta.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite)), 'ruta: [[x,z],…] puros');
  const largoRuta = mundo.ruta.reduce((s, q, k) => (k ? s + Math.hypot(q[0] - mundo.ruta[k - 1][0], q[1] - mundo.ruta[k - 1][1]) : 0), 0);
  assert.ok(largoRuta > 150 && largoRuta < 600, `largo de la ruta ${largoRuta.toFixed(0)}`);
  assert.ok(mundo.capas.find((c) => c.id === 'ruta').malla.idx.length > 0, 'la cinta dorada existe');
});

test('mundo: camino() encuentra ruta entre CUALQUIER par (desde La Paz a todas, más pares repartidos), sin pisar mar, y rápido', () => {
  const hub = mundo.paradas[0];
  let maxMs = 0;
  for (const p of mundo.paradas) {
    if (p === hub) continue;
    const t0 = performance.now(), pts = T.camino(hub.x, hub.z, p.x, p.z); maxMs = Math.max(maxMs, performance.now() - t0);
    assert.ok(pts.length >= 2, `sin camino de ${hub.id} a ${p.id}`);
    assert.equal(pisaTierra(pts), '', `${hub.id} → ${p.id}`);
    assert.ok(Math.hypot(pts[pts.length - 1][0] - p.x, pts[pts.length - 1][1] - p.z) < 0.6, `${p.id}: no llega`);
  }
  // pares repartidos (determinista): desde cada parada a la que está 7 lugares más allá
  const n = mundo.paradas.length;
  for (let i = 0; i < n; i++) {
    const a = mundo.paradas[i], b = mundo.paradas[(i + 7) % n];
    const pts = T.camino(a.x, a.z, b.x, b.z);
    assert.ok(pts.length >= 2, `sin camino de ${a.id} a ${b.id}`);
    assert.equal(pisaTierra(pts), '', `${a.id} → ${b.id}`);
  }
  assert.ok(maxMs < 400, `un camino tardó ${maxMs.toFixed(0)} ms`);
  // el mismo punto de salida y llegada, y entradas raras
  const p0 = mundo.paradas[3];
  assert.ok(T.camino(p0.x, p0.z, p0.x, p0.z).length >= 2);
  assert.deepEqual(T.camino(NaN, 0, 0, 0), []);
  assert.deepEqual(T.camino(p0.x, p0.z, -75, 45), [], 'un punto lejos de toda tierra (mar abierto) no tiene camino');
});

test('mundo: la península y las islas se unen con cruces de mar marcados (La Paz → Sinaloa, Tulum → Cozumel)', () => {
  const lap = porId.get(base.ruta[0]), sin = porId.get('sinaloa');
  const pts = T.camino(lap.x, lap.z, sin.x, sin.z);
  assert.ok(pts.some((q) => q.cruce), 'La Paz → Sinaloa debe cruzar el mar (transbordador), no dar la vuelta por Tijuana');
  const largo = pts.reduce((s, q, k) => (k ? s + Math.hypot(q[0] - pts[k - 1][0], q[1] - pts[k - 1][1]) : 0), 0);
  assert.ok(largo < 1.6 * Math.hypot(lap.x - sin.x, lap.z - sin.z) + 3, `La Paz → Sinaloa: ${largo.toFixed(1)}`);
  const c = pts.find((q) => q.cruce);
  assert.equal(c.cruce, true); assert.equal(c[2], true); assert.equal(c.x, c[0]); assert.equal(c.z, c[1]); // se lee de las tres formas que acepta juego.js
  if (porId.has('cozumel') && porId.has('tulum')) {
    const coz = porId.get('cozumel'), tul = porId.get('tulum'), q = T.camino(tul.x, tul.z, coz.x, coz.z);
    assert.ok(q.length >= 2 && q.some((x) => x.cruce), 'Tulum → Cozumel cruza el mar');
    assert.equal(pisaTierra(q), '');
  }
  assert.ok(mundo.cruces.length >= 3 && mundo.cruces.every((x) => x.a.every(Number.isFinite) && x.b.every(Number.isFinite)));
  // los cruces se dibujan
  assert.ok(mundo.capas.find((c1) => c1.id === 'cruces').malla.idx.length > 0);
  // las paradas consecutivas de la ruta por tierra no necesitan transbordador
  assert.ok(Object.values(mundo.tramos).every((t) => !t.some((q) => q.cruce)), 'la ruta sugerida va por tierra');
});

test('terreno: la altura es la de cada estado y alturaSuave() sube y baja sin saltos en las fronteras', () => {
  const a = porId.get('cdmx'), g = porId.get('guadalajara');
  assert.ok(T.altura(a.x, a.z) > T.altura(porId.get('veracruz').x, porId.get('veracruz').z), 'el altiplano es más alto que la costa');
  assert.equal(T.altura(g.x, g.z), T.altura(g.x + 0.01, g.z));
  // caminando en línea recta por muchos estados, alturaSuave cambia poco entre pasos de 5 cm
  const pts = T.camino(mundo.paradas[0].x, mundo.paradas[0].z, porId.get('veracruz').x, porId.get('veracruz').z);
  let maxSalto = 0, maxExacto = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].cruce) continue;
    const L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), n = Math.ceil(L / 0.05);
    let u = T.alturaSuave(pts[i - 1][0], pts[i - 1][1]), v = T.altura(pts[i - 1][0], pts[i - 1][1]);
    for (let s = 1; s <= n; s++) {
      const x = pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * s) / n, z = pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * s) / n, h = T.alturaSuave(x, z), e = T.altura(x, z);
      assert.ok(Number.isFinite(h));
      maxSalto = Math.max(maxSalto, Math.abs(h - u)); maxExacto = Math.max(maxExacto, Math.abs(e - v)); u = h; v = e;
    }
  }
  assert.ok(maxSalto < 0.1, `alturaSuave saltó ${maxSalto.toFixed(3)} en 5 cm`);
  assert.ok(maxExacto > maxSalto, 'la altura exacta sí da escalones en las fronteras (las paredes)');
  assert.ok(Math.abs(T.margen(g.x, g.z)) >= 0 && T.margen(-75, 45) === 0);
});

test('mundo: es determinista (dos mundos iguales salen idénticos) y no depende de la hora para la forma', () => {
  const otro = crearMundo({ mapa, camino, hora: 22 });
  assert.deepEqual(otro.capas.map((c) => vertices(c.malla)), mundo.capas.map((c) => vertices(c.malla)));
  const dec = (m) => m.capas.find((c) => c.id === 'decoracion').malla.pos.subarray(0, 300);
  assert.deepEqual(Array.from(dec(otro)), Array.from(dec(mundo)));
  assert.deepEqual(otro.paradas.map((p) => [p.x, p.z]), mundo.paradas.map((p) => [p.x, p.z]));
  assert.deepEqual(otro.ruta, mundo.ruta);
  assert.notDeepEqual(otro.cielo, mundo.cielo, 'a las 22 el cielo es otro');
});

test('cintaNavegar(): dibuja la cinta de un camino sobre el relieve; con < 2 puntos devuelve una malla vacía válida; marca los cruces', () => {
  const a = porId.get('cdmx'), b = porId.get('puebla'), pts = T.camino(a.x, a.z, b.x, b.z);
  const cinta = mundo.cintaNavegar(pts);
  assert.deepEqual(validar(cinta), []); assert.ok(tris(cinta) > 0);
  for (let i = 1; i < cinta.pos.length; i += 3) assert.ok(cinta.pos[i] >= -0.01 && cinta.pos[i] < 2, 'sigue el relieve');
  for (const vacio of [[], [[1, 2]], null, undefined, [[NaN, 1], [2, 3]]]) { const m = mundo.cintaNavegar(vacio); assert.deepEqual(validar(m), []); assert.equal(tris(m), 0); }
  // el color y el ancho se pueden elegir; los puntos pueden venir como [x,z], [x,z,true] u { x, z, cruce }
  const roja = mundo.cintaNavegar([{ x: a.x, z: a.z }, { x: b.x, z: b.z }], { color: '#ff0000', ancho: 0.4 });
  assert.ok(tris(roja) > 0); assert.ok(roja.col[0] > 0.9 && roja.col[1] < 0.1);
  const lap = porId.get(base.ruta[0]), sin = porId.get('sinaloa'), conMar = mundo.cintaNavegar(T.camino(lap.x, lap.z, sin.x, sin.z));
  assert.deepEqual(validar(conMar), []); assert.ok(tris(conMar) > tris(cinta) * 0.2);
  const mal = mundo.cintaNavegar([[0, 0], { x: 1, z: 1, cruce: true }, [2, 2, true]]); // puntos en el mar: no truena
  assert.deepEqual(validar(mal), []);
});

test('cielo, luz y niebla según la hora: amanecer, día, tarde y noche (finitos, la luz nunca viene de abajo)', () => {
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  for (const h of [-5, 0, 3, 5.5, 6.5, 7, 9, 12, 15, 17, 18.5, 19.8, 21, 23.9, 24, 30, NaN, undefined, Infinity]) {
    const a = ambienteDe(h);
    for (const v of [...a.cielo.arriba, ...a.cielo.horizonte, ...a.luz.dir, ...a.luz.color, ...a.luz.ambiente, ...a.luz.suelo, ...a.niebla.color]) assert.ok(Number.isFinite(v), `hora ${h}`);
    assert.ok(a.luz.dir[1] > 0.1, `hora ${h}: la luz viene de arriba`);
    assert.ok(Math.abs(Math.hypot(...a.luz.dir) - 1) < 1e-6, 'dir unitaria');
    for (const c of [a.cielo.arriba, a.cielo.horizonte, a.luz.color, a.luz.ambiente, a.luz.suelo, a.niebla.color]) assert.ok(c.every((x) => x >= 0 && x <= 1), `hora ${h}: color en 0..1`);
    assert.ok(a.niebla.inicio >= 0 && a.niebla.fin > a.niebla.inicio);
  }
  const dia = ambienteDe(12), noche = ambienteDe(0), tarde = ambienteDe(18.5), alba = ambienteDe(6.8);
  assert.ok(lum(dia.cielo.horizonte) > 2 * lum(noche.cielo.horizonte), 'el día es mucho más claro que la noche');
  assert.ok(lum(dia.luz.color) > lum(noche.luz.color));
  assert.ok(tarde.cielo.horizonte[0] > tarde.cielo.horizonte[2] && alba.cielo.horizonte[0] > alba.cielo.horizonte[2], 'el horizonte de amanecer y tarde es cálido');
  assert.ok(dia.luz.dir[0] !== ambienteDe(9).luz.dir[0] || dia.luz.dir[1] !== ambienteDe(9).luz.dir[1], 'el sol se mueve');
  assert.equal(mundo.hora, 12); assert.deepEqual(mundo.cielo, ambienteDe(12).cielo); assert.deepEqual(mundo.luz, ambienteDe(12).luz); assert.deepEqual(mundo.niebla, ambienteDe(12).niebla);
  assert.deepEqual(crearMundo({ mapa, camino: { ruta: [], paradas: [] }, hora: 0 }).cielo, ambienteDe(0).cielo);
  assert.deepEqual(mundo.ambiente(3), ambienteDe(3));
});

test('mundo: nubes, spawn y un mundo sin paradas no truenan; sin mapa avisa en español', () => {
  assert.ok(mundo.nubes.length >= 6);
  for (const n of mundo.nubes) { assert.deepEqual(validar(n.malla), []); assert.ok([n.x, n.y, n.z, n.vel].every(Number.isFinite) && n.vel > 0 && n.y > 3); }
  const vacio = crearMundo({ mapa, camino: { ruta: [], paradas: [] } });
  assert.equal(vacio.paradas.length, 0); assert.deepEqual(vacio.ruta, []); assert.deepEqual(vacio.tramos, {});
  assert.deepEqual(validar(vacio.capas.find((c) => c.id === 'ruta').malla), []);
  assert.ok(Number.isFinite(vacio.spawn.x) && Number.isFinite(vacio.spawn.z));
  assert.throws(() => crearMundo({}), /mapa/);
  assert.throws(() => crearMundo(), /mapa/);
  const m1 = crearMundo({ mapa, camino: { ruta: ['una'], paradas: [{ id: 'una', nivel: 'ruta', estado: 'jalisco', lon: -103.35, lat: 20.67, emblema: 'catedral' }] } });
  assert.equal(m1.paradas.length, 1); assert.equal(m1.paradas[0].estado, 'jalisco'); assert.deepEqual(m1.ruta, []);
  assert.deepEqual(m1.spawn, { x: m1.paradas[0].x, z: m1.paradas[0].z });
  const uno = m1.emblemasFijos(); assert.deepEqual(validar(uno), []); assert.equal(tris(uno), tris(m1.paradas[0].emblema.estatica));
  assert.equal(tris(mundo.emblemasFijos()), mundo.paradas.reduce((s, p) => s + tris(p.emblema.estatica), 0));
});

// ------------------------------------------------------------------ emblemas
const ESPERADOS = ['ballena', 'bufadora', 'saguaro', 'barranca', 'faro', 'pinos', 'cristo-noas', 'cerro-silla', 'cascada', 'catedral', 'minerva', 'mariposas', 'angel', 'prismas', 'volcanes', 'velero', 'tule', 'piramide', 'canon', 'laguna'];

/** Mide un emblema: triángulos (fijo + móviles), huella (radio horizontal) y altura, contando los móviles en 60 instantes. */
function medir(e) {
  let triangulos = tris(e.estatica), r2 = 0, alto = 0, ymin = 0;
  const ver = (m, M) => {
    for (let i = 0; i < m.pos.length; i += 3) {
      const x = m.pos[i], y = m.pos[i + 1], z = m.pos[i + 2];
      const X = M ? M[0] * x + M[4] * y + M[8] * z + M[12] : x, Y = M ? M[1] * x + M[5] * y + M[9] * z + M[13] : y, Z = M ? M[2] * x + M[6] * y + M[10] * z + M[14] : z;
      r2 = Math.max(r2, X * X + Z * Z); alto = Math.max(alto, Y); ymin = Math.min(ymin, Y);
    }
  };
  ver(e.estatica, null);
  for (const mv of e.moviles) { triangulos += tris(mv.malla); for (let k = 0; k < 60; k++) ver(mv.malla, mv.anima(k * 0.31)); }
  return { triangulos, huella: Math.sqrt(r2), alto, ymin };
}
const firma = (e) => { let h = 0; for (const v of e.estatica.pos) h = (h * 31 + Math.round(v * 1000)) | 0; for (const v of e.estatica.col) h = (h * 17 + Math.round(v * 255)) | 0; return `${e.estatica.idx.length}:${h}`; };

test('emblemas: los 20 de la ruta existen, son únicos y cumplen ≤ 400 triángulos, huella ≤ 0,85 y altura ≤ 3,2', () => {
  assert.deepEqual(IDS_RUTA, ESPERADOS); assert.deepEqual(Object.keys(EMBLEMAS), ESPERADOS);
  const firmas = new Set();
  for (const id of ESPERADOS) {
    const e = EMBLEMAS[id]();
    assert.deepEqual(validar(e.estatica), [], `${id}: malla`);
    for (const mv of e.moviles) assert.deepEqual(validar(mv.malla), [], `${id}: móvil`);
    const m = medir(e);
    assert.ok(m.triangulos <= 400, `${id}: ${m.triangulos} triángulos`);
    assert.ok(m.huella <= 0.851, `${id}: huella ${m.huella.toFixed(3)}`);
    assert.ok(m.alto <= 3.2 && e.altura <= 3.2, `${id}: altura ${m.alto.toFixed(2)} / ${e.altura}`);
    assert.ok(e.altura >= m.alto - 0.03 && e.altura > 0.3, `${id}: altura declarada ${e.altura} vs real ${m.alto.toFixed(2)}`);
    assert.ok(m.ymin > -0.25, `${id}: se hunde ${m.ymin.toFixed(2)}`);
    assert.ok(tris(e.estatica) > 40, `${id}: muy simple`);
    firmas.add(firma(e));
  }
  assert.equal(firmas.size, 20, 'cada emblema es distinto');
});

test('emblemas: los móviles son ambientales (matriz finita, siempre la misma Float32Array(16), sin NaN con tiempos raros)', () => {
  for (const id of ESPERADOS) {
    const e = EMBLEMAS[id]();
    assert.ok(e.moviles.length >= 1, `${id}: sin nada que se mueva`);
    for (const mv of e.moviles) {
      const a = mv.anima(0), b = mv.anima(1.7);
      assert.ok(a instanceof Float32Array && a.length === 16 && a === b, `${id}: la matriz se reutiliza`);
      for (const t of [0, 0.01, 3.3, 1e4, -2, NaN, undefined, Infinity]) assert.ok(Array.from(mv.anima(t)).every(Number.isFinite), `${id}: t=${t}`);
      assert.ok(Math.abs(mv.anima(0)[15] - 1) < 1e-6);
    }
  }
});

test('emblemas: las 12 familias × 4 variantes cumplen las mismas reglas y cada variante cambia (paleta y detalle)', () => {
  assert.equal(FAMILIAS.length, 12); assert.equal(VARIANTES, 4);
  assert.deepEqual(FAMILIAS, ['pueblo', 'cabanas', 'playa', 'bahia', 'cenote', 'selva', 'colonial', 'isla', 'lago', 'pena', 'termal', 'sierra']);
  for (const f of FAMILIAS) {
    const firmas = new Set();
    for (let v = 0; v < VARIANTES; v++) {
      const e = emblemaDe({ familia: f, variante: v }), m = medir(e);
      assert.deepEqual(validar(e.estatica), [], `${f}${v}`);
      assert.ok(m.triangulos <= 400, `${f}${v}: ${m.triangulos} triángulos`);
      assert.ok(m.huella <= 0.851, `${f}${v}: huella ${m.huella.toFixed(3)}`);
      assert.ok(m.alto <= 3.2 && e.altura <= 3.2, `${f}${v}: altura`);
      assert.ok(e.moviles.length >= 1 && e.moviles.every((mv) => Array.from(mv.anima(1)).every(Number.isFinite)));
      firmas.add(firma(e));
    }
    assert.equal(firmas.size, VARIANTES, `${f}: las 4 variantes deben verse distintas`);
  }
  // la variante se acota y una familia desconocida cae en «pueblo»
  assert.equal(firma(emblemaDe({ familia: 'lago', variante: 5 })), firma(emblemaDe({ familia: 'lago', variante: 1 })));
  assert.equal(firma(emblemaDe({ familia: 'lago', variante: -1 })), firma(emblemaDe({ familia: 'lago', variante: 3 })));
  assert.equal(firma(emblemaDe({ familia: 'nada' })), firma(emblemaDe({ familia: 'pueblo', variante: 0 })));
  assert.equal(firma(emblemaDe('ballena')), firma(EMBLEMAS.ballena()));
  assert.equal(firma(emblemaDe(undefined)), firma(emblemaDe({ familia: 'pueblo', variante: 0 })));
});

test('emblemas: Mazamitla lleva cabañas de madera entre pinos con humo de fogata (la familia «cabanas»), y es de las más cuidadas', () => {
  const m = camino.paradas.find((p) => p.id === 'mazamitla');
  if (!m) return; // los destinos son datos: si aún no están, no hay qué probar aquí
  assert.equal(m.emblema.familia, 'cabanas');
  const e = porId.get('mazamitla').emblema;
  assert.ok(e.moviles.length >= 2, 'humo y llama de la fogata');
  assert.ok(medir(e).triangulos >= 300, 'tiene detalle: cabañas con hiladas de troncos, pinos y fogata');
  assert.equal(firma(e), firma(emblemaDe({ familia: 'cabanas', variante: m.emblema.variante })));
});

test('emblemas: todos los de las paradas existen y los destinos cubren varias familias', () => {
  for (const p of camino.paradas) {
    if (typeof p.emblema === 'string') assert.ok(ESPERADOS.includes(p.emblema), `${p.id}: emblema ${p.emblema}`);
    else assert.ok(FAMILIAS.includes(p.emblema.familia) && p.emblema.variante >= 0 && p.emblema.variante < VARIANTES, `${p.id}: ${JSON.stringify(p.emblema)}`);
  }
  for (const p of mundo.paradas) { const e = p.emblema; assert.ok(e.estatica && Array.isArray(e.moviles) && e.altura > 0 && e.altura <= 3.2, `${p.id}`); }
  for (const id of base.ruta) assert.equal(typeof camino.paradas.find((p) => p.id === id).emblema, 'string', `${id}: la ruta usa los emblemas únicos`);
});

// ------------------------------------------------------------------ el monito
const ropas = ['blusa', 'delantal', 'rebozo', 'sombrero', 'cintas', 'sarape', 'china', 'charro', 'mariachi', 'catrina', 'fiesta', 'campeon', 'caperucita', 'bosque', 'pirata', 'luchador', 'quijote', 'sancho', 'alicia', 'pinocho'];
const peinados = ['trenzas', 'suelto', 'chongo', 'corto', 'chino'];

test('monito: los 5 accesorios fijos coinciden con los de juego.js (sombrero 3, mochila 7, bastón 11, rebozo 15, corona 20)', () => {
  assert.deepEqual(ACCESORIOS.map((a) => a.id), ['sombrero', 'mochila', 'baston', 'rebozo', 'corona-flores']);
  assert.deepEqual(Object.fromEntries(ACCESORIOS.map((a) => [a.id, a.sellos])), { sombrero: 3, mochila: 7, baston: 11, rebozo: 15, 'corona-flores': 20 });
  assert.deepEqual(Object.fromEntries(ACCESORIOS.map((a) => [a.id, a.sellos])), { ...ACCESORIOS_SELLOS });
  for (const a of ACCESORIOS) assert.ok(a.es.length > 3 && a.en.length > 3, `${a.id}: textos en español e inglés`);
  assert.equal(ALTURA, 1.1);
});

test('monito: todas las combinaciones de cuerpo, piel, peinado y ropa dan mallas válidas, de 1,1 de alto, con los pies en y = 0', () => {
  const pieles = ['#F6D5B8', 'p4', '#5A3420', 'p1', 'p6'];
  let n = 0;
  for (const cuerpo of ['mujer', 'hombre']) for (const peinado of peinados) for (const ropa of ropas) {
    const piel = pieles[n++ % pieles.length], m = crearMonito({ cuerpo, piel, peinado, ropa }, { sellos: 20 });
    assert.equal(m.altura, 1.1);
    for (const id of ['torso', 'cabeza', 'pelo', 'brazoI', 'brazoD', 'piernaI', 'piernaD']) assert.ok(m.partes.some((p) => p.id === id), `${cuerpo}/${peinado}/${ropa}: falta ${id}`);
    let alto = 0, bajo = 1e9, triangulos = 0;
    for (const p of m.partes) {
      assert.deepEqual(validar(p.malla), [], `${p.id}`); assert.ok(p.pivote.length === 3 && p.pivote.every(Number.isFinite));
      triangulos += tris(p.malla);
      for (let i = 0; i < p.malla.pos.length; i += 3) { alto = Math.max(alto, p.malla.pos[i + 1]); bajo = Math.min(bajo, p.malla.pos[i + 1]); }
    }
    assert.ok(alto >= 1.0 && alto <= 1.25, `${cuerpo}/${ropa}: alto ${alto.toFixed(2)}`);
    assert.ok(bajo >= -0.001 && bajo < 0.01, `${cuerpo}/${ropa}: pies en ${bajo.toFixed(3)}`);
    assert.ok(triangulos < 2500, `${triangulos} triángulos`);
  }
  // entradas raras: usa valores por defecto sin tronar
  for (const cfg of [undefined, null, {}, { cuerpo: 'otro', piel: 'x', peinado: 'z', ropa: 'nada' }, { piel: '#zzz' }]) {
    const m = crearMonito(cfg); assert.ok(m.partes.length >= 7); for (const p of m.partes) assert.deepEqual(validar(p.malla), []);
  }
  assert.ok(crearMonito({ cuerpo: 'mujer', ropa: 'blusa' }).partes.some((p) => p.id === 'falda'), 'ella lleva falda con la blusa');
  assert.ok(!crearMonito({ cuerpo: 'hombre', ropa: 'blusa' }).partes.some((p) => p.id === 'falda'), 'él lleva pantalón');
  const claro = crearMonito({ piel: 'p1' }).partes.find((p) => p.id === 'cabeza').malla.col, oscuro = crearMonito({ piel: 'p6' }).partes.find((p) => p.id === 'cabeza').malla.col;
  assert.ok(claro[0] > oscuro[0] + 0.3, 'el tono de piel se nota');
});

test('monito: los accesorios aparecen con 3, 7, 11, 15 y 20 sellos', () => {
  const cfg = { cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa' };
  const casos = [[0, []], [2, []], [3, ['sombrero']], [6, ['sombrero']], [7, ['sombrero', 'mochila']], [11, ['sombrero', 'mochila', 'baston']], [15, ['sombrero', 'mochila', 'baston', 'rebozo']], [20, ['sombrero', 'mochila', 'baston', 'rebozo', 'corona-flores']], [99, ['sombrero', 'mochila', 'baston', 'rebozo', 'corona-flores']], [NaN, []]];
  for (const [sellos, esperados] of casos) {
    const m = crearMonito(cfg, { sellos }), ids = m.partes.map((p) => p.id).filter((id) => ACCESORIOS.some((a) => a.id === id));
    assert.deepEqual(ids, esperados, `${sellos} sellos`); assert.deepEqual(m.accesorios, esperados);
    assert.equal(m.pose(0, 0).length, m.partes.length);
  }
  assert.ok(crearMonito(cfg, { sellos: 20 }).partes.length > crearMonito(cfg, { sellos: 0 }).partes.length);
});

test('monito: pose() devuelve matrices finitas para todo (reposo, caminar, saludo, celebrar), sin reservar memoria por cuadro', () => {
  const m = crearMonito({ cuerpo: 'hombre', piel: 'p3', peinado: 'corto', ropa: 'charro' }, { sellos: 20 });
  const p0 = m.pose(0, 0), ids = m.partes.map((p) => p.id);
  assert.deepEqual(p0.map((q) => q.id), ids);
  const referencia = p0;
  let t = 0;
  for (const [vel, op] of [[0, {}], [0.5, {}], [1, {}], [0, { saludo: true }], [0, { celebrar: true }], [1, { saludo: true, celebrar: true }], [NaN, undefined], [-3, {}], [9, {}]]) {
    for (let k = 0; k < 20; k++) {
      t += 0.016;
      const p = m.pose(t, vel, op);
      assert.equal(p, referencia, 'el mismo arreglo'); // sin reservar por cuadro
      for (let i = 0; i < p.length; i++) {
        assert.equal(p[i].id, ids[i]); assert.ok(p[i].modelo instanceof Float32Array && p[i].modelo.length === 16);
        assert.ok(Array.from(p[i].modelo).every(Number.isFinite), `${p[i].id}`); assert.ok(Math.abs(p[i].modelo[15] - 1) < 1e-6);
        assert.ok(Math.abs(p[i].modelo[0] ** 2 + p[i].modelo[1] ** 2 + p[i].modelo[2] ** 2 - 1) < 1e-4, `${p[i].id}: la matriz solo gira y mueve`);
      }
    }
  }
  for (const tt of [NaN, undefined, 1e9, -5, Infinity]) assert.ok(m.pose(tt, 0.7).every((q) => Array.from(q.modelo).every(Number.isFinite)), `t=${tt}`);
});

/** Lleva el punto `p` de la malla de la parte `id` con la pose actual. */
function punto(m, pose, id, p) { const M = pose.find((q) => q.id === id).modelo; return m4.transformarPunto(M, p); }

test('monito: caminar mueve piernas y brazos en oposición; saludar sube el brazo derecho; celebrar salta con los brazos arriba', () => {
  const m = crearMonito({ cuerpo: 'hombre', piel: 'p2', peinado: 'corto', ropa: 'blusa' }), pie = [0.075, 0.05, 0];
  // reposo: los pies donde están
  m.pose(0, 0); m.pose(0.016, 0);
  const reposo = punto(m, m.pose(0.032, 0), 'piernaD', pie);
  assert.ok(Math.hypot(reposo[0] - pie[0], reposo[1] - pie[1], reposo[2] - pie[2]) < 0.01, 'en reposo no se mueven los pies');
  // caminar: el pie se adelanta y se atrasa a lo largo de z; los dos pies en oposición
  let zMin = 1e9, zMax = -1e9, opuestos = true, t = 0;
  for (let k = 0; k < 120; k++) {
    t += 0.016; const p = m.pose(t, 1), d = punto(m, p, 'piernaD', pie), i = punto(m, p, 'piernaI', [-0.075, 0.05, 0]);
    zMin = Math.min(zMin, d[2]); zMax = Math.max(zMax, d[2]);
    if ((d[2] - pie[2]) * (i[2] - pie[2]) > 1e-6) opuestos = false;
  }
  assert.ok(zMax - zMin > 0.2, `el paso mide ${(zMax - zMin).toFixed(2)}`); assert.ok(opuestos, 'las piernas van en oposición');
  const mano = [0.2, 0.375, 0];
  let zb0 = 1e9, zb1 = -1e9; for (let k = 0; k < 120; k++) { t += 0.016; const h = punto(m, m.pose(t, 1), 'brazoD', mano); zb0 = Math.min(zb0, h[2]); zb1 = Math.max(zb1, h[2]); }
  assert.ok(zb1 - zb0 > 0.1, 'los brazos se balancean al caminar');
  // saludo: la mano derecha queda por arriba del hombro
  const hs = punto(m, m.pose(t + 0.1, 0, { saludo: true }), 'brazoD', mano);
  assert.ok(hs[1] > 0.8, `la mano del saludo está a ${hs[1].toFixed(2)}`);
  // celebrar: las dos manos arriba y el cuerpo sube en algún momento del salto
  let ymax = 0, manosArriba = true;
  for (let k = 0; k < 90; k++) { t += 0.016; const p = m.pose(t, 0, { celebrar: true }); ymax = Math.max(ymax, punto(m, p, 'cabeza', [0, 0.87, 0])[1] - 0.87); if (punto(m, p, 'brazoD', mano)[1] < 0.8 || punto(m, p, 'brazoI', [-0.2, 0.375, 0])[1] < 0.8) manosArriba = false; }
  assert.ok(ymax > 0.1, `salta ${ymax.toFixed(2)}`); assert.ok(manosArriba, 'las dos manos arriba');
});

test('monito: con «reducir movimiento» el reposo no respira, el saludo y la celebración quedan quietos y completos, y al caminar solo oscilan un poco las piernas', () => {
  const m = crearMonito({ cuerpo: 'mujer', piel: 'p2', peinado: 'trenzas', ropa: 'blusa' }, { sellos: 11, reducir: true });
  const copia = (p) => p.map((q) => Array.from(q.modelo));
  let t = 0;
  const iguales = (a, b, ids) => ids.every((id) => { const i = m.partes.findIndex((p) => p.id === id); return a[i].every((x, k) => Math.abs(x - b[i][k]) < 1e-9); });
  m.pose(t, 0); const r0 = copia(m.pose((t += 0.5), 0)), r1 = copia(m.pose((t += 0.9), 0));
  assert.ok(iguales(r0, r1, m.partes.map((p) => p.id)), 'en reposo no se mueve nada');
  const s0 = copia(m.pose((t += 0.3), 0, { saludo: true })), s1 = copia(m.pose((t += 0.4), 0, { saludo: true }));
  assert.ok(iguales(s0, s1, m.partes.map((p) => p.id)), 'el saludo queda quieto');
  const c0 = copia(m.pose((t += 0.3), 0, { celebrar: true })), c1 = copia(m.pose((t += 0.37), 0, { celebrar: true }));
  assert.ok(iguales(c0, c1, m.partes.map((p) => p.id)), 'la celebración queda quieta (sin salto)');
  // al caminar: el torso, la cabeza y los brazos no se mueven; las piernas solo un poco
  const w0 = copia(m.pose((t += 0.1), 1)); let pierna = 0; const tors = [];
  for (let k = 0; k < 60; k++) { const w = copia(m.pose((t += 0.02), 1)); tors.push(w); const i = m.partes.findIndex((p) => p.id === 'piernaD'); pierna = Math.max(pierna, ...w[i].map((x, q) => Math.abs(x - w0[i][q]))); }
  assert.ok(tors.every((w) => iguales(w, w0, ['torso', 'cabeza', 'brazoD', 'brazoI', 'sombrero'])), 'solo se mueven las piernas');
  assert.ok(pierna > 0.01 && pierna < 0.35, `oscilación mínima de piernas: ${pierna.toFixed(3)}`);
  // y se puede encender y apagar sin crear otro muñeco
  m.fijarReducir(false); m.pose((t += 0.1), 1); const a = copia(m.pose((t += 0.2), 1)), b = copia(m.pose((t += 0.2), 1));
  assert.ok(!iguales(a, b, ['brazoD', 'brazoI']), 'sin reducir, los brazos se balancean');
});

test('monito: sombra y partes con ids únicos', () => {
  const m = crearMonito({}, { sellos: 20 });
  assert.ok(m.sombra.radio > 0.1 && m.sombra.radio < 0.6);
  assert.equal(new Set(m.partes.map((p) => p.id)).size, m.partes.length);
});

test('cada lugar tiene tierra junto a su emblema (los islotes como Cozumel traen su plataforma): el monito puede pararse y caminar', () => {
  const anillo = [[0, 1], [0.7071, 0.7071], [-0.7071, 0.7071], [1, 0], [-1, 0], [0.7071, -0.7071], [-0.7071, -0.7071], [0, -1]], pobres = [];
  for (const p of mundo.paradas) {
    const r = (p.radio || RADIO_PARADA) * 0.92;
    const k = anillo.filter(([dx, dz]) => T.tierra(p.x + dx * r, p.z + dz * r)).length;
    if (k < 3) pobres.push(`${p.id}: ${k}/8 puntos de tierra junto al emblema`);
    assert.ok(T.tierra(p.x, p.z), `${p.id}: el centro es tierra`);
  }
  assert.deepEqual(pobres, []);
  if (porId.has('cozumel')) {
    const c = porId.get('cozumel');
    assert.ok(T.margen(c.x, c.z) >= 0, 'margen definido');
    assert.equal(T.estado(c.x + 0.7, c.z + 0.7) !== null || T.estado(c.x - 0.7, c.z + 0.7) !== null, true, 'la plataforma cuenta como tierra de un estado');
    assert.equal(T.tierra(c.x + 3, c.z + 3), false, 'más allá de la plataforma sigue siendo mar');
  }
});
