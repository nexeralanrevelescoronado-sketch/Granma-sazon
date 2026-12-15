// Parte Q: la hora del día y el clima en Manejar (SPEC-manejo-hora-clima). Lógica pura de clima.js y las lámparas de los mundos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HORAS, CLIMAS, horaOk, climaOk, horaDe, nocheDe, ambienteManejo, fraseClima, crearGotas, moverGotas } from '../js/manejo/clima.js';
import { ambienteDe } from '../js/camino/mundo.js';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';

const luma = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;
const saturacion = (c) => Math.max(...c) - Math.min(...c);

test('catálogo: cuatro horas y dos climas, con nombre en los dos idiomas; lo desconocido cae en «como afuera» y «despejado»', () => {
  assert.deepEqual(HORAS.map((h) => h.id), ['auto', 'manana', 'atardecer', 'noche']);
  assert.deepEqual(CLIMAS.map((c) => c.id), ['despejado', 'lluvia']);
  for (const x of [...HORAS, ...CLIMAS]) assert.ok(x.nombre.es && x.nombre.en && x.icono, x.id);
  assert.equal(horaOk('xyz'), 'auto'); assert.equal(horaOk(undefined), 'auto'); assert.equal(horaOk('noche'), 'noche');
  assert.equal(climaOk('nieve'), 'despejado'); assert.equal(climaOk(null), 'despejado'); assert.equal(climaOk('lluvia'), 'lluvia');
});

test('horaDe: las horas fijas no dependen del reloj; «como afuera» lee el reloj del teléfono las 24 horas', () => {
  const noche = new Date(2026, 11, 13, 23, 30), dia = new Date(2026, 11, 13, 10, 15);
  assert.equal(horaDe('manana', noche), 9.5);
  assert.equal(horaDe('noche', dia), 22.5);
  assert.equal(horaDe('atardecer', dia), 18.9);
  assert.equal(horaDe('auto', noche), 23.5);
  assert.equal(horaDe('auto', dia), 10.25);
  assert.ok(Number.isFinite(horaDe('auto')) && horaDe('auto') >= 0 && horaDe('auto') < 24);
  assert.ok(Number.isFinite(horaDe('auto', new Date('no es fecha'))), 'una fecha mala no rompe nada');
});

test('nocheDe: 0 de día, 1 de noche, en medio al atardecer y al amanecer', () => {
  assert.equal(nocheDe(12), 0); assert.equal(nocheDe(9.5), 0); assert.equal(nocheDe(16), 0);
  assert.equal(nocheDe(22.5), 1); assert.equal(nocheDe(2), 1); assert.equal(nocheDe(0), 1);
  const tarde = nocheDe(18.9);
  assert.ok(tarde > 0.05 && tarde < 0.5, `al atardecer empiezan a prenderse (${tarde})`);
  const amanecer = nocheDe(6.3);
  assert.ok(amanecer > 0 && amanecer < 1, `al amanecer se van apagando (${amanecer})`);
  assert.equal(nocheDe(46.5), 1, 'da la vuelta a las 24 horas');
  assert.equal(nocheDe(NaN), 0, 'sin hora, de día');
});

test('ambienteManejo: de noche más oscuro que de día pero con luz de luna; con lluvia gris, sin sol fuerte y con menos vista', () => {
  const dia = ambienteManejo(12, 'despejado'), noche = ambienteManejo(22.5, 'despejado');
  assert.equal(dia.noche, 0); assert.equal(noche.noche, 1);
  assert.ok(luma(noche.cielo.arriba) < luma(dia.cielo.arriba) * 0.5, 'el cielo de noche es oscuro');
  assert.ok(luma(noche.luz.ambiente) > luma(ambienteDe(22.5).luz.ambiente), 'la luna sube la luz para que se pueda manejar');
  assert.ok(luma(noche.luz.ambiente) < luma(dia.luz.ambiente), 'pero sigue siendo de noche');
  assert.equal(dia.nieblaK, 1);
  const lluvia = ambienteManejo(12, 'lluvia');
  assert.ok(lluvia.lluvia && lluvia.nieblaK < 1, 'con lluvia se ve menos lejos');
  assert.ok(saturacion(lluvia.cielo.arriba) < saturacion(dia.cielo.arriba) * 0.5, 'el cielo de lluvia es gris');
  assert.ok(luma(lluvia.luz.color) < luma(dia.luz.color) * 0.7, 'el sol casi no pega');
  for (const a of [dia, noche, lluvia, ambienteManejo(18.9, 'lluvia')]) {
    for (const c of [a.cielo.arriba, a.cielo.horizonte, a.luz.color, a.luz.ambiente, a.luz.suelo, a.niebla.color]) {
      assert.equal(c.length, 3); for (const v of c) assert.ok(Number.isFinite(v) && v >= 0 && v <= 1.2, `color válido ${c}`);
    }
    assert.ok(a.luz.dir[1] > 0, 'la luz nunca viene de abajo');
  }
});

test('fraseClima: Granma comenta la noche, el atardecer y la lluvia con cariño, en los dos idiomas; de día despejado no dice nada', () => {
  assert.equal(fraseClima(12, 'despejado'), null);
  assert.equal(fraseClima(9.5, 'despejado'), null);
  const casos = [[22.5, 'despejado', /metió el sol/], [18.9, 'despejado', /metiendo el sol/], [12, 'lluvia', /lloviendo/], [22.5, 'lluvia', /lloviendo y ya es de noche/]];
  const vistos = new Set();
  for (const [h, c, re] of casos) {
    const f = fraseClima(h, c);
    assert.ok(f && re.test(f.es), `${h} ${c}: ${f && f.es}`);
    assert.ok(/\bmijo\b/.test(f.es) && /\bmijo\b/.test(f.en), 'le dice «mijo» (la app lo cambia a «mija» si así lo eligió)');
    assert.ok(f.en.length > 20 && !/[áéíóúñ¿¡]/.test(f.en), 'en inglés de verdad');
    assert.doesNotMatch(`${f.es} ${f.en}`, /muerte|peligro|accidente|choca|culpa|regañ|death|danger|crash|fault/i, 'sin miedo ni culpa');
    vistos.add(f.es);
  }
  assert.equal(vistos.size, casos.length, 'cada caso tiene su frase');
});

