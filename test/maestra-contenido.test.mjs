// «Granma maestra»: el contenido (encuesta, laboratorio del To Be / Ser y estar, 15 misiones y 150 frases) está completo en los dos idiomas,
// cada pieza trae sus campos (y ninguno de más), y sigue las reglas de contenido-granma: cariño, sin culpa ni miedo, sin marcas ni personas reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { norm, normExacta, armarOracion, ROLES, NIVELES } from '../js/maestra.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (...p) => readFileSync(join(R, ...p), 'utf8');
const fuente = (n) => JSON.parse(leer('scripts', 'datos', `${n}.json`)), salida = (n) => JSON.parse(leer('data', `${n}.json`));
const E = fuente('maestra-encuesta'), TB = fuente('maestra-tobe'), MI = fuente('maestra-misiones'), FR = fuente('maestra-frases');
const par = (o) => !!o && typeof o.es === 'string' && typeof o.en === 'string' && o.es.trim().length > 0 && o.en.trim().length > 0;
const claves = (o, esperadas, k) => assert.deepEqual(Object.keys(o).sort(), [...esperadas].sort(), `${k}: solo los campos del esquema`);
const textos = (o, acc = []) => { if (typeof o === 'string') acc.push(o); else if (Array.isArray(o)) o.forEach((x) => textos(x, acc)); else if (o && typeof o === 'object') Object.values(o).forEach((x) => textos(x, acc)); return acc; };
const TODO = textos([E, TB, MI, FR]);
const grafos = (frase) => norm(frase);

test('el build copia los 4 archivos tal cual a data/ (data/ no se edita a mano)', () => {
  for (const [n, f] of [['maestra-encuesta', E], ['maestra-tobe', TB], ['maestra-misiones', MI], ['maestra-frases', FR]]) assert.deepEqual(salida(n), f, `${n}: corre npm run build`);
});

test('encuesta «Conozcámonos»: 3 preguntas con los valores exactos, bilingües, y un cierre para cada respuesta', () => {
  claves(E, ['bienvenida', 'preguntas', 'cierre'], 'encuesta');
  assert.ok(par(E.bienvenida.granma) && par(E.bienvenida.porque));
  assert.deepEqual(E.preguntas.map((p) => p.id), ['shynessLevel', 'learningStyle', 'proficiencyLevel']);
  const valores = { shynessLevel: ['high', 'medium', 'low'], learningStyle: ['visual', 'auditory', 'kinesthetic'], proficiencyLevel: ['basic', 'intermediate', 'advanced'] };
  for (const p of E.preguntas) {
    assert.ok(par(p.titulo) && par(p.granma), p.id);
    assert.deepEqual(p.opciones.map((o) => o.valor), valores[p.id], p.id);
    for (const o of p.opciones) { assert.ok(par(o.t) && par(o.d) && o.icono, `${p.id}/${o.valor}`); assert.ok(p.id !== 'proficiencyLevel' || /^[ABC]\d/.test(o.nivel)); }
    for (const v of valores[p.id]) assert.ok(par(E.cierre[p.id][v]), `cierre ${p.id}/${v}`);
  }
  assert.ok(par(E.cierre.despedida));
  assert.ok(!/tímid|timid/i.test(JSON.stringify(E.preguntas.map((p) => p.opciones.map((o) => o.t)))), 'nadie queda etiquetado de tímido');
});

