// Vista «Manejar» (#/manejar, SPEC-manejo §5): carro deportivo o moto de pista por una ciudad de prueba con semáforos, ALTO, topes y
// límite de velocidad; y por carretera entre dos lugares del Camino (parte B, SPEC-manejo-carretera §4):
//   #/manejar                         ciudad de prueba (o elegir un viaje)
//   #/manejar/viaje/{origen}/{destino}  carretera de un lugar a otro, con tránsito, caseta y llegada
//   #/manejar/ciudad/{lugar}           pasear por la ciudad al llegar (la ciudad de prueba con la semilla del lugar: es un dibujo)
//   #/manejar/carrera/{pista}/{vehículo}/{nivel}  carreras en pista cerrada (parte C, SPEC-manejo-carreras §4): arrancones y circuitos
//   #/manejar/sala/{CÓDIGO}/{lugar}    con amigos en línea (parte D, SPEC-manejo-en-linea §6): ciudad, mar, viaje/{o}/{d} o pista/{id}
//   #/manejar/mar                     el mar (parte E, SPEC-manejo-mar-en-vivo): lancha o moto acuática, y el reto de las boyas
//   #/manejar/vivo/{pista}/{corre|ve}  carreras en vivo (SPEC-manejo-lugares §7): la sala abierta de una pista, para correr o solo ver
// Parte E: en la ciudad caminan personas por las banquetas; en ciudad, carretera y mar se juega «en vivo» con quien ande por ahí
// (activado, con interruptor para jugar a solas); y en teléfonos el juego se ve siempre en horizontal mientras se maneja.
// Pantalla completa entre el encabezado y la barra de abajo, como el Camino. Arma la escena (js/manejo/escena.js),
// los controles (js/manejo/controles.js) y el tablero; devuelve la función de limpieza.
// Juego sano: nadie atropella a nadie, un choque solo rebota, y las reglas de tránsito dan o quitan «puntos de buen conductor» con
// avisos amables. Los carros y motos son dibujos originales hechos con código.
import { estado, guardar, u, figuraJuego, elegirFigura, tratoDeFigura, fijarTratoJuego } from '../state.js';
import { reducirMovimiento } from '../util.js';
import { SinDescargar, camino as cargarCamino } from '../datos.js';
import { montarManejo } from '../manejo/escena.js';
import { crearControles } from '../manejo/controles.js';
import { VEHICULOS } from '../manejo/fisica.js';
import { lugaresManejo, viajesDesde, planViaje, semillaCiudad } from '../manejo/viajes.js';
import { crearCarretera } from '../manejo/carretera.js';
import { crearArbitroCarretera } from '../manejo/reglas-carretera.js';
import { crearTrafico } from '../manejo/trafico.js';
import { crearCiudad } from '../manejo/ciudad.js';
import { crearArbitro } from '../manejo/reglas.js';
import { crearPeatones } from '../manejo/peatones.js';
import { crearPeatonesMalecon } from '../manejo/peatones-malecon.js';
import { crearMar } from '../manejo/mar.js';
import { crearFauna } from '../manejo/fauna-mar.js';
import { crearArbitroMar } from '../manejo/reglas-mar.js';
import { crearHorizontal } from '../manejo/horizontal.js';
import { crearInclinar } from '../manejo/inclinar.js';
import { PISTAS, crearPista } from '../manejo/pista.js';
import { MUNDOS, MUNDOS_EXTRA, esMundoExtra, mundoDe } from '../manejo/mundos.js';
import { crearRivales } from '../manejo/rivales.js';
import { crearCarrera, CUENTA_S } from '../manejo/carrera.js';
import { crearObjetos, DATOS_OBJETO } from '../manejo/objetos.js';
import { normCodigo, lugarDeArgs, rutaSala, salaViva, cerrarSiSalio, crearSala, entrarSala, figuraEnSala, textoError, salidaDe, crearPuente, montarCapaAmigos, entrarPublica, rutaPublica, apodoAuto, apodoValido, RE_APODO_AUTO, pistaVivo, rutaVivo, entrarCarreraVivo, pedirCarreras } from './manejo-amigos.js';
import { montarAventon } from './manejo-aventon.js';
import { montarVoz } from './manejo-voz.js';
import { montarParadas } from './manejo-paradas.js';
import { montarCaravana } from './manejo-caravana.js';
import { montarMandados } from './manejo-mandados.js';
import { montarRecorrido } from './manejo-recorrido.js';
import { montarMinimapa } from './manejo-minimapa.js';
import { montarRadio } from './manejo-radio.js';
import { montarBuceo } from './manejo-buceo.js';
import { puntoParaBucear } from '../manejo/buceo.js';
import { montarIsla } from './manejo-isla.js';
import { montarCocina } from './manejo-cocina.js';
import { puntoParaDesembarcar } from '../manejo/isla.js';
import { lugaresGanados } from '../escenarios.js';
import { anotar, LUGARES } from '../manejo/pasaporte.js';
import { HORAS, CLIMAS, horaOk, climaOk, horaDe, fraseClima } from '../manejo/clima.js';

/** Lo que dice Granma al llegar al tope del camino a pie (carretera). «mijo» cambia solo a «mija» según lo que eligió la persona. */
const textoTope = () => u('Hasta aquí nomás, mijo: el camino queda para allá.', 'That’s far enough, mijo: the road is back that way.');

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

// nivel de los rivales: «tranquilo» para quien va empezando, «rápido» para quien ya le sabe
const NIVELES = { tranquilo: 0.35, normal: 0.6, rapido: 0.85 };
const NOMBRE_NIVEL = { tranquilo: () => u('Tranquilo', 'Easy'), normal: () => u('Normal', 'Normal'), rapido: () => u('Rápido', 'Fast') };
const FLOTA_AGUA = ['lancha', 'motoagua'];
/** Arma un lugar de MUNDOS que no es la ciudad (SPEC-manejo-lugares). */
const crearLugar = (id) => crearCiudad({ semilla: 7, estilo: id });
const rutaMundo = (id) => (id === 'ciudad' ? '#/manejar' : id === 'mar' ? '#/manejar/mar' : `#/manejar/mundo/${encodeURIComponent(id)}`);
/** Las carreteras del catálogo (SPEC-manejo-lugares §3, §4 y §5): de dónde a dónde van, a qué lugar se sigue al llegar y sus textos. */
const RUTAS_LUGAR = {
  montana: {
    de: { id: 'sierra', nombre: { es: 'La sierra', en: 'The sierra' } }, a: { id: 'pueblo', nombre: { es: 'Pueblo mágico', en: 'Magic town' } }, pasear: 'pueblo',
    aria: { es: 'Carretera de montaña en 3D.', en: '3D mountain road.' },
    llegada: { es: '¡Llegaste al Pueblo mágico!', en: 'You made it to the Magic town!' },
    cruce: { es: 'Cruzaste la sierra.', en: 'You crossed the mountains.' },
    boton: { es: 'Pasear por el pueblo', en: 'Explore the town' },
  },
  desierto: {
    de: { id: 'desierto', nombre: { es: 'El desierto', en: 'The desert' } }, a: { id: 'bahia', nombre: { es: 'La bahía', en: 'The bay' } }, pasear: 'malecon',
    aria: { es: 'Carretera del desierto en 3D.', en: '3D desert road.' },
    llegada: { es: '¡Llegaste a la bahía!', en: 'You made it to the bay!' },
    cruce: { es: 'Cruzaste el desierto.', en: 'You crossed the desert.' },
    boton: { es: 'Seguir por el malecón', en: 'Drive along the boardwalk' },
  },
  malecon: {
    de: { id: 'bahia', nombre: { es: 'La bahía', en: 'The bay' } }, a: { id: 'faro', nombre: { es: 'Punta del Faro', en: 'Lighthouse Point' } }, pasear: 'mar',
    aria: { es: 'Malecón de playa en 3D.', en: '3D beach boardwalk.' },
    llegada: { es: '¡Llegaste a Punta del Faro!', en: 'You made it to Lighthouse Point!' },
    cruce: { es: 'Recorriste el malecón con calma.', en: 'You drove the boardwalk nice and calm.' },
    boton: { es: 'Subirte a una lancha', en: 'Take a boat out' },
  },
  arqueologica: {
    de: { id: 'valle', nombre: { es: 'El valle', en: 'The valley' } }, a: { id: 'piramides', nombre: { es: 'Las pirámides', en: 'The pyramids' } }, pasear: 'pueblo',
    aria: { es: 'Camino a la zona arqueológica en 3D.', en: '3D road to the ancient ruins.' },
    llegada: { es: '¡Llegaste a la zona arqueológica!', en: 'You made it to the ancient ruins!' },
    cruce: { es: 'Cruzaste el valle entre milpas.', en: 'You crossed the valley through the cornfields.' },
    boton: { es: 'Pasear por el pueblo', en: 'Explore the town' },
  },
};
/** Arma un lugar del catálogo: sus datos, su árbitro, su tránsito y, si es una carretera (montaña o desierto), el recorrido con su llegada. */
function armarLugar(id) {
  const rl = RUTAS_LUGAR[id];
  if ((mundoDe(id) || {}).clase === 'carretera' && rl) {
    const datos = crearCarretera({ estilo: id, semilla: 7, origen: rl.de, destino: rl.a });
    return { datos, arbitro: crearArbitroCarretera(datos), trafico: crearTrafico(datos, { semilla: 7 }), ruta: { o: datos.origen, d: datos.destino, km: datos.km, pasear: rutaMundo(rl.pasear), textos: rl } };
  }
  const datos = crearLugar(id);
  return { datos, arbitro: crearArbitro(datos), trafico: null, ruta: null };
}
const vehDeAgua = (v) => (FLOTA_AGUA.includes(v) ? v : 'lancha');
const rutaCarrera = (id, veh, niv) => `#/manejar/carrera/${encodeURIComponent(id)}/${veh}/${niv}`;
/** 95,34 s → «1:35,3» (circuito) o «9,84 s» (arrancón, con centésimas). */
function fmtTiempo(seg, arrancon) {
  if (!Number.isFinite(seg) || seg < 0) return '—';
  if (arrancon) return `${seg.toFixed(2).replace('.', ',')} s`;
  const m = Math.floor(seg / 60), r = seg - m * 60;
  return `${m}:${r < 10 ? '0' : ''}${r.toFixed(1).replace('.', ',')}`;
}
const ordinal = (n) => u(`${n}.º`, `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'}`);

const NOMBRE = { deportivo: () => u('Carro deportivo', 'Sports car'), moto: () => u('Moto de pista', 'Track bike'), lancha: () => u('Lancha', 'Motorboat'), motoagua: () => u('Moto acuática', 'Water bike') };
const ICONO = { deportivo: '🏎️', moto: '🏍️', lancha: '🛥️', motoagua: '🚤' };
/** Lo que dice cada pista en el tablero «Carreras en vivo»: cuántos corren de cuántos caben y cuántos miran (`d` null: aún no se sabe). */
function cuentaTablero(p, d) {
  if (!d) return `<span class="mj-tenue">${u('Viendo quién está…', 'Checking who’s there…')}</span>`;
  const enCurso = d.corriendo ? ` · <b>${u('En curso', 'Racing')}</b>` : '';
  return `<span aria-hidden="true">🏁</span> ${d.corren}/${d.parrilla} <span class="solo-lector">${u('se anotaron para correr', 'signed up to race')}</span> · <span aria-hidden="true">👀</span> ${d.ven} <span class="solo-lector">${u('miran', 'watching')}</span>${enCurso}`;
}
function filaTablero(p, d) {
  const n = esc(u(p.nombre.es, p.nombre.en));
  return `<li data-tablero="${esc(p.id)}"><span class="mj-envivo-n"><b>${n}</b><small data-cuenta-vivo>${cuentaTablero(p, d)}</small></span>
    <span class="mj-envivo-ir"><a class="mj-btn mj-sec" href="${rutaVivo(p.id, 've')}" aria-label="${u(`Ver la carrera: ${n}`, `Watch the race: ${n}`)}">👀 ${u('Ver', 'Watch')}</a>
    <a class="mj-btn mj-primario" href="${rutaVivo(p.id, 'corre')}" aria-label="${u(`Anotarme para correr: ${n}`, `Sign up to race: ${n}`)}">🏁 ${u('Anotarme', 'Sign up')}</a></span></li>`;
}
/** Quién maneja (pedido del dueño, dic 2026): la misma excursionista de la Barranca en sus dos versiones. */
const FIGURAS = Object.freeze([
  { id: 'el', icono: '👨', es: 'El excursionista', en: 'Hiker (he)' },
  { id: 'ella', icono: '👩', es: 'La excursionista', en: 'Hiker (she)' },
]);
/** 83,4 s → «1:23,4» (el reto de las boyas). */
const fmtReto = (seg) => fmtTiempo(seg, false);

