// Actualizaciones: cuando hay una versión nueva ya descargada, aparece el aviso con el botón «Actualizar».
// Al tocarlo, la versión nueva entra y la app se recarga sola. Si la persona no lo toca, entra la próxima vez que abra la app.
// También sirve con la app instalada en la pantalla de inicio: se busca versión nueva cada vez que se vuelve a la app.
import { u } from './state.js';

let registro = null, pedida = false, tocada = false;
// Si la versión nueva ya estaba lista cuando la persona acaba de abrir la app y todavía no ha tocado nada, entra sola (así nadie se queda con una versión
// vieja sin saberlo). Si ya está usando la app, solo sale el aviso con el botón «Actualizar»: nunca se le recarga a media clase. Una sola vez por visita.
for (const ev of ['pointerdown', 'keydown', 'touchstart']) addEventListener(ev, () => { tocada = true; }, { capture: true, passive: true });
const puedeSola = () => { try { return !tocada && performance.now() < 20000 && !sessionStorage.getItem('granma:auto'); } catch { return false; } };
const hayNueva = () => !!(registro?.waiting && navigator.serviceWorker.controller);

function mostrarAviso() {
  const a = document.getElementById('aviso-version'); if (!a) return;
  a.querySelector('[data-texto]').textContent = u('Hay una versión nueva de Granma Sazón.', 'There is a new version of Granma Sazón.');
  const b = a.querySelector('#btn-actualizar'); b.textContent = u('Actualizar', 'Update'); b.disabled = false; a.hidden = false;
}

/** Pone a funcionar la versión nueva y recarga. Devuelve false si no hay ninguna esperando. */
export function aplicarActualizacion() {
  if (!registro?.waiting) return false;
  pedida = true; registro.waiting.postMessage('actualizar');
  setTimeout(() => { if (pedida) location.reload(); }, 4000);        // por si el navegador no avisa del cambio
  return true;
}

export function vigilarActualizaciones(reg) {
  registro = reg;
  const revisar = () => {
    if (!hayNueva()) return;
    mostrarAviso(); dispatchEvent(new Event('version-nueva'));
    if (puedeSola()) { try { sessionStorage.setItem('granma:auto', '1'); } catch { /* sin almacenamiento */ } document.getElementById('btn-actualizar')?.click(); }
  };
  // Se sigue a la versión nueva desde que EMPIEZA a instalarse. Si ya venía instalándose cuando la app empezó a vigilar (la app espera unos segundos
  // antes de registrar el service worker), el aviso «updatefound» ya pasó y, sin esto, el botón «Actualizar» nunca salía.
  const seguir = (w) => { if (!w) return; if (w.state === 'installed') revisar(); else w.addEventListener('statechange', () => { if (w.state === 'installed') revisar(); }); };
  reg.addEventListener('updatefound', () => seguir(reg.installing));
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (pedida) { pedida = false; location.reload(); } });
  document.getElementById('btn-actualizar')?.addEventListener('click', (e) => { const b = e.currentTarget; b.disabled = true; b.textContent = u('Actualizando…', 'Updating…'); aplicarActualizacion(); });
  seguir(reg.installing); revisar();
  // Al volver a la app (en el iPhone casi nunca se cierra del todo) se mira de inmediato si ya hay una esperando y se busca otra.
  const buscar = () => { revisar(); if (navigator.onLine) reg.update().then(() => { seguir(reg.installing); revisar(); }).catch(() => { /* sin red: se intenta después */ }); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
  setInterval(buscar, 30 * 60000);
  buscar();                                   // se busca de una vez al abrir, sin esperar a que se vuelva a la app
}

/** Botón «Buscar actualización»: 'nueva' (ya está lista para entrar), 'al-dia', 'sin-red' o 'sin' (el navegador no guarda la app). */
export async function buscarActualizacion() {
  if (!registro) return 'sin';
  if (hayNueva()) return 'nueva';
  try { await registro.update(); } catch { return 'sin-red'; }
  for (let i = 0; i < 60 && registro.installing; i++) await new Promise((r) => setTimeout(r, 500));   // la nueva tarda unos segundos en bajar
  if (hayNueva()) { mostrarAviso(); return 'nueva'; }
  return 'al-dia';
}

/** La versión que está funcionando ahora (se la pregunta al service worker). Vacío si todavía no hay. */
export function versionInstalada() {
  return new Promise((ok) => {
    const sw = navigator.serviceWorker?.controller; if (!sw) return ok('');
    const canal = new MessageChannel(), t = setTimeout(() => ok(''), 1500);
    canal.port1.onmessage = (e) => { clearTimeout(t); ok(String(e.data || '')); };
    sw.postMessage('version', [canal.port2]);
  });
}
