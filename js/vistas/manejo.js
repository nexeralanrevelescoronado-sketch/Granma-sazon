// Vista «Manejar» (#/manejar, SPEC-manejo §5): carro deportivo o moto de pista por una ciudad de prueba con semáforos, ALTO, topes y
// límite de velocidad. Pantalla completa entre el encabezado y la barra de abajo, como el Camino. Arma la escena (js/manejo/escena.js),
// los controles (js/manejo/controles.js) y el tablero; devuelve la función de limpieza.
// Juego sano: nadie atropella a nadie, un choque solo rebota, y las reglas de tránsito dan o quitan «puntos de buen conductor» con
// avisos amables. Los carros y motos son dibujos originales hechos con código.
import { estado, guardar, u } from '../state.js';
import { reducirMovimiento } from '../util.js';
import { SinDescargar } from '../datos.js';
import { montarManejo } from '../manejo/escena.js';
import { crearControles } from '../manejo/controles.js';

const RUTA_CSS = 'css/manejo.css';
let usosCSS = 0;
function cargarCSS() {
  usosCSS++;
  let liberado = false;
  const liberar = () => { if (liberado) return; liberado = true; if (--usosCSS <= 0) { usosCSS = 0; for (const l of document.querySelectorAll('link[data-manejo-css]')) l.remove(); } };
  return new Promise((resolver, rechazar) => {
    let link = document.querySelector('link[data-manejo-css]');
    if (link && link.sheet) return resolver(liberar);
    const nuevo = !link;
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = RUTA_CSS; link.dataset.manejoCss = '1'; }
    let listo = false;
    const fin = (ok) => { if (listo) return; listo = true; clearTimeout(t); if (ok) resolver(liberar); else { liberar(); rechazar(new SinDescargar(RUTA_CSS)); } };
    const t = setTimeout(() => fin(true), 4000);
    link.addEventListener('load', () => fin(true)); link.addEventListener('error', () => fin(false));
    if (nuevo) document.head.appendChild(link);
  });
}

const NOMBRE = { deportivo: () => u('Carro deportivo', 'Sports car'), moto: () => u('Moto de pista', 'Track bike') };
const ICONO = { deportivo: '🏎️', moto: '🏍️' };

