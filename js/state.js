// Estado del juego: todo vive en el dispositivo (localStorage). Funciona 100% sin internet.
import { fechaLocal, ayer, numeroDeDia } from './util.js';
import { mezclarCamino, traeMas, esObj } from './camino/mezcla.js';
const KEY = 'granma:v1';
export const MAX_VIDAS = 10;   // energía del día: 10 tortillitas = 10 errores permitidos
const bus = new EventTarget();
export const alCambiar = (fn) => bus.addEventListener('cambio', fn);

const base = () => ({
  v: 1,
  perfil: { aprende: null, interes: null, cocina: null, nombre: '', listo: false },
  xp: 0, racha: { n: 0, ultimo: null }, vidas: { n: MAX_VIDAS, fecha: '', agotada: false }, repetir: null, pruebas: {},
  caps: {}, recetas: {}, consejos: {}, cotorreos: {}, biblia: {}, insignias: {}, miradas: {},
  misiones: { fecha: '', prog: {}, cobradas: {} }, stats: { retoMejor: 0, retos: 0 },
  ajustes: { sonido: true, voz: true, vozV: 2 }, constancia: { fecha: null },
});
let S;
function cargar() {
  try { const r = JSON.parse(localStorage.getItem(KEY)); S = r && r.v === 1 ? { ...base(), ...r } : base(); } catch { S = base(); }
}
cargar();
// El dueño pidió que los abuelos se escuchen: la voz pasa a estar encendida. Se aplica UNA vez a quien ya tenía
// la app (después respeta lo que la persona elija con el botón 🗣).
if (S.ajustes.vozV !== 2) { S.ajustes = { ...S.ajustes, voz: true, vozV: 2 }; }
export const estado = () => S;
export function guardar() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* sin espacio o modo privado: el juego sigue en memoria */ } bus.dispatchEvent(new Event('cambio')); }
/** Cambia TODO el contenido del estado SIN cambiar el objeto: las pantallas abiertas (que guardaron `estado()` al montar) siguen viendo lo vigente. */
function reemplazar(nuevo) { for (const k of Object.keys(S)) delete S[k]; Object.assign(S, nuevo); }
export function reiniciar() { reemplazar(base()); guardar(); }
/**
 * Pone en este teléfono el avance que llegó de la cuenta (conserva lo que es solo de este teléfono: avisos, cuenta y nombre).
 * El camino por México se MEZCLA (nunca se pierde un sello): gana la cuenta en lo demás y se suman los sellos de este teléfono.
 * Devuelve true si aquí había algo de más que la cuenta no tiene (para que el que llama lo suba).
 */
export function adoptar(datos) {
  const propio = { avisos: S.ajustes.avisos, cuenta: S.cuenta, nombre: S.perfil.nombre }, caminoAqui = S.camino, perfilMaestra = S.maestra?.perfil, figuraAqui = S.figura;
  const nuevo = { ...base(), ...datos, v: 1 };
  nuevo.ajustes = { ...nuevo.ajustes, avisos: propio.avisos }; if (!nuevo.ajustes.avisos) delete nuevo.ajustes.avisos;
  nuevo.cuenta = propio.cuenta; nuevo.perfil = { ...nuevo.perfil, nombre: propio.nombre || '' };
  let mezclo = false;
  if (esObj(caminoAqui) || esObj(nuevo.camino)) {
    nuevo.camino = mezclarCamino(nuevo.camino, caminoAqui); mezclo = traeMas(nuevo.camino, datos?.camino);
    // Lo que le gusta a la persona para viajar (y el viaje que armó) es solo de este teléfono: la cuenta no lo trae y aquí no se pierde.
    for (const k of ['intereses', 'viaje']) { if (esObj(caminoAqui) && k in caminoAqui) nuevo.camino[k] = caminoAqui[k]; else nuevo.camino[k] = k === 'intereses' ? [] : null; }
    // Lo mismo con quién viaja y dónde dejó el carro y la moto (SPEC §14): si aquí no había nada, no se crea la llave.
    for (const k of ['viajero', 'vehiculos']) { if (esObj(caminoAqui) && k in caminoAqui) nuevo.camino[k] = caminoAqui[k]; else delete nuevo.camino[k]; }
  }
  // Cómo aprende la persona con Granma maestra (pena, estilo y nivel) es solo de este teléfono: la cuenta no lo trae y aquí no se pierde.
  if (perfilMaestra) nuevo.maestra = { ...(esObj(nuevo.maestra) ? nuevo.maestra : {}), perfil: perfilMaestra }; else if (esObj(nuevo.maestra)) delete nuevo.maestra.perfil;
  // Quién juega (el excursionista o la excursionista) también es solo de este teléfono.
  if (figuraAqui === 'el' || figuraAqui === 'ella') nuevo.figura = figuraAqui; else delete nuevo.figura;
  reemplazar(nuevo); guardar();
  return mezclo;
}
/** Suma a este estado los sellos de otra copia del camino (de la cuenta o de otra pestaña) sin tocar lo demás. true si había algo nuevo. */
export function sumarSellos(camino) {
  if (!esObj(camino) || !traeMas(camino, S.camino)) return false;
  const m = mezclarCamino(S.camino, camino);
  if (esObj(S.camino)) { // quién viaja y los vehículos son solo de este teléfono: se conservan
    const propios = {}; for (const k of ['viajero', 'vehiculos']) if (k in S.camino) propios[k] = S.camino[k];
    for (const k of Object.keys(S.camino)) delete S.camino[k]; Object.assign(S.camino, m, propios);
  } else S.camino = m;
  return true;
}
/** Otra pestaña guardó: se suman sus sellos (y el XP que ganó con ellos) a esta pestaña; así la que guarde después no pisa a la otra. No se guarda aquí: no hay bucle. */
export function alGuardarOtraPestana(e) {
  if (!e || e.key !== KEY || typeof e.newValue !== 'string') return false;
  let r; try { r = JSON.parse(e.newValue); } catch { return false; }
  if (!esObj(r) || r.v !== 1 || !sumarSellos(r.camino)) return false;
  if (typeof r.xp === 'number' && Number.isFinite(r.xp) && r.xp > S.xp) S.xp = r.xp;
  return true;
}
if (typeof addEventListener === 'function') addEventListener('storage', alGuardarOtraPestana);

