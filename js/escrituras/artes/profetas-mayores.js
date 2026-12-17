// Dibujos de Isaías y Jeremías (dic 2026): cada uno muestra la escena de su pasaje y nada más.
// Cada arte dice en scripts/datos/escrituras/artes/profetas-mayores.json qué muestra y a qué pasajes corresponde.
import { bebe, f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, estrellas, polvo, tono, persona, arbol, casitas, jarra, rollo, agua, bruma, lomaLuz, lampara, columna, oveja, cabra, racimo, ladrillos } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de este archivo
/** Flor de almendro: cinco pétalos claros y el centro dorado. */
function flor(x, y, r) {
  const pet = [0, 1, 2, 3, 4].map((k) => { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; return `<circle cx="${f1(x + Math.cos(a) * r * 0.62)}" cy="${f1(y + Math.sin(a) * r * 0.62)}" r="${f1(r * 0.5)}" fill="${k % 2 ? '#fbe6ec' : '#f8d4de'}"/>`; }).join('');
  return `${pet}<circle cx="${x}" cy="${y}" r="${f1(r * 0.26)}" fill="#e2b23f"/>`;
}
/** Hoja alargada. */
const hoja = (x, y, ang, l, c = '#5f8a3f') => `<ellipse cx="${x}" cy="${y}" rx="${f1(l)}" ry="${f1(l * 0.36)}" fill="${c}" transform="rotate(${ang} ${x} ${y})"/>`;
/** Corazón de dos curvas, centrado en (x, y). */
const corazon = (x, y, s, c) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M0,22 C-34,-2 -22,-30 0,-14 C22,-30 34,-2 0,22 Z" fill="${c}"/></g>`;
/** Copa de la cena: pie, tallo y vaso. */
const copa = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${halo(0, -22, 46, '#ffe9a8', 0.6)}<ellipse cx="0" cy="0" rx="15" ry="4" fill="#c99a2c"/><rect x="-3" y="-18" width="6" height="18" fill="#d9a531"/><path d="M-17,-52 L17,-52 Q16,-22 0,-18 Q-16,-22 -17,-52 Z" fill="#e8bd4a"/><ellipse cx="0" cy="-52" rx="17" ry="3.6" fill="#a8332f"/></g>`;
/** Piedras apiladas de un muro bajo. */
function muroPiedras(y, alto, semilla, c1 = '#b9ab94', c2 = '#a99c86') {
  const r = azar(semilla);
  let s = '';
  for (let k = 0; k < 2; k++) for (let x = -60 + (k % 2) * 14; x < 420; x += 28) s += `<rect x="${f1(x)}" y="${f1(y + k * (alto / 2))}" width="${f1(25 + r() * 3)}" height="${f1(alto / 2 - 1)}" rx="5" fill="${(x / 28 + k) % 2 ? c1 : c2}"/>`;
  return s;
}
/** Caballo de lado, mirando a la derecha. */
function caballo(x, y, s = 1, c = '#8a5a3c') {
  const o = tono(c, 0.7);
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="1" rx="34" ry="3.4" fill="#000" opacity=".15"/><path d="M-22,-30 L-24,0 M-14,-30 L-13,0 M14,-30 L13,0 M22,-30 L24,0" stroke="${o}" stroke-width="4.4" stroke-linecap="round"/><path d="M-30,-44 Q-30,-56 -12,-56 L18,-56 Q30,-56 32,-46 L38,-70 Q41,-80 49,-80 L58,-72 Q56,-66 50,-66 L46,-54 Q40,-34 28,-32 L-18,-32 Q-30,-32 -30,-44 Z" fill="${c}"/><path d="M36,-70 L32,-84 L42,-76 Z" fill="${o}"/><path d="M33,-72 Q26,-62 30,-50" stroke="${o}" stroke-width="3" fill="none"/><path d="M-30,-48 Q-40,-44 -38,-26" stroke="${o}" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>`;
}
/** Balanza de platillos con unas monedas de plata. */
function balanza(x, y, s = 1) {
  const plato = (dx) => `<path d="M${dx - 14},-44 L${dx},-72 L${dx + 14},-44" stroke="#6a4a2c" stroke-width="1.4" fill="none"/><path d="M${dx - 16},-44 Q${dx},-34 ${dx + 16},-44 Z" fill="#d7b65c"/><ellipse cx="${dx - 4}" cy="-46" rx="4.4" ry="1.8" fill="#eceff1"/><ellipse cx="${dx + 4}" cy="-46.5" rx="4.4" ry="1.8" fill="#dfe3e6"/>`;
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-3" y="-72" width="6" height="72" fill="#6a4a2c"/><rect x="-16" y="-4" width="32" height="5" rx="2" fill="#6a4a2c"/><path d="M-30,-74 L30,-74" stroke="#7a5a38" stroke-width="3.4" stroke-linecap="round"/><circle cx="0" cy="-74" r="4" fill="#d7b65c"/>${plato(-30)}${plato(30)}</g>`;
}
/** Rueda de alfarero con una vasija que está tomando forma. */
function ruedaAlfarero(x, y, s = 1) {
  return `<g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="2" rx="46" ry="6" fill="#000" opacity=".16"/><path d="M-12,0 L-8,-26 L8,-26 L12,0 Z" fill="#8a6a46"/><ellipse cx="0" cy="-26" rx="42" ry="9" fill="#a98558"/><ellipse cx="0" cy="-30" rx="42" ry="9" fill="#c4a174"/><path d="M-20,-32 Q-26,-58 -12,-68 Q-6,-74 0,-74 Q6,-74 12,-68 Q26,-58 20,-32 Q0,-26 -20,-32 Z" fill="#b8693f"/><path d="M-20,-32 Q-26,-58 -12,-68 L-6,-66 Q-14,-52 -8,-30 Z" fill="#cf8656"/><ellipse cx="0" cy="-72" rx="10" ry="3" fill="#8f4a2a"/></g>`;
}

