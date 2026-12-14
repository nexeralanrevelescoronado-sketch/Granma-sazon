// «El memorama de Granma» (SPEC-manejo-memorama): la sexta maquinita de la Dulcería. La lógica es pura y con semilla, así que aquí se
// juega una partida entera sin navegador: las tres rondas, los pares, los descuidos, el ojito, los bonos y el fin. También se vigila que
// los textos sean bonitos, que la ficha y la marca sean las de las maquinitas, que tenga su gabinete y que el CSS cumpla el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Me from '../js/manejo/memorama.js';
import * as M from '../js/manejo/maquinitas.js';
import { PRODUCTOS } from '../js/manejo/marchante.js';
import { DIBUJOS } from '../js/manejo/marchante-dibujos.js';
import { MAQUINITAS_A, MAQUINITAS_JUEGO } from '../js/manejo/paradas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|kill\w*|perdiste|you lose|loser|tont\w*|stupid|mal hecho)\b/i;
const P = Me.PREMIOS, C = Me.MEMORAMA;
const tomar = (st) => st.eventos.splice(0);
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
const nueva = (semilla = 1) => { const st = Me.crearMemorama(semilla); Me.empezarRonda(st); tomar(st); return st; };
/** Dos cartas que son pareja y siguen boca abajo. */
const unPar = (st) => { const a = st.cartas.find((c) => !c.hecha && !c.arriba); return [a.n, Me.parejaDe(st, a.n)]; };
/** Dos cartas boca abajo que NO son pareja (y que tampoco son `salvo`). */
const dosDistintas = (st, salvo = []) => {
  const libres = st.cartas.filter((c) => !c.hecha && !c.arriba && !salvo.includes(c.n));
  const a = libres[0], b = libres.find((c) => c.id !== a.id);
  return [a.n, b.n];
};
/** Hace todos los pares que faltan en la ronda, sabiendo dónde está cada carta (para llegar rápido a lo que se quiere probar). */
const hacerTodos = (st) => { const ev = []; while (st.fase === 'juego') { const [a, b] = unPar(st); Me.voltear(st, a); Me.voltear(st, b); ev.push(...tomar(st)); } return ev; };
const esperar = (st, seg) => { const ev = []; for (let t = 0; t < seg; t += 0.05) { Me.pasoMemorama(st, 0.05); ev.push(...tomar(st)); } return ev; };

/**
 * Quien juega con buena memoria y sin trampa: solo sabe lo que ya volteó. Si conoce una pareja completa, la hace; si no, voltea una
 * carta nueva y, si ya había visto a su pareja, va por ella; si no, voltea otra nueva. → la partida terminada.
 */
function jugarDeMemoria(semilla) {
  const st = Me.crearMemorama(semilla), cuentas = [];
  let vistas = new Map(), pasos = 0;
  while (!st.fin && pasos++ < 3000) {
    if (st.fase === 'cuento') { Me.empezarRonda(st); vistas = new Map(); continue; }
    if (st.fase === 'gana') { Me.pasoMemorama(st, 0.5); cuentas.push(...de(tomar(st), 'ronda')); continue; }
    const libres = st.cartas.filter((c) => !c.hecha);
    const sabida = libres.find((c) => vistas.has(c.n) && vistas.has(Me.parejaDe(st, c.n)));
    if (sabida) { assert.ok(Me.voltear(st, sabida.n)); assert.ok(Me.voltear(st, Me.parejaDe(st, sabida.n))); cuentas.push(...de(tomar(st), 'ronda')); continue; }
    const a = libres.find((c) => !vistas.has(c.n));
    assert.ok(Me.voltear(st, a.n)); vistas.set(a.n, st.cartas[a.n].id);
    const pa = Me.parejaDe(st, a.n);
    if (vistas.has(pa)) { assert.ok(Me.voltear(st, pa)); cuentas.push(...de(tomar(st), 'ronda')); continue; }
    const b = libres.find((c) => !vistas.has(c.n));
    assert.ok(Me.voltear(st, b.n)); vistas.set(b.n, st.cartas[b.n].id);
    cuentas.push(...de(tomar(st), 'ronda'));
    Me.pasoMemorama(st, C.cierra + 0.1);
  }
  return { st, cuentas };
}

