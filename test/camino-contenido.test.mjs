// El camino por México: el contenido armado (data/camino.json) cumple el contrato (SPEC §6 y §8), está al día con sus fuentes
// (scripts/datos/camino*/) y cubre todas las zonas e intereses. Si falla «al día», corre `npm run build`.
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { armarCamino, validarParadas, cargarContexto, textoDe } from '../scripts/validar-camino.mjs';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const camino = armarCamino();
const mapa = JSON.parse(readFileSync(join(R, 'data/mapa-mexico.json'), 'utf8'));
const recetas = new Set(JSON.parse(readFileSync(join(R, 'data/recetas.json'), 'utf8')).map((r) => r.id));
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const ruta = camino.paradas.filter((p) => p.nivel === 'ruta'), destinos = camino.paradas.filter((p) => p.nivel === 'destino');

test('data/camino.json está al día con sus fuentes (si falla: npm run build)', () => {
  assert.ok(existsSync(join(R, 'data/camino.json')), 'falta data/camino.json: corre npm run build');
  const hecho = JSON.parse(readFileSync(join(R, 'data/camino.json'), 'utf8'));
  assert.deepEqual(hecho, JSON.parse(JSON.stringify(camino)), 'data/camino.json no coincide con scripts/datos/camino*/: corre npm run build');
});

test('la ruta de Granma: 20 paradas en orden, todas con su contenido', () => {
  assert.equal(camino.fmt, 2);
  assert.equal(camino.ruta.length, 20);
  assert.deepEqual(ruta.map((p) => p.id).sort(), [...camino.ruta].sort());
  for (const p of ruta) { assert.equal(p.comer.length, 3, p.id); assert.equal(p.palabras.length, 3, p.id); assert.ok(p.visitar.length === 3 || (p.id === 'guadalajara' && p.visitar.length === 4), `${p.id}: 3 lugares para visitar (Guadalajara 4, con la Cascada de Huaxtla)`); }
});

test('Guadalajara lista 4 lugares para visitar: la Cascada de Huaxtla va con su chip de entrada y su precio de $100 con el aviso de que puede variar', () => {
  const g = ruta.find((p) => p.id === 'guadalajara'), h = g.visitar.find((v) => v.id === 'cascada-de-huaxtla');
  assert.equal(g.visitar.length, 4);
  assert.ok(h && h.entrada === true && h.tipo === 'cascada');
  assert.match(h.desc.es, /\$100/); assert.match(h.desc.es, /sin previo aviso/); assert.match(h.desc.en, /\$100/); assert.match(h.desc.en, /without notice/);
});

test('destinos: de 44 a 50, ids únicos y sin repetir la ruta; Mazamitla está con su contenido completo', () => {
  assert.ok(destinos.length >= 44 && destinos.length <= 50, `hay ${destinos.length}`);
  const ids = camino.paradas.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos entre ruta y destinos');
  const m = destinos.find((p) => p.id === 'mazamitla');
  assert.ok(m, 'falta Mazamitla');
  assert.equal(m.ciudad, 'Mazamitla'); assert.equal(m.estado, 'jalisco'); assert.equal(m.tipo, 'pueblo-magico');
  for (const l of ['es', 'en']) assert.ok(m.intro[l].length > 60);
  assert.equal(m.comer.length, 3); assert.equal(m.palabras.length, 3); assert.equal(m.visitar.length, 3);
  assert.ok(/mazamitla/i.test(textoDe(m)), 'el texto habla de Mazamitla');
});

test('cada parada (ruta y destino) pasa el validador de contenido sin errores', () => {
  for (const [nombre, lista] of [['ruta', ruta], ['destinos', destinos]]) {
    const ctx = cargarContexto(nombre === 'destinos' ? 'scripts/datos/camino-destinos/destinos.json' : undefined);
    const crudas = lista.map((p) => ({ id: p.id, intro: p.intro, ...(p.dato ? { dato: p.dato } : {}), comer: p.comer, palabras: p.palabras, visitar: p.visitar }));
    const { errores } = validarParadas(crudas, ctx);
    assert.deepEqual(errores, [], nombre);
  }
});

test('cobertura: cada zona tiene al menos 3 destinos y cada interés al menos 5 lugares (ruta y destinos juntos)', () => {
  assert.equal(camino.zonas.length, 8); assert.equal(camino.intereses.length, 7);
  for (const z of camino.zonas) assert.ok(camino.paradas.filter((p) => p.zona === z.id).length >= 3, `zona ${z.id}`);
  for (const i of camino.intereses) assert.ok(camino.paradas.filter((p) => (p.intereses || []).includes(i.id)).length >= 5, `interés ${i.id}`);
  for (const p of camino.paradas) { assert.ok(camino.zonas.some((z) => z.id === p.zona), `${p.id}: zona`); assert.ok(p.intereses?.length >= 1 && p.intereses.length <= 4, `${p.id}: intereses`); }
});

