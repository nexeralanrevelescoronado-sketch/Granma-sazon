// «Jugar juntos»: turnos y marcador (lógica pura), textos de convivencia, privacidad de los apodos, registro de créditos y candado de símbolos patrios.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import * as M from '../js/juntos.js';
import { REGISTRO, GRUPOS, NOTAS, creditosMd } from '../js/creditos.js';
import { CREDITOS as MUSICA } from '../js/musica.js'; import { ROPAS } from '../js/mipersonaje.js'; import { ESCENARIOS } from '../js/escenarios.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8');
const D = JSON.parse(lee('scripts/datos/convivencia.json'));
const lista = (dir, re) => readdirSync(join(R, dir)).flatMap((f) => { const p = join(dir, f); return statSync(join(R, p)).isDirectory() ? lista(p, re) : re.test(f) ? [p] : []; });
const mesa = (...n) => n.reduce((j, x) => M.agregar(j, x).j, M.sano(null));

test('apuntar: limpia el apodo, no repite y no pasa de 8', () => {
  assert.equal(M.limpiaApodo('  La   Güera \n'), 'La Güera');
  assert.equal(M.limpiaApodo('<b>Lu</b>&"\'`'), 'bLu/b', 'sin símbolos de HTML');
  assert.equal(M.limpiaApodo('x'.repeat(40)).length, M.MAX_APODO);
  assert.equal(M.limpiaApodo(null), ''); assert.equal(M.limpiaApodo(undefined), ''); assert.equal(M.limpiaApodo(42), '42');
  // lo que no se ve no es un apodo: espacios de ancho cero, marcas de dirección (voltearían el renglón) y mitades sueltas de emoji
  for (const invisible of ['\u200b', '\u200b\u200d\ufeff', '\u202e', '\u00ad \u2060', '\ud83d', '\ude00']) { assert.equal(M.limpiaApodo(invisible), '', JSON.stringify(invisible)); assert.equal(M.agregar(M.sano(null), invisible).motivo, 'vacio'); }
  assert.equal(M.limpiaApodo('\u202eabc\u200f'), 'abc', 'sin marcas de dirección');
  assert.equal(M.limpiaApodo('a'.repeat(13) + '😀'), 'a'.repeat(13) + '😀', 'el corte no parte un emoji a la mitad');
  assert.ok(!/[\ud800-\udbff]$/.test(M.limpiaApodo('a'.repeat(13) + '😀😀')), 'ni deja media pareja al final');
  assert.equal(M.limpiaApodo('👨‍👩‍👧 Fam'), '👨‍👩‍👧 Fam', 'un emoji de familia sigue entero');
  assert.equal(M.limpiaApodo('Jose\u0301'), 'José', 'las letras con acento se guardan en una sola forma'); assert.equal(M.agregar(mesa('José'), 'Jose\u0301').motivo, 'repetido', 'y así no se repite un apodo que se ve igual');
  let j = mesa('Ana');
  assert.equal(M.agregar(j, '').motivo, 'vacio'); assert.equal(M.agregar(j, '   ').motivo, 'vacio');
  assert.equal(M.agregar(j, ' ANA ').motivo, 'repetido', 'las mayúsculas y los espacios no hacen otro apodo');
  assert.equal(M.hayPartida(j), false, 'una sola persona todavía no es partida');
  j = mesa('Ana', 'Beto'); assert.equal(M.hayPartida(j), true); assert.deepEqual(j.puntos, [0, 0]);
  const llena = mesa('1', '2', '3', '4', '5', '6', '7', '8'); assert.equal(llena.jugadores.length, M.MAX_JUGADORES);
  const r = M.agregar(llena, '9'); assert.equal(r.motivo, 'lleno'); assert.equal(r.j.jugadores.length, 8);
  assert.notEqual(M.agregar(j, 'Lu').j, j, 'no cambia el estado que recibe'); assert.equal(j.jugadores.length, 2);
});

test('turnos: dan la vuelta, se regresan y el sorteo siempre cae en alguien', () => {
  let j = mesa('Ana', 'Beto', 'Lu');
  j = M.pasarTurno(j); assert.equal(j.turno, 1); j = M.pasarTurno(j); j = M.pasarTurno(j); assert.equal(j.turno, 0, 'da la vuelta');
  assert.equal(M.pasarTurno(j, -1).turno, 2, 'se puede regresar desde el primero');
  for (const a of [0, 0.34, 0.67, 0.999999, 1]) { const t = M.sortear(j, () => a).turno; assert.ok(t >= 0 && t < 3, `azar ${a} → ${t}`); }
  assert.equal(M.sortear(j, () => 0.5).turno, 1);
  assert.equal(M.pasarTurno(M.sano(null)).turno, 0, 'sin jugadores no truena'); assert.equal(M.sortear(M.sano(null)).turno, 0);
});

