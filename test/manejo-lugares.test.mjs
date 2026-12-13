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
  assert.match(v, /crearCarretera\(\{ estilo: id,/, 'cada carretera del catálogo sale con el estilo de su id');
  assert.match(v, /montana: \{\s*de: \{ id: 'sierra'[^\n]*a: \{ id: 'pueblo'[^\n]*pasear: 'pueblo'/);
  assert.match(v, /!viaje && !carrera && !mar && !ruta\) mundo\.peatones/, 'en la sierra no hay banquetas ni personas');
  const e = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(e, /estilo === 'montana'/, 'la neblina de la sierra');
});

// ------------------------------------------------------------------------------------------------ desierto y dunas (§4)
const DESIERTO = { estilo: 'desierto', semilla: 7, origen: { id: 'desierto', nombre: { es: 'El desierto', en: 'The desert' } }, destino: { id: 'bahia', nombre: { es: 'La bahía', en: 'The bay' } } };
const desierto = crearCarretera(DESIERTO);

test('desierto: está en el catálogo como carretera y se juega en salas', () => {
  assert.equal(mundoDe('desierto').clase, 'carretera');
  assert.ok(MUNDOS_EXTRA.includes('desierto'));
  assert.equal(lugarDeArgs(['desierto']), 'desierto');
  assert.equal(cupoDe('desierto'), CUPO_PASEO);
  assert.equal(lugarPublico(rutaPublica('desierto').split('/')), 'desierto');
});

test('desierto: 3,2 km de paisaje de desierto, con caseta, rectas de 110 y llegada a la bahía', () => {
  assert.equal(desierto.estilo, 'desierto');
  assert.equal(desierto.largo, 3200); assert.equal(desierto.km, 3.2);
  assert.deepEqual(desierto.paisaje, ['desierto', 'desierto']);
  assert.equal(desierto.costa, null); assert.equal(desierto.tunel, null); assert.deepEqual(desierto.miradores, []);
  const lims = new Set(desierto.tramos.map((t) => t.limite));
  for (const l of lims) assert.ok([20, 40, 50, 60, 80, 110].includes(l), `límite ${l}`);
  assert.ok(lims.has(110) && lims.has(50) && lims.has(20), [...lims].join(','));
  for (const t of desierto.tramos) if (t.limite !== 20) assert.ok(t.s1 - t.s0 >= 100, `tramo corto ${t.s0}-${t.s1}`);
  assert.equal(desierto.destino.nombre.es, 'La bahía');
});

test('desierto: la zona de dunas es recta, va a 50 km/h, con su letrero, arena en el camino y estacas amarillas', () => {
  const z = desierto.dunas;
  assert.equal(z.limite, 50);
  assert.ok(z.s1 - z.s0 >= 500, 'la zona mide al menos medio kilómetro');
  for (let s = z.s0; s < z.s1; s += 5) assert.ok(Math.abs(desierto.puntoEn(s).rumbo - desierto.puntoEn(s + 5).rumbo) < 1e-9, `curva en ${s}`);
  for (let s = z.s0; s < z.s1; s += 25) assert.equal(desierto.tramos.find((t) => s >= t.s0 && s < t.s1).limite, 50, `a ${s} m`);
  const avisa = desierto.senales.find((sg) => sg.tipo === 'velocidad' && sg.valor === 50 && sg.sentido === 1);
  assert.ok(avisa && avisa.s >= z.s0 && avisa.s < z.s0 + 30, 'la señal de 50 está al entrar a las dunas');
  const letrero = desierto.letreros.find((l) => /dunas/.test(l.texto.es));
  assert.ok(letrero && letrero.s < z.s0 && /dunes/i.test(letrero.texto.en));
  assert.equal(desierto.superficie(...fuera(desierto, (z.s0 + z.s1) / 2, 1.8)), 'asfalto', 'con arena encima sigue siendo camino');
  // la malla de la carretera trae color de arena entre la orilla del carril y el acotamiento dentro de la zona
  const c = desierto.mallas.carretera; let arena = 0;
  for (let i = 0; i < c.col.length; i += 3) if (Math.abs(c.col[i] - 0.86) < 0.08 && Math.abs(c.col[i + 1] - 0.75) < 0.08 && Math.abs(c.col[i + 2] - 0.56) < 0.08) arena++;
  assert.ok(arena > 200, `vértices de arena: ${arena}`);
});

test('desierto: un parador a la derecha, en recta, con piso firme, palapa y mesa que detienen, y su letrero', () => {
  assert.equal(desierto.paradores.length, 1);
  const pa = desierto.paradores[0];
  assert.equal(pa.lado, 1);
  assert.ok(Math.abs(desierto.puntoEn(pa.s0).rumbo - desierto.puntoEn(pa.s1).rumbo) < 1e-9, 'el parador está en una recta');
  assert.equal(desierto.superficie(...fuera(desierto, pa.s, 10)), 'acotamiento');
  assert.equal(desierto.superficie(...fuera(desierto, pa.s, -10)), 'tierra');
  const [x, z] = fuera(desierto, pa.s, 6.1 + 7);
  assert.ok(desierto.cajas.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1), 'la mesa de la palapa detiene');
  assert.ok(Math.abs(pa.s - desierto.caseta.s) > 150 && pa.s1 < desierto.dunas.s0);
  assert.ok(desierto.letreros.some((l) => /Parador/.test(l.texto.es) && l.s < pa.s0));
  for (const sg of desierto.senales) if (sg.sentido > 0) assert.ok(!(sg.s > pa.s0 - 16 && sg.s < pa.s1 + 16), `señal encima del parador en ${sg.s}`);
});

test('desierto: mallas válidas bajo el tope y el mismo número da el mismo desierto', () => {
  for (const [nombre, m] of Object.entries(desierto.mallas)) {
    assert.ok(verts(m) > 0 && verts(m) < 120000, `${nombre}: ${verts(m)}`);
    assert.equal(m.pos.length, m.nor.length); assert.equal(m.pos.length, m.col.length);
    let max = 0; for (const i of m.idx) if (i > max) max = i;
    assert.ok(max < verts(m), nombre);
    for (const v of m.pos) assert.ok(Number.isFinite(v), nombre);
  }
  const otra = crearCarretera(DESIERTO);
  assert.deepEqual(Array.from(otra.mallas.suelo.pos.slice(0, 900)), Array.from(desierto.mallas.suelo.pos.slice(0, 900)));
  assert.deepEqual(otra.tramos, desierto.tramos);
});

test('vista: el desierto tiene su ruta, su texto honesto y su llegada; la escena le da su aire de arena', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /desierto: \{\s*de: \{ id: 'desierto'[^\n]*a: \{ id: 'bahia'/);
  assert.match(v, /lugarMundo === 'desierto' \? u\('Cruza el desierto[^']*dibujada con código: no es ninguna carretera real/);
  const e = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(e, /estilo === 'desierto'/);
});

// ------------------------------------------------------------------------------------------------ malecón de playa (§5)
const MALECON = { estilo: 'malecon', semilla: 7, origen: { id: 'bahia', nombre: { es: 'La bahía', en: 'The bay' } }, destino: { id: 'faro', nombre: { es: 'Punta del Faro', en: 'Lighthouse Point' } } };
const malecon = crearCarretera(MALECON);
const dentroDe = (c, x, z) => c.some((b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);

test('malecón: está en el catálogo como carretera y se juega en salas', () => {
  assert.equal(mundoDe('malecon').clase, 'carretera');
  assert.ok(MUNDOS_EXTRA.includes('malecon'));
  assert.equal(lugarDeArgs(['malecon']), 'malecon');
  assert.equal(cupoDe('malecon'), CUPO_PASEO);
  assert.equal(lugarPublico(rutaPublica('malecon').split('/')), 'malecon');
});

test('malecón: 2,2 km junto al mar (a la derecha), a 40 km/h todo el camino, sin caseta, de la bahía a Punta del Faro', () => {
  assert.equal(malecon.estilo, 'malecon');
  assert.equal(malecon.largo, 2200); assert.equal(malecon.km, 2.2);
  assert.equal(malecon.costa, 'der');
  assert.equal(malecon.caseta, null);
  assert.ok(!malecon.senales.some((sg) => sg.tipo === 'caseta') && !malecon.letreros.some((l) => /Caseta/.test(l.texto.es)));
  assert.deepEqual(malecon.tramos, [{ s0: 0, s1: 2200, limite: 40 }]);
  assert.ok(malecon.senales.filter((sg) => sg.tipo === 'velocidad' && sg.valor === 40).length >= 3, 'el 40 se recuerda varias veces');
  assert.equal(malecon.origen.nombre.es, 'La bahía'); assert.equal(malecon.destino.nombre.es, 'Punta del Faro');
  assert.ok(malecon.mallas.mar && verts(malecon.mallas.mar) > 1000, 'hay mar');
});

test('malecón: cuatro cruces peatonales en recta, cada uno con un tope de cada lado, su señal y un letrero que lo enseña', () => {
  const { cruces, muelle } = malecon.malecon;
  assert.equal(cruces.length, 4);
  for (const c of cruces) {
    assert.ok(Math.abs(malecon.puntoEn(c - 20).rumbo - malecon.puntoEn(c + 20).rumbo) < 1e-9, `el cruce de ${c} está en recta`);
    for (const dS of [-9, 9]) for (const lado of [-1.8, 1.8]) assert.ok(dentroDe(malecon.topes, ...fuera(malecon, c + dS, lado)), `tope en ${c + dS}, carril ${lado}`);
    assert.ok(malecon.senales.some((sg) => sg.tipo === 'peatones' && sg.sentido === 1 && sg.s > c - 60 && sg.s < c - 20), `señal antes del cruce ${c}`);
  }
  assert.ok(malecon.topes.length >= 8);
  const letrero = malecon.letreros.find((l) => /Cruce peatonal/.test(l.texto.es));
  assert.ok(letrero && letrero.s < cruces[0] && /Crosswalk/.test(letrero.texto.en));
  assert.ok(muelle > cruces[1] && muelle < cruces[2], 'el muelle queda entre dos cruces');
  // las rayas blancas de la cebra cruzan el camino
  const c = malecon.mallas.carretera; let blancos = 0;
  for (let i = 0; i < c.col.length; i += 3) if (Math.abs(c.pos[i + 1] - 0.03) < 1e-4 && c.col[i] > 0.9 && c.col[i + 1] > 0.9 && c.col[i + 2] > 0.88) blancos++;
  assert.ok(blancos >= 4 * 10 * 4, `vértices blancos de la cebra: ${blancos}`);
});

test('malecón: el camino queda libre, el paseo es banqueta y el pretil detiene antes de la playa', () => {
  for (let s = 0; s <= malecon.largo; s += 2) for (const lado of [-5, -1.8, 1.8, 5]) assert.ok(!dentroDe(malecon.cajas, ...fuera(malecon, s, lado)), `algo estorba en ${s}, ${lado}`);
  const [px, pz] = fuera(malecon, 500, 10);
  assert.equal(malecon.superficie(px, pz), 'tierra', 'el paseo no es para el carro');
  // el pretil choca en cuadritos: entre uno y otro no cabe un carro (ningún hueco de más de 1,5 m)
  let hueco = 0, mayor = 0;
  for (let s = 0; s <= malecon.largo; s += 0.25) {
    hueco = dentroDe(malecon.cajas, ...fuera(malecon, s, 6.1 + 8 - 0.15)) ? 0 : hueco + 0.25;
    mayor = Math.max(mayor, hueco);
  }
  assert.ok(mayor <= 1.5, `hueco en el pretil de ${mayor} m`);
});

test('malecón: muelle, faro y hoteles en las mallas, válidas bajo el tope, y el mismo número da el mismo malecón', () => {
  for (const [nombre, m] of Object.entries(malecon.mallas)) {
    assert.ok(verts(m) > 0 && verts(m) < 120000, `${nombre}: ${verts(m)}`);
    assert.equal(m.pos.length, m.nor.length); assert.equal(m.pos.length, m.col.length);
    let max = 0; for (const i of m.idx) if (i > max) max = i;
    assert.ok(max < verts(m), nombre);
    for (const v of m.pos) assert.ok(Number.isFinite(v), nombre);
  }
  const d = malecon.mallas.detalles; let techoFaro = 0, alto = 0;
  for (let i = 1; i < d.pos.length; i += 3) { if (Math.abs(d.pos[i] - 23.3) < 0.01) techoFaro++; if (d.pos[i] > 20) alto++; }
  assert.ok(techoFaro > 0, 'la punta del faro');
  assert.ok(alto > 30, 'los hoteles y el faro se ven de lejos');
  const otra = crearCarretera(MALECON);
  assert.deepEqual(Array.from(otra.mallas.detalles.pos.slice(0, 900)), Array.from(d.pos.slice(0, 900)));
  assert.deepEqual(otra.malecon, malecon.malecon);
});

test('vista: el desierto sigue al malecón y el malecón a la lancha; texto honesto y su aire de mar', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /desierto: \{\s*de: \{ id: 'desierto'[^\n]*pasear: 'malecon'/);
  assert.match(v, /malecon: \{\s*de: \{ id: 'bahia'[^\n]*a: \{ id: 'faro'[^\n]*pasear: 'mar'/);
  assert.match(v, /id === 'mar' \? '#\/manejar\/mar'/);
  assert.match(v, /lugarMundo === 'malecon' \? u\('Recorre el malecón[^']*dibujado con código: no es ningún malecón real/);
  const e = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(e, /estilo === 'malecon'/);
});

// ------------------------------------------------------------------------------------------------ zona arqueológica (§6)
const RUINAS = { estilo: 'arqueologica', semilla: 7, origen: { id: 'valle', nombre: { es: 'El valle', en: 'The valley' } }, destino: { id: 'piramides', nombre: { es: 'Las pirámides', en: 'The pyramids' } } };
const ruinas = crearCarretera(RUINAS);

test('zona arqueológica: está en el catálogo como carretera, con texto en los dos idiomas, y se juega en salas', () => {
  const m = mundoDe('arqueologica');
  assert.equal(m.clase, 'carretera');
  assert.ok(m.nombre.es && m.nombre.en && m.descripcion.es && m.descripcion.en && m.icono);
  assert.ok(MUNDOS_EXTRA.includes('arqueologica') && esMundoExtra('arqueologica'));
  assert.equal(lugarDeArgs(['arqueologica']), 'arqueologica');
  assert.equal(cupoDe('arqueologica'), CUPO_PASEO);
  assert.equal(lugarPublico(rutaPublica('arqueologica').split('/')), 'arqueologica');
});

test('zona arqueológica: 2,6 km de valle con milpas, caseta y llegada a Las pirámides', () => {
  assert.equal(ruinas.estilo, 'arqueologica');
  assert.equal(ruinas.largo, 2600); assert.equal(ruinas.km, 2.6);
  assert.deepEqual(ruinas.paisaje, ['valle', 'valle']);
  assert.equal(ruinas.costa, null); assert.equal(ruinas.tunel, null); assert.equal(ruinas.dunas, null); assert.equal(ruinas.malecon, null);
  assert.ok(ruinas.caseta && ruinas.caseta.s > 0, 'tiene caseta');
  assert.equal(ruinas.destino.nombre.es, 'Las pirámides');
  for (const t of ruinas.tramos) assert.ok([20, 40, 60, 80, 110].includes(t.limite), `límite ${t.limite}`);
  // milpa: los surcos verdes del valle (triángulos con la punta a 1,1-1,6 m), muchos
  const p = ruinas.mallas.paisaje; let surcos = 0;
  for (let i = 0; i < p.col.length; i += 3) if (p.col[i + 1] > p.col[i] * 1.15 && p.col[i + 1] > p.col[i + 2] * 1.4 && p.pos[i + 1] > 1.05 && p.pos[i + 1] < 1.7) surcos++;
  assert.ok(surcos > 400, `vértices de milpa: ${surcos}`);
});

test('zona arqueológica: estacionamiento a la derecha en la recta de la entrada, con piso firme, mercado y mirador', () => {
  const e = ruinas.ruinas.estacionamiento;
  assert.equal(e.lado, 1);
  assert.ok(e.s1 - e.s0 >= 60 && e.s0 > ruinas.largo - 300 && e.s1 < ruinas.meta.s, 'antes de la meta, en la entrada');
  assert.ok(Math.abs(ruinas.puntoEn(e.s0 - 14).rumbo - ruinas.puntoEn(e.s1 + 14).rumbo) < 1e-9, 'en recta');
  assert.equal(ruinas.superficie(...fuera(ruinas, e.s, 12)), 'acotamiento', 'el estacionamiento es piso firme');
  assert.equal(ruinas.superficie(...fuera(ruinas, e.s, -12)), 'tierra');
  assert.deepEqual(ruinas.paradas.map((q) => q.tipo).sort(), ['artesanias', 'piramide']);
  for (const q of ruinas.paradas) assert.ok(!dentroDe(ruinas.cajas, q.x, q.z), `${q.tipo}: el lugar para orillarse está libre`);
  // los puestos del mercado detienen; las señales no quedan encima del estacionamiento
  assert.ok(dentroDe(ruinas.cajas, ...fuera(ruinas, e.s0 + 15, 6.1 + 12 - 1.6)), 'el puesto de en medio detiene');
  for (const sg of ruinas.senales) if (sg.sentido > 0) assert.ok(!(sg.s > e.s0 - 16 && sg.s < e.s1 + 16), `señal encima del estacionamiento en ${sg.s}`);
  assert.ok(ruinas.letreros.some((l) => /Zona arqueológica/.test(l.texto.es) && /ruins/i.test(l.texto.en) && l.s < e.s0));
  assert.ok(ruinas.lamparas.length >= 2, 'de noche se enciende');
});

test('zona arqueológica: dos pirámides inventadas que detienen y se ven de lejos, lejos del camino', () => {
  const ps = ruinas.ruinas.piramides;
  assert.equal(ps.length, 2);
  const [grande, chica] = ps;
  assert.ok(grande.alto >= 15 && grande.medio >= 18, 'la grande');
  assert.ok(chica.alto < grande.alto && chica.medio < grande.medio, 'la chica');
  for (const q of ps) {
    assert.ok(dentroDe(ruinas.cajas, q.x, q.z), 'su base detiene');
    const pr = ruinas.proyectar(q.x, q.z);
    assert.ok(Math.abs(pr.lado) - q.medio * Math.SQRT2 > 12 || pr.s >= ruinas.largo, 'no invade el camino');
  }
  const d = ruinas.mallas.detalles; let alto = 0;
  for (let i = 1; i < d.pos.length; i += 3) if (d.pos[i] > 15) alto++;
  assert.ok(alto > 40, `la pirámide grande se ve de lejos (${alto})`);
});

test('zona arqueológica: mallas válidas bajo el tope, el mismo número da la misma zona y las demás carreteras no cambian', () => {
  for (const [nombre, m] of Object.entries(ruinas.mallas)) {
    assert.ok(verts(m) > 0 && verts(m) < 120000, `${nombre}: ${verts(m)}`);
    assert.equal(m.pos.length, m.nor.length); assert.equal(m.pos.length, m.col.length);
    let max = 0; for (const i of m.idx) if (i > max) max = i;
    assert.ok(max < verts(m), nombre);
    for (const v of m.pos) assert.ok(Number.isFinite(v), nombre);
  }
  const otra = crearCarretera(RUINAS);
  assert.deepEqual(Array.from(otra.mallas.detalles.pos.slice(-900)), Array.from(ruinas.mallas.detalles.pos.slice(-900)));
  assert.deepEqual(otra.ruinas, ruinas.ruinas);
  for (const o of [DESIERTO, MALECON]) assert.equal(crearCarretera(o).ruinas, null);
});

test('vista: la zona tiene su ruta, su texto honesto y su llegada; la escena le da su aire de valle', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /arqueologica: \{\s*de: \{ id: 'valle'[^\n]*a: \{ id: 'piramides'[^\n]*pasear: 'pueblo'/);
  assert.match(v, /lugarMundo === 'arqueologica' \? u\('Cruza el valle[^']*dibujada con código: no es ninguna zona arqueológica real/);
  const e = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(e, /estilo === 'arqueologica'/);
});
