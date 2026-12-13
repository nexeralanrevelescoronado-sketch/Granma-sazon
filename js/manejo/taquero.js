// «¡Arma el taco!» en el Puesto de tacos (SPEC-manejo-taquero): llega un cliente, pide su taco en el idioma que aprendes y tú lo armas
// (la carne, lo que lleva encima, la salsa y cuántos) para entregarlo antes de que se le acabe la paciencia. Lógica pura y con semilla:
// la vista dibuja y la prueba juega sin navegador. Cuesta una ficha de $1 del domingo, como las maquinitas (misma ficha y mismas marcas).
import { azar } from './maquinitas.js';

/** Lo que hay en el puesto. `cat`: carne (una), extra (las que pida), salsa (una o ninguna). Palabras en los dos idiomas. */
export const INGREDIENTES = [
  { id: 'pastor', cat: 'carne', es: 'pastor', en: 'al pastor', color: '#c8552d' },
  { id: 'asada', cat: 'carne', es: 'asada', en: 'steak', color: '#6b3a22' },
  { id: 'pollo', cat: 'carne', es: 'pollo', en: 'chicken', color: '#d9a35a' },
  { id: 'nopales', cat: 'carne', es: 'nopales', en: 'cactus', color: '#4f8a3a' },
  { id: 'cebolla', cat: 'extra', es: 'cebolla', en: 'onion', color: '#f4f0e6' },
  { id: 'cilantro', cat: 'extra', es: 'cilantro', en: 'cilantro', color: '#3f9a3a' },
  { id: 'pina', cat: 'extra', es: 'piña', en: 'pineapple', color: '#f2c230' },
  { id: 'limon', cat: 'extra', es: 'limón', en: 'lime', color: '#8cc63f' },
  { id: 'queso', cat: 'extra', es: 'queso', en: 'cheese', color: '#fff1c2' },
  { id: 'verde', cat: 'salsa', es: 'salsa verde', en: 'green salsa', color: '#4f9a2e' },
  { id: 'roja', cat: 'salsa', es: 'salsa roja', en: 'red salsa', color: '#c0392b' },
];
export const ingrediente = (id) => INGREDIENTES.find((i) => i.id === id) || null;
const DE = (cat) => INGREDIENTES.filter((i) => i.cat === cat);

/** Cuántos tacos (se aprenden los números). */
export const NUMEROS = [
  { n: 1, es: 'uno', en: 'one', frase: { es: 'Un taco', en: 'One' } },
  { n: 2, es: 'dos', en: 'two', frase: { es: 'Dos tacos', en: 'Two' } },
  { n: 3, es: 'tres', en: 'three', frase: { es: 'Tres tacos', en: 'Three' } },
];

export const TAQUERO = { dur: 90, vidas: 3, paciencia: 26, pacienciaMin: 14 };

/** Lo que dice Granma antes de empezar y cómo se juega. */
export const TAQUERO_TXT = {
  nombre: { es: '¡Arma el taco!', en: 'Build the taco!' },
  granma: { es: 'Hoy tú atiendes el puesto, mijo. Escucha bien lo que pide cada quien y sírvelo con cariño.', en: 'Today you run the stand, mijo. Listen carefully to each order and serve it with love.' },
  como: { es: 'Lee el pedido, toca la carne, lo que lleva encima, la salsa y cuántos. Luego entrega. ¡Antes de que se acabe la paciencia!', en: 'Read the order, tap the meat, the toppings, the salsa and how many. Then serve it. Before their patience runs out!' },
};

/** Lo que dice el cliente cuando su taco salió bien (se turnan). */
export const GRACIAS = [
  { es: '¡Gracias! Se ve riquísimo.', en: 'Thank you! It looks delicious.' },
  { es: '¡Justo como lo pedí!', en: 'Just how I ordered it!' },
  { es: '¡Así da gusto venir!', en: 'It’s a joy to come here!' },
  { es: '¡Mmm, huele delicioso!', en: 'Mmm, it smells delicious!' },
];

