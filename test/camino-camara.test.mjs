// El camino por México (mapa 3D): cámara (matemática y entrada con un canvas falso) y funciones puras del renderer.
// Lo que necesita WebGL de verdad se prueba en navegador (scripts/qa-camino.mjs), no aquí.
import test from 'node:test'; import assert from 'node:assert/strict';
import { m4 } from '../js/camino/mates.js';
import { caja, plano, transformar, validar, unir, cilindro } from '../js/camino/mallas.js';
import {
  crearCamara, resorteCritico, rubberband, fovParaAspecto, factorAspecto, posicionOjo, matrizVista, distanciaParaEncuadrar,
  proyectarConMatriz, DIST_MIN, DIST_MAX, PITCH_MIN, PITCH_MAX, FOV_BASE,
} from '../js/camino/camara.js';
import { empaquetarMalla, partirMalla, matrizNormal, mallaSombra, crearRenderer, BYTES_VERTICE } from '../js/camino/render.js';

const RAD = Math.PI / 180;
const cerca = (a, b, tol = 1e-6, msg = '') => assert.ok(Math.abs(a - b) <= tol, `${msg} ${a} ≠ ${b} (tol ${tol})`);
const MUNDO = { ancho: 160, fondo: 102.4 };
const ESQUINAS = [[-80, 0, -51.2], [80, 0, -51.2], [80, 0, 51.2], [-80, 0, 51.2]];

/** Un canvas falso con lo mínimo que usa la cámara: addEventListener, captura de puntero y style. */
function canvasFalso() {
  const lista = new Map();
  return {
    style: {},
    addEventListener(t, f) { if (!lista.has(t)) lista.set(t, []); lista.get(t).push(f); },
    removeEventListener(t, f) { const l = lista.get(t); if (l) { const i = l.indexOf(f); if (i >= 0) l.splice(i, 1); } },
    setPointerCapture() {}, releasePointerCapture() {},
    disparar(t, ev) { for (const f of [...(lista.get(t) || [])]) f(ev); },
    total() { let n = 0; for (const l of lista.values()) n += l.length; return n; },
  };
}
const puntero = (tipo, id, x, y, ts, extra = {}) => ({ type: tipo, pointerId: id, clientX: x, clientY: y, timeStamp: ts, pointerType: 'touch', button: 0, ...extra });
/** Proyecta con la cámara y devuelve coordenadas normalizadas (−1..1, y hacia arriba) para comparar con el borde de la pantalla. */
function ndc(cam, p, aspecto, alto = 1000) {
  const q = cam.proyectar(p[0], p[1], p[2], alto * aspecto, alto);
  return { x: (q.x / (alto * aspecto)) * 2 - 1, y: 1 - (q.y / alto) * 2, visible: q.visible };
}
const avanzar = (cam, aspecto, seg, dt = 1 / 60) => { for (let t = 0; t < seg; t += dt) { cam.actualizar(dt); cam.matrices(aspecto); } };

// ------------------------------------------------------------------ resorte y suavizado
test('resorteCritico: llega al destino sin pasarse nunca (desde el reposo) y sin importar el tamaño del paso', () => {
  const e = { x: 0, v: 0 }; let ant = 0;
  for (let i = 0; i < 300; i++) {
    resorteCritico(e, 10, 0.3, 1 / 60);
    assert.ok(e.x >= ant - 1e-12 && e.x <= 10 + 1e-9, `rebote en el paso ${i}: ${e.x}`);
    ant = e.x;
  }
  cerca(e.x, 10, 1e-4);
  // Un solo paso grande da lo mismo que muchos pequeños: la solución es exacta, no depende de la tasa de cuadros.
  const a = { x: 2, v: 0 }, b = { x: 2, v: 0 };
  resorteCritico(a, -5, 0.4, 0.5);
  for (let i = 0; i < 50; i++) resorteCritico(b, -5, 0.4, 0.01);
  cerca(a.x, b.x, 1e-9); cerca(a.v, b.v, 1e-9);
});
test('resorteCritico: respuesta 0 salta, dt 0 no mueve y valores raros no dan NaN', () => {
  const e = { x: 3, v: 1 };
  assert.equal(resorteCritico(e, 9, 0, 0.016), 9); assert.equal(e.v, 0);
  const f = { x: 3, v: 1 };
  assert.equal(resorteCritico(f, 9, 0.3, 0), 3);
  assert.equal(resorteCritico(f, 9, 0.3, NaN), 3);
  const g = { x: 1, v: 0 };
  resorteCritico(g, 5, 0.3, 1e9);
  assert.ok(Number.isFinite(g.x) && Number.isFinite(g.v)); cerca(g.x, 5, 1e-9);
});
test('rubberband: crece despacio, es impar y nunca pasa de su tope', () => {
  assert.equal(rubberband(0, 0.3), 0);
  cerca(rubberband(-0.2, 0.3), -rubberband(0.2, 0.3), 1e-12);
  let ant = 0;
  for (const x of [0.01, 0.05, 0.1, 0.3, 1, 10, 1e6]) { const r = rubberband(x, 0.3); assert.ok(r > ant && r < 0.3, `${x} → ${r}`); ant = r; }
  assert.ok(rubberband(0.05, 0.3) < 0.05, 'ya resiste desde el principio');
});

