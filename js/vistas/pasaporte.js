// Vista «Mi pasaporte de viaje» (#/pasaporte, SPEC-manejo-pasaporte): la libreta de sellos de lo que se hizo al manejar (lugares,
// paradas, mandados, platillos, recorridos y viajes por carretera), el álbum de postales de los recorridos (parte S ter), las insignias del
// camino y un repaso de las palabras juntadas. Todo sale del
// avance guardado en el teléfono: no se manda nada.
import { estado, guardar, u, tgt, Lt, Ln } from '../state.js';
import { esc } from '../util.js';
import { recetas, camino as cargarCamino } from '../datos.js';
import { lugaresManejo } from '../manejo/viajes.js';
import { resumen, sellosNuevos, palabrasJuntadas, repaso, granmaDice, libreta } from '../manejo/pasaporte.js';
import { postales, svgPostal, fechaPostal } from '../manejo/postales.js';
import { recorridoDe } from '../manejo/recorridos.js';
import { postalHTML, voltearPostal } from './postal.js';

const N = (o) => u(o.es, o.en);
/** Cuántos sellos nuevos se estampan con movimiento; si llegan más (por ejemplo, la primera vez), los demás aparecen ya puestos. */
const MAX_ESTAMPAR = 8;

function sello(x, clave, nuevos, falta) {
  const n = nuevos.indexOf(clave);
  const est = x.ok && n >= 0 && n < MAX_ESTAMPAR ? ` data-nuevo style="--i:${n}"` : '';
  return `<li class="pp-sello" data-ok="${x.ok ? 1 : 0}"${est}>
    <span class="pp-tinta" aria-hidden="true">${x.icono}</span>
    <b>${esc(N(x.nombre || x.cosa))}</b>
    <small>${x.ok ? `✓ ${u('Sellado', 'Stamped')}` : esc(falta)}</small>
  </li>`;
}
const cuenta = (xs) => `${xs.filter((x) => x.ok).length} ${u('de', 'of')} ${xs.length}`;

