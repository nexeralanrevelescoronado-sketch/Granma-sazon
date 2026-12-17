// Dibujos de 1 y 2 Samuel para los videos «Antes de leer» (dic 2026): cada uno muestra lo que dice su pasaje.
// Qué muestra cada uno y a qué pasajes corresponde: scripts/datos/escrituras/artes/samuel.json
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, tienda, arbol, casitas, bruma, lomaLuz, oveja, lampara, columna, arca, estandarte, ondas, agua, muralla } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Corona de oro con tres picos y sus piedras. */
function corona(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-22,0 L-26,-30 L-12,-16 L0,-36 L12,-16 L26,-30 L22,0 Z" fill="#e2b33f"/><rect x="-22" y="-4" width="44" height="7" fill="#c8932a"/><circle cx="-12" cy="-1" r="2.2" fill="#b23a3a"/><circle cx="0" cy="-1" r="2.2" fill="#2e5f9e"/><circle cx="12" cy="-1" r="2.2" fill="#3f8f5a"/></g>`;
}
/** Ampolla (frasco) de aceite; `giro` la inclina para derramar. */
function ampolla(x, y, giro = 0, s = 1) {
  return `<g transform="translate(${x},${y}) rotate(${giro}) scale(${s})"><path d="M-7,0 Q-11,13 -5,19 L5,19 Q11,13 7,0 Z" fill="#d9a531"/><path d="M-5,2 Q-8,12 -4,17" stroke="#f0c75e" stroke-width="1.6" fill="none"/><rect x="-3.4" y="-9" width="6.8" height="10" fill="#c98f3c"/><rect x="-4.6" y="-11" width="9.2" height="3" rx="1.2" fill="#8a5a2a"/></g>`;
}
/** Cuerno de aceite: marfil y curvo, con el filo dorado. */
function cuerno(x, y, giro = 0, s = 1) {
  return `<g transform="translate(${x},${y}) rotate(${giro}) scale(${s})"><path d="M-4,-6 Q-10,12 4,24 Q18,32 30,22 Q20,24 12,16 Q4,6 6,-6 Z" fill="#e8d9b4"/><path d="M-4,-6 Q-10,12 4,24" stroke="#b9a478" stroke-width="1.6" fill="none"/><rect x="-6" y="-9" width="14" height="5" rx="1.5" fill="#c8932a"/></g>`;
}
/** Chorrito de aceite dorado de (x1,y1) a (x2,y2). */
function aceite(x1, y1, x2, y2) {
  const mx = f1((x1 + x2) / 2 + (y2 - y1) * 0.12), my = f1((y1 + y2) / 2);
  return `<path d="M${x1},${y1} Q${mx},${my} ${x2},${y2}" stroke="#e3b25a" stroke-width="3.2" fill="none" stroke-linecap="round"/><ellipse cx="${x2}" cy="${y2 + 3}" rx="2.4" ry="3.6" fill="#e3b25a"/>`;
}
const gotaLagrima = (x, y) => `<path d="M${x},${y - 3.6} Q${x + 3},${y + 0.6} ${x},${y + 3} Q${x - 3},${y + 0.6} ${x},${y - 3.6} Z" fill="#bfe3ef"/>`;

