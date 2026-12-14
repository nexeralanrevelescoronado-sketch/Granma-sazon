// Manejar por México, parte AG: piñatitas de premio y objetos de las carreras de fiesta (SPEC-manejo-carreras §9.3).
// Se prueba con una copia del óvalo real de pista.js a la que se le ponen `cajasSorpresa`; y, si ya traen cajas, con `feria` y `rio-cascada`.
import test from 'node:test'; import assert from 'node:assert/strict';
import { crearObjetos, OBJETOS, DATOS_OBJETO, PESOS, AJUSTES } from '../js/manejo/objetos.js';
import { crearPista } from '../js/manejo/pista.js';
import { crearRivales } from '../js/manejo/rivales.js';
import { crearEstado, paso as pasoFisica } from '../js/manejo/fisica.js';

const DT = 1 / 30;
const LADOS = [-4.5, -1.5, 1.5, 4.5];

/** Óvalo real con cajas sorpresa en las filas `ss` (cada fila, 4 cajas a lo ancho). */
function pistaConCajas(ss = [100, 200, 850]) {
  const base = crearPista('ovalo');
  const cajasSorpresa = [];
  for (const s of ss) for (const lado of LADOS) cajasSorpresa.push({ s, lado });
  return { ...base, cajasSorpresa };
}

/** Un corredor puesto a `lado` m de la derecha del punto `s` de la pista, con el rumbo de la pista. */
function corredor(pista, s, lado = 0, v = 0, progreso = s) {
  const q = pista.puntoEn(s);
  const e = crearEstado('deportivo', { x: q.x + Math.cos(q.rumbo) * lado, z: q.z - Math.sin(q.rumbo) * lado, rumbo: q.rumbo });
  e.v = v;
  return { e, progreso };
}
const poner = (c, x, z) => { c.e.x = x; c.e.z = z; };
const sinNaN = (e) => ['x', 'z', 'y', 'rumbo', 'v', 'mareo', 'turbo', 'escudo'].every((k) => Number.isFinite(e[k]));

/** Avanza `seg` segundos con el mismo conjunto de corredores quietos; junta todos los eventos. */
function correr(ob, cs, seg, corriendo = true) {
  const evs = [];
  for (let t = 0; t < seg - 1e-9; t += DT) evs.push(...ob.paso(DT, cs, corriendo));
  return evs;
}

test('catálogo: 6 objetos con emoji y nombre bilingüe, y tabla de pesos completa', () => {
  assert.deepEqual([...OBJETOS], ['cohete', 'globo', 'palomitas', 'chile', 'sombrilla', 'confeti']);
  const emojis = { cohete: '🎆', globo: '🎈', palomitas: '🍿', chile: '🌶️', sombrilla: '☂️', confeti: '🎉' };
  for (const k of OBJETOS) {
    assert.equal(DATOS_OBJETO[k].emoji, emojis[k]);
    assert.ok(DATOS_OBJETO[k].nombre.es && DATOS_OBJETO[k].nombre.en);
  }
  assert.equal(DATOS_OBJETO.cohete.nombre.es, 'Cohete de colores');
  assert.equal(DATOS_OBJETO.sombrilla.nombre.en, 'Fair umbrella');
  for (const lugar of ['primero', 'medio', 'ultimo']) for (const k of OBJETOS) assert.ok(PESOS[lugar][k] > 0, `${lugar}.${k}`);
  assert.throws(() => { 'use strict'; PESOS.primero.cohete = 99; });
});

