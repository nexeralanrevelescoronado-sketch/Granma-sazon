// «El Camino de las Escrituras»: arma data/escrituras.json desde scripts/datos/escrituras/ y lo valida (lanza si algo no cumple).
// Uso: node scripts/validar-escrituras.mjs   (solo valida y dice qué encontró)   ·   build.mjs llama a armarEscrituras().
//
// Lo que se comprueba, sin IA:
//   · los 66 libros, en el orden de la Biblia, cada uno con su lugar y su ruta; la ruta empieza donde terminó la del libro anterior;
//   · cada lugar con coordenadas dentro del mapa, su nombre antiguo y su nombre de hoy, en español e inglés;
//   · cada ficha de estudio completa en los dos idiomas, con sus referencias existentes en la Biblia;
//   · cada «palabra» de la cadena lingüística aparece LITERAL en el versículo que cita: la española en la Reina-Valera 1909 y la
//     inglesa en la King James (las dos de dominio público, en data/biblia/). El texto del versículo nunca se escribe a mano;
//   · cada video «Antes de leer» (videos.json): frases en es/en sin comillas (lo literal solo va en las fichas de cita, que se leen de la
//     Biblia), su palabra clave literal en la frase, cada frase respaldada por pasajes que existen, un arte conocido, a lo más 4 versículos
//     por cita, y al menos una escena que apunte a Jesús con un pasaje del Nuevo Testamento;
//   · cada dibujo corresponde a lo que dice su escena (dic 2026): el catálogo scripts/datos/escrituras/artes/*.json dice qué muestra
//     cada arte y a qué pasajes corresponde, y una escena solo puede usar un dibujo que corresponda a uno de sus pasajes («base»).
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VARIANTES, VOCES_VIDEO, PORTADA_S, estimarSegundos } from '../js/escrituras/escenas.js';
import { ARTES, MODULO_DE, REPETIDOS } from './artes-todas.mjs';
import { GRABADAS, rutaVozVideo, clipsDeEscena } from '../js/escrituras/voces.js';   // todos los dibujos (la app los carga por libro)

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const J = (...p) => JSON.parse(readFileSync(join(RAIZ, ...p), 'utf8'));
export const CAJA = { lon0: 10, lon1: 50, lat0: 24, lat1: 44 };   // la misma de js/escrituras/geografia.js (lo comprueba la prueba)
const TIPOS = new Set(['ciudad', 'monte', 'region', 'isla', 'rio']);
const IDIOMAS = new Set(['he', 'arc', 'gr']);                // hebreo, arameo, griego
/** El aviso que acompaña SIEMPRE a las fichas (regla del dueño: lo que sale de internet o de una IA se avisa). */
export const AVISO = {
  es: 'Estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada. El texto bíblico sí es el de la Reina-Valera 1909 y la King James, tal cual.',
  en: 'This information came from the internet and from an AI. AI can make mistakes and the information may not be fully verified. The Bible text itself is the Reina-Valera 1909 and the King James Version, exactly as written.',
};

