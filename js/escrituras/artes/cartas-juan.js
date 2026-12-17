// Dibujos de 2 Juan y 3 Juan (dic 2026): cada uno muestra lo que el texto cuenta de quien escribe (el anciano) y de quienes reciben o de quienes se nombran.
// Cada arte dice en scripts/datos/escrituras/artes/cartas-juan.json qué muestra y a qué pasajes corresponde.
import { PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, persona, arbol, rollo, lomaLuz, bruma, casitas } from '../trazos.js';

// El anciano que escribe las dos cartas: hombre mayor de pelo y barba claros (igual en las dos).
const ANCIANO = { ropa: '#6b7f9a', manto: '#d8c9a8', piel: PIEL[3], tocado: 'pelo', pelo: '#e9e5db', barba: '#e9e5db' };
// 2 Juan: la señora y sus tres hijos, iguales en todas las escenas.
const SENORA = { ropa: '#8a4a36', piel: PIEL[0], tocado: 'velo', tela: '#e8d6b0' };
const HIJO = { ropa: '#3f5e78', piel: PIEL[2], tocado: 'pelo' };
const HIJA = { ropa: '#c9a24a', piel: PIEL[4], tocado: 'pelo-largo', pelo: '#2a1d15' };
const CHICO = { ropa: '#6a8a5a', piel: PIEL[1], tocado: 'pelo' };
// 3 Juan: Gayo y los dos hermanos que van de viaje, iguales en todas las escenas.
const GAYO = { ropa: '#9a6f3a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12' };
const VIAJERO = { ropa: '#4f7a78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', objeto: 'baston', brazos: 'baja' };
const VIAJERO2 = { ropa: '#a5503a', piel: PIEL[5], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', objeto: 'baston', brazos: 'baja' };

const mesaBaja = (x, y, w) => `<rect x="${x}" y="${y - 26}" width="${w}" height="8" fill="#a67c52"/><rect x="${x + 6}" y="${y - 18}" width="7" height="18" fill="#8a6440"/><rect x="${x + w - 13}" y="${y - 18}" width="7" height="18" fill="#8a6440"/>`;
const tintero = (x, y) => `<g transform="translate(${x},${y})"><path d="M-9,0 L-8,-12 Q0,-16 8,-12 L9,0 Z" fill="#2c2a36"/><ellipse cx="0" cy="-12" rx="7" ry="2.6" fill="#14131c"/></g>`;
const pluma = (x, y) => `<g transform="translate(${x},${y})"><path d="M0,-4 L16,-46" stroke="#8a6a3a" stroke-width="3" stroke-linecap="round"/><path d="M16,-46 Q34,-60 38,-82 Q18,-72 12,-52 Z" fill="#efe6d0"/><path d="M16,-46 Q26,-62 36,-80" stroke="#c9b48c" stroke-width="1.4" fill="none"/></g>`;
const camino = (d, ancho, color) => `<path d="${d}" stroke="${color}" stroke-width="${ancho}" fill="none" stroke-linecap="round"/>`;
const casa = (x, y, w, h, color = '#e4cfa6') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/><rect x="${x}" y="${y}" width="${w}" height="10" fill="#c7ae82"/><rect x="${x + w - 26}" y="${y + 22}" width="16" height="22" fill="#8f6f4a"/>`;

/** El anciano, sentado ante una mesa baja, escribe con papel y tinta: un rollo abierto y un tintero (2 Jn 1:1; 1:12). */
function ancianoEscribe() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(80, 270, 22, p.astro)}${lomaLuz(430, 32, 0.012, 3, '#d6b285', 1.15)}${bruma(452, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${arbol(318, 544, 36, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${mesaBaja(24, 604, 210)}<g transform="translate(170,578)">${rollo(0, 0, 100)}</g>${tintero(62, 578)}${ent(0.3, persona({ x: 274, y: 618, s: 2.0, ...ANCIANO, postura: 'sentado', brazos: 'escribe', voltea: true }))}`)}`;
}

/** Una mujer con velo y tres hijos, de distintas edades, caminan juntos por un camino de luz hacia el sol: andan en la verdad (2 Jn 1:1; 1:4). */
function madreHijosLuz() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 380, 230, '#fff0c8', 0.7)}${rayo(180, 330, 180, 600, 40, 250, '#fff0c8', 0.4)}${astro(180, 370, 24, p.astro)}${lomaLuz(430, 34, 0.012, 2, '#c79373', 1.2)}${bruma(452, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c69a70')}<path d="M168,480 L192,480 L262,640 L98,640 Z" fill="#f6dfa8" opacity=".85"/>`)}
    ${capa(3, `${suelo(596, '#b5855a')}${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 132, y: 610, s: 1.9, ...SENORA })}</g>`)}${ent(0.6, `<g class="marcha" style="--dx:10px">${persona({ x: 206, y: 622, s: 1.35, ...HIJO })}</g>`)}${ent(0.9, `<g class="marcha" style="--dx:10px">${persona({ x: 252, y: 628, s: 1.15, ...HIJA })}</g>`)}${ent(1.2, `<g class="marcha" style="--dx:10px">${persona({ x: 296, y: 632, s: 0.95, ...CHICO })}</g>`)}`)}`;
}