// ------------------------------------------------------------------ vista, proyección y campo de visión
test('fovParaAspecto: 40° en horizontal, se abre en vertical con tope de 62°', () => {
  cerca(fovParaAspecto(1.6), FOV_BASE, 1e-12); cerca(fovParaAspecto(1), FOV_BASE, 1e-12);
  const v = fovParaAspecto(0.46);
  assert.ok(v > FOV_BASE && v <= 62 * RAD + 1e-9, `${v / RAD}°`);
  assert.ok(fovParaAspecto(0.2) <= 62 * RAD + 1e-9);
  assert.ok(Number.isFinite(fovParaAspecto(NaN)) && Number.isFinite(fovParaAspecto(-3)));
  assert.equal(factorAspecto(1.6), 1); assert.ok(factorAspecto(0.46) > 1.4);
});
test('matrizVista equivale a m4.mirarA(ojo, objetivo) para cualquier rumbo y elevación', () => {
  for (const [yaw, pitch, d] of [[0, 52 * RAD, 14], [1.2, 30 * RAD, 6], [-2.5, 70 * RAD, 90], [3.5, 18 * RAD, 4]]) {
    const o = [10, 0.6, -20], ojo = posicionOjo(o[0], o[1], o[2], yaw, pitch, d);
    const a = matrizVista(o[0], o[1], o[2], yaw, pitch, d), b = m4.mirarA(ojo, o);
    for (let i = 0; i < 16; i++) cerca(a[i], b[i], 1e-5, `[${i}] yaw ${yaw}`);
  }
});
test('el objetivo se proyecta al centro de la pantalla en todos los rumbos y elevaciones', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  cam.seguir(37, -12, 0);
  let ts = 0;
  // Gira e inclina de verdad con un arrastre (como lo haría un dedo) y comprueba que el objetivo sigue en el centro.
  const arrastrar = (dx, dy) => {
    canvas.disparar('pointerdown', puntero('pointerdown', 1, 300, 300, ts)); ts += 10;
    canvas.disparar('pointermove', puntero('pointermove', 1, 300 + dx, 300 + dy, ts)); ts += 10;
    canvas.disparar('pointerup', puntero('pointerup', 1, 300 + dx, 300 + dy, ts)); ts += 600;
  };
  const vistos = new Set();
  for (const [dx, dy] of [[0, 0], [-170, 30], [430, -60], [-900, 50], [700, 20]]) {
    arrastrar(dx, dy);
    cam.actualizar(0.016);
    const est = cam.estado();
    vistos.add(est.yaw.toFixed(2));
    for (const asp of [0.46, 1, 1.6]) {
      cam.matrices(asp);
      const q = cam.proyectar(est.objetivo[0], est.objetivo[1], est.objetivo[2], 800 * asp, 800);
      cerca(q.x, 400 * asp, 1e-3); cerca(q.y, 400, 1e-3); assert.ok(q.visible);
    }
  }
  assert.ok(vistos.size >= 4, 'la prueba pasó por rumbos distintos de verdad');
});
test('proyectar: ida y vuelta (el rayo del píxel pasa por el punto original) y detrás de la cámara no es visible', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  cam.seguir(10, 5, 0); cam.actualizar(0.016);
  const asp = 0.8, W = 600, H = 600 / asp, r = cam.matrices(asp);
  const vp = m4.multiplicar(r.proyeccion, r.vista), inv = m4.invertir(vp);
  for (const p of [[10, 0, 5], [12, 1.1, 3], [8, 0.2, 9], [14, 3, 7]]) {
    const q = cam.proyectar(p[0], p[1], p[2], W, H);
    assert.ok(q.visible, `visible ${p}`);
    const nx = (q.x / W) * 2 - 1, ny = 1 - (q.y / H) * 2;
    const a = m4.transformarPunto(inv, [nx, ny, -1]), b = m4.transformarPunto(inv, [nx, ny, 1]);
    // distancia del punto a la recta a-b
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), u = d.map((x) => x / l);
    const w = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = w[0] * u[0] + w[1] * u[1] + w[2] * u[2];
    const dist = Math.hypot(w[0] - t * u[0], w[1] - t * u[1], w[2] - t * u[2]);
    assert.ok(dist < 2e-3, `el rayo pasa a ${dist} del punto ${p}`);
  }
  const ojo = r.ojo, est = cam.estado();
  const detras = [2 * ojo[0] - est.objetivo[0], 2 * ojo[1] - est.objetivo[1], 2 * ojo[2] - est.objetivo[2]]; // al otro lado del ojo
  assert.equal(cam.proyectar(detras[0], detras[1], detras[2], W, H).visible, false);
  const lejos = cam.proyectar(10 + 5000, 0, 5, W, H);
  assert.equal(lejos.visible, false);
});
test('proyectar con otro aspecto no ensucia lo que matrices() ya devolvió, y reutiliza el objeto de salida', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  const r = cam.matrices(1.6), copia = [...r.proyeccion];
  const salida = {};
  const q1 = cam.proyectar(0, 0, 0, 300, 600, salida);
  assert.equal(q1, salida);
  for (let i = 0; i < 16; i++) assert.equal(r.proyeccion[i], copia[i]);
  assert.equal(cam.matrices(1.6), r, 'matrices() reutiliza el mismo objeto (sin reservar por cuadro)');
});
test('proyectarConMatriz: sin w válido queda fuera de pantalla', () => {
  const vp = m4.identidad(); vp[15] = 0; // w = 0
  const q = proyectarConMatriz(vp, 1, 2, 3, 100, 100);
  assert.equal(q.visible, false);
});