/** Lo que dice Granma al terminar (nunca regaña). */
export function alTerminarTaquero(puntos, nuevo, servidos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! Serviste ${servidos} ${servidos === 1 ? 'pedido' : 'pedidos'} y ya hablas como en una taquería de verdad.`, en: `New record, mijo! You served ${servidos} ${servidos === 1 ? 'order' : 'orders'} and you already talk like at a real taquería.` };
  if (servidos >= 8) return { es: `¡Qué bárbaro, mijo! ${servidos} pedidos. Se va a hacer fila en tu puesto.`, en: `Wow, mijo! ${servidos} orders. People will line up at your stand.` };
  if (servidos >= 3) return { es: `¡Muy bien, mijo! ${servidos} pedidos servidos. Cada vez entiendes más rápido.`, en: `Very good, mijo! ${servidos} orders served. You understand faster every time.` };
  return { es: 'Así se empieza, mijo. Lee despacito el pedido y la otra te sale mejor.', en: 'That’s how you start, mijo. Read the order slowly and the next one will go better.' };
}

// ---------------------------------------------------------------------------------------------------- el pedido y su frase

const listaEs = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);
const listaEn = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** La frase del pedido en los dos idiomas. `p` = { n, carne, extras:[ids], salsa:id|null }. */
export function frasePedido(p) {
  const c = ingrediente(p.carne), num = NUMEROS.find((x) => x.n === p.n) || NUMEROS[0];
  const con = [...p.extras.map(ingrediente), ...(p.salsa ? [ingrediente(p.salsa)] : [])].filter(Boolean);
  const es = `${num.frase.es} de ${c.es}${con.length ? ` con ${listaEs(con.map((i) => i.es))}` : ''}, por favor.`;
  const en = `${capital(`${num.frase.en} ${c.en} ${p.n === 1 ? 'taco' : 'tacos'}`)}${con.length ? ` with ${listaEn(con.map((i) => i.en))}` : ''}, please.`;
  return { es, en };
}

/** Qué tan difícil va (sube con los pedidos bien servidos). */
export function nivelDe(aciertos) { return aciertos < 2 ? 0 : aciertos < 5 ? 1 : aciertos < 9 ? 2 : 3; }

function uno(r, xs) { return xs[Math.floor(r() * xs.length) % xs.length]; }
function algunos(r, xs, k) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.slice(0, k); }

/** Un pedido nuevo según el nivel; nunca igual al anterior. Los extras salen en el orden del puesto (así se leen igual siempre). */
export function nuevoPedido(r, nivel, antes = null) {
  for (let intento = 0; intento < 8; intento++) {
    const n = nivel === 0 ? 1 : nivel < 3 ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
    const k = nivel === 0 ? 0 : nivel === 1 ? 1 : nivel === 2 ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
    const orden = DE('extra').map((i) => i.id);
    const extras = algunos(r, orden, k).sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
    const salsa = nivel >= 2 && r() < (nivel === 2 ? 0.5 : 0.7) ? uno(r, DE('salsa')).id : null;
    const p = { n, carne: uno(r, DE('carne')).id, extras, salsa };
    if (!antes || JSON.stringify(p) !== JSON.stringify(antes)) return p;
  }
  return { n: 1, carne: DE('carne').find((c) => c.id !== (antes && antes.carne)).id, extras: [], salsa: null };
}

/** El taco que vas armando. */
export const tacoVacio = () => ({ n: 1, carne: null, extras: [], salsa: null });

/**
 * Qué le falta o le sobra al taco comparado con el pedido. → [] si está perfecto; si no, una lista de
 * { tipo: 'carne'|'falta'|'sobra'|'salsa'|'sinSalsa'|'cuantos', id? , n? } para decirlo con palabras.
 */
export function revisar(pedido, taco) {
  const d = [];
  if (taco.carne !== pedido.carne) d.push({ tipo: 'carne', id: pedido.carne });
  for (const id of pedido.extras) if (!taco.extras.includes(id)) d.push({ tipo: 'falta', id });
  for (const id of taco.extras) if (!pedido.extras.includes(id)) d.push({ tipo: 'sobra', id });
  if (pedido.salsa !== taco.salsa) d.push(pedido.salsa ? { tipo: 'salsa', id: pedido.salsa } : { tipo: 'sinSalsa', id: taco.salsa });
  if (pedido.n !== taco.n) d.push({ tipo: 'cuantos', n: pedido.n });
  return d;
}

/** Una corrección del cliente en los dos idiomas (la vista elige; la palabra que se aprende va en `palabra`). */
export function correccion(x) {
  const i = x.id && ingrediente(x.id), num = x.n && NUMEROS.find((q) => q.n === x.n);
  switch (x.tipo) {
    case 'carne': return { es: 'Lo pedí de', en: 'I asked for', palabra: i };
    case 'falta': return { es: 'Le falta', en: 'It’s missing', palabra: i };
    case 'sobra': return { es: 'No pedí', en: 'I didn’t ask for', palabra: i };
    case 'salsa': return { es: 'Lo quiero con', en: 'I want it with', palabra: i };
    case 'sinSalsa': return { es: 'Lo quiero sin salsa, no con', en: 'I want it without salsa, not with', palabra: i };
    case 'cuantos': return { es: 'Pedí', en: 'I ordered', palabra: num };
    default: return null;
  }
}

// ---------------------------------------------------------------------------------------------------- la partida

const pacienciaDe = (aciertos) => Math.max(TAQUERO.pacienciaMin, TAQUERO.paciencia - aciertos * 1.2);

export function crearTaquero(semilla = 1) {
  const st = { juego: 'taquero', r: azar(semilla), t: 0, dur: TAQUERO.dur, vidas: TAQUERO.vidas, puntos: 0, racha: 0, aciertos: 0, errores: 0, idos: 0,
    fin: false, eventos: [], aprendidas: [], numeros: [], pedido: null, taco: tacoVacio(), paciencia: 0, pacienciaTotal: 1, cliente: 0 };
  llegaCliente(st);
  return st;
}

function llegaCliente(st) {
  st.pedido = nuevoPedido(st.r, nivelDe(st.aciertos), st.pedido);
  st.pacienciaTotal = st.paciencia = pacienciaDe(st.aciertos) + st.pedido.extras.length * 1.5;
  st.taco = tacoVacio();
  st.cliente += 1;
  st.eventos.push({ tipo: 'cliente' });
}

/** Avanza el tiempo: la paciencia baja; si se acaba, el cliente se va (una vida menos). */
export function pasoTaquero(st, dt) {
  if (st.fin) return st;
  st.t = Math.min(st.dur, st.t + dt);
  st.paciencia -= dt;
  if (st.paciencia <= 0) {
    st.vidas -= 1; st.racha = 0; st.idos += 1;
    st.eventos.push({ tipo: 'seFue' });
    if (st.vidas > 0) llegaCliente(st);
  }
  if (st.t >= st.dur || st.vidas <= 0) { st.fin = true; st.eventos.push({ tipo: 'fin' }); }
  return st;
}

/** Tocar un ingrediente: la carne y la salsa se cambian (tocar la misma salsa la quita); los extras se ponen y se quitan. */
export function poner(st, id) {
  const i = ingrediente(id);
  if (st.fin || !i) return st;
  const t = st.taco;
  if (i.cat === 'carne') t.carne = id;
  else if (i.cat === 'salsa') t.salsa = t.salsa === id ? null : id;
  else t.extras = t.extras.includes(id) ? t.extras.filter((x) => x !== id) : [...t.extras, id];
  return st;
}
/** Cuántos tacos lleva el pedido (1 a 3). */
export function cuantos(st, n) { if (!st.fin && n >= 1 && n <= 3) st.taco.n = n; return st; }
/** Empezar el taco de nuevo. */
export function tirar(st) { if (!st.fin) st.taco = tacoVacio(); return st; }

/** Entregar: si está perfecto suma puntos y llega otro cliente; si no, el cliente dice qué cambiar y el taco se queda para arreglarlo. */
export function entregar(st) {
  if (st.fin) return { ok: false, diferencias: [] };
  const dif = revisar(st.pedido, st.taco);
  if (dif.length) {
    st.errores += 1; st.racha = 0;
    st.eventos.push({ tipo: 'mal', diferencias: dif });
    return { ok: false, diferencias: dif };
  }
  st.racha += 1; st.aciertos += 1;
  const premio = 10 + (st.paciencia / st.pacienciaTotal > 0.5 ? 5 : 0) + (st.racha >= 3 ? 5 : 0);
  st.puntos += premio;
  for (const id of [st.pedido.carne, ...st.pedido.extras, ...(st.pedido.salsa ? [st.pedido.salsa] : [])]) if (!st.aprendidas.includes(id)) st.aprendidas.push(id);
  if (!st.numeros.includes(st.pedido.n)) st.numeros.push(st.pedido.n);
  st.eventos.push({ tipo: 'bien', premio, gracias: GRACIAS[(st.aciertos - 1) % GRACIAS.length] });
  llegaCliente(st);
  return { ok: true, premio };
}
