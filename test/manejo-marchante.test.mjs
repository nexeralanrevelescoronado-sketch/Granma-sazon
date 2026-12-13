// «La lotería del marchante» en la Fonda del mercado (SPEC-manejo-marchante): productos bilingües, la tabla y el mazo, tocar, «No lo tengo»,
// líneas, ¡Lotería!, el tiempo de cada carta, la ayuda de la primera vez y la marca.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../js/manejo/marchante.js';
import * as M from '../js/manejo/maquinitas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;
const eventos = (st) => st.eventos.splice(0);
/** Juega la carta que va como alguien que sabe: la toca si está en la tabla; si no, «No lo tengo». */
const bien = (st) => { const i = st.tabla.indexOf(st.carta); return i >= 0 ? L.tocar(st, i) : L.noTengo(st); };
/** Deja pasar la pausa entre cartas. */
const esperar = (st) => { let k = 0; while (st.carta === null && !st.fin && k++ < 400) L.pasoMarchante(st, 0.05); };

test('lo que vende el marchante: 16 productos únicos, bilingües, con artículo como en la lotería; nada feo', () => {
  assert.equal(L.PRODUCTOS.length, 16);
  assert.equal(new Set(L.PRODUCTOS.map((p) => p.id)).size, 16);
  for (const p of L.PRODUCTOS) {
    assert.match(p.es, /^(el|la|los|las) \S/, p.id); assert.match(p.en, /^the \S/, p.id);
    assert.ok(p.es.endsWith(p.sola.es) && p.en.endsWith(p.sola.en), `${p.id}: la palabra suelta es la misma que se canta`);
  }
  assert.equal(new Set(L.PRODUCTOS.map((p) => p.en)).size, 16); assert.equal(new Set(L.PRODUCTOS.map((p) => p.es)).size, 16);
  assert.doesNotMatch(JSON.stringify([L.PRODUCTOS, L.MARCHANTE_TXT, L.BRAVOS]), FEO);
  assert.equal(L.LINEAS.length, 8);
});

test('la tabla: 9 productos distintos y un mazo con esos 9 más 3 que no tienes; la primera carta ya está cantada', () => {
  for (let s = 1; s <= 40; s++) {
    const st = L.crearMarchante(s);
    assert.equal(st.tabla.length, 9); assert.equal(new Set(st.tabla).size, 9);
    const todas = [st.carta, ...st.mazo];
    assert.equal(todas.length, 12); assert.equal(new Set(todas).size, 12);
    assert.equal(todas.filter((id) => st.tabla.includes(id)).length, 9);
    assert.ok(st.ayuda, 'la primera vez que se oye una palabra va con su traducción');
    assert.deepEqual(eventos(st).map((e) => e.tipo), ['tabla', 'carta']);
  }
  assert.notDeepEqual(L.crearMarchante(1).tabla, L.crearMarchante(2).tabla);
  assert.deepEqual(L.crearMarchante(7).tabla, L.crearMarchante(7).tabla, 'con la misma semilla sale la misma partida');
});

test('tocar la carta cantada pone el frijolito y da puntos; otra casilla no, y el marchante dice cuál era', () => {
  const st = L.crearMarchante(3); eventos(st);
  while (!st.tabla.includes(st.carta)) { L.noTengo(st); esperar(st); }
  eventos(st);
  const id = st.carta, i = st.tabla.indexOf(id), otra = (i + 1) % 9, p0 = st.puntos;
  const m = L.tocar(st, otra);
  assert.equal(m.tipo, 'mal'); assert.equal(m.tocada, st.tabla[otra]); assert.equal(m.donde, i);
  assert.equal(st.puntos, p0); assert.equal(st.racha, 0); assert.equal(st.errores, 1);
  assert.ok(!st.marcadas[otra] && !st.marcadas[i]);
  assert.equal(st.mazo[st.mazo.length - 1], id, 'la carta fallada vuelve al final del mazo');
  const d = L.dicho(m);
  assert.ok(d.es.includes(L.producto(id).es) && d.en.includes(L.producto(id).en) && d.en.includes(L.producto(m.tocada).en), `${d.es} | ${d.en}`);
  assert.equal(L.tocar(st, i), null, 'durante la pausa no se toca');
  esperar(st); eventos(st);
  const id2 = st.carta, j = st.tabla.indexOf(id2);
  const b = j >= 0 ? L.tocar(st, j) : L.noTengo(st);
  assert.equal(b.tipo, 'bien'); assert.ok(b.premio >= L.PREMIOS.carta);
  assert.equal(st.puntos, p0 + b.premio);
  if (j >= 0) { assert.ok(st.marcadas[j]); esperar(st); assert.equal(L.tocar(st, j), null, 'una casilla ya marcada no hace nada'); }
  assert.ok(st.aprendidas.includes(id2));
});

