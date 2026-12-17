// Dibujos de Oseas y Joel (dic 2026): cada uno muestra lo que dice su pasaje y nada más.
// Cada arte dice en scripts/datos/escrituras/artes/oseas-joel.json qué muestra y a qué pasajes corresponde.
import { bebe, f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, polvo, tono, persona, arbol, casitas, jarra, bruma, lomaLuz, llama, juncos, espigas, gavilla, racimo, idolo, burra, piramide, muralla, palma, ondas, columna } from '../trazos.js';

// ------------------------------------------------------------------ OSEAS

/** Oseas lleva a su esposa de vuelta a casa; a un lado, la plata y la cebada con que la rescató (Os 1:2-3; 3:1-3). */
function oseasCasa() {
  const p = PALETAS.alba;
  const casa = `<rect x="204" y="440" width="142" height="124" fill="#e3cfa6"/><rect x="204" y="440" width="142" height="10" fill="#c7ae82"/><rect x="304" y="450" width="42" height="114" fill="#d2b98c"/>${halo(262, 526, 96, '#ffcf7a', 0.5)}<path d="M242,564 L242,502 Q262,478 282,502 L282,564 Z" fill="#8a5a36"/><path d="M247,564 L247,504 Q262,484 277,504 L277,564 Z" fill="#ffd58a"/>`;
  const saco = `<g transform="translate(316,612) scale(1.45)"><ellipse cx="0" cy="2" rx="22" ry="4" fill="#000" opacity=".16"/><path d="M-16,0 Q-22,-22 -9,-32 L9,-32 Q22,-22 16,0 Z" fill="#c9a46a"/><path d="M-9,-32 Q0,-40 9,-32" stroke="#a8814a" stroke-width="3" fill="none"/>${espigas(-9, 9, -33, 20, 4, '#d8a845')}</g>`;
  const monedas = [[0, 0], [11, 1], [5, -5]].map(([dx, dy]) => `<ellipse cx="${200 + dx * 1.6}" cy="${616 + dy * 1.6}" rx="13" ry="5.4" fill="#aeb4ba"/><ellipse cx="${200 + dx * 1.6}" cy="${612 + dy * 1.6}" rx="13" ry="5.4" fill="#d9dde0"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(76, 270, 24, p.astro)}${lomaLuz(430, 30, 0.012, 2, '#c79373', 1.2)}${casitas(-20, 450, 6, '#d6bb94', 61)}${bruma(450, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(492, '#c69a70')}${casa}`)}
    ${capa(3, `${suelo(580, '#b5855a')}${saco}${monedas}<g class="marcha" style="--dx:10px">${ent(0.3, persona({ x: 86, y: 612, s: 1.85, ropa: '#4a5a7a', manto: '#b49a6a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'senala' }))}${ent(0.6, persona({ x: 150, y: 616, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}</g>`)}`;
}

/** Una mujer camina por el desierto con la mano en el corazón; Dios le habla al corazón. Al fondo, viñas y una puerta de esperanza (Os 2:14-15). */
function desiertoCorazon() {
  const p = PALETAS.alba;
  const vinas = Array.from({ length: 5 }, (_, i) => `<path d="M${-40 + i * 34},${462 + (i % 2) * 6} q10,-16 20,0 q10,-16 20,0" stroke="#5f7a3f" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('');
  const puerta = `<path d="M286,452 L286,406 Q316,372 346,406 L346,452 Z" fill="#e8d4a6"/>${halo(316, 424, 56, '#fff0c4', 0.6)}<path d="M296,452 L296,410 Q316,390 336,410 L336,452 Z" fill="#fff0c4"/>`;
  return `${cielo(p)}${capa(1, `${astro(250, 252, 22, p.astro)}${lomaLuz(442, 30, 0.012, 3, '#c79373', 1.2)}<path class="ev-fondo" d="M-60,470 L-60,440 Q60,420 160,446 L160,470 Z" fill="#7f9a4f"/>${vinas}${puerta}${bruma(462, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(504, '#c69a70')}${lomaLuz(540, 18, 0.016, 1, '#cfa27a', 1.15)}`)}
    ${capa(3, `${suelo(584, '#b5855a')}${rayo(170, -20, 150, 540, 80, 170, '#fff2cf', 0.5)}${ent(0.3, persona({ x: 150, y: 612, s: 1.95, ropa: '#7a5a8a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ora', luz: true }))}`)}`;
}

