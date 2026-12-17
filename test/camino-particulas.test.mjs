// Fase 3 del Camino: partículas (polvo en los pasos y hojas con el viento). Lógica pura en Node, más revisiones del código de la escena y del
// renderer para que no se rompa el piso de movimiento: nada en bucle propio, nada con «reducir movimiento», presupuesto por calidad.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { crearParticulas, viento, PRESUPUESTO, TOPE, DT_MAX, VEL_MIN_POLVO, VIDA_POLVO } from '../js/camino/particulas.js';
import { crearMundo, ANCHO, FONDO } from '../js/camino/mundo.js';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const leer = (r) => readFileSync(join(R, r), 'utf8');
const DT = 1 / 60;
const suelo = () => 0;
const CUPO2 = PRESUPUESTO[2];

const ctxBase = (o = {}) => ({ x: 0, z: 0, suelo, enAgua: false, escala: 1, t: 0, cupo: { ...CUPO2 }, polvoOk: true, hojasOk: false, arboles: null, ...o });
/** Camina a `vel` u/s en +x durante `seg` s. Devuelve el sistema y el contexto. */
function caminar(vel, seg, { sis = crearParticulas(), ctx = ctxBase(), cada } = {}) {
  for (let t = 0; t < seg - 1e-9; t += DT) { ctx.x += vel * DT; ctx.t += DT; sis.paso(DT, ctx); if (cada) cada(sis, ctx); }
  return { sis, ctx };
}
const vivos = (p) => Array.from({ length: p.n }, (_, i) => i);

test('Presupuesto por calidad: 0 = nada, 1 = solo polvo, 2 = polvo y hojas; nunca más del tope del arreglo', () => {
  assert.deepEqual(PRESUPUESTO[0], { polvo: 0, hojas: 0 }, 'en calidad 0 (aparato lento) no hay partículas');
  assert.equal(PRESUPUESTO[1].hojas, 0, 'en calidad 1 solo hay polvo');
  assert.ok(PRESUPUESTO[1].polvo > 0 && PRESUPUESTO[2].polvo >= PRESUPUESTO[1].polvo && PRESUPUESTO[2].hojas > 0);
  for (const c of PRESUPUESTO) { assert.ok(c.polvo <= TOPE.polvo && c.hojas <= TOPE.hojas); }
  assert.ok(TOPE.polvo + TOPE.hojas <= 64, 'unas pocas decenas de cuadritos en total: dos llamadas de dibujo y nada que pese');
});

test('Polvo: sale al caminar rápido, no al estar quieto ni a paso muy lento, y nunca sobre el agua', () => {
  const quieto = caminar(0, 2);
  assert.equal(quieto.sis.polvo.n, 0, 'quieto no levanta polvo');
  const lento = caminar(VEL_MIN_POLVO - 0.4, 2);
  assert.equal(lento.sis.polvo.n, 0, 'un paso muy lento no levanta polvo');
  const normal = caminar(8, 1);
  assert.ok(normal.sis.polvo.n >= 4, `al caminar sale polvo (${normal.sis.polvo.n})`);
  const agua = caminar(8, 2, { ctx: ctxBase({ enAgua: true }) });
  assert.equal(agua.sis.polvo.n, 0, 'sobre el agua no hay polvo');
  const sinPermiso = caminar(8, 2, { ctx: ctxBase({ polvoOk: false }) });
  assert.equal(sinPermiso.sis.polvo.n, 0, 'si la escena no lo permite (cámara de mapa) no nace');
});

test('Polvo: más rápido, más polvo; respeta el cupo y los valores son finitos y están en rango', () => {
  const a = caminar(3, 3), b = caminar(8, 3), c = caminar(14, 3);
  assert.ok(a.sis.polvo.n <= b.sis.polvo.n + 1 && b.sis.polvo.n <= c.sis.polvo.n + 1, 'más rápido nunca da menos');
  let max = 0;
  caminar(14, 5, { cada: (s) => { max = Math.max(max, s.polvo.n); for (const i of vivos(s.polvo)) for (const k of ['x', 'y', 'z', 'tam', 'alfa', 'ang']) assert.ok(Number.isFinite(s.polvo[k][i]), k); } });
  assert.ok(max <= CUPO2.polvo && max > 0, `nunca pasa del cupo (${max} de ${CUPO2.polvo})`);
  const baja = crearParticulas(), ctx = ctxBase({ cupo: { ...PRESUPUESTO[1] } });
  caminar(14, 5, { sis: baja, ctx });
  assert.ok(baja.polvo.n <= PRESUPUESTO[1].polvo, 'con calidad 1 usa el cupo de calidad 1');
});

