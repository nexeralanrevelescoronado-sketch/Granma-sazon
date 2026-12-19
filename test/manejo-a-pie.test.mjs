// A pie en Manejar (SPEC-manejo-a-pie): la excursionista maneja, se baja, camina o trota con el mismo control y vuelve a subir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearCiudad } from '../js/manejo/ciudad.js';
import { crearCarretera } from '../js/manejo/carretera.js';
import { crearTrafico } from '../js/manejo/trafico.js';
import { crearPeatones } from '../js/manejo/peatones.js';
import { crearEstado, VEHICULOS } from '../js/manejo/fisica.js';
import { crearPuente } from '../js/manejo/puente.js';
import { listoParaEntregar, } from '../js/manejo/mandados.js';
import { pasoCamaraAPie, crearCamaraManejo } from '../js/manejo/camara.js';
import { crearViajera, K } from '../js/camino/viajera.js';
import { m4 } from '../js/camino/mates.js';
import * as P from '../js/manejo/a-pie.js';

const leer = (r) => readFileSync(new URL(`../${r}`, import.meta.url), 'utf8');
const ent = (o = {}) => ({ acel: 0, freno: 0, giro: 0, trotar: false, ...o });
const correr = (c, e, seg, entorno = {}, dt = 1 / 60) => { for (let t = 0; t < seg - 1e-9; t += dt) P.paso(c, e, dt, entorno); return c; };
const cuerpoEn = (x = 0, z = 0, rumbo = 0) => Object.assign(P.crearCuerpoPie(), { x, z, rumbo, fase: 'pie', activo: true });
const ciudad = crearCiudad({ semilla: 7 });
const todosFinitos = (c) => ['x', 'y', 'z', 'rumbo', 'v', 'vx', 'vz'].every((k) => Number.isFinite(c[k]));

test('constantes: escala real de 1,72 m, 1,5 m/s caminando, 3,6 m/s trotando y un gesto de ≤ 1,3 s', () => {
  assert.equal(P.ESTATURA_M, 1.72);
  assert.equal(P.V_CAMINA, 1.5); assert.equal(P.V_TROTA, 3.6);
  assert.ok(P.DUR_GESTO <= 1.3 && P.DUR_FUNDIDO <= 0.3);
  assert.equal(P.DIST_SUBIR, 2.2);
  assert.deepEqual(P.TIPOS_PIE, ['deportivo', 'moto']);
  assert.ok(P.dibujaConductora('deportivo') && P.dibujaConductora('moto'));
  assert.ok(!P.dibujaConductora('lancha') && !P.dibujaConductora('motoagua'), 'en el mar no cambia nada');
});

test('caminar y trotar: 2 s a 1,5 y a 3,6 m/s hacia adelante; girar a la izquierda sube el rumbo', () => {
  const a = correr(cuerpoEn(), ent({ acel: 1 }), 2);
  assert.ok(Math.abs(-a.z - 3) / 3 < 0.06, `caminando avanzó ${-a.z}`);
  assert.ok(Math.abs(a.x) < 1e-6, 'rumbo 0 va a −z');
  const b = correr(cuerpoEn(), ent({ acel: 1, trotar: true }), 2);
  assert.ok(Math.abs(-b.z - 7.2) / 7.2 < 0.06, `trotando avanzó ${-b.z}`);
  assert.ok(b.trota);
  const c = correr(cuerpoEn(), ent({ giro: 1 }), 1);
  assert.ok(c.rumbo > 2, 'giro + = izquierda');
  const d = correr(cuerpoEn(0, 0, Math.PI / 2), ent({ acel: 1 }), 2);
  assert.ok(d.x < -2.8 && Math.abs(d.z) < 1e-6, 'con rumbo π/2 mira al oeste (−x)');
  const atras = correr(cuerpoEn(), ent({ freno: 1 }), 2);
  assert.ok(atras.z > 1.4 && atras.z < 1.7, 'hacia atrás despacito (0,8 m/s)');
});

