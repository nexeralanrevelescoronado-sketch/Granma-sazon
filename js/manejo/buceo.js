// «Tesoros del mar» (SPEC-manejo-buceo): en el mar de Manejar, con la lancha parada junto a una boya de buceo, la persona se pone el
// traje, el visor y el tanque y baja a buscar tres cofres en el fondo. Cada cofre trae un tesoro con su palabra en los dos idiomas.
// Hay tiburones de caricatura que patrullan y, si te ven cerca, se te avientan: el golpe te empuja y te quita un poco de aire. El arpón
// (pedido del dueño, dic 2026) los deshace en burbujas, sin nada feo. El botón de nadar rápido gasta su medidor y un poco más de aire.
// El aire se acaba bajo el agua y se llena en la superficie; si se acaba, Granma te sube despacito a respirar (nadie sale lastimado).
// Se gana con los tres cofres y volviendo a la superficie.
//
// Lógica PURA y con semilla: sin DOM, corre igual en Node y en el navegador, así que la prueba juega partidas enteras con un ayudante.
// La vista (`../vistas/manejo-buceo.js`) dibuja de lado en un lienzo 2D y lee los mandos. Es gratis (no cuesta ficha) y guarda su mejor
// marca con las de las maquinitas. Medidas en metros y segundos: x a lo ancho, y hacia abajo (0 es la superficie).
import { azar } from './maquinitas.js';

/** Medidas del juego. `nado`/`turbo`: rapidez del buzo; `persigue` es menor que `nado` para que siempre se pueda escapar. */
export const BUCEO = {
  ancho: 140, aire: 60, gasto: 1, gastoTurbo: 1.6, llena: 25, poco: 20, superficie: 0.55, techoTiburon: 2.6,
  nado: 3, turbo: 6, agarre: 6, medidorGasta: 0.25, medidorLlena: 0.2, medidorMin: 0.06,
  radioBuzo: 0.6, radioCofre: 1.35, cofres: 3,
  tiburones: 3, maxTiburones: 4, patrulla: 1.6, persigue: 2.6, ve: 7, choque: 1.35, golpeAire: 12, empuje: 5, invencible: 1.6, aleja: 2.4, vuelve: 14,
  arponVel: 13, arponVida: 0.9, recarga: 0.55, tinoX: 1.3, tinoY: 0.75, subeSolo: 4,
};
/** Los puntos: cada cofre, cada tiburón hecho burbujas, el bono por rapidez (baja con el tiempo) y el de no llevarse ni un golpe. */
export const PREMIOS = { cofre: 100, tiburon: 50, rapidezMax: 150, limpio: 60 };

/** Los tesoros que puede traer un cofre: palabras sencillas del mar, en los dos idiomas (sin marcas, todo de uso común). */
export const TESOROS = [
  { id: 'perla', es: 'perla', en: 'pearl', ico: '⚪' },
  { id: 'moneda', es: 'moneda de oro', en: 'gold coin', ico: '🪙' },
  { id: 'concha', es: 'concha', en: 'seashell', ico: '🐚' },
  { id: 'estrella', es: 'estrella de mar', en: 'starfish', ico: '⭐' },
  { id: 'anillo', es: 'anillo', en: 'ring', ico: '💍' },
  { id: 'corona', es: 'corona', en: 'crown', ico: '👑' },
  { id: 'collar', es: 'collar', en: 'necklace', ico: '📿' },
];
export const tesoroDe = (id) => TESOROS.find((t) => t.id === id) || null;

