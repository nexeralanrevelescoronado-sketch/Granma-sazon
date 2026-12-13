// «Brincos por el mandado»: la cuarta maquinita de la Dulcería (SPEC-manejo-brincos). Un juego de plataformas propio: Granma te da una
// lista de tres cosas en el idioma que aprendes y tú corres y brincas por tres mundos (el pueblo, la milpa y la feria) para traerlas.
// En el camino hay dulces, tablas, zanjas con lodo, nopales que pican, gallinas (si les caes encima te avientan más alto) y tablas que
// se mueven. Agarrar lo de la lista da puntos; agarrar otra cosa quita poquitos y Granma dice qué era. Al llegar a la puerta de Granma se
// cuenta el mandado y se pasa al siguiente mundo.
//
// Lógica PURA y con semilla: sin DOM, corre igual en Node y en el navegador, y el estado es solo datos (se puede copiar), así que la prueba
// juega los tres mundos completos con un ayudante que mira hacia delante. La vista (`../vistas/manejo-brincos.js`) dibuja y lee los mandos.
// Cuesta una ficha de $1 del domingo, como las demás maquinitas. Nadie sale lastimado: se pierde un corazón y se vuelve a intentar.
import { azar, juegoDe } from './maquinitas.js';
import { PRODUCTOS, producto } from './marchante.js';

/** Medidas del juego, en cuadros del mapa y segundos. `salto`: rapidez al brincar (sube 2.4 cuadros); `rebote`: desde una gallina (3.9). */
export const BRINCOS = {
  alto: 10, vidas: 3, g: 42, salto: 14.2, corte: 6, vel: 6.2, acel: 55, frena: 60, aire: 32, sueltaAire: 12, vyMax: 22, coyote: 0.1, colchon: 0.12,
  rebote: 18, invencible: 1.2, ancho: 0.6, altoNino: 0.9, velGallina: 1.6, pasoGallina: 3, echada: 0.8, velTabla: 1.8, anchoTabla: 3, dt: 1 / 60,
};
/** Los puntos: un dulce, algo de la lista, otra cosa (se resta sin bajar de 0), la lista completa, sin errores y lo más que da la rapidez. */
export const PREMIOS = { dulce: 2, lista: 20, otro: 5, completa: 50, limpio: 30, rapidez: 30, corazon: 10 };

/** Nombre, lo que dice Granma y cómo se juega: lo mismo que se lee en la hoja de la Dulcería (`JUEGOS` en maquinitas.js). */
export const BRINCOS_TXT = juegoDe('brincos');

// ---------------------------------------------------------------------------------------------------- los tres mundos
// Cada mundo se arma con tramos de 10 renglones (el piso son los dos de abajo). Lo que hay:
//   #  piso            B  bloque de adobe      =  tabla (se sube por abajo)      ^  nopal (pica)
//   o  dulce           P  algo del mercado     G  gallina                        C  banderín (de ahí sigues si te caes)
//   M  tabla que va y viene 3 cuadros          W  tabla que va y viene 5         S  donde empiezas     F  la puerta de Granma
const V = '              '; // un renglón vacío de 14
const tramo = (...filas) => filas;

