// Fase 2 del Camino: el monito camina con peso (la entrada se suaviza con un resorte, sin rebote y sin retraso al responder), el caminar
// solo arranca y se frena con suavidad (opcional) y la cámara se anticipa según la velocidad real. Todo en Node, sin navegador.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { crearPeso, RESPUESTA_ARRANQUE, RESPUESTA_FRENO } from '../js/camino/peso.js';
import { crearCamara } from '../js/camino/camara.js';
import { VEL } from '../js/camino/juego.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(R, r), 'utf8');
const DT = 1 / 60;
const mag = (o) => Math.hypot(o.x, o.z);
/** Corre `seg` segundos con una entrada constante y devuelve cada magnitud suavizada. */
function correr(p, entrada, seg, dt = DT, opc) {
  const out = [], s = { x: 0, z: 0 };
  for (let t = 0; t < seg - 1e-9; t += dt) { p.suavizar(dt, entrada, s, opc); out.push(mag(s)); }
  return out;
}

test('Peso: responde en el primer cuadro, llega al 90 % en ~0,15 s, sube sin pasarse de 1 y no depende de la tasa de cuadros', () => {
  const p = crearPeso(), subida = correr(p, { x: 1, z: 0 }, 0.8);
  assert.ok(subida[0] > 0.1 && subida[0] < 0.4, `el primer cuadro ya se mueve (${subida[0].toFixed(3)}) pero no salta a 1`);
  assert.ok(subida[Math.round(0.15 / DT) - 1] >= 0.88, 'a los 0,15 s va casi a tope (se siente al instante)');
  assert.ok(subida.every((v, i) => i === 0 || v >= subida[i - 1] - 1e-12), 'sube siempre: ni rebota ni se arrastra');
  assert.ok(subida.every((v) => v <= 1 + 1e-9), 'nunca pasa de 1');
  assert.ok(subida.at(-1) > 0.999, 'llega a 1');
  // misma curva a 30 y a 120 cuadros por segundo (solución exacta del resorte)
  const a = crearPeso(), b = crearPeso(), sa = correr(a, { x: 1, z: 0 }, 0.5, 1 / 30), sb = correr(b, { x: 1, z: 0 }, 0.5, 1 / 120);
  assert.ok(Math.abs(sa.at(-1) - sb.at(-1)) < 1e-6, `${sa.at(-1)} vs ${sb.at(-1)}`);
  assert.ok(RESPUESTA_ARRANQUE <= 0.3 && RESPUESTA_FRENO < RESPUESTA_ARRANQUE, 'ningún tramo pasa de 300 ms y el frenado es más corto que el arranque');
});

test('Peso: al soltar se desliza menos de medio paso, se detiene del todo y no deja cola que cancele el caminar solo', () => {
  const p = crearPeso(); correr(p, { x: 1, z: 0 }, 1);
  const s = { x: 0, z: 0 }, valores = []; let deslizado = 0, hasta0 = null;
  for (let i = 0; i < 60; i++) { p.suavizar(DT, { x: 0, z: 0 }, s); valores.push(mag(s)); deslizado += VEL * mag(s) * DT; if (hasta0 === null && mag(s) === 0) hasta0 = (i + 1) * DT; }
  assert.ok(valores.every((v, i) => i === 0 || v <= valores[i - 1] + 1e-12), 'baja siempre');
  assert.ok(valores[0] < 1 && valores[0] > 0.3, 'el primer cuadro ya baja, pero no cae a cero de golpe');
  assert.ok(hasta0 !== null && hasta0 <= 0.3, `se detiene en ${hasta0} s (≤ 0,3 s)`);
  assert.ok(deslizado > 0.1 && deslizado < 0.6, `se desliza ${deslizado.toFixed(2)} unidades (el monito mide 1,1)`);
  assert.ok(valores.every((v) => v === 0 || v >= 0.03), 'nunca queda una cola entre 0 y la zona muerta (0,02) del juego: es 0 o es entrada de verdad');
  assert.equal(mag(s), 0); assert.deepEqual(Object.values(p.estado()), [0, 0, 0, 0]);
  // el frenado es más corto que el arranque
  const t90 = correr(crearPeso(), { x: 1, z: 0 }, 1).findIndex((v) => v >= 0.9);
  const q = crearPeso(); correr(q, { x: 1, z: 0 }, 1);
  const t10 = (() => { const o = { x: 0, z: 0 }; for (let i = 0; i < 120; i++) { q.suavizar(DT, { x: 0, z: 0 }, o); if (mag(o) <= 0.1) return i; } return 999; })();
  assert.ok(t10 <= t90 + 1, `frena (${t10} cuadros hasta 0,1) igual de rápido o más que arranca (${t90} hasta 0,9)`);
});

