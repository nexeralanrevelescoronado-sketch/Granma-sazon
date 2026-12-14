// «El memorama de Granma»: la sexta maquinita de la Dulcería (SPEC-manejo-memorama). Un memorama propio para aprender las palabras del
// mercado en los dos idiomas: se voltean dos cartas y, si son pareja, se quedan destapadas. Son tres rondas que van subiendo:
//   1. «Con dibujos» (6 pares): las dos cartas traen el mismo dibujo, una con la palabra en el idioma que aprendes y otra en el tuyo.
//   2. «Dibujo y palabra» (8 pares): una carta trae solo el dibujo y su pareja, solo la palabra en el idioma que aprendes.
//   3. «Puras palabras» (8 pares): una carta en un idioma y su pareja en el otro; el dibujo sale al hacer el par.
// Aquí nadie pierde y no hay prisa: no hay corazones ni reloj. Los puntos premian la memoria: cada par, los pares seguidos y, al cerrar la
// ronda, un bono que baja un poquito cada vez que se voltea una carta que YA se había visto y no era (explorar cartas nuevas nunca resta).
// Una vez por ronda se puede echar un ojito (👀): se destapan todas un momento.
// Lógica PURA y con semilla: sin DOM; la vista dibuja y la prueba juega sin navegador. Las palabras y sus dibujos son los 16 productos del
// marchante (`marchante.js` y `marchante-dibujos.js`). Cuesta una ficha de $1 del domingo, como las demás maquinitas.
import { azar, juegoDe } from './maquinitas.js';
import { PRODUCTOS } from './marchante.js';

/** `cierra`: segundos que se ven dos cartas que no son pareja antes de voltearse solas. `doble`: en ese primer ratito, volver a tocar
 *  una de las dos no hace nada (así un toque doble sin querer no las esconde antes de verlas). `ojito`: lo que dura el ojito. `pasa`: lo que se
 *  ve la mesa completa al cerrar una ronda. `filas`: la mesa siempre va en dos filas (cabe con el teléfono acostado). */
export const MEMORAMA = { cierra: 1.2, doble: 0.35, ojito: 2.4, pasa: 1.1, filas: 2 };
/** Los puntos: cada par, cada par seguido, el bono de memoria de la ronda (menos `fallo` por cada descuido) y no usar el ojito. */
export const PREMIOS = { par: 10, seguido: 5, memoria: 30, fallo: 3, sinOjito: 10 };

/** Nombre, lo que dice Granma y cómo se juega: lo mismo que se lee en la hoja de la Dulcería (`JUEGOS` en maquinitas.js). */
export const MEMORAMA_TXT = juegoDe('memorama');

export const RONDAS = [
  {
    id: 'dibujos', pares: 6, nombre: { es: 'Con dibujos', en: 'With pictures' },
    cuento: { es: 'Empezamos fácil, mijo: las dos cartas traen el mismo dibujo. Fíjate cómo se dice en los dos idiomas.', en: 'We start easy, mijo: both cards have the same picture. Notice how it’s said in both languages.' },
  },
  {
    id: 'mixto', pares: 8, nombre: { es: 'Dibujo y palabra', en: 'Picture and word' },
    cuento: { es: 'Ahora una carta trae el dibujo y su pareja trae la palabra. Acuérdate dónde quedó cada una, mijo.', en: 'Now one card has the picture and its match has the word. Remember where each one is, mijo.' },
  },
  {
    id: 'palabras', pares: 8, nombre: { es: 'Puras palabras', en: 'Just words' },
    cuento: { es: 'Ya sin dibujos, mijo: una carta en español y su pareja en inglés. Tú puedes, sin prisa.', en: 'No pictures now, mijo: one card in Spanish and its match in English. You can do it, no rush.' },
  },
];
/** Todos los pares de una partida completa. */
export const TOTAL_PARES = RONDAS.reduce((n, r) => n + r.pares, 0);

/**
 * Lo que enseña una carta por delante según la ronda y su lado ('a' o 'b'): `dibujo` (lleva el dibujo) y `texto`, en qué idioma va su
 * palabra: 'meta' (el que se aprende), 'propio' (el de la persona) o null (sin palabra).
 */
export function caraDe(modo, lado) {
  if (modo === 'dibujos') return { dibujo: true, texto: lado === 'a' ? 'meta' : 'propio' };
  if (modo === 'mixto') return lado === 'a' ? { dibujo: true, texto: null } : { dibujo: false, texto: 'meta' };
  return { dibujo: false, texto: lado === 'a' ? 'meta' : 'propio' };
}

function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Las palabras de cada ronda: entre las tres salen los 16 productos (la tercera repasa seis de las anteriores). */
function palabrasDe(st, n) {
  const b = st.baraja, a = RONDAS[0].pares, c = a + RONDAS[1].pares;
  if (n === 0) return b.slice(0, a);
  if (n === 1) return b.slice(a, c);
  const resto = b.slice(c);
  return resto.concat(revolver(st.r, b.slice(0, c)).slice(0, RONDAS[2].pares - resto.length));
}

