// «¡Fuera, traviesos!»: la quinta maquinita de la Dulcería (SPEC-manejo-traviesos). Un juego de acción propio, de avanzar hacia delante:
// unos animalitos traviesos se llevan la comida y tú corres lanzando granitos de maíz CERCA de ellos para espantarlos. Se asustan, sueltan
// lo que traían (y ahí se aprende su nombre en los dos idiomas) y se van corriendo. Nadie sale lastimado: ni ellos ni quien juega, que
// solo tropieza y pierde un corazón. Son tres historias: los cuervos de la milpa, los ratoncitos del mercado y los mapaches de la fiesta;
// cada una termina con el más travieso de todos, que aguanta varios granitos. A las gallinas de la casa no se les avienta nada.
//
// Lógica PURA y con semilla: sin DOM, corre igual en Node y en el navegador, y el estado es solo datos (se puede copiar), así que la prueba
// juega las tres historias completas con un ayudante. La vista (`../vistas/manejo-traviesos.js`) dibuja y lee los mandos.
// Cuesta una ficha de $1 del domingo, como las demás maquinitas.
//
// Medidas: `x` hacia delante y `y` hacia ARRIBA, en «pasos» (quien juega mide 0.9); el piso está en y = 0.
import { azar, juegoDe } from './maquinitas.js';
import { producto } from './marchante.js';

/**
 * Medidas del juego. `atras`: cuánto se puede regresar; `sale`: tan atrás un travieso ya se fue con lo que traía; `nace`: tan adelante
 * aparecen (siempre fuera de la pantalla, que enseña de 14 a 20 pasos). `mira` y `miraAlto`: hasta dónde se apunta solo. `morral`: los
 * granitos que caben; cada maíz del camino da `porMaiz` y, si quedan menos de `brotaHasta`, sale uno cada `brota` segundos (nunca se queda
 * uno sin nada). `respiro`: lo que tarda el más travieso en volver a asustarse. `tapon`: en un «alto» no se avanza más que eso.
 */
export const TRAVIESOS = {
  vidas: 3, g: 40, salto: 13, corte: 5.5, vel: 5.6, acel: 50, frena: 60, aire: 30, sueltaAire: 12, vyMax: 20, coyote: 0.1, colchon: 0.12,
  ancho: 0.6, altoNino: 0.9, invencible: 1.3, atras: 3.6, sale: 6.2, nace: 15, inicio: 2,
  velGrano: 15, vidaGrano: 0.62, enfria: 0.32, punio: 8, abanico: 0.2, mano: 0.62, mira: [0.3, 8], miraAlto: [-1.2, 5.5], giro: [-0.5, 1.15],
  morral: 20, porMaiz: 3, brota: 0.8, brotaHasta: 6, arena: 12, entraArena: 3, despedida: 1.2, respiro: 0.9, tapon: 5, dt: 1 / 60,
};
/** Los animalitos: tamaño, rapidez y cuántos granitos aguantan antes de soltar lo que traen. */
export const BICHOS = {
  cuervo: { ancho: 0.9, alto: 0.6, vel: 3.0, aguante: 1 },
  raton: { ancho: 0.6, alto: 0.42, vel: 3.8, aguante: 1 },
  mapache: { ancho: 0.9, alto: 0.85, vel: 2.4, aguante: 2 },
  gallina: { ancho: 0.8, alto: 0.7, vel: 1.2, aguante: 0 },
};
/** Los puntos: lo que se recupera, un maíz del camino, una gallina asustada (se resta sin bajar de 0), el más travieso, que no se lleven nada, la rapidez y cada corazón al final. */
export const PREMIOS = { cosa: 5, maiz: 1, amiga: 5, jefe: 30, todas: 40, rapidez: 30, corazon: 10 };

/** Nombre, lo que dice Granma y cómo se juega: lo mismo que se lee en la hoja de la Dulcería (`JUEGOS` en maquinitas.js). */
export const TRAVIESOS_TXT = juegoDe('traviesos');

// ---------------------------------------------------------------------------------------------------- las tres historias
// Cada historia es una lista de «olas»: al llegar a `x` salen por delante esos traviesos. c = cuervo (a qué altura vuela; con `baja`, se
// deja caer a la altura de quien juega), r = ratón, m = mapache. El segundo dato es cuántos segundos después sale.
const c = (alto, espera = 0, baja = false) => ({ tipo: 'cuervo', alto, espera, baja });
const r = (espera = 0) => ({ tipo: 'raton', espera });
const m = (espera = 0) => ({ tipo: 'mapache', espera });
const ola = (x, ...de) => ({ x, de });
/** Un «alto»: vienen muchos, uno tras otro, y no se avanza hasta que pasen todos (espantados o no). */
const alto = (x, ...de) => ({ x, de, alto: true });
/** Una hilera de maíz en el piso o en arco (para brincar por ella). */
const maiz = (x, n, y = 0.5, arco = 0) => Array.from({ length: n }, (_, k) => ({ tipo: 'maiz', x: x + k * 0.9, y: y + arco * Math.sin((Math.PI * (k + 0.5)) / n) }));