test('To Be (inglés) y Ser y estar (español): 4 modos, 4 ejemplos por nivel, bloques bien formados que arman la oración', () => {
  assert.deepEqual(Object.keys(TB).sort(), ['en', 'es']);
  const modos = { en: ['afirmativo', 'negativo', 'pregunta', 'contraccion'], es: ['afirmativo', 'negativo', 'pregunta', 'ser-o-estar'] };
  assert.deepEqual(TB.en.repasar, ['to-be', 'to-be-no-preguntas']); assert.deepEqual(TB.es.repasar, ['ser-estar']);
  const reglas = fuente('reglas').map((r) => r.id);
  for (const [i, T] of [['en', 'en'], ['es', 'es']]) {
    const D = TB[i], O = T === 'en' ? 'es' : 'en';
    claves(D, ['concepto', 'repasar', 'modos'], `tobe/${i}`);
    assert.ok(par(D.concepto.titulo) && par(D.concepto.granma) && par(D.concepto.llave.ser) && par(D.concepto.llave.estar));
    for (const r of D.repasar) assert.ok(reglas.includes(r), `la lección ${r} existe en reglas.json (se enlaza, no se duplica)`);
    assert.deepEqual(D.modos.map((m) => m.id), modos[i]);
    for (const m of D.modos) {
      assert.ok(par(m.titulo) && par(m.granma), m.id);
      assert.ok(m.formula.every((f) => ROLES.includes(f.rol) && par(f.t)), `${i}/${m.id}: fórmula`);
      assert.equal(m.ejemplos.length, 12, `${i}/${m.id}: 12 ejemplos`);
      for (const n of NIVELES) assert.equal(m.ejemplos.filter((e) => e.nivel === n).length, 4, `${i}/${m.id}/${n}: 4 ejemplos`);
      const ids = new Set();
      for (const e of m.ejemplos) {
        const k = `${i}/${m.id}/${e.id}`; assert.ok(!ids.has(e.id), `id repetido ${k}`); ids.add(e.id);
        assert.ok(par(e.frase) && par(e.literal && { es: e.literal.deEn, en: e.literal.deEs }), k);
        for (const b of [...(e.bloques?.[T] || []), ...(e.pregunta?.[T] || []), ...(e.contraida?.[T] || []), ...(e.libro?.[T] || []), ...(e.vida?.[T] || [])]) {
          assert.ok(b.id && ROLES.includes(b.rol) && typeof b.t === 'string' && b.t.trim(), `${k}: bloque ${JSON.stringify(b)}`);
        }
        if (e.nota) assert.ok(par(e.nota), k);
        if (m.id === 'contraccion') {
          assert.equal(normExacta(armarOracion(e.libro[T])), normExacta(e.audioLibro), `${k}: libro = audioLibro`); assert.equal(normExacta(armarOracion(e.vida[T])), normExacta(e.audioVida), `${k}: vida = audioVida`);
          assert.equal(normExacta(e.audioLibro), normExacta(e.audioVida), `${k}: «de libro» y «de la vida real» son la misma oración`);
          assert.ok(armarOracion(e.vida[T]).length < armarOracion(e.libro[T]).length, `${k}: la de la vida real es más corta`);
        } else if (m.id === 'ser-o-estar') {
          assert.ok(e.opciones.length >= 2 && e.opciones.length <= 3 && e.opciones.includes(e.ok), k); assert.ok(par(e.por) && par(e.completa), k);
          assert.ok(e.frase.es.includes('___') && e.frase.en.includes('___'), `${k}: hueco`);
          assert.equal(norm(armarOracion(e.bloques.es)), norm(e.completa.es), `${k}: los bloques arman la frase completa`);
          assert.ok(norm(e.completa.es).includes(norm(e.ok)), `${k}: la buena va en la frase`);
        } else {
          assert.equal(norm(armarOracion(e.bloques[T])), norm(e.frase[T]), `${k}: los bloques arman la frase`);
          assert.equal(norm(armarOracion(e.bloques[O])), norm(e.frase[O]), `${k}: y también en el otro idioma`);
          assert.deepEqual(e.bloques.en.map((b) => b.id).sort().filter((x, j, a) => a.indexOf(x) === j).length > 0, true);
        }
        if (m.id === 'pregunta') {
          assert.deepEqual(e.pregunta[T].map((b) => b.id).sort(), e.bloques[T].map((b) => b.id).sort(), `${k}: la pregunta usa los mismos bloques`);
          assert.ok(par(e.entonacion) || T === 'en', k);
          if (T === 'en') assert.equal(e.pregunta.en[0].id, 'v', `${k}: el verbo salta al inicio`);
        }
        if (m.id === 'negativo' && e.contraida?.[T]) { assert.ok(armarOracion(e.contraida[T]).length < armarOracion(e.bloques[T]).length, `${k}: isn't / aren't es más corta`); assert.equal(normExacta(armarOracion(e.contraida[T])), normExacta(armarOracion(e.bloques[T])), `${k}: es la misma oración`); }
      }
    }
  }
  assert.ok(par(TB.en.modos[1].notaIsnt), 'isn\'t y aren\'t se explican en el modo negativo del inglés');
  assert.equal(TB.en.modos.reduce((a, m) => a + m.ejemplos.length, 0) + TB.es.modos.reduce((a, m) => a + m.ejemplos.length, 0), 96);
});

