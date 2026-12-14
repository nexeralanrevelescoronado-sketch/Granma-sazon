// «¡Fuera, traviesos!», la quinta maquinita de la Dulcería (SPEC-manejo-traviesos): las tres historias, a quién se le apunta (a las gallinas
// nunca), el morral de granitos, lo que sueltan los traviesos, los tropiezos, los «altos», el más travieso de cada historia, el fin y la
// marca. Un ayudante juega las tres historias completas para comprobar que se pueden terminar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../js/manejo/traviesos.js';
import * as M from '../js/manejo/maquinitas.js';
import { PRODUCTOS } from '../js/manejo/marchante.js';
import { DIBUJOS } from '../js/manejo/marchante-dibujos.js';
import { MAQUINITAS_A, MAQUINITAS_JUEGO } from '../js/manejo/paradas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|guns?|disparo\w*|dispar\w*|shoot\w*|shot|balas?|bullets?|matar|kill\w*)\b/i;
const B = T.TRAVIESOS, DT = B.dt, W = B.ancho;
const N = {}, D = { der: true }, I = { izq: true }, L = { lanza: true };
/** Avanza `n` cuadros con el mismo mando y junta los avisos. */
const correr = (st, n, mando = N) => { const ev = []; for (let k = 0; k < n && !st.fin; k++) { T.pasoTraviesos(st, DT, mando); ev.push(...st.eventos); } return ev; };
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
/** Una partida ya jugando, con quien juega parado en `x`, sin nadie alrededor y sin que salgan las olas (para probar una sola cosa). */
function sola(x = 20, semilla = 1) {
  const st = T.crearTraviesos(semilla);
  T.empezarHistoria(st);
  return limpia(st, x);
}
function limpia(st, x, hasta = Infinity) {
  for (const o of st.olas) if (o.x < hasta) o.ya = true;
  st.bichos = []; st.cola = []; st.granos = []; st.alto = null;
  Object.assign(st.h, { x, y: 0, vx: 0, vy: 0, suelo: true, inv: 0 });
  st.frente = x;
  return st;
}
/** Pone un travieso a `dx` pasos por delante de quien juega (o una gallina con `amiga`). */
function pon(st, tipo, dx, y = 0, extra = {}) {
  const F = T.BICHOS[tipo], x = st.h.x + dx;
  const b = { n: st.sig++, tipo, x, x0: x, y, vx: -F.vel, vy: 0, ancho: F.ancho, alto: F.alto, vel: F.vel, aguante: F.aguante, lleva: 'elote', ola: -1, estado: 'viene', t: 0, fase: 0, alto0: y, baja: false, susto: 0, dir: 1, ...extra };
  st.bichos.push(b);
  return b;
}
const gallina = (st, dx) => pon(st, 'gallina', dx, 0, { amiga: true, estado: 'pasea', lleva: undefined });
const jefeDe = (st) => st.bichos.find((b) => b.jefe);
/** Le cae un granito al más travieso (sin esperar su respiro). */
function granitoAlJefe(st) {
  const j = jefeDe(st);
  j.inv = 0;
  st.granos.push({ n: st.sig++, x: j.x + j.ancho / 2, y: j.y + j.alto / 2, vx: 0, vy: 0, t: 0.5 });
  T.pasoTraviesos(st, DT, N);
  return st.eventos.slice();
}
/** Lleva la partida hasta el más travieso de la historia y lo espanta; devuelve los avisos hasta que empieza lo que sigue. */
function pasarHistoria(st) {
  const H = T.HISTORIAS[st.nivel], n = st.nivel, ev = [];
  if (st.fase === 'cuento') T.empezarHistoria(st);
  limpia(st, H.arena + B.entraArena - 0.05); st.h.inv = 99;
  ev.push(...correr(st, 6, D));
  for (let k = 0; k < 20 && jefeDe(st) && jefeDe(st).estado === 'viene'; k++) ev.push(...granitoAlJefe(st));
  for (let k = 0; k < 200 && st.nivel === n && !st.fin; k++) { T.pasoTraviesos(st, DT, N); ev.push(...st.eventos); }
  return ev;
}

