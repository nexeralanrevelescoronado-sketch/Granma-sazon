// «La lotería del marchante» en la Fonda del mercado (SPEC-manejo-marchante): el marchante canta lo que vende en el idioma que aprendes y
// tú lo buscas en tu tabla de 3×3 y le pones su frijolito; si no está en tu tabla, «No lo tengo». Tres en línea dan más puntos y la tabla
// llena es ¡Lotería! Lógica pura y con semilla: la vista dibuja y la prueba juega sin navegador. Cuesta una ficha de $1 del domingo, como
// las maquinitas (misma ficha y mismas marcas). Los dibujos de los productos son propios (SVG en la vista).
import { azar } from './maquinitas.js';

/** Lo que vende el marchante. Se canta como en la lotería, con su artículo («el jitomate» / "the tomato"); `sola` es la palabra suelta. */
export const PRODUCTOS = [
  { id: 'jitomate', es: 'el jitomate', en: 'the tomato', sola: { es: 'jitomate', en: 'tomato' } },
  { id: 'cebolla', es: 'la cebolla', en: 'the onion', sola: { es: 'cebolla', en: 'onion' } },
  { id: 'aguacate', es: 'el aguacate', en: 'the avocado', sola: { es: 'aguacate', en: 'avocado' } },
  { id: 'chile', es: 'el chile', en: 'the chili pepper', sola: { es: 'chile', en: 'chili pepper' } },
  { id: 'elote', es: 'el elote', en: 'the corn', sola: { es: 'elote', en: 'corn' } },
  { id: 'frijoles', es: 'los frijoles', en: 'the beans', sola: { es: 'frijoles', en: 'beans' } },
  { id: 'limon', es: 'el limón', en: 'the lime', sola: { es: 'limón', en: 'lime' } },
  { id: 'naranja', es: 'la naranja', en: 'the orange', sola: { es: 'naranja', en: 'orange' } },
  { id: 'platano', es: 'el plátano', en: 'the banana', sola: { es: 'plátano', en: 'banana' } },
  { id: 'sandia', es: 'la sandía', en: 'the watermelon', sola: { es: 'sandía', en: 'watermelon' } },
  { id: 'zanahoria', es: 'la zanahoria', en: 'the carrot', sola: { es: 'zanahoria', en: 'carrot' } },
  { id: 'papa', es: 'la papa', en: 'the potato', sola: { es: 'papa', en: 'potato' } },
  { id: 'huevos', es: 'los huevos', en: 'the eggs', sola: { es: 'huevos', en: 'eggs' } },
  { id: 'queso', es: 'el queso', en: 'the cheese', sola: { es: 'queso', en: 'cheese' } },
  { id: 'pan', es: 'el pan', en: 'the bread', sola: { es: 'pan', en: 'bread' } },
  { id: 'flores', es: 'las flores', en: 'the flowers', sola: { es: 'flores', en: 'flowers' } },
];
export const producto = (id) => PRODUCTOS.find((p) => p.id === id) || null;

/** `dur`: segundos de partida. `extras`: cartas del mazo que NO están en tu tabla. `tiempo`: segundos para cada carta (baja con los aciertos
 *  hasta `tiempoMin`). `pausa`: lo que se ve la respuesta antes de la siguiente carta; `pausaLoteria`, al llenar la tabla. */
export const MARCHANTE = { dur: 90, lado: 3, extras: 3, tiempo: 7, tiempoMin: 3.6, pausa: 0.9, pausaMal: 1.7, pausaLoteria: 2.2 };
export const PREMIOS = { carta: 10, rapido: 5, racha: 5, linea: 15, loteria: 40 };

/** Las 8 líneas de la tabla de 3×3 (filas, columnas y diagonales), por posición. */
export const LINEAS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

export const MARCHANTE_TXT = {
  nombre: { es: 'La lotería del marchante', en: 'The vendor’s lotería' },
  granma: { es: 'Vamos al mercado, mijo. El marchante canta lo que vende: búscalo en tu tabla y ponle su frijolito.', en: 'Let’s go to the market, mijo. The vendor calls out what he sells: find it on your board and mark it with a bean.' },
  como: { es: 'Toca en tu tabla lo que canta el marchante. Si no lo tienes, toca «No lo tengo». Tres en línea dan más puntos y la tabla llena es ¡Lotería!', en: 'Tap on your board what the vendor calls. If you don’t have it, tap “I don’t have it”. Three in a row give more points and a full board is Lotería!' },
};

