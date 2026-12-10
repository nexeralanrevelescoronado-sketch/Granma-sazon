// Manejar por México: reglas de la calle (SPEC-manejo §4.2): semáforos, ALTO, velocidad y puntos de buen conductor.
// La ciudad de prueba se arma a mano aquí (no depende de js/manejo/ciudad.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { CICLO, colorSemaforo, crearArbitro } from '../js/manejo/reglas.js';

/**
 * Dos cruces en una calle que va de sur a norte (hacia −z):
 *  - 'sem' en (0,0) con semáforo: la línea de alto de quien va al norte está en z = 8, en el carril derecho (x de 0 a 4);
 *  - 'alt' en (0,−100) con ALTO: su línea está en z = −92.
 *  - zona de 40 km/h en todo; una zona chica de 60 junto a x = 200.
 */
function ciudadPrueba() {
  return {
    limite: 40,
    zonas: [{ x0: -50, z0: -300, x1: 50, z1: 300, limite: 40 }, { x0: 150, z0: -300, x1: 250, z1: 300, limite: 60 }],
    cruces: [{ id: 'sem', x: 0, z: 0, semaforo: true, alto: false, fase: 0 }, { id: 'alt', x: 0, z: -100, semaforo: false, alto: true, fase: 0 }],
    lineasAlto: [
      { cruce: 'sem', eje: 'ns', tipo: 'semaforo', x0: 0, z0: 8, x1: 4, z1: 8, dir: [0, -1] },
      { cruce: 'alt', eje: 'ns', tipo: 'alto', x0: 0, z0: -92, x1: 4, z1: -92, dir: [0, -1] },
    ],
  };
}
const pos = (x, z, v = 0) => ({ x, z, v });
const tipos = (ev) => ev.map((e) => e.tipo);

test('CICLO del SPEC', () => {
  assert.deepEqual({ ...CICLO }, { verde: 9, amarillo: 2.5, todoRojo: 1 });
});

test('colorSemaforo: arranca en verde, luego amarillo, luego rojo, y se repite', () => {
  const c = { fase: 0 };
  assert.equal(colorSemaforo(c, 'ns', 0), 'verde');
  assert.equal(colorSemaforo(c, 'ns', 8.99), 'verde');
  assert.equal(colorSemaforo(c, 'ns', 9), 'amarillo');
  assert.equal(colorSemaforo(c, 'ns', 11.49), 'amarillo');
  assert.equal(colorSemaforo(c, 'ns', 11.5), 'rojo');
  assert.equal(colorSemaforo(c, 'ns', 24.9), 'rojo');
  assert.equal(colorSemaforo(c, 'ns', 25), 'verde'); // el periodo completo son 25 s
  assert.equal(colorSemaforo(c, 'ns', 25 * 7 + 3), 'verde');
});

test('colorSemaforo: los dos ejes se alternan, nunca hay dos verdes y hay un momento con todo rojo', () => {
  const c = { fase: 0 }; let todoRojo = 0, verdesNS = 0, verdesEO = 0;
  for (let t = 0; t < 100; t += 0.05) {
    const a = colorSemaforo(c, 'ns', t), b = colorSemaforo(c, 'eo', t);
    if (a !== 'rojo') assert.equal(b, 'rojo', `t=${t} ns=${a} eo=${b}`);
    if (b !== 'rojo') assert.equal(a, 'rojo', `t=${t} ns=${a} eo=${b}`);
    if (a === 'rojo' && b === 'rojo') todoRojo++;
    if (a === 'verde') verdesNS++;
    if (b === 'verde') verdesEO++;
  }
  assert.ok(todoRojo > 0, 'hay un momento de todo en rojo');
  assert.ok(Math.abs(todoRojo * 0.05 - 2 * 4 * 1) < 0.5, `todo rojo ≈ 8 s en 100 s (${todoRojo * 0.05})`);
  assert.ok(Math.abs(verdesNS - verdesEO) < 4);
  // el eo arranca en rojo y se pone verde cuando el ns ya terminó
  assert.equal(colorSemaforo(c, 'eo', 0), 'rojo');
  assert.equal(colorSemaforo(c, 'eo', 12.4), 'rojo');
  assert.equal(colorSemaforo(c, 'eo', 12.5), 'verde');
  assert.equal(colorSemaforo(c, 'eo', 21.4), 'verde');
  assert.equal(colorSemaforo(c, 'eo', 21.5), 'amarillo');
});

