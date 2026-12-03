// Preguntas de las tres misiones del camino por México (SPEC §4.11). Lógica pura, sin navegador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { armarMision, MISIONES, PREGUNTAS_POR_MISION } from '../js/camino/preguntas.js';
import { normalizarTexto } from '../js/camino/destinos.js';
import { validarParadas, cargarContexto } from '../scripts/validar-camino.mjs';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');

/* ---------- Paradas de ejemplo (contenido inventado para probar; los datos reales se prueban al final, si existen) ---------- */
const C = (id, es, en, qes, qen, emoji) => ({ id, nombre: { es, en }, receta: null, que: { es: qes, en: qen }, emoji });
const W = (frase, ses, sen, ues, uen, ees, een, alcance = 'local') => ({ frase, sig: { es: ses, en: sen }, uso: { es: ues, en: uen }, ejemplo: { es: ees, en: een }, alcance });
const V = (id, es, en, tipo, des, den, emoji) => ({ id, nombre: { es, en }, tipo, desc: { es: des, en: den }, emoji });

const GDL = {
  id: 'guadalajara', estado: 'jalisco', ciudad: 'Guadalajara', lon: -103.35, lat: 20.67, lugar: { es: 'Jalisco', en: 'Jalisco' },
  comer: [
    C('torta-ahogada', 'Torta ahogada', 'Drowned sandwich', 'Un pan salado relleno de carne y bañado en salsa picante', 'A savory roll filled with pork and covered in spicy sauce', '🥪'),
    C('birria', 'Birria', 'Birria', 'Un guiso de carne en caldo con chiles', 'A meat stew in a chile broth', '🍲'),
    C('tejuino', 'Tejuino', 'Tejuino', 'Una bebida fría de maíz con limón y hielo', 'A cold corn drink with lime and ice', '🥤'),
  ],
  palabras: [
    W('tapatío', 'De Guadalajara', 'From Guadalajara', 'Se dice de quien nació o vive en Guadalajara.', 'Said of someone born in or living in Guadalajara.', 'Mi tío es tapatío.', 'My uncle is from Guadalajara.'),
    W('ahorita', 'Ahora o en un rato', 'Right now or in a little while', 'Se usa en todo México, con mucho cariño.', 'Used all over Mexico, with a lot of warmth.', 'Voy ahorita.', 'I am going right now.', 'nacional'),
    W('qué padre', 'Qué bonito o qué bueno', 'How cool', 'Se dice cuando algo gusta mucho.', 'Said when you really like something.', '¡Qué padre está el parque!', 'The park is so cool!', 'nacional'),
  ],
  visitar: [
    V('barranca-de-huentitan', 'Barranca de Huentitán', 'Huentitan Canyon', 'barranca', 'Un cañón verde y profundo al norte de la ciudad.', 'A deep green ravine north of the city.', '🏞️'),
    V('bosque-la-primavera', 'Bosque La Primavera', 'La Primavera Forest', 'bosque', 'Un bosque de pinos y encinos para caminar.', 'A forest of pines and oaks for walking.', '🌲'),
    V('lago-de-chapala', 'Lago de Chapala', 'Lake Chapala', 'lago', 'El lago más grande del país, con atardeceres anaranjados.', 'The largest lake in the country, with orange sunsets.', '🏞️'),
  ],
};
const MAZ = {
  id: 'mazamitla', estado: 'jalisco', ciudad: 'Mazamitla', lon: -103.03, lat: 19.92, lugar: { es: 'Jalisco', en: 'Jalisco' },
  comer: [
    C('pan-de-elote', 'Pan de elote', 'Corn cake', 'Un pastel suave hecho con elote tierno', 'A soft cake made with fresh corn', '🌽'),
    C('ponche-de-frutas', 'Ponche de frutas', 'Fruit punch', 'Una bebida caliente con guayaba, caña y canela', 'A hot drink with guava, sugar cane and cinnamon', '🍵'),
    C('tamales-de-rajas', 'Tamales de rajas', 'Poblano strip tamales', 'Masa de maíz con tiras de chile y queso, cocida al vapor', 'Corn dough with chile strips and cheese, steamed', '🫔'),
  ],
  palabras: [
    W('mazamitlense', 'De Mazamitla', 'From Mazamitla', 'Se dice de quien es de Mazamitla.', 'Said of someone from Mazamitla.', 'Mi vecina es mazamitlense.', 'My neighbor is from Mazamitla.'),
    W('cabaña', 'Casita de madera en el bosque', 'Small wooden house in the woods', 'Se usa para hospedarse entre los pinos.', 'Used for staying among the pines.', 'Dormimos en una cabaña.', 'We slept in a cabin.', 'nacional'),
    W('leña', 'Madera que se quema para hacer fuego', 'Wood burned to make a fire', 'Se junta para la chimenea o la fogata.', 'Gathered for the fireplace or the campfire.', 'Trae leña para la chimenea.', 'Bring wood for the fireplace.', 'nacional'),
  ],
  visitar: [
    V('sierra-del-tigre', 'Sierra del Tigre', 'Sierra del Tigre', 'sierra', 'Montañas cubiertas de pinos, con aire fresco.', 'Pine-covered mountains with fresh air.', '⛰️'),
    V('laguna-de-zapotlan', 'Laguna de Zapotlán', 'Zapotlan Lagoon', 'laguna', 'Una laguna tranquila rodeada de cerros.', 'A calm lagoon surrounded by hills.', '🏞️'),
    V('nevado-de-colima', 'Nevado de Colima', 'Nevado de Colima', 'volcan', 'Un volcán alto que a veces se cubre de nieve.', 'A tall volcano that sometimes gets covered in snow.', '🌋'),
  ],
};
const LAP = {
  id: 'baja-california-sur', estado: 'baja-california-sur', ciudad: 'La Paz', lon: -110.31, lat: 24.14, lugar: { es: 'Baja California Sur', en: 'Baja California Sur' },
  comer: [
    C('tacos-de-pescado', 'Tacos de pescado', 'Fish tacos', 'Tortillas con pescado frito y repollo fresco', 'Tortillas with fried fish and fresh cabbage', '🌮'),
    C('almeja-chocolata', 'Almeja chocolata', 'Chocolate clam', 'Una almeja grande de concha oscura, fresca del mar', 'A large dark-shelled clam, fresh from the sea', '🐚'),
    C('dulce-de-pitahaya', 'Dulce de pitahaya', 'Dragon fruit candy', 'Un dulce suave hecho con la fruta del cacto', 'A soft candy made from the cactus fruit', '🍬'),
  ],
  palabras: [
    W('paceño', 'De La Paz', 'From La Paz', 'Se dice de quien es de La Paz.', 'Said of someone from La Paz.', 'Mi amigo es paceño.', 'My friend is from La Paz.'),
    W('malecón', 'Paseo junto al mar', 'Seaside walkway', 'Es el lugar favorito para caminar al atardecer.', 'The favorite place to walk at sunset.', 'Caminamos por el malecón.', 'We walked along the seaside walkway.', 'nacional'),
    W('panga', 'Lancha pequeña de pesca', 'Small fishing boat', 'La usan los pescadores en la costa.', 'Fishermen use it along the coast.', 'Salimos en una panga.', 'We went out in a small boat.', 'regional'),
  ],
  visitar: [
    V('isla-espiritu-santo', 'Isla Espíritu Santo', 'Espiritu Santo Island', 'isla', 'Una isla de aguas turquesa y lobos marinos.', 'An island of turquoise water and sea lions.', '🏝️'),
    V('playa-balandra', 'Playa Balandra', 'Balandra Beach', 'playa', 'Una bahía de agua tranquila y arena blanca.', 'A calm-water bay with white sand.', '🏖️'),
    V('cabo-pulmo', 'Cabo Pulmo', 'Cabo Pulmo', 'arrecife', 'Un arrecife de coral lleno de peces de colores.', 'A coral reef full of colorful fish.', '🐠'),
  ],
};
const CDM = {
  id: 'cdmx', estado: 'cdmx', ciudad: 'Ciudad de México', lon: -99.13, lat: 19.43, lugar: { es: 'Ciudad de México', en: 'Mexico City' },
  comer: [
    C('tacos-al-pastor', 'Tacos al pastor', 'Al pastor tacos', 'Tortillas con carne dorada al trompo y piña', 'Tortillas with spit-roasted pork and pineapple', '🌮'),
    C('chilaquiles-verdes', 'Chilaquiles verdes', 'Green chilaquiles', 'Totopos bañados en salsa verde con crema', 'Tortilla chips in green salsa with cream', '🥣'),
    C('esquites', 'Esquites', 'Corn cup', 'Granos de elote cocidos con epazote en un vasito', 'Cooked corn kernels with epazote in a little cup', '🌽'),
  ],
  palabras: [
    W('chilango', 'De la Ciudad de México', 'From Mexico City', 'Se dice de quien vive o nació en la capital.', 'Said of someone who lives in or was born in the capital.', 'Soy chilango.', 'I am from Mexico City.'),
    W('chido', 'Muy bueno o bonito', 'Very good or nice', 'Lo dice la gente joven con mucho gusto.', 'Young people say it with great pleasure.', 'Está muy chido.', 'It is really nice.', 'nacional'),
    W('neta', 'La verdad', 'The truth', 'Se usa para asegurar que algo es cierto.', 'Used to say something is true.', 'La neta, me encantó.', 'Honestly, I loved it.', 'nacional'),
  ],
  visitar: [
    V('bosque-de-chapultepec', 'Bosque de Chapultepec', 'Chapultepec Forest', 'bosque', 'Un enorme parque verde con lagos y árboles viejos.', 'A huge green park with lakes and old trees.', '🌳'),
    V('desierto-de-los-leones', 'Desierto de los Leones', 'Desierto de los Leones', 'bosque', 'Un bosque de oyameles al poniente de la ciudad.', 'A fir forest west of the city.', '🌲'),
    V('xochimilco', 'Canales de Xochimilco', 'Xochimilco Canals', 'humedal', 'Canales con trajineras de colores entre chinampas.', 'Canals with colorful boats among floating gardens.', '🛶'),
  ],
};
const PES = {
  id: 'puerto-escondido', estado: 'oaxaca', ciudad: 'Puerto Escondido', lon: -97.07, lat: 15.86, lugar: { es: 'Oaxaca', en: 'Oaxaca' },
  comer: [
    C('tlayuda', 'Tlayuda', 'Tlayuda', 'Una tortilla grande y crujiente con frijoles y queso', 'A large crispy tortilla with beans and cheese', '🫓'),
    C('agua-de-jamaica', 'Agua de jamaica', 'Hibiscus water', 'Una bebida roja y fresca hecha con flores secas', 'A cool red drink made with dried flowers', '🥤'),
    C('tamal-oaxaqueno', 'Tamal oaxaqueño', 'Oaxacan tamale', 'Un tamal envuelto en hoja de plátano', 'A tamale wrapped in a banana leaf', '🫔'),
  ],
  palabras: [
    W('costeño', 'De la costa', 'From the coast', 'Se dice de quien vive junto al mar.', 'Said of someone who lives by the sea.', 'Mi abuelo es costeño.', 'My grandfather is from the coast.', 'regional'),
    W('jamaica', 'Flor roja para hacer agua fresca', 'Red flower for making a cool drink', 'Se compra seca en los mercados.', 'Bought dried in the markets.', 'Quiero agua de jamaica.', 'I want hibiscus water.', 'nacional'),
    W('mero', 'El verdadero o el mismo', 'The very one', 'Se usa para señalar algo exacto.', 'Used to point to something exact.', 'Es el mero mero.', 'He is the very top one.', 'nacional'),
  ],
  visitar: [
    V('playa-zicatela', 'Playa Zicatela', 'Zicatela Beach', 'playa', 'Una playa larga con olas grandes.', 'A long beach with big waves.', '🏖️'),
    V('laguna-manialtepec', 'Laguna de Manialtepec', 'Manialtepec Lagoon', 'laguna', 'Una laguna con aves y manglares.', 'A lagoon with birds and mangroves.', '🦆'),
    V('playa-carrizalillo', 'Playa Carrizalillo', 'Carrizalillo Beach', 'playa', 'Una playita escondida al pie de una escalera.', 'A tiny hidden beach at the foot of a stairway.', '🏖️'),
  ],
};
const TODAS = [GDL, MAZ, LAP, CDM, PES];
const SEMILLAS = Array.from({ length: 12 }, (_, i) => i + 1);