/* Idiomas: el usuario aprende `tgt`; la interfaz va en su idioma `nat`. */
export const tgt = () => S.perfil.aprende || 'en';
export const nat = () => (tgt() === 'en' ? 'es' : 'en');
/* Trato: Granma le dice «mijo» o «mija» a la persona, según lo que eligió (perfil.trato = 'mijo' | 'mija'; vacío = como venga escrito).
   No se toca lo que va entre comillas (ahí habla otra persona: «Mija, el mole no tiene prisa», le dijo su mamá a Granma),
   ni los textos que explican las dos palabras. Tampoco «hijo/hija»: eso lo dicen otros personajes de la historia. */
const CITA = /«[^»]*»|“[^”]*”|"[^"]*"/g;
// Frases en las que Granma (o la propia persona, al contestarle) usa una palabra en masculino: con «mija» van en femenino.
const EN_FEMENINO = [['¡Bienvenido, mij', '¡Bienvenida, mij'], ['fuerte y contento', 'fuerte y contenta'], ['¡Qué sabio, mij', '¡Qué sabia, mij'], ['Qué sabio eres', 'Qué sabia eres'],
  ['No estás solo', 'No estás sola'], ['estás agradecido', 'estás agradecida'], ['un gran trabajador', 'una gran trabajadora'], ['mi campeón', 'mi campeona'],
  ['para el cocinero', 'para la cocinera'], ['un cocinero!', 'una cocinera!'], ['Me siento nervioso.', 'Me siento nerviosa.'], ['Estoy muy cansado.', 'Estoy muy cansada.'], ['Voy solo.', 'Voy sola.']];
export function tratarComo(texto, trato) {
  if ((trato !== 'mijo' && trato !== 'mija') || typeof texto !== 'string') return texto;
  if (trato === 'mija') for (const [m, f] of EN_FEMENINO) if (texto.includes(m)) texto = texto.split(m).join(f);
  if (!/mij[oa]/i.test(texto)) return texto;
  if (/mijo/i.test(texto) && /mija/i.test(texto)) return texto;
  const fin = trato === 'mija' ? 'a' : 'o', cambia = (t) => t.replace(/(^|[^\p{L}])(mij)[oa](?![\p{L}])/giu, (_m, antes, mij) => antes + mij + fin);
  let sal = '', i = 0;
  for (const m of texto.matchAll(CITA)) { sal += cambia(texto.slice(i, m.index)) + m[0]; i = m.index + m[0].length; }
  return sal + cambia(texto.slice(i));
}
/* Quién juega en Manejar, el Camino por México y la Barranca (pedido del dueño, dic 2026): el excursionista ('el') o la excursionista ('ella').
   Granma le dice «mijo» a él y «mija» a ella mientras se juega con esa figura; fuera del juego manda lo que la persona eligió en su perfil.
   Es solo de este teléfono (js/cuenta.js no la sube). Si nunca se eligió, sale la que va con el trato del perfil («mija» → ella). */
