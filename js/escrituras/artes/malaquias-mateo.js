// Dibujos de Malaquías y Mateo para los videos «Antes de leer» (dic 2026): cada uno muestra lo que dice su pasaje.
// Qué muestra cada uno y a qué pasajes corresponde: scripts/datos/escrituras/artes/malaquias-mateo.json
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, arbol, casitas, bruma, lomaLuz, llama, columna, muralla, rio, agua, burra, camello, rollo, jarra } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Templo sencillo, visto de lejos: base, tres columnas y techo a dos aguas. */
function temploLejos(x, y, w, c = '#e6d6b4') {
  const h = w * 0.5;
  let col = '';
  for (let i = 0; i < 4; i++) col += `<rect x="${f1(x - w / 2 + 6 + i * ((w - 18) / 3))}" y="${f1(y - h)}" width="6" height="${f1(h)}" fill="${tono(c, 0.88)}"/>`;
  return `<rect x="${f1(x - w / 2 - 6)}" y="${f1(y - 6)}" width="${f1(w + 12)}" height="6" fill="${tono(c, 0.9)}"/>${col}<path d="M${f1(x - w / 2 - 6)},${f1(y - h)} L${x},${f1(y - h - w * 0.26)} L${f1(x + w / 2 + 6)},${f1(y - h)} Z" fill="${c}"/>`;
}
/** Un becerro que salta (Mal 4:2): cuerpo, cabeza, orejas y cuatro patas. */
function ternero(x, y, s = 1, giro = 0, voltea = false, color = '#c18a58') {
  const o = tono(color, 0.75);
  return `<g transform="translate(${x},${y}) rotate(${giro}) scale(${voltea ? -s : s},${s})"><ellipse cx="2" cy="2" rx="22" ry="3" fill="#000" opacity=".15"/><path d="M-12,-14 L-17,2 M-6,-14 L-7,2 M9,-14 L12,2 M15,-14 L21,0" stroke="${o}" stroke-width="3.4" stroke-linecap="round"/><ellipse cx="2" cy="-20" rx="19" ry="10" fill="${color}"/><path d="M14,-24 Q22,-34 30,-28 L34,-22 Q30,-14 20,-16 Z" fill="${color}"/><ellipse cx="33" cy="-21" rx="4.4" ry="3.2" fill="${tono(color, 1.3)}"/><path d="M16,-30 L13,-37 L21,-33 Z" fill="${o}"/><path d="M-17,-22 Q-24,-26 -26,-18" stroke="${o}" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`;
}
/** Saco de grano atado (Mal 3:10). */
function saco(x, y, s = 1, c = '#d9c39a') {
  return `<g transform="translate(${x},${y}) scale(${s})"><path d="M-12,0 Q-17,-16 -8,-24 L-4,-30 L4,-30 L8,-24 Q17,-16 12,0 Z" fill="${c}"/><path d="M-5,-27 L5,-27" stroke="${tono(c, 0.7)}" stroke-width="2.2"/><path d="M-8,-12 Q0,-9 8,-12" stroke="${tono(c, 0.85)}" stroke-width="1.4" fill="none"/></g>`;
}
/** Estrella de ocho puntas con su luz (Mt 2). */
function estrellaGrande(x, y, r) {
  const pts = [];
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8 - Math.PI / 2, rr = i % 2 ? r * 0.4 : r; pts.push(`${f1(x + Math.cos(a) * rr)},${f1(y + Math.sin(a) * rr)}`); }
  return `${halo(x, y, r * 3, '#ffe9a8', 0.6)}<polygon points="${pts.join(' ')}" fill="#fff0b8"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.28)}" fill="#ffffff"/>`;
}
/** Regalo cerrado: una cajita con su tapa. */
const regalo = (x, y, c) => `<g transform="translate(${f1(x)},${f1(y)})"><rect x="-8" y="-8" width="16" height="10" rx="1.5" fill="${c}"/><path d="M-8,-8 Q0,-16 8,-8 Z" fill="${tono(c, 1.2)}"/><circle cx="0" cy="-5" r="1.5" fill="${tono(c, 0.6)}"/></g>`;
/** Paloma blanca que baja con las alas abiertas (Mt 3:16). */
function paloma(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})">${halo(0, 0, 70, '#fff6dc', 0.55)}<path d="M-6,-4 Q-34,-30 -52,-14 Q-34,-12 -24,0 Q-34,2 -44,10 Q-16,6 -4,6 Z" fill="#fbf7ee"/><path d="M6,-4 Q34,-30 52,-14 Q34,-12 24,0 Q34,2 44,10 Q16,6 4,6 Z" fill="#f0eadb"/><ellipse cx="0" cy="4" rx="9" ry="15" fill="#ffffff"/><path d="M-5,18 L0,34 L5,18 Z" fill="#e8e1d0"/><circle cx="0" cy="-12" r="6" fill="#ffffff"/><path d="M-1.6,-16 L0,-24 L1.6,-16 Z" fill="#d9a531" transform="rotate(180 0 -16)"/></g>`;
}
/** Lluvia en rayitas inclinadas (Mt 7:25). */
function lluvia(cant, semilla, y0, y1) {
  const r = azar(semilla);
  let s = '';
  for (let i = 0; i < cant; i++) { const x = f1(r() * 420 - 30), y = f1(y0 + r() * (y1 - y0)); s += `<path d="M${x},${y} l-7,18" stroke="#eef6fa" stroke-width="1.6" stroke-linecap="round" opacity="${(0.4 + r() * 0.4).toFixed(2)}"/>`; }
  return s;
}
/** Manto tendido en el suelo del camino (Mt 21:8). */
const mantoSuelo = (x, y, w, c) => `<path d="M${x},${y} L${x + w},${y} L${x + w + 8},${y + 14} L${x - 8},${y + 14} Z" fill="${c}"/><path d="M${x + 4},${y + 5} L${x + w - 4},${y + 5}" stroke="${tono(c, 1.3)}" stroke-width="1.6"/>`;
/** Rama con hojas, tendida o en la mano (Mt 21:8). */
function rama(x, y, giro = 0, s = 1, c = '#5f8a3e') {
  let h = '';
  for (let i = 0; i < 5; i++) h += `<ellipse cx="${-16 + i * 9}" cy="${i % 2 ? 6 : -6}" rx="7" ry="3.4" fill="${i % 2 ? c : tono(c, 1.2)}" transform="rotate(${i % 2 ? 24 : -24} ${-16 + i * 9} ${i % 2 ? 6 : -6})"/>`;
  return `<g transform="translate(${x},${y}) rotate(${giro}) scale(${s})"><path d="M-22,0 L24,0" stroke="#6a4a2c" stroke-width="2.4" stroke-linecap="round"/>${h}</g>`;
}

