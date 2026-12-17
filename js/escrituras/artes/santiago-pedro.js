// Dibujos de Santiago y 1 Pedro para los videos «Antes de leer» (dic 2026): cada uno muestra una imagen que usa la propia carta
// o lo que el texto cuenta de quien escribe y de quienes la reciben. Qué muestra cada uno y a qué pasajes corresponde:
// scripts/datos/escrituras/artes/santiago-pedro.json
import { PALETAS, PIEL, capa, ent, cielo, halo, astro, rayo, suelo, tono, persona, rollo, bruma, lomaLuz, agua, arbol, espigas } from '../trazos.js';

/** Casita lejana: muro y techo plano. */
function casita(x, y, w, c = '#e6d2ac') {
  return `<rect x="${x}" y="${y - w * 0.6}" width="${w}" height="${w * 0.6}" fill="${c}"/><rect x="${x - 1}" y="${y - w * 0.66}" width="${w + 2}" height="${w * 0.1}" fill="${tono(c, 0.8)}"/>`;
}

/** Mesa baja de madera: tablero y patas. */
function mesaBaja(x, y, w, color = '#a9794f') {
  return `<rect x="${x}" y="${y}" width="${w}" height="10" fill="${color}"/><rect x="${x}" y="${y}" width="${w}" height="3" fill="${tono(color, 1.2)}"/><rect x="${x + 8}" y="${y + 10}" width="7" height="24" fill="${tono(color, 0.8)}"/><rect x="${x + w - 15}" y="${y + 10}" width="7" height="24" fill="${tono(color, 0.8)}"/>`;
}

/** Rayas de lluvia que caen en diagonal. */
function lluvia(x0, x1, y0, y1, paso, color = '#e9f2f7') {
  let s = '';
  for (let x = x0, i = 0; x < x1; x += paso, i++) for (let y = y0 + (i % 3) * 16; y < y1; y += 52) s += `<path d="M${x},${y} l-6,22" stroke="${color}" stroke-width="2" stroke-linecap="round" opacity=".7"/>`;
  return s;
}

