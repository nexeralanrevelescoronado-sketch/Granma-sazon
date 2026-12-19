// Vista «El camino por México» (SPEC §4.14): #/camino y #/camino/<id> (con id, el monito camina solo hasta ese lugar y entra).
// Arma mundo → juego → escena (3D con WebGL propio; si no hay WebGL, si se pierde el contexto o con «Modo ligero», el mapa plano) → interfaz,
// y mantiene UN solo bucle: el de la escena. En cada cuadro la escena llama a `alCuadro`, y ahí se corre `juego.paso` con la entrada de
// la persona (joystick o teclas, pasada a ejes de mundo según hacia dónde mira la cámara) y se pone al día la interfaz. La pausa con la
// pestaña oculta es la de la escena: sin cuadros no hay juego, y al volver todo sigue donde estaba.
//
// Pantalla completa: el juego es `position:fixed` entre el encabezado y la barra de abajo (se miden, no se suponen) y la página no se
// desplaza mientras se juega. `css/camino.css` se pide con un <link> dinámico, se espera antes de mostrar y se quita al salir.
// Devuelve la función de limpieza: cancela el bucle, destruye la escena y la interfaz, quita los oyentes y el <link>.
import { estado, guardar, ganarXP, darInsignia, u, figuraJuego, tratoDeFigura, fijarTratoJuego } from '../state.js';
import { mapaMexico, camino as cargarCamino, SinDescargar } from '../datos.js';
import { mundoEnMemoria, soltarMundo } from '../camino/mundo.js';
import { crearJuego } from '../camino/juego.js';
import { crearPeso } from '../camino/peso.js';
import { crearMonito } from '../camino/monito.js';
import { crearViajera } from '../camino/viajera.js';
import { crearVehiculoCamino } from '../camino/vehiculo-camino.js';
import { montarEscena } from '../camino/escena3d.js';
import { montarPlano, crearMiniMapa } from '../camino/plano.js';
import { montarUI, entradaAMundo } from '../camino/ui.js';
import { hablar, confeti } from '../fx.js';
import { decir as decirVoz, callar as callarVoz, vozDisponible } from '../voz.js';
import { sonido } from '../sound.js';
import { pj } from '../personajes.js';
import { svgPersonaje } from '../mipersonaje.js';
import { reducirMovimiento } from '../util.js';

const RUTA_CSS = 'css/camino.css';
const ESPERA_CSS_MS = 4000;      // si la hoja de estilos tarda más (o la red está muda), se sigue sin ella
const GUARDAR_POS_CADA = 0.6;    // s entre un guardado de la posición y otro (el juego además limita el ritmo)

let usosCSS = 0;                 // cuántos montajes usan la hoja ahora: el <link> se quita solo cuando ya nadie la usa (salir y volver a entrar rápido)
/**
 * Pide `css/camino.css` con un <link> y espera a que cargue. Cada llamada cuenta un uso desde que se pide; `liberar()` (una sola vez por uso)
 * lo descuenta y, si ya nadie la usa, quita el <link>. Si no se puede traer, se avisa como cualquier paquete sin descargar (y no queda ningún uso).
 */
function cargarCSS() {
  usosCSS++;
  let liberado = false;
  const liberar = () => {
    if (liberado) return; liberado = true;
    if (--usosCSS <= 0) { usosCSS = 0; for (const l of document.querySelectorAll('link[data-camino-css]')) l.remove(); }
  };
  return new Promise((resolver, rechazar) => {
    let link = document.querySelector('link[data-camino-css]');
    const nuevo = !link;
    if (link && link.sheet) return resolver({ link, liberar });             // ya cargó (otro montaje): nada que esperar
    if (!link) { link = document.createElement('link'); link.rel = 'stylesheet'; link.href = RUTA_CSS; link.dataset.caminoCss = '1'; }
    let listo = false;
    const fin = (ok) => { if (listo) return; listo = true; clearTimeout(t); if (ok) resolver({ link, liberar }); else { liberar(); rechazar(new SinDescargar(RUTA_CSS)); } };
    const t = setTimeout(() => fin(true), ESPERA_CSS_MS);
    link.addEventListener('load', () => fin(true));      // si ya existía pero aún carga, se espera a ese mismo <link>
    link.addEventListener('error', () => fin(false));
    if (nuevo) document.head.appendChild(link);
  });
}
const unCuadro = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const horaDelDia = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

