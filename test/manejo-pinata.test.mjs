// «¡Dale a la piñata!» (SPEC-manejo-pinata): el juego de «El templo de la plaza» del pueblo. La lógica es pura y con semilla, así que aquí se
// juega una partida entera sin navegador: las tres piñatas (estrella, burrito y olla), el palazo que da o no da, el canto, los dulces que caen,
// el pedido de Granma, la pista, los bonos y el fin. También se vigila que los textos sean bonitos, que la ficha y la marca sean las de las
// maquinitas, que el juego salga en la hoja del templo y que el CSS cumpla el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as Pi from '../js/manejo/pinata.js';
import * as D from '../js/manejo/pinata-dibujos.js';
import * as M from '../js/manejo/maquinitas.js';

// El canto de la piñata es de tradición oral y ya está en la app (la carta de la lotería): «si lo pierdes, pierdes el camino» no regaña a nadie,
// pero en inglés trae «you lose», que la regla de abajo prohíbe en lo que Granma dice. Por eso el canto se revisa aparte (sin esa palabra).
const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|kill\w*|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const P = Pi.PREMIOS, DT = 1 / 60;
const tomar = (st) => st.eventos.splice(0);
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
const nueva = (semilla = 1, op) => { const st = Pi.crearPinata(semilla, op); Pi.empezarRonda(st); tomar(st); return st; };
/** Deja la fase de la piñata para que, justo cuando el palo llegue (0,1 s después de tocar), esté a `grados` del centro (con `sube`: yendo hacia afuera). */
function poner(st, grados, sube = true) {
  const a = Math.asin(grados / Pi.PIN.ampl), ph = sube ? a : Math.PI - a; // sin(ph) = grados / ampl; cos(ph) > 0 si va hacia afuera (del lado positivo)
  st.ph = ph - Pi.omegaDe(st) * Pi.PIN.contacto;
}
/** Corre el tiempo hasta que se cumpla `listo(st)` (o se acaben los pasos) y devuelve los eventos que salieron. */
function hasta(st, listo, pasos = 60 * 60) { const ev = []; for (let n = 0; n < pasos && !listo(st); n++) { Pi.pasoPinata(st, DT); ev.push(...tomar(st)); } return ev; }
/** Un palazo que sí le da (el palo llega cuando la piñata pasa por en medio) y espera a que termine el palo. */
function dar(st) {
  poner(st, 0);
  assert.equal(Pi.golpear(st), true);
  return [...tomar(st), ...hasta(st, (s) => s.palo.fase === 'listo' || s.fase !== 'golpes', 60)];
}
/** Quien sabe: toca cuando la piñata va a estar en medio y agarra el dulce que pidió Granma. Juega la partida entera. */
function partidaDeQuienSabe(semilla, calma) {
  const st = Pi.crearPinata(semilla, { calma }); let pasos = 0, pedidos = 0;
  while (!st.fin && pasos < 60 * 600) {
    if (st.fase === 'cuento') Pi.empezarRonda(st);
    if (st.fase === 'golpes' && st.palo.fase === 'listo' && Math.abs(Pi.anguloEn(st, Pi.PIN.contacto)) <= Pi.ventanaDe(st) * 0.35) Pi.golpear(st);
    if (st.fase === 'dulces' && st.pedido) Pi.tocarDulce(st, st.pedido.k);
    Pi.pasoPinata(st, DT); pasos++;
    pedidos += de(tomar(st), 'pedido').length;
  }
  return { st, segundos: pasos / 60, pedidos };
}

