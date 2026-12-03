// El guardado del camino por México entre pestañas y cuentas (js/camino/mezcla.js, js/state.js, js/cuenta.js): nunca se pierde un sello.
// Sin navegador: localStorage, fetch y la red son de mentiras. Cada prueba falla con el código anterior (sello perdido al sincronizar, al adoptar con la
// pantalla abierta o al guardar desde dos pestañas).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { mezclarCamino, traeMas } from '../js/camino/mezcla.js';
import { crearJuego, MISIONES } from '../js/camino/juego.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- el entorno de mentiras: localStorage compartido, eventos, red ---------- */
const mem = new Map(); let escrituras = 0;
globalThis.localStorage = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { escrituras++; mem.set(k, String(v)); }, removeItem: (k) => mem.delete(k), clear: () => mem.clear() };
const oyentes = [];
globalThis.addEventListener = (tipo, fn) => oyentes.push([tipo, fn]);
try { Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true }); } catch { /* ya tiene uno */ }
{ const st = globalThis.setTimeout; globalThis.setTimeout = (...a) => { const t = st(...a); t?.unref?.(); return t; }; } // el aviso de «subir en 5 s» de cuenta.js no debe alargar la prueba
let servidor = null; const puts = [];
globalThis.fetch = async (_url, opt) => {
  if (opt?.method === 'PUT') { const b = JSON.parse(opt.body); servidor = { progreso: b.progreso, actualizado: Date.now() + 5000 }; puts.push(b.progreso); return { ok: true, status: 200, json: async () => ({ ok: true, actualizado: servidor.actualizado }) }; }
  return { ok: true, status: 200, json: async () => ({ ok: true, progreso: servidor?.progreso ?? null, actualizado: servidor?.actualizado ?? null }) };
};

const M = await import('../js/state.js'), C = await import('../js/cuenta.js');
const KEY = 'granma:v1';

/** Un juego mínimo (a, b, c, d en línea) sobre el estado `S`; sin mundo de verdad. */
const IDS = ['a', 'b', 'c', 'd'];
const mundo = { paradas: IDS.map((id, i) => ({ id, x: i * 10, z: 0, radio: 1 })), terreno: {} };
const datos = { ruta: ['a', 'b'], paradas: IDS.map((id, i) => ({ id, nivel: i < 2 ? 'ruta' : 'destino', lon: -100 + i, lat: 20 })) };
const juegoDe = (mod, S = mod.estado()) => crearJuego({ mundo, camino: datos, S, ganarXP: mod.ganarXP, darInsignia: mod.darInsignia, guardar: mod.guardar });
const sellar = (j, id) => { let r; for (const m of MISIONES) r = j.misionCompleta(id, m, { total: 2, aciertosALaPrimera: 2 }); return r; };
const sello = (extra = {}) => ({ fecha: '2026-11-20', estrellas: 3, misiones: { comer: true, palabras: true, visitar: true }, perfectas: { comer: true, palabras: true, visitar: true }, ...extra });
const camino = (sellos = {}, extra = {}) => ({ v: 1, sellos, pos: null, ligero: false, visto: true, intereses: [], viaje: null, ...extra });
const limpiar = () => { mem.clear(); servidor = null; puts.length = 0; M.reiniciar(); mem.clear(); };

/* ============================== mezclarCamino (puro) ============================== */

