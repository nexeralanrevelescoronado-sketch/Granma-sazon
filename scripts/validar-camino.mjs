// Validador del contenido del camino por México (data de scripts/datos/camino/*.json). Sin dependencias.
// Uso: node scripts/validar-camino.mjs scripts/datos/camino/<archivo>.json [...]     (sin argumentos: valida todos los de la carpeta menos base.json)
//      node scripts/validar-camino.mjs --base scripts/datos/camino-destinos/destinos.json scripts/datos/camino-destinos/<archivo>.json   (contenido de destinos)
// Lo usan también test/camino-contenido.test.mjs y scripts/build.mjs.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { validarPueblos, pueblosParaApp } from './validar-pueblos.mjs';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const TIPOS = ['barranca', 'cascada', 'playa', 'bosque', 'desierto', 'laguna', 'volcan', 'cueva', 'isla', 'rio', 'canon', 'reserva', 'mirador', 'formacion', 'manantial', 'duna', 'arrecife', 'selva', 'sierra', 'cenote', 'termales', 'presa', 'lago', 'cerro', 'bahia', 'humedal'];
const ALCANCES = ['local', 'regional', 'nacional'];
// Reglas de contenido de Granma (skill contenido-granma): nada de groserías, nada que suene feo, nada de alcohol, nada de marcas.
const PROHIBIDAS = ['puta', 'puto', 'pendejo', 'pendeja', 'cabron', 'verga', 'chingar', 'chingada', 'culero', 'mierda', 'coño', 'joder', 'carajo', 'idiota', 'estupid', 'imbecil', 'maricon', 'pinche', 'fuck', 'shit', 'bitch', 'asshole', 'damn', 'stupid', 'idiot', 'infierno', 'hell', 'castigo', 'arrepentir', 'culpa', 'verguenza'];
const FEO = ['veneno', 'poison', 'muerte', 'muerto', 'death', 'dead', 'sangre', 'blood', 'guerra', 'war', 'batalla', 'battle', 'soldado', 'soldier', 'borracho', 'drunk', 'diablo', 'devil', 'droga', 'drug', 'narco', 'cartel', 'asesin', 'murder', 'violencia', 'violence', 'secuestro', 'kidnap', 'sacrific', 'matar', 'kill'];
const ALCOHOL = ['tequila', 'mezcal', 'cerveza', 'beer', 'vino', 'wine', 'pulque', 'licor', 'liquor', 'whisky', 'vodka', 'ron ', 'brandy', 'sotol', 'bacanora', 'raicilla', 'cantina', 'brindis', 'borrach', 'cheve', 'chela', 'michelada', 'margarita', 'tabentun', 'xtabentun', 'alcoholic', 'alcoholica'];
const MARCAS = ['coca-cola', 'coca cola', 'pepsi', 'oxxo', 'walmart', 'starbucks', 'mcdonald', 'burger king', 'kfc', 'uber', 'netflix', 'disney', 'instagram', 'facebook', 'tiktok', 'whatsapp', 'google', 'apple', 'nike', 'adidas', 'bimbo', 'sabritas', 'maseca', 'knorr', 'chepe', 'volaris', 'aeromexico', 'tripadvisor', 'airbnb'];

const faltaTexto = (o, k, max, min = 1) => !o || typeof o[k] !== 'string' || o[k].trim().length < min || o[k].length > max;
const bil = (o, max, min = 1) => o && typeof o === 'object' && ['es', 'en'].every((l) => typeof o[l] === 'string' && o[l].trim().length >= min && o[l].length <= max);
const frases = (t) => (String(t).match(/[^.!?¡¿]+[.!?]+/g) || [String(t)]).filter((x) => x.trim()).length;

