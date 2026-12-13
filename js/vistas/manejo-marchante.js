// Manejar: «La lotería del marchante» en la Fonda del mercado (SPEC-manejo-marchante). El marchante canta lo que vende en el idioma que
// aprendes (escrito y, si la voz está prendida, hablado) y tú lo buscas en tu tabla de 3×3. La lógica vive en `../manejo/marchante.js` y los
// dibujos en `../manejo/marchante-dibujos.js`; aquí se pinta la tabla, se leen los toques y se cobra la ficha (la de las maquinitas).
//
// Movimiento: la carta nueva y lo que dice el marchante entran con opacidad (140 ms); el frijolito cae en 160 ms (es la respuesta a tu toque)
// y el grito de ¡Lotería!, que sale una o dos veces por partida, en 220 ms. Solo `transform` y `opacity`, todo dentro de
// `prefers-reduced-motion:no-preference`. La barra del tiempo es el reloj del juego. Con la pestaña oculta se pausa; Escape pausa y luego sale.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { comoJugar, meterFicha, anotarPuntos, guardado, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { MARCHANTE_TXT, LINEAS, producto, dicho, crearMarchante, pasoMarchante, tocar, noTengo, alTerminarMarchante } from '../manejo/marchante.js';
import { DIBUJOS, FRIJOL, MARCHANTE_SVG } from '../manejo/marchante-dibujos.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
/** El pregón con la puntuación de cada idioma: «¡Las flores!» en español y "The flowers!" en inglés. */
const pregon = (t) => { const T = t.charAt(0).toUpperCase() + t.slice(1); return meta() === 'es' ? `¡${T}!` : `${T}!`; };
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const svg = (dentro, caja = 48) => `<svg viewBox="0 0 ${caja} ${caja}" aria-hidden="true" focusable="false">${dentro}</svg>`;
const fichaTexto = (como) => (como === 'domingo' ? u(`Ficha: $${PRECIO_FICHA} de tu domingo`, `Token: $${PRECIO_FICHA} from your allowance`)
  : como === 'regalo' ? u('Hoy Granma te regala una ficha', 'Today Granma gives you a free token') : u('Sin fichas por hoy', 'No tokens left today'));

/** Lo que va en la hoja de la Fonda del mercado: el juego, cómo se juega, la ficha y tu mejor marca. */
export function seccionMarchante() {
  const rec = guardado(manejo()).records.marchante, como = comoJugar(manejo(), fechaLocal());
  return `<h3 class="mj-pa-sub">🎴 ${esc(u(MARCHANTE_TXT.nombre.es, MARCHANTE_TXT.nombre.en))}</h3>
    <ul class="mj-pa-maq"><li style="--maq:#2f6f4e">
      <span class="mj-pa-dulce-ico" aria-hidden="true">🎴</span>
      <div class="mj-pa-plato"><b>${esc(u('Lotería rápida del mercado', 'Quick market lotería'))}</b>
        <span class="mj-pa-resumen">${esc(u(MARCHANTE_TXT.como.es, MARCHANTE_TXT.como.en))}</span>
        <span class="mj-pa-resumen">🏆 ${rec ? u(`Tu mejor marca: ${rec}`, `Your best: ${rec}`) : u('Todavía sin marca', 'No record yet')}</span></div>
      <button type="button" class="mj-btn mj-primario" data-pa-mar="jugar">🎴 ${u('Jugar', 'Play')}<span class="solo-lector"> ${esc(u(MARCHANTE_TXT.nombre.es, MARCHANTE_TXT.nombre.en))}</span></button>
    </li></ul>
    <p class="mj-pa-nota">🪙 ${fichaTexto(como)}. ${u('Ganar da puntos, no dinero.', 'Winning gives points, not money.')}</p>`;
}