test('romper piñatita: la rompe quien pasa cerca, con aviso; no si ya trae objeto; se apaga 4 s y vuelve', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 5 });
  assert.equal(ob.cajas.length, 12);
  assert.ok(ob.cajas.every((c) => c.activa && Number.isFinite(c.x) && Number.isFinite(c.z)));
  const lejos = corredor(pista, 500, 0);
  const yo = corredor(pista, 100, 1.5);
  const cs = [yo, lejos, corredor(pista, 520), corredor(pista, 540), corredor(pista, 560)];
  const evs = ob.paso(DT, cs, true);
  assert.ok(OBJETOS.includes(ob.inventario(0)), 'agarró un objeto');
  assert.equal(evs.length, 1);
  assert.equal(evs[0].tipo, 'objeto'); assert.equal(evs[0].que, 'agarro'); assert.equal(evs[0].objeto, ob.inventario(0));
  assert.ok(evs[0].texto.es.includes('Te salió') && evs[0].texto.en);
  assert.equal(ob.cajas.filter((c) => !c.activa).length, 1, 'solo se apaga la que agarró');
  const apagada = ob.cajas.find((c) => !c.activa);
  const tuvo = ob.inventario(0);
  // ya trae objeto: pasar por otra caja no cambia nada ni la apaga
  poner(yo, ob.cajas.find((c) => c.activa && c.lado === 4.5 && c.s === 100).x, ob.cajas.find((c) => c.activa && c.lado === 4.5 && c.s === 100).z);
  assert.equal(ob.paso(DT, cs, true).length, 0);
  assert.equal(ob.inventario(0), tuvo);
  assert.equal(ob.cajas.filter((c) => !c.activa).length, 1);
  // se apaga 4 s y vuelve
  poner(yo, 0, 5000);
  correr(ob, cs, 3.8);
  assert.equal(apagada.activa, false);
  correr(ob, cs, 0.4);
  assert.equal(apagada.activa, true);
});

test('determinismo: la misma semilla da lo mismo y otra semilla cambia el reparto', () => {
  const secuencia = (semilla) => {
    const pista = pistaConCajas([100, 200]);
    const ob = crearObjetos(pista, { semilla });
    const cs = [corredor(pista, 100, 1.5, 0, 50), corredor(pista, 100, -1.5, 0, 90), corredor(pista, 100, -4.5, 0, 70), corredor(pista, 100, 4.5, 0, 10)];
    const vistos = [];
    for (let k = 0; k < 40; k++) {
      ob.reiniciar();
      ob.paso(DT, cs, true);
      for (let i = 0; i < 4; i++) vistos.push(ob.inventario(i));
    }
    return vistos.join(',');
  };
  assert.equal(secuencia(7), secuencia(7));
  assert.notEqual(secuencia(7), secuencia(8));
});

test('cohete: va DERECHO hacia donde apunta (no persigue ni sigue la curva) y le pega al que está enfrente', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 1 });
  const yo = corredor(pista, 100, 0, 0, 100), enfrente = corredor(pista, 140, 0, 0, 140);
  const cs = [yo, enfrente, corredor(pista, 800, 0, 0, 1), corredor(pista, 900, 0, 0, 2), corredor(pista, 1000, 0, 0, 3)];
  ob.paso(DT, cs, true);
  ob.dar(0, 'cohete');
  assert.equal(ob.usar(0), true);
  assert.equal(ob.inventario(0), null);
  assert.equal(ob.usar(0), false, 'ya no queda nada');
  ob.paso(DT, cs, true);
  const p = ob.proyectiles[0];
  assert.equal(p.tipo, 'cohete'); assert.ok(Math.abs(p.y - 1.2) < 0.01);
  const fx = -Math.sin(yo.e.rumbo), fz = -Math.cos(yo.e.rumbo);
  const evs = [];
  for (let k = 0; k < 60 && enfrente.e.mareo <= 0; k++) {
    evs.push(...ob.paso(DT, cs, true));
    if (ob.proyectiles[0]) { // siempre sobre la recta de salida: el vector desde quien lo lanzó es paralelo a su rumbo
      const dx = ob.proyectiles[0].x - yo.e.x, dz = ob.proyectiles[0].z - yo.e.z;
      assert.ok(Math.abs(dx * fz - dz * fx) < 1e-6, 'va en línea recta');
    }
  }
  assert.ok(enfrente.e.mareo > 0, 'le pegó al de enfrente');
  assert.equal(yo.e.mareo, 0);
  const pego = evs.filter((e) => e.que === 'pego');
  assert.equal(pego.length, 1); assert.equal(pego[0].quien, 1); assert.equal(pego[0].objeto, 'cohete');
});

