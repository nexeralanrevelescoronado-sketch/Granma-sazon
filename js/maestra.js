// «Granma maestra»: la lógica PURA (sin pantalla, sin red, sin IA), para poder probarla en Node.
// Aquí vive: el perfil de aprendizaje y sus efectos, el filtro por nivel, el armado de oraciones con bloques,
// la búsqueda tolerante en el banco de frases (NO es un traductor automático) y el avance de las misiones.
// Las pantallas están en js/vistas/maestra*.js. Los datos, en scripts/datos/maestra-*.json (el build los copia a data/).

export const NIVELES = ['basic', 'intermediate', 'advanced'];
export const PENA = ['high', 'medium', 'low'];
export const ESTILOS = ['visual', 'auditory', 'kinesthetic'];
export const ROLES = ['sujeto', 'verbo', 'complemento', 'negacion'];
const ORDEN_NIVEL = { basic: 0, intermediate: 1, advanced: 2 };

/** Forma + etiqueta de cada rol: se muestran SIEMPRE, además del color (quien no distingue colores igual los reconoce). */
export const ROL_INFO = {
  sujeto: { forma: '●', es: 'sujeto', en: 'subject' },
  verbo: { forma: '■', es: 'verbo', en: 'verb' },
  complemento: { forma: '▲', es: 'complemento', en: 'complement' },
  negacion: { forma: '✕', es: 'no', en: 'not' },
};

/* ---------- perfil ---------- */
export const perfilPorDefecto = () => ({ shynessLevel: 'medium', learningStyle: 'visual', proficiencyLevel: 'basic', hecha: false, omitida: false, fecha: null });
/** Cualquier valor desconocido o ausente cae al por defecto (estados viejos o dañados). Nunca lanza. */
export function normalizarPerfil(p) {
  const d = perfilPorDefecto(), o = p && typeof p === 'object' ? p : {};
  return {
    shynessLevel: PENA.includes(o.shynessLevel) ? o.shynessLevel : d.shynessLevel,
    learningStyle: ESTILOS.includes(o.learningStyle) ? o.learningStyle : d.learningStyle,
    proficiencyLevel: NIVELES.includes(o.proficiencyLevel) ? o.proficiencyLevel : d.proficiencyLevel,
    hecha: o.hecha === true, omitida: o.omitida === true,
    fecha: typeof o.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.fecha) ? o.fecha : null,
  };
}
/** Lo que cambia en la pantalla según el perfil. Pura. */
export function efectosDe(perfil) {
  const p = normalizarPerfil(perfil), alta = p.shynessLevel === 'high';
  return {
    sinTemporizadores: alta,            // la Maestra nunca crea temporizadores; la bandera queda por contrato
    primeroOpciones: alta,              // en misiones, las 3 opciones van antes de pedir armar, escribir o hablar
    pedirArmarDespues: !alta,
    pistasAbiertas: alta,               // el panel «Sin pena» arranca abierto
    colores: p.learningStyle === 'visual',
    audioLentoPrimero: p.learningStyle === 'auditory',
    audiosDestacados: p.learningStyle === 'auditory',
    armarTocando: p.learningStyle === 'kinesthetic',
    arrastrar: p.learningStyle === 'kinesthetic',
    nivel: p.proficiencyLevel,
  };
}

/* ---------- avance (solo marcas y fechas; lo que escribe la persona NO se guarda) ---------- */
/** El avance de la Maestra dentro del estado (se crea la primera vez). */
export function avanceMaestra(S) {
  const m = (S.maestra ||= {});
  if (!m.perfil || typeof m.perfil !== 'object') m.perfil = null;
  m.hechas ||= {}; m.tobe ||= {}; m.practica ||= {};
  return m;
}
/** Cuántas de las 3 misiones de cada tema (una por nivel) ya se hicieron: { saludos: 2, … }. */
export function temasHechos(S, temas = ['saludos', 'familia', 'pasatiempos', 'planes', 'rutina']) {
  const h = (S?.maestra?.hechas) || {};
  return Object.fromEntries(temas.map((t) => [t, NIVELES.filter((n) => h[`${t}-${n}`]).length]));
}

/* ---------- niveles ---------- */
/** Elementos del nivel dado; con `hasta` también los niveles menores (basic ⊂ intermediate ⊂ advanced). Usa `nivel` o `level`. No muta. */
export function filtrarPorNivel(lista, nivel, { hasta = true } = {}) {
  const tope = ORDEN_NIVEL[nivel] ?? 0;
  return (lista || []).filter((x) => { const n = ORDEN_NIVEL[x.nivel ?? x.level]; return n !== undefined && (hasta ? n <= tope : n === tope); });
}
export function cuantosPorNivel(lista) {
  const r = { basic: 0, intermediate: 0, advanced: 0 };
  for (const x of lista || []) { const n = x.nivel ?? x.level; if (n in r) r[n]++; }
  return r;
}

