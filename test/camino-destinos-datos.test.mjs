// Catálogo de destinos del camino por México (SPEC §8.5): el archivo real pasa el validador y cumple los invariantes,
// y el validador de verdad atrapa cada tipo de error (se prueba con catálogos rotos a propósito).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
import { tmpdir } from 'node:os'; import { execFileSync } from 'node:child_process';
import { crearProyector, estadoEn } from '../js/camino/geo.js';
import { INTERESES, ZONAS, ESTADOS_POR_ZONA as ESTADOS_JUEGO, distanciaKm, filtrar, ordenar, armarViaje } from '../js/camino/destinos.js';
import { validarDestinos, leerCatalogo, cargarContexto, ARCHIVO_DESTINOS, FAMILIAS, ESTADOS_POR_ZONA, DIST_MIN_MAPA, VECINO_VARIANTE, TIPOS, zonaDeEstado } from '../scripts/validar-destinos.mjs';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const ctx = cargarContexto();
const cat = leerCatalogo();
const proyectar = crearProyector(ctx.mapa.proy);
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const clon = () => JSON.parse(JSON.stringify(cat));
/** Valida una copia del catálogo con un cambio (para probar que el validador atrapa el error). */
const con = (cambio) => { const c = clon(); cambio(c); return validarDestinos(c, ctx); };
const dice = (r, texto) => r.errores.some((e) => norm(e).includes(norm(texto)));
const destino = (c, id) => c.paradas.find((p) => p.id === id);

test('el catálogo real pasa el validador: 0 errores', () => {
  const { errores } = validarDestinos(cat, ctx);
  assert.deepEqual(errores, []);
});

test('cantidad e identidad: de 44 a 48 destinos, ids únicos, ninguno repite la ruta, y Mazamitla está', () => {
  assert.ok(cat.paradas.length >= 44 && cat.paradas.length <= 48, `hay ${cat.paradas.length}`);
  const ids = cat.paradas.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos');
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  for (const id of ctx.base.ruta) assert.ok(!ids.includes(id), `${id} está en la ruta y en los destinos`);
  const m = destino(cat, 'mazamitla');
  assert.ok(m, 'falta mazamitla');
  assert.equal(m.ciudad, 'Mazamitla'); assert.equal(m.estado, 'jalisco'); assert.equal(m.zona, 'occidente');
  assert.equal(m.tipo, 'pueblo-magico'); assert.deepEqual(m.emblema.familia, 'cabanas');
  assert.ok(m.intereses.includes('naturaleza') && m.intereses.includes('pueblos'), 'bosque y Pueblo Mágico');
});

test('esquema estricto: solo los campos del §8.5 y nada raro en los valores', () => {
  const campos = ['id', 'estado', 'region', 'ciudad', 'lugar', 'tipo', 'zona', 'intereses', 'lon', 'lat', 'emblema', 'granma'];
  assert.deepEqual(Object.keys(cat).sort(), ['fmt', 'intereses', 'nota', 'paradas', 'principales', 'zonas']);
  assert.equal(cat.fmt, 1);
  for (const p of cat.paradas) {
    assert.deepEqual(Object.keys(p).sort(), [...campos].sort(), p.id);
    assert.equal(p.region, null, p.id);
    assert.ok(TIPOS.includes(p.tipo), p.id);
    assert.ok(typeof p.lugar.es === 'string' && typeof p.lugar.en === 'string', p.id);
    assert.deepEqual(p.granma, [], `${p.id}: sin capítulos de Granma por ahora`);
    assert.ok(p.intereses.length >= 1 && p.intereses.length <= 3 && new Set(p.intereses).size === p.intereses.length, p.id);
    assert.deepEqual(Object.keys(p.emblema).sort(), ['familia', 'variante'], p.id);
    assert.ok(FAMILIAS.includes(p.emblema.familia) && [0, 1, 2, 3].includes(p.emblema.variante), p.id);
    for (const k of ['lon', 'lat']) assert.ok(Number.isFinite(p[k]) && Math.abs(p[k] * 100 - Math.round(p[k] * 100)) < 1e-6, `${p.id}.${k} con 2 decimales`);
  }
});

