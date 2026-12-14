// Manejar: «¡Dale a la piñata!», el juego de «El templo de la plaza» del pueblo (SPEC-manejo-pinata). Un juego propio de tino y de palabras:
// la piñata cuelga de su cuerda y se mece; cuando pasa por en medio, ¡dale con el palo! Con cada golpe suena un pedacito del canto de siempre
// en los dos idiomas. Cuando se rompe caen cinco dulces y Granma pide tres, por su nombre, en el idioma que se aprende. Aquí no se tapan los
// ojos: nadie pierde y no hay prisa. La pantalla es todo el gabinete, como «La pesca del muelle» (comparte su armazón: `.mj-bri-*`), y tampoco
// usa lienzo: el golpe es un botón de verdad que cubre el patio, los dulces son cinco botones y todo lo demás son dibujos propios hechos con
// SVG. La lógica vive en `../manejo/pinata.js`; aquí se pinta, se leen los toques y se cobra la ficha.
//
// Mandos: tocar el patio (o Espacio / Enter) da el palazo; al caer los dulces, tocar el que pidió Granma (o teclas 1 a 5, o flechas y Enter).
// 💡 pide la pista, 🔊 repite lo que pidió Granma (si la voz está encendida), ⏸ pausa; con la pestaña oculta se pausa sola; Escape pausa y sale.
// Movimiento: mecerse y pegar es el juego (solo `transform` y `opacity`); la interfaz responde en 100 a 180 ms. Con «reducir movimiento» la
// piñata se mece más despacio y con más margen, el palo se ve en su lugar sin viajar y no hay confeti: lo que pasó se lee en las palabras.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { sfx, desbloquear } from '../audio.js';
import { decir, callar } from '../voz.js';
import { fechaLocal } from '../util.js';
import { guardado, comoJugar, meterFicha, anotarPuntos, SIN_FICHA, PRECIO_FICHA } from '../manejo/maquinitas.js';
import { PIN_TXT, CANTO, RONDAS, TOTAL_GOLPES, crearPinata, empezarRonda, golpear, tocarDulce, pedirPista, pasoPinata, anguloDe, ventanaDe, nombreDulce, pedidoDe, dichoDe, cuentaDe, palabraDe, alTerminarPinata } from '../manejo/pinata.js';
import { pinataSvg, dulceSvg, COLORES_PINATA, NINA, GENTE, personaSvg } from '../manejo/pinata-dibujos.js';

const TINTA = '#c2410c'; // el color del juego en la hoja y en el marco
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const meta = () => u('en', 'es'), nativo = () => u('es', 'en');
const par = (w) => `<b lang="${meta()}">${esc(Lt(w))}</b> · <span lang="${nativo()}">${esc(Ln(w))}</span>`;
const quieto = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const manejo = () => { const S = estado(); return S.manejo || (S.manejo = {}); };
const conVoz = () => !!estado().ajustes.voz;
const fichaTexto = (como) => (como === 'domingo' ? u(`Ficha: $${PRECIO_FICHA} de tu domingo`, `Token: $${PRECIO_FICHA} from your allowance`)
  : como === 'regalo' ? u('Hoy Granma te regala una ficha', 'Today Granma gives you a free token') : u('Sin fichas por hoy', 'No tokens left today'));
/** El largo de la cuerda más medio cuerpo de la piñata, en % del alto del patio: de ahí sale cuánto se aparta al mecerse (el aro de la ventana). */
const LARGO = 46;
/**
 * Los pedacitos de papel que estallan al romperse: salen para arriba y para los lados (`--x1`, `--y1`, en % del alto del patio), caen
 * (`--x`, `--y`), giran (`--r`) y se van apagando. Sin azar: cada pedazo sale de su número, así el estallido es siempre bonito y se puede probar.
 */
const COLORES_CONFETI = ['#e8505b', '#f2b134', '#3aa6a0', '#7b5fc4', '#f58bb0'];
export const N_CONFETI = 28;
const CONFETI = Array.from({ length: N_CONFETI }, (_, i) => {
  const f = (i * 0.61803) % 1, a = Math.PI * (1.04 + 0.92 * f), fuerza = 15 + 15 * ((i * 0.37) % 1), x1 = Math.cos(a) * fuerza, y1 = Math.sin(a) * fuerza;
  const r = (i % 2 ? 1 : -1) * (140 + ((i * 47) % 260));
  return `--x1:${x1.toFixed(1)}cqh;--y1:${y1.toFixed(1)}cqh;--x:${(x1 * 1.5).toFixed(1)}cqh;--y:${(36 + (i % 5) * 2.5).toFixed(1)}cqh;--r:${r}deg;--c:${COLORES_CONFETI[i % 5]};--w:${(1.1 + (i % 3) * 0.45).toFixed(2)}cqh;--d:${(i % 7) * 12}ms${i % 4 === 0 ? ';border-radius:50%' : ''}`;
});

