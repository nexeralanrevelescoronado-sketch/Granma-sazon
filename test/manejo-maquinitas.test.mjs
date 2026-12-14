// Las maquinitas de la Dulcería (SPEC-manejo-maquinitas): palabras, ficha, los tres juegos y la vista.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../js/manejo/maquinitas.js';
import { dibujarPuesto, MAQUINITAS_A, MAQUINITAS_JUEGO } from '../js/manejo/paradas.js';

const FEO = /\b(veneno|envenen\w*|muert\w*|sangre|guerras?|batallas?|soldad\w*|borrach\w*|diablos?|ahog\w*|drogas?|poison\w*|dead|death|blood|wars?|battles?|drunk|devils?|drown\w*|drugs?)\b/i;
const todo = (o) => JSON.stringify(o);

test('palabras: bilingües, únicas, con dibujo, y cada tema alcanza para jugar', () => {
  assert.equal(new Set(M.PALABRAS.map((p) => p.id)).size, M.PALABRAS.length);
  for (const p of M.PALABRAS) {
    assert.ok(p.es && p.en && p.icono && M.TEMAS[p.cat], p.id);
    assert.doesNotMatch(`${p.es} ${p.en}`, FEO);
  }
  for (const t of Object.keys(M.TEMAS)) assert.ok(M.PALABRAS.filter((p) => p.cat === t).length >= 8, `${t}: al menos 8 palabras`);
  for (const t of [...M.CANASTA.temas, ...M.CARRILES.temas, ...M.CHAPULINES.temas]) assert.ok(M.TEMAS[t], t);
  assert.doesNotMatch(todo([M.JUEGOS, M.TEMAS, M.SIN_FICHA, M.alTerminar(0, false), M.alTerminar(200, true)]), FEO);
});

test('Granma explica cada juego con «mijo» y nunca regaña al terminar', () => {
  assert.equal(M.JUEGOS.length, 6);
  assert.deepEqual(M.JUEGOS.filter((j) => j.propia).map((j) => j.id), ['brincos', 'traviesos', 'memorama'], '«Brincos por el mandado», «¡Fuera, traviesos!» y «El memorama de Granma» traen su propia pantalla');
  for (const j of M.JUEGOS) for (const l of ['es', 'en']) { assert.match(j.granma[l], /\bmijo\b/); assert.ok(j.nombre[l] && j.como[l]); }
  for (const [p, n] of [[0, false], [30, false], [80, false], [150, false], [90, true]]) {
    const d = M.alTerminar(p, n);
    assert.match(d.es, /\bmijo\b/); assert.match(d.en, /\bmijo\b/); assert.match(d.es, new RegExp(String(p)));
    assert.doesNotMatch(d.es, /mal|perdiste|no sirves|error/i);
  }
  assert.match(M.SIN_FICHA.es, /mandado/);
});

test('la ficha: $1 del domingo; sin domingo, una ficha de regalo al día; ganar no da dinero', () => {
  const m = { mandados: { domingo: 2, hechos: ['leche'] } };
  assert.equal(M.comoJugar(m, '2026-12-13'), 'domingo');
  assert.deepEqual(M.meterFicha(m, '2026-12-13'), { ok: true, como: 'domingo', quedan: 1 });
  M.meterFicha(m, '2026-12-13');
  assert.equal(m.mandados.domingo, 0); assert.deepEqual(m.mandados.hechos, ['leche']);
  assert.equal(M.comoJugar(m, '2026-12-13'), 'regalo');
  assert.equal(M.meterFicha(m, '2026-12-13').como, 'regalo');
  assert.equal(M.meterFicha(m, '2026-12-13').ok, false, 'una sola ficha regalada por día');
  assert.equal(M.meterFicha(m, '2026-12-14').como, 'regalo', 'al día siguiente hay otra');
  assert.equal(m.maquinitas.partidas, 4);
  const antes = m.mandados.domingo;
  assert.deepEqual(M.anotarPuntos(m, 'canasta', 120), { record: 120, nuevo: true });
  assert.deepEqual(M.anotarPuntos(m, 'canasta', 40), { record: 120, nuevo: false });
  assert.equal(m.mandados.domingo, antes, 'los puntos nunca se vuelven dinero');
  // datos raros
  assert.deepEqual(M.guardado({ maquinitas: { regalo: 'ayer', partidas: -3, records: { canasta: '50', nada: 9, chapulines: -1 } } }), { regalo: null, partidas: 0, records: { canasta: 50 } });
  assert.equal(M.meterFicha(null, 'x').ok, false);
});

test('el azar con semilla repite la misma partida (para poder probarla)', () => {
  const a = M.azar(7), b = M.azar(7);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
  const s1 = M.crearCanasta(3), s2 = M.crearCanasta(3);
  for (let i = 0; i < 300; i++) { M.pasoCanasta(s1, 1 / 60, { dir: 1 }); M.pasoCanasta(s2, 1 / 60, { dir: 1 }); }
  assert.deepEqual(s1.objetos.map((o) => o.item.id), s2.objetos.map((o) => o.item.id));
});