test('intereses y zonas del archivo: EXACTAMENTE los del §8.2 y los mismos de js/camino/destinos.js', () => {
  const intereses = [['naturaleza', 'Naturaleza', 'Nature', '🌲'], ['playa', 'Playa y mar', 'Beach and sea', '🌊'], ['pueblos', 'Pueblos con encanto', 'Charming towns', '🏘'],
    ['cultura', 'Historia y cultura', 'History and culture', '🏛'], ['comida', 'Comida', 'Food', '🍲'], ['aventura', 'Aventura', 'Adventure', '🧗'], ['descanso', 'Descanso', 'Rest and calm', '🧘']];
  const zonas = [['noroeste', 'Noroeste', 'Northwest'], ['norte', 'Norte', 'North'], ['noreste', 'Noreste', 'Northeast'], ['occidente', 'Occidente', 'West'],
    ['centro', 'Centro', 'Central'], ['golfo', 'Golfo', 'Gulf'], ['pacifico-sur', 'Pacífico sur', 'South Pacific'], ['peninsula', 'Península', 'Peninsula']];
  assert.deepEqual(cat.intereses.map((i) => [i.id, i.es, i.en, i.emoji]), intereses);
  assert.deepEqual(cat.zonas.map((z) => [z.id, z.es, z.en]), zonas);
  assert.deepEqual(cat.intereses, INTERESES);
  assert.deepEqual(cat.zonas, ZONAS);
});

test('la tabla estado→zona del validador es la del §8.2 y coincide con la del juego (los 32 estados)', () => {
  assert.deepEqual(Object.keys(ESTADOS_POR_ZONA), ZONAS.map((z) => z.id));
  const todos = Object.values(ESTADOS_POR_ZONA).flat();
  assert.equal(todos.length, 32); assert.equal(new Set(todos).size, 32);
  assert.deepEqual([...todos].sort(), ctx.mapa.estados.map((e) => e.id).sort());
  assert.equal(zonaDeEstado('jalisco'), 'occidente'); assert.equal(zonaDeEstado('san-luis-potosi'), 'centro'); assert.equal(zonaDeEstado('coahuila'), 'norte'); assert.equal(zonaDeEstado('nada'), null);
  if (ESTADOS_JUEGO) assert.deepEqual(ESTADOS_JUEGO, ESTADOS_POR_ZONA, 'destinos.js y el validador deben tener la misma tabla');
});

test('las familias de emblema son las 12 del §4.8, todas se usan, y coinciden con emblemas.js si ya existe', async (t) => {
  assert.deepEqual(FAMILIAS, ['pueblo', 'cabanas', 'playa', 'bahia', 'cenote', 'selva', 'colonial', 'isla', 'lago', 'pena', 'termal', 'sierra']);
  const usadas = new Set(cat.paradas.map((p) => p.emblema.familia));
  for (const f of FAMILIAS) assert.ok(usadas.has(f), `ningún destino usa la familia «${f}»`);
  const archivo = join(R, 'js/camino/emblemas.js');
  if (!existsSync(archivo)) return t.skip('js/camino/emblemas.js todavía no existe');
  let mod; try { mod = await import(pathToFileURL(archivo).href); } catch { return t.skip('emblemas.js no se pudo cargar (¿a medio escribir?)'); }
  if (!mod.FAMILIAS) return t.skip('emblemas.js todavía no exporta FAMILIAS');
  assert.deepEqual(mod.FAMILIAS, FAMILIAS);
});

