// Barranca de Huentitán (js/barranca/): las tres rutas, la marcha con resistencia y escalada, el mundo 3D (mallas válidas y presupuesto)
// y las cámaras. Lo que se ve en el navegador lo revisa scripts/qa-barranca.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { validar } from '../js/camino/mallas.js';
import { RUTAS, rutaPorId, perfil, tipoPendiente, crearMarcha, pasoMarcha, teletransportar, cercano, muestrasAltitud, ENERGIA_PARA_AGARRAR } from '../js/barranca/ruta.js';
import { armarMundo, terreno, franja, excursionista, pose, rioZ, RIO, puntoExtendido, ANTES } from '../js/barranca/mundo.js';
import { camaraTercera, camaraPrimera, direccion, difRumbo } from '../js/barranca/escena.js';

const DT = 1 / 30;
const correr = (st, pf, entrada, seg) => { for (let t = 0; t < seg; t += DT) pasoMarcha(st, pf, typeof entrada === 'function' ? entrada(st) : entrada, DT); return st; };

test('rutas: las tres del spec, con nombre en los dos idiomas, y sus perfiles bajan y (las vías) vuelven a subir', () => {
  assert.deepEqual(RUTAS.map((r) => r.id), ['empedrado', 'vias', 'rio']);
  for (const r of RUTAS) { assert.ok(r.nombre.es && r.nombre.en && r.corto.es && r.corto.en, r.id); assert.equal(rutaPorId(r.id), r); }
  assert.equal(rutaPorId('nada'), null);
  const vias = perfil(rutaPorId('vias'));
  assert.ok(vias.sBajo > 100 && vias.sBajo < vias.largo - 100, 'las vías bajan y luego suben');
  assert.ok(vias.tramos.some((t) => t.tipo === 'empinado' && t.grados > 35) && vias.tramos.some((t) => t.tipo === 'plano'), 'hay descansos y tramos parados (>35°)');
  const rio = perfil(rutaPorId('rio'));
  assert.ok(rio.minY < -120 && rio.sBajo >= rio.largo - 1, 'el descenso al río termina abajo');
  assert.equal(tipoPendiente(15), 'plano'); assert.equal(tipoPendiente(-28), 'cuesta'); assert.equal(tipoPendiente(40), 'empinado');
  const m = muestrasAltitud(vias, 30);
  assert.equal(m.length, 30); assert.equal(m[0].s, 0); assert.ok(Math.abs(m[29].s - vias.largo) < 1e-6);
});

test('marcha: caminar avanza; en la orilla de un tramo parado se detiene y avisa; con «Subir escalando» trepa gastando resistencia', () => {
  const pf = perfil(rutaPorId('vias')), emp = pf.tramos.find((t) => t.tipo === 'empinado' && t.grados > 0);
  const st = crearMarcha(0);
  correr(st, pf, { avanza: 1 }, 2);
  assert.ok(st.s > 2 && st.estado === 'caminando');
  teletransportar(st, pf, emp.s0 - 2);
  correr(st, pf, { avanza: 1 }, 3);
  assert.ok(st.s <= emp.s0 + 1e-6 && st.borde && st.borde.sube, 'se queda en la orilla con el aviso');
  pasoMarcha(st, pf, { avanza: 1, escalar: true }, DT);
  const e0 = st.energia;
  correr(st, pf, { avanza: 1 }, 4);
  assert.ok(st.escalando && st.s > emp.s0 + 2, 'trepa');
  assert.ok(st.energia < e0 && st.esfuerzo > 0, 'escalar gasta resistencia y marca esfuerzo');
});