test('misiones: 5 temas × 3 niveles = 15, cada turno con 3 opciones, 2 pistas, y se puede armar', () => {
  claves(MI, ['temas', 'niveles', 'sinPena', 'misiones'], 'misiones');
  assert.deepEqual(MI.temas.map((t) => t.id), ['saludos', 'familia', 'pasatiempos', 'planes', 'rutina']);
  assert.deepEqual(MI.niveles, NIVELES); assert.equal(MI.misiones.length, 15);
  for (const t of MI.temas) { assert.ok(par(t.titulo) && par(t.npcRol) && t.icono, t.id); assert.deepEqual(MI.misiones.filter((m) => m.tema === t.id).map((m) => m.nivel), NIVELES, t.id); }
  const ids = new Set(), nombres = new Set(); let turnos = 0;
  for (const m of MI.misiones) {
    assert.equal(m.id, `${m.tema}-${m.nivel}`); assert.ok(!ids.has(m.id)); ids.add(m.id);
    claves(m, ['tema', 'nivel', 'id', 'titulo', 'granma', 'npc', 'turnos', 'cierre'], m.id);
    assert.ok(par(m.titulo) && par(m.granma.intro) && par(m.cierre.granma) && m.cierre.xp > 0, m.id);
    assert.equal(m.granma.frases.length, m.nivel === 'basic' ? 2 : 3, `${m.id}: cápsula de 2-3 frases`); assert.ok(m.granma.frases.every(par));
    assert.match(m.npc.nombre, /^\p{Lu}\p{L}+$/u, `${m.id}: nombre común, sin apellido`); assert.ok(m.npc.emoji && par(m.npc.rol)); nombres.add(m.npc.nombre);
    assert.equal(m.turnos.length, 5, `${m.id}: 5 turnos`); turnos += m.turnos.length;
    const armas = m.turnos.filter((t) => t.arma).length; assert.ok(armas >= (m.nivel === 'basic' ? 1 : 2), `${m.id}: turnos de armar (${armas})`);
    for (const t of m.turnos) {
      const k = `${m.id}/${t.id}`;
      assert.ok(par(t.npc) && par(t.npcRespuesta) && ['elige', 'arma'].includes(t.modo), k);
      assert.equal(t.opciones.length, 3, `${k}: siempre 3 opciones (nunca en blanco)`);
      assert.ok(t.opciones.filter((o) => o.tipo === 'ok').length >= 1 && t.opciones.filter((o) => o.tipo === 'ok').length <= 2 && t.opciones.every((o) => ['ok', 'cerca'].includes(o.tipo)), `${k}: ninguna opción es «mala»`);
      for (const o of t.opciones) { assert.ok(par(o.t) && par(o.granma), `${k}/${o.id}`); if (o.tipo === 'cerca') assert.ok(par(o.mejor), `${k}/${o.id}: trae la forma natural`); else assert.ok(!o.mejor); }
      assert.equal(t.pistas.length, 2); assert.ok(t.pistas.every(par));
      assert.equal(t.modo === 'arma', !!t.arma, `${k}: «arma» trae sus piezas`);
      if (t.arma) {
        for (const L of ['es', 'en']) {
          const buenas = t.opciones.filter((o) => o.tipo === 'ok').map((o) => normExacta(o.t[L])).concat((t.arma.otras?.[L] || []).map((x) => normExacta(armarOracion(x))));
          assert.ok(buenas.includes(normExacta(armarOracion(t.arma[L]))), `${k}/${L}: las piezas en orden dicen una respuesta buena`);
          assert.ok((t.arma.sobran?.[L] || []).length <= 2);
          for (const s of t.arma.sobran?.[L] || []) assert.ok(!t.arma[L].map(norm).includes(norm(s)), `${k}/${L}: la pieza sobrante «${s}» no está en la frase`);
        }
      }
    }
  }
  assert.equal(turnos, 75); assert.ok(nombres.size >= 12, 'personajes variados');
  // «Sin pena»: las 3 frases salvavidas, la primera literal del SPEC
  const sp = MI.sinPena; assert.ok(par(sp.boton) && par(sp.susurro)); assert.equal(sp.salvavidas.length, 3);
  const v = sp.salvavidas.find((x) => x.id === 'repite');
  assert.equal(v.en, "I'm still learning, could you repeat that slowly?"); assert.equal(v.es, 'Todavía estoy aprendiendo, ¿me lo repites despacito?');
  assert.ok(sp.salvavidas.every(par));
});

