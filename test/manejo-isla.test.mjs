// «Cosecha en la isla» (SPEC-manejo-isla): bajarse en el muellecito de una isla a juntar lo del aguachile con coco (cocos, limones, chiles
// serranos y camarones) y unos pescados para la cena. La lógica es pura y con semilla, así que aquí se juegan partidas enteras sin navegador
// con un ayudante, y se revisan cada manera de juntar, la despensa de la cocina, los textos, los muellecitos del mar y que la vista y el CSS
// cumplan el piso.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as I from '../js/manejo/isla.js';
import * as M from '../js/manejo/maquinitas.js';
import { crearMar, MUELLES_ISLA } from '../js/manejo/mar.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?|armas?|weapons?|matar|mata|kill\w*|herid\w*|hurt|perdiste|you lose|loser|tont\w*|stupid|mal hecho|fallaste|you missed|wrong)\b/i;
const DT = 1 / 30, L = I.LUGARES_ISLA, S = I.ISLA;
const tomar = (st) => st.eventos.splice(0);
const de = (ev, tipo) => ev.filter((e) => e.tipo === tipo);
function correr(st, seg, mando = {}) { const ev = []; for (let n = 0; n < seg * 30 && !st.fin; n++) { I.pasoIsla(st, DT, typeof mando === 'function' ? mando(st) : mando); ev.push(...tomar(st)); } return ev; }
/** Aprieta el botón grande una vez (un cuadro apretado y uno suelto). */
function apretar(st) { I.pasoIsla(st, DT, { accion: true }); const ev = tomar(st); I.pasoIsla(st, DT, {}); return ev.concat(tomar(st)); }
const pararEn = (st, x) => { st.p.x = x; st.p.vx = 0; };

/** Un ayudante que sabe: le da a la vara en lo verde, cacha los limones, echa la red a las burbujitas y jala cuando se hunde el corcho. */
function ayudante() {
  let antes = false;
  return (st) => {
    const p = st.p, o = p.ocupado, m = { izq: false, der: false, accion: false };
    const ir = (x, tol) => { if (x < p.x - tol) m.izq = true; else if (x > p.x + tol) m.der = true; };
    if (o) {
      if (o.tipo === 'coco') m.accion = Math.abs(I.tinoDe(o.t) - 0.5) < 0.06;
      else if (o.tipo === 'pesca') m.accion = o.fase === 'pica' && o.t - o.desde > 0.15;
    } else {
      const lim = st.caen.filter((f) => f.tipo === 'limon' && f.espera <= 0.2), g = I.guiaDe(st);
      if (lim.length && st.inv.limon < I.LISTA_ISLA.limon) ir(lim.reduce((a, b) => (a.y < b.y ? a : b)).x, 0.15);
      else if (g.que === 'camaron') {
        if (st.cardumen) { const x = st.cardumen.x - p.mira * S.tiroRed; if (Math.abs(x - p.x) > 0.4) ir(x, 0.4); else m.accion = true; } else ir((L.estero.x0 + L.estero.x1) / 2, 2);
      } else if (Math.abs(g.x - p.x) > (g.que === 'pescado' ? 1 : 0.6)) ir(g.x, 0.5);
      else m.accion = g.que !== 'lancha';
    }
    if (m.accion && antes) m.accion = false; // suelta entre un apretón y otro
    antes = m.accion;
    return m;
  };
}