// El ayudante: avanza, lanza si hay a quién (y no hay gallina de por medio), brinca nopales y traviesos de piso, y con el más travieso
// de cada historia se quita de donde va a caer.
function decide(st) {
  const h = st.h, hx = h.x + W / 2, H = T.HISTORIAS[st.nivel];
  const m = { der: false, izq: false, salto: false, lanza: false };
  const malos = st.bichos.filter((b) => !b.amiga && b.estado === 'viene');
  const jefe = malos.find((b) => b.jefe);
  const p = T.apuntar(st);
  if (p.a) {
    const tx = p.a.x + p.a.ancho / 2;
    const estorba = st.bichos.some((g) => g.amiga && g.susto <= 0 && (g.x + 0.4 - hx) * h.mira > 0 && Math.abs(g.x + 0.4 - hx) < Math.abs(tx - hx) && p.a.y < 1.2 && h.y < 0.5);
    if (!estorba) m.lanza = true;
  }
  const voltea = (d) => { if (d > 0 && h.mira < 0) m.der = true; if (d < 0 && h.mira > 0) m.izq = true; };
  if (jefe) {
    const A = st.arena.x0, cx = jefe.x + jefe.ancho / 2, d = cx - hx;
    if (jefe.tipo === 'cuervo') {
      if (jefe.modo === 'aviso') st.huye = hx - A > 6 ? -1 : 1;
      if (jefe.modo === 'aviso' || jefe.modo === 'baja') { if (st.huye > 0) m.der = true; else m.izq = true; } else voltea(d);
    } else if (jefe.tipo === 'raton') {
      if (jefe.modo === 'corre' && Math.abs(d) < 2.6 && Math.sign(d) !== jefe.dir && h.suelo) m.salto = true;
      if (!h.suelo) m.salto = true;
      if (hx < A + 5) m.der = true; else if (hx > A + 7) m.izq = true; else voltea(d);
    } else {
      const cerca = jefe.modo === 'brinca' ? Math.abs(hx - (jefe.x2 + jefe.ancho / 2)) < 2.2 : Math.abs(d) < 2.4;
      const ref = jefe.modo === 'brinca' ? hx - (jefe.x2 + jefe.ancho / 2) : -d;
      if (cerca) { if ((ref >= 0 && hx < A + 10.5) || hx < A + 1.5) m.der = true; else m.izq = true; } else voltea(d);
    }
    return m;
  }
  m.der = true;
  for (const nx of H.nopales) if (nx - (h.x + W) < 0.9 && nx + 1 > h.x && h.suelo) m.salto = true;
  for (const b of malos) { const d = b.x - (h.x + W); if (b.y < 1.0 && d < 1.3 && d > -1 && h.suelo) m.salto = true; }
  if (!h.suelo && h.vy > 0) m.salto = true;
  if (malos.some((b) => b.tipo === 'cuervo' && b.baja && b.x - hx < 5 && b.x - hx > 0)) m.der = false;
  return m;
}
function jugarTodo(semilla) {
  const st = T.crearTraviesos(semilla), tiempos = [], cuenta = {};
  for (let k = 0; k < 60 * 600 && !st.fin; k++) {
    if (st.fase === 'cuento') T.empezarHistoria(st);
    const t = st.tNivel;
    T.pasoTraviesos(st, DT, decide(st));
    for (const e of st.eventos) { cuenta[e.tipo] = (cuenta[e.tipo] || 0) + 1; if (e.tipo === 'historia') tiempos.push(t); }
  }
  return { st, tiempos, cuenta };
}

test('son tres historias, cada una con sus seis cosas, sus olas, dos «altos» y su más travieso', () => {
  assert.deepEqual(T.HISTORIAS.map((h) => h.id), ['milpa', 'mercado', 'fiesta']);
  assert.deepEqual(T.HISTORIAS.map((h) => h.jefe.tipo), ['cuervo', 'raton', 'mapache']);
  assert.deepEqual(T.HISTORIAS.map((_, n) => T.totalDe(n)), [38, 46, 51]);
  for (const [n, H] of T.HISTORIAS.entries()) {
    assert.equal(H.cosas.length, 6); assert.equal(new Set(H.cosas).size, 6);
    for (const id of [...H.cosas, H.jefe.lleva]) {
      const p = PRODUCTOS.find((q) => q.id === id);
      assert.ok(p && p.es && p.en, `${id} es una cosa del mercado con nombre en los dos idiomas`);
      assert.ok(DIBUJOS[id], `${id} tiene su dibujo`);
    }
    assert.ok(!H.cosas.includes(H.jefe.lleva), 'lo que trae el más travieso es distinto a lo demás');
    assert.ok(H.nombre.es && H.nombre.en && H.jefe.nombre.es && H.jefe.nombre.en);
    for (const l of ['es', 'en']) assert.match(H.cuento[l], /\bmijo\b/);
    // las olas van en orden, todas antes del pedazo del más travieso, y hay dos «altos» por historia
    for (const [k, o] of H.olas.entries()) { assert.ok(o.x < H.arena && (k === 0 || o.x > H.olas[k - 1].x), `${H.id}: ola en x=${o.x}`); assert.ok(o.de.length >= 1); }
    assert.equal(H.olas.filter((o) => o.alto).length, 2);
    for (const o of H.olas.filter((q) => q.alto)) assert.ok(o.de.length >= 8, 'en un alto vienen muchos');
    // el primer travieso de cada historia es el de su nombre, para conocerlo con calma
    assert.equal(H.olas[0].de.length, 1); assert.equal(H.olas[0].de[0].tipo, H.jefe.tipo);
    // nada estorba en la salida, ni las gallinas quedan sobre un nopal, ni hay nopales en el pedazo del más travieso
    for (const x of [...H.nopales, ...H.gallinas]) assert.ok(x > 12 && x < H.arena - 2, `${H.id}: x=${x}`);
    for (const g of H.gallinas) for (const x of H.nopales) assert.ok(Math.abs(g - x) > 3.5, `${H.id}: la gallina de ${g} no pasea sobre el nopal de ${x}`);
    // hay maíz en el camino para llenar el morral, un costal y un corazón
    assert.ok(H.premios.filter((p) => p.tipo === 'maiz').length >= 20);
    assert.equal(H.premios.filter((p) => p.tipo === 'costal').length, 1); assert.equal(H.premios.filter((p) => p.tipo === 'corazon').length, 1);
    assert.ok(H.par > 0 && T.totalDe(n) > 30);
  }
});

