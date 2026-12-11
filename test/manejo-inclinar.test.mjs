// Manejar moviendo el celular (js/manejo/inclinar.js) y las frases fijas para cotorrear sin chat: lógica pura, sin navegador.
import test from 'node:test';
import assert from 'node:assert/strict';
import { anguloDelJuego, inclinacionLateral, giroDeInclinacion, suavizarInclinacion, crearInclinar, INCLINACION_MAX, ZONA_MUERTA } from '../js/manejo/inclinar.js';
import { GESTOS, FRASES } from '../js/vistas/manejo-amigos.js';
import { limpiarApodo } from '../servidor/comun/apodo.js';

const cerca = (a, b, tol = 0.01) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

test('inclinar: el ángulo del juego suma 90° cuando va girado con CSS', () => {
  assert.equal(anguloDelJuego(0, false), 0);
  assert.equal(anguloDelJuego(0, true), 90, 'teléfono vertical con el juego girado = teléfono acostado');
  assert.equal(anguloDelJuego(90, false), 90);
  assert.equal(anguloDelJuego(270, true), 0);
  assert.equal(anguloDelJuego(-90, false), 270, 'iPhone antiguo dice −90');
  assert.equal(anguloDelJuego(undefined, false), 0);
});

test('inclinar: bajar el lado derecho gira a la derecha (negativo) y el izquierdo a la izquierda, en cada acomodo', () => {
  // vertical, acostado en la mesa: gamma positivo = baja el lado derecho
  cerca(inclinacionLateral(0, 20, 0), -20); cerca(inclinacionLateral(0, -20, 0), 20);
  // vertical y parado frente a la cara, derecho: no gira
  cerca(inclinacionLateral(90, 0, 0), 0); cerca(inclinacionLateral(60, 0, 0), 0);
  // acostado (la parte de arriba del teléfono a la izquierda): el lado derecho del juego es la parte de abajo del teléfono
  cerca(inclinacionLateral(20, 0, 90), -20, 0.01); cerca(inclinacionLateral(-20, 0, 90), 20);
  // acostado y levantado 45° como volante: derecho no gira; al girar el volante a la derecha, gira a la derecha
  cerca(inclinacionLateral(0, -45, 90), 0); cerca(inclinacionLateral(15, -45, 90), -15, 0.01);
  // acostado hacia el otro lado (la parte de arriba a la derecha)
  cerca(inclinacionLateral(-20, 0, 270), -20); cerca(inclinacionLateral(20, 0, 270), 20);
  // de cabeza
  cerca(inclinacionLateral(0, 20, 180), 20);
  // el juego girado con CSS en un teléfono vertical se lee igual que el teléfono acostado
  cerca(inclinacionLateral(15, -45, anguloDelJuego(0, true)), inclinacionLateral(15, -45, 90));
});

test('inclinar: sin lectura no hay giro, y nunca sale un número raro', () => {
  assert.equal(inclinacionLateral(null, 10, 0), null); assert.equal(inclinacionLateral(10, undefined, 0), null); assert.equal(inclinacionLateral(NaN, 0, 0), null);
  assert.equal(giroDeInclinacion(null), 0); assert.equal(giroDeInclinacion(NaN), 0);
  for (let b = -180; b <= 180; b += 15) for (let g = -90; g <= 90; g += 15) for (const t of [0, 90, 180, 270]) {
    const x = giroDeInclinacion(inclinacionLateral(b, g, t));
    assert.ok(Number.isFinite(x) && x >= -1 && x <= 1, `${b},${g},${t} → ${x}`);
  }
});

test('inclinar: zona muerta en el centro, volante completo a los 28° y nunca más de 1', () => {
  assert.equal(giroDeInclinacion(0), 0); assert.equal(giroDeInclinacion(ZONA_MUERTA), 0); assert.equal(giroDeInclinacion(-2), 0);
  assert.ok(giroDeInclinacion(10) > 0 && giroDeInclinacion(10) < 0.5);
  assert.equal(giroDeInclinacion(INCLINACION_MAX), 1); assert.equal(giroDeInclinacion(80), 1); assert.equal(giroDeInclinacion(-80), -1);
  assert.ok(giroDeInclinacion(-10) < 0, 'el signo se conserva');
  assert.ok(giroDeInclinacion(12) < giroDeInclinacion(20), 'entre más se inclina, más gira');
});

test('inclinar: el suavizado llega al objetivo sin pasarse y no avanza sin tiempo', () => {
  assert.equal(suavizarInclinacion(0.4, 1, 0), 0.4);
  let v = 0; for (let i = 0; i < 60; i++) { const s = suavizarInclinacion(v, 1, 1 / 60); assert.ok(s >= v && s <= 1); v = s; }
  assert.ok(v > 0.99, `en un segundo ya llegó (${v})`);
  assert.ok(suavizarInclinacion(0, 1, 0.07) > 0.6 && suavizarInclinacion(0, 1, 0.07) < 0.66);
  assert.equal(suavizarInclinacion(0.0004, 0, 1 / 60), 0, 'cerca de cero es cero');
});