/** Lo que va en la hoja de «El templo de la plaza»: el juego, cómo se juega, la ficha y tu mejor marca. */
export function seccionPinata() {
  const rec = guardado(manejo()).records.pinata, como = comoJugar(manejo(), fechaLocal());
  return `<h3 class="mj-pa-sub">🎉 ${esc(u(PIN_TXT.nombre.es, PIN_TXT.nombre.en))}</h3>
    <ul class="mj-pa-maq"><li style="--maq:${TINTA}">
      <span class="mj-pa-dulce-ico" aria-hidden="true">🎉</span>
      <div class="mj-pa-plato"><b>${esc(u('Piñata con tino: dulces y palabras', 'Piñata with good aim: sweets and words'))}</b>
        <span class="mj-pa-resumen">${esc(u(PIN_TXT.como.es, PIN_TXT.como.en))}</span>
        <span class="mj-pa-resumen">🏆 ${rec ? u(`Tu mejor marca: ${rec}`, `Your best: ${rec}`) : u('Todavía sin marca', 'No record yet')}</span></div>
      <button type="button" class="mj-btn mj-primario" data-pa-pin="jugar">🎉 ${u('Jugar', 'Play')}<span class="solo-lector"> ${esc(u(PIN_TXT.nombre.es, PIN_TXT.nombre.en))}</span></button>
    </li></ul>
    <p class="mj-pa-nota">🪙 ${fichaTexto(como)}. ${u('Ganar da puntos, no dinero. Siempre se rompen las tres piñatas.', 'Winning gives points, not money. All three piñatas always break.')}</p>`;
}

/**
 * «¡Dale a la piñata!»: una pantalla encima del juego. `alCerrar()` devuelve a qué botón regresa el foco.
 * → { abrir(volverA), abierta(), destruir() }
 */