test('cada punto cae dentro de SU estado y a ≥ 162,5 unidades de mapa de cualquier otro lugar (ruta incluida)', () => {
  const todos = [...ctx.base.paradas.map((b) => ({ id: b.id, lon: b.lon, lat: b.lat })), ...cat.paradas];
  for (const p of cat.paradas) {
    const e = estadoEn(ctx.mapa, ...proyectar(p.lon, p.lat));
    assert.equal(e && e.id, p.estado, `${p.id} no cae en ${p.estado}`);
  }
  assert.equal(DIST_MIN_MAPA, 2.6 / (160 / 10000), '2,6 unidades de mundo = 162,5 de mapa');
  let min = Infinity;
  for (let i = 0; i < todos.length; i++) for (let j = i + 1; j < todos.length; j++) {
    const a = proyectar(todos[i].lon, todos[i].lat), b = proyectar(todos[j].lon, todos[j].lat);
    const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (todos[i].nivel === undefined && todos[j].nivel === undefined && !cat.paradas.includes(todos[i]) && !cat.paradas.includes(todos[j])) continue; // par de la ruta: ya lo valida validar-camino
    min = Math.min(min, d);
    assert.ok(d >= DIST_MIN_MAPA, `${todos[i].id} y ${todos[j].id} a ${d.toFixed(1)}`);
    // segunda opinión, sin proyección: gran círculo en km (2,6 unidades de mundo ≈ 49 km)
    assert.ok(distanciaKm(todos[i], todos[j]) >= 45, `${todos[i].id} y ${todos[j].id}: ${distanciaKm(todos[i], todos[j]).toFixed(1)} km`);
  }
  assert.ok(Number.isFinite(min));
});

test('la zona de cada destino es la que le toca a su estado, y las coordenadas están dentro de México', () => {
  for (const p of cat.paradas) {
    assert.equal(p.zona, zonaDeEstado(p.estado), p.id);
    assert.ok(p.lon > -119 && p.lon < -86 && p.lat > 14 && p.lat < 33, p.id);
    assert.ok(ctx.mapa.estados.some((e) => e.id === p.estado), p.id);
  }
});

test('las 20 paradas de la ruta traen zona e intereses (1 a 3), con la zona de su estado; nada de más', () => {
  assert.deepEqual(Object.keys(cat.principales).sort(), [...ctx.base.ruta].sort());
  for (const b of ctx.base.paradas) {
    const q = cat.principales[b.id];
    assert.deepEqual(Object.keys(q).sort(), ['intereses', 'zona'], b.id);
    assert.equal(q.zona, zonaDeEstado(b.estado), `${b.id}: ${b.estado}`);
    assert.ok(q.intereses.length >= 1 && q.intereses.length <= 3 && new Set(q.intereses).size === q.intereses.length, b.id);
    for (const i of q.intereses) assert.ok(INTERESES.some((x) => x.id === i), `${b.id}: ${i}`);
  }
});

test('cobertura: cada zona y cada interés con ≥ 3 lugares entre ruta y destinos (y ≥ 3 en los destinos solos)', () => {
  const lugares = [...Object.values(cat.principales), ...cat.paradas];
  for (const z of ZONAS) {
    assert.ok(lugares.filter((l) => l.zona === z.id).length >= 3, `zona ${z.id}`);
    assert.ok(cat.paradas.filter((l) => l.zona === z.id).length >= 3, `zona ${z.id}: pocos destinos`);
  }
  for (const i of INTERESES) {
    assert.ok(lugares.filter((l) => l.intereses.includes(i.id)).length >= 3, `interés ${i.id}`);
    assert.ok(cat.paradas.filter((l) => l.intereses.includes(i.id)).length >= 5, `interés ${i.id}: pocos destinos`);
  }
  for (const t of ['pueblo-magico', 'ciudad', 'puerto', 'isla', 'rincon']) assert.ok(cat.paradas.some((p) => p.tipo === t), `ningún destino de tipo ${t}`);
});

test('todo Pueblo Mágico lleva el interés «pueblos» (quien filtra por pueblos mágicos los encuentra todos)', () => {
  for (const p of cat.paradas.filter((x) => x.tipo === 'pueblo-magico')) assert.ok(p.intereses.includes('pueblos'), `${p.id}: ${p.intereses}`);
});

test('vecinos de la misma familia de emblema no se ven iguales (otra variante a menos de ≈ 150 km)', () => {
  const pts = cat.paradas.map((p) => ({ p, xy: proyectar(p.lon, p.lat) }));
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    const a = pts[i], b = pts[j];
    if (a.p.emblema.familia !== b.p.emblema.familia) continue;
    if (Math.hypot(a.xy[0] - b.xy[0], a.xy[1] - b.xy[1]) < VECINO_VARIANTE) assert.notEqual(a.p.emblema.variante, b.p.emblema.variante, `${a.p.id} y ${b.p.id}`);
  }
});