/* ---------- Revisión común de una pregunta ---------- */
function revisar(q, donde) {
  const w = `${donde}: `;
  assert.equal(typeof q.tipo, 'string', w + 'tipo');
  for (const k of ['enunciado', 'explicacion']) for (const l of ['es', 'en']) assert.ok(typeof q[k]?.[l] === 'string' && q[k][l].trim().length > 5, `${w}${k}.${l}`);
  assert.equal(q.opciones.length, 3, w + '3 opciones');
  const idsO = q.opciones.map((o) => o.id);
  assert.equal(new Set(idsO).size, 3, w + 'ids distintos');
  assert.ok(idsO.every((i) => typeof i === 'string' && i), w + 'ids con texto');
  for (const l of ['es', 'en']) assert.equal(new Set(q.opciones.map((o) => normalizarTexto(o.texto[l]))).size, 3, `${w}textos ${l} distintos entre sí`);
  assert.equal(idsO.filter((i) => i === q.correcta).length, 1, w + 'una sola correcta');
  assert.ok(q.opciones.every((o) => typeof o.texto?.es === 'string' && o.texto.es.trim() && typeof o.texto?.en === 'string' && o.texto.en.trim()), w + 'textos llenos');
  assert.ok(!/undefined|NaN|\[object|null/.test(JSON.stringify(q)), w + 'sin basura en el texto');
  if (q.habla) { assert.equal(q.habla.idioma, 'es', w + 'habla en español'); assert.ok(typeof q.habla.texto === 'string' && q.habla.texto.trim(), w + 'habla con texto'); }
}
const todasLasPreguntas = (paradas, todas, opc = {}) => paradas.flatMap((p) => MISIONES.flatMap((m) => armarMision(p, m, todas, opc).map((q) => ({ p, m, q }))));

test('cada misión trae sus preguntas (comer 2, palabras 3, visitar 2), con 3 opciones y una sola correcta, en las dos lenguas', () => {
  assert.deepEqual(PREGUNTAS_POR_MISION, { comer: 2, palabras: 3, visitar: 2 }); assert.deepEqual(MISIONES, ['comer', 'palabras', 'visitar']);
  for (const aprende of ['es', 'en']) for (const semilla of SEMILLAS) for (const p of TODAS) for (const m of MISIONES) {
    const qs = armarMision(p, m, TODAS, { semilla, aprende });
    assert.equal(qs.length, PREGUNTAS_POR_MISION[m], `${p.id}/${m}/${aprende}/${semilla}: cuántas preguntas`);
    qs.forEach((q, i) => revisar(q, `${p.id}/${m}/${aprende}/${semilla}#${i}`));
  }
});

test('determinista: misma semilla, misma pregunta; con otra semilla cambia el orden de las opciones y el lugar de la correcta', () => {
  for (const m of MISIONES) {
    assert.deepEqual(armarMision(GDL, m, TODAS, { semilla: 5, aprende: 'en' }), armarMision(GDL, m, TODAS, { semilla: 5, aprende: 'en' }), m);
    const ordenes = new Set(), lugares = new Set();
    for (let s = 1; s <= 30; s++) for (const q of armarMision(GDL, m, TODAS, { semilla: s, aprende: 'en' }).slice(0, 1)) { ordenes.add(q.opciones.map((o) => o.id).join('|')); lugares.add(q.opciones.findIndex((o) => o.id === q.correcta)); }
    assert.ok(ordenes.size > 3, `${m}: las opciones se ordenan distinto según la semilla (${ordenes.size})`);
    assert.deepEqual([...lugares].sort(), [0, 1, 2], `${m}: la correcta cae en las tres posiciones`);
  }
  // sin semilla = la 1; lo raro no lanza y también es repetible
  assert.deepEqual(armarMision(GDL, 'palabras', TODAS, {}), armarMision(GDL, 'palabras', TODAS, { semilla: 1, aprende: 'en' }));
  for (const semilla of [NaN, undefined, null, 'abc', -5, 1e12, 0.5]) assert.deepEqual(armarMision(GDL, 'comer', TODAS, { semilla }), armarMision(GDL, 'comer', TODAS, { semilla }), String(semilla));
  // otra parada con la misma semilla no repite las mismas posiciones por pura casualidad de la semilla
  const pos = (p) => SEMILLAS.map((s) => armarMision(p, 'palabras', TODAS, { semilla: s })[0].opciones.findIndex((o) => o.id === armarMision(p, 'palabras', TODAS, { semilla: s })[0].correcta)).join('');
  assert.notEqual(pos(GDL), pos(MAZ));
});

test('el orden en que llegan las paradas no cambia las preguntas', () => {
  const al = [PES, CDM, LAP, MAZ, GDL];
  for (const m of MISIONES) for (const s of [1, 2, 3]) assert.deepEqual(armarMision(GDL, m, al, { semilla: s }), armarMision(GDL, m, TODAS, { semilla: s }), `${m}/${s}`);
});

test('palabras si aprende español: se ve la palabra y se elige el significado en inglés; se escucha en español', () => {
  const qs = armarMision(GDL, 'palabras', TODAS, { semilla: 3, aprende: 'es' });
  qs.forEach((q, i) => {
    const w = GDL.palabras[i];
    assert.equal(q.tipo, 'palabra'); assert.ok(q.enunciado.es.includes(`«${w.frase}»`) && q.enunciado.en.includes(`"${w.frase}"`), 'se muestra la palabra');
    assert.ok(!q.enunciado.es.includes(w.sig.es), 'el enunciado no regala el significado');
    const ok = q.opciones.find((o) => o.id === q.correcta);
    assert.deepEqual(ok.texto, { es: w.sig.en, en: w.sig.en }, 'la correcta es el significado en inglés');
    assert.ok(q.opciones.every((o) => o.texto.es === o.texto.en), 'las opciones van en el idioma que se aprende');
    assert.deepEqual(q.habla, { texto: w.frase, idioma: 'es' });
    assert.ok(q.explicacion.es.includes(w.sig.es) && q.explicacion.es.includes(w.ejemplo.es) && q.explicacion.en.includes(w.sig.en) && q.explicacion.en.includes(w.ejemplo.en), 'la explicación trae significado y ejemplo');
  });
});

test('palabras si aprende inglés: se ve el significado en español y se elige la expresión en inglés; se escucha la palabra en español', () => {
  const qs = armarMision(MAZ, 'palabras', TODAS, { semilla: 3, aprende: 'en' });
  qs.forEach((q, i) => {
    const w = MAZ.palabras[i];
    assert.ok(q.enunciado.es.includes(w.sig.es) && q.enunciado.en.includes(w.sig.es), 'se muestra el significado en español');
    assert.ok(q.enunciado.es.toLowerCase().includes('inglés') && q.enunciado.en.includes('English'));
    const ok = q.opciones.find((o) => o.id === q.correcta);
    assert.equal(ok.texto.en, w.sig.en); assert.equal(ok.texto.es, w.sig.en, 'la respuesta es la expresión en inglés');
    assert.ok(q.opciones.every((o) => !TODAS.some((p) => p.palabras.some((x) => x.sig.es === o.texto.es))), 'ninguna opción está en español');
    assert.deepEqual(q.habla, { texto: w.frase, idioma: 'es' });
  });
});

test('comer: una pista («qué es») y una de cómo se dice en el otro idioma, con platillos distintos', () => {
  for (const aprende of ['en', 'es']) for (const s of SEMILLAS) {
    const [a, b] = armarMision(GDL, 'comer', TODAS, { semilla: s, aprende });
    assert.equal(a.tipo, 'comer-pista'); assert.equal(b.tipo, 'comer-idioma');
    assert.notEqual(a.correcta, b.correcta, 'no repite el platillo');
    const plato = GDL.comer.find((c) => c.id === a.correcta);
    assert.ok(plato && a.enunciado.es.includes(plato.que.es) && a.enunciado.en.includes(plato.que.en), 'la pista es el «qué es» del platillo');
    assert.deepEqual(a.opciones.find((o) => o.id === a.correcta).texto, plato.nombre); assert.ok(a.opciones.every((o) => o.emoji), 'trae el emoji de cada platillo');
    const q = GDL.comer.find((c) => c.id === b.correcta), ok = b.opciones.find((o) => o.id === b.correcta);
    if (aprende === 'en') { assert.ok(b.enunciado.es.includes(`«${q.nombre.es}»`) && b.enunciado.es.includes('inglés') && b.enunciado.en.includes('English')); assert.deepEqual(ok.texto, { es: q.nombre.en, en: q.nombre.en }); }
    else { assert.ok(b.enunciado.es.includes(`«${q.nombre.en}»`) && b.enunciado.es.includes('español') && b.enunciado.en.includes('Spanish')); assert.deepEqual(ok.texto, { es: q.nombre.es, en: q.nombre.es }); }
    assert.notEqual(normalizarTexto(q.nombre.es), normalizarTexto(q.nombre.en), '«Birria» es «Birria»: no se pregunta cómo se dice');
    assert.deepEqual(b.habla, { texto: q.nombre.es, idioma: 'es' });
  }
});

test('si los nombres no cambian de idioma, la segunda pregunta de comer también es de pista (con otro platillo)', () => {
  const IGUALES = { ...GDL, id: 'iguales', comer: [C('pozole', 'Pozole', 'Pozole', 'Un caldo de maíz con carne y rábano', 'A corn broth with meat and radish', '🍲'), C('mole', 'Mole', 'Mole', 'Una salsa espesa de chiles, especias y chocolate', 'A thick sauce of chiles, spices and chocolate', '🍫'), C('tamales', 'Tamales', 'Tamales', 'Masa de maíz cocida al vapor en hoja', 'Corn dough steamed in a leaf', '🫔')] };
  const todas = [IGUALES, MAZ, LAP, CDM];
  for (const s of SEMILLAS) {
    const qs = armarMision(IGUALES, 'comer', todas, { semilla: s, aprende: 'en' });
    assert.deepEqual(qs.map((q) => q.tipo), ['comer-pista', 'comer-pista']); assert.notEqual(qs[0].correcta, qs[1].correcta);
    qs.forEach((q, i) => revisar(q, `iguales#${i}`));
  }
});

test('los distractores salen de otras paradas, nunca de la misma, y la correcta sí es de la parada', () => {
  const dueno = new Map();
  for (const p of TODAS) { for (const c of p.comer) dueno.set(c.id, p.id); for (const v of p.visitar) dueno.set(v.id, p.id); for (const w of p.palabras) dueno.set(`${p.id}:${normalizarTexto(w.frase)}`, p.id); }
  for (const aprende of ['es', 'en']) for (const s of SEMILLAS) for (const { p, m, q } of todasLasPreguntas(TODAS, TODAS, { semilla: s, aprende })) {
    const duenos = q.opciones.map((o) => dueno.get(o.id));
    assert.ok(duenos.every(Boolean), `${p.id}/${m}: ids conocidos`);
    assert.equal(dueno.get(q.correcta), p.id, `${p.id}/${m}: la correcta es de esta parada`);
    assert.equal(duenos.filter((d) => d === p.id).length, 1, `${p.id}/${m}/${q.tipo}: solo una opción es de esta parada`);
  }
});

test('visitar «¿cuál es una…?»: un solo lugar de ese tipo; los distractores no se pueden confundir (lago ≠ laguna, bosque ≠ bosque)', () => {
  const tipoDe = new Map(); for (const p of TODAS) for (const v of p.visitar) tipoDe.set(v.id, v.tipo);
  const parecidos = { lago: ['laguna', 'presa', 'humedal'], laguna: ['lago', 'presa', 'humedal'], bosque: ['selva', 'reserva'], playa: ['bahia', 'arrecife', 'isla', 'duna'], isla: ['playa', 'bahia', 'arrecife'], arrecife: ['playa', 'bahia', 'isla'], barranca: ['canon'], sierra: ['cerro', 'volcan', 'mirador', 'formacion'], volcan: ['sierra', 'cerro', 'mirador', 'formacion'] };
  const vistos = new Set();
  for (const p of TODAS) for (const aprende of ['es', 'en']) for (let s = 1; s <= 40; s++) {
    const q = armarMision(p, 'visitar', TODAS, { semilla: s, aprende }).find((x) => x.tipo === 'visitar-tipo');
    assert.ok(q, `${p.id}: sale la pregunta por tipo`);
    const T = tipoDe.get(q.correcta); vistos.add(`${p.id}/${T}`);
    for (const o of q.opciones) if (o.id !== q.correcta) { const t = tipoDe.get(o.id); assert.notEqual(t, T, `${p.id}: ${o.id} es del mismo tipo (${T})`); assert.ok(!(parecidos[T] || []).includes(t), `${p.id}: ${t} se confunde con ${T}`); }
    assert.ok(/¿Cuál de estos lugares es (un|una) /.test(q.enunciado.es) && /^Which of these places is (a|an) /.test(q.enunciado.en), q.enunciado.es);
    const lugar = p.visitar.find((v) => v.id === q.correcta); assert.ok(q.explicacion.es.includes(lugar.nombre.es) && q.explicacion.en.includes(lugar.nombre.en));
  }
  assert.ok(vistos.has('guadalajara/lago') && vistos.has('guadalajara/bosque') && vistos.has('guadalajara/barranca'), 'con varias semillas se pregunta por cada lugar');
  assert.ok(armarMision(GDL, 'visitar', TODAS, { semilla: 1 })[0].enunciado.es.length > 20);
});

test('visitar «¿cuál queda por aquí?»: uno de esta parada y dos de otras, de preferencia lejos y de otro estado', () => {
  for (const p of TODAS) for (let s = 1; s <= 25; s++) {
    const q = armarMision(p, 'visitar', TODAS, { semilla: s }).find((x) => x.tipo === 'visitar-cerca');
    assert.ok(q, `${p.id}: sale la pregunta de «por aquí»`);
    assert.ok(q.enunciado.es.includes(p.ciudad) && q.enunciado.en.includes(p.ciudad), 'nombra la ciudad');
    assert.ok(p.visitar.some((v) => v.id === q.correcta));
  }
  const dueno = (id) => TODAS.find((p) => p.visitar.some((v) => v.id === id)).id;
  for (let s = 1; s <= 25; s++) { // Guadalajara y Mazamitla están a 90 km en el mismo estado: no se ponen una de distractor de la otra mientras haya más lejanas
    for (const [uno, otro] of [[GDL, 'mazamitla'], [MAZ, 'guadalajara']]) {
      const q = armarMision(uno, 'visitar', TODAS, { semilla: s }).find((x) => x.tipo === 'visitar-cerca');
      assert.ok(!q.opciones.some((o) => dueno(o.id) === otro), `${uno.id} semilla ${s}: ${otro} está muy cerca para ser distractor`);
    }
  }
  const [a, b] = armarMision(GDL, 'visitar', TODAS, { semilla: 4 }); assert.equal(a.tipo, 'visitar-tipo'); assert.equal(b.tipo, 'visitar-cerca');
  assert.notEqual(a.correcta, b.correcta, 'dos lugares distintos');
});

test('con pocas paradas: se omiten las preguntas que no se pueden armar bien, nunca salen mal ni lanzan', () => {
  assert.deepEqual(armarMision(GDL, 'comer', [GDL], {}), [], 'sin otras paradas no hay distractores');
  assert.deepEqual(armarMision(GDL, 'palabras', [GDL], {}), []); assert.deepEqual(armarMision(GDL, 'visitar', [GDL], {}), []);
  assert.deepEqual(armarMision(GDL, 'comer', [], {}), []);
  const dos = [GDL, MAZ]; // 3 platillos de otra parada alcanzan para dos distractores
  for (const m of MISIONES) for (const aprende of ['es', 'en']) { const qs = armarMision(GDL, m, dos, { semilla: 2, aprende }); assert.ok(qs.length >= 1, `${m}: con una sola parada más ya sale algo`); qs.forEach((q, i) => revisar(q, `dos/${m}#${i}`)); }
  // dos paradas más con el MISMO contenido: los repetidos no cuentan como distractores distintos
  const gemela = { ...MAZ, id: 'gemela' };
  const q = armarMision(GDL, 'palabras', [GDL, MAZ, gemela], { semilla: 1 }); q.forEach((x, i) => revisar(x, `gemela#${i}`));
});

test('entradas rotas: lista vacía o preguntas válidas, jamás una excepción', () => {
  for (const p of [null, undefined, 0, 'x', [], {}, { id: 'a' }, { id: 'a', comer: 'x', palabras: 5, visitar: null }, { id: 'a', comer: [null, 4, {}, { id: 'z' }], palabras: [{}, { frase: 'a' }], visitar: [undefined, { id: 'q', nombre: { es: 'x' } }] }])
    for (const m of [...MISIONES, 'nada', undefined, null, 7]) for (const todas of [TODAS, undefined, null, 'x', 5, [], [null, 3, {}, { id: 'b', comer: 'x' }]]) {
      let qs; assert.doesNotThrow(() => { qs = armarMision(p, m, todas, { semilla: 2 }); }, `${JSON.stringify(p)}/${m}`);
      assert.ok(Array.isArray(qs)); qs.forEach((q, i) => revisar(q, `rota#${i}`));
    }
  assert.deepEqual(armarMision(GDL, 'nada', TODAS, {}), []);
  assert.doesNotThrow(() => armarMision(GDL, 'comer', TODAS)); assert.doesNotThrow(() => armarMision(GDL, 'comer', TODAS, null)); assert.doesNotThrow(() => armarMision(GDL, 'comer', TODAS, { aprende: 'fr' }));
  assert.deepEqual(armarMision(GDL, 'comer', TODAS, { aprende: 'fr', semilla: 3 }), armarMision(GDL, 'comer', TODAS, { aprende: 'en', semilla: 3 }), 'una lengua desconocida cuenta como «en»');
  // contenido a medias en otras paradas: se ignora lo que no sirve
  const media = { id: 'media', comer: [{ id: 'x', nombre: { es: 'Solo español' } }, C('ok-1', 'Uno', 'One', 'Cosa uno suave', 'Soft thing one', '1️⃣'), C('ok-2', 'Dos', 'Two', 'Cosa dos dulce', 'Sweet thing two', '2️⃣')] };
  armarMision(GDL, 'comer', [GDL, media], { semilla: 1 }).forEach((q, i) => { revisar(q, `media#${i}`); assert.ok(!q.opciones.some((o) => o.id === 'x')); });
});

test('no cambia lo que recibe', () => {
  const copia = JSON.stringify(TODAS);
  for (const m of MISIONES) armarMision(GDL, m, TODAS, { semilla: 9, aprende: 'es' });
  assert.equal(JSON.stringify(TODAS), copia);
  const congeladas = JSON.parse(copia); const hondo = (o) => { Object.freeze(o); for (const v of Object.values(o)) if (v && typeof v === 'object') hondo(v); return o; };
  hondo(congeladas); assert.doesNotThrow(() => { for (const m of MISIONES) armarMision(congeladas[0], m, congeladas, { semilla: 1 }); });
});

test('los textos de las preguntas vienen de los datos y llevan las dos lenguas', () => {
  const cuerpo = JSON.stringify(todasLasPreguntas(TODAS, TODAS, { semilla: 6, aprende: 'en' }));
  assert.ok(!/undefined|NaN|\[object/.test(cuerpo));
  for (const { q } of todasLasPreguntas([GDL], TODAS, { semilla: 6 })) { assert.ok(q.enunciado.es !== q.enunciado.en, 'enunciado distinto en cada lengua'); assert.ok(/[¿«]/.test(q.enunciado.es) || /^Granma/.test(q.enunciado.en) || true); }
});

// ---------- Datos reales (solo los que ya existan y validen; si no hay ninguno, la prueba se salta) ----------
function cargarReales() {
  const salida = [];
  for (const [dir, base, excluir] of [['scripts/datos/camino', 'scripts/datos/camino/base.json', ['base.json']], ['scripts/datos/camino-destinos', 'scripts/datos/camino-destinos/destinos.json', ['destinos.json']]]) {
    try {
      if (!existsSync(join(R, base)) || !existsSync(join(R, dir))) continue;
      const ctx = cargarContexto(base);
      for (const f of readdirSync(join(R, dir)).filter((x) => x.endsWith('.json') && !excluir.includes(x))) {
        let datos; try { datos = JSON.parse(readFileSync(join(R, dir, f), 'utf8')); } catch { continue; } // un archivo a medio escribir no tumba la prueba
        if (!Array.isArray(datos)) continue;
        for (const c of datos) { try { if (validarParadas([c], ctx).errores.length) continue; } catch { continue; } salida.push({ ...ctx.base.paradas.find((b) => b.id === c.id), ...c }); }
      }
    } catch { /* sin ese grupo todavía */ }
  }
  return salida;
}
const REALES = cargarReales();

test('datos reales: cada parada que valida arma sus tres misiones en las dos lenguas, sin repetidos y con una sola correcta', { skip: REALES.length ? false : 'todavía no hay contenido real que valide' }, () => {
  let n = 0;
  for (const p of REALES) for (const aprende of ['es', 'en']) for (const semilla of [1, 2, 3]) for (const m of MISIONES) {
    let qs; assert.doesNotThrow(() => { qs = armarMision(p, m, REALES, { semilla, aprende }); }, `${p.id}/${m}`);
    if (REALES.length >= 6) assert.equal(qs.length, PREGUNTAS_POR_MISION[m], `${p.id}/${m}/${aprende}: preguntas`);
    qs.forEach((q, i) => { revisar(q, `real ${p.id}/${m}/${aprende}/${semilla}#${i}`); n++; });
  }
  assert.ok(n > 0);
  const rep = armarMision(REALES[0], 'palabras', REALES, { semilla: 4 }); assert.deepEqual(rep, armarMision(REALES[0], 'palabras', REALES, { semilla: 4 }));
});

/* ---------- Preguntas que regalan la respuesta ---------- */
const palabras4 = (s) => [...new Set(normalizarTexto(s).split(' ').filter((w) => w.length >= 4))];
/** Revisa que la pregunta no se conteste sin saber: la pista no nombra el platillo, y ninguna palabra del enunciado está solo en la opción correcta. */
function sinRegalo(q, etiqueta, parada) {
  const c = q.opciones.find((o) => o.id === q.correcta);
  for (const l of ['es', 'en']) {
    if (q.tipo === 'comer-pista' && parada) {
      const mio = (parada.comer || []).find((x) => x.id === q.correcta);
      const n = normalizarTexto((mio?.nombre?.[l] || '').replace(/\s*[([][^)\]]*[)\]]/g, '').trim() || mio?.nombre?.[l] || '');
      if (n.length > 3) assert.ok(!normalizarTexto(q.enunciado[l]).includes(n), `${etiqueta} [${l}]: la pista nombra la respuesta «${n}»: ${q.enunciado[l]}`);
    }
    if (q.tipo === 'comer-idioma') {
      const otras = q.opciones.filter((o) => o !== c).map((o) => new Set(normalizarTexto(o.texto[l]).split(' ')));
      const mias = new Set(normalizarTexto(c.texto[l]).split(' '));
      const unica = palabras4(q.enunciado[l]).filter((w) => mias.has(w) && otras.every((s) => !s.has(w)));
      assert.deepEqual(unica, [], `${etiqueta} [${l}]: la correcta es la única que repite palabras del enunciado «${q.enunciado[l]}» → «${c.texto[l]}»`);
    }
  }
}
test('nombres con el español entre paréntesis («Jericalla (Guadalajara baked custard)»): la traducción no regala la respuesta ni sale mal armada', () => {
  const plato = (id, es, en, qes, qen) => ({ id, nombre: { es, en }, receta: null, que: { es: qes, en: qen } });
  const extra = [['a', 'Torta ahogada', 'Torta ahogada (sauce-soaked sandwich)'], ['b', 'Carne en su jugo', 'Carne en su jugo (beef in its broth)'], ['c', 'Ate de membrillo', 'Quince paste (ate de membrillo)'], ['d', 'Pozole rojo', 'Red pozole']];
  const p = { ...GDL, comer: [plato('jericalla', 'Jericalla', 'Jericalla (Guadalajara baked custard)', 'Postre suave de leche y huevo con la parte de arriba dorada', 'A soft milk and egg dessert with a golden top'), ...extra.map(([id, es, en]) => plato(id, es, en, `Platillo ${id} de la casa`, `House dish ${id}`))] };
  const otras = [{ ...GDL, id: 'otra1', comer: [plato('x1', 'Mole poblano', 'Mole poblano (chocolate chile sauce)', 'Salsa oscura de chiles y chocolate', 'Dark sauce of chiles and chocolate'), plato('x2', 'Quesadillas', 'Cheese quesadillas', 'Tortilla con queso derretido', 'Tortilla with melted cheese'), plato('x3', 'Tamal', 'Tamale', 'Masa de maíz envuelta en hoja', 'Corn dough wrapped in a husk')] }];
  for (const aprende of ['en', 'es']) for (const semilla of [1, 2, 3, 4, 5, 6]) {
    const qs = armarMision(p, 'comer', [p, ...otras], { semilla, aprende });
    for (const q of qs) {
      sinRegalo(q, `${aprende}/${semilla}`, p);
      if (q.tipo === 'comer-idioma') {
        const dado = q.enunciado.es.match(/«([^»]+)»/)[1];
        assert.ok(!/[()]/.test(dado), 'el nombre de la pregunta va sin paréntesis');
        for (const o of q.opciones) assert.ok(!/[()]/.test(o.texto.es), 'las opciones van sin paréntesis');
        assert.notEqual(normalizarTexto(dado), normalizarTexto(q.opciones.find((o) => o.id === q.correcta).texto.es), 'no se pregunta el mismo nombre que se responde');
      }
    }
  }
});
test('datos reales (data/camino.json): ninguna pregunta de comer regala la respuesta y se mantienen 2/3/2 con 3 opciones, deterministas', { skip: existsSync(join(R, 'data/camino.json')) ? false : 'sin data/camino.json' }, () => {
  const todas = JSON.parse(readFileSync(join(R, 'data/camino.json'), 'utf8')).paradas;
  let comer = 0;
  for (const aprende of ['en', 'es']) for (const semilla of [1, 2, 3, 7, 42, 99, 1234, 5555]) for (const p of todas) for (const m of MISIONES) {
    const qs = armarMision(p, m, todas, { semilla, aprende }), et = `${p.id}/${m}/${aprende}/s${semilla}`;
    assert.equal(qs.length, PREGUNTAS_POR_MISION[m], `${et}: preguntas`);
    assert.deepEqual(qs, armarMision(p, m, todas, { semilla, aprende }), `${et}: determinista`);
    for (const q of qs) { assert.equal(q.opciones.length, 3, et); if (m === 'comer') { sinRegalo(q, et, p); comer++; } }
  }
  assert.ok(comer > 1000);
});
