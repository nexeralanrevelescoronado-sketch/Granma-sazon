// Vista «El Camino de las Escrituras» (#/biblia/camino): leer toda la Biblia en 6, 9 o 12 meses caminando con un pastor y su rebaño
// por el mapa 3D de las tierras bíblicas, de Génesis a Apocalipsis. La abre js/vistas/biblia.js.
//
// Arma: mapa real (data/mapa-escrituras.json) → mundo → sendero de los 66 libros → escena 3D (o la lista de respaldo si no hay WebGL) → interfaz.
// El avance (plan elegido y capítulos leídos) vive SOLO en el teléfono (localStorage `granma:escrituras`); nada se manda a ningún servidor.
// Pantalla completa entre el encabezado y la barra de abajo, igual que el camino por México. Devuelve la función de limpieza.
import { u, Ln, nat, ganarXP, evento } from '../state.js';
import { mapaEscrituras, escrituras as cargarEscrituras, SinDescargar } from '../datos.js';
import { listBooks, getPassage } from '../biblia/provider.js';
import { armarMundo } from '../escrituras/mundo.js';
import { armarSendero } from '../escrituras/sendero.js';
import { montarEscena, colocarLugares } from '../escrituras/escena.js';
import { montarUI } from '../escrituras/ui.js';
import { capitulosDe, armarPlan, diaDe, lecturaDelDia, tituloLectura, leerAvance, guardarAvance, PLANES } from '../escrituras/plan.js';
import { confeti } from '../fx.js';
import { sonido } from '../sound.js';
import { pj } from '../personajes.js';
import { esc, reducirMovimiento, fechaLocal } from '../util.js';

const RUTA_CSS = 'css/escrituras.css';
const ESPERA_CSS_MS = 4000;
const XP_DIA = 10;
let usosCSS = 0;
let memoMundo = null;            // { mapa, mundo }: el mundo tarda en armarse; al volver a entrar se reutiliza

function cargarCSS() {
  usosCSS++;
  let liberado = false;
  const liberar = () => { if (liberado) return; liberado = true; if (--usosCSS <= 0) { usosCSS = 0; for (const l of document.querySelectorAll('link[data-escrituras-css]')) l.remove(); } };
  return new Promise((resolver, rechazar) => {
    let link = document.querySelector('link[data-escrituras-css]');
    const nuevo = !link;
    if (link && link.sheet) return resolver({ liberar });
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = RUTA_CSS; link.dataset.escriturasCss = '1'; }
    let listo = false;
    const fin = (ok) => { if (listo) return; listo = true; clearTimeout(t); if (ok) resolver({ liberar }); else { liberar(); rechazar(new SinDescargar(RUTA_CSS)); } };
    const t = setTimeout(() => fin(true), ESPERA_CSS_MS);
    link.addEventListener('load', () => fin(true));
    link.addEventListener('error', () => fin(false));
    if (nuevo) document.head.appendChild(link);
  });
}
const unCuadro = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

/** Respaldo sin WebGL: la lista de los 66 libros con su lugar (nombre antiguo y de hoy). El plan, la lectura y las fichas funcionan igual. */
function montarLista(contenedor, { datos, nombre, estados, alLugar }) {
  const lugar = new Map(datos.lugares.map((l) => [l.id, l]));
  const caja = document.createElement('div');
  caja.className = 'ec-lista-respaldo';
  contenedor.appendChild(caja);
  const pintar = () => {
    const e = estados();
    caja.innerHTML = `<p class="ec-nota">${u('Este teléfono no puede mostrar el mapa 3D. Aquí está el camino en lista: todo lo demás funciona igual.', 'This phone cannot show the 3D map. Here is the path as a list: everything else works the same.')}</p>
      <ol>${datos.libros.map((b) => { const l = lugar.get(b.lugar), s = e.get(b.libro); return `<li class="ec-fila ec-${s ? s.estado : 'porLeer'}"><button type="button" data-lugar="${b.lugar}"><strong>${esc(nombre(b.libro))}</strong><span>${esc(Ln(l.antiguo))} · ${u('hoy', 'today')}: ${esc(Ln(l.hoy))}</span></button></li>`; }).join('')}</ol>`;
    const actual = caja.querySelector('.ec-leyendo');
    if (actual) { try { actual.scrollIntoView({ block: 'center' }); } catch { /* sin desplazamiento */ } }
  };
  const alClic = (ev) => { const b = ev.target.closest('[data-lugar]'); if (b) alLugar(b.dataset.lugar); };
  caja.addEventListener('click', alClic);
  pintar();
  const nada = () => {};
  return { tipo: 'lista', caminarA: nada, fijarEstados: pintar, modoMapa: nada, enfocarLugar: () => false, seguirPastor: nada, reservar: nada, margenes: nada, alTocarLugar: () => nada, alFallar: () => nada, destruir: () => { caja.removeEventListener('click', alClic); caja.remove(); } };
}