test('ningún nombre de alcohol ni de marca (no hay Tequila, Parras ni Valle de Guadalupe)', () => {
  const nombres = norm(cat.paradas.map((p) => [p.id, p.ciudad, p.lugar.es, p.lugar.en].join(' ')).join(' | '));
  for (const w of ['tequila', 'parras', 'valle de guadalupe', 'valle-de-guadalupe', 'mezcal', 'vino', 'cerveza', 'pulque', 'starbucks', 'oxxo']) assert.ok(!nombres.includes(w), `aparece «${w}»`);
});

test('el catálogo sirve de base a validar-camino (--base) y a la lógica de js/camino/destinos.js', () => {
  // Une ruta + destinos como lo hará data/camino.json (nivel, zona, intereses) y usa las funciones reales del juego
  const ruta = ctx.base.paradas.map((b) => ({ ...b, nivel: 'ruta', ...cat.principales[b.id] }));
  const todas = ruta.concat(cat.paradas.map((d) => ({ ...d, nivel: 'destino' })));
  assert.equal(todas.length, 20 + cat.paradas.length);
  const gdl = ctx.base.paradas.find((b) => b.id === 'guadalajara');
  // Buscar por nombre, sin acentos ni mayúsculas
  assert.deepEqual(filtrar(todas, { texto: 'MAZAMITLA' }).map((p) => p.id), ['mazamitla']);
  assert.deepEqual(filtrar(todas, { texto: 'celestun' }).map((p) => p.id), ['celestun']);
  // Pueblos de Occidente: Mazamitla debe salir
  const occ = filtrar(todas, { intereses: ['pueblos'], zona: 'occidente' }).map((p) => p.id);
  assert.ok(occ.includes('mazamitla') && occ.length >= 3, occ.join(','));
  // Desde Guadalajara, Mazamitla es de lo más cercano en «naturaleza + descanso»
  const orden = ordenar(filtrar(todas, { intereses: ['naturaleza', 'descanso'] }), { intereses: ['naturaleza', 'descanso'], desde: gdl });
  assert.equal(orden[0].coincidencias, 2);
  assert.ok(orden.findIndex((f) => f.parada.id === 'mazamitla') <= 3, 'Mazamitla (80 km de Guadalajara) debe ir entre los primeros');
  // «Armar mi viaje»: de 3 a 5 lugares distintos, existentes, y determinista
  for (const intereses of [['pueblos'], ['playa', 'descanso'], ['aventura'], ['comida', 'cultura'], []]) for (const zona of [null, 'centro', 'peninsula', 'noreste']) {
    const v = armarViaje(todas, { intereses, zona, desde: gdl, sellos: {}, max: 5, semilla: 7 });
    const hay = filtrar(todas, { intereses, zona }).length; // con pocos candidatos devuelve los que haya
    assert.equal(v.length, Math.min(5, hay), `${intereses}/${zona}: ${v.length} de ${hay}`);
    if (hay >= 3) assert.ok(v.length >= 3, `${intereses}/${zona}: menos de 3 lugares`);
    assert.equal(new Set(v).size, v.length);
    for (const id of v) assert.ok(todas.some((p) => p.id === id), id);
    assert.deepEqual(v, armarViaje(todas, { intereses, zona, desde: gdl, sellos: {}, max: 5, semilla: 7 }));
  }
});

/* ---------- El validador atrapa cada error (catálogos rotos a propósito) ---------- */

test('validador: id repetido, id de la ruta, id mal escrito', () => {
  assert.ok(dice(con((c) => { destino(c, 'tulum').id = 'cozumel'; }), 'id repetido'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').id = 'oaxaca'; }), 'ruta'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').id = 'Tulum Beach'; }), 'id:'));
});

