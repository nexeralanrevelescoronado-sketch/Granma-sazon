// Manejar: las maquinitas de la Dulcería (SPEC-manejo-maquinitas). Lógica PURA: sin DOM; corre igual en Node y en el navegador.
//
// Como en las tienditas de México, junto a la Dulcería hay maquinitas. Cada partida cuesta una ficha de $1 del domingo de Granma (las
// monedas de juego de la alcancía de los mandados); si la alcancía está vacía, Granma regala una ficha al día. Ganar nunca da dinero:
// solo puntos y tu mejor marca, para que no se parezca a apostar. Hay tres juegos para aprender palabras en los dos idiomas:
//   · «La canasta de Granma»: caen frutas y cosas; Granma pide una palabra y la atrapas con la canasta.
//   · «Carrerita de palabras»: un carrito en tres carriles; pasas por la puerta con la palabra que va con el dibujo y esquivas los conos.
//   · «Chapulines saltarines»: salen chapulines con palabras y le pegas solo a los del tema (colores, animales…) antes de que acabe el tiempo.
// Cada juego es una máquina de estados con `paso(st, dt, mando)`: la vista solo dibuja y lee `st.eventos` (acierto, error, tema nuevo, fin)
// para el sonido y los avisos. El azar sale de una semilla, así que las pruebas en Node reproducen una partida completa. Todo se guarda con
// el avance, en el teléfono (`manejo.maquinitas`: mejor marca de cada juego, partidas y el día de la ficha regalada).
import { alcancia } from './mandados.js';

