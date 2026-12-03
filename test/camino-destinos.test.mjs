// Destinos por interés (SPEC §8): taxonomías, distancias, filtros, orden y «Armar mi viaje». Lógica pura, sin navegador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { INTERESES, ZONAS, ESTADOS_POR_ZONA, zonaDeEstado, distanciaKm, filtrar, ordenar, armarViaje, normalizarTexto, coincidencias, crearAzar, mezclarCon, semillaNum } from '../js/camino/destinos.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');

// Lugares de ejemplo con coordenadas reales (lon, lat). Los datos reales se prueban aparte, solo si existen.
const L = (id, estado, zona, intereses, lon, lat, ciudad, nivel = 'destino') => ({ id, estado, zona, intereses, lon, lat, ciudad, nivel, lugar: { es: ciudad, en: ciudad } });
const LUGARES = [
  L('mazamitla', 'jalisco', 'occidente', ['naturaleza', 'pueblos', 'descanso'], -103.03, 19.92, 'Mazamitla'),
  L('tapalpa', 'jalisco', 'occidente', ['pueblos', 'naturaleza'], -103.76, 19.95, 'Tapalpa'),
  L('guadalajara', 'jalisco', 'occidente', ['cultura', 'comida'], -103.35, 20.67, 'Guadalajara', 'ruta'),
  L('valle-de-bravo', 'estado-de-mexico', 'centro', ['naturaleza', 'aventura', 'descanso'], -100.13, 19.19, 'Valle de Bravo'),
  L('tepoztlan', 'morelos', 'centro', ['pueblos', 'aventura', 'naturaleza'], -99.10, 18.99, 'Tepoztlán'),
  L('real-de-catorce', 'san-luis-potosi', 'centro', ['pueblos', 'cultura', 'aventura'], -100.89, 23.69, 'Real de Catorce'),
  L('taxco', 'guerrero', 'pacifico-sur', ['pueblos', 'cultura'], -99.60, 18.56, 'Taxco'),
  L('puerto-escondido', 'oaxaca', 'pacifico-sur', ['playa', 'aventura'], -97.07, 15.86, 'Puerto Escondido'),
  L('zipolite', 'oaxaca', 'pacifico-sur', ['playa', 'descanso'], -96.52, 15.66, 'Zipolite'),
  L('san-cristobal', 'chiapas', 'pacifico-sur', ['pueblos', 'cultura', 'comida'], -92.64, 16.74, 'San Cristóbal de las Casas', 'ruta'),
  L('bacalar', 'quintana-roo', 'peninsula', ['naturaleza', 'descanso'], -88.39, 18.68, 'Bacalar', 'ruta'),
  L('holbox', 'quintana-roo', 'peninsula', ['playa', 'descanso'], -87.38, 21.52, 'Holbox'),
  L('izamal', 'yucatan', 'peninsula', ['pueblos', 'cultura'], -89.02, 20.93, 'Izamal'),
  L('creel', 'chihuahua', 'norte', ['aventura', 'naturaleza'], -107.63, 27.75, 'Creel', 'ruta'),
  L('todos-santos', 'baja-california-sur', 'noroeste', ['playa', 'pueblos'], -110.22, 23.45, 'Todos Santos'),
  L('mazatlan', 'sinaloa', 'noroeste', ['playa', 'comida'], -106.42, 23.25, 'Mazatlán', 'ruta'),
  L('monterrey', 'nuevo-leon', 'noreste', ['comida', 'cultura'], -100.31, 25.67, 'Monterrey', 'ruta'),
  L('veracruz', 'veracruz', 'golfo', ['playa', 'comida', 'cultura'], -96.13, 19.18, 'Veracruz', 'ruta'),
];
const ids = (l) => l.map((p) => p.id);
const GDL = { lon: -103.35, lat: 20.67 };

