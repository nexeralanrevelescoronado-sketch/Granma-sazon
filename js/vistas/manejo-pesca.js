// Manejar: «La pesca del muelle», el juego de «El muelle» del malecón (SPEC-manejo-pesca). Un juego propio de pescar con tino para aprender
// los colores y los números en los dos idiomas: los peces nadan en tres alturas, Granma pide uno y tú sueltas el anzuelo a esa altura cuando
// va pasando por en medio. La pantalla es todo el gabinete, como «El memorama de Granma» (comparte su armazón: `.mj-bri-*`), y tampoco usa
// lienzo: el agua son tres botones de verdad (arriba, en medio y abajo) y los peces son dibujos propios hechos con SVG. La lógica vive en
// `../manejo/pesca.js`; aquí se pinta el agua, se leen los toques y se cobra la ficha.
//
// Mandos: tocar el agua a la altura del pez suelta el anzuelo. En computadora: 1, 2 y 3 (o flechas ↑ ↓ y Enter). 💡 pide la pista, 🔊 repite
// lo que pidió Granma (si la voz está encendida), ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale.
// Movimiento: nadar y pescar es el juego (solo `transform` y `opacity`); la interfaz responde en 100 a 180 ms. Con «reducir movimiento» los
// peces nadan más despacio, no menean la cola y el anzuelo no viaja: aparece abajo y arriba.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { guardado, comoJugar, meterFicha, anotarPuntos, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { PESCA, PESCA_TXT, RONDAS, TOTAL_PECES, colorDe, pideDe, nombrePez, pedidoDe, crearPesca, empezarRonda, soltar, pedirPista, pasoPesca, hondura, dichoDe, cuentaDe, palabraDe, alTerminarPesca } from '../manejo/pesca.js';

const TINTA = '#1f6f9c'; // el color del juego en la hoja y en el marco
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const fichaTexto = (como) => (como === 'domingo' ? u(`Ficha: $${PRECIO_FICHA} de tu domingo`, `Token: $${PRECIO_FICHA} from your allowance`)
  : como === 'regalo' ? u('Hoy Granma te regala una ficha', 'Today Granma gives you a free token') : u('Sin fichas por hoy', 'No tokens left today'));
const ALTURAS = [{ es: 'arriba', en: 'top' }, { es: 'en medio', en: 'middle' }, { es: 'abajo', en: 'bottom' }];

/** El pez: dibujo propio (cuerpo, cola, aleta, ojo y panza clara). El color sale de `--tinta` y `--orilla`; mira hacia la derecha. */
const PEZ = `<svg viewBox="0 0 96 48" aria-hidden="true" focusable="false">
  <g class="mj-pes-cola"><path d="M24 24 5 8c3 10 3 22 0 32z" fill="var(--tinta)" stroke="var(--orilla)" stroke-width="2.5" stroke-linejoin="round"/></g>
  <path d="M44 9c8-7 19-7 26-2l-9 7z" fill="var(--tinta)" stroke="var(--orilla)" stroke-width="2.5" stroke-linejoin="round"/>
  <ellipse cx="55" cy="25" rx="35" ry="18.5" fill="var(--tinta)" stroke="var(--orilla)" stroke-width="2.5"/>
  <path d="M25 30c12 12 44 13 62 1-12 5-48 6-62-1z" fill="#fff" fill-opacity=".34"/>
  <path d="M73 13c5 7 5 17 0 24" fill="none" stroke="var(--orilla)" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  <circle cx="80" cy="20" r="4.8" fill="#fff" stroke="var(--orilla)" stroke-width="1.4"/><circle cx="81.2" cy="20" r="2.3" fill="#16121c"/>
</svg>`;
/** El anzuelo: dibujo propio (una jota de alambre con su plomito). */
const ANZUELO = `<svg viewBox="0 0 24 32" aria-hidden="true" focusable="false">
  <circle cx="12" cy="5" r="3.6" fill="#c9ced6" stroke="#2b2733" stroke-width="1.4"/>
  <path d="M12 9v12a6 6 0 0 1-12 0v-3" transform="translate(6)" fill="none" stroke="#2b2733" stroke-width="5" stroke-linecap="round"/>
  <path d="M12 9v12a6 6 0 0 1-12 0v-3" transform="translate(6)" fill="none" stroke="#e9edf2" stroke-width="2.4" stroke-linecap="round"/>
</svg>`;
const tintas = (id) => { const c = colorDe(id) || { tinta: '#9fb3c8', orilla: '#3c4a5c' }; return `--tinta:${c.tinta};--orilla:${c.orilla}`; };
/** Un pez quieto, para el cuento de Granma y la hoja. */
const pezMini = (f) => `<span class="mj-pes-mini" style="${tintas(f.color)}" aria-hidden="true">${PEZ}${f.numero ? `<b class="mj-pes-num">${f.numero}</b>` : ''}</span>`;

