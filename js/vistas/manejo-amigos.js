// Manejar con amigos (parte D, SPEC-manejo-en-linea §6). Aquí vive lo que la vista #/manejar necesita para jugar en línea:
//   · la sala viva: la conexión se guarda FUERA de la vista, así sobrevive al cambio de ruta hacia el lugar de la sala;
//   · crear una sala y entrar con código (con los errores dichos en palabras sencillas);
//   · el «puente» que junta el tránsito local con los carros de los amigos (para la escena y para el árbitro de la carrera);
//   · la capa del juego: quién está, el código para invitar, los saludos fijos y el apodo encima de cada carro.
// Privacidad (aprobada por el dueño): solo viaja el apodo, el código de la sala y por dónde va el carro mientras se juega. Sin chat.
// En vivo abierto (SPEC-manejo-mar-en-vivo §5): en la ciudad, un viaje, un paseo o el mar la persona se junta con quien esté ahí. En esas
// salas la app ofrece un apodo al azar («Colibrí 27») y cada quien puede escribir el suyo (con el mismo filtro de la sala; la nota le pide no usar su nombre
// completo); y cada quien puede ocultar a otra.
// Carreras en vivo (SPEC-manejo-lugares §7): cada pista tiene su sala abierta; se entra a correr (anotada en la fila) o solo a ver, con el
// mismo apodo al azar. El tablero «Carreras en vivo» pregunta solo cuántas personas corren y miran en cada pista (números, sin apodos).
import { u, figuraJuego } from '../state.js';
import { crearSalaEnLinea } from '../manejo/en-linea.js';
import { sfx } from '../audio.js';
import { PISTAS } from '../manejo/pista.js';
import { esMundoExtra } from '../manejo/mundos.js';

export const RE_CODIGO = /^[A-HJKMNP-Z2-9]{5}$/;
export const normCodigo = (c) => { const s = String(c ?? '').trim().toUpperCase(); return RE_CODIGO.test(s) ? s : null; };
const RE_ID = /^[a-z0-9-]{1,40}$/;

/** Partes de la ruta después del código → lugar del servidor: ['ciudad'] · ['pista', id] · ['viaje', o, d]. */
export function lugarDeArgs(partes) {
  const [a, b, c] = Array.isArray(partes) ? partes.map((p) => decodeURIComponent(String(p ?? ''))) : [];
  if (a === 'ciudad' && b === undefined) return 'ciudad';
  if (a === 'mar') return 'mar';
  if (esMundoExtra(a) && b === undefined) return a;
  if (a === 'pista' && PISTAS.some((p) => p.id === b && !p.objetos)) return `pista:${b}`;
  if (a === 'viaje' && RE_ID.test(b) && RE_ID.test(c) && b !== c) return `viaje:${b}:${c}`;
  return null;
}
export const rutaSala = (codigo, lugar) => `#/manejar/sala/${codigo}/${String(lugar).split(':').map(encodeURIComponent).join('/')}`;
export const enlaceInvitacion = (codigo, lugar) => `https://granmasazon.app/${rutaSala(codigo, lugar)}`;