test('colorSemaforo: el desfase `fase` hace que cada cruce cambie en otro momento', () => {
  const a = { fase: 0 }, b = { fase: 10 }, c = { fase: 17.3 };
  assert.equal(colorSemaforo(a, 'ns', 0), 'verde');
  assert.equal(colorSemaforo(b, 'ns', 0), 'amarillo'); // 10 s ya van en amarillo
  assert.equal(colorSemaforo(b, 'ns', 2), 'rojo');
  assert.equal(colorSemaforo(b, 'ns', 15), 'verde');
  // con muchas fases distintas no todos cambian a la vez
  const colores = new Set([0, 5, 10, 15, 20].map((f) => colorSemaforo({ fase: f }, 'ns', 3)));
  assert.ok(colores.size >= 2);
  assert.equal(colorSemaforo(c, 'ns', 0), colorSemaforo({}, 'ns', 17.3));
  // t negativo y fase negativa también funcionan
  assert.equal(colorSemaforo({ fase: -5 }, 'ns', 5), 'verde');
  assert.equal(colorSemaforo(a, 'ns', -1), colorSemaforo(a, 'ns', 24));
});

test('colorSemaforo: datos raros no rompen (NaN, undefined, cruce vacío)', () => {
  for (const t of [NaN, undefined, Infinity]) assert.ok(['verde', 'amarillo', 'rojo'].includes(colorSemaforo({ fase: NaN }, 'ns', t)));
  assert.ok(['verde', 'amarillo', 'rojo'].includes(colorSemaforo(undefined, 'eo', 3)));
  assert.ok(['verde', 'amarillo', 'rojo'].includes(colorSemaforo({}, 'xx', 3)));
});

test('árbitro: empieza con 100 puntos y el resumen cuadra', () => {
  const a = crearArbitro(ciudadPrueba());
  assert.equal(a.puntos(), 100);
  const r = a.resumen();
  assert.equal(r.puntos, 100); assert.deepEqual(r.infracciones, { semaforo: 0, alto: 0, velocidad: 0 });
  assert.ok(r.mensaje.es && r.mensaje.en);
});

test('semáforo en rojo: cruzar la línea resta 10 una sola vez, con texto amable bilingüe', () => {
  const a = crearArbitro(ciudadPrueba());
  const ev = a.revisar(pos(2, 10, 10), pos(2, 6, 10), 12, 0.1); // t = 12: el eje ns está en rojo
  assert.deepEqual(tipos(ev), ['semaforo']);
  assert.equal(ev[0].puntos, -10); assert.equal(ev[0].cruce, 'sem');
  assert.equal(ev[0].texto.es, '¡Uy, ese semáforo estaba en rojo! En rojo se espera.');
  assert.equal(ev[0].texto.en, 'Oops, that light was red! On red, we wait.');
  assert.equal(a.puntos(), 90);
  // el siguiente cuadro, ya del otro lado, no vuelve a restar
  assert.deepEqual(a.revisar(pos(2, 6, 10), pos(2, 2, 10), 12.1, 0.1), []);
  assert.equal(a.puntos(), 90);
  // aunque dé reversa y vuelva a cruzar enseguida, es la misma infracción
  assert.deepEqual(a.revisar(pos(2, 2, -3), pos(2, 9, -3), 12.5, 0.1), []);
  assert.deepEqual(a.revisar(pos(2, 9, 3), pos(2, 7, 3), 12.7, 0.1), []);
  assert.equal(a.puntos(), 90);
  assert.equal(a.resumen().infracciones.semaforo, 1);
});

