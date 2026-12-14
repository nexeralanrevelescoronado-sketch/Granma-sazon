// «La pesca del muelle»: el juego de «El muelle» del malecón (SPEC-manejo-pesca). Un juego propio de pescar con tino para aprender los
// colores y los números en los dos idiomas: los peces nadan en tres alturas (arriba, en medio y abajo), Granma pide uno («Pesca el pez azul
// número siete») y tú sueltas el anzuelo a esa altura cuando el pez va pasando por en medio. Son tres rondas que van subiendo:
//   1. «Los colores» (6 peces): cada pez es de un color distinto y Granma pide un color.
//   2. «Los números» (6 peces): cada pez trae su número pintado (del 1 al 10) y Granma pide un número.
//   3. «Color y número» (8 peces): hay peces del mismo color con otro número y del mismo número con otro color: hay que fijarse en los dos.
// Aquí nadie pierde y no hay prisa: no hay corazones ni reloj, y el pez que se pidió siempre vuelve a pasar. Si sale otro pez, Granma dice
// cuál es en los dos idiomas y lo regresa al agua (al final regresan todos). Los puntos premian el tino: cada pez, los seguidos y, al cerrar
// la ronda, un bono que baja un poquito por cada pez que no era (el anzuelo vacío nunca resta). Con 💡 Granma da una pista: lo mismo en tu idioma.
// Lógica PURA y con semilla: sin DOM; la vista dibuja y la prueba pesca sin navegador. Cuesta una ficha de $1 del domingo, como las maquinitas.
import { azar } from './maquinitas.js';

/**
 * El agua mide `ancho` de lado a lado y el anzuelo baja siempre por `anzuelo` (en medio). `largo`: lo que mide un pez; `toca`: qué tan cerca
 * del anzuelo tiene que ir su centro para picar. `baja`: segundos que tarda el anzuelo en llegar a cada altura; `espera`: lo que aguanta
 * abajo; `sube`: lo que tarda en subir; `muestra` / `muestraOtro`: lo que se ve el pez arriba (el que era / el que no era); `pasa`: lo que
 * se ve el agua al cerrar una ronda. `sentido` y `paso`: hacia dónde y qué tan aprisa nada cada altura. `calma`: con «reducir movimiento»
 * todo nada más despacio. `pistaSola`: con tantos peces que no eran, Granma da la pista sin que se la pidan (y no quita el bono).
 */
export const PESCA = {
  ancho: 100, anzuelo: 50, largo: 15, toca: 7, baja: [0.2, 0.3, 0.4], espera: 0.8, sube: 0.3, muestra: 0.8, muestraOtro: 1.4, pasa: 1.2,
  sentido: [1, -1, 1], paso: [1, 0.85, 1.15], calma: 0.7, pistaSola: 2,
};
/** Los puntos: cada pez, cada pez seguido, el bono de tino de la ronda (menos `fallo` por cada pez que no era) y no pedir pista. */
export const PREMIOS = { pez: 10, seguido: 5, tino: 30, fallo: 5, sinPista: 10 };

/** Los colores de los peces. `tinta`: el color del cuerpo; `orilla`: su contorno (más oscuro, para que se vea sobre el agua). */
export const COLORES = [
  { id: 'rojo', es: 'rojo', en: 'red', tinta: '#e23b2e', orilla: '#8f1d15' },
  { id: 'azul', es: 'azul', en: 'blue', tinta: '#2f7fe6', orilla: '#143f86' },
  { id: 'verde', es: 'verde', en: 'green', tinta: '#35a852', orilla: '#17602b' },
  { id: 'amarillo', es: 'amarillo', en: 'yellow', tinta: '#ffd23f', orilla: '#a37a06' },
  { id: 'naranja', es: 'naranja', en: 'orange', tinta: '#ff8a1f', orilla: '#a34c05' },
  { id: 'morado', es: 'morado', en: 'purple', tinta: '#8d55d6', orilla: '#4a2485' },
  { id: 'rosa', es: 'rosa', en: 'pink', tinta: '#ff86bd', orilla: '#b03a74' },
  { id: 'blanco', es: 'blanco', en: 'white', tinta: '#fbf7ee', orilla: '#6d6a63' },
];
export const colorDe = (id) => COLORES.find((c) => c.id === id) || null;