test('quien sabe junta toda la lista de Granma, regresa a la lancha y gana, con cualquier semilla', () => {
  for (const semilla of [1, 2, 3, 7, 42, 99, 500, 1234]) {
    const st = I.crearIsla(semilla), ev = correr(st, 400, ayudante()), cual = `semilla ${semilla}`;
    assert.ok(st.fin && st.gano, cual);
    assert.ok(I.listaCompleta(st), `${cual}: con toda la lista`);
    assert.ok(st.p.x <= S.regreso, `${cual}: termina en la lancha`);
    assert.ok(st.t > 30 && st.t < 180, `${cual}: dura ${st.t.toFixed(0)} s`);
    assert.equal(de(ev, 'lista').length, 1, `${cual}: Granma avisa una vez que ya está todo`);
    for (const k of I.COSAS_ISLA) assert.ok(st.aprendidas.includes(k), `${cual}: aprendió «${k}»`);
    assert.ok(st.aprendidas.includes('palmera') && st.aprendidas.includes('atarraya'));
    assert.ok(st.aprendidas.every((id) => I.palabraIsla(id)));
    const fin = de(ev, 'fin')[0];
    assert.ok(fin && fin.gano && fin.puntos === st.puntos && fin.rapidez > 0, `${cual}: ${st.puntos} puntos`);
  }
});

test('la misma semilla y los mismos mandos dan la misma partida', () => {
  const a = I.crearIsla(77), b = I.crearIsla(77);
  correr(a, 120, ayudante()); correr(b, 120, ayudante());
  assert.equal(a.t, b.t); assert.equal(a.puntos, b.puntos); assert.deepEqual(a.inv, b.inv); assert.deepEqual(a.aprendidas, b.aprendidas);
});

test('el botón grande hace lo que toca donde estás, y cuenta al apretarlo (no mientras se sostiene)', () => {
  const st = I.crearIsla(3);
  const en = (x) => { pararEn(st, x); return I.queHace(st); };
  assert.equal(en(S.inicio), null);
  assert.equal(en(L.palmas[0]), 'coco'); assert.equal(en(L.palmas[1] + 1), 'coco');
  assert.equal(en(L.limonero + 1.8), 'limon');
  assert.equal(en(L.matas[0]), 'chile'); assert.equal(en(L.matas[1] - 1), 'chile');
  assert.equal(en((L.estero.x0 + L.estero.x1) / 2), 'atarraya');
  assert.equal(en(L.muelle.pesca + 1), 'pesca'); assert.equal(en(L.muelle.x0 + 1), null, 'a la mitad del muelle todavía no se pesca');
  pararEn(st, S.inicio);
  assert.deepEqual(de(apretar(st), 'nada').length, 1, 'donde no hay nada, Granma dice a dónde ir');
  // sostenido, cuenta una sola vez
  pararEn(st, L.matas[0]); st.matas[0].listos = 3;
  const ev = correr(st, 1, { accion: true });
  assert.equal(de(ev, 'chile').length, 1);
});

test('los cocos: la rayita va y viene; dándole en lo verde cae uno (y en el centro vale más); fuera de lo verde, «casi»; caminar suelta la vara', () => {
  assert.equal(I.tinoDe(0), 0); assert.ok(Math.abs(I.tinoDe(0.5 / S.tino) - 1) < 1e-9); assert.ok(Math.abs(I.tinoDe(0.25 / S.tino) - 0.5) < 1e-9);
  const st = I.crearIsla(5); pararEn(st, L.palmas[0]);
  assert.equal(de(apretar(st), 'tino').length, 1); assert.equal(st.p.ocupado.tipo, 'coco');
  st.p.ocupado.t = 0.02 / S.tino; // la rayita casi en la orilla: fuera de lo verde
  let ev = apretar(st);
  assert.equal(de(ev, 'casiCoco').length, 1); assert.equal(st.inv.coco, 0); assert.equal(st.palmas[0].cocos, 2, 'fallar no gasta cocos');
  correr(st, 1, {}); // descansa el brazo
  apretar(st); st.p.ocupado.t = 0.25 / S.tino - DT; // la rayita justo al centro en el siguiente cuadro
  ev = apretar(st);
  const c = de(ev, 'coco')[0];
  assert.ok(c && c.centro && c.puntos === I.PREMIOS_ISLA.coco + I.PREMIOS_ISLA.cocoCentro);
  assert.equal(st.inv.coco, 1); assert.equal(st.palmas[0].cocos, 1); assert.equal(st.caen.filter((f) => f.tipo === 'coco').length, 1, 'el coco se ve caer');
  correr(st, 1, {});
  apretar(st); I.pasoIsla(st, DT, { der: true });
  assert.equal(st.p.ocupado, null, 'caminar suelta la vara');
  // si se tarda mucho, se cansa el brazo (sin regaño)
  const s2 = I.crearIsla(6); pararEn(s2, L.palmas[1]); apretar(s2);
  assert.equal(de(correr(s2, S.tinoMax + 1, {}), 'tardeCoco').length, 1); assert.equal(s2.p.ocupado, null);
  // la palmera sin cocos lo dice
  const s3 = I.crearIsla(8); pararEn(s3, L.palmas[0]); s3.palmas[0].cocos = 0;
  assert.equal(de(apretar(s3), 'sinCocos').length, 1);
});