test('sin NaN: entradas con basura, dt raro y dt enorme dejan todo finito', () => {
  const raros = [NaN, undefined, Infinity, -Infinity, null, 'x', 1e9];
  for (const v of raros) {
    const c = cuerpoEn(5, 5);
    for (const dt of [0, -1, NaN, 10, 0.1]) P.paso(c, { acel: v, freno: v, giro: v, trotar: v }, dt, { cajas: ciudad.cajas, limites: ciudad.limites });
    assert.ok(todosFinitos(c), `entrada ${String(v)}`);
  }
  const c = cuerpoEn(NaN, NaN); P.paso(c, ent({ acel: 1 }), 0.1, {}); assert.ok(todosFinitos(c));
  const f = cuerpoEn(0, 0); P.paso(f, null, 0.1, null); assert.ok(todosFinitos(f));
});

test('colisión: edificios, postes finitos, la orilla del mundo y el mar no se atraviesan', () => {
  const caja = { x0: -5, z0: -12, x1: 5, z1: -10 };
  const a = correr(cuerpoEn(0, 0), ent({ acel: 1, trotar: true }), 6, { cajas: [caja] });
  assert.ok(a.z >= caja.z1 + P.RADIO - 1e-6, `frente a la pared: z=${a.z}`);
  const poste = { x0: -0.1, z0: -6, x1: 0.1, z1: -5.8 }; // 0,2 m de ancho
  const b = correr(cuerpoEn(0, 0), ent({ acel: 1, trotar: true }), 4, { cajas: [poste] }, 0.1);
  assert.ok(b.z >= -5.8 + 0.2, `no atraviesa el poste de 0,2 m a dt=0,1 (z=${b.z})`);
  const lim = { x0: -10, z0: -10, x1: 10, z1: 10 };
  const c = correr(cuerpoEn(0, 0), ent({ acel: 1, trotar: true }), 10, { limites: lim });
  assert.ok(c.z >= -10 + P.RADIO - 1e-6);
  const agua = (x) => x > 4;
  const d = correr(cuerpoEn(0, 0, -Math.PI / 2), ent({ acel: 1, trotar: true }), 6, { agua });
  assert.ok(d.x <= 4 + 1e-6, `no entra al mar (x=${d.x})`);
  // desliza por la pared: pegada en diagonal sigue avanzando a lo largo
  const e = correr(cuerpoEn(0, 0, Math.PI / 4), ent({ acel: 1 }), 3, { cajas: [{ x0: -50, z0: -3, x1: 50, z1: -2 }] });
  assert.ok(e.x < -1, 'resbala a lo largo de la pared');
  // un edificio de verdad de la ciudad
  const b0 = ciudad.cajas.find((q) => q.x1 - q.x0 > 6 && q.z1 - q.z0 > 6);
  const f = correr(cuerpoEn(b0.x0 - 6, (b0.z0 + b0.z1) / 2, -Math.PI / 2), ent({ acel: 1, trotar: true }), 5, { cajas: ciudad.cajas });
  assert.ok(!(f.x > b0.x0 && f.x < b0.x1 && f.z > b0.z0 && f.z < b0.z1), 'no entra a un edificio de la ciudad');
});

test('puedeBajar: solo casi parado, solo carro y moto, y nunca en carrera, de pasajera, siguiendo o con pasajeras', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 });
  assert.equal(P.puedeBajar(e, 'deportivo', {}, {}).ok, true);
  assert.equal(P.puedeBajar(e, 'moto', {}, {}).ok, true);
  assert.equal(P.puedeBajar(e, 'lancha', {}, {}).motivo, 'tipo');
  assert.equal(P.puedeBajar(e, 'motoagua', {}, {}).ok, false);
  const rapido = { ...e, v: 8 };
  assert.equal(P.puedeBajar(rapido, 'deportivo', {}, {}).motivo, 'rapido');
  assert.equal(P.puedeBajar({ ...e, v: P.V_BAJAR }, 'deportivo', {}, {}).ok, true);
  assert.equal(P.puedeBajar({ ...e, v: P.V_BAJAR + 0.2 }, 'deportivo', {}, {}).ok, false);
  for (const k of ['carrera', 'montado', 'siguiendo', 'pasajeras', 'ocupado']) assert.equal(P.puedeBajar(e, 'deportivo', {}, { [k]: true }).motivo, 'contexto', k);
  assert.equal(P.puedeBajar({ ...e, v: NaN }, 'deportivo', {}, {}).ok, false, 'una velocidad rara no deja bajar');
});