/** Nombre, lo que dice Granma y cómo se juega. `cuidado`: lo que Granma aclara del mar de verdad. */
export const BUCEO_TXT = {
  nombre: { es: 'Tesoros del mar', en: 'Sea Treasures' },
  granma: {
    es: 'Ponte el visor y el tanque, mijo. Allá abajo hay tres cofres con tesoros. Si un tiburón se te avienta, tu arpón lo deshace en burbujas.',
    en: 'Put on your mask and tank, mijo. There are three treasure chests down there. If a shark comes at you, your harpoon turns it into bubbles.',
  },
  como: {
    es: 'Nada con la cruz o las flechas. 🚀 nada más rápido y 🔱 lanza el arpón. Sube a respirar antes de que se acabe el aire.',
    en: 'Swim with the pad or the arrow keys. 🚀 swims faster and 🔱 shoots the harpoon. Go up to breathe before your air runs out.',
  },
  cuidado: {
    es: 'En el mar de verdad se bucea con un adulto y con quien sepa enseñar. Los tiburones de verdad cuidan el mar; estos son de caricatura.',
    en: 'In the real sea, you dive with an adult and someone who can teach you. Real sharks take care of the sea; these are cartoons.',
  },
};

const DICHOS = {
  golpe: { es: '¡Uy, te empujó el tiburón! Te quitó un poquito de aire.', en: 'Whoa, the shark bumped you! You lost a little air.' },
  tiburon: { es: '¡Pum! Se hizo burbujas.', en: 'Pop! It turned into bubbles.' },
  poco: { es: 'Te queda poco aire, mijo: sube a respirar.', en: 'You’re low on air, mijo: go up and breathe.' },
  sinAire: { es: 'Se acabó el aire: te subo despacito a respirar, mijo.', en: 'Out of air: I’ll float you up slowly to breathe, mijo.' },
  lleno: { es: 'Aire lleno. ¡Abajo otra vez!', en: 'Full air. Back down again!' },
  sube: { es: '¡Ya están los tres! Sube a la lancha, mijo.', en: 'You have all three! Swim up to the boat, mijo.' },
};
/** Lo que dice Granma con cada cosa que pasa (bilingüe; la vista elige el idioma). */
export function dichoDe(e) {
  if (!e) return { es: '', en: '' };
  if (e.tipo === 'cofre') {
    const t = tesoroDe(e.id);
    if (!t) return { es: '', en: '' };
    if (e.quedan > 0) return { es: `¡Un cofre! Traía: ${t.es}. Te faltan ${e.quedan}.`, en: `A chest! It had: ${t.en}. ${e.quedan} to go.` };
    return { es: `¡Un cofre! Traía: ${t.es}. ${DICHOS.sube.es}`, en: `A chest! It had: ${t.en}. ${DICHOS.sube.en}` };
  }
  return DICHOS[e.tipo] || { es: '', en: '' };
}

/** Lo que dice Granma al terminar. Nunca regaña: siempre anima a la otra. */
export function alTerminarBuceo(puntos, nuevo, gano, cofres = 0) {
  if (gano && nuevo) return { es: `¡Los tres tesoros y nueva marca, mijo! ${puntos} puntos. ¡Qué buen buceo!`, en: `All three treasures and a new record, mijo! ${puntos} points. What a great dive!` };
  if (gano) return { es: `¡Los tres tesoros, mijo! ${puntos} puntos. Vamos a guardarlos en el baúl de la casa.`, en: `All three treasures, mijo! ${puntos} points. Let’s keep them in the chest at home.` };
  if (cofres > 0) return { es: `Encontraste ${cofres} de 3 tesoros, mijo. ¡Otra vez y van los tres!`, en: `You found ${cofres} of 3 treasures, mijo. Once more and you’ll get all three!` };
  return { es: 'Ya conoces el fondo del mar, mijo. ¡Otra vez y encuentras los cofres!', en: 'Now you know the sea floor, mijo. Once more and you’ll find the chests!' };
}

// ---------------------------------------------------------------------------------------------------- el fondo y la partida
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/** La hondura del fondo en x (metros): entre 13.5 y 19, con lomas suaves que cambian con la semilla. */
export function fondoDe(st, x) {
  const f = st.fases;
  return clamp(16.2 + 2.1 * Math.sin(x * 0.17 + f[0]) + 1.1 * Math.sin(x * 0.43 + f[1]) + 0.5 * Math.sin(x * 1.1 + f[2]), 13.5, 19);
}