test('los limones: al sacudir caen tres; debajo de ellos se cachan con la canasta y lejos se van rodando; el árbol vuelve a dar', () => {
  const st = I.crearIsla(9); pararEn(st, L.limonero);
  assert.equal(de(apretar(st), 'sacude').length, 1);
  assert.equal(st.caen.filter((f) => f.tipo === 'limon').length, S.caenPorVez); assert.equal(st.limonero.quedan, S.limonesArbol - S.caenPorVez);
  for (const f of st.caen) assert.ok(Math.abs(f.x - L.limonero) <= S.regadoLimon + 1e-9);
  assert.equal(de(apretar(st), 'sacude').length, 0, 'mientras se mece no se vuelve a sacudir');
  // se para debajo del primero que cae: ese se cacha
  const ev = correr(st, 3, (s) => { const f = s.caen.find((q) => q.tipo === 'limon'); if (f) pararEn(s, f.x); return {}; });
  assert.equal(de(ev, 'limon').length, S.caenPorVez); assert.equal(st.inv.limon, S.caenPorVez);
  // lejos, se van rodando
  const s2 = I.crearIsla(10); pararEn(s2, L.limonero); apretar(s2); pararEn(s2, L.limonero + 6);
  const ev2 = correr(s2, 3, {});
  assert.equal(de(ev2, 'limonSeFue').length, S.caenPorVez); assert.equal(s2.inv.limon, 0);
  // sin limones, Granma dice que esperes, y el árbol vuelve a dar solo
  s2.limonero.quedan = 0; s2.limonero.descanso = 0; pararEn(s2, L.limonero);
  assert.equal(de(apretar(s2), 'sinLimones').length, 1);
  correr(s2, S.rebrota * S.caenPorVez + 0.5, {});
  assert.ok(s2.limonero.quedan >= S.caenPorVez);
});

test('los chiles: se cortan de la mata y vuelven a salir solos', () => {
  const st = I.crearIsla(11); pararEn(st, L.matas[0]);
  for (let k = 0; k < S.chilesMata; k++) { assert.equal(de(apretar(st), 'chile').length, 1); correr(st, S.cortaChile + 0.05, {}); }
  assert.equal(st.inv.chile, S.chilesMata); assert.equal(st.matas[0].listos, 0);
  assert.equal(de(apretar(st), 'sinChiles').length, 1);
  correr(st, S.creceChile + 0.1, {});
  assert.equal(st.matas[0].listos, 1);
});

