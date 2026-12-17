// Dibujos de Gálatas y Efesios (dic 2026): la imagen que usa cada carta, o lo que el texto cuenta de quien escribe y de quien recibe.
// Cada arte dice en scripts/datos/escrituras/artes/galatas-efesios.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, casitas, bruma, lomaLuz } from '../trazos.js';

/** Muro de piedra con sus hiladas y juntas, sin salirse de su caja. */
function muroPiedra(x0, y0, w, h, c, junta) {
  let d = '';
  let fila = 0;
  for (let y = y0; y < y0 + h; y += 22, fila++) {
    d += `M${x0},${y} L${x0 + w},${y} `;
    for (let x = x0 + (fila % 2 ? 24 : 0) + 24; x < x0 + w; x += 48) d += `M${x},${y} L${x},${Math.min(y + 22, y0 + h)} `;
  }
  return `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="${c}"/><path d="${d}" stroke="${junta}" stroke-width="2" fill="none"/><rect x="${x0}" y="${y0}" width="${w}" height="5" fill="${tono(c, 1.18)}"/>`;
}

/** Pablo se asombra de que se pasen a otro evangelio: él, con las manos en la cara, y gente que se aleja por otro camino (Gá 1:6). */
function galatasOtroCamino() {
  const p = PALETAS.dia;
  const grupo = [[230, 508, 0.9, '#3f5e78', 'velo', PIEL[1]], [262, 484, 0.72, '#6b6a3a', 'turbante', PIEL[3]], [288, 466, 0.58, '#a5503a', 'velo', PIEL[0]]];
  return `${cielo(p)}${capa(1, `${astro(286, 236, 26, p.astro)}${lomaLuz(420, 30, 0.012, 2, '#c9b681', 1.15)}${casitas(10, 412, 4, '#ead7b0', 5)}${bruma(432, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(444, '#a9b47c')}<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M180,650 L192,540 M192,540 Q168,484 100,430 M192,540 Q244,494 318,436" stroke="#b89a68" stroke-width="34"/><path d="M180,650 L192,540 M192,540 Q168,484 100,430 M192,540 Q244,494 318,436" stroke="#e2c796" stroke-width="27"/></g>`)}
    ${capa(3, `${suelo(568, '#8f9d5c')}${ent(0.3, persona({ x: 64, y: 612, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'cara' }))}<g class="marcha" style="--dx:12px">${grupo.map(([x, y, s, ropa, tocado, piel], k) => ent(0.6 + k * 0.2, persona({ x, y, s, ropa, piel, tocado, tela: '#e6d8bd', brazos: 'abajo' }))).join('')}</g>`)}`;
}

/** Las diestras de compañerismo: Jacobo, Cefas y Juan le dan la mano a Pablo y a Bernabé (Gá 2:9). */
function manosCompaneros() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(80, 236, 24, p.astro)}${lomaLuz(430, 28, 0.011, 1, '#c9b681', 1.15)}${casitas(176, 420, 6, '#ead7b0', 9)}${bruma(438, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9b384')}${lomaLuz(540, 12, 0.02, 2, '#a9a374', 1.1)}`)}
    ${capa(3, `${suelo(572, '#a39868')}${ent(0.3, persona({ x: 60, y: 598, s: 1.4, ropa: '#6b6a3a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', barba: '#2a1c12', brazos: 'abajo' }))}${ent(0.5, persona({ x: 134, y: 614, s: 1.75, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece' }))}${ent(0.7, persona({ x: 215, y: 614, s: 1.75, ropa: '#a5503a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#3a2a1f', brazos: 'ofrece', voltea: true }))}${ent(0.9, `${persona({ x: 274, y: 594, s: 1.4, ropa: '#6a4a5a', piel: PIEL[5], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo', voltea: true })}${persona({ x: 328, y: 584, s: 1.2, ropa: '#8a6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e8d6b0', brazos: 'abajo', voltea: true })}<circle cx="174.5" cy="549" r="6.5" fill="${PIEL[1]}"/>`)}`)}`;
}

/** La ley como ayo: un hombre lleva de la mano a un niño por el camino que sube hacia la luz del alba (Gá 3:24-25). */
function ayoLlevaNino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(262, 392, 30, p.astro)}${rayo(262, 392, 130, 600, 40, 240, '#fff2cf', 0.22)}${lomaLuz(420, 26, 0.012, 3, '#c79373', 1.15)}${bruma(438, 80, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(448, '#c9a074')}<path d="M60,650 C100,580 200,540 240,452 L266,452 C270,520 300,590 330,650 Z" fill="#ebd2a6"/>`)}
    ${capa(3, `${suelo(600, '#c9a074')}<g class="marcha" style="--dx:10px">${ent(0.3, persona({ x: 150, y: 612, s: 1.5, ropa: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'baja' }))}${ent(0.6, `${persona({ x: 191, y: 612, s: 1.1, ropa: '#e0b04f', piel: PIEL[3], tocado: 'pelo', brazos: 'baja' })}<circle cx="180" cy="586" r="4.6" fill="${PIEL[3]}"/>`)}</g>`)}`;
}

/** Firmes en la libertad: una persona de pie con los brazos en alto, y el yugo puesto en el suelo (Gá 5:1). */
function libreSinYugo() {
  const p = PALETAS.dia;
  const yugo = `<g transform="rotate(-8 100 590)"><ellipse cx="100" cy="626" rx="88" ry="5" fill="#000" opacity=".16"/><g fill="none" stroke="#6b4a2c" stroke-width="6" stroke-linecap="round"><path d="M52,584 L52,606 Q52,622 64,622 Q76,622 76,606 L76,584"/><path d="M124,584 L124,606 Q124,622 136,622 Q148,622 148,606 L148,584"/></g><path d="M26,590 Q62,552 100,580 Q138,552 174,590" fill="none" stroke="#8a5a33" stroke-width="17" stroke-linecap="round"/><path d="M34,584 Q64,556 96,576" fill="none" stroke="#b98a58" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="594" r="8" fill="none" stroke="#5a3c22" stroke-width="4"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(86, 240, 26, p.astro)}${rayo(86, 240, 230, 560, 36, 230, '#fff2cf', 0.22)}${lomaLuz(422, 30, 0.011, 4, '#b9c488', 1.15)}${bruma(436, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(458, '#a9b47c')}${lomaLuz(520, 10, 0.02, 2, '#9aa868', 1.1)}`)}
    ${capa(3, `${suelo(568, '#8f9d5c')}${yugo}${ent(0.4, persona({ x: 244, y: 610, s: 1.9, ropa: '#a5503a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'arriba', luz: true }))}`)}`;
}

/** El fruto del Espíritu: un árbol con nueve frutos, uno por cada uno que nombra Pablo (Gá 5:22-23). */
function arbolFruto() {
  const p = PALETAS.alba;
  const frutos = [[132, 318, '#e0a23b'], [182, 282, '#c8503a'], [232, 320, '#d9b13f'], [108, 372, '#b0476a'], [160, 352, '#e0a23b'], [210, 362, '#c8503a'], [256, 376, '#d9b13f'], [140, 418, '#b0476a'], [222, 424, '#e0a23b']];
  const copa = [[180, 340, 64, '#6f8f4a'], [118, 362, 56, '#5f8040'], [242, 366, 56, '#5f8040'], [148, 300, 50, '#7c9a52'], [214, 300, 50, '#7c9a52'], [180, 416, 52, '#6a8a46']];
  return `${cielo(p)}${capa(1, `${astro(300, 250, 26, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#c79373', 1.15)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9b384')}${lomaLuz(540, 12, 0.02, 3, '#a9a374', 1.1)}`)}
    ${capa(3, `${suelo(586, '#8f9d5c')}<ellipse cx="182" cy="592" rx="70" ry="8" fill="#000" opacity=".16"/><path d="M162,596 Q170,520 168,440 L196,440 Q194,520 204,596 Z" fill="#7a5a3a"/>${copa.map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('')}${ent(0.4, frutos.map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}"/><circle cx="${f1(x - 4)}" cy="${f1(y - 4)}" r="3.6" fill="${tono(c, 1.5)}"/>`).join(''))}`)}`;
}

