// Dibujos de Ester y Job (dic 2026): cada uno muestra la escena de su pasaje.
// Cada arte dice en scripts/datos/escrituras/artes/ester-job.json qué muestra y a qué pasajes corresponde.
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, tono, persona, palma, arbol, columna, muralla, casitas, jarra, rollo, bruma, lomaLuz, tienda, oveja, camello, cabra, canasta, lampara } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias
/** Cortina de palacio colgada entre dos columnas. */
const cortina = (x, y, w, h, c) => `<path d="M${x},${y} L${x + w},${y} L${x + w},${y + h} Q${x + w * 0.75},${y + h - 12} ${x + w * 0.5},${y + h} Q${x + w * 0.25},${y + h - 12} ${x},${y + h} Z" fill="${c}"/><path d="M${x + w * 0.25},${y} L${x + w * 0.25},${y + h - 8} M${x + w * 0.5},${y} L${x + w * 0.5},${y + h} M${x + w * 0.75},${y} L${x + w * 0.75},${y + h - 8}" stroke="${tono(c, 0.8)}" stroke-width="2"/>`;
/** Trono con respaldo alto y dos escalones. */
const trono = (x, y, c = '#b8793a') => `<rect x="${x - 56}" y="${y - 12}" width="112" height="12" fill="#d9c39a"/><rect x="${x - 44}" y="${y - 24}" width="88" height="12" fill="#cdb48a"/><rect x="${x - 22}" y="${y - 120}" width="44" height="98" fill="${c}"/><path d="M${x - 24},${y - 120} Q${x},${y - 146} ${x + 24},${y - 120} Z" fill="#e2b33f"/><rect x="${x - 26}" y="${y - 62}" width="52" height="10" fill="#e2b33f"/>`;
/** Caballo de lado, mirando a la izquierda. */
const caballo = (x, y, s = 1, color = '#b07a4a', manta = '#9a3f5a') => `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="4" cy="1" rx="62" ry="4" fill="#000" opacity=".16"/><path d="M-46,-40 L-48,0 M-30,-40 L-31,0 M32,-40 L33,0 M48,-40 L50,0" stroke="${tono(color, 0.72)}" stroke-width="9" stroke-linecap="round"/><ellipse cx="0" cy="-58" rx="64" ry="28" fill="${color}"/><path d="M-50,-70 Q-66,-96 -78,-108 L-96,-100 Q-100,-88 -92,-80 L-72,-62 Q-60,-52 -44,-50 Z" fill="${color}"/><path d="M-78,-108 L-100,-102 Q-108,-96 -104,-90 L-92,-92 Z" fill="${tono(color, 1.12)}"/><path d="M-70,-110 L-60,-122 L-62,-104 Z" fill="${tono(color, 0.7)}"/><path d="M-62,-104 Q-48,-118 -34,-96 L-48,-72 Z" fill="${tono('#5b3a22', 1)}"/><path d="M60,-70 Q82,-62 80,-30 Q72,-50 58,-52 Z" fill="${tono('#5b3a22', 1)}"/><path d="M-26,-84 L26,-84 L22,-48 L-22,-48 Z" fill="${manta}"/><path d="M-26,-84 L26,-84" stroke="#e2b33f" stroke-width="3"/><path d="M-26,-48 L22,-48" stroke="#e2b33f" stroke-width="3"/></g>`;
/** Mesa baja con tela, pan, fruta y una jarra. */
const mesa = (x, y, w, tela = '#e8dfc8') => `<rect x="${x}" y="${y - 40}" width="${w}" height="40" fill="${tela}"/><rect x="${x}" y="${y - 44}" width="${w}" height="8" fill="${tono(tela, 0.85)}"/><ellipse cx="${x + 24}" cy="${y - 50}" rx="14" ry="5" fill="#c98f4c"/><circle cx="${x + w * 0.5}" cy="${y - 52}" r="6" fill="#b0463c"/><circle cx="${x + w * 0.5 + 12}" cy="${y - 51}" r="6" fill="#d9a531"/><circle cx="${x + w * 0.5 + 6}" cy="${y - 58}" r="6" fill="#7a5a8f"/>${jarra(x + w - 18, y - 44, 26, '#c7b49a')}`;

