// Vista «Granma: Recorrido de México — Barranca de Huentitán» (#/barranca y #/barranca/<ruta>): caminar en 3D por tres rutas de la
// barranca (Camino Empedrado, Las Vías y el Descenso al Río Santiago), bajar y subir con resistencia, escalar los tramos parados y mirar
// alrededor en 360° en primera o tercera persona. El tablero (HUD) es HTML real encima del lienzo:
//   arriba a la izquierda  título, ruta, gráfica de altura (Descenso / Ascenso con el punto de quien camina), resistencia y distancia
//   arriba a la derecha    cambio 1ª / 3ª persona y la marca «Vista 360° activa · Cámara libre»
//   abajo a la izquierda   el aviso del momento, la cruceta, «Subir escalando», «Agarrar» y la barra de esfuerzo al escalar
//   abajo a la derecha     el selector de rutas (lleva a quien camina al inicio de la ruta elegida)
// Un solo bucle (requestAnimationFrame) que se detiene con la pestaña oculta. Es una ilustración dibujada con código: las distancias y
// alturas son del juego, no medidas reales (se dice en pantalla).
import { u, figuraJuego, elegirFigura, tratoDeFigura, fijarTratoJuego } from '../state.js';
import { reducirMovimiento } from '../util.js';
import { SinDescargar } from '../datos.js';
import { RUTAS, rutaPorId, crearMarcha, pasoMarcha, teletransportar, muestrasAltitud } from '../barranca/ruta.js';
import { crearEscena, difRumbo, PITCH_MIN, PITCH_MAX, DIST_MIN, DIST_MAX } from '../barranca/escena.js';
import { FUENTE, ALTURA_INICIO_REAL } from '../barranca/relieve-datos.js';
import { perfiles as perfilesMundo } from '../barranca/mundo.js';

const RUTA_CSS = 'css/barranca.css';
const GIRO_TECLA = 90;           // grados por segundo al girar la cámara con ◀ ▶ o A / D
const SIGUE_TRAS = 1.4;          // s sin tocar la cámara para que vuelva sola detrás de quien camina
const PASO_RAD_M = 3.4;          // cuánto avanza el balanceo de piernas por metro

const SOBRE = {
  es: 'Un cañón profundo que talló el Río Grande de Santiago, en el noreste de Guadalajara; sus paredes bajan unos 600 metros de promedio.',
  en: 'A deep canyon carved by the Río Grande de Santiago, in the northeast of Guadalajara; its walls drop about 600 meters on average.',
  fuente: 'https://en.wikipedia.org/wiki/Barranca_de_Huentit%C3%A1n',
};

function cargarCSS() {
  return new Promise((resolver, rechazar) => {
    let link = document.querySelector('link[data-barranca-css]');
    if (link && link.sheet) return resolver(link);
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = RUTA_CSS; link.dataset.barrancaCss = '1'; document.head.appendChild(link); }
    const t = setTimeout(() => resolver(link), 4000);
    link.addEventListener('load', () => { clearTimeout(t); resolver(link); });
    link.addEventListener('error', () => { clearTimeout(t); link.remove(); rechazar(new SinDescargar(RUTA_CSS)); });
  });
}
const unCuadro = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Distancia en el tablero: metros hasta 1 km, luego km con dos decimales. */
export function textoDistancia(m) {
  const v = Math.max(0, Number(m) || 0);
  return v < 1000 ? `${Math.round(v)} m` : `${(v / 1000).toFixed(2)} km`;
}

