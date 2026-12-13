// Manejar: voz en vivo (SPEC-manejo-voz). Hablar con otra persona de la sala, siempre con solicitud previa.
//
// Cómo se usa: en la lista de quién está, junto a cada persona sale 🎙️. Al tocarlo se pide el micrófono y le llega la solicitud
// («Ana quiere hablar contigo en vivo»: Aceptar, Ahora no o Bloquear; sin contestar, a los 18 s es «ahora no»). Si acepta, se habla
// hasta que cualquiera cuelga. En la llamada: Silenciar, Colgar y Reportar (con confirmación: cuelga, bloquea y avisa a la sala).
// En las salas abiertas (con desconocidos) solo se puede si la persona enciende «Hablar en vivo» y dice tener 18 años o más; en las salas
// con código (familia y amigos) viene encendido y se puede apagar. Lo que se elige se guarda solo en este teléfono (no en la cuenta).
//
// Privacidad: la voz va de teléfono a teléfono por el relevo de Cloudflare (nadie ve la dirección de internet de nadie), no pasa por la
// sala, no se graba y no se guarda. Movimiento: solo las tarjetas entran (opacidad y 6 px, 200 ms) y solo si se permite.
import { u } from '../state.js';
import { pedirMicro, soltarMicro, crearLlamada, vozPosible, soloRelevo } from '../manejo/voz.js';

const CLAVE = 'granma:voz';
const CONTESTAR_MS = 18000;   // sin contestar, a los 18 s es «ahora no» (la sala la da por vencida a los 20)
const ESPERAR_MS = 20000;

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Lo que se eligió, solo en este teléfono: { familia: recibe en salas con código, abiertas: habla en las abiertas, mayor: dijo tener 18+ }. */
export function leerPrefs(almacen = globalThis.localStorage) {
  const base = { familia: true, abiertas: false, mayor: null };
  try { const p = JSON.parse(almacen.getItem(CLAVE) || 'null'); if (p && typeof p === 'object') return { familia: p.familia !== false, abiertas: p.abiertas === true, mayor: p.mayor === true ? true : p.mayor === false ? false : null }; } catch { /* sin almacenamiento */ }
  return base;
}
export function guardarPrefs(p, almacen = globalThis.localStorage) { try { almacen.setItem(CLAVE, JSON.stringify(p)); } catch { /* modo privado */ } }
/** Lo que se le dice a la sala. En las abiertas solo acepta quien la encendió y dijo tener 18 o más. */
export function cfgPara(p, publica) { return publica ? { acepta: !!(p.abiertas && p.mayor === true), mayor: p.mayor === true } : { acepta: !!p.familia, mayor: p.mayor === true }; }
/** Minutos y segundos de la llamada. */
export const duracion = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** Por qué no se pudo, en palabras sencillas. */
export function textoNo(e, apodo) {
  const ap = apodo || u('esa persona', 'that person');
  switch (e) {
    case '': return u(`${ap} dice que ahora no. ¡Será otro rato!`, `${ap} says not now. Maybe later!`);
    case 'espera': return u(`Espera un ratito antes de volver a llamarle a ${ap}.`, `Wait a little before calling ${ap} again.`);
    case 'ocupada': return u(`${ap} está en otra llamada.`, `${ap} is on another call.`);
    case 'sin-servicio': return u('Hablar en vivo no está disponible ahorita. Intenta más tarde.', 'Live voice isn’t available right now. Try again later.');
    case 'bloqueada': return u('Ya no puedes hablar en vivo en esta sala.', 'You can no longer use live voice in this room.');
    case 'apagado': return u('Primero enciende «Hablar en vivo».', 'Turn on “Live voice” first.');
    case 'salio': return u(`${ap} se fue.`, `${ap} left.`);
    case 'sin-respuesta': return u(`${ap} no contestó.`, `${ap} didn’t answer.`);
    case 'cancelo': return u(`${ap} canceló la llamada.`, `${ap} canceled the call.`);
    default: return u(`Ahora no se puede hablar con ${ap}.`, `You can’t talk with ${ap} right now.`);
  }
}
export function textoMicro(e) {
  return e === 'permiso' ? u('Para hablar hay que dar permiso al micrófono. Puedes darlo en los ajustes del navegador.', 'To talk, allow the microphone. You can allow it in your browser settings.')
    : u('No encontramos un micrófono en este teléfono.', 'We couldn’t find a microphone on this device.');
}

