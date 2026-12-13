// Manejar: el álbum de postales de los recorridos de Granma (parte S ter, SPEC-manejo-recorrido §8). Lógica PURA: sin DOM; corre igual en
// Node y en el navegador.
//
// Cada recorrido terminado deja una postal. Al frente lleva un paisaje dibujado con código: los lugares del recorrido, uno junto al otro y
// unidos por la carretera, con su timbre y el matasellos con el día en que se terminó (si se sabe). Al reverso va la despedida de Granma
// (eso lo arma la vista). Es una ilustración: no hay fotos ni nada que se descargue. La fecha sale del teléfono y se queda ahí.
import { RECORRIDOS, libro } from './recorridos.js';

/** Cómo se ve cada lugar en la postal: el color de su suelo y su dibujo. */
export const ESCENAS = {
  ciudad: { suelo: '#A7B79A', dibujo: 'edificios' },
  pueblo: { suelo: '#D8B88A', dibujo: 'templo' },
  montana: { suelo: '#86A86F', dibujo: 'sierra' },
  desierto: { suelo: '#E6C88E', dibujo: 'sahuaros' },
  malecon: { suelo: '#EBD7A6', dibujo: 'faro', mar: true },
  arqueologica: { suelo: '#B8C47E', dibujo: 'piramide' },
  mar: { suelo: '#E9D6A4', dibujo: 'lancha', mar: true },
};

const W = 300, H = 200, HORIZONTE = 140;
const r1 = (n) => Math.round(n * 10) / 10;
const escAttr = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** «2026-12-13» → «13.12.2026» (igual en los dos idiomas); null si no hay fecha válida. */
export function fechaPostal(f) {
  const m = typeof f === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(f);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : null;
}

/** Las postales del álbum, en el orden de los recorridos: { rec, ok, fecha|null }. */
export function postales(m) {
  const L = libro(m);
  return RECORRIDOS.map((rec) => ({ rec, ok: L.hechos.includes(rec.id), fecha: L.fechas[rec.id] || null }));
}

