// «¡Dale a la piñata!»: el juego del templo de la plaza (SPEC-manejo-pinata). Un juego propio de tino y de palabras: la piñata cuelga de su
// cuerda y se mece de un lado a otro; cuando pasa por en medio, ¡dale con el palo! Con cada golpe suena un pedacito del canto de siempre
// («Dale, dale, dale, no pierdas el tino…») en los dos idiomas. Cuando se rompe caen cinco dulces y Granma pide tres, por su nombre, en el
// idioma que se aprende: agarras el que pidió (cacahuate, tejocote, caña…). Son tres piñatas que van subiendo: la estrella (4 golpes),
// el burrito (5) y la olla de barro (6).
// Aquí nadie pierde y no hay prisa: no hay corazones ni reloj; fallar un golpe solo cuesta un poquito del bono de la ronda y Granma dice si
// fue antes o después; si se toca el dulce que no era, Granma dice cuál era y se sigue buscando. Siempre se rompen las tres piñatas.
// Lógica PURA y con semilla: sin DOM; la vista dibuja y la prueba juega sin navegador. Cuesta una ficha de $1 del domingo, como las maquinitas.
import { azar } from './maquinitas.js';

/**
 * `ampl`: hasta cuántos grados se mece la piñata hacia cada lado. `contacto`: segundos desde que tocas hasta que el palo llega a la
 * piñata (ahí se mira dónde está); `golpe`: lo que dura el palazo completo; `pasa`: lo que se ve el patio al cerrar una ronda.
 * `calma`: con «reducir movimiento» la piñata se mece más despacio (por esa fracción) y la ventana es más grande (`calmaVentana`).
 * `pistaSola`: con tantos dulces que no eran, Granma da la pista sin que se la pidan (y no quita el bono).
 */
export const PIN = { ampl: 36, contacto: 0.1, golpe: 0.3, pasa: 1.3, calma: 0.75, calmaVentana: 1.35, pistaSola: 2 };
export const PREMIOS = { golpe: 10, seguido: 5, dulce: 15, dulceTarde: 10, tino: 30, fallo: 5, sinPista: 10 };

/** Lo que llevan las piñatas de verdad. `con`: con artículo; `sola`: la palabra suelta que se repasa al final. */
export const DULCES = [
  { id: 'caramelo', es: 'el caramelo', en: 'the candy', sola: { es: 'caramelo', en: 'candy' } },
  { id: 'paleta', es: 'la paleta', en: 'the lollipop', sola: { es: 'paleta', en: 'lollipop' } },
  { id: 'cacahuate', es: 'el cacahuate', en: 'the peanut', sola: { es: 'cacahuate', en: 'peanut' } },
  { id: 'cana', es: 'la caña', en: 'the sugar cane', sola: { es: 'caña', en: 'sugar cane' } },
  { id: 'jicama', es: 'la jícama', en: 'the jicama', sola: { es: 'jícama', en: 'jicama' } },
  { id: 'tejocote', es: 'el tejocote', en: 'the hawthorn fruit', sola: { es: 'tejocote', en: 'hawthorn fruit' } },
  { id: 'naranja', es: 'la naranja', en: 'the orange', sola: { es: 'naranja', en: 'orange' } },
  { id: 'chocolate', es: 'el chocolate', en: 'the chocolate', sola: { es: 'chocolate', en: 'chocolate' } },
];
export const dulceDe = (id) => DULCES.find((d) => d.id === id) || null;

/** El canto, en cuatro pedacitos: el golpe 1 dice el primero, el 2 el segundo… y el 5 vuelve a empezar. Es de tradición oral (ya está en la app). */
export const CANTO = [
  { es: '¡Dale, dale, dale!', en: 'Hit it, hit it, hit it!' },
  { es: 'No pierdas el tino…', en: 'Don’t lose your aim…' },
  { es: '…porque si lo pierdes…', en: '…because if you lose it…' },
  { es: '…pierdes el camino.', en: '…you lose your way.' },
];