export const HISTORIAS = [
  {
    id: 'milpa', par: 95, arena: 124,
    nombre: { es: 'Los cuervos de la milpa', en: 'The Crows in the Cornfield' },
    cuento: { es: 'Los cuervos se llevan la cosecha, mijo. Aviéntales granitos de maíz cerquita: se espantan, sueltan lo que traen y se van volando.', en: 'The crows are carrying off the harvest, mijo. Toss corn kernels near them: they get startled, drop what they carry and fly away.' },
    cosas: ['elote', 'frijoles', 'chile', 'jitomate', 'zanahoria', 'papa'],
    jefe: { tipo: 'cuervo', aguante: 6, lleva: 'sandia', ancho: 1.6, alto: 1.1, nombre: { es: 'el cuervo mayor', en: 'the big crow' } },
    olas: [
      ola(8, c(2.2)), ola(16, c(3.0), c(2.0, 0.9)), ola(27, c(2.6), c(3.4, 0.6), c(1.9, 1.2)), ola(38, c(2.4, 0, true)),
      alto(50, c(3.0), c(2.2, 0.8), c(2.6, 1.8, true), r(2.6), c(3.4, 3.4), c(2.0, 4.2), c(2.4, 5.4, true), c(3.0, 6.2)),
      ola(66, r(), c(2.8, 0.6)), ola(76, c(2.2, 0, true), c(3.0, 0.7), r(1.3)), ola(87, r(), r(0.9), c(2.6, 0.5)),
      alto(98, c(2.4), r(0.6), c(3.2, 1.2), c(2.0, 2.0), r(3.0), c(2.6, 3.6, true), c(3.4, 4.4), r(5.2), c(2.2, 6.0, true), c(2.8, 6.8)),
      ola(114, c(2.2, 0, true), c(2.6, 1.0, true)),
    ],
    gallinas: [43, 82], nopales: [22, 70, 109],
    tablas: [[30, 1.6, 3], [58, 1.6, 3], [62, 3.0, 3]],
    premios: [...maiz(11, 3), ...maiz(30.4, 3, 2.1), ...maiz(45, 3), ...maiz(58.4, 3, 2.1), { tipo: 'costal', x: 63.5, y: 3.5 }, ...maiz(78, 3, 0.5, 1.2), ...maiz(92, 3), ...maiz(105, 2), { tipo: 'corazon', x: 118, y: 1.7 }],
  },
  {
    id: 'mercado', par: 105, arena: 132,
    nombre: { es: 'Los ratoncitos del mercado', en: 'The Little Mice at the Market' },
    cuento: { es: 'Ahora son los ratoncitos, mijo: corren por el piso con lo del puesto. Si uno se te acerca mucho, bríncalo.', en: 'Now it’s the little mice, mijo: they run along the floor with things from the stall. If one gets too close, hop over it.' },
    cosas: ['cebolla', 'aguacate', 'naranja', 'huevos', 'platano', 'limon'],
    jefe: { tipo: 'raton', aguante: 6, lleva: 'queso', ancho: 1.0, alto: 0.7, nombre: { es: 'el ratón más veloz', en: 'the fastest mouse' } },
    olas: [
      ola(8, r()), ola(15, r(), r(0.8)), ola(25, c(2.6), r(0.6), r(1.4)), ola(36, m()),
      alto(47, r(), r(0.7), c(2.4, 1.2), r(2.0), m(2.6), r(3.6), c(2.2, 4.2, true), r(5.0), r(5.6), c(3.0, 6.4)),
      ola(63, m(), r(0.9), c(3.2, 1.2)), ola(74, r(), r(0.7), c(2.6, 1.3)), ola(85, m(), c(2.4, 0.6, true), r(1.6)),
      alto(96, r(), m(0.5), r(1.4), c(2.6, 2.0), r(2.8), r(3.4), m(4.2), c(2.2, 5.0, true), r(5.8), r(6.4), c(3.2, 7.0)),
      ola(112, r(), c(3.0, 0.4), m(1.3)), ola(121, r(), r(0.8), c(2.2, 1.2, true)),
    ],
    gallinas: [31, 68, 116], nopales: [20, 58, 80],
    tablas: [[38, 1.6, 3], [42, 3.0, 3], [88, 1.6, 4]],
    premios: [...maiz(10, 3), ...maiz(27, 3, 0.5, 1.2), ...maiz(38.4, 3, 2.1), { tipo: 'costal', x: 43.5, y: 3.5 }, ...maiz(55, 2), ...maiz(70, 3), ...maiz(88.4, 4, 2.1), ...maiz(107, 3), { tipo: 'corazon', x: 126, y: 1.7 }],
  },
  {
    id: 'fiesta', par: 120, arena: 138,
    nombre: { es: 'Los mapaches de la fiesta', en: 'The Raccoons at the Party' },
    cuento: { es: 'Los mapaches quieren la comida de la fiesta, mijo. Son tercos: a cada uno le tocan dos granitos para que suelte lo que trae.', en: 'The raccoons want the party food, mijo. They’re stubborn: each one takes two kernels before it drops what it carries.' },
    cosas: ['flores', 'limon', 'chile', 'huevos', 'papa', 'zanahoria'],
    jefe: { tipo: 'mapache', aguante: 8, lleva: 'pan', ancho: 1.3, alto: 1.2, nombre: { es: 'el mapache goloso', en: 'the sweet-toothed raccoon' } },
    olas: [
      ola(8, m()), ola(17, m(), c(2.6, 0.6)), ola(28, r(), m(0.8), c(3.2, 1.2)), ola(40, c(2.2, 0, true), m(0.9)),
      alto(52, m(), r(0.8), c(2.6, 1.4), m(2.2), c(2.2, 3.0, true), r(3.8), m(4.6), c(3.2, 5.4), r(6.2), m(7.0)),
      ola(68, c(2.8), c(2.0, 0.6), m(1.0), r(1.8)), ola(79, m(), c(2.4, 0.5, true), r(1.4)), ola(90, r(), m(0.6), m(1.8), c(3.2, 1.0)),
      alto(101, m(), m(0.9), c(2.4, 1.6), r(2.4), c(2.2, 3.2, true), m(4.0), r(4.8), c(3.0, 5.4), m(6.2), r(7.0), c(2.2, 7.8, true), m(8.6)),
      ola(118, c(2.2, 0, true), m(0.7), r(1.5)), ola(128, m(), r(0.7), c(2.6, 1.1)),
    ],
    gallinas: [35, 73, 123], nopales: [24, 62, 95],
    tablas: [[44, 1.6, 3], [82, 1.6, 3], [86, 3.0, 3]],
    premios: [...maiz(11, 3), ...maiz(30, 3, 0.5, 1.2), ...maiz(44.4, 3, 2.1), ...maiz(48, 2), ...maiz(64, 3), ...maiz(82.4, 3, 2.1), { tipo: 'costal', x: 87.5, y: 3.5 }, ...maiz(97, 3), ...maiz(113, 3), { tipo: 'corazon', x: 132, y: 1.7 }],
  },
];
/** Cuántas cosas trae el más travieso: una cada dos granitos y la suya al final. */
const cosasDelJefe = (j) => Math.floor((j.aguante - 1) / 2) + 1;
/** Cuántas cosas se pueden recuperar en una historia. */
export const totalDe = (nivel) => { const H = HISTORIAS[nivel]; return H.olas.reduce((n, o) => n + o.de.length, 0) + cosasDelJefe(H.jefe); };