test('la atarraya: cae enfrente; con burbujitas ahí salen dos o tres camarones, y sin ellas no sale nada', () => {
  const st = I.crearIsla(13), x = L.estero.x0 + 2; pararEn(st, x); st.p.mira = 1;
  st.cardumen = null; st.sigCardumen = 99;
  let ev = apretar(st); ev.push(...correr(st, S.vueloRed + S.recogeRed + 0.1, {}));
  assert.equal(de(ev, 'lanza')[0].x, x + S.tiroRed);
  assert.equal(de(ev, 'nadaRed').length, 1); assert.equal(st.inv.camaron, 0); assert.equal(st.p.ocupado, null);
  st.cardumen = { x: x + S.tiroRed + 0.5, t: 5, id: 1 };
  ev = apretar(st); ev.push(...correr(st, S.vueloRed + 0.1, {}));
  const c = de(ev, 'camaron')[0];
  assert.ok(c && c.n >= 2 && c.n <= 3 && st.inv.camaron === c.n && c.puntos === c.n * I.PREMIOS_ISLA.camaron);
  assert.equal(st.cardumen, null, 'el cardumen se va');
  // mientras la red está en el aire no se camina
  const s2 = I.crearIsla(14); pararEn(s2, L.estero.x0 + 2); apretar(s2);
  correr(s2, 0.2, { der: true }); assert.ok(Math.abs(s2.p.x - (L.estero.x0 + 2)) < 0.05);
  // los cardúmenes salen solos dentro del estero
  const s3 = I.crearIsla(15); let vistos = 0;
  for (let n = 0; n < 30 * 30; n++) { I.pasoIsla(s3, DT, {}); if (s3.cardumen) { vistos++; assert.ok(s3.cardumen.x >= L.estero.x0 && s3.cardumen.x <= L.estero.x1); } }
  assert.ok(vistos > 0);
});

test('la pesca: se echa el anzuelo, se espera a que se hunda el corcho y se jala; antes no, y muy tarde se va el pez', () => {
  const st = I.crearIsla(17); pararEn(st, L.muelle.pesca + 2);
  assert.equal(de(apretar(st), 'echa').length, 1);
  const o = st.p.ocupado; assert.ok(o.pica >= S.esperaMin && o.pica <= S.esperaMax);
  assert.equal(de(apretar(st), 'temprano').length, 1, 'antes de que pique, Granma dice que esperes');
  let ev = correr(st, S.esperaMax + S.esperaMin + 1, (s) => ({}));
  // se pasó la ventana: el pez se fue
  assert.equal(de(ev, 'pica').length, 1); assert.equal(de(ev, 'seFue').length, 1); assert.equal(st.inv.pescado, 0);
  // ahora sí, jalando a tiempo
  apretar(st);
  ev = correr(st, S.esperaMax + 1, (s) => ({ accion: !!(s.p.ocupado && s.p.ocupado.fase === 'pica') }));
  const pz = de(ev, 'pescado')[0];
  assert.ok(pz && I.palabraIsla(pz.id) && st.inv.pescado === 1);
  assert.ok(pz.rapido && pz.puntos === I.PREMIOS_ISLA.pescado + I.PREMIOS_ISLA.pescadoRapido, 'jalar luego luego da el bono');
  assert.ok(st.aprendidas.includes(pz.id), 'aprende el nombre del pez');
  // caminar recoge el anzuelo
  apretar(st); ev = correr(st, 0.1, { izq: true });
  assert.equal(de(ev, 'recoge').length, 1); assert.equal(st.p.ocupado, null);
});

test('la flechita de Granma lleva a lo que falta y, con todo, a la lancha; salir antes no gana, pero lo juntado se queda', () => {
  const st = I.crearIsla(19);
  assert.equal(I.guiaDe(st).que, 'coco');
  st.inv = { ...I.LISTA_ISLA, pescado: 0 }; pararEn(st, 10);
  assert.equal(I.guiaDe(st).que, 'pescado');
  st.inv.pescado = 2; assert.equal(I.guiaDe(st).que, 'lancha');
  assert.ok(I.listaCompleta(st)); assert.equal(I.juntadoDe(st), Object.values(I.LISTA_ISLA).reduce((a, b) => a + b, 0));
  // la lista completa sin pasar por la lancha todavía no termina; al regresar, sí
  st.listaAvisada = true; correr(st, 0.2, {}); assert.ok(!st.fin);
  pararEn(st, S.regreso - 0.5); I.pasoIsla(st, DT, {});
  assert.ok(st.fin && st.gano);
  const s2 = I.crearIsla(20); s2.inv.coco = 1; I.dejarIsla(s2);
  assert.ok(s2.fin && !s2.gano); assert.equal(de(tomar(s2), 'fin')[0].rapidez, 0);
  I.pasoIsla(s2, DT, { der: true }); assert.equal(s2.eventos.length, 0, 'ya terminada no pasa nada');
});