test('todo se dice bonito: Granma dice «mijo», nadie sale lastimado y no hay nada feo ni de pelea', () => {
  const todo = [T.HISTORIAS, T.TROPIEZOS, T.TRAVIESOS_TXT, T.PREMIOS];
  for (let n = 0; n < 3; n++) todo.push(T.avisoJefe(n));
  for (const id of ['elote', 'queso', 'pan']) todo.push(T.dichoDe({ tipo: 'devuelve', id }), T.dichoDe({ tipo: 'devuelve', id, especial: true }), T.dichoDe({ tipo: 'sellevo', id }));
  todo.push(T.cuentaDe({ todas: true, recupero: 38, total: 38, bono: 70 }), T.cuentaDe({ todas: false, recupero: 9, total: 38, bono: 12 }), T.cuentaDe({ todas: false, recupero: 9, total: 38, bono: 0 }));
  const finales = [[0, false, false, 0], [40, false, false, 0], [180, false, false, 1], [300, false, false, 2], [200, true, false, 1], [900, false, true, 3], [990, true, true, 3]].map((a) => T.alTerminarTraviesos(...a));
  todo.push(finales);
  assert.doesNotMatch(JSON.stringify(todo), FEO);
  assert.equal(T.dichoDe({ tipo: 'devuelve', id: 'no-existe' }), null);
  for (const d of finales) {
    assert.match(d.es, /\bmijo\b/); assert.match(d.en, /\bmijo\b/);
    assert.doesNotMatch(d.es, /\b(mal|perdiste|no sirves|error|fallaste)\b/i); assert.doesNotMatch(d.en, /\b(bad|lost|lose|failed|wrong)\b/i);
  }
  assert.match(T.TRAVIESOS_TXT.granma.es, /\bmijo\b/); assert.match(T.TRAVIESOS_TXT.granma.es, /Nadie sale lastimado/);
  assert.match(T.TRAVIESOS_TXT.como.es, /gallinas/);
  assert.match(T.TROPIEZOS.amiga.es, /\bmijo\b/);
  assert.match(T.dichoDe({ tipo: 'sellevo', id: 'elote' }).es, /No pasa nada/);
  assert.match(T.avisoJefe(2).es, /8 granitos/);
});

test('la partida empieza con el cuento (el tiempo no corre) y la semilla decide qué trae cada travieso', () => {
  const st = T.crearTraviesos(7);
  assert.equal(st.fase, 'cuento'); assert.equal(st.vidas, 3); assert.equal(st.h.granitos, B.morral); assert.deepEqual(de(st.eventos, 'cuento'), [{ tipo: 'cuento', nivel: 0 }]);
  T.pasoTraviesos(st, 0.5, D); assert.equal(st.t, 0); assert.equal(st.h.x, B.inicio);
  T.empezarHistoria(st); assert.equal(st.fase, 'juego');
  T.pasoTraviesos(st, 1, D); assert.ok(st.t <= 0.1 + 1e-9, 'si el teléfono se atora, no se recupera de golpe');
  const lleva = (s) => T.crearTraviesos(s).olas.flatMap((o) => o.de.map((d) => d.lleva));
  assert.deepEqual(lleva(7), lleva(7));
  assert.notDeepEqual(lleva(7), lleva(8));
  for (const s of [1, 2, 3]) { const H = T.HISTORIAS[0], xs = lleva(s); for (const id of H.cosas) assert.ok(xs.includes(id), `semilla ${s}: alguien trae ${id}`); for (const id of xs) assert.ok(H.cosas.includes(id)); }
  assert.ok(structuredClone(st), 'el estado es solo datos');
  // da igual a cuántos cuadros dibuje el teléfono
  const a = sola(20), b = sola(20);
  for (let k = 0; k < 120; k++) T.pasoTraviesos(a, 1 / 60, { der: true, lanza: true });
  for (let k = 0; k < 60; k++) T.pasoTraviesos(b, 1 / 30, { der: true, lanza: true });
  assert.ok(Math.abs(a.h.x - b.h.x) < 0.2, `${a.h.x} / ${b.h.x}`); assert.equal(a.h.granitos, b.h.granitos);
});

