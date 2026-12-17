// Dibujos del video «Antes de leer» de Apocalipsis (dic 2026): cada uno muestra lo que Juan dice que vio, con los colores, números y materiales
// que da el versículo. Jesús se dibuja como en los demás videos (túnica y luz, sin rostro); el Cordero, blanco, entero y de pie.
// Cada arte dice en scripts/datos/escrituras/artes/apocalipsis.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, rayo, suelo, persona, lomaLuz, bruma, agua, llama, ondas, arbol } from '../trazos.js';

const ORO = '#e2b33f', ORO_CLARO = '#f3d27a', ORO_OSCURO = '#c99a30';
const COLORES_ARCO = ['#17694a', '#238a60', '#3aa878', '#63c296', '#3aa878', '#238a60'];

/** Arco iris «semejante en el aspecto a la esmeralda»: seis bandas de verdes alrededor de (cx, cy), la mitad de arriba (Ap 4:3). */
const arcoiris = (cx, cy, r0) => COLORES_ARCO.map((c, i) => { const r = r0 - i * 9; return `<path d="M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy}" stroke="${c}" stroke-width="9" fill="none" opacity=".92"/>`; }).join('');

// Rayos cortos alrededor del respaldo: en pizarrón la luz no se ve, y sin ellos el trono parecería vacío.
const RAYOS_TRONO = `<g stroke="#c99a30" stroke-width="2.6" stroke-linecap="round">${[-160, -135, -112, -90, -68, -45, -20].map((g) => { const a = g * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return `<path d="M${f1(c * 38)},${f1(-92 + s * 38)} L${f1(c * 50)},${f1(-92 + s * 50)}"/>`; }).join('')}</g>`;

/** El trono: peldaños, asiento y respaldo de oro. No está vacío: el que está sentado se dibuja como una luz, sin figura (Ap 4:2-3; 5:6). */
function trono(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -70, 120, '#fff3cf', 0.7)}<rect x="-56" y="-10" width="112" height="10" fill="#d9c9a6"/><rect x="-44" y="-20" width="88" height="10" fill="#e6d8b8"/><rect x="-24" y="-56" width="48" height="36" fill="${ORO}"/><path d="M-26,-56 L-26,-112 Q0,-126 26,-112 L26,-56 Z" fill="${ORO_CLARO}"/><path d="M-18,-56 L-18,-106 Q0,-116 18,-106 L18,-56 Z" fill="${ORO}"/><rect x="-32" y="-72" width="9" height="26" fill="${ORO_OSCURO}"/><rect x="23" y="-72" width="9" height="26" fill="${ORO_OSCURO}"/><ellipse class="luz" cx="0" cy="-84" rx="13" ry="25" fill="#fffdf4" opacity=".92"/>${halo(0, -84, 54, '#ffffff', 0.95)}${RAYOS_TRONO}</g>`;
}

/** Una corona de oro, chica (Ap 4:10). */
const corona = (x, y, w) => `<path d="M${f1(x - w / 2)},${y} L${f1(x - w / 2)},${f1(y - w * 0.55)} L${f1(x - w / 4)},${f1(y - w * 0.3)} L${x},${f1(y - w * 0.7)} L${f1(x + w / 4)},${f1(y - w * 0.3)} L${f1(x + w / 2)},${f1(y - w * 0.55)} L${f1(x + w / 2)},${y} Z" fill="${ORO}"/><rect x="${f1(x - w / 2)}" y="${f1(y - w * 0.14)}" width="${w}" height="${f1(w * 0.14)}" fill="${ORO_OSCURO}"/>`;

/** El Cordero: blanco, entero y de pie, mirando a la derecha, con su luz (Ap 5:6). */
function cordero(x, y, s = 1) {
  const lana = [[-14, -34, 9], [-4, -40, 10], [8, -39, 10], [17, -32, 8], [-18, -24, 8], [18, -21, 8], [-6, -22, 11], [6, -22, 11]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fffaf0" stroke="#6a5c48" stroke-width="1.3"/>`).join('');
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -30, 70, '#fff3cf', 0.7)}<ellipse cx="2" cy="1" rx="24" ry="3" fill="#000" opacity=".15"/><path d="M-12,-14 L-12,0 M-5,-14 L-5,0 M8,-14 L8,0 M15,-14 L15,0" stroke="#6a5c48" stroke-width="3.2" stroke-linecap="round"/>${lana}<ellipse cx="-6" cy="-28" rx="22" ry="13" fill="#fffaf0"/><path d="M20,-40 Q26,-52 33,-46 Q40,-42 38,-34 Q36,-28 28,-28 Q20,-28 20,-40 Z" fill="#fffaf0" stroke="#6a5c48" stroke-width="1.3"/><path d="M22,-44 Q18,-52 24,-52 Q27,-48 26,-44 Z" fill="#f1e6d2" stroke="#6a5c48" stroke-width="1.1"/><circle cx="31" cy="-39" r="1.6" fill="#3b2f25"/><circle cx="-24" cy="-33" r="4" fill="#fffaf0" stroke="#6a5c48" stroke-width="1.1"/></g>`;
}

/** Una rama de palma (hojas verdes) que apunta hacia arriba desde (x, y) (Ap 7:9). */
const palmaRama = (x, y, s) => `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})" fill="#5e8f45"><path d="M0,0 L0,-34" stroke="#4f7a3a" stroke-width="2.4" stroke-linecap="round" fill="none"/>${[-26, -16, -6].map((yy, k) => `<path d="M0,${yy} Q-9,${yy - 8} -${12 - k * 2},${yy - 18} Q-4,${yy - 12} 0,${yy - 2} Z"/><path d="M0,${yy} Q9,${yy - 8} ${12 - k * 2},${yy - 18} Q4,${yy - 12} 0,${yy - 2} Z"/>`).join('')}</g>`;