test('el catálogo: ocho dulces, cada uno con su nombre en los dos idiomas y su dibujo', () => {
  assert.equal(Pi.DULCES.length, 8);
  assert.deepEqual(Pi.DULCES.map((d) => d.id), ['caramelo', 'paleta', 'cacahuate', 'cana', 'jicama', 'tejocote', 'naranja', 'chocolate']);
  assert.equal(new Set(Pi.DULCES.map((d) => d.es)).size, 8); assert.equal(new Set(Pi.DULCES.map((d) => d.en)).size, 8);
  for (const d of Pi.DULCES) { assert.ok(d.es && d.en && d.sola.es && d.sola.en); assert.equal(Pi.dulceDe(d.id), d); assert.ok(D.DULCES_SVG[d.id], `dibujo de ${d.id}`); assert.match(D.dulceSvg(d.id), /^<svg viewBox="0 0 48 48"/); }
  assert.equal(Pi.dulceDe('nada'), null);
  assert.deepEqual(Pi.nombreDulce('cacahuate'), { es: 'el cacahuate', en: 'the peanut' });
  assert.deepEqual(Pi.pedidoDe('tejocote'), { es: 'Agarra el tejocote', en: 'Grab the hawthorn fruit' });
  assert.deepEqual(Pi.palabraDe('d:cana'), { es: 'caña', en: 'sugar cane' }); assert.equal(Pi.palabraDe('x:1'), null);
  assert.deepEqual(Object.keys(D.PINATAS), ['estrella', 'burrito', 'olla']);
  for (const r of Pi.RONDAS) { assert.match(D.pinataSvg(r.id, 'x'), /^<svg viewBox="0 0 100 100"/); assert.ok(D.COLORES_PINATA[r.id]); assert.match(D.pinataSvg(r.id, 'x'), /mj-pin-g1/); }
  assert.doesNotMatch(D.pinataSvg('burrito', 'zz'), /mj-pin-cb"|mj-pin-cb\)/, 'los recortes llevan su sufijo: dos dibujos a la vez no se pisan');
  assert.match(D.pinataSvg('burrito', 'zz'), /mj-pin-cb-zz/);
  assert.equal(Pi.CANTO.length, 4); assert.ok(Pi.CANTO.every((c) => c.es && c.en));
});

test('son tres piñatas que van subiendo: estrella, burrito y olla; en total 15 golpes, 9 dulces pedidos y 465 puntos', () => {
  assert.deepEqual(Pi.RONDAS.map((r) => r.id), ['estrella', 'burrito', 'olla']);
  assert.deepEqual(Pi.RONDAS.map((r) => r.golpes), [4, 5, 6]);
  assert.deepEqual(Pi.RONDAS.map((r) => r.pide), [3, 3, 3]); assert.deepEqual(Pi.RONDAS.map((r) => r.trae), [5, 5, 5]);
  for (let k = 1; k < Pi.RONDAS.length; k++) { assert.ok(Pi.RONDAS[k].periodo < Pi.RONDAS[k - 1].periodo, 'cada piñata se mece más aprisa'); assert.ok(Pi.RONDAS[k].ventana < Pi.RONDAS[k - 1].ventana, 'y deja menos margen'); }
  for (const r of Pi.RONDAS) { assert.ok(r.ventana >= 8 && r.ventana < Pi.PIN.ampl / 2, 'la ventana es generosa pero no es todo el vaivén'); assert.ok(r.pide <= r.trae); }
  assert.equal(Pi.TOTAL_GOLPES, 15); assert.equal(Pi.TOTAL_PIDOS, 9); assert.equal(Pi.MAXIMO, 465);
  assert.equal(Pi.MAXIMO, Pi.RONDAS.reduce((n, r) => n + r.golpes * P.golpe + (r.golpes - 1) * P.seguido + r.pide * P.dulce + P.tino + P.sinPista, 0));
  assert.ok(Pi.PIN.contacto < Pi.PIN.golpe && Pi.PIN.golpe <= 0.3, 'el palazo dura 300 ms o menos');
  assert.ok(Pi.PIN.calma > 0.5 && Pi.PIN.calma < 1 && Pi.PIN.calmaVentana > 1);
});

test('todo se dice bonito: Granma dice «mijo», nunca regaña y aquí nadie pierde', () => {
  const textos = [Pi.PIN_TXT.nombre, Pi.PIN_TXT.granma, Pi.PIN_TXT.como, ...Pi.RONDAS.flatMap((r) => [r.nombre, r.cuento]), ...Pi.DULCES, ...Pi.DULCES.map((d) => d.sola),
    ...[0, 1, 2, 3].flatMap((n) => [Pi.dichoDe({ tipo: 'falla', antes: true, n }), Pi.dichoDe({ tipo: 'falla', antes: false, n })]),
    Pi.dichoDe({ tipo: 'empieza' }), Pi.dichoDe({ tipo: 'rompe' }), Pi.dichoDe({ tipo: 'dulce', id: 'cana' }), Pi.dichoDe({ tipo: 'otro', id: 'cana', pedidoId: 'jicama' }),
    Pi.cuentaDe({ ronda: 0, golpes: 4, intentos: 6, fallos: 2, tino: 20, sinPista: 10 }), Pi.cuentaDe({ ronda: 1, golpes: 5, intentos: 5, fallos: 0, tino: 30, sinPista: 0 }),
    Pi.alTerminarPinata(465, true, 0), Pi.alTerminarPinata(465, false, 0), Pi.alTerminarPinata(300, false, 5), Pi.pedidoDe('cacahuate')];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i, 'la app cambia «mijo» sola'); }
  }
  for (const c of Pi.CANTO) for (const s of [c.es, c.en]) assert.doesNotMatch(s.replace(/you lose/gi, ''), FEO, s); // el canto de siempre, ver arriba
  for (const t of [Pi.PIN_TXT.granma, ...Pi.RONDAS.map((r) => r.cuento), Pi.alTerminarPinata(465, true, 0), Pi.alTerminarPinata(300, false, 0), Pi.alTerminarPinata(465, false, 0)]) { assert.match(t.es, /mijo/); assert.match(t.en, /mijo/); }
  assert.match(Pi.PIN_TXT.granma.es, /no te tapamos los ojos/, 'aquí se juega con los ojos abiertos');
  // al equivocarse de dulce siempre se nombran los dos: así también se aprende
  const o = Pi.dichoDe({ tipo: 'otro', id: 'cana', pedidoId: 'jicama' });
  assert.match(o.es, /la caña/); assert.match(o.es, /la jícama/); assert.match(o.en, /the sugar cane/); assert.match(o.en, /the jicama/);
  assert.match(Pi.cuentaDe({ ronda: 0, golpes: 4, intentos: 6, tino: 20, sinPista: 10 }).es, /La estrella: 4 golpes en 6 palazos · buen tino \+20 · sin pista \+10/);
  assert.doesNotMatch(Pi.cuentaDe({ ronda: 0, golpes: 4, intentos: 4, tino: 20, sinPista: 0 }).es, /pista/);
  assert.deepEqual(Pi.dichoDe({ tipo: 'otra-cosa' }), { es: '', en: '' });
  // el canto da cuatro vueltas: golpe 1, 2, 3, 4 y otra vez el primero
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => Pi.dichoDe({ tipo: 'golpe', linea: n % 4 }).es), ['¡Dale, dale, dale!', 'No pierdas el tino…', '…porque si lo pierdes…', '…pierdes el camino.', '¡Dale, dale, dale!', 'No pierdas el tino…']);
});