test('correr y brincar: se alcanza la velocidad pronto, el brinco corto es más bajo y se sube a los tapancos por abajo', () => {
  const st = sola(12);
  correr(st, 30, D); assert.ok(Math.abs(st.h.vx - B.vel) < 0.01 && st.h.mira === 1);
  correr(st, 12, N); assert.equal(st.h.vx, 0);
  correr(st, 6, I); assert.equal(st.h.mira, -1);
  const alto = (cuadros) => { const s = sola(12); let y = 0; for (let k = 0; k < 80; k++) { T.pasoTraviesos(s, DT, k < cuadros ? { salto: true } : N); y = Math.max(y, s.h.y); } return y; };
  const largo = alto(40), corto = alto(3);
  assert.ok(largo > 1.9 && largo < 2.4, `brinco largo ${largo.toFixed(2)}`); assert.ok(corto < largo - 0.6, `brinco corto ${corto.toFixed(2)}`);
  // no se regresa más que un poco
  const r = sola(30); correr(r, 200, I); assert.ok(Math.abs(r.h.x - (30 - B.atras)) < 0.01);
  // el tapanco de la milpa (x 30 a 33, a 1.6 de alto): se brinca desde abajo y se queda uno parado arriba
  const t = sola(31); let arriba = false;
  for (let k = 0; k < 70; k++) { T.pasoTraviesos(t, DT, k < 30 ? { salto: true } : N); if (t.h.suelo && Math.abs(t.h.y - 1.6) < 1e-6) arriba = true; }
  assert.ok(arriba, 'queda parado en el tapanco');
});

test('el granito se apunta solo al travieso más cercano, y a las gallinas nunca', () => {
  const st = sola(20);
  let p = T.apuntar(st);
  assert.equal(p.a, null); assert.equal(p.vy, 0); assert.equal(p.vx, B.velGrano);
  gallina(st, 2);
  p = T.apuntar(st); assert.equal(p.a, null, 'con solo una gallina enfrente, sale derecho');
  const lejos = pon(st, 'cuervo', 6, 2.4), cerca = pon(st, 'raton', 3.5);
  assert.equal(T.apuntar(st).a, cerca);
  cerca.estado = 'huye';
  p = T.apuntar(st); assert.equal(p.a, lejos, 'al que ya se va no'); assert.ok(p.vy > 0 && p.vx > 0, 'apunta hacia arriba, al cuervo');
  assert.ok(Math.abs(Math.hypot(p.vx, p.vy) - B.velGrano) < 1e-9);
  lejos.x = st.h.x + 11; assert.equal(T.apuntar(st).a, null, 'muy lejos no');
  lejos.x = st.h.x - 4; assert.equal(T.apuntar(st).a, null, 'a los de atrás no (hay que voltear)');
  st.h.mira = -1; assert.equal(T.apuntar(st).a, lejos); assert.ok(T.apuntar(st).vx < 0);
});

test('un granito cerca y el travieso suelta lo que trae: se recupera, suma y se aprende su nombre', () => {
  const st = sola(20), b = pon(st, 'cuervo', 4, 2.2, { lleva: 'jitomate' });
  const ev = correr(st, 40, L), e = de(ev, 'devuelve')[0];
  assert.ok(e, 'lo soltó'); assert.equal(e.id, 'jitomate'); assert.equal(e.puntos, T.PREMIOS.cosa); assert.equal(e.jefe, false);
  assert.equal(st.puntos, T.PREMIOS.cosa); assert.equal(st.recupero, 1); assert.equal(st.devueltas, 1); assert.deepEqual(st.aprendidas, ['jitomate']);
  assert.equal(b.estado, 'huye'); assert.equal(b.lleva, null);
  assert.match(T.dichoDe(e).es, /Soltó/);
  // se va por donde vino, sin que cuente como que se lo llevó, y ya no hace tropezar
  st.h.x = b.x; st.h.y = b.y;
  const mas = correr(st, 300, N);
  assert.equal(st.bichos.length, 0); assert.equal(de(mas, 'sellevo').length, 0); assert.equal(de(mas, 'ay').length, 0); assert.equal(st.vidas, 3);
  // el mapache es terco: aguanta dos
  const s2 = sola(20), m = pon(s2, 'mapache', 6, 0, { lleva: 'pan' });
  const ev2 = correr(s2, 70, L);
  assert.equal(de(ev2, 'toque').length, 1); assert.equal(de(ev2, 'toque')[0].quedan, 1); assert.equal(de(ev2, 'devuelve').length, 1); assert.equal(m.estado, 'huye');
  // repetir la misma cosa no la apunta dos veces
  const s3 = sola(20); pon(s3, 'raton', 4, 0, { lleva: 'elote' }); correr(s3, 30, L); pon(s3, 'raton', 4, 0, { lleva: 'elote' }); correr(s3, 30, L);
  assert.equal(s3.recupero, 2); assert.deepEqual(s3.aprendidas, ['elote']);
});