export function cargarContexto(archivoBase) {
  const recetas = JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')).map((r) => r.id);
  const h4 = JSON.parse(readFileSync(join(R, 'data/historia4.json'), 'utf8')).capitulos.map((c) => c.id);
  const base = JSON.parse(readFileSync(archivoBase ? join(R, archivoBase) : join(R, 'scripts/datos/camino/base.json'), 'utf8')); // --base: p. ej. scripts/datos/camino-destinos/destinos.json (misma forma: { paradas:[…] })
  return { recetas: new Set(recetas), historia4: new Set(h4), base };
}

/** Todo el texto de una parada (para buscar palabras que no van). */
export function textoDe(p) {
  const t = []; const s = (o) => { if (typeof o === 'string') t.push(o); else if (Array.isArray(o)) o.forEach(s); else if (o && typeof o === 'object') Object.values(o).forEach(s); };
  s({ ...p, emoji: undefined }); return t.join(' | ');
}

/** Devuelve { errores: [], avisos: [] } para una lista de paradas (el contenido de un archivo). */
export function validarParadas(paradas, ctx = cargarContexto()) {
  const errores = [], avisos = [], vistos = new Set();
  if (!Array.isArray(paradas)) return { errores: ['El archivo debe ser una lista de paradas'], avisos };
  for (const p of paradas) {
    const id = p?.id, e = (m) => errores.push(`${id || '(sin id)'}: ${m}`), a = (m) => avisos.push(`${id || '(sin id)'}: ${m}`);
    const base = ctx.base.paradas.find((x) => x.id === id);
    if (!base) { e('id que no está en base.json'); continue; }
    if (vistos.has(id)) e('parada repetida'); vistos.add(id);
    const ok = ['id', 'intro', 'comer', 'palabras', 'visitar', 'dato'];
    for (const k of Object.keys(p)) if (!ok.includes(k)) e(`campo que no existe en el esquema: «${k}» (las coordenadas, el emblema y los capítulos de Granma ya están en base.json)`);
    if (!bil(p.intro, 320, 60)) e('intro: debe traer es y en (60 a 320 caracteres cada uno)');
    else { for (const l of ['es', 'en']) { const n = frases(p.intro[l]); if (n < 2 || n > 4) e(`intro.${l}: debe tener de 2 a 4 frases (tiene ${n})`); } if (!/mij[oa]/i.test(p.intro.es)) e('intro.es: lo cuenta Granma y le dice «mijo» o «mija» a la persona'); if (/mij[oa]/i.test(p.intro.en)) a('intro.en: en inglés mejor «dear» o «sweetheart» que «mijo» (la app cambia «mijo/mija» solo en español)'); }
    if (p.dato !== undefined && !bil(p.dato, 160, 20)) e('dato: es y en (20 a 160 caracteres)');
    // comer
    if (!Array.isArray(p.comer) || p.comer.length !== 3) e('comer: exactamente 3 platillos o bebidas');
    else for (const [i, c] of p.comer.entries()) {
      const w = `comer[${i}]`;
      if (faltaTexto(c, 'id', 40, 3) || !/^[a-z0-9-]+$/.test(c.id)) e(`${w}.id: texto corto en minúsculas con guiones`);
      if (!bil(c.nombre, 60, 2)) e(`${w}.nombre: es y en`);
      if (!bil(c.que, 130, 20)) e(`${w}.que: es y en (20 a 130 caracteres: qué es, en palabras sencillas)`);
      if (faltaTexto(c, 'emoji', 8, 1)) e(`${w}.emoji: uno`);
      if (c.receta != null && !ctx.recetas.has(c.receta)) e(`${w}.receta: «${c.receta}» no existe en data/recetas.json`);
      if (c.receta === undefined) e(`${w}.receta: pon el id de la receta de Granma o null`);
    }
    if (Array.isArray(p.comer) && base.region && p.comer.filter((c) => c.receta).length < 1) a('comer: esta parada tiene recetas de Granma; enlaza al menos una con «receta»');
    // palabras
    if (!Array.isArray(p.palabras) || p.palabras.length !== 3) e('palabras: exactamente 3');
    else for (const [i, w0] of p.palabras.entries()) {
      const w = `palabras[${i}]`;
      if (faltaTexto(w0, 'frase', 40, 2)) e(`${w}.frase: la palabra o expresión, tal como se dice`);
      if (!bil(w0.sig, 130, 8)) e(`${w}.sig: significado en es y en (8 a 130)`);
      if (!bil(w0.uso, 180, 20)) e(`${w}.uso: cuándo y con quién se usa, en es y en (20 a 180)`);
      if (!bil(w0.ejemplo, 140, 10)) e(`${w}.ejemplo: una frase de ejemplo en es y en (10 a 140)`);
      else if (!norm(w0.ejemplo.es).includes(norm(w0.frase).replace(/[¡!¿?]/g, ''))) e(`${w}.ejemplo.es: debe traer la frase «${w0.frase}» tal cual`);
      if (!ALCANCES.includes(w0.alcance)) e(`${w}.alcance: ${ALCANCES.join(' | ')} (local = solo de esta ciudad o estado; regional = de una zona del país; nacional = se oye en todo México)`);
    }
    if (Array.isArray(p.palabras) && p.palabras.filter((x) => x.alcance === 'local' || x.alcance === 'regional').length < 2) a('palabras: lo ideal es que al menos 2 sean propias de la región (alcance local o regional)');
    // visitar
    let sinCoord = 0;
    if (!Array.isArray(p.visitar) || p.visitar.length < 3 || p.visitar.length > 4) e('visitar: 3 lugares NATURALES (cascada, barranca, playa, bosque, laguna, volcán…) en este estado o muy cerca (4 solo si el dueño pidió sumar uno)');
    else for (const [i, v] of p.visitar.entries()) {
      const w = `visitar[${i}]`;
      if (faltaTexto(v, 'id', 40, 3) || !/^[a-z0-9-]+$/.test(v.id)) e(`${w}.id: texto corto en minúsculas con guiones`);
      if (!bil(v.nombre, 70, 3)) e(`${w}.nombre: es y en (el nombre oficial; en inglés puede ser igual)`);
      if (!bil(v.desc, 150, 25)) e(`${w}.desc: es y en (25 a 150 caracteres: qué se ve y por qué es bonito)`);
      if (!TIPOS.includes(v.tipo)) e(`${w}.tipo: uno de ${TIPOS.join(', ')}`);
      if (faltaTexto(v, 'emoji', 8, 1)) e(`${w}.emoji: uno`);
      // coordenada confirmada en Google (Places): de ahí salen los km en línea recta de la tarjeta; ni lejos de México ni a más de 450 km de la ciudad de la parada
      if (v.lat === undefined && v.lon === undefined) sinCoord++;      // los destinos se van completando: sin coordenada la tarjeta no muestra km (solo avisa)
      else if (!(Number.isFinite(v.lat) && Number.isFinite(v.lon) && v.lat >= 14 && v.lat <= 33 && v.lon >= -118 && v.lon <= -86)) e(`${w}: «lat» y «lon» deben ir juntas y ser una coordenada real dentro de México`);
      else if (Number.isFinite(base.lat) && Number.isFinite(base.lon)) {
        const R = Math.PI / 180, dl = (v.lon - base.lon) * R, f1 = base.lat * R, f2 = v.lat * R, h = Math.sin((f2 - f1) / 2) ** 2 + Math.cos(f1) * Math.cos(f2) * Math.sin(dl / 2) ** 2;
        if (2 * 6371 * Math.asin(Math.sqrt(h)) > 450) e(`${w}: la coordenada queda a más de 450 km de ${base.ciudad}; revísala`);
      }
      // los lugares que cobran entrada lo dicen en su texto Y llevan la marca (la app la muestra igual en todos: «Con entrada»)
      if ('entrada' in v && v.entrada !== true) e(`${w}.entrada: solo puede ser true (si no cobra, no se pone)`);
      const cobra = /se visita con entrada|cobra (una )?(peque[ñn]a )?entrada|balnearios? con entrada/.test(norm(v.desc && v.desc.es)) || /pay to enter|entr(y|ance) fee/.test(String(v.desc && v.desc.en).toLowerCase());
      if (cobra && v.entrada !== true) e(`${w}: el texto dice que cobra entrada; falta "entrada": true`);
      if (v.entrada === true && !cobra) e(`${w}: lleva "entrada": true pero el texto no lo dice (en es: «se visita con entrada»; en en: «you pay to enter»)`);
    }
    if (sinCoord) a(`visitar: ${sinCoord} lugar(es) sin coordenada todavía (no muestran km)`);
    // palabras que no van (en todo el texto de la parada)
    const todo = norm(textoDe(p));
    const busca = (lista, motivo, exentos = []) => { for (const w of lista) { let t = todo; for (const x of exentos) t = t.split(x).join(' '); if (new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(t)) e(`${motivo}: «${w}»`); } };
    busca(PROHIBIDAS, 'palabra que no va en la app');
    busca(FEO, 'nada que suene feo (veneno, muerte, guerra, diablo…)', ['torta ahogada', 'tortas ahogadas']);
    busca(ALCOHOL, 'nada de alcohol (es una app para toda la familia)');
    busca(MARCAS, 'nada de marcas comerciales');
  }
  // únicos entre todos
  const ids = new Map(); for (const p of paradas) for (const [k, lista] of [['comer', p.comer], ['visitar', p.visitar]]) for (const x of Array.isArray(lista) ? lista : []) { const clave = `${k}:${x.id}`; if (ids.has(clave)) errores.push(`${p.id}: ${k} «${x.id}» ya existe en ${ids.get(clave)}`); else ids.set(clave, p.id); }
  return { errores, avisos };
}

