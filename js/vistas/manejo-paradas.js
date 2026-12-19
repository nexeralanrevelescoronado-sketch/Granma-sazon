// Manejar: paradas para comer y turistear (SPEC-manejo-paradas).
//
// Cómo se usa: en la plaza, el pueblo, la sierra, el desierto y el malecón hay puestos y miradores con su letrero flotante. Te orillas
// junto a uno y casi paras (a menos de 9 m y a menos de 6 km/h): aparece «🌮 Bajarse a comer» o «🏞️ Bajarse a mirar» (a pie, «Comer aquí» o
// «Mirar desde aquí»: ya no hay de qué bajarse). Se abre la hoja:
// Granma comenta, el menú enseña cada platillo en los dos idiomas (y lleva a su receta), el mirador deja palabras para aprender, en
// línea se ve quién está en la mesa contigo y se puede tomar la foto del recuerdo. Mientras la hoja está abierta el vehículo no avanza.
//
// No manda datos nuevos: la mesa sale de las posiciones que la sala ya comparte; la foto se arma en el teléfono y solo sale si tú la
// guardas o la compartes; «ya lo probaste» se guarda con tu avance.
// En la Dulcería, además, se compran dulces con el domingo de Granma (monedas de juego de la alcancía de los mandados); lo comprado va a
// tu bolsita. Se guarda con el avance, en el teléfono. Y como en las tienditas, hay maquinitas: tres juegos para aprender palabras que se
// juegan con una ficha de $1 del domingo (SPEC-manejo-maquinitas; la pantalla está en manejo-maquinitas.js).
// En «El muelle» del malecón, además, está «La pesca del muelle» (SPEC-manejo-pesca; la pantalla está en manejo-pesca.js), con la misma ficha.
// En «El templo de la plaza» del pueblo, además, está «¡Dale a la piñata!» (SPEC-manejo-pinata; la pantalla está en manejo-pinata.js), con la misma ficha.
// Movimiento: solo la hoja entra (opacidad y 8 px, 220 ms) y solo si se permite; los botones responden en 120 ms.
import { u, Lt, Ln, estado, guardar } from '../state.js';
import { recetas } from '../datos.js';
import { fotoDe, FOTOS_IA } from '../platillos-fotos.js';
import { tipoDe, paradaParaBajar, cercanas, RADIO_ETIQUETA, maquinitaCerca, frentesMaquinitas } from '../manejo/paradas.js';
import { juegoDe } from '../manejo/maquinitas.js';
import { anotar } from '../manejo/pasaporte.js';
import { DULCES, bolsita, comprar, dicho, PARA_COMPRAR } from '../manejo/dulces.js';
import { alcancia } from '../manejo/mandados.js';
import { seccionMaquinitas, montarMaquinita } from './manejo-maquinitas.js';
import { seccionTaquero, montarTaquero } from './manejo-taquero.js';
import { seccionMarchante, montarMarchante } from './manejo-marchante.js';
import { montarBrincos } from './manejo-brincos.js';
import { montarTraviesos } from './manejo-traviesos.js';
import { montarMemorama } from './manejo-memorama.js';
import { seccionPesca, montarPesca } from './manejo-pesca.js';
import { seccionPinata, montarPinata } from './manejo-pinata.js';

const MESA_M = 25;   // quienes están a menos de esto de la parada «están en la mesa»
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nombreDe = (t) => u(t.nombre.es, t.nombre.en);

/**
 * Texto del botón de la parada (se prueba en Node). En el vehículo: «Bajarse a comer: …» / «Bajarse a mirar: …». A pie ya no hay de qué
 * bajarse: «Comer aquí: …» / «Mirar desde aquí: …».
 */
export function textoBoton(clase, nombre, aPie = false) {
  if (clase === 'comida') return aPie ? u(`Comer aquí: ${nombre}`, `Eat here: ${nombre}`) : u(`Bajarse a comer: ${nombre}`, `Stop to eat: ${nombre}`);
  return aPie ? u(`Mirar desde aquí: ${nombre}`, `Look around: ${nombre}`) : u(`Bajarse a mirar: ${nombre}`, `Stop to look: ${nombre}`);
}

/**
 * Quiénes están en la mesa (se prueba en Node): apodos de quienes están cerca de la parada, sin mí, sin ocultos y sin pasajeras. Quien
 * va a pie (`pies`, de la sala) cuenta donde camina, no donde dejó su vehículo.
 */
