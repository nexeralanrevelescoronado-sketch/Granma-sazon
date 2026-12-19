# Granma Sazón

**Recetas de México para el mundo.** App web instalable (PWA) para aprender **inglés y español** de forma inmersiva, guiada por dos abuelos mexicanos originales: **Granma** (la abuelita tierna que cuenta su vida) y **el Abuelo** (serio, sabio, de pocos pero buenos consejos). Cada capítulo enseña idioma + una receta. Se siente como un juego y **funciona sin internet**.

> El SPEC completo está en [`SPEC.md`](SPEC.md); lo que cambió después, en [`docs/CAMBIOS-AL-SPEC.md`](docs/CAMBIOS-AL-SPEC.md).

## Qué trae

| Sección | Contenido |
|---|---|
| **Historia de Granma** | 6 capítulos de su vida · relato bilingüe · 10 palabras por capítulo · 5 ejercicios (opción múltiple, ordenar frase, emparejar) que **cambian según el interés** · «El consejo del Abuelo» con 2 palabras clave |
| **Recetas** | Mole poblano (la estrella), pozole («Día festivo»), champurrado, buñuelos y ponche navideño · medidas exactas · pasos con **cronómetro** · ES/EN · JSON-LD `Recipe` |
| **El consejo del Abuelo** | 45 consejos (trabajo, amistad, familia, constancia, fe, dinero, cocina) con claves y mini-ejercicio · consejo del día + WhatsApp |
| **Cotorreo con Granma** | 33 chistes, adivinanzas, refranes, trabalenguas y juegos de palabras sanos · «¿Qué quiso decir?» · el Abuelo de remate serio · chiste del día + WhatsApp |
| **Biblia** | Lado a lado o una versión · **RV1909, KJV y WEB** (dominio público, offline) · búsqueda · ruta de ejercicios con versículos ES/EN · NTV/NLT preparadas como proveedores con licencia (apagadas) |
| **El Camino de las Escrituras** | En Biblia (`#/biblia/camino`): un pastor con su rebaño camina por un **mapa 3D de las tierras de la Biblia** (costa real; ríos y montañas aproximados), de Génesis a Apocalipsis · plan de **6, 9 o 12 meses** con avance guardado en el teléfono · cada lugar con su **nombre antiguo y el de hoy** · **ficha de estudio de los 66 libros** (contexto, cultura, palabras en hebreo/arameo → griego → español/inglés y cómo apunta a Jesús) con aviso de internet e IA · datos en `scripts/datos/escrituras/`, validados por `scripts/validar-escrituras.mjs`; las palabras originales se cotejan con `scripts/verificar-originales.mjs` |
| **Convivir con cariño** | `#/convivir` (desde el inicio y desde los consejos del Abuelo): 8 lecciones para relacionarse mejor, cada una con situaciones en familia, con amigos, en el trabajo y la escuela, en pareja y con vecinos; consejo del Abuelo, relato de Granma, pasos, frases y reto para la vida real. Texto en `scripts/datos/convivir.json`, vista en `js/vistas/convivir.js`, spec en `docs/specs/SPEC-convivir.md` |
| **Granma maestra** | `#/maestra` (tarjeta nueva en «Hablar»): Granma enseña a tu modo. Encuesta «Conozcámonos» (pena, cómo aprendes y nivel; se guarda **solo en el teléfono**), laboratorio del To Be (o «Ser y estar») con bloques de colores, 15 misiones platicando con vecinos y amigos con el botón «Sin pena», y práctica de frases (busca entre 150 frases revisadas; **no** es un traductor automático) con audio 1,0x y 0,75x. Spec, cómo probarla y dónde agregar frases: `docs/specs/SPEC-abuelita-maestra.md`. Prueba en navegador: `npm run qa:maestra`. |
| **Manejar** | `#/manejar` (botón 🏎️ del Camino): carro deportivo o moto de pista en una ciudad de prueba con semáforos, ALTO, topes y límites · cámara en **1.ª y 3.ª persona** · puntos de buen conductor con avisos amables · teclado, pantalla táctil (volante y pedales), **moviendo el celular como volante** y control de juego · **viajes por carretera** entre los lugares del Camino (`#/manejar/viaje/{origen}/{destino}`): caseta, señales, letreros, tránsito y paseo al llegar · **carreras en pista cerrada** (`#/manejar/carrera/{pista}/{vehículo}/{nivel}`): arrancones con árbol de luces y circuitos con rivales, vueltas y récord · **con amigos en línea** (`#/manejar/sala/{CÓDIGO}/{lugar}`): salas con código para pasear o correr juntos, saludos fijos sin chat y la carrera a la misma hora; solo viaja el apodo y la posición mientras se juega (servidor en `functions/api/manejo/` y Worker `granma-salas` en `servidor/salas/`) · **el mar** (`#/manejar/mar`): lancha y moto acuática en una bahía con islas, muelle y faro, despacito cerca de la playa y el «Reto de las boyas» contra el reloj · **carreras en lancha**: la «Regata de la Bahía», con boyas y pórtico flotante, contra tres lanchas o motos acuáticas · **«Pasear» con varios lugares**: la ciudad, el **pueblo mágico** (`#/manejar/mundo/pueblo`), con empedrado, papel picado, faroles y bugambilias, sin semáforos y a 30 km/h, y la **carretera de montaña** (`#/manejar/mundo/montana`), con curvas, túnel, miradores y neblina, que llega al pueblo · **desierto y dunas** (`#/manejar/mundo/desierto`), con rectas largas, sahuaros, un parador con palapa y una zona de dunas a 50 km/h que sigue al **malecón de playa** (`#/manejar/mundo/malecon`), avenida junto al mar a 40 km/h con palmas, cruces peatonales con tope, muelle y faro, que termina en la lancha · **zona arqueológica** (`#/manejar/mundo/arqueologica`), camino entre milpas a un estacionamiento con mercado de artesanías, mirador y dos pirámides escalonadas inventadas · **personas** caminando por las banquetas de la ciudad y por el malecón, donde algunas cruzan por la cebra y el carro les cede el paso · **en vivo abierto**: en ciudad, paseos, viajes y mar se ve a quien ande por ahí, con apodo al azar, sin chat y con interruptor para jugar a solas · **carreras en vivo** (`#/manejar/vivo/{pista}/{corre|ve}`): cada pista tiene su carrera abierta para correr o solo ver, con fila, salida sola a los 20 s o con la parrilla llena, rivales de la app si se corre sola, cámara que sigue a quien va adelante y tablero «Carreras en vivo» · **aventón** en salas de paseo (no en carreras): al acercarse a otra persona sale «Pedir aventón»; si acepta, te subes a su carro, moto o lancha (asientos según el vehículo), la cámara la sigue y te bajas con «Bajarme» junto a su vehículo · **comer y turistear**: puestos (tacos, dulcería, fonda del mercado, del parador y mariscos) y lugares para mirar (templo, sierra, muelle, pirámides y mercado de artesanías) donde te bajas al orillarte; Granma comenta, el menú enseña los platillos en dos idiomas y lleva a su receta, en línea se ve quién está en la mesa contigo y sale una foto del recuerdo que se queda en el teléfono · **hablar en vivo por voz**: siempre con solicitud (Aceptar, Ahora no o Bloquear), con colgar, silenciar y reportar; con familia y amigos viene encendido y en las salas abiertas es solo para mayores de 18; la voz va de teléfono a teléfono por el relevo de Cloudflare y nadie la graba · **ir en caravana** donde hay paradas: «🚗 Caravana» elige a dónde ir, a las demás les llega la invitación y quien sigue ve una flecha hacia el destino, los metros, quién va adelante y un banderín; al llegar, «¡Llegó toda la caravana!» · **¿quién maneja?**: «El excursionista» (Granma le dice «mijo») o «La excursionista» (le dice «mija»), la misma elección del Camino y la Barranca, guardada solo en el teléfono (`docs/specs/SPEC-excursionista-ella.md`, `npm run qa:excursionista`) · **a pie** (🚶 Bajar, tecla F): la figura de la Barranca maneja el carro y la moto, y con el vehículo casi detenido se baja a caminar o trotar por los mundos de tierra, entrega mandados a pie y se sube con «Subir» junto al vehículo (no en carreras ni mar; en línea los demás ven el vehículo estacionado) · **mandados de Granma** donde hay paradas: «📦 Mandados de Granma» da un encargo (tortillas, leche, la red…), una flecha lleva a la parada y al entregarlo se aprenden 2 palabras en los dos idiomas, una pregunta y la receta; se guarda solo en el teléfono · **recorridos guiados de Granma** («🧭 Recorridos de Granma»): unen de dos a cuatro lugares seguidos (6 recorridos, como zona arqueológica → pueblo, sierra → pueblo → malecón o la gran vuelta ciudad → sierra → desierto → malecón); en cada parada Granma cuenta una cosita y deja una palabra, la barra lleva al siguiente lugar y al final repasa las palabras; se guarda solo en el teléfono · **Radio de Granma** (📻): música de fondo bajita con las tonadas de la app y Granma de locutora que presenta cada canción, ⏭ para otra; se calla con la pestaña oculta o en una llamada, se apaga con 🔇 y no aparece en las carreras · **pasaporte de viaje** (`#/pasaporte`): sellos de lugares, paradas, mandados, recorridos, platillos y viajes, un **álbum de postales** de los recorridos (dibujadas, con la despedida de Granma al reverso), 7 insignias del camino y un repaso de las palabras juntadas, todo en el teléfono · **hora del día y clima**: como afuera, mañana, atardecer o noche (faroles encendidos, faros y calaveras de los vehículos) y despejado o lluvia ligera (cielo gris, más neblina en la sierra y gotas), con un comentario de Granma; se guarda solo en el teléfono · **pantalla horizontal** siempre que se maneja en teléfono · código en `js/manejo/` (física, reglas, ciudad, mundos, peatones, peatones-malecon, carretera, reglas-carretera, tránsito, viajes, pista, rivales, carrera, mar, reglas-mar, en-linea, voz, caravana, mandados, recorridos, postales, radio, pasaporte, clima, horizontal, vehículos, paradas, cámara, controles, escena), contratos en `docs/specs/SPEC-manejo.md`, `SPEC-manejo-carretera.md`, `SPEC-manejo-carreras.md`, `SPEC-manejo-en-linea.md` y `SPEC-manejo-mar-en-vivo.md` y `SPEC-manejo-lugares.md`, `SPEC-manejo-aventon.md`, `SPEC-manejo-paradas.md`, `SPEC-manejo-voz.md`, `SPEC-manejo-caravana.md`, `SPEC-manejo-mandados.md`, `SPEC-manejo-a-pie.md`, `SPEC-manejo-pasaporte.md`, `SPEC-manejo-hora-clima.md`, `SPEC-manejo-recorrido.md` y `SPEC-manejo-radio.md`, pruebas en navegador `npm run qa:manejo`, `qa:manejo-carretera`, `qa:manejo-carreras`, `qa:manejo-en-linea`, `qa:manejo-carreras-vivo`, `qa:manejo-aventon`, `qa:manejo-paradas`, `qa:manejo-voz`, `qa:manejo-caravana`, `qa:manejo-mandados`, `qa:manejo-a-pie`, `qa:manejo-pasaporte`, `qa:manejo-recorrido`, `qa:manejo-radio`, `qa:manejo-hora-clima`, `qa:manejo-mar` y `qa:manejo-lugares` |
| **Juego** | Racha diaria, XP, **energía del día** (10 «tortillitas»: con más de 10 errores la lección se repite mañana), **pruebas acumulativas** tras cada capítulo (primero en español, luego en inglés), mapa de capítulos, retos de 60 s, misiones diarias, 5 insignias, sonidos opcionales, confeti, **Constancia Granma** (PNG generado en el dispositivo) |
| **Palabras al toque** | Toca cualquier palabra del idioma que aprendes y sale su significado (con 🔊) · glosario general de 2,326 palabras y **glosario bíblico completo** (toda palabra de RV1909, KJV y WEB) · «Mi cuaderno» en el perfil |
| **Hablar** | Ejercicios «Dilo en voz alta» con tres caminos: servicio de voz del teléfono (con permiso), **Oído de Granma** (reconocimiento dentro del teléfono, sin internet, califica palabra por palabra y da estrellas de pronunciación) y medidor de voz propio · «¡Viva México!» y lluvia de tortillas al terminar el capítulo |
| **Sin internet** | Pantalla «Descargas»: paquetes con su peso, progreso, **pausa/reanudación** (los archivos grandes se bajan por pedazos de 4 MB y se retoman donde se cortaron), reanuda sola al volver el internet, espacio usado, borrar por paquete |