test('semáforo: el texto no regaña (sin culpa ni palabras duras)', () => {
  const a = crearArbitro(ciudadPrueba());
  const textos = [
    a.revisar(pos(2, 10, 10), pos(2, 6, 10), 12, 0.1)[0].texto,
    a.revisar(pos(2, -85, 9), pos(2, -95, 9), 12, 0.1)[0].texto,
  ];
  for (const t of textos) for (const s of [t.es, t.en]) assert.ok(!/(culpa|mal|tonto|torpe|estúpid|stupid|bad|wrong|fault|shame)/i.test(s), s);
});

test('semáforo: en verde no se resta; en amarillo tampoco', () => {
  const a = crearArbitro(ciudadPrueba());
  assert.deepEqual(a.revisar(pos(2, 10, 12), pos(2, 6, 12), 3, 0.1), []);   // verde, sin haber esperado
  const b = crearArbitro(ciudadPrueba());
  assert.deepEqual(b.revisar(pos(2, 10, 12), pos(2, 6, 12), 10, 0.1), []);  // amarillo
  assert.equal(a.puntos(), 100); assert.equal(b.puntos(), 100);
});

test('semáforo: esperar el rojo parado y cruzar en verde da +1', () => {
  const a = crearArbitro(ciudadPrueba());
  a.revisar(pos(2, 20, 8), pos(2, 14, 2), 11.6, 0.1);
  // pierde 10 en otro cruce para poder ver el +1 (el tope es 100)
  a.revisar(pos(2, -85, 9), pos(2, -95, 9), 11.7, 0.1);
  const antes = a.puntos();
  for (let t = 12; t < 25; t += 0.5) a.revisar(pos(2, 11, 0), pos(2, 11, 0), t, 0.5); // parado, en rojo
  const ev = a.revisar(pos(2, 11, 1), pos(2, 7.5, 5), 26, 0.1); // t = 26: ya es verde
  assert.deepEqual(tipos(ev), ['buenSemaforo']);
  assert.equal(ev[0].puntos, 1); assert.equal(a.puntos(), antes + 1);
  assert.ok(ev[0].texto.es && ev[0].texto.en);
  assert.equal(a.resumen().aciertos.buenSemaforo, 1);
});

test('semáforo: cruzar en sentido contrario, por otro carril o lejos de la línea no cuenta', () => {
  const a = crearArbitro(ciudadPrueba());
  assert.deepEqual(a.revisar(pos(2, 6, 10), pos(2, 10, 10), 12, 0.1), [], 'en sentido contrario (saliendo)');
  assert.deepEqual(a.revisar(pos(-3, 10, 10), pos(-3, 6, 10), 12, 0.1), [], 'carril de al lado (x = −3)');
  assert.deepEqual(a.revisar(pos(2, 10, 10), pos(30, 10, 10), 12, 0.1), [], 'de lado, sin cruzar');
  assert.deepEqual(a.revisar(pos(2, 30, 10), pos(2, 20, 10), 12, 0.1), [], 'todavía antes de la línea');
  assert.equal(a.puntos(), 100);
});

test('semáforo: un paso largo (dt grande) que salta la línea también se detecta', () => {
  const a = crearArbitro(ciudadPrueba());
  const ev = a.revisar(pos(2, 20, 50), pos(2, -5, 50), 13, 0.5);
  assert.deepEqual(tipos(ev), ['semaforo']);
});

test('semáforo: usa la fase del cruce', () => {
  const ciudad = ciudadPrueba(); ciudad.cruces[0].fase = 12; // con t = 0 el ns ya va en rojo
  const a = crearArbitro(ciudad);
  assert.deepEqual(tipos(a.revisar(pos(2, 10, 10), pos(2, 6, 10), 0, 0.1)), ['semaforo']);
  const b = crearArbitro(ciudadPrueba()); // sin fase, a t = 0 es verde
  assert.deepEqual(b.revisar(pos(2, 10, 10), pos(2, 6, 10), 0, 0.1), []);
});

