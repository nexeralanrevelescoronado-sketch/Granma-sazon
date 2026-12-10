// Vista «Manejar» (#/manejar, SPEC-manejo §5): carro deportivo o moto de pista por una ciudad de prueba con semáforos, ALTO, topes y
// límite de velocidad; y por carretera entre dos lugares del Camino (parte B, SPEC-manejo-carretera §4):
//   #/manejar                         ciudad de prueba (o elegir un viaje)
//   #/manejar/viaje/{origen}/{destino}  carretera de un lugar a otro, con tránsito, caseta y llegada
//   #/manejar/ciudad/{lugar}           pasear por la ciudad al llegar (la ciudad de prueba con la semilla del lugar: es un dibujo) Pantalla completa entre el encabezado y la barra de abajo, como el Camino. Arma la escena (js/manejo/escena.js),
// los controles (js/manejo/controles.js) y el tablero; devuelve la función de limpieza.
// Juego sano: nadie atropella a nadie, un choque solo rebota, y las reglas de tránsito dan o quitan «puntos de buen conductor» con
// avisos amables. Los carros y motos son dibujos originales hechos con código.
import { estado, guardar, u } from '../state.js';
import { reducirMovimiento } from '../util.js';
import { SinDescargar, camino as cargarCamino } from '../datos.js';
import { montarManejo } from '../manejo/escena.js';
import { crearControles } from '../manejo/controles.js';
import { lugaresManejo, viajesDesde, planViaje, semillaCiudad } from '../manejo/viajes.js';
import { crearCarretera } from '../manejo/carretera.js';
import { crearArbitroCarretera } from '../manejo/reglas-carretera.js';
import { crearTrafico } from '../manejo/trafico.js';
import { crearCiudad } from '../manejo/ciudad.js';
import { crearArbitro } from '../manejo/reglas.js';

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

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nom = (l) => (l && l.nombre ? u(l.nombre.es, l.nombre.en) : '');
const kmTxt = (km) => `${Number(km).toLocaleString('es-MX')} km`;
const ORIGEN_INICIAL = 'guadalajara';

const NOMBRE = { deportivo: () => u('Carro deportivo', 'Sports car'), moto: () => u('Moto de pista', 'Track bike') };
const ICONO = { deportivo: '🏎️', moto: '🏍️' };

