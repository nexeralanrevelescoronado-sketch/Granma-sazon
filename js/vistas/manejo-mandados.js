// Manejar: los mandados de Granma (SPEC-manejo-mandados).
//
// Cómo se usa: donde hay paradas (la plaza, el pueblo, la sierra, el desierto, el malecón), arriba al centro está «📦 Mandados de Granma».
// Se abre la lista de encargos de este lugar: qué se lleva, a qué parada y qué tan lejos. Al tocar «Llevarlo» se cierra la hoja y arriba
// queda una barra con una flecha que apunta al destino y los metros que faltan; sobre la parada flota un banderín. Al llegar, te orillas y
// casi paras: abajo sale «📦 Entregar: …». Granma da las gracias, deja dos palabras del mandado y una preguntita (cómo se dice una de ellas
// en el idioma que aprendes); con la respuesta buena el mandado queda cumplido (si no, se vuelve a intentar sin prisa). En línea se ve quién
// llegó contigo, y quien guía una caravana ve 📦 en el destino de su mandado.
//
// El domingo: al cumplir, Granma te da tu «domingo» (monedas de juego: 5 la primera vez, 2 si lo repites) y lo echas en tu alcancía; la primera
// vez cuenta la tradición (abierta) y después se puede leer con «¿Por qué se llama «domingo»?», en la entrega y en la lista.
//
// No manda datos nuevos: lo cumplido y la alcancía se guardan con el avance del juego (en el teléfono) y «llegaron contigo» sale de las posiciones que la
// sala ya comparte. Movimiento: entran la barra, el botón y la hoja (opacidad y 6 px, 200-220 ms) y el sello de «cumplido» (de 0,9 a 1 con
// opacidad, 220 ms), solo si se permite; la flecha sigue al vehículo (no se anima sola); los botones responden en 120 ms.
import { u, Lt, Ln, estado, guardar, ganarXP, tgt } from '../state.js';
import { tipoDe } from '../manejo/paradas.js';
import { encargosDe, encargoDe, destinoDe, listoParaEntregar, pregunta, ENCARGOS, domingoPor, alcancia, alDarDomingo, TRADICION_DOMINGO, FUENTE_DOMINGO, PALABRAS_DOMINGO } from '../manejo/mandados.js';
import { rumboHacia, distancia, textoMetros } from '../manejo/caravana.js';
import { enLaMesa } from './manejo-paradas.js';

const XP_MANDADO = 10;   // la primera vez que se cumple cada mandado
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idioma = () => u('es', 'en');
const nombreP = (p) => { const t = p && tipoDe(p.tipo); return t ? `${t.icono} ${u(t.nombre.es, t.nombre.en)}` : ''; };
const cosaDe = (e) => `${e.icono} ${u(e.cosa.es, e.cosa.en)}`;
const pesos = (n) => `$${n}`;
/** «¿Por qué se llama «domingo»?»: la tradición contada por Granma, sus tres palabras y la fuente. `abierta` la primera vez. */
const tradicion = (abierta) => `
  <details class="mj-man-tradicion"${abierta ? ' open' : ''}>
    <summary><span aria-hidden="true">🪙</span> ${u('¿Por qué se llama «domingo»?', 'Why is it called «domingo»?')}</summary>
    <p>👵 ${esc(u(TRADICION_DOMINGO.es, TRADICION_DOMINGO.en))}</p>
    <ul class="mj-pa-vocab">${PALABRAS_DOMINGO.map((w) => `<li><b lang="${tgt()}">${esc(Lt(w))}</b><span lang="${idioma()}">${esc(Ln(w))}</span></li>`).join('')}</ul>
    <p class="mj-man-fuente">${esc(u(FUENTE_DOMINGO.es, FUENTE_DOMINGO.en))}</p>
  </details>`;

/**
 * @param {{ mj:HTMLElement, escena, paradas:Array, cliente?:()=>object|null, montado?:()=>boolean, alAbrir?(si:boolean):void }} op
 * @returns {{ cuadro():void, cede(p:object):boolean, destino():string|null, destruir():void }}
 */
