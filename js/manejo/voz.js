// Manejar: voz en vivo (SPEC-manejo-voz). La llamada en sí: micrófono y WebRTC de persona a persona, SIEMPRE por el relevo TURN de
// Cloudflare (`iceTransportPolicy: 'relay'`), así ninguna de las dos ve la dirección de internet de la otra. La sala solo pasa los
// mensajes para conectarse; la voz no pasa por la sala, no se graba y no se guarda en ningún lado.
//
// Sin DOM: el constructor de RTCPeerConnection y el micrófono se inyectan (se prueba en Node con unos de mentira).
// Única excepción al relevo: la QA en este repositorio, que corre sin internet en `localhost` con `window.__vozQA = true`.

export const AUDIO = Object.freeze({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });

/** ¿Se puede hablar en este teléfono? (navegador con WebRTC y micrófono) */
export function vozPosible(g = globalThis) {
  return !!(g && typeof g.RTCPeerConnection === 'function' && g.navigator && g.navigator.mediaDevices && typeof g.navigator.mediaDevices.getUserMedia === 'function');
}

/** Solo el relevo, salvo la QA local. */
export function soloRelevo(g = globalThis) {
  try { return !(g.__vozQA === true && g.location && g.location.hostname === 'localhost'); } catch { return true; }
}

/**
 * Pide el micrófono (solo audio, con cancelación de eco). Se llama con un toque de la persona, antes de pedir o aceptar la llamada.
 * @returns {Promise<{ok:true, stream:MediaStream}|{ok:false, e:'permiso'|'sin-micro'}>}
 */
export async function pedirMicro(medios = globalThis.navigator && globalThis.navigator.mediaDevices) {
  if (!medios || typeof medios.getUserMedia !== 'function') return { ok: false, e: 'sin-micro' };
  try { return { ok: true, stream: await medios.getUserMedia(AUDIO) }; } catch (err) {
    return { ok: false, e: err && (err.name === 'NotAllowedError' || err.name === 'SecurityError') ? 'permiso' : 'sin-micro' };
  }
}

/** Apaga el micrófono (la lucecita del teléfono se apaga). */
export function soltarMicro(stream) {
  try { for (const t of stream.getTracks()) t.stop(); } catch { /* ya */ }
}

/**
 * Arma la llamada con `con` una vez que la sala mandó `voz-ok`.
 * @param {{ cliente, con:number, inicia:boolean, ice:Array, stream:MediaStream, RTC?:Function, relay?:boolean,
 *           alEstado?(e:'conectando'|'conectada'|'cortada'|'fallo'):void, alAudio?(s:MediaStream):void }} o
 * @returns {{ silenciar(si:boolean):void, cerrar():void, pc:object }}
 */
export function crearLlamada({ cliente, con, inicia, ice, stream, RTC = globalThis.RTCPeerConnection, relay = true, alEstado = () => {}, alAudio = () => {} }) {
  const pc = new RTC({ iceServers: Array.isArray(ice) ? ice : [], iceTransportPolicy: relay ? 'relay' : 'all' });
  let remoto = false, cerrada = false;
  const pendientes = [];
  const fallo = () => { if (!cerrada) alEstado('fallo'); };

  for (const t of stream.getAudioTracks()) pc.addTrack(t, stream);
  pc.onicecandidate = (ev) => {
    if (cerrada || !ev || !ev.candidate) return;
    const c = ev.candidate;
    cliente.senalVoz(con, { tipo: 'ice', c: { candidate: c.candidate, sdpMid: c.sdpMid ?? null, sdpMLineIndex: c.sdpMLineIndex ?? null } });
  };
  pc.ontrack = (ev) => {
    if (cerrada || !ev) return;
    const s = ev.streams && ev.streams[0] ? ev.streams[0] : (typeof MediaStream === 'function' && ev.track ? new MediaStream([ev.track]) : null);
    if (s) alAudio(s);
  };
  pc.onconnectionstatechange = () => {
    if (cerrada) return;
    const s = pc.connectionState;
    alEstado(s === 'connected' ? 'conectada' : s === 'failed' ? 'fallo' : s === 'disconnected' ? 'cortada' : 'conectando');
  };

  async function vaciar() { while (pendientes.length) { try { await pc.addIceCandidate(pendientes.shift()); } catch { /* uno malo no tumba la llamada */ } } }
  async function recibir(d) {
    if (d.tipo === 'oferta' && !inicia) {
      await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp }); remoto = true; await vaciar();
      await pc.setLocalDescription(await pc.createAnswer());
      if (!cerrada) cliente.senalVoz(con, { tipo: 'respuesta', sdp: pc.localDescription.sdp });
    } else if (d.tipo === 'respuesta' && inicia && !remoto) {
      await pc.setRemoteDescription({ type: 'answer', sdp: d.sdp }); remoto = true; await vaciar();
    } else if (d.tipo === 'ice' && d.c && typeof d.c === 'object') {
      if (!remoto) pendientes.push(d.c); else { try { await pc.addIceCandidate(d.c); } catch { /* uno malo no tumba la llamada */ } }
    }
  }
  const quitarSenal = cliente.on('voz-senal', (m) => { if (!cerrada && m && m.n === con) recibir(m.d).catch(fallo); });

  if (inicia) {
    (async () => {
      await pc.setLocalDescription(await pc.createOffer());
      if (!cerrada) cliente.senalVoz(con, { tipo: 'oferta', sdp: pc.localDescription.sdp });
    })().catch(fallo);
  }
  alEstado('conectando');

  return {
    pc,
    silenciar(si) { for (const t of stream.getAudioTracks()) t.enabled = !si; },
    cerrar() {
      if (cerrada) return;
      cerrada = true;
      quitarSenal();
      pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = null;
      try { pc.close(); } catch { /* ya */ }
      soltarMicro(stream);
    },
  };
}
