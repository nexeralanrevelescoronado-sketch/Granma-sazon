// Fiesta con mariachi: música propia generada (sin grabaciones), instrumentos, bailes populares y su movimiento.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TONADAS, armar, hz, unidadesPorCompas } from '../js/musica.js';
import { INSTRUMENTOS, svgPersonaje } from '../js/mipersonaje.js';
const leer = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('música: tonadas propias, bien medidas, que se repiten en vuelta y sin archivos de audio', () => {
  assert.equal(hz('A4'), 440); assert.equal(hz('A3'), 220);
  for (const b of ['jarabe', 'polka', 'vals', 'zapateado']) assert.ok(TONADAS.some((t) => t.baile === b && t.propia), `falta música propia para ${b}`);
  const antiguas = TONADAS.filter((t) => t.de); assert.deepEqual(antiguas.map((t) => t.id), ['olas-rosas', 'golondrina-serradell', 'jarabe-tapatio']);
  assert.ok(antiguas.every((t) => !t.propia && !t.baile && /murió en (18|19)\d\d/.test(t.de.es) && /died in (18|19)\d\d/.test(t.de.en) && +/murió en (\d{4})/.exec(t.de.es)[1] < 1926), 'solo autores muertos antes de 1926, con su año a la vista');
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
  assert.ok(!/cielito lindo|mexico lindo|guadalajara|son de la negra|sinaloense|la bamba/i.test(fuente + leer('js/vistas/fiesta.js')), 'nada de canciones con derechos');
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
  assert.deepEqual(ESCENARIOS.map((e) => e.id), ['salon', 'plaza', 'feria']); for (const e of ESCENARIOS) assert.ok(e.es && e.en && e.pide.es && e.pide.en);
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
