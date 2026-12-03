// Paquetes para usar sin internet: cada uno vive en su propio Cache Storage (granma-pkg-<id>-f<FMT>).
// La descarga se puede pausar y reanudar (lo ya guardado no se vuelve a bajar) y se reanuda sola al volver el internet.
import { paquetes } from './datos.js';
const FMT = 1;
const nombreCache = (id) => `granma-pkg-${id}-f${FMT}`;
const LLAVE = 'granma:descargas';
const bus = new EventTarget();
export const alProgreso = (fn) => { const f = (e) => fn(e.detail); bus.addEventListener('p', f); return () => bus.removeEventListener('p', f); };
let marcas = {}; try { marcas = JSON.parse(localStorage.getItem(LLAVE)) || {}; } catch { marcas = {}; }
const guardarMarcas = () => { try { localStorage.setItem(LLAVE, JSON.stringify(marcas)); } catch { /* sin espacio */ } };
const activos = new Map();      // id -> { ctrl, manual }
const info = new Map();         // id -> { estado, hechos, total, bytes, msg }
const abs = (ruta) => new URL(ruta, document.baseURI).href;
export const hayCaches = () => 'caches' in window;

export async function listaPaquetes() { return (await paquetes()).paquetes; }

/** Estado real leyendo el Cache Storage: no | parcial | listo | bajando | pausa | proximamente */
export async function estadoDe(p) {
  if (p.proximamente) return { estado: 'proximamente', hechos: 0, total: 0, bytes: 0 };
  const vivo = info.get(p.id); if (vivo && (vivo.estado === 'bajando' || vivo.estado === 'pausa')) return { ...vivo };
  if (!hayCaches() || !(await caches.has(nombreCache(p.id)))) return { estado: 'no', hechos: 0, total: p.archivos.length, bytes: 0 };
  const cache = await caches.open(nombreCache(p.id)); const hechos = (await cache.keys()).filter((r) => !esPieza(r.url)).length;
  const listo = hechos >= p.archivos.length;
  return { estado: listo ? 'listo' : hechos ? 'parcial' : 'no', hechos, total: p.archivos.length, bytes: listo ? (marcas[p.id]?.bytes ?? p.bytes) : (marcas[p.id]?.bytes ?? 0) };
}
function emitir(id, datos) { info.set(id, { ...(info.get(id) || {}), ...datos }); bus.dispatchEvent(new CustomEvent('p', { detail: { id, ...info.get(id) } })); }

const PIEZA = 4 * 1024 * 1024;            // 4 MB: si se corta la red, solo se pierde el pedazo que iba bajando
const esPieza = (url) => /\?parte=\d+&de=\d+$/.test(url);
/** Baja un archivo por pedazos (HTTP Range). Lo ya bajado se guarda y, si se corta, al reanudar solo falta lo que no llegó. */
async function bajarArchivo(url, cache, signal, alBajar) {
  const primero = await fetch(url, { signal, cache: 'reload', headers: { Range: `bytes=0-${PIEZA - 1}` } });
  if (primero.status === 200) {                                   // el servidor no acepta pedazos: se baja completo de una vez
    const blob = await primero.blob(); await cache.put(url, new Response(blob, { headers: { 'Content-Type': primero.headers.get('Content-Type') || 'application/octet-stream' } }));
    alBajar(blob.size); return blob.size;
  }
  if (primero.status !== 206) throw new Error('http ' + primero.status);
  const total = +(primero.headers.get('Content-Range') || '').split('/')[1]; if (!(total > 0)) throw new Error('sin tamaño');
  const n = Math.ceil(total / PIEZA), tipo = primero.headers.get('Content-Type') || 'application/octet-stream';
  for (let i = 0; i < n; i++) {
    const clave = `${url}?parte=${i}&de=${n}`;
    if (await cache.match(clave)) continue;
    const res = i === 0 ? primero : await fetch(url, { signal, cache: 'reload', headers: { Range: `bytes=${i * PIEZA}-${Math.min(total, (i + 1) * PIEZA) - 1}` } });
    if (res.status !== 206) throw new Error('http ' + res.status);
    const blob = await res.blob(); if (!blob.size) throw new Error('pedazo vacío');
    await cache.put(clave, new Response(blob, { headers: { 'Content-Type': tipo } })); alBajar(blob.size);
  }
  const piezas = []; for (let i = 0; i < n; i++) piezas.push(await (await cache.match(`${url}?parte=${i}&de=${n}`)).blob());
  const completo = new Blob(piezas, { type: tipo });
  if (completo.size !== total) throw new Error('tamaño distinto');
  await cache.put(url, new Response(completo, { headers: { 'Content-Type': tipo } }));
  for (let i = 0; i < n; i++) await cache.delete(`${url}?parte=${i}&de=${n}`);
  return total;
}