test('validador: estado que no existe, punto en el mar, punto en otro estado, zona que no corresponde', () => {
  assert.ok(dice(con((c) => { destino(c, 'tulum').estado = 'narnia'; }), 'no existe en data/mapa-mexico.json'));
  assert.ok(dice(con((c) => { Object.assign(destino(c, 'tulum'), { lon: -93.5, lat: 24.5 }); }), 'cae al mar'));
  assert.ok(dice(con((c) => { Object.assign(destino(c, 'mazamitla'), { lon: -98.2, lat: 19.04 }); }), 'cae en puebla'));
  assert.ok(dice(con((c) => { destino(c, 'mazamitla').zona = 'peninsula'; }), 'no corresponde'));
  assert.ok(dice(con((c) => { destino(c, 'mazamitla').zona = 'luna'; }), 'zona'));
});

test('validador: dos lugares demasiado cerca (entre destinos y contra la ruta)', () => {
  // Pátzcuaro (ruta) y un destino puesto a ~20 km
  const r1 = con((c) => { Object.assign(destino(c, 'tlalpujahua'), { lon: -101.59, lat: 19.6 }); });
  assert.ok(dice(r1, 'unidades de mapa') && dice(r1, 'michoacan'), r1.errores.join('\n'));
  const r2 = con((c) => { Object.assign(destino(c, 'cozumel'), { lon: -87.47, lat: 20.3 }); }); // pegado a Tulum
  assert.ok(dice(r2, 'cozumel y tulum') || dice(r2, 'tulum y cozumel'), r2.errores.join('\n'));
});

test('validador: familia o variante inválidas, intereses de más, de menos o inexistentes', () => {
  assert.ok(dice(con((c) => { destino(c, 'tulum').emblema.familia = 'castillo'; }), 'familia'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').emblema.variante = 4; }), 'variante'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').emblema.variante = 1.5; }), 'variante'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').emblema = 'ballena'; }), 'emblema'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').intereses = []; }), 'de 1 a 3'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').intereses = ['playa', 'cultura', 'aventura', 'comida']; }), 'de 1 a 3'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').intereses = ['playa', 'shopping']; }), 'shopping'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').intereses = ['playa', 'playa']; }), 'repetidos'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').tipo = 'metropolis'; }), 'tipo'));
});

test('validador: vecinos con el mismo emblema y la misma variante', () => {
  const r = con((c) => { destino(c, 'alamos').emblema = { ...destino(c, 'el-fuerte').emblema }; });
  assert.ok(dice(r, 'vecinos con el mismo emblema'), r.errores.join('\n'));
});

test('validador: falta Mazamitla, o no es lo que debe ser', () => {
  assert.ok(dice(con((c) => { c.paradas = c.paradas.filter((p) => p.id !== 'mazamitla'); }), 'mazamitla: tiene que estar'));
  assert.ok(dice(con((c) => { destino(c, 'mazamitla').emblema.familia = 'pueblo'; }), 'cabanas'));
  assert.ok(dice(con((c) => { destino(c, 'mazamitla').tipo = 'ciudad'; }), 'pueblo-magico'));
});

test('validador: nombres con alcohol o con marcas', () => {
  assert.ok(dice(con((c) => { destino(c, 'tulum').ciudad = 'Tequila'; }), 'alcohol'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').ciudad = 'Parras de la Fuente'; }), 'alcohol'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').ciudad = 'Valle de Guadalupe'; }), 'alcohol'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').ciudad = 'Tulum Starbucks'; }), 'marcas'));
  assert.ok(!dice(con((c) => { destino(c, 'tulum').ciudad = 'Ronda'; }), 'alcohol'), '«Ronda» no es alcohol');
});

test('validador: cantidad fuera de 40–48, zona o interés con menos de 3 lugares', () => {
  assert.ok(dice(con((c) => { c.paradas = c.paradas.slice(0, 30).concat(c.paradas.filter((p) => p.id === 'mazamitla')); }), 'entre 40 y 48'));
  const dup = (c, n) => { for (let i = 0; i < n; i++) { const o = JSON.parse(JSON.stringify(destino(c, 'tulum'))); o.id = `x${i}`; c.paradas.push(o); } };
  assert.ok(dice(con((c) => dup(c, 5)), 'entre 40 y 48'));
  // Sin destinos del noreste queda solo Monterrey (de la ruta): zona con menos de 3
  assert.ok(dice(con((c) => { c.paradas = c.paradas.filter((p) => p.zona !== 'noreste'); }), 'la zona «noreste»'));
  // Quitar «descanso» de todos los destinos y de la ruta: interés con menos de 3
  const r = con((c) => { for (const p of [...c.paradas, ...Object.values(c.principales)]) p.intereses = p.intereses.filter((i) => i !== 'descanso').concat(p.intereses.length === 1 && p.intereses[0] === 'descanso' ? ['comida'] : []); });
  assert.ok(dice(r, 'el interés «descanso»'), r.errores.join('\n'));
});