/** Isla de Patmos: Juan de pie junto al mar y, detrás de él, una gran voz que llega como ondas (Ap 1:9-11). */
function patmosVoz() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `<circle cx="290" cy="232" r="26" fill="#fff3d0"/>${halo(290, 232, 90, '#fff3d0', 0.5)}${lomaLuz(452, 8, 0.02, 1, '#9cc7d6', 1.1)}${bruma(452, 40, '#f6ecd0', 0.5)}`)}
    ${capa(2, `${agua(470, '#7fb0c4', 170)}${agua(520, '#6f9db3', 120)}`)}
    ${capa(3, `<path d="M-60,640 L-60,530 Q40,490 140,520 Q220,548 292,540 Q360,532 420,566 L420,640 Z" fill="#c8a07a"/><ellipse cx="300" cy="590" rx="26" ry="9" fill="#a98660"/><ellipse cx="246" cy="600" rx="16" ry="6" fill="#b58f68"/>${ondas(40, 470, 3, 1, '#7a5a1c')}${ent(0.5, persona({ x: 140, y: 590, s: 1.8, ropa: '#8a6a4a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', brazos: 'abajo' }))}`)}`;
}

/** Siete candeleros de oro y, en medio, uno semejante al Hijo del Hombre: ropa hasta los pies, cinto de oro y cabellos blancos como la lana (Ap 1:12-14, 1:20). */
function sieteCandeleros() {
  const p = PALETAS.alba;
  const candelero = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="22" ry="4" fill="#000" opacity=".15"/><path d="M-18,0 Q-14,-12 -4,-14 L4,-14 Q14,-12 18,0 Z" fill="${ORO_OSCURO}"/><rect x="-3" y="-90" width="6" height="78" fill="${ORO}"/><rect x="-7" y="-60" width="14" height="6" fill="${ORO_CLARO}"/><rect x="-7" y="-38" width="14" height="6" fill="${ORO_CLARO}"/><path d="M-16,-96 L16,-96 L10,-86 L-10,-86 Z" fill="${ORO}"/><path d="M-12,-96 Q-12,-104 0,-104 Q12,-104 12,-96 Z" fill="${ORO_CLARO}"/>${llama(0, -102, 28, 16)}</g>`;
  // Los siete, en arco alrededor de él: el del fondo se ve por encima; se pintan de atrás hacia adelante.
  const siete = [[180, 482, 0.72], [126, 504, 0.8], [234, 504, 0.8], [78, 546, 0.92], [282, 546, 0.92], [34, 592, 1.05], [326, 592, 1.05]];
  return `${cielo(p)}${capa(1, `${halo(180, 420, 270, '#fff1c8', 0.6)}${lomaLuz(450, 30, 0.012, 2, '#c79373', 1.2)}${bruma(466, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c9a57c')}${siete.map(([x, y, s], k) => ent(0.3 + k * 0.1, candelero(x, y, s))).join('')}`)}
    ${capa(3, `${suelo(580, '#b8935f')}${ent(0.4, `${persona({ x: 180, y: 606, s: 1.8, ropa: '#f4ede0', piel: PIEL[1], tocado: 'pelo', pelo: '#f6f2e8', barba: '#f6f2e8', brazos: 'abajo', luz: true })}<g transform="translate(180,606) scale(1.8)"><rect x="-11" y="-40" width="22" height="4.2" fill="${ORO}" stroke="#7a5a1c" stroke-width="0.8"/><rect x="-1.6" y="-40" width="3.2" height="4.2" fill="#fff0b0"/></g>`)}`)}`;
}

/** Jesús de pie frente a una puerta cerrada, con la mano hacia ella: yo estoy a la puerta y llamo (Ap 3:20). */
function jesusLlamaPuerta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(90, 220, 120, '#fffaf0', 0.5)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c9a777')}<rect x="206" y="300" width="190" height="300" fill="#ddc59c"/><rect x="198" y="288" width="206" height="18" fill="#c3a67a"/><rect x="230" y="430" width="82" height="170" rx="2" fill="#8a5a33"/><path d="M230,430 Q271,396 312,430 Z" fill="#8a5a33"/><path d="M271,400 L271,600" stroke="#6a4326" stroke-width="2"/><circle cx="256" cy="520" r="3.4" fill="#d9b04a"/><circle cx="286" cy="520" r="3.4" fill="#d9b04a"/><rect x="242" y="338" width="30" height="34" fill="#4a3426"/>`)}
    ${capa(3, `${suelo(590, '#b48f60')}${ent(0.4, persona({ x: 178, y: 608, s: 2, ropa: '#f4ede0', piel: PIEL[1], tocado: 'pelo', pelo: '#f6f2e8', barba: '#f6f2e8', brazos: 'senala', luz: true }))}`)}`;
}

/** Una puerta abierta en el cielo; dentro, un trono con un arco iris alrededor y veinticuatro ancianos de blanco; sus coronas, delante del trono (Ap 4:1-4, 4:10). */
function tronoArcoiris() {
  const p = { cielo: ['#8fb3d9', '#f6e6c0'] };
  const fila = (n, x0, x1) => Array.from({ length: n }, (_, i) => f1(x0 + (x1 - x0) * i / (n - 1)));
  const anciano = (x, y, s, k) => persona({ x, y, s, ropa: '#f8f4ea', piel: PIEL[k % 6], tocado: 'pelo', pelo: '#c8c4bc', barba: '#d6d2ca', postura: 'rodillas', brazos: 'baja', inclina: 14 });
  const coronas = [fila(12, 54, 306).map((x) => corona(x, 490, 13)).join(''), fila(12, 66, 294).map((x) => corona(x, 504, 13)).join('')].join('');
  return `${cielo(p)}${capa(1, `${halo(180, 340, 250, '#fff3cf', 0.75)}${arcoiris(180, 440, 152)}`)}
    ${capa(2, `${suelo(440, '#d9c9a6')}${trono(180, 456, 1.5)}${coronas}`)}
    ${capa(3, `${suelo(512, '#c4b28e')}${ent(0.4, fila(12, 46, 314).map((x, i) => anciano(x, 562, 0.62, i)).join(''))}${ent(0.7, fila(12, 60, 300).map((x, i) => anciano(x, 606, 0.82, i + 2)).join(''))}<path d="M-20,640 L-20,244 Q180,60 380,244 L380,640 L338,640 L338,262 Q180,128 22,262 L22,640 Z" fill="#b8a584"/><path d="M22,640 L22,262 Q180,128 338,262 L338,640" fill="none" stroke="#8f7e60" stroke-width="3"/>`)}`;
}

/** Un libro enrollado y cerrado con siete sellos, en la mano del que está en el trono (la mano sale de la luz); abajo, Juan llora (Ap 5:1-4). */
function libroSieteSellos() {
  const p = { cielo: ['#8fb3d9', '#f6e6c0'] };
  const sellos = Array.from({ length: 7 }, (_, i) => { const x = f1(108 + i * 24); return `<circle cx="${x}" cy="403" r="9" fill="#b5362e"/><circle cx="${x}" cy="403" r="5.4" fill="#d9534f"/>`; }).join('');
  const rollo = `<g transform="translate(0,4)"><rect x="62" y="370" width="236" height="66" rx="33" fill="#efe1bd" stroke="#a8905e" stroke-width="2"/><path d="M92,382 L268,382" stroke="#fbf3d9" stroke-width="3" stroke-linecap="round"/><ellipse cx="74" cy="403" rx="10" ry="30" fill="#e0cfa2" stroke="#a8905e" stroke-width="2"/><path d="M74,388 Q81,403 74,418" stroke="#a8905e" stroke-width="1.6" fill="none"/><ellipse cx="286" cy="403" rx="10" ry="30" fill="#e0cfa2" stroke="#a8905e" stroke-width="2"/><path d="M286,388 Q293,403 286,418" stroke="#a8905e" stroke-width="1.6" fill="none"/><path d="M96,403 L264,403" stroke="#9c3d34" stroke-width="3"/>${sellos}</g>`;
  return `${cielo(p)}${capa(1, `${halo(330, 420, 230, '#fff3cf', 0.85)}${rayo(380, 330, 150, 470, 60, 200, '#fff8e0', 0.45)}`)}
    ${capa(2, `<path d="M360,440 L252,444 L248,474 L360,492 Z" fill="#f3ede2"/><path d="M252,442 Q238,436 216,438 L168,440 Q158,447 168,453 L216,457 Q238,461 252,472 Z" fill="#e0b48a"/><path d="M176,444 L214,446 M176,450 L212,452" stroke="#a77a52" stroke-width="1.4" fill="none"/>${rollo}`)}
    ${capa(3, `${suelo(590, '#c9b894')}${ent(0.5, persona({ x: 110, y: 616, s: 1.7, ropa: '#8a6a4a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1a10', barba: '#2a1a10', brazos: 'cara' }))}`)}`;
}

/** El Cordero, blanco y de pie, en medio del trono, con su luz y el arco iris detrás (Ap 5:5-6). */
function corderoTrono() {
  const p = { cielo: ['#8fb3d9', '#f6e6c0'] };
  return `${cielo(p)}${capa(1, `${halo(180, 330, 250, '#fff3cf', 0.8)}${arcoiris(180, 450, 140)}${rayo(180, -20, 180, 470, 50, 220, '#fff8e0', 0.4)}`)}
    ${capa(2, `${suelo(450, '#d9c9a6')}${trono(180, 470, 1.6)}`)}
    ${capa(3, `${suelo(520, '#c9b894')}${ent(0.5, cordero(180, 606, 2.6))}`)}`;
}

/** Una gran multitud de todas las naciones, con ropas blancas y palmas en las manos, delante del trono y del Cordero (Ap 7:9-10). */
function multitudPalmas() {
  const p = { cielo: ['#a9c8e8', '#f6e8c8'] };
  const gente = [[56, 598, 1.65, 0, 'pelo', '#2a1a10'], [128, 608, 1.8, 3, 'pelo-largo', '#3a2a1e'], [208, 600, 1.7, 4, 'turbante', '#2a1a10'], [288, 608, 1.75, 1, 'velo', '#2a1a10'], [96, 556, 1.3, 5, 'pelo', '#6a5a4a'], [172, 552, 1.3, 2, 'velo', '#2a1a10'], [248, 556, 1.3, 0, 'pelo-largo', '#2a1a10'], [326, 560, 1.3, 3, 'turbante', '#2a1a10']];
  return `${cielo(p)}${capa(1, `${halo(180, 300, 250, '#fff3cf', 0.8)}${rayo(180, -20, 180, 400, 60, 220, '#fff8e0', 0.4)}${trono(180, 330, 0.7)}`)}
    ${capa(2, `${suelo(336, '#d8c9a6')}${cordero(180, 424, 1.4)}`)}
    ${capa(3, `${suelo(530, '#c9b894')}${gente.map(([x, y, s, k, t, pelo], i) => ent(0.3 + i * 0.1, `${persona({ x, y, s, ropa: '#f8f4ea', piel: PIEL[k], tocado: t, tela: '#fffaf0', pelo, barba: t === 'turbante' ? pelo : null, brazos: 'arriba' })}${palmaRama(x - 19 * s, y - 65 * s, s * 0.8)}${palmaRama(x + 19 * s, y - 65 * s, s * 0.8)}`)).join('')}`)}`;
}

/** La ciudad santa, la nueva Jerusalén: muralla clara con puertas, edificios y luz propia; sin sol ni luna (Ap 21:1-3, 21:23). */
function nuevaJerusalen() {
  const p = { cielo: ['#bfe0f0', '#fdf1c9'] };
  const puerta = (x) => `<path d="M${x - 15},530 L${x - 15},488 Q${x},468 ${x + 15},488 L${x + 15},530 Z" fill="#fffdf4" stroke="${ORO}" stroke-width="3"/>`;
  const edificios = [[58, 380, 30, 80], [92, 360, 28, 100], [124, 330, 30, 130], [212, 330, 30, 130], [246, 360, 28, 100], [280, 380, 30, 80]].map(([x, y, w, h], i) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${i % 2 ? '#efd897' : '#f7e6b0'}"/><path d="M${x},${y} L${x + w / 2},${y - 14} L${x + w},${y} Z" fill="${ORO}"/>`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 400, 320, '#fff6d0', 0.85)}${rayo(180, 470, 180, -40, 80, 300, '#fff6d0', 0.4)}${lomaLuz(470, 30, 0.012, 2, '#a9d18a', 1.15)}`)}
    ${capa(2, `${edificios}<rect x="152" y="290" width="56" height="170" fill="#fbefc6"/><path d="M152,290 L180,262 L208,290 Z" fill="${ORO}"/><rect x="40" y="440" width="280" height="90" fill="#f2dfa0"/><rect x="40" y="432" width="280" height="12" fill="${ORO_CLARO}"/>${puerta(80)}${puerta(180)}${puerta(280)}`)}
    ${capa(3, `${suelo(530, '#8fc16a')}${lomaLuz(572, 14, 0.02, 1, '#7cb258', 1.15)}<path d="M162,530 L198,530 L270,640 L90,640 Z" fill="#f3e5b8"/>${ent(0.4, persona({ x: 128, y: 604, s: 1.25, ropa: '#f8f4ea', piel: PIEL[0], tocado: 'pelo', pelo: '#2a1a10', brazos: 'abajo' }))}${ent(0.7, persona({ x: 236, y: 600, s: 1.2, ropa: '#f1e3c2', piel: PIEL[3], tocado: 'velo', tela: '#fffaf0', brazos: 'abajo' }))}${ent(1, persona({ x: 184, y: 628, s: 1.5, ropa: '#e8d6b0', piel: PIEL[4], tocado: 'pelo-largo', pelo: '#2a1a10', brazos: 'senala' }))}`)}`;
}

