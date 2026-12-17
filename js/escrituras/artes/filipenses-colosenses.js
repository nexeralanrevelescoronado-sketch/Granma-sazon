// Dibujos de Filipenses y Colosenses para los videos «Antes de leer» (dic 2026): cada uno muestra la imagen que usa la propia carta
// o lo que el texto cuenta de quien escribe y de quienes reciben. Qué muestra cada uno y a qué pasajes corresponde:
// scripts/datos/escrituras/artes/filipenses-colosenses.json
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, arbol, casitas, bruma, lomaLuz, estrellas, ladrillos, jarra, uid } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Cadena de eslabones entre dos puntos: las prisiones de Pablo (Fil 1:7, Col 4:18). */
function cadena(x1, y1, x2, y2, n = 9) {
  let s = '';
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t + 10 * Math.sin(t * Math.PI);
    s += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${i % 2 ? 4.2 : 3}" ry="${i % 2 ? 2.6 : 4.2}" fill="none" stroke="#8a8f99" stroke-width="2.2"/>`;
  }
  return s;
}
/** Argolla fija en el muro, donde termina la cadena. */
const argolla = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="#7d828c" stroke-width="3.4"/><rect x="${x - 4}" y="${y - 16}" width="8" height="10" fill="#7d828c"/>`;
/** Muro de ladrillo con su piso claro: el cuarto donde está Pablo preso. */
function cuartoPreso() {
  return `<rect class="ev-fondo" x="-60" y="-60" width="480" height="626" fill="#cdb08a"/>${ladrillos(-60, -60, 480, 626, '#cdb08a', '#a98562')}${suelo(566, '#ad8563')}<path d="M-60,566 L420,566" stroke="#8d6b49" stroke-width="3"/>`;
}
/** Un muro de ladrillo recortado a su caja (los ladrillos de las filas pares no se salen). */
function muroLadrillo(x, y, w, h) {
  const id = uid('m');
  return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs><g clip-path="url(#${id})">${ladrillos(x, y, w, h, '#d2ae84', '#a98562')}</g>`;
}
/** Mesa baja de madera (patas y tablero). */
function mesaBaja(x, y, w, c = '#b98a55') {
  return `<rect x="${x}" y="${y}" width="${w}" height="9" fill="${tono(c, 1.12)}"/><rect x="${x}" y="${y + 9}" width="${w}" height="4" fill="${tono(c, 0.85)}"/><rect x="${x + 5}" y="${y + 13}" width="6" height="40" fill="${tono(c, 0.9)}"/><rect x="${x + w - 11}" y="${y + 13}" width="6" height="40" fill="${tono(c, 0.9)}"/>`;
}
/** Hogaza de pan redonda con sus cortes. */
const hogaza = (x, y, r = 14) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.62)}" fill="#c98f4c"/><path d="M${x - r * 0.5},${y - 3} Q${x},${y - r * 0.55} ${x + r * 0.5},${y - 3}" stroke="#e8b878" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
/** Nube de tres lóbulos. */
const nube = (x, y, s = 1, c = '#fffaf0', o = 0.9) => `<g transform="translate(${x},${y}) scale(${s})" opacity="${o}"><ellipse cx="0" cy="0" rx="34" ry="12" fill="${c}"/><ellipse cx="-14" cy="-9" rx="18" ry="12" fill="${c}"/><ellipse cx="12" cy="-12" rx="20" ry="14" fill="${c}"/></g>`;
/** Camino que se angosta hacia el fondo: de (x0a..x0b) abajo a (x1a..x1b) arriba. */
const camino = (x0a, x0b, y0, x1a, x1b, y1, c) => `<polygon points="${x0a},${y0} ${x0b},${y0} ${x1b},${y1} ${x1a},${y1}" fill="${c}"/>`;