test('marcha: con la resistencia en cero se suelta, resbala al descanso de abajo y solo se agarra otra vez al 40 %', () => {
  const pf = perfil(rutaPorId('vias')), emp = pf.tramos.find((t) => t.tipo === 'empinado' && t.grados > 0);
  const st = crearMarcha(0);
  teletransportar(st, pf, emp.s0 + 3); st.energia = 0.02;
  correr(st, pf, { avanza: 1, agarrar: true }, 2);
  assert.ok(st.soltado, 'se soltó');
  for (let t = 0; t < 6 && st.resbalando; t += DT) pasoMarcha(st, pf, { avanza: 0 }, DT);
  assert.ok(Math.abs(st.s - emp.s0) < 1e-6 && !st.resbalando, 'descansa en la orilla de abajo');
  assert.ok(st.soltado && st.energia < ENERGIA_PARA_AGARRAR);
  pasoMarcha(st, pf, { avanza: 1, agarrar: true }, DT);
  assert.ok(!st.escalando && st.soltado, 'antes del 40 % no se puede agarrar');
  correr(st, pf, { avanza: 0 }, 4);
  assert.ok(st.energia >= ENERGIA_PARA_AGARRAR && !st.soltado, 'descansando se recupera');
});

test('marcha: trotar de bajada cuesta frenar (inercia) y trotar gasta; quieto se recupera; teletransportar reinicia la velocidad', () => {
  const pf = perfil(rutaPorId('empedrado'));
  const st = crearMarcha(0);
  correr(st, pf, { avanza: 1, trotar: true }, 4);
  assert.ok(st.estado === 'trotando' && st.energia < 1);
  pasoMarcha(st, pf, { avanza: 0 }, DT);
  assert.ok(Math.abs(st.v) > 0.5, 'sigue de largo un momento');
  const e = st.energia; correr(st, pf, { avanza: 0 }, 3);
  assert.ok(st.energia > e && Math.abs(st.v) < 0.05);
  st.v = 2; teletransportar(st, pf, 50);
  assert.equal(st.v, 0); assert.equal(st.s, 50);
});

test('marcha: un bot que avanza y se agarra en las orillas termina las tres rutas sin caerse', () => {
  for (const r of RUTAS) {
    const pf = perfil(r), st = crearMarcha(0);
    let t = 0, caidas = 0;
    while (st.s < pf.largo - 0.01 && t < 900) {
      const antes = st.soltado;
      const cansado = st.energia < 0.25 && !st.escalando;
      pasoMarcha(st, pf, { avanza: cansado ? 0 : 1, agarrar: !!st.borde || st.escalando }, DT);
      if (!antes && st.soltado) caidas++;
      t += DT;
    }
    assert.ok(st.s >= pf.largo - 0.01, `${r.id}: llega al final (${t.toFixed(0)} s)`);
    assert.equal(caidas, 0, `${r.id}: sin soltarse`);
  }
});

test('mundo: mallas válidas, presupuesto de triángulos por calidad y el terreno no tapa ninguna ruta', () => {
  const pres = { 0: 160000, 2: 220000 };
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal });
    let tri = 0;
    for (const p of w.piezas) { assert.deepEqual(validar(p.malla), [], `calidad ${cal}`); tri += p.malla.idx.length / 3; assert.ok(['solido', 'agua'].includes(p.programa)); }
    assert.ok(tri < pres[cal], `calidad ${cal}: ${tri} triángulos`);
    assert.ok(w.piezas.length <= 20, 'pocas llamadas de dibujo');
  }
  // el terreno (hasta con la malla gruesa de 14 m: se revisa la superficie de sus triángulos, no solo los vértices) queda debajo del piso
  // de cada ruta en todo el ancho de la vía
  for (const celda of [10, 14]) {
    const T = terreno({ celda }), n = Math.round(1400 / celda) + 1, x0 = 40 - 700, z0 = -60 - 700;
    const sup = (x, z) => { // altura de la malla del terreno en (x, z), igual que la dibuja la tarjeta (dos triángulos por celda)
      const fi = (x - x0) / celda, fj = (z - z0) / celda, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, w = fj - j;
      const H = (a, b) => T.pos[((j + b) * n + (i + a)) * 3 + 1];
      return u + w <= 1 ? H(0, 0) + (H(1, 0) - H(0, 0)) * u + (H(0, 1) - H(0, 0)) * w : H(1, 1) + (H(0, 1) - H(1, 1)) * (1 - u) + (H(1, 0) - H(1, 1)) * (1 - w);
    };
    for (const pf of armarMundo({ calidad: 0 }).perfiles) for (let s = 0; s <= pf.largo; s += 1) for (const u of [-1.6, 0, 1.6]) {
      const q = pf.puntoEn(s, {}), h = q.rumbo * Math.PI / 180, x = q.x + Math.cos(h) * u, z = q.z + Math.sin(h) * u;
      assert.ok(sup(x, z) < q.y - 0.05, `${pf.id} s ${s} u ${u} celda ${celda}: terreno ${sup(x, z).toFixed(2)} vía ${q.y.toFixed(2)}`);
    }
  }
});

