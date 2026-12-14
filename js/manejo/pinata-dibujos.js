// Los dibujos de «¡Dale a la piñata!» (SPEC-manejo-pinata): las tres piñatas, los ocho dulces, la niña con su palo y los pedacitos de papel.
// Son dibujos propios hechos con formas de color (sin letras, sin fotos y sin copiar las piñatas, personajes ni cartas de ningún otro juego).
// Las piñatas van en un <svg viewBox="0 0 100 100"> con la argolla de la cuerda arriba, en el centro; los dulces, en uno de 0 0 48 48.
// Los colores de cada piñata salen de `--c1`, `--c2` y `--c3` (los pone la hoja de estilos), y las grietas se prenden con `data-grieta`.
import { DIBUJOS } from './marchante-dibujos.js';

const OSC = '#3b2a38'; // el contorno de todos los dibujos
/** Una estrella de `n` puntas: sus vértices (los pares son las puntas, los nones los huecos). */
function vertices(cx, cy, R, r, n) {
  const v = [];
  for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; v.push([+(cx + d * Math.cos(a)).toFixed(1), +(cy + d * Math.sin(a)).toFixed(1)]); }
  return v;
}
const GRIETAS = `<g class="mj-pin-g1"><path d="M50 40l-6 11 8 7-5 13" fill="none" stroke="${OSC}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></g>
  <g class="mj-pin-g2"><path d="M58 46l9 7-6 8 7 9M44 58l-9 3 3 8" fill="none" stroke="${OSC}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const ARGOLLA = (hasta) => `<circle cx="50" cy="5" r="3.6" fill="none" stroke="${OSC}" stroke-width="1.8"/><path d="M50 8.600V${hasta}" stroke="#6b4a2e" stroke-width="2.200" stroke-linecap="round"/>`;

function estrella() {
  const v = vertices(50, 56, 46, 22, 7), cols = ['#e8505b', '#f2b134', '#3aa6a0'];
  let rayos = '';
  for (let j = 0; j < v.length; j += 2) { const a = v[(j + v.length - 1) % v.length], t = v[j], b = v[(j + 1) % v.length]; rayos += `<path d="M50 56L${a[0]} ${a[1]}L${t[0]} ${t[1]}L${b[0]} ${b[1]}z" fill="${cols[(j / 2) % 3]}"/>`; }
  const borde = 'M' + v.map((p) => p.join(' ')).join('L') + 'z';
  return `${ARGOLLA(11)}${rayos}<path d="${borde}" fill="none" stroke="${OSC}" stroke-width="2.400" stroke-linejoin="round"/>
    <path d="${borde}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.400" stroke-dasharray="2 3.200" stroke-linejoin="round"/>
    <circle cx="50" cy="56" r="7" fill="#fff8e6" stroke="${OSC}" stroke-width="1.800"/><circle cx="50" cy="56" r="3" fill="#e8505b"/>${GRIETAS}`;
}
const BURRITO = `${ARGOLLA(41)}
  <path d="M19 56l-11-7 2 16z" fill="var(--c2)" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"/>
  <g fill="var(--c3)" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"><rect x="24" y="74" width="8" height="19" rx="2.500"/><rect x="36" y="76" width="8" height="17" rx="2.500"/><rect x="58" y="76" width="8" height="17" rx="2.500"/><rect x="70" y="74" width="8" height="19" rx="2.500"/></g>
  <clipPath id="mj-pin-cb"><ellipse cx="50" cy="62" rx="32" ry="20"/></clipPath>
  <ellipse cx="50" cy="62" rx="32" ry="20" fill="var(--c1)"/>
  <g clip-path="url(#mj-pin-cb)" fill="none" stroke-width="6" stroke-linecap="round"><path d="M14 54q36-12 72 0" stroke="var(--c2)"/><path d="M12 65q38-10 76 0" stroke="var(--c3)"/><path d="M16 76q34-8 68 0" stroke="var(--c2)"/></g>
  <ellipse cx="50" cy="62" rx="32" ry="20" fill="none" stroke="${OSC}" stroke-width="2.400"/>
  <path d="M74 44l-3-18 12 11z" fill="var(--c2)" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"/><path d="M84 46l7-16 5 15z" fill="var(--c2)" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"/>
  <ellipse cx="84" cy="52" rx="13" ry="11.500" fill="var(--c1)" stroke="${OSC}" stroke-width="2.200"/><ellipse cx="91" cy="57" rx="7" ry="5.500" fill="#fff0cf" stroke="${OSC}" stroke-width="1.600"/>
  <circle cx="86" cy="48" r="2.500" fill="#fff" stroke="${OSC}" stroke-width="1.200"/><circle cx="86.600" cy="48" r="1.200" fill="#16121c"/><path d="M89 57h.1M93 57h.1" stroke="${OSC}" stroke-width="1.800" stroke-linecap="round"/>
  ${GRIETAS}`;
const OLLA = `${ARGOLLA(24)}
  <ellipse cx="9" cy="62" rx="5.500" ry="9" fill="var(--c2)" stroke="${OSC}" stroke-width="2"/><ellipse cx="91" cy="62" rx="5.500" ry="9" fill="var(--c2)" stroke="${OSC}" stroke-width="2"/>
  <clipPath id="mj-pin-co"><path d="M30 33h40c14 8 20 22 20 36 0 15-18 25-40 25S10 84 10 69c0-14 6-28 20-36z"/></clipPath>
  <path d="M30 33h40c14 8 20 22 20 36 0 15-18 25-40 25S10 84 10 69c0-14 6-28 20-36z" fill="var(--c1)"/>
  <g clip-path="url(#mj-pin-co)" fill="none" stroke-width="7" stroke-linecap="round"><path d="M6 52q44 14 88 0" stroke="var(--c3)"/><path d="M4 67q46 14 92 0" stroke="var(--c2)"/><path d="M8 82q42 12 84 0" stroke="var(--c3)"/></g>
  <path d="M30 33h40c14 8 20 22 20 36 0 15-18 25-40 25S10 84 10 69c0-14 6-28 20-36z" fill="none" stroke="${OSC}" stroke-width="2.400" stroke-linejoin="round"/>
  <rect x="34" y="24" width="32" height="10" rx="3.500" fill="var(--c2)" stroke="${OSC}" stroke-width="2.200"/>
  <path d="M36 28h28" stroke="#fff" stroke-opacity=".6" stroke-width="1.600" stroke-linecap="round"/>${GRIETAS}`;
/** Las piñatas, por id de ronda. */
export const PINATAS = { estrella: estrella(), burrito: BURRITO, olla: OLLA };
/** El dibujo de una piñata ya armado en su <svg>. `suf` hace únicos los recortes (id) cuando hay dos dibujos a la vez (el del cuento y el del patio). */
export const pinataSvg = (id, suf = 'a') => `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${(PINATAS[id] || '').replaceAll('mj-pin-cb', `mj-pin-cb-${suf}`).replaceAll('mj-pin-co', `mj-pin-co-${suf}`)}</svg>`;
/** Un dulce en su <svg>. */
export const dulceSvg = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${DULCES_SVG[id] || ''}</svg>`;
/** Los colores de cada una (`--c1`, `--c2`, `--c3`). La estrella lleva los suyos dentro del dibujo. */
export const COLORES_PINATA = { estrella: ['#e8505b', '#f2b134', '#3aa6a0'], burrito: ['#58bfd4', '#f4c542', '#e8505b'], olla: ['#e0813a', '#7b5fc4', '#6bbf59'] };

