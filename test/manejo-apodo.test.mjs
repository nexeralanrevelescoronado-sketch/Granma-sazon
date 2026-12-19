// El apodo en las salas abiertas: cada quien puede escribir el suyo (dic 2026). El filtro del teléfono debe ser el mismo de la sala.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apodoValido, apodoConNumero, apodoAuto, RE_APODO_AUTO, entrarPublica } from '../js/vistas/manejo-amigos.js';
import { limpiarApodo } from '../servidor/comun/apodo.js';

const CASOS = ['Tía Chayo', '  Tía   Chayo ', 'Beto2', 'Colibrí 27', 'a'.repeat(16), 'a'.repeat(17), '', ' ', '<script>', 'ana@correo.com', 'pendejo', 'Pínche', 'FUCK', 'Tonto', 'ñandú', '😀', null, undefined, 42];

test('apodo escrito: el teléfono dice lo mismo que la sala (mismo filtro)', () => {
  for (const c of CASOS) assert.equal(apodoValido(c), limpiarApodo(c), String(c));
  const f = (ruta) => readFileSync(new URL(ruta, import.meta.url), 'utf8').match(/const FEAS = (\/.*\/i);/)[1];
  assert.equal(f('../js/vistas/manejo-amigos.js'), f('../servidor/comun/apodo.js'), 'la lista de palabras feas es la misma en los dos lados');
});

test('apodoConNumero: «Chayo 2» y siempre cabe en 16', () => {
  assert.equal(apodoConNumero('Chayo', 2), 'Chayo 2');
  for (const base of ['a'.repeat(16), 'Chayo Hernández G', 'x']) for (const k of [2, 3, 10]) { const r = apodoConNumero(base, k); assert.ok(r.length <= 16, r); assert.equal(apodoValido(r), r); }
});

// una sala falsa: el servidor dice «apodo-repetido» mientras haya alguien con ese apodo
function falsaSala(ocupados) {
  const usados = [];
  globalThis.location = { protocol: 'https:', host: 'x' };
  globalThis.WebSocket = class {
    constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; this.onopen?.(); }, 0); }
    send(txt) {
      const m = JSON.parse(txt); if (m.t !== 'hola') return; usados.push(m.apodo);
      const r = ocupados.includes(m.apodo) ? { t: 'error', e: 'apodo-repetido' } : { t: 'bienvenida', n: 1, ahora: Date.now(), lugar: 'ciudad', cupo: 8, anfitrion: 1, salida: null, ronda: 0, jugadores: [{ n: 1, apodo: m.apodo, veh: 'deportivo' }], metas: [], publica: true };
      setTimeout(() => this.onmessage?.({ data: JSON.stringify(r) }), 0);
    }
    close() { this.readyState = 3; }
  };
  return usados;
}

test('entrarPublica: el apodo escrito se manda tal cual; si está ocupado, se prueba con número; uno inválido se cambia por uno al azar', async () => {
  let usados = falsaSala([]);
  let r = await entrarPublica({ lugar: 'ciudad', apodo: 'Tía Chayo', veh: 'deportivo', espera: 500 });
  assert.equal(r.ok, true); assert.equal(r.apodo, 'Tía Chayo'); assert.deepEqual(usados, ['Tía Chayo']); r.cliente.cerrar();

  usados = falsaSala(['Tía Chayo', 'Tía Chayo 2']);
  r = await entrarPublica({ lugar: 'ciudad', apodo: 'Tía Chayo', veh: 'deportivo', espera: 500 });
  assert.equal(r.apodo, 'Tía Chayo 3'); assert.deepEqual(usados, ['Tía Chayo', 'Tía Chayo 2', 'Tía Chayo 3']); r.cliente.cerrar();

  usados = falsaSala([]);
  r = await entrarPublica({ lugar: 'ciudad', apodo: 'pendejo', veh: 'deportivo', espera: 500 });
  assert.match(r.apodo, RE_APODO_AUTO, 'un apodo que la sala rechazaría nunca sale del teléfono'); assert.match(usados[0], RE_APODO_AUTO); r.cliente.cerrar();

  usados = falsaSala([]);
  r = await entrarPublica({ lugar: 'ciudad', apodo: apodoAuto(), veh: 'deportivo', espera: 500 });
  assert.match(r.apodo, RE_APODO_AUTO); r.cliente.cerrar();
});
