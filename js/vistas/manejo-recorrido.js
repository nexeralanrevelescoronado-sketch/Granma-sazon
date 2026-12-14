// Manejar: los recorridos guiados de Granma (SPEC-manejo-recorrido).
//
// Cómo se usa: en el panel de inicio está «🧭 Recorridos de Granma». Se abre la lista (por ejemplo «Del valle al pueblo»: zona
// arqueológica → pueblo mágico) y al tocar «Empezar» te lleva al primer lugar. Al empezar a manejar, Granma presenta el tramo; arriba
// queda una barra con el tramo y sus paradas (✓ las que ya viste). En cada parada del tramo, al bajarte, Granma cuenta una cosita y deja
// una palabra en los dos idiomas. Con todas vistas, la barra ofrece «Seguir» al siguiente lugar (y la llegada de la carretera también);
// al llegar ahí, el recorrido sigue solo. En la última parada se termina: Granma se despide y repasa las palabras.
//
// Al terminar, Granma manda una postal (parte S ter, `postal.js`) que también queda en el álbum del pasaporte.
//
// No manda datos nuevos: el avance se guarda en el teléfono (`S.manejo.recorridos`), con el resto del avance del juego.
// Movimiento: la barra y las hojas entran como las de los mandados (opacidad y 6-8 px, 200-220 ms) y solo si se permite; nada más se mueve.
import { u, Lt, Ln, estado, guardar, ganarXP, tgt } from '../state.js';
import { mundoDe } from '../manejo/mundos.js';
import { tipoDe } from '../manejo/paradas.js';
import { libro, actual, empezar, dejar, llegarA, oir, lista, palabrasDe } from '../manejo/recorridos.js';
import { fechaLocal } from '../util.js';
import { postalHTML, voltearPostal } from './postal.js';

const XP_RECORRIDO = 20;   // la primera vez que se termina cada recorrido
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idioma = () => u('es', 'en');
/** La ruta de un lugar del catálogo (los recorridos solo usan lugares con ruta propia). */
export const rutaLugar = (id) => (id === 'ciudad' ? '#/manejar' : id === 'mar' ? '#/manejar/mar' : `#/manejar/mundo/${encodeURIComponent(id)}`);
const nombreL = (id) => { const m = mundoDe(id); return m ? `${m.icono} ${u(m.nombre.es, m.nombre.en)}` : id; };
const nombreP = (tipo) => { const t = tipoDe(tipo); return t ? `${t.icono} ${u(t.nombre.es, t.nombre.en)}` : tipo; };
const T = (o) => u(o.es, o.en);

/**
 * @param {{ mj:HTMLElement, lugar:string, hablar(texto:string):void, jugando?:()=>boolean, alAbrir?(si:boolean):void }} op
 * @returns {{ abrirLista():void, extra(p:object):object|null, alCerrarParada():void, presentar():void,
 *   enLlegada():{ listo:boolean, texto:string, href?:string, boton?:string }|null, destruir():void }}
 */