test('si un travieso pasa de largo, se lo lleva (y no pasa nada); si te toca, tropiezas y pierdes un corazón', () => {
  const st = sola(40); pon(st, 'raton', -5.6, 0, { lleva: 'papa' });
  const ev = correr(st, 60, N), e = de(ev, 'sellevo')[0];
  assert.ok(e); assert.equal(e.id, 'papa'); assert.equal(st.perdio, 1); assert.equal(st.recupero, 0); assert.equal(st.vidas, 3); assert.equal(st.bichos.length, 0);
  // tropezar
  const s2 = sola(40); pon(s2, 'raton', 0.3);
  T.pasoTraviesos(s2, DT, N);
  assert.deepEqual(de(s2.eventos, 'ay'), [{ tipo: 'ay', que: 'raton' }]); assert.equal(s2.vidas, 2); assert.ok(s2.h.inv > 1);
  pon(s2, 'mapache', 0.1); T.pasoTraviesos(s2, DT, N); assert.equal(s2.vidas, 2, 'un ratito no se vuelve a tropezar');
  // el nopal pica
  const s3 = sola(21.7); T.pasoTraviesos(s3, DT, N);
  assert.deepEqual(de(s3.eventos, 'ay'), [{ tipo: 'ay', que: 'nopal' }]);
  // brincado no pica
  const s4 = sola(20); let ay = 0; for (let k = 0; k < 60; k++) { T.pasoTraviesos(s4, DT, { der: true, salto: k > 6 && k < 30 }); ay += de(s4.eventos, 'ay').length; }
  assert.ok(s4.h.x > 23.2 && ay === 0, `se brinca el nopal (x=${s4.h.x.toFixed(1)}, tropiezos ${ay})`);
  for (const k of Object.keys(T.TROPIEZOS)) assert.ok(T.TROPIEZOS[k].es && T.TROPIEZOS[k].en);
  assert.deepEqual(Object.keys(T.TROPIEZOS).sort(), ['amiga', 'cuervo', 'mapache', 'nopal', 'raton']);
  // sin corazones se acaba, sin regaño
  const s5 = sola(40); s5.puntos = 25;
  for (let k = 0; k < 3; k++) { s5.h.inv = 0; pon(s5, 'raton', 0.3); T.pasoTraviesos(s5, DT, N); }
  assert.ok(s5.fin && !s5.gano && s5.fase === 'fin'); assert.equal(s5.puntos, 25);
  assert.deepEqual(de(s5.eventos, 'fin'), [{ tipo: 'fin', puntos: 25, gano: false }]);
  const antes = s5.t; T.pasoTraviesos(s5, DT, D); assert.equal(s5.t, antes);
});

test('a las gallinas de la casa no: un granito solo las asusta y resta puntos (sin bajar de cero)', () => {
  const st = sola(40); const g = gallina(st, 1.6);
  const ev = correr(st, 20, L);
  assert.equal(de(ev, 'amiga').length, 1); assert.equal(st.amigas, 1); assert.equal(st.puntos, 0); assert.ok(g.susto > 0);
  assert.equal(st.bichos.length, 1, 'la gallina sigue ahí'); assert.equal(st.recupero, 0);
  const s2 = sola(40); s2.puntos = 12; gallina(s2, 1.6); correr(s2, 20, L); assert.equal(s2.puntos, 12 - T.PREMIOS.amiga);
  // y tocarlas no hace tropezar
  const s3 = sola(40); gallina(s3, 0.2); correr(s3, 30, N); assert.equal(s3.vidas, 3);
  // pasean cerquita de su lugar
  const s4 = sola(60); const p = gallina(s4, 8); correr(s4, 600, N); assert.ok(Math.abs(p.x - p.x0) <= 2.001);
});

test('el morral: cada granito cuenta, el maíz del camino lo llena, nunca se queda uno sin nada y el costal da tres a la vez', () => {
  const st = sola(40); st.h.granitos = 1;
  const ev = correr(st, 40, L);
  assert.equal(de(ev, 'lanza').length, 1); assert.equal(de(ev, 'vacio').length, 1, 'avisa una sola vez que ya no hay');
  assert.equal(de(correr(st, 20, L), 'lanza').length, 1, 'brota uno al ratito');
  correr(st, 420, N); assert.equal(st.h.granitos, B.brotaHasta, 'brotan hasta 6 y ahí paran');
  // dejando apretado salen uno tras otro, no un chorro
  const s2 = sola(40); const n = de(correr(s2, 60, L), 'lanza').length;
  assert.ok(n >= 3 && n <= 4, `${n} granitos en un segundo`); assert.equal(s2.h.granitos, B.morral - n); assert.equal(s2.granos.length <= 3, true);
  // el maíz del camino (el primero de la milpa está en x = 11)
  const s3 = sola(10.8); s3.h.granitos = 5; T.pasoTraviesos(s3, DT, N);
  assert.equal(de(s3.eventos, 'maiz').length, 1); assert.equal(s3.h.granitos, 5 + B.porMaiz); assert.equal(s3.puntos, T.PREMIOS.maiz);
  const s4 = sola(10.8); s4.h.granitos = B.morral - 1; T.pasoTraviesos(s4, DT, N); assert.equal(s4.h.granitos, B.morral, 'no caben más');
  // el costal (arriba del segundo tapanco de la milpa)
  const s5 = sola(63.2); Object.assign(s5.h, { y: 3.0, granitos: 2 }); T.pasoTraviesos(s5, DT, N);
  assert.equal(de(s5.eventos, 'costal').length, 1); assert.equal(s5.h.granitos, B.morral); assert.ok(s5.h.punio > 7.9);
  T.pasoTraviesos(s5, DT, L); assert.equal(s5.granos.length, 3); assert.equal(s5.h.granitos, B.morral - 1, 'los tres salen de un solo granito del morral');
  // el corazón: cura, o suma puntos si ya están los tres
  const H = T.HISTORIAS[0], c = H.premios.find((q) => q.tipo === 'corazon');
  const s6 = sola(c.x - 0.3); Object.assign(s6.h, { y: c.y - 0.5 }); s6.vidas = 2; T.pasoTraviesos(s6, DT, N); assert.equal(s6.vidas, 3); assert.deepEqual(de(s6.eventos, 'corazon'), [{ tipo: 'corazon', lleno: false }]);
  const s7 = sola(c.x - 0.3); Object.assign(s7.h, { y: c.y - 0.5 }); T.pasoTraviesos(s7, DT, N); assert.equal(s7.vidas, 3); assert.equal(s7.puntos, T.PREMIOS.corazon);
});

