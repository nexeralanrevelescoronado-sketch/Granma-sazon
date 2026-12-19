// Manejar: aventón (SPEC-manejo-aventon). Subirse al carro, la moto o la lancha de otra persona que anda en línea.
//
// Cómo se usa: te acercas a alguien (menos de 9 m, los dos casi parados) y aparece «🙋 Pedir aventón a Ana». A Ana le llega la solicitud
// y decide («Sí, súbete» o «Ahora no»; sin contestar, a los 15 s es «ahora no»). Si dice que sí, vas sentada en su vehículo: la cámara la
// sigue, tu carro se queda estacionado donde lo dejaste y no manejas hasta «Bajarme». Al bajarte, tu vehículo te alcanza a un lado del suyo.
// Quien maneja ve a quién lleva y puede bajar a cualquiera. A quien ocultaste no le llega nada tuyo y sus solicitudes se contestan solas.
//
// No guarda nada ni manda datos nuevos: por la sala viajan solo los números de quién va con quién y el asiento (se olvidan al salir).
// Movimiento: solo la tarjeta entra (opacidad y 6 px, 200 ms) y solo si se permite; los botones responden en 120 ms.
import { u } from '../state.js';
import { cupoPasajeros } from '../manejo/vehiculos.js';

const CERCA_M = 9;            // distancia para pedir aventón
const DESPACIO_MS = 1.5;      // los dos casi parados (m/s)
const CONTESTAR_MS = 15000;   // sin respuesta, a los 15 s es «ahora no»
const ESPERAR_MS = 20000;     // quien pide espera hasta 20 s (lo mismo que el servidor)
// cada persona se ve siempre igual (la figura sale de su número en la sala, no de un dato suyo)
const FIGURAS = [3, 5, 1, 2, 4, 0];
export const figuraDe = (n) => FIGURAS[((Math.trunc(n) % FIGURAS.length) + FIGURAS.length) % FIGURAS.length];

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VEH_TU = { deportivo: () => u('tu carro', 'your car'), moto: () => u('tu moto', 'your motorcycle'), lancha: () => u('tu lancha', 'your boat'), motoagua: () => u('tu moto acuática', 'your jet ski') };
const VEH_SU = { deportivo: () => u('su carro', 'their car'), moto: () => u('su moto', 'their motorcycle'), lancha: () => u('su lancha', 'their boat'), motoagua: () => u('su moto acuática', 'their jet ski') };
const vehTu = (t) => (VEH_TU[t] || VEH_TU.deportivo)();
const vehSu = (t) => (VEH_SU[t] || VEH_SU.deportivo)();

/**
 * Lo que sí se puede decidir sin pantalla (se prueba en Node): a quién se le puede pedir aventón ahora mismo.
 * @param {{ yo:number|null, e:{x:number,z:number,v:number}|null, autos:Array, viajes:Array, ocultos?:Set<number>, actual?:number|null }} o
 *   `actual`: a quien ya se le ofrece el botón; sigue ofreciéndose hasta 2 m más lejos (así el botón no parpadea en la orilla).
 * @returns {object|null} el auto más cercano al que se le puede pedir, o null.
 */
export function candidatoAventon({ yo, e, autos, viajes, ocultos = new Set(), actual = null }) {
  if (yo == null || !e || !Number.isFinite(e.x) || !Number.isFinite(e.z) || Math.abs(e.v || 0) > DESPACIO_MS) return null;
  const v = Array.isArray(viajes) ? viajes : [];
  if (v.some((q) => q.n === yo || q.con === yo)) return null;              // ya voy de pasajera, o llevo gente
  let mejor = null, dMejor = CERCA_M;
  for (const a of autos || []) {
    if (!a || !Number.isFinite(a.x) || !Number.isFinite(a.z) || a.n === yo || ocultos.has(a.n)) continue;
    if (Math.abs(a.v || 0) > DESPACIO_MS) continue;
    if (a.aPie) continue;                                                   // se bajó: su vehículo está estacionado, sin nadie que maneje
    if (v.some((q) => q.n === a.n)) continue;                               // ella misma va de pasajera
    if (v.filter((q) => q.con === a.n).length >= cupoPasajeros(a.tipo)) continue; // ya va llena
    const d = Math.hypot(a.x - e.x, a.z - e.z) - (a.n === actual ? 2 : 0);
    if (d <= dMejor) { mejor = a; dMejor = d; }
  }
  return mejor;
}