export const PIN_TXT = {
  nombre: { es: '¡Dale a la piñata!', en: 'Hit the piñata!' },
  granma: {
    es: 'Hoy hay fiesta en la plaza, mijo. Tú le das a la piñata y yo te pido los dulces que caigan. Aquí no te tapamos los ojos: ¡para que veas bien!',
    en: 'There’s a party in the square today, mijo. You hit the piñata and I ask you for the sweets that fall. We won’t cover your eyes here: so you can see well!',
  },
  como: {
    es: 'La piñata se mece: toca cuando pase por en medio para darle con el palo. Cuando se rompa, agarra los dulces que te pida Granma. Con 💡 te da una pista.',
    en: 'The piñata swings: tap when it passes the middle to hit it with the stick. When it breaks, grab the sweets Granma asks for. With 💡 she gives you a hint.',
  },
};

/**
 * `golpes`: cuántos hacen falta; `periodo`: segundos que tarda en ir y venir; `ventana`: grados a cada lado del centro donde el palo sí
 * le pega; `pide`: cuántos dulces pide Granma al romperse; `trae`: cuántos dulces caen.
 */
export const RONDAS = [
  {
    id: 'estrella', golpes: 4, periodo: 2.8, ventana: 11, pide: 3, trae: 5, nombre: { es: 'La estrella', en: 'The star' },
    cuento: { es: 'Esta es la piñata de estrella, mijo. Se mece de un lado a otro: dale cuando pase por en medio. Con cuatro golpes se abre.', en: 'This is the star piñata, mijo. It swings side to side: hit it when it passes the middle. Four hits and it opens.' },
  },
  {
    id: 'burrito', golpes: 5, periodo: 2.4, ventana: 9.5, pide: 3, trae: 5, nombre: { es: 'El burrito', en: 'The little donkey' },
    cuento: { es: 'Ahora el burrito, mijo. Se mece un poquito más aprisa y aguanta cinco golpes. ¡Qué bonito se ve!', en: 'Now the little donkey, mijo. It swings a bit faster and takes five hits. How pretty it looks!' },
  },
  {
    id: 'olla', golpes: 6, periodo: 2.1, ventana: 8, pide: 3, trae: 5, nombre: { es: 'La olla', en: 'The clay pot' },
    cuento: { es: 'Y ahora la olla de barro, mijo: la que más aguanta de la fiesta: seis golpes. Con calma, que aquí todos se llevan dulces.', en: 'And now the clay pot, mijo: the toughest one at the party, six hits. Take it easy, everyone goes home with sweets here.' },
  },
];
export const TOTAL_GOLPES = RONDAS.reduce((n, r) => n + r.golpes, 0);
export const TOTAL_PIDOS = RONDAS.reduce((n, r) => n + r.pide, 0);
/** Lo más que se puede sacar: todos los golpes a la primera, los dulces a la primera, el bono entero y sin pista. */
export const MAXIMO = RONDAS.reduce((n, r) => n + r.golpes * PREMIOS.golpe + (r.golpes - 1) * PREMIOS.seguido + r.pide * PREMIOS.dulce + PREMIOS.tino + PREMIOS.sinPista, 0);

const uno = (r, xs) => xs[Math.floor(r() * xs.length) % xs.length];
function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Cómo se llama un dulce: «el cacahuate» / «the peanut». */
export const nombreDulce = (id) => { const d = dulceDe(id); return d ? { es: d.es, en: d.en } : { es: '', en: '' }; };
/** Lo que pide Granma: «Agarra el cacahuate» / «Grab the peanut». */
export const pedidoDe = (id) => { const n = nombreDulce(id); return { es: `Agarra ${n.es}`, en: `Grab ${n.en}` }; };

/** Qué tan ladeada va la piñata ahora, en grados (0 = colgando derecha, en medio). */
export const anguloDe = (st) => PIN.ampl * Math.sin(st.ph);
/** Cuántos radianes avanza la fase por segundo (con «reducir movimiento» va más despacio). */
export const omegaDe = (st) => (2 * Math.PI / RONDAS[st.ronda].periodo) * (st.calma ? PIN.calma : 1);
/** Los grados a cada lado del centro donde el palo sí le pega. */
export const ventanaDe = (st) => RONDAS[st.ronda].ventana * (st.calma ? PIN.calmaVentana : 1);
/** Dónde va a estar la piñata (en grados) dentro de `seg` segundos; sirve para saber cuándo tocar. */
export const anguloEn = (st, seg) => PIN.ampl * Math.sin(st.ph + omegaDe(st) * seg);

