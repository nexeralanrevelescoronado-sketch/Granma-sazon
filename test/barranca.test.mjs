// Barranca de Huentitán (js/barranca/): las tres rutas, la marcha con resistencia y escalada, el mundo 3D (mallas válidas y presupuesto)
// y las cámaras. Lo que se ve en el navegador lo revisa scripts/qa-barranca.mjs.
import test from 'node:test'; import assert from 'node:assert/strict';
import { validar } from '../js/camino/mallas.js';
import { RUTAS, rutaPorId, perfil, tipoPendiente, crearMarcha, pasoMarcha, teletransportar, cercano, muestrasAltitud, ENERGIA_PARA_AGARRAR } from '../js/barranca/ruta.js';
import { armarMundo, terreno, terrenoLejano, franja, excursionista, pose, rioZ, rioY, RIO, CERCA, puntoExtendido, ANTES, cordillera, rioReal, alturaRelieve, alturaMundo, viasReal, franjaReal, corteReal, empedradoVias, ADOQUINES_HASTA } from '../js/barranca/mundo.js';
import { FUENTE, REJILLA, RUTAS_RELIEVE } from '../js/barranca/relieve-datos.js';
import { MAT, validarExtras, RECORTADOS } from '../js/barranca/material.js';
import { Constructor, arbol, copa, macolla, roca, tubo, cajaIrregular, azar } from '../js/barranca/vegetal.js';
import { camaraTercera, camaraPrimera, direccion, difRumbo } from '../js/barranca/escena.js';

const DT = 1 / 30;
const correr = (st, pf, entrada, seg) => { for (let t = 0; t < seg; t += DT) pasoMarcha(st, pf, typeof entrada === 'function' ? entrada(st) : entrada, DT); return st; };

test('rutas: las tres del spec, con nombre en los dos idiomas; el empedrado y el río bajan y Las Vías se suben hasta el borde', () => {
  assert.deepEqual(RUTAS.map((r) => r.id), ['empedrado', 'vias', 'rio']);
  for (const r of RUTAS) { assert.ok(r.nombre.es && r.nombre.en && r.corto.es && r.corto.en, r.id); assert.equal(rutaPorId(r.id), r); }
  assert.equal(rutaPorId('nada'), null);
  const vias = perfil(rutaPorId('vias'));
  assert.ok(vias.sBajo < 1 && vias.ys[vias.n] - vias.ys[0] > 100 && Math.abs(vias.ys[vias.n]) < 1, 'Las Vías se suben desde abajo hasta el borde (y = 0)');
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

test('marcha: un bot que avanza, recupera el aliento antes de cada tramo parado y se agarra en las orillas termina las tres rutas sin caerse', () => {
  for (const r of RUTAS) {
    const pf = perfil(r), st = crearMarcha(0);
    let t = 0, caidas = 0;
    while (st.s < pf.largo - 0.01 && t < 900) {
      const antes = st.soltado;
      // como una persona: descansa si va muy cansada y, antes de cada tramo parado, recupera el aliento (Las Vías tienen varios seguidos)
      const cansado = !st.escalando && (st.energia < 0.25 || (!!st.borde && st.energia < 0.9));
      pasoMarcha(st, pf, { avanza: cansado ? 0 : 1, agarrar: !!st.borde || st.escalando }, DT);
      if (!antes && st.soltado) caidas++;
      t += DT;
    }
    assert.ok(st.s >= pf.largo - 0.01, `${r.id}: llega al final (${t.toFixed(0)} s)`);
    assert.equal(caidas, 0, `${r.id}: sin soltarse`);
  }
});

test('mundo: mallas válidas (con mat, ao y uv), presupuesto de triángulos y de llamadas de dibujo por calidad', () => {
  const pres = { 0: 230000, 2: 360000 };
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal });
    let tri = 0;
    for (const p of w.piezas) {
      assert.deepEqual(validar(p.malla), [], `calidad ${cal}`); assert.deepEqual(validarExtras(p.malla), [], `calidad ${cal}: extras`);
      assert.ok(p.malla.mat && p.malla.ao, 'con el mundo realista todas las mallas llevan mat y ao');
      tri += p.malla.idx.length / 3; assert.ok(['solido', 'agua'].includes(p.programa));
    }
    assert.ok(tri <= pres[cal], `calidad ${cal}: ${tri} triángulos`);
    assert.ok(w.piezas.length <= 28, `calidad ${cal}: ${w.piezas.length} llamadas de dibujo`);
  }
});

