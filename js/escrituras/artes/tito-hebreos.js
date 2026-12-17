// Dibujos de Tito y Hebreos (dic 2026): cada uno muestra lo que dice su pasaje (Tito en Creta, el hospedador, los mayores que enseñan,
// la gracia que enseña, la esperanza que se aguarda; el Hijo, el trono de la gracia, el ancla, el velo abierto, el arca, la carrera con los testigos).
// Cada arte dice en scripts/datos/escrituras/artes/tito-hebreos.json qué muestra y a qué pasajes corresponde.
import { PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, arbol, casitas, jarra, agua, bruma, lomaLuz, nubeGloria } from '../trazos.js';

// ------------------------------------------------------------------ Tito

/** Tito, de pie en una isla con varios pueblos sobre sus lomas y el mar alrededor: lo dejaron en Creta para poner en orden lo que faltaba (Tit 1:5). */
function cretaIsla() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${agua(430, '#6fa3b8', 160)}${bruma(434, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,720 L-60,556 Q-20,520 40,494 Q110,436 180,430 Q250,436 320,494 Q380,520 420,556 L420,720 Z" fill="#9fae6b"/><path d="M-60,556 Q-20,520 40,494 Q110,436 180,430 Q250,436 320,494 Q380,520 420,556" fill="none" stroke="#e3d3a0" stroke-width="5"/>${casitas(52, 492, 3, '#ead7b0', 3)}${casitas(150, 448, 3, '#e6d0a6', 7)}${casitas(252, 494, 3, '#ead7b0', 11)}${arbol(116, 520, 14, '#6b7a45', '#4a3226')}${arbol(250, 522, 12, '#657641', '#4a3226')}`)}
    ${capa(3, `${suelo(574, '#d4b887')}${ent(0.3, persona({ x: 180, y: 614, s: 1.9, ropa: '#3f5e78', manto: '#8a6a44', piel: PIEL[3], tocado: 'pelo', brazos: 'senala', luz: true }))}`)}`;
}

/** Quien cuida abre su casa: junto a la puerta encendida, un hombre le ofrece lugar a un viajero con bastón; en medio, una mesa con pan y una jarra (Tit 1:8). */
function hospedadorMesa() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<rect x="196" y="340" width="230" height="200" fill="#e8d6b0"/><rect x="196" y="340" width="230" height="12" fill="#cdb88e"/><path d="M262,540 L262,430 Q306,388 350,430 L350,540 Z" fill="#6b4a33"/><path d="M274,540 L274,436 Q306,402 338,436 L338,540 Z" fill="#ffd58a"/>${halo(306, 490, 90, '#ffe3a0', 0.5)}`)}
    ${capa(3, `${suelo(572, '#b08758')}<rect x="132" y="566" width="80" height="44" rx="6" fill="#c9b08a"/><rect x="132" y="566" width="80" height="8" fill="#a8906a"/><ellipse cx="152" cy="562" rx="14" ry="6" fill="#c98f4c"/><ellipse cx="174" cy="561" rx="13" ry="6" fill="#d9a35a"/>${jarra(196, 566, 44, '#b8693f')}${ent(0.3, persona({ x: 62, y: 608, s: 1.75, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'baja', objeto: 'baston' }))}${ent(0.7, persona({ x: 262, y: 610, s: 1.85, ropa: '#a5503a', manto: '#6b4a33', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', voltea: true, luz: true }))}`)}`;
}

/** Dos mayores y dos jóvenes, frente a frente: el hombre mayor con el joven y la mujer mayor con la joven; los mayores hablan y los jóvenes escuchan (Tit 2:2-6). */
function mayoresJovenes() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(450, 28, 0.012, 2, '#c79373', 1.15)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${arbol(180, 548, 28, '#6b7a45', '#4a3226')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}${ent(0.3, persona({ x: 62, y: 604, s: 1.85, ropa: '#3f5e78', manto: '#8a6a44', piel: PIEL[0], tocado: 'turbante', tela: '#efe8d8', barba: '#d8d2c4', brazos: 'senala' }))}${ent(0.5, persona({ x: 134, y: 612, s: 1.6, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'pelo', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 232, y: 606, s: 1.8, ropa: '#8a4a6a', piel: PIEL[3], tocado: 'velo', tela: '#efe8d8', brazos: 'ofrece' }))}${ent(1, persona({ x: 306, y: 612, s: 1.55, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo-largo', pelo: '#2a1d15', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una luz ancha baja del cielo sobre gente de todas las edades, sentada en el suelo y atenta: la gracia de Dios se manifestó y nos enseña (Tit 2:11-12). */
function graciaEnsena() {
  const p = PALETAS.alba;
  const gente = [[48, 604, 1.75, '#a5503a', 'velo', 3, false], [120, 612, 1.2, '#e0b04f', 'pelo', 1, false], [190, 602, 2.0, '#3f5e78', 'turbante', 0, false], [272, 610, 1.75, '#6b6a3a', 'velo', 4, true], [332, 606, 1.8, '#7a5a8a', 'turbante', 2, true]];
  return `${cielo(p)}${capa(1, `${halo(180, 150, 240, '#fff3d9', 0.7)}${rayo(180, -30, 180, 580, 90, 330, '#fff5d6', 0.6)}${lomaLuz(450, 28, 0.012, 2, '#c79373', 1.15)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}${gente.map(([x, y, s, ropa, tocado, k, v], i) => ent(0.3 + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado, tela: '#e8d6b0', barba: tocado === 'turbante' ? (k === 0 ? '#d8d2c4' : '#2a1c12') : null, postura: 'sentado', brazos: 'abajo', voltea: v }))).join('')}`)}`;
}

/** Cuatro personas de pie, quietas y con el cuerpo un poco hacia atrás, aguardan bajo una nube de gloria que se abre con luz en el cielo (Tit 2:13). */
function aguardanCielo() {
  const p = PALETAS.alba;
  const gente = [[62, 604, 1.65, '#8a4a36', 'turbante', 0], [138, 610, 1.4, '#3f5e78', 'velo', 3], [218, 604, 1.75, '#6b6a3a', 'turbante', 4], [298, 612, 1.35, '#a5503a', 'pelo-largo', 5]];
  return `${cielo(p)}${capa(1, `${halo(180, 280, 250, '#fff3d9', 0.75)}${rayo(180, 250, 180, 590, 90, 330, '#fff2cf', 0.5)}${nubeGloria(180, 270, 290, '#fbf3e0')}${lomaLuz(460, 28, 0.012, 2, '#c79373', 1.15)}${bruma(476, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(526, '#c69a70')}`)}
    ${capa(3, `${suelo(574, '#b5855a')}${gente.map(([x, y, s, ropa, tocado, k], i) => ent(0.3 + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado, tela: '#e2d2b4', barba: tocado === 'turbante' ? '#2a1c12' : null, pelo: '#2a1d15', brazos: 'abajo', inclina: -5, voltea: i > 1 }))).join('')}`)}`;
}

// ------------------------------------------------------------------ Hebreos

/** A la izquierda tres profetas con sus rollos (Dios habló por los profetas); a la derecha, gente mira un gran sol de luz: el Hijo, resplandor de su gloria (Heb 1:1-3). */
function hijoResplandor() {
  const p = PALETAS.alba;
  const profetas = [[36, 598, 1.5, '#8a4a36', 2], [112, 606, 1.7, '#3f5e78', 0], [188, 600, 1.55, '#6b6a3a', 4]];
  return `${cielo(p)}${capa(1, `${halo(250, 300, 300, '#fff6dc', 0.75)}${rayo(250, 300, 120, 600, 40, 240, '#fff2cf', 0.32)}${rayo(250, 300, 250, 600, 40, 240, '#fff2cf', 0.4)}${rayo(250, 300, 380, 600, 40, 240, '#fff2cf', 0.32)}${astro(250, 300, 34, '#fffaf0')}${lomaLuz(470, 26, 0.012, 2, '#c79373', 1.15)}${bruma(486, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(526, '#c69a70')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}${profetas.map(([x, y, s, ropa, k], i) => ent(0.3 + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo' }))).join('')}${ent(0.9, persona({ x: 284, y: 610, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 336, y: 614, s: 1.3, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Un trono de oro lleno de luz sobre una plataforma; una persona se acerca caminando, con las manos abiertas: lleguémonos confiadamente al trono de la gracia (Heb 4:16). */
function tronoGracia() {
  const p = PALETAS.dia;
  const trono = `<g transform="translate(228,560) scale(1.35)">${halo(0, -90, 150, '#ffe9b0', 0.8)}<path d="M-34,-46 L-34,-150 Q0,-176 34,-150 L34,-46 Z" fill="#c99a2c"/><path d="M-26,-52 L-26,-146 Q0,-166 26,-146 L26,-52 Z" fill="#f0c75e"/><rect x="-44" y="-76" width="12" height="46" rx="3" fill="#d9a531"/><rect x="32" y="-76" width="12" height="46" rx="3" fill="#d9a531"/><rect x="-38" y="-48" width="76" height="26" rx="3" fill="#e2b33f"/><rect x="-32" y="-58" width="64" height="12" rx="3" fill="#a5463c"/><rect x="-36" y="-22" width="72" height="22" fill="#c99a2c"/></g>`;
  return `${cielo(p)}${capa(1, `${halo(220, 330, 280, '#fff3d0', 0.7)}${rayo(220, -30, 220, 560, 70, 300, '#fffbe8', 0.55)}${lomaLuz(450, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(466, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c8a272')}<rect x="90" y="540" width="260" height="26" fill="#e4d2a8"/><rect x="90" y="540" width="260" height="6" fill="#f3e6c4"/>${trono}`)}
    ${capa(3, `${suelo(578, '#b08758')}<g class="marcha" style="--dx:10px">${ent(0.4, persona({ x: 96, y: 612, s: 1.85, ropa: '#3f5e78', manto: '#e2b33f', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', luz: true }))}</g>`)}`;
}

/** Un ancla grande, firme en el fondo de un mar claro, con su cuerda que sube hacia la luz de la superficie: la esperanza, ancla segura y firme del alma (Heb 6:19). */
function anclaAlma() {
  const p = PALETAS.dia;
  const k = '#5b4b3d';
  const ancla = `<g transform="translate(180,586) scale(1.35)"><rect x="-5" y="-140" width="10" height="140" fill="${k}"/><rect x="-42" y="-126" width="84" height="9" rx="4" fill="${k}"/><circle cx="0" cy="-156" r="13" fill="none" stroke="${k}" stroke-width="6"/><path d="M-70,-44 Q-66,6 0,16 Q66,6 70,-44" fill="none" stroke="${k}" stroke-width="10" stroke-linecap="round"/><path d="M-84,-42 L-70,-70 L-56,-42 Z" fill="${k}"/><path d="M84,-42 L70,-70 L56,-42 Z" fill="${k}"/></g>`;
  const piedras = [[40, 612, 30, 12], [118, 628, 40, 14], [262, 618, 36, 12], [330, 630, 44, 14]].map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#b49a78"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(290, 230, 22, p.astro)}${agua(330, '#8fc0d0', 420)}<rect x="-60" y="336" width="480" height="300" fill="#7fb3c6" opacity=".55"/>${rayo(120, 336, 180, 600, 60, 220, '#f4fbff', 0.28)}`)}
    ${capa(2, `<path d="M180,382 Q196,360 176,340 Q162,324 180,300" fill="none" stroke="#a37a42" stroke-width="5" stroke-linecap="round"/><path d="M180,382 Q164,356 184,336" fill="none" stroke="#c39a5c" stroke-width="2" stroke-linecap="round"/>`)}
    ${capa(3, `<path class="ev-fondo" d="M-60,600 Q90,584 180,596 Q280,608 420,590 L420,720 L-60,720 Z" fill="#d9c08f"/>${piedras}${ent(0.3, ancla)}`)}`;
}

/** Un velo grande, recogido a los dos lados, deja ver una luz y un camino claro que entra: un camino nuevo y vivo; una persona lo recorre (Heb 10:19-22). */
function veloCamino() {
  const p = PALETAS.dia;
  const pliegues = (x0, x1, c) => { let s = ''; for (let x = x0; x <= x1; x += 22) s += `<path d="M${x},242 L${x + 6},560" stroke="${tono(c, 0.8)}" stroke-width="5" opacity=".55"/><path d="M${x + 11},242 L${x + 14},560" stroke="${tono(c, 1.2)}" stroke-width="3" opacity=".5"/>`; return s; };
  return `${cielo(p)}${capa(1, `${halo(180, 400, 240, '#fff3d0', 0.8)}<path d="M138,240 L222,240 L262,566 L98,566 Z" fill="#fff0c4"/><path d="M138,240 L222,240 L212,566 L148,566 Z" fill="#ffffff" opacity=".6"/>`)}
    ${capa(2, `<path d="M-20,240 L150,240 Q126,400 100,566 L-20,566 Z" fill="#7a4aa0"/>${pliegues(-12, 110, '#7a4aa0')}<path d="M380,240 L210,240 Q234,400 260,566 L380,566 Z" fill="#a5463c"/>${pliegues(250, 372, '#a5463c')}<rect x="-20" y="214" width="400" height="28" fill="#8a5a33"/><rect x="-20" y="214" width="400" height="6" fill="#b88a55"/>`)}
    ${capa(3, `<path class="ev-fondo" d="M-60,566 L420,566 L420,720 L-60,720 Z" fill="#e4d2a8"/><path d="M100,566 L260,566 L330,720 L30,720 Z" fill="#f6ead0"/>${ent(0.4, persona({ x: 180, y: 626, s: 1.7, ropa: '#3f5e78', manto: '#e2b33f', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', luz: true }))}`)}`;
}

/** Un arca de madera grande en tierra seca, con su techo, su puerta y su ventana; Noé, su esposa y su hijo cerca: por la fe Noé preparó el arca en que su casa se salvase (Heb 11:7). */
function noeArca() {
  const p = PALETAS.dia;
  const tablas = [0, 1, 2, 3].map((i) => `<path d="M${34 + i * 9},${490 + i * 22} L${326 - i * 9},${490 + i * 22}" stroke="#7a4f2e" stroke-width="2"/>`).join('');
  const verticales = [88, 138, 222, 272].map((x) => `<path d="M${x},392 L${x},482" stroke="#8a5a33" stroke-width="2"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<path d="M16,478 L344,478 Q336,580 250,590 L110,590 Q24,580 16,478 Z" fill="#a8744a"/><path d="M16,478 L344,478" stroke="#c99a5c" stroke-width="7"/>${tablas}<rect x="96" y="392" width="168" height="88" fill="#b98456"/>${verticales}<path d="M84,396 L180,334 L276,396 Z" fill="#8a5a33"/><path d="M84,396 L276,396" stroke="#c99a5c" stroke-width="4"/><rect x="160" y="424" width="40" height="56" rx="3" fill="#3a281c"/><rect x="214" y="412" width="28" height="22" rx="3" fill="#3a281c"/><rect x="118" y="412" width="28" height="22" rx="3" fill="#3a281c"/>`)}
    ${capa(3, `${suelo(590, '#b08758')}${ent(0.3, persona({ x: 52, y: 624, s: 1.55, ropa: '#6b4a33', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#cfc9bb', brazos: 'senala', luz: true }))}${ent(0.6, persona({ x: 112, y: 630, s: 1.4, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}${ent(0.9, persona({ x: 310, y: 628, s: 1.35, ropa: '#3f5e78', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una pista que sube hacia una luz grande en el fondo; una persona corre ligera, sin cargar nada, y a los lados, bajo una gran nube, la rodean sentados muchos testigos (Heb 12:1-2). */
function carreraTestigos() {
  const p = PALETAS.alba;
  const lado = (v) => [[46, 452, 0.7, 3], [26, 500, 0.9, 1], [76, 546, 1.1, 4], [20, 570, 1.3, 2]].map(([x, y, s, k], i) => { const px = v ? 360 - x : x; return ent(0.3 + i * 0.12, persona({ x: px, y, s, ropa: ['#a5503a', '#3f5e78', '#6b6a3a', '#8a4a6a'][(i + (v ? 2 : 0)) % 4], piel: PIEL[(k + (v ? 2 : 0)) % 6], tocado: i % 2 ? 'turbante' : 'velo', tela: '#e8d6b0', barba: i % 2 ? '#2a1c12' : null, postura: 'sentado', brazos: 'abajo', voltea: v })); }).join('');
  return `${cielo(p)}${capa(1, `${nubeGloria(180, 236, 380, '#fbf3e0')}${lomaLuz(440, 24, 0.012, 2, '#c79373', 1.15)}${halo(180, 400, 200, '#fff6dc', 0.85)}${astro(180, 396, 24, '#fffaf0')}${bruma(456, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c69a70')}<path d="M170,440 L190,440 L330,720 L30,720 Z" fill="#e6c690"/>${lado(false)}${lado(true)}`)}
    ${capa(3, `${ent(0.5, persona({ x: 180, y: 626, s: 1.75, ropa: '#3f7a78', piel: PIEL[3], tocado: 'pelo', brazos: 'baja', inclina: 14, luz: true }))}`)}`;
}

export const ARTES_TITO_HEBREOS = { 'creta-isla': cretaIsla, 'hospedador-mesa': hospedadorMesa, 'mayores-jovenes': mayoresJovenes, 'gracia-ensena': graciaEnsena, 'aguardan-cielo': aguardanCielo, 'hijo-resplandor': hijoResplandor, 'trono-gracia': tronoGracia, 'ancla-alma': anclaAlma, 'velo-camino': veloCamino, 'noe-arca': noeArca, 'carrera-testigos': carreraTestigos };
