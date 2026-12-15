// El guion del Abuelo trae TODO lo que el Abuelo dice en la app (para grabarlo con voz real) y no mueve lo que ya se pudo grabar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { guion, FRASES_FIJAS } from '../scripts/guion-abuelo.mjs';
import { consejos } from '../scripts/datos/consejos.mjs';
import { historia } from '../scripts/datos/historia.mjs';
import { cotorreos } from '../scripts/datos/cotorreo.mjs';

const g = guion(), json = (n) => JSON.parse(readFileSync(`scripts/datos/${n}.json`, 'utf8'));
const tiene = (t) => g.some((x) => x.es === t.es && x.en === t.en);

test('guion del Abuelo: cubre consejos, capítulos de las 3 historias, Convivir, Cotorreo y frases fijas', () => {
  for (const c of consejos) assert.ok(tiene(c), `falta el consejo ${c.id}`);
  for (const c of [...historia.capitulos, ...json('historia3').capitulos, ...json('historia4').capitulos].filter((c) => c.consejo)) assert.ok(tiene(c.consejo), `falta el capítulo ${c.id}`);
  const conv = json('convivir');
  assert.ok(tiene(conv.abuelo), 'falta la frase de entrada de Convivir');
  for (const l of conv.lecciones) assert.ok(tiene(l.abuelo), `falta Convivir: ${l.id}`);
  for (const c of cotorreos.filter((c) => c.abuelo)) assert.ok(tiene(c.abuelo), `falta el cotorreo ${c.id}`);
  for (const f of FRASES_FIJAS) {
    const js = readFileSync(f.vista, 'utf8');
    assert.ok(js.includes(f.es) && js.includes(f.en), `${f.archivo}: la frase ya no está igual en ${f.vista}`);
    assert.ok(tiene(f));
  }
});

test('guion del Abuelo: nombres de archivo únicos y válidos, sin frases repetidas, y los primeros 57 no se mueven', () => {
  assert.equal(new Set(g.map((x) => x.archivo)).size, g.length);
  assert.equal(new Set(g.map((x) => x.es.toLowerCase())).size, g.length, 'una frase repetida se grabaría dos veces');
  for (const x of g) { assert.match(x.archivo, /^[a-z0-9-]+$/); assert.ok(x.es.trim() && x.en.trim(), x.archivo); }
  const primeros = [...consejos.map((c) => `consejo-${c.id}`), ...[1, 2, 3, 4, 5, 6, 13, 14, 15, 16, 17, 18].map((n) => `cap-${n}`)];
  assert.deepEqual(g.slice(0, 57).map((x) => x.archivo), primeros);
  const md = readFileSync('docs/GUION-ABUELO.md', 'utf8');
  assert.match(md, new RegExp(`^# Guion del Abuelo: ${g.length} frases para grabar`), 'regenera con: node scripts/audios.mjs guion');
  assert.ok(md.includes(`${g.length}. ${g.at(-1).es}`) && md.includes(`${g.length}. ${g.at(-1).en}`));
});

test('el build empareja cualquier archivo del guion (no solo consejo y cap)', () => {
  const b = readFileSync('scripts/build.mjs', 'utf8');
  assert.match(b, /guion as guionAbuelo/);
  assert.match(b, /\^\(\[a-z0-9-\]\+\)\\\.\(es\|en\)\\\.m4a\$/);
});
