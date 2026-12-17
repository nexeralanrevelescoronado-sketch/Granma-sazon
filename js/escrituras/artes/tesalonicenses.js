// Dibujos de 1 y 2 Tesalonicenses para los videos «Antes de leer» (dic 2026): cada uno muestra lo que cuenta la propia carta
// de quien escribe y de quienes la reciben. Qué muestra cada uno y a qué pasajes corresponde:
// scripts/datos/escrituras/artes/tesalonicenses.json
import { PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, casitas, lampara, rollo, bruma, lomaLuz, ondas } from '../trazos.js';

/** Pared clara de casa con su puerta de arco encendida, detrás de la gente. */
function paredCasa(x, y, w, h, color = '#e8d6b0') {
  const cx = x + w * 0.62;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/><rect x="${x}" y="${y}" width="${w}" height="12" fill="${tono(color, 0.88)}"/><path d="M${cx - 30},${y + h} L${cx - 30},${y + h - 90} Q${cx},${y + h - 130} ${cx + 30},${y + h - 90} L${cx + 30},${y + h} Z" fill="#6b4a33"/><path d="M${cx - 21},${y + h} L${cx - 21},${y + h - 88} Q${cx},${y + h - 114} ${cx + 21},${y + h - 88} L${cx + 21},${y + h} Z" fill="#ffd58a"/>${halo(cx, y + h - 40, 80, '#ffe3a0', 0.4)}`;
}

/** Mesa baja de madera: tablero y patas. */
function mesaBaja(x, y, w, color = '#a9794f') {
  return `<rect x="${x}" y="${y}" width="${w}" height="10" fill="${color}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${tono(color, 1.2)}"/><rect x="${x + 8}" y="${y + 10}" width="7" height="${22}" fill="${tono(color, 0.8)}"/><rect x="${x + w - 15}" y="${y + 10}" width="7" height="22" fill="${tono(color, 0.8)}"/>`;
}

/** Un pan redondo con su corte. */
function pan(x, y, r = 11) {
  return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.55}" fill="#c98f4c"/><path d="M${x - r * 0.5},${y - r * 0.1} Q${x},${y - r * 0.45} ${x + r * 0.5},${y - r * 0.1}" stroke="#e8b878" stroke-width="1.6" fill="none"/>`;
}

/** Figura de barro pequeña sobre su base, sin rostro (1 Ts 1:9). */
function piedraLabrada(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-15" y="-8" width="30" height="8" fill="#8f7a5e"/><path d="M-11,-8 L-7,-30 L7,-30 L11,-8 Z" fill="#b08f66"/><circle cx="0" cy="-38" r="8" fill="#b08f66"/><path d="M5,-30 L11,-8 L6,-8 Z" fill="#94754f"/></g>`;
}

/** Camino de tierra: un trapecio que se angosta hacia el fondo (lejos) y se ensancha al frente (cerca). */
function camino(xl, yl, wl, xc, yc, wc) {
  const t = () => `M${xl - wl / 2},${yl} L${xl + wl / 2},${yl} L${xc + wc / 2},${yc} L${xc - wc / 2},${yc} Z`;
  const borde = 4;
  return `<path d="M${xl - wl / 2 - borde},${yl} L${xl + wl / 2 + borde},${yl} L${xc + wc / 2 + borde},${yc} L${xc - wc / 2 - borde},${yc} Z" fill="#b9895f"/><path d="${t()}" fill="#e2c79a"/>`;
}

