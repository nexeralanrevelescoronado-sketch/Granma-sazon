// Dibujos de Habacuc y Sofonías (dic 2026): cada uno muestra la imagen que su propio pasaje usa (la torre de vigía, las tablas, la higuera sin fruto,
// la luz en medio del pueblo...). Cada arte dice en scripts/datos/escrituras/artes/habacuc-sofonias.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, arbol, columna, muralla, casitas, agua, bruma, lomaLuz, nubeGloria, oveja, ondas } from '../trazos.js';

// ------------------------------------------------------------------ Habacuc

/** Habacuc de pie en el camino, con las manos en alto, mira la ciudad y le pregunta a Dios hasta cuándo (Hab 1:2-4). */
function habacucClama() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${lomaLuz(420, 30, 0.012, 2, '#c79373', 1.15)}${casitas(30, 418, 5, '#e4cfa6', 21)}${casitas(206, 424, 5, '#dcc39a', 8)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(486, '#c69a70')}<path d="M168,486 Q150,540 96,606 L264,606 Q214,540 194,486 Z" fill="#dcbd90"/>`)}
    ${capa(3, `${suelo(572, '#b5855a')}${ent(0.3, persona({ x: 180, y: 612, s: 1.95, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'arriba' }))}`)}`;
}

/** Gente de varios pueblos mira hacia arriba, asombrada: Dios dice que está obrando algo que cuesta creer (Hab 1:5). */
function nacionesAsombro() {
  const p = PALETAS.dia;
  const gente = [
    [60, 606, 1.6, '#3f5e78', PIEL[0], 'velo', 'senala'], [128, 590, 1.5, '#a5503a', PIEL[3], 'turbante', 'arriba'],
    [236, 592, 1.5, '#6b6a3a', PIEL[4], 'pelo', 'arriba'], [302, 608, 1.65, '#7a5a8a', PIEL[5], 'egipcio', 'senala'],
  ];
  return `${cielo(p)}${capa(1, `${halo(180, 200, 190, '#fff6dc', 0.7)}${rayo(180, 120, 180, 540, 40, 260, '#fff2cf', 0.5)}${astro(180, 190, 26, p.astro)}${lomaLuz(430, 28, 0.011, 4, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(486, '#c8a272')}`)}
    ${capa(3, `${suelo(560, '#b08758')}${gente.map(([x, y, s, ropa, piel, tocado, brazos], k) => ent(0.3 + k * 0.15, persona({ x, y, s, ropa, piel, tocado, tela: '#e6d8bd', barba: k === 1 ? '#2a1c12' : null, brazos, voltea: x > 180 && brazos === 'senala', luz: k === 1 }))).join('')}`)}`;
}

/** Habacuc sobre su torre de vigía, de pie, mira el horizonte y espera lo que Dios le responda (Hab 2:1). */
function habacucVigia() {
  const p = PALETAS.alba;
  const piedras = [0, 1, 2, 3, 4].map((k) => `<path d="M136,${456 + k * 30} L224,${456 + k * 30}" stroke="#a88a60" stroke-width="2"/><path d="M${k % 2 ? 160 : 190},${456 + k * 30} l0,30" stroke="#a88a60" stroke-width="2"/>`).join('');
  const torre = `<rect x="136" y="430" width="88" height="170" fill="#d2b88e"/><rect x="196" y="430" width="28" height="170" fill="#b99c70"/>${piedras}<path d="M170,600 L170,556 Q180,540 190,556 L190,600 Z" fill="#8a6a48"/><rect x="122" y="420" width="116" height="12" fill="#c4a678"/><rect x="122" y="396" width="22" height="26" fill="#c4a678"/><rect x="216" y="396" width="22" height="26" fill="#c4a678"/>`;
  return `${cielo(p)}${capa(1, `${halo(76, 300, 190, '#fff3d9', 0.5)}${astro(76, 300, 26, p.astro)}${rayo(76, 300, 300, 560, 24, 220, '#fff2cf', 0.3)}${lomaLuz(430, 28, 0.012, 1, '#c79373', 1.2)}${bruma(448, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${arbol(40, 540, 34, '#6b8049', '#5b4130')}${arbol(330, 548, 30, '#617b43', '#5b4130')}`)}
    ${capa(3, `${suelo(584, '#b5855a')}${torre}${ent(0.4, persona({ x: 180, y: 420, s: 1.5, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'abajo', voltea: true, luz: true }))}`)}`;
}

/** Habacuc, sentado, escribe la visión en una tabla grande y clara; alguien pasa corriendo y la lee al pasar (Hab 2:2-3). */
function tablasCorredor() {
  const p = PALETAS.dia;
  const lineas = [[24, 44, 128], [24, 66, 104], [24, 88, 126], [24, 110, 84]].map(([x, y, w]) => `<path d="M${x},${y} L${x + w},${y}" stroke="#5b3d26" stroke-width="6" stroke-linecap="round"/>`).join('');
  const tabla = `<g transform="translate(126,432)"><rect x="-10" y="136" width="174" height="20" rx="5" fill="#b59a78"/><path d="M0,140 L0,30 Q0,0 30,0 L124,0 Q154,0 154,30 L154,140 Z" fill="#e0be86"/><path d="M6,140 L6,32 Q6,6 32,6 L40,6 Q14,8 14,34 L14,140 Z" fill="#c9a66e"/>${lineas}</g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${lomaLuz(404, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(430, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${arbol(36, 520, 34, '#6b8049', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#b08758')}${tabla}${ent(0.3, persona({ x: 74, y: 608, s: 1.75, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', postura: 'sentado', brazos: 'escribe' }))}<g class="marcha" style="--dx:-14px">${ent(0.8, persona({ x: 326, y: 612, s: 1.55, ropa: '#d9b45a', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo', inclina: -10, voltea: true }))}</g>`)}`;
}

/** Las aguas cubren el mar de lado a lado, bajo la luz de la gloria del Señor (Hab 2:14). */
function marGloria() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${nubeGloria(180, 300, 320, '#fbf3e0')}${rayo(180, 320, 180, 560, 50, 300, '#fff2cf', 0.45)}${bruma(414, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${agua(412, '#a9cddb', 230)}`)}
    ${capa(3, `${agua(486, '#7fb0c4', 200)}${agua(556, '#5f93ab', 140)}${halo(180, 520, 130, '#fff6dc', 0.35)}`)}`;
}

/** La higuera sin flor, la vid sin uvas, el corral sin ovejas: y Habacuc se alegra en el Señor (Hab 3:17-18). */
function higueraVacia() {
  const p = PALETAS.dia;
  const higuera = `<g stroke="#6b4a33" fill="none" stroke-linecap="round"><path d="M70,582 Q64,520 76,466" stroke-width="12"/><path d="M76,468 Q52,440 38,402" stroke-width="7"/><path d="M76,468 Q98,436 120,410" stroke-width="7"/><path d="M68,512 Q44,498 24,470" stroke-width="5"/><path d="M72,496 Q100,478 134,476" stroke-width="5"/><path d="M38,402 Q30,388 20,384 M38,402 Q44,384 52,378 M120,410 Q130,396 142,394 M120,410 Q116,392 122,382" stroke-width="3"/></g>`;
  const vid = (x) => `<rect x="${x}" y="500" width="6" height="84" fill="#7a5534"/><path d="M${x},508 L${x + 78},508" stroke="#7a5534" stroke-width="3"/><path d="M${x + 3},582 Q${x + 18},540 ${x + 40},520 Q${x + 60},506 ${x + 78},510" stroke="#6f8a48" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="${x + 26}" cy="534" r="6" fill="#7c9a52"/><circle cx="${x + 52}" cy="514" r="6" fill="#6f8a48"/><circle cx="${x + 70}" cy="512" r="5" fill="#7c9a52"/>`;
  const corral = `${[262, 298, 334].map((x) => `<rect x="${x}" y="518" width="7" height="66" fill="#7a5534"/>`).join('')}<path d="M262,534 L341,534 M262,558 L341,558" stroke="#8f6a42" stroke-width="5"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#b9a572')}${higuera}${vid(96)}${corral}`)}
    ${capa(3, `${suelo(584, '#a99266')}${ent(0.4, persona({ x: 196, y: 618, s: 1.95, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'arriba', luz: true }))}`)}`;
}

const cierva = (x, y, s, voltea = false) => `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="2" cy="1" rx="20" ry="2.6" fill="#000" opacity=".16"/><path d="M-14,-18 L-17,0 M-8,-18 L-9,0 M9,-18 L8,0 M15,-18 L19,-1" stroke="#8c6340" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="0" cy="-24" rx="20" ry="8" fill="#b98a5a"/><path d="M-19,-28 Q-24,-31 -23,-36" stroke="#f1e4cc" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M9,-29 L18,-26 L27,-39 L19,-43 Z" fill="#b98a5a"/><ellipse cx="26" cy="-43" rx="7.4" ry="4.2" fill="#b98a5a" transform="rotate(-10 26 -43)"/><path d="M20,-46 L16,-55 L24,-48 Z M26,-47 L27,-56 L31,-47 Z" fill="#a47649"/><circle cx="29" cy="-44" r="1" fill="#3a2a1e"/></g>`;

