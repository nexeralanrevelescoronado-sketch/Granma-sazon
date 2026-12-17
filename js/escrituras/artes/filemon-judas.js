// Dibujos de Filemón y Judas para los videos «Antes de leer» (dic 2026): cada uno sale de un versículo concreto de su carta y no trae nada
// que ese versículo no nombre. Qué muestra cada uno y a qué pasajes corresponde: scripts/datos/escrituras/artes/filemon-judas.json
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, bruma, lomaLuz, ladrillos, casitas, rollo } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Cadena de eslabones entre dos puntos (las prisiones de Pablo, Flm 1:9-10). */
function cadena(x1, y1, x2, y2, n = 9) {
  let s = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + 10 * Math.sin(t * Math.PI);
    s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${i % 2 ? 4.2 : 3}" ry="${i % 2 ? 2.6 : 4.2}" fill="none" stroke="#8a8f99" stroke-width="2.2"/>`;
  }
  return s;
}
const argolla = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#7d828c" stroke-width="3.4"/><rect x="${x - 4}" y="${y - 16}" width="8" height="10" fill="#7d828c"/>`;
/** Mesa baja de madera (tablero y patas). */
function mesaBaja(x, y, w, c = '#b98a55') {
  return `<rect x="${x}" y="${y}" width="${w}" height="9" fill="${tono(c, 1.12)}"/><rect x="${x}" y="${y + 9}" width="${w}" height="4" fill="${tono(c, 0.85)}"/><rect x="${x + 5}" y="${y + 13}" width="6" height="40" fill="${tono(c, 0.9)}"/><rect x="${x + w - 11}" y="${y + 13}" width="6" height="40" fill="${tono(c, 0.9)}"/>`;
}
/** Camino que se angosta hacia el fondo. */
const camino = (x0a, x0b, y0, x1a, x1b, y1, c) => `<polygon points="${x0a},${y0} ${x0b},${y0} ${x1b},${y1} ${x1a},${y1}" fill="${c}"/>`;
/** Nube de tres lóbulos. */
const nube = (x, y, s = 1, c = '#fffaf0', o = 0.95) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${o}"><ellipse cx="0" cy="0" rx="40" ry="14" fill="${c}"/><ellipse cx="-16" cy="-10" rx="21" ry="14" fill="${c}"/><ellipse cx="14" cy="-14" rx="24" ry="16" fill="${c}"/></g>`;
/** Piedra labrada de una pared. */
const piedra = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${c}" stroke="${tono(c, 0.7)}" stroke-width="2"/><rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="3" fill="${tono(c, 1.2)}" opacity=".7"/>`;