/** Los números del 1 al 10, con su nombre en los dos idiomas. */
export const NUMEROS = [
  { n: 1, es: 'uno', en: 'one' }, { n: 2, es: 'dos', en: 'two' }, { n: 3, es: 'tres', en: 'three' }, { n: 4, es: 'cuatro', en: 'four' },
  { n: 5, es: 'cinco', en: 'five' }, { n: 6, es: 'seis', en: 'six' }, { n: 7, es: 'siete', en: 'seven' }, { n: 8, es: 'ocho', en: 'eight' },
  { n: 9, es: 'nueve', en: 'nine' }, { n: 10, es: 'diez', en: 'ten' },
];
export const numeroDe = (n) => NUMEROS.find((x) => x.n === n) || null;

export const PESCA_TXT = {
  nombre: { es: 'La pesca del muelle', en: 'Fishing at the Pier' },
  granma: {
    es: 'Vamos a pescar, mijo. Yo te digo cuál pez y tú sueltas el anzuelo cuando vaya pasando. Al final los regresamos todos al agua.',
    en: 'Let’s go fishing, mijo. I tell you which fish and you drop the hook as it swims by. At the end we put them all back in the water.',
  },
  como: {
    es: 'Toca el agua a la altura del pez (arriba, en medio o abajo) para soltar el anzuelo cuando pase por en medio. Son tres rondas: colores, números y los dos juntos. Con 💡 Granma te da una pista.',
    en: 'Tap the water at the fish’s height (top, middle or bottom) to drop the hook as it swims past the middle. There are three rounds: colors, numbers and both together. With 💡 Granma gives you a hint.',
  },
};

/** `pedidos`: cuántos peces pide Granma. `porCarril`: peces en cada altura; `hueco`: lo que hay de un pez al siguiente; `vel`: qué tan aprisa nadan. */
export const RONDAS = [
  {
    id: 'colores', pedidos: 6, porCarril: 2, hueco: 62, vel: 9, nombre: { es: 'Los colores', en: 'Colors' },
    cuento: { es: 'Primero los colores, mijo. Yo te digo un color y tú pescas el pez de ese color.', en: 'Colors first, mijo. I say a color and you catch the fish of that color.' },
  },
  {
    id: 'numeros', pedidos: 6, porCarril: 3, hueco: 44, vel: 11, nombre: { es: 'Los números', en: 'Numbers' },
    cuento: { es: 'Ahora los números, mijo. Cada pez trae su número pintado: pesca el que yo te diga.', en: 'Now numbers, mijo. Each fish has its number painted on: catch the one I say.' },
  },
  {
    id: 'juntos', pedidos: 8, porCarril: 3, hueco: 44, vel: 13, nombre: { es: 'Color y número', en: 'Color and number' },
    cuento: { es: 'Ahora las dos cosas, mijo: color y número. Fíjate bien, que hay peces parecidos.', en: 'Now both, mijo: color and number. Look closely, some fish look alike.' },
  },
];
/** Todos los peces de una partida completa. */
export const TOTAL_PECES = RONDAS.reduce((n, r) => n + r.pedidos, 0);
/** Lo más que se puede sacar (todos a la primera, seguidos y sin pista). */
export const MAXIMO = RONDAS.reduce((n, r) => n + r.pedidos * PREMIOS.pez + (r.pedidos - 1) * PREMIOS.seguido + PREMIOS.tino + PREMIOS.sinPista, 0);

/** Qué se pide (y qué se le ve al pez) en cada ronda. */
export const pideDe = (ronda) => { const id = RONDAS[ronda].id; return { color: id !== 'numeros', numero: id !== 'colores' }; };
/** La vuelta completa de una altura y lo que sobra de cada lado del agua (ahí el pez no se ve). */
export const vueltaDe = (ronda) => RONDAS[ronda].porCarril * RONDAS[ronda].hueco;
const margenDe = (ronda) => (vueltaDe(ronda) - PESCA.ancho) / 2;
/** Qué tan aprisa nada la altura `carril` (unidades por segundo). */
export const velDe = (st, carril) => RONDAS[st.ronda].vel * PESCA.paso[carril] * (st.calma ? PESCA.calma : 1);
/** ¿Se ve el pez ahorita? (dentro del agua y sin estar en el anzuelo). */
export const seVe = (f) => !f.fuera && f.x > -PESCA.largo / 2 && f.x < PESCA.ancho + PESCA.largo / 2;