export async function montar(main, { args }) {
  const S = estado();
  const idInicial = args && typeof args[0] === 'string' ? args[0] : null;

  // 1) Mientras se arma todo, una pantalla de espera (también es la señal de «sigo aquí» si la persona se fue a otra vista: si ya no está, se aborta).
  const espera = document.createElement('div');
  espera.className = 'cm-espera';
  espera.innerHTML = `<h1>${u('El camino por México', 'The road through Mexico')}</h1><div class="cm-espera-g">${pj('granma', 'pensando', { ancho: 96 })}</div><p>${u('Granma está dibujando el mapa…', 'Granma is drawing the map…')}</p>`;
  main.appendChild(espera);
  let armazon = null;                         // el contenedor del juego, cuando ya existe
  const vivo = () => espera.isConnected || !!(armazon && armazon.isConnected);

  let estilo = null;
  const limpiezas = [];                       // lo que hay que deshacer al salir, en orden inverso
  const alSalir = (f) => limpiezas.push(f);
  // Granma le dice «mijo» al excursionista y «mija» a la excursionista; con el monito, lo que la persona eligió en su perfil (antes de leer los textos)
  const tratoCamino = () => fijarTratoJuego(S.camino && S.camino.viajero === 'monito' ? '' : tratoDeFigura(figuraJuego()));
  tratoCamino();
  alSalir(() => fijarTratoJuego(''));
  const limpiarTodo = () => { for (let i = limpiezas.length - 1; i >= 0; i--) { try { limpiezas[i](); } catch { /* ya no está */ } } limpiezas.length = 0; };

  try {
    // Se espera a las tres aunque una falle: así el uso de la hoja de estilos siempre queda registrado para soltarlo (si no, el <link> se quedaba pegado).
    const tres = await Promise.allSettled([cargarCSS(), mapaMexico(), cargarCamino()]);
    if (tres[0].status === 'fulfilled') { estilo = tres[0].value; alSalir(estilo.liberar); }
    const mala = tres.find((r) => r.status === 'rejected');
    if (mala) throw mala.reason;
    const [mapa, camino] = [tres[1].value, tres[2].value];
    if (!vivo()) { limpiarTodo(); return null; }
    await unCuadro();
    if (!vivo()) { limpiarTodo(); return null; }

    // 2) Mundo y juego (el mundo tarda un rato en armarse; por eso la pantalla de espera ya se pintó)
    // (si ya se armó en esta sesión con los mismos datos, se reutiliza: volver a entrar es casi inmediato)
    const mundo = mundoEnMemoria({ mapa, camino, hora: horaDelDia() });
    alSalir(() => soltarMundo());
    const juego = crearJuego({ mundo, camino, S, ganarXP, darInsignia, guardar });
    const nSellos = () => juego.progreso().sellos;
    const hacerMonito = () => crearMonito(S.mipj || {}, { sellos: nSellos(), reducir: reducirMovimiento() });
    const svgMonito = () => svgPersonaje(S.mipj || {}, { ancho: 40 });
    // Quién viaja (SPEC §14): la excursionista de la Barranca (de fábrica) o el monito con sus accesorios; los dos tienen el mismo contrato
    const hacerViajero = () => (juego.viajero() === 'monito' ? hacerMonito() : crearViajera({ reducir: reducirMovimiento(), quien: figuraJuego() }));
    // El carro de tierra que eligió en Manejar (si lo hay) y la moto; las mallas se arman una vez y la escena las sube una sola vez a la GPU
    const hacerVehiculos = () => ({
      carro: crearVehiculoCamino('carro', { modelo: S.manejo && S.manejo.vehiculo === 'deportivo' ? 'deportivo' : 'sedan', reducir: reducirMovimiento() }),
      moto: crearVehiculoCamino('moto', { reducir: reducirMovimiento() }),
    });

    // 3) El armazón de pantalla completa
    const cm = document.createElement('div');
    cm.className = 'cm';
    cm.innerHTML = `<h1 class="solo-lector">${u('El camino por México', 'The road through Mexico')}</h1><div class="cm-escena"></div>`;
    const escenaEl = cm.querySelector('.cm-escena');
    armazon = cm;
    espera.remove();
    main.appendChild(cm);
    document.documentElement.classList.add('cm-activo');
    alSalir(() => { document.documentElement.classList.remove('cm-activo'); cm.remove(); });

    // el juego ocupa lo que dejan el encabezado de arriba y la barra de abajo
    const enc = document.getElementById('encabezado'), nav = document.getElementById('nav');
    const medirCromo = () => {
      const t = enc && !enc.hidden ? Math.max(0, Math.round(enc.getBoundingClientRect().bottom)) : 0;
      const b = nav && !nav.hidden ? Math.max(0, Math.round(window.innerHeight - nav.getBoundingClientRect().top)) : 0;
      cm.style.top = `${t}px`; cm.style.bottom = `${b}px`;
    };
    medirCromo();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { medirCromo(); ajustarMargenes(); }) : null;
    if (ro) { for (const el of [enc, nav, cm]) if (el) ro.observe(el); alSalir(() => ro.disconnect()); }
    window.addEventListener('resize', medirCromo);
    window.addEventListener('orientationchange', medirCromo);
    alSalir(() => { window.removeEventListener('resize', medirCromo); window.removeEventListener('orientationchange', medirCromo); });

    // 4) La escena: 3D si se puede y no hay «modo ligero»; si no, el mapa plano
    let escena = null, quitarCuadro = () => {}, quitarFallo = () => {}, montandoEscena = false, ui = null;
    const ent = { x: 0, z: 0 };
    const peso = crearPeso();                  // el monito arranca y se frena con cuerpo (con «reducir movimiento» no)
    const mqReducir = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null; // una sola vez: alCuadro corre en cada cuadro
    let tGuardar = 0, destruida = false;

    function alCuadro(dt) {
      if (destruida || !ui) return;
      const v = ui.entradaPantalla();
      entradaAMundo(v, escena ? escena.yaw() : 0, ent);
      const conPeso = !(mqReducir && mqReducir.matches);
      juego.fijarPeso(conPeso);
      peso.suavizar(dt, ent, ent, { activo: conPeso && !juego.caminando() }); // caminando solo, la entrada pasa tal cual (juego.js lleva su propio peso)
      juego.paso(dt, ent);
      ui.actualizar();
      tGuardar += dt;
      if (tGuardar > GUARDAR_POS_CADA) { tGuardar = 0; juego.guardarPos(); }
    }
    function ajustarMargenes() {
      if (!escena || typeof escena.margenes !== 'function') return;
      const c = cm.getBoundingClientRect(), top = cm.querySelector('.cm-top'), bajo = cm.querySelector('.cm-bajo');
      const arriba = top ? Math.max(0, top.getBoundingClientRect().bottom - c.top) : 0;
      const abajo = bajo ? Math.max(0, c.bottom - bajo.getBoundingClientRect().top) : 0;
      escena.margenes({ arriba: arriba + 6, abajo: abajo + 6 });
    }
    /** Tocar un pueblo ligero (SPEC §11): un aviso con su nombre y su estado; todavía no tiene sello ni misiones. */
    function alPueblo(id) {
      const q = (camino.pueblos || []).find((x) => x.id === id);
      if (!q || !ui) return;
      const e = (mapa.estados || []).find((x) => x.id === q.estado), es = e ? e.nombre.es : '', en = e ? e.nombre.en : '';
      const playa = q.tipo === 'playa';
      ui.avisar(u(`${playa ? '🌴' : '🏡'} ${q.nombre}${es ? `, ${es}` : ''}: ${playa ? 'una playa' : 'un pueblo'} para conocer. Pronto Granma te contará de este lugar.`,
        `${playa ? '🌴' : '🏡'} ${q.nombre}${en ? `, ${en}` : ''}: ${playa ? 'a beach' : 'a town'} to discover. Soon Granma will tell you about this place.`));
    }
    async function ponerEscena(preferir3d) {
      if (montandoEscena || destruida) return;
      montandoEscena = true;
      try {
        quitarCuadro(); quitarFallo();
        const previa = escena;
        escena = null;
        if (previa) { try { previa.destruir(); } catch { /* ya no está */ } }
        escenaEl.textContent = '';
        let nueva = null, hay3d = true;
        if (preferir3d) {
          try { nueva = await montarEscena(escenaEl, { mundo, camino, monito: hacerMonito(), viajero: hacerViajero(), vehiculos: hacerVehiculos(), juego, opciones: { reducir: reducirMovimiento(), hora: horaDelDia(), alPueblo } }); } catch (e) { try { console.warn('camino: no se pudo armar la escena 3D', e); } catch { /* sin consola */ } nueva = null; }
          if (!nueva) hay3d = false;
        }
        if (destruida) { if (nueva) nueva.destruir(); return; }
        if (!nueva) nueva = await montarPlano(escenaEl, { mapa, mundo, camino, juego, opciones: { reducir: reducirMovimiento(), svgMonito } });
        if (destruida) { nueva.destruir(); return; }
        escena = nueva;
        quitarCuadro = escena.alCuadro(alCuadro);
        // si el 3D se cae a media partida (contexto perdido), se pasa al plano sin perder nada: el juego es el mismo
        quitarFallo = escena.tipo === '3d' ? escena.alFallar(() => { if (!destruida) { ponerEscena(false).then(() => ui && ui.avisar(u('Tu teléfono pasó al mapa plano para cuidar la batería.', 'Your phone switched to the flat map to save battery.'))); } }) : () => {};
        if (ui) ui.fijarEscena(escena.tipo, hay3d);
        if (escena.tipo === '3d' && typeof escena.alTocarLugar === 'function') escena.alTocarLugar((id) => { if (ui && !ui.hojaAbierta()) ui.irCaminando(id); }); // tocar un lugar en el mapa = ir caminando
        ajustarMargenes();
      } finally { montandoEscena = false; }
    }
    alSalir(() => {
      destruida = true;
      quitarCuadro(); quitarFallo();
      if (escena) { try { escena.destruir(); } catch { /* ya no está */ } escena = null; }
    });

    // 5) La interfaz
    ui = montarUI(cm, {
      juego, camino, mundo, mapa, S,
      escena: () => escena, escenaEl,
      alMapa: (si) => { if (escena && typeof escena.modoMapa === 'function') escena.modoMapa(si); },
      alLigero: (si) => { ponerEscena(!si); },
      // «¿Quién viaja?»: en 3D se cambia el muñeco al momento (el plano solo repinta su dibujo y su marca)
      alViajero: () => { tratoCamino(); if (escena && typeof escena.cambiarViajero === 'function') { try { escena.cambiarViajero(hacerViajero()); } catch { /* el de antes se queda */ } } },
      alViajar: (id) => {
        const ok = juego.viajar(id);
        // la cámara salta (no cruza el país entero a la vista): esto pasa en medio del fundido que puso la interfaz
        if (ok && escena) {
          if (escena.tipo === 'plano') escena.camara.saltar();
          else {
            const J = juego.jugador, real = reducirMovimiento(), alto = mundo.terreno && typeof mundo.terreno.alturaSuave === 'function' ? mundo.terreno.alturaSuave(J.x, J.z) : 0;
            escena.camara.reducirMovimiento(true);              // con «reducir» la cámara salta a su destino…
            escena.camara.seguir(J.x, J.z, J.rumbo, alto + 0.6); // …tanto si sigue al monito como si encuadra la postal que se abrió
            escena.camara.reducirMovimiento(real);
          }
        }
        return ok;
      },
      miniMapa: crearMiniMapa(mapa),
      hablar, confeti, sonido, guardar,
      decir: vozDisponible() ? decirVoz : null, callar: callarVoz,
    });
    alSalir(() => ui.destruir());
    // los márgenes de la cámara se recalculan cuando la barra de arriba o la de abajo cambian de alto (aparece «Entrar a…», se acomoda el HUD)
    if (ro) for (const el of [cm.querySelector('.cm-top'), cm.querySelector('.cm-bajo')]) if (el) ro.observe(el);
    await ponerEscena(!S.camino.ligero);
    if (!vivo()) { limpiarTodo(); return null; }
    // el monito estrena accesorios al ganarlos (en 3D se cambia el muñeco; el plano solo repinta su dibujo); si viaja la excursionista, no cambia nada
    const quitarEv = juego.alEvento((ev) => { if (ev && ev.tipo === 'accesorio' && escena && juego.viajero() === 'monito') { try { escena.cambiarViajero ? escena.cambiarViajero(hacerMonito()) : escena.cambiarMonito(hacerMonito()); } catch { /* el monito de antes se queda */ } } });
    alSalir(quitarEv);
    // al irse a otra pestaña o apagar la pantalla, la posición queda guardada
    const alOcultar = () => { if (document.hidden) { try { juego.guardarPos(true); } catch { /* sin guardar */ } } };
    document.addEventListener('visibilitychange', alOcultar);
    window.addEventListener('pagehide', alOcultar);
    alSalir(() => { document.removeEventListener('visibilitychange', alOcultar); window.removeEventListener('pagehide', alOcultar); try { juego.guardarPos(true); } catch { /* sin guardar */ } });

    // 6) Arranque: si venía un lugar en la dirección, camina hasta allá; si es la primera vez, la ayuda
    let sinAyuda = false;
    if (idInicial) {
      sinAyuda = true;
      setTimeout(() => { if (!destruida) { try { juego.autocaminar(idInicial); } catch { /* lugar que no existe: se queda donde estaba */ } } }, 60);
    }
    if (!sinAyuda && !S.camino.visto) setTimeout(() => { if (!destruida && !ui.hojaAbierta()) ui.abrirAyuda(); }, 500);
    void estilo;

    return () => { limpiarTodo(); };
  } catch (e) {
    limpiarTodo();
    espera.remove();
    throw e;
  }
}