test('son tres rondas que van subiendo: con dibujos, dibujo y palabra, y puras palabras', () => {
  assert.deepEqual(Me.RONDAS.map((r) => [r.id, r.pares]), [['dibujos', 6], ['mixto', 8], ['palabras', 8]]);
  assert.equal(Me.TOTAL_PARES, 22);
  for (const r of Me.RONDAS) {
    assert.ok(r.nombre.es && r.nombre.en && r.cuento.es && r.cuento.en);
    assert.equal((r.pares * 2) % C.filas, 0, 'la mesa se reparte en filas parejas');
    assert.ok(r.pares * 2 / C.filas <= 8, 'a lo más ocho cartas por fila: caben con el teléfono acostado');
  }
  // qué enseña cada carta por delante
  assert.deepEqual(Me.caraDe('dibujos', 'a'), { dibujo: true, texto: 'meta' });
  assert.deepEqual(Me.caraDe('dibujos', 'b'), { dibujo: true, texto: 'propio' });
  assert.deepEqual(Me.caraDe('mixto', 'a'), { dibujo: true, texto: null });
  assert.deepEqual(Me.caraDe('mixto', 'b'), { dibujo: false, texto: 'meta' });
  assert.deepEqual(Me.caraDe('palabras', 'a'), { dibujo: false, texto: 'meta' });
  assert.deepEqual(Me.caraDe('palabras', 'b'), { dibujo: false, texto: 'propio' });
  // en cada ronda, la palabra en el idioma que se aprende sale en alguna de las dos cartas
  for (const r of Me.RONDAS) assert.ok(['a', 'b'].some((l) => Me.caraDe(r.id, l).texto === 'meta'), r.id);
  // todas las palabras tienen dibujo propio
  for (const p of PRODUCTOS) assert.ok(DIBUJOS[p.id] && p.sola.es && p.sola.en, p.id);
});

test('todo se dice bonito: Granma dice «mijo», nunca regaña y aquí nadie pierde', () => {
  const textos = [];
  const junta = (o) => { if (o && typeof o.es === 'string') { assert.ok(o.en, `falta inglés: ${o.es}`); textos.push(o.es, o.en); } };
  junta(Me.MEMORAMA_TXT.nombre); junta(Me.MEMORAMA_TXT.granma); junta(Me.MEMORAMA_TXT.como);
  for (const r of Me.RONDAS) { junta(r.nombre); junta(r.cuento); }
  for (const a of Me.ANIMOS) junta(a);
  for (const e of [{ tipo: 'par', racha: 1 }, { tipo: 'par', racha: 3 }, { tipo: 'no', n: 0 }, { tipo: 'no', n: 1 }, { tipo: 'no', n: 2 }, { tipo: 'ojito' }, { tipo: 'empieza' }]) junta(Me.dichoDe(e));
  junta(Me.cuentaDe({ ronda: 0, pares: 6, intentos: 9, memoria: 27, sinOjito: 10 }));
  junta(Me.cuentaDe({ ronda: 1, pares: 8, intentos: 14, memoria: 0, sinOjito: 0 }));
  for (const [p, n, f] of [[400, true, 0], [380, false, 0], [250, false, 9], [0, false, 30]]) junta(Me.alTerminarMemorama(p, n, f));
  assert.ok(textos.length >= 40);
  for (const t of textos) { assert.doesNotMatch(t, FEO, t); assert.doesNotMatch(t, /\bmija\b/, `la app cambia sola «mijo» por «mija»: ${t}`); }
  assert.match(Me.MEMORAMA_TXT.granma.es, /mijo/); assert.match(Me.MEMORAMA_TXT.granma.es, /nadie pierde/); assert.match(Me.MEMORAMA_TXT.granma.en, /Nobody loses/);
  for (const r of Me.RONDAS) { assert.match(r.cuento.es, /mijo/); assert.match(r.cuento.en, /mijo/); }
  assert.match(Me.cuentaDe({ ronda: 0, pares: 6, intentos: 9, memoria: 27, sinOjito: 10 }).es, /Ronda 1: 6 pares en 9 intentos · memoria \+27 · sin ojito \+10/);
  assert.doesNotMatch(Me.cuentaDe({ ronda: 1, pares: 8, intentos: 14, memoria: 0, sinOjito: 0 }).es, /ojito/, 'si se usó el ojito, no se menciona: no es regaño');
  // al terminar siempre hay algo bueno que decir, con los puntos
  for (const [p, n, f] of [[400, true, 0], [380, false, 0], [250, false, 9]]) { const d = Me.alTerminarMemorama(p, n, f); assert.match(d.es, new RegExp(`${p} puntos`)); assert.match(d.es, /mijo/); assert.match(d.es, /^¡/); }
});