// ------------------------------------------------------------------ modos y encuadre
test('modo mapa: los cuatro rincones del mundo caben en pantalla con aspecto 0,46, 1,0 y 1,6 (y se aprovecha el espacio)', () => {
  for (const asp of [0.3, 0.46, 0.6, 1, 1.6, 2.4]) {
    const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
    cam.fijarModo('mapa'); cam.matrices(asp); cam.actualizar(0.016); cam.matrices(asp);
    let maxX = 0, maxY = 0;
    for (const e of [...ESQUINAS, [-80, 3.4, -51.2], [80, 3.4, 51.2]]) {
      const n = ndc(cam, e, asp);
      assert.ok(n.visible, `visible a ${asp}`);
      assert.ok(Math.abs(n.x) <= 1 && Math.abs(n.y) <= 1, `esquina ${e} fuera con aspecto ${asp}: ${n.x.toFixed(3)}, ${n.y.toFixed(3)}`);
      maxX = Math.max(maxX, Math.abs(n.x)); maxY = Math.max(maxY, Math.abs(n.y));
    }
    assert.ok(Math.max(maxX, maxY) > 0.85, `con aspecto ${asp} queda demasiado lejos (${Math.max(maxX, maxY).toFixed(2)})`);
    assert.equal(cam.modo, 'mapa'); cerca(cam.yaw(), 0, 1e-9); // norte arriba
  }
});
test('modo mapa sin «reducir»: llega suave al encuadre (sin rebotes) y también encuadra los cuatro rincones', () => {
  for (const asp of [0.46, 1.6]) {
    const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: false });
    cam.matrices(asp); cam.actualizar(0.016);
    const d0 = cam.estado().dist;
    cam.fijarModo('mapa');
    let ant = d0;
    for (let i = 0; i < 400; i++) {
      cam.actualizar(1 / 60); cam.matrices(asp);
      const d = cam.estado().dist;
      assert.ok(d >= ant - 1e-9, 'la distancia crece sin rebotar'); ant = d;
    }
    const est = cam.estado();
    assert.ok(est.dist > 100 && est.dist < 400, `distancia ${est.dist}`);
    cerca(est.dist, est.metas.dist, est.metas.dist * 1e-3);
    for (const e of ESQUINAS) { const n = ndc(cam, e, asp); assert.ok(Math.abs(n.x) <= 1 && Math.abs(n.y) <= 1, `esquina ${e} aspecto ${asp}: ${n.x}, ${n.y}`); }
  }
});
test('modo mapa: al girar con los dedos sigue encuadrando; al volver a «seguir» se restaura la vista de antes', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  cam.seguir(5, 5, 0); cam.fijarModo('seguir'); cam.actualizar(0.016);
  const antes = cam.estado();
  cam.fijarModo('mapa'); cam.actualizar(0.016);
  assert.equal(cam.modo, 'mapa'); assert.ok(cam.estado().dist > 100);
  cam.fijarModo('seguir'); cam.actualizar(0.016);
  const despues = cam.estado();
  assert.equal(cam.modo, 'seguir');
  cerca(despues.dist, antes.dist, 1e-6); cerca(despues.pitch, antes.pitch, 1e-9); cerca(despues.yaw, antes.yaw, 1e-9);
  cerca(despues.objetivo[0], 5, 1e-9); cerca(despues.objetivo[2], 5, 1e-9);
});
test('modo parada: el lugar queda al centro y todo el círculo de su radio cabe en pantalla', () => {
  for (const asp of [0.46, 1.6]) for (const radio of [2, 6, 15]) {
    const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
    cam.fijarModo('parada', [-30, 12], radio); cam.matrices(asp); cam.actualizar(0.016); cam.matrices(asp);
    const c = ndc(cam, [-30, 0.6, 12], asp);
    cerca(c.x, 0, 1e-6); cerca(c.y, 0, 1e-6);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, n = ndc(cam, [-30 + Math.cos(a) * radio, 0, 12 + Math.sin(a) * radio], asp);
      assert.ok(Math.abs(n.x) <= 1 && Math.abs(n.y) <= 1, `punto del círculo fuera (r=${radio}, asp=${asp}): ${n.x.toFixed(2)}, ${n.y.toFixed(2)}`);
    }
    const d = cam.estado().dist; assert.ok(d >= DIST_MIN && d <= DIST_MAX);
  }
  // un radio absurdo o un objetivo raro no rompen nada
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  cam.fijarModo('parada', [NaN, 3], -5); cam.actualizar(0.016);
  const r = cam.matrices(1); assert.ok([...r.vista, ...r.proyeccion].every(Number.isFinite));
  cam.fijarModo('nada'); assert.equal(cam.modo, 'seguir');
});
test('distanciaParaEncuadrar: a menor radio, menor distancia; y nunca baja del mínimo', () => {
  const pts = (r) => Float64Array.from([-r, 0, 0, r, 0, 0, 0, 0, -r, 0, 0, r]);
  const d1 = distanciaParaEncuadrar(pts(2), 4, 0, 0.6, 0, 0, 50 * RAD, 1.6), d2 = distanciaParaEncuadrar(pts(8), 4, 0, 0.6, 0, 0, 50 * RAD, 1.6);
  assert.ok(d1 < d2 && d1 >= DIST_MIN);
  assert.equal(distanciaParaEncuadrar(pts(0.01), 4, 0, 0.6, 0, 0, 50 * RAD, 1.6), DIST_MIN);
});

// ------------------------------------------------------------------ seguir, reducir y suavizado
test('con «reducir» la cámara salta a su destino; sin él se acerca suave y sin pasarse', () => {
  const r = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  r.seguir(50, 20, 0); r.actualizar(0.016);
  const e = r.estado(); assert.deepEqual(e.objetivo.map((x) => +x.toFixed(9)), [50, 0.6, 20]);
  const s = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: false });
  s.seguir(50, 20, 0); s.actualizar(1 / 60);
  assert.ok(s.estado().objetivo[0] > 0 && s.estado().objetivo[0] < 50, 'todavía en camino');
  let ant = s.estado().objetivo[0];
  for (let i = 0; i < 240; i++) { s.actualizar(1 / 60); const x = s.estado().objetivo[0]; assert.ok(x >= ant - 1e-12 && x <= 50 + 1e-9, `rebote ${x}`); ant = x; }
  cerca(s.estado().objetivo[0], 50, 1e-2);
  // reducirMovimiento() en vivo
  s.seguir(-30, 8, 0); s.reducirMovimiento(true); s.actualizar(0.016);
  cerca(s.estado().objetivo[0], -30, 1e-9);
});
test('el monito caminando: la cámara se adelanta un poco y, al parar, queda justo sobre él', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: false });
  let x = 0;
  for (let i = 0; i < 180; i++) { x += 0.13; cam.seguir(x, 0, Math.PI / 2); cam.actualizar(1 / 60); assert.ok(Number.isFinite(cam.estado().objetivo[0])); }
  assert.ok(cam.estado().objetivo[0] > x - 1.5, 'va pegada al monito');
  for (let i = 0; i < 240; i++) { cam.seguir(x, 0, Math.PI / 2); cam.actualizar(1 / 60); }
  cerca(cam.estado().objetivo[0], x, 5e-3); cerca(cam.estado().objetivo[2], 0, 5e-3);
});
test('entradas raras no producen NaN en ninguna matriz', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: { ancho: NaN, fondo: -3 }, reducir: false });
  cam.seguir(NaN, Infinity, undefined, NaN); cam.actualizar(NaN); cam.actualizar(-5); cam.actualizar(1e9);
  for (const asp of [NaN, 0, -2, Infinity, 1e-9, 0.46]) {
    const r = cam.matrices(asp);
    assert.ok([...r.vista, ...r.proyeccion, ...r.ojo, r.foco].every(Number.isFinite), `aspecto ${asp}`);
  }
  const q = cam.proyectar(NaN, 1, 2, 0, NaN);
  assert.ok(Number.isFinite(q.x) && Number.isFinite(q.y));
  assert.ok(Number.isFinite(cam.yaw()));
});
test('near/far escalan con la distancia: el mundo entero cabe dentro del plano lejano en modo mapa', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  cam.fijarModo('mapa'); cam.actualizar(0.016);
  const r = cam.matrices(0.46);
  for (const e of ESQUINAS) { const d = Math.hypot(e[0] - r.ojo[0], e[1] - r.ojo[1], e[2] - r.ojo[2]); assert.ok(d < r.lejos && d > r.cerca, `${d} fuera de [${r.cerca}, ${r.lejos}]`); }
  cam.fijarModo('seguir'); cam.fijarModo('seguir'); cam.actualizar(0.016);
  const s = cam.matrices(1.6); assert.ok(s.cerca < 2 && s.lejos > 150 && s.lejos / s.cerca < 2000);
});

