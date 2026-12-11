// Manejar moviendo el celular: el teléfono se inclina a los lados como un volante y el vehículo gira. Se lee el sensor de orientación
// del propio teléfono (`deviceorientation`); la lectura NO sale del teléfono ni se guarda: solo se convierte en «cuánto girar».
//
// De los ángulos beta y gamma se saca hacia dónde queda «arriba» visto desde el teléfono, y de ahí cuánto sube o baja el lado derecho
// DEL JUEGO (tomando en cuenta si la pantalla está acostada o si el juego va girado 90° con CSS, js/manejo/horizontal.js). Esa medida
// sirve igual con el teléfono parado (como volante) o acostado (como charola), sin los saltos de los ángulos sueltos.
// En iPhone el sensor pide permiso y solo se puede pedir dentro de un toque de la persona. Sin librerías.

const RAD = Math.PI / 180;
const lim = (x, a, b) => (x > a ? (x < b ? x : b) : a);
const num = (x) => typeof x === 'number' && Number.isFinite(x);

/** Grados de inclinación para el volante completo, y la zona muerta del centro (para ir derecho sin temblar). */
export const INCLINACION_MAX = 28, ZONA_MUERTA = 3;

/** El ángulo con el que se ve el juego respecto del teléfono: el de la pantalla, más 90° si el juego va girado con CSS. Puro. */
export function anguloDelJuego(anguloPantalla, girada) {
  const a = num(anguloPantalla) ? anguloPantalla : 0;
  return (((Math.round(a / 90) * 90 + (girada ? 90 : 0)) % 360) + 360) % 360;
}

/**
 * Inclinación lateral del juego en grados: positiva cuando el lado IZQUIERDO del juego baja (girar a la izquierda), negativa cuando
 * baja el derecho. `beta` y `gamma` son los de `deviceorientation`; `angulo` es el de `anguloDelJuego`. Puro; devuelve null sin lectura.
 */
export function inclinacionLateral(beta, gamma, angulo = 0) {
  if (!num(beta) || !num(gamma)) return null;
  const b = beta * RAD, g = gamma * RAD, t = (num(angulo) ? angulo : 0) * RAD;
  // «arriba» visto desde el teléfono: (−cosβ·senγ, senβ, cosβ·cosγ); el lado derecho del juego: (cosθ, −senθ, 0)
  const lado = -Math.cos(b) * Math.sin(g) * Math.cos(t) - Math.sin(b) * Math.sin(t);
  return Math.asin(lim(lado, -1, 1)) / RAD;
}

/** De los grados de inclinación al giro −1..1 (positivo = izquierda), con zona muerta. Puro. */
export function giroDeInclinacion(grados, { max = INCLINACION_MAX, muerta = ZONA_MUERTA } = {}) {
  if (!num(grados)) return 0;
  const a = Math.abs(grados);
  if (a <= muerta) return 0;
  return Math.sign(grados) * lim((a - muerta) / Math.max(1, max - muerta), 0, 1);
}

/** Suaviza el giro hacia `objetivo` (quita el temblor de la mano): llega a ~63 % en `tau` segundos. Puro. */
export function suavizarInclinacion(actual, objetivo, dt, tau = 0.07) {
  const a = num(actual) ? actual : 0, o = num(objetivo) ? lim(objetivo, -1, 1) : 0, d = num(dt) && dt > 0 ? dt : 0;
  const v = a + (o - a) * (1 - Math.exp(-d / Math.max(0.001, tau)));
  return Math.abs(v) < 0.001 ? 0 : v;
}

/**
 * Lector del sensor. `girada()` dice si el juego va girado 90° con CSS. Devuelve:
 *   disponible() → hay sensor y la pantalla es táctil · pedir() → Promise<'si'|'no'|'sin'> (llamar DENTRO de un toque)
 *   activar(bool) · activo() · leer(dt) → giro −1..1 · usado() → ya giró con el sensor · destruir()
 */
export function crearInclinar({ win = window, girada, ahora } = {}) {
  const reloj = typeof ahora === 'function' ? ahora : () => (win.performance && win.performance.now ? win.performance.now() : Date.now());
  const estaGirada = () => (typeof girada === 'function' ? !!girada() : false);
  const tactil = () => { try { return !!win.matchMedia && win.matchMedia('(pointer: coarse)').matches; } catch { return false; } };
  const Evento = win.DeviceOrientationEvent;
  let activo = false, oyendo = false, permiso = null, objetivo = 0, valor = 0, tLectura = -Infinity, usado = false;

  function anguloPantalla() {
    const o = win.screen && win.screen.orientation;
    if (o && num(o.angle)) return o.angle;
    return num(win.orientation) ? win.orientation : 0; // iPhone antiguo: 90, −90 o 180
  }
  function alSensor(e) {
    const grados = inclinacionLateral(e.beta, e.gamma, anguloDelJuego(anguloPantalla(), estaGirada()));
    if (grados === null) return;
    objetivo = giroDeInclinacion(grados);
    tLectura = reloj();
  }
  function oir(si) {
    if (si === oyendo) return;
    oyendo = si;
    if (si) win.addEventListener('deviceorientation', alSensor);
    else { win.removeEventListener('deviceorientation', alSensor); objetivo = 0; valor = 0; tLectura = -Infinity; }
  }

  return {
    disponible: () => typeof Evento === 'function' && tactil(),
    /**
     * Pide el permiso del sensor (iPhone y algunos navegadores). Nunca lanza. Solo un «no» claro de la persona ('denied') cuenta como
     * 'no'; si el navegador no decide ('prompt') o la petición falla, se escucha de todos modos: si el sensor habla, sirve, y si no,
     * se sigue girando con el dedo. Mientras no haya un «sí» claro se vuelve a pedir en el siguiente toque.
     */
    pedir() {
      if (typeof Evento !== 'function') return Promise.resolve('sin');
      if (permiso === 'si') return Promise.resolve('si');
      if (typeof Evento.requestPermission !== 'function') { permiso = 'si'; return Promise.resolve('si'); }
      let p;
      try { p = Evento.requestPermission(); } catch { return Promise.resolve('si'); }
      return Promise.resolve(p).then((r) => { if (r === 'granted') permiso = 'si'; return r === 'denied' ? 'no' : 'si'; }, () => 'si');
    },
    activar(v) { activo = !!v; oir(activo); },
    activo: () => activo,
    leer(dt) {
      if (!activo) return 0;
      // sin lecturas recientes (sensor apagado, pestaña que regresa) el volante vuelve solo al centro
      const meta = reloj() - tLectura < 600 ? objetivo : 0;
      valor = suavizarInclinacion(valor, meta, dt);
      if (!usado && Math.abs(valor) > 0.3) usado = true;
      return valor;
    },
    usado: () => usado,
    destruir() { activo = false; oir(false); },
  };
}