/** Lee y valida los archivos de contenido de una carpeta (todos menos los de base) contra una base; devuelve { contenido, errores, avisos, faltan }. */
function leerContenido(dir, ctx, excluir) {
  const contenido = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && !excluir.includes(x)).sort()) contenido.push(...JSON.parse(readFileSync(join(dir, f), 'utf8')));
  const { errores, avisos } = validarParadas(contenido, ctx);
  const faltan = ctx.base.paradas.filter((b) => !contenido.some((c) => c.id === b.id)).map((b) => b.id);
  if (faltan.length) errores.push(`faltan paradas: ${faltan.join(', ')}`);
  return { contenido, errores, avisos };
}

export const ESCENAS_MIRADOR = ['lugar', 'playa', 'barranca', 'cascada', 'mirador'];
/** Valida scripts/datos/camino-mirador.json (lo que se ve en la vista 360 de cada parada y sus vistas extra con coordenada verificada). */
export function validarMirador(m, ids) {
  const e = [], txt = (o, max) => o && typeof o.es === 'string' && typeof o.en === 'string' && o.es.trim() && o.en.trim() && o.es.length <= max && o.en.length <= max;
  if (!m || typeof m.paradas !== 'object') return ['camino-mirador.json: falta «paradas»'];
  const vistos = new Set();
  for (const [id, v] of Object.entries(m.paradas)) {
    if (!ids.includes(id)) e.push(`mirador: parada desconocida «${id}»`);
    if (!txt(v.que, 220)) e.push(`mirador ${id}: «que» necesita es y en (≤ 220)`);
    if (v.historia !== undefined) { // opcional: historia del lugar (dato del dueño; la app la rotula «sacado de internet / IA, puede tener errores»)
      const h = v.historia;
      if (!h || !txt(h.intro, 260) || !Array.isArray(h.items) || h.items.length < 1 || h.items.length > 8 || !h.items.every((x) => x && txt(x.t, 60) && txt(x.x, 420))) e.push(`mirador ${id}: «historia» necesita intro (≤ 260) y de 1 a 8 renglones con t (≤ 60) y x (≤ 420) en es y en`);
    }
    if (v.reto !== undefined) { // opcional: el reto de la vista 360 (2 preguntas). La respuesta tiene que estar LITERAL en el texto del lugar (nada inventado)
      const nrm = (t) => String(t).toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      const textoDe = (L) => nrm([v.que && v.que[L], v.historia && v.historia.intro && v.historia.intro[L], ...((v.historia && v.historia.items) || []).flatMap((x) => [x.t && x.t[L], x.x && x.x[L]])].join(' '));
      if (!v.historia) e.push(`mirador ${id}: «reto» necesita «historia» (de ahí salen las respuestas)`);
      else if (!Array.isArray(v.reto) || v.reto.length !== 2) e.push(`mirador ${id}: «reto» lleva exactamente 2 preguntas`);
      else for (const [i, r] of v.reto.entries()) {
        const d = `mirador ${id}: reto ${i + 1}`;
        if (!r || !txt(r.q, 140) || !txt(r.ok, 60) || !Array.isArray(r.no) || r.no.length !== 2 || !r.no.every((x) => txt(x, 60))) { e.push(`${d}: q (≤ 140), ok y 2 «no» (≤ 60) en es y en`); continue; }
        for (const L of ['es', 'en']) {
          const t = textoDe(L), todas = [r.ok[L], ...r.no.map((x) => x[L])].map(nrm);
          if (!t.includes(nrm(r.ok[L]))) e.push(`${d}: la respuesta «${r.ok[L]}» no está en el texto del lugar (${L})`);
          for (const x of r.no) if (t.includes(nrm(x[L]))) e.push(`${d}: la opción equivocada «${x[L]}» sí aparece en el texto del lugar (${L})`);
          if (new Set(todas).size !== 3) e.push(`${d}: opciones repetidas (${L})`);
        }
      }
    }
    for (const q of v.puntos || []) {
      const d = `mirador ${id}/${q.id}`;
      if (!/^[a-z0-9-]{3,40}$/.test(q.id || '') || vistos.has(q.id) || ids.includes(q.id)) e.push(`${d}: id inválido o repetido`);
      vistos.add(q.id);
      if (!txt(q.nombre, 60) || !txt(q.desc, 220)) e.push(`${d}: nombre (≤ 60) y desc (≤ 220) en es y en`);
      if (!ESCENAS_MIRADOR.includes(q.escena)) e.push(`${d}: escena «${q.escena}» no existe`);
      if (!(q.lat >= 14 && q.lat <= 33 && q.lon >= -118 && q.lon <= -86)) e.push(`${d}: coordenada fuera de México`);
      if (!/^https:\/\//.test(q.fuente || '')) e.push(`${d}: falta la fuente (https) de la coordenada`);
    }
  }
  for (const id of ids) if (!m.paradas[id]) e.push(`mirador: falta «que» de ${id}`);
  return e;
}

/** Une base.json (la ruta de 20 paradas) y, si existen, los destinos de scripts/datos/camino-destinos/ con todo su contenido, y devuelve el objeto de data/camino.json (o lanza con los errores).
 *  fmt 1 = solo la ruta; fmt 2 = ruta + destinos (con zona, intereses, nivel y los catálogos de intereses y zonas). */
export function armarCamino(dir = join(R, 'scripts/datos/camino'), dirDestinos = join(R, 'scripts/datos/camino-destinos')) {
  const ctx = cargarContexto();
  const ruta = leerContenido(dir, ctx, ['base.json']);
  const archivoDestinos = join(dirDestinos, 'destinos.json');
  const hayDestinos = existsSync(archivoDestinos);
  const catalogo = hayDestinos ? JSON.parse(readFileSync(archivoDestinos, 'utf8')) : null;
  let errores = [...ruta.errores], avisos = [...ruta.avisos], dest = { contenido: [] };
  if (hayDestinos) {
    const ctxD = cargarContexto(relative(R, archivoDestinos));
    dest = leerContenido(dirDestinos, ctxD, ['destinos.json']);
    errores = errores.concat(dest.errores); avisos = avisos.concat(dest.avisos);
    const repetidos = catalogo.paradas.filter((d) => ctx.base.paradas.some((b) => b.id === d.id)).map((d) => d.id);
    if (repetidos.length) errores.push(`destinos con id de la ruta: ${repetidos.join(', ')}`);
  }
  const ids = ctx.base.paradas.map((b) => b.id).concat(catalogo ? catalogo.paradas.map((d) => d.id) : []);
  const archivoMirador = join(R, 'scripts/datos/camino-mirador.json');
  const mirador = existsSync(archivoMirador) ? JSON.parse(readFileSync(archivoMirador, 'utf8')) : null;
  if (mirador) errores = errores.concat(validarMirador(mirador, ids));
  const archivoPueblos = join(R, 'scripts/datos/camino-pueblos.json');
  const pueblos = existsSync(archivoPueblos) ? JSON.parse(readFileSync(archivoPueblos, 'utf8')) : null;
  if (pueblos) {
    const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
    const vp = validarPueblos(pueblos, { mapa, paradas: [...ctx.base.paradas, ...(catalogo ? catalogo.paradas : [])] });
    errores = errores.concat(vp.errores); avisos = avisos.concat(vp.avisos);
  }
  if (errores.length) { const x = new Error('Contenido del camino con errores:\n  ' + errores.join('\n  ')); x.errores = errores; throw x; }
  const vista = (id) => { const m = mirador?.paradas?.[id]; return m ? { mirador: { que: m.que, ...(m.historia ? { historia: m.historia } : {}), ...(m.reto ? { reto: m.reto } : {}), ...(m.puntos ? { puntos: m.puntos.map(({ fuente, ...q }) => q) } : {}) } } : {}; };
  const unir = (b, c, extra) => ({ ...b, ...extra, intro: c.intro, ...(c.dato ? { dato: c.dato } : {}), comer: c.comer, palabras: c.palabras, visitar: c.visitar, ...vista(b.id) });
  const principales = catalogo?.principales || {};
  const paradas = ctx.base.paradas.map((b) => unir(b, ruta.contenido.find((x) => x.id === b.id), { nivel: 'ruta', ...(principales[b.id] ? { zona: principales[b.id].zona, intereses: principales[b.id].intereses } : {}) }))
    .concat(hayDestinos ? catalogo.paradas.map((d) => unir(d, dest.contenido.find((x) => x.id === d.id), { nivel: 'destino' })) : []);
  return { fmt: hayDestinos ? 2 : 1, ruta: ctx.base.ruta, ...(hayDestinos ? { intereses: catalogo.intereses, zonas: catalogo.zonas } : {}), paradas, ...(pueblos ? { pueblos: pueblosParaApp(pueblos) } : {}), avisos };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = join(R, 'scripts/datos/camino'), todo = process.argv.slice(2);
  const ib = todo.indexOf('--base'), archivoBase = ib >= 0 ? todo[ib + 1] : undefined;
  const args = todo.filter((_, i) => i !== ib && i !== ib + 1 || ib < 0);
  const ctx = cargarContexto(archivoBase);
  const archivos = args.length ? args : readdirSync(dir).filter((x) => x.endsWith('.json') && x !== 'base.json').map((x) => join(dir, x));
  let mal = 0;
  for (const f of archivos) {
    if (!existsSync(f)) { console.log(`✘ ${f}: no existe`); mal++; continue; }
    const { errores, avisos } = validarParadas(JSON.parse(readFileSync(f, 'utf8')), ctx);
    console.log(`${errores.length ? '✘' : '✔'} ${f}: ${errores.length} error(es), ${avisos.length} aviso(s)`);
    for (const x of errores) console.log('   ✘ ' + x); for (const x of avisos) console.log('   ⚠ ' + x);
    mal += errores.length;
  }
  process.exit(mal ? 1 : 0);
}