## Personajes y voz

- **Granma** (contenta · hablando · cariñosa · pensando · aplaudiendo) y **el Abuelo** (serio · hablando · sonrisa leve · asintiendo · aconsejando con la mano levantada), dibujados como SVG propios en `assets/personajes/`. Cada SVG trae grupos separables `#cuerpo`, `#cabeza`, `#cara > #ojos + #boca`; además hay `<personaje>-cabeza.svg` (sin cara), `<personaje>-cara-<estado>.svg` (cara intercambiable, mismo lienzo) y `<personaje>-cuerpo-<estado>.svg`. Se regeneran con `npm run personajes`.
- **Cuando hablan** (`js/habla.js`): el globo se escribe letra por letra, tocarlo lo completa, y la boca alterna cerrada/abierta con una animación CSS dentro del SVG `-hablando` (respeta `prefers-reduced-motion`: con movimiento reducido el texto aparece completo y la boca queda quieta).
- **Voz** (Web Speech API, es-MX y en-US, `js/voz.js`): **encendida por defecto**; se apaga con el botón 🗣 del encabezado o en Perfil. El Abuelo habla grave y pausado, con voz de hombre si el dispositivo la tiene; Granma, con voz de mujer. Sin internet depende de las voces instaladas en el dispositivo (la app lo avisa). Los botones 🔊 leen una frase puntual aunque la voz automática esté apagada.