// ---------------------------------------------------------------------------------------------------- la partida

function revolver(rr, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rr() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const toca = (ax0, ay0, ax1, ay1, bx0, by0, bx1, by1) => ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;
const entre = (v, a, b) => Math.max(a, Math.min(b, v));

/** Pone la historia `st.nivel`: a quien juega al inicio, las gallinas, el maíz del camino y qué trae cada travieso (según la semilla). */
function cargar(st) {
  const H = HISTORIAS[st.nivel], B = TRAVIESOS, rr = azar(st.semilla * 31 + st.nivel * 7919 + 5);
  let bolsa = [];
  const saca = () => { if (!bolsa.length) bolsa = revolver(rr, H.cosas); return bolsa.pop(); };
  st.olas = H.olas.map((o, k) => ({ x: o.x, ya: false, alto: !!o.alto, de: o.de.map((d) => ({ ...d, ola: k, lleva: saca(), fase: rr() * 6.28 })) }));
  st.delJefe = Array.from({ length: cosasDelJefe(H.jefe) - 1 }, saca);
  st.cola = []; st.granos = [];
  st.bichos = H.gallinas.map((x) => ({ n: st.sig++, tipo: 'gallina', amiga: true, x, x0: x, y: 0, vx: 0, vy: 0, ancho: BICHOS.gallina.ancho, alto: BICHOS.gallina.alto, dir: rr() < 0.5 ? -1 : 1, estado: 'pasea', t: 0, susto: 0 }));
  st.premios = H.premios.map((p) => ({ ...p, ya: false }));
  st.h = { x: B.inicio, y: 0, vx: 0, vy: 0, suelo: true, mira: 1, coyote: 0, colchon: 0, inv: 0, tenia: false, enfria: 0, punio: 0, lanzo: 0, granitos: B.morral, brota: 0, seco: false };
  st.frente = B.inicio; st.arena = null; st.alto = null; st.sale = 0; st.tNivel = 0;
  st.total = totalDe(st.nivel); st.recupero = 0; st.perdio = 0; st.amigas = 0;
}

/** Una partida nueva. `fase`: 'cuento' (Granma cuenta la historia; el tiempo no corre) → 'juego' → … → 'fin'. */
export function crearTraviesos(semilla = 1) {
  const st = { juego: 'traviesos', semilla: (semilla >>> 0) || 1, t: 0, puntos: 0, vidas: TRAVIESOS.vidas, nivel: 0, fase: 'cuento', fin: false, gano: false,
    historias: 0, devueltas: 0, resto: 0, sig: 1, eventos: [], aprendidas: [] };
  cargar(st);
  st.eventos.push({ tipo: 'cuento', nivel: 0 });
  return st;
}
/** Ya se leyó el cuento: a correr. */
export function empezarHistoria(st) { if (!st.fin && st.fase === 'cuento') { st.fase = 'juego'; st.resto = 0; } return st; }

function terminar(st, gano) {
  if (st.fin) return;
  st.fin = true; st.gano = gano; st.fase = 'fin';
  if (gano) st.puntos += st.vidas * PREMIOS.corazon;
  st.eventos.push({ tipo: 'fin', puntos: st.puntos, gano });
}
function tropezar(st, que) {
  const h = st.h;
  if (h.inv > 0 || st.fin) return;
  st.vidas -= 1; h.inv = TRAVIESOS.invencible; h.vy = 6; h.vx = -h.mira * 3; h.suelo = false;
  st.eventos.push({ tipo: 'ay', que });
  if (st.vidas <= 0) terminar(st, false);
}
/** El travieso suelta lo que traía: se recupera y se aprende su nombre. */
function devolver(st, b, id, puntos, especial = false) {
  st.recupero += 1; st.devueltas += 1; st.puntos += puntos;
  if (!st.aprendidas.includes(id)) st.aprendidas.push(id);
  st.eventos.push({ tipo: 'devuelve', id, puntos, x: b.x + b.ancho / 2, y: b.y + b.alto / 2, jefe: !!b.jefe, especial });
}
function cerrarHistoria(st) {
  const H = HISTORIAS[st.nivel], todas = st.recupero >= st.total, limpio = todas && st.amigas === 0;
  const rapidez = entre(Math.round((H.par - st.tNivel) / 2), 0, PREMIOS.rapidez);
  const bono = (todas ? PREMIOS.todas : 0) + rapidez;
  st.puntos += bono; st.historias += 1;
  st.eventos.push({ tipo: 'historia', nivel: st.nivel, recupero: st.recupero, total: st.total, todas, limpio, rapidez, bono });
  if (st.nivel >= HISTORIAS.length - 1) { terminar(st, true); return; }
  st.vidas = Math.min(TRAVIESOS.vidas, st.vidas + 1);
  st.nivel += 1; st.fase = 'cuento';
  cargar(st);
  st.eventos.push({ tipo: 'cuento', nivel: st.nivel });
}

/**
 * Hacia dónde sale el granito: al travieso más cercano que esté enfrente (un poco adelantado, porque se mueve) o derecho si no hay ninguno.
 * A las gallinas nunca se les apunta. → { ox, oy, vx, vy, a } (`a`: a quién, o null).
 */
export function apuntar(st) {
  const B = TRAVIESOS, h = st.h, ox = h.x + (h.mira > 0 ? B.ancho : 0), oy = h.y + B.mano;
  let a = null, md = Infinity;
  for (const b of st.bichos) {
    if (b.amiga || b.estado !== 'viene') continue;
    const dx = (b.x + b.ancho / 2 - ox) * h.mira, dy = b.y + b.alto / 2 - oy;
    if (dx < B.mira[0] || dx > B.mira[1] || dy < B.miraAlto[0] || dy > B.miraAlto[1]) continue;
    const d = Math.hypot(dx, dy);
    if (d < md) { md = d; a = b; }
  }
  if (!a) return { ox, oy, vx: h.mira * B.velGrano, vy: 0, a: null };
  const t = md / B.velGrano, cx = a.x + a.ancho / 2 + a.vx * t, cy = Math.max(0.12, a.y + a.alto / 2 + a.vy * t);
  const ang = entre(Math.atan2(cy - oy, Math.max(0.05, (cx - ox) * h.mira)), B.giro[0], B.giro[1]);
  return { ox, oy, vx: h.mira * Math.cos(ang) * B.velGrano, vy: Math.sin(ang) * B.velGrano, a };
}

function nacer(st, d) {
  const B = TRAVIESOS, F = BICHOS[d.tipo];
  st.bichos.push({ n: st.sig++, tipo: d.tipo, x: st.frente + B.nace, y: d.tipo === 'cuervo' ? d.alto : 0, vx: -F.vel, vy: 0, ancho: F.ancho, alto: F.alto, vel: F.vel,
    aguante: F.aguante, lleva: d.lleva, ola: d.ola, estado: 'viene', t: 0, fase: d.fase, alto0: d.alto || 0, baja: !!d.baja, susto: 0 });
}
function nacerJefe(st) {
  const H = HISTORIAS[st.nivel], J = H.jefe, x0 = st.arena.x0;
  st.bichos.push({ n: st.sig++, tipo: J.tipo, jefe: true, x: x0 + TRAVIESOS.arena + 2.5, y: J.tipo === 'cuervo' ? 3.1 : 0, vx: 0, vy: 0, ancho: J.ancho, alto: J.alto, vel: BICHOS[J.tipo].vel,
    aguante: J.aguante, aguante0: J.aguante, lleva: J.lleva, estado: 'viene', t: 0, fase: 0, modo: 'entra', tm: 0, dir: -1, inv: 0, x1: 0, x2: 0, y1: 0 });
  st.eventos.push({ tipo: 'jefe', nivel: st.nivel, que: J.tipo });
}

/** El más travieso de cada historia: cada uno se mueve a su modo, y siempre avisa antes de venirse encima. */
function moverJefe(st, b, dt) {
  const A = TRAVIESOS.arena, x0 = st.arena.x0, izq = x0 + 0.4, der = x0 + A - b.ancho - 0.4, h = st.h, hx = h.x + TRAVIESOS.ancho / 2;
  b.tm += dt; b.inv = Math.max(0, b.inv - dt);
  const quitados = b.aguante0 - b.aguante;
  if (b.tipo === 'cuervo') {
    if (b.modo === 'entra') { b.x -= 4 * dt; if (b.x <= der - 1) { b.modo = 'ronda'; b.tm = 0; b.dir = -1; } }
    else if (b.modo === 'ronda') {
      b.x += b.dir * 2.6 * dt; b.y = 3.1 + 0.3 * Math.sin(b.t * 2.5);
      if (b.x < izq + 1) { b.x = izq + 1; b.dir = 1; } else if (b.x > der - 1) { b.x = der - 1; b.dir = -1; }
      if (b.tm > 2.6 - quitados * 0.15) { b.modo = 'aviso'; b.tm = 0; }
    } else if (b.modo === 'aviso') {
      if (b.tm > 0.7) { // se deja caer hacia donde estaba quien juega y sube del otro lado
        const cx = b.x + b.ancho / 2, lado = hx >= cx ? 1 : -1, largo = Math.max(2.5, Math.abs(hx - cx));
        b.modo = 'baja'; b.tm = 0; b.x1 = b.x; b.y1 = b.y; b.x2 = entre(hx + lado * largo - b.ancho / 2, izq, der);
      }
    } else { // 'baja'
      const dur = 1.5, u = Math.min(1, b.tm / dur);
      b.x = b.x1 + (b.x2 - b.x1) * u; b.y = b.y1 - (b.y1 - 0.15) * Math.sin(Math.PI * u);
      if (u >= 1) { b.modo = 'ronda'; b.tm = 0; b.dir = b.x2 >= b.x1 ? -1 : 1; }
    }
  } else if (b.tipo === 'raton') {
    if (b.modo === 'entra') { b.x -= 5 * dt; if (b.x <= der) { b.x = der; b.modo = 'espera'; b.tm = 0; b.dir = -1; } }
    else if (b.modo === 'espera') { if (b.tm > 1.1) { b.modo = 'corre'; b.tm = 0; } }
    else { // 'corre': de un lado al otro, cada vez un poco más veloz
      b.x += b.dir * (7.2 + quitados * 0.4) * dt;
      if (b.x <= izq) { b.x = izq; b.dir = 1; b.modo = 'espera'; b.tm = 0; } else if (b.x >= der) { b.x = der; b.dir = -1; b.modo = 'espera'; b.tm = 0; }
    }
  } else { // el mapache: brinca a donde estaba quien juega
    if (b.modo === 'entra') { b.x -= 3 * dt; if (b.x <= der - 0.5) { b.modo = 'espera'; b.tm = 0; } }
    else if (b.modo === 'espera') {
      if (b.tm > 1.1 - quitados * 0.04) { b.modo = 'brinca'; b.tm = 0; b.x1 = b.x; b.x2 = entre(hx - b.ancho / 2, izq, der); }
    } else { // 'brinca'
      const dur = 1.0, u = Math.min(1, b.tm / dur);
      b.x = b.x1 + (b.x2 - b.x1) * u; b.y = 4 * 2.8 * u * (1 - u);
      if (u >= 1) { b.y = 0; b.modo = 'espera'; b.tm = 0; }
    }
  }
}

/** Un granito cayó cerca del travieso `b`. */
function espantar(st, b) {
  if (b.jefe) {
    if (b.inv > 0) return;
    b.aguante -= 1; b.inv = TRAVIESOS.respiro;
    st.eventos.push({ tipo: 'toque', que: b.tipo, jefe: true, quedan: b.aguante, x: b.x + b.ancho / 2, y: b.y + b.alto / 2 });
    if (b.aguante <= 0) { b.estado = 'huye'; st.sale = TRAVIESOS.despedida; devolver(st, b, b.lleva, PREMIOS.jefe, true); b.lleva = null; }
    else if ((b.aguante0 - b.aguante) % 2 === 0 && st.delJefe.length) devolver(st, b, st.delJefe.pop(), PREMIOS.cosa);
    return;
  }
  b.aguante -= 1;
  if (b.aguante > 0) { b.susto = 0.45; b.vel *= 1.5; st.eventos.push({ tipo: 'toque', que: b.tipo, jefe: false, quedan: b.aguante, x: b.x + b.ancho / 2, y: b.y + b.alto / 2 }); return; }
  b.estado = 'huye';
  devolver(st, b, b.lleva, PREMIOS.cosa); b.lleva = null;
}

/** Un paso fijo de 1/60 s. */
function unPaso(st, mando) {
  const B = TRAVIESOS, H = HISTORIAS[st.nivel], h = st.h, dt = B.dt, W = B.ancho, HN = B.altoNino;
  st.t += dt; st.tNivel += dt;
  h.inv = Math.max(0, h.inv - dt); h.enfria = Math.max(0, h.enfria - dt); h.punio = Math.max(0, h.punio - dt); h.lanzo = Math.max(0, h.lanzo - dt);
  // correr: acelera y frena pronto (se siente al dedo), con menos agarre en el aire
  const dir = (mando.der ? 1 : 0) - (mando.izq ? 1 : 0);
  if (dir) { h.mira = dir; const a = (h.suelo ? B.acel : B.aire) * dt, meta = dir * B.vel; h.vx += entre(meta - h.vx, -a, a); }
  else { const f = (h.suelo ? B.frena : B.sueltaAire) * dt; h.vx = Math.abs(h.vx) <= f ? 0 : h.vx - Math.sign(h.vx) * f; }
  // brincar: se puede pedir un poquito antes de caer (colchón) y un poquito después de salir de la orilla (coyote)
  if (mando.salto && !h.tenia) h.colchon = B.colchon; else h.colchon = Math.max(0, h.colchon - dt);
  h.tenia = !!mando.salto;
  if (h.colchon > 0 && (h.suelo || h.coyote > 0)) { h.vy = B.salto; h.suelo = false; h.coyote = 0; h.colchon = 0; st.eventos.push({ tipo: 'salto' }); }
  if (!mando.salto && h.vy > B.corte) h.vy = B.corte; // soltar pronto = brinco corto
  h.vy = Math.max(-B.vyMax, h.vy - B.g * dt);
  // a lo ancho: no se regresa más que un poco, y con el más travieso enfrente no se sale de su pedazo
  h.x += h.vx * dt;
  const xMin = st.arena ? st.arena.x0 + 0.2 : Math.max(0, st.frente - B.atras), xMax = st.arena ? st.arena.x0 + B.arena - W - 0.2 : st.alto ? st.alto.x : H.arena + B.arena;
  if (h.x < xMin) { h.x = xMin; if (h.vx < 0) h.vx = 0; } else if (h.x > xMax) { h.x = xMax; if (h.vx > 0) h.vx = 0; }
  st.frente = Math.max(st.frente, h.x);
  // hacia arriba o hacia abajo: el piso y las tablas (se sube a ellas por abajo)
  const piesAntes = h.y;
  h.y += h.vy * dt;
  let suelo = false;
  if (h.vy <= 0) {
    for (const [tx, ty, ta] of H.tablas) if (piesAntes >= ty - 0.001 && h.y <= ty && h.x + W > tx && h.x < tx + ta) { h.y = ty; suelo = true; break; }
    if (!suelo && h.y <= 0) { h.y = 0; suelo = true; }
    if (suelo) h.vy = 0;
  }
  if (suelo) h.coyote = B.coyote; else h.coyote = Math.max(0, h.coyote - dt);
  h.suelo = suelo;
  // el más travieso sale cuando se llega a su pedazo
  if (!st.arena && h.x >= H.arena + B.entraArena) { st.arena = { x0: H.arena }; nacerJefe(st); }
  // las olas: al pasar por su lugar, sus traviesos salen por delante (algunos un ratito después)
  for (const [k, o] of st.olas.entries()) if (!o.ya && st.frente >= o.x) {
    o.ya = true;
    for (const d of o.de) st.cola.push({ ...d });
    if (o.alto) { st.alto = { ola: k, x: o.x + B.tapon, n: o.de.length }; st.eventos.push({ tipo: 'alto', n: o.de.length }); }
  }
  for (const d of st.cola) { d.espera -= dt; if (d.espera <= 0) nacer(st, d); }
  st.cola = st.cola.filter((d) => d.espera > 0);
  // el morral: si quedan poquitos granitos, van saliendo de uno en uno (nunca se queda uno sin nada)
  if (h.granitos < B.brotaHasta) { h.brota += dt; if (h.brota >= B.brota) { h.brota = 0; h.granitos += 1; } } else h.brota = 0;
  // lanzar granitos (dejando apretado salen uno tras otro); con el costal salen tres en abanico
  if (!mando.lanza) h.seco = false;
  if (mando.lanza && h.enfria <= 0) {
    if (h.granitos > 0) {
      const p = apuntar(st), ang = Math.atan2(p.vy, p.vx * h.mira);
      for (const d of h.punio > 0 ? [0, B.abanico, -B.abanico] : [0]) st.granos.push({ n: st.sig++, x: p.ox, y: p.oy, vx: h.mira * Math.cos(ang + d) * B.velGrano, vy: Math.sin(ang + d) * B.velGrano, t: B.vidaGrano });
      h.granitos -= 1; h.enfria = B.enfria; h.lanzo = 0.18;
      st.eventos.push({ tipo: 'lanza' });
    } else if (!h.seco) { h.seco = true; st.eventos.push({ tipo: 'vacio' }); }
  }
  // los traviesos y las gallinas
  const ax0 = h.x + 0.06, ay0 = h.y + 0.04, ax1 = h.x + W - 0.06, ay1 = h.y + HN - 0.06, hx = h.x + W / 2;
  const sale = st.arena ? st.arena.x0 - 3 : st.frente - B.sale;
  for (const b of st.bichos) {
    const px = b.x, py = b.y;
    b.t += dt;
    if (b.amiga) {
      if (b.susto > 0) b.susto = Math.max(0, b.susto - dt);
      else { b.x += b.dir * BICHOS.gallina.vel * dt; if (Math.abs(b.x - b.x0) > 2) { b.x = b.x0 + Math.sign(b.x - b.x0) * 2; b.dir = -b.dir; } }
    } else if (b.estado === 'huye') { // se va corriendo (o volando) por donde vino
      if (b.tipo === 'cuervo') { b.x += 6 * dt; b.y += 4 * dt; } else { b.x += (b.tipo === 'raton' ? 8 : 6) * dt; b.y = Math.max(0, b.y - 6 * dt); }
      if (b.x > st.frente + B.nace + 3 || b.y > 9) b.fuera = true;
    } else if (b.jefe) moverJefe(st, b, dt);
    else if (b.susto > 0) b.susto = Math.max(0, b.susto - dt);
    else {
      b.x -= b.vel * dt;
      if (b.tipo === 'cuervo') {
        // con `baja`, cerca de quien juega se deja caer a su altura; si no, sube y baja poquito al volar
        const cerca = b.baja ? entre(1 - Math.abs(b.x - hx - 1.5) / 4.5, 0, 1) : 0, s = cerca * cerca * (3 - 2 * cerca);
        b.y = b.alto0 + (0.5 - b.alto0) * s + 0.35 * Math.sin(b.t * 3 + b.fase) * (1 - s);
      }
      if (b.x + b.ancho < sale) { b.fuera = true; st.perdio += 1; st.eventos.push({ tipo: 'sellevo', id: b.lleva, que: b.tipo }); }
    }
    b.vx = (b.x - px) / dt; b.vy = (b.y - py) / dt;
    if (!b.amiga && b.estado === 'viene' && !b.fuera && toca(ax0, ay0, ax1, ay1, b.x + 0.08, b.y + 0.06, b.x + b.ancho - 0.08, b.y + b.alto - 0.06)) tropezar(st, b.tipo);
  }
  // los granitos: uno que cae cerca espanta; a las gallinas solo les da un susto (y se pierden puntos)
  for (const g of st.granos) {
    g.x += g.vx * dt; g.y += g.vy * dt; g.t -= dt;
    if (g.y < 0) { g.t = 0; continue; }
    for (const b of st.bichos) {
      if (b.fuera || (!b.amiga && b.estado !== 'viene') || (b.amiga && b.susto > 0)) continue;
      if (g.x < b.x - 0.12 || g.x > b.x + b.ancho + 0.12 || g.y < b.y - 0.12 || g.y > b.y + b.alto + 0.12) continue;
      g.t = 0;
      if (b.amiga) { b.susto = 0.7; st.amigas += 1; st.puntos = Math.max(0, st.puntos - PREMIOS.amiga); st.eventos.push({ tipo: 'amiga', x: b.x + b.ancho / 2, y: b.y + b.alto }); }
      else espantar(st, b);
      break;
    }
  }
  st.granos = st.granos.filter((g) => g.t > 0);
  st.bichos = st.bichos.filter((b) => !b.fuera);
  // el «alto» se acaba cuando ya pasaron todos los de esa ola
  if (st.alto && !st.cola.some((d) => d.ola === st.alto.ola) && !st.bichos.some((b) => b.ola === st.alto.ola && b.estado === 'viene')) { st.alto = null; st.eventos.push({ tipo: 'adelante' }); }
  if (st.fin) return;
  // el maíz del camino (llena el morral), el costal (lo llena todo y por un rato salen tres granitos a la vez) y el corazón
  for (const p of st.premios) {
    if (p.ya || !toca(ax0, ay0, ax1, ay1, p.x - 0.35, p.y - 0.35, p.x + 0.35, p.y + 0.35)) continue;
    p.ya = true;
    if (p.tipo === 'maiz') { st.puntos += PREMIOS.maiz; h.granitos = Math.min(B.morral, h.granitos + B.porMaiz); st.eventos.push({ tipo: 'maiz' }); }
    else if (p.tipo === 'costal') { h.punio = B.punio; h.granitos = B.morral; st.eventos.push({ tipo: 'costal' }); }
    else { const lleno = st.vidas >= B.vidas; if (lleno) st.puntos += PREMIOS.corazon; else st.vidas += 1; st.eventos.push({ tipo: 'corazon', lleno }); }
  }
  // los nopales pican (su orilla es un poco más chica, para que sea justo)
  if (h.inv <= 0) for (const nx of H.nopales) if (toca(ax0, ay0, ax1, ay1, nx + 0.18, 0, nx + 0.82, 0.75)) { tropezar(st, 'nopal'); break; }
  if (st.fin) return;
  // el más travieso ya se fue: se cuenta lo recuperado y sigue la otra historia
  if (st.sale > 0) { st.sale -= dt; if (st.sale <= 0) cerrarHistoria(st); }
}

/**
 * Avanza la partida `dt` segundos con los mandos `{ izq, der, salto, lanza }` (lo que está apretado). Por dentro va en pasos fijos de
 * 1/60 s, así que da igual a cuántos cuadros por segundo dibuje el teléfono. Los avisos para la vista quedan en `st.eventos`.
 */
export function pasoTraviesos(st, dt, mando = {}) {
  st.eventos = [];
  if (st.fin || st.fase !== 'juego') return st;
  st.resto += Math.max(0, Math.min(0.1, +dt || 0));
  for (let n = 0; n < 6 && st.resto >= TRAVIESOS.dt - 1e-9 && !st.fin && st.fase === 'juego'; n++) { st.resto -= TRAVIESOS.dt; unPaso(st, mando); }
  if (st.resto >= TRAVIESOS.dt) st.resto = 0; // el teléfono se atoró un momento: no se recupera de golpe
  return st;
}

// ---------------------------------------------------------------------------------------------------- lo que se dice

/** Lo que se lee al recuperar algo: su nombre en los dos idiomas (lo arma la vista) y esta frase para quien usa lector de pantalla. */
export function dichoDe(e) {
  const p = producto(e.id);
  if (!p) return null;
  if (e.tipo === 'devuelve') return e.especial ? { es: `¡Soltó ${p.es}! Ya se va.`, en: `It dropped ${p.en}! Off it goes.` } : { es: `¡Soltó ${p.es}!`, en: `It dropped ${p.en}!` };
  return { es: `Se llevó ${p.es}. No pasa nada: tú sigue.`, en: `It got away with ${p.en}. That’s okay: keep going.` };
}
/** Lo que pasó al tropezar, dicho con calma, y lo de las gallinas. */
export const TROPIEZOS = {
  cuervo: { es: '¡Uy, el cuervo te despeinó! Aviéntale granitos antes de que baje.', en: 'Whoa, the crow ruffled your hair! Toss kernels before it swoops down.' },
  raton: { es: '¡Uy, tropezaste con el ratón! Bríncalo.', en: 'Whoa, you tripped on the mouse! Hop over it.' },
  mapache: { es: '¡Uy, chocaste con el mapache! Hazte a un lado.', en: 'Whoa, you bumped into the raccoon! Step aside.' },
  nopal: { es: '¡Ay, el nopal pica! Bríncalo.', en: 'Ouch, the cactus pricks! Hop over it.' },
  amiga: { es: 'Esa gallina es de la casa. A ella no, mijo.', en: 'That hen lives here. Not her, mijo.' },
};
/** Lo que se avisa cuando sale el más travieso de la historia. */
export function avisoJefe(nivel) {
  const j = HISTORIAS[nivel].jefe;
  return { es: `¡Ahí viene ${j.nombre.es}! Aguanta ${j.aguante} granitos.`, en: `Here comes ${j.nombre.en}! It takes ${j.aguante} kernels.` };
}
/** Lo que se cuenta al terminar una historia. */
export function cuentaDe(e) {
  if (e.todas) return { es: `¡Recuperaste todo: ${e.recupero} de ${e.total}! +${e.bono}`, en: `You got everything back: ${e.recupero} of ${e.total}! +${e.bono}` };
  return { es: `Recuperaste ${e.recupero} de ${e.total}.${e.bono ? ` +${e.bono} por la rapidez.` : ''}`, en: `You got back ${e.recupero} of ${e.total}.${e.bono ? ` +${e.bono} for being quick.` : ''}` };
}
/** Lo que dice Granma al terminar (bilingüe). Nunca regaña: siempre anima. */
export function alTerminarTraviesos(puntos, nuevo, gano, historias) {
  if (gano && nuevo) return { es: `¡Nueva marca, mijo! ${puntos} puntos. Se fueron todos, y les dejé su platito de maíz para que ya no anden de traviesos.`, en: `New record, mijo! ${puntos} points. They all left, and I set out a little plate of corn so they stay out of mischief.` };
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. Qué buena puntería.`, en: `New record, mijo! ${puntos} points. What good aim.` };
  if (gano) return { es: `¡Se fueron todos, mijo! ${puntos} puntos. Les dejé su platito de maíz para que ya no anden de traviesos.`, en: `They all left, mijo! ${puntos} points. I set out a little plate of corn so they stay out of mischief.` };
  if (historias > 0) return { es: `${puntos} puntos y ${historias === 1 ? 'una historia' : `${historias} historias`}, mijo. Vas agarrando el modo.`, en: `${puntos} points and ${historias === 1 ? 'one story' : `${historias} stories`}, mijo. You’re getting the hang of it.` };
  return { es: `${puntos} puntos, mijo. Así se empieza: la otra te sale mejor.`, en: `${puntos} points, mijo. That’s how you start: the next one will go better.` };
}