/** Lo que va en la hoja de «El muelle»: el juego, cómo se juega, la ficha y tu mejor marca. */
export function seccionPesca() {
  const rec = guardado(manejo()).records.pesca, como = comoJugar(manejo(), fechaLocal());
  return `<h3 class="mj-pa-sub">🎣 ${esc(u(PESCA_TXT.nombre.es, PESCA_TXT.nombre.en))}</h3>
    <ul class="mj-pa-maq"><li style="--maq:${TINTA}">
      <span class="mj-pa-dulce-ico" aria-hidden="true">🎣</span>
      <div class="mj-pa-plato"><b>${esc(u('Pesca con tino: colores y números', 'Fish with good aim: colors and numbers'))}</b>
        <span class="mj-pa-resumen">${esc(u(PESCA_TXT.como.es, PESCA_TXT.como.en))}</span>
        <span class="mj-pa-resumen">🏆 ${rec ? u(`Tu mejor marca: ${rec}`, `Your best: ${rec}`) : u('Todavía sin marca', 'No record yet')}</span></div>
      <button type="button" class="mj-btn mj-primario" data-pa-pes="jugar">🎣 ${u('Jugar', 'Play')}<span class="solo-lector"> ${esc(u(PESCA_TXT.nombre.es, PESCA_TXT.nombre.en))}</span></button>
    </li></ul>
    <p class="mj-pa-nota">🪙 ${fichaTexto(como)}. ${u('Ganar da puntos, no dinero. Los peces regresan al agua.', 'Winning gives points, not money. The fish go back in the water.')}</p>`;
}

/**
 * «La pesca del muelle»: una pantalla encima del juego. `alCerrar()` devuelve a qué botón regresa el foco.
 * → { abrir(volverA), abierta(), destruir() }
 */
