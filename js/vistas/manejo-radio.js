// Manejar: la Radio de Granma (parte T, SPEC-manejo-radio). Botón «📻» arriba a la derecha, junto a la cámara; con la radio prendida
// aparece «⏭» para pasar a la siguiente canción. Granma presenta cada canción en el aviso (con `hablar`, por turnos).
//
// Se calla sola (y vuelve cuando se puede) con la pestaña oculta o durante una llamada de voz; si se apaga el sonido de la app (🔇),
// la radio se apaga. Si el teléfono no puede sonar, Granma lo dice: nunca se finge que suena. No guarda nada ni manda nada.
// Movimiento: ninguno; el botón prendido solo cambia de color.
import { u } from '../state.js';
import { sonidoActivo } from '../audio.js';
import { tocar, parar } from '../musica.js';
import { canciones, duracion, programa, VOLUMEN_RADIO, AVISOS } from '../manejo/radio.js';

const T = (o) => u(o.es, o.en);

/**
 * @param {{ mj:HTMLElement, hablar(texto:string, clave?:string):void, callado?:()=>boolean, ganados?:string[], azar?:()=>number }} op
 *   `callado`: true mientras la radio debe esperar (por ejemplo, en una llamada de voz)
 * @returns {{ prendida():boolean, cancion():object|null, destruir():void }}
 */
export function montarRadio({ mj, hablar = () => {}, callado = () => false, ganados = [], azar = Math.random }) {
  const der = mj.querySelector('.mj-der');
  const lista = canciones(ganados);
  if (!der || !lista.length) return { prendida: () => false, cancion: () => null, destruir() {} };
  const caja = document.createElement('div');
  caja.className = 'mj-radio-caja';
  caja.innerHTML = `<button type="button" class="mj-btn mj-icono mj-radio" data-radio="prender" aria-pressed="false"><span aria-hidden="true">📻</span><span class="solo-lector" data-radio-lector></span></button>
    <button type="button" class="mj-btn mj-icono" data-radio="otra" aria-label="${u('Otra canción', 'Next song')}" hidden><span aria-hidden="true">⏭</span></button>`;
  der.prepend(caja);
  const bPrender = caja.querySelector('[data-radio="prender"]'), bOtra = caja.querySelector('[data-radio="otra"]'), lector = caja.querySelector('[data-radio-lector]');
  const inicio = Math.floor(azar() * lista.length);
  let on = false, suena = false, k = 0, actual = null, tFin = 0, tVigila = 0;

  function pintar() {
    bPrender.setAttribute('aria-pressed', String(on));
    lector.textContent = on && actual
      ? u(`Radio Granma, prendida: suena «${actual.tonada.es}». Tocar para apagarla.`, `Radio Granma, on: playing “${actual.tonada.en}”. Tap to turn it off.`)
      : u('Prender la Radio Granma', 'Turn on Radio Granma');
    bPrender.title = on && actual ? `📻 ${T({ es: actual.tonada.es, en: actual.tonada.en })}` : u('Radio Granma', 'Radio Granma');
    bOtra.hidden = !on;
    if (on) mj.dataset.radio = '1'; else delete mj.dataset.radio;
  }
  /** Suena la canción `k`. `presentar`: Granma la anuncia (al volver de una pausa ya no). */
  function sonar(presentar = true) {
    actual = programa(k, lista, inicio);
    if (!tocar(actual.tonada, { volumen: VOLUMEN_RADIO })) { apagar(false); hablar(`👵 ${T(AVISOS.noPudo)}`, 'radio'); return; }
    suena = true;
    if (presentar) { hablar(`📻 ${T(actual.presenta)}`, 'radio'); if (actual.cosita) hablar(`👵 ${T(actual.cosita)}`, 'radio-cosita'); }
    clearTimeout(tFin);
    tFin = setTimeout(() => { k++; sonar(); }, duracion(actual.tonada) * 1000);
    pintar();
  }
  function pausar() {
    if (!suena) return;
    suena = false; parar(); clearTimeout(tFin);
  }
  /** Cada segundo (y al cambiar de pestaña): ¿debe sonar? */
  function vigilar() {
    if (!on) return;
    if (!sonidoActivo()) { apagar(false); return; }
    const puede = !document.hidden && !callado();
    if (!puede) pausar();
    else if (!suena) sonar(false);
  }
  function prender() {
    if (!sonidoActivo()) { hablar(`👵 ${T(AVISOS.sinSonido)}`, 'radio'); return; }
    on = true;
    clearInterval(tVigila); tVigila = setInterval(vigilar, 1000);
    if (document.hidden || callado()) { actual = programa(k, lista, inicio); pintar(); return; }
    sonar();
  }
  function apagar(decir = true) {
    const estaba = on;
    on = false; suena = false; actual = null;
    parar(); clearTimeout(tFin); clearInterval(tVigila);
    pintar();
    if (decir && estaba) hablar(`👵 ${T(AVISOS.apagada)}`, 'radio');
  }
  function alClic(ev) {
    const b = ev.target.closest('[data-radio]');
    if (!b) return;
    if (b.dataset.radio === 'prender') { if (on) apagar(); else prender(); }
    else if (b.dataset.radio === 'otra' && on) { k++; if (suena || !(document.hidden || callado())) sonar(); else { actual = programa(k, lista, inicio); pintar(); } }
  }
  caja.addEventListener('click', alClic);
  document.addEventListener('visibilitychange', vigilar);
  pintar();

  return {
    prendida: () => on,
    cancion: () => (actual ? actual.tonada : null),
    destruir() {
      apagar(false);
      caja.removeEventListener('click', alClic);
      document.removeEventListener('visibilitychange', vigilar);
      caja.remove();
    },
  };
}