/** Un río limpio como cristal que sale del trono, con el árbol de la vida a cada lado y doce frutos en cada uno (Ap 22:1-2). */
function rioArbolVida() {
  const p = { cielo: ['#cfe8f2', '#fdf3d2'] };
  const frutos = (x, y, r) => Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, rad = i % 2 ? 0.55 : 0.95; return `<circle cx="${f1(x + Math.cos(a) * r * 1.0 * rad)}" cy="${f1(y - r * 1.45 + Math.sin(a) * r * 0.75 * rad)}" r="5.2" fill="#f0a23b" stroke="#b8681f" stroke-width="1"/>`; }).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 240, 240, '#fff6d0', 0.8)}${lomaLuz(326, 20, 0.012, 3, '#a9d18a', 1.15)}`)}
    ${capa(2, `${suelo(322, '#9fcf78')}${trono(180, 318, 0.7)}<path d="M170,318 Q150,372 182,420 Q214,468 160,528 Q112,584 96,640 L280,640 Q268,584 250,536 Q286,470 246,420 Q204,370 190,318 Z" fill="#bfe9f2" stroke="#3a6478" stroke-width="2"/><path d="M180,332 Q168,376 204,424 Q234,470 196,530 Q160,586 150,632 M214,470 Q246,520 232,580" stroke="#e9fbff" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".9"/>`)}
    ${capa(3, `${arbol(46, 598, 44, '#4f9a4a', '#6b4a30')}${frutos(46, 598, 44)}${arbol(314, 598, 44, '#4f9a4a', '#6b4a30')}${frutos(314, 598, 44)}`)}`;
}

export const ARTES_APOCALIPSIS = {
  'patmos-voz': patmosVoz, 'siete-candeleros': sieteCandeleros, 'jesus-llama-puerta': jesusLlamaPuerta, 'trono-arcoiris': tronoArcoiris,
  'libro-siete-sellos': libroSieteSellos, 'cordero-trono': corderoTrono, 'multitud-palmas': multitudPalmas, 'nueva-jerusalen': nuevaJerusalen,
  'rio-arbol-vida': rioArbolVida,
};