/** Lo que dice el marchante cuando aciertas (se turnan). */
export const BRAVOS = [
  { es: '¡Eso es!', en: 'That’s it!' },
  { es: '¡Muy bien!', en: 'Very good!' },
  { es: '¡Ahí está!', en: 'There it is!' },
];
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Lo que dice el marchante en cada caso, en los dos idiomas (la vista elige). Siempre nombra lo que cantó: así se aprende también al fallar. */
export function dicho(e, aciertos = 0) {
  const c = producto(e.id), t = e.tocada ? producto(e.tocada) : null;
  switch (e.tipo) {
    case 'bien': return e.i < 0 ? { es: '¡Cierto! No estaba en tu tabla.', en: 'Right! It wasn’t on your board.' } : BRAVOS[aciertos % BRAVOS.length];
    case 'mal':
      if (!t) return { es: `Sí está en tu tabla: ${c.es}.`, en: `It is on your board: ${c.en}.` };
      return e.donde < 0 ? { es: `Tocaste ${t.es}. Canté ${c.es}, y no está en tu tabla.`, en: `You tapped ${t.en}. I called ${c.en}, and it isn’t on your board.` }
        : { es: `Tocaste ${t.es}. Canté ${c.es}.`, en: `You tapped ${t.en}. I called ${c.en}.` };
    case 'paso': return { es: `Se fue ${c.es}. Al rato vuelve.`, en: `${capital(c.en)} went by. It will come back.` };
    case 'linea': return { es: '¡Línea!', en: 'A line!' };
    case 'loteria': return { es: '¡Lotería!', en: 'Lotería!' };
    default: return null;
  }
}