// ================================================================== FILIPENSES
/** Pablo, preso, con una cadena del puño a la pared, ora con las manos juntas bajo una luz suave (Fil 1:3-7, 1:12-13). */
function pabloOraPreso() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 190, '#fff2cf', 0.5)}${bruma(250, 60, '#f3e3bf', 0.4)}`)}
    ${capa(2, `${cuartoPreso()}${argolla(48, 470)}`)}
    ${capa(3, `${cadena(176, 556, 56, 480, 10)}${ent(0.3, persona({ x: 176, y: 596, s: 2.05, ropa: '#6f8f6a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'ora', luz: true }))}`)}`;
}

/** Una escalera de piedra: arriba, la luz; abajo, quien se humilla y toma forma de siervo (Fil 2:5-8). */
function seHumillaSiervo() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(290, 262, 26, p.astro)}${rayo(170, -30, 170, 560, 60, 220, '#fff2cf', 0.4)}${lomaLuz(440, 26, 0.012, 2, '#c79373', 1.2)}${bruma(456, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(520, '#c9a06c')}`)}
    ${capa(3, `${suelo(572, '#b8895c')}${ent(0.3, persona({ x: 170, y: 604, s: 2.1, ropa: '#a5826a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'baja', inclina: 12, luz: true }))}`)}`;
}

/** Muchas personas de rodillas ante una gran luz en lo alto: toda rodilla se dobla (Fil 2:9-11). */
function todaRodilla() {
  const p = PALETAS.dia;
  const fila = (y, s, lista, off) => lista.map(([x, ropa, k, voltea], i) => ent(0.3 + off + i * 0.15, persona({ x, y, s, ropa, piel: PIEL[k], tocado: k % 2 ? 'velo' : 'turbante', tela: k % 2 ? '#e8d6b0' : '#efe3c8', barba: k % 2 ? null : '#2a1c12', postura: 'rodillas', brazos: 'ora', voltea }))).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 300, 240, '#fff2cf', 0.7)}${astro(180, 290, 34, p.astro)}${lomaLuz(440, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(456, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${fila(556, 1.3, [[97, '#4a6a8a', 0, false], [206, '#a5503a', 3, false], [300, '#5a7a4a', 2, true]], 0.4)}`)}
    ${capa(3, `${suelo(584, '#b08758')}${fila(612, 1.7, [[44, '#7a5a8a', 1, false], [150, '#4a8a7a', 4, false], [262, '#a5503a', 3, true], [338, '#4a6a8a', 0, true]], 0)}`)}`;
}

/** Quien corre se inclina hacia delante por un camino que se angosta hasta un poste con un blanco redondo (Fil 3:13-14). */
function correAlBlanco() {
  const p = PALETAS.alba;
  const blanco = (x, y) => `${halo(x, y - 110, 70, '#fff2cf', 0.5)}<rect x="${x - 3}" y="${y - 110}" width="6" height="110" fill="#7a5a3a"/><circle cx="${x}" cy="${y - 118}" r="26" fill="#f6ecd4" stroke="#7a5a3a" stroke-width="3"/><circle cx="${x}" cy="${y - 118}" r="17" fill="#c9503a"/><circle cx="${x}" cy="${y - 118}" r="8" fill="#f6ecd4"/>`;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 22, p.astro)}${lomaLuz(430, 30, 0.011, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c9a06c')}${camino(-30, 170, 650, 262, 292, 462, '#e2c895')}${arbol(34, 506, 30, '#7a8a52', '#5b4130')}${blanco(300, 462)}`)}
    ${capa(3, `${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 120, y: 604, s: 1.95, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1d15', brazos: 'baja', inclina: 14 })}</g>`)}`)}`;
}

/** Una familia de rodillas con las manos juntas bajo una luz suave que los rodea: la paz que guarda el corazón (Fil 4:6-7). */
function oracionPazGuarda() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 20, p.astro)}${halo(180, 500, 210, '#fff2cf', 0.6)}${lomaLuz(430, 26, 0.012, 2, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(500, '#c9a06c')}<ellipse cx="180" cy="548" rx="150" ry="70" fill="none" stroke="#fff6dc" stroke-width="3" opacity=".7"/>`)}
    ${capa(3, `${suelo(580, '#b8895c')}${ent(0.2, persona({ x: 86, y: 604, s: 1.8, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora' }))}${ent(0.5, persona({ x: 196, y: 606, s: 1.75, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora' }))}${ent(0.8, persona({ x: 290, y: 600, s: 1.35, ropa: '#5a7a4a', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'ora', voltea: true }))}`)}`;
}

/** Pablo de pie y en paz, con una mesa llena de pan a un lado y otra vacía al otro: hartura y hambre (Fil 4:11-13). */
function contentoTodo() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 400, 200, '#fff2cf', 0.5)}${lomaLuz(420, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `<rect class="ev-fondo" x="-60" y="250" width="480" height="320" fill="#ead7b0"/>${suelo(566, '#c8a272')}`)}
    ${capa(3, `${mesaBaja(14, 520, 110)}${hogaza(44, 514, 16)}${hogaza(80, 512, 15)}${hogaza(110, 515, 13)}<ellipse cx="62" cy="498" rx="16" ry="6" fill="#c0843f"/>${jarra(100, 520, 36, '#c7b49a')}${mesaBaja(236, 520, 110)}<ellipse cx="290" cy="518" rx="24" ry="6" fill="#d9c6a2" stroke="#a98562" stroke-width="2"/>${ent(0.3, persona({ x: 180, y: 610, s: 2.05, ropa: '#6f8f6a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abajo', luz: true }))}`)}`;
}

/** Epafrodito llega al cuarto de Pablo y le pone en las manos un bulto envuelto en tela: lo que le enviaron (Fil 4:18). */
function regaloEnvuelto() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 360, 190, '#fff2cf', 0.45)}${bruma(250, 60, '#f3e3bf', 0.4)}`)}
    ${capa(2, `${cuartoPreso()}`)}
    ${capa(3, `${ent(0.2, persona({ x: 96, y: 604, s: 1.85, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 262, y: 594, s: 1.9, ropa: '#6f8f6a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece', voltea: true }))}${ent(0.5, `<g transform="translate(176,546)"><ellipse cx="0" cy="14" rx="20" ry="4" fill="#000" opacity=".15"/><path d="M-20,12 Q-24,-10 -6,-14 Q0,-18 6,-14 Q24,-10 20,12 Q0,18 -20,12 Z" fill="#e2cfa6"/><path d="M-12,-8 Q0,0 12,-8" stroke="#b99468" stroke-width="2" fill="none"/><path d="M-5,-14 Q0,-26 5,-14 Q0,-10 -5,-14 Z" fill="#c9a572"/><path d="M-6,-14 L-10,-22 M6,-14 L10,-22" stroke="#b99468" stroke-width="3" stroke-linecap="round"/></g>`)}`)}`;
}

// ================================================================== COLOSENSES
/** Epafras enseña a unos que escuchan sentados; al lado, un árbol con fruto que crece: el evangelio da fruto y crece (Col 1:6-7). */
function epafrasEnsena() {
  const p = PALETAS.dia;
  const fruta = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="#c9503a"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(296, 522, 44, '#6b8a46', '#5b4130')}${fruta(272, 440)}${fruta(300, 430)}${fruta(322, 452)}${fruta(284, 462)}${fruta(312, 412)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.2, persona({ x: 74, y: 604, s: 1.9, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece' }))}${ent(0.5, persona({ x: 196, y: 604, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo', voltea: true }))}${ent(0.8, persona({ x: 256, y: 612, s: 1.35, ropa: '#5a7a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', postura: 'sentado', brazos: 'abajo', voltea: true }))}`)}`;
}

/** El cielo con sol, luna y estrellas, y la tierra con montes, río y un árbol; una luz baja desde arriba: todo fue creado por él y para él (Col 1:15-17). */
function todoCreadoLuz() {
  const p = PALETAS.alba;
  const luna = `<circle cx="294" cy="218" r="22" fill="#f4f1e4"/><circle cx="304" cy="212" r="19" fill="#c8c3dc"/>`;
  return `${cielo(p)}${capa(1, `${estrellas(26, 5, 330)}${astro(70, 236, 28, p.astro)}${luna}${nube(190, 300, 1)}${rayo(180, -30, 180, 600, 70, 210, '#fff2cf', 0.5)}${lomaLuz(430, 60, 0.012, 1, '#a58aa0', 1.25)}`)}
    ${capa(2, `${lomaLuz(480, 40, 0.016, 4, '#b99468', 1.2)}<path class="ev-fondo" d="M-60,540 Q60,520 180,540 T420,540 L420,600 Q300,584 180,600 T-60,600 Z" fill="#7fb0c8"/>${bruma(486, 60, '#f6d9b0', 0.45)}`)}
    ${capa(3, `${suelo(600, '#8fae62')}${arbol(70, 600, 44, '#5f8a3e', '#5b4130')}${arbol(300, 604, 36, '#6b8a46', '#5b4130')}`)}`;
}

/** Un árbol con sus raíces hondas y abiertas bajo la tierra: arraigados y sobreedificados en él (Col 2:6-7). */
function plantaRaices() {
  const p = PALETAS.dia;
  const raiz = (d, g) => `<path d="${d}" stroke="#6a4a2c" stroke-width="${g}" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${rayo(180, -30, 180, 470, 100, 220, '#fff2cf', 0.4)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `<rect class="ev-fondo" x="-60" y="470" width="480" height="180" fill="#b08758"/><path d="M-60,470 L420,470" stroke="#8a6a3a" stroke-width="4"/>${arbol(180, 470, 66, '#6b8a46', '#5b4130')}`)}
    ${capa(3, `${raiz('M180,472 Q176,520 150,552 Q130,574 96,586', 7)}${raiz('M180,472 Q184,524 214,556 Q238,576 272,588', 7)}${raiz('M180,472 Q180,540 178,598', 8)}${raiz('M162,520 Q130,528 100,520', 4)}${raiz('M200,524 Q236,530 266,520', 4)}${raiz('M150,552 Q132,566 120,596', 4)}${raiz('M214,556 Q230,574 244,600', 4)}`)}`;
}

/** Un camino que sube hacia una luz entre las nubes, y dos personas que lo andan mirando hacia arriba (Col 3:1-2). */
function miraArriba() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 250, 200, '#fff2cf', 0.75)}${astro(180, 250, 30, p.astro)}${rayo(180, -30, 180, 520, 110, 300, '#fff2cf', 0.5)}${nube(80, 270, 1.1)}${nube(290, 300, 1.2)}`)}
    ${capa(2, `${lomaLuz(480, 50, 0.011, 2, '#c79373', 1.2)}${camino(70, 280, 650, 168, 196, 380, '#e2c895')}${nube(182, 378, 1.5, '#fffaf0', 0.95)}${bruma(470, 60, '#f6d9b0', 0.5)}`)}
    ${capa(3, `${ent(0.3, `<g class="marcha" style="--dx:6px">${persona({ x: 136, y: 598, s: 1.9, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abajo', inclina: -6 })}${persona({ x: 232, y: 612, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', inclina: -6 })}</g>`)}`)}`;
}

/** Tres personas con ropa clara y, delante, un montón de telas dobladas de colores: vestíos de misericordia, bondad, humildad y amor (Col 3:12-14). */
function vestidosAmor() {
  const p = PALETAS.dia;
  const tela = (x, y, w, c) => `<rect x="${x}" y="${y}" width="${w}" height="12" rx="5" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="4" rx="2" fill="${tono(c, 1.2)}"/>`;
  return `${cielo(p)}${capa(1, `${halo(180, 380, 220, '#fff2cf', 0.5)}${lomaLuz(420, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `<rect class="ev-fondo" x="-60" y="260" width="480" height="310" fill="#ead7b0"/>${suelo(566, '#c8a272')}`)}
    ${capa(3, `${ent(0.2, persona({ x: 46, y: 604, s: 1.8, ropa: '#e8d9b4', manto: '#d9a531', piel: PIEL[2], tocado: 'velo', tela: '#f6ecd4', brazos: 'abajo' }))}${ent(0.4, persona({ x: 316, y: 604, s: 1.8, ropa: '#dfe8d4', manto: '#8a9ad9', piel: PIEL[4], tocado: 'turbante', tela: '#f6ecd4', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}${ent(0.6, persona({ x: 150, y: 612, s: 2.2, ropa: '#f4ead2', manto: '#e2a050', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', brazos: 'abajo', luz: true }))}${tela(226, 598, 56, '#e0a098')}${tela(222, 586, 64, '#a8c9a0')}${tela(228, 574, 52, '#e8c872')}`)}`;
}

/** Un hombre pone ladrillos en un muro y una mujer lleva una jarra, a su tarea, con una luz suave: todo, de corazón (Col 3:23). */
function trabajoCorazon() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${rayo(180, -30, 180, 540, 140, 300, '#fff2cf', 0.4)}${lomaLuz(430, 28, 0.011, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(500, '#c9a06c')}${muroLadrillo(30, 440, 120, 128)}<rect x="24" y="432" width="132" height="12" fill="#b99468"/>`)}
    ${capa(3, `${suelo(568, '#b8895c')}${ent(0.2, persona({ x: 184, y: 606, s: 1.85, ropa: '#8a6a2a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'carga', objeto: 'ladrillo', voltea: true }))}${ent(0.5, persona({ x: 290, y: 608, s: 1.8, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'jarra', voltea: true }))}`)}`;
}

/** Pablo, con una cadena del puño a la pared, escribe con su propia mano sobre un rollo en una mesa baja (Col 4:3, 4:18). */
function pabloFirmaCarta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(190, 340, 190, '#fff2cf', 0.45)}${bruma(250, 60, '#f3e3bf', 0.4)}`)}
    ${capa(2, `${cuartoPreso()}${argolla(44, 468)}`)}
    ${capa(3, `${cadena(146, 566, 52, 478, 9)}${ent(0.3, persona({ x: 118, y: 596, s: 1.95, ropa: '#7a6a9a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe' }))}${mesaBaja(196, 556, 120)}<g transform="translate(250,550)"><rect x="-34" y="-6" width="68" height="12" fill="#efe1bd"/><path d="M-26,-2 L22,-2 M-26,2 L10,2" stroke="#b99468" stroke-width="1.4"/><rect x="-40" y="-9" width="8" height="18" rx="4" fill="#8a5a33"/><rect x="32" y="-9" width="8" height="18" rx="4" fill="#8a5a33"/></g>`)}`;
}

/** Dos hombres caminan juntos por un camino hacia un pueblo: Tíquico y Onésimo, enviados a los colosenses (Col 4:7-9). */
function tiquicoOnesimoCamino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(280, 250, 24, p.astro)}${lomaLuz(430, 34, 0.011, 1, '#c79373', 1.2)}${casitas(210, 440, 6, '#e6cfa6', 8)}${bruma(448, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c9a06c')}${camino(-30, 190, 650, 250, 296, 460, '#e2c895')}${arbol(40, 510, 32, '#7a8a52', '#5b4130')}`)}
    ${capa(3, `${ent(0.2, `<g class="marcha" style="--dx:12px">${persona({ x: 112, y: 600, s: 1.85, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abajo' })}${persona({ x: 204, y: 612, s: 1.9, ropa: '#a5503a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo' })}</g>`)}`)}`;
}

export const ARTES_FILIPENSES_COLOSENSES = {
  'pablo-ora-preso': pabloOraPreso,
  'se-humilla-siervo': seHumillaSiervo,
  'toda-rodilla': todaRodilla,
  'corre-al-blanco': correAlBlanco,
  'oracion-paz-guarda': oracionPazGuarda,
  'contento-todo': contentoTodo,
  'regalo-envuelto': regaloEnvuelto,
  'epafras-ensena': epafrasEnsena,
  'todo-creado-luz': todoCreadoLuz,
  'planta-raices': plantaRaices,
  'mira-arriba': miraArriba,
  'vestidos-amor': vestidosAmor,
  'trabajo-corazon': trabajoCorazon,
  'pablo-firma-carta': pabloFirmaCarta,
  'tiquico-onesimo-camino': tiquicoOnesimoCamino,
};