## Animaciones (`assets/animaciones/`)

CSS y JS ligeros, sin librerías. Reglas: solo `transform` y `opacity` (nunca layout); acciones de 150–600 ms con ease-out; reposo en loops lentos; `prefers-reduced-motion` ⇒ nada se mueve y los estados cambian al instante; con la pestaña oculta todo se pausa (`html[data-oculta]` + WAAPI).

| Animación | Dónde | Cómo |
|---|---|---|
| Granma aplaude | al acertar un ejercicio | 2 palmadas de 300 ms + saltito |
| Abuelo asiente con el sombrero | al acertar | 2 cabeceos de 300 ms; el sombrero baja un poco más |
| Abuelo levanta la mano abierta | cuando da un consejo | 450 ms, ease-out |
| Boca que alterna | mientras se escribe el globo | `.ma`/`.mb` con `steps(1)`, en cualquier estado |
| Parpadeo + respiración | en reposo | loops de ~5 s y 4,6 s, a ritmo distinto por personaje |
| Cambio de cara | entre estados | fundido de 180 ms |
| Tortillita | al perder una vida | se desinfla y cae (520 ms) |
| Confeti | al terminar una lección | máx. **40** partículas, 520–580 ms |
| Vapor de la olla | logo de la bienvenida y la demo | 3 hilos en loop de 3,4 s (no en el encabezado: se ve todo el día) |