const PUEBLO = [
  tramo(V, V, V, V, V, '          ooo ', V, ' S            ', '##############', '##############'),
  tramo(V, V, V, V, '       P      ', V, '     =====    ', '           P  ', '##############', '##############'),
  tramo('            ', '            ', '            ', '            ', '            ', '            ', '        o o ', '   B        ', '#######  ###', '#######  ###'),
  tramo(V, V, V, V, V, V, V, '   G    P     ', '##############', '##############'),
  tramo(V, V, V, '     ooo      ', V, '      P       ', '    =====     ', '      ^   C   ', '##############', '##############'),
  tramo('                ', '                ', '                ', '          P     ', '                ', '         ===    ', '     ==         ', '  B             ', '####   #########', '####   #########'),
  tramo(V, V, V, V, V, '       P      ', '    o  o  o   ', '    G     G   ', '##############', '##############'),
  tramo(V, V, V, V, '          P   ', '         BB   ', '       BBBB   ', '     BBBBBB   ', '##############', '##############'),
  tramo('            ', '            ', '            ', '            ', '            ', '            ', '     ooo    ', '            ', '###M     ###', '###      ###'),
  tramo(V, V, V, V, V, '     ooo      ', '    =====     ', ' C     P    F ', '##############', '##############'),
];
const MILPA = [
  tramo(V, V, V, V, V, V, V, ' S        o o ', '##############', '##############'),
  tramo('            ', '            ', '            ', '            ', '            ', '            ', '         o  ', ' P  ^       ', '#######  ###', '#######  ###'),
  tramo(V, V, V, '          P   ', '         ===  ', V, '    ===       ', V, '##############', '##############'),
  tramo(V, V, V, V, V, '       P      ', '      o o     ', '  G    ^    G ', '##############', '##############'),
  tramo('                ', '                ', '                ', '                ', '                ', '      P         ', '                ', '             C  ', '###  ##  ##  ###', '###  ##  ##  ###'),
  tramo(V, V, V, V, V, V, '     o o o    ', V, '###W       ###', '###        ###'),
  tramo(V, V, V, V, V, '        P     ', '       BBB    ', '    BBBBBB ^  ', '##############', '##############'),
  tramo(V, V, V, V, '     ooo      ', '      G       ', '    =====     ', '       P      ', '##############', '##############'),
  tramo('            ', '            ', '            ', '            ', '            ', '            ', '   o    o   ', '            ', '##   ##   ##', '##   ##   ##'),
  tramo(V, V, V, V, V, '      P       ', '     ===      ', ' C        ^   ', '##############', '##############'),
  tramo(V, V, V, V, V, V, '   ooo        ', '       P    F ', '##############', '##############'),
];
const FERIA = [
  tramo('            ', '            ', '            ', '            ', '            ', '            ', '            ', ' S     o o  ', '############', '############'),
  tramo(V, V, V, V, V, V, '       o      ', V, '###M      ####', '###       ####'),
  tramo(V, V, V, '    P         ', '   ===        ', '        o     ', '       ===    ', V, '##############', '##############'),
  tramo(V, V, V, V, V, '      P       ', '   o      o   ', '   G  ^   G   ', '##############', '##############'),
  tramo('                ', '                ', '                ', '                ', '                ', '         P      ', '                ', '  C             ', '####W        ###', '####         ###'),
  tramo(V, V, V, '      o       ', V, '      G       ', '     BBB      ', '   BBBBBBB  P ', '##############', '##############'),
  tramo(V, V, V, V, V, '      P       ', '   o      o   ', V, '##   ####   ##', '##   ####   ##'),
  tramo(V, V, V, V, '    o  o  o   ', '       P      ', '  ==========  ', '   ^^ ^^ ^^   ', '##############', '##############'),
  tramo(V, V, V, V, V, V, '     o o o    ', ' C   P   G    ', '##############', '##############'),
  tramo(V, V, V, V, V, V, '      o       ', V, '##W         ##', '##          ##'),
  tramo(V, V, V, V, V, '     P        ', '    ===       ', '   o   o    F ', '##############', '##############'),
];

/** Los mundos, en orden. `par`: segundos con los que la rapidez todavía da puntos. */
export const MUNDOS = [
  { id: 'pueblo', nombre: { es: 'El pueblo', en: 'The town' }, par: 80, tramos: PUEBLO },
  { id: 'milpa', nombre: { es: 'La milpa', en: 'The cornfield' }, par: 90, tramos: MILPA },
  { id: 'feria', nombre: { es: 'La feria', en: 'The fair' }, par: 100, tramos: FERIA },
];