test('en un «alto» vienen muchos y no se avanza hasta que pasen todos', () => {
  const st = T.crearTraviesos(1); T.empezarHistoria(st);
  const o = T.HISTORIAS[0].olas.find((q) => q.alto);
  limpia(st, o.x - 0.5, o.x); st.h.inv = 99;
  const ev = correr(st, 200, D);
  assert.deepEqual(de(ev, 'alto'), [{ tipo: 'alto', n: o.de.length }]); assert.ok(st.alto);
  assert.ok(Math.abs(st.h.x - (o.x + B.tapon)) < 0.01, `se queda en x=${st.h.x.toFixed(2)}`);
  assert.equal(de(ev, 'adelante').length, 0);
  // siguen saliendo hasta que salen todos
  let salieron = st.bichos.filter((b) => b.ola >= 0).length + st.cola.length;
  assert.equal(salieron, o.de.length);
  // ya pasaron (aquí, se fueron todos): se puede seguir
  st.cola = []; for (const b of st.bichos) b.estado = 'huye';
  T.pasoTraviesos(st, DT, D);
  assert.equal(de(st.eventos, 'adelante').length, 1); assert.equal(st.alto, null);
  st.bichos = []; for (const q of st.olas) q.ya = true;
  correr(st, 60, D); assert.ok(st.h.x > o.x + B.tapon + 3);
  // y solos también pasan: sin hacer nada, el alto se acaba (se llevan lo que traían)
  const s2 = T.crearTraviesos(1); T.empezarHistoria(s2); limpia(s2, o.x - 0.5, o.x); s2.h.inv = 99;
  const ev2 = [...correr(s2, 40, D), ...correr(s2, 60 * 24, N)];
  assert.equal(de(ev2, 'adelante').length, 1); assert.equal(de(ev2, 'sellevo').length, o.de.length);
});

test('el más travieso de cada historia sale al llegar a su pedazo, avisa, aguanta sus granitos con respiro y suelta lo suyo al final', () => {
  for (const [n, H] of T.HISTORIAS.entries()) {
    const st = T.crearTraviesos(2);
    for (let k = 0; k < n; k++) pasarHistoria(st);
    assert.equal(st.nivel, n); assert.equal(st.fase, 'cuento');
    T.empezarHistoria(st); limpia(st, H.arena + B.entraArena - 0.05); st.h.inv = 99;
    const ev = correr(st, 6, D);
    assert.deepEqual(de(ev, 'jefe'), [{ tipo: 'jefe', nivel: n, que: H.jefe.tipo }]);
    const j = jefeDe(st);
    assert.ok(j && j.aguante === H.jefe.aguante && j.lleva === H.jefe.lleva); assert.equal(st.arena.x0, H.arena);
    // no se sale de su pedazo
    correr(st, 300, I); assert.ok(Math.abs(st.h.x - (H.arena + 0.2)) < 0.01);
    correr(st, 300, D); assert.ok(Math.abs(st.h.x - (H.arena + B.arena - W - 0.2)) < 0.01);
    assert.ok(j.x >= H.arena && j.x + j.ancho <= H.arena + B.arena + 0.01, 'el más travieso tampoco');
    // un granito, y por un ratito los demás no cuentan
    const t1 = granitoAlJefe(st); assert.equal(de(t1, 'toque')[0].quedan, H.jefe.aguante - 1); assert.ok(Math.abs(j.inv - B.respiro) < 1e-9);
    st.granos.push({ n: st.sig++, x: j.x + j.ancho / 2, y: j.y + j.alto / 2, vx: 0, vy: 0, t: 0.5 }); T.pasoTraviesos(st, DT, N);
    assert.equal(j.aguante, H.jefe.aguante - 1);
    // los demás: suelta una cosa cada dos granitos y la suya (la especial) al final
    st.granos = []; const p0 = st.puntos, r0 = st.recupero, todos = [];
    while (j.estado === 'viene') todos.push(...granitoAlJefe(st));
    const dev = de(todos, 'devuelve');
    assert.equal(r0 + dev.length, T.totalDe(n) - H.olas.reduce((s, o) => s + o.de.length, 0));
    const ultimo = dev.at(-1);
    assert.equal(ultimo.id, H.jefe.lleva); assert.ok(ultimo.especial && ultimo.jefe); assert.equal(ultimo.puntos, T.PREMIOS.jefe);
    for (const e of dev.slice(0, -1)) { assert.ok(H.cosas.includes(e.id)); assert.equal(e.puntos, T.PREMIOS.cosa); }
    assert.equal(st.puntos - p0, T.PREMIOS.jefe + (dev.length - 1) * T.PREMIOS.cosa);
    assert.ok(st.aprendidas.includes(H.jefe.lleva));
    assert.equal(j.estado, 'huye');
    assert.match(T.avisoJefe(n).es, new RegExp(`${H.jefe.aguante} granitos`));
  }
});