// ---- los dibujos de cada lugar, centrados en x = c y apoyados en el horizonte
const DIBUJOS = {
  edificios: (c, y) => {
    const ed = [[-30, 22, 38, '#C8705A'], [-6, 20, 54, '#E2A65A'], [16, 18, 32, '#8FA9B8']];
    let s = '';
    for (const [dx, w, h, col] of ed) {
      s += `<rect x="${r1(c + dx)}" y="${y - h}" width="${w}" height="${h}" fill="${col}"/>`;
      for (let fy = y - h + 6; fy < y - 8; fy += 9) for (let fx = c + dx + 4; fx < c + dx + w - 5; fx += 7) s += `<rect x="${r1(fx)}" y="${fy}" width="3.5" height="4" fill="#FFF3DC"/>`;
    }
    return s;
  },
  templo: (c, y) => `<rect x="${c - 17}" y="${y - 30}" width="34" height="30" fill="#E9BE8E"/>`
    + `<rect x="${c - 25}" y="${y - 46}" width="10" height="46" fill="#DDA978"/><rect x="${c + 15}" y="${y - 46}" width="10" height="46" fill="#DDA978"/>`
    + `<path d="M${c - 25} ${y - 46}q5 -9 10 0zM${c + 15} ${y - 46}q5 -9 10 0z" fill="#B4452B"/>`
    + `<path d="M${c - 7} ${y}v-14a7 7 0 0 1 14 0v14z" fill="#7A4A2E"/><circle cx="${c}" cy="${y - 23}" r="3.5" fill="#FFF3DC"/>`
    + `<path d="M${c - 40} ${y - 58}q40 10 80 0" fill="none" stroke="#7A4A2E" stroke-width=".8"/>`
    + [['#B4452B', -32], ['#2F6B5F', -18], ['#E0A526', -4], ['#C8705A', 10], ['#2F6B5F', 24]].map(([col, dx]) => `<path d="M${c + dx} ${y - 56}h8l-4 7z" fill="${col}"/>`).join(''),
  sierra: (c, y) => `<path d="M${c - 48} ${y}l26 -46l18 26l14 -16l38 36z" fill="#6E8F7A"/><path d="M${c - 22} ${y - 46}l7 12l-5 -2l-4 4l-4 -3l-5 2z" fill="#E8EFE7"/>`
    + [[-30, 1], [-16, 1.25], [24, 1.1]].map(([dx, k]) => `<path d="M${c + dx} ${y - 26 * k}l${7 * k} ${20 * k}h${-14 * k}z" fill="#2F5E46"/><rect x="${r1(c + dx - 1)}" y="${r1(y - 6 * k)}" width="2" height="${r1(6 * k)}" fill="#6B4A2E"/>`).join(''),
  sahuaros: (c, y) => `<path d="M${c - 50} ${y}q25 -14 50 -4t50 4z" fill="#DDB073"/>`
    + [[-18, 1], [20, .75]].map(([dx, k]) => {
      const x = c + dx, h = 40 * k, w = 7 * k;
      return `<g fill="#4F8A5B"><rect x="${r1(x - w / 2)}" y="${r1(y - h)}" width="${r1(w)}" height="${r1(h)}" rx="${r1(w / 2)}"/>`
        + `<path d="M${r1(x - w / 2)} ${r1(y - h * .45)}h${r1(-6 * k)}v${r1(-12 * k)}" fill="none" stroke="#4F8A5B" stroke-width="${r1(5 * k)}" stroke-linecap="round" stroke-linejoin="round"/>`
        + `<path d="M${r1(x + w / 2)} ${r1(y - h * .6)}h${r1(6 * k)}v${r1(-10 * k)}" fill="none" stroke="#4F8A5B" stroke-width="${r1(5 * k)}" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    }).join(''),
  faro: (c, y) => `<path d="M${c + 12} ${y}l4 -50h8l4 50z" fill="#FFF7EA"/>`
    + `<path d="M${c + 13.3} ${y - 16}h13.4l.6 8h-14.6zM${c + 14.6} ${y - 34}h10.8l.6 8h-12z" fill="#B4452B"/>`
    + `<rect x="${c + 15}" y="${y - 58}" width="10" height="8" fill="#F4B860"/><path d="M${c + 14} ${y - 58}l6 -6l6 6z" fill="#B4452B"/>`
    + `<path d="M${c - 22} ${y}q4 -22 -2 -40" fill="none" stroke="#8A5A3B" stroke-width="3" stroke-linecap="round"/>`
    + `<path d="M${c - 24} ${y - 40}q-14 -2 -20 8q12 -6 20 -8zM${c - 24} ${y - 40}q12 -8 22 0q-12 -3 -22 0zM${c - 24} ${y - 40}q-4 -12 4 -18q-1 10 -4 18zM${c - 24} ${y - 40}q14 2 16 14q-6 -10 -16 -14z" fill="#3E7A4E"/>`,
  piramide: (c, y) => {
    let s = '';
    [62, 48, 34, 20].forEach((w, i) => { s += `<rect x="${c - w / 2}" y="${y - 9 * (i + 1)}" width="${w}" height="9" fill="${i % 2 ? '#C79A6A' : '#BB8C5D'}"/>`; });
    s += `<rect x="${c - 4}" y="${y - 36}" width="8" height="36" fill="#A87A4E"/><rect x="${c - 8}" y="${y - 45}" width="16" height="9" fill="#9C6E45"/>`;
    for (let x = c - 46; x <= c + 46; x += 6) if (Math.abs(x - c) > 34) s += `<path d="M${x} ${y + 6}v-10M${x} ${y - 1}l-3 -3M${x} ${y - 2}l3 -3" stroke="#3F7A3A" stroke-width="1.3" stroke-linecap="round"/>`;
    return s;
  },
  lancha: (c, y) => `<path d="M${c - 16} ${y - 12}h32l-6 7h-22z" fill="#B4452B"/><path d="M${c - 2} ${y - 12}v-18l12 18z" fill="#FFF7EA"/>`,
};

/**
 * El frente de la postal de un recorrido, como texto SVG.
 * @param {object} rec un recorrido del catálogo
 * @param {{ uid:string, fecha?:string|null, etiqueta?:string }} op `uid` hace únicos los ids si hay varias postales en la página;
 *   `etiqueta` es lo que lee el lector de pantalla (si falta, la postal queda como decoración)
 */
export function svgPostal(rec, { uid, fecha = null, etiqueta = '' } = {}) {
  const id = String(uid || rec.id).replace(/[^\w-]/g, '');
  const lugares = rec.tramos.map((t) => t.lugar), n = lugares.length, ancho = W / n;
  const centro = (i) => ancho * i + ancho / 2;
  const esc = (l) => ESCENAS[l] || ESCENAS.ciudad;

  // el suelo cambia de color de un lugar al otro, y el mar aparece detrás donde lo hay
  const stops = lugares.map((l, i) => `<stop offset="${r1((centro(i) / W) * 100)}%" stop-color="${esc(l).suelo}"/>`).join('');
  const mares = lugares.map((l, i) => (esc(l).mar
    ? `<rect x="${r1(ancho * i - (i ? 12 : 0))}" y="${HORIZONTE - 22}" width="${r1(ancho + (i ? 12 : 0))}" height="26" fill="#5FA8C0"/>`
      + `<path d="M${r1(ancho * i + 6)} ${HORIZONTE - 12}q5 -3 10 0t10 0M${r1(ancho * i + 30)} ${HORIZONTE - 5}q5 -3 10 0t10 0" fill="none" stroke="#D8F0F4" stroke-width="1.2" stroke-linecap="round"/>`
    : '')).join('');
  const dibujos = lugares.map((l, i) => (DIBUJOS[esc(l).dibujo] || DIBUJOS.edificios)(r1(centro(i)), HORIZONTE)).join('');

  // la carretera ondula de un lugar al otro y el carrito va llegando al último
  let camino = `M-6 182`;
  for (let i = 0; i <= n; i++) camino += ` Q${r1(ancho * i + ancho / 2 - 6)} ${i % 2 ? 176 : 188} ${r1(ancho * (i + 1) - 6)} 182`;
  const carro = `<g transform="translate(${W - 58} 170)"><rect x="0" y="2" width="22" height="8" rx="3" fill="#B4452B"/><path d="M5 2l3 -5h7l3 5z" fill="#B4452B"/>`
    + `<path d="M8.5 1.5l1.8 -3h4.4l1.8 3z" fill="#CFE8EE"/><circle cx="6" cy="10.5" r="2.6" fill="#2F3A44"/><circle cx="17" cy="10.5" r="2.6" fill="#2F3A44"/></g>`;

  const f = fechaPostal(fecha);
  const matasellos = `<g fill="none" stroke="#2F3A44" stroke-opacity=".55" stroke-width="1.2">`
    + `<circle cx="214" cy="40" r="17"/><path d="M236 30q6 -4 12 0t12 0t12 0M236 40q6 -4 12 0t12 0t12 0M236 50q6 -4 12 0t12 0t12 0"/></g>`
    + `<g fill="#2F3A44" fill-opacity=".62" font-family="system-ui,sans-serif" font-weight="700" text-anchor="middle">`
    + `<text x="214" y="${f ? 36 : 43}" font-size="5.4" letter-spacing=".2">GRANMA</text>${f ? `<text x="214" y="46" font-size="5.2">${f}</text>` : ''}</g>`;
  const timbre = `<rect x="244" y="16" width="40" height="48" rx="2" fill="#FFF7EA" stroke="#B4452B" stroke-width="2" stroke-dasharray="2.4 2"/>`
    + `<rect x="249" y="21" width="30" height="31" fill="#F4E3C4"/><text x="264" y="43" font-size="18" text-anchor="middle">${rec.icono}</text>`
    + `<text x="264" y="60" font-size="5.5" font-family="system-ui,sans-serif" font-weight="700" fill="#B4452B" text-anchor="middle" letter-spacing=".4">MÉXICO</text>`;

  const accesible = etiqueta ? `role="img" aria-label="${escAttr(etiqueta)}"` : 'aria-hidden="true" focusable="false"';
  return `<svg class="postal-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" ${accesible} xmlns="http://www.w3.org/2000/svg">`
    + `<defs><linearGradient id="${id}-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D6E0"/><stop offset="1" stop-color="#FBE9CC"/></linearGradient>`
    + `<linearGradient id="${id}-suelo" x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient>`
    + `<clipPath id="${id}-foto"><rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="3"/></clipPath></defs>`
    + `<rect width="${W}" height="${H}" rx="8" fill="#FFF7EA"/>`
    + `<g clip-path="url(#${id}-foto)"><rect width="${W}" height="${H}" fill="url(#${id}-cielo)"/>`
    + `<circle cx="${r1(46 + (n - 2) * 20)}" cy="46" r="16" fill="#F4B860" fill-opacity=".9"/>`
    + `<path d="M0 ${HORIZONTE - 10}q50 -26 100 -8t100 -10t100 6v40h-300z" fill="#CFE2D2" fill-opacity=".8"/>`
    + mares
    + `<rect y="${HORIZONTE}" width="${W}" height="${H - HORIZONTE}" fill="url(#${id}-suelo)"/>`
    + dibujos
    + `<path d="${camino}" fill="none" stroke="#6B6259" stroke-width="11" stroke-linecap="round"/>`
    + `<path d="${camino}" fill="none" stroke="#FFF3DC" stroke-width="1.4" stroke-dasharray="6 6"/>`
    + carro + `</g>`
    + matasellos + timbre
    + `</svg>`;
}