// ================================================================== 1 SAMUEL
/** Ana ora en Silo, con el corazón abierto, y el sacerdote Eli la mira desde su asiento (1 Sam 1:9-18). */
function anaOra() {
  const p = PALETAS.adentro;
  const pliegues = [86, 118, 150, 182, 214, 246, 278].map((x) => `<path d="M${x},214 Q${x + 6},380 ${x - 2},540" stroke="#7a4646" stroke-width="3" fill="none"/>`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 400, 240, '#ffcf7a', 0.38)}<rect x="48" y="200" width="264" height="344" fill="#5c3333"/>${pliegues}<rect x="48" y="200" width="264" height="14" fill="#c7a14a"/><path d="M48,214 L312,214" stroke="#e2c46e" stroke-width="2"/>`)}
    ${capa(2, `${suelo(544, '#3a2c22')}<rect x="22" y="196" width="26" height="352" fill="#8a6a3e"/><rect x="312" y="196" width="26" height="352" fill="#8a6a3e"/><rect x="16" y="188" width="38" height="12" fill="#c7a14a"/><rect x="306" y="188" width="38" height="12" fill="#c7a14a"/><path d="M262,214 L262,376" stroke="#c7a14a" stroke-width="2"/>${lampara(262, 400, 1.55)}<rect x="274" y="544" width="56" height="16" fill="#6b4a33"/>${ent(0.3, persona({ x: 302, y: 562, s: 1.2, ropa: '#e8e0cc', piel: PIEL[3], tocado: 'turbante', tela: '#e0d8c4', barba: '#e8e4dc', postura: 'sentado', voltea: true }))}`)}
    ${capa(3, `${suelo(586, '#2a2018')}<ellipse cx="164" cy="606" rx="84" ry="9" fill="#8a4a36"/><ellipse cx="164" cy="606" rx="64" ry="6" fill="#a5603f"/>${ent(0.5, persona({ x: 150, y: 608, s: 2.1, ropa: '#6a4a7a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora', luz: true }))}${gotaLagrima(153, 521)}${gotaLagrima(148, 536)}`)}`;
}

/** Samuel niño, despierto de noche en el santuario, escucha la voz que lo llama (1 Sam 3:1-10). */
function samuelEscucha() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(80, 9, 320)}${astro(70, 212, 18, p.astro)}${rayo(296, 150, 196, 540, 44, 170, '#fff0c8', 0.34)}${ondas(286, 340, 3, -1)}`)}
    ${capa(2, `<rect x="22" y="226" width="28" height="332" fill="#3a3350"/><rect x="310" y="226" width="28" height="332" fill="#3a3350"/><rect x="14" y="214" width="44" height="14" fill="#5a4f72"/><rect x="302" y="214" width="44" height="14" fill="#5a4f72"/>${suelo(556, '#23284a')}${arca(98, 556, 1.55)}<rect x="297" y="482" width="6" height="76" fill="#6b4a33"/>${lampara(300, 480, 1.1)}`)}
    ${capa(3, `${suelo(588, '#181d3c')}<ellipse cx="180" cy="606" rx="70" ry="8" fill="#8a4a36"/><ellipse cx="180" cy="606" rx="52" ry="5.5" fill="#a5603f"/>${ent(0.5, persona({ x: 186, y: 606, s: 1.6, ropa: '#e8dcc0', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'arriba', luz: true }))}`)}`;
}

