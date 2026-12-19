// Voces de los personajes con la Web Speech API (las voces son las que tenga instaladas el dispositivo).
//  · El Abuelo: voz de hombre, grave y pausada (tono bajo, ritmo lento), como abuelo que aconseja.
//  · Granma: voz de mujer, cálida, un poco más ligera.
// Se prefiere español de México. El acento exacto (por ejemplo, de los Altos de Jalisco) NO se puede elegir
// con voces del sistema: por eso el Abuelo trae frases grabadas (voz hecha con IA, con su sello visible; ver docs/DERECHOS-Y-LICENCIAS.md).
const LANG = { es: ['es-MX', 'es-US', 'es-419', 'es'], en: ['en-US', 'en'] };
export const PERFIL = {
  abuelo: { pitch: 0.55, rate: 0.76 },
  granma: { pitch: 1.12, rate: 0.84 },
  marchante: { pitch: 0.9, rate: 0.96 }, // el marchante del mercado (lotería de Manejar): voz de hombre, viva y clara
  narrador: { pitch: 0.95, rate: 0.9 },  // el narrador de los videos «Antes de leer» (Escrituras): pausado y claro
  curioso: { pitch: 1.06, rate: 0.98 }, // en los videos de plática, la voz que pregunta: un hombre joven, curioso y un poco más ágil
  curiosa: { pitch: 1.12, rate: 0.98 }, // la misma voz que pregunta cuando la persona eligió «mija»: una mujer joven
};
// Botón del perezoso («escuchar despacio»): la misma frase, PALABRA POR PALABRA, más lenta y con una pausa entre palabras
// para que dé tiempo de repetir cada una (lo pidió el dueño, nov 2026).
export const LENTA = 0.27;      // un poco más lento que antes (0.31): Granma queda en 0.23 y el Abuelo en 0.21
export const PISO_LENTA = 0.2;   // por debajo de esto las voces de los teléfonos ya se entrecortan
export const PAUSA_LENTA = 1000; // ms de silencio entre una palabra y la siguiente (eran 2000: el dueño pidió 1 segundo más rápido, dic 2026)
/** Las palabras de una frase, como se dicen en el modo perezoso (la puntuación se queda pegada a su palabra). Pura. */
export const palabrasLentas = (t) => String(t || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
/** Tasa de la voz del dispositivo para un personaje. Pura (se prueba). `lenta` = el modo perezoso (palabra por palabra);
 *  `ritmo` = un ritmo parejo de toda la frase (1 = normal, 0,75 = «despacio» de Granma maestra) sin partirla por palabras. */
export const tasaDeVoz = (quien, { lenta = false, ritmo = 1 } = {}) => Math.max(lenta ? PISO_LENTA : 0.45, (PERFIL[quien] || PERFIL.granma).rate * (lenta ? LENTA : ritmo));
let serie = 0;                   // cambia cada vez que se calla la voz: así una serie de palabras sabe que debe parar
let lentaHasta = 0;
/** El botón del perezoso avisa que lo siguiente que se diga (en el próximo instante) va despacio. */
export const pedirLenta = () => { lentaHasta = Date.now() + 500; };
const tomarLenta = () => { const si = Date.now() < lentaHasta; lentaHasta = 0; return si; };
// Quién habló al último y cuándo terminó (fin = Infinity mientras sigue hablando): con esto los globos esperan su turno.
let ultima = { quien: null, fin: 0 }, turno = 0;
export const ultimaVoz = () => ultima;
/** Si lo que suena ahora es un globo (no una bocina que la persona tocó), se calla: su globo ya no está en pantalla. */
export const callarGlobo = () => { if (ultima.fin === Infinity && ultima.globo) callar(); };
const HOMBRE = /(juan|jorge|diego|carlos|enrique|pablo|andr[eé]s|miguel|ra[uú]l|reed|eddy|rocko|grandpa|abuelo|\bmale\b|hombre|masculin|daniel|aaron|arthur|gordon|fred|\btom\b|alex|david|mark|guy)/i;
const MUJER = /(paulina|m[oó]nica|ang[eé]lica|marisol|sabina|esperanza|paloma|luciana|francisca|helena|laura|flo|sandy|shelley|grandma|abuela|female|mujer|femenin|samantha|karen|victoria|susan|allison|ava|moira|tessa|zira|jenny|aria)/i;

export const vozDisponible = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
const normal = (l) => String(l || '').toLowerCase().replace('_', '-');

/** Elige la mejor voz instalada para ese idioma y personaje. Pura: recibe la lista de voces (se puede probar). */
export function elegirVoz(voces, idioma, quien) {
  const orden = LANG[idioma] || LANG.es;
  const delIdioma = voces.filter((v) => normal(v.lang).startsWith(idioma));
  if (!delIdioma.length) return null;
  const rango = (v) => { const i = orden.findIndex((o) => normal(v.lang) === o.toLowerCase() || (o.length === 2 && normal(v.lang).startsWith(o))); return i < 0 ? orden.length : i; };
  const varon = quien === 'abuelo' || quien === 'marchante' || quien === 'curioso', genero = varon ? HOMBRE : MUJER, contrario = varon ? MUJER : HOMBRE;
  const puntos = (v) => (genero.test(v.name) ? 0 : contrario.test(v.name) ? 2 : 1) * 10 + rango(v);
  return [...delIdioma].sort((a, b) => puntos(a) - puntos(b))[0];
}
export function hayVozPara(idioma) { try { return speechSynthesis.getVoices().some((v) => normal(v.lang).startsWith(idioma)); } catch { return false; } }
export const cancelarVoz = () => { serie++; try { speechSynthesis.cancel(); } catch { /* sin voz */ } };
export const callar = () => { pararGrabacion(); cancelarVoz(); turno++; if (ultima.fin === Infinity) ultima = { ...ultima, fin: Date.now() }; };

/* ---------- grabaciones (voz real del Abuelo y de Granma) ----------
   data/audios.json lo arma el build con lo que haya en assets/audio/: { abuelo: { es: { "<frase>": "ruta" } }, granma: { es: { "<frase sin signos>": "ruta" } } }.
   Si una frase tiene grabación, se oye esa; si falta o no carga (sin internet y sin el paquete), se usa la voz del dispositivo. */
export const claveAudio = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
/** La llave de las grabaciones de Granma: solo letras y números, sin acentos de más ni mayúsculas, y «mijo/mija» cuentan igual (la persona escoge cómo le dice Granma, pero el audio dice lo que dice el texto de la frase). */
export const claveGranma = (t) => String(t || '').toLowerCase().normalize('NFC').replace(/mij[oa]s?\b/g, 'mijo').replace(/[^\p{L}\p{N}]+/gu, '');
let mapa = null, sonando = null;
const cargarMapa = () => (mapa ||= fetch('data/audios.json').then((r) => (r.ok ? r.json() : {})).catch(() => ({})));
export async function rutaGrabada(texto, idioma, quien) { return (await cargarMapa())?.[quien]?.[idioma]?.[quien === 'granma' ? claveGranma(texto) : claveAudio(texto)] || null; }
/** Voces grabadas que se hicieron con IA, con el texto de su sello (español, inglés): mientras suenan se ve el sello que lo dice.
    El Abuelo, a partir de la voz real del creador; Granma, a partir de la voz real de la mamá del creador. */
export const VOCES_IA = {
  abuelo: ['Voz generada con IA a partir de la voz real del creador', 'AI-generated voice based on the creator\'s real voice'],
  granma: ['Voz generada con IA a partir de la voz real de la mamá del creador', 'AI-generated voice based on the real voice of the creator\'s mother'],
};
let sello = null;
function selloIA(ver, quien) {
  try {
    const t = VOCES_IA[quien];
    if (!sello && ver) { sello = document.createElement('div'); sello.className = 'voz-ia'; sello.setAttribute('role', 'status'); document.body.append(sello); }
    if (ver && t) sello.innerHTML = `<span lang="es">${t[0]}</span> · <span lang="en">${t[1]}</span>`;
    sello?.classList.toggle('ver', !!(ver && t));
  } catch { /* sin pantalla */ }
}
function pararGrabacion() { selloIA(false); if (sonando) { try { sonando.audio.pause(); } catch { /* ya paró */ } URL.revokeObjectURL(sonando.url); sonando = null; } }
async function tocarGrabacion(ruta, lenta, quien = '', ritmo = 1) {
  // Se baja completa y se toca desde memoria: así funciona igual con el paquete guardado y sin internet.
  const r = await fetch(ruta); if (!r.ok) return false;
  const url = URL.createObjectURL(await r.blob()), audio = new Audio(url);
  pararGrabacion(); sonando = { audio, url };
  if (lenta) { try { audio.preservesPitch = true; audio.playbackRate = 0.35; } catch { /* velocidad fija */ } }
  else if (ritmo !== 1) { try { audio.preservesPitch = true; audio.playbackRate = ritmo; } catch { /* velocidad fija */ } }   // «despacio» de Granma maestra: 0,75
  return new Promise((ok) => {
    const fin = (v) => { if (sonando?.audio === audio) pararGrabacion(); ok(v); };
    audio.onended = () => fin(true); audio.onerror = () => fin(false);
    audio.play().then(() => { if (VOCES_IA[quien] && sonando?.audio === audio) selloIA(true, quien); }, () => fin(false));
  });
}

/** Dice un texto con la voz del personaje (grabada si existe). Termina cuando acaba de hablar. */
export async function decir(texto, idioma, quien = 'granma', { lenta = tomarLenta(), globo = false, ritmo = 1 } = {}) {
  const mio = ++turno; ultima = { quien, fin: Infinity, globo };
  const cerrar = (sono) => { if (mio === turno) ultima = { quien: sono ? quien : null, fin: Date.now() }; return sono; };
  try {
    pararGrabacion();
    // Modo perezoso con varias palabras: la grabación no se puede partir por palabra (saldría de corrido, sin la pausa de 1 s para repetir),
    // así que ahí se usa la voz del dispositivo palabra por palabra. Una sola palabra sí usa su grabación, lenta.
    const porPalabras = lenta && palabrasLentas(texto).length >= 2;
    const ruta = !porPalabras && typeof fetch === 'function' && typeof Audio === 'function' ? await rutaGrabada(texto, idioma, quien) : null;
    if (mio !== turno) return false;      // mientras se buscaba la grabación alguien la calló (pausa, otra pantalla): ya no se dice
    if (ruta) { cancelarVoz(); if (await tocarGrabacion(ruta, lenta, quien, ritmo)) return cerrar(true); }
  } catch { /* sin grabación: sigue la voz del dispositivo */ }
  if (mio !== turno) return false;
  return cerrar(await decirSintetica(texto, idioma, quien, lenta, ritmo));
}
/** De varias versiones de la misma frase ([texto, idioma]) dice la que tenga grabación; si ninguna, la primera. */
export async function decirPreferido(versiones, quien, opciones) {
  const antes = turno;      // si mientras se buscan las grabaciones alguien calla la voz o empieza otra frase (otra pantalla, una pausa), esta ya no se dice
  for (const [t, l] of versiones) { const hay = await rutaGrabada(t, l, quien).catch(() => null); if (antes !== turno) return false; if (hay) return decir(t, l, quien, opciones); }
  return decir(versiones[0][0], versiones[0][1], quien, opciones);
}
async function decirSintetica(texto, idioma, quien, lenta = false, ritmo = 1) {
  const pals = lenta ? palabrasLentas(texto) : [];
  if (pals.length < 2) return decirUna(texto, idioma, quien, lenta, true, ritmo);
  // Modo perezoso: una palabra, pausa de 1 s (PAUSA_LENTA), la siguiente… Si se toca otra bocina o se cambia de pantalla, se detiene.
  if (!vozDisponible()) return false;
  cancelarVoz(); const mia = serie; let sono = false;
  for (let i = 0; i < pals.length; i++) {
    if (i) { await new Promise((k) => setTimeout(k, PAUSA_LENTA)); if (mia !== serie) return sono; }
    sono = (await decirUna(pals[i], idioma, quien, true, false)) || sono;
    if (mia !== serie) return sono;
  }
  return sono;
}
function decirUna(texto, idioma, quien, lenta = false, callarAntes = true, ritmo = 1) {
  return new Promise((ok) => {
    try {
      if (!vozDisponible() || !texto) return ok(false);
      if (callarAntes) cancelarVoz();
      const ut = new SpeechSynthesisUtterance(texto), perfil = PERFIL[quien] || PERFIL.granma, voz = elegirVoz(speechSynthesis.getVoices(), idioma, quien);
      ut.lang = voz?.lang || (LANG[idioma] || LANG.es)[0]; if (voz) ut.voice = voz;
      ut.pitch = perfil.pitch; ut.rate = tasaDeVoz(quien, { lenta, ritmo });
      // Si la voz no arranca pronto (sin voces, o el navegador la bloquea hasta el primer toque), no se espera:
      // así los globos nunca se quedan detenidos por una voz que no va a sonar.
      let arranco = false;
      const sinArranque = setTimeout(() => { if (!arranco) ok(false); }, 900);
      const tope = setTimeout(() => ok(true), Math.min(lenta ? 90000 : 25000, 1500 + texto.length * (lenta ? 400 : 120)));
      ut.onstart = () => { arranco = true; };
      ut.onend = ut.onerror = () => { clearTimeout(sinArranque); clearTimeout(tope); ok(arranco); };
      speechSynthesis.speak(ut);
    } catch { ok(false); }
  });
}
// Algunos navegadores cargan la lista de voces más tarde: pedirla una vez las deja listas para la primera frase.
try { if (vozDisponible()) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); } } catch { /* sin voz */ }