test('cohete: no dobla hacia quien va adelante en otro lado de la pista; se apaga a los 110 m; con lanzador veloz va 1,3 veces más rápido', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 1 });
  const yo = corredor(pista, 100, -4.5, 0, 100), otroLado = corredor(pista, 140, 4.5, 0, 140);
  const cs = [yo, otroLado, corredor(pista, 800, 0, 0, 1), corredor(pista, 900, 0, 0, 2), corredor(pista, 1000, 0, 0, 3)];
  ob.paso(DT, cs, true); ob.dar(0, 'cohete'); ob.usar(0); ob.paso(DT, cs, true);
  const p = ob.proyectiles[0], x0 = p.x, z0 = p.z;
  correr(ob, cs, 1);
  assert.equal(otroLado.e.mareo, 0, 'no persigue: el que va del otro lado no se toca');
  assert.ok(Math.hypot(p.x - x0, p.z - z0) > 50 && Math.hypot(p.x - x0, p.z - z0) < 60, '55 m/s');
  correr(ob, cs, 1.2);
  assert.equal(ob.proyectiles.length, 0, 'se apagó a los 110 m');
  // lanzador a 60 m/s: 78 m/s
  const ob2 = crearObjetos(pista, { semilla: 1 });
  const rapido = corredor(pista, 50, 0, 60, 500);
  const cs2 = [rapido, corredor(pista, 800, 0, 0, 1), corredor(pista, 900, 0, 0, 2), corredor(pista, 1000, 0, 0, 3), corredor(pista, 1100, 0, 0, 4)];
  ob2.paso(DT, cs2, true); ob2.dar(0, 'cohete'); ob2.usar(0); ob2.paso(DT, cs2, true);
  const q = ob2.proyectiles[0], xq = q.x, zq = q.z;
  correr(ob2, cs2, 0.5);
  const d = Math.hypot(q.x - xq, q.z - zq);
  assert.ok(d > 35 && d < 43, `0,5 s a ~78 m/s (${d.toFixed(1)} m)`);
});

test('globo: se avienta en arco, en el aire no le pega a nadie y al caer (~22 m) salpica a todos en 3,5 m', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 2 });
  const yo = corredor(pista, 100, 0, 0, 100), cerca = corredor(pista, 110, 0, 0, 110), cae1 = corredor(pista, 122, -1.5, 0, 122), cae2 = corredor(pista, 123, 1.5, 0, 123);
  const cs = [yo, cerca, cae1, cae2, corredor(pista, 600, 0, 0, 1)];
  ob.paso(DT, cs, true); ob.dar(0, 'globo'); assert.equal(ob.usar(0), true);
  ob.paso(DT, cs, true);
  let alto = 0;
  const evs = [];
  for (let k = 0; k < 40 && ob.proyectiles.length; k++) { alto = Math.max(alto, ob.proyectiles[0].y); evs.push(...ob.paso(DT, cs, true)); }
  assert.ok(alto > 4, `sube en arco (${alto.toFixed(1)} m)`);
  assert.equal(cerca.e.mareo, 0, 'el de 10 m no se moja: el globo pasa por arriba');
  assert.ok(cae1.e.mareo > 0 && cae2.e.mareo > 0, 'salpica a los dos que están donde cae');
  assert.equal(ob.proyectiles.length, 0);
  const pego = evs.filter((e) => e.que === 'pego');
  assert.equal(pego.length, 2); assert.ok(pego.every((e) => e.objeto === 'globo' && e.texto.es.includes('globo')));
});

test('palomitas: quedan 4 m atrás; quien pasa se tambalea y se acaban; duran 30 s', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 3 });
  const yo = corredor(pista, 300, 0, 0, 400);
  const otro = corredor(pista, 100, 0, 0, 100);
  const cs = [yo, otro, corredor(pista, 600, 0, 0, 1), corredor(pista, 620, 0, 0, 2), corredor(pista, 640, 0, 0, 3)];
  ob.paso(DT, cs, true); ob.dar(0, 'palomitas'); assert.equal(ob.usar(0), true);
  ob.paso(DT, cs, true);
  assert.equal(ob.trampas.length, 1);
  const t = ob.trampas[0];
  assert.equal(t.tipo, 'palomitas');
  assert.ok(Math.abs(Math.hypot(t.x - yo.e.x, t.z - yo.e.z) - 4) < 0.05, 'a 4 m');
  assert.ok(t.z > yo.e.z, 'atrás (el rumbo es norte = −z)');
  poner(otro, t.x, t.z);
  const evs = ob.paso(DT, cs, true);
  assert.ok(otro.e.mareo > 0);
  assert.equal(ob.trampas.length, 0);
  assert.equal(evs.filter((e) => e.que === 'pego').length, 1);
  // duran 30 s
  const ob2 = crearObjetos(pista, { semilla: 3 });
  const cs2 = [corredor(pista, 300, 0, 0, 400), ...cs.slice(1)];
  ob2.paso(DT, cs2, true); ob2.dar(0, 'palomitas'); ob2.usar(0);
  correr(ob2, cs2, 29); assert.equal(ob2.trampas.length, 1);
  correr(ob2, cs2, 2); assert.equal(ob2.trampas.length, 0);
});