test('intereses y zonas: exactamente los del SPEC §8.2, con texto bilingüe y emoji', () => {
  assert.deepEqual(INTERESES.map((i) => [i.id, i.es, i.en, i.emoji]), [
    ['naturaleza', 'Naturaleza', 'Nature', '🌲'], ['playa', 'Playa y mar', 'Beach and sea', '🌊'], ['pueblos', 'Pueblos con encanto', 'Charming towns', '🏘'],
    ['cultura', 'Historia y cultura', 'History and culture', '🏛'], ['comida', 'Comida', 'Food', '🍲'], ['aventura', 'Aventura', 'Adventure', '🧗'], ['descanso', 'Descanso', 'Rest and calm', '🧘'],
  ]);
  assert.deepEqual(ZONAS.map((z) => [z.id, z.es, z.en]), [
    ['noroeste', 'Noroeste', 'Northwest'], ['norte', 'Norte', 'North'], ['noreste', 'Noreste', 'Northeast'], ['occidente', 'Occidente', 'West'],
    ['centro', 'Centro', 'Central'], ['golfo', 'Golfo', 'Gulf'], ['pacifico-sur', 'Pacífico sur', 'South Pacific'], ['peninsula', 'Península', 'Peninsula'],
  ]);
});

test('zonas: los 32 estados del mapa están en una sola zona, y zonaDeEstado lo dice', () => {
  const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
  const todos = Object.values(ESTADOS_POR_ZONA).flat();
  assert.deepEqual([...ZONAS.map((z) => z.id)].sort(), Object.keys(ESTADOS_POR_ZONA).sort());
  assert.equal(new Set(todos).size, todos.length, 'ningún estado en dos zonas');
  assert.deepEqual([...todos].sort(), mapa.estados.map((e) => e.id).sort(), 'los mismos 32 estados que data/mapa-mexico.json');
  assert.equal(zonaDeEstado('jalisco'), 'occidente'); assert.equal(zonaDeEstado('yucatan'), 'peninsula'); assert.equal(zonaDeEstado('torreon'), null);
  assert.equal(zonaDeEstado(undefined), null);
});

test('normalizarTexto: sin acentos, sin mayúsculas, sin signos; lo raro no lanza', () => {
  assert.equal(normalizarTexto('  Peña de BERNAL, Qro.  '), 'pena de bernal qro');
  assert.equal(normalizarTexto('San Cristóbal de las Casas'), 'san cristobal de las casas');
  assert.equal(normalizarTexto('Niño — ¡Ñandú!'), 'nino nandu');
  assert.equal(normalizarTexto('baja-california-sur'), 'baja california sur');
  assert.equal(normalizarTexto(''), ''); assert.equal(normalizarTexto(null), ''); assert.equal(normalizarTexto(undefined), ''); assert.equal(normalizarTexto(42), '42'); assert.equal(normalizarTexto({}), 'object object');
});

test('distanciaKm: gran círculo en km, simétrica y sin NaN', () => {
  const d = distanciaKm(GDL, { lon: -99.13, lat: 19.43 });
  assert.ok(d > 455 && d < 470, `Guadalajara–Ciudad de México ≈ 462 km (dio ${d})`);
  assert.ok(Math.abs(distanciaKm(GDL, LUGARES[0]) - 89.8) < 2, 'Guadalajara–Mazamitla ≈ 90 km');
  assert.equal(distanciaKm(GDL, GDL), 0);
  assert.equal(distanciaKm(GDL, { lon: -99.13, lat: 19.43 }), distanciaKm({ lon: -99.13, lat: 19.43 }, GDL));
  assert.ok(Math.abs(distanciaKm({ lon: 0, lat: 0 }, { lon: 180, lat: 0 }) - Math.PI * 6371.0088) < 1, 'antípodas: media vuelta');
  assert.ok(Math.abs(distanciaKm({ lon: 179, lat: 0 }, { lon: -179, lat: 0 }) - 222.4) < 1, 'cruza la línea de fecha por el lado corto');
  for (const malo of [null, undefined, {}, { lon: 'a', lat: 1 }, { lon: NaN, lat: 1 }, { lon: 1, lat: 91 }, 'x', 5]) { assert.equal(distanciaKm(malo, GDL), Infinity); assert.equal(distanciaKm(GDL, malo), Infinity); }
});