export const figuraJuego = () => (S.figura === 'ella' || S.figura === 'el' ? S.figura : S.perfil.trato === 'mija' ? 'ella' : 'el');
export function elegirFigura(q) { S.figura = q === 'ella' ? 'ella' : 'el'; guardar(); return S.figura; }
export const tratoDeFigura = (q) => (q === 'ella' ? 'mija' : 'mijo');
let tratoJuego = '';
/** Mientras una pantalla de juego está abierta, Granma trata a la persona según su figura ('mijo' | 'mija'); '' lo regresa al perfil. */
export function fijarTratoJuego(t) { tratoJuego = t === 'mijo' || t === 'mija' ? t : ''; }
export const tratoActual = () => tratoJuego || S.perfil.trato;
export const tratar = (texto) => tratarComo(texto, tratoActual());
/** Aplica el trato a todos los textos de un contenido ya cargado (historias, pláticas, recetas…). */
export function conTrato(o) {
  if (tratoActual() !== 'mijo' && tratoActual() !== 'mija') return o;
  if (typeof o === 'string') return tratar(o);
  if (Array.isArray(o)) return o.map(conTrato);
  if (o && typeof o === 'object') return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, conTrato(v)]));
  return o;
}
export const u = (es, en) => tratar(nat() === 'es' ? es : en);
export const Ln = (o) => o[nat()];      // texto en el idioma nativo
export const Lt = (o) => o[tgt()];      // texto en el idioma que aprende

/* Energía del día (tortillitas): 10 por día. Cada error se come una.
   Con MÁS de 10 errores la energía se agota: la lección o prueba se repite mañana (no se regenera durante el día). */
function sincronizarEnergia() {
  const hoy = fechaLocal(), v = S.vidas;
  if (!v || v.fecha !== hoy || typeof v.n !== 'number') { S.vidas = { n: MAX_VIDAS, fecha: hoy, agotada: false }; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* sin espacio */ } }
}
export function vidas() { sincronizarEnergia(); return S.vidas.n; }
export function sinEnergia() { sincronizarEnergia(); return !!S.vidas.agotada; }
/** Un error: se come una tortillita; si ya no quedaba ninguna (error n.º 11), la energía se agota por hoy. */
export function perderVida() { sincronizarEnergia(); if (S.vidas.n > 0) S.vidas.n -= 1; else S.vidas.agotada = true; guardar(); return S.vidas.n; }
/** Lo que hay que repetir mañana: { cap } o { prueba }, con su título. */
export function marcarRepetir(que) { S.repetir = { ...que, fecha: fechaLocal() }; guardar(); }
export function limpiarRepetir() { S.repetir = null; guardar(); }
/** true si lo pendiente de repetir es de un día anterior (hoy ya hay energía para hacerlo). */
export const tocaRepetir = () => !!S.repetir && S.repetir.fecha !== fechaLocal();

/* Racha diaria */
export function actividad() {
  const hoy = fechaLocal(), r = S.racha;
  if (r.ultimo === hoy) return;
  r.n = r.ultimo === ayer() ? r.n + 1 : 1; r.ultimo = hoy; guardar();
  revisarInsignias();
}
export const rachaVigente = () => (S.racha.ultimo === fechaLocal() || S.racha.ultimo === ayer() ? S.racha.n : 0);

/* XP */
const avisos = [];
export const alAviso = (fn) => avisos.push(fn);
const avisar = (tipo, datos) => avisos.forEach((f) => f(tipo, datos));
export function ganarXP(n) { S.xp += n; guardar(); actividad(); avisar('xp', n); return S.xp; }