// ------------------------------------------------------------------ entrada con pointer events
test('el canvas queda con touch-action:none y todos los escuchas se quitan al destruir', () => {
  const canvas = canvasFalso(), teclas = canvasFalso();
  const cam = crearCamara({ canvas, mundo: MUNDO, reducir: true, teclas });
  assert.equal(canvas.style.touchAction, 'none');
  assert.ok(canvas.total() >= 5 && teclas.total() >= 2);
  cam.destruir();
  assert.equal(canvas.total(), 0); assert.equal(teclas.total(), 0);
  cam.destruir(); // idempotente
});
test('arrastrar con un dedo gira (yaw) e inclina (pitch) 1:1; un toque corto no mueve nada', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  const y0 = cam.estado().yaw, p0 = cam.estado().pitch, avisos = [];
  cam.alCambiarEntrada((e) => avisos.push(e.tipo));
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 0));
  canvas.disparar('pointermove', puntero('pointermove', 1, 103, 101, 10)); // dentro del umbral: sigue siendo un toque
  cerca(cam.estado().yaw, y0, 1e-12);
  canvas.disparar('pointermove', puntero('pointermove', 1, 200, 100, 60));
  const girado = cam.estado().yaw - y0;
  assert.ok(girado < 0, 'el dedo a la derecha gira la vista hacia la izquierda (agarra el mundo)');
  cerca(girado, -(200 - 100) * 0.0058, 1e-9);
  canvas.disparar('pointermove', puntero('pointermove', 1, 200, 140, 90));
  cerca(cam.estado().pitch - p0, 40 * 0.0045, 1e-9);
  canvas.disparar('pointerup', puntero('pointerup', 1, 200, 140, 400));
  assert.ok(avisos.includes('giro') && avisos.includes('fin'));
  // un toque que no pasa el umbral deja todo igual
  const e = cam.estado();
  canvas.disparar('pointerdown', puntero('pointerdown', 2, 50, 50, 1000));
  canvas.disparar('pointerup', puntero('pointerup', 2, 50, 50, 1050));
  cerca(cam.estado().yaw, e.yaw, 1e-12); cerca(cam.estado().pitch, e.pitch, 1e-12);
});
test('el pitch se queda entre 18° y 72° por mucho que se arrastre (con «reducir» tope duro)', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  let ts = 0;
  const arrastrar = (dy) => {
    canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 500, ts)); ts += 10;
    for (let k = 1; k <= 20; k++) { canvas.disparar('pointermove', puntero('pointermove', 1, 100, 500 + (dy * k) / 20, ts)); ts += 10; assert.ok(cam.estado().pitch >= PITCH_MIN - 1e-9 && cam.estado().pitch <= PITCH_MAX + 1e-9); }
    canvas.disparar('pointerup', puntero('pointerup', 1, 100, 500 + dy, ts)); ts += 500;
  };
  arrastrar(5000); cerca(cam.estado().pitch, PITCH_MAX, 1e-9);
  arrastrar(-9000); cerca(cam.estado().pitch, PITCH_MIN, 1e-9);
});
test('sin «reducir» el pitch cede un poco más allá del límite mientras el dedo empuja y vuelve solo al soltar', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: false });
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 0));
  for (let k = 1; k <= 30; k++) canvas.disparar('pointermove', puntero('pointermove', 1, 100, 100 + 40 * k, k * 10));
  const durante = cam.estado().pitch;
  assert.ok(durante > PITCH_MAX && durante < PITCH_MAX + 8 * RAD, `${durante / RAD}°`);
  canvas.disparar('pointerup', puntero('pointerup', 1, 100, 1300, 2000));
  avanzar(cam, 1.6, 3);
  cerca(cam.estado().pitch, PITCH_MAX, 1e-3);
});
test('el yaw que deja un arrastre rápido sigue girando un poco y se apaga; con «reducir» no queda inercia', () => {
  for (const reducir of [false, true]) {
    const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir });
    canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 0));
    for (let k = 1; k <= 10; k++) canvas.disparar('pointermove', puntero('pointermove', 1, 100 + 30 * k, 100, k * 16));
    canvas.disparar('pointerup', puntero('pointerup', 1, 400, 100, 170));
    const y1 = cam.estado().yaw;
    for (let i = 0; i < 60; i++) cam.actualizar(1 / 60);
    const y2 = cam.estado().yaw;
    if (reducir) cerca(y2, y1, 1e-12); else { assert.ok(y2 < y1 - 0.05, 'sigue girando'); const y3 = (() => { for (let i = 0; i < 300; i++) cam.actualizar(1 / 60); return cam.estado().yaw; })(); const y4 = (() => { for (let i = 0; i < 60; i++) cam.actualizar(1 / 60); return cam.estado().yaw; })(); cerca(y3, y4, 1e-6); }
  }
});
test('dos dedos hacen zoom pegado a los dedos y la distancia nominal se queda entre 4 y 130', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: false });
  cam.matrices(1.6);
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 0));
  canvas.disparar('pointerdown', puntero('pointerdown', 2, 200, 100, 5));
  canvas.disparar('pointermove', puntero('pointermove', 2, 300, 100, 20)); // separó el doble: la mitad de distancia
  cerca(cam.estado().zoom, 7, 1e-9); cerca(cam.estado().dist, 7, 1e-9);
  canvas.disparar('pointermove', puntero('pointermove', 2, 900, 100, 40));
  cerca(cam.estado().zoom, DIST_MIN, 1e-9);
  canvas.disparar('pointermove', puntero('pointermove', 2, 110, 100, 60)); // los acerca mucho: se aleja
  canvas.disparar('pointermove', puntero('pointermove', 1, 100, 100, 61));
  assert.ok(cam.estado().zoom > 100 && cam.estado().zoom <= DIST_MAX + 1e-9);
  canvas.disparar('pointerup', puntero('pointerup', 2, 110, 100, 100));
  // el dedo que queda sigue como arrastre sin saltos
  const y0 = cam.estado().yaw;
  canvas.disparar('pointermove', puntero('pointermove', 1, 100, 100, 120)); cerca(cam.estado().yaw, y0, 1e-12);
  canvas.disparar('pointerup', puntero('pointerup', 1, 100, 100, 200));
});
test('la rueda hace zoom sin desplazar la página y respeta 4–130 (acercar baja, alejar sube)', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  let prevenidos = 0;
  const rueda = (dy, extra = {}) => canvas.disparar('wheel', { deltaY: dy, deltaMode: 0, preventDefault() { prevenidos++; }, ...extra });
  const z0 = cam.estado().zoom;
  rueda(-100); assert.ok(cam.estado().zoom < z0);
  rueda(100); cerca(cam.estado().zoom, z0, 1e-9);
  for (let i = 0; i < 80; i++) rueda(-120); cerca(cam.estado().zoom, DIST_MIN, 1e-9); cerca(cam.estado().dist, DIST_MIN, 1e-9);
  for (let i = 0; i < 200; i++) rueda(120); cerca(cam.estado().zoom, DIST_MAX, 1e-9);
  rueda(NaN); rueda(0);
  assert.ok(prevenidos >= 280, 'cada rueda llama a preventDefault');
  assert.ok(Number.isFinite(cam.estado().zoom));
  // en modo mapa el zoom es un factor acotado, no una distancia absoluta
  cam.fijarModo('mapa'); cam.actualizar(0.016);
  const d0 = cam.estado().dist;
  for (let i = 0; i < 100; i++) rueda(-120); cam.actualizar(0.016);
  cerca(cam.estado().dist, d0 * 0.4, d0 * 1e-6);
  for (let i = 0; i < 200; i++) rueda(120); cam.actualizar(0.016);
  cerca(cam.estado().dist, d0 * 1.3, d0 * 1e-6);
});
test('doble toque vuelve a «seguir» con la vista inicial; dos toques lejos o lentos no cuentan', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  const avisos = []; cam.alCambiarEntrada((e) => avisos.push(e.tipo));
  const toque = (t, x = 100, y = 100) => { canvas.disparar('pointerdown', puntero('pointerdown', 7, x, y, t)); canvas.disparar('pointerup', puntero('pointerup', 7, x, y, t + 40)); };
  cam.fijarModo('mapa'); cam.actualizar(0.016);
  toque(0); toque(600); assert.equal(cam.modo, 'mapa', 'muy separados en el tiempo');
  toque(1000); toque(1150, 400, 400); assert.equal(cam.modo, 'mapa', 'muy separados en el espacio');
  toque(2000); toque(2150, 105, 102);
  assert.equal(cam.modo, 'seguir'); assert.ok(avisos.includes('reencuadre'));
  cerca(cam.estado().zoom, 14, 1e-9);
  // ya en «seguir», el doble toque reencuadra (quita giro, inclinación y zoom del usuario)
  canvas.disparar('wheel', { deltaY: -500, deltaMode: 0, preventDefault() {} });
  assert.ok(cam.estado().zoom < 14);
  toque(5000); toque(5120);
  cerca(cam.estado().zoom, 14, 1e-9); cerca(cam.estado().yaw, 0, 1e-9);
});
test('Q/E giran, +/− hacen zoom, y no se oyen mientras se escribe en un campo ni con Ctrl', () => {
  const canvas = canvasFalso(), teclas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true, teclas });
  const tecla = (tipo, key, extra = {}) => teclas.disparar(tipo, { key, target: { tagName: 'DIV' }, ...extra });
  const y0 = cam.yaw();
  tecla('keydown', 'q'); cam.actualizar(0.05); tecla('keyup', 'q');
  assert.ok(cam.yaw() < y0 - 0.1, 'Q gira la vista a la izquierda');
  cam.actualizar(0.05); // dentro del mínimo de ~110 ms de un toque cortísimo: sigue girando un poco
  const y1 = cam.yaw();
  for (let i = 0; i < 10; i++) cam.actualizar(0.05); cerca(cam.yaw(), y1 - 0, 0.2);
  const yaFijo = cam.yaw(); cam.actualizar(0.05); cerca(cam.yaw(), yaFijo, 1e-12);
  tecla('keydown', 'E'); cam.actualizar(0.1); tecla('keyup', 'E'); assert.ok(cam.yaw() > yaFijo, 'E gira a la derecha');
  const z0 = cam.estado().zoom;
  tecla('keydown', '+'); cam.actualizar(0.1); tecla('keyup', '+'); assert.ok(cam.estado().zoom < z0, '+ acerca');
  const z1 = cam.estado().zoom;
  tecla('keydown', '-'); cam.actualizar(0.1); tecla('keyup', '-'); tecla('keydown', '_'); cam.actualizar(0.1); tecla('keyup', '_'); assert.ok(cam.estado().zoom > z1, '− aleja');
  // ignoradas
  cam.actualizar(0.2); // deja correr lo que quedaba del mínimo del toque anterior
  const e = cam.estado();
  teclas.disparar('keydown', { key: 'q', target: { tagName: 'INPUT' } }); cam.actualizar(0.1);
  teclas.disparar('keydown', { key: 'e', target: { tagName: 'DIV', isContentEditable: true } }); cam.actualizar(0.1);
  tecla('keydown', 'q', { ctrlKey: true }); cam.actualizar(0.1);
  tecla('keydown', 'x'); cam.actualizar(0.1);
  cerca(cam.estado().yaw, e.yaw, 1e-12); cerca(cam.estado().zoom, e.zoom, 1e-12);
  // blur suelta las teclas
  tecla('keydown', 'q'); teclas.disparar('blur', {}); tecla('keyup', 'x');
  const yb = cam.yaw(); for (let i = 0; i < 5; i++) cam.actualizar(0.05); assert.ok(Math.abs(cam.yaw() - yb) < 0.5);
});
test('yaw(): con ese rumbo, «arriba» del joystick lleva hacia donde mira la cámara (norte con yaw 0, este con yaw 90°)', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  const mundoDe = (ix, iy) => { const y = cam.yaw(); return [ix * Math.cos(y) + iy * Math.sin(y), ix * Math.sin(y) - iy * Math.cos(y)]; };
  cerca(mundoDe(0, 1)[1], -1, 1e-9); // norte = −z
  // la vista realmente mira donde dice: el punto 5 unidades «adelante» queda ARRIBA del centro de la pantalla
  cam.seguir(0, 0, 0); cam.actualizar(0.016); cam.matrices(1);
  const f = mundoDe(0, 1), arriba = ndc(cam, [f[0] * 5, 0.6, f[1] * 5], 1), derecha = (() => { const r = mundoDe(1, 0); return ndc(cam, [r[0] * 5, 0.6, r[1] * 5], 1); })();
  assert.ok(arriba.y > 0.05 && Math.abs(arriba.x) < 1e-6, `adelante debe verse arriba: ${arriba.x}, ${arriba.y}`);
  assert.ok(derecha.x > 0.05 && Math.abs(derecha.y) < 1e-6, `derecha debe verse a la derecha: ${derecha.x}, ${derecha.y}`);
  // girada 90° (el dedo arrastra a la izquierda ⇒ yaw sube): el rumbo apunta al este y la pantalla sigue de acuerdo
  const canvas = canvasFalso(), c2 = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 500, 100, 0));
  canvas.disparar('pointermove', puntero('pointermove', 1, 500 - Math.round((90 * RAD) / 0.0058), 100, 30));
  canvas.disparar('pointerup', puntero('pointerup', 1, 0, 100, 1000));
  c2.seguir(0, 0, 0); c2.actualizar(0.016); c2.matrices(1);
  const y = c2.yaw(), fx = Math.sin(y), fz = -Math.cos(y);
  assert.ok(fx > 0.99, `con yaw ≈ 90° mira al este (x+): ${fx}`);
  const n = ndc(c2, [fx * 5, 0.6, fz * 5], 1); assert.ok(n.y > 0.05 && Math.abs(n.x) < 1e-6);
});