/** La señora y sus tres hijos caminan juntos, tomando el mismo sendero: amarse unos a otros es andar según lo que Dios manda (2 Jn 1:5-6). */
function andarJuntos() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 22, p.astro)}${lomaLuz(420, 30, 0.012, 1, '#d6b285', 1.15)}${casitas(30, 440, 4, '#e4cfa6', 5)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(40, 540, 34, '#7d9a55', '#6b4a30')}${camino('M-30,566 Q120,540 220,556 T420,538', 44, '#e6cfa0')}`)}
    ${capa(3, `${suelo(580, '#b08758')}${camino('M-30,626 Q120,610 220,622 T420,606', 50, '#e6cfa0')}${ent(0.3, `<g class="marcha" style="--dx:12px">${persona({ x: 70, y: 616, s: 1.5, ...HIJO })}</g>`)}${ent(0.6, `<g class="marcha" style="--dx:12px">${persona({ x: 150, y: 620, s: 1.9, ...SENORA })}</g>`)}${ent(0.9, `<g class="marcha" style="--dx:12px">${persona({ x: 228, y: 626, s: 1.3, ...HIJA })}</g>`)}${ent(1.2, `<g class="marcha" style="--dx:12px">${persona({ x: 294, y: 630, s: 1.1, ...CHICO })}</g>`)}`)}`;
}

/** El anciano, frente a una mujer con velo y dos hijos, platica con ellos cara a cara, con una luz cálida entre todos (2 Jn 1:12). */
function visitaCaraACara() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 260, 22, p.astro)}${lomaLuz(420, 30, 0.012, 2, '#c79373', 1.2)}${casitas(24, 444, 4, '#e4cfa6', 9)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c69a70')}${arbol(330, 540, 32, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(574, '#b5855a')}${halo(180, 540, 130, '#ffe3a0', 0.45)}${ent(0.3, persona({ x: 100, y: 614, s: 1.95, ...ANCIANO, brazos: 'ofrece' }))}${ent(0.6, persona({ x: 236, y: 614, s: 1.85, ...SENORA, brazos: 'ofrece', voltea: true }))}${ent(0.9, persona({ x: 308, y: 626, s: 1.25, ...HIJA, voltea: true }))}${ent(1.1, persona({ x: 190, y: 632, s: 1.05, ...CHICO, voltea: true }))}`)}`;
}

/** El anciano, sentado junto a una mesa baja, con un tintero y una pluma sobre ella: tiene tinta y pluma, y no quiere escribir con ellas lo que prefiere decir en persona (3 Jn 1:13). */
function ancianoPluma() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(290, 300, 24, p.astro)}${lomaLuz(414, 34, 0.012, 2, '#8c5458', 1.2)}${bruma(450, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(500, '#6e4250')}${arbol(52, 540, 34, '#74855a', '#6b4a30')}`)}
    ${capa(3, `${suelo(572, '#c9a47c')}${mesaBaja(178, 604, 170)}${tintero(236, 578)}${pluma(284, 578)}${ent(0.3, persona({ x: 128, y: 618, s: 2.0, ...ANCIANO, postura: 'sentado', brazos: 'ofrece' }))}`)}`;
}

