// «Brincos por el mandado», la cuarta maquinita de la Dulcería (SPEC-manejo-brincos): los tres mundos, la lista de Granma, correr y brincar,
// lo que se agarra, los tropiezos, la puerta, el fin y la marca. Un ayudante juega los tres mundos completos para comprobar que se pueden
// terminar, y otro comprueba que cada cosa del mercado se alcanza con un brinco desde donde se puede estar parado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as B from '../js/manejo/brincos.js';
import * as M from '../js/manejo/maquinitas.js';
import { PRODUCTOS } from '../js/manejo/marchante.js';
import { MAQUINITAS_JUEGO } from '../js/manejo/paradas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|guns?|disparo\w*|shoot\w*|matar|kill\w*)\b/i;
const DT = B.BRINCOS.dt, HN = B.BRINCOS.altoNino, W = B.BRINCOS.ancho;
const D = { der: true }, DS = { der: true, salto: true }, N = {}, I = { izq: true }, IS = { izq: true, salto: true }, S = { salto: true };
/** Avanza `n` cuadros con el mismo mando y junta los avisos. */
const correr = (st, n, mando = N) => { const ev = []; for (let k = 0; k < n && !st.fin; k++) { B.pasoBrincos(st, DT, mando); ev.push(...st.eventos); } return ev; };
/** Una partida ya jugando en el mundo `nivel` (pasa por las puertas de los anteriores, como en el juego). */
function enMundo(nivel, semilla = 1) {
  const st = B.crearBrincos(semilla);
  B.empezarMundo(st);
  while (st.nivel < nivel) { const m = B.mapaDe(st.nivel); st.h.x = m.puerta.x + 0.2; st.h.y = m.puerta.y - HN; B.pasoBrincos(st, DT, N); B.empezarMundo(st); }
  return st;
}
/** Para a quien juega, quieto, sobre el piso de la columna `cx` con los pies en el renglón `cy`. */
const parar = (st, cx, cy) => Object.assign(st.h, { x: cx + 0.2, y: cy - HN, vx: 0, vy: 0, suelo: true, sobre: -1, inv: 0, coyote: 0, colchon: 0, tenia: false, rebota: false });
const libre = (m, cx, cy) => cy < 0 || (m.filas[cy] && (m.filas[cy][cx] === ' ' || m.filas[cy][cx] === undefined));

// Lo que se aprieta en cada cuadro (k) durante un rato: correr, esperar, brinco largo o brinquito, seguir o detenerse.
const PLANES = [
  () => D, () => N, () => I,
  ...[0, 6, 12, 18, 24, 30].flatMap((w) => [
    (k) => (k < w ? D : k < w + 22 ? DS : D), (k) => (k < w ? D : k < w + 22 ? DS : N), (k) => (k < w ? D : k < w + 7 ? DS : D),
    (k) => (k < w ? N : k < w + 22 ? DS : D), (k) => (k < w ? N : k < w + 22 ? DS : N),
  ]),
  (k) => (k < 22 ? IS : N), (k) => (k < 12 ? I : N),
];
const OTROS = [(k) => (k < 22 ? S : N), (k) => (k < 7 ? S : N), ...[0, 8, 16].flatMap((w) => [(k) => (k < w ? I : k < w + 22 ? IS : I), (k) => (k < w ? I : k < w + 22 ? IS : N), (k) => (k < w ? I : k < w + 7 ? IS : N)])];
const LARGO = 70;
/** El ayudante: prueba cada plan en una copia de la partida y se queda con el que llega más lejos sin tropezar; lo hace completo y vuelve a pensar. */
function planear(st) {
  let mejor = PLANES[0], mv = -Infinity;
  for (const p of PLANES) {
    const c = structuredClone(st), v0 = c.vidas, n0 = c.nivel, vivo = () => !c.fin && c.fase === 'juego';
    for (let k = 0; k < LARGO && vivo(); k++) B.pasoBrincos(c, DT, p(k));
    for (let k = 0; k < 60 && vivo(); k++) B.pasoBrincos(c, DT, N);
    const v = c.nivel > n0 || c.gano ? 10000 : c.h.x - (v0 - c.vidas) * 300 + (c.h.suelo ? 0.3 : 0);
    if (v > mv) { mv = v; mejor = p; }
  }
  return mejor;
}
function jugarTodo(semilla) {
  const st = B.crearBrincos(semilla), tiempos = [];
  let p = PLANES[0], k = LARGO;
  while (!st.fin && st.tNivel < 200) {
    if (st.fase === 'lista') { B.empezarMundo(st); k = LARGO; }
    if (k >= LARGO) { p = planear(st); k = 0; }
    const n = st.nivel, t = st.tNivel;
    B.pasoBrincos(st, DT, p(k++));
    if (st.nivel !== n || st.fin) tiempos.push(t);
  }
  return { st, tiempos };
}