export async function montar(main) {
  const espera = document.createElement('div');
  espera.className = 'ec-espera';
  espera.innerHTML = `<h1>${u('El Camino de las Escrituras', 'The Path of the Scriptures')}</h1><div class="ec-espera-g">${pj('granma', 'pensando', { ancho: 96 })}</div><p>${u('Granma está abriendo el mapa…', 'Granma is opening the map…')}</p>`;
  main.appendChild(espera);
  let armazon = null;
  const vivo = () => espera.isConnected || !!(armazon && armazon.isConnected);
  const limpiezas = [];
  const alSalir = (f) => limpiezas.push(f);
  const limpiarTodo = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };

  try {
    const cuatro = await Promise.allSettled([cargarCSS(), mapaEscrituras(), cargarEscrituras(), listBooks('rv1909')]);
    if (cuatro[0].status === 'fulfilled') alSalir(cuatro[0].value.liberar);
    const mala = cuatro.find((r) => r.status === 'rejected');
    if (mala) throw mala.reason;
    const [mapa, datos, libros] = [cuatro[1].value, cuatro[2].value, cuatro[3].value];
    if (!vivo()) { limpiarTodo(); return null; }
    await unCuadro();
    if (!vivo()) { limpiarTodo(); return null; }

    // 1) Mundo, lugares y sendero
    if (!memoMundo || memoMundo.mapa !== mapa) memoMundo = { mapa, mundo: armarMundo(mapa) };
    const mundo = memoMundo.mundo;
    const lugares = colocarLugares(datos.lugares, mundo);
    const capsPorLibro = Object.fromEntries(libros.map((l) => [l.id, l.caps.length]));
    const sendero = armarSendero({ lugares, libros: datos.libros, capsPorLibro }, (l) => [l.x, l.z]);
    const caps = capitulosDe(libros), TOTAL = caps.length;
    const nombre = (id) => { const l = libros.find((x) => x.id === id); return l ? l[nat()] : id; };
    const lugarDe = new Map(datos.lugares.map((l) => [l.id, l]));

    // 2) Avance y plan
    const avance = leerAvance(undefined, TOTAL);
    const planes = new Map();
    const planDe = (meses) => { if (!planes.has(meses)) planes.set(meses, armarPlan(caps, PLANES[meses])); return planes.get(meses); };
    let memoVista = null;
    function vista() {
      if (memoVista && memoVista.meses === avance.meses && memoVista.hechos === avance.hechos) return memoVista;
      const meses = avance.meses, hechos = avance.hechos, terminado = hechos >= TOTAL;
      const plan = meses ? planDe(meses) : null, dias = plan ? plan.length : 0;
      const dia = plan ? Math.min(diaDe(plan, hechos), dias - 1) : 0;
      // si se cambió de plan a medio día, hoy toca solo lo que falta de ese día
      const tramo = plan && !terminado ? { desde: Math.max(plan[dia].desde, hechos), hasta: plan[dia].hasta } : null;
      const lectura = tramo ? lecturaDelDia(caps, tramo) : [];
      const iLibro = sendero.libroDeCapitulo(Math.min(hechos, TOTAL - 1));
      const estados = new Map(sendero.libros.map((L, i) => [L.libro, { estado: hechos >= L.cap0 + L.caps ? 'leido' : i === iLibro ? 'leyendo' : 'porLeer', cap: Math.max(1, Math.min(L.caps, hechos - L.cap0 + 1)), largo: L.s1 - L.s0 }]));
      memoVista = { meses, dias, dia, hechos, total: TOTAL, terminado, tramo, lectura, titulo: lectura.length ? tituloLectura(lectura, nombre) : nombre(sendero.libros[iLibro].libro), libro: sendero.libros[iLibro].libro, lugar: sendero.libros[iLibro].lugar, libros: estados };
      return memoVista;
    }
    /** Lugares con todos sus libros leídos, y el lugar del libro que se está leyendo. */
    function estadosDeLugares() {
      const v = vista(), leidos = new Set();
      for (const [id, p] of sendero.paradas) if (p.libros.length && p.libros.every((b) => v.libros.get(b).estado === 'leido')) leidos.add(id);
      return { leidos, actual: v.terminado ? null : v.lugar };
    }

    // 3) Armazón de pantalla completa
    const ec = document.createElement('div');
    ec.className = 'ec';
    ec.innerHTML = `<h1 class="solo-lector">${u('El Camino de las Escrituras', 'The Path of the Scriptures')}</h1><div class="ec-escena"></div>`;
    const escenaEl = ec.querySelector('.ec-escena');
    armazon = ec;
    espera.remove();
    main.appendChild(ec);
    document.documentElement.classList.add('ec-activo');
    alSalir(() => { document.documentElement.classList.remove('ec-activo'); ec.remove(); });
    const enc = document.getElementById('encabezado'), nav = document.getElementById('nav');
    const medirCromo = () => {
      const t = enc && !enc.hidden ? Math.max(0, Math.round(enc.getBoundingClientRect().bottom)) : 0;
      const b = nav && !nav.hidden ? Math.max(0, Math.round(window.innerHeight - nav.getBoundingClientRect().top)) : 0;
      ec.style.top = `${t}px`; ec.style.bottom = `${b}px`;
    };
    medirCromo();

    // 4) Escena e interfaz
    let escena = null, ui = null, destruida = false, enMapa = false, hay3d = true;
    function ajustarMargenes() {
      if (!escena) return;
      const c = ec.getBoundingClientRect(), top = ec.querySelector('.ec-top'), bajo = ec.querySelector('.ec-bajo');
      escena.margenes({ arriba: top ? Math.max(0, top.getBoundingClientRect().bottom - c.top) + 6 : 0, abajo: bajo ? Math.max(0, c.bottom - bajo.getBoundingClientRect().top) + 6 : 0 });
    }
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { medirCromo(); ajustarMargenes(); }) : null;
    if (ro) { for (const el of [enc, nav, ec]) if (el) ro.observe(el); alSalir(() => ro.disconnect()); }
    window.addEventListener('resize', medirCromo);
    window.addEventListener('orientationchange', medirCromo);
    alSalir(() => { window.removeEventListener('resize', medirCromo); window.removeEventListener('orientationchange', medirCromo); });

    function refrescar(animar) {
      if (escena) { escena.fijarEstados(estadosDeLugares()); escena.caminarA(sendero.sDeCapitulos(avance.hechos), { animar }); }
      if (ui) ui.actualizar();
    }
    const alLugar = (id) => { if (ui) ui.abrirLugar(id); };
    async function ponerEscena(con3d) {
      const previa = escena; escena = null;
      if (previa) { try { previa.destruir(); } catch { /* ya no está */ } }
      escenaEl.textContent = '';
      let nueva = null;
      if (con3d) {
        try { nueva = await montarEscena(escenaEl, { mundo, sendero, lugares, opciones: { s: sendero.sDeCapitulos(avance.hechos), reducir: reducirMovimiento() } }); }
        catch (e) { try { console.warn('escrituras: no se pudo armar la escena 3D', e); } catch { /* sin consola */ } nueva = null; }
      }
      if (destruida) { if (nueva) nueva.destruir(); return; }
      hay3d = !!nueva;
      if (!nueva) nueva = montarLista(escenaEl, { datos, nombre, estados: () => vista().libros, alLugar });
      escena = nueva;
      ec.classList.toggle('ec-sin3d', !hay3d);
      escena.alTocarLugar(alLugar);
      escena.alFallar(() => { if (!destruida) ponerEscena(false).then(() => { if (ui) { ui.actualizar(); ui.avisar(u('Tu teléfono pasó a la lista para cuidar la batería.', 'Your phone switched to the list to save battery.')); } }); });
      escena.fijarEstados(estadosDeLugares());
      ajustarMargenes();
    }
    alSalir(() => { destruida = true; if (escena) { try { escena.destruir(); } catch { /* ya no está */ } escena = null; } });

    await ponerEscena(true);
    if (!vivo()) { limpiarTodo(); return null; }

    const volverAlPastor = () => { if (enMapa) { enMapa = false; if (ui) ui.fijarMapa(false); } if (escena) escena.seguirPastor(); };
    ui = montarUI(ec, {
      datos, libros, vista, hay3d: () => hay3d,
      leerPasaje: async (version, ref) => (await getPassage(version, ref)).versos,
      acciones: {
        reservar: (r) => { if (escena) escena.reservar(r); },
        alMapa: (si) => { enMapa = !!si; if (escena) escena.modoMapa(enMapa); },
        alVerLugar: (id) => { if (escena) escena.enfocarLugar(id); },
        alCerrarHoja: (tipo) => { if (tipo === 'lugar' && escena) { if (enMapa) escena.modoMapa(true); else escena.seguirPastor(); } },
        alElegirPlan: (meses) => {
          const primera = !avance.meses;
          avance.meses = meses; if (!avance.inicio) avance.inicio = fechaLocal(); avance.visto = true;
          guardarAvance(avance); refrescar(false);
          ui.avisar(primera ? u('Listo. Toca «Leer» para empezar por Génesis.', 'All set. Tap "Read" to begin with Genesis.') : u(`Plan de ${meses} meses. Sigues donde ibas.`, `${meses}-month plan. You continue where you were.`));
        },
        alMarcar: () => {
          const v = vista();
          if (!v.tramo) return;
          const antes = v.libro;
          avance.hechos = v.tramo.hasta; if (!avance.inicio) avance.inicio = fechaLocal();
          const premio = avance.hechos > avance.premiados;
          if (premio) avance.premiados = avance.hechos;
          guardarAvance(avance);
          if (premio) { ganarXP(XP_DIA); evento('biblia'); }
          volverAlPastor();
          refrescar(true);
          const d = vista(), lg = lugarDe.get(d.lugar);
          if (d.terminado) { try { sonido.logro(); confeti(80); } catch { /* sin fiesta */ } ui.avisar(u('¡Llegaste a Patmos! Leíste toda la Biblia, de Génesis a Apocalipsis.', 'You reached Patmos! You read the whole Bible, from Genesis to Revelation.'), 9000); }
          else if (d.libro !== antes) { try { sonido.logro(); confeti(40); } catch { /* sin fiesta */ } ui.avisar(u(`Terminaste ${nombre(antes)}. Sigue ${nombre(d.libro)}, en ${Ln(lg.antiguo)}.`, `You finished ${nombre(antes)}. Next is ${nombre(d.libro)}, in ${Ln(lg.antiguo)}.`), 7000); }
          else ui.avisar(premio ? u(`Día cumplido · +${XP_DIA} XP. El pastor sigue su camino.`, `Day done · +${XP_DIA} XP. The shepherd walks on.`) : u('Día cumplido. El pastor sigue su camino.', 'Day done. The shepherd walks on.'));
        },
        alDeshacer: () => {
          const v = vista();
          if (!v.meses || avance.hechos <= 0) return;
          const plan = planDe(v.meses), dia = Math.min(diaDe(plan, avance.hechos - 1), plan.length - 1);
          avance.hechos = plan[dia].desde;
          guardarAvance(avance);
          volverAlPastor();
          refrescar(true);
          ui.avisar(u('Regresaste un día.', 'You went back one day.'));
        },
      },
    });
    alSalir(() => ui.destruir());
    if (ro) for (const el of [ec.querySelector('.ec-top'), ec.querySelector('.ec-bajo')]) if (el) ro.observe(el);
    ajustarMargenes();
    if (!avance.meses) setTimeout(() => { if (!destruida && !ui.hojaAbierta()) ui.abrirPlan(); }, 600);

    return () => { limpiarTodo(); };
  } catch (e) {
    limpiarTodo();
    espera.remove();
    throw e;
  }
}