/** Las palabras de las maquinitas. `cat`: el tema; `icono`: el dibujo que se atrapa o se reconoce. */
export const PALABRAS = [
  // frutas
  { id: 'manzana', cat: 'frutas', icono: '🍎', es: 'manzana', en: 'apple' },
  { id: 'platano', cat: 'frutas', icono: '🍌', es: 'plátano', en: 'banana' },
  { id: 'uvas', cat: 'frutas', icono: '🍇', es: 'uvas', en: 'grapes' },
  { id: 'sandia', cat: 'frutas', icono: '🍉', es: 'sandía', en: 'watermelon' },
  { id: 'naranja', cat: 'frutas', icono: '🍊', es: 'naranja', en: 'orange' },
  { id: 'fresa', cat: 'frutas', icono: '🍓', es: 'fresa', en: 'strawberry' },
  { id: 'pina', cat: 'frutas', icono: '🍍', es: 'piña', en: 'pineapple' },
  { id: 'mango', cat: 'frutas', icono: '🥭', es: 'mango', en: 'mango' },
  { id: 'cereza', cat: 'frutas', icono: '🍒', es: 'cereza', en: 'cherry' },
  { id: 'pera', cat: 'frutas', icono: '🍐', es: 'pera', en: 'pear' },
  // la cocina de Granma
  { id: 'maiz', cat: 'cocina', icono: '🌽', es: 'maíz', en: 'corn' },
  { id: 'chile', cat: 'cocina', icono: '🌶️', es: 'chile', en: 'chili pepper' },
  { id: 'aguacate', cat: 'cocina', icono: '🥑', es: 'aguacate', en: 'avocado' },
  { id: 'tomate', cat: 'cocina', icono: '🍅', es: 'tomate', en: 'tomato' },
  { id: 'huevo', cat: 'cocina', icono: '🥚', es: 'huevo', en: 'egg' },
  { id: 'queso', cat: 'cocina', icono: '🧀', es: 'queso', en: 'cheese' },
  { id: 'pan', cat: 'cocina', icono: '🍞', es: 'pan', en: 'bread' },
  { id: 'leche', cat: 'cocina', icono: '🥛', es: 'leche', en: 'milk' },
  { id: 'cuchara', cat: 'cocina', icono: '🥄', es: 'cuchara', en: 'spoon' },
  { id: 'taza', cat: 'cocina', icono: '☕', es: 'taza', en: 'cup' },
  // animales
  { id: 'perro', cat: 'animales', icono: '🐶', es: 'perro', en: 'dog' },
  { id: 'gato', cat: 'animales', icono: '🐱', es: 'gato', en: 'cat' },
  { id: 'vaca', cat: 'animales', icono: '🐮', es: 'vaca', en: 'cow' },
  { id: 'caballo', cat: 'animales', icono: '🐴', es: 'caballo', en: 'horse' },
  { id: 'pollito', cat: 'animales', icono: '🐤', es: 'pollito', en: 'chick' },
  { id: 'conejo', cat: 'animales', icono: '🐰', es: 'conejo', en: 'rabbit' },
  { id: 'tortuga', cat: 'animales', icono: '🐢', es: 'tortuga', en: 'turtle' },
  { id: 'pez', cat: 'animales', icono: '🐟', es: 'pez', en: 'fish' },
  { id: 'mariposa', cat: 'animales', icono: '🦋', es: 'mariposa', en: 'butterfly' },
  { id: 'oveja', cat: 'animales', icono: '🐑', es: 'oveja', en: 'sheep' },
  // colores
  { id: 'rojo', cat: 'colores', icono: '🟥', es: 'rojo', en: 'red' },
  { id: 'azul', cat: 'colores', icono: '🟦', es: 'azul', en: 'blue' },
  { id: 'verde', cat: 'colores', icono: '🟩', es: 'verde', en: 'green' },
  { id: 'amarillo', cat: 'colores', icono: '🟨', es: 'amarillo', en: 'yellow' },
  { id: 'morado', cat: 'colores', icono: '🟪', es: 'morado', en: 'purple' },
  { id: 'cafe', cat: 'colores', icono: '🟫', es: 'café', en: 'brown' },
  { id: 'blanco', cat: 'colores', icono: '⬜', es: 'blanco', en: 'white' },
  { id: 'negro', cat: 'colores', icono: '⬛', es: 'negro', en: 'black' },
  // para ir de un lado a otro
  { id: 'carro', cat: 'transporte', icono: '🚗', es: 'carro', en: 'car' },
  { id: 'camion', cat: 'transporte', icono: '🚚', es: 'camión', en: 'truck' },
  { id: 'autobus', cat: 'transporte', icono: '🚌', es: 'autobús', en: 'bus' },
  { id: 'bicicleta', cat: 'transporte', icono: '🚲', es: 'bicicleta', en: 'bike' },
  { id: 'barco', cat: 'transporte', icono: '⛵', es: 'barco', en: 'boat' },
  { id: 'avion', cat: 'transporte', icono: '✈️', es: 'avión', en: 'plane' },
  { id: 'tren', cat: 'transporte', icono: '🚆', es: 'tren', en: 'train' },
  { id: 'moto', cat: 'transporte', icono: '🏍️', es: 'moto', en: 'motorcycle' },
];

/** Los temas, en los dos idiomas (los chapulines dicen a cuáles pegarles). */
export const TEMAS = {
  frutas: { es: 'frutas', en: 'fruits', icono: '🍓' },
  cocina: { es: 'cosas de la cocina', en: 'kitchen things', icono: '🌽' },
  animales: { es: 'animales', en: 'animals', icono: '🐶' },
  colores: { es: 'colores', en: 'colors', icono: '🎨' },
  transporte: { es: 'cosas para viajar', en: 'ways to travel', icono: '🚗' },
};

export const palabraDe = (id) => PALABRAS.find((p) => p.id === id) || null;
const deTema = (cat) => PALABRAS.filter((p) => p.cat === cat);

/**
 * Los juegos de las maquinitas. `granma`: cómo se juega, dicho por Granma. `propia`: el juego trae su propia pantalla (no la de los tres
 * primeros): «Brincos por el mandado» está en `brincos.js` y `vistas/manejo-brincos.js` (SPEC-manejo-brincos) y «¡Fuera, traviesos!» en
 * `traviesos.js` y `vistas/manejo-traviesos.js` (SPEC-manejo-traviesos) y «El memorama de Granma» en `memorama.js` y
 * `vistas/manejo-memorama.js` (SPEC-manejo-memorama).
 */