// ================================================================== FILEMÓN
// Los mismos personajes en todas las escenas de Filemón: Pablo (mayor, de barba blanca), Filemón y Onésimo.
const PABLO = { ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#e9e4d8' };
const FILEMON = { ropa: '#6b6a3a', manto: '#e2d2b4', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#3a2a1f' };
const ONESIMO = { ropa: '#a5503a', piel: PIEL[4], tocado: 'pelo', pelo: '#2a1d15' };
/** El cuarto donde Pablo está preso: pared de ladrillo, piso y la argolla de la cadena (Flm 1:9-10). */
const cuartoPreso = () => `<rect class="ev-fondo" x="-60" y="-60" width="480" height="626" fill="#cdb08a"/>${ladrillos(-60, -60, 480, 626, '#cdb08a', '#a98562')}${suelo(566, '#ad8563')}<path d="M-60,566 L420,566" stroke="#8d6b49" stroke-width="3"/>${argolla(40, 470)}`;
/** La iglesia que se reúne en la casa de Filemón: él y otros tres, sentados delante de una casa de puerta abierta y encendida (Flm 1:1-2). */
function casaIglesiaFilemon() {
  const p = PALETAS.dia;
  const gente = [[52, 600, 1.55, '#b0705a', 'velo', 3], [208, 600, 1.45, '#b8894a', 'pelo', 1], [284, 606, 1.65, '#7a5a8a', 'velo', 4]];
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(400, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(416, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}<rect x="30" y="330" width="300" height="190" fill="#e8d6b0"/><rect x="30" y="330" width="300" height="12" fill="#cdb88e"/><rect x="30" y="500" width="300" height="20" fill="#d4bd92"/><path d="M130,520 L130,430 Q180,380 230,430 L230,520 Z" fill="#6b4a33"/>${halo(180, 470, 110, '#ffcf7a', 0.55)}<path d="M140,520 L140,434 Q180,392 220,434 L220,520 Z" fill="#ffd58a"/><rect x="62" y="390" width="34" height="42" fill="#4a3426"/><rect x="264" y="390" width="34" height="42" fill="#4a3426"/>`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 128, y: 606, s: 1.7, ...FILEMON, postura: 'sentado' }))}${gente.map(([x, y, s, ropa, tocado, k], i) => ent(0.45 + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado, tela: '#e8d6b0', postura: 'sentado' }))).join('')}`)}`;
}

/** Pablo, ya mayor y preso (cadena a la pared), con Onésimo, joven, de pie a su lado: «mi hijo Onésimo» (Flm 1:9-10). */
function pabloOnesimoHijo() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 190, '#fff2cf', 0.5)}${bruma(250, 60, '#f3e3bf', 0.4)}`)}
    ${capa(2, cuartoPreso())}
    ${capa(3, `${cadena(104, 548, 48, 480, 9)}${ent(0.3, persona({ x: 116, y: 598, s: 2.4, ...PABLO, postura: 'sentado', brazos: 'abajo', luz: true }))}${ent(0.6, persona({ x: 258, y: 608, s: 2.15, ...ONESIMO, voltea: true, brazos: 'abajo' }))}`)}`;
}

/** Onésimo, solo, camina por el camino de regreso hacia una aldea en la distancia: Pablo se lo vuelve a enviar a Filemón (Flm 1:12). */
function onesimoCamino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(90, 260, 24, p.astro)}${lomaLuz(420, 30, 0.012, 1, p.lejos, 1.2)}${casitas(210, 424, 5, '#e2c7a0', 5)}${bruma(436, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(440, '#c69a70')}${lomaLuz(470, 14, 0.02, 3, '#b98f63', 1.1)}${camino(30, 330, 720, 168, 196, 440, '#e6c690')}<path d="M168,440 L196,440 L330,720 L30,720" fill="none" stroke="#c9a46e" stroke-width="3"/>`)}
    ${capa(3, `<g class="marcha" style="--dx:10px">${ent(0.3, persona({ x: 180, y: 612, s: 1.9, ...ONESIMO, brazos: 'abajo' }))}</g>`)}`;
}

/** Filemón, a la puerta de su casa, recibe a Onésimo con el brazo abierto: «recíbele como a mí» (Flm 1:16-17). */
function filemonRecibe() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(310, 250, 22, p.astro)}${lomaLuz(410, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(426, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}<rect x="-20" y="340" width="230" height="190" fill="#e8d6b0"/><rect x="-20" y="340" width="230" height="12" fill="#cdb88e"/><path d="M40,530 L40,440 Q90,392 140,440 L140,530 Z" fill="#6b4a33"/>${halo(90, 480, 100, '#ffcf7a', 0.5)}<path d="M50,530 L50,444 Q90,402 130,444 L130,530 Z" fill="#ffd58a"/><rect x="160" y="394" width="30" height="40" fill="#4a3426"/>`)}
    ${capa(3, `${suelo(574, '#b08758')}${ent(0.3, persona({ x: 120, y: 608, s: 1.95, ...FILEMON, brazos: 'ofrece' }))}<g class="marcha" style="--dx:-8px">${ent(0.6, persona({ x: 252, y: 610, s: 1.8, ...ONESIMO, voltea: true, brazos: 'abajo' }))}</g>`)}`;
}

/** Pablo, preso en el mismo cuarto, sentado ante una mesa baja, escribe de su mano una lista corta en un rollo: «ponlo a mi cuenta; yo Pablo lo escribí de mi mano» (Flm 1:18-19). */
function pabloPoneCuenta() {
  const p = PALETAS.dia;
  const renglones = [0, 1, 2].map((i) => `<path d="M178,${548 + i * 9} L${236 + (i % 2) * 24},${548 + i * 9}" stroke="#7a5a3a" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M${250 + (i % 2) * 24},${548 + i * 9} L296,${548 + i * 9}" stroke="#7a5a3a" stroke-width="2.6" stroke-linecap="round" fill="none"/>`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 330, 190, '#fff2cf', 0.5)}${bruma(250, 60, '#f3e3bf', 0.4)}`)}
    ${capa(2, cuartoPreso())}
    ${capa(3, `${cadena(96, 556, 48, 480, 9)}${mesaBaja(150, 578, 190)}<path d="M158,578 L304,578 L322,530 L176,530 Z" fill="#efe1bd" stroke="#c9b890" stroke-width="2"/><g transform="translate(0 -4)">${renglones}</g>${ent(0.4, persona({ x: 108, y: 606, s: 2.0, ...PABLO, postura: 'sentado', brazos: 'escribe' }))}`)}`;
}

/** Filemón prepara el cuarto de huéspedes: una cama con su manta y su almohada, y la puerta abierta (Flm 1:22). */
function cuartoHuespedes() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 200, '#fff2cf', 0.45)}`)}
    ${capa(2, `<rect class="ev-fondo" x="-60" y="-60" width="480" height="626" fill="#e4cfa6"/><rect x="-60" y="300" width="480" height="10" fill="#cdb88e"/>${suelo(566, '#b58f66')}<path d="M-60,566 L420,566" stroke="#8d6b49" stroke-width="3"/><path d="M262,566 L262,380 Q306,336 350,380 L350,566 Z" fill="#6b4a33"/>${halo(306, 470, 110, '#ffcf7a', 0.5)}<path d="M272,566 L272,386 Q306,350 340,386 L340,566 Z" fill="#ffe3a8"/>`)}
    ${capa(3, `<rect x="30" y="540" width="190" height="26" rx="4" fill="#9a6a3f"/><rect x="38" y="512" width="174" height="34" rx="8" fill="#efe6d4"/><path d="M96,512 L212,512 L212,546 L96,546 Z" fill="#c4584a"/><path d="M96,512 L212,512 L212,520 L96,520 Z" fill="#d97b6c"/><ellipse cx="70" cy="508" rx="30" ry="12" fill="#fffaf0" stroke="#d8c9ac" stroke-width="2"/><rect x="38" y="566" width="10" height="20" fill="#7a5230"/><rect x="202" y="566" width="10" height="20" fill="#7a5230"/>${ent(0.4, persona({ x: 246, y: 604, s: 1.9, ...FILEMON, brazos: 'ofrece', voltea: true }))}`)}`;
}

// ================================================================== JUDAS
// Los mismos amados en todas las escenas de Judas: una mujer, un hombre y un niño.
const AMADA = { ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0' };
const AMADO = { ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12' };
const NINO = { ropa: '#6b6a3a', piel: PIEL[4], tocado: 'pelo' };
/** Judas, sentado ante una mesa baja, escribe su carta en un rollo; otro rollo cerrado, a su lado (Jud 1:1-3). */
function judasEscribe() {
  const p = PALETAS.alba;
  const renglones = [0, 1, 2].map((i) => `<path d="M184,${536 + i * 10} L${250 + (i % 2) * 20},${536 + i * 10} M${262 + (i % 2) * 20},${536 + i * 10} L300,${536 + i * 10}" stroke="#7a5a3a" stroke-width="2.6" stroke-linecap="round" fill="none"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(80, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 1, p.lejos, 1.2)}${bruma(446, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c69a70')}${lomaLuz(540, 10, 0.02, 2, '#b98f63', 1.1)}`)}
    ${capa(3, `${suelo(570, '#b5855a')}${mesaBaja(156, 580, 186, '#a77a4e')}<path d="M164,580 L304,580 L324,524 L184,524 Z" fill="#efe1bd" stroke="#c9b890" stroke-width="2"/>${renglones}${rollo(300, 570, 30)}${ent(0.4, persona({ x: 112, y: 606, s: 1.8, ropa: '#7a5a8a', piel: PIEL[2], tocado: 'turbante', tela: '#e8dcc4', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe' }))}`)}`;
}

/** Los amados reciben la carta: un grupo de pie, con un rollo abierto entre las manos de uno, y los demás atentos (Jud 1:3). */
function amadosLeen() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 236, 22, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${lomaLuz(536, 10, 0.02, 3, '#b98f63', 1.1)}`)}
    ${capa(3, `${suelo(574, '#b08758')}${ent(0.3, persona({ x: 160, y: 612, s: 2.0, ropa: '#b8894a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#4a3a2c', brazos: 'ofrece', objeto: 'rollo' }))}${ent(0.5, persona({ x: 70, y: 604, s: 1.7, ...AMADA }))}${ent(0.65, persona({ x: 250, y: 606, s: 1.75, ...AMADO, voltea: true }))}${ent(0.8, persona({ x: 316, y: 600, s: 1.45, ...NINO, voltea: true }))}`)}`;
}

/** Nubes sin agua que el viento lleva de un lado a otro sobre un campo seco, y un árbol de otoño sin fruto (Jud 1:12). */
function nubesSinAgua() {
  const p = PALETAS.dia;
  const viento = [[40, 300, 120], [90, 352, 150], [60, 410, 110], [210, 330, 100]].map(([x, y, w]) => `<path d="M${x},${y} Q${x + w * 0.4},${y - 10} ${x + w * 0.7},${y} T${x + w},${y - 2}" stroke="#ffffff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".75"/>`).join('');
  const grietas = '<path d="M20,520 l30,10 l-10,14 l36,8 M120,540 l24,-8 l12,16 l30,-6 M230,524 l28,12 l-8,16 l30,6 M60,580 l34,-6 l8,14 M200,590 l30,-8 l10,12 M300,570 l26,8 l-6,12" stroke="#a9825a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
  const ramas = '<path d="M262,590 L262,470 M262,500 L224,452 M262,486 L304,440 M262,520 L222,500 M262,470 L246,420 M262,470 L282,418 M304,440 L330,430 M224,452 L204,432" stroke="#6b4a33" stroke-width="7" stroke-linecap="round" fill="none"/>';
  const hojas = [[218, 462], [206, 440], [244, 414], [284, 410], [326, 428], [306, 452], [226, 486], [296, 484], [250, 440]].map(([x, y], i) => `<path d="M${x},${y} q8,-6 12,2 q-4,8 -12,-2 Z" fill="${['#c9822e', '#b8651f', '#d9a03a'][i % 3]}"/>`).join('');
  const caidas = [[200, 596], [236, 602], [300, 598], [150, 604]].map(([x, y]) => `<path d="M${x},${y} q8,-5 12,1 q-4,7 -12,-1 Z" fill="#c9822e"/>`).join('');
  return `${cielo(p)}${capa(1, `${lomaLuz(430, 24, 0.012, 1, '#d6b285', 1.15)}${bruma(446, 60, '#f3e3bf', 0.5)}<g class="marcha" style="--dx:16px">${nube(96, 290, 1.4)}${nube(250, 342, 1.1, '#f6efe0')}${nube(70, 396, 0.8, '#f6efe0')}</g>${viento}`)}
    ${capa(2, `${suelo(470, '#d6b88a')}${lomaLuz(500, 12, 0.02, 2, '#cbaa7c', 1.1)}`)}
    ${capa(3, `${suelo(514, '#d0ad7e')}${grietas}${ramas}${hojas}${caidas}`)}`;
}