test('puedeBajar: baja por la izquierda; si está bloqueada, por la derecha; si ambas, sin lugar', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 });
  const izq = P.puedeBajar(e, 'deportivo', {}, {});
  assert.ok(izq.x < -(VEHICULOS.deportivo.ancho / 2) && izq.lado === -1, `izquierda: x=${izq.x}`);
  const cajaIzq = { x0: izq.x - 0.5, z0: izq.z - 0.5, x1: izq.x + 0.5, z1: izq.z + 0.5 };
  const der = P.puedeBajar(e, 'deportivo', { cajas: [cajaIzq] }, {});
  assert.ok(der.ok && der.lado === 1 && der.x > 0.9, 'por la derecha');
  const cajaDer = { x0: der.x - 0.5, z0: der.z - 0.5, x1: der.x + 0.5, z1: der.z + 0.5 };
  assert.equal(P.puedeBajar(e, 'deportivo', { cajas: [cajaIzq, cajaDer] }, {}).motivo, 'sin-lugar');
  // con rumbo, el lado izquierdo gira con el vehículo (rumbo π/2 mira al oeste: su izquierda es el sur, +z)
  const o = crearEstado('deportivo', { x: 0, z: 0, rumbo: Math.PI / 2 });
  const r = P.puedeBajar(o, 'deportivo', {}, {});
  assert.ok(r.z > 0.9 && Math.abs(r.x) < 0.6, `rumbo π/2: izquierda es +z (${r.x}, ${r.z})`);
  // el mar no es lugar para bajar
  assert.equal(P.puedeBajar(e, 'deportivo', { agua: () => true }, {}).motivo, 'sin-lugar');
});

test('puedeSubir: a ≤ 2,2 m del rectángulo del vehículo sí; a 2,4 m no; solo a pie', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 });
  const A = VEHICULOS.deportivo.ancho / 2;
  assert.equal(P.puedeSubir(cuerpoEn(-(A + 2.1), 0), e, 'deportivo'), true);
  assert.equal(P.puedeSubir(cuerpoEn(-(A + 2.4), 0), e, 'deportivo'), false);
  assert.equal(P.puedeSubir(cuerpoEn(0, VEHICULOS.deportivo.largo / 2 + 2.1), e, 'deportivo'), true, 'por la cola también');
  const sentada = P.crearCuerpoPie();
  assert.equal(P.puedeSubir(sentada, e, 'deportivo'), false, 'manejando no hay subir');
});

test('el gesto de bajar y de subir dura ≤ 0,6 s (0,2 s con «reducir movimiento») y termina en la fase correcta', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 });
  const c = P.crearCuerpoPie();
  const lugar = P.puedeBajar(e, 'deportivo', {}, {});
  P.iniciarBajada(c, e, 'deportivo', lugar);
  assert.equal(c.fase, 'bajando'); assert.ok(c.activo);
  let t = 0; while (!P.avanzarGesto(c, 1 / 60, false) && t < 3) t += 1 / 60;
  assert.ok(t <= 0.62 && t > 0.5, `bajó en ${t.toFixed(2)} s`);
  assert.equal(c.fase, 'pie');
  P.iniciarSubida(c, e);
  assert.equal(c.fase, 'subiendo');
  t = 0; while (!P.avanzarGesto(c, 1 / 60, true) && t < 3) t += 1 / 60;
  assert.ok(t <= 0.22, `subió en ${t.toFixed(2)} s con reducir`);
  assert.equal(c.fase, 'vehiculo'); assert.ok(!c.activo);
  const f = P.alfasFundido('bajando', 0.25); assert.ok(f[0] > 0 && f[1] === 0, 'primero se va la sentada');
  const g = P.alfasFundido('bajando', 0.75); assert.ok(g[0] === 0 && g[1] > 0, 'luego aparece la de pie');
});

