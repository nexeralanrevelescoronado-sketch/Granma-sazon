// Dibujos de Ezequiel y Daniel (dic 2026): cada uno muestra la escena de su pasaje (el río Quebar, el atalaya, el pastor, el corazón nuevo,
// el valle, el río del templo, la ciudad; la mesa del rey, la estatua, la piedra, los tres de pie, el horno, los leones, el hijo de hombre).
// Cada arte dice en scripts/datos/escrituras/artes/exilio.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, persona, arbol, columna, casitas, jarra, bruma, lomaLuz, juncos, nubeGloria, oveja, palma, ondas, ladrillos, llama, rio } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias
const corazon = (x, y, s, c, brillo = true) => `<g transform="translate(${x},${y}) scale(${s})">${brillo ? halo(0, -2, 34, '#ffd98a', 0.6) : ''}<path d="M0,12 C-22,-4 -14,-22 0,-10 C14,-22 22,-4 0,12 Z" fill="${c}"/></g>`;
const hueso = (x, y, rot, len = 34) => `<g transform="translate(${x},${y}) rotate(${rot})"><rect x="${-len / 2}" y="-2.6" width="${len}" height="5.2" rx="2.6" fill="#e9dcbc" stroke="#9a8660" stroke-width="1.2"/><circle cx="${-len / 2}" cy="-2.6" r="3.6" fill="#e9dcbc" stroke="#9a8660" stroke-width="1.2"/><circle cx="${-len / 2}" cy="2.6" r="3.6" fill="#e9dcbc" stroke="#9a8660" stroke-width="1.2"/><circle cx="${len / 2}" cy="-2.6" r="3.6" fill="#e9dcbc" stroke="#9a8660" stroke-width="1.2"/><circle cx="${len / 2}" cy="2.6" r="3.6" fill="#e9dcbc" stroke="#9a8660" stroke-width="1.2"/></g>`;
const costillas = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})" fill="none" stroke="#9a8660" stroke-width="5" stroke-linecap="round"><path d="M0,0 L0,-26"/><path d="M0,-6 Q16,-8 18,2 M0,-14 Q18,-16 20,-4 M0,-22 Q16,-24 18,-12"/><path d="M0,-6 Q-16,-8 -18,2 M0,-14 Q-18,-16 -20,-4 M0,-22 Q-16,-24 -18,-12"/></g><g transform="translate(${x},${y}) scale(${s})" fill="none" stroke="#e9dcbc" stroke-width="2.6" stroke-linecap="round"><path d="M0,0 L0,-26"/><path d="M0,-6 Q16,-8 18,2 M0,-14 Q18,-16 20,-4 M0,-22 Q16,-24 18,-12"/><path d="M0,-6 Q-16,-8 -18,2 M0,-14 Q-18,-16 -20,-4 M0,-22 Q-16,-24 -18,-12"/></g>`;
const leon = (x, y, s = 1, voltea = false) => `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="0" cy="1" rx="34" ry="3.4" fill="#000" opacity=".16"/><path d="M-28,-4 Q-31,-24 -12,-26 L12,-26 Q24,-26 25,-14 L25,-4 Z" fill="#c8924a"/><path d="M-27,-16 Q-38,-16 -41,-7" stroke="#a8742f" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="-41" cy="-6" r="3.4" fill="#6b4a22"/><circle cx="26" cy="-22" r="16" fill="#7a4a22"/><circle cx="27" cy="-20" r="10" fill="#d9a85c"/><ellipse cx="34" cy="-16" rx="5" ry="3.6" fill="#ecd29a"/><circle cx="24" cy="-24" r="1.4" fill="#3a2410"/><path d="M33,-14 L37,-14" stroke="#6b4a22" stroke-width="1.4" stroke-linecap="round"/><circle cx="17" cy="-33" r="3.4" fill="#7a4a22"/><ellipse cx="30" cy="-3" rx="9" ry="3.6" fill="#d9a85c"/><ellipse cx="6" cy="-3" rx="8" ry="3.4" fill="#d9a85c"/></g>`;
const pez = (x, y, s = 1, voltea = false) => `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><path d="M-12,0 Q-2,-8 10,0 Q-2,8 -12,0 Z" fill="#f0c75e"/><path d="M10,0 L18,-6 L18,6 Z" fill="#e0a83e"/><circle cx="-7" cy="-1" r="1.3" fill="#3a2410"/></g>`;
const piedraBrilla = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -14, 52, '#fff3cf', 0.6)}<path d="M-20,0 L-24,-12 L-14,-26 L6,-30 L22,-18 L24,0 Z" fill="#c9c3b4"/><path d="M6,-30 L22,-18 L24,0 L10,0 L12,-16 Z" fill="#a39d8e"/><path d="M-14,-26 L-4,-14 L-8,0" stroke="#8a8474" stroke-width="1.6" fill="none"/></g>`;

// ================================================================== EZEQUIEL

/** Junto al río Quebar, lejos de casa: una gran nube con resplandor y ruedas de luz; Ezequiel se postra (Ez 1:1-4, 1:26-28; 3:15). */
function quebarGloria() {
  const p = PALETAS.tarde;
  const rueda = (x, y, r) => `<g class="luz"><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#b07a14" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.45)}" fill="none" stroke="#c28a1c" stroke-width="3"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = k * Math.PI / 4; return `<path d="M${f1(x + Math.cos(a) * r * 0.45)},${f1(y + Math.sin(a) * r * 0.45)} L${f1(x + Math.cos(a) * r)},${f1(y + Math.sin(a) * r)}" stroke="#b07a14" stroke-width="2.4"/>`; }).join('')}</g>`;
  return `${cielo(p)}${capa(1, `${halo(180, 320, 230, '#ffe9b0', 0.55)}${lomaLuz(450, 28, 0.012, 2, '#8c5458', 1.2)}${bruma(462, 70, '#f0b88a', 0.45)}${nubeGloria(180, 290, 330, '#f3e6d0')}${rueda(106, 348, 32)}${rueda(254, 348, 32)}${rueda(180, 380, 26)}${rayo(180, 396, 180, 560, 50, 190, '#fff0c8', 0.4)}`)}
    ${capa(2, `${suelo(494, '#a07650')}${rio(500, 56, '#5b8fa6')}${juncos(-20, 120, 504, 34, 8)}${juncos(250, 380, 504, 30, 9)}${palma(330, 496, 118)}${casitas(8, 496, 3, '#d6bf98', 5)}`)}
    ${capa(3, `${suelo(560, '#a98560')}${ent(0.3, persona({ x: 74, y: 604, s: 1.4, ropa: '#4a6a7a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', postura: 'sentado', brazos: 'baja' }))}${ent(0.6, persona({ x: 318, y: 606, s: 1.4, ropa: '#8a4a36', piel: PIEL[0], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'baja', voltea: true }))}${ent(0.9, persona({ x: 196, y: 608, s: 1.8, ropa: '#6a4a7a', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'rodillas', brazos: 'cara', inclina: 12, luz: true }))}`)}`;
}

