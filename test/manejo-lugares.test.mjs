// Lugares nuevos para manejar (SPEC-manejo-lugares): el pueblo mágico. Lógica pura, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { MUNDOS, MUNDOS_EXTRA, esMundoExtra } from '../js/manejo/mundos.js';
import { lugarDeArgs, rutaPublica } from '../js/vistas/manejo-amigos.js';
import { cupoDe, lugarPublico, CUPO_PASEO } from '../functions/api/manejo/[[ruta]].js';

const TOPE = 118000;
const verts = (m) => m.pos.length / 3;
const pueblo = crearCiudad({ semilla: 7, estilo: 'pueblo' });
const ciudad = crearCiudad({ semilla: 7 });

test('catálogo: la ciudad sigue primero y el pueblo es un lugar extra con texto en los dos idiomas', () => {
  assert.equal(MUNDOS[0].id, 'ciudad');
  assert.ok(MUNDOS_EXTRA.includes('pueblo'));
  assert.ok(!MUNDOS_EXTRA.includes('ciudad'));
  for (const m of MUNDOS) {
    assert.match(m.id, /^[a-z]+$/);
    for (const k of ['es', 'en']) { assert.ok(m.nombre[k]?.length > 2, `${m.id} nombre ${k}`); assert.ok(m.descripcion[k]?.length > 10, `${m.id} descripción ${k}`); }
  }
  assert.equal(new Set(MUNDOS.map((m) => m.id)).size, MUNDOS.length, 'sin repetidos');
  assert.equal(esMundoExtra('pueblo'), true);
  for (const malo of ['ciudad', 'mar', 'pista', '', null, undefined, 'pueblo:x']) assert.equal(esMundoExtra(malo), false, String(malo));
});

test('pueblo: sin semáforos ni focos, se va despacio (30 en calles, 40 en la avenida)', () => {
  assert.equal(pueblo.estilo, 'pueblo');
  assert.equal(ciudad.estilo, 'ciudad');
  assert.equal(pueblo.cruces.filter((c) => c.semaforo).length, 0);
  assert.equal(pueblo.focos.length, 0);
  assert.ok(ciudad.cruces.some((c) => c.semaforo), 'la ciudad conserva sus semáforos');
  assert.ok(pueblo.cruces.some((c) => c.alto), 'en el pueblo hay ALTO en las esquinas');
  assert.equal(pueblo.limite, 30); assert.equal(pueblo.limiteAvenida, 40);
  for (const z of pueblo.zonas) assert.ok(z.limite === 30 || z.limite === 40, `zona con ${z.limite}`);
  assert.equal(ciudad.limite, 40); assert.equal(ciudad.limiteAvenida, 60);
});

test('pueblo: las mallas son válidas y caben en el tope de vértices', () => {
  for (const [nombre, m] of Object.entries(pueblo.mallas)) {
    assert.ok(verts(m) > 0, nombre);
    assert.ok(verts(m) < TOPE, `${nombre}: ${verts(m)}`);
    assert.equal(m.pos.length, m.nor.length, nombre);
    assert.equal(m.pos.length, m.col.length, nombre);
    let max = 0; for (const i of m.idx) if (i > max) max = i;
    assert.ok(max < verts(m), `${nombre}: índice fuera`);
    for (const v of m.pos) assert.ok(Number.isFinite(v), nombre);
  }
  assert.ok(verts(pueblo.mallas.calles) > verts(ciudad.mallas.calles), 'el empedrado tiene más piezas que el asfalto liso');
  assert.ok(pueblo.banquetas.length > 0, 'hay banquetas para que la gente camine');
});

test('pueblo: el mismo número da el mismo pueblo', () => {
  const otra = crearCiudad({ semilla: 7, estilo: 'pueblo' });
  assert.deepEqual(Array.from(otra.mallas.edificios.pos.slice(0, 300)), Array.from(pueblo.mallas.edificios.pos.slice(0, 300)));
  assert.equal(otra.cruces.length, pueblo.cruces.length);
});

test('salas: el pueblo se puede jugar con amigos y en las salas abiertas, con cupo de paseo', () => {
  assert.equal(lugarDeArgs(['pueblo']), 'pueblo');
  assert.equal(cupoDe('pueblo'), CUPO_PASEO);
  const ruta = rutaPublica('pueblo'); assert.ok(ruta);
  assert.equal(lugarPublico(ruta.split('/')), 'pueblo');
  assert.equal(lugarPublico(['pueblo', 'x']), null);
});

test('vista: el pueblo tiene su ruta, su botón en «Pasear» y su lugar en las salas', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /#\/manejar\/mundo\//);
  assert.match(v, /data-mundo=/);
  assert.match(v, /crearCiudad\(\{ semilla: 7, estilo: id \}\)/);
  assert.match(v, /u\('Pasear', 'Explore'\)/);
  assert.match(v, /role="radiogroup"[^>]*mj-mundos|mj-mundos[^>]*role="radiogroup"/);
});
