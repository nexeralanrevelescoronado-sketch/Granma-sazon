// Manejar por México: el minimapa (SPEC-manejo-minimapa). Cuentas del mapa (qué se dibuja, cómo se gira, la orilla) y que la vista lo monte.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { planoDe, vista, anguloVehiculo, enOrilla, tramosCerca, RADIO_LUGAR } from '../js/manejo/minimapa.js';
import { crearPista } from '../js/manejo/pista.js';
import { crearMar } from '../js/manejo/mar.js';
import { crearCiudad } from '../js/manejo/ciudad.js';

const cerca = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('con el frente arriba, lo que está delante del vehículo queda arriba en el mapa, mire a donde mire', () => {
  for (const r of [0, 0.7, Math.PI / 2, 2.4, -1.1, Math.PI]) {
    const v = vista({ tam: 100, radio: 100, cx: 10, cz: 20, rumbo: r, girar: true });
    const [x, y] = v.a(10 - Math.sin(r) * 50, 20 - Math.cos(r) * 50);  // 50 m adelante
    assert.ok(cerca(x, 50, 1e-6) && cerca(y, 25, 1e-6), `rumbo ${r}: (${x.toFixed(2)}, ${y.toFixed(2)})`);
    const [xd, yd] = v.a(10 + Math.cos(r) * 50, 20 - Math.sin(r) * 50); // 50 m a la derecha
    assert.ok(cerca(xd, 75) && cerca(yd, 50), `a la derecha, rumbo ${r}: (${xd.toFixed(2)}, ${yd.toFixed(2)})`);
  }
  assert.equal(anguloVehiculo(1.2, true), 0, 'con el frente arriba la flecha siempre apunta arriba');
});

test('con «reducir movimiento» el mapa no gira: el norte arriba y la flecha gira', () => {
  const v = vista({ tam: 100, radio: 100, cx: 0, cz: 0, rumbo: 1.3, girar: false });
  assert.equal(v.giro, 0);
  const [x, y] = v.a(0, -50);
  assert.ok(cerca(x, 50) && cerca(y, 25), 'el norte (−z) queda arriba');
  // flecha: 0 = arriba, a favor del reloj; rumbo π/2 mira al oeste (−x): la flecha apunta a la izquierda
  const a = anguloVehiculo(Math.PI / 2, false);
  assert.ok(cerca(Math.sin(a), -1) && cerca(-Math.cos(a), 0), `rumbo π/2 → flecha a la izquierda (${a})`);
});

test('un destino lejos se pone en la orilla, del lado en que está; uno cerca queda donde está', () => {
  const dentro = enOrilla(60, 40, 50, 8);
  assert.deepEqual([dentro.x, dentro.y, dentro.fuera], [60, 40, false]);
  const fuera = enOrilla(50, -200, 50, 8);
  assert.ok(fuera.fuera && cerca(fuera.x, 50) && cerca(fuera.y, 8), `arriba, en la orilla (${fuera.x}, ${fuera.y})`);
  assert.ok(cerca(fuera.ang, 0), 'queda hacia arriba');
  const der = enOrilla(400, 50, 50, 8);
  assert.ok(der.fuera && cerca(der.x, 92) && cerca(der.ang, Math.PI / 2), 'a la derecha');
});

test('cada lugar dice qué dibujar: calles en la ciudad, la pista completa y las islas en el mar', () => {
  const ciudad = planoDe(crearCiudad({ semilla: 3 }).datos || crearCiudad({ semilla: 3 }));
  assert.equal(ciudad.tipo, 'ciudad');
  assert.ok(ciudad.calles.length > 4, `la ciudad trae sus calles (${ciudad.calles.length})`);
  assert.equal(ciudad.radio, RADIO_LUGAR.ciudad);
  assert.equal(ciudad.entero, false, 'en la ciudad el mapa sigue al vehículo');

  const p = crearPista('curvas');
  const pista = planoDe(p.datos || p);
  assert.equal(pista.tipo, 'pista');
  assert.ok(pista.entero && pista.centro, 'la pista se ve completa');
  const t = pista.trazo;
  for (let i = 0; i < t.length; i += 2) {
    const d = Math.hypot(t[i] - pista.centro.x, t[i + 1] - pista.centro.z);
    assert.ok(d <= pista.radio, `todo el circuito cabe en el mapa (punto ${i / 2}: ${d.toFixed(1)} > ${pista.radio.toFixed(1)})`);
  }

  const m = crearMar();
  const mar = planoDe(m.datos || m);
  assert.equal(mar.tipo, 'mar');
  assert.ok(mar.islas.length >= 2, `el mar trae sus lugares como islas (${mar.islas.length})`);
  assert.equal(mar.radio, RADIO_LUGAR.mar);

  const nada = planoDe(null);
  assert.equal(nada.tipo, 'ciudad', 'sin datos no truena');
});

test('de una carretera larga solo se dibuja el pedazo cercano, en tramos seguidos', () => {
  const trazo = new Float32Array(2 * 2001);
  for (let i = 0; i <= 2000; i++) { trazo[2 * i] = 0; trazo[2 * i + 1] = -i * 5; } // 10 km hacia el norte
  const tr = tramosCerca(trazo, 0, -5000, 200);
  assert.equal(tr.length, 1, 'un solo tramo');
  const zs = []; for (let i = 1; i < tr[0].length; i += 2) zs.push(tr[0][i]);
  assert.ok(Math.max(...zs) <= -5000 + 305 && Math.min(...zs) >= -5000 - 305, `solo lo cercano (${Math.min(...zs)} a ${Math.max(...zs)})`);
  assert.ok(tr[0].length / 2 < 130, `pocos puntos (${tr[0].length / 2})`);
});

test('la vista monta el minimapa en Manejar, sin estorbar y sin animar', () => {
  const v = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  assert.match(v, /montarMinimapa\(/, 'Manejar monta el minimapa');
  assert.match(v, /minimapa\.cuadro\(jugando\)/, 'se dibuja en cada cuadro');
  assert.match(v, /minimapa\.destruir\(\)/, 'se limpia al salir');
  assert.match(v, /emoji: '📦'/, 'marca el mandado');
  assert.match(v, /emoji: '🏁'/, 'marca la meta de la carretera');
  const m = readFileSync(new URL('../js/vistas/manejo-minimapa.js', import.meta.url), 'utf8');
  assert.match(m, /aria-hidden/, 'es solo de apoyo: los lectores de pantalla no lo leen');
  assert.match(m, /Math\.min\(2,/, 'el lienzo no pasa de 2× de densidad');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  const bloque = css.slice(css.indexOf('.mj-minimapa{'), css.indexOf('.mj-minimapa{') + 600);
  assert.match(bloque, /pointer-events:none/, 'no roba los toques');
  assert.doesNotMatch(bloque, /transition|animation/, 'no se anima');
});

test('de noche el minimapa se oscurece para no deslumbrar, debajo de los destinos y la flecha', () => {
  const m = readFileSync(new URL('../js/vistas/manejo-minimapa.js', import.meta.url), 'utf8');
  const i = m.indexOf('escena.ambiente'), r = m.indexOf('for (const r of rivales()'), f = m.indexOf('flechita(cx');
  assert.ok(i > 0, 'lee si es de noche de la escena');
  assert.ok(i < r && i < f, 'la sombra va antes de los rivales, los destinos y la flecha');
  assert.match(m.slice(i, r), /rgba\(14,18,38,/, 'una capa azul oscura');
});