const bil = (o) => !!o && typeof o.es === 'string' && typeof o.en === 'string' && o.es.trim().length > 0 && o.en.trim().length > 0;
const norm = (s) => String(s).toLowerCase().replace(/[¡!¿?.,;:«»"“”'’()\[\]—–-]/g, ' ').replace(/\s+/g, ' ').trim();
const contiene = (texto, frase) => (` ${norm(texto)} `).includes(` ${norm(frase)} `);
// Sana doctrina y sin acusar (pedido del dueño, dic 2026): el video cuenta lo que el pasaje cuenta, con gracia (Juan 8:10-11, «Ni yo te condeno»).
// La voz del video no le pone etiquetas a una persona ni a un pueblo, y no señala a quien lo ve. Si el pasaje trae esa palabra, va literal en una ficha de cita.
export const SIN_ACUSAR = {
  es: /\b(la pecadora|la ad[uú]ltera|la ramera|la prostituta|el traidor|los traidores|hip[oó]critas?|incr[eé]dul[oa]s?|gente mala|los malos|malvad[oa]s?|cobardes?|tont[oa]s?|mentiros[oa]s?|por tu culpa|eres una? pecador[a]?|qu[eé] verg[uü]enza|se lo merec[ií]a[n]?)\b/i,
  en: /\b(the sinful woman|adulteress|harlot|prostitute|traitors?|hypocrites?|unbelievers?|wicked|bad people|cowards?|stupid|liars?|your fault|you are a sinner|shame on|deserved it)\b/i
};
// A Jesús nunca se le dibuja ni se le describe con cabello blanco (pedido del dueño, dic 2026).
export const CABELLO_BLANCO = { es: /\b(cabellos?|pelo|cabeza)\s+(tan\s+|muy\s+|era[n]?\s+)?blanc[oa]s?\b/i, en: /\b(white hair|hair\s+(was\s+|as\s+|were\s+)?white)\b/i };
/** Revisa un texto del video (frase, pregunta) y devuelve qué regla rompe, o nada. */
export const tonoDelVideo = (texto, idioma) => {
  const a = String(texto).match(SIN_ACUSAR[idioma]); if (a) return `sin etiquetas que acusan («${a[0]}»): cuenta lo que pasó con gracia; si el pasaje lo dice, va en una ficha de cita`;
  const c = String(texto).match(CABELLO_BLANCO[idioma]); if (c) return `sin cabello blanco («${c[0]}»): a Jesús no se le describe ni se le dibuja así`;
  return '';
};

/** `fichas` permite probar el validador con fichas que no están en el repositorio. */
/** Un pasaje del catálogo de dibujos: «sal», «gen1», «gen12-36», «exo2:1-10» o «NT» (cualquier libro del Nuevo Testamento). Pura. */
export function leerPasaje(txt) {
  if (txt === 'NT') return { nt: true };
  const m = /^([1-3]?[a-z]{2,3})(?:(\d+)(?:-(\d+))?(?::(\d+)(?:-(\d+))?)?)?$/.exec(String(txt));
  if (!m || (m[3] && m[4])) return null;
  const c0 = m[2] ? +m[2] : 0, c1 = m[3] ? +m[3] : c0, v0 = m[4] ? +m[4] : 0, v1 = m[5] ? +m[5] : v0;
  return c1 < c0 || v1 < v0 ? null : { libro: m[1], c0, c1, v0, v1 };
}
/** ¿El pasaje del catálogo toca esta referencia de una escena ({libro, cap, desde, hasta})? Pura. */
export function pasajeToca(p, r, NT) {
  if (!p || !r) return false;
  if (p.nt) return NT.has(r.libro);
  if (p.libro !== r.libro) return false;
  if (!p.c0) return true;
  if (r.cap < p.c0 || r.cap > p.c1) return false;
  if (!p.v0) return true;
  const d = r.desde ?? r.v, h = r.hasta ?? r.v ?? r.desde;
  return d <= p.v1 && h >= p.v0;
}
/** El catálogo de dibujos, sumando todos los archivos de scripts/datos/escrituras/artes/ (cada grupo de libros trae el suyo). */
export function leerCatalogoArtes() {
  const carpeta = join(RAIZ, 'scripts', 'datos', 'escrituras', 'artes'), artes = {}, amplia = [], repetidos = [];
  for (const f of existsSync(carpeta) ? readdirSync(carpeta).filter((x) => x.endsWith('.json')).sort() : []) {
    const d = JSON.parse(readFileSync(join(carpeta, f), 'utf8'));
    for (const [n, a] of Object.entries(d.artes || {})) { if (artes[n]) repetidos.push(n); artes[n] = { ...a, pasajes: [...(a.pasajes || [])] }; }
    for (const [n, ps] of Object.entries(d.amplia || {})) amplia.push([n, ps, f]);
  }
  return { artes, amplia, repetidos };
}

export function armarEscrituras({ estricto = true, fichas: fichasDadas, videos: videosDados, artes: artesDados } = {}) {
  const errores = [];
  const mal = (m) => errores.push(m);
  const dir = ['scripts', 'datos', 'escrituras'];
  const lugares = J(...dir, 'lugares.json'), camino = J(...dir, 'camino.json');
  const fichas = fichasDadas || (existsSync(join(RAIZ, ...dir, 'fichas.json')) ? J(...dir, 'fichas.json') : []);
  const biblia = J('data', 'biblia', 'libros.json').libros;
  const capsDe = new Map(biblia.map((l) => [l.id, l.caps]));
  const textos = new Map();
  const verso = (version, libro, cap, v) => {
    const k = `${version}/${libro}`;
    if (!textos.has(k)) textos.set(k, J('data', 'biblia', version, `${libro}.json`).c);
    const c = textos.get(k)[cap - 1];
    return c ? c[v - 1] : undefined;
  };
  const refOk = (r, donde) => {
    if (!r || !capsDe.has(r.libro)) { mal(`${donde}: libro desconocido en la referencia ${JSON.stringify(r)}`); return false; }
    const caps = capsDe.get(r.libro), desde = r.desde ?? r.v, hasta = r.hasta ?? r.v ?? r.desde;
    if (!Number.isInteger(r.cap) || r.cap < 1 || r.cap > caps.length) { mal(`${donde}: capítulo inexistente ${r.libro} ${r.cap}`); return false; }
    if (!Number.isInteger(desde) || !Number.isInteger(hasta) || desde < 1 || hasta < desde || hasta > caps[r.cap - 1]) { mal(`${donde}: versículos inexistentes ${r.libro} ${r.cap}:${desde}-${hasta}`); return false; }
    return true;
  };

  // ---------------------------------------------------------------- lugares
  const porId = new Map();
  for (const l of lugares) {
    const d = `lugar «${l && l.id}»`;
    if (!l || typeof l.id !== 'string' || !/^[a-z0-9]+$/.test(l.id)) { mal(`${d}: id inválido`); continue; }
    if (porId.has(l.id)) mal(`${d}: repetido`);
    porId.set(l.id, l);
    if (!TIPOS.has(l.tipo)) mal(`${d}: tipo «${l.tipo}» desconocido`);
    if (![1, 2, 3].includes(l.n)) mal(`${d}: n debe ser 1, 2 o 3`);
    if (!(l.lon > CAJA.lon0 && l.lon < CAJA.lon1 && l.lat > CAJA.lat0 && l.lat < CAJA.lat1)) mal(`${d}: coordenadas fuera del mapa (${l.lat}, ${l.lon})`);
    if (!bil(l.antiguo)) mal(`${d}: falta el nombre antiguo en es/en`);
    if (!bil(l.hoy)) mal(`${d}: falta el nombre de hoy en es/en`);
    if (l.nota !== undefined && !bil(l.nota)) mal(`${d}: la nota debe venir en es/en`);
  }

  // ---------------------------------------------------------------- el camino de los 66 libros
  const libros = camino.libros || [];
  if (libros.length !== biblia.length) mal(`el camino trae ${libros.length} libros y la Biblia tiene ${biblia.length}`);
  const usados = new Set();
  let ultimo = null;
  libros.forEach((l, i) => {
    const d = `camino «${l.libro}»`;
    if (!biblia[i] || biblia[i].id !== l.libro) mal(`${d}: en la posición ${i + 1} va «${biblia[i] && biblia[i].id}» (orden de la Biblia)`);
    if (!porId.has(l.lugar)) mal(`${d}: su lugar «${l.lugar}» no existe`);
    if (!Array.isArray(l.ruta) || !l.ruta.length) { mal(`${d}: falta la ruta`); return; }
    for (const id of l.ruta) { if (!porId.has(id)) mal(`${d}: la ruta pasa por «${id}», que no existe`); usados.add(id); }
    if (!l.ruta.includes(l.lugar)) mal(`${d}: la ruta no pasa por su lugar «${l.lugar}»`);
    if (ultimo !== null && l.ruta[0] !== ultimo) mal(`${d}: la ruta empieza en «${l.ruta[0]}» pero el libro anterior terminó en «${ultimo}»`);
    for (let k = 1; k < l.ruta.length; k++) if (l.ruta[k] === l.ruta[k - 1]) mal(`${d}: «${l.ruta[k]}» repetido seguido en la ruta`);
    if (l.nota !== undefined && !bil(l.nota)) mal(`${d}: la nota debe venir en es/en`);
    ultimo = l.ruta[l.ruta.length - 1];
  });
  for (const l of lugares) if (!l.extra && !usados.has(l.id)) mal(`lugar «${l.id}»: ningún libro pasa por él (márcalo "extra" o quítalo)`);

  // ---------------------------------------------------------------- fichas de estudio
  const fichaDe = {};
  for (const f of fichas) {
    const d = `ficha «${f && f.libro}»`;
    if (!f || !capsDe.has(f.libro)) { mal(`${d}: libro desconocido`); continue; }
    if (fichaDe[f.libro]) mal(`${d}: repetida`);
    for (const campo of ['titulo', 'contexto']) if (!bil(f[campo])) mal(`${d}: falta «${campo}» en es/en`);
    if (!refOk(f.pasaje, `${d} pasaje`)) { /* ya anotado */ }
    if (!Array.isArray(f.cultura) || f.cultura.length < 2 || f.cultura.some((c) => !bil(c))) mal(`${d}: «cultura» pide al menos 2 notas en es/en`);
    if (!Array.isArray(f.palabras) || f.palabras.length < 2) mal(`${d}: «palabras» pide al menos 2`);
    for (const p of f.palabras || []) {
      const dp = `${d} palabra «${p && p.es}»`;
      if (!bil(p)) { mal(`${dp}: falta es/en`); continue; }
      if (!refOk(p.ref, dp)) continue;
      const es = verso('rv1909', p.ref.libro, p.ref.cap, p.ref.v), en = verso('kjv', p.ref.libro, p.ref.cap, p.ref.v);
      if (!es || !contiene(es, p.es)) mal(`${dp}: «${p.es}» no está en la Reina-Valera 1909, ${p.ref.libro} ${p.ref.cap}:${p.ref.v} → ${es}`);
      if (!en || !contiene(en, p.en)) mal(`${dp}: «${p.en}» no está en la King James, ${p.ref.libro} ${p.ref.cap}:${p.ref.v} → ${en}`);
      if (!Array.isArray(p.cadena) || !p.cadena.length || p.cadena.length > 3) mal(`${dp}: la cadena pide de 1 a 3 eslabones`);
      for (const e of p.cadena || []) {
        if (!IDIOMAS.has(e.idioma)) mal(`${dp}: idioma «${e.idioma}» desconocido (he, arc o gr)`);
        if (typeof e.palabra !== 'string' || !e.palabra.trim() || typeof e.trans !== 'string' || !e.trans.trim()) mal(`${dp}: cada eslabón pide «palabra» y «trans»`);
        if (!bil(e.sentido)) mal(`${dp}: cada eslabón pide «sentido» en es/en`);
        if (e.nota !== undefined && !bil(e.nota)) mal(`${dp}: la nota del eslabón debe venir en es/en`);
      }
      if (!bil(p.nota)) mal(`${dp}: falta la «nota» en es/en`);
    }
    if (!f.cristo || !bil(f.cristo.texto)) mal(`${d}: falta «cristo.texto» en es/en`);
    if (!f.cristo || !Array.isArray(f.cristo.refs) || !f.cristo.refs.length) mal(`${d}: «cristo.refs» pide al menos una referencia`);
    for (const r of (f.cristo && f.cristo.refs) || []) refOk(r, `${d} cristo`);
    fichaDe[f.libro] = { titulo: f.titulo, pasaje: f.pasaje, contexto: f.contexto, cultura: f.cultura, palabras: f.palabras, cristo: f.cristo };
  }

  // ---------------------------------------------------------------- videos «Antes de leer»
  const videosFuente = videosDados || (existsSync(join(RAIZ, ...dir, 'videos.json')) ? (J(...dir, 'videos.json').videos || []) : []);
  const NT = new Set(biblia.slice(39).map((l) => l.id));
  const videoDe = {};
  const ids = new Set();
  // catálogo de dibujos: qué muestra cada arte y a qué pasajes corresponde. Todo lo que se dibuja se refiere a la palabra de su escena.
  const catFuente = artesDados || leerCatalogoArtes(), catalogo = {};
  for (const n of catFuente.repetidos || []) mal(`dibujo «${n}»: está dos veces en el catálogo de artes`);
  for (const n of REPETIDOS) mal(`dibujo ${n}: el mismo nombre en dos archivos de js/escrituras/artes/ (la app carga por libro y uno taparía al otro)`);
  for (const [n, ps, f] of catFuente.amplia || []) { if (!catFuente.artes[n]) mal(`${f}: «amplia» nombra un dibujo que no existe (${n})`); else if (!Array.isArray(ps) || !ps.length) mal(`${f}: «amplia» de ${n} pide una lista de pasajes`); else catFuente.artes[n].pasajes.push(...ps); }
  for (const n of Object.keys(ARTES)) if (!catFuente.artes[n]) mal(`dibujo «${n}»: falta en el catálogo (scripts/datos/escrituras/artes/): qué muestra y a qué pasajes corresponde`);
  for (const [n, a] of Object.entries(catFuente.artes)) {
    const d = `dibujo «${n}»`;
    if (!ARTES[n]) mal(`${d}: está en el catálogo pero no existe el dibujo`);
    if (!a || typeof a.que !== 'string' || a.que.trim().length < 12) mal(`${d}: «que» dice en una frase lo que muestra el dibujo`);
    if (!a.libre && !(a.pasajes || []).length) mal(`${d}: pide los pasajes a los que corresponde (o «libre» si es una lámina)`);
    const rangos = [];
    for (const t of a.pasajes || []) {
      const p = leerPasaje(t);
      if (!p) { mal(`${d}: pasaje mal escrito «${t}»`); continue; }
      if (!p.nt) {
        const caps = capsDe.get(p.libro);
        if (!caps) { mal(`${d}: libro desconocido en «${t}»`); continue; }
        if (p.c1 > caps.length || (p.v0 && p.v1 > caps[p.c0 - 1])) { mal(`${d}: el pasaje «${t}» no existe`); continue; }
      }
      rangos.push(p);
    }
    catalogo[n] = { que: a.que, libre: a.libre === true, cierre: a.cierre === true, rangos };
  }
  for (const v of videosFuente) {
    const d = `video «${v && v.libro}»`;
    if (!v || !capsDe.has(v.libro)) { mal(`${d}: libro desconocido`); continue; }
    if (videoDe[v.libro]) mal(`${d}: repetido`);
    if (!bil(v.titulo)) mal(`${d}: falta el título en es/en`);
    const esc = Array.isArray(v.escenas) ? v.escenas : [];
    // estilo «plática» (dic 2026): dos voces, una pregunta y otra explica, con una pregunta central y una palabra original
    const platica = v.platica === true;
    if (v.platica !== undefined && typeof v.platica !== 'boolean') mal(`${d}: «platica» es true o false`);
    if (platica && !bil(v.pregunta)) mal(`${d}: la plática pide su «pregunta» central en es/en`);
    if (bil(v.pregunta)) for (const i of ['es', 'en']) { const tono = tonoDelVideo(v.pregunta[i], i); if (tono) mal(`${d}: la pregunta central va ${tono} (${i})`); }
    const maxEsc = platica ? 20 : 16;
    // mapa del libro (dic 2026): cómo está armado el libro, en partes seguidas que cubren todos sus capítulos, y la bisagra que las une
    // Los libros de un solo capítulo (Abdías, Filemón, 2 y 3 Juan, Judas) se parten por versículos: sin eso el mapa no tendría partes.
    const versos = capsDe.get(v.libro) || [], nCaps = versos.length, porVersos = nCaps === 1;
    const tope = porVersos ? versos[0] : nCaps, unidad = porVersos ? 'versículo' : 'capítulo';
    if (v.partes !== undefined) {
      const ps = Array.isArray(v.partes) ? v.partes : [];
      if (ps.length < 2 || ps.length > 4) mal(`${d}: el mapa del libro pide de 2 a 4 partes`);
      let sig = 1;
      for (const pt of ps) {
        const c = pt && pt.caps;
        if (!bil(pt)) mal(`${d}: cada parte del mapa pide su nombre en es/en`);
        else if (pt.es.length > 34 || pt.en.length > 34) mal(`${d}: el nombre de una parte pasa de 34 caracteres`);
        if (!Array.isArray(c) || c.length !== 2 || c[0] !== sig || !(c[1] >= c[0])) mal(`${d}: las partes del mapa van seguidas desde el ${unidad} ${sig}`);
        else sig = c[1] + 1;
      }
      if (sig !== tope + 1) mal(`${d}: las partes del mapa deben llegar al último ${unidad} (${tope})`);
      if (v.bisagra !== undefined && !(Number.isInteger(v.bisagra) && ps.some((pt) => pt && Array.isArray(pt.caps) && pt.caps[0] === v.bisagra && v.bisagra > 1))) mal(`${d}: la bisagra es el ${unidad} donde empieza una parte`);
    } else if (v.bisagra !== undefined) mal(`${d}: la bisagra va con las partes del mapa`);
    if (platica && v.partes === undefined) mal(`${d}: la plática explica cómo está armado el libro (pide «partes»)`);
    if (esc.length < 6 || esc.length > maxEsc) mal(`${d}: pide de 6 a ${maxEsc} escenas (trae ${esc.length})`);
    // preguntas para pensar (dic 2026): abiertas, sin respuesta mala, con su pasaje; «piensa» detiene el video, «platicar» va al final
    const preguntaOk = (q, de) => {
      if (!bil(q)) { mal(`${de}: pide el texto en es/en`); return false; }
      for (const i of ['es', 'en']) {
        if (q[i].length > 130) mal(`${de}: pasa de 130 caracteres (${i})`);
        if (!q[i].trim().endsWith('?')) mal(`${de}: termina en signo de pregunta (${i})`);
        if (/[«»“”"]/.test(q[i])) mal(`${de}: sin comillas (${i})`);
        const tono = tonoDelVideo(q[i], i); if (tono) mal(`${de}: ${tono} (${i})`);
      }
      if (!Array.isArray(q.base) || !q.base.length) mal(`${de}: «base» pide el pasaje que la respalda`);
      return true;
    };
    let piensas = 0;
    if (v.platicar !== undefined) {
      const qs = Array.isArray(v.platicar) ? v.platicar : [];
      if (qs.length !== 3) mal(`${d}: «platicar» lleva 3 preguntas para platicar al final`);
      let nt = false;
      qs.forEach((q, k) => { if (preguntaOk(q, `${d} platicar ${k + 1}`)) for (const r of q.base || []) if (refOk(r, `${d} platicar ${k + 1}`) && NT.has(r.libro)) nt = true; });
      if (qs.length && !nt) mal(`${d}: una pregunta para platicar apunta a Jesús con un pasaje del Nuevo Testamento`);
    }
    if (platica && v.platicar === undefined) mal(`${d}: la plática cierra con 3 preguntas «platicar» para el mentor o la familia`);
    let segundos = { es: 0, en: 0 }, haciaJesus = false, preguntas = 0, palabras = 0, mapas = 0;
    esc.forEach((e, k) => {
      const de = `${d} escena «${e && e.id}»`;
      if (!e || typeof e.id !== 'string' || !/^[a-z0-9]+-[0-9]{2}$/.test(e.id)) { mal(`${de}: id inválido`); return; }
      if (ids.has(e.id)) mal(`${de}: id repetido`);
      ids.add(e.id);
      if (!ARTES[e.arte]) mal(`${de}: arte «${e.arte}» desconocido`);
      const cat = catalogo[e.arte];
      if (cat && cat.libre) { if (!(e.mapa || e.cita || e.palabra || e.voz === 'pregunta')) mal(`${de}: el dibujo «${e.arte}» es una lámina: solo va con el mapa, una cita, la palabra o una pregunta`); }
      else if (cat && !(cat.cierre && k === esc.length - 1) && !(Array.isArray(e.base) ? e.base : []).some((r) => cat.rangos.some((p) => pasajeToca(p, r, NT))))
        mal(`${de}: el dibujo «${e.arte}» (${cat.que}) no corresponde a los pasajes de la escena; usa un dibujo que muestre lo que dice su «base»`);
      if (e.variante !== undefined && !VARIANTES.has(e.variante)) mal(`${de}: variante «${e.variante}» desconocida`);
      if (!bil(e)) { mal(`${de}: falta la frase en es/en`); return; }
      for (const i of ['es', 'en']) {
        if (e[i].length > 190) mal(`${de}: la frase en ${i} pasa de 190 caracteres`);
        if (/[«»“”"]/.test(e[i])) mal(`${de}: sin comillas en la narración (${i}); lo literal va en una ficha de cita`);
        const tono = tonoDelVideo(e[i], i); if (tono) mal(`${de}: ${tono} (${i})`);
        const cl = e.clave && e.clave[i];
        if (!Array.isArray(cl) || cl.length < 1 || cl.length > 2) mal(`${de}: la palabra clave en ${i} pide 1 o 2`);
        else for (const c of cl) if (!contiene(e[i], c)) mal(`${de}: la clave «${c}» no está literal en la frase (${i})`);
        segundos[i] += estimarSegundos(e[i], e.voz === 'pregunta' ? 3 : 4.5);
      }
      if (e.voz !== undefined && !VOCES_VIDEO.has(e.voz)) mal(`${de}: voz «${e.voz}» desconocida (pregunta o guia)`);
      if (e.voz !== undefined && !platica) mal(`${de}: «voz» solo va en los videos de plática`);
      if (e.voz === 'pregunta') { preguntas++; if (e.cita || e.palabra) mal(`${de}: la voz que pregunta no lleva cita ni palabra`); }
      if (e.palabra !== undefined) {
        palabras++;
        const w = e.palabra, de2 = fichaDe[v.libro] && (fichaDe[v.libro].palabras || []).find((x) => x.es === (w && w.ficha));
        if (!platica) mal(`${de}: «palabra» solo va en los videos de plática`);
        if (!de2) mal(`${de}: la palabra «${w && w.ficha}» no está en la ficha de ${v.libro} (se toma de ahí, nunca escrita a mano)`);
        if (!w || !bil(w.pron)) mal(`${de}: la palabra pide «pron» (cómo se pronuncia) en es/en`);
        // «idioma» (opcional): cuál eslabón de la cadena va al frente en la tarjeta (en el Nuevo Testamento, el griego en que se escribió)
        if (w && w.idioma !== undefined && !(de2 && (de2.cadena || []).some((x) => x.idioma === w.idioma))) mal(`${de}: la palabra pide un «idioma» que esté en su cadena de la ficha`);
        if (e.cita) mal(`${de}: una escena lleva cita o palabra, no las dos`);
      }
      if (e.mapa !== undefined) {
        mapas++;
        if (e.mapa !== true && e.mapa !== 'bisagra') mal(`${de}: «mapa» es true o «bisagra»`);
        if (!v.partes) mal(`${de}: el mapa pide las «partes» del libro`);
        if (e.mapa === 'bisagra' && v.bisagra === undefined) mal(`${de}: el mapa con bisagra pide «bisagra» en el video`);
        if (e.cita || e.palabra || e.voz === 'pregunta') mal(`${de}: el mapa va solo, sin cita ni palabra, y lo explica la guía`);
      }
      if (e.piensa !== undefined) {
        piensas++;
        if (!platica) mal(`${de}: «piensa» solo va en los videos de plática`);
        if (e.voz === 'pregunta' || e.cita) mal(`${de}: la pausa para pensar va después de lo que explica la guía, sin cita`);
        if (k === esc.length - 1) mal(`${de}: la última escena no pausa (para eso están las preguntas para platicar)`);
        if (preguntaOk(e.piensa, `${de} piensa`)) for (const r of e.piensa.base || []) refOk(r, `${de} piensa`);
      }
      if (!Array.isArray(e.base) || !e.base.length) mal(`${de}: «base» pide al menos un pasaje que respalde la frase`);
      for (const r of e.base || []) { if (refOk(r, `${de} base`) && NT.has(r.libro)) haciaJesus = true; }
      if (e.cita !== undefined) {
        if (refOk(e.cita, `${de} cita`)) {
          const n = e.cita.hasta - e.cita.desde + 1;
          if (n > 4) mal(`${de}: la cita pasa de 4 versículos`);
          for (let vv = e.cita.desde; vv <= e.cita.hasta; vv++) {
            const es = verso('rv1909', e.cita.libro, e.cita.cap, vv), en = verso('kjv', e.cita.libro, e.cita.cap, vv);
            segundos.es += es ? estimarSegundos(es, 0) : 0; segundos.en += en ? estimarSegundos(en, 0) : 0;
          }
        }
        if (k === esc.length - 1) mal(`${de}: el video no termina con una cita (cierra con una frase)`);
      }
    });
    if (!haciaJesus) mal(`${d}: al menos una escena debe apuntar a Jesús con un pasaje del Nuevo Testamento`);
    if (platica && preguntas < 3) mal(`${d}: la plática pide al menos 3 escenas de la voz que pregunta (trae ${preguntas})`);
    if (v.partes !== undefined && mapas < 1) mal(`${d}: trae las partes del libro pero ninguna escena las muestra («mapa»)`);
    if (platica && (piensas < 2 || piensas > 3)) mal(`${d}: la plática pide de 2 a 3 pausas para pensar («piensa»; trae ${piensas})`);
    if (platica && palabras !== 1) mal(`${d}: la plática lleva una palabra original (trae ${palabras})`);
    if (platica) { segundos.es += PORTADA_S; segundos.en += PORTADA_S; }
    for (const i of ['es', 'en']) if (segundos[i] > 170) mal(`${d}: dura unos ${Math.round(segundos[i])} s en ${i}; el máximo son 170`);
    const palabraDe = (w) => { const f = fichaDe[v.libro] && (fichaDe[v.libro].palabras || []).find((x) => x.es === w.ficha); return f ? { es: f.es, en: f.en, ref: f.ref, cadena: f.cadena, pron: w.pron, ...(w.idioma ? { idioma: w.idioma } : {}) } : null; };
    videoDe[v.libro] = {
      libro: v.libro, titulo: v.titulo, ...(platica ? { platica: true, pregunta: v.pregunta } : {}), ...(v.partes ? { partes: v.partes } : {}), ...(v.partes && porVersos ? { porVersos: true } : {}), ...(v.bisagra ? { bisagra: v.bisagra } : {}), ...(v.platicar ? { platicar: v.platicar } : {}),
      escenas: esc.map((e) => ({ id: e.id, arte: e.arte, ...(e.variante ? { variante: e.variante } : {}), ...(e.voz ? { voz: e.voz } : {}), ...(e.mapa ? { mapa: e.mapa } : {}), ...(e.piensa ? { piensa: e.piensa } : {}), es: e.es, en: e.en, clave: e.clave, base: e.base, ...(e.cita ? { cita: e.cita } : {}), ...(e.palabra && palabraDe(e.palabra) ? { palabra: palabraDe(e.palabra) } : {}) })),
    };
  }

  if (errores.length && estricto) throw new Error(`Escrituras: ${errores.length} problema(s)\n  - ${errores.join('\n  - ')}`);
  return {
    datos: {
      v: 1, aviso: AVISO,
      lugares: lugares.map((l) => ({ id: l.id, tipo: l.tipo, n: l.n, lat: l.lat, lon: l.lon, antiguo: l.antiguo, hoy: l.hoy, ...(l.nota ? { nota: l.nota } : {}), ...(l.extra ? { extra: true } : {}) })),
      libros: libros.map((l) => ({ libro: l.libro, lugar: l.lugar, ruta: l.ruta, ...(l.nota ? { nota: l.nota } : {}) })),
      fichas: fichaDe,
      videos: videoDe,
    },
    errores,
  };
}

/**
 * Parte lo armado en lo que se baja al abrir el Camino y lo que se baja al abrir cada video (dic 2026: antes era un solo archivo de
 * ~750 KB y se cargaban los 30 archivos de dibujos aunque nadie abriera un video).
 *   · indice → data/escrituras.json: lugares, libros, fichas y, de cada video, solo su título y cuántos segundos dura en cada idioma;
 *   · videos → data/escrituras/videos/<libro>.json: el guion completo y `modulos`, los archivos de js/escrituras/artes/ que dibujan sus
 *     escenas (el reproductor los carga con cargarArtes antes de empezar).
 */
/** Los libros cuyas voces grabadas están completas: cada escena, en los dos idiomas, con cada voz que necesita (existe: ruta → sí/no). */
export function librosConVoces(datos, existe) {
  const listos = new Set();
  for (const [libro, v] of Object.entries(datos.videos || {})) if (v.escenas.every((e) => clipsDeEscena(e).every(([voz, id]) => ['es', 'en'].every((l) => existe(rutaVozVideo(voz, id, l)))))) listos.add(libro);
  return listos;
}

/** Grabaciones en assets/audio/escrituras/ que no corresponden a ninguna escena (texto borrado o id cambiado): se avisan para no subir de más. */
export function vocesSueltas(datos, archivos) {
  const validas = new Set();
  for (const v of Object.values(datos.videos || {})) for (const e of v.escenas) for (const [voz, id] of clipsDeEscena(e)) for (const l of ['es', 'en']) validas.add(rutaVozVideo(voz, id, l));
  return archivos.filter((r) => !validas.has(r));
}

// conVoces: los libros con todas sus voces grabadas (librosConVoces); su video lleva voces: true y la app usa esas grabaciones.
export function partirEscrituras(datos, moduloDe = MODULO_DE, conVoces = new Set()) {
  const indice = {}, videos = {};
  const dura = (v, i) => Math.round(v.escenas.reduce((s, e) => s + estimarSegundos(e[i]) + (e.cita ? 14 : 0), 0));
  for (const [libro, v] of Object.entries(datos.videos || {})) {
    const modulos = [...new Set(v.escenas.map((e) => moduloDe[e.arte]).filter(Boolean))].sort();
    videos[libro] = { ...v, modulos, ...(conVoces.has(libro) ? { voces: true } : {}) };
    indice[libro] = { titulo: v.titulo, seg: { es: dura(v, 'es'), en: dura(v, 'en') } };
  }
  return { indice: { ...datos, videos: indice }, videos };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { datos, errores } = armarEscrituras({ estricto: false });
  for (const e of errores) console.log('✗', e);
  console.log(`${errores.length ? '✗' : '✔'} escrituras: ${datos.lugares.length} lugares, ${datos.libros.length} libros, ${Object.keys(datos.fichas).length} fichas, ${Object.keys(datos.videos).length} videos, ${errores.length} problema(s)`);
  process.exit(errores.length ? 1 : 0);
}
