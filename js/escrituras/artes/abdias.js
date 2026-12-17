// Dibujos de Abdías (dic 2026): las casas de Edom en lo alto de las peñas, el nido entre las estrellas, la gente extraña que entra por la puerta,
// el hermano que mira de lejos, el monte de Sión y el reino del Señor. Cada arte dice en scripts/datos/escrituras/artes/abdias.json
// de qué versículo sale y qué muestra.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, muralla, casitas, bruma, lomaLuz } from '../trazos.js';

// ---------------------------------------------------------------- piezas propias de estos dibujos
/** Casita de piedra sobre una repisa de la peña. */
const casaPena = (x, y, w, h) => `<rect x="${f1(x - 4)}" y="${f1(y)}" width="${f1(w + 8)}" height="5" fill="#a87f58"/><rect x="${x}" y="${f1(y - h)}" width="${w}" height="${h}" fill="#ecd9b0"/><rect x="${f1(x + w * 0.7)}" y="${f1(y - h)}" width="${f1(w * 0.3)}" height="${h}" fill="#d6bf92"/><rect x="${f1(x - 2)}" y="${f1(y - h - 4)}" width="${w + 4}" height="5" fill="#c4a373"/><rect x="${f1(x + w * 0.3)}" y="${f1(y - h * 0.62)}" width="${f1(w * 0.26)}" height="${f1(h * 0.62)}" fill="#6f4d33"/>`;
/** Estrella de cuatro puntas. */
const estrella = (x, y, r, c = '#fff6d8') => `<path d="M${x},${f1(y - r)} Q${f1(x + r * 0.16)},${f1(y - r * 0.16)} ${f1(x + r)},${y} Q${f1(x + r * 0.16)},${f1(y + r * 0.16)} ${x},${f1(y + r)} Q${f1(x - r * 0.16)},${f1(y + r * 0.16)} ${f1(x - r)},${y} Q${f1(x - r * 0.16)},${f1(y - r * 0.16)} ${x},${f1(y - r)} Z" fill="${c}"/>`;
/** Águila posada: cuerpo pardo, cabeza clara, pico amarillo. */
const aguilaPosada = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-10,-4 L-20,12 L-6,12 L2,-4 Z" fill="#5f3d24"/><path d="M-15,-6 Q-22,-34 -4,-50 Q9,-58 15,-46 Q19,-26 12,-6 Z" fill="#7b5232"/><path d="M-15,-10 Q-27,-34 -14,-52 Q-4,-30 7,-8 Z" fill="#5f3d24"/><path d="M-9,-20 Q-14,-34 -9,-44 M-3,-16 Q-7,-30 -3,-40" stroke="#8a5e3a" stroke-width="1.6" fill="none"/><circle cx="8" cy="-56" r="8.4" fill="#f4efe4"/><path d="M14,-58 L26,-54 L15,-50 Z" fill="#e2b33f"/><circle cx="11" cy="-58" r="1.5" fill="#2a1d15"/><path d="M-3,-4 L-3,4 M5,-4 L5,4" stroke="#e2b33f" stroke-width="2.4" stroke-linecap="round"/></g>`;
/** Peña grande con caras claras y sombra, y grietas. */
const pena = (d, sombra, grietas) => `<path d="${d}" fill="#c9a074"/><path d="${sombra}" fill="#a98262"/><path d="${grietas}" stroke="#8a6a4c" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;

// ================================================================ ABDÍAS

/** Edom vive en las hendiduras de las peñas, en una morada altísima; un hombre arriba, a salvo y orgulloso (Abd 1:3). */
function edomPenas() {
  const p = PALETAS.dia;
  const izq = pena('M-60,640 L-60,300 L10,270 L64,262 L120,248 L170,292 L178,384 L152,424 L172,504 L194,640 Z',
    'M120,248 L170,292 L178,384 L152,424 L172,504 L194,640 L150,640 L136,500 L124,400 L128,320 Z',
    'M30,330 L60,380 L44,440 M96,300 L108,360 L90,420');
  const der = pena('M198,640 L210,430 L198,366 L240,334 L292,302 L342,312 L420,282 L420,640 Z',
    'M342,312 L420,282 L420,640 L330,640 L338,470 L322,380 Z',
    'M246,380 L262,430 L250,500 M300,350 L312,420');
  return `${cielo(p)}${capa(1, `${astro(300, 190, 22, p.astro)}${lomaLuz(470, 30, 0.012, 2, '#d6b285', 1.15)}${bruma(486, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${izq}${der}${casaPena(22, 346, 36, 28)}${casaPena(96, 410, 34, 26)}${casaPena(30, 480, 40, 30)}${casaPena(122, 332, 30, 24)}${casaPena(252, 392, 34, 26)}${casaPena(306, 452, 38, 28)}${casaPena(340, 362, 30, 24)}${ent(0.3, persona({ x: 76, y: 262, s: 1.25, ropa: '#6f7f5a', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'abajo' }))}`)}
    ${capa(3, `${suelo(590, '#b88f62')}<ellipse cx="60" cy="600" rx="30" ry="9" fill="#a47a52"/><ellipse cx="300" cy="610" rx="38" ry="10" fill="#a47a52"/>`)}`;
}

/** Un nido sobre una punta de roca entre las estrellas, con un águila posada: aunque pongas tu nido entre las estrellas (Abd 1:4). */
function nidoEstrellas() {
  const p = PALETAS.noche;
  const punta = `<path d="M96,640 L140,520 L166,440 L190,420 L214,440 L236,520 L284,640 Z" fill="#8b7aa0"/><path d="M190,420 L214,440 L236,520 L284,640 L210,640 L206,520 Z" fill="#6f6086"/><path d="M150,500 L176,470 M220,500 L202,468" stroke="#5c4f72" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const nido = `<ellipse cx="190" cy="420" rx="52" ry="14" fill="#8a5f36"/><path d="M142,418 Q190,444 238,418" stroke="#5f3d24" stroke-width="3" fill="none"/><path d="M146,412 L168,424 M230,410 L214,424 M178,414 L196,428 M160,408 L184,418" stroke="#b98652" stroke-width="2.4" stroke-linecap="round"/>`;
  const grandes = `${estrella(70, 270, 14)}${estrella(300, 250, 18)}${estrella(120, 350, 11)}${estrella(262, 340, 13)}${estrella(184, 230, 10)}${estrella(40, 400, 9)}${estrella(330, 420, 10)}`;
  return `${cielo(p)}${capa(1, `${estrellas(46, 9, 480)}${grandes}`)}
    ${capa(2, `${punta}${nido}${ent(0.3, aguilaPosada(190, 416, 2.1))}`)}
    ${capa(3, `${suelo(598, '#6f6086')}<path d="M-20,640 L40,600 L100,640 Z M260,640 L330,602 L400,640 Z" fill="#8b7aa0"/>`)}`;
}