test('la partida empieza en el cuento y la semilla decide todo; en el cuento no corre el tiempo', () => {
  const a = Pi.crearPinata(5), b = Pi.crearPinata(5), c = Pi.crearPinata(6);
  assert.equal(a.fase, 'cuento'); assert.equal(a.ronda, 0); assert.equal(a.pedido, null); assert.equal(a.puntos, 0); assert.equal(a.calma, false); assert.equal(a.golpes, 0);
  assert.deepEqual(tomar(a), [{ tipo: 'cuento', ronda: 0 }]);
  assert.equal(a.ph, b.ph); assert.notEqual(a.ph, c.ph);
  const antes = a.ph; Pi.pasoPinata(a, 1); assert.equal(a.ph, antes); assert.equal(Pi.golpear(a), false); assert.equal(Pi.tocarDulce(a, 0), false); assert.equal(Pi.pedirPista(a), false);
  Pi.empezarRonda(a); assert.deepEqual(tomar(a), [{ tipo: 'empieza', ronda: 0 }]); assert.equal(a.fase, 'golpes');
  Pi.empezarRonda(a); assert.equal(tomar(a).length, 0, 'empezar dos veces no hace nada');
  assert.equal(Pi.crearPinata(1, { calma: true }).calma, true);
  // la piñata se mece como péndulo: nunca pasa de la amplitud y con calma va más despacio y con más margen
  const s1 = nueva(3), s2 = nueva(3, { calma: true });
  assert.ok(Pi.omegaDe(s2) < Pi.omegaDe(s1)); assert.ok(Pi.ventanaDe(s2) > Pi.ventanaDe(s1));
  for (let n = 0; n < 60 * 20; n++) { Pi.pasoPinata(s1, DT); assert.ok(Math.abs(Pi.anguloDe(s1)) <= Pi.PIN.ampl + 1e-9); }
  assert.equal(s1.puntos, 0); assert.equal(s1.fallos, 0); assert.equal(tomar(s1).length, 0, 'mecerse no cuenta nada: el tiempo nunca corre en contra');
});