test('los tres se mueven a su modo y siempre avisan: el cuervo baja a donde estabas, el ratón corre de lado a lado y el mapache brinca', () => {
  const ver = (n, cuadros) => {
    const st = T.crearTraviesos(1);
    for (let k = 0; k < n; k++) pasarHistoria(st);
    T.empezarHistoria(st); limpia(st, T.HISTORIAS[n].arena + B.entraArena - 0.05); st.h.inv = 99;
    const modos = new Set(), j = () => jefeDe(st); let yMin = 9, yMax = 0, xMin = 999, xMax = 0;
    for (let k = 0; k < cuadros; k++) { T.pasoTraviesos(st, DT, k < 6 ? D : N); const b = j(); if (!b) continue; modos.add(b.modo); if (b.modo !== 'entra') { yMin = Math.min(yMin, b.y); yMax = Math.max(yMax, b.y); xMin = Math.min(xMin, b.x); xMax = Math.max(xMax, b.x); } }
    return { modos: [...modos], yMin, yMax, xMin, xMax, st };
  };
  const c = ver(0, 600); assert.deepEqual(c.modos, ['entra', 'ronda', 'aviso', 'baja']); assert.ok(c.yMin < 0.5 && c.yMax > 3, 'baja hasta donde estás y vuelve a subir');
  const r = ver(1, 600); assert.deepEqual(r.modos, ['entra', 'espera', 'corre']); assert.ok(r.yMax === 0 && r.xMax - r.xMin > 9, 'cruza todo su pedazo');
  const m = ver(2, 600); assert.deepEqual(m.modos, ['entra', 'espera', 'brinca']); assert.ok(m.yMax > 2.5 && m.yMin === 0, 'brinca alto: se le pasa por abajo');
});

test('al terminar una historia se cuenta lo recuperado, se gana un corazón y sigue el cuento de la otra; al final, cada corazón suma', () => {
  // todo recuperado y rápido: los dos bonos
  const st = T.crearTraviesos(3); T.empezarHistoria(st);
  st.recupero = T.totalDe(0) - 3; st.vidas = 2;
  const ev = pasarHistoria(st), e = de(ev, 'historia')[0];
  assert.ok(e.todas && e.limpio); assert.equal(e.recupero, 38); assert.equal(e.total, 38); assert.equal(e.rapidez, T.PREMIOS.rapidez); assert.equal(e.bono, T.PREMIOS.todas + T.PREMIOS.rapidez);
  assert.match(T.cuentaDe(e).es, /Recuperaste todo: 38 de 38/);
  assert.equal(st.nivel, 1); assert.equal(st.fase, 'cuento'); assert.equal(st.historias, 1); assert.equal(st.vidas, 3, 'un corazón más');
  assert.deepEqual(de(ev, 'cuento'), [{ tipo: 'cuento', nivel: 1 }]);
  assert.equal(st.recupero, 0); assert.equal(st.total, T.totalDe(1)); assert.equal(st.h.granitos, B.morral); assert.equal(st.h.x, B.inicio); assert.equal(st.arena, null);
  const quieto = st.t; T.pasoTraviesos(st, DT, D); assert.equal(st.t, quieto, 'mientras se lee el cuento no corre el tiempo');
  // pocas y tarde: sin bono, pero se pasa igual y sin regaño
  T.empezarHistoria(st); st.tNivel = 500; const p1 = st.puntos;
  const ev1 = pasarHistoria(st), e1 = de(ev1, 'historia')[0];
  assert.ok(!e1.todas); assert.equal(e1.bono, 0); assert.equal(st.nivel, 2); assert.match(T.cuentaDe(e1).es, /^Recuperaste 3 de 46\.$/);
  assert.equal(st.puntos - p1, T.PREMIOS.jefe + 2 * T.PREMIOS.cosa);
  // una gallina asustada: todo recuperado, pero ya no «limpio»
  T.empezarHistoria(st); st.recupero = T.totalDe(2) - 4; st.amigas = 1; st.tNivel = 500; st.vidas = 2; const p2 = st.puntos;
  const ev2 = pasarHistoria(st), e2 = de(ev2, 'historia')[0];
  assert.ok(e2.todas && !e2.limpio); assert.equal(e2.bono, T.PREMIOS.todas);
  assert.ok(st.fin && st.gano && st.historias === 3 && st.fase === 'fin');
  assert.equal(st.vidas, 2, 'al final ya no se regala corazón');
  assert.equal(st.puntos, p2 + T.PREMIOS.jefe + 3 * T.PREMIOS.cosa + T.PREMIOS.todas + 2 * T.PREMIOS.corazon);
  assert.deepEqual(de(ev2, 'fin'), [{ tipo: 'fin', puntos: st.puntos, gano: true }]);
  assert.match(T.alTerminarTraviesos(st.puntos, true, true, 3).es, /platito de maíz/);
  assert.match(T.alTerminarTraviesos(40, false, false, 0).es, /Así se empieza/);
});