test('filtrar por nombre: sin acentos ni mayúsculas, cada palabra debe estar, Mazamitla se encuentra', () => {
  for (const t of ['mazamitla', 'MAZAMITLA', '  Mazamítla  ', 'MazaMitla']) assert.deepEqual(ids(filtrar(LUGARES, { texto: t })), ['mazamitla'], t);
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'tepoztlan' })), ['tepoztlan'], 'sin acento encuentra «Tepoztlán»');
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'TEPOZTLÁN' })), ['tepoztlan']);
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'san cristobal' })), ['san-cristobal']);
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'valle bravo' })), ['valle-de-bravo'], 'las palabras se buscan por separado');
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'jalisco' })), ['mazamitla', 'tapalpa', 'guadalajara'], 'también por estado, en el orden de la lista');
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'quintana roo' })), ['bacalar', 'holbox']);
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'zzz' })), [], '0 resultados es una lista vacía, no un error');
  assert.equal(filtrar(LUGARES, { texto: 'mazamitla xyz' }).length, 0, 'si una palabra no está, no sale');
  // el nombre en inglés también cuenta
  const con = [{ ...L('x', 'oaxaca', 'pacifico-sur', ['playa'], -96, 16, 'Lugar'), lugar: { es: 'La Bahía', en: 'The Bay' } }];
  assert.equal(filtrar(con, { texto: 'the bay' }).length, 1); assert.equal(filtrar(con, { texto: 'bahia' }).length, 1);
});

test('filtrar sin texto: todo; texto vacío, solo espacios o signos = todo', () => {
  for (const t of [undefined, null, '', '   ', '--', 7]) assert.equal(filtrar(LUGARES, { texto: t }).length, t === 7 ? 0 : LUGARES.length, String(t));
  assert.equal(filtrar(LUGARES).length, LUGARES.length); assert.equal(filtrar(LUGARES, {}).length, LUGARES.length); assert.equal(filtrar(LUGARES, undefined).length, LUGARES.length);
});

test('filtrar por interés: «al menos uno»; ninguno elegido = todos', () => {
  assert.deepEqual(ids(filtrar(LUGARES, { intereses: ['playa'] })), ['puerto-escondido', 'zipolite', 'holbox', 'todos-santos', 'mazatlan', 'veracruz']);
  const playaOPueblos = filtrar(LUGARES, { intereses: ['playa', 'pueblos'] });
  assert.ok(playaOPueblos.every((p) => p.intereses.includes('playa') || p.intereses.includes('pueblos')));
  assert.equal(playaOPueblos.length, new Set([...filtrar(LUGARES, { intereses: ['playa'] }), ...filtrar(LUGARES, { intereses: ['pueblos'] })]).size, 'la unión, sin repetir');
  assert.equal(filtrar(LUGARES, { intereses: [] }).length, LUGARES.length);
  assert.equal(filtrar(LUGARES, { intereses: undefined }).length, LUGARES.length);
  assert.equal(filtrar(LUGARES, { intereses: ['nada-de-esto'] }).length, 0, 'un interés que no existe no deja ninguno');
  assert.equal(filtrar(LUGARES, { intereses: [null, 5, ''] }).length, LUGARES.length, 'basura = no eligió nada');
});

test('filtrar por zona: exacta; sin zona = todo México; una que no existe = 0', () => {
  assert.deepEqual(ids(filtrar(LUGARES, { zona: 'occidente' })), ['mazamitla', 'tapalpa', 'guadalajara']);
  assert.equal(filtrar(LUGARES, { zona: null }).length, LUGARES.length); assert.equal(filtrar(LUGARES, { zona: '' }).length, LUGARES.length); assert.equal(filtrar(LUGARES, { zona: undefined }).length, LUGARES.length);
  assert.equal(filtrar(LUGARES, { zona: 'no-existe' }).length, 0);
  assert.equal(filtrar(LUGARES, { zona: 'Occidente' }).length, 0, 'el id es exacto');
  for (const z of ZONAS) assert.ok(filtrar(LUGARES, { zona: z.id }).length > 0, `la zona ${z.id} tiene lugares de ejemplo`);
});