/** Una partida nueva. El buzo empieza en la superficie, junto a la lancha (x = 6). */
export function crearBuceo(semilla = 1) {
  const r = azar(semilla);
  const st = {
    r, t: 0, puntos: 0, fin: false, gano: false, eventos: [], aprendidas: [], golpes: 0, burbujas: 0,
    fases: [r() * 6.283, r() * 6.283, r() * 6.283],
    b: { x: 6, y: BUCEO.superficie * 0.6, vx: 0, vy: 0, mira: 1, aire: BUCEO.aire, medidor: 1, turbo: false, inv: 0, subiendo: false, recarga: 0, avisoPoco: false, abajo: false, bajo: 0 },
    cofres: [], tiburones: [], arpones: [], nubes: [], deco: [], esperas: [], sig: 1,
  };
  // los cofres, uno en cada tercio del ancho (el primero no muy cerca de la lancha), con tres tesoros distintos
  const ids = TESOROS.map((t) => t.id);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  const tramos = [[22, 45], [62, 95], [108, 134]];
  tramos.forEach(([a, b], k) => { const x = a + r() * (b - a); st.cofres.push({ x, y: fondoDe(st, x) - 0.45, id: ids[k], ya: false }); });
  // los tiburones: patrullan de un lado a otro a media agua, repartidos y lejos de la lancha
  for (let k = 0; k < BUCEO.tiburones; k++) st.tiburones.push(nuevoTiburon(st, 34 + k * 40 + r() * 10));
  // lo de adorno del fondo: algas, corales y piedras (con la semilla, para que la vista no invente)
  for (let x = 1.5; x < BUCEO.ancho - 1; x += 1.6 + r() * 2.4) {
    const q = r();
    st.deco.push({ tipo: q < 0.45 ? 'alga' : q < 0.8 ? 'coral' : 'piedra', x, alto: 0.8 + r() * 1.8, c: Math.floor(r() * 4) });
  }
  return st;
}

function nuevoTiburon(st, x) {
  const r = st.r, y = clamp(4 + r() * 8, BUCEO.techoTiburon + 1, fondoDe(st, x) - 2.2), rango = 6 + r() * 6;
  return { id: st.sig++, x, y, y0: y, x0: Math.max(2, x - rango), x1: Math.min(BUCEO.ancho - 2, x + rango), dir: r() < 0.5 ? -1 : 1, vx: 0, vy: 0, modo: 'patrulla', t: 0 };
}

/**
 * Un paso del juego. `mando`: { dx, dy } entre -1 y 1 (dy positivo es hacia abajo), `turbo` y `arpon` (apretados). Los eventos del paso
 * quedan en `st.eventos` (se vacía al empezar cada paso).
 */