test('el palazo: el palo llega 0,1 s después de tocar y mira dónde está la piñata entonces; no se da otro mientras va y viene', () => {
  const st = nueva(4);
  poner(st, 0);
  assert.equal(Pi.golpear(st), true); assert.deepEqual(tomar(st), [{ tipo: 'palo' }]); assert.equal(st.intentos, 1); assert.equal(st.palo.fase, 'golpe');
  assert.equal(Pi.golpear(st), false, 'mientras va y viene no se da otro'); assert.equal(st.intentos, 1);
  Pi.pasoPinata(st, 0.05); assert.equal(st.golpes, 0, 'todavía no llega');
  Pi.pasoPinata(st, 0.05);
  let ev = tomar(st);
  assert.deepEqual(ev.map((e) => e.tipo), ['golpe']);
  assert.deepEqual(ev[0], { tipo: 'golpe', n: 1, de: 4, puntos: P.golpe, racha: 1, linea: 0 });
  assert.equal(st.golpes, 1); assert.equal(st.puntos, P.golpe); assert.equal(st.racha, 1); assert.equal(st.fallos, 0);
  hasta(st, (s) => s.palo.fase === 'listo'); assert.equal(Pi.golpear(st), true, 'al terminar el palo se puede dar otro');
  // dos seguidos dan el bono de racha
  tomar(st); st.palo = { fase: 'listo', t: 0, hecho: false };
  poner(st, 0); Pi.golpear(st); ev = [...tomar(st), ...hasta(st, (s) => s.palo.fase === 'listo')];
  assert.equal(de(ev, 'golpe')[0].puntos, P.golpe + P.seguido); assert.equal(de(ev, 'golpe')[0].racha, 2); assert.equal(de(ev, 'golpe')[0].linea, 1);
  // justo en el borde de la ventana todavía pega; un poquito más afuera, no
  const v = Pi.ventanaDe(st), contactar = (s, g) => { poner(s, g); Pi.golpear(s); tomar(s); Pi.pasoPinata(s, 0.05); Pi.pasoPinata(s, 0.05); return tomar(s); }; // pasos exactos de 50 ms: el palo llega justo
  assert.equal(de(contactar(nueva(4), v - 0.05), 'golpe').length, 1);
  assert.equal(de(contactar(nueva(4), v + 0.5), 'falla').length, 1);
  assert.equal(de(contactar(nueva(4), -(v - 0.05)), 'golpe').length, 1, 'también del otro lado');
});

test('el golpe que no le da: Granma dice si fue antes o después, rompe la racha y solo cuesta un poquito del bono', () => {
  const antes = nueva(8), despues = nueva(8);
  dar(antes); dar(despues); // un golpe bueno en cada una para tener racha
  assert.equal(antes.racha, 1);
  poner(antes, 20, false); Pi.golpear(antes); // hacia el centro: se tocó antes
  let ev = [...tomar(antes), ...hasta(antes, (s) => s.palo.fase === 'listo')];
  assert.deepEqual(de(ev, 'falla').map((e) => e.antes), [true]);
  poner(despues, 20, true); Pi.golpear(despues); // hacia afuera: ya se pasó
  ev = [...tomar(despues), ...hasta(despues, (s) => s.palo.fase === 'listo')];
  assert.deepEqual(de(ev, 'falla').map((e) => e.antes), [false]);
  for (const s of [antes, despues]) { assert.equal(s.fallos, 1); assert.equal(s.racha, 0); assert.equal(s.golpes, 1); assert.equal(s.puntos, P.golpe, 'fallar no resta puntos'); assert.equal(s.intentos, 2); }
  assert.match(Pi.dichoDe({ tipo: 'falla', antes: true, n: 0 }).es, /antes|camino/i); assert.match(Pi.dichoDe({ tipo: 'falla', antes: false, n: 0 }).es, /pas[óo]|otra vez/i);
  assert.notEqual(Pi.dichoDe({ tipo: 'falla', antes: true, n: 0 }).es, Pi.dichoDe({ tipo: 'falla', antes: true, n: 1 }).es, 'se turnan');
  dar(antes); assert.equal(antes.racha, 1, 'después de un error la racha empieza otra vez'); assert.equal(de([], 'x').length, 0);
});