test('filtrar combinado, sin tocar la lista ni su orden, e ignorando entradas rotas', () => {
  assert.deepEqual(ids(filtrar(LUGARES, { texto: 'jalisco', intereses: ['pueblos'], zona: 'occidente' })), ['mazamitla', 'tapalpa']);
  assert.deepEqual(ids(filtrar(LUGARES, { intereses: ['pueblos', 'playa'], zona: 'noroeste' })), ['todos-santos', 'mazatlan']);
  assert.equal(filtrar(LUGARES, { texto: 'mazamitla', zona: 'peninsula' }).length, 0);
  const copia = JSON.stringify(LUGARES); filtrar(LUGARES, { texto: 'a', intereses: ['playa'], zona: 'norte' }); assert.equal(JSON.stringify(LUGARES), copia);
  const sucia = [null, undefined, 5, 'x', {}, { id: '' }, { ciudad: 'sin id' }, LUGARES[0], { ...LUGARES[0] }, LUGARES[1]];
  assert.deepEqual(ids(filtrar(sucia, {})), ['mazamitla', 'tapalpa'], 'sin id no hay parada; el id repetido sale una vez');
  for (const malo of [null, undefined, 'x', 7, {}]) assert.deepEqual(filtrar(malo, {}), []);
  // paradas sin intereses ni zona (por ejemplo, si el catálogo aún no las trae) no rompen
  assert.deepEqual(filtrar([{ id: 'a', ciudad: 'A' }], { intereses: ['playa'] }), []); assert.equal(filtrar([{ id: 'a', ciudad: 'A' }], {}).length, 1);
});

test('coincidencias: cuántos de los intereses elegidos tiene el lugar', () => {
  const m = LUGARES[0];
  assert.equal(coincidencias(m, ['naturaleza', 'pueblos', 'playa']), 2); assert.equal(coincidencias(m, []), 0); assert.equal(coincidencias(m, ['naturaleza', 'naturaleza']), 1);
  assert.equal(coincidencias(null, ['x']), 0); assert.equal(coincidencias({ id: 'a' }, ['x']), 0); assert.equal(coincidencias(m, 'naturaleza'), 0);
});

test('ordenar: más coincidencias primero y luego más cerca; km reales; empates por id', () => {
  const r = ordenar(LUGARES, { intereses: ['pueblos', 'naturaleza'], desde: GDL });
  assert.equal(r.length, LUGARES.length);
  for (let i = 1; i < r.length; i++) {
    const a = r[i - 1], b = r[i];
    assert.ok(a.coincidencias > b.coincidencias || (a.coincidencias === b.coincidencias && (a.km < b.km || (a.km === b.km && a.parada.id < b.parada.id))), `${a.parada.id} antes que ${b.parada.id}`);
  }
  const dos = LUGARES.filter((p) => p.intereses.includes('pueblos') && p.intereses.includes('naturaleza')).sort((x, y) => distanciaKm(GDL, x) - distanciaKm(GDL, y)).map((p) => p.id);
  assert.deepEqual(r.slice(0, dos.length).map((f) => f.parada.id), dos, 'primero las que tienen los dos intereses, de la más cercana a la más lejana');
  const fila = r.find((f) => f.parada.id === 'mazamitla'); assert.equal(fila.coincidencias, 2); assert.ok(Math.abs(fila.km - distanciaKm(GDL, LUGARES[0])) < 1e-9);
  // sin intereses: solo cuenta la cercanía; la primera es la que está en el mismo sitio
  const c = ordenar(LUGARES, { desde: GDL }); assert.equal(c[0].parada.id, 'guadalajara'); assert.equal(c[0].km, 0); assert.ok(c.every((f) => f.coincidencias === 0));
  // sin saber desde dónde: km nulo (nunca NaN) y orden estable por id
  const s = ordenar(LUGARES, {}); assert.ok(s.every((f) => f.km === null)); assert.deepEqual(ids(s.map((f) => f.parada)), ids(LUGARES).sort());
  // una parada sin coordenadas va después de las que sí tienen distancia
  const mix = ordenar([{ id: 'a' }, { id: 'b', lon: -103, lat: 20 }], { desde: GDL }); assert.deepEqual(mix.map((f) => [f.parada.id, f.km === null]), [['b', false], ['a', true]]);
  assert.deepEqual(ordenar(null, {}), []); assert.deepEqual(ordenar([], { desde: GDL }), []);
});

