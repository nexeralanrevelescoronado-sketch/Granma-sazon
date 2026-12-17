// Dibujos de Marcos y Lucas para los videos «Antes de leer» (dic 2026): cada uno muestra lo que dice su pasaje.
// Qué muestra cada uno y a qué pasajes corresponde: scripts/datos/escrituras/artes/marcos-lucas.json
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, arbol, bruma, lomaLuz, agua, burra, oveja, lampara, rollo, bebe, muralla, casitas } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Barca de pescadores vista de lado: casco, tablones y una cinta oscura en el borde. */
function barca(x, y, s = 1, voltea = false, c = '#a8794a') {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><path d="M-62,-14 L62,-14 Q58,10 36,14 L-36,14 Q-58,10 -62,-14 Z" fill="${c}"/><path d="M-60,-8 L60,-8 M-54,0 L54,0" stroke="${tono(c, 0.78)}" stroke-width="2"/><rect x="-64" y="-17" width="128" height="5" fill="${tono(c, 0.7)}"/></g>`;
}
/** Red de pesca tendida: contorno y malla de rayitas cruzadas. */
function red(x, y, w, h, c = '#7a5a3a') {
  let m = '';
  for (let i = 1; i < 6; i++) m += `<path d="M${f1(x + (w * i) / 6)},${y} L${f1(x + (w * i) / 6 - 6)},${y + h} M${x},${f1(y + (h * i) / 6)} L${x + w},${f1(y + (h * i) / 6)}" stroke="${c}" stroke-width="1.4"/>`;
  return `<path d="M${x},${y} L${x + w},${y} Q${x + w + 8},${y + h * 0.9} ${x + w * 0.5},${y + h} Q${x - 6},${y + h * 0.9} ${x},${y} Z" fill="${c}" opacity=".28"/>${m}<path d="M${x},${y} L${x + w},${y} Q${x + w + 8},${y + h * 0.9} ${x + w * 0.5},${y + h} Q${x - 6},${y + h * 0.9} ${x},${y} Z" fill="none" stroke="${c}" stroke-width="2"/>`;
}
/** Un pez de lado. */
const pez = (x, y, s = 1, c = '#9db4bd') => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-14,0 Q-4,-9 10,-1 L18,-7 L18,7 L10,1 Q-4,9 -14,0 Z" fill="${c}"/><circle cx="-8" cy="-1.5" r="1.4" fill="#2a2a2a"/><path d="M-2,-4 Q2,0 -2,4" stroke="${tono(c, 0.7)}" stroke-width="1.2" fill="none"/></g>`;
/** Pan redondo con su corte. */
const pan = (x, y, s = 1, c = '#cf9a55') => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="12" ry="6.4" fill="${c}"/><path d="M-6,-1 Q0,-4 6,-1" stroke="${tono(c, 1.35)}" stroke-width="1.6" fill="none"/></g>`;
/** Canasta de mimbre con panes asomando. */
function cestaPan(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="24" ry="4" fill="#000" opacity=".16"/>${pan(-8, -16, 1)}${pan(8, -17, 1)}<path d="M-24,-14 Q-22,2 -14,3 L14,3 Q22,2 24,-14 Z" fill="#a37a42"/><path d="M-22,-8 L22,-8 M-20,-2 L20,-2" stroke="#7a5a2a" stroke-width="1.6"/></g>`;
}
/** Estera con una persona acostada, tapada con una cobija (la camilla). */
function camilla(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-34" y="-3" width="68" height="7" fill="#b88b55"/><path d="M-30,-3 Q-4,-14 30,-3 Z" fill="#c9604a"/><circle cx="-26" cy="-8" r="6.4" fill="${PIEL[3]}"/><path d="M-32,-12 Q-26,-18 -20,-12" fill="#2a1d15"/></g>`;
}
/** Cuerda tensa entre dos puntos. */
const cuerda = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x2},${y2}" stroke="#7a5a33" stroke-width="2" stroke-linecap="round"/>`;
/** Ondas largas del mar en calma. */
const calma = (y, c = '#e6f2f4') => `<path d="M10,${y} q30,-5 60,0 M120,${y + 14} q30,-5 60,0 M230,${y + 4} q30,-5 60,0 M60,${y + 30} q30,-5 60,0" stroke="${c}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>`;
/** Rayas de viento que se aflojan (Mr 4:39). */
const viento = (x, y, c = '#eef3f6') => `<path d="M${x},${y} q24,-8 48,0 q10,3 16,-2 M${x + 14},${y + 16} q20,-6 40,0" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>`;
/** Hierba corta en manchas. */
function hierba(cant, semilla, y0, y1, c = '#6f8a3e') {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) { const x = f1(r() * 400 - 20), y = f1(y0 + r() * (y1 - y0)); s += `<path d="M${x},${y} l-2,-7 M${x + 3},${y} l1,-8 M${x + 6},${y} l3,-6" stroke="${c}" stroke-width="1.6" stroke-linecap="round"/>`; }
  return s;
}
/** Manto tendido en el suelo. */
const mantoSuelo = (x, y, c) => `<path d="M${x - 26},${y} Q${x - 8},${y - 12} ${x + 12},${y - 8} Q${x + 30},${y - 4} ${x + 28},${y + 4} Q${x + 6},${y + 12} ${x - 26},${y} Z" fill="${c}"/><path d="M${x - 14},${y - 1} Q${x},${y - 6} ${x + 14},${y - 1}" stroke="${tono(c, 1.35)}" stroke-width="1.6" fill="none"/>`;
/** Pesebre: un cajón de madera con paja y el niño envuelto en pañales. */
function pesebre(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-40,-14 L40,-14 L30,18 L-30,18 Z" fill="#a8794a"/><path d="M-36,-6 L36,-6" stroke="#7a5430" stroke-width="2"/><path d="M-30,-14 Q-10,-22 0,-16 Q14,-24 30,-14 Z" fill="#e0c071"/><path d="M-22,-16 L-30,-4 M22,-16 L30,-4" stroke="#7a5430" stroke-width="2.4"/>${bebe(0, -18, 1.25)}<path d="M-28,18 L-36,36 M28,18 L36,36" stroke="#7a5430" stroke-width="4" stroke-linecap="round"/></g>`;
}
/** Una moneda de plata con brillo (Lc 15:8-9). */
const moneda = (x, y, r) => `${halo(x, y, r * 4, '#fff6c8', 0.75)}<circle cx="${x}" cy="${y}" r="${r}" fill="#d9dde0"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.68)}" fill="none" stroke="#9aa3a8" stroke-width="1.8"/><path d="M${f1(x - r * 0.4)},${f1(y - r * 0.2)} L${f1(x - r * 0.1)},${f1(y - r * 0.5)}" stroke="#ffffff" stroke-width="2" stroke-linecap="round"/>`;
/** Escoba de ramitas (Lc 15:8). */
const escoba = (x, y, giro = 0) => `<g transform="translate(${x},${y}) rotate(${giro})"><path d="M0,-60 L0,-12" stroke="#7a5430" stroke-width="3.4" stroke-linecap="round"/><path d="M-12,0 Q-8,-14 0,-14 Q8,-14 12,0 Z" fill="#c9a24e"/><path d="M-8,0 L-6,-10 M0,0 L0,-12 M8,0 L6,-10" stroke="#8a6a2e" stroke-width="1.4"/></g>`;
/** Olivos a lo lejos, en una hilera. */
const olivosLejos = (y, c) => [40, 110, 270, 330].map((x, i) => arbol(x, y + (i % 2) * 4, 18, c, '#6a5038')).join('');

