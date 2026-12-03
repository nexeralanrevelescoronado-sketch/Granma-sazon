// «Rondas» (etapa 3 de «Jugar juntos»): letra, cómo se juegan y melodía propia, validadas compás por compás y sílaba por nota,
// con la autoría dicha con honestidad, sin dinero ni cosas feas, sin el muñeco ni la rima de la televisión, y bien conectadas
// (ruta, datos, núcleo sin internet, créditos, la entrada desde «Jugar juntos» y el audio sin duplicarse).
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { REGISTRO } from '../js/creditos.js';
import { svgRemendin } from '../js/remendin.js';
import { TONADAS, armar, hz, pico, MAESTRO } from '../js/musica.js';
import { revisar, renglones, silabasDe, textoDe, compasesDe, tonadaDe, duracionDe, silabasPosibles, TOPES, clasesDelAcorde, tiemposDeRenglones, renglonEn } from '../js/rondas.js';
const R = join(dirname(fileURLToPath(import.meta.url)), '..'), lee = (f) => readFileSync(join(R, f), 'utf8');
const D = JSON.parse(lee('scripts/datos/rondas.json'));
const pal = (lista) => new RegExp(`(?<!\\p{L})(${lista.replace(/\+/g, '\\p{L}*')})(?!\\p{L})`, 'iu');
const FEO = pal('venen+|muert+|sangr+|guerra+|batalla+|soldado+|borrach+|diabl+|ahog+|droga+|poison+|blood+|war|battle+|soldier+|drunk+|devil+|drown+|drug+|devor+|mied+|susto+|asust+|terror+|scar+|fear+|fright+|me los voy a comer|te voy a comer|eat you|eat them');
const APUESTA = pal('apuest+|apost+|dinero|pesos?|billetes?|monedas?|paga+|pagó|cobr+|bet|bets|betting|gambl+|money|cash|pay+|premio+|prize+');
const CULPA = pal('tont+|burr+|inútil+|perdedor+|fracas+|vergüenza|arrepent+|castig+|stupid|dumb|loser+|shame+|punish+|regret+');
const textos = []; (function junta(o, ruta) { if (o && typeof o === 'object' && typeof o.es === 'string' && typeof o.en === 'string') { textos.push({ ruta, es: o.es, en: o.en }); for (const [k, v] of Object.entries(o)) if (k !== 'es' && k !== 'en') junta(v, `${ruta}.${k}`); } else if (Array.isArray(o)) o.forEach((x, i) => junta(x, `${ruta}[${i}]`)); else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) junta(v, `${ruta}.${k}`); })(D, 'rondas');
const IDS = ['aserrin-aserran', 'zapatito-blanco', 'que-llueva', 'el-patio-de-mi-casa', 'acitron', 'a-la-rueda-de-san-miguel', 'dona-blanca', 'el-lobo', 'remendin'];
const CLAVES = ['cuantos', 'cuidado', 'icono', 'id', 'juntos', 'letra', 'material', 'nombre', 'origen', 'pasos', 'recuerdo', 'tambien', 'tonada', 'variantes'];
const semitonos = (a, b) => Math.round(12 * Math.log2(hz(b) / hz(a)));
const notasDe = (r) => compasesDe(r.tonada.melodia).flat().filter(([n]) => n !== '—').map(([n]) => n);