test('al llegar a los golpes se rompe: caen cinco dulces, Granma pide tres y pide primero los que no ha pedido', () => {
  const st = nueva(2); let ev = [];
  for (let n = 0; n < 4; n++) ev = dar(st);
  assert.equal(st.fase, 'dulces'); assert.equal(st.golpes, 4); assert.equal(st.puntos, P.golpe + 3 * (P.golpe + P.seguido));
  const rompe = de(ev, 'rompe')[0];
  assert.ok(rompe && rompe.ronda === 0 && rompe.dulces.length === 5 && new Set(rompe.dulces).size === 5, 'cinco dulces distintos');
  assert.deepEqual(st.dulces.map((d) => d.id).sort(), [...rompe.dulces].sort()); assert.ok(st.dulces.every((d, k) => d.k === k && d.tomado === false));
  assert.equal(st.pedidos.length, 3); assert.equal(new Set(st.pedidos).size, 3); assert.ok(st.pedidos.every((id) => rompe.dulces.includes(id)), 'lo que pide cayó');
  assert.deepEqual(de(ev, 'pedido'), [{ tipo: 'pedido', id: st.pedidos[0], n: 0, de: 3 }]);
  assert.equal(st.pedido.k, st.dulces.findIndex((d) => d.id === st.pedidos[0])); assert.deepEqual(st.vistos.sort(), [...rompe.dulces].sort());
  assert.equal(Pi.golpear(st), false, 'ya se rompió'); assert.equal(Pi.tocarDulce(st, 9), false); assert.equal(Pi.tocarDulce(st, -1), false);
});

test('los dulces: el que sí era suma y se lo lleva, el que no era no resta, y a los dos errores sale la pista sola', () => {
  const st = nueva(6); for (let n = 0; n < 4; n++) dar(st); tomar(st);
  const p0 = { ...st.pedido }, mal = st.dulces.find((d) => d.k !== p0.k);
  assert.equal(Pi.tocarDulce(st, mal.k), true);
  assert.deepEqual(tomar(st), [{ tipo: 'otro', k: mal.k, id: mal.id, pedidoId: p0.id, n: 1 }]);
  assert.equal(st.fallos, 1); assert.equal(st.pedido.fallos, 1); assert.equal(st.pedido.pista, false); assert.equal(mal.tomado, false, 'el dulce que no era se queda donde estaba');
  const puntos = st.puntos, mal2 = st.dulces.find((d) => d.k !== p0.k && d.k !== mal.k);
  Pi.tocarDulce(st, mal2.k);
  assert.deepEqual(de(tomar(st), 'pista'), [{ tipo: 'pista', sola: true }]); assert.equal(st.pedido.pista, true); assert.equal(st.pistas, 0, 'la pista que sale sola no cuesta'); assert.equal(st.puntos, puntos);
  assert.equal(Pi.pedirPista(st), false, 'ya está a la vista');
  Pi.tocarDulce(st, p0.k);
  const ev = tomar(st);
  assert.deepEqual(de(ev, 'dulce'), [{ tipo: 'dulce', k: p0.k, id: p0.id, puntos: P.dulceTarde }], 'con errores en ese pedido vale un poco menos');
  assert.equal(st.dulces[p0.k].tomado, true); assert.equal(Pi.tocarDulce(st, p0.k), false, 'ya no está'); assert.deepEqual(st.aprendidas, [`d:${p0.id}`]);
  assert.equal(st.pedido.n, 1); assert.notEqual(st.pedido.id, p0.id); assert.deepEqual(de(ev, 'pedido').map((e) => e.n), [1]);
  // el siguiente, a la primera, vale entero
  const p1 = st.pedido.k; Pi.tocarDulce(st, p1); assert.equal(de(tomar(st), 'dulce')[0].puntos, P.dulce);
});