test('«No lo tengo»: bien cuando la carta no está en tu tabla; si sí está, te la enseña y vuelve', () => {
  const st = L.crearMarchante(11); let fuera = 0, dentro = 0;
  for (let k = 0; k < 60 && (fuera < 1 || dentro < 1); k++) {
    eventos(st);
    const id = st.carta, esta = st.tabla.includes(id), p0 = st.puntos, e = L.noTengo(st);
    if (esta) { dentro++; assert.equal(e.tipo, 'mal'); assert.equal(e.tocada, null); assert.equal(st.puntos, p0); assert.match(L.dicho(e).es, /Sí está en tu tabla/); assert.ok(st.mazo.includes(id)); }
    else { fuera++; assert.equal(e.tipo, 'bien'); assert.equal(e.i, -1); assert.ok(st.puntos > p0); assert.match(L.dicho(e).en, /wasn’t on your board/); assert.ok(!st.mazo.includes(id)); }
    esperar(st);
  }
  assert.ok(fuera >= 1 && dentro >= 1);
});

test('jugando bien: salen líneas, se llena la tabla (¡Lotería!) y llega una tabla nueva con productos que no tenías', () => {
  const st = L.crearMarchante(5); eventos(st);
  const primera = st.tabla.slice(); let lineas = 0, loteria = null, cartas = 0;
  while (!loteria && cartas < 20) {
    const e = bien(st); cartas++;
    assert.equal(e.tipo, 'bien');
    lineas += e.lineas.length;
    if (e.loteria) loteria = e;
    else esperar(st);
  }
  assert.ok(loteria, 'se llena la tabla'); assert.equal(cartas, 12, 'las 9 de la tabla y las 3 que no tienes');
  assert.equal(lineas, 8, 'al llenarla salieron las 8 líneas'); assert.equal(st.lineas, 8); assert.equal(st.tablas, 1);
  assert.ok(loteria.premio >= L.PREMIOS.carta + L.PREMIOS.linea + L.PREMIOS.loteria);
  assert.equal(st.puntos, 12 * (L.PREMIOS.carta + L.PREMIOS.rapido) + 10 * L.PREMIOS.racha + 8 * L.PREMIOS.linea + L.PREMIOS.loteria);
  assert.equal(st.aprendidas.length, 12);
  esperar(st);
  assert.ok(eventos(st).some((e) => e.tipo === 'tabla'), 'llega una tabla nueva');
  assert.ok(st.marcadas.every((m) => !m)); assert.equal(st.hechas.length, 0);
  assert.equal(st.tabla.filter((id) => !primera.includes(id)).length, 7, 'la tabla nueva trae los 7 productos que no tenías');
  // en la segunda tabla, lo ya oído se canta sin traducción
  let sinAyuda = 0;
  for (let k = 0; k < 12 && !st.fin; k++) { if (!st.ayuda) sinAyuda++; bien(st); esperar(st); }
  assert.ok(sinAyuda >= 8, `la segunda vuelta ya es de memoria (${sinAyuda} sin ayuda)`);
});

