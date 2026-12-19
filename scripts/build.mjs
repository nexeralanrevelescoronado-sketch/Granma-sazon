// Arma todo lo derivado: data/*.json, data/paquetes.json, recetas/*.html (SEO + JSON-LD Recipe),
// y la lista de archivos del nucleo dentro de sw.js (con version por contenido).
// Uso: node scripts/build.mjs
import { writeFileSync, readFileSync, readdirSync, statSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { historia } from './datos/historia.mjs';
import { recetas } from './datos/recetas.mjs';
import { accionDePaso } from '../js/cocina.js';
import { claveGranma } from '../js/voz.js';
import { consejos } from './datos/consejos.mjs';
import { guion as guionAbuelo } from './guion-abuelo.mjs';
import { cotorreos } from './datos/cotorreo.mjs';
import { rutaBiblia } from './datos/biblia.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
import { SITIO } from './sitio.mjs';
import { escribirCreditos } from './creditos.mjs';
import { armarCamino } from './validar-camino.mjs';
import { armarEscrituras, partirEscrituras, librosConVoces, vocesSueltas } from './validar-escrituras.mjs';
const j = (...p) => join(RAIZ, ...p);
const escribir = (ruta, obj) => { mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, typeof obj === 'string' ? obj : JSON.stringify(obj)); };
const url = (ruta) => relative(RAIZ, ruta).split(sep).join('/');
function listar(dir, filtro = () => true) {
  const sal = [];
  for (const n of readdirSync(dir)) { const r = join(dir, n); statSync(r).isDirectory() ? sal.push(...listar(r, filtro)) : filtro(r) && sal.push(r); }
  return sal;
}

// ---- 1) datos
escribir(j('data', 'historia.json'), historia);
// Contenido que se escribe directo en JSON (scripts/datos/*.json): Historias 3 y 4, frases coloquiales, reglas y pláticas con Granma.
const fuente = (n) => JSON.parse(readFileSync(j('scripts', 'datos', `${n}.json`), 'utf8'));
const historia3 = fuente('historia3');
const historia4 = fuente('historia4');
for (const n of ['historia3', 'historia4', 'coloquial', 'reglas', 'platicas', 'loteria', 'convivencia', 'convivir', 'maestra-encuesta', 'maestra-tobe', 'maestra-misiones', 'maestra-frases', 'juegos-calle', 'rondas']) escribir(j('data', `${n}.json`), n === 'historia3' ? historia3 : n === 'historia4' ? historia4 : fuente(n));
// Lotería de Granma: si hay ilustración (assets/loteria/<id>.webp) la carta la usa; si no, se dibuja con CSS.
{ const l = fuente('loteria'); for (const c of l.cartas) if (existsSync(j('assets', 'loteria', `${c.id}.webp`))) c.img = `assets/loteria/${c.id}.webp`; escribir(j('data', 'loteria.json'), l); }
escribir(j('data', 'recetas.json'), recetas);
// Recetas por región y por tema: cada grupo apunta a recetas que existen (las que aún no se escriben salen «Próximamente»).
const regiones = fuente('regiones');
for (const g of [...regiones.regiones, ...regiones.temas]) for (const id of g.recetas) if (!recetas.some((r) => r.id === id)) g.recetas = g.recetas.filter((x) => x !== id);
escribir(j('data', 'regiones.json'), regiones);
// El camino por México: la ruta (scripts/datos/camino/) y los destinos (scripts/datos/camino-destinos/) con todo su contenido, validados (lanza si algo no cumple).
escribir(j('data', 'camino.json'), armarCamino());
// El Camino de las Escrituras: lugares (nombre antiguo y de hoy), la ruta de los 66 libros y las fichas de estudio, validados (lanza si algo no cumple).
// El mapa (data/mapa-escrituras.json) se genera aparte con scripts/mapa-escrituras.mjs: no cambia con el contenido.
// Cada video «Antes de leer» va en su propio archivo (data/escrituras/videos/<libro>.json) y se baja solo al abrirlo.
// Voces grabadas (assets/audio/escrituras/<voz>/<escena>.<idioma>.m4a): un libro las usa solo si las tiene todas; ninguna puede quedar suelta.
const datosEscr = armarEscrituras().datos;
const vocesEscr = existsSync(j('assets', 'audio', 'escrituras')) ? listar(j('assets', 'audio', 'escrituras'), (f) => f.endsWith('.m4a')).map(url) : [];
const sueltas = vocesSueltas(datosEscr, vocesEscr);
if (sueltas.length) throw new Error(`Voces de los videos sin escena: ${sueltas.slice(0, 5).join(', ')}${sueltas.length > 5 ? '…' : ''}`);
const escr = partirEscrituras(datosEscr, undefined, librosConVoces(datosEscr, (r) => existsSync(j(r))));
escribir(j('data', 'escrituras.json'), escr.indice);
rmSync(j('data', 'escrituras', 'videos'), { recursive: true, force: true });   // sin archivos viejos de un video que ya no existe
for (const [libro, v] of Object.entries(escr.videos)) escribir(j('data', 'escrituras', 'videos', `${libro}.json`), v);
escribir(j('data', 'consejos.json'), consejos);
escribir(j('data', 'cotorreo.json'), cotorreos);
escribir(j('data', 'biblia', 'ruta.json'), rutaBiblia);