// ------------------------------------------------------------------ renderer: funciones puras
test('empaquetarMalla: 20 bytes por vértice con posición exacta y normal y color casi exactos', () => {
  const m = caja(2, 3, 4, [0.2, 0.5, 0.9]), e = empaquetarMalla(m);
  assert.equal(e.n, m.pos.length / 3); assert.equal(e.buf.byteLength, e.n * BYTES_VERTICE); assert.equal(BYTES_VERTICE, 20);
  const f = new Float32Array(e.buf), b = new Int8Array(e.buf), u = new Uint8Array(e.buf);
  for (let i = 0; i < e.n; i++) {
    for (let k = 0; k < 3; k++) {
      assert.equal(f[5 * i + k], m.pos[3 * i + k]);
      cerca(b[20 * i + 12 + k] / 127, m.nor[3 * i + k], 1 / 127 + 1e-9);
      cerca(u[20 * i + 16 + k] / 255, m.col[3 * i + k], 1 / 255 + 1e-9);
    }
    assert.equal(b[20 * i + 15], 0); assert.equal(u[20 * i + 19], 0); // relleno
  }
  assert.equal(e.idx, m.idx);
});
test('empaquetarMalla: rechaza mallas rotas y completa lo que falta', () => {
  const m = caja(1, 1, 1, '#ff0000');
  assert.equal(empaquetarMalla(null), null); assert.equal(empaquetarMalla({}), null);
  assert.equal(empaquetarMalla({ ...m, idx: Uint16Array.of(0, 1, 99) }), null, 'índice fuera de rango');
  assert.equal(empaquetarMalla({ ...m, idx: Uint16Array.of(0, 1) }), null, 'índices que no son múltiplo de 3');
  const conNaN = { ...m, pos: Float32Array.from(m.pos) }; conNaN.pos[4] = NaN;
  assert.equal(empaquetarMalla(conNaN), null);
  const sinNyC = empaquetarMalla({ pos: m.pos, idx: m.idx });
  const b = new Int8Array(sinNyC.buf), u = new Uint8Array(sinNyC.buf);
  assert.equal(b[13], 127); assert.ok(u[16] > 0);
  const lista = empaquetarMalla({ ...m, idx: Array.from(m.idx) }); assert.ok(lista.idx instanceof Uint16Array);
  const vacia = empaquetarMalla({ pos: new Float32Array(0), nor: new Float32Array(0), col: new Float32Array(0), idx: new Uint16Array(0) });
  assert.equal(vacia.n, 0);
});
test('partirMalla: una malla grande se parte sin perder ni cambiar ningún triángulo', () => {
  const n = 150000, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3).fill(0.5), col = new Float32Array(n * 3).fill(0.25), idx = new Uint32Array((n - 2) * 3);
  for (let i = 0; i < n; i++) { pos[3 * i] = i; pos[3 * i + 1] = i % 7; pos[3 * i + 2] = -i; }
  for (let t = 0; t < n - 2; t++) { idx[3 * t] = t; idx[3 * t + 1] = t + 1; idx[3 * t + 2] = t + 2; }
  const grande = { pos, nor, col, idx };
  assert.deepEqual(partirMalla({ pos: pos.subarray(0, 300), nor, col, idx: Uint16Array.of(0, 1, 2) }).length, 1);
  const partes = partirMalla(grande);
  assert.ok(partes.length >= 3);
  let t0 = 0;
  for (const p of partes) {
    assert.ok(p.pos.length / 3 <= 65535, 'cada parte cabe en 16 bits'); assert.ok(p.idx instanceof Uint16Array);
    for (let t = 0; t < p.idx.length; t += 3, t0++) for (let k = 0; k < 3; k++) {
      const v = p.idx[t + k], o = idx[3 * t0 + k];
      assert.ok(v < p.pos.length / 3);
      assert.equal(p.pos[3 * v], pos[3 * o]); assert.equal(p.pos[3 * v + 2], pos[3 * o + 2]); assert.equal(p.nor[3 * v], 0.5); assert.equal(p.col[3 * v], 0.25);
    }
  }
  assert.equal(t0, n - 2);
});
test('matrizNormal coincide con las normales que calcula mallas.transformar, también con escalas no uniformes', () => {
  const mat = m4.componer({ t: [3, -2, 5], ry: 0.7, rx: -0.4, rz: 0.3, e: [2, 0.5, 3] });
  const m = unir([caja(1, 2, 3, '#aaaaaa'), cilindro(0.5, 1, 2, 9, '#bbbbbb')]), t = transformar(m, mat), N = matrizNormal(mat);
  assert.equal(N.length, 9);
  for (let v = 0; v < m.pos.length / 3; v++) {
    const n = [m.nor[3 * v], m.nor[3 * v + 1], m.nor[3 * v + 2]];
    const o = [0, 1, 2].map((i) => N[i] * n[0] + N[3 + i] * n[1] + N[6 + i] * n[2]), l = Math.hypot(...o);
    for (let k = 0; k < 3; k++) cerca(o[k] / l, t.nor[3 * v + k], 1e-5, `vértice ${v}`);
  }
  const I = matrizNormal(m4.identidad());
  assert.deepEqual([...I], [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  const salida = new Float32Array(9); assert.equal(matrizNormal(mat, salida), salida);
});
test('mallaSombra es una malla válida (cuadrado de lado 2 que mira hacia arriba)', () => {
  const m = mallaSombra();
  assert.deepEqual(validar(m), []);
  assert.equal(m.idx.length, 6);
  // sus triángulos miran a +y (si no, el programa lo descartaría por cara trasera)
  for (let t = 0; t < 6; t += 3) {
    const p = [0, 1, 2].map((k) => [m.pos[3 * m.idx[t + k]], m.pos[3 * m.idx[t + k] + 1], m.pos[3 * m.idx[t + k] + 2]]);
    const e1 = p[1].map((x, i) => x - p[0][i]), e2 = p[2].map((x, i) => x - p[0][i]);
    assert.ok(e1[2] * e2[0] - e1[0] * e2[2] > 0);
  }
  const p = plano(2, 2, '#000000'); assert.deepEqual(validar(p), []); // el cuadrado equivale a un plano(2,2)
});
test('crearRenderer devuelve null si no hay canvas o no hay WebGL (nunca lanza)', () => {
  assert.equal(crearRenderer(null), null);
  assert.equal(crearRenderer({}), null);
  assert.equal(crearRenderer({ getContext: () => null, addEventListener() {}, removeEventListener() {} }), null);
  assert.equal(crearRenderer({ getContext() { throw new Error('bloqueado'); }, addEventListener() {}, removeEventListener() {} }), null);
  let pedidos = [];
  const c = { getContext(t) { pedidos.push(t); return null; }, addEventListener() {}, removeEventListener() {} };
  assert.equal(crearRenderer(c), null); assert.deepEqual(pedidos.slice(0, 2), ['webgl2', 'webgl']);
  pedidos = []; assert.equal(crearRenderer(c, { api: 'webgl' }), null); assert.ok(!pedidos.includes('webgl2'));
});

/* ============================== gestos del celular: girar con dos dedos, mover el mapa y tocar un lugar ============================== */

/** Dos dedos: bajan en (x1,y1) y (x2,y2) y suben moviéndose a (x1b,y1b) y (x2b,y2b) en 8 pasos. */
function dosDedos(canvas, [x1, y1, x2, y2], [x1b, y1b, x2b, y2b], ts0 = 1000) {
  let ts = ts0;
  canvas.disparar('pointerdown', puntero('pointerdown', 1, x1, y1, ts)); ts += 10;
  canvas.disparar('pointerdown', puntero('pointerdown', 2, x2, y2, ts)); ts += 10;
  for (let i = 1; i <= 8; i++) {
    const t = i / 8;
    canvas.disparar('pointermove', puntero('pointermove', 1, x1 + (x1b - x1) * t, y1 + (y1b - y1) * t, ts)); ts += 8;
    canvas.disparar('pointermove', puntero('pointermove', 2, x2 + (x2b - x2) * t, y2 + (y2b - y2) * t, ts)); ts += 8;
  }
  canvas.disparar('pointerup', puntero('pointerup', 1, x1b, y1b, ts)); ts += 8;
  canvas.disparar('pointerup', puntero('pointerup', 2, x2b, y2b, ts));
}

test('celular: dos dedos que se tuercen giran el mapa (en sentido del reloj, la escena gira como el reloj) y pellizcar sin torcer NO gira', () => {
  for (const modo of ['seguir', 'mapa']) {
    const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
    if (modo === 'mapa') cam.fijarModo('mapa');
    const y0 = cam.estado().metas.yaw;
    dosDedos(canvas, [200, 300, 300, 300], [200, 300, 200 + 100 * Math.cos(Math.PI / 4), 300 + 100 * Math.sin(Math.PI / 4)]); // el segundo dedo da 45° en sentido del reloj (y hacia abajo)
    const giro = cam.estado().metas.yaw - y0;
    assert.ok(giro < -0.5 && giro > -0.9, `${modo}: giró ${giro.toFixed(3)} rad (se esperaba ≈ −0.66: 45° menos el margen de 7°)`);
    const c2 = canvasFalso(), cam2 = crearCamara({ canvas: c2, mundo: MUNDO, reducir: true });
    if (modo === 'mapa') cam2.fijarModo('mapa');
    const y1 = cam2.estado().metas.yaw;
    dosDedos(c2, [200, 300, 260, 300], [150, 300, 330, 300]); // se separan en línea recta: zoom, nada de giro
    cerca(cam2.estado().metas.yaw, y1, 1e-9, `${modo}: pellizcar no debe girar`);
    cam.destruir(); cam2.destruir();
  }
});

test('celular: el giro con dos dedos no cambia el zoom del mapa entero (el encuadre se calcula con el norte arriba)', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  cam.fijarModo('mapa');
  const d0 = cam.estado().metas.dist;
  dosDedos(canvas, [200, 300, 300, 300], [200, 300, 200 + 100 * Math.cos(Math.PI / 3), 300 + 100 * Math.sin(Math.PI / 3)]);
  cerca(cam.estado().metas.dist, d0, 1e-9, 'al girar el mapa la distancia no cambia');
  cam.destruir();
});

test('celular: en «Todo el mapa» un dedo MUEVE el mapa (no lo gira ni lo inclina), con tope, y el doble toque lo regresa', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  canvas.clientHeight = 600;
  cam.fijarModo('mapa');
  const e0 = cam.estado();
  // sin acercar casi no hay a dónde moverlo (solo unos pasos de holgura)
  let ts = 5000;
  const arrastrar = (x0, y0, x1, y1) => {
    canvas.disparar('pointerdown', puntero('pointerdown', 7, x0, y0, ts)); ts += 10;
    for (let i = 1; i <= 6; i++) { canvas.disparar('pointermove', puntero('pointermove', 7, x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6, ts)); ts += 10; }
    canvas.disparar('pointerup', puntero('pointerup', 7, x1, y1, ts)); ts += 800;
  };
  arrastrar(300, 300, -2000, 300);
  assert.ok(Math.abs(cam.estado().desplazamiento[0]) <= 3.0001, 'con el mapa entero el tope es de unos pasos');
  // se acerca (pellizco que abre los dedos) y ahora sí se puede recorrer
  dosDedos(canvas, [250, 300, 350, 300], [100, 300, 500, 300], ts); ts += 800;
  assert.ok(cam.estado().factor < 0.5, `acercó (${cam.estado().factor})`);
  const y1 = cam.estado().metas.yaw, p1 = cam.estado().metas.pitch, g0 = cam.estado().desplazamiento[0];
  arrastrar(300, 300, 200, 300); // el dedo a la izquierda: el mapa se va a la izquierda, o sea el objetivo a la derecha (+x con el norte arriba)
  const g1 = cam.estado().desplazamiento[0];
  assert.ok(g1 > g0 + 1, `el mapa se movió con el dedo (${g0.toFixed(2)} → ${g1.toFixed(2)})`);
  cerca(cam.estado().metas.yaw, y1, 1e-9, 'un dedo en el mapa no lo gira'); cerca(cam.estado().metas.pitch, p1, 1e-9, 'ni lo inclina');
  arrastrar(300, 300, -5000, -5000);
  const k = 1 - cam.estado().factor;
  assert.ok(Math.abs(cam.estado().desplazamiento[0]) <= (MUNDO.ancho / 2) * Math.min(0.75, k) + 3.0001 && Math.abs(cam.estado().desplazamiento[1]) <= (MUNDO.fondo / 2) * Math.min(0.75, k) + 3.0001, 'nunca se sale del país');
  // doble toque: vista inicial (de nuevo siguiendo al monito, mapa centrado)
  canvas.disparar('pointerdown', puntero('pointerdown', 9, 300, 300, ts)); canvas.disparar('pointerup', puntero('pointerup', 9, 300, 300, ts + 40)); ts += 120;
  canvas.disparar('pointerdown', puntero('pointerdown', 9, 300, 300, ts)); canvas.disparar('pointerup', puntero('pointerup', 9, 300, 300, ts + 40));
  assert.equal(cam.estado().modo, 'seguir'); assert.deepEqual(cam.estado().desplazamiento, [0, 0]);
  cam.destruir();
});

