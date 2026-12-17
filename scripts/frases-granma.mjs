// La lista de frases que Granma dice y que se pueden grabar con una voz real (la de la mamá del dueño), cada una con su código.
// Sale de los datos de la app (data/*.json); los códigos son los del PDF «Guion para grabar la voz de Granma» y NO deben cambiar
// (el audio de cada frase se llama como su código: G-A01.m4a, G-R05-P03.m4a…).
//   node scripts/frases-granma.mjs   → regenera data/frases-granma.json
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const L = (n) => JSON.parse(readFileSync(join(RAIZ, 'data', `${n}.json`), 'utf8'));
const FIESTA = ['rosca', 'tamales', 'chocolate', 'enchiladas', 'birria', 'chiles-en-nogada', 'chiles-rellenos', 'pipian'];
const pad = (n, k = 2) => String(n).padStart(k, '0');

/** Las frases de la app que Granma dice en su globo. `alias` es el texto TAL COMO LO LEE la app (a veces junta el título con el renglón de abajo). */
export const FRASES_APP = [
  { en: 'Hi, mija! Today is a good day to start your streak.', texto: '¡Hola, mija! Hoy es un buen día para empezar tu racha.', nota: 'sin el nombre de la persona: con nombre se queda la voz del teléfono' },
  { en: 'Granma\'s life in Mexico. Six chapters of my life. In each one you learn words and we cook a recipe.', texto: 'La vida de Granma en México. Seis capítulos de mi vida. En cada uno aprendes palabras y cocinamos una receta.', alias: ['La vida de Granma en México6 capítulos de mi vida. En cada uno aprendes palabras y cocinamos una receta.'] },
  { en: 'Recipes from Mexico. Exact measurements, timed steps and in two languages.', texto: 'Recetas de México. Medidas exactas, pasos con cronómetro y en dos idiomas.', alias: ['Recetas de MéxicoMedidas exactas, pasos con cronómetro y en dos idiomas.'] },
  { en: 'Where are we cooking from today, mija? Every recipe comes with its story: why it has that name, where it comes from and fun facts. And you learn it in Spanish and in English.', texto: '¿De dónde cocinamos hoy, mija? Cada receta trae su historia: por qué se llama así, de dónde viene y datos curiosos. Y la aprendes en español y en inglés.' },
  { en: 'Cotorreo with Granma. Clean jokes to learn while laughing.', texto: 'Cotorreo con Granma. Chistes sanos para aprender riendo.', alias: ['Cotorreo con GranmaChistes sanos para aprender riendo.'] },
  { en: 'Lotería with Granma. I call the cards and you put a little bean on each one until your board is full. Shall we play?', texto: 'Lotería con Granma. Yo canto las cartas y tú le pones su frijolito a cada una hasta llenar tu tabla. ¿Jugamos?', alias: ['Lotería con Granma Yo canto las cartas y tú le pones su frijolito a cada una hasta llenar tu tabla. ¿Jugamos?'] },
  { en: 'Here you learn with your ears and your voice, mija: first you listen to me calmly and then you say it yourself. No rush.', texto: 'Aquí se aprende con el oído y con la voz, mija: primero me escuchas con calma y luego lo dices tú. Sin prisa.' },
  { en: 'Come, mija, sit down! I ask and you answer me. There are no wrong answers here: we just chat.', texto: '¡Ven, mija, siéntate! Yo te pregunto y tú me contestas. Aquí no hay respuestas malas: nomás platicamos.' },
  { en: 'Street English is not always in the books, mija. Here I tell you what those phrases mean and what their humor is like.', texto: 'El inglés de la calle no siempre viene en los libros, mija. Aquí te cuento qué quieren decir esas frases y cómo es su humor.' },
  { en: 'Downloads: use it without internet. Download whatever you want and take me everywhere, even where there is no signal.', texto: 'Descargas: úsala sin internet. Baja lo que quieras y llévame a todas partes, aunque no haya señal.', alias: ['Descargas: úsala sin internetBaja lo que quieras y llévame a todas partes, aunque no haya señal.'] },
  { en: 'Lotería!', texto: '¡Lotería!' },
  { en: 'Enjoy your meal!', texto: '¡Buen provecho!' },
];