test('la pista pedida cuesta solo el bono de «sin pista», y el tino baja con cada error sin pasar de cero', () => {
  const st = nueva(12); for (let n = 0; n < 4; n++) dar(st); tomar(st);
  assert.equal(Pi.pedirPista(st), true); assert.deepEqual(tomar(st), [{ tipo: 'pista', sola: false }]); assert.equal(st.pedido.pista, true); assert.equal(st.pistas, 1);
  assert.equal(Pi.pedirPista(st), false); assert.equal(st.pistas, 1);
  for (let n = 0; n < 7; n++) { st.fallos += 1; st.fallosTotal += 1; } // siete errores en la piñata
  const antes = st.puntos; let ev = [];
  for (let n = 0; n < 3; n++) { ev = [...ev, ...(Pi.tocarDulce(st, st.pedido.k), tomar(st))]; }
  const r = de(ev, 'ronda')[0];
  assert.deepEqual(r, { tipo: 'ronda', ronda: 0, golpes: 4, intentos: 4, fallos: 7, tino: 0, sinPista: 0, bono: 0 });
  assert.equal(st.puntos, antes + 3 * P.dulce, 'ni la pista ni los errores restan puntos'); assert.equal(Pi.pedirPista(st), false, 'ya terminó');
});

test('al cerrar la piñata se cuenta el bono y sigue el cuento de la otra: burrito (5 golpes) y olla (6)', () => {
  const st = nueva(21); let ev = [];
  for (let n = 0; n < 4; n++) dar(st);
  tomar(st);
  for (let n = 0; n < 3; n++) { Pi.tocarDulce(st, st.pedido.k); ev.push(...tomar(st)); }
  assert.deepEqual(de(ev, 'ronda')[0], { tipo: 'ronda', ronda: 0, golpes: 4, intentos: 4, fallos: 0, tino: P.tino, sinPista: P.sinPista, bono: P.tino + P.sinPista });
  assert.equal(st.puntos, 4 * P.golpe + 3 * P.seguido + 3 * P.dulce + 40); assert.equal(st.fase, 'gana'); assert.equal(st.pedido, null); assert.equal(st.rondas, 1);
  assert.equal(Pi.golpear(st), false); assert.equal(Pi.pedirPista(st), false);
  ev = hasta(st, (s) => s.fase === 'cuento');
  assert.deepEqual(ev, [{ tipo: 'cuento', ronda: 1 }]); assert.equal(st.ronda, 1); assert.equal(st.golpes, 0); assert.equal(st.fallos, 0); assert.equal(st.dulces.length, 0); assert.equal(st.golpesTotal, 4);
  Pi.empezarRonda(st); tomar(st);
  for (let n = 0; n < 5; n++) dar(st);
  assert.equal(st.fase, 'dulces', 'el burrito se rompe a los cinco'); assert.equal(st.golpes, 5);
});

test('quien sabe tocar y conoce los dulces termina las tres piñatas sin un error, con o sin «reducir movimiento»', () => {
  for (const semilla of [1, 2, 3, 11, 77, 500]) for (const calma of [false, true]) {
    const { st, segundos, pedidos } = partidaDeQuienSabe(semilla, calma), cual = `semilla ${semilla}${calma ? ' en calma' : ''}`;
    assert.ok(st.fin && st.gano, cual);
    assert.equal(st.puntos, Pi.MAXIMO, cual); assert.equal(st.golpesTotal, 15, cual); assert.equal(st.intentosTotal, 15, cual); assert.equal(st.fallosTotal, 0, cual); assert.equal(st.pistasTotal, 0, cual); assert.equal(st.dulcesTotal, 9, cual);
    assert.equal(pedidos, 9, cual);
    assert.ok(segundos > 10 && segundos < 120, `${cual}: dura ${segundos.toFixed(0)} s`);
    assert.equal(st.aprendidas.length, 8, `${cual}: aprende las ocho palabras`); assert.ok(st.aprendidas.every((w) => Pi.palabraDe(w))); assert.equal(st.vistos.length, 8);
  }
  const fin = partidaDeQuienSabe(5, false).st; assert.equal(fin.fase, 'fin'); const t = fin.t; Pi.pasoPinata(fin, 1); assert.equal(fin.t, t, 'terminada, ya no corre'); assert.equal(Pi.golpear(fin), false);
});