function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const uno = (r, xs) => xs[Math.floor(r() * xs.length) % xs.length];
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Cómo se llama un pez según lo que se le pide ver: «el pez rojo», «el pez número siete» o «el pez rojo número siete». */
export function nombrePez({ color = null, numero = null }) {
  const c = color ? colorDe(color) : null, n = numero ? numeroDe(numero) : null;
  if (c && n) return { es: `el pez ${c.es} número ${n.es}`, en: `the ${c.en} fish number ${n.en}` };
  if (c) return { es: `el pez ${c.es}`, en: `the ${c.en} fish` };
  if (n) return { es: `el pez número ${n.es}`, en: `fish number ${n.en}` };
  return { es: 'el pez', en: 'the fish' };
}
/** Lo que pide Granma, completo: «Pesca el pez azul número siete». */
export function pedidoDe(p) { const n = nombrePez(p); return { es: `Pesca ${n.es}`, en: `Catch ${n.en}` }; }
/** La seña de un pez en esta ronda (lo que lo hace único en el agua). */
const clave = (ronda, f) => { const p = pideDe(ronda); return `${p.color ? f.color : ''}:${p.numero ? f.numero : ''}`; };
/** Solo lo que se pide de un pez (en la ronda de colores el número no cuenta, y al revés). */
const pedible = (ronda, f) => { const p = pideDe(ronda); return { color: p.color ? f.color : null, numero: p.numero ? f.numero : null }; };

/** Qué pez entra al agua en el lugar de `f` (el que ya se pescó): uno que no se repita con los que están nadando. */
function identidad(st, f) {
  const R = RONDAS[st.ronda], otros = st.peces.filter((o) => o !== f), r = st.r;
  const elegir = (ops, propia) => {
    const sinRepetir = ops.filter((o) => o !== propia), frescas = sinRepetir.filter((o) => !st.pedidos.includes(o));
    return uno(r, frescas.length ? frescas : sinRepetir.length ? sinRepetir : ops);
  };
  if (R.id === 'colores') {
    const usados = new Set(otros.map((o) => o.color));
    return { color: elegir(COLORES.map((c) => c.id).filter((id) => !usados.has(id)).map((id) => `${id}:`), `${f.color}:`).split(':')[0], numero: f.numero };
  }
  if (R.id === 'numeros') {
    const usados = new Set(otros.map((o) => o.numero));
    return { color: uno(r, COLORES).id, numero: +elegir(NUMEROS.map((x) => x.n).filter((n) => !usados.has(n)).map((n) => `:${n}`), `:${f.numero}`).split(':')[1] };
  }
  const usados = new Set(otros.map((o) => clave(st.ronda, o))), ops = [];
  for (const c of st.paleta.colores) for (const n of st.paleta.numeros) if (!usados.has(`${c}:${n}`)) ops.push(`${c}:${n}`);
  const [c, n] = elegir(ops, clave(st.ronda, f)).split(':');
  return { color: c, numero: +n };
}

/** Llena el agua para la ronda `st.ronda`: cada altura es una fila de peces que da vueltas, a la misma distancia uno de otro. */
function poblar(st) {
  const R = RONDAS[st.ronda], r = st.r, total = R.porCarril * PESCA.sentido.length, margen = margenDe(st.ronda), vuelta = vueltaDe(st.ronda);
  let quienes;
  if (R.id === 'colores') quienes = revolver(r, COLORES).slice(0, total).map((c) => ({ color: c.id, numero: null }));
  else if (R.id === 'numeros') { const cs = revolver(r, COLORES); quienes = revolver(r, NUMEROS).slice(0, total).map((x, i) => ({ color: cs[i % cs.length].id, numero: x.n })); }
  else {
    // cuatro colores y cuatro números: empiezan los nueve de tres por tres (cada pez tiene dos del mismo color y dos del mismo número)
    st.paleta = { colores: revolver(r, COLORES).slice(0, 4).map((c) => c.id), numeros: revolver(r, NUMEROS).slice(0, 4).map((x) => x.n) };
    quienes = revolver(r, st.paleta.colores.slice(0, 3).flatMap((c) => st.paleta.numeros.slice(0, 3).map((n) => ({ color: c, numero: n }))));
  }
  st.peces = [];
  PESCA.sentido.forEach((dir, carril) => {
    const desfase = r();
    for (let i = 0; i < R.porCarril; i++) {
      const q = quienes[st.peces.length];
      st.peces.push({ k: st.peces.length, carril, dir, x: -margen + ((i + desfase) * R.hueco) % vuelta, color: q.color, numero: q.numero, fuera: false });
    }
  });
  st.anz = { fase: 'listo', carril: 0, t: 0, dur: 0, pez: null, era: false };
  st.pedido = null; st.pedidos = []; st.pasa = 0;
  st.racha = 0; st.hechos = 0; st.lanzadas = 0; st.fallos = 0; st.pistas = 0; st.vacios = 0;
}

