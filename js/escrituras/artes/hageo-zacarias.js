// Dibujos de Hageo y Zacarías (dic 2026): la casa de Dios en ruinas, la obra que se retoma, y las visiones y promesas de Zacarías.
// Cada arte dice en scripts/datos/escrituras/artes/hageo-zacarias.json qué muestra y a qué pasajes corresponde.
import { f1, PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, polvo, estrellas, tono, persona, arbol, palma, casitas, jarra, rollo, bruma, lomaLuz, llama, burra, oveja, pozo, agua, bebe } from '../trazos.js';

// ---------------------------------------------------------------- piezas propias de estos dibujos
const bloque = (x, y, w, h, c) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="${c}"/><rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(Math.min(4, h / 3))}" fill="${tono(c, 1.18)}"/><rect x="${f1(x + w * 0.72)}" y="${f1(y)}" width="${f1(w * 0.28)}" height="${f1(h)}" fill="${tono(c, 0.88)}"/>`;
const hilera = (x, y, n, w, h, c) => Array.from({ length: n }, (_, i) => bloque(x + i * (w + 2), y, w, h, i % 2 ? tono(c, 0.94) : c)).join('');
/** Casa con techo y paredes de tablas de madera bien cuidadas. */
const casaMadera = (x, y, w, h) => {
  const tablas = Array.from({ length: Math.floor(h / 12) }, (_, i) => `<path d="M${x + 4},${f1(y - h + 8 + i * 12)} L${x + w - 4},${f1(y - h + 8 + i * 12)}" stroke="#b9925f" stroke-width="1.4"/>`).join('');
  return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="#e6cfa2"/><rect x="${x + w * 0.7}" y="${y - h}" width="${w * 0.3}" height="${h}" fill="#d3b98a"/>${tablas}<rect x="${x - 8}" y="${y - h - 16}" width="${w + 16}" height="16" fill="#b98652"/><path d="M${x - 8},${y - h - 8} L${x + w + 8},${y - h - 8}" stroke="#8a5f36" stroke-width="2"/><rect x="${f1(x + w * 0.12)}" y="${f1(y - h * 0.62)}" width="${f1(w * 0.26)}" height="${f1(h * 0.62)}" fill="#a97b4b"/><rect x="${f1(x + w * 0.52)}" y="${f1(y - h * 0.7)}" width="${f1(w * 0.26)}" height="${f1(h * 0.28)}" fill="#c9a371"/><path d="M${f1(x + w * 0.65)},${f1(y - h * 0.7)} L${f1(x + w * 0.65)},${f1(y - h * 0.42)}" stroke="#a97b4b" stroke-width="1.6"/>`;
};
/** La casa de Dios en ruinas: muros bajos y rotos, columnas truncas, matas entre las piedras, sin techo. */
const casaRuinas = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})"><path d="M-70,0 L-70,-46 L-48,-46 L-40,-30 L-26,-34 L-20,0 Z" fill="#cdb48a"/><path d="M-48,-46 L-40,-30 L-26,-34 L-20,0 L-34,0 Z" fill="#b69e76"/><path d="M26,0 L30,-60 L44,-64 L52,-44 L70,-42 L74,0 Z" fill="#cdb48a"/><path d="M52,-44 L70,-42 L74,0 L60,0 Z" fill="#b69e76"/>${bloque(-12, -16, 34, 16, '#d6c19b')}${bloque(-4, -30, 22, 14, '#c4ac82')}<rect x="-62" y="-22" width="10" height="22" fill="#d8c39d"/><path d="M-20,0 Q-17,-12 -12,-6 M30,0 Q34,-14 38,-4 M70,0 Q72,-10 78,-5" stroke="#6b7d47" stroke-width="2.4" fill="none"/></g>`;
const tronco = (x, y, largo, ang, c = '#a9763f') => `<g transform="translate(${x},${y}) rotate(${ang})"><rect x="0" y="-5" width="${largo}" height="10" rx="3" fill="${c}"/><rect x="0" y="-5" width="${largo}" height="3.2" fill="${tono(c, 1.2)}"/><ellipse cx="${largo}" cy="0" rx="3.4" ry="5" fill="${tono(c, 0.82)}"/><path d="M${largo - 1},-2 Q${largo + 1},0 ${largo - 1},2" stroke="${tono(c, 0.6)}" stroke-width="0.9" fill="none"/></g>`;
const montonLena = (x, y, s = 1) => `<g transform="translate(${x},${y}) scale(${s})">${tronco(-30, -6, 60, 0)}${tronco(-26, -16, 54, -2, '#b98652')}${tronco(-22, -26, 48, 1)}</g>`;
const monedas = (x, y) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#e2b33f"/><circle cx="${x - 1}" cy="${y - 1}" r="1.6" fill="#f4d276"/>`;
const hoyoNegro = (x, y, r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${f1(r * 0.8)}" fill="#3a2a1c"/>`;
const brotes = (x0, x1, y, n, c = '#5f8a3e') => Array.from({ length: n }, (_, i) => { const x = f1(x0 + ((x1 - x0) * i) / Math.max(1, n - 1)); return `<path d="M${x},${y} L${x},${y - 7} M${x},${y - 4} L${x - 4},${y - 8} M${x},${y - 4} L${x + 4},${y - 8}" stroke="${c}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`; }).join('');

// ================================================================ HAGEO

/** Casas con techo y paredes de madera fina y, al lado, la casa de Dios sin techo, en ruinas (Hag 1:2-4). */
function casaTechada() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${lomaLuz(430, 34, 0.012, 2, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${casaRuinas(262, 512, 1.15)}${brotes(180, 236, 512, 5)}`)}
    ${capa(3, `${suelo(574, '#b88f62')}${casaMadera(18, 590, 156, 118)}${ent(0.3, persona({ x: 214, y: 606, s: 1.7, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'senala' }))}${ent(0.6, persona({ x: 290, y: 610, s: 1.5, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2', brazos: 'cara', voltea: true }))}`)}`;
}

/** El que trabaja por jornal junta su paga en una bolsa con agujeros: las monedas se le caen; el campo sembrado casi no da (Hag 1:5-6). */
function bolsaRota() {
  const p = PALETAS.dia;
  const bolsa = `<g transform="translate(212,596)"><ellipse cx="0" cy="2" rx="46" ry="6" fill="#000" opacity=".16"/><path d="M-34,0 Q-44,-38 -22,-68 L-12,-82 L12,-82 L22,-68 Q44,-38 34,0 Z" fill="#c9a66f"/><path d="M-14,-82 Q0,-92 14,-82 L12,-74 Q0,-70 -12,-74 Z" fill="#a98450"/><path d="M-20,-72 L20,-72" stroke="#7a5a30" stroke-width="3.4"/>${hoyoNegro(-14, -42, 5)}${hoyoNegro(14, -30, 4.4)}${hoyoNegro(2, -14, 4)}${monedas(-14, -22)}${monedas(-12, -4)}${monedas(15, -10)}${monedas(16, 8)}${monedas(0, 12)}${monedas(40, 6)}</g>`;
  return `${cielo(p)}${capa(1, `${astro(70, 250, 22, p.astro)}${lomaLuz(430, 30, 0.012, 4, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(494, '#c9a074')}<path d="M-20,520 L400,520 M-20,548 L400,548" stroke="#a97f55" stroke-width="3"/>${brotes(10, 340, 518, 4)}${brotes(30, 330, 546, 3)}<path d="M-20,494 L400,494" stroke="#b58c60" stroke-width="2"/>`)}
    ${capa(3, `${suelo(580, '#b88f62')}${bolsa}${ent(0.3, persona({ x: 96, y: 610, s: 1.75, ropa: '#6a7a8a', piel: PIEL[0], tocado: 'turbante', tela: '#d8d2c4', barba: '#4a3a2c', brazos: 'cara', inclina: 4 }))}`)}`;
}

/** Suben al monte a traer madera para reedificar la casa (Hag 1:8). */
function monteMadera() {
  const p = PALETAS.alba;
  const monte = `<path d="M-60,480 Q-20,360 80,330 Q150,310 200,300 Q300,290 360,380 Q400,430 420,480 Z" fill="#a98262"/><path d="M200,300 Q300,290 360,380 Q400,430 420,480 L280,480 Q300,380 200,300 Z" fill="#8f6c50"/><path d="M-60,480 Q-20,380 70,350 Q40,420 60,480 Z" fill="#b58e6b"/>`;
  const pinos = [[40, 420], [96, 380], [150, 350], [250, 340], [310, 390], [356, 430]].map(([x, y]) => `<path d="M${x},${y} L${x - 15},${y + 34} L${x + 15},${y + 34} Z M${x},${y - 18} L${x - 12},${y + 14} L${x + 12},${y + 14} Z" fill="#5c7246"/><rect x="${x - 2}" y="${y + 34}" width="4" height="9" fill="#5b4130"/>`).join('');
  const cargador = (x, y, o) => `<g class="marcha" style="--dx:${o.dx}px">${ent(o.d, persona({ x, y, s: o.s, ropa: o.ropa, piel: o.piel, tocado: o.tocado, tela: o.tela, brazos: 'carga', barba: o.barba || null, voltea: !!o.voltea }))}${tronco(x - 20, y - 60 * o.s + 4, 56 * o.s, -14, '#a9763f')}</g>`;
  return `${cielo(p)}${capa(1, `${astro(60, 230, 22, p.astro)}${monte}${pinos}${bruma(468, 60, '#f3dcc0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c4a07c')}<path d="M90,500 Q130,540 190,560 Q250,575 330,600" stroke="#b08a62" stroke-width="22" fill="none" stroke-linecap="round"/>${montonLena(310, 540, 0.9)}`)}
    ${capa(3, `${suelo(584, '#b98f64')}${cargador(60, 608, { dx: 12, d: 0.3, s: 1.65, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c' })}${cargador(150, 612, { dx: 10, d: 0.6, s: 1.5, ropa: '#9a6a4a', piel: PIEL[3], tocado: 'turbante', tela: '#e6d8bd' })}${cargador(240, 608, { dx: 12, d: 0.9, s: 1.6, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', barba: '#3a2c20' })}`)}`;
}

/** Zorobabel, el sacerdote Josué y el pueblo trabajan juntos en la casa de Dios: madera y piedras, y una luz suave sobre la obra (Hag 1:12-14). */
function obraDespierta() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 26, p.astro)}${rayo(290, 250, 180, 540, 40, 200, '#fff2cf', 0.28)}${lomaLuz(430, 34, 0.012, 1, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c8a07a')}${casaRuinas(180, 512, 1.5)}${halo(180, 470, 120, '#ffe3a0', 0.35)}${hilera(262, 520, 3, 28, 16, '#d6c19b')}`)}
    ${capa(3, `${suelo(574, '#b88f62')}${montonLena(300, 600, 0.9)}${ent(0.3, persona({ x: 54, y: 606, s: 1.7, ropa: '#3e5c86', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'carga' }))}${tronco(34, 540, 60, -12)}${ent(0.6, persona({ x: 126, y: 610, s: 1.65, ropa: '#f1ead6', manto: '#3e5c86', piel: PIEL[3], tocado: 'turbante', tela: '#f1ead6', brazos: 'carga' }))}${tronco(106, 546, 56, -10, '#b98652')}${ent(0.9, persona({ x: 214, y: 608, s: 1.55, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[4], tocado: 'velo', tela: '#f3e8d2', brazos: 'carga' }))}${ent(1.1, persona({ x: 268, y: 612, s: 1.5, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'abajo' }))}`)}`;
}

/** Un anciano, que vio la casa de antes, mira los cimientos nuevos: muros bajos y una casa sencilla (Hag 2:3). */
function casaPocaCosa() {
  const p = { cielo: ['#c9c2d6', '#f0d3a8'], lejos: '#c79c80', medio: '#a98262', cerca: '#8a6a50', astro: '#fff0d4' };
  return `${cielo(p)}${capa(1, `${halo(280, 300, 100, '#fff0d4', 0.3)}${lomaLuz(432, 30, 0.012, 3, '#c3977a', 1.15)}${bruma(450, 70, '#ecd5b8', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c4a07c')}${hilera(150, 532, 5, 40, 24, '#d6c19b')}${hilera(160, 508, 3, 40, 24, '#dfcda9')}<rect x="150" y="470" width="10" height="62" fill="#d8c39d"/><rect x="332" y="470" width="10" height="62" fill="#d8c39d"/>${brotes(20, 130, 530, 4)}`)}
    ${capa(3, `${suelo(580, '#bb936a')}${ent(0.3, persona({ x: 76, y: 610, s: 1.9, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', barba: '#e4e0d6', brazos: 'cara', objeto: 'baston', inclina: 4 }))}${ent(0.6, persona({ x: 240, y: 608, s: 1.55, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', brazos: 'carga' }))}${tronco(220, 548, 54, -10)}`)}`;
}

/** La casa de Dios con luz en la puerta; Zorobabel, Josué y el pueblo de pie, juntos y con ánimo (Hag 2:4-5, 2:9). */
function animoObraLuz() {
  const p = PALETAS.alba;
  const casa = `<rect x="80" y="440" width="200" height="104" fill="#e4cfa6"/><rect x="80" y="440" width="200" height="10" fill="#f0dfbc"/><rect x="92" y="450" width="16" height="94" fill="#f0dfbc"/><rect x="252" y="450" width="16" height="94" fill="#d6c19b"/><rect x="164" y="476" width="32" height="68" fill="#fff0c6"/>${halo(180, 520, 130, '#ffe09a', 0.5)}<rect x="76" y="426" width="208" height="16" fill="#c9b08a"/>`;
  return `${cielo(p)}${capa(1, `${astro(66, 250, 24, p.astro)}${rayo(66, 250, 190, 560, 30, 200, '#fff2cf', 0.3)}${lomaLuz(420, 36, 0.012, 2, '#c79373', 1.2)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a07a')}${casa}`)}
    ${capa(3, `${suelo(574, '#b88f62')}${ent(0.3, persona({ x: 62, y: 608, s: 1.65, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'arriba' }))}${ent(0.5, persona({ x: 134, y: 612, s: 1.7, ropa: '#3e5c86', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'arriba' }))}${ent(0.7, persona({ x: 214, y: 612, s: 1.7, ropa: '#f1ead6', manto: '#3e5c86', piel: PIEL[3], tocado: 'turbante', tela: '#f1ead6', brazos: 'arriba' }))}${ent(0.9, persona({ x: 292, y: 608, s: 1.55, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[4], tocado: 'velo', tela: '#f3e8d2', brazos: 'arriba' }))}`)}`;
}

/** Desde este día, bendición: vid, higuera, granado y olivo con sus primeros frutos (Hag 2:19). */
function bendicionHuerto() {
  const p = PALETAS.dia;
  const vid = (x, y) => `<path d="M${x - 24},${y} L${x - 24},${y - 56} M${x + 24},${y} L${x + 24},${y - 56} M${x - 28},${y - 52} L${x + 28},${y - 52}" stroke="#6e5034" stroke-width="4"/><circle cx="${x - 12}" cy="${y - 50}" r="11" fill="#6b8a3e"/><circle cx="${x + 8}" cy="${y - 54}" r="12" fill="#5f7f38"/><circle cx="${x + 20}" cy="${y - 46}" r="9" fill="#6b8a3e"/>`;
  const higuera = (x, y) => arbol(x, y, 40, '#5c8a3e', '#6e5034');
  const granado = (x, y) => arbol(x, y, 34, '#6b8a3e', '#6e5034');
  const olivo = (x, y) => arbol(x, y, 40, '#7f9468', '#6e5034');
  return `${cielo(p)}${capa(1, `${astro(290, 240, 24, p.astro)}${rayo(290, 240, 190, 560, 40, 220, '#fff2cf', 0.3)}${lomaLuz(430, 34, 0.012, 3, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c8a272')}${olivo(310, 520)}${granado(52, 522)}`)}
    ${capa(3, `${suelo(574, '#b88f62')}${vid(88, 596)}${higuera(246, 596)}${ent(0.4, persona({ x: 168, y: 612, s: 1.7, ropa: '#6f7f5a', piel: PIEL[3], tocado: 'turbante', tela: '#efe4cc', brazos: 'ofrece' }))}${polvo(10, 4, 20, 340, 300, 520, '#fff3c0')}`)}`;
}

/** Zorobabel, siervo escogido, con el anillo de sellar que Dios promete (Hag 2:23). */
function anilloZorobabel() {
  const p = PALETAS.alba;
  const anillo = `<g transform="translate(236,360)">${halo(0, 0, 100, '#ffe09a', 0.5)}<circle cx="0" cy="0" r="38" fill="none" stroke="#8a5f12" stroke-width="12"/><circle cx="0" cy="0" r="38" fill="none" stroke="#e2b33f" stroke-width="5" opacity=".9"/><path d="M-20,-46 L0,-62 L20,-46 L14,-32 L-14,-32 Z" fill="#b53a45"/><path d="M-9,-46 L0,-54 L9,-46 L0,-40 Z" fill="#e6a0a8"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(66, 250, 24, p.astro)}${lomaLuz(430, 34, 0.012, 1, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a07a')}${casaRuinas(90, 512, 0.9)}`)}
    ${capa(3, `${suelo(576, '#b88f62')}${anillo}${ent(0.3, persona({ x: 134, y: 610, s: 2.0, ropa: '#3e5c86', manto: '#b53a45', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'senala' }))}`)}`;
}

// ================================================================ ZACARÍAS

/** El profeta con su rollo llama al pueblo, que se vuelve hacia la casa de Dios que se levanta, de mañana (Zac 1:1-3). */
function pueblaVuelve() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(180, 270, 30, p.astro)}${rayo(180, 270, 180, 560, 50, 240, '#fff2cf', 0.3)}${lomaLuz(430, 34, 0.012, 2, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a07a')}<path d="M110,720 L170,520 L190,520 L270,720 Z" fill="#d9bd92"/>${casaRuinas(180, 512, 1.05)}${halo(180, 470, 100, '#ffe3a0', 0.4)}`)}
    ${capa(3, `${suelo(580, '#b88f62')}${ent(0.3, persona({ x: 70, y: 610, s: 1.85, ropa: '#6f7f5a', manto: '#e2c27a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'senala', objeto: 'rollo' }))}<g class="marcha" style="--dx:14px">${ent(0.6, persona({ x: 170, y: 614, s: 1.55, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2', brazos: 'abajo', voltea: true }))}${ent(0.9, persona({ x: 244, y: 612, s: 1.6, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'abajo', voltea: true }))}${ent(1.1, persona({ x: 308, y: 608, s: 1.5, ropa: '#9a6a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e6d8bd', brazos: 'abajo', voltea: true }))}</g>`)}`;
}

/** De noche, un joven con un cordel de medir ante Jerusalén sin muros, con casas por todos lados y un muro de fuego alrededor (Zac 2:1-5). */
function cordelJerusalen() {
  const p = PALETAS.noche;
  const fuego = [30, 78, 126, 234, 282, 330].map((x, i) => { const y = 506 + (i % 2) * 6, h = 56 + (i % 3) * 6; return `${llama(x, y, h, 28)}<path d="M${x - 14},${y} Q${x - 18},${y - h * 0.5} ${x},${y - h} Q${x + 18},${y - h * 0.5} ${x + 14},${y}" stroke="#8a3a1a" stroke-width="2" fill="none"/>`; }).join('');
  return `${cielo(p)}${capa(1, `${estrellas(40, 77, 330)}${lomaLuz(430, 30, 0.012, 5, '#3c4678', 1.3)}`)}
    ${capa(2, `${suelo(500, '#4a4a68')}${fuego}${casitas(20, 504, 14, '#e4cfa6', 9)}${casitas(40, 528, 12, '#d8bf98', 5)}${halo(180, 470, 160, '#ffcf7a', 0.25)}`)}
    ${capa(3, `${suelo(580, '#7a6a5a')}${ent(0.4, persona({ x: 118, y: 612, s: 1.85, ropa: '#e6d8bd', manto: '#c9a371', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', brazos: 'senala', luz: true }))}<path d="M146,518 Q190,560 262,566 Q300,570 330,556" stroke="#7a5a2a" stroke-width="3" fill="none"/><path d="M262,566 L262,586 L258,592 L266,592 L262,586" stroke="#7a5a2a" stroke-width="2" fill="none"/>`)}`;
}

/** Josué, el sumo sacerdote, deja su ropa sucia en el suelo y lo visten con ropa limpia de fiesta y un turbante limpio (Zac 3:3-5). */
function josueRopaLimpia() {
  const p = PALETAS.dia;
  const sucia = `<g transform="translate(70,600)"><ellipse cx="0" cy="2" rx="40" ry="6" fill="#000" opacity=".16"/><path d="M-36,0 Q-30,-22 -10,-26 Q4,-34 20,-24 Q38,-20 36,0 Z" fill="#8f7a5a"/><path d="M-18,-12 L-8,-6 M8,-14 L18,-8 M-2,-20 L4,-10" stroke="#5f4e36" stroke-width="3"/><circle cx="-24" cy="-6" r="3" fill="#6b563a"/><circle cx="26" cy="-4" r="3.4" fill="#6b563a"/></g>`;
  return `${cielo(p)}${capa(1, `${astro(66, 250, 24, p.astro)}${lomaLuz(430, 34, 0.012, 3, '#d6b285', 1.15)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${palma(330, 520, 90)}${hilera(24, 530, 3, 40, 22, '#d6c19b')}`)}
    ${capa(3, `${suelo(578, '#b88f62')}${sucia}${ent(0.3, persona({ x: 176, y: 610, s: 2.0, ropa: '#f6f1e2', manto: '#3e5c86', piel: PIEL[1], tocado: 'turbante', tela: '#fbf7ec', barba: '#6a5a4a', brazos: 'abajo', luz: true }))}${ent(0.7, persona({ x: 268, y: 610, s: 1.75, ropa: '#e8e2d2', piel: PIEL[3], tocado: 'turbante', tela: '#f1ead6', brazos: 'arriba', luz: true, voltea: true }))}${ent(0.9, persona({ x: 322, y: 610, s: 1.5, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[4], tocado: 'velo', tela: '#f3e8d2', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Un candelero todo de oro con su vaso arriba, siete lámparas y un olivo a cada lado (Zac 4:2-3). */
function candeleroOlivos() {
  const p = PALETAS.adentro;
  const olivo = (x, y, v) => `<path d="M${x},${y} L${x + 3 * v},${y - 70} M${x + 2 * v},${y - 40} L${x - 18 * v},${y - 76} M${x + 2 * v},${y - 50} L${x + 24 * v},${y - 80}" stroke="#6e5a40" stroke-width="7" stroke-linecap="round"/><circle cx="${x - 18 * v}" cy="${y - 88}" r="22" fill="#8aa078"/><circle cx="${x + 24 * v}" cy="${y - 92}" r="24" fill="#7f9468"/><circle cx="${x + 4 * v}" cy="${y - 108}" r="24" fill="#93a880"/><ellipse cx="${x - 24 * v}" cy="${y - 78}" rx="3.4" ry="4.6" fill="#4f6a3a"/><ellipse cx="${x + 20 * v}" cy="${y - 84}" rx="3.4" ry="4.6" fill="#4f6a3a"/>`;
  const brazosC = [-54, -36, -18, 0, 18, 36, 54].map((dx) => `<rect x="${dx - 5}" y="-34" width="10" height="7" fill="#e2b33f"/><path class="luz" d="M${dx},-34 Q${dx - 5},-44 ${dx},-54 Q${dx + 5},-44 ${dx},-34 Z" fill="#ffd36b"/>`).join('');
  const candelero = `<g transform="translate(180,566)">${halo(0, -110, 130, '#ffcf73', 0.5)}<ellipse cx="0" cy="2" rx="48" ry="6" fill="#000" opacity=".18"/><path d="M-26,0 L26,0 L8,-12 L-8,-12 Z" fill="#6a4a0c"/><rect x="-5" y="-170" width="10" height="160" fill="#7d5a10"/><path d="M-54,-27 L54,-27 M-54,-27 Q-54,-12 -5,-12 M54,-27 Q54,-12 5,-12" stroke="#7d5a10" stroke-width="5" fill="none"/><g transform="translate(0,-92)"><path d="M-54,-27 Q-54,-12 -5,-12 L5,-12 Q54,-12 54,-27" stroke="#7d5a10" stroke-width="5" fill="none"/>${brazosC}</g><path d="M-18,-176 L18,-176 L12,-162 L-12,-162 Z" fill="#8a6212"/><path d="M-12,-176 Q0,-186 12,-176" fill="#7d5a10"/></g>`;
  return `${cielo(p)}${capa(1, `${halo(180, 360, 190, '#ffcf73', 0.3)}${lomaLuz(436, 24, 0.012, 3, '#6a5645', 1.2)}`)}
    ${capa(2, `${suelo(500, '#6a5645')}${olivo(50, 530, 1)}${olivo(318, 530, -1)}`)}
    ${capa(3, `${suelo(582, '#8a6f55')}${candelero}${ent(0.5, persona({ x: 62, y: 612, s: 1.5, ropa: '#e6d8bd', manto: '#3e5c86', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'cara' }))}`)}`;
}

/** Zorobabel con la plomada en la mano, junto a los cimientos pequeños de la casa; los que miran se alegran (Zac 4:9-10). */
function plomadaZorobabel() {
  const p = PALETAS.alba;
  const plomada = `<path d="M176,516 L176,566" stroke="#6b4a33" stroke-width="2.4"/><circle cx="176" cy="574" r="8" fill="#8a8f98"/><circle cx="173" cy="571" r="2.4" fill="#c9cdd4"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 250, 24, p.astro)}${rayo(300, 250, 200, 560, 30, 180, '#fff2cf', 0.28)}${lomaLuz(430, 34, 0.012, 1, '#c79373', 1.2)}${bruma(448, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a07a')}${hilera(230, 544, 3, 34, 18, '#d6c19b')}${hilera(238, 526, 2, 34, 18, '#dfcda9')}${hilera(200, 560, 4, 34, 14, '#c4ac82')}`)}
    ${capa(3, `${suelo(578, '#b88f62')}${ent(0.3, persona({ x: 130, y: 612, s: 2.0, ropa: '#3e5c86', manto: '#b53a45', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'senala' }))}${plomada}${ent(0.7, persona({ x: 62, y: 610, s: 1.5, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', brazos: 'arriba' }))}${ent(0.9, persona({ x: 308, y: 612, s: 1.5, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[4], tocado: 'velo', tela: '#f3e8d2', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Las calles de Jerusalén: ancianos sentados con su bastón y niñas y niños que juegan (Zac 8:4-5). */
function callesJugando() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${lomaLuz(420, 34, 0.012, 2, '#d6b285', 1.15)}${casitas(10, 430, 8, '#e4cfa6', 6)}${bruma(448, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(496, '#c8a272')}<path d="M-20,496 L380,496 L420,720 L-60,720 Z" fill="#d6bb91"/>${casaMadera(10, 520, 92, 70)}${casaMadera(268, 520, 92, 76)}`)}
    ${capa(3, `${suelo(580, '#c4a074')}<rect x="30" y="560" width="110" height="10" fill="#9a6f44"/><path d="M42,570 L40,606 M128,570 L130,606" stroke="#7a5534" stroke-width="5"/>${ent(0.3, persona({ x: 62, y: 566, s: 1.6, ropa: '#6b6a7a', piel: PIEL[2], tocado: 'turbante', tela: '#d8d2c4', barba: '#e4e0d6', postura: 'sentado', brazos: 'abajo', objeto: 'baston' }))}${ent(0.5, persona({ x: 118, y: 566, s: 1.5, ropa: '#8a6a8a', manto: '#c9b9a0', piel: PIEL[4], tocado: 'velo', tela: '#e6dccb', postura: 'sentado', brazos: 'abajo', objeto: 'baston' }))}<g class="marcha" style="--dx:16px">${ent(0.7, persona({ x: 214, y: 604, s: 1.15, ropa: '#b4533f', piel: PIEL[3], tocado: 'pelo', pelo: '#2a1d15', brazos: 'arriba' }))}${ent(0.9, persona({ x: 252, y: 612, s: 1.05, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#2a1d15', brazos: 'arriba' }))}${ent(1.1, persona({ x: 300, y: 606, s: 1.1, ropa: '#c9a371', piel: PIEL[5], tocado: 'pelo', pelo: '#3a2a1d', brazos: 'arriba', voltea: true }))}</g>`)}`;
}

/** Vecinos que se hablan con verdad frente a la puerta de la ciudad, y se tienden la mano en paz (Zac 8:16). */
function vecinosPuerta() {
  const p = PALETAS.dia;
  const puerta = `<rect x="70" y="424" width="220" height="150" fill="#d6bb91"/><rect x="60" y="410" width="28" height="164" fill="#c4a67c"/><rect x="272" y="410" width="28" height="164" fill="#c4a67c"/><path d="M142,574 L142,486 Q180,452 218,486 L218,574 Z" fill="#5a3f2a"/><path d="M180,458 L180,574" stroke="#3a281c" stroke-width="3"/><rect x="62" y="402" width="236" height="12" fill="#e0c9a0"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 22, p.astro)}${lomaLuz(420, 32, 0.012, 4, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${puerta}`)}
    ${capa(3, `${suelo(580, '#c0966c')}${ent(0.3, persona({ x: 128, y: 612, s: 1.85, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', barba: '#4a3a2c', brazos: 'ofrece' }))}${ent(0.6, persona({ x: 232, y: 612, s: 1.85, ropa: '#9a6a4a', manto: '#e2c27a', piel: PIEL[3], tocado: 'turbante', tela: '#e6d8bd', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** El rey justo y humilde llega sobre un asno, con un pollino al lado; la gente de la ciudad se alegra (Zac 9:9). */
function reyHumildeAsno() {
  const p = PALETAS.dia;
  const ciudad = `<rect x="150" y="420" width="190" height="90" fill="#e0c9a0"/><rect x="140" y="402" width="26" height="108" fill="#cdb48a"/><rect x="326" y="402" width="26" height="108" fill="#cdb48a"/><path d="M226,510 L226,462 Q246,442 266,462 L266,510 Z" fill="#4a3426"/>`;
  return `${cielo(p)}${capa(1, `${astro(60, 240, 24, p.astro)}${lomaLuz(420, 30, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${ciudad}${casitas(10, 500, 6, '#e4cfa6', 8)}`)}
    ${capa(3, `${suelo(580, '#c0966c')}<g class="marcha" style="--dx:12px">${burra(170, 610, 2.0)}${ent(0.4, persona({ x: 166, y: 550, s: 1.42, ropa: '#f6f1e2', manto: '#3e5c86', piel: PIEL[1], tocado: 'pelo', pelo: '#2a1d15', postura: 'sentado', brazos: 'abajo', luz: true }))}${burra(262, 612, 1.1)}</g>${ent(0.7, persona({ x: 52, y: 612, s: 1.5, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2', brazos: 'arriba' }))}${ent(0.9, persona({ x: 316, y: 612, s: 1.4, ropa: '#6f7f5a', piel: PIEL[4], tocado: 'pelo', pelo: '#2a1d15', brazos: 'arriba', voltea: true }))}`)}`;
}

/** Un manantial abierto: el agua sale de la roca a una pila de piedra y una madre y su hija se lavan las manos (Zac 13:1). */
function manantialAbierto() {
  const p = PALETAS.dia;
  const roca = `<path d="M-20,560 L10,430 Q50,380 120,400 L190,440 L220,560 Z" fill="#b9a58a"/><path d="M120,400 L190,440 L220,560 L150,560 Z" fill="#a38f74"/>`;
  const chorro = `<path d="M150,470 Q158,500 156,528" stroke="#2f6f8a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M146,470 Q153,500 151,528" stroke="#cfe8f2" stroke-width="3" fill="none"/>`;
  const pila = `<path d="M96,540 L214,540 L204,586 L106,586 Z" fill="#cdb48a"/><ellipse cx="155" cy="540" rx="59" ry="10" fill="#8fc1d6"/><ellipse cx="155" cy="538" rx="46" ry="6" fill="#cfe8f2"/>`;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 24, p.astro)}${lomaLuz(420, 34, 0.012, 1, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(498, '#c8a272')}${roca}${palma(330, 520, 90)}${arbol(38, 532, 30, '#6b7d47', '#5b4130')}`)}
    ${capa(3, `${suelo(584, '#b88f62')}${chorro}${pila}${ent(0.4, persona({ x: 268, y: 612, s: 1.75, ropa: '#8a6a8a', manto: '#c9b9a0', piel: PIEL[3], tocado: 'velo', tela: '#e6dccb', postura: 'rodillas', brazos: 'baja', voltea: true }))}${ent(0.7, persona({ x: 52, y: 612, s: 1.2, ropa: '#b4533f', piel: PIEL[1], tocado: 'pelo-largo', pelo: '#2a1d15', postura: 'rodillas', brazos: 'baja' }))}`)}`;
}

/** De Jerusalén salen aguas vivas hacia los dos lados, una mitad y la otra mitad (Zac 14:8-9). */
function aguasVivas() {
  const p = PALETAS.alba;
  const ciudad = `<path d="M-60,500 Q40,440 150,420 L210,420 Q320,440 420,500 L420,720 L-60,720 Z" fill="#cdb48a"/>${casitas(118, 420, 5, '#e4cfa6', 14)}<rect x="146" y="372" width="68" height="50" fill="#e4cfa6"/><rect x="170" y="396" width="20" height="26" fill="#4a3426"/>`;
  const arroyoI = `<path d="M170,500 Q120,520 70,550 Q20,580 -40,600" stroke="#4f93b5" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M138,506 q7,-5 14,0 M92,530 q7,-5 14,0 M108,540 q6,-4 12,0 M40,560 q7,-5 14,0 M58,572 q6,-4 12,0 M6,584 q7,-5 14,0" stroke="#e4f3f8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  const arroyoD = `<path d="M190,500 Q240,520 290,550 Q340,580 400,600" stroke="#4f93b5" stroke-width="28" fill="none" stroke-linecap="round"/><path d="M208,506 q7,-5 14,0 M254,530 q7,-5 14,0 M240,540 q6,-4 12,0 M306,560 q7,-5 14,0 M290,572 q6,-4 12,0 M340,584 q7,-5 14,0" stroke="#e4f3f8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${lomaLuz(420, 26, 0.012, 1, '#c79373', 1.2)}${bruma(446, 60, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${ciudad}${palma(30, 560, 90)}${palma(332, 570, 90)}`)}
    ${capa(3, `${arroyoI}${arroyoD}${ent(0.5, persona({ x: 76, y: 614, s: 1.4, ropa: '#6f7f5a', piel: PIEL[1], tocado: 'turbante', tela: '#efe4cc', brazos: 'ofrece' }))}${ent(0.8, persona({ x: 296, y: 616, s: 1.4, ropa: '#b4533f', manto: '#e2c27a', piel: PIEL[3], tocado: 'velo', tela: '#f3e8d2', brazos: 'ofrece', voltea: true }))}`)}`;
}

export const ARTES_HAGEO_ZACARIAS = {
  'casa-techada': casaTechada, 'bolsa-rota': bolsaRota, 'monte-madera': monteMadera, 'obra-despierta': obraDespierta,
  'casa-poca-cosa': casaPocaCosa, 'animo-obra-luz': animoObraLuz, 'bendicion-huerto': bendicionHuerto, 'anillo-zorobabel': anilloZorobabel,
  'pueblo-vuelve': pueblaVuelve, 'cordel-jerusalen': cordelJerusalen, 'josue-ropa-limpia': josueRopaLimpia, 'candelero-olivos': candeleroOlivos,
  'plomada-zorobabel': plomadaZorobabel, 'calles-jugando': callesJugando, 'vecinos-puerta': vecinosPuerta, 'rey-humilde-asno': reyHumildeAsno,
  'manantial-abierto': manantialAbierto, 'aguas-vivas': aguasVivas,
};