/** El atalaya sobre la torre de la ciudad toca el shofar para avisar a tiempo (Ez 3:16-21; 33:1-9). */
function atalayaTorre() {
  const p = PALETAS.alba;
  let almenas = '';
  for (let i = 0; i < 6; i++) almenas += `<rect x="${190 + i * 14.5}" y="338" width="9" height="14" fill="#cdb08a"/>`;
  let almenasMuro = '';
  for (let i = 0; i < 14; i++) almenasMuro += `<rect x="${-20 + i * 15}" y="462" width="9" height="8" fill="#d6bf98"/>`;
  return `${cielo(p)}${capa(1, `${astro(66, 270, 24, p.astro)}${rayo(66, 270, 200, 560, 40, 220, '#fff2cf', 0.25)}${lomaLuz(420, 34, 0.011, 2, '#c79373', 1.2)}${lomaLuz(450, 22, 0.02, 4, '#b98262', 1.15)}${bruma(440, 70, '#f6d9b0', 0.5)}<path d="M296,448 Q330,462 372,500" stroke="#d9b090" stroke-width="10" fill="none" stroke-linecap="round" opacity=".6"/>`)}
    ${capa(2, `${casitas(-8, 468, 7, '#e4cfa6', 6)}<rect x="-20" y="470" width="216" height="90" fill="#d6bf98"/>${almenasMuro}<rect x="196" y="352" width="78" height="210" fill="#cdb08a"/><rect x="252" y="352" width="22" height="210" fill="#b09370"/><rect x="186" y="346" width="98" height="9" fill="#a98b62"/>${almenas}<path d="M226,448 L226,424 Q235,414 244,424 L244,448 Z" fill="#3a281c"/><path d="M226,506 L226,482 Q235,472 244,482 L244,506 Z" fill="#3a281c"/>`)}
    ${capa(3, `${suelo(556, '#c4a27a')}${ent(0.3, persona({ x: 232, y: 348, s: 1.45, ropa: '#6b6a3a', manto: '#e8dcc0', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'abajo', objeto: 'shofar' }))}${ondas(280, 258, 3, 1, '#fff0c0')}${ent(0.7, persona({ x: 84, y: 606, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#e8d6b0', barba: '#2c1d12', brazos: 'senala' }))}${ent(0.9, persona({ x: 142, y: 612, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}`)}`;
}

/** La gloria de Dios sube despacio del templo y se detiene sobre el monte del oriente; Ezequiel la mira (Ez 10:18-19; 11:22-23). */
function gloriaSale() {
  const p = PALETAS.tarde;
  const piedra = '#e6d6b4', sombra = '#c9b48c';
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}<path d="M214,560 L304,350 L336,350 L432,560 Z" fill="#8a6270"/><path d="M304,350 L336,350 L432,560 L350,560 Z" fill="#6f4c5c"/>${halo(318, 330, 100, '#fff3cf', 0.55)}${nubeGloria(318, 330, 150, '#f6ecdc')}${rayo(318, 340, 318, 520, 30, 100, '#fff2cf', 0.35)}${bruma(500, 70, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(520, '#9a7050')}<rect x="22" y="436" width="170" height="112" fill="${piedra}"/><rect x="150" y="436" width="42" height="112" fill="${sombra}"/><rect x="10" y="426" width="194" height="12" fill="#8a5a33"/><rect x="40" y="380" width="114" height="56" fill="${piedra}"/><rect x="120" y="380" width="34" height="56" fill="${sombra}"/><rect x="32" y="370" width="130" height="11" fill="#8a5a33"/><path d="M78,548 L78,480 Q106,452 134,480 L134,548 Z" fill="#6b4a33"/>${halo(106, 500, 60, '#ffe3a0', 0.35)}${nubeGloria(206, 392, 100, '#f6ecdc')}`)}
    ${capa(3, `${suelo(566, '#7e5a42')}${ent(0.4, persona({ x: 228, y: 612, s: 1.8, ropa: '#6a4a7a', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'senala', luz: true }))}${ent(0.8, persona({ x: 296, y: 616, s: 1.5, ropa: '#3f5e78', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' }))}`)}`;
}

/** El buen pastor busca a sus ovejas esparcidas y trae una de vuelta sobre sus hombros (Ez 34:11-16). */
function pastorBusca() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(404, 36, 0.011, 1, '#a9b47c', 1.15)}${oveja(52, 400, 0.5)}${oveja(300, 392, 0.46, true)}${oveja(176, 412, 0.4)}${bruma(424, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(462, '#9aa868')}${lomaLuz(470, 18, 0.02, 3, '#90a060', 1.12)}${oveja(58, 500, 0.85)}${oveja(318, 506, 0.85, true)}${oveja(256, 488, 0.7, true)}${arbol(334, 468, 30, '#55713d', '#5b4130')}`)}
    ${capa(3, `${suelo(540, '#86a05a')}${ent(0.3, oveja(78, 604, 1.5))}${ent(0.5, oveja(310, 608, 1.4, true))}${ent(0.7, persona({ x: 190, y: 608, s: 1.9, ropa: '#a5503a', manto: '#e8dcc0', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'abajo' }))}${ent(1, oveja(190, 554, 1.15))}`)}`;
}

/** Corazón nuevo: un corazón de piedra quedó atrás y Dios pone uno vivo, con su Espíritu (Ez 36:25-27). */
function corazonNuevo() {
  const p = PALETAS.dia;
  const gota = (x, y) => `<path d="M${x},${y} Q${x - 4},${y + 8} ${x},${y + 11} Q${x + 4},${y + 8} ${x},${y} Z" fill="#7fb6cf"/>`;
  return `${cielo(p)}${capa(1, `${halo(210, 200, 170, '#fff3cf', 0.5)}${rayo(210, -40, 214, 540, 60, 230, '#fff3cf', 0.45)}${lomaLuz(430, 32, 0.011, 2, '#c9b46f', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#b5a867')}${casitas(10, 486, 3, '#e4cfa6', 8)}${arbol(334, 500, 30, '#55713d', '#5b4130')}${[0, 1, 2, 3, 4].map((k) => gota(120 + k * 44, 270 + (k % 2) * 30)).join('')}`)}
    ${capa(3, `${suelo(556, '#a09a5a')}<g transform="translate(78,592) scale(1.6)"><ellipse cx="0" cy="3" rx="26" ry="4" fill="#000" opacity=".16"/><path d="M0,12 C-22,-4 -14,-22 0,-10 C14,-22 22,-4 0,12 Z" fill="#8a8a86"/><path d="M-2,-8 L4,-2 L-2,3 L3,9" stroke="#55544f" stroke-width="2" fill="none" stroke-linejoin="round"/></g><ellipse cx="30" cy="608" rx="9" ry="4" fill="#9a9690"/><ellipse cx="124" cy="612" rx="7" ry="3.4" fill="#aaa6a0"/>${ent(0.4, persona({ x: 196, y: 608, s: 1.9, ropa: '#3f5e78', manto: '#e8dcc0', piel: PIEL[5], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', luz: true }))}${ent(0.9, corazon(244, 502, 1.5, '#d94a4a'))}`)}`;
}

/** El valle de los huesos secos: a un lado los huesos, al otro un pueblo que se pone de pie cuando entra el aliento de Dios (Ez 37:1-14). */
function valleHuesos() {
  const p = PALETAS.alba;
  const viento = (d, w, o) => `<path class="luz" d="${d}" stroke="#fff7e0" stroke-width="${w}" fill="none" stroke-linecap="round" opacity="${o}"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(410, 36, 0.011, 3, '#c79373', 1.2)}${lomaLuz(440, 20, 0.02, 1, '#b98262', 1.15)}${bruma(450, 70, '#f6d9b0', 0.5)}${viento('M-20,300 C60,230 130,360 210,290 S330,250 400,210', 7, 0.7)}${viento('M10,340 C90,290 160,390 240,330 S340,300 410,270', 4, 0.55)}${viento('M-10,260 C50,220 110,300 170,250', 3, 0.5)}`)}
    ${capa(2, `${suelo(486, '#c4a27a')}${arbol(344, 500, 26, '#6a7a4a', '#5b4130')}${hueso(40, 520, -14, 30)}${hueso(96, 532, 10, 28)}${costillas(70, 548, 0.9)}`)}
    ${capa(3, `${suelo(556, '#b5906a')}${hueso(24, 586, 8, 40)}${hueso(86, 600, -18, 44)}${hueso(60, 616, 4, 38)}${costillas(100, 594, 1.1)}${hueso(104, 622, -8, 30)}${costillas(30, 618, 1)}${ent(0.3, persona({ x: 148, y: 610, s: 1.9, ropa: '#6a4a7a', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'senala', voltea: true }))}${ent(0.6, persona({ x: 312, y: 552, s: 1.05, ropa: '#4a5a7a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'arriba' }))}${ent(0.8, persona({ x: 254, y: 556, s: 1.1, ropa: '#a5503a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(1, persona({ x: 296, y: 590, s: 1.45, ropa: '#6b6a3a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba' }))}${ent(1.2, persona({ x: 232, y: 610, s: 1.55, ropa: '#e0b04f', piel: PIEL[2], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(1.2, persona({ x: 338, y: 612, s: 1.25, ropa: '#8a4a36', piel: PIEL[5], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
}

/** El río que sale del umbral del templo, crece y da vida: árboles con fruto a cada orilla y peces (Ez 47:1-12). */
function rioTemplo() {
  const p = PALETAS.alba;
  const frutal = (x, y, r) => `${arbol(x, y, r, '#4f7a3f', '#5b4130')}${[[-0.5, -1.3], [0.5, -1.35], [0, -1.8], [-0.1, -1.1], [0.7, -1.7]].map(([dx, dy]) => `<circle cx="${f1(x + dx * r)}" cy="${f1(y + dy * r)}" r="${f1(r * 0.12)}" fill="#e07a3a"/>`).join('')}`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(404, 36, 0.011, 2, '#c79373', 1.2)}${bruma(430, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9c286')}<rect x="14" y="364" width="140" height="106" fill="#e6d6b4"/><rect x="120" y="364" width="34" height="106" fill="#c9b48c"/><rect x="6" y="354" width="156" height="11" fill="#8a5a33"/><path d="M62,470 L62,420 Q84,396 106,420 L106,470 Z" fill="#6b4a33"/>${halo(84, 440, 54, '#ffe3a0', 0.4)}${frutal(34, 520, 28)}${frutal(334, 506, 30)}`)}
    ${capa(3, `${suelo(552, '#a6b46e')}<path d="M62,470 L106,470 Q130,540 190,590 Q280,650 420,640 L420,720 L130,720 Q70,600 62,470 Z" fill="#5fa8c4"/><path d="M80,490 Q96,560 150,610 M110,500 Q140,560 220,610" stroke="#2f6f8f" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"/><path d="M62,470 Q70,600 130,720 M106,470 Q130,540 190,590 Q280,650 420,640" stroke="#2f6f8f" stroke-width="3" fill="none"/>${frutal(18, 606, 34)}${frutal(346, 586, 36)}${pez(258, 600, 1.6)}${pez(318, 606, 1.3, true)}${ent(0.4, persona({ x: 200, y: 612, s: 1.8, ropa: '#6a4a7a', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece', luz: true }))}<ellipse cx="204" cy="614" rx="26" ry="5" fill="#d8eef5" opacity=".7"/>`)}`;
}

/** La ciudad de las doce puertas, con la luz en medio, y gente de todas partes que llega: el Señor está allí (Ez 48:30-35). */
function ciudadPuertas() {
  const p = PALETAS.alba;
  const puerta = (x) => `<path d="M${x - 14},510 L${x - 14},474 Q${x},452 ${x + 14},474 L${x + 14},510 Z" fill="#6b4a33"/><path d="M${x - 14},474 Q${x},452 ${x + 14},474" stroke="#e2b33f" stroke-width="3" fill="none"/>`;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 220, '#ffe9b0', 0.6)}${rayo(180, 150, 180, 440, 30, 300, '#fff2cf', 0.4)}${lomaLuz(430, 26, 0.012, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${casitas(14, 460, 5, '#e4cfa6', 4)}${casitas(210, 462, 6, '#e8d6b0', 12)}<rect x="130" y="372" width="100" height="96" fill="#f1e2bc"/><rect x="196" y="372" width="34" height="96" fill="#d6c298"/><rect x="122" y="362" width="116" height="11" fill="#e2b33f"/><path d="M164,468 L164,420 Q180,398 196,420 L196,468 Z" fill="#6b4a33"/><rect x="142" y="392" width="10" height="22" fill="#b8a27a"/><rect x="208" y="392" width="10" height="22" fill="#b8a27a"/>${halo(180, 420, 90, '#ffe08a', 0.55)}<rect x="-20" y="466" width="400" height="76" fill="#d6bf98"/><rect x="-20" y="466" width="400" height="8" fill="#b8a07a"/>${[40, 130, 230, 320].map(puerta).join('')}`)}
    ${capa(3, `${suelo(548, '#c9a77a')}${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 62, y: 604, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'senala' })}${persona({ x: 112, y: 610, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' })}</g>`)}${ent(0.6, persona({ x: 190, y: 612, s: 1.9, ropa: '#6b6a3a', piel: PIEL[5], tocado: 'pelo', brazos: 'arriba', luz: true }))}${ent(0.9, `<g class="marcha" style="--dx:-10px">${persona({ x: 268, y: 604, s: 1.6, ropa: '#6a4a7a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'senala', voltea: true })}${persona({ x: 318, y: 612, s: 1.5, ropa: '#e0b04f', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true })}</g>`)}`)}`;
}

// ================================================================== DANIEL

/** Cuatro jóvenes lejos de casa, a la mesa del palacio, piden legumbres y agua para no contaminarse (Dn 1:3-16). */
function mesaJovenes() {
  const p = PALETAS.dia;
  const plato = (x, y, c1, c2) => `<ellipse cx="${x}" cy="${y}" rx="20" ry="6" fill="#d9c9a8"/><circle cx="${x - 6}" cy="${y - 5}" r="6" fill="${c1}"/><circle cx="${x + 5}" cy="${y - 6}" r="6.4" fill="${c2}"/><circle cx="${x}" cy="${y - 9}" r="5" fill="${c1}"/>`;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 200, '#ffe9b0', 0.4)}${lomaLuz(400, 26, 0.012, 2, '#d6b285', 1.15)}`)}
    ${capa(2, `<rect x="-20" y="330" width="400" height="230" fill="#e3cfa6"/><rect x="-20" y="330" width="400" height="12" fill="#c7ae82"/><path d="M92,520 L92,400 Q132,350 172,400 L172,520 Z" fill="#f5e6c0"/><path d="M188,520 L188,400 Q228,350 268,400 L268,520 Z" fill="#f5e6c0"/>${columna(56, 560, 22, 220)}${columna(304, 560, 22, 220)}`)}
    ${capa(3, `${suelo(552, '#b08a5a')}${ent(0.3, persona({ x: 76, y: 606, s: 1.55, ropa: '#3f5e78', piel: PIEL[1], tocado: 'pelo', postura: 'sentado', brazos: 'abajo' }))}${ent(0.5, persona({ x: 146, y: 606, s: 1.55, ropa: '#a5503a', piel: PIEL[3], tocado: 'pelo', postura: 'sentado', brazos: 'ora' }))}${ent(0.7, persona({ x: 216, y: 606, s: 1.55, ropa: '#6b6a3a', piel: PIEL[0], tocado: 'pelo', postura: 'sentado', brazos: 'abajo' }))}${ent(0.9, persona({ x: 286, y: 606, s: 1.55, ropa: '#6a4a7a', piel: PIEL[5], tocado: 'pelo', postura: 'sentado', brazos: 'abajo' }))}<rect x="22" y="566" width="316" height="12" fill="#8a5a33"/><rect x="30" y="578" width="8" height="36" fill="#6b4a33"/><rect x="322" y="578" width="8" height="36" fill="#6b4a33"/>${plato(80, 566, '#5f9a45', '#e0873a')}${plato(150, 566, '#e0873a', '#5f9a45')}${plato(220, 566, '#5f9a45', '#8fb85a')}${jarra(292, 566, 30, '#b9d5e0')}${jarra(318, 566, 26, '#c7b49a')}`)}`;
}

/** El sueño: una gran estatua con cabeza de oro, pecho de plata, vientre de bronce, piernas de hierro y pies de hierro y barro; una piedra brilla a su lado (Dn 2:31-35). */
function estatuaSueno() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(60, 14, 300)}${halo(180, 400, 220, '#ffe9b8', 0.28)}${lomaLuz(470, 30, 0.012, 1, '#2c3561', 1.3)}`)}
    ${capa(2, `${suelo(520, '#3a4270')}<circle cx="180" cy="262" r="24" fill="#e2b33f"/><rect x="170" y="280" width="20" height="14" fill="#d9a531"/><path d="M134,296 L226,296 L218,370 L142,370 Z" fill="#c8ccd4"/><path d="M110,300 L134,296 L142,378 L120,380 Z M226,296 L250,300 L240,380 L218,378 Z" fill="#b6bbc4"/><path d="M142,370 L218,370 L226,426 L134,426 Z" fill="#b8793a"/><rect x="140" y="426" width="34" height="96" fill="#7c828e"/><rect x="186" y="426" width="34" height="96" fill="#7c828e"/><path d="M134,520 L176,520 L178,548 L130,548 Z" fill="#8a8f99"/><path d="M184,520 L226,520 L230,548 L182,548 Z" fill="#b5754d"/><rect x="108" y="548" width="144" height="14" fill="#6b6a82"/>`)}
    ${capa(3, `${suelo(562, '#2a3058')}${ent(0.4, persona({ x: 60, y: 610, s: 1.7, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'pelo', brazos: 'senala' }))}${ent(0.7, persona({ x: 320, y: 612, s: 1.6, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'cara', voltea: true }))}${ent(1, piedraBrilla(270, 604, 1.4))}`)}`;
}

/** La piedra cortada sin manos se hace un gran monte que llena toda la tierra: el reino que no pasa (Dn 2:34-35, 44-45). */
function piedraMonte() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 220, '#fff3cf', 0.5)}${rayo(180, 220, 180, 560, 60, 340, '#fff2cf', 0.3)}${lomaLuz(440, 40, 0.01, 2, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `<path d="M-80,570 L60,420 L120,470 L180,290 L250,430 L300,400 L440,570 Z" fill="#9a7a6a"/><path d="M180,290 L250,430 L300,400 L440,570 L240,570 L200,420 Z" fill="#7e5e50"/><path d="M180,290 L196,336 L168,332 Z" fill="#f4eee0"/>${suelo(560, '#9aa868')}${arbol(60, 568, 24, '#55713d', '#5b4130')}${arbol(318, 566, 24, '#55713d', '#5b4130')}`)}
    ${capa(3, `${suelo(584, '#86a05a')}${ent(0.3, persona({ x: 76, y: 614, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'arriba' }))}${ent(0.6, persona({ x: 290, y: 616, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true }))}${ent(0.9, persona({ x: 336, y: 612, s: 1.2, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba', voltea: true }))}${ent(1.1, piedraBrilla(180, 612, 1.1))}`)}`;
}

/** Tres amigos de pie ante la gran imagen de oro mientras todos los demás se inclinan (Dn 3:1-18). */
function tresDePie() {
  const p = PALETAS.dia;
  const inclinados = [[40, 568, 1], [96, 596, 0], [286, 594, 3], [336, 566, 2]].map(([x, y, k], i) => ent(0.3 + i * 0.1, persona({ x, y, s: 1.25, ropa: ['#6b6a3a', '#8a4a36', '#4a5a7a', '#a5503a'][i], piel: PIEL[k], tocado: i % 2 ? 'velo' : 'turbante', tela: '#e2d2b4', postura: 'rodillas', brazos: 'baja', inclina: 20, voltea: i > 1 }))).join('');
  return `${cielo(p)}${capa(1, `${astro(310, 230, 22, p.astro)}${lomaLuz(420, 30, 0.012, 2, '#d6b285', 1.15)}${bruma(440, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<g transform="translate(94,0)">${halo(86, 360, 110, '#ffe08a', 0.45)}<rect x="52" y="470" width="68" height="34" fill="#a98b62"/><path d="M64,470 L70,330 Q86,310 102,330 L108,470 Z" fill="#e2b33f"/><path d="M92,332 L108,470 L96,470 Z" fill="#b8841f"/><circle cx="86" cy="312" r="15" fill="#e2b33f"/></g>`)}
    ${capa(3, `${suelo(572, '#b08758')}${inclinados}${ent(0.5, persona({ x: 136, y: 616, s: 1.85, ropa: '#3f5e78', piel: PIEL[0], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.7, persona({ x: 190, y: 620, s: 1.85, ropa: '#a5503a', piel: PIEL[3], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.9, persona({ x: 244, y: 616, s: 1.85, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}`)}`;
}

/** En el horno de fuego van cuatro personas sueltas y sin daño, y el cuarto resplandece; el rey los mira (Dn 3:23-27). */
function hornoCuarto() {
  const p = PALETAS.tarde;
  const blancas = ['#f1ead6', '#e8dfc8', '#f4ecd8'];
  return `${cielo(p)}${capa(1, `${halo(180, 470, 220, '#ffb347', 0.4)}${lomaLuz(420, 30, 0.012, 2, '#8c5458', 1.2)}${bruma(440, 70, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(520, '#7a4f3d')}<path d="M34,566 L34,430 Q180,310 326,430 L326,566 Z" fill="#a8664a"/><path d="M250,380 Q300,400 326,430 L326,566 L270,566 Z" fill="#8a4f3a"/>${ladrillos(34, 480, 292, 86, '#a8664a', '#7a4332')}<path d="M100,566 L100,470 Q180,396 260,470 L260,566 Z" fill="#e2802e"/>${halo(180, 500, 120, '#ffd58a', 0.5)}${llama(122, 566, 62, 36)}${llama(238, 566, 66, 38)}${llama(180, 566, 50, 30)}`)}
    ${capa(3, `${suelo(566, '#6e4250')}${ent(0.3, persona({ x: 124, y: 570, s: 1.2, ropa: blancas[0], piel: PIEL[0], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.5, persona({ x: 164, y: 570, s: 1.2, ropa: blancas[1], piel: PIEL[3], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.7, persona({ x: 204, y: 570, s: 1.2, ropa: blancas[2], piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.9, persona({ x: 244, y: 570, s: 1.2, ropa: '#fffaf0', piel: PIEL[5], tocado: 'pelo', brazos: 'abajo', luz: true }))}${ent(1.1, persona({ x: 322, y: 612, s: 1.7, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[2], tocado: 'corona', brazos: 'senala', voltea: true }))}`)}`;
}

/** Daniel de rodillas entre leones tranquilos, con una luz que baja sobre él: Dios cerró la boca de los leones (Dn 6:16-23). */
function danielLeones() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${rayo(180, -40, 180, 560, 70, 280, '#fff0c8', 0.55)}${halo(180, 330, 170, '#ffe9b8', 0.4)}`)}
    ${capa(2, `${ladrillos(-20, 150, 400, 400, '#8a7a66', '#6a5b4a')}${halo(180, 400, 190, '#ffe9b8', 0.32)}${leon(104, 520, 0.9)}${leon(262, 518, 0.9, true)}`)}
    ${capa(3, `${suelo(552, '#b08a5a')}${leon(64, 604, 1.4)}${leon(306, 600, 1.4, true)}${ent(0.4, persona({ x: 184, y: 610, s: 1.95, ropa: '#4a6a7a', manto: '#e8dcc0', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#d8d2c4', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

/** Uno como hijo de hombre llega con las nubes del cielo y recibe un reino que no pasa; gente de todos los pueblos le sirve (Dn 7:9-14). */
function hijoHombre() {
  const p = PALETAS.noche;
  const gente = [[44, 612, 1.5, '#a5503a', 0, 'velo'], [112, 600, 1.4, '#3f5e78', 1, 'turbante'], [180, 612, 1.6, '#e0b04f', 3, 'pelo'], [248, 602, 1.45, '#6b6a3a', 4, 'turbante'], [316, 612, 1.5, '#6a4a7a', 5, 'velo']];
  return `${cielo(p)}${capa(1, `${estrellas(70, 21, 340)}${halo(270, 170, 190, '#fff3cf', 0.6)}${rayo(270, 60, 200, 360, 40, 150, '#fff3cf', 0.4)}<g class="luz"><circle cx="270" cy="170" r="40" fill="#f6dc8a" opacity=".55"/><circle cx="270" cy="170" r="22" fill="#fff6dc"/></g>`)}
    ${capa(2, `${nubeGloria(150, 440, 250, '#e8e4f0')}${nubeGloria(310, 360, 120, '#dcd8e8')}`)}
    ${capa(3, `${suelo(574, '#232a52')}${ent(0.4, persona({ x: 150, y: 430, s: 1.55, ropa: '#f1ead6', manto: '#e2b33f', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', luz: true }))}${gente.map(([x, y, s, ropa, k, t], i) => ent(0.8 + i * 0.12, persona({ x, y, s, ropa, piel: PIEL[k], tocado: t, tela: '#d9cdb5', barba: t === 'turbante' ? '#2a1c12' : null, brazos: 'arriba' }))).join('')}`)}`;
}

export const ARTES_EXILIO = {
  'quebar-gloria': quebarGloria, 'atalaya-torre': atalayaTorre, 'gloria-sale': gloriaSale, 'pastor-busca': pastorBusca,
  'corazon-nuevo': corazonNuevo, 'valle-huesos': valleHuesos, 'rio-templo': rioTemplo, 'ciudad-puertas': ciudadPuertas,
  'mesa-jovenes': mesaJovenes, 'estatua-sueno': estatuaSueno, 'piedra-monte': piedraMonte, 'tres-de-pie': tresDePie,
  'horno-cuarto': hornoCuarto, 'daniel-leones': danielLeones, 'hijo-hombre': hijoHombre,
};