test('validador: principales incompleto o con zona equivocada, y catálogos de intereses o zonas cambiados', () => {
  assert.ok(dice(con((c) => { delete c.principales.oaxaca; }), 'principales.oaxaca'));
  assert.ok(dice(con((c) => { c.principales.oaxaca.zona = 'norte'; }), 'no corresponde'));
  assert.ok(dice(con((c) => { c.principales.oaxaca.intereses = []; }), 'de 1 a 3'));
  assert.ok(dice(con((c) => { c.principales.fantasma = { zona: 'norte', intereses: ['playa'] }; }), 'no es una parada de la ruta'));
  assert.ok(dice(con((c) => { c.intereses[0].emoji = '🌳'; }), 'intereses'));
  assert.ok(dice(con((c) => { c.zonas.pop(); }), 'zonas'));
  assert.ok(dice(con((c) => { c.fmt = 2; }), 'fmt'));
});

test('validador: campos de más, campos que faltan, números mal puestos, coordenadas con muchos decimales', () => {
  assert.ok(dice(con((c) => { destino(c, 'tulum').fuente = 'x'; }), 'campo que no existe'));
  assert.ok(dice(con((c) => { delete destino(c, 'tulum').granma; }), 'falta el campo'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').region = 'sur'; }), 'region'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').lon = 'oeste'; }), 'números'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').lat = NaN; }), 'números'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').lon = -87.46583; }), '2 decimales'));
  assert.ok(dice(con((c) => { destino(c, 'tulum').lugar = { es: 'Jalisco', en: 'Jalisco' }; }), 'nombre del estado'));
});

test('validador: no lanza con basura, siempre contesta con errores', () => {
  for (const malo of [null, undefined, 5, 'x', [], {}, { paradas: 'no' }, { paradas: [null, 3, 'x', []] }, { fmt: 1, paradas: [{}], principales: 7 }]) {
    const r = validarDestinos(malo, ctx);
    assert.ok(Array.isArray(r.errores) && r.errores.length > 0, JSON.stringify(malo));
  }
});

test('línea de comandos: el archivo real sale con código 0 y uno roto con código 1', () => {
  const script = join(R, 'scripts/validar-destinos.mjs');
  const salida = execFileSync(process.execPath, [script], { encoding: 'utf8' });
  assert.match(salida, /✔/); assert.match(salida, /0 error/);
  const dir = mkdtempSync(join(tmpdir(), 'destinos-'));
  try {
    const roto = clon(); roto.paradas = roto.paradas.filter((p) => p.id !== 'mazamitla');
    const archivo = join(dir, 'roto.json'); writeFileSync(archivo, JSON.stringify(roto));
    let codigo = 0, texto = '';
    try { execFileSync(process.execPath, [script, archivo], { encoding: 'utf8' }); } catch (e) { codigo = e.status; texto = String(e.stdout); }
    assert.equal(codigo, 1); assert.match(texto, /mazamitla/);
    let c2 = 0; try { execFileSync(process.execPath, [script, join(dir, 'no-existe.json')], { encoding: 'utf8' }); } catch (e) { c2 = e.status; }
    assert.equal(c2, 1);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('el archivo del catálogo está donde lo espera validar-camino (--base) y pesa poco', () => {
  assert.ok(ARCHIVO_DESTINOS.endsWith('scripts/datos/camino-destinos/destinos.json'));
  assert.ok(Array.isArray(cat.paradas));
  assert.ok(readFileSync(ARCHIVO_DESTINOS).length < 30 * 1024, 'el catálogo no debe pasar de 30 KB');
});
