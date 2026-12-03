// Ritmo de dibujo, calidad adaptable y mundo en memoria del camino por México (js/camino/ritmo.js y mundoEnMemoria de js/camino/mundo.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearRitmo, crearGobernador } from '../js/camino/ritmo.js';
import { crearMundo, mundoEnMemoria, soltarMundo, hayMundoEnMemoria, ambienteDe } from '../js/camino/mundo.js';

const R = new URL('..', import.meta.url);
const lee = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));

/** Cuadros dibujados en `seg` segundos con una pantalla de `hz`; `activo(t)` dice si hay actividad en ese instante. */
function contar(hz, seg, activo = () => false, ritmo = crearRitmo()) {
  let n = 0;
  for (let i = 0, N = Math.round(hz * seg); i < N; i++) { const ts = 1000 + (i * 1000) / hz; if (activo(ts)) ritmo.despertar(ts); if (ritmo.toca(ts)) n++; }
  return n / seg;
}

test('ritmo: en reposo se dibuja a ~30 cuadros por segundo con cualquier pantalla', () => {
  for (const hz of [60, 90, 120, 144]) { const f = contar(hz, 10); assert.ok(f >= 24 && f <= 31, `${hz} Hz en reposo → ${f} cuadros/s`); }
});

test('ritmo: con actividad no pasa de ~90 y una pantalla de 120 Hz baja a 60', () => {
  assert.equal(Math.round(contar(60, 10, () => true)), 60);
  assert.equal(Math.round(contar(90, 10, () => true)), 90);
  assert.equal(Math.round(contar(120, 10, () => true)), 60);
  const f144 = contar(144, 10, () => true); assert.ok(f144 > 60 && f144 <= 90, `144 Hz → ${f144}`);
  const f30 = contar(30, 10, () => true); assert.equal(Math.round(f30), 30, 'una pantalla lenta no se frena más');
});

test('ritmo: el toque despierta de inmediato y el ritmo completo dura un rato después de la última actividad', () => {
  const r = crearRitmo({ ventana: 600 });
  assert.equal(r.toca(1000), true, 'el primer cuadro siempre se dibuja');
  assert.equal(r.toca(1016.7), false, 'en reposo, el cuadro siguiente se deja pasar');
  r.despertar(1017);
  assert.equal(r.toca(1033.4), true, 'tras despertar, el siguiente cuadro ya se dibuja');
  assert.equal(r.activo(1600), true); assert.equal(r.activo(1618), false, 'pasada la ventana vuelve el reposo');
  // la actividad se agota: a los 0,6 s vuelve a ~30
  const rr = crearRitmo(); const f = contar(60, 4, (ts) => ts < 2000, rr); // 1 s activo + 0,6 s de ventana + 2,4 s en reposo
  assert.ok(f > 38 && f < 46, `mezcla de 1 s activo y 3 s que se apagan → ${f} cuadros/s`);
});

test('ritmo: «forzado» dibuja siempre, y un reloj que vuelve atrás no deja la pantalla congelada', () => {
  const r = crearRitmo();
  assert.equal(r.toca(5000), true); assert.equal(r.toca(5001), false); assert.equal(r.toca(5002, true), true, 'forzado');
  assert.equal(r.toca(100), true, 'el reloj volvió atrás: se dibuja'); r.reiniciar(); assert.equal(r.toca(101), true, 'tras reiniciar se dibuja ya');
  for (const raro of [NaN, undefined, null, Infinity]) assert.doesNotThrow(() => { r.despertar(raro); r.toca(raro); });
});

/** Alimenta al gobernador con cuadros de `ms` durante `seg` segundos; devuelve la lista de cambios (−1 / +1). */
function correr(g, ms, seg) { const cambios = []; for (let t = 0; t < seg; t += ms / 1000) { const c = g.medir(ms / 1000); if (c) cambios.push(c); } return cambios; }

test('calidad: un teléfono holgado se queda arriba y un tropiezo corto no la baja', () => {
  const g = crearGobernador();
  assert.deepEqual(correr(g, 16.7, 30), []); assert.equal(g.nivel, 2); assert.equal(g.ahorro, false);
  correr(g, 60, 0.6); correr(g, 16.7, 5); // medio segundo malo (abrir una hoja, el recolector de basura)
  assert.equal(g.nivel, 2, 'un tropiezo de medio segundo no baja la calidad');
});

test('calidad: el arranque (compilar sombreadores, subir mallas) no cuenta', () => {
  const g = crearGobernador();
  correr(g, 80, 1.1); assert.equal(g.nivel, 2, 'el primer segundo se perdona'); correr(g, 16.7, 10); assert.equal(g.nivel, 2);
});

test('calidad: lento sostenido baja escalón por escalón hasta el ahorro, y ahí se queda sin dar vueltas', () => {
  const g = crearGobernador();
  const cambios = correr(g, 40, 40);
  assert.deepEqual(cambios, [-1, -1, -1]); assert.equal(g.nivel, 0); assert.equal(g.ahorro, true);
  assert.deepEqual(correr(g, 40, 60), [], 'en el fondo ya no hay más cambios');
});

test('calidad: si después va holgado prueba a subir; si la prueba falla, ese escalón se descarta para siempre', () => {
  const g = crearGobernador();
  correr(g, 40, 3); assert.equal(g.nivel, 1, 'bajó un escalón');
  const sube = correr(g, 16.7, 15); assert.deepEqual(sube, [1], 'tras ~12 s holgados prueba a subir una vez'); assert.equal(g.nivel, 2);
  correr(g, 40, 3); assert.equal(g.nivel, 1, 'la prueba no aguantó (volvió a ir lento a los pocos segundos): baja'); assert.equal(g.tope, 1, 'y ese escalón queda descartado');
  assert.deepEqual(correr(g, 16.7, 120), [], 'ya no vuelve a probar arriba: no hay vaivén');
});