export function pasoBuceo(st, dt, mando = {}) {
  st.eventos = [];
  if (st.fin) return st;
  dt = clamp(+dt || 0, 0, 0.05);
  st.t += dt;
  const B = BUCEO, b = st.b;
  // --- los mandos (cuando se acaba el aire, Granma lo sube y no se nada solo)
  let dx = clamp(+mando.dx || 0, -1, 1), dy = clamp(+mando.dy || 0, -1, 1);
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  if (Math.abs(dx) > 0.2) b.mira = dx > 0 ? 1 : -1;
  b.turbo = !!mando.turbo && !b.subiendo && b.medidor > B.medidorMin && l > 0.15;
  const vel = b.turbo ? B.turbo : B.nado;
  let tx = dx * vel, ty = dy * vel;
  if (b.subiendo) { tx = 0; ty = -B.subeSolo; }
  const k = Math.min(1, dt * B.agarre);
  b.vx += (tx - b.vx) * k; b.vy += (ty - b.vy) * k;
  b.x = clamp(b.x + b.vx * dt, 1, B.ancho - 1);
  b.y = clamp(b.y + b.vy * dt, B.superficie * 0.6, fondoDe(st, b.x) - B.radioBuzo);
  b.medidor = clamp(b.turbo ? b.medidor - B.medidorGasta * dt : b.medidor + B.medidorLlena * dt, 0, 1);
  b.inv = Math.max(0, b.inv - dt); b.recarga = Math.max(0, b.recarga - dt);
  // --- el aire: se gasta abajo y se llena arriba
  const arriba = b.y <= B.superficie;
  if (arriba) {
    const antes = b.aire;
    b.aire = Math.min(B.aire, b.aire + B.llena * dt);
    if (b.subiendo) { b.subiendo = false; b.vy = 0; }
    if (b.abajo && b.bajo < B.aire * 0.6 && antes < B.aire && b.aire >= B.aire) st.eventos.push({ tipo: 'lleno' });
    if (b.aire >= B.aire) { b.abajo = false; b.bajo = B.aire; }
    if (b.aire > B.poco) b.avisoPoco = false;
    // ganar: los tres cofres y de vuelta en la superficie
    if (st.cofres.every((c) => c.ya)) return terminar(st, true);
  } else {
    if (!b.abajo) { b.abajo = true; b.bajo = b.aire; }
    b.aire = Math.max(0, b.aire - (b.turbo ? B.gastoTurbo : B.gasto) * dt);
    b.bajo = Math.min(b.bajo, b.aire);
    if (!b.avisoPoco && b.aire <= B.poco && b.aire > 0) { b.avisoPoco = true; st.eventos.push({ tipo: 'poco' }); }
    if (b.aire <= 0 && !b.subiendo) { b.subiendo = true; st.eventos.push({ tipo: 'sinAire' }); }
  }
  // --- los cofres
  for (const c of st.cofres) {
    if (c.ya || Math.hypot(c.x - b.x, c.y - b.y) > B.radioCofre) continue;
    c.ya = true; st.puntos += PREMIOS.cofre;
    if (!st.aprendidas.includes(c.id)) st.aprendidas.push(c.id);
    st.eventos.push({ tipo: 'cofre', id: c.id, puntos: PREMIOS.cofre, quedan: st.cofres.filter((o) => !o.ya).length, x: c.x, y: c.y });
  }
  // --- el arpón: sale hacia donde mira el buzo
  if (mando.arpon && b.recarga <= 0 && !b.subiendo) {
    b.recarga = B.recarga;
    st.arpones.push({ x: b.x + b.mira * 0.8, y: b.y + 0.05, vx: b.mira * B.arponVel, vida: B.arponVida });
    st.eventos.push({ tipo: 'arpon' });
  }
  for (const a of st.arpones) {
    a.x += a.vx * dt; a.vida -= dt;
    if (a.x < 0 || a.x > B.ancho) a.vida = 0;
    for (const s of st.tiburones) {
      if (a.vida <= 0 || s.fuera) continue;
      if (Math.abs(s.x - a.x) < B.tinoX && Math.abs(s.y - a.y) < B.tinoY) {
        a.vida = 0; s.fuera = true; st.puntos += PREMIOS.tiburon; st.burbujas += 1;
        st.nubes.push({ x: s.x, y: s.y, t: 0 });
        st.eventos.push({ tipo: 'tiburon', x: s.x, y: s.y, puntos: PREMIOS.tiburon });
        st.esperas.push(B.vuelve);
      }
    }
  }
  st.arpones = st.arpones.filter((a) => a.vida > 0);
  st.tiburones = st.tiburones.filter((s) => !s.fuera);
  for (const n of st.nubes) n.t += dt;
  st.nubes = st.nubes.filter((n) => n.t < 1.2);
  // --- los tiburones: patrullan; si ven al buzo bajo el agua, se le avientan (más lento que nadar); después de chocar se alejan un rato
  for (const s of st.tiburones) {
    s.t = Math.max(0, s.t - dt);
    const ddx = b.x - s.x, ddy = b.y - s.y, d = Math.hypot(ddx, ddy);
    if (s.modo !== 'aleja' && b.y > B.techoTiburon - 0.4 && !b.subiendo && d < B.ve) s.modo = 'persigue';
    else if (s.modo === 'persigue' && (d > B.ve * 1.5 || b.y < B.techoTiburon - 0.8 || b.subiendo)) s.modo = 'patrulla';
    else if (s.modo === 'aleja' && s.t <= 0) s.modo = 'patrulla';
    let vx = 0, vy = 0;
    if (s.modo === 'persigue') { vx = (ddx / (d || 1)) * B.persigue; vy = (ddy / (d || 1)) * B.persigue; }
    else if (s.modo === 'aleja') { vx = -Math.sign(ddx || s.dir) * B.patrulla * 1.6; vy = (s.y0 - s.y) * 0.8; }
    else {
      if (s.x <= s.x0) s.dir = 1; else if (s.x >= s.x1) s.dir = -1;
      vx = s.dir * B.patrulla; vy = (s.y0 - s.y) * 0.6;
    }
    const ks = Math.min(1, dt * 3);
    s.vx += (vx - s.vx) * ks; s.vy += (vy - s.vy) * ks;
    s.x = clamp(s.x + s.vx * dt, 1.5, B.ancho - 1.5);
    s.y = clamp(s.y + s.vy * dt, B.techoTiburon, fondoDe(st, s.x) - 1.2);
    if (Math.abs(s.vx) > 0.15) s.dir = s.vx > 0 ? 1 : -1;
    // el choque: empuja al buzo hacia atrás y le quita un poco de aire; un ratito no le vuelve a pasar
    if (b.inv <= 0 && !arriba && Math.hypot(b.x - s.x, b.y - s.y) < B.choque) {
      b.inv = B.invencible; st.golpes += 1;
      b.aire = Math.max(0, b.aire - B.golpeAire);
      const ex = Math.sign(b.x - s.x) || -s.dir;
      b.vx = ex * B.empuje; b.vy = -1.5;
      s.modo = 'aleja'; s.t = B.aleja;
      st.eventos.push({ tipo: 'golpe' });
      if (b.aire <= 0 && !b.subiendo) { b.subiendo = true; st.eventos.push({ tipo: 'sinAire' }); }
    }
  }
  // --- vuelven tiburones nuevos, lejos del buzo (con dos cofres encontrados, hasta cuatro a la vez)
  st.esperas = st.esperas.map((w) => w - dt);
  const quiere = st.cofres.filter((c) => c.ya).length >= 2 ? B.maxTiburones : B.tiburones;
  while (st.esperas.length && st.esperas[0] <= 0) {
    st.esperas.shift();
    if (st.tiburones.length < quiere) st.tiburones.push(nuevoTiburon(st, b.x > B.ancho / 2 ? 6 + st.r() * 8 : B.ancho - 6 - st.r() * 8));
  }
  if (st.tiburones.length + st.esperas.length < quiere) st.esperas.push(B.vuelve);
  return st;
}