// ------------------------------------------------------------------ 1 Tesalonicenses
/** Pablo, Silvano y Timoteo escriben a la iglesia, y la carta se lee a todos los hermanos (1 Ts 1:1; 5:26-27). */
function cartaLeida() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${lomaLuz(430, 28, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${paredCasa(-20, 350, 400, 160)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 52, y: 606, s: 1.5, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', postura: 'sentado', brazos: 'abajo' }))}${ent(0.5, persona({ x: 112, y: 612, s: 1.45, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo' }))}${ent(0.7, persona({ x: 168, y: 608, s: 1.5, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', postura: 'sentado', brazos: 'abajo' }))}${ent(0.9, persona({ x: 214, y: 614, s: 1.05, ropa: '#e0b04f', piel: PIEL[4], tocado: 'pelo', postura: 'sentado', brazos: 'abajo' }))}${ent(1.1, persona({ x: 300, y: 612, s: 1.9, ropa: '#f1ead6', manto: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', voltea: true, luz: true }))}`)}`;
}

/** De ellos sonó la palabra del Señor: la gente habla y la voz llega a los pueblos lejanos (1 Ts 1:8). */
function palabraResuena() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 250, 24, p.astro)}${lomaLuz(420, 30, 0.011, 1, '#c79373', 1.15)}${casitas(10, 410, 4, '#ead7b0', 5)}${casitas(250, 412, 4, '#e6d0a6', 9)}${bruma(436, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c69a70')}${camino(70, 484, 10, 150, 700, 70)}${camino(290, 486, 10, 210, 700, 70)}${casitas(30, 474, 3, '#dcc49c', 12)}${casitas(262, 476, 3, '#dcc49c', 14)}`)}
    ${capa(3, `${ondas(206, 512, 3, 1, '#fff4d0')}${ondas(154, 512, 3, -1, '#fff4d0')}${ent(0.3, persona({ x: 62, y: 622, s: 1.45, ropa: '#3f5e78', piel: PIEL[2], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}${ent(0.5, persona({ x: 300, y: 624, s: 1.45, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}${ent(0.7, persona({ x: 180, y: 614, s: 1.9, ropa: '#6b6a3a', manto: '#e2b33f', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', brazos: 'senala', luz: true }))}`)}`;
}

/** Se vuelven de los ídolos al Dios vivo: dos piedras labradas quedan atrás y la gente mira la luz (1 Ts 1:9). */
function dejaIdolos() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(296, 250, 30, p.astro)}${rayo(296, 250, 210, 590, 50, 220, '#fff2cf', 0.4)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c8a272')}${piedraLabrada(46, 546, 1.4)}${piedraLabrada(108, 552, 1.2)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 168, y: 610, s: 1.95, ropa: '#f1ead6', manto: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'arriba', luz: true }))}${ent(0.7, persona({ x: 262, y: 612, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

/** Pablo fue tierno como la que cría a sus hijos y los animó uno por uno como un padre (1 Ts 2:7-8; 2:11-12). */
function cuidaComoMadre() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 1, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${paredCasa(-20, 350, 400, 160, '#ead9b6')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 56, y: 606, s: 1.75, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abrazo', luz: true }))}${ent(0.6, persona({ x: 140, y: 612, s: 1.05, ropa: '#e0b04f', piel: PIEL[4], tocado: 'pelo', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 168, y: 616, s: 1.0, ropa: '#6b8a5a', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', voltea: true }))}${ent(1, persona({ x: 240, y: 614, s: 1.1, ropa: '#3f5e78', piel: PIEL[2], tocado: 'pelo', brazos: 'abajo' }))}${ent(1.1, persona({ x: 308, y: 612, s: 1.85, ropa: '#6b6a3a', manto: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece', voltea: true, luz: true }))}`)}`;
}

/** Trabajar de noche y de día para no ser carga: un hombre cose tela de tienda, con la luna y el sol en el cielo (1 Ts 2:9; Hch 18:3). */
function trabajaNocheDia() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(46, 400, 26, p.astro)}<path d="M306,226 a20,20 0 1,0 0,40 a15,20 0 1,1 0,-40 Z" fill="#f4f1e4"/>${lomaLuz(430, 26, 0.012, 2, '#c79373', 1.15)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c69a70')}`)}
    ${capa(3, `${suelo(568, '#b5855a')}${ent(0.3, persona({ x: 150, y: 608, s: 1.95, ropa: '#6b6a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe', luz: true }))}<path d="M112,586 Q160,570 232,596 L240,614 L108,614 Z" fill="#d8bf8e"/><path d="M130,584 L124,614 M176,578 L172,614 M214,588 L212,614" stroke="#a98a5a" stroke-width="2"/>${lampara(284, 610, 1.4)}`)}`;
}

/** Timoteo vuelve con buenas noticias de su fe y su amor, y Pablo lo recibe (1 Ts 3:6). */
function timoteoLlega() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(70, 300, 24, p.astro)}${lomaLuz(430, 30, 0.01, 2, '#b8736a', 1.2)}${casitas(230, 420, 5, '#dcb99a', 6)}${bruma(446, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(490, '#c28a62')}${camino(290, 494, 12, 190, 660, 120)}`)}
    ${capa(3, `${ent(0.3, persona({ x: 96, y: 612, s: 1.9, ropa: '#f1ead6', manto: '#6b4a33', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'abajo', luz: true }))}<g class="marcha" style="--dx:12px">${ent(0.7, persona({ x: 252, y: 618, s: 1.85, ropa: '#3f5e78', piel: PIEL[5], tocado: 'pelo', brazos: 'ofrece', voltea: true }))}</g>`)}`;
}

/** Consolarse unos a otros: una persona triste, sentada, y dos que la acompañan de cerca (1 Ts 4:13; 4:18). */
function consueloJuntos() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 270, 24, p.astro)}${lomaLuz(430, 30, 0.011, 2, '#c79373', 1.15)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c69a70')}${casitas(20, 490, 3, '#dcc49c', 8)}`)}
    ${capa(3, `${suelo(570, '#b5855a')}${ent(0.3, persona({ x: 168, y: 610, s: 1.75, ropa: '#6b5a8a', piel: PIEL[2], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'cara', inclina: 6 }))}${ent(0.6, persona({ x: 70, y: 612, s: 1.65, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.9, persona({ x: 296, y: 612, s: 1.6, ropa: '#3f5e78', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Hijos de la luz y del día: gente de todas las edades de pie bajo el sol, con los brazos en alto (1 Ts 5:5). */
function hijosLuzDia() {
  const p = PALETAS.dia;
  const gente = [[44, 600, 1.4, '#3f5e78', 'velo', 'arriba', false], [112, 610, 1.7, '#a5503a', 'turbante', 'ofrece', false], [182, 616, 1.95, '#6b6a3a', 'turbante', 'arriba', false], [252, 610, 1.65, '#8a4a36', 'velo', 'arriba', true], [318, 606, 1.15, '#e0b04f', 'pelo', 'arriba', true]];
  return `${cielo(p)}${capa(1, `${astro(180, 220, 36, p.astro)}${rayo(180, 240, 180, 590, 90, 330, '#fff6d8', 0.5)}${lomaLuz(440, 28, 0.012, 3, '#d6b285', 1.15)}${bruma(456, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(504, '#c8a272')}`)}
    ${capa(3, `${suelo(574, '#b08758')}${gente.map(([x, y, s, ropa, tocado, brazos, voltea], k) => ent(0.3 + k * 0.15, persona({ x, y, s, ropa, piel: PIEL[(k + 1) % 6], tocado, tela: '#e8d6b0', barba: tocado === 'turbante' ? '#2a1c12' : null, brazos, voltea, luz: true }))).join('')}`)}`;
}

// ------------------------------------------------------------------ 2 Tesalonicenses
/** Pablo y sus compañeros, de rodillas, oran siempre por ellos, con el pueblo a lo lejos (2 Ts 1:3; 1:11). */
function pabloOraEllos() {
  const p = PALETAS.tarde;
  const hombres = [[66, 606, 1.6, '#f1ead6', '#2a1c12', PIEL[0]], [150, 612, 1.75, '#6b4a33', '#2a1c12', PIEL[2]], [234, 604, 1.5, '#3f5e78', null, PIEL[5]]];
  return `${cielo(p)}${capa(1, `${astro(70, 300, 24, p.astro)}${lomaLuz(430, 30, 0.01, 1, '#a8666a', 1.2)}${casitas(236, 424, 6, '#e0bd9a', 3)}${bruma(446, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(496, '#c28a62')}${halo(180, 540, 140, '#ffd9a0', 0.25)}`)}
    ${capa(3, `${suelo(574, '#a9784f')}${hombres.map(([x, y, s, ropa, barba, piel], k) => ent(0.3 + k * 0.25, persona({ x, y, s, ropa, piel, tocado: k === 2 ? 'pelo' : 'turbante', tela: '#e6d8bd', barba, postura: 'rodillas', brazos: 'ora', luz: true }))).join('')}`)}`;
}

/** Gente inquieta: algunos se llevan las manos a la cabeza y uno tiene una carta en la mano (2 Ts 2:1-2). */
function genteInquieta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${paredCasa(-20, 350, 400, 160, '#e6d2ac')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 62, y: 604, s: 1.7, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'cara', inclina: -6 }))}${ent(0.5, persona({ x: 140, y: 614, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', inclina: 5 }))}${ent(0.7, persona({ x: 308, y: 610, s: 1.55, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', brazos: 'cara', voltea: true, inclina: -5 }))}${ent(0.9, persona({ x: 232, y: 616, s: 1.8, ropa: '#8a4a36', manto: '#6b4a33', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', voltea: true }))}`)}`;
}

/** Estad firmes: cuatro personas de pie, juntas y quietas, y una sostiene el rollo de lo que les enseñaron (2 Ts 2:13-15). */
function firmesRollo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(66, 250, 24, p.astro)}${rayo(180, 120, 180, 580, 60, 240, '#fff2cf', 0.4)}${lomaLuz(430, 30, 0.011, 4, '#c79373', 1.15)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}<path d="M-20,560 Q60,520 180,516 Q300,520 380,560 L380,600 L-20,600 Z" fill="#d3ab7e"/>`)}
    ${capa(3, `${suelo(584, '#b5855a')}${ent(0.3, persona({ x: 60, y: 610, s: 1.55, ropa: '#3f5e78', piel: PIEL[2], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}${ent(0.5, persona({ x: 120, y: 618, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo' }))}${ent(0.8, persona({ x: 196, y: 616, s: 1.95, ropa: '#f1ead6', manto: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}${ent(1, persona({ x: 272, y: 612, s: 1.6, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 322, y: 606, s: 1.4, ropa: '#e0b04f', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Que la palabra del Señor corra: un mensajero camina de prisa por el camino con el rollo, hacia los pueblos (2 Ts 3:1). */
function palabraCamino() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 230, 24, p.astro)}${lomaLuz(400, 34, 0.01, 2, '#d6b285', 1.15)}${casitas(20, 392, 5, '#ead7b0', 4)}${casitas(222, 398, 4, '#e6d0a6', 8)}${bruma(420, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(456, '#c8a272')}${camino(110, 458, 14, 190, 700, 190)}`)}
    ${capa(3, `<g class="marcha" style="--dx:14px">${ent(0.3, persona({ x: 182, y: 612, s: 2.0, ropa: '#3f5e78', manto: '#6b4a33', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}</g>`)}`;
}

/** Trabajar con sosiego y comer su propio pan: tres personas sentadas ante una mesa baja, con un pan cada una (2 Ts 3:11-12). */
function panSosiego() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 260, 24, p.astro)}${lomaLuz(430, 28, 0.011, 1, '#c79373', 1.15)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c69a70')}${casitas(14, 490, 3, '#dcc49c', 10)}`)}
    ${capa(3, `${suelo(570, '#b5855a')}${ent(0.3, persona({ x: 52, y: 588, s: 1.55, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe' }))}${ent(0.5, persona({ x: 144, y: 592, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'escribe' }))}${ent(0.7, persona({ x: 236, y: 588, s: 1.55, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', postura: 'sentado', brazos: 'escribe' }))}${mesaBaja(20, 598, 320)}${pan(76, 594)}${pan(168, 594)}${pan(260, 594)}`)}`;
}

/** Pablo firma la carta de su propia mano: sentado ante una mesa baja, escribe sobre el rollo (2 Ts 3:17). */
function pabloFirma() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${paredCasa(-20, 350, 400, 160, '#e6d2ac')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 112, y: 612, s: 2.0, ropa: '#f1ead6', manto: '#6b4a33', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe', luz: true }))}${mesaBaja(158, 586, 170)}${rollo(240, 582, 100)}`)}`;
}

export const ARTES_TESALONICENSES = {
  'carta-leida': cartaLeida,
  'palabra-resuena': palabraResuena,
  'deja-idolos': dejaIdolos,
  'cuida-como-madre': cuidaComoMadre,
  'trabaja-noche-dia': trabajaNocheDia,
  'timoteo-llega': timoteoLlega,
  'consuelo-juntos': consueloJuntos,
  'hijos-luz-dia': hijosLuzDia,
  'pablo-ora-ellos': pabloOraEllos,
  'gente-inquieta': genteInquieta,
  'firmes-rollo': firmesRollo,
  'palabra-camino': palabraCamino,
  'pan-sosiego': panSosiego,
  'pablo-firma': pabloFirma,
};
