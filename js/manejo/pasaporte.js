// Manejar: el pasaporte de viaje de Granma (SPEC-manejo-pasaporte). Lógica PURA: sin DOM ni WebGL; corre igual en Node y en el navegador.
//
// Junta en una libreta lo que la persona ya hizo al manejar: los lugares que recorrió, las paradas donde se bajó, los platillos que
// probó, los mandados que cumplió y los lugares a los que llegó por carretera. Todo sale del avance que ya se guarda en el teléfono
// (`S.manejo`): nada nuevo viaja a ningún servidor. Lo que se anota aquí (lugares y paradas) también vive solo en el teléfono.
import { MUNDOS } from './mundos.js';
import { TIPOS } from './paradas.js';
import { ENCARGOS } from './mandados.js';
import { RECORRIDOS, palabrasDe } from './recorridos.js';

/** Los lugares para pasear, más el mar. */
export const LUGARES = [
  ...MUNDOS.map((m) => ({ id: m.id, icono: m.icono, nombre: m.nombre })),
  { id: 'mar', icono: '🌊', nombre: { es: 'El mar', en: 'The sea' } },
];
/** Los tipos de parada, en el orden del catálogo. */
export const PARADAS = Object.entries(TIPOS).map(([id, t]) => ({ id, icono: t.icono, nombre: t.nombre, clase: t.clase }));
/** Todos los platillos que se pueden probar en las paradas (ids de receta, sin repetir). */
export const PLATILLOS = [...new Set(PARADAS.flatMap((p) => TIPOS[p.id].platillos || []))];

/**
 * En qué lugar está cada tipo de parada que solo hay en uno (sirve para deducir lugares de quien manejó antes de que existiera el
 * pasaporte). La dulcería y el templo están en la ciudad y en el pueblo: no dicen cuál. Lo comprueba test/manejo-pasaporte.test.mjs.
 */
export const PARADA_EN = { tacos: 'ciudad', mercado: 'pueblo', mirador: 'montana', parador: 'desierto', mariscos: 'malecon', muelle: 'malecon', piramide: 'arqueologica', artesanias: 'arqueologica' };

const lista = (x) => (Array.isArray(x) ? x.filter((v) => typeof v === 'string') : []);

/** La parte del pasaporte dentro de `S.manejo` (la crea si no está). */
export function libreta(m) {
  if (!m.pasaporte || typeof m.pasaporte !== 'object') m.pasaporte = {};
  const p = m.pasaporte;
  for (const k of ['lugares', 'paradas', 'vistos']) if (!Array.isArray(p[k])) p[k] = [];
  return p;
}

/**
 * Anota un lugar (`'lugar'`) o un tipo de parada (`'parada'`). Devuelve true si es nuevo (para guardar y avisar «sello nuevo»).
 * Solo acepta ids del catálogo.
 */
export function anotar(m, clase, id) {
  const ok = clase === 'lugar' ? LUGARES.some((l) => l.id === id) : clase === 'parada' ? !!TIPOS[id] : false;
  if (!ok) return false;
  const p = libreta(m), k = clase === 'lugar' ? 'lugares' : 'paradas';
  if (p[k].includes(id)) return false;
  p[k].push(id);
  return true;
}

/** El tipo de parada de un platillo si solo está en uno (agua de jamaica y cocada están en dos). */
function paradaDePlatillo(id) {
  const t = PARADAS.filter((p) => (TIPOS[p.id].platillos || []).includes(id));
  return t.length === 1 ? t[0].id : null;
}

/**
 * Todo lo que va en el pasaporte, a partir de `S.manejo`. Junta lo anotado con lo que se puede deducir del avance de antes
 * (platillos probados y mandados cumplidos dicen en qué parada estuvo; algunas paradas dicen en qué lugar).
 */