/** Una partida nueva: empieza en el cuento de la primera piñata (la vista lo enseña y luego llama a `empezarRonda`). */
export function crearPinata(semilla = 1, { calma = false } = {}) {
  const st = {
    juego: 'pinata', r: azar(semilla), calma: !!calma, ronda: 0, fase: 'cuento', ph: 0, palo: { fase: 'listo', t: 0, hecho: false },
    golpes: 0, intentos: 0, fallos: 0, pistas: 0, racha: 0, dulces: [], pedido: null, pedidos: [], cogidos: 0,
    puntos: 0, pasa: 0, t: 0, rondas: 0, golpesTotal: 0, intentosTotal: 0, fallosTotal: 0, pistasTotal: 0, dulcesTotal: 0,
    vistos: [], pedidosTodos: [], aprendidas: [], eventos: [], fin: false, gano: false,
  };
  preparar(st);
  st.eventos.push({ tipo: 'cuento', ronda: 0 });
  return st;
}

/** Deja el patio listo para la piñata `st.ronda`. */
function preparar(st) {
  st.ph = st.r() * 2 * Math.PI;
  st.palo = { fase: 'listo', t: 0, hecho: false };
  st.golpes = 0; st.intentos = 0; st.fallos = 0; st.pistas = 0; st.racha = 0; st.cogidos = 0;
  st.dulces = []; st.pedido = null; st.pedidos = [];
}

/** Del cuento al patio: la piñata empieza a mecerse. */
export function empezarRonda(st) {
  if (st.fin || st.fase !== 'cuento') return st;
  st.fase = 'golpes';
  st.eventos.push({ tipo: 'empieza', ronda: st.ronda });
  return st;
}

/** Das el palazo. Solo se puede si el palo está listo (mientras va y viene no se da otro). → true si lo diste. */
export function golpear(st) {
  if (st.fin || st.fase !== 'golpes' || st.palo.fase !== 'listo') return false;
  st.palo = { fase: 'golpe', t: 0, hecho: false };
  st.intentos += 1; st.intentosTotal += 1;
  st.eventos.push({ tipo: 'palo' });
  return true;
}

/** Cae lo que trae la piñata y Granma pide el primero. */
function romper(st) {
  const R = RONDAS[st.ronda];
  // caen primero los dulces que Granma todavía no ha pedido en la partida: así se piden los ocho
  const frescos = revolver(st.r, DULCES.filter((d) => !st.pedidosTodos.includes(d.id))), usados = revolver(st.r, DULCES.filter((d) => st.pedidosTodos.includes(d.id)));
  const ids = [...frescos, ...usados].slice(0, R.trae).map((d) => d.id);
  st.dulces = revolver(st.r, ids).map((id, k) => ({ k, id, tomado: false }));
  for (const id of ids) if (!st.vistos.includes(id)) st.vistos.push(id);
  // y Granma pide primero esos mismos
  const nuevos = revolver(st.r, ids.filter((id) => !st.pedidosTodos.includes(id))), viejos = revolver(st.r, ids.filter((id) => st.pedidosTodos.includes(id)));
  st.pedidos = [...nuevos, ...viejos].slice(0, R.pide);
  for (const id of st.pedidos) if (!st.pedidosTodos.includes(id)) st.pedidosTodos.push(id);
  st.fase = 'dulces';
  st.eventos.push({ tipo: 'rompe', ronda: st.ronda, dulces: st.dulces.map((d) => d.id) });
  pedir(st);
}
function pedir(st) {
  const id = st.pedidos[st.cogidos], k = st.dulces.findIndex((d) => d.id === id);
  st.pedido = { id, k, n: st.cogidos, fallos: 0, pista: false };
  st.eventos.push({ tipo: 'pedido', id, n: st.cogidos, de: RONDAS[st.ronda].pide });
}

