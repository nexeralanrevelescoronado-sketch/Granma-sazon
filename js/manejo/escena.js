// Escena de «Manejar» (SPEC-manejo §5): renderer WebGL propio del Camino + ciudad + vehículo + física + árbitro de tránsito + cámara,
// con UN solo bucle (requestAnimationFrame) que se pausa con la pestaña oculta. Sin librerías ni archivos de audio: el motor suena con
// un oscilador de WebAudio que sube con las revoluciones, y se calla con el botón de sonido de la app.
//
// montarManejo(contenedor, op) → api | null (null si no hay WebGL: la vista avisa con cariño).
//   op: { tipo: 'deportivo'|'moto'|'lancha'|'motoagua', color, reducir, quien?: 'el'|'ella', semilla, mundo?, alCuadro(info), alEventos(eventos) }
//     En el mar (crearMar, SPEC-manejo-mar-en-vivo) van la lancha y la moto acuática: sin llantas, con estela y meciéndose con `mundo.datos.ola`.
//     `mundo.peatones` (crearPeatones) son las personas de las banquetas: se dibujan caminando y sus avisos se suman a los del árbitro.
//     `mundo.fauna` (crearFauna, en el mar) son los delfines y las tortugas: se dibujan nadando y sus avisos se suman igual.
//     `mundo` (opcional) = { datos, arbitro, trafico? }: `datos` es una ciudad (crearCiudad), una carretera (crearCarretera, parte B) o
//     una pista (crearPista, parte C); `arbitro` el suyo (crearArbitro, crearArbitroCarretera o crearCarrera) y `trafico` el de
//     crearTrafico o crearRivales (los rivales esperan la verde: reciben `arbitro.corriendo(t)`). Sin `mundo`, la ciudad de prueba.
//     Si el árbitro trae `focosEn(t)` (el árbol de luces de la carrera) se dibujan esas luces; si trae `estado()`, va en `info.carrera`.
//   api: { cambiarCamara(), camara(), cambiarVehiculo(tipo), estado(), puntos(), reiniciar(), pausar(bool), teletransportar(x,z,rumbo), fijarSalida({x,z,rumbo}), aPantalla(x,y,z),
//          objeto(), usarObjeto(), fiesta, rampas() (carreras de fiesta), seguir(fn|null), mostrarPropio(bool), fijarTiempo({hora, clima}), ambiente(), mundo, ciudad (= mundo), trafico, arbitro, destruir() }
//   `op.hora` (0..24) y `op.clima` ('despejado' | 'lluvia'), o `fijarTiempo` después: la hora del día y el clima (SPEC-manejo-hora-clima). De noche
//   brillan los faroles del mundo (`mundo.lamparas`: [x, y, z, ySuelo]) y los faros de cada vehículo; con lluvia caen gotas en un lienzo encima.
//   `seguir(fn)`: para «solo ver» una carrera en vivo. Mientras `fn()` dé un vehículo ({x,z,rumbo,…}), la cámara lo sigue en tercera persona y el
//   vehículo propio no se dibuja; si da null, vuelve al propio. `seguir(null)` lo apaga.
//   `foto(fn)`: foto del recuerdo (SPEC-manejo-paradas). En el siguiente cuadro, justo después de dibujar, `fn(dataURL|null)` recibe la imagen del
//   mundo 3D (sin botones). Se queda en el teléfono.
//   `retrovisor(el | null)`: el espejo de las carreras (SPEC-manejo-carreras §retrovisor). `el` es el marco en el DOM (encima del lienzo, dentro
//   del mismo contenedor): cada cuadro se vuelve a dibujar el mundo, visto hacia atrás y volteado como espejo, solo dentro de ese marco. Con
//   null se apaga. No se dibuja mientras se sigue a otra persona («solo ver»). `medirRetrovisor()` vuelve a leer dónde quedó el marco.
//   Nitro: mientras `estado().nitroActivo`, sale una flama atrás del vehículo y la cámara se abre un poco (sin flama que tiemble ni cámara
//   que se abra con «reducir movimiento»). `info.nitro` (0..1) es el tanque y `info.nitroActivo` si empuja.
//   `pasajeros(fn)`: aventón (SPEC-manejo-aventon). Cada cuadro `fn()` da [{ veh: 'propio' | auto, k, persona }] y se dibuja a cada persona
//   sentada en el asiento `k` de ese vehículo (ASIENTOS de vehiculos.js; k = −1 es quien maneja el carro). Nada de esto se mueve solo.
//   Carreras de fiesta (SPEC-manejo-carreras §9): `mundo.objetos` (crearObjetos) trae las piñatitas de premio y los objetos. Cada cuadro, después de la
//   física, `objetos.paso(dt, corredores, corriendo)` (corredores = la persona y los estados de `trafico.estados()`) y sus eventos se suman a
//   los del árbitro. Se dibujan las piñatitas colgadas (giran despacio), cohetes, globos, palomitas, confeti, la sombrilla y el tambaleo de
//   quien recibió un golpe; con «reducir movimiento» las piñatitas no giran y el tambaleo no se dibuja. `objeto()` = lo que trae la persona y `usarObjeto()` lo usa.
//   `mundo.datos.rampas` (cajas) son las rampas: van al entorno de la física.
//   A pie (SPEC-manejo-a-pie): en el carro y la moto quien maneja es la excursionista de la Barranca (js/camino/viajera.js, a su escala real de 1,72 m).
//   `op.aPie` (bool: la vista lo pone en true fuera de las carreras y del mar) y `op.condicionAPie()` (lo contextual de la vista: sin aventón, sin hojas
//   abiertas…) permiten `bajar()`: con el vehículo casi parado ella baja (gesto de ≤ 0,6 s; con «reducir movimiento», fundido de 0,2 s) y camina o trota con
//   la MISMA entrada (acelerar = caminar, frenar = hacia atrás, giro = girar; `fijarTrote(bool)` o Shift para trotar). El vehículo queda estacionado y, en línea,
//   los demás lo siguen viendo ahí: al cliente se le sigue dando el estado del VEHÍCULO, nunca el de ella. `subir()` la regresa si está a ≤ 2,2 m.
//   api A pie: bajar() → bool, subir() → bool, aPie() → bool (ya está caminando), faseAPie() ('vehiculo'|'bajando'|'pie'|'subiendo'), fijarTrote(bool),
//   posicion() (ella si va a pie; si no, el vehículo), puedeBajar(), puedeSubir(), cuerpo() (solo lectura, para QA). En `info`: aPie, fase, puedeBajar,
//   puedeSubir, trota. El tránsito y las personas de las banquetas la esquivan a ELLA mientras camina.
import { m4 } from '../camino/mates.js';
import { crearRenderer, mallaSombra, mallaHalos, SOMBRA_ALFA } from '../camino/render.js';
import { crearGobernador } from '../camino/ritmo.js';
import { esfera, caja, unir, transformar } from '../camino/mallas.js';
import { ambienteManejo, climaOk, crearGotas, moverGotas } from './clima.js';
import { crearCiudad } from './ciudad.js';
import { mallaVehiculo, ASIENTOS } from './vehiculos.js';
import { crearEstado, paso, VEHICULOS, TRUCOS } from './fisica.js';
import { mallaPersona } from './peatones.js';
import { mallaDelfin, mallaTortuga } from './fauna-mar.js';
import { mallaPinatita, mallaCohete, mallaGlobo, mallaPalomitas, mallaConfeti, mallaSombrilla } from './fiesta-mallas.js';
import { crearArbitro, colorSemaforo } from './reglas.js';
import { crearCamaraManejo, pasoCamara, pasoCamaraAPie, alejarDeCajas, matrices } from './camara.js';
import { crearViajera } from '../camino/viajera.js';
import * as aPie from './a-pie.js';
import { ctxDe, desbloquear, sonidoActivo } from '../audio.js';

const fin = (x, d = 0) => (Number.isFinite(x) ? x : d);
const ahora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const COLORES_FOCO = { rojo: [1, 0.12, 0.08], amarillo: [1, 0.78, 0.1], verde: [0.15, 1, 0.45] };
const LADO_RUINAS = 110; // m: en la zona arqueológica se puede caminar hasta las pirámides (la más lejana termina a ~105 m del camino)
const DECALES = new Set(['calles', 'carretera', 'pista']); // el piso pintado: se dibuja como calcomanía sobre el suelo
const VEHICULOS_COLOR = { deportivo: '#C8102E', moto: '#1D5FBF', lancha: '#E0842A', motoagua: '#D7263D' };
const tipoOk = (t) => (VEHICULOS[t] ? t : 'deportivo');
const ALTO_BANQUETA = 0.16; // las personas caminan sobre la banqueta (ciudad.js: H_BANQ)

/** Un motor sintetizado: dos osciladores (diente de sierra y cuadrada una octava abajo) por un filtro; la ganancia sube con el acelerador. */
function crearMotor(tipo) {
  let ctx = null, nodos = null;
  const aguda = tipo === 'moto' || tipo === 'motoagua', base = aguda ? 70 : 42, rango = aguda ? 230 : 150;
  function armar() {
    if (nodos || !sonidoActivo()) return;
    try { ctx = ctxDe(); } catch { ctx = null; }
    if (!ctx) return;
    const g = ctx.createGain(), f = ctx.createBiquadFilter(), a = ctx.createOscillator(), b = ctx.createOscillator(), gb = ctx.createGain();
    a.type = 'sawtooth'; b.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; f.Q.value = 2;
    g.gain.value = 0; gb.gain.value = 0.35;
    a.connect(f); b.connect(gb); gb.connect(f); f.connect(g); g.connect(ctx.destination);
    a.start(); b.start();
    nodos = { g, f, a, b };
  }
  function poner(rpm, acel, activo) {
    if (!activo || !sonidoActivo()) { if (nodos) nodos.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); return; }
    if (!nodos) armar();
    if (!nodos) return;
    const t = ctx.currentTime, hz = base + rango * Math.max(0, Math.min(1, rpm));
    nodos.a.frequency.setTargetAtTime(hz, t, 0.04); nodos.b.frequency.setTargetAtTime(hz / 2, t, 0.04);
    nodos.f.frequency.setTargetAtTime(400 + 1800 * rpm + 600 * acel, t, 0.05);
    nodos.g.gain.setTargetAtTime(0.025 + 0.035 * acel, t, 0.06);
  }
  function soltar() {
    if (!nodos) return;
    const n = nodos; nodos = null;
    try { n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.03); setTimeout(() => { try { n.a.stop(); n.b.stop(); n.g.disconnect(); } catch { /* ya */ } }, 200); } catch { /* ya */ }
  }
  return { poner, soltar };
}

