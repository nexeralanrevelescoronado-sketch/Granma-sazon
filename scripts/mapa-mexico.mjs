// Genera data/mapa-mexico.json: los 32 estados de México como anillos enteros ya proyectados.
//
// FUENTE Y DERECHOS: Natural Earth (naturalearthdata.com), «Admin 1 – States, Provinces», escala 10m. Natural Earth es de DOMINIO PÚBLICO
// (no pide atribución ni regalías, también para uso comercial); aun así se acredita en CREDITS.md. Este script solo transforma esos datos
// (proyecta y simplifica); el dibujo que ve la persona sale de ellos con código propio. No se usa ninguna imagen ni mapa de terceros.
//
// Uso (solo hace falta al regenerar; el resultado ya está en el repo):
//   1) bajar ne_10m_admin_1_states_provinces.geojson de https://github.com/nvkelso/natural-earth-vector (carpeta geojson/)
//   2) npm i --no-save mapshaper   (herramienta de desarrollo; NO se envía a la app; o MAPSHAPER=ruta/al/ejecutable)
//   3) node scripts/mapa-mexico.mjs ruta/a/ne_10m_admin_1_states_provinces.geojson [porcentaje]
//
// mapshaper simplifica con topología (las fronteras compartidas se simplifican juntas, así los estados encajan sin rendijas).
// La proyección y sus parámetros quedan escritos en el JSON y en js/camino/geo.js, que la repite en el navegador para colocar las ciudades.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const R = join(dirname(fileURLToPath(import.meta.url)), '..');
const entrada = process.argv[2], pct = process.argv[3] || '10';
if (!entrada) { console.error('Uso: node scripts/mapa-mexico.mjs ne_10m_admin_1_states_provinces.geojson [porcentaje]'); process.exit(1); }

// Proyección cónica conforme de Lambert (la que usa el INEGI para México): paralelos 17.5 y 29.5, origen 12°N 102°O.
export const PROY = { tipo: 'lcc', p1: 17.5, p2: 29.5, lat0: 12, lon0: -102 };

const ESTADOS = {
  'Sonora': ['sonora', 'Sonora'], 'Baja California': ['baja-california', 'Baja California'], 'Chihuahua': ['chihuahua', 'Chihuahua'],
  'Coahuila': ['coahuila', 'Coahuila'], 'Tamaulipas': ['tamaulipas', 'Tamaulipas'], 'Nuevo León': ['nuevo-leon', 'Nuevo León'],
  'Quintana Roo': ['quintana-roo', 'Quintana Roo'], 'Campeche': ['campeche', 'Campeche'], 'Tabasco': ['tabasco', 'Tabasco'], 'Chiapas': ['chiapas', 'Chiapas'],
  'Colima': ['colima', 'Colima'], 'Nayarit': ['nayarit', 'Nayarit'], 'Baja California Sur': ['baja-california-sur', 'Baja California Sur'],
  'Sinaloa': ['sinaloa', 'Sinaloa'], 'Yucatán': ['yucatan', 'Yucatán'], 'Veracruz': ['veracruz', 'Veracruz'], 'Jalisco': ['jalisco', 'Jalisco'],
  'Michoacán': ['michoacan', 'Michoacán'], 'Guerrero': ['guerrero', 'Guerrero'], 'Oaxaca': ['oaxaca', 'Oaxaca'], 'México': ['estado-de-mexico', 'Estado de México'],
  'Puebla': ['puebla', 'Puebla'], 'Morelos': ['morelos', 'Morelos'], 'Querétaro': ['queretaro', 'Querétaro'], 'Hidalgo': ['hidalgo', 'Hidalgo'],
  'Guanajuato': ['guanajuato', 'Guanajuato'], 'San Luis Potosí': ['san-luis-potosi', 'San Luis Potosí'], 'Zacatecas': ['zacatecas', 'Zacatecas'],
  'Aguascalientes': ['aguascalientes', 'Aguascalientes'], 'Durango': ['durango', 'Durango'], 'Tlaxcala': ['tlaxcala', 'Tlaxcala'],
  'Distrito Federal': ['cdmx', 'Ciudad de México'],
};
const ISLA_MIN = 3000; // unidades² del mapa (10 000 de ancho ≈ 3 000 km)
const EN = { 'Estado de México': 'State of Mexico', 'Ciudad de México': 'Mexico City' };