// ---- 2) paginas estaticas de recetas (SEO + JSON-LD Recipe)
const iso = (min) => `PT${Math.floor(min / 60) ? Math.floor(min / 60) + 'H' : ''}${min % 60 ? (min % 60) + 'M' : ''}` || 'PT0M';
const ing = (i) => `${i.cant} ${i.un} ${i.es}`.replace('.', ',');
const ingEn = (i) => `${i.cant} ${i.un} ${i.en}`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// La historia de la receta: por qué se llama así, de dónde viene, la leyenda (siempre marcada) y datos curiosos.
const historiaHTML = (r, l) => { const h = r.historia; if (!h) return '';
  const t = l === 'es' ? { su: 'Su historia', nom: '¿Por qué se llama así?', ori: '¿De dónde viene?', ley: 'Leyenda (no está comprobada)', cur: 'Datos curiosos', apr: 'Palabras para aprender', ojo: 'Ojo: estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.' } : { su: 'Its story', nom: 'Why is it called that?', ori: 'Where does it come from?', ley: 'Legend (not proven)', cur: 'Fun facts', apr: 'Words to learn', ojo: 'Heads up: this information came from the internet and an AI. The AI can make mistakes and the information may not be fully verified.' };
  return `<h2>${t.su}</h2><p class="aviso-ia" role="note">${t.ojo}</p><h3>${t.nom}</h3><p>${esc(h.nombre[l])}</p><h3>${t.ori}</h3><p>${esc(h.origen[l])}</p>${h.leyenda ? `<h3>${t.ley}</h3><p><em>${esc(h.leyenda[l])}</em></p>` : ''}<h3>${t.cur}</h3><ul>${h.curiosos.map((c) => `<li>${esc(c[l])}</li>`).join('')}</ul>${r.aprende ? `<h3>${t.apr}</h3><ul>${r.aprende.map((w) => `<li>${esc(w.es)} — <span lang="en">${esc(w.en)}</span></li>`).join('')}</ul>` : ''}`; };