/** Una cierva salta por las rocas altas, y Habacuc de pie en las alturas: Dios hace sus pies como de ciervas (Hab 3:19). */
function ciervasAlturas() {
  const p = PALETAS.alba;
  const roca = (d, c, c2) => `<path class="ev-fondo" d="${d}" fill="${c}"/><path d="${c2}" fill="${tono(c, 0.82)}"/>`;
  return `${cielo(p)}${capa(1, `${astro(250, 260, 24, p.astro)}${lomaLuz(430, 40, 0.01, 1, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${roca('M-60,640 L-60,470 L20,430 L80,360 L150,340 L190,420 L200,640 Z', '#c9a888', 'M150,340 L190,420 L200,640 L130,640 L150,420 Z')}${roca('M200,640 L210,520 L260,470 L330,440 L420,430 L420,640 Z', '#d4b594', 'M330,440 L420,430 L420,640 L300,640 L320,500 Z')}`)}
    ${capa(3, `${suelo(600, '#b99a78')}<path d="M54,360 Q96,340 150,342 L150,356 L60,372 Z" fill="#b8956f"/>${ent(0.4, cierva(104, 346, 1.8))}${ent(0.8, cierva(236, 518, 1.4, true))}${ent(0.3, persona({ x: 326, y: 440, s: 1.55, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'arriba', voltea: true, luz: true }))}`)}`;
}

// ------------------------------------------------------------------ Sofonías

/** La palabra del Señor llega a Sofonías en días del rey Josías, que está en su palacio (Sof 1:1). */
function sofoniasJosias() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(100, 150, 200, '#fff6dc', 0.6)}${rayo(100, -20, 100, 560, 44, 170, '#fff2cf', 0.55)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${casitas(210, 426, 5, '#e4cfa6', 9)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(484, '#c8a272')}${columna(236, 574, 24, 200)}${columna(330, 574, 24, 200)}<rect x="218" y="366" width="130" height="14" fill="#d9c39a"/><rect x="262" y="540" width="46" height="32" fill="#8a5a33"/><rect x="258" y="532" width="54" height="10" fill="#e2b33f"/>`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 96, y: 612, s: 1.9, ropa: '#7a5a44', manto: '#9a7a4a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'abajo', luz: true }))}${ent(0.7, persona({ x: 284, y: 606, s: 1.4, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Sofonías, en un cerro, señala hacia el amanecer lejano: el día del Señor está cerca; la gente escucha en silencio (Sof 1:7, 1:14). */
function diaCercano() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(230, 400, 200, '#fff3d9', 0.7)}${rayo(230, 410, 230, 150, 30, 330, '#fff2cf', 0.45)}${astro(230, 408, 34, p.astro)}${lomaLuz(440, 22, 0.014, 2, '#c79373', 1.2)}${bruma(452, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${casitas(210, 500, 5, '#dcc39a', 4)}`)}
    ${capa(3, `${suelo(568, '#b5855a')}${ent(0.3, persona({ x: 100, y: 612, s: 1.95, ropa: '#7a5a44', manto: '#9a7a4a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#3a2a1e', brazos: 'senala' }))}${ent(0.7, persona({ x: 280, y: 602, s: 1.45, ropa: '#3f5e78', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 332, y: 612, s: 1.3, ropa: '#8a4a36', piel: PIEL[0], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Gente sencilla sube por el camino hacia la luz: busquen al Señor, busquen justicia, busquen humildad (Sof 2:3). */
function humildesBuscan() {
  const p = PALETAS.dia;
  const gente = [
    [92, 608, 1.75, '#8a4a36', PIEL[1], 'turbante', 'baston'], [170, 572, 1.45, '#3f5e78', PIEL[3], 'velo', 'jarra'],
    [226, 538, 1.2, '#6b6a3a', PIEL[0], 'pelo', ''], [266, 510, 1.0, '#a5503a', PIEL[4], 'turbante', 'baston'],
  ];
  return `${cielo(p)}${capa(1, `${halo(262, 330, 170, '#fff6dc', 0.7)}${rayo(262, 300, 262, 520, 40, 160, '#fff2cf', 0.45)}${lomaLuz(400, 60, 0.008, 1.2, '#d6b285', 1.2)}${bruma(430, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}<path d="M40,640 Q120,560 170,540 Q230,516 258,468 L276,468 Q262,530 214,556 Q160,584 120,640 Z" fill="#e6cfa0"/>`)}
    ${capa(3, `<g class="marcha" style="--dx:8px">${gente.map(([x, y, s, ropa, piel, tocado, objeto], k) => ent(0.3 + k * 0.15, persona({ x, y, s, ropa, piel, tocado, tela: '#e6d8bd', brazos: 'abajo', objeto, barba: k === 0 ? '#5a4a3a' : null }))).join('')}</g>`)}`;
}

/** Gente de pueblos distintos, hombro con hombro, alza las manos para invocar el nombre del Señor (Sof 3:9). */
function hombroHombro() {
  const p = PALETAS.alba;
  const fila = [
    [48, 3, '#a5503a', PIEL[0], 'velo'], [114, 2, '#3f5e78', PIEL[3], 'turbante'], [180, 5, '#6b6a3a', PIEL[4], 'pelo-largo'],
    [246, 1, '#7a5a8a', PIEL[5], 'egipcio'], [312, 0, '#d9b45a', PIEL[2], 'pelo'],
  ];
  return `${cielo(p)}${capa(1, `${halo(180, 230, 220, '#fff3d9', 0.65)}${rayo(180, 100, 180, 560, 60, 330, '#fff2cf', 0.4)}${lomaLuz(432, 28, 0.012, 2, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}`)}
    ${capa(3, `${suelo(568, '#b5855a')}${fila.map(([x, , ropa, piel, tocado], k) => ent(0.3 + k * 0.12, persona({ x, y: 612, s: 1.6, ropa, piel, tocado, tela: '#e6d8bd', pelo: '#2a1d15', brazos: 'arriba', barba: k === 1 ? '#2a1c12' : null }))).join('')}`)}`;
}

/** Un pueblo humilde come y se echa a descansar en el pasto, sin nadie que lo asuste (Sof 3:12-13). */
function rebanoDescansa() {
  const p = PALETAS.dia;
  const echada = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="1" cy="1" rx="17" ry="2.4" fill="#000" opacity=".14"/><ellipse cx="0" cy="-8" rx="15" ry="8" fill="#f1e8d8"/><circle cx="-6" cy="-12" r="6" fill="#f1e8d8"/><circle cx="6" cy="-13" r="6" fill="#f1e8d8"/><ellipse cx="15" cy="-8" rx="5" ry="4" fill="#3b302a"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 24, p.astro)}${lomaLuz(410, 34, 0.011, 2, '#b4bf86', 1.15)}${bruma(436, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#a9b47c')}${arbol(322, 520, 44, '#5c7246', '#5b4130')}${oveja(46, 520, 0.9)}`)}
    ${capa(3, `${suelo(552, '#97a56c')}${ent(0.3, persona({ x: 84, y: 606, s: 1.7, ropa: '#8a4a36', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.6, persona({ x: 212, y: 600, s: 1.55, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#5a4a3a', postura: 'sentado', brazos: 'abajo' }))}${ent(0.9, oveja(318, 586, 1.7, true))}${ent(1, echada(150, 636, 1.5))}${ent(1.1, oveja(30, 628, 1.4))}`)}`;
}

/** La hija de Sión canta con los brazos en alto delante de su ciudad, y los niños con ella (Sof 3:14). */
function hijaSionCanta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 250, 24, p.astro)}${lomaLuz(400, 30, 0.012, 1, '#d6b285', 1.15)}${casitas(30, 404, 6, '#e4cfa6', 14)}${casitas(200, 410, 5, '#dcc39a', 6)}${bruma(430, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${muralla(40, 520, 280, 64, '#d6bd92', true)}`)}
    ${capa(3, `${suelo(580, '#b08758')}${ent(0.3, persona({ x: 180, y: 618, s: 1.95, ropa: '#a5503a', manto: '#e8c65a', piel: PIEL[3], tocado: 'velo', tela: '#f1ead6', brazos: 'arriba', luz: true }))}${ent(0.6, persona({ x: 84, y: 612, s: 1.35, ropa: '#3f5e78', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba' }))}${ent(0.8, persona({ x: 282, y: 612, s: 1.35, ropa: '#7a5a8a', piel: PIEL[4], tocado: 'pelo-largo', brazos: 'arriba', voltea: true }))}${ondas(212, 500, 3, 1)}${ondas(148, 500, 3, -1)}`)}`;
}

/** El Señor, en medio de su pueblo, es luz y alegría: la gente lo rodea y su canto se oye alrededor (Sof 3:17). */
function luzEnMedio() {
  const p = PALETAS.alba;
  const corro = [
    [66, 556, 1.1, '#3f5e78', PIEL[0], 'turbante', false], [296, 556, 1.1, '#a5503a', PIEL[4], 'velo', true],
    [100, 592, 1.5, '#6b6a3a', PIEL[3], 'pelo-largo', false], [262, 592, 1.5, '#7a5a8a', PIEL[1], 'turbante', true],
    [50, 624, 1.8, '#8a4a36', PIEL[5], 'velo', false], [312, 624, 1.8, '#d9b45a', PIEL[2], 'pelo', true],
  ];
  return `${cielo(p)}${capa(1, `${halo(180, 470, 250, '#fff0b8', 0.75)}${rayo(180, 100, 180, 480, 36, 150, '#fff2cf', 0.55)}${lomaLuz(430, 26, 0.012, 3, '#c79373', 1.2)}${bruma(448, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(510, '#c69a70')}${halo(180, 520, 120, '#ffe08a', 0.55)}<circle cx="180" cy="482" r="30" fill="#fff6d0"/><circle cx="180" cy="482" r="20" fill="#ffffff"/>${ondas(214, 482, 3, 1)}${ondas(146, 482, 3, -1)}`)}
    ${capa(3, `${suelo(580, '#b5855a')}${corro.map(([x, y, s, ropa, piel, tocado, v], k) => ent(0.3 + k * 0.1, persona({ x, y, s, ropa, piel, tocado, tela: '#e6d8bd', brazos: 'abajo', voltea: v }))).join('')}`)}`;
}

/** La que cojeaba y la que estaba lejos vuelven a casa, ayudadas, hacia la puerta encendida (Sof 3:19-20). */
function traeACasa() {
  const p = PALETAS.alba;
  const casa = `<rect x="-20" y="448" width="150" height="124" fill="#e4cfa6"/><rect x="82" y="448" width="48" height="124" fill="#cdb48a"/><rect x="-26" y="438" width="162" height="14" fill="#c4a678"/>${halo(46, 520, 90, '#ffd58a', 0.6)}<path d="M20,572 L20,508 Q46,478 72,508 L72,572 Z" fill="#ffcf7d"/>`;
  return `${cielo(p)}${capa(1, `${astro(310, 270, 24, p.astro)}${lomaLuz(418, 34, 0.011, 3, '#c79373', 1.2)}${bruma(440, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c69a70')}${casa}`)}
    ${capa(3, `${suelo(584, '#b5855a')}<path d="M10,584 L120,584 Q260,600 420,650 L-60,650 Z" fill="#e0c08e"/>${ent(0.3, persona({ x: 58, y: 574, s: 1.5, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#5a4a3a', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 134, y: 618, s: 1.15, ropa: '#d9b45a', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo', voltea: true }))}<g class="marcha" style="--dx:-8px">${ent(0.9, persona({ x: 196, y: 616, s: 1.75, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', objeto: 'baston', inclina: 5, voltea: true }))}${ent(1.1, persona({ x: 264, y: 610, s: 1.65, ropa: '#6b6a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', brazos: 'ofrece', voltea: true }))}</g>`)}`;
}

export const ARTES_HABACUC_SOFONIAS = {
  'habacuc-clama': habacucClama, 'naciones-asombro': nacionesAsombro, 'habacuc-vigia': habacucVigia, 'tablas-corredor': tablasCorredor,
  'mar-gloria': marGloria, 'higuera-vacia': higueraVacia, 'ciervas-alturas': ciervasAlturas,
  'sofonias-josias': sofoniasJosias, 'dia-cercano': diaCercano, 'humildes-buscan': humildesBuscan, 'hombro-hombro': hombroHombro,
  'rebano-descansa': rebanoDescansa, 'hija-sion-canta': hijaSionCanta, 'luz-en-medio': luzEnMedio, 'trae-a-casa': traeACasa,
};