test('continuidad del gesto: al terminar de bajar, la pose del gesto coincide con la de pie (carro y moto, varios rumbos)', () => {
  for (const tipo of ['deportivo', 'moto']) for (const rumbo of [0, 1, -2.5]) {
    const e = crearEstado(tipo, { x: 3, z: -4, rumbo });
    const lugar = P.puedeBajar(e, tipo, {}, {});
    assert.ok(lugar.ok);
    const c = P.iniciarBajada(P.crearCuerpoPie(), e, tipo, lugar);
    const mVeh = m4.componer({ t: [e.x, 0, e.z], ry: e.rumbo }, new Float32Array(16));
    const v1 = crearViajera(), v2 = crearViajera();
    const anc = P.anclaAsiento(new Float32Array(16), mVeh, tipo, 1, lugar.lado);
    const pGesto = v1.pose(0, 0, { modo: P.modoPose(tipo), sube: 0 });
    const pie = P.matrizAPie(c, new Float32Array(16));
    const pPie = v2.pose(0, 0, { modo: 'pie', sube: 1 });
    for (let i = 0; i < pGesto.length; i++) {
      const a = m4.multiplicar(anc, pGesto[i].modelo, new Float32Array(16)), b = m4.multiplicar(pie, pPie[i].modelo, new Float32Array(16));
      for (let k = 0; k < 16; k++) assert.ok(Math.abs(a[k] - b[k]) < 1e-3, `${tipo} rumbo ${rumbo} parte ${pGesto[i].id} [${k}]: ${a[k]} vs ${b[k]}`);
    }
  }
});

test('escalas: 1,1 unidades de la viajera son 1,72 m de pie y sentada cabe bajo el techo de 1,2 m del deportivo', () => {
  assert.ok(Math.abs(1.1 / K - 1.72) < 1e-9);
  const sentada = P.ASIENTO_PROPIO.deportivo;
  // de la cadera (a `sentada.y`) a la cabeza: la mitad superior de 1,72 m a la escala sentada, bajo los 1,2 m del techo
  assert.ok(sentada.y + 0.5 * 1.72 * sentada.e < 1.2 + 0.1, 'la cabeza queda a la altura del techo (el deportivo es bajito y ella se ve manejando)');
  assert.ok(P.escalaSentada('moto') > 0 && P.escalaSentada('deportivo') > 0);
});

test('el vehículo estacionado deja una huella de círculos que ella no atraviesa', () => {
  const e = crearEstado('deportivo', { x: 0, z: 0, rumbo: 0 });
  const huella = P.huellaVehiculo(e, VEHICULOS.deportivo, []);
  assert.ok(huella.length >= 3 && huella.length <= 8);
  const A = VEHICULOS.deportivo.ancho / 2;
  const c = correr(cuerpoEn(-6, 0, -Math.PI / 2 + Math.PI), ent({ acel: 1, trotar: true }), 4, { circulos: huella });
  assert.ok(c.x <= -(A + P.RADIO) + 0.05 || c.x < -A, `no entra al carro (x=${c.x})`);
  const lado = P.puedeBajar(e, 'deportivo', { circulos: huella, cajas: [] }, {});
  assert.ok(lado.ok, 'el lugar donde baja no choca con el propio vehículo');
  const mismo = correr(cuerpoEn(lado.x, lado.z), ent(), 0.5, { circulos: huella });
  assert.ok(Math.hypot(mismo.x - lado.x, mismo.z - lado.z) < 0.15, 'parada junto al carro no la empuja');
});

test('mandado a pie: a < 9 m de la parada y sin importar el trote se puede entregar; el carro en marcha lejos no', () => {
  const dest = { x: 100, z: 100 };
  assert.equal(listoParaEntregar(dest, 95, 100, 0), true);
  assert.equal(listoParaEntregar(dest, 95, 100, 3.6), false, 'trotando el vehículo no contaría: la vista pasa 0 a pie');
  assert.equal(listoParaEntregar(dest, 60, 100, 0), false);
  const src = leer('js/vistas/manejo-mandados.js');
  assert.match(src, /escena\.aPie && escena\.aPie\(\) \? 0 :/, 'a pie la velocidad que cuenta es 0');
  assert.match(src, /escena\.posicion/, 'la posición es la de ella a pie');
});

test('en línea: al cliente le llega el VEHÍCULO y al tránsito ELLA; nunca el cuerpo', () => {
  const visto = { base: null, cliente: null };
  const base = { autos: [], paso(dt, j) { visto.base = j; }, cajas: () => [], reiniciar() {} };
  const puente = crearPuente(base);
  puente.conectar({ autos: [], paso(dt, j) { visto.cliente = j; } });
  const ella = { x: 12.5, z: 7.5, v: 1.5 }, vehiculo = { x: 3, z: 4, v: 0 };
  puente.paso(0.016, ella, true, vehiculo);
  assert.equal(visto.base, ella, 'el tránsito local ve a la persona caminando');
  assert.equal(visto.cliente, vehiculo, 'la sala sigue viendo el vehículo estacionado');
  assert.notEqual(visto.cliente.x, ella.x);
  puente.paso(0.016, vehiculo, true);
  assert.equal(visto.cliente, vehiculo, 'sin 4.º parámetro todo queda como antes');
});

