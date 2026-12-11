// Manejar con amigos (parte D, SPEC-manejo-en-linea §6). Aquí vive lo que la vista #/manejar necesita para jugar en línea:
//   · la sala viva: la conexión se guarda FUERA de la vista, así sobrevive al cambio de ruta hacia el lugar de la sala;
//   · crear una sala y entrar con código (con los errores dichos en palabras sencillas);
//   · el «puente» que junta el tránsito local con los carros de los amigos (para la escena y para el árbitro de la carrera);
//   · la capa del juego: quién está, el código para invitar, los saludos fijos y el apodo encima de cada carro.
// Privacidad (aprobada por el dueño): solo viaja el apodo, el código de la sala y por dónde va el carro mientras se juega. Sin chat.
import { u } from '../state.js';
import { crearSalaEnLinea } from '../manejo/en-linea.js';
import { sfx } from '../audio.js';
import { PISTAS } from '../manejo/pista.js';

export const RE_CODIGO = /^[A-HJKMNP-Z2-9]{5}$/;
export const normCodigo = (c) => { const s = String(c ?? '').trim().toUpperCase(); return RE_CODIGO.test(s) ? s : null; };
const RE_ID = /^[a-z0-9-]{1,40}$/;

/** Partes de la ruta después del código → lugar del servidor: ['ciudad'] · ['pista', id] · ['viaje', o, d]. */
export function lugarDeArgs(partes) {
  const [a, b, c] = Array.isArray(partes) ? partes.map((p) => decodeURIComponent(String(p ?? ''))) : [];
  if (a === 'ciudad') return 'ciudad';
  if (a === 'pista' && PISTAS.some((p) => p.id === b)) return `pista:${b}`;
  if (a === 'viaje' && RE_ID.test(b) && RE_ID.test(c) && b !== c) return `viaje:${b}:${c}`;
  return null;
}
export const rutaSala = (codigo, lugar) => `#/manejar/sala/${codigo}/${String(lugar).split(':').map(encodeURIComponent).join('/')}`;
export const enlaceInvitacion = (codigo, lugar) => `https://granmasazon.app/${rutaSala(codigo, lugar)}`;

// ---------------------------------------------------------------- la sala viva (una a la vez)
let viva = null; // { codigo, cliente }
export const salaViva = (codigo) => (viva && viva.codigo === codigo ? viva.cliente : null);
export function cerrarSala() { const v = viva; viva = null; if (v) { try { v.cliente.cerrar(); } catch { /* ya */ } } }
/** Al desmontar la vista: si la nueva ruta ya no es esta sala, se sale de ella (y el servidor la borra si era el último). */
export function cerrarSiSalio() { if (viva && !location.hash.startsWith(`#/manejar/sala/${viva.codigo}/`)) cerrarSala(); }

const urlSala = (codigo) => `${location.protocol === 'http:' ? 'ws:' : 'wss:'}//${location.host}/api/manejo/sala/${codigo}`;

export const TEXTO_ERROR = {
  'sin-salas': () => u('El juego en línea no está disponible ahorita. Intenta más tarde.', 'Online play isn’t available right now. Try again later.'),
  red: () => u('No hay conexión a internet. Revisa tu señal e intenta otra vez.', 'No internet connection. Check your signal and try again.'),
  'no-existe': () => u('No encontramos esa sala. Revisa el código: quizá ya terminó.', 'We couldn’t find that room. Check the code: maybe it already ended.'),
  llena: () => u('Esa sala ya está llena.', 'That room is full.'),
  apodo: () => u('Escribe un apodo de 1 a 16 letras o números, sin palabras feas.', 'Write a nickname of 1 to 16 letters or numbers, no bad words.'),
  'apodo-repetido': () => u('Alguien de la sala ya usa ese apodo. Escoge otro.', 'Someone in the room already uses that nickname. Pick another.'),
  codigo: () => u('El código tiene 5 letras o números.', 'The code has 5 letters or numbers.'),
  lugar: () => u('Ese lugar no se puede jugar en línea.', 'That place can’t be played online.'),
};
export const textoError = (e) => (TEXTO_ERROR[e] || TEXTO_ERROR.red)();

/** Pide una sala nueva al servidor → { ok, codigo } | { ok: false, error }. */
export async function crearSala(lugar) {
  try {
    const r = await fetch('/api/manejo/crear', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lugar }) });
    const d = await r.json().catch(() => ({}));
    if (r.ok && d && d.ok && normCodigo(d.codigo)) return { ok: true, codigo: normCodigo(d.codigo) };
    return { ok: false, error: (d && d.error) || (r.status === 503 ? 'sin-salas' : 'red') };
  } catch { return { ok: false, error: 'red' }; }
}

