// Reto de la vista 360 (2 preguntas por monumento): los datos (respuesta literal en «Su historia»), cómo se arman las preguntas y cómo
// se guarda (opcional: no cuenta para el sello; XP solo la primera vez; insignias «Ojo de mirador» y «Guía de monumentos»).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { armarReto, regalaRespuesta } from '../js/camino/preguntas.js';
import { crearJuego } from '../js/camino/juego.js';
import { crearSesionMision, RETO_INFO } from '../js/camino/ui.js';
import { MONUMENTO_DE } from '../js/camino/monumentos.js';
import { INSIGNIAS } from '../js/state.js';
import { validarMirador } from '../scripts/validar-camino.mjs';

const camino = JSON.parse(readFileSync(new URL('../data/camino.json', import.meta.url)));
const fuente = JSON.parse(readFileSync(new URL('../scripts/datos/camino-mirador.json', import.meta.url)));
const ids = camino.paradas.map((p) => p.id);

test('cada monumento de la vista 360 trae su reto de 2 preguntas, bien armadas y sin regalar la respuesta', () => {
  for (const id of Object.keys(MONUMENTO_DE)) {
    const p = camino.paradas.find((x) => x.id === id);
    const qs = armarReto(p, { semilla: 7 });
    assert.equal(qs.length, 2, `${id}: 2 preguntas`);
    for (const q of qs) {
      assert.equal(q.opciones.length, 3, id);
      assert.equal(q.opciones.filter((o) => o.id === q.correcta).length, 1, id);
      assert.ok(q.enunciado.es && q.enunciado.en && q.explicacion.es && q.explicacion.en, id);
      assert.equal(new Set(q.opciones.map((o) => o.texto.es)).size, 3, `${id}: opciones distintas`);
      assert.equal(regalaRespuesta(q.enunciado, q), false, `${id}: «${q.enunciado.es}» regala la respuesta`);
    }
    assert.deepEqual(armarReto(p, { semilla: 7 }), qs, `${id}: misma semilla, mismo reto`);
  }
  assert.deepEqual(armarReto({ id: 'x', mirador: { que: { es: 'a', en: 'a' } } }), []);
  assert.deepEqual(armarReto(null), []);
});

test('el validador exige que la respuesta esté literal en el texto del lugar y que lo equivocado no lo esté', () => {
  assert.deepEqual(validarMirador(fuente, ids), []);
  const malo = structuredClone(fuente);
  malo.paradas.yucatan.reto[0].ok = { es: '400', en: '400' };            // inventado: no está en la historia
  malo.paradas.chiapas.reto[0].no[0] = { es: 'lancha', en: 'boat' };      // «equivocada» que sí es cierta
  malo.paradas.puebla.reto = [malo.paradas.puebla.reto[0]];               // falta una
  delete malo.paradas.oaxaca.historia;                                     // sin historia no hay reto
  const e = validarMirador(malo, ids).join('\n');
  assert.match(e, /yucatan: reto 1: la respuesta «400» no está/);
  assert.match(e, /chiapas: reto 1: la opción equivocada «lancha» sí aparece/);
  assert.match(e, /puebla: «reto» lleva exactamente 2/);
  assert.match(e, /oaxaca: «reto» necesita «historia»/);
});

test('el juego guarda el reto aparte del sello: XP solo la primera vez, «perfecto» nunca baja, y da sus dos insignias', () => {
  const dos = camino.paradas.filter((p) => ['yucatan', 'chiapas'].includes(p.id));
  const S = {}, dadas = [];
  let xp = 0;
  const j = crearJuego({ mundo: { paradas: dos.map((p, i) => ({ id: p.id, x: i * 10, z: 0 })), terreno: {} }, camino: { paradas: [...dos, { id: 'sin-reto' }] }, S,
    ganarXP: (n) => { xp += n; }, darInsignia: (id) => { if (dadas.includes(id)) return false; dadas.push(id); return true; }, ahora: () => Date.UTC(2026, 11, 9, 12) });
  assert.deepEqual(j.reto('yucatan'), { hay: true, hecho: false, perfecto: false });
  assert.equal(j.reto('sin-reto').hay, false);
  assert.deepEqual(j.progresoRetos(), { hechos: 0, total: 2 });
  let r = j.retoCompleto('yucatan', { aciertosALaPrimera: 1, total: 2 });
  assert.deepEqual(r, { primera: true, perfecto: false, xp: 3, insignias: ['ojo-mirador'] });
  r = j.retoCompleto('yucatan', { aciertosALaPrimera: 2, total: 2 });
  assert.deepEqual(r, { primera: false, perfecto: true, xp: 0, insignias: [] }, 'repetir no da XP, pero sí lo vuelve perfecto');
  j.retoCompleto('yucatan', { aciertosALaPrimera: 0, total: 2 });
  assert.equal(j.reto('yucatan').perfecto, true, 'nunca baja');
  r = j.retoCompleto('chiapas', { aciertosALaPrimera: 2, total: 2 });
  assert.deepEqual(r.insignias, ['guia-monumentos']);
  assert.equal(xp, 9);
  assert.equal(S.miradas.yucatan.fecha, '2026-12-09');
  assert.equal(j.retoCompleto('sin-reto', { aciertosALaPrimera: 2, total: 2 }).xp, 0);
  assert.equal(Object.keys(S.camino.sellos).length, 0, 'el reto no toca el sello');
  // lo guardado raro se limpia al leerlo
  S.miradas = { __proto__: null, chiapas: 'basura', yucatan: { fecha: '2026-12-09', perfecto: true } };
  assert.deepEqual(j.progresoRetos(), { hechos: 1, total: 2 });
});

test('la pantalla de preguntas sirve para el reto, y las insignias del reto existen en la lista', () => {
  const p = camino.paradas.find((x) => x.id === 'guadalajara');
  const s = crearSesionMision(armarReto(p));
  assert.equal(s.total, 2);
  s.responder(s.actual().correcta); s.responder(s.actual().correcta);
  assert.equal(s.perfecta, true);
  assert.ok(RETO_INFO.es && RETO_INFO.en);
  for (const id of ['ojo-mirador', 'guia-monumentos']) { const i = INSIGNIAS.find((x) => x.id === id); assert.ok(i && i.nombre.es && i.nombre.en && i.desc.es && i.desc.en, id); }
});
