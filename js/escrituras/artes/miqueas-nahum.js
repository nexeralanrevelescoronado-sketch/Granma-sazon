// Dibujos de Miqueas y Nahúm (dic 2026): cada uno muestra la escena de su pasaje (Moreset, los campos perdidos, el monte de la casa del Señor,
// el arado y la vid, Belén, lo que Dios pide, el mar profundo; Nahúm en su visión, el refugio, el mensajero, el yugo roto, el estanque de Nínive).
// Cada arte dice en scripts/datos/escrituras/artes/miqueas-nahum.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, polvo, tono, persona, palma, arbol, muralla, casitas, agua, bruma, lomaLuz, nubeGloria, oveja, racimo, jarra, juncos } from '../trazos.js';

/** Miqueas, de un pueblo chico del campo de Judá, con su rollo entre casitas y olivos (Miq 1:1). */
function miqueasMoreset() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 240, 24, p.astro)}${lomaLuz(430, 34, 0.011, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}${casitas(30, 474, 5, '#ead7b0', 21)}${casitas(206, 480, 5, '#e4cfa6', 9)}${arbol(322, 524, 34, '#7a8a52', '#5b4130')}${arbol(14, 530, 28, '#74844c', '#5b4130')}`)}
    ${capa(3, `${suelo(560, '#b08758')}${ent(0.3, persona({ x: 100, y: 614, s: 1.9, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}${ent(0.6, persona({ x: 238, y: 620, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', objeto: 'jarra' }))}${ent(0.9, persona({ x: 304, y: 626, s: 1, ropa: '#e0b04f', piel: PIEL[0], tocado: 'pelo', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una familia junto a su casa y su campo; un hombre poderoso señala ese campo que quiere para él (Miq 2:1-2). */
function campoQuitado() {
  const p = PALETAS.tarde;
  let surcos = '';
  for (let i = 0; i < 6; i++) surcos += `<path d="M${112 + i * 6},${542 - i * 12} L${292 - i * 6},${540 - i * 12}" stroke="#7a6a38" stroke-width="2.4"/>`;
  const casa = `<rect x="14" y="452" width="104" height="90" fill="#ead7b0"/><rect x="82" y="452" width="36" height="90" fill="#d9c39a"/><path d="M6,452 L66,420 L126,452 Z" fill="#c8a07a"/><rect x="48" y="496" width="26" height="46" fill="#7a5a44"/><rect x="24" y="470" width="18" height="16" fill="#7a5a44"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 290, 24, p.astro)}${lomaLuz(430, 36, 0.011, 1, '#a46d51', 1.2)}${bruma(450, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(500, '#b08a58')}<path d="M126,500 L300,498 L340,552 L110,556 Z" fill="#a99a52"/>${surcos}${casa}${arbol(348, 522, 26, '#6f8148', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#a07650')}${ent(0.3, persona({ x: 52, y: 612, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2c1d12', brazos: 'cara' }))}${ent(0.6, persona({ x: 108, y: 616, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abrazo' }))}${ent(0.8, persona({ x: 142, y: 624, s: 1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}${ent(1.1, persona({ x: 318, y: 610, s: 1.75, ropa: '#8a4a7a', manto: '#e2b33f', piel: PIEL[5], tocado: 'turbante', tela: '#f1e6c8', brazos: 'senala', voltea: true }))}`)}`;
}

/** El monte de la casa del Señor, por encima de los collados; muchos pueblos suben por su camino (Miq 4:1-2). */
function monteCasaSenor() {
  const p = PALETAS.alba;
  const ropas = ['#3f5e78', '#a5503a', '#6b6a3a', '#7a5a8a', '#4a6a7a', '#c07a3a'];
  const camino = 'M130,596 Q40,532 140,482 Q250,440 176,392 Q130,356 190,318';
  const chicos = [[132, 586, 0], [92, 540, 1], [150, 488, 2], [206, 438, 3], [174, 396, 4], [182, 346, 5]];
  return `${cielo(p)}${capa(1, `${halo(190, 250, 190, '#fff3d9', 0.5)}${lomaLuz(470, 40, 0.012, 2, '#c79373', 1.15)}${lomaLuz(500, 30, 0.02, 4, '#b2806a', 1.15)}${bruma(486, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,560 L100,420 L160,320 L220,320 L280,420 L420,560 L420,640 Z" fill="#bd9372"/><path d="M220,320 L280,420 L420,560 L420,640 L250,640 L248,470 Z" fill="#a67d5e"/>
      <path d="${camino}" stroke="#ecd8aa" stroke-width="9" fill="none" stroke-linecap="round"/>
      <rect x="156" y="288" width="68" height="34" fill="#f1e3c2"/><rect x="200" y="288" width="24" height="34" fill="#dccaa0"/><path d="M150,288 L190,268 L230,288 Z" fill="#cfae7a"/><path d="M176,322 L176,302 Q190,288 204,302 L204,322 Z" fill="#ffd58a"/>${halo(190, 304, 70, '#ffe3a0', 0.55)}${rayo(190, 230, 190, 330, 30, 60, '#fff2cf', 0.45)}
      ${chicos.map(([x, y, k]) => persona({ x, y, s: 0.42, ropa: ropas[k], piel: PIEL[k], tocado: k % 2 ? 'velo' : 'turbante', tela: '#efe3c8', brazos: 'abajo' })).join('')}`)}
    ${capa(3, `${suelo(574, '#b08758')}<g class="marcha" style="--dx:10px">${[[44, 618, '#3f5e78', 0, 'turbante'], [112, 606, '#a5503a', 3, 'velo'], [250, 610, '#6b6a3a', 4, 'turbante'], [318, 620, '#7a5a8a', 2, 'velo']].map(([x, y, ropa, k, tocado], i) => ent(0.3 + i * 0.15, persona({ x, y, s: 1.5, ropa, piel: PIEL[k], tocado, tela: '#efe3c8', barba: tocado === 'turbante' ? '#2c1d12' : null, brazos: i === 1 ? 'senala' : 'abajo', objeto: i === 3 ? '' : '' }))).join('')}</g>`)}`;
}

/** Un arado y una hoz descansan; cada uno se sienta bajo su vid y bajo su higuera, sin que nadie lo asuste (Miq 4:3-4). */
function vidHiguera() {
  const p = PALETAS.dia;
  const hojas = [30, 52, 76, 100, 124, 148].map((x, i) => `<circle cx="${x}" cy="${474 + (i % 2) * 8}" r="${15 + (i % 3) * 2}" fill="${i % 2 ? '#5f7c41' : '#6f8e4a'}"/>`).join('');
  const uvas = [44, 82, 120, 144].map((x, i) => racimo(x, 500 + (i % 2) * 8, 0.5)).join('');
  const higos = [[250, 458], [278, 450], [302, 462], [262, 480], [292, 484], [318, 476]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="6.4" fill="#a8708f"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 230, 24, p.astro)}${lomaLuz(420, 34, 0.011, 2, '#d6b285', 1.15)}${bruma(440, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#aab070')}<rect x="20" y="470" width="8" height="120" fill="#6e4a30"/><rect x="150" y="470" width="8" height="120" fill="#6e4a30"/><rect x="18" y="466" width="144" height="8" fill="#7a5a38"/>${hojas}${uvas}${arbol(286, 560, 58, '#6a8a48', '#5b4130')}${higos}`)}
    ${capa(3, `${suelo(570, '#9a9e62')}<path d="M164,610 L210,566" stroke="#7a5a38" stroke-width="6" stroke-linecap="round"/><path d="M210,566 L224,540" stroke="#7a5a38" stroke-width="5" stroke-linecap="round"/><path d="M156,612 L184,612 L176,598 Z" fill="#b6b6ac"/><path d="M230,610 Q262,590 236,552" stroke="#c4c4ba" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M234,612 L236,598" stroke="#7a5a38" stroke-width="6" stroke-linecap="round"/>${ent(0.3, persona({ x: 62, y: 616, s: 1.7, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', postura: 'sentado', brazos: 'abajo' }))}${ent(0.7, persona({ x: 266, y: 618, s: 1.65, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo' }))}`)}`;
}

/** Belén, un pueblo pequeño entre las lomas de Judá, y un pastor que cuida a su rebaño (Miq 5:2-4; Mt 2:6). */
function belenPequena() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(298, 250, 22, p.astro)}${lomaLuz(400, 60, 0.009, 1, '#c79373', 1.15)}${casitas(8, 392, 3, '#e0c8a0', 4)}${casitas(250, 372, 3, '#dcc49c', 8)}${lomaLuz(440, 44, 0.014, 4, '#b8866a', 1.15)}${bruma(456, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#b99a6e')}<path class="ev-fondo" d="M40,540 Q120,440 190,430 Q270,440 330,540 Z" fill="#cfae80"/>${casitas(132, 480, 3, '#ead7b0', 14)}${casitas(180, 476, 3, '#e4cfa6', 6)}${casitas(106, 516, 3, '#ead7b0', 31)}${casitas(206, 520, 3, '#e0c8a0', 12)}${arbol(84, 536, 20, '#7a8a52', '#5b4130')}${arbol(306, 540, 22, '#74844c', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#a68558')}${oveja(58, 614, 1.7)}${oveja(120, 626, 1.35, false, '#efe4d0')}${oveja(332, 630, 1.1, true)}${ent(0.4, persona({ x: 232, y: 614, s: 1.95, ropa: '#6b5a3a', manto: '#9a7a4a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2c1d12', brazos: 'ofrece', objeto: 'baston', voltea: true, luz: true }))}`)}`;
}

/** Hacer justicia, amar misericordia y caminar humilde con Dios: la balanza, el pan compartido y quien camina con la frente baja (Miq 6:8). */
function justiciaHumilde() {
  const p = PALETAS.dia;
  const balanza = `<rect x="28" y="568" width="68" height="40" fill="#cdb894"/><rect x="28" y="568" width="68" height="8" fill="#e0d0b0"/><rect x="59" y="478" width="6" height="92" fill="#7a5a38"/><rect x="22" y="474" width="80" height="6" fill="#7a5a38"/><path d="M26,480 L12,522 M26,480 L40,522 M98,480 L84,522 M98,480 L112,522" stroke="#7a5a38" stroke-width="1.6" fill="none"/><path d="M8,522 Q26,544 44,522 Z" fill="#dcae45"/><path d="M80,522 Q98,544 116,522 Z" fill="#dcae45"/><circle cx="62" cy="470" r="6" fill="#dcae45"/>`;
  return `${cielo(p)}${capa(1, `${astro(220, 250, 24, p.astro)}${lomaLuz(430, 34, 0.011, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}<path d="M396,640 Q300,560 230,520 Q180,500 120,492" stroke="#e2c898" stroke-width="22" fill="none" stroke-linecap="round" opacity=".7"/>${arbol(176, 526, 26, '#7a8a52', '#5b4130')}`)}
    ${capa(3, `${suelo(570, '#b08758')}${rayo(322, -20, 322, 580, 40, 110, '#fff2cf', 0.4)}${balanza}${ent(0.4, persona({ x: 148, y: 614, s: 1.65, ropa: '#3f7a78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.7, persona({ x: 218, y: 624, s: 1.35, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo' }))}${ent(1, persona({ x: 322, y: 616, s: 1.75, ropa: '#6b6a3a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo', inclina: 9, voltea: true, luz: true }))}`)}`;
}

/** Dios perdona y echa nuestros pecados a lo profundo del mar: piedritas que caen al agua honda (Miq 7:18-19). */
function pecadosMar() {
  const p = PALETAS.alba;
  const piedra = (x, y, r, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a7a68" opacity="${o}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.35)}" fill="#b8a890" opacity="${o}"/>`;
  const onda = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${f1(rx * 0.26)}" fill="none" stroke="#e6f2f6" stroke-width="2.2" opacity=".8"/><ellipse cx="${x}" cy="${y}" rx="${f1(rx * 0.55)}" ry="${f1(rx * 0.14)}" fill="none" stroke="#e6f2f6" stroke-width="1.6" opacity=".7"/>`;
  return `${cielo(p)}${capa(1, `${astro(250, 330, 26, p.astro)}${rayo(250, 330, 250, 620, 40, 220, '#fff2cf', 0.3)}${agua(412, '#a8cbd8', 140)}${bruma(414, 40, '#fbe9cc', 0.6)}`)}
    ${capa(2, `${agua(486, '#74a6bd', 200)}`)}
    ${capa(3, `${agua(552, '#4f819c', 160)}${onda(250, 574, 42)}${onda(302, 606, 30)}${piedra(222, 520, 5)}${piedra(246, 548, 4.4)}${piedra(300, 592, 3.6, 0.55)}${piedra(260, 622, 3.2, 0.4)}<path class="ev-fondo" d="M-60,640 L-60,540 Q30,516 130,552 Q170,572 188,640 Z" fill="#b69a74"/><path d="M-60,640 L-60,590 Q40,572 120,600 L150,640 Z" fill="#9a8260"/>${ent(0.3, persona({ x: 96, y: 546, s: 1.85, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', luz: true }))}${ent(0.7, persona({ x: 30, y: 556, s: 1.2, ropa: '#e0b04f', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo' }))}`)}`;
}

/** Nahúm, con su rollo, mira desde su pueblo la ciudad grande de Nínive a lo lejos: la visión que Dios le dio (Nah 1:1). */
function nahumVision() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(70, 260, 24, p.astro)}${lomaLuz(440, 30, 0.012, 3, '#c79373', 1.15)}${casitas(176, 420, 14, '#c9a9a6', 5)}${muralla(184, 452, 196, 38, '#b99aa2', true)}${bruma(458, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(500, '#b99a6e')}${casitas(14, 520, 5, '#ead7b0', 17)}${arbol(300, 540, 26, '#74844c', '#5b4130')}${lomaLuz(548, 14, 0.02, 1, '#a68558', 1.1)}`)}
    ${capa(3, `${suelo(574, '#a07650')}${ent(0.3, persona({ x: 166, y: 614, s: 2, ropa: '#4a6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}`)}`;
}

/** La ciudad de Nínive: llena como un estanque, con sus muros y sus riquezas; y después, con el estanque seco y en silencio (Nah 2:8-10). */
function ciudadNinive(vacia) {
  const p = vacia ? PALETAS.alba : PALETAS.dia;
  const agua1 = vacia
    ? `<ellipse cx="180" cy="584" rx="150" ry="28" fill="#c9a77a"/><ellipse cx="180" cy="584" rx="136" ry="21" fill="#a98a64"/><path d="M80,580 L110,586 L96,596 M170,574 L190,584 L182,596 L204,598 M250,582 L270,576 L282,590" stroke="#7a5e40" stroke-width="2" fill="none"/><ellipse cx="136" cy="590" rx="18" ry="4.4" fill="#a8c4cf"/>${juncos(30, 70, 592, 22, 7, '#b8a064')}${juncos(290, 330, 592, 22, 11, '#b8a064')}`
    : `<ellipse cx="180" cy="584" rx="150" ry="28" fill="#c9a77a"/><ellipse cx="180" cy="584" rx="138" ry="22" fill="#6fa7bf"/><path d="M90,578 l34,0 M150,590 l40,0 M226,580 l36,0" stroke="#bfe0ea" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>${juncos(30, 70, 592, 22, 7)}${juncos(290, 330, 592, 22, 11)}`;
  return `${cielo(p)}${capa(1, `${astro(vacia ? 70 : 296, 240, 22, p.astro)}${lomaLuz(430, 34, 0.011, 2, vacia ? '#c79373' : '#d6b285', 1.15)}${bruma(446, 80, vacia ? '#f6d9b0' : '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(520, vacia ? '#c0a074' : '#c8a272')}${casitas(46, 446, 12, '#e4cfa6', 4)}${muralla(30, 520, 300, 72, '#d9c39a', true)}${palma(344, 540, 100)}${palma(14, 544, 84, '#617b43')}`)}
    ${capa(3, `${suelo(566, '#b08758')}${agua1}`)}`;
}
const ninivEstanque = () => ciudadNinive(false);
const estanqueVacio = () => ciudadNinive(true);

/** Dios, un refugio fuerte: nubes grandes arriba y, abajo, una fortaleza de piedra con la puerta encendida y gente a salvo (Nah 1:3, 7). */
function refugioFuerte() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${nubeGloria(90, 262, 230, '#b6bccf')}${nubeGloria(290, 226, 210, '#a6aec6')}${nubeGloria(190, 330, 270, '#ccd0de')}${rayo(190, 340, 190, 560, 60, 150, '#fff2cf', 0.3)}${lomaLuz(470, 30, 0.012, 2, '#8c5458', 1.2)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-20,540 L60,480 L110,470 L250,470 L310,480 L380,540 L420,640 Z" fill="#a08670"/><path d="M250,470 L310,480 L380,540 L420,640 L270,640 Z" fill="#8a7260"/>${muralla(104, 524, 152, 62, '#d4bc94', false)}<rect x="104" y="440" width="22" height="84" fill="#bda57c"/><rect x="234" y="440" width="22" height="84" fill="#bda57c"/><path d="M162,524 L162,488 Q180,462 198,488 L198,524 Z" fill="#ffd58a"/>${halo(180, 506, 110, '#ffd58a', 0.6)}`)}
    ${capa(3, `${suelo(572, '#a08868')}${ent(0.3, persona({ x: 112, y: 616, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo' }))}${ent(0.6, persona({ x: 176, y: 622, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abrazo', luz: true }))}${ent(0.8, persona({ x: 206, y: 628, s: 1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}${ent(1, persona({ x: 268, y: 616, s: 1.55, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', barba: '#d8d2c4', objeto: 'baston', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Sobre los montes, los pies del mensajero que trae buenas nuevas y pregona la paz; abajo, el pueblo levanta las manos (Nah 1:15; Ro 10:15). */
function mensajeroMontes() {
  const p = PALETAS.alba;
  const gente = [[44, 552, '#a5503a', 'velo'], [88, 560, '#3f5e78', 'turbante'], [286, 556, '#7a5a8a', 'velo'], [326, 548, '#6b6a3a', 'turbante']];
  return `${cielo(p)}${capa(1, `${astro(296, 250, 24, p.astro)}${lomaLuz(392, 70, 0.008, 1, '#c79373', 1.2)}${lomaLuz(446, 46, 0.013, 3, '#b2806a', 1.15)}${bruma(462, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#b99a6e')}${casitas(20, 534, 4, '#ead7b0', 9)}${casitas(268, 536, 4, '#e4cfa6', 15)}${gente.map(([x, y, ropa, tocado], k) => persona({ x, y, s: 0.62, ropa, piel: PIEL[k + 1], tocado, tela: '#efe3c8', brazos: 'arriba' })).join('')}`)}
    ${capa(3, `<path class="ev-fondo" d="M-60,640 L-60,586 Q40,556 128,560 Q210,566 270,610 L280,640 Z" fill="#a9876a"/><path d="M128,560 Q210,566 270,610 L280,640 L190,640 Q170,590 128,560 Z" fill="#8f6e54"/><g class="marcha" style="--dx:12px">${ent(0.3, persona({ x: 130, y: 558, s: 1.95, ropa: '#e0b04f', manto: '#c07a3a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', brazos: 'arriba', luz: true }))}</g>${polvo(14, 5, 20, 340, 300, 520, '#fff6dc')}`)}`;
}

/** Judá celebra: el yugo que pesaba quedó roto en el suelo, y las familias levantan las manos junto al pan y la jarra (Nah 1:13, 15). */
function yugoRotoFiesta() {
  const p = PALETAS.dia;
  const mitad = (x, y, rot, largo) => `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="0" y="-4" width="${largo}" height="8" rx="3" fill="#8a5a33"/><rect x="0" y="-4" width="${largo}" height="3" fill="#a87848"/></g>`;
  const yugo = `${mitad(14, 590, -8, 46)}${mitad(70, 596, 10, 44)}<path d="M26,594 Q24,614 38,614 Q52,614 50,590" stroke="#8a5a33" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M88,598 Q86,618 100,618 Q114,618 112,600" stroke="#8a5a33" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${lomaLuz(420, 34, 0.011, 2, '#d6b285', 1.15)}${casitas(16, 412, 5, '#ead7b0', 3)}${bruma(440, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${casitas(210, 486, 5, '#e4cfa6', 19)}${arbol(334, 530, 30, '#7a8a52', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#b08758')}${yugo}${jarra(252, 612, 30, '#b8693f')}<ellipse cx="214" cy="610" rx="12" ry="5" fill="#c98f4c"/>${racimo(294, 612, 0.4)}${ent(0.3, persona({ x: 168, y: 600, s: 1.65, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'arriba', luz: true }))}${ent(0.55, persona({ x: 232, y: 596, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(0.8, persona({ x: 306, y: 600, s: 1.3, ropa: '#e0b04f', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

export const ARTES_MIQUEAS_NAHUM = {
  'miqueas-moreset': miqueasMoreset,
  'campo-quitado': campoQuitado,
  'monte-casa-senor': monteCasaSenor,
  'vid-higuera': vidHiguera,
  'belen-pequena': belenPequena,
  'justicia-humilde': justiciaHumilde,
  'pecados-mar': pecadosMar,
  'nahum-vision': nahumVision,
  'ninive-estanque': ninivEstanque,
  'estanque-vacio': estanqueVacio,
  'refugio-fuerte': refugioFuerte,
  'mensajero-montes': mensajeroMontes,
  'yugo-roto-fiesta': yugoRotoFiesta,
};