test('en línea: la escena le da a trafico.paso el vehículo como 4.º parámetro y nunca manda el cuerpo', () => {
  const src = leer('js/manejo/escena.js');
  assert.match(src, /trafico\.paso\(dt, jugT,[^;]*, e\);/, 'el puente recibe el vehículo');
  assert.doesNotMatch(src, /cliente\.paso\([^)]*cuerpo/, 'el cuerpo nunca va al cliente');
  // a pie (aprobado por el dueño en dic 2026): a la sala solo va su posición a pie (x, y, z, rumbo, rapidez), nunca el cuerpo ni su figura
  const en = leer('js/manejo/en-linea.js');
  assert.doesNotMatch(en, /cuerpo|import[^;]*a-pie/, 'el cliente en línea no lee el cuerpo de ella');
  const m = en.match(/const m = \{ t: 'pie', ([^}]*)\}/); assert.ok(m, 'el mensaje a pie');
  assert.deepEqual([...m[1].matchAll(/(\w+):/g)].map((x) => x[1]), ['x', 'y', 'z', 'r', 'v'], 'solo posición, rumbo y rapidez');
});

test('tránsito: un auto que viene detrás se detiene antes de tocar a quien está parada en su carril (los dos carriles)', () => {
  const road = crearCarretera({ estilo: 'carretera', semilla: 7, origen: { id: 'a', nombre: { es: 'a', en: 'a' } }, destino: { id: 'b', nombre: { es: 'b', en: 'b' } }, km: 100, paisaje: ['llanura', 'milpa'] });
  for (const lado of [3, -3]) {
    const tr = crearTrafico(road, { semilla: 7 });
    const q = road.puntoEn(900);
    const x = q.x + Math.cos(q.rumbo) * lado, z = q.z - Math.sin(q.rumbo) * lado;
    assert.ok(Math.abs(road.proyectar(x, z).lado - lado) < 0.1, 'ella queda en el carril');
    const ella = { x, z, rumbo: 0, v: 0 };
    tr.reiniciar({ x, z, rumbo: 0 });
    let minimo = Infinity;
    for (let t = 0; t < 90; t += 1 / 30) {
      tr.paso(1 / 30, ella, true, ella);
      for (const a of tr.autos) minimo = Math.min(minimo, Math.hypot(a.x - ella.x, a.z - ella.z));
    }
    assert.ok(minimo > 3, `carril ${lado}: ningún auto se le acerca a menos de 3 m (mínimo ${minimo.toFixed(1)})`);
  }
});

test('peatones: trotando junto a alguien nunca resta puntos; el saludo no suma a pie', () => {
  const pe = crearPeatones(ciudad, { semilla: 7 });
  const q = pe.personas[0];
  const ella = cuerpoEn(q.x, q.z + 1);
  ella.v = P.V_TROTA;
  const j = P.jugadorRevisar(ella);
  assert.ok(j.v <= 2.5);
  for (let t = 0; t < 12; t += 0.5) { pe.paso(0.5, P.jugadorTransito(ella), null); for (const ev of pe.revisar(j, t)) assert.ok(ev.puntos >= 0, `evento ${ev.tipo} restó puntos`); }
});

test('cámara a pie: queda detrás, cerca y baja; con rumbo π/2 queda al este; todo finito', () => {
  const cam = crearCamaraManejo();
  let r;
  for (let i = 0; i < 90; i++) r = pasoCamaraAPie(cam, { x: 10, y: 0, z: 20, rumbo: 0 }, 1 / 60);
  assert.ok(r.ojo[2] > 20 + 2.5 && r.ojo[2] < 20 + 4.0, `detrás (+z con rumbo 0): ${r.ojo[2]}`);
  assert.ok(Math.hypot(r.ojo[0] - 10, r.ojo[2] - 20) < 4, 'a menos de 4 m');
  assert.ok(r.ojo[1] < 2.2, 'a menos de 2,2 m de altura');
  const cam2 = crearCamaraManejo();
  for (let i = 0; i < 120; i++) r = pasoCamaraAPie(cam2, { x: 0, y: 0, z: 0, rumbo: Math.PI / 2 }, 1 / 60);
  assert.ok(r.ojo[0] > 2.5, `con rumbo π/2 mira al oeste y la cámara queda al este (${r.ojo[0]})`);
  for (const v of [...r.ojo, ...r.mira, r.fov]) assert.ok(Number.isFinite(v));
  const r3 = pasoCamaraAPie(crearCamaraManejo(), { x: NaN, y: NaN, z: NaN, rumbo: NaN }, NaN);
  for (const v of [...r3.ojo, ...r3.mira]) assert.ok(Number.isFinite(v));
});

