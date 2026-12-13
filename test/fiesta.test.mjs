// Fiesta con mariachi: música propia generada (sin grabaciones), instrumentos, bailes populares y su movimiento.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TONADAS, armar, hz, unidadesPorCompas } from '../js/musica.js';
import { INSTRUMENTOS, svgPersonaje } from '../js/mipersonaje.js';
const leer = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('música: tonadas propias, bien medidas, que se repiten en vuelta y sin archivos de audio', () => {
  assert.equal(hz('A4'), 440); assert.equal(hz('A3'), 220);
  for (const b of ['jarabe', 'polka', 'vals', 'zapateado']) assert.ok(TONADAS.some((t) => t.baile === b && t.propia), `falta música propia para ${b}`);
  const antiguas = TONADAS.filter((t) => t.de); assert.deepEqual(antiguas.map((t) => t.id), ['olas-rosas', 'golondrina-serradell', 'jarabe-tapatio', 'cucaracha', 'bamba', 'entertainer', 'cancan', 'montana', 'skip-lou']);
  const conAutor = antiguas.filter((t) => !t.tradicional), tradicionales = antiguas.filter((t) => t.tradicional);
  assert.ok(conAutor.every((t) => !t.propia && !t.baile && /murió en (18|19)\d\d/.test(t.de.es) && /died in (18|19)\d\d/.test(t.de.en) && +/murió en (\d{4})/.exec(t.de.es)[1] < 1926), 'solo autores muertos antes de 1926, con su año a la vista');
  assert.ok(tradicionales.length && tradicionales.every((t) => !t.propia && !t.baile && /tradicional/.test(t.de.es) && /sin autor conocido/.test(t.de.es) && /no known author/.test(t.de.en) && /arreglo es de Granma Sazón/.test(t.de.es) && /^Dominio público: .*sin autor conocido/.test(t.estatus.es)), 'la música tradicional dice que no tiene autor conocido y que el arreglo es propio');
  for (const t of TONADAS) {
    const { sonidos, vuelta, compases } = armar(t);
    assert.ok(compases === 8 || compases === 16, t.id); assert.ok(vuelta > 4 && vuelta < 30, `${t.id}: vuelta de ${vuelta} s`);
    for (const s of sonidos) { assert.ok(s.f >= 60 && s.f <= 2200 && s.d > 0 && s.t >= 0 && s.t < vuelta, `${t.id}: sonido raro ${JSON.stringify(s)}`); }
    for (const voz of [t.voz, 'bajo', 'acorde']) assert.ok(sonidos.some((s) => s.voz === voz), `${t.id}: falta ${voz}`);
    assert.ok(t.es && t.en && t.pulso > 0.2 && t.pulso <= 0.8);
    assert.ok(t.propia || (t.de && /\d{4}/.test(t.de.es)), `${t.id}: o es propia o dice de quién es y de cuándo`);
  }
  assert.throws(() => armar({ ...TONADAS[0], bajo: 'G2:3' }), /mide/);
  const fuente = leer('js/musica.js');
  assert.ok(!/\.mp3|\.ogg|\.wav|\.m4a|new Audio\(|<audio/.test(fuente), 'la música no usa grabaciones');
  assert.ok(!/cielito lindo|mexico lindo|guadalajara|son de la negra|sinaloense|adelita|valens/i.test(fuente + leer('js/vistas/fiesta.js')), 'nada de canciones con derechos');
  // La Bamba sí entra, pero solo como son jarocho tradicional (melodía cantada, arreglo propio): no el arreglo de 1958, que tiene derechos.
  // Canciones movidas para manejar (dic 2026): Joplin (murió en 1917) y Offenbach (1880) por autor; las otras dos, tradicionales de Estados Unidos.
  assert.match(TONADAS.find((t) => t.id === 'entertainer').de.es, /Scott Joplin \(1902; murió en 1917\)/);
  assert.match(TONADAS.find((t) => t.id === 'cancan').de.es, /Jacques Offenbach \(1858; murió en 1880\)/);
  for (const id of ['montana', 'skip-lou']) assert.ok(TONADAS.find((t) => t.id === id).tradicional, `${id}: tradicional`);
  assert.ok(!/infiern|underworld/i.test(fuente), 'el crédito del can-can no usa palabras feas');
  const bamba = TONADAS.find((t) => t.id === 'bamba'); assert.ok(bamba.tradicional && /no el de la versión de 1958/.test(bamba.estatus.es), 'La Bamba: solo la tradicional, sin el arreglo de 1958');
});

test('banda: guitarra, trompeta, violín y bandolón, cada uno con su postura y sus notas', () => {
  assert.deepEqual(INSTRUMENTOS.map((i) => i.id), ['guitarra', 'trompeta', 'violin', 'bandolon', 'guitarron']);
  for (const cuerpo of ['mujer', 'hombre']) for (const i of INSTRUMENTOS) {
    const svg = svgPersonaje({ ropa: 'mariachi', cuerpo }, { instrumento: i.id });
    assert.ok(svg.includes(`data-toca="${i.id}"`) && !/NaN|undefined/.test(svg), `${i.id}/${cuerpo}`);
    assert.equal((svg.match(/data-g="nota"/g) || []).length, 3, `${i.id}: notas`);
  }
  assert.ok(svgPersonaje({ ropa: 'mariachi' }).includes('data-toca="guitarra"'), 'el mariachi, sin más, toca la guitarra');
  assert.ok(!svgPersonaje({ ropa: 'blusa' }).includes('data-toca'), 'los demás trajes no tocan');
  assert.ok(svgPersonaje({ ropa: 'blusa', cuerpo: 'mujer' }).includes('data-abajo="falda"') && svgPersonaje({ ropa: 'blusa', cuerpo: 'hombre' }).includes('data-abajo="pantalon"'));
});

test('bailes: populares de México, cada uno con su movimiento; solo transform y opacity y nunca con «reducir movimiento»', () => {
  const vista = leer('js/vistas/fiesta.js'), css = leer('assets/animaciones/animaciones.css'), mov = css.slice(css.indexOf('prefers-reduced-motion:no-preference'), css.indexOf('@media (prefers-reduced-motion:reduce)'));
  const ids = [...vista.matchAll(/\{ id: '(\w+)', es: '[^']+', en: '[^']+', de:/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['jarabe', 'polka', 'vals', 'zapateado']);
  for (const id of ids) assert.ok(mov.includes(`.mp-svg.b-${id}`), `falta el movimiento del baile ${id}`);
  for (const i of INSTRUMENTOS) assert.ok(mov.includes(`[data-toca="${i.id}"]`), `falta cómo se toca ${i.id}`);
  assert.ok(!/venado|viejitos|voladores|concheros|guelaguetza|flor de pi/i.test(vista), 'danzas de pueblos indígenas: no sin permiso de las comunidades');
  assert.ok(css.indexOf('.b-jarabe') > css.indexOf('prefers-reduced-motion:no-preference') && !css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)')).includes('.b-'), 'los bailes solo con movimiento permitido');
  assert.ok(/sinMovimiento\(\)/.test(vista) && /visibilitychange/.test(vista) && /parar\(\)/.test(vista), 'avisa si no hay movimiento y calla la música al salir');
  assert.ok(leer('sw.js').includes('js/musica.js') && leer('sw.js').includes('js/vistas/fiesta.js'), 'la fiesta funciona sin internet');
});

// ── Arreglos de la revisión (dic 2026) ──
test('música: se oye (volumen y bajo para bocina de teléfono), no satura, la polka no choca y aguanta iPhone interrumpido', async () => {
  const { pico, MAESTRO } = await import('../js/musica.js'), fuente = leer('js/musica.js');
  for (const t of TONADAS) { const p = pico(t) * MAESTRO; assert.ok(p >= 0.4 && p <= 0.8, `${t.id}: pico de ${p.toFixed(2)} (ni muy bajo ni saturado)`); }
  const polka = TONADAS.find((t) => t.id === 'polka-granma'); assert.equal(polka.melodia.split('|')[5].trim(), 'D6:1 C6:1 A5:1 F5:1', 'compás 6 de la polka: solo notas de Fa');
  assert.ok(/bajo: \['sawtooth'/.test(fuente), 'bajo con armónicos');
  const gestor = leer('js/audio.js');
  assert.ok(gestor.includes("c.ctx.state !== 'running'") && (gestor.match(/createDynamicsCompressor/g) || []).length === 1 && fuente.includes('t < c.currentTime - 0.02'), 'reanuda (también en iPhone interrumpido), un solo limitador en todo el gestor y no toca lo vencido');
});
test('fiesta: guarda el baile, dice la verdad si no hay sonido y sus grupos tienen nombre', () => {
  const vista = leer('js/vistas/fiesta.js'), personaje = leer('js/vistas/personaje.js');
  assert.ok(/baile = b\.dataset\.baile; recuerda\(\);/.test(vista) && /const recuerda = \(\) => \{ S\.fiesta = [^;]+; guardar\(\); \};/.test(vista), 'el baile elegido se guarda');
  assert.ok(vista.includes('sinAudio = !tocar(tonada())') && vista.includes('data-sin-audio') && vista.includes('toca && sonido && !sinAudio'), 'sin Web Audio no se anuncia música');
  assert.ok(/role="group" aria-label=/.test(vista) && !/role="group">/.test(vista + personaje), 'todos los grupos de opciones tienen nombre');
  assert.ok(!/Con música|Sin música/.test(vista), 'el botón de música tiene un nombre fijo y aria-pressed');
  assert.ok(personaje.includes('data-estreno hidden'), 'el aviso de ropa nueva se escribe después de pintar');
});

test('melodías antiguas: se pueden escoger aparte del baile, con su crédito, y se guarda la elección', () => {
  const vista = leer('js/vistas/fiesta.js');
  assert.ok(vista.includes('data-musica') && vista.includes('data-credito') && /musica = b\.dataset\.musica; recuerda\(\);/.test(vista), 'selector de música, crédito y guardado');
  assert.ok(vista.includes('Melodía de dominio público'), 'se dice que es de dominio público');
  const olas = TONADAS.find((t) => t.id === 'olas-rosas'), g = TONADAS.find((t) => t.id === 'golondrina-serradell');
  assert.equal(armar(olas).compases, 16); assert.equal(armar(g).compases, 8);
  assert.ok(armar(g).sonidos.some((s) => s.f > 1000), 'la melodía sube hasta el Do agudo');
});

// ── Jarabe Tapatío: métrica y secciones ──
test('métrica: cada compás suma exactamente lo que dice su indicador (6/8, 3/4, 2/4, 4/4) y un compás mal medido falla antes de sonar', () => {
  assert.equal(unidadesPorCompas('6/8', '1/8'), 6); assert.equal(unidadesPorCompas('3/4', '1/8'), 6); assert.equal(unidadesPorCompas('2/4', '1/8'), 4); assert.equal(unidadesPorCompas('4/4', '1/16'), 16); assert.equal(unidadesPorCompas('3/4', '1/4'), 3);
  assert.throws(() => unidadesPorCompas('5/8', '1/4'), /entero/);
  const sec = (extra = {}) => ({ id: 'x', es: 'x', en: 'x', propia: true, pulso: 0.5, u: 3, voz: 'trompeta', secciones: [{ id: 'S', compas: '6/8', unidad: '1/8', melodia: 'C5:3 D5:3 | E5:6', bajo: 'C3:6 | C3:6', acordes: 'C C', golpes: [0], ...extra }] });
  assert.ok(armar(sec()).sonidos.length > 0);
  assert.throws(() => armar(sec({ melodia: 'C5:3 D5:2 | E5:6' })), /compás 1 de trompeta mide 5 y un 6\/8 mide 6/, 'un compás incompleto se detecta');
  assert.throws(() => armar(sec({ melodia: 'C5:3 D5:4 | E5:6' })), /mide 7/, 'un compás de más también');
  // ligadura: «~:n» alarga la nota anterior aunque esté en el compás de antes (no suena otra vez)
  const lig = armar(sec({ melodia: 'C5:3 D5:3 | ~:2 E5:4' })).sonidos.filter((s) => s.voz === 'trompeta');
  assert.equal(lig.length, 3, 'la ligadura no vuelve a tocar la nota'); assert.equal(lig[1].d, +(5 * 0.5 / 3).toFixed(4), 'el Re dura 3 + 2 unidades');
  assert.throws(() => armar(sec({ melodia: '~:3 D5:3 | E5:6' })), /ligadura «~» sin nota antes/);
  assert.throws(() => armar(sec({ melodia: 'C5:3 —:3 | ~:2 E5:4' })), /ligadura «~» sin nota antes/, 'tras un silencio no hay qué alargar');
  assert.throws(() => armar(sec({ bajo: 'C3:6 | C3:5' })), /compás 2 de bajo mide 5/, 'el bajo también se mide');
  assert.throws(() => armar(sec({ acordes: 'C' })), /mismos compases/); assert.throws(() => armar(sec({ acordes: 'C Zz' })), /acorde desconocido/); assert.throws(() => armar(sec({ golpes: [6] })), /fuera del compás/);
  // compases distintos en una misma pieza: 6/8 y luego 3/4 y 2/4, sin huecos ni solapes entre secciones
  const mixta = { ...sec(), secciones: [sec().secciones[0], { id: 'T', compas: '3/4', unidad: '1/8', melodia: 'G5:6 | A5:6', bajo: 'G2:6 | G2:6', acordes: 'G G', golpes: [2, 4] }, { id: 'D', compas: '2/4', unidad: '1/8', melodia: 'C5:4 | D5:4', bajo: 'C3:4 | C3:4', acordes: 'C C', golpes: [0, 2] }] };
  const { secciones, vuelta } = armar(mixta); assert.deepEqual(secciones.map((x) => x.compas), ['6/8', '3/4', '2/4']);
  secciones.forEach((x, i) => { if (i) assert.equal(x.inicio, secciones[i - 1].fin, 'una sección empieza justo donde acaba la anterior'); }); assert.equal(secciones.at(-1).fin, vuelta);
});
test('todas las tonadas: compases medidos, secciones contiguas, vuelta cerrada y sin notas fuera de su sección', () => {
  for (const t of TONADAS) {
    const { sonidos, vuelta, secciones } = armar(t);
    assert.equal(secciones[0].inicio, 0, t.id); secciones.forEach((x, i) => { if (i) assert.equal(x.inicio, secciones[i - 1].fin, `${t.id}: hueco o solape en ${x.id}`); }); assert.equal(secciones.at(-1).fin, vuelta, t.id);
    for (const s of sonidos) assert.ok(s.t >= 0 && s.t < vuelta && s.t + s.d <= vuelta + 0.5, `${t.id}: sonido fuera de la vuelta ${JSON.stringify(s)}`);
  }
});
test('Jarabe Tapatío: 6/8, dos secciones de 8 compases, enlazadas para repetirse sin salto, con su crédito', () => {
  const t = TONADAS.find((x) => x.id === 'jarabe-tapatio'), { secciones, compases, vuelta } = armar(t);
  assert.deepEqual(secciones.map((x) => [x.id, x.compas, x.compases]), [['A1', '6/8', 8], ['A2', '6/8', 8]]); assert.equal(compases, 16);
  assert.ok(Math.abs(vuelta - 16) < 0.01, `la vuelta dura ${vuelta} s (16 compases de 6/8 a 120 por punto de negra)`);
  for (const sec of t.secciones) { const ult = sec.melodia.split('|').at(-1).trim(); assert.ok(/C5:1 B4:1$/.test(ult), `${sec.id}: termina con la anacrusa C5 B4 que enlaza con el principio (${ult})`); }
  assert.ok(/1874/.test(t.de.es) && !t.propia && !t.baile);
  const notas = armar(t).sonidos.filter((s) => s.voz === 'trompeta'); assert.ok(notas.length >= 40 && notas.every((s) => s.f >= 180 && s.f <= 600), 'melodía entre Sol3 y Do5');
});

// ── Lugares de la fiesta ──
test('lugares: el salón ya viene y la plaza se gana con 3 loterías; lo ganado se queda; un estado dañado no rompe', async () => {
  const { ESCENARIOS, lugaresGanados, actualizarLugares, lugarValido, avanceEscenario, fondo } = await import('../js/escenarios.js');
  assert.deepEqual(ESCENARIOS.map((e) => e.id), ['salon', 'plaza', 'feria', 'patio']); for (const e of ESCENARIOS) assert.ok(e.es && e.en && e.pide.es && e.pide.en);
  assert.deepEqual(lugaresGanados({}), ['salon']); assert.deepEqual(lugaresGanados({ loteria: { ganadas: 2 } }), ['salon']); assert.deepEqual(avanceEscenario(ESCENARIOS[1], { loteria: { ganadas: 2 } }), [2, 3]);
  const S = { loteria: { ganadas: 3 }, fiesta: { baile: 'vals', escenario: 'plaza' } };
  assert.deepEqual(actualizarLugares(S), ['plaza']); assert.deepEqual(actualizarLugares(S), [], 'solo avisa una vez'); assert.equal(S.fiesta.baile, 'vals', 'no pisa lo demás'); assert.equal(lugarValido(S), 'plaza');
  S.loteria.ganadas = 0; assert.ok(lugaresGanados(S).includes('plaza'), 'lo ganado se queda');
  assert.equal(lugarValido({ fiesta: { escenario: 'plaza' } }), 'salon', 'sin ganarla no se puede poner'); assert.equal(lugarValido({ fiesta: { escenario: 'luna' } }), 'salon');
  for (const raro of ['x', 5, ['a'], null]) { const R = { fiesta: raro }; assert.deepEqual(actualizarLugares(R), []); assert.deepEqual(R.fiesta.lugares, ['salon']); }
  const plaza = fondo('plaza'); assert.ok(plaza.includes('fiesta-plaza') && !/NaN|undefined/.test(plaza) && (plaza.match(/class="foco/g) || []).length >= 20 && fondo('salon').includes('fiesta-picado'));
  assert.ok(!/<image|href=|url\(http/.test(plaza), 'dibujo propio, sin imágenes de fuera');
});
test('lugares: la pantalla los ofrece, guarda sin pisar baile ni música, y las luces solo parpadean con música y movimiento permitido', () => {
  const vista = leer('js/vistas/fiesta.js'), css = leer('assets/animaciones/animaciones.css'), mov = css.slice(css.indexOf('prefers-reduced-motion:no-preference'), css.indexOf('@media (prefers-reduced-motion:reduce)'));
  assert.ok(vista.includes('data-escenario') && vista.includes('data-lugar-nuevo') && /S\.fiesta = \{ \.\.\.S\.fiesta, baile, musica, escenario \}/.test(vista));
  assert.ok(!/S\.fiesta = \{ baile/.test(vista), 'ningún guardado pisa los lugares ganados');
  assert.ok(mov.includes('.fiesta.tocando .foco') && /@keyframes mp-foco\{from\{opacity:1\}to\{opacity:\.45\}\}/.test(mov) && !css.slice(css.indexOf('@media (prefers-reduced-motion:reduce)')).includes('.foco'));
  assert.ok(leer('sw.js').includes('js/escenarios.js'), 'los lugares funcionan sin internet');
});

test('guitarrón: llega a la banda con la primera lotería ganada, se queda y se avisa una sola vez', async () => {
  const { GUITARRON, hayGuitarron, actualizarMusicos } = await import('../js/escenarios.js');
  assert.equal(GUITARRON.logro.n, 1); assert.equal(hayGuitarron({}), false); assert.equal(hayGuitarron({ loteria: { ganadas: 1 } }), true);
  const S = { loteria: { ganadas: 1 }, fiesta: { baile: 'polka', lugares: ['salon'] } };
  assert.deepEqual(actualizarMusicos(S), ['guitarron']); assert.deepEqual(actualizarMusicos(S), []); assert.equal(S.fiesta.baile, 'polka'); assert.deepEqual(S.fiesta.lugares, ['salon']);
  S.loteria.ganadas = 0; assert.equal(hayGuitarron(S), true, 'lo ganado se queda');
  for (const raro of ['x', 3, null]) { const R = { fiesta: raro }; assert.deepEqual(actualizarMusicos(R), []); assert.deepEqual(R.fiesta.musicos, []); }
  const svg = svgPersonaje({ ropa: 'mariachi' }, { instrumento: 'guitarron' }); assert.ok(svg.includes('data-toca="guitarron"') && !/NaN|undefined/.test(svg));
  const vista = leer('js/vistas/fiesta.js'); assert.ok(vista.includes('data-falta-guitarron') && vista.includes("fiesta-banda${quinto ? ' cinco' : ''}"));
});

test('feria: se gana con 5 loterías, es dibujo propio y su rueda gira solo con música y movimiento permitido (las cabinas al revés para quedar derechas)', async () => {
  const { ESCENARIOS, lugaresGanados, actualizarLugares, avanceEscenario, fondo } = await import('../js/escenarios.js'), e = ESCENARIOS.find((x) => x.id === 'feria');
  assert.ok(e && e.logro.n === 5 && e.es && e.en && e.pide.es.includes('5') && e.pide.en.includes('5'));
  assert.deepEqual(lugaresGanados({ loteria: { ganadas: 4 } }), ['salon', 'plaza']); assert.deepEqual(lugaresGanados({ loteria: { ganadas: 5 } }), ['salon', 'plaza', 'feria']); assert.deepEqual(avanceEscenario(e, { loteria: { ganadas: 2 } }), [2, 5]);
  const S = { loteria: { ganadas: 5 } }; assert.deepEqual(actualizarLugares(S), ['plaza', 'feria']); assert.deepEqual(actualizarLugares(S), []);
  const svg = fondo('feria'); assert.ok(svg.includes('fiesta-feria') && !/NaN|undefined|--\d/.test(svg) && !/<image|href=|url\(http/.test(svg), 'dibujo propio, sin números mal escritos');
  assert.equal((svg.match(/class="cabina"/g) || []).length, 8, 'ocho cabinas'); assert.equal((svg.match(/class="rueda"/g) || []).length, 1); assert.ok((svg.match(/class="foco/g) || []).length >= 10, 'foquitos');
  const css = leer('assets/animaciones/animaciones.css'), ini = css.indexOf('prefers-reduced-motion:no-preference'), fin = css.indexOf('@media (prefers-reduced-motion:reduce)');
  const i = css.indexOf('.fiesta.tocando .rueda'); assert.ok(i > ini && i < fin, 'la rueda solo gira con movimiento permitido'); assert.ok(css.includes('@keyframes mp-rueda{to{transform:rotate(360deg)}}') && css.includes('@keyframes mp-cabina{to{transform:rotate(-360deg)}}'), 'cabina = rueda al revés');
  assert.ok(/\.fiesta\.tocando \.rueda\{[^}]*linear infinite/.test(css), 'movimiento constante: linear'); assert.ok(!css.slice(fin).includes('.rueda'));
});

test('patio de Granma: se gana con 2 recetas terminadas, se queda, es dibujo propio y solo se mueve con música y movimiento permitido', async () => {
  const { ESCENARIOS, lugaresGanados, actualizarLugares, avanceEscenario, lugarValido, fondo } = await import('../js/escenarios.js'), e = ESCENARIOS.find((x) => x.id === 'patio');
  assert.ok(e && e.logro.tipo === 'recetas' && e.logro.n === 2 && e.es && e.en && e.pide.es.includes('2') && e.pide.en.includes('2'));
  const hechas = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['r' + i, { hecha: true }]));
  assert.deepEqual(avanceEscenario(e, {}), [0, 2]); assert.deepEqual(avanceEscenario(e, { recetas: { ...hechas(1), x: { vista: true }, y: null } }), [1, 2], 'solo cuentan las terminadas'); assert.deepEqual(avanceEscenario(e, { recetas: hechas(7) }), [2, 2]);
  assert.deepEqual(lugaresGanados({ recetas: hechas(1) }), ['salon']); assert.deepEqual(lugaresGanados({ recetas: hechas(2) }), ['salon', 'patio']);
  assert.deepEqual(lugaresGanados({ recetas: hechas(2), loteria: { ganadas: 5 } }), ['salon', 'plaza', 'feria', 'patio'], 'no depende de las loterías ni las estorba');
  for (const raro of ['x', 5, null, ['a'], true]) assert.deepEqual(avanceEscenario(e, { recetas: raro }), [0, 2], 'un estado dañado no rompe');
  const S = { recetas: hechas(2), fiesta: { baile: 'polka', musica: 'olas-rosas', escenario: 'patio' } };
  assert.deepEqual(actualizarLugares(S), ['patio']); assert.deepEqual(actualizarLugares(S), [], 'solo avisa una vez'); assert.equal(S.fiesta.baile, 'polka'); assert.equal(S.fiesta.musica, 'olas-rosas'); assert.equal(lugarValido(S), 'patio');
  S.recetas = {}; assert.ok(lugaresGanados(S).includes('patio'), 'lo ganado se queda'); assert.equal(lugarValido({ fiesta: { escenario: 'patio' } }), 'salon', 'sin ganarlo no se puede poner');
  const svg = fondo('patio'); assert.ok(svg.includes('class="fiesta-patio"') && svg.includes('viewBox="0 0 360 330"') && !/NaN|undefined|Infinity|--\d/.test(svg) && !/<image|href=|url\(http|<text/.test(svg), 'dibujo propio, sin imágenes de fuera, sin letreros y sin números mal escritos');
  assert.equal((svg.match(/class="prenda p\d"/g) || []).length, 5, 'cinco prendas en el tendedero'); assert.equal((svg.match(/class="copa"/g) || []).length, 1, 'una copa de limonero'); assert.equal((svg.match(/class="humo h\d"/g) || []).length, 3, 'tres volutas de humo'); assert.equal((svg.match(/class="maceta"/g) || []).length, 4);
  assert.equal((svg.match(/<svg/g) || []).length, 1); assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length, 'los grupos abren y cierran parejo');
  for (const id of ['pt-cielo', 'pt-barda', 'pt-piso']) assert.ok(svg.includes(`id="${id}"`) && svg.includes(`url(#${id})`), `degradado ${id} propio (no choca con los de la plaza ni la feria)`);
  for (const [, o] of svg.matchAll(/class="humo h\d"[^>]*opacity="([^"]+)"/g)) assert.ok(+o >= 0.4, 'quieto, el humo se ve');
  // lo de enfrente no se encima con la banda: las macetas y el anafre se apoyan en y = 328 (el dibujo mide 330) y el humo sale del comal del frente, de y = 262 para abajo
  for (const x of [34, 68, 292, 336]) assert.ok(svg.includes(`<g class="maceta" transform="translate(${x} 328)">`), `algo del frente en x = ${x}`);
  for (const [, x, y] of svg.matchAll(/class="humo h\d" d="M(\d+) (\d+)q/g)) assert.ok(+x >= 325 && +x <= 350 && +y - 14 >= 262 && +y <= 292, `voluta en (${x}, ${y}): sobre el comal del frente`);
  // la ropa del centro del tendedero es la corta (calcetines y paliacate), para no encimarse con los sombreros grandes
  const orden = [...svg.matchAll(/<g class="prenda p\d">(.{0,240})/g)].map(([, d]) => (d.startsWith('<g><rect') ? 'sarape' : d.includes('M-11 0h22') ? 'blusa' : d.includes('translate(-6 0)') ? 'calcetines' : d.includes('width="19" height="18"') ? 'paliacate' : d.includes('M-6 0h12l1 8h6') ? 'delantal' : '?'));
  assert.deepEqual(orden, ['blusa', 'sarape', 'calcetines', 'paliacate', 'delantal']);
  const css = leer('assets/animaciones/animaciones.css'), ini = css.indexOf('prefers-reduced-motion:no-preference'), fin = css.indexOf('@media (prefers-reduced-motion:reduce)'), mov = css.slice(ini, fin);
  for (const sel of ['.prenda', '.copa', '.humo']) {
    const usos = [...css.matchAll(new RegExp(`\\${sel}(?![a-z-])`, 'g'))]; assert.ok(usos.length >= 1, `${sel} tiene su movimiento`);
    for (const u of usos) { assert.ok(u.index > ini && u.index < fin, `${sel}: solo dentro de «movimiento permitido»`); assert.equal(css.slice(u.index - 16, u.index), '.fiesta.tocando ', `${sel}: solo se mueve mientras suena la música`); }
  }
  assert.ok(css.includes('@keyframes mp-prenda{from{transform:rotate(-3deg)}to{transform:rotate(3deg)}}') && css.includes('@keyframes mp-copa{from{transform:rotate(-1.2deg)}to{transform:rotate(1.2deg)}}'), 'vaivén corto y parejo');
  const humo = /@keyframes mp-humo\{(.*?\})\}/.exec(css)[1]; assert.ok(/0%\{opacity:0;transform:translateY\(6px\)\}/.test(humo) && /100%\{opacity:0;transform:translateY\(-8px\)\}/.test(humo), 'el humo sube y se deshace');
  const patio = css.slice(css.indexOf('El patio de Granma'), css.indexOf('@keyframes mp-humo')); assert.ok(!patio.includes('var(--t'), 'el aire del patio no depende del tempo: cambiar de tonada no hace brincar nada');
  assert.ok(/\.prenda\{[^}]*animation:mp-prenda 2s ease-in-out -1s infinite alternate/.test(css) && /\.copa\{[^}]*animation:mp-copa 4\.2s ease-in-out -2\.1s infinite alternate/.test(css), 'el vaivén arranca en el centro (retraso de media vuelta)');
  for (const k of ['mp-prenda', 'mp-copa', 'mp-humo']) { const cuerpo = new RegExp(`@keyframes ${k}\\{(.*?\\})\\}`).exec(css)[1]; for (const [, prop] of cuerpo.matchAll(/([a-z-]+):/g)) assert.ok(['transform', 'opacity'].includes(prop), `${k}: solo transform y opacity (no ${prop})`); }
  assert.ok(/\.fiesta\.tocando \.humo\{[^}]*mp-humo 3\.6s linear [^};]*infinite\}/.test(css) && /\.fiesta\.tocando \.prenda\{[^}]*ease-in-out [^};]*infinite alternate\}/.test(css) && /\.fiesta\.tocando \.prenda\{[^}]*transform-origin:50% 0/.test(css), 'la ropa cuelga de su pinza; el humo sube parejo');
  const app = leer('css/app.css'); assert.ok(app.includes('.fiesta-patio') && app.includes('[data-escenario="patio"]'), 'el dibujo cubre el escenario');
});

test('canción del patio: propia, bien medida, llega con el patio y solo se ofrece cuando ya se ganó', async () => {
  const { pico, MAESTRO, CREDITOS } = await import('../js/musica.js'), { ESCENARIOS } = await import('../js/escenarios.js'), t = TONADAS.find((x) => x.id === 'patio-granma');
  assert.ok(t && t.propia && t.lugar === 'patio' && !t.de && !t.baile && t.es && t.en && t.compas === '4/4');
  assert.ok(ESCENARIOS.some((e) => e.id === t.lugar), 'su lugar existe'); for (const x of TONADAS.filter((y) => y.lugar)) assert.ok(x.propia && ESCENARIOS.some((e) => e.id === x.lugar && e.logro.tipo !== 'inicio'), `${x.id}: toda canción de lugar es propia y de un lugar que se gana`);
  const { compases, vuelta, sonidos } = armar(t); assert.equal(compases, 8); assert.equal(vuelta, 16); assert.ok(sonidos.some((s) => s.voz === 'arpa') && sonidos.some((s) => s.voz === 'bajo') && sonidos.some((s) => s.voz === 'acorde'));
  const p = pico(t) * MAESTRO; assert.ok(p >= 0.4 && p <= 0.8, `pico de ${p.toFixed(2)}`);
  for (const b of ['jarabe', 'polka', 'vals', 'zapateado']) assert.equal(TONADAS.filter((x) => x.baile === b).length, 1, `la música de ${b} sigue siendo una sola`);
  const c = CREDITOS.find((x) => x.id === 'patio-granma'); assert.ok(/original/i.test(c.origen.es) && /no paga regalías/.test(c.estatus.es), 'su crédito dice que es propia');
  const { tonadasAparte, musicaValida } = await import('../js/musica.js'), antiguas = ['olas-rosas', 'golondrina-serradell', 'jarabe-tapatio', 'cucaracha', 'bamba', 'entertainer', 'cancan', 'montana', 'skip-lou'];
  assert.deepEqual(tonadasAparte(['salon']).map((x) => x.id), antiguas, 'sin el patio no se ofrece su canción'); assert.deepEqual(tonadasAparte(['salon', 'plaza', 'feria']).map((x) => x.id), antiguas);
  assert.deepEqual(tonadasAparte(['salon', 'patio']).map((x) => x.id), ['patio-granma', ...antiguas], 'con el patio ganado, sí');
  for (const raro of [undefined, null, 'patio', 7, {}]) assert.deepEqual(tonadasAparte(raro).map((x) => x.id), antiguas, 'una lista dañada no la regala ni rompe');
  assert.equal(musicaValida('patio-granma', ['salon']), '', 'guardada sin haberlo ganado: vuelve a la de Granma'); assert.equal(musicaValida('patio-granma', ['salon', 'patio']), 'patio-granma'); assert.equal(musicaValida('olas-rosas', []), 'olas-rosas');
  for (const raro of [undefined, null, '', 'jarabe-granma', 'no-existe', 5]) assert.equal(musicaValida(raro, ['salon', 'patio']), '', 'solo vale lo que se escoge aparte');
  const vista = leer('js/vistas/fiesta.js'); assert.ok(vista.includes('tonadasAparte([...ganados])') && vista.includes('musicaValida(S.fiesta?.musica, [...ganados])') && vista.includes('${aparte.map((t) =>'), 'la pantalla usa esas dos funciones');
});