/** Dónde queda tu vehículo al bajarte: a un lado (a la derecha) del vehículo de quien te llevó, mirando para el mismo lado. */
export function lugarAlBajar(a) {
  const r = Number.isFinite(a.rumbo) ? a.rumbo : 0, lado = a.tipo === 'moto' || a.tipo === 'motoagua' ? 2.2 : 3.4;
  return { x: a.x + Math.cos(r) * lado, z: a.z - Math.sin(r) * lado, rumbo: r };
}

/**
 * @param {{ mj:HTMLElement, escena, cliente, burbuja?(t:string):void, alMontar?(si:boolean):void, ocupada?():boolean }} op  `ocupada`: la persona va a pie (no pide ni acepta aventones)
 * @returns {{ cuadro():void, montado():boolean, destruir():void }}
 */
export function montarAventon({ mj, escena, cliente, burbuja = () => {}, alMontar = () => {}, ocupada = () => false }) {
  const caja = document.createElement('div');
  caja.className = 'mj-aventon';
  caja.innerHTML = `
    <button type="button" class="mj-btn mj-primario mj-av-pedir" data-av="pedir" hidden></button>
    <div class="mj-av-carta" data-av-carta role="alertdialog" aria-modal="false" aria-labelledby="mj-av-t" hidden>
      <p id="mj-av-t" data-av-t></p>
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-primario" data-av="si">${u('Sí, súbete', 'Yes, hop in')}</button>
        <button type="button" class="mj-btn mj-sec" data-av="no">${u('Ahora no', 'Not now')}</button>
      </div>
    </div>
    <div class="mj-av-barra" data-av-voy hidden>
      <p data-av-voy-t></p>
      <button type="button" class="mj-btn mj-sec" data-av="bajarme">${u('Bajarme', 'Get off')}</button>
    </div>
    <div class="mj-av-barra" data-av-llevo hidden>
      <p data-av-llevo-t></p>
      <div class="mj-av-botones" data-av-bajar></div>
    </div>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const btnPedir = $('[data-av="pedir"]'), carta = $('[data-av-carta]'), cartaT = $('[data-av-t]');
  const barraVoy = $('[data-av-voy]'), voyT = $('[data-av-voy-t]'), barraLlevo = $('[data-av-llevo]'), llevoT = $('[data-av-llevo-t]'), cajaBajar = $('[data-av-bajar]');

  let candidato = null, pedidoA = null, tPedido = 0, montado = false, conQuien = null;
  const solicitudes = [];          // quienes me piden aventón (la primera se muestra)
  let tCarta = 0, ocultos = new Set(), tOcultos = 0;

  const info = () => cliente.info();
  const apodoDe = (n) => { const j = (info().jugadores || []).find((x) => x.n === n); return j ? j.apodo : ''; };
  const autoDe = (n) => cliente.autos.find((a) => a.n === n) || null;
  const yo = () => info().yo;
  function leerOcultos() { ocultos = new Set((info().jugadores || []).filter((j) => j.oculto).map((j) => j.n)); }

  // ---- lo que la escena dibuja: cada pasajera en su asiento y, en el carro, también quien maneja
  escena.pasajeros(() => {
    const lista = [], v = cliente.viajes(), mio = yo(), choferes = new Set();
    for (const q of v) {
      if (ocultos.has(q.n) || ocultos.has(q.con)) continue;
      const veh = q.con === mio ? 'propio' : autoDe(q.con);
      if (!veh) continue;
      lista.push({ veh, k: q.k, persona: figuraDe(q.n) });
      if (!choferes.has(q.con)) { choferes.add(q.con); lista.push({ veh, k: -1, persona: figuraDe(q.con) }); }
    }
    return lista;
  });

  // ---- pedir
  function pintarPedir() {
    let txt = '', ver = false, deshab = false;
    if (pedidoA != null) { ver = true; deshab = true; txt = `⏳ ${u(`Esperando a ${apodoDe(pedidoA) || '…'}`, `Waiting for ${apodoDe(pedidoA) || '…'}`)}`; }
    else if (candidato && !montado && carta.hidden) { ver = true; txt = `🙋 ${u(`Pedir aventón a ${candidato.apodo || apodoDe(candidato.n)}`, `Ask ${candidato.apodo || apodoDe(candidato.n)} for a ride`)}`; }
    if (btnPedir.hidden === ver) btnPedir.hidden = !ver;
    if (btnPedir.textContent !== txt) btnPedir.textContent = txt;
    if (btnPedir.disabled !== deshab) btnPedir.disabled = deshab;
  }
  function pedir() {
    if (!candidato || pedidoA != null || montado) return;
    if (!cliente.pedirAventon(candidato.n)) return;
    pedidoA = candidato.n; tPedido = Date.now();
    pintarPedir();
  }

  // ---- contestar (la carta: una a la vez)
  function pintarCarta() {
    const q = solicitudes[0];
    clearTimeout(tCarta);
    if (!q) { if (!carta.hidden) carta.hidden = true; return; }
    const tipo = (info().jugadores || []).find((j) => j.n === yo())?.veh || 'deportivo';
    cartaT.textContent = `🙋 ${u(`${q.apodo} quiere subirse a ${vehTu(tipo)}.`, `${q.apodo} wants to ride in ${vehTu(tipo)}.`)}`;
    carta.hidden = false;
    tCarta = setTimeout(() => contestar(false), Math.max(0, CONTESTAR_MS - (Date.now() - q.t)));
  }
  function contestar(si) {
    const q = solicitudes.shift();
    if (q) cliente.responderAventon(q.n, si && !ocupada()); // con ella a pie su vehículo está vacío: un «sí» tardío se vuelve «no»
    pintarCarta();
  }

  // ---- de pasajera: la cámara sigue a quien maneja; el carro propio no se dibuja ni se maneja
  function aplicar() {
    const m = cliente.monta();
    if (m && !montado) {
      montado = true; conQuien = m.con;
      escena.seguir(() => autoDe(conQuien));
      escena.mostrarPropio(false);
      mj.dataset.pasajero = '1';
      alMontar(true);
    } else if (!m && montado) {
      const a = autoDe(conQuien);
      montado = false; conQuien = null;
      escena.seguir(null);
      escena.mostrarPropio(true);
      if (a) { const p = lugarAlBajar(a); escena.teletransportar(p.x, p.z, p.rumbo); }
      delete mj.dataset.pasajero;
      alMontar(false);
    }
    pintarBarras();
  }
  function pintarBarras() {
    const mio = yo(), v = cliente.viajes();
    if (montado) {
      const a = autoDe(conQuien), t = a ? a.tipo : 'deportivo';
      voyT.textContent = `🚗 ${u(`Vas en ${vehSu(t)} con ${apodoDe(conQuien)}`, `Riding in ${apodoDe(conQuien)}’s ${vehSu(t).replace(/^their /, '')}`)}`;
    }
    if (barraVoy.hidden === montado) barraVoy.hidden = !montado;
    const llevo = v.filter((q) => q.con === mio);
    if (llevo.length) {
      llevoT.textContent = `🚗 ${u('Llevas a', 'Riding with you:')} ${llevo.map((q) => apodoDe(q.n)).join(', ')}`;
      const html = llevo.map((q) => `<button type="button" class="mj-btn mj-sec" data-av-baja="${q.n}">${esc(u(`Bajar a ${apodoDe(q.n)}`, `Drop off ${apodoDe(q.n)}`))}</button>`).join('');
      if (cajaBajar.innerHTML !== html) cajaBajar.innerHTML = html;
    }
    if (barraLlevo.hidden === !!llevo.length) barraLlevo.hidden = !llevo.length;
  }

  const quitar = [
    cliente.on('aventon', (m) => {
      if (!m || solicitudes.some((q) => q.n === m.n)) return;
      if (ocupada()) { cliente.responderAventon(m.n, false); return; } // con la persona a pie, su vehículo está estacionado y vacío: no se sube nadie
      solicitudes.push({ n: m.n, apodo: m.apodo, t: Date.now() });
      if (solicitudes.length === 1) pintarCarta();
    }),
    cliente.on('aventon-no', (m) => {
      if (!m || m.n !== pedidoA) return;
      pedidoA = null; pintarPedir();
      const ap = m.apodo || u('esa persona', 'that person');
      burbuja(m.e === 'lleno' ? u(`Ya no cabe nadie con ${ap}.`, `There’s no room left with ${ap}.`)
        : m.e === 'espera' ? u(`Espera un ratito antes de volver a pedirle a ${ap}.`, `Wait a little before asking ${ap} again.`)
          : m.e ? u(`Ahora no se puede subir con ${ap}.`, `You can’t ride with ${ap} right now.`)
            : u(`${ap} dice que ahora no. ¡Será otro día!`, `${ap} says not now. Maybe another time!`));
    }),
    cliente.on('sube', (m) => {
      const mio = yo();
      if (m.n === mio) { pedidoA = null; burbuja(u(`¡Te subiste con ${apodoDe(m.con)}!`, `You hopped in with ${apodoDe(m.con)}!`)); }
      else if (m.con === mio) burbuja(u(`${apodoDe(m.n)} se subió contigo.`, `${apodoDe(m.n)} hopped in with you.`));
      const k = solicitudes.findIndex((q) => q.n === m.n); if (k >= 0) { solicitudes.splice(k, 1); pintarCarta(); }
      aplicar(); pintarPedir();
    }),
    cliente.on('baja', (m) => {
      const mio = yo();
      if (m.n === mio) burbuja(u('Te bajaste. ¡Gracias por el aventón!', 'You got off. Thanks for the ride!'));
      else if (m.con === mio) burbuja(u(`${apodoDe(m.n)} se bajó.`, `${apodoDe(m.n)} got off.`));
      aplicar();
    }),
    cliente.on('sale', (m) => {
      const k = solicitudes.findIndex((q) => q.n === m.n); if (k >= 0) { solicitudes.splice(k, 1); pintarCarta(); }
      if (m.n === pedidoA) { pedidoA = null; pintarPedir(); }
      aplicar();
    }),
    cliente.on('bienvenida', () => { solicitudes.length = 0; pedidoA = null; pintarCarta(); aplicar(); }),
    cliente.on('estado', (s) => { if (s !== 'conectado') { solicitudes.length = 0; pedidoA = null; pintarCarta(); pintarPedir(); aplicar(); } }),
  ];

  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const av = b.dataset.av;
    if (av === 'pedir') pedir();
    else if (av === 'si') contestar(true);
    else if (av === 'no') contestar(false);
    else if (av === 'bajarme') cliente.bajar();
    else if (b.dataset.avBaja) cliente.bajar(Number(b.dataset.avBaja));
  }
  caja.addEventListener('click', alClic);

  function cuadro() {
    const T = Date.now();
    if (T - tOcultos > 1000) { tOcultos = T; leerOcultos(); }
    if (pedidoA != null && T - tPedido > ESPERAR_MS) pedidoA = null;
    const e = escena.estado();
    const c = montado || ocupada() ? null : candidatoAventon({ yo: yo(), e, autos: cliente.autos, viajes: cliente.viajes(), ocultos, actual: candidato ? candidato.n : null });
    if ((c && c.n) !== (candidato && candidato.n)) candidato = c;
    pintarPedir();
  }

  return {
    cuadro,
    montado: () => montado,
    destruir() {
      for (const q of quitar) { try { q(); } catch { /* ya */ } }
      clearTimeout(tCarta);
      caja.removeEventListener('click', alClic);
      escena.pasajeros(null);
      if (montado) { escena.seguir(null); escena.mostrarPropio(true); delete mj.dataset.pasajero; alMontar(false); }
      caja.remove();
    },
  };
}