export function montarMandados({ mj, escena, paradas, cliente = () => null, montado = () => false, alAbrir = () => {} }) {
  const S = estado();
  const avance = () => { const m = S.manejo || (S.manejo = {}); if (!m.mandados || typeof m.mandados !== 'object') m.mandados = {}; if (!Array.isArray(m.mandados.hechos)) m.mandados.hechos = []; return m.mandados; };

  const centro = mj.querySelector('[data-centro]') || mj;
  const arriba = document.createElement('div');
  arriba.className = 'mj-man-arriba';
  arriba.innerHTML = `
    <button type="button" class="mj-btn mj-man-chip" data-man="abrir" aria-haspopup="dialog" aria-expanded="false"><span aria-hidden="true">📦</span> ${u('Mandados de Granma', 'Granma’s errands')}</button>
    <div class="mj-car-barra mj-man-barra" data-man-barra role="group" aria-label="${u('Mandado', 'Errand')}" hidden>
      <span class="mj-car-flecha mj-man-flecha" data-man-flecha aria-hidden="true"><i></i></span>
      <p data-man-bt aria-live="polite"></p>
      <button type="button" class="mj-btn mj-sec mj-icono" data-man="abrir" aria-haspopup="dialog" aria-expanded="false" aria-label="${u('Ver el mandado', 'See the errand')}">📦</button>
    </div>`;
  centro.appendChild(arriba);

  const caja = document.createElement('div');
  caja.className = 'mj-mandados';
  caja.innerHTML = `
    <div class="mj-etiquetas" aria-hidden="true"><span class="mj-etq mj-man-meta" data-man-meta hidden></span></div>
    <button type="button" class="mj-btn mj-primario mj-pa-entrar mj-man-entregar" data-man="entregar" hidden></button>
    <div class="mj-pa-fondo" data-man-fondo hidden></div>
    <section class="mj-pa-hoja mj-man-hoja" data-man-hoja role="dialog" aria-modal="true" aria-labelledby="mj-man-ht" hidden>
      <header class="mj-pa-cabeza">
        <h2 id="mj-man-ht" data-man-ht></h2>
        <button type="button" class="mj-btn mj-icono" data-man="cerrar" aria-label="${u('Volver al camino', 'Back to the road')}">✕</button>
      </header>
      <p class="mj-pa-granma" data-man-granma aria-live="polite"></p>
      <div data-man-cuerpo></div>
      <p class="mj-pa-nota">${u('Lo que cumples se guarda en tu teléfono, con tu avance.', 'What you complete is saved on your phone, with your progress.')}</p>
    </section>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const chip = arriba.querySelector('.mj-man-chip'), barra = arriba.querySelector('[data-man-barra]'), barraT = arriba.querySelector('[data-man-bt]');
  const flecha = arriba.querySelector('[data-man-flecha]'), meta = $('[data-man-meta]'), btnEntregar = $('[data-man="entregar"]');
  const fondo = $('[data-man-fondo]'), hoja = $('[data-man-hoja]'), hojaT = $('[data-man-ht]'), hojaG = $('[data-man-granma]'), hojaC = $('[data-man-cuerpo]');

  let activo = null;          // { e: encargo, p: parada destino }
  let modo = null, volverA = null, puedeEntregar = false, cumplido = false;
  let ultBarra = '', ultAng = NaN, ultMeta = '';

  function posicion() {
    if (montado()) { const s = escena.siguiendo && escena.siguiendo(); if (s && Number.isFinite(s.x)) return { x: s.x, z: s.z, rumbo: Number(s.rumbo) || 0, v: Number(s.v) || 0 }; }
    return escena.posicion ? escena.posicion() : escena.estado(); // a pie, ella; si no, el vehículo
  }

  // ---- la hoja: la lista de encargos o la entrega
  function pintarLista() {
    const e = posicion(), hechos = avance().hechos, aqui = encargosDe(paradas, hechos);
    hojaT.textContent = `📦 ${u('Mandados de Granma', 'Granma’s errands')}`;
    hojaG.textContent = `👵 ${activo
      ? u(`Ahora llevas ${activo.e.cosa.es}; va a ${nombreP(activo.p)}. Cuando llegues, oríllate y entrégalo, mijo.`, `You’re carrying ${activo.e.cosa.en}; it goes to ${nombreP(activo.p)}. When you get there, pull over and hand it in, mijo.`)
      : u('Mijo, ¿me haces un mandado? Escoge uno y te digo a dónde llevarlo.', 'Mijo, will you run an errand for me? Pick one and I’ll tell you where to take it.')}`;
    const ya = new Set(hechos);
    const cumplidosAqui = aqui.filter((x) => ya.has(x.id)).length, total = ENCARGOS.filter((x) => ya.has(x.id)).length;
    let html = `<ul class="mj-man-lista">${aqui.map((x) => {
      const p = destinoDe(x, paradas, e), hecho = ya.has(x.id), lleva = activo && activo.e.id === x.id;
      return `<li${hecho ? ' data-hecho' : ''}>
        <div class="mj-man-que"><b>${esc(cosaDe(x))}</b><span>→ ${esc(nombreP(p))} · ${esc(textoMetros(distancia(e, p), idioma()))}</span>
          <span class="mj-man-encargo">${esc(u(x.encargo.es, x.encargo.en))}</span></div>
        ${lleva ? `<b class="mj-man-lleva">✓ ${esc(u('Lo llevas', 'On the way'))}</b>`
          : `<button type="button" class="mj-btn ${hecho ? 'mj-sec' : 'mj-primario'}" data-man-llevar="${esc(x.id)}">${hecho ? `✓ ${esc(u('Otra vez', 'Again'))}` : esc(u('Llevarlo', 'Take it'))}<span class="solo-lector"> ${esc(u(x.cosa.es, x.cosa.en))}</span></button>`}
      </li>`;
    }).join('')}</ul>`;
    const ahorro = alcancia(avance().domingo);
    html += `<p class="mj-man-cuenta">🏅 ${u(`Cumplidos aquí: ${cumplidosAqui} de ${aqui.length} · En total: ${total} de ${ENCARGOS.length}`, `Done here: ${cumplidosAqui} of ${aqui.length} · In total: ${total} of ${ENCARGOS.length}`)}</p>`;
    html += `<p class="mj-man-alcancia" data-man-alcancia><span aria-hidden="true">🐷</span> ${u(`Tu alcancía: ${pesos(ahorro)} de domingo`, `Your piggy bank: ${pesos(ahorro)} of allowance`)}</p>`;
    html += `<p class="mj-man-gastar">🍮 ${u('Con tu domingo puedes comprar dulces y jugar maquinitas en la Dulcería.', 'With your allowance you can buy candy and play arcade games at the Sweet shop.')}</p>`;
    html += tradicion(false);
    if (activo) html += `<button type="button" class="mj-btn mj-sec mj-car-terminar" data-man="dejar">${u('Dejar el mandado para después', 'Leave the errand for later')}</button>`;
    hojaC.innerHTML = html;
  }

  function pintarEntrega() {
    const { e } = activo, q = pregunta(e, tgt());
    cumplido = false;
    hojaT.textContent = `📦 ${u('¡Entregado!', 'Delivered!')}`;
    hojaG.textContent = `👵 ${u(e.gracias.es, e.gracias.en)}`;
    hojaC.innerHTML = `
      <h3 class="mj-pa-sub">${u('Palabras del mandado', 'Words from the errand')}</h3>
      <ul class="mj-pa-vocab">${e.palabras.map((w) => `<li><b lang="${tgt()}">${esc(Lt(w))}</b><span lang="${idioma()}">${esc(Ln(w))}</span></li>`).join('')}</ul>
      <div class="mj-man-pregunta" role="group" aria-labelledby="mj-man-q">
        <p id="mj-man-q"><b>${u('Para cerrar:', 'To finish:')}</b> ${esc(u(`¿Cómo se dice «${Ln(q.palabra)}» en inglés?`, `How do you say “${Ln(q.palabra)}” in Spanish?`))}</p>
        <div class="mj-man-opciones">${q.opciones.map((o) => `<button type="button" class="mj-btn mj-sec" lang="${tgt()}" data-man-op="${o.ok ? 1 : 0}">${esc(o.texto)}</button>`).join('')}</div>
      </div>
      <div class="mj-man-fin" data-man-fin hidden></div>`;
  }

  function terminarEntrega() {
    const { e, p } = activo, m = avance(), lista = m.hechos, primera = !lista.includes(e.id);
    // el domingo: Granma te lo da y va a tu alcancía; la primera vez que te lo da, te cuenta la tradición
    const dar = domingoPor(primera), estrena = !m.domingoVisto;
    m.domingo = alcancia(m.domingo) + dar; m.domingoVisto = true;
    if (primera) { lista.push(e.id); guardar(); ganarXP(XP_MANDADO); } else guardar();
    cumplido = true;
    hojaT.textContent = `📦 ${u('¡Mandado cumplido!', 'Errand done!')}`;
    hojaG.textContent = `👵 ${u('¡Eso, mijo! Así se hace un mandado: con cariño y sin prisa.', 'That’s it, mijo! That’s how you run an errand: with care and no rush.')}`;
    // quién llegó contigo (en línea): sale de las posiciones que la sala ya comparte
    let juntos = [];
    const c = cliente();
    if (c) {
      const inf = c.info ? c.info() : {};
      const ocultos = new Set((inf.jugadores || []).filter((j) => j.oculto).map((j) => j.n));
      juntos = enLaMesa({ parada: p, autos: c.autos, yo: inf.yo, ocultos, viajes: typeof c.viajes === 'function' ? c.viajes() : [], pies: c.pies || [] });
    }
    const fin = $('[data-man-fin]');
    fin.innerHTML = `
      <p class="mj-man-sello"><span aria-hidden="true">🏅</span> ${u('¡Mandado cumplido!', 'Errand done!')}${primera ? ` <small>+${XP_MANDADO} XP</small>` : ''}</p>
      <div class="mj-man-domingo" data-man-domingo>
        <p>👵 ${esc(u(alDarDomingo(e, dar, 'es'), alDarDomingo(e, dar, 'en')))}</p>
        <p class="mj-man-moneda"><span aria-hidden="true">🪙</span> +${pesos(dar)} · <span aria-hidden="true">🐷</span> ${u(`En tu alcancía: ${pesos(m.domingo)}`, `In your piggy bank: ${pesos(m.domingo)}`)}</p>
      </div>
      ${tradicion(estrena)}
      ${juntos.length ? `<p class="mj-pa-mesa">🚗 ${u('Llegaron contigo:', 'They arrived with you:')} ${esc(juntos.join(', '))}</p>` : ''}
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-primario" data-man="otro">📦 ${u('Otro mandado', 'Another errand')}</button>
        ${e.receta ? `<a class="mj-btn mj-sec" href="#/receta/${encodeURIComponent(e.receta)}">${u('Ver la receta', 'See the recipe')}</a>` : ''}
        <button type="button" class="mj-btn mj-sec" data-man="cerrar">${u('Volver al camino', 'Back to the road')}</button>
      </div>`;
    fin.hidden = false;
    fin.scrollIntoView({ block: 'nearest' });   // que se vea el sello y el domingo (sin animar el desplazamiento)
    activo = null;
    pintarArriba();
    fin.querySelector('[data-man="otro"]').focus({ preventScroll: true });
  }

  function responder(b) {
    if (cumplido || b.disabled) return;
    const ops = [...hojaC.querySelectorAll('[data-man-op]')];
    if (b.dataset.manOp === '1') {
      b.className = 'mj-btn mj-primario'; b.textContent = `✓ ${b.textContent}`;
      for (const o of ops) { o.disabled = true; if (o !== b) o.setAttribute('aria-disabled', 'true'); }
      terminarEntrega();
    } else {
      b.disabled = true; b.dataset.mal = '1';
      hojaG.textContent = `👵 ${u('Casi, mijo. Mira las palabras de arriba y vuelve a intentar, sin prisa.', 'Almost, mijo. Look at the words above and try again, no rush.')}`;
      const otra = ops.find((o) => !o.disabled);
      if (otra) otra.focus({ preventScroll: true });
    }
  }

  function abrir(m) {
    modo = m;
    if (hoja.hidden) volverA = document.activeElement;
    if (m === 'entrega') pintarEntrega(); else pintarLista();
    fondo.hidden = false; hoja.hidden = false; mj.dataset.mandado = '1';
    for (const b of arriba.querySelectorAll('[data-man="abrir"]')) b.setAttribute('aria-expanded', 'true');
    alAbrir(true);
    pintarBoton();
    hoja.scrollTop = 0;
    $('[data-man="cerrar"]').focus({ preventScroll: true });
  }
  function cerrar() {
    if (!modo) return;
    modo = null; cumplido = false; fondo.hidden = true; hoja.hidden = true; delete mj.dataset.mandado;
    for (const b of arriba.querySelectorAll('[data-man="abrir"]')) b.setAttribute('aria-expanded', 'false');
    alAbrir(false);
    pintarArriba(); pintarBoton();
    const v = !btnEntregar.hidden ? btnEntregar : volverA && volverA.isConnected && !volverA.closest('[hidden]') ? volverA : activo ? barra.querySelector('button') : chip;
    if (v) v.focus({ preventScroll: true });
  }
  function llevar(id) {
    const e = encargoDe(id), p = destinoDe(e, paradas, posicion());
    if (!e || !p) return;
    activo = { e, p };
    ultBarra = ''; ultMeta = '';
    cerrar();
  }
  function dejar() { activo = null; ultBarra = ''; pintarLista(); pintarArriba(); pintarBoton(); }

  // ---- arriba: el botón para abrir o la barra con la flecha
  function pintarArriba() {
    const hay = !!activo;
    if (chip.hidden !== hay) chip.hidden = hay;
    if (barra.hidden === hay) barra.hidden = !hay;
    if (!hay) { if (!meta.hidden) meta.hidden = true; ultBarra = ''; }
  }
  function pintarBoton() {
    const ver = !!activo && puedeEntregar && !modo;
    const txt = activo ? `📦 ${u(`Entregar: ${activo.e.cosa.es}`, `Hand in: ${activo.e.cosa.en}`)}` : '';
    if (btnEntregar.hidden === ver) btnEntregar.hidden = !ver;
    if (btnEntregar.textContent !== txt) btnEntregar.textContent = txt;
  }

  function alClic(ev) {
    const b = ev.target.closest('button, a');
    if (!b || !(caja.contains(b) || arriba.contains(b))) return;
    const m = b.dataset.man;
    if (m === 'abrir') abrir('lista');
    else if (m === 'cerrar') cerrar();
    else if (m === 'entregar') { if (activo && puedeEntregar) abrir('entrega'); }
    else if (m === 'dejar') dejar();
    else if (m === 'otro') { modo = 'lista'; pintarLista(); hoja.scrollTop = 0; $('[data-man="cerrar"]').focus({ preventScroll: true }); }
    else if (b.dataset.manLlevar) llevar(b.dataset.manLlevar);
    else if (b.dataset.manOp) responder(b);
  }
  const alTecla = (ev) => { if (ev.key === 'Escape' && modo) { ev.preventDefault(); ev.stopPropagation(); cerrar(); } };
  caja.addEventListener('click', alClic);
  arriba.addEventListener('click', alClic);
  fondo.addEventListener('click', cerrar);
  document.addEventListener('keydown', alTecla, true);
  pintarArriba();

  // ---- cada cuadro: la flecha, los metros, el banderín y el botón para entregar
  function cuadro() {
    const e = posicion();
    if (!e || !Number.isFinite(e.x)) return;
    const antes = puedeEntregar;
    puedeEntregar = !!activo && listoParaEntregar(activo.p, e.x, e.z, escena.aPie && escena.aPie() ? 0 : Number(e.v) || 0); // a pie se entrega aunque vaya trotando
    if (antes !== puedeEntregar) pintarBoton();
    if (!activo) return;
    const d = distancia(e, activo.p), m = textoMetros(d, idioma());
    const txt = `${cosaDe(activo.e)} → ${nombreP(activo.p)} · ${puedeEntregar || d < 12 ? u('¡aquí es!', 'this is it!') : m}`;
    if (txt !== ultBarra) { ultBarra = txt; barraT.textContent = txt; }
    const ang = rumboHacia(e, activo.p);   // con «!(… <= …)» la primera vez (ultAng = NaN) también se pone
    if (!(Math.abs(ang - ultAng) <= 0.01)) { ultAng = ang; flecha.firstElementChild.style.transform = `rotate(${ang.toFixed(3)}rad)`; }
    // el banderín sobre la parada (cuando está a menos de 600 m y se ve en la pantalla)
    const q = d < 600 ? escena.aPantalla(activo.p.x, 6.5, activo.p.z) : null;
    if (q) {
      const t = `📦 ${m}`;
      if (t !== ultMeta) { ultMeta = t; meta.textContent = t; }
      meta.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      if (meta.hidden) meta.hidden = false;
    } else if (!meta.hidden) meta.hidden = true;
  }

  return {
    cuadro,
    /** La parada del mandado cede su botón «Bajarse» mientras falta entregar ahí. */
    cede: (p) => !!(activo && p && activo.p.id === p.id),
    destino: () => (activo ? activo.p.id : null),
    destruir() {
      if (modo) { modo = null; delete mj.dataset.mandado; alAbrir(false); }
      caja.removeEventListener('click', alClic);
      arriba.removeEventListener('click', alClic);
      fondo.removeEventListener('click', cerrar);
      document.removeEventListener('keydown', alTecla, true);
      arriba.remove(); caja.remove();
    },
  };
}
