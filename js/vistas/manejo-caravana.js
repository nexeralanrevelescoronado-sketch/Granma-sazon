// Manejar: ir en caravana (SPEC-manejo-caravana). «Vámonos juntos a tal lugar» con quien anda en línea.
//
// Cómo se usa: junto a los saludos está «🚗 Caravana». Se abre «¿A dónde vamos?» con las paradas del lugar (el puesto de tacos, el mirador,
// el muelle…) y su distancia; al elegir una, armas la caravana y la guías. A las demás les llega «Ana arma una caravana al 🌮 Puesto de
// tacos. ¿La sigues?» («Seguir» o «Ahora no»; sin contestar, a los 15 s se cierra sola). Quien va en la caravana ve arriba una barra con el
// destino, una flecha que apunta hacia allá, los metros que faltan y en qué lugar va («vas 2.º de 3»); en el destino flota un banderín.
// Al llegar: «¡Llegaste!» y, cuando están todas, «¡Llegó toda la caravana!». Quien guía puede cambiar el destino, quitar a alguien o
// terminarla; quien sigue la deja cuando quiere. Quien va de pasajera (aventón) va en la caravana de quien maneja.
// A quien ocultaste no le ves sus caravanas y, si te seguía, sale de la tuya.
//
// Datos: por la sala viaja solo la clave del destino y quién sigue a quién (por número); se olvida al terminar o al salir.
// Movimiento: solo entran la invitación, la barra y la hoja (opacidad y 6-8 px, 200-220 ms) y solo si se permite; la flecha sigue al
// vehículo (no se anima sola); los botones responden en 120 ms.
import { u } from '../state.js';
import { tipoDe } from '../manejo/paradas.js';
import { rumboHacia, distancia, textoMetros, ordinal, posiciones, ordenCaravana, llegaronTodas, destinos, RADIO_LLEGADA } from '../manejo/caravana.js';

const CONTESTAR_MS = 15000;   // la invitación se cierra sola a los 15 s
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idioma = () => u('es', 'en');

/**
 * @param {{ mj:HTMLElement, escena, paradas:Array, cliente, capa, burbuja?(t:string):void, marca?():string|null, alAbrir?(si:boolean):void }} op
 * `marca()`: la parada de tu mandado de Granma (se señala con 📦 en los destinos).
 * @returns {{ cuadro():void, destruir():void }}
 */