test('la partida empieza en el cuento, con la mesa repartida boca abajo, y la semilla decide las cartas', () => {
  const st = Me.crearMemorama(7);
  assert.equal(st.fase, 'cuento'); assert.equal(st.ronda, 0); assert.equal(st.puntos, 0);
  assert.deepEqual(tomar(st).map((e) => e.tipo), ['cuento']);
  assert.equal(st.cartas.length, 12);
  assert.ok(st.cartas.every((c, k) => c.n === k && !c.arriba && !c.hecha && !c.vista));
  // cada palabra sale dos veces: un lado 'a' y un lado 'b'
  const ids = [...new Set(st.cartas.map((c) => c.id))];
  assert.equal(ids.length, 6);
  for (const id of ids) assert.deepEqual(st.cartas.filter((c) => c.id === id).map((c) => c.lado).sort(), ['a', 'b']);
  // en el cuento no se puede voltear ni echar ojito, y el tiempo no hace nada
  assert.equal(Me.voltear(st, 0), false); assert.equal(Me.mirar(st), false);
  Me.pasoMemorama(st, 5); assert.equal(st.fase, 'cuento'); assert.equal(st.t, 0);
  Me.empezarRonda(st); assert.equal(st.fase, 'juego'); assert.deepEqual(tomar(st).map((e) => e.tipo), ['empieza']);
  // misma semilla, misma mesa; otra semilla, otra
  const mesa = (s) => Me.crearMemorama(s).cartas.map((c) => c.id + c.lado).join(' ');
  assert.equal(mesa(7), mesa(7)); assert.notEqual(mesa(7), mesa(8));
  // la mesa viene revuelta: las parejas no quedan todas juntas
  assert.ok(st.cartas.some((c, k) => k % 2 === 0 && st.cartas[k + 1].id !== c.id));
});

test('voltear dos que son pareja: se quedan destapadas, suman y se aprende la palabra', () => {
  const st = nueva(3), [a, b] = unPar(st), id = st.cartas[a].id;
  assert.equal(Me.voltear(st, a), true);
  assert.deepEqual(tomar(st), [{ tipo: 'voltea', k: a, id, lado: st.cartas[a].lado }]);
  assert.ok(Me.seVe(st, a)); assert.equal(st.intentos, 0, 'una sola carta todavía no es un intento');
  assert.equal(Me.voltear(st, a), false, 'la que ya está volteada no se vuelve a voltear');
  assert.equal(Me.voltear(st, b), true);
  const ev = tomar(st), p = de(ev, 'par')[0];
  assert.deepEqual(p, { tipo: 'par', id, ks: [a, b], puntos: P.par, racha: 1 });
  assert.equal(st.puntos, P.par); assert.equal(st.pares, 1); assert.equal(st.intentos, 1); assert.equal(st.fallos, 0);
  assert.ok(st.cartas[a].hecha && st.cartas[b].hecha && Me.seVe(st, a) && Me.seVe(st, b));
  assert.deepEqual(st.aprendidas, [id]); assert.deepEqual(st.abiertas, []);
  assert.equal(Me.voltear(st, a), false, 'la pareja hecha ya no se toca');
  // los pares seguidos dan un poquito más
  const [c, d] = unPar(st); Me.voltear(st, c); Me.voltear(st, d);
  const p2 = de(tomar(st), 'par')[0];
  assert.equal(p2.puntos, P.par + P.seguido); assert.equal(p2.racha, 2); assert.equal(st.puntos, 2 * P.par + P.seguido);
});