// ------------------------------------------------------------------ ISAÍAS
/** Isaías en el templo: luz arriba, humo en la casa y un carbón encendido en el altar (Is 6:1-8). No se dibuja a Dios. */
function isaiasBrasa() {
  const p = { cielo: ['#8d7ba6', '#f2dcb6'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' };
  return `${cielo(p)}${capa(1, `${halo(180, 190, 250, '#fff6d4', 0.75)}${rayo(180, -30, 180, 600, 90, 330, '#fff8de', 0.5)}`)}
    ${capa(2, `<rect x="-60" y="340" width="480" height="230" fill="#cdb48c"/><rect x="-60" y="340" width="480" height="12" fill="#b99a70"/>${columna(30, 572, 26, 330, '#ead9b4', '#c79a45')}${columna(330, 572, 26, 330, '#ead9b4', '#c79a45')}<path d="M-60,160 L420,160 L420,300 Q400,350 372,310 Q350,372 312,320 Q290,366 254,324 Q226,378 190,330 Q160,372 126,326 Q96,362 70,318 Q40,350 14,312 Q-20,340 -60,300 Z" fill="#ece4dc"/><path d="M-60,160 L420,160 L420,230 Q330,262 240,236 Q130,270 20,238 Q-30,250 -60,236 Z" fill="#d9cfc6"/>`)}
    ${capa(3, `${suelo(572, '#ad8563')}<rect x="206" y="548" width="112" height="60" fill="#bda27c"/><rect x="198" y="538" width="128" height="14" fill="#d6be96"/>${halo(262, 528, 64, '#ffb347', 0.7)}<circle cx="262" cy="530" r="11" fill="#e2572b"/><circle cx="262" cy="530" r="6.5" fill="#ffc46b"/><path d="M262,508 L226,466 M268,512 L240,470" stroke="#5b4a3a" stroke-width="3" stroke-linecap="round"/>${[[262, 498, 8], [270, 480, 10], [258, 460, 12], [268, 438, 14]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ece4dc" opacity=".8"/>`).join('')}${ent(0.4, persona({ x: 112, y: 608, s: 1.85, ropa: '#6b7aa0', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'cara', inclina: 5 }))}`)}`;
}

/** La viña de Isaías: en un collado fértil, con muro de piedra, una torre y un lagar en la roca (Is 5:1-7). */
function vinaCerca() {
  const p = PALETAS.dia, r = azar(19);
  const fila = (y, fase) => {
    const pts = []; for (let x = -40; x <= 400; x += 40) pts.push([x, f1(y + Math.sin(x * 0.02 + fase) * 7)]);
    const d = `M${pts.map((q) => q.join(',')).join(' L')}`;
    const uvas = pts.filter((_, k) => k % 2).map(([x, yy]) => `<circle cx="${x}" cy="${yy + 9}" r="5" fill="#5b2f6a"/><circle cx="${x + 6}" cy="${yy + 13}" r="4.4" fill="#6f3f80"/>`).join('');
    return `<path d="${d}" stroke="#4f7a3a" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${uvas}`;
  };
  return `${cielo(p)}${capa(1, `${astro(300, 220, 26, p.astro)}${lomaLuz(404, 30, 0.011, 2, '#bcc58c', 1.15)}${bruma(414, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(430, '#9aa868')}${lomaLuz(446, 22, 0.014, 1, '#8ea05e', 1.12)}${fila(470, 0)}${fila(498, 1.4)}${fila(526, 2.6)}<rect x="262" y="372" width="50" height="106" fill="#d3b98e"/><rect x="292" y="372" width="20" height="106" fill="#b99a70"/><rect x="254" y="360" width="66" height="14" fill="#a47a52"/><path d="M258,360 L287,336 L316,360 Z" fill="#8c5a3a"/><path d="M276,478 L276,440 Q287,428 298,440 L298,478 Z" fill="#3a281c"/><rect x="274" y="394" width="26" height="16" fill="#3a281c"/><path d="M18,498 Q34,452 84,448 Q124,452 138,498 Z" fill="#a39a8c"/><path d="M18,498 Q34,452 84,448 L70,498 Z" fill="#b8afa0"/><path d="M44,494 Q50,472 84,470 Q112,472 118,494 Z" fill="#7d4a3a"/><ellipse cx="84" cy="492" rx="30" ry="6" fill="#5b2f6a"/>`)}
    ${capa(3, `${suelo(582, '#8e8058')}${muroPiedras(544, 40, 5)}${racimo(64, 556, 1.1)}${racimo(300, 556, 1.05)}${[[40, 600, 9], [64, 608, 7], [88, 602, 8], [52, 618, 6], [76, 620, 7]].map(([x, y, rr]) => `<ellipse cx="${x}" cy="${y}" rx="${rr}" ry="${f1(rr * 0.65)}" fill="#b0a590"/>`).join('')}${ent(0.4, persona({ x: 214, y: 614, s: 1.75, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece' }))}`)}`;
}

/** El niño prometido: una madre con su bebé bajo una gran luz, y gente que andaba en oscuridad mira hacia arriba (Is 7:14; 9:2, 6). */
function ninoPromesa() {
  const p = PALETAS.noche;
  return `${cielo(p)}${capa(1, `${estrellas(70, 31, 300)}${halo(180, 170, 230, '#ffeab8', 0.7)}${rayo(180, -30, 180, 610, 70, 340, '#fff0c8', 0.5)}${lomaLuz(450, 30, 0.012, 2, '#2c3561', 1.3)}`)}
    ${capa(2, `${suelo(490, '#2b3262')}${casitas(14, 486, 4, '#4a5288', 7)}${casitas(236, 490, 4, '#434b82', 13)}${bruma(500, 66, '#8f8fc0', 0.3)}`)}
    ${capa(3, `${suelo(552, '#c8a07a')}${ent(0.3, persona({ x: 176, y: 606, s: 1.9, ropa: '#b2503e', manto: '#3f5e78', piel: PIEL[3], tocado: 'velo', tela: '#f1e6cc', postura: 'sentado', brazos: 'abrazo', luz: true }))}${ent(0.6, `<g transform="translate(176,548) scale(1.5)">${bebe(0, 0, 1)}</g>`)}${ent(0.9, persona({ x: 50, y: 612, s: 1.5, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'arriba' }))}${ent(1.1, persona({ x: 318, y: 614, s: 1.4, ropa: '#8a4a36', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Del tronco cortado de Isaí sale un retoño; junto a él descansan el cordero y el cabrito y un niño los guía (Is 11:1-6). */
function retonoTronco() {
  const p = PALETAS.alba;
  const hojas = [[-16, 410, -30, 17], [18, 420, 28, 17], [-18, 454, -26, 19], [20, 466, 24, 19], [-14, 498, -22, 20], [18, 508, 20, 20], [0, 394, 0, 15]];
  return `${cielo(p)}${capa(1, `${astro(86, 250, 26, p.astro)}${lomaLuz(414, 26, 0.012, 2, '#c9997a', 1.15)}${bruma(430, 80, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#a7b078')}${lomaLuz(490, 18, 0.016, 3, '#92a463', 1.1)}${halo(180, 400, 120, '#fff0b8', 0.55)}`)}
    ${capa(3, `${suelo(560, '#7f9152')}<path d="M110,604 Q130,590 150,592 M250,604 Q232,590 212,592" stroke="#6a4a2c" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M130,594 L134,540 L226,540 L230,594 Q180,606 130,594 Z" fill="#8a5d3a"/><path d="M196,540 L226,540 L230,594 Q214,600 200,600 Z" fill="#6a4228"/><ellipse cx="180" cy="540" rx="46" ry="12" fill="#d9b27c"/><ellipse cx="180" cy="540" rx="30" ry="7.5" fill="none" stroke="#a8804f" stroke-width="2"/><ellipse cx="180" cy="540" rx="14" ry="3.4" fill="none" stroke="#a8804f" stroke-width="2"/><g transform="translate(180,538)"><path d="M0,0 Q-4,-60 0,-140" stroke="#5f8a3f" stroke-width="7" fill="none" stroke-linecap="round"/>${hojas.map(([x, y, a, l]) => hoja(x, y - 538 + 0, a, l)).join('')}</g>${ent(0.4, oveja(64, 612, 1.5, false))}${ent(0.7, cabra(308, 614, 1.5, true))}${ent(1, persona({ x: 252, y: 618, s: 1.2, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'senala' }))}`)}`;
}

/** Consuelo en el desierto: un camino derecho hacia la luz del amanecer y un mensajero en lo alto (Is 40:1-5, 9). */
function consueloCamino() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 300, 34, p.astro)}${rayo(180, 300, 180, 640, 40, 340, '#fff2cf', 0.35)}${lomaLuz(392, 22, 0.012, 1, '#c9997a', 1.15)}${bruma(404, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(410, '#c8a070')}<path d="M168,410 L192,410 L330,640 L30,640 Z" fill="#e6d3a8"/><path d="M168,410 L172,410 L60,640 L30,640 Z" fill="#d1bb8c"/>${[[40, 470], [320, 452], [92, 520], [284, 510]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="22" ry="8" fill="#b88a5a"/><path d="M${x - 8},${y} q4,-14 8,-4 q4,-12 8,4" stroke="#7a8f4a" stroke-width="2.4" fill="none"/>`).join('')}`)}
    ${capa(3, `<path d="M-60,640 L-60,560 Q20,520 90,552 Q130,570 150,640 Z" fill="#a8764a"/><path d="M-60,560 Q20,520 90,552 L70,566 Q10,540 -60,578 Z" fill="#c4915e"/>${ent(0.4, persona({ x: 52, y: 556, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'arriba', luz: true }))}<g class="marcha" style="--dx:8px">${ent(0.8, persona({ x: 236, y: 560, s: 1.15, ropa: '#8a4a36', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'carga' }))}${ent(1, persona({ x: 282, y: 590, s: 1.45, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', objeto: 'baston' }))}</g>`)}`;
}

/** El siervo que carga nuestro dolor: camina en silencio con un gran bulto y un cordero a su lado; atrás, gente que respira aliviada (Is 53:4-7). */
function siervoCarga() {
  const p = PALETAS.tarde;
  const saco = `<g transform="translate(0,-16)"><path d="M-30,-58 Q-40,-86 -14,-98 Q8,-106 24,-90 Q38,-68 22,-50 Q-4,-42 -30,-58 Z" fill="#8a6a46"/><path d="M-30,-58 Q-40,-86 -14,-98 L-6,-94 Q-24,-80 -18,-52 Z" fill="#a98558"/><path d="M-12,-98 Q4,-110 14,-98" stroke="#5b3d26" stroke-width="3" fill="none"/><path d="M-26,-70 Q-4,-62 20,-72" stroke="#5b3d26" stroke-width="2.4" fill="none"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(280, 330, 28, p.astro)}${lomaLuz(430, 34, 0.01, 1, '#8c5458', 1.2)}${bruma(446, 90, '#f0b88a', 0.45)}`)}
    ${capa(2, `${lomaLuz(500, 40, 0.008, 3, '#6e4250', 1.2)}<path d="M-60,560 Q120,530 420,560" stroke="#b27a62" stroke-width="30" fill="none" opacity=".4"/>${[[26, 540, 0.8], [300, 534, 0.7], [72, 526, 0.6]].map(([x, y, s]) => oveja(x, y, s, k(x))).join('')}`)}
    ${capa(3, `${suelo(580, '#9a6a52')}<g class="marcha" style="--dx:8px">${ent(0.3, `<g transform="translate(160,652) scale(2)">${saco}</g>`)}${ent(0.3, persona({ x: 190, y: 618, s: 2, ropa: '#e6d8bd', piel: PIEL[0], tocado: 'turbante', tela: '#d8c9a8', barba: '#2c1d12', brazos: 'carga', inclina: 4 }))}${ent(0.7, oveja(274, 616, 1.55, false))}</g>${ent(1, persona({ x: 62, y: 610, s: 1.45, ropa: '#3f5e78', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba' }))}${ent(1.2, persona({ x: 104, y: 624, s: 1.1, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
  function k(x) { return x > 200; }
}

/** Invitación a los sedientos: un manantial que brota de la roca, una vasija, pan y quien invita con la mano abierta (Is 55:1-3). */
function sedientosAguas() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(70, 230, 26, p.astro)}${lomaLuz(414, 30, 0.011, 2, '#d6b285', 1.15)}${bruma(430, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(450, '#c8a272')}<path d="M170,450 Q172,380 220,360 Q290,350 330,400 Q352,430 350,450 Z" fill="#a39a8c"/><path d="M170,450 Q172,380 220,360 L226,400 Q200,420 196,450 Z" fill="#b8afa0"/><path d="M262,404 Q258,440 262,470 L274,470 Q278,440 274,404 Z" fill="#7fb6cf"/><path d="M266,404 Q264,440 266,470" stroke="#d8eef5" stroke-width="2.4" fill="none"/>${palma0()}`)}
    ${capa(3, `${suelo(560, '#b08758')}${agua(556, '#6f9db3', 44)}<ellipse cx="268" cy="556" rx="64" ry="10" fill="#8dbdd2"/><path d="M224,556 l22,0 M276,562 l30,0" stroke="#d8eef5" stroke-width="2.4" stroke-linecap="round"/>${ent(0.4, persona({ x: 108, y: 612, s: 1.8, ropa: '#9a3f5a', manto: '#e8c65a', piel: PIEL[3], tocado: 'velo', tela: '#f1e6cc', brazos: 'ofrece', objeto: 'pan' }))}${ent(0.8, persona({ x: 322, y: 614, s: 1.5, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'baja', postura: 'rodillas', objeto: 'vasija', voltea: true }))}${ent(1.1, persona({ x: 38, y: 620, s: 1.2, ropa: '#4a5a7a', piel: PIEL[4], tocado: 'pelo', brazos: 'arriba' }))}`)}`;
  function palma0() { return `<path d="M40,450 Q44,400 52,350" stroke="#6e5034" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M52,350 Q20,330 -4,350 M52,350 Q80,328 108,350 M52,350 Q40,318 22,308 M52,350 Q64,316 84,310" stroke="#556b3d" stroke-width="5.4" fill="none" stroke-linecap="round"/>`; }
}

/** Un funcionario de Etiopía lee a Isaías en su carro, de camino por el desierto, y Felipe se le acerca (Hch 8:26-35). */
function etiopeIsaias() {
  const p = PALETAS.dia;
  const rueda = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8a5a33"/><circle cx="${x}" cy="${y}" r="${f1(r * 0.78)}" fill="#c9a06a"/>${[0, 1, 2, 3, 4, 5].map((i) => { const a = (i / 6) * Math.PI; return `<path d="M${f1(x - Math.cos(a) * r * 0.78)},${f1(y - Math.sin(a) * r * 0.78)} L${f1(x + Math.cos(a) * r * 0.78)},${f1(y + Math.sin(a) * r * 0.78)}" stroke="#8a5a33" stroke-width="2.4"/>`; }).join('')}<circle cx="${x}" cy="${y}" r="5" fill="#6a4a2c"/>`;
  return `${cielo(p)}${capa(1, `${astro(298, 236, 26, p.astro)}${lomaLuz(414, 30, 0.011, 4, '#d6b285', 1.15)}${bruma(430, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(448, '#c8a272')}${lomaLuz(470, 16, 0.02, 2, '#b98f5e', 1.1)}<path d="M-60,520 Q120,496 420,526" stroke="#e6d3a8" stroke-width="44" fill="none" opacity=".75"/>${[[30, 470], [340, 478]].map(([x, y]) => `<path d="M${x - 8},${y} q4,-14 8,-4 q4,-12 8,4 M${x - 18},${y + 4} q4,-10 8,-2" stroke="#7a8f4a" stroke-width="2.6" fill="none"/>`).join('')}`)}
    ${capa(3, `${suelo(588, '#b08758')}<g class="marcha" style="--dx:6px">${ent(0.4, `${caballo(296, 606, 0.95, '#7a4a2a')}<path d="M262,566 L228,568" stroke="#5b3d26" stroke-width="4" stroke-linecap="round"/>`)}${ent(0.3, `<g transform="translate(40,0)"><path d="M70,566 L72,540 Q72,520 92,520 L176,520 Q190,520 190,540 L190,566 Z" fill="#d9b256"/><rect x="66" y="560" width="128" height="9" rx="3" fill="#8a5a33"/><path d="M86,566 L92,540 L170,540" stroke="#a8332f" stroke-width="3" fill="none"/>${rueda(104, 590, 22)}${rueda(160, 590, 22)}</g>`)}${ent(0.6, persona({ x: 170, y: 570, s: 1.4, ropa: '#f1ead6', manto: '#a8332f', piel: PIEL[4], tocado: 'turbante', tela: '#e8c65a', brazos: 'escribe', objeto: 'rollo', postura: 'sentado' }))}</g>${ent(1, persona({ x: 52, y: 626, s: 1.6, ropa: '#3f5e78', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'senala' }))}`)}`;
}

// ------------------------------------------------------------------ JEREMÍAS
/** Dios llama a Jeremías, joven, y le muestra una rama de almendro florecida (Jer 1:4-12). */
function jeremiasAlmendro() {
  const p = PALETAS.alba, r = azar(77);
  let flores = '', hojas = '';
  for (let i = 0; i < 16; i++) { const t = i / 15, x = 400 - t * 300 + (r() - 0.5) * 30, y = 330 + t * 120 + (r() - 0.5) * 36 - Math.sin(t * 3) * 26; flores += flor(f1(x), f1(y), f1(13 + r() * 7)); }
  for (let i = 0; i < 6; i++) hojas += hoja(f1(300 - i * 40), f1(380 + i * 16 + (i % 2) * 10), -30 + i * 14, 14);
  return `${cielo(p)}${capa(1, `${astro(80, 240, 28, p.astro)}${rayo(80, 240, 150, 600, 40, 300, '#fff2cf', 0.28)}${lomaLuz(414, 28, 0.012, 2, '#c9997a', 1.15)}${bruma(430, 80, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c69a70')}${casitas(10, 468, 5, '#ead7b0', 9)}${lomaLuz(520, 14, 0.02, 1, '#b98a60', 1.1)}`)}
    ${capa(3, `${suelo(570, '#a8784e')}<path d="M420,350 Q330,380 250,430 Q200,462 150,470" stroke="#6a4228" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M360,364 Q330,330 300,320 M300,396 Q290,360 262,350" stroke="#6a4228" stroke-width="7" fill="none" stroke-linecap="round"/>${hojas}${flores}${ent(0.4, persona({ x: 100, y: 614, s: 1.85, ropa: '#6b7aa0', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece', luz: true }))}`)}`;
}

/** El alfarero trabaja el barro en su rueda; una vasija se estropeó y está a un lado, y Jeremías mira (Jer 18:1-6). */
function alfareroRueda() {
  const p = { cielo: ['#e0cba4', '#d4b88c'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' };
  return `${cielo(p)}${capa(1, `${halo(300, 220, 150, '#fff2c8', 0.5)}<rect x="-60" y="300" width="480" height="8" fill="#a98558" opacity=".5"/>`)}
    ${capa(2, `<rect x="-60" y="360" width="480" height="200" fill="#c7a47c"/><rect x="20" y="404" width="320" height="8" fill="#8a5a33"/><rect x="20" y="470" width="320" height="8" fill="#8a5a33"/>${[[56, 404, 52], [112, 404, 40], [168, 404, 56], [232, 404, 44], [292, 404, 50], [64, 470, 44], [128, 470, 56], [200, 470, 40], [264, 470, 52]].map(([x, y, h], k) => jarra(x, y, h, ['#c7b49a', '#b8693f', '#d8bf98'][k % 3])).join('')}`)}
    ${capa(3, `${suelo(570, '#ad8563')}${ruedaAlfarero(170, 600, 1.55)}${ent(0.4, persona({ x: 86, y: 606, s: 1.8, ropa: '#7a5a44', piel: PIEL[2], tocado: 'turbante', tela: '#d8c9a8', barba: '#3a2a1c', postura: 'sentado', brazos: 'ofrece' }))}<path d="M266,604 Q256,586 270,578 Q280,572 292,576 Q310,580 304,598 Q296,608 280,606 Z" fill="#a8734a"/><path d="M270,578 Q262,590 272,602" stroke="#8a5a33" stroke-width="2.4" fill="none"/>${ent(0.9, persona({ x: 326, y: 612, s: 1.7, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Baruc escribe en un rollo las palabras que Jeremías le dicta, a la luz de una lámpara (Jer 36:1-4, 32). */
function barucRollo() {
  const p = { cielo: ['#d9c39b', '#cdb28a'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' };
  return `${cielo(p)}${capa(1, `${halo(240, 340, 220, '#ffe3a0', 0.55)}`)}
    ${capa(2, `<rect x="-60" y="250" width="480" height="320" fill="#c9ab80"/><path d="M40,310 L40,230 Q86,196 132,230 L132,310 Z" fill="#6f5a42"/><path d="M52,310 L52,236 Q86,210 120,236 L120,310 Z" fill="#a9c1cf" opacity=".7"/><rect x="236" y="380" width="72" height="9" fill="#6a4228"/><path d="M244,389 L238,412 M300,389 L306,412" stroke="#6a4228" stroke-width="4"/>${lampara(268, 378, 1.5)}`)}
    ${capa(3, `${suelo(572, '#ad8563')}<rect x="130" y="532" width="190" height="14" fill="#8a5a33"/><rect x="146" y="546" width="12" height="56" fill="#6a4228"/><rect x="292" y="546" width="12" height="56" fill="#6a4228"/>${rollo(236, 524, 110)}${ent(0.4, persona({ x: 96, y: 592, s: 1.75, ropa: '#4a5a7a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', postura: 'sentado', brazos: 'escribe' }))}${ent(0.8, persona({ x: 332, y: 612, s: 1.85, ropa: '#e6d8bd', manto: '#7a5a44', piel: PIEL[2], tocado: 'turbante', tela: '#e8e0d0', barba: '#d8d0c4', brazos: 'senala', voltea: true }))}`)}`;
}

/** La carta a los que viven lejos: uno la lee en voz alta mientras otros construyen casas y plantan huertos (Jer 29:1-7). */
function cartaCautivos() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(290, 300, 26, p.astro)}${lomaLuz(430, 30, 0.011, 1, '#8c5458', 1.2)}${bruma(446, 90, '#f0b88a', 0.45)}`)}
    ${capa(2, `${suelo(470, '#a66f58')}${casitas(14, 472, 3, '#e8d2ae', 4)}<rect x="226" y="410" width="84" height="64" fill="#e6cfa6"/><rect x="226" y="410" width="84" height="10" fill="#c9b08a"/><rect x="256" y="436" width="22" height="38" fill="#5b3d26"/><path d="M220,410 L268,382 L316,410 Z" fill="#a85f48"/>${ladrillos(322, 436, 60, 38, '#d8bf98', '#a98558')}`)}
    ${capa(3, `${suelo(556, '#a8784e')}${[0, 1, 2].map((k) => `<path d="M-40,${572 + k * 18} Q120,${562 + k * 18} 400,${574 + k * 18}" stroke="#926a3e" stroke-width="3" fill="none"/>${[40, 120, 200, 290].map((x) => `<path d="M${x + k * 12},${568 + k * 18} q-9,-18 0,-26 q9,8 0,26" fill="#5f8a3f"/>`).join('')}`).join('')}${ent(0.4, persona({ x: 142, y: 606, s: 1.8, ropa: '#3f5e78', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece' }))}${ent(0.5, rollo(186, 536, 38))}${ent(0.8, persona({ x: 214, y: 614, s: 1.5, ropa: '#9a3f5a', piel: PIEL[3], tocado: 'velo', tela: '#f1e6cc', brazos: 'abrazo' }))}${ent(1, persona({ x: 62, y: 612, s: 1.4, ropa: '#6b6a3a', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', postura: 'rodillas', brazos: 'baja' }))}${ent(1.2, persona({ x: 316, y: 618, s: 1.35, ropa: '#8a4a36', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'carga', objeto: 'ladrillo', voltea: true }))}`)}`;
}

/** El pacto escrito en el corazón: un corazón grande y luminoso sobre un anciano, una mujer con su hijo y una niña, de todas las edades (Jer 31:31-34). */
function pactoCorazon() {
  const p = PALETAS.alba;
  const renglones = [-6, 0, 6, 12].map((y) => `<path d="M${-14 + (y === 12 ? 6 : 0)},${y} L${14 - (y === 12 ? 6 : 0)},${y}" stroke="#fff7e0" stroke-width="3" stroke-linecap="round"/>`).join('');
  return `${cielo(p)}${capa(1, `${halo(180, 300, 200, '#fff0c0', 0.6)}${rayo(180, 330, 180, 600, 50, 280, '#fff4d0', 0.4)}${lomaLuz(430, 28, 0.012, 2, '#c9997a', 1.15)}${bruma(446, 80, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(480, '#c69a70')}${casitas(10, 478, 4, '#ead7b0', 6)}${casitas(250, 480, 4, '#e6d0a6', 12)}`)}
    ${capa(3, `${suelo(570, '#b08758')}<g>${corazon(180, 330, 3.2, '#b83a2e')}</g><g transform="translate(180,332) scale(2.1)">${renglones}</g>${ent(0.4, persona({ x: 82, y: 612, s: 1.8, ropa: '#6b7aa0', piel: PIEL[4], tocado: 'turbante', tela: '#e8e0d0', barba: '#d8d0c4', brazos: 'ora', objeto: 'baston' }))}${ent(0.7, persona({ x: 188, y: 616, s: 1.7, ropa: '#9a3f5a', piel: PIEL[3], tocado: 'velo', tela: '#f1e6cc', brazos: 'ora' }))}${ent(1, persona({ x: 268, y: 620, s: 1.2, ropa: '#e0b04f', piel: PIEL[1], tocado: 'pelo', brazos: 'ora' }))}${ent(1.2, persona({ x: 322, y: 614, s: 1.6, ropa: '#3f5e78', piel: PIEL[0], tocado: 'pelo', brazos: 'ora', voltea: true }))}`)}`;
}

/** Jeremías compra un campo: pesa la plata en la balanza y guarda la escritura en una vasija de barro (Jer 32:6-15). */
function campoCompra() {
  const p = PALETAS.dia;
  const surcos = [0, 1, 2, 3].map((k) => `<path d="M${-40 + k * 30},470 L${60 + k * 70},548" stroke="#a8804f" stroke-width="4" fill="none"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(66, 230, 26, p.astro)}${lomaLuz(404, 30, 0.011, 3, '#bcc58c', 1.15)}${bruma(420, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(440, '#b9ad68')}<path d="M-60,448 L420,440 L420,548 L-60,556 Z" fill="#c4b06c"/>${surcos}${[[50, 470], [300, 462]].map(([x, y]) => arbol(x, y, 34, '#6f8a52', '#5b4130')).join('')}`)}
    ${capa(3, `${suelo(572, '#ad8563')}<rect x="146" y="556" width="68" height="10" fill="#8a5a33"/><rect x="154" y="566" width="8" height="38" fill="#6a4228"/><rect x="198" y="566" width="8" height="38" fill="#6a4228"/>${balanza(180, 556, 1.05)}${jarra(300, 612, 54, '#b8693f')}<rect x="290" y="544" width="22" height="9" fill="#efe1bd"/><rect x="287" y="541" width="5" height="15" rx="2.4" fill="#8a5a33"/>${ent(0.4, persona({ x: 80, y: 616, s: 1.85, ropa: '#6b7aa0', piel: PIEL[3], tocado: 'pelo', brazos: 'ofrece' }))}${ent(0.8, persona({ x: 252, y: 618, s: 1.75, ropa: '#8a4a36', manto: '#e2d2b4', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** La cena: Jesús, a la mesa con sus discípulos, tiene el pan y la copa del nuevo pacto (Lc 22:14-20). */
function cenaCopaPacto() {
  const p = { cielo: ['#d9c39b', '#cdb28a'], lejos: '#c79373', medio: '#a46d51', cerca: '#74462f', astro: '#fff3d9' };
  return `${cielo(p)}${capa(1, `${halo(180, 330, 240, '#ffe3a0', 0.5)}`)}
    ${capa(2, `<rect x="-60" y="240" width="480" height="340" fill="#c9ab80"/><path d="M130,420 L130,300 Q180,254 230,300 L230,420 Z" fill="#6f5a42"/><path d="M142,420 L142,306 Q180,270 218,306 L218,420 Z" fill="#a9c1cf" opacity=".65"/>${lampara(60, 330, 1.3)}${lampara(304, 330, 1.3)}`)}
    ${capa(3, `${suelo(580, '#ad8563')}${ent(0.4, persona({ x: 62, y: 580, s: 1.6, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo' }))}${ent(0.6, persona({ x: 298, y: 580, s: 1.6, ropa: '#9a3f5a', piel: PIEL[0], tocado: 'turbante', tela: '#efe3c8', barba: '#2c1d12', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 180, y: 574, s: 1.95, ropa: '#f1ead6', manto: '#a8332f', piel: PIEL[1], tocado: 'pelo', pelo: '#4a3222', barba: '#4a3222', brazos: 'ofrece', luz: true }))}<rect x="18" y="522" width="324" height="14" fill="#f4ecd8"/><rect x="30" y="536" width="300" height="70" fill="#e6dcc2"/><path d="M30,536 L30,606 M330,536 L330,606" stroke="#cdbf9c" stroke-width="3"/>${ent(1.1, `<ellipse cx="116" cy="518" rx="28" ry="9" fill="#c98f4c"/><path d="M92,516 Q116,508 140,516" stroke="#e8b878" stroke-width="2" fill="none"/><ellipse cx="148" cy="520" rx="14" ry="5" fill="#d9a066"/>`)}${ent(1.3, copa(232, 520, 1.3))}`)}`;
}

export const ARTES_PROFETAS_MAYORES = {
  'isaias-brasa': isaiasBrasa,
  'vina-cerca': vinaCerca,
  'nino-promesa': ninoPromesa,
  'retono-tronco': retonoTronco,
  'consuelo-camino': consueloCamino,
  'siervo-carga': siervoCarga,
  'sedientos-aguas': sedientosAguas,
  'etiope-isaias': etiopeIsaias,
  'jeremias-almendro': jeremiasAlmendro,
  'alfarero-rueda': alfareroRueda,
  'baruc-rollo': barucRollo,
  'carta-cautivos': cartaCautivos,
  'pacto-corazon': pactoCorazon,
  'campo-compra': campoCompra,
  'cena-copa-pacto': cenaCopaPacto,
};
