// Genera los SVG de Granma y el Abuelo (diseño propio) en assets/personajes/.
// Estados — Granma: contenta | hablando | carinosa | pensando | aplaudiendo
//          Abuelo: serio | hablando | sonrisa | asintiendo | aconsejando
// Cada SVG completo trae grupos separables: #cuerpo, #cabeza y dentro #cara > #ojos + #boca.
// Piezas sueltas: <q>-cabeza.svg (sin cara), <q>-cara-<estado>.svg (ojos+boca, mismo lienzo), <q>-cuerpo-<estado>.svg.
// Los estados «hablando» llevan dentro una animación CSS ligera (boca cerrada/abierta) que respeta prefers-reduced-motion.
import { writeFileSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESTADOS_GRANMA, CARAS, POSES, EXTRAS, cuerpoBase, cabeza as granmaCabeza, lentes as granmaLentes } from '../js/granma.js';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'personajes');
mkdirSync(OUT, { recursive: true });
for (const f of readdirSync(OUT)) if (f.endsWith('.svg')) unlinkSync(join(OUT, f));

const C = { terracota:'#C8553D', olla:'#F2A93B', crema:'#FFF1DC', verde:'#2E8B83', cafe:'#4A2E1B' };
const svg = (vb, body, titulo, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" role="img" aria-label="${titulo}"><title>${titulo}</title>${extra}${body}</svg>\n`;
const brazo = (d, col, w = 24) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mano = (x, y, col, r = 11) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/>`;
// Animación de hablar: dos bocas que se alternan. Dentro del propio SVG: no requiere JS ni audio.
const ESTILO_HABLA = `<style>.ma{animation:ma .46s steps(1,end) infinite}.mb{animation:mb .46s steps(1,end) infinite}@keyframes ma{0%{opacity:1}45%{opacity:0}100%{opacity:0}}@keyframes mb{0%{opacity:0}45%{opacity:1}100%{opacity:1}}@media (prefers-reduced-motion:reduce){.ma{animation:none;opacity:1}.mb{display:none}}</style>`;

/* ================= GRANMA ================= */
// El dibujo de Granma vive en js/granma.js (lo comparte con la Granma que cocina): aquí solo se arma cada estado.
const GRANMA_ESTADOS = Object.fromEntries(ESTADOS_GRANMA.map((e) => [e, { pose: e, ojos: CARAS[e].ojos, boca: CARAS[e].boca, extra: EXTRAS[e] || '', estilo: e === 'hablando' ? ESTILO_HABLA : '' }]));
const granmaCuerpo = (pose) => cuerpoBase() + POSES[pose]();

/* ================= ABUELO ================= */
const A = { piel:'#8E5A3C', pielSombra:'#774A31', blanco:'#F4F1EC', chaleco:'#5F7C8C', camisa:'#F3EAD8', sarape:C.terracota, baston:'#8B5A2B', paja:'#E3C07A', pajaSombra:'#C9A25C', banda:'#6B3F22' };
const baston = (x = 190) => `<path d="M${x} 314 L${x} 192 Q${x} 170 ${x - 14} 172" fill="none" stroke="${A.baston}" stroke-width="8" stroke-linecap="round"/>`;
// Mano abierta y bien definida: palma, cuatro dedos juntos y pulgar. Es un saludo o un «escucha»;
// nunca se dibuja un dedo solo (se puede malinterpretar). (x, y) = muñeca; la mano sube desde ahí.
const manoAbierta = (x, y, col, sombra) => `<g transform="translate(${x} ${y})"><rect x="-13" y="-24" width="26" height="27" rx="9" fill="${col}"/>${[[-13, 14], [-6.5, 18], [0, 17], [6.5, 13]].map(([fx, h]) => `<rect x="${fx}" y="${-22 - h}" width="6" height="${h + 6}" rx="3" fill="${col}"/>`).join('')}<rect x="-22" y="-20" width="7.5" height="17" rx="3.75" fill="${col}" transform="rotate(-30 -18 -8)"/><path d="M-6.8 -25 v-9 M-0.3 -25 v-10 M6.2 -25 v-8" stroke="${sombra}" stroke-width="1" stroke-linecap="round" opacity=".7"/></g>`;
const abueloCuerpo = (pose) => {
  const base = `
  <path d="M60 320 L68 176 Q120 154 172 176 L180 320 Z" fill="${A.chaleco}"/>
  <path d="M100 170 L120 218 L140 170 Z" fill="${A.camisa}"/>
  <line x1="120" y1="218" x2="120" y2="320" stroke="#47606E" stroke-width="3"/>
  ${[240,262,284].map(y=>`<circle cx="120" cy="${y}" r="3.4" fill="${C.cafe}"/>`).join('')}
  <path d="M70 176 Q120 154 170 176 L196 256 L162 266 L130 204 Q100 194 70 200 Z" fill="${A.sarape}"/>
  <path d="M76 200 Q100 194 130 208 L164 266" fill="none" stroke="${C.olla}" stroke-width="6"/>
  <path d="M72 188 Q112 180 134 196 L176 266" fill="none" stroke="${C.crema}" stroke-width="2.5" stroke-dasharray="5 6"/>`;
  const poses = {
    serio: brazo('M66 186 Q52 236 62 266', A.chaleco) + mano(62, 272, A.piel) + baston() + brazo('M174 188 Q192 218 190 194', A.chaleco, 22) + mano(190, 182, A.piel),
    hablando: brazo('M66 186 Q52 236 62 266', A.chaleco) + mano(62, 272, A.piel) + baston(46) + brazo('M174 188 Q204 204 200 172', A.chaleco, 22) + manoAbierta(200, 170, A.piel, A.pielSombra),
    sonrisa: brazo('M66 186 Q52 236 62 266', A.chaleco) + mano(62, 272, A.piel) + baston() + brazo('M174 188 Q192 218 190 194', A.chaleco, 22) + mano(190, 182, A.piel),
    asintiendo: baston(190) + brazo('M66 188 Q78 244 182 210', A.chaleco, 22) + mano(186, 206, A.piel, 12) + brazo('M174 188 Q196 214 190 188', A.chaleco, 22) + mano(190, 180, A.piel, 12),
    aconsejando: brazo('M66 186 Q52 236 62 266', A.chaleco) + mano(62, 272, A.piel) + baston(208) + `<g id="mano">` + brazo('M172 188 Q206 168 198 128', A.chaleco)
      + `` + manoAbierta(198, 126, A.piel, A.pielSombra) + `</g><path id="chispas" d="M214 84 l8 -8 M218 100 l12 0 M180 78 l-4 -10" stroke="${C.olla}" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  };
  return base + poses[pose];
};
const aPunto = (cx, dx = 0, dy = 0) => `<circle cx="${cx + dx}" cy="${100 + dy}" r="4.6" fill="${C.cafe}"/><circle cx="${cx + dx + 1.5}" cy="${98.5 + dy}" r="1.4" fill="#fff"/>`;
const aCerrado = (cx) => `<path d="M${cx - 9} 101 Q${cx} 94 ${cx + 9} 101" fill="none" stroke="${C.cafe}" stroke-width="3.4" stroke-linecap="round"/>`;
const aCejas = (dyL = 0, dyR = 0) => `<path d="M86 ${88 + dyL} Q100 ${82 + dyL} 114 ${88 + dyL}" fill="none" stroke="${A.blanco}" stroke-width="10" stroke-linecap="round"/><path d="M126 ${88 + dyR} Q140 ${82 + dyR} 154 ${88 + dyR}" fill="none" stroke="${A.blanco}" stroke-width="10" stroke-linecap="round"/>`;
const aBocaSeria = `<path d="M109 139 H131" stroke="#3D2412" stroke-width="3.6" stroke-linecap="round"/>`;
const aBocaAbierta = `<ellipse cx="120" cy="141" rx="8" ry="5.5" fill="#3D1F10"/>`;
const par = (cerrada, abierta) => `<g class="ma">${cerrada}</g><g class="mb" opacity="0">${abierta}</g>`;
const ABUELO_ESTADOS = {
  serio: { pose: 'serio', ojos: aPunto(100) + aPunto(140) + aCejas(), boca: par(aBocaSeria, aBocaAbierta) },
  hablando: { pose: 'hablando', ojos: aPunto(100) + aPunto(140) + aCejas(-2, -2), boca: par(aBocaSeria, aBocaAbierta), estilo: ESTILO_HABLA },
  sonrisa: { pose: 'sonrisa', ojos: aCerrado(100) + aCerrado(140) + aCejas(-1, -1) + `<path d="M84 110 l-5 -3 M156 110 l5 -3" stroke="${A.pielSombra}" stroke-width="2.4" stroke-linecap="round"/>`, boca: par(`<path d="M107 138 Q120 146 133 138" fill="none" stroke="#3D2412" stroke-width="3.6" stroke-linecap="round"/>`, aBocaAbierta) },
  asintiendo: { pose: 'asintiendo', ojos: aCerrado(100) + aCerrado(140) + aCejas(), boca: par(aBocaSeria, aBocaAbierta) },
  aconsejando: { pose: 'aconsejando', ojos: aPunto(104, 2, -2) + aPunto(144, 2, -2) + aCejas(-3, 0), boca: par(`<path d="M109 139 Q120 141 131 138" fill="none" stroke="#3D2412" stroke-width="3.6" stroke-linecap="round"/>`, aBocaAbierta) },
};
const abueloCabeza = () => `
  <rect x="104" y="142" width="32" height="28" rx="9" fill="${A.pielSombra}"/>
  <circle cx="72" cy="106" r="10" fill="${A.piel}"/><circle cx="168" cy="106" r="10" fill="${A.piel}"/>
  <ellipse cx="120" cy="104" rx="49" ry="52" fill="${A.piel}"/>
  <path d="M84 108 q-3 4 -1 8 M156 108 q3 4 1 8" fill="none" stroke="${A.pielSombra}" stroke-width="2" stroke-linecap="round"/>
  <path d="M120 100 Q111 117 122 119" fill="none" stroke="${A.pielSombra}" stroke-width="3" stroke-linecap="round"/>`;
