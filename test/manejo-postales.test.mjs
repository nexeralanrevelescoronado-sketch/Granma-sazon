// Álbum de postales de los recorridos de Granma (parte S ter, SPEC-manejo-recorrido §5).
import test from 'node:test';
import assert from 'node:assert/strict';
import { RECORRIDOS, recorridoDe, libro, empezar, oir, llegarA } from '../js/manejo/recorridos.js';
import { ESCENAS, fechaPostal, postales, svgPostal } from '../js/manejo/postales.js';

const terminar = (m, id, hoy) => {
  const rec = recorridoDe(id);
  empezar(m, id);
  let r = null;
  rec.tramos.forEach((t, i) => { if (i) llegarA(m, t.lugar); for (const tipo of Object.keys(t.paradas)) r = oir(m, t.lugar, tipo, hoy); });
  return r;
};

test('la fecha del matasellos: igual en los dos idiomas y nada raro', () => {
  assert.equal(fechaPostal('2026-12-13'), '13.12.2026');
  for (const x of [null, '', '13/12/2026', '2026-1-3', 20261213, '2026-12-13T10:00']) assert.equal(fechaPostal(x), null, String(x));
});

test('al terminar un recorrido por primera vez se guarda su día; la segunda vez no cambia', () => {
  const m = {};
  const r = terminar(m, 'valle', '2026-12-13');
  assert.ok(r.fin && r.primeraVez);
  assert.deepEqual(m.recorridos.fechas, { valle: '2026-12-13' });
  terminar(m, 'valle', '2027-01-02');
  assert.equal(m.recorridos.fechas.valle, '2026-12-13', 'la postal guarda el día de la primera vez');
  terminar(m, 'sierra', 'hoy');   // una fecha que no sirve no se guarda (la postal sale sin día)
  assert.ok(m.recorridos.hechos.includes('sierra'));
  assert.equal(m.recorridos.fechas.sierra, undefined);
});

test('las fechas viejas o rotas se limpian: solo de recorridos terminados y con forma de día', () => {
  const m = { recorridos: { hechos: ['valle', 'mar'], fechas: { valle: '2026-12-01', mar: 'ayer', sierra: '2026-12-02', nada: '2026-12-03' } } };
  assert.deepEqual(libro(m).fechas, { valle: '2026-12-01' });
  assert.deepEqual(libro({ recorridos: { hechos: ['valle'], fechas: 'x' } }).fechas, {});
  assert.deepEqual(libro({ recorridos: { hechos: ['valle'] } }).fechas, {}, 'quien terminó antes de las postales no tiene fecha');
});

test('el álbum: una postal por recorrido, en orden, con si ya se ganó y su día', () => {
  const m = { recorridos: { hechos: ['mar'], fechas: { mar: '2026-12-10' } } };
  const a = postales(m);
  assert.deepEqual(a.map((x) => x.rec.id), RECORRIDOS.map((r) => r.id));
  assert.deepEqual(a.find((x) => x.rec.id === 'mar'), { rec: recorridoDe('mar'), ok: true, fecha: '2026-12-10' });
  assert.deepEqual(a.find((x) => x.rec.id === 'valle'), { rec: recorridoDe('valle'), ok: false, fecha: null });
});

test('cada recorrido tiene su postal: todos sus lugares tienen dibujo y el SVG viene bien armado', () => {
  for (const rec of RECORRIDOS) {
    for (const t of rec.tramos) assert.ok(ESCENAS[t.lugar], `${rec.id}: falta la escena de ${t.lugar}`);
    const s = svgPostal(rec, { uid: `u-${rec.id}`, fecha: '2026-12-13', etiqueta: `Postal «${rec.nombre.es}» <de> Granma & "familia"` });
    assert.match(s, /^<svg [^>]*viewBox="0 0 300 200"[^>]*>/);
    assert.ok(s.endsWith('</svg>'));
    assert.match(s, /width="300" height="200"/, 'con width y height');
    assert.match(s, /role="img" aria-label="Postal «[^"]*» &lt;de&gt; Granma &amp; &quot;familia&quot;"/, 'la etiqueta va escapada');
    assert.ok(s.includes('13.12.2026'), 'el matasellos con el día');
    assert.ok(s.includes(rec.icono), 'el timbre con el icono del recorrido');
    // las etiquetas abren y cierran parejo (sin contar las que se cierran solas)
    for (const tag of ['g', 'svg', 'defs', 'linearGradient', 'clipPath', 'text']) {
      const abre = (s.match(new RegExp(`<${tag}[\\s>]`, 'g')) || []).length, cierra = (s.match(new RegExp(`</${tag}>`, 'g')) || []).length;
      assert.equal(abre, cierra, `${rec.id}: <${tag}> ${abre} abiertas, ${cierra} cerradas`);
    }
    assert.ok(!/NaN|undefined/.test(s), `${rec.id}: sin números rotos`);
  }
});

test('varias postales en la misma página no comparten ids, y sin etiqueta la postal es decoración', () => {
  const a = svgPostal(recorridoDe('valle'), { uid: 'a' }), b = svgPostal(recorridoDe('valle'), { uid: 'b' });
  const ids = (s) => [...s.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]);
  assert.ok(ids(a).length >= 3);
  assert.equal(ids(a).filter((x) => ids(b).includes(x)).length, 0);
  for (const x of ids(a)) assert.ok(a.includes(`url(#${x})`), `${x} se usa`);
  assert.match(a, /aria-hidden="true"/);
  assert.ok(!/role="img"/.test(a));
  assert.ok(!/GRANMA<\/text><text/.test(a), 'sin fecha, el matasellos solo dice GRANMA');
});
