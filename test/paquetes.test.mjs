// Los paquetes descargables llevan la huella de sus datos «vivos»: si cambia, la app pone al día lo que la persona ya había bajado
// (si no, el service worker sirve para siempre la copia vieja y las recetas nuevas no salen en su teléfono).
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const leer = (r) => readFileSync(new URL('../' + r, import.meta.url));
const { paquetes } = JSON.parse(leer('data/paquetes.json'));
const huella = (p) => { const h = createHash('sha1'); for (const r of p.vivos) h.update(r + '\0').update(leer(r)); return h.digest('hex').slice(0, 10); };

test('recetas, historia, cotorreo y consejos llevan su huella, calculada con el contenido real', () => {
  for (const id of ['recetas', 'historia', 'cotorreo', 'consejos']) {
    const p = paquetes.find((x) => x.id === id);
    assert.ok(p.datos && p.vivos.length, `${id} sin huella de datos`);
    assert.equal(p.datos, huella(p), `${id}: la huella no corresponde al contenido (falta correr npm run build)`);
    for (const v of p.vivos) assert.ok(p.archivos.includes(v), `${id}: ${v} no es del paquete`);
  }
});
test('lo pesado y de versión fija (Biblia, modelos de voz) nunca se vuelve a bajar solo', () => {
  for (const id of ['biblia', 'oido-en', 'oido-es']) { const p = paquetes.find((x) => x.id === id); assert.equal(p.vivos.length, 0, id); assert.equal(p.datos, undefined, id); }
});
test('«Recetas» pone al día las recetas nuevas y la lista de regiones', () => {
  const p = paquetes.find((x) => x.id === 'recetas');
  assert.ok(p.vivos.includes('data/recetas.json'));
  const regs = JSON.parse(leer('data/regiones.json')), ids = new Set(JSON.parse(leer('data/recetas.json')).map((r) => r.id));
  for (const g of [...regs.regiones, ...regs.temas]) for (const id of g.recetas) assert.ok(ids.has(id), `${g.id}: la receta ${id} no existe`);
});
test('la app trae lo necesario para ponerlas al día y no perder el aviso «Actualizar»', () => {
  const d = leer('js/descargas.js').toString(), a = leer('js/actualizar.js').toString(), app = leer('js/app.js').toString();
  assert.match(d, /export async function ponerAlDia/); assert.match(d, /datos: p\.datos/);
  assert.match(a, /seguir\(reg\.installing\)/, 'debe seguir a la versión que ya se está instalando');
  assert.match(app, /ponerAlDia/);
  assert.match(leer('js/datos.js').toString(), /refrescarPaquete\('recetas'\)/, 'las recetas se comprueban contra la lista de regiones');
  assert.match(a, /puedeSola/, 'la versión nueva entra sola si acaba de abrir y no ha tocado nada');
});