test('rondas: nueve rondas completas, cada una con su forma y su ícono', () => {
  assert.deepEqual(D.rondas.map((r) => r.id), IDS);
  assert.ok(D.intro.es && D.intro.en);
  for (const r of D.rondas) {
    assert.deepEqual(Object.keys(r).sort(), CLAVES, r.id);
    assert.ok(r.letra.length >= 3 && r.pasos.length >= 4 && r.variantes.length >= 2, `${r.id}: letra, pasos y variantes`);
    for (const v of r.variantes) assert.ok(v.nombre.es && v.nombre.en && v.es && v.en, `${r.id}: variante completa`);
    for (const l of r.letra) assert.deepEqual(Object.keys(l).sort(), ['en', 'es', 's'], `${r.id}: renglón`);
    assert.ok(r.icono.length > 0 && !/\s/.test(r.icono));
  }
  assert.equal(new Set(D.rondas.map((r) => r.icono)).size, D.rondas.length, 'cada ronda su ícono');
});
test('rondas: todo en español e inglés, completo y con puntuación', () => {
  assert.ok(textos.length >= 150, `${textos.length} textos`);
  for (const t of textos) for (const k of ['es', 'en']) { assert.ok(typeof t[k] === 'string' && t[k].trim() === t[k] && t[k].length >= 3, `${t.ruta}.${k}`); assert.ok(!/\s{2}|\n/.test(t[k]), `${t.ruta}.${k}: dobles espacios`); }
  for (const t of textos.filter((x) => /\.(pasos|variantes)\[\d+\]$|\.(cuidado|juntos|origen|recuerdo|tambien)$/.test(x.ruta))) for (const k of ['es', 'en']) assert.match(t[k], /[.!?»)…]$/, `${t.ruta}.${k} termina con punto`);
  for (const t of textos) assert.ok(!/\b(don't|can't|isn't|won't|it's|let's|that's|there's|I'm)\b/i.test(t.en), `${t.ruta}: sin contracciones`);
});
test('rondas: la letra y la melodía encajan, sílaba por nota y compás por compás', () => {
  for (const r of D.rondas) assert.deepEqual(revisar(r), [], r.id);
  for (const r of D.rondas) { const x = renglones(r); assert.equal(x.length, r.letra.length, r.id); for (const l of x) assert.equal(l.notas.length, l.silabas.length, `${r.id} renglón ${l.i + 1}`); }
});
test('rondas: el revisor muerde (cada tipo de error se detecta)', () => {
  const r0 = D.rondas.find((r) => r.id === 'aserrin-aserran'), copia = () => JSON.parse(JSON.stringify(r0));
  const sinSilaba = copia(); sinSilaba.letra[0].s = 'A-se-rrín a-se'; assert.ok(revisar(sinSilaba).some((m) => /sílabas y/.test(m)), 'una sílaba de menos');
  const otroTexto = copia(); otroTexto.letra[0].es = 'Aserrín, aserrón'; assert.ok(revisar(otroTexto).some((m) => /no es lo que se lee/.test(m)), 'lo cantado no es lo escrito');
  const largo = copia(); largo.tonada.melodia = largo.tonada.melodia.replace('E5:2 G5:1 E5:3', 'E5:2 G5:1 E5:4'); assert.ok(revisar(largo).some((m) => /mide/.test(m)), 'un compás largo');
  const corto = copia(); corto.tonada.melodia = corto.tonada.melodia.replace('E5:2 G5:1 E5:3', 'E5:2 G5:1 E5:2'); assert.ok(revisar(corto).some((m) => /mide/.test(m)), 'un compás corto');
  const lineas = copia(); lineas.tonada.lineas = [2, 2, 2, 1]; assert.ok(revisar(lineas).some((m) => /suma/.test(m)), 'renglones que no suman los compases');
  const nota = copia(); nota.tonada.melodia = nota.tonada.melodia.replace('E5:2 G5:1', 'H5:2 G5:1'); assert.ok(revisar(nota).some((m) => /nota rara/.test(m)), 'una nota que no existe');
  const sinLetra = copia(); sinLetra.letra.pop(); assert.ok(revisar(sinLetra).some((m) => /renglones/.test(m)), 'faltó un renglón de letra');
  const acorde = copia(); acorde.tonada.acordes = acorde.tonada.acordes.replace('C G7', 'Z G7'); assert.ok(revisar(acorde).some((m) => /acorde desconocido/.test(m)), 'un acorde que no existe');
  const x1 = copia(); x1.tonada.pulso = 0.2; assert.ok(revisar(x1).some((m) => /sílabas por segundo/.test(m)), 'demasiado rápido para cantar');
  const x2 = copia(); x2.letra[0].s = 'Ase-rrín a-se-rrán'; assert.ok(revisar(x2).some((m) => /«Ase-rrín» se separa en 2/.test(m)), 'una palabra con sílabas de menos');
  const x3 = copia(); x3.letra[1].s = 'los ma-de-ros de San Ju-an'; assert.ok(revisar(x3).some((m) => /sílabas y/.test(m)), 'una sílaba de más');
  const x4 = copia(); x4.letra[1].s = 'los ma-de-ros de San Juan'; assert.deepEqual(revisar(x4).filter((m) => /renglón 2/.test(m)), [], 'la separación buena no da avisos');
  const x5 = copia(); x5.tonada.melodia = x5.tonada.melodia.replace('E5:2 G5:1 E5:3', 'E5:2 B3:1 E5:3'); assert.ok(revisar(x5).some((m) => /salto de/.test(m)), 'un salto que no se canta');
  const x6 = copia(); x6.tonada.melodia = 'C4:1 G4:1 C5:1 G5:1 C4:1 G4:1 | ' + x6.tonada.melodia.split('|').slice(1).join('|'); assert.ok(revisar(x6).some((m) => /saltos grandes seguidos|salto de/.test(m)), 'muchos saltos grandes seguidos');
  const x7 = copia(); x7.tonada.melodia = x7.tonada.melodia.replace('E5:2 G5:1 E5:3', 'F5:2 G5:1 E5:3'); assert.ok(revisar(x7).some((m) => /tiempo fuerte y no es del acorde C/.test(m)), 'una nota ajena al acorde en tiempo fuerte (se oye desafinada)');
  const x8 = copia(); x8.tonada.melodia = x8.tonada.melodia.replace('E5:2 G5:1 E5:3', 'E5:2 F#5:1 E5:3'); assert.ok(revisar(x8).some((m) => /contra el bajo «C3» hace tritono/.test(m)), 'un tritono contra el bajo');
  assert.deepEqual([...clasesDelAcorde('G7')].sort((a, b) => a - b), [2, 5, 8, 10], 'G7 = Sol, Si, Re y Fa (la quinta cuenta aunque no se toque)');
  assert.deepEqual(silabasPosibles('pilar'), [2, 2]); assert.deepEqual(silabasPosibles('que'), [1, 1]); assert.deepEqual(silabasPosibles('ahí'), [2, 2]); assert.ok(TOPES.silabasPorSegundo <= 4.5);
  assert.deepEqual(silabasDe('A-se-rrín a-se-rrán'), ['A', 'se', 'rrín', 'a', 'se', 'rrán']); assert.equal(textoDe('A-se-rrín a-se-rrán'), 'Aserrín aserrán');
});
test('rondas: las melodías se pueden cantar (rango corto, saltos chicos, terminan en su nota de casa) y se oyen sin saturar', () => {
  for (const r of D.rondas) {
    const ns = notasDe(r), hzs = ns.map(hz), alto = ns[hzs.indexOf(Math.max(...hzs))], bajo = ns[hzs.indexOf(Math.min(...hzs))];
    assert.ok(semitonos(bajo, alto) <= 14, `${r.id}: rango de ${semitonos(bajo, alto)} semitonos (${bajo} a ${alto})`);
    assert.ok(hz(bajo) >= hz('A4') && hz(alto) <= hz('D6'), `${r.id}: entre La4 y Re6, donde canta una un rango cómodo para cantar en familia (${bajo} a ${alto})`);
    for (let i = 1; i < ns.length; i++) assert.ok(Math.abs(semitonos(ns[i - 1], ns[i])) <= 9, `${r.id}: salto de ${ns[i - 1]} a ${ns[i]}`);
    const ultima = ns.at(-1), casa = r.tonada.acordes.split(/\s+/).at(-1), raiz = casa.replace(/m$|7$/g, '');
    assert.equal(ultima.replace(/\d/, ''), raiz, `${r.id}: termina en la nota de casa (${raiz}), no en ${ultima}`);
    const t = tonadaDe(r), p = pico(t) * MAESTRO; assert.ok(p >= 0.4 && p <= 0.8, `${r.id}: pico de ${p.toFixed(2)}`);
    assert.ok(duracionDe(r) >= 3 && duracionDe(r) <= 20, `${r.id}: una vuelta dura ${duracionDe(r)} s`);
  }
});
test('rondas: las melodías son propias (no se parecen entre sí ni a las demás de la app)', () => {
  const huella = (ns) => ns.slice(1).map((n, i) => semitonos(ns[i], n));
  const ventanas = (ns, k) => { const h = huella(ns), v = []; for (let i = 0; i + k <= h.length; i++) v.push(h.slice(i, i + k).join(',')); return v; };
  const propias = new Map(); for (const r of D.rondas) propias.set(r.id, notasDe(r));
  const ajenas = TONADAS.map((t) => ({ id: t.id, ns: armar(t).sonidos.filter((s) => s.voz !== 'bajo' && s.voz !== 'acorde').map((s) => s.f) }));
  const K = 7, K_RONDAS = 6;       // contra las demás melodías de la app: siete intervalos seguidos iguales (ocho notas); entre las propias rondas, más estricto: seis (siete notas; con cinco chocan hasta las escalas más simples)
  const ids = [...propias.keys()];
  for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) {
    const A = new Set(ventanas(propias.get(ids[a]), K_RONDAS)); for (const v of ventanas(propias.get(ids[b]), K_RONDAS)) assert.ok(!A.has(v), `${ids[a]} y ${ids[b]} comparten un tramo`);
  }
  const semi = (f) => Math.round(12 * Math.log2(f / 440)), difs = (h) => h.slice(1).map((x, i) => x - h[i]);
  for (const [id, ns] of propias) {
    const A = new Set(ventanas(ns, K));
    for (const o of ajenas) { const d = difs(o.ns.map(semi)); for (let i = 0; i + K <= d.length; i++) assert.ok(!A.has(d.slice(i, i + K).join(',')), `${id} comparte un tramo con ${o.id}`); }
  }
  // y nada de la melodía de «Pin Pon» ni del muñeco de la televisión: ni el nombre, ni su rima de asearse
  const todo = JSON.stringify(D).toLowerCase(); assert.ok(!/pin ?pon/.test(todo), 'sin «Pin Pon»');
  const muneco = JSON.stringify(D.rondas.find((r) => r.id === 'remendin').letra).toLowerCase(); assert.ok(!/jabón|peine|marfil|carita|acuesta|dormir|cartón|guapo/.test(muneco), 'la rima del muñeco no copia la de la televisión');
});
test('rondas: sin dinero, sin cosas feas, sin burlas y con las canciones que no entran fuera', () => {
  for (const t of textos) for (const k of ['es', 'en']) {
    assert.ok(!APUESTA.test(t[k]), `${t.ruta}.${k}: habla de dinero o apuestas → «${t[k]}»`);
    assert.ok(!FEO.test(t[k]), `${t.ruta}.${k}: suena feo → «${t[k]}»`);
    assert.ok(!CULPA.test(t[k]), `${t.ruta}.${k}: culpa o burla → «${t[k]}»`);
  }
  const todo = JSON.stringify(D).toLowerCase(); assert.ok(!/a la orilla de un palmar/.test(todo), '«A la orilla de un palmar» es una canción de adultos sin juego: no entra');
  assert.ok(!/ni[ñn]o?s? cuando|ladr[oó]n/.test(todo), 'sin ladrones ni sustos');
});
test('rondas: la letra se queda como es (no pasa por el cambio de «mijo» a «mija») y Granma sí habla con cariño', () => {
  for (const r of D.rondas) { for (const l of r.letra) for (const k of ['es', 'en', 's']) assert.ok(!/mij[oa]/i.test(l[k]), `${r.id}: la letra lleva «mijo»`); assert.match(r.recuerdo.es, /mijo|mija/i, `${r.id}: el recuerdo de Granma`); }
  assert.match(lee('js/datos.js'), /CON_TRATO = [^\n]*juegos-calle\|rondas\)/, 'el trato mijo/mija también llega a las rondas');
});
test('rondas: la autoría se dice con honestidad (tradición oral sin autor, melodía propia, nada comprobado de más)', () => {
  for (const r of D.rondas) {
    assert.match(r.origen.es, /Granma Sazón/, `${r.id}: dice qué es de Granma Sazón`); assert.match(r.origen.en, /Granma Sazón/, `${r.id}: (en)`);
    assert.match(r.origen.es, /melod[ií]a|tonada/i, `${r.id}: dice quién hizo la melodía`);
    if (r.id !== 'remendin') assert.match(r.origen.es, /tradici[oó]n|tradicional/i, `${r.id}: dice que la letra es tradicional`);
    assert.ok(!/(compuesta|escrita|inventada) por [A-ZÁÉÍÓÚ][a-záéíóú]+ [A-ZÁÉÍÓÚ]/.test(r.origen.es), `${r.id}: no atribuye autor sin fuente`);
    assert.ok(!/(siglo|1[0-9]{3}|20[0-2][0-9])/.test(r.origen.es.replace(/1909/g, '')), `${r.id}: sin fechas que no se comprobaron`);
  }
  // lo que no se pudo comprobar se dice
  for (const id of ['zapatito-blanco', 'acitron', 'dona-blanca']) assert.match(D.rondas.find((r) => r.id === id).origen.es, /no se (pudo|encontr)/i, `${id}: dice lo que no se pudo comprobar`);
  const lobo = D.rondas.find((r) => r.id === 'el-lobo').origen.es; assert.match(lobo, /no se usa ninguna canción de grabaciones comerciales/);
  const doc = lee('docs/DERECHOS-Y-LICENCIAS.md'); assert.match(doc, /Etapa 3: rondas/); assert.match(doc, /A la orilla de un palmar/); assert.match(doc, /Remendín/);
});
test('rondas: cada ronda tiene su renglón en los créditos y el registro dice lo mismo que el documento', () => {
  const ids = new Set(REGISTRO.map((c) => c.id));
  for (const r of D.rondas) { assert.ok(ids.has(`ronda-${r.id}`), `falta el crédito de ${r.id}`); const c = REGISTRO.find((x) => x.id === `ronda-${r.id}`); assert.equal(c.grupo, 'textos'); assert.match(c.estatus.es, /Sin grabaciones ni arreglos de nadie/); assert.match(c.autoria.es, /Granma Sazón/); }
  assert.match(lee('CREDITS.md'), /Ronda: Aserrín, aserrán/);
});
test('rondas: conectadas (ruta, datos, núcleo sin internet, entrada desde «Jugar juntos») y con el audio bien cuidado', () => {
  assert.match(lee('js/app.js'), /rondas: \(\) => import\('\.\/vistas\/rondas\.js'\)/); assert.match(lee('js/datos.js'), /export const rondas = \(\) => cargarJSON\('data\/rondas\.json'\)/);
  const b = lee('scripts/build.mjs'); assert.ok(b.includes("'juegos-calle', 'rondas']") && b.includes("'data/rondas.json'"), 'el build lo copia y lo mete al núcleo');
  const sw = lee('sw.js'); assert.ok(sw.includes('data/rondas.json') && sw.includes('js/rondas.js') && sw.includes('js/vistas/rondas.js'), 'funciona sin internet');
  assert.match(lee('js/vistas/juntos.js'), /href: '#\/rondas'/); assert.ok(lee('data/rondas.json').length > 1000, 'data/rondas.json generado');
  const v = lee('js/vistas/rondas.js');
  assert.match(v, /return \(\) => \{[^}]*parar\(\)/, 'al salir de la pantalla la melodía se calla'); assert.match(v, /visibilitychange/, 'si se va de la app, se calla');
  assert.ok(!/new (window\.)?(AudioContext|webkitAudioContext)/.test(v + lee('js/rondas.js')), 'usa el gestor único de audio');
  assert.match(v, /suena = tocar\(tonada\)[^;]*;\s*aviso = suena \? '' : SIN_AUDIO/, 'si el teléfono no puede sonar, se dice (no se finge)'); assert.match(v, /sonidoActivo\(\)/, 'respeta el 🔇 de la app'); assert.ok(!/aria-pressed/.test(v), 'una sola forma de decir si suena: el texto del botón'); assert.match(v, /<span aria-hidden="true">\$\{suena/, 'el símbolo del botón no se lee'); assert.match(v, /data-aviso role="status"/, 'la región viva está siempre en la pantalla');
  const css = lee('css/app.css').split('\n').filter((l) => /\.rr-/.test(l)).join('\n'); assert.ok(css.length > 50 && !/transition|animation|@keyframes/.test(css), 'las rondas no animan nada en pantalla (solo suenan)');
});

test('rondas: Remendín tiene su dibujo propio y baila solo mientras suena su melodía', () => {
  const con = svgRemendin({ ancho: 132, etiqueta: 'Remendín' }), sin = svgRemendin();
  assert.ok(con.startsWith('<svg') && con.endsWith('</svg>') && !/NaN|undefined/.test(con + sin), 'SVG completo, sin números rotos');
  assert.match(con, /role="img" aria-label="Remendín"/); assert.match(sin, /aria-hidden="true"/); assert.ok(!/role="img"/.test(sin), 'sin nombre es adorno');
  assert.match(con, /width="132" height="182"/);
  for (const g of ['todo', 'cabeza', 'brazo-i', 'brazo-d']) assert.equal(con.split(`data-g="${g}"`).length - 1, 1, `una sola parte «${g}»`);
  assert.equal((con.match(/<g/g) || []).length, (con.match(/<\/g>/g) || []).length, 'grupos bien cerrados');
  assert.ok(!/<text|<image|href=|https?:/.test(con.replace('xmlns="http://www.w3.org/2000/svg"', '')), 'dibujado con figuras, sin imágenes ni textos ajenos');
  const v = lee('js/vistas/rondas.js'); assert.match(v, /const muneco = r\.id === 'remendin'/, 'solo en su ronda'); assert.match(v, /fig\.classList\.toggle\('suena', suena\)/, 'se mueve solo mientras suena');
  const css = lee('assets/animaciones/animaciones.css'), ini = css.indexOf('prefers-reduced-motion:no-preference'), fin = css.indexOf('@media (prefers-reduced-motion:reduce)');
  const usos = [...css.matchAll(/\.rr-muneco/g)]; assert.ok(usos.length >= 4, 'tiene su movimiento');
  for (const u of usos) { assert.ok(u.index > ini && u.index < fin, 'solo con movimiento permitido'); assert.equal(css.slice(u.index, u.index + 18), '.rr-muneco.suena [', 'solo mientras suena'); }
  for (const k of ['rm-mece', 'rm-brazo', 'rm-cabeza']) { const cuerpo = new RegExp(`@keyframes ${k}\\{(.*?\\})\\}`).exec(css)[1]; for (const [, prop] of cuerpo.matchAll(/([a-z-]+):/g)) assert.equal(prop, 'transform', `${k}: solo transform`); }
  assert.ok([...css.matchAll(/\.rr-muneco\.suena [^{]+\{animation:rm-[a-z]+ var\(--t,\.48s\)/g)].length === 4, 'al compás de la melodía (--t)');
  const c = REGISTRO.find((x) => x.id === 'remendin'); assert.ok(c && c.grupo === 'dibujos' && /Propio/.test(c.estatus.es) && /Pin Pon/.test(c.estatus.es) && /registro de marcas/.test(c.estatus.es) && c.estatus.en, 'crédito honesto del dibujo');
});
test('rondas: la letra se resalta renglón por renglón con los mismos compases que la melodía', () => {
  for (const r of D.rondas) {
    const k = tiemposDeRenglones(r), v = duracionDe(r);
    assert.equal(k.length, r.letra.length, `${r.id}: un tramo por renglón`); assert.equal(k[0].desde, 0);
    k.forEach((x, i) => { assert.ok(x.hasta > x.desde, `${r.id}: el renglón ${i + 1} dura algo`); if (i) assert.equal(x.desde, k[i - 1].hasta, `${r.id}: sin huecos ni traslapes`); });
    assert.ok(Math.abs(k.at(-1).hasta - v) < 0.001, `${r.id}: los renglones suman toda la vuelta (${k.at(-1).hasta} contra ${v})`);
    assert.equal(renglonEn(k, 0, v), 0); assert.equal(renglonEn(k, v - 0.01, v), k.length - 1); assert.equal(renglonEn(k, v + 0.01, v), 0, 'da la vuelta'); assert.equal(renglonEn(k, -1, v), -1);
  }
  const v = lee('js/vistas/rondas.js'); assert.match(v, /ctxDe\(\)\.currentTime/, 'sigue el reloj del audio'); assert.match(v, /cancelAnimationFrame\(raf\)/, 'se apaga al salir');
  const css = lee('css/app.css').split('\n').filter((l) => /rr-letra[^{]*li\.activo/.test(l)).join(''); assert.ok(css && !/transition|animation|font-weight|width|height|margin/.test(css), 'el resalte no se anima ni mueve nada');
});