test('escena y vista: exponen bajar/subir/aPie/fijarTrote y los botones; Shift y F no chocan con otras teclas', () => {
  const esc = leer('js/manejo/escena.js');
  for (const m of ['bajar()', 'subir()', 'aPie:', 'faseAPie:', 'fijarTrote(', 'posicion:', 'cuerpo:']) assert.ok(esc.includes(m), `la escena trae ${m}`);
  assert.doesNotMatch(esc, /Math\.random/, 'determinista');
  const vista = leer('js/vistas/manejo.js');
  assert.match(vista, /data-apie="bajar"/); assert.match(vista, /data-apie="trotar"[^>]*aria-pressed="false"/);
  assert.match(vista, /Bajar', 'Get out'/); assert.match(vista, /Subir', 'Get in'/); assert.match(vista, /Subir', 'Get on'/); assert.match(vista, /Trotar', 'Jog'/);
  assert.match(vista, /Estira las piernas, mijo/);
  const ctl = leer('js/manejo/controles.js');
  const usadas = [...ctl.matchAll(/'(Key[A-Z]|Arrow\w+|Space|Shift\w+)'/g)].map((m) => m[1]);
  assert.equal(usadas.filter((k) => k === 'KeyF').length, 2, 'F solo se usa para bajar/subir (en TECLAS y en el keydown)');
  assert.ok(!/TECLAS = \{[^}]*KeyF[^}]*(acel|freno|izq|der|mano|nitro|truco|claxon|objeto)/.test(ctl));
  const css = leer('css/manejo.css');
  assert.match(css, /\.mj-apie/); assert.match(css, /mj-apie-entra/);
});