test('la despensa de la cocina: suma lo de cada vuelta, hasta 99 por cosa, y aguanta datos raros', () => {
  const m = {};
  assert.deepEqual(I.despensaDe(m), { coco: 0, limon: 0, chile: 0, camaron: 0, pescado: 0 });
  I.guardarDespensa(m, { coco: 2, limon: 6, chile: 3, camaron: 9, pescado: 2 });
  I.guardarDespensa(m, { coco: 1, limon: -4, chile: 'x', camaron: 95, otra: 5 });
  assert.deepEqual(m.despensa, { coco: 3, limon: 6, chile: 3, camaron: 99, pescado: 2 });
  assert.deepEqual(I.despensaDe({ despensa: [1, 2] }), I.despensaDe({}));
  assert.deepEqual(I.despensaDe({ despensa: { coco: '4.7', limon: 1e9, chile: null } }), { coco: 4, limon: 99, chile: 0, camaron: 0, pescado: 0 });
  assert.equal(I.guardarDespensa(null, { coco: 1 }), null);
});

test('todo se dice bonito: bilingüe, con «mijo», sin regaños, sin palabras feas y sin palabras con género para quien juega', () => {
  const tipos = ['nada', 'sinCocos', 'tino', 'casiCoco', 'tardeCoco', 'sacude', 'limon', 'limonSeFue', 'sinLimones', 'chile', 'sinChiles', 'nadaRed', 'echa', 'pica', 'temprano', 'seFue', 'recoge', 'lista'];
  const textos = [I.ISLA_TXT.nombre, I.ISLA_TXT.granma, I.ISLA_TXT.como, I.ISLA_TXT.cuidado, ...tipos.map((tipo) => I.dichoIsla({ tipo })),
    I.dichoIsla({ tipo: 'coco' }), I.dichoIsla({ tipo: 'coco', centro: true }), I.dichoIsla({ tipo: 'camaron', n: 1 }), I.dichoIsla({ tipo: 'camaron', n: 3 }),
    ...['huachinango', 'robalo', 'jurel'].flatMap((id) => [I.dichoIsla({ tipo: 'pescado', id }), I.dichoIsla({ tipo: 'pescado', id, rapido: true })]),
    I.alTerminarIsla(700, true, true, 21), I.alTerminarIsla(600, false, true, 21), I.alTerminarIsla(120, false, false, 7), I.alTerminarIsla(0, false, false, 0)];
  for (const t of textos) {
    assert.ok(t.es && t.en, JSON.stringify(t));
    for (const s of [t.es, t.en]) { assert.doesNotMatch(s, FEO, s); assert.doesNotMatch(s, /\bmija\b/i, 'la app cambia «mijo» sola'); assert.doesNotMatch(s, /\b(cansad[oa]|bienvenid[oa]|list[oa] para)\b/i, s); }
  }
  for (const t of [I.ISLA_TXT.granma, I.alTerminarIsla(700, true, true, 21), I.alTerminarIsla(600, false, true, 21), I.alTerminarIsla(120, false, false, 7), I.alTerminarIsla(0, false, false, 0)]) { assert.match(t.es, /mijo/); assert.match(t.en, /mijo/); }
  assert.match(I.ISLA_TXT.granma.es, /aguachile con coco/); assert.match(I.ISLA_TXT.cuidado.es, /con un adulto/); assert.match(I.ISLA_TXT.cuidado.es, /debajo de la palmera/); assert.match(I.ISLA_TXT.cuidado.es, /chaleco salvavidas/);
  assert.deepEqual(I.dichoIsla({ tipo: 'otra-cosa' }), { es: '', en: '' }); assert.deepEqual(I.dichoIsla(null), { es: '', en: '' }); assert.deepEqual(I.dichoIsla({ tipo: 'pescado', id: 'x' }), { es: '', en: '' });
  assert.equal(new Set(I.PALABRAS_ISLA.map((p) => p.id)).size, I.PALABRAS_ISLA.length);
  for (const p of I.PALABRAS_ISLA) assert.ok(p.es && p.en && p.ico);
  assert.equal(I.palabraIsla('limon').en, 'lime', 'el limón mexicano, en inglés, es «lime»');
  for (const k of I.COSAS_ISLA) assert.ok(I.palabraIsla(k), k);
});