/** Claxon: dos tonos cuadrados por un filtro (carro grave, moto aguda, lancha muy grave); suena mientras se aprieta. */
function crearClaxon(tipo) {
  let ctx = null, nodos = null;
  const tonos = tipo === 'moto' || tipo === 'motoagua' ? [520, 655] : tipo === 'lancha' ? [180, 226] : [392, 494];
  function armar() {
    if (nodos || !sonidoActivo()) return;
    try { ctx = ctxDe(); } catch { ctx = null; }
    if (!ctx) return;
    const g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2200; g.gain.value = 0;
    const os = tonos.map((hz) => { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = hz; o.connect(f); o.start(); return o; });
    f.connect(g); g.connect(ctx.destination);
    nodos = { g, os };
  }
  let sonando = false;
  function poner(si) {
    si = !!si && sonidoActivo();
    if (si === sonando) return;
    sonando = si;
    if (si && !nodos) armar();
    if (!nodos) return;
    nodos.g.gain.setTargetAtTime(si ? 0.05 : 0, ctx.currentTime, si ? 0.01 : 0.03);
  }
  function soltar() {
    if (!nodos) return;
    const n = nodos; nodos = null; sonando = false;
    try { n.g.gain.setTargetAtTime(0, ctx.currentTime, 0.02); setTimeout(() => { try { for (const o of n.os) o.stop(); n.g.disconnect(); } catch { /* ya */ } }, 150); } catch { /* ya */ }
  }
  return { poner, soltar };
}

/** Pluma de caseta: barra de `largo` m con franjas rojas y blancas; el pivote queda en el origen y la barra se extiende hacia +x. */
function mallaPluma(largo) {
  const partes = [], n = Math.max(2, Math.round(largo / 0.5)), paso = largo / n;
  for (let i = 0; i < n; i++) partes.push(transformar(caja(paso, 0.09, 0.09, i % 2 ? [0.96, 0.95, 0.92] : [0.82, 0.12, 0.1]), m4.trasladar(i * paso + paso / 2, -0.045, 0, new Float32Array(16))));
  return unir(partes);
}