/** Tocas el dulce `k`. → true si hiciste algo (acertar o equivocarte), false si no se podía. */
export function tocarDulce(st, k) {
  if (st.fin || st.fase !== 'dulces' || !st.pedido) return false;
  const d = st.dulces[k];
  if (!d || d.tomado) return false;
  const p = st.pedido;
  if (k === p.k) {
    const puntos = p.fallos ? PREMIOS.dulceTarde : PREMIOS.dulce;
    d.tomado = true; st.cogidos += 1; st.dulcesTotal += 1; st.puntos += puntos;
    aprender(st, d.id);
    st.eventos.push({ tipo: 'dulce', k, id: d.id, puntos });
    if (st.cogidos >= RONDAS[st.ronda].pide) cerrarRonda(st); else pedir(st);
  } else {
    p.fallos += 1; st.fallos += 1; st.fallosTotal += 1;
    st.eventos.push({ tipo: 'otro', k, id: d.id, pedidoId: p.id, n: st.fallosTotal });
    if (!p.pista && p.fallos >= PIN.pistaSola) { p.pista = true; st.eventos.push({ tipo: 'pista', sola: true }); }
  }
  return true;
}

/** La pista de Granma: el pedido también en tu idioma. Solo cuesta el bono de «sin pista» de esa piñata. */
export function pedirPista(st) {
  if (st.fin || st.fase !== 'dulces' || !st.pedido || st.pedido.pista) return false;
  st.pedido.pista = true; st.pistas += 1; st.pistasTotal += 1;
  st.eventos.push({ tipo: 'pista', sola: false });
  return true;
}

function aprender(st, id) { if (!st.aprendidas.includes(`d:${id}`)) st.aprendidas.push(`d:${id}`); }

function cerrarRonda(st) {
  const tino = Math.max(0, PREMIOS.tino - PREMIOS.fallo * st.fallos), sinPista = st.pistas ? 0 : PREMIOS.sinPista;
  st.puntos += tino + sinPista;
  st.rondas += 1;
  st.fase = 'gana'; st.pasa = PIN.pasa; st.pedido = null;
  st.eventos.push({ tipo: 'ronda', ronda: st.ronda, golpes: st.golpes, intentos: st.intentos, fallos: st.fallos, tino, sinPista, bono: tino + sinPista });
}

/** El palo ya llegó a donde iba la piñata: ¿le pegó? Se mira dónde está ahora, no donde estaba al tocar. */
function contacto(st) {
  const R = RONDAS[st.ronda], th = anguloDe(st), venia = th * Math.cos(st.ph) < 0; // yendo hacia el centro = tocaste antes
  if (Math.abs(th) <= ventanaDe(st)) {
    st.golpes += 1; st.golpesTotal += 1; st.racha += 1;
    const puntos = PREMIOS.golpe + (st.racha >= 2 ? PREMIOS.seguido : 0);
    st.puntos += puntos;
    st.eventos.push({ tipo: 'golpe', n: st.golpes, de: R.golpes, puntos, racha: st.racha, linea: (st.golpes - 1) % CANTO.length });
    if (st.golpes >= R.golpes) romper(st);
  } else {
    st.fallos += 1; st.fallosTotal += 1; st.racha = 0;
    st.eventos.push({ tipo: 'falla', antes: venia, n: st.fallosTotal });
  }
}

/** El tiempo: se mece la piñata, va y viene el palo y pasan las piñatas. Nunca corre en contra de quien juega. */
export function pasoPinata(st, dt) {
  if (st.fin || !(dt > 0)) return st;
  if (st.fase === 'cuento') return st;
  st.t += dt;
  st.ph += omegaDe(st) * dt;
  if (st.fase === 'gana') {
    st.pasa -= dt;
    if (st.pasa <= 0) {
      if (st.ronda < RONDAS.length - 1) { st.ronda += 1; preparar(st); st.fase = 'cuento'; st.eventos.push({ tipo: 'cuento', ronda: st.ronda }); }
      else { st.fase = 'fin'; st.fin = true; st.gano = true; st.eventos.push({ tipo: 'fin', puntos: st.puntos }); }
    }
    return st;
  }
  const p = st.palo;
  if (p.fase === 'golpe') {
    p.t += dt;
    if (!p.hecho && p.t >= PIN.contacto) { p.hecho = true; contacto(st); }
    if (p.t >= PIN.golpe) st.palo = { fase: 'listo', t: 0, hecho: false };
  }
  return st;
}

