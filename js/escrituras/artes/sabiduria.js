// Dibujos de Proverbios y Eclesiastés (dic 2026): cada uno muestra la imagen que usa el propio pasaje
// (los padres que enseñan, la hormiga, el cordón de tres dobleces, el sol y el viento...).
// Cada arte dice en scripts/datos/escrituras/artes/sabiduria.json qué muestra y a qué pasajes corresponde.
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, polvo, tono, persona, palma, arbol, muralla, casitas, jarra, agua, bruma, lomaLuz, espigas, gavilla, lampara, racimo, ondas, uid } from '../trazos.js';

/** Una nube plana de tres bultos. */
const nube = (x, y, s, c = '#fffaf0', o = 0.9) => `<g transform="translate(${x},${y}) scale(${s})" fill="${c}" opacity="${o}"><ellipse cx="0" cy="0" rx="38" ry="12"/><circle cx="-14" cy="-10" r="14"/><circle cx="8" cy="-15" r="18"/><circle cx="24" cy="-6" r="11"/></g>`;

/** Una hormiga de lado: tres cuerpos, seis patas, dos antenas y, si lleva, un grano. */
function hormiga(x, y, s, grano = false, voltea = false) {
  const c = '#4a3020';
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="0" cy="1" rx="17" ry="2.4" fill="#000" opacity=".16"/>
    <path d="M-8,-4 L-13,2 M-1,-4 L-2,2 M6,-4 L11,2 M-8,-5 L-15,-1 M0,-5 L3,2 M7,-5 L14,-1" stroke="${c}" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <ellipse cx="-11" cy="-7" rx="8.5" ry="6" fill="${c}"/><ellipse cx="0" cy="-7.5" rx="5" ry="4.2" fill="${tono(c, 1.15)}"/><circle cx="8.5" cy="-8.5" r="4.4" fill="${c}"/>
    <path d="M11,-11 Q14,-17 18,-16 M10,-11 Q11,-18 15,-20" stroke="${c}" stroke-width="1.3" fill="none" stroke-linecap="round"/>
    ${grano ? `<ellipse cx="2" cy="-17" rx="4.6" ry="7" fill="#e0b24a" transform="rotate(25 2 -17)"/><path d="M0,-21 L4,-13" stroke="#a9792a" stroke-width="1"/>` : ''}</g>`;
}

/** Proverbios 1:8-9: el padre y la madre enseñan; el hijo escucha con atención. */
function padresEnsenan() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 24, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d3ae7e', 1.15)}${casitas(180, 440, 6, '#e6cfa6', 9)}${bruma(446, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(478, '#cda776')}<rect x="196" y="330" width="170" height="200" fill="#ead7ae"/><rect x="196" y="330" width="170" height="14" fill="#cdb48a"/><rect x="262" y="410" width="44" height="120" fill="#6d5036"/><rect x="268" y="416" width="32" height="114" fill="#8a6a46"/>${palma(40, 520, 150)}`)}
    ${capa(3, `${suelo(560, '#c39a68')}<rect x="20" y="592" width="250" height="24" fill="#b9785a"/><path d="M30,592 L266,592 M30,600 L266,600" stroke="#e3b88a" stroke-width="2"/>
      ${ent(0.3, persona({ x: 52, y: 596, s: 2.0, ropa: '#3f5e78', manto: '#c9a24a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece', objeto: 'rollo' }))}
      ${ent(0.6, persona({ x: 150, y: 596, s: 1.9, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#f1e5c9', postura: 'sentado', brazos: 'senala' }))}
      ${ent(0.9, persona({ x: 300, y: 610, s: 1.7, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1d15', voltea: true, brazos: 'abajo' }))}`)}`;
}

/** Proverbios 1:20-21; 8:1-4: la Sabiduría llama en la plaza y a las puertas de la ciudad. */
function sabiduriaPlaza() {
  const p = PALETAS.dia;
  const oyente = (x, k, volt) => ent(0.7 + k * 0.15, persona({ x, y: 606 + (k % 2) * 4, s: 1.25, ropa: ['#4a5a72', '#8a4a36', '#6b6a3a', '#7a5a8a'][k], piel: PIEL[(k + 1) % 6], tocado: k % 2 ? 'velo' : 'turbante', tela: '#efe3c8', voltea: volt, brazos: k % 2 ? 'abajo' : 'cara' }));
  return `${cielo(p)}${capa(1, `${astro(300, 230, 24, p.astro)}${lomaLuz(430, 22, 0.012, 3, '#d6b285', 1.15)}${bruma(440, 60, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(500, '#b8915e')}${muralla(14, 570, 332, 170, '#d9c09a', true)}${casitas(30, 380, 5, '#e6d3ae', 4)}`)}
    ${capa(3, `${suelo(596, '#a8825a')}<rect x="118" y="566" width="124" height="46" fill="#d8b98c"/><rect x="118" y="566" width="124" height="7" fill="#e9d0a6"/>
      ${ent(0.3, `${ondas(224, 500, 3, 1, '#fff2c8')}${ondas(136, 500, 3, -1, '#fff2c8')}${persona({ x: 180, y: 566, s: 1.55, ropa: '#b9453a', manto: '#e2b33f', piel: PIEL[3], tocado: 'velo', tela: '#f6ecd2', brazos: 'arriba', luz: true })}`)}
      ${oyente(52, 0, false)}${oyente(96, 1, false)}${oyente(272, 2, true)}${oyente(318, 3, true)}`)}`;
}

/** Proverbios 8:22-31: la Sabiduría estaba con Dios cuando afirmó los cielos, puso al mar su límite y señaló con compás el abismo. */
function sabiduriaCreacion() {
  const p = PALETAS.alba, c = '#e2b33f';
  return `${cielo(p)}${capa(1, `${halo(180, 250, 190, '#fff3c9', 0.5)}${rayo(180, 120, 180, 470, 40, 300, '#fff3c9', 0.3)}${nube(70, 210, 1.1)}${nube(296, 250, 0.9)}${nube(200, 170, 0.8, '#fffaf0', 0.8)}${lomaLuz(450, 70, 0.016, 1, '#a77f72', 1.2)}${lomaLuz(470, 46, 0.02, 4, '#8c6b5c', 1.2)}`)}
    ${capa(2, `${agua(498, '#5f9db3', 100)}<ellipse cx="180" cy="520" rx="96" ry="19" fill="none" stroke="#e8f6fa" stroke-width="3"/>${lomaLuz(560, 26, 0.02, 2, '#7f9152', 1.15)}`)}
    ${capa(3, `${suelo(590, '#6f8a46')}${ent(0.3, `${halo(180, 340, 110, '#ffe9a8', 0.55)}<path d="M180,330 L86,522 M180,330 L274,522 M180,330 L180,296" stroke="#5b3d26" stroke-width="14" stroke-linecap="round"/><circle cx="180" cy="330" r="17" fill="#5b3d26"/><circle cx="180" cy="290" r="11" fill="#5b3d26"/><path d="M180,330 L86,522 M180,330 L274,522" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M180,330 L92,512 M180,330 L268,512" stroke="#f6d77a" stroke-width="3" stroke-linecap="round"/><circle cx="180" cy="330" r="13" fill="${c}"/><circle cx="180" cy="330" r="5" fill="#fff0b8"/><path d="M180,330 L180,296" stroke="${c}" stroke-width="9" stroke-linecap="round"/><circle cx="180" cy="290" r="8" fill="#f6d77a"/><path d="M86,522 L83,534 M274,522 L277,534" stroke="#6b4a2c" stroke-width="4" stroke-linecap="round"/>`)}`)}`;
}

/** Proverbios 3:5-6; 4:18: la senda recta y la luz de la aurora que va en aumento. */
function sendaAurora() {
  const p = PALETAS.alba;
  const id = uid('s');
  return `${cielo(p)}${capa(1, `${astro(180, 430, 38, '#fff6dc')}${halo(180, 430, 260, '#ffe6b0', 0.55)}${[0, 1, 2, 3, 4, 5, 6].map((k) => rayo(180, 430, 180 + (k - 3) * 78, 120, 6, 56, '#fff1c4', 0.3)).join('')}${lomaLuz(452, 24, 0.014, 2, '#c58f6a', 1.2)}`)}
    ${capa(2, `${suelo(448, '#9aa468')}${lomaLuz(470, 20, 0.02, 1, '#86955a', 1.15)}${arbol(60, 520, 54, '#5f7a45')}${arbol(306, 512, 48, '#56703f')}${bruma(470, 60, '#f6dcae', 0.5)}`)}
    ${capa(3, `${suelo(560, '#7f9152')}<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c4"/><stop offset="1" stop-color="#e6c590"/></linearGradient></defs><path d="M172,452 L188,452 L286,720 L74,720 Z" fill="url(#${id})"/><path d="M180,452 L180,720" stroke="#f9e6b8" stroke-width="2" stroke-dasharray="14 14" opacity=".7"/>
      ${ent(0.4, persona({ x: 196, y: 608, s: 2.0, ropa: '#3f6a8a', manto: '#c9a24a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', objeto: 'baston', brazos: 'baja', luz: true }))}`)}`;
}

/** Proverbios 6:6-8: la hormiga prepara su comida en el verano; un niño la mira de cerca. */
function hormigaVerano() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 240, 34, '#fff1c0')}${lomaLuz(430, 24, 0.012, 1, '#d8b678', 1.15)}${bruma(440, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(470, '#d3ad6e')}${espigas(-20, 380, 520, 74, 17)}${espigas(-20, 380, 540, 62, 29, '#e0b955')}`)}
    ${capa(3, `${suelo(560, '#c39a68')}<path d="M276,596 Q282,520 340,514 Q392,522 400,596 Z" fill="#a9754a"/><path d="M276,596 Q282,530 316,520 Q288,540 286,596 Z" fill="#c08a5e"/><ellipse cx="340" cy="590" rx="17" ry="11" fill="#2e1d12"/>
      <path d="M70,598 Q180,584 290,596" stroke="#b08558" stroke-width="16" fill="none" stroke-linecap="round" opacity=".5"/>
      ${ent(0.4, hormiga(132, 594, 2.7, true))}${ent(0.7, hormiga(236, 590, 2.7, true))}
      ${ent(0.3, persona({ x: 46, y: 616, s: 1.5, ropa: '#8a4a36', piel: PIEL[2], tocado: 'pelo', pelo: '#241810', postura: 'rodillas', brazos: 'baja', inclina: 10 }))}`)}`;
}