test('Peso: cambiar de dirección frena y vuelve a acelerar sin saltos; la magnitud nunca pasa de 1', () => {
  const p = crearPeso(), s = { x: 0, z: 0 }; correr(p, { x: 1, z: 0 }, 1);
  let prev = { x: 1, z: 0 }, maxSalto = 0, maxMag = 0;
  for (let i = 0; i < 90; i++) {
    p.suavizar(DT, i < 45 ? { x: -1, z: 0 } : { x: 0, z: 1 }, s);
    maxSalto = Math.max(maxSalto, Math.hypot(s.x - prev.x, s.z - prev.z)); maxMag = Math.max(maxMag, mag(s)); prev = { x: s.x, z: s.z };
  }
  assert.ok(maxSalto < 0.5, `ningún cuadro salta más de media unidad de entrada (${maxSalto.toFixed(3)})`);
  assert.ok(maxMag <= 1 + 1e-9);
  assert.ok(Math.hypot(s.x - 0, s.z - 1) < 0.01, 'termina en la última dirección');
});

test('Peso: con «reducir movimiento» o caminando solo la entrada pasa tal cual y el estado se alinea (sin deslizamiento al volver)', () => {
  const p = crearPeso(), s = { x: 0, z: 0 };
  p.suavizar(DT, { x: 1, z: 0 }, s, { activo: false }); assert.deepEqual(s, { x: 1, z: 0 }, 'sin peso: igual a la entrada, ya en el primer cuadro');
  p.suavizar(DT, { x: 0, z: 0 }, s, { activo: false }); assert.deepEqual(s, { x: 0, z: 0 }, 'soltar también es al instante');
  p.suavizar(DT, { x: 0.6, z: 0.8 }, s, { activo: false });
  p.suavizar(DT, { x: 0.6, z: 0.8 }, s, { activo: true }); assert.ok(Math.abs(mag(s) - 1) < 1e-9, 'al activarse el peso sigue donde iba: no baja a cero ni salta');
  // entradas raras: nada lanza y todo sale finito
  for (const basura of [null, undefined, {}, { x: NaN, z: Infinity }, { x: 'a', z: [] }, { x: 5, z: 5 }]) {
    for (const dt of [0, -1, NaN, 1e9, DT]) { const o = {}; assert.doesNotThrow(() => p.suavizar(dt, basura, o)); assert.ok(Number.isFinite(o.x) && Number.isFinite(o.z) && mag(o) <= 1 + 1e-9, `${JSON.stringify(basura)} dt=${dt}`); }
  }
  const dosVeces = { x: 0.3, z: -0.2 }; p.suavizar(DT, dosVeces, dosVeces); assert.ok(Number.isFinite(dosVeces.x), 'se puede suavizar la entrada en sitio (entrada === salida)');
  p.reiniciar(); assert.deepEqual(Object.values(p.estado()), [0, 0, 0, 0]);
});