// ------------------------------------------------------------------ el lector, con una ventana de mentira
function ventana({ evento = true, permiso, tactil = true, angulo = 0 } = {}) {
  const oyentes = new Set();
  let Ev;
  if (evento) { Ev = function DeviceOrientationEvent() {}; if (permiso) Ev.requestPermission = permiso; }
  const w = {
    DeviceOrientationEvent: Ev, t: 0, pedidos: 0,
    screen: { orientation: { angle: angulo } },
    matchMedia: () => ({ matches: tactil }),
    performance: { now: () => w.t },
    addEventListener: (n, f) => { if (n === 'deviceorientation') oyentes.add(f); },
    removeEventListener: (n, f) => { oyentes.delete(f); },
    sensor: (beta, gamma) => { for (const f of oyentes) f({ beta, gamma }); },
    oyentes,
  };
  return w;
}
const pasar = (inc, w, seg) => { let v = 0; for (let i = 0; i < seg * 60; i++) { w.t += 1000 / 60; v = inc.leer(1 / 60); } return v; };

test('inclinar: solo se ofrece en pantalla táctil con sensor; sin sensor se sigue con el dedo', async () => {
  assert.equal(crearInclinar({ win: ventana() }).disponible(), true);
  assert.equal(crearInclinar({ win: ventana({ tactil: false }) }).disponible(), false, 'en computadora no');
  const sin = crearInclinar({ win: ventana({ evento: false }) });
  assert.equal(sin.disponible(), false); assert.equal(await sin.pedir(), 'sin');
  sin.activar(true); assert.equal(sin.leer(1 / 60), 0);
});

test('inclinar: el permiso del iPhone (sí, no y cuando falla) nunca truena', async () => {
  let n = 0;
  const si = crearInclinar({ win: ventana({ permiso: () => { n++; return Promise.resolve('granted'); } }) });
  assert.equal(await si.pedir(), 'si'); assert.equal(await si.pedir(), 'si'); assert.equal(n, 1, 'ya con permiso no se vuelve a preguntar');
  assert.equal(await crearInclinar({ win: ventana({ permiso: () => Promise.resolve('denied') }) }).pedir(), 'no', 'solo un «no» claro apaga el sensor');
  // si el navegador no decide o la petición falla, se escucha de todos modos (y se vuelve a pedir en el siguiente toque)
  let m = 0;
  const duda = crearInclinar({ win: ventana({ permiso: () => { m++; return Promise.resolve('prompt'); } }) });
  assert.equal(await duda.pedir(), 'si'); assert.equal(await duda.pedir(), 'si'); assert.equal(m, 2);
  assert.equal(await crearInclinar({ win: ventana({ permiso: () => Promise.reject(new Error('sin toque')) }) }).pedir(), 'si');
  assert.equal(await crearInclinar({ win: ventana({ permiso: () => { throw new Error('x'); } }) }).pedir(), 'si');
  assert.equal(await crearInclinar({ win: ventana() }).pedir(), 'si', 'en los demás teléfonos no hace falta permiso');
});

test('inclinar: lee el sensor solo si está activado, gira hacia donde se inclina y vuelve al centro si el sensor calla', () => {
  const w = ventana(), inc = crearInclinar({ win: w });
  w.sensor(0, 25); assert.equal(pasar(inc, w, 0.5), 0, 'apagado no escucha ni gira'); assert.equal(w.oyentes.size, 0);
  inc.activar(true); assert.equal(w.oyentes.size, 1); assert.equal(inc.usado(), false);
  for (let i = 0; i < 30; i++) { w.sensor(0, 25); pasar(inc, w, 1 / 60); }
  const der = inc.leer(1 / 60);
  assert.ok(der < -0.8, `inclinado a la derecha gira a la derecha (${der})`); assert.equal(inc.usado(), true);
  for (let i = 0; i < 30; i++) { w.sensor(0, -25); pasar(inc, w, 1 / 60); }
  assert.ok(inc.leer(1 / 60) > 0.8, 'y a la izquierda');
  w.sensor(null, null); // lectura vacía: se ignora
  assert.ok(pasar(inc, w, 0.1) > 0.8);
  assert.ok(Math.abs(pasar(inc, w, 1.5)) < 0.01, 'sin lecturas el volante regresa solo al centro');
  inc.activar(false); assert.equal(w.oyentes.size, 0); assert.equal(inc.leer(1 / 60), 0);
  inc.activar(true); inc.destruir(); assert.equal(w.oyentes.size, 0);
});

test('inclinar: toma en cuenta la pantalla acostada y el juego girado con CSS', () => {
  const w = ventana({ angulo: 90 }), inc = crearInclinar({ win: w });
  inc.activar(true);
  for (let i = 0; i < 30; i++) { w.sensor(20, -45); pasar(inc, w, 1 / 60); }
  assert.ok(inc.leer(1 / 60) < -0.5, 'acostado: girar el volante a la derecha');
  let girada = true;
  const w2 = ventana({ angulo: 0 }), inc2 = crearInclinar({ win: w2, girada: () => girada });
  inc2.activar(true);
  for (let i = 0; i < 30; i++) { w2.sensor(20, -45); pasar(inc2, w2, 1 / 60); }
  cerca(inc2.leer(1 / 60), inc.leer(1 / 60), 0.02);
});

// ------------------------------------------------------------------ frases fijas: cotorreo sin chat
test('frases: son 8, con español e inglés, cortas, sin palabras feas y sin chocar con los saludos', () => {
  const claves = Object.keys(FRASES);
  assert.equal(claves.length, 8);
  for (const k of claves) {
    assert.match(k, /^[a-z]{3,10}$/); assert.ok(!GESTOS[k], `${k} no es también un saludo`);
    const t = FRASES[k]();
    assert.ok(typeof t === 'string' && t.length >= 4 && t.length <= 20, t);
    // el mismo filtro de los apodos (sin signos, que el filtro de apodos no admite)
    assert.ok(limpiarApodo(t.replace(/[¡!¿?’']/g, '')), `«${t}» pasa el filtro de palabras feas`);
  }
});