// ================================================================== MARCOS
/** Jesús, de pie en la orilla, llama a Simón y a Andrés, que echan la red desde su barca (Mr 1:16-18). */
function pescadoresRed() {
  const p = PALETAS.alba;
  const hombres = `${ent(0.5, persona({ x: 212, y: 506, s: 1.25, ropa: '#6b7a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'arriba', inclina: 6 }))}${ent(0.7, persona({ x: 270, y: 508, s: 1.25, ropa: '#a5503a', piel: PIEL[0], tocado: 'turbante', tela: '#efe2c4', barba: '#2a1d15', brazos: 'abajo', voltea: true }))}`;
  return `${cielo(p)}${capa(1, `${astro(290, 262, 24, p.astro)}${rayo(290, 262, 190, 560, 40, 200, '#fff2cf', 0.28)}${lomaLuz(404, 30, 0.012, 2, '#c79373', 1.2)}${bruma(420, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${agua(430, '#6f9db3', 190)}${red(256, 468, 70, 56, '#6b4f2e')}${barca(240, 520, 1.4, false, '#b88b55')}${hombres}`)}
    ${capa(3, `<path d="M-60,586 Q60,560 170,578 Q250,590 420,580 L420,720 L-60,720 Z" fill="#e6d3a2"/>${ent(0.3, persona({ x: 86, y: 616, s: 1.9, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'senala', luz: true }))}${red(150, 600, 66, 30, '#7a5a3a')}`)}`;
}

/** Cuatro amigos abren el techo y bajan a su amigo en la camilla hasta Jesús (Mr 2:3-5). */
function techoCamilla() {
  const p = PALETAS.dia;
  const amigo = (x, ropa, piel, t, ret) => ent(ret, persona({ x, y: 318, s: 1.25, ropa, piel, tocado: t, tela: '#efe2c4', brazos: 'baja', inclina: x < 180 ? 8 : -8, voltea: x > 180 }));
  return `${cielo(p)}${capa(1, `${astro(60, 200, 20, p.astro)}${lomaLuz(300, 26, 0.012, 2, '#d6b285', 1.15)}`)}
    ${capa(2, `<rect x="30" y="318" width="300" height="14" fill="#a98558"/><rect x="30" y="332" width="300" height="258" fill="#d9bf92"/><rect x="170" y="318" width="40" height="14" fill="#e8d3a8"/><rect x="40" y="342" width="280" height="242" fill="#ead9b4"/><rect x="150" y="332" width="80" height="12" fill="#c9a979"/><path d="M150,332 L230,332 L218,356 L162,356 Z" fill="#f4e6c4" opacity=".6"/>${amigo(70, '#6b7a3a', PIEL[2], 'turbante', 0.3)}${amigo(116, '#4f6a8a', PIEL[0], 'pelo', 0.5)}${amigo(244, '#a5503a', PIEL[1], 'turbante', 0.7)}${amigo(290, '#7a5a8a', PIEL[3], 'pelo', 0.9)}${cuerda(112, 340, 164, 428)}${cuerda(130, 344, 172, 432)}${cuerda(250, 340, 206, 428)}${cuerda(232, 344, 194, 432)}${ent(1, camilla(184, 440, 1.2))}`)}
    ${capa(3, `<rect x="40" y="584" width="280" height="14" fill="#b58f5e"/>${ent(0.4, persona({ x: 184, y: 590, s: 1.55, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', luz: true }))}${ent(0.6, persona({ x: 84, y: 590, s: 1.4, ropa: '#8a6a44', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'abajo' }))}${ent(0.8, persona({ x: 290, y: 590, s: 1.4, ropa: '#6b7a3a', piel: PIEL[5], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'abajo', voltea: true }))}`)}`;
}

/** En la barca, Jesús se levanta, el viento se afloja y el mar queda en calma (Mr 4:37-39). */
function tempestadCalma() {
  const p = { cielo: ['#8c9aa8', '#f0e2bc'], lejos: '#a8b3a8', medio: '#8a9a90', cerca: '#5a6a62', astro: '#fff3d0' };
  return `${cielo(p)}${capa(1, `<path d="M-40,170 Q60,140 150,176 Q220,150 260,190 L-40,210 Z" fill="#8a96a4" opacity=".85"/>${astro(290, 300, 26, p.astro)}${rayo(290, 300, 200, 520, 50, 220, '#fff2cf', 0.32)}${viento(30, 250, '#dfe6ec')}${viento(110, 284, '#dfe6ec')}${lomaLuz(420, 26, 0.012, 1, '#9aa89a', 1.15)}${bruma(430, 50, '#e8dcc0', 0.5)}`)}
    ${capa(2, `${agua(440, '#6f9db3', 280)}${calma(470)}${calma(520, '#d4e8ee')}`)}
    ${capa(3, `${barca(180, 560, 2.2, false, '#b88b55')}<path d="M130,545 L130,380" stroke="#6a4a2c" stroke-width="5" stroke-linecap="round"/><path d="M92,430 L182,372" stroke="#6a4a2c" stroke-width="5" stroke-linecap="round"/><path d="M98,424 Q146,414 176,374 L182,384 Q150,430 102,436 Z" fill="#efe2c4" stroke="#b79a6c" stroke-width="1.6"/><path d="M120,420 L124,432 M142,408 L148,420 M160,392 L168,402" stroke="#b79a6c" stroke-width="2" stroke-linecap="round"/>${ent(0.3, persona({ x: 96, y: 536, s: 1.3, ropa: '#6b7a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'sentado', brazos: 'abajo' }))}${ent(0.5, persona({ x: 252, y: 538, s: 1.3, ropa: '#a5503a', piel: PIEL[0], tocado: 'pelo', postura: 'sentado', brazos: 'abajo', voltea: true }))}${ent(0.7, persona({ x: 176, y: 542, s: 1.7, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'senala', luz: true }))}${agua(572, '#5f94ac', 90)}<path d="M20,590 q40,-6 80,0 M240,598 q40,-6 80,0" stroke="#d4e8ee" stroke-width="2.4" fill="none" stroke-linecap="round"/>`)}`;
}

/** Jesús parte los panes; la gente se sienta en grupos sobre la hierba verde (Mr 6:39-43). */
function panesPeces() {
  const p = PALETAS.dia;
  const grupo = (x, y, s, ropas, ret) => ropas.map((r, i) => ent(ret + i * 0.12, persona({ x: x + i * 26 * s, y: y + (i % 2) * 8, s, ropa: r, piel: PIEL[(i + Math.round(x / 40)) % 6], tocado: i % 2 ? 'pelo' : 'turbante', tela: '#efe2c4', postura: 'sentado', brazos: 'abajo', voltea: x > 180 }))).join('');
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(400, 34, 0.011, 2, '#a9b06a', 1.15)}${bruma(420, 60, '#f3e3bf', 0.45)}`)}
    ${capa(2, `<path d="M-60,640 L-60,440 Q80,400 180,420 Q290,400 420,450 L420,640 Z" fill="#9fb35e"/>${hierba(60, 7, 450, 600)}${grupo(24, 470, 0.78, ['#4a6a8a', '#a5503a', '#6b7a3a'], 0.3)}${grupo(236, 474, 0.78, ['#7a5a8a', '#8a6a44', '#4f6a8a'], 0.4)}`)}
    ${capa(3, `${suelo(560, '#94a85a')}${hierba(40, 11, 566, 640)}${grupo(20, 590, 1.05, ['#8a5a7a', '#6b7a3a'], 0.6)}${grupo(262, 600, 1.05, ['#a5503a', '#4a6a8a'], 0.8)}${ent(0.4, persona({ x: 180, y: 566, s: 1.9, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', objeto: 'pan', luz: true }))}<path d="M112,584 L214,584 L206,602 L120,602 Z" fill="#efe2c4"/>${[0, 1, 2, 3, 4].map((i) => pan(126 + i * 17, 590, 0.9)).join('')}${pez(130, 598, 0.8)}${pez(196, 598, 0.8, '#b3c6cc')}${cestaPan(86, 616, 1.15)}${cestaPan(280, 612, 1.1)}`)}`;
}

/** Jesús toma en brazos a los niños que le traen y los bendice (Mr 10:13-16). */
function ninosAbrazo() {
  const p = PALETAS.dia;
  const nino = (x, y, ropa, piel, ret, brazos = 'abajo') => ent(ret, persona({ x, y, s: 0.95, ropa, piel, tocado: 'pelo', brazos }));
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(430, 30, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${arbol(300, 524, 40, '#617547', '#5b4130')}<rect x="20" y="410" width="110" height="80" fill="#e3cfa6"/><rect x="14" y="402" width="122" height="12" fill="#c7ae82"/><rect x="56" y="440" width="34" height="50" fill="#6b4a33"/>`)}
    ${capa(3, `${suelo(572, '#b5855a')}${ent(0.3, persona({ x: 170, y: 604, s: 1.9, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', postura: 'rodillas', brazos: 'abrazo', luz: true }))}${nino(242, 606, '#e0b04f', PIEL[5], 0.5, 'arriba')}${nino(284, 614, '#a5503a', PIEL[2], 0.7)}${nino(70, 616, '#6b7a3a', PIEL[0], 0.9)}${ent(1, persona({ x: 322, y: 604, s: 1.45, ropa: '#7a5a8a', piel: PIEL[3], tocado: 'velo', tela: '#f1ead6', brazos: 'ofrece', voltea: true }))}${ent(1.1, persona({ x: 28, y: 606, s: 1.45, ropa: '#4f6a8a', piel: PIEL[4], tocado: 'velo', tela: '#efe2c4', brazos: 'ofrece' }))}`)}`;
}

/** Bartimeo junto al camino tira su manto, se levanta y va hacia Jesús (Mr 10:49-51). */
function bartimeoCamino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(60, 270, 22, p.astro)}${lomaLuz(420, 30, 0.012, 3, '#c79373', 1.2)}${muralla(260, 410, 130, 70, '#d8c09a')}${casitas(120, 430, 4, '#e2cfa4', 5)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}<path d="M-60,640 L-60,520 Q120,490 250,510 L420,540 L420,640 Z" fill="#ead9b4"/><path d="M-60,520 Q120,490 250,510 L420,540" stroke="#b49a78" stroke-width="3" fill="none"/>${arbol(330, 520, 26, '#617547', '#5b4130')}`)}
    ${capa(3, `${mantoSuelo(120, 604, '#b0503a')}${ent(0.3, persona({ x: 74, y: 604, s: 1.75, ropa: '#8a7a5a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba', inclina: 10 }))}${ent(0.5, persona({ x: 250, y: 600, s: 1.9, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', voltea: true, luz: true }))}${ent(0.8, persona({ x: 304, y: 616, s: 1.35, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 334, y: 600, s: 1.15, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#efe2c4', brazos: 'abajo', voltea: true }))}`)}`;
}

// ================================================================== LUCAS
/** De noche, en el campo, los pastores con su rebaño miran al ángel y su luz (Lc 2:8-11). */
function pastoresCampo() {
  const p = PALETAS.noche;
  const gloria = `${halo(190, 260, 170, '#fff6dc', 0.6)}${rayo(190, 270, 190, 600, 70, 300, '#fff2cf', 0.4)}${ent(0.3, persona({ x: 190, y: 330, s: 2.1, ropa: '#fbf6e6', manto: '#e8e0c8', piel: PIEL[5], tocado: 'pelo', pelo: '#c9b27a', brazos: 'ofrece', luz: true }))}`;
  return `${cielo(p)}${capa(1, `${estrellas(60, 17, 280)}${gloria}${lomaLuz(470, 30, 0.012, 2, '#4a4a80', 1.3)}`)}
    ${capa(2, `${suelo(520, '#8c9a5a')}${hierba(30, 5, 530, 600, '#6f7f3e')}${oveja(146, 562, 1.5)}${oveja(232, 556, 1.3, true)}${oveja(332, 560, 1.4, true, '#e8dcc6')}`)}
    ${capa(3, `${suelo(584, '#7f8f50')}${ent(0.6, persona({ x: 96, y: 624, s: 1.7, ropa: '#8a6a44', manto: '#d9c39a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'arriba', objeto: 'baston' }))}${ent(0.8, persona({ x: 190, y: 628, s: 1.5, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba' }))}${ent(1, persona({ x: 268, y: 622, s: 1.65, ropa: '#a5503a', manto: '#d9c39a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', barba: '#3a2a1e', brazos: 'senala', voltea: true }))}`)}`;
}

/** El niño envuelto en pañales, acostado en el pesebre; María, José y los pastores (Lc 2:12,16). */
function pesebreNino() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `<path d="M-20,250 L180,180 L380,250 L380,270 L-20,270 Z" fill="#8a6a44"/><path d="M-20,270 L380,270" stroke="#6a4a2c" stroke-width="6"/><rect x="10" y="270" width="12" height="320" fill="#7a5a38"/><rect x="338" y="270" width="12" height="320" fill="#7a5a38"/>${halo(180, 500, 200, '#ffd58a', 0.5)}`)}
    ${capa(2, `<rect x="22" y="270" width="316" height="320" fill="#c9a979"/><rect x="22" y="270" width="316" height="320" fill="#e8c88a" opacity=".35"/>${suelo(560, '#b98f5c')}<path d="M40,556 Q70,544 100,556 Q130,548 160,558 M210,556 Q240,546 270,556 Q300,548 330,558" stroke="#e0c071" stroke-width="5" fill="none" stroke-linecap="round"/>`)}
    ${capa(3, `${pesebre(180, 548, 1.5)}${halo(180, 528, 70, '#fff6dc', 0.65)}${ent(0.3, persona({ x: 80, y: 600, s: 1.7, ropa: '#4a6a9a', manto: '#efe2c4', piel: PIEL[3], tocado: 'velo', tela: '#efe2c4', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.5, persona({ x: 292, y: 606, s: 1.7, ropa: '#8a6a44', manto: '#d9c39a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'ofrece', voltea: true }))}${ent(0.8, persona({ x: 140, y: 628, s: 1.35, ropa: '#6b7a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', postura: 'rodillas', brazos: 'ora' }))}${ent(1, persona({ x: 232, y: 630, s: 1.3, ropa: '#a5503a', piel: PIEL[0], tocado: 'pelo', postura: 'rodillas', brazos: 'ora', voltea: true }))}`)}`;
}

/** Jesús de pie en la sinagoga de Nazaret lee el rollo de Isaías; todos lo miran (Lc 4:16-20). */
function rolloNazaret() {
  const p = PALETAS.adentro;
  const oyente = (x, y, ropa, piel, t, ret, v) => ent(ret, persona({ x, y, s: 1.35, ropa, piel, tocado: t, tela: '#e8dcc0', barba: t === 'turbante' ? '#2a1d15' : null, postura: 'sentado', brazos: 'abajo', voltea: v }));
  return `${cielo(p)}${capa(1, `<rect x="-20" y="170" width="400" height="430" fill="#cdae82"/><path d="M40,170 L40,330 Q40,290 80,290 Q120,290 120,330 L120,170 Z M240,170 L240,330 Q240,290 280,290 Q320,290 320,330 L320,170 Z" fill="#e6d2a8"/><rect x="140" y="200" width="80" height="120" fill="#fff4cf" opacity=".8"/>${rayo(180, 200, 180, 560, 80, 260, '#fff2cf', 0.4)}`)}
    ${capa(2, `${suelo(520, '#b98f5c')}<rect x="132" y="470" width="96" height="60" fill="#a98558"/><rect x="124" y="462" width="112" height="12" fill="#c7a47a"/>${rollo(180, 454, 70)}`)}
    ${capa(3, `${suelo(580, '#a98558')}${ent(0.3, persona({ x: 180, y: 540, s: 1.95, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'abajo', luz: true }))}${oyente(48, 606, '#6b7a3a', PIEL[2], 'turbante', 0.5, false)}${oyente(112, 622, '#a5503a', PIEL[4], 'velo', 0.7, false)}${oyente(310, 606, '#4f6a8a', PIEL[0], 'turbante', 0.8, true)}${oyente(250, 624, '#7a5a8a', PIEL[3], 'pelo', 0.9, true)}`)}`;
}

/** Un samaritano cuida a un hombre lastimado: aceite y vino, una venda; su burro espera junto al camino (Lc 10:33-34). */
function samaritanoPosada() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(420, 34, 0.011, 2, '#d6b285', 1.15)}<rect x="256" y="380" width="96" height="62" fill="#e6d2a8"/><rect x="250" y="372" width="108" height="10" fill="#c7ae82"/><path d="M290,442 L290,408 Q304,396 318,408 L318,442 Z" fill="#7a5a38"/>${bruma(446, 60, '#f3e3bf', 0.45)}`)}
    ${capa(2, `${suelo(472, '#c8a272')}<path d="M-60,640 L-60,530 Q140,500 300,520 L420,540 L420,640 Z" fill="#ead9b4"/><path d="M-60,530 Q140,500 300,520 L420,540" stroke="#b49a78" stroke-width="3" fill="none"/>${burra(290, 566, 1.5, true)}<rect x="270" y="540" width="26" height="18" fill="#b0503a"/>`)}
    ${capa(3, `${ent(0.3, persona({ x: 94, y: 612, s: 1.7, ropa: '#8a6a44', piel: PIEL[3], tocado: 'turbante', tela: '#efe2c4', barba: '#2a1d15', postura: 'sentado', brazos: 'abajo' }))}<path d="M70,560 Q86,552 102,560" stroke="#fbf7ee" stroke-width="5" fill="none" stroke-linecap="round"/>${ent(0.6, persona({ x: 190, y: 612, s: 1.9, ropa: '#4f7a8a', manto: '#e8d6b0', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', postura: 'rodillas', brazos: 'ofrece', objeto: 'jarra', voltea: true }))}`)}`;
}

/** El pastor carga sobre los hombros la oveja que halló; a lo lejos, las otras; los amigos se alegran (Lc 15:4-6). */
function ovejaHombros() {
  const p = PALETAS.alba;
  const lejos = [[40, 440], [74, 452], [110, 438], [150, 450], [214, 442], [262, 452], [310, 440], [342, 450]].map(([x, y], i) => oveja(x, y, 0.8, i % 2 === 0)).join('');
  return `${cielo(p)}${capa(1, `${astro(290, 262, 24, p.astro)}${lomaLuz(430, 34, 0.011, 1, '#c79373', 1.2)}${bruma(450, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(456, '#a9b06a')}${lomaLuz(500, 14, 0.02, 2, '#98a35c', 1.15)}${lejos}`)}
    ${capa(3, `${suelo(570, '#8e9a52')}${hierba(40, 13, 576, 640, '#6f7f3e')}${ent(0.3, persona({ x: 146, y: 610, s: 2, ropa: '#8a6a44', manto: '#d9c39a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'arriba', objeto: 'baston', luz: true }))}${ent(0.3, oveja(146, 556, 2.1))}${ent(0.8, persona({ x: 282, y: 606, s: 1.5, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba', voltea: true }))}${ent(1, persona({ x: 328, y: 616, s: 1.4, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#efe2c4', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Una mujer con su lámpara y su escoba busca por la casa y halla la moneda que brilla (Lc 15:8-9). */
function monedaLampara() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `<rect x="-20" y="200" width="400" height="400" fill="#cfb088"/><path d="M270,200 L270,420 Q270,380 300,380 Q330,380 330,420 L330,200 Z" fill="#fff0c8" opacity=".85"/>${halo(180, 520, 190, '#ffd58a', 0.45)}`)}
    ${capa(2, `${suelo(520, '#b98f5c')}<path d="M-20,520 L380,520" stroke="#8a6a44" stroke-width="4"/>${jarraRincon()}`)}
    ${capa(3, `${suelo(584, '#a98558')}${moneda(150, 602, 16)}${escoba(36, 618, -12)}${ent(0.3, persona({ x: 238, y: 618, s: 1.85, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#f1ead6', postura: 'rodillas', brazos: 'baja', inclina: 10, voltea: true }))}${lampara(84, 616, 1.5)}${ent(0.8, persona({ x: 316, y: 540, s: 1.3, ropa: '#4f6a8a', piel: PIEL[4], tocado: 'velo', tela: '#efe2c4', brazos: 'arriba', voltea: true }))}`)}`;
}
/** Una vasija grande de barro en el rincón de la casa. */
function jarraRincon() {
  return `<path d="M40,520 Q22,486 40,452 L74,452 Q92,486 74,520 Z" fill="#b8693f"/><rect x="46" y="444" width="22" height="10" fill="#9a5530"/>`;
}

/** El padre corre al encuentro de su hijo, que vuelve a casa por el camino; sus brazos abiertos (Lc 15:20). */
function padreCorre() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(300, 270, 28, p.astro)}${lomaLuz(430, 32, 0.011, 1, '#8c5458', 1.25)}<rect x="24" y="352" width="104" height="74" fill="#e6d2a8"/><rect x="18" y="344" width="116" height="10" fill="#c7ae82"/><path d="M60,426 L60,388 Q76,374 92,388 L92,426 Z" fill="#7a5a38"/>${olivosLejos(440, '#6b7d4a')}${bruma(446, 60, '#f0c28a', 0.5)}`)}
    ${capa(2, `${suelo(472, '#a98a62')}<path d="M-60,640 L-60,520 Q100,490 170,500 Q260,490 420,530 L420,640 Z" fill="#e2c9a0"/><path d="M-60,520 Q100,490 170,500 Q260,490 420,530" stroke="#b49a78" stroke-width="3" fill="none"/>`)}
    ${capa(3, `${ent(0.3, `<g class="marcha" style="--dx:12px">${persona({ x: 140, y: 606, s: 1.95, ropa: '#4f7a8a', manto: '#e8d6b0', piel: PIEL[0], tocado: 'turbante', tela: '#e8dcc0', barba: '#d8d2c4', brazos: 'arriba', inclina: -8 })}</g>`)}${ent(0.6, persona({ x: 244, y: 610, s: 1.75, ropa: '#9a8a6a', piel: PIEL[3], tocado: 'pelo', brazos: 'baja', inclina: 8, voltea: true }))}`)}`;
}

/** Zaqueo, el hombre pequeño, sube a un sicómoro para ver pasar a Jesús, que lo mira desde abajo (Lc 19:3-5). */
function zaqueoSicomoro() {
  const p = PALETAS.dia;
  const copa = '#5f7a3e';
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(420, 30, 0.012, 2, '#d6b285', 1.15)}${muralla(280, 410, 120, 70, '#d8c09a')}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}<path d="M78,560 Q70,470 92,420 Q84,396 56,380 M92,420 Q126,400 156,372 M86,470 Q60,452 36,456" stroke="#6a4a30" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M70,572 L96,572 Q100,520 94,470 L78,470 Q70,520 70,572 Z" fill="#6a4a30"/><circle cx="52" cy="344" r="44" fill="${tono(copa, 0.85)}"/><circle cx="116" cy="326" r="52" fill="${copa}"/><circle cx="170" cy="362" r="40" fill="${tono(copa, 1.15)}"/><circle cx="84" cy="378" r="40" fill="${tono(copa, 0.95)}"/>${ent(0.4, persona({ x: 112, y: 396, s: 1.3, ropa: '#7a4a8a', manto: '#d9b04f', piel: PIEL[3], tocado: 'turbante', tela: '#efe2c4', postura: 'sentado', brazos: 'abajo' }))}`)}
    ${capa(3, `${suelo(584, '#b5855a')}${ent(0.3, persona({ x: 224, y: 612, s: 1.95, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'senala', voltea: true, luz: true }))}${ent(0.6, persona({ x: 306, y: 620, s: 1.5, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 342, y: 604, s: 1.3, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#efe2c4', brazos: 'abajo', voltea: true }))}`)}`;
}

/** En la casa, de noche, Jesús parte el pan y los dos caminantes lo reconocen; por la ventana, el camino (Lc 24:28-31). */
function emausPan() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `<rect x="-20" y="170" width="400" height="430" fill="#cdae82"/><rect x="236" y="214" width="92" height="104" fill="#e8b878"/><path d="M236,318 Q282,290 328,318 L328,300 Q282,270 236,300 Z" fill="#c78a5e"/><path d="M250,316 L250,288 L270,288 L270,316 M290,316 L290,296 L312,296 L312,316" fill="#a46d51"/><rect x="232" y="210" width="100" height="6" fill="#7a5a38"/><rect x="232" y="318" width="100" height="6" fill="#7a5a38"/><rect x="278" y="214" width="6" height="104" fill="#7a5a38"/>${halo(180, 470, 170, '#ffd58a', 0.5)}`)}
    ${capa(2, `${suelo(530, '#b98f5c')}<rect x="60" y="500" width="240" height="14" fill="#8a6038"/><rect x="72" y="514" width="10" height="70" fill="#7a5430"/><rect x="278" y="514" width="10" height="70" fill="#7a5430"/><path d="M60,500 L300,500 L286,520 L74,520 Z" fill="#f2e6c8"/>${pan(150, 494, 1.1)}${pan(204, 494, 1.1, '#d3a45e')}${lampara(268, 498, 0.8)}`)}
    ${capa(3, `${suelo(584, '#a98558')}${ent(0.3, persona({ x: 180, y: 590, s: 1.8, ropa: '#f1ead6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', objeto: 'pan', luz: true }))}${ent(0.6, persona({ x: 78, y: 596, s: 1.65, ropa: '#6b7a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1d15', brazos: 'arriba' }))}${ent(0.8, persona({ x: 296, y: 598, s: 1.65, ropa: '#a5503a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

export const ARTES_MARCOS_LUCAS = {
  'pescadores-red': pescadoresRed,
  'techo-camilla': techoCamilla,
  'tempestad-calma': tempestadCalma,
  'panes-peces': panesPeces,
  'ninos-abrazo': ninosAbrazo,
  'bartimeo-camino': bartimeoCamino,
  'pastores-campo': pastoresCampo,
  'pesebre-nino': pesebreNino,
  'rollo-nazaret': rolloNazaret,
  'samaritano-posada': samaritanoPosada,
  'oveja-hombros': ovejaHombros,
  'moneda-lampara': monedaLampara,
  'padre-corre': padreCorre,
  'zaqueo-sicomoro': zaqueoSicomoro,
  'emaus-pan': emausPan,
};
