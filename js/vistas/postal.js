// La postal de un recorrido de Granma (parte S ter, SPEC-manejo-recorrido §8): la usan la hoja final del recorrido y el álbum del pasaporte.
//
// Al frente, el paisaje dibujado con código (`svgPostal`); al reverso, la despedida de Granma, para quién es («mijo» o «mija», como
// eligió la persona), los lugares y las palabras del recorrido. «Voltear la postal» la gira sobre su eje vertical (solo `transform`,
// 300 ms, y solo si se permite el movimiento; si no, cambia de cara al instante). Nada sale del teléfono.
import { u, Lt } from '../state.js';
import { esc } from '../util.js';
import { mundoDe } from '../manejo/mundos.js';
import { palabrasDe } from '../manejo/recorridos.js';
import { svgPostal, fechaPostal } from '../manejo/postales.js';

const T = (o) => u(o.es, o.en);
const nombreL = (id) => { const m = mundoDe(id); return m ? u(m.nombre.es, m.nombre.en) : id; };
const iconoL = (id) => (mundoDe(id) || {}).icono || '📍';

/**
 * El HTML de la postal de un recorrido.
 * @param {object} rec un recorrido del catálogo
 * @param {{ uid:string, fecha?:string|null, llega?:boolean }} op `llega`: entra con un movimiento corto (la primera vez que Granma la manda)
 */
export function postalHTML(rec, { uid, fecha = null, llega = false } = {}) {
  const lugares = rec.tramos.map((t) => t.lugar);
  const f = fechaPostal(fecha);
  const etiqueta = u(`Postal de «${T(rec.nombre)}»: ${lugares.map(nombreL).join(', ')}, unidos por la carretera.`,
    `Postcard of “${T(rec.nombre)}”: ${lugares.map(nombreL).join(', ')}, joined by the road.`);
  return `<figure class="postal" data-postal data-lado="frente"${llega ? ' data-llega' : ''}>
    <div class="postal-giro">
      <div class="postal-cara postal-frente">${svgPostal(rec, { uid, fecha, etiqueta })}</div>
      <div class="postal-cara postal-reverso" aria-hidden="true" inert>
        <div class="postal-msg">
          <p>${esc(T(rec.despedida))}</p>
          <p class="postal-firma">${esc(u('Con cariño, Granma', 'With love, Granma'))} <span aria-hidden="true">👵</span></p>
        </div>
        <div class="postal-para">
          <span class="postal-timbre" aria-hidden="true">${rec.icono}</span>
          <p class="postal-linea">${esc(u('Para: mijo', 'To: mijo'))}</p>
          <p class="postal-linea postal-ruta"><span aria-hidden="true">${lugares.map(iconoL).join(' → ')}</span><span class="solo-lector">${esc(lugares.map(nombreL).join(' → '))}</span></p>
          <p class="postal-pd">${esc(u('P. D.:', 'P.S.:'))} ${palabrasDe(rec).map((w) => esc(Lt(w))).join(' · ')}</p>
        </div>
      </div>
    </div>
    <figcaption><b><span aria-hidden="true">${rec.icono}</span> ${esc(T(rec.nombre))}</b>${f ? ` <small>${esc(f)}</small>` : ''}</figcaption>
    <button type="button" class="postal-voltear" data-postal-voltear aria-pressed="false">🔄 ${esc(u('Voltear la postal', 'Flip the postcard'))}</button>
  </figure>`;
}

/** Gira la postal del botón «Voltear» (frente ↔ reverso) y deja al lector de pantalla solo la cara que se ve. */
export function voltearPostal(boton) {
  const p = boton && boton.closest('[data-postal]');
  if (!p) return;
  const atras = p.dataset.lado !== 'reverso';
  p.dataset.lado = atras ? 'reverso' : 'frente';
  boton.setAttribute('aria-pressed', String(atras));
  const frente = p.querySelector('.postal-frente'), reverso = p.querySelector('.postal-reverso');
  for (const [cara, ve] of [[frente, !atras], [reverso, atras]]) {
    if (ve) { cara.removeAttribute('aria-hidden'); cara.inert = false; } else { cara.setAttribute('aria-hidden', 'true'); cara.inert = true; }
  }
}
