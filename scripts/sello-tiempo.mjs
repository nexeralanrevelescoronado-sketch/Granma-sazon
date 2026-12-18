// Sello de tiempo en la blockchain de Bitcoin (OpenTimestamps): prueba que el proyecto existía, tal cual, en una fecha.
// Arma un manifiesto con la huella SHA-256 de cada archivo y lo sella con `ots stamp`. Al servidor de sellos solo viaja
// la huella del manifiesto, nunca el código. Sin IA ni servicios de pago.
//
// Uso:  node scripts/sello-tiempo.mjs [ref]        sella una versión guardada en git (por defecto origin/main)
//       node scripts/sello-tiempo.mjs --en-curso   sella también lo que todavía no se guarda en git (el trabajo en curso)
// Después de unas horas (cuando Bitcoin confirma):  ots upgrade docs/sellos-de-tiempo/<carpeta>/manifiesto.txt.ots
// Para comprobarlo cualquier día:                    ots verify docs/sellos-de-tiempo/<carpeta>/manifiesto.txt.ots
// Requiere: git y el cliente libre `ots` (pip install opentimestamps-client).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const git = (...a) => execFileSync('git', a, { cwd: R, maxBuffer: 1 << 30 });
const enCurso = process.argv.includes('--en-curso');
const ref = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'origin/main';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const FUERA = /^(node_modules|dist|graphify-out)(\/|$)|^docs\/sellos-de-tiempo\//; // generados o enlaces; los sellos no se sellan a sí mismos

const commit = git('rev-parse', ref).toString().trim();
const arbol = git('rev-parse', `${commit}^{tree}`).toString().trim();
const fechaCommit = git('show', '-s', '--format=%cI', commit).toString().trim();
const historia = git('rev-list', '--count', commit).toString().trim();

let lineas = [];
if (enCurso) {
  // Lo que hay en la carpeta de trabajo ahora mismo: archivos guardados en git y los nuevos que aún no se guardan.
  const rutas = git('ls-files', '-co', '--exclude-standard', '-z').toString().split('\0').filter(Boolean);
  for (const r of [...new Set(rutas)].sort()) {
    const p = join(R, r);
    if (FUERA.test(r) || !existsSync(p) || !statSync(p).isFile()) continue;
    lineas.push(`${sha256(readFileSync(p))}  ${r}`);
  }
} else {
  // Cada archivo tal como quedó guardado en el commit (sin depender de lo que haya en la carpeta).
  const objetos = git('ls-tree', '-r', '-z', commit).toString().split('\0').filter(Boolean);
  for (const o of objetos) {
    const [meta, r] = o.split('\t'), [, tipo, blob] = meta.split(' ');
    if (tipo !== 'blob' || FUERA.test(r)) continue;
    lineas.push(`${sha256(git('cat-file', 'blob', blob))}  ${r}`);
  }
  lineas.sort((a, b) => a.slice(66).localeCompare(b.slice(66)));
}

const ahora = new Date().toISOString();
const carpeta = join(R, 'docs', 'sellos-de-tiempo', `${ahora.slice(0, 10)}-${commit.slice(0, 7)}${enCurso ? '-en-curso' : ''}`);
mkdirSync(carpeta, { recursive: true });
const cabecera = [
  '# Manifiesto de obra: Granma Sazón',
  '# © Granma Sazón. Todos los derechos reservados (ver LICENSE).',
  `# Fecha del manifiesto (UTC): ${ahora}`,
  `# Versión: ${enCurso ? 'trabajo en curso sobre el commit' : 'commit'} ${commit} (árbol ${arbol}, fecha del commit ${fechaCommit}, ${historia} commits de historia)`,
  `# Archivos: ${lineas.length}. Cada renglón es la huella SHA-256 del archivo y su ruta.`,
  '# Para comprobar un archivo: sha256sum <ruta> y compararlo con su renglón. El sello .ots prueba la fecha en Bitcoin.',
  '',
].join('\n');
const manifiesto = join(carpeta, 'manifiesto.txt');
writeFileSync(manifiesto, cabecera + lineas.join('\n') + '\n');
const huella = sha256(readFileSync(manifiesto));
console.log(`Manifiesto: ${manifiesto}\n${lineas.length} archivos · huella del manifiesto ${huella}`);
try {
  execFileSync('ots', ['stamp', manifiesto], { stdio: 'inherit' });
  console.log(`Sellado: ${manifiesto}.ots (pendiente de confirmar en Bitcoin; correr «ots upgrade» en unas horas)`);
} catch (e) {
  console.error('No se pudo sellar (¿está instalado «ots» y hay red hacia los servidores de OpenTimestamps?). El manifiesto quedó listo.');
  process.exitCode = 1;
}