export const JUEGOS = [
  {
    id: 'canasta', icono: '🧺', color: '#d6407f', nombre: { es: 'La canasta de Granma', en: 'Granma’s Basket' },
    granma: { es: 'Yo te digo qué atrapar, mijo, y tú mueves la canasta. ¡Fíjate bien en el dibujo!', en: 'I tell you what to catch, mijo, and you move the basket. Look closely at the picture!' },
    como: { es: 'Mueve la canasta con ◀ ▶ o con el dedo. Atrapa solo lo que pide Granma.', en: 'Move the basket with ◀ ▶ or your finger. Catch only what Granma asks for.' },
  },
  {
    id: 'carriles', icono: '🏁', color: '#2b5d8a', nombre: { es: 'Carrerita de palabras', en: 'Word Race' },
    granma: { es: 'Pásale por la puerta que dice lo mismo que el dibujo, mijo, y cuidado con los conos.', en: 'Drive through the gate that matches the picture, mijo, and watch out for the cones.' },
    como: { es: 'Cambia de carril con ◀ ▶ o tocando de un lado. Pasa por la palabra correcta.', en: 'Change lanes with ◀ ▶ or by tapping a side. Go through the right word.' },
  },
  {
    id: 'chapulines', icono: '🦗', color: '#2f6f4e', nombre: { es: 'Chapulines saltarines', en: 'Jumping Grasshoppers' },
    granma: { es: 'Salen chapulines con palabras, mijo. Pégale solo a los del tema, ¡rapidito!', en: 'Grasshoppers pop up with words, mijo. Tap only the ones on the topic, quick!' },
    como: { es: 'Toca el chapulín cuando su palabra sea del tema. El tema cambia cada 15 segundos.', en: 'Tap the grasshopper when its word fits the topic. The topic changes every 15 seconds.' },
  },
  {
    id: 'brincos', icono: '👟', color: '#7a4fb5', propia: true, nombre: { es: 'Brincos por el mandado', en: 'Hopping for Groceries' },
    granma: { es: 'Ve por el mandado, mijo. Te doy la lista: trae solo lo que te pido y brinca con cuidado.', en: 'Go get the groceries, mijo. I’ll give you the list: bring only what I ask for and hop carefully.' },
    como: { es: 'Corre con ◀ ▶ y brinca con el botón redondo. Agarra lo de la lista de Granma y llega a su puerta. Si le caes encima a una gallina, brincas más alto.', en: 'Run with ◀ ▶ and hop with the round button. Grab what’s on Granma’s list and reach her door. Land on a hen and you hop higher.' },
  },
  {
    id: 'traviesos', icono: '🌽', color: '#b5521a', propia: true, nombre: { es: '¡Fuera, traviesos!', en: 'Shoo, Critters!' },
    granma: { es: 'Unos traviesos se andan llevando la comida, mijo. Aviéntales granitos de maíz cerquita: se espantan, sueltan lo que traen y se van. Nadie sale lastimado.', en: 'Some little critters are carrying off the food, mijo. Toss corn kernels near them: they get startled, drop what they carry and leave. Nobody gets hurt.' },
    como: { es: 'Corre con ◀ ▶, brinca con ⤒ y lanza granitos con 🌽 (se apuntan solos al travieso más cercano). Son tres historias. A las gallinas no: son de la casa.', en: 'Run with ◀ ▶, hop with ⤒ and toss kernels with 🌽 (they aim themselves at the nearest critter). There are three stories. Not the hens: they live here.' },
  },
  {
    id: 'memorama', icono: '🃏', color: '#127a80', propia: true, nombre: { es: 'El memorama de Granma', en: 'Granma’s Memory Match' },
    granma: { es: 'Voltea dos cartas, mijo. Si son pareja, se quedan destapadas; si no, se voltean solas. Acuérdate dónde quedó cada una. Aquí nadie pierde y no hay prisa.', en: 'Flip two cards, mijo. If they match, they stay face up; if not, they flip back on their own. Remember where each one is. Nobody loses here and there’s no rush.' },
    como: { es: 'Toca dos cartas para voltearlas. Son tres rondas: dibujo con dibujo, dibujo con palabra y, al final, español con inglés. Con 👀 echas un ojito una vez por ronda.', en: 'Tap two cards to flip them. There are three rounds: picture with picture, picture with word and, at the end, Spanish with English. With 👀 you get one peek per round.' },
  },
];
export const juegoDe = (id) => JUEGOS.find((j) => j.id === id) || null;
/** Los juegos que guardan mejor marca: las maquinitas, «¡Arma el taco!» del Puesto de tacos, la lotería del marchante, la pesca del muelle, la piñata del templo (usan la misma ficha), los tesoros del mar y la cosecha en la isla (gratis). */
export const CON_MARCA = [...JUEGOS.map((j) => j.id), 'taquero', 'marchante', 'pesca', 'pinata', 'buceo', 'isla', 'aguachile', 'zarandeado'];