test('calidad: una subida que aguanta se queda, y como mucho se intenta dos veces por escalón', () => {
  const g = crearGobernador();
  correr(g, 40, 3); correr(g, 16.7, 30); assert.equal(g.nivel, 2, 'subió y aguantó'); assert.equal(g.tope, 2);
  correr(g, 40, 2); assert.equal(g.nivel, 1); correr(g, 16.7, 30); assert.equal(g.nivel, 2, 'segundo intento');
  correr(g, 40, 2); assert.equal(g.nivel, 1); assert.deepEqual(correr(g, 16.7, 120), [], 'no hay tercer intento'); assert.equal(g.tope, 1);
});

test('calidad: lo aprendido se recuerda al volver a entrar, el modo ligero tiene su techo y fijarla a mano manda', () => {
  const g = crearGobernador(); correr(g, 40, 3); correr(g, 16.7, 15); correr(g, 40, 3);
  const otra = crearGobernador({ recordado: g.recordar() });
  assert.equal(otra.nivel, 1, 'empieza donde aguantó'); assert.deepEqual(correr(otra, 16.7, 60), [], 'y no repite la prueba que ya falló');
  const lig = crearGobernador({ techo: 1 }); assert.equal(lig.nivel, 1); assert.deepEqual(correr(lig, 16.7, 60), [], 'el ligero no sube de 1');
  const raro = crearGobernador({ recordado: { n: 99, tope: -7 } }); assert.ok(raro.nivel >= 0 && raro.nivel <= 2);
  const m = crearGobernador(); m.fijar(0); assert.equal(m.nivel, 0); assert.deepEqual(correr(m, 16.7, 60), [], 'fijada a mano no sube sola');
  for (const d of [NaN, -1, 0, 0.3, 5, undefined]) assert.equal(g.medir(d), 0, 'pausas y basura no cuentan');
});

test('mundo en memoria: volver a entrar reutiliza el mundo, la hora se pone al día y se suelta cuando nadie lo usa', () => {
  const mapa = lee('data/mapa-mexico.json'), camino = lee('data/camino.json');
  soltarMundo(0); assert.equal(hayMundoEnMemoria(), false);
  const t0 = performance.now(); const a = mundoEnMemoria({ mapa, camino, hora: 12 }); const tA = performance.now() - t0;
  const t1 = performance.now(); const b = mundoEnMemoria({ mapa, camino, hora: 22 }); const tB = performance.now() - t1;
  assert.equal(a.capas, b.capas, 'las mallas son las mismas (no se rehicieron)'); assert.equal(a.paradas, b.paradas); assert.equal(a.terreno, b.terreno);
  assert.ok(tB < 5 && tB < tA / 10, `la segunda vez es casi inmediata (${tA.toFixed(0)} ms → ${tB.toFixed(2)} ms)`);
  assert.deepEqual(b.cielo, ambienteDe(22).cielo, 'el cielo es el de la hora pedida'); assert.deepEqual(a.cielo, ambienteDe(12).cielo, 'y el primero conserva el suyo');
  assert.notDeepEqual(a.cielo, b.cielo);
  const fresco = crearMundo({ mapa, camino, hora: 22 });
  assert.deepEqual(Object.keys(b).sort(), Object.keys(fresco).sort(), 'tiene exactamente lo mismo que un mundo recién hecho');
  assert.deepEqual(b.luz, fresco.luz); assert.deepEqual(b.niebla, fresco.niebla); assert.equal(b.hora, fresco.hora);
  assert.equal(b.paradas.length, fresco.paradas.length); assert.deepEqual(b.spawn, fresco.spawn);
  // con otros datos (paquete puesto al día) no se reutiliza
  const c = mundoEnMemoria({ mapa, camino: { ...camino }, hora: 12 }); assert.notEqual(c.capas, a.capas, 'otros datos → mundo nuevo');
  // tres usos pedidos: mientras alguien lo use no se suelta
  soltarMundo(0); soltarMundo(0); assert.equal(hayMundoEnMemoria(), true, 'todavía hay quien lo usa');
  soltarMundo(0); assert.equal(hayMundoEnMemoria(), false, 'el último lo suelta');
  soltarMundo(0); soltarMundo(0); assert.equal(hayMundoEnMemoria(), false, 'soltar de más no rompe nada');
  mundoEnMemoria({ mapa, camino, hora: 12 }); soltarMundo(); assert.equal(hayMundoEnMemoria(), true, 'con plazo, sigue un rato por si la persona vuelve'); soltarMundo(0);
  mundoEnMemoria({ mapa, camino, hora: 12 }); soltarMundo(0); assert.equal(hayMundoEnMemoria(), false);
  assert.throws(() => mundoEnMemoria({ mapa: null, camino }), TypeError); assert.equal(hayMundoEnMemoria(), false, 'un fallo no deja nada a medias');
});

test('la escena usa el ritmo y el gobernador, y la vista el mundo en memoria', () => {
  const esc = readFileSync(new URL('js/camino/escena3d.js', R), 'utf8'), vista = readFileSync(new URL('js/vistas/camino.js', R), 'utf8');
  assert.match(esc, /ritmo\.toca\(ts, forzar\)/); assert.match(esc, /gob\.medir\(/); assert.match(esc, /recordada = \{/);
  assert.match(vista, /mundoEnMemoria\(/); assert.match(vista, /soltarMundo\(\)/); assert.doesNotMatch(vista, /crearMundo\(/);
  assert.doesNotMatch(readFileSync(new URL('js/camino/ritmo.js', R), 'utf8'), /localStorage|document\.|window\./, 'ritmo.js es lógica pura: no guarda nada ni toca la página');
});