/** Termina la partida: con los tres cofres se suma el bono de rapidez y, si no hubo golpes, el de limpio. */
function terminar(st, gano) {
  if (st.fin) return st;
  st.fin = true; st.gano = !!gano;
  let rapidez = 0, limpio = 0;
  if (gano) {
    rapidez = Math.max(0, Math.round(PREMIOS.rapidezMax - Math.max(0, st.t - 90)));
    limpio = st.golpes === 0 ? PREMIOS.limpio : 0;
    st.puntos += rapidez + limpio;
  }
  st.eventos.push({ tipo: 'fin', gano: st.gano, puntos: st.puntos, rapidez, limpio });
  return st;
}

/** Cuántos cofres lleva. */
export const cofresDe = (st) => st.cofres.filter((c) => c.ya).length;

// ---------------------------------------------------------------------------------------------------- dónde se puede bajar
/** Qué tan cerca de la boya de buceo (m) y qué tan despacio (m/s) hay que ir para que salga «🤿 Bucear». */
export const RADIO_BUCEO = 25, VEL_BUCEO = 1.6;
/** El punto de buceo donde se puede bajar (la lancha casi parada, cerca de su boya), o null. Puro. */
export function puntoParaBucear(puntos, x, z, vel) {
  if (!Array.isArray(puntos) || !Number.isFinite(x) || !Number.isFinite(z) || !(Math.abs(vel) <= VEL_BUCEO)) return null;
  let mejor = null, dm = RADIO_BUCEO;
  for (const p of puntos) { const d = Math.hypot(p.x - x, p.z - z); if (d <= dm) { dm = d; mejor = p; } }
  return mejor;
}
