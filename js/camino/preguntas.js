// Preguntas de las tres misiones de cada lugar (SPEC §4.11). Lógica pura: sin DOM, determinista con la semilla.
//   comer (2) · palabras (3, una por palabra) · visitar (2).
// Cada pregunta trae 3 opciones con UNA sola correcta; los distractores salen de OTRAS paradas (ya revisadas por el validador de contenido)
// y nunca repiten la respuesta ni se parecen entre sí. Si no alcanzan distractores buenos, esa pregunta se omite: nunca sale una mal armada.
import { crearAzar, mezclarCon, semillaNum, normalizarTexto, distanciaKm } from './destinos.js';

export const MISIONES = ['comer', 'palabras', 'visitar'];

/** Cuántas preguntas trae cada misión cuando hay material suficiente. */
export const PREGUNTAS_POR_MISION = { comer: 2, palabras: 3, visitar: 2 };

// «Una cascada», «a waterfall»…: cómo se nombra cada tipo de lugar natural en la pregunta «¿Cuál de estos lugares es…?»
const TIPOS = {
  barranca: { es: 'una barranca', en: 'a ravine' }, cascada: { es: 'una cascada', en: 'a waterfall' }, playa: { es: 'una playa', en: 'a beach' },
  bosque: { es: 'un bosque', en: 'a forest' }, desierto: { es: 'un desierto', en: 'a desert' }, laguna: { es: 'una laguna', en: 'a lagoon' },
  volcan: { es: 'un volcán', en: 'a volcano' }, cueva: { es: 'una cueva', en: 'a cave' }, isla: { es: 'una isla', en: 'an island' },
  rio: { es: 'un río', en: 'a river' }, canon: { es: 'un cañón', en: 'a canyon' }, reserva: { es: 'una reserva natural', en: 'a nature reserve' },
  mirador: { es: 'un mirador', en: 'a viewpoint' }, formacion: { es: 'una formación de roca', en: 'a rock formation' },
  manantial: { es: 'un manantial', en: 'a natural spring' }, duna: { es: 'una duna', en: 'a sand dune' }, arrecife: { es: 'un arrecife', en: 'a reef' },
  selva: { es: 'una selva', en: 'a jungle' }, sierra: { es: 'una sierra', en: 'a mountain range' }, cenote: { es: 'un cenote', en: 'a cenote' },
  termales: { es: 'un lugar de aguas termales', en: 'a hot-springs spot' }, presa: { es: 'una presa', en: 'a dam and reservoir' },
  lago: { es: 'un lago', en: 'a lake' }, cerro: { es: 'un cerro', en: 'a hill' }, bahia: { es: 'una bahía', en: 'a bay' }, humedal: { es: 'un humedal', en: 'a wetland' },
};
// Tipos que se pueden confundir entre sí: si se pregunta por una laguna, un lago no puede ser distractor.
const PARECIDOS = [
  ['laguna', 'lago', 'presa', 'humedal'], ['playa', 'bahia', 'arrecife', 'isla', 'duna'], ['barranca', 'canon'], ['duna', 'desierto'],
  ['cerro', 'sierra', 'volcan', 'mirador', 'formacion'], ['bosque', 'selva', 'reserva'], ['cueva', 'cenote'], ['rio', 'cascada', 'manantial', 'termales'],
];
const tiposCompatibles = (a, b) => a === b || PARECIDOS.some((g) => g.includes(a) && g.includes(b));

/* ---------- utilidades ---------- */

const texto = (x) => (typeof x === 'string' && x.trim() ? x.trim() : null);
/** { es, en } con las dos lenguas llenas, o null. */
const bil = (o) => (o && typeof o === 'object' && texto(o.es) && texto(o.en) ? { es: o.es.trim(), en: o.en.trim() } : null);
/** Cierra la frase con punto si no trae signo final. */
const fin = (s) => (/[.!?…»”"]$/.test(s) ? s : s + '.');
/** La misma palabra en las dos lenguas (para opciones que ya van en el idioma que se aprende). */
const igual = (s) => ({ es: s, en: s });
const claveDe = (...ts) => ts.map((t) => normalizarTexto(t)).filter(Boolean);

/** El nombre sin lo que va entre paréntesis («Jericalla (Guadalajara baked custard)» → «Jericalla»); si no queda nada, el nombre completo. */
const sinParen = (s) => { const t = String(s ?? '').replace(/\s*[([][^)\]]*[)\]]/g, '').replace(/\s+/g, ' ').trim(); return t || String(s ?? '').trim(); };
const palabrasDe = (s) => [...new Set(normalizarTexto(s).split(' ').filter((w) => w.length >= 4))];
/**
 * ¿La pregunta regala la respuesta? Sí si alguna palabra del enunciado está en la opción correcta y en NINGUNA otra (en cualquiera de las
 * dos lenguas): quien la lee acierta sin saber. `o` = { opciones:[{ id, texto:{es,en} }], correcta }; `enunciado` = { es, en }.
 */