test('mundo: las hojas y el pasto son tarjetas aparte (doble: true, con uv 0..1); lo demás no lleva tarjetas', () => {
  const w = armarMundo({ calidad: 2 }), dobles = w.piezas.filter((p) => p.doble), vistos = new Set();
  assert.ok(dobles.length >= 2, 'hay piezas de tarjetas');
  for (const p of dobles) {
    const m = p.malla;
    assert.ok(m.uv && m.uv.length === 2 * (m.pos.length / 3), 'las tarjetas llevan uv');
    for (let i = 0; i < m.uv.length; i++) assert.ok(m.uv[i] >= 0 && m.uv[i] <= 1);
    for (const k of m.mat) { assert.ok(RECORTADOS.includes(k), `material ${k} en una tarjeta`); vistos.add(k); }
  }
  assert.ok(vistos.has(MAT.HOJA) && vistos.has(MAT.PASTO), 'hay hojas y pasto');
  for (const p of w.piezas.filter((q) => !q.doble)) for (const k of p.malla.mat) assert.ok(!RECORTADOS.includes(k), 'las piezas sólidas no llevan hojas ni pasto');
});

test('mundo: con realista:false sale el mundo de antes (sin tarjetas, sin materiales)', () => {
  const w = armarMundo({ calidad: 2, realista: false });
  for (const p of w.piezas) { assert.deepEqual(validar(p.malla), []); assert.ok(!p.doble && !p.malla.uv && !p.malla.mat, 'plan B sin tarjetas'); }
  assert.ok(w.piezas.length <= 28);
});

test('mundo: los rieles son de acero oxidado con perfil: ACERO solo en la cara de arriba y OXIDO a los lados; durmientes y cunetas de concreto', () => {
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal });
    let acero = 0, oxido = 0, oxidoLado = 0, concreto = 0, empedrado = 0, terreno = 0;
    for (const { malla: m } of w.piezas) for (let i = 0; i < m.mat.length; i++) {
      const ny = m.nor[3 * i + 1];
      if (m.mat[i] === MAT.ACERO) { acero++; assert.ok(ny > 0.6, 'la cara de acero mira hacia arriba (aun en la pendiente)'); }
      else if (m.mat[i] === MAT.OXIDO) { oxido++; if (Math.abs(ny) < 0.5) oxidoLado++; }
      else if (m.mat[i] === MAT.CONCRETO) concreto++;
      else if (m.mat[i] === MAT.EMPEDRADO) empedrado++;
      else if (m.mat[i] === MAT.TERRENO) terreno++;
    }
    assert.ok(acero > 100 && oxido > acero && oxidoLado > 100, `calidad ${cal}: acero ${acero}, óxido ${oxido}, óxido de lado ${oxidoLado}`);
    assert.ok(concreto > 1000 && empedrado > 500 && terreno > 5000);   // Las Vías ya no son de grava: el piso entre los rieles es empedrado
  }
});