export async function montar(main) {
  const S = estado();
  S.manejo = S.manejo && typeof S.manejo === 'object' ? S.manejo : {};
  const pref = S.manejo;
  const limpiezas = [];
  const limpiar = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };
  limpiezas.push(await cargarCSS());

  const mj = document.createElement('div');
  mj.className = 'mj';
  mj.innerHTML = `
    <h1 class="solo-lector">${u('Manejar por México', 'Drive through Mexico')}</h1>
    <div class="mj-escena" aria-label="${u('Ciudad en 3D. Desliza el dedo en la mitad izquierda para girar.', '3D town. Slide your finger on the left half to steer.')}"></div>
    <div class="mj-arriba">
      <a class="mj-btn mj-icono" href="#/camino" aria-label="${u('Salir al Camino', 'Back to the Road')}">✕</a>
      <div class="mj-tablero" role="group" aria-label="${u('Tablero', 'Dashboard')}">
        <div class="mj-vel"><b data-kmh>0</b><span>km/h</span></div>
        <div class="mj-limite" title="${u('Límite de velocidad', 'Speed limit')}"><span class="solo-lector">${u('Límite', 'Limit')}</span><b data-limite>40</b></div>
        <div class="mj-puntos" title="${u('Puntos de buen conductor', 'Good driver points')}"><span aria-hidden="true">🛡️</span><b data-puntos>100</b><span class="solo-lector">${u('puntos de buen conductor', 'good driver points')}</span></div>
      </div>
      <div class="mj-der">
        <button type="button" class="mj-btn mj-icono" data-accion="camara" aria-label="${u('Cambiar cámara', 'Switch camera')}"><span data-cam>3.ª</span></button>
        <button type="button" class="mj-btn mj-icono" data-accion="vehiculo" aria-label="${u('Cambiar vehículo', 'Switch vehicle')}"><span data-veh>🏎️</span></button>
        <button type="button" class="mj-btn mj-icono" data-accion="reiniciar" aria-label="${u('Volver a la salida', 'Back to start')}">↺</button>
      </div>
    </div>
    <p class="mj-aviso" role="status" aria-live="polite" data-aviso hidden></p>
    <div class="mj-pista" data-pista aria-hidden="true">${u('Desliza aquí para girar', 'Slide here to steer')}</div>
    <div class="mj-pedales" data-pedales>
      <button type="button" class="mj-pedal mj-mano" data-pedal="mano" aria-label="${u('Freno de mano', 'Handbrake')}">🅿️</button>
      <button type="button" class="mj-pedal mj-freno" data-pedal="freno" aria-label="${u('Frenar o reversa', 'Brake or reverse')}">${u('Freno', 'Brake')}</button>
      <button type="button" class="mj-pedal mj-acel" data-pedal="acel" aria-label="${u('Acelerar', 'Accelerate')}">${u('Acelerar', 'Gas')}</button>
    </div>
    <p class="mj-teclas" aria-hidden="true">${u('Flechas o WASD · Espacio: freno de mano · C: cámara', 'Arrows or WASD · Space: handbrake · C: camera')}</p>
    <div class="mj-inicio" data-inicio role="dialog" aria-modal="false" aria-labelledby="mj-ini-t">
      <h2 id="mj-ini-t">${u('¡A manejar!', 'Let’s drive!')}</h2>
      <p>${u('Recorre la ciudad, respeta los semáforos, los ALTO y la velocidad, y junta puntos de buen conductor. Si chocas, solo rebotas.', 'Drive around town, obey the lights, the STOP signs and the speed limit, and keep your good driver points. If you bump into something, you just bounce.')}</p>
      <div class="mj-elige" role="radiogroup" aria-label="${u('Vehículo', 'Vehicle')}">
        ${['deportivo', 'moto'].map((k) => `<button type="button" class="mj-opcion" role="radio" data-elige="${k}" aria-checked="false"><span aria-hidden="true">${ICONO[k]}</span>${NOMBRE[k]()}</button>`).join('')}
      </div>
      <button type="button" class="mj-btn mj-primario" data-accion="empezar">${u('Empezar', 'Start')}</button>
      <p class="mj-nota">${u('Los carros, las motos y la ciudad son dibujos hechos con código.', 'The cars, bikes and town are drawings made with code.')}</p>
    </div>`;
  main.appendChild(mj);
  document.documentElement.classList.add('mj-activo');
  limpiezas.push(() => { document.documentElement.classList.remove('mj-activo'); mj.remove(); });

  // pantalla completa entre el encabezado y la barra de abajo (se miden)
  const enc = document.getElementById('encabezado'), nav = document.getElementById('nav');
  const medirCromo = () => {
    const t = enc && !enc.hidden ? Math.max(0, Math.round(enc.getBoundingClientRect().bottom)) : 0;
    const b = nav && !nav.hidden ? Math.max(0, Math.round(window.innerHeight - nav.getBoundingClientRect().top)) : 0;
    mj.style.top = `${t}px`; mj.style.bottom = `${b}px`;
  };
  medirCromo();
  // el encabezado y la barra pueden aparecer después del primer cuadro: se vuelven a medir cuando cambian
  const rafCromo = requestAnimationFrame(medirCromo);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(medirCromo) : null;
  if (ro) for (const el of [enc, nav]) if (el) ro.observe(el);
  window.addEventListener('resize', medirCromo);
  window.addEventListener('orientationchange', medirCromo);
  limpiezas.push(() => { cancelAnimationFrame(rafCromo); if (ro) ro.disconnect(); window.removeEventListener('resize', medirCromo); window.removeEventListener('orientationchange', medirCromo); });

  const $ = (s) => mj.querySelector(s);
  let tipo = pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
  const escena = montarManejo($('.mj-escena'), { tipo, reducir: reducirMovimiento(), alCuadro: pintar, alEventos: avisar });
  if (!escena) {
    limpiar();
    const p = document.createElement('section');
    p.className = 'tarjeta centro';
    p.innerHTML = `<h1>${u('Manejar por México', 'Drive through Mexico')}</h1><p>${u('Este aparato no puede dibujar en 3D. Prueba en otro aparato o con el navegador al día.', 'This device can’t draw in 3D. Try another device or an updated browser.')}</p><a class="btn" href="#/camino">${u('Volver al Camino', 'Back to the Road')}</a>`;
    main.appendChild(p);
    return () => p.remove();
  }
  limpiezas.push(() => escena.destruir());
  mj.__manejo = escena; // para las pruebas en navegador (no es global)

  const controles = crearControles({ zona: $('.mj-escena'), pedales: $('[data-pedales]'), alCamara: cambiarCamara });
  limpiezas.push(() => controles.destruir());
  let jugando = false;
  escena.fijarEntrada((dt) => (jugando ? controles.leer(dt) : { acel: 0, freno: 0, giro: 0, mano: true }));

  // ---------------------------------------------------------------- tablero (solo se toca el DOM cuando cambia algo)
  const elKmh = $('[data-kmh]'), elLim = $('[data-limite]'), elPts = $('[data-puntos]'), elCam = $('[data-cam]'), elVeh = $('[data-veh]'), elVel = $('.mj-vel'), pista = $('[data-pista]');
  let ultKmh = -1, ultLim = -1, ultPts = -1, ultExceso = null, pistaFuera = false;
  function pintar(info) {
    if (info.kmh !== ultKmh) { ultKmh = info.kmh; elKmh.textContent = String(info.kmh); }
    if (info.limite !== ultLim) { ultLim = info.limite; elLim.textContent = String(info.limite); }
    if (info.puntos !== ultPts) { ultPts = info.puntos; elPts.textContent = String(info.puntos); }
    const exceso = info.kmh > info.limite + 3;
    if (exceso !== ultExceso) { ultExceso = exceso; elVel.dataset.exceso = exceso ? '1' : '0'; }
    if (!pistaFuera && controles.usaVolante()) { pistaFuera = true; pista.dataset.fuera = '1'; }
  }
  // ---------------------------------------------------------------- avisos de las reglas (uno a la vez, 2,6 s)
  const elAviso = $('[data-aviso]');
  let tAviso = 0;
  function avisar(eventos) {
    const e = eventos[eventos.length - 1];
    if (!e || !e.texto) return;
    elAviso.textContent = `${e.puntos > 0 ? '👍 ' : e.puntos < 0 ? '🙈 ' : ''}${u(e.texto.es, e.texto.en)}${e.puntos ? ` (${e.puntos > 0 ? '+' : ''}${e.puntos})` : ''}`;
    elAviso.dataset.tipo = e.puntos < 0 ? 'mal' : 'bien';
    elAviso.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { elAviso.hidden = true; }, 2600);
  }
  limpiezas.push(() => clearTimeout(tAviso));

  function cambiarCamara() {
    const m = escena.cambiarCamara();
    elCam.textContent = m === 'primera' ? '1.ª' : '3.ª';
    pref.camara = m; guardar();
  }
  function ponerVehiculo(t) {
    tipo = escena.cambiarVehiculo(t);
    elVeh.textContent = ICONO[tipo === 'moto' ? 'deportivo' : 'moto']; // el botón muestra al que se cambia
    mj.querySelectorAll('[data-elige]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.elige === tipo)));
    pref.vehiculo = tipo; guardar();
  }
  ponerVehiculo(tipo);
  if (pref.camara === 'primera') cambiarCamara();

  mj.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.elige) { ponerVehiculo(b.dataset.elige); return; }
    const a = b.dataset.accion;
    if (a === 'camara') cambiarCamara();
    else if (a === 'vehiculo') ponerVehiculo(tipo === 'moto' ? 'deportivo' : 'moto');
    else if (a === 'reiniciar') escena.reiniciar();
    else if (a === 'empezar') { $('[data-inicio]').hidden = true; jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true }); }
  });
  // al cambiar de pestaña se sueltan los pedales (si no, al volver seguiría acelerando)
  const alOcultar = () => { if (document.hidden) controles.soltar(); };
  document.addEventListener('visibilitychange', alOcultar);
  limpiezas.push(() => document.removeEventListener('visibilitychange', alOcultar));
  $('[data-accion="empezar"]').focus({ preventScroll: true });
  return limpiar;
}
