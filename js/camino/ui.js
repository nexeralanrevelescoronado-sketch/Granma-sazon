// Interfaz DOM del camino por México (SPEC §4.12, §5, §8.3): HUD, joystick, aviso de llegada, postal de cada parada con sus tres misiones y
// el sello, «Elige tu destino» (búsqueda + intereses + zona), «Armar mi viaje» y la ayuda de la primera vez.
// Código propio, sin librerías. Todo texto va bilingüe con u(es, en); el contenido, con el idioma que se aprende (Lt) y el nativo (Ln).
//
// DOS PARTES EN ESTE ARCHIVO
//   1. Lógica PURA (se exporta y se prueba en Node, sin DOM): vector del joystick, teclas, textos del HUD, armado de las tarjetas del
//      navegador, la sesión de preguntas de una misión, el viaje con respaldo, el ciclo del foco…
//   2. `montarUI`: el DOM que usa esa lógica. Lo de afuera (voz, confeti, sonido, el estado y su guardado, la escena) llega por parámetro,
//      así este módulo se importa en Node sin tocar el navegador.
//
// MOVIMIENTO (piso de la app): solo transform y opacity; la interfaz responde en ≤ 300 ms; con «reducir movimiento» nada se anima
// (las hojas aparecen de golpe, el fundido se omite, el sello no se estampa); con la pestaña oculta el CSS se pausa (html[data-oculta]).
import { u, Lt, Ln, tgt, nat, figuraJuego, elegirFigura } from '../state.js';
import { esc, reducirMovimiento } from '../util.js';
import { pj } from '../personajes.js';
import { INTERESES, ZONAS, filtrar, ordenar, distanciaKm } from './destinos.js';
import { cercanos, puntoCardinal, rumboEntre } from './distancias.js';
import { armarMision, armarReto, MISIONES } from './preguntas.js';
import { ACCESORIOS } from './monito.js';

const fin = Number.isFinite;
const num = (v, d = 0) => (typeof v === 'number' && fin(v) ? v : d);
const esObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const lista = (v) => (Array.isArray(v) ? v : []);
const bonito = (id) => String(id || '').replace(/-/g, ' ').replace(/(^|\s)\S/g, (c) => c.toUpperCase());
const cero = (v) => v || 0; // evita el -0 (que en las pruebas con deepStrictEqual no es igual a 0)

/* ====================================================================================================================
   1. LÓGICA PURA
   ==================================================================================================================== */

export const MISION_INFO = {
  comer: { emoji: '🍽️', es: 'A la mesa', en: 'At the table', sub: { es: 'Platillos y bebidas de aquí', en: 'Dishes and drinks from here' } },
  palabras: { emoji: '🗣️', es: 'Así se habla aquí', en: 'How people talk here', sub: { es: 'Palabras y frases del lugar', en: 'Words and phrases from the place' } },
  visitar: { emoji: '🏞️', es: 'Para visitar', en: 'Places to visit', sub: { es: 'Lugares naturales cerca', en: 'Natural places nearby' } },
};
/** El reto de la vista 360: se juega con la misma pantalla de preguntas, pero no es una de las 3 misiones del sello. */
export const RETO_INFO = { emoji: '👀', es: 'Reto de la vista 360', en: '360 view challenge', sub: { es: '2 preguntas de lo que viste y de su historia', en: '2 questions on what you saw and its story' } };
const infoDe = (m) => (m === 'reto' ? RETO_INFO : MISION_INFO[m]);
export const ZONA_MUERTA_JOY = 0.14;       // el pulgar temblando no cuenta
export const ANCHO_LATERAL = 760;          // desde este ancho la hoja es un panel lateral; por debajo, una hoja inferior
export const MAX_CARDS_VACIAS = 0;

/** Vector del joystick: (dx, dy) en px desde el centro de la base, `radio` en px. Devuelve −1..1 por eje (y hacia abajo) y la magnitud 0..1,
 *  con una zona muerta que se descuenta (a partir de ahí crece desde 0, sin brinco). Nunca NaN. */
export function vectorJoystick(dx, dy, radio, zona = ZONA_MUERTA_JOY) {
  dx = num(dx); dy = num(dy);
  if (!(radio > 0) || !fin(radio)) return { x: 0, y: 0, mag: 0 };
  const r = Math.hypot(dx, dy);
  if (r === 0) return { x: 0, y: 0, mag: 0 };
  const m = Math.min(1, r / radio), z = Math.min(0.9, Math.max(0, num(zona)));
  if (m <= z) return { x: 0, y: 0, mag: 0 };
  const mag = (m - z) / (1 - z);
  return { x: cero((dx / r) * mag), y: cero((dy / r) * mag), mag };
}
/** Dónde queda la perilla del joystick (px desde el centro): sigue al dedo pero nunca sale de la base. */
export function posicionPerilla(dx, dy, radio) {
  dx = num(dx); dy = num(dy);
  if (!(radio > 0) || !fin(radio)) return { x: 0, y: 0 };
  const r = Math.hypot(dx, dy);
  if (r <= radio) return { x: dx, y: dy };
  return { x: cero((dx / r) * radio), y: cero((dy / r) * radio) };
}
/** Pasa la entrada de PANTALLA (x a la derecha, y hacia abajo; «arriba» = adelante) a ejes de MUNDO (x este, z sur) según el rumbo de la cámara.
 *  Con `yaw` 0 la cámara mira al norte (−z): arriba = −z. Mismo largo que la entrada. */
export function entradaAMundo(v, yaw = 0, salida = { x: 0, z: 0 }) {
  const ix = num(v && v.x), iy = num(v && v.y), c = Math.cos(num(yaw)), s = Math.sin(num(yaw));
  salida.x = cero(ix * c - iy * s); salida.z = cero(ix * s + iy * c);
  return salida;
}

const TECLAS = { arrowleft: 'izq', a: 'izq', arrowright: 'der', d: 'der', arrowup: 'arr', w: 'arr', arrowdown: 'aba', s: 'aba' };
/** Flechas y WASD → 'izq' | 'der' | 'arr' | 'aba' (o null). Q/E y +/− son de la cámara, no de aquí (por eso el vehículo usa F). */
export function teclaDireccion(e) {
  const k = String((e && e.key) ?? '').toLowerCase();
  return Object.prototype.hasOwnProperty.call(TECLAS, k) ? TECLAS[k] : null;
}
/** Vector de pantalla de las direcciones apretadas (Set o arreglo). Opuestas se cancelan; la diagonal no corre más rápido.
 *  `salida` (opcional) se reescribe en vez de crear un objeto nuevo: así el bucle de cada cuadro no reserva memoria. */
export function vectorTeclas(abajo, salida = { x: 0, y: 0 }) {
  const tiene = (k) => (!abajo ? false : typeof abajo.has === 'function' ? abajo.has(k) : Array.isArray(abajo) && abajo.includes(k));
  let x = (tiene('der') ? 1 : 0) - (tiene('izq') ? 1 : 0), y = (tiene('aba') ? 1 : 0) - (tiene('arr') ? 1 : 0);
  if (x && y) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  salida.x = x; salida.y = y;
  return salida;
}

/* ---- acciones de teclado (SPEC §14.1): F sube y baja del vehículo, Shift trota mientras se aprieta ----
 * `E` NO sirve para subir: la cámara (camara.js) ya la usa para girar el mapa (Q/E), así que la tecla del vehículo es `F`. */
const TECLAS_ACCION = { f: 'vehiculo', shift: 'trotar' };
/** 'vehiculo' (F) | 'trotar' (Shift) | null. */
export function teclaAccion(e) {
  const k = String((e && e.key) ?? '').toLowerCase();
  if (k === 'f' && (e.ctrlKey || e.metaKey || e.altKey)) return null; // Ctrl/Cmd+F es «buscar» del navegador: no se le quita
  return Object.prototype.hasOwnProperty.call(TECLAS_ACCION, k) ? TECLAS_ACCION[k] : null;
}

export const TIPOS_VEHICULO = Object.freeze(['carro', 'moto']);
/**
 * Qué muestra el botón del vehículo junto al joystick. `modo` es el del juego ('pie' | 'carro' | 'moto'), `tipo` el vehículo elegido en el
 * selector y `cerca` si está a la mano (juego.puedeSubir). Manejando: «Bajar»; cerca: «Subir…»; lejos: «Traer mi…».
 * @returns {{ accion: 'subir'|'traer'|'bajar', tipo: 'carro'|'moto', emoji: string, es: string, en: string }}
 */
export function estadoVehiculo({ modo = 'pie', tipo = 'carro', cerca = false } = {}) {
  const manejando = modo === 'carro' || modo === 'moto';
  const t = manejando ? modo : tipo === 'moto' ? 'moto' : 'carro', moto = t === 'moto';
  if (manejando) return { accion: 'bajar', tipo: t, emoji: '🚶', es: 'Bajar', en: moto ? 'Get off' : 'Get out' };
  if (cerca) return { accion: 'subir', tipo: t, emoji: moto ? '🏍️' : '🚗', es: moto ? 'Subir a la moto' : 'Subir al carro', en: moto ? 'Get on the motorbike' : 'Get in the car' };
  return { accion: 'traer', tipo: t, emoji: '📍', es: moto ? 'Traer mi moto' : 'Traer mi carro', en: moto ? 'Bring my motorbike' : 'Bring my car' };
}
/**
 * Los avisos de Granma del vehículo (cálidos, sin culpa; «mijo» lo cambia la app sola; lo que va entre «» no se cambia).
 * caso: 'traer' | 'primera' | 'lejos' | 'sinLugar' | 'sinBajar'.
 */
export function avisoVehiculo(caso, tipo = 'carro') {
  const moto = tipo === 'moto', cosa = moto ? 'moto' : 'carro', thing = moto ? 'motorbike' : 'car';
  switch (caso) {
    case 'traer': return { es: `Aquí tienes tu ${cosa}, mijo. Súbete cuando quieras.`, en: `Here is your ${thing}, mijo. ${moto ? 'Hop on' : 'Hop in'} whenever you like.` };
    case 'primera': return { es: '¡Ándale, mijo, a rodar! Cuando quieras caminar otra vez, toca «Bajar».', en: `There we go, mijo, let's roll! When you want to walk again, tap "${moto ? 'Get off' : 'Get out'}".` };
    case 'lejos': return { es: `Tu ${cosa} está lejos, mijo. ¿Te lo acerco?`, en: `Your ${thing} is far away, mijo. Shall I bring it closer?` };
    case 'sinLugar': return { es: 'Aquí no cabe, mijo. Camina un poquito y lo intentamos otra vez.', en: 'It does not fit here, mijo. Walk a little and we will try again.' };
    case 'sinBajar': return { es: 'Aquí no hay dónde bajar, mijo. Avanza un poquito y lo intentamos.', en: 'There is no place to step out here, mijo. Go on a little and we will try again.' };
    default: return { es: '', en: '' };
  }
}
/** Lo que se dice a un lector de pantalla al subir, bajar o traer. */
export function anuncioVehiculo(tipoEvento, tipo = 'carro') {
  const moto = tipo === 'moto', cosa = moto ? 'moto' : 'carro', thing = moto ? 'motorbike' : 'car';
  if (tipoEvento === 'subir') return { es: `Vas manejando tu ${cosa}.`, en: `You are driving your ${thing}.` };
  if (tipoEvento === 'bajar') return { es: `Te bajaste de tu ${cosa}.`, en: `You got out of your ${thing}.` };
  if (tipoEvento === 'traer') return { es: `Tu ${cosa} está junto a ti.`, en: `Your ${thing} is next to you.` };
  return { es: '', en: '' };
}
/** Quién viaja: etiquetas de las dos opciones de la hoja de ayuda. */
// La excursionista de la Barranca en sus dos versiones (pedido del dueño, dic 2026): a él Granma le dice «mijo» y a ella «mija».
export const VIAJEROS = Object.freeze([
  { id: 'el', emoji: '👨', es: 'El excursionista', en: 'Hiker (he)' },
  { id: 'ella', emoji: '👩', es: 'La excursionista', en: 'Hiker (she)' },
  { id: 'monito', emoji: '🙂', es: 'Mi monito', en: 'My little traveler' },
]);
/** Texto para el lector de pantalla al elegir quién viaja. */
export const anuncioViajero = (id) => (id === 'monito' ? { es: 'Ahora viaja tu monito.', en: 'Your little traveler is on the road now.' }
  : id === 'ella' ? { es: 'Ahora viaja la excursionista.', en: 'The hiker (she) is on the road now.' } : { es: 'Ahora viaja el excursionista.', en: 'The hiker (he) is on the road now.' });

