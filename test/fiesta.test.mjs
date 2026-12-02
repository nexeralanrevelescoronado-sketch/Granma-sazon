// Fiesta con mariachi: música propia generada (sin grabaciones), instrumentos, bailes populares y su movimiento.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TONADAS, armar, hz } from '../js/musica.js';
import { INSTRUMENTOS, svgPersonaje } from '../js/mipersonaje.js';
const leer = (f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('música: tonadas propias, bien medidas, que se repiten en vuelta y sin archivos de audio', () => {
  assert.equal(hz('A4'), 440); assert.equal(hz('A3'), 220);
  for (const b of ['jarabe', 'polka', 'vals', 'zapateado']) assert.ok(TONADAS.some((t) => t.baile === b && t.propia), `falta música propia para ${b}`);
  const antiguas = TONADAS.filter((t) => t.de); assert.deepEqual(antiguas.map((t) => t.id), ['olas-rosas', 'golondrina-serradell']);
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
  assert.deepEqual(INSTRUMENTOS.map((i) => i.id), ['guitarra', 'trompeta', 'violin', 'bandolon']);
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
  assert.ok(/S\.fiesta = \{ baile, musica \}; guardar\(\);/.test(vista), 'el baile elegido se guarda');
  assert.ok(vista.includes('sinAudio = !tocar(tonada())') && vista.includes('data-sin-audio') && vista.includes('toca && sonido && !sinAudio'), 'sin Web Audio no se anuncia música');
  assert.ok(/role="group" aria-label=/.test(vista) && !/role="group">/.test(vista + personaje), 'todos los grupos de opciones tienen nombre');
  assert.ok(!/Con música|Sin música/.test(vista), 'el botón de música tiene un nombre fijo y aria-pressed');
  assert.ok(personaje.includes('data-estreno hidden'), 'el aviso de ropa nueva se escribe después de pintar');
});

test('melodías antiguas: se pueden escoger aparte del baile, con su crédito, y se guarda la elección', () => {
  const vista = leer('js/vistas/fiesta.js');
  assert.ok(vista.includes('data-musica') && vista.includes('data-credito') && /S\.fiesta = \{ baile, musica \}; guardar\(\)/.test(vista), 'selector de música, crédito y guardado');
  assert.ok(vista.includes('Melodía de dominio público'), 'se dice que es de dominio público');
  const olas = TONADAS.find((t) => t.id === 'olas-rosas'), g = TONADAS.find((t) => t.id === 'golondrina-serradell');
  assert.equal(armar(olas).compases, 16); assert.equal(armar(g).compases, 8);
  assert.ok(armar(g).sonidos.some((s) => s.f > 1000), 'la melodía sube hasta el Do agudo');
});