/** Reparte la mesa de la ronda `st.ronda`: dos cartas por palabra (lado 'a' y lado 'b'), revueltas y boca abajo. */
function repartir(st) {
  const ids = palabrasDe(st, st.ronda);
  const cartas = revolver(st.r, ids.flatMap((id) => [{ id, lado: 'a' }, { id, lado: 'b' }]));
  st.cartas = cartas.map((c, n) => ({ n, id: c.id, lado: c.lado, arriba: false, hecha: false, vista: false }));
  st.abiertas = []; st.espera = 0; st.ojito = 0; st.pasa = 0; st.ojitoUsado = false;
  st.racha = 0; st.pares = 0; st.intentos = 0; st.fallos = 0;
}

/** Una partida nueva: empieza en el cuento de la primera ronda (la vista lo enseña y luego llama a `empezarRonda`). */
export function crearMemorama(semilla = 1) {
  const r = azar(semilla);
  const st = {
    juego: 'memorama', r, baraja: revolver(r, PRODUCTOS.map((p) => p.id)), ronda: 0, fase: 'cuento', cartas: [], abiertas: [],
    espera: 0, ojito: 0, pasa: 0, ojitoUsado: false, puntos: 0, racha: 0, pares: 0, intentos: 0, fallos: 0, t: 0,
    rondas: 0, paresTotal: 0, intentosTotal: 0, fallosTotal: 0, ojitos: 0, aprendidas: [], eventos: [], fin: false, gano: false,
  };
  repartir(st);
  st.eventos.push({ tipo: 'cuento', ronda: 0 });
  return st;
}

/** Del cuento a la mesa. */
export function empezarRonda(st) { if (!st.fin && st.fase === 'cuento') { st.fase = 'juego'; st.eventos.push({ tipo: 'empieza', ronda: st.ronda }); } return st; }

/** ¿Se ve la carta `k` por delante ahorita? (hecha, volteada o durante el ojito). */
export const seVe = (st, k) => { const c = st.cartas[k]; return !!c && (c.hecha || c.arriba || st.ojito > 0); };
/** La pareja de la carta `k` (su posición en la mesa). */
export const parejaDe = (st, k) => { const c = st.cartas[k]; return c ? st.cartas.findIndex((o) => o.id === c.id && o.n !== c.n) : -1; };

/** Voltea boca abajo las dos que no eran pareja. */
function cerrar(st) {
  if (st.abiertas.length < 2) return;
  const ks = st.abiertas.slice();
  for (const k of ks) st.cartas[k].arriba = false;
  st.abiertas = []; st.espera = 0;
  st.eventos.push({ tipo: 'cierra', ks });
}

function cerrarRonda(st) {
  const memoria = Math.max(0, PREMIOS.memoria - PREMIOS.fallo * st.fallos), sinOjito = st.ojitoUsado ? 0 : PREMIOS.sinOjito;
  st.puntos += memoria + sinOjito;
  st.rondas += 1;
  st.fase = 'gana'; st.pasa = MEMORAMA.pasa;
  st.eventos.push({ tipo: 'ronda', ronda: st.ronda, pares: st.pares, intentos: st.intentos, fallos: st.fallos, memoria, sinOjito, bono: memoria + sinOjito });
}

/**
 * Voltea la carta `k`. Con dos volteadas se compara: si son pareja se quedan (`par`); si no, se ven un momento y se voltean solas (`no`),
 * o antes si se toca otra (si se toca una de esas dos, se queda ella como la primera del siguiente intento). Un «descuido» (`fallo`) es solo voltear una que ya se había visto y no era, o no ir por la pareja que ya se
 * había visto: con buena memoria siempre se puede cerrar la ronda sin ninguno. → true si la carta se volteó.
 */
export function voltear(st, k) {
  if (st.fin || st.fase !== 'juego' || st.ojito > 0) return false;
  const c = st.cartas[k];
  if (!c || c.hecha) return false;
  if (st.abiertas.length === 2) {
    if (c.arriba && st.espera > MEMORAMA.cierra - MEMORAMA.doble) return false;
    cerrar(st);
  }
  if (c.arriba) return false;
  c.arriba = true; st.abiertas.push(k);
  st.eventos.push({ tipo: 'voltea', k, id: c.id, lado: c.lado });
  if (st.abiertas.length < 2) return true;
  const [ka] = st.abiertas, a = st.cartas[ka];
  st.intentos += 1; st.intentosTotal += 1;
  if (a.id === c.id) {
    a.hecha = c.hecha = true; a.arriba = c.arriba = false; a.vista = c.vista = true;
    st.abiertas = [];
    st.pares += 1; st.paresTotal += 1; st.racha += 1;
    const puntos = PREMIOS.par + (st.racha >= 2 ? PREMIOS.seguido : 0);
    st.puntos += puntos;
    if (!st.aprendidas.includes(c.id)) st.aprendidas.push(c.id);
    st.eventos.push({ tipo: 'par', id: c.id, ks: [ka, k], puntos, racha: st.racha });
    if (st.pares >= RONDAS[st.ronda].pares) cerrarRonda(st);
  } else {
    const fallo = c.vista || st.cartas[parejaDe(st, ka)].vista;
    if (fallo) { st.fallos += 1; st.fallosTotal += 1; }
    a.vista = c.vista = true;
    st.racha = 0; st.espera = MEMORAMA.cierra;
    st.eventos.push({ tipo: 'no', ks: [ka, k], ids: [a.id, c.id], fallo, n: st.intentos });
  }
  return true;
}