test('celular: en «seguir» un dedo sigue girando e inclinando (como antes) y el desplazamiento del mapa no se toca', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true });
  const y0 = cam.estado().metas.yaw;
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 300, 300, 100)); canvas.disparar('pointermove', puntero('pointermove', 1, 360, 300, 120)); canvas.disparar('pointerup', puntero('pointerup', 1, 360, 300, 700));
  assert.ok(cam.estado().metas.yaw < y0 - 0.2, 'el dedo a la derecha gira la vista');
  assert.deepEqual(cam.estado().desplazamiento, [0, 0]);
  cam.destruir();
});

test('celular: alTocar avisa de un toque corto (con dónde fue) y NO de un arrastre; se puede quitar; destruir() lo suelta', () => {
  const canvas = canvasFalso(), cam = crearCamara({ canvas, mundo: MUNDO, reducir: true }), vistos = [];
  const quitar = cam.alTocar((t) => vistos.push(t));
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 120, 240, 100)); canvas.disparar('pointerup', puntero('pointerup', 1, 121, 241, 160));
  assert.equal(vistos.length, 1); assert.equal(vistos[0].x, 120); assert.equal(vistos[0].y, 240); assert.equal(vistos[0].modo, 'seguir');
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 1000)); canvas.disparar('pointermove', puntero('pointermove', 1, 180, 100, 1020)); canvas.disparar('pointerup', puntero('pointerup', 1, 180, 100, 1060));
  assert.equal(vistos.length, 1, 'un arrastre no es un toque');
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 100, 100, 2000)); canvas.disparar('pointerup', puntero('pointerup', 1, 100, 100, 2900));
  assert.equal(vistos.length, 1, 'una pulsación larga tampoco');
  quitar();
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 50, 50, 4000)); canvas.disparar('pointerup', puntero('pointerup', 1, 50, 50, 4060));
  assert.equal(vistos.length, 1, 'ya quitado no avisa');
  assert.doesNotThrow(() => cam.alTocar(() => { throw new Error('mal oyente'); }));
  canvas.disparar('pointerdown', puntero('pointerdown', 1, 50, 50, 6000)); assert.doesNotThrow(() => canvas.disparar('pointerup', puntero('pointerup', 1, 50, 50, 6060)), 'un oyente que falla no rompe la cámara');
  cam.destruir();
});

