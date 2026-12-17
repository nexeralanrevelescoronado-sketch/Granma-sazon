// Dibujos de 1 y 2 Corintios para los videos «Antes de leer» (dic 2026): cada uno muestra la imagen que usa la propia carta
// o lo que el texto cuenta de quien escribe y de quienes reciben. Qué muestra cada uno y a qué pasajes corresponde:
// scripts/datos/escrituras/artes/corintios.json
import { f1, azar, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, polvo, tono, persona, arbol, casitas, columna, muralla, jarra, rollo, bruma, lomaLuz, espigas, ladrillos, uid } from '../trazos.js';

// ------------------------------------------------------------------ piezas propias de estos dibujos
/** Mata joven con tallo y hojas (1 Co 3:6). */
function plantita(x, y, h, c = '#5f8a3e') {
  let hojas = '';
  [[-1, 0.35], [1, 0.5], [-1, 0.68], [1, 0.82]].forEach(([lado, t], i) => {
    const yy = y - h * t, ex = x + lado * h * 0.3;
    hojas += `<path d="M${x},${f1(yy)} Q${f1(x + lado * h * 0.16)},${f1(yy - h * 0.2)} ${f1(ex)},${f1(yy - h * 0.1)} Q${f1(x + lado * h * 0.14)},${f1(yy + h * 0.02)} ${x},${f1(yy)} Z" fill="${i % 2 ? c : tono(c, 1.2)}"/>`;
  });
  return `<path d="M${x},${y} Q${x + 3},${f1(y - h * 0.5)} ${x},${f1(y - h)}" stroke="${tono(c, 0.8)}" stroke-width="${f1(Math.max(3, h * 0.045))}" fill="none" stroke-linecap="round"/>${hojas}<ellipse cx="${x}" cy="${f1(y - h - 3)}" rx="${f1(h * 0.1)}" ry="${f1(h * 0.14)}" fill="${tono(c, 1.25)}"/>`;
}
/** Gotas de agua que caen en arco desde (x1,y1) hasta (x2,y2) (1 Co 3:6). */
function gotas(x1, y1, x2, y2, n = 7) {
  let s = '';
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t * t + 6 * Math.sin(t * Math.PI);
    s += `<path d="M${f1(x)},${f1(y)} q-2,5 0,9 q2,-4 0,-9 Z" fill="#6fb0cf"/>`;
  }
  return s;
}
/** Corona de hojas en un poste, como premio de la carrera (1 Co 9:25). */
function coronaPoste(x, y, s = 1) {
  let hojas = '';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, cx = Math.cos(a) * 20, cy = Math.sin(a) * 20;
    hojas += `<ellipse cx="${f1(cx)}" cy="${f1(cy)}" rx="7" ry="3.2" fill="${i % 2 ? '#5f8f3e' : '#7fae52'}" transform="rotate(${f1((a * 180) / Math.PI + 90)} ${f1(cx)} ${f1(cy)})"/>`;
  }
  return `<g transform="translate(${x},${y}) scale(${s})"><rect x="-3" y="0" width="6" height="${f1(60)}" fill="#7a5a3a"/>${halo(0, -34, 70, '#ffe9a8', 0.55)}<g transform="translate(0,-34)"><circle cx="0" cy="0" r="20" fill="none" stroke="#d9a531" stroke-width="2" opacity=".0"/>${hojas}<circle cx="0" cy="0" r="12" fill="none" stroke="#e2b33f" stroke-width="3"/></g></g>`;
}
/** Un ojo, un oído, una mano y un pie en medallones (1 Co 12:15-21). */
function medallon(x, y, r, dibujo) {
  return `<g transform="translate(${x},${y})"><circle cx="0" cy="0" r="${r}" fill="#f6ecd4" stroke="#b9945a" stroke-width="3"/>${dibujo}</g>`;
}
const OJO = `<path d="M-24,0 Q0,-20 24,0 Q0,20 -24,0 Z" fill="#fffaf0" stroke="#3a2a1c" stroke-width="2.4"/><circle cx="0" cy="0" r="9" fill="#6b4a2c"/><circle cx="0" cy="0" r="4.2" fill="#1c1209"/><circle cx="-2.6" cy="-2.8" r="1.8" fill="#fffaf0"/>`;
const OIDO = `<path d="M-6,-24 Q16,-26 18,-6 Q19,8 8,14 Q4,17 4,24 Q4,30 -6,28 Q-14,24 -10,16 Q-4,8 -2,2 Q-6,-8 -12,-6 Q-18,-14 -6,-24 Z" fill="#c9966c" stroke="#3a2a1c" stroke-width="2.2"/><path d="M-4,-14 Q8,-14 8,-2 Q8,4 2,8" fill="none" stroke="#3a2a1c" stroke-width="2" stroke-linecap="round"/>`;
const MANO = `<path d="M-14,22 L-16,0 Q-16,-4 -12,-4 L-10,-4 L-10,-22 Q-10,-26 -6,-26 Q-2,-26 -2,-22 L-2,-30 Q-2,-34 2,-34 Q6,-34 6,-30 L6,-22 L6,-28 Q6,-32 10,-32 Q14,-32 14,-28 L14,-18 L14,-22 Q14,-26 18,-26 Q22,-26 22,-22 L22,0 Q22,14 12,22 Z" fill="#c9966c" stroke="#3a2a1c" stroke-width="2.2" stroke-linejoin="round" transform="translate(-4,4) scale(.9)"/>`;
const PIE = `<path d="M-14,-28 Q-4,-34 4,-28 L6,4 Q16,6 20,16 Q22,24 12,26 L-12,26 Q-18,22 -14,10 Z" fill="#c9966c" stroke="#3a2a1c" stroke-width="2.2" stroke-linejoin="round"/><path d="M-6,26 L-6,30 M2,26 L2,30 M10,26 L10,30" stroke="#3a2a1c" stroke-width="2" stroke-linecap="round"/>`;
/** Un espejo de bronce de mano: disco, borde y mango (1 Co 13:12). */
function espejoBronce(x, y, r, mx, my) {
  const id = uid('e');
  return `<defs><radialGradient id="${id}" cx=".4" cy=".35"><stop offset="0" stop-color="#e9d6a4"/><stop offset="1" stop-color="#b08a44"/></radialGradient></defs><path d="M${x},${f1(y + r * 0.8)} L${mx},${my}" stroke="#8a6a32" stroke-width="9" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="${r + 7}" fill="#8a6a32"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/><circle cx="${f1(x - 4)}" cy="${f1(y - r * 0.18)}" r="${f1(r * 0.22)}" fill="#a58444" opacity=".7"/><path d="M${f1(x - r * 0.42)},${f1(y + r * 0.62)} Q${x},${f1(y + r * 0.1)} ${f1(x + r * 0.42)},${f1(y + r * 0.62)} Z" fill="#a58444" opacity=".7"/>`;
}
/** Vasija de barro sencilla (2 Co 4:7). */
function vasija(x, y, h, c = '#b5703f', abierta = false) {
  const w = h * 0.7;
  const bocaY = y - h;
  return `<ellipse cx="${x}" cy="${f1(y + 2)}" rx="${f1(w * 0.46)}" ry="${f1(h * 0.05)}" fill="#000" opacity=".16"/><path d="M${f1(x - w * 0.26)},${f1(bocaY)} L${f1(x + w * 0.26)},${f1(bocaY)} Q${f1(x + w * 0.3)},${f1(bocaY + h * 0.12)} ${f1(x + w * 0.2)},${f1(bocaY + h * 0.2)} Q${f1(x + w * 0.56)},${f1(y - h * 0.5)} ${f1(x + w * 0.4)},${f1(y - h * 0.18)} Q${f1(x + w * 0.3)},${y} ${x},${y} Q${f1(x - w * 0.3)},${y} ${f1(x - w * 0.4)},${f1(y - h * 0.18)} Q${f1(x - w * 0.56)},${f1(y - h * 0.5)} ${f1(x - w * 0.2)},${f1(bocaY + h * 0.2)} Q${f1(x - w * 0.3)},${f1(bocaY + h * 0.12)} ${f1(x - w * 0.26)},${f1(bocaY)} Z" fill="${c}"/><path d="M${f1(x + w * 0.2)},${f1(bocaY + h * 0.22)} Q${f1(x + w * 0.5)},${f1(y - h * 0.5)} ${f1(x + w * 0.38)},${f1(y - h * 0.2)} Q${f1(x + w * 0.3)},${f1(y - 2)} ${x},${y - 2} Q${f1(x + w * 0.34)},${f1(y - h * 0.3)} ${f1(x + w * 0.2)},${f1(bocaY + h * 0.22)} Z" fill="${tono(c, 0.82)}"/><ellipse cx="${x}" cy="${f1(bocaY)}" rx="${f1(w * 0.26)}" ry="${f1(h * 0.045)}" fill="${abierta ? '#4a2a14' : tono(c, 0.7)}"/><path d="M${f1(x - w * 0.34)},${f1(y - h * 0.5)} Q${x},${f1(y - h * 0.44)} ${f1(x + w * 0.34)},${f1(y - h * 0.5)}" stroke="${tono(c, 1.25)}" stroke-width="${f1(Math.max(1.6, h * 0.02))}" fill="none"/>`;
}
/** Monedas de oro y una joya, amontonadas (2 Co 4:7). */
function tesoroMonton(x, y, s = 1) {
  const m = [[-22, 0], [-8, 2], [8, 0], [22, 3], [-14, -8], [2, -9], [16, -7], [-4, -17], [9, -18]];
  return `<g transform="translate(${x},${y}) scale(${s})">${m.map(([dx, dy], i) => `<ellipse cx="${dx}" cy="${dy}" rx="9" ry="4.4" fill="${i % 2 ? '#e4b73f' : '#f3cd5c'}" stroke="#a97c1e" stroke-width="1.2"/>`).join('')}<path d="M-3,-22 L4,-22 L8,-28 L0,-36 L-8,-28 Z" fill="#5aa7c8"/><path d="M-8,-28 L8,-28 M0,-36 L-3,-22 M0,-36 L4,-22" stroke="#d9f0fa" stroke-width="1.2" fill="none"/></g>`;
}
/** Rama con espinas (2 Co 12:7). */
function ramaEspinas(x, y, alto) {
  const tallo = `M${x},${y} Q${x - 18},${f1(y - alto * 0.35)} ${x + 6},${f1(y - alto * 0.6)} Q${x + 24},${f1(y - alto * 0.8)} ${x + 4},${f1(y - alto)}`;
  let esp = '';
  [[0.2, -1], [0.34, 1], [0.48, -1], [0.62, 1], [0.76, -1], [0.9, 1]].forEach(([t, l]) => {
    const yy = y - alto * t, xx = x + (t < 0.5 ? -12 * Math.sin(t * 3) : 8) ;
    esp += `<path d="M${f1(xx)},${f1(yy)} L${f1(xx + l * 15)},${f1(yy - 10)} L${f1(xx + l * 3)},${f1(yy + 3)} Z" fill="#5b3d26"/>`;
  });
  return `<path d="${tallo}" stroke="#6a4a2c" stroke-width="6" fill="none" stroke-linecap="round"/>${esp}`;
}
/** Canasto de mimbre, hondo, con su asa (2 Co 11:33). */
function seron(x, y, w, h) {
  let tejido = '';
  for (let i = 1; i < 5; i++) tejido += `<path d="M${f1(x - w / 2 + 4)},${f1(y + (h * i) / 5)} Q${x},${f1(y + (h * i) / 5 + 5)} ${f1(x + w / 2 - 4)},${f1(y + (h * i) / 5)}" stroke="#8a6a3a" stroke-width="1.6" fill="none"/>`;
  for (let i = 1; i < 7; i++) tejido += `<path d="M${f1(x - w / 2 + (w * i) / 7)},${y} L${f1(x - w * 0.36 + (w * 0.72 * i) / 7)},${y + h}" stroke="#8a6a3a" stroke-width="1.4" opacity=".7"/>`;
  return `<path d="M${f1(x - w / 2)},${y} L${f1(x - w * 0.38)},${y + h} Q${x},${y + h + 8} ${f1(x + w * 0.38)},${y + h} L${f1(x + w / 2)},${y} Z" fill="#c9a266"/>${tejido}<ellipse cx="${x}" cy="${y}" rx="${f1(w / 2)}" ry="6" fill="#b58a4a"/>`;
}