/**
 * @param {{ mj:HTMLElement, cliente, capa, publica:boolean, burbuja?(t:string):void, g?:object }} op
 *   capa: la capa de amigos (montarCapaAmigos), donde va el 🎙️ de cada persona y el interruptor.
 * @returns {{ destruir():void, estado():string }}
 */
export function montarVoz({ mj, cliente, capa, publica, burbuja = () => {}, g = globalThis }) {
  if (!vozPosible(g)) return { destruir() {}, estado: () => 'sin-webrtc' };
  let prefs = leerPrefs(g.localStorage);
  const caja = document.createElement('div');
  caja.className = 'mj-voz';
  caja.innerHTML = `
    <div class="mj-voz-carta" data-voz-carta role="alertdialog" aria-modal="false" aria-labelledby="mj-voz-t" hidden>
      <p id="mj-voz-t" data-voz-t></p>
      ${publica ? `<p class="mj-voz-nota">${u('Cuídate: no digas tu nombre completo, dónde vives ni a qué escuela vas.', 'Stay safe: don’t share your full name, where you live or your school.')}</p>` : ''}
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-primario" data-vz="si">${u('Aceptar', 'Accept')}</button>
        <button type="button" class="mj-btn mj-sec" data-vz="no">${u('Ahora no', 'Not now')}</button>
        <button type="button" class="mj-btn mj-sec" data-vz="bloquear">${u('Bloquear', 'Block')}</button>
      </div>
    </div>
    <div class="mj-voz-barra" data-voz-espera hidden>
      <p data-voz-espera-t></p>
      <button type="button" class="mj-btn mj-sec" data-vz="cancelar">${u('Cancelar', 'Cancel')}</button>
    </div>
    <div class="mj-voz-barra mj-voz-llamada" data-voz-barra role="group" aria-labelledby="mj-voz-con" hidden>
      <p><span id="mj-voz-con" data-voz-con></span> <span class="mj-voz-tiempo" data-voz-tiempo aria-hidden="true"></span></p>
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-sec" data-vz="silenciar" aria-pressed="false">🔇 ${u('Silenciar', 'Mute')}</button>
        <button type="button" class="mj-btn mj-colgar" data-vz="colgar">${u('Colgar', 'Hang up')}</button>
        <button type="button" class="mj-btn mj-sec" data-vz="reportar">⚠️ ${u('Reportar', 'Report')}</button>
      </div>
    </div>
    <div class="mj-voz-carta" data-voz-rep role="alertdialog" aria-modal="false" aria-labelledby="mj-voz-rep-t" hidden>
      <p id="mj-voz-rep-t" data-voz-rep-t></p>
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-colgar" data-vz="rep-si">${u('Sí, reportar', 'Yes, report')}</button>
        <button type="button" class="mj-btn mj-sec" data-vz="rep-no">${u('Cancelar', 'Cancel')}</button>
      </div>
    </div>
    <div class="mj-voz-carta" data-voz-edad role="alertdialog" aria-modal="false" aria-labelledby="mj-voz-edad-t" hidden>
      <p id="mj-voz-edad-t">${u('Hablar en vivo con personas que no conoces es solo para mayores de 18 años. ¿Tienes 18 años o más?', 'Live voice with people you don’t know is only for adults 18 and over. Are you 18 or older?')}</p>
      <div class="mj-av-botones">
        <button type="button" class="mj-btn mj-primario" data-vz="edad-si">${u('Sí, tengo 18 o más', 'Yes, I’m 18 or older')}</button>
        <button type="button" class="mj-btn mj-sec" data-vz="edad-no">${u('No', 'No')}</button>
      </div>
    </div>
    <p class="mj-voz-estado" data-voz-anuncio role="status" aria-live="polite"></p>
    <audio data-voz-audio autoplay playsinline hidden></audio>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const carta = $('[data-voz-carta]'), cartaT = $('[data-voz-t]'), espera = $('[data-voz-espera]'), esperaT = $('[data-voz-espera-t]');
  const barra = $('[data-voz-barra]'), conT = $('[data-voz-con]'), tiempo = $('[data-voz-tiempo]'), btnSil = $('[data-vz="silenciar"]');
  const rep = $('[data-voz-rep]'), repT = $('[data-voz-rep-t]'), edad = $('[data-voz-edad]'), anuncio = $('[data-voz-anuncio]'), audio = $('[data-voz-audio]');

  // el interruptor, debajo de la lista de quién está
  const pie = document.createElement('div');
  pie.className = 'mj-voz-pie';
  pie.innerHTML = `<button type="button" class="mj-btn mj-sec mj-voz-interruptor" data-vz="interruptor" aria-pressed="false"></button>
    <p class="mj-voz-nota">${publica ? u('Solo mayores de 18. Nadie graba la voz.', 'Adults 18+ only. No one records voices.') : u('Con solicitud. Nadie graba la voz.', 'Always by request. No one records voices.')}</p>`;
  const btnInt = pie.querySelector('[data-vz="interruptor"]');

  let pidiendo = null;     // { n, stream, t }
  let aceptando = null;    // { n, stream }
  let llamada = null;      // { con, obj, t0, conectada }
  let bloqueada = false, silencio = false, destruido = false, tLlamada = 0, tCarta = 0, tEspera = 0;
  const solicitudes = [];  // { n, apodo, t }
  let accionEdad = null;

  const apodoDe = (n) => { const j = (cliente.info().jugadores || []).find((x) => x.n === n); return j ? j.apodo : ''; };
  const encendida = () => (publica ? prefs.abiertas && prefs.mayor === true : prefs.familia);
  const servicio = () => !!cliente.info().voz;
  const decir = (t) => { anuncio.textContent = ''; anuncio.textContent = t; burbuja(t); };
  function mandarCfg() { cliente.configVoz(cfgPara(prefs, publica)); }

  function pintarPie() {
    const ver = servicio();
    pie.hidden = !ver;
    const si = encendida();
    btnInt.setAttribute('aria-pressed', String(si));
    btnInt.textContent = `🎙️ ${u('Hablar en vivo', 'Live voice')}: ${si ? u('Sí', 'On') : u('No', 'Off')}`;
  }
  capa.ponerExtra({
    pie,
    fila(j) {
      if (!servicio() || !encendida() || bloqueada || j.oculto) return '';
      const ocupado = !!(llamada || pidiendo || aceptando);
      return `<button type="button" class="mj-btn mj-icono mj-voz-llamar" data-voz-llamar="${j.n}"${ocupado ? ' aria-disabled="true"' : ''} aria-label="${esc(u(`Hablar en vivo con ${j.apodo}`, `Talk live with ${j.apodo}`))}">🎙️</button>`;
    },
    alClic(b) {
      if (b.dataset.vozLlamar) { if (b.getAttribute('aria-disabled') !== 'true') llamar(Number(b.dataset.vozLlamar)); return true; }
      if (b.dataset.vz === 'interruptor') { interruptor(); return true; }
      return false;
    },
  });
  const repintar = () => capa.pintar();

  // ---- encender / apagar (en las abiertas, con la pregunta de la edad)
  function preguntarEdad(luego) { accionEdad = luego; edad.hidden = false; edad.querySelector('[data-vz="edad-si"]').focus(); }
  function interruptor() {
    if (publica) {
      if (prefs.abiertas) { prefs.abiertas = false; colgarTodo(); }
      else if (prefs.mayor === true) prefs.abiertas = true;
      else return preguntarEdad(() => { prefs.abiertas = true; guardar(); });
    } else { prefs.familia = !prefs.familia; if (!prefs.familia) colgarTodo(); }
    guardar();
  }
  function guardar() { guardarPrefs(prefs, g.localStorage); mandarCfg(); pintarPie(); repintar(); }

  // ---- llamar
  async function llamar(n) {
    if (llamada || pidiendo || aceptando || bloqueada) return;
    if (!encendida()) return decir(textoNo('apagado'));
    const m = await pedirMicro(g.navigator.mediaDevices);
    if (destruido) { if (m.ok) soltarMicro(m.stream); return; }       // se salió de la sala mientras daba el permiso
    if (!m.ok) return decir(textoMicro(m.e));
    if (llamada || pidiendo || aceptando || !cliente.pedirVoz(n)) { soltarMicro(m.stream); return decir(textoNo('espera', apodoDe(n))); }
    pidiendo = { n, stream: m.stream, t: Date.now() };
    esperaT.textContent = `⏳ ${u(`Llamando a ${apodoDe(n)}…`, `Calling ${apodoDe(n)}…`)}`;
    espera.hidden = false;
    clearTimeout(tEspera); tEspera = setTimeout(() => { if (pidiendo && pidiendo.n === n) { cliente.colgarVoz(); soltarPedido(); decir(textoNo('sin-respuesta', apodoDe(n))); } }, ESPERAR_MS);
    repintar();
  }
  function soltarPedido() { if (pidiendo) soltarMicro(pidiendo.stream); pidiendo = null; clearTimeout(tEspera); espera.hidden = true; repintar(); }

  // ---- contestar (una solicitud a la vez)
  function pintarCarta() {
    clearTimeout(tCarta);
    const q = solicitudes[0];
    if (!q || llamada) { carta.hidden = true; return; }
    cartaT.textContent = `🎙️ ${u(`${q.apodo} quiere hablar contigo en vivo.`, `${q.apodo} wants to talk with you live.`)}`;
    carta.hidden = false;
    tCarta = setTimeout(() => contestar('no'), Math.max(0, CONTESTAR_MS - (Date.now() - q.t)));
  }
  async function contestar(que) {
    const q = solicitudes.shift();
    pintarCarta();
    if (!q) return;
    if (que === 'si' && !llamada && !aceptando) {
      if (pidiendo) { cliente.colgarVoz(); soltarPedido(); }
      const m = await pedirMicro(g.navigator.mediaDevices);
      if (destruido) { if (m.ok) soltarMicro(m.stream); return; }
      if (!m.ok) { cliente.responderVoz(q.n, false); return decir(textoMicro(m.e)); }
      aceptando = { n: q.n, stream: m.stream };
      if (!cliente.responderVoz(q.n, true)) { soltarMicro(m.stream); aceptando = null; }
      esperaT.textContent = `⏳ ${u(`Conectando con ${q.apodo}…`, `Connecting with ${q.apodo}…`)}`; espera.hidden = !aceptando;
      clearTimeout(tEspera); tEspera = setTimeout(() => { if (aceptando && aceptando.n === q.n) { soltarMicro(aceptando.stream); aceptando = null; espera.hidden = true; repintar(); } }, ESPERAR_MS);
      return repintar();
    }
    cliente.responderVoz(q.n, false);
    if (que === 'bloquear') { cliente.bloquearVoz(q.n); decir(u(`Bloqueaste a ${q.apodo}: ya no podrá llamarte y su vehículo deja de verse.`, `You blocked ${q.apodo}: they can’t call you and their vehicle is hidden.`)); repintar(); }
  }

  // ---- la llamada
  function empezar(m, stream) {
    clearTimeout(tEspera); espera.hidden = true;
    silencio = false; btnSil.setAttribute('aria-pressed', 'false');
    llamada = { con: m.con, t0: Date.now(), conectada: false, obj: null };
    llamada.obj = crearLlamada({
      cliente, con: m.con, inicia: m.inicia, ice: m.ice, stream, RTC: g.RTCPeerConnection, relay: soloRelevo(g),
      alAudio: (s) => { audio.srcObject = s; const p = audio.play && audio.play(); if (p && p.catch) p.catch(() => {}); },
      alEstado: (e) => {
        if (!llamada) return;
        if (e === 'conectada' && !llamada.conectada) { llamada.conectada = true; llamada.t0 = Date.now(); decir(u(`Ya hablas con ${apodoDe(llamada.con)}.`, `You’re talking with ${apodoDe(llamada.con)}.`)); }
        if (e === 'fallo') { cliente.colgarVoz(); terminar(u('No se pudo conectar la llamada. Intenta otra vez.', 'The call couldn’t connect. Try again.')); return; }
        pintarBarra(e);
      },
    });
    barra.hidden = false; carta.hidden = true;
    pintarBarra('conectando');
    clearInterval(tLlamada); tLlamada = setInterval(() => pintarBarra(), 1000);
    repintar();
  }
  let ultEstado = 'conectando';
  function pintarBarra(e) {
    if (!llamada) return;
    if (e) ultEstado = e;
    conT.textContent = `🎙️ ${u(`Hablando con ${apodoDe(llamada.con)}`, `Talking with ${apodoDe(llamada.con)}`)}`;
    tiempo.textContent = ultEstado === 'conectada' ? duracion(Date.now() - llamada.t0) : ultEstado === 'cortada' ? u('se cortó…', 'reconnecting…') : u('conectando…', 'connecting…');
  }
  function terminar(msg) {
    const habia = !!llamada;
    if (llamada) { llamada.obj.cerrar(); llamada = null; }
    clearInterval(tLlamada); barra.hidden = true; rep.hidden = true;
    audio.srcObject = null;
    if (habia && msg) decir(msg);
    pintarCarta(); repintar();
  }
  function colgarTodo() {
    if (llamada || pidiendo) cliente.colgarVoz();
    if (pidiendo) soltarPedido();
    if (aceptando) { soltarMicro(aceptando.stream); aceptando = null; espera.hidden = true; }
    for (const q of solicitudes.splice(0)) cliente.responderVoz(q.n, false);
    terminar(u('Colgaste.', 'You hung up.'));
  }

  const quitar = [
    cliente.on('bienvenida', () => { bloqueada = false; mandarCfg(); pintarPie(); repintar(); }),
    cliente.on('voz', (m) => {
      if (!m || solicitudes.some((q) => q.n === m.n)) return;
      if (llamada || !encendida()) { cliente.responderVoz(m.n, false); return; }
      solicitudes.push({ n: m.n, apodo: m.apodo, t: Date.now() });
      if (solicitudes.length === 1) pintarCarta();
    }),
    cliente.on('voz-cancela', (m) => { const k = solicitudes.findIndex((q) => q.n === m.n); if (k >= 0) { solicitudes.splice(k, 1); pintarCarta(); } }),
    cliente.on('voz-no', (m) => {
      if (pidiendo && m.n === pidiendo.n) { soltarPedido(); decir(textoNo(m.e, m.apodo)); }
      else if (aceptando && m.n === aceptando.n) { soltarMicro(aceptando.stream); aceptando = null; espera.hidden = true; clearTimeout(tEspera); if (m.e && m.e !== 'salio') decir(textoNo(m.e, m.apodo)); repintar(); }
    }),
    cliente.on('voz-ok', (m) => {
      let stream = null;
      if (pidiendo && pidiendo.n === m.con) { stream = pidiendo.stream; pidiendo = null; }
      else if (aceptando && aceptando.n === m.con) { stream = aceptando.stream; aceptando = null; }
      if (!stream || llamada) { cliente.colgarVoz(); if (stream) soltarMicro(stream); return; }
      empezar(m, stream);
    }),
    cliente.on('voz-fin', (m) => {
      if (!llamada || m.n !== llamada.con) return;
      const ap = apodoDe(m.n) || m.apodo;
      terminar(m.e === 'salio' ? textoNo('salio', ap) : u(`Se terminó la llamada con ${ap}.`, `The call with ${ap} ended.`));
    }),
    cliente.on('reporte-ok', () => decir(u('Gracias por avisar. Ya no te puede llamar.', 'Thanks for letting us know. They can’t call you anymore.'))),
    cliente.on('voz-bloqueada', () => { bloqueada = true; terminar(); decir(textoNo('bloqueada')); }),
    cliente.on('sale', (m) => {
      const k = solicitudes.findIndex((q) => q.n === m.n); if (k >= 0) { solicitudes.splice(k, 1); pintarCarta(); }
      if (pidiendo && pidiendo.n === m.n) { soltarPedido(); decir(textoNo('salio', m.apodo)); }
    }),
    cliente.on('estado', (s) => { if (s !== 'conectado') { if (pidiendo) soltarPedido(); if (aceptando) { soltarMicro(aceptando.stream); aceptando = null; espera.hidden = true; } solicitudes.length = 0; pintarCarta(); terminar(); } }),
  ];

  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !caja.contains(b)) return;
    const v = b.dataset.vz;
    if (v === 'si' || v === 'no' || v === 'bloquear') contestar(v);
    else if (v === 'cancelar') { if (pidiendo) { cliente.colgarVoz(); soltarPedido(); } else if (aceptando) { soltarMicro(aceptando.stream); aceptando = null; espera.hidden = true; repintar(); } }
    else if (v === 'silenciar' && llamada) { silencio = !silencio; llamada.obj.silenciar(silencio); b.setAttribute('aria-pressed', String(silencio)); b.textContent = silencio ? `🎙️ ${u('Activar micrófono', 'Unmute')}` : `🔇 ${u('Silenciar', 'Mute')}`; }
    else if (v === 'colgar') { cliente.colgarVoz(); terminar(u('Colgaste.', 'You hung up.')); }
    else if (v === 'reportar' && llamada) {
      repT.textContent = u(`¿Reportar a ${apodoDe(llamada.con)}? Se cuelga, ya no podrá llamarte y, si otra persona también reporta, ya no podrá hablar en esta sala.`,
        `Report ${apodoDe(llamada.con)}? The call ends, they can’t call you again and, if someone else reports them too, they can’t talk in this room anymore.`);
      rep.hidden = false; rep.querySelector('[data-vz="rep-no"]').focus();
    }
    else if (v === 'rep-si' && llamada) { const n = llamada.con; cliente.reportarVoz(n); terminar(); rep.hidden = true; }
    else if (v === 'rep-no') { rep.hidden = true; btnSil.focus(); }
    else if (v === 'edad-si') { prefs.mayor = true; edad.hidden = true; const f = accionEdad; accionEdad = null; if (f) f(); btnInt.focus(); }
    else if (v === 'edad-no') {
      prefs.mayor = false; prefs.abiertas = false; edad.hidden = true; accionEdad = null; guardar();
      decir(u('Entonces aquí no se puede hablar en vivo. Con tu familia sí: creen una sala con código.', 'Then live voice isn’t available here. With your family it is: create a room with a code.'));
      btnInt.focus();
    }
  }
  caja.addEventListener('click', alClic);
  // Escape cierra la confirmación o la pregunta de la edad (nunca cuelga sin querer)
  const alTecla = (ev) => { if (ev.key !== 'Escape') return; if (!rep.hidden) { rep.hidden = true; ev.stopPropagation(); } else if (!edad.hidden) { edad.hidden = true; accionEdad = null; ev.stopPropagation(); } };
  document.addEventListener('keydown', alTecla, true);

  mandarCfg(); pintarPie(); repintar();

  return {
    estado: () => (llamada ? 'llamada' : pidiendo ? 'pidiendo' : aceptando ? 'aceptando' : solicitudes.length ? 'sonando' : 'libre'),
    destruir() {
      destruido = true;
      for (const q of quitar) { try { q(); } catch { /* ya */ } }
      if (llamada || pidiendo) { try { cliente.colgarVoz(); } catch { /* ya */ } }
      if (pidiendo) soltarMicro(pidiendo.stream);
      if (aceptando) soltarMicro(aceptando.stream);
      if (llamada) llamada.obj.cerrar();
      clearInterval(tLlamada); clearTimeout(tCarta); clearTimeout(tEspera);
      caja.removeEventListener('click', alClic); document.removeEventListener('keydown', alTecla, true);
      try { capa.ponerExtra(null); } catch { /* la capa ya no está */ }
      caja.remove();
    },
  };
}
