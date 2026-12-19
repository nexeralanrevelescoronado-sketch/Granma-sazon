// La voz de Granma (hecha con IA a partir de la voz de la mamá del creador, o grabada si algún día se graba): la lista de frases con sus códigos, la llave con que la app las encuentra, el script que prepara los audios y el respaldo con la voz del teléfono.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, readdirSync, existsSync, writeFileSync, rmSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url'; import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { frasesGranma, codigoDe, FRASES_APP } from '../scripts/frases-granma.mjs';
import { claveGranma, claveAudio, rutaGrabada } from '../js/voz.js';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..'), leer = (f) => readFileSync(join(RAIZ, f), 'utf8');
const hayFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

test('frases de Granma: 603 con código único, en 5 rondas, al día con los datos de la app y con los códigos del PDF', () => {
  const f = frasesGranma(), guardadas = JSON.parse(leer('data/frases-granma.json'));
  assert.deepEqual(guardadas, f, 'data/frases-granma.json está al día (corre: node scripts/frases-granma.mjs)');
  assert.equal(f.length, 603); assert.equal(new Set(f.map((x) => x.codigo)).size, 603, 'códigos únicos');
  for (const [r, n] of Object.entries({ 1: 66, 2: 85, 3: 33, 4: 55, 5: 364 })) assert.equal(f.filter((x) => x.ronda === r).length, n, `ronda ${r}`);
  for (const x of f) { assert.match(x.codigo, /^G-[A-Z]\d*(-[A-Z]?\d+)*(-T)?$|^G-R\d\d-(T|P\d\d)$/, x.codigo); assert.ok(x.texto.trim().length >= 2 && !/undefined|null|\[object/.test(x.texto), x.codigo); }
  // estos códigos ya están impresos en el PDF que se le dio a quien graba: no pueden cambiar de lugar
  const en = (c) => f.find((x) => x.codigo === c)?.texto;
  assert.equal(f[0].codigo, 'G-A01'); assert.equal(f[11].codigo, 'G-A12'); assert.equal(en('G-A12'), '¡Buen provecho!'); assert.equal(en('G-A11'), '¡Lotería!'); assert.equal(f[12].codigo, 'G-L01'); assert.equal(en('G-L01'), 'elote'); assert.equal(en('G-L54'), f.find((x) => x.codigo === 'G-L54').texto);
  assert.equal(f[66].codigo, 'G-R01-T'); assert.ok(en('G-R01-T').startsWith('Mole poblano. ')); assert.equal(f.find((x) => x.ronda === '2').codigo, 'G-R01-T'); assert.equal(f.find((x) => x.ronda === '5').codigo, 'G-R10-T');
  assert.equal(f.find((x) => x.ronda === '3').codigo, 'G-C01'); assert.equal(f.find((x) => x.ronda === '4').codigo, 'G-H101-01');
  assert.equal(FRASES_APP.length, 12, 'las 12 frases de la app');
});

test('llave de las grabaciones de Granma: sin signos ni mayúsculas, «mijo» y «mija» valen igual, y se distingue de la del Abuelo', () => {
  assert.equal(claveGranma('¡Hola, Mija!  Hoy es un buen día.'), claveGranma('hola mijo hoy es un buen día')); assert.equal(claveGranma('¿Jugamos?'), 'jugamos');
  assert.notEqual(claveGranma('hijo'), claveGranma('hija'), '«hijo» y «hija» no se mezclan (solo «mijo/mija»)'); assert.equal(claveGranma('mijos'), claveGranma('mija'));
  assert.equal(claveGranma(null), ''); assert.equal(claveGranma(undefined), ''); assert.equal(claveGranma(42), '42');
  assert.equal(claveAudio('  Hola   Mijo. '), 'hola mijo.', 'la del Abuelo no cambió');
  // la persona escoge «mija» y la app dice «mija»: la grabación que dice «mijo» igual se encuentra
  const g = frasesGranma(), rel = g.find((x) => x.codigo === 'G-H101-01').texto; assert.ok(/Mij[oa],/.test(rel)); assert.equal(claveGranma(rel.replace('Mijo', 'Mija')), claveGranma(rel));
});

test('rutaGrabada: Granma busca con su llave, el Abuelo con la suya, y sin grabación devuelve null (habla la voz del teléfono)', async () => {
  const mapa = { abuelo: { es: { 'lo que hagas, hazlo bien.': 'assets/audio/abuelo/consejo-1.es.m4a' } }, granma: { es: { [claveGranma('¡Lotería!')]: 'assets/audio/granma/G-A11.m4a' }, en: { [claveGranma('Enjoy your meal!')]: 'assets/audio/granma/G-A12.en.m4a' } } };
  const antes = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, json: async () => mapa });
  try {
    assert.equal(await rutaGrabada('¡LOTERÍA!', 'es', 'granma'), 'assets/audio/granma/G-A11.m4a'); assert.equal(await rutaGrabada('lotería', 'es', 'granma'), 'assets/audio/granma/G-A11.m4a');
    assert.equal(await rutaGrabada('Lo que hagas, hazlo bien.', 'es', 'abuelo'), 'assets/audio/abuelo/consejo-1.es.m4a'); assert.equal(await rutaGrabada('¡Lotería!', 'es', 'abuelo'), null);
    assert.equal(await rutaGrabada('otra frase', 'es', 'granma'), null); assert.equal(await rutaGrabada('¡Lotería!', 'en', 'granma'), null, 'cada idioma con su propia grabación');
    assert.equal(await rutaGrabada('ENJOY your meal!!', 'en', 'granma'), 'assets/audio/granma/G-A12.en.m4a', 'en inglés Granma también tiene su voz'); assert.equal(await rutaGrabada('Enjoy your meal!', 'es', 'granma'), null);
  } finally { globalThis.fetch = antes; }
});