test('mundo: los triángulos miran hacia donde dicen sus normales (rieles, durmientes, piedras, terreno)', () => {
  const w = armarMundo({ calidad: 0 });
  for (const p of w.piezas.filter((q) => !q.doble)) {
    const m = p.malla; let mal = 0, tot = 0;
    for (let t = 0; t < m.idx.length; t += 3) {
      const a = m.idx[t], b = m.idx[t + 1], c = m.idx[t + 2];
      const ux = m.pos[3 * b] - m.pos[3 * a], uy = m.pos[3 * b + 1] - m.pos[3 * a + 1], uz = m.pos[3 * b + 2] - m.pos[3 * a + 2];
      const wx = m.pos[3 * c] - m.pos[3 * a], wy = m.pos[3 * c + 1] - m.pos[3 * a + 1], wz = m.pos[3 * c + 2] - m.pos[3 * a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
      if (Math.hypot(nx, ny, nz) < 1e-12) continue;
      tot++;
      if (nx * (m.nor[3 * a] + m.nor[3 * b] + m.nor[3 * c]) + ny * (m.nor[3 * a + 1] + m.nor[3 * b + 1] + m.nor[3 * c + 1]) + nz * (m.nor[3 * a + 2] + m.nor[3 * b + 2] + m.nor[3 * c + 2]) < 0) mal++;
    }
    assert.ok(mal / Math.max(1, tot) < 0.05, `pieza con ${mal} de ${tot} triángulos al revés`);
  }
});

test('vegetal: árboles retorcidos (verdes con hojas y secos sin ellas), tarjetas con uv, rocas deformadas y cajas irregulares', () => {
  const T = new Constructor(), H = new Constructor();
  arbol(T, H, { x: 0, y: 0, z: 0, alto: 6, semilla: 4, detalle: 2 });
  assert.ok(T.n > 50 && H.n > 100, 'el árbol verde tiene tronco, ramas y hojas');
  const T2 = new Constructor(), H2 = new Constructor();
  arbol(T2, H2, { x: 0, y: 0, z: 0, alto: 6, semilla: 4, detalle: 2, seco: true });
  assert.ok(T2.n > 50 && H2.n === 0, 'el árbol seco no lleva hojas');
  const mt = T.construir(), mh = H.construir();
  assert.deepEqual(validar(mt), []); assert.deepEqual(validar(mh), []);
  assert.ok(mt.mat.every((k) => k === MAT.CORTEZA) && mh.mat.every((k) => k === MAT.HOJA) && mh.uv);
  const G = new Constructor(); macolla(G, { x: 0, y: 0, z: 0, alto: 0.5, ancho: 0.4, n: 3, rnd: azar(1) });
  assert.ok(G.construir().mat.every((k) => k === MAT.PASTO));
  // la roca no es una esfera lisa: el radio cambia según la dirección
  const R = new Constructor(); roca(R, { x: 0, y: 0, z: 0, rx: 2, ry: 2, rz: 2, semilla: 3, nivel: 2 });
  const mr = R.construir(), radios = []; for (let i = 0; i < mr.pos.length; i += 3) radios.push(Math.hypot(mr.pos[i], mr.pos[i + 1] + 0.5, mr.pos[i + 2]));
  assert.ok(Math.max(...radios) - Math.min(...radios) > 0.5, 'roca deformada');
  assert.deepEqual(validar(mr), []);
  // caja irregular: sus esquinas no son perfectas (hay vértices fuera de la caja ideal)
  const C = new Constructor(); cajaIrregular(C, [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], { largo: 2, alto: 0.2, ancho: 0.3, semilla: 5, grieta: 1 });
  const mc = C.construir(); assert.deepEqual(validar(mc), []);
  const ys = new Set(); for (let i = 0; i < mc.pos.length; i += 3) if (mc.pos[i + 1] > 0.05) ys.add(mc.pos[i + 1].toFixed(3));
  assert.ok(ys.size > 8, 'el borde de arriba no es plano');
  const Tb = new Constructor(); tubo(Tb, [[0, 0, 0], [0, 1, 0], [0.3, 2, 0]], [0.2, 0.15, 0.05], 6, { mat: MAT.CORTEZA, tapaFin: true });
  assert.deepEqual(validar(Tb.construir()), []);
  const Co = new Constructor(); copa(Co, { c: [0, 2, 0], rx: 1, n: 10, rnd: azar(2) });
  assert.equal(Co.construir().uv.length, Co.n * 2);
});

test('mundo: cordillera y río realista válidos, con material y oclusión', () => {
  for (const m of [cordillera({ sectores: 60, anillos: 6 }), rioReal({ paso: 40 })]) { assert.deepEqual(validar(m), []); assert.deepEqual(validarExtras(m), []); assert.ok(m.mat && m.ao); }
  assert.ok(cordillera({ sectores: 60, anillos: 6 }).pos.some((v, i) => i % 3 === 1 && v > 150), 'montañas altas al horizonte');
});

test('mundo: el terreno queda debajo de cada ruta', () => {
  // el terreno (hasta con la malla gruesa de 14 m: se revisa la superficie de sus triángulos, no solo los vértices) queda debajo del piso
  // de cada ruta en todo el ancho de la vía
  for (const celda of [12, 16]) {
    const T = terreno({ celda }), n = Math.round(CERCA.lado / celda) + 1, x0 = CERCA.cx - CERCA.lado / 2, z0 = CERCA.cz - CERCA.lado / 2;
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
  assert.ok(fin.y > rioY(fin.x), 'el final queda arriba del agua');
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
  assert.ok(cercano(perfil(rutaPorId('vias')), 0, -150).d < 1);
});

test('relieve real (INEGI): rejilla completa, cañón de unos 500 m con el río al fondo, rutas trazadas sobre él y la fuente citada', () => {
  assert.match(FUENTE.es, /INEGI, Continuo de Elevaciones Mexicano 3\.0/); assert.match(FUENTE.en, /INEGI/);
  assert.equal(REJILLA.nx * REJILLA.nz > 20000, true);
  assert.ok(Math.abs(alturaRelieve(0, 0)) < 3, 'el inicio de Las Vías está en y = 0');
  const fondo = rioY(0);
  assert.ok(fondo < -450 && fondo > -560, `el río va ~500 m abajo (${fondo.toFixed(0)})`);
  assert.ok(alturaRelieve(0, rioZ(0)) < fondo + 6, 'el cauce está en lo más hondo');
  for (const r of RUTAS) {
    assert.deepEqual(r.tramos, RUTAS_RELIEVE[r.id].tramos, `${r.id}: la ruta del juego es la trazada sobre el relieve`);
    const pf = perfil(r);
    for (let s = 0; s <= pf.largo; s += 25) { const q = pf.puntoEn(s, {}); assert.ok(Math.abs(alturaRelieve(q.x, q.z) - q.y) < 30, `${r.id} s ${s}: sigue el relieve real (${(alturaRelieve(q.x, q.z) - q.y).toFixed(1)} m)`); }
  }
  const lejano = terrenoLejano({ celda: 80 });
  assert.deepEqual(validar(lejano), []);
  assert.ok(lejano.idx.length > 0 && lejano.pos.every(Number.isFinite), 'la otra pared del cañón y la meseta');
});

// ------------------------------------------------------------------------------------- barranca híbrida: instancias y escenario nuevo
/** Vértices de las piezas (no de reemplazo) con el material `mat`: [{ x, y, z, c: [r,g,b] }]. */
function verticesDe(w, mats) {
  const out = [];
  for (const p of w.piezas) {
    if (p.reemplazo) continue;
    const m = p.malla;
    for (let i = 0; i < m.mat.length; i++) if (mats.includes(m.mat[i])) out.push({ x: m.pos[3 * i], y: m.pos[3 * i + 1], z: m.pos[3 * i + 2], c: [m.col[3 * i], m.col[3 * i + 1], m.col[3 * i + 2]], mat: m.mat[i] });
  }
  return out;
}
/** Agrupa puntos que están a menos de `d` m entre sí (para contar puestos, descansos...). */
function grupos(pts, d) {
  const gs = [];
  for (const p of pts) {
    const cerca = gs.filter((g) => g.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < d));
    const nuevo = [p];
    for (const g of cerca) { nuevo.push(...g); gs.splice(gs.indexOf(g), 1); }
    gs.push(nuevo);
  }
  return gs;
}
const distRutas = (perfiles, x, z) => Math.min(...perfiles.map((pf) => cercano(pf, x, z, 1).d));
const ALTO_MODELO = { tambo: 0.9, matorral1: 1.2, matorral2: 1.0, roca: 0.8 };

test('mundo híbrido: las instancias (tambo, matorrales y roca) tienen formato válido, van sobre el terreno, fuera de las rutas y cada tipo trae su pieza de reemplazo', () => {
  const tope = { 0: { inst: 15, tri: 25000 }, 2: { inst: 37, tri: 60000 } };
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal });
    let total = 0;
    for (const tipo of Object.keys(ALTO_MODELO)) {
      const lista = w.instancias[tipo];
      assert.ok(Array.isArray(lista) && lista.length > 0, `calidad ${cal}: hay instancias de ${tipo}`);
      for (const o of lista) {
        for (const k of ['x', 'y', 'z', 'ry', 'e']) assert.ok(Number.isFinite(o[k]), `${tipo}.${k}`);
        assert.ok(o.e > 0.15 && o.e < 4, `${tipo}: escala ${o.e}`);
        assert.ok(Math.abs(o.y - alturaMundo(o.x, o.z)) < 0.3, `calidad ${cal} ${tipo}: sobre el terreno (${o.y.toFixed(2)} vs ${alturaMundo(o.x, o.z).toFixed(2)})`);
        assert.ok(distRutas(w.perfiles, o.x, o.z) > 2.4, `${tipo}: fuera de la franja de ±2,4 m de las rutas`);
      }
      // la pieza procedural de reemplazo: existe, es válida y cada instancia tiene su dibujo en el mismo lugar y a su altura
      const rep = w.piezas.filter((p) => p.reemplazo === tipo);
      assert.ok(rep.length >= 1, `calidad ${cal}: pieza de reemplazo de ${tipo}`);
      for (const p of rep) { assert.deepEqual(validar(p.malla), []); assert.deepEqual(validarExtras(p.malla), []); assert.equal(!!p.doble, tipo.startsWith('matorral'), `${tipo}: los matorrales son tarjetas`); }
      for (const o of lista) {
        let cerca = false, tope2 = -Infinity;
        for (const p of rep) for (let i = 0; i < p.malla.pos.length; i += 3) {
          const d = Math.hypot(p.malla.pos[i] - o.x, p.malla.pos[i + 2] - o.z);
          if (d < 0.45 * o.e * ALTO_MODELO[tipo] + 0.6) cerca = true;
          if (d < 0.32 * o.e + 0.02) tope2 = Math.max(tope2, p.malla.pos[i + 1] - o.y);
        }
        assert.ok(cerca, `${tipo}: la pieza procedural usa el mismo lugar`);
        if (tipo === 'tambo') assert.ok(Math.abs(tope2 - o.e * ALTO_MODELO.tambo) < 0.06, `tambo: misma altura que el modelo (${tope2.toFixed(2)} vs ${(o.e * ALTO_MODELO.tambo).toFixed(2)})`);
      }
      total += lista.length;
    }
    assert.ok(total <= tope[cal].inst, `calidad ${cal}: ${total} instancias`);
    assert.ok(total * 1600 <= tope[cal].tri, `calidad ${cal}: ${total * 1600} triángulos estimados en instancias`);
  }
  const b = armarMundo({ calidad: 2, realista: false });
  for (const t of Object.keys(ALTO_MODELO)) assert.deepEqual(b.instancias[t], [], 'el plan B no lleva instancias');
  assert.ok(b.piezas.every((p) => !p.reemplazo), 'ni piezas de reemplazo');
});

