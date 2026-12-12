// Lugares nuevos para manejar (SPEC-manejo-lugares): el pueblo mágico y la carretera de montaña. Lógica pura, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { MUNDOS, MUNDOS_EXTRA, esMundoExtra, mundoDe } from '../js/manejo/mundos.js';
import { crearCarretera } from '../js/manejo/carretera.js';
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

// ------------------------------------------------------------------ carretera de montaña (§3)
const SIERRA = { estilo: 'montana', semilla: 7, origen: { id: 'sierra', nombre: { es: 'La sierra', en: 'The sierra' } }, destino: { id: 'pueblo', nombre: { es: 'Pueblo mágico', en: 'Magic town' } } };
const sierra = crearCarretera(SIERRA);
const fuera = (c, s, lado) => { const p = c.puntoEn(s); return [p.x + Math.cos(p.rumbo) * lado, p.z - Math.sin(p.rumbo) * lado]; };

test('montaña: está en el catálogo como carretera y se juega en salas', () => {
  assert.equal(mundoDe('montana').clase, 'carretera');
  assert.equal(mundoDe('pueblo').clase, 'ciudad');
  assert.equal(mundoDe('nada'), null);
  assert.ok(MUNDOS_EXTRA.includes('montana'));
  assert.equal(lugarDeArgs(['montana']), 'montana');
  assert.equal(cupoDe('montana'), CUPO_PASEO);
  assert.equal(lugarPublico(rutaPublica('montana').split('/')), 'montana');
});

test('montaña: 2,7 km de sierra con límites de 40 y 60, caseta y llegada al pueblo', () => {
  assert.equal(sierra.estilo, 'montana');
  assert.equal(sierra.largo, 2700); assert.equal(sierra.km, 2.7);
  const lims = new Set(sierra.tramos.map((t) => t.limite));
  assert.ok(lims.has(40) && lims.has(60), [...lims].join(','));
  for (const l of lims) assert.ok([20, 40, 60].includes(l), `límite ${l}`);
  assert.equal(sierra.tramos.filter((t) => t.limite === 40).length >= 4, true, 'hay varias curvas cerradas');
  assert.ok(sierra.caseta && Number.isFinite(sierra.caseta.s));
  assert.equal(sierra.destino.nombre.es, 'Pueblo mágico');
  assert.ok(sierra.senales.some((s) => s.tipo === 'curva'), 'hay señales de curva');
});

test('montaña: el túnel es recto, mide 110 m, tiene muros y su andén es camino', () => {
  const t = sierra.tunel;
  assert.equal(t.s1 - t.s0, 110);
  for (let s = t.s0; s < t.s1; s += 5) assert.ok(Math.abs(sierra.puntoEn(s).rumbo - sierra.puntoEn(s + 5).rumbo) < 1e-9, `curva en ${s}`);
  const mitad = (t.s0 + t.s1) / 2;
  assert.equal(sierra.superficie(...fuera(sierra, mitad, 7)), 'acotamiento', 'el andén no da aviso de tierra');
  for (const lado of [-1, 1]) {
    const [x, z] = fuera(sierra, mitad, lado * 8.05);
    assert.ok(sierra.cajas.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1), `muro del lado ${lado}`);
  }
  for (const sg of sierra.senales) assert.ok(!(sg.s > t.s0 && sg.s < t.s1), `señal dentro del túnel en ${sg.s}`);
});

test('montaña: dos miradores a la derecha, en recta, con piso firme y barandal', () => {
  assert.equal(sierra.miradores.length, 2);
  for (const mi of sierra.miradores) {
    assert.equal(mi.lado, 1);
    assert.ok(Math.abs(sierra.puntoEn(mi.s0).rumbo - sierra.puntoEn(mi.s1).rumbo) < 1e-9, 'el mirador está en una recta');
    assert.equal(sierra.superficie(...fuera(sierra, mi.s, 12)), 'acotamiento');
    assert.equal(sierra.superficie(...fuera(sierra, mi.s, -12)), 'tierra', 'del otro lado sí es tierra');
    const [x, z] = fuera(sierra, mi.s, 6.1 + 12 - 0.4);
    assert.ok(sierra.cajas.some((b) => x >= b.x0 - 0.1 && x <= b.x1 + 0.1 && z >= b.z0 - 0.1 && z <= b.z1 + 0.1), 'el barandal detiene');
    assert.ok(Math.abs(mi.s - sierra.caseta.s) > 150 && !(mi.s > sierra.tunel.s0 - 100 && mi.s < sierra.tunel.s1 + 100));
  }
  assert.ok(sierra.letreros.some((l) => /Mirador/.test(l.texto.es)) && sierra.letreros.some((l) => /Túnel/.test(l.texto.es)));
});

test('montaña: mallas válidas bajo el tope, el mismo número da la misma sierra, y las demás carreteras no cambian', () => {
  for (const [nombre, m] of Object.entries(sierra.mallas)) {
    assert.ok(verts(m) > 0 && verts(m) < 120000, `${nombre}: ${verts(m)}`);
    assert.equal(m.pos.length, m.nor.length); assert.equal(m.pos.length, m.col.length);
    let max = 0; for (const i of m.idx) if (i > max) max = i;
    assert.ok(max < verts(m), nombre);
    for (const v of m.pos) assert.ok(Number.isFinite(v), nombre);
  }
  const otra = crearCarretera(SIERRA);
  assert.deepEqual(Array.from(otra.mallas.detalles.pos.slice(0, 600)), Array.from(sierra.mallas.detalles.pos.slice(0, 600)));
  const normal = crearCarretera({ semilla: 7, origen: { id: 'a' }, destino: { id: 'b' }, km: 300 });
  assert.equal(normal.estilo, 'carretera'); assert.equal(normal.tunel, null); assert.deepEqual(normal.miradores, []);
  assert.ok(normal.tramos.some((t) => t.limite >= 80), 'las carreteras normales siguen a 80 y 110');
});

test('vista: la montaña sale de crearCarretera con estilo montaña y llega al pueblo', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /crearCarretera\(\{ estilo: 'montana'/);
  assert.match(v, /pasear: rutaMundo\('pueblo'\)/);
  assert.match(v, /!viaje && !carrera && !mar && !ruta\) mundo\.peatones/, 'en la sierra no hay banquetas ni personas');
  const e = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(e, /estilo === 'montana'/, 'la neblina de la sierra');
});