test('el modo de «reducir movimiento» no desliza: la pose de la excursionista no se mueve sola y el gesto es fundido', () => {
  const v = crearViajera({ reducir: true });
  const a = v.pose(0, 0, { modo: 'pie', sube: 1 }).map((p) => Array.from(p.modelo));
  const b = v.pose(5, 0, { modo: 'pie', sube: 1 }).map((p) => Array.from(p.modelo));
  assert.deepEqual(a, b, 'quieta y con reducir: ni respira');
  const esc = leer('js/manejo/escena.js');
  assert.match(esc, /if \(reducir\) \{ \/\/ sin gesto/);
});

test('las partes de la viajera son 9 más el casco y su orden coincide con `partes` (la escena las dibuja por índice)', () => {
  const v = crearViajera();
  const p = v.pose(0, 0, { modo: 'carro', sube: 1 });
  assert.equal(p.length, 10); assert.equal(v.partes.length, 10);
  for (let i = 0; i < 10; i++) assert.equal(p[i].id, v.partes[i].id);
  assert.equal(p[9].id, 'casco');
});

test('revisión: el tránsito también frena ante el vehículo estacionado cuando ella camina fuera del carril', () => {
  const road = crearCarretera({ estilo: 'carretera', semilla: 7, origen: { id: 'a', nombre: { es: 'a', en: 'a' } }, destino: { id: 'b', nombre: { es: 'b', en: 'b' } }, km: 100, paisaje: ['llanura', 'milpa'] });
  const tr = crearTrafico(road, { semilla: 7 });
  const q = road.puntoEn(900), lado = 3;
  const vx = q.x + Math.cos(q.rumbo) * lado, vz = q.z - Math.sin(q.rumbo) * lado;
  const vehiculo = { x: vx, z: vz, rumbo: 0, v: 0 };
  const ella = { x: vx + Math.cos(q.rumbo) * 12, z: vz - Math.sin(q.rumbo) * 12, rumbo: 0, v: 0 }; // fuera del carril
  tr.reiniciar(vehiculo);
  let minimo = Infinity;
  for (let t = 0; t < 90; t += 1 / 30) {
    tr.paso(1 / 30, ella, true, vehiculo);
    for (const a of tr.autos) minimo = Math.min(minimo, Math.hypot(a.x - vx, a.z - vz));
  }
  assert.ok(minimo > 3, `ningún auto toca el vehículo estacionado (mínimo ${minimo.toFixed(1)})`);
});

test('revisión: Ctrl/Cmd+F no baja ni se traga el buscador; un «sí» de aventón con ella a pie se vuelve «no»; «Subir» exige jugando', () => {
  assert.match(leer('js/manejo/controles.js'), /KeyF' && !e\.ctrlKey && !e\.metaKey && !e\.altKey/);
  assert.match(leer('js/vistas/manejo-aventon.js'), /responderAventon\(q\.n, si && !ocupada\(\)\)/);
  assert.match(leer('js/vistas/manejo.js'), /!!info\.puedeSubir && jugando/);
});

test('en carretera no se aleja caminando: tope suave (cuesta más al acercarse) y nunca pasa del máximo; de regreso camina normal', async () => {
  const aP = await import('../js/manejo/a-pie.js');
  const road = crearCarretera({ estilo: 'carretera', semilla: 7, origen: { id: 'a', nombre: { es: 'a', en: 'a' } }, destino: { id: 'b', nombre: { es: 'b', en: 'b' } }, km: 100, paisaje: ['llanura', 'milpa'] });
  const q = road.puntoEn(900), der = [Math.cos(q.rumbo), -Math.sin(q.rumbo)];
  const camino = { proyectar: road.proyectar, max: () => aP.LADO_MAX };
  const c = aP.crearCuerpoPie(); c.fase = 'pie'; c.x = q.x + der[0] * 8; c.z = q.z + der[1] * 8;
  c.rumbo = Math.atan2(-der[0], -der[1]); // mirando hacia afuera del camino (adelante = (−sin r, −cos r))
  const lado = () => Math.abs(road.proyectar(c.x, c.z).lado);
  const ent = { acel: 1, freno: 0, giro: 0, trotar: true };
  let maxLado = 0, vLejos = Infinity, vCerca = 0, tope = false;
  for (let i = 0; i < 60 * 40; i++) {
    aP.paso(c, ent, 1 / 60, { camino });
    const l = lado(); maxLado = Math.max(maxLado, l);
    if (l < aP.LADO_MAX - aP.LADO_TRAMO - 2) vCerca = Math.max(vCerca, Math.abs(c.vVista));
    if (l > aP.LADO_MAX - 2) vLejos = Math.min(vLejos, Math.abs(c.vVista));
    tope = tope || c.enTope;
  }
  assert.ok(maxLado <= aP.LADO_MAX + 0.05, `no pasa del máximo: ${maxLado}`);
  assert.ok(maxLado > aP.LADO_MAX - 1, 'sí llega cerca del tope (no es una pared antes de tiempo)');
  assert.ok(vLejos < vCerca * 0.3, `le cuesta (el paso que se ve): ${vLejos} contra ${vCerca}`);
  assert.match(leer('js/manejo/escena.js'), /fin\(cuerpo\.vVista, fin\(cuerpo\.v\)\)/, 'la figura camina al paso que de veras avanza');
  assert.ok(tope, 'avisa que va en el tope');
  // de regreso, camina normal
  c.rumbo += Math.PI; const l0 = lado();
  for (let i = 0; i < 60; i++) aP.paso(c, { acel: 1, freno: 0, giro: 0, trotar: false }, 1 / 60, { camino });
  assert.ok(l0 - lado() > aP.V_CAMINA * 0.8, 'de regreso no hay resistencia');
  assert.equal(c.enTope, false);
  // si se bajó más allá del máximo, no la jala de golpe: solo no se aleja más
  const b = aP.crearCuerpoPie(); b.fase = 'pie'; b.x = q.x + der[0] * 60; b.z = q.z + der[1] * 60; b.rumbo = c.rumbo + Math.PI;
  const l1 = Math.abs(road.proyectar(b.x, b.z).lado);
  aP.paso(b, ent, 1 / 60, { camino });
  assert.ok(Math.abs(Math.abs(road.proyectar(b.x, b.z).lado) - l1) < 0.2, 'ni se aleja ni brinca');
  // en la escena: solo en carretera, con más espacio en la zona arqueológica y hasta donde quedó el vehículo; Granma lo dice en la vista
  const esc = leer('js/manejo/escena.js'), vista = leer('js/vistas/manejo.js');
  assert.match(esc, /const caminoPie = ciudad\.tipo === 'carretera'/);
  assert.match(esc, /caminoPie\.ladoVeh = /);
  assert.match(esc, /info\.enTope = andando && !!cuerpo\.enTope/);
  assert.match(vista, /if \(fase === 'pie' && info\.enTope\)/);
  assert.match(vista, /Hasta aquí nomás, mijo: el camino queda para allá\./);
});

test('la zona arqueológica deja caminar hasta las pirámides (el tope de ahí alcanza la más lejana)', async () => {
  const road = crearCarretera({ estilo: 'arqueologica', semilla: 7, origen: { id: 'a', nombre: { es: 'a', en: 'a' } }, destino: { id: 'b', nombre: { es: 'b', en: 'b' } }, km: 100, paisaje: ['llanura', 'milpa'] });
  const esc = leer('js/manejo/escena.js'), m = esc.match(/const LADO_RUINAS = (\d+)/);
  assert.ok(m);
  for (const p of road.ruinas.piramides) {
    const q = road.proyectar(p.x, p.z);
    assert.ok(Math.abs(q.lado) + p.medio < Number(m[1]), 'cabe la pirámide');
    assert.ok(q.s >= road.ruinas.estacionamiento.s0 - 150, 'y está en la zona donde se amplía');
  }
});

test('a pie en línea: el puente le pasa a la sala el vehículo y, si camina, a ella; la escena la dibuja y quita al conductor', () => {
  const llamadas = [];
  const cliente = { autos: [], pies: [{ n: 2 }], paso: (...a) => llamadas.push(a) };
  const p = crearPuente(null); p.conectar(cliente);
  const veh = { x: 0, z: 0 }, ella = { x: 3, z: 0 };
  p.paso(0.016, ella, true, veh); p.paso(0.016, veh, true, veh); p.paso(0.016, veh, true);
  assert.deepEqual(llamadas.map((a) => [a[1], a[3]]), [[veh, ella], [veh, null], [veh, null]]);
  assert.equal(p.pies, cliente.pies); p.conectar(null); assert.deepEqual(p.pies, []);
  const esc = readFileSync(new URL('../js/manejo/escena.js', import.meta.url), 'utf8');
  assert.match(esc, /g\.piloto >= 0 && !a\.aPie/, 'el vehículo estacionado de quien camina va sin conductor');
  assert.match(esc, /function armarPiesOtros\(\)[\s\S]*MAX_PIES_OTROS[\s\S]*> 150/, 'a lo más 8 y solo las cercanas');
  assert.match(esc, /SOMBRA_ALFA \* alfa/, 'la sombra se desvanece con ella');
  // pose() guarda el tiempo anterior: si la de quien camina fuera la misma instancia que la mía, una se congelaría y la otra correría
  const cuerpoPies = esc.slice(esc.indexOf('function armarPiesOtros()'), esc.indexOf('function moverPlumas'));
  assert.doesNotMatch(cuerpoPies, /fg\.viajera\.pose\(/, 'la figura de otra persona no usa la pose compartida');
  assert.match(cuerpoPies, /posesOtros\.get\(q\.n\)[\s\S]*crearViajera[\s\S]*pp\.pose\(/, 'cada persona a pie tiene su propia pose');
});

test('a pie en línea: dos poses de la misma figura no se pisan el reloj del paso', async () => {
  const { crearViajera } = await import('../js/camino/viajera.js');
  const mia = crearViajera({ quien: 'ella' }), otra = crearViajera({ quien: 'ella' });
  const sola = crearViajera({ quien: 'ella' });
  let t = 0;
  for (let k = 0; k < 30; k++) { t += 1 / 60; mia.pose(t, 0.5); otra.pose(t + 0.37, 0.5); sola.pose(t, 0.5); }
  const m = (v) => Array.from(v.pose(t + 1 / 60, 0.5)[1].modelo).join();
  assert.equal(m(mia), m(sola), 'mi paso avanza igual que si estuviera sola');
});