test('frases: 10 temas × 3 niveles × 5 = 150, únicas, con literal y nota de Granma (≤ 140)', () => {
  assert.equal(FR.temas.length, 10); assert.equal(FR.frases.length, 150);
  const temas = new Set(FR.temas.map((t) => t.id)); assert.ok(FR.temas.every((t) => par(t.titulo)));
  for (const k of ['saludos', 'familia', 'pasatiempos', 'planes', 'rutina', 'comida', 'trabajo', 'viajes', 'sentimientos', 'sin-pena']) assert.ok(temas.has(k), k);
  const ids = new Set(), es = new Set(), en = new Set();
  for (const f of FR.frases) {
    claves(f, ['id', 'topic', 'level', 'es', 'en', 'literal', 'granma', ...('otros' in f ? ['otros'] : [])], f.id);
    assert.ok(/^f\d{3}$/.test(f.id) && !ids.has(f.id)); ids.add(f.id);
    assert.ok(temas.has(f.topic) && NIVELES.includes(f.level), f.id);
    assert.ok(f.es.trim() && f.en.trim() && grafos(f.es) !== grafos(f.en), `${f.id}: es ≠ en`);
    assert.ok(!es.has(grafos(f.es)) && !en.has(grafos(f.en)), `${f.id}: frase repetida`); es.add(grafos(f.es)); en.add(grafos(f.en));
    assert.ok(f.literal.deEn.trim() && f.literal.deEs.trim() && par(f.granma) && f.granma.es.length <= 140 && f.granma.en.length <= 140, f.id);
    if (f.otros) for (const [l, a] of Object.entries(f.otros)) assert.ok(['es', 'en'].includes(l) && a.every((x) => typeof x === 'string' && x.trim()), f.id);
  }
  for (const t of temas) for (const n of NIVELES) assert.equal(FR.frases.filter((f) => f.topic === t && f.level === n).length, 5, `${t}/${n}`);
  assert.ok(FR.frases.some((f) => f.es === 'Todavía estoy aprendiendo, ¿me lo repites despacito?'), 'la frase salvavidas está en el banco');
});

test('contenido sano: sin groserías, burlas, culpa ni miedo, sin marcas ni personas reales, sin adjetivos con género hacia la persona', () => {
  const todo = TODO.join(' \n ').toLowerCase();
  const PROHIBIDAS = ['puta', 'puto', 'pendejo', 'pendeja', 'cabrón', 'cabron', 'verga', 'chingar', 'chingada', 'culero', 'mierda', 'coño', 'joder', 'carajo', 'idiota', 'estúpid', 'imbécil', 'maricón', 'pinche', 'fuck', 'shit', 'bitch', 'asshole', 'stupid'];
  for (const p of PROHIBIDAS) assert.ok(!new RegExp(`(^|[^\\p{L}])${p}`, 'u').test(todo), `palabra no permitida: «${p}»`);
  const CULPA = /(arrepent|quedar[aá]s mal|no sirves|tonto|tonta|burr[oa]\b|flojo|floja|tu culpa|you failed|your fault)/i;
  assert.ok(!CULPA.test(todo), `culpa o burla: ${todo.match(CULPA)?.[0]}`);
  for (const m of ['duolingo', 'babbel', 'disney', 'pixar', 'netflix', 'ghibli', 'mafalda', 'rosetta', 'busuu', 'memrise', 'canva', 'google', 'facebook', 'whatsapp', 'instagram', 'tiktok', 'youtube', 'amazon', 'iphone', 'coca', 'starbucks', 'uber']) assert.ok(!todo.includes(m), `sin marcas: ${m}`);
  // lo que dice Granma a la persona: sin «cansado/a», «bienvenido/a», «contento/a»… dirigidos a ella
  const granma = textos([E.bienvenida, E.preguntas.map((p) => p.granma), E.cierre, MI.misiones.map((m) => [m.granma.intro, m.cierre.granma, m.turnos.map((t) => t.opciones.map((o) => o.granma))]), TB.en.concepto.granma, TB.es.concepto.granma, TB.en.modos.map((m) => m.granma), TB.es.modos.map((m) => m.granma)]).join(' ');
  assert.ok(!/\b(bienvenid[oa]s?|cansad[oa]|content[oa]|guap[oa]|tont[oa]|list[oa])\b/i.test(granma), `adjetivo con género dirigido: ${granma.match(/\b(bienvenid[oa]s?|cansad[oa]|content[oa]|guap[oa]|tont[oa]|list[oa])\b/i)?.[0]}`);
  // Granma habla con cariño: «mijo» en la mayoría de las cápsulas y los cierres de las misiones
  const conMijo = MI.misiones.filter((m) => /\bmijo\b/i.test(m.granma.intro.es) || /\bmijo\b/i.test(m.cierre.granma.es)).length;
  assert.ok(conMijo >= 12, `«mijo» en ${conMijo}/15 misiones`);
  assert.match(E.bienvenida.granma.es, /mijo/); assert.ok(/mijo/.test(TB.en.concepto.granma.es));
  assert.ok(!/claude-|opus|sonnet|haiku|gpt-?\d/i.test(todo), 'ningún nombre de modelo de IA');
});