**Rendimiento (revisión de animaciones):** la respiración corre en el `<svg>` raíz y cada hilo de vapor es su propia capa (se animan en el compositor, sin repintar); el parpadeo es una animación corta programada cada 3–7 s (no un loop); el efecto de escritura revela letras/palabras con `opacity` sobre un texto ya maquetado (cero reflujo); las barras de progreso usan `scaleX`; nada de `width`, `height` ni `box-shadow` animados; con la pestaña oculta o con movimiento reducido no arranca ninguna animación nueva. Banco: `node scripts/qa-rendimiento.mjs` (CPU frenada 4×, personaje hablando + confeti + reacciones + vapor).

Los personajes se convierten en SVG en línea al cargar (así cada parte —ojos, boca, sombrero, manos— se anima con CSS y se pausa). **Demo para el iPhone:** `demo-animaciones.html` tiene un botón por animación. Prueba automática: `node scripts/qa-animaciones.mjs`. La sección «Hablar», el modo perezoso, los turnos de voz y las tortillas estrelladas se prueban con `node scripts/qa-escucha.mjs`. La que la Historia 2 (quitada) ya no aparezca, las pláticas con Granma, «Así se habla» y «Reglas claras», con `node scripts/qa-historia2.mjs`. El trato «mijo/mija», el botón «Actualizar» y los permisos, con `node scripts/qa-app.mjs`. Los avisos tienen un servidor pequeño propio (`functions/api/avisos/`, base D1 y un despertador): ver `servidor/avisos/README.md`. La cuenta opcional con Google vive en `functions/api/cuenta/` (tablas en `servidor/cuentas.sql`; se enciende con la variable `GOOGLE_CLIENT_ID`) y se prueba con `node scripts/qa-cuenta.mjs`.