test('mezclarCamino: unión de sellos por id, misiones y perfectas con «o», fecha más antigua; nada se pierde', () => {
  const a = camino({ x: sello({ fecha: '2026-11-25' }), y: { fecha: null, estrellas: 1, misiones: { comer: true, palabras: false, visitar: false }, perfectas: { comer: true, palabras: false, visitar: false } } });
  const b = camino({ y: { fecha: null, estrellas: 0, misiones: { comer: false, palabras: true, visitar: true }, perfectas: { comer: false, palabras: false, visitar: true } }, x: sello({ fecha: '2026-11-10', estrellas: 0, perfectas: { comer: false, palabras: false, visitar: false } }), z: sello() });
  const m = mezclarCamino(a, b);
  assert.deepEqual(Object.keys(m.sellos).sort(), ['x', 'y', 'z']);
  assert.equal(m.sellos.x.fecha, '2026-11-10', 'la fecha más antigua');
  assert.equal(m.sellos.x.estrellas, 3, 'las perfectas de un lado se conservan');
  assert.deepEqual(m.sellos.y.misiones, { comer: true, palabras: true, visitar: true }, 'las misiones de los dos lados se suman');
  assert.deepEqual(m.sellos.y.perfectas, { comer: true, palabras: false, visitar: true });
  assert.equal(m.sellos.y.estrellas, 2);
  assert.ok(m.sellos.y.fecha, 'al completarse con la mezcla, el sello tiene fecha');
  // simétrica en los sellos
  assert.deepEqual(mezclarCamino(b, a).sellos, m.sellos);
});
test('mezclarCamino: posición, modo ligero, Mi viaje e intereses son del lado que gana (el primero); no toca lo que recibe', () => {
  const a = camino({}, { pos: { x: 1, z: 2, rumbo: 0.5 }, ligero: true, intereses: ['playa'], viaje: { ids: ['a', 'b'], intereses: ['playa'], zona: null }, visto: false });
  const b = camino({ x: sello() }, { pos: { x: 9, z: 9, rumbo: 0 }, ligero: false, intereses: ['cultura'], viaje: null, visto: true });
  const copiaA = JSON.stringify(a), copiaB = JSON.stringify(b);
  const m = mezclarCamino(a, b);
  assert.deepEqual(m.pos, { x: 1, z: 2, rumbo: 0.5 }); assert.equal(m.ligero, true); assert.deepEqual(m.intereses, ['playa']); assert.deepEqual(m.viaje.ids, ['a', 'b']);
  assert.equal(m.visto, true, 'si alguien ya vio la ayuda, ya se vio');
  assert.ok(m.sellos.x, 'el sello del otro lado entra');
  assert.equal(JSON.stringify(a), copiaA); assert.equal(JSON.stringify(b), copiaB);
  assert.deepEqual(mezclarCamino(b, a).pos, { x: 9, z: 9, rumbo: 0 });
});
test('mezclarCamino: basura o un lado vacío no lanza y deja la forma completa', () => {
  for (const [p, o] of [[null, null], [undefined, camino({ x: sello() })], [camino({ x: sello() }), 'hola'], [[], 5], [{ sellos: { __proto__: 1, x: 7, y: null, z: [] } }, { sellos: JSON.parse('{"__proto__":{"misiones":{}}}') }]]) {
    const m = mezclarCamino(p, o);
    assert.equal(m.v, 1); assert.ok(m.sellos && typeof m.sellos === 'object'); assert.ok(Array.isArray(m.intereses)); assert.equal(Object.getPrototypeOf(m.sellos), Object.prototype);
  }
  assert.deepEqual(Object.keys(mezclarCamino(null, camino({ x: sello() })).sellos), ['x']);
});
test('traeMas: sabe si la mezcla tiene algo que la base no tenía', () => {
  const base = camino({ x: sello() }), mas = mezclarCamino(base, camino({ y: sello() }));
  assert.equal(traeMas(mas, base), true); assert.equal(traeMas(base, mas), false); assert.equal(traeMas(base, base), false); assert.equal(traeMas(base, undefined), true); assert.equal(traeMas(undefined, base), false);
});

/* ============================== adoptar y reiniciar con la pantalla abierta ============================== */

test('adoptar() cambia el contenido de S SIN cambiar el objeto: la pantalla abierta sigue viendo lo vigente y un sello nuevo se guarda', () => {
  limpiar();
  const S0 = M.estado(), j = juegoDe(M, S0);   // la vista del camino guarda S al montar
  M.adoptar({ v: 1, xp: 500, caps: {}, camino: camino() });   // llega la cuenta (como sincronizar() al abrir la app)
  assert.equal(M.estado(), S0, 'el mismo objeto');
  assert.equal(S0.xp, 500);
  const r = sellar(j, 'a');
  assert.equal(r.sello, true);
  const guardado = JSON.parse(localStorage.getItem(KEY));
  assert.deepEqual(Object.keys(guardado.camino.sellos), ['a'], 'el sello ganado después de adoptar sí llega a lo guardado');
  assert.ok(guardado.xp > 500 && guardado.xp === S0.xp, 'el XP también quedó guardado');
});
test('reiniciar() también cambia S en sitio', () => {
  limpiar();
  const S0 = M.estado(); S0.xp = 99; S0.camino = camino({ a: sello() });
  M.reiniciar();
  assert.equal(M.estado(), S0); assert.equal(S0.xp, 0); assert.equal(S0.camino, undefined);
});
test('adoptar(): gana la cuenta en lo demás pero los sellos de este teléfono se conservan; conserva avisos, cuenta y nombre', () => {
  limpiar();
  const S = M.estado(); S.perfil.nombre = 'Ana'; S.cuenta = { conectada: true }; S.ajustes.avisos = { x: 1 }; S.camino = camino({ a: sello() }, { pos: { x: 3, z: 3, rumbo: 0 } });
  const mezclo = M.adoptar({ v: 1, xp: 800, caps: {}, camino: camino({ b: sello() }, { pos: { x: 7, z: 7, rumbo: 0 } }) });
  assert.equal(mezclo, true, 'aquí había un sello que la cuenta no tiene');
  assert.deepEqual(Object.keys(S.camino.sellos).sort(), ['a', 'b']);
  assert.deepEqual(S.camino.pos, { x: 7, z: 7, rumbo: 0 });
  assert.equal(S.xp, 800); assert.equal(S.perfil.nombre, 'Ana'); assert.equal(S.cuenta.conectada, true); assert.deepEqual(S.ajustes.avisos, { x: 1 });
  assert.equal(M.adoptar({ v: 1, xp: 1, caps: {}, camino: camino({ a: sello(), b: sello() }) }), false, 'si la cuenta ya tiene todo, no hay nada que subir');
});

