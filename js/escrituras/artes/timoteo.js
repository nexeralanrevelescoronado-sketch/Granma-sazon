// Dibujos de 1 y 2 Timoteo (dic 2026): cada uno muestra la imagen que usa la carta o lo que el texto cuenta de Pablo y de Timoteo.
// Cada arte dice en scripts/datos/escrituras/artes/timoteo.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, casitas, arbol, jarra, rollo, lomaLuz, bruma, ladrillos, gavilla } from '../trazos.js';

/** Pilar liso de piedra: base en `y + alto`, capitel arriba. */
const pilar = (x, y = 372, alto = 190) => `<rect x="${x - 16}" y="${y}" width="32" height="14" fill="#f2e6c8"/><rect x="${x - 12}" y="${y + 14}" width="24" height="${alto - 24}" fill="#f2e6c8"/><rect x="${x + 2}" y="${y + 14}" width="10" height="${alto - 24}" fill="#d9c39a"/><rect x="${x - 17}" y="${y + alto - 10}" width="34" height="10" fill="#d9c39a"/>`;

const CLARO = { cielo: ['#c9b79a', '#e4d2ae'], lejos: '#d6c2a0', medio: '#c9b08a', cerca: '#a98563', astro: '#fff3d9' };

/** Pablo se va por el camino hacia Macedonia y Timoteo se queda en la ciudad de Éfeso (1 Ti 1:3). */
function timoteoEfeso() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 250, 22, p.astro)}${lomaLuz(430, 34, 0.012, 2, '#d6b285', 1.15)}${bruma(450, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(478, '#c8a272')}${casitas(200, 482, 7, '#e4cfa6', 21)}${casitas(236, 500, 5, '#d8bf98', 8)}${arbol(334, 520, 30, '#5c7246')}<path d="M196,486 L210,486 L110,640 L-60,640 L-60,600 Q40,560 120,540 Q170,520 196,486 Z" fill="#ead8b0"/>`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, `<g class="marcha" style="--dx:-10px">${persona({ x: 80, y: 606, s: 1.8, ropa: '#6b5a8a', manto: '#8a6a44', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#3a2a1e', brazos: 'abajo', objeto: 'baston', voltea: true })}</g>`)}${ent(0.7, persona({ x: 262, y: 610, s: 1.8, ropa: '#4f7a6a', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Pablo recibe luz de lo alto y, detrás de él, un camino con gente que camina hacia esa luz (1 Ti 1:15-16). */
function pabloMisericordia() {
  const p = PALETAS.alba;
  const caminante = (x, y, s, ropa, piel) => persona({ x, y, s, ropa, piel, tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo' });
  return `${cielo(p)}${capa(1, `${astro(180, 230, 24, p.astro)}${rayo(180, 230, 180, 600, 70, 230, '#fff2cf', 0.5)}${lomaLuz(430, 30, 0.012, 1, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9885c')}<path d="M174,470 L188,470 L286,592 L74,592 Z" fill="#ead8b0"/><g class="marcha" style="--dx:8px">${caminante(181, 500, 0.62, '#6f8a5a', PIEL[0])}${caminante(152, 540, 0.78, '#a5503a', PIEL[4])}${caminante(218, 566, 0.9, '#5a7a96', PIEL[5])}</g>`)}
    ${capa(3, `${suelo(580, '#a8784e')}${ent(0.3, persona({ x: 180, y: 614, s: 1.9, ropa: '#7a5a8a', manto: '#e6d8bd', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#3a2a1e', brazos: 'abajo', luz: true }))}`)}`;
}

/** Una persona ora de rodillas; delante hay gente del pueblo y un rey con corona: orar por todos, por los reyes (1 Ti 2:1-2). */
function oraPorTodos() {
  const p = PALETAS.dia;
  const vecino = (x, y, ropa, piel, tocado, v) => persona({ x, y, s: 0.85, ropa, piel, tocado, tela: '#e6d8bd', brazos: 'abajo', voltea: v });
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(420, 28, 0.012, 3, '#d6b285', 1.15)}${casitas(30, 440, 8, '#e4cfa6', 12)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}<rect x="236" y="540" width="100" height="14" fill="#e8d6ae"/><rect x="246" y="528" width="80" height="14" fill="#d9c39a"/>${persona({ x: 290, y: 528, s: 1.15, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'abajo', voltea: true })}${vecino(176, 530, '#5a7a96', PIEL[0], 'pelo', false)}${vecino(204, 538, '#a5503a', PIEL[5], 'velo', true)}${vecino(52, 534, '#6f8a5a', PIEL[2], 'turbante', false)}${vecino(82, 540, '#b8893f', PIEL[4], 'pelo-largo', false)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 128, y: 610, s: 1.9, ropa: '#4f6a8a', manto: '#e6d8bd', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

/** Una casa grande con dos columnas firmes y gente de varias edades en la puerta: la iglesia, casa de Dios, columna y apoyo de la verdad (1 Ti 3:15). */
function casaColumna() {
  const p = PALETAS.dia, pared = '#e6d6b4', sombra = '#c9b48c';
  return `${cielo(p)}${capa(1, `${astro(300, 230, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(450, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<rect x="50" y="360" width="260" height="200" fill="${pared}"/><rect x="250" y="360" width="60" height="200" fill="${sombra}"/><path d="M36,362 L180,300 L324,362 Z" fill="#a46d51"/><path d="M180,300 L324,362 L250,362 Z" fill="#8c5a40"/><path d="M142,560 L142,440 Q180,400 218,440 L218,560 Z" fill="#b98a55"/><path d="M152,560 L152,446 Q180,414 208,446 L208,560 Z" fill="#ffd98a"/>${halo(180, 500, 80, '#ffd98a', 0.4)}${pilar(98)}${pilar(262)}`)}
    ${capa(3, `${suelo(574, '#b08758')}<rect x="30" y="566" width="300" height="12" fill="#d9c39a"/>${ent(0.3, persona({ x: 84, y: 616, s: 1.45, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', brazos: 'abajo', objeto: 'baston' }))}${ent(0.6, persona({ x: 180, y: 620, s: 1.6, ropa: '#9a3f5a', piel: PIEL[3], tocado: 'velo', tela: '#efe6d0', brazos: 'abajo' }))}${ent(0.9, persona({ x: 272, y: 616, s: 1.4, ropa: '#4f7a6a', piel: PIEL[0], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Un joven con un rollo, de pie delante de personas mayores que lo miran: ninguno tenga en poco tu juventud; ocúpate en leer (1 Ti 4:12-13). */
function jovenEjemplo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 250, 24, p.astro)}${lomaLuz(430, 30, 0.012, 1, '#c79373', 1.2)}${casitas(20, 446, 6, '#d8bf98', 4)}${casitas(230, 446, 5, '#d8bf98', 9)}${bruma(450, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#b9885c')}`)}
    ${capa(3, `${suelo(574, '#a8784e')}${ent(0.3, persona({ x: 66, y: 598, s: 1.6, ropa: '#6b6a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', brazos: 'abajo', objeto: 'baston' }))}${ent(0.5, persona({ x: 294, y: 600, s: 1.6, ropa: '#9a3f5a', piel: PIEL[4], tocado: 'velo', tela: '#efe6d0', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 180, y: 616, s: 1.9, ropa: '#3f7a8a', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', objeto: 'rollo', luz: true }))}`)}`;
}

/** Dos mayores y dos jóvenes, uno al lado del otro: al anciano como a padre, a la anciana como a madre, a los jóvenes como a hermanos (1 Ti 5:1-2). */
function comoFamilia() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}<rect x="30" y="390" width="300" height="130" fill="#e6d6b4"/><rect x="30" y="384" width="300" height="10" fill="#a46d51"/><path d="M150,520 L150,440 Q180,412 210,440 L210,520 Z" fill="#b98a55"/><path d="M158,520 L158,446 Q180,424 202,446 L202,520 Z" fill="#ffd98a"/>${halo(180, 490, 70, '#ffd98a', 0.35)}`)}
    ${capa(3, `${suelo(570, '#b08758')}${ent(0.3, persona({ x: 62, y: 606, s: 1.6, ropa: '#6b6a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', brazos: 'abajo', objeto: 'baston' }))}${ent(0.5, persona({ x: 140, y: 610, s: 1.55, ropa: '#9a3f5a', piel: PIEL[4], tocado: 'velo', tela: '#efe6d0', brazos: 'abajo' }))}${ent(0.7, persona({ x: 226, y: 614, s: 1.75, ropa: '#3f7a8a', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 302, y: 614, s: 1.7, ropa: '#b8893f', piel: PIEL[0], tocado: 'pelo-largo', pelo: '#2a1d15', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una mesa baja con pan y una jarra, un manto doblado y una persona sentada contenta: sustento y con qué cubrirnos (1 Ti 6:6-8). */
function sustentoAbrigo() {
  const p = PALETAS.alba;
  const pan = (x, y, c) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="7" fill="${c}"/><path d="M${x - 8},${y - 1} Q${x},${y - 5} ${x + 8},${y - 1}" stroke="#e8b878" stroke-width="1.6" fill="none"/>`;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#b9885c')}${arbol(318, 520, 34, '#5f7a45', '#4a3226')}${arbol(40, 524, 28, '#58723f', '#4a3226')}`)}
    ${capa(3, `${suelo(572, '#a8784e')}<rect x="140" y="556" width="130" height="12" fill="#8a5a33"/><path d="M150,568 L146,612 M260,568 L264,612" stroke="#6b4a33" stroke-width="6" stroke-linecap="round"/>${pan(172, 550, '#c98f4c')}${pan(206, 552, '#d9a35a')}${jarra(246, 556, 42, '#b8693f')}<g transform="translate(300,604)"><path d="M-30,0 L-30,-26 Q0,-34 30,-26 L30,0 Z" fill="#3f6fa5"/><path d="M-30,-12 Q0,-20 30,-12" stroke="#6f94c4" stroke-width="2.4" fill="none"/><path d="M-30,0 L-30,6 M-20,0 L-20,6 M-10,0 L-10,6 M0,0 L0,6 M10,0 L10,6 M20,0 L20,6 M30,0 L30,6" stroke="#e6d8bd" stroke-width="2"/></g>${ent(0.4, persona({ x: 76, y: 596, s: 1.7, ropa: '#b8893f', manto: '#3f6fa5', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#3a2a1e', postura: 'sentado', brazos: 'ofrece', luz: true }))}`)}`;
}

// ------------------------------------------------------------------ 2 Timoteo

/** Pablo, preso, sentado en un cuarto de piedra, con una cadena que va de su pie a una argolla del muro (2 Ti 1:8, 16). */
function pabloCadena() {
  const eslabones = [0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="${f1(232 + i * 12)}" cy="${f1(602 - i * 6)}" rx="6" ry="3.4" fill="none" stroke="#6b6a72" stroke-width="2.4" transform="rotate(${i % 2 ? 0 : 90} ${f1(232 + i * 12)} ${f1(602 - i * 6)})"/>`).join('');
  return `${cielo(CLARO)}${capa(1, `${ladrillos(-20, 150, 400, 440, '#cdb895', '#a8916c')}<path d="M130,300 L130,230 Q180,196 230,230 L230,300 Z" fill="#f4e6c0"/>${rayo(180, 232, 180, 580, 40, 150, '#fff6dc', 0.35)}`)}
    ${capa(2, `${suelo(560, '#b5946c')}<circle cx="304" cy="566" r="9" fill="none" stroke="#6b6a72" stroke-width="4"/>`)}
    ${capa(3, `${suelo(584, '#a98563')}${eslabones}${ent(0.3, persona({ x: 170, y: 606, s: 1.9, ropa: '#7a5a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', postura: 'sentado', brazos: 'abajo' }))}`)}`;
}

/** Loida, Eunice y Timoteo, de pie en el patio de una casa: la fe habitó primero en su abuela y en su madre (2 Ti 1:5). */
function loidaEunice() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${casitas(10, 446, 5, '#e4cfa6', 6)}${bruma(450, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(326, 524, 34, '#5c7246')}<rect x="60" y="400" width="220" height="130" fill="#e6d6b4"/><rect x="60" y="394" width="220" height="10" fill="#a46d51"/><path d="M150,530 L150,460 Q170,438 190,460 L190,530 Z" fill="#b98a55"/><path d="M157,530 L157,465 Q170,448 183,465 L183,530 Z" fill="#ffd98a"/>`)}
    ${capa(3, `${suelo(574, '#b08758')}${ent(0.3, persona({ x: 86, y: 612, s: 1.55, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'abajo', objeto: 'baston' }))}${ent(0.6, persona({ x: 174, y: 616, s: 1.75, ropa: '#9a3f5a', piel: PIEL[3], tocado: 'velo', tela: '#c9d6e6', brazos: 'abajo' }))}${ent(0.9, persona({ x: 264, y: 616, s: 1.85, ropa: '#3f7a8a', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', voltea: true, luz: true }))}`)}`;
}

/** Onesíforo llega a una puerta de Roma y encuentra a Pablo, sentado dentro con su cadena (2 Ti 1:16-17). */
function onesiforoHalla() {
  const p = PALETAS.dia;
  const eslabones = [0, 1, 2, 3].map((i) => `<ellipse cx="${f1(262 + i * 11)}" cy="${f1(606 - i * 4)}" rx="5.4" ry="3" fill="none" stroke="#6b6a72" stroke-width="2.2" transform="rotate(${i % 2 ? 0 : 90} ${f1(262 + i * 11)} ${f1(606 - i * 4)})"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(420, 26, 0.012, 3, '#d6b285', 1.15)}${casitas(10, 452, 7, '#e4cfa6', 17)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}<rect x="170" y="360" width="190" height="210" fill="#d8c19a"/><rect x="170" y="354" width="190" height="10" fill="#a46d51"/><path d="M200,570 L200,440 Q265,392 330,440 L330,570 Z" fill="#8a6a4a"/><path d="M210,570 L210,446 Q265,404 320,446 L320,570 Z" fill="#e8d4a8"/><circle cx="318" cy="560" r="7" fill="none" stroke="#6b6a72" stroke-width="3.4"/>`)}
    ${capa(3, `${suelo(576, '#b08758')}${eslabones}${ent(0.3, persona({ x: 252, y: 604, s: 1.65, ropa: '#7a5a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', postura: 'sentado', brazos: 'abajo' }))}${ent(0.7, `<g class="marcha" style="--dx:10px">${persona({ x: 100, y: 612, s: 1.8, ropa: '#4f7a6a', manto: '#8a6a44', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#3a2a1e', brazos: 'ofrece' })}</g>`)}`)}`;
}

/** Cuatro personas en fila pasan un rollo de mano en mano, y delante hay gente sentada que escucha: lo que oíste, encárgalo a hombres fieles que enseñen a otros (2 Ti 2:2). */
function estafetaFieles() {
  const p = PALETAS.alba;
  const oyente = (x, y, ropa, piel, tocado) => persona({ x, y, s: 1.15, ropa, piel, tocado, tela: '#e6d8bd', postura: 'sentado', brazos: 'abajo' });
  return `${cielo(p)}${capa(1, `${astro(290, 250, 22, p.astro)}${lomaLuz(420, 28, 0.012, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#b9885c')}${arbol(330, 500, 26, '#5f7a45', '#4a3226')}`)}
    ${capa(3, `${suelo(566, '#a8784e')}${ent(0.3, persona({ x: 52, y: 570, s: 1.4, ropa: '#7a5a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', brazos: 'ofrece', objeto: 'rollo' }))}${ent(0.6, persona({ x: 128, y: 572, s: 1.4, ropa: '#3f7a8a', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', objeto: 'rollo' }))}${ent(0.9, persona({ x: 204, y: 574, s: 1.4, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#efe6d0', barba: '#3a2a1e', brazos: 'ofrece', objeto: 'rollo' }))}${ent(1.2, persona({ x: 280, y: 576, s: 1.4, ropa: '#b8893f', piel: PIEL[5], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'ofrece' }))}${ent(1.4, oyente(96, 612, '#9a3f5a', PIEL[4], 'velo'))}${ent(1.5, oyente(190, 616, '#5a7a96', PIEL[0], 'pelo'))}${ent(1.6, oyente(284, 616, '#a5503a', PIEL[3], 'turbante'))}`)}`;
}

/** Un atleta junto a un poste con una corona de hojas y un labrador que trabaja la tierra: el que lidia y el labrador (2 Ti 2:5-6). */
function atletaLabrador() {
  const p = PALETAS.dia;
  let surcos = '', brotes = '';
  for (let i = 0; i < 4; i++) { surcos += `<path d="M${196 - i * 14},${516 + i * 14} L${360},${506 + i * 14}" stroke="#8a6a46" stroke-width="3"/>`; }
  for (let i = 0; i < 6; i++) brotes += `<path d="M${210 + i * 24},${534 - (i % 2) * 4} l-4,-10 M${210 + i * 24},${534 - (i % 2) * 4} l4,-10" stroke="#5f8a3c" stroke-width="2.2" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(180, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}<rect x="190" y="500" width="190" height="90" fill="#a98558"/>${surcos}${brotes}`)}
    ${capa(3, `${suelo(578, '#b08758')}<rect x="104" y="410" width="8" height="170" fill="#7a5a3a"/><g transform="translate(108,404)"><circle cx="0" cy="0" r="26" fill="none" stroke="#5f8a3c" stroke-width="9"/><circle cx="-20" cy="-10" r="6" fill="#7aa84c"/><circle cx="20" cy="-10" r="6" fill="#7aa84c"/><circle cx="0" cy="-26" r="6" fill="#7aa84c"/><circle cx="-18" cy="14" r="5" fill="#7aa84c"/><circle cx="18" cy="14" r="5" fill="#7aa84c"/></g>${ent(0.3, persona({ x: 56, y: 612, s: 1.8, ropa: '#e2d4b4', piel: PIEL[0], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.8, `${persona({ x: 286, y: 606, s: 1.8, ropa: '#a5503a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', brazos: 'baja', inclina: 12 })}<path d="M318,530 L342,604" stroke="#6b4a33" stroke-width="5" stroke-linecap="round"/><path d="M338,598 L362,606 L344,614 Z" fill="#8a8a8a"/>`)}${gavilla(240, 600)}`)}`;
}

/** Un niño sentado lee un rollo, con estantes de rollos detrás: desde la niñez has sabido las Sagradas Escrituras (2 Ti 3:14-17). */
function escriturasNinez() {
  const estante = (y) => `<rect x="30" y="${y}" width="300" height="10" fill="#8a5a33"/>${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${44 + i * 40}" y="${y - 30}" width="30" height="30" rx="14" fill="${['#ecdcb3', '#e4d0a0', '#f1e4c4'][i % 3]}" stroke="#8a6a46" stroke-width="2"/><circle cx="${59 + i * 40}" cy="${y - 15}" r="6" fill="${tono('#ecdcb3', 0.8)}"/>`).join('')}`;
  return `${cielo(CLARO)}${capa(1, `${ladrillos(-20, 150, 400, 440, '#dac9a4', '#b9a37c')}${halo(180, 300, 150, '#fff0c8', 0.35)}`)}
    ${capa(2, `${estante(340)}${estante(430)}${suelo(540, '#b5946c')}`)}
    ${capa(3, `${suelo(574, '#a98563')}${ent(0.3, `<g transform="translate(0,0)">${persona({ x: 140, y: 606, s: 1.9, ropa: '#3f7a8a', piel: PIEL[3], tocado: 'pelo', postura: 'sentado', brazos: 'ofrece', objeto: 'rollo', luz: true })}</g>`)}${ent(0.7, rollo(266, 594, 64))}`)}`;
}

/** Pablo, al final de su camino, mira la corona que le espera; abajo, otros miran hacia ella (2 Ti 4:7-8). */
function coronaJusticia() {
  const p = PALETAS.alba;
  const corona = `<g transform="translate(250,290)">${halo(0, 0, 90, '#ffe08a', 0.7)}<path d="M-34,12 L-38,-18 L-18,-2 L0,-26 L18,-2 L38,-18 L34,12 Z" fill="#f2c14e"/><rect x="-34" y="12" width="68" height="9" fill="#d9a531"/><circle cx="0" cy="-26" r="4.4" fill="#fff0c0"/><circle cx="-38" cy="-18" r="3.6" fill="#fff0c0"/><circle cx="38" cy="-18" r="3.6" fill="#fff0c0"/></g>`;
  const mira = (x, y, ropa, piel, tocado) => persona({ x, y, s: 0.8, ropa, piel, tocado, tela: '#e6d8bd', brazos: 'abajo', voltea: false });
  return `${cielo(p)}${capa(1, `${astro(60, 230, 22, p.astro)}${rayo(250, 290, 200, 600, 40, 220, '#fff2cf', 0.4)}${lomaLuz(450, 34, 0.012, 2, '#c79373', 1.2)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#b9885c')}<path d="M-20,590 Q60,540 130,530 Q210,520 250,470 L270,470 Q226,540 150,560 Q80,570 0,620 Z" fill="#e3cfa6"/>${corona}`)}
    ${capa(3, `${suelo(578, '#a8784e')}${ent(0.3, persona({ x: 196, y: 608, s: 1.9, ropa: '#7a5a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', brazos: 'senala', luz: true }))}${ent(0.8, mira(60, 612, '#6f8a5a', PIEL[0], 'pelo'))}${ent(0.9, mira(104, 616, '#a5503a', PIEL[4], 'velo'))}${ent(1, mira(300, 614, '#5a7a96', PIEL[5], 'turbante'))}`)}`;
}

/** Pablo sentado y Lucas de pie a su lado; en un banco, un manto doblado y un montón de rollos: el capote y los libros, mayormente los pergaminos (2 Ti 4:11, 13). */
function lucasPergaminos() {
  const manto = `<g transform="translate(262,590)"><path d="M-30,0 L-30,-22 Q0,-32 30,-22 L30,0 Z" fill="#c9884a"/><path d="M-30,-11 Q0,-19 30,-11" stroke="#e0a870" stroke-width="2.4" fill="none"/></g>`;
  return `${cielo(CLARO)}${capa(1, `${ladrillos(-20, 150, 400, 440, '#cdb895', '#a8916c')}${halo(120, 330, 130, '#fff0c8', 0.3)}`)}
    ${capa(2, `${suelo(560, '#b5946c')}<rect x="216" y="590" width="136" height="14" fill="#8a5a33"/><path d="M228,604 L226,632 M340,604 L342,632" stroke="#6b4a33" stroke-width="6" stroke-linecap="round"/>${manto}${rollo(322, 578, 40)}${rollo(326, 556, 44, '#e4d0a0')}${rollo(320, 534, 40)}`)}
    ${capa(3, `${suelo(592, '#a98563')}${ent(0.3, persona({ x: 76, y: 612, s: 1.75, ropa: '#7a5a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#d8d2c4', postura: 'sentado', brazos: 'abajo' }))}${ent(0.7, persona({ x: 160, y: 614, s: 1.8, ropa: '#4f7a6a', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

export const ARTES_TIMOTEO = {
  'timoteo-efeso': timoteoEfeso,
  'pablo-misericordia': pabloMisericordia,
  'ora-por-todos': oraPorTodos,
  'casa-columna': casaColumna,
  'joven-ejemplo': jovenEjemplo,
  'como-familia': comoFamilia,
  'sustento-abrigo': sustentoAbrigo,
  'pablo-cadena': pabloCadena,
  'loida-eunice': loidaEunice,
  'onesiforo-halla': onesiforoHalla,
  'estafeta-fieles': estafetaFieles,
  'atleta-labrador': atletaLabrador,
  'escrituras-ninez': escriturasNinez,
  'corona-justicia': coronaJusticia,
  'lucas-pergaminos': lucasPergaminos,
};