/* ---------- texto ---------- */
/** Minúsculas, sin acentos, sin signos ni apóstrofes y con un solo espacio. Sirve para comparar y buscar. */
export const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[¿¡?!.,;:«»"“”'‘’()…\-–—]/g, ' ').replace(/\s+/g, ' ').trim();
const CONTRAE = [[/\b(i)'m\b/g, '$1 am'], [/\b(you|we|they)'re\b/g, '$1 are'], [/\b(he|she|it|that|there|what|who|here|how|where)'s\b/g, '$1 is'],
  [/\b(is|are|was|were)n't\b/g, '$1 not'], [/\b(let)'s\b/g, '$1 us']];
/** Como norm(), pero conserva la forma «de libro» de las contracciones: «I'm» = «I am», «isn't» = «is not». */
export function normExacta(s) {
  let t = String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[‘’]/g, "'");
  for (const [re, r] of CONTRAE) t = t.replace(re, r);
  return norm(t);
}
const textoDe = (b) => (b && typeof b === 'object' ? b.t : b);
/** Une las piezas (texto o bloques) con espacios y pega los signos a su palabra. */
export function armarOracion(colocados) {
  return (colocados || []).map(textoDe).filter((t) => t != null && String(t).trim() !== '').join(' ').replace(/\s+([.,;:?!])/g, '$1').replace(/¿\s+/g, '¿').replace(/¡\s+/g, '¡').trim();
}

/* ---------- bloques ---------- */
/** Los bloques {id, rol, t} del idioma, listos para pintar: afirmación, pregunta, contracción de libro o de la vida real. */
export function bloquesDe(ejemplo, idioma, { pregunta = false, contraido = false, vida = false } = {}) {
  if (!ejemplo) return [];
  if (vida && ejemplo.vida?.[idioma]) return ejemplo.vida[idioma];
  if (!vida && ejemplo.libro?.[idioma]) return ejemplo.libro[idioma];
  if (pregunta && ejemplo.pregunta?.[idioma]) return ejemplo.pregunta[idioma];
  if (contraido && ejemplo.contraida?.[idioma]) return ejemplo.contraida[idioma];
  return ejemplo.bloques?.[idioma] || [];
}
/** Los bloques en orden aleatorio, nunca en el orden correcto cuando hay 2 o más. `azar` se puede inyectar para probar. */
export function mezclarBloques(bloques, azar = Math.random) {
  const a = [...bloques];
  if (a.length < 2) return a;
  const igual = (x) => x.every((b, i) => b === bloques[i]);
  const barajar = () => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } };
  for (let k = 0; k < 8; k++) { barajar(); if (!igual(a)) return a; }
  a.push(a.shift());          // último recurso (un azar fijo): girar una posición
  return a;
}
/** Todas las oraciones que valen para un objetivo: un texto, una lista, un ejemplo ({frase}), un turno ({opciones, arma}) o {aceptadas}. */
export function aceptadas(objetivo, idioma) {
  if (typeof objetivo === 'string') return [objetivo];
  if (Array.isArray(objetivo)) return objetivo.map(String);
  if (!objetivo) return [];
  if (objetivo.aceptadas) return [...objetivo.aceptadas];
  const out = [];
  if (objetivo.frase?.[idioma]) out.push(objetivo.frase[idioma]);
  if (objetivo.arma) {
    const ok = (objetivo.opciones || []).find((o) => o.tipo === 'ok');
    if (ok) out.push(ok.t[idioma]);
    if (objetivo.arma[idioma]?.length) out.push(armarOracion(objetivo.arma[idioma]));
    for (const alt of objetivo.arma.otras?.[idioma] || []) out.push(armarOracion(alt));
  } else if (objetivo.opciones) { const ok = objetivo.opciones.find((o) => o.tipo === 'ok'); if (ok) out.push(ok.t[idioma]); }
  return [...new Set(out)];
}
/** ¿Lo que armó la persona está bien? { ok, parcial, esperado, motivo }. `motivo` es un CÓDIGO (la pantalla lo dice con cariño; aquí nunca hay reproche):
 *  'completo' | 'orden' (están todas las piezas, falta acomodarlas) | 'faltan' | 'sobran' | ''. `parcial` = va bien hasta aquí. */