/* ============================== privacidad: lo que le gusta a la persona se queda en el teléfono ============================== */

test('paraLaCuenta(): los sellos y la posición viajan; los intereses de viaje y el viaje armado NO (y no se toca el estado local)', () => {
  limpiar();
  const S = M.estado();
  S.camino = camino({ a: sello() }, { pos: { x: 3, z: 3, rumbo: 0 }, intereses: ['playa', 'comida'], viaje: { ids: ['a', 'b', 'c'], intereses: ['playa'], zona: 'golfo' } });
  const subido = C.paraLaCuenta();
  assert.deepEqual(Object.keys(subido.camino.sellos), ['a'], 'los sellos sí van');
  assert.deepEqual(subido.camino.pos, { x: 3, z: 3, rumbo: 0 }, 'el punto del mapa sí va');
  assert.equal('intereses' in subido.camino, false, 'lo que le gusta para viajar no sale del teléfono');
  assert.equal('viaje' in subido.camino, false, 'el viaje armado tampoco');
  assert.deepEqual(S.camino.intereses, ['playa', 'comida'], 'aquí siguen intactos');
  assert.equal(S.camino.viaje.ids.length, 3);
});

test('adoptar(): lo que la cuenta traiga NO pisa los intereses ni el viaje de este teléfono, y la cuenta no los mete', () => {
  limpiar();
  const S = M.estado();
  S.camino = camino({ a: sello() }, { intereses: ['playa'], viaje: { ids: ['a', 'b', 'c'], intereses: ['playa'], zona: null } });
  M.adoptar({ v: 1, xp: 900, caps: {}, camino: camino({ b: sello() }, { intereses: ['cultura'], viaje: { ids: ['x', 'y', 'z'], intereses: [], zona: null } }) });
  assert.deepEqual(S.camino.intereses, ['playa'], 'se quedan los de este teléfono');
  assert.deepEqual(S.camino.viaje.ids, ['a', 'b', 'c']);
  assert.deepEqual(Object.keys(S.camino.sellos).sort(), ['a', 'b'], 'los sellos sí se mezclan');
  // un teléfono nuevo (sin intereses) que adopta la cuenta: arranca vacío, nunca con lo de otra persona
  limpiar();
  M.adoptar({ v: 1, xp: 5, caps: {}, camino: camino({ b: sello() }, { intereses: ['cultura'], viaje: { ids: ['x', 'y', 'z'], intereses: [], zona: null } }) });
  assert.deepEqual(M.estado().camino.intereses, []); assert.equal(M.estado().camino.viaje, null);
});

test('subirProgreso(): lo que viaja por la red no lleva intereses ni viaje', async () => {
  limpiar();
  const S = M.estado(); S.xp = 10; S.cuenta = { conectada: true };
  S.camino = camino({ a: sello() }, { intereses: ['aventura'], viaje: { ids: ['a', 'b', 'c'], intereses: ['aventura'], zona: null } });
  await C.subirProgreso();
  assert.ok(puts.length >= 1, 'se subió algo');
  const ultimo = puts[puts.length - 1];
  assert.ok(ultimo.camino && ultimo.camino.sellos.a, 'el sello sí viajó');
  assert.equal(JSON.stringify(ultimo).includes('aventura'), false, 'nada de lo que le gusta a la persona sale en la petición');
});