/** La lotería del marchante: una pantalla encima del juego. `alCerrar()` devuelve a qué botón regresa el foco. → { abrir(volverA), abierta(), destruir() } */
export function montarMarchante({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-mar';
  caja.hidden = true;
  caja.style.setProperty('--maq', '#2f6f4e');
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-mar-t');
  caja.innerHTML = `
    <div class="mj-maq-gabinete mj-mar-gab">
      <header class="mj-maq-marquesina">
        <h2 id="mj-mar-t">🎴 ${esc(u(MARCHANTE_TXT.nombre.es, MARCHANTE_TXT.nombre.en))}</h2>
        <span class="mj-mar-marq-btn">
          <button type="button" class="mj-btn mj-icono" data-mar="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-mar="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <div class="mj-maq-hud" data-mar-hud></div>
      <div class="mj-mar-puesto">
        <div class="mj-mar-globo">
          <p class="mj-mar-canta" data-mar-canta aria-live="assertive"></p>
          <button type="button" class="mj-btn mj-icono mj-mar-otra" data-mar="otra" aria-label="${u('Oír otra vez', 'Hear it again')}" hidden>🔊</button>
          <div class="mj-mar-tiempo" aria-hidden="true"><span data-mar-tiempo></span></div>
        </div>
        <div class="mj-mar-abajo">
          <span class="mj-mar-quien" aria-hidden="true">${svg(MARCHANTE_SVG, 64)}</span>
          <p class="mj-mar-dice" data-mar-dice role="status" aria-live="polite"></p>
        </div>
      </div>
      <div class="mj-mar-tabla" data-mar-tabla>
        <div class="mj-mar-mesa">
          <div class="mj-mar-cuadro"><div class="mj-mar-cartas" data-mar-cartas role="group" aria-label="${u('Tu tabla', 'Your board')}"></div>
            <p class="mj-mar-grito" data-mar-grito aria-hidden="true" hidden>¡Lotería!</p></div>
          <button type="button" class="mj-btn mj-sec mj-mar-no" data-mar="notengo"><span aria-hidden="true">🙅</span> <span><b lang="${meta()}">${esc(Lt({ es: 'No lo tengo', en: 'I don’t have it' }))}</b><span class="mj-mar-nat" lang="${nativo()}">${esc(Ln({ es: 'No lo tengo', en: 'I don’t have it' }))}</span></span></button>
        </div>
      </div>
      <div class="mj-maq-portada mj-mar-portada" data-mar-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-mar-hud]'), canta = $('[data-mar-canta]'), barra = $('[data-mar-tiempo]'), dice = $('[data-mar-dice]'), cartas = $('[data-mar-cartas]');
  const tabla = $('[data-mar-tabla]'), portada = $('[data-mar-portada]'), grito = $('[data-mar-grito]'), btnOtra = $('[data-mar="otra"]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 57, hudTxt = '', tGrito = 0;
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const bloquear = () => { tabla.inert = !corre || pausa; };

  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false;
    caja.hidden = false;
    canta.innerHTML = ''; dice.textContent = ''; cartas.innerHTML = ''; grito.hidden = true; btnOtra.hidden = true;
    barra.style.transform = 'scaleX(1)'; delete barra.dataset.poca;
    pintarHud();
    pintarPortada('inicio');
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-mar="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(MARCHANTE_TXT.granma.es, MARCHANTE_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(MARCHANTE_TXT.como.es, MARCHANTE_TXT.como.en))}</p>
        ${conVoz() ? '' : `<p class="mj-maq-como">🔇 ${u('Con la voz prendida (arriba), el marchante canta en voz alta.', 'With the voice on (top), the vendor calls out loud.')}</p>`}${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo.', 'Paused. I’ll wait right here, mijo.')}</p>
        <button type="button" class="mj-btn mj-primario" data-mar="seguir">▶ ${u('Seguir', 'Resume')}</button></div>`;
    } else {
      const d = alTerminarMarchante(fin.puntos, fin.nuevo, fin.tablas, fin.aciertos);
      const pal = st.aprendidas.map(producto).filter(Boolean).slice(0, 12);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-mar-fin' : ''}"><div class="mj-mar-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)}${fin.tablas ? ` · 🎴 ${u(`Tablas llenas: ${fin.tablas}`, `Full boards: ${fin.tablas}`)}` : ''}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-mar="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-mar-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w.sola)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-mar="jugar"], [data-mar="seguir"], [data-mar="salir"]') || $('[data-mar="salir"]');
    b.focus({ preventScroll: true });
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'triangle', 0.06); sfx(659, 0.12, 0.08, 'triangle', 0.06);
    st = crearMarchante(semilla++);
    portada.hidden = true; portada.innerHTML = ''; dice.textContent = ''; grito.hidden = true; tGrito = 0;
    corre = true; pausa = false; bloquear();
    atenderEventos(); pintarHud();
    const c = cartas.querySelector('button'); if (c) c.focus({ preventScroll: true });
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); bloquear(); callar();
    const m = manejo(), a = anotarPuntos(m, 'marchante', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, tablas: st.tablas, aciertos: st.aciertos });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    const c = cartas.querySelector('button:not([data-puesta])') || $('[data-mar="notengo"]'); c.focus({ preventScroll: true });
    if (st.carta) cantar(st.carta);
  }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar();
    caja.hidden = true; st = null; bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- pintar
  const nombreDe = (p) => Ln(p.sola);
  function pintarTabla() {
    const dentro = cartas.contains(document.activeElement);
    cartas.innerHTML = st.tabla.map((id, i) => { const p = producto(id);
      return `<button type="button" class="mj-mar-carta" data-mar-i="${i}" aria-label="${esc(nombreDe(p))}">${svg(DIBUJOS[id])}<span class="mj-mar-nombre" lang="${meta()}" hidden>${esc(Lt(p.sola))}</span></button>`; }).join('');
    if (dentro) cartas.querySelector('button').focus({ preventScroll: true });
  }
  const cartaEl = (i) => cartas.querySelector(`[data-mar-i="${i}"]`);
  function limpiarSenas() { for (const b of cartas.querySelectorAll('[data-mal], [data-era]')) { delete b.dataset.mal; delete b.dataset.era; } }
  function poner(i) {
    const b = cartaEl(i), p = producto(st.tabla[i]);
    if (!b || b.dataset.puesta) return;
    b.dataset.puesta = '1'; b.setAttribute('aria-disabled', 'true');
    b.setAttribute('aria-label', `${nombreDe(p)}: ${u('con su frijolito', 'marked with a bean')}`);
    b.insertAdjacentHTML('beforeend', `<span class="mj-mar-frijol" aria-hidden="true">${svg(FRIJOL)}</span>`);
    b.querySelector('.mj-mar-nombre').hidden = false;
  }
  function cantar(id) { if (conVoz()) decir(Lt(producto(id)), meta(), 'marchante'); }
  function pintarCarta(e) {
    const p = producto(e.id);
    canta.innerHTML = `<b lang="${meta()}">${esc(pregon(Lt(p)))}</b><span class="mj-mar-nat" lang="${nativo()}" data-mar-ayuda${e.ayuda ? '' : ' hidden'}>${esc(Ln(p))}</span>`;
    canta.classList.remove('mj-mar-entra'); void canta.offsetWidth; canta.classList.add('mj-mar-entra');
    btnOtra.hidden = !conVoz();
    barra.style.transform = 'scaleX(1)'; delete barra.dataset.poca;
    limpiarSenas();
    if (conVoz()) cantar(e.id); else sfx(880, 0.05, 0, 'triangle', 0.04);
  }
  const ensenar = () => { const a = canta.querySelector('[data-mar-ayuda]'); if (a) a.hidden = false; }; // al responder se ve la traducción
  function decirle(d, tono, mas = '') {
    dice.innerHTML = d ? `<span lang="${meta()}">${esc(Lt(d))}</span> <small lang="${nativo()}">${esc(Ln(d))}</small>${mas}` : '';
    dice.dataset.tono = tono;
    dice.classList.remove('mj-mar-entra'); void dice.offsetWidth; dice.classList.add('mj-mar-entra');
  }
  function pintarHud() {
    const s = st || { t: 0, dur: 90, puntos: 0, racha: 0, tablas: 0 };
    const quedan = Math.max(0, Math.ceil(s.dur - s.t));
    const txt = `<span>⭐ <b>${s.puntos}</b></span><span>⏱ <b>${quedan}</b> s</span>${s.tablas ? `<span>🎴 <b>${s.tablas}</b></span>` : ''}${s.racha >= 3 ? `<span class="mj-maq-racha">🔥 ×${s.racha}</span>` : ''}`;
    if (txt !== hudTxt) { hudTxt = txt; hud.innerHTML = txt; }
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoMarchante(st, dt);
    atenderEventos();
    if (!corre) return;
    if (st.carta !== null) {
      const f = Math.max(0, st.tCarta / st.tCartaTotal);
      barra.style.transform = `scaleX(${f.toFixed(3)})`;
      if (f < 0.3) barra.dataset.poca = '1'; else delete barra.dataset.poca;
    }
    if (tGrito > 0 && (tGrito -= dt) <= 0) grito.hidden = true;
    pintarHud();
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    const ev = st.eventos.splice(0);
    for (const e of ev) {
      if (e.tipo === 'tabla') pintarTabla();
      else if (e.tipo === 'carta') pintarCarta(e);
      else if (e.tipo === 'bien') {
        ensenar();
        if (e.i >= 0) poner(e.i);
        for (const k of e.lineas) for (const c of LINEAS[k]) cartaEl(c).dataset.linea = '1';
        const d = e.loteria ? dicho({ tipo: 'loteria', id: e.id }) : e.lineas.length ? dicho({ tipo: 'linea', id: e.id }) : dicho(e, st.aciertos);
        decirle(d, 'bien', ` <b>+${e.premio}</b>`);
        if (e.loteria) { grito.hidden = false; tGrito = 2; grito.classList.remove('mj-mar-grita'); void grito.offsetWidth; grito.classList.add('mj-mar-grita');
          sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(988, 0.1, 0.2, 'triangle', 0.08); sfx(1319, 0.3, 0.3, 'triangle', 0.08);
          if (conVoz()) decir('¡Lotería!', 'es', 'marchante');
        } else if (e.lineas.length) { sfx(784, 0.08, 0, 'triangle', 0.07); sfx(988, 0.08, 0.08, 'triangle', 0.07); sfx(1175, 0.16, 0.16, 'triangle', 0.07); }
        else { sfx(784, 0.07, 0, 'triangle', 0.06); sfx(1047, 0.1, 0.07, 'triangle', 0.06); }
      } else if (e.tipo === 'mal' || e.tipo === 'paso') {
        ensenar();
        if (e.tipo === 'mal' && e.i >= 0) cartaEl(e.i).dataset.mal = '1';
        if (e.donde >= 0) cartaEl(e.donde).dataset.era = '1';
        decirle(dicho(e), 'mal');
        sfx(e.tipo === 'mal' ? 330 : 262, 0.14, 0, 'sine', 0.06);
      } else if (e.tipo === 'nada') { ensenar(); decirle(null, 'bien'); }
      else if (e.tipo === 'fin') acabar();
    }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const a = b.dataset.mar;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
    else if (!corre || pausa) return;
    else if (a === 'otra') { if (st.carta) cantar(st.carta); }
    else if (b.dataset.marI) { tocar(st, +b.dataset.marI); atenderEventos(); pintarHud(); }
    else if (a === 'notengo') { noTengo(st); atenderEventos(); pintarHud(); }
  }
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (!corre || pausa || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (/^[1-9]$/.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); tocar(st, +ev.key - 1); atenderEventos(); pintarHud(); }
    else if (ev.key === '0' || ev.key === 'n' || ev.key === 'N') { ev.preventDefault(); ev.stopPropagation(); noTengo(st); atenderEventos(); pintarHud(); }
  }
  const alOcultar = () => { if (document.hidden) pausar(); };
  caja.addEventListener('click', alClic);
  window.addEventListener('keydown', alTecla, true);
  document.addEventListener('visibilitychange', alOcultar);

  return {
    abrir,
    abierta: () => !caja.hidden,
    destruir() {
      corre = false; cancelAnimationFrame(raf); callar();
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