// ---------------------------------------------------------------- la sala viva (una a la vez)
let viva = null; // { codigo, cliente, publica? }
export const salaViva = (codigo) => (viva && viva.codigo === codigo ? viva.cliente : null);
/** Cambié mi figura a media partida: si estoy en una sala, se le avisa (para que me dibujen así cuando camino). */
export function figuraEnSala(q) { if (viva) { try { viva.cliente.cambiarFigura(q); } catch { /* sin sala */ } } }
export function cerrarSala() { const v = viva; viva = null; if (v) { try { v.cliente.cerrar(); } catch { /* ya */ } } }
/** Al desmontar la vista: si la nueva ruta ya no es esta sala, se sale de ella (y el servidor la borra si era el último). */
export function cerrarSiSalio() { if (viva && (viva.publica || !location.hash.startsWith(`#/manejar/sala/${viva.codigo}/`))) cerrarSala(); }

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
  return conectar({ url: urlSala(codigo), apodo, veh, espera, clave: codigo, publica: false });
}
function conectar({ url, apodo, veh, espera, clave: codigo, publica, rol }) {
  cerrarSala();
  return new Promise((resolver) => {
    let cliente;
    // la figura elegida (mijo o mija) va a la sala para que los demás la dibujen así cuando camina (aprobado por el dueño en dic 2026)
    const quien = figuraJuego();
    try { cliente = crearSalaEnLinea(rol ? { url, apodo, veh, rol, quien } : { url, apodo, veh, quien }); } catch { resolver({ ok: false, error: 'red' }); return; }
    let listo = false;
    const quitar = [];
    const fin = (r) => {
      if (listo) return; listo = true; clearTimeout(t);
      for (const q of quitar) { try { q(); } catch { /* ya */ } }
      if (r.ok) viva = { codigo, cliente, publica }; else { try { cliente.cerrar(); } catch { /* ya */ } }
      resolver(r);
    };
    const t = setTimeout(() => fin({ ok: false, error: navigator.onLine === false ? 'red' : 'no-existe' }), espera);
    quitar.push(cliente.on('bienvenida', (b) => fin({ ok: true, cliente, bienvenida: b })));
    quitar.push(cliente.on('error', (e) => fin({ ok: false, error: typeof e === 'string' ? e : (e && (e.e || e.error)) || 'red' })));
    // si la primera conexión no llega a abrir (código que no existe, sin red), el cliente se pone a reintentar: se avisa de una vez
    quitar.push(cliente.on('estado', (s) => { if (s === 'reconectando' || s === 'cerrado') fin({ ok: false, error: navigator.onLine === false ? 'red' : 'no-existe' }); }));
  });
}

// ---------------------------------------------------------------- en vivo abierto
const ANIMALES = ['Colibrí', 'Jaguar', 'Quetzal', 'Ajolote', 'Águila', 'Coyote', 'Tortuga', 'Delfín', 'Mariposa', 'Venado', 'Tucán', 'Ocelote', 'Cenzontle', 'Armadillo', 'Iguana', 'Pelícano', 'Ballena', 'Tlacuache', 'Guacamaya', 'Conejo'];
export const RE_APODO_AUTO = new RegExp(`^(${ANIMALES.join('|')}) ([1-9]|[1-9][0-9])$`);
/** Apodo al azar para las salas abiertas («Colibrí 27»): un animal de México y un número del 1 al 99. Es el que se ofrece al empezar; cada quien puede escribir el suyo. */
// Mismo filtro que usa la sala (servidor/comun/apodo.js; esa carpeta no viaja a la app, y test/manejo-apodo.test.mjs vigila que sigan iguales):
// si el apodo escrito no pasara en la sala, se dice aquí antes de entrar, no «se juega a solas» sin explicar por qué.
const FEAS = /(puto|puta|pendej|verga|chinga|mierda|culer|cabron|cabrón|joto|pinche|fuck|shit|bitch|dick|pussy|nazi|sex|porn|idiot|estupid|estúpid|tont[oa]|idiota|marica|naco)/i;
/** El apodo limpio si vale (1 a 16 letras, números y espacios, sin palabras feas); si no, null. */
export function apodoValido(a) {
  const s = String(a ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{N} ]{1,16}$/u.test(s)) return null;
  if (FEAS.test(s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || FEAS.test(s)) return null;
  return s;
}
/** Si el apodo escrito ya lo trae alguien de la sala: «Chayo» → «Chayo 2», «Chayo 3»… (cabe en 16). */
export function apodoConNumero(base, k) { const fin = ` ${k}`; return `${String(base).slice(0, 16 - fin.length).trimEnd()}${fin}`; }
export function apodoAuto(azar = Math.random) {
  const dado = (k) => { const x = Math.floor(Number(azar()) * k); return Number.isFinite(x) ? Math.min(k - 1, Math.max(0, x)) : 0; };
  const a = dado(ANIMALES.length), n = 1 + dado(99);
  return `${ANIMALES[a]} ${n}`;
}
/** Ruta de la sala abierta de un lugar: 'ciudad' · 'mar' · un lugar de MUNDOS (pueblo…) · 'paseo:{id}' · 'viaje:{o}:{d}' (las pistas no tienen). null si no vale. */
export function rutaPublica(lugar) {
  const [a, b, c, d] = String(lugar ?? '').split(':');
  if ((a === 'ciudad' || a === 'mar' || esMundoExtra(a)) && b === undefined) return a;
  if (a === 'paseo' && RE_ID.test(b || '') && c === undefined) return `paseo/${b}`;
  if (a === 'viaje' && RE_ID.test(b || '') && RE_ID.test(c || '') && b !== c && d === undefined) return `viaje/${b}/${c}`;
  return null;
}
const urlPublica = (ruta) => `${location.protocol === 'http:' ? 'ws:' : 'wss:'}//${location.host}/api/manejo/publica/${ruta}`;