/** Una casa que se levanta piedra sobre piedra, y una persona que pone una piedra más: «edificándoos sobre vuestra santísima fe» (Jud 1:20). */
function casaCimiento() {
  const p = PALETAS.dia;
  const cols = ['#c9b08a', '#bba37d', '#d0b894'];
  let muro = '';
  const filas = [[570, 4], [542, 4], [514, 3], [486, 3], [458, 2]];
  filas.forEach(([y, n], f) => { for (let i = 0; i < n; i++) muro += piedra(36 + i * 52 + (f % 2) * 14, y, 50, 26, cols[(i + f) % 3]); });
  return `${cielo(p)}${capa(1, `${astro(300, 236, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c8a272')}`)}
    ${capa(3, `${suelo(596, '#b08758')}${muro}${ent(0.4, persona({ x: 300, y: 612, s: 1.85, ...AMADO, voltea: true, brazos: 'ofrece', objeto: 'ladrillo' }))}`)}`;
}

/** Tres personas de rodillas, con las manos juntas, bajo una luz suave que baja del cielo: orando (Jud 1:20). */
function judasOra() {
  const p = PALETAS.alba;
  const gente = [[78, 606, 1.6, '#a5503a', 'velo', 3], [180, 612, 1.95, '#3f5e78', 'turbante', 0], [284, 606, 1.6, '#6b6a3a', 'pelo', 4]];
  return `${cielo(p)}${capa(1, `${halo(180, 200, 230, '#fff3d9', 0.7)}${rayo(180, -20, 180, 590, 80, 300, '#fff5d6', 0.5)}${lomaLuz(450, 28, 0.012, 2, p.lejos, 1.2)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(526, '#c69a70')}`)}
    ${capa(3, `${suelo(574, '#b5855a')}${gente.map(([x, y, s, ropa, tocado, k], i) => ent(0.3 + i * 0.18, persona({ x, y, s, ropa, piel: PIEL[k], tocado, tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora', barba: tocado === 'turbante' ? '#2a1c12' : null, luz: i === 1 }))).join('')}`)}`;
}

/** Una persona de pie le tiende la mano a otra, sentada en una piedra, y la recibe con piedad (Jud 1:22). */
function piedadRecibe() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(80, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 1, p.lejos, 1.2)}${bruma(446, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c69a70')}${lomaLuz(540, 10, 0.02, 2, '#b98f63', 1.1)}`)}
    ${capa(3, `${suelo(574, '#b5855a')}<path d="M214,606 L222,570 Q262,556 304,570 L312,606 Z" fill="#a89a82"/><path d="M222,570 Q262,556 304,570 L300,576 Q262,564 226,576 Z" fill="#c4b79d"/>${ent(0.3, persona({ x: 100, y: 612, s: 2.0, ...AMADA, brazos: 'ofrece', luz: true }))}${ent(0.6, persona({ x: 262, y: 568, s: 1.7, ropa: '#8a7a62', piel: PIEL[1], tocado: 'turbante', tela: '#e8d6b0', barba: '#2a1c12', postura: 'sentado', voltea: true, brazos: 'abajo' }))}`)}`;
}

/** Tres personas van por un camino firme hacia una gran luz, con los brazos en alto y gozo: guardados sin caída, presentados con gran alegría (Jud 1:24). */
function presentadosAlegria() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 340, 300, '#fff6dc', 0.85)}${rayo(180, 300, 60, 590, 40, 220, '#fff2cf', 0.3)}${rayo(180, 300, 180, 590, 40, 220, '#fff2cf', 0.4)}${rayo(180, 300, 300, 590, 40, 220, '#fff2cf', 0.3)}${astro(180, 330, 30, '#fffaf0')}${lomaLuz(450, 24, 0.012, 2, p.lejos, 1.2)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c9a77a')}${camino(30, 330, 720, 168, 192, 500, '#e6cf9f')}`)}
    ${capa(3, `<g class="marcha" style="--dx:8px">${ent(0.3, persona({ x: 100, y: 604, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(0.5, persona({ x: 182, y: 612, s: 1.9, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'arriba', luz: true }))}${ent(0.7, persona({ x: 264, y: 604, s: 1.55, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba' }))}</g>`)}`;
}

export const ARTES_FILEMON_JUDAS = {
  'casa-iglesia-filemon': casaIglesiaFilemon, 'pablo-onesimo-hijo': pabloOnesimoHijo, 'onesimo-camino': onesimoCamino, 'filemon-recibe': filemonRecibe,
  'pablo-pone-cuenta': pabloPoneCuenta, 'cuarto-huespedes': cuartoHuespedes,
  'judas-escribe': judasEscribe, 'amados-leen': amadosLeen, 'nubes-sin-agua': nubesSinAgua, 'casa-cimiento': casaCimiento, 'judas-ora': judasOra,
  'piedad-recibe': piedadRecibe, 'presentados-alegria': presentadosAlegria,
};