test('chile turbo y sombrilla: ponen turbo 1,6 y escudo 8; chile avisa a la persona', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 4 });
  const cs = [corredor(pista, 140, 0, 20, 140), corredor(pista, 150, 0, 20, 150), corredor(pista, 160, 0, 0, 160), corredor(pista, 170, 0, 0, 170), corredor(pista, 180, 0, 0, 180)];
  ob.paso(DT, cs, true);
  ob.dar(0, 'chile'); ob.dar(1, 'sombrilla');
  assert.equal(ob.usar(0), true); assert.equal(ob.usar(1), true);
  const evs = ob.paso(DT, cs, true);
  assert.equal(cs[0].e.turbo, 1.6);
  assert.equal(cs[1].e.escudo, 8);
  assert.equal(evs.filter((e) => e.que === 'turbo').length, 1);
  assert.equal(evs.find((e) => e.que === 'turbo').texto.es, '¡Ay, qué chile! Turbo.');
  assert.equal(evs.length, 1, 'el escudo de un rival no avisa');
});

test('confeti: nube de 4 m de radio 4 m atrás, marea a quien pasa una vez por visita y dura 25 s', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 6 });
  const yo = corredor(pista, 300, 0, 0, 400), otro = corredor(pista, 100, 0, 0, 100);
  const cs = [yo, otro, corredor(pista, 600, 0, 0, 1), corredor(pista, 620, 0, 0, 2), corredor(pista, 640, 0, 0, 3)];
  ob.paso(DT, cs, true); ob.dar(0, 'confeti'); ob.usar(0); ob.paso(DT, cs, true);
  assert.equal(ob.trampas.length, 1);
  const t = ob.trampas[0];
  assert.equal(t.tipo, 'confeti');
  poner(otro, t.x + 3.5, t.z);          // dentro del radio de 4 m
  const evs = [];
  evs.push(...ob.paso(DT, cs, true));
  assert.ok(otro.e.mareo > 0);
  assert.equal(ob.trampas.length, 1, 'la nube sigue ahí');
  const m = otro.e.mareo;
  evs.push(...correr(ob, cs, 0.3));      // sigue dentro: no se le pega otra vez de inmediato
  assert.ok(otro.e.mareo <= m);
  assert.equal(evs.filter((e) => e.que === 'pego').length, 1);
  poner(otro, 0, 5000);
  correr(ob, cs, 24); assert.equal(ob.trampas.length, 1);
  correr(ob, cs, 1.5); assert.equal(ob.trampas.length, 0);
});

test('la sombrilla para un golpe: ni mareo ni evento de golpe, el escudo se gasta y avisa; el siguiente sí pega', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 8 });
  const yo = corredor(pista, 122, 0, 0, 122), rival = corredor(pista, 100, 0, 0, 100);
  const cs = [yo, rival, corredor(pista, 20, 0, 0, 1), corredor(pista, 30, 0, 0, 2), corredor(pista, 40, 0, 0, 3)];
  ob.paso(DT, cs, true);
  yo.e.escudo = 8;
  ob.dar(1, 'globo'); assert.equal(ob.usar(1), true);
  const evs = correr(ob, cs, 1.5);
  assert.equal(yo.e.mareo, 0);
  assert.equal(yo.e.escudo, 0);
  const esc = evs.filter((e) => e.que === 'escudo');
  assert.equal(esc.length, 1); assert.equal(esc[0].texto.es, '¡Tu sombrilla te cuidó!');
  assert.equal(evs.filter((e) => e.que === 'te-pego').length, 0);
  // sin escudo, el segundo sí pega y avisa
  poner(yo, yo.e.x, yo.e.z);
  ob.dar(1, 'globo'); rival.progreso = 100; yo.progreso = 122;
  const q = pista.puntoEn(100); poner(rival, q.x, q.z); rival.e.rumbo = q.rumbo;
  poner(yo, q.x - Math.sin(q.rumbo) * 22, q.z - Math.cos(q.rumbo) * 22); // donde cae el globo
  ob.usar(1);
  const evs2 = correr(ob, cs, 1.5);
  assert.ok(yo.e.mareo > 0 || yo.e._mareoDur > 0);
  assert.equal(evs2.filter((e) => e.que === 'te-pego').length, 1);
  assert.ok(evs2.find((e) => e.que === 'te-pego').texto.es.includes('globo'));
});