function regala(enunciado, o) {
  for (const l of ['es', 'en']) {
    const pal = palabrasDe(enunciado?.[l]);
    if (!pal.length) continue;
    const conjuntos = o.opciones.map((x) => new Set(normalizarTexto(x.texto[l]).split(' ')));
    const ic = o.opciones.findIndex((x) => x.id === o.correcta);
    if (pal.some((w) => conjuntos[ic].has(w) && conjuntos.every((c, i) => i === ic || !c.has(w)))) return true;
  }
  return false;
}

/** ¿Se parecen dos textos ya normalizados? Iguales, o uno cabe dentro del otro como palabras completas («pozole» / «pozole rojo»). */
function parecidos(a, b) {
  if (a === b) return true;
  const corto = a.length <= b.length ? a : b, largo = corto === a ? b : a;
  return corto.length >= 3 && (` ${largo} `).includes(` ${corto} `);
}
const algunoParecido = (as, bs, estricto) => as.some((a) => bs.some((b) => (estricto ? parecidos(a, b) : a === b)));

/**
 * Junta tres opciones: la correcta y dos distractores de `candidatos`, mezcladas con el azar.
 * correcta y candidatos: { id, texto:{es,en}, emoji?, claves:[texto normalizado, …] }.
 * `debe(c)`: condición obligatoria (nunca se relaja). `prefiere(c)`: gusto (si no alcanzan, se relaja).
 * Primero se buscan distractores que no se parezcan a nada; si no alcanzan, que al menos no sean iguales. Devuelve null si no hay dos buenos.
 */
function armarOpciones(correcta, candidatos, azar, { debe = () => true, prefiere = () => true } = {}) {
  const orden = mezclarCon(candidatos, azar);
  const elegidos = [];
  const pasadas = [[prefiere, true], [prefiere, false], [() => true, true], [() => true, false]];
  for (const [gusto, estricto] of pasadas) {
    for (const c of orden) {
      if (elegidos.length >= 2) break;
      if (c.id === correcta.id || elegidos.some((e) => e.id === c.id)) continue;
      if (!debe(c) || !gusto(c)) continue;
      if (algunoParecido(c.claves, correcta.claves, estricto) || elegidos.some((e) => algunoParecido(c.claves, e.claves, estricto))) continue;
      elegidos.push(c);
    }
    if (elegidos.length >= 2) break;
  }
  if (elegidos.length < 2) return null;
  const opciones = mezclarCon([correcta, ...elegidos], azar).map((o) => (o.emoji ? { id: o.id, texto: o.texto, emoji: o.emoji } : { id: o.id, texto: o.texto }));
  return { opciones, correcta: correcta.id };
}

/** Recorre las otras paradas y arma los candidatos con `cada(parada, item, i)` (que devuelve null si el item no sirve). Orden fijo por id. */
function reunir(todas, idPropio, campo, cada) {
  const r = [];
  if (!Array.isArray(todas)) return r;
  for (const p of todas) {
    if (!p || typeof p !== 'object' || p.id === idPropio || !Array.isArray(p[campo])) continue;
    p[campo].forEach((item, i) => { const c = item && typeof item === 'object' ? cada(p, item, i) : null; if (c) { c.paradaId = p.id; c.estado = p.estado; c.lon = p.lon; c.lat = p.lat; r.push(c); } });
  }
  return r.sort((a, b) => (a.orden < b.orden ? -1 : a.orden > b.orden ? 1 : 0));
}

/* ---------- comer ---------- */

function platillo(p, x, i) {
  const nombre = bil(x.nombre), que = bil(x.que), id = texto(x.id);
  if (!nombre || !que || !id) return null;
  return { id, texto: nombre, nombre, que, emoji: texto(x.emoji) || undefined, claves: claveDe(nombre.es, nombre.en), orden: `${p?.id}|${id}|${i}` };
}