test('Armar mi viaje: lugares distintos que encajan, la ruta empieza por el más cercano y sigue por vecino más cercano', () => {
  const viaje = armarViaje(LUGARES, { intereses: ['pueblos', 'naturaleza'], desde: GDL, semilla: 7 });
  assert.ok(viaje.length >= 3 && viaje.length <= 5, `3 a 5 lugares (dio ${viaje.length})`);
  assert.equal(new Set(viaje).size, viaje.length, 'nunca repite');
  const lugares = viaje.map((id) => LUGARES.find((p) => p.id === id));
  assert.ok(lugares.every((p) => p.intereses.some((i) => ['pueblos', 'naturaleza'].includes(i))), 'todos encajan con lo que eligió');
  // el primero es el más cercano de los elegidos y cada siguiente es el más cercano de los que faltaban
  let aqui = GDL, resto = lugares.slice();
  for (const id of viaje) { const mejor = resto.reduce((a, b) => (distanciaKm(aqui, b) < distanciaKm(aqui, a) ? b : a)); assert.equal(id, mejor.id, 'vecino más cercano'); aqui = mejor; resto = resto.filter((p) => p !== mejor); }
  // zona: todo dentro de ella
  assert.ok(armarViaje(LUGARES, { zona: 'pacifico-sur', desde: GDL }).every((id) => LUGARES.find((p) => p.id === id).zona === 'pacifico-sur'));
});

test('Armar mi viaje: Mazamitla entra cuando se pide pueblos mágicos en Occidente', () => {
  const v = armarViaje(LUGARES, { intereses: ['pueblos'], zona: 'occidente', desde: GDL });
  assert.deepEqual([...v].sort(), ['mazamitla', 'tapalpa'], 'solo los que encajan, aunque haya menos de 3');
  const cerca = [LUGARES[0], LUGARES[1]].sort((a, b) => distanciaKm(GDL, a) - distanciaKm(GDL, b))[0].id; assert.equal(v[0], cerca, 'el más cercano a Guadalajara va primero');
});

test('Armar mi viaje: los que ya tienen sello van al final, y solo entran si no alcanzan los nuevos', () => {
  const todos = armarViaje(LUGARES, { intereses: ['playa', 'pueblos', 'naturaleza'], desde: GDL, max: 20 });
  const con = { mazamitla: { fecha: 'x' }, tepoztlan: { fecha: 'x' } };
  const v = armarViaje(LUGARES, { intereses: ['playa', 'pueblos', 'naturaleza'], desde: GDL, max: 20, sellos: con });
  assert.equal(v.length, todos.length); assert.deepEqual([...v].sort(), [...todos].sort(), 'los mismos lugares');
  assert.deepEqual(v.slice(-2).sort(), ['mazamitla', 'tepoztlan'], 'los sellados, al final');
  const corto = armarViaje(LUGARES, { intereses: ['playa', 'pueblos', 'naturaleza'], desde: GDL, max: 3, sellos: con });
  assert.ok(corto.length === 3 && !corto.includes('mazamitla') && !corto.includes('tepoztlan'), 'si hay nuevos de sobra, no se repite uno ya visto');
  const solo2 = armarViaje(LUGARES.filter((p) => ['mazamitla', 'tepoztlan', 'taxco'].includes(p.id)), { desde: GDL, max: 3, sellos: { mazamitla: {}, tepoztlan: {} } });
  assert.equal(solo2[0], 'taxco'); assert.equal(solo2.length, 3, 'completa con los ya vistos si no hay más');
  for (const raro of [null, undefined, 'x', 7, []]) assert.ok(Array.isArray(armarViaje(LUGARES, { desde: GDL, sellos: raro })));
});

test('Armar mi viaje: con pocos candidatos devuelve los que haya; con ninguno, lista vacía', () => {
  assert.deepEqual(armarViaje(LUGARES, { intereses: ['comida'], zona: 'peninsula' }), []);
  assert.deepEqual(armarViaje(LUGARES, { zona: 'no-existe' }), []);
  assert.deepEqual(armarViaje(LUGARES, { intereses: ['nada'] }), []);
  assert.deepEqual(armarViaje([], {}), []); assert.deepEqual(armarViaje(null, {}), []); assert.deepEqual(armarViaje(undefined), []);
  assert.deepEqual(armarViaje([LUGARES[0]], { desde: GDL }), ['mazamitla']);
  assert.deepEqual(armarViaje(LUGARES, { intereses: ['comida'], desde: GDL, max: 20 }).sort(), ['guadalajara', 'mazatlan', 'monterrey', 'san-cristobal', 'veracruz'], 'todos los de comida, aunque sean menos de max');
});