test('quien lanza no se pega con lo suyo el primer segundo (después, sí)', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 9 });
  const yo = corredor(pista, 300, 0, 0, 400);
  const cs = [yo, corredor(pista, 600, 0, 0, 1), corredor(pista, 620, 0, 0, 2), corredor(pista, 640, 0, 0, 3), corredor(pista, 660, 0, 0, 4)];
  ob.paso(DT, cs, true); ob.dar(0, 'palomitas'); ob.usar(0); ob.paso(DT, cs, true);
  const t = ob.trampas[0];
  const mio = { x: yo.e.x, z: yo.e.z };
  poner(yo, t.x, t.z);
  correr(ob, cs, 0.5);
  assert.equal(yo.e.mareo, 0, 'el primer segundo no');
  assert.equal(ob.trampas.length, 1);
  poner(yo, mio.x, mio.z);
  correr(ob, cs, 0.6);
  poner(yo, t.x, t.z);
  const evs = ob.paso(DT, cs, true);
  assert.ok(yo.e.mareo > 0, 'pasado el primer segundo, sí');
  assert.equal(evs.filter((e) => e.que === 'te-pego' && e.quien === 0).length, 1);
});

test('ayuda a quien va atrás: el primero saca más palomitas, globos y sombrillas; el último, más cohetes y chiles', () => {
  const pista = pistaConCajas([100]);
  const ob = crearObjetos(pista, { semilla: 11 });
  const cuenta = { primero: {}, ultimo: {} };
  for (const k of OBJETOS) { cuenta.primero[k] = 0; cuenta.ultimo[k] = 0; }
  const N = 2500;
  for (const quien of ['primero', 'ultimo']) {
    const yo = corredor(pista, 100, 1.5, 0, quien === 'primero' ? 1000 : 1);
    const cs = [yo, corredor(pista, 500, 0, 0, 500), corredor(pista, 520, 0, 0, 400), corredor(pista, 540, 0, 0, 300), corredor(pista, 560, 0, 0, 200)];
    for (let k = 0; k < N; k++) { ob.reiniciar(); ob.paso(DT, cs, true); cuenta[quien][ob.inventario(0)]++; }
  }
  const frac = (q, ks) => ks.reduce((a, k) => a + cuenta[q][k], 0) / N;
  const delante = ['palomitas', 'globo', 'sombrilla'], detras = ['cohete', 'chile'];
  assert.ok(frac('primero', delante) > frac('ultimo', delante) + 0.2, 'el primero saca más de los defensivos');
  assert.ok(frac('ultimo', detras) > frac('primero', detras) + 0.2, 'el último saca más cohetes y chiles');
  const suma = (t) => OBJETOS.reduce((a, k) => a + t[k], 0);
  assert.ok(Math.abs(cuenta.ultimo.cohete / N - PESOS.ultimo.cohete / suma(PESOS.ultimo)) < 0.04, 'sigue la tabla');
  assert.ok(Math.abs(cuenta.primero.palomitas / N - PESOS.primero.palomitas / suma(PESOS.primero)) < 0.04);
});

test('con corriendo falso nadie agarra ni usa nada y nada se mueve', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 12 });
  const yo = corredor(pista, 100, 1.5, 0, 100);
  const cs = [yo, corredor(pista, 500, 0), corredor(pista, 510, 0), corredor(pista, 520, 0), corredor(pista, 530, 0)];
  assert.deepEqual(ob.paso(DT, cs, false), []);
  assert.equal(ob.inventario(0), null);
  assert.ok(ob.cajas.every((c) => c.activa));
  ob.dar(0, 'cohete');
  assert.equal(ob.usar(0), false);
  // se lanza con la carrera andando y luego se pausa: queda quieto
  ob.paso(DT, cs, true); assert.equal(ob.usar(0), true); ob.paso(DT, cs, true);
  const p = ob.proyectiles[0], x = p.x, z = p.z;
  for (let k = 0; k < 30; k++) ob.paso(DT, cs, false);
  assert.equal(p.x, x); assert.equal(p.z, z);
  // y la computadora no usa nada en la cuenta
  const ob2 = crearObjetos(pista, { semilla: 12 });
  ob2.paso(DT, cs, false);
  ob2.dar(1, 'sombrilla');
  for (let k = 0; k < 90; k++) ob2.paso(DT, cs, false);
  assert.equal(ob2.inventario(1), 'sombrilla');
});