test('nombre de archivo → código: tolera mayúsculas, espacios, ceros de menos y lo que agregue el iPhone; no inventa códigos', () => {
  const c = frasesGranma().map((x) => x.codigo);
  const casos = { 'G-A01.m4a': 'G-A01', 'g-a01 2.m4a': 'G-A01', 'G-A1.m4a': 'G-A01', 'G-R05-P03 grabación.m4a': 'G-R05-P03', 'G-R05-T.m4a': 'G-R05-T', 'g_l12.mp3': 'G-L12', 'G-H318-05 (1).m4a': 'G-H318-05', 'G-R5-P3.m4a': 'G-R05-P03', 'G-L1.m4a': 'G-L01', 'G-L10.m4a': 'G-L10', 'G-R05-P03-2.m4a': 'G-R05-P03' };
  for (const [n, esperado] of Object.entries(casos)) assert.equal(codigoDe(n, c), esperado, n);
  for (const n of ['Nota 12.m4a', 'G-A.m4a', 'G-A99.m4a', 'G-X01.m4a', 'grabación.m4a', 'G-A011.m4a']) assert.equal(codigoDe(n, c), null, n);
  assert.equal(codigoDe('G-L1.m4a', c), 'G-L01'); assert.notEqual(codigoDe('G-L1.m4a', c), 'G-L10', '«L1» no se confunde con «L10»');
});