test('mundo: el río corre por el fondo, pasa junto al final de la vereda, y hay piso antes del inicio de cada ruta', () => {
  const rio = armarMundo({ calidad: 0 }).perfiles.find((p) => p.id === 'rio'), fin = rio.puntoEn(rio.largo, {});
  assert.ok(Math.abs(fin.z - rioZ(fin.x)) < RIO.ancho, 'la vereda llega al río');
  assert.ok(fin.y > RIO.y, 'el final queda arriba del agua');
  for (const pf of armarMundo({ calidad: 0 }).perfiles) {
    const m = franja(pf), q0 = pf.puntoEn(0, {}), atras = puntoExtendido(pf, -ANTES, {});
    assert.ok(Math.abs(Math.hypot(atras.x - q0.x, atras.z - q0.z) - ANTES) < 1e-6 && atras.y === q0.y, `${pf.id}: el piso sigue derecho hacia atrás`);
    let hayAtras = false;
    for (let i = 0; i < m.pos.length; i += 3) if (Math.hypot(m.pos[i] - atras.x, m.pos[i + 2] - atras.z) < 1) { hayAtras = true; break; }
    assert.ok(hayAtras, `${pf.id}: la franja empieza ${ANTES} m antes`);
  }
});

test('excursionista: partes válidas con mochila; la pose no balancea con «reducir movimiento» y al escalar sube los brazos', () => {
  const f = excursionista();
  for (const k of ['torso', 'piernaI', 'piernaD', 'brazoI', 'brazoD']) assert.deepEqual(validar(f[k].malla), [], k);
  const quieta = pose('caminando', 1.2, 0, true), anda = pose('caminando', 1.2, 0, false);
  assert.equal(quieta.piernaI, 0); assert.notEqual(anda.piernaI, 0);
  const sube = pose('escalando', 0, 40, false);
  assert.ok(sube.brazoI > 2 && sube.inclina < 0, 'brazos arriba e inclinada hacia la pared');
});

test('cámaras: la tercera persona orbita a la distancia pedida y nunca entra en la ladera; la primera va a la altura de los ojos', () => {
  const p = { x: 0, y: 0, z: 0 };
  for (const yaw of [0, 90, 180, 270]) {
    const c = camaraTercera(p, yaw, 20, 5);
    const d = Math.hypot(c.ojo[0] - c.mira[0], c.ojo[1] - c.mira[1], c.ojo[2] - c.mira[2]);
    assert.ok(Math.abs(d - 5) < 1e-9, `distancia ${yaw}`);
    const dir = direccion(yaw, 0); assert.ok((c.mira[0] - c.ojo[0]) * dir[0] + (c.mira[2] - c.ojo[2]) * dir[2] > 0, 'mira hacia el rumbo');
  }
  const alta = camaraTercera(p, 0, 0, 5, () => 10);
  assert.ok(alta.ojo[1] >= 10.5, 'sube por encima del terreno');
  const ojo = camaraPrimera(p, 0, 0, 30, false);
  assert.equal(ojo.ojo[1], 1.6); assert.ok(ojo.mira[1] > ojo.ojo[1], 'al subir de frente mira hacia arriba de la pendiente');
  assert.equal(difRumbo(350, 10), 20); assert.equal(difRumbo(10, 350), -20);
  assert.ok(cercano(perfil(rutaPorId('vias')), 60, 200).d < 1);
});