test('acercarMapa: solo en «Todo el mapa», acerca hacia el punto pedido y respeta los topes del acercamiento', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  cam.seguir(0, 0, 0); cam.fijarModo('seguir'); cam.actualizar(0.016);
  const antes = cam.estado();
  cam.acercarMapa(30, 10, 0.5); cam.actualizar(0.016);
  assert.equal(cam.modo, 'seguir'); cerca(cam.estado().dist, antes.dist, 1e-9, 'fuera del mapa no hace nada');
  cam.fijarModo('mapa'); cam.actualizar(0.016);
  const lejos = cam.estado().dist; cerca(cam.factor(), 1, 1e-9);
  cam.acercarMapa(30, 10, 0.5); for (let k = 0; k < 5; k++) cam.actualizar(0.016);
  cerca(cam.factor(), 0.5, 1e-9);
  const e = cam.estado();
  assert.ok(e.dist < lejos * 0.6, `se acerca (${e.dist.toFixed(1)} < ${lejos.toFixed(1)})`);
  assert.ok(Math.hypot(e.objetivo[0] - 30, e.objetivo[2] - 10) < 1e-6, `mira al punto pedido (${e.objetivo[0].toFixed(2)}, ${e.objetivo[2].toFixed(2)})`);
  cam.acercarMapa(0, 0, 0.01); cerca(cam.factor(), 0.4, 1e-9, 'tope de cerca');
  cam.acercarMapa(0, 0, 9); cerca(cam.factor(), 1.3, 1e-9, 'tope de lejos');
});