/** El ojito: una vez por ronda se destapan todas un momento (no cuenta como haberlas visto; solo se pierde el bono de «sin ojito»). */
export function mirar(st) {
  if (st.fin || st.fase !== 'juego' || st.ojitoUsado || st.ojito > 0) return false;
  cerrar(st);
  st.ojitoUsado = true; st.ojitos += 1; st.ojito = MEMORAMA.ojito;
  st.eventos.push({ tipo: 'ojito' });
  return true;
}

/** El tiempo: solo mueve los relojitos (voltear solas las que no eran, tapar después del ojito y pasar de ronda). Nunca corre en contra. */
export function pasoMemorama(st, dt) {
  if (st.fin || !(dt > 0)) return st;
  if (st.fase === 'juego') {
    st.t += dt;
    if (st.ojito > 0) { st.ojito = Math.max(0, st.ojito - dt); if (st.ojito === 0) st.eventos.push({ tipo: 'tapa' }); }
    else if (st.espera > 0) { st.espera -= dt; if (st.espera <= 0) cerrar(st); }
  } else if (st.fase === 'gana') {
    st.pasa -= dt;
    if (st.pasa <= 0) {
      if (st.ronda < RONDAS.length - 1) { st.ronda += 1; repartir(st); st.fase = 'cuento'; st.eventos.push({ tipo: 'cuento', ronda: st.ronda }); }
      else { st.fase = 'fin'; st.fin = true; st.gano = true; st.eventos.push({ tipo: 'fin', puntos: st.puntos }); }
    }
  }
  return st;
}

// ---------------------------------------------------------------------------------------------------- lo que dice Granma

/** Cuando dos no son pareja: Granma anima y recuerda el truco (se turnan). Nunca regaña. */
export const ANIMOS = [
  { es: 'No son pareja. ¡Acuérdate dónde quedaron!', en: 'Not a match. Remember where they are!' },
  { es: 'Casi, mijo. Ya sabes dónde están esas dos.', en: 'Almost, mijo. Now you know where those two are.' },
  { es: 'Esas no van juntas. Sin prisa, mijo.', en: 'Those don’t go together. No rush, mijo.' },
];
/** Lo que se dice en cada caso, en los dos idiomas (la vista elige). */
export function dichoDe(e) {
  if (e.tipo === 'par') return e.racha >= 2 ? { es: `¡Pareja! Van ${e.racha} seguidas.`, en: `A match! That’s ${e.racha} in a row.` } : { es: '¡Pareja!', en: 'A match!' };
  if (e.tipo === 'no') return ANIMOS[(e.n || 0) % ANIMOS.length];
  if (e.tipo === 'ojito') return { es: 'Un ojito, mijo: míralas bien.', en: 'A quick peek, mijo: look closely.' };
  if (e.tipo === 'empieza') return { es: 'Voltea dos cartas.', en: 'Flip two cards.' };
  return { es: '', en: '' };
}

/** La cuenta de la ronda que se cerró (sale arriba del cuento de la siguiente). */
export function cuentaDe(e) {
  const n = e.ronda + 1, ojoEs = e.sinOjito ? ` · sin ojito +${e.sinOjito}` : '', ojoEn = e.sinOjito ? ` · no peek +${e.sinOjito}` : '';
  return {
    es: `Ronda ${n}: ${e.pares} pares en ${e.intentos} intentos · memoria +${e.memoria}${ojoEs}`,
    en: `Round ${n}: ${e.pares} pairs in ${e.intentos} tries · memory +${e.memoria}${ojoEn}`,
  };
}

/** Lo que dice Granma al terminar. Siempre se termina con todos los pares: aquí nadie pierde. */
export function alTerminarMemorama(puntos, nuevo, fallos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. ¡Qué memoria tienes!`, en: `New record, mijo! ${puntos} points. What a memory you have!` };
  if (!fallos) return { es: `¡No se te fue ni una, mijo! ${puntos} puntos. Tienes memoria de elefante.`, en: `You didn’t miss a single one, mijo! ${puntos} points. You have the memory of an elephant.` };
  return { es: `¡Muy bien, mijo! ${puntos} puntos y todas las parejas. Cada vez te acuerdas de más palabras.`, en: `Very good, mijo! ${puntos} points and every match. You remember more words every time.` };
}
