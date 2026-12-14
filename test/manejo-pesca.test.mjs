// «La pesca del muelle» (SPEC-manejo-pesca): el juego de «El muelle» del malecón. La lógica es pura y con semilla, así que aquí se juega
// una partida entera sin navegador: las tres rondas (colores, números y los dos juntos), el anzuelo, el pez que sí era, el que no, la
// pista, los bonos y el fin. También se vigila que los textos sean bonitos, que la ficha y la marca sean las de las maquinitas, que el
// juego salga en la hoja del muelle y que el CSS cumpla el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Pe from '../js/manejo/pesca.js';
import * as M from '../js/manejo/maquinitas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|kill\w*|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const P = Pe.PREMIOS, C = Pe.PESCA, DT = 1 / 60;
const tomar = (st) => st.eventos.splice(0);
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
const nueva = (semilla = 1, op) => { const st = Pe.crearPesca(semilla, op); Pe.empezarRonda(st); tomar(st); return st; };
const clave = (st, f) => { const p = Pe.pideDe(st.ronda); return `${p.color ? f.color : ''}:${p.numero ? f.numero : ''}`; };
const elPedido = (st) => st.peces[st.pedido.k];
const otroPez = (st) => st.peces.find((f) => !f.fuera && f.k !== st.pedido.k);
/** Mueve toda la fila del pez `k` (sin cambiar la distancia entre ellos) para que ese pez quede en `x`. */
function poner(st, k, x) {
  const f = st.peces[k], d = x - f.x, vuelta = Pe.vueltaDe(st.ronda), margen = (vuelta - C.ancho) / 2;
  for (const o of st.peces) if (o.carril === f.carril) { o.x += d; while (o.x >= C.ancho + margen) o.x -= vuelta; while (o.x < -margen) o.x += vuelta; }
}
/** Corre el tiempo hasta que se cumpla `listo(st)` (o se acaben los pasos) y devuelve los eventos que salieron. */
function hasta(st, listo, pasos = 60 * 30) { const ev = []; for (let n = 0; n < pasos && !listo(st); n++) { Pe.pasoPesca(st, DT); ev.push(...tomar(st)); } return ev; }
/** Suelta el anzuelo justo para que el pez `k` pique, y espera a que se vea arriba. */
function sacar(st, k) {
  const f = st.peces[k];
  poner(st, k, C.anzuelo - f.dir * Pe.velDe(st, f.carril) * C.baja[f.carril]);
  assert.equal(Pe.soltar(st, f.carril), true);
  return [...tomar(st), ...hasta(st, (s) => s.anz.fase === 'muestra')];
}
const anzueloListo = (s) => s.anz.fase === 'listo';
/** Quien sabe: espera a que el pez pedido vaya a pasar por en medio y suelta el anzuelo. Juega la partida entera. */
function partidaDeQuienSabe(semilla, calma) {
  const st = Pe.crearPesca(semilla, { calma }); let pasos = 0, unicos = true, pedidos = 0;
  while (!st.fin && pasos < 60 * 600) {
    if (st.fase === 'cuento') Pe.empezarRonda(st);
    if (st.fase === 'juego' && st.pedido && st.anz.fase === 'listo') {
      const f = elPedido(st), llega = f.x + f.dir * Pe.velDe(st, f.carril) * C.baja[f.carril];
      if (!f.fuera && Math.abs(llega - C.anzuelo) <= 2) Pe.soltar(st, f.carril);
    }
    if (st.fase === 'juego' && st.pedido && st.peces.filter((f) => !f.fuera && clave(st, f) === clave(st, st.pedido)).length > 1) unicos = false;
    Pe.pasoPesca(st, DT); pasos++;
    pedidos += de(tomar(st), 'pedido').length;
  }
  return { st, segundos: pasos / 60, unicos, pedidos };
}

