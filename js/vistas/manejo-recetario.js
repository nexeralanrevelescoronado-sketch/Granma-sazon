// Manejar: las páginas del Recetario de Granma (SPEC-manejo-recetario). Las usa la cocina del mar (`manejo-cocina.js`).
//
// Cada platillo cocinado deja una postal con las mismas piezas que las de los recorridos (`postal.js`, clases `.postal-*` de app.css): al
// frente, el platillo servido sobre un mantel de cuadros: la foto del platillo (`R.foto`, generada con IA y rotulada así debajo) pegada como
// instantánea, con el dibujo del último paso del juego debajo por si la foto no carga; con su timbre, el
// matasellos del día de la primera vez y sus estrellas; al reverso, lo que Granma escribe, para quién es, las veces y las palabras. «Voltear»
// usa `voltearPostal`. Lo que no se ha cocinado sale como página en blanco con lo que hace falta. Nada sale del teléfono.
import { u, Lt } from '../state.js';
import { esc } from '../util.js';
import { fechaPostal } from '../manejo/postales.js';
import { RECETARIO_TXT, FOTO_IA } from '../manejo/recetario.js';

const T = (o) => u(o.es, o.en);
const estrellasTxt = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const vecesTxt = (n) => u(n === 1 ? '1 vez' : `${n} veces`, n === 1 ? 'once' : `${n} times`);

