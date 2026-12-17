// La interfaz de «El Camino de las Escrituras»: la barra de arriba (plan y avance), la tarjeta «Lectura de hoy» y las hojas
// (plan, lectura, lugar, estudio y ayuda). Solo DOM; no sabe de WebGL: habla con la vista por `acciones` y lee el estado con `vista()`.
//
// Movimiento (piso de la app): las hojas entran y salen con una transición de transform (≤ 240 ms, se puede interrumpir); los botones
// responden al toque en 120 ms; con «reducir movimiento» solo hay un fundido corto. Nada corre solo ni en bucle.
import { u, Ln, nat } from '../state.js';
import { esc, resaltar } from '../util.js';
import { MESES, PLANES } from './plan.js';
import { versionPorId, versionesDe } from '../biblia/config.js';
import { KM_POR_UNIDAD } from './geografia.js';
import { abrirVideo, yaVisto } from './video.js';
import { cargarArtes } from './escenas.js';
import { cargarJSON } from '../datos.js';

const ICONO = {
  atras: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mapa: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5zM9 4v13.5M15 6.5V20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  pastor: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="10" cy="6" r="3" fill="currentColor"/><path d="M5 21c0-6 2-9 5-9s5 3 5 9z" fill="currentColor"/><path d="M18 21V7a2.2 2.2 0 014.4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  ayuda: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 9a3 3 0 115 2.2c-1.2.9-2 1.5-2 3.1" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="18.6" r="1.5" fill="currentColor"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
};
const IDIOMA = { he: ['Hebreo', 'Hebrew'], arc: ['Arameo', 'Aramaic'], gr: ['Griego', 'Greek'] };
const LLAVE_PREF = 'granma:escrituras:lector';
const leerPref = () => { try { return JSON.parse(localStorage.getItem(LLAVE_PREF)) || {}; } catch { return {}; } };