function armarComer(parada, todas, azar, aprende) {
  const mios = (Array.isArray(parada.comer) ? parada.comer : []).map((x, i) => (x && typeof x === 'object' ? platillo(parada, x, i) : null)).filter(Boolean);
  const pool = reunir(todas, parada.id, 'comer', (p, x, i) => platillo(p, x, i));
  const orden = mezclarCon(mios, azar), preguntas = [];
  // Para no repetir platillo entre las dos preguntas se prueba con cada uno hasta que salga una bien armada.
  const usados = new Set();
  const intentar = (hacer) => { for (const m of orden) { if (usados.has(m.id)) continue; const q = hacer(m); if (q) { usados.add(m.id); preguntas.push(q); return true; } } return false; };

  // La pista: «qué es» → ¿cuál platillo o bebida es?
  const pista = (m) => {
    // la pista no puede nombrar la respuesta (en ninguna lengua)
    if (['es', 'en'].some((l) => { const n = normalizarTexto(sinParen(m.nombre[l])); return n.length > 3 && normalizarTexto(m.que[l]).includes(n); })) return null;
    const o = armarOpciones(m, pool, azar);
    if (!o) return null;
    const enunciado = { es: `Pista de Granma: «${m.que.es}». ¿Cuál platillo o bebida es?`, en: `Granma's clue: "${m.que.en}". Which dish or drink is it?` };
    return {
      tipo: 'comer-pista',
      enunciado,
      ...o,
      explicacion: { es: `Era «${m.nombre.es}»: ${fin(m.que.es)}`, en: `It was "${m.nombre.en}": ${fin(m.que.en)}` },
    };
  };
  // ¿Cómo se dice «X» en el otro idioma? (solo si el nombre cambia de idioma a idioma; «Pozole» es «Pozole»)
  const traducir = (m) => {
    const alEn = aprende === 'en'; // aprende inglés: se ve el nombre en español y se elige el inglés (y al revés)
    const a = alEn ? 'en' : 'es'; // lengua en que van las opciones
    // Se compara y se muestra SIN lo que va entre paréntesis: «Jericalla (Guadalajara baked custard)» no es una traducción de «Jericalla»,
    // y «Quince paste (ate de membrillo)» traería el español dentro de la respuesta.
    const dado = sinParen(m.nombre[alEn ? 'es' : 'en']), nDado = normalizarTexto(dado), resp = sinParen(m.nombre[a]);
    if (!nDado || parecidos(nDado, normalizarTexto(resp))) return null;
    const correcta = { id: m.id, texto: igual(resp), emoji: m.emoji, claves: claveDe(resp) };
    const o = armarOpciones(correcta, pool.map((c) => ({ id: c.id, texto: igual(sinParen(c.nombre[a])), emoji: c.emoji, claves: claveDe(sinParen(c.nombre[a])) })), azar, { debe: (c) => !c.claves.some((k) => parecidos(k, nDado)) });
    if (!o) return null;
    const enunciado = alEn
      ? { es: `¿Cómo se dice «${dado}» en inglés?`, en: `How do you say "${dado}" in English?` }
      : { es: `¿Cómo se dice «${dado}» en español?`, en: `How do you say "${dado}" in Spanish?` };
    if (regala(enunciado, o)) return null;
    return {
      tipo: 'comer-idioma',
      enunciado,
      ...o,
      explicacion: alEn
        ? { es: `«${m.nombre.es}» se dice «${m.nombre.en}» en inglés. ${fin(m.que.es)}`, en: `"${m.nombre.es}" is "${m.nombre.en}" in English. ${fin(m.que.en)}` }
        : { es: `«${m.nombre.en}» se dice «${m.nombre.es}» en español. ${fin(m.que.es)}`, en: `"${m.nombre.en}" is "${m.nombre.es}" in Spanish. ${fin(m.que.en)}` },
      habla: { texto: m.nombre.es, idioma: 'es' }, // si se aprende español es la respuesta: se oye después de contestar
    };
  };
  // Primero se reserva el platillo de «cómo se dice» (el que sí cambia de idioma) y luego se arma la pista con otro.
  intentar(traducir);
  intentar(pista);
  if (preguntas.length < 2) intentar(pista); // si el nombre no cambia de idioma en ningún platillo, las dos son de pista
  return preguntas.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'comer-pista' ? -1 : 1)); // la pista va primero
}

/* ---------- palabras ---------- */

function palabra(p, x, i) {
  const frase = texto(x.frase), sig = bil(x.sig);
  if (!frase || !sig) return null;
  return { id: `${p?.id}:${normalizarTexto(frase)}`, texto: igual(sig.en), frase, sig, uso: bil(x.uso), ejemplo: bil(x.ejemplo), claves: claveDe(sig.es, sig.en), orden: `${p?.id}|${normalizarTexto(frase)}|${i}` };
}