// ---------------------------------------------------------------------------------------------------- la ficha y la mejor marca

export const PRECIO_FICHA = 1;

/** Lo guardado de las maquinitas, a prueba de datos viejos o raros. */
export function guardado(m) {
  const g = m && m.maquinitas && typeof m.maquinitas === 'object' && !Array.isArray(m.maquinitas) ? m.maquinitas : {};
  const rec = g.records && typeof g.records === 'object' ? g.records : {};
  const records = {};
  for (const id of CON_MARCA) { const n = Math.floor(+rec[id]); if (n > 0) records[id] = Math.min(99999, n); }
  return {
    regalo: typeof g.regalo === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.regalo) ? g.regalo : null,
    partidas: Math.max(0, Math.min(99999, Math.floor(+g.partidas) || 0)),
    records,
  };
}

/** ¿Con qué se puede jugar ahorita? → 'domingo' (paga $1) · 'regalo' (la ficha del día de Granma) · null (no hay). */
export function comoJugar(m, hoy) {
  if (alcancia(m && m.mandados && m.mandados.domingo) >= PRECIO_FICHA) return 'domingo';
  return guardado(m).regalo === hoy ? null : 'regalo';
}

/** Mete la ficha: cobra $1 del domingo o usa la ficha regalada de hoy. Cambia `m`. → { ok, como, quedan } o { ok:false }. */
export function meterFicha(m, hoy) {
  if (!m) return { ok: false };
  const como = comoJugar(m, hoy);
  if (!como) return { ok: false };
  if (!m.mandados || typeof m.mandados !== 'object') m.mandados = {};
  const g = guardado(m);
  if (como === 'domingo') m.mandados.domingo = alcancia(m.mandados.domingo) - PRECIO_FICHA;
  else g.regalo = hoy;
  g.partidas += 1;
  m.maquinitas = g;
  return { ok: true, como, quedan: alcancia(m.mandados.domingo) };
}

/** Anota los puntos de una partida. → { record, nuevo } (nuevo: superaste tu mejor marca). */
export function anotarPuntos(m, juego, puntos) {
  if (!m || !CON_MARCA.includes(juego)) return { record: 0, nuevo: false };
  const g = guardado(m), antes = g.records[juego] || 0, p = Math.max(0, Math.floor(+puntos) || 0);
  const nuevo = p > antes;
  if (nuevo) g.records[juego] = Math.min(99999, p);
  m.maquinitas = g;
  return { record: g.records[juego] || 0, nuevo };
}