// ================================================================== MALAQUÍAS
/** El pueblo con las manos abiertas mira hacia arriba y pregunta; de lejos, el templo (Mal 1:2; 2:10; 3:7). */
function pueblaPregunta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${rayo(180, -20, 180, 580, 70, 270, '#fff2cf', 0.34)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${temploLejos(86, 424, 70, '#e8d9b8')}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(478, '#c8a272')}${arbol(318, 520, 34, '#6b7d4a', '#5b4130')}${arbol(30, 524, 28, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(560, '#b08758')}${ent(0.3, persona({ x: 76, y: 606, s: 1.7, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'arriba' }))}${ent(0.5, persona({ x: 140, y: 616, s: 1.5, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'arriba' }))}${ent(0.7, persona({ x: 214, y: 612, s: 1.6, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'pelo', brazos: 'arriba', voltea: true }))}${ent(0.9, persona({ x: 282, y: 604, s: 1.8, ropa: '#7a5a8a', manto: '#d9c39a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', barba: '#d8d2c4', brazos: 'ofrece', voltea: true }))}${ent(1.1, persona({ x: 178, y: 626, s: 1, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
}

/** El mensajero camina por un camino limpio hacia el templo; otros quitan las piedras (Mal 3:1). */
function mensajeroCamino() {
  const p = PALETAS.alba;
  const piedra = (x, y, rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${f1(rx * 0.55)}" fill="#9a8a78"/><ellipse cx="${x - 2}" cy="${y - 2}" rx="${f1(rx * 0.6)}" ry="${f1(rx * 0.3)}" fill="#b6a690"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 270, 24, p.astro)}${lomaLuz(430, 34, 0.011, 1, '#c79373', 1.2)}${temploLejos(180, 452, 96, '#f0e2c4')}${halo(180, 400, 120, '#fff0c8', 0.4)}${bruma(462, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}<path d="M104,640 L256,640 L202,470 L158,470 Z" fill="#ead9b4"/><path d="M158,470 L104,640 M202,470 L256,640" stroke="#b49a78" stroke-width="3"/>${piedra(66, 560, 16)}${piedra(94, 574, 10)}${piedra(300, 552, 14)}`)}
    ${capa(3, `${suelo(604, '#b08758')}${ent(0.3, persona({ x: 62, y: 612, s: 1.4, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'carga', objeto: 'ladrillo' }))}${ent(0.5, persona({ x: 306, y: 604, s: 1.4, ropa: '#8a4a36', piel: PIEL[0], tocado: 'pelo', brazos: 'baja', voltea: true, inclina: 8 }))}${ent(0.8, `<g class="marcha" style="--dx:8px">${persona({ x: 180, y: 600, s: 1.9, ropa: '#4f6a8a', manto: '#e8d6b0', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'senala', objeto: 'baston', luz: true })}</g>`)}`)}`;
}

/** El que afina la plata, sentado junto al fuego, y el lavador con su jabón (Mal 3:2-3). */
function afinadorPlata() {
  const p = PALETAS.alba;
  const plata = `<ellipse cx="170" cy="548" rx="19" ry="6" fill="#e9eef2"/><path d="M152,548 Q154,566 170,568 Q186,566 188,548 Z" fill="#8f6a50"/><path d="M156,553 Q162,560 170,560" stroke="#b79073" stroke-width="2" fill="none"/>`;
  const espuma = [[246, 548, 7], [258, 542, 5], [268, 550, 6], [254, 552, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity=".92"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 270, 22, p.astro)}${lomaLuz(430, 30, 0.012, 2, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(478, '#c8a272')}<rect x="206" y="396" width="5" height="120" fill="#6a4a2c"/><rect x="334" y="396" width="5" height="120" fill="#6a4a2c"/><path d="M208,402 L336,402 L336,470 Q310,478 286,470 Q262,462 208,474 Z" fill="#f6f1e4"/><path d="M208,402 L336,402" stroke="#8a6a44" stroke-width="3"/>`)}
    ${capa(3, `${suelo(570, '#b5855a')}<path d="M140,586 L150,570 L190,570 L200,586 Z" fill="#8f8070"/>${llama(170, 574, 58, 40)}${plata}<path d="M214,588 L222,566 L292,566 L300,588 Z" fill="#a98558"/><ellipse cx="257" cy="566" rx="36" ry="7" fill="#cfe4ee"/>${espuma}${ent(0.3, persona({ x: 76, y: 604, s: 1.8, ropa: '#4f6a8a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.7, persona({ x: 322, y: 612, s: 1.6, ropa: '#8a5a7a', piel: PIEL[3], tocado: 'velo', tela: '#f1ead6', postura: 'rodillas', brazos: 'baja', voltea: true }))}<rect x="150" y="598" width="50" height="9" fill="#d9dde0"/><rect x="156" y="590" width="38" height="9" fill="#e8ecee"/>`)}`;
}

/** Las ventanas del cielo abiertas, grano que cae, y el pueblo que trae sus ofrendas al almacén (Mal 3:10). */
function alfoliVentanas() {
  const p = PALETAS.dia;
  const ventana = (x, lado) => `<rect x="${x}" y="196" width="76" height="92" fill="#fff4cf"/><path d="M${x},196 L${x - lado * 26},206 L${x - lado * 26},292 L${x},288 Z" fill="#9a7a4e"/><path d="M${x + 76},196 L${x + 76 + lado * 26},206 L${x + 76 + lado * 26},292 L${x + 76},288 Z" fill="#8a6a44"/><rect x="${x - 4}" y="192" width="84" height="6" fill="#7a5a3a"/>`;
  const r = azar(19);
  let grano = '';
  for (let i = 0; i < 46; i++) grano += `<ellipse cx="${f1(40 + r() * 280)}" cy="${f1(300 + r() * 200)}" rx="2" ry="3.6" fill="#e8b84a" opacity="${(0.55 + r() * 0.4).toFixed(2)}" transform="rotate(${f1((r() - 0.5) * 60)})"/>`;
  return `${cielo(p)}${capa(1, `<path d="M-40,170 Q60,140 150,172 Q260,140 400,176 L400,200 L-40,200 Z" fill="#fbf3e0"/>${ventana(70, 1)}${ventana(214, 1)}${rayo(108, 290, 108, 520, 70, 170, '#fff2cf', 0.45)}${rayo(252, 290, 252, 520, 70, 170, '#fff2cf', 0.45)}${grano}${lomaLuz(450, 26, 0.013, 1, '#d6b285', 1.15)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}<rect x="206" y="398" width="130" height="130" fill="#e3cfa6"/><rect x="206" y="398" width="130" height="12" fill="#c7ae82"/><rect x="230" y="450" width="82" height="78" fill="#6b4a33"/><rect x="236" y="456" width="70" height="72" fill="#f0c978" opacity=".55"/>${saco(250, 528, 1.3)}${saco(282, 528, 1.3, '#cdb88c')}${jarra(300, 528, 38, '#c7a47a')}`)}
    ${capa(3, `${suelo(572, '#b5855a')}${saco(168, 612, 1.5)}${ent(0.3, `<g class="marcha" style="--dx:10px">${persona({ x: 74, y: 612, s: 1.7, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'carga' })}${saco(86, 566, 1.1)}</g>`)}${ent(0.6, `<g class="marcha" style="--dx:10px">${persona({ x: 132, y: 624, s: 1.4, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'baja', objeto: 'jarra' })}</g>`)}${ent(0.9, persona({ x: 332, y: 618, s: 1.5, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Dos amigos hablan, el Señor escucha y un libro de memoria se abre con luz (Mal 3:16). */
function libroMemoria() {
  const p = PALETAS.alba;
  const pagina = (dir) => `<path d="M0,0 L${dir * 56},-10 L${dir * 56},34 L0,42 Z" fill="${dir > 0 ? '#f6ecd2' : '#fbf3de'}"/><path d="M${dir * 8},6 L${dir * 48},-2 M${dir * 8},16 L${dir * 48},8 M${dir * 8},26 L${dir * 40},20" stroke="#b9a478" stroke-width="1.6"/>`;
  return `${cielo(p)}${capa(1, `${rayo(180, -20, 180, 520, 60, 200, '#fff2cf', 0.4)}${astro(300, 260, 20, p.astro)}${lomaLuz(430, 30, 0.012, 3, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${arbol(40, 520, 30, '#617547', '#5b4130')}${arbol(326, 516, 32, '#6b7d4a', '#5b4130')}`)}
    ${capa(3, `${suelo(560, '#b08758')}<rect x="146" y="520" width="68" height="62" fill="#a98558"/><rect x="140" y="514" width="80" height="10" fill="#c7a47a"/>${halo(180, 470, 100, '#fff0c8', 0.55)}<g transform="translate(180,480)">${pagina(-1)}${pagina(1)}<path d="M0,0 L0,42" stroke="#8a5a33" stroke-width="3"/></g>${ent(0.3, persona({ x: 62, y: 606, s: 1.7, ropa: '#4f6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'ofrece' }))}${ent(0.5, persona({ x: 112, y: 616, s: 1.55, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'ofrece', voltea: true }))}${ent(0.7, persona({ x: 252, y: 612, s: 1.55, ropa: '#6b7a3a', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece' }))}${ent(0.9, persona({ x: 302, y: 606, s: 1.7, ropa: '#7a5a8a', manto: '#d9c39a', piel: PIEL[0], tocado: 'turbante', tela: '#e8d6b0', barba: '#3a2a1e', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** El Sol de justicia sale con sus alas y los becerros saltan en la manada (Mal 4:2). */
function solJusticia() {
  const p = PALETAS.alba;
  const ala = (dir) => `<g transform="translate(180,300) scale(${dir},1)"><path d="M34,0 Q96,-34 170,-6 Q116,-6 92,14 Q138,12 160,32 Q96,34 34,16 Z" fill="#ffd36b" opacity=".92"/><path d="M44,2 Q98,-14 150,-2 M46,10 Q96,6 146,22" stroke="#fff0b8" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  return `${cielo(p)}${capa(1, `${halo(180, 300, 190, '#ffe9a8', 0.6)}${ala(1)}${ala(-1)}<circle cx="180" cy="300" r="40" fill="#fff3d0"/><circle cx="180" cy="300" r="30" fill="#ffe08a"/>${rayo(180, 330, 180, 560, 90, 300, '#fff2cf', 0.3)}${lomaLuz(440, 34, 0.011, 1, '#c79373', 1.2)}${bruma(458, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(488, '#a9b06a')}${lomaLuz(520, 14, 0.02, 2, '#98a35c', 1.15)}`)}
    ${capa(3, `${suelo(560, '#8e9a52')}${ent(0.3, ternero(84, 590, 1.35, -14))}${ent(0.6, ternero(270, 580, 1.2, 10, true, '#d09a62'))}${ent(0.9, ternero(176, 616, 1.5, -6, false, '#b5794a'))}${ent(1.1, persona({ x: 316, y: 616, s: 1.1, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', brazos: 'arriba', voltea: true }))}`)}`;
}

// ================================================================== MATEO
/** José duerme y un ángel le habla en un sueño: el niño se llamará Jesús (Mt 1:20-23). */
function joseSuenoAngel() {
  const p = { cielo: ['#3a3a63', '#8a7aa6'], lejos: '#6a5a8a', medio: '#5a4a7a', cerca: '#403462', astro: '#f4f1e4' };
  return `${cielo(p)}${capa(1, `${estrellas(40, 11, 300)}${rayo(280, -20, 280, 560, 40, 180, '#fff2cf', 0.5)}${halo(280, 470, 150, '#fff6dc', 0.5)}`)}
    ${capa(2, `<rect x="-60" y="300" width="480" height="270" fill="#b99a74"/><rect x="-60" y="300" width="480" height="14" fill="#9a7c58"/><rect x="40" y="350" width="62" height="80" fill="#2c3567"/><rect x="40" y="350" width="62" height="80" fill="none" stroke="#7a5a3a" stroke-width="5"/><path d="M71,350 L71,430 M40,390 L102,390" stroke="#7a5a3a" stroke-width="3"/><circle cx="56" cy="368" r="2" fill="#fff"/><circle cx="86" cy="408" r="1.6" fill="#fff"/>${suelo(560, '#a7835f')}`)}
    ${capa(3, `${suelo(572, '#a7835f')}<path d="M40,610 L220,610 L232,596 L52,596 Z" fill="#efe3c8"/><ellipse cx="160" cy="594" rx="62" ry="14" fill="#6a5a8a"/><path d="M110,590 Q160,568 214,588 L214,604 L110,604 Z" fill="#c47a5a"/><circle cx="82" cy="586" r="12" fill="${PIEL[1]}"/><path d="M71,583 Q82,570 94,582 Q86,578 71,583 Z" fill="#2a1d15"/><path d="M60,600 Q66,592 74,598" stroke="#8a6a50" stroke-width="2" fill="none"/>${ent(0.5, persona({ x: 282, y: 600, s: 2, ropa: '#fbf6e6', manto: '#e8e0c8', piel: PIEL[5], tocado: 'pelo', pelo: '#c9b27a', brazos: 'senala', luz: true }))}`)}`;
}

/** Los sabios de oriente siguen la estrella hasta la casa del niño y le traen regalos (Mt 2:1-11). */
function sabiosEstrella() {
  const p = PALETAS.noche;
  const sabio = (x, y, ropa, manto, piel, c, ret) => `${ent(ret, persona({ x, y, s: 1.55, ropa, manto, piel, tocado: 'turbante', tela: '#efe2c4', barba: '#3a2a1e', brazos: 'ofrece' }))}${ent(ret + 0.1, regalo(x + 23 * 1.55, y - 37 * 1.55 - 8, c))}`;
  return `${cielo(p)}${capa(1, `${estrellas(70, 8, 300)}${estrellaGrande(180, 250, 34)}${rayo(180, 270, 180, 520, 40, 130, '#fff2cf', 0.45)}${lomaLuz(450, 30, 0.012, 2, '#4a4a80', 1.3)}`)}
    ${capa(2, `${suelo(500, '#8c7a66')}${camello(298, 548, 1.05, '#b48552', '#7a3f2e', true)}<rect x="130" y="446" width="100" height="78" fill="#d8bf98"/><rect x="130" y="446" width="100" height="9" fill="#bfa57c"/>${halo(180, 500, 60, '#ffd58a', 0.6)}<path d="M164,524 L164,484 Q180,470 196,484 L196,524 Z" fill="#ffd58a"/><rect x="104" y="476" width="30" height="48" fill="#cdb48a"/><rect x="226" y="482" width="34" height="42" fill="#cdb48a"/>`)}
    ${capa(3, `${suelo(574, '#947f66')}${sabio(48, 612, '#4a6a8a', '#e8d6b0', PIEL[1], '#e2b33f', 0.3)}${sabio(116, 622, '#8a4a5a', '#e8d6b0', PIEL[4], '#b9d0dc', 0.6)}${sabio(182, 612, '#5a7a4a', '#e8d6b0', PIEL[3], '#c86a4a', 0.9)}`)}`;
}

/** Jesús sale del agua; el cielo se abre y baja una paloma con luz (Mt 3:13-17). */
function bautismoPaloma() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${rayo(180, -20, 180, 600, 80, 250, '#fff2cf', 0.5)}<path d="M-40,150 Q70,120 180,140 Q290,120 400,150 L400,190 Q290,170 180,186 Q70,170 -40,190 Z" fill="#fbf3e0" opacity=".9"/>${lomaLuz(420, 30, 0.012, 1, '#c79373', 1.2)}${bruma(440, 70, '#f6d9b0', 0.5)}`)}
    ${ent(0.4, paloma(180, 290, 1.5))}
    ${capa(2, `${suelo(474, '#a9b06a')}${arbol(32, 520, 34, '#617547', '#5b4130')}${arbol(330, 522, 30, '#6b7d4a', '#5b4130')}${rio(520, 120, '#5f94ac')}`)}
    ${capa(3, `${ent(0.3, persona({ x: 182, y: 586, s: 1.95, ropa: '#f1ead6', manto: '#e8d6b0', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ora', luz: true }))}${ent(0.6, persona({ x: 286, y: 592, s: 1.7, ropa: '#8a6a44', piel: PIEL[2], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', voltea: true }))}${agua(594, '#6f9db3', 60)}`)}`;
}

/** Jesús sentado en el monte enseña a un grupo que lo escucha (Mt 5:1-12; 6:9-13). */
function monteBienaventurados() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${rayo(60, 250, 200, 580, 40, 240, '#fff2cf', 0.28)}${lomaLuz(430, 32, 0.011, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `<path d="M-60,560 L-60,470 Q60,420 160,400 Q260,420 420,470 L420,560 Z" fill="#9aa35e"/><path d="M160,400 Q260,420 420,470 L420,560 L250,560 Q240,470 160,400 Z" fill="#838e4e"/><ellipse cx="190" cy="534" rx="60" ry="12" fill="#a98f72"/>${arbol(310, 480, 26, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(572, '#b0a064')}${ent(0.3, persona({ x: 170, y: 540, s: 1.75, ropa: '#f0e9d6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', postura: 'sentado', brazos: 'ofrece', luz: true }))}${ent(0.6, persona({ x: 50, y: 606, s: 1.5, ropa: '#a5503a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', postura: 'sentado', brazos: 'abajo' }))}${ent(0.8, persona({ x: 112, y: 620, s: 1.35, ropa: '#6b7a3a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', postura: 'sentado', brazos: 'abajo' }))}${ent(1, persona({ x: 306, y: 612, s: 1.5, ropa: '#7a5a8a', piel: PIEL[3], tocado: 'pelo', postura: 'sentado', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 250, y: 624, s: 0.95, ropa: '#e0b04f', piel: PIEL[5], tocado: 'pelo', postura: 'sentado', brazos: 'abajo', voltea: true }))}`)}`;
}

/** La casa sobre la roca: la lluvia cae, el agua corre alrededor y la casa sigue firme (Mt 7:24-25). */
function casaRoca() {
  const p = { cielo: ['#8c9aa8', '#d4dad8'], lejos: '#9aa8a8', medio: '#7c8c8c', cerca: '#5c6c6c', astro: '#f4f1e4' };
  return `${cielo(p)}${capa(1, `<path d="M-40,200 Q70,170 160,206 Q260,170 400,210 L400,240 L-40,240 Z" fill="#aab6bc" opacity=".8"/>${lomaLuz(450, 26, 0.012, 2, '#8a9a8c', 1.1)}${lluvia(46, 5, 220, 580)}`)}
    ${capa(2, `${suelo(520, '#a3a58a')}<path d="M24,600 Q44,540 76,508 L284,508 Q320,540 340,600 Z" fill="#9a8a78"/><path d="M200,508 L284,508 Q320,540 340,600 L270,600 Q262,550 200,508 Z" fill="#7e6f5e"/><rect x="92" y="408" width="170" height="102" fill="#e3cfa6"/><rect x="92" y="408" width="170" height="14" fill="#c7ae82"/><rect x="164" y="450" width="40" height="60" fill="#6b4a33"/><rect x="108" y="440" width="32" height="26" fill="#6b4a33"/><rect x="228" y="440" width="22" height="26" fill="#6b4a33"/><rect x="86" y="398" width="182" height="12" fill="#a98558"/>`)}
    ${capa(3, `${lluvia(30, 9, 300, 600)}${ent(0.4, persona({ x: 306, y: 508, s: 0.95, ropa: '#4f6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', brazos: 'abajo', voltea: true }))}${agua(598, '#5f94ac', 60)}<path d="M-20,590 Q60,574 120,590 M240,594 Q310,578 380,594" stroke="#cfe4ee" stroke-width="3" fill="none" stroke-linecap="round"/>`)}`;
}

/** Jesús abre sus brazos a los cansados que llevan cargas; a su lado, un yugo (Mt 11:28-30). */
function descansoYugo() {
  const p = PALETAS.dia;
  const yugo = `<g transform="translate(296,588)"><rect x="-38" y="-10" width="76" height="8" rx="3" fill="#9a6a3c"/><rect x="-38" y="-10" width="76" height="3" fill="#b8844e"/><path d="M-22,-2 Q-22,16 -14,16 Q-6,16 -6,-2 M6,-2 Q6,16 14,16 Q22,16 22,-2" stroke="#7a5230" stroke-width="3" fill="none"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(310, 250, 22, p.astro)}${rayo(310, 250, 190, 580, 40, 220, '#fff2cf', 0.28)}${lomaLuz(430, 30, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${arbol(250, 524, 36, '#617547', '#5b4130')}${casitas(20, 462, 4, '#e4cfa6', 6)}`)}
    ${capa(3, `${suelo(566, '#b08758')}${ent(0.3, persona({ x: 196, y: 606, s: 2, ropa: '#f0e9d6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', luz: true, voltea: true }))}${ent(0.6, `<ellipse cx="46" cy="548" rx="19" ry="23" fill="#b8935e" transform="rotate(-18 46 548)"/>${persona({ x: 70, y: 610, s: 1.6, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#d8d2c4', brazos: 'abajo', objeto: 'baston', inclina: -12 })}`)}${ent(0.9, persona({ x: 128, y: 624, s: 1.45, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'carga', inclina: -8 }))}${yugo}`)}`;
}

/** Pedro responde a Jesús frente a sus amigos: Tú eres el Cristo, el Hijo del Dios viviente (Mt 16:13-16). */
function pedroConfiesa() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(420, 36, 0.011, 1, '#d6b285', 1.15)}${lomaLuz(450, 24, 0.016, 3, '#c9a075', 1.15)}${bruma(464, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(488, '#c8a272')}${arbol(300, 530, 38, '#617547', '#5b4130')}${arbol(34, 528, 30, '#6b7d4a', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#b08758')}${ent(0.3, persona({ x: 112, y: 606, s: 1.9, ropa: '#8a5a3a', manto: '#d9c39a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#6a5a4a', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 236, y: 606, s: 1.95, ropa: '#f0e9d6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'abajo', luz: true, voltea: true }))}${ent(0.9, persona({ x: 306, y: 616, s: 1.5, ropa: '#6b7a3a', piel: PIEL[3], tocado: 'turbante', tela: '#e8d6b0', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 52, y: 620, s: 1.4, ropa: '#7a5a8a', piel: PIEL[4], tocado: 'pelo', brazos: 'abajo' }))}`)}`;
}

/** Jesús entra a Jerusalén montado en un asno; la gente tiende sus mantos y ramas (Mt 21:1-9). */
function entradaAsno() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${muralla(70, 470, 220, 70, '#dcc6a0', true)}${bruma(470, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(486, '#c8a272')}<path d="M110,640 L250,640 L200,486 L160,486 Z" fill="#e3cfa6"/>${arbol(326, 530, 30, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(584, '#b08758')}${mantoSuelo(78, 610, 54, '#a5503a')}${mantoSuelo(228, 616, 50, '#4f6a8a')}${rama(150, 626, -8, 1)}${rama(262, 636, 6, 0.9)}${rama(60, 640, 4, 0.9, '#6f9a48')}${ent(0.3, `<g class="marcha" style="--dx:8px">${burra(180, 604, 1.9)}${persona({ x: 162, y: 554, s: 1.25, ropa: '#f0e9d6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', postura: 'sentado', brazos: 'ofrece', luz: true })}</g>`)}${ent(0.6, burra(296, 590, 1.1, true))}${ent(0.8, persona({ x: 44, y: 598, s: 1.55, ropa: '#6b7a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', brazos: 'arriba' }))}${ent(1, persona({ x: 336, y: 612, s: 1.5, ropa: '#a5503a', piel: PIEL[4], tocado: 'velo', tela: '#f1ead6', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Jesús parte el pan con sus amigos en una mesa con el pan y la copa (Mt 26:26-28). */
function mesaPanCopa() {
  const p = { cielo: ['#cfae84', '#e8cfa6'], lejos: '#c9a37a', medio: '#b58f66', cerca: '#9a7650', astro: '#ffe7b0' };
  const copa = `<g transform="translate(222,552)"><path d="M-8,-18 L8,-18 Q8,-4 0,-2 Q-8,-4 -8,-18 Z" fill="#e2b33f"/><rect x="-1.6" y="-2" width="3.2" height="9" fill="#c8932a"/><rect x="-7" y="6" width="14" height="3" rx="1.5" fill="#c8932a"/></g>`;
  const pan = `<g transform="translate(146,552)"><ellipse cx="0" cy="-3" rx="19" ry="6" fill="#c98f4c"/><path d="M-8,-5 Q0,-9 8,-5" stroke="#e8b878" stroke-width="1.6" fill="none"/><ellipse cx="26" cy="-1" rx="10" ry="4" fill="#d19a58"/></g>`;
  return `${cielo(p)}${capa(1, `<rect x="-60" y="260" width="480" height="300" fill="#c9a37a"/><rect x="-60" y="260" width="480" height="12" fill="#a98558"/><path d="M26,330 L26,400 Q60,350 94,400 L94,330 Q60,290 26,330 Z" fill="#f0c978" opacity=".55"/>${halo(300, 330, 120, '#ffd58a', 0.5)}`)}
    ${capa(2, `${suelo(560, '#ad8563')}<path d="M280,286 L280,330" stroke="#6a4a2c" stroke-width="3"/><path d="M262,336 Q280,326 298,336 L292,350 Q280,356 268,350 Z" fill="#9a6a3f"/><path class="luz" d="M276,330 Q272,318 280,308 Q288,318 284,330 Z" fill="#ffd36b"/>`)}
    ${capa(3, `${suelo(580, '#ad8563')}${ent(0.3, persona({ x: 180, y: 574, s: 1.9, ropa: '#f0e9d6', manto: '#4a6a9a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'ofrece', objeto: 'pan', luz: true }))}<rect x="76" y="558" width="208" height="24" fill="#f6f0e0"/><rect x="76" y="558" width="208" height="5" fill="#ffffff"/><rect x="86" y="582" width="8" height="36" fill="#8a6a44"/><rect x="266" y="582" width="8" height="36" fill="#8a6a44"/>${pan}${copa}${ent(0.6, persona({ x: 36, y: 606, s: 1.3, ropa: '#8a5a3a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1d15', postura: 'sentado', brazos: 'abajo' }))}${ent(0.8, persona({ x: 322, y: 606, s: 1.3, ropa: '#5a7a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e8d6b0', postura: 'sentado', brazos: 'abajo', voltea: true }))}`)}`;
}

export const ARTES_MALAQUIAS_MATEO = {
  'pueblo-pregunta': pueblaPregunta,
  'mensajero-camino': mensajeroCamino,
  'afinador-plata': afinadorPlata,
  'alfoli-ventanas': alfoliVentanas,
  'libro-memoria': libroMemoria,
  'sol-justicia': solJusticia,
  'jose-sueno-angel': joseSuenoAngel,
  'sabios-estrella': sabiosEstrella,
  'bautismo-paloma': bautismoPaloma,
  'monte-bienaventurados': monteBienaventurados,
  'casa-roca': casaRoca,
  'descanso-yugo': descansoYugo,
  'pedro-confiesa': pedroConfiesa,
  'entrada-asno': entradaAsno,
  'mesa-pan-copa': mesaPanCopa,
};