const abueloAdelante = `
  <path d="M90 124 Q106 112 120 121 Q134 112 150 124 Q138 138 120 131 Q102 138 90 124 Z" fill="${A.blanco}" stroke="#D8D3CB" stroke-width="1.5"/>
  <g id="sombrero"><ellipse cx="120" cy="66" rx="90" ry="15" fill="${A.paja}" stroke="${A.pajaSombra}" stroke-width="2.5"/>
  <path d="M80 66 Q80 16 120 16 Q160 16 160 66 Z" fill="${A.paja}" stroke="${A.pajaSombra}" stroke-width="2.5"/>
  <path d="M80 66 Q120 74 160 66 L160 50 Q120 58 80 50 Z" fill="${A.banda}"/>
  <path d="M92 28 Q120 22 148 28 M88 40 Q120 34 152 40" fill="none" stroke="${A.pajaSombra}" stroke-width="2" stroke-linecap="round"/>
  <path d="M38 66 Q120 86 202 66" fill="none" stroke="${A.pajaSombra}" stroke-width="2" opacity=".7"/></g>`;

const PERSONAJES = {
  granma: { nombre: 'Granma', estados: GRANMA_ESTADOS, cuerpo: granmaCuerpo, cabeza: granmaCabeza, delante: '', lentes: granmaLentes, vbCabeza: '40 0 160 176' },
  abuelo: { nombre: 'El Abuelo', estados: ABUELO_ESTADOS, cuerpo: abueloCuerpo, cabeza: abueloCabeza, delante: abueloAdelante, lentes: '', vbCabeza: '30 0 180 176' },
};
for (const [id, p] of Object.entries(PERSONAJES)) {
  // cabeza sin cara (para componer con cualquier -cara-<estado>)
  writeFileSync(join(OUT, `${id}-cabeza.svg`), svg('0 0 240 320', `<g id="cabeza">${p.cabeza()}${p.delante}</g>`, `${p.nombre}, cabeza sin cara`));
  for (const [estado, e] of Object.entries(p.estados)) {
    const cara = `<g id="cara"><g id="ojos">${e.ojos}</g><g id="boca">${e.boca}</g>${p.lentes}</g>`;
    const completo = `<g id="respira"><g id="cuerpo">${p.cuerpo(e.pose)}</g><g id="cabeza">${p.cabeza()}${cara}${p.delante}</g></g>${e.extra || ''}`;
    writeFileSync(join(OUT, `${id}-${estado}.svg`), svg('0 0 240 320', completo, `${p.nombre}, ${estado}`, (e.estilo || '')));
    writeFileSync(join(OUT, `${id}-cara-${estado}.svg`), svg('0 0 240 320', cara, `${p.nombre}, cara ${estado}`, (e.estilo || '')));
    writeFileSync(join(OUT, `${id}-cuerpo-${estado}.svg`), svg('0 140 240 180', `<g id="cuerpo">${p.cuerpo(e.pose)}</g>`, `${p.nombre}, cuerpo ${estado}`));
  }
}
console.log('personajes listos en', OUT);