export async function descargar(p, { manual = false } = {}) {
  if (!hayCaches()) return emitir(p.id, { estado: 'pausa', msg: 'noCaches' });
  if (activos.has(p.id) || p.proximamente) return;
  const ctrl = new AbortController(); activos.set(p.id, { ctrl });
  const cache = await caches.open(nombreCache(p.id));
  const guardadas = new Set((await cache.keys()).map((r) => r.url));
  const faltan = p.archivos.filter((a) => !guardadas.has(abs(a)));
  let hechos = p.archivos.length - faltan.length, bytes = marcas[p.id]?.bytes || 0;
  emitir(p.id, { estado: 'bajando', hechos, total: p.archivos.length, bytes, msg: '' });
  let fallo = null, i = 0;
  const obrero = async () => {
    while (i < faltan.length && !fallo && !ctrl.signal.aborted) {
      const ruta = faltan[i++];
      try {
        const tamano = await bajarArchivo(abs(ruta), cache, ctrl.signal, (n) => { bytes += n; marcas[p.id] = { ...(marcas[p.id] || {}), bytes }; guardarMarcas(); emitir(p.id, { estado: 'bajando', hechos, bytes }); });
        hechos++; marcas[p.id] = { ...(marcas[p.id] || {}), bytes };
        emitir(p.id, { estado: 'bajando', hechos, bytes });
      } catch (e) { if (!ctrl.signal.aborted) fallo = e; }
    }
  };
  await Promise.all(Array.from({ length: Math.min(4, faltan.length || 1) }, obrero));
  activos.delete(p.id);
  if (ctrl.signal.aborted) { emitir(p.id, { estado: 'pausa', msg: 'pausa' }); return; }
  if (fallo) { const sinRed = !navigator.onLine || /fetch|network|Failed|Load failed/i.test(String(fallo.message || fallo)); emitir(p.id, { estado: 'pausa', msg: sinRed ? 'corte' : 'error' }); if (sinRed) esperarInternet(p); return; }
  marcas[p.id] = { bytes, ver: FMT, datos: p.datos, fecha: Date.now() }; guardarMarcas();
  emitir(p.id, { estado: 'listo', hechos: p.archivos.length, bytes });
  pedirPersistencia();
}
/** Vuelve a traer lo «vivo» de un paquete que ya está bajado (los datos y las páginas chicas) y lo guarda para usar sin internet.
 *  Devuelve false si no hay red o algo falló; en ese caso no se anota nada y se intenta otra vez después. */
async function refrescarVivos(p) {
  const cache = await caches.open(nombreCache(p.id));
  const traer = async (ruta) => {
    // La dirección lleva la huella para que el service worker no devuelva la copia vieja; se guarda con la dirección de siempre.
    const res = await fetch(`${abs(ruta)}?datos=${p.datos}`, { cache: 'reload' }), tipo = res.headers.get('Content-Type') || 'application/octet-stream';
    if (!res.ok || (/text\/html/.test(tipo) && !ruta.endsWith('.html'))) throw new Error('http ' + res.status);
    await cache.put(abs(ruta), new Response(await res.blob(), { headers: { 'Content-Type': tipo } }));
  };
  try { for (let i = 0; i < p.vivos.length; i += 6) await Promise.all(p.vivos.slice(i, i + 6).map(traer)); } catch { return false; }
  marcas[p.id] = { ...(marcas[p.id] || {}), datos: p.datos }; guardarMarcas(); return true;
}
const sePuede = (p) => !p.proximamente && !!p.datos && !!p.vivos?.length && !activos.has(p.id);
/** Pone al día los datos (y páginas chicas) de los paquetes que la persona YA bajó. El service worker sirve esos paquetes tal cual, así que sin esto
 *  una copia bajada hace días se queda vieja para siempre (las recetas nuevas no salían). Solo baja lo «vivo» (poco peso); la Biblia, el audio y los
 *  modelos de voz no se tocan. Si falla la red se intenta otra vez después. Devuelve los ids de los paquetes que cambiaron. */
export async function ponerAlDia() {
  if (!hayCaches() || navigator.onLine === false) return [];
  const cambiados = [];
  for (const p of await listaPaquetes()) {
    if (!sePuede(p) || marcas[p.id]?.datos === p.datos || !(await caches.has(nombreCache(p.id)))) continue;   // sin huella distinta, o nunca lo bajó: nada que poner al día
    if (await refrescarVivos(p)) cambiados.push(p.id);
  }
  return cambiados;
}
/** Lo mismo pero de un solo paquete y sin mirar la huella: para cuando una pantalla ve que le faltan cosas (por ejemplo recetas que la lista de regiones
 *  nombra y la copia guardada no tiene). Devuelve true si se refrescó. */
export async function refrescarPaquete(id) {
  if (!hayCaches() || navigator.onLine === false) return false;
  const p = (await listaPaquetes()).find((x) => x.id === id);
  return !!p && sePuede(p) && (await caches.has(nombreCache(p.id))) && refrescarVivos(p);
}
export function pausar(id) { activos.get(id)?.ctrl.abort(); }
const esperando = new Set();
function esperarInternet(p) {
  if (esperando.has(p.id)) return; esperando.add(p.id);
  const alVolver = () => { removeEventListener('online', alVolver); esperando.delete(p.id); if (info.get(p.id)?.estado === 'pausa' && info.get(p.id)?.msg === 'corte') descargar(p); };
  addEventListener('online', alVolver);
}
export async function borrar(p) {
  pausar(p.id); activos.delete(p.id); info.delete(p.id);
  if (hayCaches()) await caches.delete(nombreCache(p.id));
  delete marcas[p.id]; guardarMarcas(); bus.dispatchEvent(new CustomEvent('p', { detail: { id: p.id, estado: 'no', hechos: 0, bytes: 0 } }));
}
export async function descargarTodo(lista) { for (const p of lista) if (!p.proximamente && !p.opcional && (await estadoDe(p)).estado !== 'listo') await descargar(p, { manual: true }); }

export async function espacio() {
  try { const e = await navigator.storage.estimate(); return { usado: e.usage || 0, cuota: e.quota || 0 }; } catch { return { usado: 0, cuota: 0 }; }
}
export async function pedirPersistencia() {
  try { if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true; return navigator.storage?.persist ? await navigator.storage.persist() : false; } catch { return false; }
}
export const esPersistente = async () => { try { return !!(await navigator.storage?.persisted?.()); } catch { return false; } };
/** ¿Está este paquete listo para usar sin internet? */
export async function paqueteListo(id) { const p = (await listaPaquetes()).find((x) => x.id === id); return p ? (await estadoDe(p)).estado === 'listo' : false; }
