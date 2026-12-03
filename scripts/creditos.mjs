// Genera CREDITS.md desde el registro de créditos (js/creditos.js). Lo corre el build; también se puede correr solo: node scripts/creditos.mjs
import { writeFileSync } from 'node:fs'; import { join, dirname } from 'node:path'; import { fileURLToPath } from 'node:url';
import { creditosMd, REGISTRO } from '../js/creditos.js';
export function escribirCreditos(raiz = join(dirname(fileURLToPath(import.meta.url)), '..')) { writeFileSync(join(raiz, 'CREDITS.md'), creditosMd()); return REGISTRO.length; }
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(`CREDITS.md: ${escribirCreditos()} renglones`);
