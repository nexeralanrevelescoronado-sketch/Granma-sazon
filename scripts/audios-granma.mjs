// Grabaciones de Granma (la voz real de la mamá del dueño). Las frases y sus códigos salen de data/frases-granma.json.
//   node scripts/audios-granma.mjs estado                    → cuántas frases hay grabadas, por ronda
//   node scripts/audios-granma.mjs procesar <carpeta>        → limpia, empareja el volumen y guarda en assets/audio/granma/
//   node scripts/audios-granma.mjs procesar <archivo> --desde G-A05
//        una sola grabación larga, con 2 segundos de silencio entre frase y frase, EN EL ORDEN DE LA LISTA a partir de esa frase
// <carpeta>: un archivo por frase y el código en el nombre («G-A01.m4a», «G-R05-P03 grabación.m4a»…); el orden no importa.
// Opción --salida <carpeta> (para probar). Después: npm run build (arma data/audios.json y el paquete «La voz de Granma»).
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, statSync, existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { codigoDe } from './frases-granma.mjs';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const frases = JSON.parse(readFileSync(join(RAIZ, 'data', 'frases-granma.json'), 'utf8')), porCodigo = new Map(frases.map((f) => [f.codigo, f])), codigos = frases.map((f) => f.codigo);
const [, , orden, ...resto] = process.argv;
const opcion = (n, d) => { const i = resto.indexOf(`--${n}`); return i < 0 ? d : resto[i + 1]; };
const SALIDA = opcion('salida', join(RAIZ, 'assets', 'audio', 'granma'));
// Limpieza: quita el retumbo grave y el soplido de fondo, recorta el silencio de las orillas y empareja el volumen (−16 LUFS, lo habitual para voz en celular).
// No cambia el timbre ni el acento: la voz es la de la persona.
const LIMPIA = 'highpass=f=70,afftdn=nf=-25,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.25,areverse,loudnorm=I=-16:TP=-1.5:LRA=11';
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args]);
const dura = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim();
const AUDIO = /\.(m4a|mp3|wav|aac|caf|ogg|opus|flac|mp4|mov|webm|3gp|amr)$/i;


function guardar(entrada, codigo, extra = []) {
  const f = porCodigo.get(codigo), destino = join(SALIDA, `${codigo}.m4a`);
  ff([...extra, '-i', entrada, '-vn', '-af', LIMPIA, '-ac', '1', '-ar', '44100', '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', destino]);
  const s = dura(destino), palabras = f.texto.split(/\s+/).length, minimo = palabras * 0.18, maximo = palabras * 1.1 + 3;
  const raro = s < minimo ? ' ⚠ muy corta: ¿se cortó?' : s > maximo ? ' ⚠ muy larga: ¿trae dos frases o mucho silencio?' : '';
  console.log(`${codigo.padEnd(10)} ${s.toFixed(1).padStart(5)} s${raro}  «${f.texto.slice(0, 60)}»`);
  return !!raro;
}
if (orden === 'estado') {
  const hechas = existsSync(SALIDA) ? new Set(readdirSync(SALIDA).map((f) => codigoDe(f, codigos)).filter(Boolean)) : new Set();
  for (const r of ['1', '2', '3', '4', '5']) { const l = frases.filter((f) => f.ronda === r), h = l.filter((f) => hechas.has(f.codigo)).length; console.log(`Ronda ${r}: ${h} de ${l.length}`); }
  console.log(`Total: ${[...hechas].filter((c) => porCodigo.has(c)).length} de ${frases.length}`);
} else if (orden === 'procesar') {
  const entrada = resto.find((a, i) => !a.startsWith('--') && !(resto[i - 1] || '').startsWith('--'));
  if (!entrada || !existsSync(entrada)) { console.error('Uso: node scripts/audios-granma.mjs procesar <carpeta|archivo> [--desde G-A05]'); process.exit(2); }
  mkdirSync(SALIDA, { recursive: true }); let avisos = 0, n = 0;
  if (statSync(entrada).isDirectory()) {
    const archivos = readdirSync(entrada).filter((f) => AUDIO.test(f)).sort((a, b) => a.localeCompare(b, 'es', { numeric: true })), vistos = new Map(), sinCodigo = [], raros = [];
    // (si un nombre trae un código que no existe, por ejemplo «G-A99», cuenta como «sin código»)
    for (const f of archivos) { const c = codigoDe(f, codigos); if (!c) sinCodigo.push(f); else vistos.set(c, [...(vistos.get(c) || []), f]); }
    const dobles = [...vistos].filter(([, v]) => v.length > 1);
    if (sinCodigo.length || raros.length || dobles.length) {
      if (sinCodigo.length) console.error(`Sin código en el nombre (deben empezar con un código de la lista: «G-A01», «G-L12», «G-R05-P03»…): ${sinCodigo.join(', ')}`);
      if (raros.length) console.error(`Código que no está en la lista: ${raros.join(', ')}`);
      if (dobles.length) console.error(`Dos audios para la misma frase (deja solo el bueno): ${dobles.map(([c, v]) => `${c}: ${v.join(' / ')}`).join(' · ')}`);
      process.exit(1);
    }
    for (const [c, [f]] of [...vistos].sort((a, b) => frases.findIndex((x) => x.codigo === a[0]) - frases.findIndex((x) => x.codigo === b[0]))) { if (guardar(join(entrada, f), c)) avisos++; n++; }
  } else {
    const desde = opcion('desde', frases[0].codigo), i0 = frases.findIndex((f) => f.codigo === desde.toUpperCase());
    if (i0 < 0) { console.error(`--desde ${desde}: ese código no está en la lista.`); process.exit(1); }
    const log = spawnSync('ffmpeg', ['-hide_banner', '-i', entrada, '-af', 'silencedetect=noise=-38dB:d=1.2', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const total = dura(entrada), ini = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]), fin = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
    const cortes = []; let t = 0;
    ini.forEach((s, i) => { if (s - t > 0.4) cortes.push([Math.max(0, t - 0.15), s + 0.15]); t = fin[i] ?? total; });
    if (total - t > 0.4) cortes.push([Math.max(0, t - 0.15), total]);
    if (cortes.length > frases.length - i0) { console.error(`Hay ${cortes.length} grabaciones y desde ${desde} solo quedan ${frases.length - i0} frases. Revisa pausas largas a media frase.`); process.exit(1); }
    cortes.forEach(([a, b], i) => { if (guardar(entrada, frases[i0 + i].codigo, ['-ss', String(a), '-to', String(b)])) avisos++; n++; });
    console.log('Se dio por bueno el orden de la lista: escucha dos o tres audios para confirmar que cada uno dice su frase.');
  }
  console.log(`\n${n} frases listas.${avisos ? ` ${avisos} con aviso: escúchalas.` : ''} Lo que falte se sigue oyendo con la voz del teléfono. Luego: npm run build`);
} else { console.error('Uso: node scripts/audios-granma.mjs estado | procesar <carpeta|archivo> [--desde G-A05]'); process.exit(2); }