export function montarUI(raiz, { datos, libros, vista, acciones, leerPasaje, hay3d = () => true }) {
  const porLibro = new Map(libros.map((l) => [l.id, l]));
  const lugarDe = new Map(datos.lugares.map((l) => [l.id, l]));
  const caminoDe = new Map(datos.libros.map((l) => [l.libro, l]));
  const nombre = (id) => (porLibro.get(id) ? porLibro.get(id)[nat()] : id);
  const nombreEn = (id, idioma) => (porLibro.get(id) ? porLibro.get(id)[idioma] : id);
  const refTxt = (r, idioma = nat()) => `${nombreEn(r.libro, idioma)} ${r.cap}:${r.desde ?? r.v}${(r.hasta ?? r.v ?? r.desde) !== (r.desde ?? r.v) ? '–' + r.hasta : ''}`;
  const pref = { modo: matchMedia('(max-width:560px)').matches ? nat() : 'lado', es: 'rv1909', en: 'kjv', ...leerPref() };
  if (!versionPorId(pref.es) || !versionPorId(pref.es).activa) pref.es = 'rv1909';
  if (!versionPorId(pref.en) || !versionPorId(pref.en).activa) pref.en = 'kjv';
  const guardarPref = () => { try { localStorage.setItem(LLAVE_PREF, JSON.stringify(pref)); } catch { /* sin espacio: se queda en memoria */ } };
  const reducir = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------------------------------------------------------------- armazón
  const hud = document.createElement('div');
  hud.className = 'ec-hud';
  hud.innerHTML = `
    <div class="ec-top">
      <a class="ec-btn ec-icono" href="#/biblia" aria-label="${u('Volver a la Biblia', 'Back to the Bible')}">${ICONO.atras}</a>
      <button type="button" class="ec-estado" data-a="plan">
        <span class="ec-estado-t"></span>
        <span class="ec-barra" aria-hidden="true"><b></b></span>
        <span class="ec-estado-s"></span>
      </button>
      <button type="button" class="ec-btn ec-icono" data-a="mapa" aria-pressed="false"></button>
      <button type="button" class="ec-btn ec-icono" data-a="ayuda" aria-label="${u('Ayuda', 'Help')}">${ICONO.ayuda}</button>
    </div>
    <div class="ec-aviso" role="status" aria-live="polite"></div>
    <div class="ec-bajo">
      <div class="ec-hoy">
        <div class="ec-hoy-tx"><span class="ec-hoy-k"></span><strong class="ec-hoy-t"></strong><span class="ec-hoy-l"></span></div>
        <div class="ec-hoy-b"><button type="button" class="ec-btn ec-principal" data-a="leer"></button><button type="button" class="ec-btn" data-a="estudio">${u('Estudio', 'Study')}</button></div>
      </div>
    </div>`;
  const hojas = document.createElement('div');
  hojas.className = 'ec-hojas';
  raiz.append(hud, hojas);
  const $ = (s, r = hud) => r.querySelector(s);
  const btnMapa = $('[data-a="mapa"]');
  let enMapa = false, hoja = null, abridor = null, tAviso = 0, vivo = true, turno = 0;

  // ---------------------------------------------------------------- HUD
  function actualizar() {
    const v = vista();
    const pct = v.total ? Math.round((v.hechos / v.total) * 100) : 0;
    $('.ec-estado-t').textContent = !v.meses ? u('Elige tu plan', 'Choose your plan') : v.terminado ? u('¡Camino completo!', 'Path complete!') : u(`Día ${v.dia + 1} de ${v.dias}`, `Day ${v.dia + 1} of ${v.dias}`);
    $('.ec-estado-s').textContent = v.terminado ? u('De Génesis a Apocalipsis', 'From Genesis to Revelation') : `${nombre(v.libro)} · ${pct} % ${u('del camino', 'of the path')}`;
    $('.ec-barra b').style.transform = `scaleX(${v.total ? Math.max(0.004, v.hechos / v.total) : 0})`;
    $('.ec-estado').setAttribute('aria-label', u(`Tu plan y tu avance: ${$('.ec-estado-t').textContent}, ${pct} por ciento. Tocar para cambiar el plan.`, `Your plan and progress: ${$('.ec-estado-t').textContent}, ${pct} percent. Tap to change the plan.`));
    const lg = lugarDe.get(v.lugar);
    $('.ec-hoy-k').textContent = v.terminado ? u('Lo lograste', 'You made it') : !v.meses ? u('El Camino de las Escrituras', 'The Path of the Scriptures') : u('Lectura de hoy', "Today's reading");
    $('.ec-hoy-t').textContent = v.terminado ? u('Leíste toda la Biblia', 'You read the whole Bible') : v.titulo;
    $('.ec-hoy-l').textContent = lg ? `${Ln(lg.antiguo)} · ${u('hoy', 'today')}: ${Ln(lg.hoy)}` : '';
    const leer = $('[data-a="leer"]');
    leer.textContent = !v.meses ? u('Empezar', 'Start') : v.terminado ? u('Volver a leer', 'Read again') : u('Leer', 'Read');
    btnMapa.innerHTML = enMapa ? ICONO.pastor : ICONO.mapa;
    btnMapa.setAttribute('aria-pressed', String(enMapa));
    btnMapa.setAttribute('aria-label', enMapa ? u('Volver con el pastor', 'Back to the shepherd') : u('Ver todo el mapa', 'See the whole map'));
    btnMapa.hidden = !hay3d();
  }
  function avisar(texto, ms = 4200) {
    const a = $('.ec-aviso');
    a.textContent = texto; a.dataset.v = '1';
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { a.dataset.v = '0'; }, ms);
  }

  // ---------------------------------------------------------------- hojas
  function cerrar({ foco = true } = {}) {
    if (!hoja) return;
    const h = hoja; hoja = null; turno++;
    const tipo = h.dataset.tipo;
    acciones.alCerrarHoja && acciones.alCerrarHoja(tipo);
    acciones.reservar && acciones.reservar({});
    raiz.removeAttribute('data-hoja');
    const quitar = () => h.remove();
    if (reducir()) quitar(); else { h.classList.add('ec-sale'); h.addEventListener('transitionend', quitar, { once: true }); setTimeout(quitar, 280); }
    if (foco && abridor && abridor.isConnected) { try { abridor.focus({ preventScroll: true }); } catch { /* sin foco */ } }
    abridor = null;
  }
  function abrir(tipo, titulo, cuerpoHTML, { pie = '' } = {}) {
    const previo = document.activeElement;
    if (hoja) cerrar({ foco: false });
    abridor = previo && previo !== document.body ? previo : null;
    const h = document.createElement('section');
    h.className = `ec-hoja ec-hoja-${tipo} ec-entra`;
    h.dataset.tipo = tipo;
    h.setAttribute('role', 'dialog');
    h.setAttribute('aria-labelledby', 'ec-hoja-t');
    h.innerHTML = `<header class="ec-hoja-cab"><h2 id="ec-hoja-t" tabindex="-1">${titulo}</h2><button type="button" class="ec-btn ec-icono" data-a="cerrar" aria-label="${u('Cerrar', 'Close')}">${ICONO.cerrar}</button></header>
      <div class="ec-hoja-cuerpo">${cuerpoHTML}</div>${pie ? `<footer class="ec-hoja-pie">${pie}</footer>` : ''}`;
    hojas.appendChild(h);
    hoja = h; turno++;
    raiz.setAttribute('data-hoja', tipo);
    void h.offsetWidth;                 // el navegador toma nota del punto de partida y la transición arranca desde ahí
    h.classList.remove('ec-entra');
    try { h.querySelector('h2').focus({ preventScroll: true }); } catch { /* sin foco */ }
    // el mapa se centra en lo que la hoja deja libre (a un lado en pantallas anchas; arriba en el teléfono, solo con hojas bajas)
    requestAnimationFrame(() => {
      if (hoja !== h || !acciones.reservar) return;
      const r = raiz.getBoundingClientRect(), b = h.getBoundingClientRect();
      if (b.width < r.width - 40) acciones.reservar({ der: b.width });
      else if (b.height < r.height * 0.75) acciones.reservar({ abajo: b.height });
    });
    return h;
  }

  // -------------------------------- plan
  function abrirPlan() {
    const v = vista();
    const op = MESES.map((m) => {
      const porDia = v.total / PLANES[m], a = Math.floor(porDia), b = Math.ceil(porDia);
      return `<button type="button" class="ec-plan" role="radio" aria-checked="${v.meses === m}" data-meses="${m}"><strong>${m} ${u('meses', 'months')}</strong><span>${u(`unos ${a} o ${b} capítulos al día`, `about ${a} or ${b} chapters a day`)} · ${PLANES[m]} ${u('días', 'days')}</span></button>`;
    }).join('');
    abrir('plan', u('Tu plan de lectura', 'Your reading plan'), `
      <p>${u('Lee toda la Biblia, de Génesis a Apocalipsis, a tu paso. Cada día que leas, el pastor y su rebaño caminan contigo por el mapa y el sendero se ilumina.', 'Read the whole Bible, from Genesis to Revelation, at your own pace. Each day you read, the shepherd and his flock walk with you across the map and the path lights up.')}</p>
      <div class="ec-planes" role="radiogroup" aria-label="${u('Elige en cuánto tiempo', 'Choose how long')}">${op}</div>
      <p class="ec-nota">${u('Puedes cambiar de plan cuando quieras: no pierdes lo que ya leíste. Tu avance se guarda solo en este teléfono.', 'You can change plans whenever you like: you keep what you have already read. Your progress is saved only on this phone.')}</p>
      ${v.hechos > 0 ? `<p class="ec-nota">${u(`Llevas ${v.hechos} de ${v.total} capítulos.`, `You have read ${v.hechos} of ${v.total} chapters.`)}</p><button type="button" class="ec-btn ec-ancho" data-a="deshacer">${u('Regresar un día (si marcaste por error)', 'Go back one day (if you marked it by mistake)')}</button>` : ''}`);
  }

  // -------------------------------- lectura
  const opcionesVersion = (idioma) => versionesDe(idioma).filter((x) => x.activa && x.proveedor === 'local').map((x) => `<option value="${x.id}" ${pref[idioma] === x.id ? 'selected' : ''}>${esc(x.corto)}</option>`).join('');
  let lecturaActual = null;   // { grupos:[{libro,desde,hasta,vDesde?,vHasta?}], delPlan }
  function abrirLectura(grupos, { delPlan = false, titulo = null } = {}) {
    const v = vista();
    lecturaActual = { grupos, delPlan };
    const t = titulo || grupos.map((g) => `${nombre(g.libro)} ${g.desde === g.hasta ? g.desde : `${g.desde}–${g.hasta}`}${g.vDesde ? `:${g.vDesde}${g.vHasta && g.vHasta !== g.vDesde ? '–' + g.vHasta : ''}` : ''}`).join(' · ');
    const empieza = [...new Set(grupos.filter((g) => g.desde === 1 && !g.vDesde && videos[g.libro]).map((g) => g.libro))];
    abrir('lectura', esc(delPlan ? `${u('Día', 'Day')} ${v.dia + 1} · ${t}` : t), `
      ${empieza.map(botonVideo).join('')}<div class="ec-seg" role="group" aria-label="${u('Cómo leer', 'How to read')}"><button type="button" data-modo="es" aria-pressed="${pref.modo === 'es'}">Español</button><button type="button" data-modo="en" aria-pressed="${pref.modo === 'en'}">English</button><button type="button" data-modo="lado" aria-pressed="${pref.modo === 'lado'}">${u('Lado a lado', 'Side by side')}</button></div>
      <div class="ec-versiones"><label>Español<select data-ver="es">${opcionesVersion('es')}</select></label><label>English<select data-ver="en">${opcionesVersion('en')}</select></label></div>
      <div class="ec-texto" aria-live="polite" aria-busy="true"></div>`,
    { pie: delPlan && !v.terminado ? `<button type="button" class="ec-btn ec-principal ec-ancho" data-a="marcar">${u('Ya lo leí: caminar con el pastor', 'I read it: walk with the shepherd')}</button>` : '' });
    pintarLectura();
  }
  async function pintarLectura() {
    const h = hoja, mio = turno;
    if (!h || !lecturaActual) return;
    const caja = h.querySelector('.ec-texto');
    caja.setAttribute('aria-busy', 'true');
    const idiomas = pref.modo === 'lado' ? ['es', 'en'] : [pref.modo];
    let html = '', fallo = '';
    try {
      for (const g of lecturaActual.grupos) {
        for (let cap = g.desde; cap <= g.hasta; cap++) {
          const cols = [];
          for (const i of idiomas) cols.push(await leerPasaje(pref[i], { libro: g.libro, cap, ...(g.vDesde ? { desde: g.vDesde, hasta: g.vHasta || g.vDesde } : {}) }));
          if (mio !== turno || hoja !== h) return;
          const nums = [...new Set(cols.flatMap((c) => c.map((x) => x.v)))].sort((a, b) => a - b);
          const mapas = cols.map((c) => new Map(c.map((x) => [x.v, x.t])));
          html += `<h3 class="ec-cap">${idiomas.map((i) => `<span lang="${i}">${esc(nombreEn(g.libro, i))} ${cap}</span>`).join('<span aria-hidden="true"> · </span>')}</h3><div class="versos ${idiomas.length === 2 ? 'lado' : ''}">${nums.map((n) => `<div class="verso-fila">${idiomas.map((i, k) => `<p lang="${i}"><span class="v">${n}</span>${esc(mapas[k].get(n) ?? '—')}</p>`).join('')}</div>`).join('')}</div>`;
        }
      }
    } catch (e) {
      fallo = `<p class="tarjeta crema2" role="status">${u('No se pudo abrir el texto. Si no tienes internet, descarga la Biblia en «Descargas».', 'The text could not be opened. If you are offline, download the Bible in "Downloads".')}</p>`;
    }
    if (mio !== turno || hoja !== h) return;
    const atrib = idiomas.map((i) => { const x = versionPorId(pref[i]); return `<p class="atrib"><strong>${esc(x.corto)}</strong> — ${esc(x.attribution[nat()])}</p>`; }).join('');
    caja.innerHTML = `${fallo}${html}${html ? atrib : ''}`;
    caja.setAttribute('aria-busy', 'false');
  }

  // -------------------------------- video «Antes de leer»
  const videos = datos.videos || {};
  function botonVideo(libro) {
    const v = videos[libro];
    if (!v) return '';
    const seg = (v.seg && v.seg[nat()]) || 60;
    const visto = yaVisto(libro);
    return `<button type="button" class="ec-video" data-video="${libro}"><i aria-hidden="true">▶</i><span><b>${visto ? u('Ver otra vez el contexto', 'Watch the context again') : u('Antes de leer: mira el contexto', 'Before you read: watch the context')}</b><small>${esc(Ln(v.titulo))} · ${u(`unos ${Math.max(1, Math.round(seg / 60))} min`, `about ${Math.max(1, Math.round(seg / 60))} min`)}</small></span></button>`;
  }
  // El guion y los dibujos de cada video se bajan al abrirlo (data/escrituras/videos/<libro>.json + sus archivos de dibujos).
  let abriendoVideo = null;
  async function verVideo(libro) {
    if (!videos[libro] || abriendoVideo) return;
    abriendoVideo = libro;
    const boton = hoja && hoja.querySelector(`[data-video="${libro}"]`);
    if (boton) boton.setAttribute('aria-busy', 'true');
    let v = null;
    try {
      v = await cargarJSON(`data/escrituras/videos/${libro}.json`);
      await cargarArtes(v.modulos || []);
    } catch {
      v = null;
      if (boton) { const s = boton.querySelector('small'); if (s) s.textContent = u('No se pudo abrir el video. Revisa tu internet y vuelve a tocar.', 'The video could not open. Check your internet and tap again.'); }
    } finally {
      abriendoVideo = null;
      if (boton) boton.removeAttribute('aria-busy');
    }
    if (!v) return;
    abrirVideo(v, {
      nombre: (id, idioma) => nombreEn(id, idioma), leerPasaje, aviso: datos.aviso,
      // desde la lectura del plan el video se abre encima: al terminar se vuelve a esa lectura (con su «Ya lo leí»)
      alLeer: (l) => { if (!(hoja && hoja.dataset.tipo === 'lectura')) abrirLectura([{ libro: l, desde: 1, hasta: 1 }]); },
      alLeerRef: (r) => abrirLectura([{ libro: r.libro, desde: r.cap, hasta: r.cap, vDesde: r.desde, vHasta: r.hasta }]),
      // el botón se queda (con el foco) y solo cambia su texto a «Ver otra vez»
      alCerrar: () => { const b = hoja && hoja.querySelector(`[data-video="${libro}"] b`); if (b && yaVisto(libro)) b.textContent = u('Ver otra vez el contexto', 'Watch the context again'); },
    });
  }

  // -------------------------------- lugar
  const avisoIA = () => `<p class="ec-ia" role="note"><strong>${u('Aviso', 'Notice')}:</strong> ${esc(Ln(datos.aviso))}</p>`;
  function estadoLibro(id) {
    const v = vista(), L = v.libros.get(id);
    return !L ? '' : L.estado === 'leido' ? u('leído', 'read') : L.estado === 'leyendo' ? u(`vas en el capítulo ${L.cap}`, `you are on chapter ${L.cap}`) : u('por leer', 'not read yet');
  }
  function abrirLugar(id) {
    const l = lugarDe.get(id);
    if (!l) return;
    const abren = datos.libros.filter((b) => b.lugar === id), pasan = datos.libros.filter((b) => b.lugar !== id && b.ruta.includes(id));
    const lat = `${Math.abs(l.lat).toFixed(2)}° ${l.lat >= 0 ? 'N' : 'S'}`, lon = `${Math.abs(l.lon).toFixed(2)}° ${l.lon >= 0 ? 'E' : u('O', 'W')}`;
    abrir('lugar', esc(Ln(l.antiguo)), `
      <p class="ec-hoy-nombre"><span class="etiqueta">${u('Hoy se llama', 'Today it is')}</span> ${esc(Ln(l.hoy))}</p>
      ${l.nota ? `<p>${esc(Ln(l.nota))}</p>` : ''}
      <p class="ec-nota">${lat}, ${lon} · ${u('ubicación aproximada', 'approximate location')}</p>
      ${abren.length ? `<h3>${u('Libros que se abren aquí', 'Books that open here')}</h3><div class="ec-libros">${abren.map((b) => `<button type="button" class="ec-libro" data-estudio="${b.libro}"><strong>${esc(nombre(b.libro))}</strong><span>${porLibro.get(b.libro).caps.length} ${u('capítulos', 'chapters')} · ${estadoLibro(b.libro)}${datos.fichas[b.libro] ? ' · ' + u('con ficha de estudio', 'with study notes') : ''}</span></button>`).join('')}</div>` : ''}
      ${pasan.length ? `<h3>${u('El camino pasa por aquí con', 'The path comes through here with')}</h3><p>${pasan.map((b) => esc(nombre(b.libro))).join(', ')}</p>` : ''}
      ${!abren.length && !pasan.length ? `<p>${u('Es una de las siete iglesias de Apocalipsis; el camino no se detiene aquí.', 'It is one of the seven churches of Revelation; the path does not stop here.')}</p>` : ''}
      ${avisoIA()}`);
    acciones.alVerLugar && acciones.alVerLugar(id);
  }

  // -------------------------------- estudio de un libro
  function eslabon(etq, palabra, trans, sentido, extra = '', lang = '') {
    return `<span class="ec-esl"><i>${esc(etq)}</i><b${lang ? ` lang="${lang}"${lang === 'he' || lang === 'arc' ? ' dir="rtl"' : ''}` : ''}>${esc(palabra)}</b>${trans ? `<em>${esc(trans)}</em>` : ''}${sentido ? `<small>${esc(sentido)}</small>` : ''}${extra ? `<small class="ec-esl-n">${esc(extra)}</small>` : ''}</span>`;
  }
  function abrirEstudio(libro) {
    const c = caminoDe.get(libro), f = datos.fichas[libro], l = c ? lugarDe.get(c.lugar) : null, L = porLibro.get(libro);
    if (!c || !L) return;
    const donde = l ? `<p class="ec-donde">${u('Se abre en', 'It opens in')} <button type="button" class="ec-enlace" data-lugar="${l.id}">${esc(Ln(l.antiguo))}</button> (${u('hoy', 'today')}: ${esc(Ln(l.hoy))}).${c.nota ? ' ' + esc(Ln(c.nota)) : ''}</p>` : '';
    const km = Math.round((vista().libros.get(libro).largo * KM_POR_UNIDAD) / 10) * 10;
    const ruta = c.ruta.length > 1 ? `<p class="ec-nota">${u('El pastor camina', 'The shepherd walks')}: ${c.ruta.map((id) => esc(Ln(lugarDe.get(id).antiguo))).join(' → ')} · ${u(`unos ${km} km en línea recta`, `about ${km} km in a straight line`)}</p>` : '';
    let cuerpo;
    if (!f) {
      cuerpo = `${botonVideo(libro)}${donde}${ruta}<p class="tarjeta crema2">${u('La ficha de estudio de este libro no está disponible. Puedes leerlo completo aquí mismo, en español y en inglés.', 'The study notes for this book are not available. You can read all of it right here, in Spanish and in English.')}</p>
        <button type="button" class="ec-btn ec-ancho" data-leer="${libro}|1|1">${u('Leer el capítulo 1', 'Read chapter 1')}</button>${avisoIA()}`;
    } else {
      const p = f.pasaje;
      cuerpo = `${botonVideo(libro)}<p class="ec-sub">${esc(Ln(f.titulo))}</p>${donde}${ruta}
        <h3>${u('Contexto', 'Context')}</h3><p>${esc(Ln(f.contexto))}</p>
        <h3>${u('Tradición y cultura', 'Tradition and culture')}</h3><ul class="ec-lista">${f.cultura.map((x) => `<li>${esc(Ln(x))}</li>`).join('')}</ul>
        <h3>${u('Palabras: del idioma original al español y al inglés', 'Words: from the original language to Spanish and English')}</h3>
        ${f.palabras.map((w, i) => `<div class="ec-palabra">
          <div class="ec-cadena">${w.cadena.map((e) => eslabon(u(...IDIOMA[e.idioma]), e.palabra, e.trans, Ln(e.sentido), e.nota ? Ln(e.nota) : '', e.idioma)).join('<span class="ec-flecha" aria-hidden="true">→</span>')}<span class="ec-flecha" aria-hidden="true">→</span>${eslabon('Español', w.es, '', '', '', 'es')}${eslabon('English', w.en, '', '', '', 'en')}</div>
          <div class="ec-cita" data-cita="${i}" aria-busy="true"><p class="ec-nota">${esc(refTxt(w.ref))}…</p></div>
          <p>${esc(Ln(w.nota))}</p></div>`).join('')}
        <h3>${u('Todo apunta a Jesús', 'It all points to Jesus')}</h3><p>${esc(Ln(f.cristo.texto))}</p>
        <div class="ec-refs">${f.cristo.refs.map((r) => `<button type="button" class="ec-ref" data-leer="${r.libro}|${r.cap}|${r.cap}|${r.desde}|${r.hasta ?? r.desde}">${esc(refTxt(r))}</button>`).join('')}</div>
        <button type="button" class="ec-btn ec-ancho" data-leer="${p.libro}|${p.cap}|${p.cap}|${p.desde}|${p.hasta}">${u('Leer el pasaje', 'Read the passage')}: ${esc(refTxt(p))}</button>
        ${avisoIA()}`;
    }
    const h = abrir('estudio', esc(nombre(libro)), cuerpo);
    if (f) citas(h, f);
  }
  /** Trae de la Biblia (RV1909 y KJV) el versículo de cada palabra y la resalta: el texto nunca se escribe a mano. */
  async function citas(h, f) {
    const mio = turno;
    for (let i = 0; i < f.palabras.length; i++) {
      const w = f.palabras[i], caja = h.querySelector(`[data-cita="${i}"]`);
      if (!caja) continue;
      let html;
      try {
        const [es, en] = await Promise.all([leerPasaje('rv1909', { libro: w.ref.libro, cap: w.ref.cap, desde: w.ref.v, hasta: w.ref.v }), leerPasaje('kjv', { libro: w.ref.libro, cap: w.ref.cap, desde: w.ref.v, hasta: w.ref.v })]);
        html = `<p lang="es"><span class="ec-cita-r">${esc(refTxt(w.ref, 'es'))} · RV1909</span>${resaltar(es[0] ? es[0].t : '—', [w.es])}</p><p lang="en"><span class="ec-cita-r">${esc(refTxt(w.ref, 'en'))} · KJV</span>${resaltar(en[0] ? en[0].t : '—', [w.en])}</p>`;
      } catch { html = `<p class="ec-nota">${esc(refTxt(w.ref))} — ${u('descarga la Biblia en «Descargas» para ver el versículo.', 'download the Bible in "Downloads" to see the verse.')}</p>`; }
      if (mio !== turno || hoja !== h) return;
      caja.innerHTML = html; caja.setAttribute('aria-busy', 'false');
    }
  }

  // -------------------------------- ayuda
  function abrirAyuda() {
    abrir('ayuda', u('Cómo funciona', 'How it works'), `
      <p>${u('Un pastor y su rebaño recorren las tierras de la Biblia, de Génesis a Apocalipsis. Tú lees; ellos caminan.', 'A shepherd and his flock travel the lands of the Bible, from Genesis to Revelation. You read; they walk.')}</p>
      <ul class="ec-lista">
        <li>${u('Toca «Leer», lee la porción del día en español, en inglés o lado a lado, y al final toca «Ya lo leí». El tramo andado se pinta de dorado.', 'Tap "Read", read the day\'s portion in Spanish, English or side by side, and tap "I read it" at the end. The stretch you walked turns gold.')}</li>
        <li>${u('Toca un lugar del mapa para ver cómo se llamaba y cómo se llama hoy.', 'Tap a place on the map to see what it was called and what it is called today.')}</li>
        <li>${u('Arrastra con un dedo para girar, pellizca para acercar. El botón del mapa lo muestra entero.', 'Drag with one finger to turn, pinch to zoom. The map button shows all of it.')}</li>
      </ul>
      <h3>${u('Qué es exacto y qué es aproximado', 'What is exact and what is approximate')}</h3>
      <ul class="ec-lista">
        <li>${u('La costa y las islas son las reales (datos de Natural Earth, dominio público). Es la costa de hoy: la de aquellos tiempos era casi igual, salvo en el delta del Nilo, el fondo del golfo Pérsico y algunos puertos como Éfeso.', 'The coastline and islands are real (Natural Earth data, public domain). It is today\'s coast: in those times it was almost the same, except at the Nile delta, the head of the Persian Gulf and some harbors such as Ephesus.')}</li>
        <li>${u('Cada lugar está puesto en su latitud y longitud. Algunos no se conocen con certeza (se dice en su ficha).', 'Each place is set at its latitude and longitude. Some are not known for certain (its card says so).')}</li>
        <li>${u('Ríos, lagos y montañas están trazados a mano: sirven para ubicarse, no para medir.', 'Rivers, lakes and mountains are drawn by hand: good for finding your way, not for measuring.')}</li>
        <li>${u('El pastor va en línea recta de un lugar a otro; los caminos reales daban muchas vueltas. Cuando cruza el mar, sube a una barca.', 'The shepherd goes in a straight line from place to place; the real roads wound a great deal. When he crosses the sea, he boards a boat.')}</li>
        <li>${u('El mapa es una ilustración en 3D dibujada con código, no una foto ni una imagen de satélite.', 'The map is a 3D illustration drawn with code, not a photo or a satellite image.')}</li>
      </ul>
      <h3>${u('El texto bíblico', 'The Bible text')}</h3>
      <p>${u('Reina-Valera 1909 en español; King James y World English Bible en inglés. Son de dominio público y se muestran tal cual.', 'Reina-Valera 1909 in Spanish; King James and World English Bible in English. They are public domain and are shown exactly as written.')}</p>
      ${avisoIA()}
      <p class="ec-nota">${u('Tu plan y tu avance se guardan solo en este teléfono.', 'Your plan and progress are saved only on this phone.')}</p>`);
  }

  // ---------------------------------------------------------------- eventos
  function alClic(ev) {
    const b = ev.target.closest('button,[data-a]');
    if (!b || !raiz.contains(b)) return;
    const a = b.dataset.a;
    if (a === 'cerrar') cerrar();
    else if (a === 'plan') abrirPlan();
    else if (a === 'ayuda') abrirAyuda();
    else if (a === 'mapa') { enMapa = !enMapa; acciones.alMapa(enMapa); actualizar(); }
    else if (a === 'leer') { const v = vista(); if (!v.meses) abrirPlan(); else if (v.terminado) abrirEstudio('apo'); else abrirLectura(v.lectura, { delPlan: true }); }
    else if (a === 'estudio') abrirEstudio(vista().libro);
    else if (a === 'marcar') { cerrar({ foco: false }); acciones.alMarcar(); }
    else if (a === 'deshacer') { acciones.alDeshacer(); cerrar(); }
    else if (b.dataset.meses) { acciones.alElegirPlan(+b.dataset.meses); cerrar(); }
    else if (b.dataset.modo) { pref.modo = b.dataset.modo; guardarPref(); for (const x of hoja.querySelectorAll('[data-modo]')) x.setAttribute('aria-pressed', String(x === b)); pintarLectura(); }
    else if (b.dataset.video) verVideo(b.dataset.video);
    else if (b.dataset.estudio) abrirEstudio(b.dataset.estudio);
    else if (b.dataset.lugar) abrirLugar(b.dataset.lugar);
    else if (b.dataset.leer) { const [libro, desde, hasta, vDesde, vHasta] = b.dataset.leer.split('|'); abrirLectura([{ libro, desde: +desde, hasta: +hasta, ...(vDesde ? { vDesde: +vDesde, vHasta: +vHasta } : {}) }]); }
  }
  const alCambio = (ev) => { const s = ev.target.closest('select[data-ver]'); if (!s) return; pref[s.dataset.ver] = s.value; guardarPref(); pintarLectura(); };
  const alTecla = (ev) => { if (ev.key === 'Escape' && hoja) { ev.preventDefault(); cerrar(); } };
  raiz.addEventListener('click', alClic);
  raiz.addEventListener('change', alCambio);
  document.addEventListener('keydown', alTecla);

  actualizar();
  return {
    actualizar, avisar, abrirPlan, abrirLugar, abrirEstudio, abrirAyuda, cerrar,
    abrirLectura: () => { const v = vista(); if (v.meses && !v.terminado) abrirLectura(v.lectura, { delPlan: true }); },
    hojaAbierta: () => (hoja ? hoja.dataset.tipo : null),
    fijarMapa(b) { enMapa = !!b; actualizar(); },
    destruir() {
      if (!vivo) return; vivo = false;
      clearTimeout(tAviso);
      raiz.removeEventListener('click', alClic); raiz.removeEventListener('change', alCambio); document.removeEventListener('keydown', alTecla);
      hud.remove(); hojas.remove();
    },
  };
}
