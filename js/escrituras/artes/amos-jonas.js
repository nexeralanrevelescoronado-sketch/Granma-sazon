// Dibujos de Amós y Jonás para los videos «Antes de leer» (dic 2026): cada uno muestra lo que dice su pasaje.
// Qué muestra cada uno y a qué pasajes corresponde: scripts/datos/escrituras/artes/amos-jonas.json
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, arbol, casitas, bruma, lomaLuz, oveja, racimo, jarra, agua, juncos, muralla } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Barco de madera con una vela, visto de lado; la línea del agua está en y = 0. */
function barco(x, y, s = 1, giro = 0, vela = '#efe3c8') {
  return `<g transform="translate(${x},${y}) rotate(${giro}) scale(${s})"><path d="M-74,-14 L82,-14 Q78,22 46,36 L-44,36 Q-70,22 -74,-14 Z" fill="#a8764a"/><path d="M-74,-14 L82,-14 L80,-6 L-72,-6 Z" fill="#c9985f"/><path d="M-56,6 L64,6 M-48,18 L52,18" stroke="#7a5233" stroke-width="2.2"/><rect x="-3" y="-118" width="6" height="106" fill="#7a5233"/><path d="M-3,-112 Q-52,-84 -50,-30 L-3,-30 Z" fill="${vela}"/><path d="M3,-112 Q42,-86 40,-30 L3,-30 Z" fill="${tono(vela, 0.9)}"/><path d="M-50,-30 L40,-30" stroke="#7a5233" stroke-width="3"/><path d="M82,-14 Q96,-30 92,-44" stroke="#c9985f" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
}

/** Pez grande de lado (mirando a la derecha), de ojo manso; (x, y) es el centro del cuerpo. */
function pez(x, y, s = 1, voltea = false) {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><path d="M-150,0 Q-190,-44 -226,-62 Q-210,-8 -226,2 Q-210,12 -226,64 Q-190,40 -150,0 Z" fill="#5f7f98"/><path d="M-160,-10 Q-120,-96 0,-96 Q120,-92 170,-22 Q176,8 150,34 Q110,78 0,80 Q-120,78 -160,10 Z" fill="#7596ad"/><path d="M-150,16 Q-100,70 0,70 Q110,70 150,36 Q100,52 0,52 Q-100,52 -150,16 Z" fill="#b9d0db"/><path d="M-20,-92 Q10,-128 46,-96 Z" fill="#5f7f98"/><path d="M20,52 Q4,86 -26,88 Q-10,66 -4,52 Z" fill="#5f7f98"/><circle cx="118" cy="-26" r="11" fill="#f3f0e6"/><circle cx="121" cy="-25" r="5.4" fill="#2f4252"/><path d="M148,24 Q118,36 88,26" stroke="#4d6a80" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-60,-40 Q-30,-52 0,-40 M-60,-10 Q-30,-22 0,-10" stroke="#8fb0c4" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
}

/** Oleaje: cada onda es una loma de agua; `alto` la hace más o menos brava. */
function olas(y, alto, c1, c2, semilla = 3) {
  const r = azar(semilla);
  const una = (yy, a, c, ph) => {
    let d = `M-60,${yy}`;
    for (let x = -60; x < 420; x += 40) d += ` Q${x + 20},${f1(yy - a * (0.6 + r() * 0.6))} ${x + 40},${yy}`;
    return `<path class="ev-fondo" d="${d} L420,720 L-60,720 Z" fill="${c}"/>`;
  };
  return `${una(y, alto, c1, 0)}${una(y + 34, alto * 0.8, c2, 1)}`;
}

/** Saco áspero que cubre el lomo de un animal o la ropa de quien se arrepiente. */
const SACO = '#a89572';

/** Buey de lado, mirando a la derecha. */
function buey(x, y, s = 1, voltea = false, cubre = false) {
  return `<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><ellipse cx="2" cy="1" rx="30" ry="3" fill="#000" opacity=".15"/><path d="M-18,-22 L-18,0 M-8,-22 L-8,0 M12,-22 L12,0 M22,-22 L22,0" stroke="#6a4a33" stroke-width="4.4" stroke-linecap="round"/><ellipse cx="2" cy="-30" rx="30" ry="16" fill="#a97b52"/><path d="M26,-40 Q42,-48 48,-36 Q50,-26 42,-24 L30,-26 Z" fill="#a97b52"/><path d="M32,-44 Q30,-54 36,-56 M44,-44 Q48,-54 42,-58" stroke="#efe3c8" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="41" cy="-34" r="1.8" fill="#2f2118"/>${cubre ? `<path d="M-26,-42 L16,-44 L18,-18 L-28,-20 Z" fill="${SACO}"/><path d="M-20,-40 L-22,-22 M-10,-42 L-12,-20 M0,-43 L-2,-20 M10,-44 L8,-19" stroke="#8a785a" stroke-width="1.6"/>` : ''}</g>`;
}
const ovejaSaco = (x, y, s = 1, voltea = false) => `${oveja(x, y, s, voltea)}<g transform="translate(${x},${y}) scale(${voltea ? -s : s},${s})"><path d="M-12,-20 L8,-22 L9,-6 L-13,-6 Z" fill="${SACO}"/><path d="M-6,-20 L-7,-6 M0,-21 L-1,-6" stroke="#8a785a" stroke-width="1.4"/></g>`;

// ================================================================== AMÓS
/** Muro recto de bloques de piedra, de x = 116 a 276 y de y = 300 a 550. */
function muroBloques() {
  let b = '<rect x="116" y="300" width="160" height="250" fill="#cdb690"/>';
  for (let fila = 0; fila < 10; fila++) {
    const y = 300 + fila * 25, desp = fila % 2 ? 20 : 0;
    b += `<path d="M116,${y} L276,${y}" stroke="#a98f68" stroke-width="2.4"/>`;
    for (let x = 116 + desp; x < 276; x += 40) if (x > 116) b += `<path d="M${x},${y} L${x},${y + 25}" stroke="#a98f68" stroke-width="2.4"/>`;
  }
  return b;
}
/** Amós, pastor de Tecoa, junto a un sicómoro lleno de higos silvestres, con su rebaño (Am 1:1; 7:14-15). */
function amosHigos() {
  const p = PALETAS.dia, r = azar(31);
  let higos = '';
  for (let i = 0; i < 26; i++) higos += `<circle cx="${f1(52 + r() * 130)}" cy="${f1(420 + r() * 62)}" r="${f1(3.6 + r() * 1.8)}" fill="${i % 3 ? '#b07a52' : '#9a6a86'}"/>`;
  const sicomoro = `<path d="M104,590 L108,480 Q100,440 70,420 M110,500 Q130,450 170,430 M104,590 L132,590 L128,480 L112,480 Z" stroke="#6b4a33" stroke-width="12" fill="#7a5638" stroke-linecap="round"/><circle cx="62" cy="420" r="46" fill="#6b8f48"/><circle cx="122" cy="394" r="58" fill="#7b9c52"/><circle cx="176" cy="424" r="44" fill="#628544"/><circle cx="116" cy="440" r="42" fill="#6f9250"/>${higos}`;
  const cesto = `<g transform="translate(300,606)"><ellipse cx="0" cy="4" rx="30" ry="5" fill="#000" opacity=".16"/><path d="M-26,-14 Q-28,6 -18,8 L18,8 Q28,6 26,-14 Z" fill="#a37a42"/><path d="M-24,-6 L24,-6 M-22,1 L22,1" stroke="#7c5a2c" stroke-width="1.6"/>${[[-14, -17], [-4, -20], [8, -18], [17, -15], [-8, -12], [4, -13]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="6" fill="${k % 2 ? '#b07a52' : '#9a6a86'}"/>`).join('')}</g>`;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 26, p.astro)}${lomaLuz(420, 30, 0.011, 2, '#d6b285', 1.15)}${casitas(214, 408, 5, '#e6d0a6', 9)}${bruma(436, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}${lomaLuz(520, 12, 0.02, 1, '#b99560', 1.1)}${sicomoro}${oveja(238, 512, 0.9)}${oveja(316, 520, 0.8, true)}`)}
    ${capa(3, `${suelo(574, '#a8845a')}${ent(0.3, persona({ x: 220, y: 612, s: 1.85, ropa: '#8a6a3a', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', objeto: 'baston' }))}${ent(0.7, cesto)}${ent(0.9, oveja(52, 626, 1.3))}`)}`;
}

/** Fiesta con arpa, pan y ofrendas, y a la puerta de la ciudad un pobre sentado y solo (Am 5:11-12; 5:21-23). */
function fiestaPobre() {
  const p = PALETAS.dia;
  const puerta = `${muralla(-10, 548, 190, 120, '#d8c19a', false)}<path d="M52,548 L52,452 Q86,408 120,452 L120,548 Z" fill="#8a6a4c"/><path d="M60,548 L60,458 Q86,424 112,458 L112,548 Z" fill="#c9a77a"/>`;
  const mesa = `<g transform="translate(252,590)"><rect x="-44" y="-30" width="88" height="8" fill="#8a5a33"/><path d="M-36,-22 L-40,22 M36,-22 L40,22" stroke="#6b4a33" stroke-width="5" stroke-linecap="round"/><ellipse cx="-24" cy="-36" rx="13" ry="6" fill="#c98f4c"/><ellipse cx="-4" cy="-36" rx="13" ry="6" fill="#d9a35a"/><ellipse cx="-14" cy="-43" rx="12" ry="5.6" fill="#c98f4c"/>${jarra(22, -30, 26, '#c7b49a')}${racimo(38, -30, 0.5)}</g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${lomaLuz(404, 26, 0.012, 3, '#d6b285', 1.15)}${casitas(210, 394, 4, '#e6d0a6', 5)}${bruma(430, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(478, '#c8a272')}${puerta}`)}
    ${capa(3, `${suelo(556, '#b08758')}${ent(0.3, persona({ x: 44, y: 616, s: 1.7, ropa: '#9c8f74', piel: PIEL[4], tocado: 'velo', tela: '#cdbf9c', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.6, mesa)}${ent(0.9, persona({ x: 150, y: 606, s: 1.7, ropa: '#8a4a36', manto: '#e0b04f', piel: PIEL[3], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'escribe', objeto: 'arpa' }))}${ent(1.1, persona({ x: 334, y: 606, s: 1.5, ropa: '#3f5e78', manto: '#e8c65a', piel: PIEL[1], tocado: 'velo', tela: '#efe3c8', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Un arroyo ancho y claro corre por la tierra: que corra la justicia como las aguas (Am 5:24). */
function justiciaArroyo() {
  const p = PALETAS.alba, r = azar(19);
  const brillos = [[190, 340], [186, 384], [214, 430], [160, 470], [190, 520], [208, 566], [150, 600]].map(([x, y], k) => `<path d="M${x - 14 - k * 2},${y} Q${x},${y - 6} ${x + 18 + k * 3},${y}" stroke="#e6f6fb" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(80, 270, 26, p.astro)}${rayo(80, 270, 230, 620, 30, 220, '#fff2cf', 0.18)}${lomaLuz(400, 34, 0.012, 2, '#c79373', 1.2)}${bruma(420, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(440, '#c8a272')}${lomaLuz(474, 14, 0.018, 4, '#b98a60', 1.1)}<path d="M170,300 Q160,350 176,410 Q196,470 150,520 Q110,570 108,640 L316,640 Q300,570 252,520 Q214,470 212,410 Q208,350 196,300 Z" fill="#6fb0c8"/><path d="M180,300 Q170,350 186,410 Q206,470 162,520 Q124,570 122,640 L156,640 Q158,570 196,520 Q232,470 222,410 Q218,350 204,300 Z" fill="#8fc9dc" opacity=".7"/>${brillos}${juncos(60, 150, 560, 60, 4, '#5f7a3e')}${juncos(250, 340, 560, 60, 8, '#5f7a3e')}${arbol(318, 520, 30, '#5f7a45', '#4a3226')}`)}
    ${capa(3, `${suelo(590, '#b08a5c')}${ent(0.3, persona({ x: 62, y: 612, s: 1.7, ropa: '#8a6a3a', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.7, persona({ x: 308, y: 614, s: 1.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'jarra', voltea: true }))}`)}`;
}

/** Un muro derecho y, a su lado, una plomada de albañil colgada de un brazo de madera (Am 7:7-8). */
function plomadaMuro() {
  const p = PALETAS.dia;
  const plomada = `<g><rect x="190" y="290" width="86" height="10" fill="#7a5233"/><rect x="258" y="290" width="10" height="42" fill="#7a5233"/><path d="M196,300 L196,500" stroke="#3a2a1f" stroke-width="2.4"/><path d="M196,500 L186,530 L206,530 Z" fill="#6c7378"/><circle cx="196" cy="498" r="3" fill="#3a2a1f"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 230, 24, p.astro)}${lomaLuz(410, 30, 0.012, 1, '#d6b285', 1.15)}${casitas(30, 400, 4, '#e6d0a6', 12)}${bruma(432, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(482, '#c8a272')}${muroBloques()}<rect x="116" y="294" width="160" height="10" fill="#e2cfa6"/><path d="M276,300 L276,550" stroke="#9c8660" stroke-width="3"/>`)}
    ${capa(3, `${suelo(556, '#b08758')}${plomada}${ent(0.3, persona({ x: 52, y: 612, s: 1.85, ropa: '#8a6a3a', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.8, persona({ x: 318, y: 612, s: 1, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Un canastillo lleno de fruta de verano: granadas, higos y frutas doradas (Am 8:1-2). */
function canastoFruta() {
  const p = PALETAS.dia, r = azar(23);
  let frutas = '';
  for (let i = 0; i < 18; i++) {
    const x = f1(-86 + (i % 9) * 21 + r() * 6), y = f1(-34 - Math.floor(i / 9) * 18 + r() * 6), t = i % 3;
    frutas += t === 0 ? `<circle cx="${x}" cy="${y}" r="11" fill="#b8472f"/><path d="M${x - 3},${f1(y - 11)} l3,-4 l3,4 Z" fill="#8f3322"/>` : t === 1 ? `<ellipse cx="${x}" cy="${y}" rx="10" ry="12" fill="#8b5a7a"/><path d="M${x},${f1(y - 12)} l2,-4" stroke="#5a7a3a" stroke-width="2.4"/>` : `<circle cx="${x}" cy="${y}" r="10" fill="#e0a640"/>`;
  }
  const cesto = `<g transform="translate(200,590) scale(1.15)"><ellipse cx="0" cy="8" rx="104" ry="12" fill="#000" opacity=".16"/>${frutas}<path d="M-100,-30 Q-104,6 -80,10 L80,10 Q104,6 100,-30 Z" fill="#a37a42"/><path d="M-98,-18 L98,-18 M-96,-6 L96,-6 M-90,4 L90,4" stroke="#7c5a2c" stroke-width="2"/><path d="M-70,-30 L-66,10 M-40,-30 L-38,10 M-10,-30 L-9,10 M20,-30 L19,10 M50,-30 L48,10 M78,-30 L75,10" stroke="#8c6833" stroke-width="1.6"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(290, 240, 26, p.astro)}${lomaLuz(404, 30, 0.011, 3, '#d6b285', 1.15)}${bruma(430, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(484, '#c8a272')}${arbol(44, 520, 34, '#6b8f48', '#5b4130')}${arbol(330, 524, 30, '#628544', '#5b4130')}`)}
    ${capa(3, `${suelo(560, '#b08a5c')}${ent(0.3, cesto)}${ent(0.5, persona({ x: 52, y: 614, s: 1.8, ropa: '#8a6a3a', manto: '#c9a14a', piel: PIEL[0], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'senala' }))}`)}`;
}

/** La cabaña caída de David vuelve a levantarse, y el pueblo planta viñas y huertos (Am 9:11-15). */
function cabanaLevantada() {
  const p = PALETAS.alba;
  const poste = (x) => `<path d="M${x},548 L${x},470" stroke="#6b4a33" stroke-width="4"/><path d="M${x},470 L${x + 52},470" stroke="#6b4a33" stroke-width="3"/>`;
  const vid = (x) => `${poste(x)}<circle cx="${x + 8}" cy="486" r="9" fill="#5f7c41"/><circle cx="${x + 28}" cy="482" r="10" fill="#6f8f4a"/>${racimo(x + 18, 516, 0.4)}${racimo(x + 40, 512, 0.34)}`;
  const cabana = `<g><path d="M52,556 L52,448 M168,556 L168,448 M110,556 L110,430" stroke="#7a5233" stroke-width="7" stroke-linecap="round"/><path d="M40,452 L110,418 L180,452 Z" fill="#8a6a3a"/><path d="M40,452 L110,418 L110,452 Z" fill="#a98250"/>${[48, 66, 84, 102, 120, 138, 156].map((x, k) => `<path d="M${x},${454 - Math.abs(x - 110) * 0.2} q6,-14 14,-2" stroke="${k % 2 ? '#5d7a3c' : '#4a6631'}" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}<rect x="76" y="470" width="68" height="86" fill="#3a2a1f" opacity=".5"/><path d="M76,556 L76,470 L144,470 L144,556" stroke="#7a5233" stroke-width="3.4" fill="none"/>${halo(110, 520, 80, '#ffcf7a', 0.5)}</g>`;
  return `${cielo(p)}${capa(1, `${astro(300, 260, 26, p.astro)}${lomaLuz(404, 36, 0.012, 2, '#c79373', 1.2)}${lomaLuz(440, 22, 0.02, 5, '#b98a60', 1.15)}${bruma(450, 80, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}${cabana}${vid(206)}${vid(250)}${vid(294)}`)}
    ${capa(3, `${suelo(570, '#a8784e')}${ent(0.3, persona({ x: 130, y: 616, s: 1.7, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'baja', inclina: 14 }))}${ent(0.7, persona({ x: 256, y: 618, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece' }))}`)}`;
}

const ARTES_AMOS = { 'amos-higos': amosHigos, 'fiesta-pobre': fiestaPobre, 'justicia-arroyo': justiciaArroyo, 'plomada-muro': plomadaMuro, 'canasto-fruta': canastoFruta, 'cabana-levantada': cabanaLevantada };

// ================================================================== JONÁS
/** El puerto de Jope: Jonás paga su pasaje y sube a un barco que va a Tarsis, el lado contrario de Nínive (Jon 1:1-3). */
function jonasBarco() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(80, 280, 26, p.astro)}${lomaLuz(430, 30, 0.012, 1, '#c79373', 1.2)}${casitas(210, 420, 5, '#e6d0a6', 6)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${agua(470, '#5f9db8', 190)}${barco(238, 520, 1.15)}`)}
    ${capa(3, `<rect x="-40" y="540" width="170" height="130" fill="#cdb690"/><rect x="-40" y="534" width="170" height="14" fill="#e2cfa6"/><path d="M126,540 L170,520" stroke="#8a5a33" stroke-width="8" stroke-linecap="round"/>${ent(0.3, persona({ x: 74, y: 556, s: 1.75, ropa: '#4a6a7a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.8, persona({ x: 296, y: 508, s: 0.9, ropa: '#a5503a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo' }))}`)}`;
}

/** Un viento fuerte levanta el mar; el barco se sacude y los marineros echan la carga al agua (Jon 1:4-5, 1:13). */
function tempestadBarco() {
  const p = { cielo: ['#5b6a7c', '#a7b4bf'], lejos: '#7f8fa1', medio: '#5b6a7c', cerca: '#3f4a58', astro: '#e8eef2' };
  const viento = [[40, 250, 130], [190, 290, 150], [90, 350, 120], [240, 400, 110]].map(([x, y, l]) => `<path d="M${x},${y} Q${x + l * 0.5},${y - 10} ${x + l},${y}" stroke="#e8eef2" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>`).join('');
  const carga = [[60, 470, 14, -20], [96, 440, 12, 24], [30, 500, 12, 10]].map(([x, y, h, g]) => `<g transform="rotate(${g} ${x} ${y})">${jarra(x, y, h * 1.4, '#c7b49a')}</g>`).join('');
  const marinero = (x, y, k) => persona({ x, y, s: 1.05, ropa: ['#a5503a', '#3f5e78', '#6b6a3a'][k], piel: PIEL[k * 2 % 6], tocado: 'turbante', tela: '#e6d8bd', brazos: k === 1 ? 'arriba' : 'cara' });
  return `${cielo(p)}${capa(1, `${viento}${lomaLuz(470, 24, 0.014, 2, '#7f8fa1', 1.15)}${bruma(486, 60, '#dfe6ea', 0.45)}`)}
    ${capa(2, `${olas(510, 38, '#6a93aa', '#4f7e98', 5)}`)}
    ${capa(3, `${carga}${ent(0.3, `<g transform="translate(200,556) rotate(-11)">${barco(0, 0, 1.2)}<g transform="scale(1.2)">${marinero(-40, -10, 0)}${marinero(6, -10, 1)}${marinero(48, -10, 2)}</g></g>`)}${olas(586, 40, '#4f7e98', '#3f6b84', 9)}`)}`;
}

/** El mar se calma; los marineros, de rodillas, honran al Señor en el barco quieto (Jon 1:15-16). */
function marEnCalma() {
  const p = PALETAS.alba;
  const gente = [[104, '#a5503a', PIEL[0]], [186, '#3f5e78', PIEL[3]], [268, '#6b6a3a', PIEL[4]]];
  return `${cielo(p)}${capa(1, `${astro(180, 270, 30, p.astro)}${rayo(180, 270, 180, 600, 40, 260, '#fff2cf', 0.28)}${lomaLuz(450, 20, 0.012, 3, '#d9a98a', 1.15)}${bruma(462, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${agua(466, '#6fb0c8', 240)}${[70, 150, 250, 320].map((x, k) => `<path d="M${x},${486 + (k % 2) * 14} l34,0" stroke="#e6f6fb" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`).join('')}`)}
    ${capa(3, `${ent(0.2, barco(186, 560, 1.7))}${gente.map(([x, ropa, piel], k) => ent(0.5 + k * 0.2, persona({ x: x, y: 548, s: 1.5, ropa, piel, tocado: 'turbante', tela: '#e6d8bd', postura: 'rodillas', brazos: 'ora' }))).join('')}`)}`;
}

/** Jonás ora dentro del vientre del gran pez que Dios preparó (Jon 1:17; 2:1). */
function jonasEnPez() {
  const p = { cielo: ['#2f6f8f', '#7fc0d6'], lejos: '#4f8aa3', medio: '#3f7a95', cerca: '#2f6f8f', astro: '#e8f6fb' };
  const burbujas = [[40, 280, 8], [64, 330, 5], [300, 300, 9], [326, 360, 6], [270, 250, 5], [58, 560, 7], [310, 580, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e6f6fb" opacity=".6"/>`).join('');
  const algas = [40, 70, 300, 332].map((x, k) => `<path d="M${x},640 Q${x - 12},${600 - k * 8} ${x},${560 - k * 6} Q${x + 12},${520 - k * 6} ${x},${490 - k * 4}" stroke="#4f8a5a" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('');
  return `${cielo(p)}${capa(1, `${rayo(180, -20, 180, 620, 40, 300, '#e8f6fb', 0.3)}${rayo(60, -20, 100, 620, 20, 140, '#e8f6fb', 0.18)}${burbujas}`)}
    ${capa(2, `${algas}${pez(186, 430, 1.1)}`)}
    ${capa(3, `<ellipse cx="190" cy="462" rx="112" ry="66" fill="#e9c9a6"/><ellipse cx="190" cy="462" rx="112" ry="66" fill="none" stroke="#c9996a" stroke-width="4"/><path d="M100,430 Q190,396 280,430" stroke="#d9ac80" stroke-width="3" fill="none"/>${halo(190, 450, 90, '#fff2cf', 0.45)}${ent(0.5, persona({ x: 190, y: 506, s: 1.65, ropa: '#4a6a7a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora' }))}`)}`;
}

/** El pez deja a Jonás en tierra seca; Dios le habla otra vez y Jonás se pone en camino a Nínive (Jon 2:10; 3:1-3). */
function jonasOrilla() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 26, p.astro)}${lomaLuz(400, 26, 0.012, 2, '#d6b285', 1.15)}${muralla(236, 420, 110, 40, '#d8c19a', false)}${casitas(250, 420, 5, '#e6d0a6', 7)}${bruma(430, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#d9bf8f')}${agua(470, '#5f9db8', 170)}<path d="M-60,520 Q80,500 200,526 Q300,548 420,540 L420,720 L-60,720 Z" fill="#e0c797"/>${pez(78, 532, 0.62)}`)}
    ${capa(3, `<path d="M-60,586 Q120,560 420,590 L420,720 L-60,720 Z" fill="#d9bf8f"/>${ent(0.3, persona({ x: 226, y: 606, s: 1.85, ropa: '#4a6a7a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'senala' }))}`)}`;
}

/** Nínive cree a Dios: el rey se levanta del trono y se sienta en ceniza, y todos, con sus animales, se cubren de saco (Jon 3:3-8). */
function niniveSaco() {
  const p = PALETAS.dia;
  const trono = `<g><rect x="258" y="470" width="62" height="86" fill="#7a5233"/><rect x="258" y="470" width="62" height="10" fill="#c9985f"/><rect x="250" y="540" width="78" height="16" fill="#8a6a44"/><rect x="262" y="486" width="54" height="52" fill="#a5503a"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(80, 240, 24, p.astro)}${lomaLuz(404, 24, 0.012, 4, '#d6b285', 1.15)}${muralla(40, 456, 300, 52, '#d8c19a', true)}${bruma(450, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${trono}${ent(0.9, `${buey(78, 540, 0.8, false, true)}${ovejaSaco(150, 540, 0.9)}`)}`)}
    ${capa(3, `${suelo(566, '#b08758')}<ellipse cx="236" cy="606" rx="52" ry="9" fill="#bdb6a8"/>${ent(0.3, persona({ x: 38, y: 606, s: 1.55, ropa: '#4a6a7a', manto: '#c9a14a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.6, persona({ x: 122, y: 614, s: 1.5, ropa: SACO, piel: PIEL[3], tocado: 'velo', tela: '#cdbf9c', postura: 'rodillas', brazos: 'ora' }))}${ent(0.8, persona({ x: 232, y: 608, s: 1.75, ropa: SACO, piel: PIEL[1], tocado: 'corona', postura: 'sentado', brazos: 'cara' }))}${ent(1.1, persona({ x: 324, y: 616, s: 1.4, ropa: SACO, piel: PIEL[4], tocado: 'pelo', postura: 'rodillas', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Jonás, sentado bajo una choza al oriente de la ciudad; una calabacera crece y le da sombra, o se seca bajo el sol (Jon 4:5-8). */
function calabacera(seca) {
  const p = PALETAS.dia;
  const hoja = (x, y, rx, ry, g, c) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${g} ${x} ${y})" fill="${c}"/>`;
  const verde = ['#5f8f45', '#6fa04f', '#4f7f3c'], seco = ['#a89060', '#b9a070', '#9a8456'];
  const cs = seca ? seco : verde;
  const hojas = [[96, 438, 32, 18, -20], [150, 420, 36, 20, 8], [206, 436, 32, 18, 22], [124, 464, 26, 14, 12], [182, 462, 26, 14, -10]].map(([x, y, rx, ry, g], k) => hoja(x, y + (seca ? 22 + k * 3 : 0), rx, ry * (seca ? 0.7 : 1), seca ? g + 30 : g, cs[k % 3])).join('');
  const choza = `<path d="M70,560 L78,436 M232,560 L224,436" stroke="#7a5233" stroke-width="7" stroke-linecap="round"/><path d="M58,444 Q150,404 244,444" stroke="#7a5233" stroke-width="6" fill="none" stroke-linecap="round"/>${[66, 90, 114, 138, 162, 186, 210, 234].map((x, k) => `<path d="M${x},446 l-4,${26 + (k % 3) * 6}" stroke="#8a6a3a" stroke-width="4" stroke-linecap="round"/>`).join('')}`;
  const tallo = seca ? `<path d="M150,566 Q140,520 128,480 Q150,500 166,470" stroke="#9a8456" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<path d="M150,566 Q140,500 150,440" stroke="#5a7a3a" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="172" cy="492" rx="8" ry="12" fill="#8fb95a"/>`;
  const sol = seca ? `${halo(306, 250, 150, '#ffe9a0', 0.7)}<circle cx="306" cy="250" r="34" fill="#fff0b0"/>${rayo(306, 250, 190, 500, 40, 160, '#fff2cf', 0.28)}` : astro(300, 250, 26, p.astro);
  return `${cielo(p)}${capa(1, `${sol}${lomaLuz(404, 24, 0.012, 3, '#d6b285', 1.15)}${muralla(236, 432, 110, 34, '#d8c19a', true)}${casitas(250, 434, 4, '#e6d0a6', 3)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(480, '#c8a272')}${seca ? '' : `<ellipse cx="150" cy="570" rx="96" ry="14" fill="#8a6a3a" opacity=".4"/>`}${choza}${tallo}${hojas}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 130, y: 604, s: 1.85, ropa: '#4a6a7a', manto: '#8a6a44', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'abajo', inclina: seca ? 8 : 0 }))}`)}`;
}
const calabaceraSombra = () => calabacera(false);
const calabaceraSeca = () => calabacera(true);

export const ARTES_AMOS_JONAS = {
  ...ARTES_AMOS,
  'jonas-barco': jonasBarco, 'tempestad-barco': tempestadBarco, 'mar-en-calma': marEnCalma, 'jonas-en-pez': jonasEnPez,
  'jonas-orilla': jonasOrilla, 'ninive-saco': niniveSaco, 'calabacera-sombra': calabaceraSombra, 'calabacera-seca': calabaceraSeca,
};