/** Granma pide otro pez: uno que esté nadando y, si se puede, que no haya pedido ya en esta ronda. */
function pedir(st) {
  const nadan = st.peces.filter((f) => !f.fuera), frescos = nadan.filter((f) => !st.pedidos.includes(clave(st.ronda, f)));
  const f = uno(st.r, frescos.length ? frescos : nadan);
  st.pedidos.push(clave(st.ronda, f));
  st.pedido = { ...pedible(st.ronda, f), k: f.k, n: st.hechos, fallos: 0, pista: false };
  st.eventos.push({ tipo: 'pedido', color: st.pedido.color, numero: st.pedido.numero, n: st.pedido.n });
}

/** Una partida nueva: empieza en el cuento de la primera ronda (la vista lo enseña y luego llama a `empezarRonda`). */
export function crearPesca(semilla = 1, { calma = false } = {}) {
  const st = {
    juego: 'pesca', r: azar(semilla), calma: !!calma, ronda: 0, fase: 'cuento', peces: [], paleta: null, pedido: null, pedidos: [], anz: null,
    puntos: 0, racha: 0, hechos: 0, lanzadas: 0, fallos: 0, pistas: 0, vacios: 0, pasa: 0, t: 0,
    rondas: 0, hechosTotal: 0, lanzadasTotal: 0, fallosTotal: 0, pistasTotal: 0, aprendidas: [], eventos: [], fin: false, gano: false,
  };
  poblar(st);
  st.eventos.push({ tipo: 'cuento', ronda: 0 });
  return st;
}

/** Del cuento al agua: Granma pide el primer pez. */
export function empezarRonda(st) {
  if (st.fin || st.fase !== 'cuento') return st;
  st.fase = 'juego';
  st.eventos.push({ tipo: 'empieza', ronda: st.ronda });
  pedir(st);
  return st;
}

/** Qué tan abajo va el anzuelo, de 0 (arriba, en el muelle) a 1 (a la altura que se eligió). */
export function hondura(st) {
  const a = st.anz;
  if (!a || a.fase === 'listo' || a.fase === 'muestra') return 0;
  if (a.fase === 'espera') return 1;
  const p = a.dur > 0 ? Math.max(0, Math.min(1, a.t / a.dur)) : 0;
  return a.fase === 'baja' ? 1 - p : p;
}

/** Suelta el anzuelo a la altura `carril` (0 arriba, 1 en medio, 2 abajo). Mientras va y viene no se puede soltar otro. → true si bajó. */
export function soltar(st, carril) {
  if (st.fin || st.fase !== 'juego' || !st.pedido || st.anz.fase !== 'listo') return false;
  if (!(carril >= 0 && carril < PESCA.sentido.length)) return false;
  st.anz = { fase: 'baja', carril, t: PESCA.baja[carril], dur: PESCA.baja[carril], pez: null, era: false };
  st.lanzadas += 1; st.lanzadasTotal += 1;
  st.eventos.push({ tipo: 'baja', carril });
  return true;
}

/** La pista: Granma dice lo mismo en tu idioma. Pedirla solo quita el bono de «sin pista» de la ronda. → true si la dio. */
export function pedirPista(st) {
  if (st.fin || st.fase !== 'juego' || !st.pedido || st.pedido.pista) return false;
  st.pedido.pista = true; st.pistas += 1; st.pistasTotal += 1;
  st.eventos.push({ tipo: 'pista', sola: false });
  return true;
}

function aprender(st, p) {
  for (const w of [p.color ? `c:${p.color}` : null, p.numero ? `n:${p.numero}` : null]) if (w && !st.aprendidas.includes(w)) st.aprendidas.push(w);
}