/**
 * Entra a la sala abierta del lugar → { ok, cliente, bienvenida, apodo } | { ok: false, error }. Si el apodo ya lo trae alguien
 * de la sala: el al azar se cambia por otro y el escrito lleva un número («Chayo 2»), hasta 3 veces. `apodo` es el que la persona ya tenía (al azar o escrito por ella); si no vale, uno nuevo al azar.
 */
export async function entrarPublica({ lugar, apodo, veh, espera = 9000, azar = Math.random }) {
  const ruta = rutaPublica(lugar);
  if (!ruta) return { ok: false, error: 'lugar' };
  const propio = !RE_APODO_AUTO.test(apodo || '') && apodoValido(apodo); // el que la persona escribió (null si no hay o no vale)
  let ap = propio || (RE_APODO_AUTO.test(apodo || '') ? apodo : apodoAuto(azar)), ultimo = { ok: false, error: 'red' };
  for (let k = 0; k < 3; k++) {
    ultimo = await conectar({ url: urlPublica(ruta), apodo: ap, veh, espera, clave: `pub:${lugar}`, publica: true });
    if (ultimo.ok) return { ...ultimo, apodo: ap };
    if (ultimo.error !== 'apodo-repetido') break;
    ap = propio ? apodoConNumero(propio, k + 2) : apodoAuto(azar);
  }
  return ultimo;
}

// ---------------------------------------------------------------- carreras en vivo
export const pistaVivo = (id) => (PISTAS.some((p) => p.id === id && !p.objetos) ? id : null); // las carreras de fiesta son solo contra la computadora
/** Ruta de la vista: correr (anotada) o solo ver una carrera en vivo. */
export const rutaVivo = (id, rol) => `#/manejar/vivo/${encodeURIComponent(id)}/${rol === 'corre' ? 'corre' : 've'}`;
const urlCarrera = (id) => `${location.protocol === 'http:' ? 'ws:' : 'wss:'}//${location.host}/api/manejo/carrera/${encodeURIComponent(id)}`;

/** Entra a la sala abierta de una pista → { ok, cliente, bienvenida, apodo } | { ok: false, error }. Mismo apodo al azar que en vivo. */
export async function entrarCarreraVivo({ pista, rol, apodo, veh, espera = 9000, azar = Math.random }) {
  const id = pistaVivo(pista);
  if (!id) return { ok: false, error: 'lugar' };
  const r0 = rol === 'corre' ? 'corre' : 've';
  const propio = !RE_APODO_AUTO.test(apodo || '') && apodoValido(apodo);
  let ap = propio || (RE_APODO_AUTO.test(apodo || '') ? apodo : apodoAuto(azar)), ultimo = { ok: false, error: 'red' };
  for (let k = 0; k < 3; k++) {
    ultimo = await conectar({ url: urlCarrera(id), apodo: ap, veh, espera, clave: `pub:pista:${id}`, publica: true, rol: r0 });
    if (ultimo.ok) return { ...ultimo, apodo: ap };
    if (ultimo.error !== 'apodo-repetido') break;
    ap = propio ? apodoConNumero(propio, k + 2) : apodoAuto(azar);
  }
  return ultimo;
}