/* ============================== sincronizar con la cuenta ============================== */

test('sincronizar(): si gana la cuenta, los sellos del teléfono NO se pierden y lo mezclado se sube', async () => {
  limpiar();
  const j = juegoDe(M); sellar(j, 'a'); sellar(j, 'b');
  M.estado().cuenta = { conectada: true, desde: 1, sincronizado: 100, pendiente: true }; M.guardar();
  servidor = { progreso: { v: 1, xp: 5000, caps: { uno: { hecho: true } }, camino: camino({ c: sello() }) }, actualizado: Date.now() + 1000 }; // la tableta: más XP, otro sello
  assert.equal(await C.sincronizar(), 'bajo');
  assert.deepEqual(Object.keys(M.estado().camino.sellos).sort(), ['a', 'b', 'c']);
  assert.equal(M.estado().xp, 5000);
  assert.equal(puts.length, 1, 'lo mezclado se subió');
  assert.deepEqual(Object.keys(puts[0].camino.sellos).sort(), ['a', 'b', 'c']);
  assert.equal(M.estado().cuenta.pendiente, false);
});
test('sincronizar(): si gana este teléfono, los sellos que la cuenta tenga de más se suman antes de subir (subir no los borra)', async () => {
  limpiar();
  const j = juegoDe(M); sellar(j, 'a'); M.estado().xp = 9000;
  M.estado().cuenta = { conectada: true, desde: 1, sincronizado: 100, pendiente: true }; M.guardar();
  servidor = { progreso: { v: 1, xp: 10, caps: {}, camino: camino({ z: sello() }) }, actualizado: Date.now() + 1000 };
  assert.equal(await C.sincronizar(), 'subio');
  assert.deepEqual(Object.keys(puts.at(-1).camino.sellos).sort(), ['a', 'z']);
  assert.equal(M.estado().xp, 9000);
});

/* ============================== dos pestañas ============================== */

test('dos pestañas: al guardar la otra, sus sellos se suman a esta y la que guarde después NO los pisa', async () => {
  mem.clear(); oyentes.length = 0;
  const A = await import('../js/state.js?pestanaA'), B = await import('../js/state.js?pestanaB');
  assert.ok(oyentes.some(([t]) => t === 'storage'), 'state.js escucha el evento storage');
  const ja = juegoDe(A), jb = juegoDe(B);                  // las dos pestañas abiertas a la vez
  sellar(ja, 'a');                                          // A guarda en localStorage
  const eventoDeA = { key: KEY, newValue: localStorage.getItem(KEY) };
  B.estado().camino.ligero = true; B.estado().camino.pos = { x: 5, z: 5, rumbo: 1 };
  const antes = escrituras;
  assert.equal(B.alGuardarOtraPestana(eventoDeA), true);
  assert.equal(escrituras, antes, 'no guarda al recibir (no hay bucle de guardados)');
  assert.deepEqual(Object.keys(B.estado().camino.sellos), ['a']);
  assert.equal(B.estado().camino.ligero, true, 'no pisa lo propio'); assert.deepEqual(B.estado().camino.pos, { x: 5, z: 5, rumbo: 1 });
  assert.ok(B.estado().xp >= A.estado().xp, 'el XP que ganó la otra con ese sello tampoco se pierde');
  assert.equal(B.alGuardarOtraPestana(eventoDeA), false, 'el mismo aviso otra vez no cambia nada');
  sellar(jb, 'b');                                          // B guarda después
  assert.deepEqual(Object.keys(JSON.parse(localStorage.getItem(KEY)).camino.sellos).sort(), ['a', 'b'], 'lo guardado trae los sellos de las dos');
  for (const malo of [null, {}, { key: 'otra' }, { key: KEY, newValue: null }, { key: KEY, newValue: '{no es json' }, { key: KEY, newValue: '{"v":2}' }, { key: KEY, newValue: JSON.stringify({ v: 1, camino: 5 }) }]) assert.equal(B.alGuardarOtraPestana(malo), false);
});

/* ============================== un dato de más ============================== */

test('Mi perfil: la fecha de la insignia se escapa antes de ir al HTML', () => {
  const src = readFileSync(join(R, 'js/vistas/perfil.js'), 'utf8');
  assert.ok(src.includes('✓ ${esc(ok)}'), 'la fecha de cada insignia pasa por esc()');
  assert.ok(!src.includes('✓ ${ok}'));
});