/** Muro claro de casa con puerta de arco. */
function muroCasa(x, y, w, h, color = '#e8d6b0', luz = false) {
  const cx = x + w * 0.5;
  const puerta = `<path d="M${cx - 30},${y + h} L${cx - 30},${y + h - 90} Q${cx},${y + h - 130} ${cx + 30},${y + h - 90} L${cx + 30},${y + h} Z" fill="#6b4a33"/>`;
  const dentro = luz ? `<path d="M${cx - 21},${y + h} L${cx - 21},${y + h - 88} Q${cx},${y + h - 114} ${cx + 21},${y + h - 88} L${cx + 21},${y + h} Z" fill="#ffd58a"/>${halo(cx, y + h - 40, 80, '#ffe3a0', 0.4)}` : '';
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/><rect x="${x}" y="${y}" width="${w}" height="12" fill="${tono(color, 0.88)}"/>${puerta}${dentro}`;
}

// ------------------------------------------------------------------ SANTIAGO

/** Jacobo escribe su carta sentado ante una mesa baja; a lo lejos, las doce casitas de las doce tribus, esparcidas (Stg 1:1). */
function jacoboEscribe() {
  const p = PALETAS.dia;
  const lejos = [[20, 396], [74, 410], [128, 394], [196, 408], [252, 396], [308, 410], [40, 440], [112, 452], [176, 444], [238, 454], [292, 442], [336, 452]];
  return `${cielo(p)}${capa(1, `${astro(300, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 3, '#d6b285', 1.15)}${lejos.map(([x, y], i) => casita(x, y, 26, i % 2 ? '#a9794f' : '#b88a60')).join('')}${bruma(466, 60, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 112, y: 612, s: 2.0, ropa: '#3f5e78', manto: '#d9c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe' }))}${mesaBaja(158, 586, 170)}${rollo(240, 582, 100)}`)}`;
}

/** Quien duda es como la onda del mar movida por el viento: una ola grande y rayas de viento (Stg 1:6). */
function ondaViento() {
  const p = { cielo: ['#9fb6c4', '#e6e0cb'], lejos: '#b6c9cf', medio: '#8fb0bf', cerca: '#5c8aa0', astro: '#fff8e4' };
  const viento = [[30, 250, 150], [150, 300, 150], [60, 350, 120], [200, 395, 120]].map(([x, y, l]) => `<path d="M${x},${y} Q${x + l * 0.4},${y - 14} ${x + l * 0.7},${y} T${x + l},${y - 4}" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>`).join('');
  return `${cielo(p)}${capa(1, `${viento}${bruma(440, 70, '#eef2ef', 0.55)}`)}
    ${capa(2, `${agua(440, '#7ba6b8', 300)}<path d="M-60,470 Q40,452 120,470 T300,466 T420,470 L420,720 L-60,720 Z" fill="#6c9bb0"/>`)}
    ${capa(3, `<path d="M-60,640 L-60,560 C0,520 40,420 130,410 C195,404 238,436 240,476 C226,458 202,454 184,466 C216,484 232,524 290,544 C330,556 380,546 420,536 L420,640 Z" fill="#4f8aa3"/><path d="M-20,590 C30,540 70,470 140,452 C190,444 214,462 222,488" stroke="#a6cfe0" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M130,410 C195,404 238,436 240,476 C226,458 202,454 184,466" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".9"/><path d="M60,600 Q120,560 200,590 M230,610 Q290,580 360,604" stroke="#a6cfe0" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/>`)}`;
}

/** Espejo de bronce de mano sobre su pie y, al lado, un hombre que se va caminando: se mira y se olvida de cómo era (Stg 1:23-24). */
function espejoSeOlvida() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(290, 250, 22, p.astro)}${lomaLuz(430, 26, 0.012, 2, '#d6b285', 1.15)}${bruma(446, 80, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${muroCasa(-20, 360, 400, 150, '#e6d2ac')}`)}
    ${capa(3, `${suelo(572, '#b08758')}<rect x="52" y="548" width="92" height="12" fill="#a9794f"/><rect x="60" y="560" width="8" height="40" fill="#8a5d3b"/><rect x="128" y="560" width="8" height="40" fill="#8a5d3b"/><rect x="94" y="498" width="8" height="50" fill="#8a6a2e"/>${ent(0.3, `<ellipse cx="98" cy="440" rx="50" ry="58" fill="#8a6a2e"/><ellipse cx="98" cy="440" rx="43" ry="51" fill="#e3c77a"/><ellipse cx="98" cy="440" rx="43" ry="51" fill="#f6e8b4" opacity=".6"/><path d="M70,420 Q84,402 106,404" stroke="#ffffff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`)}<g class="marcha" style="--dx:14px">${persona({ x: 268, y: 606, s: 2.0, ropa: '#a5503a', piel: PIEL[3], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo', voltea: true })}</g>`)}`;
}

/** Un hombre con anillo de oro y ropa fina, sentado en el buen lugar; el pobre, de pie al lado (Stg 2:2-3). */
function buenLugarPie() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 20, p.astro)}${lomaLuz(430, 22, 0.012, 1, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${muroCasa(-20, 340, 400, 170, '#dcc49c')}`)}
    ${capa(3, `${suelo(572, '#b08758')}<rect x="30" y="556" width="130" height="14" fill="#a5503a"/><rect x="30" y="570" width="130" height="30" fill="#8a5d3b"/><rect x="30" y="498" width="14" height="60" fill="#8a5d3b"/>${ent(0.3, persona({ x: 96, y: 580, s: 2.0, ropa: '#6a2f55', manto: '#e2b33f', piel: PIEL[3], tocado: 'turbante', tela: '#f1e3c4', barba: '#2a1c12', postura: 'sentado', brazos: 'ofrece' }))}${ent(0.5, `<circle cx="144" cy="528" r="8" fill="none" stroke="#f0c43a" stroke-width="3.6"/><circle cx="148" cy="522" r="2.4" fill="#fff3b0"/>`)}${ent(0.6, persona({ x: 270, y: 610, s: 2.0, ropa: '#a89572', piel: PIEL[4], tocado: 'pelo', pelo: '#2a1d15', brazos: 'baja', inclina: 3 }))}`)}`;
}

/** Quien tiene necesidad se queda sin lo necesario mientras otro le dice «id en paz»: señala el camino y el plato queda vacío (Stg 2:15-16). */
function idEnPaz() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(250, 270, 22, p.astro)}${lomaLuz(440, 24, 0.012, 2, '#b98370', 1.2)}${bruma(456, 70, '#f0c19a', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}<path d="M250,520 Q300,500 420,500 L420,516 Q300,520 260,536 Z" fill="#d9bd92"/>`)}
    ${capa(3, `${suelo(580, '#b08758')}${ent(0.3, persona({ x: 100, y: 612, s: 1.8, ropa: '#3f5e78', manto: '#d9c9a8', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'senala' }))}${ent(0.5, persona({ x: 240, y: 612, s: 1.6, ropa: '#b4a483', piel: PIEL[2], tocado: 'pelo', pelo: '#2a1d15', brazos: 'baja', inclina: 5 }))}${ent(0.7, `<ellipse cx="316" cy="604" rx="24" ry="8" fill="#8f6a46"/><ellipse cx="316" cy="601" rx="19" ry="5" fill="#5b4130"/>`)}`)}`;
}

