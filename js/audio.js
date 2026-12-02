// Gestor de audio de Granma Sazón: UN solo AudioContext para toda la app, con tres canales (general, música y efectos),
// volúmenes que se guardan, desbloqueo seguro tras un toque, fundidos de entrada y salida, pausa y reanudación.
// Todo el sonido se genera en el teléfono (sin archivos de audio). Tipos en JSDoc (el repo es JavaScript nativo, sin compilador).
//
//   const a = audio();                       // el gestor (se crea una sola vez)
//   a.desbloquear();                         // dentro de un toque de la persona
//   a.sfx(659, 0.12);                        // un tono corto, por el canal de efectos
//   const voz = a.canalMusica(); a.fundido(voz, 1, 0.6)   // un nodo de ganancia para la música, con fundido
import { estado, guardar } from './state.js';

/** @typedef {{ musica: number, efectos: number }} Volumenes  — de 0 a 1 */
/** @typedef {{ ctx: AudioContext, general: GainNode, musica: GainNode, efectos: GainNode }} Cadena */

export const VOLUMEN_POR_DEFECTO = Object.freeze({ musica: 1, efectos: 1 });
const limitar = (x) => Math.min(1, Math.max(0, Number.isFinite(+x) ? +x : 1));

/** Los volúmenes guardados (0 a 1). Estados viejos o dañados vuelven al valor por defecto. */
export function leerVolumenes() {
  const v = estado().ajustes.volumen;
  return { musica: limitar(v?.musica ?? 1), efectos: limitar(v?.efectos ?? 1) };
}

/** @type {Cadena | null} */ let cadena = null;
let vivos = 0;                 // nodos de sonido en marcha (para probar que no quedan fugas)
/** ¿Se puede sonar? (la persona no lo apagó con «Sonido: no»). */
export const sonidoActivo = () => estado().ajustes.sonido !== false;

/** Crea (una sola vez) el contexto y los canales: música y efectos → general → limitador → bocina. Devuelve null si el navegador no tiene Web Audio. */
function cadenaUnica() {
  if (cadena) return cadena;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  try {
    const ctx = new AC(), general = ctx.createGain(), musica = ctx.createGain(), efectos = ctx.createGain(), lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -10; lim.knee.value = 6; lim.ratio.value = 8; lim.attack.value = 0.003; lim.release.value = 0.15;
    const v = leerVolumenes(); musica.gain.value = v.musica; efectos.gain.value = v.efectos;
    musica.connect(general); efectos.connect(general); general.connect(lim); lim.connect(ctx.destination);
    cadena = { ctx, general, musica, efectos };
  } catch { cadena = null; }
  return cadena;
}

/** Pone en marcha el contexto (suspendido, o «interrupted» en iPhone tras una llamada). Hay que llamarlo desde un toque. */
export function desbloquear() {
  const c = cadenaUnica(); if (!c) return false;
  if (c.ctx.state !== 'running') c.ctx.resume().catch(() => {});
  return true;
}

/** Un tono corto por el canal de efectos. No suena si el sonido está apagado. */
export function sfx(freq, dur, inicio = 0, tipo = 'sine', vol = 0.12) {
  if (!sonidoActivo()) return;
  const c = cadenaUnica(); if (!c) return;
  try {
    if (c.ctx.state !== 'running') c.ctx.resume().catch(() => {});
    const o = c.ctx.createOscillator(), g = c.ctx.createGain(), t = c.ctx.currentTime + inicio;
    o.type = tipo; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.efectos); vivos++; o.onended = () => { vivos--; g.disconnect(); }; o.start(t); o.stop(t + dur + 0.05);
  } catch { /* sin audio: no pasa nada */ }
}

/** Un canal nuevo para una pieza de música (conectado al canal de música). Hay que soltarlo con `soltar`. */
export function canalMusica(ganancia = 0) {
  const c = cadenaUnica(); if (!c) return null;
  const g = c.ctx.createGain(); g.gain.value = ganancia; g.connect(c.musica); return g;
}
/** Desconecta un canal de música ya terminado. */
export function soltar(g) { try { g?.disconnect(); } catch { /* ya no estaba */ } }

/** Fundido lineal de un nodo de ganancia hasta `a` en `seg` segundos (con 0 s es inmediato, sin chasquido). Devuelve cuándo termina (ms). */
export function fundido(g, a, seg = 0.4) {
  const c = cadenaUnica(); if (!c || !g) return 0;
  const t = c.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
  g.gain.linearRampToValueAtTime(a, t + Math.max(0.02, seg)); return Math.max(0.02, seg) * 1000;
}

/** Cambia el volumen de la música o de los efectos (0 a 1) y lo guarda. */
export function ponerVolumen(canal, x) {
  if (canal !== 'musica' && canal !== 'efectos') return;
  const a = estado().ajustes, v = leerVolumenes(); a.volumen = { ...v, [canal]: limitar(x) }; guardar();
  const c = cadena; if (c) { const g = c[canal], t = c.ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(a.volumen[canal], t, 0.02); }
}

/** El AudioContext único (o null). */
export const ctxDe = () => cadenaUnica()?.ctx ?? null;

/** Pausa todo el sonido (música y efectos) sin perder el lugar: suspende el contexto. */
export const pausar = () => { if (cadena && cadena.ctx.state === 'running') cadena.ctx.suspend().catch(() => {}); };
/** Reanuda lo pausado. */
export const reanudar = () => { if (cadena && cadena.ctx.state !== 'running') cadena.ctx.resume().catch(() => {}); };

/** Estado interno para probar: sin fugas. */
export const diagnostico = () => ({ contexto: !!cadena, estado: cadena?.ctx.state ?? 'sin-contexto', efectosVivos: vivos });
/** Solo para pruebas: olvida el contexto. */
export function _olvidar() { cadena = null; vivos = 0; }
