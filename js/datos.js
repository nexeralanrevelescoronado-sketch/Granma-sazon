// Carga de datos: primero lo que haya en Cache Storage (descargado), si no, la red.
import { conTrato, tratoActual } from './state.js';
// Contenido donde Granma le habla a la persona: ahí se aplica «mijo» o «mija» según lo que eligió. Los glosarios y la Biblia no se tocan.
const CON_TRATO = /data\/(historia\d?|consejos|cotorreo|recetas|platicas|coloquial|reglas|loteria|convivencia|convivir|camino|maestra-(?:encuesta|tobe|misiones|frases)|juegos-calle|rondas)\.json$/;
export class SinDescargar extends Error { constructor(ruta, paquete) { super('Sin descargar: ' + ruta); this.ruta = ruta; this.paquete = paquete; } }
const memo = new Map();
/** Olvida lo que ya se había leído (después de poner al día un paquete, para que la siguiente pantalla lea lo nuevo). */
export const olvidarDatos = () => { memo.clear(); conT.clear(); recetasRevisadas = false; };
// Lo que lleva trato se guarda tal cual llegó y, aparte, ya con «mijo» o «mija»: en los juegos el trato depende de quién juega (figuraJuego).
const conT = new Map();
function tratado(ruta, datos) {
  if (!CON_TRATO.test(ruta)) return datos;
  const k = `${tratoActual() || ''}|${ruta}`;
  const hay = conT.get(k);
  if (hay && hay.de === datos) return hay.val;   // si se volvió a leer el archivo (otro objeto), se vuelve a tratar
  const val = conTrato(datos); conT.set(k, { de: datos, val }); return val;
}
export async function cargarJSON(ruta, paquete) {
  if (memo.has(ruta)) return tratado(ruta, memo.get(ruta));
  let res;
  try { res = await fetch(ruta); } catch { throw new SinDescargar(ruta, paquete); }
  if (!res.ok) throw new SinDescargar(ruta, paquete);
  let datos; try { datos = await res.json(); } catch { throw new SinDescargar(ruta, paquete); }
  if (datos && datos.sinInternet) throw new SinDescargar(ruta, paquete);
  memo.set(ruta, datos); return tratado(ruta, datos);
}
export const historia = () => cargarJSON('data/historia.json', 'historia');
// La Historia 2 («Granma a los 25», capítulos 7 a 12) se quitó a pedido del dueño (dic 2026). Las demás conservan su número (3 y 4) para que
// sus direcciones (#/historia/3) y el avance guardado no cambien.
// Historia 3 («Las fiestas de mi familia»): capítulos 13 a 18.
export const historia3 = () => cargarJSON('data/historia3.json', 'historia');
// Historia 4 («Granma viaja por México»): capítulos 19 a 30, uno por cada ciudad o zona con recetas.
export const historia4 = () => cargarJSON('data/historia4.json', 'historia');
const CARGAS = { 1: historia, 3: historia3, 4: historia4 };
const LISTA = Object.values(CARGAS);
/** La historia número n (1, 3 o 4); cualquier otro número abre la Historia 1. */
export const historiaN = (n) => (Object.hasOwn(CARGAS, n) ? CARGAS[n] : historia)();
export const historias = () => Promise.all(LISTA.map((f) => f()));
/** El número de una historia («historia-3» → 3) y la dirección de su mapa. */
export const numeroDe = (h) => +String(h.id).split('-')[1] || 1;
export const mapaDe = (h) => (numeroDe(h) === 1 ? '#/historia' : `#/historia/${numeroDe(h)}`);
/** La historia a la que pertenece un capítulo (por su número). Si esa historia no está descargada, se sigue buscando en las demás. */
export async function historiaDe(capId) {
  let primera = null;
  for (const f of LISTA) { try { const h = await f(); primera ||= h; if (h.capitulos.some((c) => c.id === capId)) return h; } catch (e) { if (!primera) throw e; } }
  return primera;
}
export const coloquial = () => cargarJSON('data/coloquial.json');
export const reglas = () => cargarJSON('data/reglas.json');
export const platicas = () => cargarJSON('data/platicas.json');
/** Las recetas. Se comprueba una vez por visita que estén todas las que nombra la lista de regiones y temas: si falta alguna y hay internet, la copia
 *  guardada del paquete se refresca en el momento (una copia bajada hace días no las tiene), para que nadie vea «4 recetas» y encuentre una. */
let recetasRevisadas = false;
export async function recetas() {
  let lista = await cargarJSON('data/recetas.json', 'recetas');
  if (recetasRevisadas) return lista;
  recetasRevisadas = true;
  try {
    const g = await regiones(), ids = new Set(lista.map((r) => r.id));
    if ([...g.regiones, ...g.temas].some((x) => x.recetas.some((id) => !ids.has(id))) && await (await import('./descargas.js')).refrescarPaquete('recetas')) {
      memo.delete('data/recetas.json'); lista = await cargarJSON('data/recetas.json', 'recetas');
    }
  } catch { /* sin red o sin paquete: se queda con lo que hay */ }
  return lista;
}
/** Recetas por región y por tema (Guadalajara, aguas, pozoles…): cada grupo con la lista de ids de sus recetas. */
export const regiones = () => cargarJSON('data/regiones.json');
/** Lotería de Granma: sus 42 cartas propias, con su verso en español e inglés. */
export const loteria = () => cargarJSON('data/loteria.json');
export const convivencia = () => cargarJSON('data/convivencia.json');
// «Convivir con cariño»: lecciones para relacionarse mejor (escuchar, agradecer, pedir perdón, calmarse, decir que no…).
export const convivir = () => cargarJSON('data/convivir.json');
// «Granma maestra» (#/maestra): la encuesta «Conozcámonos», el laboratorio del To Be / Ser y estar, las 15 misiones y el banco de frases.
export const maestraEncuesta = () => cargarJSON('data/maestra-encuesta.json');
export const maestraTobe = () => cargarJSON('data/maestra-tobe.json');
export const maestraMisiones = () => cargarJSON('data/maestra-misiones.json');
export const maestraFrases = () => cargarJSON('data/maestra-frases.json');
export const juegosCalle = () => cargarJSON('data/juegos-calle.json');
export const rondas = () => cargarJSON('data/rondas.json');
// El camino por México (#/camino): la forma de los 32 estados y las 20 paradas de la ruta con los destinos y su contenido.
export const mapaMexico = () => cargarJSON('data/mapa-mexico.json');
export const camino = () => cargarJSON('data/camino.json');
// El Camino de las Escrituras (#/biblia/camino): la costa real de las tierras bíblicas y los 66 libros con sus lugares y fichas de estudio.
export const mapaEscrituras = () => cargarJSON('data/mapa-escrituras.json');
export const escrituras = () => cargarJSON('data/escrituras.json');
export const consejos = () => cargarJSON('data/consejos.json', 'consejos');
export const cotorreos = () => cargarJSON('data/cotorreo.json', 'cotorreo');
export const paquetes = () => cargarJSON('data/paquetes.json');