function cerrarRonda(st) {
  const tino = Math.max(0, PREMIOS.tino - PREMIOS.fallo * st.fallos), sinPista = st.pistas ? 0 : PREMIOS.sinPista;
  st.puntos += tino + sinPista;
  st.rondas += 1;
  st.fase = 'gana'; st.pasa = PESCA.pasa; st.pedido = null;
  st.eventos.push({ tipo: 'ronda', ronda: st.ronda, peces: st.hechos, lanzadas: st.lanzadas, fallos: st.fallos, tino, sinPista, bono: tino + sinPista });
}

/** El anzuelo ya subió con un pez: ¿era el que pidió Granma? */
function revisar(st) {
  const a = st.anz, f = st.peces[a.pez], p = st.pedido, visto = pedible(st.ronda, f);
  a.era = clave(st.ronda, f) === clave(st.ronda, p);
  if (a.era) {
    st.hechos += 1; st.hechosTotal += 1; st.racha += 1;
    const puntos = PREMIOS.pez + (st.racha >= 2 ? PREMIOS.seguido : 0);
    st.puntos += puntos;
    aprender(st, visto);
    a.fase = 'muestra'; a.t = a.dur = PESCA.muestra;
    st.eventos.push({ tipo: 'bien', k: f.k, ...visto, puntos, racha: st.racha });
  } else {
    st.fallos += 1; st.fallosTotal += 1; st.racha = 0; p.fallos += 1;
    a.fase = 'muestra'; a.t = a.dur = PESCA.muestraOtro;
    st.eventos.push({ tipo: 'otro', k: f.k, ...visto, n: st.fallosTotal });
    if (!p.pista && p.fallos >= PESCA.pistaSola) { p.pista = true; st.eventos.push({ tipo: 'pista', sola: true }); }
  }
}

/** Se acabó de ver el pez arriba: el que era se va a la cubeta (y Granma pide otro o cierra la ronda); el que no, regresa a nadar. */
function soltarPez(st) {
  const a = st.anz, f = st.peces[a.pez], era = a.era;
  st.anz = { fase: 'listo', carril: a.carril, t: 0, dur: 0, pez: null, era: false };
  if (!era) { f.fuera = false; st.eventos.push({ tipo: 'suelta', k: f.k }); return; }
  st.eventos.push({ tipo: 'cubeta', k: f.k });
  if (st.hechos >= RONDAS[st.ronda].pedidos) cerrarRonda(st); else pedir(st);
}

/** El tiempo: nadan los peces, baja y sube el anzuelo y pasan las rondas. Nunca corre en contra de quien juega. */
export function pasoPesca(st, dt) {
  if (st.fin || !(dt > 0)) return st;
  if (st.fase === 'cuento') return st;
  st.t += dt;
  const margen = margenDe(st.ronda), vuelta = vueltaDe(st.ronda);
  for (const f of st.peces) {
    f.x += f.dir * velDe(st, f.carril) * dt;
    let dioVuelta = false;
    if (f.dir > 0 && f.x >= PESCA.ancho + margen) { f.x -= vuelta; dioVuelta = true; } else if (f.dir < 0 && f.x < -margen) { f.x += vuelta; dioVuelta = true; }
    // el lugar del pez que ya se pescó lo toma otro pez cuando da la vuelta (fuera de la vista)
    if (dioVuelta && f.fuera && st.anz.pez !== f.k && st.fase === 'juego') { Object.assign(f, identidad(st, f)); f.fuera = false; st.eventos.push({ tipo: 'nuevo', k: f.k }); }
  }
  if (st.fase === 'gana') {
    st.pasa -= dt;
    if (st.pasa <= 0) {
      if (st.ronda < RONDAS.length - 1) { st.ronda += 1; poblar(st); st.fase = 'cuento'; st.eventos.push({ tipo: 'cuento', ronda: st.ronda }); }
      else { st.fase = 'fin'; st.fin = true; st.gano = true; st.eventos.push({ tipo: 'fin', puntos: st.puntos }); }
    }
    return st;
  }
  const a = st.anz;
  if (a.fase === 'baja') { a.t -= dt; if (a.t <= 0) { a.fase = 'espera'; a.t = a.dur = PESCA.espera; } }
  if (a.fase === 'espera') {
    const f = st.peces.find((o) => o.carril === a.carril && !o.fuera && Math.abs(o.x - PESCA.anzuelo) <= PESCA.toca);
    if (f) { f.fuera = true; a.pez = f.k; a.fase = 'sube'; a.t = a.dur = PESCA.sube; st.eventos.push({ tipo: 'pica', k: f.k, carril: a.carril }); }
    else { a.t -= dt; if (a.t <= 0) { a.fase = 'sube'; a.t = a.dur = PESCA.sube; } }
  } else if (a.fase === 'sube') {
    a.t -= dt;
    if (a.t <= 0) {
      if (a.pez == null) { st.vacios += 1; st.anz = { fase: 'listo', carril: a.carril, t: 0, dur: 0, pez: null, era: false }; st.eventos.push({ tipo: 'vacio', n: st.vacios }); }
      else revisar(st);
    }
  } else if (a.fase === 'muestra') { a.t -= dt; if (a.t <= 0) soltarPez(st); }
  return st;
}

