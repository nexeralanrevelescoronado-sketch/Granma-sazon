// Jugar juntos: quiénes juegan, a quién le toca y cuánto lleva cada quien. Es el «pasa el teléfono» de la app: sirve para cualquier juego
// (los de la pantalla y los de la vida real). Aquí solo hay lógica pura; la pantalla está en js/vistas/juntos.js.
// Los apodos y el marcador se guardan solo en este teléfono, en una casilla aparte (`granma:juntos`) y NO dentro del avance: así nunca
// viajan a la cuenta con Google ni a ningún servidor (son apodos de otras personas). «Borrar mi progreso» también los borra.

export const MIN_JUGADORES = 2, MAX_JUGADORES = 8, MAX_APODO = 14, MAX_PUNTOS = 999;
// Lo que no se ve y estorba: controles, guion blando, espacio de ancho cero y marcas de dirección (cambiarían el orden de lo que se lee al lado).
// Los unidores (U+200C y U+200D) se quedan: hay nombres y emojis que los necesitan.
const INVISIBLES = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const MEDIOS = /[\uD800-\uDBFF][\uDC00-\uDFFF]|[\uD800-\uDFFF]/g;      // un emoji partido a la mitad (se quita la mitad suelta; el par completo se queda)
/** Las «letras» como las ve la persona: un emoji o una letra con acento cuentan como una (si el teléfono no sabe contarlas así, por símbolo). */
const letras = (t) => (typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].map((x) => x.segment) : Array.from(t));
/** Un apodo limpio: sin símbolos de HTML ni caracteres invisibles, sin espacios de más, corto y con algo que se vea (si no, queda vacío). */
export const limpiaApodo = (t) => {
  const s = String(t ?? '').normalize('NFC').replace(MEDIOS, (m) => (m.length === 2 ? m : '')).replace(INVISIBLES, '').replace(/[<>&"'`]/g, '').replace(/\s+/g, ' ').trim();
  const corto = letras(s).slice(0, MAX_APODO).join('').trim();
  return /[\p{L}\p{N}\p{S}\p{P}]/u.test(corto) ? corto : '';
};
const igual = (a, b) => a.toLocaleLowerCase('es') === b.toLocaleLowerCase('es');

/** Devuelve el estado de «jugar juntos» ya sano (lo que venga dañado se descarta): { jugadores, puntos, turno, inicio, ronda }.
 *  `turno` es a quién le toca; `inicio`, quién empezó esta ronda (para que la siguiente la empiece otra persona). */
export function sano(j) {
  const vistos = [], jugadores = [];
  for (const x of Array.isArray(j?.jugadores) ? j.jugadores : []) { const a = limpiaApodo(typeof x === 'string' ? x : ''); if (a && !vistos.some((v) => igual(v, a)) && jugadores.length < MAX_JUGADORES) { vistos.push(a); jugadores.push(a); } }
  const puntos = jugadores.map((_, i) => { const p = Array.isArray(j?.puntos) ? j.puntos[i] : 0; return Number.isInteger(p) && p >= 0 && p <= MAX_PUNTOS ? p : 0; });
  const lugar = (x) => (Number.isInteger(x) && x >= 0 && x < jugadores.length ? x : 0);
  return { jugadores, puntos, turno: lugar(j?.turno), inicio: lugar(j?.inicio), ronda: Number.isInteger(j?.ronda) && j.ronda >= 1 && j.ronda <= 9999 ? j.ronda : 1 };
}
/** Agrega a alguien. Devuelve { j, motivo }: motivo es '' si entró, o 'vacio' | 'repetido' | 'lleno'. */
export function agregar(j0, apodo) {
  const j = sano(j0), a = limpiaApodo(apodo);
  if (!a) return { j, motivo: 'vacio' }; if (j.jugadores.some((x) => igual(x, a))) return { j, motivo: 'repetido' }; if (j.jugadores.length >= MAX_JUGADORES) return { j, motivo: 'lleno' };
  return { j: { ...j, jugadores: [...j.jugadores, a], puntos: [...j.puntos, 0] }, motivo: '' };
}
/** Quita a quien está en el lugar i; el turno (y quién empezó la ronda) se quedan en la misma persona, o en la que sigue si era ella quien se fue. */
export function quitar(j0, i) {
  const j = sano(j0); if (!(Number.isInteger(i) && i >= 0 && i < j.jugadores.length)) return j;
  const jugadores = j.jugadores.filter((_, k) => k !== i), puntos = j.puntos.filter((_, k) => k !== i);
  const mueve = (x) => (!jugadores.length ? 0 : i < x ? x - 1 : x % jugadores.length);
  return { ...j, jugadores, puntos, turno: mueve(j.turno), inicio: mueve(j.inicio) };
}
export const hayPartida = (j) => sano(j).jugadores.length >= MIN_JUGADORES;
/** Pasa el turno (d = 1) o lo regresa (d = -1), dando la vuelta. */
export function pasarTurno(j0, d = 1) { const j = sano(j0), n = j.jugadores.length; return n ? { ...j, turno: ((j.turno + d) % n + n) % n } : j; }
/** Sortea quién empieza (esa persona queda como la que abrió la ronda). `azar` es una función como Math.random (se puede fijar en las pruebas). */
export function sortear(j0, azar = Math.random) { const j = sano(j0), n = j.jugadores.length; if (!n) return j; const t = Math.min(n - 1, Math.floor(azar() * n)); return { ...j, turno: t, inicio: t }; }
/** Suma (o quita) puntos a alguien; nunca baja de 0. */
export function sumar(j0, i, d = 1) { const j = sano(j0); if (!(i >= 0 && i < j.jugadores.length)) return j; const puntos = j.puntos.slice(); puntos[i] = Math.min(MAX_PUNTOS, Math.max(0, puntos[i] + d)); return { ...j, puntos }; }
/** Quiénes van ganando (lugares): vacío si nadie tiene puntos; varios si hay empate. */
export function punteros(j0) { const j = sano(j0), max = Math.max(0, ...j.puntos); return max > 0 ? j.puntos.map((p, i) => (p === max ? i : -1)).filter((i) => i >= 0) : []; }
/** Otra ronda: el marcador vuelve a cero y empieza quien sigue de quien empezó la anterior (así no empieza siempre la misma persona). */
export function otraRonda(j0) { const j = sano(j0), n = j.jugadores.length, inicio = n ? (j.inicio + 1) % n : 0; return { ...j, puntos: j.jugadores.map(() => 0), ronda: j.ronda + 1, turno: inicio, inicio }; }
/** Escoge un elemento de una lista (con `azar` como Math.random), sin repetir el anterior si se puede. */
export function escoger(lista, azar = Math.random, anterior = -1) { const n = lista.length; if (!n) return -1; let i = Math.min(n - 1, Math.floor(azar() * n)); if (n > 1 && i === anterior) i = (i + 1) % n; return i; }
/** Pone el nombre en una frase con {nombre}. */
export const conNombre = (texto, nombre) => String(texto).split('{nombre}').join(nombre);

/* Guardado: una casilla propia del teléfono, fuera del avance que se sincroniza con la cuenta. */
export const CLAVE = 'granma:juntos';
const caja = (a) => a || globalThis.localStorage;
export function leer(almacen) { try { return sano(JSON.parse(caja(almacen).getItem(CLAVE))); } catch { return sano(null); } }
export function escribir(j, almacen) { const limpio = sano(j); try { caja(almacen).setItem(CLAVE, JSON.stringify(limpio)); } catch { /* sin espacio o modo privado: la partida sigue en memoria */ } return limpio; }
export function olvidar(almacen) { try { caja(almacen).removeItem(CLAVE); } catch { /* nada que borrar */ } }