test('ALTO: no hacerlo resta 5 una sola vez', () => {
  const a = crearArbitro(ciudadPrueba());
  a.revisar(pos(2, -70, 12), pos(2, -80, 12), 1, 0.1);
  const ev = a.revisar(pos(2, -90, 12), pos(2, -94, 12), 1.5, 0.1);
  assert.deepEqual(tipos(ev), ['alto']);
  assert.equal(ev[0].puntos, -5); assert.equal(ev[0].cruce, 'alt');
  assert.match(ev[0].texto.es, /ALTO/); assert.match(ev[0].texto.en, /STOP/);
  assert.equal(a.puntos(), 95);
  assert.deepEqual(a.revisar(pos(2, -94, 12), pos(2, -100, 12), 2, 0.1), []);
  assert.equal(a.puntos(), 95);
});

test('ALTO: bajar a menos de 5 km/h en los 12 m antes de la línea cuenta como buen alto (+1)', () => {
  const a = crearArbitro(ciudadPrueba());
  a.revisar(pos(2, -60, 10), pos(2, -70, 8), 1, 0.1);
  a.revisar(pos(2, -70, 8), pos(2, -85, 0.5), 2, 0.1);   // 7 m antes de la línea, casi parado (1,8 km/h)
  const ev = a.revisar(pos(2, -85, 0.5), pos(2, -93, 3), 3, 0.1);
  assert.deepEqual(tipos(ev), ['buenAlto']);
  assert.equal(ev[0].puntos, 1);
  assert.equal(a.puntos(), 100, 'tope 100');
  assert.equal(a.resumen().aciertos.buenAlto, 1);
});

test('ALTO: haberse parado lejos (más de 12 m antes) no sirve', () => {
  const a = crearArbitro(ciudadPrueba());
  a.revisar(pos(2, -75, 0), pos(2, -75, 0), 1, 0.1);     // parado a 17 m
  a.revisar(pos(2, -75, 0), pos(2, -82, 9), 2, 0.1);     // 10 m antes pero ya a 32 km/h
  const ev = a.revisar(pos(2, -82, 9), pos(2, -95, 9), 3, 0.1);
  assert.deepEqual(tipos(ev), ['alto']);
});

test('ALTO: parar en una pasada no sirve para la siguiente (la memoria se reinicia)', () => {
  const a = crearArbitro(ciudadPrueba());
  a.revisar(pos(2, -85, 0), pos(2, -85, 0), 1, 0.1);
  assert.deepEqual(tipos(a.revisar(pos(2, -85, 0), pos(2, -95, 2), 2, 0.1)), ['buenAlto']);
  // se aleja, da la vuelta y lo vuelve a pasar rápido (pasaron más de 4 s)
  a.revisar(pos(2, -95, -5), pos(2, -60, 5), 10, 0.1);
  assert.deepEqual(tipos(a.revisar(pos(2, -85, 12), pos(2, -96, 12), 20, 0.1)), ['alto']);
});

test('ALTO: entrar a la línea en sentido contrario no cuenta', () => {
  const a = crearArbitro(ciudadPrueba());
  assert.deepEqual(a.revisar(pos(2, -95, 12), pos(2, -90, 12), 1, 0.1), []);
});

test('velocidad: más de 10 km/h arriba del límite por más de 2 s resta 3 y no vuelve a restar hasta bajar del límite', () => {
  const a = crearArbitro(ciudadPrueba());
  const kmh = (k) => k / 3.6;
  let puntos = 0, tiempo = 0, y = 150;
  const mover = (k, seg) => { // se avanza lejos de las líneas, en la zona de 40
    const evs = [];
    for (let i = 0; i < seg / 0.5; i++) { const p = pos(-30, y, kmh(k)); y -= 1; evs.push(...a.revisar(pos(-30, y + 1, kmh(k)), p, (tiempo += 0.5), 0.5)); }
    return evs;
  };
  assert.deepEqual(mover(48, 10), []);                                 // 48 km/h: solo 8 arriba, no cuenta
  assert.deepEqual(mover(55, 1.5), []);                                // pasa de 50 pero todavía no son 2 s
  let ev = mover(55, 1.5); puntos += ev.length;
  assert.deepEqual(tipos(ev), ['velocidad']);
  assert.equal(ev[0].puntos, -3); assert.match(ev[0].texto.es, /40 km\/h/); assert.match(ev[0].texto.en, /40 km\/h/);
  assert.equal(a.puntos(), 97);
  assert.deepEqual(mover(70, 10), []);                                 // sigue rápido: no vuelve a restar
  assert.deepEqual(mover(45, 5), []);                                  // baja de 50 pero no del límite: sigue sin restar
  assert.deepEqual(mover(55, 5), []);
  assert.equal(a.puntos(), 97);
  mover(35, 2);                                                        // baja del límite: se reinicia
  ev = mover(60, 3);
  assert.deepEqual(tipos(ev), ['velocidad']);
  assert.equal(a.puntos(), 94);
  assert.equal(a.resumen().infracciones.velocidad, 2);
});