test('Cámara: se anticipa según la velocidad REAL (no el rumbo), con tope, sin saltos y sin anticipar «reducir»', () => {
  const canvas = { style: {}, addEventListener() {}, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {} };
  const cam = crearCamara({ canvas, mundo: { ancho: 160, fondo: 102.4 }, reducir: false });
  const adelanto = (x, z) => Math.hypot(cam.estado().metas.x - x, cam.estado().metas.z - z);
  let x = 0; cam.seguir(x, 0, Math.PI / 2); cam.actualizar(DT); // parado: mirando al este, sin moverse
  for (let i = 0; i < 60; i++) { cam.seguir(0, 0, Math.PI / 2); cam.actualizar(DT); }
  assert.ok(adelanto(0, 0) < 1e-6, 'aunque mire al este, parado no se asoma (antes miraba por el rumbo)');
  const vel = 8; // caminando al este a VEL
  for (let i = 0; i < 90; i++) { x += vel * DT; cam.seguir(x, 0, Math.PI / 2); cam.actualizar(DT); }
  const a8 = adelanto(x, 0), m = cam.estado().metas;
  assert.ok(a8 > 0.9 && a8 < 1.5, `a VEL mira ~1,1 unidades por delante (${a8.toFixed(2)})`); assert.ok(m.x > x, 'por delante, al este'); assert.ok(Math.abs(m.z) < 1e-6);
  for (let i = 0; i < 90; i++) { x += 14 * DT; cam.seguir(x, 0, Math.PI / 2); cam.actualizar(DT); }
  const a14 = adelanto(x, 0); assert.ok(a14 > a8 && a14 <= 1.9 + 1e-6, `más rápido mira más lejos, con tope (${a14.toFixed(2)} ≤ 1,9)`);
  // al detenerse, el adelanto vuelve a cero poco a poco: baja siempre, el primer cuadro no salta y nunca se pasa
  let prev = a14, maxSalto = 0, primero = null, sube = false;
  for (let i = 0; i < 90; i++) { cam.seguir(x, 0, Math.PI / 2); cam.actualizar(DT); const a = adelanto(x, 0); if (primero === null) primero = prev - a; if (a > prev + 1e-9) sube = true; maxSalto = Math.max(maxSalto, Math.abs(a - prev)); prev = a; }
  assert.ok(prev < 0.02, `vuelve a cero (${prev.toFixed(3)})`); assert.ok(!sube, 'solo baja'); assert.ok(primero < 0.06, `el primer cuadro apenas cambia (${primero.toFixed(3)})`); assert.ok(maxSalto < 0.2, `y nunca más de ${maxSalto.toFixed(3)} por cuadro`);
  // un salto de posición (viajar en camión) no se toma por velocidad
  cam.seguir(x + 60, 30, 0); cam.actualizar(DT); assert.ok(adelanto(x + 60, 30) < 0.5, 'un salto no lanza la mirada');
  // «reducir»: nunca se anticipa
  const quieta = crearCamara({ canvas, mundo: { ancho: 160, fondo: 102.4 }, reducir: true }); let y = 0;
  for (let i = 0; i < 60; i++) { y += 8 * DT; quieta.seguir(y, 0, Math.PI / 2); quieta.actualizar(DT); }
  assert.ok(Math.abs(quieta.estado().metas.x - y) < 1e-9, 'con «reducir movimiento» no hay anticipación');
  // datos rotos: nada lanza
  assert.doesNotThrow(() => { cam.seguir(NaN, Infinity, undefined, NaN); cam.actualizar(NaN); cam.actualizar(-3); cam.actualizar(1e9); });
});

test('Integración: la vista pasa la entrada por el peso (apagado con «reducir» y caminando solo) y nada usa librerías', () => {
  const vista = leer('js/vistas/camino.js');
  assert.match(vista, /import \{ crearPeso \} from '\.\.\/camino\/peso\.js'/);
  assert.match(vista, /peso\.suavizar\(dt, ent, ent, \{ activo: conPeso && !juego\.caminando\(\) \}\)\s*;/);
  assert.match(vista, /juego\.fijarPeso\(conPeso\)/);
  assert.match(vista, /prefers-reduced-motion: reduce/);
  for (const f of ['js/camino/peso.js', 'js/camino/camara.js', 'js/camino/juego.js']) assert.doesNotMatch(leer(f), /from ['"](?!\.)/, `${f} no importa librerías`);
});