test('dos que no son pareja se ven un momento y se voltean solas; tocar otra las voltea antes', () => {
  const st = nueva(3), [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b);
  const no = de(tomar(st), 'no')[0];
  assert.deepEqual(no.ks, [a, b]); assert.deepEqual(no.ids, [st.cartas[a].id, st.cartas[b].id]); assert.equal(no.fallo, false, 'explorar cartas nuevas no es descuido');
  assert.equal(st.puntos, 0); assert.equal(st.racha, 0); assert.equal(st.intentos, 1); assert.equal(st.fallos, 0);
  assert.ok(Me.seVe(st, a) && Me.seVe(st, b), 'se alcanzan a ver');
  assert.ok(esperar(st, C.cierra - 0.2).every((e) => e.tipo !== 'cierra'), 'todavía no');
  const ev = esperar(st, 0.4);
  assert.deepEqual(de(ev, 'cierra')[0].ks, [a, b]);
  assert.ok(!Me.seVe(st, a) && !Me.seVe(st, b) && st.abiertas.length === 0);
  assert.ok(st.cartas[a].vista && st.cartas[b].vista, 'ya se sabe qué traen');
  // sin esperar: al tocar una tercera, las dos se voltean y la nueva queda arriba
  const [c, d] = dosDistintas(st, [a, b]);
  Me.voltear(st, c); Me.voltear(st, d); tomar(st);
  const e = st.cartas.find((x) => !x.hecha && !x.arriba && ![a, b].includes(x.n)).n;
  assert.equal(Me.voltear(st, e), true);
  assert.deepEqual(tomar(st).map((x) => x.tipo), ['cierra', 'voltea']);
  assert.deepEqual(st.abiertas, [e]); assert.ok(!Me.seVe(st, c) && !Me.seVe(st, d) && Me.seVe(st, e));
  // y no pasa nada raro si el tiempo sigue: la que quedó sola no se voltea
  esperar(st, 3); assert.ok(Me.seVe(st, e));
  // tocar una de las dos que no eran: enseguida no hace nada (un toque doble sin querer no las esconde)…
  const f = st.cartas.find((x) => !x.hecha && !x.arriba && x.id !== st.cartas[e].id).n;
  Me.voltear(st, f); tomar(st);
  assert.equal(Me.voltear(st, f), false); assert.equal(Me.voltear(st, e), false);
  assert.ok(Me.seVe(st, e) && Me.seVe(st, f) && st.abiertas.length === 2); assert.deepEqual(tomar(st), []);
  // …y pasado ese ratito, las dos se voltean y ella queda como la primera del siguiente intento
  esperar(st, C.doble + 0.05);
  assert.equal(Me.voltear(st, f), true);
  assert.deepEqual(tomar(st).map((x) => x.tipo), ['cierra', 'voltea']);
  assert.deepEqual(st.abiertas, [f]); assert.ok(Me.seVe(st, f) && !Me.seVe(st, e));
  assert.equal(st.intentos, 3, 'todavía no es otro intento');
});

