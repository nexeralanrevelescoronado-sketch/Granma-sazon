// Controles de «Manejar» (SPEC-manejo §5): teclado, pantalla táctil y control de juego, todo a una sola entrada
// `{ acel, freno, giro, mano, derrape }` (giro positivo = izquierda). Las teclas son de todo o nada; por eso el volante se suaviza (sube en
// ~0,15 s y regresa solo al centro más rápido), como en los juegos de carreras arcade. Lo táctil ya es proporcional.
//
// Celular: la mitad izquierda es el volante (deslizar el dedo a los lados desde donde se tocó), abajo a la derecha los pedales
// (acelerar y frenar), el botón de derrapar y la marcha P/D (estacionar y manejar). Los pedales son botones con `data-pedal`, los pone la vista.
// P pone el freno de mano fijo y suelta el acelerador hasta que se elige D; el freno de mano de teclado (Espacio) sigue igual.
// Con el juego girado 90° (pantalla horizontal en un teléfono vertical, js/manejo/horizontal.js) el volante se lee en el eje girado.
// Si la persona lo activó, el teléfono también es volante: se inclina a los lados (js/manejo/inclinar.js). El dedo manda mientras toca.
import { ejeHorizontal } from './horizontal.js';

const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const fin = (x, d = 0) => (Number.isFinite(x) ? x : d);

/** El volante del teclado: va hacia `objetivo` a `subir` por segundo, y regresa al centro a `bajar` por segundo. Puro. */
export function suavizarGiro(actual, objetivo, dt, { subir = 6, bajar = 9 } = {}) {
  const a = fin(actual), o = lim(fin(objetivo), -1, 1), d = Math.max(0, fin(dt));
  const hacia = o === 0 || Math.sign(o) !== Math.sign(a) ? bajar : subir;
  const paso = hacia * d;
  return Math.abs(o - a) <= paso ? o : a + Math.sign(o - a) * paso;
}

/** Del desplazamiento horizontal del dedo (px) al giro −1..1: 70 px de lado es el volante completo, con una zona muerta pequeña. */
export function giroDeArrastre(dx, ancho = 70) {
  const x = -fin(dx) / Math.max(20, ancho); // a la derecha (dx > 0) es giro negativo
  const z = 0.06;
  if (Math.abs(x) < z) return 0;
  return lim((x - Math.sign(x) * z) / (1 - z), -1, 1);
}

const TECLAS = {
  acel: ['ArrowUp', 'KeyW'], freno: ['ArrowDown', 'KeyS'], izq: ['ArrowLeft', 'KeyA'], der: ['ArrowRight', 'KeyD'], mano: ['Space'], nitro: ['KeyN', 'ShiftLeft', 'ShiftRight'], truco: ['KeyT'], claxon: ['KeyH'], objeto: ['KeyE'], trotar: ['ShiftLeft', 'ShiftRight'], bajar: ['KeyF'],
};

/**
 * Escucha teclado, toques y control de juego sobre `zona` (el elemento de la escena). `pedales` es el contenedor de los botones
 * con `data-pedal="acel|freno|mano|derrape|nitro"` y la marcha en botones `data-marcha="P|D"`. `nitro` (bool, por omisión false) dice si el nitro
 * vale aquí (solo en las carreras: pista cerrada); se aprieta con su botón, con N o Shift, o con el botón R1 del control. `truco` (botón, T o R3:
 * los trucos de la moto) y `claxon` (botón, H o L3) se leen como pedales; `extras` son otros contenedores con botones `data-pedal` (el claxon
 * vive arriba, con los botones de la cámara). Devuelve { leer(dt) → entrada, soltar(), destruir() }. `alCamara` se llama con «C» o con el
 * botón Y/triángulo del control. `aPie()` (opcional) dice si la persona va caminando (SPEC-manejo-a-pie). `girada()` dice si el juego está girado 90° con CSS (entonces «a los lados» es a lo largo de la pantalla).
 * `inclinar` (opcional) es el lector del sensor: `{ leer(dt) → giro −1..1 }`.
 */