test('quitar: el turno se queda con la misma persona', () => {
  const j = { ...mesa('Ana', 'Beto', 'Lu', 'Chuy'), turno: 2, puntos: [1, 2, 3, 4] };
  let q = M.quitar(j, 0); assert.deepEqual(q.jugadores, ['Beto', 'Lu', 'Chuy']); assert.deepEqual(q.puntos, [2, 3, 4]); assert.equal(q.jugadores[q.turno], 'Lu', 'se fue alguien de antes: sigue Lu');
  q = M.quitar(j, 3); assert.equal(q.jugadores[q.turno], 'Lu', 'se fue alguien de después: sigue Lu');
  q = M.quitar(j, 2); assert.equal(q.jugadores[q.turno], 'Chuy', 'se fue quien tenía el turno: le toca a quien seguía');
  q = M.quitar({ ...j, turno: 3 }, 3); assert.equal(q.jugadores[q.turno], 'Ana', 'se fue el último con el turno: vuelve al primero');
  assert.deepEqual(M.quitar(j, 9), M.sano(j), 'un lugar que no existe no cambia nada'); assert.deepEqual(M.quitar(j, -1), M.sano(j)); assert.deepEqual(M.quitar(j, 1.5), M.sano(j));
  assert.equal(M.quitar(mesa('Ana'), 0).turno, 0);
});

test('marcador: suma, no baja de cero, y los empates son empates', () => {
  let j = mesa('Ana', 'Beto', 'Lu');
  assert.deepEqual(M.punteros(j), [], 'sin puntos nadie va ganando');
  j = M.sumar(j, 1); j = M.sumar(j, 1); j = M.sumar(j, 0); assert.deepEqual(j.puntos, [1, 2, 0]); assert.deepEqual(M.punteros(j), [1]);
  j = M.sumar(j, 0); assert.deepEqual(M.punteros(j), [0, 1], 'empate');
  j = M.sumar(j, 2, -1); assert.equal(j.puntos[2], 0, 'no baja de cero');
  assert.equal(M.sumar({ ...j, puntos: [M.MAX_PUNTOS, 0, 0] }, 0).puntos[0], M.MAX_PUNTOS, 'tiene tope');
  assert.deepEqual(M.sumar(j, 7), j, 'un lugar que no existe no cambia nada');
  const o = M.otraRonda({ ...j, turno: 2 }); assert.deepEqual(o.puntos, [0, 0, 0]); assert.equal(o.ronda, 2); assert.equal(o.turno, 1, 'la ronda 2 la empieza la segunda persona');
  assert.equal(M.otraRonda(o).turno, 2); assert.equal(M.otraRonda(M.otraRonda(o)).turno, 0, 'el arranque va rotando');
});

test('otra ronda: empieza quien sigue de quien EMPEZÓ la anterior, aunque haya habido sorteo, turnos o alguien se haya ido', () => {
  const abc = mesa('Ana', 'Beto', 'Lu');
  for (const [azar, empezo, sigue] of [[0, 'Ana', 'Beto'], [0.5, 'Beto', 'Lu'], [0.99, 'Lu', 'Ana']]) {
    let j = M.sortear(abc, () => azar); assert.equal(j.jugadores[j.turno], empezo); assert.equal(j.inicio, j.turno, 'el sorteo dice quién empieza la ronda');
    j = M.pasarTurno(M.pasarTurno(j)); assert.equal(j.jugadores[j.inicio], empezo, 'pasar turnos no cambia quién empezó');
    const o = M.otraRonda(j); assert.equal(o.jugadores[o.turno], sigue, `empezó ${empezo}: la siguiente la empieza ${sigue}`); assert.equal(o.inicio, o.turno);
    const o3 = M.otraRonda(M.otraRonda(o)); assert.equal(o3.jugadores[o3.turno], empezo, 'a la cuarta ronda vuelve a empezar la primera persona');
  }
  let j = M.sortear(abc, () => 0.5); j = M.quitar(j, 0); assert.equal(j.jugadores[j.inicio], 'Beto', 'se fue alguien de antes: sigue contando que empezó Beto'); assert.equal(M.otraRonda(j).jugadores[M.otraRonda(j).turno], 'Lu');
  j = M.quitar(M.sortear(abc, () => 0.99), 2); assert.equal(j.jugadores[j.inicio], 'Ana', 'se fue quien empezó: cuenta quien le seguía');
  assert.equal(M.sano({ jugadores: ['Ana', 'Beto'], inicio: 9 }).inicio, 0, 'un inicio que no existe se corrige'); assert.equal(M.otraRonda(M.sano(null)).turno, 0, 'sin jugadores no truena');
});

