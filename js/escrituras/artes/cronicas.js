// Dibujos de 1 y 2 Crónicas (dic 2026): la adoración, el templo y la esperanza. Cada uno dibuja lo que cuenta su pasaje
// (qué muestra y a qué versículos corresponde está en scripts/datos/escrituras/artes/cronicas.json).
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, tienda, arbol, casitas, bruma, lomaLuz, nubeGloria, arca, ondas, columna, muralla, jarra, lampara, estandarte, palma } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de este archivo
/** Trompeta recta con su campana, desde la boquilla (x, y), girada `rot` grados. */
function trompeta(x, y, rot = -30, s = 1) {
  return `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><path d="M0,-1.6 L44,-1.6 L44,1.6 L0,1.6 Z" fill="#d9ac3a"/><path d="M44,-1.8 L62,-9 L62,9 L44,1.8 Z" fill="#e8c25a"/><ellipse cx="62" cy="0" rx="2.4" ry="9" fill="#b98a26"/><circle cx="2" cy="0" r="3" fill="#b98a26"/></g>`;
}
/** Un platillo dorado (címbalo). */
const platillo = (x, y, r = 9) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.55)}" fill="#e2b33f" transform="rotate(-25 ${x} ${y})"/><ellipse cx="${x}" cy="${y}" rx="${f1(r * 0.35)}" ry="${f1(r * 0.2)}" fill="#a87a1f" transform="rotate(-25 ${x} ${y})"/>`;
/** Tronco cortado visto de frente (la punta redonda con sus anillos). */
const tronco = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a5a38"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.62)}" fill="#a97648"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.28)}" fill="#8a5a38"/>`;
/** Bloque de piedra labrada. */
const bloque = (x, y, w, h, c = '#b9b2a2') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="${f1(h * 0.22)}" fill="${tono(c, 1.18)}"/><rect x="${f1(x + w * 0.78)}" y="${y}" width="${f1(w * 0.22)}" height="${h}" fill="${tono(c, 0.82)}"/>`;
/** Barra de oro (o de plata si se cambia el color). */
const barra = (x, y, w = 26, c = '#e2b33f') => `<path d="M${x},${y} L${x + w},${y} L${x + w - 4},${y - 9} L${x + 4},${y - 9} Z" fill="${c}"/><path d="M${x + 4},${y - 9} L${x + w - 4},${y - 9} L${x + w - 6},${y - 11} L${x + 6},${y - 11} Z" fill="${tono(c, 1.3)}"/>`;
/** Hoja grande de rollo abierta con renglones, para que se vea cuánto dice. */
function hojaRollo(x, y, w, h, renglones = 6, color = '#efe1bd') {
  let l = '';
  for (let i = 0; i < renglones; i++) l += `<path d="M${f1(x - w / 2 + 8)},${f1(y - h / 2 + 12 + i * ((h - 24) / Math.max(1, renglones - 1)))} L${f1(x + w / 2 - 8 - (i % 3) * 7)},${f1(y - h / 2 + 12 + i * ((h - 24) / Math.max(1, renglones - 1)))}" stroke="#8a6a3e" stroke-width="2.2" stroke-linecap="round"/>`;
  return `<rect x="${f1(x - w / 2)}" y="${f1(y - h / 2)}" width="${w}" height="${h}" fill="${color}"/><rect x="${f1(x - w / 2 - 4)}" y="${f1(y - h / 2 - 5)}" width="${w + 8}" height="9" rx="4" fill="#8a5a33"/><rect x="${f1(x - w / 2 - 4)}" y="${f1(y + h / 2 - 4)}" width="${w + 8}" height="9" rx="4" fill="#8a5a33"/>${l}`;
}
/** Persona con túnica de lino blanco (levita o sacerdote). */
const lino = (o) => persona({ ropa: '#efe9da', tocado: 'turbante', tela: '#f6efe0', ...o });

// ------------------------------------------------------------------ 1 CRÓNICAS
/** Un rollo largo de nombres: la familia de Adán en adelante; una abuela y un niño lo leen a la luz de la lámpara (1 Cr 1–9). */
function genealogiaRollo() {
  const p = PALETAS.adentro, r = azar(7);
  const nodo = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#b98a4a"/><circle cx="${x}" cy="${y}" r="2.4" fill="#efe1bd"/>`;
  const rama = (x1, y1, x2, y2) => `<path d="M${x1},${y1} L${x1},${f1((y1 + y2) / 2)} L${x2},${f1((y1 + y2) / 2)} L${x2},${y2}" stroke="#8a6a3e" stroke-width="2" fill="none"/>`;
  let arbolFam = `${nodo(180, 268)}`;
  [120, 180, 240].forEach((x) => { arbolFam += rama(180, 268, x, 304) + nodo(x, 304); [-22, 22].forEach((d) => { arbolFam += rama(x, 304, x + d, 340) + nodo(x + d, 340); }); });
  let nombres = '';
  for (let k = 0; k < 10; k++) {
    const y = 380 + k * 17;
    for (const x0 of [84, 190]) { const w = 40 + r() * 52; nombres += `<circle cx="${x0}" cy="${y}" r="2.6" fill="#b98a4a"/><path d="M${x0 + 8},${y} L${f1(x0 + 8 + w)},${y}" stroke="#7a5a38" stroke-width="3.2" stroke-linecap="round"/>`; }
  }
  return `${cielo(p)}${capa(1, `${halo(52, 300, 190, '#ffcf7a', 0.5)}<rect x="-60" y="240" width="480" height="10" fill="#3b2d23"/>${lampara(30, 330, 1.25)}`)}
    ${capa(2, `${suelo(580, '#2e251e')}<rect x="66" y="236" width="228" height="330" fill="#efe1bd"/><rect x="66" y="236" width="228" height="26" fill="#e3d2a6"/><rect x="58" y="226" width="244" height="14" rx="7" fill="#8a5a33"/><rect x="58" y="558" width="244" height="14" rx="7" fill="#8a5a33"/><circle cx="58" cy="233" r="8" fill="#a97648"/><circle cx="302" cy="233" r="8" fill="#a97648"/><circle cx="58" cy="565" r="8" fill="#a97648"/><circle cx="302" cy="565" r="8" fill="#a97648"/>${arbolFam}${nombres}${halo(180, 400, 190, '#ffe3a0', 0.28)}`)}
    ${capa(3, `${suelo(596, '#241c16')}${ent(0.4, persona({ x: 36, y: 618, s: 1.75, ropa: '#6a4a5a', manto: '#d8c79c', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'senala' }))}${ent(0.8, persona({ x: 326, y: 620, s: 1.45, ropa: '#4a6a5a', piel: PIEL[1], tocado: 'pelo', voltea: true, brazos: 'senala' }))}`)}`;
}

