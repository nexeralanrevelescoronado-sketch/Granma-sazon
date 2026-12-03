// Ritmo de dibujo, calidad adaptable y mundo en memoria del camino por México (js/camino/ritmo.js y mundoEnMemoria de js/camino/mundo.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearRitmo, crearGobernador } from '../js/camino/ritmo.js';
import { crearMundo, mundoEnMemoria, soltarMundo, hayMundoEnMemoria, ambienteDe } from '../js/camino/mundo.js';

const R = new URL('..', import.meta.url);
const lee = (f) => JSON.parse(readFileSync(new URL(f, R), 'utf8'));

/** Azar repetible (para el temblor de los avisos del navegador). */
function azar(semilla) { let a = semilla >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/**
 * Cuadros dibujados por segundo con una pantalla de `hz` durante `seg` segundos (se descarta el primer segundo, mientras aprende la pantalla).
 * `activo(t)` dice si hay actividad en ese instante; `temblor` son los ms que cada aviso puede llegar antes o después.
 */
function contar(hz, seg, activo = () => false, { ritmo = crearRitmo(), temblor = 0, desde = 1 } = {}) {
  const rnd = azar(hz * 7 + 3);
  let n = 0;
  for (let i = 0, N = Math.round(hz * (seg + desde)); i < N; i++) {
    const ts = 1000 + (i * 1000) / hz + (temblor ? (rnd() * 2 - 1) * temblor : 0);
    if (activo(ts)) ritmo.despertar(ts);
    if (ritmo.toca(ts) && i >= hz * desde) n++;
  }
  return n / seg;
}
const cerca = (v, objetivo, margen, t) => assert.ok(Math.abs(v - objetivo) <= margen, `${t}: ${v.toFixed(1)} (se esperaba ${objetivo} ± ${margen})`);

test('ritmo: en reposo se dibuja a ~30 cuadros por segundo; con pantallas raras, siempre entre 24 y 40', () => {
  for (const hz of [60, 90, 120, 240]) cerca(contar(hz, 10), 30, 0.6, `${hz} Hz en reposo`);
  for (const [hz, esperado] of [[144, 28.8], [165, 27.5], [75, 25], [50, 25], [48, 24], [40, 40], [30, 30]]) cerca(contar(hz, 10), esperado, 0.6, `${hz} Hz en reposo`);
});

test('ritmo: con actividad una pantalla de 120 Hz baja a 60, las de 60 a 90 van enteras y ninguna pasa de ~90', () => {
  for (const [hz, esperado] of [[60, 60], [75, 75], [90, 90], [100, 50], [120, 60], [144, 72], [165, 55], [240, 60], [50, 50], [30, 30]]) cerca(contar(hz, 10, () => true), esperado, 0.6, `${hz} Hz con actividad`);
});

test('ritmo: un aviso que llega 2 ms antes o después no cambia el ritmo (ni en reposo ni con actividad)', () => {
  for (const [hz, reposo, activo] of [[60, 30, 60], [90, 30, 90], [120, 30, 60], [144, 28.8, 72]]) {
    const t = Math.min(2, 250 / hz); // hasta un cuarto de periodo
    cerca(contar(hz, 20, () => false, { temblor: t }), reposo, 1.2, `${hz} Hz en reposo con temblor de ${t.toFixed(1)} ms`);
    cerca(contar(hz, 20, () => true, { temblor: t }), activo, 1.5, `${hz} Hz con actividad y temblor de ${t.toFixed(1)} ms`);
  }
});

test('ritmo: con cualquier pantalla de 30 a 240 Hz el reposo queda entre 24 y ~47 cuadros por segundo y la actividad nunca pasa de ~97', () => {
  for (let hz = 30; hz <= 240; hz++) {
    const reposo = contar(hz, 6), activo = contar(hz, 6, () => true);
    assert.ok(reposo >= 23.9 && reposo <= 47.2, `${hz} Hz en reposo: ${reposo.toFixed(1)}`);
    assert.ok(activo >= Math.min(hz, 48) - 0.3 && activo <= 97.2, `${hz} Hz con actividad: ${activo.toFixed(1)}`);
    assert.ok(activo >= reposo - 0.01, `${hz} Hz: con actividad nunca se dibuja menos que en reposo`);
    if (hz >= 48) assert.ok(reposo <= hz / 2 + 0.3, `${hz} Hz en reposo: al menos se deja pasar un aviso de cada dos (${reposo.toFixed(1)})`);
  }
  // el piso: una pantalla (o un teléfono lento) de 45 avisos por segundo va entera; partirla la dejaría en 22
  cerca(contar(45, 10), 45, 0.6, '45 Hz en reposo'); cerca(contar(47, 10), 47, 0.6, '47 Hz en reposo');
});

test('ritmo: con temblor y pantallas raras el reposo sigue entre 24 y ~48 cuadros por segundo y con actividad nunca pasa de ~97', () => {
  for (const hz of [40, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240]) {
    const t = Math.min(2, 250 / hz);
    const reposo = contar(hz, 20, () => false, { temblor: t }), activo = contar(hz, 20, () => true, { temblor: t });
    assert.ok(reposo >= 23.4 && reposo <= 48.5, `${hz} Hz en reposo con temblor: ${reposo.toFixed(1)}`);
    assert.ok(activo >= Math.min(hz, 49) - 1.5 && activo <= 97.5, `${hz} Hz con actividad y temblor: ${activo.toFixed(1)}`);
    assert.ok(activo >= reposo - 0.01, `${hz} Hz: con actividad nunca se dibuja menos que en reposo`);
  }
});

test('ritmo: aprende la pantalla en pocos avisos, no se confunde con pausas y lo aprendido sobrevive a reiniciar', () => {
  const r = crearRitmo(); let t = 1000;
  for (let i = 0; i < 7; i++) { r.toca(t); t += 1000 / 120; }
  assert.ok(Math.abs(r.periodo - 1000 / 120) < 0.05, `con 7 avisos ya sabe que la pantalla es de 120 Hz (${r.periodo.toFixed(2)} ms)`);
  for (let i = 0; i < 60; i++) { r.toca(t); t += 1000 / 120; }
  // una pausa larga y varios avisos pegados no entran a la cuenta
  t += 700; r.toca(t); for (let i = 0; i < 6; i++) { t += 1; r.toca(t); }
  assert.ok(Math.abs(r.periodo - 1000 / 120) < 0.05, `las pausas y los avisos pegados no cambian lo aprendido (${r.periodo.toFixed(2)} ms)`);
  r.reiniciar();
  assert.ok(Math.abs(r.periodo - 1000 / 120) < 0.05, 'reiniciar conserva el periodo aprendido');
  // tras reiniciar el siguiente aviso se dibuja aunque en la cuenta todavía no tocara (120 Hz en reposo: uno de cada cuatro)
  const q = crearRitmo(); let u = 1000, ult = false;
  for (let i = 0; i < 80; i++) { ult = q.toca(u); u += 1000 / 120; }
  while (!ult) { ult = q.toca(u); u += 1000 / 120; } // recién dibujado: el siguiente no tocaría
  const sin = q.toca(u); u += 1000 / 120; assert.equal(sin, false, 'sin reiniciar, el aviso que sigue a un dibujo se deja pasar');
  q.reiniciar(); assert.equal(q.toca(u), true, 'con reiniciar, se dibuja ya');
  // el mismo aviso dos veces no se dibuja dos veces (salvo forzado)
  assert.equal(q.toca(u), false); assert.equal(q.toca(u, true), true);
});

test('ritmo: un aviso que llega tarde cuenta por los que se perdieron (120 Hz en reposo: uno de cada cuatro)', () => {
  const r = crearRitmo(); let t = 1000, ult = false;
  for (let i = 0; i < 80; i++) { ult = r.toca(t); t += 1000 / 120; }
  while (!ult) { ult = r.toca(t); t += 1000 / 120; }
  assert.equal(r.toca(t), false, 'primer aviso tras el dibujo: no toca');
  assert.equal(r.toca(t + 25), true, 'el siguiente llegó 25 ms después (se perdieron dos): cuenta por tres y ya toca');
});

test('ritmo: despertar solo alarga el rato de actividad, nunca lo acorta', () => {
  const r = crearRitmo();
  r.despertar(1000, 5000); r.despertar(1000, 10);
  assert.equal(r.activo(2000), true, 'un despertar corto no recorta uno largo'); assert.equal(r.activo(6001), false);
  r.despertar(1000); assert.equal(r.activo(5999), true);
});

test('ritmo: en reposo deja pasar un aviso de cada dos, y despertar hace que el siguiente ya se dibuje', () => {
  const quieto = crearRitmo(), toque = crearRitmo();
  for (const r of [quieto, toque]) { assert.equal(r.toca(1000), true, 'el primero siempre'); assert.equal(r.toca(1016.7), false, 'en reposo, el aviso siguiente se deja pasar'); assert.equal(r.toca(1033.4), true); }
  // mismo instante en los dos; solo uno recibe el toque: a los 16,7 ms uno dibuja y el otro no
  toque.despertar(1040);
  assert.equal(toque.toca(1050.1), true, 'con el toque, el aviso siguiente ya se dibuja');
  assert.equal(quieto.toca(1050.1), false, 'sin el toque, ese mismo aviso se deja pasar');
  assert.equal(toque.activo(1639), true); assert.equal(toque.activo(1641), false, 'pasada la ventana (600 ms) vuelve el reposo');
  // la actividad se agota sola: 1 s activo + 0,6 s de ventana a 60, y 2,4 s en reposo a 30 → (96 + 72) / 4 = 42
  cerca(contar(60, 4, (ts) => ts < 3000, { desde: 1 }), 42, 1.5, 'mezcla de actividad que se apaga');
});

test('ritmo: «forzado» dibuja siempre, un aviso tardío cuenta por los perdidos y un reloj que vuelve atrás no congela la pantalla', () => {
  const r = crearRitmo();
  assert.equal(r.toca(5000), true); assert.equal(r.toca(5016.7), false); assert.equal(r.toca(5018, true), true, 'forzado');
  assert.equal(r.toca(5034.7), false); assert.equal(r.toca(5084.7), true, 'un aviso que llega 50 ms tarde se dibuja (cuenta por los que se perdieron)');
  assert.equal(r.toca(100), true, 'el reloj volvió atrás: se dibuja'); assert.equal(r.toca(116.7), false);
  r.reiniciar(); assert.equal(r.toca(117), true, 'tras reiniciar (pestaña que vuelve) el siguiente se dibuja ya');
  for (const raro of [NaN, undefined, null, Infinity, -5]) assert.doesNotThrow(() => { r.despertar(raro); r.toca(raro); });
  // bajo carga (cada cuadro tarda dos periodos) no se frena todavía más: se dibuja en cada aviso
  const c = crearRitmo(); let n = 0; for (let i = 0; i < 60; i++) if (c.toca(1000 + i * 33.4) && i >= 30) n++;
  assert.equal(n, 30, 'con avisos cada 33 ms, en reposo se dibujan todos'); assert.ok(Math.abs(c.periodo - 33.4) < 0.5, `aprende el periodo real (${c.periodo})`);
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
  // 2,6 s lentos seguidos: con el perdón del arranque (1,2 s) no baja (1,2 + 1,6 = 2,8 s harían falta); sin él, sí
  const g = crearGobernador(); correr(g, 80, 2.6); assert.equal(g.nivel, 2, 'el arranque se perdona');
  const sin = crearGobernador({ gracia: 0 }); correr(sin, 80, 2.6); assert.equal(sin.nivel, 1, 'sin perdón, esos mismos cuadros bajan la calidad');
  correr(g, 80, 0.4); assert.equal(g.nivel, 1, 'pasado el arranque, lento sostenido sí baja');
  // un respiro (al volver de una pausa) da otro perdón corto
  const r = crearGobernador({ gracia: 0 }); r.respiro(3); correr(r, 80, 2.6); assert.equal(r.nivel, 2, 'tras el respiro tampoco baja de inmediato');
});

/** El bucle de la escena en pequeño: el ritmo decide qué avisos se dibujan y el gobernador mide el aviso que sigue a cada dibujo. */
function escena(hz, seg, { g, ritmo = crearRitmo(), activo = false, msDibujo = 2, t0 = 1000 } = {}) {
  const per = 1000 / hz; let ts = t0, ultRaf = 0, ultMedida = 0, medir = false; const cambios = [];
  while (ts < t0 + seg * 1000) {
    const d = ultRaf ? (ts - ultRaf) / 1000 : 0; ultRaf = ts;
    if (medir) { medir = false; const c = g.medir(d, ultMedida ? (ts - ultMedida) / 1000 : d); ultMedida = ts; if (c) cambios.push({ c, t: (ts - t0) / 1000 }); }
    if (activo) ritmo.despertar(ts);
    const dibuja = ritmo.toca(ts);
    if (dibuja) medir = true;
    ts += dibuja ? Math.max(1, Math.ceil(msDibujo / per - 1e-9)) * per : per; // un dibujo lento se come los avisos siguientes
  }
  return { cambios, fin: ts };
}

test('calidad: los plazos corren en tiempo real aunque el ritmo deje pasar avisos (reposo, pantallas de 120 y 240 Hz)', () => {
  for (const [hz, activo] of [[60, true], [60, false], [120, true], [120, false], [240, false]]) {
    const g = crearGobernador({ gracia: 0 }), ritmo = crearRitmo();
    const lento = escena(hz, 8, { g, ritmo, activo, msDibujo: 40 });
    assert.ok(lento.cambios.length >= 1 && lento.cambios[0].c === -1, `${hz} Hz: con dibujos de 40 ms baja`);
    assert.ok(lento.cambios[0].t < 2.2, `${hz} Hz: baja en menos de ~2 s (${lento.cambios[0].t.toFixed(1)} s)`);
    const n0 = g.n, holgado = escena(hz, 40, { g, ritmo, activo, msDibujo: 2, t0: lento.fin + 16 });
    const sube = holgado.cambios.find((c) => c.c === 1);
    assert.ok(sube && sube.t > 11 && sube.t < 17, `${hz} Hz ${activo ? 'con actividad' : 'en reposo'}: prueba a subir a los ~12-15 s de ir holgado, no al doble ni al cuádruple (${sube ? sube.t.toFixed(1) : 'nunca'} s; nivel ${n0} → ${g.n})`);
  }
});

test('calidad: tras bajar o subir hay un respiro, y una media con picos sueltos no baja la calidad', () => {
  const g = crearGobernador({ gracia: 0 });
  assert.deepEqual(correr(g, 40, 1.7), [-1], 'baja una vez');
  assert.deepEqual(correr(g, 40, 2.3), [], 'recién bajada, 2,3 s lentos más no vuelven a bajarla (el nivel nuevo merece su oportunidad)');
  assert.deepEqual(correr(g, 40, 2.2), [-1], 'pasado el respiro, si sigue lento sí');
  assert.ok(g.ms > 30 && g.ms < 45, `la media que reporta es la de los cuadros (${g.ms.toFixed(0)} ms)`);
  // picos sueltos: un cuadro de 120 ms cada segundo entre cuadros de 16,7 ms (el recolector de basura) no es «ir lento»
  const p = crearGobernador({ gracia: 0 }); let baja = 0;
  for (let i = 0; i < 60 * 30; i++) if (p.medir(i % 60 === 0 ? 0.12 : 0.0167) < 0) baja++;
  assert.equal(baja, 0, 'un pico por segundo no baja la calidad'); assert.equal(p.nivel, 2);
  // respiro: olvida la media y lo acumulado
  const r = crearGobernador({ gracia: 0 }); correr(r, 40, 1.5); r.respiro(0.5); assert.equal(r.ms, 0, 'el respiro olvida la media');
  assert.deepEqual(correr(r, 40, 2.0), [], 'y lo lento acumulado antes del respiro ya no cuenta'); assert.deepEqual(correr(r, 40, 0.3), [-1]);
  // fijar fuera de rango se queda dentro
  const f = crearGobernador({ techo: 2, piso: 0 }); f.fijar(9); assert.equal(f.nivel, 2); f.fijar(-9); assert.equal(f.nivel, 0); assert.equal(f.ahorro, false); f.fijar(NaN); assert.equal(f.nivel, 2);
});

test('calidad: bordes — pausas largas, fijar a mano y recuerdos que no caben en el techo', () => {
  const g = crearGobernador({ gracia: 0 });
  for (let i = 0; i < 400; i++) assert.equal(g.medir(0.25), 0); assert.equal(g.nivel, 2, 'un cuarto de segundo o más es una pausa, no un cuadro lento');
  const h = crearGobernador({ gracia: 0 }); correr(h, 249.9, 3); assert.ok(h.nivel < 2, 'justo por debajo sí cuenta');
  const m = crearGobernador({ gracia: 0 }); m.fijar(1); assert.equal(m.tope, 1);
  assert.deepEqual(correr(m, 16.7, 120), [], 'fijada a mano en 1, no prueba a subir a 2 aunque vaya holgada');
  correr(m, 40, 8); assert.ok(m.n < 1, 'fijada a mano todavía puede bajar si el aparato no puede');
  const lig = crearGobernador({ techo: 1, recordado: { n: 2, tope: 2 } }); assert.equal(lig.nivel, 1, 'un recuerdo de nivel 2 no rompe el techo del modo ligero'); assert.equal(lig.tope, 1);
  const fondo = crearGobernador({ recordado: { n: -1, tope: -1 } }); assert.equal(fondo.ahorro, true); assert.equal(fondo.nivel, 0); assert.deepEqual(correr(fondo, 16.7, 60), [], 'un aparato que solo aguantó el ahorro no prueba a subir');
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