export function montarPesca({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-pes';
  caja.hidden = true;
  caja.style.setProperty('--maq', TINTA);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-pes-t');
  caja.innerHTML = `
    <div class="mj-bri-gab mj-pes-gab" data-pes-gab>
      <header class="mj-bri-barra">
        <h2 id="mj-pes-t" class="solo-lector">🎣 ${esc(u(PESCA_TXT.nombre.es, PESCA_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud" data-pes-hud></div>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono mj-pes-foco" data-pes="pista" aria-label="${u('Pedir una pista a Granma', 'Ask Granma for a hint')}"><span aria-hidden="true">💡</span></button>
          <button type="button" class="mj-btn mj-icono" data-pes="oir" aria-label="${u('Oír otra vez lo que pidió Granma', 'Hear again what Granma asked for')}" hidden><span aria-hidden="true">🔊</span></button>
          <button type="button" class="mj-btn mj-icono" data-pes="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-pes="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <div class="mj-pes-mar" data-pes-mar>
        <p class="mj-pes-pedido" data-pes-pedido role="status" aria-live="polite"></p>
        <p class="mj-pes-dice" data-pes-dice role="status" aria-live="polite"></p>
        <span class="mj-pes-muelle" aria-hidden="true"></span>
        <span class="mj-pes-guia" aria-hidden="true"></span>
        <div class="mj-pes-agua" data-pes-agua role="group" aria-label="${u('El agua: tres alturas para soltar el anzuelo', 'The water: three heights to drop the hook')}">
          ${ALTURAS.map((a, c) => `<button type="button" class="mj-pes-carril" data-pes-c="${c}" aria-label="${esc(u(`Soltar el anzuelo ${a.es}`, `Drop the hook at the ${a.en}`))}"><kbd class="mj-bri-teclas" aria-hidden="true">${c + 1}</kbd><i class="mj-pes-aro" aria-hidden="true"></i></button>`).join('')}
        </div>
        <div class="mj-pes-peces" data-pes-peces aria-hidden="true"></div>
        <span class="mj-pes-anzuelo" data-pes-anzuelo aria-hidden="true"><i class="mj-pes-hilo"></i>${ANZUELO}</span>
      </div>
      <div class="mj-bri-carta" data-pes-carta hidden></div>
      <div class="mj-maq-portada mj-bri-portada" data-pes-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-pes-hud]'), mar = $('[data-pes-mar]'), agua = $('[data-pes-agua]'), capa = $('[data-pes-peces]'), elAnz = $('[data-pes-anzuelo]');
  const elPedido = $('[data-pes-pedido]'), dice = $('[data-pes-dice]'), carta = $('[data-pes-carta]'), portada = $('[data-pes-portada]');
  const btnPista = $('[data-pes="pista"]'), btnOir = $('[data-pes="oir"]'), carriles = [...agua.querySelectorAll('.mj-pes-carril')];

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 307, hudTxt = '';
  let peces = [], pintado = [], cuenta = null;
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const enJuego = () => corre && !pausa && !!st && st.fase === 'juego';
  /** Detrás del cuento, de la pausa o del fin no se puede tocar ni llegar con el teclado al agua. */
  function bloquear() {
    const si = enJuego();
    agua.inert = !si;
    btnPista.disabled = !si || !st.pedido || st.pedido.pista;
    btnOir.hidden = !conVoz(); btnOir.disabled = !si || !st.pedido;
    if (corre && !pausa) delete caja.dataset.quieta; else caja.dataset.quieta = '1'; // en pausa nada menea la cola
  }
  const decirle = (html, tono = '') => { dice.innerHTML = html; if (tono) dice.dataset.tono = tono; else delete dice.dataset.tono; };

  // ---------------------------------------------------------------- abrir, portada, el cuento y el fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; cuenta = null;
    caja.hidden = false; carta.hidden = true; carta.innerHTML = ''; decirle(''); elPedido.innerHTML = '';
    vaciarAgua(); bloquear(); pintarHud();
    pintarPortada('inicio');
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-pes="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(PESCA_TXT.granma.es, PESCA_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(PESCA_TXT.como.es, PESCA_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: teclas 1, 2 y 3 (arriba, en medio y abajo), o flechas y Enter.', 'On a computer: keys 1, 2 and 3 (top, middle and bottom), or arrow keys and Enter.')}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo: los peces no se van.', 'Paused. I’ll wait right here, mijo: the fish aren’t going anywhere.')}</p>
        <div class="mj-av-botones"><button type="button" class="mj-btn mj-primario" data-pes="seguir">▶ ${u('Seguir', 'Resume')}</button><button type="button" class="mj-btn mj-sec" data-pes="salir">${u('Salir', 'Leave')}</button></div></div>`;
    } else {
      const d = alTerminarPesca(fin.puntos, fin.nuevo, fin.fallos);
      const pal = st.aprendidas.map(palabraDe).filter(Boolean);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 🐟 ${u(`Peces: ${fin.peces} de ${TOTAL_PECES}`, `Fish: ${fin.peces} of ${TOTAL_PECES}`)} · 🎣 ${u(`Lanzadas: ${fin.lanzadas}`, `Casts: ${fin.lanzadas}`)}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-pes="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-pes="jugar"], [data-pes="seguir"], [data-pes="salir"]') || $('[data-pes="salir"]');
    b.focus({ preventScroll: true });
  }
  /** El cuento de Granma antes de cada ronda: qué va a pedir, con un pez de ejemplo y su nombre en los dos idiomas. */
  function pintarCarta() {
    const R = RONDAS[st.ronda], P = pideDe(st.ronda), f0 = st.peces[0];
    const ej = { color: P.color ? f0.color : null, numero: P.numero ? f0.numero : null };
    carta.hidden = false; bloquear(); decirle(''); elPedido.innerHTML = ''; // lo último que se dijo ya se leyó: que no asome detrás del cuento
    carta.innerHTML = `<div class="mj-bri-papel mj-pes-papel">
      ${cuenta ? `<p class="mj-bri-cuenta">🎣 ${esc(u(cuenta.es, cuenta.en))}</p>` : ''}
      <p class="mj-bri-mundo">🐟 ${u(`Ronda ${st.ronda + 1} de ${RONDAS.length}`, `Round ${st.ronda + 1} of ${RONDAS.length}`)} · <b>${esc(u(R.nombre.es, R.nombre.en))}</b></p>
      <p class="mj-pes-cuento">👵 ${esc(u(R.cuento.es, R.cuento.en))}</p>
      <p class="mj-pes-ejemplo">${pezMini({ color: f0.color, numero: ej.numero })}<span>${par(nombrePez(ej))}</span></p>
      <p class="mj-pes-cuantos">${u(`${R.pedidos} peces · suelta el anzuelo cuando pasen por en medio`, `${R.pedidos} fish · drop the hook as they swim past the middle`)}</p>
      <button type="button" class="mj-btn mj-primario" data-pes="vamos">${u('¡Vamos!', 'Let’s go!')}</button></div>`;
    cuenta = null;
    carta.querySelector('[data-pes="vamos"]').focus({ preventScroll: true });
  }
  function vamos() {
    if (!corre || pausa || !st || st.fase !== 'cuento') return;
    callar();
    empezarRonda(st);
    carta.hidden = true; carta.innerHTML = '';
    atenderEventos(); bloquear(); pintarHud();
    carriles[1].focus({ preventScroll: true });
    sfx(659, 0.07, 0, 'triangle', 0.06); sfx(880, 0.1, 0.07, 'triangle', 0.06);
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crearPesca(semilla++, { calma: quieto() });
    portada.hidden = true; portada.innerHTML = ''; cuenta = null;
    corre = true; pausa = false;
    atenderEventos(); pintarHud();
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); callar();
    carta.hidden = true; carta.innerHTML = ''; decirle(''); elPedido.innerHTML = '';
    const m = manejo(), a = anotarPuntos(m, 'pesca', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, fallos: st.fallosTotal, peces: st.hechosTotal, lanzadas: st.lanzadasTotal });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    const b = st.fase === 'cuento' ? carta.querySelector('[data-pes="vamos"]') : st.fase === 'juego' ? carriles[1] : $('[data-pes="pausa"]');
    b.focus({ preventScroll: true });
  }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar();
    caja.hidden = true; st = null; vaciarAgua(); bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- el agua
  function vaciarAgua() { peces = []; pintado = []; capa.innerHTML = ''; elAnz.hidden = true; }
  /** Pone los peces de la ronda (un dibujo por pez; lo que cambia cada cuadro es solo su `transform`). */
  function armarAgua() {
    vaciarAgua();
    capa.innerHTML = st.peces.map((f) => `<span class="mj-pes-pez" data-c="${f.carril}" data-dir="${f.dir}" hidden>${PEZ}<b class="mj-pes-num"></b></span>`).join('');
    peces = [...capa.children];
    pintado = peces.map(() => '');
    elAnz.hidden = false;
    pintarAgua();
  }
  /** Lo hondo que se ve el anzuelo: con «reducir movimiento» no viaja, está arriba o abajo. */
  function honduraVista() {
    const h = hondura(st);
    if (!quieto()) return h;
    return st.anz.fase === 'baja' || st.anz.fase === 'espera' ? 1 : 0;
  }
  /** Deja cada pez y el anzuelo donde dice la partida. Las medidas van en unidades del contenedor: no hay que medir la pantalla. */
  function pintarAgua() {
    if (!st) return;
    const a = st.anz, h = honduraVista(), parte = (a.carril + 0.5) / PESCA.sentido.length, ve = pideDe(st.ronda).numero;
    st.peces.forEach((f, k) => {
      const el = peces[k];
      if (!el) return;
      const enAnz = a.pez === f.k, ver = enAnz || !f.fuera;
      if (el.hidden === ver) el.hidden = !ver;
      if (!ver) return;
      const quien = `${f.color}:${ve ? f.numero : ''}`;
      if (pintado[k] !== quien) {
        pintado[k] = quien;
        const c = colorDe(f.color);
        el.style.setProperty('--tinta', c.tinta); el.style.setProperty('--orilla', c.orilla);
        el.lastElementChild.textContent = ve ? String(f.numero) : '';
      }
      if (enAnz) { if (!el.dataset.anz) el.dataset.anz = '1'; } else if (el.dataset.anz) delete el.dataset.anz;
      // el pez del anzuelo sube con él; los demás solo nadan de lado
      el.style.transform = enAnz
        ? `translate3d(${PESCA.anzuelo}cqw, calc(var(--cielo) * ${(-0.5 * (1 - h)).toFixed(4)} + (100cqh - var(--cielo)) * ${(-(1 - h) * parte).toFixed(4)}), 0) translate(-50%, -50%)`
        : `translate3d(${f.x.toFixed(2)}cqw, 0, 0) translate(-50%, -50%)`;
    });
    elAnz.style.transform = `translate3d(-50%, calc(var(--cielo) * ${(0.5 + 0.5 * h).toFixed(4)} + (100cqh - var(--cielo)) * ${(h * parte).toFixed(4)}), 0)`;
    const ocupado = a.fase !== 'listo';
    if ((mar.dataset.ocupado === '1') !== ocupado) { if (ocupado) mar.dataset.ocupado = '1'; else delete mar.dataset.ocupado; }
  }
  function lanzar(c) {
    if (!enJuego()) return;
    if (!soltar(st, c)) return;
    atenderEventos(); pintarAgua();
  }
  function pista() {
    if (!enJuego() || !pedirPista(st)) return;
    atenderEventos();
  }
  function oir() { if (enJuego() && st.pedido && conVoz()) decir(Lt(pedidoDe(st.pedido)), meta(), 'granma'); }
  /** Lo que pide Granma, en el idioma que se aprende; con la pista, también en el propio. Nunca se pinta el color: hay que leerlo. */
  function pintarPedido() {
    const p = st && st.pedido;
    if (!p || st.fase !== 'juego') { elPedido.innerHTML = ''; return; }
    const t = pedidoDe(p), n = nombrePez(p);
    elPedido.innerHTML = `<span aria-hidden="true">👵 </span><b lang="${meta()}">${esc(Lt(t))}</b>${p.pista ? `<small lang="${nativo()}">💡 ${esc(Ln(n))}</small>` : ''}`;
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoPesca(st, dt);
    if (st.eventos.length) { atenderEventos(); pintarHud(); }
    if (st.fin) { acabar(); return; }
    if (st.fase !== 'cuento') pintarAgua();
    raf = requestAnimationFrame(cuadro);
  }
  function atenderEventos() {
    const eventos = st.eventos.splice(0);
    let aguaNueva = false;
    for (const e of eventos) {
      if (e.tipo === 'baja') sfx(420, 0.05, 0, 'triangle', 0.04);
      else if (e.tipo === 'pica') sfx(700, 0.05, 0, 'triangle', 0.05);
      else if (e.tipo === 'vacio') {
        const d = dichoDe(e);
        decirle(`🎣 ${esc(u(d.es, d.en))}`);
        sfx(300, 0.08, 0, 'sine', 0.04);
      } else if (e.tipo === 'bien') {
        const d = dichoDe(e);
        decirle(`✓ ${par(nombrePez(e))} <em>+${e.puntos}</em>${e.racha >= 2 ? ` <small>${u(`${e.racha} seguidos`, `${e.racha} in a row`)}</small>` : ''}<span class="solo-lector"> ${esc(u(d.es, d.en))}</span>`, 'bien');
        sfx(880, 0.06, 0, 'square', 0.05); sfx(1175, 0.08, 0.05, 'square', 0.05);
      } else if (e.tipo === 'otro') {
        const d = dichoDe(e);
        decirle(`🤔 ${par(nombrePez(e))}<span class="solo-lector"> ${esc(u(d.es, d.en))}</span>`);
        sfx(330, 0.09, 0, 'sine', 0.05);
      } else if (e.tipo === 'pista') { pintarPedido(); sfx(660, 0.06, 0, 'triangle', 0.05); }
      else if (e.tipo === 'pedido') {
        pintarPedido();
        if (conVoz()) decir(Lt(pedidoDe(e)), meta(), 'granma');
      } else if (e.tipo === 'empieza') {
        const d = dichoDe(e);
        decirle(esc(u(d.es, d.en)));
      } else if (e.tipo === 'ronda') {
        cuenta = cuentaDe(e);
        pintarPedido();
        decirle(`🎉 ${u(`¡Ronda ${e.ronda + 1} completa!`, `Round ${e.ronda + 1} complete!`)} <em>+${e.bono}</em>`, 'bien');
        sfx(784, 0.08, 0.12, 'triangle', 0.07); sfx(988, 0.08, 0.2, 'triangle', 0.07); sfx(1319, 0.16, 0.28, 'triangle', 0.07);
      } else if (e.tipo === 'cuento') aguaNueva = true;
    }
    if (aguaNueva) { armarAgua(); pintarCarta(); }
    bloquear();
  }
  function pintarHud() {
    const R = st ? RONDAS[st.ronda] : RONDAS[0];
    const t = `<span><i class="solo-lector">${u('Puntos', 'Points')}: </i><i aria-hidden="true">⭐ </i><b>${st ? st.puntos : 0}</b></span>`
      + `<span><i class="solo-lector">${u('Peces', 'Fish')}: </i><i aria-hidden="true">🐟 </i><b>${st ? st.hechos : 0}</b>/${R.pedidos}</span>`
      + `<span class="mj-bri-donde"><i aria-hidden="true">📖 </i>${u('Ronda', 'Round')} <b>${st ? st.ronda + 1 : 1}</b>/${RONDAS.length}</span>`;
    if (t !== hudTxt) { hudTxt = t; hud.innerHTML = t; }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    if (b.dataset.pesC != null) { lanzar(+b.dataset.pesC); return; }
    const a = b.dataset.pes;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'vamos') vamos();
    else if (a === 'pista') pista();
    else if (a === 'oir') oir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
  }
  const DEL_JUEGO = /^(Arrow(Left|Right|Up|Down)|[wasdWASD 123]|Enter)$/;
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || !DEL_JUEGO.test(ev.key)) return;
    ev.stopPropagation(); // que no se mueva el vehículo que quedó detrás (Enter y la barra siguen apretando el botón con el foco)
    if (!enJuego()) return;
    if (ev.key >= '1' && ev.key <= '3') { ev.preventDefault(); const c = +ev.key - 1; carriles[c].focus({ preventScroll: true }); if (!ev.repeat) lanzar(c); }
    else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      const k = carriles.indexOf(document.activeElement), a = k < 0 ? 1 : Math.max(0, Math.min(carriles.length - 1, k + (ev.key === 'ArrowUp' ? -1 : 1)));
      carriles[a].focus({ preventScroll: true });
    }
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
      corre = false; cancelAnimationFrame(raf); callar(); vaciarAgua();
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