test('la cuarta maquinita: Granma la explica con «mijo», nada feo y sin armas en ningún texto', () => {
  const j = M.juegoDe('brincos');
  assert.ok(j && j.propia, 'está en JUEGOS y trae su propia pantalla');
  assert.equal(B.BRINCOS_TXT, j, 'un solo texto para la hoja de la Dulcería y la portada del juego');
  for (const l of ['es', 'en']) { assert.match(j.granma[l], /\bmijo\b/); assert.ok(j.nombre[l] && j.como[l]); }
  assert.deepEqual(MAQUINITAS_JUEGO[3], ['brincos', j.color], 'su gabinete lleva su color');
  const textos = [j, B.MUNDOS.map((m) => m.nombre), B.TROPIEZOS];
  for (const p of PRODUCTOS) for (const tipo of ['bien', 'otro']) for (const completa of [false, true]) textos.push(B.dichoDe({ tipo, id: p.id, completa }));
  for (const completa of [false, true]) for (const limpio of [false, true]) for (const bono of [0, 40]) textos.push(B.cuentaDe({ completa, limpio, bono, trajo: 2 }));
  for (const [p, nuevo, gano, mundos] of [[0, false, false, 0], [40, false, false, 1], [90, false, false, 2], [300, false, true, 3], [320, true, true, 3], [10, true, false, 0]]) {
    const d = B.alTerminarBrincos(p, nuevo, gano, mundos);
    textos.push(d);
    assert.match(d.es, /\bmijo\b/); assert.match(d.en, /\bmijo\b/); assert.match(d.es, new RegExp(String(p)));
    assert.doesNotMatch(`${d.es} ${d.en}`, /\bmal\b|perdiste|no sirves|error|you lost|\bbad\b/i, 'Granma nunca regaña');
  }
  assert.doesNotMatch(JSON.stringify(textos), FEO);
  for (const t of Object.values(B.TROPIEZOS)) assert.ok(t.es && t.en);
  assert.equal(B.dichoDe({ tipo: 'otro', id: 'no-existe' }), null);
});