/** Gayo, de pie en la puerta abierta y encendida de su casa, recibe con la mano a dos hermanos que llegan de viaje con bastón (3 Jn 1:5-6). */
function gayoHospeda() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 270, 22, p.astro)}${lomaLuz(430, 32, 0.012, 3, '#c79373', 1.2)}${bruma(452, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${casa(-10, 380, 190, 196)}<rect x="64" y="470" width="44" height="106" fill="#4a3226"/>${halo(86, 520, 70, '#ffd98a', 0.7)}<path d="M64,576 L64,486 Q86,460 108,486 L108,576 Z" fill="#f6c453"/>`)}
    ${capa(3, `${suelo(582, '#b5855a')}${ent(0.3, persona({ x: 156, y: 612, s: 1.85, ...GAYO, brazos: 'ofrece' }))}${ent(0.7, `<g class="marcha" style="--dx:-10px">${persona({ x: 256, y: 616, s: 1.7, ...VIAJERO, voltea: true })}</g>`)}${ent(1.1, `<g class="marcha" style="--dx:-10px">${persona({ x: 316, y: 624, s: 1.6, ...VIAJERO2, voltea: true })}</g>`)}`)}`;
}

/** Los dos hermanos, con bastón, se van por el camino hacia el horizonte; atrás queda una casa con la puerta encendida: salieron por amor del nombre del Señor (3 Jn 1:6-7). */
function viajerosParten() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(250, 400, 200, '#fff0c8', 0.6)}${astro(250, 380, 22, p.astro)}${lomaLuz(440, 30, 0.012, 1, '#d6b285', 1.15)}${bruma(458, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${casa(18, 420, 90, 104)}<rect x="52" y="448" width="22" height="76" fill="#4a3226"/>${halo(63, 490, 42, '#ffd98a', 0.6)}${camino('M120,560 Q220,520 330,498', 36, '#e6cfa0')}`)}
    ${capa(3, `${suelo(590, '#b08758')}${camino('M60,640 Q170,600 270,566', 60, '#e6cfa0')}${ent(0.3, `<g class="marcha" style="--dx:14px">${persona({ x: 160, y: 612, s: 1.75, ...VIAJERO })}</g>`)}${ent(0.6, `<g class="marcha" style="--dx:14px">${persona({ x: 236, y: 590, s: 1.5, ...VIAJERO2 })}</g>`)}`)}`;
}

/** Diótrefes, con la mano en alto ante su puerta cerrada, no recibe a un hermano que llega de viaje con bastón (3 Jn 1:9-10). */
function diotrefesPuerta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 260, 22, p.astro)}${lomaLuz(430, 30, 0.012, 3, '#d6b285', 1.15)}${bruma(452, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${casa(160, 380, 220, 196)}<rect x="244" y="456" width="62" height="120" fill="#6b4a33"/><path d="M265,456 L265,576 M285,456 L285,576" stroke="#4a3226" stroke-width="2.4"/><circle cx="296" cy="520" r="3.4" fill="#e0b04f"/>`)}
    ${capa(3, `${suelo(582, '#b08758')}${ent(0.3, persona({ x: 76, y: 616, s: 1.75, ...VIAJERO }))}${ent(0.7, persona({ x: 196, y: 614, s: 1.95, ropa: '#8a4a36', manto: '#d9a531', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'senala', voltea: true }))}`)}`;
}

/** Demetrio, en el centro y con luz, rodeado de gente de pie que lo mira con las manos hacia él: todos dan testimonio de él (3 Jn 1:12). */
function demetrioTestigos() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(420, 30, 0.012, 2, '#d6b285', 1.15)}${casitas(20, 442, 4, '#e4cfa6', 6)}${bruma(450, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(332, 540, 32, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(574, '#b08758')}${halo(180, 560, 130, '#ffe3a0', 0.5)}${ent(0.3, persona({ x: 180, y: 616, s: 2.0, ropa: '#e6dcc4', manto: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', luz: true }))}${ent(0.6, persona({ x: 112, y: 612, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' }))}${ent(0.8, persona({ x: 248, y: 612, s: 1.6, ropa: '#6a8a5a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'ofrece', voltea: true }))}${ent(1, persona({ x: 50, y: 622, s: 1.4, ropa: '#c9a24a', piel: PIEL[2], tocado: 'pelo', brazos: 'ofrece' }))}${ent(1.2, persona({ x: 312, y: 622, s: 1.4, ropa: '#7a5a8a', piel: PIEL[1], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** El anciano, de frente a Gayo, platica con él cara a cara, con una luz cálida entre los dos (3 Jn 1:14). */
function gayoCaraACara() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(70, 270, 22, p.astro)}${lomaLuz(424, 30, 0.012, 1, '#c79373', 1.2)}${bruma(452, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c69a70')}${arbol(320, 540, 34, '#7d9a55', '#6b4a30')}`)}
    ${capa(3, `${suelo(574, '#b5855a')}${halo(180, 540, 130, '#ffe3a0', 0.45)}${ent(0.3, persona({ x: 126, y: 614, s: 2.0, ...ANCIANO, brazos: 'ofrece' }))}${ent(0.7, persona({ x: 232, y: 614, s: 1.95, ...GAYO, brazos: 'ofrece', voltea: true }))}`)}`;
}

export const ARTES_CARTAS_JUAN = {
  'anciano-escribe': ancianoEscribe, 'madre-hijos-luz': madreHijosLuz, 'andar-juntos': andarJuntos, 'visita-cara-a-cara': visitaCaraACara,
  'anciano-pluma': ancianoPluma, 'gayo-hospeda': gayoHospeda, 'viajeros-parten': viajerosParten, 'diotrefes-puerta': diotrefesPuerta,
  'demetrio-testigos': demetrioTestigos, 'gayo-cara-a-cara': gayoCaraACara,
};