/** Gente extraña, de otras tierras, entra caminando por la puerta de Jerusalén (Abd 1:11). */
function puertaExtranos() {
  const p = PALETAS.tarde;
  const arco = `<path d="M150,566 L150,500 Q180,452 210,500 L210,566 Z" fill="#4a3426"/><path d="M142,566 L142,498 Q180,440 218,498 L218,566" stroke="#e4cfa6" stroke-width="7" fill="none"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 1, '#a8686a', 1.2)}${casitas(40, 440, 14, '#e0c8a0', 5)}${bruma(452, 60, '#f0c9a0', 0.45)}`)}
    ${capa(2, `${suelo(566, '#a07a58')}${muralla(30, 566, 300, 150, '#d4b88c', false)}${arco}`)}
    ${capa(3, `${suelo(594, '#8d6a4a')}<g class="marcha" style="--dx:12px">${ent(0.3, persona({ x: 62, y: 612, s: 1.55, ropa: '#2f7f86', manto: '#8a5a9a', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', brazos: 'abajo' }))}${ent(0.6, persona({ x: 128, y: 616, s: 1.6, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[5], tocado: 'velo', tela: '#8a5a9a', brazos: 'carga' }))}</g><g class="marcha" style="--dx:-12px">${ent(0.9, persona({ x: 244, y: 616, s: 1.6, ropa: '#8a5a9a', manto: '#2f7f86', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 302, y: 612, s: 1.5, ropa: '#3e7a5a', piel: PIEL[4], tocado: 'pelo', pelo: '#2a1d15', brazos: 'carga', voltea: true }))}</g>`)}`;
}

/** Un hombre se queda solo, lejos, mirando hacia la ciudad donde su hermano necesita ayuda; no se acerca (Abd 1:11-12). */
function edomMira() {
  const p = PALETAS.dia;
  const lejos = (x, y, ropa, voltea) => persona({ x, y, s: 0.8, ropa, piel: PIEL[3], tocado: 'turbante', tela: '#efe4cc', brazos: 'abajo', voltea });
  return `${cielo(p)}${capa(1, `${astro(80, 240, 22, p.astro)}${lomaLuz(440, 34, 0.012, 3, '#d6b285', 1.15)}${bruma(456, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${casitas(236, 476, 5, '#e0c8a0', 4)}${muralla(214, 520, 140, 64, '#d4b88c', true)}${lejos(262, 534, '#b4533f', false)}${lejos(300, 536, '#3e7a5a', true)}<path d="M-20,540 Q70,534 150,538 Q200,540 240,536" stroke="#b58c60" stroke-width="14" fill="none" stroke-linecap="round"/>`)}
    ${capa(3, `${suelo(578, '#b88f62')}<ellipse cx="86" cy="604" rx="62" ry="12" fill="#a47a52"/>${ent(0.3, persona({ x: 84, y: 606, s: 1.95, ropa: '#6f7f5a', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'abajo', voltea: true }))}`)}`;
}

/** El monte de Sión con sus casas y una familia al pie, con los brazos en alto: ahí habrá salvamento (Abd 1:17). */
function sionLuz() {
  const p = PALETAS.alba;
  const monte = `<path d="M-60,640 L40,530 Q110,430 158,356 Q180,330 202,356 Q262,430 330,530 L420,640 Z" fill="#c9a074"/><path d="M182,344 Q198,350 202,356 Q262,430 330,530 L420,640 L250,640 Q240,520 200,420 Q186,384 182,344 Z" fill="#a98262"/>`;
  return `${cielo(p)}${capa(1, `${astro(180, 224, 24, p.astro)}${lomaLuz(450, 28, 0.012, 2, '#c79373', 1.2)}${bruma(468, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${monte}${casitas(118, 500, 5, '#ecd9b0', 6)}`)}
    ${capa(3, `${suelo(584, '#b88f62')}${ent(0.3, persona({ x: 72, y: 612, s: 1.65, ropa: '#3e5c86', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'arriba' }))}${ent(0.5, persona({ x: 140, y: 616, s: 1.55, ropa: '#b4533f', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2', brazos: 'arriba' }))}${ent(0.7, persona({ x: 214, y: 616, s: 1.4, ropa: '#6f7f5a', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1d15', brazos: 'arriba' }))}${ent(0.9, persona({ x: 284, y: 612, s: 1.6, ropa: '#6b6a7a', manto: '#e2c27a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'arriba' }))}`)}`;
}

/** Un trono de luz, vacío, en lo alto del monte de Sión, y gente que sube por el camino hacia él: el reino será del Señor (Abd 1:21). */
function reinoTrono() {
  const p = PALETAS.dia;
  const monte = `<path d="M-60,640 L30,540 Q100,470 130,390 L132,340 L228,340 L230,390 Q260,470 330,540 L420,640 Z" fill="#c9a074"/><path d="M228,340 L230,390 Q260,470 330,540 L420,640 L270,640 Q250,520 228,340 Z" fill="#a98262"/><rect x="124" y="334" width="112" height="10" fill="#e4cfa6"/><rect x="136" y="344" width="88" height="8" fill="#d6c19b"/><path d="M180,640 Q150,590 190,550 Q230,510 186,466 Q160,440 180,396" stroke="#e8d6b0" stroke-width="16" fill="none" stroke-linecap="round"/>`;
  const trono = `${halo(180, 290, 130, '#fff0b0', 0.6)}<rect x="158" y="244" width="44" height="64" rx="8" fill="#e2b33f"/><rect x="164" y="250" width="32" height="52" rx="5" fill="#f4d276"/><rect x="152" y="300" width="56" height="14" fill="#e2b33f"/><rect x="146" y="314" width="68" height="20" fill="#c99a2e"/>`;
  const sube = (x, y, d, o) => ent(d, persona({ x, y, s: o.s, ropa: o.ropa, manto: o.manto || null, piel: o.piel, tocado: o.tocado, tela: o.tela, pelo: '#2a1d15', barba: o.barba || null, brazos: o.brazos || 'abajo', voltea: !!o.voltea }));
  return `${cielo(p)}${capa(1, `${astro(60, 230, 22, p.astro)}${rayo(180, 290, 180, 540, 40, 240, '#fff2cf', 0.35)}${lomaLuz(450, 28, 0.012, 4, '#d6b285', 1.15)}${bruma(466, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${monte}${trono}`)}
    ${capa(3, `${suelo(590, '#b88f62')}<g class="marcha" style="--dx:10px">${sube(60, 614, 0.3, { s: 1.6, ropa: '#3e5c86', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'senala' })}${sube(124, 618, 0.6, { s: 1.5, ropa: '#b4533f', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2' })}</g><g class="marcha" style="--dx:-10px">${sube(246, 618, 0.9, { s: 1.5, ropa: '#6f7f5a', piel: PIEL[5], tocado: 'pelo', voltea: true })}${sube(304, 614, 1.1, { s: 1.6, ropa: '#6b6a7a', manto: '#e2c27a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'senala', voltea: true })}</g>`)}`;
}

export const ARTES_ABDIAS = {
  'edom-penas': edomPenas,
  'nido-estrellas': nidoEstrellas,
  'puerta-extranos': puertaExtranos,
  'edom-mira': edomMira,
  'sion-luz': sionLuz,
  'reino-trono': reinoTrono,
};