/** Puntos de la gráfica de altura (viewBox 0 0 200 60): { bajada, subida (atributo d), punto(s) → [x, y] }. */
export function graficaAltura(pf, ancho = 200, alto = 60) {
  const m = muestrasAltitud(pf, 72), pad = 6, rango = Math.max(1, pf.maxY - pf.minY);
  const X = (s) => pad + (s / pf.largo) * (ancho - 2 * pad), Y = (y) => pad + (1 - (y - pf.minY) / rango) * (alto - 2 * pad);
  const linea = (lista) => lista.map((q, i) => `${i ? 'L' : 'M'}${X(q.s).toFixed(1)} ${Y(q.y).toFixed(1)}`).join(' ');
  const bajada = m.filter((q) => q.s <= pf.sBajo + 1e-6), subida = m.filter((q) => q.s >= pf.sBajo - pf.largo / 71);
  return { bajada: linea(bajada), subida: subida.length > 1 && pf.sBajo < pf.largo - 1 ? linea(subida) : '', punto: (s) => { const q = pf.puntoEn(s, {}); return [X(s), Y(q.y)]; } };
}

/** El aviso del momento según lo que pasa (texto corto; el mismo en pantalla y para el lector de pantalla). */
export function avisoDe(st, pf) {
  if (st.resbalando) return u('Te soltaste: resbalas hasta el descanso de abajo', 'You let go: sliding down to the rest below');
  if (st.soltado) return u('Descansa para recuperar fuerza (se puede agarrar otra vez al 40 %)', 'Rest to recover (you can grab again at 40%)');
  if (st.escalando) return st.modoEscalar ? u('Escalando: ▲ sube · ▼ baja · [E] soltarse', 'Climbing: ▲ up · ▼ down · [E] let go') : u('Agarrándote de los durmientes: ▲ sube · ▼ baja', 'Gripping the sleepers: ▲ up · ▼ down');
  if (st.borde) return st.borde.sube ? u('[E] Subir escalando · o mantén [Shift] Agarrar durmientes', '[E] Climb up · or hold [Shift] to grip the sleepers') : u('[E] Bajar escalando · o mantén [Shift] Agarrar', '[E] Climb down · or hold [Shift] to grip');
  if (st.s >= pf.largo - 0.5) return pf.ruta.piso === 'vereda' ? u('Llegaste al puente del río. ¡Qué bajada!', 'You reached the river bridge. What a descent!') : u('Llegaste al final de la ruta. ¡Bien hecho!', 'You reached the end of the route. Well done!');
  if (st.energia < 0.25) return u('Poca fuerza: párate un momento a descansar', 'Low stamina: stop for a moment to rest');
  return u('▲ avanzar · ◀ ▶ girar · arrastra para mirar alrededor', '▲ walk · ◀ ▶ turn · drag to look around');
}