// ---------------------------------------------------------------------------------------------------- lo que dice Granma

/** Cuando el golpe no le atina (se turnan): Granma dice si fue antes o después y anima. Nunca regaña. */
const ANTES = [
  { es: 'Un poquito antes, mijo. Espera a que pase por en medio.', en: 'A little early, mijo. Wait until it passes the middle.' },
  { es: 'Casi, mijo. Todavía venía en camino.', en: 'Almost, mijo. It was still on its way.' },
];
const DESPUES = [
  { es: 'Ya se te pasó tantito, mijo. Otra vez.', en: 'It just got past you, mijo. Again.' },
  { es: 'Casi, mijo. Ya se iba para el otro lado.', en: 'Almost, mijo. It was already heading the other way.' },
];
/** Lo que se dice en cada caso, en los dos idiomas (la vista elige). Al fallar un dulce siempre nombra los dos: así se aprende también. */
export function dichoDe(e) {
  if (e.tipo === 'golpe') return CANTO[e.linea % CANTO.length];
  if (e.tipo === 'falla') return (e.antes ? ANTES : DESPUES)[(e.n || 0) % 2];
  if (e.tipo === 'empieza') return { es: 'Dale cuando pase por en medio.', en: 'Hit it when it passes the middle.' };
  if (e.tipo === 'rompe') return { es: '¡Se rompió! Mira cuántos dulces, mijo.', en: 'It broke! Look at all the sweets, mijo.' };
  if (e.tipo === 'dulce') { const n = nombreDulce(e.id); return { es: `¡Ese es! ${capital(n.es)}.`, en: `That’s the one! ${capital(n.en)}.` }; }
  if (e.tipo === 'otro') { const t = nombreDulce(e.id), p = nombreDulce(e.pedidoId); return { es: `Ese es ${t.es}, mijo. Yo quiero ${p.es}.`, en: `That’s ${t.en}, mijo. I want ${p.en}.` }; }
  return { es: '', en: '' };
}

/** La cuenta de la piñata que se cerró (sale arriba del cuento de la siguiente). */
export function cuentaDe(e) {
  const n = RONDAS[e.ronda].nombre, pEs = e.sinPista ? ` · sin pista +${e.sinPista}` : '', pEn = e.sinPista ? ` · no hint +${e.sinPista}` : '';
  return {
    es: `${n.es}: ${e.golpes} golpes en ${e.intentos} palazos · buen tino +${e.tino}${pEs}`,
    en: `${n.en}: ${e.golpes} hits in ${e.intentos} swings · good aim +${e.tino}${pEn}`,
  };
}

/** Las palabras de la partida para repasar al final: de `d:cacahuate` a su nombre en los dos idiomas. */
export function palabraDe(w) {
  const [t, v] = String(w).split(':'), d = t === 'd' ? dulceDe(v) : null;
  return d ? { es: d.sola.es, en: d.sola.en } : null;
}

/** Lo que dice Granma al terminar. Siempre se terminan las tres piñatas: aquí nadie pierde. */
export function alTerminarPinata(puntos, nuevo, fallos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. ¡Qué buen tino!`, en: `New record, mijo! ${puntos} points. What good aim!` };
  if (!fallos) return { es: `¡Todo a la primera, mijo! ${puntos} puntos. Ya te sabes los dulces de la piñata.`, en: `Everything on the first try, mijo! ${puntos} points. You know the piñata sweets now.` };
  return { es: `¡Muy bien, mijo! ${puntos} puntos. Todos se llevaron sus dulces.`, en: `Very good, mijo! ${puntos} points. Everyone took home their sweets.` };
}