export function enLaMesa({ parada, autos, yo = null, ocultos = new Set(), viajes = [], pies = [] }) {
  if (!parada) return [];
  const pas = new Set((viajes || []).map((q) => q.n));
  const donde = new Map();
  for (const a of autos || []) if (a && Number.isFinite(a.x) && Number.isFinite(a.z)) donde.set(a.n, a);
  for (const q of pies || []) if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) donde.set(q.n, q);
  return [...donde.values()]
    .filter((a) => a.n !== yo && !ocultos.has(a.n) && !pas.has(a.n) && Math.hypot(a.x - parada.x, a.z - parada.z) <= MESA_M)
    .map((a) => a.apodo).filter(Boolean);
}

/** Compone la postal: la foto del juego con marco crema y un pie con el lugar y la fecha. Devuelve un dataURL JPEG (o null). */
async function postal(url, lugar) {
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = mal; img.src = url; });
  const w0 = img.naturalWidth || 1, h0 = img.naturalHeight || 1, k = Math.min(1, 1280 / w0);
  const w = Math.round(w0 * k), h = Math.round(h0 * k), m = Math.round(w * 0.035), pie = Math.round(w * 0.1);
  const cv = document.createElement('canvas');
  cv.width = w + 2 * m; cv.height = h + 2 * m + pie;
  const g = cv.getContext('2d');
  if (!g) return null;
  g.fillStyle = '#FFF8EB'; g.fillRect(0, 0, cv.width, cv.height);
  g.drawImage(img, m, m, w, h);
  g.fillStyle = '#4A2E1B'; g.textBaseline = 'middle';
  const f1 = Math.round(pie * 0.36), f2 = Math.round(pie * 0.24);
  g.font = `800 ${f1}px system-ui, sans-serif`;
  g.fillText(lugar, m, m + h + pie * 0.38, w);
  const fecha = new Date().toLocaleDateString(u('es-MX', 'en-US'), { day: 'numeric', month: 'long', year: 'numeric' });
  g.font = `600 ${f2}px system-ui, sans-serif`; g.fillStyle = '#7a5a40';
  g.fillText(`Granma Sazón · ${fecha}`, m, m + h + pie * 0.78, w);
  try { return cv.toDataURL('image/jpeg', 0.9); } catch { return null; }
}

/**
 * @param {{ mj:HTMLElement, escena, paradas:Array, cliente?:()=>object|null, montado?:()=>boolean, cede?(p:object):boolean, alAbrir?(si:boolean):void }} op
 * `cede(p)`: la parada cede su botón «Bajarse» (p. ej. mientras falta entregar ahí un mandado de Granma).
 * `extra(p)`: algo más que Granma cuenta en esta parada (la cosita del recorrido guiado): `{ texto, palabra:{es,en} } | null`.
 * @returns {{ cuadro():void, abierta():boolean, destruir():void }}
 */