test('la marca se guarda con las de las maquinitas, pero la isla no cobra ficha ni es un gabinete', () => {
  assert.ok(M.CON_MARCA.includes('isla')); assert.equal(M.juegoDe('isla'), null);
  const m = { mandados: { domingo: 2 } };
  assert.deepEqual(M.anotarPuntos(m, 'isla', 640), { record: 640, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'isla', 300), { record: 640, nuevo: false });
  assert.equal(M.guardado(m).records.isla, 640); assert.equal(m.mandados.domingo, 2);
});

test('el mar tiene un muellecito en cada isla con palmas, en agua bajita y lejos de lo demás; el botón sale solo parado y cerca', () => {
  for (const semilla of [1, 3, 7, 12, 42]) {
    const mar = crearMar({ semilla });
    assert.equal(mar.desembarco.length, MUELLES_ISLA.length, `semilla ${semilla}`);
    for (const p of mar.desembarco) {
      assert.ok(['bajo', 'agua'].includes(mar.superficie(p.x, p.z)), `${p.id}: la lancha llega por agua`);
      assert.ok(p.nombre && p.nombre.es && p.nombre.en);
      const c = p.caja, cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2;
      assert.ok(mar.cajas.some((k) => k.x0 === c.x0 && k.z1 === c.z1), `${p.id}: el muelle no se atraviesa`);
      assert.equal(mar.superficie(cx - (p.x - cx) * 0.5, cz - (p.z - cz) * 0.5), 'arena', `${p.id}: el muelle sale de la arena de la isla`);
      assert.ok(Math.min(...mar.boyas.map((b) => Math.hypot(b.x - p.x, b.z - p.z))) > 25, `${p.id} lejos de las boyas`);
      assert.ok(Math.min(...mar.buceo.map((b) => Math.hypot(b.x - p.x, b.z - p.z))) > I.RADIO_ISLA * 3, `${p.id} lejos del buceo (no salen los dos botones)`);
      for (const k of mar.cajas) {
        if (k.x0 === c.x0 && k.z1 === c.z1) continue;
        const dx = Math.max(k.x0 - p.x, 0, p.x - k.x1), dz = Math.max(k.z0 - p.z, 0, p.z - k.z1);
        assert.ok(Math.hypot(dx, dz) > 4, `${p.id}: la lancha cabe junto al muelle`);
      }
    }
  }
  const pts = crearMar({ semilla: 7 }).desembarco, p = pts[0];
  assert.equal(I.puntoParaDesembarcar(pts, p.x + 6, p.z + 4, 0.5), p);
  assert.equal(I.puntoParaDesembarcar(pts, p.x + 6, p.z + 4, 5), null, 'a toda velocidad, no');
  assert.equal(I.puntoParaDesembarcar(pts, p.x + 40, p.z, 0), null, 'lejos, no');
  assert.equal(I.puntoParaDesembarcar(pts, NaN, 0, 0), null); assert.equal(I.puntoParaDesembarcar(null, 0, 0, 0), null);
});