test('un descuido es solo voltear una que ya se había visto y no era, o no ir por la pareja que ya se conocía', () => {
  // 1) se voltea de segunda una carta ya vista que no es
  let st = nueva(5), [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b); esperar(st, C.cierra + 0.1); tomar(st);
  const c = st.cartas.find((x) => !x.vista && x.id !== st.cartas[b].id && x.id !== st.cartas[a].id).n;
  Me.voltear(st, c); Me.voltear(st, b);
  assert.equal(de(tomar(st), 'no')[0].fallo, true); assert.equal(st.fallos, 1); assert.equal(st.fallosTotal, 1);
  // 2) se voltea la pareja de una ya vista y no se va por ella
  st = nueva(5); [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b); esperar(st, C.cierra + 0.1); tomar(st);
  const pa = Me.parejaDe(st, a), nuevaCarta = st.cartas.find((x) => !x.vista && x.n !== pa && x.id !== st.cartas[b].id).n;
  Me.voltear(st, pa); Me.voltear(st, nuevaCarta);
  assert.equal(de(tomar(st), 'no')[0].fallo, true); assert.equal(st.fallos, 1);
  // 3) dos cartas nuevas que no son pareja: no es descuido, aunque ya se haya visto a la pareja de la segunda
  st = nueva(5); [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b); esperar(st, C.cierra + 0.1); tomar(st);
  const n1 = st.cartas.find((x) => !x.vista && x.n !== Me.parejaDe(st, a) && x.n !== Me.parejaDe(st, b)).n;
  Me.voltear(st, n1); Me.voltear(st, Me.parejaDe(st, b));
  assert.equal(de(tomar(st), 'no')[0].fallo, false); assert.equal(st.fallos, 0);
});

test('el ojito: una vez por ronda se destapan todas un momento, y solo cuesta el bono de «sin ojito»', () => {
  const st = nueva(4), [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b); tomar(st); // con dos abiertas que no eran
  assert.equal(Me.mirar(st), true);
  assert.deepEqual(tomar(st).map((e) => e.tipo), ['cierra', 'ojito']);
  assert.ok(st.cartas.every((c, k) => Me.seVe(st, k)), 'se ven todas');
  assert.equal(Me.voltear(st, 0), false, 'mientras dura el ojito no se voltea');
  assert.equal(Me.mirar(st), false, 'solo uno por ronda');
  assert.ok(esperar(st, C.ojito - 0.2).every((e) => e.tipo !== 'tapa'));
  assert.deepEqual(esperar(st, 0.4).map((e) => e.tipo), ['tapa']);
  assert.ok(st.cartas.every((c, k) => !Me.seVe(st, k)), 'se vuelven a tapar');
  assert.ok(st.cartas.filter((c) => ![a, b].includes(c.n)).every((c) => !c.vista), 'el ojito no cuenta como haberlas visto: no trae descuidos');
  assert.equal(Me.mirar(st), false);
  // al cerrar la ronda: bono de memoria completo, pero sin el de «sin ojito»
  const ronda = de(hacerTodos(st), 'ronda')[0];
  assert.equal(ronda.sinOjito, 0); assert.equal(ronda.memoria, P.memoria); assert.equal(ronda.bono, P.memoria);
  // en la ronda que sigue vuelve a haber ojito
  esperar(st, C.pasa + 0.2); Me.empezarRonda(st); tomar(st);
  assert.equal(st.ojitoUsado, false); assert.equal(Me.mirar(st), true); assert.equal(st.ojitos, 2);
});