/** El frente: el platillo servido sobre el mantel. Los `id` del dibujo llevan `uid` para no chocar con otros dibujos de la página. */
function svgFrente(pag, R, uid, etiqueta) {
  const f = fechaPostal(pag.fecha);
  let mantel = '';
  for (let y = 0, j = 0; y < 200; y += 25, j++) for (let x = 0, i = 0; x < 300; x += 25, i++) if ((i + j) % 2) mantel += `<rect x="${x}" y="${y}" width="25" height="25"/>`;
  const plato = R.plato().replace(/id="([^"]+)"/g, `id="$1-${uid}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${uid})`);
  const sello = f ? `<g fill="none" stroke="#7a2e1c" stroke-width="1.4" opacity=".75"><circle cx="222" cy="36" r="20"/><path d="M196 30q13 -5 26 0t26 0M196 42q13 -5 26 0t26 0"/></g>
    <text x="222" y="39" text-anchor="middle" font-size="7.5" font-weight="800" fill="#7a2e1c" opacity=".85">${esc(f)}</text>` : '';
  return `<svg class="postal-svg" viewBox="0 0 300 200" role="img" aria-label="${esc(etiqueta)}" focusable="false">
    <rect width="300" height="200" fill="#FFF3DC"/><g fill="${R.color}" opacity=".16">${mantel}</g>
    ${R.foto ? `<g transform="rotate(-2.5 110 115)">
      <rect x="14" y="40" width="190" height="152" rx="3" fill="#fffdf7" stroke="#e7d6b6"/>
      <clipPath id="foto-${uid}"><rect x="20" y="46" width="178" height="140" rx="2"/></clipPath>
      <svg x="20" y="46" width="178" height="140" viewBox="0 0 200 124">${plato}</svg>
      <image href="${R.foto}" x="20" y="46" width="178" height="140" preserveAspectRatio="xMidYMid slice" clip-path="url(#foto-${uid})"/>
    </g>` : `<svg x="22" y="34" width="256" height="159" viewBox="0 0 200 124">${plato}</svg>`}
    <rect x="242" y="10" width="46" height="54" rx="3" fill="#F4E3C4" stroke="${R.color}" stroke-width="2" stroke-dasharray="4 2.5"/>
    <text x="265" y="46" text-anchor="middle" font-size="24">${R.ico}</text>${sello}
    <text x="14" y="28" font-size="17" font-weight="800" fill="#7a2e1c">${esc(T(R.txt.corto))}</text>
    <text x="286" y="190" text-anchor="end" font-size="17" fill="#c8891a">${estrellasTxt(pag.estrellas)}</text>
  </svg>`;
}

/** La postal de un platillo ya cocinado. `R` es la receta de la cocina (su dibujo y su color). */
export function postalPlatilloHTML(pag, R, { uid, llega = false } = {}) {
  const p = pag.p, f = fechaPostal(pag.fecha);
  const etiqueta = u(`Postal de ${T(R.txt.corto)}: el platillo servido, ${pag.estrellas} de 3 estrellas.`, `Postcard of ${T(R.txt.corto)}: the dish served, ${pag.estrellas} of 3 stars.`);
  return `<figure class="postal mj-rec-postal" data-postal data-lado="frente" data-platillo="${p.id}"${llega ? ' data-llega' : ''}>
    <div class="postal-giro">
      <div class="postal-cara postal-frente">${svgFrente(pag, R, uid, etiqueta)}</div>
      <div class="postal-cara postal-reverso" aria-hidden="true" inert>
        <div class="postal-msg">
          <p>${esc(T(p.postal))}</p>
          <p class="postal-firma">${esc(u('Con cariño, Granma', 'With love, Granma'))} <span aria-hidden="true">👵</span></p>
        </div>
        <div class="postal-para">
          <span class="postal-timbre" aria-hidden="true">${p.ico}</span>
          <p class="postal-linea">${esc(u('Para: mijo', 'To: mijo'))}</p>
          <p class="postal-linea">${esc(vecesTxt(pag.veces))} · <span aria-hidden="true">${estrellasTxt(pag.estrellas)}</span></p>
          <p class="postal-pd">${esc(u('P. D.:', 'P.S.:'))} ${p.palabras.slice(0, 4).map((w) => esc(Lt(w))).join(' · ')}</p>
        </div>
      </div>
    </div>
    <figcaption><b><span aria-hidden="true">${p.ico}</span> ${esc(T(R.txt.corto))}</b>${f ? ` <small>${esc(f)}</small>` : ''}</figcaption>
    ${R.foto ? `<p class="mj-rec-ia">📷 ${esc(T(FOTO_IA))}</p>` : ''}
    <p class="mj-rec-datos">${esc(vecesTxt(pag.veces))} · 🏆 ${pag.record} · <span aria-label="${esc(u(`${pag.estrellas} de 3 estrellas`, `${pag.estrellas} of 3 stars`))}">${'⭐'.repeat(pag.estrellas)}</span></p>
    <button type="button" class="postal-voltear" data-postal-voltear aria-pressed="false">🔄 ${esc(u('Voltear la postal', 'Flip the postcard'))}</button>
  </figure>`;
}

/** La página en blanco de un platillo que todavía no se cocina: qué usa y qué falta (o que ya alcanza). */
function enBlancoHTML(pag, R, m) {
  const al = R.alcanza(m), f = al.ok ? null : R.faltan(al.faltan);
  return `<div class="mj-rec-blanco" data-platillo="${pag.p.id}">
    <p class="mj-rec-blanco-ico" aria-hidden="true">${pag.p.ico}</p>
    <p class="mj-agu-plato-t"><b>${esc(T(R.txt.corto))}</b></p>
    <p>${esc(T(RECETARIO_TXT.vacio))}</p>
    ${al.ok ? `<button type="button" class="mj-btn mj-primario" data-agu-b="elegir" data-receta="${R.id}">🍳 ${u('Cocinar', 'Cook')}</button>` : `<p class="mj-maq-sin">🏝️ ${esc(T(f))}</p>`}
  </div>`;
}

/** Todas las páginas: `paginas` sale de `recetario(m)`; `recetaDe(id)` da la receta de la cocina. */
export function recetarioHTML(paginas, recetaDe, m) {
  const hechos = paginas.filter((x) => x.ok).length;
  return `<div class="mj-maq-carta mj-rec">
    <h3 class="mj-rec-t">📖 ${esc(T(RECETARIO_TXT.titulo))} <small>${hechos}/${paginas.length}</small></h3>
    <p class="mj-maq-granma">👵 ${esc(T(RECETARIO_TXT.granma))}</p>
    <ul class="mj-rec-lista">${paginas.map((pag) => { const R = recetaDe(pag.p.id); return R ? `<li>${pag.ok ? postalPlatilloHTML(pag, R, { uid: `rec-${pag.p.id}` }) : enBlancoHTML(pag, R, m)}</li>` : ''; }).join('')}</ul>
    <div class="mj-av-botones"><button type="button" class="mj-btn mj-sec" data-agu-b="menu">◀ ${u('Volver al menú', 'Back to the menu')}</button>
      <button type="button" class="mj-btn mj-sec" data-agu-b="salir">${u('Volver a la lancha', 'Back to the boat')}</button></div>
  </div>`;
}