export function montarParadas({ mj, escena, paradas, cliente = () => null, montado = () => false, cede = () => false, extra = () => null, alAbrir = () => {}, girada = () => false }) {
  const caja = document.createElement('div');
  caja.className = 'mj-paradas';
  caja.innerHTML = `
    <div class="mj-etiquetas mj-pa-etiquetas" aria-hidden="true"></div>
    <button type="button" class="mj-btn mj-primario mj-pa-entrar" data-pa="entrar" hidden></button>
    <button type="button" class="mj-btn mj-primario mj-pa-entrar mj-pa-jugar" data-pa="jugar" hidden></button>
    <div class="mj-pa-fondo" data-pa-fondo hidden></div>
    <section class="mj-pa-hoja" data-pa-hoja role="dialog" aria-modal="true" aria-labelledby="mj-pa-t" hidden>
      <header class="mj-pa-cabeza">
        <h2 id="mj-pa-t" data-pa-t></h2>
        <button type="button" class="mj-btn mj-icono" data-pa="cerrar" aria-label="${u('Volver al camino', 'Back to the road')}">✕</button>
      </header>
      <p class="mj-pa-granma" data-pa-granma></p>
      <p class="mj-pa-sello" data-pa-sello role="status" hidden>📘 ${u('¡Sello nuevo en tu pasaporte!', 'New stamp in your passport!')}</p>
      <div class="mj-pa-cosita" data-pa-cosita hidden></div>
      <div data-pa-cuerpo></div>
      <p class="mj-pa-mesa" data-pa-mesa hidden></p>
      <div class="mj-pa-foto" data-pa-foto>
        <button type="button" class="mj-btn mj-sec" data-pa="foto">📸 ${u('Foto del recuerdo', 'Souvenir photo')}</button>
        <figure data-pa-postal hidden><img alt="" data-pa-img width="640" height="400"><figcaption class="solo-lector" data-pa-cap></figcaption></figure>
        <div class="mj-av-botones" data-pa-guardar hidden>
          <a class="mj-btn mj-primario" data-pa="guardar" download="granma-sazon-recuerdo.jpg" href="#">⬇️ ${u('Guardar foto', 'Save photo')}</a>
          <button type="button" class="mj-btn mj-sec" data-pa="compartir" hidden>📤 ${u('Compartir', 'Share')}</button>
        </div>
      </div>
      <p class="mj-pa-nota">${u('La foto se queda en tu teléfono; solo sale si tú la guardas o la compartes.', 'The photo stays on your phone; it only leaves if you save or share it.')}</p>
    </section>`;
  mj.appendChild(caja);
  const $ = (s) => caja.querySelector(s);
  const elEtq = $('.mj-pa-etiquetas'), btn = $('[data-pa="entrar"]'), btnJugar = $('[data-pa="jugar"]'), fondo = $('[data-pa-fondo]'), hoja = $('[data-pa-hoja]');
  const elT = $('[data-pa-t]'), elGranma = $('[data-pa-granma]'), elCuerpo = $('[data-pa-cuerpo]'), elMesa = $('[data-pa-mesa]');
  const btnFoto = $('[data-pa="foto"]'), fig = $('[data-pa-postal]'), img = $('[data-pa-img]'), cap = $('[data-pa-cap]'), barraGuardar = $('[data-pa-guardar]');
  const aGuardar = $('[data-pa="guardar"]'), btnCompartir = $('[data-pa="compartir"]');

  const etiquetas = new Map();
  let actual = null, maqCerca = null, desdeCalle = false, abierta = null, volverA = null, tMesa = 0, fotoURL = null, catalogo = null;
  const S = estado();
  const probados = () => { const m = S.manejo || (S.manejo = {}); if (!Array.isArray(m.probados)) m.probados = []; return m.probados; };

  // las recetas se cargan solo la primera vez que se abre un puesto (no pesan en el arranque del juego)
  async function receta(id) {
    if (!catalogo) { try { catalogo = await recetas(); } catch { catalogo = []; } }
    return (catalogo || []).find((r) => r.id === id) || null;
  }

  // a pie ya no hay de qué bajarse: el botón dice «Comer aquí» / «Mirar desde aquí» (y en un aventón, como pasajera, sigue «Bajarse»)
  const aPie = () => !montado() && typeof escena.aPie === 'function' && !!escena.aPie();
  function posicion() {
    if (montado()) { const s = escena.siguiendo(); if (s && Number.isFinite(s.x)) return { x: s.x, z: s.z, v: Number(s.v) || 0 }; }
    return escena.posicion ? escena.posicion() : escena.estado(); // a pie, ella; si no, el vehículo
  }

  // ---- el botón para bajarse
  function pintarBoton() {
    const t = actual && tipoDe(actual.tipo);
    const ver = !!t && !abierta && !cede(actual);
    const txt = t ? `${t.icono} ${textoBoton(t.clase, nombreDe(t), aPie())}` : '';
    if (btn.hidden === ver) btn.hidden = !ver;
    if (btn.textContent !== txt) btn.textContent = txt;
    // junto a las maquinitas: jugar ahí mismo con la del gabinete que tienes enfrente (SPEC-manejo-maquinitas §1)
    const j = maqCerca && juegoDe(maqCerca.juego), verJ = !!j && !abierta && !jugando();
    const txtJ = j ? `${j.icono} ${u(`Jugar: ${j.nombre.es}`, `Play: ${j.nombre.en}`)}` : '';
    if (btnJugar.hidden === verJ) btnJugar.hidden = !verJ;
    if (btnJugar.textContent !== txtJ) btnJugar.textContent = txtJ;
    if (verJ && ver) btnJugar.dataset.arriba = '1'; else delete btnJugar.dataset.arriba;
  }

  // ---- la hoja
  async function abrir(p) {
    const t = tipoDe(p.tipo);
    if (!t) return;
    abierta = p; volverA = document.activeElement;
    fotoURL = null; fig.hidden = true; barraGuardar.hidden = true; btnFoto.hidden = false; btnFoto.removeAttribute('aria-busy'); btnFoto.textContent = `📸 ${u('Foto del recuerdo', 'Souvenir photo')}`;
    elT.textContent = `${t.icono} ${nombreDe(t)}`;
    elGranma.textContent = `👵 ${u(t.granma.es, t.granma.en)}`;
    // el pasaporte de viaje: bajarse en una parada la sella (solo en el teléfono)
    const nuevo = anotar(S.manejo || (S.manejo = {}), 'parada', p.tipo);
    if (nuevo) guardar();
    $('[data-pa-sello]').hidden = !nuevo;
    // el recorrido guiado (SPEC-manejo-recorrido): si esta parada es del tramo que va, Granma cuenta su cosita y deja una palabra
    const x = extra(p), elCos = $('[data-pa-cosita]');
    elCos.hidden = !x;
    elCos.innerHTML = x ? `<p>${esc(x.texto)}</p>${x.palabra ? `<p class="mj-pa-cos-pal"><b lang="${u('en', 'es')}">${esc(Lt(x.palabra))}</b> · <span lang="${u('es', 'en')}">${esc(Ln(x.palabra))}</span></p>` : ''}` : '';
    elCuerpo.innerHTML = t.clase === 'comida' ? `<p class="mj-tenue">${u('Cargando el menú…', 'Loading the menu…')}</p>` : cuerpoVista(t) + (p.tipo === 'muelle' ? `<div data-pa-pes>${seccionPesca()}</div>` : '') + (p.tipo === 'templo' ? `<div data-pa-pin>${seccionPinata()}</div>` : '');
    fondo.hidden = false; hoja.hidden = false; mj.dataset.parada = '1';
    alAbrir(true);
    pintarBoton(); pintarMesa();
    $('[data-pa="cerrar"]').focus({ preventScroll: true });
    if (t.clase === 'comida') {
      const items = [];
      for (const id of t.platillos) { const r = await receta(id); if (r) items.push(r); }
      if (abierta !== p) return;
      elCuerpo.innerHTML = cuerpoMenu(items) + (p.tipo === 'dulceria' ? `<div data-pa-maq>${seccionMaquinitas()}</div><div data-pa-dulces>${cuerpoDulces()}</div>` : '')
        + (p.tipo === 'tacos' ? `<div data-pa-taq>${seccionTaquero()}</div>` : '')
        + (p.tipo === 'mercado' ? `<div data-pa-mar>${seccionMarchante()}</div>` : '');
    }
  }
  // ---- las maquinitas (la pantalla se arma la primera vez que alguien juega)
  let maquinita = null, brincos = null, traviesos = null, memorama = null;
  const jugando = () => !!((maquinita && maquinita.abierta()) || (brincos && brincos.abierta()) || (traviesos && traviesos.abierta()) || (memorama && memorama.abierta()));
  /** Al salir de una maquinita se vuelven a pintar la alcancía y las marcas, y el foco regresa al botón de ese juego. */
  function alCerrarMaq(cual) {
    if (desdeCalle) { // se jugó desde la calle: se vuelve a manejar y el foco regresa al botón de jugar
      desdeCalle = false; delete mj.dataset.parada; alAbrir(false);
      pintarBoton();
      return btnJugar.hidden ? null : btnJugar;
    }
    const m = $('[data-pa-maq]'), d = $('[data-pa-dulces]');
    if (m) m.innerHTML = seccionMaquinitas();
    if (d) d.innerHTML = cuerpoDulces();
    return m && m.querySelector(`[data-pa-maq="${cual}"]`);
  }
  function jugar(id, b) {
    const j = juegoDe(id);
    if (!j) return;
    if (id === 'brincos') { // «Brincos por el mandado» trae su propia pantalla (SPEC-manejo-brincos)
      if (!brincos) brincos = montarBrincos({ mj, girada, alCerrar: () => alCerrarMaq('brincos') });
      brincos.abrir(b);
      return;
    }
    if (id === 'traviesos') { // y «¡Fuera, traviesos!» la suya (SPEC-manejo-traviesos)
      if (!traviesos) traviesos = montarTraviesos({ mj, girada, alCerrar: () => alCerrarMaq('traviesos') });
      traviesos.abrir(b);
      return;
    }
    if (id === 'memorama') { // y «El memorama de Granma», la suya (SPEC-manejo-memorama)
      if (!memorama) memorama = montarMemorama({ mj, alCerrar: () => alCerrarMaq('memorama') });
      memorama.abrir(b);
      return;
    }
    if (j.propia) return;
    if (!maquinita) maquinita = montarMaquinita({ mj, girada, alCerrar: alCerrarMaq });
    maquinita.abrir(id, b);
  }
  // ---- «¡Arma el taco!» en el Puesto de tacos (SPEC-manejo-taquero): también se arma la primera vez que alguien juega
  let taquero = null;
  function jugarTaquero(b) {
    if (!taquero) taquero = montarTaquero({ mj, alCerrar: () => {
      const t = $('[data-pa-taq]');
      if (t) t.innerHTML = seccionTaquero();
      return t && t.querySelector('[data-pa-taq="jugar"]');
    } });
    taquero.abrir(b);
  }
  // ---- «La lotería del marchante» en la Fonda del mercado (SPEC-manejo-marchante)
  let marchante = null;
  function jugarMarchante(b) {
    if (!marchante) marchante = montarMarchante({ mj, alCerrar: () => {
      const t = $('[data-pa-mar]');
      if (t) t.innerHTML = seccionMarchante();
      return t && t.querySelector('[data-pa-mar="jugar"]');
    } });
    marchante.abrir(b);
  }
  // ---- «La pesca del muelle» en El muelle del malecón (SPEC-manejo-pesca)
  let pesca = null;
  function jugarPesca(b) {
    if (!pesca) pesca = montarPesca({ mj, alCerrar: () => {
      const t = $('[data-pa-pes]');
      if (t) t.innerHTML = seccionPesca();
      return t && t.querySelector('[data-pa-pes="jugar"]');
    } });
    pesca.abrir(b);
  }
  // ---- «¡Dale a la piñata!» en El templo de la plaza (SPEC-manejo-pinata)
  let pinata = null;
  function jugarPinata(b) {
    if (!pinata) pinata = montarPinata({ mj, alCerrar: () => {
      const t = $('[data-pa-pin]');
      if (t) t.innerHTML = seccionPinata();
      return t && t.querySelector('[data-pa-pin="jugar"]');
    } });
    pinata.abrir(b);
  }
  /** Jugar con la maquinita que tienes enfrente, sin bajarse a la Dulcería: mientras se juega no se maneja. */
  function jugarCalle() {
    if (!maqCerca || abierta || jugando()) return;
    desdeCalle = true; mj.dataset.parada = '1'; alAbrir(true);
    jugar(maqCerca.juego, btnJugar);
    pintarBoton();
  }
  function cerrar() {
    if (!abierta) return;
    abierta = null; fondo.hidden = true; hoja.hidden = true; delete mj.dataset.parada;
    alAbrir(false);
    pintarBoton();
    const v = !btn.hidden ? btn : volverA && volverA.isConnected ? volverA : null;
    if (v) v.focus({ preventScroll: true });
  }
  function cuerpoMenu(items) {
    if (!items.length) return `<p>${u('Hoy no hay menú, mijo, pero el paisaje está bonito.', 'No menu today, mijo, but the view is lovely.')}</p>`;
    const ya = new Set(probados());
    return `<h3 class="mj-pa-sub">${u('Menú', 'Menu')}</h3><ul class="mj-pa-menu">${items.map((r) => {
      const pal = (r.aprende || []).slice(0, 3).map((w) => `<span><b lang="${u('en', 'es')}">${esc(Lt(w))}</b> · <span lang="${u('es', 'en')}">${esc(Ln(w))}</span></span>`).join('');
      const probe = ya.has(r.id), foto = fotoDe(r.id);
      return `<li>${foto ? `<img class="mj-pa-platofoto" src="${foto}" width="72" height="72" alt="" loading="lazy" decoding="async">` : ''}
        <div class="mj-pa-plato">
          <b lang="${u('en', 'es')}">${esc(Lt(r.nombre))}</b><span class="mj-tenue" lang="${u('es', 'en')}">${esc(Ln(r.nombre))}</span>
          <span class="mj-pa-resumen" lang="${u('es', 'en')}">${esc(Ln(r.resumen))}</span>
          ${pal ? `<span class="mj-pa-palabras">${pal}</span>` : ''}
          <span class="mj-av-botones">
            <button type="button" class="mj-btn ${probe ? 'mj-sec' : 'mj-primario'}" data-pa-pedir="${esc(r.id)}" aria-pressed="${probe}">${probe ? `✓ ${u('Ya lo probaste', 'You tried it')}` : `🍽️ ${u('Pedir', 'Order')}`}</button>
            <a class="mj-btn mj-sec" href="#/receta/${encodeURIComponent(r.id)}">${u('Ver la receta', 'See the recipe')}</a>
          </span>
        </div></li>`;
    }).join('')}</ul>${items.some((r) => fotoDe(r.id)) ? `<p class="mj-pa-nota mj-pa-ia">📷 ${esc(u(FOTOS_IA.es, FOTOS_IA.en))}</p>` : ''}`;
  }
  // ---- la Dulcería: dulces que se compran con el domingo (monedas de juego de la alcancía)
  const manejo = () => S.manejo || (S.manejo = {});
  function cuerpoDulces(msg = '') {
    const hay = alcancia(manejo().mandados && manejo().mandados.domingo), b = bolsita(manejo());
    const enBolsa = DULCES.filter((d) => b[d.id]).map((d) => `${d.icono} ${esc(u(d.nombre.es, d.nombre.en))} ×${b[d.id]}`).join(' · ');
    return `<h3 class="mj-pa-sub">🍬 ${u('Dulces para comprar con tu domingo', 'Candy to buy with your allowance')}</h3>
      <p class="mj-pa-alcancia"><span aria-hidden="true">🐷</span> ${u(`En tu alcancía: $${hay}`, `In your piggy bank: $${hay}`)}</p>
      <p class="mj-pa-dulce-msg" data-pa-dulce-msg role="status"${msg ? '' : ' hidden'}>${msg ? `👵 ${esc(msg)}` : ''}</p>
      <ul class="mj-pa-dulces">${DULCES.map((d) => {
        const alcanza = hay >= d.precio;
        return `<li>
          <span class="mj-pa-dulce-ico" aria-hidden="true">${d.icono}</span>
          <div class="mj-pa-plato">
            <b lang="${u('en', 'es')}">${esc(Lt(d.nombre))}</b><span class="mj-tenue" lang="${u('es', 'en')}">${esc(Ln(d.nombre))}</span>
            <span class="mj-pa-resumen">${esc(u(d.de.es, d.de.en))}</span>
            <span class="mj-pa-palabras"><span><b lang="${u('en', 'es')}">${esc(Lt(d.palabra))}</b> · <span lang="${u('es', 'en')}">${esc(Ln(d.palabra))}</span></span></span>
          </div>
          <button type="button" class="mj-btn ${alcanza ? 'mj-primario' : 'mj-sec'}" data-pa-comprar="${esc(d.id)}"${alcanza ? '' : ' aria-disabled="true"'}>${alcanza ? u(`Comprar · $${d.precio}`, `Buy · $${d.precio}`) : u(`$${d.precio} · te faltan $${d.precio - hay}`, `$${d.precio} · $${d.precio - hay} short`)}<span class="solo-lector"> ${esc(u(d.nombre.es, d.nombre.en))}</span></button>
        </li>`;
      }).join('')}</ul>
      <p class="mj-pa-bolsita"><span aria-hidden="true">🛍️</span> ${enBolsa ? `${u('Tu bolsita:', 'Your bag:')} ${enBolsa}` : u('Tu bolsita está vacía. Con cada mandado Granma te da tu domingo.', 'Your bag is empty. With every errand Granma gives you your allowance.')}</p>
      <h3 class="mj-pa-sub">${u('Para comprar en la tienda', 'For shopping at the store')}</h3>
      <ul class="mj-pa-vocab">${PARA_COMPRAR.map((w) => `<li><b lang="${u('en', 'es')}">${esc(Lt(w))}</b><span lang="${u('es', 'en')}">${esc(Ln(w))}</span></li>`).join('')}</ul>
      <p class="mj-pa-nota">${u('Son monedas de juego: no se usa dinero de verdad.', 'These are play coins: no real money is used.')}</p>`;
  }
  function comprarDulce(id) {
    const r = comprar(manejo(), id), d = dicho(r);
    if (!r) return;
    if (r.ok) guardar();
    const caja = $('[data-pa-dulces]');
    if (!caja) return;
    caja.innerHTML = cuerpoDulces(u(d.es, d.en));
    const b = caja.querySelector(`[data-pa-comprar="${id}"]`);
    if (b) b.focus({ preventScroll: true });
  }
  function cuerpoVista(t) {
    return `<h3 class="mj-pa-sub">${u('Palabras para llevarte', 'Words to take with you')}</h3><ul class="mj-pa-vocab">${(t.palabras || []).map((w) => `<li><b lang="${u('en', 'es')}">${esc(Lt(w))}</b><span lang="${u('es', 'en')}">${esc(Ln(w))}</span></li>`).join('')}</ul>`;
  }
  function pedir(id, b) {
    const lista = probados();
    if (!lista.includes(id)) { lista.push(id); if (lista.length > 200) lista.splice(0, lista.length - 200); guardar(); }
    b.className = 'mj-btn mj-sec'; b.setAttribute('aria-pressed', 'true');
    b.textContent = `✓ ${u('¡Provecho!', 'Enjoy!')}`;
  }

  // ---- la mesa juntos (en línea): quién está cerca de la parada
  function pintarMesa() {
    const c = cliente();
    if (!abierta || !c) { if (!elMesa.hidden) elMesa.hidden = true; return; }
    const inf = c.info ? c.info() : {};
    const ocultos = new Set((inf.jugadores || []).filter((j) => j.oculto).map((j) => j.n));
    const nombres = enLaMesa({ parada: abierta, autos: c.autos, yo: inf.yo, ocultos, viajes: typeof c.viajes === 'function' ? c.viajes() : [], pies: c.pies || [] });
    const t = tipoDe(abierta.tipo);
    const txt = nombres.length
      ? `🪑 ${t.clase === 'comida' ? u('En la mesa contigo:', 'At the table with you:') : u('Mirando contigo:', 'Enjoying the view with you:')} ${nombres.join(', ')}`
      : `🪑 ${u('Por ahora estás tú. Si alguien llega, aquí lo vas a ver.', 'It’s just you for now. If someone arrives, you’ll see them here.')}`;
    if (elMesa.textContent !== txt) elMesa.textContent = txt;
    if (elMesa.hidden) elMesa.hidden = false;
  }

  // ---- la foto del recuerdo (solo en el teléfono)
  function tomarFoto() {
    if (!abierta || btnFoto.hasAttribute('aria-busy')) return;
    const t = tipoDe(abierta.tipo), lugar = `${t.icono} ${nombreDe(t)}`;
    btnFoto.setAttribute('aria-busy', 'true'); // la foto es solo del mundo 3D: los botones y la hoja no salen (sin `disabled`: el foco no se pierde)
    escena.foto(async (url) => {
      let fin = null;
      try { fin = url ? await postal(url, lugar) : null; } catch { fin = null; }
      btnFoto.removeAttribute('aria-busy');
      if (!abierta) return;
      if (!fin) { elGranma.textContent = `👵 ${u('Ay, mijo, la cámara no quiso. Inténtalo otra vez.', 'Oh, mijo, the camera didn’t cooperate. Try again.')}`; return; }
      fotoURL = fin;
      img.src = fin; img.alt = u(`Foto del recuerdo: ${nombreDe(t)}`, `Souvenir photo: ${nombreDe(t)}`); cap.textContent = img.alt;
      aGuardar.href = fin;
      fig.hidden = false; barraGuardar.hidden = false;
      btnCompartir.hidden = !(navigator.share && navigator.canShare);
      btnFoto.textContent = `📸 ${u('Otra foto', 'Another photo')}`;
      fig.scrollIntoView({ block: 'nearest' });
    });
  }
  async function compartir() {
    if (!fotoURL || !navigator.share) return;
    try {
      const blob = await (await fetch(fotoURL)).blob();
      const f = new File([blob], 'granma-sazon-recuerdo.jpg', { type: 'image/jpeg' });
      if (navigator.canShare && !navigator.canShare({ files: [f] })) { btnCompartir.hidden = true; return; }
      await navigator.share({ files: [f], title: 'Granma Sazón' });
    } catch { /* la persona canceló o el teléfono no pudo: no pasa nada */ }
  }

  function alClic(ev) {
    const b = ev.target.closest('button, a');
    if (!b || !caja.contains(b)) return;
    const pa = b.dataset.pa;
    if (pa === 'entrar') { if (actual) abrir(actual); }
    else if (pa === 'jugar') jugarCalle();
    else if (pa === 'cerrar') cerrar();
    else if (pa === 'foto') tomarFoto();
    else if (pa === 'compartir') compartir();
    else if (pa === 'guardar') { if (!fotoURL) ev.preventDefault(); }
    else if (b.dataset.paPedir) pedir(b.dataset.paPedir, b);
    else if (b.dataset.paComprar) comprarDulce(b.dataset.paComprar);
    else if (b.dataset.paMaq) jugar(b.dataset.paMaq, b);
    else if (b.dataset.paTaq) jugarTaquero(b);
    else if (b.dataset.paMar) jugarMarchante(b);
    else if (b.dataset.paPes) jugarPesca(b);
    else if (b.dataset.paPin) jugarPinata(b);
  }
  const alTecla = (ev) => { if (ev.key === 'Escape' && abierta) { ev.preventDefault(); ev.stopPropagation(); cerrar(); } };
  caja.addEventListener('click', alClic);
  fondo.addEventListener('click', cerrar);
  document.addEventListener('keydown', alTecla, true); // en el documento: al tomar la foto el foco puede salir de la hoja

  // ---- cada cuadro: letreros flotantes, el botón y la mesa
  function cuadro() {
    const e = posicion();
    if (!e || !Number.isFinite(e.x)) return;
    const vistas = new Set();
    for (const { p } of cercanas(paradas, e.x, e.z, RADIO_ETIQUETA)) {
      const t = tipoDe(p.tipo);
      if (!t) continue;
      const q = escena.aPantalla(p.x, t.clase === 'comida' ? 4.2 : 3.2, p.z);
      if (!q) continue;
      vistas.add(p.id);
      let el = etiquetas.get(p.id);
      if (!el) { el = document.createElement('span'); el.className = 'mj-etq mj-pa-etq'; el.textContent = `${t.icono} ${nombreDe(t)}`; elEtq.appendChild(el); etiquetas.set(p.id, el); }
      if (el.hidden) el.hidden = false;
      el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
    // y un letrero sobre las maquinitas, de cerca
    for (const { p, d } of cercanas(paradas, e.x, e.z, 45)) {
      const fr = frentesMaquinitas(p);
      if (!fr.length) continue;
      const q = escena.aPantalla(fr[1].x, 2.6, fr[1].z), id = `${p.id}:maq`;
      if (!q) continue;
      vistas.add(id);
      let el = etiquetas.get(id);
      if (!el) { el = document.createElement('span'); el.className = 'mj-etq mj-pa-etq mj-pa-etq-maq'; el.textContent = `🕹️ ${u('Maquinitas', 'Arcade')}`; elEtq.appendChild(el); etiquetas.set(id, el); }
      if (el.hidden) el.hidden = false;
      el.style.transform = `translate3d(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
    for (const [id, el] of etiquetas) if (!vistas.has(id) && !el.hidden) el.hidden = true;
    const p = abierta ? actual : paradaParaBajar(paradas, e.x, e.z, e.v);
    if (p !== actual) actual = p;
    maqCerca = abierta || desdeCalle ? maqCerca : maquinitaCerca(paradas, e.x, e.z, e.v);
    pintarBoton();
    const T = Date.now();
    if (abierta && T - tMesa > 1000) { tMesa = T; pintarMesa(); }
  }

  return {
    cuadro,
    abierta: () => !!abierta,
    maquinita: () => maquinita,
    brincos: () => brincos,
    traviesos: () => traviesos,
    memorama: () => memorama,
    taquero: () => taquero,
    marchante: () => marchante,
    pesca: () => pesca,
    pinata: () => pinata,
    destruir() {
      if (abierta) { abierta = null; delete mj.dataset.parada; alAbrir(false); }
      if (maquinita) { maquinita.destruir(); maquinita = null; }
      if (brincos) { brincos.destruir(); brincos = null; }
      if (traviesos) { traviesos.destruir(); traviesos = null; }
      if (memorama) { memorama.destruir(); memorama = null; }
      if (taquero) { taquero.destruir(); taquero = null; }
      if (marchante) { marchante.destruir(); marchante = null; }
      if (pesca) { pesca.destruir(); pesca = null; }
      if (pinata) { pinata.destruir(); pinata = null; }
      if (desdeCalle) { desdeCalle = false; delete mj.dataset.parada; alAbrir(false); }
      caja.removeEventListener('click', alClic);
      fondo.removeEventListener('click', cerrar);
      document.removeEventListener('keydown', alTecla, true);
      escena.foto(null);
      caja.remove();
    },
  };
}