/** Km redondeados para decirlos con «~»: de cerca exactos, de lejos de 5 en 5 o de 10 en 10. 0 = «ya casi llegas»; null si no se sabe. */
export function redondearKm(km) {
  if (typeof km !== 'number' || !(km >= 0) || !fin(km)) return null;
  if (km < 1) return 0;
  if (km < 100) return Math.round(km);
  if (km < 1000) return Math.round(km / 5) * 5;
  return Math.round(km / 10) * 10;
}
export const miles = (n) => String(Math.round(num(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** «faltan ~12 km» / «ya casi llegas». */
export function textoFaltan(km) {
  const r = redondearKm(km);
  if (r === null) return null;
  if (r === 0) return { es: 'ya casi llegas', en: 'almost there' };
  return { es: `faltan ~${miles(r)} km`, en: `~${miles(r)} km to go` };
}
/** La cinta de navegar: «Rumbo a Mazamitla · faltan ~12 km». */
export function textoRumbo(ciudad, km) {
  const c = String(ciudad || '').trim() || '…', f = textoFaltan(km);
  return { es: `Rumbo a ${c}${f ? ` · ${f.es}` : ''}`, en: `Heading to ${c}${f ? ` · ${f.en}` : ''}` };
}
/** La distancia de una tarjeta: «a ~120 km». */
export function textoDistancia(km) {
  const r = redondearKm(km);
  if (r === null) return null;
  if (r === 0) return { es: 'aquí mismo', en: 'right here' };
  return { es: `a ~${miles(r)} km`, en: `~${miles(r)} km away` };
}
/** «Cerca de aquí»: «a ~210 km al suroeste» (km en línea recta y el punto cardinal hacia donde queda). */
export function textoCerca(km, rumbo) {
  const d = textoDistancia(km);
  if (!d) return null;
  const c = puntoCardinal(rumbo);
  if (!c.es || d.es === 'aquí mismo') return d;
  return { es: `${d.es} al ${c.es}`, en: `${d.en} to the ${c.en}` };
}
/** Lo que se lee en una marca de la vista 360 (ciudad con sus km en línea recta, lo principal o un punto cardinal) en el idioma `lado`. */
export function textoMarca(m, lado = 'es') {
  if (!m) return '';
  const L = lado === 'en' ? 'en' : 'es', n = m.nombre;
  const nom = n && typeof n === 'object' ? String(n[L] || n.es || n.en || '') : String(n || '');
  if (m.tipo === 'ciudad' && Number.isFinite(m.km)) { const r = redondearKm(m.km); return r === null ? nom : `${nom} · ${miles(r)} km`; }
  return nom;
}
/** Sellos del HUD: `corto` para la vista y frase completa para el lector de pantalla. */
export function textoSellos(prog) {
  const s = Math.max(0, Math.floor(num(prog && prog.sellos))), t = Math.max(0, Math.floor(num(prog && prog.total)));
  return { corto: `${s} / ${t}`, es: `${s} ${s === 1 ? 'sello' : 'sellos'} de ${t}`, en: `${s} of ${t} ${t === 1 ? 'stamp' : 'stamps'}` };
}
/** El lugar donde está el monito: la ciudad si está junto a una; si no, el estado; si no, el mar. */
export function nombreDeLugar({ ciudad = null, estado = null } = {}) {
  if (ciudad) return { es: String(ciudad), en: String(ciudad) };
  if (estado && (estado.es || estado.en)) return { es: estado.es || estado.en, en: estado.en || estado.es };
  return { es: 'En el mar', en: 'At sea' };
}
/** (lon, lat) aproximadas de donde está el monito: la parada más cercana más el desplazamiento (la misma cuenta que usa el juego para «Armar mi viaje»). */
export function lonLatDelJugador(jugador, puntos, kmPorUnidad = 19.8) {
  let mejor = null, md = Infinity;
  for (const p of lista(puntos)) {
    if (!p || !fin(p.x) || !fin(p.z) || !fin(p.lon) || !fin(p.lat)) continue;
    const d = (p.x - num(jugador && jugador.x)) ** 2 + (p.z - num(jugador && jugador.z)) ** 2;
    if (d < md) { md = d; mejor = p; }
  }
  if (!mejor) return null;
  const k = fin(kmPorUnidad) && kmPorUnidad > 0 ? kmPorUnidad : 19.8;
  const dx = (num(jugador.x) - mejor.x) * k, dz = (num(jugador.z) - mejor.z) * k;
  return { lat: mejor.lat - dz / 111.19, lon: mejor.lon + dx / (111.32 * Math.cos((mejor.lat * Math.PI) / 180)) };
}

/** Corta un texto en una palabra completa y pone «…» (nunca a media palabra). */
export function recortar(texto, max = 110) {
  const t = String(texto ?? '').replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const corte = t.slice(0, max), sp = corte.lastIndexOf(' ');
  return (sp > max * 0.5 ? corte.slice(0, sp) : corte).replace(/[\s,;:.¡!¿?—-]+$/u, '') + '…';
}
/** Una línea de «por qué ir» sacada de la intro de Granma (bilingüe). */
export function porQue(intro, max = 110) {
  return { es: recortar(intro && intro.es, max), en: recortar(intro && intro.en, max) };
}

/** «12 lugares encontrados» (singular y cero también). */
export function resumenResultados(n) {
  const c = Math.max(0, Math.floor(num(n)));
  return { es: `${c} ${c === 1 ? 'lugar encontrado' : 'lugares encontrados'}`, en: `${c} ${c === 1 ? 'place found' : 'places found'}` };
}
/** Mensaje amable cuando no hay resultados: dice qué filtro quitar. */
export function sugerenciaVacia(f) {
  const ints = lista(f && f.intereses).length, zona = !!(f && f.zona), texto = String((f && f.texto) || '').trim();
  if (texto) return { es: 'No hay lugares con ese nombre. Prueba con otra palabra o borra la búsqueda.', en: 'No places with that name. Try another word or clear the search.' };
  if (zona && ints) return { es: 'No hay lugares con esa mezcla. Prueba quitando la zona o uno de los intereses.', en: 'No places match that mix. Try removing the zone or one of the interests.' };
  if (zona) return { es: 'No hay lugares en esa zona. Prueba con «Todo México».', en: 'No places in that zone. Try "All of Mexico".' };
  if (ints > 1) return { es: 'No hay lugares con todo eso. Prueba quitando uno de los intereses.', en: 'No places match all of that. Try removing one of the interests.' };
  return { es: 'No encontré lugares con ese filtro. Prueba quitándolo.', en: 'I found no places with that filter. Try removing it.' };
}

/** Los intereses de una parada como objetos completos (con emoji y los dos idiomas); ignora ids que no existan. */
export function interesesDe(p) {
  return lista(p && p.intereses).map((id) => INTERESES.find((i) => i.id === id)).filter(Boolean);
}

/**
 * Las tarjetas de «Elige tu destino»: filtra (nombre sin acentos, «al menos un interés», zona exacta) y ordena (más coincidencias de interés, luego más cerca).
 * ctx = { desde:{lon,lat}|null, estados: Map|objeto id → {es,en}, sello:(id) → {sello:bool, estrellas:n} }
 * → { total, tarjetas:[{ id, nivel, ciudad, estado:{es,en}, tipo, intereses, coincidencias, km, distancia:{es,en}|null, sello, estrellas, por:{es,en} }] }
 */
export function armarTarjetas(paradas, filtros, ctx = {}) {
  const f = esObj(filtros) ? filtros : {};
  const intereses = lista(f.intereses).filter((i) => typeof i === 'string');
  const encontradas = filtrar(lista(paradas), { texto: f.texto, intereses, zona: f.zona || null });
  const filas = ordenar(encontradas, { intereses, desde: ctx.desde || null });
  const estados = ctx.estados instanceof Map ? ctx.estados : new Map(Object.entries(esObj(ctx.estados) ? ctx.estados : {}));
  const selloDe = typeof ctx.sello === 'function' ? ctx.sello : () => ({ sello: false, estrellas: 0 });
  const tarjetas = filas.map(({ parada: p, coincidencias, km }) => {
    const s = selloDe(p.id) || {};
    return {
      id: p.id, nivel: p.nivel === 'ruta' ? 'ruta' : 'destino',
      ciudad: String(p.ciudad || '').trim() || bonito(p.id),
      estado: estados.get(p.estado) || { es: bonito(p.estado), en: bonito(p.estado) },
      tipo: typeof p.tipo === 'string' ? p.tipo : null,
      intereses: interesesDe(p).slice(0, 3), coincidencias, km, distancia: textoDistancia(km),
      sello: !!s.sello, estrellas: Math.max(0, Math.min(3, Math.floor(num(s.estrellas)))),
      por: porQue(p.intro),
    };
  });
  return { total: tarjetas.length, tarjetas };
}

/** Los intereses elegidos son una lista de ids válidos sin repetir (lo que se guarda en S.camino.intereses). */
export function limpiarIntereses(ids) {
  const validos = new Set(INTERESES.map((i) => i.id));
  return [...new Set(lista(ids).filter((i) => typeof i === 'string' && validos.has(i)))];
}
/** Agrega o quita un interés (los chips son un interruptor cada uno). */
export function alternarInteres(actuales, id) {
  const l = limpiarIntereses(actuales);
  if (!INTERESES.some((i) => i.id === id)) return l;
  return l.includes(id) ? l.filter((i) => i !== id) : [...l, id];
}
/** La zona es una sola: tocarla de nuevo la quita («Todo México»). Una zona que no existe se ignora. */
export function alternarZona(actual, id) {
  if (!ZONAS.some((z) => z.id === id)) return actual || null;
  return actual === id ? null : id;
}

/**
 * «Armar mi viaje» con respaldo amable: si no hay lugares con esa zona y esos intereses, se ensancha (primero la zona, luego los intereses)
 * y se dice qué se ensanchó. `armarFn({ intereses, zona, max })` → [ids].
 * → { ids, ampliado: null | 'zona' | 'intereses' | 'todo' }
 */
export function proponerConRespaldo(armarFn, intereses, zona, max = 5) {
  const ints = limpiarIntereses(intereses), z = zona || null;
  const intentos = [[ints, z, null]];
  if (z) intentos.push([ints, null, 'zona']);
  if (ints.length) intentos.push([[], z, 'intereses']);
  if (z && ints.length) intentos.push([[], null, 'todo']);
  // Una propuesta lleva al menos 3 lugares (o `max`, si es menor): si lo pedido da menos, se COMPLETA con lo de la zona ensanchada y luego con
  // lo de los intereses ensanchados, sin repetir, y se dice qué se ensanchó (la última que aportó).
  const minimo = Math.max(1, Math.min(3, Math.floor(max) || 3)), tope = Math.max(minimo, Math.floor(max) || 5);
  let ids = [], ampliado = null;
  for (const [i, zz, amp] of intentos) {
    let nuevos = [];
    try { nuevos = lista(armarFn({ intereses: i, zona: zz, max })).filter((x) => typeof x === 'string'); } catch { nuevos = []; }
    const antes = ids.length;
    for (const id of nuevos) if (ids.length < tope && !ids.includes(id)) ids.push(id);
    if (ids.length > antes) ampliado = amp;
    if (ids.length >= minimo) break;
  }
  return { ids, ampliado: ids.length ? ampliado : null };
}
/** Cambia UN lugar de la propuesta por otro (sin repetir ninguno); si no hay reemplazo, la deja igual. */
export function reemplazarEn(propuesta, indice, nuevoId) {
  const l = lista(propuesta).slice();
  if (!Number.isInteger(indice) || indice < 0 || indice >= l.length || typeof nuevoId !== 'string' || !nuevoId || l.includes(nuevoId)) return l;
  l[indice] = nuevoId;
  return l;
}

/** Datos de la receta de Granma de una parada: la primera de «A la mesa» que tenga una; null si no hay. */
export function recetaDe(parada) {
  for (const c of lista(parada && parada.comer)) {
    const id = c && c.receta;
    if (typeof id === 'string' && /^[a-z0-9][a-z0-9-]*$/i.test(id)) {
      const g = parada.region;
      const grupo = typeof g === 'string' && /^[a-z0-9][a-z0-9-]*$/i.test(g) ? g : null;
      return { id, grupo, href: `#/receta/${id}${grupo ? `/${grupo}` : ''}` };
    }
  }
  return null;
}
/** Los capítulos de la Historia 4 de una parada (números enteros) con su dirección. */
export function leccionesDe(parada) {
  return lista(parada && parada.granma).filter((n) => Number.isInteger(n) && n > 0).map((n) => ({ id: n, href: `#/leccion/${n}` }));
}

/** ¿Se puede oír la palabra ANTES de contestar? Solo si ya está dentro de la pregunta (si no, sería regalar la respuesta). */
export function hablaVisibleAntes(q) {
  const h = q && q.habla && typeof q.habla.texto === 'string' ? q.habla.texto.trim().toLowerCase() : '';
  if (!h) return false;
  const e = q.enunciado || {};
  return [e.es, e.en].some((t) => typeof t === 'string' && t.toLowerCase().includes(h));
}

/**
 * La sesión de preguntas de una misión: una por una; acierto = avanza; error = se puede reintentar sin quitar nada.
 * Cuenta solo los aciertos A LA PRIMERA (lo que pide `juego.misionCompleta`).
 */
export function crearSesionMision(preguntas) {
  const qs = lista(preguntas).filter((q) => esObj(q) && Array.isArray(q.opciones) && q.opciones.length);
  let i = 0, aciertos = 0, intentos = 0, errados = new Set();
  return {
    get total() { return qs.length; },
    get indice() { return i; },
    get terminada() { return i >= qs.length; },
    get aciertosALaPrimera() { return aciertos; },
    get perfecta() { return qs.length > 0 && aciertos === qs.length; },
    actual: () => qs[i] || null,
    erradas: () => [...errados],
    resultado: () => ({ aciertosALaPrimera: aciertos, total: qs.length }),
    /** → { ok, aLaPrimera, termino, ignorada } */
    responder(opcionId) {
      const q = qs[i];
      if (!q || !q.opciones.some((o) => o.id === opcionId)) return { ok: false, aLaPrimera: false, termino: i >= qs.length, ignorada: true };
      if (errados.has(opcionId)) return { ok: false, aLaPrimera: false, termino: false, ignorada: true };
      if (opcionId === q.correcta) {
        const aLaPrimera = intentos === 0;
        if (aLaPrimera) aciertos++;
        i++; intentos = 0; errados = new Set();
        return { ok: true, aLaPrimera, termino: i >= qs.length, ignorada: false };
      }
      intentos++; errados.add(opcionId);
      return { ok: false, aLaPrimera: false, termino: false, ignorada: false };
    },
  };
}

/** Siguiente posición del foco dentro de una hoja (Tab y Mayús+Tab dan la vuelta). `n` = cuántos enfocables hay. */
export function cicloEnfoque(n, actual, atras) {
  if (!(n > 0)) return -1;
  if (!Number.isInteger(actual) || actual < 0 || actual >= n) return atras ? n - 1 : 0;
  return (actual + (atras ? -1 : 1) + n) % n;
}
/** Hoja inferior en teléfono, panel lateral en pantalla ancha. */
export const modoHoja = (ancho) => (num(ancho) >= ANCHO_LATERAL ? 'lateral' : 'inferior');

const MESES = { es: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
/** 'AAAA-MM-DD' → «3 dic 2026» / «Dec 3, 2026» (vacío si no se entiende). */
export function fechaCorta(f, idioma = 'es') {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f || ''));
  if (!m) return '';
  const mes = +m[2], dia = +m[3];
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return '';
  return idioma === 'en' ? `${MESES.en[mes - 1]} ${dia}, ${m[1]}` : `${dia} ${MESES.es[mes - 1]} ${m[1]}`;
}

/** Lo que se anuncia al lector de pantalla por cada evento del juego. */
export function textoAnuncio(tipo, d = {}) {
  const c = String(d.ciudad || '').trim();
  if (tipo === 'llegar') return { es: `Llegaste a ${c}`, en: `You arrived at ${c}` };
  if (tipo === 'sello') return { es: `Sello nuevo: ${c}`, en: `New stamp: ${c}` };
  if (tipo === 'accesorio') { const a = ACCESORIOS.find((x) => x.id === d.id); return { es: `Desbloqueaste: ${a ? a.es : bonito(d.id)}`, en: `You unlocked: ${a ? a.en : bonito(d.id)}` }; }
  if (tipo === 'pasaporte') return { es: '¡Pasaporte completo! Sellaste las 20 paradas de la ruta.', en: 'Full passport! You stamped all 20 stops on the route.' };
  return { es: '', en: '' };
}

/* ====================================================================================================================
   2. EL DOM
   ==================================================================================================================== */

const CHIP = (i) => `<span class="cm-chip"><span aria-hidden="true">${i.emoji}</span> ${esc(u(i.es, i.en))}</span>`;
const estrellasHTML = (n, total = 3) => {
  const k = Math.max(0, Math.min(total, Math.floor(num(n))));
  return `<span class="cm-estr" role="img" aria-label="${esc(u(`${k} de ${total} estrellas`, `${k} of ${total} stars`))}">${'⭐'.repeat(k)}${'<span class="cm-estr-v">☆</span>'.repeat(total - k)}</span>`;
};
/** El bloque bilingüe: idioma que se aprende (grande) y nativo (chico, atenuado); si son iguales se dice una sola vez. */
const bilHTML = (o, cls = '') => {
  if (!o) return '';
  const a = Lt(o), b = Ln(o);
  if (!a && !b) return '';
  return `<span class="cm-l1 ${cls}" lang="${tgt()}">${esc(a || b)}</span>${a && b && a !== b ? `<span class="cm-l2" lang="${nat()}">${esc(b)}</span>` : ''}`;
};
/** Cómo se llama cada tipo de lugar natural en la postal (la clave es la del dato; sin acento, como viene). */
export const TIPO_LUGAR = {
  barranca: { es: 'Barranca', en: 'Ravine' }, cascada: { es: 'Cascada', en: 'Waterfall' }, playa: { es: 'Playa', en: 'Beach' }, bosque: { es: 'Bosque', en: 'Forest' },
  desierto: { es: 'Desierto', en: 'Desert' }, laguna: { es: 'Laguna', en: 'Lagoon' }, volcan: { es: 'Volcán', en: 'Volcano' }, cueva: { es: 'Cueva', en: 'Cave' },
  isla: { es: 'Isla', en: 'Island' }, rio: { es: 'Río', en: 'River' }, canon: { es: 'Cañón', en: 'Canyon' }, reserva: { es: 'Reserva natural', en: 'Nature reserve' },
  mirador: { es: 'Mirador', en: 'Viewpoint' }, formacion: { es: 'Formación de roca', en: 'Rock formation' }, manantial: { es: 'Manantial', en: 'Natural spring' },
  duna: { es: 'Duna', en: 'Sand dune' }, arrecife: { es: 'Arrecife', en: 'Reef' }, selva: { es: 'Selva', en: 'Jungle' }, sierra: { es: 'Sierra', en: 'Mountain range' },
  cenote: { es: 'Cenote', en: 'Cenote' }, termales: { es: 'Aguas termales', en: 'Hot springs' }, presa: { es: 'Presa', en: 'Dam and reservoir' }, lago: { es: 'Lago', en: 'Lake' },
  cerro: { es: 'Cerro', en: 'Hill' }, bahia: { es: 'Bahía', en: 'Bay' }, humedal: { es: 'Humedal', en: 'Wetland' },
};
/** El tipo de lugar en los dos idiomas (si no se conoce, el dato tal cual con la primera letra grande). */
export function nombreTipo(tipo) {
  const t = TIPO_LUGAR[tipo];
  if (t) return t;
  const b = bonito(tipo);
  return { es: b, en: b };
}
const ahoraMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const AVISO_MS = 6000, AVISO_EXTRA_ACCION_MS = 4000, AVISO_REANUDA_MS = 3000;   // un aviso dura 6 s; con botón, 10 s; si se pausa, al soltar quedan 3 s
const FOCO = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * @param contenedor  la raíz del juego (`.cm`): ahí dentro vive la escena; este módulo agrega el HUD, las hojas, la región viva y el fundido
 * @param o { juego, camino, mundo, mapa, S, escena: () => escenaActual, escenaEl, alMapa(bool), alLigero(bool), alViajar(id) → bool, hablar, confeti, sonido, guardar }
 * @returns { destruir, anunciar, avisar, abrirPostal, cerrarPostal, actualizar, entradaPantalla, hojaAbierta, abrirDestinos, abrirViaje, abrirAyuda, fijarEscena, alternarMapa, irCaminando, llegarEnCamion }
 */
export function montarUI(contenedor, o = {}) {
  const { juego, camino, mundo, mapa, S } = o;
  if (!contenedor || !juego || !S) throw new TypeError('montarUI: faltan contenedor, juego o estado');
  const doc = contenedor.ownerDocument || document;
  const win = doc.defaultView || window;
  const escena = typeof o.escena === 'function' ? o.escena : () => null;
  const hablar = typeof o.hablar === 'function' ? o.hablar : () => {};
  const decirSeguido = typeof o.decir === 'function' ? o.decir : null;      // dice y avisa cuando termina (para leer una historia larga frase por frase)
  const callarVoz = typeof o.callar === 'function' ? o.callar : () => {};
  const guardar = typeof o.guardar === 'function' ? o.guardar : () => {};
  const confeti = typeof o.confeti === 'function' ? o.confeti : () => {};
  const sonido = o.sonido && typeof o.sonido === 'object' ? o.sonido : {};
  const cam = () => (esObj(S.camino) ? S.camino : (S.camino = { v: 1, sellos: {}, pos: null, ligero: false, visto: false, intereses: [], viaje: null }));

  // --- datos: paradas por id, nombres de estado y puntos para calcular «desde dónde»
  const paradas = lista(camino && camino.paradas);
  const porId = new Map(paradas.map((p) => [p.id, p]));
  const estados = new Map(lista(mapa && mapa.estados).map((e) => [e.id, { es: (e.nombre && e.nombre.es) || bonito(e.id), en: (e.nombre && e.nombre.en) || (e.nombre && e.nombre.es) || bonito(e.id) }]));
  const enMundo = new Map(lista(mundo && mundo.paradas).map((p) => [p.id, p]));
  const puntos = paradas.map((p) => { const w = enMundo.get(p.id); return w ? { x: w.x, z: w.z, lon: p.lon, lat: p.lat } : null; }).filter(Boolean);
  const ciudadDe = (id) => { const p = porId.get(id); return (p && String(p.ciudad || '').trim()) || bonito(id); };
  const kmU = num(juego.kmPorUnidad, 19.8);
  const totalRuta = lista(camino && camino.ruta).length || 20;

  let destruido = false, hoja = null, opener = null, ultCerca = null, suprimido = null, ultHud = -Infinity, mapaActivo = false, sin3d = false, semillaN = (Date.now() / 1000) | 0;
  const temporizadores = new Set();
  const despues = (fn, ms) => { const t = setTimeout(() => { temporizadores.delete(t); if (!destruido) fn(); }, ms); temporizadores.add(t); return t; };
  const escuchas = [];
  const escuchar = (dest, tipo, fn, opc) => { if (!dest) return; dest.addEventListener(tipo, fn, opc); escuchas.push([dest, tipo, fn, opc]); };

  /* ---------------------------------------------------------------- armado del DOM */
  const hud = doc.createElement('div');
  hud.className = 'cm-hud';
  hud.innerHTML = `
    <div class="cm-top">
      <a class="cm-btn cm-icono cm-salir" href="#/regiones" aria-label="${esc(u('Salir del mapa', 'Leave the map'))}"><span aria-hidden="true">✕</span></a>
      <div class="cm-estado" role="group" aria-label="${esc(u('Tu avance', 'Your progress'))}">
        <span class="cm-cifras"><span class="cm-sellos" role="img"><span aria-hidden="true">🛂</span> <b data-r="sellos">0 / 0</b></span><span class="cm-estr-n"><span aria-hidden="true">⭐</span> <b data-r="estrellas">0</b></span></span>
        <span class="cm-lugar"><span aria-hidden="true">📍</span> <span data-r="lugar"></span></span>
      </div>
      <div class="cm-herr">
        <button type="button" class="cm-btn cm-icono" data-a="mapa" aria-pressed="false" aria-label="${esc(u('Ver todo el mapa', 'See the whole map'))}" title="${esc(u('Ver todo el mapa', 'See the whole map'))}"><span aria-hidden="true">🗺️</span><span class="cm-et" aria-hidden="true">${esc(u('Todo el mapa', 'Whole map'))}</span></button>
        <button type="button" class="cm-btn cm-icono" data-a="ligero" aria-pressed="false" aria-label="${esc(u('Modo ligero', 'Light mode'))}" title="${esc(u('Modo ligero (mapa plano, gasta menos batería)', 'Light mode (flat map, uses less battery)'))}"><span aria-hidden="true">🍃</span><span class="cm-et" aria-hidden="true">${esc(u('Modo ligero', 'Light mode'))}</span></button>
        <a class="cm-btn cm-icono" href="#/manejar" aria-label="${esc(u('Manejar un carro o una moto', 'Drive a car or a bike'))}" title="${esc(u('Manejar', 'Drive'))}"><span aria-hidden="true">🏎️</span><span class="cm-et" aria-hidden="true">${esc(u('Manejar', 'Drive'))}</span></a>
        <button type="button" class="cm-btn cm-icono" data-a="ayuda" aria-label="${esc(u('Cómo se juega', 'How to play'))}" title="${esc(u('Cómo se juega', 'How to play'))}"><span aria-hidden="true">❓</span></button>
      </div>
    </div>
    <div class="cm-rumbo" data-r="rumbo" hidden><span class="cm-rumbo-t" data-r="rumbo-t"></span><button type="button" class="cm-btn cm-icono cm-chico" data-a="cancelar" aria-label="${esc(u('Cancelar el rumbo', 'Cancel the route'))}"><span aria-hidden="true">✕</span></button></div>
    <div class="cm-aviso" data-r="aviso" hidden></div>
    <div class="cm-bajo">
      <button type="button" class="cm-btn cm-entrar" data-a="entrar" hidden></button>
      <div class="cm-veh" data-r="veh">
        <div class="cm-veh-sel" role="group" aria-label="${esc(u('Qué vas a manejar', 'What you will drive'))}" data-r="veh-sel">
          <button type="button" class="cm-btn cm-icono cm-sec" data-a="veh-carro" aria-pressed="true" aria-label="${esc(u('Carro', 'Car'))}" title="${esc(u('Carro', 'Car'))}"><span aria-hidden="true">🚗</span></button>
          <button type="button" class="cm-btn cm-icono cm-sec" data-a="veh-moto" aria-pressed="false" aria-label="${esc(u('Moto', 'Motorbike'))}" title="${esc(u('Moto', 'Motorbike'))}"><span aria-hidden="true">🏍️</span></button>
        </div>
        <button type="button" class="cm-btn cm-veh-btn" data-a="vehiculo"><span aria-hidden="true" data-r="veh-e">📍</span><span data-r="veh-t">${esc(u('Traer mi carro', 'Bring my car'))}</span></button>
        <button type="button" class="cm-btn cm-sec cm-trotar" data-a="trotar" aria-pressed="false"><span aria-hidden="true">🏃</span><span>${esc(u('Trotar', 'Jog'))}</span></button>
      </div>
      <div class="cm-joy" data-r="joy" aria-hidden="true"><div class="cm-joy-perilla" data-r="perilla"></div></div>
      <p class="cm-teclas" aria-hidden="true">${esc(u('Flechas o W A S D para caminar · Shift trota · F sube y baja', 'Arrow keys or W A S D to walk · Shift to jog · F to get in or out'))}</p>
      <div class="cm-acciones">
        <button type="button" class="cm-btn cm-primario" data-a="destinos"><span aria-hidden="true">🧭</span><span>${esc(u('Destinos', 'Destinations'))}</span></button>
        <button type="button" class="cm-btn cm-principal" data-a="siguiente"><span aria-hidden="true">➡️</span><span class="cm-sig-t"><span data-r="sig-t">${esc(u('Siguiente parada', 'Next stop'))}</span><small data-r="sig-n"></small></span></button>
      </div>
    </div>`;
  const hojas = doc.createElement('div');
  hojas.className = 'cm-hojas';
  const viva = doc.createElement('div');
  viva.className = 'solo-lector';
  viva.setAttribute('role', 'status');
  viva.setAttribute('aria-live', 'polite');
  viva.setAttribute('aria-atomic', 'true');
  const fundido = doc.createElement('div');
  fundido.className = 'cm-fundido';
  fundido.setAttribute('aria-hidden', 'true');
  contenedor.append(hud, hojas, viva, fundido);
  const r = (nombre) => hud.querySelector(`[data-r="${nombre}"]`);
  const R = { sellos: r('sellos'), estrellas: r('estrellas'), lugar: r('lugar'), rumbo: r('rumbo'), rumboT: r('rumbo-t'), aviso: r('aviso'), entrar: hud.querySelector('[data-a="entrar"]'),
    sigT: r('sig-t'), sigN: r('sig-n'), sig: hud.querySelector('[data-a="siguiente"]'), joy: r('joy'), perilla: r('perilla'), mapa: hud.querySelector('[data-a="mapa"]'), ligero: hud.querySelector('[data-a="ligero"]'),
    veh: r('veh'), vehSel: r('veh-sel'), vehBtn: hud.querySelector('[data-a="vehiculo"]'), vehE: r('veh-e'), vehT: r('veh-t'), selCarro: hud.querySelector('[data-a="veh-carro"]'), selMoto: hud.querySelector('[data-a="veh-moto"]'), trotar: hud.querySelector('[data-a="trotar"]') };
  const cache = {};
  const ponerTexto = (clave, el, texto) => { if (cache[clave] !== texto) { cache[clave] = texto; el.textContent = texto; } };

  /* ---------------------------------------------------------------- anuncios y avisos amables */
  function anunciar(texto) {
    if (destruido || !texto) return;
    viva.textContent = '';
    despues(() => { viva.textContent = String(texto); }, 40);
  }
  let tAviso = 0, avisoPausado = false;
  const programarAviso = (ms) => { clearTimeout(tAviso); tAviso = despues(() => { R.aviso.hidden = true; R.aviso._accion = null; }, ms); };
  /** Un globito amable arriba (no bloquea nada); `accion` = un botón opcional (con botón dura más: da tiempo de leer y de decidir). */
  function avisoAmable(texto, accion = null, ms = AVISO_MS) {
    R.aviso.innerHTML = `<span>${esc(texto)}</span>${accion ? `<button type="button" class="cm-btn cm-chico cm-sec" data-a="aviso-accion">${esc(accion.texto)}</button>` : ''}`;
    avisoPausado = false;
    R.aviso.hidden = false;
    R.aviso._accion = accion && accion.fn;
    programarAviso(accion ? ms + AVISO_EXTRA_ACCION_MS : ms);
    anunciar(texto);
  }
  // con el foco dentro o un dedo/ratón encima, el contador se detiene; al soltar vuelven unos segundos más
  const pausarAviso = () => { if (R.aviso.hidden) return; avisoPausado = true; clearTimeout(tAviso); };
  const reanudarAviso = () => { if (!avisoPausado || R.aviso.hidden || R.aviso.contains(doc.activeElement)) return; avisoPausado = false; programarAviso(AVISO_REANUDA_MS); };

  /* ---------------------------------------------------------------- joystick (solo en pantallas táctiles) y teclas */
  const abajo = new Set();
  let joy = { activo: false, id: null, x: 0, y: 0 }, radioJoy = 56;
  const tactil = !!(win.matchMedia && win.matchMedia('(pointer: coarse)').matches);
  hud.classList.toggle('cm-tactil', tactil);
  const centroJoy = () => { const b = R.joy.getBoundingClientRect(); radioJoy = Math.max(32, b.width / 2); return { cx: b.left + b.width / 2, cy: b.top + b.height / 2 }; };
  function moverJoy(e) {
    const { cx, cy } = centroJoy();
    const dx = e.clientX - cx, dy = e.clientY - cy, v = vectorJoystick(dx, dy, radioJoy), p = posicionPerilla(dx, dy, radioJoy * 0.78);
    joy.x = v.x; joy.y = v.y;
    R.perilla.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
  }
  escuchar(R.joy, 'pointerdown', (e) => {
    if (joy.activo || (e.pointerType === 'mouse' && e.button > 0)) return;
    joy = { activo: true, id: e.pointerId, x: 0, y: 0 };
    try { R.joy.setPointerCapture(e.pointerId); } catch { /* el puntero ya no existe */ }
    R.joy.classList.add('cm-joy-on'); R.perilla.classList.remove('cm-vuelve');
    moverJoy(e); e.preventDefault();
  });
  escuchar(R.joy, 'pointermove', (e) => { if (joy.activo && e.pointerId === joy.id) moverJoy(e); });
  const soltarJoy = (e) => {
    if (!joy.activo || (e && e.pointerId !== joy.id)) return;
    joy = { activo: false, id: null, x: 0, y: 0 };
    R.joy.classList.remove('cm-joy-on'); R.perilla.classList.add('cm-vuelve'); R.perilla.style.transform = 'translate(0,0)';
  };
  escuchar(R.joy, 'pointerup', soltarJoy);
  escuchar(R.joy, 'pointercancel', soltarJoy);
  escuchar(R.joy, 'lostpointercapture', soltarJoy);

  const escribiendo = (e) => { const el = e.target; return !!(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/i.test(el.tagName || ''))); };
  escuchar(win, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (mira) {
      if (e.key === 'Escape') { cerrarMirador(); e.preventDefault(); }
      else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && mira.V) { mira.V.girar(e.key === 'ArrowLeft' ? -15 : 15); e.preventDefault(); }
      return;
    }
    if (e.key === 'Escape') { if (hoja) { cerrarHoja(); e.preventDefault(); } else if (vistaPrevia) { cerrarVistaPrevia(); e.preventDefault(); } return; }
    const d = teclaDireccion(e);
    if (!d) {
      const a = teclaAccion(e);
      if (!a || escribiendo(e) || hoja) return;
      if (a === 'trotar') { shiftAbajo = true; aplicarTrote(); } else if (!e.repeat) { alternarVehiculo({ desdeTecla: true }); e.preventDefault(); }
      return;
    }
    if (escribiendo(e) || hoja) return;
    abajo.add(d);
    e.preventDefault(); // las flechas no desplazan la página
  });
  escuchar(win, 'keyup', (e) => { const d = teclaDireccion(e); if (d) abajo.delete(d); else if (teclaAccion(e) === 'trotar') { shiftAbajo = false; aplicarTrote(); } });
  escuchar(win, 'blur', () => { abajo.clear(); shiftAbajo = false; aplicarTrote(); });

  /* ---- vehículo y trote (SPEC §14.1): el juego decide; aquí solo se piden las cosas y se pone al día el botón ---- */
  let vehSel = (() => { const vh = typeof juego.vehiculos === 'function' ? juego.vehiculos() : null; return vh && (vh.en === 'moto' || (!vh.carro && vh.moto)) ? 'moto' : 'carro'; })();
  let trotaBoton = false, shiftAbajo = false, primeraVez = true, claveVeh = '';
  const modoDe = () => (juego.jugador && (juego.jugador.modo === 'carro' || juego.jugador.modo === 'moto') ? juego.jugador.modo : 'pie');
  /** Trota si la persona lo pidió (botón o Shift) y va a pie; solo se avisa al juego cuando cambia. */
  function aplicarTrote() {
    if (typeof juego.trotar !== 'function' || !juego.jugador) return;
    const quiere = (trotaBoton || shiftAbajo) && modoDe() === 'pie';
    if (!!juego.jugador.trota !== quiere) juego.trotar(quiere);
  }
  function elegirTipo(t) {
    if (t !== 'carro' && t !== 'moto') return;
    vehSel = t;
    actualizarVehiculo();
  }
  /** Subir si está a la mano, bajar si va manejando, traer si está lejos (con el botón). Con la tecla F, lejos no trae solo: avisa y ofrece traerlo. */
  function alternarVehiculo({ desdeTecla = false } = {}) {
    if (destruido || typeof juego.subir !== 'function') return;
    const modo = modoDe();
    if (modo !== 'pie') { if (!juego.bajar()) { const a = avisoVehiculo('sinBajar', modo); avisoAmable(u(a.es, a.en)); } return; }
    if (juego.puedeSubir(vehSel)) { juego.subir(vehSel); return; }  // el evento «subir» pone el aviso y el anuncio
    if (desdeTecla) { const a = avisoVehiculo('lejos', vehSel), t = estadoVehiculo({ tipo: vehSel }); avisoAmable(u(a.es, a.en), { texto: u(t.es, t.en), fn: () => traerVehiculo() }); return; }
    traerVehiculo();
  }
  function traerVehiculo() {
    if (destruido || modoDe() !== 'pie') return;
    if (!juego.traer(vehSel)) { const a = avisoVehiculo('sinLugar', vehSel); avisoAmable(u(a.es, a.en)); }
    actualizarVehiculo();
  }
  /** El botón del vehículo, el selector y «Trotar» según dónde va la persona. Solo toca el DOM cuando algo cambió. */
  function actualizarVehiculo() {
    if (!R.vehBtn) return;
    const modo = modoDe(), cerca = modo === 'pie' && typeof juego.puedeSubir === 'function' && juego.puedeSubir(vehSel);
    const clave = `${modo}|${vehSel}|${cerca ? 1 : 0}|${trotaBoton ? 1 : 0}|${nat()}`;
    if (clave === claveVeh) return;
    claveVeh = clave;
    const e = estadoVehiculo({ modo, tipo: vehSel, cerca }), txt = u(e.es, e.en);
    R.vehE.textContent = e.emoji; R.vehT.textContent = txt;
    R.vehBtn.dataset.accion = e.accion;
    R.vehBtn.setAttribute('aria-label', txt);
    R.selCarro.setAttribute('aria-pressed', String(vehSel === 'carro')); R.selMoto.setAttribute('aria-pressed', String(vehSel === 'moto'));
    R.vehSel.hidden = modo !== 'pie';              // manejando no se cambia de vehículo: se baja primero
    R.trotar.hidden = modo !== 'pie';              // en vehículo no hay trote
    R.trotar.setAttribute('aria-pressed', String(trotaBoton));
  }

  /** Entrada de PANTALLA (x derecha, y abajo, −1..1): el joystick si hay dedo; si no, las teclas. Con una hoja abierta no se camina. */
  const ent = { x: 0, y: 0 };   // se reescribe en cada cuadro (el bucle no reserva memoria)
  function entradaPantalla() {
    if (hoja) { ent.x = 0; ent.y = 0; return ent; }
    if (joy.activo && (joy.x || joy.y)) { ent.x = joy.x; ent.y = joy.y; return ent; }
    return vectorTeclas(abajo, ent);
  }
  const hojaAbierta = () => !!hoja;

  /* ---------------------------------------------------------------- hojas (postal, destinos, viaje, ayuda) */
  let nHoja = 0;
  const hojaLateral = () => modoHoja(contenedor.getBoundingClientRect().width) === 'lateral';
  const inertar = (si) => {
    for (const el of [hud, o.escenaEl].filter(Boolean)) { try { el.inert = !!si; } catch { /* sin inert */ } if (si) el.setAttribute('aria-hidden', 'true'); else el.removeAttribute('aria-hidden'); }
  };
  function reservarEscena() {
    const e = escena();
    if (!e || typeof e.reservar !== 'function') return;
    if (!hoja) return e.reservar({});
    const b = hoja.el.getBoundingClientRect(), c = contenedor.getBoundingClientRect();
    if (hoja.vistaPrevia) return e.reservar({});
    if (hojaLateral()) e.reservar({ der: Math.max(0, Math.round(c.right - b.left)) });
    else {
      // si la hoja deja menos de ~200 px de mapa (destinos, viaje), el monito no se arrima bajo el encabezado: se queda donde está, tapado por la hoja
      const abajo = Math.max(0, Math.round(c.bottom - b.top));
      e.reservar(c.height - abajo < 200 ? {} : { abajo });
    }
  }
  /*
   * «Atrás» del teléfono (Android, y el botón atrás del navegador) cierra la hoja en vez de salir del mapa. Al abrir una hoja se agrega
   * un paso al historial con la MISMA dirección (no cambia la ruta, así que la app no se vuelve a pintar); «atrás» lo quita y cierra la hoja.
   * Si la hoja se cierra de otra forma (✕, Esc, deslizar), ese paso se quita con history.back() y su aviso se ignora.
   */
  const MARCA_ATRAS = 'cmHoja';
  let enHistoria = false, ignorarPop = 0;
  const conMarca = () => { try { const st = win.history && win.history.state; return !!(st && st[MARCA_ATRAS]); } catch { return false; } };
  function marcarHistoria() {
    if (enHistoria || !win.history || typeof win.history.pushState !== 'function') return;
    try { const st = win.history.state; win.history.pushState({ ...(st && typeof st === 'object' ? st : {}), [MARCA_ATRAS]: true }, ''); enHistoria = true; } catch { /* sin historial: el ✕ y Esc siguen cerrando */ }
  }
  function soltarHistoria() {
    if (!enHistoria) return;
    enHistoria = false;
    if (!conMarca()) return; // ya se navegó a otra parte: ese paso no se toca
    try { ignorarPop++; win.history.back(); } catch { ignorarPop = Math.max(0, ignorarPop - 1); }
  }
  escuchar(win, 'popstate', () => {
    if (ignorarPop > 0) { ignorarPop--; return; }
    if (mira && mira.historia) { mira.historia = false; cerrarMirador({ desdeAtras: true }); return; } // «atrás» cierra primero la vista 360
    if (!enHistoria) return;
    enHistoria = false;
    if (hoja) cerrarHoja({ desdeAtras: true });
  });

  /*
   * Deslizar la hoja hacia abajo (desde el agarre o el encabezado) la cierra, como en el teléfono. La hoja sigue al dedo 1:1; hacia arriba
   * cede poco (resiste). Al soltar: si bajó más de un cuarto de su alto (máximo 120 px) o se soltó con impulso, se cierra; si no, vuelve.
   * En pantallas anchas la hoja va de lado y no se desliza.
   */
  function arrastreHoja(el) {
    let a = null;
    const fin = (e, cancelado) => {
      if (!a || e.pointerId !== a.id) return;
      const { dy, v } = a; a = null;
      if (!hoja || hoja.el !== el) return;
      const alto = el.getBoundingClientRect().height || 1;
      if (!cancelado && (dy > Math.min(120, alto * 0.25) || (v > 0.5 && dy > 12))) { cerrarHoja({ deslizada: true }); return; }
      el.style.transition = reducirMovimiento() ? 'none' : 'transform 200ms var(--cm-drawer)';
      el.style.transform = '';
    };
    const bajar = (e) => {
      if (a || hojaLateral() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.target && e.target.closest && e.target.closest('button, a, input, select, textarea')) return; // el ✕ sigue siendo un botón
      a = { id: e.pointerId, y0: e.clientY, dy: 0, v: 0, yy: e.clientY, ty: e.timeStamp };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura: igual sigue */ }
      el.style.transition = 'none';
    };
    const mover = (e) => {
      if (!a || e.pointerId !== a.id) return;
      const crudo = e.clientY - a.y0;
      a.dy = crudo >= 0 ? crudo : -Math.min(16, Math.sqrt(-crudo) * 1.6);
      const dt = e.timeStamp - a.ty;
      if (dt > 0) { a.v = a.v * 0.4 + ((e.clientY - a.yy) / dt) * 0.6; a.yy = e.clientY; a.ty = e.timeStamp; }
      el.style.transform = `translateY(${a.dy.toFixed(1)}px)`;
      e.preventDefault();
    };
    for (const z of [el.querySelector('.cm-agarre'), el.querySelector('.cm-hoja-cab')]) {
      if (!z) continue;
      z.addEventListener('pointerdown', bajar);
      z.addEventListener('pointermove', mover);
      z.addEventListener('pointerup', (e) => fin(e, false));
      z.addEventListener('pointercancel', (e) => fin(e, true));
      z.addEventListener('lostpointercapture', (e) => fin(e, false));
    }
  }

  /** Abre una hoja con rol de diálogo: título, cuerpo, foco atrapado, Esc, foco devuelto. Reemplaza a la que hubiera. */
  function abrirHoja({ tipo, titulo, cuerpo, clase = '', alCerrar = null }) {
    if (destruido) return null;
    const previa = hoja;
    if (previa) { previa.el.remove(); previa.ro && previa.ro.disconnect(); hoja = null; if (previa.alCerrar) try { previa.alCerrar(true); } catch { /* ya no hay nada que cerrar */ } }
    else opener = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : null;
    const id = `cm-t-${++nHoja}`;
    const el = doc.createElement('section');
    el.className = `cm-hoja cm-hoja-${tipo} ${clase}`.trim();
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', id);
    el.innerHTML = `<div class="cm-agarre" aria-hidden="true"></div>
      <header class="cm-hoja-cab"><h2 id="${id}" tabindex="-1">${titulo}</h2><button type="button" class="cm-btn cm-icono" data-a="cerrar" aria-label="${esc(u('Cerrar', 'Close'))}"><span aria-hidden="true">✕</span></button></header>
      <div class="cm-hoja-cuerpo"></div>`;
    el.querySelector('.cm-hoja-cuerpo').innerHTML = cuerpo;
    hojas.appendChild(el);
    hoja = { el, tipo, alCerrar, cerrando: false, ro: null, vistaPrevia: false };
    inertar(true);
    if (typeof win.ResizeObserver === 'function') { hoja.ro = new win.ResizeObserver(() => reservarEscena()); hoja.ro.observe(el); }
    reservarEscena();
    abajo.clear(); joy = { activo: false, id: null, x: 0, y: 0 };
    el.addEventListener('keydown', trampaFoco);
    arrastreHoja(el);
    marcarHistoria();
    const t = el.querySelector(`#${id}`);
    despues(() => { if (hoja && hoja.el === el) enfocarEl(t); }, 0);
    return el;
  }
  /** Desplaza el cuerpo de la hoja lo justo para que se vea el final de `el` (como `scrollIntoView({block:'nearest'})`, pero solo dentro de la hoja). */
  function verEnHoja(cuerpo, el) {
    if (!cuerpo || !el) return;
    const c = cuerpo.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!c.height || !r.height) return;
    // si cabe entera, se ve completa; si es más alta que la hoja, se ve desde su principio (el botón de abajo va pegado, ver .cm-retro en camino.css)
    if (r.height > c.height - 24) cuerpo.scrollTop += r.top - c.top - 8;
    else if (r.bottom > c.bottom - 12) cuerpo.scrollTop += r.bottom - c.bottom + 12;
    else if (r.top < c.top) cuerpo.scrollTop -= c.top - r.top + 4;
  }
  function enfocarEl(el) { try { el && el.focus({ preventScroll: true }); } catch { /* sin foco */ } }
  /** El foco no se escapa de la hoja: Tab y Mayús+Tab dan la vuelta. */
  function trampaFoco(e) {
    if (e.key !== 'Tab' || !hoja) return;
    const f = [...hoja.el.querySelectorAll(FOCO)].filter((x) => x.offsetParent !== null || x === doc.activeElement);
    if (!f.length) { e.preventDefault(); enfocarEl(hoja.el); return; }
    const i = f.indexOf(doc.activeElement), k = cicloEnfoque(f.length, i, e.shiftKey);
    if (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); enfocarEl(f[k]); }
  }
  function cerrarHoja({ devolverFoco = true, deslizada = false, desdeAtras = false } = {}) {
    if (!hoja || hoja.cerrando) return;
    const h = hoja;
    h.cerrando = true;
    hoja = null;
    h.ro && h.ro.disconnect();
    inertar(false);
    if (!desdeAtras) soltarHistoria();
    const quitar = () => h.el.remove();
    if (reducirMovimiento()) quitar();
    else if (deslizada) { // sigue desde donde la dejó el dedo, hacia abajo, sin volver a empezar
      h.el.style.transition = 'transform 180ms var(--cm-ease), opacity 180ms var(--cm-ease)';
      h.el.style.transform = 'translateY(100%)'; h.el.style.opacity = '0';
      despues(quitar, 190);
    } else { h.el.classList.add('cm-sale'); despues(quitar, 190); }
    if (h.alCerrar) { try { h.alCerrar(false); } catch { /* sin más */ } }
    const e = escena();
    if (e && typeof e.reservar === 'function') e.reservar({});
    if (devolverFoco) {
      const donde = opener && opener.isConnected && contenedor.contains(opener) && opener.offsetParent !== null && !opener.hidden ? opener : R.sig;
      despues(() => enfocarEl(donde), 0);
    }
    opener = null;
  }

  /* ---------------------------------------------------------------- tarjetas con voz */
  const botonVoz = (texto, idioma, etiqueta = '') => `<button type="button" class="cm-btn cm-voz" data-a="voz" data-texto="${esc(texto)}" data-idioma="${esc(idioma)}" aria-label="${esc(u('Escuchar', 'Listen') + (etiqueta ? `: ${etiqueta}` : ''))}"><span aria-hidden="true">🔊</span></button>`;
  const decir = (texto, idioma, quien = 'granma') => { if (texto) hablar(String(texto), idioma === 'en' ? 'en' : 'es', quien); };

  /* ================================================================= POSTAL DE UNA PARADA */
  let P = null; // { id, parada, vista:'lista'|'mision', mision, fase, sesion, preguntas, retro, selloNuevo, accesoriosNuevos }
  const idiomaAprende = () => (tgt() === 'es' ? 'es' : 'en');

  function cabeceraPostal(p) {
    const ms = juego.misiones(p.id), sellos = juego.sellos(), s = sellos[p.id];
    const interes = interesesDe(p).map(CHIP).join('');
    const estado = estados.get(p.estado);
    return `<div class="cm-postal-cab">
      <div class="cm-pdatos">
        <p class="cm-sub">${p.nivel === 'ruta' ? esc(u(`Parada de la ruta · ${esc(estado ? estado.es : '')}`, `Route stop · ${esc(estado ? estado.en : '')}`)) : esc(u(`${estado ? estado.es : ''}`, `${estado ? estado.en : ''}`))}</p>
        <div class="cm-chips">${interes}</div>
        <p class="cm-progreso">${ms.sello ? `<span class="cm-sello-mini"><span aria-hidden="true">✓</span> ${esc(u('Sello', 'Stamp'))}${s && s.fecha ? ` · ${esc(fechaCorta(s.fecha, nat()))}` : ''}</span>` : `<span class="muted">${esc(u('3 misiones = 1 sello', '3 missions = 1 stamp'))}</span>`} ${estrellasHTML(ms.estrellas)}</p>
      </div>
    </div>`;
  }
  function granmaGloboHTML(p) {
    return `<div class="cm-granma">
      <span class="cm-granma-pj">${pj('granma', 'contenta', { ancho: 64 })}</span>
      <div class="cm-globo"><span class="cm-quien">Granma</span>
        <p class="cm-intro cm-clamp" data-r="intro">${bilHTML(p.intro)}</p>
        <button type="button" class="cm-btn cm-sec cm-mas" data-a="mas" aria-expanded="false" hidden>${esc(u('Leer más', 'Read more'))}</button>
        ${p.dato ? `<p class="cm-dato"><span aria-hidden="true">💡</span> ${bilHTML(p.dato)}</p>` : ''}
        <button type="button" class="cm-btn cm-sec cm-escuchar" data-a="intro"><span aria-hidden="true">🔊</span> ${esc(u('Escuchar a Granma', 'Listen to Granma'))}</button>
      </div></div>`;
  }
  function selloGrandeHTML(p, s) {
    const nueva = P && P.selloNuevo;
    return `<div class="cm-sello-caja ${nueva ? 'cm-estampa' : ''}" role="group" aria-label="${esc(u(`Sello de ${ciudadDe(p.id)}`, `Stamp of ${ciudadDe(p.id)}`))}">
      <div class="cm-sello" aria-hidden="true"><span class="cm-sello-arco">${esc(u('PASAPORTE', 'PASSPORT'))}</span><b>${esc(ciudadDe(p.id))}</b><span class="cm-sello-f">${esc(fechaCorta(s && s.fecha, nat()))}</span><span class="cm-sello-e">${'★'.repeat(Math.max(0, Math.min(3, (s && s.estrellas) || 0)))}</span></div>
      <p class="cm-sello-t"><b>${esc(u('¡Sello nuevo!', 'New stamp!'))}</b> ${esc(u('Ya conoces este lugar, mijo.', 'You know this place now, mijo.'))}</p></div>`;
  }
  function accesoriosNuevosHTML() {
    if (!P || !P.accesoriosNuevos.length) return '';
    return P.accesoriosNuevos.map((id) => { const a = ACCESORIOS.find((x) => x.id === id); return `<p class="cm-logro"><span aria-hidden="true">🎁</span> <b>${esc(u('Desbloqueaste', 'You unlocked'))}:</b> ${esc(a ? u(a.es, a.en) : bonito(id))}</p>`; }).join('');
  }
  function listaMisionesHTML(p) {
    const ms = juego.misiones(p.id);
    return `<ul class="cm-misiones">${MISIONES.map((m) => {
      const i = MISION_INFO[m], hecha = ms[m], perfecta = ms.perfectas && ms.perfectas[m];
      return `<li><button type="button" class="cm-mision ${hecha ? 'cm-hecha' : ''}" data-a="mision" data-m="${m}">
        <span class="cm-mision-e" aria-hidden="true">${i.emoji}</span>
        <span class="cm-mision-t"><b>${esc(u(i.es, i.en))}</b><small>${esc(u(i.sub.es, i.sub.en))}</small></span>
        <span class="cm-mision-s">${hecha ? `<span aria-hidden="true">${perfecta ? '⭐' : '✓'}</span><span class="solo-lector">${esc(perfecta ? u('Hecha, sin errores', 'Done, no mistakes') : u('Hecha', 'Done'))}</span>` : `<span aria-hidden="true">›</span><span class="solo-lector">${esc(u('Por hacer', 'To do'))}</span>`}</span>
      </button></li>`;
    }).join('')}</ul>`;
  }
  function enlacesPostal(p) {
    const rec = recetaDe(p), lec = leccionesDe(p);
    if (!rec && !lec.length) return '';
    return `<div class="cm-enlaces">
      ${rec ? `<a class="cm-btn cm-sec" href="${esc(rec.href)}"><span aria-hidden="true">👩‍🍳</span> ${esc(u('Cocinar con Granma', 'Cook with Granma'))}</a>` : ''}
      ${lec.map((l, i) => `<a class="cm-btn cm-sec" href="${esc(l.href)}"><span aria-hidden="true">📖</span> ${esc(lec.length > 1 ? u(`Lo que Granma contó aquí (${i + 1})`, `What Granma told here (${i + 1})`) : u('Lo que Granma contó aquí', 'What Granma told here'))}</a>`).join('')}</div>`;
  }
  function htmlLista(p) {
    const s = juego.sellos()[p.id];
    return `${cabeceraPostal(p)}
      ${s ? selloGrandeHTML(p, s) : ''}${accesoriosNuevosHTML()}
      ${granmaGloboHTML(p)}
      ${miradorHTML(p)}
      <h3 class="cm-h3">${esc(u('Tus 3 misiones', 'Your 3 missions'))}</h3>
      ${listaMisionesHTML(p)}
      ${enlacesPostal(p)}`;
  }

  /* --- tarjetas de aprendizaje de una misión --- */
  function tarjetasMision(p, m) {
    if (m === 'comer') {
      return lista(p.comer).map((c) => `<li class="cm-ficha">
        <span class="cm-ficha-e" aria-hidden="true">${esc(c.emoji || '🍽️')}</span>
        <div class="cm-ficha-t"><button type="button" class="cm-palabra" data-a="voz" data-texto="${esc(Lt(c.nombre))}" data-idioma="${idiomaAprende()}" aria-label="${esc(u('Escuchar', 'Listen'))}: ${esc(Lt(c.nombre))}">${bilHTML(c.nombre, 'cm-grande')}<span class="cm-oir" aria-hidden="true">🔊</span></button>
          <p>${bilHTML(c.que)}</p>
          ${recetaDe({ comer: [c], region: p.region }) ? `<a class="cm-enlace" href="${esc(recetaDe({ comer: [c], region: p.region }).href)}">${esc(u('Cocinar esta receta', 'Cook this recipe'))} →</a>` : ''}</div></li>`).join('');
    }
    if (m === 'palabras') {
      const alc = { local: { es: 'Solo de aquí', en: 'Only from here' }, regional: { es: 'De la región', en: 'From the region' }, nacional: { es: 'Se oye en todo México', en: 'Heard all over Mexico' } };
      return lista(p.palabras).map((w) => `<li class="cm-ficha">
        <span class="cm-ficha-e" aria-hidden="true">💬</span>
        <div class="cm-ficha-t"><button type="button" class="cm-palabra" data-a="voz" data-texto="${esc(w.frase)}" data-idioma="es" aria-label="${esc(u('Escuchar', 'Listen'))}: ${esc(w.frase)}"><span class="cm-l1 cm-grande" lang="es">${esc(w.frase)}</span><span class="cm-oir" aria-hidden="true">🔊</span></button>
          ${w.alcance && alc[w.alcance] ? `<span class="cm-chip cm-chip-q">${esc(u(alc[w.alcance].es, alc[w.alcance].en))}</span>` : ''}
          <p>${bilHTML(w.sig)}</p>
          ${w.uso ? `<p class="cm-uso">${bilHTML(w.uso)}</p>` : ''}
          ${w.ejemplo ? `<button type="button" class="cm-palabra cm-ejemplo" data-a="voz" data-texto="${esc(Lt(w.ejemplo))}" data-idioma="${idiomaAprende()}" aria-label="${esc(u('Escuchar el ejemplo', 'Listen to the example'))}">“${bilHTML(w.ejemplo)}”<span class="cm-oir" aria-hidden="true">🔊</span></button>` : ''}</div></li>`).join('');
    }
    // «a ~120 km al noreste de Durango»: km en línea recta desde la ciudad de la parada hasta el lugar (coordenada confirmada en Google)
    const chipKm = (par, l) => {
      if (!Number.isFinite(l.lat) || !Number.isFinite(l.lon) || !Number.isFinite(par.lat) || !Number.isFinite(par.lon)) return '';
      const t = textoCerca(distanciaKm(par, l), rumboEntre(par, l)); if (!t) return '';
      const aqui = t.es === 'aquí mismo', c = ciudadDe(par.id);
      return `<p class="cm-km"><span class="cm-chip cm-chip-q" title="${esc(u('Km en línea recta', 'Straight-line km'))}"><span aria-hidden="true">📍</span> ${esc(u(t.es, t.en))}${aqui ? '' : ` ${esc(u('de', 'of'))} ${esc(c)}`}</span></p>`;
    };
    return lista(p.visitar).map((l) => `<li class="cm-ficha">
      <span class="cm-ficha-e" aria-hidden="true">${esc(l.emoji || '🏞️')}</span>
      <div class="cm-ficha-t"><button type="button" class="cm-palabra" data-a="voz" data-texto="${esc(Lt(l.nombre))}" data-idioma="${idiomaAprende()}" aria-label="${esc(u('Escuchar', 'Listen'))}: ${esc(Lt(l.nombre))}">${bilHTML(l.nombre, 'cm-grande')}<span class="cm-oir" aria-hidden="true">🔊</span></button>
        ${l.tipo ? `<span class="cm-chip cm-chip-q">${esc(u(nombreTipo(l.tipo).es, nombreTipo(l.tipo).en))}</span>` : ''}${l.entrada === true ? ` <span class="cm-chip cm-chip-q cm-chip-entrada"><span aria-hidden="true">🎟️</span> ${esc(u('Con entrada (se paga)', 'Entrance fee'))}</span>` : ''}
        ${chipKm(p, l)}
        <p>${bilHTML(l.desc)}</p></div></li>`).join('');
  }
  function htmlConocer(p, m) {
    const i = infoDe(m), n = P.preguntas.length;
    return `<button type="button" class="cm-volver" data-a="volver">← ${esc(u('Tus misiones', 'Your missions'))}</button>
      <h3 class="cm-h3"><span aria-hidden="true">${i.emoji}</span> ${esc(u(i.es, i.en))}</h3>
      <p class="muted">${esc(u('Toca una tarjeta para escucharla. Luego vienen las preguntas.', 'Tap a card to hear it. Then come the questions.'))}</p>
      <ul class="cm-fichas">${tarjetasMision(p, m)}</ul>
      <button type="button" class="cm-btn cm-principal cm-ancho" data-a="empezar">${n ? esc(u(`Empezar las preguntas (${n})`, `Start the questions (${n})`)) : esc(u('¡Listo, ya lo vi!', 'Done, I saw it all!'))}</button>`;
  }

  /* --- una pregunta --- */
  function htmlPregunta(p, m) {
    const S0 = P.sesion, q = S0.actual();
    if (!q) return '';
    const i = infoDe(m), n = S0.total, k = Math.min(S0.indice + 1, n);
    const errados = new Set(S0.erradas());
    const opciones = q.opciones.map((op) => {
      const mal = errados.has(op.id);
      return `<li><button type="button" class="cm-opcion ${mal ? 'cm-mal' : ''}" data-a="opcion" data-id="${esc(op.id)}" ${mal ? 'disabled aria-disabled="true"' : ''}>${op.emoji ? `<span class="cm-op-e" aria-hidden="true">${esc(op.emoji)}</span>` : ''}<span lang="${tgt()}">${esc(Lt(op.texto))}</span>${mal ? `<span class="solo-lector"> — ${esc(u('no es', 'not it'))}</span>` : ''}</button></li>`;
    }).join('');
    const voz = hablaVisibleAntes(q) ? botonVoz(q.habla.texto, q.habla.idioma || 'es', q.habla.texto) : '';
    const est = S0.aciertosALaPrimera;
    return `<p class="cm-prog" role="img" aria-label="${esc(u(`Pregunta ${k} de ${n}, ${est} ${est === 1 ? 'estrella' : 'estrellas'}`, `Question ${k} of ${n}, ${est} ${est === 1 ? 'star' : 'stars'}`))}"><span aria-hidden="true">${i.emoji} ${k} / ${n}</span> <span class="cm-estr-n" aria-hidden="true"><span>⭐</span> ${est}</span></p>
      <div class="cm-pregunta"><p class="cm-enun">${bilHTML(q.enunciado)}</p>${voz}</div>
      <ul class="cm-opciones">${opciones}</ul>
      <div class="cm-retro" data-r="retro" role="status" aria-live="polite">${P.retro || ''}</div>`;
  }
  function retroCorrecta(q, aLaPrimera) {
    return `<div class="cm-ok"><p><span aria-hidden="true">⭐</span> <b>${esc(aLaPrimera ? u('¡Muy bien, mijo!', 'Very good, mijo!') : u('¡Eso es! A la próxima sale a la primera.', 'That\'s it! Next time you\'ll get it first try.'))}</b></p>
      <p class="cm-expl">${bilHTML(q.explicacion)}</p></div>`;
  }
  const retroError = () => `<p class="cm-casi">${esc(u('Casi, mijo. Prueba otra vez, sin prisa.', 'Almost, mijo. Try again, no rush.'))}</p>`;

  function htmlFinMision(p, m) {
    const i = infoDe(m), S0 = P.sesion;
    const perfecta = S0.total > 0 && S0.perfecta;
    if (m === 'reto') {
      const pr = typeof juego.progresoRetos === 'function' ? juego.progresoRetos() : { hechos: 0, total: 0 };
      return `<div class="cm-fin">
      <p class="cm-fin-e" aria-hidden="true">${perfecta ? '🌟' : '👀'}</p>
      <h3 class="cm-h3">${esc(u('¡Reto cumplido!', 'Challenge complete!'))}</h3>
      <p>${esc(u(i.es, i.en))} · ⭐ ${S0.aciertosALaPrimera} / ${S0.total}</p>
      <p class="muted">${esc(u(`Llevas ${pr.hechos} de ${pr.total} monumentos. ${perfecta ? 'Sin ningún error, mijo.' : 'Se aprende repitiendo: puedes jugarlo otra vez.'}`, `You have done ${pr.hechos} of ${pr.total} monuments. ${perfecta ? 'Not one mistake, mijo.' : 'We learn by repeating: you can play it again.'}`))}</p>
      <button type="button" class="cm-btn cm-principal cm-ancho" data-a="volver">${esc(u('Seguir', 'Keep going'))}</button></div>`;
    }
    return `<div class="cm-fin">
      <p class="cm-fin-e" aria-hidden="true">${perfecta ? '🌟' : '🎉'}</p>
      <h3 class="cm-h3">${esc(u('¡Misión cumplida!', 'Mission complete!'))}</h3>
      <p>${esc(u(i.es, i.en))}${S0.total ? ` · ⭐ ${S0.aciertosALaPrimera} / ${S0.total}` : ''}</p>
      <p class="muted">${esc(perfecta ? u('Sin ningún error. ¡Qué bárbara, Granma está orgullosa!', 'Not one mistake. Granma is so proud!') : u('Se aprende repitiendo. Puedes jugarla otra vez cuando quieras.', 'We learn by repeating. You can play it again any time.'))}</p>
      <button type="button" class="cm-btn cm-principal cm-ancho" data-a="volver">${esc(u('Seguir', 'Keep going'))}</button></div>`;
  }

  function pintarPostal() {
    if (!P || !hoja || hoja.tipo !== 'postal') return;
    const p = P.parada, cuerpo = hoja.el.querySelector('.cm-hoja-cuerpo');
    let html;
    if (P.vista === 'lista') html = htmlLista(p);
    else if (P.fase === 'conocer') html = htmlConocer(p, P.mision);
    else if (P.fase === 'preguntas') html = htmlPregunta(p, P.mision);
    else html = htmlFinMision(p, P.mision);
    cuerpo.innerHTML = html;
    cuerpo.scrollTop = 0;
    // en teléfono la intro se recorta a unas líneas: el botón «Leer más» solo aparece si de verdad hay más que leer
    const intro = cuerpo.querySelector('[data-r="intro"]'), mas = cuerpo.querySelector('[data-a="mas"]');
    if (intro && mas && intro.scrollHeight > intro.clientHeight + 2) mas.hidden = false;
    // al cambiar de pantalla dentro de la hoja el foco va al título de la sección (o al primer botón), no se pierde en el aire
    const t = cuerpo.querySelector('h3, .cm-volver, .cm-prog');
    if (t) { t.setAttribute('tabindex', '-1'); enfocarEl(t); }
  }

  function abrirPostal(id) {
    if (destruido || !porId.has(id)) return false;
    if (hoja && hoja.tipo === 'postal' && P && P.id === id) return true;
    const p = porId.get(id);
    const e = escena();
    if (e && typeof e.entrar === 'function') e.entrar(id);
    P = { id, parada: p, vista: 'lista', mision: null, fase: 'conocer', sesion: null, preguntas: [], retro: '', selloNuevo: false, accesoriosNuevos: [] };
    const titulo = `<span aria-hidden="true">${p.nivel === 'ruta' ? '📍' : '🧭'}</span> ${esc(ciudadDe(id))}`;
    const el = abrirHoja({ tipo: 'postal', titulo, cuerpo: '', alCerrar: (reemplazada) => {
      if (mira) cerrarMirador();
      P = null;
      const e2 = escena();
      if (!reemplazada) { if (e2 && typeof e2.salir === 'function') e2.salir(); if (juego.cerca() === id) suprimido = id; }
    } });
    if (!el) return false;
    ultCerca = juego.cerca();
    pintarPostal();
    anunciar(u(`Llegaste a ${ciudadDe(id)}`, `You arrived at ${ciudadDe(id)}`));
    return true;
  }
  function cerrarPostal() { if (hoja && hoja.tipo === 'postal') cerrarHoja(); }

  /* --- la vista 360 «Mirar alrededor» (ilustración dibujada con código; solo con el mapa 3D) --- */
  const EMOJI_ESCENA = { barranca: '🏞️', cascada: '💧', playa: '🏖️', mirador: '🔭', lugar: '👀' };
  // lugares de la vista 360 que además se pueden caminar en 3D (su propia vista): la Barranca de Huentitán → #/barranca
  const RECORRIDOS_3D = { 'barranca-de-huentitan': '#/barranca' };
  let mira = null;
  const hay360 = () => { const e = escena(); return !!(e && e.tipo === '3d' && e.renderer && typeof e.pausar === 'function'); };
  const retoDe = (id) => { try { return typeof juego.reto === 'function' ? juego.reto(id) : { hay: false }; } catch { return { hay: false }; } };
  /** El botón del reto de la vista 360 (solo si la parada tiene reto): dice si ya se hizo. */
  function botonReto(p, clase = 'cm-sec') {
    const r = retoDe(p.id);
    if (!r.hay) return '';
    const marca = r.hecho ? `<span aria-hidden="true"> ${r.perfecto ? '⭐' : '✓'}</span><span class="solo-lector">${esc(r.perfecto ? u(' (hecho, sin errores)', ' (done, no mistakes)') : u(' (hecho)', ' (done)'))}</span>` : '';
    return `<button type="button" class="cm-btn ${clase}" data-a="mira-reto"><span aria-hidden="true">${RETO_INFO.emoji}</span> ${esc(u('Reto: 2 preguntas', 'Challenge: 2 questions'))}${marca}</button>`;
  }
  function miradorHTML(p) {
    const puntosV = lista(p.mirador && p.mirador.puntos), cerca = cercanos(p, paradas, 3);
    const con360 = hay360();
    if (!con360 && !cerca.length) return '';
    return `<section class="cm-mirar" aria-label="${esc(u('Mirar alrededor y lo que hay cerca', 'Look around and what is nearby'))}">
      ${con360 ? `<div class="cm-mirar-acc"><button type="button" class="cm-btn cm-primario" data-a="mirar"><span aria-hidden="true">👀</span> ${esc(u('Mirar alrededor (360°)', 'Look around (360°)'))}</button>
        ${puntosV.map((q) => `<button type="button" class="cm-btn cm-sec" data-a="mirar" data-id="${esc(q.id)}"><span aria-hidden="true">${EMOJI_ESCENA[q.escena] || '🧭'}</span> ${esc(u(q.nombre.es, q.nombre.en))}</button>`).join('')}
        ${botonReto(p)}</div>` : ''}
      ${cerca.length ? `<p class="cm-cerca-t"><b>${esc(u('Cerca de aquí', 'Nearby'))}</b> <span class="muted">${esc(u('(km en línea recta)', '(km as the crow flies)'))}</span></p>
        <ul class="cm-cerca">${cerca.map((c) => { const t = textoCerca(c.km, c.rumbo); return `<li><b>${esc(ciudadDe(c.p.id))}</b> <span>${esc(t ? u(t.es, t.en) : '')}</span></li>`; }).join('')}</ul>` : ''}
    </section>`;
  }
  const conMarcaMira = () => { try { const st = win.history && win.history.state; return !!(st && st.cmMira); } catch { return false; } };
  function trampaMira(e) {
    if (e.key !== 'Tab' || !mira) return;
    const f = [...mira.raiz.querySelectorAll('button:not([hidden]):not([disabled])')];
    if (!f.length) return;
    const i = f.indexOf(doc.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); enfocarEl(f[f.length - 1]); }
    else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); enfocarEl(f[0]); }
  }
  // «Su historia» en voz alta: primero el aviso de que sale de internet y de una IA, luego la introducción y cada dato, frase por frase
  // (una frase larga de corrido se corta en algunos teléfonos). El mismo botón la detiene; también se calla al ocultar la historia o cerrar la vista.
  const AVISO_IA = { es: 'Ojo: estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.', en: 'Heads up: this information came from the internet and an AI. The AI can make mistakes and the information may not be fully verified.' };
  const enFrases = (t) => (String(t || '').match(/[^.!?…]+[.!?…]+[»"”)]*|[^.!?…]+$/g) || []).map((x) => x.trim()).filter(Boolean);
  let leyendo = 0;
  const pintaHistVoz = (suena) => {
    const b = mira && mira.raiz.querySelector('[data-a="mira-hist-voz"]'); if (!b) return;
    b.setAttribute('aria-pressed', String(suena));
    b.innerHTML = `<span aria-hidden="true">${suena ? '⏹' : '🔊'}</span> ${esc(suena ? u('Detener', 'Stop') : u('Escuchar la historia', 'Listen to the story'))}`;
  };
  function pararHistoria() { if (!leyendo) return; leyendo = 0; callarVoz(); pintaHistVoz(false); }
  async function leerHistoria() {
    if (leyendo) { pararHistoria(); return; }
    const h = mira && mira.hist; if (!h || !decirSeguido) return;
    const mio = leyendo = Date.now(), L = idiomaAprende();
    pintaHistVoz(true);
    const partes = [AVISO_IA[L], Lt(h.intro), ...h.items.map((x) => `${Lt(x.t)}. ${Lt(x.x)}`)];
    for (const frase of partes.flatMap(enFrases)) {
      const sono = await decirSeguido(frase, L, 'granma').catch(() => false);
      if (!sono || leyendo !== mio) break;
    }
    if (leyendo === mio) { leyendo = 0; pintaHistVoz(false); }
  }
  async function abrirMirador(puntoId) {
    if (mira || !P || destruido || !hay360()) return;
    const p = P.parada, e = escena();
    const punto = puntoId ? lista(p.mirador && p.mirador.puntos).find((q) => q.id === puntoId) || null : null;
    const nombre = punto ? u(punto.nombre.es, punto.nombre.en) : ciudadDe(p.id);
    const texto = punto ? punto.desc : p.mirador && p.mirador.que;
    const hist = !punto && p.mirador && p.mirador.historia && Array.isArray(p.mirador.historia.items) ? p.mirador.historia : null;
    const raiz = doc.createElement('div');
    raiz.className = 'cm-mira';
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-labelledby', 'cm-mira-t');
    raiz.innerHTML = `<div class="cm-mira-vista"></div>
      <div class="cm-mira-cab"><h2 id="cm-mira-t"><span aria-hidden="true">${EMOJI_ESCENA[punto ? punto.escena : 'lugar'] || '👀'}</span> ${esc(nombre)}</h2>
        <button type="button" class="cm-btn cm-sec" data-a="mira-cerrar" aria-label="${esc(u('Cerrar la vista 360', 'Close the 360 view'))}"><span aria-hidden="true">✕</span></button></div>
      <p class="cm-mira-cargando" role="status">${esc(u('Preparando la vista…', 'Getting the view ready…'))}</p>
      <div class="cm-mira-panel">
        ${texto ? `<p class="cm-mira-que" id="cm-mira-que"><b>${esc(u('Lo que ves', 'What you see'))}:</b> ${bilHTML(texto)}</p>` : ''}
        ${hist ? `<div class="cm-mira-hist" id="cm-mira-hist" hidden><p class="cm-mira-aviso" role="note"><b>${esc(u('Ojo', 'Heads up'))}:</b> ${esc(u('estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.', 'this information came from the internet and an AI. The AI can make mistakes and the information may not be fully verified.'))}</p>${decirSeguido ? `<p class="cm-mira-hist-oir"><button type="button" class="cm-btn cm-sec" data-a="mira-hist-voz" aria-pressed="false"><span aria-hidden="true">🔊</span> ${esc(u('Escuchar la historia', 'Listen to the story'))}</button></p>` : ''}<p class="cm-mira-hist-intro">${bilHTML(hist.intro)}</p><ul>${hist.items.map((x) => `<li><b>${esc(Lt(x.t))}.</b> ${bilHTML(x.x)}</li>`).join('')}</ul></div>` : ''}
        <div class="cm-mira-acc">
          ${texto ? `<button type="button" class="cm-btn cm-sec" data-a="mira-voz"><span aria-hidden="true">🔊</span> ${esc(u('Escuchar', 'Listen'))}</button>` : ''}
          <button type="button" class="cm-btn cm-sec" data-a="mira-izq" aria-label="${esc(u('Girar a la izquierda', 'Turn left'))}"><span aria-hidden="true">⟲</span></button>
          <button type="button" class="cm-btn cm-sec" data-a="mira-der" aria-label="${esc(u('Girar a la derecha', 'Turn right'))}"><span aria-hidden="true">⟳</span></button>
          <button type="button" class="cm-btn cm-sec" data-a="mira-giro" aria-pressed="false" aria-label="${esc(u('Mirar moviendo el teléfono', 'Look by moving your phone'))}" hidden><span aria-hidden="true">📱</span></button>
          <button type="button" class="cm-btn cm-sec" data-a="mira-centrar" aria-label="${esc(u('Centrar la vista donde tienes el teléfono', 'Center the view where your phone is'))}" hidden><span aria-hidden="true">🎯</span></button>
          ${hist ? `<button type="button" class="cm-btn cm-sec" data-a="mira-hist" aria-expanded="false" aria-controls="cm-mira-hist">${esc(u('Su historia', 'Its story'))}</button>` : ''}
          ${punto && RECORRIDOS_3D[punto.id] ? `<a class="cm-btn cm-sec" href="${RECORRIDOS_3D[punto.id]}"><span aria-hidden="true">🥾</span> ${esc(u('Recorrer en 3D', 'Walk it in 3D'))}</a>` : ''}
          ${!punto ? botonReto(p) : ''}
          ${texto ? `<button type="button" class="cm-btn cm-sec cm-mira-ocultar" data-a="mira-texto" aria-expanded="true" aria-controls="cm-mira-que">${esc(u('Ocultar texto', 'Hide text'))}</button>` : ''}
        </div>
        <p class="cm-mira-nota"><b>${esc(u('Imagen ilustrativa', 'Illustrative image'))}</b><span class="cm-mira-nota-mas">${esc(u('. Dibujada con código. Arrastra para mirar alrededor. Los km son en línea recta.', '. Drawn with code. Drag to look around. Distances are as the crow flies.'))}</span></p>
      </div>`;
    // en celular abre con el texto plegado (la escena se ve completa; «Ver texto» y «Escuchar» siguen a la mano); el rótulo «Imagen ilustrativa» nunca se oculta
    if (texto && win.matchMedia && win.matchMedia('(max-width:759px)').matches) {
      raiz.classList.add('cm-mira-sin-texto');
      const bt = raiz.querySelector('[data-a="mira-texto"]'); bt.setAttribute('aria-expanded', 'false'); bt.textContent = u('Ver texto', 'Show text');
    }
    mira = { raiz, V: null, opener: doc.activeElement, historia: false, texto, hist };
    hojas.append(raiz);
    raiz.addEventListener('keydown', trampaMira);
    if (win.history && typeof win.history.pushState === 'function') {
      try { const st = win.history.state; win.history.pushState({ ...(st && typeof st === 'object' ? st : {}), cmMira: true }, ''); mira.historia = true; } catch { /* sin historial: el ✕ y Esc cierran */ }
    }
    enfocarEl(raiz.querySelector('[data-a="mira-cerrar"]'));
    let mods = null;
    try { mods = await Promise.all([import('./mirador-vista.js'), import('./mundo.js')]); } catch { mods = null; }
    if (!mira || mira.raiz !== raiz || destruido) return; // se cerró mientras cargaba
    let V = null;
    if (mods) {
      const w = enMundo.get(p.id);
      let bioma = null;
      try { bioma = w && mundo && mundo.terreno && typeof mundo.terreno.estado === 'function' ? mods[1].infoEstado(mundo.terreno.estado(w.x, w.z)) : null; } catch { bioma = null; }
      // la vista 360 es una ilustración: se dibuja de día (la hora del mapa si es de día; si no, a media mañana) para que se vea clara
      const h = Number.isFinite(mundo && mundo.hora) ? mundo.hora : 11;
      const ambiente = mundo && typeof mundo.ambiente === 'function' ? mundo.ambiente(h >= 8 && h <= 17 ? h : 11) : null;
      e.pausar(true);
      try {
        V = mods[0].abrirVisor(raiz.querySelector('.cm-mira-vista'), {
          parada: p, punto, paradas, mundo, kmPorUnidad: kmU, bioma, ambiente, reducir: reducirMovimiento(),
          nombreMarca: (m) => textoMarca(m, tgt() === 'en' ? 'en' : 'es'),
        });
      } catch (err) { try { console.warn('mirador', err); } catch { /* sin consola */ } V = null; }
    }
    if (!V) { cerrarMirador(); anunciar(u('No se pudo abrir la vista 360 en este equipo. La postal sigue aquí.', 'The 360 view could not open on this device. The postcard is still here.')); return; }
    mira.V = V;
    raiz.classList.add('cm-mira-lista');
    const bg = raiz.querySelector('[data-a="mira-giro"]');
    if (bg && win.DeviceOrientationEvent && win.matchMedia && win.matchMedia('(pointer: coarse)').matches) bg.hidden = false;
    anunciar(u(`Vista 360 de ${nombre}. Arrastra o usa las flechas para mirar alrededor.`, `360 view of ${nombre}. Drag or use the arrows to look around.`));
  }
  function cerrarMirador({ desdeAtras = false } = {}) {
    if (!mira) return;
    const m = mira;
    pararHistoria();
    mira = null;
    try { if (m.V) m.V.cerrar(); } catch { /* ya estaba cerrado */ }
    m.raiz.remove();
    const e = escena();
    if (e && typeof e.pausar === 'function') e.pausar(false);
    if (m.historia && !desdeAtras && conMarcaMira()) { try { ignorarPop++; win.history.back(); } catch { ignorarPop = Math.max(0, ignorarPop - 1); } }
    if (m.opener && doc.contains(m.opener)) enfocarEl(m.opener);
  }
  async function giroscopioMira(b) {
    if (!mira || !mira.V) return;
    const si = !mira.V.giroscopioActivo();
    const ok = await mira.V.giroscopio(si);
    if (!mira) return;
    b.setAttribute('aria-pressed', String(!!ok));
    const bc = mira.raiz.querySelector('[data-a="mira-centrar"]'); if (bc) bc.hidden = !ok;
    if (si && !ok) anunciar(u('Este teléfono no dejó usar el movimiento. Puedes arrastrar con el dedo.', 'This phone did not allow motion. You can drag with your finger.'));
    else if (si) anunciar(u('Listo: mueve el teléfono para mirar. Quedó centrado como lo tienes ahora, de pie, reclinado o acostado. Si cambias de postura, toca el botón de centrar.', 'Ready: move your phone to look around. It is centered the way you hold it now, standing, reclined or lying down. If you change posture, tap the center button.'));
  }

  function iniciarMision(m) {
    const p = P.parada, aprende = idiomaAprende();
    semillaN++;
    P.mision = m; P.vista = 'mision'; P.fase = 'conocer'; P.retro = ''; P.selloNuevo = false; P.accesoriosNuevos = [];
    let qs = [];
    try { qs = m === 'reto' ? armarReto(p, { semilla: semillaN }) : armarMision(p, m, paradas, { semilla: semillaN, aprende }); } catch { qs = []; }
    P.preguntas = qs;
    P.sesion = crearSesionMision(qs);
    if (m === 'reto' && P.sesion.total) P.fase = 'preguntas'; // el reto no trae tarjetas: lo que se aprende está en la vista y en «Su historia»
    pintarPostal();
  }
  function terminarMision() {
    const p = P.parada, S0 = P.sesion;
    let res = null;
    if (P.mision === 'reto') {
      try { res = juego.retoCompleto(p.id, S0.resultado()); } catch { res = null; }
      P.fase = 'fin';
      if (typeof sonido.ok === 'function') { try { sonido.ok(); } catch { /* sin sonido */ } }
      pintarPostal();
      actualizarHud(true);
      return;
    }
    try { res = juego.misionCompleta(p.id, P.mision, S0.resultado()); } catch { res = null; }
    P.fase = 'fin';
    if (res && res.sello) {
      P.selloNuevo = true;
      anunciar(u(`Sello nuevo: ${ciudadDe(p.id)}`, `New stamp: ${ciudadDe(p.id)}`));
      if (typeof sonido.logro === 'function') { try { sonido.logro(); } catch { /* sin sonido */ } }
      confeti(70);
    } else if (typeof sonido.ok === 'function') { try { sonido.ok(); } catch { /* sin sonido */ } }
    if (res && Array.isArray(res.accesorios) && res.accesorios.length) {
      P.accesoriosNuevos = res.accesorios.slice();
      for (const a of res.accesorios) anunciar(u(...Object.values(textoAnuncio('accesorio', { id: a }))));
    }
    // Si ganó el sello, la hoja vuelve a la lista de misiones (donde se estampa el sello); si no, muestra «¡Misión cumplida!».
    if (res && res.sello) { P.vista = 'lista'; }
    pintarPostal();
    actualizarHud(true);
  }

  function responder(opcionId) {
    if (!P || P.fase !== 'preguntas') return;
    const q = P.sesion.actual(), res = P.sesion.responder(opcionId);
    if (res.ignorada) return;
    if (res.ok) {
      P.retro = retroCorrecta(q, res.aLaPrimera);
      if (typeof sonido.ok === 'function') { try { sonido.ok(); } catch { /* sin sonido */ } }
      const cuerpo = hoja.el.querySelector('.cm-hoja-cuerpo');
      // las opciones se congelan y aparece «Siguiente»; la palabra se dice en voz alta (también la respuesta, si no se podía antes)
      cuerpo.querySelectorAll('.cm-opcion').forEach((b) => { b.disabled = true; b.setAttribute('aria-disabled', 'true'); if (b.dataset.id === opcionId) b.classList.add('cm-bien'); });
      const retro = cuerpo.querySelector('[data-r="retro"]');
      retro.innerHTML = `${P.retro}<button type="button" class="cm-btn cm-principal cm-ancho" data-a="siguiente-pregunta">${esc(res.termino ? (P.mision === 'reto' ? u('Terminar el reto', 'Finish the challenge') : u('Terminar la misión', 'Finish the mission')) : u('Siguiente pregunta', 'Next question'))}</button>`;
      if (q.habla && q.habla.texto) decir(q.habla.texto, q.habla.idioma || 'es');
      enfocarEl(retro.querySelector('[data-a="siguiente-pregunta"]'));
      verEnHoja(cuerpo, retro);   // la retroalimentación y «Siguiente pregunta» quedan a la vista sin buscarlos
      P.terminoPendiente = res.termino;
    } else {
      const b = hoja.el.querySelector(`.cm-opcion[data-id="${CSS.escape ? CSS.escape(opcionId) : opcionId}"]`);
      if (b) {
        b.classList.add('cm-mal'); b.disabled = true; b.setAttribute('aria-disabled', 'true');
        if (!b.querySelector('.solo-lector')) b.insertAdjacentHTML('beforeend', `<span class="solo-lector"> — ${esc(u('no es', 'not it'))}</span>`);
      }
      const retro = hoja.el.querySelector('[data-r="retro"]');
      if (retro) retro.innerHTML = retroError();
      // el botón fallado ya no se puede enfocar: el foco pasa a la siguiente opción que sigue libre (no se pierde en el aire)
      const libres = [...hoja.el.querySelectorAll('.cm-opcion:not([disabled])')];
      enfocarEl((b && libres.find((x) => b.compareDocumentPosition(x) & 4)) || libres[0]);
      verEnHoja(hoja.el.querySelector('.cm-hoja-cuerpo'), retro);
      if (typeof sonido.mal === 'function') { try { sonido.mal(); } catch { /* sin sonido */ } }
    }
  }

  /* ================================================================= ELIGE TU DESTINO */
  const filtros = { texto: '', intereses: limpiarIntereses(cam().intereses), zona: null };
  let tBusca = 0;
  const desdeJugador = () => lonLatDelJugador(juego.jugador, puntos, kmU);
  const infoSello = (id) => { const m = juego.misiones(id); return { sello: !!m.sello, estrellas: m.estrellas }; };

  function tarjetaHTML(t) {
    const kmT = t.distancia ? u(t.distancia.es, t.distancia.en) : '';
    return `<li class="cm-tarjeta ${t.sello ? 'cm-con-sello' : ''}" data-id="${esc(t.id)}">
      <div class="cm-tarjeta-cab"><h3>${esc(t.ciudad)}</h3>${t.sello ? `<span class="cm-sello-mini"><span aria-hidden="true">✓</span> ${esc(u('Sello', 'Stamp'))} ${estrellasHTML(t.estrellas)}</span>` : ''}</div>
      <p class="cm-tarjeta-sub">${esc(u(t.estado.es, t.estado.en))}${t.nivel === 'ruta' ? ` · ${esc(u('en la ruta', 'on the route'))}` : ''}${kmT ? ` · ${esc(kmT)}` : ''}</p>
      <div class="cm-chips">${t.intereses.map(CHIP).join('')}</div>
      ${t.por.es || t.por.en ? `<p class="cm-por" lang="${tgt()}">${esc(Lt(t.por) || Ln(t.por))}</p>` : ''}
      <div class="cm-tarjeta-acc">
        <button type="button" class="cm-btn cm-principal" data-a="caminar" data-id="${esc(t.id)}" aria-label="${esc(u(`Ir caminando a ${t.ciudad}`, `Walk to ${t.ciudad}`))}"><span aria-hidden="true">🚶</span> ${esc(u('Ir caminando', 'Walk there'))}</button>
        <button type="button" class="cm-btn cm-primario" data-a="camion" data-id="${esc(t.id)}" aria-label="${esc(u(`Llegar en camión a ${t.ciudad}`, `Take the bus to ${t.ciudad}`))}"><span aria-hidden="true">🚌</span> ${esc(u('Llegar en camión', 'Take the bus'))}</button>
        <button type="button" class="cm-btn cm-sec" data-a="ver" data-id="${esc(t.id)}" aria-label="${esc(u(`Ver ${t.ciudad} en el mapa`, `See ${t.ciudad} on the map`))}"><span aria-hidden="true">👁️</span> ${esc(u('Ver en el mapa', 'See on the map'))}</button>
      </div></li>`;
  }
  function filtrosActivos() { return !!(filtros.texto.trim() || filtros.intereses.length || filtros.zona); }
  function pintarResultados() {
    if (!hoja || hoja.tipo !== 'destinos') return;
    const { total, tarjetas } = armarTarjetas(paradas, filtros, { desde: desdeJugador(), estados, sello: infoSello });
    const cont = hoja.el.querySelector('[data-r="resultados"]'), conteo = hoja.el.querySelector('[data-r="conteo"]');
    const rs = resumenResultados(total);
    conteo.textContent = total ? `${u(rs.es, rs.en)} · ${u('km en línea recta', 'km as the crow flies')}` : u(rs.es, rs.en);
    if (!total) { const s = sugerenciaVacia(filtros); cont.innerHTML = `<li class="cm-vacio"><span aria-hidden="true">🧭</span><p>${esc(u(s.es, s.en))}</p><button type="button" class="cm-btn cm-sec" data-a="limpiar-filtros">${esc(u('Quitar los filtros', 'Clear the filters'))}</button></li>`; }
    else cont.innerHTML = tarjetas.map(tarjetaHTML).join('');
    // el mundo resalta los lugares que coinciden y atenúa el resto (sin filtro, todos normales)
    const e = escena();
    if (e && typeof e.resaltar === 'function') e.resaltar(filtrosActivos() && total ? tarjetas.map((t) => t.id) : null);
  }
  function chipsHTML() {
    const ints = INTERESES.map((i) => `<button type="button" class="cm-fchip" data-a="interes" data-id="${i.id}" aria-pressed="${filtros.intereses.includes(i.id)}"><span aria-hidden="true">${i.emoji}</span> ${esc(u(i.es, i.en))}</button>`).join('');
    const zon = [`<button type="button" class="cm-fchip" data-a="zona" data-id="" aria-pressed="${!filtros.zona}">${esc(u('Todo México', 'All of Mexico'))}</button>`]
      .concat(ZONAS.map((z) => `<button type="button" class="cm-fchip" data-a="zona" data-id="${z.id}" aria-pressed="${filtros.zona === z.id}">${esc(u(z.es, z.en))}</button>`)).join('');
    return `<div class="cm-fila" role="group" aria-label="${esc(u('Qué te gusta', 'What you like'))}"><span class="cm-fila-t">${esc(u('Me gusta', 'I like'))}</span><div class="cm-scroll">${ints}</div></div>
      <div class="cm-fila" role="group" aria-label="${esc(u('Zona', 'Zone'))}"><span class="cm-fila-t">${esc(u('Zona', 'Zone'))}</span><div class="cm-scroll">${zon}</div></div>`;
  }
  function resumenViajeHTML() {
    const v = juego.viaje.activo();
    if (!v) return '';
    const hechos = v.filter((id) => juego.tieneSello(id)).length;
    return `<div class="cm-mi-viaje"><p><b>🧳 ${esc(u('Mi viaje', 'My trip'))}</b> · ${esc(u(`${hechos} de ${v.length}`, `${hechos} of ${v.length}`))}</p>
      <p class="cm-ruta-t">${v.map((id) => esc(ciudadDe(id))).join(' → ')}</p>
      <button type="button" class="cm-btn cm-sec cm-chico" data-a="quitar-viaje">${esc(u('Quitar mi viaje', 'Remove my trip'))}</button></div>`;
  }
  function abrirDestinos() {
    if (destruido) return;
    filtros.texto = ''; filtros.intereses = limpiarIntereses(cam().intereses); filtros.zona = null;
    const cuerpo = `<div class="cm-filtros">
        <div class="cm-busca"><label class="solo-lector" for="cm-q">${esc(u('Buscar un lugar por nombre', 'Search a place by name'))}</label>
          <input id="cm-q" class="cm-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="60" placeholder="${esc(u('Buscar por nombre: Mazamitla…', 'Search by name: Mazamitla…'))}"></div>
        <div data-r="chips">${chipsHTML()}</div>
        <p class="cm-conteo" data-r="conteo" role="status" aria-live="polite"></p>
      </div>
      <div class="cm-viaje-bloque" data-r="viaje">${resumenViajeHTML()}<button type="button" class="cm-btn cm-sec cm-ancho" data-a="armar"><span aria-hidden="true">🧳</span> ${esc(u('Armar mi viaje', 'Plan my trip'))}</button></div>
      <ul class="cm-resultados" data-r="resultados"></ul>`;
    const el = abrirHoja({ tipo: 'destinos', titulo: esc(u('Elige tu destino', 'Choose your destination')), cuerpo, clase: 'cm-destinos', alCerrar: (reemplazada) => {
      if (reemplazada || (vistaPrevia && vistaPrevia.conservar)) return;
      const e = escena(); if (e && typeof e.resaltar === 'function') e.resaltar(null);
    } });
    if (!el) return;
    pintarResultados();
  }

  /* --- acciones sobre un destino --- */
  function aVistaSeguir() { if (mapaActivo) { mapaActivo = false; R.mapa.setAttribute('aria-pressed', 'false'); } const e = escena(); if (e && typeof e.modoMapa === 'function') e.modoMapa(false); }
  function irCaminando(id) {
    if (!porId.has(id)) return false;
    cerrarTodo();
    aVistaSeguir();
    const ok = juego.autocaminar(id);
    if (ok) { actualizarHud(true); anunciar(u(`Rumbo a ${ciudadDe(id)}`, `Heading to ${ciudadDe(id)}`)); }
    return ok;
  }
  function llegarEnCamion(id) {
    if (!porId.has(id)) return;
    cerrarTodo();
    aVistaSeguir();
    const ir = () => {
      const ok = typeof o.alViajar === 'function' ? o.alViajar(id) : juego.viajar(id);
      if (ok === false) avisoAmable(u('Ay, mijo, ese camión no salió. Prueba caminando.', 'Oh mijo, that bus did not leave. Try walking.'));
    };
    if (reducirMovimiento()) { ir(); return; }
    // fundido de opacidad: 120 ms hacia el color crema, se viaja, 125 ms de regreso (≤ 250 ms en total)
    fundido.classList.add('cm-on');
    despues(() => { ir(); fundido.classList.remove('cm-on'); }, 125);
  }
  let vistaPrevia = null;
  function verEnMapa(id) {
    if (!porId.has(id)) return;
    const e = escena();
    // se cierra la hoja pero se conservan los resaltes y se enfoca el lugar; una tarjetita flotante deja ir o volver a la lista
    if (hoja) { const previa = { conservar: true }; vistaPrevia = previa; cerrarHoja({ devolverFoco: false }); }
    mostrarVistaPrevia(id);
    if (e && typeof e.enfocar === 'function') e.enfocar(id);
  }
  function mostrarVistaPrevia(id) {
    ocultarVistaPrevia();
    const t = armarTarjetas([porId.get(id)], {}, { desde: desdeJugador(), estados, sello: infoSello }).tarjetas[0];
    if (!t) return;
    const el = doc.createElement('section');
    el.className = 'cm-previa';
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', u(`Vista previa de ${t.ciudad}`, `Preview of ${t.ciudad}`));
    el.innerHTML = `<div class="cm-previa-t"><b>${esc(t.ciudad)}</b><span class="muted">${esc(u(t.estado.es, t.estado.en))}${t.distancia ? ` · ${esc(u(t.distancia.es, t.distancia.en))}` : ''}</span></div>
      <div class="cm-tarjeta-acc"><button type="button" class="cm-btn cm-principal" data-a="caminar" data-id="${esc(id)}"><span aria-hidden="true">🚶</span> ${esc(u('Ir caminando', 'Walk there'))}</button>
      <button type="button" class="cm-btn cm-primario" data-a="camion" data-id="${esc(id)}"><span aria-hidden="true">🚌</span> ${esc(u('Llegar en camión', 'Take the bus'))}</button>
      <button type="button" class="cm-btn cm-sec" data-a="lista-destinos"><span aria-hidden="true">☰</span> ${esc(u('Volver a la lista', 'Back to the list'))}</button>
      <button type="button" class="cm-btn cm-icono cm-sec" data-a="cerrar-previa" aria-label="${esc(u('Cerrar la vista previa', 'Close the preview'))}"><span aria-hidden="true">✕</span></button></div>`;
    hud.appendChild(el);
    hud.classList.add('cm-con-previa');
    vistaPrevia = { el, id };
    el.addEventListener('click', (ev) => clicEn(ev));
    anunciar(u(`Mostrando ${t.ciudad} en el mapa`, `Showing ${t.ciudad} on the map`));
    despues(() => enfocarEl(el.querySelector('[data-a="caminar"]')), 0);
  }
  function ocultarVistaPrevia() { if (vistaPrevia && vistaPrevia.el) vistaPrevia.el.remove(); vistaPrevia = null; hud.classList.remove('cm-con-previa'); }
  function cerrarVistaPrevia({ limpiarResalte = true } = {}) {
    ocultarVistaPrevia();
    const e = escena();
    if (e) { if (typeof e.salir === 'function') e.salir(); if (limpiarResalte && typeof e.resaltar === 'function') e.resaltar(null); }
    enfocarEl(R.sig);
  }
  // al irse a un destino la hoja se cierra sin devolver el foco al botón de antes (ya no tiene sentido): queda en «Siguiente parada», nunca en el aire
  const cerrarTodo = () => { ocultarVistaPrevia(); if (hoja) cerrarHoja({ devolverFoco: false }); const e = escena(); if (e && typeof e.resaltar === 'function') e.resaltar(null); despues(() => enfocarEl(R.sig), 0); };

  /* ================================================================= ARMAR MI VIAJE */
  let V = null; // { paso:1|2|3, intereses, zona, propuesta:[ids], ampliado, sinMas }
  function abrirViaje() {
    if (destruido) return;
    V = { paso: 1, intereses: limpiarIntereses(cam().intereses), zona: null, propuesta: [], ampliado: null, sinMas: false };
    abrirHoja({ tipo: 'viaje', titulo: esc(u('Armar mi viaje', 'Plan my trip')), cuerpo: '', clase: 'cm-viaje', alCerrar: (reemplazada) => {
      V = null;
      if (!reemplazada) { const e = escena(); if (e && typeof e.resaltar === 'function') e.resaltar(null); }
    } });
    pintarViaje();
  }
  function htmlMiniMapa(ids) {
    const pts = ids.map((id, k) => { const w = enMundo.get(id); return w ? { x: w.x, z: w.z, n: k + 1 } : null; }).filter(Boolean);
    return typeof o.miniMapa === 'function' ? o.miniMapa(pts) : '';
  }
  function pintarViaje() {
    if (!hoja || hoja.tipo !== 'viaje' || !V) return;
    const cuerpo = hoja.el.querySelector('.cm-hoja-cuerpo');
    if (V.paso === 1) {
      cuerpo.innerHTML = `<p class="cm-paso">${esc(u('Paso 1 de 2', 'Step 1 of 2'))}</p>
        <h3 class="cm-h3">${esc(u('¿Qué te gusta, mijo?', 'What do you like, mijo?'))}</h3>
        <p class="muted">${esc(u('Elige los que quieras. Si no eliges ninguno, armo un viaje con de todo.', 'Pick as many as you like. If you pick none, I\'ll plan a trip with a bit of everything.'))}</p>
        <div class="cm-chips-grandes" role="group" aria-label="${esc(u('Qué te gusta', 'What you like'))}">${INTERESES.map((i) => `<button type="button" class="cm-fchip" data-a="v-interes" data-id="${i.id}" aria-pressed="${V.intereses.includes(i.id)}"><span aria-hidden="true">${i.emoji}</span> ${esc(u(i.es, i.en))}</button>`).join('')}</div>
        <button type="button" class="cm-btn cm-principal cm-ancho" data-a="v-paso2">${esc(u('Siguiente', 'Next'))}</button>`;
    } else if (V.paso === 2) {
      cuerpo.innerHTML = `<p class="cm-paso">${esc(u('Paso 2 de 2 · opcional', 'Step 2 of 2 · optional'))}</p>
        <h3 class="cm-h3">${esc(u('¿Por qué zona?', 'Which zone?'))}</h3>
        <p class="muted">${esc(u('Puedes dejar «Todo México».', 'You can leave "All of Mexico".'))}</p>
        <div class="cm-chips-grandes" role="group" aria-label="${esc(u('Zona', 'Zone'))}"><button type="button" class="cm-fchip" data-a="v-zona" data-id="" aria-pressed="${!V.zona}">${esc(u('Todo México', 'All of Mexico'))}</button>${ZONAS.map((z) => `<button type="button" class="cm-fchip" data-a="v-zona" data-id="${z.id}" aria-pressed="${V.zona === z.id}">${esc(u(z.es, z.en))}</button>`).join('')}</div>
        <div class="cm-fila-botones"><button type="button" class="cm-btn cm-sec" data-a="v-paso1">← ${esc(u('Atrás', 'Back'))}</button><button type="button" class="cm-btn cm-principal" data-a="v-proponer">${esc(u('Proponer mi viaje', 'Suggest my trip'))}</button></div>`;
    } else {
      const ids = V.propuesta, e = escena();
      const nota = V.ampliado ? `<p class="cm-aviso-in">${esc(V.ampliado === 'zona' ? u('No había suficientes lugares en esa zona, así que busqué en todo México.', 'There weren\'t enough places in that zone, so I looked all over Mexico.') : V.ampliado === 'intereses' ? u('No había suficientes lugares con esos gustos, así que sumé otros.', 'There weren\'t enough places with those interests, so I added others.') : u('Con esa mezcla había pocos lugares, así que te propongo de todo un poco.', 'That mix had few places, so I suggest a bit of everything.'))}</p>` : '';
      cuerpo.innerHTML = ids.length ? `<p class="cm-paso">${esc(u('Tu viaje', 'Your trip'))}</p>
        <h3 class="cm-h3">${esc(u(`${ids.length} lugares para ti`, `${ids.length} places for you`))}</h3>${nota}
        <div class="cm-mini" role="img" aria-label="${esc(u('Mapa pequeño con tu viaje en orden', 'Small map with your trip in order'))}">${htmlMiniMapa(ids)}</div>
        ${V.sinMas ? `<p class="cm-aviso-in">${esc(u('No encontré otro lugar con esos gustos para cambiar, mijo.', 'I found no other place with those interests to swap in, mijo.'))}</p>` : ''}
        <ol class="cm-propuesta">${ids.map((id, i) => { const p = porId.get(id); const km = i ? distanciaKm(porId.get(ids[i - 1]), p) : distanciaKm(desdeJugador(), p); const d = textoDistancia(km);
          return `<li><span class="cm-num" aria-hidden="true">${i + 1}</span><div class="cm-prop-t"><b>${esc(ciudadDe(id))}</b><small>${esc(u((estados.get(p.estado) || {}).es || '', (estados.get(p.estado) || {}).en || ''))}${d ? ` · ${esc(u(d.es, d.en))}` : ''}</small><span class="cm-chips">${interesesDe(p).slice(0, 3).map(CHIP).join('')}</span></div><button type="button" class="cm-btn cm-sec cm-chico" data-a="v-cambiar" data-i="${i}" aria-label="${esc(u(`Cambiar ${ciudadDe(id)} por otro lugar`, `Swap ${ciudadDe(id)} for another place`))}">${esc(u('Cambiar', 'Swap'))}</button></li>`; }).join('')}</ol>
        <div class="cm-fila-botones"><button type="button" class="cm-btn cm-sec" data-a="v-otra">${esc(u('Otra propuesta', 'Another idea'))}</button><button type="button" class="cm-btn cm-principal" data-a="v-aceptar">${esc(u('Aceptar', 'Accept'))}</button></div>`
        : `<p class="cm-aviso-in">${esc(u('Todavía no tengo lugares para proponerte. Prueba con otros gustos.', 'I have no places to suggest yet. Try other interests.'))}</p><button type="button" class="cm-btn cm-sec" data-a="v-paso1">← ${esc(u('Atrás', 'Back'))}</button>`;
      if (e && typeof e.resaltar === 'function') e.resaltar(ids.length ? ids : null);
    }
    cuerpo.scrollTop = 0;
    const t = cuerpo.querySelector('.cm-h3');
    if (t) { t.setAttribute('tabindex', '-1'); enfocarEl(t); }
  }
  function proponerViaje() {
    const prop = proponerConRespaldo((x) => juego.viaje.armar({ ...x }), V.intereses, V.zona, 5);
    V.propuesta = prop.ids; V.ampliado = prop.ampliado; V.sinMas = false; V.paso = 3;
    cam().intereses = limpiarIntereses(V.intereses); guardar();
    pintarViaje();
  }
  function cambiarUno(i) {
    const excluir = V.propuesta.slice();
    let nuevo = null;
    try { nuevo = lista(juego.viaje.armar({ intereses: V.intereses, zona: V.zona, max: 1, excluir }))[0] || null; } catch { nuevo = null; }
    if (!nuevo && V.ampliado) { try { nuevo = lista(juego.viaje.armar({ intereses: [], zona: null, max: 1, excluir }))[0] || null; } catch { nuevo = null; } }
    if (nuevo) { V.propuesta = reemplazarEn(V.propuesta, i, nuevo); V.sinMas = false; } else V.sinMas = true;
    pintarViaje();
  }
  function aceptarViaje() {
    const ids = V.propuesta.slice(), ok = juego.viaje.activar(ids, { intereses: V.intereses, zona: V.zona });
    cerrarTodo();
    if (ok) { avisoAmable(u(`¡Tu viaje está listo! Toca «Siguiente parada» para ir a ${ciudadDe(ids[0])}.`, `Your trip is ready! Tap "Next stop" to head to ${ciudadDe(ids[0])}.`)); actualizarHud(true); }
  }

  /* ================================================================= AYUDA DE LA PRIMERA VEZ */
  // 'el' | 'ella' (la excursionista en su versión; se guarda aparte porque Manejar y la Barranca usan la misma) o 'monito'
  const quienViaja = () => (typeof juego.viajero === 'function' && juego.viajero() === 'monito' ? 'monito' : figuraJuego());
  function elegirQuienViaja(id) {
    if (!VIAJEROS.some((v) => v.id === id) || typeof juego.elegirViajero !== 'function') return;
    if (!juego.elegirViajero(id === 'monito' ? 'monito' : 'excursionista')) return;
    if (id !== 'monito') elegirFigura(id);
    if (typeof o.alViajero === 'function') o.alViajero(id);
    if (hoja) hoja.el.querySelectorAll('[data-a="viajero"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id === id)));
    const a = anuncioViajero(id); anunciar(u(a.es, a.en));
  }
  function abrirAyuda() {
    if (destruido) return;
    const pasos = [
      ['🕹️', u('Camina por el mapa', 'Walk around the map'), tactil ? u('Mueve el círculo de abajo con el pulgar. Arrastra con un dedo para mirar alrededor, pellizca para acercar y gira dos dedos para girar el mapa.', 'Move the circle at the bottom with your thumb. Drag with one finger to look around, pinch to zoom and twist two fingers to turn the map.') : u('Usa las flechas o W A S D. Arrastra el mapa para girarlo y usa la rueda para acercarlo.', 'Use the arrow keys or W A S D. Drag the map to turn it and use the wheel to zoom.')],
      ['👆', u('Toca un lugar', 'Tap a place'), u('Toca una ciudad o su nombre en el mapa y tu monito camina solo hasta allá. En «Todo el mapa» mueves el mapa con un dedo.', 'Tap a city or its name on the map and your little traveler walks there by itself. In "Whole map" you move the map with one finger.')],
      ['🧭', u('Elige tu destino', 'Choose your destination'), u('«Destinos» te deja elegir cualquier ciudad o pueblo, como Mazamitla, según lo que te gusta (playa, pueblos con encanto, comida, aventura…) y tu zona. Ve caminando o en camión.', '"Destinations" lets you pick any city or town, like Mazamitla, by what you like (beach, charming towns, food, adventure…) and your zone. Go on foot or by bus.')],
      ['🚗', u('Carro y moto', 'Car and motorbike'), u(`Toca «Traer mi carro» o «Traer mi moto» y súbete. Solo andan por tierra: para cruzar el mar, camina o llega en camión.${tactil ? '' : ' Con el teclado, F sube y baja.'}`, `Tap "Bring my car" or "Bring my motorbike" and hop in. They only drive on land: to cross the sea, walk or take the bus.${tactil ? '' : ' On a keyboard, F gets in and out.'}`)],
      ['🏃', u('Trotar', 'Jog'), u('A pie, toca «Trotar» (o mantén Shift) para ir más rápido. Se apaga solo cuando subes a un vehículo.', 'On foot, tap "Jog" (or hold Shift) to go faster. It turns off by itself when you get in a vehicle.')],
      ['🛂', u('Un sello por lugar', 'One stamp per place'), u('En cada lugar hay 3 misiones: platillos, palabras y lugares para visitar. Con las tres, ¡sello en tu pasaporte! Equivocarse no quita nada.', 'Each place has 3 missions: dishes, words and places to visit. Finish all three and get a passport stamp! Mistakes never take anything away.')],
    ];
    if (!cam().visto) { cam().visto = true; guardar(); }   // la ayuda de la primera vez cuenta como vista en cuanto se abre
    const cuerpo = `<div class="cm-granma"><span class="cm-granma-pj">${pj('granma', 'contenta', { ancho: 64 })}</span><div class="cm-globo"><span class="cm-quien">Granma</span><p>${esc(u('¡Qué bueno verte por el camino, mijo! Vamos a conocer México caminando.', 'So good to see you on the road, mijo! We are going to get to know Mexico on foot.'))}</p></div></div>
      <ol class="cm-ayuda">${pasos.map(([e, t, d]) => `<li><span class="cm-ayuda-e" aria-hidden="true">${e}</span><div><b>${esc(t)}</b><p>${esc(d)}</p></div></li>`).join('')}</ol>
      <div class="cm-viaja" role="group" aria-labelledby="cm-viaja-t"><b id="cm-viaja-t">${esc(u('¿Quién viaja?', 'Who\'s traveling?'))}</b>
        <div class="cm-viaja-op">${VIAJEROS.map((v) => `<button type="button" class="cm-btn cm-sec" data-a="viajero" data-id="${v.id}" aria-pressed="${quienViaja() === v.id}"><span aria-hidden="true">${v.emoji}</span> ${esc(u(v.es, v.en))}</button>`).join('')}</div>
        <p class="cm-viaja-n">${esc(u('Cambiarlo no borra nada: tu monito conserva sus accesorios.', 'Changing it erases nothing: your little traveler keeps its accessories.'))}</p></div>
      <button type="button" class="cm-btn cm-principal cm-ancho" data-a="cerrar">${esc(u('¡A caminar!', 'Let\'s walk!'))}</button>`;
    abrirHoja({ tipo: 'ayuda', titulo: esc(u('Cómo se juega', 'How to play')), cuerpo, clase: 'cm-ayuda-hoja' });
  }

  /* ================================================================= EVENTOS DE CLIC */
  function clicEn(ev) {
    const b = ev.target.closest && ev.target.closest('[data-a]');
    if (!b || destruido) return;
    const a = b.dataset.a, id = b.dataset.id;
    switch (a) {
      case 'cerrar': cerrarHoja(); break;
      case 'viajero': elegirQuienViaja(id); break;
      case 'mirar': abrirMirador(id || null); break;
      case 'mira-cerrar': cerrarMirador(); break;
      case 'mira-voz': if (mira && mira.texto) decir(Lt(mira.texto), idiomaAprende()); break;
      case 'mira-izq': if (mira && mira.V) mira.V.girar(-45); break;
      case 'mira-der': if (mira && mira.V) mira.V.girar(45); break;
      case 'mira-giro': giroscopioMira(b); break;
      case 'mira-centrar': if (mira && mira.V && mira.V.centrarGiroscopio()) anunciar(u('Vista centrada donde tienes el teléfono.', 'View centered where your phone is.')); break;
      case 'mira-hist-voz': leerHistoria(); break;
      case 'mira-reto': if (P && retoDe(P.id).hay) { if (mira) cerrarMirador(); iniciarMision('reto'); } break;
      case 'mira-hist': if (mira) { if (b.getAttribute('aria-expanded') === 'true') pararHistoria(); const ab = b.getAttribute('aria-expanded') !== 'true', h = mira.raiz.querySelector('#cm-mira-hist'); b.setAttribute('aria-expanded', String(ab)); b.textContent = ab ? u('Ocultar historia', 'Hide story') : u('Su historia', 'Its story'); if (h) { h.hidden = !ab; mira.raiz.classList.toggle('cm-mira-con-hist', ab); if (ab) h.scrollTop = 0; } } break;
      case 'mira-texto': if (mira) { const ab = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', String(ab)); b.textContent = ab ? u('Ocultar texto', 'Hide text') : u('Ver texto', 'Show text'); mira.raiz.classList.toggle('cm-mira-sin-texto', !ab); } break;
      case 'cerrar-previa': cerrarVistaPrevia(); break;
      case 'lista-destinos': ocultarVistaPrevia(); { const e = escena(); if (e && typeof e.salir === 'function') e.salir(); } abrirDestinos(); break;
      case 'voz': decir(b.dataset.texto, b.dataset.idioma); break;
      case 'intro': if (P) decir(Lt(P.parada.intro), idiomaAprende()); break;
      case 'mas': { const t = hoja && hoja.el.querySelector('[data-r="intro"]'); if (t) { const abierto = t.classList.toggle('cm-clamp') === false; b.setAttribute('aria-expanded', String(abierto)); b.textContent = abierto ? u('Leer menos', 'Read less') : u('Leer más', 'Read more'); } break; }
      case 'mision': iniciarMision(b.dataset.m); break;
      case 'empezar': if (P && P.sesion && P.sesion.total) { P.fase = 'preguntas'; P.retro = ''; pintarPostal(); } else if (P) terminarMision(); break;
      case 'volver': if (P) { P.vista = 'lista'; pintarPostal(); } break;
      case 'opcion': responder(id); break;
      case 'siguiente-pregunta': if (P) { if (P.sesion.terminada) terminarMision(); else { P.retro = ''; pintarPostal(); } } break;
      case 'interes': filtros.intereses = alternarInteres(filtros.intereses, id); cam().intereses = filtros.intereses.slice(); guardar(); refrescarChips(); pintarResultados(); break;
      case 'zona': filtros.zona = id ? alternarZona(filtros.zona, id) : null; refrescarChips(); pintarResultados(); break;
      case 'limpiar-filtros': filtros.texto = ''; filtros.intereses = []; filtros.zona = null; cam().intereses = []; guardar(); { const q = hoja && hoja.el.querySelector('#cm-q'); if (q) q.value = ''; } refrescarChips(); pintarResultados(); break;
      case 'caminar': irCaminando(id); break;
      case 'camion': llegarEnCamion(id); break;
      case 'ver': verEnMapa(id); break;
      case 'armar': abrirViaje(); break;
      case 'quitar-viaje': juego.viaje.quitar(); { const z = hoja && hoja.el.querySelector('[data-r="viaje"]'); if (z) z.innerHTML = `<button type="button" class="cm-btn cm-sec cm-ancho" data-a="armar"><span aria-hidden="true">🧳</span> ${esc(u('Armar mi viaje', 'Plan my trip'))}</button>`; } anunciar(u('Listo, quité tu viaje. Cuando quieras armamos otro.', 'Done, I removed your trip. We can plan another any time.')); actualizarHud(true); break;
      case 'v-interes': V.intereses = alternarInteres(V.intereses, id); b.setAttribute('aria-pressed', String(V.intereses.includes(id))); break;
      case 'v-zona': V.zona = id ? alternarZona(V.zona, id) : null; hoja.el.querySelectorAll('[data-a="v-zona"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id ? V.zona === x.dataset.id : !V.zona))); break;
      case 'v-paso1': V.paso = 1; pintarViaje(); break;
      case 'v-paso2': V.paso = 2; pintarViaje(); break;
      case 'v-proponer': case 'v-otra': proponerViaje(); break;
      case 'v-cambiar': cambiarUno(+b.dataset.i); break;
      case 'v-aceptar': aceptarViaje(); break;
      default: break;
    }
  }
  function refrescarChips() {
    if (!hoja || hoja.tipo !== 'destinos') return;
    hoja.el.querySelectorAll('[data-a="interes"]').forEach((x) => x.setAttribute('aria-pressed', String(filtros.intereses.includes(x.dataset.id))));
    hoja.el.querySelectorAll('[data-a="zona"]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.id ? filtros.zona === x.dataset.id : !filtros.zona)));
  }
  escuchar(hojas, 'click', clicEn);
  escuchar(hojas, 'input', (ev) => {
    if (!ev.target.matches || !ev.target.matches('#cm-q')) return;
    filtros.texto = String(ev.target.value || '').slice(0, 60);
    clearTimeout(tBusca);
    tBusca = setTimeout(() => { if (!destruido) pintarResultados(); }, 120);
  });
  escuchar(hojas, 'keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches && ev.target.matches('#cm-q')) { ev.preventDefault(); ev.target.blur && ev.target.blur(); } });

  /* ---- botones del HUD ---- */
  escuchar(hud, 'click', (ev) => {
    const b = ev.target.closest && ev.target.closest('[data-a]');
    if (!b) return;
    switch (b.dataset.a) {
      case 'destinos': abrirDestinos(); break;
      case 'siguiente': irASiguiente(); break;
      case 'entrar': { const id = juego.avisar(); if (id) { const rt = juego.ruta(); if (rt && rt.id === id) juego.cancelar(); abrirPostal(id); } break; }
      case 'cancelar': juego.cancelar(); actualizarHud(true); anunciar(u('Rumbo cancelado', 'Route cancelled')); break;
      case 'mapa': alternarMapa(); break;
      case 'ligero':
        if (sin3d) avisoAmable(u('Tu teléfono no puede dibujar el mapa en 3D, así que usa el mapa plano. Todo funciona igual.', 'Your phone cannot draw the 3D map, so it uses the flat map. Everything works the same.'));
        else alternarLigero();
        break;
      case 'ayuda': abrirAyuda(); break;
      case 'vehiculo': alternarVehiculo(); break;
      case 'veh-carro': elegirTipo('carro'); break;
      case 'veh-moto': elegirTipo('moto'); break;
      case 'trotar': trotaBoton = !trotaBoton; aplicarTrote(); actualizarVehiculo(); break;
      case 'aviso-accion': { const f = R.aviso._accion; R.aviso.hidden = true; R.aviso._accion = null; if (f) f(); break; }
      default: clicEn(ev);
    }
  });
  escuchar(R.aviso, 'focusin', pausarAviso);
  escuchar(R.aviso, 'focusout', () => despues(reanudarAviso, 0));
  escuchar(R.aviso, 'pointerdown', pausarAviso);
  escuchar(R.aviso, 'pointerup', reanudarAviso);
  escuchar(R.aviso, 'pointercancel', reanudarAviso);
  escuchar(R.aviso, 'pointerenter', (ev) => { if (ev.pointerType === 'mouse') pausarAviso(); });
  escuchar(R.aviso, 'pointerleave', (ev) => { if (ev.pointerType === 'mouse') reanudarAviso(); });
  escuchar(R.aviso, 'click', (ev) => { if (ev.target.closest('[data-a="aviso-accion"]')) { const f = R.aviso._accion; R.aviso.hidden = true; R.aviso._accion = null; if (f) f(); } });

  function irASiguiente() {
    const id = juego.siguiente();
    if (!id) { avisoAmable(u('¡Ya sellaste todo lo que te toca, mijo! Elige otro destino en «Destinos».', 'You stamped everything on your list, mijo! Pick another destination in "Destinations".')); return; }
    aVistaSeguir();
    if (!juego.autocaminar(id)) return; // si no hay camino, el evento 'sinCamino' avisa
    actualizarHud(true);
    anunciar(u(`Rumbo a ${ciudadDe(id)}`, `Heading to ${ciudadDe(id)}`));
  }
  function alternarMapa(forzar) {
    mapaActivo = typeof forzar === 'boolean' ? forzar : !mapaActivo;
    R.mapa.setAttribute('aria-pressed', String(mapaActivo));
    if (typeof o.alMapa === 'function') o.alMapa(mapaActivo);
    else { const e = escena(); if (e && typeof e.modoMapa === 'function') e.modoMapa(mapaActivo); }
    anunciar(mapaActivo ? u('Viendo todo el mapa', 'Seeing the whole map') : u('Siguiendo a tu monito', 'Following your traveler'));
  }
  function alternarLigero() {
    const nuevo = !cam().ligero;
    cam().ligero = nuevo; guardar();
    R.ligero.setAttribute('aria-pressed', String(nuevo));
    if (typeof o.alLigero === 'function') o.alLigero(nuevo);
    anunciar(nuevo ? u('Modo ligero: mapa plano', 'Light mode: flat map') : u('Mapa en 3D', '3D map'));
  }

  /* ================================================================= EVENTOS DEL JUEGO */
  const quitarEvento = typeof juego.alEvento === 'function' ? juego.alEvento((ev) => {
    if (!ev || destruido) return;
    if (ev.tipo === 'llegar') {
      if (hoja && hoja.tipo !== 'postal') return; // si está eligiendo algo, no se le encima la postal
      abrirPostal(ev.id);
    } else if (ev.tipo === 'agua') {
      avisoAmable(u('¡Ay, mijo! Ahí es mar. Mejor sigamos por tierra.', 'Oh, mijo! That is the sea. Let\'s stay on land.'));
    } else if (ev.tipo === 'sinCamino') {
      avisoAmable(u('No encontré camino por tierra hasta allá, mijo. ¿Nos vamos en camión?', 'I found no road over land there, mijo. Shall we take the bus?'), { texto: u('Llegar en camión', 'Take the bus'), fn: () => llegarEnCamion(ev.id) });
    } else if (ev.tipo === 'subir' || ev.tipo === 'bajar' || ev.tipo === 'traer') {
      const t = ev.vehiculo === 'moto' ? 'moto' : 'carro';
      if (ev.tipo === 'subir') {
        vehSel = t; trotaBoton = false;
        if (primeraVez) { primeraVez = false; const a = avisoVehiculo('primera', t); avisoAmable(u(a.es, a.en)); claveVeh = ''; return actualizarHud(true); }   // el aviso ya se anuncia solo
      } else if (ev.tipo === 'traer') { vehSel = t; const a = avisoVehiculo('traer', t); avisoAmable(u(a.es, a.en)); }
      const an = anuncioVehiculo(ev.tipo, t);
      if (ev.tipo === 'traer') { claveVeh = ''; return actualizarHud(true); }   // «traer» ya anuncia su aviso
      anunciar(u(an.es, an.en));
      claveVeh = '';
    } else if (ev.tipo === 'sello') {
      anunciar(u(...Object.values(textoAnuncio('sello', { ciudad: ciudadDe(ev.id) }))));
    } else if (ev.tipo === 'pasaporte') {
      anunciar(u(...Object.values(textoAnuncio('pasaporte'))));
      confeti(90);
    }
    actualizarHud(true);
  }) : () => {};

  /* ================================================================= HUD: se pone al día unas 8 veces por segundo */
  function actualizarHud(forzar = false) {
    const t = ahoraMs();
    if (!forzar && t - ultHud < 120) return;
    ultHud = t;
    const prog = juego.progreso(), ts = textoSellos(prog);
    ponerTexto('sellos', R.sellos, ts.corto);
    R.sellos.parentElement.setAttribute('aria-label', u(ts.es, ts.en));
    ponerTexto('estrellas', R.estrellas, String(Math.max(0, Math.floor(num(prog.estrellas)))));
    const avisar = juego.avisar(), ruta = juego.ruta();
    const lugar = nombreDeLugar({ ciudad: avisar ? ciudadDe(avisar) : null, estado: mundo && mundo.terreno && typeof mundo.terreno.estado === 'function' ? estados.get(mundo.terreno.estado(juego.jugador.x, juego.jugador.z)) : null });
    ponerTexto('lugar', R.lugar, u(lugar.es, lugar.en));
    actualizarVehiculo();
    // siguiente parada
    const sig = juego.siguiente();
    ponerTexto('sigT', R.sigT, sig ? u('Siguiente parada', 'Next stop') : u('¡Todo sellado!', 'All stamped!'));
    ponerTexto('sigN', R.sigN, sig ? ciudadDe(sig) : '');
    R.sig.classList.toggle('cm-completo', !sig); R.sig.classList.toggle('cm-principal', !!sig);   // «completado» tiene su propio estilo (legible); tocarlo explica que ya no falta nada
    R.sig.setAttribute('aria-label', sig ? u(`Siguiente parada: ${ciudadDe(sig)}`, `Next stop: ${ciudadDe(sig)}`) : u('Todo sellado', 'All stamped'));
    // la cinta de navegar
    if (ruta) {
      R.rumbo.hidden = false;
      const tr = textoRumbo(ciudadDe(ruta.id), ruta.km);
      ponerTexto('rumbo', R.rumboT, u(tr.es, tr.en));
    } else if (!R.rumbo.hidden) R.rumbo.hidden = true;
    // «Entrar a …»
    const caminandoOtro = ruta && avisar && ruta.id !== avisar && juego.caminando();
    const mostrar = !!avisar && !hoja && !vistaPrevia && !caminandoOtro;
    if (mostrar) {
      const txt = u(`Entrar a ${ciudadDe(avisar)}`, `Enter ${ciudadDe(avisar)}`);
      ponerTexto('entrar', R.entrar, txt);
      R.entrar.hidden = false;
    } else if (!R.entrar.hidden) R.entrar.hidden = true;
    // el botón del mapa sigue a la cámara si la persona la devolvió con doble toque
    const e = escena();
    if (e && typeof e.modo === 'function') { const m = e.modo() === 'mapa'; if (m !== mapaActivo) { mapaActivo = m; R.mapa.setAttribute('aria-pressed', String(m)); } }
  }
  function actualizar() {
    if (destruido) return;
    aplicarTrote();   // si se bajó del vehículo con el botón «Trotar» apretado, vuelve a trotar
    // llegar a mano al radio de una parada: «entra solo» (si va rumbo a otra, solo pasa por ahí)
    const c = juego.cerca();
    if (c !== ultCerca) {
      const previa = ultCerca;
      ultCerca = c;
      if (c) {
        const rt = juego.ruta();
        if (!hoja && !vistaPrevia && c !== suprimido && (!rt || rt.id === c)) abrirPostal(c);
      } else if (previa && previa === suprimido) suprimido = null;
    } else if (!c && suprimido) suprimido = null;
    actualizarHud(false);
  }

  /* ---- estado inicial ---- */
  ultCerca = juego.cerca();
  suprimido = ultCerca; // al abrir, si ya estaba junto a una parada, no se le abre la postal encima: ahí está el botón «Entrar»
  R.ligero.setAttribute('aria-pressed', String(!!cam().ligero));
  actualizarHud(true);

  function fijarEscena(tipo, hay3d = true) {
    const bloqueado = !hay3d;
    sin3d = bloqueado;   // el botón sigue tocable (no «disabled»): al tocarlo explica por qué
    R.ligero.setAttribute('aria-disabled', String(bloqueado));
    R.ligero.setAttribute('aria-pressed', String(!hay3d || !!cam().ligero));
    R.ligero.setAttribute('aria-label', bloqueado ? u('Modo ligero: no se puede cambiar, tu teléfono usa el mapa plano', 'Light mode: it cannot be changed, your phone uses the flat map') : u('Modo ligero', 'Light mode'));
    R.ligero.title = bloqueado ? u('Tu teléfono usa el mapa plano', 'Your phone uses the flat map') : u('Modo ligero (mapa plano, gasta menos batería)', 'Light mode (flat map, uses less battery)');
    hud.dataset.escena = tipo;
    const e = escena();
    if (!e) return;
    // la escena nueva (al cambiar de 3D a plano o al revés) retoma lo que estaba abierto: el mapa completo, el lugar de la postal y el espacio que tapa la hoja
    if (mapaActivo && typeof e.modoMapa === 'function') e.modoMapa(true);
    else if (P && P.id && typeof e.entrar === 'function') e.entrar(P.id);
    else if (vistaPrevia && typeof e.enfocar === 'function') e.enfocar(vistaPrevia.id);
    reservarEscena();
  }

  function destruir() {
    if (destruido) return;
    if (mira) { try { cerrarMirador(); } catch { /* ya no está */ } }
    destruido = true;
    for (const t of temporizadores) clearTimeout(t);
    temporizadores.clear(); clearTimeout(tBusca); clearTimeout(tAviso);
    try { quitarEvento(); } catch { /* ya no está */ }
    for (const [d, t, f, op] of escuchas) { try { d.removeEventListener(t, f, op); } catch { /* ya no está */ } }
    escuchas.length = 0;
    if (hoja && hoja.ro) hoja.ro.disconnect();
    if (enHistoria && conMarca()) { try { win.history.back(); } catch { /* sin historial */ } } // se salió del mapa con la hoja abierta sin cambiar de dirección
    enHistoria = false;
    inertar(false);
    hud.remove(); hojas.remove(); viva.remove(); fundido.remove();
    hoja = null; P = null; V = null; vistaPrevia = null;
  }

  return { destruir, anunciar, avisar: avisoAmable, abrirPostal, cerrarPostal, actualizar, entradaPantalla, hojaAbierta, abrirDestinos, abrirViaje, abrirAyuda, fijarEscena, alternarMapa, irCaminando, llegarEnCamion };
}