// ---------------------------------------------------------------------------------------------------- lo que dice Granma

/** Cuando sale otro pez: Granma dice cuál es y anima (se turnan). Nunca regaña. */
const OTROS = [
  (n) => ({ es: `Ese es ${n.es}. Lo regresamos al agua.`, en: `That one is ${n.en}. Back in the water it goes.` }),
  (n) => ({ es: `Casi, mijo. Ese es ${n.es}.`, en: `Almost, mijo. That one is ${n.en}.` }),
  (n) => ({ es: `Ese es ${n.es}. Sin prisa, mijo.`, en: `That one is ${n.en}. No rush, mijo.` }),
];
/** Cuando el anzuelo sube vacío (se turnan). */
export const VACIOS = [
  { es: 'El anzuelo subió solito. Suéltalo cuando el pez pase por en medio.', en: 'The hook came up empty. Drop it when the fish swims past the middle.' },
  { es: 'Ahí viene otra vez. Sin prisa, mijo.', en: 'Here it comes again. No rush, mijo.' },
];
/** Lo que se dice en cada caso, en los dos idiomas (la vista elige). Siempre nombra el pez que salió: así se aprende también al fallar. */
export function dichoDe(e) {
  const n = nombrePez(e);
  if (e.tipo === 'bien') return e.racha >= 2 ? { es: `¡Ese es! ${capital(n.es)}. Van ${e.racha} seguidos.`, en: `That’s the one! ${capital(n.en)}. That’s ${e.racha} in a row.` } : { es: `¡Ese es! ${capital(n.es)}.`, en: `That’s the one! ${capital(n.en)}.` };
  if (e.tipo === 'otro') return OTROS[(e.n || 0) % OTROS.length](n);
  if (e.tipo === 'vacio') return VACIOS[(e.n || 0) % VACIOS.length];
  if (e.tipo === 'empieza') return { es: 'Toca el agua para soltar el anzuelo.', en: 'Tap the water to drop the hook.' };
  return { es: '', en: '' };
}

/** La cuenta de la ronda que se cerró (sale arriba del cuento de la siguiente). */
export function cuentaDe(e) {
  const n = e.ronda + 1, pEs = e.sinPista ? ` · sin pista +${e.sinPista}` : '', pEn = e.sinPista ? ` · no hint +${e.sinPista}` : '';
  return {
    es: `Ronda ${n}: ${e.peces} peces en ${e.lanzadas} lanzadas · buen tino +${e.tino}${pEs}`,
    en: `Round ${n}: ${e.peces} fish in ${e.lanzadas} casts · good aim +${e.tino}${pEn}`,
  };
}

/** Las palabras de la partida para repasar al final: de `c:rojo` o `n:7` a su nombre en los dos idiomas. */
export function palabraDe(w) {
  const [t, v] = String(w).split(':'), x = t === 'c' ? colorDe(v) : t === 'n' ? numeroDe(+v) : null;
  return x ? { es: x.es, en: x.en } : null;
}

/** Lo que dice Granma al terminar. Siempre se termina con todos los peces: aquí nadie pierde. */
export function alTerminarPesca(puntos, nuevo, fallos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. ¡Qué buen tino!`, en: `New record, mijo! ${puntos} points. What good aim!` };
  if (!fallos) return { es: `¡Puros peces que sí eran, mijo! ${puntos} puntos. Ya te sabes los colores y los números.`, en: `Every fish was the right one, mijo! ${puntos} points. You know your colors and numbers now.` };
  return { es: `¡Muy bien, mijo! ${puntos} puntos. Y todos los peces regresaron al agua.`, en: `Very good, mijo! ${puntos} points. And every fish went back in the water.` };
}
