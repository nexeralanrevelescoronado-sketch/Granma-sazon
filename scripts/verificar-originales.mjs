// «El Camino de las Escrituras»: comprueba, sin IA, que cada palabra hebrea, aramea o griega de las fichas de estudio
// está de verdad en el versículo que cita, leyendo los textos originales públicos.
//
//   node scripts/verificar-originales.mjs --bajar     baja los textos a .originales/ (una vez; unos 60 MB, no se suben al repositorio)
//   node scripts/verificar-originales.mjs             comprueba scripts/datos/escrituras/fichas.json
//   node scripts/verificar-originales.mjs gen.22.2    muestra ese versículo en RV1909, KJV y su idioma original, palabra por palabra
//   node scripts/verificar-originales.mjs --lxx gen.22.2   lo mismo y, además, la Septuaginta de ese versículo y sus vecinos
//
// Qué se lee (solo para comprobar: ninguno de estos textos se copia a la app ni al repositorio):
//   · hebreo y arameo: Westminster Leningrad Codex con lemas (Open Scriptures Hebrew Bible) y el diccionario hebreo de Strong;
//   · griego del Nuevo Testamento: SBLGNT con lemas (MorphGNT);
//   · griego del Antiguo Testamento: Septuaginta de Rahlfs (1935) con lemas.
// No forma parte de `npm test` porque necesita bajar esos textos. Las excepciones revisadas a mano, con su razón, están en
// scripts/datos/escrituras/originales-revisados.json.
import { readFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const F = process.env.ORIGINALES || join(RAIZ, '.originales');
const J = (...p) => JSON.parse(readFileSync(join(RAIZ, ...p), 'utf8'));
const LIBROS = J('data', 'biblia', 'libros.json').libros;
const ORDEN = LIBROS.map((l) => l.id);
const esNT = (id) => ORDEN.indexOf(id) >= 39;
const OSIS = { gen: 'Gen', exo: 'Exod', lev: 'Lev', num: 'Num', deu: 'Deut', jos: 'Josh', jue: 'Judg', rut: 'Ruth', '1sa': '1Sam', '2sa': '2Sam', '1re': '1Kgs', '2re': '2Kgs', '1cr': '1Chr', '2cr': '2Chr', esd: 'Ezra', neh: 'Neh', est: 'Esth', job: 'Job', sal: 'Ps', pro: 'Prov', ecl: 'Eccl', can: 'Song', isa: 'Isa', jer: 'Jer', lam: 'Lam', eze: 'Ezek', dan: 'Dan', ose: 'Hos', joe: 'Joel', amo: 'Amos', abd: 'Obad', jon: 'Jonah', miq: 'Mic', nah: 'Nah', hab: 'Hab', sof: 'Zeph', hag: 'Hag', zac: 'Zech', mal: 'Mal' };
const LXX_NOMBRES = { jos: ['JoshB', 'JoshA'], jue: ['JudgB', 'JudgA'], ecl: ['Qoh'], can: ['Cant'], dan: ['DanTh', 'DanOG'] };
const NT_ARCH = ['61-Mt', '62-Mk', '63-Lk', '64-Jn', '65-Ac', '66-Ro', '67-1Co', '68-2Co', '69-Ga', '70-Eph', '71-Php', '72-Col', '73-1Th', '74-2Th', '75-1Ti', '76-2Ti', '77-Tit', '78-Phm', '79-Heb', '80-Jas', '81-1Pe', '82-2Pe', '83-1Jn', '84-2Jn', '85-3Jn', '86-Jud', '87-Re'];

// ------------------------------------------------------------------ bajar
function bajar() {
  const GH = 'https://raw.githubusercontent.com';
  const lista = [
    ...Object.values(OSIS).map((o) => [`${GH}/openscriptures/morphhb/master/wlc/${o}.xml`, `wlc/${o}.xml`]),
    [`${GH}/openscriptures/morphhb/master/wlc/VerseMap.xml`, 'wlc/VerseMap.xml'],
    [`${GH}/openscriptures/strongs/master/hebrew/strongs-hebrew-dictionary.js`, 'strongs-he.js'],
    ...NT_ARCH.map((n) => [`${GH}/morphgnt/sblgnt/master/${n}-morphgnt.txt`, `morphgnt/${n}-morphgnt.txt`]),
    [`${GH}/eliranwong/LXX-Rahlfs-1935/master/01_wordlist_unicode/text_accented.csv`, 'lxx/text_accented.csv'],
    [`${GH}/eliranwong/LXX-Rahlfs-1935/master/02_lexemes/OSSP_lexemes.csv`, 'lxx/OSSP_lexemes.csv'],
    [`${GH}/eliranwong/LXX-Rahlfs-1935/master/08_versification/ossp/versification_original.csv`, 'lxx/versification_original.csv'],
  ];
  for (const [url, dest] of lista) {
    const a = join(F, dest);
    if (existsSync(a)) continue;
    mkdirSync(dirname(a), { recursive: true });
    process.stdout.write(`bajando ${dest}…\n`);
    execFileSync('curl', ['-fsSL', '--retry', '3', '-o', a, url], { stdio: 'inherit' });
  }
  console.log(`✔ textos originales en ${F}`);
}

// ------------------------------------------------------------------ normalizar
const FINALES = { 'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ' };
const consHe = (s) => [...String(s)].filter((c) => c >= 'א' && c <= 'ת').map((c) => FINALES[c] || c).join('');
const sinPuntos = (s) => String(s).replace(/[֑-ׇ]/g, '').replace(/\//g, '');
const llaveGr = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ς/g, 'σ').replace(/[^α-ω]/g, '');
const trozosHe = (s) => String(s).replace(/[־-]/g, ' ').split(/\s+/).filter(Boolean);

// ------------------------------------------------------------------ fuentes
let _strong, _lemasHe, _mapa, _lemasNT, _lxx, _formasHe;
const _he = new Map(), _nt = new Map();
function strong() {
  if (_strong) return _strong;
  const t = readFileSync(join(F, 'strongs-he.js'), 'utf8');
  _strong = JSON.parse(t.slice(t.indexOf('{', t.indexOf('strongsHebrewDictionary')), t.lastIndexOf('}') + 1));
  return _strong;
}
const lemasHe = () => (_lemasHe ||= new Set(Object.values(strong()).map((e) => consHe(e.lemma))));
function mapaKJV() {   // la King James y la Reina-Valera numeran algunos versículos distinto que el hebreo
  if (_mapa) return _mapa;
  _mapa = new Map();
  for (const m of readFileSync(join(F, 'wlc', 'VerseMap.xml'), 'utf8').matchAll(/<verse wlc="([^"]+)" kjv="([^"]+)"/g)) if (!_mapa.has(m[2])) _mapa.set(m[2], m[1]);
  return _mapa;
}
function libroHe(libro) {
  if (_he.has(libro)) return _he.get(libro);
  const vs = new Map();
  for (const m of readFileSync(join(F, 'wlc', `${OSIS[libro]}.xml`), 'utf8').matchAll(/<verse osisID="([^"]+)">([\s\S]*?)<\/verse>/g)) {
    const ws = [];
    for (const w0 of m[2].matchAll(/<w lemma="([^"]*)"[^>]*>([\s\S]*?)<\/w>/g)) {
      const w = [w0[0], w0[1], w0[2].replace(/<[^>]+>/g, '')];   // algunas palabras traen una letra marcada (grande o pequeña) dentro de <seg>
      const lemas = w[1].split('/').map((x) => (x.match(/^\d+/) || [])[0]).filter(Boolean).map((n) => { const e = strong()['H' + n]; return e ? { lema: sinPuntos(e.lemma), glosa: (e.strongs_def || e.kjv_def || '').slice(0, 60) } : { lema: '' }; });
      ws.push({ texto: sinPuntos(w[2]), puntos: w[2].replace(/[֑-ֽ֯׀]/g, '').replace(/\//g, ''), cons: consHe(w[2]), lemas });
    }
    vs.set(m[1], ws);
  }
  _he.set(libro, vs);
  return vs;
}
function hebreo(libro, cap, v) {
  if (!OSIS[libro]) return null;
  const kjv = `${OSIS[libro]}.${cap}.${v}`, ref = mapaKJV().get(kjv) || kjv;
  return { ref, palabras: libroHe(libro).get(ref) || null };
}
function formaEnAT(c) {
  if (!_formasHe) { _formasHe = new Set(); for (const id of ORDEN.slice(0, 39)) for (const ws of libroHe(id).values()) for (const w of ws) _formasHe.add(w.cons); }
  return _formasHe.has(c);
}
function libroNT(libro) {
  if (_nt.has(libro)) return _nt.get(libro);
  const vs = new Map();
  for (const l of readFileSync(join(F, 'morphgnt', `${NT_ARCH[ORDEN.indexOf(libro) - 39]}-morphgnt.txt`), 'utf8').split('\n')) {
    const p = l.split(' ');
    if (p.length < 7) continue;
    const k = `${+p[0].slice(2, 4)}:${+p[0].slice(4, 6)}`;
    if (!vs.has(k)) vs.set(k, []);
    vs.get(k).push({ forma: p[5], lema: p[6], k1: llaveGr(p[5]), k2: llaveGr(p[6]) });
  }
  _nt.set(libro, vs);
  return vs;
}
const griegoNT = (libro, cap, v) => libroNT(libro).get(`${cap}:${v}`) || null;
function lemasNT() {
  if (_lemasNT) return _lemasNT;
  _lemasNT = new Set();
  for (const id of ORDEN.slice(39)) for (const ws of libroNT(id).values()) for (const w of ws) { _lemasNT.add(w.k1); _lemasNT.add(w.k2); }
  return _lemasNT;
}
function lxxLibro(libro) {
  if (!_lxx) {
    const col = (n) => readFileSync(join(F, 'lxx', n), 'utf8').split('\n').map((l) => { const c = l.split('\t'); return (c[c.length - 1] || '').trim(); });
    const formas = col('text_accented.csv'), lemas = col('OSSP_lexemes.csv');
    const inicio = readFileSync(join(F, 'lxx', 'versification_original.csv'), 'utf8').split('\n').filter(Boolean).map((l) => { const [n, r] = l.split('\t'); return [+n, r.trim()]; });
    _lxx = new Map();
    for (let i = 0; i < inicio.length; i++) {
      const [n, r] = inicio[i], fin = i + 1 < inicio.length ? inicio[i + 1][0] : formas.length + 1, [lib, c, v] = r.split('.');
      if (!_lxx.has(lib)) _lxx.set(lib, []);
      const ws = [];
      for (let k = n; k < fin; k++) if (formas[k - 1]) ws.push({ forma: formas[k - 1], lema: lemas[k - 1] || '', k1: llaveGr(formas[k - 1]), k2: llaveGr(lemas[k - 1] || '') });
      _lxx.get(lib).push({ libroLXX: lib, cap: +c, v: +v, ref: `${c}:${v}`, palabras: ws });
    }
  }
  return (LXX_NOMBRES[libro] || [OSIS[libro]]).flatMap((n) => _lxx.get(n) || []);
}

// ------------------------------------------------------------------ mostrar un versículo
function mostrar(refs, conLXX) {
  for (const a of refs) {
    const [l, c, v] = a.split(/[.:]/), cap = +c, ver = +v;
    let es, en;
    try { es = J('data', 'biblia', 'rv1909', `${l}.json`).c[cap - 1][ver - 1]; en = J('data', 'biblia', 'kjv', `${l}.json`).c[cap - 1][ver - 1]; } catch { /* abajo */ }
    if (!es || !en) { console.log(`!! ${a}: no existe ese versículo`); continue; }
    console.log(`\n=== ${l} ${cap}:${ver}\n RV1909: ${es}\n KJV:    ${en}`);
    if (esNT(l)) {
      const ws = griegoNT(l, cap, ver);
      console.log(' GRIEGO (forma del texto → lema):\n' + (ws ? ws.map((w) => `   ${w.forma} → ${w.lema}`).join('\n') : '   (no encontrado con esa numeración)'));
      continue;
    }
    const h = hebreo(l, cap, ver);
    console.log(` HEBREO/ARAMEO ${h.ref} (sin puntos | con puntos → lema: sentido):\n` + (h.palabras ? h.palabras.map((w) => `   ${w.texto} | ${w.puntos} → ${w.lemas.map((x) => `${x.lema} (${x.glosa || ''})`).join(' + ')}`).join('\n') : '   (no encontrado)'));
    if (!conLXX) continue;
    const [, hc, hv] = h.ref.split('.');
    const cerca = (x) => [[cap, ver], [+hc, +hv], ...(l === 'sal' ? [[cap - 1, ver], [cap - 1, +hv]] : [])].some(([cc, vv]) => x.cap === cc && Math.abs(x.v - vv) <= 1);
    console.log(' SEPTUAGINTA (su numeración puede variar). Versículos cercanos:');
    for (const x of lxxLibro(l).filter(cerca)) console.log(`   [${x.libroLXX} ${x.ref}] ${x.palabras.map((w) => `${w.forma}(${w.lema})`).join(' ')}`);
  }
}

// ------------------------------------------------------------------ comprobar las fichas
export function comprobar(fichas) {
  const avisos = [];
  for (const f of fichas) {
    const nt = esNT(f.libro);
    for (const p of f.palabras || []) {
      const dp = `${f.libro} «${p.es}»`, { cap, v } = p.ref, cad = p.cadena || [];
      const A = (palabra, m) => avisos.push({ llave: `${f.libro}|${p.es}|${palabra}`, texto: `${dp}: ${m}` });
      if (!nt) {
        const o = cad[0], g = cad[1], h = hebreo(f.libro, cap, v);
        if (o && h && h.palabras) for (const t of trozosHe(o.palabra)) {
          const c = consHe(t);
          if (!h.palabras.some((w) => w.cons.includes(c) || w.lemas.some((x) => x.lema && consHe(x.lema) === c))) A(o.palabra, `«${t}» no aparece en el hebreo de ${h.ref}`);
        }
        if (g && g.idioma === 'gr') {
          const delNT = g.nota && /Nuevo Testamento/.test(g.nota.es) && !/Septuaginta/.test(g.nota.es);
          for (const t of g.palabra.split(/\s+/)) {
            const k = llaveGr(t);
            if (k.length < 3) continue;
            if (delNT) { if (!lemasNT().has(k)) A(g.palabra, `«${t}» no aparece en el griego del Nuevo Testamento`); continue; }
            const hc = h && h.ref ? +h.ref.split('.')[1] : cap;
            const donde = lxxLibro(f.libro).filter((x) => x.palabras.some((w) => w.k1 === k || w.k2 === k));
            if (!donde.length) A(g.palabra, `«${t}» no aparece en la Septuaginta de este libro`);
            else if (f.libro !== 'jer' && !donde.some((x) => Math.abs(x.cap - cap) <= 1 || Math.abs(x.cap - hc) <= 1)) A(g.palabra, `«${t}» está en la Septuaginta del libro, pero no cerca de ${cap}:${v}`);
          }
        }
      } else {
        const g = cad[cad.length - 1], o = cad.length > 1 ? cad[0] : null, ws = griegoNT(f.libro, cap, v);
        if (g && ws) for (const t of g.palabra.split(/\s+/)) { const k = llaveGr(t); if (k.length > 1 && !ws.some((w) => w.k1 === k || w.k2 === k)) A(g.palabra, `«${t}» no aparece en el griego de ${f.libro} ${cap}:${v}`); }
        if (o && o.idioma !== 'gr') for (const t of trozosHe(o.palabra)) { const c = consHe(t); if (c.length > 1 && !lemasHe().has(c) && !formaEnAT(c)) A(o.palabra, `«${t}» no aparece en el hebreo del Antiguo Testamento`); }
      }
    }
  }
  return avisos;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2);
  if (args.includes('--bajar')) bajar();
  else if (!existsSync(join(F, 'wlc')) || !readdirSync(join(F, 'wlc')).length) { console.log('Faltan los textos originales. Bájalos una vez con:  node scripts/verificar-originales.mjs --bajar'); process.exit(2); }
  else if (args.some((a) => /^[1-3]?[a-z]+[.:]\d+[.:]\d+$/.test(a))) mostrar(args.filter((a) => !a.startsWith('--')), args.includes('--lxx'));
  else {
    const fichas = J('scripts', 'datos', 'escrituras', 'fichas.json');
    const revisados = existsSync(join(RAIZ, 'scripts', 'datos', 'escrituras', 'originales-revisados.json')) ? J('scripts', 'datos', 'escrituras', 'originales-revisados.json') : {};
    const avisos = comprobar(fichas), sinRazon = avisos.filter((a) => !revisados[a.llave]);
    const palabras = fichas.reduce((n, f) => n + f.palabras.length, 0), eslabones = fichas.reduce((n, f) => n + f.palabras.reduce((m, p) => m + p.cadena.length, 0), 0);
    for (const a of avisos) console.log(revisados[a.llave] ? `· revisado: ${a.texto} → ${revisados[a.llave]}` : `✗ ${a.texto}   (llave: ${a.llave})`);
    const deMas = Object.keys(revisados).filter((k) => !avisos.some((a) => a.llave === k));
    for (const k of deMas) console.log(`✗ «${k}» está en originales-revisados.json pero ya no hace falta`);
    console.log(`${sinRazon.length || deMas.length ? '✗' : '✔'} originales: ${fichas.length} fichas, ${palabras} palabras, ${eslabones} eslabones; ${avisos.length - sinRazon.length} revisados a mano, ${sinRazon.length} sin comprobar`);
    process.exit(sinRazon.length || deMas.length ? 1 : 0);
  }
}