function armarPalabras(parada, todas, azar, aprende) {
  const mias = (Array.isArray(parada.palabras) ? parada.palabras : []).map((x, i) => (x && typeof x === 'object' ? palabra(parada, x, i) : null)).filter(Boolean);
  const pool = reunir(todas, parada.id, 'palabras', (p, x, i) => palabra(p, x, i));
  const preguntas = [];
  for (const w of mias) {
    // Las opciones van siempre en inglés (el significado). Si se aprende español se ve la palabra; si se aprende inglés, su significado en español.
    const o = armarOpciones(w, pool, azar);
    if (!o) continue;
    const ej = w.ejemplo ? { es: ` Por ejemplo: «${w.ejemplo.es}»`, en: ` For example: "${w.ejemplo.en}"` } : { es: '', en: '' };
    preguntas.push({
      tipo: 'palabra',
      enunciado: aprende === 'es'
        ? { es: `¿Qué significa «${w.frase}»?`, en: `What does "${w.frase}" mean?` }
        : { es: `«${w.frase}» significa «${w.sig.es}». ¿Cómo se dice eso en inglés?`, en: `"${w.frase}" means "${w.sig.es}". How do you say that in English?` },
      ...o,
      explicacion: {
        es: `«${w.frase}» quiere decir «${w.sig.es}».${w.uso ? ' ' + fin(w.uso.es) : ''}${ej.es}`,
        en: `"${w.frase}" means "${w.sig.en}".${w.uso ? ' ' + fin(w.uso.en) : ''}${ej.en}`,
      },
      habla: { texto: w.frase, idioma: 'es' },
    });
  }
  return preguntas;
}

/* ---------- visitar ---------- */

function lugar(p, x, i) {
  const nombre = bil(x.nombre), id = texto(x.id);
  if (!nombre || !id) return null;
  return { id, texto: nombre, nombre, desc: bil(x.desc), tipo: texto(x.tipo) && TIPOS[x.tipo] ? x.tipo : null, emoji: texto(x.emoji) || undefined, claves: claveDe(nombre.es, nombre.en), orden: `${p?.id}|${id}|${i}` };
}

function armarVisitar(parada, todas, azar) {
  const mios = (Array.isArray(parada.visitar) ? parada.visitar : []).map((x, i) => (x && typeof x === 'object' ? lugar(parada, x, i) : null)).filter(Boolean);
  const pool = reunir(todas, parada.id, 'visitar', (p, x, i) => lugar(p, x, i));
  const ciudad = texto(parada.ciudad) || texto(parada.lugar?.es) || texto(parada.id) || '';
  const orden = mezclarCon(mios, azar), preguntas = [], usados = new Set();
  const descr = (l, en) => (l.desc ? ' ' + fin(l.desc[en ? 'en' : 'es']) : '');
  const intentar = (hacer) => { for (const m of orden) { if (usados.has(m.id)) continue; const q = hacer(m); if (q) { usados.add(m.id); preguntas.push(q); return true; } } return false; };

  // ¿Cuál de estos lugares es una cascada / una playa…? (distractores de otro tipo que no se confunda con ese)
  const porTipo = (m) => {
    if (!m.tipo) return null;
    const o = armarOpciones(m, pool, azar, { debe: (c) => c.tipo && !tiposCompatibles(c.tipo, m.tipo) });
    if (!o) return null;
    const t = TIPOS[m.tipo];
    return {
      tipo: 'visitar-tipo',
      enunciado: { es: `¿Cuál de estos lugares es ${t.es}?`, en: `Which of these places is ${t.en}?` },
      ...o,
      explicacion: { es: `«${m.nombre.es}» es ${t.es}.${descr(m, false)}`, en: `"${m.nombre.en}" is ${t.en}.${descr(m, true)}` },
    };
  };
  // ¿Cuál queda por aquí? (uno de este lugar y dos de otros, preferentemente de otro estado y lejos)
  const porAqui = (m) => {
    const lejos = (c) => (c.estado && parada.estado ? c.estado !== parada.estado : true) && !(distanciaKm(parada, c) < 120);
    const o = armarOpciones(m, pool, azar, { prefiere: lejos });
    if (!o) return null;
    return {
      tipo: 'visitar-cerca',
      enunciado: { es: `¿Cuál de estos lugares queda por ${ciudad}?`, en: `Which of these places is near ${ciudad}?` },
      ...o,
      explicacion: { es: `«${m.nombre.es}» queda por ${ciudad}.${descr(m, false)}`, en: `"${m.nombre.en}" is near ${ciudad}.${descr(m, true)}` },
    };
  };
  const hizoTipo = intentar(porTipo);
  intentar(porAqui);
  if (preguntas.length < 2) intentar(hizoTipo ? porTipo : porAqui); // faltó una: se repite el tipo que sí salió, con otro lugar
  // Primero la de tipo y luego la de «por aquí», sin importar en qué orden se lograron.
  return preguntas.sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'visitar-tipo' ? -1 : 1));
}