export async function montar(main, { args }) {
  const reducir = reducirMovimiento();
  const espera = document.createElement('div');
  espera.className = 'bh-espera';
  espera.innerHTML = `<h1>${u('Barranca de Huentitán', 'Barranca de Huentitán')}</h1><p>${u('Granma está dibujando la barranca…', 'Granma is drawing the canyon…')}</p>`;
  main.appendChild(espera);
  const limpiezas = [];
  const alSalir = (f) => limpiezas.push(f);
  const limpiar = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };
  // quién camina (el excursionista o la excursionista): Granma le dice «mijo» a él y «mija» a ella mientras se juega
  let figura = figuraJuego();
  fijarTratoJuego(tratoDeFigura(figura));
  alSalir(() => fijarTratoJuego(''));

  const link = await cargarCSS();
  alSalir(() => link.remove());
  await unCuadro();
  if (!espera.isConnected) { limpiar(); return () => {}; }

  // ------------------------------------------------------------------ el armazón y el tablero
  const raiz = document.createElement('section');
  raiz.className = 'bh';
  raiz.setAttribute('aria-labelledby', 'bh-h1');
  raiz.innerHTML = `
    <h1 id="bh-h1" class="bh-oculto">${u('Barranca de Huentitán: recorrido en 3D', 'Barranca de Huentitán: 3D walk')}</h1>
    <canvas class="bh-lienzo" role="img" aria-label="${esc(u('La barranca en 3D: rieles viejos, laderas de roca y el río al fondo', 'The canyon in 3D: old rails, rocky slopes and the river below'))}"></canvas>
    <div class="bh-tele">
      <p class="bh-tit">Granma: ${u('Recorrido de México', 'Tour of Mexico')}</p>
      <p class="bh-sub">Barranca de Huentitán · <span class="bh-ruta-nom"></span></p>
      <svg class="bh-graf" viewBox="0 0 200 60" role="img" aria-label="${esc(u('Gráfica de altura de la ruta', 'Route altitude chart'))}">
        <path class="bh-graf-baja" d=""/><path class="bh-graf-sube" d=""/><circle class="bh-graf-pto" r="4" cx="0" cy="0"/>
      </svg>
      <p class="bh-ley"><span class="bh-ley-b">${u('Descenso', 'Descent')}</span> / <span class="bh-ley-s">${u('Ascenso', 'Ascent')}</span> · <span class="bh-alt"></span></p>
      <div class="bh-energia"><span class="bh-ico" aria-hidden="true">⚡</span><div class="bh-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(u('Resistencia', 'Stamina'))}"><i></i></div></div>
      <p class="bh-dist">${u('Distancia', 'Distance')}: <b class="bh-dist-v">0 m</b></p>
      <p class="bh-nota">${u('Imagen ilustrativa, dibujada con código · relieve: INEGI', 'Illustration drawn with code · terrain: INEGI')}</p>
    </div>
    <div class="bh-der">
      <div class="bh-cam" role="group" aria-label="${esc(u('Cámara', 'Camera'))}">
        <button type="button" data-cam="primera" aria-pressed="false">1ª ${u('Persona', 'Person')}</button>
        <button type="button" data-cam="tercera" aria-pressed="true">3ª ${u('Persona', 'Person')}</button>
      </div>
      <div class="bh-cam bh-quien" role="group" aria-label="${esc(u('¿Quién camina?', 'Who’s walking?'))}">
        <button type="button" data-figura="el" aria-pressed="${figura === 'el'}" aria-label="${esc(u('El excursionista', 'Hiker (he)'))}"><span aria-hidden="true">👨</span> ${u('Él', 'He')}</button>
        <button type="button" data-figura="ella" aria-pressed="${figura === 'ella'}" aria-label="${esc(u('La excursionista', 'Hiker (she)'))}"><span aria-hidden="true">👩</span> ${u('Ella', 'She')}</button>
      </div>
      <p class="bh-360"><b>360°</b> ${u('Vista 360° activa · Cámara libre', '360° view on · Free camera')}</p>
      <button type="button" class="bh-sobre">${u('Sobre el lugar', 'About the place')}</button>
    </div>
    <div class="bh-abajo">
      <p class="bh-aviso" aria-live="polite"></p>
      <div class="bh-agarre" hidden>
        <span class="bh-manos" aria-hidden="true">✋✋</span>
        <span class="bh-agarre-t">${u('Escalando', 'Climbing')}</span>
        <div class="bh-esf" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(u('Esfuerzo', 'Effort'))}"><i></i></div>
      </div>
      <div class="bh-mandos">
        <div class="bh-dpad" role="group" aria-label="${esc(u('Moverse', 'Move'))}">
          <button type="button" class="bh-d bh-d-arr" data-d="arr" aria-label="${esc(u('Avanzar', 'Forward'))}">▲</button>
          <button type="button" class="bh-d bh-d-izq" data-d="izq" aria-label="${esc(u('Girar a la izquierda', 'Turn left'))}">◀</button>
          <button type="button" class="bh-d bh-d-der" data-d="der" aria-label="${esc(u('Girar a la derecha', 'Turn right'))}">▶</button>
          <button type="button" class="bh-d bh-d-abj" data-d="abj" aria-label="${esc(u('Retroceder', 'Back'))}">▼</button>
        </div>
        <div class="bh-acc">
          <button type="button" class="bh-escalar" aria-pressed="false"><kbd>E</kbd> <span>${u('Subir escalando', 'Climb')}</span></button>
          <button type="button" class="bh-shift"><kbd>Shift</kbd> <span class="bh-shift-t">${u('Trotar', 'Jog')}</span></button>
        </div>
      </div>
    </div>
    <nav class="bh-rutas" aria-label="${esc(u('Rutas', 'Routes'))}">
      <p>${u('Rutas', 'Routes')}:</p>
      ${RUTAS.map((r) => `<button type="button" data-ruta="${r.id}" aria-pressed="false" aria-label="${esc(u(r.nombre.es, r.nombre.en))}"><span class="bh-largo">${esc(u(r.nombre.es, r.nombre.en))}</span><span class="bh-corto" aria-hidden="true">${esc(u(r.corto.es, r.corto.en))}</span></button>`).join('')}
    </nav>
    <div class="bh-capa" hidden><p>${u('El dibujo se pausó. Vuelve en un momento…', 'The drawing paused. Back in a moment…')}</p></div>
    <dialog class="bh-dlg" aria-labelledby="bh-dlg-t">
      <h2 id="bh-dlg-t">Barranca de Huentitán</h2>
      <p>${esc(u(SOBRE.es, SOBRE.en))}</p>
      <p class="bh-fuente">${u('Fuente', 'Source')}: <a href="${SOBRE.fuente}" target="_blank" rel="noopener">Wikipedia</a></p>
      <p class="bh-ia">${u('Estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.', 'This information came from the internet and an AI. AI can make mistakes and the information may not be fully verified.')}</p>
      <p>${u('La forma del cañón y las alturas salen de datos del INEGI, a escala real. Los caminos del juego están simplificados para jugar: no son el trazo exacto. Si vas de verdad, ve con alguien más, con agua, gorra y buen calzado.', 'The canyon’s shape and heights come from INEGI data, at real scale. The game’s trails are simplified for play: they are not the exact routes. If you go for real, go with company, water, a cap and good shoes.')}</p>
      <p class="bh-fuente">${u('Cielo, texturas y algunos modelos: Poly Haven (CC0). Lo demás está dibujado con código.', 'Sky, textures and some models: Poly Haven (CC0). Everything else is drawn with code.')}</p>
      <p class="bh-fuente">${esc(u(FUENTE.es, FUENTE.en))} (<a href="${FUENTE.url}" target="_blank" rel="noopener">inegi.org.mx</a>). ${u('Recortado, girado y re-muestreado por Granma Sazón; el INEGI no participó en este juego ni lo avala.', 'Cropped, rotated and resampled by Granma Sazón; INEGI did not take part in this game and does not endorse it.')}</p>
      <form method="dialog"><button type="submit">${u('Cerrar', 'Close')}</button></form>
    </dialog>`;
  espera.replaceWith(raiz);
  alSalir(() => raiz.remove());
  const $ = (s) => raiz.querySelector(s);

  // el recorrido ocupa lo que dejan el encabezado y la barra de abajo (se miden)
  const enc = document.getElementById('encabezado'), nav = document.getElementById('nav');
  const lienzo = $('.bh-lienzo');
  let escena = null;
  const medir = () => {
    const t = enc && !enc.hidden ? Math.max(0, Math.round(enc.getBoundingClientRect().bottom)) : 0;
    const b = nav && !nav.hidden ? Math.max(0, Math.round(window.innerHeight - nav.getBoundingClientRect().top)) : 0;
    raiz.style.top = t + 'px'; raiz.style.bottom = b + 'px';
    const c = raiz.getBoundingClientRect();
    if (escena) escena.redimensionar(Math.round(c.width), Math.round(c.height));
    sucio = true;
  };
  const ro = new ResizeObserver(medir); ro.observe(document.body); alSalir(() => ro.disconnect());
  window.addEventListener('resize', medir); alSalir(() => window.removeEventListener('resize', medir));
  document.documentElement.classList.add('bh-activa'); alSalir(() => document.documentElement.classList.remove('bh-activa'));
  let sucio = true;
  medir();

  escena = crearEscena(lienzo, { reducir, quien: figura, alRecursos: () => { sucio = true; } });   // al llegar el cielo, las texturas o un modelo CC0 se redibuja una vez (sin bucle)
  if (!escena) {
    raiz.classList.add('bh-sin3d');
    $('.bh-capa').hidden = false;
    $('.bh-capa p').textContent = u('Este teléfono no puede dibujar el 3D. Puedes leer sobre la barranca en «Sobre el lugar».', 'This phone can’t draw the 3D. You can read about the canyon in «About the place».');
  }
  medir();

  // ------------------------------------------------------------------ el estado
  const perfiles = new Map(perfilesMundo().map((pf) => [pf.id, pf])); // sin 3D también se puede caminar con el tablero
  const pedida = args && rutaPorId(args[0]) ? args[0] : 'vias';
  let pf = perfiles.get(pedida) || null;
  const st = crearMarcha(0);
  let camara = 'tercera', yaw = 0, pitch = 16, dist = 4.6, frente = 1, mira = 0, fase = 0, tocoCamara = 99, avisoAntes = '';
  const pos = {};

  function elegirRuta(id) {
    const nuevo = perfiles.get(id);
    if (!nuevo) return;
    pf = nuevo; teletransportar(st, pf, 0); frente = 1;
    pf.puntoEn(0, pos); mira = pos.rumbo; yaw = mira; tocoCamara = 99; sucio = true;
    $('.bh-ruta-nom').textContent = u(pf.ruta.corto.es, pf.ruta.corto.en);
    const g = graficaAltura(pf);
    $('.bh-graf-baja').setAttribute('d', g.bajada); $('.bh-graf-sube').setAttribute('d', g.subida);
    raiz._grafica = g;
    for (const b of raiz.querySelectorAll('[data-ruta]')) b.setAttribute('aria-pressed', String(b.dataset.ruta === id));
    if (location.hash !== `#/barranca/${id}`) history.replaceState(null, '', `#/barranca/${id}`);
    pintarTablero(true);
  }

  // ------------------------------------------------------------------ la entrada (teclado, botones y arrastre)
  const teclas = new Set(), botones = new Set();
  let pideEscalar = false;
  const tieneTecla = (...k) => k.some((x) => teclas.has(x));
  const alTecla = (ev) => {
    if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if ($('.bh-dlg').open) return;
    const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (ev.type === 'keydown') {
      if (k === 'v' && !ev.repeat) { ponerCamara(camara === 'tercera' ? 'primera' : 'tercera'); ev.preventDefault(); return; }
      if (k === 'e' && !ev.repeat) { pideEscalar = true; ev.preventDefault(); return; }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'Shift'].includes(k)) { teclas.add(k); if (k.startsWith('Arrow')) ev.preventDefault(); }
    } else teclas.delete(k);
  };
  document.addEventListener('keydown', alTecla); document.addEventListener('keyup', alTecla);
  const soltarTodo = () => { teclas.clear(); botones.clear(); };
  window.addEventListener('blur', soltarTodo);
  alSalir(() => { document.removeEventListener('keydown', alTecla); document.removeEventListener('keyup', alTecla); window.removeEventListener('blur', soltarTodo); });

  // botones que se mantienen (cruceta y Shift): se apretan con el dedo o el ratón y se sueltan al levantarlo o salir
  const mantener = (el, clave) => {
    const on = (ev) => { ev.preventDefault(); botones.add(clave); el.classList.add('bh-on'); if (ev.pointerId != null && el.setPointerCapture) try { el.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } };
    const off = () => { botones.delete(clave); el.classList.remove('bh-on'); };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('lostpointercapture', off);
    el.addEventListener('contextmenu', (ev) => ev.preventDefault());
  };
  for (const b of raiz.querySelectorAll('.bh-d')) mantener(b, b.dataset.d);
  mantener($('.bh-shift'), 'shift');
  $('.bh-escalar').addEventListener('click', () => { pideEscalar = true; });
  for (const b of raiz.querySelectorAll('[data-cam]')) b.addEventListener('click', () => ponerCamara(b.dataset.cam));
  for (const b of raiz.querySelectorAll('[data-figura]')) b.addEventListener('click', () => {
    figura = elegirFigura(b.dataset.figura);
    fijarTratoJuego(tratoDeFigura(figura));
    if (escena && escena.cambiarFigura(figura)) sucio = true;
    for (const x of raiz.querySelectorAll('[data-figura]')) x.setAttribute('aria-pressed', String(x.dataset.figura === figura));
  });
  for (const b of raiz.querySelectorAll('[data-ruta]')) b.addEventListener('click', () => elegirRuta(b.dataset.ruta));
  $('.bh-sobre').addEventListener('click', () => { const d = $('.bh-dlg'); if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', ''); });

  function ponerCamara(c) {
    camara = c === 'primera' ? 'primera' : 'tercera';
    if (camara === 'primera') pitch = 0; else pitch = 16;
    for (const b of raiz.querySelectorAll('[data-cam]')) b.setAttribute('aria-pressed', String(b.dataset.cam === camara));
    sucio = true;
  }

  // arrastrar sobre el lienzo gira la cámara 360°; pellizcar o la rueda acercan (en tercera persona)
  const dedos = new Map();
  let pellizco = 0;
  lienzo.addEventListener('pointerdown', (ev) => { dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); try { lienzo.setPointerCapture(ev.pointerId); } catch { /* sin captura */ } if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
  lienzo.addEventListener('pointermove', (ev) => {
    const prev = dedos.get(ev.pointerId);
    if (!prev) return;
    const dx = ev.clientX - prev[0], dy = ev.clientY - prev[1];
    dedos.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (dedos.size === 2) {
      const [a, b] = [...dedos.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pellizco > 0 && camara === 'tercera') dist = Math.min(DIST_MAX, Math.max(DIST_MIN, dist * (pellizco / Math.max(1, d))));
      pellizco = d;
    } else {
      const k = 0.28;
      yaw += dx * k; pitch = Math.min(camara === 'primera' ? 60 : PITCH_MAX, Math.max(camara === 'primera' ? -60 : PITCH_MIN, pitch + dy * k * (camara === 'primera' ? -1 : 1)));
    }
    tocoCamara = 0; sucio = true;
  });
  const soltarDedo = (ev) => { dedos.delete(ev.pointerId); if (dedos.size < 2) pellizco = 0; };
  lienzo.addEventListener('pointerup', soltarDedo); lienzo.addEventListener('pointercancel', soltarDedo);
  lienzo.addEventListener('wheel', (ev) => { if (camara !== 'tercera') return; ev.preventDefault(); dist = Math.min(DIST_MAX, Math.max(DIST_MIN, dist * (ev.deltaY > 0 ? 1.1 : 0.9))); sucio = true; }, { passive: false });

  // ------------------------------------------------------------------ el tablero
  const barra = $('.bh-barra'), barraI = $('.bh-barra i'), esf = $('.bh-esf'), esfI = $('.bh-esf i');
  let antes = {};
  function pintarTablero(forzar = false) {
    if (!pf) return;
    pf.puntoEn(st.s, pos);
    const en = Math.round(st.energia * 100), dTxt = textoDistancia(st.recorrido), alt = Math.round(ALTURA_INICIO_REAL + pos.y);
    if (forzar || en !== antes.en) {
      barra.setAttribute('aria-valuenow', String(en)); barraI.style.transform = `scaleX(${st.energia.toFixed(3)})`;
      barra.classList.toggle('bh-baja', st.energia < 0.25); antes.en = en;
    }
    if (forzar || dTxt !== antes.d) { $('.bh-dist-v').textContent = dTxt; antes.d = dTxt; }
    if (forzar || alt !== antes.alt) { $('.bh-alt').textContent = u(`${alt.toLocaleString('es-MX')} msnm`, `${alt.toLocaleString('en-US')} m elev.`); antes.alt = alt; }   // altura real sobre el nivel del mar
    const g = raiz._grafica;
    if (g) { const [x, y] = g.punto(st.s); const pto = $('.bh-graf-pto'); pto.setAttribute('cx', x.toFixed(1)); pto.setAttribute('cy', y.toFixed(1)); pto.classList.toggle('bh-sube', st.s > pf.sBajo); }
    const agarre = st.escalando || st.estado === 'colgado';
    if (forzar || agarre !== antes.ag) { $('.bh-agarre').hidden = !agarre; antes.ag = agarre; }
    if (agarre) { const e = Math.round(st.esfuerzo * 100); esf.setAttribute('aria-valuenow', String(e)); esfI.style.transform = `scaleY(${st.esfuerzo.toFixed(3)})`; }
    const cerca = !!st.borde || st.escalando;
    if (forzar || cerca !== antes.cerca) { $('.bh-shift-t').textContent = cerca ? u('Agarrar', 'Grip') : u('Trotar', 'Jog'); antes.cerca = cerca; }
    const esc2 = $('.bh-escalar');
    esc2.setAttribute('aria-pressed', String(!!st.modoEscalar));
    esc2.querySelector('span').textContent = st.modoEscalar ? u('Soltarse', 'Let go') : (st.borde && !st.borde.sube) ? u('Bajar escalando', 'Climb down') : u('Subir escalando', 'Climb up');
    esc2.classList.toggle('bh-resalta', !!st.borde && !st.escalando);
    const av = avisoDe(st, pf);
    if (av !== avisoAntes) { $('.bh-aviso').textContent = av; avisoAntes = av; }
  }

  // ------------------------------------------------------------------ el bucle
  let raf = 0, tAntes = 0, t = 0, ultimaClave = '';
  function cuadro(ahora) {
    raf = requestAnimationFrame(cuadro);
    const dt = tAntes ? Math.min(0.1, (ahora - tAntes) / 1000) : 1 / 60;
    tAntes = ahora; t += dt;
    if (!pf) return;
    // entrada → marcha
    const arr = tieneTecla('ArrowUp', 'w') || botones.has('arr'), abj = tieneTecla('ArrowDown', 's') || botones.has('abj');
    const izq = tieneTecla('ArrowLeft', 'a') || botones.has('izq'), der = tieneTecla('ArrowRight', 'd') || botones.has('der');
    const shift = teclas.has('Shift') || botones.has('shift');
    pf.puntoEn(st.s, pos);
    if (arr && !abj && !st.escalando) frente = Math.cos(difRumbo(pos.rumbo, yaw) * Math.PI / 180) >= 0 ? 1 : -1; // ▲ va hacia donde mira la cámara
    const avanza = (arr ? frente : 0) + (abj ? -frente : 0);
    const cerca = !!st.borde || st.escalando;
    pasoMarcha(st, pf, { avanza, trotar: shift && !cerca, agarrar: shift && cerca, escalar: pideEscalar }, dt);
    pideEscalar = false;
    if (izq || der) { yaw += (der ? 1 : -1) * GIRO_TECLA * dt; tocoCamara = 0; }
    pf.puntoEn(st.s, pos);
    // hacia dónde da la cara: al escalar, de frente a la pared; si no, hacia donde avanza
    const meta = st.escalando || st.estado === 'colgado' ? (pos.grados > 0 ? pos.rumbo : pos.rumbo + 180) : (frente > 0 ? pos.rumbo : pos.rumbo + 180);
    mira = reducir ? meta : mira + difRumbo(mira, meta) * (1 - Math.exp(-dt / 0.12));
    fase += Math.abs(st.v) * dt * PASO_RAD_M;
    // la cámara vuelve sola detrás de quien camina cuando avanza y nadie la está girando
    tocoCamara += dt;
    if (camara === 'tercera' && arr && tocoCamara > SIGUE_TRAS && Math.abs(st.v) > 0.1) yaw = reducir ? mira : yaw + difRumbo(yaw, mira) * (1 - Math.exp(-dt / 0.6));
    pintarTablero();
    if (!escena) return;
    // al recuperar el aliento la excursionista respira (reposo lento, actuación del personaje): se redibuja a 15 cuadros por segundo solo
    // mientras descansa en tercera persona y nunca con «reducir movimiento»; con la resistencia llena vuelve a quedarse quieta
    const respira = !reducir && camara === 'tercera' && st.estado === 'descansando' ? Math.floor(t * 15) : 0;
    const clave = `${st.s.toFixed(3)}|${yaw.toFixed(2)}|${pitch.toFixed(2)}|${dist.toFixed(2)}|${camara}|${mira.toFixed(1)}|${st.estado}|${fase.toFixed(2)}|${respira}`;
    if (!sucio && clave === ultimaClave) return; // nada cambió: no se redibuja (ahorra batería)
    ultimaClave = clave; sucio = false;
    escena.dibujar({ pos, mira, estado: st.estado, fase, grados: pos.grados * (mira === pos.rumbo ? 1 : Math.cos(difRumbo(pos.rumbo, mira) * Math.PI / 180)), gradosSuelo: pos.grados * Math.cos(difRumbo(pos.rumbo, mira) * Math.PI / 180), camara, yaw, pitch, dist, t, dt, reducir });
  }
  const alVisible = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; soltarTodo(); } else if (!raf) { tAntes = 0; sucio = true; if (escena) escena.respiro(); raf = requestAnimationFrame(cuadro); } };
  document.addEventListener('visibilitychange', alVisible);
  alSalir(() => { document.removeEventListener('visibilitychange', alVisible); cancelAnimationFrame(raf); raf = 0; });
  if (escena) {
    const capa = $('.bh-capa');
    const offP = escena.alPerder(() => { capa.hidden = false; });
    const offR = escena.alRecuperar(() => { capa.hidden = true; sucio = true; });
    alSalir(() => { if (typeof offP === 'function') offP(); if (typeof offR === 'function') offR(); escena.destruir(); });
  }
  // para las pruebas en navegador (scripts/qa-barranca.mjs): leer el estado y poner a quien camina en un punto de la ruta
  raiz.__barranca = {
    estado: () => ({ s: st.s, v: st.v, energia: st.energia, estado: st.estado, escalando: st.escalando, modoEscalar: st.modoEscalar, borde: st.borde, soltado: st.soltado, ruta: pf && pf.id, largo: pf && pf.largo, camara, yaw, recorrido: st.recorrido, y: pos.y, con3d: !!escena }),
    ponerS: (s, energia) => { teletransportar(st, pf, s); if (Number.isFinite(energia)) st.energia = energia; sucio = true; },
    vista: (y, p, d) => { if (Number.isFinite(y)) yaw = y; if (Number.isFinite(p)) pitch = p; if (Number.isFinite(d)) dist = d; tocoCamara = 0; sucio = true; },
    dibujo: () => (escena ? escena.estadisticas() : null),
    tramos: () => pf.tramos.map((tr) => ({ s0: tr.s0, s1: tr.s1, grados: tr.grados, tipo: tr.tipo })),
  };
  elegirRuta(pf ? pf.id : 'vias');
  ponerCamara('tercera');
  if (!document.hidden) raf = requestAnimationFrame(cuadro);
  return limpiar;
}