test('la canasta: atrapar lo que pide Granma da puntos; lo demás quita una vida y enseña qué era', () => {
  const st = M.crearCanasta(1);
  const pedido = st.pedido;
  st.objetos = [{ n: 1, item: pedido, x: st.x, y: M.CANASTA.yCanasta - 0.01, v: 0.3 }];
  st.prox = 9;
  M.pasoCanasta(st, 1 / 60);
  assert.equal(st.puntos, 10); assert.ok(st.eventos.some((e) => e.tipo === 'bien' && e.item.id === pedido.id));
  assert.notEqual(st.pedido.id, pedido.id, 'Granma pide otra cosa');
  const otro = M.PALABRAS.find((p) => p.cat === 'frutas' && p.id !== st.pedido.id);
  st.objetos = [{ n: 2, item: otro, x: st.x, y: M.CANASTA.yCanasta - 0.01, v: 0.3 }];
  M.pasoCanasta(st, 1 / 60);
  assert.equal(st.vidas, 2); const e = st.eventos.find((q) => q.tipo === 'mal'); assert.equal(e.item.id, otro.id);
  // la canasta no se sale de la pantalla y un paso largo no «se salta» la canasta
  for (let i = 0; i < 200; i++) M.pasoCanasta(st, 1 / 60, { dir: -1 });
  assert.ok(st.x >= M.CANASTA.ancho / 2 - 1e-9);
  st.objetos = [{ n: 3, item: st.pedido, x: st.x, y: M.CANASTA.yCanasta - 0.06, v: 1.2 }]; st.prox = 9;
  M.pasoCanasta(st, 0.1);
  assert.ok(st.eventos.some((q) => q.tipo === 'bien'));
  // se acaba con las vidas o con el tiempo
  const t = M.crearCanasta(2); t.t = t.dur; M.pasoCanasta(t, 0.016); assert.ok(t.fin && t.eventos.some((q) => q.tipo === 'fin'));
});

test('la carrerita: la puerta correcta suma y acelera; la otra quita una vida y dice cuál era; los conos frenan', () => {
  const st = M.crearCarriles(4);
  const ir = (c) => { while (st.carril !== c) M.moverCarril(st, c - st.carril); }; // un carril por toque
  while (!st.puerta) M.pasoCarriles(st, 1 / 60);
  assert.equal(st.puerta.opciones.length, 3); assert.equal(new Set(st.puerta.opciones.map((p) => p.cat)).size, 1, 'las tres del mismo tema');
  const v0 = st.vel;
  ir(st.puerta.bueno);
  while (st.puerta) M.pasoCarriles(st, 1 / 60);
  assert.equal(st.puntos, 10); assert.ok(st.vel > v0);
  while (!st.puerta) M.pasoCarriles(st, 1 / 60);
  const malo = [0, 1, 2].find((i) => i !== st.puerta.bueno), bueno = st.puerta.item;
  ir(malo);
  let ev = [];
  while (st.puerta) { M.pasoCarriles(st, 1 / 60); ev = ev.concat(st.eventos); }
  assert.equal(st.vidas, 2); assert.equal(ev.find((e) => e.tipo === 'mal').pedido.id, bueno.id);
  assert.ok(st.aprendidas.includes(bueno.id), 'la que no supiste también se enseña al final');
  st.carril = 1; M.moverCarril(st, -5); assert.equal(st.carril, 0, 'un toque mueve un solo carril'); M.moverCarril(st, -1); assert.equal(st.carril, 0, 'no se sale de la carretera');
  M.moverCarril(st, 1); M.moverCarril(st, 1); M.moverCarril(st, 1); assert.equal(st.carril, 2);
  st.conos = [{ n: 99, carril: st.carril, y: M.CARRILES.yCarro - 0.01 }];
  M.pasoCarriles(st, 1 / 60);
  assert.ok(st.lento > 0 && st.eventos.some((e) => e.tipo === 'cono'));
});

test('los chapulines: pegarle a uno del tema suma; a otro resta 5 (sin bajar de 0); el tema cambia cada 15 s', () => {
  const st = M.crearChapulines(5);
  const del = M.PALABRAS.find((p) => p.cat === st.tema), otro = M.PALABRAS.find((p) => p.cat !== st.tema);
  st.hoyos[0] = { n: 1, item: del, edad: 0.2, vida: 1.5, golpe: null };
  st.hoyos[1] = { n: 2, item: otro, edad: 0.2, vida: 1.5, golpe: null };
  assert.equal(M.golpear(st, 0), 'bien'); assert.equal(st.puntos, 10);
  assert.equal(M.golpear(st, 0), null, 'al mismo chapulín no se le pega dos veces');
  assert.equal(M.golpear(st, 1), 'mal'); assert.equal(st.puntos, 5);
  assert.equal(M.golpear(st, 5), null);
  const t0 = st.tema; let cambio = null;
  while (st.t < 15.2) { M.pasoChapulines(st, 1 / 30); const e = st.eventos.find((q) => q.tipo === 'tema'); if (e) cambio = e.tema; }
  assert.ok(cambio && cambio !== t0);
  while (!st.fin) M.pasoChapulines(st, 1 / 30);
  assert.ok(st.t >= M.CHAPULINES.dur);
  // siempre hay chapulines del tema para pegarles
  const s2 = M.crearChapulines(8); let delTema = 0, total = 0;
  for (let i = 0; i < 1300; i++) { M.pasoChapulines(s2, 1 / 30); for (const h of s2.hoyos) if (h && h.edad === 0) { total++; if (h.item.cat === s2.tema) delTema++; } }
  assert.ok(total > 30 && delTema / total > 0.3, `${delTema}/${total}`);
});