test('estado dañado: se recupera sin tronar', () => {
  for (const malo of [null, undefined, 7, 'x', [], { jugadores: 'no' }, { jugadores: [1, null, {}, ''] }]) assert.deepEqual(M.sano(malo), { jugadores: [], puntos: [], turno: 0, inicio: 0, ronda: 1 });
  const s = M.sano({ jugadores: ['Ana', 'ana', ' Beto ', '<i>', ...Array(20).fill(0).map((_, i) => 'J' + i)], puntos: [3, 'x', -1, 2.5], turno: 99, ronda: 0 });
  assert.equal(s.jugadores.length, M.MAX_JUGADORES); assert.deepEqual(s.jugadores.slice(0, 3), ['Ana', 'Beto', 'i']); assert.equal(s.puntos.length, 8); assert.equal(s.puntos[0], 3); assert.ok(s.puntos.slice(1).every((p) => p === 0));
  assert.equal(s.turno, 0); assert.equal(s.ronda, 1);
});

test('guardado: en su propia casilla del teléfono, aparte del avance', () => {
  const datos = new Map(), caja = { getItem: (k) => (datos.has(k) ? datos.get(k) : null), setItem: (k, v) => datos.set(k, String(v)), removeItem: (k) => datos.delete(k) };
  assert.deepEqual(M.leer(caja), M.sano(null));
  M.escribir(mesa('Ana', 'Beto'), caja); assert.deepEqual([...datos.keys()], [M.CLAVE]); assert.equal(M.CLAVE, 'granma:juntos'); assert.deepEqual(M.leer(caja).jugadores, ['Ana', 'Beto']);
  datos.set(M.CLAVE, '{roto'); assert.deepEqual(M.leer(caja), M.sano(null), 'un guardado roto no truena');
  M.olvidar(caja); assert.equal(datos.size, 0);
  const sinEspacio = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); }, removeItem() { throw new Error('x'); } };
  assert.doesNotThrow(() => { M.leer(sinEspacio); M.escribir(mesa('Ana'), sinEspacio); M.olvidar(sinEspacio); }, 'en modo privado o sin espacio el juego sigue');
});