test('los tres mundos: mapas parejos, con inicio, puerta de Granma, banderines y cosas del mercado de sobra', () => {
  assert.equal(B.MUNDOS.length, 3);
  assert.deepEqual(B.MUNDOS.map((m) => m.id), ['pueblo', 'milpa', 'feria']);
  assert.equal(B.mapaDe(3), null);
  for (const [n, mundo] of B.MUNDOS.entries()) {
    const m = B.mapaDe(n);
    assert.ok(mundo.nombre.es && mundo.nombre.en && mundo.par >= 60);
    assert.equal(m.filas.length, B.BRINCOS.alto);
    for (const f of m.filas) assert.equal(f.length, m.ancho, `${m.id}: renglones del mismo ancho`);
    assert.ok(m.ancho >= 120, `${m.id}: mide ${m.ancho} cuadros`);
    assert.ok(m.lugares.length >= 8, `${m.id}: ${m.lugares.length} cosas del mercado (3 de la lista y otras que no van)`);
    assert.ok(m.banderines.length >= 2 && m.dulces.length >= 15 && m.gallinas.length >= 2, `${m.id}: banderines, dulces y gallinas`);
    assert.ok(m.inicio.x < 6 && m.puerta.x > m.ancho - 10, `${m.id}: se empieza a la izquierda y la puerta está al final`);
    // lo de hasta arriba queda libre (ahí van el marcador y la lista) y todo lo que se agarra se ve en la pantalla
    for (const cosa of [...m.dulces, ...m.lugares]) assert.ok(cosa.y >= 2.5, `${m.id}: nada tapado por el marcador (${JSON.stringify(cosa)})`);
    assert.doesNotMatch(m.filas[0] + m.filas[1], /\S/, `${m.id}: los dos renglones de arriba van vacíos`);
    // el piso de abajo tiene zanjas, pero ninguna tan ancha que no se pueda brincar sin una tabla
    assert.match(m.filas[B.BRINCOS.alto - 1], /#/);
  }
  assert.ok(B.mapaDe(1).tablas.length >= 1 && B.mapaDe(2).tablas.length >= 2, 'de la milpa en adelante hay tablas que van y vienen');
});

test('la lista de Granma: tres cosas por mundo, sin repetir, y cada mundo trae esas tres entre lo que hay', () => {
  for (const semilla of [1, 2, 3, 7, 50]) {
    const st = B.crearBrincos(semilla);
    assert.equal(st.listas.length, 3);
    assert.equal(new Set(st.listas.flat()).size, 9, 'nueve cosas distintas en la partida');
    for (const id of st.listas.flat()) assert.ok(PRODUCTOS.some((p) => p.id === id));
    for (let n = 0; n < 3; n++) {
      const s = enMundo(n, semilla), lista = s.listas[n], de = s.productos.filter((p) => lista.includes(p.id));
      assert.deepEqual(de.map((p) => p.id).sort(), lista.slice().sort(), `mundo ${n}: cada cosa de la lista está una sola vez`);
      assert.ok(s.productos.length - de.length >= 3, 'y hay otras que no van, para fijarse bien');
      const x = de.map((p) => p.x), ancho = B.mapaDe(n).ancho;
      assert.ok(Math.min(...x) < ancho * 0.45 && Math.max(...x) > ancho * 0.55, 'repartidas a lo largo del mundo');
    }
  }
  assert.deepEqual(B.crearBrincos(9).listas, B.crearBrincos(9).listas, 'con la misma semilla sale lo mismo');
  assert.notDeepEqual(B.crearBrincos(9).listas, B.crearBrincos(10).listas);
});

test('mientras se lee la lista el tiempo no corre; «¡Vamos!» empieza el mundo', () => {
  const st = B.crearBrincos(4);
  assert.equal(st.fase, 'lista'); assert.deepEqual(st.eventos, [{ tipo: 'lista', nivel: 0 }]);
  const x = st.h.x; correr(st, 120, D);
  assert.equal(st.t, 0); assert.equal(st.h.x, x);
  B.empezarMundo(st); assert.equal(st.fase, 'juego');
  correr(st, 60, D);
  assert.ok(st.t > 0.9 && st.h.x > x + 3, 'ya corre');
});

test('correr y brincar: arranca y frena pronto, el brinco largo sube más de dos cuadros y el corto menos, y da igual a cuántos cuadros dibuje', () => {
  const st = enMundo(0); const piso = st.h.y;
  correr(st, 30, D);
  assert.ok(st.h.vx > B.BRINCOS.vel * 0.95 && st.h.mira === 1, 'en medio segundo ya va a todo lo que da');
  correr(st, 12, N); assert.equal(st.h.vx, 0, 'y al soltar se detiene pronto');
  correr(st, 20, I); assert.ok(st.h.vx < 0 && st.h.mira === -1);
  // brinco largo y brinquito (soltando pronto)
  const alto = (cuadros) => { const s = enMundo(0); let min = s.h.y; for (let k = 0; k < 80; k++) { B.pasoBrincos(s, DT, k < cuadros ? S : N); min = Math.min(min, s.h.y); } assert.ok(s.h.suelo, 'vuelve a caer al piso'); return piso - min; };
  const largo = alto(30), corto = alto(3);
  assert.ok(largo > 2.1 && largo < 2.8, `brinco largo: ${largo.toFixed(2)} cuadros`);
  assert.ok(corto > 0.4 && corto < largo - 0.8, `brinquito: ${corto.toFixed(2)} cuadros`);
  // dejar el botón apretado no vuelve a brincar al caer
  const s2 = enMundo(0); const ev = correr(s2, 200, S);
  assert.equal(ev.filter((e) => e.tipo === 'salto').length, 1);
  // a 30 cuadros por segundo llega al mismo lugar que a 60
  const a = enMundo(0), b = enMundo(0);
  for (let k = 0; k < 120; k++) B.pasoBrincos(a, DT, k > 20 && k < 40 ? DS : D);
  for (let k = 0; k < 60; k++) B.pasoBrincos(b, DT * 2, k > 10 && k < 20 ? DS : D);
  assert.ok(Math.abs(a.h.x - b.h.x) < 0.4, `${a.h.x.toFixed(2)} y ${b.h.x.toFixed(2)}`);
  // no se sale por la orilla izquierda
  const s3 = enMundo(0); correr(s3, 200, I); assert.ok(s3.h.x >= 0);
});

test('agarrar: lo de la lista suma 20 y se palomea; lo que no va resta 5 sin bajar de cero; cada dulce suma 2', () => {
  const st = enMundo(0, 3), lista = st.listas[0];
  const sobre = (p) => { st.h.x = p.x - W / 2; st.h.y = p.y - HN / 2; st.h.vx = st.h.vy = 0; B.pasoBrincos(st, DT, N); return st.eventos.slice(); };
  const otro = st.productos.find((p) => !lista.includes(p.id));
  let ev = sobre(otro);
  assert.deepEqual(ev.find((e) => e.tipo === 'otro'), { tipo: 'otro', id: otro.id });
  assert.equal(st.puntos, 0, 'no baja de cero'); assert.equal(st.otros, 1); assert.ok(otro.ya);
  assert.ok(st.aprendidas.includes(otro.id), 'también se aprende su nombre');
  const d = st.dulces[0]; st.h.x = d.x - W / 2; st.h.y = d.y - HN / 2; st.h.vy = 0; B.pasoBrincos(st, DT, N);
  assert.ok(st.eventos.some((e) => e.tipo === 'dulce') && st.puntos === B.PREMIOS.dulce && d.ya);
  const de = st.productos.filter((p) => lista.includes(p.id));
  ev = sobre(de[0]);
  assert.deepEqual(ev.find((e) => e.tipo === 'bien'), { tipo: 'bien', id: de[0].id, puntos: 20, completa: false });
  assert.equal(st.puntos, 22); assert.equal(st.tengo.filter(Boolean).length, 1);
  sobre(de[1]); ev = sobre(de[2]);
  assert.ok(ev.find((e) => e.tipo === 'bien').completa, 'con la tercera, la lista está completa');
  assert.deepEqual(st.tengo, [true, true, true]);
  const otro2 = st.productos.find((p) => !p.ya); sobre(otro2);
  assert.equal(st.puntos, 22 + 40 - 5);
});

test('tropezar: el nopal pica, la gallina de lado estorba y encima te avienta, la zanja te regresa al banderín; con tres tropiezos se acaba', () => {
  // el nopal
  let st = enMundo(0); const m = B.mapaDe(0);
  let nopal = null; for (let cy = 0; cy < 10 && !nopal; cy++) { const cx = m.filas[cy].indexOf('^'); if (cx >= 0) nopal = { cx, cy }; }
  parar(st, nopal.cx - 1, nopal.cy + 1); st.h.x = nopal.cx - W + 0.05;
  let ev = correr(st, 20, D);
  assert.deepEqual(ev.find((e) => e.tipo === 'ay'), { tipo: 'ay', que: 'nopal' });
  assert.equal(st.vidas, 2); assert.ok(st.h.inv > 0, 'un ratito no te vuelve a picar');
  ev = correr(st, 10, D); assert.equal(st.vidas, 2);
  // la gallina: de lado y por arriba
  st = enMundo(0); const g = st.gallinas[0];
  st.h.x = g.x - W + 0.1; st.h.y = g.y + 0.7 - HN; st.h.vy = 0; st.h.suelo = true;
  ev = correr(st, 2, N);
  assert.deepEqual(ev.find((e) => e.tipo === 'ay'), { tipo: 'ay', que: 'gallina' });
  st = enMundo(0); const g2 = st.gallinas[0];
  st.h.x = g2.x + 0.1; st.h.y = g2.y - HN - 0.6; st.h.vy = 3; st.h.suelo = false;
  ev = correr(st, 12, N);
  assert.ok(ev.some((e) => e.tipo === 'rebote') && st.vidas === 3, 'caerle encima no lastima a nadie');
  assert.ok(g2.echada > 0, 'la gallina se echa un momento');
  let arriba = st.h.y; for (let k = 0; k < 50; k++) { B.pasoBrincos(st, DT, N); arriba = Math.min(arriba, st.h.y); }
  assert.ok(g2.y - HN - arriba > 3, `y te avienta más alto que un brinco (${(g2.y - HN - arriba).toFixed(2)} cuadros)`);
  // la zanja: sin banderín regresa al inicio; con banderín, ahí
  st = enMundo(0); st.h.y = B.BRINCOS.alto + 2; ev = correr(st, 1, N);
  assert.ok(ev.some((e) => e.tipo === 'lodo') && st.vidas === 2);
  assert.ok(Math.abs(st.h.x + W / 2 - (m.inicio.x + W / 2)) < 1.2 && st.h.suelo, 'regresa al inicio');
  const b = m.banderines[0]; parar(st, Math.floor(b.x) - 1, b.y); ev = correr(st, 30, D);
  assert.ok(ev.some((e) => e.tipo === 'banderin') && st.banderin === 0);
  st.h.y = B.BRINCOS.alto + 2; correr(st, 1, N);
  assert.ok(Math.abs(st.h.x + W / 2 - b.x) < 0.01 && st.vidas === 1, 'regresa al banderín');
  st.h.y = B.BRINCOS.alto + 2; ev = correr(st, 1, N);
  assert.ok(st.fin && !st.gano && st.fase === 'fin');
  assert.deepEqual(ev.find((e) => e.tipo === 'fin'), { tipo: 'fin', puntos: st.puntos, gano: false });
  const t = st.t; B.pasoBrincos(st, 1, D); assert.equal(st.t, t, 'ya terminada no avanza');
});

test('la puerta de Granma: bono por la lista completa, sin errores y por llegar pronto; un corazón de regalo; al tercer mundo se gana', () => {
  const st = enMundo(0, 5), lista = st.listas[0];
  for (const p of st.productos.filter((q) => lista.includes(q.id))) { st.h.x = p.x - W / 2; st.h.y = p.y - HN / 2; st.h.vy = 0; B.pasoBrincos(st, DT, N); }
  st.vidas = 2; const antes = st.puntos, m = B.mapaDe(0);
  st.h.x = m.puerta.x + 0.2; st.h.y = m.puerta.y - HN; B.pasoBrincos(st, DT, N);
  const e = st.eventos.find((q) => q.tipo === 'puerta');
  assert.ok(e.completa && e.limpio && e.trajo === 3);
  assert.equal(e.bono, B.PREMIOS.completa + B.PREMIOS.limpio + e.rapidez); assert.ok(e.rapidez === B.PREMIOS.rapidez, 'llegó de volada');
  assert.equal(st.puntos, antes + e.bono);
  assert.equal(st.vidas, 3, 'Granma te da un corazón (sin pasar de tres)');
  assert.equal(st.nivel, 1); assert.equal(st.fase, 'lista'); assert.equal(st.mundos, 1);
  assert.deepEqual(st.eventos[st.eventos.length - 1], { tipo: 'lista', nivel: 1 });
  assert.deepEqual(st.tengo, [false, false, false]);
  assert.match(B.cuentaDe(e).es, /completo y sin errores/);
  // sin traer nada y tarde: no hay bono, pero se pasa igual
  B.empezarMundo(st); st.tNivel = 500; const m1 = B.mapaDe(1); st.h.x = m1.puerta.x + 0.2; st.h.y = m1.puerta.y - HN; const p1 = st.puntos; B.pasoBrincos(st, DT, N);
  const e1 = st.eventos.find((q) => q.tipo === 'puerta');
  assert.equal(e1.bono, 0); assert.equal(st.puntos, p1); assert.equal(st.nivel, 2); assert.match(B.cuentaDe(e1).es, /Trajiste 0 de 3/);
  B.empezarMundo(st); const m2 = B.mapaDe(2); st.h.x = m2.puerta.x + 0.2; st.h.y = m2.puerta.y - HN; st.tNivel = 500; const p2 = st.puntos; B.pasoBrincos(st, DT, N);
  assert.ok(st.fin && st.gano && st.mundos === 3);
  assert.equal(st.puntos, p2 + st.vidas * B.PREMIOS.corazon, 'cada corazón que te queda suma 10');
});

test('un ayudante termina los tres mundos sin perder los tres corazones, y dentro del tiempo que da bono', () => {
  for (const semilla of [1, 2, 3]) {
    const { st, tiempos } = jugarTodo(semilla);
    assert.ok(st.fin && st.gano && st.mundos === 3, `semilla ${semilla}: llegó al mundo ${st.nivel + 1} (x=${st.h.x.toFixed(1)}), corazones ${st.vidas}`);
    assert.ok(st.vidas >= 1 && st.puntos > 0);
    for (const [n, t] of tiempos.entries()) assert.ok(t < B.MUNDOS[n].par, `el mundo ${n + 1} se puede terminar en menos de ${B.MUNDOS[n].par} s (${t.toFixed(0)} s)`);
  }
});

test('cada cosa del mercado se alcanza con un brinco desde algún lugar donde se puede estar parado', () => {
  for (let n = 0; n < 3; n++) {
    const base = enMundo(n), m = B.mapaDe(n);
    for (const [i, lugar] of m.lugares.entries()) {
      const lugares = [];
      for (let cx = Math.floor(lugar.x) - 4; cx <= Math.floor(lugar.x) + 4; cx++) for (let cy = 3; cy <= 8; cy++) {
        if (cx < 0 || cx >= m.ancho || !'#B='.includes(m.filas[cy][cx]) || !libre(m, cx, cy - 1) || !libre(m, cx, cy - 2)) continue;
        lugares.push([cx, cy]);
      }
      for (const t of base.tablas) if (Math.abs(t.x + 1.5 - lugar.x) < 6) lugares.push([Math.floor(t.x) + 1, t.y]);
      let llega = false;
      busca: for (const [cx, cy] of lugares) for (const plan of [...PLANES, ...OTROS]) {
        const c = structuredClone(base);
        c.gallinas = []; for (const [k, p] of c.productos.entries()) p.ya = k !== i;
        parar(c, cx, cy);
        for (let k = 0; k < 90 && !c.fin && !c.productos[i].ya; k++) B.pasoBrincos(c, DT, plan(k));
        if (c.productos[i].ya && c.vidas === 3) { llega = true; break busca; }
      }
      assert.ok(llega, `${m.id}: lo que está en x=${lugar.x}, y=${lugar.y} se puede agarrar`);
    }
  }
});

test('la marca se guarda con las de las maquinitas y la ficha es la misma', () => {
  assert.ok(M.CON_MARCA.includes('brincos'));
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-13').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'brincos', 240), { record: 240, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'brincos', 100), { record: 240, nuevo: false });
  assert.equal(M.guardado(m).records.brincos, 240);
});

test('la vista: la hoja la ofrece con su propia pantalla, pausa con la pestaña oculta, mandos de 44 px o más y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-brincos.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const maq = readFileSync(new URL('../js/vistas/manejo-maquinitas.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(paradas, /montarBrincos\(/); assert.match(paradas, /j\.propia/); assert.match(paradas, /brincos\.destruir\(\)/);
  assert.match(maq, /j\.propia\) return/, 'la pantalla de los otros juegos no la abre');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/); assert.match(vista, /anotarPuntos\([^)]*'brincos'/);
  assert.match(vista, /aria-live/); assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /stopPropagation\(\)/);
  assert.match(vista, /ejeHorizontal\(/, 'lee el dedo también con el juego girado');
  assert.doesNotMatch(vista, /style\.(width|height)\b/);
  assert.doesNotMatch(vista, /<img|https?:\/\/(?!www\.w3\.org)/, 'sin imágenes ni direcciones de fuera');
  const bloque = css.slice(css.indexOf('/* Brincos por el mandado'));
  assert.ok(css.includes('/* Brincos por el mandado') && bloque.length > 100, 'hay CSS del juego');
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  for (const m of bloque.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(m[1].replace(/animation-timing-function:[^;}]*/g, '').replace(/transform|opacity/g, ''), /[a-z-]+:/, 'los movimientos solo usan transform y opacity (y su curva)');
  assert.match(bloque, /prefers-reduced-motion:no-preference/);
  const boton = /\.mj-bri-boton\{width:(\d+)px;height:(\d+)px/.exec(bloque);
  assert.ok(boton && +boton[1] >= 44 && +boton[2] >= 44, 'los botones de correr y brincar miden 44 px o más');
});