test('el tiempo: si se va una carta de tu tabla, vuelve; si no la tenías, dejarla pasar está bien; cada vez hay menos tiempo', () => {
  const st = L.crearMarchante(8); eventos(st);
  let paso = false, nada = false;
  for (let k = 0; k < 14 && !(paso && nada); k++) {
    const id = st.carta, esta = st.tabla.includes(id), r0 = st.racha, e0 = st.errores;
    L.pasoMarchante(st, st.tCarta + 0.01);
    const ev = eventos(st).find((e) => e.tipo === 'paso' || e.tipo === 'nada');
    if (esta) { paso = true; assert.equal(ev.tipo, 'paso'); assert.ok(st.mazo.includes(id)); assert.equal(st.racha, 0); assert.match(L.dicho(ev).en, /went by/); assert.match(L.dicho(ev).en, /^[A-Z]/); }
    else { nada = true; assert.equal(ev.tipo, 'nada'); assert.equal(st.racha, r0); }
    assert.equal(st.errores, e0, 'dejar pasar no cuenta como error');
    esperar(st);
  }
  assert.ok(paso && nada);
  assert.equal(L.tiempoDe(0), L.MARCHANTE.tiempo); assert.ok(L.tiempoDe(5) < L.tiempoDe(0)); assert.equal(L.tiempoDe(200), L.MARCHANTE.tiempoMin);
  assert.ok(L.MARCHANTE.tiempoMin >= 3, 'siempre da tiempo de leer y buscar');
});

test('la partida termina a los 90 s; sin tocar nada no se rompe ni se queda callado; Granma nunca regaña', () => {
  const st = L.crearMarchante(2); let cartas = 0;
  for (let k = 0; k < 4000 && !st.fin; k++) { L.pasoMarchante(st, 0.05); cartas += eventos(st).filter((e) => e.tipo === 'carta').length; }
  assert.ok(st.fin); assert.equal(st.puntos, 0); assert.ok(cartas > 8, `siguió cantando (${cartas})`);
  assert.equal(L.tocar(st, 0), null); assert.equal(L.noTengo(st), null);
  // jugando siempre bien hasta el final: varias tablas
  const b = L.crearMarchante(4);
  for (let k = 0; k < 4000 && !b.fin; k++) { if (b.carta !== null) { L.pasoMarchante(b, 1.2); if (b.carta !== null) bien(b); } else L.pasoMarchante(b, 0.05); }
  assert.ok(b.fin && b.tablas >= 2 && b.puntos > 300, `${b.tablas} tablas, ${b.puntos} puntos`);
  for (const [p, n, t, a] of [[0, false, 0, 0], [40, false, 0, 4], [200, false, 1, 12], [300, false, 2, 24], [120, true, 0, 9], [10, true, 0, 1]]) {
    const d = L.alTerminarMarchante(p, n, t, a);
    assert.match(d.es, /mijo/); assert.match(d.en, /mijo/); assert.doesNotMatch(d.es + d.en, FEO);
    assert.doesNotMatch(d.es, /\b(mal|perdiste|fallaste|torpe)\b/i);
  }
});

test('la marca se guarda con las de las maquinitas y la ficha es la misma', () => {
  assert.ok(M.CON_MARCA.includes('marchante'));
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-13').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'marchante', 120), { record: 120, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'marchante', 80), { record: 120, nuevo: false });
  assert.equal(M.guardado(m).records.marchante, 120);
});

test('la vista: la hoja del mercado lo ofrece, hay dibujo propio para cada producto, pausa con la pestaña oculta y el CSS cumple el piso', async () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-marchante.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(paradas, /data-pa-mar/); assert.match(paradas, /seccionMarchante\(\)/);
  assert.match(vista, /visibilitychange/); assert.match(vista, /meterFicha\(/); assert.match(vista, /anotarPuntos\([^)]*'marchante'/);
  assert.match(vista, /aria-live/); assert.doesNotMatch(vista, /style\.(width|height)\b/);
  const { DIBUJOS } = await import('../js/manejo/marchante-dibujos.js');
  for (const p of L.PRODUCTOS) { assert.ok(typeof DIBUJOS[p.id] === 'string' && DIBUJOS[p.id].length > 60, `dibujo de ${p.id}`); assert.doesNotMatch(DIBUJOS[p.id], /<text|<image|href=/, `${p.id}: sin letras ni imágenes ajenas`); }
  assert.equal(Object.keys(DIBUJOS).length, L.PRODUCTOS.length);
  const bloque = css.slice(css.indexOf('/* La lotería del marchante'));
  assert.ok(css.includes('/* La lotería del marchante') && bloque.length > 100, 'hay CSS del marchante');
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  assert.match(bloque, /prefers-reduced-motion:no-preference/);
});