test('el catálogo: ocho colores y los números del 1 al 10, cada uno con su nombre en los dos idiomas', () => {
  assert.equal(Pe.COLORES.length, 8); assert.equal(Pe.NUMEROS.length, 10);
  assert.equal(new Set(Pe.COLORES.map((c) => c.id)).size, 8); assert.equal(new Set(Pe.COLORES.map((c) => c.en)).size, 8); assert.equal(new Set(Pe.COLORES.map((c) => c.tinta)).size, 8);
  for (const c of Pe.COLORES) { assert.match(c.tinta, /^#[0-9a-f]{6}$/i); assert.match(c.orilla, /^#[0-9a-f]{6}$/i); assert.ok(c.es && c.en); assert.equal(Pe.colorDe(c.id), c); }
  assert.deepEqual(Pe.NUMEROS.map((x) => x.n), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(Pe.NUMEROS.map((x) => x.es), ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez']);
  assert.deepEqual(Pe.NUMEROS.map((x) => x.en), ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']);
  assert.equal(Pe.numeroDe(7).en, 'seven'); assert.equal(Pe.colorDe('nada'), null); assert.equal(Pe.numeroDe(11), null);
  assert.deepEqual(Pe.nombrePez({ color: 'rojo' }), { es: 'el pez rojo', en: 'the red fish' });
  assert.deepEqual(Pe.nombrePez({ numero: 7 }), { es: 'el pez número siete', en: 'fish number seven' });
  assert.deepEqual(Pe.nombrePez({ color: 'azul', numero: 7 }), { es: 'el pez azul número siete', en: 'the blue fish number seven' });
  assert.deepEqual(Pe.pedidoDe({ color: 'azul', numero: 7 }), { es: 'Pesca el pez azul número siete', en: 'Catch the blue fish number seven' });
  assert.deepEqual(Pe.palabraDe('c:verde'), { es: 'verde', en: 'green' }); assert.deepEqual(Pe.palabraDe('n:10'), { es: 'diez', en: 'ten' }); assert.equal(Pe.palabraDe('x:1'), null);
});

test('son tres rondas que van subiendo: colores, números y los dos juntos; en total 20 peces y 405 puntos', () => {
  assert.deepEqual(Pe.RONDAS.map((r) => r.id), ['colores', 'numeros', 'juntos']);
  assert.deepEqual(Pe.RONDAS.map((r) => r.pedidos), [6, 6, 8]);
  assert.deepEqual(Pe.pideDe(0), { color: true, numero: false }); assert.deepEqual(Pe.pideDe(1), { color: false, numero: true }); assert.deepEqual(Pe.pideDe(2), { color: true, numero: true });
  for (let k = 1; k < Pe.RONDAS.length; k++) assert.ok(Pe.RONDAS[k].vel > Pe.RONDAS[k - 1].vel, 'cada ronda nadan un poco más aprisa');
  for (const [k, r] of Pe.RONDAS.entries()) {
    assert.ok(Pe.vueltaDe(k) > C.ancho + C.largo, 'la fila da la vuelta fuera de la vista');
    assert.ok(r.hueco > 2 * C.toca + C.largo, 'entre un pez y otro cabe el anzuelo: nunca pican dos');
    assert.ok(r.hueco - 2 * C.toca > r.vel * Math.max(...C.paso) * C.espera, 'y hay cómo sacar el anzuelo vacío');
  }
  assert.equal(Pe.TOTAL_PECES, 20); assert.equal(Pe.MAXIMO, 405);
  assert.equal(Pe.MAXIMO, Pe.RONDAS.reduce((n, r) => n + r.pedidos * P.pez + (r.pedidos - 1) * P.seguido + P.tino + P.sinPista, 0));
  assert.deepEqual(C.sentido, [1, -1, 1]); assert.equal(C.baja.length, 3); assert.ok(C.baja[0] < C.baja[1] && C.baja[1] < C.baja[2], 'abajo tarda más en llegar');
  assert.ok(C.calma > 0.5 && C.calma < 1);
});

test('todo se dice bonito: Granma dice «mijo», nunca regaña y aquí nadie pierde', () => {
  const st = nueva(3), e = { color: 'rojo', numero: 7 };
  const textos = [Pe.PESCA_TXT.nombre, Pe.PESCA_TXT.granma, Pe.PESCA_TXT.como, ...Pe.RONDAS.flatMap((r) => [r.nombre, r.cuento]), ...Pe.VACIOS, ...Pe.COLORES, ...Pe.NUMEROS,
    Pe.dichoDe({ tipo: 'bien', ...e, racha: 1 }), Pe.dichoDe({ tipo: 'bien', ...e, racha: 3 }), ...[0, 1, 2, 3].map((n) => Pe.dichoDe({ tipo: 'otro', ...e, n })), ...[0, 1, 2].map((n) => Pe.dichoDe({ tipo: 'vacio', n })),
    Pe.dichoDe({ tipo: 'empieza' }), Pe.cuentaDe({ ronda: 0, peces: 6, lanzadas: 9, fallos: 2, tino: 20, sinPista: 10 }), Pe.cuentaDe({ ronda: 1, peces: 6, lanzadas: 6, fallos: 0, tino: 30, sinPista: 0 }),
    Pe.alTerminarPesca(405, true, 0), Pe.alTerminarPesca(300, false, 0), Pe.alTerminarPesca(200, false, 5), Pe.pedidoDe(st.pedido)];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i, 'la app cambia «mijo» sola'); assert.doesNotMatch(s, /\b(no|not)\b[^.]*\b(sabes|puedes|know|can)\b/i, s); }
  }
  for (const t of [Pe.PESCA_TXT.granma, ...Pe.RONDAS.map((r) => r.cuento), Pe.alTerminarPesca(405, true, 0), Pe.alTerminarPesca(300, false, 0), Pe.alTerminarPesca(200, false, 5)]) { assert.match(t.es, /mijo/); assert.match(t.en, /mijo/); }
  assert.match(Pe.PESCA_TXT.granma.es, /regresamos todos al agua/, 'los peces regresan al agua');
  // al fallar siempre se nombra el pez que salió: así también se aprende
  for (const n of [0, 1, 2]) { const d = Pe.dichoDe({ tipo: 'otro', ...e, n }); assert.match(d.es, /el pez rojo número siete/); assert.match(d.en, /the red fish number seven/); }
  assert.match(Pe.dichoDe({ tipo: 'bien', ...e, racha: 3 }).es, /3 seguidos/);
  assert.match(Pe.cuentaDe({ ronda: 0, peces: 6, lanzadas: 9, tino: 20, sinPista: 10 }).es, /Ronda 1: 6 peces en 9 lanzadas · buen tino \+20 · sin pista \+10/);
  assert.doesNotMatch(Pe.cuentaDe({ ronda: 0, peces: 6, lanzadas: 9, tino: 20, sinPista: 0 }).es, /pista/);
  assert.deepEqual(Pe.dichoDe({ tipo: 'otra-cosa' }), { es: '', en: '' });
});

test('la partida empieza en el cuento, con el agua ya poblada, y la semilla decide los peces', () => {
  const a = Pe.crearPesca(5), b = Pe.crearPesca(5), c = Pe.crearPesca(6);
  assert.equal(a.fase, 'cuento'); assert.equal(a.ronda, 0); assert.equal(a.pedido, null); assert.equal(a.puntos, 0); assert.equal(a.calma, false);
  assert.deepEqual(tomar(a), [{ tipo: 'cuento', ronda: 0 }]);
  assert.deepEqual(a.peces, b.peces); assert.notDeepEqual(a.peces, c.peces);
  assert.equal(a.peces.length, 6);
  for (const carril of [0, 1, 2]) assert.equal(a.peces.filter((f) => f.carril === carril).length, 2, 'dos peces por altura');
  assert.ok(a.peces.every((f) => f.numero === null && !f.fuera && f.dir === C.sentido[f.carril] && f.k === a.peces.indexOf(f)));
  assert.equal(new Set(a.peces.map((f) => f.color)).size, 6, 'en la ronda de colores no hay dos peces del mismo color');
  // en el cuento el tiempo no corre y el anzuelo no baja
  const antes = JSON.stringify(a.peces); Pe.pasoPesca(a, 1); assert.equal(JSON.stringify(a.peces), antes); assert.equal(Pe.soltar(a, 1), false); assert.equal(Pe.pedirPista(a), false);
  Pe.empezarRonda(a); Pe.empezarRonda(b);
  const ev = tomar(a);
  assert.deepEqual(ev.map((e) => e.tipo), ['empieza', 'pedido']);
  assert.equal(a.fase, 'juego'); assert.deepEqual(a.pedido, b.pedido);
  assert.equal(a.pedido.numero, null); assert.equal(a.pedido.color, elPedido(a).color); assert.equal(a.pedido.n, 0); assert.equal(a.pedido.pista, false);
  assert.deepEqual(ev[1], { tipo: 'pedido', color: a.pedido.color, numero: null, n: 0 });
  Pe.empezarRonda(a); assert.equal(tomar(a).length, 0, 'empezar dos veces no hace nada');
  assert.equal(Pe.crearPesca(1, { calma: true }).calma, true);
});

test('los peces nadan cada fila para su lado, dan la vuelta fuera de la vista y nunca se alcanzan', () => {
  for (const calma of [false, true]) {
    const st = nueva(9, { calma }), vuelta = Pe.vueltaDe(0), margen = (vuelta - C.ancho) / 2, x0 = st.peces.map((f) => f.x);
    Pe.pasoPesca(st, 0.5);
    st.peces.forEach((f, i) => { const d = f.x - x0[i]; if (Math.abs(d) < 50) assert.ok(Math.abs(d - f.dir * Pe.velDe(st, f.carril) * 0.5) < 1e-9); });
    assert.ok(Math.abs(Pe.velDe(st, 0) - Pe.RONDAS[0].vel * (calma ? C.calma : 1)) < 1e-9, 'en calma nadan más despacio');
    assert.ok(Pe.velDe(st, 1) < Pe.velDe(st, 0) && Pe.velDe(st, 2) > Pe.velDe(st, 0), 'cada altura lleva su paso');
    let vueltas = 0;
    for (let n = 0; n < 60 * 40; n++) {
      const antes = st.peces.map((f) => f.x); Pe.pasoPesca(st, DT);
      st.peces.forEach((f, i) => { if (Math.abs(f.x - antes[i]) > 50) vueltas++; assert.ok(f.x >= -margen - 1e-9 && f.x < C.ancho + margen + 1e-9); if (Math.abs(f.x - antes[i]) > 50) assert.ok(!Pe.seVe(f), 'la vuelta se da fuera de la vista'); });
      for (const carril of [0, 1, 2]) { const [p, q] = st.peces.filter((f) => f.carril === carril); const d = Math.abs(p.x - q.x); assert.ok(Math.abs(Math.min(d, vuelta - d) - Pe.RONDAS[0].hueco) < 1e-6, 'siempre a la misma distancia'); }
    }
    assert.ok(vueltas >= 6, `dan la vuelta (${vueltas})`);
    assert.equal(st.puntos, 0); assert.equal(st.fase, 'juego'); assert.equal(tomar(st).length, 0, 'nadar no cuenta nada: el tiempo nunca corre en contra');
  }
  assert.equal(Pe.seVe({ x: 50, fuera: false }), true); assert.equal(Pe.seVe({ x: 50, fuera: true }), false); assert.equal(Pe.seVe({ x: -C.largo, fuera: false }), false); assert.equal(Pe.seVe({ x: C.ancho + C.largo, fuera: false }), false);
});

test('el anzuelo: baja a la altura que tocas, espera tantito y sube; vacío no resta ni cuenta', () => {
  const st = nueva(4);
  assert.equal(Pe.hondura(st), 0);
  assert.equal(Pe.soltar(st, 3), false); assert.equal(Pe.soltar(st, -1), false); assert.equal(Pe.soltar(st, undefined), false);
  // se acomodan las filas para que por en medio no pase nadie
  for (const carril of [0, 1, 2]) { const f = st.peces.find((o) => o.carril === carril); poner(st, f.k, C.anzuelo - f.dir * 25); }
  assert.equal(Pe.soltar(st, 2), true);
  assert.deepEqual(tomar(st), [{ tipo: 'baja', carril: 2 }]);
  assert.equal(st.anz.fase, 'baja'); assert.equal(st.anz.carril, 2); assert.equal(st.lanzadas, 1);
  assert.equal(Pe.soltar(st, 0), false, 'mientras va y viene no se suelta otro'); assert.equal(st.lanzadas, 1);
  Pe.pasoPesca(st, C.baja[2] / 2); assert.ok(Math.abs(Pe.hondura(st) - 0.5) < 0.01, 'va a medio camino');
  hasta(st, (s) => s.anz.fase === 'espera'); assert.equal(Pe.hondura(st), 1);
  hasta(st, (s) => s.anz.fase === 'sube'); Pe.pasoPesca(st, C.sube / 2); assert.ok(Pe.hondura(st) > 0.3 && Pe.hondura(st) < 0.7, 'sube');
  const ev = hasta(st, anzueloListo);
  assert.deepEqual(ev, [{ tipo: 'vacio', n: 1 }]);
  assert.equal(st.vacios, 1); assert.equal(st.puntos, 0); assert.equal(st.fallos, 0); assert.equal(st.racha, 0); assert.equal(Pe.hondura(st), 0);
  assert.ok(st.t > C.baja[2] + C.espera + C.sube - 0.05 && st.t < C.baja[2] + C.espera + C.sube + 0.6 + C.baja[2], 'tarda lo que dice');
  assert.ok(C.baja[2] + C.espera + C.sube <= 1.6, 'el anzuelo vacío regresa pronto');
  assert.equal(Pe.soltar(st, 0), true, 'y se puede soltar otra vez');
});

test('el pez que sí era: suma, se va a la cubeta, Granma pide otro y dos seguidos dan más', () => {
  const st = nueva(2), k1 = st.pedido.k, color1 = st.pedido.color;
  let ev = sacar(st, k1);
  assert.deepEqual(de(ev, 'pica'), [{ tipo: 'pica', k: k1, carril: st.peces[k1].carril }]);
  assert.deepEqual(de(ev, 'bien'), [{ tipo: 'bien', k: k1, color: color1, numero: null, puntos: P.pez, racha: 1 }]);
  assert.equal(st.puntos, P.pez); assert.equal(st.hechos, 1); assert.equal(st.racha, 1); assert.equal(st.fallos, 0); assert.equal(st.anz.pez, k1); assert.equal(st.anz.era, true);
  assert.deepEqual(st.aprendidas, [`c:${color1}`]);
  assert.equal(Pe.soltar(st, 0), false, 'mientras se enseña el pez no se suelta otro');
  ev = hasta(st, anzueloListo);
  assert.deepEqual(ev.map((e) => e.tipo), ['cubeta', 'pedido']);
  assert.equal(st.peces[k1].fuera, true); assert.notEqual(st.pedido.k, k1); assert.notEqual(st.pedido.color, color1); assert.equal(st.pedido.n, 1);
  assert.ok(!st.peces[st.pedido.k].fuera, 'Granma pide uno que esté nadando');
  const k2 = st.pedido.k;
  ev = sacar(st, k2);
  assert.equal(de(ev, 'bien')[0].puntos, P.pez + P.seguido); assert.equal(st.puntos, 2 * P.pez + P.seguido); assert.equal(st.racha, 2); assert.equal(st.aprendidas.length, 2);
  // el lugar del que se fue lo toma otro pez al dar la vuelta, sin repetirse con los que nadan ni con lo ya pedido
  hasta(st, anzueloListo);
  ev = hasta(st, (s) => !s.peces[k1].fuera, 60 * 40);
  assert.equal(st.peces[k1].fuera, false);
  assert.ok(!Pe.seVe(st.peces[k1]), 'entra desde fuera de la vista');
  assert.notEqual(st.peces[k1].color, color1, 'el que llega es otro');
  assert.equal(new Set(st.peces.filter((f) => !f.fuera).map((f) => f.color)).size, st.peces.filter((f) => !f.fuera).length, 'sin colores repetidos en el agua');
});

test('el pez que no era: Granma dice cuál es, vuelve al agua y a los dos sale la pista sola (sin costar el bono)', () => {
  const st = nueva(7), pedido = { ...st.pedido }, o1 = otroPez(st);
  let ev = sacar(st, o1.k);
  assert.deepEqual(de(ev, 'otro'), [{ tipo: 'otro', k: o1.k, color: o1.color, numero: null, n: 1 }]);
  assert.equal(de(ev, 'pista').length, 0);
  assert.equal(st.puntos, 0); assert.equal(st.fallos, 1); assert.equal(st.racha, 0); assert.equal(st.hechos, 0); assert.equal(st.pedido.fallos, 1); assert.equal(st.anz.era, false);
  assert.equal(st.anz.dur, C.muestraOtro); assert.ok(C.muestraOtro > C.muestra, 'el que no era se enseña más rato, para leer su nombre');
  assert.equal(st.aprendidas.length, 0);
  ev = hasta(st, anzueloListo);
  assert.deepEqual(ev, [{ tipo: 'suelta', k: o1.k }]);
  assert.equal(o1.fuera, false, 'regresa a nadar'); assert.equal(st.pedido.k, pedido.k); assert.equal(st.pedido.pista, false);
  ev = sacar(st, otroPez(st).k);
  assert.deepEqual(de(ev, 'pista'), [{ tipo: 'pista', sola: true }]);
  assert.equal(st.pedido.pista, true); assert.equal(st.pistas, 0, 'la pista que sale sola no cuesta'); assert.equal(st.fallos, 2);
  assert.equal(Pe.pedirPista(st), false, 'ya está a la vista');
  hasta(st, anzueloListo);
  ev = sacar(st, st.pedido.k);
  assert.equal(de(ev, 'bien')[0].puntos, P.pez, 'después de un error la racha empieza otra vez'); assert.equal(st.puntos, P.pez);
  ev = sacar(st, (hasta(st, anzueloListo), otroPez(st).k));
  assert.equal(de(ev, 'pista').length, 0, 'la cuenta de errores es de cada pedido');
});

test('la pista pedida cuesta solo el bono de «sin pista», y el tino baja con cada error sin pasar de cero', () => {
  const st = nueva(12);
  assert.equal(Pe.pedirPista(st), true);
  assert.deepEqual(tomar(st), [{ tipo: 'pista', sola: false }]);
  assert.equal(st.pedido.pista, true); assert.equal(st.pistas, 1); assert.equal(st.puntos, 0);
  assert.equal(Pe.pedirPista(st), false); assert.equal(st.pistas, 1);
  for (let n = 0; n < 7; n++) { sacar(st, otroPez(st).k); hasta(st, anzueloListo); }
  assert.equal(st.fallos, 7);
  let ev = [];
  for (let n = 0; n < Pe.RONDAS[0].pedidos; n++) { ev = [...sacar(st, st.pedido.k), ...hasta(st, (s) => s.anz.fase === 'listo')]; }
  const r = de(ev, 'ronda')[0];
  assert.deepEqual(r, { tipo: 'ronda', ronda: 0, peces: 6, lanzadas: 13, fallos: 7, tino: 0, sinPista: 0, bono: 0 });
  assert.equal(st.puntos, 6 * P.pez + 5 * P.seguido, 'ni la pista ni los errores restan puntos');
});

test('al cerrar la ronda se cuenta el bono y sigue el cuento de la otra: números del 1 al 10 y luego color y número', () => {
  const st = nueva(21);
  let ev = [];
  for (let n = 0; n < 6; n++) ev = [...sacar(st, st.pedido.k), ...hasta(st, anzueloListo)];
  assert.deepEqual(de(ev, 'ronda')[0], { tipo: 'ronda', ronda: 0, peces: 6, lanzadas: 6, fallos: 0, tino: P.tino, sinPista: P.sinPista, bono: P.tino + P.sinPista });
  assert.equal(st.puntos, 125); assert.equal(st.fase, 'gana'); assert.equal(st.pedido, null); assert.equal(st.rondas, 1);
  assert.equal(Pe.soltar(st, 1), false); assert.equal(Pe.pedirPista(st), false);
  ev = hasta(st, (s) => s.fase === 'cuento');
  assert.deepEqual(ev, [{ tipo: 'cuento', ronda: 1 }]);
  assert.equal(st.ronda, 1); assert.equal(st.hechos, 0); assert.equal(st.lanzadas, 0); assert.equal(st.hechosTotal, 6); assert.equal(st.lanzadasTotal, 6);
  // ronda 2: nueve peces, cada uno con su número, sin repetir
  assert.equal(st.peces.length, 9); assert.ok(st.peces.every((f) => f.numero >= 1 && f.numero <= 10 && Pe.colorDe(f.color)));
  assert.equal(new Set(st.peces.map((f) => f.numero)).size, 9);
  Pe.empezarRonda(st); tomar(st);
  assert.equal(st.pedido.color, null); assert.equal(st.pedido.numero, elPedido(st).numero);
  for (let n = 0; n < 6; n++) ev = [...sacar(st, st.pedido.k), ...hasta(st, anzueloListo)];
  assert.equal(st.puntos, 250);
  assert.ok(st.aprendidas.filter((w) => w.startsWith('n:')).length === 6 && st.aprendidas.filter((w) => w.startsWith('c:')).length === 6);
  hasta(st, (s) => s.fase === 'cuento'); tomar(st);
  // ronda 3: cuatro colores y cuatro números; empiezan los nueve de tres por tres, así que hay peces parecidos
  assert.equal(st.ronda, 2); assert.equal(st.paleta.colores.length, 4); assert.equal(st.paleta.numeros.length, 4); assert.equal(st.peces.length, 9);
  assert.equal(new Set(st.peces.map((f) => `${f.color}:${f.numero}`)).size, 9, 'no hay dos peces iguales');
  for (const f of st.peces) { assert.equal(st.peces.filter((o) => o.color === f.color).length, 3, 'tres de cada color'); assert.equal(st.peces.filter((o) => o.numero === f.numero).length, 3, 'tres de cada número'); }
  Pe.empezarRonda(st); tomar(st);
  assert.ok(st.pedido.color && st.pedido.numero);
  for (let n = 0; n < 8; n++) ev = [...sacar(st, st.pedido.k), ...hasta(st, anzueloListo)];
  assert.equal(de(ev, 'ronda')[0].bono, 40);
  ev = hasta(st, (s) => s.fin);
  assert.deepEqual(ev, [{ tipo: 'fin', puntos: Pe.MAXIMO }]);
  assert.equal(st.fase, 'fin'); assert.equal(st.gano, true); assert.equal(st.puntos, Pe.MAXIMO); assert.equal(st.hechosTotal, Pe.TOTAL_PECES);
  const t = st.t; Pe.pasoPesca(st, 1); assert.equal(st.t, t, 'terminada, ya no corre'); assert.equal(Pe.soltar(st, 0), false); assert.equal(Pe.empezarRonda(st).fase, 'fin');
});

test('quien sabe los colores y los números termina las tres rondas sin un error, con o sin «reducir movimiento»', () => {
  for (const semilla of [1, 2, 3, 11, 77, 500]) for (const calma of [false, true]) {
    const { st, segundos, unicos, pedidos } = partidaDeQuienSabe(semilla, calma), cual = `semilla ${semilla}${calma ? ' en calma' : ''}`;
    assert.ok(st.fin && st.gano, cual);
    assert.equal(st.puntos, Pe.MAXIMO, cual); assert.equal(st.hechosTotal, 20, cual); assert.equal(st.lanzadasTotal, 20, cual); assert.equal(st.fallosTotal, 0, cual); assert.equal(st.pistasTotal, 0, cual);
    assert.equal(pedidos, 20, cual);
    assert.ok(unicos, `${cual}: lo que pide Granma siempre es un solo pez`);
    assert.ok(segundos > 60 && segundos < 300, `${cual}: dura ${segundos.toFixed(0)} s`);
    assert.ok(st.aprendidas.length >= 10 && st.aprendidas.every((w) => Pe.palabraDe(w)), `${cual}: ${st.aprendidas.length} palabras`);
    assert.equal(new Set(st.aprendidas).size, st.aprendidas.length);
  }
});

test('la marca se guarda con las de las maquinitas y la ficha es la misma, pero no es un gabinete de la Dulcería', () => {
  assert.ok(M.CON_MARCA.includes('pesca'));
  assert.equal(M.juegoDe('pesca'), null); assert.equal(M.JUEGOS.length, 6);
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-14').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'pesca', 405), { record: 405, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'pesca', 300), { record: 405, nuevo: false });
  assert.equal(M.guardado(m).records.pesca, 405);
  const sin = { mandados: { domingo: 0 } };
  assert.equal(M.comoJugar(sin, '2026-12-14'), 'regalo'); assert.ok(M.meterFicha(sin, '2026-12-14').ok); assert.equal(M.comoJugar(sin, '2026-12-14'), null);
});

test('la vista: el agua son botones, sale en la hoja del muelle, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-pesca.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/pesca.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const carretera = readFileSync(new URL('../js/manejo/carretera.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(carretera, /tipo: 'muelle'/, 'el malecón tiene su muelle');
  assert.match(paradas, /import \{ seccionPesca, montarPesca \} from '\.\/manejo-pesca\.js'/);
  assert.match(paradas, /p\.tipo === 'muelle' \? `<div data-pa-pes>\$\{seccionPesca\(\)\}<\/div>`/, 'solo en la hoja del muelle');
  assert.match(paradas, /montarPesca\(/); assert.match(paradas, /pesca\.destruir\(\)/); assert.match(paradas, /pesca: \(\) => pesca/); assert.match(paradas, /b\.dataset\.paPes\) jugarPesca\(b\)/);
  assert.match(vista, /<button type="button" class="mj-pes-carril"/, 'cada altura del agua es un botón de verdad');
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/); assert.match(vista, /role="group"/);
  assert.match(vista, /\.inert = /, 'detrás del cuento y de la pausa no se llega al agua');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/); assert.match(vista, /anotarPuntos\([^)]*'pesca'/);
  assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /calma: quieto\(\)/); assert.match(vista, /stopPropagation\(\)/); assert.match(vista, /ArrowUp/);
  assert.match(vista, /lang="\$\{meta\(\)\}"/, 'cada nombre dice en qué idioma está');
  assert.match(vista, /decir\(Lt\(pedidoDe\(/, 'con la voz encendida, Granma dice el pedido en el idioma que se aprende');
  assert.doesNotMatch(vista, /style\.(width|height|left|top)\b/);
  assert.doesNotMatch(vista, /<img|<canvas|https?:\/\//, 'dibujos propios, sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(vista, /fetch\(|localStorage|navigator\./, 'no manda ni guarda nada por su cuenta');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  const ini = css.indexOf('/* La pesca del muelle'), bloque = css.slice(ini);
  assert.ok(ini > 0 && bloque.length > 100, 'hay CSS del juego');
  assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  for (const m of bloque.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(m[1].replace(/animation-timing-function:[^;}]*/g, '').replace(/transform|opacity/g, ''), /[a-z-]+:/, 'los movimientos solo usan transform y opacity (y su curva)');
  // todo lo que se mueve va dentro de «sin reducir movimiento»; fuera de ahí nada tiene transición ni animación
  const [quieta, movida] = bloque.split('@media (prefers-reduced-motion:no-preference)');
  assert.ok(movida, 'hay bloque de movimiento');
  assert.doesNotMatch(quieta, /transition:|animation:/, 'con «reducir movimiento» nada menea ni entra');
  // lo único que dura más de 300 ms y va en bucle es el meneo de la cola (reposo del personaje), y se detiene en pausa
  for (const m of movida.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/\b\d*\.?\d+s\b|infinite/.test(m[2])) assert.equal(m[1].trim(), '.mj-pes-cola', m[0]);
  assert.match(movida, /\.mj-pes\[data-quieta\] \.mj-pes-cola\{animation-play-state:paused\}/);
  assert.match(quieta, /\.mj-pes-carril\{[^}]*min-width:44px;min-height:44px/, 'cada altura mide 44 px o más');
  assert.match(quieta, /\.mj-pes-carril:focus-visible\{outline:/);
  assert.match(quieta, /container-type:size/, 'las medidas salen del hueco que hay');
});