test('la computadora usa lo que trae: sombrilla al momento; cohete si hay alguien adelante en su carril; palomitas al pasar 8 s', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 13 });
  const cs = [corredor(pista, 130, 0, 0, 130), corredor(pista, 150, 0, 0, 150), corredor(pista, 230, 0, 0, 230), corredor(pista, 300, 0, 0, 300), corredor(pista, 900, 0, 0, 900)];
  ob.paso(DT, cs, true);
  ob.dar(1, 'sombrilla'); ob.dar(2, 'cohete'); ob.dar(3, 'palomitas');
  correr(ob, cs, 0.9);
  assert.equal(ob.inventario(1), null); assert.equal(cs[1].e.escudo > 0, true);
  assert.equal(ob.inventario(2), null, 'el cohete salió: había alguien a menos de 80 m en su carril');
  // las palomitas sin nadie atrás se suelta a los 8 s
  assert.equal(ob.inventario(3), 'palomitas', 'sin nadie atrás a menos de 50 m todavía no');
  for (let t = 0; t < 9; t += DT) { ob.paso(DT, cs, true); cs[3].e.mareo = 0; } // aquí nadie corre la física: el tambaleo no se acaba solo

  assert.equal(ob.inventario(3), null);
  // chile en una recta
  const ob2 = crearObjetos(pista, { semilla: 13 });
  const cs2 = [corredor(pista, 100, 0, 0, 100), corredor(pista, 150, 0, 20, 150), corredor(pista, 230, 0, 0, 230), corredor(pista, 240, 0, 0, 240), corredor(pista, 250, 0, 0, 250)];
  ob2.paso(DT, cs2, true); ob2.dar(1, 'chile');
  correr(ob2, cs2, 3);
  assert.equal(ob2.inventario(1), null);
  assert.ok(cs2[1].e.turbo > 0, 'comió el chile en la recta');
});

test('la computadora no lanza después de terminar ni mareada', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 14 });
  const cs = [corredor(pista, 100, 0, 0, 100), corredor(pista, 150, 0, 0, 150), corredor(pista, 160, 0, 0, 160), corredor(pista, 170, 0, 0, 170), corredor(pista, 180, 0, 0, 180)];
  cs[1].termino = true;
  ob.paso(DT, cs, true); ob.dar(1, 'sombrilla');
  correr(ob, cs, 3);
  assert.equal(ob.inventario(1), 'sombrilla');
  cs[1].termino = false;
  correr(ob, cs, 1);
  assert.equal(ob.inventario(1), null);
});

test('carrera simulada en el óvalo (60 s): los rivales agarran y usan objetos y nadie queda con NaN', () => {
  const pista = pistaConCajas([60, 120, 200, 300, 760, 900, 1000]);
  const rivales = crearRivales(pista, { tipo: 'deportivo', semilla: 3, nivel: 0.6 });
  const ob = crearObjetos(pista, { semilla: 3 });
  const yo = crearEstado('deportivo', pista.salida);
  const estados = rivales.estados();
  const cs = [{ e: yo, progreso: 0 }, ...estados.map((e) => ({ e, progreso: 0, termino: false }))];
  const antes = new Array(cs.length).fill(null);
  let agarraron = 0, usaron = 0, golpes = 0;
  for (let k = 0; k < 60 * 30; k++) {
    rivales.paso(DT, yo, true);
    pasoFisica(yo, { acel: 0, freno: 0, giro: 0, mano: true }, DT, { cajas: pista.cajas, limites: pista.limites });
    cs[0].progreso = 0;
    for (let i = 1; i < cs.length; i++) { cs[i].progreso = rivales.autos[i - 1].progreso; cs[i].termino = rivales.autos[i - 1].termino; }
    const evs = ob.paso(DT, cs, true);
    golpes += evs.filter((e) => e.que === 'te-pego').length;
    for (let i = 1; i < cs.length; i++) {
      const ahora = ob.inventario(i);
      if (!antes[i] && ahora) agarraron++;
      if (antes[i] && !ahora) usaron++;
      antes[i] = ahora;
    }
    for (const c of cs) assert.ok(sinNaN(c.e), `estado con NaN en el cuadro ${k}`);
    for (const p of ob.proyectiles) assert.ok([p.x, p.y, p.z, p.rumbo].every(Number.isFinite));
    for (const t of ob.trampas) assert.ok([t.x, t.z].every(Number.isFinite));
  }
  assert.ok(agarraron >= 2, `agarraron ${agarraron}`);
  assert.ok(usaron >= 1, `usaron ${usaron}`);
  assert.ok(rivales.autos.every((a) => Number.isFinite(a.progreso) && Number.isFinite(a.x)));
  void golpes;
});