test('Armar mi viaje: max, ningún interés = todos, y entradas raras', () => {
  assert.equal(armarViaje(LUGARES, { desde: GDL }).length, 5, 'por defecto 5');
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: 3 }).length, 3);
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: 0 }).length, 0);
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: -4 }).length, 0);
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: NaN }).length, 5);
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: 2.9 }).length, 2);
  assert.equal(armarViaje(LUGARES, { desde: GDL, max: 500 }).length, LUGARES.length, 'nunca más de los que hay');
  assert.equal(armarViaje(LUGARES, { desde: GDL, intereses: [] }).length, 5);
  for (const desde of [null, undefined, {}, { lon: 'x', lat: 1 }, 'x']) { const v = armarViaje(LUGARES, { desde, intereses: ['playa'], semilla: 3 }); assert.ok(v.length > 0 && new Set(v).size === v.length, `desde ${JSON.stringify(desde)}`); }
  assert.deepEqual(armarViaje(LUGARES, { desde: GDL, excluir: ids(LUGARES).slice(0, 14), max: 5 }).sort(), ids(LUGARES).slice(14).sort(), 'excluir saca esos ids (sirve para «Cambiar uno»)');
});

test('Armar mi viaje: determinista con la semilla, sin depender del orden de la lista, y otra semilla da otro viaje', () => {
  const op = { intereses: ['naturaleza', 'playa', 'pueblos', 'cultura'], desde: GDL, max: 4 };
  assert.deepEqual(armarViaje(LUGARES, { ...op, semilla: 11 }), armarViaje(LUGARES, { ...op, semilla: 11 }));
  const al = crearAzar(5), revuelta = mezclarCon(LUGARES, al);
  assert.notDeepEqual(ids(revuelta), ids(LUGARES), 'la lista sí cambió de orden');
  for (const s of [1, 2, 3, 99]) assert.deepEqual(armarViaje(revuelta, { ...op, semilla: s }), armarViaje(LUGARES, { ...op, semilla: s }), `semilla ${s}`);
  assert.deepEqual(armarViaje(LUGARES, op), armarViaje(LUGARES, { ...op, semilla: 1 }), 'sin semilla = semilla 1');
  assert.deepEqual(armarViaje(LUGARES, { ...op, semilla: 'abc' }), armarViaje(LUGARES, { ...op, semilla: 'abc' }), 'la semilla puede ser texto');
  const distintos = new Set(); for (let s = 0; s < 25; s++) distintos.add(armarViaje(LUGARES, { ...op, semilla: s }).slice().sort().join(','));
  assert.ok(distintos.size >= 4, `varias semillas dan viajes distintos (dieron ${distintos.size})`);
  // sin saber desde dónde sale, también es determinista y no depende del orden
  const sin = { intereses: ['naturaleza', 'playa'], max: 4 };
  assert.deepEqual(armarViaje(LUGARES, { ...sin, semilla: 9 }), armarViaje(revuelta, { ...sin, semilla: 9 }));
  // Math.random no se usa: aunque se invente otro, el resultado es el mismo
  const mr = Math.random; Math.random = () => 0.123; const a = armarViaje(LUGARES, { ...op, semilla: 4 }); Math.random = () => 0.987; const b = armarViaje(LUGARES, { ...op, semilla: 4 }); Math.random = mr;
  assert.deepEqual(a, b);
});

test('Armar mi viaje: con la lista sucia (ids repetidos, entradas rotas) nunca repite ni lanza', () => {
  const sucia = [...LUGARES, ...LUGARES, null, 4, { id: 'sin-coords', intereses: ['playa'], zona: 'golfo', ciudad: 'Sin coordenadas' }];
  for (let s = 0; s < 10; s++) { const v = armarViaje(sucia, { intereses: ['playa'], desde: GDL, semilla: s, max: 6 }); assert.equal(new Set(v).size, v.length); assert.ok(v.every((id) => typeof id === 'string')); }
  assert.ok(armarViaje(sucia, { zona: 'golfo', desde: GDL }).includes('sin-coords'), 'un lugar sin coordenadas puede entrar, solo que no tiene distancia');
});