export async function montar(main) {
  const S = estado();
  const m = S.manejo && typeof S.manejo === 'object' ? S.manejo : (S.manejo = {});
  const r = resumen(m);
  libreta(m);
  const nuevos = sellosNuevos(m, r);
  if (nuevos.length) guardar();

  // los nombres de los platillos (recetas) y de los lugares del Camino; si no cargan, se ve el id
  let rec = [], lugares = [];
  try { rec = await recetas(); } catch { rec = []; }
  try { lugares = lugaresManejo(await cargarCamino()); } catch { lugares = []; }
  const receta = (id) => rec.find((x) => x.id === id) || null;
  const lugar = (id) => lugares.find((l) => l.id === id) || null;
  const nomPlatillo = (id) => { const x = receta(id); return x ? N(x.nombre) : id; };

  const palabras = palabrasJuntadas(r);
  // el nombre de cada platillo probado también es palabra (sin la aclaración entre paréntesis), si cambia de un idioma al otro
  const corto = (t) => String(t || '').replace(/\s*\(.*\)\s*$/, '').trim();
  for (const p of r.platillos) if (p.ok) {
    const x = receta(p.id), w = x && x.nombre ? { es: corto(x.nombre.es), en: corto(x.nombre.en) } : null;
    if (w && w.es && w.en && w.es.toLowerCase() !== w.en.toLowerCase() && !palabras.some((y) => y.es === w.es)) palabras.push(w);
  }
  const album = postales(m), conPostal = album.filter((x) => x.ok).length;
  const dice = granmaDice(r.total);
  const hechos = r.insignias.filter((i) => i.ok).length;

  main.innerHTML = `<h1>📘 ${u('Mi pasaporte de viaje', 'My travel passport')}</h1>
    <div class="tarjeta pp-portada">
      <p class="pp-granma">👵 ${esc(N(dice))}</p>
      <p class="pp-total"><b>${r.total}</b> ${r.total === 1 ? u('sello', 'stamp') : u('sellos', 'stamps')} · ${hechos} ${u('de', 'of')} ${r.insignias.length} ${u('insignias', 'badges')}</p>
      ${nuevos.length ? `<p class="pp-nuevos" role="status">✨ ${nuevos.length === 1 ? u('Tienes un sello nuevo.', 'You have a new stamp.') : u(`Tienes ${nuevos.length} sellos nuevos.`, `You have ${nuevos.length} new stamps.`)}</p>` : ''}
      <a class="btn verde" href="#/manejar">🏎️ ${u('Ir a manejar', 'Go drive')}</a>
    </div>

    <h2 class="mt2">${u('Lugares', 'Places')} <small class="pp-cuenta">${cuenta(r.lugares)}</small></h2>
    <ul class="pp-sellos">${r.lugares.map((x) => sello(x, `lugar:${x.id}`, nuevos, u('Ve a manejar ahí', 'Go drive there'))).join('')}</ul>

    <h2 class="mt2">${u('Paradas', 'Stops')} <small class="pp-cuenta">${cuenta(r.paradas)}</small></h2>
    <p class="muted">${u('Se sellan cuando te orillas y te bajas.', 'They get stamped when you pull over and get out.')}</p>
    <ul class="pp-sellos">${r.paradas.map((x) => sello(x, `parada:${x.id}`, nuevos, u('Bájate ahí', 'Stop there'))).join('')}</ul>

    <h2 class="mt2">📦 ${u('Mandados de Granma', 'Granma’s errands')} <small class="pp-cuenta">${cuenta(r.mandados)}</small></h2>
    <ul class="pp-sellos pp-chicos">${r.mandados.map((x) => sello(x, `mandado:${x.id}`, nuevos, u('Por llevar', 'To deliver'))).join('')}</ul>

    <h2 class="mt2">🍽️ ${u('Platillos probados', 'Dishes tried')} <small class="pp-cuenta">${cuenta(r.platillos)}</small></h2>
    <ul class="pp-platillos">${r.platillos.map((p) => p.ok
      ? `<li data-ok="1"><a href="#/receta/${encodeURIComponent(p.id)}">✓ ${esc(nomPlatillo(p.id))}</a></li>`
      : `<li data-ok="0"><span>${esc(nomPlatillo(p.id))}</span></li>`).join('')}</ul>

    <h2 class="mt2">🧭 ${u('Recorridos de Granma', 'Granma’s trips')} <small class="pp-cuenta">${cuenta(r.recorridos)}</small></h2>
    <ul class="pp-sellos pp-chicos">${r.recorridos.map((x) => sello(x, `recorrido:${x.id}`, nuevos, u('Por recorrer', 'To travel'))).join('')}</ul>

    <h2 class="mt2">📮 ${u('Álbum de postales', 'Postcard album')} <small class="pp-cuenta">${conPostal} ${u('de', 'of')} ${album.length}</small></h2>
    <p class="muted">${u('Cada recorrido que terminas, Granma te manda una postal. Tócala para verla y voltearla.', 'For every trip you finish, Granma sends you a postcard. Tap it to see it and flip it.')}</p>
    <ul class="pp-album">${album.map(({ rec: x, ok, fecha }) => ok
      ? `<li data-ok="1"><button type="button" class="pp-postal-mini" data-pp-postal="${esc(x.id)}">${svgPostal(x, { uid: `pp-${x.id}` })}
          <b><span class="solo-lector">${esc(u('Ver la postal de', 'See the postcard of'))} </span>${esc(N(x.nombre))}</b>${fechaPostal(fecha) ? `<small>${esc(fechaPostal(fecha))}</small>` : ''}</button></li>`
      : `<li data-ok="0"><div class="pp-postal-vacia" aria-hidden="true"><span>📮</span></div><b>${esc(N(x.nombre))}</b><small>${esc(u('Termina el recorrido', 'Finish the trip'))}</small></li>`).join('')}</ul>
    <dialog class="pp-postal-dlg" data-pp-dlg aria-labelledby="pp-dlg-t">
      <h2 id="pp-dlg-t" class="pp-dlg-t">📮 ${u('Tu postal', 'Your postcard')}</h2>
      <div data-pp-dlg-cuerpo></div>
      <button type="button" class="btn sec" data-pp="cerrar-postal">${u('Cerrar', 'Close')}</button>
    </dialog>
    <h2 class="mt2">🛣️ ${u('Viajes por carretera', 'Road trips')} <small class="pp-cuenta">${r.viajes.length}</small></h2>
    ${r.viajes.length
      ? `<ul class="pp-platillos">${r.viajes.map((id) => `<li data-ok="1"><span>📍 ${esc(lugar(id) ? N(lugar(id).nombre) : id)}</span></li>`).join('')}</ul>`
      : `<p class="muted">${u('Todavía no llegas a ningún lugar por carretera. Elige un viaje en «Manejar».', 'You haven’t reached any place by road yet. Pick a trip in “Drive”.')}</p>`}

    <h2 class="mt2">🏅 ${u('Insignias del camino', 'Road badges')}</h2>
    <div class="insignias">${r.insignias.map((i) => `<div class="insignia ${i.ok ? '' : 'bloq'}"><span class="medalla" aria-hidden="true">${i.icono}</span><strong>${esc(N(i.nombre))}</strong>
      <div class="muted pp-pide">${esc(N(i.pide))}</div><div class="pp-barra" aria-hidden="true"><i style="transform:scaleX(${(i.n / i.meta).toFixed(3)})"></i></div><div class="muted">${i.n} / ${i.meta}</div></div>`).join('')}</div>

    <h2 class="mt2">💬 ${u('Palabras que juntaste', 'Words you collected')} <small class="pp-cuenta">${palabras.length}</small></h2>
    ${palabras.length
      ? `<ul class="pp-palabras">${palabras.map((w) => `<li><b lang="${tgt()}">${esc(Lt(w))}</b><span lang="${tgt() === 'en' ? 'es' : 'en'}">${esc(Ln(w))}</span></li>`).join('')}</ul>
        ${palabras.length >= 3 ? `<button type="button" class="btn" data-pp="repasar">🔁 ${u('Repasar 5 palabras', 'Review 5 words')}</button>` : `<p class="muted">${u('Con 3 palabras ya puedes repasar.', 'With 3 words you can review.')}</p>`}
        <section class="tarjeta pp-repaso" data-pp-repaso aria-live="polite" hidden></section>`
      : `<p class="muted">${u('Los mandados y los miradores te dejan palabras en los dos idiomas.', 'Errands and lookouts leave you words in both languages.')}</p>`}

    <p class="muted mt2">🔒 ${u('Tu pasaporte se guarda solo en este teléfono. No se manda a ningún lado.', 'Your passport is stored only on this phone. It isn’t sent anywhere.')}</p>`;

  // ---------------------------------------------------------------- el repaso: 5 preguntas, una a la vez
  const caja = main.querySelector('[data-pp-repaso]');
  let preguntas = [], i = 0, bien = 0;
  function pintar() {
    if (i >= preguntas.length) {
      caja.innerHTML = `<p class="pp-fin">🎉 ${u(`¡Repasaste ${bien} de ${preguntas.length}!`, `You got ${bien} of ${preguntas.length}!`)}</p>
        <p>👵 ${bien === preguntas.length ? u('Así se hace, mijo. Esas palabras ya son tuyas.', 'That’s the way, mijo. Those words are yours now.') : u('Muy bien, mijo. Las que faltaron, mañana salen solitas.', 'Well done, mijo. The ones you missed will come easy tomorrow.')}</p>
        <button type="button" class="btn sec" data-pp="repasar">🔁 ${u('Otra vez', 'Again')}</button>`;
      caja.querySelector('button').focus({ preventScroll: true });
      return;
    }
    const q = preguntas[i];
    caja.innerHTML = `<p class="pp-n">${i + 1} / ${preguntas.length}</p>
      <h3 id="pp-q">${u(`¿Cómo se dice «${esc(q.palabra)}» en ${tgt() === 'en' ? 'inglés' : 'español'}?`, `How do you say “${esc(q.palabra)}” in ${tgt() === 'en' ? 'English' : 'Spanish'}?`)}</h3>
      <div class="pp-opciones" role="group" aria-labelledby="pp-q">${q.opciones.map((o, k) => `<button type="button" class="btn sec" data-pp-op="${k}" lang="${tgt()}">${esc(o.texto)}</button>`).join('')}</div>
      <p class="pp-granma" data-pp-g></p>`;
    caja.querySelector('button').focus({ preventScroll: true });
  }
  function responder(b) {
    const q = preguntas[i], o = q.opciones[Number(b.dataset.ppOp)];
    if (!o) return;
    if (!o.ok) {
      b.disabled = true; b.dataset.mal = '1';
      caja.querySelector('[data-pp-g]').textContent = `👵 ${u('Casi, mijo. Ándale, otra vez, sin prisa.', 'Almost, mijo. Go on, try again, no rush.')}`;
      q.fallo = true;
      return;
    }
    if (!q.fallo) bien++;
    b.dataset.bien = '1';
    for (const x of caja.querySelectorAll('[data-pp-op]')) x.disabled = true;
    caja.querySelector('[data-pp-g]').textContent = `👵 ${u('¡Eso, mijo!', 'That’s it, mijo!')}`;
    setTimeout(() => { if (!caja.isConnected) return; i++; pintar(); }, 650);
  }
  // ---------------------------------------------------------------- el álbum: la postal en grande, con «Voltear»
  const dlg = main.querySelector('[data-pp-dlg]');
  function verPostal(id) {
    const x = album.find((y) => y.ok && y.rec.id === id);
    if (!x || !dlg) return;
    dlg.querySelector('[data-pp-dlg-cuerpo]').innerHTML = postalHTML(recorridoDe(id), { uid: `dlg-${id}`, fecha: x.fecha });
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    dlg.querySelector('[data-postal-voltear]').focus({ preventScroll: true });
  }
  const cerrarPostal = () => { if (dlg.open) dlg.close(); else dlg.removeAttribute('open'); };
  main.onclick = (e) => {
    if (e.target === dlg) { cerrarPostal(); return; }   // tocar fuera de la postal la cierra
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.ppPostal) { verPostal(b.dataset.ppPostal); return; }
    if (b.dataset.pp === 'cerrar-postal') { cerrarPostal(); return; }
    if (b.hasAttribute('data-postal-voltear')) { voltearPostal(b); return; }
    if (b.dataset.pp === 'repasar') { preguntas = repaso(palabras, { aprende: tgt() }); i = 0; bien = 0; caja.hidden = false; pintar(); }
    else if (b.dataset.ppOp !== undefined) responder(b);
  };
  return () => { main.onclick = null; if (dlg && dlg.open) dlg.close(); };
}