test('mundo híbrido: los tambos solo están en los descansos del Empedrado (a pares o en tríos, con su tabla) y a la altura del modelo', () => {
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal }), emp = w.perfiles.find((p) => p.id === 'empedrado');
    for (const o of w.instancias.tambo) assert.ok(cercano(emp, o.x, o.z, 1).d < 9 && distRutas(w.perfiles, o.x, o.z) > 3, 'junto al Empedrado, no en el camino');
    const gs = grupos(w.instancias.tambo, 4);
    assert.ok(gs.length >= 2 && gs.length <= 3, `calidad ${cal}: ${gs.length} descansos`);
    for (const g of gs) assert.ok(g.length >= 2, 'cada descanso lleva al menos dos tambos');
  }
});

test('mundo híbrido: los puestos de lámina, madera y lona amarilla están cerca de la cima de Las Vías, a un lado y fuera de la franja del camino', () => {
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal }), vias = w.perfiles.find((p) => p.id === 'vias');
    const cima = vias.puntoEn(vias.largo, {});
    const amarilla = verticesDe(w, [MAT.LONA]).filter((v) => v.c[0] > 0.45 && v.c[1] > 0.3 && v.c[2] < 0.2 && v.c[0] > v.c[2] * 3);
    assert.ok(amarilla.length > 40, `calidad ${cal}: lona amarilla (${amarilla.length})`);
    const ps = grupos(amarilla, 6);
    assert.ok(ps.length >= 2 && ps.length <= 3, `calidad ${cal}: ${ps.length} puestos`);
    for (const g of ps) {
      const c = { x: g.reduce((a, v) => a + v.x, 0) / g.length, z: g.reduce((a, v) => a + v.z, 0) / g.length };
      assert.ok(Math.hypot(c.x - cima.x, c.z - cima.z) < 25, 'cerca de la cima');
      assert.ok(Math.abs(g[0].y - cima.y) < 6, 'a la altura de la cima (y ≈ 0)');
      const d = cercano(vias, c.x, c.z, 1).d;
      assert.ok(d > 4 && d < 12, `a un lado de la vía (a ${d.toFixed(1)} m)`);
      // el puesto trae lámina y madera
      assert.ok(verticesDe(w, [MAT.LAMINA]).some((v) => Math.hypot(v.x - c.x, v.z - c.z) < 3), 'con lámina');
      assert.ok(verticesDe(w, [MAT.MADERA]).some((v) => Math.hypot(v.x - c.x, v.z - c.z) < 3), 'con madera');
    }
  }
});