test('un ayudante termina las tres historias sin perder los tres corazones, y dentro del tiempo que da bono', () => {
  for (const semilla of [1, 2, 3]) {
    const { st, tiempos, cuenta } = jugarTodo(semilla);
    assert.ok(st.fin && st.gano && st.historias === 3, `semilla ${semilla}: llegó a la historia ${st.nivel + 1} (x=${st.h.x.toFixed(1)}), corazones ${st.vidas}`);
    assert.ok(st.vidas >= 1 && st.puntos > 500, `semilla ${semilla}: ${st.puntos} puntos`);
    assert.equal(cuenta.alto, 6, 'pasa por los seis altos'); assert.equal(cuenta.jefe, 3); assert.equal(cuenta.cuento, 2);
    assert.ok(cuenta.devuelve > 100, `recupera ${cuenta.devuelve} cosas`);
    assert.ok(st.aprendidas.length >= 16, `aprende ${st.aprendidas.length} palabras`);
    for (const [n, t] of tiempos.entries()) { assert.ok(t < T.HISTORIAS[n].par, `la historia ${n + 1} se puede terminar en menos de ${T.HISTORIAS[n].par} s (${t.toFixed(0)} s)`); assert.ok(t > 30, `y no se acaba en un suspiro (${t.toFixed(0)} s)`); }
  }
});

test('la marca se guarda con las de las maquinitas, la ficha es la misma y tiene su gabinete en la Dulcería', () => {
  assert.ok(M.CON_MARCA.includes('traviesos'));
  const j = M.juegoDe('traviesos');
  assert.ok(j && j.propia && j.icono === '🌽'); assert.equal(j.nombre.es, '¡Fuera, traviesos!'); assert.equal(j.nombre.en, 'Shoo, Critters!');
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-14').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'traviesos', 640), { record: 640, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'traviesos', 300), { record: 640, nuevo: false });
  assert.equal(M.guardado(m).records.traviesos, 640);
  assert.ok(M.JUEGOS.length >= 5 && MAQUINITAS_A.length === M.JUEGOS.length);
  assert.deepEqual(MAQUINITAS_JUEGO[4], ['traviesos', j.color], 'es el quinto gabinete');
  for (let k = 1; k < MAQUINITAS_A.length; k++) assert.ok(MAQUINITAS_A[k] - MAQUINITAS_A[k - 1] >= 0.79, 'los gabinetes no se enciman');
});

test('la vista: la hoja la ofrece con su propia pantalla, pausa con la pestaña oculta, mandos de 44 px o más y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-traviesos.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/traviesos.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(paradas, /montarTraviesos\(/); assert.match(paradas, /traviesos\.destruir\(\)/); assert.match(paradas, /traviesos\.abierta\(\)/);
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/); assert.match(vista, /anotarPuntos\([^)]*'traviesos'/);
  assert.match(vista, /aria-live/); assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /stopPropagation\(\)/);
  assert.match(vista, /ejeHorizontal\(/, 'lee el dedo también con el juego girado');
  assert.match(vista, /PREMIOS\.amiga/, 'lo que resta la gallina sale de la lógica, no de un número suelto');
  assert.doesNotMatch(vista, /style\.(width|height)\b/); assert.doesNotMatch(vista, /getBoundingClientRect\(\)\.(left|top|x|y)\b/);
  assert.doesNotMatch(vista, /<img|https?:\/\/(?!www\.w3\.org)/, 'sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now/, 'la lógica es pura y con semilla');
  assert.doesNotMatch(`${vista}\n${logica}`.replace(/\/\/.*$/gm, ''), /\b(disparo\w*|dispara\w*|balas?|armas|enemig\w*|matar|shoot\w*|bullets?|enem(y|ies)|weapons?|kill\w*)\b/i, 'ni en el código se habla de pelea');
  const ini = css.indexOf('/* ¡Fuera, traviesos!'), bloque = css.slice(ini);
  assert.ok(ini > 0 && bloque.length > 100, 'hay CSS del juego');
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  for (const m of bloque.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(m[1].replace(/animation-timing-function:[^;}]*/g, '').replace(/transform|opacity/g, ''), /[a-z-]+:/, 'los movimientos solo usan transform y opacity (y su curva)');
  assert.match(bloque, /prefers-reduced-motion:no-preference/);
  const lanza = /\.mj-tra-lanza\{width:(\d+)px;height:(\d+)px/.exec(bloque);
  assert.ok(lanza && +lanza[1] >= 44 && +lanza[2] >= 44, 'el botón de lanzar mide 44 px o más');
});