export function validarArmado(colocados, objetivo, idioma) {
  const lista = aceptadas(objetivo, idioma), esperado = lista[0] || '';
  const mio = normExacta(armarOracion(colocados));
  const metas = lista.map(normExacta);
  if (mio && metas.includes(mio)) return { ok: true, parcial: true, esperado, motivo: 'completo' };
  const mias = mio ? mio.split(' ') : [];
  let mejor = null;
  for (const m of metas) {
    const w = m.split(' ');
    const prefijo = mias.length > 0 && mias.length < w.length && mias.every((x, i) => x === w[i]);
    const resto = [...w]; let sobran = 0;
    for (const x of mias) { const i = resto.indexOf(x); if (i < 0) sobran++; else resto.splice(i, 1); }
    const motivo = sobran ? 'sobran' : resto.length ? 'faltan' : 'orden';
    const r = { ok: false, parcial: prefijo, esperado, motivo: mias.length ? motivo : '' };
    if (!mejor || (r.parcial && !mejor.parcial) || (r.motivo === 'orden' && mejor.motivo !== 'orden' && !mejor.parcial)) mejor = r;
  }
  return mejor || { ok: false, parcial: false, esperado, motivo: '' };
}

/* ---------- búsqueda en el banco de frases (NO es un traductor) ---------- */
const RELLENO = new Set(['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del', 'en', 'y', 'a', 'al', 'que', 'the', 'an', 'to', 'of', 'and', 'in', 'is']);
const peso = (w) => (RELLENO.has(w) ? 0.4 : 1);
const fichas = (s) => norm(s).split(' ').filter(Boolean);
function puntaje(q, c) {
  if (q === c) return { s: 1, contiene: true };
  const a = q.split(' '), b = c.split(' '), sb = new Set(b), sa = new Set(a);
  let inter = 0, union = 0;
  for (const w of new Set([...a, ...b])) { const p = peso(w); union += p; if (sa.has(w) && sb.has(w)) inter += p; }
  let s = union ? inter / union : 0;
  // una o dos letras sueltas («a», «el») no cuentan como «contiene»: saldrían decenas de frases como exactas
  const contiene = (q.length >= 3 || q === c) && (` ${c} `.includes(` ${q} `) || ` ${q} `.includes(` ${c} `));
  if (contiene) s += 0.4;
  if (a.length === 1 && sb.has(q)) s += 0.2;                  // una palabra suelta que aparece completa en la frase
  return { s: Math.min(1, s), contiene };
}
/** Busca `texto` entre las frases del banco. dir: 'es-en' (se escribe en español) o 'en-es'. Pura y estable; no llama a red ni a IA.
 *  → { exactas, parecidas (≤ 4), vacio }. Las del nivel elegido (o menor) salen primero; las de nivel mayor van después. */
export function buscarFrase(texto, dir, nivel, banco) {
  const q = norm(texto), qe = normExacta(texto);   // qe: «I am» y «I'm» valen igual al buscar
  if (!q) return { exactas: [], parecidas: [], vacio: true };
  const lado = dir === 'en-es' ? 'en' : 'es', tope = ORDEN_NIVEL[nivel] ?? 0;
  const filas = [];
  for (const f of banco || []) {
    let mejor = 0, igual = false, cont = false;
    for (const t of [f[lado], ...(f.otros?.[lado] || [])]) {
      const c = norm(t); if (!c) continue; const ce = normExacta(t);
      if (c === q || ce === qe) igual = true;
      for (const r of [puntaje(q, c), puntaje(qe, ce)]) if (r.s > mejor) { mejor = r.s; cont = r.contiene; }
    }
    if (igual || mejor >= 0.3) filas.push({ f, s: igual ? 2 : mejor, igual, cont });
  }
  filas.sort((x, y) => ((ORDEN_NIVEL[x.f.level] > tope ? 1 : 0) - (ORDEN_NIVEL[y.f.level] > tope ? 1 : 0)) || y.s - x.s || ORDEN_NIVEL[x.f.level] - ORDEN_NIVEL[y.f.level] || (x.f.id < y.f.id ? -1 : x.f.id > y.f.id ? 1 : 0));
  const exactas = filas.filter((r) => r.igual || (r.cont && r.s >= 0.5)).map((r) => r.f);
  const ya = new Set(exactas.map((f) => f.id));
  const parecidas = filas.filter((r) => !ya.has(r.f.id)).slice(0, 4).map((r) => r.f);
  return { exactas, parecidas, vacio: false };
}

/* ---------- misiones ---------- */
export const misionPorId = (datos, tema, nivel) => (datos?.misiones || []).find((m) => m.tema === tema && m.nivel === nivel) || null;
/** Después de contestar un turno (cualquier respuesta avanza; nunca se castiga). El XP no baja por usar «Sin pena». */
export function siguienteTurno(mision, indice, respuestaTipo, usadasPistas) { // eslint-disable-line no-unused-vars
  const n = mision?.turnos?.length || 0, fin = indice + 1 >= n;
  return { fin, siguiente: fin ? null : indice + 1, xp: mision?.cierre?.xp || 0 };
}
/** La pista que toca (0 → la 1; 1 → la 2; después null y la pantalla ofrece la frase salvavidas). */
export function pistaDe(turno, nUsadas) {
  const p = turno?.pistas || [];
  return nUsadas < p.length ? { texto: p[nUsadas], quedan: p.length - nUsadas - 1 } : { texto: null, quedan: 0 };
}
