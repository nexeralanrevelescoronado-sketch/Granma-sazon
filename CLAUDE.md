# Granma Sazón — instrucciones para Claude

Responde siempre en español. El SPEC del producto está en `SPEC.md` y el mapa del repo en `README.md`.

## Regla permanente: este repositorio es lo único que se toca

El dueño pidió (nov 2026) que en las conversaciones de Granma Sazón **solo se trabaje en Granma Sazón**. No se abren, editan, suben ni unen cambios en otros repositorios (por ejemplo Genesis), ni se crean entornos, PR o sesiones para otros proyectos. Si algo parece necesitar otro repositorio, se dice y se espera su «sí» explícito.

## Regla permanente: todo va en granmasazon.app

El dueño lo pidió (nov 2026): el dominio principal y único que se comparte es **https://granmasazon.app** (Cloudflare Pages, se publica solo desde `main`).

- Todo trabajo terminado y probado (`npm run build`, `npm test` y las pruebas de navegador que apliquen) **se une a `main`** para que se vea en granmasazon.app, sin esperar otro «únelo». Al terminar se avisa qué se unió y se comprueba que Cloudflare lo publicó.
- Se pregunta antes solo si las pruebas fallan, si falta una decisión del dueño que cambie el contenido, o si el cambio no tiene vuelta atrás (borrar datos de las personas, cambiar de dominio, licencias).
- En mensajes, documentos, enlaces canónicos, sitemap y lo que se comparta va siempre granmasazon.app. Las direcciones `pages.dev` y `github.io` son técnicas o de respaldo: no se le dan a la gente como la dirección de la app.

## Regla permanente: empezar recomendando modelo y esfuerzo

El dueño lo pidió para no gastar tokens de más. **Antes de trabajar en cada petición**, la primera línea de la respuesta dice qué modelo y qué esfuerzo conviene para esa tarea y por qué, en una sola línea. Si la sesión está en un modelo más caro de lo necesario, se dice ahí mismo para que el dueño lo cambie antes de seguir.

| Tarea | Modelo | Esfuerzo |
|---|---|---|
| Preguntas, textos cortos, un cambio puntual, correr pruebas | el ligero | bajo |
| Contenido (cotorreos, consejos, glosas), cambios acotados de código, documentación | el intermedio | medio |
| Funciones nuevas grandes, arquitectura, fallas difíciles, seguridad y licencias | el más capaz | alto |

Además:
- Los ayudantes (subagentes) usan siempre el modelo más barato que pueda con la tarea: trabajo por lotes y mecánico, el intermedio o el ligero; nunca el más capaz.
- Antes de lanzar más de 3 ayudantes o un trabajo largo, se dice cuánto va a costar en términos sencillos (cuántos ayudantes, de qué tamaño) y se espera el «sí».
- Lo que se pueda hacer con un script sin IA (deducir, contar, validar, generar el mapa), se hace con script.

## Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño

El dueño lo pidió (dic 2026) y lo repitió: **todo lo visual que se cree o se agregue, en todas las secciones de la app** (pantallas, componentes, movimiento, personajes, escenarios, ilustraciones y cualquier cosa en 3D), se hace con las skills de diseño y animación, sin que lo recuerde.

- **Siempre:** `animate` (para construir el movimiento) y `emil-design-eng` (para el pulido y los detalles). Se cargan al empezar la tarea, antes de escribir código.
- **Siempre quiere decir siempre** (lo repitió en dic 2026: «Utiliza siempre las Skills»): se vuelven a cargar en **cada** petición y en **cada tanda** de un trabajo largo, también después de que la conversación se resume, y en la respuesta se dice qué skills se usaron y qué cambió por ellas (la revisión de diseño va en tabla Antes/Después/Por qué). Lo mismo para `contenido-granma` en todo texto de la app.
- **Al revisar movimiento ya hecho:** `review-animations`.
- **Si la tarea es 3D:** `sitios-3d-vivos` y `videos-3d-realistas`. Antes de empezar se dice con claridad qué se puede: el 3D de Blender es un video fijo (no cambia con lo que elige cada persona) y la app no usa librerías, así que lo personalizable se hace como ilustración con volumen.
- `animate-expo` no aplica: la app es web, no Expo.
- **Todas las que apliquen, no solo dos** (lo pidió en dic 2026: «busca cuántas hay y utiliza las máximas posibles, hasta por si hay que meter movimiento y 3D»). Al empezar cada tarea visual se revisa la lista de skills de diseño de la sesión (hoy ~48 en la carpeta de skills más las de los plugins) y se cargan **todas las que sirvan**: además de `animate` y `emil-design-eng`, por lo menos `review-animations`, `find-animation-opportunities`, `apple-design` (profundidad y movimiento físico), `impeccable`, `design:ux-copy` (textos de botones y tarjetas) y, si hay volumen o 3D, `sitios-3d-vivos` y `videos-3d-realistas`. En la respuesta se dice cuántas había, cuáles se usaron y por qué las demás no aplican (por ejemplo: las de GSAP, porque la app no usa librerías; `ui-styling`, `ask-sonner` y `pick-ui-library`, porque son de React o Tailwind; `animate-expo`, porque no es Expo).
- **Que nadie se aburra:** todo lo que enseña (videos, lecciones, rutas) busca ser creativo, didáctico y «chido»: preguntas que ponen a pensar a quien lo ve o al mentor que lo acompaña, pausas para pensar, y movimiento o volumen cuando explican algo, siempre dentro del piso de abajo.
- Si una skill o herramienta no está en la sesión, se avisa; nunca se simula su uso ni se inventan sus resultados.