/** Todo Israel se junta con David en Hebrón y los ancianos lo ungen rey (1 Cr 11:1-3). */
function davidHebron() {
  const p = PALETAS.alba;
  const gente = [[34, 536, '#6a4a5a', 'velo'], [74, 546, '#4a5a7a', 'turbante'], [286, 544, '#8a4a36', 'turbante'], [326, 536, '#5a6a4a', 'velo'], [250, 552, '#7a5a44', 'turbante'], [110, 552, '#3f5e78', 'turbante']];
  return `${cielo(p)}${capa(1, `${astro(76, 290, 28, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#c79373', 1.15)}${casitas(210, 400, 5, '#e6d0a6', 17)}${casitas(-10, 410, 4, '#ddc698', 4)}${bruma(430, 76, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(478, '#b98a60')}${arbol(60, 520, 54, '#6f8a52', '#5b4130')}${arbol(318, 524, 58, '#6f8a52', '#5b4130')}${gente.map(([x, y, ropa, t], k) => persona({ x, y, s: 0.8, ropa, piel: PIEL[(k + 1) % 6], tocado: t, tela: '#e0d1b2', barba: t === 'turbante' ? '#2a1c12' : null, brazos: 'arriba' })).join('')}`)}
    ${capa(3, `${suelo(584, '#a77c4a')}${ent(0.3, persona({ x: 190, y: 614, s: 1.95, ropa: '#8c3b3b', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', brazos: 'abajo', luz: true }))}${ent(0.7, `${persona({ x: 112, y: 616, s: 1.7, ropa: '#3f5e78', manto: '#6a4a2c', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d3c6', brazos: 'arriba' })}<g transform="translate(150,470) rotate(40)">${jarra(0, 0, 40, '#b98a4a')}</g><path d="M170,480 Q182,488 190,500" stroke="#d9c04a" stroke-width="4" fill="none" stroke-linecap="round"/>${persona({ x: 268, y: 618, s: 1.7, ropa: '#a5503a', manto: '#4a5a72', piel: PIEL[4], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d3c6', brazos: 'arriba', voltea: true })}${persona({ x: 38, y: 626, s: 1.45, ropa: '#5a6a4a', piel: PIEL[5], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d3c6', brazos: 'arriba' })}${persona({ x: 332, y: 628, s: 1.45, ropa: '#6a4a5a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true })}`)}`)}`;
}

/** Los levitas llevan el arca sobre los hombros, con barras, y David va delante con alegría (1 Cr 15:25-28). */
function arcaLevitas() {
  const p = PALETAS.dia;
  const lejos = [[40, 520], [78, 526], [286, 524], [326, 518]];
  return `${cielo(p)}${capa(1, `${astro(280, 250, 28, p.astro)}${rayo(280, 250, 180, 520, 40, 160, '#fff2cf', 0.22)}${lomaLuz(414, 24, 0.012, 3, '#d6b285', 1.15)}${casitas(10, 392, 5, '#ead7b0', 9)}${bruma(430, 70, '#f6e3bf', 0.5)}`)}
    ${capa(2, `${suelo(472, '#c8a06a')}<g class="marcha" style="--dx:8px">${lejos.map(([x, y], k) => persona({ x, y, s: 0.8, ropa: ['#6a4a5a', '#4a5a7a', '#8a4a36', '#5a6a4a'][k], piel: PIEL[k + 1], tocado: k % 2 ? 'velo' : 'turbante', tela: '#e0d1b2', brazos: 'arriba' })).join('')}</g>${ondas(40, 470, 2, 1)}${ondas(320, 470, 2, -1)}`)}
    ${capa(3, `${suelo(582, '#b0834f')}${ent(0.3, `${lino({ x: 100, y: 616, s: 1.7, piel: PIEL[1], barba: '#2a1c12', brazos: 'arriba' })}${lino({ x: 262, y: 616, s: 1.7, piel: PIEL[4], barba: '#2a1c12', brazos: 'arriba', voltea: true })}<path d="M68,526 L296,526" stroke="#6a4a2c" stroke-width="5" stroke-linecap="round"/><path d="M76,538 L288,538" stroke="#6a4a2c" stroke-width="4" stroke-linecap="round" opacity=".7"/>${arca(182, 530, 1.95)}`)}${ent(0.8, `${persona({ x: 322, y: 632, s: 1.5, ropa: '#efe9da', manto: '#c98a3f', piel: PIEL[0], tocado: 'corona', brazos: 'arriba', voltea: true, luz: true })}${persona({ x: 36, y: 632, s: 1.45, ropa: '#efe9da', piel: PIEL[3], tocado: 'turbante', tela: '#f6efe0', brazos: 'baja', objeto: 'arpa' })}`)}`)}`;
}

/** Los levitas cantores alaban delante de la tienda del arca: arpas, platillos y trompetas (1 Cr 16:4-6; 25:6). */
function levitasCantan() {
  const p = PALETAS.dia;
  const s = 1.6;
  // manos en alto (brazos 'arriba'): a ±19·s del cuerpo y 65·s arriba de los pies
  const mano = (x, y, lado) => [f1(x + lado * 19 * s), f1(y - 65 * s)];
  const [a1x, a1y] = mano(52, 614, -1), [a2x, a2y] = mano(52, 614, 1), [t1x, t1y] = mano(308, 614, -1);
  return `${cielo(p)}${capa(1, `${astro(78, 270, 26, p.astro)}${lomaLuz(420, 24, 0.012, 1, '#d6b285', 1.15)}${bruma(430, 64, '#f6e3bf', 0.5)}`)}
    ${capa(2, `${suelo(474, '#c6a06c')}${tienda(180, 520, 200, 150, '#7a5a3e', true)}${arca(180, 524, 0.8)}${ondas(142, 440, 2, -1)}${ondas(218, 440, 2, 1)}`)}
    ${capa(3, `${suelo(584, '#b0834f')}${ent(0.3, `${lino({ x: 52, y: 614, s, piel: PIEL[2], barba: '#2a1c12', brazos: 'arriba' })}${platillo(a1x, a1y)}${platillo(a2x, a2y)}${lino({ x: 114, y: 618, s: 1.6, piel: PIEL[0], barba: '#2a1c12', brazos: 'baja', objeto: 'arpa' })}`)}${ent(0.7, `${lino({ x: 246, y: 618, s: 1.6, piel: PIEL[3], barba: '#2a1c12', brazos: 'baja', objeto: 'arpa', voltea: true })}${lino({ x: 308, y: 614, s, piel: PIEL[5], barba: '#2a1c12', brazos: 'arriba', voltea: true })}${trompeta(t1x, t1y, 200, 0.8)}`)}`)}`;
}

/** De noche, David le cuenta al profeta Natán que él vive en casa de cedro y el arca bajo cortinas (1 Cr 17:1-2). */
function davidNatanNoche() {
  const p = PALETAS.noche;
  let vigas = '';
  for (let y = 350; y < 520; y += 14) vigas += `<path d="M-30,${y} L170,${y}" stroke="#5a3a26" stroke-width="2"/>`;
  return `${cielo(p)}${capa(1, `${estrellas(100, 33, 330)}${astro(300, 190, 16, '#f4f1e4')}${rayo(206, -30, 206, 560, 60, 200, '#fff0c8', 0.3)}${lomaLuz(452, 28, 0.012, 2, '#2c3561', 1.3)}`)}
    ${capa(2, `${suelo(500, '#232a52')}<rect x="-30" y="330" width="200" height="190" fill="#7a4e32"/>${vigas}<rect x="-40" y="318" width="220" height="16" fill="#4a2e1e"/><rect x="26" y="388" width="30" height="40" fill="#ffcf7a"/><rect x="100" y="388" width="30" height="40" fill="#ffcf7a"/>${halo(70, 408, 90, '#ffcf7a', 0.35)}<rect x="60" y="440" width="36" height="80" fill="#2a1a10"/>
      ${halo(298, 480, 70, '#ffd58a', 0.5)}${arca(298, 524, 1)}<path d="M236,524 L246,450 L276,426 L276,524 Z" fill="#7a3b3b"/><path d="M360,524 L350,450 L320,426 L320,524 Z" fill="#8a4646"/><path d="M246,450 L276,426 L320,426 L350,450 Q298,440 246,450 Z" fill="#5a2a2a"/>`)}
    ${capa(3, `${suelo(572, '#181d3c')}${ent(0.3, persona({ x: 74, y: 622, s: 1.65, ropa: '#6a3d7a', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', postura: 'sentado', brazos: 'cara' }))}${ent(0.8, persona({ x: 206, y: 620, s: 1.85, ropa: '#8a7a5a', manto: '#4a5a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d9cdb5', barba: '#d9d3c6', brazos: 'senala', luz: true }))}`)}`;
}

/** David prepara el material para el templo: piedra labrada, madera de cedro, oro y plata (1 Cr 22:2-5; 29:2). */
function davidMateriales() {
  const p = PALETAS.dia;
  let pila = '';
  [[0, 0], [1, 0], [2, 0], [3, 0], [0.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]].forEach(([i, j]) => { pila += tronco(268 + i * 22, 540 - j * 19, 11); });
  return `${cielo(p)}${capa(1, `${astro(76, 280, 26, p.astro)}${lomaLuz(430, 22, 0.012, 2, '#d6b285', 1.15)}<path d="M200,418 Q250,370 330,372 Q380,374 420,420 Z" fill="#c9a574"/>${halo(300, 380, 100, '#fff2c0', 0.55)}${bruma(436, 60, '#f6e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c6a06c')}${bloque(-10, 488, 70, 42)}${bloque(52, 504, 56, 28, '#c4bba8')}${bloque(-4, 462, 52, 28, '#c4bba8')}${pila}${tronco(268, 559, 11)}${tronco(290, 559, 11)}${tronco(312, 559, 11)}${tronco(334, 559, 11)}`)}
    ${capa(3, `${suelo(590, '#b0834f')}${ent(0.3, persona({ x: 178, y: 620, s: 1.85, ropa: '#8c3b3b', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', brazos: 'senala' }))}${ent(0.7, `${persona({ x: 58, y: 626, s: 1.55, ropa: '#7a5a44', piel: PIEL[4], tocado: 'turbante', tela: '#e0d1b2', barba: '#2a1c12', postura: 'rodillas', brazos: 'baja' })}${bloque(86, 600, 40, 26, '#cfc6b2')}<rect x="270" y="594" width="74" height="38" fill="#7a4e32"/><rect x="270" y="594" width="74" height="9" fill="#9a6a42"/>${barra(278, 594)}${barra(306, 594)}${barra(292, 585, 26, '#c9d2dc')}`)}`)}`;
}

/** Todos dan con alegría y David bendice a Dios de rodillas: todo es tuyo (1 Cr 29:6-14). */
function davidOraTuyo() {
  const p = PALETAS.alba;
  const gente = [[30, 520, '#6a4a5a'], [70, 530, '#4a5a7a'], [110, 522, '#8a4a36'], [250, 524, '#5a6a4a'], [292, 530, '#7a5a44'], [332, 520, '#3f5e78']];
  let joyas = '';
  [['#e2b33f', 0], ['#c23b3b', 1], ['#3f8f5a', 2], ['#2e5f9e', 3], ['#e2b33f', 4], ['#7a4aa0', 5], ['#e2b33f', 6]].forEach(([c, i]) => { joyas += `<circle cx="${40 + i * 11}" cy="${f1(612 - (i % 3) * 5)}" r="6" fill="${c}"/><circle cx="${38 + i * 11}" cy="${f1(610 - (i % 3) * 5)}" r="1.8" fill="#fff" opacity=".6"/>`; });
  return `${cielo(p)}${capa(1, `${halo(180, 150, 230, '#fff0c8', 0.55)}${rayo(180, -40, 180, 520, 60, 260, '#fff2cf', 0.3)}${lomaLuz(430, 24, 0.012, 2, '#c79373', 1.15)}${bruma(440, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(484, '#b98a60')}${gente.map(([x, y, ropa], k) => persona({ x, y, s: 0.85, ropa, piel: PIEL[(k + 2) % 6], tocado: k % 2 ? 'velo' : 'turbante', tela: '#e0d1b2', brazos: 'arriba', barba: k % 2 ? null : '#2a1c12' })).join('')}`)}
    ${capa(3, `${suelo(584, '#a77c4a')}${ent(0.3, persona({ x: 190, y: 622, s: 2, ropa: '#3b4a7a', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', postura: 'rodillas', brazos: 'arriba', luz: true }))}${ent(0.7, `${joyas}<g transform="translate(236,614) scale(1.7)">${barra(0, 0)}${barra(28, 0)}${barra(14, -9, 26, '#c9d2dc')}</g>${jarra(334, 622, 44, '#c7a46a')}${persona({ x: 52, y: 636, s: 1.35, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' })}`)}`)}`;
}

// ------------------------------------------------------------------ 2 CRÓNICAS
/** Jerusalén se queda atrás de noche: el pueblo es llevado lejos, juntos, hacia Babilonia (2 Cr 36:18-20). */
function destierroCamino() {
  const p = { cielo: ['#252a58', '#c9806a'], lejos: '#5a3f58', medio: '#3a2a44', cerca: '#241a30', astro: '#ffe8c4' };
  const fila = [[286, 596, 1.55, '#8a4a36', 'turbante', false], [236, 590, 1.65, '#4a5a7a', 'velo', true], [190, 600, 1.4, '#6a6a3a', 'turbante', false], [150, 612, 1.8, '#7a4a5a', 'velo', true]];
  return `${cielo(p)}${capa(1, `${estrellas(60, 12, 260)}${astro(290, 250, 18, p.astro)}${lomaLuz(430, 30, 0.01, 3, '#5a3f58', 1.2)}${bruma(446, 80, '#e8a37a', 0.45)}`)}
    ${capa(2, `${lomaLuz(500, 26, 0.012, 1, '#3a2a44', 1.15)}${ent(0.2, muralla(-30, 520, 150, 66, '#8a6a74', true))}${casitas(130, 500, 4, '#8a6a74', 6)}${halo(40, 470, 80, '#ffb06a', 0.28)}<path d="M40,520 Q140,540 220,560 Q300,582 420,640 L420,720 L-60,720 L-60,590 Z" fill="#6a4a54" opacity=".55"/>`)}
    ${capa(3, `${suelo(630, '#241a30')}<g class="marcha" style="--dx:12px">${fila.map(([x, y, s, ropa, t, voltea], k) => ent(0.3 + k * 0.15, persona({ x, y, s, ropa, piel: PIEL[k + 1], tocado: t, tela: '#cfc3ab', barba: t === 'turbante' ? '#2a1c12' : null, brazos: k % 2 ? 'carga' : 'abajo', voltea })) ).join('')}${ent(1, persona({ x: 322, y: 604, s: 1.15, ropa: '#5a6a4a', piel: PIEL[5], tocado: 'pelo', brazos: 'abajo' }))}</g>`)}`;
}

/** El templo lleno de la nube de la gloria de Dios; cantores, sacerdotes y pueblo se inclinan (2 Cr 5:13-14; 7:1-3). */
function temploNubeGloria() {
  const p = { cielo: ['#f6dfa8', '#f0b878'], lejos: '#d6b285', medio: '#c09461', cerca: '#9a6f44', astro: '#fffaf0' };
  return `${cielo(p)}${capa(1, `${halo(180, 330, 260, '#fff2c8', 0.6)}${rayo(180, 330, 180, 600, 120, 340, '#fff6d6', 0.35)}${lomaLuz(440, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(450, 70, '#f6e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c6a06c')}<rect x="70" y="340" width="220" height="170" fill="#e7cf9c"/><rect x="70" y="340" width="220" height="12" fill="#f3e2b4"/><rect x="62" y="330" width="236" height="14" fill="#c9a96a"/><rect x="270" y="344" width="20" height="166" fill="#cdb284"/><rect x="156" y="424" width="48" height="86" fill="#3a281c"/><rect x="160" y="428" width="40" height="82" fill="#fff0c0"/>${columna(118, 510, 18, 150, '#c98a3f', '#9a6a2c')}${columna(242, 510, 18, 150, '#c98a3f', '#9a6a2c')}<path d="M48,540 L312,540 L330,560 L30,560 Z" fill="#f0e0b6"/><path d="M60,520 L300,520 L312,540 L48,540 Z" fill="#e3cf9c"/>${nubeGloria(182, 346, 290, '#fbf4e6')}${nubeGloria(180, 520, 110, '#fbf4e6')}`)}
    ${capa(3, `${suelo(598, '#b0834f')}${ent(0.3, `${lino({ x: 40, y: 618, s: 1.5, piel: PIEL[1], barba: '#2a1c12', brazos: 'cara' })}${lino({ x: 322, y: 620, s: 1.5, piel: PIEL[4], barba: '#2a1c12', brazos: 'cara', voltea: true })}`)}${ent(0.7, `${persona({ x: 112, y: 628, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora' })}${persona({ x: 252, y: 630, s: 1.55, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora', voltea: true })}`)}`)}`;
}

/** De noche, Dios le responde a Salomón junto a la casa que acaba de edificar: si mi pueblo se humilla (2 Cr 7:12-14). */
function salomonNochePromesa() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(110, 31, 360)}${halo(180, 140, 220, '#ffe9b8', 0.45)}${rayo(180, -40, 180, 560, 56, 260, '#fff0c8', 0.38)}${lomaLuz(450, 26, 0.012, 1, '#2c3561', 1.3)}`)}
    ${capa(2, `${suelo(496, '#232a52')}<rect x="92" y="400" width="176" height="104" fill="#3a4270"/><rect x="86" y="392" width="188" height="12" fill="#4a5282"/>${[118, 242].map((x) => `<rect x="${x - 7}" y="404" width="14" height="100" fill="#58608f"/>`).join('')}<rect x="162" y="440" width="36" height="64" fill="#3a2e22"/><rect x="165" y="443" width="30" height="61" fill="#ffd58a"/>${halo(180, 470, 80, '#ffcf7a', 0.35)}${palma(50, 500, 110, '#2f4a3a', '#2a2f4a')}${palma(318, 502, 100, '#2f4a3a', '#2a2f4a')}`)}
    ${capa(3, `${suelo(570, '#181d3c')}${ent(0.3, persona({ x: 180, y: 620, s: 2.05, ropa: '#7a3d5a', manto: '#e2b33f', piel: PIEL[1], tocado: 'corona', postura: 'rodillas', brazos: 'ora', luz: true }))}${lampara(60, 616, 1.1)}${lampara(310, 616, 1.1)}`)}`;
}

/** Josafat y su pueblo salen al desierto con los cantores al frente, alabando (2 Cr 20:20-21). */
function josafatCantores() {
  const p = PALETAS.alba;
  const detras = [[40, 540], [84, 548], [128, 538], [170, 546]];
  return `${cielo(p)}${capa(1, `${astro(90, 270, 28, p.astro)}${rayo(90, 270, 260, 560, 40, 220, '#fff2cf', 0.2)}${lomaLuz(400, 36, 0.01, 4, '#c9a07a', 1.2)}${lomaLuz(450, 26, 0.014, 1, '#c79373', 1.15)}${bruma(452, 76, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${lomaLuz(520, 12, 0.02, 2, '#b98a60', 1.1)}<g class="marcha" style="--dx:10px">${detras.map(([x, y], k) => persona({ x, y, s: 0.85, ropa: ['#6a4a5a', '#4a5a7a', '#8a4a36', '#5a6a4a'][k], piel: PIEL[(k + 3) % 6], tocado: k % 2 ? 'velo' : 'turbante', tela: '#e0d1b2', barba: k % 2 ? null : '#2a1c12' })).join('')}</g>${estandarte(24, 540, 70, '#3f5e78')}${estandarte(140, 548, 70, '#a5503a')}`)}
    ${capa(3, `${suelo(590, '#b0834f')}<g class="marcha" style="--dx:10px">${ent(0.3, persona({ x: 96, y: 624, s: 1.75, ropa: '#8c3b3b', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', brazos: 'senala' }))}${ent(0.6, lino({ x: 196, y: 610, s: 1.6, piel: PIEL[2], barba: '#2a1c12', brazos: 'arriba' }))}${ent(0.8, lino({ x: 256, y: 622, s: 1.7, piel: PIEL[3], barba: '#2a1c12', brazos: 'baja', objeto: 'arpa' }))}${ent(1, lino({ x: 326, y: 616, s: 1.7, piel: PIEL[5], barba: '#2a1c12', brazos: 'arriba' }))}</g>${ondas(300, 470, 2, 1)}`)}`;
}

/** Ezequías abre de nuevo las puertas del templo y los levitas lo limpian (2 Cr 29:3-5). */
function ezequiasPuertas() {
  const p = PALETAS.alba;
  const clavos = (x, y0, h) => { let s = ''; for (let i = 0; i < 4; i++) s += `<circle cx="${x}" cy="${f1(y0 + 24 + i * (h / 4.6))}" r="3.2" fill="#d9ac3a"/>`; return s; };
  return `${cielo(p)}${capa(1, `${astro(310, 250, 24, p.astro)}${lomaLuz(420, 24, 0.012, 3, '#c79373', 1.15)}${bruma(432, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}<rect x="30" y="310" width="300" height="250" fill="#dcc08c"/><rect x="22" y="298" width="316" height="16" fill="#c9a96a"/><rect x="30" y="310" width="300" height="10" fill="#ead2a0"/><rect x="132" y="350" width="96" height="210" fill="#fff0c0"/>${halo(180, 460, 150, '#fff2c8', 0.6)}<path d="M132,350 L96,372 L96,568 L132,560 Z" fill="#6a4a2c"/><path d="M228,350 L264,372 L264,568 L228,560 Z" fill="#6a4a2c"/><path d="M96,372 L132,350 L132,560 L96,568 Z" fill="none" stroke="#4a3220" stroke-width="3"/><path d="M264,372 L228,350 L228,560 L264,568 Z" fill="none" stroke="#4a3220" stroke-width="3"/>${clavos(114, 360, 190)}${clavos(246, 360, 190)}${rayo(180, 470, 180, 640, 90, 280, '#fff6d6', 0.4)}<path d="M120,560 L240,560 L276,620 L84,620 Z" fill="#f2e2b8"/><path d="M104,590 L256,590 L268,620 L92,620 Z" fill="#e6d29c"/>`)}
    ${capa(3, `${suelo(622, '#b0834f')}${ent(0.3, persona({ x: 284, y: 640, s: 1.75, ropa: '#8c3b3b', manto: '#e2b33f', piel: PIEL[0], tocado: 'corona', brazos: 'senala', voltea: true }))}${ent(0.7, `${lino({ x: 60, y: 640, s: 1.55, piel: PIEL[3], barba: '#2a1c12', brazos: 'carga' })}${lino({ x: 130, y: 650, s: 1.4, piel: PIEL[1], barba: '#2a1c12', brazos: 'abajo' })}${lino({ x: 330, y: 650, s: 1.35, piel: PIEL[4], barba: '#2a1c12', brazos: 'ofrece', voltea: true })}`)}`)}`;
}

/** La gran Pascua de Ezequías en Jerusalén: gente de todas partes comparte el pan y celebra con gozo (2 Cr 30:1, 21-26). */
function pascuaEzequias() {
  const p = PALETAS.dia;
  const gente = [[60, 546, '#a5503a', 'velo'], [118, 552, '#4a5a7a', 'turbante'], [244, 550, '#5a6a4a', 'velo'], [300, 546, '#7a5a44', 'turbante']];
  return `${cielo(p)}${capa(1, `${astro(300, 240, 26, p.astro)}${lomaLuz(414, 26, 0.012, 2, '#d6b285', 1.15)}<g transform="translate(36,336)"><rect x="0" y="40" width="86" height="40" fill="#e0c690"/><rect x="-4" y="34" width="94" height="8" fill="#c9a96a"/>${[12, 34, 56].map((x) => `<rect x="${x}" y="42" width="8" height="38" fill="#d2b57c"/>`).join('')}</g>${bruma(434, 66, '#f6e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a06a')}${gente.map(([x, y, ropa, t], k) => persona({ x, y, s: 0.85, ropa, piel: PIEL[(k + 1) % 6], tocado: t, tela: '#e0d1b2', brazos: 'arriba', barba: t === 'turbante' ? '#2a1c12' : null })).join('')}`)}
    ${capa(3, `${suelo(584, '#b0834f')}<rect x="92" y="572" width="176" height="14" fill="#8a5a3c"/><rect x="100" y="586" width="10" height="34" fill="#6a4a2c"/><rect x="250" y="586" width="10" height="34" fill="#6a4a2c"/>${[[120, 'M'], [158, ''], [196, ''], [234, '']].map(([x]) => `<ellipse cx="${x}" cy="568" rx="17" ry="6" fill="#d9b070"/><ellipse cx="${x}" cy="566" rx="13" ry="3.6" fill="#ecc88a"/>`).join('')}${jarra(138, 572, 28, '#b98a4a')}${jarra(224, 572, 28, '#b98a4a')}${ent(0.4, `${persona({ x: 38, y: 626, s: 1.65, ropa: '#6a4a5a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'arriba' })}${persona({ x: 74, y: 648, s: 1.15, ropa: '#5a6a4a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba' })}${persona({ x: 296, y: 640, s: 1.3, ropa: '#a5503a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true })}`)}${ent(0.8, lino({ x: 340, y: 624, s: 1.55, piel: PIEL[5], barba: '#2a1c12', brazos: 'baja', objeto: 'arpa', voltea: true }))}`)}`;
}

/** Josías, muy joven, oye leer el libro de la ley que hallaron en la casa de Dios (2 Cr 34:14-19). */
function josiasLibro() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 250, '#ffcf7a', 0.4)}<rect x="-60" y="360" width="480" height="8" fill="#3b2d23"/>${[20, 70, 296, 336].map((x) => jarra(x, 360, 30, '#8f6a46')).join('')}`)}
    ${capa(2, `${suelo(574, '#2e251e')}${lampara(180, 600, 1.4)}`)}
    ${capa(3, `${suelo(598, '#241c16')}${ent(0.3, persona({ x: 62, y: 628, s: 1.5, ropa: '#7a3d6a', manto: '#e2b33f', piel: PIEL[1], tocado: 'corona', postura: 'sentado', brazos: 'abajo', inclina: -6 }))}${ent(0.7, `${persona({ x: 248, y: 628, s: 1.85, ropa: '#3f5e78', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece', voltea: true })}${halo(196, 520, 90, '#ffe3a0', 0.5)}${hojaRollo(194, 516, 66, 74, 7)}`)}${ent(1, persona({ x: 326, y: 640, s: 1.4, ropa: '#6a6a3a', manto: '#4a5a7a', piel: PIEL[4], tocado: 'turbante', tela: '#efe3c8', barba: '#d9d3c6', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Ciro deja volver al pueblo: la puerta de la ciudad abierta, con luz, y gente que regresa (2 Cr 36:22-23). */
function ciroPuertaAbierta() {
  const p = PALETAS.alba;
  const merl = (x0, x1, y) => { let s = ''; for (let x = x0; x < x1; x += 16) s += `<rect x="${x}" y="${y - 8}" width="9" height="8" fill="#cdb08a"/>`; return s; };
  return `${cielo(p)}${capa(1, `${astro(180, 300, 34, p.astro)}${rayo(180, 300, 180, 600, 70, 360, '#fff6d6', 0.32)}${lomaLuz(420, 24, 0.012, 2, '#c79373', 1.15)}${bruma(436, 76, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c69a70')}<rect x="-40" y="360" width="150" height="200" fill="#cdb08a"/><rect x="250" y="360" width="150" height="200" fill="#cdb08a"/>${merl(-40, 110, 360)}${merl(250, 400, 360)}<rect x="96" y="330" width="30" height="230" fill="#bfa27c"/><rect x="234" y="330" width="30" height="230" fill="#bfa27c"/><path d="M110,560 L110,440 Q180,360 250,440 L250,560 Z" fill="#fff0c0"/>${halo(180, 480, 140, '#fff2c8', 0.65)}<path d="M110,440 Q180,360 250,440 L262,440 Q180,336 98,440 Z" fill="#a9895e"/><path d="M110,440 L84,462 L84,570 L110,560 Z" fill="#6a4a2c"/><path d="M250,440 L276,462 L276,570 L250,560 Z" fill="#6a4a2c"/><path d="M130,560 L230,560 L300,640 L60,640 Z" fill="#f0dca8" opacity=".9"/>`)}
    ${capa(3, `${suelo(630, '#b0834f')}${ent(0.3, persona({ x: 58, y: 648, s: 1.8, ropa: '#6a3d7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'ofrece', objeto: 'rollo', luz: true }))}${ent(0.7, `<g class="marcha" style="--dx:-10px">${persona({ x: 236, y: 640, s: 1.55, ropa: '#4a5a7a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'carga', voltea: true })}${persona({ x: 284, y: 650, s: 1.15, ropa: '#a5503a', piel: PIEL[5], tocado: 'pelo', brazos: 'abajo', voltea: true })}${persona({ x: 322, y: 646, s: 1.6, ropa: '#5a6a4a', piel: PIEL[2], tocado: 'velo', tela: '#e8d6b0', brazos: 'senala', voltea: true })}</g>`)}`)}`;
}

export const ARTES_CRONICAS = {
  'genealogia-rollo': genealogiaRollo,
  'david-hebron': davidHebron,
  'arca-levitas': arcaLevitas,
  'levitas-cantan': levitasCantan,
  'david-natan-noche': davidNatanNoche,
  'david-materiales': davidMateriales,
  'david-ora-tuyo': davidOraTuyo,
  'destierro-camino': destierroCamino,
  'templo-nube-gloria': temploNubeGloria,
  'salomon-noche-promesa': salomonNochePromesa,
  'josafat-cantores': josafatCantores,
  'ezequias-puertas': ezequiasPuertas,
  'pascua-ezequias': pascuaEzequias,
  'josias-libro': josiasLibro,
  'ciro-puerta-abierta': ciroPuertaAbierta,
};