// ------------------------------------------------------------------ alejar con la velocidad en vehículo (SPEC §14.1)
test('alejar: multiplica la distancia de «seguir» sin tocar el zoom de la persona; con «reducir» salta y siempre vuelve', () => {
  const cam = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: false });
  cam.seguir(10, 5, 0, 0.6); avanzar(cam, 1.6, 3);
  const base = cam.estado();
  cam.alejar(1.4); avanzar(cam, 1.6, 3);
  const lejos = cam.estado();
  cerca(lejos.dist / base.dist, 1.4, 0.02, 'la distancia crece ~40 %');
  cerca(lejos.zoom, base.zoom, 1e-9, 'el zoom nominal (el de la persona) no cambia');
  cam.alejar(9); avanzar(cam, 1.6, 3); cerca(cam.estado().dist / base.dist, 2, 0.03, 'tope de 2');
  cam.alejar(0.2); avanzar(cam, 1.6, 3); cerca(cam.estado().dist / base.dist, 1, 0.02, 'nunca se acerca más que la persona');
  cam.alejar(NaN); avanzar(cam, 1.6, 1); cerca(cam.estado().dist / base.dist, 1, 0.02, 'basura = sin cambio');
  const quieta = crearCamara({ canvas: canvasFalso(), mundo: MUNDO, reducir: true });
  quieta.seguir(10, 5, 0, 0.6); const d0 = quieta.estado().dist;
  quieta.alejar(1.2); cerca(quieta.estado().dist / d0, 1.2, 1e-9, 'con «reducir» salta sin animar');
  quieta.alejar(1); cerca(quieta.estado().dist / d0, 1, 1e-9, 'y vuelve');
});
