// «¡Arma el taco!» en el Puesto de tacos (SPEC-manejo-taquero): pedidos bilingües, revisar el taco, la partida y la marca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../js/manejo/taquero.js';
import * as M from '../js/manejo/maquinitas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;

/** Arma exactamente lo que pide el cliente. */
const armar = (st) => { T.tirar(st); T.poner(st, st.pedido.carne); for (const x of st.pedido.extras) T.poner(st, x); if (st.pedido.salsa) T.poner(st, st.pedido.salsa); T.cuantos(st, st.pedido.n); };

test('el puesto: ingredientes bilingües y únicos, cuatro carnes, cinco cosas encima, dos salsas; nada feo ni marcas', () => {
  assert.equal(new Set(T.INGREDIENTES.map((i) => i.id)).size, T.INGREDIENTES.length);
  for (const i of T.INGREDIENTES) { assert.ok(i.es && i.en && /^#[0-9a-f]{6}$/i.test(i.color), i.id); }
  assert.deepEqual(['carne', 'extra', 'salsa'].map((c) => T.INGREDIENTES.filter((i) => i.cat === c).length), [4, 5, 2]);
  assert.deepEqual(T.NUMEROS.map((n) => n.n), [1, 2, 3]);
  assert.doesNotMatch(JSON.stringify([T.INGREDIENTES, T.NUMEROS, T.TAQUERO_TXT, T.GRACIAS]), FEO);
});

test('la frase del pedido: singular y plural, «y»/«and» al final, y siempre con «por favor»/«please»', () => {
  assert.deepEqual(T.frasePedido({ n: 1, carne: 'pastor', extras: [], salsa: null }), { es: 'Un taco de pastor, por favor.', en: 'One al pastor taco, please.' });
  assert.deepEqual(T.frasePedido({ n: 2, carne: 'asada', extras: ['cebolla'], salsa: 'verde' }), { es: 'Dos tacos de asada con cebolla y salsa verde, por favor.', en: 'Two steak tacos with onion and green salsa, please.' });
  assert.deepEqual(T.frasePedido({ n: 3, carne: 'nopales', extras: ['cebolla', 'cilantro', 'pina'], salsa: null }), { es: 'Tres tacos de nopales con cebolla, cilantro y piña, por favor.', en: 'Three cactus tacos with onion, cilantro and pineapple, please.' });
  // los pedidos al azar: cada palabra del pedido aparece en la frase, en los dos idiomas
  const r = M.azar(5);
  for (let k = 0; k < 200; k++) {
    const p = T.nuevoPedido(r, k % 4), f = T.frasePedido(p);
    for (const id of [p.carne, ...p.extras, ...(p.salsa ? [p.salsa] : [])]) { const i = T.ingrediente(id); assert.ok(f.es.includes(i.es) && f.en.includes(i.en), `${f.es} | ${f.en}`); }
    assert.match(f.es, /, por favor\.$/); assert.match(f.en, /, please\.$/); assert.match(f.en, /^[A-Z]/);
  }
});

test('los pedidos crecen con el nivel y nunca se repiten seguidos', () => {
  const r = M.azar(9), cuenta = [0, 1, 2, 3].map(() => ({ extras: 0, salsa: 0, n: 0 }));
  for (let nivel = 0; nivel < 4; nivel++) {
    let antes = null;
    for (let k = 0; k < 300; k++) {
      const p = T.nuevoPedido(r, nivel, antes);
      assert.notDeepEqual(p, antes);
      cuenta[nivel].extras = Math.max(cuenta[nivel].extras, p.extras.length); cuenta[nivel].n = Math.max(cuenta[nivel].n, p.n); if (p.salsa) cuenta[nivel].salsa++;
      antes = p;
    }
  }
  assert.deepEqual(cuenta[0], { extras: 0, salsa: 0, n: 1 }, 'el primer nivel: solo la carne');
  assert.equal(cuenta[1].extras, 1); assert.equal(cuenta[1].salsa, 0);
  assert.ok(cuenta[2].salsa > 0 && cuenta[2].extras === 2);
  assert.equal(cuenta[3].n, 3); assert.equal(cuenta[3].extras, 3);
  assert.deepEqual([0, 1, 2, 5, 9, 20].map(T.nivelDe), [0, 0, 1, 2, 3, 3]);
});

test('armar y revisar: la carne y la salsa se cambian, lo de encima se pone y se quita; el cliente dice qué cambiar', () => {
  const st = T.crearTaquero(3);
  st.pedido = { n: 2, carne: 'pollo', extras: ['cebolla', 'pina'], salsa: 'roja' };
  T.poner(st, 'pastor'); T.poner(st, 'pollo'); assert.equal(st.taco.carne, 'pollo');
  T.poner(st, 'cebolla'); T.poner(st, 'queso'); T.poner(st, 'queso'); assert.deepEqual(st.taco.extras, ['cebolla']);
  T.poner(st, 'verde'); T.poner(st, 'verde'); assert.equal(st.taco.salsa, null);
  const r = T.entregar(st);
  assert.equal(r.ok, false);
  assert.deepEqual(r.diferencias.map((d) => d.tipo).sort(), ['cuantos', 'falta', 'salsa']);
  assert.equal(st.taco.carne, 'pollo', 'el taco se queda para arreglarlo');
  for (const d of r.diferencias) { const c = T.correccion(d); assert.ok(c.es && c.en && c.palabra && c.palabra.es && c.palabra.en); }
  assert.deepEqual(T.revisar({ n: 1, carne: 'asada', extras: [], salsa: null }, { n: 1, carne: 'asada', extras: ['limon'], salsa: 'verde' }).map((d) => d.tipo), ['sobra', 'sinSalsa']);
  T.poner(st, 'pina'); T.poner(st, 'roja'); T.cuantos(st, 2);
  const antes = st.cliente;
  assert.equal(T.entregar(st).ok, true);
  assert.equal(st.cliente, antes + 1, 'llega otro cliente'); assert.deepEqual(st.taco, T.tacoVacio());
  assert.ok(st.aprendidas.includes('pina') && st.numeros.includes(2));
  T.cuantos(st, 7); assert.equal(st.taco.n, 1, 'solo de uno a tres');
});

test('la partida: quien atiende bien sube de nivel y suma; quien no entrega pierde a sus clientes y se acaba antes', () => {
  const a = T.crearTaquero(11);
  let espera = 0;
  while (!a.fin) { T.pasoTaquero(a, 0.25); espera += 0.25; if (espera >= 4) { armar(a); T.entregar(a); espera = 0; } }
  assert.equal(a.vidas, T.TAQUERO.vidas, 'nadie se fue');
  assert.ok(a.aciertos >= 15 && a.puntos >= a.aciertos * 10, `${a.aciertos} pedidos, ${a.puntos} puntos`);
  assert.ok(T.nivelDe(a.aciertos) === 3 && a.aprendidas.length >= 8, `aprendió ${a.aprendidas.length} palabras`);
  assert.ok(a.eventos.some((e) => e.tipo === 'bien' && e.gracias && e.gracias.es));
  assert.equal(a.t, T.TAQUERO.dur);
  const b = T.crearTaquero(11);
  while (!b.fin) T.pasoTaquero(b, 0.5);
  assert.equal(b.vidas, 0); assert.equal(b.idos, 3); assert.ok(b.t < T.TAQUERO.dur, 'se acaba antes del tiempo');
  assert.equal(b.eventos.filter((e) => e.tipo === 'fin').length, 1);
  assert.deepEqual(T.crearTaquero(4).pedido, T.crearTaquero(4).pedido, 'con la misma semilla, la misma partida');
});

test('la marca de «¡Arma el taco!» se guarda con las de las maquinitas y usa la misma ficha', () => {
  const m = { mandados: { domingo: 1 } };
  assert.equal(M.meterFicha(m, '2026-12-13').como, 'domingo');
  assert.deepEqual(M.anotarPuntos(m, 'taquero', 85), { record: 85, nuevo: true });
  assert.equal(M.guardado(m).records.taquero, 85);
  assert.equal(M.anotarPuntos(m, 'otra-cosa', 5).record, 0);
  assert.equal(m.mandados.domingo, 0, 'ganar no da dinero');
});

test('Granma: con «mijo», sin regaños y sin tratar en masculino a quien juega', () => {
  for (const l of ['es', 'en']) assert.match(T.TAQUERO_TXT.granma[l], /\bmijo\b/);
  for (const [p, n, s] of [[0, false, 0], [40, false, 3], [150, false, 9], [90, true, 6]]) {
    const d = T.alTerminarTaquero(p, n, s);
    assert.match(d.es, /\bmijo\b/); assert.match(d.en, /\bmijo\b/);
    assert.doesNotMatch(d.es, /perdiste|no sirves|error|mal\b/i);
  }
  assert.doesNotMatch(JSON.stringify([T.TAQUERO_TXT, T.GRACIAS, T.alTerminarTaquero(90, true, 6)].map((x) => x.es || x)), /\btaquero\b|cansado|bienvenido/i);
});

test('la vista: la hoja del Puesto de tacos lo ofrece, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-taquero.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(paradas, /data-pa-taq/); assert.match(paradas, /seccionTaquero\(\)/);
  assert.match(vista, /visibilitychange/); assert.match(vista, /meterFicha\(/); assert.match(vista, /anotarPuntos\([^)]*'taquero'/);
  assert.match(vista, /aria-pressed/, 'lo de encima se marca como puesto o no');
  assert.doesNotMatch(vista, /style\.(width|height)\b/);
  const bloque = css.slice(css.indexOf('/* ¡Arma el taco!'));
  assert.ok(bloque.length > 100, 'hay CSS del taquero');
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  assert.match(bloque, /prefers-reduced-motion:no-preference/);
});