test('privacidad: los apodos no entran al avance, no viajan a ningún servidor y se borran con el progreso', () => {
  const logica = lee('js/juntos.js'), vista = lee('js/vistas/juntos.js'), perfil = lee('js/vistas/perfil.js');
  for (const [n, c] of [['js/juntos.js', logica], ['js/vistas/juntos.js', vista]]) {
    assert.ok(!/\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(c), `${n} no habla con ningún servidor`);
    assert.ok(!/\bguardar\b|estado\(\)|S\.juntos/.test(c), `${n} no escribe en el avance (lo que se sincroniza con la cuenta)`);
  }
  assert.ok(!/juntos/.test(lee('js/state.js')) && !/juntos/.test(lee('js/cuenta.js')), 'el avance y la cuenta no saben de los apodos');
  assert.match(perfil, /data-borrar[^\n]*olvidarJuntos\(\);\s*import\('\.\.\/recordatorios\.js'\)/, '«Borrar mi progreso» borra los apodos antes de esperar a la red');
  const invita = vista.match(/enlaceWhatsApp\(u\(`[^`]*`, `[^`]*`\)\)/)?.[0]; assert.ok(invita, 'el cierre trae su invitación');
  assert.ok(!/jugadores\[|nombres|\.n\b/.test(invita.replace(/J\.jugadores\.length/g, '')), 'la invitación del cierre no lleva apodos');
  assert.match(vista, /textoInvita = \(\) => \{ const t = d\.invitaciones\[visto\.invita\]; return `🎉 \$\{t\.es\}\\n\$\{t\.en\}`; \}/, 'la invitación que se comparte es solo el texto de Granma');
});

test('los apodos se muestran tal cual: ninguno pasa por u(), que cambia «mijo» por «mija»', () => {
  const vista = lee('js/vistas/juntos.js');
  assert.match(vista, /const un = \(es, en, nombre\) => u\(es, en\)\.split\('\{n\}'\)\.join\(nombre\);/, 'el apodo se pone después de u()');
  const conApodo = [...vista.matchAll(/\bu\(((?:`[^`]*`|'(?:[^'\\]|\\.)*'|[^()])*)\)/g)].map((m) => m[1]).filter((a) => /\$\{\s*(n|nombres?(\[\d\])?|junta\([^)]*\)|J\.jugadores\[[^\]]*\])\s*\}/.test(a));
  assert.deepEqual(conApodo, [], 'ninguna frase de u() lleva un apodo adentro');
  assert.ok((vista.match(/\bun\('/g) || []).length + (vista.match(/\bun\(`/g) || []).length >= 7, 'quitar, puntos, avisos y el título del cierre usan un()');
  assert.match(vista, /J\.puntos\[i\] === 1 \? un\('\{n\}: 1 punto', '\{n\}: 1 point'/, 'el lector de pantalla dice «1 punto», no «1 puntos»');
});

test('nada se mueve bajo el dedo ni se pierde el foco con el teclado', () => {
  const vista = lee('js/vistas/juntos.js'), css = lee('css/app.css');
  // todas las variantes de cada texto ocupan el mismo lugar (la tarjeta mide lo de la más larga) y solo una se ve
  for (const [lista, cual] of [['d.retos', 'reto'], ['d.recuerdos', 'recuerdo'], ['d.invitaciones', 'invita']]) assert.ok(vista.includes(`data-${cual}>\${pila(${lista}, '${cual}')}`), `${cual}: todas las variantes van encimadas`);
  assert.match(css, /\.jj-pila\{display:grid\}\.jj-pila>\*\{grid-area:1\/1/); assert.match(css, /\.jj-medida,\.jj-capa\{visibility:hidden\}\.jj-capa\.ve\{visibility:visible\}/, 'ocultas con visibility: ocupan su lugar y el lector de pantalla no las lee');
  assert.ok((vista.match(/jj-medida" aria-hidden="true"/g) || []).length === 2, 'la tarjeta del turno reserva el alto del apodo y de la frase más largos');
  assert.match(vista, /data-lector/, 'el texto nuevo se anuncia aparte'); assert.match(vista, /role="status" data-lector/);
  // «−» en cero: no se apaga del todo (un botón apagado suelta el foco del teclado), solo deja de restar
  assert.ok(!/data-punto[^\n]*\bdisabled\b(?!=)/.test(vista.replace(/aria-disabled/g, 'ariaD')) && !/\.disabled = !J\.puntos/.test(vista), 'los botones del marcador no usan disabled');
  assert.match(vista, /if \(b\.getAttribute\('aria-disabled'\) === 'true'\) return;/); assert.match(css, /\.jj-punto\[aria-disabled="true"\]\{opacity:\.4/);
  assert.match(vista, /\(lleno \? mesa\.querySelector\('\[data-turno="1"\]'\) : campo\)\?\.focus\(\{ preventScroll: true \}\)/, 'al llenarse la mesa el foco pasa a «Siguiente turno»');
});

test('escoger y conNombre', () => {
  assert.equal(M.escoger([], Math.random), -1);
  assert.equal(M.escoger(['a'], () => 0, 0), 0, 'con uno solo se repite, no hay de otra');
  for (let prev = 0; prev < 4; prev++) for (const a of [0, 0.3, 0.6, 0.99, 1]) { const i = M.escoger([1, 2, 3, 4], () => a, prev); assert.ok(i >= 0 && i < 4 && i !== prev, `no repite el anterior (${prev}, ${a})`); }
  assert.equal(M.conNombre('Le toca a {nombre}. ¡Ánimo, {nombre}!', 'Lu'), 'Le toca a Lu. ¡Ánimo, Lu!');
  assert.equal(M.conNombre('Le toca a {nombre}', '$& $1'), 'Le toca a $& $1', 'el apodo se pone tal cual');
});

// ---------- textos de convivencia ----------
// Palabras completas, contando acentos y eñes como letras (el \b de JavaScript no los cuenta): «+» es «y lo que siga de la palabra».
const pal = (lista) => new RegExp(`(?<!\\p{L})(${lista.replace(/\+/g, '\\p{L}*')})(?!\\p{L})`, 'iu');
const FEO = pal('venen+|muert+|sangr+|guerra+|batalla+|soldado+|borrach+|diabl+|ahog+|droga+|poison+|blood+|war|battle+|soldier+|drunk+|devil+|drown+|drug+');
const APUESTA = pal('apuest+|apost+|dinero|pesos?|billetes?|monedas?|paga+|pagó|cobr+|bet|bets|betting|gambl+|money|cash|pay+');
const GASTO = pal('compra|compras|comprar|compren|compre|compró|gasta|gastar|gasten|gaste|dispar+|buy|buys|buying|bought|treats?');      // «disparar» = invitar pagando
const INVITA_COSA = /(?<!\p{L})invit\p{L}*\s+(el|la|los|las|un|una|unos|unas|lo|the)(?!\p{L})/iu;                                       // «que invite el agua» manda a pagar; «invita a tus primos» no
const CULPA = pal('tont+|burr+|inútil+|perdedor+|fracas+|vergüenza|arrepent+|castig+|stupid|dumb|loser+|shame+|punish+|regret+');
const textos = [];
(function junta(o, ruta) { if (o && typeof o === 'object' && typeof o.es === 'string') textos.push({ ruta, ...o }); else if (Array.isArray(o)) o.forEach((x, i) => junta(x, `${ruta}[${i}]`)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) junta(v, ruta ? `${ruta}.${k}` : k); })(D, '');

test('convivencia: todo está en español e inglés, completo y sin sobras', () => {
  assert.deepEqual(Object.keys(D).sort(), ['bienvenida', 'cierres', 'invitaciones', 'lema', 'recuerdos', 'reglasDeOro', 'retos', 'turnos']);
  assert.ok(textos.length >= 40, `hay ${textos.length} textos`);
  for (const t of textos) {
    assert.deepEqual(Object.keys(t).filter((k) => !['ruta', 'id', 'mesa'].includes(k)).sort(), ['en', 'es'], `${t.ruta}: solo es y en`);
    if ('mesa' in t) assert.ok(t.mesa === true && t.ruta.startsWith('cierres'), `${t.ruta}: «mesa» solo marca cierres`);
    for (const k of ['es', 'en']) { assert.ok(typeof t[k] === 'string' && t[k].trim() === t[k] && t[k].length >= 12 && t[k].length <= 190, `${t.ruta}.${k}: ${t[k]?.length} letras`); assert.ok(!/\s{2}|\n/.test(t[k]), `${t.ruta}.${k}: sin dobles espacios`); }
    assert.ok(/[.!?»"]$/.test(t.es) && /[.!?"]$/.test(t.en), `${t.ruta}: termina con punto`);
    assert.equal((t.es.match(/¿/g) || []).length, (t.es.match(/\?/g) || []).length, `${t.ruta}: los signos de pregunta van en pareja`);
    assert.equal((t.es.match(/¡/g) || []).length, (t.es.match(/!/g) || []).length, `${t.ruta}: los signos de admiración van en pareja`);
    assert.equal((t.es.match(/«/g) || []).length, (t.es.match(/»/g) || []).length, `${t.ruta}: las comillas van en pareja`);
  }
  for (const [k, min] of [['reglasDeOro', 5], ['invitaciones', 5], ['turnos', 4], ['cierres', 6], ['retos', 6], ['recuerdos', 4]]) {
    assert.ok(D[k].length >= min, `${k}: ${D[k].length}`);
    for (const idioma of ['es', 'en']) assert.equal(new Set(D[k].map((x) => x[idioma].toLowerCase())).size, D[k].length, `${k}: sin repetidos en ${idioma}`);
  }
  for (const k of ['reglasDeOro', 'retos']) assert.equal(new Set(D[k].map((x) => x.id)).size, D[k].length, `${k}: cada uno con su id`);
});

test('convivencia: los cierres «de mesa» no salen en la lotería en familia (que también se juega de lejos)', () => {
  const lejos = D.cierres.filter((c) => !c.mesa); assert.ok(lejos.length >= 4 && D.cierres.length - lejos.length >= 1, `${lejos.length} cierres sirven de lejos`);
  for (const c of lejos) for (const k of ['es', 'en']) assert.ok(!pal('marcador|tel[ée]fono|score|phone').test(c[k]), `sirve de lejos pero habla del marcador o del teléfono: ${c[k]}`);
  for (const c of D.cierres.filter((x) => x.mesa)) assert.ok(pal('marcador|tel[ée]fono').test(c.es), `marcado «mesa» sin razón: ${c.es}`);
  assert.match(lee('js/vistas/loteria.js'), /c\.cierres\.filter\(\(x\) => !x\.mesa\)/, 'la lotería usa solo los que sirven de lejos');
});

test('convivencia: los turnos nombran a la persona y nada más lleva hueco', () => {
  for (const t of D.turnos) for (const k of ['es', 'en']) assert.equal(t[k].split('{nombre}').length, 2, `turno con un {nombre}: ${t[k]}`);
  for (const t of textos.filter((x) => !x.ruta.startsWith('turnos'))) assert.ok(!/[{}]/.test(t.es + t.en), `${t.ruta}: sin huecos`);
});

test('convivencia: tono de la casa (sin apuestas, sin culpa, sin palabras feas, sin marcas)', () => {
  for (const t of textos) for (const k of ['es', 'en']) {
    assert.ok(!FEO.test(t[k]), `${t.ruta}.${k}: palabra fea → ${t[k].match(FEO)?.[0]}`);
    assert.ok(!APUESTA.test(t[k]), `${t.ruta}.${k}: nada de apuestas ni dinero → ${t[k].match(APUESTA)?.[0]}`);
    assert.ok(!GASTO.test(t[k]) && !INVITA_COSA.test(t[k]), `${t.ruta}.${k}: nadie tiene que pagar nada → ${t[k].match(GASTO)?.[0] || t[k].match(INVITA_COSA)?.[0]}`);
    assert.ok(!CULPA.test(t[k]), `${t.ruta}.${k}: sin culpa ni burlas → ${t[k].match(CULPA)?.[0]}`);
    assert.ok(!pal('canta|cantas|has to sing|penitencia+|prenda|forfeit+').test(t[k]) || !/pierd|mueva|falle|loses?|moves/i.test(t[k]), `${t.ruta}.${k}: sin penitencias para quien pierde`);
    assert.ok(!/whats\s?app|facebook|instagram|tik\s?tok|youtube|google|iphone|android/i.test(t[k]), `${t.ruta}.${k}: sin marcas`);
  }
  assert.match(D.bienvenida.es, /\bMijo\b/); assert.match(D.bienvenida.en, /\bMijo\b/, 'Granma dice «mijo» en los dos idiomas (la app lo cambia a «mija» si así se eligió)');
  assert.match(D.lema.es, /juntos/i); assert.ok(D.cierres.filter((c) => /junt|todos|risas/i.test(c.es)).length >= 4, 'los cierres recuerdan que lo mejor es el rato juntos');
  assert.ok(lee('js/datos.js').match(/CON_TRATO = \/[^\n]*convivencia/), 'el «mijo/mija» también se aplica a estos textos');
});

test('la pantalla está conectada: ruta, datos, núcleo sin internet y entradas', () => {
  assert.match(lee('js/app.js'), /juntos: \(\) => import\('\.\/vistas\/juntos\.js'\)/);
  assert.match(lee('js/datos.js'), /export const convivencia = \(\) => cargarJSON\('data\/convivencia\.json'\)/);
  assert.deepEqual(JSON.parse(lee('data/convivencia.json')), D, 'data/convivencia.json sale de scripts/datos (corre npm run build)');
  assert.match(lee('sw.js'), /data\/convivencia\.json/, 'viaja en el núcleo: funciona sin internet'); assert.match(lee('sw.js'), /js\/vistas\/juntos\.js/);
  assert.match(lee('js/vistas/inicio.js'), /href="#\/juntos"/, 'el inicio lleva a «Jugar juntos»'); assert.match(lee('js/vistas/loteria.js'), /href="#\/juntos"/, 'el final de la lotería también');
  const vista = lee('js/vistas/juntos.js'), rutas = lee('js/app.js');
  for (const [, h] of vista.matchAll(/href: '#\/(\w+)'/g)) assert.ok(new RegExp(`\\b${h}: \\(\\) => import`).test(rutas), `el juego #/${h} existe`);
});

test('movimiento: corto, una vez, solo transform y opacity, y nada con «reducir movimiento»', () => {
  const css = lee('assets/animaciones/animaciones.css').replace(/\/\*[\s\S]*?\*\//g, ''), dentro = css.slice(css.indexOf('@media (prefers-reduced-motion:no-preference){'), css.indexOf('@media (prefers-reduced-motion:reduce)'));
  const reglas = [...css.matchAll(/([^{}]*\.jj-[^{}]*)\{([^}]*)\}/g)]; assert.ok(reglas.length >= 3);
  for (const [todo, sel, cuerpo] of reglas) {
    assert.ok(dentro.includes(todo), `${sel.trim()}: dentro de prefers-reduced-motion:no-preference`);
    const ms = [...cuerpo.matchAll(/([\d.]+)(ms|s)\b/g)].map(([, n, u]) => (u === 's' ? n * 1000 : +n)); assert.ok(ms.length && ms.every((x) => x <= 300), `${sel.trim()}: ${ms} ms`);
    assert.ok(!/infinite/.test(cuerpo), `${sel.trim()}: nada en bucle`);
  }
  const cuadros = [...css.matchAll(/@keyframes (jj-[\w-]+)\{((?:[^{}]*\{[^}]*\})+)\}/g)]; assert.ok(cuadros.length >= 3, `${cuadros.length} animaciones jj-`);
  for (const [, nombre, cuerpo] of cuadros) for (const [, prop] of cuerpo.matchAll(/[{;]\s*([a-z-]+)\s*:/g)) assert.ok(['transform', 'opacity'].includes(prop), `${nombre} anima ${prop}`);
  const app = lee('css/app.css'), jj = [...app.matchAll(/\.jj-[^{}]*\{([^}]*)\}/g)].map((m) => m[1]).join(';');
  assert.ok(!/animation\s*:/.test(jj), 'css/app.css no anima nada de jj-: el movimiento vive en animaciones.css');
  for (const [, t] of jj.matchAll(/transition\s*:([^;]*)/g)) { assert.match(t, /^\s*transform\b/, `transición solo de transform: ${t}`); assert.ok([...t.matchAll(/([\d.]+)s/g)].every(([, n]) => n * 1000 <= 300)); }
  const vista = lee('js/vistas/juntos.js'), [, saltos, salto] = vista.match(/SALTOS_SORTEO = (\d+), MS_SALTO = (\d+)/);
  assert.ok(saltos * salto + 200 <= 350 && saltos * salto <= 300, `el sorteo dura ${saltos * salto} ms antes de caer`); assert.match(vista, /if \(!q \|\| reducirMovimiento\(\)\) return anunciaTurno\(\)/, 'con «reducir movimiento» el sorteo sale al instante');
  assert.match(vista, /setAttribute\('aria-busy', 'true'\)/, 'el lector de pantalla no lee los brincos del sorteo');
});

// ---------- registro de créditos ----------
test('créditos: cada renglón dice de dónde viene, quién lo hizo y su estatus, en los dos idiomas', () => {
  assert.ok(REGISTRO.length >= 25); assert.equal(new Set(REGISTRO.map((c) => c.id)).size, REGISTRO.length, 'ids únicos');
  for (const c of REGISTRO) {
    assert.ok(GRUPOS.some((g) => g.id === c.grupo), `${c.id}: grupo ${c.grupo}`);
    for (const campo of ['titulo', 'origen', 'autoria', 'estatus']) for (const k of ['es', 'en']) assert.ok(typeof c[campo]?.[k] === 'string' && c[campo][k].trim().length >= 4, `${c.id}.${campo}.${k}`);
    for (const campo of ['origen', 'autoria', 'estatus']) for (const k of ['es', 'en']) assert.match(c[campo][k], /\.$/, `${c.id}.${campo}.${k} termina con punto`);
  }
  for (const g of GRUPOS) assert.ok(REGISTRO.some((c) => c.grupo === g.id), `el grupo ${g.id} tiene renglones`);
});
test('créditos: nada se queda fuera (música, disfraces de cuento, lugares, juegos)', () => {
  const ids = new Set(REGISTRO.map((c) => c.id));
  for (const m of MUSICA) assert.ok(ids.has(`musica-${m.id}`), `falta la tonada ${m.id}`);
  for (const r of ROPAS.filter((x) => x.de)) assert.ok(ids.has(`ropa-${r.id}`), `falta el disfraz ${r.id}`);
  for (const e of ESCENARIOS) assert.ok(ids.has(`lugar-${e.id}`), `falta el lugar ${e.id}`);
  for (const id of ['granma-abuelo', 'granma-cocina', 'mi-personaje', 'loteria-cartas', 'loteria-versos', 'convivencia', 'biblia', 'oido', 'sistema']) assert.ok(ids.has(id), `falta ${id}`);
  const de = (id) => REGISTRO.find((c) => c.id === id);
  for (const id of ['musica-olas-rosas', 'musica-golondrina-serradell', 'musica-jarabe-tapatio']) { assert.match(de(id).origen.es, /murió en 1[89]\d\d/, `${id}: con la fecha de muerte del autor`); assert.match(de(id).autoria.es, /sin grabaciones/, `${id}: sin grabaciones de terceros`); }
  for (const id of ['musica-olas-rosas', 'musica-golondrina-serradell']) assert.match(de(id).estatus.es, /Dominio público/);
  // El registro no afirma más que el documento de derechos: el Jarabe es tradicional, de autoría discutida, y está pendiente de revisión legal.
  const jarabe = de('musica-jarabe-tapatio').estatus; assert.ok(!/Dominio público/.test(jarabe.es) && /discutida/.test(jarabe.es) && /primer tramo/.test(jarabe.es) && /revisión legal/.test(jarabe.es) && /disputed/.test(jarabe.en) && /[Ll]egal review/.test(jarabe.en), jarabe.es);
  assert.match(lee('docs/DERECHOS-Y-LICENCIAS.md'), /La autoría de la forma actual del jarabe es discutida/, 'el documento de derechos dice lo mismo');
  // Los titulares del Oído son los que constan en assets/oido/LICENCIAS.md, todos.
  const titulares = [...lee('assets/oido/LICENCIAS.md').matchAll(/^\| `[^`]+` \|[^|]*\| ([^|]*) \|/gm)].flatMap((m) => m[1].replace(/\([^)]*\)/g, '').split(/;|Vosk:/)).map((x) => x.trim()).filter(Boolean);
  assert.ok(titulares.length >= 3, `titulares en LICENCIAS.md: ${titulares}`);
  for (const t of new Set(titulares)) for (const k of ['es', 'en']) assert.ok(de('oido').autoria[k].includes(t), `el registro no nombra a ${t} (${k})`);
  assert.match(de('biblia').estatus.es, /Reino Unido/); assert.match(de('biblia').estatus.es, /marca/); assert.match(de('biblia').estatus.en, /trademark/);
  assert.match(de('sistema').origen.es, /no incluye ni reparte ninguna tipografía/);
  assert.match(de('ropa-quijote').origen.es, /Cervantes/); assert.match(de('ropa-quijote').estatus.es, /dominio público/);
  assert.match(de('ropa-sancho').origen.es, /Cervantes \(1605\)/); assert.match(de('ropa-sancho').estatus.es, /dominio público/);
  assert.match(de('ropa-catrina').origen.es, /Posada \(murió en 1913\)/); assert.match(de('ropa-catrina').estatus.es, /no copia ningún mural/);
  assert.ok(NOTAS.some((n) => /no usa la Bandera ni el Escudo/.test(n.es) && /flag/.test(n.en)));
});
test('créditos: CREDITS.md está al día y el perfil muestra el registro', () => {
  assert.equal(lee('CREDITS.md'), creditosMd(), 'corre npm run build (o node scripts/creditos.mjs)');
  for (const c of REGISTRO) assert.ok(lee('CREDITS.md').includes(c.titulo.es.replace(/\|/g, '\\|')), c.id);
  const perfil = lee('js/vistas/perfil.js'); assert.match(perfil, /REGISTRO\.filter\(\(c\) => c\.grupo === g\.id\)/); assert.match(perfil, /NOTAS\.map/);
  assert.match(lee('scripts/build.mjs'), /escribirCreditos\(RAIZ\)/, 'el build lo regenera');
});

// ---------- símbolos patrios ----------
test('el buscador de palabras cuenta acentos y eñes como letras', () => {
  assert.ok(pal('[áa]guilas?').test('un águila real') && pal('[áa]guilas?').test('Águilas') && !pal('[áa]guilas?').test('aguilar'));
  assert.ok(pal('apost+').test('apostó todo') && pal('pesos?').test('cinco pesos.') && !pal('pesos?').test('el pesote') && !pal('war').test('toward') && !pal('bet').test('Beto'));
});
test('símbolos patrios: ni la Bandera ni el Escudo en dibujos, textos de juego o estilos', () => {
  // Dibujos: todo lo que pinta SVG (código y archivos). El escudo es un águila sobre un nopal con una serpiente: ninguna de las tres figuras se dibuja junto a otra.
  const dibujos = [...lista('js', /\.js$/), ...lista('assets/animaciones', /\.(js|css)$/), ...lista('assets/personajes', /\.svg$/), ...lista('assets/logo', /\.svg$/), ...lista('assets/iconos', /\.svg$/), ...lista('css', /\.css$/), 'scripts/gen-personajes.mjs', 'scripts/gen-logo.mjs'];
  const PATRIO = /escudo\s+nacional|bandera\s+(nacional|de\s+m[eé]xico|mexicana)|himno\s+nacional|coat\s+of\s+arms\s+of\s+mexico|mexican\s+flag/i;
  for (const f of dibujos) {
    const c = lee(f).replace(/no usa la Bandera ni el Escudo de México|does not use the flag or the coat of arms of Mexico/g, '');
    assert.ok(!PATRIO.test(c), `${f}: ${c.match(PATRIO)?.[0]}`);
    if (!/<svg|<path|<g[ >]|viewBox/.test(c) && !/\.(svg|css)$/.test(f)) continue;      // lo que sigue es solo para lo que dibuja (en el código, «banderas» también son interruptores)
    const figuras = ['[áa]guilas?|eagles?', 'serpientes?|snakes?|v[ií]boras?', 'nopal|nopales|cactus'].filter((p) => pal(p).test(c));
    assert.ok(figuras.length < 2, `${f}: junta figuras del escudo (${figuras.join(' + ')})`);
    assert.ok(!pal('banderas?').test(c) && !/(national|mexican)\s+flag|flag\s+of\s+mexico/i.test(c), `${f}: dibuja o menciona una bandera`);
  }
  // Los textos de convivencia (y los juegos que vengan) tampoco los nombran.
  for (const t of textos) assert.ok(!PATRIO.test(t.es + ' ' + t.en) && !pal('banderas?|escudos?|himnos?|flags?|anthems?').test(t.es + ' ' + t.en), t.ruta);
  // El tricolor solo como adorno: el confeti de fiesta usa los tres colores sueltos, sin franjas ni emblema.
  assert.match(lee('assets/animaciones/fiesta.js'), /TRICOLOR/);
});
