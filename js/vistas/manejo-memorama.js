// Manejar: «El memorama de Granma», la sexta maquinita de la Dulcería (SPEC-manejo-memorama). Un memorama propio para aprender las
// palabras del mercado en los dos idiomas: tres rondas (dibujo con dibujo, dibujo con palabra y español con inglés), sin reloj y sin
// perder. La pantalla es todo el gabinete, como «Brincos por el mandado» y «¡Fuera, traviesos!» (comparte su armazón: `.mj-bri-*`), pero
// aquí no hay lienzo: cada carta es un botón de verdad, así que se juega igual con el dedo, con el ratón, con el teclado y con lector de
// pantalla. La lógica vive en `../manejo/memorama.js`; aquí se pinta la mesa, se leen los toques y se cobra la ficha.
//
// Mandos: tocar una carta la voltea. En computadora: Tab o las flechas para moverse entre cartas y Enter o la barra para voltear.
// 👀 echa un ojito (una vez por ronda), ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale.
// Movimiento: la carta se voltea en 260 ms (solo `transform`), el botón responde en 100 ms y la palomita del par entra en 200 ms. Con
// «reducir movimiento» nada gira: la carta cambia de cara al instante y todo se ve completo.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { juegoDe, comoJugar, meterFicha, anotarPuntos, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { producto } from '../manejo/marchante.js';
import { DIBUJOS } from '../manejo/marchante-dibujos.js';
import { MEMORAMA, MEMORAMA_TXT, RONDAS, TOTAL_PARES, caraDe, crearMemorama, empezarRonda, voltear, mirar, pasoMemorama, seVe, dichoDe, cuentaDe, alTerminarMemorama } from '../manejo/memorama.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const svg = (dentro) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${dentro}</svg>`;

/** El reverso de las cartas: dibujo propio (un petatillo de rombos y una flor de ocho pétalos), sin letras. */
const DORSO = `<svg viewBox="0 0 48 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
  <path d="M0 16 24 0l24 16M0 32l24-16 24 16M0 48l24-16 24 16M0 64l24-16 24 16M0 0l24 16L48 0M0 16l24 16 24-16M0 32l24 16 24-16M0 48l24 16 24-16" fill="none" stroke="#FFF8EB" stroke-opacity=".34" stroke-width="1.2"/>
  <circle cx="24" cy="32" r="15.5" fill="#0d0a12" fill-opacity=".22"/>
  <g transform="translate(24 32)">${Array.from({ length: 8 }, (_, i) => `<ellipse cy="-8.4" rx="3.3" ry="5.8" fill="#FFF8EB" transform="rotate(${i * 45})"/>`).join('')}<circle r="4.3" fill="#FFD23F" stroke="#b98a12" stroke-width="1"/></g>
</svg>`;

/** Lo que se ve por delante de una carta. Ya hecha la pareja, las dos enseñan el dibujo con su palabra (así queda el par en los dos idiomas). */
function caraHtml(id, modo, lado, hecha = false) {
  const p = producto(id), c = caraDe(modo, lado);
  const dibujo = c.dibujo || hecha, texto = c.texto || (hecha ? 'propio' : null);
  const idioma = texto === 'meta' ? meta() : nativo();
  const dice = texto ? (texto === 'meta' ? Lt(p.sola) : Ln(p.sola)) : '';
  const larga = dice.split(' ').some((x) => x.length >= 9); // «watermelon» y «zanahoria» no se parten: van un poco más chicas
  const palabra = texto ? `<b class="mj-mem-palabra"${larga ? ' data-larga' : ''} lang="${idioma}">${esc(dice)}</b>` : '';
  const chip = texto && !dibujo ? `<i class="mj-mem-idioma" data-de="${texto}">${idioma.toUpperCase()}</i>` : '';
  return `${chip}${dibujo ? svg(DIBUJOS[id]) : ''}${palabra}${hecha ? '<i class="mj-mem-ok">✓</i>' : ''}`;
}
/** Lo que oye quien usa lector de pantalla al pasar por una carta destapada. */
function caraDicha(id, modo, lado) {
  const p = producto(id), c = caraDe(modo, lado);
  if (c.texto === 'meta') return Lt(p.sola);
  if (c.texto === 'propio') return Ln(p.sola);
  return u(`dibujo de ${Ln(p.sola)}`, `picture of ${Ln(p.sola)}`);
}