## Publicación

Está publicada en Cloudflare Pages: <https://granmasazon.app/> (también en <https://granma-sazon.pages.dev/>), que se conecta solo a GitHub y publica cada cambio de `main`. Cada push a `main` corre las pruebas (`.github/workflows/publicar.yml`). Desde dic 2026 el repositorio es privado y ya no hay copia en GitHub Pages: el código, los personajes, los textos y las voces son del dueño, con todos los derechos reservados (ver `LICENSE`). La dirección pública vive en `scripts/sitio.mjs` (y en `index.html`); si se cambia de dominio, se cambia ahí.

## Ejecutar

No hay dependencias ni paso de compilación en el navegador (HTML + CSS + JS nativo, sin frameworks).

```bash
node scripts/servidor.mjs 8080     # http://localhost:8080
```

> Un service worker necesita `https://` o `localhost`. Para publicar sirve cualquier hosting estático (GitHub Pages: Settings → Pages → rama `main`, carpeta raíz; ya incluye `.nojekyll`). Todas las rutas son relativas, así que funciona también en un subdirectorio (`/granma-sazon/`).

## Estructura

```
index.html · manifest.webmanifest · sw.js     PWA y service worker
css/app.css                                    estilos (móvil primero, variables de marca)
js/                                            app.js (router) · state.js (juego) · ejercicios.js · descargas.js ·
                                               sound.js · fx.js · constancia.js · compartir.js · vistas/ · biblia/ ·
                                               glosario.js · voz.js · oido.js · oido-propio.js · pruebas.js
data/                                          historia, recetas, consejos, cotorreo, paquetes (generados) y biblia/
assets/personajes · logo · iconos              SVG de los abuelos, logo y PNG 192/512/maskable
assets/oido/                                   Oído de Granma (Vosk + modelos, Apache-2.0; paquete opcional)
api/biblia.js                                  proxy serverless para versiones con licencia
scripts/                                       generadores y pruebas con navegador real
scripts/datos/*.mjs                            ★ FUENTE del contenido (se edita aquí)
test/contenido.test.mjs                        pruebas del contenido y de las reglas del SPEC
docs/                                          BIBLIA.md · EXTENDER.md · CAMBIOS-AL-SPEC.md · DERECHOS-Y-LICENCIAS.md · JUGAR-JUNTOS.md · GUION-ABUELO.md/.pdf
CREDITS.md                                     créditos y procedencia de cada cosa (se genera desde js/creditos.js; no se edita a mano)
```

### Flujo de trabajo