/** Conecta a una sala y espera la bienvenida → { ok, cliente, bienvenida } | { ok: false, error }. */
export function entrarSala({ codigo, apodo, veh, espera = 9000 }) {
  cerrarSala();
  return new Promise((resolver) => {
    let cliente;
    try { cliente = crearSalaEnLinea({ url: urlSala(codigo), apodo, veh }); } catch { resolver({ ok: false, error: 'red' }); return; }
    let listo = false;
    const quitar = [];
    const fin = (r) => {
      if (listo) return; listo = true; clearTimeout(t);
      for (const q of quitar) { try { q(); } catch { /* ya */ } }
      if (r.ok) viva = { codigo, cliente }; else { try { cliente.cerrar(); } catch { /* ya */ } }
      resolver(r);
    };
    const t = setTimeout(() => fin({ ok: false, error: navigator.onLine === false ? 'red' : 'no-existe' }), espera);
    quitar.push(cliente.on('bienvenida', (b) => fin({ ok: true, cliente, bienvenida: b })));
    quitar.push(cliente.on('error', (e) => fin({ ok: false, error: typeof e === 'string' ? e : (e && (e.e || e.error)) || 'red' })));
    // si la primera conexión no llega a abrir (código que no existe, sin red), el cliente se pone a reintentar: se avisa de una vez
    quitar.push(cliente.on('estado', (s) => { if (s === 'reconectando' || s === 'cerrado') fin({ ok: false, error: navigator.onLine === false ? 'red' : 'no-existe' }); }));
  });
}

/** Lugar de salida de la persona número n en una pista: adelante los primeros; el último lugar es la salida de siempre. */
export function salidaDe(datos, n) {
  const lugares = [...(Array.isArray(datos.parrilla) ? datos.parrilla : []), datos.salida].filter(Boolean);
  return lugares[Math.max(0, (n || 1) - 1) % lugares.length];
}

/**
 * Puente con la forma del tránsito (`autos`, `paso`, `cajas`, `reiniciar`): junta el tránsito local (si hay) con los carros de los amigos.
 * Los amigos son fantasmas: no tienen cajas. `amigos` da solo los de la sala (para el árbitro de la carrera).
 */
export function crearPuente(base) {
  let cliente = null;
  const autos = [], vacio = [];
  return {
    autos,
    conectar(c) { cliente = c || null; },
    amigos: { get autos() { return cliente ? cliente.autos : vacio; } },
    paso(dt, jugador, corriendo) {
      if (base) base.paso(dt, jugador, corriendo);
      if (cliente) cliente.paso(dt, jugador, corriendo);
      autos.length = 0;
      if (base) for (const a of base.autos) autos.push(a);
      if (cliente) for (const a of cliente.autos) autos.push(a);
    },
    cajas() { return base ? base.cajas() : vacio; },
    reiniciar(e) { if (base && typeof base.reiniciar === 'function') base.reiniciar(e); },
  };
}

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const GESTOS = { claxon: '📯', saludo: '👋', bien: '👏' };
const NOMBRE_GESTO = { claxon: () => u('Tocar el claxon', 'Honk'), saludo: () => u('Saludar', 'Wave'), bien: () => u('¡Bien!', 'Nice!') };
function claxon() { try { sfx(392, 0.18, 0, 'square', 0.06); sfx(494, 0.18, 0, 'square', 0.05); } catch { /* sin sonido */ } }

/**
 * Capa del juego en línea sobre la vista. Devuelve { cuadro(), destruir() }: `cuadro` acomoda las etiquetas cada cuadro.
 * @param {{ mj: HTMLElement, escena, cliente, codigo: string, lugar: string, carrera: boolean, alEmpezar(): void }} op
 */