test('pistas nuevas con piñatitas (feria y rio-cascada)', (t) => {
  let hubo = 0;
  for (const id of ['feria', 'rio-cascada']) {
    let pista = null;
    try { pista = crearPista(id); } catch (err) { pista = null; }
    if (!pista || pista.id !== id || !Array.isArray(pista.cajasSorpresa) || !pista.cajasSorpresa.length) continue;
    hubo++;
    const ob = crearObjetos(pista, { semilla: 2 });
    assert.equal(ob.cajas.length, pista.cajasSorpresa.length);
    assert.ok(ob.cajas.every((c) => Number.isFinite(c.x) && Number.isFinite(c.z) && c.activa));
    // una carrera corta con rivales: agarran y usan, sin NaN
    const rivales = crearRivales(pista, { tipo: id === 'rio-cascada' ? 'lancha' : 'deportivo', semilla: 2 });
    const yo = crearEstado(id === 'rio-cascada' ? 'lancha' : 'deportivo', pista.salida);
    const cs = [{ e: yo, progreso: 0 }, ...rivales.estados().map((e) => ({ e, progreso: 0 }))];
    let agarraron = 0;
    for (let k = 0; k < 60 * 30; k++) {
      rivales.paso(DT, yo, true);
      for (let i = 1; i < cs.length; i++) cs[i].progreso = rivales.autos[i - 1].progreso;
      const antes = ob.inventario(1) || ob.inventario(2) || ob.inventario(3);
      ob.paso(DT, cs, true);
      if (!antes && (ob.inventario(1) || ob.inventario(2) || ob.inventario(3))) agarraron++;
      for (const c of cs) assert.ok(sinNaN(c.e), `${id}: NaN`);
    }
    assert.ok(agarraron >= 1, `${id}: alguien agarró una caja`);
  }
  if (!hubo) t.skip('las pistas nuevas todavía no traen cajasSorpresa');
});

test('entradas raras: sin lanzar ni NaN', () => {
  const pista = pistaConCajas();
  for (const p of [null, undefined, 5, 'x', {}, { cajasSorpresa: 'no' }, { cajasSorpresa: [null, { s: NaN, lado: 1 }, { s: 5 }] }]) {
    const ob = crearObjetos(p, null);
    assert.deepEqual(ob.paso(DT, null, true), []);
    assert.equal(ob.usar(0), false);
    assert.equal(ob.inventario(0), null);
    ob.reiniciar();
  }
  const ob = crearObjetos(pista, { semilla: NaN, cantidad: 'muchos' });
  for (const cs of [null, undefined, [], [null, null], [{}, { e: null }, { e: { x: NaN, z: 0, rumbo: 0 } }], 'no']) {
    assert.ok(Array.isArray(ob.paso(DT, cs, true)));
  }
  for (const i of [-1, 99, NaN, 'a', null, undefined, 1.5]) { assert.equal(ob.usar(i), false); assert.equal(ob.inventario(i), null); assert.equal(ob.dar(i, 'cohete'), false); }
  assert.equal(ob.dar(0, 'bazuca'), false);
  // estados con NaN no rompen a los demás
  const cs = [corredor(pista, 100, 0, 0, 100), corredor(pista, 105, 0, 0, 105), corredor(pista, 90, 0, 0, 90), corredor(pista, 80, 0, 0, 80), corredor(pista, 70, 0, 0, 70)];
  ob.paso(DT, cs, true);
  cs[2].e.x = NaN; cs[3].e.v = NaN; cs[4].progreso = NaN;
  ob.dar(0, 'globo'); ob.dar(1, 'cohete'); ob.usar(0); ob.usar(1);
  for (const dt of [-1, 0, NaN, Infinity, 1e9, 0.5, DT]) {
    for (let k = 0; k < 20; k++) ob.paso(dt, cs, true);
    for (const c of [cs[0], cs[1]]) assert.ok(sinNaN(c.e), `dt=${dt}`);
    for (const p of ob.proyectiles) assert.ok([p.x, p.y, p.z, p.rumbo].every(Number.isFinite));
  }
  assert.ok(ob.cajas.every((c) => Number.isFinite(c._t) && Number.isFinite(c.x)));
});