export function resumen(m = {}) {
  const p = m.pasaporte && typeof m.pasaporte === 'object' ? m.pasaporte : {};
  const probados = lista(m.probados).filter((id) => PLATILLOS.includes(id));
  const hechos = lista(m.mandados && m.mandados.hechos).filter((id) => ENCARGOS.some((e) => e.id === id));
  const paradas = new Set(lista(p.paradas).filter((id) => TIPOS[id]));
  for (const id of probados) { const t = paradaDePlatillo(id); if (t) paradas.add(t); }
  for (const id of hechos) paradas.add(ENCARGOS.find((e) => e.id === id).para);
  const lugares = new Set(lista(p.lugares).filter((id) => LUGARES.some((l) => l.id === id)));
  for (const t of paradas) if (PARADA_EN[t]) lugares.add(PARADA_EN[t]);
  const viajes = [...new Set(lista(m.visitados))];
  const terminados = lista(m.recorridos && m.recorridos.hechos);
  const sellos = [
    ...LUGARES.filter((l) => lugares.has(l.id)).map((l) => `lugar:${l.id}`),
    ...PARADAS.filter((t) => paradas.has(t.id)).map((t) => `parada:${t.id}`),
    ...ENCARGOS.filter((e) => hechos.includes(e.id)).map((e) => `mandado:${e.id}`),
    ...viajes.map((id) => `viaje:${id}`),
    ...RECORRIDOS.filter((x) => terminados.includes(x.id)).map((x) => `recorrido:${x.id}`),
  ];
  const r = {
    lugares: LUGARES.map((l) => ({ ...l, ok: lugares.has(l.id) })),
    paradas: PARADAS.map((t) => ({ ...t, ok: paradas.has(t.id) })),
    mandados: ENCARGOS.map((e) => ({ id: e.id, icono: e.icono, cosa: e.cosa, para: e.para, ok: hechos.includes(e.id) })),
    platillos: PLATILLOS.map((id) => ({ id, ok: probados.includes(id) })),
    viajes,
    recorridos: RECORRIDOS.map((x) => ({ id: x.id, icono: x.icono, nombre: x.nombre, ok: terminados.includes(x.id) })),
    sellos,
    total: sellos.length,
  };
  r.insignias = insignias(r);
  return r;
}

/** Las insignias del camino: cada una con lo que lleva y lo que pide. */
export const INSIGNIAS_CAMINO = [
  { id: 'primer-sello', icono: '📘', nombre: { es: 'Primer sello', en: 'First stamp' },
    pide: { es: 'Gana tu primer sello.', en: 'Earn your first stamp.' }, meta: 1, cuenta: (r) => r.total },
  { id: 'trotamundos', icono: '🧭', nombre: { es: 'Trotamundos', en: 'Globetrotter' },
    pide: { es: `Maneja en los ${LUGARES.length} lugares.`, en: `Drive in all ${LUGARES.length} places.` }, meta: LUGARES.length, cuenta: (r) => r.lugares.filter((x) => x.ok).length },
  { id: 'buen-diente', icono: '🍽️', nombre: { es: 'Buen diente', en: 'Hearty eater' },
    pide: { es: 'Prueba 10 platillos en las paradas.', en: 'Try 10 dishes at the stops.' }, meta: 10, cuenta: (r) => r.platillos.filter((x) => x.ok).length },
  { id: 'buen-ojo', icono: '🔭', nombre: { es: 'Buen ojo', en: 'Keen eye' },
    pide: { es: `Bájate en los ${PARADAS.filter((t) => t.clase === 'vista').length} lugares para mirar.`, en: `Stop at all ${PARADAS.filter((t) => t.clase === 'vista').length} sightseeing spots.` },
    meta: PARADAS.filter((t) => t.clase === 'vista').length, cuenta: (r) => r.paradas.filter((x) => x.ok && x.clase === 'vista').length },
  { id: 'mandados-al-dia', icono: '📦', nombre: { es: 'Mandados al día', en: 'Errands all done' },
    pide: { es: `Cumple los ${ENCARGOS.length} mandados de Granma.`, en: `Finish all ${ENCARGOS.length} of Granma’s errands.` }, meta: ENCARGOS.length, cuenta: (r) => r.mandados.filter((x) => x.ok).length },
  { id: 'guia-de-granma', icono: '🧭', nombre: { es: 'De paseo con Granma', en: 'Out with Granma' },
    pide: { es: `Termina los ${RECORRIDOS.length} recorridos de Granma.`, en: `Finish all ${RECORRIDOS.length} of Granma’s trips.` }, meta: RECORRIDOS.length, cuenta: (r) => r.recorridos.filter((x) => x.ok).length },
  { id: 'de-carretera', icono: '🛣️', nombre: { es: 'De carretera', en: 'Road tripper' },
    pide: { es: 'Llega a 5 lugares por carretera.', en: 'Reach 5 places by road.' }, meta: 5, cuenta: (r) => r.viajes.length },
];
function insignias(r) {
  return INSIGNIAS_CAMINO.map((i) => { const n = Math.min(i.meta, i.cuenta(r)); return { id: i.id, icono: i.icono, nombre: i.nombre, pide: i.pide, meta: i.meta, n, ok: n >= i.meta }; });
}