test('gotas: siempre las mismas con la misma semilla, dentro de la pantalla, y caen hacia abajo', () => {
  const a = crearGotas(50, 3), b = crearGotas(50, 3), c = crearGotas(50, 4);
  assert.deepEqual(a, b); assert.notDeepEqual(a, c);
  assert.equal(crearGotas(5000).length, 400, 'con tope');
  assert.equal(crearGotas(-3).length, 0);
  for (const g of a) assert.ok(g.x >= 0 && g.x < 1 && g.y >= 0 && g.y < 1 && g.v > 0 && g.l > 0);
  const g = crearGotas(1, 9)[0], y0 = g.y;
  moverGotas([g], 0.01);
  assert.ok(g.y > y0 || g.y < y0 - 0.5, 'baja (o vuelve a entrar por arriba)');
  const muchas = crearGotas(80, 2);
  for (let i = 0; i < 200; i++) moverGotas(muchas, 0.05);
  for (const q of muchas) assert.ok(q.x >= 0 && q.x < 1 && q.y >= 0 && q.y < 1, 'nunca se salen');
  const quietas = crearGotas(10, 2), copia = JSON.stringify(quietas);
  moverGotas(quietas, 0); moverGotas(quietas, NaN); moverGotas(quietas, -1);
  assert.equal(JSON.stringify(quietas), copia, 'sin tiempo no se mueven (así se quedan con «reducir movimiento»)');
});

test('lámparas: la ciudad, el pueblo, el malecón y la sierra dicen dónde están sus focos (para prenderlos de noche)', () => {
  const lugar = { id: 'a', nombre: { es: 'A', en: 'A' } }, lugar2 = { id: 'b', nombre: { es: 'B', en: 'B' } };
  const mundos = {
    ciudad: crearCiudad({ semilla: 7 }),
    pueblo: crearCiudad({ semilla: 7, estilo: 'pueblo' }),
    malecon: crearCarretera({ estilo: 'malecon', semilla: 7, origen: lugar, destino: lugar2 }),
    sierra: crearCarretera({ estilo: 'montana', semilla: 7, origen: lugar, destino: lugar2 }),
  };
  for (const [id, m] of Object.entries(mundos)) {
    assert.ok(Array.isArray(m.lamparas) && m.lamparas.length >= 8, `${id}: ${m.lamparas && m.lamparas.length} lámparas`);
    assert.ok(m.lamparas.length < 600, `${id}: no tantas como para pesar`);
    for (const l of m.lamparas) {
      assert.equal(l.length, 4); assert.ok(l.every(Number.isFinite), `${id}: números`);
      assert.ok(l[1] - l[3] > 2.5 && l[1] - l[3] < 8, `${id}: el foco va arriba del piso (${l[1]} sobre ${l[3]})`);
      assert.ok(l[0] >= m.limites.x0 - 20 && l[0] <= m.limites.x1 + 20 && l[2] >= m.limites.z0 - 20 && l[2] <= m.limites.z1 + 20, `${id}: dentro del mundo`);
    }
  }
  assert.ok(mundos.sierra.lamparas.some((l) => l[1] > 6.5), 'la sierra trae las lámparas del túnel');
});

test('es solo visual y se queda en el teléfono: clima.js no manda nada; la escena y el renderer saben prender luces', () => {
  const clima = readFileSync(new URL('../js/manejo/clima.js', import.meta.url), 'utf8');
  assert.doesNotMatch(clima, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage/);
  const render = readFileSync(new URL('../js/camino/render.js', import.meta.url), 'utf8');
  assert.match(render, /uniform float uEmite/);
  assert.match(render, /'uEmite'/);
  const escena = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(escena, /fijarTiempo\(/);
  assert.match(escena, /if \(!reducir\) moverGotas/, 'con «reducir movimiento» la lluvia no se mueve');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(css, /\.mj-lluvia\{[^}]*pointer-events:none/);
});

test('fraseClima: cabe en los dos renglones del aviso (no se corta) y en el mar habla del agua, no del piso', () => {
  const horas = [22.5, 18.9, 12], climas = ['despejado', 'lluvia'];
  for (const lugar of ['', 'mar']) for (const h of horas) for (const c of climas) {
    const f = fraseClima(h, c, lugar);
    if (!f) continue;
    assert.ok(f.es.length <= 80 && f.en.length <= 82, `${lugar || 'calle'} ${h} ${c}: corta (${f.es.length}/${f.en.length}) «${f.es}»`);
    if (lugar === 'mar') assert.doesNotMatch(`${f.es} ${f.en}`, /piso|road|maneja\b|drive\b/i, `en el mar no habla del piso ni de manejar: «${f.es}»`);
  }
  assert.notEqual(fraseClima(22.5, 'lluvia', 'mar').es, fraseClima(22.5, 'lluvia').es, 'el mar tiene su propia frase');
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.equal((v.match(/fraseClima\(.*?, mar \? 'mar' : ''\)/g) || []).length, 2, 'la vista le dice si es el mar');
});