test('mundo híbrido: barandales oxidados, malla ciclónica y descansos con lona oscura en el Empedrado; nada de lo nuevo toca la franja de ±2,4 m de ninguna ruta', () => {
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal }), emp = w.perfiles.find((p) => p.id === 'empedrado');
    const junto = (v, d) => cercano(emp, v.x, v.z, 1).d < d;
    // barandales: OXIDO (solo los rieles de Las Vías lo usan, lejos de aquí) y METAL junto al Empedrado
    const vias = w.perfiles.find((p) => p.id === 'vias'), fueraDeVias = (v) => cercano(vias, v.x, v.z, 1).d > 1.8;   // los rieles de Las Vías también son OXIDO
    const oxido = verticesDe(w, [MAT.OXIDO]).filter((v) => junto(v, 5) && fueraDeVias(v));
    assert.ok(oxido.length > 200, `calidad ${cal}: barandales oxidados (${oxido.length} vértices)`);
    assert.ok(grupos(oxido, 8).length >= 3, 'por tramos');
    // malla: tarjetas de MALLA con uv 0..1 por celda y postes de METAL
    const malla = w.piezas.filter((p) => p.malla.mat.some((k) => k === MAT.MALLA));
    assert.ok(malla.length >= 1 && malla.every((p) => p.doble && p.malla.uv), 'la malla va en una pieza de tarjetas');
    const mv = verticesDe(w, [MAT.MALLA]);
    assert.ok(mv.length >= 4 * 5 * 5 * 6 && mv.every((v) => junto(v, 4)), `malla junto al Empedrado (${mv.length} vértices)`);
    for (const p of malla) for (const u of p.malla.uv) assert.ok(u >= 0 && u <= 1);
    assert.ok(verticesDe(w, [MAT.METAL]).filter((v) => junto(v, 4) && fueraDeVias(v)).length > 60, 'postes de METAL');
    // descansos: lona oscura sobre postes de madera
    const oscura = verticesDe(w, [MAT.LONA]).filter((v) => v.c[0] < 0.3 && v.c[1] < 0.3 && junto(v, 12));
    assert.equal(grupos(oscura, 6).length, cal === 0 ? 2 : 3, `calidad ${cal}: descansos con lona oscura`);
    assert.ok(verticesDe(w, [MAT.MADERA]).filter((v) => junto(v, 12)).length > 100);
    // nada de lo nuevo toca el camino (franja de ±2,4 m): lona, lámina, madera, malla y los barandales y postes junto al Empedrado
    for (const v of [...verticesDe(w, [MAT.LONA, MAT.LAMINA, MAT.MADERA, MAT.MALLA]), ...oxido, ...verticesDe(w, [MAT.METAL]).filter((q) => junto(q, 4) && fueraDeVias(q))]) {
      assert.ok(distRutas(w.perfiles, v.x, v.z) > 2.4, `calidad ${cal}: material ${v.mat} a ${distRutas(w.perfiles, v.x, v.z).toFixed(2)} m del camino`);
    }
  }
});