export function crearControles({ zona, pedales, alCamara, alAccion, aPie: estaAPie, girada, inclinar, alMarcha, nitro: conNitro = false, extras = [] } = {}) {
  const estaGirada = () => (typeof girada === 'function' ? !!girada() : false);
  const eje = (e) => ejeHorizontal(e.clientX, e.clientY, zona.getBoundingClientRect(), estaGirada());
  const abajo = new Set();
  const toque = { volante: null, x0: 0, giro: 0 }; // dedo del volante
  const pedal = { acel: new Set(), freno: new Set(), mano: new Set(), derrape: new Set(), nitro: new Set(), truco: new Set(), claxon: new Set(), objeto: new Set() }; // dedos sobre cada pedal
  let giroTeclas = 0, ultBotonCam = false;
  const oyentes = [];
  const oir = (el, ev, fn, op) => { if (!el) return; el.addEventListener(ev, fn, op); oyentes.push(() => el.removeEventListener(ev, fn, op)); };
  let objetoToque = false; // el objeto se usa al apretar: se recuerda el toque hasta el siguiente cuadro
  const esTecla = (e) => Object.values(TECLAS).some((l) => l.includes(e.code));

  oir(window, 'keydown', (e) => {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.code === 'KeyC' && !e.repeat) { if (typeof alCamara === 'function') alCamara(); return; }
    if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && !e.altKey) { if (!e.repeat && typeof alAccion === 'function') alAccion(); e.preventDefault(); return; } // F: bajar o subir (A pie, SPEC-manejo-a-pie)
    if (esTecla(e)) { abajo.add(e.code); e.preventDefault(); if (e.code === 'KeyE' && !e.repeat) objetoToque = true; }
  });
  oir(window, 'keyup', (e) => { abajo.delete(e.code); });
  oir(window, 'blur', () => soltar());

  // volante: un dedo en la mitad izquierda de la escena
  oir(zona, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse' || toque.volante !== null) return;
    const p = eje(e);
    if (p.x > p.ancho * 0.5) return;
    toque.volante = e.pointerId; toque.x0 = p.x; toque.giro = 0;
    try { zona.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
  });
  oir(zona, 'pointermove', (e) => { if (e.pointerId === toque.volante) toque.giro = giroDeArrastre(eje(e).x - toque.x0); });
  const finVolante = (e) => { if (e.pointerId === toque.volante) { toque.volante = null; toque.giro = 0; } };
  oir(zona, 'pointerup', finVolante); oir(zona, 'pointercancel', finVolante);

  // pedales: varios dedos a la vez (acelerar y freno de mano juntos para derrapar)
  const cajas = [pedales, ...(Array.isArray(extras) ? extras : [])].filter(Boolean);
  const botonDe = (k) => { for (const c of cajas) { const b = c.querySelector(`[data-pedal="${k}"]`); if (b) return b; } return null; };
  const alApretar = (e) => {
    const b = e.target.closest && e.target.closest('[data-pedal]');
    if (!b) return;
    e.preventDefault();
    if (b.dataset.apagado === '1') return; // un botón apagado (derrapar en la moto) no hace nada
    pedal[b.dataset.pedal]?.add(e.pointerId);
    if (b.dataset.pedal === 'objeto') objetoToque = true; // un toque rápido (bajar y subir entre dos cuadros) también cuenta
    b.dataset.activo = '1';
    try { b.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
  };
  const soltarPedal = (e) => {
    for (const k of Object.keys(pedal)) if (pedal[k].delete(e.pointerId)) { const b = botonDe(k); if (b && !pedal[k].size) b.dataset.activo = '0'; }
  };
  for (const c of cajas) {
    oir(c, 'pointerdown', alApretar);
    oir(c, 'pointerup', soltarPedal); oir(c, 'pointercancel', soltarPedal); oir(c, 'lostpointercapture', soltarPedal);
    oir(c, 'contextmenu', (e) => { if (e.target.closest && e.target.closest('[data-pedal]')) e.preventDefault(); });
  }

  // marcha: P estaciona (freno de mano fijo, sin gas) y D deja manejar; empieza en D
  let marcha = 'D', pidioAndar = false;
  const pintarMarcha = () => { if (pedales) for (const b of pedales.querySelectorAll('[data-marcha]')) b.setAttribute('aria-pressed', String(b.dataset.marcha === marcha)); };
  function ponerMarcha(m) {
    if (m !== 'P' && m !== 'D') return;
    const cambio = m !== marcha; marcha = m; pidioAndar = false; pintarMarcha();
    if (cambio && typeof alMarcha === 'function') alMarcha(m, 'elegida');
  }
  oir(pedales, 'click', (e) => { const b = e.target.closest && e.target.closest('[data-marcha]'); if (b) ponerMarcha(b.dataset.marcha); });
  pintarMarcha();

  function mando() {
    const lista = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : null;
    if (!lista) return null;
    for (const g of lista) {
      if (!g || !g.connected) continue;
      const b = (i) => (g.buttons[i] ? fin(g.buttons[i].value, g.buttons[i].pressed ? 1 : 0) : 0);
      const eje = fin(g.axes[0]);
      const cam = b(3) > 0.5;
      if (cam && !ultBotonCam && typeof alCamara === 'function') alCamara();
      ultBotonCam = cam;
      return { acel: Math.max(b(7), b(0)), freno: Math.max(b(6), b(1) > 0.5 ? 1 : 0), giro: Math.abs(eje) > 0.08 ? -eje : 0, mano: b(2) > 0.5, derrape: b(4) > 0.5, nitro: b(5) > 0.5, claxon: b(10) > 0.5, truco: b(11) > 0.5, objeto: b(12) > 0.5 };
    }
    return null;
  }

  const t = (k) => TECLAS[k].some((c) => abajo.has(c));
  const entrada = { acel: 0, freno: 0, giro: 0, mano: false, derrape: false, nitro: false, truco: false, claxon: false, objeto: false, trotar: false };
  /** `aPie`: va caminando (SPEC-manejo-a-pie): el acelerador es caminar, el freno es ir hacia atrás, Shift es trotar; no valen P, nitro, truco ni objeto. */
  function leer(dt, aPie = typeof estaAPie === 'function' && !!estaAPie()) {
    const obj = (t('izq') ? 1 : 0) - (t('der') ? 1 : 0);
    giroTeclas = suavizarGiro(giroTeclas, obj, dt);
    const m = mando();
    entrada.acel = Math.max(t('acel') ? 1 : 0, pedal.acel.size ? 1 : 0, m ? m.acel : 0);
    entrada.freno = Math.max(t('freno') ? 1 : 0, pedal.freno.size ? 1 : 0, m ? m.freno : 0);
    entrada.mano = t('mano') || pedal.mano.size > 0 || !!(m && m.mano);
    entrada.derrape = pedal.derrape.size > 0 || !!(m && m.derrape);
    entrada.nitro = !!conNitro && (t('nitro') || pedal.nitro.size > 0 || !!(m && m.nitro));
    entrada.truco = t('truco') || pedal.truco.size > 0 || !!(m && m.truco);
    entrada.claxon = t('claxon') || pedal.claxon.size > 0 || !!(m && m.claxon);
    entrada.objeto = objetoToque || t('objeto') || pedal.objeto.size > 0 || !!(m && m.objeto);
    objetoToque = false; // carreras de fiesta: usar lo de la caja (E, 🪅 o la cruceta arriba)
    entrada.trotar = !!aPie && t('trotar');
    if (aPie) { entrada.mano = false; entrada.derrape = false; entrada.nitro = false; entrada.truco = false; entrada.objeto = false; entrada.claxon = false; } // a pie solo se camina
    else if (marcha === 'P') { // estacionado: el carro no se mueve; si piden gas, se avisa una vez que falta la D
      if (entrada.acel > 0 && !pidioAndar) { pidioAndar = true; if (typeof alMarcha === 'function') alMarcha('P', 'andar'); } else if (entrada.acel === 0) pidioAndar = false;
      entrada.acel = 0; entrada.freno = 0; entrada.derrape = false; entrada.nitro = false; entrada.truco = false; entrada.objeto = false; entrada.mano = true; // el claxon sí suena estacionado
    }
    // el sensor se lee siempre (para que su suavizado no se atrase), pero el dedo en el volante manda
    const inclinado = inclinar ? fin(inclinar.leer(dt)) : 0;
    const tactil = toque.volante !== null ? toque.giro : inclinado;
    entrada.giro = lim(giroTeclas + tactil + (m ? m.giro : 0), -1, 1);
    return entrada;
  }
  function soltar() {
    abajo.clear(); giroTeclas = 0; toque.volante = null; toque.giro = 0;
    for (const k of Object.keys(pedal)) pedal[k].clear();
    for (const c of cajas) for (const b of c.querySelectorAll('[data-pedal]')) b.dataset.activo = '0';
  }
  function destruir() { soltar(); for (const f of oyentes) f(); oyentes.length = 0; }
  return { leer, soltar, destruir, usaVolante: () => toque.volante !== null, marcha: () => marcha, ponerMarcha };
}
