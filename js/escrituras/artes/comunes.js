// Dibujos que sirven a varios libros (dic 2026): salieron de revisar que cada escena dibuje lo que dice su pasaje.
// Cada arte dice en scripts/datos/escrituras/artes/*.json qué muestra y a qué pasajes corresponde.
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, polvo, tono, persona, tienda, arbol, casitas, bruma, lomaLuz, canasta, nubeGloria, racimo } from '../trazos.js';

/** Maná al amanecer: el pan que Dios dio en el desierto (Éx 16; Nm 11; Dt 8:3). */
function manaDesierto() {
  const p = PALETAS.alba, r = azar(41);
  let copos = '';
  for (let i = 0; i < 90; i++) copos += `<ellipse cx="${f1(r() * 380 - 10)}" cy="${f1(548 + r() * 86)}" rx="${f1(1.6 + r() * 1.8)}" ry="${f1(1 + r())}" fill="#fffaf0" opacity="${(0.65 + r() * 0.35).toFixed(2)}"/>`;
  return `${cielo(p)}${capa(1, `${astro(84, 250, 26, p.astro)}${rayo(84, 250, 230, 600, 30, 260, '#fff2cf', 0.22)}${lomaLuz(414, 26, 0.012, 2, '#c9997a', 1.15)}${bruma(436, 84, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(476, '#c69a70')}${[26, 108, 252, 326].map((x, k) => tienda(x, 500 + (k % 2) * 8, 64, 42, '#7a5a44')).join('')}${lomaLuz(536, 10, 0.02, 1, '#b98a60', 1.1)}`)}
    ${capa(3, `${suelo(544, '#b5855a')}${copos}${ent(0.4, `${persona({ x: 104, y: 614, s: 1.7, ropa: '#3f5e78', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'baja' })}${canasta(166, 616, 0.9)}`)}${ent(0.7, persona({ x: 262, y: 606, s: 1.6, ropa: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'ofrece', objeto: 'pan', voltea: true }))}${ent(1, persona({ x: 320, y: 626, s: 1, ropa: '#e0b04f', piel: PIEL[3], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Años de camino por el desierto: una fila larga de gente tras la nube (Nm 14:33; Dt 2:7; Dt 8:2). */
function caminoDesierto() {
  const p = PALETAS.tarde;
  const fila = [[300, 470, 0.5], [270, 486, 0.6], [236, 502, 0.7], [198, 522, 0.85], [152, 548, 1.05], [96, 584, 1.3]];
  const ropas = ['#8a4a36', '#3f5e78', '#6b6a3a', '#a5503a', '#4a5a7a', '#7a5a44'];
  return `${cielo(p)}${capa(1, `${astro(70, 300, 24, p.astro)}${nubeGloria(300, 300, 120, '#f3d9c0')}${lomaLuz(430, 34, 0.01, 1, '#8c5458', 1.2)}${bruma(446, 90, '#f0b88a', 0.45)}`)}
    ${capa(2, `${lomaLuz(500, 40, 0.008, 3, '#6e4250', 1.2)}<path d="M330,452 Q250,480 210,520 Q150,580 40,640" stroke="#b27a62" stroke-width="16" fill="none" stroke-linecap="round" opacity=".55"/>`)}
    ${capa(3, `${lomaLuz(640, 40, 0.009, 5, '#4a2c38', 1.15)}<g class="marcha" style="--dx:10px">${fila.map(([x, y, s], k) => ent(0.3 + k * 0.12, persona({ x, y, s, ropa: ropas[k], piel: PIEL[k % 6], tocado: k % 2 ? 'velo' : 'turbante', tela: '#e2d2b4', barba: k % 2 ? null : '#2a1c12', objeto: k === 5 ? 'baston' : '', brazos: k === 5 ? 'ofrece' : k === 3 ? 'carga' : 'abajo', voltea: false }))).join('')}</g>${polvo(22, 17, 20, 340, 560, 640, '#f4d9b8')}`)}`;
}

/** La tierra repartida: cada familia con su casa, su campo, su vid y su higuera (Jos 13–21; 1 R 4:25; Miq 4:4). */
function tierraHeredad() {
  const p = PALETAS.dia;
  const parcela = (d, c) => `<path d="${d}" fill="${c}"/>`;
  return `${cielo(p)}${capa(1, `${astro(280, 210, 26, p.astro)}${lomaLuz(400, 30, 0.011, 2, '#a9b47c', 1.15)}${casitas(40, 376, 4, '#ead7b0', 5)}${casitas(236, 384, 4, '#e6d0a6', 11)}${bruma(410, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(430, '#9aa868')}${parcela('M-60,440 L120,432 L96,520 L-60,530 Z', '#c9b061')}${parcela('M124,432 L260,436 L270,520 L100,520 Z', '#86a05a')}${parcela('M264,436 L420,440 L420,528 L274,520 Z', '#b7a45a')}<path d="M120,432 L96,520 M260,436 L270,520" stroke="#6f7f48" stroke-width="2.4" stroke-dasharray="3 5"/>${[150, 176, 202, 228].map((x) => `<path d="M${x},512 L${x},470" stroke="#5b4130" stroke-width="2"/><circle cx="${x}" cy="470" r="9" fill="#5f7c41"/>${racimo(x, 492, 0.32)}`).join('')}<rect x="300" y="456" width="44" height="34" fill="#ead7b0"/><rect x="316" y="470" width="12" height="20" fill="#7a5a44"/><path d="M296,456 L348,456 L340,446 L304,446 Z" fill="#d8bf98"/>`)}
    ${capa(3, `${suelo(560, '#7f9152')}${arbol(70, 600, 64, '#55713d', '#5b4130')}${ent(0.4, persona({ x: 150, y: 620, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'senala' }))}${ent(0.7, persona({ x: 232, y: 624, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abrazo' }))}${ent(0.9, persona({ x: 284, y: 630, s: 0.95, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
}

/** El pueblo clama y Dios escucha: de rodillas, con las manos en alto, y la luz que baja (Éx 2:23; Jue 2:18; Sal 107). */
function puebloClama() {
  const p = PALETAS.noche;
  const gente = [[52, 578, 1.4, '#4a5a7a', 'velo', 'arriba'], [122, 604, 1.8, '#7a5a44', 'turbante', 'arriba'], [200, 586, 1.55, '#8a4a36', 'velo', 'ora'], [270, 608, 1.75, '#5a6a4a', 'turbante', 'arriba'], [330, 582, 1.3, '#6a4a5a', 'velo', 'cara']];
  return `${cielo(p)}${capa(1, `${estrellas(90, 23, 330)}${halo(180, 120, 210, '#ffe9b8', 0.5)}${rayo(180, -40, 180, 600, 70, 330, '#fff0c8', 0.42)}${lomaLuz(450, 30, 0.012, 2, '#2c3561', 1.3)}`)}
    ${capa(2, `${suelo(490, '#232a52')}${casitas(20, 470, 5, '#3a4270', 7)}${casitas(230, 474, 5, '#343c68', 13)}${bruma(500, 70, '#8f8fc0', 0.3)}`)}
    ${capa(3, `${suelo(548, '#181d3c')}${gente.map(([x, y, s, ropa, tocado, brazos], k) => ent(0.3 + k * 0.15, persona({ x, y, s, ropa, piel: PIEL[k % 6], tocado, tela: '#d9cdb5', barba: tocado === 'turbante' ? '#2a1c12' : null, postura: 'rodillas', brazos, voltea: k > 2, luz: true }))).join('')}`)}`;
}

export const ARTES_COMUNES = { 'mana-desierto': manaDesierto, 'camino-desierto': caminoDesierto, 'tierra-heredad': tierraHeredad, 'pueblo-clama': puebloClama };