/** Los ancianos de Israel piden un rey a Samuel, que ya es mayor (1 Sam 8:4-7). */
function puebloPideRey() {
  const p = PALETAS.dia;
  const pensar = `<circle cx="116" cy="352" r="5.4" fill="#fff6dc" opacity=".85"/><circle cx="120" cy="372" r="3.6" fill="#fff6dc" opacity=".85"/><circle cx="123" cy="386" r="2.4" fill="#fff6dc" opacity=".85"/>`;
  return `${cielo(p)}${capa(1, `${astro(296, 232, 24, p.astro)}${lomaLuz(430, 30, 0.011, 2, '#c9b07c', 1.15)}${casitas(184, 410, 5, '#ead7b0', 5)}${bruma(436, 70, '#f6e6c4', 0.5)}${halo(112, 286, 84, '#ffe9a8', 0.6)}${corona(112, 298, 1.7)}${pensar}`)}
    ${capa(2, `${suelo(468, '#c9a874')}${arbol(318, 566, 62, '#6f8a4f', '#5b4130')}`)}
    ${capa(3, `${suelo(572, '#a98355')}${ent(0.3, persona({ x: 52, y: 614, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d4c8', brazos: 'senala' }))}${ent(0.5, persona({ x: 112, y: 618, s: 1.65, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', barba: '#d9d4c8', brazos: 'ofrece' }))}${ent(0.7, persona({ x: 172, y: 614, s: 1.75, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#e8e4dc', brazos: 'senala' }))}${ent(0.9, persona({ x: 268, y: 616, s: 1.95, ropa: '#efe6d0', manto: '#7a5a44', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#e8e4dc', brazos: 'ora', voltea: true }))}`)}`;
}

/** Samuel derrama aceite sobre la cabeza de Saúl, el más alto del pueblo (1 Sam 9:2; 10:1). */
function saulUngido() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(292, 300, 24, p.astro)}${rayo(292, 300, 220, 560, 26, 150, '#fff2cf', 0.22)}${lomaLuz(424, 34, 0.01, 2, p.lejos, 1.15)}${bruma(440, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, p.medio)}${casitas(180, 470, 5, '#d8bf98', 9)}${arbol(44, 548, 54, '#6f7a4a', '#5b4130')}${lomaLuz(540, 12, 0.02, 1, '#b98a60', 1.1)}`)}
    ${capa(3, `${suelo(572, p.cerca)}${ent(0.3, persona({ x: 160, y: 612, s: 1.9, ropa: '#efe6d0', manto: '#7a5a44', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#e8e4dc', brazos: 'arriba' }))}${ent(0.7, persona({ x: 248, y: 614, s: 2.15, ropa: '#8a4a36', manto: '#3f5e78', piel: PIEL[0], tocado: 'pelo', pelo: '#2a1d15', inclina: 7 }))}${ampolla(212, 482, 110, 1.15)}${aceite(224, 488, 248, 494)}`)}`;
}

/** Samuel unge a David, el menor, delante de sus hermanos, con el cuerno de aceite (1 Sam 16:11-13). */
function davidUngidoAceite() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(296, 220, 24, p.astro)}${rayo(184, 150, 184, 520, 60, 150, '#fff5d6', 0.26)}${lomaLuz(414, 32, 0.011, 1, '#c9b07c', 1.15)}${casitas(24, 396, 4, '#ead7b0', 4)}${bruma(430, 70, '#f6e6c4', 0.5)}`)}
    ${capa(2, `${suelo(462, '#c4a06a')}<rect x="206" y="430" width="170" height="140" fill="#d8bf98"/><rect x="206" y="430" width="170" height="10" fill="#b59a74"/><path d="M252,570 L252,500 Q268,482 284,500 L284,570 Z" fill="#3a281c"/>${arbol(48, 552, 50, '#7d8a55', '#5b4130')}${arbol(168, 548, 34, '#7d8a55', '#5b4130')}`)}
    ${capa(3, `${suelo(574, '#9a6f44')}${halo(168, 500, 96, '#fff4d2', 0.5)}${ent(0.3, persona({ x: 98, y: 614, s: 1.95, ropa: '#efe6d0', manto: '#7a5a44', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#e8e4dc', brazos: 'arriba' }))}${cuerno(131, 486, 100, 1.3)}${aceite(148, 492, 166, 510)}${aceite(150, 493, 168, 512)}${ent(0.7, persona({ x: 168, y: 612, s: 1.6, ropa: '#7b5a3c', piel: PIEL[5], tocado: 'pelo', pelo: '#a0522d', inclina: 4 }))}${ent(1.0, persona({ x: 262, y: 610, s: 2.0, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#e8d6b0', barba: '#2a1d15', voltea: true }))}${ent(1.1, persona({ x: 316, y: 616, s: 1.88, ropa: '#a5503a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1d15', voltea: true }))}`)}`;
}

/** David, con su honda, frente al gigante que está lejos, de pie (1 Sam 17:40-50). Sin pelea dibujada. */
function davidHonda() {
  const p = PALETAS.dia;
  const piedras = [[44, 600], [66, 612], [92, 604], [24, 614], [118, 614]].map(([x, y], k) => `<ellipse cx="${x}" cy="${y}" rx="${7 + (k % 2) * 2}" ry="4" fill="#cfc8b8"/><ellipse cx="${x - 1}" cy="${y - 1.4}" rx="${4 + (k % 2)}" ry="1.8" fill="#e8e2d4"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(76, 232, 24, p.astro)}${lomaLuz(420, 40, 0.009, 3, '#cdb083', 1.15)}${persona({ x: 296, y: 472, s: 2.3, ropa: '#6b6b72', manto: '#4a4a52', piel: PIEL[2], tocado: 'turbante', tela: '#8a8a92', barba: '#2a1d15' })}${bruma(452, 70, '#f1dcb4', 0.45)}`)}
    ${capa(2, `${suelo(482, '#c09461')}${lomaLuz(520, 16, 0.02, 2, '#b08652', 1.1)}${agua(560, '#6f9db3', 28)}`)}
    ${capa(3, `${suelo(590, '#9a6f44')}${piedras}<path d="M300,606 Q312,540 318,520" stroke="#5b3d26" stroke-width="3.4" fill="none" stroke-linecap="round"/>${ent(0.4, persona({ x: 176, y: 612, s: 2.05, ropa: '#7b5a3c', manto: '#d8c7a1', piel: PIEL[5], tocado: 'pelo', pelo: '#a0522d', brazos: 'senala' }))}<ellipse cx="160" cy="556" rx="9" ry="7" fill="#8a6a3e"/><circle class="luz" cx="226" cy="486" r="28" fill="none" stroke="#8a6a3e" stroke-width="1.8" stroke-dasharray="5 4"/><path d="M222,496 L224,514" stroke="#8a6a3e" stroke-width="1.8"/><circle cx="252" cy="482" r="4.6" fill="#cfc8b8"/>`)}`;
}

/** Jonatán y David se abrazan: una amistad que se promete lealtad (1 Sam 18:1-4; 20:41-42). */
function jonatanAbrazo() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(86, 310, 26, p.astro)}${lomaLuz(430, 34, 0.01, 1, p.lejos, 1.2)}${bruma(446, 90, '#f0b88a', 0.45)}`)}
    ${capa(2, `${lomaLuz(500, 40, 0.008, 3, p.medio, 1.2)}${arbol(300, 560, 58, '#6b6a3a', '#4a3226')}${arbol(40, 566, 44, '#6b6a3a', '#4a3226')}`)}
    ${capa(3, `${suelo(580, p.cerca)}${halo(180, 520, 120, '#ffd9a0', 0.45)}${ent(0.3, persona({ x: 142, y: 612, s: 2.0, ropa: '#6a3a8a', manto: '#e2b33f', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', brazos: 'abrazo' }))}${ent(0.6, persona({ x: 222, y: 612, s: 1.9, ropa: '#7b5a3c', manto: '#d8c7a1', piel: PIEL[5], tocado: 'pelo', pelo: '#a0522d', brazos: 'abrazo', voltea: true }))}`)}`;
}

/** David, en la cueva, tiene en la mano la orilla del manto de Saúl y no le hace daño (1 Sam 24:4-7). */
function davidCuevaManto() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(292, 230, 24, p.astro)}${lomaLuz(400, 36, 0.01, 2, '#c9a878', 1.15)}${bruma(420, 70, '#f1dcb4', 0.5)}`)}
    ${capa(2, `<path d="M-60,640 L-60,380 Q30,300 120,330 Q180,280 250,320 Q340,300 420,370 L420,640 Z" fill="#6b5546"/><path d="M-60,380 Q30,300 120,330 Q180,280 250,320 Q340,300 420,370" fill="none" stroke="#8a7260" stroke-width="3"/><path d="M60,600 L60,470 Q70,380 180,372 Q290,380 300,470 L300,600 Z" fill="#150f0b"/><path d="M60,470 Q70,380 180,372 Q290,380 300,470" fill="none" stroke="#3a2c22" stroke-width="5"/>${rayo(330, 210, 190, 590, 40, 130, '#fff0c8', 0.28)}${ent(0.3, persona({ x: 206, y: 566, s: 1.6, ropa: '#b2543c', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', postura: 'sentado', voltea: true }))}`)}
    ${capa(3, `${suelo(598, '#7a5a3a')}${ent(0.6, persona({ x: 96, y: 614, s: 2.0, ropa: '#7b5a3c', manto: '#d8c7a1', piel: PIEL[5], tocado: 'pelo', pelo: '#a0522d', brazos: 'ofrece', inclina: 6 }))}<path d="M144,540 L172,545 L167,580 L139,573 Z" fill="#b2543c"/><path d="M144,540 L172,545" stroke="#e2b33f" stroke-width="3"/>`)}`;
}

// ================================================================== 2 SAMUEL
/** Todas las tribus vienen a David en Hebrón y lo ungen rey sobre Israel (2 Sam 5:1-5). */
function davidReyHebron() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(80, 236, 26, p.astro)}${lomaLuz(414, 36, 0.01, 4, '#c9b07c', 1.15)}${casitas(214, 396, 5, '#ead7b0', 8)}${bruma(430, 70, '#f6e6c4', 0.5)}${estandarte(40, 470, 84, '#3f5e78')}${estandarte(320, 470, 84, '#a5503a')}`)}
    ${capa(2, `${suelo(466, '#c9a874')}${lomaLuz(530, 14, 0.02, 2, '#b99660', 1.1)}`)}
    ${capa(3, `${suelo(572, '#a98355')}${halo(180, 500, 120, '#fff4d2', 0.5)}${ent(0.3, persona({ x: 58, y: 616, s: 1.7, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d4c8', brazos: 'arriba' }))}${ent(0.5, persona({ x: 118, y: 612, s: 1.85, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#e8d6b0', barba: '#e8e4dc', brazos: 'ofrece' }))}${ent(0.9, persona({ x: 180, y: 614, s: 2.15, ropa: '#8a2f3a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', pelo: '#a0522d', brazos: 'abajo', luz: true }))}${ent(0.7, persona({ x: 246, y: 612, s: 1.85, ropa: '#a5503a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d4c8', brazos: 'ofrece', voltea: true }))}${ent(0.5, persona({ x: 306, y: 616, s: 1.7, ropa: '#5a6a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e8d6b0', barba: '#e8e4dc', brazos: 'arriba', voltea: true }))}`)}`;
}

/** David salta de alegría delante del arca, que llevan a Jerusalén entre trompetas (2 Sam 6:12-15). */
function arcaBaileDavid() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 226, 24, p.astro)}${lomaLuz(414, 30, 0.011, 2, '#cdb083', 1.15)}${muralla(24, 440, 190, 46, '#d9c19a', true)}${bruma(446, 70, '#f6e6c4', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c4a06a')}${lomaLuz(540, 12, 0.02, 1, '#b08652', 1.1)}`)}
    ${capa(3, `${suelo(580, '#a07a4c')}<g class="marcha" style="--dx:8px"><rect x="98" y="548" width="176" height="4" fill="#6a4a2c"/>${ent(0.3, arca(186, 546, 1.75))}${ent(0.4, persona({ x: 112, y: 614, s: 1.42, ropa: '#efe6d0', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1d15', brazos: 'carga' }))}${ent(0.5, persona({ x: 262, y: 616, s: 1.42, ropa: '#efe6d0', piel: PIEL[0], tocado: 'turbante', tela: '#e8d6b0', barba: '#2a1d15', brazos: 'carga', voltea: true }))}</g>${ent(0.7, persona({ x: 52, y: 616, s: 1.95, ropa: '#efe6d0', manto: '#6a3a8a', piel: PIEL[3], tocado: 'pelo', pelo: '#a0522d', brazos: 'arriba', inclina: -9 }))}${ent(1.0, persona({ x: 322, y: 614, s: 1.55, ropa: '#a5503a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', objeto: 'shofar', voltea: true }))}${ondas(300, 540, 3, -1)}${[[40, 478, '#e2574c'], [78, 452, '#3f8f5a'], [130, 470, '#2e5f9e'], [330, 480, '#e2b33f']].map(([x, y, c], k) => `<rect class="brillo" style="--d:${k * 0.4}s" x="${x}" y="${y}" width="7" height="12" rx="2" fill="${c}"/>`).join('')}`)}`;
}

/** David, en su casa de cedro, mira la tienda del arca; Dios le promete una casa y un trono para siempre (2 Sam 7:1-16). */
function promesaCasaDavid() {
  const p = PALETAS.noche;
  const colum = [28, 86, 144].map((x) => columna(x, 552, 24, 150, '#d9c19a', '#8a2f3a')).join('');
  return `${cielo(p)}${capa(1, `${estrellas(90, 31, 300)}${halo(180, 262, 130, '#ffe9a8', 0.6)}${rayo(180, 120, 150, 560, 36, 170, '#fff0c8', 0.28)}${corona(180, 284, 2.1)}`)}
    ${capa(2, `${suelo(552, '#232a52')}<rect x="-8" y="372" width="190" height="180" fill="#7a5a44"/><rect x="-8" y="372" width="190" height="14" fill="#a5855e"/>${colum}${tienda(304, 556, 120, 96, '#6b4a33', true)}${arca(304, 566, 0.9)}`)}
    ${capa(3, `${suelo(590, '#181d3c')}${ent(0.4, persona({ x: 142, y: 612, s: 1.82, ropa: '#8a2f3a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', pelo: '#a0522d', brazos: 'senala' }))}${ent(0.8, persona({ x: 234, y: 614, s: 1.75, ropa: '#efe6d0', manto: '#4a3a6a', piel: PIEL[1], tocado: 'turbante', tela: '#e8d6b0', barba: '#d9d4c8', voltea: true, brazos: 'ofrece' }))}`)}`;
}

/** David, solo en el terrado de su casa al caer la tarde: miró lo que no debía (2 Sam 11:1-4). */
function davidTerradoTarde() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(262, 252, 22, '#ffe1a3')}${lomaLuz(404, 34, 0.01, 2, p.lejos, 1.2)}${casitas(10, 400, 8, '#9a6a6a', 6)}${bruma(430, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(448, '#5b3442')}${casitas(0, 470, 9, '#a07878', 14)}${casitas(10, 500, 8, '#8a6068', 3)}<rect x="248" y="452" width="86" height="70" fill="#b58a82"/><rect x="262" y="468" width="22" height="26" fill="#ffd58a"/>${halo(273, 482, 60, '#ffcf7a', 0.55)}<rect x="300" y="470" width="20" height="52" fill="#3a2430"/>`)}
    ${capa(3, `<rect x="-20" y="560" width="400" height="90" fill="#6b4a37"/><rect x="-20" y="560" width="400" height="10" fill="#8a6a4e"/>${[0, 60, 120, 180, 240, 300].map((x) => `<rect x="${x - 4}" y="574" width="52" height="22" fill="none" stroke="#4a3226" stroke-width="2"/><rect x="${x + 26}" y="598" width="52" height="22" fill="none" stroke="#4a3226" stroke-width="2"/>`).join('')}${ent(0.4, persona({ x: 130, y: 562, s: 2.0, ropa: '#8a2f3a', manto: '#3f2f5a', piel: PIEL[3], tocado: 'corona', pelo: '#a0522d', brazos: 'abajo', inclina: 4 }))}`)}`;
}

/** Natán cuenta a David la historia de la corderita del hombre pobre (2 Sam 12:1-7). */
function natanCorderita() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${halo(180, 360, 220, '#ffcf7a', 0.32)}<rect x="40" y="210" width="280" height="340" fill="#4a3b2f"/><rect x="40" y="210" width="280" height="12" fill="#c7a14a"/>${lampara(180, 330, 1.3)}<path d="M180,222 L180,314" stroke="#c7a14a" stroke-width="2"/>`)}
    ${capa(2, `${suelo(548, '#3a2c22')}${columna(34, 552, 26, 330, '#a58a60', '#8a2f3a')}${columna(326, 552, 26, 330, '#a58a60', '#8a2f3a')}`)}
    ${capa(3, `${suelo(588, '#2a2018')}<rect x="304" y="466" width="46" height="138" fill="#6b3a2c"/><rect x="298" y="456" width="58" height="14" fill="#e2b33f"/><rect x="232" y="574" width="120" height="30" fill="#8a4a36"/><rect x="232" y="570" width="120" height="8" fill="#e2b33f"/>${ent(0.4, persona({ x: 86, y: 612, s: 1.95, ropa: '#efe6d0', manto: '#4a3a6a', piel: PIEL[1], tocado: 'turbante', tela: '#e8d6b0', barba: '#d9d4c8', brazos: 'senala' }))}${ent(0.8, oveja(188, 610, 2.1))}${ent(1.0, persona({ x: 296, y: 576, s: 1.95, ropa: '#8a2f3a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', pelo: '#a0522d', postura: 'sentado', voltea: true, brazos: 'cara' }))}`)}`;
}

/** David, de rodillas al amanecer, reconoce su falta; la corona queda en el suelo y sale el sol (2 Sam 12:13; Sal 51). */
function davidPerdonAlba() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 420, 38, p.astro)}${rayo(180, 420, 180, 600, 70, 340, '#fff2cf', 0.3)}${lomaLuz(430, 24, 0.012, 1, p.lejos, 1.2)}${casitas(8, 424, 6, '#c9a08a', 8)}${casitas(222, 426, 6, '#c9a08a', 5)}${bruma(446, 80, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(480, p.medio)}<rect x="-20" y="540" width="400" height="12" fill="#a07a58"/>`)}
    ${capa(3, `<rect x="-20" y="552" width="400" height="100" fill="#ad8563"/><rect x="-20" y="552" width="400" height="8" fill="#c8a07a"/>${ent(0.4, persona({ x: 168, y: 612, s: 2.05, ropa: '#8a2f3a', manto: '#3f2f5a', piel: PIEL[3], tocado: 'pelo', pelo: '#a0522d', postura: 'rodillas', brazos: 'ora', inclina: 8, luz: true }))}${gotaLagrima(184, 524)}${corona(272, 604, 1.3)}`)}`;
}

/** David sube llorando el monte de los Olivos, con la cabeza cubierta, y su gente tras él (2 Sam 15:13-30). */
function davidSubeOlivos() {
  const p = PALETAS.tarde;
  const arboles = [[36, 540, 46], [318, 500, 36], [262, 436, 26]].map(([x, y, r]) => arbol(x, y, r, '#7d8a55', '#4a3226')).join('');
  return `${cielo(p)}${capa(1, `${astro(76, 270, 22, p.astro)}${lomaLuz(400, 30, 0.01, 2, p.lejos, 1.2)}${muralla(188, 420, 120, 34, '#b98a7a', true)}${bruma(434, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${lomaLuz(480, 40, 0.008, 1, p.medio, 1.2)}<path d="M20,640 Q120,560 200,520 Q270,490 330,452" stroke="#b27a62" stroke-width="30" fill="none" stroke-linecap="round" opacity=".55"/>${arboles}`)}
    ${capa(3, `${suelo(604, p.cerca)}<g class="marcha" style="--dx:10px">${ent(0.8, persona({ x: 74, y: 616, s: 1.4, ropa: '#4a5a7a', piel: PIEL[4], tocado: 'velo', tela: '#6b5a4a', brazos: 'cara' }))}${ent(0.6, persona({ x: 126, y: 612, s: 1.55, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#6b5a4a', barba: '#2a1d15', brazos: 'cara' }))}${ent(0.3, persona({ x: 214, y: 610, s: 2.0, ropa: '#8a2f3a', manto: '#3f2f5a', piel: PIEL[3], tocado: 'velo', tela: '#6b5a4a', brazos: 'cara', inclina: 7 }))}</g>${gotaLagrima(232, 520)}`)}`;
}

export const ARTES_SAMUEL = {
  'ana-ora': anaOra,
  'samuel-escucha': samuelEscucha,
  'pueblo-pide-rey': puebloPideRey,
  'saul-ungido': saulUngido,
  'david-ungido-aceite': davidUngidoAceite,
  'david-honda': davidHonda,
  'jonatan-abrazo': jonatanAbrazo,
  'david-cueva-manto': davidCuevaManto,
  'david-rey-hebron': davidReyHebron,
  'arca-baile-david': arcaBaileDavid,
  'promesa-casa-david': promesaCasaDavid,
  'david-terrado-tarde': davidTerradoTarde,
  'natan-corderita': natanCorderita,
  'david-perdon-alba': davidPerdonAlba,
  'david-sube-olivos': davidSubeOlivos,
};