test('el contenido nuevo entra al barrido de contenido sano y de marcas de contenido.test.mjs', () => {
  const t = leer('test', 'contenido.test.mjs');
  assert.ok(t.includes("'maestra-encuesta'") && t.includes("'maestra-frases'"), 'contenido.test.mjs revisa también los datos de la Maestra');
});

test('docs: el spec explica cómo probar las 4 secciones y dónde agregar frases y misiones, con el SPEC original como anexo', () => {
  const d = leer('docs', 'specs', 'SPEC-abuelita-maestra.md');
  for (const s of ['Cómo probar cada sección', 'Conozcámonos', 'Laboratorio', 'Misiones', 'Práctica', 'Dónde agregar frases y misiones', 'maestra-frases.json', 'maestra-misiones.json', '## Anexo']) assert.ok(d.includes(s), s);
  assert.ok(!/claude-|opus|sonnet|haiku|gpt-?\d/i.test(d), 'ningún nombre de modelo de IA');
});

test('misiones: la respuesta buena no se adivina por su lugar (reparto parejo) y «By the time» no sustituye a «cuando»', () => {
  const pos = { a: 0, b: 0, c: 0 };
  for (const m of MI.misiones) for (const t of m.turnos) { assert.deepEqual(t.opciones.map((o) => o.id), ['a', 'b', 'c']); pos[t.opciones.find((o) => o.tipo === 'ok').id]++; }
  const n = pos.a + pos.b + pos.c;
  for (const k of 'abc') assert.ok(pos[k] / n < 0.4 && pos[k] / n > 0.27, `la buena cae en «${k}» ${pos[k]}/${n} veces`);
  assert.ok(!/By the time I get home/.test(JSON.stringify(MI)), '«Cuando llego a casa» es «When I get home»');
});

test('la pregunta del To Be: la traducción natural y el palabra por palabra son los de la pregunta, no los de la afirmación', () => {
  const src = readFileSync(join(R, 'js/vistas/maestra-tobe.js'), 'utf8');
  assert.match(src, /const natural = \(ej, s\)/); assert.match(src, /data-natural/);
  assert.match(src, /class="ma-lit"\$\{m === 'pregunta' && !s\.preg \? ' hidden' : ''\}/, 'el literal de la pregunta no se ve mientras la oración es afirmación');
  for (const L of ['en', 'es']) { const mo = TB[L].modos.find((x) => x.id === 'pregunta'); for (const e of mo.ejemplos) assert.ok(e.pregunta?.en?.length && e.pregunta?.es?.length && armarOracion(e.pregunta.en) !== e.frase.en, `${L}/${e.id}: trae la pregunta en los dos idiomas`); }
});