test('geografía: cada parada cae en un estado que existe y las coordenadas están dentro de México', () => {
  const estados = new Set(mapa.estados.map((e) => e.id));
  for (const p of camino.paradas) {
    assert.ok(estados.has(p.estado), `${p.id}: estado ${p.estado}`);
    assert.ok(p.lon > -118.5 && p.lon < -86.5 && p.lat > 14.4 && p.lat < 32.8, `${p.id}: fuera de México`);
  }
});

test('las recetas enlazadas existen y los bilingües están completos', () => {
  for (const p of camino.paradas) {
    for (const c of p.comer) if (c.receta) assert.ok(recetas.has(c.receta), `${p.id}: receta ${c.receta}`);
    for (const l of ['es', 'en']) {
      assert.ok(p.intro[l].trim(), `${p.id}.intro.${l}`);
      for (const w of p.palabras) { assert.ok(w.sig[l] && w.uso[l] && w.ejemplo[l], `${p.id}.palabras.${l}`); }
    }
  }
});

test('derechos: ningún texto menciona otras apps, redes sociales o marcas ajenas, y no hay fotos ni enlaces', () => {
  const malo = /\b(instagram|tiktok|facebook|youtube|google maps|tripadvisor|airbnb|booking\.com|lonely planet|unsplash|shutterstock|wikipedia)\b/i;
  for (const p of camino.paradas) {
    const t = textoDe(p);
    assert.ok(!malo.test(norm(t)) , `${p.id}: nombra algo ajeno`);
    assert.ok(!/https?:\/\/|www\./i.test(t), `${p.id}: trae un enlace`);
  }
  assert.ok(!('imagenes' in camino) && camino.paradas.every((p) => !('foto' in p) && !('imagen' in p)), 'el camino no usa fotos ajenas: todo se dibuja con código');
});

test('«entrada»: el chip sale solo si el texto dice que se paga, y el texto que lo dice exige el chip', () => {
  const ctx = cargarContexto('scripts/datos/camino-destinos/destinos.json');
  const base = destinos.find((p) => p.visitar.some((v) => v.entrada === true));
  assert.ok(base, 'hay al menos un destino con entrada');
  const cruda = (visitar) => [{ id: base.id, intro: base.intro, ...(base.dato ? { dato: base.dato } : {}), comer: base.comer, palabras: base.palabras, visitar }];
  const i = base.visitar.findIndex((v) => v.entrada === true), con = base.visitar[i];
  assert.deepEqual(validarParadas(cruda(base.visitar), ctx).errores, [], 'tal cual está, pasa');
  const sinChip = base.visitar.map((v, k) => { if (k !== i) return v; const { entrada, ...resto } = v; return resto; });
  assert.ok(validarParadas(cruda(sinChip), ctx).errores.some((x) => /falta "entrada": true/.test(x)), 'texto que cobra sin chip → error');
  const sinTexto = base.visitar.map((v, k) => (k === i ? { ...v, desc: { es: 'Un lugar muy bonito para pasear.', en: 'A lovely place for a walk.' } } : v));
  assert.ok(validarParadas(cruda(sinTexto), ctx).errores.some((x) => /el texto no lo dice/.test(x)), 'chip sin texto → error');
  const falso = base.visitar.map((v, k) => (k === i ? { ...con, entrada: false } : v));
  assert.ok(validarParadas(cruda(falso), ctx).errores.some((x) => /solo puede ser true/.test(x)), '"entrada": false no se usa');
  const nombres = destinos.flatMap((p) => p.visitar.filter((v) => v.entrada === true).map((v) => v.id));
  for (const id of ['grutas-de-tolantongo', 'cenote-ik-kil', 'gran-cenote']) assert.ok(nombres.includes(id), `${id} va marcado con entrada`);
});

test('lugares para visitar: los 61 traen coordenada real (dentro de México y a menos de 450 km de su ciudad) para mostrar los km en línea recta', async () => {
  const { readFileSync } = await import('node:fs');
  const ley = (f) => JSON.parse(readFileSync(new URL(`../scripts/datos/camino/${f}`, import.meta.url), 'utf8'));
  const base = new Map(ley('base.json').paradas.map((p) => [p.id, p])); let n = 0;
  const { distanciaKm } = await import('../js/camino/destinos.js');
  for (const f of ['centro.json', 'centro-norte.json', 'norte.json', 'sur.json']) {
    const d = ley(f); for (const p of Array.isArray(d) ? d : d.paradas) for (const v of p.visitar) {
      n++; assert.ok(Number.isFinite(v.lat) && v.lat >= 14 && v.lat <= 33 && Number.isFinite(v.lon) && v.lon >= -118 && v.lon <= -86, `${p.id}/${v.id}: coordenada`);
      assert.ok(distanciaKm(base.get(p.id), v) <= 450, `${p.id}/${v.id}: a más de 450 km de su ciudad`);
    }
  }
  assert.equal(n, 61);
});