const tmp = mkdtempSync(join(tmpdir(), 'mx-'));
try {
  const lcc = '+proj=lcc +lat_1=17.5 +lat_2=29.5 +lat_0=12 +lon_0=-102 +datum=WGS84';
  const ms = process.env.MAPSHAPER ? [process.env.MAPSHAPER] : ['npx', '--no-install', 'mapshaper']; // MAPSHAPER=ruta/al/ejecutable si no está en el proyecto
  execFileSync(ms[0], [...ms.slice(1), entrada, '-filter', 'admin=="Mexico" && name!=null', '-filter-fields', 'name', '-proj', lcc,
    '-simplify', `${pct}%`, 'keep-shapes', '-o', join(tmp, 'mx.json'), 'format=geojson'], { stdio: ['ignore', 'ignore', 'inherit'], cwd: R });
  const g = JSON.parse(readFileSync(join(tmp, 'mx.json'), 'utf8'));
  const anillos = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).flatMap((p) => p.slice(0, 1)); // solo contornos exteriores
  // Cuadro que contiene todo el país (metros)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const f of g.features) for (const r of anillos(f)) for (const [x, y] of r) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const ANCHO = 10000, esc = ANCHO / (x1 - x0), ALTO = Math.ceil((y1 - y0) * esc);
  const aSalida = ([x, y]) => [Math.round((x - x0) * esc), Math.round((y1 - y) * esc)]; // la y crece hacia abajo (como en pantalla)
  const area = (r) => { let a = 0; for (let i = 0, n = r.length / 2; i < n; i++) { const j = (i + 1) % n; a += r[2 * i] * r[2 * j + 1] - r[2 * j] * r[2 * i + 1]; } return a / 2; };
  const estados = g.features.map((f) => {
    const [id, es] = ESTADOS[f.properties.name] || []; if (!id) throw new Error('Estado no reconocido: ' + f.properties.name);
    const rs = anillos(f).map((r) => {
      const pts = []; for (const p of r.slice(0, -1)) { const q = aSalida(p); const u = pts.length ? pts.slice(-2) : null; if (!u || u[0] !== q[0] || u[1] !== q[1]) pts.push(...q); }
      if (pts.length >= 2 && pts[0] === pts[pts.length - 2] && pts[1] === pts[pts.length - 1]) pts.length -= 2;
      return pts;
    }).filter((r) => r.length >= 6);
    // Se queda el contorno mayor y las islas que se notan (> ~270 km²: Tiburón, Cedros, Ángel de la Guarda, Cozumel…); las islitas del Pacífico solo achican el país en pantalla.
    const mayorA = Math.max(...rs.map((r) => Math.abs(area(r)))); for (let i = rs.length - 1; i >= 0; i--) if (Math.abs(area(rs[i])) < mayorA && Math.abs(area(rs[i])) < ISLA_MIN) rs.splice(i, 1);
    // Orden de giro uniforme (con la y hacia abajo: el área con signo positivo es giro horario en pantalla): así el relieve no se voltea.
    for (const r of rs) if (area(r) < 0) { const inv = []; for (let i = r.length / 2 - 1; i >= 0; i--) inv.push(r[2 * i], r[2 * i + 1]); r.splice(0, r.length, ...inv); }
    const mayor = rs.reduce((m, r) => (Math.abs(area(r)) > Math.abs(area(m)) ? r : m), rs[0]);
    let cx = 0, cy = 0, A = 0; for (let i = 0, n = mayor.length / 2; i < n; i++) { const j = (i + 1) % n, c = mayor[2 * i] * mayor[2 * j + 1] - mayor[2 * j] * mayor[2 * i + 1]; A += c; cx += (mayor[2 * i] + mayor[2 * j]) * c; cy += (mayor[2 * i + 1] + mayor[2 * j + 1]) * c; }
    return { id, nombre: { es, en: EN[es] || es }, centro: [Math.round(cx / (3 * A)), Math.round(cy / (3 * A))], anillos: rs };
  }).sort((a, b) => a.id.localeCompare(b.id));
  const puntos = estados.reduce((s, e) => s + e.anillos.reduce((t, r) => t + r.length / 2, 0), 0);
  const salida = {
    fmt: 1,
    fuente: 'Natural Earth, Admin 1 States/Provinces 10m (dominio público). Proyectado con cónica conforme de Lambert y simplificado con mapshaper.',
    proy: { ...PROY, escala: +esc.toFixed(9), x0: +x0.toFixed(1), y1: +y1.toFixed(1) },
    ancho: ANCHO, alto: ALTO, estados,
  };
  writeFileSync(join(R, 'data', 'mapa-mexico.json'), JSON.stringify(salida));
  console.log(`✔ data/mapa-mexico.json: ${estados.length} estados, ${puntos} puntos, ${ANCHO}x${ALTO}, simplificado al ${pct}%`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