export function montarRecorrido({ mj, lugar, hablar = () => {}, jugando = () => false, alAbrir = () => {} }) {
  const S = estado();
  const m = () => S.manejo || (S.manejo = {});
  libro(m());
  // llegaste al lugar del tramo que sigue: el recorrido avanza solo
  let presentado = false;
  if (llegarA(m(), lugar)) guardar();

  const centro = mj.querySelector('[data-centro]') || mj;
  const barra = document.createElement('div');
  barra.className = 'mj-car-barra mj-rec-barra';
  barra.setAttribute('role', 'group');
  barra.setAttribute('aria-label', u('Recorrido de Granma', 'Granma’s trip'));
  barra.hidden = true;
  barra.innerHTML = `
    <p data-rec-bt></p>
    <a class="mj-btn mj-primario" data-rec-ir hidden></a>
    <button type="button" class="mj-btn mj-sec mj-icono" data-rec="lista" aria-haspopup="dialog" aria-expanded="false" aria-label="${u('Ver el recorrido', 'See the trip')}">🧭</button>`;
  centro.appendChild(barra);
  const barraT = barra.querySelector('[data-rec-bt]'), barraIr = barra.querySelector('[data-rec-ir]');

  const caja = document.createElement('div');
  caja.className = 'mj-recorrido';
  caja.innerHTML = `
    <div class="mj-pa-fondo" data-rec-fondo hidden></div>
    <section class="mj-pa-hoja mj-rec-hoja" data-rec-hoja role="dialog" aria-modal="true" aria-labelledby="mj-rec-ht" hidden>
      <header class="mj-pa-cabeza">
        <h2 id="mj-rec-ht" data-rec-ht></h2>
        <button type="button" class="mj-btn mj-icono" data-rec="cerrar" aria-label="${u('Cerrar', 'Close')}">✕</button>
      </header>
      <p class="mj-pa-granma" data-rec-granma></p>
      <div data-rec-cuerpo></div>
      <p class="mj-pa-nota">${u('Tu avance en los recorridos se guarda en tu teléfono.', 'Your trip progress is saved on your phone.')}</p>
    </section>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const fondo = $('[data-rec-fondo]'), hoja = $('[data-rec-hoja]'), hojaT = $('[data-rec-ht]'), hojaG = $('[data-rec-granma]'), hojaC = $('[data-rec-cuerpo]');
  let modo = null, volverA = null, fin = null;   // fin: { rec, primeraVez } esperando a que se cierre la parada

  // ---- la barra de arriba
  function pintarBarra() {
    const c = actual(m());
    if (!c) { barra.hidden = true; return; }
    let txt, ir = null, lector = '';
    if (c.lugar === lugar) {
      // corto para que quepa en la barra: solo los iconos de las paradas (los nombres los lee el lector de pantalla y están en la lista)
      const tipos = Object.keys(c.tramo.paradas), icono = (t) => (tipoDe(t) || {}).icono || '';
      txt = c.listo ? `🧭 ${u('¡Tramo listo!', 'Leg done!')}` : `🧭 ${u(`Tramo ${c.i + 1} de ${c.n}`, `Leg ${c.i + 1} of ${c.n}`)} · ${tipos.map((t) => `${c.oidas.includes(t) ? '✓' : '○'}${icono(t)}`).join(' ')}`;
      lector = `${u(`Tramo ${c.i + 1} de ${c.n}`, `Leg ${c.i + 1} of ${c.n}`)}: ${tipos.map((t) => `${nombreP(t)} ${c.oidas.includes(t) ? u('(ya)', '(done)') : u('(falta)', '(to do)')}`).join(', ')}`;
      if (c.listo && c.siguiente) ir = { href: rutaLugar(c.siguiente), texto: `${u('Seguir:', 'Go on:')} ${nombreL(c.siguiente)}` };
    } else {
      const donde = c.listo && c.siguiente ? c.siguiente : c.lugar;
      txt = `🧭 ${u(`Tu recorrido sigue en ${nombreL(donde)}`, `Your trip goes on at ${nombreL(donde)}`)}`;
      ir = { href: rutaLugar(donde), texto: u('Ir', 'Go') };
    }
    if (barraT.dataset.t !== txt + lector) { barraT.dataset.t = txt + lector; barraT.textContent = txt; if (lector) { const sl = document.createElement('span'); sl.className = 'solo-lector'; sl.textContent = ` ${lector}`; barraT.appendChild(sl); } }
    barraIr.hidden = !ir;
    if (ir) { barraIr.setAttribute('href', ir.href); barraIr.textContent = ir.texto; }
    barra.hidden = false;
  }

  // ---- la hoja: la lista de recorridos o el final
  function pintarLista() {
    const filas = lista(m()), c = actual(m());
    hojaT.textContent = `🧭 ${u('Recorridos de Granma', 'Granma’s trips')}`;
    hojaG.textContent = `👵 ${c
      ? u(`Vamos en «${c.rec.nombre.es}», mijo: tramo ${c.i + 1} de ${c.n}. Cuando quieras seguimos.`, `We’re on “${c.rec.nombre.en}”, mijo: leg ${c.i + 1} of ${c.n}. We’ll go on whenever you like.`)
      : u('¿Nos vamos de paseo, mijo? Escoge un recorrido y en cada parada te cuento una cosita.', 'Shall we go for a drive, mijo? Pick a trip and at every stop I’ll tell you a little something.')}`;
    let html = `<ul class="mj-man-lista mj-rec-lista">${filas.map(({ rec, hecho, activo, tramo }) => {
      const cadena = rec.tramos.map((t) => nombreL(t.lugar)).join(' → ');
      const boton = activo ? `<button type="button" class="mj-btn mj-primario" data-rec-seguir="${esc(rec.id)}">${esc(u('Seguir', 'Go on'))}<span class="solo-lector"> ${esc(T(rec.nombre))}</span></button>`
        : `<button type="button" class="mj-btn ${hecho ? 'mj-sec' : 'mj-primario'}" data-rec-empezar="${esc(rec.id)}">${hecho ? `✓ ${esc(u('Otra vez', 'Again'))}` : esc(u('Empezar', 'Start'))}<span class="solo-lector"> ${esc(T(rec.nombre))}</span></button>`;
      return `<li${hecho ? ' data-hecho' : ''}>
        <div class="mj-man-que"><b><span aria-hidden="true">${rec.icono}</span> ${esc(T(rec.nombre))}</b><span>${esc(cadena)}</span>
          <span class="mj-man-encargo">${esc(T(rec.descripcion))}</span>
          ${activo ? `<span class="mj-rec-va">${esc(u(`En camino: tramo ${tramo + 1} de ${rec.tramos.length}`, `On the way: leg ${tramo + 1} of ${rec.tramos.length}`))}</span>` : ''}</div>
        ${boton}
      </li>`;
    }).join('')}</ul>`;
    const hechos = filas.filter((f) => f.hecho).length;
    html += `<p class="mj-man-cuenta">🏅 ${u(`Recorridos terminados: ${hechos} de ${filas.length}`, `Trips finished: ${hechos} of ${filas.length}`)}</p>`;
    if (c) html += `<button type="button" class="mj-btn mj-sec mj-car-terminar" data-rec="dejar">${u('Dejar el recorrido para después', 'Leave the trip for later')}</button>`;
    hojaC.innerHTML = html;
  }
  function pintarFin() {
    const { rec, primeraVez } = fin;
    hojaT.textContent = `🏁 ${T(rec.nombre)}`;
    hojaG.textContent = `👵 ${T(rec.despedida)}`;
    hojaC.innerHTML = `
      <p class="mj-man-sello"><span aria-hidden="true">🧭</span> ${u('¡Recorrido terminado!', 'Trip finished!')}${primeraVez ? ` <small>+${XP_RECORRIDO} XP</small>` : ''}</p>
      <h3 class="mj-pa-sub">📮 ${primeraVez ? u('Granma te mandó una postal', 'Granma sent you a postcard') : u('Tu postal de este recorrido', 'Your postcard from this trip')}</h3>
      ${postalHTML(rec, { uid: `fin-${rec.id}`, fecha: libro(m()).fechas[rec.id] || null, llega: primeraVez })}
      <h3 class="mj-pa-sub">${u('Palabras del recorrido', 'Words from the trip')}</h3>
      <ul class="mj-pa-vocab">${palabrasDe(rec).map((w) => `<li><b lang="${tgt()}">${esc(Lt(w))}</b><span lang="${idioma()}">${esc(Ln(w))}</span></li>`).join('')}</ul>
      <div class="mj-av-botones">
        <a class="mj-btn mj-primario" href="#/pasaporte">📘 ${u('Mi pasaporte', 'My passport')}</a>
        <button type="button" class="mj-btn mj-sec" data-rec="lista">🧭 ${u('Otro recorrido', 'Another trip')}</button>
        <button type="button" class="mj-btn mj-sec" data-rec="cerrar">${u('Seguir paseando', 'Keep driving')}</button>
      </div>`;
  }
  function abrir(cual) {
    if (hoja.hidden) volverA = document.activeElement;
    modo = cual;
    if (cual === 'fin') pintarFin(); else pintarLista();
    fondo.hidden = false; hoja.hidden = false; mj.dataset.recorrido = '1';
    barra.querySelector('[data-rec="lista"]').setAttribute('aria-expanded', 'true');
    alAbrir(true);
    hoja.scrollTop = 0;
    (hoja.querySelector('[data-rec-cuerpo] .mj-btn') || $('[data-rec="cerrar"]')).focus({ preventScroll: true });
  }
  function cerrar() {
    if (!modo) return;
    if (modo === 'fin') fin = null;
    modo = null; fondo.hidden = true; hoja.hidden = true; delete mj.dataset.recorrido;
    barra.querySelector('[data-rec="lista"]').setAttribute('aria-expanded', 'false');
    alAbrir(false);
    pintarBarra();
    const v = volverA && volverA.isConnected && !volverA.closest('[hidden]') ? volverA : null;
    if (v) v.focus({ preventScroll: true });
  }
  /** Ir al lugar de un tramo: si ya estás ahí, se queda y Granma presenta el tramo. */
  function irA(destino) {
    guardar();
    if (destino === lugar) { cerrar(); presentado = false; pintarBarra(); if (jugando()) presentar(); return; }
    cerrar();
    location.hash = rutaLugar(destino);
  }
  function presentar() {
    if (presentado) return;
    const c = actual(m());
    if (!c || c.lugar !== lugar || c.oidas.length) return;
    presentado = true;
    hablar(`👵 ${T(c.tramo.intro)}`);
  }

  function alClic(ev) {
    const b = ev.target.closest('button, a');
    if (!b || !(caja.contains(b) || barra.contains(b))) return;
    if (b.hasAttribute('data-postal-voltear')) { voltearPostal(b); return; }
    const r = b.dataset.rec;
    if (r === 'lista') { if (modo === 'fin') fin = null; abrir('lista'); }
    else if (r === 'cerrar') cerrar();
    else if (r === 'dejar') { dejar(m()); guardar(); pintarLista(); pintarBarra(); $('[data-rec="cerrar"]').focus({ preventScroll: true }); }
    else if (b.dataset.recEmpezar) { const l = empezar(m(), b.dataset.recEmpezar); if (l) irA(l); }
    else if (b.dataset.recSeguir) { const c = actual(m()); if (c) irA(c.listo && c.siguiente ? c.siguiente : c.lugar); }
  }
  const alTecla = (ev) => { if (ev.key === 'Escape' && modo) { ev.preventDefault(); ev.stopPropagation(); cerrar(); } };
  caja.addEventListener('click', alClic);
  barra.addEventListener('click', alClic);
  fondo.addEventListener('click', cerrar);
  document.addEventListener('keydown', alTecla, true);
  pintarBarra();

  return {
    abrirLista: () => abrir('lista'),
    /** Los tipos de parada que faltan en este lugar para el tramo que va (para el minimapa); vacío si el tramo es de otro lugar. */
    pendientes() { const c = actual(m()); return c && c.lugar === lugar && !c.listo ? c.faltan.slice() : []; },
    presentar,
    /** Para la hoja de la parada: la cosita de Granma si esta parada es del tramo que va (y la marca como vista). */
    extra(p) {
      const r = p && oir(m(), lugar, p.tipo, fechaLocal());
      if (!r) return null;
      if (r.fin) { fin = { rec: r.fin, primeraVez: r.primeraVez }; if (r.primeraVez) ganarXP(XP_RECORRIDO); }
      if (r.nueva || r.fin) guardar();
      pintarBarra();
      return { texto: `👵 ${T(r.cosita)}`, palabra: r.cosita.palabra };
    },
    /** Al cerrar la hoja de la parada: si con ella se terminó el recorrido, Granma se despide. */
    alCerrarParada() { if (fin && !modo) abrir('fin'); },
    /** Para la llegada de una carretera del recorrido: seguir al siguiente lugar o cuánto falta. */
    enLlegada() {
      const c = actual(m());
      if (!c || c.lugar !== lugar) return null;
      if (c.listo && c.siguiente) return { listo: true, texto: u('Granma ya te contó todo en este tramo.', 'Granma already told you everything on this leg.'), href: rutaLugar(c.siguiente), boton: `🧭 ${u('Seguir el recorrido:', 'Go on with the trip:')} ${nombreL(c.siguiente)}` };
      if (c.listo) return null;
      return { listo: false, texto: u(`Para seguir el recorrido, bájate en: ${c.faltan.map(nombreP).join(', ')}.`, `To go on with the trip, stop at: ${c.faltan.map(nombreP).join(', ')}.`) };
    },
    destruir() {
      if (modo) { modo = null; delete mj.dataset.recorrido; alAbrir(false); }
      caja.removeEventListener('click', alClic);
      barra.removeEventListener('click', alClic);
      fondo.removeEventListener('click', cerrar);
      document.removeEventListener('keydown', alTecla, true);
      barra.remove(); caja.remove();
    },
  };
}