test('la marca se guarda con las de las maquinitas y la ficha es la misma, pero no es un gabinete de la Dulcería', () => {
  assert.ok(M.CON_MARCA.includes('pinata'));
  assert.equal(M.juegoDe('pinata'), null); assert.equal(M.JUEGOS.length, 6);
  const m = { mandados: { domingo: 2 } };
  assert.ok(M.meterFicha(m, '2026-12-14').ok); assert.equal(m.mandados.domingo, 1);
  assert.deepEqual(M.anotarPuntos(m, 'pinata', 465), { record: 465, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'pinata', 300), { record: 465, nuevo: false });
  assert.equal(M.guardado(m).records.pinata, 465);
});

test('la vista: el golpe y los dulces son botones, sale en la hoja del templo, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-pinata.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/pinata.js', import.meta.url), 'utf8');
  const dibujos = readFileSync(new URL('../js/manejo/pinata-dibujos.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  const ciudad = readFileSync(new URL('../js/manejo/ciudad.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(ciudad, /tipo: 'templo'/, 'el pueblo tiene su templo');
  assert.match(paradas, /import \{ seccionPinata, montarPinata \} from '\.\/manejo-pinata\.js'/);
  assert.match(paradas, /p\.tipo === 'templo' \? `<div data-pa-pin>\$\{seccionPinata\(\)\}<\/div>`/, 'solo en la hoja del templo');
  assert.match(paradas, /montarPinata\(/); assert.match(paradas, /pinata\.destruir\(\)/); assert.match(paradas, /pinata: \(\) => pinata/); assert.match(paradas, /b\.dataset\.paPin\) jugarPinata\(b\)/);
  assert.match(vista, /<button type="button" class="mj-pin-dale"/, 'el golpe es un botón de verdad');
  assert.match(vista, /<button type="button" class="mj-pin-dulce"/, 'cada dulce es un botón de verdad');
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/); assert.match(vista, /role="group"/);
  assert.match(vista, /\.inert = /, 'detrás del cuento y de la pausa no se llega al patio');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/); assert.match(vista, /anotarPuntos\([^)]*'pinata'/);
  assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /calma: quieto\(\)/); assert.match(vista, /stopPropagation\(\)/); assert.match(vista, /ArrowLeft/);
  assert.match(vista, /lang="\$\{meta\(\)\}"/, 'cada nombre dice en qué idioma está');
  assert.match(vista, /decir\(Lt\(pedidoDe\(/, 'con la voz encendida, Granma dice el pedido en el idioma que se aprende');
  // la gente de la fiesta: cinco personas echando porras y un globo que dice el canto en español con el inglés abajo
  assert.equal(D.GENTE.length, 5); for (const g of D.GENTE) assert.match(D.personaSvg(g.id), /mj-pin-br-i[\s\S]*mj-pin-br-d/, `${g.id}: dos brazos`);
  assert.match(vista, /class="mj-pin-per"/); assert.match(vista, /class="mj-pin-coro"[^>]*aria-hidden="true"/, 'el globo no se anuncia dos veces');
  assert.match(vista, /decir\(d\.es, 'es', 'marchante'\)/, 'con la voz encendida, la gente dice el canto en español');
  assert.match(vista, /e\.tipo === 'palo'\) \{[^}]*porra\(\)/, 'cada palazo trae su pedacito del canto');
  assert.deepEqual(Pi.CANTO.map((c) => c.es).slice(0, 2), ['¡Dale, dale, dale!', 'No pierdas el tino…']);
  assert.doesNotMatch(vista, /style\.(width|height|left|top)\b/);
  assert.doesNotMatch(vista + dibujos, /<img|<canvas|https?:\/\/(?!www\.w3\.org)/, 'dibujos propios, sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(vista, /fetch\(|localStorage|navigator\./, 'no manda ni guarda nada por su cuenta');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  const ini = css.indexOf('/* La piñata del templo'), bloque = css.slice(ini);
  assert.ok(ini > 0 && bloque.length > 100, 'hay CSS del juego');
  assert.doesNotMatch(bloque, /transition:\s*all|scale\(0\)|ease-in\b/);
  for (const m of bloque.matchAll(/transition:([^;}]+)/g)) assert.doesNotMatch(m[1], /\ball\b|width|height|top|left/, m[1]);
  for (const m of bloque.matchAll(/(\d+)ms/g)) assert.ok(+m[1] <= 300, `${m[1]} ms`);
  for (const m of bloque.matchAll(/@keyframes[^{]+\{((?:[^{}]*\{[^{}]*\})+)\s*\}/g)) assert.doesNotMatch(m[1].replace(/animation-timing-function:[^;}]*/g, '').replace(/transform|opacity/g, ''), /[a-z-]+:/, 'los movimientos solo usan transform y opacity (y su curva)');
  // todo lo que se mueve va dentro de «sin reducir movimiento»; fuera de ahí nada tiene transición ni animación
  const [quieta, movida] = bloque.split('@media (prefers-reduced-motion:no-preference)');
  assert.ok(movida, 'hay bloque de movimiento');
  assert.doesNotMatch(quieta, /transition:|animation:/, 'con «reducir movimiento» nada menea ni entra');
  // nada va en bucle; lo único que pasa de 300 ms es la fiesta del romper (las mitades, el confeti y los dulces que caen: una sola vez, sin ser interfaz)
  // (solo la gente de la fiesta, que es actuación y no interfaz, tiene un reposo lento en bucle: 1,4 s, y se pausa con la pestaña oculta)
  for (const m of bloque.matchAll(/([^{}]+)\{([^{}]*infinite[^{}]*)\}/g)) assert.match(m[1].trim(), /^\.mj-pin-(per svg|br-[id])$/, `solo la gente va en bucle: ${m[1]}`);
  for (const m of movida.matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (/\b\d*\.?\d+s\b/.test(m[2])) assert.ok(['.mj-pin-confeti i', '.mj-pin-dulce', '.mj-pin-dulce::before', '.mj-pin-per svg', '.mj-pin-br-i', '.mj-pin-br-d', '.mj-pin-gente[data-p] .mj-pin-per', '.mj-pin-gente[data-p] .mj-pin-br-i', '.mj-pin-gente[data-p] .mj-pin-br-d', '.mj-pin-gente[data-f] .mj-pin-per', '.mj-pin-gente[data-f] .mj-pin-br-i', '.mj-pin-gente[data-f] .mj-pin-br-d', '.mj-pin-coro[data-p]', '.mj-pin-pendulo[data-rota] .mj-pin-mitad[data-m="i"]', '.mj-pin-pendulo[data-rota] .mj-pin-mitad[data-m="d"]'].includes(m[1].trim()), m[0]);
  assert.match(movida, /\.mj-pin\[data-quieta\] \.mj-pin-confeti i,[^{]*\.mj-pin\[data-quieta\] \.mj-pin-dulce,[^{]*\.mj-pin\[data-quieta\] \.mj-pin-mitad[^{]*\{animation-play-state:paused\}/, 'en pausa nada se mueve');
  assert.match(quieta, /\.mj-pin-dale\{[^}]*min-width:44px;min-height:44px/, 'el golpe mide 44 px o más');
  assert.match(quieta, /\.mj-pin-dulce\{[^}]*min-width:44px;min-height:44px/, 'cada dulce mide 44 px o más');
  assert.match(quieta, /\.mj-pin-dale:focus-visible\{outline:/); assert.match(quieta, /\.mj-pin-dulce:focus-visible\{outline:/);
  assert.match(quieta, /container-type:size/, 'las medidas salen del hueco que hay');
});