/** Un freno pequeño guía al caballo y un timón pequeño guía la nave grande, aunque la lleven vientos fuertes (Stg 3:3-4). */
function timonFreno() {
  const p = { cielo: ['#a7bfcb', '#ece3cc'], lejos: '#b6c9cf', medio: '#8fb0bf', cerca: '#5c8aa0', astro: '#fff8e4' };
  const nave = `<path d="M262,372 L262,268 M268,366 L268,276" stroke="#6a4a2c" stroke-width="4"/><path d="M270,274 Q326,304 312,364 L270,364 Z" fill="#f3ead4"/><path d="M270,274 Q326,304 312,364" stroke="#c9bb99" stroke-width="2" fill="none"/><path d="M214,370 L350,370 Q342,396 322,404 L240,404 Q222,396 214,370 Z" fill="#8a5d3b"/><path d="M214,370 L350,370" stroke="#6a4a2c" stroke-width="5"/><path d="M340,380 L356,384 L354,420 L344,420 Z" fill="#e2b33f"/>`;
  const viento = [[20, 270, 110], [40, 330, 100], [210, 232, 100]].map(([x, y, l]) => `<path d="M${x},${y} Q${x + l * 0.4},${y - 12} ${x + l * 0.7},${y} T${x + l},${y - 4}" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".75"/>`).join('');
  const caballo = `<path d="M96,490 Q98,470 120,462 L172,442 Q198,432 214,438 L224,418 L238,446 Q262,474 266,524 L270,612 L172,612 Q178,562 160,544 Q140,534 120,524 Q98,520 96,490 Z" fill="#c9935a"/><path d="M214,438 L224,418 L238,446 Q262,474 266,524 L270,612 L248,612 Q250,520 214,438 Z" fill="#5b3a28"/><circle cx="160" cy="470" r="4.4" fill="#2a1d15"/><ellipse cx="108" cy="494" rx="4" ry="5" fill="#8a5a3c"/><path d="M98,512 Q112,520 124,512" stroke="#3a2a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M124,452 Q152,476 168,520" stroke="#3a2a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M100,512 L132,506" stroke="#9aa0a6" stroke-width="4" stroke-linecap="round"/><circle cx="134" cy="506" r="5" fill="none" stroke="#9aa0a6" stroke-width="3"/><path d="M134,512 Q160,566 138,606" stroke="#3a2a1a" stroke-width="3.6" fill="none" stroke-linecap="round"/>`;
  return `${cielo(p)}${capa(1, `${viento}${bruma(400, 60, '#eef2ef', 0.5)}`)}
    ${capa(2, `${agua(384, '#7ba6b8', 300)}${nave}`)}
    ${capa(3, `<rect x="-60" y="566" width="480" height="160" fill="#a98a5c"/><rect x="-60" y="566" width="480" height="6" fill="#c3a678"/>${ent(0.3, caballo)}`)}`;
}