export function montarPinata({ mj, alCerrar = () => null }) {
  const caja = document.createElement('section');
  caja.className = 'mj-maq mj-bri mj-pin';
  caja.hidden = true;
  caja.style.setProperty('--maq', TINTA);
  caja.setAttribute('role', 'dialog');
  caja.setAttribute('aria-modal', 'true');
  caja.setAttribute('aria-labelledby', 'mj-pin-t');
  caja.innerHTML = `
    <div class="mj-bri-gab mj-pin-gab" data-pin-gab>
      <header class="mj-bri-barra">
        <h2 id="mj-pin-t" class="solo-lector">🎉 ${esc(u(PIN_TXT.nombre.es, PIN_TXT.nombre.en))}</h2>
        <div class="mj-bri-hud" data-pin-hud></div>
        <span class="mj-bri-barra-btn">
          <button type="button" class="mj-btn mj-icono mj-pin-foco" data-pin="pista" aria-label="${u('Pedir una pista a Granma', 'Ask Granma for a hint')}"><span aria-hidden="true">💡</span></button>
          <button type="button" class="mj-btn mj-icono" data-pin="oir" aria-label="${u('Oír otra vez lo que pidió Granma', 'Hear again what Granma asked for')}" hidden><span aria-hidden="true">🔊</span></button>
          <button type="button" class="mj-btn mj-icono" data-pin="pausa" aria-label="${u('Pausa', 'Pause')}"><span class="mj-maq-pausa-ico" aria-hidden="true"></span></button>
          <button type="button" class="mj-btn mj-icono" data-pin="salir" aria-label="${u('Salir del juego', 'Leave the game')}">✕</button>
        </span>
      </header>
      <div class="mj-pin-escena" data-pin-escena>
        <span class="mj-pin-picado" aria-hidden="true"></span>
        <span class="mj-pin-templo" aria-hidden="true"><svg viewBox="0 0 120 90" focusable="false"><path d="M8 90V44l26-14 26 14v46zM60 90V50h46v40zM78 50V26l12-12 12 12v24z" fill="#c9a77c"/><path d="M90 6v10M85 11h10" stroke="#c9a77c" stroke-width="3" stroke-linecap="round"/><rect x="26" y="56" width="16" height="34" rx="8" fill="#a98757"/></svg></span>
        <span class="mj-pin-suelo" aria-hidden="true"></span>
        <div class="mj-pin-gente" data-pin-gente aria-hidden="true">${GENTE.map((g, i) => `<span class="mj-pin-per" data-per="${i}" style="--k:${i}">${personaSvg(g.id)}</span>`).join('')}</div>
        <p class="mj-pin-coro" data-pin-coro aria-hidden="true"></p>
        <p class="mj-pin-pedido" data-pin-pedido role="status" aria-live="polite"></p>
        <p class="mj-pin-dice" data-pin-dice role="status" aria-live="polite"></p>
        <span class="mj-pin-aro" data-pin-aro aria-hidden="true"></span>
        <div class="mj-pin-pendulo" data-pin-pendulo aria-hidden="true">
          <i class="mj-pin-cuerda"></i>
          <span class="mj-pin-pina" data-pin-pina></span>
        </div>
        <span class="mj-pin-confeti" data-pin-confeti aria-hidden="true"></span>
        <span class="mj-pin-nina" aria-hidden="true">${`<svg viewBox="0 0 60 100" focusable="false">${NINA}</svg>`}<i class="mj-pin-palo"></i></span>
        <span class="mj-pin-letrero" data-pin-letrero aria-hidden="true">${esc(u('¡Dale!', 'Hit it!'))}<kbd class="mj-bri-teclas">␣</kbd></span>
        <div class="mj-pin-dulces" data-pin-dulces role="group" aria-label="${u('Los dulces que cayeron', 'The sweets that fell')}" hidden></div>
        <button type="button" class="mj-pin-dale" data-pin-dale aria-label="${u('Dar el palazo a la piñata', 'Swing the stick at the piñata')}"></button>
      </div>
      <div class="mj-bri-carta" data-pin-carta hidden></div>
      <div class="mj-maq-portada mj-bri-portada" data-pin-portada></div>
    </div>`;
  mj.appendChild(caja);
  caja.__st = () => st; // solo lectura, para las pruebas en navegador (como `.mj.__manejo`)
  const $ = (s) => caja.querySelector(s);
  const hud = $('[data-pin-hud]'), escena = $('[data-pin-escena]'), pend = $('[data-pin-pendulo]'), pina = $('[data-pin-pina]'), aro = $('[data-pin-aro]');
  const elPedido = $('[data-pin-pedido]'), dice = $('[data-pin-dice]'), carta = $('[data-pin-carta]'), portada = $('[data-pin-portada]');
  const gente = $('[data-pin-gente]'), coro = $('[data-pin-coro]'), dale = $('[data-pin-dale]'), dulcesEl = $('[data-pin-dulces]'), confeti = $('[data-pin-confeti]'), letrero = $('[data-pin-letrero]');
  const btnPista = $('[data-pin="pista"]'), btnOir = $('[data-pin="oir"]');

  let st = null, corre = false, pausa = false, raf = 0, ultimo = 0, volver = null, semilla = (Date.now() & 0xffff) + 409, hudTxt = '';
  let cuenta = null, giro = '';
  const hoy = () => fechaLocal();
  const alcanciaHoy = () => Math.max(0, Math.floor(+(manejo().mandados && manejo().mandados.domingo) || 0));
  const fase = () => (corre && !pausa && st ? st.fase : '');
  const botonesDulce = () => [...dulcesEl.querySelectorAll('button')];
  /** Detrás del cuento, de la pausa o del fin no se puede tocar ni llegar con el teclado al patio ni a los dulces. */
  function bloquear() {
    const g = fase() === 'golpes', d = fase() === 'dulces';
    dale.inert = !g; dulcesEl.inert = !d;
    letrero.hidden = !g;
    btnPista.disabled = !d || !st.pedido || st.pedido.pista;
    btnOir.hidden = !conVoz(); btnOir.disabled = !d || !st.pedido;
    if (corre && !pausa) delete caja.dataset.quieta; else caja.dataset.quieta = '1'; // en pausa nada se mueve
  }
  const decirle = (html, tono = '') => { dice.innerHTML = html; if (tono) dice.dataset.tono = tono; else delete dice.dataset.tono; };

  // ---------------------------------------------------------------- abrir, portada, el cuento y el fin
  function abrir(volverA) {
    volver = volverA || document.activeElement; st = null; corre = false; pausa = false; cuenta = null;
    caja.hidden = false; carta.hidden = true; carta.innerHTML = ''; decirle(''); elPedido.innerHTML = '';
    vaciarPatio(); bloquear(); pintarHud();
    pintarPortada('inicio');
  }
  function pintarPortada(modo, fin = null) {
    portada.hidden = false; bloquear();
    const como = comoJugar(manejo(), hoy());
    const txt = como === 'domingo' ? `🪙 ${u(`Meter ficha · $${PRECIO_FICHA}`, `Insert token · $${PRECIO_FICHA}`)}` : como === 'regalo' ? `🎁 ${u('Jugar con la ficha de Granma', 'Play with Granma’s token')}` : '';
    const jugar = como ? `<button type="button" class="mj-btn mj-primario" data-pin="jugar">${modo === 'fin' ? '🔁 ' : ''}${txt}</button>` : `<p class="mj-maq-sin">👵 ${esc(u(SIN_FICHA.es, SIN_FICHA.en))}</p>`;
    const alc = `<p class="mj-maq-alc">🐷 ${u(`En tu alcancía: $${alcanciaHoy()}`, `In your piggy bank: $${alcanciaHoy()}`)}</p>`;
    if (modo === 'inicio') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">👵 ${esc(u(PIN_TXT.granma.es, PIN_TXT.granma.en))}</p>
        <p class="mj-maq-como">${esc(u(PIN_TXT.como.es, PIN_TXT.como.en))}</p>
        <p class="mj-maq-como mj-bri-teclas">⌨️ ${u('En computadora: Espacio o Enter para dar el palazo; teclas 1 a 5 para elegir un dulce.', 'On a computer: Space or Enter to swing; keys 1 to 5 to pick a sweet.')}</p>${alc}${jugar}</div>`;
    } else if (modo === 'pausa') {
      portada.innerHTML = `<div class="mj-maq-carta"><p class="mj-maq-granma">⏸ ${u('Pausa. Aquí te espero, mijo: la piñata no se va.', 'Paused. I’ll wait right here, mijo: the piñata isn’t going anywhere.')}</p>
        <div class="mj-av-botones"><button type="button" class="mj-btn mj-primario" data-pin="seguir">▶ ${u('Seguir', 'Resume')}</button><button type="button" class="mj-btn mj-sec" data-pin="salir">${u('Salir', 'Leave')}</button></div></div>`;
    } else {
      const d = alTerminarPinata(fin.puntos, fin.nuevo, fin.fallos);
      const pal = st.aprendidas.map(palabraDe).filter(Boolean);
      portada.innerHTML = `<div class="mj-maq-carta${pal.length ? ' mj-bri-fin' : ''}"><div class="mj-bri-fin-a">
        <p class="mj-maq-total"><span>${u('Puntos', 'Points')}</span><b>${fin.puntos}</b></p>
        <p class="mj-maq-granma">👵 ${esc(u(d.es, d.en))}</p>
        <p class="mj-maq-alc">🏆 ${u(`Tu mejor marca: ${fin.record}`, `Your best: ${fin.record}`)} · 🎯 ${u(`Golpes: ${fin.golpes} de ${TOTAL_GOLPES}`, `Hits: ${fin.golpes} of ${TOTAL_GOLPES}`)} · 🪄 ${u(`Palazos: ${fin.palazos}`, `Swings: ${fin.palazos}`)}</p>
        ${alc}<div class="mj-av-botones">${jugar}<button type="button" class="mj-btn mj-sec" data-pin="salir">${u('Salir', 'Leave')}</button></div></div>
        ${pal.length ? `<div class="mj-bri-fin-b"><p class="mj-maq-sub">${u('Palabras de esta partida', 'Words from this game')}</p><ul class="mj-maq-palabras">${pal.map((w) => `<li>${par(w)}</li>`).join('')}</ul></div>` : ''}</div>`;
    }
    const b = portada.querySelector('[data-pin="jugar"], [data-pin="seguir"], [data-pin="salir"]') || $('[data-pin="salir"]');
    b.focus({ preventScroll: true });
  }
  /** El cuento de Granma antes de cada piñata: cuál es, cuántos golpes aguanta y su dibujo. */
  function pintarCarta() {
    const R = RONDAS[st.ronda];
    carta.hidden = false; bloquear(); decirle(''); elPedido.innerHTML = ''; // lo último que se dijo ya se leyó: que no asome detrás del cuento
    carta.innerHTML = `<div class="mj-bri-papel mj-pin-papel">
      ${cuenta ? `<p class="mj-bri-cuenta">🎉 ${esc(u(cuenta.es, cuenta.en))}</p>` : ''}
      <p class="mj-bri-mundo">🎉 ${u(`Piñata ${st.ronda + 1} de ${RONDAS.length}`, `Piñata ${st.ronda + 1} of ${RONDAS.length}`)} · <b>${esc(u(R.nombre.es, R.nombre.en))}</b></p>
      <p class="mj-pin-cuento">👵 ${esc(u(R.cuento.es, R.cuento.en))}</p>
      <span class="mj-pin-mini" style="${tintasDe(R.id)}">${pinataSvg(R.id, 'c')}</span>
      <p class="mj-pin-cuantos">${u(`${R.golpes} golpes · dale cuando pase por en medio`, `${R.golpes} hits · swing when it passes the middle`)}</p>
      <button type="button" class="mj-btn mj-primario" data-pin="vamos">${u('¡Vamos!', 'Let’s go!')}</button></div>`;
    cuenta = null;
    carta.querySelector('[data-pin="vamos"]').focus({ preventScroll: true });
  }
  function vamos() {
    if (!corre || pausa || !st || st.fase !== 'cuento') return;
    callar();
    empezarRonda(st);
    carta.hidden = true; carta.innerHTML = '';
    atenderEventos(); bloquear(); pintarHud(); pintarPatio();
    dale.focus({ preventScroll: true });
    sfx(659, 0.07, 0, 'triangle', 0.06); sfx(880, 0.1, 0.07, 'triangle', 0.06);
  }

  function empezar() {
    const r = meterFicha(manejo(), hoy());
    if (!r.ok) { pintarPortada('inicio'); return; }
    guardar();
    desbloquear();
    sfx(523, 0.08, 0, 'square', 0.06); sfx(784, 0.12, 0.08, 'square', 0.06);
    st = crearPinata(semilla++, { calma: quieto() });
    portada.hidden = true; portada.innerHTML = ''; cuenta = null;
    corre = true; pausa = false;
    atenderEventos(); pintarHud();
    ultimo = 0; raf = requestAnimationFrame(cuadro);
  }
  function acabar() {
    corre = false; cancelAnimationFrame(raf); callar();
    carta.hidden = true; carta.innerHTML = ''; decirle(''); elPedido.innerHTML = '';
    const m = manejo(), a = anotarPuntos(m, 'pinata', st.puntos);
    guardar();
    sfx(659, 0.1, 0, 'triangle', 0.08); sfx(784, 0.1, 0.1, 'triangle', 0.08); sfx(1047, 0.22, 0.2, 'triangle', 0.08);
    pintarHud();
    pintarPortada('fin', { puntos: st.puntos, record: a.record, nuevo: a.nuevo, fallos: st.fallosTotal, golpes: st.golpesTotal, palazos: st.intentosTotal });
  }
  function pausar() { if (!corre || pausa) return; pausa = true; cancelAnimationFrame(raf); callar(); pintarPortada('pausa'); }
  function seguir() {
    if (!corre) return;
    pausa = false; portada.hidden = true; portada.innerHTML = ''; bloquear(); ultimo = 0; raf = requestAnimationFrame(cuadro);
    const b = st.fase === 'cuento' ? carta.querySelector('[data-pin="vamos"]') : st.fase === 'golpes' ? dale : st.fase === 'dulces' ? (botonesDulce().find((x) => !x.dataset.tomado) || $('[data-pin="pausa"]')) : $('[data-pin="pausa"]');
    b.focus({ preventScroll: true });
  }
  function cerrar() {
    if (caja.hidden) return;
    corre = false; pausa = false; cancelAnimationFrame(raf); callar();
    caja.hidden = true; st = null; vaciarPatio(); bloquear();
    const otro = alCerrar(), v = otro && otro.isConnected ? otro : volver;
    if (v && v.isConnected) v.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- el patio
  const tintasDe = (id) => { const c = COLORES_PINATA[id] || COLORES_PINATA.estrella; return `--c1:${c[0]};--c2:${c[1]};--c3:${c[2]}`; };
  function vaciarPatio() {
    pina.innerHTML = ''; confeti.innerHTML = ''; dulcesEl.innerHTML = ''; dulcesEl.hidden = true; giro = '';
    delete pend.dataset.rota; delete pend.dataset.grieta; delete caja.dataset.palo; delete pend.dataset.s; delete gente.dataset.p; delete gente.dataset.f; delete coro.dataset.p;
    pend.style.removeProperty('transform');
  }
  /** Pone la piñata de la ronda, entera y sin grietas, y deja el patio listo. */
  function armarPatio() {
    vaciarPatio();
    const R = RONDAS[st.ronda], c = COLORES_PINATA[R.id];
    pina.innerHTML = pinataSvg(R.id, 'p');
    pend.style.setProperty('--c1', c[0]); pend.style.setProperty('--c2', c[1]); pend.style.setProperty('--c3', c[2]);
    pend.dataset.grieta = '0';
    pintarPatio();
  }
  /** Deja la piñata y el aro donde dice la partida. Las medidas van en unidades del contenedor: no hay que medir la pantalla. */
  function pintarPatio() {
    if (!st) return;
    const th = st.fase === 'golpes' ? anguloDe(st) : 0, t = `rotate(${th.toFixed(2)}deg)`;
    if (t !== giro) { giro = t; pend.style.transform = t; }
    const ven = (2 * LARGO * Math.sin(ventanaDe(st) * Math.PI / 180)).toFixed(1);
    if (aro.dataset.v !== ven) { aro.dataset.v = ven; aro.style.setProperty('--aro', `${ven}cqh`); }
    const g = st.fase === 'golpes' || st.fase === 'cuento' ? '' : '1';
    if ((aro.hidden ? '1' : '') !== g) aro.hidden = !!g;
    const dato = st.palo.fase === 'golpe' ? '1' : '';
    if ((caja.dataset.palo || '') !== dato) { if (dato) caja.dataset.palo = dato; else delete caja.dataset.palo; }
  }
  function grietas() {
    const R = RONDAS[st.ronda], g = st.golpes === 0 ? 0 : st.golpes >= R.golpes - 1 ? 2 : 1;
    pend.dataset.grieta = String(g);
  }
  function romperPina() {
    pend.dataset.rota = '1';
    if (!quieto()) {
      // la piñata se parte en dos mitades que salen volando, un destello y el estallido de papel
      pina.insertAdjacentHTML('beforeend', `<span class="mj-pin-mitad" data-m="i">${pina.firstElementChild ? pina.firstElementChild.outerHTML : ''}</span><span class="mj-pin-mitad" data-m="d">${pina.firstElementChild ? pina.firstElementChild.outerHTML : ''}</span>`);
      confeti.innerHTML = `<b class="mj-pin-pop"></b>${CONFETI.map((v) => `<i style="${v}"></i>`).join('')}`;
    }
    dulcesEl.innerHTML = st.dulces.map((d) => {
      const n = nombreDulce(d.id);
      return `<button type="button" class="mj-pin-dulce" data-pin-d="${d.k}" style="--k:${d.k}" aria-label="${esc(`${Lt(n)} (${Ln(n)})`)}"><kbd class="mj-bri-teclas" aria-hidden="true">${d.k + 1}</kbd>${dulceSvg(d.id)}</button>`;
    }).join('');
    dulcesEl.hidden = false;
    // cada dulce sale del punto del golpe y cae hasta su lugar: se calcula de dónde, en las medidas del patio (no se ve afectado por girar el teléfono)
    if (!quieto()) {
      const bx = escena.clientWidth * 0.55, by = escena.clientHeight * 0.46;
      for (const b of botonesDulce()) {
        b.style.setProperty('--dx', `${Math.round(bx - (dulcesEl.offsetLeft + b.offsetLeft + b.offsetWidth / 2))}px`);
        b.style.setProperty('--dy', `${Math.round(by - (dulcesEl.offsetTop + b.offsetTop + b.offsetHeight / 2))}px`);
      }
    }
  }
  function darPalazo() {
    if (fase() !== 'golpes') return;
    if (!golpear(st)) return;
    atenderEventos(); pintarPatio();
  }
  function elegir(k) {
    if (fase() !== 'dulces') return;
    if (!tocarDulce(st, k)) return;
    atenderEventos(); pintarHud();
  }
  function pista() {
    if (fase() !== 'dulces' || !pedirPista(st)) return;
    atenderEventos();
  }
  function oir() { if (fase() === 'dulces' && st.pedido && conVoz()) decir(Lt(pedidoDe(st.pedido.id)), meta(), 'granma'); }
  /** Lo que pide Granma, en el idioma que se aprende; con la pista, también en el propio. Nunca se rotula el dulce: hay que reconocerlo. */
  function pintarPedido() {
    const p = st && st.pedido;
    if (!p || st.fase !== 'dulces') { elPedido.innerHTML = ''; return; }
    const t = pedidoDe(p.id);
    elPedido.innerHTML = `<span aria-hidden="true">👵 </span><b lang="${meta()}">${esc(Lt(t))}</b>${p.pista ? `<small lang="${nativo()}">💡 ${esc(Ln(nombreDulce(p.id)))}</small>` : ''}`;
  }

  // ---------------------------------------------------------------- cada cuadro
  function cuadro(ahora) {
    if (!corre || pausa) return;
    const dt = ultimo ? Math.min(0.05, (ahora - ultimo) / 1000) : 1 / 60;
    ultimo = ahora;
    pasoPinata(st, dt);
    if (st.eventos.length) { atenderEventos(); pintarHud(); }
    if (st.fin) { acabar(); return; }
    if (st.fase !== 'cuento') pintarPatio();
    raf = requestAnimationFrame(cuadro);
  }
  /** La gente grita: el globo dice la frase (siempre en español, es la tradición, con el inglés abajo) y, si hay voz, se oye. */
  function gritar(d, conVozDeLaGente = true) {
    coro.innerHTML = `<b lang="es">${esc(d.es)}</b><small lang="en">${esc(d.en)}</small>`;
    for (const el of [coro, gente]) { delete el.dataset.p; void el.offsetWidth; el.dataset.p = '1'; } // se reinicia el movimiento
    if (conVozDeLaGente && conVoz()) decir(d.es, 'es', 'marchante');
  }
  /** La porra de cada palazo: el pedacito del canto que toca. */
  const porra = (conVozDeLaGente = true) => gritar(CANTO[st.golpes % CANTO.length], conVozDeLaGente);
  function atenderEventos() {
    const eventos = st.eventos.splice(0);
    let nueva = false, alDulce = false;
    for (const e of eventos) {
      if (e.tipo === 'palo') { sfx(240, 0.07, 0, 'sawtooth', 0.03); porra(); }
      else if (e.tipo === 'golpe') {
        const d = dichoDe(e);
        grietas();
        pend.dataset.s = pend.dataset.s === 'a' ? 'b' : 'a'; // otro valor: se reinicia el meneo
        decirle(`✓ <b lang="${meta()}">${esc(Lt(d))}</b> <small lang="${nativo()}">${esc(Ln(d))}</small> <em>+${e.puntos}</em>${e.racha >= 2 ? ` <small>${u(`${e.racha} seguidos`, `${e.racha} in a row`)}</small>` : ''}`, 'bien');
        sfx(150, 0.09, 0, 'square', 0.08); sfx(620 + 70 * e.linea, 0.07, 0.03, 'triangle', 0.06);
      } else if (e.tipo === 'falla') {
        const d = dichoDe(e);
        decirle(`🪄 ${esc(u(d.es, d.en))}`);
        sfx(300, 0.08, 0, 'sine', 0.04);
      } else if (e.tipo === 'rompe') {
        const d = dichoDe(e);
        grietas(); romperPina(); alDulce = true;
        delete gente.dataset.f; void gente.offsetWidth; gente.dataset.f = '1'; // todos saltan de gusto
        gritar({ es: '¡Bravo, se rompió!', en: 'Hooray, it broke!' }, false);
        decirle(`🎉 ${esc(u(d.es, d.en))}`, 'bien');
        sfx(523, 0.07, 0, 'triangle', 0.07); sfx(659, 0.07, 0.07, 'triangle', 0.07); sfx(784, 0.07, 0.14, 'triangle', 0.07); sfx(1047, 0.16, 0.21, 'triangle', 0.07);
      } else if (e.tipo === 'pedido') {
        pintarPedido();
        if (conVoz()) decir(Lt(pedidoDe(e.id)), meta(), 'granma');
      } else if (e.tipo === 'dulce') {
        const d = dichoDe(e), b = dulcesEl.querySelector(`[data-pin-d="${e.k}"]`);
        if (b) { b.dataset.tomado = '1'; b.inert = true; } // se queda su lugar en la fila, pero ya no se toca
        decirle(`✓ ${par(nombreDulce(e.id))} <em>+${e.puntos}</em><span class="solo-lector"> ${esc(u(d.es, d.en))}</span>`, 'bien');
        sfx(880, 0.06, 0, 'square', 0.05); sfx(1175, 0.08, 0.05, 'square', 0.05);
        const sig = botonesDulce().find((x) => !x.dataset.tomado);
        if (sig && st.fase === 'dulces') sig.focus({ preventScroll: true });
      } else if (e.tipo === 'otro') {
        const d = dichoDe(e);
        decirle(`🤔 ${esc(u(d.es, d.en))}`);
        sfx(330, 0.09, 0, 'sine', 0.05);
      } else if (e.tipo === 'pista') { pintarPedido(); sfx(660, 0.06, 0, 'triangle', 0.05); }
      else if (e.tipo === 'empieza') {
        const d = dichoDe(e);
        decirle(esc(u(d.es, d.en)));
        porra(false);
      } else if (e.tipo === 'ronda') {
        cuenta = cuentaDe(e);
        pintarPedido();
        decirle(`🎉 ${u(`¡Piñata ${e.ronda + 1} completa!`, `Piñata ${e.ronda + 1} complete!`)} <em>+${e.bono}</em>`, 'bien');
        sfx(784, 0.08, 0.12, 'triangle', 0.07); sfx(988, 0.08, 0.2, 'triangle', 0.07); sfx(1319, 0.16, 0.28, 'triangle', 0.07);
      } else if (e.tipo === 'cuento') nueva = true;
    }
    if (nueva) { armarPatio(); pintarCarta(); }
    bloquear();
    // al romperse, el patio deja de tocarse: el foco pasa al primer dulce (si no, se perdería en el cuerpo de la página)
    if (alDulce && fase() === 'dulces') { const d = botonesDulce().find((x) => !x.dataset.tomado); if (d) d.focus({ preventScroll: true }); }
  }
  function pintarHud() {
    const R = st ? RONDAS[st.ronda] : RONDAS[0];
    const medio = st && st.fase === 'dulces' ? `<span><i class="solo-lector">${u('Dulces', 'Sweets')}: </i><i aria-hidden="true">🍬 </i><b>${st.cogidos}</b>/${R.pide}</span>`
      : `<span><i class="solo-lector">${u('Golpes', 'Hits')}: </i><i aria-hidden="true">🎯 </i><b>${st ? st.golpes : 0}</b>/${R.golpes}</span>`;
    const t = `<span><i class="solo-lector">${u('Puntos', 'Points')}: </i><i aria-hidden="true">⭐ </i><b>${st ? st.puntos : 0}</b></span>${medio}`
      + `<span class="mj-bri-donde"><i aria-hidden="true">📖 </i>${u('Piñata', 'Piñata')} <b>${st ? st.ronda + 1 : 1}</b>/${RONDAS.length}</span>`;
    if (t !== hudTxt) { hudTxt = t; hud.innerHTML = t; }
  }

  // ---------------------------------------------------------------- mandos
  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    if (b === dale) { darPalazo(); return; }
    if (b.dataset.pinD != null) { elegir(+b.dataset.pinD); return; }
    const a = b.dataset.pin;
    if (a === 'jugar') empezar();
    else if (a === 'seguir') seguir();
    else if (a === 'vamos') vamos();
    else if (a === 'pista') pista();
    else if (a === 'oir') oir();
    else if (a === 'pausa') { if (corre && !pausa) pausar(); }
    else if (a === 'salir') cerrar();
  }
  const DEL_JUEGO = /^(Arrow(Left|Right|Up|Down)|[wasdWASD 1-5]|Enter)$/;
  /** ¿El foco está en un botón de la barra o de las portadas (que se activa con Espacio y Enter por sí solo)? */
  const enOtroBoton = () => { const f = document.activeElement; return !!(f && f.closest && f.closest('button') && f !== dale && !dulcesEl.contains(f)); };
  function alTecla(ev) {
    if (caja.hidden) return;
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); if (corre && !pausa) pausar(); else cerrar(); return; }
    if (ev.ctrlKey || ev.metaKey || ev.altKey || !DEL_JUEGO.test(ev.key)) return;
    ev.stopPropagation(); // que no se mueva el vehículo que quedó detrás (Enter y la barra siguen apretando el botón con el foco)
    const f = fase();
    if (f === 'golpes' && (ev.key === ' ' || ev.key === 'Enter') && !enOtroBoton()) { ev.preventDefault(); if (!ev.repeat) darPalazo(); return; }
    if (f !== 'dulces') return;
    const bs = botonesDulce().filter((x) => !x.dataset.tomado);
    if (ev.key >= '1' && ev.key <= '5') { ev.preventDefault(); const b = dulcesEl.querySelector(`[data-pin-d="${+ev.key - 1}"]`); if (b && !b.dataset.tomado && !ev.repeat) elegir(+ev.key - 1); }
    else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      ev.preventDefault();
      if (!bs.length) return;
      const k = bs.indexOf(document.activeElement), paso = ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' ? -1 : 1;
      bs[k < 0 ? 0 : Math.max(0, Math.min(bs.length - 1, k + paso))].focus({ preventScroll: true });
    }
  }
  function alSoltarTecla(ev) {
    if (caja.hidden || !DEL_JUEGO.test(ev.key)) return;
    ev.stopPropagation();
    if (fase() === 'golpes' && (ev.key === ' ' || ev.key === 'Enter') && !enOtroBoton()) ev.preventDefault(); // que el botón del patio no cuente otro toque al soltar
  }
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
      corre = false; cancelAnimationFrame(raf); callar(); vaciarPatio();
      caja.removeEventListener('click', alClic);
      window.removeEventListener('keydown', alTecla, true);
      window.removeEventListener('keyup', alSoltarTecla, true);
      document.removeEventListener('visibilitychange', alOcultar);
      caja.remove();
    },
  };
}