test('las maquinitas se dibujan junto a la Dulcería y su caja de choque las cubre', () => {
  const polis = (tipo) => { const B = { n: 0, poli() { this.n++; } }; const c = dibujarPuesto(B, { x: 0, z: 0, rumbo: 0, tipo }); return { n: B.n, c }; };
  const d = polis('dulceria'), t = polis('tacos');
  assert.ok(d.n > t.n + 300, 'los gabinetes con marquesina, pantalla, tablero y serigrafía');
  assert.ok(d.c.x1 - d.c.x0 > t.c.x1 - t.c.x0 + 4.8, 'la caja de choque incluye las seis maquinitas');
  assert.equal(MAQUINITAS_A.length, M.JUEGOS.length, 'una maquinita por juego');
  assert.deepEqual(MAQUINITAS_JUEGO, M.JUEGOS.map((j) => [j.id, j.color]), 'cada gabinete lleva la serigrafía y el color de su juego');
});

test('la vista: la Dulcería ofrece las maquinitas, el juego pausa con la pestaña oculta, y el CSS cumple el piso', () => {
  const vista = readFileSync(new URL('../js/vistas/manejo-maquinitas.js', import.meta.url), 'utf8');
  const paradas = readFileSync(new URL('../js/vistas/manejo-paradas.js', import.meta.url), 'utf8');
  assert.match(paradas, /data-pa-maq/); assert.match(paradas, /seccionMaquinitas\(\)/);
  assert.match(vista, /visibilitychange/); assert.match(vista, /document\.hidden\) pausar\(\)/);
  assert.match(vista, /meterFicha\(/); assert.match(vista, /guardar\(\)/);
  assert.match(vista, /ejeHorizontal\(/, 'el dedo se lee bien con el juego girado');
  assert.match(readFileSync(new URL('../js/vistas/manejo.js', import.meta.url), 'utf8'), /girada: \(\) => horizontal\.girada\(\) \}\);/);
  const css = readFileSync(new URL('../css/manejo.css', import.meta.url), 'utf8');
  assert.match(css, /\.mj-maq-hoyo\{[^}]*min-width:44px;min-height:44px/);
  assert.match(css, /\.mj-maq-flecha\{[^}]*min-height:56px/);
  const bloque = css.slice(css.indexOf('Las maquinitas de la Dulcería'));
  const anim = bloque.slice(bloque.indexOf('@media (prefers-reduced-motion:no-preference){'));
  assert.match(anim, /\.mj-maq-chap\{transition:transform 140ms/);
  assert.doesNotMatch(bloque.slice(0, bloque.indexOf('@media (prefers-reduced-motion:no-preference){')), /transition:|animation:/, 'fuera de «movimiento permitido» no hay transiciones');
  for (const ms of bloque.match(/(\d+)ms/g) || []) assert.ok(parseInt(ms, 10) <= 300, ms);
});

test('se juega acercándose a la maquinita: el gabinete más cercano, casi parado y fuera de su caja de choque', async () => {
  const { crearCiudad } = await import('../js/manejo/ciudad.js');
  const { maquinitaCerca, frentesMaquinitas, RADIO_MAQUINITA, RADIO_PARADA } = await import('../js/manejo/paradas.js');
  for (const estilo of ['ciudad', 'pueblo']) {
    const c = crearCiudad({ estilo }), p = c.paradas.find((q) => q.tipo === 'dulceria');
    assert.ok(p && p.mostrador, `${estilo}: la Dulcería sabe dónde está su mostrador`);
    const fr = frentesMaquinitas(p);
    assert.deepEqual(fr.map((f) => f.juego), M.JUEGOS.map((j) => j.id), 'un frente por juego, en orden');
    for (const f of fr) {
      assert.equal(maquinitaCerca(c.paradas, f.x, f.z, 0).juego, f.juego, 'enfrente de cada una sale la suya');
      assert.equal(maquinitaCerca(c.paradas, f.x, f.z, 5), null, 'a toda velocidad no');
      assert.ok(!c.cajas.some((b) => f.x > b.x0 && f.x < b.x1 && f.z > b.z0 && f.z < b.z1), 'el lugar para jugar no queda dentro de algo');
    }
    assert.equal(maquinitaCerca(c.paradas, p.x, p.z, 0), null, 'en la parada de la Dulcería se baja uno a comer (las maquinitas quedan a un lado)');
    assert.equal(maquinitaCerca(c.paradas, fr[1].x + 30, fr[1].z + 30, 0), null, 'de lejos no');
    assert.ok(RADIO_MAQUINITA < RADIO_PARADA);
  }
});
