// Pruebas de «Vida en el mar: delfines y tortugas» (SPEC-manejo-fauna-mar): dónde viven, que los delfines se acerquen solitos a jugar
// con la ola de la lancha y se despidan, que no se les persiga, que las tortugas agradezcan el «despacio» y se sumerjan con la prisa,
// «reducir movimiento», las mallas, los textos y que la escena y la vista los usen.
// Correr: node --test test/manejo-fauna.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../js/manejo/fauna-mar.js';
import { crearMar } from '../js/manejo/mar.js';
import { validar, conteos } from '../js/camino/mallas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const DT = 1 / 30;
const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8');
const MAR = crearMar({ semilla: 7 });
/** Corre `seg` segundos moviendo al jugador derecho a su velocidad; devuelve los eventos con su tiempo. */
function correr(f, e, seg, t0 = 0, op = {}) {
  const ev = [];
  for (let i = 0; i < Math.round(seg / DT); i++) {
    const t = t0 + i * DT;
    if (op.mover !== false) { e.x -= Math.sin(e.rumbo) * e.v * DT; e.z -= Math.cos(e.rumbo) * e.v * DT; }
    f.paso(DT, e, !!op.reducir);
    for (const x of f.revisar(e, t)) ev.push({ ...x, t });
    if (op.cada) op.cada(t);
  }
  return ev;
}

test('los delfines y las tortugas viven en el agua, lejos de las islas, las boyas de buceo y el circuito', () => {
  for (const t of F.TORTUGAS) assert.equal(MAR.superficie(t.x, t.z), 'agua', t.id);
  for (const m of F.MANADAS) {
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const x = m.x + Math.cos(a) * (m.r + 15), z = m.z + Math.sin(a) * (m.r + 15);
      assert.equal(MAR.superficie(x, z), 'agua', `${m.id} a ${a.toFixed(2)}`);
    }
    for (const b of MAR.buceo) assert.ok(Math.hypot(b.x - m.x, b.z - m.z) > m.r + 60, `${m.id} lejos de ${b.id}`);
    for (const p of MAR.reto.puertas) assert.ok(Math.hypot(p.x - m.x, p.z - m.z) > m.r + 40, `${m.id} lejos del circuito`);
  }
  const f = F.crearFauna(MAR, { semilla: 7 });
  assert.equal(f.animales.filter((a) => a.tipo === 'delfin').length, F.MANADAS.reduce((s, m) => s + m.n, 0));
  assert.equal(f.animales.filter((a) => a.tipo === 'tortuga').length, F.TORTUGAS.length);
  // dos minutos sin nadie cerca: siguen en el agua y en su zona
  correr(f, { x: 0, z: 690, v: 0, rumbo: 0 }, 120, 0, { mover: false });
  for (const a of f.animales) assert.notEqual(MAR.superficie(a.x, a.z), 'arena', `${a.tipo} en el agua`);
  for (const m of f.manadas) assert.ok(Math.hypot(m.cx - m.x, m.cz - m.z) < m.r + 15, `${m.id} da vueltas a su casa`);
});

test('determinista con la semilla y sin NaN aunque lleguen datos raros', () => {
  const a = F.crearFauna(MAR, { semilla: 3 }), b = F.crearFauna(MAR, { semilla: 3 });
  const e = () => ({ x: 30, z: 424, v: 4, rumbo: 0 });
  correr(a, e(), 20); correr(b, e(), 20);
  assert.deepEqual(a.animales, b.animales);
  const c = F.crearFauna(null, { semilla: NaN });
  for (const x of [null, undefined, {}, { x: NaN, z: 1 }, { x: 1, z: 2, v: Infinity, rumbo: NaN }]) {
    c.paso(NaN, x); c.paso(Infinity, x); c.paso(-1, x);
    assert.ok(Array.isArray(c.revisar(x, NaN)));
  }
  for (const an of [...a.animales, ...c.animales]) for (const k of ['x', 'y', 'z', 'rumbo', 'cabeceo', 'alabeo']) assert.ok(Number.isFinite(an[k]), `${an.tipo}.${k}`);
});

test('los delfines se acercan solitos a jugar con la ola de la lancha y luego se despiden', () => {
  const f = F.crearFauna(MAR, { semilla: 7 });
  const m = f.manadas.find((x) => x.id === 'centro');
  const e = { x: m.cx + 30, z: m.cz + 10, v: 7, rumbo: 0 }; // 25 km/h hacia el norte
  let lejos = 0;
  const ev = correr(f, e, 40, 0, { cada: () => { if (m.estado === 'acompana' && Math.hypot(m.cx - e.x, m.cz - e.z) > 25) lejos++; } });
  const que = ev.map((x) => x.que);
  assert.deepEqual(que.filter((q) => q === 'delfines' || q === 'adios'), ['delfines', 'adios']);
  const ini = ev.find((x) => x.que === 'delfines'), fin = ev.find((x) => x.que === 'adios');
  assert.ok(fin.t - ini.t > 18 && fin.t - ini.t < 26, `jugaron ${fin.t - ini.t} s`);
  assert.ok(lejos < 3 * 30, 'mientras juegan van junto a la lancha');
  assert.ok(ev.every((x) => x.que !== 'persigue'), 'al despedirse no se regaña a nadie');
  assert.ok(ev.filter((x) => x.manada).every((x) => x.puntos === 0), 'ver delfines no da ni quita puntos');
  // descansan: la misma manada no vuelve enseguida aunque se pase otra vez junto a ella
  const e2 = { x: m.cx + 20, z: m.cz, v: 7, rumbo: 0 };
  assert.ok(correr(f, e2, 5, 41).every((x) => x.que !== 'delfines'));
});

