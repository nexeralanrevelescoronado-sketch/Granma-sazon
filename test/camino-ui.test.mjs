// Lógica pura de la interfaz de «El camino por México» (js/camino/ui.js y js/camino/plano.js): joystick, teclas, textos del HUD, tarjetas de
// «Elige tu destino», viaje con respaldo, sesión de misión, foco, mapa plano. Sin navegador: lo que toca el DOM se prueba aparte con Playwright.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import {
  vectorJoystick, posicionPerilla, entradaAMundo, teclaDireccion, vectorTeclas, redondearKm, miles, textoFaltan, textoRumbo, textoDistancia, textoSellos,
  nombreDeLugar, lonLatDelJugador, recortar, porQue, resumenResultados, sugerenciaVacia, armarTarjetas, limpiarIntereses, alternarInteres, alternarZona,
  proponerConRespaldo, reemplazarEn, recetaDe, leccionesDe, hablaVisibleAntes, crearSesionMision, cicloEnfoque, modoHoja, fechaCorta, ANCHO_LATERAL, ZONA_MUERTA_JOY,
  TIPO_LUGAR, nombreTipo, teclaAccion, estadoVehiculo, avisoVehiculo, anuncioVehiculo, VIAJEROS, anuncioViajero, TIPOS_VEHICULO,
} from '../js/camino/ui.js';
import {
  anilloAPath, geometriaEstados, lineaAPath, limitarCentro, escalaAjustada, escalaSeguir, mundoAPantalla, pantallaAMundo, anclarZoom, crearRepartidor, ajustarZonasTactiles,
  crearMiniMapa, colorDe, COLORES_ESTADO, COLOR_DEFECTO, ANCHO, FONDO,
} from '../js/camino/plano.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
const cercano = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≉ ${b}`);

/* ------------------------------------------------------------------ joystick y teclas */
test('joystick: zona muerta, magnitud sin brinco y nunca NaN', () => {
  assert.deepEqual(vectorJoystick(0, 0, 60), { x: 0, y: 0, mag: 0 });
  assert.equal(vectorJoystick(3, 3, 60).mag, 0, 'el temblor del pulgar no cuenta');
  const v = vectorJoystick(60, 0, 60);
  cercano(v.x, 1); cercano(v.mag, 1);
  const medio = vectorJoystick(0, 40, 60);
  assert.ok(medio.y > 0 && medio.y < 1 && medio.x === 0);
  const fuera = vectorJoystick(900, 900, 60);
  cercano(Math.hypot(fuera.x, fuera.y), 1);
  for (const r of [0, -5, NaN, Infinity, undefined]) assert.deepEqual(vectorJoystick(10, 10, r), { x: 0, y: 0, mag: 0 });
  assert.deepEqual(vectorJoystick(NaN, undefined, 60), { x: 0, y: 0, mag: 0 });
  const justo = vectorJoystick(ZONA_MUERTA_JOY * 60, 0, 60);
  assert.equal(justo.mag, 0);
});
test('perilla: sigue al dedo y no sale de la base', () => {
  assert.deepEqual(posicionPerilla(10, -20, 60), { x: 10, y: -20 });
  const p = posicionPerilla(300, 0, 60);
  cercano(p.x, 60); assert.equal(p.y, 0);
  assert.deepEqual(posicionPerilla(5, 5, 0), { x: 0, y: 0 });
  assert.deepEqual(posicionPerilla(NaN, 5, 60), { x: 0, y: 5 });
});
test('entrada de pantalla a mundo: arriba es el norte (−z) y gira con el rumbo', () => {
  const a = entradaAMundo({ x: 0, y: -1 }, 0);
  cercano(a.x, 0); cercano(a.z, -1);
  const b = entradaAMundo({ x: 1, y: 0 }, 0);
  cercano(b.x, 1); cercano(b.z, 0);
  const c = entradaAMundo({ x: 0, y: -1 }, Math.PI / 2);
  cercano(c.x, 1); cercano(c.z, 0);
  const d = entradaAMundo({ x: 0.6, y: -0.8 }, 1.234);
  cercano(Math.hypot(d.x, d.z), 1);
  assert.deepEqual(entradaAMundo(null, NaN), { x: 0, z: 0 });
  const sal = { x: 9, z: 9 };
  assert.equal(entradaAMundo({ x: 1, y: 0 }, 0, sal), sal, 'reutiliza el objeto de salida');
  assert.equal(Object.is(entradaAMundo({ x: 0, y: 0 }, 0).z, -0), false, 'sin −0');
});
test('teclas: flechas y WASD, opuestas se cancelan y la diagonal no corre más', () => {
  assert.equal(teclaDireccion({ key: 'ArrowLeft' }), 'izq');
  assert.equal(teclaDireccion({ key: 'W' }), 'arr');
  assert.equal(teclaDireccion({ key: 'd' }), 'der');
  assert.equal(teclaDireccion({ key: 'q' }), null);
  assert.equal(teclaDireccion(null), null);
  assert.equal(teclaDireccion({ key: 'constructor' }), null);
  assert.deepEqual(vectorTeclas(new Set(['izq', 'der'])), { x: 0, y: 0 });
  assert.deepEqual(vectorTeclas(new Set(['der'])), { x: 1, y: 0 });
  const dg = vectorTeclas(new Set(['der', 'arr']));
  cercano(Math.hypot(dg.x, dg.y), 1); assert.ok(dg.y < 0);
  assert.deepEqual(vectorTeclas(['aba']), { x: 0, y: 1 });
  assert.deepEqual(vectorTeclas(null), { x: 0, y: 0 });
  const sal = { x: 5, y: 5 };
  assert.equal(vectorTeclas(new Set(), sal), sal); assert.deepEqual(sal, { x: 0, y: 0 });
});

/* ------------------------------------------------------------------ textos del HUD */
test('kilómetros: redondeo, miles y «ya casi llegas»', () => {
  assert.equal(redondearKm(0.4), 0); assert.equal(redondearKm(12.4), 12); assert.equal(redondearKm(123), 125); assert.equal(redondearKm(1234), 1230);
  for (const x of [NaN, -3, Infinity, null, undefined, '5']) assert.equal(redondearKm(x), null);
  assert.equal(miles(1234567), '1,234,567'); assert.equal(miles(NaN), '0'); assert.equal(miles(999), '999');
  assert.deepEqual(textoFaltan(0.2), { es: 'ya casi llegas', en: 'almost there' });
  assert.deepEqual(textoFaltan(12), { es: 'faltan ~12 km', en: '~12 km to go' });
  assert.equal(textoFaltan(NaN), null);
  assert.equal(textoRumbo('Mazamitla', 12).es, 'Rumbo a Mazamitla · faltan ~12 km');
  assert.equal(textoRumbo('', NaN).es, 'Rumbo a …');
  assert.equal(textoDistancia(1500).es, 'a ~1,500 km'); assert.equal(textoDistancia(0).es, 'aquí mismo'); assert.equal(textoDistancia(null), null);
});
test('sellos y lugar: singular, cero y sin datos', () => {
  assert.deepEqual(textoSellos({ sellos: 1, total: 20 }), { corto: '1 / 20', es: '1 sello de 20', en: '1 of 20 stamps' });
  assert.equal(textoSellos({ sellos: 0, total: 0 }).corto, '0 / 0');
  assert.equal(textoSellos({ sellos: 0, total: 1 }).en, '0 of 1 stamp');
  assert.equal(textoSellos(null).corto, '0 / 0'); assert.equal(textoSellos({ sellos: NaN, total: -4 }).corto, '0 / 0');
  assert.equal(nombreDeLugar({ ciudad: 'Mazamitla' }).es, 'Mazamitla');
  assert.equal(nombreDeLugar({ estado: { es: 'Jalisco' } }).en, 'Jalisco');
  assert.deepEqual(nombreDeLugar(), { es: 'En el mar', en: 'At sea' });
  assert.equal(resumenResultados(1).es, '1 lugar encontrado'); assert.equal(resumenResultados(0).es, '0 lugares encontrados'); assert.equal(resumenResultados(NaN).en, '0 places found');
});
test('recortar y porQue: en palabra completa, con «…», sin romper con basura', () => {
  assert.equal(recortar('hola   mundo'), 'hola mundo');
  const largo = 'Aquí hay una historia larguísima de un pueblo que huele a café recién molido y a pan de la mañana, con calles de piedra y balcones de madera';
  const r = recortar(largo, 60);
  assert.ok(r.length <= 61 && r.endsWith('…') && !/\s…$/.test(r)); assert.ok(largo.startsWith(r.slice(0, -1)));
  assert.equal(recortar(undefined), ''); assert.equal(recortar(null, 5), '');
  assert.deepEqual(porQue(null), { es: '', en: '' });
  assert.equal(porQue({ es: 'Hola', en: 'Hi' }).en, 'Hi');
});
test('sugerencia vacía: dice qué quitar', () => {
  assert.match(sugerenciaVacia({ texto: 'zzz' }).es, /otra palabra/);
  assert.match(sugerenciaVacia({ zona: 'norte', intereses: ['playa'] }).es, /mezcla/);
  assert.match(sugerenciaVacia({ zona: 'norte' }).es, /Todo México/);
  assert.match(sugerenciaVacia({ intereses: ['a', 'b'] }).es, /uno de los intereses/);
  assert.ok(sugerenciaVacia().es && sugerenciaVacia(null).en);
});
test('lonLatDelJugador: parte de la parada más cercana', () => {
  const puntos = [{ x: 0, z: 0, lon: -100, lat: 20 }, { x: 10, z: 0, lon: -99, lat: 20 }, { x: NaN, z: 0, lon: 0, lat: 0 }];
  const a = lonLatDelJugador({ x: 0.1, z: 0 }, puntos);
  assert.ok(Math.abs(a.lon + 100) < 0.05 && Math.abs(a.lat - 20) < 0.05);
  assert.equal(lonLatDelJugador({ x: 0, z: 0 }, []), null); assert.equal(lonLatDelJugador(null, null), null);
  assert.ok(Number.isFinite(lonLatDelJugador({ x: 3, z: 3 }, puntos, NaN).lat));
});

/* ------------------------------------------------------------------ tarjetas, filtros y viaje */
const P = [
  { id: 'mazamitla', ciudad: 'Mazamitla', estado: 'jalisco', zona: 'occidente', nivel: 'destino', intereses: ['pueblos', 'naturaleza'], lon: -103.02, lat: 19.91, intro: { es: 'Un pueblo de cabañas entre pinos.', en: 'A cabin town among pines.' } },
  { id: 'oaxaca', ciudad: 'Oaxaca', estado: 'oaxaca', zona: 'pacifico-sur', nivel: 'ruta', intereses: ['comida', 'cultura'], lon: -96.72, lat: 17.06, intro: { es: 'Mole y mezcal.', en: 'Mole and mezcal.' } },
  { id: 'cancun', ciudad: 'Cancún', estado: 'quintana-roo', zona: 'peninsula', nivel: 'ruta', intereses: ['playa'], lon: -86.85, lat: 21.16 },
  { id: 'sin-nada', estado: 'x' }, { id: '' }, null,
];
const estados = new Map([['jalisco', { es: 'Jalisco', en: 'Jalisco' }]]);
test('armarTarjetas: búsqueda sin acentos, filtros, orden por cercanía y datos raros', () => {
  const t = armarTarjetas(P, { texto: 'MAZAMITLA' }, { estados });
  assert.equal(t.total, 1); assert.equal(t.tarjetas[0].id, 'mazamitla'); assert.equal(t.tarjetas[0].estado.es, 'Jalisco'); assert.equal(t.tarjetas[0].por.en, 'A cabin town among pines.');
  assert.equal(armarTarjetas(P, { texto: 'cancun' }).total, 1, 'sin acentos');
  assert.equal(armarTarjetas(P, { texto: 'Cancún' }).total, 1);
  assert.equal(armarTarjetas(P, { zona: 'peninsula' }).tarjetas[0].id, 'cancun');
  assert.equal(armarTarjetas(P, { intereses: ['comida', 'playa'] }).total, 2);
  const cerca = armarTarjetas(P, {}, { desde: { lon: -103, lat: 20 } });
  assert.equal(cerca.tarjetas[0].id, 'mazamitla'); assert.equal(cerca.tarjetas[0].distancia.es, 'a ~35 km'.replace('35', String(redondearKm(cerca.tarjetas[0].km))));
  const sin = cerca.tarjetas.find((x) => x.id === 'sin-nada');
  assert.equal(sin.km, null); assert.equal(sin.distancia, null); assert.equal(sin.ciudad, 'Sin Nada'); assert.equal(sin.estado.es, 'X');
  assert.equal(armarTarjetas(null, null).total, 0); assert.equal(armarTarjetas(P, { texto: 'zzzz' }).total, 0);
  const s = armarTarjetas(P, {}, { sello: (id) => ({ sello: id === 'oaxaca', estrellas: 9 }) }).tarjetas.find((x) => x.id === 'oaxaca');
  assert.equal(s.sello, true); assert.equal(s.estrellas, 3); assert.equal(s.nivel, 'ruta');
  assert.ok(armarTarjetas(P, { intereses: ['pueblos', 'naturaleza', 'xx'] }).tarjetas[0].intereses.length <= 3);
});
test('intereses y zona: interruptores con ids válidos', () => {
  assert.deepEqual(limpiarIntereses(['playa', 'playa', 'inventado', 3, null]), ['playa']);
  assert.deepEqual(limpiarIntereses('playa'), []);
  assert.deepEqual(alternarInteres(['playa'], 'comida'), ['playa', 'comida']);
  assert.deepEqual(alternarInteres(['playa', 'comida'], 'playa'), ['comida']);
  assert.deepEqual(alternarInteres(['playa'], 'nada'), ['playa']);
  assert.equal(alternarZona(null, 'norte'), 'norte'); assert.equal(alternarZona('norte', 'norte'), null); assert.equal(alternarZona('norte', 'luna'), 'norte'); assert.equal(alternarZona(undefined, 'luna'), null);
});
test('armar mi viaje con respaldo: ensancha zona, luego intereses, y lo dice', () => {
  const llamadas = [];
  const arma = (o) => { llamadas.push(o); return o.zona === 'norte' || o.intereses.length ? [] : ['a', 'b', 'a']; };
  const r = proponerConRespaldo(arma, ['playa'], 'norte');
  assert.deepEqual(r.ids, ['a', 'b']); assert.equal(r.ampliado, 'todo'); assert.equal(llamadas.length, 4);
  assert.deepEqual(proponerConRespaldo(() => ['x'], [], null), { ids: ['x'], ampliado: null });
  assert.deepEqual(proponerConRespaldo(() => [], ['playa'], 'norte'), { ids: [], ampliado: null });
  assert.deepEqual(proponerConRespaldo(() => { throw new Error('x'); }, [], null), { ids: [], ampliado: null });
  assert.equal(proponerConRespaldo((o) => (o.zona ? [] : ['z']), ['playa'], 'norte').ampliado, 'zona');
  assert.deepEqual(proponerConRespaldo(() => [1, null, 'ok'], [], null).ids, ['ok']);
});
test('reemplazarEn: cambia uno, nunca repite ni se sale', () => {
  assert.deepEqual(reemplazarEn(['a', 'b', 'c'], 1, 'z'), ['a', 'z', 'c']);
  assert.deepEqual(reemplazarEn(['a', 'b'], 1, 'a'), ['a', 'b']);
  for (const i of [-1, 2, 1.5, NaN, '0']) assert.deepEqual(reemplazarEn(['a', 'b'], i, 'z'), ['a', 'b']);
  assert.deepEqual(reemplazarEn(['a'], 0, ''), ['a']); assert.deepEqual(reemplazarEn(null, 0, 'z'), []);
  const o = ['a']; reemplazarEn(o, 0, 'z'); assert.deepEqual(o, ['a'], 'no toca el original');
});
test('receta y lecciones de la postal', () => {
  assert.deepEqual(recetaDe({ comer: [{ nombre: 'x' }, { receta: 'mole-poblano' }], region: 'sur' }), { id: 'mole-poblano', grupo: 'sur', href: '#/receta/mole-poblano/sur' });
  assert.equal(recetaDe({ comer: [{ receta: '../x' }] }), null); assert.equal(recetaDe({}), null); assert.equal(recetaDe(null), null);
  assert.equal(recetaDe({ comer: [{ receta: 'a' }], region: '<b>' }).href, '#/receta/a');
  assert.deepEqual(leccionesDe({ granma: [3, 'x', -1, 2.5, 7] }), [{ id: 3, href: '#/leccion/3' }, { id: 7, href: '#/leccion/7' }]);
  assert.deepEqual(leccionesDe(null), []);
});
test('hablaVisibleAntes: no regala la respuesta', () => {
  assert.equal(hablaVisibleAntes({ habla: { texto: 'Hola' }, enunciado: { es: 'Di «hola»', en: 'Say hello' } }), true);
  assert.equal(hablaVisibleAntes({ habla: { texto: 'taco' }, enunciado: { es: '¿Qué es esto?', en: 'What is this?' } }), false);
  assert.equal(hablaVisibleAntes({}), false); assert.equal(hablaVisibleAntes(null), false);
});

/* ------------------------------------------------------------------ misión, foco y hojas */
const QS = [
  { id: 'q1', enunciado: { es: 'a', en: 'a' }, opciones: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], correcta: 'b' },
  { id: 'q2', enunciado: { es: 'b', en: 'b' }, opciones: [{ id: 'x' }, { id: 'y' }], correcta: 'x' },
];
test('sesión de misión: acierto a la primera cuenta, error se reintenta sin castigo', () => {
  const s = crearSesionMision([...QS, null, { opciones: [] }, 7]);
  assert.equal(s.total, 2); assert.equal(s.terminada, false);
  assert.equal(s.responder('a').ok, false); assert.deepEqual(s.erradas(), ['a']);
  assert.equal(s.responder('a').ignorada, true, 'repetir el mismo error no hace nada');
  assert.equal(s.responder('zzz').ignorada, true);
  const r = s.responder('b'); assert.equal(r.ok, true); assert.equal(r.aLaPrimera, false); assert.equal(s.indice, 1); assert.deepEqual(s.erradas(), []);
  const f = s.responder('x'); assert.equal(f.aLaPrimera, true); assert.equal(f.termino, true); assert.equal(s.terminada, true);
  assert.deepEqual(s.resultado(), { aciertosALaPrimera: 1, total: 2 }); assert.equal(s.perfecta, false);
  assert.equal(s.actual(), null); assert.equal(s.responder('x').ignorada, true);
  const p = crearSesionMision(QS); p.responder('b'); p.responder('x'); assert.equal(p.perfecta, true);
  const v = crearSesionMision(null); assert.equal(v.total, 0); assert.equal(v.terminada, true); assert.equal(v.perfecta, false);
});
test('ciclo del foco y modo de la hoja', () => {
  assert.equal(cicloEnfoque(3, 2, false), 0); assert.equal(cicloEnfoque(3, 0, true), 2); assert.equal(cicloEnfoque(3, 0, false), 1);
  assert.equal(cicloEnfoque(3, -1, false), 0); assert.equal(cicloEnfoque(3, null, true), 2); assert.equal(cicloEnfoque(3, 9, false), 0);
  assert.equal(cicloEnfoque(0, 0, false), -1); assert.equal(cicloEnfoque(NaN, 0, false), -1); assert.equal(cicloEnfoque(1, 0, false), 0);
  assert.equal(modoHoja(390), 'inferior'); assert.equal(modoHoja(ANCHO_LATERAL), 'lateral'); assert.equal(modoHoja(1280), 'lateral'); assert.equal(modoHoja(NaN), 'inferior'); assert.equal(modoHoja(), 'inferior');
});
test('fechas cortas en los dos idiomas', () => {
  assert.equal(fechaCorta('2026-12-03', 'es'), '3 dic 2026'); assert.equal(fechaCorta('2026-12-03', 'en'), 'Dec 3, 2026');
  assert.equal(fechaCorta('2026-12-03T10:00:00Z', 'es'), '3 dic 2026');
  for (const x of ['', null, undefined, 'ayer', '2026-13-45x']) assert.ok(typeof fechaCorta(x) === 'string');
  assert.equal(fechaCorta('nada'), '');
});

/* ------------------------------------------------------------------ mapa plano */
test('anillos y estados: 32 estados con su trazo', () => {
  assert.equal(anilloAPath([0, 0, 10000, 0]), ''); assert.equal(anilloAPath(null), ''); assert.equal(anilloAPath([0, 0, 1, 1, NaN, 2]), '');
  const d = anilloAPath([0, 0, 10000, 0, 10000, 6400]);
  assert.match(d, /^M-80 -51\.2L80 -51\.2L80 /); assert.ok(d.endsWith('Z'));
  const g = geometriaEstados(mapa);
  assert.equal(g.estados.length, 32); assert.ok(g.todo.length > 1000);
  for (const e of g.estados) { assert.ok(e.d.startsWith('M') && !/NaN/.test(e.d)); assert.match(e.color, /^#[0-9a-f]{6}$/i); }
  assert.deepEqual(geometriaEstados(null), { estados: [], todo: '' }); assert.equal(geometriaEstados({ estados: [null, { id: 3 }, { id: 'x', anillos: 'no' }] }).estados.length, 0);
  assert.equal(lineaAPath([[0, 0]]), ''); assert.equal(lineaAPath([[0, 0], { x: 1, z: 2 }, [NaN, 1]]), 'M0 0L1 2'); assert.equal(lineaAPath(null), '');
});
test('colores de bioma: los 32 estados y sin deriva respecto de mundo.js', () => {
  const fuente = readFileSync(join(R, 'js/camino/mundo.js'), 'utf8');
  const enMundo = {};
  for (const m of fuente.matchAll(/'?([a-z][a-z-]*)'?:\s*\{\s*h:\s*[\d.]+,\s*b:\s*'[a-z]+',\s*c:\s*'(#[0-9a-f]{6})'/gi)) enMundo[m[1]] = m[2].toLowerCase();
  assert.equal(Object.keys(enMundo).length, 32, 'mundo.js trae los 32');
  assert.deepEqual(Object.keys(COLORES_ESTADO).sort(), Object.keys(enMundo).sort());
  for (const [id, c] of Object.entries(enMundo)) assert.equal(COLORES_ESTADO[id].toLowerCase(), c, `color de ${id}`);
  for (const e of mapa.estados) assert.ok(COLORES_ESTADO[e.id], `el mapa trae ${e.id}`);
  assert.equal(colorDe('toString'), COLOR_DEFECTO); assert.equal(colorDe('no-existe'), COLOR_DEFECTO); assert.equal(colorDe('jalisco'), COLORES_ESTADO.jalisco);
});
test('cámara plana: límites, escalas y zoom anclado', () => {
  assert.deepEqual(limitarCentro(999, -999), { x: ANCHO / 2, z: -FONDO / 2 }); assert.deepEqual(limitarCentro(NaN, undefined), { x: 0, z: 0 });
  const e = escalaAjustada(390, 700);
  assert.ok(e >= 1.5 && e * ANCHO <= 390 + 1e-6 && e * FONDO <= 700); assert.ok(escalaAjustada(0, 0) >= 1.5); assert.ok(Number.isFinite(escalaAjustada(NaN, NaN)));
  const s = escalaSeguir(390, 700); assert.ok(s > 0 && Number.isFinite(s)); assert.ok(Number.isFinite(escalaSeguir(0, NaN)));
  const v = { cx: 3, cz: -4, s: 10 };
  const p = mundoAPantalla(5, 1, v, 200, 300); assert.deepEqual(p, { x: 220, y: 350 });
  const w = pantallaAMundo(p.x, p.y, v, 200, 300); cercano(w.x, 5); cercano(w.z, 1);
  const antes = pantallaAMundo(250, 280, v, 200, 300);
  anclarZoom(v, 200, 300, 250, 280, 25);
  const despues = pantallaAMundo(250, 280, v, 200, 300);
  cercano(despues.x, antes.x, 1e-6); cercano(despues.z, antes.z, 1e-6); assert.equal(v.s, 25);
  anclarZoom(v, 200, 300, 250, 280, 1e9, 2, 60); assert.equal(v.s, 60);
  anclarZoom(v, 200, 300, 250, 280, NaN, 2, 60); assert.equal(v.s, 60, 'NaN no cambia la escala');
  anclarZoom(v, 200, 300, 250, 280, 0.0001, 2, 60); assert.equal(v.s, 2);
  assert.ok(Math.abs(v.cx) <= ANCHO / 2 && Math.abs(v.cz) <= FONDO / 2);
});
test('repartidor de etiquetas: rótulo, pin u oculto sin encimarse', () => {
  const r = crearRepartidor(4);
  assert.equal(r.colocar(100, 100, 80, 26, false), 2);
  assert.equal(r.colocar(110, 100, 80, 26, false), 0, 'encimado y sin lugar ni para el pin: se oculta');
  assert.equal(r.colocar(160, 100, 80, 26, false), 1, 'el rótulo no cabe pero el pin sí: baja a pin');
  assert.equal(r.colocar(162, 100, 80, 26, false), 0, 'el pin tampoco cabe y no es importante: se oculta');
  assert.equal(r.colocar(162, 100, 80, 26, true), 1, 'importante: se queda como pin');
  assert.ok(r.ocupados <= 4);
  for (let i = 0; i < 50; i++) r.colocar(i * 300, 50, 80, 26, true);
  assert.ok(r.ocupados <= 4, 'nunca pasa del máximo');
  r.reiniciar(); assert.equal(r.ocupados, 0); assert.equal(r.colocar(100, 100, 80, 26, false), 2);
});
test('mini mapa de «Armar mi viaje»: estados, línea y números', () => {
  const dibujar = crearMiniMapa(mapa);
  const vacio = dibujar([]); assert.match(vacio, /^<svg /); assert.ok(!vacio.includes('stroke-dasharray'), 'sin línea con 0 puntos');
  assert.ok((vacio.match(/<path /g) || []).length >= 32);
  const svg = dibujar([{ x: -50, z: 0 }, { x: 0, z: 10, n: 2 }, { x: NaN, z: 1 }, null]);
  assert.ok(svg.includes('stroke-dasharray')); assert.equal((svg.match(/<circle /g) || []).length, 2); assert.ok(!/NaN|undefined/.test(svg));
  assert.ok(svg.includes('aria-hidden="true"')); assert.ok(!/NaN/.test(dibujar(null)));
});

test('armar mi viaje: la propuesta SIEMPRE trae de 3 a 5 lugares distintos y se dice si se amplió (sintético)', () => {
  const todos = ['a', 'b', 'c', 'd', 'e', 'f'];
  // pedido muy estrecho: solo da 1 lugar; ensanchado, da más
  const arma = (o) => (o.zona && o.intereses.length ? ['a'] : o.zona ? ['a', 'b'] : o.intereses.length ? ['a', 'c'] : todos.slice(0, o.max));
  const r = proponerConRespaldo(arma, ['playa'], 'norte', 5);
  assert.ok(r.ids.length >= 3 && r.ids.length <= 5, `trae ${r.ids.length}`);
  assert.equal(new Set(r.ids).size, r.ids.length);
  assert.equal(r.ids[0], 'a', 'lo más cercano a lo pedido va primero');
  assert.ok(r.ampliado, 'avisa que se amplió');
  assert.equal(proponerConRespaldo(() => todos.slice(0, 4), ['playa'], 'norte').ampliado, null, 'si lo pedido da 3 o más, no se amplía');
  assert.equal(proponerConRespaldo(() => ['a'], ['playa'], 'norte', 5).ids.length, 1, 'si de verdad no hay más (ni ensanchando), sale lo que hay');
});
test('armar mi viaje con los datos reales: las 3456 combinaciones de intereses × zona × semilla dan de 3 a 5 lugares sin repetir', async () => {
  const { armarViaje, INTERESES, ZONAS } = await import('../js/camino/destinos.js');
  const datos = JSON.parse(readFileSync(join(R, 'data/camino.json'), 'utf8')).paradas;
  const ints = INTERESES.map((i) => i.id), zonas = [null, ...ZONAS.map((z) => z.id)], desde = { lon: -99.13, lat: 19.43 };
  const malos = []; let casos = 0;
  for (let mask = 0; mask < 1 << ints.length; mask++) {
    const I = ints.filter((_, k) => (mask >> k) & 1);
    for (const z of zonas) for (const semilla of [0, 1, 2]) {
      casos++;
      const r = proponerConRespaldo((x) => armarViaje(datos, { ...x, desde, sellos: {}, semilla, excluir: [] }), I, z, 5);
      if (r.ids.length < 3 || r.ids.length > 5 || new Set(r.ids).size !== r.ids.length || !r.ids.every((id) => datos.some((p) => p.id === id))) malos.push(`${I.join('+') || '∅'} / ${z || 'todo'} s${semilla} → ${r.ids.length}`);
    }
  }
  assert.ok(casos >= 3456, `${casos} casos`);
  assert.deepEqual(malos.slice(0, 10), []);
});

/* ------------------------------------------------------------------ revisión de accesibilidad y celular */
test('tipos de lugar de la postal: los 26 tienen nombre bonito en español e inglés (con acento) y todos los del dato están', () => {
  const tipos = 'barranca cascada playa bosque desierto laguna volcan cueva isla rio canon reserva mirador formacion manantial duna arrecife selva sierra cenote termales presa lago cerro bahia humedal'.split(' ');
  assert.equal(tipos.length, 26);
  for (const t of tipos) { const n = nombreTipo(t); assert.ok(TIPO_LUGAR[t] && n.es && n.en, t); assert.ok(/^\p{Lu}/u.test(n.es) && /^\p{Lu}/u.test(n.en), `${t} empieza con mayúscula`); }
  assert.equal(nombreTipo('volcan').es, 'Volcán'); assert.equal(nombreTipo('rio').es, 'Río'); assert.equal(nombreTipo('bahia').es, 'Bahía'); assert.equal(nombreTipo('canon').es, 'Cañón');
  assert.equal(nombreTipo('formacion').es, 'Formación de roca'); assert.equal(nombreTipo('termales').en, 'Hot springs');
  assert.deepEqual(nombreTipo('un-tipo-nuevo'), { es: 'Un Tipo Nuevo', en: 'Un Tipo Nuevo' }, 'un tipo desconocido no se rompe');
  const datos = JSON.parse(readFileSync(join(R, 'data/camino.json'), 'utf8')), usados = new Set();
  for (const p of datos.paradas) for (const l of p.visitar || []) if (l.tipo) usados.add(l.tipo);
  for (const t of usados) assert.ok(TIPO_LUGAR[t], `el tipo «${t}» del dato no tiene nombre en la postal`);
});
test('zonas táctiles de las etiquetas: sin vecinos conservan la zona completa; con vecinos se recortan a la mitad del hueco y no se encimen', () => {
  const E = (vx, vy, vw, vh, vm) => ({ vx, vy, vw, vh, vm, zt: 0, zr: 0, zb: 0, zl: 0 });
  const solo = [E(100, 100, 80, 26, 2), E(300, 300, 24, 24, 1)];
  ajustarZonasTactiles(solo, [0, 1], 2);
  assert.deepEqual([solo[0].zt, solo[0].zr, solo[0].zb, solo[0].zl], [10, 6, 10, 6], 'un rótulo aislado: 10/6 px');
  assert.deepEqual([solo[1].zt, solo[1].zr, solo[1].zb, solo[1].zl], [11, 11, 11, 11], 'un pin aislado: 11 px (zona de 44)');
  // dos pines pegados en horizontal (hueco de 8 px): cada uno cede 4 px hacia el otro, sin tocarse
  const par = [E(100, 100, 24, 24, 1), E(132, 100, 24, 24, 1)];
  ajustarZonasTactiles(par, [0, 1], 2);
  assert.equal(par[0].zr, 4); assert.equal(par[1].zl, 4);
  assert.ok(par[0].vx + par[0].vw + par[0].zr <= par[1].vx - par[1].zl, 'las zonas no se encaman');
  assert.equal(par[0].zl, 11, 'el lado que no mira al vecino no cambia');
  // un rótulo con un pin justo debajo: se reparten el hueco en vertical
  const vert = [E(100, 100, 80, 26, 2), E(110, 135, 24, 24, 1)];
  ajustarZonasTactiles(vert, [0, 1], 2);
  assert.ok(vert[0].vy + vert[0].vh + vert[0].zb <= vert[1].vy - vert[1].zt, 'arriba y abajo tampoco se encaman');
  // si las cajas visibles ya se encaman, las zonas que se miran quedan en 0 (nunca negativas) y no revienta
  const pegados = [E(100, 100, 24, 24, 1), E(110, 105, 24, 24, 1)];
  ajustarZonasTactiles(pegados, [0, 1], 2);
  for (const e of pegados) for (const k of ['zt', 'zr', 'zb', 'zl']) assert.ok(Number.isFinite(e[k]) && e[k] >= 0 && e[k] <= 11, `${k}=${e[k]}`);
  ajustarZonasTactiles([], [], 0);
  // muchas etiquetas: ninguna zona recortada se encima con otra salvo que sus cajas visibles ya se encimen
  const rejilla = []; for (let i = 0; i < 40; i++) rejilla.push(E((i % 8) * 38, Math.floor(i / 8) * 34, i % 3 ? 24 : 80, i % 3 ? 24 : 26, i % 3 ? 1 : 2));
  ajustarZonasTactiles(rejilla, rejilla.map((_, i) => i), rejilla.length);
  const toca = (a, b) => Math.min(a.vx + a.vw + a.zr, b.vx + b.vw + b.zr) - Math.max(a.vx - a.zl, b.vx - b.zl) > 0 && Math.min(a.vy + a.vh + a.zb, b.vy + b.vh + b.zb) - Math.max(a.vy - a.zt, b.vy - b.zt) > 0;
  const vis = (a, b) => Math.min(a.vx + a.vw, b.vx + b.vw) - Math.max(a.vx, b.vx) > 0 && Math.min(a.vy + a.vh, b.vy + b.vh) - Math.max(a.vy, b.vy) > 0;
  for (let i = 0; i < rejilla.length; i++) for (let j = i + 1; j < rejilla.length; j++) if (!vis(rejilla[i], rejilla[j])) assert.ok(!toca(rejilla[i], rejilla[j]), `zonas ${i} y ${j} se encaman`);
});

test('la entrada al mapa está a la vista: el inicio, Recetas y Regiones pintan la misma tarjeta que lleva a #/camino', () => {
  const lee = (f) => readFileSync(join(R, f), 'utf8');
  const regiones = lee('js/vistas/regiones.js');
  const def = regiones.slice(regiones.indexOf('export const tarjetaCamino'), regiones.indexOf('function tarjeta('));
  assert.ok(def.includes('href="#/camino"') && def.includes('data-entrada-camino'), 'la tarjeta compartida enlaza a #/camino');
  assert.ok(/El camino por México/.test(def) && /The road through Mexico/.test(def), 'en los dos idiomas');
  for (const f of ['js/vistas/inicio.js', 'js/vistas/recetas.js', 'js/vistas/regiones.js']) {
    const s = lee(f), usos = s.split('${tarjetaCamino(').length - 1;
    assert.equal(usos, 1, `${f} pinta la tarjeta del camino una vez (${usos})`);
  }
  // en el inicio va antes de «Recetas por región», que es donde la gente busca el mapa
  const inicio = lee('js/vistas/inicio.js');
  assert.ok(inicio.indexOf('${tarjetaCamino(') > 0 && inicio.indexOf('${tarjetaCamino(') < inicio.indexOf('id="h-regiones"'), 'antes de las recetas por región');
});

test('mejoras del mapa: chip «con entrada», globitos «+N», hoja que se desliza y «atrás» que la cierra', () => {
  const lee = (f) => readFileSync(join(R, f), 'utf8');
  const ui = lee('js/camino/ui.js'), esc3 = lee('js/camino/escena3d.js'), css = lee('css/camino.css');
  assert.ok(/l\.entrada === true \?[^:]*cm-chip-entrada[^:]*Con entrada \(se paga\)[^:]*Entrance fee/.test(ui), 'el chip sale solo con entrada === true, en los dos idiomas');
  assert.ok(/history\.pushState\(/.test(ui) && /'popstate'/.test(ui) && /desdeAtras: true/.test(ui), '«atrás» cierra la hoja');
  assert.ok(/function arrastreHoja/.test(ui) && /hojaLateral\(\)/.test(ui.slice(ui.indexOf('function arrastreHoja'), ui.indexOf('function abrirHoja'))), 'deslizar solo en la hoja de abajo (no en la lateral)');
  assert.ok(/\.cm-hoja-cab\{touch-action:none;[^}]*user-select:none/.test(css), 'el título no se selecciona al arrastrar');
  assert.ok(/className = 'cm3d-grupo'/.test(esc3) && /Acercar el mapa/.test(esc3) && /acercarMapa\(/.test(esc3), 'los globitos acercan el mapa');
  assert.ok(/<h2 id="h-regiones">🗺️/.test(lee('js/vistas/inicio.js')), '«Recetas por región» vuelve a llevar el mapa 🗺️');
});

/* ------------------------------------------------------------------ §14: ¿Quién viaja?, trotar, carro y moto */
test('teclas del vehículo: F sube y baja, Shift trota; E y las flechas no se tocan (E gira la cámara)', () => {
  assert.equal(teclaAccion({ key: 'f' }), 'vehiculo');
  assert.equal(teclaAccion({ key: 'F' }), 'vehiculo');
  assert.equal(teclaAccion({ key: 'Shift' }), 'trotar');
  for (const k of ['e', 'E', 'q', 'a', 'w', 'ArrowUp', 'Enter', '+', '', undefined]) assert.equal(teclaAccion({ key: k }), null, `la tecla ${k} no es de aquí`);
  assert.equal(teclaAccion(null), null);
  // Ctrl/Cmd/Alt + F es «buscar» del navegador: no sube ni baja del vehículo (con Shift sí se sigue soltando el trote)
  for (const m of ['ctrlKey', 'metaKey', 'altKey']) assert.equal(teclaAccion({ key: 'f', [m]: true }), null, `${m}+F no es del vehículo`);
  assert.equal(teclaAccion({ key: 'Shift', ctrlKey: true }), 'trotar');
  for (const k of ['f', 'shift']) assert.equal(teclaDireccion({ key: k }), null, `${k} no se camina`);
  // la cámara sigue siendo dueña de Q/E
  assert.ok(/k === 'q' \|\| k === 'e'/.test(readFileSync(join(R, 'js/camino/camara.js'), 'utf8')), 'camara.js usa Q/E: por eso el vehículo va en F');
});
test('botón del vehículo: Bajar manejando, Subir si está a la mano, Traer si está lejos (carro y moto, ES/EN)', () => {
  const t = (modo, tipo, cerca) => estadoVehiculo({ modo, tipo, cerca });
  assert.deepEqual(['carro', 'moto'], [...TIPOS_VEHICULO]);
  assert.deepEqual([t('pie', 'carro', false).accion, t('pie', 'carro', false).es, t('pie', 'carro', false).en], ['traer', 'Traer mi carro', 'Bring my car']);
  assert.deepEqual([t('pie', 'moto', false).accion, t('pie', 'moto', false).es, t('pie', 'moto', false).en], ['traer', 'Traer mi moto', 'Bring my motorbike']);
  assert.deepEqual([t('pie', 'carro', true).accion, t('pie', 'carro', true).es, t('pie', 'carro', true).en], ['subir', 'Subir al carro', 'Get in the car']);
  assert.deepEqual([t('pie', 'moto', true).accion, t('pie', 'moto', true).es, t('pie', 'moto', true).en], ['subir', 'Subir a la moto', 'Get on the motorbike']);
  // manejando manda el modo, no el selector ni «cerca»
  assert.deepEqual([t('carro', 'moto', true).accion, t('carro', 'moto', true).tipo, t('carro', 'moto', true).es, t('carro', 'moto', true).en], ['bajar', 'carro', 'Bajar', 'Get out']);
  assert.deepEqual([t('moto', 'carro', false).accion, t('moto', 'carro', false).tipo, t('moto', 'carro', false).en], ['bajar', 'moto', 'Get off']);
  // entradas raras no truenan
  assert.equal(estadoVehiculo().accion, 'traer');
  assert.equal(estadoVehiculo({ modo: 'volando', tipo: 'avión', cerca: 1 }).tipo, 'carro');
  for (const cerca of [true, false]) for (const modo of ['pie', 'carro', 'moto']) {
    const e = t(modo, 'carro', cerca);
    assert.ok(e.es && e.en && e.emoji, 'siempre trae texto y emoji');
  }
});
test('avisos de Granma del vehículo: bilingües, cálidos y con «mijo» fuera de las comillas', () => {
  for (const caso of ['traer', 'primera', 'lejos', 'sinLugar', 'sinBajar']) for (const tipo of ['carro', 'moto']) {
    const a = avisoVehiculo(caso, tipo);
    assert.ok(a.es.length > 10 && a.en.length > 10, `${caso}/${tipo} en los dos idiomas`);
    assert.ok(/mijo/.test(a.es) && /mijo/.test(a.en), `${caso}/${tipo}: Granma le dice mijo (la app lo cambia a mija)`);
    assert.ok(!/mijo/.test((a.es.match(/«[^»]*»/g) || []).join('')), 'lo de las comillas no lleva mijo (no se cambia)');
    assert.ok(!/culpa|error|mal|torpe|no puedes/i.test(a.es), `${caso}: sin culpa`);
    assert.ok(a.es.length <= 90 && a.en.length <= 100, `${caso}: corto para un globito`);
  }
  assert.match(avisoVehiculo('traer', 'moto').es, /moto/); assert.match(avisoVehiculo('traer', 'carro').en, /car/);
  assert.match(avisoVehiculo('primera', 'moto').en, /Get off/); assert.match(avisoVehiculo('primera', 'carro').en, /Get out/);
  assert.deepEqual(avisoVehiculo('nada'), { es: '', en: '' });
  for (const ev of ['subir', 'bajar', 'traer']) { const a = anuncioVehiculo(ev, 'moto'); assert.ok(a.es && a.en, ev); }
  assert.match(anuncioVehiculo('subir', 'carro').es, /manejando tu carro/); assert.match(anuncioVehiculo('subir', 'moto').en, /driving your motorbike/);
  assert.deepEqual(anuncioVehiculo('otra'), { es: '', en: '' });
});
test('¿Quién viaja?: el excursionista, la excursionista y el monito, con su emoji y su anuncio', () => {
  assert.deepEqual(VIAJEROS.map((v) => v.id), ['el', 'ella', 'monito']);
  assert.deepEqual(VIAJEROS.map((v) => [v.es, v.en]), [['El excursionista', 'Hiker (he)'], ['La excursionista', 'Hiker (she)'], ['Mi monito', 'My little traveler']]);
  assert.match(anuncioViajero('monito').es, /monito/); assert.match(anuncioViajero('ella').es, /la excursionista/); assert.match(anuncioViajero('el').es, /el excursionista/);
  assert.match(anuncioViajero('ella').en, /she/); assert.match(anuncioViajero('el').en, /he\)/);
});
test('la interfaz del vehículo: piso táctil, :active, hover solo con ratón, sin transition:all y quieta con «reducir movimiento»', () => {
  const css = readFileSync(join(R, 'css/camino.css'), 'utf8'), ui = readFileSync(join(R, 'js/camino/ui.js'), 'utf8'), vista = readFileSync(join(R, 'js/vistas/camino.js'), 'utf8');
  assert.ok(!/transition:\s*all/.test(css), 'nada de transition: all');
  assert.ok(/\.cm-btn\{[^}]*min-height:44px;min-width:44px/.test(css), 'todo .cm-btn (selector, vehículo, trotar) mide ≥ 44 px');
  assert.ok(/\.cm-btn:active\{transform:scale\(\.97\)\}/.test(css) && /\.cm-veh \.cm-btn\{transition:transform 160ms var\(--cm-ease\)\}/.test(css), ':active con scale(.97) en 160 ms con la curva fuerte');
  assert.ok(/--cm-ease:cubic-bezier\(\.23,1,\.32,1\)/.test(css), 'la curva es cubic-bezier(0.23, 1, 0.32, 1)');
  const reduce = css.slice(css.indexOf('@media (prefers-reduced-motion:reduce){'));
  assert.ok(/\.cm-veh \.cm-btn:active[^}]*\{transform:none\}/.test(reduce.slice(0, 500)), 'con reducir movimiento no hay transform al apretar');
  assert.ok(!/\.cm-veh[^{]*:hover/.test(css.slice(0, css.indexOf('@media (hover:hover)'))), 'el hover del vehículo vive solo dentro de hover:hover');
  assert.ok(/\.cm-veh-btn:hover/.test(css.slice(css.indexOf('@media (hover:hover) and (pointer:fine)'))), 'hover solo con ratón');
  assert.ok(/data-a="trotar" aria-pressed="false"/.test(ui), '«Trotar» es un botón con aria-pressed');
  assert.ok(/data-a="veh-carro" aria-pressed="true" aria-label=/.test(ui) && /data-a="veh-moto" aria-pressed="false" aria-label=/.test(ui), 'el selector son dos botones con nombre');
  assert.ok(/\['Traer mi carro'|Traer mi carro/.test(ui) && /Bring my car/.test(ui), 'etiquetas bilingües');
  assert.ok(/alViajero/.test(ui) && /alViajero/.test(vista) && /crearViajera/.test(vista) && /crearVehiculoCamino\('carro'/.test(vista) && /crearVehiculoCamino\('moto'/.test(vista), 'la vista arma la viajera y los dos vehículos y los pasa a la escena');
  assert.ok(/viajero: hacerViajero\(\), vehiculos: hacerVehiculos\(\)/.test(vista), 'montarEscena recibe viajero y vehículos');
});