for (const r of recetas) {
  const total = r.tiempoPrep + r.tiempoCoccion;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Recipe', name: r.nombre.es, description: r.resumen.es, inLanguage: 'es-MX',
    author: { '@type': 'Organization', name: 'Granma Sazón' }, recipeCuisine: 'Mexicana', recipeCategory: 'Receta tradicional',
    prepTime: iso(r.tiempoPrep), cookTime: iso(r.tiempoCoccion), totalTime: iso(total), recipeYield: `${r.porciones} porciones`,
    recipeIngredient: r.ingredientes.map(ing),
    recipeInstructions: r.pasos.map((p, k) => ({ '@type': 'HowToStep', position: k + 1, text: p.es })),
    image: [`${SITIO}assets/iconos/og-1200.png`], url: `${SITIO}recetas/${r.id}.html`,
  };
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(r.nombre.es)} — Granma Sazón</title>
<meta name="description" content="${esc(r.resumen.es)} Ingredientes con medidas exactas y pasos con cronómetro. Recipe in English too.">
<meta name="theme-color" content="#C8553D">
<link rel="canonical" href="${SITIO}recetas/${r.id}.html">
<link rel="icon" href="../assets/logo/icono.svg" type="image/svg+xml">
<link rel="manifest" href="../manifest.webmanifest">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(r.nombre.es)} — Granma Sazón"><meta property="og:description" content="${esc(r.resumen.es)}">
<meta property="og:image" content="${SITIO}assets/iconos/og-1200.png"><meta property="og:url" content="${SITIO}recetas/${r.id}.html"><meta property="og:locale" content="es_MX"><meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<script>document.documentElement.className+=' js'</script>
<style>.ck{display:none}html.js .ck{display:block;aspect-ratio:500/358;max-width:30rem;margin:.6rem 0 .4rem;border-radius:14px;overflow:hidden;background:#FBD9A6}.ck .cocina{line-height:0}.ck .ck-svg{display:block;width:100%;height:auto}.ck-pausa{min-height:44px;padding:0 1rem;margin:0 0 .6rem;border-radius:999px;border:2px solid #E4CFA6;background:#fff;color:#8F3A27;font:inherit;font-weight:700;cursor:pointer}body{font:18px/1.6 system-ui,sans-serif;margin:0;background:#FFF1DC;color:#4A2E1B}main{max-width:44rem;margin:0 auto;padding:1rem 16px 3rem}h1,h2{font-family:Georgia,serif;color:#8F3A27}a.b{display:inline-flex;min-height:44px;align-items:center;padding:0 1.2rem;background:#9C3F29;color:#fff;border-radius:999px;text-decoration:none;font-weight:700}li{margin:.3rem 0}.aviso-ia{padding:.6rem .8rem;border-radius:12px;background:#FBE3BE;font-size:.9rem}</style>
</head>
<body><main>
<p><a href="../#/receta/${r.id}" class="b">Abrir en la app · Open in the app</a></p>
<h1>${esc(r.nombre.es)} <small lang="en">· ${esc(r.nombre.en)}</small></h1>
<p>${esc(r.resumen.es)}</p><p lang="en">${esc(r.resumen.en)}</p>
<p>${r.porciones} porciones · Preparación ${r.tiempoPrep} min · Cocción ${r.tiempoCoccion} min</p>
${historiaHTML(r, 'es')}
${r.cuento ? `<h2>Cuento de Granma <small>(inventado para ti)</small></h2><h3>${esc(r.cuento.titulo.es)}</h3><p>${esc(r.cuento.texto.es)}</p>` : ''}
<h2>Ingredientes</h2><ul>${r.ingredientes.map((i) => `<li>${esc(ing(i))}</li>`).join('')}</ul>
<h2>Preparación</h2><ol>${r.pasos.map((p) => `<li>${esc(p.es)}${p.min ? ` <em>(${p.min} min)</em>` : ''}<div class="ck" data-a="${accionDePaso(p.es)}" aria-hidden="true"></div></li>`).join('')}</ol>
<section lang="en">${historiaHTML(r, 'en')}${r.cuento ? `<h2>Granma's tale <small>(made up for you)</small></h2><h3>${esc(r.cuento.titulo.en)}</h3><p>${esc(r.cuento.texto.en)}</p>` : ''}<h2>Ingredients</h2><ul>${r.ingredientes.map((i) => `<li>${esc(ingEn(i))}</li>`).join('')}</ul>
<h2>Method</h2><ol>${r.pasos.map((p) => `<li>${esc(p.en)}${p.min ? ` <em>(${p.min} min)</em>` : ''}<div class="ck" data-a="${accionDePaso(p.es)}" aria-hidden="true"></div></li>`).join('')}</ol></section>
<script type="module" src="../js/cocina-pagina.js"></script>
</main></body></html>
`;
  escribir(j('recetas', `${r.id}.html`), html);
}

// ---- grabaciones del Abuelo: assets/audio/abuelo/<archivo del guion>.<es|en>.m4a (consejo-<id>, cap-<n>, convivir-…, cotorreo-<id>, ui-…; ver scripts/guion-abuelo.mjs)
const audios = { abuelo: { es: {}, en: {} }, granma: { es: {}, en: {} } }, audioFiles = [], vozGranma = [], vozGranmaEn = [];
const claveAudio = (t) => String(t).toLowerCase().replace(/\s+/g, ' ').trim();
if (existsSync(j('assets', 'audio', 'abuelo'))) {
  const porArchivo = new Map(guionAbuelo().map((x) => [x.archivo, x]));
  for (const f of readdirSync(j('assets', 'audio', 'abuelo')).sort()) {
    const m = /^([a-z0-9-]+)\.(es|en)\.m4a$/.exec(f); if (!m) continue;
    const de = porArchivo.get(m[1]);
    if (!de) throw new Error(`Grabación del Abuelo sin frase en el guion: ${f}`);
    audios.abuelo[m[2]][claveAudio(de[m[2]])] = `assets/audio/abuelo/${f}`; audioFiles.push(`assets/audio/abuelo/${f}`);
  }
}
// Granma (voz hecha con IA a partir de la voz real de la mamá del creador): assets/audio/granma/<código>.m4a en español y <código>.en.m4a en inglés;
// cada código sale de data/frases-granma.json y data/frases-granma-en.json (scripts/frases-granma.mjs: mismos códigos, textos de cada idioma)
if (existsSync(j('assets', 'audio', 'granma'))) {
  const lista = (n) => new Map(JSON.parse(readFileSync(j('data', n), 'utf8')).map((x) => [x.codigo, x]));
  const frases = { es: lista('frases-granma.json'), en: lista('frases-granma-en.json') };
  for (const f of readdirSync(j('assets', 'audio', 'granma')).sort()) {
    const m = /^(G-[A-Z0-9-]+)(\.en)?\.m4a$/.exec(f); if (!m) continue;
    const l = m[2] ? 'en' : 'es', fr = frases[l].get(m[1]); if (!fr) throw new Error(`Grabación de Granma sin frase: ${f}`);
    for (const t of [fr.texto, ...(fr.alias || [])]) audios.granma[l][claveGranma(t)] = `assets/audio/granma/${f}`;
    (l === 'en' ? vozGranmaEn : vozGranma).push(`assets/audio/granma/${f}`);
  }
}
escribir(j('data', 'audios.json'), audios);

// ---- glosario al toque (cada palabra del contenido con su significado; fuente: scripts/datos/glosario/)
const glos = (l) => JSON.parse(readFileSync(j('scripts', 'datos', 'glosario', `${l}.json`), 'utf8'));
escribir(j('data', 'glosario.json'), { en: glos('en'), es: glos('es') });
// El glosario bíblico (formal) viaja con el paquete «Biblia»
// Tres capas, de menor a mayor confianza: lo deducido solo (nombres por versículo paralelo y formas de palabras ya glosadas),
// lo glosado a mano por lotes y el glosario base revisado. La de más confianza pisa a las otras.
const capas = (l) => Object.assign({}, ...[`biblia-${l}-auto`, `biblia-${l}-resto`, `biblia-${l}`].map((n) => (existsSync(j('scripts', 'datos', 'glosario', `${n}.json`)) ? glos(n) : {})));
escribir(j('data', 'biblia', 'glosario.json'), { en: capas('en'), es: capas('es') });

// ---- 4) paquetes descargables (con su peso real)
const FIJO = /^(data\/biblia\/|assets\/oido\/|assets\/audio\/)|\.(mp3|m4a|ogg|wav|webm|gz)$/;
const peso = (rutas) => rutas.reduce((s, r) => s + statSync(j(r)).size, 0);
const bibliaFiles = [...listar(j('data', 'biblia'), (f) => f.endsWith('.json')).map(url)].sort();
const paquetes = [
  { id: 'historia', nombre: { es: 'Historia de Granma', en: 'Granma\'s story' }, icono: '📖', archivos: ['data/historia.json', 'data/historia3.json', 'data/historia4.json'] },
  { id: 'recetas', nombre: { es: 'Recetas mexicanas', en: 'Mexican recipes' }, icono: '🍲', archivos: ['data/recetas.json', ...recetas.map((r) => `recetas/${r.id}.html`)] },
  { id: 'cotorreo', nombre: { es: 'Cotorreo con Granma', en: 'Chat with Granma' }, icono: '😄', archivos: ['data/cotorreo.json'] },
  ...(vozGranma.length ? [{ id: 'voz-granma', opcional: true, nombre: { es: 'La voz de Granma en español', en: 'Granma\'s voice in Spanish' }, icono: '🎙️', nota: { es: 'Opcional · la voz de Granma (hecha con IA) se oye sin internet', en: 'Optional · Granma\'s voice (made with AI) plays offline' }, archivos: vozGranma }] : []),
  // En inglés va aparte: cada quien baja solo el idioma que quiere oír (cada uno pesa decenas de MB)
  ...(vozGranmaEn.length ? [{ id: 'voz-granma-en', opcional: true, nombre: { es: 'La voz de Granma en inglés', en: 'Granma\'s voice in English' }, icono: '🎙️', nota: { es: 'Opcional · Granma te habla en inglés con su voz (hecha con IA), sin internet', en: 'Optional · Granma speaks English in her own voice (made with AI), offline' }, archivos: vozGranmaEn }] : []),
  { id: 'consejos', nombre: { es: 'Consejos del Abuelo', en: 'Grandpa\'s advice' }, icono: '🎩', archivos: ['data/consejos.json', ...audioFiles] },
  { id: 'italianas', nombre: { es: 'Recetas italianas', en: 'Italian recipes' }, icono: '🍝', archivos: [], proximamente: true },
  { id: 'biblia', nombre: { es: 'Biblia (RV1909, KJV y WEB)', en: 'Bible (RV1909, KJV and WEB)' }, icono: '✝️', archivos: bibliaFiles },
  // Opcionales (no cuentan para la meta de 50 MB ni se bajan con «Descargar todo»): reconocimiento de voz dentro del teléfono
  { id: 'oido-en', opcional: true, nombre: { es: 'Oído de Granma: inglés', en: 'Granma\'s ear: English' }, icono: '👂', archivos: ['assets/oido/vosk.js', 'assets/oido/modelo-en.tar.gz', 'assets/oido/LICENCIAS.md', 'assets/oido/LICENSE-APACHE-2.0.txt'] },
  { id: 'oido-es', opcional: true, nombre: { es: 'Oído de Granma: español', en: 'Granma\'s ear: Spanish' }, icono: '👂', archivos: ['assets/oido/vosk.js', 'assets/oido/modelo-es.tar.gz', 'assets/oido/LICENCIAS.md', 'assets/oido/LICENSE-APACHE-2.0.txt'] },
].map((p) => {
  // «Vivos»: lo que puede cambiar con el tiempo y se vuelve a bajar sin costo (datos y páginas chicas). La Biblia, el audio y los modelos de voz
  // son de versión fija. `datos` es la huella de los vivos: si cambia, la app pone al día los paquetes que la persona ya había bajado
  // (si no, el service worker sirve para siempre la copia vieja y las recetas nuevas nunca salen).
  const vivos = p.archivos.filter((r) => !FIJO.test(r));
  const h = createHash('sha1'); for (const r of vivos) h.update(r + '\0').update(readFileSync(j(r)));
  return { ...p, bytes: peso(p.archivos), vivos, ...(vivos.length ? { datos: h.digest('hex').slice(0, 10) } : {}) };
});
escribir(j('data', 'paquetes.json'), { fmt: 1, paquetes: paquetes.map((p) => p) });

// ---- robots.txt y sitemap.xml (con la dirección pública)
escribir(j('robots.txt'), `User-agent: *\nAllow: /\nDisallow: /demo-animaciones.html\nSitemap: ${SITIO}sitemap.xml\n`);
escribir(j('sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[SITIO, ...recetas.map((r) => `${SITIO}recetas/${r.id}.html`)].map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);

// ---- 3) nucleo (cache de la app) + version por contenido
const nucleo = [
  'index.html', 'manifest.webmanifest', 'data/paquetes.json', 'data/audios.json', 'data/glosario.json', 'data/coloquial.json', 'data/reglas.json', 'data/platicas.json', 'data/maestra-encuesta.json', 'data/maestra-tobe.json', 'data/maestra-misiones.json', 'data/maestra-frases.json', 'data/regiones.json', 'data/camino.json', 'data/mapa-mexico.json', 'data/escrituras.json', 'data/mapa-escrituras.json', ...listar(j('data', 'escrituras', 'videos')).map(url), 'data/loteria.json', 'data/convivencia.json', 'data/convivir.json', 'data/juegos-calle.json', 'data/rondas.json',
  'demo-animaciones.html', ...listar(j('css')).map(url), ...listar(j('js')).map(url), ...listar(j('assets', 'animaciones')).map(url),
  ...listar(j('assets', 'personajes'), (f) => /\/(granma-(contenta|hablando|carinosa|pensando|aplaudiendo)|abuelo-(serio|hablando|sonrisa|asintiendo|aconsejando))\.svg$/.test(f.split(sep).join('/'))).map(url),
  ...listar(j('assets', 'logo')).map(url),
  ...listar(j('assets', 'platillos')).map(url), // fotos de los platillos de la cocina del mar (generadas con IA, ~80 KB): sirven sin internet
  ...listar(j('assets', 'iconos'), (f) => !/og-1200/.test(f)).map(url),
].sort();
const hash = createHash('sha1');
for (const f of nucleo) hash.update(f).update(readFileSync(j(f)));
const VERSION = hash.digest('hex').slice(0, 10);
// Ilustraciones de la Lotería: NO van en el núcleo (pesan varios MB). Se guardan en su propio caché al abrir #/loteria;
// su versión es la de las imágenes, así un cambio de código no las vuelve a bajar.
const loteria = existsSync(j('assets', 'loteria')) ? listar(j('assets', 'loteria'), (f) => f.endsWith('.webp')).map(url).sort() : [];
const hashLot = createHash('sha1');
for (const f of loteria) hashLot.update(f).update(readFileSync(j(f)));
const LOT_VERSION = hashLot.digest('hex').slice(0, 10);
let sw = readFileSync(j('sw.js'), 'utf8');
sw = sw.replace(/\/\*NUCLEO:INICIO\*\/[\s\S]*?\/\*NUCLEO:FIN\*\//, `/*NUCLEO:INICIO*/\nconst VERSION = '${VERSION}';\nconst NUCLEO = ${JSON.stringify(nucleo, null, 1)};\nconst LOT_VERSION = '${LOT_VERSION}';\nconst LOTERIA = ${JSON.stringify(loteria, null, 1)};\n/*NUCLEO:FIN*/`);
writeFileSync(j('sw.js'), sw);

const total = paquetes.filter((p) => !p.opcional).reduce((s, p) => s + p.bytes, 0) + peso(nucleo);
console.log(`nucleo ${nucleo.length} archivos (${(peso(nucleo) / 1024).toFixed(0)} KB) v${VERSION}`);
console.log(`lotería: ${loteria.length} ilustraciones fuera del núcleo (${(peso(loteria) / 1024).toFixed(0)} KB, se guardan al abrir la Lotería) v${LOT_VERSION}`);
for (const p of paquetes) console.log(`  ${p.id.padEnd(10)} ${(p.bytes / 1048576).toFixed(2)} MB  ${p.archivos.length} archivos`);
console.log(`TOTAL ${(total / 1048576).toFixed(2)} MB (meta < 50 MB)`);
console.log(`CREDITS.md: ${escribirCreditos(RAIZ)} renglones de créditos y procedencia`);