test('mundo híbrido: nada flota (los pilotes y postes llegan al suelo) y lo nuevo funciona en el plan B (sin materiales ni tarjetas)', () => {
  const w = armarMundo({ calidad: 2 });
  // cada puesto y cada descanso (se ubican por su lona) tiene sus pilotes o postes metidos en el suelo: nada flota
  const lonas = verticesDe(w, [MAT.LONA]), madera = verticesDe(w, [MAT.MADERA]);
  const centros = grupos(lonas, 6).map((g) => ({ x: g.reduce((a, v) => a + v.x, 0) / g.length, z: g.reduce((a, v) => a + v.z, 0) / g.length }));
  assert.equal(centros.length, 6, 'tres puestos y tres descansos');
  for (const c of centros) {
    const metidos = madera.filter((v) => Math.hypot(v.x - c.x, v.z - c.z) < 2.4 && v.y < alturaMundo(v.x, v.z) - 0.05);
    assert.ok(metidos.length >= 16, `los postes llegan al suelo (${metidos.length} vértices bajo el terreno)`);
  }
  // plan B: más triángulos que sin lo nuevo no se puede medir, pero sí que las mallas son válidas, sin extras, y que hay lona amarilla y oscura por color
  for (const cal of [0, 2]) {
    const b = armarMundo({ calidad: cal, realista: false });
    let tri = 0;
    for (const p of b.piezas) { assert.deepEqual(validar(p.malla), []); tri += p.malla.idx.length / 3; assert.ok(!p.malla.mat && !p.malla.uv && !p.malla.ao); }
    const amarillo = b.piezas.some((p) => { const c = p.malla.col; for (let i = 0; i < c.length; i += 3) if (c[i] > 0.7 && c[i + 1] > 0.5 && c[i + 2] < 0.2) return true; return false; });
    assert.ok(amarillo, `calidad ${cal}: el plan B también lleva los puestos de lona amarilla`);
    assert.ok(tri <= 330000, `plan B calidad ${cal}: ${tri} triángulos`);
  }
});