El piso de la app manda sobre las skills (ver `assets/animaciones/animaciones.css`): solo `transform` y `opacity`; sin librerías; con «reducir movimiento» nada se mueve y todo se ve completo; con la pestaña oculta se pausa. Los botones y la interfaz responden en 300 ms o menos. Los personajes sí pueden tener movimiento de reposo en bucle lento (respirar, parpadear, tocar, bailar mientras suena la música) y gestos de hasta 1,3 s, porque son actuación y no interfaz. Todo se comprueba con capturas en navegador real a 390 y 1280 px antes de unirlo.

## Mapa de Graphify

El mapa del código está en `graphify-out/` (se guardan `GRAPH_REPORT.md` y `graph.json`). Sirve para no explorar a ciegas:

1. Antes de buscar con grep o abrir archivos para entender algo, consulta el mapa: `graphify query "<pregunta>"`, `graphify explain "<archivo o función>"`, `graphify path "<A>" "<B>"`. `GRAPH_REPORT.md` es para una vista general.
2. Si el comando `graphify` no existe en la sesión: `pip install -q graphifyy` (tarda unos segundos).
3. Después de cambiar código: `graphify update .` (no usa IA ni cuesta) y se sube el mapa junto con el cambio.
4. `.graphifyignore` deja fuera los datos (Biblia, glosarios, modelos de voz) para que el mapa sea solo del código y los documentos.
5. Todo lo nuevo que se instale o conecte (skills, herramientas, guías) se agrega al mapa. La skill `/graphify` está en `.claude/skills/graphify/`.

## Contenido de la app: usa siempre la skill `contenido-granma`

Antes de **escribir, agregar, traducir, ampliar o revisar** cualquier texto que vaya a la app —cotorreos (chistes, adivinanzas, refranes, trabalenguas), consejos del Abuelo, capítulos y relatos de Granma, vocabulario, recetas o pasajes de la ruta Biblia— invoca la skill `contenido-granma` (está en `.claude/skills/contenido-granma/`). No lo escribas directo aunque parezca sencillo: la skill trae reglas que no están en ningún otro archivo (dichos sin autor, cero humor sobre regiones o cuerpos, esquema estricto, Biblia solo RV1909/KJV/WEB) y el validador que hay que correr al final.

No aplica a tareas de código, animaciones, rendimiento o pruebas: ahí trabaja normal.

## Reglas del repo