test('al cerrar la ronda se cuenta el bono (baja con cada descuido, nunca de cero), se ve la mesa un momento y sigue el cuento de la otra', () => {
  const st = nueva(9);
  // tres descuidos a propósito: se voltea tres veces la misma carta ya vista con otra que no es
  const [a, b] = dosDistintas(st);
  Me.voltear(st, a); Me.voltear(st, b); esperar(st, C.cierra + 0.1);
  for (let k = 0; k < 3; k++) { const c = st.cartas.find((x) => !x.hecha && x.id !== st.cartas[a].id && x.n !== b).n; Me.voltear(st, c); Me.voltear(st, a); esperar(st, C.cierra + 0.1); }
  tomar(st);
  assert.equal(st.fallos, 3);
  const antes = st.puntos, ev = hacerTodos(st), ronda = de(ev, 'ronda')[0];
  assert.equal(de(ev, 'par').length, 6);
  assert.deepEqual({ ...ronda, intentos: 0 }, { tipo: 'ronda', ronda: 0, pares: 6, intentos: 0, fallos: 3, memoria: P.memoria - 3 * P.fallo, sinOjito: P.sinOjito, bono: P.memoria - 3 * P.fallo + P.sinOjito });
  assert.equal(ronda.intentos, 10);
  assert.equal(st.puntos, antes + 6 * P.par + 5 * P.seguido + ronda.bono);
  assert.equal(st.fase, 'gana'); assert.equal(st.rondas, 1);
  assert.ok(st.cartas.every((c, k) => Me.seVe(st, k)), 'la mesa completa se alcanza a ver');
  assert.equal(Me.voltear(st, 0), false); assert.equal(Me.mirar(st), false);
  assert.deepEqual(esperar(st, C.pasa + 0.2).map((e) => e.tipo), ['cuento']);
  assert.equal(st.fase, 'cuento'); assert.equal(st.ronda, 1); assert.equal(st.cartas.length, 16);
  assert.ok(st.cartas.every((c) => !c.hecha && !c.arriba && !c.vista)); assert.equal(st.pares, 0); assert.equal(st.fallos, 0); assert.equal(st.racha, 0);
  assert.equal(st.fallosTotal, 3); assert.equal(st.paresTotal, 6);
  // con muchísimos descuidos el bono se queda en cero: nunca resta
  Me.empezarRonda(st); st.fallos = 99;
  const r2 = de(hacerTodos(st), 'ronda')[0];
  assert.equal(r2.memoria, 0); assert.equal(r2.bono, P.sinOjito);
});

test('entre las tres rondas salen los 16 productos, y la tercera repasa seis de las anteriores', () => {
  for (const semilla of [1, 2, 3, 40]) {
    const st = Me.crearMemorama(semilla), porRonda = [];
    while (!st.fin) {
      if (st.fase === 'cuento') { porRonda.push([...new Set(st.cartas.map((c) => c.id))]); Me.empezarRonda(st); }
      else if (st.fase === 'juego') hacerTodos(st);
      else Me.pasoMemorama(st, 0.5);
      tomar(st);
    }
    assert.deepEqual(porRonda.map((x) => x.length), [6, 8, 8]);
    assert.equal(new Set(porRonda.flat()).size, PRODUCTOS.length, 'salen todos');
    assert.equal(porRonda[0].filter((id) => porRonda[1].includes(id)).length, 0, 'las dos primeras no repiten');
    assert.equal(porRonda[2].filter((id) => porRonda[0].includes(id) || porRonda[1].includes(id)).length, 6);
    assert.equal(st.aprendidas.length, PRODUCTOS.length);
  }
});

test('quien juega de memoria termina las tres rondas sin un solo descuido, y la partida se cuenta bien', () => {
  for (const semilla of [1, 2, 3, 11, 77]) {
    const { st, cuentas } = jugarDeMemoria(semilla);
    assert.ok(st.fin && st.gano && st.fase === 'fin', `semilla ${semilla}`);
    assert.equal(st.rondas, 3); assert.equal(st.paresTotal, Me.TOTAL_PARES); assert.equal(st.fallosTotal, 0, `semilla ${semilla}: con buena memoria no hay descuidos`);
    assert.equal(cuentas.length, 3);
    for (const c of cuentas) { assert.equal(c.memoria, P.memoria); assert.equal(c.sinOjito, P.sinOjito); }
    assert.ok(st.intentosTotal >= Me.TOTAL_PARES && st.intentosTotal <= 2 * Me.TOTAL_PARES, `${st.intentosTotal} intentos`);
    const minimo = Me.TOTAL_PARES * P.par + 3 * (P.memoria + P.sinOjito);
    assert.ok(st.puntos >= minimo && st.puntos <= minimo + (Me.TOTAL_PARES - 3) * P.seguido, `${st.puntos} puntos`);
    assert.equal(st.aprendidas.length, 16);
    // ya terminada, nada se mueve
    const p = st.puntos; Me.pasoMemorama(st, 5); assert.equal(Me.voltear(st, 0), false); assert.equal(Me.mirar(st), false); assert.equal(st.puntos, p);
  }
});