/** Una fuente que da un solo chorro de agua clara, una higuera con higos y un olivo con aceitunas, cada uno con lo suyo (Stg 3:11-12). */
function fuenteHiguera() {
  const p = PALETAS.dia;
  const higos = [[-22, -86], [14, -100], [30, -70], [-4, -64], [-34, -60]].map(([dx, dy]) => `<ellipse cx="${184 + dx * 1.1}" cy="${566 + dy * 1.1}" rx="7" ry="8" fill="#6b3f6e"/>`).join('');
  const aceitunas = [[-26, -70], [4, -96], [26, -66], [-6, -60], [34, -92]].map(([dx, dy]) => `<ellipse cx="${292 + dx * 1.1}" cy="${566 + dy * 1.1}" rx="5" ry="6.6" fill="#2f3a22"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(60, 240, 20, p.astro)}${lomaLuz(440, 26, 0.012, 4, '#d6b285', 1.15)}${bruma(456, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#b9a56a')}`)}
    ${capa(3, `${suelo(560, '#a08a58')}<path d="M20,560 L20,516 Q20,500 40,500 L100,500 Q120,500 120,516 L120,560 Z" fill="#b49a78"/><path d="M20,520 L120,520" stroke="#8a7456" stroke-width="3"/><path d="M70,500 L70,408" stroke="#25709a" stroke-width="9" stroke-linecap="round"/><path d="M70,408 Q96,420 100,500 M70,408 Q44,420 40,500" stroke="#25709a" stroke-width="4" fill="none" stroke-linecap="round"/><ellipse cx="70" cy="502" rx="38" ry="8" fill="#25709a"/>${arbol(184, 566, 58, '#4f7a3d', '#6b4a33')}${higos}${arbol(292, 566, 58, '#8aa27a', '#5b4a38')}${aceitunas}`)}`;
}

/** El labrador espera el fruto de la tierra mientras cae la lluvia sobre sus surcos con brotes (Stg 5:7). */
function labradorEspera() {
  const p = { cielo: ['#8fa3b0', '#d9d3b8'], lejos: '#a3a98a', medio: '#7f9a62', cerca: '#5b7a42', astro: '#fff8e4' };
  const nubes = `<ellipse cx="90" cy="200" rx="90" ry="30" fill="#b9c4cc"/><ellipse cx="180" cy="190" rx="100" ry="36" fill="#c7d0d6"/><ellipse cx="290" cy="204" rx="90" ry="30" fill="#b9c4cc"/>`;
  const surcos = [0, 1, 2, 3].map((i) => `<path d="M-60,${520 + i * 22} Q150,${500 + i * 22} 420,${516 + i * 22}" stroke="#7a5a3a" stroke-width="5" fill="none"/>`).join('');
  return `${cielo(p)}${capa(1, `${nubes}${lomaLuz(440, 24, 0.012, 5, '#a3a98a', 1.12)}${bruma(456, 70, '#dfe4d2', 0.5)}`)}
    ${capa(2, `${suelo(490, '#8a6a46')}${surcos}${espigas(10, 350, 530, 22, 7, '#7da35a')}${espigas(10, 350, 554, 26, 9, '#8ab463')}`)}
    ${capa(3, `${ent(0.3, persona({ x: 96, y: 612, s: 2.0, ropa: '#8a6a3e', manto: '#d9c9a8', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4', barba: '#2a1c12', brazos: 'abajo' }))}${lluvia(10, 360, 230, 640, 34)}`)}`;
}

/** Elías de rodillas, orando; baja la lluvia y la tierra da su fruto (Stg 5:17-18). */
function eliasOraLluvia() {
  const p = { cielo: ['#8fa3b0', '#d9d3b8'], lejos: '#a3a98a', medio: '#7f9a62', cerca: '#5b7a42', astro: '#fff8e4' };
  const nubes = `<ellipse cx="90" cy="200" rx="90" ry="30" fill="#b9c4cc"/><ellipse cx="190" cy="190" rx="100" ry="36" fill="#c7d0d6"/><ellipse cx="290" cy="204" rx="90" ry="30" fill="#b9c4cc"/>`;
  const frutos = [[-24, -76], [8, -98], [30, -64], [-6, -58]].map(([dx, dy]) => `<circle cx="${286 + dx}" cy="${560 + dy}" r="6" fill="#c0392b"/>`).join('');
  return `${cielo(p)}${capa(1, `${nubes}${lomaLuz(440, 26, 0.012, 2, '#a3a98a', 1.12)}${bruma(456, 70, '#dfe4d2', 0.5)}`)}
    ${capa(2, `${suelo(500, '#8aa05a')}`)}
    ${capa(3, `${suelo(570, '#6f8f4a')}${arbol(286, 566, 48, '#4f7a3d', '#6b4a33')}${frutos}${ent(0.3, persona({ x: 120, y: 610, s: 2.0, ropa: '#dcc69f', manto: '#6b4a33', piel: PIEL[2], tocado: 'turbante', tela: '#d9c9a8', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora' }))}${lluvia(10, 360, 230, 640, 32)}`)}`;
}

// ------------------------------------------------------------------ 1 PEDRO

/** Los extranjeros esparcidos: pequeños grupos de viajeros, lejos unos de otros, en lomas distintas (1 P 1:1; 2:11). */
function extranjerosEsparcidos() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(250, 250, 22, p.astro)}${lomaLuz(400, 30, 0.01, 1, '#c79373', 1.15)}${persona({ x: 60, y: 408, s: 0.5, ropa: '#3f5e78', piel: PIEL[2], tocado: 'turbante', tela: '#e2d2b4' })}${persona({ x: 76, y: 410, s: 0.5, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0' })}${persona({ x: 310, y: 396, s: 0.5, ropa: '#5f7a4a', piel: PIEL[0], tocado: 'turbante', tela: '#e6d8bd' })}${bruma(430, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${lomaLuz(500, 26, 0.013, 3, '#a46d51', 1.15)}${persona({ x: 250, y: 512, s: 0.95, ropa: '#6f4a7a', piel: PIEL[4], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo', voltea: true })}${persona({ x: 272, y: 514, s: 0.95, ropa: '#b4a483', piel: PIEL[1], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', voltea: true })}`)}
    ${capa(3, `${suelo(580, '#8a5a3c')}<g class="marcha" style="--dx:12px">${persona({ x: 100, y: 612, s: 1.6, ropa: '#3f5e78', manto: '#d9c9a8', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'carga', objeto: 'baston' })}${persona({ x: 160, y: 614, s: 1.4, ropa: '#a5503a', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'abajo' })}</g>`)}`;
}

/** La hierba se seca y la flor se cae, pero el rollo de la palabra del Señor queda iluminado en una piedra (1 P 1:24-25). */
function hierbaFlor() {
  const p = PALETAS.dia;
  const hierba = Array.from({ length: 22 }, (_, i) => { const x = 14 + i * 16, h = 40 + ((i * 7) % 5) * 9, dx = ((i % 3) - 1) * 12; return `<path d="M${x},590 Q${x + dx * 0.4},${590 - h * 0.6} ${x + dx},${590 - h}" stroke="${i % 2 ? '#b99a4a' : '#9a7f3a'}" stroke-width="3" fill="none" stroke-linecap="round"/>`; }).join('');
  const petalos = [[60, 596, 20], [100, 604, -30], [40, 608, 50], [128, 598, 10]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="4.4" fill="#d27a8a" transform="rotate(${r} ${x} ${y})"/>`).join('');
  return `${cielo(p)}${capa(1, `${astro(70, 240, 22, p.astro)}${lomaLuz(430, 26, 0.012, 6, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${hierba}<path d="M70,590 Q76,540 96,508" stroke="#7a8a4a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="98" cy="512" r="8" fill="#d27a8a"/><path d="M92,508 Q84,520 92,530 M104,508 Q114,520 106,530" stroke="#b86272" stroke-width="3" fill="none"/>${petalos}<path d="M214,596 L214,556 Q214,544 230,544 L330,544 Q346,544 346,556 L346,596 Z" fill="#b49a78"/><path d="M214,558 L346,558" stroke="#8a7456" stroke-width="3"/>${halo(280, 500, 120, '#fff1c4', 0.55)}${ent(0.3, rollo(280, 520, 92))}`)}`;
}

/** Quien pregunta por la esperanza y quien responde con mansedumbre, frente a frente a la puerta de una casa (1 P 3:15). */
function razonEsperanza() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 20, p.astro)}${lomaLuz(430, 22, 0.012, 1, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${muroCasa(-20, 340, 400, 170, '#e2cca4', true)}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 110, y: 610, s: 1.8, ropa: '#6a7a4a', piel: PIEL[4], tocado: 'turbante', tela: '#e2d2b4', brazos: 'abajo', inclina: 5 }))}${ent(0.5, persona({ x: 252, y: 610, s: 1.8, ropa: '#a5503a', manto: '#e8d6b0', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', voltea: true }))}`)}`;
}

/** Hospedarse unos a otros: la dueña de la casa recibe en la puerta abierta y encendida a quien llega con su bastón (1 P 4:9-10). */
function hospedajeDones() {
  const p = PALETAS.tarde;
  return `${cielo(p)}${capa(1, `${astro(60, 270, 22, p.astro)}${lomaLuz(430, 26, 0.012, 3, '#b98370', 1.2)}${bruma(446, 70, '#f0c19a', 0.5)}`)}
    ${capa(2, `${suelo(500, '#b99366')}${muroCasa(40, 340, 320, 170, '#d8bf98', true)}`)}
    ${capa(3, `${suelo(572, '#a07a52')}${ent(0.3, persona({ x: 150, y: 610, s: 1.8, ropa: '#a5503a', manto: '#e8d6b0', piel: PIEL[3], tocado: 'velo', tela: '#e8d6b0', brazos: 'ofrece', objeto: 'pan' }))}<g class="marcha" style="--dx:-12px">${persona({ x: 290, y: 612, s: 1.7, ropa: '#3f5e78', manto: '#d9c9a8', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', brazos: 'abajo', objeto: 'baston', voltea: true })}</g>`)}`;
}

/** Humillado bajo la mano de Dios: un hombre de rodillas ora y la luz baja sobre él (1 P 5:6-7). */
function ansiedadDescansa() {
  const p = PALETAS.alba;
  return `${cielo(p)}${capa(1, `${astro(260, 250, 22, p.astro)}${rayo(230, -40, 150, 560, 60, 170, '#fff5d6', 0.5)}${lomaLuz(430, 28, 0.011, 2, '#c79373', 1.15)}${bruma(446, 70, '#f6d9b0', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c69a70')}`)}
    ${capa(3, `${suelo(574, '#b08758')}${ent(0.3, persona({ x: 168, y: 610, s: 2.0, ropa: '#3f5e78', manto: '#d9c9a8', piel: PIEL[2], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'rodillas', brazos: 'ora', inclina: 6, luz: true }))}`)}`;
}

/** Pedro escribe por medio de Silvano, sentado ante su mesa baja con el rollo; Marcos, el hijo de Pedro, está con ellos (1 P 5:12-13). */
function silvanoSaluda() {
  const p = PALETAS.dia;
  return `${cielo(p)}${capa(1, `${astro(300, 240, 20, p.astro)}${lomaLuz(430, 22, 0.012, 3, '#d6b285', 1.15)}${bruma(446, 70, '#f3e3bf', 0.5)}`)}
    ${capa(2, `${suelo(500, '#c8a272')}${muroCasa(-20, 340, 400, 170, '#e6d2ac')}`)}
    ${capa(3, `${suelo(572, '#b08758')}${ent(0.3, persona({ x: 100, y: 612, s: 1.6, ropa: '#6a7a4a', piel: PIEL[1], tocado: 'turbante', tela: '#e6d8bd', barba: '#2a1c12', postura: 'sentado', brazos: 'escribe' }))}${mesaBaja(140, 590, 130)}${rollo(205, 586, 80)}${ent(0.5, persona({ x: 268, y: 612, s: 1.6, ropa: '#a5503a', manto: '#d9c9a8', piel: PIEL[3], tocado: 'turbante', tela: '#f1ead6', barba: '#2a1c12', brazos: 'abajo', voltea: true }))}${ent(0.7, persona({ x: 322, y: 612, s: 1.5, ropa: '#3f5e78', piel: PIEL[5], tocado: 'pelo', pelo: '#2a1d15', brazos: 'abajo', voltea: true }))}`)}`;
}

export const ARTES_SANTIAGO_PEDRO = {
  'jacobo-escribe': jacoboEscribe,
  'onda-viento': ondaViento,
  'espejo-se-olvida': espejoSeOlvida,
  'buen-lugar-pie': buenLugarPie,
  'id-en-paz': idEnPaz,
  'timon-freno': timonFreno,
  'fuente-higuera': fuenteHiguera,
  'labrador-espera': labradorEspera,
  'elias-ora-lluvia': eliasOraLluvia,
  'extranjeros-esparcidos': extranjerosEsparcidos,
  'hierba-flor': hierbaFlor,
  'razon-esperanza': razonEsperanza,
  'hospedaje-dones': hospedajeDones,
  'ansiedad-descansa': ansiedadDescansa,
  'silvano-saluda': silvanoSaluda,
};