export function montarManejo(contenedor, op = {}) {
  const doc = contenedor.ownerDocument || document;
  const lienzo = doc.createElement('canvas');
  lienzo.className = 'mj-lienzo';
  lienzo.setAttribute('aria-label', 'Ciudad en 3D');
  contenedor.appendChild(lienzo);
  const ligero = typeof navigator !== 'undefined' && ((navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3);
  const r = crearRenderer(lienzo, { dpiMax: ligero ? 1.25 : 2, pixelesMax: ligero ? 1.1e6 : 2.2e6, antialias: !ligero });
  if (!r) { lienzo.remove(); return null; }
  // Calidad adaptable (la misma del Camino): si los cuadros salen lentos de forma sostenida se baja un escalón (primero sombras del sol más
  // ligeras y menos resolución; al final, sin sombras del sol ni detalle de materiales). En aparatos modestos se empieza un escalón abajo.
  const gob = crearGobernador({ techo: ligero ? 1 : 2, piso: 0, msLento: 24, segLento: 1.6 });
  let nivelCal = gob.nivel;
  if (nivelCal !== 2) r.calidad(nivelCal);

  let reducir = !!op.reducir;
  const ciudad = op.mundo && op.mundo.datos ? op.mundo.datos : crearCiudad({ semilla: fin(op.semilla, 7) });
  const arbitro = op.mundo && op.mundo.arbitro ? op.mundo.arbitro : crearArbitro(ciudad);
  const trafico = op.mundo && op.mundo.trafico ? op.mundo.trafico : null;
  const peatones = op.mundo && op.mundo.peatones ? op.mundo.peatones : null;
  const fauna = op.mundo && op.mundo.fauna && typeof op.mundo.fauna.paso === 'function' ? op.mundo.fauna : null;
  const fiesta = op.mundo && op.mundo.objetos && typeof op.mundo.objetos.paso === 'function' ? op.mundo.objetos : null;
  const esCarretera = ciudad.tipo === 'carretera' || ciudad.tipo === 'mar'; // horizonte abierto
  const focos = Array.isArray(ciudad.focos) ? ciudad.focos : [], cruces = Array.isArray(ciudad.cruces) ? ciudad.cruces : [];
  const cajasBase = Array.isArray(ciudad.cajas) ? ciudad.cajas : [];
  const cajasCuadro = cajasBase.slice();

  // hora del día y clima (SPEC-manejo-hora-clima): los elige la persona en el panel (`op.hora`, `op.clima`, `fijarTiempo`). Sin elegir, la hora
  // del teléfono acotada a la luz del día y despejado. De noche se encienden los faroles y los faros; con lluvia todo se pone gris y caen gotas.
  // en carretera se ve más lejos (el horizonte abierto); en la ciudad la niebla tapa pronto las cuadras lejanas
  // en la carretera de montaña hay neblina ligera: empieza más cerca y es más clara (SPEC-manejo-lugares §3)
  // en el desierto el aire es seco: se ve más lejos y el horizonte toma un tono de arena (§4)
  // en el malecón el aire del mar es limpio y el horizonte toma un tono azul claro, para que se vea el faro desde lejos (§5)
  // en la zona arqueológica el valle es seco y abierto: se ve lejos y el horizonte toma un tono de polvo claro, para ver las pirámides (§6)
  const sierra = ciudad.estilo === 'montana', desierto = ciudad.estilo === 'desierto', malecon = ciudad.estilo === 'malecon', ruinas = ciudad.estilo === 'arqueologica';
  const NIEBLA = sierra ? { inicio: 70, fin: 620 } : desierto ? { inicio: 320, fin: 1500 } : malecon ? { inicio: 300, fin: 1400 } : ruinas ? { inicio: 300, fin: 1350 } : esCarretera ? { inicio: 240, fin: 1150 } : { inicio: 160, fin: 900 };
  const niebla = { ...NIEBLA };
  const ARENA = [0.93, 0.84, 0.68], BRISA = [0.78, 0.89, 0.95], NEBLINA = [0.88, 0.88, 0.88], POLVO = [0.9, 0.86, 0.76];
  const ahoraH = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
  let hora = Number.isFinite(op.hora) ? op.hora : Math.min(17.2, Math.max(8.5, ahoraH()));
  let clima = climaOk(op.clima), noche = 0;
  function aplicarTiempo() {
    const amb = ambienteManejo(hora, clima);
    noche = amb.noche;
    // con lluvia se ve menos lejos; en la sierra la lluvia trae más neblina
    const k = amb.lluvia ? (sierra ? 0.45 : amb.nieblaK) : 1;
    niebla.inicio = NIEBLA.inicio * k; niebla.fin = NIEBLA.fin * k;
    // el tono propio de cada lugar se apaga de noche (la neblina de la sierra no brilla en la oscuridad)
    const dia = 1 - 0.8 * noche, col = amb.niebla.color;
    const hacia = (meta, f) => col.map((v, i) => v + (meta[i] * dia - v) * f);
    const colorNiebla = sierra ? hacia(NEBLINA, amb.lluvia ? 0.3 : 0.5) : desierto ? hacia(ARENA, amb.lluvia ? 0.12 : 0.3) : malecon ? hacia(BRISA, amb.lluvia ? 0.1 : 0.25) : ruinas ? hacia(POLVO, amb.lluvia ? 0.08 : 0.2) : col;
    r.fijarEscena({ cielo: amb.cielo, luz: amb.luz, niebla: { color: colorNiebla, ...niebla }, mojado: amb.mojado, nubes: amb.nubes });
  }
  aplicarTiempo();

  // mallas estáticas del mundo: el piso de calles o carretera va como calcomanía (sin pelear con el suelo) y el mar con el agua
  const estaticas = [];
  for (const [k, m] of Object.entries(ciudad.mallas || {})) {
    if (!m || !m.pos || !m.pos.length) continue;
    const id = r.subir(m);
    if (id >= 0) estaticas.push({ id, programa: k === 'mar' ? 'agua' : 'solido', modelo: null, decal: DECALES.has(k) });
  }
  // plumas de la caseta (barras rojas y blancas que suben cuando un vehículo llega despacio)
  const plumas = (ciudad.caseta && Array.isArray(ciudad.caseta.plumas) ? ciudad.caseta.plumas : []).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z));
  const idPluma = plumas.length ? r.subir(mallaPluma(Math.max(2, fin(plumas[0].largo, 4)))) : -1;
  const estPluma = plumas.map(() => ({ ang: 0, m: new Float32Array(16) }));
  const idFoco = {};
  // el foco brilla con su propio color (de día también) y un halo del mismo color lo deja leer de lejos
  const idHalo = {};
  for (const [c, rgb] of Object.entries(COLORES_FOCO)) { idFoco[c] = r.subir(esfera(0.22, 6, 10, rgb, { suave: true })); idHalo[c] = r.subir(esfera(0.8, 6, 10, rgb, { suave: true })); }
  // luces del árbol de salida de la carrera: más grandes que las de un semáforo (se ven desde la parrilla)
  const idLuz = {}, mLuces = [];
  if (typeof arbitro.focosEn === 'function') for (const [c, rgb] of Object.entries(COLORES_FOCO)) idLuz[c] = r.subir(esfera(0.24, 6, 10, rgb, { suave: true }));
  const idSombra = r.subir(mallaSombra());
  // flama del nitro: dos cajas encendidas (naranja por fuera, amarilla por dentro), de 1 m de largo; se estira con su matriz
  // carreras de fiesta: piñatitas (4 colores), cohete, globo, palomitas, confeti y sombrilla (solo se suben si la pista trae objetos)
  const idF = fiesta ? {
    pinata: [0, 1, 2, 3].map((k) => r.subir(mallaPinatita(k))), cohete: r.subir(mallaCohete()), globo: r.subir(mallaGlobo()),
    palomitas: r.subir(mallaPalomitas()), confeti: r.subir(mallaConfeti()), sombrilla: r.subir(mallaSombrilla()),
  } : null;
  const matsF = [];
  const matF = (i) => matsF[i] || (matsF[i] = new Float32Array(16));
  const corredores = [];
  let objetoAntes = false;
  const idFlama = r.subir(unir([caja(0.38, 0.22, 1, [1, 0.42, 0.08]), transformar(caja(0.2, 0.12, 0.8, [1, 0.88, 0.3]), m4.componer({ t: [0, 0.05, -0.05] }))]));

  // ---------------------------------------------------------------- de noche (SPEC-manejo-hora-clima): faroles, faros y lluvia
  // Todos los focos de los faroles van en UNA malla (una sola llamada de dibujo) que brilla sola; debajo de los más cercanos, un círculo de
  // luz cálida en el piso. Cada vehículo prende sus faros y sus calaveras, y alumbra el piso enfrente.
  const BRILLO_PINTURA = 0.8; // la carrocería refleja el sol y, de canto, el cielo
  const LUZ_FOCO = [1, 0.86, 0.56], LUZ_POZA = [1, 0.8, 0.46], LUZ_FAROS = [1, 0.93, 0.74], FARO = [1, 0.96, 0.84], CALAVERA = [0.95, 0.12, 0.08];
  const MAX_POZAS = ligero ? 8 : 14, R_POZAS = 110, R_FAROS = 130;
  const lamparas = (Array.isArray(ciudad.lamparas) ? ciudad.lamparas : []).filter((l) => Array.isArray(l) && Number.isFinite(l[0] + l[1] + l[2]));
  const idFocosLuz = lamparas.length ? r.subir(unir(lamparas.map((l) => transformar(esfera(0.3, 3, 6, LUZ_FOCO, { suave: true }), m4.componer({ t: [l[0], l[1], l[2]] }))))) : -1;
  // el resplandor de cada farol: un cuadrito que mira a la cámara y se suma (todos en una sola llamada de dibujo)
  const mallaResp = mallaHalos(lamparas.map((l) => [l[0], l[1], l[2], 1.9, LUZ_FOCO[0], LUZ_FOCO[1], LUZ_FOCO[2]]));
  const idHalosLuz = mallaResp ? r.subir(mallaResp) : -1;
  const mPozas = Array.from({ length: MAX_POZAS }, () => new Float32Array(16)), cercanas = [], distCercanas = [];
  const idLucesVeh = new Map();
  function idLucesDe(v) {
    if (!v) return -1;
    let id = idLucesVeh.get(v);
    if (id !== undefined) return id;
    const L = fin(v.largo, 4), A = fin(v.ancho, 1.8), y = fin(v.alto, 1.3) * 0.42, angosto = A < 1.3, piezas = [];
    for (const x of angosto ? [0] : [-A * 0.32, A * 0.32]) {
      piezas.push(transformar(esfera(angosto ? 0.11 : 0.13, 3, 6, FARO, { suave: true }), m4.componer({ t: [x, y, -L / 2 - 0.03] })));
      piezas.push(transformar(esfera(0.09, 3, 6, CALAVERA, { suave: true }), m4.componer({ t: [x * 1.1, y + 0.06, L / 2 + 0.03] })));
    }
    id = r.subir(unir(piezas)); idLucesVeh.set(v, id);
    return id;
  }
  // el resplandor de los faros y las calaveras de cada tipo de vehículo (mismos lugares que sus focos)
  const idHalosVeh = new Map(), HAZ_FRENTE = [0, 0, -1], HAZ_ATRAS = [0, 0, 1];
  function idHalosDe(v) {
    if (!v) return null;
    let ids = idHalosVeh.get(v);
    if (ids !== undefined) return ids;
    const L = fin(v.largo, 4), A = fin(v.ancho, 1.8), y = fin(v.alto, 1.3) * 0.42, angosto = A < 1.3, frente = [], atras = [];
    for (const x of angosto ? [0] : [-A * 0.32, A * 0.32]) {
      frente.push([x, y, -L / 2 - 0.03, 0.62, FARO[0], FARO[1], FARO[2]]);
      atras.push([x * 1.1, y + 0.06, L / 2 + 0.03, 0.4, CALAVERA[0], CALAVERA[1], CALAVERA[2]]);
    }
    const mf = mallaHalos(frente), ma = mallaHalos(atras);
    ids = { frente: mf ? r.subir(mf) : -1, atras: ma ? r.subir(ma) : -1 }; idHalosVeh.set(v, ids);
    return ids;
  }
  // los faros deslumbran solo de frente y las calaveras solo por detrás (`haz` es hacia dónde alumbran, en las medidas del vehículo)
  function ponerHalos(v, m) {
    const ids = idHalosDe(v);
    if (!ids) return;
    if (ids.frente >= 0) objetos.push({ id: ids.frente, programa: 'halo', modelo: m, alfa: 0.6 * noche, haz: HAZ_FRENTE });
    if (ids.atras >= 0) objetos.push({ id: ids.atras, programa: 'halo', modelo: m, alfa: 0.6 * noche, haz: HAZ_ATRAS });
  }
  // el círculo de luz que los faros dejan en el piso, enfrente del vehículo (en el agua no: el mar no se alumbra así)
  function pozaFaros(x, z, rumbo, v, m) {
    if (!v || v.agua) return;
    const d = fin(v.largo, 4) / 2 + 6.5;
    m4.componer({ t: [x - Math.sin(rumbo) * d, 0.06, z - Math.cos(rumbo) * d], ry: rumbo, e: [Math.max(1.6, fin(v.ancho, 1.8) * 1.3), 1, 7.5] }, m);
    objetos.push({ id: idSombra, programa: 'sombra', modelo: m, tinte: LUZ_FAROS, alfa: 0.3 * noche });
  }
  function armarNoche() {
    if (noche < 0.04 || idFocosLuz < 0) return;
    objetos.push({ id: idFocosLuz, programa: 'solido', modelo: null, emite: Math.min(1, noche * 1.4) });
    if (idHalosLuz >= 0) objetos.push({ id: idHalosLuz, programa: 'halo', modelo: null, alfa: 0.5 * noche });
    // las lámparas más cercanas (a lo más MAX_POZAS, a menos de R_POZAS m) dejan su círculo de luz en el piso
    cercanas.length = 0; distCercanas.length = 0;
    for (const l of lamparas) {
      const dx = l[0] - focoX, dz = l[2] - focoZ, d2 = dx * dx + dz * dz;
      if (d2 > R_POZAS * R_POZAS) continue;
      let k = cercanas.length;
      if (k >= MAX_POZAS && d2 >= distCercanas[k - 1]) continue;
      if (k >= MAX_POZAS) { cercanas.pop(); distCercanas.pop(); k--; }
      while (k > 0 && distCercanas[k - 1] > d2) k--;
      cercanas.splice(k, 0, l); distCercanas.splice(k, 0, d2);
    }
    for (let i = 0; i < cercanas.length; i++) {
      const l = cercanas[i], suelo = fin(l[3], 0), radio = Math.min(7, Math.max(3, (l[1] - suelo) * 0.95));
      m4.componer({ t: [l[0], suelo + 0.05, l[2]], e: [radio, 1, radio] }, mPozas[i]);
      objetos.push({ id: idSombra, programa: 'sombra', modelo: mPozas[i], tinte: LUZ_POZA, alfa: 0.34 * noche });
    }
  }
  // la lluvia: rayitas en un lienzo 2D encima del 3D, dibujadas en el mismo cuadro (con la pestaña oculta no se dibuja; con «reducir
  // movimiento» las gotas se quedan quietas, pero se ven)
  let lluviaCv = null, lluviaCtx = null, gotas = null, lluviaDpr = 1;
  function ponerLluvia(si) {
    if (si && !lluviaCv) {
      lluviaCv = doc.createElement('canvas');
      lluviaCv.className = 'mj-lluvia'; lluviaCv.setAttribute('aria-hidden', 'true');
      contenedor.appendChild(lluviaCv);
      lluviaCtx = lluviaCv.getContext('2d');
      gotas = crearGotas(ligero ? 70 : 130, 11);
      medirLluvia();
    } else if (!si && lluviaCv) { lluviaCv.remove(); lluviaCv = null; lluviaCtx = null; }
  }
  function medirLluvia() {
    if (!lluviaCv) return;
    lluviaDpr = Math.min(1.5, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    lluviaCv.width = Math.max(1, Math.round(W * lluviaDpr)); lluviaCv.height = Math.max(1, Math.round(H * lluviaDpr));
  }
  function pintarLluvia(dt) {
    if (!lluviaCtx || !gotas) return;
    if (!reducir) moverGotas(gotas, dt);
    const c = lluviaCtx, w = lluviaCv.width, h = lluviaCv.height, largo = h * 0.04;
    c.clearRect(0, 0, w, h);
    c.strokeStyle = noche > 0.5 ? 'rgba(190,205,230,0.34)' : 'rgba(236,242,250,0.45)';
    c.lineWidth = Math.max(1, lluviaDpr); c.lineCap = 'round';
    c.beginPath();
    for (const g of gotas) { const x = g.x * w, y = g.y * h, l = largo * g.l; c.moveTo(x, y); c.lineTo(x - l * 0.08, y - l); }
    c.stroke();
  }

  // vehículo
  let tipo = tipoOk(op.tipo);
  let veh = null, ids = null;
  function subirVehiculo() {
    if (ids) for (const id of [ids.cuerpo, ids.rueda, ids.piloto, ids.estela]) if (id >= 0) r.quitar(id);
    veh = mallaVehiculo(tipo, { color: op.color || VEHICULOS_COLOR[tipo] });
    // la lancha y la moto acuática no traen llantas; traen la estela de espuma
    ids = { cuerpo: r.subir(veh.cuerpo), rueda: veh.rueda ? r.subir(veh.rueda) : -1, piloto: veh.piloto ? r.subir(veh.piloto) : -1, estela: veh.estela ? r.subir(veh.estela) : -1 };
    // radio de la rueda (para que gire al ritmo del piso): la mitad del alto de su malla
    let ymin = Infinity, ymax = -Infinity;
    if (veh.rueda) for (let i = 1; i < veh.rueda.pos.length; i += 3) { ymin = Math.min(ymin, veh.rueda.pos[i]); ymax = Math.max(ymax, veh.rueda.pos[i]); }
    veh.radioRueda = Math.max(0.15, (ymax - ymin) / 2 || 0.33);
  }
  subirVehiculo();
  let s0 = ciudad.salida;
  let e = crearEstado(tipo, { x: s0.x, z: s0.z, rumbo: s0.rumbo });
  const entorno = { cajas: cajasCuadro, limites: ciudad.limites, topes: ciudad.topes, rampas: Array.isArray(ciudad.rampas) ? ciudad.rampas : undefined, superficie: typeof ciudad.superficie === 'function' ? ciudad.superficie : undefined, ola: typeof ciudad.ola === 'function' ? ciudad.ola : undefined };
  // el entorno de ella a pie: lo mismo sólido que para el vehículo, más la huella del vehículo estacionado; el mar no se pisa
  const costaDe = ciudad.costa === 'der' || ciudad.costa === 'izq' ? ciudad.costa : null;
  const aguaPie = costaDe && typeof ciudad.proyectar === 'function' && Number.isFinite(ciudad.aguaD)
    ? (x, z) => { const q = ciudad.proyectar(x, z); if (!q || !Number.isFinite(q.lado)) return false; return (costaDe === 'der' ? q.lado : -q.lado) > ciudad.aguaD - 2 && q.s > fin(ciudad.aguaS0) - 100; }
    : null;
  const banquetas = Array.isArray(ciudad.banquetas) ? ciudad.banquetas : [];
  const altoPie = (x, z) => { for (let i = 0; i < banquetas.length; i++) { const b = banquetas[i]; if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) return ALTO_BANQUETA; } return 0; };
  const huella = []; // círculos del vehículo estacionado (a-pie.js: huellaVehiculo)
  // en carretera, un tope suave para no alejarse caminando del camino (a-pie.js: LADO_MAX); junto a las pirámides hay más espacio, y si
  // se bajó lejos del camino, el tope se recorre hasta donde dejó el vehículo
  const ruinasS0 = ciudad.ruinas && ciudad.ruinas.estacionamiento ? ciudad.ruinas.estacionamiento.s0 - 150 : Infinity;
  const caminoPie = ciudad.tipo === 'carretera' && typeof ciudad.proyectar === 'function'
    ? { proyectar: ciudad.proyectar, ladoVeh: 0, max(s) { return Math.max(s >= ruinasS0 ? LADO_RUINAS : aPie.LADO_MAX, this.ladoVeh + 8); } }
    : null;
  const entornoPie = { cajas: cajasCuadro, circulos: huella, limites: ciudad.limites, agua: aguaPie, altoEn: banquetas.length ? altoPie : null, camino: caminoPie };
  const cam = crearCamaraManejo();
  const camVer = crearCamaraManejo(); // la de «solo ver»: siempre en tercera persona, detrás de quien va corriendo
  let seguirFn = null, seguido = null, focoX = 0, focoZ = 0, propio = true;
  const motor = { actual: crearMotor(tipo), claxon: crearClaxon(tipo) };

  // ---------------------------------------------------------------- objetos por cuadro (se reutilizan: nada de basura por cuadro)
  const mFlama = new Float32Array(16), mEspV = new Float32Array(16), mEspP = new Float32Array(16);
  // la excursionista: sus 9 partes se suben una sola vez (perezoso) y sus matrices y objetos se reutilizan (nada de basura por cuadro)
  // quién maneja: el excursionista o la excursionista (mismo esqueleto y poses). Cada figura se sube una vez y se guarda por si regresa.
  const figuras = {};
  let viajera = crearViajera({ reducir, quien: op.quien });
  figuras[viajera.quien] = { viajera, ids: null };
  let idsViaj = null;
  const mViaj = Array.from({ length: 10 }, () => new Float32Array(16)), oViaj = mViaj.map(() => ({ id: -1, programa: 'solido', modelo: null, alfa: 1 }));
  const mAnc = new Float32Array(16), mAnc2 = new Float32Array(16), mGiroAnc = new Float32Array(16), mSombraPie = new Float32Array(16);
  const optPose = { modo: 'pie', sube: 1, trota: false, giro: 0 };
  const cuerpo = aPie.crearCuerpoPie(), entPie = { acel: 0, freno: 0, giro: 0, trotar: false }, jTransito = { x: 0, z: 0, y: 0, rumbo: 0, v: 0 }, jRevisar = { x: 0, z: 0, v: 0 };
  const ENT_PARADA = Object.freeze({ acel: 0, freno: 0, giro: 0, mano: true }), aF = [0, 0], ptA = { x: 0, z: 0 };
  let trotaBtn = false, puedeBajarAhora = false, puedeSubirAhora = false;
  function subirViajera() {
    if (idsViaj) return;
    idsViaj = figuras[viajera.quien].ids = viajera.partes.map((pt) => r.subir(pt.malla));
  }
  const mVeh = new Float32Array(16), mTmp = new Float32Array(16), mSombra = new Float32Array(16), mPozaPropia = new Float32Array(16), mBase = new Float32Array(16), mEstela = new Float32Array(16);
  // personas de las banquetas: 6 variantes de ropa, cada una con su cuerpo y UNA pierna que se dibuja dos veces
  const glPersona = [], matsPersona = [];
  if (peatones) for (let k = 0; k < 6; k++) { const p = mallaPersona(k); glPersona.push({ p, cuerpo: r.subir(p.cuerpo), pierna: r.subir(p.pierna) }); }
  // delfines y tortugas del mar: una malla por especie, cada animal con su matriz (se reutiliza)
  const glFauna = fauna ? { delfin: r.subir(mallaDelfin()), tortuga: r.subir(mallaTortuga()) } : null, matsFauna = [];
  /** Estela de espuma detrás de una lancha o moto acuática: nace en la popa y crece con la velocidad (k de 0 a 1). */
  function ponerEstela(id, v, x, z, rumbo, k, destino) {
    if (!(id >= 0) || !(k > 0.04)) return;
    m4.componer({ t: [0, 0, v.largo * 0.42], e: [v.ancho * (1.1 + 0.9 * k), 1, v.largo * (0.7 + 1.5 * k)] }, mTmp);
    m4.componer({ t: [x, 0, z], ry: rumbo }, mBase);
    m4.multiplicar(mBase, mTmp, destino);
    // espuma translúcida pegada al agua (más marcada entre más rápido): deja ver el mar debajo
    objetos.push({ id, programa: 'solido', modelo: destino, alfa: 0.18 + 0.37 * Math.min(1, k), decal: true });
  }
  const mRuedas = [0, 1, 2, 3].map(() => new Float32Array(16));
  const mFocos = focos.map(() => new Float32Array(16));
  focos.forEach((f, i) => m4.trasladar(f.x, f.y, f.z, mFocos[i]));
  // autos del tránsito, rivales y amigos en línea: cada malla (tipo + color) se sube una sola vez y la comparten los autos iguales; las
  // matrices son por lugar en el arreglo. Así un amigo que sale de la sala o cambia de vehículo no se queda con la malla de otro.
  const mallasAuto = new Map(), matsAuto = [];
  function glAuto(a) {
    const clave = `${a.tipo}|${a.color}`;
    let g = mallasAuto.get(clave);
    if (!g) {
      const v = mallaVehiculo(a.tipo, { color: a.color });
      g = { v, cuerpo: r.subir(v.cuerpo), rueda: v.rueda ? r.subir(v.rueda) : -1, piloto: v.piloto ? r.subir(v.piloto) : -1, estela: v.estela ? r.subir(v.estela) : -1 };
      mallasAuto.set(clave, g);
    }
    return g;
  }
  /** La malla (medidas y ojo) de un vehículo del tránsito o de otra persona: para la cámara de «solo ver». */
  const mallaDe = (a) => (a && a.tipo ? glAuto(a).v : veh);
  const matAuto = (i) => matsAuto[i] || (matsAuto[i] = { m: new Float32Array(16), ruedas: [0, 1, 2, 3].map(() => new Float32Array(16)), sombra: new Float32Array(16), estela: new Float32Array(16) });
  // aventón: personas sentadas (cuerpo y piernas dobladas); las mallas se suben la primera vez que alguien se sube
  const glSentada = new Map(), matsSentada = [];
  let pasajerosFn = null;
  let fotoFn = null; // foto del recuerdo (paradas): se lee el lienzo justo después de dibujar, cuando WebGL todavía tiene la imagen
  function glDeSentada(k) {
    const t = (((k | 0) % 6) + 6) % 6;
    let g = glSentada.get(t);
    if (!g) { const p = mallaPersona(t); g = { p, cuerpo: r.subir(p.cuerpo), pierna: r.subir(p.pierna), cadera: p.piernas[0] ? p.piernas[0].y : 0.8 }; glSentada.set(t, g); }
    return g;
  }
  const mSentar = new Float32Array(16), mBajar = new Float32Array(16), mCuerpo = new Float32Array(16), mVehP = new Float32Array(16);
  function armarPasajeros() {
    if (!pasajerosFn) return;
    let lista = null;
    try { lista = pasajerosFn(); } catch { lista = null; }
    if (!Array.isArray(lista)) return;
    let i = 0;
    for (const q of lista) {
      if (!q || i >= 16) continue;
      const esPropio = q.veh === 'propio';
      const a = esPropio ? e : q.veh;
      if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z)) continue;
      if (esPropio && (!propio || seguido)) continue;
      const tipoV = esPropio ? tipo : a.tipo, asientos = ASIENTOS[tipoV];
      if (!asientos) continue;
      const as = q.k === -1 ? asientos.piloto : asientos.pasajeros[q.k];
      if (!as) continue;
      if (esPropio && q.k === -1 && (cam.modo === 'primera' || aPie.dibujaConductora(tipo))) continue; // en primera persona quien maneja es la cámara; en el carro y la moto, la excursionista (armarConductora)
      if (!esPropio && Math.hypot(a.x - focoX, a.z - focoZ) > 150) continue;
      const g = glDeSentada(q.persona);
      if (g.cuerpo < 0) continue;
      const mt = matsSentada[i] || (matsSentada[i] = { m: new Float32Array(16), p: [new Float32Array(16), new Float32Array(16)] });
      i++;
      // vehículo → asiento (escala) → la cadera de la figura queda sobre el asiento
      if (esPropio) mVehP.set(mVeh);
      else m4.componer({ t: [a.x, fin(a.y), a.z], ry: fin(a.rumbo), rx: reducir ? 0 : fin(a.cabeceo), rz: fin(a.inclinacion) }, mVehP);
      m4.componer({ t: [as.x, as.y, as.z], e: [as.e, as.e, as.e] }, mSentar);
      m4.trasladar(0, -g.cadera, 0, mBajar);
      m4.multiplicar(mVehP, mSentar, mCuerpo);
      m4.multiplicar(mCuerpo, mBajar, mt.m);
      objetos.push({ id: g.cuerpo, programa: 'solido', modelo: mt.m });
      for (let k = 0; k < 2 && k < g.p.piernas.length; k++) {
        const c = g.p.piernas[k];
        m4.componer({ t: [c.x, c.y, c.z], rx: as.pierna }, mTmp);
        m4.multiplicar(mt.m, mTmp, mt.p[k]);
        objetos.push({ id: g.pierna, programa: 'solido', modelo: mt.p[k] });
      }
    }
  }
  const objetos = [];
  let W = 0, H = 0, raf = 0, ultTs = 0, t = 0, pausado = false, destruido = false;
  const previo = { x: 0, z: 0, v: 0, rumbo: 0 };
  const info = { kmh: 0, limite: ciudad.limite, puntos: 100, rpm: 0, marcha: 1, camara: 'tercera', tipo, derrapando: false, choque: 0 };
  let entradaFn = () => ({ acel: 0, freno: 0, giro: 0, mano: false });

  function limiteEn(x, z) {
    if (typeof arbitro.limiteEn === 'function') { const l = arbitro.limiteEn(x, z); if (Number.isFinite(l)) return l; }
    if (ciudad.zonas) for (const zo of ciudad.zonas) if (x >= zo.x0 && x <= zo.x1 && z >= zo.z0 && z <= zo.z1) return zo.limite;
    return ciudad.limite;
  }

  function armarObjetos() {
    objetos.length = 0;
    for (const o of estaticas) objetos.push(o);
    // focos encendidos: solo el color que toca a cada semáforo
    for (let i = 0; i < focos.length; i++) {
      const f = focos[i], cruce = cruces.find((c) => c.id === f.cruce) || { fase: 0 };
      if (colorSemaforo(cruce, f.eje, t) !== f.color) continue;
      objetos.push({ id: idFoco[f.color], programa: 'solido', modelo: mFocos[i], emite: 1 });
      objetos.push({ id: idHalo[f.color], programa: 'solido', modelo: mFocos[i], emite: 1, alfa: 0.3 });
    }
    // luces del árbol de salida (las que la carrera diga que van encendidas)
    if (typeof arbitro.focosEn === 'function') {
      const luces = arbitro.focosEn(t) || [];
      for (let i = 0; i < luces.length; i++) {
        const l = luces[i], id = l && idLuz[l.color];
        if (!(id >= 0) || !Number.isFinite(l.x) || !Number.isFinite(l.z)) continue;
        if (!mLuces[i]) mLuces[i] = new Float32Array(16);
        m4.trasladar(l.x, fin(l.y, 2), l.z, mLuces[i]);
        objetos.push({ id, programa: 'solido', modelo: mLuces[i], emite: 1 });
      }
    }
    // vehículo: posición, rumbo, cabeceo (frenar/acelerar) e inclinación (moto); al «solo ver» no se dibuja (está parado en la salida)
    if (!seguido && propio) armarPropio();
    // tránsito (solo los que están cerca: los lejanos los tapa la niebla)
    armarResto();
    if (fiesta) armarFiesta();
    armarPasajeros();
    armarNoche();
  }
  /** Piñatitas, cohetes, globos, palomitas y confeti de las carreras de fiesta (los lejanos no: la niebla los tapa). */
  function armarFiesta() {
    let n = 0;
    const lejos = (x, z) => Math.hypot(x - focoX, z - focoZ) > niebla.fin;
    const cajasF = fiesta.cajas || [];
    for (let i = 0; i < cajasF.length; i++) {
      const c = cajasF[i];
      if (!c || !c.activa || !Number.isFinite(c.x) || !Number.isFinite(c.z) || lejos(c.x, c.z)) continue;
      // colgada a 1,9 m (el vehículo pasa por debajo y la rompe); gira despacio sobre su mecate
      m4.componer({ t: [c.x, 1.9, c.z], ry: reducir ? 0.6 : t * 0.7 + i * 0.7 }, matF(n));
      objetos.push({ id: idF.pinata[i % 4], programa: 'solido', modelo: matF(n++) });
    }
    for (const p of fiesta.proyectiles || []) {
      if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || lejos(p.x, p.z)) continue;
      const id = p.tipo === 'cohete' ? idF.cohete : idF.globo;
      m4.componer({ t: [p.x, fin(p.y, 1), p.z], ry: fin(p.rumbo), rz: p.tipo === 'cohete' && !reducir ? t * 6 : 0 }, matF(n));
      objetos.push({ id, programa: 'solido', modelo: matF(n++) });
      if (p.tipo === 'cohete') { // chispas de feria atrás del cohete
        m4.componer({ t: [0, 0, 0.75], e: [0.6, 0.6, 0.9] }, mTmp); m4.multiplicar(matF(n - 1), mTmp, matF(n));
        objetos.push({ id: idFlama, programa: 'solido', modelo: matF(n++), emite: 1, alfa: 0.9 });
      }
    }
    for (const q of fiesta.trampas || []) {
      if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z) || lejos(q.x, q.z)) continue;
      const conf = q.tipo === 'confeti', ry = conf && !reducir ? t * 0.4 : fin(q.rumbo);
      m4.componer({ t: [q.x, conf ? 0 : 0.02, q.z], ry }, matF(n));
      objetos.push({ id: conf ? idF.confeti : idF.palomitas, programa: 'solido', modelo: matF(n++) });
    }
  }
  /** Sombrilla de feria abierta sobre el vehículo mientras protege (en el último segundo se ve más clarita, sin parpadear). */
  function ponerEscudo(M, v, escudo, destino) {
    if (!idF || !(escudo > 0)) return;
    const k = Math.max(0.55, Math.min(0.85, v.ancho * 0.42)); // del ancho del vehículo: no tapa el camino
    m4.componer({ t: [0, v.alto + 0.45, 0], e: [k, k, k] }, mTmp);
    m4.multiplicar(M, mTmp, destino);
    objetos.push({ id: idF.sombrilla, programa: 'solido', modelo: destino, alfa: escudo < 1 ? 0.5 + 0.5 * escudo : 1 });
  }
  const mEscudoP = new Float32Array(16);
  const mPiv = new Float32Array(16), mGir = new Float32Array(16), mAux = new Float32Array(16);
  /** Gira la matriz del vehículo `ang` rad alrededor del eje x (o z) que pasa por el punto local (0, py, pz). */
  function girarEn(M, eje, ang, py, pz) {
    m4.componer({ t: [0, py, pz] }, mPiv); m4.multiplicar(M, mPiv, mAux);
    m4.componer(eje === 'x' ? { rx: ang } : { rz: ang }, mGir); m4.multiplicar(mAux, mGir, M);
    m4.componer({ t: [0, -py, -pz] }, mPiv); m4.multiplicar(M, mPiv, mAux); M.set(mAux);
  }
  function armarPropio() {
    m4.componer({ t: [e.x, fin(e.y), e.z], ry: e.rumbo + (reducir ? 0 : fin(e.mareoGiro)), rx: reducir ? 0 : fin(e.cabeceo), rz: fin(e.inclinacion) }, mVeh);
    // trucos de la moto: caballito (sobre la llanta de atrás, +z) y la vuelta del aire (alrededor del centro); con «reducir movimiento», nada gira
    if (!reducir) {
      const cab = fin(e.caballito) * TRUCOS.caballitoAng;
      if (cab > 0.001) girarEn(mVeh, 'x', cab, 0, veh.largo / 2);
      if (fin(e.trucoRx)) girarEn(mVeh, 'x', e.trucoRx, 0.7, 0);
      if (fin(e.trucoRz)) girarEn(mVeh, 'z', e.trucoRz, 0.7, 0);
    }
    const enPrimera = cam.modo === 'primera';
    // en primera persona del carro el cuerpo sigue dibujándose: desde adentro se ve el cofre (el techo queda de espaldas y no se pinta)
    objetos.push({ id: ids.cuerpo, programa: 'solido', modelo: mVeh, brillo: BRILLO_PINTURA });
    if (ids.piloto >= 0 && !enPrimera && !aPie.dibujaConductora(tipo)) objetos.push({ id: ids.piloto, programa: 'solido', modelo: mVeh }); // en el carro y la moto maneja la excursionista (armarConductora)
    const giroRueda = Number.isFinite(e.rodar) ? e.rodar : (e.odometro || 0) / veh.radioRueda;
    if (ids.rueda >= 0) veh.ruedas.forEach((rw, i) => {
      if (i > 3) return;
      m4.componer({ t: [rw.x, rw.y, rw.z], ry: rw.delantera ? fin(e.giroRueda) : 0, rx: -giroRueda }, mTmp);
      m4.multiplicar(mVeh, mTmp, mRuedas[i]);
      objetos.push({ id: ids.rueda, programa: 'solido', modelo: mRuedas[i] });
    });
    m4.componer({ t: [e.x, 0.03, e.z], ry: e.rumbo, e: [veh.ancho * 0.62, 1, veh.largo * 0.58] }, mSombra);
    objetos.push({ id: idSombra, programa: 'sombra', modelo: mSombra });
    if (noche >= 0.04) { objetos.push({ id: idLucesDe(veh), programa: 'solido', modelo: mVeh, emite: 1 }); ponerHalos(veh, mVeh); pozaFaros(e.x, e.z, e.rumbo, veh, mPozaPropia); }
    ponerEstela(ids.estela, veh, e.x, e.z, e.rumbo, fin(e.estela), mEstela);
    if (e.nitroActivo) { // la flama sale de la cola (atrás = +z del vehículo) y, si se permite el movimiento, titila
      const k = reducir ? 1 : 0.85 + 0.3 * Math.abs(Math.sin(t * 37)) + 0.15 * Math.sin(t * 23);
      m4.componer({ t: [0, veh.alto * (veh.agua ? 0.32 : 0.24), veh.largo / 2 + 0.45 * k], e: [1, 1, k] }, mTmp);
      m4.multiplicar(mVeh, mTmp, mFlama);
      objetos.push({ id: idFlama, programa: 'solido', modelo: mFlama, emite: 1, alfa: 0.88 });
    }
    ponerEscudo(mVeh, veh, fin(e.escudo), mEscudoP);
    if (aPie.dibujaConductora(tipo)) armarConductora();
  }
  /** Dibuja las partes de la excursionista (9 y el casco, que solo va en la moto) con la pose ya pedida (`p`) sobre la matriz `ancla`; `alfa` < 1 para el fundido. */
  let cascoVisto = false;
  function ponerViajera(ancla, p, alfa) {
    if (!idsViaj) return;
    const k = p.length - 1; if (p[k] && p[k].id === 'casco') cascoVisto = p[k].visible !== false;
    for (let i = 0; i < p.length && i < idsViaj.length; i++) {
      if (p[i].visible === false) continue; // el casco, fuera de la moto
      m4.multiplicar(ancla, p[i].modelo, mViaj[i]);
      const a = p[i].alfa !== undefined && p[i].alfa < 0.98 ? Math.min(alfa, p[i].alfa) : alfa;
      const o = oViaj[i]; o.id = idsViaj[i]; o.modelo = mViaj[i]; o.alfa = a;
      objetos.push(o);
    }
  }
  /** Ella: sentada al volante, en el gesto de bajar o subir, o de pie y caminando. Se llama con mVeh ya puesta (armarPropio). */
  function armarConductora() {
    subirViajera();
    const fase = cuerpo.fase, prim = cam.modo === 'primera', modo = aPie.modoPose(tipo), T = t;
    if (fase === 'vehiculo') {
      if (prim) return; // en primera persona su cabeza es la cámara
      optPose.modo = modo; optPose.sube = 1; optPose.trota = false; optPose.giro = fin(e.giroRueda) * 5;
      aPie.anclaAsiento(mAnc, mVeh, tipo, 0, -1);
      ponerViajera(mAnc, viajera.pose(T, 0, optPose), 1);
      return;
    }
    if (fase === 'pie') {
      aPie.matrizAPie(cuerpo, mAnc);
      optPose.modo = 'pie'; optPose.sube = 1; optPose.trota = cuerpo.trota; optPose.giro = 0;
      ponerViajera(mAnc, viajera.pose(T, Math.min(1, Math.abs(fin(cuerpo.vVista, fin(cuerpo.v))) / aPie.V_TROTA), optPose), 1); // en el tope del camino, el paso es lo que avanza
      m4.componer({ t: [cuerpo.x, fin(cuerpo.y) + 0.03, cuerpo.z], e: [0.5, 1, 0.5] }, mSombraPie);
      objetos.push({ id: idSombra, programa: 'sombra', modelo: mSombraPie });
      return;
    }
    // bajando o subiendo
    if (prim) return;
    if (reducir) { // sin gesto: sale sentada (o de pie) con un fundido y aparece de pie (o sentada) sin moverse
      aPie.alfasFundido(fase, cuerpo.gesto, aF);
      if (aF[0] > 0.02) {
        optPose.modo = modo; optPose.sube = 1; optPose.trota = false; optPose.giro = 0;
        aPie.anclaAsiento(mAnc, mVeh, tipo, 0, -1);
        ponerViajera(mAnc, viajera.pose(T, 0, optPose), aF[0] < 0.98 ? aF[0] : 1);
      } else if (aF[1] > 0.02) {
        aPie.matrizAPie(cuerpo, mAnc);
        optPose.modo = 'pie'; optPose.sube = 1; optPose.trota = false; optPose.giro = 0;
        ponerViajera(mAnc, viajera.pose(T, 0, optPose), aF[1] < 0.98 ? aF[1] : 1);
      }
      return;
    }
    const bajando = fase === 'bajando', g = aPie.easeOut(cuerpo.gesto), f = bajando ? g : 1 - g;
    aPie.anclaAsiento(mAnc, mVeh, tipo, f, cuerpo.lado);
    if (!bajando) { // sube: viene caminando desde donde estaba hasta la puerta, y se voltea hacia donde mira el vehículo
      aPie.aMundo(e, cuerpo.lado * aPie.ladoBajar(tipo), aPie.ASIENTO_PROPIO[tipo].z, ptA);
      m4.componer({ ry: aPie.difAng(e.rumbo, cuerpo.rumbo0) * f }, mGiroAnc);
      m4.multiplicar(mAnc, mGiroAnc, mAnc2);
      mAnc2[12] += (cuerpo.x0 - ptA.x) * f; mAnc2[14] += (cuerpo.z0 - ptA.z) * f;
      optPose.modo = modo; optPose.sube = 1 - f; optPose.trota = false; optPose.giro = 0;
      ponerViajera(mAnc2, viajera.pose(T, 0, optPose), 1);
    } else {
      optPose.modo = modo; optPose.sube = 1 - f; optPose.trota = false; optPose.giro = 0;
      ponerViajera(mAnc, viajera.pose(T, 0, optPose), 1);
    }
  }
  function armarResto() {
    if (trafico) {
      trafico.autos.forEach((a, i) => {
        if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z) || Math.hypot(a.x - focoX, a.z - focoZ) > niebla.fin) return;
        const g = glAuto(a), mt = matAuto(i);
        if (g.cuerpo < 0) return;
        // los rivales traen inclinación (moto) y cabeceo de su física; los autos del tránsito no
        m4.componer({ t: [a.x, fin(a.y), a.z], ry: fin(a.rumbo) + (reducir ? 0 : fin(a.mareoGiro)), rx: reducir ? 0 : fin(a.cabeceo), rz: fin(a.inclinacion) }, mt.m);
        objetos.push({ id: g.cuerpo, programa: 'solido', modelo: mt.m, brillo: BRILLO_PINTURA });
        if (g.piloto >= 0 && !a.aPie) objetos.push({ id: g.piloto, programa: 'solido', modelo: mt.m }); // a pie: estacionado, sin nadie al volante
        const giro = fin(a.rodar, 0);
        for (let k = 0; g.rueda >= 0 && k < 4 && k < g.v.ruedas.length; k++) {
          const rw = g.v.ruedas[k];
          m4.componer({ t: [rw.x, rw.y, rw.z], ry: rw.delantera ? fin(a.giroRueda) : 0, rx: -giro }, mTmp);
          m4.multiplicar(mt.m, mTmp, mt.ruedas[k]);
          objetos.push({ id: g.rueda, programa: 'solido', modelo: mt.ruedas[k] });
        }
        m4.componer({ t: [a.x, 0.03, a.z], ry: fin(a.rumbo), e: [g.v.ancho * 0.62, 1, g.v.largo * 0.58] }, mt.sombra);
        objetos.push({ id: idSombra, programa: 'sombra', modelo: mt.sombra });
        if (noche >= 0.04 && Math.hypot(a.x - focoX, a.z - focoZ) < R_FAROS) {
          objetos.push({ id: idLucesDe(g.v), programa: 'solido', modelo: mt.m, emite: 1 });
          ponerHalos(g.v, mt.m);
          pozaFaros(a.x, a.z, fin(a.rumbo), g.v, mt.poza || (mt.poza = new Float32Array(16)));
        }
        if (g.estela >= 0) ponerEstela(g.estela, g.v, a.x, a.z, fin(a.rumbo), Math.min(1, Math.abs(fin(a.v)) / (VEHICULOS[a.tipo] ? VEHICULOS[a.tipo].vMax : 25)), mt.estela);
        if (fiesta) { // chile turbo (flama) y sombrilla de los rivales
          if (a.nitroActivo) { m4.componer({ t: [0, g.v.alto * (g.v.agua ? 0.32 : 0.24), g.v.largo / 2 + 0.45] }, mTmp); m4.multiplicar(mt.m, mTmp, mt.flama || (mt.flama = new Float32Array(16))); objetos.push({ id: idFlama, programa: 'solido', modelo: mt.flama, emite: 1, alfa: 0.88 }); }
          ponerEscudo(mt.m, g.v, fin(a.escudo), mt.escudo || (mt.escudo = new Float32Array(16)));
        }
      });
    }
    // personas de las banquetas (solo las cercanas): el cuerpo y las dos piernas dando el paso
    if (peatones) {
      const lista = peatones.personas;
      for (let i = 0; i < lista.length; i++) {
        const q = lista[i];
        if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z)) continue;
        const d = Math.hypot(q.x - focoX, q.z - focoZ);
        if (d > 150) continue;
        const g = glPersona[(((q.tipo | 0) % 6) + 6) % 6];
        if (!g || g.cuerpo < 0) continue;
        const mt = matsPersona[i] || (matsPersona[i] = { m: new Float32Array(16), p: [new Float32Array(16), new Float32Array(16)], s: new Float32Array(16) });
        const sal = fin(q.saluda), y = fin(q.y) + ALTO_BANQUETA + (reducir ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, sal))) * 0.07);
        m4.componer({ t: [q.x, y, q.z], ry: fin(q.rumbo) }, mt.m);
        objetos.push({ id: g.cuerpo, programa: 'solido', modelo: mt.m });
        const zancada = q.quieta ? 0 : Math.sin(fin(q.fase)) * 0.5;
        for (let k = 0; k < 2 && k < g.p.piernas.length; k++) {
          const c = g.p.piernas[k];
          m4.componer({ t: [c.x, c.y, c.z], rx: k ? -zancada : zancada }, mTmp);
          m4.multiplicar(mt.m, mTmp, mt.p[k]);
          objetos.push({ id: g.pierna, programa: 'solido', modelo: mt.p[k] });
        }
        if (d < 70) { m4.componer({ t: [q.x, fin(q.y) + ALTO_BANQUETA + 0.03, q.z], e: [0.5, 1, 0.5] }, mt.s); objetos.push({ id: idSombra, programa: 'sombra', modelo: mt.s }); }
      }
    }
    // delfines y tortugas (solo los cercanos)
    if (fauna) {
      const lista = fauna.animales;
      for (let i = 0; i < lista.length; i++) {
        const a = lista[i];
        if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z) || Math.hypot(a.x - focoX, a.z - focoZ) > 150) continue;
        const id = glFauna[a.tipo];
        if (!(id >= 0)) continue;
        const mt = matsFauna[i] || (matsFauna[i] = new Float32Array(16));
        m4.componer({ t: [a.x, fin(a.y), a.z], ry: fin(a.rumbo), rx: reducir ? 0 : fin(a.cabeceo), rz: reducir ? 0 : fin(a.alabeo) }, mt);
        objetos.push({ id, programa: 'solido', modelo: mt });
      }
    }
    armarPiesOtros();
    // plumas de la caseta
    plumas.forEach((p, i) => {
      const s = estPluma[i];
      m4.componer({ t: [p.x, fin(p.y, 1), p.z], ry: fin(p.rumbo), rz: s.ang }, s.m);
      objetos.push({ id: idPluma, programa: 'solido', modelo: s.m });
    });
  }

  // En línea, las demás personas que se bajaron de su vehículo (SPEC-manejo-a-pie §«En línea»): la misma excursionista, caminando donde
  // la sala dice que va. Aparece con un fundido de 250 ms y se va en 200 ms (solo opacidad, lo lleva en-linea.js); a lo más las 8 más
  // cercanas a 150 m, 10 partes cada una. Su paso sale de su rapidez (como el de ella) y se desfasa por número para que no marchen igual.
  const MAX_PIES_OTROS = 8, matsPieOtro = [], optPoseOtro = { modo: 'pie', sube: 1, trota: false, giro: 0 };
  function idsFigura(k) {
    if (!figuras[k]) figuras[k] = { viajera: crearViajera({ reducir, quien: k }), ids: null };
    const f = figuras[k];
    if (!f.ids) { f.ids = f.viajera.partes.map((pt) => r.subir(pt.malla)); if (f.viajera === viajera) idsViaj = f.ids; }
    return f;
  }
  const posesOtros = new Map(), vistosOtros = new Set(); // n → su pose (solo de quienes se dibujan; se olvida al dejar de verse)
  function armarPiesOtros() {
    const lista = trafico && trafico.pies;
    if (!lista || !lista.length) { if (posesOtros.size) posesOtros.clear(); return; }
    vistosOtros.clear();
    let i = 0;
    for (const q of lista) {
      if (i >= MAX_PIES_OTROS) break;
      if (!q || !Number.isFinite(q.x) || !Number.isFinite(q.z) || !(q.alfa > 0.02)) continue;
      if (Math.hypot(q.x - focoX, q.z - focoZ) > 150) continue;
      const fg = idsFigura(q.quien === 'ella' ? 'ella' : 'el');
      const mt = matsPieOtro[i] || (matsPieOtro[i] = { anc: new Float32Array(16), m: Array.from({ length: 10 }, () => new Float32Array(16)), o: Array.from({ length: 10 }, () => ({ id: -1, programa: 'solido', modelo: null, alfa: 1 })), s: new Float32Array(16) });
      i++;
      aPie.matrizAPie({ x: q.x, y: fin(q.y), z: q.z, rumbo: fin(q.rumbo) }, mt.anc);
      const v = Math.abs(fin(q.v));
      optPoseOtro.trota = v > (aPie.V_CAMINA + aPie.V_TROTA) / 2;
      // cada persona lleva su propio reloj de paso (pose() guarda el tiempo anterior): con una sola instancia por figura, la mía y la
      // de quien camina con mi misma figura se pisarían (una se congela y la otra corre). Las mallas sí se comparten por figura.
      const pp = posesOtros.get(q.n) || posesOtros.set(q.n, crearViajera({ reducir, quien: fg.viajera.quien })).get(q.n);
      vistosOtros.add(q.n);
      const p = pp.pose(t + (q.n | 0) * 0.37, Math.min(1, v / aPie.V_TROTA), optPoseOtro);
      const alfa = q.alfa < 0.98 ? q.alfa : 1;
      for (let k = 0; k < p.length && k < fg.ids.length && k < 10; k++) {
        if (p[k].visible === false) continue; // el casco: a pie no va
        m4.multiplicar(mt.anc, p[k].modelo, mt.m[k]);
        const o = mt.o[k]; o.id = fg.ids[k]; o.modelo = mt.m[k]; o.alfa = alfa;
        objetos.push(o);
      }
      m4.componer({ t: [q.x, fin(q.y) + 0.03, q.z], e: [0.5, 1, 0.5] }, mt.s);
      objetos.push(alfa < 1 ? { id: idSombra, programa: 'sombra', modelo: mt.s, alfa: SOMBRA_ALFA * alfa } : { id: idSombra, programa: 'sombra', modelo: mt.s });
    }
    for (const n of posesOtros.keys()) if (!vistosOtros.has(n)) posesOtros.delete(n);
  }

  // la pluma sube si un vehículo (el de la persona o uno del tránsito) está a menos de 14 m y va despacio; con «reducir movimiento» salta
  function moverPlumas(dt) {
    if (!plumas.length) return;
    const cerca = (x, z, v, p) => Math.hypot(x - p.x, z - p.z) < 14 && Math.abs(v) < 8;
    plumas.forEach((p, i) => {
      let sube = cerca(e.x, e.z, e.v, p);
      if (!sube && trafico) for (const a of trafico.autos) if (a && cerca(a.x, a.z, a.v, p)) { sube = true; break; }
      const meta = sube ? 1.35 : 0, s = estPluma[i];
      s.ang = reducir ? meta : s.ang + (meta - s.ang) * Math.min(1, dt * 5);
    });
  }

  const Vm = new Float32Array(16), Pm = new Float32Array(16);
  let kNitro = 0;
  // ---------------------------------------------------------------- retrovisor
  // El marco vive en el DOM; su caja se mide en coordenadas de diseño (offset*, que no ven el giro de 90° del modo horizontal) contra las
  // del lienzo, y se pasa a píxeles del lienzo (y desde abajo, como GL). Se mide al prender, al cambiar de tamaño y con medirRetrovisor().
  let espejo = null; const caja3 = { x: 0, y: 0, w: 0, h: 0 }, ojoE = [0, 0, 0], miraE = [0, 0, 0], ARRIBA = [0, 1, 0];
  const offsets = (el) => { let x = 0, y = 0; for (let n = el; n; n = n.offsetParent) { x += n.offsetLeft || 0; y += n.offsetTop || 0; } return [x, y]; };
  function medirEspejo() {
    caja3.w = 0;
    if (!espejo || !espejo.isConnected || W < 1 || H < 1) return;
    const [ex, ey] = offsets(espejo), [lx, ly] = offsets(lienzo);
    const k = lienzo.width / W, w = espejo.offsetWidth, h = espejo.offsetHeight;
    if (!(w > 8 && h > 8)) return;
    const b = 3; // el borde del marco queda fuera del dibujo
    caja3.x = (ex - lx + b) * k; caja3.w = (w - 2 * b) * k; caja3.h = (h - 2 * b) * k;
    caja3.y = lienzo.height - (ey - ly + b) * k - caja3.h;
  }
  function dibujarRetrovisor() {
    if (!(caja3.w > 4)) return;
    // ojo arriba de la cola, mirando hacia atrás y un poco hacia abajo; volteado de izquierda a derecha como un espejo de verdad
    const fx = -Math.sin(e.rumbo), fz = -Math.cos(e.rumbo), atras = veh.largo / 2 + 0.25, alto = fin(e.y) + veh.alto + (veh.agua ? 0.5 : 0.35);
    ojoE[0] = e.x - fx * atras; ojoE[1] = alto; ojoE[2] = e.z - fz * atras;
    miraE[0] = ojoE[0] - fx * 30; miraE[1] = alto - 2.2; miraE[2] = ojoE[2] - fz * 30;
    m4.mirarA(ojoE, miraE, ARRIBA, mEspV);
    m4.perspectiva(0.42, caja3.w / caja3.h, 0.3, 600, mEspP);
    mEspP[0] = -mEspP[0];
    r.dibujar({ vista: mEspV, proyeccion: mEspP, ojo: ojoE, foco: 0, tiempo: t, objetos, recuadro: caja3, espejo: true });
  }
  /** Los objetos de la fiesta: la persona (índice 0) y los rivales, con su avance en la carrera para saber quién va adelante. */
  function pasoFiesta(dt) {
    const est = trafico && typeof trafico.estados === 'function' ? trafico.estados() : [];
    const autos = trafico ? trafico.autos : [];
    const av = typeof arbitro.avance === 'function' ? arbitro.avance(e.x, e.z) : null;
    corredores.length = 1 + est.length;
    corredores[0] = corredores[0] || {}; corredores[0].e = e; corredores[0].progreso = av ? fin(av.s) : 0;
    for (let k = 0; k < est.length; k++) {
      const c = corredores[k + 1] || (corredores[k + 1] = {});
      c.e = est[k]; c.progreso = autos[k] ? fin(autos[k].progreso) : 0;
    }
    return fiesta.paso(dt, corredores, typeof arbitro.corriendo === 'function' ? !!arbitro.corriendo(t) : true);
  }
  // ---------------------------------------------------------------- a pie (SPEC-manejo-a-pie)
  const resBajar = { ok: false, motivo: '', x: 0, z: 0, lado: -1 }, ctxB = { carrera: false, siguiendo: false, ocupado: false };
  function calcularPuedeBajar() {
    if (cuerpo.fase !== 'vehiculo' || !aPie.TIPOS_PIE.includes(tipo)) return false;
    if (!(Math.abs(fin(e.v, 99)) <= aPie.V_BAJAR)) return false; // en marcha: ni se prueba lo demás
    ctxB.carrera = !op.aPie; ctxB.siguiendo = !!seguido || !propio; ctxB.ocupado = typeof op.condicionAPie === 'function' ? !op.condicionAPie() : false; // sin objetos nuevos por cuadro
    return aPie.puedeBajar(e, tipo, entornoPie, ctxB, resBajar).ok;
  }
  /** Un cuadro del cuerpo: el gesto de bajar o subir, o caminar con la entrada de la persona. */
  function pasoCuerpo(dt, entCruda) {
    aPie.huellaVehiculo(e, VEHICULOS[tipo], huella);
    if (cuerpo.fase === 'pie') {
      entPie.acel = fin(entCruda.acel); entPie.freno = fin(entCruda.freno); entPie.giro = fin(entCruda.giro);
      entPie.trotar = !!entCruda.trotar || trotaBtn;
      aPie.paso(cuerpo, entPie, dt, entornoPie);
    } else if (aPie.avanzarGesto(cuerpo, dt, reducir)) {
      if (reducir) cam.listo = false; // con «reducir movimiento» la cámara cambia de lugar sin deslizarse
    }
  }
  function soltarCuerpo() { if (cuerpo.fase !== 'vehiculo') { aPie.volverAlVehiculo(cuerpo); cam.listo = false; } }
  function cuadro(ts) {
    raf = 0;
    if (destruido || pausado || doc.hidden) return;
    raf = requestAnimationFrame(cuadro);
    const dt = ultTs ? Math.min(0.1, Math.max(0, (ts - ultTs) / 1000)) : 1 / 60;
    if (ultTs && op.calidadAuto !== false && gob.medir((ts - ultTs) / 1000, (ts - ultTs) / 1000) && gob.nivel !== nivelCal) { nivelCal = gob.nivel; r.calidad(nivelCal); }
    ultTs = ts; t += dt;
    const entCruda = entradaFn(dt);
    // a pie, el vehículo queda estacionado (freno de mano) y la entrada de la persona la recibe ella
    const fueraDelVehiculo = cuerpo.fase !== 'vehiculo', andando = cuerpo.fase === 'pie';
    const ent = fueraDelVehiculo ? ENT_PARADA : entCruda;
    previo.x = e.x; previo.z = e.z; previo.v = e.v; previo.rumbo = e.rumbo;
    const jugT = andando ? aPie.jugadorTransito(cuerpo, jTransito) : e; // el tránsito y las personas de las banquetas ven a ELLA caminando
    if (trafico) {
      // al tránsito se le da a quien camina; a la sala en línea (4.º parámetro del puente) siempre el vehículo: ahí sigue estacionado
      trafico.paso(dt, jugT, typeof arbitro.corriendo === 'function' ? !!arbitro.corriendo(t) : true, e);
      // las cajas del tránsito se suman a las fijas en el mismo arreglo (sin crear basura cada cuadro)
      cajasCuadro.length = cajasBase.length;
      for (const b of trafico.cajas()) cajasCuadro.push(b);
    }
    paso(e, ent, dt, entorno);
    if (fueraDelVehiculo) pasoCuerpo(dt, entCruda);
    moverPlumas(dt);
    let ev = arbitro.revisar(previo, e, t, dt);
    if (fiesta) {
      const evF = pasoFiesta(dt);
      if (evF && evF.length) ev = ev && ev.length ? ev.concat(evF) : evF.slice(); // objetos reúsa su arreglo de eventos
    }
    if (peatones) {
      peatones.paso(dt, jugT, trafico ? trafico.autos : null);
      let ep = peatones.revisar(andando ? aPie.jugadorRevisar(cuerpo, jRevisar) : e, t);
      if (ep && ep.length) {
        // los puntos de buen conductor son de quien maneja: a pie se muestran los saludos, sin sumar ni restar
        if (andando) ep = ep.map((x) => ({ ...x, puntos: 0 }));
        else if (typeof arbitro.ajustar === 'function') for (const x of ep) if (x && Number.isFinite(x.puntos)) arbitro.ajustar(x.puntos);
        ev = ev && ev.length ? ev.concat(ep) : ep;
      }
    }
    if (fauna) {
      fauna.paso(dt, e, reducir);
      const ef = fauna.revisar(e, t);
      if (ef && ef.length) {
        if (typeof arbitro.ajustar === 'function') for (const x of ef) if (x && Number.isFinite(x.puntos) && x.puntos) arbitro.ajustar(x.puntos);
        ev = ev && ev.length ? ev.concat(ef) : ef;
      }
    }
    if (ev && ev.length && typeof op.alEventos === 'function') op.alEventos(ev);
    if (e.choque > 0.35 && typeof navigator !== 'undefined' && navigator.vibrate && !reducir) { try { navigator.vibrate(18); } catch { /* sin vibrar */ } }
    // «solo ver»: la cámara va detrás del vehículo que se sigue (otra persona de la carrera); si ya no está, vuelve al propio
    let sig = null;
    if (seguirFn) { try { sig = seguirFn(); } catch { sig = null; } }
    if (!(sig && Number.isFinite(sig.x) && Number.isFinite(sig.z) && Number.isFinite(sig.rumbo))) sig = null;
    if (sig !== seguido && (!sig || !seguido || sig.n !== seguido.n)) camVer.listo = false; // otro vehículo: la cámara salta, no viaja
    seguido = sig;
    const foco = seguido || (andando ? cuerpo : e);
    focoX = foco.x; focoZ = foco.z;
    const c = seguido ? pasoCamara(camVer, seguido, mallaDe(seguido), dt, { reducir }) : andando ? pasoCamaraAPie(cam, cuerpo, dt, { reducir }) : pasoCamara(cam, e, veh, dt, { reducir });
    if (seguido || andando || cam.modo === 'tercera') c.ojo = alejarDeCajas(c.ojo, [foco.x, 0, foco.z], cajasBase);
    // fuera del asfalto la cámara tiembla un poquito (no con «reducir movimiento»)
    const vibra = fin(e.vibra);
    if (vibra > 0 && !reducir && !seguido && !andando) { c.ojo[1] += Math.sin(t * 47) * 0.035 * vibra; c.ojo[0] += Math.sin(t * 31) * 0.02 * vibra; }
    // con el nitro la cámara se abre un poco (sensación de velocidad); con «reducir movimiento», no
    kNitro += ((e.nitroActivo && !reducir && !seguido ? 1 : 0) - kNitro) * (1 - Math.exp(-6 * dt));
    c.fov *= 1 + 0.14 * kNitro;
    matrices(c, W / Math.max(1, H), Vm, Pm);
    armarObjetos();
    r.dibujar({ vista: Vm, proyeccion: Pm, ojo: c.ojo, foco: 0, tiempo: t, objetos });
    pintarLluvia(dt);
    if (fotoFn) { const f = fotoFn; fotoFn = null; let url = null; try { url = lienzo.toDataURL('image/jpeg', 0.9); } catch { url = null; } f(url); }
    if (espejo && !seguido) dibujarRetrovisor();
    motor.actual.poner(fin(e.rpm), e.nitroActivo ? 1 : fin(ent.acel), !fueraDelVehiculo); // estacionado y con ella a pie, el motor se calla
    motor.claxon.poner(!!ent.claxon && !seguido && !fueraDelVehiculo);
    if (fiesta) { // el objeto se usa al apretar (no al mantener): un toque = un objeto
      if (ent.objeto && !objetoAntes && !seguido) fiesta.usar(0);
      objetoAntes = !!ent.objeto;
    }
    info.kmh = Math.round(Math.abs(fin(foco.v)) * 3.6); info.siguiendo = seguido ? seguido.n ?? true : null; info.limite = limiteEn(e.x, e.z); info.puntos = arbitro.puntos();
    info.rpm = fin(e.rpm); info.marcha = e.marcha || 1; info.camara = cam.modo; info.tipo = tipo; info.derrapando = !!e.derrapando; info.choque = fin(e.choque);
    info.nitro = fin(e.nitro); info.nitroActivo = !!e.nitroActivo; info.ultimoTruco = e.ultimoTruco || null; info.caballito = fin(e.caballito); info.claxon = !!ent.claxon;
    if (fiesta) { info.objeto = fiesta.inventario(0) || null; info.escudo = fin(e.escudo); info.mareo = fin(e.mareo); info.turbo = fin(e.turbo); }
    info.x = e.x; info.z = e.z; info.rumbo = e.rumbo;
    info.fase = cuerpo.fase; info.aPie = andando; info.trota = andando && cuerpo.trota; info.enTope = andando && !!cuerpo.enTope;
    info.puedeBajar = calcularPuedeBajar(); info.puedeSubir = andando && aPie.puedeSubir(cuerpo, e, tipo);
    info.avance = typeof arbitro.avance === 'function' ? arbitro.avance(e.x, e.z) : null;
    info.carrera = typeof arbitro.estado === 'function' ? arbitro.estado() : null;
    if (typeof op.alCuadro === 'function') op.alCuadro(info);
  }
  function evaluar() {
    const util = !destruido && !pausado && !doc.hidden && W > 0 && H > 0 && !r.perdido();
    if (util && !raf) { ultTs = 0; raf = requestAnimationFrame(cuadro); }
    else if (!util && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (!util) { motor.actual.poner(0, 0, false); motor.claxon.poner(false); }
  }
  function medir() {
    // el tamaño de diseño (no el rectángulo en pantalla): con el juego girado 90° el rectángulo trae ancho y alto cambiados
    const w = Math.floor(contenedor.clientWidth), hh = Math.floor(contenedor.clientHeight);
    if (w === W && hh === H) return;
    W = w; H = hh;
    if (W > 0 && H > 0) r.redimensionar(W, H);
    medirLluvia();
    medirEspejo();
    evaluar();
  }
  const oyentes = [];
  const oir = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); oyentes.push(() => el.removeEventListener(ev, fn, o)); };
  let ro = null;
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(medir); ro.observe(contenedor); } else oir(window, 'resize', medir);
  oir(doc, 'visibilitychange', evaluar);
  const despertarAudio = () => { try { desbloquear(); } catch { /* sin audio */ } };
  oir(doc, 'pointerdown', despertarAudio, { capture: true, passive: true });
  oir(doc, 'keydown', despertarAudio, { capture: true });
  r.alRecuperar(() => { subirVehiculo(); for (const f of Object.values(figuras)) { if (f.ids) for (const id of f.ids) if (id >= 0) r.quitar(id); f.ids = null; } idsViaj = null; evaluar(); }); // las mallas del tránsito las rehace el dibujante (guarda sus datos)
  medir();
  ponerLluvia(clima === 'lluvia');

  return {
    ciudad,
    mundo: ciudad,
    trafico,
    peatones,
    fauna,
    arbitro,
    fijarEntrada(fn) { if (typeof fn === 'function') entradaFn = fn; },
    cambiarCamara() { if (cuerpo.fase === 'pie') return cam.modo; cam.modo = cam.modo === 'tercera' ? 'primera' : 'tercera'; cam.listo = false; return cam.modo; }, // a pie siempre es tercera persona
    camara: () => cam.modo,
    claxon: () => !!info.claxon,
    cambiarVehiculo(nuevo) {
      const n = tipoOk(nuevo);
      if (n === tipo) return tipo;
      soltarCuerpo(); tipo = n; subirVehiculo();
      const v = e; e = crearEstado(tipo, { x: v.x, z: v.z, rumbo: v.rumbo });
      motor.actual.soltar(); motor.actual = crearMotor(tipo); motor.claxon.soltar(); motor.claxon = crearClaxon(tipo); cam.listo = false;
      return tipo;
    },
    tipo: () => tipo,
    tiempo: () => t,
    estado: () => e,
    puntos: () => arbitro.puntos(),
    reiniciar() {
      soltarCuerpo();
      e = crearEstado(tipo, { x: s0.x, z: s0.z, rumbo: s0.rumbo }); cam.listo = false;
      if (trafico && trafico.reiniciar) trafico.reiniciar(e);
      if (typeof arbitro.reiniciar === 'function') arbitro.reiniciar(); // la carrera vuelve a contar desde las amarillas
      if (fiesta) fiesta.reiniciar();
      if (fauna) fauna.reiniciar();
    },
    /** Carreras de fiesta: lo que trae la persona (id del objeto o null) y usarlo (true si había). */
    objeto: () => (fiesta ? fiesta.inventario(0) || null : null),
    usarObjeto: () => (fiesta ? !!fiesta.usar(0) : false),
    fiesta,
    /** Las rampas de la pista (cajas {x0,z0,x1,z1}); vacío si no hay. */
    rampas: () => entorno.rampas || [],
    /** Foto del recuerdo: `fn(dataURL|null)` recibe la imagen del siguiente cuadro (solo el mundo 3D, sin botones). Se queda en el teléfono. */
    foto(fn) { fotoFn = typeof fn === 'function' ? fn : null; },
    /** El retrovisor de las carreras: `el` es su marco en el DOM (ver arriba); null lo apaga. */
    retrovisor(el) { espejo = el && el.nodeType === 1 ? el : null; medirEspejo(); return !!espejo; },
    medirRetrovisor() { medirEspejo(); return { ...caja3 }; },
    /** Aventón: quién va sentado y dónde (ver arriba). `null` lo apaga. */
    pasajeros(fn) { pasajerosFn = typeof fn === 'function' ? fn : null; },
    seguir(fn) { seguirFn = typeof fn === 'function' ? fn : null; if (!seguirFn) { seguido = null; cam.listo = false; } },
    siguiendo: () => seguido,
    /** Dibujar o no el vehículo propio (quien solo mira una carrera no tiene vehículo en la pista). */
    mostrarPropio(v) { propio = v !== false; },
    teletransportar(x, z, rumbo) { soltarCuerpo(); e = crearEstado(tipo, { x, z, rumbo }); cam.listo = false; },
    /** Otro lugar de salida para «reiniciar» (en línea cada quien sale de su lugar de la parrilla). */
    fijarSalida(p) { if (p && Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.rumbo)) s0 = { x: p.x, z: p.z, rumbo: p.rumbo }; },
    /** Punto del mundo → píxeles del contenedor con la cámara del último cuadro (para las etiquetas con apodo). null si queda detrás. */
    aPantalla(x, y, z) {
      const vx = Vm[0] * x + Vm[4] * y + Vm[8] * z + Vm[12], vy = Vm[1] * x + Vm[5] * y + Vm[9] * z + Vm[13];
      const vz = Vm[2] * x + Vm[6] * y + Vm[10] * z + Vm[14], vw = Vm[3] * x + Vm[7] * y + Vm[11] * z + Vm[15];
      const cx = Pm[0] * vx + Pm[4] * vy + Pm[8] * vz + Pm[12] * vw, cy = Pm[1] * vx + Pm[5] * vy + Pm[9] * vz + Pm[13] * vw;
      const cw = Pm[3] * vx + Pm[7] * vy + Pm[11] * vz + Pm[15] * vw;
      if (!(cw > 0.1) || !W || !H) return null;
      return { x: (cx / cw * 0.5 + 0.5) * W, y: (0.5 - cy / cw * 0.5) * H, d: cw };
    },
    reducirMovimiento(v) { reducir = !!v; for (const f of Object.values(figuras)) f.viajera.fijarReducir(reducir); for (const pp of posesOtros.values()) pp.fijarReducir(reducir); },
    /** Cambia quién maneja ('el' | 'ella') al momento: la pose, el gesto de subir y la posición siguen igual (solo cambia la figura). */
    cambiarFigura(q) {
      const k = q === 'ella' ? 'ella' : 'el';
      if (destruido || viajera.quien === k) return false;
      if (!figuras[k]) figuras[k] = { viajera: crearViajera({ reducir, quien: k }), ids: null };
      viajera = figuras[k].viajera; idsViaj = figuras[k].ids;
      return true;
    },
    /** Quién maneja ahora: 'el' o 'ella'. */
    figura: () => viajera.quien,
    /** Solo lectura (para QA): si en el último cuadro se dibujó el casco de la moto. */
    casco: () => cascoVisto,
    /** Bajarse (solo con el vehículo casi parado y si la vista lo permite). true si empezó el gesto. */
    bajar() {
      if (destruido || cuerpo.fase !== 'vehiculo' || !calcularPuedeBajar()) return false;
      aPie.iniciarBajada(cuerpo, e, tipo, resBajar);
      aPie.huellaVehiculo(e, VEHICULOS[tipo], huella);
      if (caminoPie) { const q = ciudad.proyectar(e.x, e.z); caminoPie.ladoVeh = q && Number.isFinite(q.lado) ? Math.abs(q.lado) : 0; }
      subirViajera(); trotaBtn = false;
      if (reducir) cam.listo = false;
      return true;
    },
    /** Subirse (solo a pie y a ≤ 2,2 m del vehículo). true si empezó el gesto. */
    subir() {
      if (destruido || cuerpo.fase !== 'pie' || !aPie.puedeSubir(cuerpo, e, tipo)) return false;
      aPie.iniciarSubida(cuerpo, e); trotaBtn = false;
      return true;
    },
    aPie: () => cuerpo.fase === 'pie',
    faseAPie: () => cuerpo.fase,
    fijarTrote(v) { trotaBtn = !!v; },
    /** Dónde está la persona: ella si va a pie; si no, el vehículo. Siempre { x, z, rumbo, v }. */
    posicion: () => (cuerpo.fase === 'vehiculo' ? e : cuerpo),
    puedeBajar: () => calcularPuedeBajar(),
    puedeSubir: () => cuerpo.fase === 'pie' && aPie.puedeSubir(cuerpo, e, tipo),
    /** Solo lectura (para las pruebas en navegador). */
    cuerpo: () => cuerpo,
    /** Hora del día (0..24) y clima ('despejado' | 'lluvia'): cambian el cielo, la luz, los faroles, los faros y la lluvia al momento. */
    fijarTiempo(o = {}) {
      if (Number.isFinite(o.hora)) hora = ((o.hora % 24) + 24) % 24;
      if (o.clima !== undefined) clima = climaOk(o.clima);
      aplicarTiempo(); ponerLluvia(clima === 'lluvia');
    },
    ambiente: () => ({ hora, clima, noche, lluvia: !!lluviaCv }),
    pausar(v) { pausado = !!v; evaluar(); },
    estadisticas: () => ({ ...r.estadisticas(), objetos: objetos.length, nivel: nivelCal }),
    /** Fija la calidad del dibujo (0..2); deja de probar niveles más altos. */
    calidad(n) { gob.fijar(n); nivelCal = gob.nivel; r.calidad(nivelCal); },
    destruir() {
      if (destruido) return;
      destruido = true;
      if (raf) cancelAnimationFrame(raf);
      motor.actual.soltar(); motor.claxon.soltar();
      if (ro) ro.disconnect();
      for (const f of oyentes) f();
      ponerLluvia(false);
      r.destruir(); lienzo.remove();
    },
  };
}