/**
 * «El memorama de Granma»: una pantalla encima del juego. `alCerrar()` devuelve a qué botón regresa el foco.
 * → { abrir(volverA), abierta(), destruir() }
 */
export function montarMemorama({ mj, alCerrar = () => null }) {
  const J = juegoDe('memorama');
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-mem';
  caja.hidden = true;
  caja.style.setProperty('--maq', J.color);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-mem-t');
  caja.innerHTML = `
    <div class="mj-bri-gab mj-mem-gab" data-mem-gab>
      <header class="mj-bri-barra">
        <h2 id="mj-mem-t" class="solo-lector">${J.icono} ${esc(u(MEMORAMA_TXT.nombre.es, MEMORAMA_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud" data-mem-hud></div>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono mj-mem-ojo" data-mem="ojito" aria-label="${u('Echar un ojito (una vez por ronda)', 'Take a peek (once per round)')}"><span aria-hidden="true">👀</span></button>
          <button type="button" class="mj-btn mj-icono" data-mem="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-mem="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <div class="mj-mem-mesa" data-mem-mesa><div class="mj-mem-rejilla" data-mem-rejilla role="group" aria-label="${u('Las cartas', 'The cards')}"></div></div>
      <p class="mj-mem-dice" data-mem-dice role="status" aria-live="polite"></p>
      <div class="mj-bri-carta" data-mem-carta hidden></div>
      <div class="mj-maq-portada mj-bri-portada" data-mem-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-mem-hud]'), mesa = $('[data-mem-mesa]'), rejilla = $('[data-mem-rejilla]'), dice = $('[data-mem-dice]');
  const carta = $('[data-mem-carta]'), portada = $('[data-mem-portada]'), btnOjo = $('[data-mem="ojito"]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 211, hudTxt = '';
  let botones = [], pintado = [], limpias = [], cuenta = null;
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const enJuego = () => corre && !pausa && !!st && st.fase === 'juego';
  /** Detrás del cuento, de la pausa o del fin no se puede tocar ni llegar con el teclado a la mesa. */
  const bloquear = () => { mesa.inert = !enJuego(); btnOjo.disabled = !enJuego() || st.ojitoUsado || st.ojito > 0; };
  const decirle = (html, tono = '') => { dice.innerHTML = html; if (tono) dice.dataset.tono = tono; else delete dice.dataset.tono; };

  // ---------------------------------------------------------------- abrir, portada, el cuento y el fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; cuenta = null;
    caja.hidden = false; carta.hidden = true; carta.innerHTML = ''; decirle('');
    vaciarMesa(); bloquear(); pintarHud();
    pintarPortada('inicio');
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-mem="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(MEMORAMA_TXT.granma.es, MEMORAMA_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(MEMORAMA_TXT.como.es, MEMORAMA_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: flechas para moverte entre las cartas y Enter para voltear.', 'On a computer: arrow keys to move between cards and Enter to flip.')}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo: las cartas no se mueven.', 'Paused. I’ll wait right here, mijo: the cards stay put.')}</p>
        <div class="mj-av-botones"><button type="button" class="mj-btn mj-primario" data-mem="seguir">▶ ${u('Seguir', 'Resume')}</button><button type="button" class="mj-btn mj-sec" data-mem="salir">${u('Salir', 'Leave')}</button></div></div>`;
    } else {
      const d = alTerminarMemorama(fin.puntos, fin.nuevo, fin.fallos);
      const pal = st.aprendidas.map(producto).filter(Boolean).slice(0, 16);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 🃏 ${u(`Parejas: ${fin.pares} de ${TOTAL_PARES}`, `Matches: ${fin.pares} of ${TOTAL_PARES}`)} · 👆 ${u(`Intentos: ${fin.intentos}`, `Tries: ${fin.intentos}`)}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-mem="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w.sola)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-mem="jugar"], [data-mem="seguir"], [data-mem="salir"]') || $('[data-mem="salir"]');
    b.focus({ preventScroll: true });
  }
  /** El cuento de Granma antes de cada ronda: qué cartas hacen pareja, con un ejemplo dibujado. Se lee con calma y luego «¡Vamos!». */
  function pintarCarta() {
    const R = RONDAS[st.ronda], ej = st.cartas[0].id;
    carta.hidden = false; bloquear(); decirle(''); // lo último que se dijo ya se leyó: que no asome detrás del cuento
    carta.innerHTML = `<div class="mj-bri-papel mj-mem-papel">
      ${cuenta ? `<p class="mj-bri-cuenta">🧠 ${esc(u(cuenta.es, cuenta.en))}</p>` : ''}
      <p class="mj-bri-mundo">${J.icono} ${u(`Ronda ${st.ronda + 1} de ${RONDAS.length}`, `Round ${st.ronda + 1} of ${RONDAS.length}`)} · <b>${esc(u(R.nombre.es, R.nombre.en))}</b></p>
      <p class="mj-mem-cuento">👵 ${esc(u(R.cuento.es, R.cuento.en))}</p>
      <p class="mj-mem-ejemplo" aria-hidden="true"><span class="mj-mem-mini">${caraHtml(ej, R.id, 'a')}</span><b>+</b><span class="mj-mem-mini">${caraHtml(ej, R.id, 'b')}</span><b>=</b><i>✓</i></p>
      <p class="mj-mem-cuantas">${u(`${R.pares} parejas · ${st.cartas.length} cartas`, `${R.pares} matches · ${st.cartas.length} cards`)}</p>
      <button type="button" class="mj-btn mj-primario" data-mem="vamos">${u('¡Vamos!', 'Let’s go!')}</button></div>`;
    cuenta = null;
    carta.querySelector('[data-mem="vamos"]').focus({ preventScroll: true });
  }
  function vamos() {
    if (!corre || pausa || !st || st.fase !== 'cuento') return;
    callar();
    empezarRonda(st);
    carta.hidden = true; carta.innerHTML = '';
    atenderEventos(); bloquear(); pintarHud();
    if (botones[0]) botones[0].focus({ preventScroll: true });
    sfx(659, 0.07, 0, 'triangle', 0.06); sfx(880, 0.1, 0.07, 'triangle', 0.06);
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crearMemorama(semilla++);
    portada.hidden = true; portada.innerHTML = ''; cuenta = null;
    corre = true; pausa = false;
    atenderEventos(); pintarHud();
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); callar();
    carta.hidden = true; carta.innerHTML = ''; decirle('');
    const m = manejo(), a = anotarPuntos(m, 'memorama', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, fallos: st.fallosTotal, pares: st.paresTotal, intentos: st.intentosTotal });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    const b = st.fase === 'cuento' ? carta.querySelector('[data-mem="vamos"]') : botones.find((x, k) => !st.cartas[k].hecha) || $('[data-mem="pausa"]');
    b.focus({ preventScroll: true });
  }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar();
    caja.hidden = true; st = null; vaciarMesa(); bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- la mesa
  function vaciarMesa() { for (const t of limpias) clearTimeout(t); limpias = []; botones = []; pintado = []; rejilla.innerHTML = ''; }
  /** Pone las cartas de la ronda, boca abajo. La mesa va siempre en dos filas (cabe con el teléfono acostado). */
  function armarMesa() {
    vaciarMesa();
    rejilla.style.setProperty('--cols', String(st.cartas.length / MEMORAMA.filas));
    rejilla.innerHTML = st.cartas.map((c) => `<button type="button" class="mj-mem-carta" data-mem-k="${c.n}"><span class="mj-mem-hoja"><span class="mj-mem-cara mj-mem-dorso" aria-hidden="true">${DORSO}</span><span class="mj-mem-cara mj-mem-frente" aria-hidden="true"></span></span></button>`).join('');
    botones = [...rejilla.children];
    pintado = botones.map(() => null);
    sincronizar();
  }
  /** Deja cada carta como dice la partida: boca abajo, destapada o ya hecha pareja. Solo toca las que cambiaron. */
  function sincronizar() {
    if (!st) return;
    const modo = RONDAS[st.ronda].id, total = st.cartas.length;
    st.cartas.forEach((c, k) => {
      const como = c.hecha ? 'hecha' : seVe(st, k) ? 'arriba' : 'abajo';
      if (pintado[k] === como) return;
      pintado[k] = como;
      const b = botones[k], frente = b.querySelector('.mj-mem-frente');
      clearTimeout(limpias[k]);
      if (como === 'abajo') {
        b.removeAttribute('data-arriba');
        b.setAttribute('aria-label', u(`Carta ${k + 1} de ${total}, boca abajo`, `Card ${k + 1} of ${total}, face down`));
        // la cara se borra cuando ya dio la vuelta (o enseguida, si nada gira)
        if (quieto()) frente.innerHTML = ''; else limpias[k] = setTimeout(() => { if (pintado[k] === 'abajo') frente.innerHTML = ''; }, 300);
      } else {
        frente.innerHTML = caraHtml(c.id, modo, c.lado, c.hecha);
        b.setAttribute('data-arriba', '');
        if (c.hecha) { b.setAttribute('data-hecha', ''); b.setAttribute('aria-disabled', 'true'); }
        b.setAttribute('aria-label', `${u(`Carta ${k + 1}`, `Card ${k + 1}`)}: ${caraDicha(c.id, modo, c.lado)}${c.hecha ? u(', pareja hecha', ', matched') : ''}`);
      }
    });
  }
  function tocar(k) {
    if (!enJuego()) return;
    if (!voltear(st, k)) return;
    atenderEventos(); pintarHud();
  }
  function ojito() {
    if (!enJuego() || !mirar(st)) return;
    atenderEventos(); pintarHud();
  }

  // ---------------------------------------------------------------- cada cuadro (solo corren los relojitos: aquí no hay prisa)
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoMemorama(st, dt);
    if (st.eventos.length) { atenderEventos(); pintarHud(); }
    if (st.fin) { acabar(); return; }
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    const eventos = st.eventos.splice(0);
    let mesaNueva = false;
    for (const e of eventos) {
      if (e.tipo === 'voltea') sfx(540, 0.04, 0, 'triangle', 0.04);
      else if (e.tipo === 'par') {
        const p = producto(e.id), d = dichoDe(e);
        decirle(`✓ ${svg(DIBUJOS[e.id])}${par(p.sola)} <em>+${e.puntos}</em>${e.racha >= 2 ? ` <small>${u(`${e.racha} seguidas`, `${e.racha} in a row`)}</small>` : ''}<span class="solo-lector"> ${esc(u(d.es, d.en))}</span>`, 'bien');
        sfx(880, 0.06, 0, 'square', 0.05); sfx(1175, 0.08, 0.05, 'square', 0.05);
        if (conVoz()) decir(Lt(p.sola), meta(), 'granma');
      } else if (e.tipo === 'no') {
        const d = dichoDe(e);
        decirle(`🤔 ${esc(u(d.es, d.en))}`);
        sfx(330, 0.09, 0, 'sine', 0.05);
      } else if (e.tipo === 'ojito') {
        const d = dichoDe(e);
        decirle(`👀 ${esc(u(d.es, d.en))}`);
        sfx(660, 0.06, 0, 'triangle', 0.05); sfx(784, 0.06, 0.06, 'triangle', 0.05);
      } else if (e.tipo === 'empieza') {
        const d = dichoDe(e);
        decirle(esc(u(d.es, d.en)));
      } else if (e.tipo === 'ronda') {
        cuenta = cuentaDe(e);
        decirle(`🎉 ${u(`¡Ronda ${e.ronda + 1} completa!`, `Round ${e.ronda + 1} complete!`)} <em>+${e.bono}</em>`, 'bien');
        sfx(784, 0.08, 0.12, 'triangle', 0.07); sfx(988, 0.08, 0.2, 'triangle', 0.07); sfx(1319, 0.16, 0.28, 'triangle', 0.07);
      } else if (e.tipo === 'cuento') mesaNueva = true;
    }
    if (mesaNueva) { armarMesa(); pintarCarta(); } else sincronizar();
    bloquear();
  }
  function pintarHud() {
    const R = st ? RONDAS[st.ronda] : RONDAS[0];
    const t = `<span><i class="solo-lector">${u('Puntos', 'Points')}: </i><i aria-hidden="true">⭐ </i><b>${st ? st.puntos : 0}</b></span>`
      + `<span><i class="solo-lector">${u('Parejas', 'Matches')}: </i><i aria-hidden="true">🃏 </i><b>${st ? st.pares : 0}</b>/${R.pares}</span>`
      + `<span class="mj-bri-donde"><i aria-hidden="true">📖 </i>${u('Ronda', 'Round')} <b>${st ? st.ronda + 1 : 1}</b>/${RONDAS.length}</span>`;
    if (t !== hudTxt) { hudTxt = t; hud.innerHTML = t; }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    if (b.dataset.memK != null) { tocar(+b.dataset.memK); return; }
    const a = b.dataset.mem;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'vamos') vamos();
    else if (a === 'ojito') ojito();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
  }
  /** Con las flechas se pasa de una carta a la de al lado, arriba o abajo (la mesa son dos filas). */
  function mover(tecla) {
    const n = botones.length, cols = n / MEMORAMA.filas, k = botones.indexOf(document.activeElement);
    if (!n) return;
    let a = k;
    if (k < 0) a = 0;
    else if (tecla === 'ArrowLeft') a = k % cols > 0 ? k - 1 : k;
    else if (tecla === 'ArrowRight') a = k % cols < cols - 1 ? k + 1 : k;
    else if (tecla === 'ArrowUp') a = k - cols >= 0 ? k - cols : k;
    else if (tecla === 'ArrowDown') a = k + cols < n ? k + cols : k;
    botones[a].focus({ preventScroll: true });
  }
  const DEL_JUEGO = /^(Arrow(Left|Right|Up|Down)|[wasdWASD ]|Enter)$/;
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || !DEL_JUEGO.test(ev.key)) return;
    ev.stopPropagation(); // que no se mueva el vehículo que quedó detrás (Enter y la barra siguen apretando el botón con el foco)
    if (ev.key.startsWith('Arrow') && enJuego()) { ev.preventDefault(); mover(ev.key); }
  }
  function alSoltarTecla(ev) { if (!caja.hidden && DEL_JUEGO.test(ev.key)) ev.stopPropagation(); }
  const alOcultar = () => { if (document.hidden) pausar(); };
  caja.addEventListener('click', alClic);
  // en la ventana y en captura: antes que la hoja de la parada (que también escucha Escape) y que el volante del juego
  window.addEventListener('keydown', alTecla, true);
  window.addEventListener('keyup', alSoltarTecla, true);
  document.addEventListener('visibilitychange', alOcultar);

  return {
    abrir,
    abierta: () => !caja.hidden,
    destruir() {
      corre = false; cancelAnimationFrame(raf); callar(); vaciarMesa();
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