/** Una mujer mira hacia un ídolo de piedra, sin ver que el trigo, el vino y el aceite los daba Dios: la luz cae sobre ellos (Os 2:8). */
function trigoVinoAceite() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${rayo(280, -20, 282, 600, 70, 190, '#fff2cf', 0.55)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${idolo(60, 566, 2)}`)}
    ${capa(3, `${suelo(580, '#b08758')}${ent(0.3, persona({ x: 150, y: 612, s: 1.85, ropa: '#6a7a4a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(0.7, `<g transform="translate(-14,-22)">${gavilla(226, 612, '#d0a04a')}${gavilla(256, 614, '#e0b04f')}${racimo(298, 566, 1.4)}${jarra(344, 612, 74, '#b8693f')}<ellipse cx="344" cy="540" rx="7" ry="3" fill="#e6b93f"/></g>`)}`)}`;
}

/** Un sembrador esparce semillas en los surcos recién abiertos, y atrás ya brota lo sembrado (Os 10:12). */
function sembradorSurco() {
  const p = PALETAS.alba;
  let surcos = '', brotes = '';
  for (let i = 0; i < 6; i++) surcos += `<path d="M-60,${520 + i * 24} L420,${512 + i * 24}" stroke="#7a5638" stroke-width="5" opacity=".55"/>`;
  for (let x = 216; x < 380; x += 26) brotes += `<path d="M${x},530 q-3,-9 -7,-10 M${x},530 q3,-9 7,-10" stroke="#5f8a3f" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
  const r = azar(7);
  const semillas = Array.from({ length: 12 }, (_, i) => `<circle cx="${f1(160 + i * 9 + r() * 6)}" cy="${f1(560 - Math.sin(i * 0.3) * 24 + r() * 14)}" r="3.2" fill="#e8c97a"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(250, 264, 24, p.astro)}${lomaLuz(430, 28, 0.012, 1, '#c79373', 1.2)}${bruma(450, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(494, '#a9784f')}${surcos}${brotes}`)}
    ${capa(3, `${suelo(604, '#9a6a44')}${ent(0.3, persona({ x: 100, y: 616, s: 1.9, ropa: '#8a6a44', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'ofrece' }))}${ent(0.7, semillas)}`)}`;
}

/** Un padre inclinado sostiene por los brazos a su hijito que da sus primeros pasos; a un lado, pan y agua para él (Os 11:1-4). */
function padrePrimerosPasos() {
  const p = PALETAS.dia;
  const cuenco = `<g transform="translate(300,612)"><ellipse cx="0" cy="2" rx="26" ry="4" fill="#000" opacity=".15"/><path d="M-22,-10 Q0,6 22,-10 Z" fill="#b57a4a"/><ellipse cx="0" cy="-10" rx="22" ry="4" fill="#d9a066"/><ellipse cx="-6" cy="-14" rx="9" ry="4.6" fill="#c98f4c"/><ellipse cx="9" cy="-13" rx="8" ry="4.2" fill="#d9a05a"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(290, 262, 24, p.astro)}${lomaLuz(430, 22, 0.012, 2, '#c3b27a', 1.15)}${arbol(52, 450, 30, '#6a7d46')}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#b3a26c')}`)}
    ${capa(3, `${suelo(584, '#a38a58')}${cuenco}${ent(0.3, persona({ x: 96, y: 616, s: 1.95, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'ofrece', inclina: 14 }))}${ent(0.6, persona({ x: 200, y: 616, s: 1.15, ropa: '#c9824a', piel: PIEL[3], tocado: 'pelo', brazos: 'senala', voltea: true }))}`)}`;
}

const lirio = (x, y, h) => {
  const flor = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-9" rx="4.6" ry="10" fill="#fffaf0" transform="rotate(${a})"/>`).join('');
  return `<path d="M${x},${y} Q${x + 3},${y - h * 0.5} ${x},${y - h}" stroke="#5f8a3f" stroke-width="3" fill="none" stroke-linecap="round"/><g transform="translate(${x},${y - h})">${flor}<circle cx="0" cy="0" r="3.4" fill="#e6b93f"/></g>`;
};

/** El rocío de la mañana, un lirio en flor y un olivo grande; el pueblo vuelve y se sienta bajo su sombra (Os 14:4-7). */
function rocioLirioOlivo() {
  const p = PALETAS.alba, r = azar(14);
  const copa = `<path d="M96,478 Q84,430 128,412 Q146,356 202,368 Q258,364 268,418 Q298,450 274,482 Q232,506 190,496 Q140,506 96,478 Z" fill="#7d8a5e"/><path d="M126,440 Q140,392 190,392 Q236,392 252,436 Q220,420 190,426 Q150,418 126,440 Z" fill="#92a070"/>`;
  const olivas = [[160, 440], [204, 452], [232, 430], [176, 470]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="5.4" fill="#5a4a6a"/>`).join('');
  const gotas = Array.from({ length: 14 }, () => { const x = f1(20 + r() * 320), y = f1(250 + r() * 300); return `<path d="M${x},${y - 6} Q${x + 4},${y + 1} ${x},${y + 5} Q${x - 4},${y + 1} ${x},${y - 6} Z" fill="#dcf1fa" opacity=".8"/>`; }).join('');
  const vid = Array.from({ length: 5 }, (_, i) => `<path d="M${262 + i * 20},508 q6,-20 12,0" stroke="#5f7a3f" stroke-width="4" fill="none" stroke-linecap="round"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 262, 24, p.astro)}${gotas}${lomaLuz(432, 28, 0.012, 2, '#c79373', 1.2)}${bruma(450, 60, '#f6d9b0', 0.45)}`)}
    ${capa(2, `${suelo(498, '#a9b277')}<path d="M180,544 Q172,510 184,474 L204,474 Q210,510 204,544 Z" fill="#6e5034"/>${copa}${olivas}${vid}${espigas(262, 380, 560, 40, 8, '#d8c26a')}`)}
    ${capa(3, `${suelo(574, '#8fa45e')}${[28, 64, 100].map((x, k) => lirio(x, 618, 56 + k * 12)).join('')}${lirio(330, 622, 64)}${ent(0.4, persona({ x: 206, y: 612, s: 1.55, ropa: '#a5503a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', postura: 'sentado', brazos: 'abajo' }))}`)}`;
}