/** Todas las frases, en orden y con su código: { codigo, ronda, texto, alias? }. */
export function frasesGranma(lang = 'es') {  // lang 'en': el mismo guion y los mismos códigos, con los textos en inglés (alias solo existen en español)
  const recetas = L('recetas'), lista = Array.isArray(recetas) ? recetas : recetas.recetas;
  const favs = lista.filter((r) => r.estrella || FIESTA.includes(r.id)), resto = lista.filter((r) => !favs.includes(r)), orden = [...favs, ...resto];
  const num = new Map(orden.map((r, i) => [r.id, i + 1])), f = [];
  FRASES_APP.forEach((x, i) => f.push({ codigo: `G-A${pad(i + 1)}`, ronda: '1', texto: lang === 'en' ? x.en : x.texto, ...(lang === 'en' || !x.alias ? {} : { alias: x.alias }) }));
  L('loteria').cartas.forEach((c, i) => f.push({ codigo: `G-L${pad(i + 1)}`, ronda: '1', texto: c[lang] }));
  const receta = (r, ronda) => { const k = num.get(r.id); f.push({ codigo: `G-R${pad(k)}-T`, ronda, texto: `${r.nombre[lang]}. ${r.resumen[lang]}` }); r.pasos.forEach((p, i) => f.push({ codigo: `G-R${pad(k)}-P${pad(i + 1)}`, ronda, texto: p[lang] })); };
  favs.forEach((r) => receta(r, '2'));
  L('cotorreo').forEach((x, i) => f.push({ codigo: `G-C${pad(i + 1)}`, ronda: '3', texto: x[lang] }));
  [['historia', 1], ['historia3', 3]].forEach(([n, k]) => L(n).capitulos.filter((c) => n !== 'historia' || c.id <= 6).forEach((c) => c.relato[lang].forEach((p, j) => f.push({ codigo: `G-H${k}${pad(c.id)}-${pad(j + 1)}`, ronda: '4', texto: p }))));
  resto.forEach((r) => receta(r, '5'));
  return f;
}
/** El código que trae un nombre de archivo, entre los `codigos` que existen: «g-a01 2.m4a» → «G-A01», «G-R5-P3.m4a» → «G-R05-P03», «Nota 12.m4a» → null.
 *  Tolera mayúsculas, espacios, guiones bajos, ceros de menos y cualquier cosa que iOS agregue después («(1)», «2», «grabación»). */
export function codigoDe(nombre, codigos) {
  const n = basename(String(nombre)).replace(/\.[^.]+$/, '').trim().toUpperCase().replace(/[_\s]+/g, '-').replace(/-+/g, '-'); let mejor = null, largo = 0;
  for (const c of codigos) {      // cada grupo de números acepta menos ceros al frente («G-A1» por «G-A01») pero nunca más («G-A011» no es «G-A11»)
    const m = new RegExp('^' + c.replace(/\d+/g, (d) => { const z = /^0*/.exec(d)[0].length; return `0{0,${z}}${d.slice(z)}`; }) + '(?![A-Z0-9])').exec(n);
    if (m && m[0].length > largo) { mejor = c; largo = m[0].length; }
  }
  return mejor;
}
export const RUTA_FRASES = join(RAIZ, 'data', 'frases-granma.json');
if (process.argv[1] === fileURLToPath(import.meta.url)) { const f = frasesGranma(); writeFileSync(RUTA_FRASES, JSON.stringify(f, null, 1) + '\n'); console.log(`data/frases-granma.json: ${f.length} frases`); const e = frasesGranma('en'); writeFileSync(RUTA_FRASES.replace('.json', '-en.json'), JSON.stringify(e, null, 1) + '\n'); console.log(`data/frases-granma-en.json: ${e.length} frases`); }