test('velocidad: el límite sale de la zona (60 en la avenida) y limiteEn lo dice', () => {
  const a = crearArbitro(ciudadPrueba());
  assert.equal(a.limiteEn(0, 0), 40); assert.equal(a.limiteEn(200, 0), 60); assert.equal(a.limiteEn(1000, 1000), 40);
  let t = 0;
  for (let i = 0; i < 20; i++) assert.deepEqual(a.revisar(pos(200, 100 - i, 55 / 3.6), pos(200, 99 - i, 55 / 3.6), (t += 0.5), 0.5), []); // 55 km/h en zona de 60
  assert.equal(a.puntos(), 100);
  const b = crearArbitro({ limite: 30 }); assert.equal(b.limiteEn(0, 0), 30);
  assert.equal(crearArbitro({}).limiteEn(0, 0), 40);
});

test('si se juntan varias infracciones los puntos bajan sin pasar de 0 ni de 100', () => {
  const a = crearArbitro(ciudadPrueba());
  for (let i = 0; i < 30; i++) { // 30 ALTO sin hacer (cada vuelta pasa más de 4 s después de la anterior)
    a.revisar(pos(2, -85, 9), pos(2, -95, 9), 100 + i * 10, 0.1);
    a.revisar(pos(2, -95, 9), pos(2, -85, 9), 105 + i * 10, 0.1);
  }
  assert.equal(a.puntos(), 0);
  assert.equal(a.resumen().estrellas, 0);
  const b = crearArbitro(ciudadPrueba());
  b.revisar(pos(2, -85, 0), pos(2, -85, 0), 1, 0.1); b.revisar(pos(2, -85, 0), pos(2, -95, 1), 2, 0.1);
  assert.equal(b.puntos(), 100); assert.equal(b.resumen().estrellas, 3);
});

test('estadoPrevio nulo o el mismo objeto que se muta: usa la posición del cuadro anterior', () => {
  const a = crearArbitro(ciudadPrueba());
  const e = { x: 2, z: 10, v: 10 };
  assert.deepEqual(a.revisar(null, e, 12, 0.1), []);
  e.z = 6;
  assert.deepEqual(tipos(a.revisar(e, e, 12.1, 0.1)), ['semaforo']);
  e.z = 2;
  assert.deepEqual(a.revisar(undefined, e, 12.2, 0.1), []);
});

test('robustez: ciudades vacías o raras y estados con NaN no lanzan errores ni dan NaN', () => {
  for (const ciudad of [undefined, null, {}, { lineasAlto: [null, { x0: NaN }], cruces: 7, zonas: [{}, null] }]) {
    const a = crearArbitro(ciudad);
    assert.deepEqual(a.revisar(pos(0, 0), pos(0, -5), 1, 0.1), []);
    assert.deepEqual(a.revisar(pos(NaN, 0), pos(0, NaN), NaN, NaN), []);
    assert.deepEqual(a.revisar(undefined, undefined, 1, 1), []);
    assert.equal(a.puntos(), 100);
  }
  const a = crearArbitro(ciudadPrueba());
  assert.deepEqual(a.revisar({ x: NaN, z: 10, v: 3 }, { x: 2, z: 10, v: NaN }, 12, NaN), []); // previo roto: usa lo que recuerda
  assert.deepEqual(tipos(a.revisar({ x: NaN, z: 10, v: 3 }, { x: 2, z: 6, v: NaN }, 12, NaN)), ['semaforo']);
  assert.ok(Number.isFinite(a.puntos()));
});