/** Proverbios 15:1: una respuesta blanda frente a quien está alterado. */
function respuestaBlanda() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 250, 24, p.astro)}${lomaLuz(430, 24, 0.012, 2, '#d3ae7e', 1.15)}${casitas(210, 440, 7, '#e6cfa6', 6)}${bruma(446, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(480, '#cda776')}<rect x="20" y="360" width="190" height="180" fill="#ead7ae"/><rect x="20" y="360" width="190" height="12" fill="#cdb48a"/><rect x="104" y="440" width="46" height="100" fill="#6d5036"/>${palma(320, 520, 130)}`)}
    ${capa(3, `${suelo(566, '#c39a68')}
      ${ent(0.3, persona({ x: 110, y: 610, s: 1.75, ropa: '#9a3f33', piel: PIEL[4], tocado: 'turbante', tela: '#ead9b6', barba: '#2a1c12', brazos: 'arriba' }))}
      ${ent(0.7, `${ondas(236, 520, 3, -1, '#f4fbff')}${persona({ x: 268, y: 612, s: 1.7, ropa: '#4a6a8a', manto: '#d9c08a', piel: PIEL[5], tocado: 'velo', tela: '#f6ecd2', voltea: true, brazos: 'ofrece' })}`)}`)}`;
}

/** Proverbios 17:17: el amigo ama en todo tiempo, con sol y con lluvia. */
function amigoTodoTiempo() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(66, 250, 28, '#fff1c0')}${lomaLuz(440, 26, 0.012, 3, '#c9a67a', 1.15)}${bruma(450, 70, '#f1ddb4', 0.5)}`)}
    ${capa(2, `${suelo(486, '#b9a06a')}${arbol(300, 540, 52, '#5f7a45')}${arbol(40, 548, 46, '#6a8a4a')}`)}
    ${capa(3, `${suelo(572, '#a7895a')}<path d="M-20,640 Q180,560 400,620" stroke="#d9bd8a" stroke-width="40" fill="none" opacity=".7"/>
      ${ent(0.3, persona({ x: 140, y: 612, s: 1.75, ropa: '#9a5a3a', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abrazo' }))}
      ${ent(0.6, persona({ x: 214, y: 614, s: 1.6, ropa: '#4a6a8a', manto: '#d9c08a', piel: PIEL[0], tocado: 'velo', tela: '#f4ead0', brazos: 'abajo' }))}`)}`;
}

/** Proverbios 31:10-31: la mujer fuerte trabaja, abre su mano al pobre y su lámpara no se apaga. */
function mujerFuerte() {
  const p = PALETAS.alba;
  const vid = (x) => `<rect x="${x - 2}" y="470" width="4" height="60" fill="#7a5a3a"/><path d="M${x - 24},500 Q${x},482 ${x + 24},500 Q${x},520 ${x - 24},500 Z" fill="#6f8a46"/>${racimo(x + 8, 528, 0.7)}`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#c58f6a', 1.2)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#a9b06a')}${[44, 112, 188, 262, 330].map(vid).join('')}`)}
    ${capa(3, `${suelo(566, '#b99a62')}
      <rect x="22" y="560" width="46" height="8" fill="#8a6a46"/><rect x="28" y="568" width="5" height="42" fill="#8a6a46"/><rect x="57" y="568" width="5" height="42" fill="#8a6a46"/>${lampara(46, 560, 1.15)}
      <path d="M92,610 L92,520" stroke="#7a5a3a" stroke-width="4" stroke-linecap="round"/><ellipse cx="92" cy="512" rx="11" ry="13" fill="#f4eee0"/><circle cx="88" cy="508" r="6" fill="#fffaf0"/><path d="M92,524 Q100,540 112,548" stroke="#d9c9a8" stroke-width="1.6" fill="none"/>
      ${ent(0.3, persona({ x: 168, y: 612, s: 2.0, ropa: '#a5503a', manto: '#e2b33f', piel: PIEL[3], tocado: 'velo', tela: '#f4ead0', brazos: 'ofrece', objeto: 'pan' }))}
      ${ent(0.7, persona({ x: 278, y: 612, s: 1.7, ropa: '#6f6a5e', piel: PIEL[4], tocado: 'turbante', tela: '#bdb29a', postura: 'sentado', voltea: true, brazos: 'ofrece' }))}`)}`;
}

/** Eclesiastés 1:1-3: el Predicador, rey en Jerusalén, mira todo lo que se hace debajo del sol. */
function predicadorSol() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(86, 270, 38, '#fff1c0')}${halo(86, 270, 150, '#ffe6a0', 0.4)}${lomaLuz(440, 24, 0.012, 1, '#d6b285', 1.15)}${bruma(450, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${casitas(-10, 520, 9, '#ead7b0', 14)}${muralla(150, 530, 230, 90, '#d9c09a', false)}${casitas(180, 440, 7, '#e8d3ac', 8)}`)}
    ${capa(3, `${suelo(572, '#b78f5e')}<rect x="-20" y="574" width="400" height="9" fill="#9a7650"/>
      ${ent(0.3, persona({ x: 262, y: 612, s: 1.85, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[1], tocado: 'corona', pelo: '#241810', barba: '#2a1c12', voltea: true, brazos: 'senala' }))}
      ${ent(0.7, `<g class="marcha" style="--dx:8px">${persona({ x: 74, y: 612, s: 1.35, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'carga', objeto: 'ladrillo' })}</g>`)}`)}`;
}

/** Eclesiastés 1:5-7: el sol sale y se pone, el viento gira, los ríos van al mar y el mar no se llena. */
function ciclosNaturaleza() {
  const p = PALETAS.alba;
  const giro = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" opacity=".85"><path d="M-60,0 Q-30,-14 0,0 Q22,10 36,-6 Q48,-22 32,-26 Q18,-26 20,-14"/><path d="M-50,22 Q-20,12 8,22 Q28,28 40,18"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(60, 410, 30, '#fff0c8')}<path d="M60,410 Q180,170 304,410" stroke="#fff3d6" stroke-width="2.6" stroke-dasharray="6 9" fill="none" opacity=".75"/><circle cx="304" cy="410" r="20" fill="#f0c07a" opacity=".8"/>${giro(190, 300, 1.2)}${giro(110, 238, 0.8)}${lomaLuz(470, 34, 0.016, 2, '#a77f72', 1.2)}`)}
    ${capa(2, `${lomaLuz(512, 26, 0.02, 5, '#8c6b5c', 1.2)}<path d="M334,492 Q300,516 248,526 Q196,536 182,568" stroke="#6aa6bf" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M30,504 Q86,522 126,540 Q164,552 182,568" stroke="#6aa6bf" stroke-width="13" fill="none" stroke-linecap="round"/>`)}
    ${capa(3, `${agua(566, '#4f8aa3', 160)}${[0, 1, 2, 3, 4].map((k) => `<path d="M${-10 + k * 80},${600 + (k % 2) * 16} q22,-10 44,0 t44,0" stroke="#bfe3ef" stroke-width="2.2" fill="none" opacity=".7"/>`).join('')}`)}`;
}

/** Eclesiastés 2:4-11: casas, viñas, huertos y estanques de agua que el Predicador hizo para sí. */
function huertoEstanques() {
  const p = PALETAS.dia;
  const vid = (x) => `<rect x="${x - 2}" y="570" width="4" height="40" fill="#7a5a3a"/><circle cx="${x}" cy="566" r="16" fill="#5f7a3a"/><circle cx="${x - 6}" cy="562" r="9" fill="#6f8a46"/>${racimo(x + 4, 594, 0.55)}`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 26, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#cfae7e', 1.15)}${bruma(440, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(478, '#a9b06a')}<rect x="14" y="380" width="128" height="104" fill="#ead7ae"/><rect x="8" y="372" width="140" height="12" fill="#c9a870"/><rect x="62" y="430" width="32" height="54" fill="#6d5036"/>${arbol(206, 506, 50, '#5f7a45')}${arbol(262, 512, 44, '#6a8a4a')}${arbol(326, 506, 54, '#56703f')}`)}
    ${capa(3, `${suelo(556, '#8fa05a')}<ellipse cx="148" cy="600" rx="74" ry="20" fill="#5f9db3"/><ellipse cx="148" cy="596" rx="60" ry="13" fill="#8cc4d6"/><path d="M110,600 q18,-6 36,0 M158,594 q14,-5 30,0" stroke="#e8f6fa" stroke-width="2" fill="none"/>${[240, 276, 312, 348].map(vid).join('')}
      ${ent(0.3, persona({ x: 52, y: 618, s: 1.9, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[1], tocado: 'corona', pelo: '#241810', barba: '#2a1c12', brazos: 'abajo' }))}`)}`;
}

/** Eclesiastés 3:1-8: todo tiene su tiempo: plantar y cosechar, abrazar. */
function tiempoDeTodo() {
  const p = PALETAS.dia;
  const brote = (x, y) => `<path d="M${x},${y} L${x},${y - 14} M${x},${y - 10} Q${x - 8},${y - 16} ${x - 10},${y - 10} M${x},${y - 12} Q${x + 8},${y - 18} ${x + 10},${y - 12}" stroke="#4f8a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(180, 230, 30, p.astro)}${lomaLuz(430, 24, 0.012, 1, '#d3ae7e', 1.15)}${bruma(440, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(476, '#b99a62')}<path d="M-40,520 L400,520 M-40,540 L400,540" stroke="#8a6a42" stroke-width="2" opacity=".4"/>${espigas(210, 400, 520, 66, 31)}${espigas(210, 400, 546, 56, 43, '#e0b955')}${[8, 40, 70, 100, 130, 160].map((x, i) => brote(x, 520 + (i % 2) * 22)).join('')}`)}
    ${capa(3, `${suelo(580, '#9a7650')}${gavilla(326, 604, '#d0a04a')}${gavilla(352, 610, '#c99a40')}
      ${ent(0.3, persona({ x: 52, y: 612, s: 1.6, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', postura: 'rodillas', brazos: 'baja', inclina: 8 }))}${brote(96, 604)}${brote(112, 608)}
      ${ent(0.6, `${persona({ x: 176, y: 612, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#f1e5c9', brazos: 'abrazo' })}${persona({ x: 224, y: 612, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abrazo', voltea: true })}`)}`)}`;
}

/** Eclesiastés 3:12-13; 9:7: comer el pan con gozo y disfrutar del trabajo es don de Dios. */
function panTrabajo() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(66, 240, 26, p.astro)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${bruma(440, 70, '#f6e3bd', 0.5)}`)}
    ${capa(2, `${suelo(478, '#cda776')}${espigas(-20, 380, 530, 70, 51)}${arbol(310, 520, 56, '#5f7a45')}`)}
    ${capa(3, `${suelo(566, '#c39a68')}
      <rect x="128" y="548" width="106" height="12" fill="#8a5a33"/><rect x="136" y="560" width="8" height="52" fill="#6b4a2c"/><rect x="218" y="560" width="8" height="52" fill="#6b4a2c"/>
      <ellipse cx="158" cy="544" rx="22" ry="8" fill="#c98f4c"/><path d="M146,543 Q158,539 170,543" stroke="#e8b878" stroke-width="2" fill="none"/><ellipse cx="190" cy="546" rx="18" ry="6.6" fill="#d9a05c"/>${jarra(214, 548, 30, '#b8693f')}
      ${ent(0.3, persona({ x: 56, y: 600, s: 1.65, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece', objeto: 'pan' }))}
      ${ent(0.6, persona({ x: 306, y: 600, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#f4ead0', postura: 'sentado', voltea: true, brazos: 'ofrece' }))}`)}`;
}

/** Eclesiastés 4:9-12: dos son mejores que uno, uno levanta al que cae, y el cordón de tres dobleces no se rompe pronto. */
function cordonTres() {
  const p = PALETAS.alba;
  const hebra = (c, fase) => { let d = `M30,${340 + 0}`; for (let x = 30; x <= 330; x += 6) d += ` L${x},${f1(340 + Math.sin(x * 0.12 + fase) * 13 + (x - 180) * (x - 180) * 0.0009 * 0)}`; return `<path d="${d}" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>`; };
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#c58f6a', 1.2)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(490, '#b9a06a')}${arbol(318, 540, 50, '#5f7a45')}${arbol(30, 544, 44, '#6a8a4a')}${halo(180, 340, 160, '#fff1c4', 0.3)}${hebra('#8a2f27', 0)}${hebra('#c9902a', 2.1)}${hebra('#3f6a8a', 4.2)}<circle cx="30" cy="340" r="9" fill="#5b3d26"/><circle cx="330" cy="340" r="9" fill="#5b3d26"/>`)}
    ${capa(3, `${suelo(574, '#a7895a')}
      ${ent(0.3, persona({ x: 106, y: 612, s: 1.8, ropa: '#3f5e78', manto: '#d9c08a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece' }))}
      ${ent(0.6, persona({ x: 250, y: 610, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#f1e5c9', postura: 'rodillas', voltea: true, brazos: 'arriba' }))}`)}`;
}

/** Eclesiastés 12:1-2: acuérdate de tu Creador en los días de tu juventud, mientras brillan el sol, la luna y las estrellas. */
function jovenAmanecer() {
  const p = PALETAS.alba;
  return `${cielo({ cielo: ['#8fb0d6', '#f6d9a4'] })}${capa(1, `${estrellasSuaves()}${astro(270, 280, 34, '#fff3c8')}<circle cx="82" cy="236" r="19" fill="#f4f1e4"/><circle cx="90" cy="232" r="17" fill="#c9d4ea" opacity=".55"/>${lomaLuz(440, 30, 0.012, 2, '#b99070', 1.2)}${bruma(450, 70, '#f6dcae', 0.5)}`)}
    ${capa(2, `${suelo(496, '#8fa05a')}${lomaLuz(520, 22, 0.02, 4, '#7d9250', 1.15)}${arbol(300, 552, 54, '#5f7a45')}`)}
    ${capa(3, `${suelo(580, '#728a46')}${polvo(10, 5, 20, 340, 500, 600, '#fff6dc')}
      ${ent(0.4, persona({ x: 150, y: 612, s: 1.85, ropa: '#4a6a9a', manto: '#e8d6a0', piel: PIEL[1], tocado: 'pelo', pelo: '#241810', brazos: 'ora', luz: true }))}`)}`;
}
function estrellasSuaves() {
  const r = azar(9);
  return Array.from({ length: 12 }, () => `<circle cx="${f1(20 + r() * 320)}" cy="${f1(150 + r() * 90)}" r="${f1(1 + r() * 1.2)}" fill="#ffffff" opacity=".8"/>`).join('');
}

export const ARTES_SABIDURIA = {
  'padres-ensenan': padresEnsenan,
  'sabiduria-plaza': sabiduriaPlaza,
  'sabiduria-creacion': sabiduriaCreacion,
  'senda-aurora': sendaAurora,
  'hormiga-verano': hormigaVerano,
  'respuesta-blanda': respuestaBlanda,
  'amigo-todo-tiempo': amigoTodoTiempo,
  'mujer-fuerte': mujerFuerte,
  'predicador-sol': predicadorSol,
  'ciclos-naturaleza': ciclosNaturaleza,
  'huerto-estanques': huertoEstanques,
  'tiempo-de-todo': tiempoDeTodo,
  'pan-trabajo': panTrabajo,
  'cordon-tres': cordonTres,
  'joven-amanecer': jovenAmanecer,
};