test('reiniciar: cajas activas, sin inventarios ni proyectiles ni trampas, mismos arreglos', () => {
  const pista = pistaConCajas();
  const ob = crearObjetos(pista, { semilla: 15 });
  const { cajas, proyectiles, trampas } = ob;
  const cs = [corredor(pista, 100, 1.5, 0, 100), corredor(pista, 500, 0, 0, 500), corredor(pista, 510, 0), corredor(pista, 520, 0), corredor(pista, 530, 0)];
  ob.paso(DT, cs, true);
  ob.dar(1, 'confeti'); ob.dar(2, 'globo'); ob.usar(1); ob.usar(2); ob.paso(DT, cs, true);
  assert.ok(ob.inventario(0)); assert.ok(trampas.length + proyectiles.length > 0);
  ob.reiniciar();
  assert.equal(ob.cajas, cajas); assert.equal(ob.proyectiles, proyectiles); assert.equal(ob.trampas, trampas);
  assert.ok(cajas.every((c) => c.activa));
  assert.equal(proyectiles.length, 0); assert.equal(trampas.length, 0);
  for (let i = 0; i < 5; i++) assert.equal(ob.inventario(i), null);
});

test('rendimiento: paso con 4 corredores y todo lleno tarda menos de 0,5 ms en promedio', () => {
  const pista = pistaConCajas([100, 200, 300, 760, 900, 1000]);
  const ob = crearObjetos(pista, { semilla: 16, cantidad: 3 });
  const cs = [corredor(pista, 100, 0, 30, 400), corredor(pista, 300, 0, 30, 300), corredor(pista, 500, 0, 30, 200), corredor(pista, 700, 0, 30, 100)];
  const mover = (k) => { for (let i = 0; i < 4; i++) { const q = pista.puntoEn(100 + i * 200 + (k % 40)); poner(cs[i], q.x, q.z); cs[i].e.rumbo = q.rumbo; } };
  ob.paso(DT, cs, true);
  const OB = ['cohete', 'globo', 'palomitas', 'confeti'];
  let total = 0, n = 0;
  for (let k = 0; k < 3000; k++) {
    mover(k);
    for (let i = 0; i < 4; i++) if (!ob.inventario(i)) ob.dar(i, OB[(k + i) % 4]);
    if (k % 3 === 0) ob.usar(k % 4);
    const t0 = performance.now();
    ob.paso(DT, cs, true);
    if (k >= 200) { total += performance.now() - t0; n++; }
    for (const c of cs) { c.e.mareo = 0; c.e.escudo = 0; }
  }
  const medio = total / n;
  assert.ok(medio < 0.5, `promedio ${medio.toFixed(3)} ms`);
});

test('los textos son amables y bilingües (nada de violencia)', () => {
  const pista = pistaConCajas();
  const todos = [];
  for (const objeto of ['cohete', 'globo', 'palomitas', 'confeti']) {
    for (const victima of [0, 1]) {
      const ob = crearObjetos(pista, { semilla: 1 });
      const yo = corredor(pista, victima ? 100 : 130, 0, 0, victima ? 100 : 130);
      const otro = corredor(pista, victima ? 130 : 100, 0, 0, victima ? 130 : 100);
      const cs = [yo, otro, corredor(pista, 20, 0, 0, 1), corredor(pista, 30, 0, 0, 2), corredor(pista, 40, 0, 0, 3)];
      ob.paso(DT, cs, true);
      ob.dar(victima ? 0 : 1, objeto);
      ob.usar(victima ? 0 : 1);
      ob.paso(DT, cs, true);
      if (ob.trampas.length) { const t = ob.trampas[0]; poner(victima ? otro : yo, t.x, t.z); }
      todos.push(...correr(ob, cs, 3));
    }
  }
  assert.ok(todos.length >= 6);
  for (const e of todos) {
    assert.ok(e.texto.es.length > 5 && e.texto.en.length > 5);
    assert.ok(!/destru|mata|arma|muert|bomba|misil|missile|weapon|kill|destroy|bomb/i.test(e.texto.es + ' ' + e.texto.en), e.texto.es);
  }
  void AJUSTES;
});