export async function montar(main, { args = [] } = {}) {
  const S = estado();
  S.manejo = S.manejo && typeof S.manejo === 'object' ? S.manejo : {};
  const pref = S.manejo;
  const limpiezas = [];
  const limpiar = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };
  limpiezas.push(await cargarCSS());

  // ---------------------------------------------------------------- qué mundo: ciudad de prueba, carretera o la ciudad de un lugar
  const [modoRuta, a1, a2] = args;
  let lugares = [];
  try { lugares = lugaresManejo(await cargarCamino()); } catch { lugares = []; } // sin los lugares solo queda la ciudad de prueba
  const lugar = (id) => lugares.find((l) => l.id === id) || null;
  let viaje = null, paseo = null, mundo = null;
  if (modoRuta === 'viaje') {
    const o = lugar(a1), d = lugar(a2), plan = o && d ? planViaje(o, d) : null;
    if (plan) {
      const datos = crearCarretera(plan);
      viaje = { o, d, plan, datos };
      mundo = { datos, arbitro: crearArbitroCarretera(datos), trafico: crearTrafico(datos, { semilla: plan.semilla }) };
    }
  } else if (modoRuta === 'ciudad' && lugar(a1)) {
    paseo = lugar(a1);
    const datos = crearCiudad({ semilla: semillaCiudad(paseo.id) });
    mundo = { datos, arbitro: crearArbitro(datos) };
  }
  const origenElegido = () => (viaje ? viaje.o : lugar(pref.ultimo) || lugar(ORIGEN_INICIAL) || lugares[0] || null);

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
    ${viaje ? `<div class="mj-viaje" data-viaje>
      <p class="mj-ruta"><span>${esc(nom(viaje.o))}</span> <span aria-hidden="true">→</span> <b>${esc(nom(viaje.d))}</b> <span class="mj-falta" data-falta>${kmTxt(viaje.plan.km)}</span></p>
      <div class="mj-barra" aria-hidden="true"><i data-progreso></i></div>
    </div>` : ''}
    <p class="mj-aviso" role="status" aria-live="polite" data-aviso hidden></p>
    <p class="mj-letrero" aria-live="polite" data-letrero hidden></p>
    <div class="mj-pista" data-pista aria-hidden="true">${u('Desliza aquí para girar', 'Slide here to steer')}</div>
    <div class="mj-pedales" data-pedales>
      <button type="button" class="mj-pedal mj-mano" data-pedal="mano" aria-label="${u('Freno de mano', 'Handbrake')}">🅿️</button>
      <button type="button" class="mj-pedal mj-freno" data-pedal="freno" aria-label="${u('Frenar o reversa', 'Brake or reverse')}">${u('Freno', 'Brake')}</button>
      <button type="button" class="mj-pedal mj-acel" data-pedal="acel" aria-label="${u('Acelerar', 'Accelerate')}">${u('Acelerar', 'Gas')}</button>
    </div>
    <p class="mj-teclas" aria-hidden="true">${u('Flechas o WASD · Espacio: freno de mano · C: cámara', 'Arrows or WASD · Space: handbrake · C: camera')}</p>
    <div class="mj-inicio" data-inicio role="dialog" aria-modal="false" aria-labelledby="mj-ini-t">
      <h2 id="mj-ini-t">${viaje ? `${esc(nom(viaje.o))} → ${esc(nom(viaje.d))}` : paseo ? u(`Bienvenida a ${esc(nom(paseo))}`, `Welcome to ${esc(nom(paseo))}`) : u('¡A manejar!', 'Let’s drive!')}</h2>
      ${lugares.length && !paseo ? `<div class="mj-modo" role="radiogroup" aria-label="${u('Dónde manejar', 'Where to drive')}">
        <button type="button" class="mj-opcion" role="radio" data-modo="ciudad" aria-checked="${!viaje}"><span aria-hidden="true">🏙️</span>${u('Ciudad', 'Town')}</button>
        <button type="button" class="mj-opcion" role="radio" data-modo="carretera" aria-checked="${!!viaje}"><span aria-hidden="true">🛣️</span>${u('Carretera', 'Highway')}</button>
      </div>` : ''}
      <div data-panel="ciudad" ${viaje ? 'hidden' : ''}>
        <p>${paseo ? u(`Recorre las calles, respeta los semáforos, los ALTO y la velocidad. La ciudad es un dibujo: no son las calles reales de ${esc(nom(paseo))}.`, `Drive around, obey the lights, the STOP signs and the speed limit. The town is a drawing, not the real streets of ${esc(nom(paseo))}.`) : u('Recorre la ciudad, respeta los semáforos, los ALTO y la velocidad, y junta puntos de buen conductor. Si chocas, solo rebotas.', 'Drive around town, obey the lights, the STOP signs and the speed limit, and keep your good driver points. If you bump into something, you just bounce.')}</p>
      </div>
      <div data-panel="carretera" ${viaje ? '' : 'hidden'}>
        ${viaje ? `<p>${u(`Maneja de ${esc(nom(viaje.o))} a ${esc(nom(viaje.d))}: ve por tu carril, pasa despacito por la caseta y cuida la velocidad.`, `Drive from ${esc(nom(viaje.o))} to ${esc(nom(viaje.d))}: keep to your lane, go slow through the toll booth and watch your speed.`)}</p>` : ''}
        <label class="mj-campo">${u('Sales de', 'Leaving from')}
          <select data-origen>${[...lugares].sort((x, y) => nom(x).localeCompare(nom(y), 'es')).map((l) => `<option value="${esc(l.id)}">${esc(nom(l))}</option>`).join('')}</select>
        </label>
        <div class="mj-destinos" data-destinos role="radiogroup" aria-label="${u('A dónde vas', 'Where to')}"></div>
        <p class="mj-nota">${u('Los kilómetros son reales, en línea recta. El viaje está acortado: llegas en un par de minutos. El paisaje es un dibujo de la región.', 'Distances are real, in a straight line. The trip is shortened: you arrive in a couple of minutes. The scenery is a drawing of the region.')}</p>
      </div>
      <div class="mj-elige" role="radiogroup" aria-label="${u('Vehículo', 'Vehicle')}">
        ${['deportivo', 'moto'].map((k) => `<button type="button" class="mj-opcion" role="radio" data-elige="${k}" aria-checked="false"><span aria-hidden="true">${ICONO[k]}</span>${NOMBRE[k]()}</button>`).join('')}
      </div>
      <button type="button" class="mj-btn mj-primario" data-accion="empezar">${u('Empezar', 'Start')}</button>
      <p class="mj-nota">${u('Los carros, las motos y la ciudad son dibujos hechos con código.', 'The cars, bikes and town are drawings made with code.')}</p>
    </div>
    <div class="mj-inicio mj-llegada" data-llegada role="dialog" aria-modal="false" aria-labelledby="mj-lle-t" hidden>
      <h2 id="mj-lle-t" data-llegada-t></h2>
      <p data-llegada-p></p>
      <div class="mj-acciones">
        <a class="mj-btn mj-primario" data-pasear href="#/manejar">${u('Pasear por la ciudad', 'Drive around town')}</a>
        <button type="button" class="mj-btn mj-sec" data-accion="seguir">${u('Seguir a otro lugar', 'Go somewhere else')}</button>
        <a class="mj-btn mj-sec" href="#/camino">${u('Volver al Camino', 'Back to the Road')}</a>
      </div>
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
  const escena = montarManejo($('.mj-escena'), { tipo, reducir: reducirMovimiento(), mundo, semilla: 7, alCuadro: pintar, alEventos: avisar });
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
    if (viaje && info.avance) {
      const p = Math.max(0, Math.min(1, info.avance.s / Math.max(1, info.avance.largo)));
      if (Math.abs(p - ultProg) > 0.002) { ultProg = p; elProg.style.transform = `scaleX(${p.toFixed(3)})`; }
      if (info.avance.kmFaltan !== ultFalta) { ultFalta = info.avance.kmFaltan; elFalta.textContent = kmTxt(ultFalta); }
    }
  }
  const elProg = $('[data-progreso]'), elFalta = $('[data-falta]');
  let ultProg = -1, ultFalta = -1;
  // ---------------------------------------------------------------- avisos de las reglas (uno a la vez, 2,6 s)
  const elAviso = $('[data-aviso]');
  let tAviso = 0;
  const elLetrero = $('[data-letrero]');
  let tLetrero = 0, llego = false;
  function avisar(eventos) {
    for (const ev of eventos) {
      if (ev && ev.tipo === 'letrero' && ev.texto) {
        elLetrero.textContent = u(ev.texto.es, ev.texto.en); elLetrero.hidden = false;
        clearTimeout(tLetrero); tLetrero = setTimeout(() => { elLetrero.hidden = true; }, 3200);
      }
      if (ev && ev.tipo === 'llegada' && !llego) { llego = true; llegar(); }
    }
    const e = [...eventos].reverse().find((x) => x && x.texto && x.tipo !== 'letrero' && x.tipo !== 'llegada');
    if (!e) return;
    elAviso.textContent = `${e.puntos > 0 ? '👍 ' : e.puntos < 0 ? '🙈 ' : ''}${u(e.texto.es, e.texto.en)}${e.puntos ? ` (${e.puntos > 0 ? '+' : ''}${e.puntos})` : ''}`;
    elAviso.dataset.tipo = e.puntos < 0 ? 'mal' : 'bien';
    elAviso.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { elAviso.hidden = true; }, 2600);
  }
  limpiezas.push(() => { clearTimeout(tAviso); clearTimeout(tLetrero); });

  // ---------------------------------------------------------------- llegada: se guarda el lugar (solo el avance del juego) y se ofrece seguir
  function llegar() {
    if (!viaje) return;
    const d = viaje.d;
    pref.ultimo = d.id;
    const vis = Array.isArray(pref.visitados) ? pref.visitados : [];
    if (!vis.includes(d.id)) vis.push(d.id);
    pref.visitados = vis.slice(-200);
    guardar();
    jugando = false; controles.soltar();
    $('[data-llegada-t]').textContent = u(`¡Llegaste a ${nom(d)}!`, `You made it to ${nom(d)}!`);
    $('[data-llegada-p]').textContent = u(`Puntos de buen conductor: ${escena.puntos()}. Lugares visitados en carretera: ${pref.visitados.length}.`, `Good driver points: ${escena.puntos()}. Places visited by road: ${pref.visitados.length}.`);
    $('[data-pasear]').setAttribute('href', `#/manejar/ciudad/${encodeURIComponent(d.id)}`);
    $('[data-llegada]').hidden = false;
    $('[data-pasear]').focus({ preventScroll: true });
  }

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
    if (b.dataset.modo) { ponerModo(b.dataset.modo); return; }
    if (b.dataset.destino) { irA(b.dataset.destino); return; }
    const a = b.dataset.accion;
    if (a === 'camara') cambiarCamara();
    else if (a === 'vehiculo') ponerVehiculo(tipo === 'moto' ? 'deportivo' : 'moto');
    else if (a === 'reiniciar') escena.reiniciar();
    else if (a === 'empezar') empezar();
    else if (a === 'seguir') { $('[data-llegada]').hidden = true; ponerOrigen(viaje ? viaje.d.id : null); ponerModo('carretera'); $('[data-inicio]').hidden = false; }
  });

  // ---------------------------------------------------------------- elegir ciudad o carretera, de dónde sale y a dónde va
  let modo = viaje ? 'carretera' : 'ciudad';
  const selOrigen = $('[data-origen]');
  function ponerModo(m) {
    modo = m === 'carretera' && lugares.length ? 'carretera' : 'ciudad';
    mj.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo)));
    mj.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== modo; });
    // «Empezar» solo sirve donde ya está armado el mundo: en carretera sin viaje se elige primero a dónde
    $('[data-accion="empezar"]').hidden = modo === 'carretera' && !viaje;
  }
  function ponerOrigen(id) {
    if (!selOrigen) return;
    const o = lugar(id) || origenElegido();
    if (!o) return;
    selOrigen.value = o.id;
    const lista = viajesDesde(o, lugares);
    $('[data-destinos]').innerHTML = lista.length ? lista.map(({ lugar: l, km }) => {
      const actual = viaje && viaje.o.id === o.id && viaje.d.id === l.id;
      return `<button type="button" class="mj-opcion mj-destino" role="radio" data-destino="${esc(l.id)}" aria-checked="${actual}"><b>${esc(nom(l))}</b><span>${kmTxt(km)}</span></button>`;
    }).join('') : `<p class="mj-nota">${u('Desde aquí no hay carretera a otro lugar cercano.', 'There’s no road from here to a nearby place.')}</p>`;
  }
  function irA(destinoId) {
    const o = selOrigen ? selOrigen.value : '';
    if (viaje && viaje.o.id === o && viaje.d.id === destinoId) { empezar(); return; }
    location.hash = `#/manejar/viaje/${encodeURIComponent(o)}/${encodeURIComponent(destinoId)}`;
  }
  function empezar() {
    if (modo === 'carretera' && !viaje) return;
    if (modo === 'ciudad' && viaje) { location.hash = '#/manejar'; return; }
    $('[data-inicio]').hidden = true; jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true });
  }
  if (selOrigen) selOrigen.addEventListener('change', () => ponerOrigen(selOrigen.value));
  ponerOrigen(viaje ? viaje.o.id : null);
  ponerModo(modo);
  // al cambiar de pestaña se sueltan los pedales (si no, al volver seguiría acelerando)
  const alOcultar = () => { if (document.hidden) controles.soltar(); };
  document.addEventListener('visibilitychange', alOcultar);
  limpiezas.push(() => document.removeEventListener('visibilitychange', alOcultar));
  $('[data-accion="empezar"]').focus({ preventScroll: true });
  return limpiar;
}