/** José, María y el niño Jesús vuelven de Egipto: «de Egipto llamé a mi hijo» (Os 11:1; Mt 2:14-15, 21). */
function ninoEgipto() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(430, 22, 0.012, 1, '#d6b285', 1.15)}${piramide(54, 450, 120, 84, '#d9b783')}${piramide(130, 454, 76, 52, '#dfc08e')}${bruma(452, 70, '#f3e3bf', 0.55)}`)}
    ${capa(2, `${suelo(494, '#c8a272')}${palma(330, 520, 96)}`)}
    ${capa(3, `${suelo(584, '#b08758')}<g class="marcha" style="--dx:12px">${ent(0.3, persona({ x: 120, y: 618, s: 1.85, ropa: '#4a5a7a', manto: '#b49a6a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'baja', objeto: 'baston' }))}${ent(0.6, `${burra(250, 616, 1.9)}${persona({ x: 232, y: 568, s: 1.2, ropa: '#6a7aa0', manto: '#e8d6b0', piel: PIEL[3], tocado: 'velo', tela: '#f1ead6', postura: 'sentado', brazos: 'abrazo' })}${bebe(252, 534, 1.4)}`)}</g>`)}`;
}

// ------------------------------------------------------------------ JOEL

const llamita = (x, y, h) => `<path d="M${x},${y} Q${f1(x - h * 0.5)},${f1(y - h * 0.5)} ${x},${f1(y - h)} Q${f1(x + h * 0.5)},${f1(y - h * 0.5)} ${x},${y} Z" fill="#e2572b"/><path d="M${x},${y} Q${f1(x - h * 0.26)},${f1(y - h * 0.4)} ${x},${f1(y - h * 0.68)} Q${f1(x + h * 0.26)},${f1(y - h * 0.4)} ${x},${y} Z" fill="#f7b23b"/>`;

const langosta = (x, y, s = 1, rot = 0) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><path d="M-3,3 L-8,9 M2,3 L6,9 M-3,2 L-10,5" stroke="#6b7a2e" stroke-width="1.4" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="9" ry="3.6" fill="#8a9a3c"/><circle cx="9" cy="-1" r="3" fill="#7a8a30"/><path d="M-6,-2 Q0,-9 10,-4 Q2,-1 -6,-2 Z" fill="#c2c46e"/></g>`;

/** Langostas sobre el campo de trigo: lo que dejaba una, lo comía la siguiente; las espigas quedan peladas (Jl 1:4, 10-12). */
function langostaCampo() {
  const p = PALETAS.dia, r = azar(31);
  let tallos = '';
  for (let x = -40; x < 200; x += 10) tallos += `<path d="M${x},560 L${f1(x + (r() - 0.5) * 6)},${f1(520 - r() * 12)}" stroke="#a8864f" stroke-width="2.6" stroke-linecap="round"/>`;
  const voladoras = [[70, 310, 1.3, -12], [190, 360, 1.1, 8], [280, 300, 1.4, -6], [320, 390, 1, 14], [120, 410, 1.2, 0]].map(([x, y, s, rot]) => langosta(x, y, s, rot)).join('');
  const posadas = [[246, 520, 1.6, -30], [300, 536, 1.5, 20], [268, 560, 1.7, -50], [332, 514, 1.4, 10], [214, 546, 1.5, 0]].map(([x, y, s, rot]) => langosta(x, y, s, rot)).join('');
  return `${cielo(p)}${capa(1, `${astro(70, 250, 22, p.astro)}${voladoras}${lomaLuz(430, 24, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(492, '#c8a56a')}${espigas(200, 420, 564, 62, 11, '#d8a845')}${tallos}${posadas}`)}
    ${capa(3, `${suelo(590, '#b08758')}${ent(0.3, persona({ x: 76, y: 618, s: 1.9, ropa: '#8a6a44', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'cara' }))}`)}`;
}

/** Un anciano sentado cuenta lo ocurrido a los niños, que escuchan: se lo contarán a sus hijos (Jl 1:2-3). */
function abuelosCuentan() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(290, 300, 26, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#8c5458', 1.2)}${casitas(-10, 470, 7, '#b98a74', 33)}${bruma(450, 70, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(500, '#9b6a58')}${arbol(330, 540, 38, '#6a7a46', '#4a3226')}`)}
    ${capa(3, `${suelo(584, '#a67a58')}${ent(0.3, persona({ x: 78, y: 606, s: 1.85, ropa: '#6b5a3a', manto: '#9a7a4a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#e0dacb', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.6, `${persona({ x: 232, y: 608, s: 1.25, ropa: '#c9824a', piel: PIEL[1], tocado: 'pelo', postura: 'sentado', voltea: true, brazos: 'abajo' })}${persona({ x: 284, y: 612, s: 1.15, ropa: '#4a7a6a', piel: PIEL[3], tocado: 'pelo-largo', pelo: '#2a1d15', postura: 'sentado', voltea: true, brazos: 'abajo' })}${persona({ x: 332, y: 608, s: 1.1, ropa: '#a5503a', piel: PIEL[4], tocado: 'pelo', postura: 'sentado', voltea: true, brazos: 'abajo' })}`)}`)}`;
}

/** Suena la trompeta en Sión y el pueblo se reúne: ancianos, familias y niños (Jl 2:1, 15-16; 1:14). */
function trompetaReunion() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(66, 260, 22, p.astro)}${lomaLuz(420, 34, 0.012, 1, '#c79373', 1.2)}${muralla(150, 452, 170, 44, '#d8bf98')}${casitas(160, 420, 6, '#e0c9a2', 17)}${bruma(462, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c69a70')}${ent(0.8, `${persona({ x: 52, y: 574, s: 1.25, ropa: '#6b5a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#e0dacb', brazos: 'abajo' })}${persona({ x: 106, y: 580, s: 1.15, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' })}${persona({ x: 262, y: 580, s: 1.15, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1d15', brazos: 'abajo', voltea: true })}${persona({ x: 316, y: 576, s: 1.25, ropa: '#7a5a8a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true })}`)}`)}
    ${capa(3, `${suelo(590, '#b5855a')}${ent(0.3, persona({ x: 180, y: 614, s: 2, ropa: '#4a6a8a', manto: '#d8c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', objeto: 'shofar', brazos: 'abajo', luz: true }))}${ondas(252, 462, 3, 1)}${ent(0.9, `${persona({ x: 80, y: 622, s: 1.05, ropa: '#c9824a', piel: PIEL[4], tocado: 'pelo', brazos: 'abajo' })}${persona({ x: 290, y: 624, s: 1, ropa: '#4a7a6a', piel: PIEL[3], tocado: 'pelo-largo', pelo: '#2a1d15', brazos: 'abajo', voltea: true })}`)}`)}`;
}

/** Una persona de rodillas, con la mano en el corazón y su ropa entera; sobre ella, un corazón con luz: volver a Dios de todo corazón (Jl 2:12-13). */
function volverCorazon() {
  const p = PALETAS.alba;
  const corazon = `<g transform="translate(178,380) scale(1.9)">${halo(0, 0, 36, '#ffe08a', 0.65)}<path d="M0,10 C-18,-4 -10,-18 0,-8 C10,-18 18,-4 0,10 Z" fill="#f2c14e"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 256, 22, p.astro)}${rayo(178, -20, 178, 560, 60, 210, '#fff2cf', 0.5)}${lomaLuz(436, 30, 0.012, 3, '#c79373', 1.2)}${bruma(452, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${lomaLuz(540, 16, 0.018, 2, '#cfa27a', 1.15)}`)}
    ${capa(3, `${suelo(584, '#b5855a')}${corazon}${ent(0.3, persona({ x: 168, y: 612, s: 2.3, ropa: '#6a7a5a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

/** Eras llenas de trigo, un lagar que rebosa y aceite; la gente come hasta saciarse y alaba a Dios (Jl 2:22-26). */
function cosechaRestituida() {
  const p = PALETAS.dia;
  const hileras = Array.from({ length: 4 }, (_, i) => `<path d="M${-30 + i * 24},452 q10,-18 20,0 q10,-18 20,0 q10,-18 20,0" stroke="#5f7a3f" stroke-width="4.4" fill="none" stroke-linecap="round"/>`).join('');
  const era = `<ellipse cx="96" cy="544" rx="110" ry="22" fill="#d9b97a"/><path d="M26,540 Q96,462 166,540 Z" fill="#e0b04f"/><path d="M50,538 Q96,486 142,538" stroke="#f0c968" stroke-width="3" fill="none"/>`;
  const lagar = `<rect x="244" y="500" width="100" height="52" fill="#b9a98c"/><rect x="244" y="500" width="100" height="8" fill="#cdbfa4"/><path d="M252,500 Q294,486 336,500 L336,508 L252,508 Z" fill="#7a2f5a"/><path d="M320,508 Q326,530 322,552" stroke="#7a2f5a" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 246, 22, p.astro)}${lomaLuz(426, 26, 0.012, 2, '#b3b26e', 1.15)}${hileras}${arbol(330, 456, 26, '#6a8a44')}${bruma(450, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${era}${lagar}`)}
    ${capa(3, `${suelo(590, '#b08758')}${jarra(336, 616, 60, '#b8693f')}<ellipse cx="336" cy="562" rx="6.4" ry="2.6" fill="#e6b93f"/>${ent(0.3, persona({ x: 100, y: 616, s: 1.85, ropa: '#6a7a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'arriba' }))}${ent(0.6, persona({ x: 222, y: 618, s: 1.65, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.9, persona({ x: 284, y: 626, s: 1.05, ropa: '#c9824a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Luz dorada que se derrama como lluvia sobre un anciano, un joven, una muchacha, una madre y un niño (Jl 2:28-29). */
function espirituDerramado() {
  const p = PALETAS.alba, r = azar(28);
  const gotas = Array.from({ length: 34 }, () => { const x = f1(10 + r() * 340), y = f1(150 + r() * 400), s = 0.8 + r() * 0.7; return `<path d="M${x},${f1(y - 7 * s)} Q${f1(x + 4 * s)},${y} ${x},${f1(y + 6 * s)} Q${f1(x - 4 * s)},${y} ${x},${f1(y - 7 * s)} Z" fill="#f2c14e" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`; }).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 120, 230, '#ffe9b8', 0.55)}${rayo(180, -40, 90, 600, 70, 190, '#fff0c8', 0.4)}${rayo(180, -40, 270, 600, 70, 190, '#fff0c8', 0.4)}${lomaLuz(450, 26, 0.012, 2, '#c79373', 1.2)}${bruma(468, 60, '#f6d9b0', 0.45)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${polvo(40, 5, 20, 340, 180, 560, '#ffe08a')}`)}
    ${capa(3, `${suelo(590, '#b5855a')}${gotas}${ent(0.3, `${persona({ x: 52, y: 620, s: 1.75, ropa: '#6b5a3a', manto: '#9a7a4a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#e0dacb', brazos: 'arriba' })}${persona({ x: 122, y: 622, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1d15', brazos: 'arriba' })}${persona({ x: 186, y: 622, s: 1.7, ropa: '#c9824a', piel: PIEL[3], tocado: 'pelo-largo', pelo: '#2a1d15', brazos: 'arriba' })}${persona({ x: 248, y: 622, s: 1.75, ropa: '#7a5a8a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' })}${persona({ x: 308, y: 626, s: 1.1, ropa: '#4a7a6a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba' })}`)}`)}`;
}

/** De la casa del Señor sale una fuente que baja y riega el valle; en los cerros, viñas y arroyos (Jl 3:18). */
function fuenteCasaSenor() {
  const p = PALETAS.alba;
  const vinas = (x0, y0) => Array.from({ length: 4 }, (_, i) => `<path d="M${x0 + i * 16},${y0 + i * 3} q6,-14 12,0" stroke="#5f7a3f" stroke-width="3.6" fill="none" stroke-linecap="round"/>`).join('');
  const casa = `${halo(180, 420, 120, '#fff0c4', 0.45)}<rect x="106" y="376" width="148" height="104" fill="#efe1c0"/><path d="M96,376 L180,336 L264,376 Z" fill="#d8c29a"/>${columna(126, 480, 14, 84, '#e4cfa6', '#7a5a3a')}${columna(234, 480, 14, 84, '#e4cfa6', '#7a5a3a')}<path d="M158,480 L158,424 Q180,400 202,424 L202,480 Z" fill="#8a6a44"/><path d="M164,480 L164,428 Q180,408 196,428 L196,480 Z" fill="#fff0c4"/>`;
  const agua = `<path d="M166,480 Q156,520 132,556 Q110,590 76,640 L284,640 Q250,590 226,556 Q206,520 194,480 Z" fill="#6fa7bf"/><path d="M176,486 Q170,526 154,560 Q140,594 126,640 L156,640 Q170,594 182,560 Q188,526 186,486 Z" fill="#a9d6e6"/>`;
  return `${cielo(p)}${capa(1, `${astro(310, 250, 22, p.astro)}${lomaLuz(420, 40, 0.012, 1, '#b5a96a', 1.2)}${vinas(10, 420)}${vinas(262, 430)}${bruma(452, 60, '#f6d9b0', 0.45)}`)}
    ${capa(2, `${suelo(480, '#b9b072')}${casa}${palma(318, 500, 100)}${arbol(36, 520, 34, '#6a8a44')}`)}
    ${capa(3, `${suelo(570, '#8fa45e')}${agua}${juncos(30, 90, 624, 40, 5, '#4f6a3a')}${juncos(270, 340, 624, 44, 8, '#4f6a3a')}`)}`;
}

/** En una casa, los amigos de Jesús sentados juntos; sobre cada uno aparece una pequeña llama (Hch 2:1-4, 16-17). */
function pentecostesLenguas() {
  const p = PALETAS.adentro;
  const viento = [[24, 250], [44, 300]].map(([x, y]) => `<path d="M${x},${y} Q${x + 60},${y - 22} ${x + 120},${y} T${x + 250},${y - 4}" stroke="#f6ead2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>`).join('');
  const fila = (y, s, lista) => lista.map(([x, ropa, piel, tocado, extra]) => `${persona({ x, y, s, ropa, piel, tocado, tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo', ...extra })}${halo(x + 2, f1(y - 62 * s), 26, '#ffcf73', 0.55)}${llamita(x + 2, f1(y - 56 * s), f1(24 * s))}`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 250, 220, '#ffe0a0', 0.4)}${viento}<rect x="132" y="210" width="96" height="140" fill="#f7d98f"/><rect x="132" y="210" width="96" height="140" fill="none" stroke="#9a7a5a" stroke-width="5"/><path d="M180,210 L180,350 M132,280 L228,280" stroke="#9a7a5a" stroke-width="3"/>`)}
    ${capa(2, `<rect x="-20" y="372" width="400" height="220" fill="#a58562"/><rect x="-20" y="372" width="400" height="10" fill="#bfa17c"/>${suelo(560, '#b48d62')}`)}
    ${capa(3, `${suelo(580, '#a77d54')}${ent(0.5, fila(614, 1.5, [[42, '#7a5a8a', PIEL[2], 'turbante', { barba: '#e0dacb' }], [112, '#6b6a3a', PIEL[1], 'pelo-largo', { pelo: '#2a1d15' }], [182, '#3f5e78', PIEL[5], 'turbante', { barba: '#2a1d15' }], [252, '#a5503a', PIEL[3], 'velo', {}], [316, '#4a7a6a', PIEL[4], 'turbante', {}]]))}`)}`;
}

export const ARTES_OSEAS_JOEL = {
  'oseas-casa': oseasCasa, 'desierto-corazon': desiertoCorazon, 'trigo-vino-aceite': trigoVinoAceite, 'sembrador-surco': sembradorSurco,
  'padre-primeros-pasos': padrePrimerosPasos, 'rocio-lirio-olivo': rocioLirioOlivo, 'nino-egipto': ninoEgipto,
  'langosta-campo': langostaCampo, 'abuelos-cuentan': abuelosCuentan, 'trompeta-reunion': trompetaReunion, 'volver-corazon': volverCorazon,
  'cosecha-restituida': cosechaRestituida, 'espiritu-derramado': espirituDerramado, 'fuente-casa-senor': fuenteCasaSenor, 'pentecostes-lenguas': pentecostesLenguas,
};
