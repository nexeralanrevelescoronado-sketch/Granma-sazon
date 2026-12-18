// Voces grabadas de los videos «Antes de leer» (hechas con IA y con su sello visible; ver docs/DERECHOS-Y-LICENCIAS.md).
// El narrador explica; quien pregunta es una joven o un joven, según lo que la persona eligió en la app (lo pidió el dueño, dic 2026):
// con «mija» pregunta la joven (curiosa) y con «mijo» o sin elegir, el joven (curioso).
// Archivos: assets/audio/escrituras/<voz>/<id de la escena>.<es|en>.m4a. Un libro usa sus voces solo si están TODAS (video.voces = true).
export const GRABADAS = ['narrador', 'curioso', 'curiosa'];
export const rutaVozVideo = (voz, id, idioma) => `assets/audio/escrituras/${voz}/${id}.${idioma}.m4a`;
/** Quién dice la escena: el narrador, o la voz que pregunta según el trato que eligió la persona ('mijo' | 'mija' | vacío). */
export const vozDeEscena = (e, trato) => (e.voz === 'pregunta' ? (trato === 'mija' ? 'curiosa' : 'curioso') : 'narrador');
/** Las voces que necesita una escena (las preguntas se graban con las dos voces jóvenes). */
export const vocesDeEscena = (e) => (e.voz === 'pregunta' ? ['curioso', 'curiosa'] : ['narrador']);
/** Todas las grabaciones de una escena como [voz, id del archivo]: lo que dice cada voz y, si la escena trae una ficha de cita, el narrador
 *  leyendo el pasaje tal cual (RV1909 en español, KJV en inglés) en `<id>-cita`. */
export const clipsDeEscena = (e) => [...vocesDeEscena(e).map((voz) => [voz, e.id]), ...(e.cita ? [['narrador', `${e.id}-cita`]] : [])];