// ================================================================== 1 CORINTIOS
/** Cuatro grupos separados en la plaza, cada uno con su guía señalándose a sí mismo: yo soy de Pablo, de Apolos, de Cefas, de Cristo (1 Co 1:10-13). */
function corrillosBandos() {
  const p = PALETAS.dia;
  const grupo = (x, ropa, k) => `${ent(0.35 + k * 0.2, persona({ x: x + 18, y: 588, s: 1.3, ropa: tono(ropa, 1.12), piel: PIEL[(k * 2 + 3) % 6], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo', voltea: k % 2 === 1 }))}${ent(0.2 + k * 0.2, persona({ x: x - 12, y: 608, s: 1.6, ropa, piel: PIEL[(k * 2) % 6], tocado: k % 2 ? 'turbante' : 'velo', tela: '#efe3c8', brazos: 'senala', voltea: k % 2 === 1, barba: k % 2 ? '#2a1c12' : null }))}`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#d6b285', 1.15)}${casitas(30, 410, 5, '#ead7b0', 6)}${casitas(220, 414, 4, '#e6d0a6', 13)}${bruma(436, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}${columna(70, 520, 18, 170, '#e8d9b8', '#7a8fa8')}${columna(180, 520, 18, 170, '#e8d9b8', '#7a8fa8')}${columna(290, 520, 18, 170, '#e8d9b8', '#7a8fa8')}<rect x="48" y="328" width="264" height="14" fill="#d9c39a"/>`)}
    ${capa(3, `${suelo(560, '#b08758')}${grupo(48, '#4a6a8a', 0)}${grupo(136, '#a5503a', 1)}${grupo(228, '#5a7a4a', 2)}${grupo(318, '#8a6a2a', 3)}`)}`;
}

/** Uno planta, otro riega y Dios da el crecimiento (1 Co 3:6-9). */
function plantaRiega() {
  const p = PALETAS.dia;
  let surcos = '';
  for (let i = 0; i < 5; i++) surcos += `<path d="M-60,${486 + i * 14} Q180,${478 + i * 14} 420,${486 + i * 14}" stroke="#8c6a42" stroke-width="3" fill="none" opacity=".6"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 220, 26, p.astro)}${rayo(176, -30, 176, 540, 90, 150, '#fff2cf', 0.42)}${lomaLuz(430, 28, 0.012, 3, '#a9b47c', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(476, '#a9b06c')}${surcos}${arbol(318, 500, 40, '#6b7d4a', '#5b4130')}${arbol(34, 504, 34, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(560, '#9a7a4c')}${ent(0.2, persona({ x: 100, y: 606, s: 1.7, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'rodillas', brazos: 'baja' }))}${ent(0.6, plantita(176, 604, 130))}${gotas(244, 548, 192, 598)}${ent(0.4, persona({ x: 292, y: 610, s: 1.75, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'jarra', voltea: true }))}`)}`;
}

/** Los cimientos de piedra con el muro que otro levanta encima: Jesucristo es el fundamento (1 Co 3:10-11). */
function fundamentoObra() {
  const p = PALETAS.alba;
  const losa = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/><rect x="${x}" y="${y}" width="${w}" height="5" fill="${tono(c, 1.18)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${tono(c, 0.7)}" stroke-width="2"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(430, 30, 0.011, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(500, '#c9a06c')}${ladrillos(96, 420, 168, 148, '#d2ae84', '#a98562')}<rect x="90" y="410" width="180" height="12" fill="#b99468"/>${rayo(176, -30, 176, 568, 40, 150, '#fff2cf', 0.45)}`)}
    ${capa(3, `${suelo(568, '#b8895c')}${losa(20, 568, 106, 46, '#d9c6a2')}${losa(126, 568, 108, 46, '#cdb78f')}${losa(234, 568, 106, 46, '#d9c6a2')}${losa(60, 610, 128, 40, '#cdb78f')}${losa(188, 610, 120, 40, '#d9c6a2')}${ent(0.3, persona({ x: 48, y: 568, s: 1.6, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'baja' }))}${ent(0.6, persona({ x: 318, y: 568, s: 1.55, ropa: '#8a6a2a', piel: PIEL[3], tocado: 'turbante', tela: '#e6d8bd', brazos: 'carga', objeto: 'ladrillo', voltea: true }))}`)}`;
}

/** Los que corren en el estadio: todos corren y uno lleva el premio, una corona de hojas (1 Co 9:24-25). */
function estadioCorredores() {
  const p = PALETAS.dia;
  const grada = (x, y, dir) => { let s = ''; for (let i = 0; i < 7; i++) s += `<rect x="${dir > 0 ? x - 10 : x - 120 + i * 14}" y="${y - i * 20}" width="${130 - i * 14}" height="20" fill="${i % 2 ? '#d9c39a' : '#c4ad82'}"/>`; return s; };
  const corre = (x, y, s, ropa, k) => ent(0.2 + k * 0.12, `<g class="marcha" style="--dx:8px">${persona({ x, y, s, ropa, piel: PIEL[k % 6], tocado: 'pelo', pelo: '#2a1d15', brazos: 'baja', inclina: 12 })}</g>`);
  return `${cielo(p)}${capa(1, `${astro(180, 240, 26, p.astro)}${lomaLuz(420, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(436, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#c8a272')}${grada(0, 540, 1)}${grada(360, 540, -1)}<path d="M-60,520 L420,520" stroke="#a98562" stroke-width="3"/>`)}
    ${capa(3, `${suelo(534, '#d9bd8c')}<path d="M-60,566 L420,566 M-60,590 L420,590 M-60,616 L420,616" stroke="#fff6dc" stroke-width="3" opacity=".75"/>${coronaPoste(318, 436, 1.25)}${corre(70, 566, 1.4, '#4a6a8a', 0)}${corre(180, 574, 1.5, '#a5503a', 1)}${corre(124, 598, 1.75, '#5a7a4a', 2)}${corre(250, 610, 1.9, '#8a6a2a', 3)}`)}`;
}

/** Una persona y su cuerpo con muchos miembros: ojo, oído, mano y pie, cada uno en su lugar (1 Co 12:12-27). */
function cuerpoMiembros() {
  const p = PALETAS.dia;
  const enlace = (x, y, a, b) => `<path d="M${x},${y} L${a},${b}" stroke="#b9843a" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${halo(180, 450, 190, '#fff2cf', 0.42)}${lomaLuz(440, 24, 0.012, 2, '#d6b285', 1.15)}${bruma(456, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${enlace(180, 480, 76, 300)}${enlace(180, 480, 284, 300)}${enlace(180, 520, 66, 470)}${enlace(180, 540, 294, 470)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.2, medallon(70, 296, 44, OJO))}${ent(0.4, medallon(290, 296, 44, OIDO))}${ent(0.6, medallon(54, 468, 44, MANO))}${ent(0.8, medallon(306, 468, 44, PIE))}${ent(0.2, persona({ x: 180, y: 604, s: 3, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abajo', luz: true }))}`)}`;
}

/** Un espejo de bronce, sin claridad, y quien lo sostiene; al otro lado, dos que se miran cara a cara (1 Co 13:12). */
function espejoCara() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${halo(236, 470, 130, '#fff2cf', 0.5)}${lomaLuz(430, 28, 0.011, 1, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(490, '#c9a06c')}${arbol(330, 520, 30, '#6b7d4a', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#b8895c')}${ent(0.2, persona({ x: 96, y: 608, s: 1.9, ropa: '#8a4a36', manto: '#e2d2b4', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'senala' }))}${ent(0.5, espejoBronce(178, 438, 50, 140, 496))}${ent(0.8, persona({ x: 252, y: 610, s: 1.8, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}${ent(1, persona({ x: 322, y: 590, s: 1.45, ropa: '#5a7a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Un grano sembrado, el brote y la espiga que Dios hace crecer (1 Co 15:36-38). */
function semillaBrota() {
  const p = PALETAS.alba;
  const grano = (x, y, g = 0) => `<g transform="translate(${x},${y}) rotate(${g})"><ellipse cx="0" cy="0" rx="9" ry="5.4" fill="#e3b25a"/><path d="M-7,0 L7,0" stroke="#a97c1e" stroke-width="1.4"/></g>`;
  const espiga = (x, y, h) => `<path d="M${x},${y} Q${x + 4},${f1(y - h * 0.5)} ${x},${f1(y - h)}" stroke="#7a9a46" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M${x},${f1(y - h * 0.3)} Q${x + 30},${f1(y - h * 0.5)} ${x + 44},${f1(y - h * 0.4)} Q${x + 24},${f1(y - h * 0.34)} ${x},${f1(y - h * 0.3)} Z" fill="#8fb04e"/>${[0, 1, 2, 3, 4].map((i) => `<ellipse cx="${x + (i % 2 ? 6 : -6)}" cy="${f1(y - h - 4 - i * 14)}" rx="6" ry="11" fill="${i % 2 ? '#e3b25a' : '#d9a845'}" transform="rotate(${i % 2 ? 18 : -18} ${x} ${f1(y - h - 4 - i * 14)})"/>`).join('')}`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${rayo(300, -30, 280, 560, 70, 150, '#fff2cf', 0.4)}${lomaLuz(430, 28, 0.012, 2, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(520, '#b99468')}${arbol(330, 512, 30, '#6b7d4a', '#5b4130')}`)}
    ${capa(3, `<rect x="-60" y="566" width="480" height="90" fill="#a8784e"/><path d="M-60,566 Q60,556 180,566 Q300,576 420,566" stroke="#c9996a" stroke-width="5" fill="none"/>${ent(0.2, persona({ x: 52, y: 566, s: 1.65, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', postura: 'rodillas', brazos: 'baja' }))}${ent(0.5, `<ellipse cx="128" cy="568" rx="20" ry="7" fill="#8a5a33"/>${grano(128, 592, -10)}${grano(148, 608, 12)}`)}${ent(0.9, `${plantita(208, 570, 84)}${grano(208, 596, 0)}`)}${ent(1.3, `${espiga(292, 570, 150)}${grano(292, 598, 0)}`)}`)}`;
}

/** Cada uno aparta en su casa lo que puede, en una vasija, el primer día de la semana (1 Co 16:1-2). */
function ofrendaApartada() {
  const p = PALETAS.alba;
  const mesa = (x, y, w) => `<rect x="${x}" y="${y}" width="${w}" height="12" fill="#a0683f"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="#bd8253"/><rect x="${x + 6}" y="${y + 12}" width="7" height="44" fill="#8a5a33"/><rect x="${x + w - 13}" y="${y + 12}" width="7" height="44" fill="#8a5a33"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${lomaLuz(420, 26, 0.012, 1, '#c79373', 1.2)}${casitas(210, 408, 4, '#e8d3a8', 8)}${bruma(436, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(470, '#c9a06c')}<rect x="30" y="360" width="220" height="150" fill="#ead7b0"/><rect x="30" y="360" width="220" height="12" fill="#c9b48c"/><path d="M96,510 L96,430 Q130,404 164,430 L164,510 Z" fill="#6a4a37"/><rect x="104" y="436" width="52" height="74" fill="#ffd58a" opacity=".5"/>`)}
    ${capa(3, `${suelo(568, '#b8895c')}${mesa(176, 556, 124)}${vasija(228, 556, 54, '#b5703f', true)}${tesoroMonton(268, 554, 0.7)}${ent(0.3, persona({ x: 130, y: 610, s: 1.7, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 322, y: 610, s: 1.6, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', voltea: true }))}${ent(0.9, persona({ x: 44, y: 612, s: 1.2, ropa: '#5a7a4a', piel: PIEL[4], tocado: 'pelo', pelo: '#2a1d15', brazos: 'abajo' }))}`)}`;
}

// ================================================================== 2 CORINTIOS
/** Un amigo consuela a Pablo, que está sentado y cansado; la luz de Dios baja sobre ellos, y otra pareja consuela a su vez (2 Co 1:3-4; 7:5-6). */
function consueloCercano() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(310, 240, 22, p.astro)}${rayo(140, -30, 140, 560, 90, 230, '#fff2cf', 0.46)}${lomaLuz(430, 28, 0.011, 2, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(480, '#c9a06c')}${arbol(330, 510, 34, '#6b7d4a', '#5b4130')}${arbol(30, 512, 30, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(566, '#b8895c')}${ent(0.2, persona({ x: 84, y: 608, s: 1.75, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'sentado', brazos: 'cara', inclina: 6 }))}${ent(0.5, persona({ x: 152, y: 610, s: 1.8, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abrazo', voltea: true, luz: true }))}${ent(0.9, persona({ x: 246, y: 600, s: 1.45, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', postura: 'sentado', brazos: 'cara' }))}${ent(1.1, persona({ x: 296, y: 604, s: 1.5, ropa: '#5a7a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abrazo', voltea: true }))}`)}`;
}

/** Dos personas sostienen abierta una carta con corazones en lugar de letras, y entre ellas los corintios que son la carta (2 Co 3:2-3). */
function cartaViva() {
  const p = PALETAS.dia;
  const id = uid('k');
  const corazon = (x, y, s) => `<path transform="translate(${x},${y}) scale(${s})" d="M0,9 C-17,-3 -10,-16 0,-7 C10,-16 17,-3 0,9 Z" fill="#c84a52"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${halo(180, 470, 190, '#ffe9b8', 0.5)}${lomaLuz(430, 28, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(490, '#c8a272')}${casitas(20, 480, 4, '#ead7b0', 4)}${casitas(230, 484, 4, '#e6d0a6', 9)}`)}
    ${capa(3, `${suelo(566, '#b08758')}<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3dc"/><stop offset="1" stop-color="#ead9ad"/></linearGradient></defs><rect x="82" y="418" width="196" height="74" fill="url(#${id})" stroke="#b9945a" stroke-width="3"/><rect x="72" y="412" width="14" height="86" rx="6" fill="#8a5a33"/><rect x="274" y="412" width="14" height="86" rx="6" fill="#8a5a33"/>${[0, 1, 2, 3, 4].map((i) => corazon(112 + i * 34, 440, 1.1)).join('')}${[0, 1, 2, 3].map((i) => corazon(129 + i * 34, 470, 1.1)).join('')}${ent(0.2, persona({ x: 52, y: 610, s: 1.75, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'arriba' }))}${ent(0.4, persona({ x: 308, y: 610, s: 1.75, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'arriba', voltea: true }))}${ent(0.7, persona({ x: 132, y: 604, s: 1.45, ropa: '#5a7a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo' }))}${ent(0.9, persona({ x: 184, y: 612, s: 1.5, ropa: '#8a6a2a', piel: PIEL[2], tocado: 'velo', tela: '#efe3c8', brazos: 'cara' }))}${ent(1.1, persona({ x: 236, y: 604, s: 1.4, ropa: '#6a4a5a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo', voltea: true }))}`)}`;
}

/** Una vasija de barro sencilla con oro y una joya, y la luz que sale de ella (2 Co 4:7). */
function tesoroVasosBarro() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${rayo(206, 380, 206, 520, 60, 220, '#fff2cf', 0.55)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(494, '#c8a272')}${vasija(52, 560, 60, '#c0814b')}${vasija(332, 562, 54, '#b5703f')}`)}
    ${capa(3, `${suelo(574, '#b08758')}<rect x="60" y="590" width="290" height="14" fill="#e8d6ae"/>${halo(206, 440, 130, '#ffe08a', 0.6)}${vasija(206, 590, 150, '#b5703f', true)}${ent(0.5, `${tesoroMonton(206, 452, 1.1)}${tesoroMonton(120, 592, 0.55)}${tesoroMonton(300, 594, 0.5)}`)}${ent(0.3, persona({ x: 112, y: 612, s: 1.5, ropa: '#4a6a8a', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'senala' }))}`)}`;
}

/** Un enviado con su rollo, las manos abiertas, invita a otro a volver a Dios; la luz baja sobre él y, al fondo, la ciudad (2 Co 5:18-20). */
function embajadorRuega() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${rayo(110, -30, 120, 560, 60, 200, '#fff2cf', 0.44)}${lomaLuz(420, 28, 0.011, 1, '#c79373', 1.2)}${muralla(210, 440, 120, 38, '#d8bf98')}${bruma(450, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(480, '#c9a06c')}<path d="M170,640 L250,640 L214,480 L196,480 Z" fill="#ead9b4"/>${arbol(34, 510, 30, '#617547', '#5b4130')}`)}
    ${capa(3, `${suelo(568, '#b8895c')}${ent(0.3, persona({ x: 120, y: 610, s: 1.85, ropa: '#4a6a8a', manto: '#e2d2b4', piel: PIEL[2], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', brazos: 'ofrece', objeto: 'rollo', luz: true }))}${ent(0.7, persona({ x: 272, y: 612, s: 1.7, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Un sembrador que esparce la semilla con la mano abierta y alguien que da pan con alegría (2 Co 9:6-7). */
function dadorAlegre() {
  const p = PALETAS.dia;
  const semillas = [[132, 540], [148, 556], [164, 566], [124, 566], [146, 584], [168, 590], [186, 578]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="4.4" ry="2.6" fill="#e3b25a" stroke="#a97c1e" stroke-width=".8"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(310, 230, 26, p.astro)}${lomaLuz(420, 26, 0.012, 2, '#a9b47c', 1.15)}${bruma(436, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(470, '#a9b06c')}${espigas(-20, 150, 520, 36, 11, '#d8a845')}${espigas(210, 380, 520, 36, 5, '#d8a845')}`)}
    ${capa(3, `${suelo(560, '#9a7a4c')}${semillas}${ent(0.2, persona({ x: 70, y: 606, s: 1.75, ropa: '#6b6a3a', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 252, y: 612, s: 1.7, ropa: '#4a6a8a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', brazos: 'ofrece', voltea: true }))}${ent(0.9, persona({ x: 322, y: 610, s: 1.5, ropa: '#8a4a36', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Pablo dentro de un canasto, bajando por una ventana del muro, atado a una viga con una cuerda (2 Co 11:32-33). */
function pabloDescolgado() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${lomaLuz(430, 28, 0.011, 1, '#c79373', 1.2)}${casitas(210, 420, 5, '#e8d3a8', 7)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(560, '#b8895c')}${ladrillos(-20, 250, 400, 320, '#d2ae84', '#a98562')}<rect x="150" y="320" width="64" height="76" fill="#3a2a1f"/><rect x="146" y="314" width="72" height="8" fill="#a98562"/><rect x="160" y="352" width="140" height="10" fill="#7a5a3a"/>`)}
    ${capa(3, `<path d="M236,358 L236,452" stroke="#6a4a2c" stroke-width="4"/>${ent(0.4, `<path d="M236,452 L216,500 M236,452 L256,500" stroke="#6a4a2c" stroke-width="3"/>${seron(236, 500, 84, 56)}<path d="M214,508 Q214,484 236,484 Q258,484 258,508 Z" fill="#4a6a8a"/><circle cx="236" cy="474" r="13" fill="${PIEL[1]}"/><path d="M223,472 Q224,458 236,458 Q248,458 249,472 Q236,466 223,472 Z" fill="#efe3c8"/>`)}<ellipse cx="236" cy="606" rx="40" ry="5" fill="#000" opacity=".14"/>`)}`;
}

/** Pablo de rodillas, con la luz de arriba sobre él y una rama de espinas a su lado (2 Co 12:7-9). */
function espinaGracia() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(60, 250, 24, p.astro)}${rayo(224, -30, 224, 570, 70, 230, '#fff2cf', 0.5)}${lomaLuz(430, 30, 0.011, 2, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.55)}`)}
    ${capa(2, `${suelo(490, '#c9a06c')}${arbol(326, 520, 30, '#6b7d4a', '#5b4130')}`)}
    ${capa(3, `${suelo(570, '#b8895c')}${ramaEspinas(74, 608, 170)}${ent(0.3, persona({ x: 224, y: 608, s: 1.95, ropa: '#6b6a3a', piel: PIEL[1], tocado: 'turbante', tela: '#efe3c8', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora', luz: true }))}`)}`;
}

export const ARTES_CORINTIOS = {
  'corrillos-bandos': corrillosBandos,
  'planta-riega': plantaRiega,
  'fundamento-obra': fundamentoObra,
  'estadio-corredores': estadioCorredores,
  'cuerpo-miembros': cuerpoMiembros,
  'espejo-cara': espejoCara,
  'semilla-brota': semillaBrota,
  'ofrenda-apartada': ofrendaApartada,
  'consuelo-cercano': consueloCercano,
  'carta-viva': cartaViva,
  'tesoro-vasos-barro': tesoroVasosBarro,
  'embajador-ruega': embajadorRuega,
  'dador-alegre': dadorAlegre,
  'pablo-descolgado': pabloDescolgado,
  'espina-gracia': espinaGracia,
};