test('la marca se guarda con las de las maquinitas, la ficha es la misma y tiene su gabinete en la Dulcería', () => {
  assert.ok(M.CON_MARCA.includes('memorama'));
  const j = M.juegoDe('memorama');
  assert.ok(j && j.propia && j.icono === '🃏'); assert.equal(j.nombre.es, 'El memorama de Granma'); assert.equal(j.nombre.en, 'Granma’s Memory Match');
  assert.equal(Me.MEMORAMA_TXT, j);
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-14').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'memorama', 405), { record: 405, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'memorama', 300), { record: 405, nuevo: false });
  assert.equal(M.guardado(m).records.memorama, 405);
  // sin domingo: la ficha regalada del día, una sola
  const sin = { mandados: { domingo: 0 } };
  assert.equal(M.comoJugar(sin, '2026-12-14'), 'regalo'); assert.ok(M.meterFicha(sin, '2026-12-14').ok); assert.equal(M.comoJugar(sin, '2026-12-14'), null);
  assert.equal(M.JUEGOS.length, 6); assert.equal(MAQUINITAS_A.length, 6);
  assert.deepEqual(MAQUINITAS_JUEGO.at(-1), ['memorama', j.color]);
  assert.equal(new Set(M.JUEGOS.map((x) => x.color)).size, 6, 'cada gabinete, su color');
  for (let k = 1; k < MAQUINITAS_A.length; k++) assert.ok(MAQUINITAS_A[k] - MAQUINITAS_A[k - 1] >= 0.79, 'los gabinetes no se enciman');
});

test('la vista: cartas que son botones, pausa con la pestaña oculta, el foco no se pierde y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-memorama.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/memorama.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const dibujo = readFileSync(new URL('../js/manejo/paradas.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(paradas, /montarMemorama\(/); assert.match(paradas, /memorama\.destruir\(\)/); assert.match(paradas, /memorama: \(\) => memorama/);
  assert.match(paradas, /memorama\.abierta\(\)/, 'mientras se juega al memorama no se maneja');
  assert.equal((dibujo.match(/juego === 'memorama'/g) || []).length, 2, 'el gabinete tiene su serigrafía y su pantalla');
  assert.match(vista, /<button type="button" class="mj-mem-carta"/, 'cada carta es un botón de verdad');
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/); assert.match(vista, /aria-disabled/);
  assert.match(vista, /\.inert = /, 'detrás del cuento y de la pausa no se llega a las cartas');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/); assert.match(vista, /anotarPuntos\([^)]*'memorama'/);
  assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /stopPropagation\(\)/); assert.match(vista, /ArrowLeft/);
  assert.match(vista, /lang="\$\{idioma\}"/, 'cada palabra dice en qué idioma está');
  assert.doesNotMatch(vista, /style\.(width|height)\b/);
  assert.doesNotMatch(vista, /<img|<canvas|https?:\/\/(?!www\.w3\.org)/, 'sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(vista, /\+\s?10\b|\b30\b/, 'los puntos salen de la lógica, no de números sueltos');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  const ini = css.indexOf('/* El memorama de Granma'), bloque = css.slice(ini);
  assert.ok(ini > 0 && bloque.length > 100, 'hay CSS del juego');
  assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  for (const m of bloque.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(m[1].replace(/animation-timing-function:[^;}]*/g, '').replace(/transform|opacity/g, ''), /[a-z-]+:/, 'los movimientos solo usan transform y opacity (y su curva)');
  // todo lo que se mueve va dentro de «sin reducir movimiento»; fuera de ahí, la carta solo cambia de cara
  const [quieta, movida] = bloque.split('@media (prefers-reduced-motion:no-preference)');
  assert.ok(movida, 'hay bloque de movimiento');
  assert.doesNotMatch(quieta, /transition:|animation:|rotateY/, 'con «reducir movimiento» nada gira ni se desliza');
  assert.match(movida, /rotateY\(180deg\)/); assert.match(movida, /backface-visibility:hidden/);
  assert.match(quieta, /\.mj-mem-carta\{[^}]*min-width:44px;min-height:44px/, 'las cartas miden 44 px o más');
  assert.match(quieta, /\.mj-mem-carta:focus-visible\{outline:/);
});
