// Dibujos de 2 Pedro y 1 Juan (dic 2026): cada uno muestra la imagen que usa la propia carta o lo que el texto cuenta de quien escribe.
// Cada arte dice en scripts/datos/escrituras/artes/pedro-juan.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, tienda, arbol, casitas, rollo, lomaLuz, bruma, antorcha, estrellas } from '../trazos.js';

const mesaBaja = (x, y, w) => `<rect x="${x}" y="${y - 26}" width="${w}" height="8" fill="#a67c52"/><rect x="${x + 6}" y="${y - 18}" width="7" height="18" fill="#8a6440"/><rect x="${x + w - 13}" y="${y - 18}" width="7" height="18" fill="#8a6440"/>`;
const fruto = (x, y, c = '#d9533a') => `<circle cx="${x}" cy="${y}" r="6" fill="${c}"/><circle cx="${f1(x - 1.8)}" cy="${f1(y - 1.8)}" r="1.8" fill="${tono(c, 1.5)}"/>`;

/** Pedro, anciano, sentado escribe ante su mesa baja junto a su tienda: sabe que pronto dejará su tabernáculo y quiere dejarles memoria (2 P 1:13-15). */
function pedroTiendaCarta() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(70, 290, 24, p.astro)}${lomaLuz(420, 34, 0.012, 2, '#c79373', 1.2)}${bruma(446, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a27a')}${tienda(256, 566, 190, 150, '#a8845c', true)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${mesaBaja(52, 598, 150)}<g transform="translate(112,575)">${rollo(0, 0, 70)}</g>${ent(0.3, persona({ x: 236, y: 614, s: 2.0, ropa: '#5f7b8c', manto: '#d8c9a8', piel: PIEL[3], tocado: 'turbante', tela: '#e8e0cc', barba: '#e9e5db', postura: 'sentado', brazos: 'escribe', voltea: true }))}`)}`;
}

/** Una plantita, una planta mediana y un árbol con fruto: sumar a la fe para no quedar ociosos ni estériles (2 P 1:5-8). */
function feDaFruto() {
  const p = PALETAS.dia;
  const hoja = (x, y, a, c) => `<ellipse cx="${x}" cy="${y}" rx="11" ry="5" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`;
  const brote = `<path d="M70,600 Q72,580 70,566" stroke="#5f7a3e" stroke-width="4" fill="none" stroke-linecap="round"/>${hoja(60, 570, -30, '#7a9a4c')}${hoja(82, 566, 30, '#6f9045')}`;
  const media = `<path d="M158,604 Q160,556 156,512" stroke="#5f7a3e" stroke-width="5.5" fill="none" stroke-linecap="round"/>${hoja(142, 556, -35, '#7a9a4c')}${hoja(172, 546, 35, '#6f9045')}${hoja(142, 526, -35, '#6f9045')}${hoja(172, 518, 35, '#7a9a4c')}${hoja(158, 504, 0, '#82a352')}`;
  const frutal = `${arbol(274, 606, 70, '#6a8f46', '#6b4a30')}${[[238, 456], [276, 436], [310, 470], [262, 486], [296, 424], [226, 488], [322, 500]].map(([x, y]) => fruto(x, y)).join('')}`;
  return `${cielo(p)}${capa(1, `${astro(66, 270, 24, p.astro)}${lomaLuz(430, 30, 0.012, 3, '#d6b285', 1.15)}${casitas(10, 440, 3, '#e4cfa6', 5)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${arbol(26, 530, 24, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(580, '#9c7a4a')}${ent(0.3, brote)}${ent(0.6, media)}${ent(0.9, frutal)}`)}`;
}

/** Jesús resplandece en el monte santo y una voz llega del cielo; los que estaban con él lo ven y lo oyen (2 P 1:16-18). */
function jesusMonteLuz() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 260, '#fff3d9', 0.7)}${rayo(180, -40, 180, 520, 70, 150, '#fff8e0', 0.65)}${lomaLuz(430, 40, 0.012, 1, '#c79373', 1.2)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,560 L90,500 L180,420 L270,500 L420,560 L420,640 Z" fill="#b89472"/><path class="ev-fondo" d="M180,420 L270,500 L420,560 L420,640 L230,640 L240,500 Z" fill="#a07e5e"/>`)}
    ${capa(3, `${suelo(590, '#b8946c')}${ent(0.3, persona({ x: 180, y: 478, s: 1.9, ropa: '#fffaf0', manto: '#fff2cf', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'abajo', luz: true }))}${ent(0.7, persona({ x: 70, y: 612, s: 1.85, ropa: '#6b7f9a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'rodillas', brazos: 'cara' }))}${ent(1, persona({ x: 296, y: 614, s: 1.8, ropa: '#9a6a4a', piel: PIEL[0], tocado: 'pelo', postura: 'rodillas', brazos: 'cara', voltea: true }))}`)}`;
}

/** Una antorcha encendida en un lugar oscuro mientras sale el lucero de la mañana en el horizonte (2 P 1:19). */
function antorchaLucero() {
  const p = PALETAS.alba;
  const lucero = `${halo(270, 330, 120, '#fffbe6', 0.8)}<path d="M270,296 L276,324 L304,330 L276,336 L270,364 L264,336 L236,330 L264,324 Z" fill="#fffdf2"/>`;
  return `${cielo(p)}${capa(1, `${estrellas(26, 9, 240)}${lucero}${lomaLuz(430, 34, 0.013, 2, '#8c6a8a', 1.15)}${bruma(450, 80, '#e8b890', 0.45)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,470 L40,430 L120,500 L180,540 L420,520 L420,640 Z" fill="#6a5a7a"/><path class="ev-fondo" d="M-60,640 L-60,520 L80,500 L150,560 L420,600 L420,640 Z" fill="#54466a"/>`)}
    ${capa(3, `${suelo(596, '#4a3a5a')}<rect x="82" y="570" width="76" height="30" fill="#8a7a96"/><rect x="92" y="556" width="56" height="18" fill="#9a8aa6"/><g transform="translate(120,566)">${halo(0, -150, 120, '#ffc860', 0.6)}<path d="M-18,-92 Q-26,-126 0,-166 Q26,-126 18,-92 Z" fill="#b83a14"/>${antorcha(0, 0, 4.2)}</g>`)}`;
}

/** Un día brilla grande y, a su lado, una larga hilera de soles chicos cruza el cielo: un día es como mil años (2 P 3:8). */
function unDiaMilAnos() {
  const p = PALETAS.dia;
  let chicos = '';
  for (let i = 0; i < 18; i++) { const t = i / 17, x = 120 + t * 215, y = 330 - Math.sin(t * Math.PI) * 70; chicos += `<circle cx="${f1(x)}" cy="${f1(y)}" r="7" fill="#f2b84b"/>`; }
  return `${cielo(p)}${capa(1, `${astro(74, 330, 40, '#ffd36b')}${chicos}${lomaLuz(450, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(470, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(300, 540, 34, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(570, '#b08758')}<path d="M-20,640 Q120,584 250,600 Q330,610 400,640 Z" fill="#cfae7e"/>`)}`;
}

/** Cuatro personas, de distintas tierras, caminan por sus senderos hacia una luz en lo alto de la loma: el Señor quiere que todos vuelvan a él (2 P 3:9). */
function todosVuelven() {
  const p = PALETAS.alba;
  const sendero = (d) => `<path d="${d}" stroke="#e6c99a" stroke-width="14" fill="none" stroke-linecap="round" opacity=".85"/>`;
  return `${cielo(p)}${capa(1, `${halo(180, 360, 230, '#fff3d9', 0.8)}${lomaLuz(450, 30, 0.012, 2, '#c79373', 1.2)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,530 Q100,500 180,392 Q260,500 420,530 L420,640 Z" fill="#c9a074"/>${sendero('M30,540 Q110,500 170,404')}${sendero('M330,540 Q250,500 190,404')}${astro(180, 360, 16, '#fff6d8')}`)}
    ${capa(3, `${suelo(590, '#b8946c')}${sendero('M60,620 Q140,600 170,570')}${sendero('M300,620 Q220,600 190,570')}${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 60, y: 560, s: 1.35, ropa: '#6b7f9a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4' })}</g>`)}${ent(0.6, `<g class="marcha" style="--dx:-10px">${persona({ x: 316, y: 556, s: 1.35, ropa: '#a5503a', piel: PIEL[5], tocado: 'velo', tela: '#e8d6b0', voltea: true })}</g>`)}${ent(0.9, `<g class="marcha" style="--dx:12px">${persona({ x: 100, y: 624, s: 1.7, ropa: '#8a7a4a', piel: PIEL[4], tocado: 'pelo' })}</g>`)}${ent(1.2, `<g class="marcha" style="--dx:-12px">${persona({ x: 264, y: 622, s: 1.65, ropa: '#6a8a5a', piel: PIEL[0], tocado: 'pelo-largo', pelo: '#2a1d15', voltea: true })}</g>`)}`)}`;
}

/** Cielos nuevos y tierra nueva: una mañana clara sobre lomas verdes con árboles y flores (2 P 3:13). */
function cieloTierraNuevos() {
  const p = { cielo: ['#9fd0e8', '#fbeec8'], lejos: '#9fc58a', medio: '#7fae6c', cerca: '#5f9a55', astro: '#fff6d0' };
  const flor = (x, y, c) => `<circle cx="${x}" cy="${y}" r="6.5" fill="${c}"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff4c8"/><path d="M${x},${y + 4} L${x},${y + 14}" stroke="#4f8a45" stroke-width="2"/>`;
  return `${cielo(p)}${capa(1, `${halo(180, 360, 250, '#fff6d0', 0.8)}${rayo(180, -20, 180, 440, 60, 260, '#ffffff', 0.4)}${astro(180, 340, 26, p.astro)}${lomaLuz(450, 36, 0.011, 1, '#9fc58a', 1.2)}${lomaLuz(480, 22, 0.02, 4, '#8cbb78', 1.15)}`)}
    ${capa(2, `${suelo(500, '#7fae6c')}${arbol(70, 540, 46, '#4f9a4a', '#6b4a30')}${arbol(300, 548, 40, '#5aa552', '#6b4a30')}`)}
    ${capa(3, `${suelo(580, '#68a05a')}${[[40, 600, '#f08a9a'], [96, 618, '#f2c14e'], [150, 596, '#ffffff'], [212, 614, '#f08a9a'], [268, 598, '#f2c14e'], [322, 620, '#ffffff'], [124, 580, '#f2c14e'], [246, 584, '#f08a9a']].map(([x, y, c]) => ent(0.3 + (x % 5) * 0.12, flor(x, y, c))).join('')}`)}`;
}

/** Juan, de pelo y barba blancos, anuncia a un grupo sentado que lo escucha: lo que oímos y vimos, eso les anunciamos (1 Jn 1:1-4). */
function juanAnuncia() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(420, 30, 0.012, 3, '#d6b285', 1.15)}${casitas(20, 440, 5, '#e4cfa6', 8)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(330, 540, 34, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(570, '#b08758')}${ent(0.3, persona({ x: 100, y: 612, s: 1.9, ropa: '#e6dcc4', manto: '#8a6a44', piel: PIEL[3], tocado: 'turbante', tela: '#f1ead6', barba: '#eeeae0', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 214, y: 600, s: 1.45, ropa: '#9a5a4a', piel: PIEL[0], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', voltea: true }))}${ent(0.9, persona({ x: 286, y: 614, s: 1.55, ropa: '#6b7f9a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'sentado', voltea: true }))}${ent(1.2, persona({ x: 336, y: 600, s: 1.3, ropa: '#c9a24a', piel: PIEL[4], tocado: 'pelo', postura: 'sentado', voltea: true }))}`)}`;
}

/** Tres caminantes avanzan por un camino lleno de luz hacia el sol que sale; a los lados queda lo oscuro: Dios es luz, andar en luz (1 Jn 1:5-7). */
function andarEnLuz() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 250, '#fff3d9', 0.8)}${astro(180, 330, 30, '#fffaf0')}${rayo(180, 330, 180, 600, 40, 300, '#fff3d9', 0.55)}${lomaLuz(450, 34, 0.012, 2, '#b08a8a', 1.2)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,440 L40,400 L120,470 L150,640 Z" fill="#8c6a7a"/><path class="ev-fondo" d="M420,640 L420,440 L320,400 L240,470 L210,640 Z" fill="#8c6a7a"/><path d="M170,470 L190,470 L330,640 L30,640 Z" fill="#f3dca8"/>`)}
    ${capa(3, `${ent(0.3, `<g class="marcha" style="--dx:6px">${persona({ x: 130, y: 616, s: 1.7, ropa: '#6a8a9a', piel: PIEL[3], tocado: 'pelo', luz: true })}${persona({ x: 190, y: 624, s: 1.6, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', luz: true })}${persona({ x: 240, y: 612, s: 1.1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', luz: true })}</g>`)}`)}`;
}

/** Una persona de rodillas ora bajo la luz y, de pie a su lado, Jesucristo el justo: abogado tenemos para con el Padre (1 Jn 1:9; 2:1). */
function abogadoAntePadre() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 200, 240, '#fff3d9', 0.7)}${rayo(180, -40, 180, 560, 80, 220, '#fff3d9', 0.5)}${lomaLuz(440, 34, 0.012, 2, '#c79373', 1.2)}${bruma(460, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(510, '#c8a27a')}${arbol(330, 548, 34, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(584, '#b08758')}${ent(0.3, persona({ x: 112, y: 612, s: 1.85, ropa: '#6b7f9a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'rodillas', brazos: 'ora' }))}${ent(0.8, persona({ x: 250, y: 606, s: 1.95, ropa: '#fffaf0', manto: '#fff2cf', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'abajo', voltea: true, luz: true }))}`)}`;
}

/** Un niño, un joven fuerte y un padre de barba blanca, de pie juntos: Juan escribe a hijitos, jóvenes y padres (1 Jn 2:12-14). */
function todasLasEdades() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 260, 24, p.astro)}${lomaLuz(430, 30, 0.012, 1, '#d6b285', 1.15)}${casitas(230, 440, 4, '#e4cfa6', 11)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${arbol(36, 540, 30, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(578, '#b08758')}${ent(0.3, persona({ x: 86, y: 614, s: 1.1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.6, persona({ x: 180, y: 620, s: 1.9, ropa: '#5f8a6a', piel: PIEL[4], tocado: 'pelo', brazos: 'abajo' }))}${ent(0.9, persona({ x: 282, y: 618, s: 1.8, ropa: '#8a6a4a', manto: '#d8c9a8', piel: PIEL[0], tocado: 'turbante', tela: '#e8e0cc', barba: '#e9e5db', brazos: 'abajo' }))}`)}`;
}

/** Un hombre le da pan a otro que lo necesita, con las manos: no amar de palabra, sino de obra y en verdad (1 Jn 3:17-18). */
function daPanHermano() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(430, 30, 0.012, 2, '#d6b285', 1.15)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${casitas(14, 470, 3, '#e4cfa6', 6)}${arbol(334, 540, 30, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(574, '#b08758')}${ent(0.3, persona({ x: 112, y: 614, s: 1.9, ropa: '#5f7b8c', manto: '#d8c9a8', piel: PIEL[3], tocado: 'turbante', tela: '#e8e0cc', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.8, persona({ x: 262, y: 616, s: 1.8, ropa: '#a8946e', piel: PIEL[4], tocado: 'velo', tela: '#d8c9a8', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Una mujer y su hija, de rodillas, piden con las manos juntas y la luz las alcanza: él nos oye cuando pedimos (1 Jn 5:14). */
function oyeOracion() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${halo(180, 250, 230, '#ffe1a3', 0.65)}${rayo(180, -40, 180, 560, 70, 230, '#ffe9b8', 0.55)}${lomaLuz(440, 34, 0.012, 3, '#8c5458', 1.2)}${bruma(460, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(520, '#9a6a60')}${casitas(250, 500, 3, '#c9a08a', 4)}${arbol(36, 548, 30, '#6a7a4a', '#4a3226')}`)}
    ${capa(3, `${suelo(590, '#8a5a50')}${ent(0.3, persona({ x: 134, y: 616, s: 1.85, ropa: '#6a8a9a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora', luz: true }))}${ent(0.7, persona({ x: 232, y: 618, s: 1.2, ropa: '#e0b04f', piel: PIEL[4], tocado: 'pelo-largo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'ora', voltea: true, luz: true }))}`)}`;
}

export const ARTES_PEDRO_JUAN = {
  'pedro-tienda-carta': pedroTiendaCarta,
  'fe-da-fruto': feDaFruto,
  'jesus-monte-luz': jesusMonteLuz,
  'antorcha-lucero': antorchaLucero,
  'un-dia-mil-anos': unDiaMilAnos,
  'todos-vuelven': todosVuelven,
  'cielo-tierra-nuevos': cieloTierraNuevos,
  'juan-anuncia': juanAnuncia,
  'andar-en-luz': andarEnLuz,
  'abogado-ante-padre': abogadoAntePadre,
  'todas-las-edades': todasLasEdades,
  'da-pan-hermano': daPanHermano,
  'oye-oracion': oyeOracion,
};