/** Arma un mundo: el mapa de piso, tablas y nopales, y la lista de lo demás (dulces, lugares de productos, gallinas, tablas que se mueven…). */
function armar(mundo) {
  const filas = Array.from({ length: BRINCOS.alto }, () => '');
  for (const [k, t] of mundo.tramos.entries()) {
    if (t.length !== BRINCOS.alto || t.some((f) => f.length !== t[0].length)) throw new Error(`brincos: el tramo ${k} de ${mundo.id} está chueco`);
    for (let y = 0; y < BRINCOS.alto; y++) filas[y] += t[y];
  }
  const m = { id: mundo.id, ancho: filas[0].length, filas: [], dulces: [], lugares: [], gallinas: [], tablas: [], banderines: [], inicio: null, puerta: null };
  for (let y = 0; y < BRINCOS.alto; y++) {
    let limpia = '';
    for (let x = 0; x < filas[y].length; x++) {
      const c = filas[y][x];
      if (c === '#' || c === 'B' || c === '=' || c === '^') { limpia += c; continue; }
      limpia += ' ';
      if (c === 'o') m.dulces.push({ x: x + 0.5, y: y + 0.5 });
      else if (c === 'P') m.lugares.push({ x: x + 0.5, y: y + 0.5 });
      else if (c === 'G') m.gallinas.push({ x: x + 0.1, y });
      else if (c === 'M' || c === 'W') m.tablas.push({ x, y, va: c === 'M' ? 3 : 5 });
      else if (c === 'C') m.banderines.push({ x: x + 0.5, y: y + 1 });
      else if (c === 'S') m.inicio = { x: x + 0.2, y: y + 1 };
      else if (c === 'F') m.puerta = { x, y: y + 1 };
    }
    m.filas.push(limpia);
  }
  m.lugares.sort((a, b) => a.x - b.x); m.banderines.sort((a, b) => a.x - b.x);
  if (!m.inicio || !m.puerta || m.lugares.length < 5) throw new Error(`brincos: a ${mundo.id} le falta el inicio, la puerta o productos`);
  return m;
}
const MAPAS = MUNDOS.map(armar);
/** El mapa armado de un mundo (solo lectura): `filas`, `ancho`, `inicio`, `puerta`, `lugares`… */
export const mapaDe = (nivel) => MAPAS[nivel] || null;

const celda = (m, cx, cy) => (cy < 0 || cy >= BRINCOS.alto || cx < 0 || cx >= m.ancho ? ' ' : m.filas[cy][cx]);
const esPiso = (c) => c === '#' || c === 'B';
/** ¿Es macizo? Las orillas del mundo son pared (no se sale por los lados); arriba y abajo está abierto. */
const macizo = (m, cx, cy) => (cx < 0 || cx >= m.ancho ? cy < BRINCOS.alto : esPiso(celda(m, cx, cy)));

// ---------------------------------------------------------------------------------------------------- la partida