/* Insignias */
export const INSIGNIAS = [
  { id: 'dia-festivo', emoji: '🍲', nombre: { es: 'Día festivo', en: 'Holiday' }, desc: { es: 'Cocina el pozole completo.', en: 'Cook the full pozole.' } },
  { id: 'maestro-mole', emoji: '🌶️', nombre: { es: 'Maestro del mole', en: 'Mole master' }, desc: { es: 'Cocina el mole poblano completo.', en: 'Cook the full mole poblano.' } },
  { id: 'racha-7', emoji: '🔥', nombre: { es: 'Racha de 7 días', en: '7-day streak' }, desc: { es: 'Practica 7 días seguidos.', en: 'Practice 7 days in a row.' } },
  { id: 'rey-cotorreo', emoji: '👑', nombre: { es: 'Rey del cotorreo', en: 'Chat king' }, desc: { es: 'Acierta 10 cotorreos.', en: 'Get 10 chats right.' } },
  { id: 'alumno-abuelo', emoji: '🎩', nombre: { es: 'Alumno del Abuelo', en: 'Grandpa\'s pupil' }, desc: { es: 'Entiende 10 consejos del Abuelo.', en: 'Understand 10 pieces of advice.' } },
  // El camino por México (#/camino): sellos del pasaporte
  { id: 'viajero', emoji: '🧳', nombre: { es: 'Viajero', en: 'Traveler' }, desc: { es: 'Consigue 5 sellos en El camino por México.', en: 'Earn 5 stamps on The road through Mexico.' } },
  { id: 'pasaporte', emoji: '🛂', nombre: { es: 'Pasaporte completo', en: 'Full passport' }, desc: { es: 'Sella las 20 paradas de la ruta por México.', en: 'Stamp all 20 stops on the route through Mexico.' } },
  // El reto de la vista 360 («Mirar alrededor»): 2 preguntas por monumento, opcional (no cuenta para el sello)
  { id: 'ojo-mirador', emoji: '👀', nombre: { es: 'Ojo de mirador', en: 'Lookout eye' }, desc: { es: 'Completa tu primer reto de la vista 360.', en: 'Finish your first 360 view challenge.' } },
  { id: 'guia-monumentos', emoji: '🏛️', nombre: { es: 'Guía de monumentos', en: 'Monument guide' }, desc: { es: 'Completa el reto de la vista 360 en todos los monumentos.', en: 'Finish the 360 view challenge at every monument.' } },
  { id: 'explorador', emoji: '🧭', nombre: { es: 'Explorador', en: 'Explorer' }, desc: { es: 'Consigue 10 sellos en pueblos y ciudades fuera de la ruta.', en: 'Earn 10 stamps in towns and cities off the route.' } },
];
export function darInsignia(id) {
  if (S.insignias[id]) return false;
  S.insignias[id] = fechaLocal(); guardar(); avisar('insignia', INSIGNIAS.find((i) => i.id === id)); return true;
}
export function revisarInsignias() {
  if (rachaVigente() >= 7) darInsignia('racha-7');
  if (Object.keys(S.cotorreos).length >= 10) darInsignia('rey-cotorreo');
  if (Object.keys(S.consejos).length >= 10) darInsignia('alumno-abuelo');
  for (const r of ['pozole', 'mole']) if (S.recetas[r]?.hecha) darInsignia(r === 'pozole' ? 'dia-festivo' : 'maestro-mole');
}

/* Misiones diarias */
export const MISIONES = [
  { id: 'm1', xp: 20, req: { palabras: 5, consejos: 1 }, texto: { es: 'Aprende 5 palabras y un consejo', en: 'Learn 5 words and one piece of advice' } },
  { id: 'm2', xp: 20, req: { retos: 1 }, texto: { es: 'Haz un reto de 60 segundos', en: 'Do a 60-second challenge' } },
  { id: 'm3', xp: 20, req: { cotorreos: 2 }, texto: { es: 'Cotorrea con 2 chistes de Granma', en: 'Chat with 2 of Granma\'s jokes' } },
  { id: 'm4', xp: 25, req: { lecciones: 1 }, texto: { es: 'Termina una lección', en: 'Finish a lesson' } },
  { id: 'm5', xp: 20, req: { pasos: 3 }, texto: { es: 'Completa 3 pasos de una receta', en: 'Complete 3 recipe steps' } },
  { id: 'm6', xp: 15, req: { biblia: 1 }, texto: { es: 'Lee un pasaje de la Biblia', en: 'Read a Bible passage' } },
  { id: 'm7', xp: 25, req: { pruebas: 1 }, texto: { es: 'Aprueba una prueba', en: 'Pass a quiz' } },
];
export function misionesDeHoy() {
  const d = numeroDeDia(), otros = MISIONES.slice(1);
  return [MISIONES[0], otros[d % otros.length], otros[(d + 2) % otros.length]];
}
function sincronizarMisiones() {
  const hoy = fechaLocal();
  if (S.misiones.fecha !== hoy) S.misiones = { fecha: hoy, prog: {}, cobradas: {} };
}
export function progresoMision(m) {
  sincronizarMisiones();
  const ks = Object.keys(m.req), hecho = ks.reduce((s, k) => s + Math.min(S.misiones.prog[k] || 0, m.req[k]), 0), total = ks.reduce((s, k) => s + m.req[k], 0);
  return { hecho, total, completa: ks.every((k) => (S.misiones.prog[k] || 0) >= m.req[k]), cobrada: !!S.misiones.cobradas[m.id] };
}
export function evento(nombre, cant = 1) {
  sincronizarMisiones();
  S.misiones.prog[nombre] = (S.misiones.prog[nombre] || 0) + cant;
  for (const m of misionesDeHoy()) {
    const p = progresoMision(m);
    if (p.completa && !p.cobrada) { S.misiones.cobradas[m.id] = true; S.xp += m.xp; avisar('mision', m); }
  }
  guardar();
}