/** Sobrellevar las cargas unos de otros: dos personas llevan juntas un fardo grande (Gá 6:2). */
function llevaCargas() {
  const p = PALETAS.dia;
  const fardo = `<path d="M128,548 Q118,496 152,476 Q180,464 208,476 Q242,496 232,548 Z" fill="#c9a36e" stroke="#8a6a3e" stroke-width="2.4"/><path d="M168,472 Q180,456 192,472 M142,516 Q180,528 220,516" fill="none" stroke="#8a6a3e" stroke-width="3" stroke-linecap="round"/><path d="M150,488 Q166,484 176,492" fill="none" stroke="#e2c796" stroke-width="3" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(290, 240, 24, p.astro)}${lomaLuz(424, 30, 0.012, 1, '#c9b681', 1.15)}${casitas(20, 416, 5, '#ead7b0', 4)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(456, '#b9b384')}<path d="M-20,650 L380,650 L330,540 L30,540 Z" fill="#e2c796"/>`)}
    ${capa(3, `${suelo(626, '#d9bd8c')}<g class="marcha" style="--dx:8px">${ent(0.3, persona({ x: 108, y: 606, s: 1.7, ropa: '#a5503a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'carga' }))}${ent(0.6, persona({ x: 250, y: 606, s: 1.7, ropa: '#3f5e78', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'carga', voltea: true }))}${fardo}</g>`)}`;
}

/** Pablo escribe de su propia mano con letras grandes: sentado ante una mesa baja, con un rollo de trazos gruesos (Gá 6:11). */
function pabloEscribeMano() {
  const p = PALETAS.dia;
  // las letras grandes dicen ΙΔΕΤΕ («mirad»), la primera palabra de Gálatas 6:11
  const letras = ['M6,0 L6,-22', 'M0,0 L6,-22 L12,0 Z', 'M12,-22 L0,-22 L0,0 L12,0 M0,-11 L9,-11', 'M0,-22 L12,-22 M6,-22 L6,0', 'M12,-22 L0,-22 L0,0 L12,0 M0,-11 L9,-11'];
  const marcas = `<g fill="none" stroke="#3a2a1f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${letras.map((d, i) => `<path transform="translate(${186 + i * 24} 572) skewX(-25)" d="${d}"/>`).join('')}</g>`;
  return `${cielo(p)}${capa(1, `${astro(290, 236, 24, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#c9b681', 1.15)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(452, '#d8c08e')}${lomaLuz(540, 10, 0.02, 1, '#c8a07a', 1.1)}`)}
    ${capa(3, `${suelo(566, '#c8a07a')}<rect x="160" y="586" width="12" height="30" fill="#8a5f3a"/><rect x="316" y="586" width="12" height="30" fill="#8a5f3a"/><rect x="150" y="578" width="190" height="11" rx="2" fill="#a77a4e"/><path d="M158,578 L304,578 L322,540 L176,540 Z" fill="#efe1bd" stroke="#c9b890" stroke-width="2"/>${marcas}${ent(0.4, persona({ x: 112, y: 604, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', postura: 'sentado', brazos: 'escribe' }))}`)}`;
}

/** Bendecidos y adoptados como hijos: un padre con sus hijos, bajo una luz que baja de arriba (Ef 1:3-6). */
function hijosBendecidos() {
  const p = PALETAS.alba;
  const hijos = [[62, 604, 1.3, '#e0b04f', PIEL[3], 'pelo', false], [124, 614, 1.0, '#6b6a3a', PIEL[1], 'pelo-largo', false], [244, 614, 1.0, '#a5503a', PIEL[5], 'pelo', true], [304, 604, 1.3, '#4a7a6a', PIEL[2], 'pelo-largo', true]];
  return `${cielo(p)}${capa(1, `${rayo(180, -40, 180, 600, 90, 320, '#fff0c8', 0.5)}${lomaLuz(430, 28, 0.012, 3, '#c79373', 1.15)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#d9bd8c')}${lomaLuz(548, 10, 0.02, 2, '#c8a07a', 1.1)}`)}
    ${capa(3, `${suelo(580, '#c8a07a')}${ent(0.3, persona({ x: 184, y: 612, s: 1.9, ropa: '#8a4a36', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'arriba', luz: true }))}${hijos.map(([x, y, s, ropa, piel, tocado, voltea], k) => ent(0.5 + k * 0.2, persona({ x, y, s, ropa, piel, tocado, brazos: 'arriba', voltea }))).join('')}`)}`;
}

/** Por gracia, un don: una mujer recibe con las manos abiertas una luz que baja del cielo (Ef 2:8-9). */
function donDeDios() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${rayo(190, -30, 196, 528, 50, 120, '#fff0c8', 0.5)}${lomaLuz(430, 28, 0.012, 1, '#c79373', 1.15)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#d9bd8c')}${lomaLuz(548, 10, 0.02, 3, '#c8a07a', 1.1)}`)}
    ${capa(3, `${suelo(580, '#c8a07a')}${ent(0.3, persona({ x: 150, y: 608, s: 1.9, ropa: '#a5503a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' }))}${ent(0.7, `${halo(196, 528, 40, '#ffe9a8', 0.6)}<circle cx="196" cy="528" r="8" fill="#fff3c8" stroke="#e0b04f" stroke-width="2"/><path d="M182,540 Q196,560 210,538 L205,534 Q196,548 187,534 Z" fill="${PIEL[1]}"/>`)}`)}`;
}

/** La pared de en medio, derribada: dos pueblos a los lados de un muro roto, con las piedras caídas (Ef 2:14). */
function paredDerribada() {
  const p = PALETAS.dia;
  const c = '#cdb08a', j = '#a78a64';
  const piedras = [[118, 566, 26, 16, -8], [154, 574, 22, 14, 6], [196, 568, 28, 16, -4], [228, 576, 20, 12, 9]];
  return `${cielo(p)}${capa(1, `${astro(180, 300, 28, p.astro)}${lomaLuz(450, 30, 0.012, 2, '#c9b681', 1.15)}${bruma(468, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(520, '#b9b384')}${muroPiedra(-60, 360, 152, 230, c, j)}${muroPiedra(92, 440, 48, 150, c, j)}${muroPiedra(240, 450, 52, 140, c, j)}${muroPiedra(292, 360, 130, 230, c, j)}`)}
    ${capa(3, `${suelo(590, '#a39868')}${piedras.map(([x, y, w, h, a]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bfa078" stroke="${j}" stroke-width="2" transform="rotate(${a} ${x + w / 2} ${y + h / 2})"/>`).join('')}${ent(0.3, persona({ x: 38, y: 612, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo' }))}${ent(0.5, persona({ x: 96, y: 606, s: 1.4, ropa: '#6b6a3a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}${ent(0.7, persona({ x: 264, y: 606, s: 1.4, ropa: '#a5503a', piel: PIEL[5], tocado: 'pelo-largo', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 322, y: 612, s: 1.7, ropa: '#4a7a6a', piel: PIEL[2], tocado: 'egipcio', tela: '#e6d8bd', brazos: 'abajo', voltea: true }))}`)}`;
}

/** La piedra principal del ángulo: dos muros que se juntan en una esquina, con la piedra clara al pie, y gente de la familia de Dios (Ef 2:19-22). */
function piedraAngular() {
  const p = PALETAS.dia;
  const yi = (x, k) => { const izq = x <= 180, t = izq ? (x - 20) / 160 : (x - 180) / 160; const a = izq ? 320 + 30 * t : 350 - 30 * t, b = izq ? 540 + 20 * t : 560 - 20 * t; return a + (b - a) * k / 6; };
  let hiladas = '';
  for (let k = 1; k < 6; k++) hiladas += `M20,${f1(yi(20, k))} L180,${f1(yi(180, k))} L340,${f1(yi(340, k))} `;
  for (let k = 0; k < 6; k++) for (const [x0, x1] of [[20, 180], [180, 340]]) for (let x = x0 + 28 + (k % 2) * 28; x < x1; x += 56) hiladas += `M${x},${f1(yi(x, k))} L${x},${f1(yi(x, k + 1))} `;
  return `${cielo(p)}${capa(1, `${astro(80, 236, 24, p.astro)}${lomaLuz(440, 26, 0.012, 2, '#c9b681', 1.15)}${bruma(454, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(556, '#b9b384')}<polygon points="20,320 180,350 180,560 20,540" fill="#cdb08a"/><polygon points="180,350 340,320 340,540 180,560" fill="#bfa078"/><path d="${hiladas}" stroke="#a78a64" stroke-width="2" fill="none"/><path d="M20,320 L180,350 L340,320" stroke="#a78a64" stroke-width="4" fill="none"/>${halo(180, 530, 80, '#ffe9a8', 0.55)}<polygon points="180,488 222,505 180,522 138,505" fill="#f8e8b8" stroke="#a78a64" stroke-width="3" stroke-linejoin="round"/><polygon points="138,505 180,522 180,568 138,551" fill="#f0d9a0" stroke="#a78a64" stroke-width="3" stroke-linejoin="round"/><polygon points="180,522 222,505 222,551 180,568" fill="#d9bd80" stroke="#a78a64" stroke-width="3" stroke-linejoin="round"/>`)}
    ${capa(3, `${suelo(598, '#a39868')}${ent(0.3, persona({ x: 62, y: 612, s: 1.5, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo' }))}${ent(0.5, persona({ x: 296, y: 612, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(0.7, persona({ x: 336, y: 616, s: 1.0, ropa: '#e0b04f', piel: PIEL[2], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Pablo de rodillas ora por el amor de Cristo: una luz grande tras él, con cuatro flechas hacia lo ancho, lo largo, lo hondo y lo alto (Ef 3:14-19). */
function pabloOraAmor() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${halo(180, 250, 200, '#ffe9a8', 0.5)}${rayo(180, -30, 180, 560, 70, 240, '#fff2cf', 0.4)}`)}
    ${capa(2, `${suelo(560, '#c8a07a')}${lomaLuz(580, 8, 0.02, 2, '#b98a60', 1.1)}`)}
    ${capa(3, `${suelo(600, '#b98a60')}${ent(0.3, persona({ x: 180, y: 612, s: 1.9, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', postura: 'rodillas', brazos: 'ora' }))}`)}`;
}

/** Vestirse del nuevo hombre: una persona con ropa nueva y clara, y la ropa vieja dejada en el suelo (Ef 4:22-24). */
function ropaNueva() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(280, 238, 26, p.astro)}${lomaLuz(424, 30, 0.012, 3, '#c9b681', 1.15)}${bruma(438, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(458, '#b9b384')}${lomaLuz(528, 10, 0.02, 1, '#a9a374', 1.1)}`)}
    ${capa(3, `${suelo(568, '#a39868')}<ellipse cx="104" cy="614" rx="62" ry="6" fill="#000" opacity=".14"/><path d="M72,608 L40,592 L52,574 L88,586 L100,578 L126,578 L140,586 L176,574 L188,590 L156,608 L152,614 L78,614 Z" fill="#8f8272" stroke="#6f6454" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="113" cy="581" rx="13" ry="4" fill="#6f6454"/>${ent(0.4, persona({ x: 232, y: 612, s: 1.9, ropa: '#f4ead2', manto: '#e0b04f', piel: PIEL[1], tocado: 'turbante', tela: '#e8d6b0', barba: '#2c1d12', brazos: 'baja', luz: true }))}`)}`;
}

export const ARTES_GALATAS_EFESIOS = {
  'galatas-otro-camino': galatasOtroCamino, 'manos-companeros': manosCompaneros, 'ayo-lleva-nino': ayoLlevaNino, 'libre-sin-yugo': libreSinYugo,
  'arbol-fruto': arbolFruto, 'lleva-cargas': llevaCargas, 'pablo-escribe-mano': pabloEscribeMano,
  'hijos-bendecidos': hijosBendecidos, 'don-de-dios': donDeDios, 'pared-derribada': paredDerribada, 'piedra-angular': piedraAngular,
  'pablo-ora-amor': pabloOraAmor, 'ropa-nueva': ropaNueva,
};