test('Polvo: con el cupo en cero (calidad 0) no nace nada', () => {
  const { sis } = caminar(8, 3, { ctx: ctxBase({ cupo: { ...PRESUPUESTO[0] } }) });
  assert.equal(sis.polvo.n, 0);
});

test('Polvo: cada puff entra en un suspiro y se va largo, sin saltos; vive menos de un segundo; sale por detrás del paso', () => {
  const sis = crearParticulas(), ctx = ctxBase({ cupo: { polvo: 1, hojas: 0 } });
  const alfas = [], tams = [], xs = [];
  let nacio = false, xMono0 = null;
  for (let t = 0; t < 2.5; t += DT) {
    ctx.t += DT;
    if (t < 0.3) ctx.x += 8 * DT;                       // camina 0,3 s y se detiene
    sis.paso(DT, ctx);
    if (sis.polvo.n) { nacio = true; if (xMono0 === null) xMono0 = ctx.x; alfas.push(sis.polvo.alfa[0]); tams.push(sis.polvo.tam[0]); xs.push(sis.polvo.x[0]); }
  }
  assert.ok(nacio, 'nació uno');
  assert.ok(alfas.length * DT <= VIDA_POLVO[1] + 2 * DT, `vive menos de ${VIDA_POLVO[1]} s (vivió ${(alfas.length * DT).toFixed(2)})`);
  assert.equal(sis.polvo.n, 0, 'al final no queda ninguno');
  const pico = alfas.indexOf(Math.max(...alfas));
  assert.ok(Math.max(...alfas) <= 0.4 && Math.max(...alfas) > 0.1, 'sutil: nunca pasa de 0,4 de opacidad');
  for (let i = pico + 1; i < alfas.length; i++) assert.ok(alfas[i] <= alfas[i - 1] + 1e-9, 'después del pico solo baja');
  for (let i = 1; i < alfas.length; i++) assert.ok(Math.abs(alfas[i] - alfas[i - 1]) < 0.08, `sin saltos de opacidad (${Math.abs(alfas[i] - alfas[i - 1]).toFixed(3)})`);
  for (let i = 1; i < tams.length; i++) assert.ok(tams[i] >= tams[i - 1] - 1e-9, 'se abre, no se encoge');
  assert.ok(alfas[0] < 0.06, 'entra desde casi nada: no aparece de golpe');
  assert.ok(xs[0] < xMono0, 'nace detrás del monito');
  assert.ok(xs.at(-1) <= ctx.x + 0.05, 'nunca se adelanta al monito (el paso lo deja atrás)');
});

test('Polvo: un salto de posición (llegada, teletransporte) no es un paso y no dispara nada', () => {
  const sis = crearParticulas(), ctx = ctxBase();
  for (let i = 0; i < 30; i++) { ctx.t += DT; sis.paso(DT, ctx); }
  ctx.x = 120; sis.paso(DT, ctx);
  for (let i = 0; i < 30; i++) { ctx.t += DT; sis.paso(DT, ctx); }
  assert.equal(sis.polvo.n, 0);
});

test('Un cuadro larguísimo (pestaña dormida) se acota: no nace una nube de golpe y todo sigue en rango', () => {
  const sis = crearParticulas(), ctx = ctxBase({ hojasOk: true, arboles: Float32Array.of(5, 0, 0, 0.5) });
  for (let i = 0; i < 20; i++) { ctx.x += 8 * DT; sis.paso(DT, ctx); }
  const antes = sis.polvo.n;
  ctx.x += 8 * 30; sis.paso(30, ctx);            // medio minuto de golpe
  assert.ok(sis.polvo.n <= CUPO2.polvo && sis.polvo.n <= antes + 3, `no explota (${antes} → ${sis.polvo.n})`);
  assert.ok(DT_MAX <= 0.05);
  for (const i of vivos(sis.polvo)) assert.ok(sis.polvo.alfa[i] >= 0 && sis.polvo.alfa[i] <= 0.4);
});

const ARBOLES = Float32Array.from([6, 0, 0, 0.5, -7, 3, 0, 0.45, 9, -5, 0, 0.5, 40, 40, 0, 0.5]);
function conHojas(seg, ctxOpc = {}) {
  const sis = crearParticulas({ semilla: 7 }), ctx = ctxBase({ hojasOk: true, polvoOk: false, arboles: ARBOLES, ...ctxOpc });
  let max = 0, minDist = 1e9;
  for (let t = 0; t < seg; t += DT) {
    ctx.t += DT; sis.paso(DT, ctx);
    max = Math.max(max, sis.hojas.n);
    for (const i of vivos(sis.hojas)) minDist = Math.min(minDist, Math.hypot(sis.hojas.x[i] - ctx.x, sis.hojas.z[i] - ctx.z));
  }
  return { sis, ctx, max, minDist };
}