1. Edita el contenido en `scripts/datos/*.mjs` (historia, recetas, consejos, cotorreo, ruta Biblia).
2. `npm run build` → regenera `data/*.json`, `data/paquetes.json` (con el peso real de cada paquete), `recetas/*.html` (SEO + JSON-LD) y **la lista y versión del núcleo dentro de `sw.js`**. Hay que correrlo antes de subir (la prueba lo exige).
3. `npm test` → valida contenido (≥ 40 consejos, ≥ 30 cotorreos, claves dentro del texto, cero groserías, sin marcas ajenas, NTV/NLT sin texto, sin claves de API en el frontend, íconos, peso < 50 MB…).
4. `npm run qa` → navegador real (Chromium/Playwright): instalar → descargar → **modo avión** → lección y receta completas; y pausa/corte/reanudación de la descarga.

Otros scripts: `npm run personajes` (SVG de Granma y el Abuelo), `npm run logo` (logo e íconos PNG), `npm run biblia` (vuelve a generar los JSON de la Biblia desde fuentes de dominio público).

## Cómo funciona el modo sin internet

- **Núcleo** (HTML/CSS/JS/íconos/personajes, ~230 KB): se precachea al instalar el service worker en `granma-core-<versión>`.
- **Paquetes** (Historia · Recetas · Cotorreo · Consejos · Recetas italianas · Biblia): los guarda la página en su propio caché, `granma-pkg-<id>-f<FMT>`, cuando el usuario los descarga. Cada uno se mide, se pausa, se reanuda y se borra por separado.
- **Estrategia:** *cache-first* para el contenido y *stale-while-revalidate* para las actualizaciones en segundo plano. Los cachés están versionados y los viejos se limpian en `activate` (los paquetes sobreviven a las actualizaciones de la app; solo se borran si cambia el formato `FMT`).
- Se pide `navigator.storage.persist()` y se explica cómo instalarla en la pantalla de inicio (en iOS protege mejor lo descargado).
- Indicador visible «Sin internet — modo descargado» y mensajes claros si algo no está descargado.
- Progreso, racha, XP, insignias y la Constancia viven en `localStorage` y se generan en el dispositivo: 100 % offline.
- **Peso:** el paquete base ≈ **13.6 MB** (meta < 50 MB; los dos «Oído de Granma» son opcionales, ≈ 45 MB cada uno). Personajes en SVG; no hay fotos, audio ni video (los sonidos se sintetizan con WebAudio). Si más adelante se agregan fotos, deben ir en WebP.

## Calidad medida

- Lighthouse (móvil): bienvenida y página de receta **100 / 100 / 100 / 100** (rendimiento, accesibilidad, buenas prácticas, SEO); inicio con sesión iniciada **96–97** de rendimiento y 100 en lo demás; CLS 0. Con red y CPU lentas aplicadas de verdad, el inicio pinta en 1,5 s y muestra el contenido en 2,8 s.
- axe-core en **todas** las pantallas (móvil 390 px y escritorio 1280 px, ES y EN): 0 violaciones; sin desborde horizontal; botones ≥ 44 px.
- `prefers-reduced-motion` respetado (CSS y confeti en JS). Sin librerías de animación.

## Derechos y licencias

- Personajes, logo, textos, chistes, consejos y recetas: creación original de este proyecto.
- Biblia: **RV1909**, **KJV** y **WEB** son de dominio público (ver `docs/BIBLIA.md` para fuentes y la nota sobre la KJV en el Reino Unido). **NTV y NLT** (Tyndale House) **no están en el repositorio**; solo existe la capa para consultarlas con licencia a través de un proxy, apagada por defecto.

## Skill del proyecto: `contenido-granma`

En `.claude/skills/contenido-granma/` (viaja con el repo). Genera cotorreos, consejos, capítulos, recetas y ejercicios de Biblia con la misma voz, esquema y reglas de contenido sano, y trae `scripts/validar.mjs` (también corre en `npm test`). Ver su `SKILL.md`.