test('a toda velocidad no se acercan y Granma recuerda que no se les sigue', () => {
  const f = F.crearFauna(MAR, { semilla: 7 });
  const m = f.manadas.find((x) => x.id === 'centro');
  // 60 km/h derecho hacia la manada
  const e = { x: m.cx, z: m.cz + 80, v: 16.7, rumbo: 0 };
  const ev = correr(f, e, 6);
  assert.ok(ev.every((x) => x.que !== 'delfines'), 'no juegan con una lancha tan rápida');
  const p = ev.filter((x) => x.que === 'persigue');
  assert.equal(p.length, 1, 'el consejo sale una vez');
  assert.equal(p[0].puntos, 0);
});

test('las tortugas: «gracias» por ir despacito (una vez) y se sumergen si se pasa con prisa', () => {
  const f = F.crearFauna(MAR, { semilla: 7 });
  const tor = f.tortugas.find((x) => x.id === 'muelle-este');
  const e = { x: tor.x + 25, z: tor.z, v: 2.2, rumbo: Math.PI / 2 }; // 8 km/h hacia el oeste
  const ev = correr(f, e, 12);
  const g = ev.filter((x) => x.que === 'tortuga');
  assert.equal(g.length, 1);
  assert.equal(g[0].puntos, 2);
  // con prisa muy cerca: aviso amable con −3 y la tortuga se va al fondo un ratito
  const f2 = F.crearFauna(MAR, { semilla: 7 });
  const t2 = f2.tortugas.find((x) => x.id === 'muelle-oeste');
  const e2 = { x: t2.x + 40, z: t2.z + 4, v: 11, rumbo: Math.PI / 2 }; // 40 km/h
  let prof = 0;
  const ev2 = correr(f2, e2, 5, 0, { cada: () => { prof = Math.min(prof, t2.prof); } });
  const p = ev2.filter((x) => x.que === 'prisa');
  assert.equal(p.length, 1);
  assert.equal(p[0].puntos, -3);
  assert.ok(prof < -0.8, `se sumergió (${prof.toFixed(2)})`);
  assert.ok(ev2.every((x) => x.que !== 'tortuga'), 'con prisa no hay «gracias»');
  // y vuelve a subir cuando ya no hay prisa
  correr(f2, { x: 0, z: 690, v: 0, rumbo: 0 }, 12, 10, { mover: false });
  assert.ok(t2.prof > -0.05, 'subió otra vez');
});

test('con «reducir movimiento» no saltan ni se balancean (siguen nadando)', () => {
  const f = F.crearFauna(MAR, { semilla: 7 });
  let salto = 0, giro = 0;
  const x0 = f.animales[0].x;
  correr(f, { x: 0, z: 690, v: 0, rumbo: 0 }, 15, 0, {
    mover: false, reducir: true,
    cada: () => { for (const a of f.animales) { if (a.tipo === 'delfin') salto = Math.max(salto, a.y - (MAR.ola(a.x, a.z, 0) + 0.4)); giro = Math.max(giro, Math.abs(a.cabeceo) + Math.abs(a.alabeo)); } },
  });
  assert.equal(giro, 0);
  assert.ok(salto < 0.5, 'ningún delfín sale del agua');
  assert.notEqual(f.animales[0].x, x0, 'siguen nadando');
  // sin reducir, sí saltan
  const g = F.crearFauna(MAR, { semilla: 7 });
  let alto = -9;
  correr(g, { x: 0, z: 690, v: 0, rumbo: 0 }, 10, 0, { mover: false, cada: () => { for (const a of g.animales) if (a.tipo === 'delfin') alto = Math.max(alto, a.y); } });
  assert.ok(alto > 1, 'saltan en arco');
});

test('las mallas son válidas y ligeras (se dibujan hasta 18 animales)', () => {
  for (const [n, m, tope] of [['delfín', F.mallaDelfin(), 1500], ['tortuga', F.mallaTortuga(), 1200]]) {
    assert.deepEqual(validar(m), [], n);
    assert.ok(conteos(m).triangulos <= tope, `${n}: ${conteos(m).triangulos} triángulos`);
  }
});

test('textos bilingües, cariñosos y sin palabras feas', () => {
  for (const [k, t] of Object.entries(F.FAUNA_TXT)) {
    assert.ok(t.es && t.en && t.es !== t.en, k);
    for (const s of [t.es, t.en]) {
      assert.ok(!FEO.test(s), `${k}: ${s}`);
      assert.ok(!/\bmija\b|\bcansad[oa]\b|\bbienvenid[oa]\b/i.test(s), `${k} sin género: ${s}`);
    }
  }
});

test('la escena y la vista del mar los usan (y el piso de movimiento se respeta)', () => {
  const esc = leer('../js/manejo/escena.js'), vis = leer('../js/vistas/manejo.js'), fa = leer('../js/manejo/fauna-mar.js');
  assert.match(esc, /import \{ mallaDelfin, mallaTortuga \} from '\.\/fauna-mar\.js'/);
  assert.match(esc, /fauna\.paso\(dt, e, reducir\)/);
  assert.match(esc, /fauna\.revisar\(e, t\)/);
  assert.match(esc, /rx: reducir \? 0 : fin\(a\.cabeceo\), rz: reducir \? 0 : fin\(a\.alabeo\)/);
  assert.match(vis, /if \(!carrera\) mundo\.fauna = crearFauna\(datos, \{ semilla: 7 \}\)/);
  assert.ok(!/Math\.random\(|Date\.now\(|document\.|window\./.test(fa), 'lógica pura y con semilla');
});