test('la vista: sale en el mar (nunca en una carrera), la lancha no se maneja en la isla, pausa con la pestaña oculta y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-isla.js', import.meta.url), 'utf8');
  const logica = readFileSync(new URL('../js/manejo/isla.js', import.meta.url), 'utf8');
  const manejo = readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8');
  const mar = readFileSync(new URL('../js/manejo/mar.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(manejo, /import \{ montarIsla \} from '\.\/manejo-isla\.js'/);
  assert.match(manejo, /if \(mar && !carrera && Array\.isArray\(mundo\.datos\.desembarco\)/, 'solo en el mar y nunca en una carrera');
  assert.match(manejo, /!enBuceo && !enIsla \? controles\.leer\(dt\)/, 'en la isla, la lancha no se maneja');
  assert.match(manejo, /enIsla = true; controles\.soltar\(\)/);
  assert.match(manejo, /delete mj\.__isla/, 'se limpia al salir de Manejar');
  assert.match(manejo, /emoji: '🏝️'/, 'los muellecitos salen en el minimapa');
  assert.match(mar, /los muellecitos de las islas/);
  assert.match(vista, /aria-label/); assert.match(vista, /aria-live="polite"/); assert.match(vista, /setAttribute\('role', 'dialog'\)/);
  assert.match(vista, /\.inert = /, 'detrás de la portada y de la pausa no se llega a los mandos');
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /anotarPuntos\(m, 'isla'/); assert.match(vista, /guardarDespensa\(m, st\.inv\)/); assert.match(vista, /guardar\(\)/);
  assert.doesNotMatch(vista, /meterFicha\(/, 'la isla es gratis');
  assert.match(vista, /prefers-reduced-motion: reduce/); assert.match(vista, /stopPropagation\(\)/); assert.match(vista, /ArrowDown/); assert.match(vista, /ejeHorizontal/);
  assert.match(vista, /lang="\$\{meta\(\)\}"/, 'cada palabra dice en qué idioma está');
  assert.match(vista, /decir\(Lt\(w\), meta\(\)/, 'con la voz encendida, Granma dice la palabra en el idioma que se aprende');
  assert.match(vista, /Math\.min\(2, window\.devicePixelRatio/);
  assert.doesNotMatch(vista, /style\.(width|height|left|top)\b/);
  assert.doesNotMatch(vista, /<img|https?:\/\//, 'dibujos propios, sin imágenes ni direcciones de fuera');
  assert.doesNotMatch(vista, /fetch\(|localStorage|navigator\./, 'no manda ni guarda nada por su cuenta');
  assert.doesNotMatch(logica, /document\.|window\.|Math\.random|Date\.now|setTimeout/, 'la lógica es pura y con semilla');
  assert.ok(pkg.scripts['qa:manejo-isla'], 'tiene su QA en navegador'); assert.match(pkg.scripts.test, /test\/manejo-isla\.test\.mjs/);
  const ini = css.indexOf('/* Cosecha en la isla'), fin = css.indexOf('/* La piñata del templo'), bloque = css.slice(ini, fin);
  assert.ok(ini > 0 && fin > ini && bloque.length > 100, 'hay CSS del juego, antes del de la piñata');
  assert.doesNotMatch(bloque, /transition:|animation:|scale\(0\)|ease-in\b/, 'los mandos responden al momento (sin transiciones propias)');
  assert.match(bloque, /\.mj-isl-accion\{[^}]*width:96px/, 'el botón grande es grande');
});

test('la lista de Granma se dice en plural y en los dos idiomas', () => {
  for (const k of I.COSAS_ISLA) { const p = I.PLURAL_ISLA[k]; assert.ok(p && p.es && p.en, k); assert.doesNotMatch(p.es + p.en, FEO); }
  assert.equal(I.PLURAL_ISLA.limon.en, 'limes');
});