export async function montar(main, { args = [] } = {}) {
  const S = estado();
  S.manejo = S.manejo && typeof S.manejo === 'object' ? S.manejo : {};
  const pref = S.manejo;
  const limpiezas = [];
  // quién maneja (el excursionista o la excursionista): Granma le dice «mijo» a él y «mija» a ella mientras se juega (antes de leer los textos)
  let figura = figuraJuego();
  fijarTratoJuego(tratoDeFigura(figura));
  limpiezas.push(() => fijarTratoJuego(''));
  const limpiar = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };
  limpiezas.push(await cargarCSS());

  // ---------------------------------------------------------------- qué mundo: ciudad de prueba, carretera o la ciudad de un lugar
  const [modoRuta, a1, a2] = args;
  let lugares = [];
  try { lugares = lugaresManejo(await cargarCamino()); } catch { lugares = []; } // sin los lugares solo queda la ciudad de prueba
  const lugar = (id) => lugares.find((l) => l.id === id) || null;
  let viaje = null, paseo = null, mundo = null, carrera = null, sala = null, mar = null, vivo = null, lugarMundo = null, ruta = null, envivo = null;
  if (modoRuta === 'sala' && normCodigo(a1) && lugarDeArgs(args.slice(2))) {
    // con amigos: el mundo sale del lugar de la sala; los amigos entran por el «puente» (fantasmas: no chocan)
    const codigo = normCodigo(a1), lugarSala = lugarDeArgs(args.slice(2)), [clase, x1, x2] = lugarSala.split(':');
    let datos = null, base = null, arb = null;
    if (clase === 'viaje') {
      const o = lugar(x1), d = lugar(x2), plan = o && d ? planViaje(o, d) : null;
      if (plan) { datos = crearCarretera(plan); viaje = { o, d, plan, datos }; base = crearTrafico(datos, { semilla: plan.semilla }); arb = crearArbitroCarretera(datos); }
    } else if (clase === 'pista') datos = crearPista(x1, { semilla: 7 });
    else if (clase === 'mar') { datos = crearMar({ semilla: 7 }); arb = crearArbitroMar(datos); mar = { datos }; }
    else if (esMundoExtra(clase)) { const l = armarLugar(clase); datos = l.datos; arb = l.arbitro; base = l.trafico; ruta = l.ruta; lugarMundo = clase; }
    else { datos = crearCiudad({ semilla: 7 }); arb = crearArbitro(datos); }
    if (datos) {
      const puente = crearPuente(base);
      if (clase === 'pista') {
        const veh = datos.agua ? vehDeAgua(pref.vehiculoMar) : pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
        carrera = { id: x1, veh, niv: 'normal', datos, info: PISTAS.find((p) => p.id === x1), arrancon: datos.clase === 'arrancon', arbitro: crearCarrera(datos, { rivales: puente.amigos, salida: () => sala && sala.salida }) };
        arb = carrera.arbitro;
      }
      sala = { codigo, lugar: lugarSala, puente, cliente: null };
      mundo = { datos, arbitro: arb, trafico: puente };
    }
  } else if (modoRuta === 'vivo' && pistaVivo(a1)) {
    // carrera en vivo: la sala abierta de la pista. Corren quienes se anotan (por el «puente», fantasmas); si sale una sola persona, corre
    // contra los rivales de la app (los mismos de la carrera a solas). Quien solo mira no tiene vehículo en la pista: la cámara sigue a otro.
    const info = PISTAS.find((p) => p.id === a1);
    const veh = info.agua ? vehDeAgua(pref.vehiculoMar) : pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
    const datos = crearPista(a1, { semilla: 7 });
    const bots = crearRivales(datos, { tipo: veh, semilla: 11, nivel: NIVELES.normal });
    const SIN = [];
    const ev = { id: a1, rol: a2 === 'corre' ? 'corre' : 've', bots, conBots: false, cliente: null, salida: null, corredores: [], sigue: null, lider: null, vista: '', entrando: false };
    const baseBots = {
      get autos() { return ev.conBots ? bots.autos : SIN; },
      paso(dt, j, c) { if (ev.conBots) bots.paso(dt, j, c); },
      cajas() { return ev.conBots ? bots.cajas() : SIN; },
      reiniciar(e) { bots.reiniciar(e); },
    };
    ev.puente = crearPuente(baseBots);
    const arbitro = crearCarrera(datos, { rivales: { get autos() { return ev.conBots ? bots.autos : ev.puente.amigos.autos; } }, salida: () => ev.salida });
    carrera = { id: a1, veh, niv: 'normal', datos, info, arrancon: datos.clase === 'arrancon', arbitro, vivo: true };
    envivo = ev;
    mundo = { datos, arbitro, trafico: ev.puente };
  } else if (modoRuta === 'viaje') {
    const o = lugar(a1), d = lugar(a2), plan = o && d ? planViaje(o, d) : null;
    if (plan) {
      const datos = crearCarretera(plan);
      viaje = { o, d, plan, datos };
      mundo = { datos, arbitro: crearArbitroCarretera(datos), trafico: crearTrafico(datos, { semilla: plan.semilla }) };
    }
  } else if (modoRuta === 'carrera' && PISTAS.some((p) => p.id === a1)) {
    // carrera: el vehículo y el nivel van en la ruta (los rivales son del mismo tipo; cambiar cualquiera arma otra carrera)
    // en la regata van lanchas y motos acuáticas; en las demás, carros y motos
    const enAgua = !!(PISTAS.find((p) => p.id === a1) || {}).agua;
    const veh = enAgua ? vehDeAgua(a2 === 'lancha' || a2 === 'motoagua' ? a2 : pref.vehiculoMar) : a2 === 'moto' || a2 === 'deportivo' ? a2 : pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
    const niv = NIVELES[args[3]] ? args[3] : NIVELES[pref.nivel] ? pref.nivel : 'normal';
    const datos = crearPista(a1, { semilla: 7 });
    const rivales = crearRivales(datos, { tipo: veh, semilla: 11, nivel: NIVELES[niv] });
    carrera = { id: a1, veh, niv, datos, info: PISTAS.find((p) => p.id === a1), arrancon: datos.clase === 'arrancon', arbitro: crearCarrera(datos, { rivales }) };
    if (enAgua) pref.vehiculoMar = veh; else pref.vehiculo = veh;
    pref.nivel = niv;
    mundo = { datos, arbitro: carrera.arbitro, trafico: rivales };
    // carreras de fiesta (solo contra la computadora): piñatitas de premio y objetos para la persona y los rivales
    if (carrera.info && carrera.info.objetos) mundo.objetos = crearObjetos(datos, { semilla: 13, cantidad: rivales.autos.length });
  } else if (modoRuta === 'ciudad' && lugar(a1)) {
    paseo = lugar(a1);
    const datos = crearCiudad({ semilla: semillaCiudad(paseo.id) });
    mundo = { datos, arbitro: crearArbitro(datos) };
  } else if (modoRuta === 'mundo' && esMundoExtra(a1)) {
    lugarMundo = a1;
    const l = armarLugar(a1);
    ruta = l.ruta;
    mundo = { datos: l.datos, arbitro: l.arbitro };
    if (l.trafico) mundo.trafico = l.trafico;
  } else if (modoRuta === 'mar') {
    const datos = crearMar({ semilla: 7 });
    mar = { datos };
    mundo = { datos, arbitro: crearArbitroMar(datos) };
    if (!carrera) mundo.fauna = crearFauna(datos, { semilla: 7 }); // delfines y tortugas (de adorno: cada teléfono tiene los suyos)
  }
  if (!mundo) { const datos = crearCiudad({ semilla: 7 }); mundo = { datos, arbitro: crearArbitro(datos) }; } // la ciudad de prueba
  // en la ciudad caminan personas por las banquetas (cada teléfono tiene las suyas: son de adorno y no se comparten)
  if (!viaje && !carrera && !mar && !ruta) mundo.peatones = crearPeatones(mundo.datos, { semilla: paseo ? semillaCiudad(paseo.id) : 7 });
  // en el malecón pasean por el paseo y la banqueta, y algunas cruzan por las cebras: el tránsito (y el jugador) les ceden el paso
  if (lugarMundo === 'malecon' && mundo.datos.malecon) {
    mundo.peatones = crearPeatonesMalecon(mundo.datos, { semilla: 7 });
    if (mundo.trafico && typeof mundo.trafico.ponerAlto === 'function') mundo.trafico.ponerAlto(mundo.peatones.alto);
  }
  // en vivo abierto: en ciudad, paseo, carretera y mar entra quien ande por ahí (por el «puente», como los amigos: no chocan)
  if (!sala && !carrera) {
    const lugarVivo = mar ? 'mar' : lugarMundo || (viaje ? `viaje:${viaje.o.id}:${viaje.d.id}` : paseo ? `paseo:${paseo.id}` : 'ciudad');
    if (rutaPublica(lugarVivo)) {
      const puente = crearPuente(mundo.trafico || null);
      mundo.trafico = puente;
      vivo = { lugar: lugarVivo, puente, cliente: null, pidiendo: false };
    }
  }
  const agua = !!(mar || (carrera && carrera.datos.agua)); // en el mar y en la regata se navega (lancha o moto acuática)
  const FLOTA = agua ? FLOTA_AGUA : ['deportivo', 'moto'];
  const modoDelMundo = envivo ? 'vivo' : mar ? 'mar' : viaje ? 'carretera' : carrera ? 'carreras' : 'ciudad';
  if (!RE_APODO_AUTO.test(pref.apodoVivo || '') && !apodoValido(pref.apodoVivo)) pref.apodoVivo = apodoAuto(); // al azar hasta que la persona escriba el suyo; solo en el teléfono, hasta que se entra a una sala abierta
  const ctlApodo = () => `<div class="mj-apodo">
        <button type="button" class="mj-enlace" data-accion="apodo-editar" aria-expanded="false">${u('Cambiar apodo', 'Change nickname')}</button>
        <form class="mj-apodo-form" data-apodo-form hidden>
          <label class="mj-campo">${u('Tu apodo', 'Your nickname')} <input data-apodo-vivo maxlength="16" autocomplete="off" spellcheck="false" value="${esc(pref.apodoVivo)}"></label>
          <p class="mj-nota">${u('Escoge un apodo, no tu nombre completo: lo verá gente que no conoces. De 1 a 16 letras o números, sin palabras feas.', 'Pick a nickname, not your full name: people you don’t know will see it. 1 to 16 letters or numbers, no bad words.')}</p>
          <div class="mj-acciones"><button type="submit" class="mj-btn mj-primario">${u('Guardar apodo', 'Save nickname')}</button><button type="button" class="mj-btn mj-sec" data-accion="vivo-apodo">🎲 ${u('Al azar', 'Random')}</button></div>
          <p class="mj-sala-aviso" data-apodo-aviso role="alert" hidden></p>
        </form>
      </div>`;
  const origenElegido = () => (viaje ? viaje.o : lugar(pref.ultimo) || lugar(ORIGEN_INICIAL) || lugares[0] || null);

  const mj = document.createElement('div');
  mj.className = 'mj';
  mj.innerHTML = `
    <h1 class="solo-lector">${u('Manejar por México', 'Drive through Mexico')}</h1>
    <div class="mj-escena" aria-label="${agua ? u('El mar en 3D. Desliza el dedo en la mitad izquierda para girar.', 'The sea in 3D. Slide your finger on the left half to steer.') : ruta ? u(`${ruta.textos.aria.es} Desliza el dedo en la mitad izquierda para girar.`, `${ruta.textos.aria.en} Slide your finger on the left half to steer.`) : u('Ciudad en 3D. Desliza el dedo en la mitad izquierda para girar.', '3D town. Slide your finger on the left half to steer.')}"></div>
    <div class="mj-arriba">
      <a class="mj-btn mj-icono" href="#/camino" aria-label="${u('Salir al Camino', 'Back to the Road')}">✕</a>
      <div class="mj-tablero" role="group" aria-label="${u('Tablero', 'Dashboard')}">
        <div class="mj-vel"><b data-kmh>0</b><span>km/h</span></div>
        ${carrera ? `<div class="mj-pos" title="${u('Lugar', 'Place')}"><span aria-hidden="true">🏁</span><b data-pos>—</b><span class="solo-lector">${u('lugar en la carrera', 'race position')}</span></div>` : ''}
        <div class="mj-limite" ${carrera ? 'hidden' : ''} title="${u('Límite de velocidad', 'Speed limit')}"><span class="solo-lector">${u('Límite', 'Limit')}</span><b data-limite>40</b></div>
        <div class="mj-puntos" ${carrera ? 'hidden' : ''} title="${mar ? u('Puntos de buen navegante', 'Good sailor points') : u('Puntos de buen conductor', 'Good driver points')}"><span aria-hidden="true">🛡️</span><b data-puntos>100</b><span class="solo-lector">${mar ? u('puntos de buen navegante', 'good sailor points') : u('puntos de buen conductor', 'good driver points')}</span></div>
      </div>
      <div class="mj-der">
        <button type="button" class="mj-btn mj-icono" data-accion="camara" aria-label="${u('Cambiar cámara', 'Switch camera')}"><span data-cam>3.ª</span></button>
        <button type="button" class="mj-btn mj-icono" data-accion="vehiculo" aria-label="${u('Cambiar vehículo', 'Switch vehicle')}"><span data-veh>🏎️</span></button>
        <button type="button" class="mj-btn mj-icono mj-claxon" data-pedal="claxon" aria-label="${u('Claxon: mantenlo apretado para tocar', 'Horn: hold it to honk')}"><span aria-hidden="true">📯</span></button>
        ${carrera ? `<button type="button" class="mj-btn mj-icono" data-accion="retrovisor" aria-pressed="true" aria-label="${u('Retrovisor: ver quién viene atrás', 'Rear-view mirror: see who is behind')}"><span aria-hidden="true">🪞</span></button>` : ''}
        <button type="button" class="mj-btn mj-icono" data-accion="reiniciar" aria-label="${u('Volver a la salida', 'Back to start')}">↺</button>
      </div>
    </div>
    ${viaje || ruta ? `<div class="mj-viaje" data-viaje>
      <p class="mj-ruta"><span>${esc(nom((viaje || ruta).o))}</span> <span aria-hidden="true">→</span> <b>${esc(nom((viaje || ruta).d))}</b> <span class="mj-falta" data-falta>${kmTxt(viaje ? viaje.plan.km : ruta.km)}</span></p>
      <div class="mj-barra" aria-hidden="true"><i data-progreso></i></div>
    </div>` : ''}
    ${mar ? `<div class="mj-viaje mj-reto" data-reto hidden>
      <p class="mj-ruta"><b>${u('Reto de las boyas', 'Buoy challenge')}</b> <span class="mj-falta" data-reto-boya></span> <span class="mj-reloj" data-reto-reloj>0:00,0</span></p>
    </div>` : ''}
    ${carrera ? `<div class="mj-viaje mj-carrera" data-carrera>
      <p class="mj-ruta"><b>${esc(u(carrera.datos.nombre.es, carrera.datos.nombre.en))}</b> <span class="mj-falta" data-vuelta ${carrera.arrancon ? 'hidden' : ''}></span> <span class="mj-reloj" data-reloj>${fmtTiempo(0, carrera.arrancon)}</span></p>
      <div class="mj-barra" aria-hidden="true"><i data-progreso></i></div>
    </div>
    <p class="mj-cuenta" data-cuenta aria-live="assertive" hidden></p>
    <div class="mj-retrovisor" data-retrovisor aria-hidden="true" hidden></div>` : ''}
    <div class="mj-centro" data-centro></div>
    <p class="mj-aviso" role="status" aria-live="polite" data-aviso hidden></p>
    <p class="mj-letrero" aria-live="polite" data-letrero hidden></p>
    <div class="mj-pista" data-pista aria-hidden="true">${u('Desliza aquí para girar', 'Slide here to steer')}</div>
    <div class="mj-apie" data-apie-caja>
      <button type="button" class="mj-btn mj-primario mj-apie-btn" data-apie="bajar" hidden></button>
      <button type="button" class="mj-btn mj-sec mj-apie-btn" data-apie="trotar" aria-pressed="false" hidden>🏃 ${u('Trotar', 'Jog')}</button>
    </div>
    <div class="mj-pedales" data-pedales>
      ${carrera ? `<button type="button" class="mj-pedal mj-nitro" data-pedal="nitro" data-listo="1" aria-label="${u('Nitro: mantenlo apretado para ir más rápido', 'Nitro: hold it to go faster')}"><span aria-hidden="true">🔥</span>Nitro<span class="mj-nitro-tanque" aria-hidden="true"><i data-nitro-barra></i></span></button>` : ''}
      ${mundo.objetos ? `<button type="button" class="mj-pedal mj-objeto" data-pedal="objeto" data-hay="0" aria-label="${u('Premio: pasa debajo de una piñatita 🪅 y tócalo para usarlo', 'Prize: drive under a 🪅 piñata and tap it to use it')}"><span data-objeto-emoji aria-hidden="true">🪅</span></button>` : ''}
      <div class="mj-marcha" role="group" aria-label="${u('Marcha: estacionar o manejar', 'Gear: park or drive')}" ${agua || carrera ? 'hidden' : ''}>
        <button type="button" class="mj-pedal mj-marcha-p" data-marcha="P" aria-pressed="false" aria-label="${u('P: estacionar', 'P: park')}">P</button>
        <button type="button" class="mj-pedal mj-marcha-d" data-marcha="D" aria-pressed="true" aria-label="${u('D: manejar', 'D: drive')}">D</button>
      </div>
      <button type="button" class="mj-pedal mj-truco" data-pedal="truco" aria-label="${u('Truco: tócalo para brincar y dar una vuelta; mantenlo para el caballito', 'Trick: tap it to jump and flip; hold it for a wheelie')}" hidden><span aria-hidden="true">🤸</span>${u('Truco', 'Trick')}</button>
      <button type="button" class="mj-pedal mj-derrape" data-pedal="derrape" aria-label="${u('Derrapar: mantenlo apretado al girar', 'Drift: hold it while turning')}" ${agua ? 'hidden' : ''}><span aria-hidden="true">🌀</span>${u('Derrapar', 'Drift')}</button>
      <button type="button" class="mj-pedal mj-freno" data-pedal="freno" aria-label="${agua ? u('Reversa', 'Reverse') : u('Frenar o reversa', 'Brake or reverse')}">${agua ? u('Reversa', 'Reverse') : u('Freno', 'Brake')}</button>
      <button type="button" class="mj-pedal mj-acel" data-pedal="acel" aria-label="${u('Acelerar', 'Accelerate')}">${u('Acelerar', 'Gas')}</button>
    </div>
    <p class="mj-teclas" aria-hidden="true">${agua ? u('Flechas o WASD · C: cámara', 'Arrows or WASD · C: camera') : u('Flechas o WASD · Espacio: freno de mano · C: cámara · H: claxon', 'Arrows or WASD · Space: handbrake · C: camera · H: horn')}<span data-tecla-truco hidden>${u(' · T: truco', ' · T: trick')}</span>${carrera ? u(' · N o Shift: nitro', ' · N or Shift: nitro') : ''}${mundo.objetos ? u(' · E: usar objeto', ' · E: use item') : ''}</p>
    <p class="mj-teclas mj-teclas-pie" aria-hidden="true">${u('Flechas o WASD · Shift: trotar · F: subir', 'Arrows or WASD · Shift: jog · F: get in')}</p>
    <div class="mj-inicio" data-inicio role="dialog" aria-modal="false" aria-labelledby="mj-ini-t">
      <h2 id="mj-ini-t">${envivo ? u('Carrera en vivo', 'Live race') : sala ? u('Manejar con amigos', 'Drive with friends') : carrera ? esc(u(carrera.datos.nombre.es, carrera.datos.nombre.en)) : viaje ? `${esc(nom(viaje.o))} → ${esc(nom(viaje.d))}` : paseo ? u(`Bienvenida a ${esc(nom(paseo))}`, `Welcome to ${esc(nom(paseo))}`) : mar ? u('¡Al mar!', 'Out to sea!') : u('¡A manejar!', 'Let’s drive!')}</h2>
      ${!paseo && !sala && !envivo ? `<div class="mj-modo" role="radiogroup" aria-label="${u('Dónde manejar', 'Where to drive')}">
        <button type="button" class="mj-opcion" role="radio" data-modo="ciudad" aria-checked="false"><span aria-hidden="true">🏙️</span>${u('Pasear', 'Explore')}</button>
        ${lugares.length ? `<button type="button" class="mj-opcion" role="radio" data-modo="carretera" aria-checked="false"><span aria-hidden="true">🛣️</span>${u('Carretera', 'Highway')}</button>` : ''}
        <button type="button" class="mj-opcion" role="radio" data-modo="mar" aria-checked="false"><span aria-hidden="true">🌊</span>${u('Mar', 'Sea')}</button>
        <button type="button" class="mj-opcion" role="radio" data-modo="carreras" aria-checked="false"><span aria-hidden="true">🏁</span>${u('Carreras', 'Races')}</button>
        <button type="button" class="mj-opcion" role="radio" data-modo="amigos" aria-checked="false"><span aria-hidden="true">👫</span>${u('Amigos', 'Friends')}</button>
      </div>` : ''}
      <div data-panel="amigos" ${sala ? '' : 'hidden'}>
        <p class="mj-nota">${u('Maneja o corre con tu familia y amigos. Solo se comparte tu apodo y por dónde va tu carro mientras juegas. Sin chat: solo saludos. Al salir todos, la sala se borra.', 'Drive or race with family and friends. Only your nickname and where your car is are shared while you play. No chat: just greetings. When everyone leaves, the room is deleted.')}</p>
        <label class="mj-campo">${u('Tu apodo', 'Your nickname')} <input data-apodo maxlength="16" autocomplete="nickname" spellcheck="false" value="${esc(pref.apodo || '')}" placeholder="${u('Ej. Tía Chayo', 'E.g. Aunt Rosie')}"></label>
        ${sala ? '' : `<div class="mj-sala-nueva">
          <label class="mj-campo">${u('Dónde', 'Where')} <select data-sala-lugar>
            <option value="ciudad">${u('La ciudad', 'The town')}</option>
            <option value="mar"${mar ? ' selected' : ''}>🌊 ${u('El mar', 'The sea')}</option>
            ${MUNDOS.filter((m) => esMundoExtra(m.id)).map((m) => `<option value="${m.id}"${lugarMundo === m.id ? ' selected' : ''}>${m.icono} ${esc(u(m.nombre.es, m.nombre.en))}</option>`).join('')}
            ${viaje ? `<option value="viaje:${esc(viaje.o.id)}:${esc(viaje.d.id)}">${esc(nom(viaje.o))} → ${esc(nom(viaje.d))}</option>` : ''}
            ${PISTAS.filter((p) => !p.objetos).map((p) => `<option value="pista:${esc(p.id)}">🏁 ${esc(u(p.nombre.es, p.nombre.en))} (${p.clase === 'arrancon' ? u('2 personas', '2 people') : u('hasta 4', 'up to 4')})</option>`).join('')}
          </select></label>
          <button type="button" class="mj-btn mj-primario" data-accion="sala-crear">${u('Crear sala', 'Create room')}</button>
          <p class="mj-nota mj-o">${u('o entra a la de alguien más', 'or join someone else’s')}</p>
        </div>`}
        <label class="mj-campo">${u('Código', 'Code')} <input data-codigo maxlength="5" autocapitalize="characters" autocomplete="off" spellcheck="false" inputmode="text" value="${sala ? esc(sala.codigo) : ''}" ${sala ? 'readonly' : ''} placeholder="ABC23"></label>
        <button type="button" class="mj-btn ${sala ? 'mj-primario' : 'mj-sec'}" data-accion="sala-entrar">${u('Entrar a la sala', 'Join room')}</button>
        <p class="mj-sala-aviso" data-sala-aviso role="alert" hidden></p>
      </div>
      ${envivo ? `<div data-panel="vivo">
        <p><b>${esc(u(carrera.info.nombre.es, carrera.info.nombre.en))}.</b> ${esc(u(carrera.info.descripcion.es, carrera.info.descripcion.en))}</p>
        <p class="mj-nota">${u('Corre o mira con quien ande en esta pista. Si te anotas, sales en cuanto se llene la parrilla o en 20 segundos; si nadie más llega, corres contra los rivales de la app. Te verán como', 'Race or watch with whoever is on this track. If you sign up, you start as soon as the grid fills or in 20 seconds; if no one else comes, you race the app’s rivals. They’ll see you as')} <b data-vivo-apodo>${esc(pref.apodoVivo)}</b>. ${u('Solo se comparte ese apodo, si corres o miras y, mientras corres, por dónde va tu vehículo y tu tiempo. Sin chat.', 'Only that nickname, whether you race or watch and, while racing, where your vehicle is and your time are shared. No chat.')}</p>
        ${ctlApodo()}
        <div class="mj-acciones mj-vivo-entrar">
          <button type="button" class="mj-btn ${envivo.rol === 'corre' ? 'mj-primario' : 'mj-sec'}" data-accion="vivo-correr">🏁 ${u('Correr', 'Race')}</button>
          <button type="button" class="mj-btn ${envivo.rol === 'corre' ? 'mj-sec' : 'mj-primario'}" data-accion="vivo-ver">👀 ${u('Solo ver', 'Just watch')}</button>
        </div>
        <p class="mj-sala-aviso" data-vivo-aviso role="alert" hidden></p>
        <a class="mj-enlace" href="${rutaCarrera(carrera.id, carrera.veh, 'normal')}">${u('Ver todas las carreras en vivo o practicar a solas', 'See all live races or practice alone')}</a>
      </div>` : ''}
      <div data-panel="carreras" ${carrera && !sala && !envivo ? '' : 'hidden'}>
        <section class="mj-envivo" aria-labelledby="mj-envivo-t">
          <h3 id="mj-envivo-t"><span aria-hidden="true">🔴</span> ${u('Carreras en vivo', 'Live races')}</h3>
          <p class="mj-nota">${u('Corre o mira con otras personas. Te ven con tu apodo (uno al azar, o el que escribas al entrar a una pista) y, mientras corres, por dónde va tu vehículo.', 'Race or watch with other people. They see you with your nickname (a random one, or the one you type when you join a track) and, while you race, where your vehicle is.')}</p>
          <ul class="mj-envivo-lista" data-envivo-lista>${PISTAS.filter((p) => !p.objetos).map((p) => filaTablero(p, null)).join('')}</ul>
          <p class="mj-nota" data-envivo-nota hidden>${u('No pudimos ver quién está corriendo ahorita. Puedes entrar igual.', 'We couldn’t see who is racing right now. You can still join.')}</p>
        </section>
        <h3 class="mj-sub">${u('A solas, contra los rivales de la app', 'Alone, against the app’s rivals')}</h3>
        ${carrera && !envivo ? `<p>${esc(u(carrera.info.descripcion.es, carrera.info.descripcion.en))}</p>` : ''}
        <p class="mj-nota mj-cerrada">${agua ? u('Las carreras en el mar, solo en el canal de boyas y lejos de la playa. Cerca de la gente se va despacito.', 'Sea races only in the buoy channel, far from the beach. Near people we go slowly.') : u('Las carreras, solo en pista cerrada. En la calle y en la carretera se maneja con calma.', 'Racing only on a closed track. On streets and highways we drive calmly.')}</p>
        <div class="mj-niveles" role="radiogroup" aria-label="${u('Qué tan rápido van los rivales', 'How fast the rivals go')}">
          ${Object.keys(NIVELES).map((k) => `<button type="button" class="mj-opcion" role="radio" data-nivel="${k}" aria-checked="${(carrera ? carrera.niv : pref.nivel || 'normal') === k}">${NOMBRE_NIVEL[k]()}</button>`).join('')}
        </div>
        <div class="mj-destinos mj-pistas" data-pistas role="radiogroup" aria-label="${u('Pista', 'Track')}"></div>
      </div>
      <div data-panel="mar" ${mar && !sala ? '' : 'hidden'}>
        <p>${u('Navega por la bahía en lancha o en moto acuática. Ve despacito cerca de la playa: ahí nadan y juegan las personas. Si chocas con algo, solo rebotas.', 'Sail around the bay on a motorboat or a water bike. Go slowly near the beach: people swim and play there. If you bump into something, you just bounce.')}</p>
        <p class="mj-nota">${u('Reto de las boyas: pasa entre las dos boyas frente al muelle y sigue las demás, contra el reloj. ', 'Buoy challenge: go between the two buoys in front of the pier and follow the rest, against the clock. ')}<span data-reto-record></span></p>
        <a class="mj-btn mj-sec" href="${rutaCarrera('regata', vehDeAgua(pref.vehiculoMar), NIVELES[pref.nivel] ? pref.nivel : 'normal')}">🏁 ${u('Carrera: Regata de la Bahía', 'Race: Bay Regatta')}</a>
        <p class="mj-nota">${u('El mar, las islas y el muelle son un dibujo: no son un lugar real.', 'The sea, the islands and the pier are a drawing, not a real place.')}</p>
      </div>
      <div data-panel="ciudad" ${viaje || carrera || sala || mar ? 'hidden' : ''}>
        ${!paseo && !sala ? `<div class="mj-destinos mj-mundos" role="radiogroup" aria-label="${u('Dónde pasear', 'Where to explore')}">${MUNDOS.map((m) => `<button type="button" class="mj-opcion mj-destino" role="radio" data-mundo="${m.id}" aria-checked="${(lugarMundo || (viaje || carrera || mar ? '' : 'ciudad')) === m.id}"><b><span aria-hidden="true">${m.icono}</span> ${esc(u(m.nombre.es, m.nombre.en))}</b><span>${esc(u(m.descripcion.es, m.descripcion.en))}</span></button>`).join('')}</div>` : ''}
        <p>${lugarMundo === 'arqueologica' ? u('Cruza el valle entre milpas y magueyes, pasa la caseta y llega a la zona arqueológica: un estacionamiento con mercado de artesanías, un mirador y dos pirámides escalonadas. Oríllate y baja casi a vuelta de rueda para bajarte a mirar. Es una zona arqueológica inventada, dibujada con código: no es ninguna zona arqueológica real.', 'Cross the valley through cornfields and agaves, pass the toll booth and reach the ancient ruins: a parking lot with a crafts market, a lookout and two stepped pyramids. Pull over and slow almost to a stop to get out and look. It’s a made-up archaeological site drawn with code, not a real one.') : lugarMundo === 'malecon' ? u('Recorre el malecón junto al mar a 40 km/h: palmas, faroles, la playa con sombrillas, un muelle con lanchas y el faro al final. En cada cruce peatonal hay un tope: baja despacito y deja pasar a la gente. Es un malecón inventado, dibujado con código: no es ningún malecón real.', 'Drive along the seafront at 40 km/h: palm trees, street lamps, a beach with umbrellas, a pier with boats and the lighthouse at the end. Every crosswalk has a speed bump: slow down and let people cross. It’s a made-up boardwalk drawn with code, not a real one.') : lugarMundo === 'desierto' ? u('Cruza el desierto: rectas largas, sahuaros, una caseta y un parador con palapa donde te puedes orillar a descansar. En la zona de dunas el viento sube arena al camino: baja a 50 km/h y guíate por las estacas amarillas. Es una carretera inventada, dibujada con código: no es ninguna carretera real.', 'Cross the desert: long straight roads, saguaros, a toll booth and a rest stop with a palapa where you can pull over and rest. In the dunes the wind blows sand onto the road: slow down to 50 km/h and follow the yellow posts. It’s a made-up road drawn with code, not a real one.') : lugarMundo === 'montana' ? u('Sube por la sierra: curvas cerradas a 40 km/h, pinos, una caseta, un túnel y dos miradores donde te puedes orillar a ver el paisaje. Al final llegas al pueblo mágico. Es una carretera inventada, dibujada con código: no es ninguna carretera real.', 'Climb through the mountains: tight curves at 40 km/h, pine trees, a toll booth, a tunnel and two lookouts where you can pull over to enjoy the view. At the end you reach the magic town. It’s a made-up road drawn with code, not a real one.') : lugarMundo === 'pueblo' ? u('Recorre el pueblo despacito: aquí no hay semáforos, solo ALTO y topes, y la gente camina por las banquetas. Es un pueblo inventado, dibujado con código: no es ningún pueblo real.', 'Explore the town slowly: there are no traffic lights here, only STOP signs and speed bumps, and people walk on the sidewalks. It’s a made-up town drawn with code, not a real place.') : paseo ? u(`Recorre las calles, respeta los semáforos, los ALTO y la velocidad. La ciudad es un dibujo: no son las calles reales de ${esc(nom(paseo))}.`, `Drive around, obey the lights, the STOP signs and the speed limit. The town is a drawing, not the real streets of ${esc(nom(paseo))}.`) : u('Recorre la ciudad, respeta los semáforos, los ALTO y la velocidad, y junta puntos de buen conductor. Si chocas, solo rebotas.', 'Drive around town, obey the lights, the STOP signs and the speed limit, and keep your good driver points. If you bump into something, you just bounce.')}</p>
      </div>
      <div data-panel="carretera" ${viaje && !sala ? '' : 'hidden'}>
        ${viaje ? `<p>${u(`Maneja de ${esc(nom(viaje.o))} a ${esc(nom(viaje.d))}: ve por tu carril, pasa despacito por la caseta y cuida la velocidad.`, `Drive from ${esc(nom(viaje.o))} to ${esc(nom(viaje.d))}: keep to your lane, go slow through the toll booth and watch your speed.`)}</p>` : ''}
        <label class="mj-campo">${u('Sales de', 'Leaving from')}
          <select data-origen>${[...lugares].sort((x, y) => nom(x).localeCompare(nom(y), 'es')).map((l) => `<option value="${esc(l.id)}">${esc(nom(l))}</option>`).join('')}</select>
        </label>
        <div class="mj-destinos" data-destinos role="radiogroup" aria-label="${u('A dónde vas', 'Where to')}"></div>
        <p class="mj-nota">${u('Los kilómetros son reales, en línea recta. El viaje está acortado: llegas en un par de minutos. El paisaje es un dibujo de la región.', 'Distances are real, in a straight line. The trip is shortened: you arrive in a couple of minutes. The scenery is a drawing of the region.')}</p>
      </div>
      <div class="mj-elige" role="radiogroup" aria-label="${u('Vehículo', 'Vehicle')}">
        ${FLOTA.map((k) => `<button type="button" class="mj-opcion" role="radio" data-elige="${k}" aria-checked="false"><span aria-hidden="true">${ICONO[k]}</span>${NOMBRE[k]()}</button>`).join('')}
      </div>
      <div class="mj-tiempo">
        <p class="mj-tiempo-t" id="mj-quien-t">${u('¿Quién maneja?', 'Who’s driving?')}</p>
        <div class="mj-tiempo-op mj-quien" role="radiogroup" aria-labelledby="mj-quien-t">
          ${FIGURAS.map((f) => `<button type="button" class="mj-opcion" role="radio" data-figura="${f.id}" aria-checked="${figura === f.id}"><span aria-hidden="true">${f.icono}</span>${esc(u(f.es, f.en))}</button>`).join('')}
        </div>
        <p class="mj-tiempo-t" id="mj-hora-t">${u('Hora del día', 'Time of day')}</p>
        <div class="mj-tiempo-op mj-hora" role="radiogroup" aria-labelledby="mj-hora-t">
          ${HORAS.map((h) => `<button type="button" class="mj-opcion" role="radio" data-hora="${h.id}" aria-checked="${horaOk(pref.hora) === h.id}"><span aria-hidden="true">${h.icono}</span>${esc(u(h.nombre.es, h.nombre.en))}</button>`).join('')}
        </div>
        <p class="mj-tiempo-t" id="mj-clima-t">${u('Clima', 'Weather')}</p>
        <div class="mj-tiempo-op mj-clima" role="radiogroup" aria-labelledby="mj-clima-t">
          ${CLIMAS.map((c) => `<button type="button" class="mj-opcion" role="radio" data-clima="${c.id}" aria-checked="${climaOk(pref.clima) === c.id}"><span aria-hidden="true">${c.icono}</span>${esc(u(c.nombre.es, c.nombre.en))}</button>`).join('')}
        </div>
        <p class="mj-nota mj-clima-frase" data-clima-frase role="status" hidden></p>
      </div>
      ${vivo ? `<div class="mj-vivo-fila" data-vivo-fila>
        <button type="button" class="mj-interruptor" role="switch" data-accion="vivo-cambiar" aria-checked="${pref.enVivo !== false}"><span class="mj-int-riel" aria-hidden="true"><i></i></span><span>${u('Jugar con otras personas', 'Play with other people')}</span></button>
        <p class="mj-nota" data-vivo-si>${u('Verás a quien ande por aquí y te verán como', 'You’ll see whoever is around and they’ll see you as')} <b data-vivo-apodo>${esc(pref.apodoVivo)}</b>. ${u('Solo se comparte ese apodo y por dónde va tu vehículo en el juego. Sin chat.', 'Only that nickname and where your vehicle is in the game are shared. No chat.')}</p>
        ${ctlApodo()}
        <p class="mj-nota" data-vivo-no hidden>${u('Jugarás a solas: no se manda nada.', 'You’ll play alone: nothing is sent.')}</p>
      </div>` : ''}
      <div class="mj-vivo-fila" data-inclinar-fila hidden>
        <button type="button" class="mj-interruptor" role="switch" data-accion="inclinar-cambiar" aria-checked="false"><span class="mj-int-riel" aria-hidden="true"><i></i></span><span>${u('Manejar moviendo el celular', 'Steer by moving your phone')}</span></button>
        <p class="mj-nota" data-inclinar-nota></p>
      </div>
      <button type="button" class="mj-btn mj-primario" data-accion="empezar">${u('Empezar', 'Start')}</button>
      ${!carrera && !sala ? `<button type="button" class="mj-btn mj-sec mj-pasaporte" data-accion="recorridos" aria-haspopup="dialog">🧭 ${u('Recorridos de Granma', 'Granma’s trips')}</button>` : ''}
      <a class="mj-btn mj-sec mj-pasaporte" href="#/pasaporte">📘 ${u('Mi pasaporte de viaje', 'My travel passport')}</a>
      <p class="mj-nota">${u('Los carros, las motos, las lanchas, las personas y los lugares son dibujos hechos con código.', 'The cars, bikes, boats, people and places are drawings made with code.')}</p>
    </div>
    <div class="mj-inicio mj-llegada" data-llegada role="dialog" aria-modal="false" aria-labelledby="mj-lle-t" hidden>
      <h2 id="mj-lle-t" data-llegada-t></h2>
      <p data-llegada-p></p>
      <div class="mj-acciones" ${carrera ? 'hidden' : ''}>
        <a class="mj-btn mj-primario" data-pasear href="#/manejar">${u('Pasear por la ciudad', 'Drive around town')}</a>
        <button type="button" class="mj-btn mj-sec" data-accion="otra" data-rec-otra hidden>🔁 ${u('Otra vuelta', 'Drive it again')}</button>
        <button type="button" class="mj-btn mj-sec" data-accion="seguir">${u('Seguir a otro lugar', 'Go somewhere else')}</button>
        <a class="mj-btn mj-sec" href="#/pasaporte">📘 ${u('Mi pasaporte', 'My passport')}</a>
        <a class="mj-btn mj-sec" href="#/camino">${u('Volver al Camino', 'Back to the Road')}</a>
      </div>
      ${envivo ? `<ol class="mj-metas" data-metas></ol>
      <div class="mj-acciones">
        <button type="button" class="mj-btn mj-primario" data-accion="vivo-seguir">${u('Seguir aquí', 'Stay here')}</button>
        <a class="mj-btn mj-sec" href="${rutaCarrera(carrera.id, carrera.veh, 'normal')}">${u('Otras carreras', 'Other races')}</a>
      </div>` : sala && carrera ? `<ol class="mj-metas" data-metas></ol>
      <div class="mj-acciones">
        <button type="button" class="mj-btn mj-primario" data-accion="sala-otra" hidden>${u('Otra carrera', 'Race again')}</button>
        <p class="mj-nota" data-sala-espera></p>
        <a class="mj-btn mj-sec" href="#/manejar">${u('Salir de la sala', 'Leave the room')}</a>
      </div>` : carrera ? `<div class="mj-acciones">
        <button type="button" class="mj-btn mj-primario" data-accion="otra">${u('Otra vez', 'Race again')}</button>
        <button type="button" class="mj-btn mj-sec" data-accion="pistas">${u('Otra pista', 'Another track')}</button>
        <a class="mj-btn mj-sec" href="#/camino">${u('Volver al Camino', 'Back to the Road')}</a>
      </div>` : ''}
    </div>`;
  main.appendChild(mj);
  document.documentElement.classList.add('mj-activo');
  limpiezas.push(() => { document.documentElement.classList.remove('mj-activo'); mj.remove(); });

  // pantalla completa entre el encabezado y la barra de abajo (se miden)
  const enc = document.getElementById('encabezado'), nav = document.getElementById('nav');
  const medirCromo = () => {
    if (mj.dataset.horizontal === '1') return; // en horizontal el juego ocupa toda la pantalla (lo acomoda horizontal.js)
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

  // pantalla horizontal mientras se maneja en teléfono o tableta (SPEC-manejo-mar-en-vivo §6); la tarjeta de inicio va como siempre
  const horizontal = crearHorizontal({ mj, alCambiar: medirCromo });
  limpiezas.push(() => horizontal.destruir());

  const $ = (s) => mj.querySelector(s);
  // con amigos, la voz y el aviso de reglas se acomodan debajo de lo de arriba a la derecha (--mj-centro): ahí comparten espacio con los saludos
  { const centro = $('[data-centro]');
    if (centro && typeof ResizeObserver === 'function') {
      let ult = -1;
      const ro = new ResizeObserver(() => { const h = Math.round(centro.offsetHeight); if (h !== ult) { ult = h; mj.style.setProperty('--mj-centro', h ? `${h + 8}px` : '0px'); } });
      ro.observe(centro);
      limpiezas.push(() => ro.disconnect());
    } }
  let tipo = carrera && !sala ? carrera.veh : agua ? vehDeAgua(pref.vehiculoMar) : pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
  // a pie (SPEC-manejo-a-pie): ella puede bajarse en todos los lugares de tierra, nunca en una carrera ni en el mar; lo contextual lo dice `condicionAPie`
  const escena = montarManejo($('.mj-escena'), { tipo, reducir: reducirMovimiento(), quien: figura, mundo, semilla: 7, alCuadro: pintar, alEventos: avisar, aPie: !carrera && !agua, condicionAPie: () => puedeBajarAhora() });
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

  // el teléfono como volante (se inclina a los lados): la lectura del sensor se queda en el teléfono
  const inclinar = crearInclinar({ girada: () => horizontal.girada() });
  limpiezas.push(() => inclinar.destruir());
  const controles = crearControles({ zona: $('.mj-escena'), pedales: $('[data-pedales]'), alCamara: cambiarCamara, alAccion: () => accionApie(), aPie: () => escena.aPie(), girada: () => horizontal.girada(), inclinar, nitro: !!carrera, extras: [$('.mj-der')],
    alMarcha: (m, como) => { if (como === 'andar') hablar(u('Pon la D para avanzar', 'Shift to D to drive'), 'marcha'); else if (m === 'P') hablar(u('Estacionado. Pon la D para avanzar', 'Parked. Shift to D to drive'), 'marcha'); } });
  /** Derrapar sirve en el deportivo y en la moto (las lanchas no derrapan): en los demás el botón se ve apagado. El botón Truco solo sale con la moto. */
  function pintarDerrape() {
    const v = VEHICULOS[tipo] || {};
    const b = $('[data-pedal="derrape"]');
    if (b) { const si = !!(v.derrapa || v.derrapaBoton); b.setAttribute('aria-disabled', String(!si)); b.dataset.apagado = si ? '0' : '1'; }
    const tr = $('[data-pedal="truco"]'), tt = $('[data-tecla-truco]'), hay = !!v.trucos;
    if (tr) tr.hidden = !hay;
    if (tt) tt.hidden = !hay;
    mj.dataset.trucos = hay ? '1' : '0';
  }
  pintarDerrape();
  limpiezas.push(() => controles.destruir());
  let jugando = false, montado = false, enParada = false, enCaravana = false, enMandado = false, enRecorrido = false, enBuceo = false, enIsla = false; // montado: va de pasajera (aventón); enParada: bajó a comer o a mirar. enCaravana: eligiendo a dónde va la caravana. enMandado: con la hoja de mandados abierta. enBuceo: bajó a buscar tesoros al mar. enIsla: se bajó a la isla a juntar lo del aguachile (o está en la cocina de Granma cocinándolo). En todos, no maneja
  escena.fijarEntrada((dt) => (jugando && !montado && !enParada && !enCaravana && !enMandado && !enRecorrido && !enBuceo && !enIsla ? controles.leer(dt) : { acel: 0, freno: 0, giro: 0, mano: true }));

  // ---------------------------------------------------------------- a pie: bajar, caminar o trotar y subir (SPEC-manejo-a-pie)
  const llevaPasajeras = () => { const cl = (vivo && vivo.cliente) || (sala && sala.cliente); if (!cl) return false; try { const yo = cl.info().yo; return cl.viajes().some((q) => q.con === yo); } catch { return false; } };
  /** Lo contextual para bajarse: nada de carreras, aventón, hojas abiertas ni recorridos; con ella sentada en SU vehículo y nadie de pasajera. */
  function puedeBajarAhora() {
    return jugando && !carrera && !agua && !montado && !enParada && !enCaravana && !enMandado && !enRecorrido && !enBuceo && !enIsla && !mj.dataset.parada && !llevaPasajeras();
  }
  let avisoApie = false;
  function accionApie() { // tecla F o el botón: bajar si va manejando, subir si va a pie
    if (!jugando || enParada || enCaravana || enMandado || enRecorrido || enBuceo || enIsla || montado) return;
    const f = escena.faseAPie();
    if (f === 'pie') escena.subir();
    else if (f === 'vehiculo' && escena.bajar()) {
      controles.soltar(); controles.ponerMarcha('D');
      if (!avisoApie) { avisoApie = true; hablar(`👵 ${u('Estira las piernas, mijo. Cuando quieras, te subes otra vez.', 'Stretch your legs, mijo. Whenever you like, hop back in.')}`, 'apie'); }
    }
  }
  const btnBajar = $('[data-apie="bajar"]'), btnTrotar = $('[data-apie="trotar"]'), elTeclasPie = $('.mj-teclas-pie');
  let ultApie = '';
  const acelBtn = $('[data-pedal="acel"]'), frenoBtn = $('[data-pedal="freno"]');
  const textoOrig = { acel: acelBtn.textContent, frenoT: frenoBtn.textContent, acelA: acelBtn.getAttribute('aria-label'), frenoA: frenoBtn.getAttribute('aria-label') };
  /** Botones «Bajar»/«Subir»/«Trotar» y los textos de los pedales según la fase. Solo toca el DOM cuando cambia algo. */
  function pintarApie(info) {
    const fase = info.fase || 'vehiculo';
    // en carretera, a pie: al llegar al tope del camino, Granma lo dice (una vez cada 25 s como mucho)
    if (fase === 'pie' && info.enTope) { const ahora = performance.now(); if (ahora - tTope > 25000) { tTope = ahora; hablar(`👵 ${textoTope()}`, 'tope'); } }
    const verBajar = fase === 'vehiculo' && !!info.puedeBajar, verSubir = fase === 'pie' && !!info.puedeSubir && jugando, trotaOk = fase === 'pie';
    const clave = `${fase}|${verBajar ? 1 : 0}|${verSubir ? 1 : 0}|${tipo}`;
    if (clave === ultApie) return;
    ultApie = clave;
    mj.dataset.apie = fase === 'vehiculo' ? '0' : '1';
    const subeTxt = tipo === 'moto' ? `🏍️ ${u('Subir', 'Get on')}` : `🚗 ${u('Subir', 'Get in')}`;
    const hay = verBajar || verSubir;
    if (hay) { btnBajar.textContent = verSubir ? subeTxt : `🚶 ${u('Bajar', 'Get out')}`; btnBajar.setAttribute('aria-label', verSubir ? (tipo === 'moto' ? u('Subir a la moto (F)', 'Get on the bike (F)') : u('Subir al carro (F)', 'Get in the car (F)')) : u('Bajar del vehículo (F)', 'Get out of the vehicle (F)')); }
    if (btnBajar.hidden === hay) btnBajar.hidden = !hay;
    if (btnTrotar.hidden === trotaOk) btnTrotar.hidden = !trotaOk;
    if (!trotaOk) { btnTrotar.setAttribute('aria-pressed', 'false'); escena.fijarTrote(false); }
    const pie = fase !== 'vehiculo';
    acelBtn.textContent = pie ? u('Caminar', 'Walk') : textoOrig.acel; frenoBtn.textContent = pie ? u('Atrás', 'Back') : textoOrig.frenoT;
    acelBtn.setAttribute('aria-label', pie ? u('Caminar', 'Walk') : textoOrig.acelA); frenoBtn.setAttribute('aria-label', pie ? u('Ir hacia atrás', 'Walk backwards') : textoOrig.frenoA);
    for (const b of mj.querySelectorAll('[data-accion="camara"], [data-accion="vehiculo"]')) b.disabled = pie; // a pie no se cambia de cámara ni de vehículo
    if (elTeclasPie) elTeclasPie.dataset.visible = pie ? '1' : '0';
    if (fase === 'pie' && ultFasePie !== 'pie') hablar(u('Bajaste. Sube cuando estés junto al vehículo.', 'You got out. Get back in when you’re next to the vehicle.'), 'apie-lector');
    ultFasePie = fase;
  }
  let ultFasePie = 'vehiculo', tTope = -Infinity;

  // ---------------------------------------------------------------- tablero (solo se toca el DOM cuando cambia algo)
  const elKmh = $('[data-kmh]'), elLim = $('[data-limite]'), elPts = $('[data-puntos]'), elCam = $('[data-cam]'), elVeh = $('[data-veh]'), elVel = $('.mj-vel'), pista = $('[data-pista]');
  let ultKmh = -1, ultLim = -1, ultPts = -1, ultExceso = null, pistaFuera = false;
  function pintar(info) {
    pintarApie(info);
    if (info.kmh !== ultKmh) { ultKmh = info.kmh; elKmh.textContent = String(info.kmh); }
    if (info.limite !== ultLim) { ultLim = info.limite; elLim.textContent = String(info.limite); }
    if (info.puntos !== ultPts) { ultPts = info.puntos; elPts.textContent = String(info.puntos); }
    const exceso = info.kmh > info.limite + 3;
    if (exceso !== ultExceso) { ultExceso = exceso; elVel.dataset.exceso = exceso ? '1' : '0'; }
    if (!pistaFuera && (controles.usaVolante() || inclinar.usado())) { pistaFuera = true; pista.dataset.fuera = '1'; }
    if (carrera && info.carrera) pintarCarrera(info.carrera, info.avance);
    if (carrera) pintarNitroEspejo(info);
    if (btnObjeto) pintarObjeto(info);
    if (info.ultimoTruco && info.ultimoTruco.n !== ultTruco) festejarTruco(info.ultimoTruco);
    const clCarrera = (sala && sala.cliente) || (envivo && envivo.cliente);
    if (clCarrera && carrera && info.avance) clCarrera.fijarCarrera({ progreso: enEspera ? 0 : info.avance.s, termino: llego });
    if (capa) capa.cuadro();
    if (aventon) aventon.cuadro();
    if (caravana && jugando) caravana.cuadro();
    if (mandados && jugando) mandados.cuadro();
    if (minimapa) minimapa.cuadro(jugando);
    if (jugando && !lugarAnotado) anotarLugar();
    if (jugando && climaPendiente) { decirClima(); if (recorridoUI) recorridoUI.presentar(); }
    if (paradasUI && jugando) paradasUI.cuadro();
    if (buceoUI) buceoUI.cuadro(jugando);
    if (islaUI) islaUI.cuadro(jugando);
    if (mar) pintarReto(info.carrera);
    if ((viaje || ruta) && info.avance) {
      const p = Math.max(0, Math.min(1, info.avance.s / Math.max(1, info.avance.largo)));
      if (Math.abs(p - ultProg) > 0.002) { ultProg = p; elProg.style.transform = `scaleX(${p.toFixed(3)})`; }
      if (info.avance.kmFaltan !== ultFalta) { ultFalta = info.avance.kmFaltan; elFalta.textContent = kmTxt(ultFalta); }
    }
  }
  const elProg = $('[data-progreso]'), elFalta = $('[data-falta]');
  // ---------------------------------------------------------------- trucos de la moto: Granma los festeja (uno a la vez, en el aviso chico)
  let ultTruco = 0, ptsTrucos = 0;
  const NOMBRE_TRUCO = {
    mortal: ['¡Qué mortal, mijo!', 'What a flip!'],
    giro: ['¡Qué giro tan bonito!', 'What a nice spin!'],
    caballito: ['¡Ándale, qué caballito!', 'Nice wheelie!'],
  };
  function festejarTruco(tr) {
    const primero = ultTruco === 0 && tr.n > 1; // al volver a la vista no se repite un truco viejo
    ultTruco = tr.n;
    if (primero || !NOMBRE_TRUCO[tr.nombre]) return;
    ptsTrucos += Math.max(0, Math.round(Number(tr.puntos) || 0));
    const f = NOMBRE_TRUCO[tr.nombre];
    // al momento (un truco se festeja cuando cae, no después): tapa el aviso de ahorita; lo que Granma iba a decir espera su turno
    elAviso.textContent = `🤸 ${u(f[0], f[1])} +${Math.round(Number(tr.puntos) || 0)} · ${u(`Trucos: ${ptsTrucos}`, `Tricks: ${ptsTrucos}`)}`;
    elAviso.dataset.tipo = 'bien'; elAviso.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { elAviso.hidden = true; }, 2200);
  }
  let ultProg = -1, ultFalta = -1;
  // ---------------------------------------------------------------- carrera: nitro (tanque en su botón) y retrovisor
  const btnNitro = $('[data-pedal="nitro"]'), elNitro = $('[data-nitro-barra]'), elEspejo = $('[data-retrovisor]'), btnEspejo = $('[data-accion="retrovisor"]');
  let ultNitro = -1, ultEmpuja = null, ultListo = null, espejoVisible = null;
  function pintarNitroEspejo(info) {
    if (btnNitro) {
      const n = Math.round(Math.max(0, Math.min(1, Number(info.nitro) || 0)) * 40) / 40;
      if (n !== ultNitro) { ultNitro = n; elNitro.style.transform = `scaleX(${n})`; }
      const empuja = !!info.nitroActivo, listo = n >= 0.15;
      if (empuja !== ultEmpuja) { ultEmpuja = empuja; btnNitro.dataset.empuja = empuja ? '1' : '0'; }
      if (listo !== ultListo) { ultListo = listo; btnNitro.dataset.listo = listo ? '1' : '0'; }
    }
    // el retrovisor se ve durante la carrera (no mientras se elige pista ni al «solo ver» a otra persona) si la persona no lo apagó
    const ver = !!elEspejo && pref.retrovisor !== false && !enEspera && !info.siguiendo && !(envivo && envivo.vista === 'mira');
    if (ver !== espejoVisible) {
      espejoVisible = ver;
      elEspejo.hidden = !ver;
      escena.retrovisor(ver ? elEspejo : null);
    }
  }
  // ---------------------------------------------------------------- carreras de fiesta: el botón 🪅 muestra lo que trae la persona
  const btnObjeto = $('[data-pedal="objeto"]'), elObjeto = $('[data-objeto-emoji]');
  let ultObjeto;
  function pintarObjeto(info) {
    const k = info.objeto || null;
    if (k === ultObjeto) return;
    ultObjeto = k;
    const d = k && DATOS_OBJETO[k];
    elObjeto.textContent = d ? d.emoji : '🪅';
    btnObjeto.dataset.hay = d ? '1' : '0';
    btnObjeto.setAttribute('aria-label', d ? u(`Usar ${d.nombre.es}`, `Use ${d.nombre.en}`) : u('Premio: pasa debajo de una piñatita 🪅 y tócalo para usarlo', 'Prize: drive under a 🪅 piñata and tap it to use it'));
  }
  function ponerRetrovisor(si) {
    pref.retrovisor = !!si; guardar();
    if (btnEspejo) btnEspejo.setAttribute('aria-pressed', String(!!si));
    espejoVisible = null; // se vuelve a decidir en el siguiente cuadro
  }
  if (btnEspejo) btnEspejo.setAttribute('aria-pressed', String(pref.retrovisor !== false));
  // ---------------------------------------------------------------- carrera: lugar, vuelta, reloj y la cuenta 3·2·1·¡Ya!
  const elPos = $('[data-pos]'), elVuelta = $('[data-vuelta]'), elReloj = $('[data-reloj]'), elCuenta = $('[data-cuenta]');
  let ultPos = '', ultVuelta = null, ultReloj = '', ultCuenta, enEspera = true;
  function pintarCarrera(c, av) {
    if (enEspera) { carrera.arbitro.reiniciar(); return; } // la cuenta empieza al tocar «Empezar», no mientras se elige la pista
    const pos = c.posicion && c.total ? `${ordinal(c.posicion)}/${c.total}` : '—';
    if (pos !== ultPos) { ultPos = pos; elPos.textContent = pos; }
    const vu = carrera.arrancon ? '' : `${u('Vuelta', 'Lap')} ${c.vuelta || 1}/${c.vueltas || 1}`;
    if (vu !== ultVuelta) { ultVuelta = vu; elVuelta.textContent = vu; elVuelta.hidden = !vu; }
    const rel = fmtTiempo(c.tiempo || 0, carrera.arrancon);
    if (rel !== ultReloj) { ultReloj = rel; elReloj.textContent = rel; }
    if (av && elProg) {
      const p = Math.max(0, Math.min(1, av.s / Math.max(1, av.largo)));
      if (Math.abs(p - ultProg) > 0.002) { ultProg = p; elProg.style.transform = `scaleX(${p.toFixed(3)})`; }
    }
    const cu = c.cuenta;
    if (cu !== ultCuenta) {
      ultCuenta = cu;
      if (cu === null || cu === undefined) elCuenta.hidden = true;
      else {
        elCuenta.textContent = cu > 0 ? String(cu) : u('¡Ya!', 'Go!');
        elCuenta.dataset.verde = cu > 0 ? '0' : '1';
        elCuenta.hidden = false;
        // la cifra entra de nuevo con cada cambio (CSS, solo con movimiento permitido): se reinicia quitando y poniendo la clase
        elCuenta.classList.remove('mj-entra'); void elCuenta.offsetWidth; elCuenta.classList.add('mj-entra');
      }
    }
  }
  // ---------------------------------------------------------------- el mar: reto de las boyas (contra el reloj; el récord, solo en el teléfono)
  const elReto = $('[data-reto]'), elRetoBoya = $('[data-reto-boya]'), elRetoReloj = $('[data-reto-reloj]'), elRetoRec = $('[data-reto-record]');
  let ultRetoOn = false, ultRetoBoya = '', ultRetoReloj = '';
  function pintarReto(c) {
    const on = !!(c && c.enReto);
    if (on !== ultRetoOn) { ultRetoOn = on; elReto.hidden = !on; }
    if (!on) return;
    const hechas = c.puerta === 0 ? c.total : c.puerta, boya = `${u('Boya', 'Buoy')} ${hechas}/${c.total}`;
    if (boya !== ultRetoBoya) { ultRetoBoya = boya; elRetoBoya.textContent = boya; }
    const rel = fmtReto(c.tiempo || 0);
    if (rel !== ultRetoReloj) { ultRetoReloj = rel; elRetoReloj.textContent = rel; }
  }
  const claveReto = () => `mar:reto:${tipo}`;
  function pintarRecordReto() {
    if (!elRetoRec) return;
    const r = pref.records && typeof pref.records === 'object' ? pref.records[claveReto()] : null;
    elRetoRec.textContent = Number.isFinite(r) ? u(`Tu récord en ${NOMBRE[tipo]().toLowerCase()}: ${fmtReto(r)}.`, `Your record on the ${NOMBRE[tipo]().toLowerCase()}: ${fmtReto(r)}.`) : '';
  }
  /** Terminó el reto: se guarda el récord del vehículo (solo en el teléfono) y se dice si es nuevo. */
  function terminarReto(ev) {
    if (!Number.isFinite(ev.tiempo) || ev.tiempo <= 0) return null;
    const rec = pref.records && typeof pref.records === 'object' ? pref.records : {};
    const antes = Number.isFinite(rec[claveReto()]) ? rec[claveReto()] : null;
    const nuevo = antes === null || ev.tiempo < antes;
    if (nuevo) { rec[claveReto()] = Math.round(ev.tiempo * 10) / 10; pref.records = rec; guardar(); pintarRecordReto(); }
    return nuevo ? u('¡Nuevo récord!', 'New record!') : u(`Tu récord: ${fmtReto(antes)}.`, `Your record: ${fmtReto(antes)}.`);
  }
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
      if (ev && ev.tipo === 'adelanto' && ev.volver) escena.reiniciar(); // salida adelantada: todos a su lugar y la cuenta otra vez
      if (ev && ev.tipo === 'final' && carrera && !llego) { llego = true; resultado(ev); }
    }
    const e = [...eventos].reverse().find((x) => x && x.texto && x.tipo !== 'letrero' && x.tipo !== 'llegada' && x.tipo !== 'final');
    if (!e) return;
    const extra = e.tipo === 'reto' && mar ? terminarReto(e) : null;
    const emo = e.tipo === 'objeto' && DATOS_OBJETO[e.objeto] ? `${DATOS_OBJETO[e.objeto].emoji} ` : '';
    elAviso.textContent = `${emo}${e.tipo === 'reto' ? '🏁 ' : e.puntos > 0 ? '👍 ' : e.puntos < 0 ? '🙈 ' : ''}${u(e.texto.es, e.texto.en)}${e.puntos ? ` (${e.puntos > 0 ? '+' : ''}${e.puntos})` : ''}${extra ? ` ${extra}` : ''}`;
    elAviso.dataset.tipo = e.puntos < 0 || (e.tipo === 'objeto' && e.que === 'te-pego') ? 'mal' : 'bien';
    elAviso.hidden = false;
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { elAviso.hidden = true; }, e.tipo === 'reto' ? 5000 : 2600);
  }
  limpiezas.push(() => { clearTimeout(tAviso); clearTimeout(tLetrero); });
  // Granma habla por turnos en el aviso: si ya hay uno (un sello, un letrero), espera a que se quite
  const colaGranma = [];
  let tHablar = 0;
  /** Granma habla por turnos. `clave`: lo nuevo con la misma clave reemplaza lo que todavía no se alcanzó a decir (y la que empieza con «clave-»). La radio:
   *  con ⏭ seguido no se amontonan presentaciones de canciones que ya no suenan. */
  function hablar(texto, clave = '') {
    if (clave) for (let i = colaGranma.length - 1; i >= 0; i--) if (colaGranma[i].clave === clave || colaGranma[i].clave.startsWith(`${clave}-`)) colaGranma.splice(i, 1);
    colaGranma.push({ texto, clave }); if (!tHablar) turnoGranma();
  }
  function turnoGranma() {
    tHablar = 0;
    if (!colaGranma.length) return;
    if (!elAviso.hidden) { tHablar = setTimeout(turnoGranma, 1200); return; }
    const t = colaGranma.shift().texto, ms = Math.min(7000, 2600 + 30 * t.length);
    elAviso.textContent = t; elAviso.dataset.tipo = 'bien'; elAviso.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { elAviso.hidden = true; }, ms);
    tHablar = setTimeout(turnoGranma, ms + 300);
  }
  limpiezas.push(() => { clearTimeout(tHablar); colaGranma.length = 0; });

  // ---------------------------------------------------------------- el pasaporte de viaje (SPEC-manejo-pasaporte): manejar en un lugar lo sella
  const lugarPasaporte = carrera || viaje ? null : mar ? 'mar' : lugarMundo || 'ciudad';
  let lugarAnotado = false;
  function anotarLugar() {
    lugarAnotado = true;
    if (!lugarPasaporte || !anotar(pref, 'lugar', lugarPasaporte)) return;
    guardar();
    const l = LUGARES.find((x) => x.id === lugarPasaporte);
    elAviso.textContent = `📘 ${u(`¡Sello nuevo en tu pasaporte: ${l.nombre.es}!`, `New stamp in your passport: ${l.nombre.en}!`)}`;
    elAviso.dataset.tipo = 'bien'; elAviso.hidden = false;
    clearTimeout(tAviso); tAviso = setTimeout(() => { elAviso.hidden = true; }, 3200);
  }

  // ---------------------------------------------------------------- hora del día y clima (SPEC-manejo-hora-clima): solo se guardan en el teléfono
  // La hora «Como afuera» lee el reloj del teléfono; el clima no se consulta en internet: lo elige la persona. Granma comenta al empezar.
  let horaElegida = horaOk(pref.hora), climaElegido = climaOk(pref.clima), climaPendiente = false;
  function ponerTiempo() {
    const h = horaDe(horaElegida);
    escena.fijarTiempo({ hora: h, clima: climaElegido });
    mj.querySelectorAll('[data-hora]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.hora === horaElegida)));
    mj.querySelectorAll('[data-clima]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.clima === climaElegido)));
    const f = fraseClima(h, climaElegido, mar ? 'mar' : ''), el = $('[data-clima-frase]');
    if (el) { el.hidden = !f; el.textContent = f ? `👵 ${u(f.es, f.en)}` : ''; }
  }
  /** Cambia quién maneja al momento (la figura y cómo le dice Granma); se guarda solo en este teléfono. */
  function ponerFigura(q) {
    figura = elegirFigura(q);
    fijarTratoJuego(tratoDeFigura(figura));
    escena.cambiarFigura(figura);
    figuraEnSala(figura); // en línea: los demás me dibujan con la figura nueva cuando camino
    mj.querySelectorAll('[data-figura]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.figura === figura)));
  }
  function decirClima() {
    climaPendiente = false;
    const f = fraseClima(horaDe(horaElegida), climaElegido, mar ? 'mar' : '');
    if (!f) return;
    hablar(`👵 ${u(f.es, f.en)}`); // si está el sello del pasaporte, Granma habla después
  }
  ponerTiempo();

  // ---------------------------------------------------------------- llegada: se guarda el lugar (solo el avance del juego) y se ofrece seguir
  function llegar() {
    if (ruta) { // las carreteras del catálogo terminan en un lugar para pasear (la de montaña, en el pueblo mágico)
      jugando = false; controles.soltar();
      const tx = ruta.textos;
      $('[data-llegada-t]').textContent = u(tx.llegada.es, tx.llegada.en);
      $('[data-llegada-p]').textContent = u(`${tx.cruce.es} Puntos de buen conductor: ${escena.puntos()}.`, `${tx.cruce.en} Good driver points: ${escena.puntos()}.`);
      const pasear = $('[data-pasear]');
      pasear.setAttribute('href', ruta.pasear); pasear.textContent = u(tx.boton.es, tx.boton.en);
      const seguir = $('[data-accion="seguir"]'); if (seguir) seguir.hidden = true;
      // el recorrido guiado (SPEC-manejo-recorrido): seguir al siguiente lugar, o qué parada faltó
      const rec = recorridoUI && recorridoUI.enLlegada(), otra = $('[data-rec-otra]');
      if (otra) otra.hidden = !(rec && !rec.listo);
      if (rec) {
        $('[data-llegada-p]').textContent += ` 🧭 ${rec.texto}`;
        if (rec.listo) { pasear.setAttribute('href', rec.href); pasear.textContent = rec.boton; }
      }
      $('[data-llegada]').hidden = false;
      pasear.focus({ preventScroll: true });
      return;
    }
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

  // ---------------------------------------------------------------- resultado de la carrera: lugar, tiempos y récord (solo en el teléfono)
  function resultado(ev) {
    jugando = false; controles.soltar();
    if (envivo) { resultadoVivo(ev); return; }
    if (sala) { resultadoSala(ev); return; }
    const clave = `${carrera.id}:${carrera.veh}`;
    const rec = pref.records && typeof pref.records === 'object' ? pref.records : {};
    const antes = Number.isFinite(rec[clave]) ? rec[clave] : null;
    const nuevo = Number.isFinite(ev.tiempo) && ev.tiempo > 0 && (antes === null || ev.tiempo < antes);
    if (nuevo) { rec[clave] = Math.round(ev.tiempo * 100) / 100; pref.records = rec; guardar(); }
    const medalla = ['🥇', '🥈', '🥉'][ev.posicion - 1] || '🏁';
    $('[data-llegada-t]').textContent = `${medalla} ${ev.texto ? u(ev.texto.es, ev.texto.en) : ''}`;
    const lineas = [
      u(`Lugar: ${ordinal(ev.posicion)} de ${ev.total}.`, `Place: ${ordinal(ev.posicion)} of ${ev.total}.`),
      u(`Tiempo: ${fmtTiempo(ev.tiempo, carrera.arrancon)}.`, `Time: ${fmtTiempo(ev.tiempo, carrera.arrancon)}.`),
    ];
    if (carrera.arrancon) {
      if (Number.isFinite(ev.reaccion)) lineas.push(u(`Reacción: ${ev.reaccion.toFixed(2).replace('.', ',')} s.`, `Reaction: ${ev.reaccion.toFixed(2)} s.`));
      if (Number.isFinite(ev.velocidad)) lineas.push(u(`Velocidad en la meta: ${Math.round(ev.velocidad)} km/h.`, `Speed at the finish: ${Math.round(ev.velocidad)} km/h.`));
    } else if (Number.isFinite(ev.mejorVuelta)) lineas.push(u(`Mejor vuelta: ${fmtTiempo(ev.mejorVuelta)}.`, `Best lap: ${fmtTiempo(ev.mejorVuelta)}.`));
    lineas.push(nuevo ? u('¡Nuevo récord!', 'New record!') : antes !== null ? u(`Tu récord: ${fmtTiempo(antes, carrera.arrancon)}.`, `Your record: ${fmtTiempo(antes, carrera.arrancon)}.`) : '');
    $('[data-llegada-p]').textContent = lineas.filter(Boolean).join(' ');
    $('[data-llegada]').hidden = false;
    // El recorrido guiado también tiene un «otra» (oculto en las carreras): el foco va al visible.
    const otra = $('[data-llegada] .mj-acciones:not([hidden]) [data-accion="otra"]:not([hidden])') || $('[data-accion="otra"]');
    otra?.focus({ preventScroll: true });
  }

  function cambiarCamara() {
    const m = escena.cambiarCamara();
    elCam.textContent = m === 'primera' ? '1.ª' : '3.ª';
    pref.camara = m; guardar();
  }
  function ponerVehiculo(t) {
    // en carrera los rivales son del mismo tipo: cambiar de vehículo arma otra carrera
    if (carrera && !sala && !envivo && t !== carrera.veh) {
      if (!FLOTA.includes(t)) return;
      if (agua) pref.vehiculoMar = t; else pref.vehiculo = t;
      guardar(); location.hash = rutaCarrera(carrera.id, t, carrera.niv); return;
    }
    if (!FLOTA.includes(t)) return;
    tipo = escena.cambiarVehiculo(t);
    elVeh.textContent = ICONO[otroDe(tipo)]; // el botón muestra al que se cambia
    pintarDerrape();
    mj.querySelectorAll('[data-elige]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.elige === tipo)));
    if (agua) pref.vehiculoMar = tipo; else pref.vehiculo = tipo;
    guardar();
    const cl = (sala && sala.cliente) || (vivo && vivo.cliente) || (envivo && envivo.cliente);
    if (cl) cl.cambiarVeh(tipo);
    if (mar) pintarRecordReto();
  }
  const otroDe = (t) => FLOTA[(FLOTA.indexOf(t) + 1) % FLOTA.length];
  ponerVehiculo(tipo);
  if (pref.camara === 'primera') cambiarCamara();

  mj.addEventListener('submit', (ev) => { if (ev.target.closest('[data-apodo-form]')) { ev.preventDefault(); guardarApodoVivo(); } });
  mj.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.apie) {
      if (b.dataset.apie === 'trotar') { const si = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(si)); escena.fijarTrote(si); } else accionApie();
      return;
    }
    if (b.dataset.elige) { ponerVehiculo(b.dataset.elige); return; }
    if (b.dataset.figura) { ponerFigura(b.dataset.figura); return; }
    if (b.dataset.hora) { horaElegida = horaOk(b.dataset.hora); pref.hora = horaElegida; guardar(); ponerTiempo(); return; }
    if (b.dataset.clima) { climaElegido = climaOk(b.dataset.clima); pref.clima = climaElegido; guardar(); ponerTiempo(); return; }
    if (b.dataset.modo) { ponerModo(b.dataset.modo); return; }
    if (b.dataset.destino) { irA(b.dataset.destino); return; }
    if (b.dataset.pistaid) { irPista(b.dataset.pistaid); return; }
    if (b.dataset.mundo) { irMundo(b.dataset.mundo); return; }
    if (b.dataset.nivel) { ponerNivel(b.dataset.nivel); return; }
    const a = b.dataset.accion;
    if (a === 'camara') cambiarCamara();
    else if (a === 'vehiculo') ponerVehiculo(otroDe(tipo));
    else if (a === 'retrovisor') ponerRetrovisor(pref.retrovisor === false);
    else if (a === 'vivo-cambiar') ponerVivo(pref.enVivo === false);
    else if (a === 'vivo-apodo') otroApodo();
    else if (a === 'apodo-editar') editarApodo();
    else if (a === 'inclinar-cambiar') ponerInclinar(pref.inclinar === false);
    else if (a === 'reiniciar') { if (!((sala || envivo) && carrera && !enEspera) && !(envivo && envivo.vista === 'mira')) escena.reiniciar(); }
    else if (a === 'vivo-correr') entrarVivo('corre');
    else if (a === 'vivo-ver') entrarVivo('ve');
    else if (a === 'vivo-seguir') { $('[data-llegada]').hidden = true; llego = false; aplicarVivo(true); } // en una carrera en línea no se reinicia a media carrera
    else if (a === 'sala-crear') { prepararInclinar(); salaCrear(); }
    else if (a === 'sala-entrar') { prepararInclinar(); salaEntrar(); }
    else if (a === 'sala-otra') { if (sala && sala.cliente) sala.cliente.empezar(); }
    else if (a === 'empezar') empezar();
    else if (a === 'recorridos') { if (recorridoUI) recorridoUI.abrirLista(); }
    else if (a === 'otra') { $('[data-llegada]').hidden = true; llego = false; escena.reiniciar(); jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true }); }
    else if (a === 'pistas') { $('[data-llegada]').hidden = true; llego = false; enEspera = true; escena.reiniciar(); ponerModo('carreras'); $('[data-inicio]').hidden = false; horizontal.activar(false); }
    else if (a === 'seguir') { $('[data-llegada]').hidden = true; ponerOrigen(viaje ? viaje.d.id : null); ponerModo('carretera'); $('[data-inicio]').hidden = false; horizontal.activar(false); }
  });

  // ---------------------------------------------------------------- tablero «Carreras en vivo» (cada 15 s mientras se ve; solo números)
  let tTablero = 0, pidiendoTablero = false;
  function tablero(si) {
    clearInterval(tTablero); tTablero = 0;
    if (!si || !$('[data-envivo-lista]')) return;
    pintarTablero(); tTablero = setInterval(pintarTablero, 15000);
  }
  async function pintarTablero() {
    if (pidiendoTablero || $('[data-inicio]').hidden || document.hidden) return;
    pidiendoTablero = true;
    const r = await pedirCarreras();
    pidiendoTablero = false;
    if (!mj.isConnected) return;
    const nota = $('[data-envivo-nota]'); if (nota) nota.hidden = r.ok;
    if (!r.ok) return;
    for (const d of r.pistas) {
      const p = PISTAS.find((q) => q.id === d.id), el = mj.querySelector(`[data-tablero="${d.id}"] [data-cuenta-vivo]`);
      if (p && el) el.innerHTML = cuentaTablero(p, d);
    }
  }
  limpiezas.push(() => clearInterval(tTablero));
  // ---------------------------------------------------------------- elegir ciudad o carretera, de dónde sale y a dónde va
  let modo = sala ? 'amigos' : modoDelMundo;
  const selOrigen = $('[data-origen]');
  function ponerModo(m) {
    // el mar es otro mundo (y otros vehículos): al elegirlo, o al volver de él a la ciudad, se arma de una vez
    if (m === 'mar' && !mar) { location.hash = '#/manejar/mar'; return; }
    if (m === 'ciudad' && mar) { location.hash = '#/manejar'; return; }
    modo = m === 'carreras' || m === 'amigos' || m === 'mar' || (m === 'vivo' && envivo) ? m : m === 'carretera' && lugares.length ? 'carretera' : 'ciudad';
    mj.querySelectorAll('[data-modo]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === modo)));
    mj.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== modo; });
    // el vehículo y «jugar con otras personas» son de este mundo: se esconden mientras se elige otro
    const aqui = modo === modoDelMundo || modo === 'amigos';
    const elElige = $('.mj-elige'), elFila = $('[data-vivo-fila]');
    if (elElige) elElige.hidden = !aqui && !!mar;
    if (elFila) elFila.hidden = modo !== modoDelMundo;
    // «Empezar» solo sirve donde ya está armado el mundo: en carretera sin viaje se elige primero a dónde
    $('[data-accion="empezar"]').hidden = (modo === 'carretera' && !viaje) || (modo === 'carreras' && !carrera) || modo === 'amigos' || !!envivo;
    if (modo === 'carreras') pintarPistas();
    tablero(modo === 'carreras');
  }
  // ---------------------------------------------------------------- elegir pista y nivel de los rivales
  let nivelElegido = carrera ? carrera.niv : NIVELES[pref.nivel] ? pref.nivel : 'normal';
  /** El vehículo con que se corre cada pista: el de ahora si sirve ahí; si no, el último que se usó en el agua o en tierra. */
  function vehPara(p) {
    if (p.agua) return FLOTA_AGUA.includes(tipo) ? tipo : vehDeAgua(pref.vehiculoMar);
    return tipo === 'moto' || tipo === 'deportivo' ? tipo : pref.vehiculo === 'moto' ? 'moto' : 'deportivo';
  }
  function pintarPistas() {
    const rec = pref.records && typeof pref.records === 'object' ? pref.records : {};
    $('[data-pistas]').innerHTML = PISTAS.map((p) => {
      const veh = vehPara(p), r = rec[`${p.id}:${veh}`], actual = carrera && carrera.id === p.id;
      const clase = p.clase === 'arrancon' ? u('Arrancón', 'Drag race') : p.agua ? u('Regata', 'Regatta') : u('Circuito', 'Circuit');
      const sub = Number.isFinite(r) ? `${u('Récord', 'Record')} ${fmtTiempo(r, p.clase === 'arrancon')}` : p.objetos ? u('🪅 Con piñatitas de premio', '🪅 With prize piñatas') : clase;
      return `<button type="button" class="mj-opcion mj-destino" role="radio" data-pistaid="${esc(p.id)}" aria-checked="${!!actual}"><b>${esc(u(p.nombre.es, p.nombre.en))}</b><span>${sub}</span></button>`;
    }).join('');
  }
  function ponerNivel(k) {
    if (!NIVELES[k]) return;
    nivelElegido = k; pref.nivel = k; guardar();
    mj.querySelectorAll('[data-nivel]').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.nivel === k)));
    if (carrera && carrera.niv !== k) location.hash = rutaCarrera(carrera.id, carrera.veh, k);
  }
  /** Pasear en otro lugar (la ciudad o uno de MUNDOS); si ya es este, a manejar. */
  function irMundo(id) {
    if (!MUNDOS.some((m) => m.id === id)) return;
    if ((lugarMundo || (viaje || carrera || mar || paseo ? null : 'ciudad')) === id) { empezar(); return; }
    location.hash = rutaMundo(id);
  }
  function irPista(id) {
    if (carrera && carrera.id === id && !envivo) { empezar(); return; }
    const p = PISTAS.find((q) => q.id === id);
    if (p) location.hash = rutaCarrera(id, vehPara(p), nivelElegido);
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
    if (modo === 'amigos' || sala || envivo) return;
    tablero(false);
    if (modo === 'carretera' && !viaje) return;
    if (modo === 'carreras' && !carrera) return;
    if (modo === 'ciudad' && (viaje || carrera || mar)) { location.hash = '#/manejar'; return; }
    if (modo === 'mar' && !mar) { location.hash = '#/manejar/mar'; return; }
    if (modo === 'carretera' && (carrera || mar)) return;
    if (carrera) { llego = false; enEspera = false; escena.reiniciar(); } // todos a la parrilla y la cuenta empieza ahora
    ponerTiempo(); climaPendiente = true; // «Como afuera» se vuelve a leer al empezar (por si pasó la hora con el panel abierto)
    $('[data-inicio]').hidden = true; jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true });
    horizontal.activar(true); // dentro del toque, para que el teléfono deje fijar la orientación
    prepararInclinar();       // también dentro del toque: el iPhone solo deja pedir el permiso del sensor así
    conectarVivo();
  }
  // ---------------------------------------------------------------- manejar moviendo el celular (viene activado en teléfonos; se apaga con su interruptor)
  let inclinarNegado = false;
  function pintarInclinar() {
    const fila = $('[data-inclinar-fila]');
    if (!fila) return;
    const hay = inclinar.disponible(), si = hay && pref.inclinar !== false;
    fila.hidden = !hay;
    $('[data-accion="inclinar-cambiar"]').setAttribute('aria-checked', String(si));
    $('[data-inclinar-nota]').textContent = inclinarNegado
      ? u('Tu teléfono no dio permiso para leer el movimiento. Puedes girar con el dedo.', 'Your phone didn’t allow reading motion. You can steer with your finger.')
      : si ? u('Inclina el celular a los lados, como un volante. También puedes girar con el dedo.', 'Tilt your phone to the sides, like a steering wheel. You can also steer with your finger.')
        : u('Girarás deslizando el dedo.', 'You’ll steer by sliding your finger.');
    if (!pistaFuera) pista.textContent = si && !inclinarNegado ? u('Inclina el celular para girar', 'Tilt your phone to steer') : u('Desliza aquí para girar', 'Slide here to steer');
  }
  /** Se llama dentro de un toque. Si no hay sensor o no dan permiso, se sigue girando con el dedo, sin avisos que estorben. */
  function prepararInclinar() {
    if (!inclinar.disponible() || pref.inclinar === false) { inclinar.activar(false); return; }
    inclinar.pedir().then((r) => {
      if (!mj.isConnected) return;
      inclinarNegado = r === 'no';
      if (inclinarNegado) { pref.inclinar = false; guardar(); }
      inclinar.activar(r === 'si' && pref.inclinar !== false);
      pintarInclinar();
    });
  }
  function ponerInclinar(si) {
    pref.inclinar = !!si; guardar();
    inclinarNegado = false;
    if (si) prepararInclinar(); else inclinar.activar(false);
    pintarInclinar();
  }
  // ---------------------------------------------------------------- en vivo abierto: entra sola a la sala del lugar; si no se puede, se juega a solas
  function pintarVivo() {
    const si = pref.enVivo !== false, b = $('[data-accion="vivo-cambiar"]');
    if (!b) return;
    b.setAttribute('aria-checked', String(si));
    $('[data-vivo-si]').hidden = !si; $('[data-vivo-no]').hidden = si;
    pintarApodo();
  }
  function pintarApodo(usado) {
    for (const e of mj.querySelectorAll('[data-vivo-apodo]')) e.textContent = usado || pref.apodoVivo;
    const i = $('[data-apodo-vivo]'); if (i && i !== document.activeElement) i.value = pref.apodoVivo;
  }
  function ponerVivo(si) {
    pref.enVivo = !!si; guardar();
    pintarVivo();
    if (!si) desconectarVivo(); else if (jugando) conectarVivo();
  }
  /** Cambia el apodo con el que te ven en las salas abiertas; si ya estabas dentro de una, sales y vuelves a entrar con el nuevo (la sala no renombra). */
  function ponerApodoVivo(ap) {
    const cambio = ap !== pref.apodoVivo;
    pref.apodoVivo = ap; guardar(); pintarApodo();
    if (cambio && vivo && vivo.cliente) { desconectarVivo(); if (jugando) conectarVivo(); }
  }
  function otroApodo() { ponerApodoVivo(apodoAuto()); const av = $('[data-apodo-aviso]'); if (av) av.hidden = true; }
  function editarApodo() {
    const f = $('[data-apodo-form]'), b = $('[data-accion="apodo-editar"]'); if (!f || !b) return;
    f.hidden = !f.hidden; b.setAttribute('aria-expanded', String(!f.hidden));
    if (!f.hidden) { const i = $('[data-apodo-vivo]'); i.value = pref.apodoVivo; i.focus({ preventScroll: true }); i.select(); }
  }
  function guardarApodoVivo() {
    const i = $('[data-apodo-vivo]'), av = $('[data-apodo-aviso]'); if (!i) return;
    const ap = apodoValido(i.value);
    if (!ap) { av.textContent = textoError('apodo'); av.hidden = false; i.focus(); return; }
    av.hidden = true; ponerApodoVivo(ap);
    $('[data-apodo-form]').hidden = true; $('[data-accion="apodo-editar"]').setAttribute('aria-expanded', 'false');
  }
  /** Al entrar a una sala: si el apodo era al azar y se cambió por otro (porque ya lo traía alguien), se queda el nuevo; el que escribió la persona se conserva y solo se muestra el que lleva hoy («Chayo 2»). */
  function apodoUsado(r) {
    if (!r || !r.apodo || r.apodo === pref.apodoVivo) return;
    if (RE_APODO_AUTO.test(pref.apodoVivo)) { pref.apodoVivo = r.apodo; guardar(); pintarApodo(); } else pintarApodo(r.apodo);
  }
  function desconectarVivo() {
    if (!vivo || !vivo.cliente) return;
    const c = vivo.cliente;
    vivo.cliente = null; vivo.puente.conectar(null);
    quitarAventon();
    if (capa) { capa.destruir(); capa = null; }
    try { c.cerrar(); } catch { /* ya */ }
  }
  async function conectarVivo() {
    if (!vivo || vivo.cliente || vivo.pidiendo || pref.enVivo === false) return;
    vivo.pidiendo = true;
    let r = null;
    try { r = await entrarPublica({ lugar: vivo.lugar, apodo: pref.apodoVivo, veh: tipo }); } catch { r = null; }
    vivo.pidiendo = false;
    if (!r || !r.ok) return; // sin señal, sin lugar o con el servicio apagado: se juega a solas, sin avisos
    if (!mj.isConnected || pref.enVivo === false) { try { r.cliente.cerrar(); } catch { /* ya */ } return; }
    vivo.cliente = r.cliente; vivo.puente.conectar(r.cliente);
    apodoUsado(r);
    r.cliente.cambiarVeh(tipo); // por si cambió de vehículo mientras entraba
    capa = montarCapaAmigos({ mj, escena, cliente: r.cliente, codigo: '', lugar: vivo.lugar, carrera: false, publica: true, alApagar: () => ponerVivo(false) });
    ponerAventon(r.cliente);
    ponerVoz(r.cliente, true);
    ponerCaravana(r.cliente);
  }
  limpiezas.push(() => { if (vivo) { vivo.pidiendo = false; desconectarVivo(); } });
  pintarVivo();
  if (selOrigen) selOrigen.addEventListener('change', () => ponerOrigen(selOrigen.value));
  ponerOrigen(viaje ? viaje.o.id : null);
  ponerModo(modo);
  pintarInclinar();
  // al cambiar de pestaña se sueltan los pedales (si no, al volver seguiría acelerando)
  const alOcultar = () => { if (document.hidden) controles.soltar(); };
  document.addEventListener('visibilitychange', alOcultar);
  limpiezas.push(() => document.removeEventListener('visibilitychange', alOcultar));
  // ---------------------------------------------------------------- con amigos: crear, entrar, jugar y correr a la misma hora
  let capa = null, tSalida = 0, aventon = null, paradasUI = null, voz = null, caravana = null, mandados = null, recorridoUI = null, minimapa = null, buceoUI = null, islaUI = null;
  // recorridos guiados de Granma (SPEC-manejo-recorrido): fuera de las carreras y de las salas con amigos; el avance vive en el teléfono
  const lugarRec = carrera || sala ? null : mar ? 'mar' : viaje || paseo ? null : lugarMundo || 'ciudad';
  if (lugarRec) {
    recorridoUI = montarRecorrido({ mj, lugar: lugarRec, hablar, jugando: () => jugando, alAbrir: (si) => { enRecorrido = !!si; if (si) controles.soltar(); } });
    limpiezas.push(() => { if (recorridoUI) { recorridoUI.destruir(); recorridoUI = null; } enRecorrido = false; });
  }
  // la Radio de Granma (SPEC-manejo-radio): en todo menos las carreras; se calla durante una llamada de voz
  if (!carrera) {
    let ganados = [];
    try { ganados = lugaresGanados(estado()); } catch { ganados = []; }
    const radio = montarRadio({ mj, hablar, ganados, callado: () => !!(voz && voz.estado() === 'llamada') });
    mj.__radio = radio;
    limpiezas.push(() => { radio.destruir(); delete mj.__radio; });
  }
  // paradas para comer y turistear (SPEC-manejo-paradas): en los lugares que las tienen, nunca en una carrera ni en el mar
  if (!carrera && !mar && Array.isArray(mundo.datos.paradas) && mundo.datos.paradas.length) {
    paradasUI = montarParadas({ mj, escena, paradas: mundo.datos.paradas, cliente: () => (vivo && vivo.cliente) || (sala && sala.cliente) || null, montado: () => montado,
      cede: (p) => !!(mandados && mandados.cede(p)), extra: (p) => (recorridoUI ? recorridoUI.extra(p) : null),
      alAbrir: (si) => { enParada = !!si; if (si) controles.soltar(); else if (recorridoUI) recorridoUI.alCerrarParada(); }, girada: () => horizontal.girada() });
    limpiezas.push(() => { if (paradasUI) { paradasUI.destruir(); paradasUI = null; } enParada = false; });
    // mandados de Granma (SPEC-manejo-mandados): llevar un encargo a una parada del lugar
    mandados = montarMandados({ mj, escena, paradas: mundo.datos.paradas, cliente: () => (vivo && vivo.cliente) || (sala && sala.cliente) || null, montado: () => montado,
      alAbrir: (si) => { enMandado = !!si; if (si) controles.soltar(); } });
    limpiezas.push(() => { if (mandados) { mandados.destruir(); mandados = null; } enMandado = false; });
  }
  // tesoros del mar (SPEC-manejo-buceo): con la lancha casi parada junto a una boya de buceo sale «🤿 Bucear»; nunca en una carrera
  if (mar && !carrera && Array.isArray(mundo.datos.buceo) && mundo.datos.buceo.length) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mj-btn mj-primario mj-pa-entrar mj-buc-entrar'; btn.hidden = true; btn.dataset.bucear = '';
    btn.textContent = `🤿 ${u('Bucear por tesoros', 'Dive for treasure')}`;
    mj.appendChild(btn);
    const juego = montarBuceo({ mj, girada: () => horizontal.girada(), alCerrar: () => { enBuceo = false; return btn.hidden ? null : btn; } });
    mj.__buceo = juego; // solo lectura, para las pruebas en navegador
    const abrir = () => { if (btn.hidden || enBuceo) return; enBuceo = true; controles.soltar(); btn.hidden = true; juego.abrir(btn); };
    btn.addEventListener('click', abrir);
    buceoUI = {
      cuadro(jug) {
        const e = escena.estado(), p = jug && !enBuceo && !enIsla && !montado && !enRecorrido && e ? puntoParaBucear(mundo.datos.buceo, e.x, e.z, e.v) : null;
        if (btn.hidden !== !p) btn.hidden = !p;
      },
    };
    limpiezas.push(() => { btn.removeEventListener('click', abrir); juego.destruir(); btn.remove(); delete mj.__buceo; buceoUI = null; enBuceo = false; });
  }
  // la cosecha en la isla (SPEC-manejo-isla): con la lancha casi parada en el muellecito de una isla sale «🏝️ Bajar a la isla»; nunca en una carrera
  if (mar && !carrera && Array.isArray(mundo.datos.desembarco) && mundo.datos.desembarco.length) {
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'mj-btn mj-primario mj-pa-entrar mj-isl-entrar'; btn.hidden = true; btn.dataset.isla = '';
    btn.textContent = `🏝️ ${u('Bajar a la isla', 'Go ashore')}`;
    mj.appendChild(btn);
    // la cocina de Granma (SPEC-manejo-aguachile y SPEC-manejo-zarandeado): se abre desde la isla cuando lo de la despensa alcanza para alguna receta; mientras, se sigue fuera del volante
    const cocina = montarCocina({ mj, alCerrar: () => { enIsla = false; return btn.hidden ? null : btn; } });
    const juego = montarIsla({ mj, girada: () => horizontal.girada(), alCerrar: () => { enIsla = false; return btn.hidden ? null : btn; }, alCocinar: (v) => cocina.abrir(v) });
    mj.__isla = juego; // solo lectura, para las pruebas en navegador
    mj.__cocina = cocina;
    let aqui = null;
    const abrir = () => { if (btn.hidden || enIsla || enBuceo) return; enIsla = true; controles.soltar(); btn.hidden = true; juego.abrir(btn, aqui && aqui.nombre); };
    btn.addEventListener('click', abrir);
    islaUI = {
      cuadro(jug) {
        const e = escena.estado();
        aqui = jug && !enIsla && !enBuceo && !montado && !enRecorrido && e ? puntoParaDesembarcar(mundo.datos.desembarco, e.x, e.z, e.v) : null;
        if (btn.hidden !== !aqui) btn.hidden = !aqui;
      },
    };
    limpiezas.push(() => { btn.removeEventListener('click', abrir); juego.destruir(); cocina.destruir(); btn.remove(); delete mj.__isla; delete mj.__cocina; islaUI = null; enIsla = false; });
  }
  // el minimapa (SPEC-manejo-minimapa): arriba a la izquierda, en todos los lugares; marca a dónde vas con un mandado, la caravana o el recorrido
  const COLOR_VEH = { deportivo: '#C8102E', moto: '#1D5FBF', lancha: '#E0842A', motoagua: '#D7263D' };
  minimapa = montarMinimapa({ mj, escena, datos: mundo.datos, reducir: reducirMovimiento(), color: COLOR_VEH[tipo] || COLOR_VEH.deportivo,
    destinos() {
      const out = [], ps = Array.isArray(mundo.datos.paradas) ? mundo.datos.paradas : [], ls = Array.isArray(mundo.datos.lugares) ? mundo.datos.lugares : [];
      const tz = mundo.tipo === 'carretera' && mundo.datos.trazo;   // en la carretera, la meta (el final del camino)
      if (tz && tz.length >= 2) out.push({ x: tz[tz.length - 2], z: tz[tz.length - 1], color: '#3A3A3A', emoji: '🏁' });
      const idM = mandados ? mandados.destino() : null, pm = idM && ps.find((q) => q.id === idM);
      if (pm) out.push({ x: pm.x, z: pm.z, color: '#B5502F', emoji: '📦' });
      const dc = caravana && caravana.destino ? caravana.destino() : null;
      if (dc) out.push({ x: dc.x, z: dc.z, color: '#256F69', emoji: '🚩' });
      if (Array.isArray(mundo.datos.buceo) && !carrera) for (const p of mundo.datos.buceo) out.push({ x: p.x, z: p.z, color: '#C8372D', emoji: '🤿' }); // las boyas de buceo
      if (Array.isArray(mundo.datos.desembarco) && !carrera) for (const p of mundo.datos.desembarco) out.push({ x: p.x, z: p.z, color: '#2F8F5B', emoji: '🏝️' }); // los muellecitos de las islas
      if (recorridoUI && recorridoUI.pendientes) for (const t of recorridoUI.pendientes()) {
        const p = ps.find((q) => q.tipo === t) || ls.find((q) => q.id === t);
        if (p) out.push({ x: p.x, z: p.z, color: '#2F6B5F', emoji: '🧭' });
      }
      return out;
    },
    rivales: carrera && mundo.trafico && typeof mundo.trafico.estados === 'function' ? () => mundo.trafico.estados() : undefined });
  limpiezas.push(() => { if (minimapa) { minimapa.destruir(); minimapa = null; } });
  // aventón (SPEC-manejo-aventon): en las salas con amigos y en las abiertas, nunca en una carrera
  function ponerAventon(cliente) {
    quitarAventon();
    if (carrera || !cliente) return;
    aventon = montarAventon({ mj, escena, cliente, ocupada: () => escena.faseAPie() !== 'vehiculo', burbuja: (t) => { if (capa) capa.burbuja(t); }, alMontar: (si) => { montado = !!si; if (si) controles.soltar(); } });
  }
  function quitarAventon() { if (aventon) { aventon.destruir(); aventon = null; } montado = false; quitarVoz(); quitarCaravana(); }
  limpiezas.push(quitarAventon);
  // voz en vivo (SPEC-manejo-voz): siempre con solicitud; en las abiertas solo para mayores de 18 que la encienden
  function ponerVoz(cliente, publica) {
    quitarVoz();
    if (!cliente || !capa) return;
    voz = montarVoz({ mj, cliente, capa, publica, burbuja: (t) => { if (capa) capa.burbuja(t); } });
  }
  function quitarVoz() { if (voz) { voz.destruir(); voz = null; } }
  // caravana (SPEC-manejo-caravana): donde hay paradas a dónde ir, nunca en una carrera ni en el mar
  function ponerCaravana(cliente) {
    quitarCaravana();
    if (carrera || mar || !cliente || !capa || !Array.isArray(mundo.datos.paradas) || !mundo.datos.paradas.length) return;
    caravana = montarCaravana({ mj, escena, paradas: mundo.datos.paradas, cliente, capa, burbuja: (t) => { if (capa) capa.burbuja(t); }, marca: () => (mandados ? mandados.destino() : null),
      alAbrir: (si) => { enCaravana = !!si; if (si) controles.soltar(); } });
  }
  function quitarCaravana() { if (caravana) { caravana.destruir(); caravana = null; } enCaravana = false; }
  const elSalaAviso = $('[data-sala-aviso]');
  function avisoSala(txt) { if (!elSalaAviso) return; elSalaAviso.textContent = txt || ''; elSalaAviso.hidden = !txt; }
  function leerApodo() {
    const ap = String($('[data-apodo]')?.value || '').trim().replace(/\s+/g, ' ');
    if (!ap || ap.length > 16) { avisoSala(textoError('apodo')); $('[data-apodo]')?.focus(); return null; }
    pref.apodo = ap; guardar(); // el apodo se recuerda solo en este teléfono
    return ap;
  }
  let ocupado = false;
  async function salaEntrar(codigoDado) {
    if (ocupado) return;
    const apodo = leerApodo(); if (!apodo) return;
    const codigo = normCodigo(codigoDado || $('[data-codigo]')?.value);
    if (!codigo) { avisoSala(textoError('codigo')); $('[data-codigo]')?.focus(); return; }
    ocupado = true; avisoSala(u('Entrando…', 'Joining…'));
    const r = await entrarSala({ codigo, apodo, veh: tipo });
    ocupado = false;
    if (!mj.isConnected) return;
    if (!r.ok) { avisoSala(textoError(r.error)); return; }
    avisoSala('');
    if (sala && sala.codigo === codigo && sala.lugar === r.bienvenida.lugar) unirse(r.cliente, r.bienvenida);
    else location.hash = rutaSala(codigo, r.bienvenida.lugar); // la conexión sigue viva y la vista nueva la toma
  }
  async function salaCrear() {
    if (ocupado) return;
    if (!leerApodo()) return;
    const lugarSel = $('[data-sala-lugar]')?.value || 'ciudad';
    ocupado = true; avisoSala(u('Creando la sala…', 'Creating the room…'));
    const r = await crearSala(lugarSel);
    ocupado = false;
    if (!mj.isConnected) return;
    if (!r.ok) { avisoSala(textoError(r.error)); return; }
    await salaEntrar(r.codigo);
  }
  function unirse(cliente, b) {
    if (!sala || sala.cliente) return;
    sala.cliente = cliente; sala.puente.conectar(cliente);
    if (carrera) { sala.salida = salidaDe(carrera.datos, b.yo); escena.fijarSalida(sala.salida); escena.reiniciar(); }
    capa = montarCapaAmigos({ mj, escena, cliente, codigo: sala.codigo, lugar: sala.lugar, carrera: !!carrera });
    ponerAventon(cliente);
    ponerVoz(cliente, false);
    ponerCaravana(cliente);
    const quitar = [cliente.on('salida', programarSalida), cliente.on('metas', pintarMetas), cliente.on('anfitrion', pintarMetas)];
    limpiezas.push(() => { for (const q of quitar) q(); clearTimeout(tSalida); quitarAventon(); if (capa) capa.destruir(); capa = null; sala.puente.conectar(null); });
    if (carrera && b.salida && b.salida > cliente.horaServidor()) programarSalida({ en: b.salida });
    cliente.cambiarVeh(tipo); // el vehículo es el de este lugar (en el mar, lancha o moto acuática)
    $('[data-inicio]').hidden = true; jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true });
    horizontal.activar(true);
  }
  // la carrera arranca a la misma hora para todos: la cuenta de 3 s empieza en `en` (hora del servidor)
  function programarSalida(m) {
    if (!carrera || !m || !Number.isFinite(m.en)) return;
    clearTimeout(tSalida);
    $('[data-llegada]').hidden = true; llego = false; enEspera = true; jugando = true;
    const falta = Math.max(0, m.en - sala.cliente.horaServidor());
    if (capa) capa.burbuja(u(`¡La carrera empieza en ${Math.ceil(falta / 1000)} s! Te llevamos a tu lugar.`, `The race starts in ${Math.ceil(falta / 1000)} s! We’ll take you to your spot.`));
    tSalida = setTimeout(() => { enEspera = false; escena.reiniciar(); jugando = true; }, falta);
  }
  function resultadoSala(ev) {
    if (Number.isFinite(ev.tiempo) && ev.tiempo > 0) sala.cliente.meta(ev.tiempo);
    $('[data-llegada-t]').textContent = `🏁 ${u('¡Llegaste!', 'You made it!')}`;
    $('[data-llegada-p]').textContent = u(`Tu tiempo: ${fmtTiempo(ev.tiempo, carrera.arrancon)}.`, `Your time: ${fmtTiempo(ev.tiempo, carrera.arrancon)}.`);
    $('[data-llegada]').hidden = false;
    pintarMetas();
  }
  function pintarMetas() {
    const ol = $('[data-metas]');
    if (!ol || !sala || !sala.cliente) return;
    const inf = sala.cliente.info(), lista = Array.isArray(inf.metas) ? inf.metas : [];
    ol.innerHTML = lista.map((m) => `<li${m.n === inf.yo ? ' data-yo' : ''}><b>${esc(m.apodo)}</b> <span>${fmtTiempo(m.tiempo, carrera.arrancon)}</span></li>`).join('');
    const faltan = (inf.jugadores || []).filter((j) => !lista.some((m) => m.n === j.n)).map((j) => j.apodo);
    // el lugar lo dan los tiempos de la sala (el árbitro de cada teléfono ve a los demás con un poquito de retraso)
    const mio = lista.findIndex((m) => m.n === inf.yo);
    if (mio >= 0 && !$('[data-llegada]').hidden) {
      const lugarSala = mio + 1, final = !faltan.length;
      if (final && elPos) { ultPos = `${ordinal(lugarSala)}/${lista.length}`; elPos.textContent = ultPos; }
      $('[data-llegada-t]').textContent = !final ? `🏁 ${u('¡Llegaste!', 'You made it!')}`
        : `${['🥇', '🥈', '🥉'][lugarSala - 1] || '🏁'} ${lugarSala === 1 ? u('¡Ganaste!', 'You won!') : u(`¡Llegaste en ${ordinal(lugarSala)} lugar!`, `You finished ${ordinal(lugarSala)}!`)}`;
    }
    const soyAnf = inf.anfitrion === inf.yo, otra = $('[data-accion="sala-otra"]'), espera = $('[data-sala-espera]');
    otra.hidden = !soyAnf || faltan.length > 0;
    espera.textContent = faltan.length ? u(`Faltan por llegar: ${faltan.join(', ')}.`, `Still racing: ${faltan.join(', ')}.`) : soyAnf ? '' : u('Esperando a que el anfitrión empiece otra.', 'Waiting for the host to start another one.');
  }
  // ---------------------------------------------------------------- carreras en vivo: correr (en la fila) o solo ver
  let quitarVivo = [], tVivo = 0, ultAnotar = 0, enRonda = false;
  const elVivoAviso = $('[data-vivo-aviso]');
  async function entrarVivo(rol) {
    if (!envivo || envivo.cliente || envivo.entrando) return;
    envivo.rol = rol; envivo.entrando = true;
    elVivoAviso.textContent = u('Entrando…', 'Joining…'); elVivoAviso.hidden = false;
    prepararInclinar(); horizontal.activar(true); // dentro del toque (el teléfono solo deja fijar la orientación así)
    let r;
    try { r = await entrarCarreraVivo({ pista: envivo.id, rol, apodo: pref.apodoVivo, veh: tipo }); } catch { r = { ok: false, error: 'red' }; }
    envivo.entrando = false;
    if (!mj.isConnected) { if (r.ok) { try { r.cliente.cerrar(); } catch { /* ya */ } } return; }
    if (!r.ok) { elVivoAviso.textContent = textoError(r.error); horizontal.activar(false); return; }
    elVivoAviso.hidden = true;
    apodoUsado(r);
    const c = r.cliente;
    envivo.cliente = c; envivo.puente.conectar(c);
    c.cambiarVeh(tipo);
    capa = montarCapaAmigos({ mj, escena, cliente: c, codigo: '', lugar: `pista:${envivo.id}`, carrera: true, publica: true, vivo: true, alAnotar: anotarVivo, alOtro: verOtro,
      alApagar: () => { location.hash = rutaCarrera(carrera.id, carrera.veh, 'normal'); } });
    quitarVivo = [c.on('salida', salidaVivo), c.on('fila', filaVivo), c.on('rol', () => aplicarVivo()), c.on('metas', pintarMetasVivo), c.on('bienvenida', () => { enRonda = !!(c.info().carrera || {}).corriendo; aplicarVivo(); })];
    $('[data-inicio]').hidden = true;
    const k = c.info().carrera || {};
    envivo.corredores = Array.isArray(k.corredores) ? k.corredores.slice() : [];
    enRonda = !!k.corriendo;
    aplicarVivo();
  }
  /** Anotarse para correr o solo ver (el servidor acepta un cambio por segundo). */
  function anotarVivo(si) {
    if (!envivo || !envivo.cliente) return;
    const ahora = performance.now();
    if (ahora - ultAnotar < 1100) return;
    ultAnotar = ahora;
    envivo.cliente.anotar(si);
  }
  /**
   * Qué hace la persona ahora: «corre» (salió en esta carrera), «calienta» (anotada, esperando su salida: maneja por la pista),
   * «mira» (hay carrera y no va en ella: la cámara sigue a quien va adelante) o «espera» (solo ve y no hay carrera).
   */
  function aplicarVivo(forzar) {
    if (!envivo || !envivo.cliente) return;
    const inf = envivo.cliente.info(), k = inf.carrera || {};
    envivo.corredores = Array.isArray(k.corredores) ? k.corredores.slice() : [];
    const corro = !!k.corriendo && envivo.corredores.includes(inf.yo);
    const vista = corro ? 'corre' : k.corriendo ? 'mira' : k.rol === 'corre' ? 'calienta' : 'espera';
    if (!k.corriendo) envivo.conBots = false;
    if (vista === envivo.vista && !forzar) return;
    const antes = envivo.vista;
    envivo.vista = vista;
    const resultados = !$('[data-llegada]').hidden;
    // el tablero de la carrera vuelve a cero (si no, quien mira vería el lugar y el reloj de la carrera anterior)
    if (vista !== 'corre' && !resultados) {
      ultPos = '—'; elPos.textContent = ultPos; ultReloj = fmtTiempo(0, carrera.arrancon); elReloj.textContent = ultReloj;
      if (elProg) { ultProg = 0; elProg.style.transform = 'scaleX(0)'; }
    }
    if (vista === 'corre') { escena.seguir(null); escena.mostrarPropio(true); return; }
    if (vista === 'mira') {
      jugando = false; controles.soltar(); enEspera = true;
      envivo.sigue = null; envivo.lider = null;
      escena.mostrarPropio(false); escena.seguir(objetivoVivo);
      return;
    }
    escena.seguir(null);
    envivo.salida = null; escena.fijarSalida(carrera.datos.salida);
    escena.mostrarPropio(vista === 'calienta');
    enEspera = true;
    if (antes === 'mira' || antes === 'espera' || antes === '' || forzar) escena.reiniciar(); // a la salida, para calentar mientras llega su turno
    jugando = vista === 'calienta' && !resultados;
    if (!jugando) controles.soltar();
  }
  /** La cámara de quien mira: la persona elegida con «Ver a otro» o, si no, quien va adelante (cambia solo si le saca más de 15 m). */
  function objetivoVivo() {
    const c = envivo && envivo.cliente;
    if (!c) return null;
    let elegido = null, lider = null, actual = null;
    for (const a of c.autos) {
      if (!a || !Number.isFinite(a.x) || !envivo.corredores.includes(a.n)) continue;
      if (a.n === envivo.sigue) elegido = a;
      if (a.n === envivo.lider) actual = a;
      if (!lider || (a.progreso || 0) > (lider.progreso || 0)) lider = a;
    }
    if (elegido) return elegido;
    if (actual && lider && (lider.progreso || 0) - (actual.progreso || 0) < 15) return actual;
    if (lider) envivo.lider = lider.n;
    return lider;
  }
  function verOtro() {
    const c = envivo && envivo.cliente;
    if (!c) return;
    const hay = envivo.corredores.filter((n) => c.autos.some((a) => a && a.n === n && Number.isFinite(a.x)));
    if (!hay.length) return;
    const ahora = (escena.siguiendo() || {}).n;
    envivo.sigue = hay[(hay.indexOf(ahora) + 1) % hay.length];
    const ap = ((c.info().jugadores || []).find((j) => j.n === envivo.sigue) || {}).apodo;
    if (capa && ap) capa.burbuja(u(`Viendo a ${ap}`, `Watching ${ap}`));
  }
  /** Salió una carrera: quien va en ella pasa a su lugar de la parrilla y la cuenta de luces termina justo a la hora de la sala. */
  function salidaVivo(m) {
    if (!envivo || !envivo.cliente || !m || !Number.isFinite(m.en)) return;
    const c = envivo.cliente, inf = c.info(), k = inf.carrera || {}, cs = Array.isArray(k.corredores) ? k.corredores : [];
    clearTimeout(tVivo);
    enRonda = true; envivo.vista = '';
    $('[data-llegada]').hidden = true; llego = false;
    if (!cs.includes(inf.yo)) { envivo.conBots = false; aplicarVivo(); return; }
    envivo.conBots = cs.length === 1; // nadie más se anotó: los rivales de la app ocupan la parrilla
    const slot = envivo.conBots ? (Array.isArray(carrera.datos.parrilla) ? carrera.datos.parrilla.length : 0) + 1 : cs.indexOf(inf.yo) + 1;
    envivo.salida = salidaDe(carrera.datos, slot); escena.fijarSalida(envivo.salida);
    envivo.en = m.en;
    aplicarVivo();
    enEspera = true; jugando = true; escena.reiniciar();
    const hora = c.horaServidor(), falta = Math.max(0, m.en - CUENTA_S * 1000 - hora);
    if (capa) capa.burbuja(envivo.conBots ? u('Nadie más se anotó: corres contra los rivales de la app.', 'No one else signed up: you race the app’s rivals.')
      : u(`¡A la parrilla! Sales en ${Math.max(1, Math.ceil((m.en - hora) / 1000))} s.`, `To the grid! You start in ${Math.max(1, Math.ceil((m.en - hora) / 1000))} s.`));
    tVivo = setTimeout(() => { enEspera = false; escena.reiniciar(); jugando = true; $('[data-pedal="acel"]').focus({ preventScroll: true }); }, falta);
  }
  function filaVivo() {
    if (!envivo || !envivo.cliente) return;
    const k = envivo.cliente.info().carrera || {};
    if (enRonda && !k.corriendo) { enRonda = false; clearTimeout(tVivo); finRondaVivo(); }
    else if (k.corriendo) enRonda = true;
    aplicarVivo();
  }
  /** Terminó la carrera (llegaron todos o se acabó el tiempo): a todos se les muestran las llegadas. */
  function finRondaVivo() {
    const inf = envivo.cliente.info();
    if ($('[data-llegada]').hidden) {
      jugando = false; controles.soltar();
      $('[data-llegada-t]').textContent = `🏁 ${u('Terminó la carrera', 'The race is over')}`;
      $('[data-llegada-p]').textContent = (inf.metas || []).length ? u('Así llegaron:', 'Here’s how they finished:') : u('Esta vez nadie llegó a la meta.', 'No one reached the finish this time.');
      $('[data-llegada]').hidden = false;
      $('[data-accion="vivo-seguir"]').focus({ preventScroll: true });
    }
    pintarMetasVivo();
  }
  function resultadoVivo(ev) {
    const c = envivo.cliente;
    // el tiempo es el del reloj de la sala (desde la verde de todos): así cuadra con el servidor aunque alguien se adelante en la salida
    const tSala = c && Number.isFinite(envivo.en) ? (c.horaServidor() - envivo.en) / 1000 : NaN;
    const tiempo = Number.isFinite(tSala) && tSala > 0 ? tSala : ev.tiempo;
    if (c && Number.isFinite(tiempo) && tiempo > 0) c.meta(tiempo);
    const lineas = [u(`Tu tiempo: ${fmtTiempo(tiempo, carrera.arrancon)}.`, `Your time: ${fmtTiempo(tiempo, carrera.arrancon)}.`)];
    if (envivo.conBots && ev.posicion) lineas.push(u(`Lugar contra los rivales de la app: ${ordinal(ev.posicion)} de ${ev.total}.`, `Place against the app’s rivals: ${ordinal(ev.posicion)} of ${ev.total}.`));
    $('[data-llegada-t]').textContent = envivo.conBots ? `${['🥇', '🥈', '🥉'][ev.posicion - 1] || '🏁'} ${u('¡Llegaste!', 'You made it!')}` : `🏁 ${u('¡Llegaste!', 'You made it!')}`;
    $('[data-llegada-p]').textContent = lineas.join(' ');
    $('[data-llegada]').hidden = false;
    $('[data-accion="vivo-seguir"]').focus({ preventScroll: true });
    pintarMetasVivo();
  }
  function pintarMetasVivo() {
    const ol = $('[data-metas]');
    if (!ol || !envivo || !envivo.cliente) return;
    const inf = envivo.cliente.info(), k = inf.carrera || {}, lista = Array.isArray(inf.metas) ? inf.metas : [];
    ol.innerHTML = lista.map((m) => `<li${m.n === inf.yo ? ' data-yo' : ''}><b>${esc(m.apodo)}</b> <span>${fmtTiempo(m.tiempo, carrera.arrancon)}</span></li>`).join('');
    const mio = lista.findIndex((m) => m.n === inf.yo);
    const final = !k.corriendo || envivo.corredores.every((n) => lista.some((m) => m.n === n));
    if (mio >= 0 && final && !envivo.conBots && lista.length > 1 && !$('[data-llegada]').hidden) {
      const lugarSala = mio + 1;
      $('[data-llegada-t]').textContent = `${['🥇', '🥈', '🥉'][lugarSala - 1] || '🏁'} ${lugarSala === 1 ? u('¡Ganaste!', 'You won!') : u(`¡Llegaste en ${ordinal(lugarSala)} lugar!`, `You finished ${ordinal(lugarSala)}!`)}`;
      if (elPos) { ultPos = `${ordinal(lugarSala)}/${lista.length}`; elPos.textContent = ultPos; }
    }
  }
  limpiezas.push(() => {
    for (const q of quitarVivo) { try { q(); } catch { /* ya */ } }
    quitarVivo = []; clearTimeout(tVivo);
    if (envivo) { escena.seguir(null); envivo.puente.conectar(null); if (envivo.cliente && capa) { capa.destruir(); capa = null; } }
  });
  limpiezas.push(cerrarSiSalio); // al irse a otra ruta se sale de la sala (si era el último, el servidor la borra)
  if (sala) {
    const viva = salaViva(sala.codigo);
    if (viva && viva.info().lugar === sala.lugar) unirse(viva, viva.info());
    else {
      ponerModo('amigos');
      avisoSala(u('Te invitaron a una sala. Escribe tu apodo y entra.', 'You were invited to a room. Type your nickname and join.'));
      $('[data-apodo]')?.focus({ preventScroll: true });
    }
    return limpiar;
  }
  if (envivo) { $(`[data-accion="${envivo.rol === 'corre' ? 'vivo-correr' : 'vivo-ver'}"]`).focus({ preventScroll: true }); return limpiar; }
  $('[data-accion="empezar"]').focus({ preventScroll: true });
  return limpiar;
}