test('mundo híbrido: presupuesto de triángulos de las piezas procedurales con lo nuevo (calidad 0 ≤ 230 mil, calidad 2 ≤ 360 mil) y llamadas de dibujo', () => {
  for (const [cal, tope] of [[0, 230000], [2, 360000]]) {
    const w = armarMundo({ calidad: cal });
    let tri = 0, reempl = 0;
    for (const p of w.piezas) { tri += p.malla.idx.length / 3; if (p.reemplazo) reempl += p.malla.idx.length / 3; }
    assert.ok(tri <= tope, `calidad ${cal}: ${tri} triángulos`);
    assert.ok(reempl > 0 && reempl < tri * 0.02, 'las piezas de reemplazo son una parte pequeña');
    assert.ok(w.piezas.length <= 28, `calidad ${cal}: ${w.piezas.length} llamadas de dibujo`);
  }
});

test('Las Vías: el piso entre los rieles es empedrado (no grava), con franjas de piedra a ras y guarnición de concreto a los lados', () => {
  const pf = armarMundo({ calidad: 0 }).perfiles.find((p) => p.id === 'vias');
  // el corte de la vía: del centro a la guarnición (1,4 m) todo es empedrado y su banda lleva el material EMPEDRADO; nada es grava
  const { nodos, bandas } = corteReal('vias');
  const centro = nodos.filter((n) => Math.abs(n.u) <= 1.4);
  assert.ok(centro.length >= 7 && centro.every((n) => n.zona === 'empvia'), 'todos los nodos del centro son empedrado');
  assert.ok(!nodos.some((n) => n.zona === 'grava') && !bandas.includes(MAT.GRAVA), 'ya no hay grava en el corte de la vía');
  nodos.forEach((n, k) => { if (k < nodos.length - 1 && Math.abs(n.u) < 1.4 && Math.abs(nodos[k + 1].u) < 1.4) assert.equal(bandas[k], MAT.EMPEDRADO, 'la banda del centro es de empedrado'); });
  // la guarnición queda por encima del empedrado y tiene su orilla redondeada (varios escalones de altura, no un solo corte)
  const lip = nodos.filter((n) => n.u > 1.4 && n.zona === 'lip');
  assert.ok(lip.length >= 4 && Math.max(...lip.map((n) => n.h)) > 0.2 && lip[0].h > 0.09 && lip[0].h < Math.max(...lip.map((n) => n.h)), 'la guarnición sube de a poco');
  // en el mundo armado, los vértices de la franja cerca del eje de la vía son EMPEDRADO y no hay GRAVA a menos de 1,3 m del centro
  for (const cal of [0, 2]) {
    const w = armarMundo({ calidad: cal }); let emp = 0, grava = 0;
    for (const { malla: m } of w.piezas) for (let i = 0; i < m.mat.length; i++) {
      const x = m.pos[3 * i], z = m.pos[3 * i + 2];
      if (m.mat[i] !== MAT.EMPEDRADO && m.mat[i] !== MAT.GRAVA) continue;
      const c = cercano(pf, x, z, 1.3);
      if (c.d > 1.3) continue;
      if (m.mat[i] === MAT.EMPEDRADO) emp++; else grava++;
    }
    assert.ok(emp > 300 && grava === 0, `calidad ${cal}: empedrado ${emp} y grava ${grava} cerca del eje de la vía`);
  }
});