- La fuente del contenido es `scripts/datos/*.mjs`; `data/*.json` se genera. Después de cambiar contenido o archivos del núcleo: `npm run build` y luego `npm test` (el build actualiza la versión del service worker; la prueba lo exige).
- Sin frameworks ni librerías: HTML, CSS y JS nativos. **Única excepción** (pedida por el dueño): el «Oído de Granma» (`assets/oido/`, Vosk con licencia Apache-2.0), que es un paquete opcional y nunca se carga en el arranque; sus licencias están en `assets/oido/LICENCIAS.md`. Animaciones solo con `transform` y `opacity`, en `assets/animaciones/`.
- Nunca texto de NTV/NLT en el repo, ni claves de API en el frontend.
- **Servidor (solo cuatro cosas):** los avisos (`functions/api/avisos/`, `servidor/avisos/README.md`), que guardan solo la dirección de avisos del teléfono, la hora y los días; la **cuenta con Google** opcional (`functions/api/cuenta/`, aprobada por el dueño en nov 2026), que guarda solo una huella del identificador de Google y el avance (sin correo, sin nombre, sin la constancia); la **lotería en familia** (`functions/api/loteria/`, `servidor/loteria.sql`, aprobada por el dueño en nov 2026), que guarda solo el apodo, cuántas cartas lleva cada quien y quién ganó, y se borra a las 24 horas; y **manejar en línea** (`functions/api/manejo/`, Worker `granma-salas` con Durable Objects en `servidor/salas/`, aprobado por el dueño en dic 2026: con amigos por código y, desde la parte E, **abierto para todos** en ciudad, viajes, paseos y mar, activado y con interruptor para apagarlo; desde la parte J, **carreras en vivo** por pista para correr o solo ver; desde la parte K, **aventón**: subirse al vehículo de otra persona si acepta; desde la parte M, **voz en vivo**: hablar con otra persona solo si las dos aceptan, por el relevo TURN de Cloudflare y sin grabar, solo 18+ en las salas abiertas; desde la parte N, **caravana**: ir juntos a una parada del lugar, siguiendo a quien la guía si cada quien acepta), que recibe solo el apodo (al azar en las salas abiertas, o el que la persona escriba: aprobado por el dueño en dic 2026, con el filtro de la sala y la nota de no usar el nombre completo), la sala, la posición dentro del juego mientras se juega y, en las carreras, si corre o mira y su tiempo, con el aventón con quién va de pasajera y, con la voz, si la aceptó, si dijo tener 18+, con quién habla, bloqueos y reportes (la voz no pasa por el servidor) y, con la caravana, a qué parada va, quién sigue a quién y a quién quitó la guía y, a pie (aprobado por el dueño en dic 2026), que va a pie, por dónde camina dentro del juego y si eligió la figura de mijo o de mija, sin chat, sin base de datos y se borra al salir todos (a más tardar a las 2 horas). No se les agregan más datos de las personas sin el «sí» del dueño y sin actualizar el aviso de privacidad (`js/legal.js`, subiendo `VERSION_LEGAL`) y `docs/DERECHOS-Y-LICENCIAS.md`. Los secretos viven en Cloudflare, nunca en el repositorio.

## Regla permanente: si es de internet o de IA, se avisa que puede tener errores

El dueño lo pidió (dic 2026): todo dato que salga de internet o de una IA y no esté verificado con una fuente que se pueda leer (historias, fechas, cifras, textos de Gemini u otras IA) se muestra **con un aviso visible**: «estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada», en español e inglés. Se pone siempre, sin que lo recuerde. Si el dueño pide poner un dato tal cual, se pone tal cual con el aviso; si hay fuentes que chocan, se dice en la respuesta. Ejemplo: la historia del Cristo de las Noas en la vista 360 de Torreón (`historia` en `scripts/datos/camino-mirador.json`, botón «Su historia»).

## Regla permanente: solo lo que dice el texto de la Biblia (muy en serio)

El dueño lo pidió (dic 2026) con estas palabras: «siempre basarte en el texto de la Biblia, no quiero que pongas nada que no dice; sé muy serio con eso». Aplica a todo lo que la app dice de la Biblia: videos «Antes de leer», fichas de estudio, preguntas para pensar y platicar, ruta Biblia, dibujos y sus descripciones. Manda sobre cualquier otra regla de estilo: si una frase bonita dice más que el texto, se cambia.

- **El texto manda:** cada cosa que se afirma está en el pasaje de RV1909, KJV o WEB (`data/biblia/`). Antes de escribir o cambiar una frase se **lee el versículo** en `data/biblia/`, nunca de memoria. Si el dato sale de otro pasaje, ese pasaje va también en su `base`.
- **Qué debe ser exacto y qué no (aclaración del dueño, dic 2026):** «solo la Biblia en sí, los pasajes, tienen que ser iguales; el contexto se queda». Lo que se cuenta **de los pasajes** (qué pasa, quién dice qué, qué dice el versículo) sale exactamente como el texto. El **contexto** (cultura, costumbres, tiempos, geografía, historia, autoría, glosas de lengua) se conserva aunque el versículo no lo diga, siempre que sea verdadero, con su fuente y el aviso de internet o IA donde corresponda; se presenta como contexto, nunca como si lo dijera el texto. Lo de abajo aplica a lo que se afirma del pasaje.
- **No se agrega nada que el texto no dice:** ni motivos, ni sentimientos, ni pensamientos, ni diálogos, ni detalles, nombres, lugares, números, tiempos o consecuencias. Tampoco tradiciones o leyendas que la gente repite pero el texto no trae (por ejemplo: que los magos eran tres o reyes, la manzana del Edén, que María Magdalena había sido pecadora).
- **Interpretar no es citar:** lo que enseña un pasaje o cómo se aplica a la vida va como **pregunta o invitación** («¿qué te enseña…?»), nunca como si el texto lo dijera. Las palabras en hebreo, arameo o griego solo con el sentido que el propio pasaje les da y su ficha respalda.
- **Datos de fuera de la Biblia** (historia, cultura, geografía) solo con fuente seria, y con el aviso de que salieron de internet o de una IA si no están verificados (regla de abajo).
- **Si hay duda, se deja fuera** o se le pregunta al dueño; nunca se rellena. Al revisar se compara cada frase con su pasaje, y lo que diga más se corrige aunque ya esté publicado (si ya tiene voz grabada, con su grabación nueva).
- Lo que sí vigila el código: que cada escena tenga su pasaje y que el pasaje exista (`scripts/validar-escrituras.mjs`). Que la frase diga **solo** lo que dice el pasaje no lo puede comprobar un script: se lee a mano, frase por frase, antes de publicar.

