// Que ningún archivo de la app tenga un error de escritura: uno solo deja en blanco toda una pantalla.
// (Así se rompió el Perfil: un comentario «//» se comió el «} catch {» de la misma línea y la vista ya no cargaba.)
// También revisa que cada import apunte a un archivo que existe y a nombres que ese archivo sí exporta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const listar = (d) => readdirSync(d).flatMap((n) => { const r = join(d, n); return statSync(r).isDirectory() ? listar(r) : /\.(m?js)$/.test(n) ? [r] : []; });
const archivos = [...['js', 'assets', 'functions', 'servidor'].filter((d) => existsSync(join(R, d))).flatMap((d) => listar(join(R, d))), join(R, 'sw.js')]
  .filter((f) => !f.includes(`${'assets'}/oido/vosk`) && !f.includes('node_modules'));

test('ningún archivo de la app tiene errores de escritura', () => {
  const malos = [];
  for (const f of archivos) {
    try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
    catch (e) { malos.push(`${relative(R, f)}: ${String(e.stderr).split('\n').find((l) => /Error/.test(l)) || 'error'}`); }
  }
  assert.deepEqual(malos, [], malos.join('\n'));
});

test('cada import apunta a un archivo que existe y a nombres que sí se exportan', () => {
  const exportsDe = new Map(), malos = [];
  const exporta = (f) => {
    if (exportsDe.has(f)) return exportsDe.get(f);
    const s = readFileSync(f, 'utf8'), n = new Set();
    const ID = '[\\p{L}\\p{N}_$]+';
    for (const m of s.matchAll(new RegExp(`export\\s+(?:async\\s+)?(?:function\\*?|class)\\s+(${ID})`, 'gu'))) n.add(m[1]);
    // export const A = 1, B = 2: cada nombre seguido de «=» en la misma línea, sin contar lo que va entre paréntesis o llaves
    for (const m of s.matchAll(/^export\s+(?:const|let|var)\s+(.*)$/gmu)) { let l = m[1], prev; do { prev = l; l = l.replace(/\([^()]*\)|\{[^{}]*\}|\[[^\[\]]*\]/g, ''); } while (l !== prev); for (const d of l.matchAll(new RegExp(`(?:^|,)\\s*(${ID})\\s*=`, 'gu'))) n.add(d[1]); }
    for (const m of s.matchAll(/export\s+(?:const|let|var)\s+\{([^}]*)\}/g)) for (const x of m[1].split(',')) n.add(x.split(':').pop().trim());
    for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) for (const x of m[1].split(',')) { const p = x.trim().split(/\s+as\s+/); if (p[0]) n.add((p[1] || p[0]).trim()); }
    if (/export\s+default/.test(s)) n.add('default');
    if (/export\s+\*\s+from/.test(s)) n.add('*');
    exportsDe.set(f, n); return n;
  };
  for (const f of archivos) {
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(/import\s+(?:([\p{L}\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?\s*(?:\*\s+as\s+[\w$]+\s*)?from\s+['"](\.{1,2}\/[^'"]+)['"]/gu)) {
      const destino = join(dirname(f), m[3]);
      if (!existsSync(destino)) { malos.push(`${relative(R, f)}: no existe ${m[3]}`); continue; }
      const ex = exporta(destino); if (ex.has('*')) continue;
      if (m[1] && !ex.has('default')) malos.push(`${relative(R, f)}: ${m[3]} no tiene export default`);
      for (const x of (m[2] || '').split(',')) { const nombre = x.trim().split(/\s+as\s+/)[0].trim(); if (nombre && !ex.has(nombre)) malos.push(`${relative(R, f)}: ${m[3]} no exporta «${nombre}»`); }
    }
    for (const m of s.matchAll(/import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) if (!existsSync(join(dirname(f), m[1]))) malos.push(`${relative(R, f)}: no existe ${m[1]}`);
  }
  assert.deepEqual(malos, [], malos.join('\n'));
});

test('las pruebas en navegador usan la versión vigente del aviso de privacidad (si no, se quedan atoradas en «aceptar»)', () => {
  const vigente = readFileSync(join(R, 'js', 'legal.js'), 'utf8').match(/VERSION_LEGAL = '([^']+)'/)[1], viejas = [];
  for (const n of readdirSync(join(R, 'scripts')).filter((n) => /^qa-.*\.mjs$/.test(n)))
    for (const m of readFileSync(join(R, 'scripts', n), 'utf8').matchAll(/legal:\s*'([0-9-]+)'/g)) if (m[1] !== vigente) viejas.push(`${n}: ${m[1]}`);
  assert.deepEqual(viejas, [], `cambia a '${vigente}': ${viejas.join(', ')}`);
});