test('script de audios de Granma: prepara una carpeta por código, avisa lo raro y corta una grabación larga en orden', { skip: !hayFfmpeg && 'no hay ffmpeg' }, () => {
  const tmp = mkdtempSync(join(tmpdir(), 'granma-voz-')), run = (...a) => spawnSync('node', [join(RAIZ, 'scripts/audios-granma.mjs'), ...a], { encoding: 'utf8' });
  const tono = (f, seg) => spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', `sine=frequency=300:duration=${seg}`, '-c:a', 'aac', join(tmp, f)]);
  try {
    const entrada = join(tmp, 'entrada'), salida = join(tmp, 'salida'); spawnSync('mkdir', ['-p', entrada]);
    for (const [n, s] of [['G-A12.m4a', 1.2], ['g-l01 2.m4a', 0.8], ['G-R01-T.m4a', 1.5]]) { tono(n, s); spawnSync('mv', [join(tmp, n), join(entrada, n)]); }
    let r = run('procesar', entrada, '--salida', salida); assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(readdirSync(salida).sort(), ['G-A12.m4a', 'G-L01.m4a', 'G-R01-T.m4a'], 'cada audio queda con el nombre de su código');
    assert.match(r.stdout, /3 frases listas/); assert.match(r.stdout, /G-A12 .*«¡Buen provecho!»/); assert.match(r.stdout, /G-R01-T[^\n]*⚠ muy corta/, 'una frase de 18 palabras grabada en 1,5 segundos avisa que ¿se cortó? (muy corta)');
    r = run('estado', '--salida', salida); assert.match(r.stdout, /Ronda 1: 2 de 66/); assert.match(r.stdout, /Ronda 2: 1 de 85/); assert.match(r.stdout, /Total: 3 de 603/);
    // errores que se explican en palabras
    const mala = join(tmp, 'mala'); spawnSync('mkdir', ['-p', mala]); tono('Nota 1.m4a', 1); tono('G-A01.m4a', 1); tono('G-A01 otra.m4a', 1); for (const n of ['Nota 1.m4a', 'G-A01.m4a', 'G-A01 otra.m4a']) spawnSync('mv', [join(tmp, n), join(mala, n)]);
    r = run('procesar', mala, '--salida', join(tmp, 'x')); assert.equal(r.status, 1); assert.match(r.stderr, /Sin código en el nombre[^\n]*Nota 1\.m4a/); assert.match(r.stderr, /Dos audios para la misma frase[^\n]*G-A01/); assert.ok(!existsSync(join(tmp, 'x')) || readdirSync(join(tmp, 'x')).length === 0, 'si hay errores no se guarda nada a medias');
    assert.equal(run('procesar', join(tmp, 'no-existe')).status, 2); assert.equal(run('hola').status, 2);
    // una sola grabación larga: tres frases separadas por 2 segundos de silencio, en el orden de la lista desde G-A03
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=5', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono:d=2', '-filter_complex', '[0:a][1:a][0:a][1:a][0:a]concat=n=5:v=0:a=1', join(tmp, 'larga.m4a')]);
    r = run('procesar', join(tmp, 'larga.m4a'), '--desde', 'g-a03', '--salida', join(tmp, 'larga-sal')); assert.equal(r.status, 0, r.stderr); assert.deepEqual(readdirSync(join(tmp, 'larga-sal')).sort(), ['G-A03.m4a', 'G-A04.m4a', 'G-A05.m4a']);
    assert.equal(run('procesar', join(tmp, 'larga.m4a'), '--desde', 'G-ZZ', '--salida', join(tmp, 'q')).status, 1);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('build y app: las grabaciones de Granma entran al índice y a un paquete opcional; el respaldo es la voz del teléfono; la película, la lotería y los globos las usan', () => {
  const b = leer('scripts/build.mjs'), a = JSON.parse(leer('data/audios.json'));
  assert.ok(a.granma && typeof a.granma.es === 'object', 'data/audios.json trae el lugar de Granma');
  assert.ok(b.includes("assets', 'audio', 'granma'") && b.includes('claveGranma(t)') && b.includes("id: 'voz-granma', opcional: true") && b.includes('Grabación de Granma sin frase'), 'el build las indexa por todos los textos de la frase (y su alias) y las pone en un paquete opcional');
  const paq = JSON.parse(leer('data/paquetes.json')).paquetes; for (const [llave, ruta] of Object.entries(a.granma.es)) { assert.ok(existsSync(join(RAIZ, ruta)), ruta); assert.ok(paq.find((p) => p.id === 'voz-granma')?.archivos.includes(ruta), ruta); }
  assert.ok(leer('js/vistas/descargas.js').includes('p.nota ?'), 'cada paquete opcional puede traer su propia nota');
  // quien habla pasa siempre por rutaGrabada: la película, la lotería y los globos
  assert.ok(/decir\(textoDe\(c, r, idioma\), idioma, 'granma'\)/.test(leer('js/vistas/pelicula.js')) && /decir\(c\[idioma\], idioma, 'granma'\)/.test(leer('js/vistas/loteria.js')) && /decirPreferido\(\[\[texto, idioma\], \.\.\.otras\], quien/.test(leer('js/habla.js')));
  assert.ok(/rutaGrabada\(texto, idioma, quien\)/.test(leer('js/voz.js')) && /tocarGrabacion\(ruta, lenta[^\n]*\)\) return cerrar\(true\);[\s\S]*await decirSintetica/.test(leer('js/voz.js')), 'si no hay grabación o falla, habla el teléfono');
  // los textos de la app que se graban existen tal cual en el código
  assert.ok(leer('js/vistas/loteria.js').includes('Yo canto las cartas y tú le pones su frijolito a cada una hasta llenar tu tabla. ¿Jugamos?') && leer('js/vistas/hablar.js').includes('primero me escuchas con calma y luego lo dices tú. Sin prisa.') && leer('js/vistas/platica.js').includes('nomás platicamos') && leer('js/pelicula.js').includes("DESPEDIDA = { es: '¡Buen provecho!'"));
});

test('modo perezoso con grabación: varias palabras van una por una con su pausa (no la grabación de corrido); una sola palabra sí usa su grabación', () => {
  const v = leer('js/voz.js');
  assert.match(v, /const porPalabras = lenta && palabrasLentas\(texto\)\.length >= 2;/, 'se decide por palabras antes de buscar la grabación');
  assert.match(v, /const ruta = !porPalabras && [^\n]*rutaGrabada\(texto, idioma, quien\)/, 'con varias palabras en modo lento no se busca la grabación');
  assert.match(v, /return cerrar\(await decirSintetica\(texto, idioma, quien, lenta(, ritmo)?\)\)/, 'sigue la voz del dispositivo, palabra por palabra');
});

test('las voces no se cruzan: ninguna frase está grabada con las dos voces y cada una apunta a su propia carpeta', () => {
  const a = JSON.parse(leer('data/audios.json'));
  const rutasG = [...Object.values(a.granma?.es || {}), ...Object.values(a.granma?.en || {})], rutasA = [...Object.values(a.abuelo?.es || {}), ...Object.values(a.abuelo?.en || {})];
  assert.ok(rutasG.length > 500 && rutasA.length > 100, 'hay grabaciones de las dos voces');
  assert.ok(rutasG.every((r) => r.startsWith('assets/audio/granma/')), 'toda ruta de Granma está en assets/audio/granma/');
  assert.ok(rutasA.every((r) => r.startsWith('assets/audio/abuelo/')), 'toda ruta del Abuelo está en assets/audio/abuelo/');
  const g = new Set(Object.keys(a.granma.es)), repetidas = Object.keys(a.abuelo.es).filter((t) => g.has(claveGranma(t)));
  assert.deepEqual(repetidas, [], 'una frase del Abuelo no puede estar también con la voz de Granma');
  const gEn = new Set(Object.keys(a.granma.en || {})), repetidasEn = Object.keys(a.abuelo.en || {}).filter((t) => gEn.has(claveGranma(t)));
  assert.deepEqual(repetidasEn, [], 'en inglés tampoco se cruzan');
  // La búsqueda es por personaje: la frase de Granma pedida con la voz del Abuelo no encuentra grabación (cae a la voz del teléfono), y al revés.
  const frase = Object.keys(a.granma.es)[0];
  assert.equal(a.abuelo.es[frase], undefined); assert.equal(a.granma.es[claveGranma(Object.keys(a.abuelo.es)[0])], undefined);
});

test('Granma en inglés: las 603 frases con su voz, con los mismos códigos, cada archivo existe y viaja en su propio paquete', () => {
  const en = frasesGranma('en'), guardadas = JSON.parse(leer('data/frases-granma-en.json'));
  assert.deepEqual(guardadas, en, 'data/frases-granma-en.json está al día (corre: node scripts/frases-granma.mjs)');
  assert.deepEqual(en.map((x) => x.codigo), frasesGranma().map((x) => x.codigo), 'mismos códigos y mismo orden que en español');
  const a = JSON.parse(leer('data/audios.json')), todos = JSON.parse(leer('data/paquetes.json')).paquetes, paq = todos.find((p) => p.id === 'voz-granma-en');
  for (const x of en) {
    const r = a.granma.en?.[claveGranma(x.texto)]; assert.ok(r, `${x.codigo} tiene voz en inglés`);
    assert.match(r, /^assets\/audio\/granma\/G-[A-Z0-9-]+\.en\.m4a$/); assert.ok(existsSync(join(RAIZ, r)), r); assert.ok(paq.archivos.includes(r), `${r} va en el paquete`);
  }
  assert.ok(readdirSync(join(RAIZ, 'assets/audio/granma')).filter((f) => f.endsWith('.en.m4a')).length === 603, '603 archivos .en.m4a');
  assert.ok(!todos.find((p) => p.id === 'voz-granma').archivos.some((r) => r.endsWith('.en.m4a')), 'el paquete en español no carga los audios en inglés');
});