function revolver(r, xs) { const a = xs.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Reparte los productos de toda la partida: tres de la lista por mundo, sin repetir entre mundos. */
function repartir(semilla) {
  const r = azar(semilla), ids = revolver(r, PRODUCTOS.map((p) => p.id));
  return MAPAS.map((_, k) => ids.slice(k * 3, k * 3 + 3));
}

/** Pone el mundo `st.nivel`: al niño en el inicio, los dulces, las gallinas, las tablas y los productos (uno de la lista por cada tercio). */
function cargar(st) {
  const m = MAPAS[st.nivel], r = azar(st.semilla * 31 + st.nivel * 7919 + 5), lista = st.listas[st.nivel];
  const n = m.lugares.length, tercio = [0, 1, 2].map((k) => { const a = Math.floor((n * k) / 3), b = Math.floor((n * (k + 1)) / 3); return a + Math.floor(r() * (b - a)); });
  const otros = revolver(r, PRODUCTOS.map((p) => p.id).filter((id) => !lista.includes(id)));
  let o = 0;
  st.productos = m.lugares.map((l, i) => { const k = tercio.indexOf(i); return { x: l.x, y: l.y, id: k >= 0 ? lista[k] : otros[o++ % otros.length], ya: false }; });
  st.dulces = m.dulces.map((d) => ({ x: d.x, y: d.y, ya: false }));
  st.gallinas = m.gallinas.map((g) => ({ x: g.x, x0: g.x, y: g.y + 1 - 0.7, dir: -1, echada: 0 }));
  st.tablas = m.tablas.map((t) => ({ x: t.x, x0: t.x, y: t.y, va: t.va, dir: 1 }));
  st.tengo = [false, false, false]; st.otros = 0; st.tNivel = 0; st.banderin = -1;
  st.h = { x: m.inicio.x, y: m.inicio.y - BRINCOS.altoNino, vx: 0, vy: 0, suelo: true, sobre: -1, mira: 1, coyote: 0, colchon: 0, inv: 0, tenia: false, rebota: false };
  for (const id of lista) if (!st.aprendidas.includes(id)) st.aprendidas.push(id);
}

/** Una partida nueva. `fase`: 'lista' (se ve la lista de Granma; el tiempo no corre) → 'juego' → … → 'fin'. */
export function crearBrincos(semilla = 1) {
  const st = { juego: 'brincos', semilla: (semilla >>> 0) || 1, t: 0, puntos: 0, vidas: BRINCOS.vidas, nivel: 0, fase: 'lista', fin: false, gano: false,
    dulcesTotal: 0, bien: 0, mundos: 0, resto: 0, eventos: [], aprendidas: [], listas: null };
  st.listas = repartir(st.semilla);
  cargar(st);
  st.eventos.push({ tipo: 'lista', nivel: 0 });
  return st;
}
/** Ya se leyó la lista: a brincar. */
export function empezarMundo(st) { if (!st.fin && st.fase === 'lista') { st.fase = 'juego'; st.resto = 0; } return st; }

function terminar(st, gano) {
  if (st.fin) return;
  st.fin = true; st.gano = gano; st.fase = 'fin';
  if (gano) st.puntos += st.vidas * PREMIOS.corazon;
  st.eventos.push({ tipo: 'fin', puntos: st.puntos, gano });
}
function lastimar(st, que) {
  const h = st.h;
  if (h.inv > 0) return;
  st.vidas -= 1; h.inv = BRINCOS.invencible; h.vy = -8; h.vx = -h.mira * 4; h.suelo = false; h.sobre = -1;
  st.eventos.push({ tipo: 'ay', que });
  if (st.vidas <= 0) terminar(st, false);
}
function alLodo(st) {
  const m = MAPAS[st.nivel], h = st.h;
  st.vidas -= 1;
  st.eventos.push({ tipo: 'lodo' });
  if (st.vidas <= 0) { terminar(st, false); return; }
  const b = st.banderin >= 0 ? m.banderines[st.banderin] : m.inicio;
  h.x = b.x - BRINCOS.ancho / 2; h.y = b.y - BRINCOS.altoNino; h.vx = 0; h.vy = 0; h.suelo = true; h.sobre = -1; h.inv = BRINCOS.invencible; h.coyote = 0; h.colchon = 0;
}
function llegar(st) {
  const mundo = MUNDOS[st.nivel], completa = st.tengo.every(Boolean), limpio = st.otros === 0;
  const rapidez = Math.max(0, Math.min(PREMIOS.rapidez, Math.round((mundo.par - st.tNivel) / 2)));
  const bono = (completa ? PREMIOS.completa : 0) + (completa && limpio ? PREMIOS.limpio : 0) + rapidez;
  st.puntos += bono; st.mundos += 1;
  st.eventos.push({ tipo: 'puerta', nivel: st.nivel, completa, limpio, rapidez, bono, trajo: st.tengo.filter(Boolean).length });
  if (st.nivel >= MAPAS.length - 1) { terminar(st, true); return; }
  st.vidas = Math.min(BRINCOS.vidas, st.vidas + 1);
  st.nivel += 1; st.fase = 'lista';
  cargar(st);
  st.eventos.push({ tipo: 'lista', nivel: st.nivel });
}

const toca = (ax0, ay0, ax1, ay1, bx0, by0, bx1, by1) => ax0 < bx1 && ax1 > bx0 && ay0 < by1 && ay1 > by0;

/** Un paso fijo de 1/60 s. */
function unPaso(st, mando) {
  const B = BRINCOS, m = MAPAS[st.nivel], h = st.h, dt = B.dt, W = B.ancho, HN = B.altoNino;
  st.t += dt; st.tNivel += dt;
  h.inv = Math.max(0, h.inv - dt);
  // las tablas que van y vienen (si vas arriba de una, te lleva)
  for (const [i, t] of st.tablas.entries()) {
    let nx = t.x + t.dir * B.velTabla * dt;
    if (nx > t.x0 + t.va) { nx = t.x0 + t.va; t.dir = -1; } else if (nx < t.x0) { nx = t.x0; t.dir = 1; }
    if (h.sobre === i) h.x += nx - t.x;
    t.x = nx;
  }
  // correr: acelera y frena pronto (se siente al dedo), con menos agarre en el aire
  const dir = (mando.der ? 1 : 0) - (mando.izq ? 1 : 0);
  if (dir) { h.mira = dir; const a = (h.suelo ? B.acel : B.aire) * dt, meta = dir * B.vel; h.vx += Math.max(-a, Math.min(a, meta - h.vx)); }
  else { const f = (h.suelo ? B.frena : B.sueltaAire) * dt; h.vx = Math.abs(h.vx) <= f ? 0 : h.vx - Math.sign(h.vx) * f; }
  // brincar: se puede pedir un poquito antes de caer (colchón) y un poquito después de salir de la orilla (coyote)
  if (mando.salto && !h.tenia) h.colchon = B.colchon; else h.colchon = Math.max(0, h.colchon - dt);
  h.tenia = !!mando.salto;
  if (h.colchon > 0 && (h.suelo || h.coyote > 0)) { h.vy = -B.salto; h.suelo = false; h.sobre = -1; h.coyote = 0; h.colchon = 0; st.eventos.push({ tipo: 'salto' }); }
  if (!mando.salto && h.vy < -B.corte && !h.rebota) h.vy = -B.corte; // soltar pronto = brinco corto
  if (h.vy >= 0) h.rebota = false;
  h.vy = Math.min(B.vyMax, h.vy + B.g * dt);
  // a lo ancho
  h.x += h.vx * dt;
  const y0 = Math.floor(h.y + 0.001), y1 = Math.floor(h.y + HN - 0.001);
  if (h.vx > 0) { const cx = Math.floor(h.x + W); for (let cy = y0; cy <= y1; cy++) if (macizo(m, cx, cy)) { h.x = cx - W - 0.0001; h.vx = 0; break; } }
  else if (h.vx < 0) { const cx = Math.floor(h.x); for (let cy = y0; cy <= y1; cy++) if (macizo(m, cx, cy)) { h.x = cx + 1 + 0.0001; h.vx = 0; break; } }
  h.x = Math.max(0, Math.min(m.ancho - W, h.x));
  // hacia arriba o hacia abajo
  const piesAntes = h.y + HN;
  h.y += h.vy * dt;
  const x0 = Math.floor(h.x + 0.001), x1 = Math.floor(h.x + W - 0.001);
  let suelo = false, sobre = -1;
  if (h.vy >= 0) {
    const pies = h.y + HN, cy = Math.floor(pies);
    for (let cx = x0; cx <= x1 && !suelo; cx++) {
      const c = celda(m, cx, cy);
      if (esPiso(c) || (c === '=' && piesAntes <= cy + 0.001)) { h.y = cy - HN; suelo = true; }
    }
    if (!suelo) for (const [i, t] of st.tablas.entries()) {
      if (piesAntes <= t.y + 0.001 && pies >= t.y && h.x + W > t.x && h.x < t.x + B.anchoTabla) { h.y = t.y - HN; suelo = true; sobre = i; break; }
    }
    if (suelo) h.vy = 0;
  } else {
    const cy = Math.floor(h.y);
    for (let cx = x0; cx <= x1; cx++) if (esPiso(celda(m, cx, cy))) { h.y = cy + 1; h.vy = 0; break; }
  }
  if (suelo) h.coyote = B.coyote; else h.coyote = Math.max(0, h.coyote - dt);
  h.suelo = suelo; h.sobre = sobre;
  const ax0 = h.x, ay0 = h.y, ax1 = h.x + W, ay1 = h.y + HN;
  // los dulces y lo del mercado
  for (const d of st.dulces) if (!d.ya && toca(ax0, ay0, ax1, ay1, d.x - 0.3, d.y - 0.3, d.x + 0.3, d.y + 0.3)) { d.ya = true; st.puntos += PREMIOS.dulce; st.dulcesTotal += 1; st.eventos.push({ tipo: 'dulce' }); }
  const lista = st.listas[st.nivel];
  for (const p of st.productos) {
    if (p.ya || !toca(ax0, ay0, ax1, ay1, p.x - 0.35, p.y - 0.35, p.x + 0.35, p.y + 0.35)) continue;
    p.ya = true;
    if (!st.aprendidas.includes(p.id)) st.aprendidas.push(p.id);
    const k = lista.indexOf(p.id);
    if (k >= 0 && !st.tengo[k]) { st.tengo[k] = true; st.bien += 1; st.puntos += PREMIOS.lista; st.eventos.push({ tipo: 'bien', id: p.id, puntos: PREMIOS.lista, completa: st.tengo.every(Boolean) }); }
    else { st.otros += 1; st.puntos = Math.max(0, st.puntos - PREMIOS.otro); st.eventos.push({ tipo: 'otro', id: p.id }); }
  }
  // los banderines
  for (const [i, b] of m.banderines.entries()) if (i > st.banderin && h.x + W / 2 >= b.x && Math.abs(ay1 - b.y) < 1.2) { st.banderin = i; st.eventos.push({ tipo: 'banderin' }); }
  // las gallinas: caminan en su pedacito; si les caes encima te avientan más alto, y de lado estorban
  for (const g of st.gallinas) {
    if (g.echada > 0) g.echada = Math.max(0, g.echada - dt);
    else {
      const nx = g.x + g.dir * B.velGallina * dt, frente = Math.floor(g.dir > 0 ? nx + 0.8 : nx), cy = Math.floor(g.y + 0.35), abajo = celda(m, frente, cy + 1);
      if (Math.abs(nx - g.x0) > B.pasoGallina || celda(m, frente, cy) !== ' ' || !(esPiso(abajo) || abajo === '=')) g.dir = -g.dir; else g.x = nx;
    }
    if (st.fin || !toca(ax0, ay0, ax1, ay1, g.x, g.y, g.x + 0.8, g.y + 0.7)) continue;
    if (h.vy > 0 && piesAntes <= g.y + 0.3) { h.vy = -B.rebote; h.rebota = true; h.y = g.y - HN; h.suelo = false; h.sobre = -1; g.echada = B.echada; st.eventos.push({ tipo: 'rebote' }); }
    else lastimar(st, 'gallina');
  }
  // los nopales pican (su orilla es un poco más chica que el cuadro, para que sea justo)
  if (!st.fin && h.inv <= 0) {
    busca: for (let cy = Math.floor(ay0); cy <= Math.floor(ay1 - 0.001); cy++) for (let cx = Math.floor(ax0); cx <= Math.floor(ax1 - 0.001); cx++) {
      if (celda(m, cx, cy) === '^' && toca(ax0, ay0, ax1, ay1, cx + 0.18, cy + 0.25, cx + 0.82, cy + 1)) { lastimar(st, 'nopal'); break busca; }
    }
  }
  if (st.fin) return;
  if (h.y > B.alto + 1) { alLodo(st); return; }
  const p = m.puerta;
  if (toca(ax0, ay0, ax1, ay1, p.x + 0.15, p.y - 2, p.x + 0.85, p.y)) llegar(st);
}

/**
 * Avanza la partida `dt` segundos con los mandos `{ izq, der, salto }` (lo que está apretado). Por dentro va en pasos fijos de 1/60 s,
 * así que da igual a cuántos cuadros por segundo dibuje el teléfono. Los avisos para la vista quedan en `st.eventos`.
 */
export function pasoBrincos(st, dt, mando = {}) {
  st.eventos = [];
  if (st.fin || st.fase !== 'juego') return st;
  st.resto += Math.max(0, Math.min(0.1, +dt || 0));
  for (let n = 0; n < 6 && st.resto >= BRINCOS.dt - 1e-9 && !st.fin && st.fase === 'juego'; n++) { st.resto -= BRINCOS.dt; unPaso(st, mando); }
  if (st.resto >= BRINCOS.dt) st.resto = 0; // el teléfono se atoró un momento: no se recupera de golpe
  return st;
}

/** Lo que dice Granma cuando agarras algo: lo de la lista o lo que no iba (con su nombre, para aprenderlo de todos modos). */
export function dichoDe(e) {
  const p = producto(e.id);
  if (!p) return null;
  if (e.tipo === 'bien') return e.completa ? { es: `¡${p.sola.es}! Ya está toda la lista.`, en: `${p.sola.en}! That’s the whole list.` } : { es: `¡Eso! ${p.sola.es}.`, en: `That’s it! ${p.sola.en}.` };
  return { es: `Eso es ${p.es}. No está en la lista.`, en: `That’s ${p.en}. It’s not on the list.` };
}
/** Lo que pasó al tropezar, dicho con calma. */
export const TROPIEZOS = {
  nopal: { es: '¡Ay, el nopal pica! Bríncalo.', en: 'Ouch, the cactus pricks! Hop over it.' },
  gallina: { es: '¡Cuidado con la gallina! Mejor cáele encima.', en: 'Watch out for the hen! Better land on top of her.' },
  lodo: { es: '¡Al lodo! Otra vez desde el banderín.', en: 'Into the mud! Once more from the flag.' },
};
/** Lo que se cuenta en la puerta de Granma al terminar un mundo. */
export function cuentaDe(e) {
  if (e.completa && e.limpio) return { es: `¡Mandado completo y sin errores! +${e.bono}`, en: `All the groceries and no mistakes! +${e.bono}` };
  if (e.completa) return { es: `¡Mandado completo! +${e.bono}`, en: `All the groceries! +${e.bono}` };
  return { es: `Trajiste ${e.trajo} de 3.${e.bono ? ` +${e.bono} por la rapidez.` : ''}`, en: `You brought ${e.trajo} of 3.${e.bono ? ` +${e.bono} for being quick.` : ''}` };
}
/** Lo que dice Granma al terminar (bilingüe). Nunca regaña: siempre anima. */
export function alTerminarBrincos(puntos, nuevo, gano, mundos) {
  if (nuevo && puntos > 0) return { es: `¡Nueva marca, mijo! ${puntos} puntos. Qué buenos brincos.`, en: `New record, mijo! ${puntos} points. What great hops.` };
  if (gano) return { es: `¡Llegaste con todo el mandado, mijo! ${puntos} puntos. Ya puedo hacer la comida.`, en: `You made it with all the groceries, mijo! ${puntos} points. Now I can cook.` };
  if (mundos > 0) return { es: `${puntos} puntos y ${mundos === 1 ? 'un mundo' : `${mundos} mundos`}, mijo. Vas agarrando el paso.`, en: `${puntos} points and ${mundos === 1 ? 'one world' : `${mundos} worlds`}, mijo. You’re getting the hang of it.` };
  return { es: `${puntos} puntos, mijo. Así se empieza: la otra te sale mejor.`, en: `${puntos} points, mijo. That’s how you start: the next one will go better.` };
}