/* ---------- reto de la vista 360 ---------- */

/** ¿La pregunta regala la respuesta? (para que la prueba revise también los retos escritos a mano) */
export const regalaRespuesta = (enunciado, o) => regala(enunciado, o);

/**
 * Arma el reto de la vista 360 de una parada: sus 2 preguntas escritas a mano (`parada.mirador.reto`, validadas contra «Su historia»), con las
 * opciones mezcladas por la semilla. La explicación es el renglón de la historia donde está la respuesta, para que se aprenda leyendo.
 * Misma forma que armarMision. Lista vacía si la parada no tiene reto.
 */
export function armarReto(parada, opciones) {
  const { semilla = 1 } = opciones && typeof opciones === 'object' ? opciones : {};
  const m = parada && typeof parada === 'object' ? parada.mirador : null;
  if (!m || !Array.isArray(m.reto)) return [];
  const h = m.historia && typeof m.historia === 'object' ? m.historia : null;
  const fuentes = [...(h && Array.isArray(h.items) ? h.items.map((x) => bil(x && x.x)) : []), bil(h && h.intro), bil(m.que)].filter(Boolean);
  const azar = crearAzar(semillaNum(semilla, parada.id, 'reto', 'mirador'));
  const preguntas = [];
  for (const [i, r] of m.reto.entries()) {
    const enunciado = bil(r && r.q), ok = bil(r && r.ok), no = (r && Array.isArray(r.no) ? r.no : []).map(bil).filter(Boolean);
    if (!enunciado || !ok || no.length !== 2) continue;
    const opcionesQ = mezclarCon([{ id: `${parada.id}-r${i}-ok`, texto: ok }, ...no.map((x, k) => ({ id: `${parada.id}-r${i}-no${k}`, texto: x }))], azar);
    const aqui = fuentes.find((f) => normalizarTexto(f.es).includes(normalizarTexto(ok.es))) || fuentes[0] || null;
    preguntas.push({ tipo: 'reto-360', enunciado, opciones: opcionesQ, correcta: `${parada.id}-r${i}-ok`, explicacion: aqui ? { es: fin(aqui.es), en: fin(aqui.en) } : { es: fin(ok.es), en: fin(ok.en) } });
  }
  return preguntas;
}

/* ---------- entrada ---------- */

/**
 * Arma las preguntas de una misión. Determinista: misma parada, misión, semilla y lengua → mismas preguntas y mismo orden.
 * @param parada   la parada (con su contenido: comer, palabras, visitar, y ciudad/estado/lon/lat si los tiene)
 * @param mision   'comer' | 'palabras' | 'visitar'
 * @param todas    todas las paradas (de ahí salen los distractores; la propia se ignora)
 * @param opciones { semilla, aprende: 'en'|'es' } (aprende por defecto 'en')
 * @returns [{ tipo, enunciado:{es,en}, opciones:[{ id, texto:{es,en}, emoji? }] (3), correcta:id, explicacion:{es,en}, habla?:{ texto, idioma:'es' } }]
 *   (lista vacía si la misión no existe o no hay material). `habla` se ve en comer-idioma y en palabras; si se aprende español en
 *   comer-idioma es la respuesta: la interfaz la dice después de contestar.
 */
export function armarMision(parada, mision, todas, opciones) {
  const { semilla = 1, aprende = 'en' } = opciones && typeof opciones === 'object' ? opciones : {};
  if (!parada || typeof parada !== 'object' || !MISIONES.includes(mision)) return [];
  const lengua = aprende === 'es' ? 'es' : 'en';
  const azar = crearAzar(semillaNum(semilla, parada.id, mision, lengua));
  if (mision === 'comer') return armarComer(parada, todas, azar, lengua);
  if (mision === 'palabras') return armarPalabras(parada, todas, azar, lengua);
  return armarVisitar(parada, todas, azar);
}