## Regla permanente: sana doctrina, sin acusar a nadie, y Jesús nunca con cabello blanco

El dueño lo pidió (dic 2026) para todo lo que la app enseña de la Biblia (los videos «Antes de leer», las fichas, las preguntas, la ruta Biblia y sus dibujos):

- **Sana doctrina, como la enseña Pablo en sus cartas:** la gracia de Dios por medio de la fe, con Cristo en el centro, y sin ir más allá de lo que dice el texto. Cada frase se apoya en su pasaje (`base`) de RV1909/KJV/WEB; lo que el pasaje no dice, no se agrega.
- **Sin acusar:** se cuenta lo que pasó con gracia y no se le pone etiqueta a una persona ni a un pueblo («la pecadora», «el traidor», «los hipócritas», «gente mala»), ni se señala a quien ve el video («eres un pecador», «por tu culpa»). El modelo es Juan 8:10-11: «Ni yo te condeno; vete, y no peques más». Si el pasaje trae esa palabra, va literal en una ficha de cita, no en la voz del narrador. Las preguntas invitan, no regañan.
- **Jesús nunca con cabello blanco,** ni en los dibujos ni en la narración (tampoco en Apocalipsis 1): siempre su cabello castaño. El personaje `jesus()` de `js/escrituras/trazos.js` ya no acepta otro color.
- Lo vigilan `scripts/validar-escrituras.mjs` (`SIN_ACUSAR`, `CABELLO_BLANCO`, `tonoDelVideo`) y `test/escrituras-video.test.mjs`. El script no entiende doctrina: antes de publicar guiones nuevos se leen completos contra su pasaje, y lo que quede en duda se le dice al dueño en vez de decidirlo solo.
- Si cambia el texto de una escena de un libro que ya tiene voz grabada, el cambio se publica junto con su grabación nueva.

## Regla permanente: todo gratis y siempre cuidar la propiedad intelectual del dueño

El dueño lo pidió (dic 2026): «que todo sea gratis y siempre cuidar mi propiedad intelectual». Se aplica sin que lo recuerde, en cada cosa que entre a la app.

**Todo gratis (lo de terceros):**
- Solo entra lo que se pueda usar **gratis, para siempre y con fines comerciales**: dominio público, CC0, MIT, BSD, ISC, Apache-2.0, OFL (fuentes), Natural Earth, Términos de Libre Uso del INEGI y las Biblias RV1909/KJV/WEB.
- **Nunca** entra: nada de pago ni de suscripción, ni pruebas gratis que luego cobran; nada copyleft (GPL, AGPL, LGPL, CC-BY-SA ni ningún «ShareAlike»), porque obligaría a abrir el código del dueño; nada «no comercial» (NC) ni «solo uso personal»; nada cuyos términos prohíban publicar el archivo tal cual (como Mixamo); nada de NTV/NLT.
- Servicios en la nube: solo dentro del nivel gratis. Si algo nuevo pudiera cobrar (Cloudflare u otro), se dice antes y se espera su «sí».
- **Evidencia de cada fuente:** al usar una pieza de fuera se guarda en `docs/licencias/<tema>/` su licencia y su ficha con la fecha de descarga, más `HUELLAS.sha256` y un `LEEME.md` en español (como en `docs/licencias/barranca/`). Se anota también en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`. Si no se puede comprobar la licencia, no entra.

**Cuidar la propiedad intelectual del dueño (lo propio):**
- Todo lo hecho para Granma Sazón (código, motor, textos, personajes, dibujos, voces, música propia, datos) es del dueño, **con todos los derechos reservados** (`LICENSE`). Nunca se publica bajo una licencia abierta, CC0 ni «libre», ni se le pone el nombre de otra persona o empresa.
- La grabación original de la voz del dueño y sus archivos de trabajo (voces de referencia, modelos ajustados, originales) **nunca se suben al repositorio** ni a servicios de terceros.
- No se manda contenido del dueño a servicios externos (IA, bancos de imágenes, foros) sin su «sí»; nunca para que entrenen con él.
- Lo de terceros que se use se nombra con su crédito, para que nunca parezca que el dueño se adjudica algo ajeno ni que un tercero se adjudique lo del dueño.
- Esto es cuidado práctico, **no asesoría legal**: para registrar la marca o la obra (IMPI, INDAUTOR) o ante una disputa, se le recomienda un abogado.