test('azar con semilla: repetible, entre 0 y 1, y mezclar no pierde ni inventa elementos', () => {
  const a = crearAzar(42), b = crearAzar(42), c = crearAzar(43);
  const sa = Array.from({ length: 5 }, a), sb = Array.from({ length: 5 }, b), sc = Array.from({ length: 5 }, c);
  assert.deepEqual(sa, sb); assert.notDeepEqual(sa, sc); assert.ok(sa.every((x) => x >= 0 && x < 1));
  assert.equal(semillaNum('a', 'bc'), semillaNum('a', 'bc')); assert.notEqual(semillaNum('ab', 'c'), semillaNum('a', 'bc')); assert.equal(semillaNum(NaN), semillaNum(0)); assert.equal(typeof semillaNum(undefined), 'number');
  const orig = [1, 2, 3, 4, 5, 6, 7, 8]; const m = mezclarCon(orig, crearAzar(1));
  assert.deepEqual([...m].sort(), orig); assert.deepEqual(orig, [1, 2, 3, 4, 5, 6, 7, 8], 'no toca el original');
  // reparto parejo (sanidad): 6000 tiradas en 6 cajas
  const az = crearAzar(2026), cajas = Array(6).fill(0); for (let i = 0; i < 6000; i++) cajas[Math.floor(az() * 6)]++;
  assert.ok(cajas.every((n) => n > 850 && n < 1150), cajas.join(','));
});

test('rendimiento: 600 lugares se filtran y se arma el viaje al instante', () => {
  const muchos = Array.from({ length: 600 }, (_, i) => L(`lugar-${i}`, 'jalisco', ZONAS[i % 8].id, [INTERESES[i % 7].id, INTERESES[(i * 3) % 7].id], -110 + (i % 40) * 0.5, 16 + (i % 25) * 0.4, `Ciudad ${i}`));
  const t0 = performance.now(); for (let k = 0; k < 20; k++) { filtrar(muchos, { texto: 'ciudad 1', intereses: ['playa'], zona: 'norte' }); armarViaje(muchos, { intereses: ['naturaleza'], desde: GDL, semilla: k }); }
  assert.ok(performance.now() - t0 < 1500, 'menos de 1,5 s para 20 rondas');
});

// ---------- Datos reales (solo si ya existen y son válidos; si no, esta prueba se salta) ----------
const archivoDestinos = join(R, 'scripts/datos/camino-destinos/destinos.json');
let reales = null;
try {
  if (existsSync(archivoDestinos)) {
    const cat = JSON.parse(readFileSync(archivoDestinos, 'utf8'));
    const base = JSON.parse(readFileSync(join(R, 'scripts/datos/camino/base.json'), 'utf8'));
    if (Array.isArray(cat.paradas) && cat.paradas.length && Array.isArray(base.paradas)) {
      const principales = cat.principales || {};
      reales = base.paradas.map((b) => ({ ...b, nivel: 'ruta', ...(principales[b.id] || {}) })).concat(cat.paradas.map((d) => ({ ...d, nivel: 'destino' })));
    }
  }
} catch { reales = null; }

test('datos reales: Mazamitla se encuentra, cada interés y zona dan resultados y el viaje funciona', { skip: !reales ? 'todavía no hay scripts/datos/camino-destinos/destinos.json válido' : false }, () => {
  for (const t of ['mazamitla', 'MAZAMITLA', 'Mazamítla']) assert.ok(filtrar(reales, { texto: t }).some((p) => p.id === 'mazamitla'), t);
  const m = reales.find((p) => p.id === 'mazamitla');
  if (m) { assert.equal(m.zona, 'occidente'); assert.ok(zonaDeEstado(m.estado) === m.zona); assert.ok(m.intereses.includes('pueblos') || m.intereses.includes('naturaleza')); }
  for (const i of INTERESES) assert.ok(filtrar(reales, { intereses: [i.id] }).length >= 3, `interés ${i.id}`);
  for (const z of ZONAS) assert.ok(filtrar(reales, { zona: z.id }).length >= 3, `zona ${z.id}`);
  for (const p of reales.filter((x) => x.zona)) assert.equal(zonaDeEstado(p.estado), p.zona, `${p.id}: zona coherente con su estado`);
  for (const z of ZONAS) { const v = armarViaje(reales, { intereses: ['naturaleza', 'pueblos'], zona: z.id, desde: GDL, semilla: 3 }); assert.equal(new Set(v).size, v.length); }
  const v = armarViaje(reales, { intereses: ['naturaleza', 'pueblos'], zona: 'occidente', desde: GDL, semilla: 1 });
  assert.ok(v.length >= 1 && v.length <= 5, 'un viaje por Occidente con naturaleza y pueblos');
});