/** Lo que dice Granma al terminar (nunca regaña). */
export function alTerminarMarchante(puntos, nuevo, tablas, aciertos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${aciertos} ${aciertos === 1 ? 'carta' : 'cartas'} bien puestas. Ya puedes ir al mercado sin lista.`, en: `New record, mijo! ${aciertos} ${aciertos === 1 ? 'card' : 'cards'} well placed. You can go to the market without a list now.` };
  if (tablas >= 1) return { es: `¡Lotería, mijo! Llenaste ${tablas === 1 ? 'una tabla' : `${tablas} tablas`}. Qué buen oído tienes.`, en: `Lotería, mijo! You filled ${tablas === 1 ? 'one board' : `${tablas} boards`}. What a good ear you have.` };
  if (aciertos >= 4) return { es: `¡Muy bien, mijo! ${aciertos} cartas. Cada vez las encuentras más rápido.`, en: `Very good, mijo! ${aciertos} cards. You find them faster every time.` };
  return { es: 'Así se empieza, mijo. Escucha con calma y la otra te sale mejor.', en: 'That’s how you start, mijo. Listen calmly and the next one will go better.' };
}

// ---------------------------------------------------------------------------------------------------- la partida

function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/** Segundos para encontrar cada carta: baja poco a poco con los aciertos. */
export const tiempoDe = (aciertos) => Math.max(MARCHANTE.tiempoMin, MARCHANTE.tiempo - aciertos * 0.2);

export function crearMarchante(semilla = 1) {
  const st = { juego: 'marchante', r: azar(semilla), t: 0, dur: MARCHANTE.dur, puntos: 0, racha: 0, aciertos: 0, errores: 0, tablas: 0, lineas: 0, fin: false,
    eventos: [], aprendidas: [], oidas: [], tabla: [], marcadas: [], hechas: [], mazo: [], carta: null, ayuda: false, tCarta: 0, tCartaTotal: 1, espera: 0, nueva: false };
  nuevaTabla(st);
  siguiente(st);
  return st;
}

/** Tabla nueva: 9 productos (primero los que no salieron en la tabla anterior) y un mazo con esos 9 más 3 que no tienes, revueltos. */
function nuevaTabla(st) {
  const antes = new Set(st.tabla), ids = PRODUCTOS.map((p) => p.id);
  const orden = [...revolver(st.r, ids.filter((id) => !antes.has(id))), ...revolver(st.r, ids.filter((id) => antes.has(id)))];
  const n = MARCHANTE.lado * MARCHANTE.lado;
  st.tabla = revolver(st.r, orden.slice(0, n));
  st.marcadas = st.tabla.map(() => false);
  st.hechas = [];
  st.mazo = revolver(st.r, [...st.tabla, ...orden.slice(n, n + MARCHANTE.extras)]);
  st.eventos.push({ tipo: 'tabla' });
}

/** El marchante canta la siguiente carta del mazo. La primera vez que se oye una palabra en la partida va con su ayuda (la traducción). */
function siguiente(st) {
  if (!st.mazo.length) st.mazo = revolver(st.r, st.tabla.filter((_, i) => !st.marcadas[i])); // nunca se queda callado
  st.carta = st.mazo.shift();
  st.ayuda = !st.oidas.includes(st.carta);
  if (st.ayuda) st.oidas.push(st.carta);
  st.tCartaTotal = st.tCarta = tiempoDe(st.aciertos);
  st.eventos.push({ tipo: 'carta', id: st.carta, ayuda: st.ayuda });
}

function resolver(st, pausa) { st.carta = null; st.espera = pausa; }
function premiar(st) {
  st.racha += 1; st.aciertos += 1;
  return PREMIOS.carta + (st.tCarta / st.tCartaTotal > 0.5 ? PREMIOS.rapido : 0) + (st.racha >= 3 ? PREMIOS.racha : 0);
}
function aprender(st, id) { if (!st.aprendidas.includes(id)) st.aprendidas.push(id); }

/** Avanza el tiempo. Entre carta y carta hay una pausa corta para ver la respuesta; si se acaba el tiempo de una carta, se va (y si estaba
 *  en tu tabla, vuelve al final del mazo). */
export function pasoMarchante(st, dt) {
  if (st.fin) return st;
  st.t = Math.min(st.dur, st.t + dt);
  if (st.t >= st.dur) { st.fin = true; st.carta = null; st.eventos.push({ tipo: 'fin' }); return st; }
  if (st.carta === null) {
    st.espera -= dt;
    if (st.espera <= 0) { if (st.nueva) { st.nueva = false; nuevaTabla(st); } siguiente(st); }
    return st;
  }
  st.tCarta -= dt;
  if (st.tCarta <= 0) {
    const id = st.carta, donde = st.tabla.indexOf(id);
    if (donde >= 0) { st.racha = 0; st.mazo.push(id); st.eventos.push({ tipo: 'paso', id, donde }); resolver(st, MARCHANTE.pausaMal); }
    else { st.eventos.push({ tipo: 'nada', id }); resolver(st, 0.35); } // no estaba en tu tabla: dejarla pasar está bien (sin puntos)
  }
  return st;
}

/** Tocar una casilla de la tabla (0 a 8). Una casilla ya marcada no hace nada. */
export function tocar(st, i) {
  if (st.fin || st.carta === null || !(i >= 0 && i < st.tabla.length) || st.marcadas[i]) return null;
  const id = st.carta, tocada = st.tabla[i], donde = st.tabla.indexOf(id);
  if (tocada !== id) {
    st.racha = 0; st.errores += 1;
    if (donde >= 0) st.mazo.push(id);
    const e = { tipo: 'mal', id, tocada, i, donde };
    st.eventos.push(e); resolver(st, MARCHANTE.pausaMal);
    return e;
  }
  const premio = premiar(st);
  st.marcadas[i] = true; aprender(st, id);
  const lineas = LINEAS.map((l, k) => (!st.hechas.includes(k) && l.every((c) => st.marcadas[c]) ? k : -1)).filter((k) => k >= 0);
  st.hechas.push(...lineas); st.lineas += lineas.length;
  const loteria = st.marcadas.every(Boolean);
  if (loteria) { st.tablas += 1; st.nueva = true; }
  const total = premio + lineas.length * PREMIOS.linea + (loteria ? PREMIOS.loteria : 0);
  st.puntos += total;
  const e = { tipo: 'bien', id, i, premio: total, lineas, loteria };
  st.eventos.push(e); resolver(st, loteria ? MARCHANTE.pausaLoteria : MARCHANTE.pausa);
  return e;
}

/** «No lo tengo»: bien si la carta no está en tu tabla; si sí está, el marchante te la enseña y vuelve al mazo. */
export function noTengo(st) {
  if (st.fin || st.carta === null) return null;
  const id = st.carta, donde = st.tabla.indexOf(id);
  if (donde >= 0 && !st.marcadas[donde]) {
    st.racha = 0; st.errores += 1; st.mazo.push(id);
    const e = { tipo: 'mal', id, tocada: null, i: -1, donde };
    st.eventos.push(e); resolver(st, MARCHANTE.pausaMal);
    return e;
  }
  const premio = premiar(st);
  st.puntos += premio; aprender(st, id);
  const e = { tipo: 'bien', id, i: -1, premio, lineas: [], loteria: false };
  st.eventos.push(e); resolver(st, MARCHANTE.pausa);
  return e;
}
