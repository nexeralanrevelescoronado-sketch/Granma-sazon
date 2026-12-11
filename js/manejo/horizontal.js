// Pantalla horizontal de «Manejar» (SPEC-manejo-mar-en-vivo §6). Mientras se maneja en un teléfono o tableta el juego se ve SIEMPRE en
// horizontal y a pantalla completa (sin el encabezado ni la barra de la app):
//   1. se intenta fijar la orientación del aparato (Android: `screen.orientation.lock`, con pantalla completa si hace falta);
//   2. donde no se puede (iPhone, o con el giro de pantalla bloqueado) y la pantalla está vertical, el juego se dibuja girado 90° con CSS
//      y la persona voltea el teléfono: el borde de arriba del juego queda en el lado derecho de la pantalla.
// En computadora (puntero fino) no cambia nada. Sin librerías.

/** ¿Hay que girar el juego con CSS? Solo en pantallas táctiles que están verticales. Puro. */
export const debeGirar = (ancho, alto, tactil) => !!tactil && Number.isFinite(ancho) && Number.isFinite(alto) && alto > ancho;

/**
 * Del punto de la pantalla (clientX, clientY) a la coordenada horizontal DENTRO del juego y el ancho del juego, con el juego derecho o
 * girado 90° a la derecha. `r` es el rectángulo en pantalla (getBoundingClientRect) de la zona. Puro.
 */
export function ejeHorizontal(clientX, clientY, r, girada) {
  return girada ? { x: clientY - r.top, ancho: r.height } : { x: clientX - r.left, ancho: r.width };
}

/**
 * Controla el modo horizontal de la vista. `mj` es el contenedor del juego (posición fija). Devuelve
 * { activar(bool), girada() → bool, activo() → bool, destruir() }. `alCambiar` se llama cuando cambia el acomodo (para volver a medir).
 */
export function crearHorizontal({ mj, win = window, alCambiar } = {}) {
  const doc = win.document, raiz = doc.documentElement;
  const tactil = () => { try { return !!win.matchMedia && win.matchMedia('(pointer: coarse)').matches; } catch { return false; } };
  let activo = false, girada = false, pantallaMia = false, fijada = false, destruido = false;

  // márgenes seguros (notch y barra de inicio) leídos con una sonda: con el juego girado no coinciden con los `env()` del CSS
  const sonda = doc.createElement('div');
  sonda.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';
  doc.body.appendChild(sonda);
  const margen = () => {
    let cs = null; try { cs = win.getComputedStyle(sonda); } catch { cs = null; }
    const n = (v) => { const x = parseFloat(v); return Number.isFinite(x) && x > 0 ? x : 0; };
    return cs ? { arriba: n(cs.paddingTop), abajo: n(cs.paddingBottom) } : { arriba: 0, abajo: 0 };
  };

  function aplicar() {
    if (destruido) return;
    const usar = activo && tactil();
    const W = win.innerWidth, H = win.innerHeight;
    const gira = usar && debeGirar(W, H, true);
    raiz.classList.toggle('mj-horizontal', usar);
    const st = mj.style;
    if (gira) {
      const m = margen();
      st.left = '0px'; st.top = `${m.arriba}px`; st.right = 'auto'; st.bottom = 'auto';
      st.width = `${Math.max(1, H - m.arriba - m.abajo)}px`; st.height = `${W}px`;
      st.transformOrigin = '0 0'; st.transform = 'rotate(90deg) translateY(-100%)';
      mj.dataset.girada = '1';
    } else {
      st.width = ''; st.height = ''; st.transform = ''; st.transformOrigin = ''; st.left = ''; st.right = '';
      if (usar) { st.top = '0px'; st.bottom = '0px'; }
      delete mj.dataset.girada;
    }
    mj.dataset.horizontal = usar ? '1' : '0';
    const cambio = gira !== girada;
    girada = gira;
    if (typeof alCambiar === 'function') alCambiar({ horizontal: usar, girada, cambio });
  }

  async function fijar() {
    const o = win.screen && win.screen.orientation;
    if (!o || typeof o.lock !== 'function') return false;
    try { await o.lock('landscape'); return true; } catch { /* hace falta pantalla completa, o no se puede */ }
    if (typeof raiz.requestFullscreen !== 'function' || doc.fullscreenElement) return false;
    try { await raiz.requestFullscreen({ navigationUI: 'hide' }); } catch { return false; }
    pantallaMia = true;
    try { await o.lock('landscape'); return true; } catch { soltarPantalla(); return false; }
  }
  function soltarPantalla() {
    if (!pantallaMia) return;
    pantallaMia = false;
    try { if (doc.fullscreenElement && typeof doc.exitFullscreen === 'function') doc.exitFullscreen().catch(() => {}); } catch { /* ya */ }
  }
  function soltar() {
    if (fijada) { fijada = false; try { win.screen.orientation.unlock(); } catch { /* sin API */ } }
    soltarPantalla();
  }

  const alMedir = () => aplicar();
  // si la persona sale de la pantalla completa, la orientación se suelta sola: se vuelve a acomodar
  const alPantalla = () => { if (!doc.fullscreenElement) { pantallaMia = false; fijada = false; } aplicar(); };
  win.addEventListener('resize', alMedir);
  win.addEventListener('orientationchange', alMedir);
  doc.addEventListener('fullscreenchange', alPantalla);

  return {
    /** Se llama dentro de un toque de la persona (para que el navegador deje fijar la orientación). */
    activar(v) {
      const nuevo = !!v;
      if (nuevo === activo) { aplicar(); return; }
      activo = nuevo;
      aplicar();
      if (activo && tactil()) fijar().then((ok) => { fijada = ok; if (!activo) soltar(); else aplicar(); });
      else soltar();
    },
    girada: () => girada,
    activo: () => activo,
    destruir() {
      if (destruido) return;
      activo = false; aplicar(); soltar(); destruido = true;
      win.removeEventListener('resize', alMedir); win.removeEventListener('orientationchange', alMedir);
      doc.removeEventListener('fullscreenchange', alPantalla);
      raiz.classList.remove('mj-horizontal');
      sonda.remove();
    },
  };
}