/** El tablero: cuántas personas corren y miran en cada pista → { ok, pistas: [{ id, parrilla, corren, ven, corriendo }] } | { ok: false }. */
export async function pedirCarreras(f = typeof fetch === 'function' ? fetch : null) {
  if (!f) return { ok: false };
  try {
    const r = await f('/api/manejo/carreras', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    const d = await r.json().catch(() => null);
    if (!r.ok || !d || d.ok !== true || !Array.isArray(d.pistas)) return { ok: false };
    const n = (x) => (Number.isInteger(x) && x >= 0 && x < 1000 ? x : 0);
    const pistas = d.pistas.filter((p) => p && pistaVivo(p.id)).map((p) => ({ id: p.id, parrilla: n(p.parrilla), corren: n(p.corren), ven: n(p.ven), corriendo: p.corriendo === true }));
    return { ok: true, pistas };
  } catch { return { ok: false }; }
}

/** Lugar de salida de la persona número n en una pista: adelante los primeros; el último lugar es la salida de siempre. */
export function salidaDe(datos, n) {
  const lugares = [...(Array.isArray(datos.parrilla) ? datos.parrilla : []), datos.salida].filter(Boolean);
  return lugares[Math.max(0, (n || 1) - 1) % lugares.length];
}

export { crearPuente } from '../manejo/puente.js';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const GESTOS = { claxon: '📯', saludo: '👋', bien: '👏' };
const NOMBRE_GESTO = { claxon: () => u('Tocar el claxon', 'Honk'), saludo: () => u('Saludar', 'Wave'), bien: () => u('¡Bien!', 'Nice!') };
/** Frases fijas para cotorrear sin chat: nadie escribe, así que no caben malas palabras. Por la sala viaja solo la clave. */
export const FRASES = {
  chido: () => u('¡Qué chido!', 'So cool!'), vamonos: () => u('¡Vámonos!', 'Let’s go!'), sigueme: () => u('¡Sígueme!', 'Follow me!'), esperame: () => u('¡Espérame!', 'Wait for me!'),
  orale: () => u('¡Órale!', 'Wow!'), gracias: () => u('¡Gracias!', 'Thanks!'), viaje: () => u('¡Buen viaje!', 'Have a nice trip!'), bonito: () => u('¡Qué bonito!', 'How pretty!'),
};
/** Lo que se lee en la burbuja: el dibujito del saludo o la frase, en el idioma de quien la ve. */
const textoGesto = (g) => (GESTOS[g] ? GESTOS[g] : FRASES[g] ? FRASES[g]() : '');
function claxon() { try { sfx(392, 0.18, 0, 'square', 0.06); sfx(494, 0.18, 0, 'square', 0.05); } catch { /* sin sonido */ } }

/**
 * Capa del juego en línea sobre la vista. Devuelve { cuadro(), destruir() }: `cuadro` acomoda las etiquetas cada cuadro.
 * @param {{ mj: HTMLElement, escena, cliente, codigo: string, lugar: string, carrera: boolean, alEmpezar(): void, publica?: boolean, alApagar?(): void }} op
 * En las salas abiertas (`publica`) la lista va plegada, cada quien puede dejar de ver a otra persona y «Jugar a solas» llama a `alApagar`.
 * En una carrera en vivo (`vivo`, además de `publica`) arriba va cómo va la fila («Sale en 12 s»), el botón para anotarse o solo ver
 * (`alAnotar(si)`) y, mientras se mira, «Ver a otro» (`alOtro()`); «Salir» llama a `alApagar`.
 */
export function montarCapaAmigos({ mj, escena, cliente, codigo, lugar, carrera, alEmpezar, publica = false, alApagar, vivo = false, alAnotar, alOtro }) {
  const capa = document.createElement('div');
  capa.className = 'mj-amigos';
  capa.innerHTML = `
    ${publica ? `<div class="mj-sala mj-vivo" role="group" aria-label="${vivo ? u('Carrera en vivo', 'Live race') : u('En vivo', 'Live')}">
      ${vivo ? `<div class="mj-fila-vivo">
        <p class="mj-fila-estado" data-fila-estado aria-live="polite"></p>
        <div class="mj-fila-botones">
          <button type="button" class="mj-btn mj-primario" data-accion="vivo-anotar" aria-pressed="false"></button>
          <button type="button" class="mj-btn mj-sec" data-accion="vivo-otro" hidden>🎥 ${u('Ver a otro', 'Watch another')}</button>
        </div>
      </div>` : ''}
      <button type="button" class="mj-btn mj-vivo-btn" data-accion="vivo-lista" aria-expanded="false" aria-label="${u('Quién está aquí', 'Who is here')}"><span aria-hidden="true">🌐</span> <b data-vivo-n>1</b></button>
      <div data-vivo-panel hidden>
        <ul class="mj-quien" data-quien aria-live="polite"></ul>
        <p class="mj-espera" data-vivo-nadie hidden>${u('Aún no hay nadie más por aquí.', 'No one else is around yet.')}</p>
        <button type="button" class="mj-btn mj-sec mj-vivo-apagar" data-accion="vivo-apagar">${vivo ? u('Salir de la carrera en vivo', 'Leave the live race') : u('Jugar a solas', 'Play alone')}</button>
      </div>
    </div>` : `<div class="mj-sala" role="group" aria-label="${u('Sala en línea', 'Online room')}">
      <p class="mj-sala-cod"><span>${u('Sala', 'Room')}</span> <b data-sala-codigo>${esc(codigo)}</b>
        <a class="mj-btn mj-sec mj-invitar" data-invitar target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(u('¡Vamos a manejar juntos en Granma Sazón! Entra con el código ', 'Let’s drive together in Granma Sazón! Join with code ') + codigo + ': ' + enlaceInvitacion(codigo, lugar))}">${u('Invitar', 'Invite')}</a></p>
      <ul class="mj-quien" data-quien aria-live="polite"></ul>
      ${carrera ? `<p class="mj-espera" data-espera hidden></p><button type="button" class="mj-btn mj-primario" data-accion="sala-empezar" hidden>🏁 ${u('Empezar carrera', 'Start race')}</button>` : ''}
    </div>`}
    <div class="mj-gestos" role="group" aria-label="${u('Saludos', 'Greetings')}">
      ${Object.keys(GESTOS).map((g) => `<button type="button" class="mj-btn mj-icono" data-gesto="${g}" aria-label="${NOMBRE_GESTO[g]()}">${GESTOS[g]}</button>`).join('')}
      <button type="button" class="mj-btn mj-icono" data-accion="frases" aria-expanded="false" aria-label="${u('Frases divertidas', 'Fun phrases')}">💬</button>
      <div class="mj-frases" data-frases role="group" aria-label="${u('Frases divertidas', 'Fun phrases')}" hidden>
        ${Object.keys(FRASES).map((g) => `<button type="button" class="mj-btn mj-frase" data-gesto="${g}">${esc(FRASES[g]())}</button>`).join('')}
      </div>
    </div>
    <p class="mj-burbuja" data-burbuja role="status" aria-live="polite" hidden></p>
    <div class="mj-etiquetas" data-etiquetas aria-hidden="true"></div>`;
  mj.appendChild(capa);
  const $ = (s) => capa.querySelector(s);
  const elQuien = $('[data-quien]'), elEtq = $('[data-etiquetas]'), elBur = $('[data-burbuja]'), elEsp = $('[data-espera]'), btnEmp = $('[data-accion="sala-empezar"]');
  const elVivoN = $('[data-vivo-n]'), elNadie = $('[data-vivo-nadie]'), elPanel = $('[data-vivo-panel]'), btnVivo = $('[data-accion="vivo-lista"]');
  const elFrases = $('[data-frases]'), btnFrases = $('[data-accion="frases"]');
  const abrirFrases = (si) => { elFrases.hidden = !si; btnFrases.setAttribute('aria-expanded', String(!!si)); };
  const etiquetas = new Map(); // n → elemento
  let tBur = 0;
  let extra = null;             // otra capa (la voz) puede agregar un botón por persona y un pie a la lista

  const oculto = (n) => !!(cliente.info().jugadores || []).find((x) => x.n === n && x.oculto);
  function apodoDe(n) { const j = (cliente.info().jugadores || []).find((x) => x.n === n); return j ? j.apodo : ''; }
  function colorDe(n) { const a = cliente.autos.find((x) => x.n === n); return a ? a.color : null; }
  function pintarQuien() {
    const inf = cliente.info();
    const lista = [...(inf.jugadores || [])].sort((a, b) => a.n - b.n);
    elQuien.innerHTML = lista.map((j) => {
      const yo = j.n === inf.yo, col = yo ? "var(--mj-yo, #fff)" : j.color || colorDe(j.n) || "#ccc";
      const ocultar = publica && !yo ? `<button type="button" class="mj-btn mj-icono mj-ocultar" data-ocultar="${j.n}" aria-pressed="${!!j.oculto}" aria-label="${esc(j.oculto ? u(`Volver a ver a ${j.apodo}`, `Show ${j.apodo} again`) : u(`Dejar de ver a ${j.apodo}`, `Hide ${j.apodo}`))}">${j.oculto ? '🙈' : '👁️'}</button>` : '';
      const papel = vivo ? `<span class="mj-papel" aria-label="${esc(j.rol === 'corre' ? u('corre', 'racing') : u('mira', 'watching'))}">${j.rol === 'corre' ? '🏁' : '👀'}</span>` : '';
      const mas = extra && typeof extra.fila === 'function' && !yo ? extra.fila(j) || '' : '';   // p. ej. el botón para hablar en vivo
      return `<li${yo ? ' data-yo' : ''}${j.oculto ? ' data-oculto' : ''}${mas ? ' data-mas' : ''}><i style="background:${esc(col)}"></i>${papel}<span class="mj-quien-n">${esc(j.apodo)}${yo ? ` <small>(${u('tú', 'you')})</small>` : ''}</span>${!publica && j.n === inf.anfitrion ? ' <span aria-label="' + u('anfitrión', 'host') + '">⭐</span>' : ''}${mas}${ocultar}</li>`;
    }).join('');
    if (publica) { elVivoN.textContent = String(lista.length); elNadie.hidden = lista.length > 1; }
    if (carrera && !vivo) {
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
  // ---- carrera en vivo: cómo va la fila (se repinta cada medio segundo por la cuenta regresiva)
  const elFila = $('[data-fila-estado]'), btnAnotar = $('[data-accion="vivo-anotar"]'), btnOtro = $('[data-accion="vivo-otro"]');
  let ultFila = '';
  function pintarFila() {
    if (!vivo) return;
    const inf = cliente.info(), c = inf.carrera || {}, yo = inf.yo;
    const corredores = Array.isArray(c.corredores) ? c.corredores : [], fila = Array.isArray(c.fila) ? c.fila : [];
    const anotada = c.rol === 'corre', corro = !!c.corriendo && corredores.includes(yo);
    const lugarFila = fila.indexOf(yo) + 1;
    const falta = Number.isFinite(c.llamado) ? Math.max(0, Math.ceil((c.llamado - cliente.horaServidor()) / 1000)) : null;
    let txt;
    if (corro) txt = u('¡Estás corriendo!', 'You’re racing!');
    else if (c.corriendo) txt = anotada ? u(`Carrera en curso. Vas en la fila para la siguiente${lugarFila ? ` (${ordinalFila(lugarFila)})` : ''}.`, `Race in progress. You’re in line for the next one${lugarFila ? ` (${ordinalFila(lugarFila)})` : ''}.`)
      : u(`Carrera en curso: ${corredores.length} ${corredores.length === 1 ? 'corre' : 'corren'}.`, `Race in progress: ${corredores.length} racing.`);
    else if (falta !== null) txt = anotada ? u(`¡Sales en ${falta} s! Vas en la fila${lugarFila ? ` (${ordinalFila(lugarFila)})` : ''}.`, `You start in ${falta} s! You’re in line${lugarFila ? ` (${ordinalFila(lugarFila)})` : ''}.`)
      : u(`La siguiente sale en ${falta} s. Anótate si quieres correr.`, `The next one starts in ${falta} s. Sign up if you want to race.`);
    else txt = anotada ? u('Estás en la fila: la carrera sale en cuanto se acomode la parrilla.', 'You’re in line: the race starts as soon as the grid is ready.')
      : u('Nadie se ha anotado. ¡Anótate y corre! Si nadie llega, corres contra rivales de la app.', 'No one has signed up. Sign up and race! If no one comes, you race the app’s rivals.');
    if (txt !== ultFila) { ultFila = txt; elFila.textContent = txt; }
    const etq = corro ? `🏳️ ${u('Dejar la carrera', 'Leave the race')}` : anotada ? `👀 ${u('Mejor solo ver', 'Just watch')}` : `🏁 ${u('Anotarme', 'Sign up')}`;
    if (btnAnotar.textContent !== etq) btnAnotar.textContent = etq;
    btnAnotar.setAttribute('aria-pressed', String(anotada));
    btnAnotar.classList.toggle('mj-primario', !anotada); btnAnotar.classList.toggle('mj-sec', anotada);
    const verOtro = !!c.corriendo && !corro && corredores.length > 1;
    if (btnOtro.hidden === verOtro) btnOtro.hidden = !verOtro;
  }
  const ordinalFila = (n) => u(`${n}.º`, `#${n}`);
  function burbuja(txt) {
    elBur.textContent = txt; elBur.hidden = false;
    clearTimeout(tBur); tBur = setTimeout(() => { elBur.hidden = true; }, 2400);
  }

  const quitar = [
    cliente.on('entra', (j) => { pintarQuien(); if (j && j.apodo) burbuja(publica ? u(`${j.apodo} anda por aquí`, `${j.apodo} is around`) : u(`${j.apodo} entró a la sala`, `${j.apodo} joined the room`)); }),
    cliente.on('sale', () => pintarQuien()),
    cliente.on('anfitrion', () => pintarQuien()),
    cliente.on('veh', () => pintarQuien()),
    cliente.on('salida', () => { pintarQuien(); pintarFila(); }),
    cliente.on('metas', () => pintarQuien()),
    cliente.on('bienvenida', () => { pintarQuien(); pintarFila(); }),
    cliente.on('rol', () => { pintarQuien(); pintarFila(); }),
    cliente.on('fila', () => pintarFila()),
    cliente.on('gesto', (m) => { const t = m ? textoGesto(m.g) : ''; if (!t || oculto(m.n)) return; burbuja(`${apodoDe(m.n)}${FRASES[m.g] ? ':' : ''} ${t}`); if (m.g === 'claxon') claxon(); }),
    cliente.on('estado', (s) => { capa.dataset.estado = s; if (s === 'reconectando') burbuja(u('Se fue la señal… volviendo a entrar', 'Signal lost… reconnecting')); }),
  ];
  pintarQuien();
  // la lista se repinta un ratito después de que llega la primera posición de alguien (ahí ya tiene color)
  const tPintar = setInterval(pintarQuien, 2000);
  pintarFila();
  const tFila = vivo ? setInterval(pintarFila, 500) : 0;

  function alClic(ev) {
    const b = ev.target.closest('button');
    if (!b || !capa.contains(b)) return;
    if (extra && typeof extra.alClic === 'function' && extra.alClic(b)) return;
    if (b.dataset.gesto) { const g = b.dataset.gesto; cliente.gesto(g); if (g === 'claxon') claxon(); burbuja(`${u('Tú', 'You')}${FRASES[g] ? ':' : ''} ${textoGesto(g)}`); abrirFrases(false); }
    else if (b.dataset.accion === 'frases') abrirFrases(elFrases.hidden);
    else if (b.dataset.accion === 'sala-empezar') { cliente.empezar(); if (typeof alEmpezar === 'function') alEmpezar(); }
    else if (b.dataset.accion === 'vivo-apagar') { if (typeof alApagar === 'function') alApagar(); }
    else if (b.dataset.accion === 'vivo-anotar') { const c = cliente.info().carrera || {}; if (typeof alAnotar === 'function') alAnotar(c.rol !== 'corre'); }
    else if (b.dataset.accion === 'vivo-otro') { if (typeof alOtro === 'function') alOtro(); }
    else if (b.dataset.accion === 'vivo-lista') { const abre = elPanel.hidden; elPanel.hidden = !abre; btnVivo.setAttribute('aria-expanded', String(abre)); }
    else if (b.dataset.ocultar) { const n = Number(b.dataset.ocultar); cliente.ocultar(n, b.getAttribute('aria-pressed') !== 'true'); pintarQuien(); }
  }
  capa.addEventListener('click', alClic);
  // las frases se cierran al tocar fuera (el juego sigue: no tapa el volante ni los pedales)
  const alTocarFuera = (ev) => { if (!elFrases.hidden && !(ev.target.closest && ev.target.closest('.mj-gestos'))) abrirFrases(false); };
  mj.addEventListener('pointerdown', alTocarFuera);

  // etiquetas con el apodo encima de cada carro (solo transform: no mueve el diseño)
  function cuadro() {
    const vivos = new Set();
    for (const a of cliente.autos) {
      if (!a || !Number.isFinite(a.x)) continue;
      vivos.add(a.n);
      let el = etiquetas.get(a.n);
      if (!el) { el = document.createElement('span'); el.className = 'mj-etq mj-amigo-etq'; elEtq.appendChild(el); etiquetas.set(a.n, el); }
      // aventón: quien va de pasajera no está junto a su carro estacionado; quien maneja lleva su nombre y el de quienes van con ella
      const viajes = typeof cliente.viajes === 'function' ? cliente.viajes() : [];
      if (viajes.some((q) => q.n === a.n)) { if (!el.hidden) el.hidden = true; continue; }
      const van = viajes.filter((q) => q.con === a.n).map((q) => apodoDe(q.n)).filter(Boolean);
      const txt = (a.apodo || apodoDe(a.n)) + (van.length ? ` 🚗 ${van.join(', ')}` : '');
      if (el.textContent !== txt) el.textContent = txt;
      // a pie: el apodo va sobre ella, que camina, y no sobre su vehículo estacionado
      const pie = a.aPie ? (cliente.pies || []).find((q) => q.n === a.n) : null, sobre = pie || a;
      const p = escena.aPantalla(sobre.x, (Number.isFinite(sobre.y) ? sobre.y : 0) + (pie ? 2.1 : 1.9), sobre.z);
      if (!p || p.d > 140) { if (!el.hidden) el.hidden = true; continue; }
      if (el.hidden) el.hidden = false;
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
      el.style.opacity = a.quieto ? '0.55' : '1';
    }
    for (const [n, el] of etiquetas) if (!vivos.has(n)) { el.remove(); etiquetas.delete(n); }
  }

  return {
    cuadro,
    pintar() { pintarQuien(); pintarFila(); },
    burbuja,
    /** Una capa extra (la voz): `fila(j)` devuelve HTML por persona, `pie` un elemento debajo de la lista y `alClic(boton)` true si lo atendió. */
    ponerExtra(o) {
      if (extra && extra.pie) extra.pie.remove();
      extra = o || null;
      if (extra && extra.pie) { const donde = publica ? $('[data-vivo-panel]') : $('.mj-sala'); if (donde) donde.insertBefore(extra.pie, publica ? $('[data-accion="vivo-apagar"]') : null); }
      pintarQuien();
    },
    destruir() { for (const q of quitar) { try { q(); } catch { /* ya */ } } clearInterval(tPintar); clearInterval(tFila); clearTimeout(tBur); capa.removeEventListener('click', alClic); mj.removeEventListener('pointerdown', alTocarFuera); capa.remove(); },
  };
}