/** Los sellos que todavía no se habían visto en el pasaporte (para estamparlos una vez). Los marca como vistos. */
export function sellosNuevos(m, r) {
  const p = libreta(m), vistos = new Set(p.vistos), nuevos = r.sellos.filter((s) => !vistos.has(s));
  if (nuevos.length) p.vistos = [...p.vistos, ...nuevos].slice(-400);
  return nuevos;
}

/**
 * Las palabras que juntó: las de los mandados cumplidos, las de los miradores donde se bajó y las de los recorridos terminados. Cada una `{ es, en }`, sin repetir.
 * (Los nombres de los platillos los agrega la vista, porque vienen de las recetas.)
 */
export function palabrasJuntadas(r) {
  const out = [], visto = new Set();
  const poner = (w) => { const k = `${w.es}|${w.en}`.toLowerCase(); if (!visto.has(k)) { visto.add(k); out.push({ es: w.es, en: w.en }); } };
  for (const x of r.mandados) if (x.ok) for (const w of ENCARGOS.find((e) => e.id === x.id).palabras) poner(w);
  for (const x of r.paradas) if (x.ok && TIPOS[x.id].palabras) for (const w of TIPOS[x.id].palabras) poner(w);
  for (const x of r.recorridos || []) if (x.ok) for (const w of palabrasDe(RECORRIDOS.find((y) => y.id === x.id))) poner(w);
  return out;
}

/**
 * Un repaso de hasta `n` preguntas con las palabras juntadas: «¿Cómo se dice X en {idioma que aprende}?», 3 opciones (1 correcta).
 * `azar` es una función 0..1 (en la app, Math.random; en las pruebas, una fija). Hacen falta al menos 3 palabras.
 */
export function repaso(palabras, { aprende = 'en', n = 5, azar = Math.random } = {}) {
  if (palabras.length < 3) return [];
  const nat = aprende === 'en' ? 'es' : 'en';
  const mezcla = (xs) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return mezcla(palabras).slice(0, n).map((w) => {
    const vistas = new Set([w[aprende].toLowerCase()]), otras = [];
    for (const x of mezcla(palabras)) { const t = x[aprende].toLowerCase(); if (otras.length < 2 && !vistas.has(t)) { vistas.add(t); otras.push(x); } }
    return { palabra: w[nat], opciones: mezcla([{ texto: w[aprende], ok: true }, ...otras.map((x) => ({ texto: x[aprende], ok: false }))]) };
  });
}

/** Lo que dice Granma arriba del pasaporte, según cuánto lleva. */
export function granmaDice(total) {
  if (!total) return { es: 'Tu pasaporte está nuevecito, mijo. Ve a manejar y cada lugar te deja un sello.', en: 'Your passport is brand new, mijo. Go drive and every place leaves you a stamp.' };
  if (total < 10) return { es: '¡Ya empezaste a llenarlo, mijo! Cada sello es un recuerdo bonito.', en: 'You started filling it, mijo! Every stamp is a lovely memory.' };
  if (total < 30) return { es: 'Mira nada más cuántos sellos, mijo. Ya conoces medio camino.', en: 'Just look at all those stamps, mijo. You already know half the road.' };
  return { es: 'Qué orgullo, mijo: tu pasaporte ya cuenta muchas historias.', en: 'So proud of you, mijo: your passport already tells many stories.' };
}