test('Hojas: salen de los árboles cercanos, pocas, y se desvanecen sin saltos', () => {
  const { max, sis } = conHojas(40);
  assert.ok(max >= 1 && max <= CUPO2.hojas, `hay hojas y no pasan del cupo (${max} de ${CUPO2.hojas})`);
  for (const i of vivos(sis.hojas)) { assert.ok(sis.hojas.alfa[i] >= 0 && sis.hojas.alfa[i] <= 0.9 + 1e-9); assert.ok(sis.hojas.tam[i] < 0.07, 'del tamaño de un grano de arroz'); }
  // seguimiento de una sola hoja (cupo 1): su opacidad sube, baja y nunca da un brinco
  const s1 = crearParticulas({ semilla: 3 }), ctx = ctxBase({ hojasOk: true, polvoOk: false, arboles: ARBOLES, cupo: { polvo: 0, hojas: 1 } });
  let prev = null, brinco = 0, vistas = 0;
  for (let t = 0; t < 60; t += DT) { ctx.t += DT; s1.paso(DT, ctx); if (s1.hojas.n === 1) { const a = s1.hojas.alfa[0]; if (prev !== null) brinco = Math.max(brinco, Math.abs(a - prev)); prev = a; vistas++; } else prev = null; }
  assert.ok(vistas > 100, 'la hoja vive un buen rato');
  assert.ok(brinco < 0.06, `sin brincos de opacidad (${brinco.toFixed(3)})`);
});

test('Hojas: no nacen sin permiso (cámara lejana, calidad baja, «ahorro»), ni sin árboles cerca, ni encima del monito', () => {
  assert.equal(conHojas(20, { hojasOk: false }).max, 0, 'sin permiso de la escena');
  assert.equal(conHojas(20, { cupo: { polvo: 0, hojas: 0 } }).max, 0, 'cupo 0');
  assert.equal(conHojas(20, { arboles: Float32Array.of(80, 80, 0, 0.5) }).max, 0, 'árboles lejos');
  assert.equal(conHojas(20, { arboles: null }).max, 0, 'sin árboles');
  const { minDist } = conHojas(60, { arboles: Float32Array.of(1, 0, 0, 0.5, 2, 1, 0, 0.5) });
  assert.ok(minDist === 1e9, 'árboles a menos de 3 u del monito no sueltan hojas (nunca le caen encima)');
});

test('Hojas: van con el viento (hacia donde van las nubes), bajan despacio y no se hunden en el suelo', () => {
  const v = [0, 0]; viento(0, v);
  for (let t = 0; t < 120; t += 0.5) { viento(t, v); assert.ok(v[0] > 0.1 && v[0] < 1.2, `soplo hacia +x y suave (${v[0].toFixed(2)})`); assert.ok(Math.abs(v[1]) < 0.3); }
  const a = [0, 0], b = [0, 0]; viento(12.5, a); viento(12.5, b); assert.deepEqual(a, b, 'solo depende del tiempo');
  const sis = crearParticulas({ semilla: 11 }), ctx = ctxBase({ hojasOk: true, polvoOk: false, arboles: Float32Array.of(8, 0, 0, 0.5), cupo: { polvo: 0, hojas: 1 } });
  let x0 = null, x1 = null, y0 = null, y1 = null, minY = 1e9;
  for (let t = 0; t < 40; t += DT) {
    ctx.t += DT; sis.paso(DT, ctx);
    if (sis.hojas.n === 1 && sis.hojas.edad[0] > 1.5) { if (x0 === null) { x0 = sis.hojas.x[0]; y0 = sis.hojas.y[0]; } x1 = sis.hojas.x[0]; y1 = sis.hojas.y[0]; minY = Math.min(minY, y1); }
    else if (x0 !== null && sis.hojas.n === 0) break;
  }
  assert.ok(x0 !== null && x1 > x0, 'avanza con el viento');
  assert.ok(y1 < y0, 'va bajando');
  assert.ok(minY >= -1e-6, 'nunca se hunde bajo el suelo');
});

