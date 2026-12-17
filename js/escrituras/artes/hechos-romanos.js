// Dibujos de Hechos y Romanos (dic 2026): cada uno muestra la escena de su pasaje (la subida de Jesús, la puerta Hermosa, la luz de Damasco,
// la carta que Tercio escribe, el olivo injertado...). Cada arte dice en scripts/datos/escrituras/artes/hechos-romanos.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, palma, arbol, columna, muralla, casitas, jarra, rollo, agua, bruma, lomaLuz, nubeGloria, rio, juncos } from '../trazos.js';

/** Jesús se eleva y una nube lo recibe; once de sus amigos lo miran con los brazos en alto (Hch 1:8-9). */
function jesusAsciende() {
  const p = PALETAS.alba;
  const amigos = [[52, 600, 1.5, '#8a4a36', 'turbante', 0], [112, 608, 1.4, '#3f5e78', 'velo', 1], [176, 602, 1.6, '#6b6a3a', 'turbante', 2], [240, 610, 1.4, '#a5503a', 'pelo', 3], [300, 600, 1.55, '#7a5a8a', 'velo', 4]];
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(470, 30, 0.012, 2, '#c79373', 1.15)}${bruma(486, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${arbol(330, 540, 30, '#6b7a45', '#4a3226')}${arbol(30, 548, 26, '#657641', '#4a3226')}`)}
    ${capa(3, `${suelo(566, '#b5855a')}${rayo(180, 300, 180, 560, 90, 220, '#fff2cf', 0.35)}${ent(0.3, nubeGloria(180, 400, 190, '#fbf3e0'))}${ent(0.6, persona({ x: 180, y: 392, s: 1.55, ropa: '#f4efe0', manto: '#e2b33f', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'arriba', luz: true }))}${amigos.map(([x, y, s, ropa, tocado, k], i) => ent(0.9 + i * 0.1, persona({ x, y, s, ropa, piel: PIEL[(k + 2) % 6], tocado, tela: '#e2d2b4', barba: tocado === 'turbante' ? '#2a1c12' : null, brazos: k % 2 ? 'senala' : 'arriba', voltea: x > 180 }))).join('')}`)}`;
}

/** Pedro, con Juan, levanta de la mano al hombre sentado a la puerta Hermosa; él salta y alaba a Dios (Hch 3:1-8). */
function cojoSalta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<rect x="-20" y="330" width="400" height="190" fill="#e8d8b4"/><rect x="-20" y="330" width="400" height="14" fill="#cdb88e"/>${columna(66, 560, 26, 230, '#efe2c2', '#7a5a3a')}${columna(294, 560, 26, 230, '#efe2c2', '#7a5a3a')}<path d="M118,560 L118,420 Q180,350 242,420 L242,560 Z" fill="#8a5a33"/><path d="M132,560 L132,426 Q180,372 228,426 L228,560 Z" fill="#f2c453"/><path d="M180,376 L180,560" stroke="#c99a2c" stroke-width="2.4"/>${halo(180, 480, 100, '#ffe3a0', 0.4)}`)}
    ${capa(3, `${suelo(572, '#b08758')}<rect x="38" y="598" width="64" height="9" rx="3" fill="#a5503a"/>${ent(0.3, persona({ x: 74, y: 600, s: 1.7, ropa: '#5f7f8f', piel: PIEL[2], tocado: 'pelo', brazos: 'arriba', luz: true }))}${ent(0.6, persona({ x: 168, y: 610, s: 1.8, ropa: '#f1ead6', manto: '#c9a14a', piel: PIEL[1], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'ofrece', voltea: true }))}${ent(0.9, persona({ x: 262, y: 612, s: 1.7, ropa: '#6b6a3a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una luz del cielo rodea a Saulo en el camino a Damasco; cae de rodillas y los que iban con él se quedan quietos (Hch 9:3-7). */
function luzSaulo() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 120, 260, '#fff7dc', 0.8)}${rayo(180, -40, 180, 570, 70, 260, '#fffbe8', 0.75)}${lomaLuz(440, 26, 0.012, 1, '#d6b285', 1.15)}${casitas(214, 436, 5, '#e8d6b0', 11)}${muralla(250, 440, 100, 30, '#d9c39a')}${bruma(452, 70, '#fff3d0', 0.55)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${palma(332, 530, 100)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 160, y: 606, s: 2.05, ropa: '#8a4a36', manto: '#6b4a33', piel: PIEL[5], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'cara', luz: true }))}${ent(0.7, persona({ x: 286, y: 610, s: 1.5, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'cara', voltea: true }))}${ent(0.9, persona({ x: 332, y: 616, s: 1.35, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Cornelio se inclina ante Pedro en la puerta de su casa y Pedro lo levanta; parientes y amigos esperan dentro (Hch 10:24-26; 10:34-35). */
function pedroCornelio() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<rect x="150" y="340" width="260" height="200" fill="#e8d6b0"/><rect x="150" y="340" width="260" height="12" fill="#cdb88e"/><path d="M214,540 L214,430 Q262,386 310,430 L310,540 Z" fill="#6b4a33"/><path d="M226,540 L226,436 Q262,400 298,436 L298,540 Z" fill="#ffd58a"/>${halo(262, 490, 90, '#ffe3a0', 0.5)}${ent(0.4, persona({ x: 244, y: 540, s: 0.95, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo' }))}${ent(0.6, persona({ x: 282, y: 540, s: 0.95, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 130, y: 604, s: 1.85, ropa: '#f1ead6', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#cfc9bb', brazos: 'ofrece', luz: true, voltea: true }))}${ent(0.6, persona({ x: 52, y: 610, s: 1.7, ropa: '#a5503a', manto: '#6b4a33', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'ora' }))}`)}`;
}

/** Junto al río, a las afueras de la ciudad, Pablo habla a las mujeres reunidas; Lidia escucha, con telas de púrpura a sus pies (Hch 16:13-15). */
function lidiaRio() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(440, 28, 0.012, 1, '#d6b285', 1.15)}${muralla(-10, 450, 150, 36, '#d9c39a')}${casitas(150, 440, 4, '#e4cfa6', 5)}${bruma(458, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#b9b27a')}${juncos(0, 360, 508, 30, 7)}${rio(520, 54, '#5f98b0')}`)}
    ${capa(3, `${suelo(580, '#b4975c')}<path d="M52,622 Q86,602 124,614 Q92,628 52,622 Z" fill="#8a2f6a"/><path d="M60,618 Q86,606 116,614" stroke="#b5528f" stroke-width="2.4" fill="none"/>${ent(0.3, persona({ x: 74, y: 600, s: 1.6, ropa: '#e2d2b4', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 224, y: 604, s: 1.7, ropa: '#8a2f6a', manto: '#b5528f', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'ora', voltea: true }))}${ent(0.9, persona({ x: 318, y: 610, s: 1.5, ropa: '#3f5e78', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Pablo, de pie en la cubierta de un barco en alta mar, anima a los que navegan con él (Hch 27:21-26; 27:44). */
function barcoPablo() {
  const p = PALETAS.alba;
  const olas = [0, 1, 2, 3, 4].map((i) => `<path d="M${-40 + i * 100},${606 + (i % 2) * 10} q25,-14 50,0 t50,0" stroke="#cfe9f2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 300, 24, p.astro)}${bruma(470, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${agua(470, '#6fa0b8', 220)}<path d="M14,480 q30,-8 60,0 t60,0 t60,0 t60,0 t60,0 t60,0" stroke="#cfe9f2" stroke-width="2.4" fill="none" opacity=".7"/>`)}
    ${capa(3, `<rect x="176" y="254" width="9" height="310" fill="#6b4a33"/><path d="M185,262 L318,500 L185,500 Z" fill="#efe3c6"/><path d="M185,262 L318,500" stroke="#d9c79a" stroke-width="2"/><path d="M176,282 L84,500 L176,500 Z" fill="#e6d7b4"/><path d="M26,550 L334,550 Q316,606 262,616 L96,616 Q44,606 26,550 Z" fill="#a8744a"/><path d="M26,550 L334,550" stroke="#c99a5c" stroke-width="6"/><path d="M40,572 L322,572" stroke="#8a5a33" stroke-width="3"/>${olas}${ent(0.3, persona({ x: 216, y: 556, s: 1.7, ropa: '#f1ead6', manto: '#6b4a33', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'senala', luz: true }))}${ent(0.6, persona({ x: 106, y: 556, s: 1.4, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'ofrece' }))}${ent(0.9, persona({ x: 290, y: 556, s: 1.35, ropa: '#a5503a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Pablo, en su casa alquilada en Roma, recibe a todos los que vienen y enseña acerca de Jesús sin que nadie se lo impida (Hch 28:30-31). */
function romaCasa() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 24, 0.012, 3, '#d6b285', 1.15)}${columna(40, 450, 14, 80, '#e8d9b8', '#7a5a3a')}${columna(80, 450, 14, 80, '#e8d9b8', '#7a5a3a')}${casitas(110, 440, 6, '#e4cfa6', 9)}${bruma(458, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<rect x="-20" y="350" width="236" height="190" fill="#e8d6b0"/><rect x="-20" y="350" width="236" height="12" fill="#cdb88e"/><path d="M58,540 L58,440 Q110,396 162,440 L162,540 Z" fill="#6b4a33"/><path d="M70,540 L70,446 Q110,412 150,446 L150,540 Z" fill="#ffd58a"/>${halo(110, 500, 90, '#ffe3a0', 0.5)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 112, y: 608, s: 1.9, ropa: '#f1ead6', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}<g class="marcha" style="--dx:8px">${ent(0.6, persona({ x: 214, y: 612, s: 1.6, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 272, y: 618, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(1, persona({ x: 326, y: 622, s: 1.3, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}</g>`)}`;
}

// ------------------------------------------------------------------ Romanos

/** Pablo dicta la carta y Tercio, sentado ante una mesa baja, la escribe (Ro 1:7; 16:22). */
function cartaTercio() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 220, '#ffe0a0', 0.4)}<rect x="-60" y="-60" width="480" height="640" fill="#d6bd92"/><rect x="-20" y="320" width="400" height="10" fill="#b59a70"/>`)}
    ${capa(2, `${suelo(560, '#9a7a56')}`)}
    ${capa(3, `${suelo(580, '#8a6a48')}<g transform="translate(180,612) scale(1.3) translate(-180,-612)"><rect x="104" y="556" width="116" height="10" fill="#8a5a33"/><path d="M114,566 L110,612 M210,566 L214,612" stroke="#6b4a33" stroke-width="6" stroke-linecap="round"/><rect x="118" y="548" width="88" height="9" fill="#efe1bd"/><path d="M126,552 L196,552" stroke="#b49a6a" stroke-width="1.6"/><rect x="112" y="544" width="9" height="17" rx="4" fill="#8a5a33"/>${ent(0.3, persona({ x: 80, y: 612, s: 1.7, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'sentado', brazos: 'escribe' }))}${ent(0.7, persona({ x: 272, y: 612, s: 1.95, ropa: '#f1ead6', manto: '#8a6a44', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'ofrece', voltea: true, luz: true }))}</g>`)}`;
}

/** Hijos con los brazos en alto, mirando una luz que baja sobre ellos: el Espíritu da testimonio de que son hijos de Dios (Ro 8:14-17). */
function hijosAbba() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 150, 240, '#fff3d9', 0.7)}${rayo(180, -30, 180, 580, 80, 300, '#fff5d6', 0.6)}${lomaLuz(450, 28, 0.012, 2, '#c79373', 1.15)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}${ent(0.3, persona({ x: 76, y: 606, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'pelo', brazos: 'arriba' }))}${ent(0.5, persona({ x: 140, y: 614, s: 1.1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba' }))}${ent(0.7, persona({ x: 200, y: 608, s: 1.7, ropa: '#3f5e78', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba', luz: true }))}${ent(0.9, persona({ x: 262, y: 616, s: 1.2, ropa: '#6b6a3a', piel: PIEL[5], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(1.1, persona({ x: 320, y: 610, s: 1.5, ropa: '#7a5a8a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
}

/** Una persona dentro de un gran corazón de luz; a un lado, una cumbre muy alta y, al otro, un hondo barranco: nada la aparta del amor de Dios (Ro 8:38-39). */
function amorSinLimite() {
  const p = PALETAS.dia;
  const corazon = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -4, 40, '#ffe08a', 0.7)}<path d="M0,10 C-18,-4 -10,-18 0,-8 C10,-18 18,-4 0,10 Z" fill="#f2c14e"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}<path class="ev-fondo" d="M-60,520 L-60,300 L10,230 L70,300 L120,420 L150,520 Z" fill="#a9b0c8"/><path d="M10,230 L70,300 L120,420 L150,520 L100,520 L50,380 Z" fill="#8c93b0"/><path d="M10,230 L-4,262 L24,258 Z" fill="#fbf7ee"/>${nubeGloria(60, 250, 90, '#fbf3e0')}${bruma(480, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(530, '#c8a272')}<path d="M236,530 L236,570 Q250,650 290,700 L420,700 L420,530 Z" fill="#6f5a48"/><path d="M236,530 L262,530 L290,700 L236,570 Z" fill="#8a7058"/>`)}
    ${capa(3, `${suelo(576, '#b08758')}<rect x="-20" y="576" width="256" height="70" fill="#b08758"/>${ent(0.3, corazon(150, 505, 7.2))}${ent(0.6, persona({ x: 150, y: 606, s: 1.8, ropa: '#3f5e78', manto: '#e2b33f', piel: PIEL[3], tocado: 'pelo', brazos: 'arriba', luz: true }))}`)}`;
}

/** Un buen olivo con un injerto: una rama de olivo silvestre atada al tronco, con el hortelano que la sostiene (Ro 11:17-24). */
function olivoInjerto() {
  const p = PALETAS.dia;
  const hojas = (cx, cy, rx, ry, c, n, s) => { let o = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + s, rr = 0.55 + ((i * 7) % 5) / 10; o += `<ellipse cx="${f1(cx + Math.cos(a) * rx * rr)}" cy="${f1(cy + Math.sin(a) * ry * rr)}" rx="9" ry="3.6" transform="rotate(${f1(a * 57 + 30)} ${f1(cx + Math.cos(a) * rx * rr)} ${f1(cy + Math.sin(a) * ry * rr)})" fill="${c}"/>`; } return o; };
  const oliva = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="5.6" fill="#4a5a2c"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(450, 26, 0.012, 1, '#d6b285', 1.15)}${bruma(466, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c8a272')}`)}
    ${capa(3, `${suelo(574, '#b08758')}<path d="M162,590 Q170,500 166,430 Q150,390 120,350 L134,344 Q164,372 182,404 Q192,380 214,350 L228,356 Q198,392 196,430 Q192,500 202,590 Z" fill="#6b5236"/><path d="M182,404 Q192,380 214,350 L228,356 Q198,392 196,430 L200,590 L190,590 Z" fill="#54402a"/>${hojas(120, 336, 54, 36, '#7d9467', 22, 0.3)}${hojas(226, 340, 56, 38, '#7d9467', 22, 1.1)}${hojas(176, 310, 50, 30, '#8aa073', 18, 2)}${oliva(104, 350)}${oliva(142, 322)}${oliva(206, 322)}${oliva(240, 352)}${oliva(174, 296)}<path d="M198,520 Q250,500 286,452" stroke="#a8884a" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M262,486 Q300,440 318,396" stroke="#a8884a" stroke-width="6" fill="none" stroke-linecap="round"/>${hojas(300, 410, 34, 30, '#c9c46a', 12, 0.7)}${oliva(304, 400)}<rect x="188" y="512" width="22" height="9" rx="3" fill="#d9c9a0" transform="rotate(-18 199 516)"/>${ent(0.4, persona({ x: 86, y: 612, s: 1.85, ropa: '#6b6a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'senala', luz: true }))}`)}`;
}

/** Muchos con tareas distintas, abrazados en una fila: un cuerpo con muchos miembros (Ro 12:4-8). */
function muchosMiembros() {
  const p = PALETAS.alba;
  const g = [[54, 604, 1.7, '#a5503a', 'velo', 'rollo', 3], [118, 612, 1.45, '#3f5e78', 'turbante', 'pan', 1], [182, 606, 1.8, '#6b6a3a', 'pelo', '', 4], [246, 612, 1.5, '#7a5a8a', 'velo', 'vasija', 0], [308, 604, 1.65, '#c9a46a', 'turbante', '', 2]];
  return `${cielo(p)}${capa(1, `${halo(180, 360, 230, '#fff3d9', 0.6)}${astro(300, 250, 20, p.astro)}${lomaLuz(450, 28, 0.012, 2, '#c79373', 1.15)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${palma(326, 538, 100)}${palma(30, 546, 84, '#617b43')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}<g transform="translate(180,612) scale(1.15) translate(-180,-612)">${g.map(([x, y, s, ropa, tocado, objeto, k], i) => ent(0.3 + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado, tela: '#e8d6b0', barba: tocado === 'turbante' && k !== 2 ? '#2a1c12' : null, brazos: objeto ? 'ofrece' : 'abrazo', objeto, voltea: x > 190 }))).join('')}</g>`)}`;
}

/** Una persona le ofrece pan y agua a otra que no la quiere bien: dar de comer y de beber (Ro 12:20-21). */
function panAgua() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(440, 26, 0.012, 3, '#d6b285', 1.15)}${casitas(20, 436, 4, '#e4cfa6', 6)}${bruma(458, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}`)}
    ${capa(3, `${suelo(572, '#b08758')}<rect x="140" y="560" width="80" height="48" rx="6" fill="#c9b08a"/><rect x="140" y="560" width="80" height="8" fill="#a8906a"/><ellipse cx="160" cy="556" rx="14" ry="6" fill="#c98f4c"/><ellipse cx="182" cy="555" rx="13" ry="6" fill="#d9a35a"/>${jarra(204, 560, 44, '#b8693f')}${ent(0.3, persona({ x: 76, y: 606, s: 1.85, ropa: '#3f5e78', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece', objeto: 'pan', luz: true }))}${ent(0.7, persona({ x: 290, y: 608, s: 1.8, ropa: '#a5503a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Febe lleva la carta en la mano por el camino y unos hermanos de Roma salen a recibirla (Ro 16:1-2). */
function febeCarta() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(60, 330, 26, p.astro)}${lomaLuz(450, 34, 0.011, 1, '#8c5458', 1.2)}${casitas(214, 438, 6, '#b98a74', 14)}${bruma(470, 70, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(512, '#8a5a48')}${palma(40, 534, 90, '#556b3d')}<path d="M-20,590 Q150,560 380,600" stroke="#c9a38a" stroke-width="30" fill="none" opacity=".4"/>`)}
    ${capa(3, `${suelo(580, '#a8785a')}<g class="marcha" style="--dx:10px">${ent(0.3, persona({ x: 96, y: 612, s: 1.85, ropa: '#3f7a78', manto: '#e2b33f', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', luz: true }))}</g>${ent(0.7, persona({ x: 230, y: 610, s: 1.6, ropa: '#e0c07a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece', voltea: true }))}${ent(0.9, persona({ x: 296, y: 616, s: 1.5, ropa: '#8a4a6a', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true }))}${ent(1.1, persona({ x: 330, y: 626, s: 1.2, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

export const ARTES_HECHOS_ROMANOS = { 'jesus-asciende': jesusAsciende, 'cojo-salta': cojoSalta, 'luz-saulo': luzSaulo, 'pedro-cornelio': pedroCornelio, 'lidia-rio': lidiaRio, 'barco-pablo': barcoPablo, 'roma-casa': romaCasa, 'carta-tercio': cartaTercio, 'hijos-abba': hijosAbba, 'amor-sin-limite': amorSinLimite, 'olivo-injerto': olivoInjerto, 'muchos-miembros': muchosMiembros, 'pan-agua': panAgua, 'febe-recibida': febeCarta };