test('Las Vías: adoquines 3D solo en el tramo cercano (más lejos es textura), a ras del piso y con vértices dentro de un tope por calidad', () => {
  const pf = armarMundo({ calidad: 0 }).perfiles.find((p) => p.id === 'vias');
  // topes: lo que había antes de este cambio (franja + piezas de la vía: 58 533 / 90 372 / 90 500 vértices) con a lo más 35 % más
  const topes = [79000, 122000, 122000], K = [0.55, 0.8, 1];
  for (const cal of [0, 1, 2]) {
    const f = franjaReal(pf, cal === 0 ? 1.6 : 1.1), v = viasReal(pf, K[cal], cal);
    const verts = [f, ...v.solidas].flat().reduce((a, m) => a + m.pos.length / 3, 0);
    assert.ok(verts <= topes[cal], `calidad ${cal}: ${verts} vértices en Las Vías (tope ${topes[cal]})`);
    for (const m of v.solidas) assert.deepEqual(validar(m), [], `calidad ${cal}`);
  }
  // los adoquines (MAT.PIEDRA o concreto liso) caen entre el inicio y el límite de su calidad, todos con la cara de arriba hacia arriba
  for (const cal of [0, 2]) {
    const { piedras } = empedradoVias(pf, K[cal], cal, azar(11));
    let n = 0, arriba = 0, lejos = 0;
    for (const m of piedras) for (let i = 0; i < m.mat.length; i++) {
      if (m.mat[i] !== MAT.PIEDRA) continue;
      n++; if (m.nor[3 * i + 1] > 0.2) arriba++;
      const c = cercano(pf, m.pos[3 * i], m.pos[3 * i + 2], 4); if ((c.i / pf.n) * pf.largo > ADOQUINES_HASTA[cal] + 2) lejos++;   // metros desde el inicio
    }
    assert.ok(n > 300 && arriba / n > 0.4, `calidad ${cal}: ${n} vértices de adoquín, ${arriba} miran hacia arriba`);
    assert.equal(lejos, 0, `calidad ${cal}: no hay adoquines más allá de ${ADOQUINES_HASTA[cal]} m`);
  }
  assert.ok(ADOQUINES_HASTA[0] < ADOQUINES_HASTA[1] && ADOQUINES_HASTA[1] <= ADOQUINES_HASTA[2], 'a menor calidad, menos adoquines 3D');
});