const brillo = (d, w = 2.4) => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="${w}" stroke-linecap="round"/>`;
/** Los ocho dulces (cada uno en un <svg viewBox="0 0 48 48">). La naranja es la del mercado. */
export const DULCES_SVG = {
  caramelo: `<path d="M3 14l11 6.500v7L3 34z" fill="#f6b6c8" stroke="#a63457" stroke-width="1.600" stroke-linejoin="round"/><path d="M45 14l-11 6.500v7L45 34z" fill="#f6b6c8" stroke="#a63457" stroke-width="1.600" stroke-linejoin="round"/>
    <ellipse cx="24" cy="24" rx="14" ry="11.500" fill="#e2557a" stroke="#a63457" stroke-width="1.600"/><path d="M17 16q5 8 0 16M24 13q5 11 0 22M31 16q5 8 0 16" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.200" stroke-linecap="round"/>`,
  paleta: `<path d="M24 30v15" stroke="${OSC}" stroke-width="5.500" stroke-linecap="round"/><path d="M24 30v15" stroke="#f3e6c8" stroke-width="2.800" stroke-linecap="round"/>
    <circle cx="24" cy="19" r="15" fill="#f2a63a" stroke="#b36b0f" stroke-width="1.600"/><circle cx="24" cy="19" r="10.500" fill="none" stroke="#e8505b" stroke-width="3"/><circle cx="24" cy="19" r="5" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2.600"/>${brillo('M13 14q2-5 7-6.500')}`,
  cacahuate: `<g transform="rotate(38 24 24)"><ellipse cx="24" cy="12.500" rx="9.500" ry="9.500" fill="#dcae62" stroke="#9a6b2a" stroke-width="1.600"/><ellipse cx="24" cy="33.500" rx="10.500" ry="11" fill="#dcae62" stroke="#9a6b2a" stroke-width="1.600"/><ellipse cx="24" cy="23" rx="7.200" ry="7" fill="#dcae62"/>
    <path d="M18 12h.1M26 9h.1M22 16h.1M19 31h.1M27 29h.1M24 36h.1M21 40h.1M30 35h.1M25 23h.1M21 22h.1" stroke="#a87832" stroke-width="2" stroke-linecap="round"/><path d="M17.500 7q6-4 11 0" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/></g>`,
  cana: `<g transform="rotate(-38 24 24)"><path d="M17 2l7 8 7-8-3 11h-8z" fill="#4f9a3a" stroke="#2f6f24" stroke-width="1.200" stroke-linejoin="round"/>
    <rect x="18" y="10" width="12" height="36" rx="3.500" fill="#c7d467" stroke="#6f7f22" stroke-width="1.600"/><path d="M18 20h12M18 31h12M18 41h12" stroke="#7d8a2c" stroke-width="2" stroke-linecap="round"/><path d="M21.500 13v5M21.500 23v6M21.500 34v5" stroke="#fff" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/></g>`,
  jicama: `<path d="M24 44c-3 0-5-1-6-3M24 44c1 1 3 2 5 1" fill="none" stroke="#9a7c3c" stroke-width="2" stroke-linecap="round"/><path d="M24 13c-12 0-20 7-20 17 0 8 8 13 20 13s20-5 20-13c0-10-8-17-20-17z" fill="#caa56a" stroke="#8a6a2c" stroke-width="1.600" stroke-linejoin="round"/>
    <path d="M24 14c-7 4-11 10-11 17M24 14c0 8 0 17 0 28M24 14c7 4 11 10 11 17" fill="none" stroke="#a98348" stroke-width="1.600" stroke-linecap="round"/>
    <path d="M27 22l14 6c-1 6-5 10-11 12z" fill="#fffbe8" stroke="#8a6a2c" stroke-width="1.400" stroke-linejoin="round"/><path d="M31 28l6 3M30 33l5 2" stroke="#e3d7ad" stroke-width="1.400" stroke-linecap="round"/>
    <path d="M24 13c-1-3 0-6 3-8" fill="none" stroke="#6b8f35" stroke-width="2.400" stroke-linecap="round"/><path d="M27 5c3-3 7-2 8 0-2 3-6 3-8 0z" fill="#6bbf59" stroke="#3f8f3a" stroke-width="1"/>`,
  tejocote: `<circle cx="24" cy="26" r="15" fill="#f0a62c" stroke="#a8670a" stroke-width="1.600"/>${brillo('M13 22q2-6 8-8')}
    <path d="M17 20h.1M31 22h.1M22 32h.1M30 31h.1M26 18h.1M15 29h.1M36 26h.1" stroke="#fde7a6" stroke-width="2.200" stroke-linecap="round"/>
    <path d="M24 38l-2.500 3.500M24 38l2.500 3.500M24 38v4" stroke="#7a4a10" stroke-width="2" stroke-linecap="round"/><path d="M24 11c0-3 1-5 3-7" fill="none" stroke="#6b4a1a" stroke-width="2.200" stroke-linecap="round"/><path d="M28 5c3-2 6-1 7 1-2 3-5 3-7 0z" fill="#6bbf59" stroke="#3f8f3a" stroke-width="1"/>`,
  naranja: DIBUJOS.naranja,
  chocolate: `<g transform="rotate(-10 24 24)"><rect x="7" y="11" width="34" height="26" rx="3" fill="#7a4426" stroke="#3d200f" stroke-width="1.600"/><path d="M18.500 11v26M30 11v26M7 24h34" stroke="#a8683c" stroke-width="1.600"/>
    <path d="M7 11h14l-14 12z" fill="#d7dde6" stroke="#8d97a6" stroke-width="1.200" stroke-linejoin="round"/><path d="M11 29h4M22 17h4M34 29h3" stroke="#fff" stroke-opacity=".35" stroke-width="2" stroke-linecap="round"/></g>`,
};