test('Hojas: lejos del monito se desvanecen y desaparecen (no se quedan por todo el mapa)', () => {
  const sis = crearParticulas({ semilla: 5 }), ctx = ctxBase({ hojasOk: true, polvoOk: false, arboles: Float32Array.of(8, 0, 0, 0.5), cupo: { polvo: 0, hojas: 4 } });
  for (let t = 0; t < 12; t += DT) { ctx.t += DT; sis.paso(DT, ctx); }
  assert.ok(sis.hojas.n > 0);
  ctx.x = 400; ctx.arboles = null;   // el monito se va muy lejos (sin llegar a «saltar»: se mueve poco a poco no hace falta)
  sis.estado.tiene = false;
  for (let t = 0; t < 2; t += DT) { ctx.t += DT; sis.paso(DT, ctx); }
  assert.equal(sis.hojas.n, 0, 'todas se fueron');
});

test('Todo es repetible (misma semilla, mismo resultado) y limpiar() deja el sistema en blanco', () => {
  const f = () => { const { sis } = caminar(9, 2, { sis: crearParticulas({ semilla: 99 }), ctx: ctxBase({ hojasOk: true, arboles: ARBOLES }) }); return Array.from(sis.polvo.x.slice(0, sis.polvo.n)).concat(Array.from(sis.polvo.alfa.slice(0, sis.polvo.n))); };
  assert.deepEqual(f(), f());
  const { sis } = caminar(9, 2);
  assert.ok(sis.polvo.n > 0); sis.limpiar();
  assert.equal(sis.polvo.n + sis.hojas.n, 0);
  assert.equal(sis.estado.tiene, false);
});

test('El mundo ofrece los árboles con copa (x, z, y, alto) y todos caen dentro del mapa', async () => {
  const mapa = JSON.parse(leer('data/mapa-mexico.json')), base = JSON.parse(leer('scripts/datos/camino/base.json'));
  const mundo = crearMundo({ mapa, camino: { ruta: base.ruta, paradas: base.paradas.map((p) => ({ ...p, nivel: 'ruta' })) } });
  const a = mundo.arboles;
  assert.ok(a instanceof Float32Array && a.length >= 40 && a.length % 4 === 0, `hay árboles (${a.length / 4})`);
  for (let i = 0; i < a.length; i += 4) {
    assert.ok(Math.abs(a[i]) <= ANCHO / 2 + 1 && Math.abs(a[i + 1]) <= FONDO / 2 + 1, 'dentro del mapa');
    assert.ok(Number.isFinite(a[i + 2]) && a[i + 3] > 0.2 && a[i + 3] < 1.2, 'alto razonable');
  }
});

test('Código: sin reloj propio ni azar del navegador, y la escena respeta «reducir movimiento», la calidad y la pestaña oculta', () => {
  const p = leer('js/camino/particulas.js');
  for (const malo of ['Math.random', 'setTimeout', 'setInterval', 'requestAnimationFrame', 'document', 'window', 'performance.now', 'Date.now']) assert.ok(!p.includes(malo), `particulas.js no usa ${malo}`);
  const e = leer('js/camino/escena3d.js');
  assert.match(e, /if \(hPolvo && !reducir && nivelCal > 0\)/, 'las partículas solo existen con movimiento permitido y calidad ≥ 1');
  assert.match(e, /else if \(sisPart\.polvo\.n \|\| sisPart\.hojas\.n\) sisPart\.limpiar\(\)/, 'al apagarse se borran de golpe (no quedan a medio camino)');
  assert.match(e, /cupoPart\.hojas = ahorro \? 0 : cupo\.hojas/, 'con el modo ahorro no hay hojas');
  assert.match(e, /ctxPart\.polvoOk = sigue; ctxPart\.hojasOk = sigue && foco < DIST_MAX_CAMARA_HOJAS/, 'solo con la cámara que sigue al monito; las hojas solo de cerca');
  assert.match(e, /o\.haz = haz \|\| null/, 'la ficha reutilizable de objeto no arrastra un «haz» viejo a otro programa');
  const r = leer('js/camino/render.js');
  assert.match(r, /ob\.programa === 'particulas' \? P_PART/, 'el renderer tiene su pasada de partículas');
  assert.match(r, /function subirParticulas\(max\)/);
  assert.match(r, /gl\.bufferSubData\(gl\.ARRAY_BUFFER, 0, u\.subarray\(0, c \* 4 \* 20\)\)/, 'un solo bufferSubData por malla, sin crear buffers nuevos cada cuadro');
  const v = leer('js/vistas/camino.js');
  assert.ok(!/particulas/.test(v), 'la vista no sabe de partículas: todo vive en la escena');
});