/** Lo que dice Granma al terminar (bilingüe; la vista elige el idioma). Nunca regaña: siempre anima a la otra. */
export function alTerminar(puntos, nuevo) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. Ya te sabes más palabras que ayer.`, en: `New record, mijo! ${puntos} points. You know more words than yesterday.` };
  if (puntos >= 120) return { es: `¡Qué bárbaro, mijo! ${puntos} puntos. Tienes ojo de águila.`, en: `Wow, mijo! ${puntos} points. You have an eagle eye.` };
  if (puntos >= 50) return { es: `¡Muy bien, mijo! ${puntos} puntos. Cada vez te sale mejor.`, en: `Very good, mijo! ${puntos} points. You get better every time.` };
  return { es: `${puntos} puntos, mijo. Así se empieza: la otra te sale mejor.`, en: `${puntos} points, mijo. That’s how you start: the next one will go better.` };
}

/** Lo que dice Granma cuando no hay ficha (ya usaste la regalada y la alcancía está vacía). */
export const SIN_FICHA = { es: 'Ya usaste la ficha que te regalé hoy, mijo. Haz un mandado y con tu domingo juegas otra.', en: 'You already used the token I gave you today, mijo. Run an errand and play again with your allowance.' };

/** Palabras de las maquinitas para llevarse (vocabulario de la tiendita). */
export const PALABRAS_MAQUINITA = [{ es: 'ficha', en: 'token' }, { es: 'puntos', en: 'points' }, { es: '¡Otra vez!', en: 'One more time!' }];

// ---------------------------------------------------------------------------------------------------- el azar con semilla

/** Números al azar reproducibles (para que una partida se pueda repetir en las pruebas). */
export function azar(semilla = 1) {
  let a = (semilla >>> 0) || 1;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const uno = (r, xs) => xs[Math.floor(r() * xs.length) % xs.length];
function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function base(juego, semilla, dur) {
  return { juego, r: azar(semilla), t: 0, dur, puntos: 0, racha: 0, aciertos: 0, errores: 0, fin: false, eventos: [], aprendidas: [], sig: 1 };
}
function aprender(st, item) { if (!st.aprendidas.includes(item.id)) st.aprendidas.push(item.id); }
/** Puntos por acierto: 10, y con racha de 3 o más, 20 (la racha se ve en el marcador). */
const premio = (racha) => (racha >= 3 ? 20 : 10);
function acertar(st, item) { st.racha += 1; st.aciertos += 1; const p = premio(st.racha); st.puntos += p; aprender(st, item); st.eventos.push({ tipo: 'bien', item, puntos: p, racha: st.racha }); }
function fallar(st, item, extra = {}) { st.racha = 0; st.errores += 1; st.eventos.push({ tipo: 'mal', item, ...extra }); }
function terminar(st) { if (st.fin) return; st.fin = true; st.eventos.push({ tipo: 'fin', puntos: st.puntos }); }

// ---------------------------------------------------------------------------------------------------- 1. la canasta de Granma

export const CANASTA = { dur: 60, vidas: 3, ancho: 0.2, yCanasta: 0.86, velCanasta: 1.1, cada: 5, temas: ['frutas', 'cocina', 'animales'] };

export function crearCanasta(semilla = 1) {
  const st = Object.assign(base('canasta', semilla, CANASTA.dur), { vidas: CANASTA.vidas, x: 0.5, objetos: [], tema: 0, vel: 0.26, prox: 0.4, pedido: null });
  st.pedido = uno(st.r, deTema(CANASTA.temas[0]));
  return st;
}
function nuevoPedido(st) {
  const opciones = deTema(CANASTA.temas[st.tema % CANASTA.temas.length]).filter((p) => !st.pedido || p.id !== st.pedido.id);
  st.pedido = uno(st.r, opciones);
  st.eventos.push({ tipo: 'pedido', item: st.pedido });
}

/** `mando`: { dir: -1|0|1 } con las flechas, o { x: 0..1 } con el dedo (la canasta va hacia ahí). */
export function pasoCanasta(st, dt, mando = {}) {
  st.eventos = [];
  if (st.fin) return st;
  dt = Math.max(0, Math.min(0.1, +dt || 0));
  st.t += dt;
  const mueve = CANASTA.velCanasta * dt, mitad = CANASTA.ancho / 2;
  if (Number.isFinite(mando.x)) st.x += Math.max(-mueve * 1.6, Math.min(mueve * 1.6, mando.x - st.x));
  else if (mando.dir) st.x += Math.sign(mando.dir) * mueve;
  st.x = Math.max(mitad, Math.min(1 - mitad, st.x));
  // caen cosas del tema; lo que pide Granma sale seguido para que siempre haya chance
  st.prox -= dt;
  if (st.prox <= 0) {
    const tema = deTema(CANASTA.temas[st.tema % CANASTA.temas.length]);
    const pide = !st.objetos.some((o) => o.item.id === st.pedido.id) || st.r() < 0.45;
    const item = pide ? st.pedido : uno(st.r, tema.filter((p) => p.id !== st.pedido.id));
    st.objetos.push({ n: st.sig++, item, x: 0.08 + st.r() * 0.84, y: -0.08, v: st.vel * (0.85 + st.r() * 0.3) });
    st.prox = Math.max(0.55, 1.15 - st.aciertos * 0.03);
  }
  const quedan = [];
  for (const o of st.objetos) {
    const antes = o.y; o.y += o.v * dt;
    // cruza la boca de la canasta en este paso (aunque el paso sea largo, no se «salta» la canasta)
    const enCanasta = antes <= CANASTA.yCanasta + 0.02 && o.y >= CANASTA.yCanasta - 0.03 && Math.abs(o.x - st.x) <= mitad;
    if (enCanasta) {
      if (o.item.id === st.pedido.id) {
        acertar(st, o.item);
        if (st.aciertos % CANASTA.cada === 0) { st.tema += 1; st.vel = Math.min(0.6, st.vel * 1.12); st.eventos.push({ tipo: 'tema', tema: CANASTA.temas[st.tema % CANASTA.temas.length] }); }
        nuevoPedido(st);
      } else { st.vidas -= 1; fallar(st, o.item, { pedido: st.pedido }); }
      continue;
    }
    if (o.y < 1.1) quedan.push(o); // lo que se cae al piso no cuenta: vuelve a caer otro
  }
  st.objetos = quedan;
  if (st.vidas <= 0 || st.t >= st.dur) terminar(st);
  return st;
}

// ---------------------------------------------------------------------------------------------------- 2. carrerita de palabras

export const CARRILES = { dur: 60, vidas: 3, yCarro: 0.82, temas: ['animales', 'transporte', 'frutas', 'colores', 'cocina'] };

export function crearCarriles(semilla = 1) {
  const st = Object.assign(base('carriles', semilla, CARRILES.dur), { vidas: CARRILES.vidas, carril: 1, xVis: 1, puerta: null, conos: [], vel: 0.3, lento: 0, sigPuerta: 0.3, distancia: 0 });
  return st;
}
function nuevaPuerta(st) {
  const tema = uno(st.r, CARRILES.temas), tres = revolver(st.r, deTema(tema)).slice(0, 3);
  const bueno = Math.floor(st.r() * 3);
  st.puerta = { n: st.sig++, y: -0.12, opciones: tres, bueno, item: tres[bueno] };
  st.eventos.push({ tipo: 'pedido', item: tres[bueno] });
}

/** `mando`: { carril: -1|+1 } para cambiar de carril una vez (la vista lo manda al tocar o con las flechas). */
export function moverCarril(st, dir) { if (!st.fin && dir) st.carril = Math.max(0, Math.min(2, st.carril + Math.sign(dir))); return st; }

export function pasoCarriles(st, dt) {
  st.eventos = [];
  if (st.fin) return st;
  dt = Math.max(0, Math.min(0.1, +dt || 0));
  st.t += dt;
  st.xVis += (st.carril - st.xVis) * Math.min(1, dt * 14); // el carrito se desliza al carril (sin saltos)
  st.lento = Math.max(0, st.lento - dt);
  const v = st.vel * (st.lento > 0 ? 0.55 : 1);
  st.distancia += v * dt;
  if (!st.puerta) { st.sigPuerta -= dt; if (st.sigPuerta <= 0) nuevaPuerta(st); }
  else {
    st.puerta.y += v * dt;
    if (st.puerta.y >= CARRILES.yCarro) {
      const p = st.puerta;
      if (st.carril === p.bueno) { acertar(st, p.item); st.vel = Math.min(0.62, st.vel + 0.018); }
      else { st.vidas -= 1; fallar(st, p.opciones[st.carril], { pedido: p.item }); aprender(st, p.item); }
      st.puerta = null; st.sigPuerta = 0.5;
      // entre puerta y puerta, a veces un cono en un carril
      if (st.r() < 0.75) st.conos.push({ n: st.sig++, carril: Math.floor(st.r() * 3), y: -0.05 });
    }
  }
  const quedan = [];
  for (const c of st.conos) {
    const antes = c.y; c.y += v * dt;
    if (!c.pegado && c.carril === st.carril && antes < CARRILES.yCarro + 0.02 && c.y >= CARRILES.yCarro - 0.03) { c.pegado = true; st.lento = 1; st.racha = 0; st.eventos.push({ tipo: 'cono' }); }
    if (c.y < 1.1) quedan.push(c);
  }
  st.conos = quedan;
  if (st.vidas <= 0 || st.t >= st.dur) terminar(st);
  return st;
}

// ---------------------------------------------------------------------------------------------------- 3. chapulines saltarines

export const CHAPULINES = { dur: 45, hoyos: 9, cambio: 15, temas: ['colores', 'animales', 'frutas', 'transporte'] };

export function crearChapulines(semilla = 1) {
  const st = Object.assign(base('chapulines', semilla, CHAPULINES.dur), { hoyos: Array(CHAPULINES.hoyos).fill(null), prox: 0.5, temas: null, tema: null });
  st.temas = revolver(st.r, CHAPULINES.temas);
  st.tema = st.temas[0];
  return st;
}
const vidaChapulin = (st) => Math.max(1.0, 1.9 - st.t * 0.02);

export function pasoChapulines(st, dt) {
  st.eventos = [];
  if (st.fin) return st;
  dt = Math.max(0, Math.min(0.1, +dt || 0));
  st.t += dt;
  const tema = st.temas[Math.min(st.temas.length - 1, Math.floor(st.t / CHAPULINES.cambio))];
  if (tema !== st.tema) { st.tema = tema; st.eventos.push({ tipo: 'tema', tema }); }
  for (let i = 0; i < st.hoyos.length; i++) {
    const h = st.hoyos[i];
    if (!h) continue;
    h.edad += dt;
    if (h.edad >= h.vida + (h.golpe ? 0.25 : 0)) st.hoyos[i] = null; // se vuelve a meter
  }
  st.prox -= dt;
  if (st.prox <= 0) {
    const libres = st.hoyos.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0);
    if (libres.length) {
      const del = st.r() < 0.5, lista = del ? deTema(st.tema) : PALABRAS.filter((p) => p.cat !== st.tema && CHAPULINES.temas.includes(p.cat));
      st.hoyos[uno(st.r, libres)] = { n: st.sig++, item: uno(st.r, lista), edad: 0, vida: vidaChapulin(st), golpe: null };
    }
    st.prox = Math.max(0.38, 0.8 - st.t * 0.008);
  }
  if (st.t >= st.dur) terminar(st);
  return st;
}

/** Pegarle al chapulín del hoyo `i`. → 'bien' · 'mal' · null (no había o ya le pegaste). */
export function golpear(st, i) {
  if (st.fin) return null;
  const h = st.hoyos[i];
  if (!h || h.golpe) return null;
  h.edad = Math.min(h.edad, h.vida); h.vida = h.edad; // se esconde enseguida (después de mostrar el golpe)
  if (h.item.cat === st.tema) { h.golpe = 'bien'; acertar(st, h.item); return 'bien'; }
  h.golpe = 'mal'; st.puntos = Math.max(0, st.puntos - 5); fallar(st, h.item, { tema: st.tema }); aprender(st, h.item);
  return 'mal';
}

/** Crear y avanzar cualquiera de los tres por su id. */
export const crear = (id, semilla) => (id === 'canasta' ? crearCanasta(semilla) : id === 'carriles' ? crearCarriles(semilla) : id === 'chapulines' ? crearChapulines(semilla) : null);
export function paso(st, dt, mando = {}) {
  if (!st) return st;
  if (st.juego === 'canasta') return pasoCanasta(st, dt, mando);
  if (st.juego === 'carriles') { if (mando.carril) moverCarril(st, mando.carril); return pasoCarriles(st, dt); }
  if (st.juego === 'chapulines') { pasoChapulines(st, dt); if (Number.isInteger(mando.golpe)) golpear(st, mando.golpe); return st; }
  return st;
}