/** La niña de la fiesta (se ve de lado, mirando a la derecha). El brazo ya va levantado; el palo es aparte y se mueve solo. viewBox="0 0 60 100". */
export const NINA = `<path d="M20 98V72h8v26zM32 98V72h8v26z" fill="#5b3a6b" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M14 98h16v-5H14zM30 98h18v-5H30z" fill="#2f2438" stroke="${OSC}" stroke-width="1.600" stroke-linejoin="round"/>
  <path d="M15 40c0-6 6-9 15-9s15 3 15 9l3 36H12z" fill="#e8505b" stroke="${OSC}" stroke-width="2.200" stroke-linejoin="round"/>
  <path d="M13 52h34M12.500 62h35" stroke="#f2b134" stroke-width="3" stroke-linecap="round"/><path d="M13 57h34M12 67h36" stroke="#3aa6a0" stroke-width="2" stroke-linecap="round"/>
  <path d="M38 38l14-8 5 8-14 10z" fill="#e8505b" stroke="${OSC}" stroke-width="2.200" stroke-linejoin="round"/><circle cx="56" cy="31" r="4.800" fill="#e7b48a" stroke="${OSC}" stroke-width="1.800"/>
  <circle cx="30" cy="20" r="12.500" fill="#e7b48a" stroke="${OSC}" stroke-width="2.200"/><path d="M17 19c0-9 7-14 15-13 7 1 11 6 11 13-4-3-9-4-14-3-4 1-9 0-12 3z" fill="#2f2438" stroke="${OSC}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M17 18c-4 2-5 9-2 14 3-1 4-6 4-10z" fill="#2f2438" stroke="${OSC}" stroke-width="1.800" stroke-linejoin="round"/><circle cx="37" cy="21" r="1.800" fill="#16121c"/><path d="M36 27q3 2 5 0" fill="none" stroke="#9c3a2a" stroke-width="1.800" stroke-linecap="round"/>
  <circle cx="26" cy="24" r="2.600" fill="#f2a0a0" fill-opacity=".6"/>`;