export function montarCapaAmigos({ mj, escena, cliente, codigo, lugar, carrera, alEmpezar }) {
  const capa = document.createElement('div');
  capa.className = 'mj-amigos';
  capa.innerHTML = `
    <div class="mj-sala" role="group" aria-label="${u('Sala en línea', 'Online room')}">
      <p class="mj-sala-cod"><span>${u('Sala', 'Room')}</span> <b data-sala-codigo>${esc(codigo)}</b>
        <a class="mj-btn mj-sec mj-invitar" data-invitar target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(u('¡Vamos a manejar juntos en Granma Sazón! Entra con el código ', 'Let’s drive together in Granma Sazón! Join with code ') + codigo + ': ' + enlaceInvitacion(codigo, lugar))}">${u('Invitar', 'Invite')}</a></p>
      <ul class="mj-quien" data-quien aria-live="polite"></ul>
      ${carrera ? `<p class="mj-espera" data-espera hidden></p><button type="button" class="mj-btn mj-primario" data-accion="sala-empezar" hidden>🏁 ${u('Empezar carrera', 'Start race')}</button>` : ''}
    </div>
    <div class="mj-gestos" role="group" aria-label="${u('Saludos', 'Greetings')}">
      ${Object.keys(GESTOS).map((g) => `<button type="button" class="mj-btn mj-icono" data-gesto="${g}" aria-label="${NOMBRE_GESTO[g]()}">${GESTOS[g]}</button>`).join('')}
    </div>
    <p class="mj-burbuja" data-burbuja role="status" aria-live="polite" hidden></p>
    <div class="mj-etiquetas" data-etiquetas aria-hidden="true"></div>`;
  mj.appendChild(capa);
  const $ = (s) => capa.querySelector(s);
  const elQuien = $('[data-quien]'), elEtq = $('[data-etiquetas]'), elBur = $('[data-burbuja]'), elEsp = $('[data-espera]'), btnEmp = $('[data-accion="sala-empezar"]');
  const etiquetas = new Map(); // n → elemento
  let tBur = 0;

  function apodoDe(n) { const j = (cliente.info().jugadores || []).find((x) => x.n === n); return j ? j.apodo : ''; }
  function colorDe(n) { const a = cliente.autos.find((x) => x.n === n); return a ? a.color : null; }
  function pintarQuien() {
    const inf = cliente.info();
    const lista = [...(inf.jugadores || [])].sort((a, b) => a.n - b.n);
    elQuien.innerHTML = lista.map((j) => {
      const yo = j.n === inf.yo, col = yo ? "var(--mj-yo, #fff)" : j.color || colorDe(j.n) || "#ccc";
      return `<li${yo ? ' data-yo' : ''}><i style="background:${esc(col)}"></i>${esc(j.apodo)}${yo ? ` <small>(${u('tú', 'you')})</small>` : ''}${j.n === inf.anfitrion ? ' <span aria-label="' + u('anfitrión', 'host') + '">⭐</span>' : ''}</li>`;
    }).join('');
    if (carrera) {
      const enCurso = carreraEnCurso(inf);
      const soyAnfitrion = inf.anfitrion === inf.yo;
      btnEmp.hidden = !soyAnfitrion || enCurso;
      elEsp.hidden = soyAnfitrion && !enCurso;
      elEsp.textContent = enCurso ? u('Carrera en curso…', 'Race in progress…') : u(`Esperando a que ${apodoDe(inf.anfitrion) || 'el anfitrión'} empiece la carrera.`, `Waiting for ${apodoDe(inf.anfitrion) || 'the host'} to start the race.`);
    }
  }
  function carreraEnCurso(inf) {
    if (!inf.salida) return false;
    const hora = cliente.horaServidor();
    if (hora > inf.salida + 15 * 60 * 1000) return false;
    const metas = Array.isArray(inf.metas) ? inf.metas : [];
    return metas.length < (inf.jugadores || []).length;
  }
  function burbuja(txt) {
    elBur.textContent = txt; elBur.hidden = false;
    clearTimeout(tBur); tBur = setTimeout(() => { elBur.hidden = true; }, 2400);
  }

  const quitar = [
    cliente.on('entra', (j) => { pintarQuien(); if (j && j.apodo) burbuja(u(`${j.apodo} entró a la sala`, `${j.apodo} joined the room`)); }),
    cliente.on('sale', () => pintarQuien()),
    cliente.on('anfitrion', () => pintarQuien()),
    cliente.on('veh', () => pintarQuien()),
    cliente.on('salida', () => pintarQuien()),
    cliente.on('metas', () => pintarQuien()),
    cliente.on('bienvenida', () => pintarQuien()),
    cliente.on('gesto', (m) => { if (!m || !GESTOS[m.g]) return; burbuja(`${apodoDe(m.n)} ${GESTOS[m.g]}`); if (m.g === 'claxon') claxon(); }),
    cliente.on('estado', (s) => { capa.dataset.estado = s; if (s === 'reconectando') burbuja(u('Se fue la señal… volviendo a entrar', 'Signal lost… reconnecting')); }),
  ];
  pintarQuien();
  // la lista se repinta un ratito después de que llega la primera posición de alguien (ahí ya tiene color)
  const tPintar = setInterval(pintarQuien, 2000);

  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !capa.contains(b)) return;
    if (b.dataset.gesto) { cliente.gesto(b.dataset.gesto); if (b.dataset.gesto === 'claxon') claxon(); burbuja(`${u('Tú', 'You')} ${GESTOS[b.dataset.gesto]}`); }
    else if (b.dataset.accion === 'sala-empezar') { cliente.empezar(); if (typeof alEmpezar === 'function') alEmpezar(); }
  }
  capa.addEventListener('click', alClic);

  // etiquetas con el apodo encima de cada carro (solo transform: no mueve el diseño)
  function cuadro() {
    const vivos = new Set();
    for (const a of cliente.autos) {
      if (!a || !Number.isFinite(a.x)) continue;
      vivos.add(a.n);
      let el = etiquetas.get(a.n);
      if (!el) { el = document.createElement('span'); el.className = 'mj-etq'; elEtq.appendChild(el); etiquetas.set(a.n, el); }
      const txt = a.apodo || apodoDe(a.n);
      if (el.textContent !== txt) el.textContent = txt;
      const p = escena.aPantalla(a.x, (Number.isFinite(a.y) ? a.y : 0) + 1.9, a.z);
      if (!p || p.d > 140) { if (!el.hidden) el.hidden = true; continue; }
      if (el.hidden) el.hidden = false;
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = a.quieto ? '0.55' : '1';
    }
    for (const [n, el] of etiquetas) if (!vivos.has(n)) { el.remove(); etiquetas.delete(n); }
  }

  return {
    cuadro,
    pintar: pintarQuien,
    burbuja,
    destruir() { for (const q of quitar) { try { q(); } catch { /* ya */ } } clearInterval(tPintar); clearTimeout(tBur); capa.removeEventListener('click', alClic); capa.remove(); },
  };
}
