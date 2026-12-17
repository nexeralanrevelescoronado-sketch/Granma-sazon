// Dibujos de 1 y 2 Reyes (dic 2026): cada uno muestra la escena de su pasaje (Salomón, Elías, Eliseo, el exilio, Joaquín).
// Cada arte dice en scripts/datos/escrituras/artes/reyes.json qué muestra y a qué pasajes corresponde.
import { bebe, f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, polvo, tono, persona, tienda, palma, arbol, columna, muralla, casitas, jarra, rollo, agua, bruma, lomaLuz, llama, juncos, nubeGloria, camello, lampara, ladrillos } from '../trazos.js';

/** Salomón joven de rodillas, de noche: pide un corazón sabio y la luz baja sobre él (1 R 3:5-14). */
function salomonSabiduria() {
  const p = PALETAS.noche;
  const corazon = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">${halo(0, 0, 36, '#ffe08a', 0.65)}<path d="M0,10 C-18,-4 -10,-18 0,-8 C10,-18 18,-4 0,10 Z" fill="#f2c14e"/></g>`;
  const cofre = (x, y) => `<g transform="translate(${x},${y})" opacity=".8"><rect x="-26" y="-26" width="52" height="26" fill="#6b4a2c"/><path d="M-26,-26 Q0,-48 26,-26 Z" fill="#7d5733"/><rect x="-26" y="-18" width="52" height="4" fill="#d9a531"/><rect x="-4" y="-22" width="8" height="10" fill="#e8bd4a"/><circle cx="-34" cy="-3" r="5" fill="#e0b13e"/><circle cx="-26" cy="-2" r="5" fill="#c99a2c"/><circle cx="34" cy="-3" r="5" fill="#e0b13e"/></g>`;
  return `${cielo(p)}${capa(1, `${estrellas(70, 5, 320)}${halo(180, 140, 200, '#ffe9b8', 0.45)}${rayo(180, -30, 180, 600, 70, 270, '#fff0c8', 0.42)}${lomaLuz(430, 34, 0.012, 1, '#2c3561', 1.25)}`)}
    ${capa(2, `${suelo(482, '#232a52')}${tienda(64, 526, 92, 62, '#3a3f6e')}${tienda(306, 522, 84, 56, '#343a68')}${bruma(504, 70, '#8f8fc0', 0.3)}`)}
    ${capa(3, `${suelo(552, '#181d3c')}<path d="M40,602 L40,572 L96,572 L96,602 Z" fill="#6e6a82"/><path d="M34,572 L102,572 L98,562 L38,562 Z" fill="#8a869c"/>${ent(0.3, persona({ x: 186, y: 604, s: 1.9, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', postura: 'rodillas', brazos: 'ora', luz: true }))}${ent(0.8, corazon(186, 390, 1.5))}${ent(1, cofre(306, 600))}`)}`;
}

/** El templo de Salomón: piedra, cedro y dos columnas de bronce; la nube de la gloria lo llena (1 R 6; 7:15-22; 8:10-11). */
function temploSalomon() {
  const p = PALETAS.alba, piedra = '#e6d6b4', sombra = '#c9b48c', cedro = '#8a5a33';
  const pilar = (x) => `<rect x="${x - 7}" y="446" width="14" height="102" fill="#b8793a"/><rect x="${x + 1}" y="446" width="6" height="102" fill="#8f5a28"/><ellipse cx="${x}" cy="444" rx="12" ry="6" fill="#d39a4c"/>`;
  const troncos = [0, 1, 2].map((k) => `<rect x="${14 + k * 0}" y="${528 + k * 12}" width="${70 - k * 6}" height="11" fill="#9a6a3c"/><ellipse cx="${14}" cy="${533.5 + k * 12}" rx="5" ry="5.5" fill="#d9b27c"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${nubeGloria(180, 318, 330, '#fbf3e0')}${rayo(180, 330, 180, 560, 40, 230, '#fff2cf', 0.42)}${lomaLuz(470, 30, 0.012, 2, '#c9997a', 1.15)}${bruma(486, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}<rect x="66" y="546" width="228" height="16" fill="#cdb894"/><rect x="90" y="440" width="180" height="108" fill="${piedra}"/><rect x="240" y="440" width="30" height="108" fill="${sombra}"/><rect x="118" y="380" width="124" height="62" fill="${piedra}"/><rect x="210" y="380" width="32" height="62" fill="${sombra}"/><rect x="110" y="370" width="140" height="11" fill="${cedro}"/><rect x="82" y="430" width="196" height="11" fill="${cedro}"/><rect x="134" y="394" width="8" height="26" fill="#6b4a33"/><rect x="218" y="394" width="8" height="26" fill="#6b4a33"/><rect x="104" y="470" width="8" height="22" fill="#6b4a33"/><rect x="248" y="470" width="8" height="22" fill="#6b4a33"/>${halo(180, 505, 90, '#ffd98a', 0.6)}<path d="M158,548 L158,486 Q180,458 202,486 L202,548 Z" fill="#f6c453"/><path d="M180,462 L180,548" stroke="#c99a2c" stroke-width="2"/>${pilar(138)}${pilar(222)}`)}
    ${capa(3, `${suelo(572, '#a8784e')}${troncos}${ent(0.3, `<g class="marcha" style="--dx:6px">${persona({ x: 52, y: 612, s: 1.3, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'carga' })}<path d="M30,552 L78,540" stroke="#9a6a3c" stroke-width="7" stroke-linecap="round"/></g>`)}${ent(0.6, persona({ x: 284, y: 614, s: 1.5, ropa: '#f1ead6', piel: PIEL[1], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'arriba', voltea: true, luz: true }))}${ent(0.9, persona({ x: 332, y: 604, s: 1.25, ropa: '#e8dfc8', piel: PIEL[4], tocado: 'turbante', tela: '#efe6d0', brazos: 'arriba', voltea: true }))}`)}`;
}

/** La reina de Sabá llega con camellos y regalos ante Salomón, que la recibe en su trono (1 R 10:1-9). */
function reinaSaba() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 230, 24, p.astro)}${lomaLuz(420, 28, 0.012, 3, '#d6b285', 1.15)}${palma(300, 440, 120)}${palma(26, 450, 96, '#617b43')}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(478, '#c8a272')}${columna(214, 560, 18, 190)}${columna(350, 560, 18, 190)}<rect x="200" y="360" width="164" height="14" fill="#d9c39a"/><rect x="226" y="372" width="112" height="168" fill="#c9926a" opacity=".6"/>${halo(282, 470, 120, '#ffe3a0', 0.4)}`)}
    ${capa(3, `${suelo(566, '#b08758')}<rect x="226" y="556" width="112" height="14" fill="#e8d6ae"/><rect x="236" y="544" width="92" height="14" fill="#d9c39a"/><rect x="264" y="470" width="36" height="76" fill="#7a4a2a"/><rect x="258" y="462" width="48" height="10" fill="#e2b33f"/>${ent(0.3, persona({ x: 282, y: 546, s: 1.75, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'ofrece', voltea: true }))}${ent(0.6, persona({ x: 190, y: 612, s: 1.7, ropa: '#9a3f5a', manto: '#e8c65a', piel: PIEL[4], tocado: 'corona', brazos: 'ofrece', objeto: 'jarra' }))}<g class="marcha" style="--dx:8px">${ent(1.1, camello(104, 582, 0.95, '#a87a4c', '#3f5e78'))}${ent(0.9, camello(44, 614, 1.35, '#b48552', '#a5503a'))}</g>`)}`;
}

/** Ahías rompe su manto nuevo en doce pedazos y le da diez a Jeroboam: el reino se parte (1 R 11:29-39; 12:16-20). */
function mantoRasgado() {
  const p = PALETAS.tarde, r = azar(77);
  const pedazo = (x, y, c, k) => `<g transform="translate(${x},${y}) rotate(${f1((r() - 0.5) * 50)})"><path d="M0,0 L18,-3 L16,15 L-2,13 Z" fill="${c}"/><path d="M0,0 L18,-3" stroke="${tono(c, 1.25)}" stroke-width="1.6"/></g>`;
  let diez = '', dos = '';
  for (let i = 0; i < 10; i++) diez += pedazo(160 + (i % 5) * 26, 424 + Math.floor(i / 5) * 26, '#3f6fa5', i);
  for (let i = 0; i < 2; i++) dos += pedazo(96 + i * 28, 452, '#2c4c78', i);
  return `${cielo(p)}${capa(1, `${astro(70, 290, 24, p.astro)}${lomaLuz(404, 46, 0.011, 1, '#8c5458', 1.2)}${lomaLuz(430, 22, 0.02, 4, '#7a4852', 1.15)}${casitas(262, 410, 4, '#a47a6a', 9)}${bruma(450, 80, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(490, '#6e4250')}${arbol(318, 520, 40, '#5c6a3e', '#4a3226')}${arbol(34, 524, 34, '#566638', '#4a3226')}`)}
    ${capa(3, `${suelo(560, '#4a2c38')}${ent(0.3, persona({ x: 96, y: 612, s: 1.7, ropa: '#4a6a7a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#d8d2c4', brazos: 'ofrece' }))}${ent(0.7, persona({ x: 278, y: 608, s: 1.6, ropa: '#a5503a', piel: PIEL[0], tocado: 'pelo', brazos: 'ofrece', voltea: true }))}${ent(1, `${halo(190, 450, 110, '#ffd9a0', 0.35)}${diez}${dos}`)}`)}`;
}

const cuervo = (x, y, s, voltea = false) => `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><path d="M-6,0 Q2,-22 20,-28 Q12,-12 8,3 Z" fill="#14121a"/><path d="M-14,2 Q-26,-8 -36,-2 Q-26,4 -14,6 Z" fill="#1d1a22"/><ellipse cx="0" cy="3" rx="14" ry="6.5" fill="#26222c"/><circle cx="13" cy="-1" r="5" fill="#26222c"/><path d="M17,-2 L26,1 L17,2 Z" fill="#3a3340"/><ellipse cx="30" cy="5" rx="6.5" ry="3.6" fill="#c98f4c"/></g>`;

/** Elías junto al arroyo Querit: los cuervos le traen pan por la mañana y por la tarde (1 R 17:2-6). */
function eliasCuervos() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 270, 24, p.astro)}${lomaLuz(430, 40, 0.012, 2, '#c79373', 1.2)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,520 L-60,330 L-20,300 L40,360 L70,420 L90,520 Z" fill="#8c6a58"/><path d="M-20,300 L40,360 L70,420 L90,520 L50,520 L20,400 Z" fill="#6f5143"/><path class="ev-fondo" d="M420,520 L420,360 L370,330 L320,400 L290,470 L270,520 Z" fill="#8c6a58"/><path d="M370,330 L320,400 L290,470 L270,520 L310,520 L340,420 Z" fill="#6f5143"/>${suelo(520, '#b5855a')}${arbol(318, 548, 36, '#5f7a45', '#4a3226')}${arbol(52, 552, 30, '#58723f', '#4a3226')}`)}
    ${capa(3, `${suelo(566, '#a07650')}${agua(584, '#6f9db3', 60)}<path d="M40,566 Q90,556 140,566 L150,584 L30,584 Z" fill="#8f6a46"/>${ent(0.3, persona({ x: 120, y: 574, s: 1.8, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', postura: 'sentado', brazos: 'ofrece' }))}<ellipse cx="86" cy="574" rx="12" ry="5" fill="#c98f4c"/>${ent(0.6, cuervo(236, 430, 1.6))}${ent(1, cuervo(290, 350, 1.25))}`)}`;
}

/** La viuda de Sarepta, su hijo y Elías: la harina y el aceite no se acaban (1 R 17:8-16). */
function viudaSarepta() {
  const p = PALETAS.dia;
  const tinaja = (x, y) => `<g transform="translate(${x},${y})">${halo(0, -60, 80, '#ffe9b0', 0.5)}<path d="M-22,-104 L22,-104 L20,-92 Q44,-66 38,-30 Q30,0 0,0 Q-30,0 -38,-30 Q-44,-66 -20,-92 Z" fill="#c7a47a"/><path d="M20,-92 Q44,-66 38,-30 Q30,0 0,0 Q14,-10 20,-50 Z" fill="#a98558"/><path d="M-36,-50 Q0,-44 36,-50" stroke="#8f6a46" stroke-width="2.4" fill="none"/><ellipse cx="0" cy="-106" rx="26" ry="7" fill="#f3ead6"/><path d="M-26,-106 Q0,-136 26,-106 Z" fill="#fbf4e4"/><circle cx="-8" cy="-114" r="2" fill="#e6dcc4"/><circle cx="9" cy="-111" r="2.2" fill="#e6dcc4"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(310, 250, 22, p.astro)}${lomaLuz(420, 26, 0.012, 3, '#d6b285', 1.15)}${casitas(20, 430, 4, '#e4cfa6', 15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}<rect x="-20" y="380" width="400" height="190" fill="#e3cfa6"/><rect x="-20" y="380" width="400" height="12" fill="#c7ae82"/><rect x="132" y="430" width="96" height="140" fill="#6b4a33" opacity=".9"/><path d="M132,430 Q180,396 228,430 Z" fill="#6b4a33"/>${halo(180, 500, 80, '#ffd58a', 0.3)}`)}
    ${capa(3, `${suelo(566, '#b08758')}${ent(0.3, persona({ x: 64, y: 612, s: 1.65, ropa: '#7a5a8a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.5, tinaja(150, 612))}${ent(0.7, `${halo(212, 560, 40, '#ffd36b', 0.45)}${jarra(212, 612, 72, '#b8693f')}<ellipse cx="212" cy="542" rx="9" ry="3" fill="#e6b93f"/>`)}${ent(0.9, persona({ x: 254, y: 626, s: 1.05, ropa: '#e0b04f', piel: PIEL[3], tocado: 'pelo', brazos: 'arriba', voltea: true }))}${ent(1.1, persona({ x: 314, y: 612, s: 1.75, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', objeto: 'baston', brazos: 'senala', voltea: true }))}`)}`;
}

/** Fuego del cielo sobre el altar de doce piedras en el Carmelo, rodeado de agua; el pueblo se inclina (1 R 18:30-39). */
function eliasCarmelo() {
  const p = PALETAS.tarde;
  const fila = (y, w, n, c) => { let t = `<rect x="${180 - w / 2}" y="${y}" width="${w}" height="19" fill="${c}"/>`; for (let i = 1; i < n; i++) t += `<path d="M${f1(180 - w / 2 + i * w / n)},${y} L${f1(180 - w / 2 + i * w / n)},${y + 19}" stroke="${tono(c, 0.7)}" stroke-width="2"/>`; return t; };
  return `${cielo(p)}${capa(1, `${halo(180, 120, 220, '#ffcf8a', 0.5)}${rayo(180, -40, 180, 540, 46, 150, '#ffd98a', 0.7)}<path class="ev-fondo" d="M-60,520 L40,380 L130,430 L230,340 L320,420 L420,360 L420,640 L-60,640 Z" fill="#7a4852"/>${bruma(440, 90, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(520, '#6e4250')}${arbol(330, 550, 30, '#5c6a3e', '#4a3226')}`)}
    ${capa(3, `${suelo(566, '#4a2c38')}<ellipse cx="180" cy="602" rx="104" ry="17" fill="#4f8aa3"/><ellipse cx="180" cy="600" rx="94" ry="12" fill="#6fa7bf"/>${fila(566, 118, 4, '#a89a84')}${fila(547, 94, 3, '#b8aa94')}${fila(528, 70, 3, '#a89a84')}<path d="M150,528 Q146,486 166,460 Q170,486 180,470 Q184,450 180,430 Q214,462 212,500 Q214,516 210,528 Z" fill="#e2572b"/>${llama(180, 528, 104, 62)}${ent(0.3, persona({ x: 62, y: 612, s: 1.85, ropa: '#6b5a3a', manto: '#8a6a44', piel: PIEL[2], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'arriba', luz: true }))}${ent(0.7, persona({ x: 282, y: 604, s: 1.5, ropa: '#4a5a7a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', postura: 'rodillas', brazos: 'cara', voltea: true }))}${ent(0.9, persona({ x: 336, y: 620, s: 1.25, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'ora', voltea: true }))}`)}`;
}

/** Elías en la entrada de la cueva del Horeb se cubre el rostro: tras el viento, el temblor y el fuego, llega un silbo apacible (1 R 19:9-13). */
function eliasHoreb() {
  const p = PALETAS.alba;
  const viento = [[28, 330], [46, 400], [20, 470]].map(([x, y]) => `<path d="M${x},${y} Q${x + 60},${y - 26} ${x + 110},${y} T${x + 190},${y - 4}" stroke="#f6ead2" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".7"/>`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 250, 190, '#fff3d9', 0.55)}${viento}${polvo(26, 31, 0, 360, 220, 560, '#fff6dc')}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,640 L-60,520 L60,420 L110,300 L180,236 L250,310 L300,420 L420,520 L420,640 Z" fill="#8c6a58"/><path d="M180,236 L250,310 L300,420 L420,520 L420,640 L240,640 L250,430 Z" fill="#6f5143"/><path d="M180,236 L196,300 L170,340 L200,400" stroke="#a8826c" stroke-width="3" fill="none"/><path d="M158,470 Q220,330 282,470 L292,640 L148,640 Z" fill="#2a1d15"/>${suelo(600, '#6e4e3a')}`)}
    ${capa(3, `${suelo(596, '#5f4332')}${ent(0.3, persona({ x: 100, y: 606, s: 1.95, ropa: '#6b5a3a', manto: '#9a7a4a', piel: PIEL[2], tocado: 'pelo-largo', pelo: '#3a2a1e', barba: '#3a2a1e', brazos: 'cara' }))}${ent(0.8, `<path d="M300,596 Q296,578 306,566 Q310,578 314,572 Q318,562 314,554 Q330,568 328,584 Q330,592 326,596 Z" fill="#e2572b"/>${llama(314, 596, 40, 24)}`)}`)}`;
}

/** Un carro de fuego con caballos de fuego se lleva a Elías al cielo en un torbellino; Eliseo recoge su manto (2 R 2:9-14). */
function eliasSube() {
  const p = PALETAS.alba;
  const caballo = (x, y, c) => `<g transform="translate(${x},${y})"><path d="M-22,-2 L-24,18 M-10,0 L-10,20 M12,0 L13,20 M24,-2 L26,16" stroke="${tono(c, 0.8)}" stroke-width="4.4" stroke-linecap="round"/><ellipse cx="0" cy="-6" rx="28" ry="12" fill="${c}"/><path d="M-20,-12 Q-34,-16 -38,-6 Q-30,-6 -22,0 Z" fill="#e2572b"/><path d="M18,-12 Q28,-30 40,-34 L46,-26 Q36,-22 30,-6 Z" fill="${c}"/><path d="M40,-34 L54,-30 L52,-22 L44,-24 Z" fill="${c}"/><path d="M20,-26 Q30,-36 38,-36 Q30,-26 26,-18 Z" fill="#e2572b"/></g>`;
  const rueda = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="#f0a040"/><circle cx="${x}" cy="${y}" r="12" fill="#ffd36b"/><path d="M${x - 17},${y} L${x + 17},${y} M${x},${y - 17} L${x},${y + 17} M${x - 12},${y - 12} L${x + 12},${y + 12} M${x - 12},${y + 12} L${x + 12},${y - 12}" stroke="#b5521e" stroke-width="2"/>`;
  const manto = `<path d="M-22,0 Q-10,-12 6,-8 Q22,-10 30,0 Q10,6 -22,0 Z" fill="#7a5a3a"/><path d="M-10,-6 Q4,-12 18,-6" stroke="#9a7a4a" stroke-width="2" fill="none"/>`;
  return `${cielo(p)}${capa(1, `${halo(230, 300, 230, '#ffd58a', 0.55)}<path d="M210,420 Q150,400 190,370 Q250,350 230,320 Q300,330 290,380" stroke="#fff2cf" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/><path d="M250,430 Q320,410 286,380" stroke="#fff2cf" stroke-width="3" fill="none" stroke-linecap="round" opacity=".6"/>${lomaLuz(470, 28, 0.012, 2, '#c79373', 1.15)}${bruma(488, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${palma(326, 530, 110)}${palma(40, 540, 80, '#617b43')}`)}
    ${capa(3, `${suelo(566, '#b5855a')}${halo(226, 312, 150, '#ffb454', 0.5)}<g transform="translate(262,320) rotate(-16) scale(1.8)">${caballo(-72, 0, '#ff9a3c')}${caballo(-40, 6, '#ffb454')}<path d="M-10,-4 L38,-4 L42,22 L-8,28 Z" fill="#f0a040"/><path d="M-10,-4 L38,-4" stroke="#ffd36b" stroke-width="3"/>${rueda(14, 32)}</g><g transform="translate(266,606)">${manto}</g>${ent(0.3, persona({ x: 112, y: 608, s: 1.85, ropa: '#4a5a7a', piel: PIEL[3], tocado: 'pelo', brazos: 'arriba', luz: true }))}`)}`;
}

const jarraLlena = (x, y, h, c = '#b8693f') => `${jarra(x, y, h, c)}<ellipse cx="${x}" cy="${f1(y - h + 2)}" rx="${f1(h * 0.17)}" ry="3" fill="#e6b93f"/>`;

/** La viuda llena muchas vasijas con el aceite de una sola botija, y sus hijos le traen más (2 R 4:1-7). */
function aceiteViuda() {
  const p = PALETAS.adentro;
  const fondo = [34, 82, 130, 244, 292, 338].map((x, k) => jarraLlena(x, 556, 52 + (k % 2) * 8, k % 2 ? '#a5603a' : '#b8693f')).join('');
  return `${cielo(p)}${capa(1, `${halo(300, 300, 180, '#ffd58a', 0.35)}<rect x="258" y="250" width="70" height="86" fill="#f7d98f"/><rect x="258" y="250" width="70" height="86" fill="none" stroke="#6b5645" stroke-width="5"/><path d="M293,250 L293,336 M258,293 L328,293" stroke="#6b5645" stroke-width="4"/>`)}
    ${capa(2, `<rect x="-20" y="360" width="400" height="200" fill="#5d4a3a"/><rect x="-20" y="360" width="400" height="10" fill="#7a6350"/>${suelo(556, '#6a533f')}${fondo}`)}
    ${capa(3, `${suelo(572, '#4f3d2f')}${lampara(36, 440, 1.2)}${ent(0.3, persona({ x: 100, y: 612, s: 1.75, ropa: '#7a5a8a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' }))}<g transform="translate(168,508) rotate(62)"><path d="M-12,-8 Q-14,-26 0,-30 Q14,-26 12,-8 Q0,0 -12,-8 Z" fill="#b8693f"/><rect x="-5" y="-36" width="10" height="8" rx="2" fill="#9c5532"/></g><path d="M180,520 Q186,544 188,566" stroke="#e6b93f" stroke-width="5" fill="none" stroke-linecap="round"/>${ent(0.6, `${halo(196, 560, 50, '#ffd36b', 0.4)}${jarraLlena(196, 612, 78)}`)}${ent(0.9, persona({ x: 262, y: 622, s: 1.3, ropa: '#e0b04f', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', objeto: 'vasija', voltea: true }))}${ent(1.1, persona({ x: 318, y: 626, s: 1.1, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'pelo', brazos: 'ofrece', objeto: 'vasija', voltea: true }))}`)}`;
}

/** Naamán, con el agua hasta la cintura, se sumerge siete veces en el Jordán y queda limpio (2 R 5:9-14). */
function naamanLava() {
  const p = PALETAS.dia, r = azar(12);
  const gotas = Array.from({ length: 7 }, (_, i) => { const a = Math.PI * (0.15 + i * 0.12); return `<circle cx="${f1(228 + Math.cos(a) * 62)}" cy="${f1(528 - Math.sin(a) * 52)}" r="${f1(3 + r() * 2)}" fill="#cfe9f2" opacity=".85"/>`; }).join('');
  return `${cielo(p)}${capa(1, `${astro(66, 240, 24, p.astro)}${lomaLuz(414, 30, 0.012, 2, '#a9b47c', 1.15)}${palma(318, 440, 110)}${bruma(436, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#b9a874')}${juncos(120, 380, 504, 42, 9)}${juncos(0, 60, 520, 30, 4)}`)}
    ${capa(3, `${suelo(560, '#a88a5a')}<path class="ev-fondo" d="M-60,560 L120,560 L96,640 L-60,640 Z" fill="#b08758"/>${ent(0.3, persona({ x: 232, y: 610, s: 1.85, ropa: '#c9a46a', piel: PIEL[0], tocado: 'turbante', tela: '#8a2f3a', barba: '#2a1c12', brazos: 'arriba', luz: true }))}<path d="M96,640 L120,560 Q160,552 200,560 T290,560 T420,560 L420,660 L96,660 Z" fill="#4f8aa3" opacity=".92"/><path d="M130,576 l40,0 M250,590 l60,0 M170,612 l50,0 M300,620 l40,0" stroke="#cfe9f2" stroke-width="2.4" stroke-linecap="round" opacity=".7"/><ellipse cx="232" cy="566" rx="52" ry="7" fill="none" stroke="#cfe9f2" stroke-width="2" opacity=".8"/>${gotas}${ent(0.6, persona({ x: 38, y: 612, s: 1.5, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'senala' }))}${ent(0.9, persona({ x: 84, y: 618, s: 1.35, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'ofrece' }))}`)}`;
}

/** El pueblo es llevado lejos de su tierra: una fila de familias camina con sus bultos, y su ciudad queda atrás (2 R 17:6; 24:14-16; 25:11). */
function exilio(version) {
  const babilonia = version === 'babilonia';
  const p = babilonia ? PALETAS.noche : PALETAS.tarde;
  const gente = babilonia
    ? [[70, 614, 1.6, '#4a5a7a', 'turbante', 'carga', null, 'baston'], [138, 618, 1.5, '#8a4a36', 'velo', 'abrazo', 'bebe', ''], [204, 612, 1.7, '#6b6a3a', 'turbante', 'carga', null, ''], [262, 626, 1.05, '#e0b04f', 'pelo', 'abajo', null, ''], [316, 616, 1.45, '#7a5a8a', 'velo', 'carga', null, '']]
    : [[64, 612, 1.65, '#8a4a36', 'turbante', 'carga', null, ''], [130, 616, 1.55, '#3f5e78', 'velo', 'abrazo', 'bebe', ''], [196, 626, 1.05, '#e0b04f', 'pelo', 'abajo', null, ''], [250, 610, 1.7, '#6b6a3a', 'turbante', 'carga', null, 'baston'], [314, 618, 1.45, '#a5503a', 'velo', 'carga', null, '']];
  const ciudad = babilonia
    ? `${muralla(-30, 470, 170, 64, '#3a4270')}<rect x="30" y="396" width="26" height="76" fill="#343c68"/><rect x="92" y="410" width="22" height="62" fill="#343c68"/>${[40, 100].map((x) => `${halo(x + 4, 430, 22, '#ffcf7a', 0.45)}<rect x="${x}" y="424" width="8" height="12" fill="#ffd58a"/>`).join('')}`
    : `<path class="ev-fondo" d="M-60,520 L-60,430 Q20,380 100,420 L150,520 Z" fill="#6e4250"/>${casitas(-10, 440, 5, '#b98a74', 21)}`;
  return `${cielo(p)}${capa(1, `${babilonia ? `${estrellas(70, 29, 320)}${astro(280, 250, 20, p.astro)}` : astro(300, 330, 26, p.astro)}${lomaLuz(450, 34, 0.011, babilonia ? 3 : 1, p.lejos, 1.2)}${ciudad}${bruma(470, 70, babilonia ? '#8f8fc0' : '#f0b88a', 0.35)}`)}
    ${capa(2, `${suelo(512, p.medio)}${palma(336, 524, 88, babilonia ? '#2f3b52' : '#4f6a3a')}<path d="M-20,590 Q150,560 380,600" stroke="${tono(p.medio, 1.3)}" stroke-width="30" fill="none" opacity=".35"/>`)}
    ${capa(3, `${suelo(580, p.cerca)}<g class="marcha" style="--dx:10px">${gente.map(([x, y, s, ropa, tocado, brazos, extra, objeto], k) => ent(0.3 + k * 0.15, `${persona({ x, y, s, ropa, piel: PIEL[(k + 1) % 6], tocado, tela: '#e2d2b4', barba: tocado === 'turbante' ? '#2a1c12' : null, brazos, objeto })}${extra ? bebe(x + 14 * s, y - 36 * s, 1.0 * s) : ''}`)).join('')}</g>${polvo(18, 35, 20, 340, 560, 640, babilonia ? '#aab0d8' : '#f4d9b8')}`)}`;
}

/** Ezequías, de rodillas en la casa de Jehová, extiende la carta ante Dios y ora (2 R 19:14-19). */
function ezequiasCarta() {
  const p = PALETAS.adentro;
  return `${cielo(p)}${capa(1, `${halo(180, 260, 200, '#ffe0a0', 0.4)}${rayo(190, -30, 232, 600, 70, 230, '#fff0c8', 0.5)}<rect x="96" y="250" width="168" height="310" fill="#6e2f3a"/><rect x="96" y="250" width="168" height="12" fill="#d9a531"/><path d="M180,262 L180,560" stroke="#4e202a" stroke-width="3"/>`)}
    ${capa(2, `${suelo(552, '#6a5645')}${columna(46, 560, 26, 300, '#a89478', '#7a5a3a')}${columna(314, 560, 26, 300, '#a89478', '#7a5a3a')}`)}
    ${capa(3, `${suelo(572, '#4a3a2e')}${ent(0.3, persona({ x: 138, y: 608, s: 1.95, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', postura: 'rodillas', brazos: 'arriba', luz: true }))}${ent(0.7, `${halo(244, 598, 60, '#fff0c8', 0.5)}<rect x="196" y="590" width="92" height="20" fill="#efe1bd"/><path d="M204,596 L278,596 M204,602 L262,602" stroke="#b49a6a" stroke-width="1.6"/><rect x="188" y="586" width="10" height="28" rx="4" fill="#8a5a33"/><rect x="286" y="586" width="10" height="28" rx="4" fill="#8a5a33"/>`)}`)}`;
}

/** Hilcías halla el libro de la ley en la casa de Jehová; Safán lo lee ante el rey Josías, que se conmueve (2 R 22:8-13; 23:1-3). */
function josiasLibro() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${halo(180, 330, 190, '#ffe9b0', 0.45)}<rect x="-20" y="300" width="400" height="260" fill="#e3cfa6"/><path d="M130,560 L130,400 Q180,350 230,400 L230,560 Z" fill="#8a6a4a"/><path d="M142,560 L142,408 Q180,368 218,408 L218,560 Z" fill="#ffe3a0" opacity=".7"/>`)}
    ${capa(2, `${suelo(530, '#c8a272')}${columna(40, 560, 24, 250, '#e4cfa6', '#7a5a3a')}${columna(320, 560, 24, 250, '#e4cfa6', '#7a5a3a')}`)}
    ${capa(3, `${suelo(566, '#b08758')}${ent(0.3, persona({ x: 62, y: 612, s: 1.7, ropa: '#f1ead6', piel: PIEL[1], tocado: 'turbante', tela: '#f1ead6', barba: '#cfc9bb', brazos: 'senala' }))}${ent(0.6, `${halo(168, 540, 56, '#fff0c8', 0.55)}${persona({ x: 156, y: 614, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', brazos: 'ofrece', objeto: 'rollo' })}`)}${ent(0.9, persona({ x: 282, y: 610, s: 1.8, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[3], tocado: 'corona', brazos: 'cara', voltea: true }))}`)}`;
}

/** Joaquín sale de la cárcel, con ropa nueva, y come a la mesa del rey de Babilonia: una luz de esperanza (2 R 25:27-30). */
function joaquinMesa() {
  const p = PALETAS.alba;
  const mesa = `<rect x="160" y="556" width="76" height="9" fill="#8a5a33"/><path d="M168,565 L164,612 M228,565 L232,612" stroke="#6b4a33" stroke-width="5" stroke-linecap="round"/><ellipse cx="184" cy="552" rx="11" ry="4.6" fill="#c98f4c"/><ellipse cx="204" cy="552" rx="11" ry="4.6" fill="#d9a35a"/><ellipse cx="222" cy="551" rx="8" ry="3.6" fill="#c98f4c"/><ellipse cx="196" cy="546" rx="14" ry="3" fill="#ffe0a0" opacity=".0"/>`;
  return `${cielo(p)}${capa(1, `${astro(280, 270, 24, p.astro)}${rayo(280, 270, 120, 600, 40, 200, '#fff2cf', 0.3)}${lomaLuz(450, 26, 0.012, 2, '#c79373', 1.15)}${bruma(468, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${ladrillos(-20, 390, 150, 190, '#7e6a56', '#5b4b3d')}<path d="M26,580 L26,470 Q56,430 86,470 L86,580 Z" fill="#2a1d15"/>${halo(56, 520, 90, '#ffd58a', 0.5)}<path d="M30,580 L30,474 Q56,438 82,474 L82,580 Z" fill="#ffd58a" opacity=".55"/>`)}
    ${capa(3, `${suelo(572, '#a8784e')}${ent(0.3, persona({ x: 118, y: 610, s: 1.8, ropa: '#f1ead6', manto: '#c9a14a', piel: PIEL[1], tocado: 'turbante', tela: '#f1ead6', barba: '#cfc9bb', brazos: 'abajo', luz: true }))}${ent(0.6, mesa)}${ent(0.9, persona({ x: 276, y: 606, s: 1.8, ropa: '#3f5e78', manto: '#7a3f6a', piel: PIEL[3], tocado: 'corona', brazos: 'ofrece', voltea: true }))}`)}`;
}

export const ARTES_REYES = { 'salomon-sabiduria': salomonSabiduria, 'templo-salomon': temploSalomon, 'reina-saba': reinaSaba, 'manto-rasgado': mantoRasgado, 'elias-cuervos': eliasCuervos, 'viuda-sarepta': viudaSarepta, 'elias-carmelo': eliasCarmelo, 'elias-horeb': eliasHoreb, 'elias-sube': eliasSube, 'aceite-viuda': aceiteViuda, 'naaman-lava': naamanLava, 'exilio-asiria': () => exilio('asiria'), 'exilio-babilonia': () => exilio('babilonia'), 'ezequias-carta': ezequiasCarta, 'josias-ley': josiasLibro, 'joaquin-mesa': joaquinMesa };