export function montarCaravana({ mj, escena, paradas, cliente, capa, burbuja = () => {}, marca = () => null, alAbrir = () => {} }) {
  const porId = new Map((paradas || []).map((p) => [p.id, p]));
  const destinoDe = (id) => porId.get(id) || null;
  const nombreDestino = (id) => { const p = destinoDe(id), t = p && tipoDe(p.tipo); return t ? `${t.icono} ${u(t.nombre.es, t.nombre.en)}` : `🚩 ${u('un lugar', 'a place')}`; };

  // ---- el botón, junto a los saludos (así se acomoda solo en teléfono y en computadora)
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mj-btn mj-car-btn';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  btn.innerHTML = `<span aria-hidden="true">🚗</span> ${u('Caravana', 'Convoy')}`;
  const gestos = mj.querySelector('.mj-gestos');
  if (gestos) gestos.appendChild(btn);

  const caja = document.createElement('div');
  caja.className = 'mj-caravana';
  caja.innerHTML = `
    <div class="mj-car-arriba">
    <div class="mj-car-carta" data-car-carta role="alertdialog" aria-modal="false" aria-labelledby="mj-car-ct" hidden>
      <p id="mj-car-ct" data-car-ct></p>
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-primario" data-car="seguir">${u('Seguir', 'Follow')}</button>
        <button type="button" class="mj-btn mj-sec" data-car="no">${u('Ahora no', 'Not now')}</button>
      </div>
    </div>
    <div class="mj-car-barra" data-car-barra role="group" aria-label="${u('Caravana', 'Convoy')}" hidden>
      <span class="mj-car-flecha" data-car-flecha aria-hidden="true"><i></i></span>
      <p data-car-bt aria-live="polite"></p>
      <button type="button" class="mj-btn mj-sec" data-car="salir"></button>
    </div>
    </div>
    <div class="mj-etiquetas" aria-hidden="true"><span class="mj-etq mj-car-meta" data-car-meta hidden></span></div>
    <div class="mj-pa-fondo" data-car-fondo hidden></div>
    <section class="mj-pa-hoja mj-car-hoja" data-car-hoja role="dialog" aria-modal="true" aria-labelledby="mj-car-ht" hidden>
      <header class="mj-pa-cabeza">
        <h2 id="mj-car-ht" data-car-ht></h2>
        <button type="button" class="mj-btn mj-icono" data-car="cerrar" aria-label="${u('Volver al camino', 'Back to the road')}">✕</button>
      </header>
      <p class="mj-pa-granma" data-car-granma></p>
      <div data-car-cuerpo></div>
      <p class="mj-pa-nota">${u('Solo se comparte a dónde va la caravana y quién la sigue. Se olvida al terminar.', 'Only where the convoy is going and who follows it is shared. It’s forgotten when it ends.')}</p>
    </section>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const carta = $('[data-car-carta]'), cartaT = $('[data-car-ct]'), barra = $('[data-car-barra]'), barraT = $('[data-car-bt]'), flecha = $('[data-car-flecha]');
  const btnSalir = $('[data-car="salir"]'), meta = $('[data-car-meta]'), fondo = $('[data-car-fondo]'), hoja = $('[data-car-hoja]');
  const hojaT = $('[data-car-ht]'), hojaG = $('[data-car-granma]'), hojaC = $('[data-car-cuerpo]');
  // la invitación y la barra van arriba al centro, apiladas con el mandado de Granma (si la pantalla tiene ese lugar)
  const arriba = $('.mj-car-arriba'), centro = mj.querySelector('[data-centro]');
  if (centro) centro.appendChild(arriba);

  const invitaciones = [];     // caravanas que me invitan (la primera se muestra)
  const yaInvito = new Set();  // «lider:destino» que ya vi (no se repite la misma invitación)
  let tCarta = 0, abierta = false, volverA = null, ocultos = new Set(), tOcultos = 0, tHoja = 0;
  let llegue = '', llegaron = '';   // «lider:destino» en que ya se avisó la llegada (mía y de todas)
  let ultBarra = '', ultAng = NaN, enLaDe = null;   // enLaDe: de quién era la caravana en que iba (para avisar si termina)

  const info = () => cliente.info();
  const yo = () => info().yo;
  const apodoDe = (n) => { const j = (info().jugadores || []).find((x) => x.n === n); return j ? j.apodo : ''; };
  function leerOcultos() { ocultos = new Set((info().jugadores || []).filter((j) => j.oculto).map((j) => j.n)); }
  // dónde voy yo: a pie, ella (no el vehículo estacionado); si no, el vehículo. Así la flecha, los metros y el «ya llegaste» siguen a quien
  // camina. Las demás personas que van a pie también se cuentan donde caminan (`cliente.pies`, la sala manda su posición a pie).
  const aqui = () => (escena.posicion ? escena.posicion() : escena.estado());
  function propio() {
    const m = cliente.monta();
    if (m) { const a = cliente.autos.find((x) => x.n === m.con); return a || null; }
    return aqui();
  }
  const posDe = () => posiciones({ yo: yo(), propio: aqui(), autos: cliente.autos.filter((a) => !ocultos.has(a.n)), viajes: cliente.viajes(), pies: (cliente.pies || []).filter((q) => !ocultos.has(q.n)) });

  // ---- la invitación (una a la vez)
  function pintarCarta() {
    clearTimeout(tCarta);
    while (invitaciones.length && !vigente(invitaciones[0])) invitaciones.shift();
    const q = invitaciones[0];
    if (!q || abierta) { if (!carta.hidden) carta.hidden = true; return; }
    cartaT.textContent = `🚗 ${u(`${apodoDe(q.lider)} arma una caravana a ${nombreDestino(q.destino)}. ¿La sigues?`, `${apodoDe(q.lider)} is leading a convoy to ${nombreDestino(q.destino)}. Will you follow?`)}`;
    if (carta.hidden) carta.hidden = false;
    tCarta = setTimeout(() => contestar(false), Math.max(0, CONTESTAR_MS - (Date.now() - q.t)));
  }
  function vigente(q) {
    const c = cliente.caravanas().find((x) => x.lider === q.lider);
    return !!c && c.destino === q.destino && !cliente.miCaravana() && !ocultos.has(q.lider) && !cliente.monta();
  }
  function contestar(si) {
    const q = invitaciones.shift();
    if (q && si) cliente.unirseCaravana(q.lider);
    pintarCarta();
  }
  function invitar(c) {
    const clave = `${c.lider}:${c.destino}`;
    if (c.lider === yo() || yaInvito.has(clave) || !destinoDe(c.destino)) return;
    yaInvito.add(clave);
    const q = { lider: c.lider, destino: c.destino, t: Date.now() };
    if (!vigente(q)) return;
    const k = invitaciones.findIndex((x) => x.lider === c.lider);
    if (k >= 0) invitaciones.splice(k, 1);
    invitaciones.push(q);
    pintarCarta();
  }

  // ---- la hoja «¿A dónde vamos?»
  function pintarHoja() {
    const mia = cliente.miCaravana(), e = propio();
    const guio = !!(mia && mia.guio);
    hojaT.textContent = guio ? u('Tu caravana', 'Your convoy') : u('¿A dónde vamos?', 'Where are we going?');
    hojaG.textContent = `👵 ${guio ? u('Si cambias de idea, elige otro destino y te siguen para allá.', 'If you change your mind, pick another place and they’ll follow you there.')
      : u('Elige un lugar y quien quiera te sigue. ¡Juntitos se llega mejor, mijo!', 'Pick a place and whoever wants can follow you. It’s better to get there together, mijo!')}`;
    let html = '';
    if (guio) {
      const van = mia.miembros.filter((n) => !ocultos.has(n));
      html += `<h3 class="mj-pa-sub">${u('Te siguen', 'Following you')}</h3>`;
      html += van.length
        ? `<ul class="mj-car-lista">${van.map((n) => `<li><span>${esc(apodoDe(n))}</span><button type="button" class="mj-btn mj-sec" data-car-quitar="${n}">${esc(u('Quitar', 'Remove'))}<span class="solo-lector"> ${esc(apodoDe(n))}</span></button></li>`).join('')}</ul>`
        : `<p class="mj-tenue">${u('Todavía nadie. Les llegó tu invitación.', 'No one yet. Your invite went out.')}</p>`;
    } else {
      const otras = cliente.caravanas().filter((c) => c.lider !== yo() && !ocultos.has(c.lider) && destinoDe(c.destino));
      if (otras.length && !cliente.monta()) {
        html += `<h3 class="mj-pa-sub">${u('Caravanas de aquí', 'Convoys here')}</h3><ul class="mj-car-lista">${otras.map((c) => {
          const sigo = mia && mia.lider === c.lider;
          return `<li><span>${esc(apodoDe(c.lider))} → ${esc(nombreDestino(c.destino))}</span>${sigo ? `<b>✓ ${esc(u('La sigues', 'Following'))}</b>` : `<button type="button" class="mj-btn mj-primario" data-car-unir="${c.lider}">${esc(u('Seguir', 'Follow'))}<span class="solo-lector"> ${esc(apodoDe(c.lider))}</span></button>`}</li>`;
        }).join('')}</ul>`;
      }
    }
    if (!cliente.monta()) {
      html += `<h3 class="mj-pa-sub">${guio ? u('Cambiar el destino', 'Change the destination') : u('Armar una caravana', 'Lead a convoy')}</h3>`;
      html += `<ul class="mj-car-destinos">${destinos(paradas, e).map((p) => {
        const actual = guio && mia.destino === p.id, mand = marca() === p.id;
        return `<li><button type="button" class="mj-btn ${actual ? 'mj-primario' : 'mj-sec'}" data-car-destino="${esc(p.id)}" aria-pressed="${actual}">
          <span>${p.t.icono} ${esc(u(p.t.nombre.es, p.t.nombre.en))}</span><small>${esc(textoMetros(p.d, idioma()))}${mand ? ` · 📦 ${esc(u('tu mandado', 'your errand'))}` : ''}</small></button></li>`;
      }).join('')}</ul>`;
    } else html += `<p>${u('Vas de pasajera: la caravana la lleva quien maneja.', 'You’re riding along: the driver is in charge of the convoy.')}</p>`;
    if (guio) html += `<button type="button" class="mj-btn mj-sec mj-car-terminar" data-car="terminar">${u('Terminar la caravana', 'End the convoy')}</button>`;
    if (hojaC.innerHTML !== html) hojaC.innerHTML = html;
  }
  function abrir() {
    if (abierta) return;
    abierta = true; volverA = document.activeElement;
    pintarHoja(); pintarCarta();
    fondo.hidden = false; hoja.hidden = false; btn.setAttribute('aria-expanded', 'true'); mj.dataset.carHoja = '1';
    alAbrir(true);
    $('[data-car="cerrar"]').focus({ preventScroll: true });
  }
  function cerrar() {
    if (!abierta) return;
    abierta = false; fondo.hidden = true; hoja.hidden = true; btn.setAttribute('aria-expanded', 'false'); delete mj.dataset.carHoja;
    alAbrir(false);
    pintarCarta();
    const v = volverA && volverA.isConnected ? volverA : btn;
    v.focus({ preventScroll: true });
  }
  function elegir(id) {
    const mia = cliente.miCaravana();
    if (mia && mia.guio && mia.destino === id) { cerrar(); return; }
    if (cliente.crearCaravana(id)) cerrar();
  }

  // ---- la barra (cada cuadro) y el banderín en el destino
  let destinoAhora = null;   // a dónde va la caravana mientras falta llegar (lo lee el minimapa)
  function pintarBarra() {
    const mia = cliente.miCaravana();
    const d = mia && destinoDe(mia.destino);
    enLaDe = mia ? mia.lider : null;
    if (!mia) {
      destinoAhora = null;
      if (!barra.hidden) barra.hidden = true;
      if (!meta.hidden) meta.hidden = true;
      btn.dataset.activa = '0';
      return;
    }
    btn.dataset.activa = '1';
    const e = propio(), fn = posDe();
    const lejos = distancia(e, d);
    destinoAhora = d && Number.isFinite(d.x) && Number.isFinite(d.z) && lejos > RADIO_LLEGADA ? d : null;
    const orden = ordenCaravana({ lider: mia.lider, miembros: mia.miembros.filter((n) => !ocultos.has(n)), destino: d, posDe: fn });
    const yoN = mia.pasajera ? (cliente.monta() || {}).con : yo();
    const k = orden.findIndex((q) => q.n === yoN) + 1;
    const quien = mia.guio ? u('Guías', 'Leading') : mia.pasajera ? u(`Con ${apodoDe(mia.lider) || '…'}`, `With ${apodoDe(mia.lider) || '…'}`) : u(`Sigues a ${apodoDe(mia.lider) || '…'}`, `Following ${apodoDe(mia.lider) || '…'}`);
    const lugar = orden.length > 1 && k > 0 ? ` · ${u(`vas ${ordinal(k, 'es')} de ${orden.length}`, `${ordinal(k, 'en')} of ${orden.length}`)}` : '';
    const falta = !d ? '' : lejos <= RADIO_LLEGADA ? ` · ${u('¡llegaste!', 'you’re here!')}` : ` · ${textoMetros(lejos, idioma())}`;
    const txt = `${quien}: ${nombreDestino(mia.destino)}${falta}${lugar}`;
    if (txt !== ultBarra) { ultBarra = txt; barraT.textContent = txt; }
    const salir = mia.guio ? u('Terminar', 'End') : u('Salir', 'Leave');
    if (btnSalir.textContent !== salir) btnSalir.textContent = salir;
    if (btnSalir.hidden !== mia.pasajera) btnSalir.hidden = mia.pasajera;
    if (barra.hidden) barra.hidden = false;
    // la flecha apunta al destino desde el vehículo (0 = enfrente); en el destino se esconde
    const ang = d && e && lejos > RADIO_LLEGADA ? rumboHacia(e, d) : NaN;
    if (Number.isFinite(ang) !== Number.isFinite(ultAng) || (Number.isFinite(ang) && Math.abs(ang - ultAng) > 0.02)) {
      ultAng = ang;
      flecha.dataset.oculta = Number.isFinite(ang) ? '0' : '1';
      if (Number.isFinite(ang)) flecha.firstElementChild.style.transform = `rotate(${ang.toFixed(3)}rad)`;
    }
    // el banderín flotando sobre el destino
    const q = d && escena.aPantalla(d.x, 6, d.z);
    if (q && q.d < 600) {
      const t = `🚩 ${textoMetros(lejos, idioma())}`;
      if (meta.textContent !== t) meta.textContent = t;
      if (meta.hidden) meta.hidden = false;
      meta.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    } else if (!meta.hidden) meta.hidden = true;
    // las llegadas: se avisan una sola vez por destino
    const clave = `${mia.lider}:${mia.destino}`;
    if (d && lejos <= RADIO_LLEGADA && llegue !== clave) { llegue = clave; burbuja(u(`¡Llegaste a ${nombreDestino(mia.destino)}!`, `You made it to ${nombreDestino(mia.destino)}!`)); }
    if (d && llegaronTodas(orden) && llegaron !== clave) { llegaron = clave; burbuja(u('¡Llegó toda la caravana! 🎉', 'The whole convoy made it! 🎉')); }
  }

  const quitar = [
    cliente.on('caravana', (c) => {
      const mio = yo();
      if (c.lider === mio) {
        if (!c.antes) burbuja(u(`Armaste la caravana a ${nombreDestino(c.destino)}. ¡Te siguen quienes quieran!`, `You’re leading a convoy to ${nombreDestino(c.destino)}. Anyone who wants can follow!`));
        else if (c.antes.destino !== c.destino) burbuja(u(`Nuevo destino: ${nombreDestino(c.destino)}`, `New destination: ${nombreDestino(c.destino)}`));
        else for (const n of c.miembros) if (!c.antes.miembros.includes(n) && !ocultos.has(n)) burbuja(u(`${apodoDe(n)} te sigue.`, `${apodoDe(n)} is following you.`));
      } else if (c.miembros.includes(mio)) {
        if (!c.antes || !c.antes.miembros.includes(mio)) burbuja(u(`Sigues a ${apodoDe(c.lider)} a ${nombreDestino(c.destino)}.`, `You’re following ${apodoDe(c.lider)} to ${nombreDestino(c.destino)}.`));
        else if (c.antes.destino !== c.destino) burbuja(u(`${apodoDe(c.lider)} cambió el destino: ${nombreDestino(c.destino)}`, `${apodoDe(c.lider)} changed the destination: ${nombreDestino(c.destino)}`));
      } else if (!ocultos.has(c.lider)) invitar(c);
      if (abierta) pintarHoja();
      pintarCarta();
    }),
    cliente.on('caravana-fin', (m) => {
      if (m.lider === yo()) burbuja(u('Terminaste la caravana.', 'You ended the convoy.'));
      else if (m.lider === enLaDe) {
        burbuja(m.e === 'salio' ? u(`${m.apodo || apodoDe(m.lider)} se fue: la caravana terminó.`, `${m.apodo || apodoDe(m.lider)} left: the convoy ended.`)
          : u(`${m.apodo || apodoDe(m.lider)} terminó la caravana.`, `${m.apodo || apodoDe(m.lider)} ended the convoy.`));
      }
      llegue = ''; llegaron = '';
      if (abierta) pintarHoja();
      pintarCarta();
    }),
    cliente.on('caravana-fuera', (m) => { burbuja(u(`Ya no estás en la caravana de ${m.apodo || apodoDe(m.lider)}.`, `You’re no longer in ${m.apodo || apodoDe(m.lider)}’s convoy.`)); }),
    cliente.on('caravana-no', (m) => {
      burbuja(m.e === 'espera' ? u('Espera un ratito antes de armar otra caravana.', 'Wait a little before leading another convoy.')
        : m.e === 'ya-no' ? u('Esa caravana ya terminó.', 'That convoy already ended.')
          : m.e === 'pasajera' ? u('Vas de pasajera: la caravana la lleva quien maneja.', 'You’re riding along: the driver is in charge of the convoy.')
            : m.e === 'guias' ? u('Primero termina tu caravana.', 'End your convoy first.')
              : u('Ahora no se puede seguir esa caravana.', 'You can’t follow that convoy right now.'));
    }),
    cliente.on('sale', (m) => { const k = invitaciones.findIndex((q) => q.lider === m.n); if (k >= 0) { invitaciones.splice(k, 1); pintarCarta(); } }),
    cliente.on('bienvenida', () => { invitaciones.length = 0; yaInvito.clear(); llegue = ''; llegaron = ''; pintarCarta(); }),
    cliente.on('estado', (s) => { if (s !== 'conectado') { invitaciones.length = 0; pintarCarta(); } }),
  ];
  // quien ya tenía una caravana armada al entrar también invita (una vez)
  for (const c of cliente.caravanas()) invitar(c);

  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b === btn) { abrir(); return; }
    if (!caja.contains(b) && !arriba.contains(b)) return;
    const car = b.dataset.car;
    if (car === 'seguir') contestar(true);
    else if (car === 'no') contestar(false);
    else if (car === 'cerrar') cerrar();
    else if (car === 'salir' || car === 'terminar') { cliente.salirCaravana(); if (abierta) cerrar(); }
    else if (b.dataset.carDestino) elegir(b.dataset.carDestino);
    else if (b.dataset.carUnir) { cliente.unirseCaravana(Number(b.dataset.carUnir)); cerrar(); }
    else if (b.dataset.carQuitar) { cliente.quitarDeCaravana(Number(b.dataset.carQuitar)); }
  }
  const alTecla = (ev) => { if (ev.key === 'Escape' && abierta) { ev.preventDefault(); ev.stopPropagation(); cerrar(); } };
  caja.addEventListener('click', alClic);
  if (!caja.contains(arriba)) arriba.addEventListener('click', alClic);
  btn.addEventListener('click', alClic);
  fondo.addEventListener('click', cerrar);
  document.addEventListener('keydown', alTecla, true);

  function cuadro() {
    const T = Date.now();
    if (T - tOcultos > 1000) {
      tOcultos = T; leerOcultos();
      // a quien oculté no lo llevo ni lo sigo
      const mia = cliente.miCaravana();
      if (mia && mia.guio) for (const n of mia.miembros) if (ocultos.has(n)) cliente.quitarDeCaravana(n);
      if (mia && !mia.guio && !mia.pasajera && ocultos.has(mia.lider)) cliente.salirCaravana();
      if (invitaciones.length && !vigente(invitaciones[0])) pintarCarta();
    }
    if (abierta && T - tHoja > 1000) { tHoja = T; pintarHoja(); }   // las distancias de la hoja se ponen al día cada segundo
    pintarBarra();
  }

  return {
    cuadro,
    /** A dónde va la caravana (para el minimapa), o null si no hay o ya llegaste. */
    destino: () => destinoAhora,
    destruir() {
      for (const q of quitar) { try { q(); } catch { /* ya */ } }
      clearTimeout(tCarta);
      caja.removeEventListener('click', alClic);
      arriba.removeEventListener('click', alClic);
      btn.removeEventListener('click', alClic);
      fondo.removeEventListener('click', cerrar);
      document.removeEventListener('keydown', alTecla, true);
      if (abierta) { alAbrir(false); delete mj.dataset.carHoja; }
      meta.hidden = true;
      btn.remove();
      arriba.remove();
      caja.remove();
    },
  };
}