// ------------------------------------------------------------------ Ester
/** Ester, la joven judía, es coronada reina en el palacio de Susa (Est 2:5-7, 17). */
function esterReina() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(440, 26, 0.012, 2, '#c79373', 1.15)}${casitas(10, 440, 5, '#d8b894', 4)}${bruma(450, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#d6b88a')}${columna(34, 560, 26, 250)}${columna(326, 560, 26, 250)}${cortina(50, 330, 260, 150, '#8a5a8f')}${halo(180, 420, 150, '#ffe3a0', 0.4)}`)}
    ${capa(3, `${suelo(572, '#d9c39a')}<rect x="90" y="572" width="180" height="14" fill="#e8d6ae"/><rect x="110" y="560" width="140" height="14" fill="#cdb48a"/>${ent(0.3, persona({ x: 66, y: 612, s: 1.35, ropa: '#6f8f6a', piel: PIEL[3], tocado: 'velo', tela: '#efe3c8', brazos: 'abajo' }))}${ent(0.5, persona({ x: 168, y: 566, s: 1.95, ropa: '#9a4f7a', manto: '#e2b33f', piel: PIEL[5], tocado: 'corona', pelo: '#2a1d15', brazos: 'abajo', luz: true }))}${ent(0.9, persona({ x: 268, y: 612, s: 1.7, ropa: '#d9c8a0', manto: '#6a3f7a', piel: PIEL[1], tocado: 'corona', barba: '#2a1c12', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Mardoqueo, sentado a la puerta del rey, no se inclina ante Amán mientras los demás sí (Est 2:19, 21; 3:1-5). */
function mardoqueoPuerta() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(430, 24, 0.012, 1, '#d6b285', 1.15)}${casitas(230, 430, 5, '#d8bf98', 6)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${muralla(70, 520, 220, 110, '#d3b88e', true)}<path d="M146,520 L146,452 Q180,420 214,452 L214,520 Z" fill="#7a5a3c"/><path d="M158,520 L158,456 Q180,434 202,456 L202,520 Z" fill="#c9b08a"/>`)}
    ${capa(3, `${suelo(574, '#c8a07a')}${ent(0.3, persona({ x: 44, y: 606, s: 1.5, ropa: '#7a8f5a', piel: PIEL[2], tocado: 'turbante', tela: '#e8dfc8', inclina: 28, brazos: 'abajo' }))}${ent(0.5, persona({ x: 112, y: 612, s: 1.55, ropa: '#6f8fa8', piel: PIEL[4], tocado: 'turbante', tela: '#efe6d0', inclina: 28, brazos: 'abajo' }))}${ent(0.8, persona({ x: 196, y: 612, s: 1.85, ropa: '#9a3f5a', manto: '#e2b33f', piel: PIEL[3], tocado: 'turbante', tela: '#e8c65a', barba: '#2a1c12', brazos: 'abajo' }))}${ent(1.1, persona({ x: 300, y: 606, s: 1.8, ropa: '#6b8a4a', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#cfc6b4', brazos: 'cara', postura: 'sentado', voltea: true }))}`)}`;
}

/** Cartas del rey escritas en la lengua de cada pueblo y selladas con su anillo (Est 3:12). */
function cartaAnillo() {
  const p = PALETAS.tarde, r = azar(23);
  let lineas = '';
  for (let i = 0; i < 8; i++) lineas += `<rect x="${86 + (i % 2) * 2}" y="${338 + i * 16}" width="${176 - r() * 40}" height="4" rx="2" fill="#8a6a44" opacity=".75"/>`;
  return `${cielo(p)}${capa(1, `${astro(290, 262, 22, p.astro)}${lomaLuz(430, 30, 0.012, 3, '#8c5458', 1.2)}${casitas(20, 430, 5, '#a47a6a', 8)}${bruma(450, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(500, '#b98f68')}<rect x="60" y="300" width="240" height="190" rx="6" fill="#ecdcb3"/><rect x="48" y="294" width="14" height="202" rx="7" fill="#8a5a33"/><rect x="298" y="294" width="14" height="202" rx="7" fill="#8a5a33"/>${lineas}<circle cx="180" cy="462" r="20" fill="#a8321f"/><circle cx="180" cy="462" r="12" fill="#c9462f"/>`)}
    ${capa(3, `${suelo(574, '#c8a07a')}<g transform="translate(180,542)">${halo(0, 0, 60, '#ffe08a', 0.5)}<circle cx="0" cy="0" r="24" fill="none" stroke="#8a5f12" stroke-width="8"/><rect x="-12" y="-40" width="24" height="18" rx="5" fill="#8a5f12"/><rect x="-7" y="-36" width="14" height="10" rx="3" fill="#a8321f"/></g>${ent(0.3, persona({ x: 62, y: 610, s: 1.5, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', brazos: 'escribe', postura: 'sentado' }))}${ent(0.7, `<g class="marcha" style="--dx:10px">${persona({ x: 300, y: 612, s: 1.55, ropa: '#9a6f3a', piel: PIEL[0], tocado: 'turbante', tela: '#e8dfc8', brazos: 'carga', objeto: 'rollo', voltea: true })}</g>`)}`)}`;
}

/** Mardoqueo, de luto, y Ester con su gente en ayuno: tres días sin comer ni beber (Est 4:1-3, 15-17). */
function ayunoSusa() {
  const p = PALETAS.tarde;
  const cuenco = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="16" ry="6" fill="#8f6a46"/><ellipse cx="${x}" cy="${y - 1.5}" rx="12" ry="3.6" fill="#d9c9ab"/>`;
  return `${cielo(p)}${capa(1, `${astro(80, 270, 24, p.astro)}${lomaLuz(430, 30, 0.012, 2, '#8c5458', 1.2)}${casitas(210, 430, 6, '#a47a6a', 5)}${bruma(450, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(500, '#b98f68')}${muralla(-10, 520, 130, 70, '#c9a98a', false)}${palma(320, 520, 110, '#6b7a4a')}`)}
    ${capa(3, `${suelo(574, '#c8a07a')}${cuenco(300, 606)}${jarra(330, 606, 28, '#d2bfa0')}${ent(0.3, persona({ x: 52, y: 606, s: 1.45, ropa: '#9a8a6a', piel: PIEL[4], tocado: 'turbante', tela: '#b8a98a', barba: '#b8aea0', brazos: 'cara', postura: 'sentado' }))}${ent(0.5, persona({ x: 112, y: 612, s: 1.55, ropa: '#a8987a', piel: PIEL[2], tocado: 'velo', tela: '#c9bba0', brazos: 'cara', postura: 'sentado' }))}${ent(0.8, persona({ x: 200, y: 608, s: 1.95, ropa: '#e8dfc8', manto: '#9a4f7a', piel: PIEL[5], tocado: 'corona', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

/** Ester entra ante el rey sin ser llamada y él le extiende el cetro de oro (Est 5:1-3). */
function esterCetro() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 22, p.astro)}${lomaLuz(430, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#d6b88a')}${columna(24, 560, 24, 260)}${columna(336, 560, 24, 260)}${cortina(60, 300, 240, 180, '#8a5a8f')}${halo(270, 440, 130, '#ffe3a0', 0.4)}`)}
    ${capa(3, `${suelo(574, '#d9c39a')}${trono(270, 590)}${ent(0.3, persona({ x: 272, y: 570, s: 1.85, ropa: '#d9c8a0', manto: '#6a3f7a', piel: PIEL[1], tocado: 'corona', barba: '#2a1c12', brazos: 'ofrece', voltea: true }))}<g class="luz"><path d="M232,492 L146,520" stroke="#e2b33f" stroke-width="5" stroke-linecap="round"/><circle cx="144" cy="521" r="6" fill="#f2c14e"/></g>${ent(0.7, persona({ x: 90, y: 612, s: 1.95, ropa: '#9a4f7a', manto: '#e8c65a', piel: PIEL[5], tocado: 'corona', brazos: 'ofrece', luz: true }))}`)}`;
}

/** El rey no puede dormir y le leen el libro de las memorias; la luna se asoma (Est 6:1-3). */
function reyDesvelo() {
  const p = PALETAS.adentro;
  const luna = `<circle cx="290" cy="300" r="26" fill="#f6efd8"/><circle cx="302" cy="294" r="23" fill="#2c3567"/>`;
  return `${cielo(p)}${capa(1, `${estrellas(30, 9, 260)}<rect x="226" y="230" width="116" height="170" rx="58" fill="#2c3567"/>${luna}`)}
    ${capa(2, `${suelo(500, '#8a7058')}<rect x="20" y="360" width="190" height="140" fill="#a07a50"/>${cortina(14, 310, 202, 70, '#8a5a8f')}`)}
    ${capa(3, `${suelo(572, '#b99b73')}<rect x="14" y="520" width="196" height="46" fill="#8a5a33"/><rect x="22" y="486" width="180" height="40" rx="8" fill="#e8dfc8"/><rect x="22" y="526" width="180" height="26" fill="#c8665a"/>${ent(0.3, persona({ x: 84, y: 560, s: 1.55, ropa: '#e8dfc8', piel: PIEL[1], tocado: 'pelo', pelo: '#3a2a20', barba: '#2a1c12', brazos: 'cara' }))}${lampara(250, 566, 1.7)}${ent(0.8, persona({ x: 308, y: 612, s: 1.7, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', brazos: 'escribe', objeto: 'rollo', voltea: true }))}`)}`;
}

/** Mardoqueo es honrado: viste ropa real y va a caballo por la plaza de la ciudad (Est 6:10-11). */
function mardoqueoHonra() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(420, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(436, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${casitas(0, 480, 8, '#e0c9a0', 11)}${casitas(180, 480, 8, '#d8bf98', 15)}${muralla(40, 500, 280, 60, '#cdb08a', false)}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${ent(0.3, persona({ x: 52, y: 606, s: 1.65, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', brazos: 'baja' }))}${ent(0.6, `<g class="marcha" style="--dx:8px">${persona({ x: 210, y: 500, s: 1.55, ropa: '#6a3f7a', manto: '#e2b33f', piel: PIEL[1], tocado: 'corona', barba: '#cfc6b4', brazos: 'abajo', voltea: true, luz: true })}${caballo(226, 600, 1.15)}</g>`)}${ent(1, persona({ x: 322, y: 612, s: 1.4, ropa: '#9a6f3a', piel: PIEL[0], tocado: 'turbante', tela: '#e8dfc8', brazos: 'arriba', voltea: true }))}`)}`;
}

/** El banquete de la reina: Ester habla ante el rey y pide por su pueblo (Est 7:1-4). */
function banqueteEster() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(290, 260, 22, p.astro)}${lomaLuz(430, 30, 0.012, 3, '#8c5458', 1.2)}${bruma(450, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(500, '#b98f68')}${columna(24, 560, 24, 250)}${columna(336, 560, 24, 250)}${cortina(60, 320, 240, 150, '#8a5a8f')}${halo(180, 430, 150, '#ffd58a', 0.4)}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${mesa(118, 590, 124)}${ent(0.3, persona({ x: 66, y: 612, s: 1.95, ropa: '#9a4f7a', manto: '#e8c65a', piel: PIEL[5], tocado: 'corona', brazos: 'ofrece', luz: true }))}${ent(0.7, persona({ x: 300, y: 606, s: 1.7, ropa: '#d9c8a0', manto: '#6a3f7a', piel: PIEL[1], tocado: 'corona', barba: '#2a1c12', brazos: 'abajo', postura: 'sentado', voltea: true }))}`)}`;
}

/** Purim: la tristeza se vuelve alegría; la gente comparte porciones y regalos, y a los pobres (Est 8:16-17; 9:22). */
function purimPorciones() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 1, '#d6b285', 1.15)}${casitas(180, 430, 6, '#d8bf98', 7)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${arbol(300, 530, 40, '#6b7a4a')}${palma(30, 530, 120)}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${mesa(130, 600, 100)}${ent(0.3, persona({ x: 52, y: 612, s: 1.7, ropa: '#6f8f6a', piel: PIEL[3], tocado: 'velo', tela: '#efe3c8', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.6, persona({ x: 104, y: 608, s: 1.5, ropa: '#a8987a', piel: PIEL[2], tocado: 'turbante', tela: '#c9bba0', barba: '#b8aea0', brazos: 'baja' }))}${ent(0.9, persona({ x: 270, y: 612, s: 1.7, ropa: '#9a3f5a', piel: PIEL[5], tocado: 'pelo-largo', pelo: '#3a2a20', brazos: 'arriba' }))}${ent(1.1, persona({ x: 322, y: 612, s: 1.4, ropa: '#6f8fa8', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', brazos: 'ofrece', objeto: 'pan', voltea: true }))}${canasta(250, 606, 0.8)}`)}`;
}


// ------------------------------------------------------------------ Job
/** Job, un hombre recto de la tierra de Hus, con sus rebaños y sus hijos (Job 1:1-5). */
function jobRebanos() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 24, p.astro)}${lomaLuz(430, 30, 0.012, 1, '#d6b285', 1.15)}${tienda(60, 450, 70, 50, '#b8946a')}${tienda(140, 452, 60, 44, '#a88458')}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${oveja(40, 552, 1.5)}${oveja(96, 540, 1.3, true)}${oveja(300, 546, 1.4)}${camello(330, 530, 0.9, '#b48552', '#7a3f2e', true)}${palma(20, 500, 100)}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${ent(0.3, persona({ x: 176, y: 610, s: 2, ropa: '#6f8a5a', manto: '#c9a24a', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#cfc6b4', brazos: 'abajo', objeto: 'baston', luz: true }))}${ent(0.7, persona({ x: 86, y: 612, s: 1.2, ropa: '#9a3f5a', piel: PIEL[3], tocado: 'pelo-largo', pelo: '#3a2a20', brazos: 'abajo' }))}${ent(0.9, persona({ x: 268, y: 612, s: 1.25, ropa: '#6f8fa8', piel: PIEL[5], tocado: 'turbante', tela: '#efe6d0', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Job, solo y en silencio, sentado entre la ceniza con su manto rasgado (Job 1:20-22; 2:8). */
function jobCeniza() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(260, 330, 26, p.astro)}${lomaLuz(450, 40, 0.01, 2, '#8c5458', 1.2)}${bruma(468, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(512, '#b98f68')}`)}
    ${capa(3, `${suelo(580, '#c8a07a')}<ellipse cx="180" cy="596" rx="120" ry="24" fill="#c9c0b2"/><ellipse cx="180" cy="590" rx="92" ry="16" fill="#ddd6c8"/>${ent(0.3, persona({ x: 168, y: 598, s: 2.15, ropa: '#9a8a6a', piel: PIEL[2], tocado: 'turbante', tela: '#d8cfba', barba: '#b8aea0', brazos: 'cara', postura: 'sentado' }))}<path d="M262,596 L282,586 L290,600 L270,606 Z" fill="#8a6f4a"/><path d="M296,598 L314,592 L316,604 L300,608 Z" fill="#a8896a"/>`)}`;
}

/** Los tres amigos llegan y se sientan en tierra con Job siete días y siete noches, sin decir palabra (Job 2:11-13). */
function amigosSieteDias() {
  const p = PALETAS.tarde;
  let dias = '';
  for (let i = 0; i < 7; i++) {
    const x = 60 + i * 40, y = 262 - Math.sin((i / 6) * Math.PI) * 40;
    dias += i % 2 === 0 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="#ffd36b"/>` : `<circle cx="${f1(x)}" cy="${f1(y)}" r="9" fill="#e8e2d0"/><circle cx="${f1(x + 4)}" cy="${f1(y - 3)}" r="8" fill="#4e3557"/>`;
  }
  return `${cielo(p)}${capa(1, `${dias}${lomaLuz(450, 34, 0.011, 3, '#8c5458', 1.2)}${bruma(468, 80, '#f0b88a', 0.4)}`)}
    ${capa(2, `${suelo(520, '#b98f68')}${palma(330, 530, 100, '#6b7a4a')}`)}
    ${capa(3, `${suelo(578, '#c8a07a')}${ent(0.3, persona({ x: 50, y: 604, s: 1.6, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', barba: '#2a1c12', brazos: 'cara', postura: 'sentado' }))}${ent(0.5, persona({ x: 112, y: 612, s: 1.7, ropa: '#9a6f3a', piel: PIEL[0], tocado: 'turbante', tela: '#e8dfc8', brazos: 'abajo', postura: 'sentado' }))}${ent(0.8, persona({ x: 184, y: 606, s: 2.05, ropa: '#9a8a6a', piel: PIEL[2], tocado: 'turbante', tela: '#d8cfba', barba: '#b8aea0', brazos: 'cara', postura: 'sentado' }))}${ent(1.1, persona({ x: 322, y: 612, s: 1.7, ropa: '#6b8a4a', piel: PIEL[5], tocado: 'turbante', tela: '#efe6d0', barba: '#3a2a20', brazos: 'abajo', postura: 'sentado', voltea: true }))}`)}`;
}

/** Los amigos de Job le explican y le insisten, y él, sentado, pregunta a Dios por qué (Job 4:7; 8:5-6; 13:3). */
function amigosHablan() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${palma(330, 520, 110)}${palma(18, 524, 90)}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${ent(0.3, persona({ x: 50, y: 612, s: 1.75, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.6, persona({ x: 118, y: 612, s: 1.75, ropa: '#9a6f3a', piel: PIEL[0], tocado: 'turbante', tela: '#e8dfc8', brazos: 'ofrece' }))}${ent(0.9, persona({ x: 186, y: 612, s: 1.75, ropa: '#6b8a4a', piel: PIEL[5], tocado: 'turbante', tela: '#efe6d0', barba: '#3a2a20', brazos: 'senala' }))}${ent(1.2, persona({ x: 298, y: 606, s: 2, ropa: '#9a8a6a', piel: PIEL[2], tocado: 'turbante', tela: '#d8cfba', barba: '#b8aea0', brazos: 'cara', postura: 'sentado', voltea: true }))}`)}`;
}

/** Job, con el rostro al cielo, dice: yo sé que mi Redentor vive; sale el sol sobre la loma (Job 19:23-27). */
function jobRedentor() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${halo(180, 400, 240, '#ffe9b8', 0.55)}${astro(180, 420, 34, p.astro)}${lomaLuz(450, 40, 0.01, 1, '#c79373', 1.25)}${bruma(468, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(520, '#c69a70')}${palma(40, 530, 100, '#6b7a4a')}`)}
    ${capa(3, `${suelo(580, '#d9b890')}<ellipse cx="180" cy="598" rx="110" ry="20" fill="#d6cfc0"/>${ent(0.3, persona({ x: 180, y: 604, s: 2.1, ropa: '#9a8a6a', manto: '#e8c65a', piel: PIEL[2], tocado: 'turbante', tela: '#efe6d0', barba: '#b8aea0', postura: 'rodillas', brazos: 'arriba', luz: true }))}${ent(0.9, `<g transform="translate(300,590)">${rollo(0, 0, 40)}</g>`)}`)}`;
}

/** Dios responde a Job desde el torbellino; Job escucha de pie, con la cabeza inclinada (Job 38:1-3; 40:3-5; 42:1-6). */
function torbellinoVoz() {
  // Job 38:1: Dios responde desde un torbellino. El remolino va a un lado, hecho de vueltas de nube que se angostan hasta el suelo, y Job escucha.
  const p = PALETAS.tarde;
  let giros = '';
  for (let i = 6; i >= 0; i--) {
    const y = 210 + i * 42, w = 104 - i * 12.5, x = 222 + Math.round(Math.sin(i * 1.15) * 12), alto = 24 - i * 1.4;
    giros += `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${alto}" fill="${i % 2 ? '#d5cdbd' : '#e9e2d3'}" stroke="#6a6254" stroke-width="2.5"/><path d="M${x - w * 0.72},${y + 3} Q${x},${y + alto * 0.9} ${x + w * 0.72},${y - 3}" stroke="#8f8676" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  }
  const polvo = `<ellipse cx="226" cy="512" rx="58" ry="10" fill="#e9e2d3" opacity=".75"/><ellipse cx="196" cy="520" rx="26" ry="6" fill="#d5cdbd" opacity=".7"/>`;
  return `${cielo(p)}${capa(1, `${halo(222, 330, 210, '#fff2cf', 0.5)}${rayo(222, 190, 222, 560, 70, 260, '#fff2cf', 0.35)}${lomaLuz(480, 30, 0.012, 3, '#8c5458', 1.2)}`)}
    ${capa(2, `${suelo(530, '#b98f68')}${polvo}${giros}${halo(222, 300, 60, '#fff8e0', 0.6)}`)}
    ${capa(3, `${suelo(584, '#c8a07a')}${ent(0.4, persona({ x: 84, y: 612, s: 1.9, ropa: '#9a8a6a', piel: PIEL[2], tocado: 'turbante', tela: '#d8cfba', barba: '#b8aea0', inclina: -6, brazos: 'abajo' }))}`)}`;
}

/** Dios pregunta a Job por el mar con su orilla, las estrellas y las cabras monteses (Job 38:8-11, 31-32; 39:1-4). */
function jobCreacion() {
  const p = PALETAS.noche;
  const pleyades = [[210, 210], [226, 200], [240, 214], [254, 204], [268, 218], [222, 228], [248, 232]].map(([x, y]) => `${halo(x, y, 13, '#fff6dc', 0.5)}<circle cx="${x}" cy="${y}" r="3.2" fill="#fff6dc"/>`).join('');
  const orion = [[70, 250], [90, 254], [110, 258]].map(([x, y]) => `${halo(x, y, 14, '#fff6dc', 0.5)}<circle cx="${x}" cy="${y}" r="3.6" fill="#fff6dc"/>`).join('') + `<circle cx="64" cy="214" r="3" fill="#ffd8a0"/><circle cx="120" cy="294" r="3" fill="#cfe0ff"/>`;
  return `${cielo(p)}${capa(1, `${estrellas(60, 12, 300)}${pleyades}${orion}${lomaLuz(430, 34, 0.012, 1, '#2c3561', 1.25)}`)}
    ${capa(2, `<path class="ev-fondo" d="M-60,470 Q40,452 130,470 L130,590 L-60,590 Z" fill="#4f8aa3"/><path d="M-20,484 l36,0 M30,500 l34,0 M-10,520 l40,0 M50,540 l38,0" stroke="#a9cfe0" stroke-width="3" stroke-linecap="round"/><path d="M130,462 L150,462 L150,600 L130,600 Z" fill="#e6d2a4"/><path d="M130,470 Q142,468 150,474" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`)}
    ${capa(3, `${suelo(586, '#a8967a')}<path d="M170,590 L200,520 L250,500 L300,520 L340,590 Z" fill="#c8b794"/><path d="M250,500 L300,520 L340,590 L290,590 Z" fill="#b5a47f"/>${ent(0.5, cabra(236, 506, 1.5, false, '#e0d6bf'))}${ent(0.8, cabra(300, 528, 1.2, true, '#d2c7ae'))}${ent(0.3, persona({ x: 80, y: 612, s: 1.6, ropa: '#9a8a6a', piel: PIEL[2], tocado: 'turbante', tela: '#d8cfba', barba: '#b8aea0', brazos: 'arriba' }))}`)}`;
}

/** Dios cambia la suerte de Job: la familia come con él, y tiene rebaños otra vez (Job 42:10-13). */
function jobRestaurado() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(430, 28, 0.012, 2, '#d6b285', 1.15)}${tienda(60, 450, 70, 50, '#b8946a')}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${oveja(30, 540, 1.4)}${oveja(80, 530, 1.2, true)}${camello(330, 506, 0.7, '#b48552', '#7a3f2e', true)}${arbol(30, 520, 36, '#6b7a4a')}`)}
    ${capa(3, `${suelo(574, '#d0aa7c')}${mesa(120, 600, 120)}${ent(0.3, persona({ x: 70, y: 612, s: 1.7, ropa: '#6f8fa8', piel: PIEL[3], tocado: 'turbante', tela: '#efe6d0', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.6, persona({ x: 178, y: 574, s: 1.9, ropa: '#6f8a5a', manto: '#c9a24a', piel: PIEL[1], tocado: 'turbante', tela: '#efe6d0', barba: '#cfc6b4', brazos: 'abajo', luz: true }))}${ent(0.9, persona({ x: 266, y: 612, s: 1.7, ropa: '#9a3f5a', piel: PIEL[5], tocado: 'pelo-largo', pelo: '#3a2a20', brazos: 'ofrece', voltea: true }))}${ent(1.1, persona({ x: 316, y: 612, s: 1.25, ropa: '#6b8a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e8dfc8', brazos: 'arriba', voltea: true }))}`)}`;
}

export const ARTES_ESTER_JOB = {
  'ester-reina': esterReina,
  'mardoqueo-puerta': mardoqueoPuerta,
  'carta-anillo': cartaAnillo,
  'ayuno-susa': ayunoSusa,
  'ester-cetro': esterCetro,
  'rey-desvelo': reyDesvelo,
  'mardoqueo-honra': mardoqueoHonra,
  'banquete-ester': banqueteEster,
  'purim-porciones': purimPorciones,
  'job-rebanos': jobRebanos,
  'job-ceniza': jobCeniza,
  'amigos-siete-dias': amigosSieteDias,
  'amigos-hablan': amigosHablan,
  'job-redentor': jobRedentor,
  'torbellino-voz': torbellinoVoz,
  'job-creacion': jobCreacion,
  'job-restaurado': jobRestaurado,
};
