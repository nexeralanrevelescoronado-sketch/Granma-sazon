# Cambios frente al SPEC original

`SPEC.md` se conserva tal como se entregó. Esta nota registra lo que el dueño pidió después y cómo quedó, para que todo sea consistente.

| Tema | SPEC original | Cómo está hoy | Por qué |
|---|---|---|---|
| Historia 1 | 5 capítulos, «su niñez en México» | **6 capítulos**, «La vida de Granma en México» | Se agregó «La noche de las posadas»; los capítulos 5 y 6 ya son de su vida adulta, así que el título y la constancia dejaron de decir «niñez» |
| Recetas | Mole, pozole, champurrado y buñuelos | Las 4 más **ponche navideño** (capítulo 6) | Cada capítulo enseña una receta |
| Constancia | Al terminar la historia | Pide los **6 capítulos**; dice «La vida de Granma en México» | Consistencia con la historia |
| Vidas | «Tortillitas» como vidas | **Energía del día: 10 tortillitas.** Cada error se come una. Con **más de 10 errores** se acaba la energía y la lección o prueba **se repite mañana** | Pedido del dueño: que no se pierda el contexto. Ya no se regeneran durante el día ni se ganan repasando |
| Pruebas | No existían | **Pruebas pequeñas y acumulativas** después de cada capítulo | Pedido del dueño: preguntar lo aprendido, primero en español y después en inglés |
| Personajes y voz | 4 variantes | 5 estados por personaje, habla con efecto de escritura y voz opcional | Segundo SPEC de personajes |
| Gesto del Abuelo | «Aconsejando (dedo levantado)» | **Mano abierta levantada** (palma, cuatro dedos y pulgar) | Pedido del dueño: un dedo solo se puede malinterpretar. Ningún personaje dibuja un dedo solo (lo vigila una prueba) |
| Voz | Opcional, apagada por defecto | **Encendida por defecto**; se apaga con 🗣. El Abuelo habla grave y pausado (voz de hombre si el dispositivo la tiene); Granma, cálida | Pedido del dueño: que el Abuelo se escuche como abuelo sabio |
| Vocabulario por interés | El interés «personaliza vocabulario y ejemplos» | Cada capítulo suma **3 palabras propias por interés**, con su frase | Antes solo cambiaban las frases |
| Animaciones | Confeti, aplausos, asentir | Módulo `assets/animaciones/` (ver README) | SPEC de animaciones y su revisión |
| Manejar | No existía | **Manejar (parte A)** en `#/manejar` (botón 🏎️ en el Camino): carro deportivo o moto de pista en una ciudad de prueba con semáforos, ALTO, topes y límites de velocidad; cámara en 1.ª y 3.ª persona; puntos de buen conductor. Contrato en `docs/specs/SPEC-manejo.md` | Pedido del dueño (dic 2026). Es dibujo hecho con código, juego original y sin marcas; nadie es atropellado y los choques solo rebotan. **Parte B (dic 2026):** viajes por carretera entre 89 lugares del Camino (`#/manejar/viaje/{origen}/{destino}`): paisaje según la región, caseta con plumas, señales, letreros verdes, tránsito, acotamiento y tierra, llegada con paseo por la ciudad (`#/manejar/ciudad/{lugar}`). Contrato en `docs/specs/SPEC-manejo-carretera.md`. Los km son reales en línea recta, pero el viaje está acortado (un par de minutos) y el paisaje es dibujo, no las calles ni la carretera real; el avance guarda solo el último viaje y los lugares visitados del juego. **Parte C (dic 2026):** carreras solo en pista cerrada (`#/manejar/carrera/{pista}/{vehículo}/{nivel}`): arrancones de 201 y 402 m con árbol de luces, salida adelantada sin castigo y tiempo de reacción; circuitos (El Óvalo, Circuito de las Curvas, Calle cerrada del Centro) con 3 rivales que manejan con la misma física, puntos de control, vueltas, lugar y mejor vuelta; nivel de los rivales (tranquilo, normal, rápido). Contrato en `docs/specs/SPEC-manejo-carreras.md`. Las pistas tienen nombres inventados (no son autódromos reales); se guarda en el teléfono solo el mejor tiempo por pista y vehículo. Parte D (en línea, aprobada por el dueño): salas con código de 5 letras en un Durable Object de Cloudflare (Worker `granma-salas`); pasear juntos en la ciudad o en un viaje (hasta 8) y correr en pista (2 en arrancón, 4 en circuito) con la salida a la misma hora; los demás son fantasmas (no chocan); solo apodo, sala y posición mientras se juega, sin chat (3 saludos fijos), se borra al salir todos o a las 2 horas (`SPEC-manejo-en-linea.md`) |
| Convivir con cariño | No existía (los consejos del Abuelo ya hablaban de amistad y familia) | **`#/convivir`**: 8 lecciones para relacionarse mejor (escuchar, dar las gracias, pedir perdón, calmarse antes de hablar, decir que no con cariño, ponerse de acuerdo, ver y decir lo bueno, acercarse e incluir). Cada una trae el consejo del Abuelo con su mini-ejercicio, un relato corto de Granma, 3 pasos, 3 frases que ayudan, un **reto para la vida real** («¡Lo hice!») y una situación para practicar en **5 ámbitos** (familia, amigos, trabajo y escuela, pareja, vecinos): una opción ayuda y dos «casi», y Granma explica cada una con cariño. Empieza en el ámbito que va con el interés de la persona. Solo guarda marcas y fechas. Spec: `docs/specs/SPEC-convivir.md` | Pedido del dueño (dic 2026): que la enseñanza sea muy especial y versátil, y enseñe a las personas a relacionarse mejor en todo |
| Granma maestra | No existía (Hablar tenía plática, «Así se dice» y Reglas claras) | **`#/maestra`** dentro de «Hablar»: encuesta «Conozcámonos» (pena, cómo aprendes, nivel), laboratorio del To Be / Ser y estar, 15 misiones con «Sin pena» y práctica de frases que busca entre ~150 frases revisadas (no es traductor automático) | Pedido del dueño (dic 2026): «La Abuelita Maestra», pero con Granma y respetando lo que ya había |

## Energía (tortillitas)

- 10 por día (`MAX_VIDAS` en `js/state.js`). Se usan en las **lecciones** y en las **pruebas**.
- Con 10 errores todavía se puede seguir; el error número 11 agota la energía.
- Al agotarse: la lección o prueba en curso queda marcada para **repetirse al día siguiente** (el inicio lo muestra primero: «Hoy repetimos…»). No se bloquea el resto de la app.
- **No gastan energía:** leer el relato, las recetas, los consejos, el cotorreo, la Biblia, el repaso de palabras y el reto de 60 segundos.
- El tono sigue siendo el del SPEC: Granma anima («eso también es aprender») y el Abuelo aconseja sin regañar.

## Pruebas

- Una por capítulo, disponible al terminarlo (`#/prueba/N`, estrella en el mapa). **No bloquean** el capítulo siguiente.
- **Acumulativas:** mitad del capítulo actual y mitad de repaso de los anteriores, con las frases del interés elegido.
- **Dos partes:** primero cada palabra y frase se pregunta en el idioma que la persona ya habla (español, si aprende inglés) y después en el idioma que aprende. Para quien aprende español es al revés.
- **Crecen:** de 5 palabras y 2 frases (14 preguntas) en la prueba 1 a 8 palabras y 5 frases (26 preguntas) desde la prueba 4.
- Se aprueba con 70 %; 1, 2 o 3 estrellas (70 %, 80 %, 90 %). Se puede repetir; se guarda el mejor resultado.

## Voz de los abuelos

- Usa las voces instaladas en el dispositivo (Web Speech API): no se descarga ni se envía nada. `js/voz.js` elige, para el Abuelo, una voz de hombre en español de México si existe, con tono grave y ritmo lento; para Granma, una voz de mujer.
- **Límite real:** con voces del sistema no se puede elegir un acento regional (por ejemplo, de los Altos de Jalisco) ni un timbre de abuelo de verdad; depende de lo que traiga cada teléfono, y en algunos solo hay una voz en español.
- **Para tener esa voz de verdad** hace falta audio grabado por una persona (o una voz con licencia). El contenido ya está listo para eso: son 45 consejos y 6 consejos de capítulo; se pueden grabar y servir como archivos de audio dentro del paquete «Consejos del Abuelo».

### Grabaciones con voz real (listo para recibirlas)

- El guion está en `docs/GUION-ABUELO.md` (51 frases). `node scripts/audios.mjs procesar <carpeta|archivo>` corta, limpia el ruido, empareja el volumen y guarda en `assets/audio/abuelo/`; `npm run build` las mete al paquete «Consejos del Abuelo» (suenan sin internet).
- En la app, si la frase del Abuelo tiene grabación se oye esa (aunque la persona esté aprendiendo inglés: el Abuelo habla con su voz, en español); si no hay o no carga, sigue la voz del dispositivo.
- La voz debe ser de una persona que dio su permiso por escrito para usarla en la app. No se usa la voz de nadie sin permiso ni voces de otras marcas.

## Glosario al toque, hablar y más juego

- **Glosario al toque** (`js/glosario.js`): al tocar cualquier palabra del idioma que se aprende sale una burbuja con su significado y 🔊. Sirve en relatos, consejos, cotorreos, frases de los ejercicios y versículos. La fuente es `scripts/datos/glosario/en.json` y `es.json` (una entrada por cada forma que aparece en el contenido); una prueba falla si se agrega contenido con una palabra sin glosa. El texto de la Biblia no está glosado completo: ahí solo salen las palabras que coinciden.
- **Mi cuaderno** (Perfil): las últimas palabras que la persona tocó.
- **Dilo en voz alta** (`js/oido.js`): 2 ejercicios por lección. Si el navegador reconoce voz, compara lo dicho con la frase (con 6 de cada 10 palabras se da por bueno). Si no puede (sin internet, sin permiso o sin esa función), la persona se graba y se escucha, o lo dice y sigue. Nunca quita energía y se puede saltar con «Ahora no puedo hablar».
- **Privacidad:** la app no guarda ni sube audio. La primera vez pregunta cómo practicar: «que mi teléfono me escuche» (usa el servicio de voz del teléfono, de Apple o Google, que procesa la voz fuera del teléfono) o «solo grabarme» (nada sale del teléfono). La grabación de práctica vive en memoria y se borra sola en 1 minuto o al pasar de ejercicio. Se cambia en Perfil, donde también está «Probar mi micrófono» y el aviso de privacidad. No es asesoría legal: si la app se publica en tiendas o para menores, conviene que un abogado revise el aviso.
- **Más juego:** la lección pasa de 5 a 9 ejercicios (se suman «¿Qué escuchaste?», deletrear con fichas y los 2 de voz), racha de aciertos 🔥 con sonido que sube y puntos extra, y estrellas al cerrar el capítulo.

## Pendiente (recordar al dueño)

- **Voz real del Abuelo:** grabar las 51 frases de `docs/GUION-ABUELO.pdf` y pasarlas para integrarlas. El dueño pidió dejarlo para después y que se le recuerde.

## Biblia: texto intacto y glosario formal

- **Versión en español: Reina-Valera 1909** (dominio público). La **Reina-Valera 1960 no se puede incluir**: tiene derechos vigentes (Sociedades Bíblicas en América Latina, renovados por Sociedades Bíblicas Unidas) y pide licencia. Si algún día se consigue por escrito, entra por el mismo camino previsto para NTV/NLT (`docs/BIBLIA.md`).
- **El texto no se toca.** `scripts/datos/biblia-huella.json` guarda la huella (SHA-256) de RV1909, KJV y WEB tal como se bajaron de sus fuentes; `npm test` falla si cambia una sola letra.
- **Glosario bíblico aparte y completo** (paquete «Biblia»): solo el significado de la palabra, formal, sin bromas ni interpretación. Cubre **todas** las palabras de RV1909, KJV y WEB (una prueba falla si falta una). Tiene tres capas: (1) base revisada (`biblia-en.json`, `biblia-es.json`); (2) lotes glosados palabra por palabra (`biblia-*-resto.json`); (3) lo deducido por `scripts/glosario-biblia-auto.mjs` (`biblia-*-auto.json`): nombres propios emparejados versículo por versículo entre el español y el inglés, y formas de palabras ya glosadas (posesivos, formas antiguas, plurales, verbos con pronombre pegado). Las glosas deducidas dicen de qué palabra vienen («forma antigua de «deny»: negar»). Las capas 2 y 3 no se revisaron una por una: si alguna glosa se ve rara, se corrige en su archivo.

## Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»)

- Corre entero en el teléfono, en vivo, sin internet y sin servicio de terceros (`js/oido.js`: `grabar`, `analizarVoz`, `silabas`). Funciona en el navegador y con la app en la pantalla de inicio: solo necesita el permiso del micrófono.
- **Qué comprueba:** que la persona sí habló, que dijo la frase completa (cuenta los golpes de voz y los compara con las sílabas de la frase) y que no se quedó a medias. El micrófono se mueve con su voz y se detiene solo al terminar. Luego puede oírse y compararse con 🔊.
- **Qué no hace:** no reconoce palabras ni califica la pronunciación. Eso solo lo hace un servicio de voz (el del teléfono, que sigue disponible si la persona lo elige) o un modelo de reconocimiento, que pesa decenas de MB y sería una librería de terceros.
- Los tres caminos conviven: servicio de voz del teléfono (con permiso) → verificador propio → decirlo en voz alta sin micrófono.

## Oído de Granma: reconocimiento de palabras dentro del teléfono

- **Qué es:** paquetes opcionales «Oído de Granma: inglés» (≈ 45 MB) y «español» (≈ 44 MB) en Descargas. El de español usa el modelo 0.42, con licencia Apache 2.0 publicada (ver `assets/oido/LICENCIAS.md`). Con el paquete, el modo «Granma, en mi teléfono» reconoce las palabras sin internet y sin enviar la voz a nadie (`js/oido-propio.js`). Funciona igual en el navegador y con la app instalada.
- **Librería:** Vosk compilado a WebAssembly (`vosk-browser` 0.0.8) y sus modelos pequeños, todo con licencia **Apache-2.0** (`assets/oido/LICENCIAS.md`). Es la única librería de terceros de la app y no cuenta para la meta de 50 MB.
- **Cómo oye:** en vivo, palabra por palabra (cada palabra reconocida se pinta de verde y suena). Corren dos reconocedores: uno guiado por la frase y uno libre. Con 6 de cada 10 palabras se da por bueno.
- **Calificación de pronunciación:** al reconocedor se le dan también palabras «rivales» que suenan parecido (bread → bed, red; kitchen → chicken; love → live), así que tiene que elegir cuál oyó. Cada palabra queda **clara** (verde), **casi** (amarilla, con la pista «sonó como bed») o **falta**, y la frase recibe de 1 a 3 estrellas.
- **Límites:** (1) califica qué palabra se oyó y con cuánta seguridad; no mide cada sonido ni el acento (para eso hace falta un modelo de fonemas, que pesa cientos de MB); (2) se probó con voz sintética en el navegador de pruebas, no en un iPhone ni con acentos reales; (3) palabras que el modelo no conoce (mijo, champurrado) no se pueden reconocer y no cuentan en contra si el resto sale.
- **Fiesta:** cuando la app sí oyó la frase: «¡Viva México!» (sonido, voz de Granma y confeti tricolor). Al cerrar el capítulo, Granma avienta tortillas hacia la persona y dice «¡Te ganaste 1 kilo de tortillas hechas con mucho amor, mijo!»; los kilos se suman en el perfil.

## Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»)

- **Qué pasó:** varios iPhone que abrían la app por primera vez se quedaban en la pantalla de carga. No se pudo reproducir en Chromium (ni con red y procesador lentos, ni quitando funciones del navegador); el sitio publicado era idéntico al del repositorio. La causa exacta en Safari no se pudo confirmar desde el entorno de desarrollo, así que se cerraron todas las puertas conocidas y se agregó una red de seguridad.
- **Vigilante** (`index.html`): si la app no abre en 8 s, o un archivo no carga, se repara sola una vez (quita el service worker y la caché del núcleo y recarga); si sigue sin abrir, muestra «No pude abrir la app», un botón «Reintentar» y el detalle técnico (modelo de iOS y archivos que fallaron). Con un iPhone demasiado viejo (sin soporte de módulos o de sintaxis moderna) avisa que hay que actualizar iOS.
- **Service worker** (`sw.js`): ya no toma el control a media carga; se registra hasta 3 s después de que la app abrió y toma el control más tarde, cuando la página lo pide. El código (js/css/html) ya no se refresca archivo por archivo en segundo plano (podía mezclar versiones viejas con nuevas); solo cambia con una versión nueva.
- **Prueba** (`scripts/qa-primera-vez.mjs`): abre la app de primera vez con funciones del navegador desactivadas, y comprueba que un archivo que falla una vez se repara solo y que uno que falla siempre muestra el mensaje con el motivo.
- **Si vuelve a pasar:** pedir una captura de la pantalla «No pude abrir la app»: el detalle técnico dice qué falló.
- **Página en blanco con la barra de carga detenida** (captura del 24 nov): al teléfono no le llegaba ni el HTML. El service worker de una visita anterior esperaba a la red sin límite al pedir la página. Ahora la navegación usa la respuesta adelantada del navegador y, si la red no contesta en 4 s, sirve la copia guardada; además busca primero en el núcleo y no en los paquetes grandes. Lo prueba `qa-primera-vez.mjs` («red colgada»). Si le pasa a alguien que **nunca** había abierto la app, el problema es de su red hacia github.io (probar con Wi-Fi o con datos) y la salida sería hospedar la app en otro dominio.

## Publicación en Cloudflare Pages (para que abra también con datos móviles)

- **Por qué:** varios iPhone no abrían la app con datos móviles y sí con Wi-Fi: el camino de su operador hacia `github.io` falla. Cloudflare tiene servidores en México y es mucho menos probable que un operador lo bloquee (no se puede garantizar).
- **Cómo:** `node scripts/publicar-pages.mjs` arma `dist/`. Pages no acepta archivos de más de 25 MiB, así que los modelos del Oído se publican partidos en pedazos de 4 MiB (`assets/oido/partes/`) y `functions/assets/oido/[archivo].js` los junta en la misma dirección de siempre, respetando Range. Los pedazos miden lo mismo que los que pide la app al descargar, así cada petición es un pedazo entero. `_routes.json` hace que solo esas dos rutas usen la función; todo lo demás es estático. No hace falta R2 ni ningún token.
- **Probado** con el simulador oficial (wrangler 4): rangos y archivo completo idénticos byte por byte al original, descarga del Oído desde la pantalla Descargas y reconocimiento de una frase.
- **Plan gratis** (verificado en la documentación de Cloudflare): Pages 20,000 archivos y 25 MiB por archivo; las peticiones a archivos estáticos son gratis e ilimitadas; la función solo corre al bajar los modelos.
- GitHub Pages sigue publicándose igual; los dos sitios funcionan a la vez.

## Dominio propio: granmasazon.app (26 nov)
- Registrado en Cloudflare (1.er año 8.20 USD; renueva a 14.20 USD/año, renovación automática). Conectado al proyecto de Pages `granma-sazon` con un CNAME en la zona.
- Canonical, Open Graph, `sitemap.xml`, `robots.txt` y recetas apuntan a `https://granmasazon.app/` (fuente: `scripts/sitio.mjs`).
- `granma-sazon.pages.dev` redirige a `granmasazon.app` con un script al inicio de `index.html` (solo en ese host; conserva ruta y hash). Quien llegue por la dirección vieja pierde su avance local, que vive en el teléfono por dirección.

## Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov)

Pedido por el dueño. Todo es código propio, sin librerías ni archivos de terceros.

- **Sección nueva «Hablar»** (`#/hablar`, en la barra justo antes de Biblia; `js/vistas/hablar.js` y `js/escucha.js`): rondas de 8 ejercicios de puro oído y voz con las palabras y frases de los capítulos que la persona ya abrió (y las de su interés). Cuatro formas: **Escucha y elige** (se oye una palabra y se escoge cuál fue o qué significa; la palabra no se muestra), **Escucha y repite** (decir en voz alta, con el Oído de Granma si está descargado), **Escucha y arma la frase** (dictado) y **De todo un poco**. No gasta energía y da XP.
- **Modo perezoso** (`js/lento.js`): junto a **cada** bocina 🔊 de la app aparece sola otra con un perezoso y el letrero «modo perezoso», que dice lo mismo despacio (velocidad × 0.62; las grabaciones del Abuelo a 0.78). El perezoso es un dibujo SVG propio, no un emoji, para que se vea igual en todos los teléfonos.
- **Voces más pausadas:** Granma pasó de 0.90 a 0.84 y el Abuelo de 0.80 a 0.76.
- **Parejas con voz:** al tocar la palabra del idioma que se aprende, se oye (inglés para quien aprende inglés, español para quien aprende español). Se apaga con el botón 🗣.
- **Turnos:** entre que habla Granma y habla el Abuelo (o al revés) pasan **5 segundos como mínimo**; entre dos globos de la misma persona, 0.7 s. Mientras espera, el globo no aparece. Si la pantalla cambia, el globo que hablaba se calla (antes podía seguir hablando encima de lo nuevo). Solo aplica con la voz encendida.
- **Porras** (`js/porras.js`): al completar una lección, una prueba aprobada, un reto, un repaso, una receta o una ronda de Hablar, Granma grita «¡Épale!» con una porra (6, van en orden), lo dice en voz alta y anuncia el premio: el kilo de tortillas en la lección y **«¡Te ganaste unos taquitos de barbacoa, mijo!»** en lo demás.
- **Tortillas estrelladas** (`assets/animaciones/fiesta.js`): de las que avienta Granma, 2 o 3 se estrellan contra la pantalla, quedan pegadas medio saliéndose por la orilla, resbalan y caen (con un «plaf» y una vibración corta). Solo `transform` y `opacity`, una vez; con «reducir movimiento» no vuela nada.
- **Lo que se dejó igual a propósito:** la Biblia no lleva porras ni tortillas (se pidió formal), y los mini-ejercicios de una sola pregunta de Consejos y Cotorreo tampoco, para que la fiesta no canse.
- **De paso:** el botón «Comprobar» ya no flota translúcido encima de la barra de abajo.
- **Pruebas:** `npm test` (32) y `node scripts/qa-escucha.mjs` en navegador real a 360, 390 y 1280 px (voz simulada que anota texto, idioma, velocidad y momento).
- **Palabras coloquiales explicadas** (`js/coloquial.js`): debajo de cada porra hay un recuadro «¿Qué significa «¡Épale!»?» que explica, en el idioma de la persona, qué quiere decir, de dónde es y cuándo se usa (y cuándo no) cada palabra coloquial de esa porra: «épale», «ándale», «mijo/mija» y la porra «a la bio, a la bao». También entraron al glosario al toque, en los dos idiomas. Es la base para la sección de habla regional que pidió el dueño.

## Historia 2, pláticas, frases coloquiales y reglas (26 nov)

Pedido por el dueño. El contenido lo escribieron seis ayudantes con la skill `contenido-granma` y un guion fijo; se revisó a mano antes de integrarlo.

- **Historia 2: «Granma a los 25: cómo conocí a Dios»** (`scripts/datos/historia2.json` → `data/historia2.json`; capítulos 7 a 12, mapa en `#/historia/2`). Granma cuenta en primera persona cómo su mamá le hablaba de Dios y de Jesús, cómo ella no creía y cómo empezó a hablar con Dios. La fe entra poco a poco (el primer capítulo no trae versículo), desde una relación y no desde reglas; se anima a hablar lo difícil con la familia y los amigos, a acompañar a los demás en sus debilidades y, sin presión, a leer la Biblia. «Sanidad» es consuelo del corazón: no se prometen curas físicas ni dinero.
  - **Versículos:** cada capítulo guarda solo la cita (`versiculo`). El texto se lee de `data/biblia/` (Reina-Valera 1909 y KJV, dominio público) y se muestra en una tarjeta formal, sin botones ni ejercicio. Una prueba vigila que el relato no copie el versículo.
  - **Es sobria** (`sobria: true`): al terminar un capítulo o su prueba no hay porra, confeti ni tortillas; Granma agradece con calma. Los ejercicios son de vocabulario, no de versículos.
  - El primer capítulo de cada historia está abierto; la Historia 2 no exige terminar la 1. La constancia sigue siendo de la Historia 1.
- **Platica con Granma** (`#/platica`, `data/platicas.json`, 14 temas): Granma saca conversación; la persona escoge qué contestar (se oye cómo suena) y Granma responde alegre. No hay respuestas malas ni energía. En «un día pesado» escucha y anima a platicarlo con alguien de confianza y a pedir ayuda. También se entra desde el inicio.
- **Así se habla** (`#/asi`, `data/coloquial.json`, 94 frases): para quien aprende español, México por región (todo el país, Jalisco y Guadalajara, Sinaloa y Mazatlán, Ciudad de México, Monterrey) y cómo funciona el humor mexicano; para quien aprende inglés, el inglés de todos los días, frases hechas, humor y regiones. Cada frase dice qué significa, cuándo se usa y cuándo no, con un ejemplo que se oye. Solo expresiones sanas: quedaron fuera las que son o vienen de una grosería. **El dueño debe revisar las de Jalisco y las demás regiones antes de darlas por definitivas.**
- **Reglas claras** (`#/reglas`, `data/reglas.json`, 12 lecciones): seis para quien aprende inglés (empieza por el verbo «to be») y seis para quien aprende español (empieza por ser y estar; tú y usted, género, diminutivos, signos y acentos, presente). Se explican en el idioma de la persona, con ejemplos y cuatro preguntas de práctica.
- **Glosario al toque:** pasó de 1,229 a 2,519 palabras en español y de 1,126 a 2,032 en inglés; toda palabra del contenido nuevo tiene su glosa (`node scripts/glosario-faltan.mjs <archivo>` dice cuáles faltan, sin IA).
- **Guion del Abuelo:** ahora son 57 frases (se sumaron los 6 consejos de la Historia 2); `docs/GUION-ABUELO.md` y `.pdf` regenerados.
- **Pruebas:** `npm test` (34) y `node scripts/qa-historia2.mjs` en navegador real.

## Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov)

Pedido por el dueño, con sus propios recuerdos como guion. Lo escribieron cuatro ayudantes con la skill `contenido-granma`; se revisó a mano.

- **Historia 3** (`scripts/datos/historia3.json` → `data/historia3.json`; capítulos 13 a 18, mapa en `#/historia/3`): la rosca y el monito (todos expectantes mientras la abuelita prepara chocolate caliente y café), los tamales de la Candelaria (los hacen entre todos), las piñatas (dos o tres golpes sin romperla, y el hermano mayor que la rompe de un solo movimiento), los quince años en Durango con la birria de la abuelita, los chiles en nogada de septiembre y el pipián de los domingos. La idea que la atraviesa: esas fiestas reunían a la familia. Es alegre: lleva porras y tortillas como la Historia 1.
  - **Puebla y Durango:** Granma creció en un rancho de Puebla (Historia 1); su abuelita vivía en Durango y la familia viajó allá para los quince años. Así no choca con lo ya publicado.
  - **Verso de la piñata:** «Dale, dale, dale, no pierdas el tino, porque si lo pierdes, pierdes el camino» es un canto tradicional sin autor; va completo, y en inglés con su sentido. No se cita ninguna otra canción.
  - **Chiles en nogada:** se dice que son de Puebla, de septiembre y con los colores de la bandera. En la Historia 3 no se cuenta la leyenda de su origen ni se dan años o nombres históricos (una prueba lo vigila); desde las recetas por región, las leyendas solo van marcadas como leyenda.
  - En inglés, «monito» es la figurita de la rosca (no «monkey»).
- **Ocho recetas** (`scripts/datos/recetas-fiestas.json`, se suman a las cinco de siempre): rosca de Reyes, tamales, chocolate caliente, enchiladas, birria, chiles en nogada, chiles rellenos y pipián. Medidas exactas, pasos con cronómetro, aviso de pedir ayuda a un adulto, cuidado con los chiles y aviso de alergia a nueces en la nogada. En la rosca, la figurita (apta para alimentos) se mete ya fría por abajo y se avisa a los invitados. En la lista van juntas bajo «Las recetas de las fiestas».
- **La app admite tres historias:** `historiaN`, `mapaDe` y `historiaDe` en `js/datos.js`; desde cada mapa se asoman las otras dos.
- **Glosario:** 2,971 palabras en español y 2,363 en inglés. **Guion del Abuelo:** 63 frases.
- **Pruebas:** `npm test` (35) y `node scripts/qa-historia2.mjs` (ahora con la Historia 3 y las recetas).

- **Modo perezoso más lento (26 nov):** el dueño lo sintió todavía rápido en su teléfono y pidió la mitad. La velocidad pasó de × 0.62 a × 0.31 (Granma 0.26, el Abuelo 0.24; piso 0.2) y las grabaciones del Abuelo de 0.78 a 0.39. Si el motor de voz de un teléfono no baja de cierto mínimo, lo siguiente es decir la frase palabra por palabra con pausas.

## «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov)

Pedido por el dueño.

- **Trato** (`tratarComo`, `conTrato` en `js/state.js`): la bienvenida pregunta «¿Cómo quieres que te diga Granma?» (Mijo, Mija o «como salga»). No se pregunta nada personal: solo la palabra de cariño. Con eso cambia todo lo que Granma le dice a la persona: los textos de la interfaz (pasan por `u()`), el contenido al cargarse (historias, pláticas, recetas, cotorreo, reglas, frases) y la voz.
  - No se toca lo que va entre comillas (lo dice otro personaje: «Mija, el mole no tiene prisa», de su mamá a Granma), ni «hijo/hija», ni los textos que explican las dos palabras, ni los glosarios ni la Biblia.
  - Con «mija», 13 frases dirigidas a la persona pasan a femenino («No estás sola», «¡Bienvenida!», «Estoy muy cansada»…). La lista está en `EN_FEMENINO`; si se escribe contenido nuevo con un adjetivo dirigido a la persona, hay que sumarlo ahí.
  - A quien ya tenía la app se le pregunta una vez, en una tarjeta del inicio. Se cambia en Perfil.
- **Actualización** (`js/actualizar.js`, `sw.js`): antes la versión nueva entraba a media sesión; ahora, si ya había una versión funcionando, la nueva **espera**. Aparece el aviso «Hay una versión nueva» con el botón **Actualizar**: al tocarlo entra y la app se recarga sola. Si no se toca, entra la próxima vez que se abre la app. Se busca versión nueva al volver a la app y cada 30 minutos; también hay «Buscar actualización» en Perfil, que muestra la versión instalada. Funciona igual con la app en la pantalla de inicio.
- **La app en tu teléfono** (`js/permisos.js`, en Perfil): un renglón con su botón para la versión, instalar en la pantalla de inicio, avisos, micrófono y proteger las descargas. Cada botón hace aparecer la autorización del propio teléfono; la app nunca pide nada sola al abrir. Si algo quedó bloqueado, no se insiste: se explica cómo activarlo en los ajustes. El inicio invita con «Deja lista tu app» mientras falte instalarla o decidir sobre los avisos.
  - **Límite real de los avisos:** la app no tiene servidor, así que hoy solo puede avisar del cronómetro de las recetas mientras está abierta o en segundo plano. Los recordatorios diarios («no pierdas tu racha») necesitarían un servidor de avisos; en iPhone, además, los avisos solo existen con la app instalada en la pantalla de inicio (iOS 16.4 o más reciente).
- **Pruebas:** `npm test` (36) y `node scripts/qa-app.mjs`, que publica versiones nuevas contra un service worker real y comprueba el aviso, el botón y la recarga.

## Recordatorio diario con servidor propio (26 nov)

Pedido y aprobado por el dueño, sabiendo que la app deja de ser «sin servidor». Detalle técnico en `servidor/avisos/README.md`.

- **Qué hace:** en Perfil → «La app en tu teléfono» → **Recordatorio diario**, la persona elige una hora y Granma le manda un aviso al día para invitarla a practicar, aunque la app esté cerrada. Se cambia de hora o se quita con un botón.
- **Cómo:** función de Cloudflare Pages `functions/api/avisos/[[ruta]].js` (alta, baja, clave pública y envío), base D1 `granma-avisos` y un Worker «despertador» con cron cada 5 minutos. Código propio, sin librerías.
- **Privacidad por diseño:** el aviso viaja **sin contenido**. El servidor solo «toca el timbre»; el texto lo arma el teléfono (`sw.js`) con lo que la app dejó anotado localmente: idioma, «mijo/mija» y si hoy ya practicó. Por eso el servidor guarda únicamente la dirección de avisos del navegador y la hora en UTC. Ni nombre, ni idioma, ni avance, ni ubicación.
- **Se borra** al quitar el recordatorio, al «Borrar mi progreso», cuando el servicio de avisos dice que el teléfono ya no existe, o tras 7 días de fallos.
- **Seguridad:** solo se aceptan direcciones de los servicios de avisos de los navegadores (Google, Apple, Mozilla, Microsoft), solo desde `https://granmasazon.app`, y el envío solo lo puede pedir el despertador con su secreto. La clave privada se generó dentro de Cloudflare y no está en el repositorio ni la ha visto nadie.
- **Tono:** seis avisos que invitan («Ya está el café, mijo. ¿Platicamos cinco minutitos?»). Nada de «vas a perder tu racha». Si ese día ya practicó, el aviso la felicita.
- **Límites:** en iPhone solo funciona con la app en la pantalla de inicio (iOS 16.4 o más reciente). En el plan gratis caben unos 480 avisos por cada hora del día. El aviso sin contenido se probó contra un servicio simulado; **falta confirmarlo en un iPhone y un Android reales**.
- **Pruebas:** `test/avisos.test.mjs` (la función real contra SQLite y un servicio de avisos de mentiras que revisa la firma), el simulador de Cloudflare y `scripts/qa-app.mjs`.

### Avisos con días y «Te espero en clase» (27 nov)

- **Arreglo:** al tocar «Activar» con los avisos bloqueados, la hora elegida se regresaba a las 7 p. m. y el mensaje de error quedaba hasta abajo, fuera de la vista. Ahora lo elegido (hora y días) se conserva, el resultado sale junto al botón y, si los avisos están bloqueados, aparece un recuadro con los pasos del iPhone (Ajustes → Notificaciones → Granma Sazón → Permitir notificaciones) y el botón «Ya lo permití», sin un «Activar» que no puede funcionar.
- **Días:** cada aviso tiene sus días (L M M J V S D, más «Todos», «Entre semana» y «Fin de semana»). Al servidor van como máscara en UTC (a las 8 p. m. del lunes en México ya es martes en UTC).
- **Segundo aviso, «Te espero en clase»:** «Mija, te estoy esperando para tu siguiente clase de cocina e inglés: «La rosca y el monito»» (o «de cocina y español», según lo que aprende). El capítulo que sigue lo sabe el teléfono; al tocarlo abre la Historia. Sugerido: sábados a las 10 a. m.
- **Servidor:** la tabla guarda además `tipo` (practicar o clase) y `dias`. Un teléfono con dos avisos a la misma hora recibe un solo toque y el teléfono decide el texto (si coinciden, gana la clase). La app vieja, que no manda tipo ni días, sigue funcionando (todos los días). Base migrada en Cloudflare.

## Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov)

- **Bienvenida:** después de elegir idioma, la pantalla «Antes de empezar» resume en 4 renglones qué pasa con los datos, deja leer el aviso de privacidad y los términos completos (`js/legal.js`, en los dos idiomas) y pide marcar «Leí y acepto» para continuar. Se anota en el teléfono la versión aceptada y la fecha (`perfil.legal`, `perfil.legalFecha`). Pide que los menores lo lean con un adulto.
- **Quien ya jugaba** ve una sola vez «Actualizamos el aviso de privacidad» y no puede seguir sin aceptarlo; su avance no se toca. Si el aviso cambia (`VERSION_LEGAL`), se vuelve a pedir. Los textos se pueden leer siempre en `#/privacidad` y `#/terminos` (enlazados en Perfil).
- **Avisos desde el principio:** antes de la bienvenida, «¿Quieres que Granma te avise?» ofrece los dos avisos **sin marcar**; el permiso del teléfono se pide solo si la persona marca alguno y toca «Activar los que marqué». «Ahora no» sigue sin pedir nada.
- **Responsable (LFPDPPP):** Nexer Alan Reveles Coronado, privacidad@granmasazon.app (reenvía al correo del dueño con el enrutamiento de correo de Cloudflare) y su domicilio en Guadalajara, en `RESPONSABLE` de `js/legal.js`. Antes decía «(pendiente)». Se llenaron en `RESPONSABLE` de `js/legal.js`.
- **No es asesoría legal:** el texto describe con exactitud lo que la app hace, pero conviene que un abogado lo revise antes de publicar en tiendas o de cobrar.

## Entrar con Google para guardar el avance (27 nov)

Pedido y aprobado por el dueño («si quiero darle con Google me late»). Es **opcional**: sin entrar, todo sigue igual y el avance vive en el teléfono.

- **Qué hace:** en Perfil → «☁️ Tu cuenta» → **Entrar con Google**. El avance se guarda en la cuenta para no perderlo al cambiar de teléfono y para seguir en otro. Se guarda solo (a los 5 s de un cambio) y al abrir la app se trae lo más nuevo. Hay «Guardar ahora», «Salir de la cuenta en este teléfono» y «Borrar mi cuenta y mi avance guardado».
- **Cómo entra:** el flujo estándar de Google (OpenID Connect): la app manda a la persona a la página de Google y Google la regresa a `/cuenta.html` con un token. No se carga ningún programa de Google en la app. Se pide **solo el permiso `openid`**: Google no nos da ni el correo ni el nombre. Como no se piden datos sensibles, Google no exige revisión especial de la app (consentimiento avanzado).
- **Servidor:** `functions/api/cuenta/[[ruta]].js` en la misma base D1 (`servidor/cuentas.sql`: tablas `cuentas` y `sesiones`). Revisa la firma del token con las llaves públicas de Google (RS256), que sea para esta app (`aud`), de Google (`iss`), vigente y con el mismo número de un solo uso (`nonce`). Guarda una **huella** (SHA-256) del identificador de Google, nunca el identificador; la sesión es una cookie `HttpOnly; Secure; SameSite=Lax` de 90 días y en la base solo queda su huella. Todo lo que escribe exige que venga de `https://granmasazon.app`.
- **Lo que viaja:** el avance, sin el nombre de la constancia, sin los avisos y sin la cuenta. Tope de 256 KB.
- **Dos avances:** si al entrar hay avance en la cuenta y en el teléfono, Granma pregunta «¿Cuál quieres usar?» y muestra los dos (XP y capítulos); nunca se borra sin preguntar. Si el teléfono estaba vacío, se toma el de la cuenta.
- **Encendido:** el botón aparece solo cuando el proyecto de Pages tiene la variable `GOOGLE_CLIENT_ID` (el Client ID es público). Mientras esté vacía, la tarjeta no se ve.
- **Aviso de privacidad:** nueva sección «Tu cuenta de Google (solo si entras)», Google en «Con quién se comparten» y borrar la cuenta en los derechos ARCO.
- **Pruebas:** `test/cuentas.test.mjs` (la función real contra SQLite y un «Google» de mentiras con su propia llave: tokens con otra firma, otra app, otro emisor, vencidos, sin nonce, algoritmo «none»…; sesión, avance, salir y borrar) y `scripts/qa-cuenta.mjs` (navegador: tarjeta, viaje a Google, vuelta, escoger avance, cancelar).

## Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)

- **Falla (reportada por el dueño en Android):** en Hablar, al tocar el micrófono, pausarlo y volver a tocarlo, se quedaba en «Preparando el oído…» y ya no escuchaba. Causa: el audio del teléfono se pedía después de esperar al modelo y al micrófono; en Android solo despierta si se pide en el mismo toque, así que a veces no despertaba nunca. Además, cada toque mientras «preparaba» abría otro micrófono encima (la prueba llegó a contar 7 abiertos).
- **Arreglo** (`js/oido-propio.js`, `js/ejercicios.js`): el toque abre el audio al instante (`audioDelToque`); ningún paso espera para siempre (micrófono 10 s, audio 1.5 s, grabadora 1.5 s y un reloj de respaldo); si el audio no despierta, dice «No se abrió el micrófono. Tócalo otra vez.»; un toque mientras prepara cancela, y nunca queda más de un micrófono abierto.
- **Prueba:** `scripts/qa-oido-propio.mjs` sección 4 imita a Android (el audio solo despierta dentro del toque): tocar, pausar y volver a tocar tres veces, y dos toques seguidos. Con el código anterior fallan las 11 revisiones; con el arreglo pasan.
- **Modo perezoso:** ahora dice la frase **palabra por palabra**, con **2 segundos** entre una y otra para que dé tiempo de repetirla, y un poco más lento (velocidad 0.27 en vez de 0.31: Granma 0.23, el Abuelo 0.21; el piso sigue en 0.2 porque más abajo las voces se entrecortan). Si se toca otra bocina o se cambia de pantalla, se calla. Las grabaciones reales (cuando existan) no se pueden partir por palabra: van completas, un poco más lentas (0.35).
- **Modo perezoso 1 segundo más rápido (pedido del dueño, dic 2026):** la pausa entre palabra y palabra bajó de 2 segundos a **1 segundo** (`PAUSA_LENTA` en `js/voz.js`). Es un solo valor, así que cambia en todos los lugares donde hay perezoso. La velocidad de cada palabra no cambió.

## Recetas por región, con su historia (fase 1, 27 nov)

Pedido del dueño: botones que guíen a recetas por región (Torreón, Sinaloa, Guadalajara, Monterrey, Puebla, Oaxaca, CDMX, Zacatecas, Durango) y por tema (aguas, pozoles, postres, barbacoas), cada receta con su historia, por qué se llama así, dónde nació y datos curiosos, en español e inglés.

- **Pantallas:** «🗺️ Recetas por región» en Inicio (un botón por región y tema, con cuántas recetas tiene o «Muy pronto»), `#/regiones`, `#/regiones/<id>` y, en cada ficha, «📜 Su historia». Grupos en `scripts/datos/regiones.json`.
- **Fase 1 (15 recetas nuevas):** Guadalajara (tejuino, torta ahogada, carne en su jugo, jericalla), aguas (horchata, horchata con fresa, jamaica, tamarindo, limón con chía), pozoles (blanco, verde) y postres (arroz con leche, capirotada, flan, cocada); más la historia de birria, pozole rojo, champurrado, chocolate, buñuelos y rosca. Fuente: `scripts/datos/recetas-regiones.json` y `recetas-historias.json`.
- **«Su historia» en voz (pedido del dueño, dic 2026):** botón «🔊 Escuchar» dentro de la tarjeta (`js/vistas/receta.js`: `textoHistoria` y `enFrases`). Lee con la voz de Granma, en el idioma en que se ve la receta, los títulos con su texto, la leyenda anunciada siempre como «Leyenda: no está comprobada» y los datos curiosos; no lee la traducción gris ni las «Palabras para aprender». Va frase por frase (ninguna pasa de 240 letras) porque la app espera hasta 25 s por lectura. El mismo botón dice «⏹ Detener», y se calla al cambiar de idioma, al salir de la receta o al ocultar la pestaña. Solo aparece si el teléfono tiene voz. Pruebas: `test/receta-historia-voz.test.mjs` y `scripts/qa-cocina.mjs` (390 y 1280 px, con voz simulada).
- **Leyendas (decisión del dueño, nov 2026):** lo comprobado va en `origen` como hecho; lo que no, solo en `leyenda`, que empieza con «Se cuenta que…» y la app muestra con la etiqueta «Leyenda: no está comprobada», sin años ni nombres de personas. Esto reemplaza la regla anterior de no contar leyendas (la de los chiles en nogada): ahora se pueden contar si van marcadas. Nada delicado para niños.
- **Tejuino:** lleva todos sus cuidados en la nota y en los pasos (higiene y agua purificada, 24 h de fermentación y máximo 48, revisar y tirar si huele mal o tiene moho, refrigerador máximo 3 días, sal en pizca, y que puede formar un poquito de alcohol: no es para bebés, niños pequeños, embarazadas ni quien no deba tomar alcohol).
- **Verificación:** cada dato se buscó en fuentes (las URL quedaron en los reportes de esta tanda); varias son de divulgación, así que conviene que una persona revise los datos de más peso antes de presumirlos. El cronómetro ahora muestra horas (24:00:00).
- **Pruebas:** `test/contenido.test.mjs` (regiones, historias y cuidados del tejuino) y `scripts/qa-regiones.mjs` (navegador a 390 y 1280 px).
- **Fase 2 (27 nov, 30 recetas más):** Torreón (discada, gorditas laguneras, rollos de membrillo), Monterrey (cabrito al horno, machacado con huevo, frijoles charros, glorias de Linares), Sinaloa (chilorio, aguachile con camarón cocido, pescado zarandeado), Zacatecas (asado de boda, tacos envenenados, gorditas de horno), Durango (caldillo duranguense, ate de membrillo, patoles), Puebla (cemitas, chalupas poblanas, tortitas de Santa Clara), Oaxaca (tlayudas, mole negro, tejate, memelas), CDMX (tacos al pastor, chilaquiles rojos, esquites, churros con chocolate) y barbacoas (borrego estilo Hidalgo con consomé, res y chivo). Además, historia de mole, chiles en nogada, enchiladas, tamales, ponche y chiles rellenos. Ninguna región queda en «Muy pronto».
- **El dueño confirmó (27 nov): «sí quiero que cuenten leyendas e historias, de eso se trata».** Las leyendas van siempre que exista una que la gente cuente de verdad (el mole de las monjas, el banquete de los chiles en nogada, las glorias que «saben a gloria»…), marcadas y sin nombres ni años. Las que un ayudante escribió con un molde, sin que nadie las cuente (enchiladas, tamales, ponche, chiles rellenos, pastor, esquites y barbacoas), se quitaron: una leyenda inventada engaña aunque diga «Se cuenta que».
- **Seguridad:** el aguachile va con camarón cocido (el limón no cuece de verdad el camarón crudo) y aviso de alergia a mariscos; el cabrito y las barbacoas piden un adulto y cocción completa.

### Revisión de riesgos de las historias (27 nov)

Pedido del dueño: que las leyendas y datos no nos metan en problemas (propiedad intelectual, normas). Se revisaron las 57 historias con un script (`nombres propios, marcas, salud, denominaciones de origen, rankings, religión, fechas`):
- **Sin nombres de personas ni negocios** en ninguna historia: solo lugares, fiestas e instituciones públicas.
- **Se quitaron:** el «récord Guinness» del caldillo (marca registrada y dato sin comprobar) y el «entre los mejores del mundo según una guía internacional» del chilorio (ranking de una empresa, no verificable). Se cambiaron por datos comprobables (el chile pasado; el vinagre que ayudaba a conservar la carne).
- **Sin promesas de salud.** El tejuino cita lo que reportan investigadores de Jalisco, sin decir que «cura» o «es saludable».
- **Leyendas y propiedad intelectual:** las leyendas populares son de la tradición (nadie es dueño de ellas); lo que sí tiene derechos es la forma en que alguien las escribe. Por eso cada texto se redactó con palabras propias y sin copiar recetas ni párrafos de otros sitios. Un script no puede comparar contra toda la web: si un día aparece un parecido, se reescribe.
- **Ingredientes con nombre de lugar** (queso cotija, chile poblano): se usan para describir el ingrediente, como en cualquier receta; no se presentan como producto certificado.

## Cuentos de Granma (27 nov)

Pedido del dueño: además de las leyendas reales, historias inventadas «lo más parecidas posible», sin problemas de propiedad intelectual ni de normas.
- Cada una de las 58 recetas trae un **«Cuento de Granma»**: un recuerdo inventado de su familia (tías, primos, el Abuelo, los vecinos), inspirado en la receta y su región. La app lo muestra en un recuadro aparte con la etiqueta «📖 Cuento de Granma: lo inventó para ti», para que nadie lo confunda con la historia comprobada ni con una leyenda.
- 100 % original: sin personas, negocios ni marcas reales, sin fechas, sin copiar cuentos ni personajes de nadie. Apto para familias (en el del tejuino, los niños piden agua de limón).
- Fuente: `scripts/datos/recetas-cuentos.json`. Lo vigilan el validador de la skill (campo `cuento`), `test/contenido.test.mjs` (uno por receta, sin años ni marcas, títulos sin repetir) y `scripts/qa-regiones.mjs`.

### Nada que suene feo (27 nov)

Pedido del dueño: «no metas nada de tacos envenenados ni nada que se escuche así, porque nos puede meter en problemas».
- Se quitaron por completo los **tacos envenenados** (receta, historia, cuento, botón de Zacatecas y su página web).
- Se quitaron las leyendas con guerra o soldados: la de las **chalupas** (una batalla) y la del **asado de boda** (un general de la Revolución).
- **Torta ahogada:** el nombre es real y se queda, pero ya no se traduce como «drowned» ni se explica «como si se ahogara»: «le dicen ahogada porque va bien bañada en salsa». El cuento se llama «La torta bañada de cariño».
- Regla fija en la skill y una prueba que revisa nombres, historias y cuentos: nada de veneno, muerte, sangre, guerra, batallas, soldados, borrachos, diablos, ahogarse ni drogas.

## Lotería con Granma, fase A: para jugar solo (28 nov)

Pedido del dueño: una lotería que cuente su historia, donde Granma cante las cartas en inglés o en español, con tiempo retador pero ganable que se acorte al avanzar, y después jugar con familia y amigos.
- **Cartas propias:** 42 cartas de la app (dibujo de emoji del teléfono + palabra en español e inglés) con versos inventados por Granma. No se usan las imágenes ni los versos de ninguna baraja comercial (esas tienen dueño y marca). Una prueba vigila que no se cuelen versos conocidos. Fuente: `scripts/datos/loteria.json`.
- **Cómo se juega** (`#/loteria`, botón en Inicio): Granma canta cada carta en el idioma que escojas; la buscas en tu tabla y la tocas; solo se marca si ya salió; con la tabla llena se prende «¡Lotería!». La portada cuenta de dónde viene la lotería.
- **Tiempo que se ajusta** (`js/loteria.js`): 5 niveles, de 3×3 con una carta cada 4 s (~72 s) a 4×4 con una cada 2.3 s (~64 s). Si ganas, subes; si pierdes dos seguidas, bajas uno. En los niveles altos la carta ya no se ve escrita: hay que oírla (si la voz está apagada, siempre se ve escrita).
- **Misma semilla, misma partida:** con la misma semilla salen la misma tabla y el mismo orden; es la base de la fase C (jugar en familia).
- **Pruebas:** `test/contenido.test.mjs` (cartas, semilla, tiempos de 55 a 90 s, subir y bajar) y `scripts/qa-loteria.mjs` (partida completa con el reloj adelantado, a 390 y 1280 px).
- **Siguen:** fase C (jugar con familia y amigos con código; el dueño aprobó guardar un apodo y el resultado por 24 horas) y fase B (tu personaje con ropa tradicional que se gana).

## Lotería en familia y amigos, fase C (28 nov)

Aprobado por el dueño: guardar en el servidor solo un apodo y el resultado de la partida, por 24 horas.
- **Cómo:** en la Lotería, «👨‍👩‍👧 Jugar con familia y amigos» → escribes un apodo → «Crear partida» da un código de 5 letras (sin 0/O ni 1/I/L) y un botón para invitar por WhatsApp con el enlace `granmasazon.app/#/loteria/CÓDIGO`. Quien abre el enlace ve el código ya escrito, pone su apodo y entra. Quien creó la partida toca «¡Empezar!» y, 5 segundos después, a todos les empieza a la misma hora (máximo 12 jugadores).
- **Justo:** todos oyen las mismas cartas en el mismo orden; cada quien tiene su propia tabla, hecha solo con cartas que sí se cantan. El servidor revisa que un «¡Lotería!» sea de verdad (que las cartas de esa tabla ya hayan salido) y solo hay un ganador. Los demás ven «¡Lotería de <apodo>!». En familia no cambia el nivel propio: se ganan 20 XP o 5 por jugar.
- **Servidor:** `functions/api/loteria/[[ruta]].js` con las tablas de `servidor/loteria.sql` en la misma base D1 (ya creadas). Apodos de 1 a 16 letras, sin palabras feas. Se guarda solo el apodo, cuántas lleva cada quien y quién ganó; los tokens solo como huella; todo se borra a las 24 horas.
- **Privacidad:** nueva sección «Lotería en familia» en el aviso (versión 2026-11-28: quien ya jugaba lo vuelve a aceptar una vez) y en `docs/DERECHOS-Y-LICENCIAS.md`. La regla del servidor en `CLAUDE.md` ahora dice «solo tres cosas».
- **Pruebas:** `test/loteria.test.mjs` (crear, unirse, solo quien la creó empieza, trampa rechazada, un solo ganador, se borra a las 24 h, solo apodos) y `scripts/qa-loteria-familia.mjs` (dos teléfonos en navegador con el servidor de verdad).

## Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov)

- **Qué cambia:** las cartas del juego ya no son solo un emoji: tienen marco de papel picado y flores en las esquinas (rojo oscuro y ocre), el **número arriba**, la figura al centro y el **nombre abajo** (en español o inglés). Todo en CSS propio, sin imágenes ni librerías (`.carta` en `css/app.css`, `carta()` en `js/vistas/loteria.js`).
- **La carta que Granma canta** se ve grande, al lado de su palabra y su verso, y entra una vez (sube 10 px y aparece, 240 ms, ease-out; solo `transform` y `opacity`; nada con «reducir movimiento»). Las casillas se hunden un poquito al tocarlas (scale .97, 140 ms).
- **En los niveles altos** la carta cantada va boca abajo: sin nombre y con «?» en lugar del número, para que no se pueda adivinar sin escuchar.
- **Listas para las ilustraciones:** si existe `assets/loteria/<id>.webp`, el build lo detecta (`img` en `data/loteria.json`), lo mete al núcleo de la app y la carta lo usa de fondo, con el número y el nombre en las franjas lisas de arriba y de abajo (justo como pide `docs/loteria-prompts.md`). Sin imagen, se queda el dibujo de CSS. Falta traer las 54 de Figma: esta sesión no puede bajarlas de figma.com porque el dueño no aprobó abrir la red.
- **Pruebas:** `test/contenido.test.mjs` (carta oculta sin número, uso de `img`, movimiento permitido).

## Lotería con 54 cartas e ilustraciones (28 nov)

Pedido del dueño: ilustraciones para las cartas de la Lotería, más cartas, nombres en los dos idiomas y que la app siga rápida.
- **54 cartas** (antes 42): se suman molcajete, comal, olla, piñata, papel picado, rebozo, sombrero, canasta, jarrito, trompo, balero y tortillero, cada una con su verso propio en español e inglés y nombres cortos, sin paréntesis. Los tiempos de los niveles no cambian: la partida usa siempre la misma cantidad de cartas (tabla + relleno), así que siguen entre 55 y 90 s.
- **53 ilustraciones** (`assets/loteria/<id>.webp`, 400×600, unos 50–68 KB cada una). Generadas con IA en Figma con descripciones propias (`docs/loteria-prompts.md`), sin texto, sin personajes ni marcas ajenas. En la portada de la Lotería dice «Ilustraciones generadas con IA». **Solo el corazón se queda dibujado con CSS (emoji)**: su ilustración traía una llama que se lee como símbolo religioso (la sandía se sumó después, 28 nov). Se puede sumar otro corazón después poniendo `assets/loteria/sandia.webp` y `corazon.webp`.
- **Nombres en los dos idiomas:** toda carta (ilustrada o dibujada con CSS) tiene la misma proporción 2:3 y lleva el nombre en español arriba y en inglés abajo, en una placa crema, con letra que se ajusta al largo (dos renglones si es largo). Ya no lleva número. La casilla del tablero no lleva nombre (no regala la palabra) y la carta boca abajo solo lleva «?».
- **Velocidad:** las ilustraciones **ya no van en el núcleo** de la app (con ellas pesaba 3565 KB; ahora **869 KB**). Se guardan en su propio caché (`granma-loteria-<versión de las imágenes>`) la primera vez que se ven y al abrir la Lotería (sin gastar si el teléfono tiene «ahorrar datos»). Sin internet y sin haberlas guardado, la carta se redibuja con CSS y su emoji: nunca queda rota.
- **Pendiente de confirmar por el dueño:** «luna» y «sol» tienen rostro (motivo popular mexicano, pero también cartas clásicas de la lotería tradicional); se dejan hasta que el dueño decida.
- **Pruebas:** `test/contenido.test.mjs` (54 cartas, versos que dicen la palabra, núcleo sin ilustraciones, respaldo, carta boca abajo, nombres ES/EN) y `scripts/qa-loteria-cache.mjs` (service worker real: no se baja nada al instalar, se guardan al abrir la Lotería, sin internet salen del caché, sin caché se dibujan con CSS).

## Sección «Lotería» en la barra de abajo y portada más directa (28 nov)

Pedido del dueño: una sección propia, al lado de Cotorreo, para entrar a jugar la lotería y unirse a una partida con un código o un enlace, mientras Granma canta las cartas y cada quien le pone su frijol a cada una hasta ganar.
- **Barra de abajo:** ahora son 8 secciones: Inicio, Historia, Recetas, Abuelo, Cotorreo, **Lotería**, Hablar y Biblia. Medidas a 360, 390 y 1280 px: ninguna se corta, nada desborda y todas miden ≥ 44 px. Se marca como activa en `#/loteria` y en el enlace con código.
- **Portada de la lotería:** los botones para jugar quedan arriba («¡A jugar sola o solo!» y «Jugar en familia: crear partida o entrar con código»); el idioma y el nivel van debajo; y la historia de la lotería está en un apartado que se abre al tocarlo (antes ocupaba casi toda la pantalla y los botones quedaban muy abajo).
- **Unirse:** con el código de 5 letras o con el enlace `granmasazon.app/#/loteria/CÓDIGO` (abre con el código escrito). El frijol (en la casilla) y todo lo demás ya funcionaban.
- **Pruebas:** `scripts/qa-loteria.mjs` revisa la pestaña, su posición y que la historia esté en el apartado.
- **Sandía (28 nov):** el dueño mandó su ilustración (generada en Figma con el mismo prompt) y se sumó: ya son **53 de 54 con ilustración**; solo el corazón sigue dibujado con CSS hasta que haya uno sin llama.

## Mi personaje (Fase B)
- Nueva vista `#/personaje` (botón en el perfil): una persona joven (mujer u hombre) dibujada por código en `js/mipersonaje.js` (SVG propio, sin personajes ni marcas ajenas). Se elige cuerpo, 6 tonos de piel y 5 peinados.
- La ropa tradicional (8 prendas de diseño propio) se **gana jugando**: blusa (de inicio), delantal (una receta), rebozo (100 XP), sombrero y camisa de manta (1 lotería), vestido de cintas (3 loterías), sarape con paliacate (3 días de racha), traje de fiesta (500 XP) y traje de campeón (10 loterías). Lo ganado se queda para siempre (`mipj.tengo`).
- Se guarda en `localStorage` (`mipj`) y viaja con el avance de la cuenta; son solo elecciones de dibujo, no datos personales: sin cambios en el aviso de privacidad.
- Sin movimiento propio (sin animaciones). Pruebas: `test/mipersonaje.test.mjs` y `scripts/qa-personaje.mjs` (390 y 1280 px).

## Mi personaje: disfraces y pantalla pulida
- 10 trajes nuevos (18 en total), todos con dibujo propio: **charro**, **mariachi** y **china poblana** (ropa tradicional), y los disfraces **Caperucita Roja**, **Hansel y Gretel**, **pirata de cuento**, **luchador de máscara** (máscara inventada), **Don Quijote**, **Alicia** y **Pinocho**. Se ganan con loterías, recetas, cotorreos, consejos, capítulos, racha y XP.
- Los de cuento son personajes de dominio público (autores muertos hace más de 100 años, la regla de México) y lo dicen en pantalla. La Catrina no entra hasta que el dueño lo decida.
- Pantalla rehecha con las skills `animate` y `emil-design-eng`: el personaje se queda a la vista mientras se elige (pegado arriba en el teléfono, a un lado en pantalla grande), cada traje tiene su miniatura con la piel y el peinado elegidos, y lo bloqueado dice cuánto llevas («2 / 5»).
- Movimiento (solo `transform` y `opacity`, ≤ 300 ms, ease-out fuerte, una vez, nada con «reducir movimiento»): la opción responde al dedo (160 ms), el dibujo nuevo se acomoda al cambiar (200 ms) y la prenda recién ganada entra una vez (300 ms, escalonada 50 ms).
- Arreglo: el estilo del personaje pisaba `.opciones` de los ejercicios; ahora usa `.pj-ops`.

## Mi personaje, vivo
- El personaje ya no es un dibujo quieto: **respira**, **parpadea** cada 3 a 7 segundos y hace **su gesto** al ponerse un traje y luego de vez en cuando (cada 6 a 11 segundos).
- **El mariachi toca la guitarra** (dibujo propio): una mano en el brazo de la guitarra, la otra rasguea, cabecea al ritmo, se mece y le salen notas.
- Gestos por traje: saludar con la mano (blusa, delantal, cintas, sarape, china poblana, fiesta, pirata), quitarse el sombrero (charro y sombrero de palma), brazos arriba con brinco (luchador y campeón de lotería), ofrecer la galleta (Hansel y Gretel), alzar el brazo (Don Quijote), reverencia (rebozo, Caperucita, Alicia) y brincos (Pinocho). Los trajes de baile se mecen, las capas ondean y la canasta se columpia.
- Cómo está hecho: `js/mipersonaje.js` dibuja con partes con nombre (`data-g`: todo, atras, brazo-i, brazo-d, mano, cabeza, ojos, tocado, nota) que giran sobre su propio punto; el movimiento vive en `assets/animaciones/animaciones.css` y lo programa `assets/animaciones/mipersonaje.js` (reúsa la respiración y el parpadeo de Granma y el Abuelo).
- Reglas: solo `transform` y `opacity`, sin librerías; las miniaturas no se mueven; con «reducir movimiento» todo queda quieto y completo (y sin notas); con la pestaña oculta se pausa. Gestos de hasta 1,3 s (es actuación del personaje, no un botón).
- Pruebas: `test/mipersonaje.test.mjs` (7) y `scripts/qa-personaje.mjs` (con movimiento, con «reducir movimiento» y pestaña oculta).

## Mi personaje, redibujado con volumen (entrega 1 de 3: banda, bailes y música vienen después)
- El dueño pidió que los personajes se vieran mucho mejor y eligió **ilustración con volumen** (el 3D de Blender es un video fijo: no cambia con la piel, el peinado ni la ropa).
- Dibujo nuevo: mejores proporciones, brazos con **hombro y codo**, piernas con **cadera y rodilla**, manos con pulgar, zapatos, faldas con pliegues que pueden volar (grupo `falda`), sombras y brillos (la luz viene de la izquierda) y sombra en el piso. Sin degradados con id ni librerías.
- Los 18 trajes se rehicieron sobre ese cuerpo. El mariachi sostiene la guitarra de verdad: una mano en el diapasón y la otra rasguea sobre la boca.
- Gestos con articulaciones: saludar doblando el codo, llevar la mano al ala del sombrero y levantarlo, reverencia doblando las rodillas, brazos arriba.
- Partes con nombre (`data-g`): todo, atras, cadera-i/d, rodilla-i/d, falda, hombro-i/d, codo-i/d, mano, cabeza, ojos, tocado, nota.

## Fiesta con mariachi (entrega 2 de 3: banda, bailes y música propia)
- Nueva vista `#/fiesta` (botón en «Mi personaje» y en el perfil): una banda de cuatro músicos con traje de mariachi (**violín, trompeta, guitarra y bandolón**, dibujos propios) y tu personaje bailando al centro, bajo papel picado.
- **Bailes** (populares de México, elegidos por el dueño): jarabe tapatío, polka norteña, vals y zapateado jarocho. Movimiento con las articulaciones: zapateo doblando rodillas, manos en la cintura, la falda que vuela y el marco de brazos del vals. No hay danzas ceremoniales de pueblos indígenas.
- **Música propia de Granma** (`js/musica.js`): cuatro melodías originales, una por baile, que el teléfono toca con sonido generado (Web Audio): melodía, bajo y acordes. Sin grabaciones ni archivos de audio. El paso del baile va al tiempo de la tonada (`--t`).
- Cada músico se dibuja con `svgPersonaje(..., { instrumento })`; las manos llegan solas al instrumento (`alcanza`, cinemática de dos tramos).
- Se puede poner «Sin música», pausar, y al salir de la pantalla o de la app la música se calla. Con «reducir movimiento» la música suena pero nadie se mueve, y se explica.
- Falta (entrega 3): las melodías antiguas de dominio público (Jarabe Tapatío, Sobre las Olas, La Golondrina), solo después de confirmar las fechas de sus autores y de tener la partitura comprobada.
- Pruebas: `test/fiesta.test.mjs` (3) y `scripts/qa-fiesta.mjs` (390 y 1280 px, con «reducir movimiento»).

## Revisión de «Mi personaje» y «Fiesta con mariachi» (dic 2026)
Ocho ayudantes revisaron lo publicado (código, movimiento, dibujo con capturas y música) y un segundo ayudante intentó refutar cada hallazgo: 17 confirmados, 8 descartados. Arreglos:
- **Baile:** con traje de mariachi el personaje no bailaba (una regla del instrumento le ganaba al baile); ahora baila sin soltar la guitarra. Las manos en la cintura quedaban en el pecho (codo de 108° a 74°). Con falda, las manos quedaban en el aire: ahora la falda se abre como abanico y la mano del lado que sube dobla el codo y la lleva (jarabe, polka y zapateado).
- **Dibujo:** en las pieles más oscuras la boca, las cejas, la nariz y el rubor llevan otro tono para que la cara se lea igual; el pelo suelto ya no deja esquinas cuadradas; al luchador ya no le asoman las orejas; la trompeta lleva una sola mano sobre los pistones.
- **Música:** sonaba muy baja (volumen general de 0.9 a 2, con un limitador único de seguridad); el bajo era un triángulo grave que una bocina de teléfono casi no reproduce (ahora diente de sierra); en la polka, una nota chocaba con el acorde de Fa; en iPhone, tras una llamada, el audio no se reanudaba; tras un atasco ya no se tocan de golpe las notas vencidas.
- **Pantalla:** el baile elegido se guarda; si el teléfono no puede sonar se dice (antes anunciaba música en silencio); el botón de música tiene nombre fijo; cada grupo de opciones tiene nombre para lectores de pantalla; el aviso de ropa nueva se escribe después de pintar.
- **Solidez:** el parpadeo dejaba temporizadores vivos al cambiar rápido de ropa o salir de la pantalla; un estado guardado dañado ya no rompe la vista.
- Descartados tras comprobar: el costo de repintar, el salto al pausar, la falta de sesquiáltera y el tempo de la polka, entre otros.

## Melodías antiguas de dominio público: pendiente
Se investigaron Jarabe Tapatío, Sobre las Olas y La Golondrina con seis ayudantes. Los autores coinciden en varias fuentes (Rosas †1894, Serradell †1910, González Rubio †1874, este último con autoría discutida), pero la red de la sesión bloqueó todos los sitios de partituras, así que no se consiguió ninguna notación citada y **no se agregó ninguna**: no se escriben notas de memoria. Para retomarlo hay que permitir `thesession.org`, `abcnotation.com`, `en.wikipedia.org` e `imslp.org` en el entorno, o que el dueño autorice leer un repositorio público de partituras.

## Melodías antiguas en la fiesta (entrega 3)
- Con el permiso del dueño se leyeron repositorios públicos de GitHub (solo lectura) para conseguir transcripciones. Entran **Sobre las Olas** (Rosas, †1894) y **La Golondrina** (Serradell, †1910); el **Jarabe Tapatío** no, por falta de una fuente fiable.
- En la fiesta hay un selector «¿Qué música?»: la de Granma (según el baile) o una de las dos antiguas, con su crédito y la nota de que son de dominio público. Se guarda la elección.
- Detalle y límites en `docs/DERECHOS-Y-LICENCIAS.md`.

## Gestor de audio único (`js/audio.js`)
- Antes había dos contextos de audio (`sound.js` y `musica.js`) sin volúmenes por canal. Ahora hay **uno solo**, con canales de música y efectos → general → limitador, volúmenes guardados en `ajustes.volumen`, desbloqueo tras un toque, fundidos de entrada y salida, pausa y reanudación, y un diagnóstico para probar que no quedan fugas.
- El perfil tiene controles de volumen (Música y Efectos) y lista los créditos de la música con su estatus de dominio público.
- Al ganar una Lotería suena *Sobre las Olas* con fundido de entrada, y se apaga sola a los 10 s o al salir de la pantalla (solo si «Sonido» está encendido).
- Pruebas: `test/audio.test.mjs` (5, con un `AudioContext` falso) y la sección «Volúmenes y créditos» de `scripts/qa-fiesta.mjs`.

## Jarabe Tapatío y motor por secciones
- `armar` (en `js/musica.js`) ahora trabaja por **secciones**, cada una con su compás (6/8, 3/4, 2/4, 4/4…), su unidad y su tempo. `unidadesPorCompas` calcula cuántas unidades caben en un compás y **falla antes de sonar** si un compás de melodía o de bajo suma de más o de menos, si falta un acorde, si el acorde no existe o si un golpe cae fuera del compás. Se declaró el compás de las seis tonadas que ya había; el validador encontró que ninguna lo traía.
- Las secciones deben empezar justo donde acaba la anterior y la vuelta cierra donde empieza (prueba en `test/fiesta.test.mjs`).
- Nueva melodía a escoger: **Jarabe Tapatío** (tramo A, 16 compases de 6/8). Detalle de fuentes y límites en `docs/DERECHOS-Y-LICENCIAS.md`.

## Segundo lugar de la fiesta: la plaza del pueblo, de noche
- En la fiesta hay un selector «¿Dónde es la fiesta?». El **salón** ya viene; **la plaza de noche** se gana con **3 loterías ganadas** (lo ganado se queda). Mientras está bloqueada dice cómo se gana y cuánto llevas.
- Dibujo propio por código (`js/escenarios.js`): cielo con estrellas y luna, torres y casas a contraluz, kiosko, faroles, guirnaldas de foquitos y empedrado. Sin fotos ni imágenes de fuera.
- Diseñado con las skills `animate` y `emil-design-eng`: al cambiar de lugar el fondo aparece en 200 ms (solo opacity); los foquitos parpadean **solo mientras suena la música**, al tiempo de la tonada y por tercios (solo opacity); con «reducir movimiento» no parpadean. El lugar recién ganado se anuncia una sola vez (aviso para lectores de pantalla y confeti).
- El guardado ya no pisa: baile, música, lugar y lugares ganados viven juntos en `fiesta`.

## El corazón, el guitarrón y decisiones del dueño (dic 2026)
- **Lotería: las 54 cartas ya están ilustradas.** El dueño mandó la imagen del corazón (con llama y flores) y decidió usarla; antes se había retirado por recomendación, por parecerse a un símbolo religioso. Recortada igual que las demás (400 × 600, WebP).
- **Guitarrón:** quinto instrumento de la banda (dibujo propio). Llega cuando se gana la **primera lotería** y se queda; antes de eso la fiesta dice cómo conseguirlo. Con cinco músicos la banda se acomoda para caber a 390 px.
- **Se quedan como están** por decisión del dueño: la luna y el sol con rostro en la lotería, y la plaza de noche (banda algo oscura y kiosko detrás del personaje).

## Lotería: qué hay que llenar (dic 2026)
- Jugando **sola o solo** se elige el patrón en la portada: **tabla llena**, **una línea** (fila, columna o diagonal), **las cuatro esquinas** o **el centro** (en la de 4×4, las cuatro casillas del centro). En el juego de siempre se acuerda esto antes de empezar; no hay una regla oficial única.
- Con tabla llena se sube y baja de nivel como antes y se gana todo el XP. Con los otros patrones **cuenta como victoria** (cuenta para los premios, como las prendas y el guitarrón) y da menos XP (70 %, 60 % y 50 %), pero **el nivel no cambia**.
- Las esquinas y el centro se resaltan con un aro (sin movimiento); en «línea» no, porque sirve cualquiera.
- **En familia siempre es tabla llena**: el servidor solo revisa esa y no se cambió (cambiarlo pide una columna nueva en la base de datos de Cloudflare, que no se pudo tocar desde aquí).
- Pruebas: `test/loteria.test.mjs` (patrones en 3×3 y 4×4) y la sección «Patrones» de `scripts/qa-loteria.mjs`.

## Catrina de fiesta (dic 2026)
- Traje nuevo que se gana al **terminar 5 recetas**: una dama de fiesta con un **sombrero rosa de ala ancha cubierto de rosas y flores de colores** (moradas, amarillas, rojas y naranjas, con hojas turquesa), **vestido rosa** con hombros caídos, mangas abullonadas, moño amarillo y falda grande bordada de flores, y aretes amarillos.
- **Pintura de fiesta en la cara**, delicada y bonita: **rosas pintadas con sus ramas** (ramas verdes con hojas y botones de colores que suben por los pómulos hasta las sienes y bajan por la mandíbula hasta unirse en la barbilla), **rosas** en las mejillas (grandes) y junto a los ojos (chicas), con hojitas turquesa y destellos; base clara que mezcla su tono de piel (se ve el de cada persona, nunca gris), ojos grandes y brillantes con pestañas, lunares y labios rosas. Los destellos de la cara y del sombrero **titilan despacio** (solo `opacity`, 2,2 y 2,8 s, solo con movimiento permitido, se pausan con la pestaña oculta). **Nada de terror** (el dueño lo pidió expresamente): sin dientes pintados, sin ojos negros hundidos; lo vigila una prueba.
- El dueño pasó una imagen de referencia («solo como base»): se usó únicamente como inspiración de estilo (flores enormes en el sombrero, vestido rosa bordado, pintura delicada). El dibujo es propio, hecho con código, y no la copia ni la calca.
- La tradición se inspira en el grabado de José Guadalupe Posada (murió en 1913, dominio público en México); **no** se copia el mural de Diego Rivera (1947), que sigue protegido. La ficha lo dice en pantalla sin hablar de calaveras.
- Parpadea y hace reverencia como los demás trajes.

## La feria al atardecer: tercer lugar de la fiesta (dic 2026)
- Se gana con **5 loterías ganadas** (el salón ya viene; la plaza, con 3). Mientras está bloqueada dice cuánto llevas («3 / 5»); al ganarla se avisa una sola vez, con confeti.
- Dibujo propio por código (`fondoFeria` en `js/escenarios.js`): cielo de atardecer, luna, cerros, una **rueda de la fortuna grande** detrás de tu personaje (aro doble, rayos, ocho cabinas de colores y focos), dos puestos con toldos de rayas (uno con cartitas de lotería, otro con globos), banderines, foquitos y piso de tierra. Sin fotos ni imágenes de fuera, y nada que dé miedo.
- Movimiento (skills `animate` y `emil-design-eng`; solo `transform` y `opacity`): **solo mientras suena la música** la rueda gira muy despacio (una vuelta cada 64 tiempos de la tonada, `linear` porque es movimiento constante) y **cada cabina gira lo mismo al revés** para mantenerse derecha (una prueba en navegador lo mide). Los foquitos reusan el parpadeo de la plaza. Con «reducir movimiento» nada se mueve; se pausa con la pestaña oculta.

## Trenzas rehechas (dic 2026)
- Las trenzas eran dos tubos lisos que arrancaban de golpe junto a la oreja. Ahora son trenzas de verdad: nacen bajo el pelo, salen sobre el hombro y bajan con **9 mechones cruzados** (alternan la inclinación) que se van afinando, con un brillo en cada uno, y terminan en un **moño rosa** con una puntita de pelo. El lado derecho es el espejo del izquierdo. Se ven igual con todos los trajes y pieles.

## Flequillo que tapa la frente (dic 2026)
- El pelo de arriba dejaba la frente descubierta. Ahora los peinados de **trenzas, suelto y chongo** llevan flequillo con raya al centro: dos mechones que se juntan, tapan la frente y bajan por las sienes hasta unirse con el nacimiento de las trenzas (o del pelo largo). El corto y el chino conservan su forma. Es solo dibujo (sin movimiento nuevo); el sombrero y las rosas de la Catrina siguen encima.

## El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026)
- Lo pidió el dueño. Es el primer lugar que **se gana cocinando** y no con loterías: llega al terminar **2 recetas** (`{ tipo: 'recetas', n: 2 }` en `ESCENARIOS`), se avisa una sola vez y lo ganado se queda. Así la fiesta también jala hacia la cocina (delantal con 1 receta, patio con 2, china poblana con 3, Catrina con 5).
- Dibujo propio por código (`fondoPatio` en `js/escenarios.js`), de mañana: cielo claro, barda amarilla con tejas y guardapolvo rojo, **un limonero** con limones y azahares, **el tendedero** con cinco prendas (la blusa bordada, un sarape, calcetines, un paliacate y el delantal de Granma), un gato dormido sobre la barda, la bugambilia, la ventana de la cocina con su jardinera, la repisa de los jarritos, piso de losetas claras con olambrillas azules y, al frente, las macetas y **el anafre con su comal** y tortillas.
- Pensado primero para el teléfono: ahí la banda y tu personaje tapan el fondo de y = 137 a y = 252, así que lo importante va arriba o al frente. El comal está al frente a la derecha (de y = 278 para abajo) para que se vea siempre y el humo tenga de dónde salir; la ropa del centro del tendedero es la más corta (calcetines y paliacate) y el lazo va alto, para no encimarse con los sombreros grandes (Catrina, charro). Nada del frente se encima con la banda ni con tu personaje, ni en teléfono ni en escritorio (lo mide `scripts/qa-fiesta.mjs`).
- Movimiento (skills `animate` y `emil-design-eng`; solo `transform` y `opacity`): **solo mientras suena la música** corre un airecito: cada prenda se mece ±3° colgada de su pinza (tres ritmos distintos para que no vayan parejas), la copa del limonero se mueve ±1,2° y tres volutas de humo suben del comal y se deshacen. El vaivén es `ease-in-out` alternado y arranca en el centro (retraso de media vuelta), así nada brinca al empezar; el humo sube parejo (`linear`). **El aire no lleva el compás:** sus tiempos son fijos (no dependen de `--t`), así cambiar de tonada o de baile con la fiesta andando no hace brincar nada. Sin música, con la pausa, con la pestaña oculta o con «reducir movimiento» todo queda quieto y a la vista (la ropa derecha, el humo dibujado).
- **Canción del patio** (`patio-granma` en `js/musica.js`): composición propia en 4/4, tranquila, con el arpa punteada; 8 compases, vuelta de 16 s, validada por `armar` y con el pico de mezcla dentro del rango. Es la primera tonada con `lugar`: llega junto con el patio, se ofrece en «¿Qué música?» solo cuando el patio ya se ganó (`tonadasAparte` y `musicaValida`, con su prueba) y se puede tocar en cualquier lugar. Su crédito sale solo en el perfil («Composición original de Granma Sazón»).
- Revisión independiente antes de unir (tres revisores: movimiento, lógica y vista en navegador): sin fallas graves; de sus cinco observaciones menores salieron el comal al frente, el orden de la ropa, los tiempos fijos del aire, la función con prueba para la música y umbrales menos frágiles en el QA.
- Límites, dichos claro: nadie ha oído la canción ni visto el patio en un teléfono real; se revisó con capturas y mediciones en navegador a 390 y 1280 px.

## Granma nueva: más llenita y más tierna (dic 2026)
- Lo pidió el dueño, y que reemplace a la anterior en toda la app. Se rehízo el dibujo: cuerpo ancho y redondo (antes era un trapecio delgado), brazos llenitos, cara más redonda con cachetes grandes, hoyuelos, patitas de gallo de tanto sonreír, papada suave, pestañas y cejas suaves. Conserva lo que la hace ella: chongo blanco con su dalia, lentes, aretes, rebozo rojo, vestido verde y delantal con flor.
- El dibujo vive ahora en un solo lugar, `js/granma.js` (funciones que devuelven SVG). De ahí salen los cinco estados de `assets/personajes/` (`npm run personajes`) y de ahí sale también la Granma que cocina: no hay dos Granmas distintas. Una prueba exige que los SVG guardados estén al día con ese módulo.
- No cambian los nombres de archivo, los estados, el lienzo (240 × 320) ni los grupos (`cuerpo`, `cabeza`, `cara`, `ojos`, `boca`, `aplauso`, `chispas`), así que todas las animaciones existentes (respirar, parpadear, hablar, aplaudir) siguen igual. El Abuelo no se tocó.
- No cambian la carta «la abuela» de la lotería (es una imagen del dueño) ni los iconos de la app (son la olla).

## Granma cocinando: una escena para cada paso de cada receta (dic 2026)
- Idea del dueño: ver a Granma cocinar los pasos, con movimiento, sin hacer videos. Se hizo con **escenas dibujadas por código** (`js/cocina.js`), no con archivos de video: pesan casi nada, funcionan sin internet y salen en los dos idiomas. Un video por receta habría sido cientos de MB (la app pesa 15 MB y su meta sin conexión es menos de 50).
- **16 acciones** dibujadas una sola vez: picar, lavar y escurrir, licuar, moler en el molcajete, batir, amasar, armar el platillo, freír, tostar en el comal, hornear, menear la olla, agregar, cuidar la lumbre, esperar, servir y probar el sazón. Es la **misma Granma** de toda la app (`js/granma.js`), detrás de su mesa, en su cocina: ventana al patio (se ve el limonero), repisa con ollas y jarritos, reloj, azulejos y el anafre.
- **Cada paso se vuelve una acción con un script, sin IA** (`accionDePaso`): se buscan las palabras del paso («pica», «licúa», «tapa»…) y gana la primera que aparece; si ninguna aparece, Granma menea la olla. Se cuidan las palabras que engañan («papel de cocina», «pasas», «picante», «ponche»). Así las 57 recetas (384 pasos) tienen escena sin dibujarlas una por una; una prueba exige que las 16 acciones se usen, que ninguna pase del 30 % y que cada receta tenga al menos dos escenas distintas. Límite: la acción se deduce del texto, así que algún paso puede mostrar una acción parecida y no la exacta.
- **En la receta** (`js/vistas/receta.js`): una tarjeta arriba de los pasos muestra la escena del paso que se está viendo, con «Paso N de M», el nombre de la acción y el texto del paso. Botones (44 px o más): anterior, siguiente, **«Ver toda la receta»** (pasa sola de paso cada 4,5 s, como una película, y se puede detener) y **«Pausar movimiento»** (se recuerda). Al marcar «Paso listo» la escena pasa al siguiente paso sin marcar.
- Movimiento (skills `animate` y `emil-design-eng`; es actuación, no interfaz; solo `transform` y `opacity`): cada brazo gira sobre su hombro (así la mano trabaja sin despegarse del cuerpo), con vaivén `ease-in-out` que arranca en el centro; el vapor, las gotas y lo que se agrega suben o caen parejo (`linear`). Solo se mueve cuando la escena está «viva»: a la vista, sin pausa y con movimiento permitido. Fuera de la vista, con la pestaña oculta o con «reducir movimiento» queda la pose quieta y completa (y el botón de pausa se esconde porque no hace falta).
- Pruebas: `test/cocina.test.mjs` (acciones, deducción, reglas del movimiento, pantalla) y `scripts/qa-cocina.mjs` (navegador real a 390 y 1280 px: proporción, botones, giro sobre el hombro medido, pausa, receta seguida, idioma, fuera de la vista y «reducir movimiento»).
- Límites, dichos claro: nadie lo ha visto en un teléfono real; las páginas web sueltas de cada receta (`recetas/*.html`) no llevan escena.

## Manos con dedos y la pala bien agarrada (dic 2026)
- Lo pidió el dueño al ver las primeras escenas: las manos de Granma eran una bolita. Ahora `mano()` (en `js/granma.js`) dibuja una mano de verdad, llenita: **abierta** (palma, cuatro dedos cortos y pulgar) o en **puño** (los cuatro dedos abrazan el mango, uno sobre otro, y el pulgar va acostado encima, apretándolo). Se coloca, se gira y se voltea para que el pulgar quede del lado correcto en cada mano.
- **Agarra bien lo que usa**: lo que lleva en la mano se dibuja antes que la mano (los dedos quedan encima) y el mango **pasa por el puño y sobresale por detrás** (`mango()` y `giroDe()` en `js/cocina.js` calculan el mango y cuánto hay que girar el puño para que quede a lo largo). Aplica a la pala de palo, el cuchillo, el tejolote, el batidor, el cucharón, el sartén y el soplador, y a las poses de siempre (contenta, hablando, pensando).
- Las manos abiertas descansan sobre la mesa, sostienen el plato o el tazón, amasan, tapan la licuadora, se juntan al esperar y acunan el corazón. Los guantes de hornear llevan su pulgar.
- Una prueba exige que ninguna pose ni escena vuelva a usar la bolita, que cada mano tenga sus dedos y que en cada herramienta el mango cruce el puño.

## Granma cocinando: arreglos de la revisión independiente (dic 2026)
Tres revisores (movimiento, lógica y vista en navegador) no hallaron fallas graves; de sus nueve observaciones salió esto:
- **Escenas mejor deducidas.** Algunas palabras tapaban el verbo real del paso. Ahora hay palabras *flojas* («tapa», «apaga», «retira», «saca», «quita», «cubre») que solo deciden si el paso no trae otro verbo («quita la canela y bate» es batir; «tapa la charola y hornea» es hornear), y verbos que *mandan* aunque lleguen después de calentar o agregar («calienta el aceite y fríe» es freír; «ponles agua y déjalas remojar» es esperar). «Ralladura» ya no cuenta como rallar ni «engrasa» como hornear. Una tabla de pasos reales lo vigila en la prueba.
- **Sin parpadeo ni brincos.** Cambiar de paso es un corte limpio (antes la tarjeta se ponía en blanco un instante). La tarjeta mide siempre lo del paso más largo (los textos de todos los pasos comparten celda y solo se ve uno), así los botones no se mueven bajo el dedo. Al pausar, la escena queda quieta **donde iba** (`animation-play-state:paused`) en vez de brincar a otra pose; el cuchillo arranca abajo, en su pose quieta.
- **Los hombros no se deslizan.** Al lavar y amasar los brazos giran sobre el hombro (antes subían y bajaban enteros); al hornear los brazos se quedan quietos y se mueve el vapor.
- **Volver a la app.** Si se sale de la app con la receta seguida andando, la receta se detiene; al volver, Granma se mueve otra vez y el botón de pausa sigue ahí (antes quedaba quieta y sin botón). Un solo lugar (`ajusta`) decide si la escena se mueve.
- **Lector de pantalla.** Un solo renglón fijo dice «Paso N de M · qué hace Granma»; el dibujo y el texto repetido del paso quedan fuera, y con la receta seguida no se anuncia cada paso (hablaría sin parar).
- **Pruebas más firmes.** El QA cuenta los relojes vivos (al salir no queda ninguno), obliga a que la tarjeta salga de la vista antes de medir, mide que la altura no cambie entre pasos y simula salir y volver.
- **Dibujo.** La hoja del cuchillo tiene más contraste y el jitomate ya se ve junto a la mano.

## Granma cocinando en las páginas web de cada receta (dic 2026)
- Las 57 páginas sueltas `recetas/*.html` (HTML sencillo para buscadores) ahora también muestran a Granma cocinando debajo de cada paso, en español y en inglés. Es **mejora progresiva**: sin JavaScript la página queda exactamente igual que antes (los lugares de las escenas están ocultos, sin huecos) y el texto y los datos estructurados (JSON-LD) no cambian.
- Al armar la página (`scripts/build.mjs`) cada paso recibe su acción ya deducida (`<div class="ck" data-a="picar" aria-hidden="true">`). Con JavaScript, `js/cocina-pagina.js` dibuja la escena (la misma de la app, `js/cocina.js`) **solo al acercarse a la pantalla** y descarga `animaciones.css` solo en ese momento: arriba de la página no se baja ni se dibuja nada, así no se estorba a la velocidad ni a los buscadores.
- **Sin saltos de diseño:** el lugar de cada escena ya mide su proporción (500 × 358) desde el principio, así que dibujar no mueve la página.
- Movimiento (skills `animate` y `emil-design-eng`; solo `transform` y `opacity`): igual que en la app, solo se mueve mientras se ve y con la pestaña visible; con «reducir movimiento» queda quieta y completa. Un botón de 44 px, «Pausar movimiento · Pause motion», lo detiene todo (hay escenas que se mueven más de 5 segundos) y se recuerda; si la persona ya había pausado en la app, la página lo respeta.
- Pruebas: `test/cocina.test.mjs` (acción por paso en las 57 páginas, JSON-LD intacto) y `scripts/qa-cocina-paginas.mjs` (navegador real a 390 y 1280 px: lugares con altura desde el inicio, dibujo perezoso, sin saltos, movimiento solo a la vista, pausa y su memoria, sin JavaScript, «reducir movimiento» y las 57 páginas).

## La película de Granma: todas las recetas seguidas (dic 2026)
- Idea del dueño: «un video de todas las recetas». Se hizo **sin archivos de video** (pesarían cientos de MB): es una pantalla, `#/pelicula`, que pone en fila las escenas dibujadas de Granma cocinando, receta tras receta. Pesa casi nada, funciona sin internet y sale en los dos idiomas. Completa dura como 64 minutos (57 recetas, 498 cuadros).
- **El guion** vive en `js/pelicula.js` (funciones puras): cada receta es su **tarjeta de título** (Granma, «Receta N de 57», nombre en los dos idiomas, tiempo y porciones), **un cuadro por paso** con su escena, y su **tarjeta de cierre** («¡Buen provecho!» y cuál sigue). Cada paso dura según lo largo de su texto (entre 4,5 y 12 s) para que dé tiempo de leerlo.
- **La pantalla** (`js/vistas/pelicula.js`): empieza **en pausa** (nada se mueve ni suena sin que la persona lo pida). Botones de 44 px o más: «Ver la película» / «Pausa», cuadro anterior y siguiente, receta anterior y siguiente; una lista para **empezar en la receta que se quiera**; Español / English; «Cocinar esta receta». Una barra muestra el avance por cuadros. Recuerda en qué receta se quedó.
- **«Que Granma lo lea»**: usa la voz del teléfono (la misma de toda la app). El cuadro espera a que Granma termine de leer antes de pasar al siguiente; si el teléfono no tiene voz, sigue con su tiempo normal. **«Música de fondo»**: la «Canción del patio» (propia), bajito (`tocar` acepta ahora `volumen`); suena solo mientras la película corre. Nadie ha oído todavía ni la voz ni la música en esta pantalla.
- Movimiento (skills `animate` y `emil-design-eng`; solo `transform` y `opacity`): cuando la película va sola, cada cuadro entra con un **fundido corto** (240 ms, ease-out) encima del anterior; si la persona brinca a mano es un **corte limpio** (acción repetida: sin animación). La barra de avance es un `scaleX` parejo (`linear`). Las escenas se mueven solo mientras corre y se ve. Con «reducir movimiento» la película sigue pasando de cuadro, pero sin fundido, sin barra animada y con las escenas quietas.
- Se apaga sola: al pausar se calla la voz y la música; al salir de la app se pausa; al salir de la pantalla se apagan el reloj, la voz, la música y el bloqueo de pantalla. Mientras corre, el lector de pantalla no anuncia cada cuadro (hablaría sin parar).
- Se llega desde la lista de recetas («La película de Granma») y desde cada receta («Verla en la película de Granma», que empieza en esa receta).
- Pruebas: `test/pelicula.test.mjs` (el guion recorre las 57 recetas sin perderse; tiempos; lugares dañados; la pantalla) y `scripts/qa-pelicula.mjs` (navegador real a 390 y 1280 px con el reloj en nuestras manos: corre sola de principio a fin por los 498 cuadros, pausa, brincos, idioma, voz simulada, música, salir de la app y «reducir movimiento»; guarda una captura del título de cada receta).

## La película de Granma: arreglos de la revisión independiente (dic 2026)
Tres revisores (movimiento y accesibilidad, lógica, vista en navegador) hallaron una falla grave de diseño y varias medianas; todas quedaron arregladas:
- **Los botones ya no se salen de la pantalla ni se mueven.** En un teléfono acostado (844 × 390) o muy chico (320 × 568) «Ver la película» quedaba fuera de la vista. Ahora la escena, la barra y los botones van **juntos y arriba**, y el renglón del cuadro y el texto del paso van **debajo**: por largo que sea el texto, los botones no se mueven. La escena se achica en pantallas bajitas y, con el teléfono acostado, va a la izquierda con los botones a la derecha.
- **Tarjetas con nombres largos:** el tamaño de la letra sigue al ancho de la tarjeta y el título se limita a 3 renglones (el nombre completo sale en el renglón de abajo); ya no se corta por arriba.
- **La voz y el sonido obedecen al encabezado.** Si se apaga el 🗣 de arriba, Granma deja de leer los cuadros que siguen; si la app está en 🔇, la música de fondo no suena (y se dice), y prenderlo o apagarlo a media película surte efecto al momento.
- **Granma ya no habla tarde.** Si se pausaba (o se salía) mientras se buscaba su grabación, hablaba después. Se arregló en `js/voz.js` (`decir` y `decirPreferido`), así que también corrige una falla que ya existía en toda la app: un globo de la pantalla anterior ya no habla estando en otra.
- **La pausa conserva el avance.** Sin voz, al seguir el cuadro termina lo que le faltaba (y su barra sigue donde iba); con voz, Granma vuelve a leer el cuadro desde el principio.
- **Detalles:** al terminar la película, la próxima vez empieza desde el principio (antes abría en el cierre); el bloqueo de pantalla ya no se queda vivo si se pulsa pausa muy rápido; durante el fundido se ajustan las dos capas; la barra de avance tiene contraste suficiente (3:1) y el tramo actual es más alto, no solo de otro color.
- **Pruebas nuevas** en `scripts/qa-pelicula.mjs`: teléfono chico y acostado, nombres largos, botones que no se mueven entre recetas, pausa que conserva el avance, 🔇 y 🗣 del encabezado, grabación lenta, y bloqueo de pantalla con pulsaciones rápidas.

## La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026)
- Idea del dueño: que Granma suene a una persona de verdad (su mamá) y no a la voz del teléfono. Se descartó clonar la voz con IA (necesita horas de grabación, programas con licencia dudosa y pesaría más que la app entera, además de sonar menos natural) y también armarla con letras o sílabas sueltas (suena a robot): se **graban frases completas**.
- **La lista de frases** vive en `scripts/frases-granma.mjs` y se guarda en `data/frases-granma.json`: **625 frases** con código, en 5 rondas (1: saludos y las 54 cartas de la lotería · 2: las 8 recetas de fiesta y el mole, completas · 3: los 33 cotorreos · 4: los relatos de la vida de Granma · 5: las otras recetas). Los códigos (`G-A01`, `G-L12`, `G-R05-P03`…) ya están impresos en el PDF que se le dio a quien graba, así que **no pueden cambiar**; una prueba los fija y avisa si los datos de la app cambian y la lista queda vieja (`node scripts/frases-granma.mjs` la regenera).
- **El script** `scripts/audios-granma.mjs` prepara los audios del iPhone: `procesar <carpeta>` (un archivo por frase, con el código en el nombre; tolera mayúsculas, espacios, ceros de menos y lo que agregue iOS) o `procesar <archivo largo> --desde G-A05` (una sola grabación con 2 segundos de silencio entre frases). Quita el retumbo y el soplido, recorta los silencios de las orillas, empareja el volumen (−16 LUFS) y lo guarda en `assets/audio/granma/<código>.m4a`; avisa si una frase salió muy corta o muy larga, si falta el código o si hay dos audios de la misma frase, y no guarda nada a medias si hay errores. `estado` dice cuántas van, por ronda. No cambia el timbre ni el acento.
- **En la app:** `rutaGrabada` busca las grabaciones de Granma con su propia llave (`claveGranma`: solo letras y números, sin mayúsculas, y «mijo/mija» cuentan igual, porque la persona escoge cómo le dice Granma pero la voz grabada dice lo que dijo quien grabó). Si la frase tiene grabación, suena; si no (o no carga), habla la voz del teléfono. Aplica a los globos de Granma, la lotería y la película. Solo en español: en inglés sigue la voz del teléfono. Las grabaciones viajan en el paquete opcional «La voz de Granma» (`data/paquetes.json`), así no pesan en la descarga base.
- **Límites, dichos claro:** el saludo con el nombre de la persona no se graba (el nombre cambia); lo que no se grabe sigue con la voz del teléfono; con «mija» la voz grabada dice lo que dijo quien grabó (si dijo «mijo», dice «mijo»). Todavía no hay ninguna grabación en el repositorio: nadie ha oído cómo suena. Cuando lleguen: `node scripts/audios-granma.mjs procesar <carpeta>`, `npm run build`, escuchar y unir.

## Jugar juntos: la convivencia es el corazón (dic 2026, etapa 1 de 5)
- Pedido del dueño («Patrimonio lúdico y convivencia»): que todo empuje a jugar con alguien más y que lo que se gane sea pasarla bien. Se hace por etapas (ver `docs/JUGAR-JUNTOS.md`); esta es la primera.
- **Pantalla nueva `#/juntos`** (botón «Jugar juntos» en el inicio y al final de la lotería): se apuntan de 2 a 8 apodos, la app dice a quién le toca («Pásale el teléfono a Lu»), se puede regresar el turno o sortear quién empieza, y lleva un marcador con + y −. Al terminar la ronda, Granma aplaude, dice quién ganó (o que hubo empate, o «¡Qué bonito jugaron!» si nadie llevaba puntos) y cierra con una frase que recuerda que lo mejor fue el rato juntos. «Otra ronda» pone el marcador en ceros y empieza la siguiente persona.
- **Para llevar el juego fuera del teléfono:** 8 retos sin teléfono (aguantar la risa, contar diciendo «¡taco!», mímica de platillos, estatuas…), 5 preguntas para platicar de los juegos de la infancia, 6 reglas de oro y 6 invitaciones para mandar por WhatsApp o compartir. Todo en español e inglés a la vista, para que juegue junta la familia de los dos idiomas.
- **Los apodos no salen del teléfono:** se guardan aparte del avance (`granma:juntos`), así que no viajan a la cuenta con Google; «Borrar mi progreso» los borra primero. La invitación compartida no lleva apodos.
- **Registro de créditos y procedencia:** `js/creditos.js` es la fuente única (32 renglones: personajes, disfraces de cuento, lugares, música, textos, lo de terceros). De ahí sale `CREDITS.md` (lo genera el build) y la lista completa del perfil, en los dos idiomas. Una prueba exige que nada se quede sin renglón.
- **Símbolos patrios:** una prueba vigila que ningún dibujo, estilo o texto de juego use o nombre la Bandera o el Escudo (ni junte águila, nopal y serpiente). El tricolor sigue solo como confeti.
- **Movimiento** (skills `animate` y `emil-design-eng`): el nombre del turno entra en 200 ms, el punto brinca en 180 ms y el sorteo dura 150 ms; solo `transform` y `opacity`, nada en bucle y nada con «reducir movimiento».
- **Límites, dichos claro:** nadie lo ha probado todavía en un teléfono real ni con un grupo de personas; la voz de Granma anuncia el turno con la voz del teléfono (los apodos no se pueden grabar). Faltan las etapas 3 a 5: rondas, Rayolita/Pirinola/Serpientes y escaleras, y Sancho Panza con el muñeco propio.
- **Hallazgo aparte (no se cambió):** «Borrar mi progreso» espera a que el servicio de avisos conteste antes de borrar; si el service worker no llega a estar listo, se queda esperando. No afecta a los apodos (se borran antes), pero conviene revisarlo.
- **Arreglos de la revisión independiente** (tres revisores que solo leyeron; cada hallazgo se comprobó antes de arreglarlo):
  - *«Otra ronda» podía empezar la misma persona.* Si hubo sorteo, el arranque de la ronda siguiente se calculaba con el número de ronda y no con quién empezó. Ahora se guarda quién empezó (`inicio`) y la siguiente la empieza quien le sigue, aunque se pasen turnos o alguien se vaya.
  - *Un apodo «Mijo» o «Mija» se cambiaba solo.* La app cambia «mijo» por «mija» en lo que dice Granma, y eso alcanzaba a los apodos dentro de frases («¡Ganó Mija!»). Ahora el apodo se pone después (`un()` en la vista) y sale tal cual se escribió.
  - *Apodos que no se ven.* Ya no entran apodos hechos de caracteres invisibles o de marcas que voltean el renglón, el corte a 14 letras no parte un emoji a la mitad y «José» escrito de dos formas cuenta como el mismo.
  - *Botones que se movían bajo el dedo.* Al pedir «otro reto», «otra pregunta» u «otra invitación», y al cambiar de turno, la tarjeta crecía o se encogía. Ahora todas las variantes ocupan el mismo lugar (la tarjeta mide lo de la más larga) y el botón no se mueve; se midió en 320, 390 y 1280 px.
  - *Foco perdido con teclado.* El «−» en cero ya no se apaga del todo (solo deja de restar), y al apuntar al octavo jugador el foco pasa a «Siguiente turno». El lector de pantalla dice «1 punto», no «1 puntos», y anuncia el reto nuevo.
  - *Textos.* Se quitó «que invite el agua fresca» (mandaba a pagar) y «quien se mueva, canta» (era penitencia); se corrigieron dos traducciones al inglés. Los cierres que hablan del marcador o de soltar el teléfono ya no salen en la lotería en familia, que también se juega de lejos (marca `mesa` en `convivencia.json`).
  - *Créditos más prudentes.* El Jarabe Tapatío ya no dice «dominio público»: dice lo mismo que `docs/DERECHOS-Y-LICENCIAS.md` (tradicional, autoría discutida, solo el primer tramo, **pendiente de revisión legal**). El Oído nombra a sus tres titulares como constan en `assets/oido/LICENCIAS.md`; la Biblia lleva sus dos cuidados (Reino Unido y la marca WEB); y hay renglón para las letras y emoji del teléfono. Son 32 renglones.
  - *Pruebas:* cada arreglo tiene la suya (`test/juntos.test.mjs`, 22 pruebas) y se comprobó que fallan si se regresa el código viejo. `scripts/qa-juntos.mjs` mide en navegador real que los botones no se muevan y que el foco no se pierda.
- **Otros hallazgos aparte (no son de esta pantalla):** a 320 px de ancho el encabezado de la app se sale 7 px en todas las pantallas (ya pasaba; el piso de la app es 390 px). Y `scripts/qa-descargas.mjs` ya fallaba en `main` porque su estado de prueba no traía aceptado el aviso de privacidad: se corrigió el estado de prueba (la app estaba bien).

## Juegos de la calle (dic 2026, etapa 2 de 5)

- **Pantalla nueva `#/juegos`** (entrada desde «Jugar juntos»): cinco fichas de juegos de patio (escondidillas, bote pateado, canicas, trompo y las traes) con el recuerdo de Granma, qué se necesita, pasos, variantes, cuidados y cómo le dicen en otros lugares. El otro idioma va en un desplegable. Sin movimiento propio; solo lee (no guarda nada).
- **Sin apuestas:** el «reto del ruedo» del trompo se juega sin apuestas ni golpes; en las canicas cada quien se lleva las suyas. Los retos con nombres de barrio que el pedido llama «huevos» no se pudieron comprobar y no se describen.
- **Historia solo la comprobada** (escondite, canicas, trompo; fuentes en `docs/JUGAR-JUNTOS.md`); bote pateado y las traes no llevan dato de origen.
- **Revisión independiente** (tres revisores de solo lectura): se corrigió la regla de «las traes» (quién dice «¡Las traes!»), se quitó lo de Egipto y Roma en las canicas y el truco de recoger el trompo girando, se completó el cuidado del bote pateado (calle cerrada a coches, adulto a la vista), «Sardinas» y varias variantes, los encabezados (h1 → h2) y el enlace «Siguiente»; los créditos dicen ahora que las notas de canicas y trompo salen de fuentes de divulgación.
- **«La rayolita»:** no se encontró un juego con ese nombre; el dueño la identificó como la rayuela de Guadalajara y se agregó después como sexta ficha (ver abajo).

## La rayuela (dic 2026): sexta ficha de «Juegos de la calle»

- El dueño contó cómo se juega en Guadalajara la «rayuela» (el «rayolita» del pedido): se tira una moneda y gana quien queda más cerca de la raya o de la pared. Se agregó como ficha `la-rayuela` con **tapita o piedrita plana, sin monedas ni dinero** (con dinero sería una apuesta), sus pasos, tres variantes (contra la pared, sin pasarse, por equipos), cuidados, y la aclaración de que en otros lugares «rayuela» es el avioncito. Sin dato de origen: no se comprobó.

## Rondas (dic 2026, etapa 3 de 5)

- **Pantalla nueva `#/rondas`** (entrada desde «Jugar juntos»): nueve rondas con la letra (con su traducción), un botón para **escuchar la melodía**, cómo se juegan, variantes, cuidados y «De dónde viene». La melodía la toca el teléfono (sin grabaciones), respeta el 🔇 de la app y se calla al salir o al ocultar la app.
- **Las melodías son propias** y se validan **sílaba por nota y compás por compás** (`js/rondas.js`, `test/rondas.test.mjs`): una nota por sílaba, cada compás suma lo que pide su indicador, rango cantable, sin saturar y sin compartir ocho notas seguidas con otra melodía de la app.
- **Autoría con honestidad:** se buscó si alguna ronda tenía autor. Entraron nueve; **«A la orilla de un palmar»** no (canción de adultos, sin juego) y **«A pares y nones»** no como canción. Las páginas con letras completas no se pudieron abrir, así que cada ronda lleva solo sus renglones más conocidos (sin cotejar aún) y varias quedan «pendiente cotejar con cancioneros abiertos». Lo que agregó Granma Sazón (finales, cambios como «abriremos un pilar» y la forma de jugar) está dicho en «De dónde viene»; los recuerdos de Granma son parte del personaje.
- **El muñeco propio se llama Remendín** (rima y melodía originales, sin parecerse a «Pin Pon»). «Retacito» se descartó por chocar con un proyecto de muñecos de trapo en México. **Remendín no es una revisión de marca:** hay que consultar el IMPI antes de vender o registrar el nombre.
- **Límites, dichos claro:** nadie ha escuchado las melodías ni las ha probado en un teléfono real; no están afinadas de oído y una máquina no puede comprobar que no se parezcan a las tradicionales. Falta la etapa 4 (minijuegos de la rayuela, la pirinola y serpientes y escaleras) y la 5 (Sancho Panza y el dibujo de Remendín).

## Etapa 4 descartada y melodías de las rondas afinadas (dic 2026)

- **El dueño descartó la etapa 4** (minijuegos de la rayuela, la pirinola y serpientes y escaleras): no se hacen. La rayuela sigue como ficha en «Juegos de la calle». Se pasa directo a la etapa 5.
- **El dueño escuchó las rondas** y le parecieron bien, pero pidió que sonaran más afinadas. La cuenta de las notas estaba bien (La = 440 Hz, temperamento igual); lo que se oía «desafinado» eran **choques de armonía**: en los tiempos fuertes caían notas que no eran del acorde (hasta 6 en el Lobo) y había tritonos o séptimas mayores contra el bajo (en 5 rondas).
- Se cambiaron **solo las alturas** (el ritmo y las sílabas quedan igual), y en Aserrín y el Lobo un acorde. Ahora ninguna ronda tiene notas ajenas al acorde en tiempo fuerte ni intervalos duros contra el bajo.
- El revisor (`choques` en `js/rondas.js`) lo vigila desde ahora y la prueba confirma que detecta los dos errores. El acorde se juzga completo por su nombre: la quinta de G7 cuenta aunque al tocarlo se omita.
- Límite: sigue siendo síntesis del teléfono. Mejora la armonía, no el timbre; para un sonido más cálido haría falta grabar (por ejemplo, con la voz de la mamá del dueño).

## Etapa 5: Sancho Panza y el dibujo de Remendín (dic 2026)

- **Sancho Panza** llega a «Mi personaje» como disfraz (se gana con 5 cotorreos acertados): chaleco abierto, faja, alforja de rayas, montera con botoncito y una hogaza de pan. Personaje de Cervantes (1605), dominio público; dibujo propio hecho con código.
- **Remendín tiene cara:** el muñeco de la rima aparece en su ronda (`#/rondas/remendin`), con pelo de estambre, parches y un botón de distinto color en cada ojito.
- **Baila solo mientras suena su melodía**, al compás (medio compás por vaivén), y se queda quieto al parar, al salir o al ocultar la app. Con «reducir movimiento» suena pero no se mueve. Es lo único que se mueve en la pantalla de las rondas.
- Con esto se terminan las etapas de «Jugar juntos» (la 4 la descartó el dueño).
- Límites: el nombre «Remendín» no se ha revisado en el IMPI y nadie lo ha probado todavía en un teléfono real.

## La letra de las rondas se resalta al compás (dic 2026)

- Mientras suena la melodía, el renglón que toca se resalta (fondo cálido y una barrita terracota a la izquierda); pasa renglón por renglón, da la vuelta con la melodía y se quita al parar, al salir o al ocultar la app. La traducción debajo de cada renglón se queda dentro del mismo resalte.
- Se sincroniza con el reloj del audio y con los mismos compases que la melodía. No anima nada ni mueve la letra de lugar; con «reducir movimiento» se ve igual.
- Pruebas: `test/rondas.test.mjs` (los tramos suman toda la vuelta en las nueve rondas) y `scripts/qa-rondas.mjs` (navegador real).

## Historia 4: Granma viaja por México (dic 2026)

- **12 capítulos nuevos (19 a 30)**, uno por ciudad o zona de «Recetas por ciudad», cada uno con su receta: Tlaquepaque (torta ahogada), el lago de Chapala (jericalla), Torreón (discada), Sinaloa (aguachile de camarón cocido), Monterrey (cabrito al horno) y Linares (glorias), Puebla (cemitas), Oaxaca (tlayudas y mole negro), Ciudad de México (tacos al pastor), Zacatecas (asado de boda) y Durango (caldillo). Es la cuarta historia del mapa (`#/historia/4`); fuente: `scripts/datos/historia4.json`.
- **Granma cuenta cómo probó cada platillo**, cómo fue la gente de cada lugar y qué tiene de especial (el lago, el centro de Tlaquepaque, el Cerro de la Silla, el zócalo de Oaxaca, la cantera rosa de Zacatecas…). **Nadie roba nada**: ella pregunta, prueba y aprende, y quien cocina le enseña. Así lo pidió el dueño y encaja con las reglas de contenido.
- Cada capítulo trae lo de siempre: relato bilingüe de 5 párrafos, 8 palabras nuevas, ejemplos por interés, palabras propias por interés y consejo; todos pasan el validador de `contenido-granma` sin errores ni avisos. Los datos de lugares son generales y conocidos; nada de fechas ni leyendas sin comprobar (la leyenda de cada platillo sigue en su ficha, marcada).
- **Las recetas ya traían cantidades exactas y para cuántas personas**; ahora se dice con claridad: «Para unas 6 personas» en la ficha, y «para 6 personas» en las listas.
- Al terminar los doce capítulos sale un cierre del viaje con el enlace a las recetas por ciudad.
- No se tocó la lista de frases para grabar de Granma ni el guion del Abuelo (los PDF ya impresos no cambian): los capítulos nuevos se leen con la voz del teléfono hasta que se decida grabarlos.
- Límites: nadie lo ha probado en un teléfono real, y los detalles de cada ciudad (lugares y ambiente) son descripciones generales hechas sin visita ni fuentes locales; conviene que alguien de cada lugar los lea antes de cantar victoria.

## Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)

**Qué le pasó al dueño (iPhone, app en la pantalla de inicio):** las recetas por región salían vacías («Estoy juntando estas recetas…») y nunca le apareció el botón «Actualizar».

**Causa (leída en el código, y reproducida en navegador con un paquete viejo; no se vio en un teléfono real):**
1. Quien bajó el paquete «Recetas» antes de que existieran las recetas por región tiene `data/recetas.json` congelado en `granma-pkg-recetas-f1`. El service worker sirve los paquetes tal cual (para no mezclar versiones y para usarlos sin internet) y `descargar()` solo baja lo que falta, así que la copia vieja nunca se refrescaba, mientras `regiones.json` (del núcleo, que sí se actualiza) ya listaba recetas que esa copia no tenía.
2. El aviso «Actualizar» solo salía si la versión nueva ya estaba instalada cuando la app empezaba a vigilar, o si llegaba el evento `updatefound` después. La app espera unos segundos antes de registrar el service worker; si la nueva se estaba instalando justo entonces, el evento ya había pasado y el aviso se perdía. En el iPhone la app casi nunca se cierra del todo, así que esa copia esperando no entraba nunca.

**Qué se hizo (para que nadie más batalle):**
- `scripts/build.mjs` marca en `data/paquetes.json` lo «vivo» de cada paquete (datos y páginas chicas) y su huella `datos`. La Biblia, el audio y los modelos de voz son de versión fija y nunca se vuelven a bajar solos.
- `js/descargas.js` → `ponerAlDia()`: en cuanto la app abre con internet (y al volver a ella o cuando regresa la red), los paquetes que la persona YA había bajado y cuya huella cambió vuelven a traer solo lo vivo (≈1 MB en «Recetas»), lo guardan para usar sin internet y anotan la huella para no repetirlo. Si algo cambió y la persona está en regiones, recetas o historia, esa pantalla se vuelve a pintar; en una receta o una clase no se toca nada.
- `js/actualizar.js`: se sigue a la versión nueva desde que empieza a instalarse (aunque el evento ya haya pasado), y al volver a la app se revisa de inmediato si ya hay una esperando y se busca otra.
- Pruebas que fallan con el código anterior: `scripts/qa-paquete-viejo.mjs` (navegador real con service worker: paquete viejo → Sinaloa sin recetas → la app lo pone al día sola, queda completo sin internet; y el aviso en los dos casos perdidos) y `test/paquetes.test.mjs` (la huella corresponde al contenido real).
- Límites: no se probó en un iPhone real ni contra granmasazon.app. Quien tenga una versión muy vieja necesita que la nueva entre una vez (abrir con internet, esperar unos segundos, cerrar la app del todo y volver a abrirla, o «Buscar actualización» en el Perfil); desde ahí los paquetes se ponen al día solos.

### Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

El dueño avisó que no era solo Sinaloa: **todas las regiones** decían tener N recetas y al entrar mostraban una o dos. Es el mismo paquete viejo (los botones salen de `regiones.json`, que sí se actualiza; las recetas, de la copia guardada). Los datos del repo están completos: las 13 regiones y temas (61 entradas) existen en `recetas.json` (lo vigila `test/paquetes.test.mjs`).

Qué se agregó para que no dependa de una sola defensa:
- **En el momento:** `recetas()` (js/datos.js) compara, una vez por visita, las recetas que nombra la lista de regiones con las que trae la copia guardada. Si falta alguna y hay internet, refresca el paquete en ese instante y la pantalla sale completa. Sin internet, regiones dice cuántas recetas le faltan y que se pondrán al día al conectarse (ya no dice «estoy juntando» cuando no es cierto).
- **Versión nueva de la app:** se busca de una vez al abrir (no a los 30 minutos). Si la persona ya la está usando, sale el aviso «Actualizar» y no se le recarga nada. Si acaba de abrir la app (menos de 20 s) y no ha tocado nada, la versión nueva entra sola, una vez por visita (`sessionStorage`), para que nadie se quede con una versión vieja sin saberlo.
- Pruebas: `scripts/qa-actualizar.mjs` (dos versiones reales del service worker: aviso sin recarga cuando usa la app y entrada sola cuando no; la segunda falla con el código anterior) y los casos nuevos de `scripts/qa-paquete-viejo.mjs`.
- Límite: sigue sin probarse en un iPhone real.

### Historia 1 ampliada: de 6 a 21 capítulos (dic 2026)

El dueño vio el mapa «2 / 6 capítulos» y pidió muchos más. Se amplió **el mismo mapa** de la Historia 1 con 15 capítulos nuevos de nivel A1 (vida diaria de Granma en el rancho: el gallo y los huevos, los días de la semana, el mercado, los colores, la lluvia, el vestido nuevo, la escuela, la hierbabuena, el delantal…).

- **Contenido:** `scripts/datos/historia1-b.json` (ids 31 a 45; los ids 7 a 30 son de las historias 2, 3 y 4). Pasó el validador de `contenido-granma` sin errores ni avisos; `historia.mjs` los agrega después de los 6 primeros. Sus palabras nuevas están en el glosario al toque (en y es).
- **Desbloqueo por posición, no por número:** mapa, lección y prueba usan el lugar del capítulo en su historia (antes `id-1`/`id+1`). El 6 abre el 31, y así hasta el 45.
- **Constancia Granma:** se ofrece al terminar los 21 capítulos. Quien ya la generó con los 6 primeros la conserva.
- **Voz:** los capítulos 31 a 45 se leen con la voz del dispositivo. No se tocó el guion del Abuelo, los PDF de grabación ni `data/frases-granma.json` (por eso esos scripts filtran la Historia 1 a `id <= 6`). Si se graban, se quita el filtro y se regenera el guion.
- **Palabras repetidas:** estos capítulos son de refuerzo y repiten algunas palabras de la Historia 2 y 3 (p. ej. «quiet», «leaf»). Las pruebas de esas historias comparan solo contra los 6 primeros de la Historia 1.
- Prueba en navegador real: `scripts/qa-historia1.mjs` (390 y 1280 px: 21 capítulos, desbloqueo del 6 al 31, lección, pruebas, cierre con Constancia, Historia 2 igual).

## Montañas de verdad, sin pirámides (dic 2026)
- **Pedido del dueño:** en el juego siempre montañas, nunca pirámides. Los cerros del horizonte, el cerro y el volcán del mapa, las montañas de los emblemas (lago, sierra, Iztaccíhuatl, Cerro de la Silla) y las piedras sueltas eran conos o diamantes de pocas caras.
- **Nuevo `montana(radio, alto, color, {semilla, nieve, lados, anillos})` en `js/camino/mallas.js`:** laderas cóncavas (empinadas arriba, suaves abajo), contorno con lomos y barrancas, cumbre un poco descentrada, color que aclara con la altura y nieve opcional; determinista por semilla y de 15 a 100 caras. Probada en `test/camino-mallas.test.mjs`.
- **Se mantiene:** la pirámide escalonada de Mérida (emblema `piramide()`) es el monumento real de ese lugar, no relieve.
- **Cristo de las Noas:** conserva sus montañas de fondo (ahora de verdad). La historia ampliada del Cristo no se agregó: Milenio y Posta no abren desde esta sesión y Wikipedia da fechas que chocan con 1983; queda pendiente de una fuente que se pueda leer.

## «Su historia» del Cristo de las Noas, con aviso de IA (dic 2026)
- **Vista 360 de Torreón:** botón «Su historia» con la historia del Cristo (nombre, 1958, 1973, construcción, inauguración y complejo actual) en español e inglés. Dato: `paradas.torreon.historia` en `scripts/datos/camino-mirador.json` (opcional, validado en `validar-camino.mjs`).
- **Tal cual, con aviso:** el texto lo pasó el dueño (salió de Gemini) y se puso sin cambiar datos. La app muestra arriba «Ojo: estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.» Las fuentes que pudimos leer chocan en fechas (Wikipedia en inglés dice 1973-2000; otras dicen inauguración en 1983 o 7 de abril), por eso el aviso. Si algún día se verifica, se puede quitar el aviso de esa historia.
- **Regla permanente** (en `CLAUDE.md`): todo dato de internet o de IA sin verificar lleva ese aviso.
- Sin voz en la historia por ahora (solo se lee «Lo que ves»).

## Huaxtla con su precio y pirámides solo donde las hay (dic 2026)
- **Cascada de Huaxtla:** la entrada cuesta $100 (dato del dueño); el texto, en la lista de «para visitar» y en la vista 360, dice «el costo puede variar sin previo aviso, según los propietarios». El chip sigue diciendo «Con entrada».
- **Pirámides:** solo queda la del emblema de Yucatán (Chichén Itzá y las pirámides mayas, que sí existen). Los techos de las casas (vista 360 y emblemas) ahora son de dos aguas, las torres y la cúpula de los emblemas son conos redondeados de 8 lados, y los pinos tienen más lados (9 en la vista 360, 7 en el mapa) para leerse como árbol. Se quitó el ayudante `pir` de `emblemas.js`.

## Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026)
- **La falla:** el visor usaba solo `alfa` (rumbo) y `beta` (inclinación) del sensor. Con el teléfono de pie (`beta` ≈ 90) `alfa` y `gamma` giran sobre el mismo eje, así que la vista saltaba o se quedaba corta; la inclinación se recortaba a ±35° y acostado o reclinado quedaba descentrada.
- **Ahora** (`vistaDeOrientacion` en `js/camino/mirador-vista.js`): usa los tres ángulos como una rotación completa y mira «por la espalda» del teléfono, como una cámara. Cerca de la vertical (mirando al techo) el rumbo se saca de hacia dónde apunta la parte de arriba de la pantalla, sin saltos. Funciona con la pantalla de lado.
- **Centrado:** al encender el 📱 la vista queda centrada con la postura que tiene el teléfono en ese momento (de pie, reclinado o acostado), sin salto. El botón 🎯 (aparece solo con el giroscopio encendido) vuelve a centrar si la persona cambia de postura; también se recentra al girar la pantalla.
- **Suavizado** de ~70 ms contra el temblor de la mano; inclinación hasta ±70°.
- **Sin sensor:** si en ~1,5 s no llega ninguna lectura (sin sensor o sin permiso) se apaga y avisa que se puede arrastrar con el dedo, en vez de quedarse «encendido» sin hacer nada.
- Probado con el sensor simulado en `scripts/qa-camino.mjs` (sección 20) y en `test/camino-mirador.test.mjs`. Pendiente: probarlo con un teléfono real.

## Voz en «Su historia», perezoso con grabaciones y km de los lugares para visitar (dic 2026)
- **Voz en «Su historia» (vista 360 de Torreón):** botón «Escuchar la historia» que lee primero el aviso de que los datos salieron de internet y de una IA, luego la introducción y cada dato, frase por frase (una frase larga se corta en algunos teléfonos). El mismo botón la detiene; también se calla al ocultar la historia o cerrar la vista. Solo aparece si el navegador trae voz.
- **Modo perezoso con grabación:** antes, una frase con grabación (Granma o el Abuelo) salía de corrido, sin la pausa de 1 s entre palabras. Ahora, en modo perezoso y con 2 o más palabras, se usa la voz del dispositivo palabra por palabra con su pausa; una sola palabra sí usa su grabación, lenta. Costo: en modo perezoso esas frases ya no suenan con la voz grabada.
- **Km de los lugares para visitar:** cada tarjeta muestra «a ~N km al rumbo de Ciudad» (línea recta, desde la ciudad de la parada). Las coordenadas salen de Google Places, revisadas a mano (se descartaron resultados que eran una calle, una taquería, unas oficinas o un punto genérico). Traen coordenada **185 de 202** (los 61 de la ruta y 124 de los destinos; se completó al día siguiente, al renovarse la cuota diaria de Google). Los otros 17 no muestran km: el buscador dio un lugar equivocado (un spa, una tienda, una oficina, otro cañón u otras grutas) o un punto genérico (sierras grandes), y los ríos se dejan sin km a propósito porque pasan por el mismo pueblo. Se retoman con una búsqueda más precisa y revisión a mano. El validador exige coordenada en los de la ruta (prueba) y solo avisa en los destinos; si hay coordenada, debe ser real, dentro de México y a ≤ 450 km de su ciudad.
- **Segunda vuelta (dic 2026):** con frases más precisas en Google Places y revisión a mano se pusieron 10 más: Sierra de la Laguna (El Picacho), Río Mayo (a su paso por Navojoa), Sierra de Arteaga, Cumbres de Monterrey, Wirikuta, Presa Miguel Alemán, Cañón del Río Moctezuma (Cañón del Infiernillo, Zimapán), Cofre de Perote, Grutas de Carlos Pacheco (junto a las de Cacahuamilpa) y Arrecifes de Cozumel. Ahora traen coordenada **195 de 202**.
- **Sin km a propósito (6):** Sierra Madre Occidental, Sierra de Catorce y Sierra Norte de Puebla (son sierras grandes y el pueblo está dentro de ellas; un punto daría un km engañoso), Río Papaloapan (pasa junto a Tlacotalpan), y Estero del Silencio y Playa Chichinit (Places solo dio un hotel o un manglar de otra zona, y no hay otra fuente con coordenadas). Se dejan así antes que inventar un punto. **Los Petenes** ya lleva km (dic 2026, 196 de 202): el centro de la reserva, 20.183 N, 90.533 O en Campeche, sale de Wikipedia y de la ficha Ramsar 1354, que coinciden; Google Places lo ponía en Celestún (Yucatán) y por eso se había descartado.

## Cuatro monumentos más en la vista 360 (dic 2026)
- **Pedido del dueño:** más monumentos con vista 360 grande, como la Minerva, el Ángel y el Cristo de las Noas. Eligió cuatro: **El Castillo de Chichén Itzá** (parada Yucatán), el **monumento al Pípila** (Guanajuato), el **Faro del Comercio** (Monterrey) y la **Catedral de Zacatecas**. Ahora son 7.
- **Cómo están hechos** (`js/camino/monumentos.js`): dibujo con volumen hecho con código, a escala aproximada en metros, sin fotos ni modelos de nadie; la app los rotula «Imagen ilustrativa». El Castillo lleva sus nueve terrazas, cuatro escaleras, las cabezas de serpiente y el templo; el Pípila, su pedestal, la losa y la antorcha; el Faro, su lámina naranja de 69.8 m con el Cerro de la Silla al fondo y el rayo verde; la Catedral, la fachada de tres cuerpos, el rosetón, las dos torres y la cúpula. Entre 350 y 2,500 triángulos cada uno (tope de 3,000).
- **A contraluz:** como el sol va detrás, la piedra se veía casi negra. La obra va como pieza con `tinte` mayor que 1 (igual que el Cristo) y conserva su color. El Castillo y la Catedral, más anchos que altos, se miran desde más lejos (`encuadre`) para que quepan completos en un celular de 390 px. Tipo nuevo `explanada` (edificio o torre en su plaza).
- **Textos y «Su historia»** (`scripts/datos/camino-mirador.json`): cada uno trae su texto de «Lo que ves» y cinco datos de historia en español e inglés, con el aviso de que salieron de internet y de una IA. Fuentes consultadas el 2026-12-09: en.wikipedia.org, britannica.com, milenio.com, mexicodesconocido.com.mx y mvsnoticias.com.
- **Lo que las fuentes no dejan claro, se dice:** el Pípila va como «se cuenta que…» y se aclara que los historiadores no se ponen de acuerdo sobre si existió; su altura (entre 25 y 28 m), el día de inauguración del Faro (4 o 7 de diciembre de 1984) y los años de la catedral (1729, 1745, 1752 en las fuentes más citadas) se presentan como datos en los que las fuentes no coinciden. La historia del Pípila no usa palabras de guerra (regla de contenido de la app).
- **El Pípila, con más detalle (mismo día, a pedido del dueño):** la figura pasó de unos 350 a unos 1,500 triángulos: piernas con botas y rodillas, cinturón, torso ancho con pecho, hombros, cara (cejas, nariz, boca y cabello), un brazo con el puño al frente y el otro en alto con la antorcha, su copa y una llama de dos tonos; pedestal en talud sobre tres escalones (como dicen las fuentes), con pilastras y cornisa; y el mirador con barandal y dos faroles. Se quitó la losa de la espalda: las fuentes no la describen como parte de la estatua (sigue en «Su historia», como lo que se cuenta). Tampoco dicen en qué mano va la antorcha: va del lado que la etiqueta no tapa. La etiqueta ahora dice «El Pípila» para no taparle la cara en el celular.
- **La Catedral de Zacatecas, con más detalle (mismo día, a pedido del dueño):** portada de tres cuerpos con columnas, basas y capiteles, nichos de arco con su repisa y una figura sencilla (sin rostro: no representa a nadie), relieves claros, cornisas dobles y pináculos; portón de arco con sus hojas de madera; ventana redonda del coro con marco y cruz; remate escalonado con nicho y cruz; ventanas de arco en los paños lisos. Las torres llevan zócalo, pilastras, imposta, dos cuerpos de campanario con arcos en tres caras, columnas y pináculos en las esquinas de adelante, la campana a la vista, cupulín con linterna y cruz. En la plaza: atrio de dos escalones, faroles y balcones en las casonas. Para quedar en el tope de 3,000 triángulos (2,988) no se dibuja lo que quien mira nunca ve (la cara de atrás de las torres y sus esquinas de atrás).
- **Yucatán:** la parada es Mérida y Chichén Itzá queda a unos 120 km; el texto lo dice. La etiqueta en la vista es «Pirámide de Kukulcán» para que quepa en el celular.
- **Pruebas:** `test/camino-mirador.test.mjs` (mallas válidas, triángulos, sol detrás, etiqueta, textos e historia bilingües, y que el Pípila se cuente como «se cuenta») y `scripts/qa-camino.mjs` sección 18 (los cuatro a 390 px y dos a 1280 px en navegador real).

## Árboles con más detalle en todo el camino (dic 2026)
- **Pedido del dueño:** «dale más detalle a todos los árboles, que se vean más reales».
- **Lo que se dijo antes de empezar:** son dibujo con código (ilustración con volumen), no fotografía; pueden verse más naturales y detallados, pero no como foto.
- **Un solo lugar para los árboles** (`js/camino/arboles.js`): árbol de copa redonda (tronco ladeado, ramas y copa de varias masas), pino (tronco a la vista y de tres a cinco pisos de ramas) y palma (tronco curvo en tramos, penacho de hojas paradas y caídas, y cocos), más el matorral. Tres tonos por copa (oscuro abajo, claro arriba) y una semilla por árbol: ninguno sale igual a otro.
- **Dónde se usan:** la vista 360 (`mirador.js`), los jardines de los monumentos (`monumentos.js`), los 20 emblemas y las 12 familias (`emblemas.js`) y los miles de árboles del mapa 3D (`mundo.js`).
- **Tres niveles de detalle:** completo a menos de 45 m de quien mira, medio hasta 110 m y mínimo más lejos, en el mapa y en los emblemas (ahí miden unos cuantos píxeles).
- **Lo que cuesta:** los emblemas siguen en 400 triángulos o menos (varios bajaron); el mapa pasó de unos 89 000 a unos 94 000 vértices (tope 130 000); la escena 360 más pesada pasó de unos 7 800 a unos 11 300 triángulos, y por eso su tope subió de 9 000 a 12 000 y el de cada monumento de 3 000 a 4 000 (la Minerva, con sus nueve árboles, llega a 3 540). El mapa dibuja más del triple en los mismos teléfonos.
- **Movimiento:** no se agregó ninguno; los árboles de la vista 360 y del mapa siguen quietos (los pinos del emblema de Durango se mecen como antes).
- **Pruebas:** `test/camino-arboles.test.mjs` (mallas válidas, alto exacto, apoyados en el piso, triángulos por nivel, misma semilla = mismo árbol, tres tonos) y capturas en navegador real a 390 y 1280 px.

## Tres monumentos más en la vista 360: Tule, Faro de Mazatlán y Catedral de Puebla (dic 2026)
- **Pedido del dueño:** seguir agregando monumentos con vista 360 («Continúa como van del 1 hacia el 5», paso 1).
- **Lo que se dijo antes de empezar:** son dibujos con código (ilustración, no foto), de formas sencillas; las medidas son aproximadas.
- **Qué se agregó** (`js/camino/monumentos.js`): el Árbol del Tule en Oaxaca (tronco acanalado, copa ancha y la iglesia al lado, 2 256 triángulos), el Faro de Mazatlán en Sinaloa (torre blanca cuadrada con linterna roja sobre su cerro, 774) y la Catedral de Puebla (dos torres, cúpula de azulejo y portadas frente al Zócalo, 2 964). Todos bajo el tope de 4 000 triángulos.
- **Texto y datos:** `scripts/datos/camino-mirador.json` trae para cada uno su descripción y «Su historia» (5 renglones es/en) con el aviso de que salió de internet y de una IA. Donde las fuentes no coinciden (vuelta y altura del Tule, altura y año del Faro, años de las torres de Puebla) el texto lo dice; la leyenda de los ángeles va marcada como no comprobada. Se corrigió el texto del Faro: la torre es blanca con linterna roja, no a rayas.
- **Pruebas:** `test/camino-mirador.test.mjs` (los 10 monumentos, historia bilingüe y sol de los nuevos) y `scripts/qa-camino.mjs` (capturas a 390 y 1280 px).

## Faro del Comercio y Cristo de las Noas con más detalle (dic 2026)
- **Pedido del dueño:** «Continúa como van del 1 hacia el 5», paso 2. Siguen siendo dibujos con código (ilustración, no foto).
- **Cristo de las Noas** (`cristoNoas` en `js/camino/monumentos.js`): cinturón de tela, más pliegues en la túnica, pliegues en las mangas, cuatro dedos por mano, pies y mechones de cabello. De 2 092 a 2 464 triángulos.
- **Faro del Comercio** (`faroComercio`): juntas del concreto cada unos 7 m, lámpara en lo alto, escalones al pie, anillos de otro tono en la plaza, faroles y bancas. De 1 640 a 2 336 triángulos.
- **Lo que cuesta:** ambos quedan bajo el tope de 4 000 triángulos por monumento; sin movimiento nuevo.

## Cuatro monumentos más, más detalle y «Su historia» completa en la vista 360 (dic 2026)
- **Pedido del dueño:** «Dale con los 3»: más monumentos, más detalle y más historia. Siguen siendo dibujos con código (ilustración, no foto).
- **Monumentos nuevos** (`js/camino/monumentos.js`, ahora 14): el Arco de Cabo San Lucas (parada `cabo-san-lucas`, 1 084 triángulos), el Cañón del Sumidero (`chiapas`, 2 112; las paredes se dibujan más bajas que las reales y lo dice «Su historia»), el Templo de las Inscripciones (`palenque`, 3 314, nueve terrazas) y los Prismas Basálticos (`hidalgo`, 2 822, con cascada en hilos). Todos bajo el tope de 4 000.
- **Más detalle:** el Pípila (escalinata, bancas, árboles, nudillos y hebilla; 2 112), el Tule (raíces, reja y bancas; 2 864) y el Faro de Mazatlán (muro del patio, caseta y antena; 878).
- **«Su historia» nueva:** la Minerva y el Ángel de la Independencia, que no la tenían, y los cuatro monumentos nuevos, con 5 renglones es/en cada uno y el aviso de internet/IA. Donde las fuentes no coinciden (roca y altura del Arco, longitud del Sumidero, altura de los prismas, altura de la Minerva y del Ángel) el texto lo dice. Los nombres de los sitios consultados van solo en la `nota` del JSON, no en los textos de la app (la prueba de derechos lo vigila).
- **Pruebas:** `test/camino-mirador.test.mjs` (los 14 monumentos, historia bilingüe y sol de los nuevos) y `scripts/qa-camino.mjs` (capturas a 390 y 1280 px).

## El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)
- **Pedido del dueño:** donde está la Biblia, un pastor con su rebaño que camina por un mapa 3D de Génesis a Apocalipsis, con plan de 6, 9 o 12 meses, ficha de estudio por libro y todo apuntando a Jesús; y que el mapa sea el de aquellos tiempos y diga cómo se llama hoy cada ciudad.
- **Dónde:** Biblia → tarjeta «El Camino de las Escrituras» → `#/biblia/camino` (`js/vistas/escrituras.js`). La «Ruta Biblia» de antes se queda igual.
- **Mapa** (`js/escrituras/mundo.js`, `geografia.js`, `data/mapa-escrituras.json`): costa real de Natural Earth; ríos (Nilo, Jordán, Éufrates, Tigris, Orontes), mar Muerto, mar de Galilea y sierras con trazo aproximado. 58 lugares con nombre antiguo y «hoy: …», y regiones y mares con los dos nombres (Ponto Euxino → mar Negro, Mar Grande → Mediterráneo).
- **Camino** (`sendero.js`, `scripts/datos/escrituras/camino.json`): cada libro tiene el lugar donde se abre y la ruta que se camina mientras se lee; el pastor avanza parejo con los capítulos. Lo andado queda en dorado. En el mar va en barca.
- **Plan** (`plan.js`): 1 189 capítulos repartidos en 183, 274 o 365 días, parejos por versículos. El avance es un solo número, así que cambiar de plan no pierde nada. Marcar el día da 10 de experiencia (una vez por día de lectura). Se guarda solo en el teléfono.
- **Lectura:** dentro de la misma pantalla, en español (RV1909), inglés (KJV o WEB) o lado a lado.
- **Fichas de estudio** (`scripts/datos/escrituras/fichas.json`): 13 libros en esta etapa (Génesis, Éxodo, Rut, Salmos, Isaías, Daniel, Miqueas, Mateo, Juan, Hechos, Romanos, Efesios, Apocalipsis). Cada una: contexto, tradición y cultura, palabras con su cadena Hebreo/Arameo → Griego → Español/English con el versículo traído de RV1909 y KJV, y «Todo apunta a Jesús» con referencias que se abren. Los otros 53 libros muestran su lugar, su ruta y la lectura, y avisan que la ficha llega después.
- **Aviso de internet e IA:** en cada ficha, en cada hoja de lugar y en la ayuda (regla permanente).
- **Piso de movimiento:** solo `transform` y `opacity`; hojas en 240 ms; con «reducir movimiento» el pastor llega de un salto y nada se mueve; con la pestaña oculta se pausa. Sin WebGL sale la lista de los 66 libros con su lugar y todo lo demás funciona.
- **Cambio compatible en el motor:** `crearCamara` acepta `zoomInicial` (el Camino por México no lo usa y queda igual).
- **Pruebas:** `test/escrituras.test.mjs` (13) y `scripts/qa-escrituras.mjs` (navegador real, 390 y 1280 px).
- **Pendiente:** que una persona con estudios bíblicos revise fichas y lugares (las fichas de los otros 53 libros llegaron en la segunda etapa, abajo).

## El Camino de las Escrituras, segunda etapa: las 66 fichas de estudio (dic 2026)
- **Pedido del dueño:** que los otros 53 libros tengan también su «Biblia de estudio» (contexto, tradición y cultura sin inventos, cadena Hebreo/Arameo → Griego → Español/English y cómo apunta a Jesús), con sana doctrina.
- **Qué hay ahora:** `scripts/datos/escrituras/fichas.json` trae **66 fichas**, una por libro, en el orden de la Biblia: 200 palabras con 316 eslabones en su idioma original. Cada nota de cultura lleva su cita bíblica; cada palabra está literal en su versículo de la RV1909 y de la KJV; «Todo apunta a Jesús» cita dónde lo dice el Nuevo Testamento. Donde el libro no nombra al Mesías (Abdías, Nahúm, Ester, Cantares), la ficha lo dice así y muestra su lugar en la historia, sin forzarlo. No se toma partido entre iglesias; la autoría se dice solo cuando el libro la dice (o como tradición).
- **Cómo se hicieron:** borrador por lotes con ayudantes de IA siguiendo una guía única, y después revisión ficha por ficha contra el texto: se corrigieron citas que no decían lo que la nota afirmaba, glosas sin respaldo y frases que tomaban partido. Siguen llevando el **aviso de internet e IA** y falta la lectura de una persona con estudios bíblicos.
- **Comprobación de los idiomas originales** (`scripts/verificar-originales.mjs`, nuevo): coteja cada palabra hebrea, aramea o griega con su versículo en el texto original (hebreo Westminster Leningrad, griego SBLGNT y Septuaginta de Rahlfs). `--bajar` trae las fuentes a `.originales/` (no se sube); sin argumentos comprueba las 66 fichas; con `libro.cap.v` muestra el versículo palabra por palabra. Las excepciones justificadas van en `originales-revisados.json`.
- **Manera de leer las palabras, pareja en las 66:** el griego se translitera siempre igual (χ → j, φ → f, ου → u, γ ante e/i → gu, sin rayas sobre las vocales) y el hebreo va sin apóstrofos, con el acento marcado. Se rehicieron también las 13 fichas de la primera etapa.
- **Arreglo que salió de la revisión:** el resaltado de la palabra dentro del versículo (`resaltar`, en `js/util.js`) no encontraba nombres con guion cuando la King James los escribe con raya corta («Eben–ezer», «Beth–lehem», «Jehovah–jireh»); ahora cualquier guion vale. Pasaba ya en tres fichas publicadas.
- **Pruebas:** `test/escrituras.test.mjs` exige las 66 fichas, que cada palabra **se resalte de verdad** en los dos idiomas, el orden de la cadena, el hebreo sin puntos y las letras sencillas; `scripts/qa-escrituras.mjs` abre la ficha de Levítico además de la de Génesis; barrido en navegador de las 66 fichas a 390 y 1280 px sin desbordes.
- **Peso:** `data/escrituras.json` pasa de 81 KB a 335 KB (se guarda en el teléfono con el resto de la app; sigue muy por debajo de la meta).
- **Pendiente:** revisión de una persona con estudios bíblicos; tercera etapa posible: más palabras por libro.

## Banco de rendimiento de la vista 360 y del mapa (dic 2026)

- **Qué es:** `scripts/qa-rendimiento-360.mjs` (`npm run qa:rendimiento-360`; `… mapa` mide solo el mapa; `… id,id` solo esas paradas). Sin IA. Abre cada «Mirar alrededor» a 390 px con la CPU frenada 4× (≈ teléfono modesto) y cuenta las llamadas de WebGL de verdad y los triángulos **por cuadro** (sombras incluidas), más cuánto tarda cada cuadro. También mide el mapa 3D caminando 5 s.
- **Topes:** 260 llamadas y 60 000 triángulos por cuadro en la vista 360, y ninguna escena más de 2,2× más lenta que la mediana. Si una se pasa, el script falla.
- **Resultado (dic 2026), 17 escenas:** entre 12 y 19 llamadas y de 5 500 (Cabo) a 11 300 triángulos (Yucatán y Palenque) por cuadro; todas a 60 cuadros/s de mediana (16,7 ms). El mapa caminando: 33 llamadas y unos 80 000 triángulos por cuadro, en el nivel de calidad 2, también a 60 de mediana.
- **Límite honesto:** el contenedor no tiene tarjeta de video (dibuja con swiftshader), así que los milisegundos sirven para comparar escenas entre sí, no como cifra de un teléfono. Las llamadas y los triángulos sí son exactos. La prueba en un teléfono real la hace el dueño.

## Reto de la vista 360 (dic 2026)

- **Qué es:** dentro de «Mirar alrededor» de los 14 monumentos hay un botón «Reto: 2 preguntas» (también en la postal, junto a la vista). Son preguntas bilingües de lo que se ve y de «Su historia», con la misma pantalla de las misiones. Al contestar bien, la explicación es el renglón de la historia donde está la respuesta.
- **Opcional, aparte del sello:** decisión del dueño (dic 2026). El sello sigue pidiendo las 3 misiones de siempre y nadie pierde lo que ya ganó. El reto da +3 XP por respuesta a la primera, solo la primera vez. Repetirlo puede volverlo «perfecto» (⭐) y eso nunca baja. Insignias nuevas: «Ojo de mirador» (el primero) y «Guía de monumentos» (todos).
- **Nada inventado:** las preguntas están en `scripts/datos/camino-mirador.json` (`reto`). El validador (`validarMirador`) exige que la respuesta correcta esté **literal** en el texto del lugar («Lo que ves» y «Su historia»), en los dos idiomas, y que ninguna opción equivocada aparezca ahí. La prueba revisa además que ninguna pregunta regale la respuesta.
- **Dónde se guarda:** `miradas` en el avance (`{ id: { fecha, perfecto } }`), en el teléfono y, si se entra con Google, con el resto del avance. No es un dato personal nuevo: el aviso de privacidad ya cubre «tu avance».
- **Pruebas:** `test/camino-reto.test.mjs` (datos, preguntas, XP, insignias, limpieza de lo guardado) y `scripts/qa-camino-reto.mjs` (`npm run qa:camino-reto`, navegador real a 390 y 1280).

## 16 playas nuevas en la vista 360 (dic 2026)

- **Qué hay:** 4 playas por zona como vistas extra de «Mirar alrededor» (botones junto a «Mirar alrededor (360°)»): **Puerto Vallarta** (Conchas Chinas, Camarones, Mismaloya, Las Ánimas), **Mazatlán** (Olas Altas, Norte, Gaviotas, Cerritos), **Manzanillo** (Las Brisas, San Pedrito, La Audiencia, Salagua; cuelgan de la parada de Colima) y **Nayarit** (Sayulita, San Pancho, Chacala, Las Islitas; cuelgan de Mexcaltitán).
- **Coordenadas de Google (Places):** salen de la búsqueda por tipo «playa» ordenada por popularidad; solo se usaron lugares con cientos de calificaciones. La fuente de cada una (`fuente`) es su enlace de Google Maps. Se descartaron las que Google devolvía sin calificaciones o agrupadas en un solo punto, y las que caían dentro del mar en el mapa (La Boquita).
- **Estero del Silencio** sigue sin coordenada: Google no lo reconoce (solo devuelve un «Manglar del Silencio» en otra zona de Veracruz) y no se inventa. **Playa Chichinit** ya tiene km con la coordenada que Google da para «Villas de Chichinit», en Rancho Playa, Papantla (Google no tiene la playa como lugar aparte).
- **El mar de cada playa:** antes toda vista extra miraba el mar de su parada; en Manzanillo (a más de 24 km de Comala) el mar caía al este. Ahora `posicionDePunto` (js/camino/mirador.js) ubica la playa en el mundo con su coordenada y el mar sale de la costa real del mapa; si el punto cae fuera de tierra, se usa la parada como antes. Lo vigila `test/camino-mirador.test.mjs`.
- **Pendiente:** Manzanillo e Isla de Mexcaltitán son paradas de otro lugar; si se quiere que Manzanillo, Sayulita o San Blas tengan su propia parada con sello, misiones y comida, es trabajo de contenido aparte.

## Paradas nuevas: Manzanillo y San Blas (dic 2026)

- **Qué hay:** dos destinos nuevos del Camino (49 en total, 69 paradas con la ruta), cada uno con sello, 3 cosas de comer, 3 palabras y 3 lugares naturales con coordenada de Google (`grupo-11.json`). Manzanillo (Colima): sopitos, ceviche y tacos de pescado; Laguna de las Garzas y las playas Las Brisas y San Pedrito. San Blas (Nayarit): pescado zarandeado, pan de plátano y tostadas de ceviche; La Tovara y las playas Las Islitas y Playa del Rey.
- **Las playas se mudaron:** las 4 de Manzanillo pasaron de Comala a su propia parada, y Las Islitas de Isla de Mexcaltitán a San Blas (que suma Matanchén, Aticama y Playa del Rey; Mexcaltitán se queda con 3).
- **Sayulita no es parada:** queda a unos 33 km de Puerto Vallarta y en el mapa los sellos se encimarían (el mínimo son 49 km, 2,6 unidades de mundo). Sigue como vista 360 dentro de Isla de Mexcaltitán.
- **El sello de San Blas va en la bahía de Matanchén** (21,50 N, −105,22 O), a unos 10 km del pueblo: el pueblo mismo queda a 45 km de Mexcaltitán y no cabía. Los lugares que se visitan siguen con su coordenada real.
- **Límite de destinos:** de 48 a 50 (`MAX_DESTINOS` en `scripts/validar-destinos.mjs` y pruebas).

## Paradas nuevas: La Manzanilla y Chamela (dic 2026)

- **Qué hay:** dos destinos más de la Costalegre de Jalisco (51 en total, 71 paradas con la ruta; `grupo-12.json`). La Manzanilla: pescado zarandeado, ceviche y camarones al mojo de ajo; Cocodrilario, Estero de Tenacatita y Boca de Iguanas. Chamela: tacos de pescado, aguachile y coco fresco; Bahía de Chamela, Reserva de la Biosfera Chamela-Cuixmala y Playa Punta Pérula. Sus lugares y playas (3 y 4) salen de Google Places.
- **Los sellos se acomodaron a la regla de 49 km:** el de La Manzanilla va un poco al sureste del pueblo (−104,75; 19,27) y el de Chamela hacia Pérula (−105,12; 19,62). Los lugares que se visitan conservan su coordenada real.
- **Quedaron fuera:** Barra de Navidad (43 km de Manzanillo), Guayabitos (42 km de Puerto Vallarta), Bucerías (17 km) y Troncones (24 km de Zihuatanejo) no caben en el mapa. Teacapán cabía, pero Google no da playas ni lugares con calificaciones ahí, y no se inventó.
- **Límite de destinos:** de 48 a 52.

## Pueblos ligeros en el mapa del Camino (dic 2026)

- **Qué hay:** una capa nueva de pueblos y playas (SPEC del Camino §11) para acercarse al «mundo abierto» que pidió el dueño. Son pines pequeños
  con su nombre de cerca y un aviso al tocarlos; no tienen sello ni misiones, así que no siguen la regla de 49 km de las paradas.
- **Primera tanda (19, coordenadas de Google Places):** Sayulita, Rincón de Guayabitos, Chacala, Jala y Compostela (Nayarit); Teacapán, Cosalá,
  El Rosario y Mocorito (Sinaloa); Yelapa, Tapalpa, Mascota, San Sebastián del Oeste, Talpa de Allende, Ajijic y Lagos de Moreno (Jalisco);
  Cuitzeo y Tacámbaro (Michoacán); Cuyutlán (Colima).
- **Quedaron fuera de esta tanda:** San Pancho (a 4 km de Sayulita), Barra de Navidad y Troncones (dentro del emblema de una parada), Pátzcuaro
  (ya es parada) y otros dos pueblos de Michoacán que también caían dentro del emblema de una parada.
- **Es dibujo:** los pines son ilustraciones hechas con código, no fotos.
- **Siguiente:** más pueblos y playas de todo el país (fase 2) y su contenido ligero por región (fase 3).

## Manejar, parte E: el mar, personas, en vivo abierto y pantalla horizontal (dic 2026)

- **Qué pidió el dueño:** lancha y moto acuática que vayan por el mar, que al jugar siempre se active el modo horizontal y que se vean en
  vivo las personas y los carros de quienes están jugando. Eligió «abierto para todos» (activado para todos, no solo quien lo encienda).
- **El mar** (`#/manejar/mar`, `js/manejo/mar.js` y `reglas-mar.js`): una bahía inventada con playa, muelle, faro, tres islas y rocas. La
  lancha y la moto acuática no tienen frenos (el agua las frena), derrapan suave, se mecen con las olas y dejan estela. Cerca de la playa el
  límite es 15 km/h. El «Reto de las boyas» es contra el reloj (9 puertas), sin rivales; el récord se guarda solo en el teléfono.
- **Personas** (`js/manejo/peatones.js`): 28 por ciudad (22 caminan por las banquetas y 6 platican en la plaza), en 6 variantes. No se les
  puede atropellar: se hacen a un lado. Pasar despacio junto a ellas suma puntos; pasar rápido los quita.
- **En vivo abierto** (`servidor/salas/README.md`): salas abiertas por lugar (ciudad, paseos, viajes y mar), hasta 8 personas, apodo al azar
  («Colibrí 27»), sin chat, con botón para dejar de ver a alguien y para jugar a solas. Las carreras siguen siendo por código con amigos.
  Subió la versión del aviso de privacidad (`VERSION_LEGAL` 2026-12-12): toda la gente lo vuelve a ver una vez.
- **Pantalla horizontal** (`js/manejo/horizontal.js`): al tocar «Empezar» en teléfono o tableta se intenta fijar la orientación (Android); si
  no se puede (iPhone), el juego se dibuja girado y la persona voltea el teléfono. La tarjeta de inicio se queda vertical. En computadora no cambia.
- **Límite que hay que vigilar:** el tope diario del plan gratis de Cloudflare. Las cifras exactas de Durable Objects no se pudieron volver a
  leer en su documentación el día del cambio (ver `servidor/salas/README.md`); si se llega al tope, cada quien juega a solas hasta el día siguiente.
- **Falta probar en teléfonos de verdad:** el giro en iPhone, el bloqueo de orientación en Android y dos personas en redes distintas.

## Manejar, parte F: mover el celular para girar y frases para cotorrear (dic 2026)

Spec: `docs/specs/SPEC-manejo-mar-en-vivo.md` §8.

- **Manejar moviendo el celular** (`js/manejo/inclinar.js`): el teléfono se inclina a los lados como volante. Viene activado en teléfonos y
  se apaga con su interruptor; el dedo sigue sirviendo y manda mientras toca. La lectura del sensor se queda en el teléfono.
- **Frases fijas:** botón 💬 con ocho frases que se eligen de una lista. Sigue sin haber chat ni dónde escribir; por la sala viaja solo la clave.
- El aviso de privacidad dice las dos cosas, **sin** subir `VERSION_LEGAL`: no se manda ni se guarda ningún dato nuevo de las personas.
- **Falta probar en teléfonos de verdad:** hacia qué lado gira al inclinar, en iPhone y en Android.

## Manejar, parte G: carreras en lancha (dic 2026)

Spec: `docs/specs/SPEC-manejo-mar-en-vivo.md` §9.

- Pista nueva **Regata de la Bahía** (`regata`) en el mar: circuito marcado con boyas, pórtico flotante con árbol de luces, dos vueltas
  contra tres lanchas o motos acuáticas. El catálogo de pistas pasa de 5 a 6.
- Se reúsan el mar, los rivales, el árbitro y las salas; no cambia el servidor ni lo que se manda (la sala ya aceptaba lancha y moto acuática).
- Botón «🏁 Carrera: Regata de la Bahía» en el panel del mar.

## Manejar, parte H: lugares nuevos — el pueblo mágico (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md`.

- El modo «Ciudad» se llama ahora **«Pasear»** y trae una lista de lugares: la ciudad y el **Pueblo mágico** (`#/manejar/mundo/pueblo`).
- El pueblo sale del generador de la ciudad con `estilo: 'pueblo'`. Tiene calles empedradas, cero semáforos (todo es ALTO) y límites de 30
  y 40 km/h. Sus casas son de 1 o 2 pisos con tejas y bugambilias, con faroles y papel picado sobre las calles, y la sierra queda alrededor.
- Se puede jugar con amigos y en las salas abiertas, con cupo de paseo. No cambia lo que se manda al servidor.
- Siguen, en PR aparte: carretera de montaña, desierto y dunas, malecón de playa.

## Manejar, parte I: lugares nuevos — la carretera de montaña (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §3.

- En «Pasear» hay un tercer lugar: la **Carretera de montaña** (`#/manejar/mundo/montana`). Son 2,7 km de sierra con curvas a 40 y 60 km/h,
  pinos, cerros pegados al camino, defensas metálicas, una caseta, un túnel de 110 m, dos miradores y neblina ligera. Termina en la entrada
  del Pueblo mágico.
- Sale de `crearCarretera` con `estilo: 'montana'`. Las demás carreteras quedan idénticas.
- La física de choques descarta primero las cajas lejanas, y los choques dan lo mismo que antes.
- Las descripciones de los botones de lugar se acortaron para que la lista quepa en celular.

## Manejar, parte J: lugares nuevos — desierto y dunas (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §4.

- En «Pasear» hay un cuarto lugar: **Desierto y dunas** (`#/manejar/mundo/desierto`). Son 3,2 km de desierto con rectas largas, curvas suaves,
  sahuaros, una caseta, un parador con palapa a la derecha y una zona de dunas donde el viento sube arena al camino (50 km/h, estacas amarillas
  en la orilla). Termina en «La bahía»; por ahora el botón de llegada lleva a pasear por la ciudad, y cuando exista el malecón llevará ahí.
- Sale de `crearCarretera` con `estilo: 'desierto'`. Las carreteras de siempre y la de montaña quedan idénticas.
- La vista arma las carreteras del catálogo desde una sola tabla (`RUTAS_LUGAR`): de dónde a dónde van, el botón de llegada y sus textos.
- En el desierto el horizonte se ve más lejos y con tono de arena.

## Manejar, parte J: lugares nuevos — malecón de playa (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §5.

- En «Pasear» hay un quinto lugar: **Malecón de playa** (`#/manejar/mundo/malecon`). Son 2,2 km de avenida junto al mar a 40 km/h, con un paseo de
  palmas, faroles y bancas, un pretil que detiene el carro, la playa con sombrillas, casas de colores y tres hoteles enfrente, cuatro cruces
  peatonales con un tope de cada lado y su señal de peatones, un muelle con lanchas y un faro al final. Va de «La bahía» a «Punta del Faro».
- Lo que enseña: en la ciudad junto al mar se va a 40 y en cada cruce se baja despacito y se deja pasar a la gente (los topes lo recuerdan).
- Sale de `crearCarretera` con `estilo: 'malecon'`; no tiene caseta. Las demás carreteras quedan idénticas.
- Los lugares quedan encadenados: al llegar a la bahía (desierto) el botón dice «Seguir por el malecón», y al llegar a Punta del Faro, «Subirte a
  una lancha» lleva al mar.
- En el malecón el horizonte toma un tono azul claro de brisa.
- Con esto quedan hechos los cuatro lugares que se eligieron: pueblo mágico, carretera de montaña, desierto y dunas, y malecón de playa.

## Manejar, parte J: personas en el malecón (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §5 («Personas del malecón»).

- En el malecón ya hay gente: 26 personas pasean por el paseo y por la banqueta de enfrente, y 6 cruzan la calle por las cebras.
- La enseñanza: si alguien va cruzando, el carro espera a que llegue a la banqueta. Si esperas, te saluda y te da las gracias (+1 punto); si te metes
  a la cebra, un aviso amable explica por qué (−5). Los carros de la computadora también se paran en la raya.
- Por cortesía, quien ya esperó pasa primero: nadie se queda atorado frente a la cebra.
- Son de adorno y de cada teléfono: no viajan por internet ni se guardan. Las personas de la ciudad no cambian.

## Manejar, parte J: carreras en vivo (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §7.

- Cada pista tiene su carrera en vivo: se entra a **correr** (te anotas en la fila) o a **solo ver**, con un apodo al azar.
- Sale sola a los 20 s o en cuanto se llena la parrilla; los demás esperan la siguiente. Si nadie más llega, corres contra los rivales de la app.
- Quien mira ve la carrera detrás de quien va adelante y puede cambiar a otra persona. Al terminar, todos ven las llegadas.
- Tablero «Carreras en vivo» arriba de la tarjeta de Carreras, con cuántos corren y miran en cada pista.
- El aviso de privacidad sube a la versión `2026-12-12.2`: ahora también viaja si corres o miras y tu tiempo de carrera (se borra al salir todos).

## Manejar, parte K: aventón (dic 2026)

Spec: `docs/specs/SPEC-manejo-aventon.md`.

- En las salas de paseo (ciudad, pueblos, viajes, mar y salas con código que no son de pista), al estar parada junto a otra persona sale
  **«Pedir aventón a…»**. A la otra le llega «… quiere subirse a tu carro» con **«Sí, súbete»** y **«Ahora no»** (a los 15 s es «ahora no»).
- Si acepta, te subes: la cámara la sigue, tu tablero marca su velocidad, se dibuja tu figura en su asiento y tu carro se queda estacionado.
  Con **«Bajarme»** (o si quien maneja te baja) tu carro te alcanza a un lado del suyo.
- Asientos: deportivo 3, moto 1, lancha 3, moto acuática 1. En las carreras no hay aventón.
- Si ocultaste a alguien, sus solicitudes se contestan «ahora no» solas.
- El aviso de privacidad sube a la versión `2026-12-12.3`: ahora también se comparte con quién vas de pasajera (y se agregó en inglés la
  frase de las carreras en vivo, que faltaba).


## Manejar, parte L: comer y turistear (dic 2026)

Spec: `docs/specs/SPEC-manejo-paradas.md`.

- Puestos y miradores en los lugares del juego: en la plaza de la ciudad, puesto de tacos, dulcería y el templo; en el pueblo, fonda del
  mercado, dulcería y templo; en la sierra, los dos miradores; en el desierto, la fonda del parador; en el malecón, mariscos y el muelle.
- Al orillarte junto a uno y casi parar sale **«Bajarse a comer»** o **«Bajarse a mirar»**. Granma comenta; el menú enseña cada platillo
  en los dos idiomas con sus palabras y lleva a su receta; los miradores dejan palabras para aprender.
- En línea, **«En la mesa contigo»** muestra a quienes están junto a la parada (sin mandar nada nuevo).
- **Foto del recuerdo**: una postal con marco, el lugar y la fecha que se queda en el teléfono; se puede guardar o compartir.
- Con la hoja abierta el carro no avanza. Sin datos nuevos de las personas: no cambia el aviso de privacidad.

## Manejar, parte M: hablar en vivo por voz (dic 2026)

Spec: `docs/specs/SPEC-manejo-voz.md`. Aprobado por el dueño: también con desconocidos, siempre con solicitud, con colgar, bloquear y
reportar, y solo para mayores de 18 en las salas abiertas.

- En la lista de quién está, **🎙️** junto a cada persona: se pide hablar y la otra persona decide (**Aceptar**, **Ahora no** o
  **Bloquear**). En la llamada: **Silenciar**, **Colgar** y **Reportar** (con confirmación). Llamadas solo de dos.
- Con familia y amigos (sala con código) viene encendido y se puede apagar; en las salas abiertas viene apagado y para encenderlo se
  pregunta si tiene 18 años o más.
- La voz va de teléfono a teléfono por el relevo TURN de Cloudflare (nadie ve la dirección de internet de nadie) y **nadie la graba**.
  Con dos reportes de personas distintas que hablaron con ella o recibieron su solicitud, esa persona ya no puede hablar en esa sala. Todo se olvida al salir.
  Una revisión de seguridad agregó el apartado mientras llegan las credenciales, el tope de 30 llamadas por sala por hora, credenciales de 1 h y un filtro
  más estricto de la señal (solo audio y relevo).
- **Datos nuevos**: el aviso de privacidad sube a la versión `2026-12-12.4` (sección «Hablar en vivo en Manejar», «Tu voz», «Niñas y
  niños», «Con quién se comparten») y los términos agregan «Hablar en vivo». También `docs/DERECHOS-Y-LICENCIAS.md` y `CLAUDE.md`.

## Manejar, parte N: ir en caravana (dic 2026)

Spec: `docs/specs/SPEC-manejo-caravana.md`. Pedido del dueño: «Sigue caravana».

- **«🚗 Caravana»** junto a los saludos abre **«¿A dónde vamos?»** con las paradas del lugar y su distancia. Al elegir una, guías la caravana.
- A las demás les llega **«{apodo} arma una caravana a 🌮 Puesto de tacos. ¿La sigues?»** (Seguir / Ahora no). También se puede seguir
  desde la hoja.
- En el camino: barra arriba con una **flecha** hacia el destino, los metros, **quién va adelante** («vas 2.º de 3») y un banderín en el
  destino. Al llegar, «¡Llegaste!» y «¡Llegó toda la caravana!».
- Quien guía cambia el destino, quita a alguien o la termina; quien sigue la deja cuando quiere. Quien va de pasajera va en la de quien maneja.
- Solo donde hay paradas; nunca en carreras ni en el mar.
- **Datos nuevos**: a qué parada va y quién sigue a quién (por número, en la memoria de la sala). El aviso de privacidad sube a la versión
  `2026-12-13.1` (sección «Manejar con otras personas» y el resumen). También `docs/DERECHOS-Y-LICENCIAS.md`, `servidor/salas/README.md`
  y `CLAUDE.md`.

## Manejar, parte O: mandados de Granma (dic 2026)

Spec: `docs/specs/SPEC-manejo-mandados.md`. Pedido del dueño: «Sigue con los mandados de Granma».

- **«📦 Mandados de Granma»** arriba al centro abre la lista de encargos del lugar (16 en total, dos por tipo de parada): tortillas para
  los tacos, leche para la dulcería, una cobija para el mirador, la red para el muelle…
- Con un mandado en curso: barra con **flecha** hacia la parada, los metros y un banderín «📦». Al orillarse, **«📦 Entregar»** (le gana al
  «Bajarse a comer» de esa parada).
- Al entregar: gracias de Granma, 2 palabras en los dos idiomas y una pregunta de 3 opciones; con la buena, **«¡Mandado cumplido! +10 XP»**
  (solo la primera vez) y, si tiene, la receta del platillo.
- La caravana marca con «📦 tu mandado» la parada del encargo. En línea se ve quién llegó contigo.
- Solo donde hay paradas; nunca en carreras ni en el mar.
- **Sin datos nuevos**: lo cumplido se guarda en el teléfono con el avance. El aviso de privacidad no cambia.

## Manejar, parte P: pasaporte de viaje de Granma (dic 2026)

Spec: `docs/specs/SPEC-manejo-pasaporte.md`. Pedido del dueño: «Sigue con el pasaporte de viaje de Granma».

- Pantalla nueva **`#/pasaporte`** («📘 Mi pasaporte de viaje», desde Manejar, la llegada de un viaje y el perfil).
- Sellos de **lugares** (6, al manejar ahí), **paradas** (8, al bajarse), **mandados** (16), **platillos probados** (con su receta) y
  **viajes por carretera**. Quien ya manejaba no empieza en cero: se deduce lo que se pueda del avance de antes.
- **6 insignias del camino** con barra de avance y **palabras que juntaste**, con un repaso de 5 preguntas (Granma anima, sin XP).
- Un sello nuevo se estampa una vez (240 ms); con «reducir movimiento», ya puesto.
- Con la hoja de una parada abierta, la caravana y los mandados de arriba se esconden (antes se le encimaban).
- **Sin datos nuevos**: todo vive en el teléfono con el avance. El aviso de privacidad no cambia.

## Manejar, parte Q: hora del día y clima (dic 2026)

Spec: `docs/specs/SPEC-manejo-hora-clima.md`. Pedido del dueño: «Siguiente», tomado como la opción que seguía en la lista: atardecer,
noche con faroles y luces de los carros, y lluvia ligera, con un comentario de Granma.

- En el panel de Manejar: **Hora del día** (Como afuera, Mañana, Atardecer, Noche) y **Clima** (Despejado, Lluvia ligera). La escena cambia
  al momento, detrás del panel. «Como afuera» ahora usa el reloj del teléfono las 24 horas (antes se quedaba siempre de día).
- **De noche** brillan los faroles y postes del mundo (ciudad, pueblo, malecón, la entrada al pueblo, el túnel y las pistas) con su círculo
  de luz en el piso, y cada vehículo prende faros, calaveras y alumbra enfrente. Al atardecer se empiezan a prender.
- **Con lluvia** el cielo se pone gris, se ve menos lejos (en la sierra, más neblina) y caen gotas encima del 3D; con «reducir movimiento»
  las gotas se quedan quietas y con la pestaña oculta no se dibujan.
- **Granma** lo comenta en el panel y al empezar (después del sello del pasaporte), con «mijo» o «mija».
- **Sin datos nuevos**: la hora y el clima elegidos se guardan en el teléfono; el clima no se consulta en internet. El aviso de privacidad
  no cambia.

## Manejar, parte R: zona arqueológica (dic 2026)

Spec: `docs/specs/SPEC-manejo-lugares.md` §5 bis. Pedido del dueño: «Siguiente», con la opción de un lugar nuevo para manejar; eligió la
**zona arqueológica**.

- Lugar nuevo en «Pasear»: **Zona arqueológica** (`#/manejar/mundo/arqueologica`), de El valle a Las pirámides: 2,6 km entre milpas y magueyes,
  caseta, y en la entrada un estacionamiento con **mercado de artesanías** y **mirador**, un arco de piedra y **dos pirámides escalonadas**
  inventadas (la grande al fondo de una plaza de losas y la chica a la izquierda). Al llegar se puede seguir paseando por el pueblo mágico.
- **Inventada y dicha así**: la tarjeta de inicio dice que es una zona arqueológica dibujada con código, no ninguna real. Granma habla con
  respeto de las piedras antiguas; nada de sacrificios, guerras ni nada que asuste.
- **Paradas nuevas** para bajarse a mirar: «Mirador de las pirámides» y «Mercado de artesanías», cada una con 4 palabras; **4 mandados
  nuevos** (hilo de colores, palma seca, sombreros y un mapa: 20 en total). El pasaporte cuenta el lugar y las paradas, y sus insignias ya
  dicen las metas reales («Maneja en los 7 lugares», «Bájate en los 5 lugares para mirar», «Cumple los 20 mandados»).
- En línea es un lugar más (salas con código y en vivo abierto), con lo mismo de siempre: **no se agregan datos** de las personas y el aviso de
  privacidad no cambia.

## Manejar, parte V: las maquinitas de la Dulcería (dic 2026)

Spec: `docs/specs/SPEC-manejo-maquinitas.md`. Pedido del dueño: «que puedan jugar maquinitas y existan 3 juegos diferentes… interesantes, dinámicos y
didácticos»; eligió que vayan en la Dulcería, con al menos 2 maquinitas, y que cada partida cueste $1 del domingo.

- Junto a la Dulcería (ciudad y pueblo) hay **tres maquinitas** en 3D (una por juego), y en su hoja la sección «🕹️ Maquinitas» con tres juegos para aprender
  palabras en los dos idiomas: **La canasta de Granma**, **Carrerita de palabras** y **Chapulines saltarines**.
- Cada partida cuesta una ficha de $1 del domingo; si la alcancía está vacía, Granma regala una ficha al día. Ganar da puntos y mejor marca, nunca
  dinero. Se guarda con el avance, en el teléfono; no cambia el aviso de privacidad.
- Los gabinetes siguen la forma de la foto de arcade que mandó el dueño (marquesina iluminada, pantalla inclinada, tablero con dos palancas,
  costados ilustrados), cada uno con la serigrafía de su propio juego hecha con formas propias; la foto fue solo referencia y no se copia su arte.

## Manejar, parte U bis: comprar dulces con el domingo (dic 2026)

Pedido del dueño: «que con el domingo se puedan comprar dulces en la dulcería».

- En la **Dulcería** (ciudad y pueblo) hay seis dulces mexicanos para comprar con la alcancía: alegría, palanqueta, jamoncillo, dulce de tamarindo,
  obleas y ate, de $1 a $3. Al comprar baja la alcancía y el dulce va a «Tu bolsita»; si no alcanza, Granma dice cuánto falta, sin cobrar. Cada dulce
  enseña una palabra y hay dos frases para comprar en la tienda. Detalle en `docs/specs/SPEC-manejo-paradas.md`.
- Son monedas de juego: no hay dinero de verdad ni datos nuevos de las personas (la bolsita se guarda con el avance, en el teléfono), así que no
  cambia el aviso de privacidad.

## Manejar, parte U: el domingo de Granma y canciones movidas (dic 2026)

Pedido del dueño: «agrega canciones más divertidas, movidas, mexicanas o hasta en inglés, que estén libres (dominio público), y que la abuelita dé
domingo por los mandados y se explique esa tradición de que los abuelos daban domingo».

- **El domingo:** al cumplir un mandado, Granma te da tu «domingo» (monedas de juego: **$5 la primera vez** de cada mandado, **$2 si lo repites**) y
  va a tu **alcancía**, que se ve en la entrega y en la lista de mandados. La primera vez cuenta la tradición, abierta: en México se le dice «domingo» al
  dinerito que se da a los niños cada semana porque se acostumbraba darlo ese día (así lo registra el Diccionario de la lengua española de la RAE, y
  la app lo cita). Después se puede volver a leer en «¿Por qué se llama «domingo»?», con tres palabras (domingo / allowance, alcancía / piggy bank,
  monedas / coins). Son monedas de juego: no se compran ni se gastan fuera del juego (desde la parte U bis se gastan en la Dulcería), y se guardan con el avance, en el teléfono.
- **Canciones:** entran **The Entertainer** (Scott Joplin, murió en 1917), **Can-can** (Jacques Offenbach, murió en 1880), **She’ll Be Coming ’Round the
  Mountain** y **Skip to My Lou** (tradicionales de Estados Unidos, sin autor conocido), en la Radio de Granma y en la Fiesta. Mexicanas no se hallaron
  más que se puedan usar: Las Chiapanecas sigue protegida y la Marcha de Zacatecas no tiene una transcripción que cotejar. Detalle en
  `docs/DERECHOS-Y-LICENCIAS.md`.

## Radio de Granma: canciones tradicionales para manejar (dic 2026)

Pedido del dueño: «busca más canciones de dominio público mexicanas, pero que estén chidas para conducir, y agrégalas».

- Entran **La Cucaracha** (estrofa y coro, con trompeta) y **La Bamba** (la melodía cantada, con arpa jarocha), en la Radio de Granma y en la Fiesta.
  Son música tradicional sin autor conocido: solo la melodía, con bajo y acordes propios y sin letras. Cada una coincide con dos o tres transcripciones
  públicas. La Bamba entró con el «sí» expreso del dueño (raíz afromexicana) y sin el arreglo de 1958.
- No entraron la Marcha de Zacatecas (no hay transcripción pública que cotejar), La Raspa (tampoco) ni La Adelita (autoría discutida; el dueño decidió
  dejarla fuera). Detalle en `docs/DERECHOS-Y-LICENCIAS.md`.
- Las tonadas tradicionales llevan `tradicional: true` y su crédito dice «sin autor conocido»; la prueba de la Fiesta lo exige.

## Manejar, parte T: la Radio de Granma (dic 2026)

Spec: `docs/specs/SPEC-manejo-radio.md`. Pedido del dueño: «Si dale siguiente paso»; se tomó la siguiente opción de la lista, la **Radio de Granma**.

- Botón **📻** en «Manejar» (no en las carreras): música de fondo bajita con las tonadas de la app, y Granma de locutora (presenta cada canción y
  cada tercera cuenta una cosita). **⏭** pasa a la siguiente; también cambian solas.
- Se calla con la pestaña oculta y durante una llamada de voz; se apaga si se apaga el sonido de la app (🔇). Si no puede sonar, Granma lo dice.
- Sin movimiento (el botón prendido solo cambia de color). No se guarda ni se manda nada.

## Manejar, parte S ter: álbum de postales de los recorridos (dic 2026)

Spec: `docs/specs/SPEC-manejo-recorrido.md` §8. Pedido del dueño: «Siguiente»; eligió el **álbum de postales** («cada recorrido terminado deja una
postal ilustrada con la cosita de Granma, para coleccionar en el pasaporte»).

- Cada recorrido terminado deja una **postal**. Al frente lleva un paisaje dibujado con código, con sus lugares unidos por la carretera, el timbre
  y el matasellos con el día. Al reverso va la despedida de Granma, «Para: mijo/mija» y las palabras del recorrido. «Voltear la postal» la gira.
- Sale en la hoja final del recorrido y en la sección nueva **«📮 Álbum de postales»** del pasaporte, donde se abre en grande.
- Se guarda en el teléfono el día en que se terminó cada recorrido por primera vez (`S.manejo.recorridos.fechas`). No se manda nada a ningún servidor.
- El giro es solo `transform` (300 ms) y con «reducir movimiento» cambia de cara al instante.

## Manejar, parte S bis: más recorridos de Granma (dic 2026)

Spec: `docs/specs/SPEC-manejo-recorrido.md`. Pedido del dueño: «Que más sigue?» y eligió **«Más recorridos»** («recorridos nuevos de tres
lugares (por ejemplo, sierra → pueblo → malecón) con más cositas de Granma»).

- Tres recorridos nuevos, para un total de 6: **De la sierra al mar** (montaña → pueblo → malecón), **Del desierto a las pirámides**
  (desierto → zona arqueológica → pueblo) y **La gran vuelta** (ciudad → montaña → desierto → malecón, 4 tramos).
- 10 cositas nuevas de Granma (recuerdos suyos, sin datos de historia) con 10 palabras nuevas que no se repiten entre recorridos.
- La insignia «De paseo con Granma» ahora pide los 6. No cambia el código de la vista: la barra y la llegada ya llevaban al siguiente lugar
  aunque la carretera no terminara ahí. Nueva prueba que hace cada recorrido de punta a punta.
- Nada nuevo sale del teléfono.

## Manejar, parte S: recorridos guiados de Granma (dic 2026)

Spec: `docs/specs/SPEC-manejo-recorrido.md`. Pedido del dueño: «Siguiente»; eligió el **recorrido guiado de Granma** («un viaje que une varios
lugares seguidos (valle → zona → pueblo) con Granma contando cositas en cada parada»).

- **«🧭 Recorridos de Granma»** en el panel de inicio de Manejar, con 3 recorridos de dos tramos: del valle al pueblo (zona arqueológica →
  pueblo mágico), de la sierra a la plaza (montaña → pueblo) y del desierto al mar (desierto → malecón).
- En cada parada del tramo, Granma cuenta una **cosita**, un recuerdo suyo, y deja una palabra en los dos idiomas. La barra de arriba palomea
  las paradas y, con el tramo listo, lleva al siguiente lugar; ahí el recorrido sigue solo. La llegada de la carretera hace lo mismo o, si
  faltó bajarse, ofrece «Otra vuelta» (el árbitro de la carretera ahora tiene `reiniciar()`).
- Al terminar: despedida de Granma, las palabras del recorrido y +20 XP la primera vez. El pasaporte suma un sello por recorrido y la
  insignia **«De paseo con Granma»** (7 insignias).
- Granma habla por turnos en el aviso: el comentario del clima y la presentación del tramo esperan a que se quite el sello o el letrero.
- Con la llegada o el panel de inicio abiertos, la barra, el mandado y la caravana de arriba se ocultan para no encimarse.
- Avance **solo en el teléfono** (`S.manejo.recorridos`): no se manda nada nuevo a ningún servidor.

## Manejar, parte V bis: jugar acercándote a la maquinita (dic 2026)

Spec: `docs/specs/SPEC-manejo-maquinitas.md` §1. Pedido del dueño: «Que se pueda jugar acercándote a la maquinita».

- Frente a cada uno de los tres gabinetes, casi parado, sale «🕹️ Jugar: <juego>» con el juego de ese gabinete; abre la maquinita directo, sin bajarse a
  la Dulcería. Mientras se juega no se maneja; al salir se vuelve al camino. La ficha cuesta lo mismo ($1 del domingo o el regalo de Granma).
- De cerca flota el letrero «🕹️ Maquinitas». No guarda datos nuevos.

## Manejar, parte W: «¡Arma el taco!» en el Puesto de tacos (dic 2026)

Spec: `docs/specs/SPEC-manejo-taquero.md`. Pedido del dueño: «En el Puesto de tacos, un juego donde alguien te pide su taco en inglés o español
(«sin cebolla, con salsa verde») y tú lo armas. Cuesta $1 del domingo, como las maquinitas.»

- La hoja del Puesto de tacos trae «🌮 ¡Arma el taco!». Llega un cliente, pide su taco en el idioma que se aprende y se arma tocando la carne, lo
  de encima, la salsa y cuántos; «Entregar» da puntos si está bien, o el cliente dice qué cambiar con la palabra. 90 s y 3 clientes de paciencia.
- Misma ficha que las maquinitas ($1 del domingo o el regalo de Granma) y mejor marca en `manejo.maquinitas.records.taquero`. Solo en el
  teléfono: no guarda datos nuevos de las personas.

## Manejar, parte X: «La lotería del marchante» en la Fonda del mercado (dic 2026)

Spec: `docs/specs/SPEC-manejo-marchante.md`. Pedido del dueño: «En el Mercado del pueblo, el marchante canta lo que vende en los dos idiomas y tú
lo encuentras en el puesto, como una lotería rápida.»

- La hoja de la Fonda del mercado trae «🎴 La lotería del marchante». El marchante canta una carta en el idioma que se aprende (y la dice con la
  voz del dispositivo si la voz está encendida); se toca en la tabla de 3×3 para ponerle su frijolito, o «No lo tengo» si no está. Tres en línea
  dan más puntos y la tabla llena es ¡Lotería! con tabla nueva. 90 s, sin vidas; si te equivocas, el marchante dice cuál tocaste y cuál cantó.
- 16 productos del mercado con dibujos propios en SVG. Misma ficha que las maquinitas ($1 del domingo o el regalo de Granma) y mejor marca en
  `manejo.maquinitas.records.marchante`. Solo en el teléfono: no guarda datos nuevos de las personas.

## Manejar, parte Y: «Brincos por el mandado», la cuarta maquinita (dic 2026)

Spec: `docs/specs/SPEC-manejo-brincos.md`. Pedido del dueño: un juego de saltar plataformas; eligió que vaya en las maquinitas de la Dulcería y
que se publique primero para probarlo antes de hacer el de acción («Espantar traviesos»).

- Juego propio de plataformas (no copia nombre, personajes, arte, música ni niveles de otro juego): Granma te da una lista de tres cosas en el
  idioma que se aprende; corres y brincas por tres mundos (El pueblo, La milpa y La feria), agarras solo lo de la lista y llegas a su puerta.
  Tres corazones; pican los nopales, estorban las gallinas (si les caes encima te avientan más alto) y las zanjas te regresan al banderín.
- Cuarto gabinete en la Dulcería (morado) y cuarta entrada en `JUEGOS` con `propia: true` (trae su propia pantalla, `manejo-brincos.js`). Misma
  ficha que las demás y mejor marca en `manejo.maquinitas.records.brincos`. Solo en el teléfono: no guarda datos nuevos de las personas.
- Mandos: ◀ ▶ y botón de brincar en la pantalla; flechas o A y D, y barra en computadora. Con «reducir movimiento» nada flota ni se desliza.
- Pruebas: `test/manejo-brincos.test.mjs` (un ayudante termina los tres mundos y cada cosa se alcanza con un brinco) y
  `scripts/qa-manejo-brincos.mjs` (390 girado y 1280).

## Manejar, parte Z: «¡Fuera, traviesos!», la quinta maquinita (dic 2026)

Spec: `docs/specs/SPEC-manejo-traviesos.md`. Pedido del dueño: un juego de avanzar hacia delante con varias historias; se acordó que fuera propio
y sin soldados, armas ni guerra, y eligió el tema «Espantar traviesos» en las maquinitas de la Dulcería.

- Juego propio de acción (no copia nombre, personajes, arte, música ni niveles de otro juego): corres y lanzas granitos de maíz cerca de los
  animalitos que se llevan la comida; se asustan, sueltan lo que traían y se van. Nadie sale lastimado. Tres historias con su cuento de Granma:
  los cuervos de la milpa, los ratoncitos del mercado y los mapaches de la fiesta; cada una termina con el más travieso (el cuervo mayor, el
  ratón más veloz y el mapache goloso).
- Se aprende al jugar: antes de cada historia salen sus seis cosas en el idioma que se aprende, y cada cosa recuperada dice su nombre en los dos
  idiomas con su dibujo. A las gallinas de la casa no se les avienta nada (el granito se apunta solo y nunca a ellas).
- Quinto gabinete en la Dulcería (color barro) y quinta entrada en `JUEGOS` con `propia: true` (`manejo-traviesos.js`). Misma ficha que las demás
  y mejor marca en `manejo.maquinitas.records.traviesos`. Solo en el teléfono: no guarda datos nuevos de las personas.
- Mandos: ◀ ▶, ⤒ brincar y 🌽 lanzar en la pantalla; flechas o A y D, barra y X en computadora. Con «reducir movimiento» nada aletea, flota ni se
  desliza.
- Pruebas: `test/manejo-traviesos.test.mjs` (16; un ayudante termina las tres historias) y `scripts/qa-manejo-traviesos.mjs` (390 girado y 1280).

## Manejar, parte AA: «El memorama de Granma», la sexta maquinita (dic 2026)

- Memorama propio para aprender las palabras del mercado en los dos idiomas (no copia nombre, cartas ni arte de otro juego): se voltean dos
  cartas y, si son pareja, se quedan. Tres rondas que van subiendo: con dibujos (6 parejas), dibujo y palabra (8) y puras palabras, español
  con inglés (8). Aquí nadie pierde y no hay prisa: sin corazones ni reloj.
- Se aprende al jugar: cada pareja dice su palabra en los dos idiomas con su dibujo y se oye en el idioma que se aprende; entre las tres
  rondas salen los 16 productos del mercado y al final se repasan.
- Los puntos premian la memoria: pareja +10, seguidas +5, bono de la ronda (30 menos 3 por cada carta ya vista que se voltea sin ser; explorar
  cartas nuevas nunca resta) y +10 sin usar el ojito (👀, una vez por ronda destapa todas un momento).
- Sexto gabinete en la Dulcería (turquesa) y sexta entrada en `JUEGOS` con `propia: true` (`manejo-memorama.js`). Misma ficha que las demás y
  mejor marca en `manejo.maquinitas.records.memorama`. Solo en el teléfono: no guarda datos nuevos de las personas.
- Las cartas son botones de verdad: se juega con el dedo, el ratón, el teclado (flechas y Enter) y con lector de pantalla. Con «reducir
  movimiento» la carta no gira: cambia de cara al instante.
- Pruebas: `test/manejo-memorama.test.mjs` (12; un ayudante que juega de memoria termina sin descuidos) y `scripts/qa-manejo-memorama.mjs`
  (390 girado y 1280).

## Manejar, parte AB: «La pesca del muelle», el juego de El muelle del malecón (dic 2026)

Spec: `docs/specs/SPEC-manejo-pesca.md`. Pedido del dueño: «Va, el siguiente juego»; de las opciones eligió «Pesca en el malecón».

- Juego propio de pescar con tino (no copia nombre, personajes ni arte de otro juego): los peces nadan en tres alturas, Granma pide uno en el
  idioma que se aprende y se toca el agua a esa altura para soltar el anzuelo cuando va pasando. Tres rondas que van subiendo: colores
  (6 peces), números del 1 al 10 (6) y color con número (8). Aquí nadie pierde y no hay prisa: sin corazones ni reloj, y al final los peces
  regresan al agua.
- Se aprende al jugar: el pedido se lee (y se oye, con la voz encendida) completo: «Catch the blue fish number seven». Cada pez que sale,
  sea o no el pedido, dice su nombre en los dos idiomas; a los dos equivocados sale la pista sola en tu idioma. Los colores ya salían en los
  chapulines; los números son nuevos.
- Los puntos premian el tino: pez +10, seguidos +5, bono de la ronda (30 menos 5 por cada pez equivocado; el anzuelo vacío no resta) y +10 sin
  pedir la pista (💡).
- Va en la hoja de **El muelle** del malecón (parada de «vista», que no tenía juego), con la misma ficha de $1 y mejor marca en
  `manejo.maquinitas.records.pesca`. Solo en el teléfono: no guarda datos nuevos de las personas.
- El agua son tres botones de verdad: se juega con el dedo, el ratón o el teclado (1, 2 y 3, o flechas y Enter). Con «reducir movimiento» los
  peces nadan más despacio, no menean la cola y el anzuelo no viaja. Límite dicho en la spec: es un juego de tino visual y de colores, así
  que con lector de pantalla no se puede jugar completo.
- Pruebas: `test/manejo-pesca.test.mjs` (13; un ayudante que sabe termina con 405 puntos y ningún error) y `scripts/qa-manejo-pesca.mjs`
  (390 girado y 1280).

## Manejar, parte AC: «¡Dale a la piñata!», el juego de El templo de la plaza (dic 2026)

Spec: `docs/specs/SPEC-manejo-pinata.md`. Pedido del dueño: «Hace rato me dijiste de un juego donde se le pegaba a la piñata».

- Juego propio de tino (no copia nombre, personajes ni arte de otro juego): la piñata se mece y se le da con el palo cuando pasa por en medio;
  con cada golpe suena un pedacito del canto de siempre en los dos idiomas. Tres piñatas que van subiendo: la estrella (4 golpes), el burrito (5)
  y la olla de barro (6). Aquí no se tapan los ojos, nadie pierde y no hay prisa: sin corazones ni reloj.
- Al romperse caen cinco dulces y Granma pide tres por su nombre, en el idioma que se aprende («Grab the peanut»). Se aprenden ocho palabras
  (caramelo, paleta, cacahuate, caña, jícama, tejocote, naranja y chocolate). El dulce que no era se nombra («Ese es el cacahuate, mijo. Yo quiero
  la paleta.») y a los dos equivocados sale la pista sola en tu idioma.
- Un palazo que no da no resta: Granma dice si fue antes o después y anima. Los puntos premian el tino: golpe +10, seguidos +5, dulce +15, bono
  de la piñata (30 menos 5 por error) y +10 sin pedir la pista (💡). Máximo 465.
- Va en la hoja de **El templo de la plaza** del pueblo (parada de «vista», que no tenía juego), con la misma ficha de $1 y mejor marca en
  `manejo.maquinitas.records.pinata`. Solo en el teléfono: no guarda datos nuevos de las personas.
- El golpe es un botón de verdad que cubre el patio y los dulces son cinco botones: se juega con el dedo, el ratón o el teclado (Espacio o Enter,
  1 a 5). Con «reducir movimiento» la piñata se mece más despacio y con más margen, el palo se ve en su lugar y no hay confeti. Límite dicho en
  la spec: es un juego de tino visual, así que con lector de pantalla no se puede jugar completo.
- **Al romperse (pedido del dueño, dic 2026):** la piñata se parte en dos mitades que salen volando, hay un destello, 28 pedacitos de confeti que
  estallan y caen, y los dulces salen del punto del golpe y caen rodando hasta su lugar (solo `transform` y `opacity`; una sola vez; con «reducir
  movimiento» todo aparece directo).
- **La fiesta (pedido del dueño, dic 2026):** cinco personas dibujadas atrás echando porras con pompones; con cada palazo su globo dice «¡Dale, dale,
  dale! / No pierdas el tino…» en español (con el inglés abajo y, con la voz encendida, se oye) y al romperse gritan «¡Bravo, se rompió!». Sus
  brincos y el reposo lento son de actuación; con «reducir movimiento» quedan quietos.
- Pruebas: `test/manejo-pinata.test.mjs` (13; un ayudante que sabe termina con 465 puntos y ningún error) y `scripts/qa-manejo-pinata.mjs`
  (390 girado y 1280).

## Manejar, parte AD: avisos chicos, botón de derrapar y marcha P/D (dic 2026)

Spec: `docs/specs/SPEC-manejo.md` (Controles). Pedido del dueño, con captura de la pantalla: «que cuando salgan los anuncios o mensajes salgan
pequeños para que no estorben el ver el camino, y que también tenga un botón para derrapar y para drive».

- Los avisos, el letrero verde y el chip de «Mandados de Granma» pasan a pastillas pequeñas y un poco transparentes que no capturan el dedo;
  el camino queda libre. La zona táctil del chip sigue en 44 px.
- Botón **🌀 Derrapar**: suelta la cola sin frenar (`entrada.derrape`). Solo el deportivo derrapa; con los demás vehículos se ve apagado.
- Selector **P / D**: P estaciona (freno de mano fijo, el gas no mueve nada y Granma avisa «Pon la D para avanzar»), D maneja. El botón 🅿️ de
  freno de mano se quitó de la pantalla táctil (Espacio en teclado sigue). Los tres mandos ocupan el lugar de los pedales sin encimarse.
- Interpretación: «drive» se tomó como la marcha D de un carro automático, junto con su P. Si el dueño quería otra cosa, se ajusta.
- No cambia nada del servidor ni de los datos de las personas.
- Pruebas: `test/manejo-fisica.test.mjs` (derrape: suelta la cola sin frenar, la moto no cambia, la basura no da NaN) y
  `scripts/qa-manejo.mjs` (aviso ≤ 13 px, botón de derrapar activo/apagado según el vehículo, P estaciona, D avanza; 390 girado y 1280).

## Manejar, parte AE: nitro y retrovisor en las carreras (dic 2026)

Spec: `docs/specs/SPEC-manejo-carreras.md` §8. Pedido del dueño: nitro o turbo para el carro y la lancha, y retrovisores para ver
dónde vienen los rivales, sobre todo en la lancha y, si se puede, también en el carro y la moto.

- **🔥 Nitro** en las carreras, para los cuatro vehículos: un tanque de 3 s que se llena solo en 14 s. Mientras empuja da más fuerza y
  25 % más de velocidad máxima; al soltarlo, la velocidad baja poco a poco. Se usa con su botón, con N o Shift, o con R1 del control.
  En la ciudad, la carretera y el mar libre no está, porque ahí se enseñan los límites de velocidad.
- **🪞 Retrovisor** en las carreras: un espejo arriba al centro que muestra lo que viene atrás, volteado como un espejo de verdad. El
  botón 🪞 lo apaga o lo prende, y el teléfono lo recuerda.
- El renderer aprendió a dibujar en un recuadro sin borrar lo demás (`recuadro` y `espejo`); nada de lo anterior cambia.
- Interpretación: «turbo o nitro» quedó como un solo botón de nitro con tanque. Los retrovisores son uno central (no dos laterales),
  para no llenar la pantalla del teléfono.
- No cambia nada del servidor ni de los datos de las personas. El único ajuste nuevo es «retrovisor prendido o apagado», y se guarda
  solo en el teléfono.

## Manejar, parte AF: claxon, derrape de la moto y trucos de la moto (dic 2026)

Spec: `docs/specs/SPEC-manejo.md` §5. Pedido del dueño: «en la moto quiero que se pueda derrapar y hacer trucos… claxon en carro y moto».

- **📯 Claxon** en todos los vehículos (el dueño lo pidió para carro y moto; la lancha también lo tiene porque los barcos pitan): botón
  arriba, tecla H o L3 del control. Suena solo en el teléfono de quien juega.
- **🌀 La moto derrapa** con el botón Derrapar (antes solo el carro). Su freno de mano sigue frenando sin derrapar.
- **🤸 Trucos de la moto**: tocar Truco da un brinco con mortal o giro; mantenerlo, caballito. Granma los festeja y cuenta los puntos.
- Interpretación: «subirse a la moto» se tomó como parte de los trucos; no hay animación de subirse ni bajarse.
- No cambia nada del servidor ni de los datos de las personas; nada nuevo se guarda.

## Manejar, parte AG: carreras de fiesta con piñatitas de premio y dos pistas nuevas (dic 2026)

Spec: `docs/specs/SPEC-manejo-carreras.md` §9. Pedido del dueño: carreras con objetos para usar y trampas para los demás, más vueltas,
rampas y una ruta más chida, en lancha y en carro. Y después: «que todo sea muy distinto para que no vayan a reclamarme», así que el
diseño es propio, de feria mexicana, sin nada que identifique a otro juego de carreras.

- **Dos pistas nuevas**, al final de la lista: **Río de la Cascada** (lancha y moto acuática: cueva, cascada y rampas flotantes) y **Circuito de
  la Feria** (carro y moto: túnel, cascada, rampas, rueda de la fortuna y papel picado). Tres vueltas cada una, con 3 filas de piñatitas por vuelta.
- **Piñatitas de premio** colgadas sobre el camino: al pasar debajo se rompe una y sale un premio (en lugar de cajas flotantes).
- **Objetos de fiesta**: 🎆 cohete de colores (va derecho, hay que apuntar; no persigue), 🎈 globo de agua (se avienta en arco y salpica al
  caer), 🍿 palomitas regadas, 🌶️ chile turbo, ☂️ sombrilla de feria (aguanta un golpe) y 🎉 confeti. A quien le pegan **se tambalea y
  sigue** (nada de vueltas completas; nadie choca ni se rompe).
- **Los rivales también los usan**, y a los que van atrás les tocan objetos que ayudan más (cohetes y chiles) para que la carrera sea pareja.
- Botón 🪅 (muestra lo que traes), tecla E o la cruceta arriba del control. Avisos de Granma cuando te sale algo, atinas o te tocan.
- **Solo contra la computadora**: estas dos pistas no salen en las salas con amigos ni en las carreras en vivo (ni en la API). Las demás pistas no cambian.
- Con «reducir movimiento» las piñatitas no giran y el tambaleo no se dibuja (el vehículo igual frena un momento).
- No cambia nada del servidor ni de los datos de las personas; nada nuevo se guarda.

## Manejar, parte AH: el centro de la pantalla queda libre al manejar (dic 2026)

Pedido del dueño: «siguen saliendo los anuncios en grande mientras conduces y lo de mandados ponlos arriba a la derecha que no tape la vista».

- **Mandados, caravana y recorrido van arriba a la derecha**, debajo de los botones (`.mj-centro`, ancho `--mj-lado`: entre 15 y 18 rem, 30 %
  de la pantalla). Con amigos, a la izquierda de los saludos. El centro queda libre para ver el camino.
- **Avisos más chicos**: letra de 0,66 rem, a lo más dos renglones, más transparentes y más angostos (nunca alcanzan la barra de la derecha).
  Siguen debajo del tablero.
- En la barra del recorrido, «Seguir» baja a su propio renglón para que el texto se lea completo.
- Lo vigila `scripts/qa-manejo-mandados.mjs` (la barra a la derecha y el aviso chico, a 390 y 1280 px).
- **Semáforos que se leen**: el dueño avisó que no se veían ni en rojo, ni en amarillo, ni en verde. Los focos eran esferas de 17 cm con la
  luz normal de la escena, así que de día salían casi negros. Ahora el foco encendido mide 22 cm, brilla con su propio color (`emite: 1`) y
  lleva un halo transparente del mismo color que se ve de lejos; los apagados son de su color oscuro (rojo, ámbar y verde) y la caja es un poco
  más ancha. Las luces de salida de las carreras también brillan solas. Lo vigila `test/manejo-ciudad.test.mjs`.
- No cambia nada del servidor ni de los datos de las personas.

## Manejar, parte AI: el minimapa (dic 2026)

Pedido del dueño: «sí me gustaría el minimapa». Detalle en `docs/specs/SPEC-manejo-minimapa.md`.

- Un mapa redondo **arriba a la izquierda**, debajo de la X (96 px en el celular, 128 px en pantallas grandes), en todos los lugares de Manejar.
- Dibuja las calles, el camino cercano, la pista completa con los rivales o las islas del mar, y marca el mandado (📦), la caravana (🚩), lo
  que falta del recorrido (🧭) y la meta de la carretera (🏁); si quedan lejos, van en la orilla, del lado en que están.
- Gira con el vehículo (lo de enfrente queda arriba); con «reducir movimiento» queda fijo con el norte arriba. Se esconde con las hojas abiertas.
- Lo vigilan `test/manejo-minimapa.test.mjs` y `scripts/qa-manejo-minimapa.mjs`. No cambia nada del servidor ni de los datos de las personas.
- **Revisión de noche y con lluvia** (dic 2026): de noche el minimapa se oscurece para no deslumbrar (los destinos y la flecha siguen
  con su color); las frases de Granma sobre el clima se acortaron para que no se corten en el aviso, y en el mar hablan del agua y no del
  piso. Lo vigilan `test/manejo-minimapa.test.mjs` y `test/manejo-hora-clima.test.mjs`.

## Manejar, parte AJ: tesoros del mar con traje de buceo (dic 2026)

Pedido del dueño: misiones en el mar para buscar tesoros con traje de buceo, un arma contra los tiburones y botones para nadar más rápido.
Detalle en `docs/specs/SPEC-manejo-buceo.md`. Es la parte 1 de 3 del mar (siguen la isla y la pesca, y el aguachile con coco).

- Tres boyas de buceo en el mar (bandera roja con franja blanca, también en el minimapa 🤿). Con la lancha casi parada junto a una sale
  «🤿 Bucear por tesoros».
- Juego de lado: tres cofres con palabras en los dos idiomas, aire que se gasta y se llena arriba, 🚀 nadar rápido y 🔱 arpón.
- **Excepción aprobada por el dueño**: el arpón «destruye» a los tiburones. Se hace sin nada feo: son de caricatura y se deshacen en burbujas;
  los textos nunca dicen «arma», «matar» ni parecidas, y Granma aclara que en el mar de verdad se bucea con un adulto y que los tiburones de
  verdad cuidan el mar.
- Gratis; la mejor marca se guarda con las de las maquinitas. Lo vigilan `test/manejo-buceo.test.mjs` y `scripts/qa-manejo-buceo.mjs`.
- No cambia nada del servidor ni de los datos de las personas.

## Manejar, parte AK: cosecha en la isla y pesca (dic 2026)

Pedido del dueño: bajarse a la isla a cortar cocos, limones y chiles, y pescar pescados y camarones, para el aguachile con coco.
Detalle en `docs/specs/SPEC-manejo-isla.md`. Es la parte 2 de 3 del mar (sigue cocinar el aguachile con coco con Granma).

- Un muellecito de madera en la Isla de las Palmas y en la Isla Chiquita (también en el minimapa 🏝️). Con la lancha casi parada en su punta
  sale «🏝️ Bajar a la isla».
- Juego de lado: se camina con ◀ ▶ y un botón grande que cambia según el lugar: bajar cocos con la vara (rayita en lo verde), sacudir el
  limonero y cachar los limones con la canasta, cortar chiles serranos, echar la atarraya donde salen burbujitas y pescar en el muelle
  jalando cuando se hunde el corcho. Con la lista de Granma completa se regresa a la lancha.
- Lo juntado se guarda en la despensa de la cocina (`manejo.despensa`) para la parte 3. Gratis; la mejor marca se guarda con las de las
  maquinitas. Lo vigilan `test/manejo-isla.test.mjs` y `scripts/qa-manejo-isla.mjs`.
- No cambia nada del servidor ni de los datos de las personas.


## Manejar, parte AL: cocina con Granma, aguachile con coco (dic 2026)

Pedido del dueño: preparar el aguachile con coco «como le enseñó la abuela» con lo que se junta en la isla. Detalle en
`docs/specs/SPEC-manejo-aguachile.md`. Con esto queda completo el mar (buceo, isla y cocina).

- En la portada de la isla sale «🍳 Cocinar con Granma» cuando la despensa alcanza (1 coco, 6 limones, 2 chiles y 8 camarones).
- Siete pasos como la receta: cocer los camarones hasta rosados, exprimir, servir 150 ml de agua de coco, licuar lo que va (sin chocolate ni
  frijoles), cortar fino, armar el plato en orden y reposar. Estrellas, marca y palabras de cocina. Se gasta la despensa solo al terminar.
- Receta nueva `aguachile-de-coco` (Sinaloa, con su historia, su cuento y su página), al final de la lista para no mover los códigos de las
  frases ya impresas; las frases nuevas G-R58 están por grabar.
- La historia de todas las recetas lleva el aviso de que los datos salieron de internet y de una IA y pueden tener errores.
- No cambia nada del servidor ni de los datos de las personas.

## Manejar, parte AM: cocina con menú y pescado zarandeado (dic 2026)

Pedido del dueño: «Dale con los 3» (zarandeado, recetario y vida en el mar). Esta es la primera. Detalle en `docs/specs/SPEC-manejo-zarandeado.md`.

- La cocina ahora abre con un menú de recetas: aguachile con coco y pescado zarandeado. Cada una tiene su portada, su juego y su final.
- El pescado zarandeado usa los 2 pescados de la isla: remojar los guajillos, licuar el adobo, untar por dentro y por fuera, acomodar con la
  piel hacia abajo, voltear y sacar en lo dorado, la prueba del tenedor y servir con limón, tortillas y salsa.
- La isla ofrece cocinar cuando alcanza para cualquiera de las recetas.
- No cambia nada del servidor ni de los datos de las personas.

## Manejar, parte AN: el Recetario de Granma (dic 2026)

Segunda de las tres de «Dale con los 3». Detalle en `docs/specs/SPEC-manejo-recetario.md`.

- Cada platillo cocinado deja su postal en el recetario: el platillo servido, el día de la primera vez, las veces, la mejor marca y sus
  estrellas; al reverso, lo que escribe Granma. Los que faltan salen en blanco con lo que hace falta.
- Se abre desde el menú de la cocina y desde el final; si ya no alcanza para cocinar, la isla lo ofrece directo.
- Arreglo: en el celular girado, el botón grande de la cocina ya no se corta cuando hay muchas opciones.
- Solo guarda en el teléfono el día de la primera vez de cada platillo. No cambia nada del servidor.


## Manejar, parte AO: vida en el mar, delfines y tortugas (dic 2026)

Tercera de las tres de «Dale con los 3». Detalle en `docs/specs/SPEC-manejo-fauna-mar.md`.

- Tres manadas de delfines (12 en total) nadan en el mar con la aleta afuera y saltan en arco. Si la lancha pasa cerca a buen paso
  (8 a 45 km/h), vienen solitos a jugar con su ola unos 22 segundos y se despiden; no se les persigue, y Granma lo recuerda con cariño.
- Seis tortugas marinas pasean despacio junto al muelle y junto a los muellecitos de las islas. Ir despacito cerca de ellas da +2;
  pasar con prisa muy cerca da −3 y la tortuga se sumerge un ratito.
- Con «reducir movimiento» no saltan ni se mecen (siguen nadando). Son de adorno: cada teléfono tiene los suyos, no se guardan ni se
  comparten. No cambia nada del servidor ni de los datos de las personas.

## Manejar, parte AP: fotos de los platillos (dic 2026)

El dueño pidió que la comida se vea real y antojable, con imagen de IA de Figma. Detalle en `docs/specs/SPEC-manejo-recetario.md`.

- El aguachile con coco y el pescado zarandeado tienen su foto (generada con IA, rotulada así a la vista): en las tarjetas del menú de la
  cocina y en la postal del recetario, pegada como instantánea sobre el mantel. Si la foto no carga, se ve el dibujo de antes.
- Pesan 80 KB las dos y van en el núcleo, así que sirven sin internet. Los pasos del juego siguen dibujados con código, porque el plato se
  arma poco a poco.

## Manejar, parte AQ: fotos de los platillos de los menús (dic 2026)

El dueño pidió revisar qué otros platillos de la app no se veían bien (tacos y demás) y hacerlos en Figma. Eligió los 17 de los menús de los
puestos de Manejar. Detalle en `docs/specs/SPEC-manejo-paradas.md`.

- Tacos al pastor, esquites, agua de jamaica, horchata, jericalla, arroz con leche, cocada, agua de limón con chía, pozole, enchiladas,
  chilaquiles rojos, champurrado, machacado con huevo, gorditas laguneras, frijoles charros, agua de tamarindo y aguachile de camarón cocido
  tienen foto generada con IA (Figma), rotulada siempre así.
- Se ve en el menú de cada puesto (miniatura de 72 px y la línea «📷 Las fotos de los platillos son imágenes generadas con IA») y en la página
  de la receta (hasta 300 px, con «📷 Imagen generada con IA» debajo y en su texto alternativo). Las recetas sin foto se ven como antes.
- Una sola lista para toda la app: `js/platillos-fotos.js` (`fotoDe(id)`). Pesan unos 0,7 MB entre las 17 y van en el núcleo (sin internet).
- La ficha de Google de la receta (JSON-LD) no usa estas imágenes, para no presentar una imagen de IA como foto del platillo.
- Lo vigilan `test/platillos-fotos.test.mjs` y `npm run qa:platillos-fotos` (navegador real, 390 y 1280 px).

## Se quita la Historia 2 «Granma a los 25: cómo conocí a Dios» (dic 2026)

El dueño pidió quitar la historia donde Granma platica cómo conoció a Dios (capítulos 7 a 12, `#/historia/2`).

- Se borran `scripts/datos/historia2.json` y `data/historia2.json`, y se quitan del cargador (`js/datos.js`), de Hablar, del armado, del
  paquete de descarga, de las frases para grabar de Granma (de 633 a 603: los códigos `G-H2…` ya no se graban; los demás no cambian) y del
  guion del Abuelo (sus 6 consejos de capítulo; el PDF se regeneró).
- La Historia 3 y la 4 conservan su número y su dirección (`#/historia/3`, `#/historia/4`). `#/historia/2` y los capítulos 7 a 12 abren la
  Historia 1. Los ids 7 a 12 no se reúsan, para que el avance guardado de nadie se mezcle.
- El avance que alguien ya tenía de esos capítulos se queda en su teléfono sin usarse: no se borra nada de las personas.
- La Biblia (ruta, mapa y Escrituras) no cambia. Lo vigilan `test/contenido.test.mjs`, `scripts/qa-historia2.mjs` y `scripts/qa-historia1.mjs`.

## Nota de quien hizo la app en las Historias (dic 2026)

El dueño pidió que, en vez de que Granma cuente cómo conoció a Dios, quede claro que **Granma es un personaje** y que quien hizo la app sí tiene
su historia con Dios y desea que otros lo conozcan.

- Al final del mapa de cada historia (`#/historia`, `#/historia/3`, `#/historia/4`) va una tarjeta «Una nota de quien hizo esta app» /
  «A note from the person who made this app» (`NOTA_FE` en `js/vistas/historia.js`), en primera persona, bilingüe.
- Anima a compartir la fe, acercarse a una iglesia, hacer comunidad y buscar compañeros de vida en la fe, con respeto y sin presión
  («es una invitación, no una obligación»). Lleva un botón a la Biblia (RV1909/KJV/WEB, dominio público).
- No guarda ni pide datos de nadie. Lo vigilan `test/contenido.test.mjs` (texto, tono y lugar) y `scripts/qa-historia2.mjs` (390 y 1280 px).

## Guion del Abuelo completo para grabar con voz real (dic 2026)

El dueño pidió grabar su voz para todo lo que dice el Abuelo. El guion pasó de 57 a **107 frases**:

- Una sola lista en `scripts/guion-abuelo.mjs`, que usan `scripts/audios.mjs` (guion y procesar) y `scripts/build.mjs` (qué frase dice cada archivo).
- Las frases 1 a 57 no se mueven (consejos y capítulos 1 a 6 y 13 a 18). Se agregan al final: los consejos de los capítulos 31 a 45 y 19 a 30, Convivir con
  cariño (entrada y sus 8 lecciones), las 11 frases serias del Abuelo en Cotorreo y 3 frases fijas de pantallas. «Quien persevera, alcanza.» se graba
  una vez (consejo 19) y suena también en la bienvenida, porque la grabación se busca por el texto.
- El guion trae también la lista en inglés (opcional, mismo orden, `--idioma en`). Lo que no se grabe sigue con la voz del teléfono.
- El PDF para leer al grabar se publica en `granmasazon.app/docs/GUION-ABUELO.pdf`. Lo vigilan `test/guion-abuelo.test.mjs` y `test/contenido.test.mjs`.

## 20 fotos más de recetas (dic 2026)

Con el mismo cuidado de las primeras (imagen generada con IA en Figma, rotulada a la vista, 512 px WebP, en el núcleo para verse sin internet):
mole, tamales, chiles en nogada, birria, torta ahogada, flan, churros con chocolate, tlayudas, pozole blanco, buñuelos, rosca de Reyes, ponche,
chocolate caliente, chiles rellenos, carne en su jugo, pozole verde, cemitas, chalupas poblanas, memelas y capirotada. Ya son 39 de 58 recetas con foto;
las 19 restantes siguen como antes. Se hicieron por tandas para no agotar los créditos de IA de Figma.

## Las 58 recetas con foto (dic 2026)

Las 19 que faltaban (pipián, tejuino, horchata de fresa, discada, rollos y ate de membrillo, cabrito, glorias, chilorio, asado de boda, gorditas de horno,
caldillo duranguense, patoles, tortitas de Santa Clara, mole negro, tejate y las 3 barbacoas) ya tienen su foto, igual que las demás (IA de Figma,
rotulada). Una receta nueva necesita la suya; si no, se ve como antes. Lo vigilan `test/platillos-fotos.test.mjs` y `npm run qa:platillos-fotos`.

## Rótulo «Imagen ilustrativa generada con IA» y uso de las fotos en el negocio (dic 2026)

A pedido del dueño, para protegernos: el rótulo de las fotos de los platillos ahora dice «Imagen ilustrativa generada con IA» («Illustrative image, AI-generated») y, en las listas, «Las fotos de los platillos son imágenes ilustrativas generadas con IA». Va siempre junto a la foto, en letra chica (0,75 rem) pero legible. Se revisaron los Términos de Servicio, los Términos de IA y la Política de uso aceptable de Figma: el plan gratis permite uso de negocio, las imágenes son del dueño y la condición principal es no hacerlas pasar por hechas por una persona ni usarlas para engañar. El detalle, con cada cláusula, está en `docs/DERECHOS-Y-LICENCIAS.md` (fila «Fotos de los platillos»). Lo vigilan `test/platillos-fotos.test.mjs` y `scripts/qa-platillos-fotos.mjs`.

## Voz del Abuelo hecha con IA a partir de la voz del creador, con su sello visible (dic 2026)

El dueño probó grabar su propia voz y varias voces con IA, y escogió una mezcla: **su propio timbre** (de una grabación suya, aprobada por él)
con **la manera de hablar de un abuelito de pueblo de Los Altos de Jalisco**, pausado, cantadito y de voz gruesa. Con ella se grabaron **103 de las 104
frases que el Abuelo dice en voz alta** del guion (las 3 de Cotorreo que son gestos, como «(Casi sonríe.)», no se dicen, y «Shhh…» sigue con la
voz del teléfono porque el modelo no sabe hacer un siseo). En español y, desde dic 2026, también en inglés (las mismas 103 frases, con el mismo timbre y la misma manera de hablar; `assets/audio/abuelo/<archivo>.en.m4a`).
- Para que todas suenen igual, la frase que aprobó el dueño («Lo que hagas, hazlo bien…») sirvió de molde para las demás, y cada una se midió:
  si su tono se alejaba del molde (sonaba aguda, «como un niño»), se repitió.

- Se hizo con el modelo abierto Qwen3-TTS (Apache 2.0) en un equipo propio. Cada frase se revisó con Vosk y se repitió la que no se entendía.
  Los archivos siguen el guion (`assets/audio/abuelo/<archivo>.es.m4a`), así que el build los encuentra solos.
- **Aviso visible:** mientras suena una grabación del Abuelo se ve el sello «Voz generada con IA a partir de la voz real del creador / AI-generated
  voice based on the creator's real voice» (pequeño, abajo a la izquierda, sin tapar toques; aparece con opacidad en 180 ms). Perfil → Créditos
  lo explica. Lo vigila `test/voz-ia.test.mjs`.
- De paso se corrigió «un mole no se hace sola» → «solo» (capítulo 27 y su consejo).

## Voz de Granma hecha con IA a partir de la voz de la mamá del creador (dic 2026)

El plan era que la mamá del dueño grabara las 603 frases de Granma. El dueño subió dos audios cortos de ella y escogió, entre seis pruebas, la
versión «F»: **el timbre de su mamá mezclado un poco con el de una abuelita mexicana de unos 80 años**, simpática y cantadita, para que suene
de más edad (más grave, más pausada y con un temblorcito leve). Con ella se hicieron las frases de `data/frases-granma.json`, que el build
ya sabía encontrar (`assets/audio/granma/<código>.m4a`, paquete opcional «La voz de Granma»).
- Mismo modelo que el Abuelo (Qwen3-TTS, Apache 2.0, en un equipo propio). Cada frase se revisó con Vosk y se midió su tono; la que no se
  entendía o se salía del tono se repitió. Las frases largas se hicieron por oraciones y se unieron con una pausa corta.
- **Aviso visible:** el sello ahora tiene un texto por voz: con Granma dice «Voz generada con IA a partir de la voz real de la mamá del creador /
  AI-generated voice based on the real voice of the creator's mother». Perfil → Créditos lo explica. Lo vigila `test/voz-ia.test.mjs`.
- Solo en español. En inglés y en el saludo con el nombre de quien juega sigue la voz del teléfono.

## Abuelo en inglés (dic 2026)

Las 103 frases del Abuelo ahora también suenan en inglés, con la misma voz (molde del timbre del creador, medida con Vosk en inglés y por tono). Viajan en el paquete «Consejos del Abuelo». Granma sigue solo en español; en inglés usa la voz del teléfono (queda en fila).

## Granma en inglés (dic 2026)

Las 603 frases de Granma ahora también suenan en inglés, con la misma voz «F» (el timbre de la mamá del dueño mezclado con el de la abuelita
de unos 80 años) y la misma cadena de «abuela» que en español.
- La lista sale de `scripts/frases-granma.mjs` con `frasesGranma('en')`: mismos códigos y mismo orden que en español, con el texto en inglés
  de cada cosa (frases de la app, cartas de la lotería, recetas, cotorreos y capítulos). Se guarda en `data/frases-granma-en.json`.
- Archivos: `assets/audio/granma/<código>.en.m4a`. El build los pone en `data/audios.json` bajo `granma.en` y en un paquete opcional
  aparte, «La voz de Granma en inglés» (`voz-granma-en`), para que nadie tenga que bajar los dos idiomas; el de español ahora se llama
  «La voz de Granma en español». La app ya buscaba la voz por idioma, así que no cambió nada más.
- Revisión: cada frase se oyó con Vosk en inglés y se midió su tono. Las que el reconocedor no entiende son palabras sueltas o nombres en
  español (pozole, guajillo, tlayudas), que dice como abuelita mexicana; no se «corrigieron» al inglés.
- En el saludo con el nombre de quien juega sigue la voz del teléfono, igual que en español.
- Lo vigila `test/voz-granma.test.mjs` (las 603, mismos códigos, cada archivo existe y va en el paquete, y las voces no se cruzan en inglés).

## Videos «Antes de leer» en el Camino de las Escrituras (dic 2026)

Antes de empezar un libro, un video corto (2 a 3 min) cuenta su contexto con escenas ilustradas, subtítulos con la palabra clave resaltada y fichas con el versículo en RV1909 y KJV. Cosmovisión cristiana con enfoque misionero: cada video apunta a Jesús y al envío a las naciones, sin tomar partido entre iglesias. Piloto de 3 libros (Génesis, Salmos y Juan); detalle en `docs/specs/SPEC-video-contexto-libros.md`.

## Videos «Antes de leer»: Éxodo y Levítico (dic 2026)

Dos videos más (Éxodo, 14 escenas; Levítico, 11), con 16 dibujos nuevos y un acabado más fino para todas las escenas (bruma, filo de luz, nubes, viñeta y grano de papel). Ya son 5 libros con video.

## Videos «Antes de leer»: Números a Rut (dic 2026)

Primera tanda del resto del Antiguo Testamento: Números (11 escenas), Deuteronomio (11), Josué (11), Jueces (9) y Rut (9), con 19 dibujos nuevos. Ya son 10 libros con video.

## Videos «Antes de leer»: estilo plática, mapa del libro y modo pizarrón (dic 2026, piloto con Génesis)

El dueño pasó dos videos de referencia y pidió que los libros se expliquen así: con preguntas, el contexto y cómo está armado cada libro, y con una vista
«en el pizarrón» para quien aprende mejor con explicación. Se tomó **la técnica, no sus textos ni sus dibujos**. Por ahora solo Génesis; el dueño lo
revisa antes de pasar los otros 9 videos y las tandas nuevas a este estilo.
- **Plática de dos voces** (`platica: true`): una voz pregunta («curioso», masculina) y otra explica («guía»). Hay una pregunta central para todo
  el video, que sale en la tarjeta de título del inicio (2,6 s). Los subtítulos van **por trozos cortos a media pantalla**, al ritmo de la voz y sin
  dejar una palabrita colgando al final del renglón. El lector de pantalla recibe la frase completa. Las escenas seguidas que usan el mismo dibujo no
  cortan: la cámara sigue avanzando.
- **Una palabra original por libro** (`palabra`), tomada de la ficha del libro (nunca escrita a mano), con su versículo y con cómo se dice. En
  Génesis es **ברכה berajá**, bendición (Génesis 12:2), con su eco en griego en Gálatas 3:14.
- **Mapa del libro** (`partes`, `bisagra`, escenas con `mapa`): cómo está armado el libro. Las partes van seguidas y cubren todos sus capítulos; la
  bisagra es el capítulo que las une. En Génesis: 1–11 Dios y el mundo, 12–50 Dios y la familia de Abraham, unidas por el capítulo 12. El validador
  lo pide en todo video de plática.
- **Modo pizarrón** (botón «Pizarrón», lo elige cada persona y se recuerda **solo en el teléfono** en `granma:escrituras:video`): el mismo dibujo en
  tinta sobre papel. Lo oscuro se vuelve tinta y lo claro papel; el fondo queda claro para que las personas siempre se lean. La tinta se dibuja de
  izquierda a derecha al empezar cada escena (1,1 s, solo `transform`). La palabra original sale como un letrero. Funciona en los 10 videos.
- **Movimiento:** solo `transform` y `opacity`. Con «reducir movimiento» la tinta no se desliza, las escenas solo se funden y nada se mueve. Con la
  pestaña oculta se pausa. Lo vigilan `test/escrituras-video.test.mjs` y `scripts/qa-escrituras-video.mjs` (390 y 1280 px).

### Más creativo y didáctico: pausas para pensar, preguntas para platicar y el libro en 3D (dic 2026)

El dueño pidió que la gente no se aburra: más didáctico, «más chido» y con preguntas que pongan a pensar a quien lo ve o a su mentor. También lo dejó
como regla en `CLAUDE.md`: en todo lo visual se usan **todas** las skills de diseño que apliquen, incluidas las de movimiento y 3D.
- **Pausas para pensar** (`piensa` en una escena de la guía, de 2 a 3 por video): al terminar esa escena el video se detiene con una pregunta abierta,
  en los dos idiomas y con su pasaje. Dice «No hay respuesta mala» y **espera a la persona**; sigue con «Ya lo pensé · Seguir», con la barra
  espaciadora o con «Siguiente». En Génesis: por qué lo primero que Dios hace es bendecir (1:28), por qué Dios pregunta dónde estás (3:9) y qué le
  ayudó a José a perdonar (50:19-20).
- **Para platicar** (`platicar`, 3 preguntas por video, al menos una apunta a Jesús con un pasaje del Nuevo Testamento): salen en la pantalla final,
  para el mentor, la familia o los amigos, cada una con sus pasajes para abrirlos.
- **El mapa como libro abierto en 3D** (cuando el libro tiene dos partes): llega cerrado, la página derecha se abre girando por el lomo y el lomo es la
  bisagra. Cuando la guía habla de la bisagra, el libro se dobla un poco por ahí. Solo `transform` y `opacity`; con «reducir movimiento» se ve
  abierto y quieto.
- **Arreglo:** la pantalla final se quedaba transparente cuando el video terminaba solo (su desvanecido se creaba en pausa). Ahora la QA revisa que
  se vea.
- El validador (`scripts/validar-escrituras.mjs`) pide las pausas y las 3 preguntas en todo video de plática: abiertas (terminan en «?»),
  ≤ 130 letras, sin comillas y con su pasaje. No van en la escena que pregunta ni en la última.

### Estilo combinado en los otros 9 videos, tanda 1: Éxodo, Levítico y Números (dic 2026)

El dueño dijo que le gustan los dos estilos y pidió combinarlos. Cada video conserva lo narrado (la guía cuenta la historia en tramos largos, la
cita con el texto de RV1909 / KJV y los mismos dibujos con su pizarrón) y suma lo de la plática: la voz curiosa pregunta (3 veces), el mapa del libro,
una palabra original de su ficha, 2 o 3 pausas para pensar y 3 preguntas para platicar al final. Para no pasar de 170 s se quitaron escenas que ya
explicaba algo nuevo (por ejemplo, la Pascua ahora la explica la palabra «pésaj»).
- **Éxodo:** dos partes (1–18 Dios libera a su pueblo, 19–40 Dios vive con su pueblo), bisagra en el 19 (Sinaí), libro 3D; palabra «Pascua»
  (pésaj, pasar de largo).
- **Levítico:** tres partes (1–15 cómo acercarse a Dios, 16 el Día de la Expiación, 17–27 vivir como pueblo santo), el 16 en medio como corazón;
  palabra «expiar» (lekapér, cubrir).
- **Números:** tres partes por sus dos censos (1–10, 11–25, 26–36), bisagra en el 26 (la nueva generación); palabra «bendiga» (baráj).
- **Pizarrón solo al iniciar el libro:** al dueño le gustaron más los dibujos y animaciones de Génesis, y pidió el pizarrón solo para el
  inicio. Ahora la portada, la pregunta de la voz curiosa y el mapa del libro (con su bisagra) se explican en pizarrón, y desde la primera
  escena de la historia van los dibujos animados de siempre. Se quitó el botón «Pizarrón». Al pasar del pizarrón a los dibujos, la escena
  se corta (no sigue el mismo plano) para que no quede un dibujo en tinta. La QA revisa los dos momentos.
- **Regresa el botón «Pizarrón»** (el dueño dijo que le gustan los dos estilos): el video sale en color con el inicio del libro en
  pizarrón, y quien quiera puede tocar «Pizarrón» para ver todo el video en tinta sobre papel; se recuerda en ese teléfono y se puede volver
  a los dibujos en color.
- **Mapa con 3 o 4 partes:** a 390 px los nombres de los paneles se salían («acercarse»). Ahora esos mapas usan números sin cortar, nombres un
  poco más chicos y la etiqueta de la bisagra más angosta. Lo vigila `scripts/qa-escrituras-platicas.mjs` (`npm run qa:escrituras-platicas`):
  recorre en navegador real cada video de plática (menos Génesis, que tiene su QA completa) a 390 y 1280 px y en inglés con «reducir movimiento»,
  revisa que ningún texto del mapa se corte, que nada desborde y que la pantalla final traiga sus 3 preguntas.
- Todos los pasajes se revisaron en RV1909 y KJV. Siguen: Deuteronomio, Josué y Jueces; luego Rut, Salmos y Juan.
- **Tanda 2: Deuteronomio, Josué y Jueces.** Deuteronomio en tres partes (1–4 mirar atrás, 5–26 cómo vivir en la tierra, 27–34 escoger la
  vida; palabra «Oye», shemá). Josué en dos partes como libro 3D (1–12 entrar a la tierra, 13–24 repartirla y servir a Dios; bisagra en el 13;
  palabra «Esfuérzate», jazák). Jueces en tres partes (1–2 el pueblo olvida, 3–16 los jueces, 17–21 cada quien a su manera; palabra «salvador»,
  moshía). Los pasajes de apoyo se eligieron suaves para niños (por ejemplo, Hebreos 11:30 para Jericó). Sigue la tanda 3: Rut, Salmos y Juan.
- **Tanda 3: Rut, Salmos y Juan (los 9 listos).** Rut en cuatro partes, una por capítulo (palabra «redentores», goél). Salmos en cuatro partes (1–72 oraciones de David, 73–89 tiempos duros, 90–106 Dios es Rey, 107–150 alabanza; palabra «pastor», roí); en los mapas de 4 partes el rango baja de tamaño para que «107–150» quepa a 390 px. Juan en dos partes como libro 3D (1–12 señales, 13–21 su hora; bisagra en el 13; palabra «Verbo», lógos). Se evitó Jericó/cruz con palabras duras en las preguntas. Siguen las tandas 2 a 5 del Antiguo Testamento (de Samuel a Malaquías), con su «sí».
- **Revisión de los 10 videos contra Génesis (dic 2026).** Se capturaron las 161 escenas a 390 px y se compararon una por una. Los dibujos y el movimiento ya eran los mismos de Génesis; se corrigieron cuatro cosas: (1) en Juan el mapa del libro salía a media historia sobre fondo oscuro: ahora va pegado al inicio y el reproductor pinta **todo mapa en papel**, esté donde esté; (2) la tarjeta de la palabra de Juan abría con el hebreo «davár» pero decía cómo se pronuncia el griego: la escena puede pedir `palabra.idioma` y la tarjeta abre con «lógos» (el validador exige que ese idioma esté en la ficha); (3) el mapa de Salmos quedaba encimado sobre el dibujo de los cinco rollos: ahora va en papel limpio como los demás; (4) Rut empezaba sin dibujo: abre con una pregunta y su dibujo en pizarrón. La QA de pláticas ahora vigila el mapa en papel y el idioma de la palabra, y la comprobación 10 de la QA de Génesis ya no depende del reloj.
- **Cada dibujo se refiere a la palabra de su escena (dic 2026, pedido del dueño: «asegúrate que los dibujos y todo que metas sea referente a la palabra y los pasajes»).** Antes un guion podía reusar cualquier dibujo. Ahora hay un catálogo (`scripts/datos/escrituras/artes/*.json`) que dice qué muestra cada dibujo y a qué pasajes corresponde, y el validador rechaza una escena cuyo dibujo no corresponde a ninguno de sus pasajes («base»). El pergamino es la única lámina libre (mapa, cita, palabra o pregunta) y «todos los pueblos» puede cerrar cualquier video. Al encender el candado salieron 9 escenas de los 10 videos con un dibujo prestado; se corrigieron con 4 dibujos nuevos (`js/escrituras/artes/comunes.js`): el maná al amanecer (Números 11 y Deuteronomio 8:3, que usaban el chivo de Levítico 16 y las jarras de Juan), el camino largo por el desierto (Números 14), la tierra repartida con su viña y su árbol (Josué 21) y el pueblo que clama (Jueces 2:18, que usaba la puerta de Rut 4); Deuteronomio 7 y 18 pasaron a Moisés con el pueblo y a la cruz. Para que cada grupo de libros dibuje en su archivo sin estorbarse, los trazos compartidos (personas, cielo, lomas, objetos) se separaron en `js/escrituras/trazos.js` y los dibujos nuevos viven en `js/escrituras/artes/`. `node scripts/ver-artes.mjs <arte>` saca una hoja con el dibujo en color y en pizarrón para revisarlo sin abrir la app.
- **Antiguo Testamento, tanda 2: 1 Samuel a 2 Crónicas (dic 2026).** Seis videos nuevos en el estilo combinado: 1 Samuel (Dios mira el corazón; palabra «corazón», leváv), 2 Samuel (la promesa de un trono eterno; «casa», báyit), 1 Reyes (el Dios que no cabe en una casa; «silbo apacible», demamá daká), 2 Reyes (reyes que caen, un Dios que permanece; «limpio», tahár), 1 Crónicas (todos cuentan, Dios promete; «celebrad», hodú) y 2 Crónicas (si mi pueblo me busca; «rostro», panái). Ya son 16 libros con video. Traen **46 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo: Samuel (15, `js/escrituras/artes/samuel.js`: Ana que ora, Samuel que escucha de noche, el cuerno de aceite, la honda y las cinco piedras, Natán y la corderita…), Reyes (16, `reyes.js`: Salomón pide sabiduría, el templo, el manto en doce pedazos, Elías y los cuervos, la viuda de Sarepta, el Carmelo, el Horeb, el carro de fuego, Naamán en el Jordán, Joaquín a la mesa…) y Crónicas (15, `cronicas.js`: el rollo de los nombres, el arca en hombros de los levitas, los cantores, los materiales del templo, la nube de gloria, Josafat y los cantores, Ezequías abre las puertas, Ciro y la puerta abierta…). Los guiones y dibujos los escribieron ayudantes de IA por grupo de libros y se revisaron uno por uno: texto en los dos idiomas, pasajes, y cada dibujo en color y en pizarrón. Ajustes de la revisión: en 2 Reyes una frase había quedado sin su pregunta y la cita de 2 Reyes 6 iba antes de Naamán (capítulo 5); la narración dice «el Señor» como en los demás videos (el nombre queda en las citas de la RV1909); se quitaron unos banderines de la Pascua de Ezequías porque no están en el pasaje; David al amanecer no se distinguía en pizarrón y un camello de la reina de Sabá quedaba tapado. Tono para niñas y niños: la falta de David se cuenta sin nombres («tomó lo que no era suyo y lastimó a una familia») y los destierros como «fueron llevados lejos».
- **Antiguo Testamento, tanda 3: Esdras a Eclesiastés (dic 2026).** Seis videos nuevos en el estilo combinado: Esdras (Dios trae a su pueblo de vuelta a casa; palabra «preparado», hejín), Nehemías (una oración que se vuelve muro; «gozo», jedvát), Ester (para esta hora; «hora», et), Job (preguntas desde el dolor; «Redentor», goalí), Proverbios (la sabiduría para cada día; «temor», yirát) y Eclesiastés (lo que llena el corazón; «vanidad», hével). Ya son 22 libros con video. Traen **48 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo: el regreso (16, `js/escrituras/artes/retorno.js`: la caravana que vuelve, el altar entre ruinas, los cimientos, la obra detenida, Hageo y Zacarías, la casa terminada, Esdras con el rollo, el copero ante el rey, cada familia en su tramo del muro, el púlpito de madera, las porciones y los dos coros), Ester y Job (17, `ester-job.js`: la reina, Mardoqueo a la puerta, la carta con el anillo, el ayuno, el cetro de oro, el rey desvelado, Mardoqueo honrado, el banquete, Purim; los rebaños de Job, la ceniza, los siete días de silencio, los amigos que hablan, «mi Redentor vive», el torbellino, las preguntas sobre la creación y la restauración) y sabiduría (15, `sabiduria.js`: los padres que enseñan, la Sabiduría que llama en la plaza, el compás sobre el abismo, la senda como la aurora, la hormiga, la respuesta blanda, el amigo, la mujer fuerte; el Predicador y el sol, los ciclos, el huerto y los estanques, el tiempo de todo, el pan con alegría, el cordón de tres hebras y el joven que se acuerda de su Creador). **Tono para niñas y niños:** en Ester el plan de Amán se dice como «un plan para hacer daño» y no se cuenta su final ni Ester 9:1-16; en Job se dice «fue probado» sin nombrar al acusador, y que el dolor no siempre es castigo; Esdras 9-10 va sin detalles de familias. **Lo que corrigió la revisión:** Nehemías «se sentó y lloró» (no estaba de rodillas, Nehemías 1:4) y ahora lleva su cita (4:6); la cita de Job quedó en 19:25 (el 19:26 de la King James trae una frase fuerte); las cartas de Ester «se sellaron con el anillo del rey» (3:12); el dibujo del amigo ya no trae lluvia, que no está en Proverbios 17:17; el torbellino de Job se redibujó a un lado, como remolino de nube; y dos pausas «Piensa» que repetían las preguntas para platicar se cambiaron. La narración en español dice «Jerusalén». Lo vigilan el validador, `test/escrituras-video.test.mjs` y `scripts/qa-escrituras-platicas.mjs` (navegador real, 390 px).
- **Antiguo Testamento, tandas 4 y 5: de Cantares a Nahúm (dic 2026).** Doce videos nuevos en el estilo combinado; ya son 34 libros con video. Tanda 4: Cantares (el canto del amor fiel; palabra «amor», ahavá), Lamentaciones (llorar con Dios y esperar; «esperaré», ojíl), Isaías (la esperanza que Dios promete; «siervo», éved), Jeremías (Dios escribe en el corazón; «pacto», berít), Ezequiel (Dios está contigo lejos de casa; «atalaya», tsofé) y Daniel (fieles en tierra lejana; «reino», malkú). Tanda 5: Oseas (el amor que no se rinde; «conviértete», shuvá), Joel (vuelvan a Dios, él restaura; «derramaré», eshpój), Amós (que corra la justicia como un arroyo; «juicio», mishpát), Jonás (la compasión que alcanza a Nínive; «clemente», janún; mapa de dos partes con bisagra), Miqueas (la paz y el pastor de Belén; «misericordia», jésed) y Nahúm (Dios es refugio y trae buenas nuevas; «buenas nuevas», mevasér). Traen **87 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo: `js/escrituras/artes/cantos.js` (15), `profetas-mayores.js` (15), `exilio.js` (15), `oseas-joel.js` (15), `amos-jonas.js` (14) y `miqueas-nahum.js` (13). El dueño pidió que cada imagen salga de su contexto y cada contexto tenga su imagen: los 87 se miraron uno por uno, en color y en pizarrón, contra su versículo. **Tono para niñas y niños:** Cantares se cuenta como el amor fiel entre dos que se buscan; de Daniel se deja fuera el capítulo 5; la esposa de Oseas «se fue lejos»; el pez de Jonás se ve en corte, con Jonás orando; Nahúm se centra en el refugio y en los pies que traen buenas nuevas. **Lo que corrigió la revisión:** en Isaías las escenas de la viña (cap. 5) iban después de la brasa (cap. 6) y se pusieron en orden; Isaías 7:14 dice «la virgen», como la RV1909; en Daniel la visión se narra antes de leer su cita; el camino de Isaías 40 traía una raya punteada de carretera y se quitó; Lamentaciones ya no dice «como una viuda» en la narración; en Amós se corrigieron «pastor de higos» (era pastor y recogía higos, 7:14) y una paráfrasis de 8:2 que cambiaba el sentido; y cinco pausas «Piensa» que repetían las preguntas para platicar se cambiaron (Isaías, Jeremías, Ezequiel, Daniel y Miqueas). La balanza del dibujo de Miqueas 6:8 sale de las pesas justas de 6:10-11, y así quedó anotado en el catálogo. Lo vigilan el validador, `test/escrituras-video.test.mjs` y `scripts/qa-escrituras-platicas.mjs` (navegador real, 390 px).
- **Tanda 6: de Habacuc a Malaquías, y Mateo (dic 2026).** Seis videos nuevos en el estilo combinado; ya son 40 libros con video. Habacuc (el justo vive por su fe; palabra «visión», jazón), Sofonías (el Señor canta por ti; «humildes», anáv), Hageo (poner primero la casa de Dios; «despertó», ur; mapa de dos partes con bisagra), Zacarías (el rey humilde que viene; «manantial», mekór), Malaquías (preguntas que abren el corazón; «mensajero», malají; mapa de cuatro partes) y Mateo (Jesús, el Rey prometido; «Emmanuel», en griego; mapa de cuatro partes). Traen **48 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo: `js/escrituras/artes/habacuc-sofonias.js` (15), `hageo-zacarias.js` (18) y `malaquias-mateo.js` (15). Se miraron los 48 uno por uno, en color y en pizarrón, contra su versículo, y se corrigieron siete: la visión de Habacuc 2:2 va en una tabla de piedra (era un letrero con postes); la cierva de 3:19 ya no parece llama; las plantas de Hageo 2:19 van verdes pero **sin fruto**, como dice el versículo; el muro de fuego de Zacarías 2:5 ahora se distingue en tinta; el rey de 9:9 se ve montado en el asno; las aguas de 14:8 ya no llevan una raya en medio; y los regalos de Mateo 2:11 van en un cofre, no en una caja con moño. **Regla nueva: ninguna tarjeta de cita lleva palabras duras** en RV1909 ni en KJV; se revisaron las citas de los 40 videos y se cambiaron dos (Cantares 8:7 por 2:12 y Malaquías 3:6-7 por 3:6). **Lo que corrigió la revisión del texto:** dos pausas «Piensa» de Hageo citaban cosas que el pasaje no dice; en Zacarías la escena de la entrada a Jerusalén llevaba el dibujo de la cruz; en Malaquías los diezmos se nombran como en 3:10; y en Mateo la lista de nombres va «desde Abraham hasta Jesús» (1:1,17), el bautismo nombra la paloma que se ve en el dibujo, entra la parábola del sembrador (13:3-8) y las preguntas para platicar citan al propio Mateo. Faltan 26 libros: Abdías y 25 del Nuevo Testamento.
- **Tanda 7: de Marcos a 2 Corintios (dic 2026).** Seis videos nuevos en el estilo combinado; ya son 46 libros con video. Marcos (Jesús, el Hijo de Dios que sirve; palabra «rescate», lýtron), Lucas (buenas noticias para todo el pueblo; «Salvador», sotér; mapa de cuatro partes), Hechos (la buena noticia llega lejos; «Pentecostés»), Romanos (la fe que cambia la vida; «fe», pístis; cuatro partes), 1 Corintios (el amor, el camino más excelente; «caridad», agápe; cuatro partes) y 2 Corintios (la fuerza de Dios en nuestra debilidad; «flaqueza», asthéneia). Traen **44 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo: `js/escrituras/artes/marcos-lucas.js` (15), `hechos-romanos.js` (14) y `corintios.js` (15). Se miraron los 44 uno por uno, en color y en pizarrón, contra su versículo, y se corrigieron tres: la barca de Marcos 4:39 llevaba un banderín (ahora lleva la vela recogida); en la moneda perdida de Lucas 15:8 la lámpara quedaba tapada; y Febe (Romanos 16:1-2) ya no lleva la carta en la mano, porque el texto solo pide recibirla. **Lo que corrigió la revisión del texto (cada escena en el orden de los capítulos y solo con lo que dice su pasaje):** la escena de la cruz se movió a su lugar en Hechos (4:10-12), Romanos (5:8) y Marcos (15:25), y en Lucas se agregó en una frase suave antes de Emaús; se quitaron dos tradiciones que el texto no trae («quizá Febe llevó la carta» y el burro del samaritano); la palabra original de Romanos va antes de Abraham; y con mapa de cuatro partes ningún título lleva palabras de más de 8 letras, porque en teléfono se salían del panel. Faltan 20 de 66 libros: Abdías y 19 del Nuevo Testamento.
- **Tandas 8 a 11: de Gálatas a Apocalipsis, y los cinco libros de un solo capítulo (dic 2026). Ya están los 66 libros.** Veinte videos nuevos en el estilo combinado: Gálatas (libres en Cristo; palabra «ayo»), Efesios (por gracia, por la fe; «gracia»), Filipenses (gozo y humildad en Cristo; «gozo»), Colosenses (Cristo sobre todo; «imagen»), 1 Tesalonicenses (esperar al Señor con esperanza; «esperanza»), 2 Tesalonicenses (firmes, sin alarma; «paciencia»), 1 Timoteo (la casa de Dios y un joven ejemplo; «piedad»), 2 Timoteo (la fe pasa de mano en mano; «inspirada»), Tito (la gracia que enseña a vivir bien; «Salvador»), Hebreos (Jesús es mayor; «pacto»), Santiago (la fe que se ve; «paciencia»), 1 Pedro (esperanza viva lejos de casa; «esperanza»), 2 Pedro (crece y espera al Señor; «paciencia»), 1 Juan (Dios es luz y es amor; «amor»), Apocalipsis (Jesús hace todo nuevo; «revelación»), Abdías (el orgullo cae y el reino es del Señor; «soberbia»), Filemón (recíbelo como a un hermano amado; «útil»), Judas (cuidar la fe con amor; «conservaos»), 2 Juan (andar en la verdad y en el amor; «mandamiento») y 3 Juan (ayudar a los que sirven en la verdad; «cooperadores»). Traen **134 dibujos nuevos**, cada uno hecho para su pasaje y anotado en el catálogo, en once archivos de `js/escrituras/artes/`: `galatas-efesios.js` (13), `filipenses-colosenses.js` (15), `tesalonicenses.js` (14), `timoteo.js` (15), `tito-hebreos.js` (11), `santiago-pedro.js` (15), `pedro-juan.js` (13), `apocalipsis.js` (9), `abdias.js` (6), `filemon-judas.js` (13) y `cartas-juan.js` (10). **Cambio en el código: el mapa de los libros de un solo capítulo va por versículos.** Abdías, Filemón, 2 Juan, 3 Juan y Judas no se pueden partir por capítulos, así que `scripts/validar-escrituras.mjs` parte su mapa por versículos (las partes van seguidas del 1 al último versículo y la bisagra es el versículo donde empieza una parte), el video lleva `porVersos` y el reproductor (`js/escrituras/video.js`) escribe «v. 1–7» en lugar del número de capítulo. Estos cinco videos son más cortos (12 a 14 escenas, de 105 a 130 s) y traen al menos 5 dibujos propios. Lo vigila una prueba nueva en `test/escrituras-video.test.mjs`, que falla con el validador anterior. **Lo que corrigió la revisión (cada imagen con su contexto y cada contexto con su imagen):** en Apocalipsis, Jesús entre los candeleros lleva el cabello blanco como lana (1:14) y son siete candeleros, el arco iris es de verdes como la esmeralda (4:3), el libro de los siete sellos es un rollo cerrado sobre la mano (5:1) y el que está en el trono se dibuja como una luz, sin figura; en Filemón, Pablo escribe «ponlo a mi cuenta» en el mismo cuarto donde está preso (antes salía al aire libre) y Onésimo lleva la misma ropa en todas sus escenas; en 2 y 3 Juan, la señora, sus hijos, Gayo y los hermanos que viajan son los mismos de una escena a otra; en Judas, quien lee la carta ya no va vestido como Judas; y en Abdías se quitó del monte de Sión un rayo de luz que el versículo 17 no nombra. En el texto se quitaron frases que el pasaje no dice («nadie es más alto que Dios», «el reino está abierto para todos», «algo que promete y no da»), la palabra original de Abdías va en su versículo (1:3) y dos libros no repiten la misma pregunta de «Para platicar».

## Videos «Antes de leer»: carga por libro y dibujos arriba de los controles (dic 2026)
- **Carga por libro.** Antes, al abrir el Camino de las Escrituras se leían los guiones de los 66 videos (~580 KB dentro de
  `data/escrituras.json`, de ~750 KB) y los 30 archivos de dibujos (684 KB), aunque nadie abriera un video. Ahora el Camino baja un índice de
  345 KB sin ningún archivo de dibujos, y al tocar «Antes de leer» se baja solo el guion de ese libro (`data/escrituras/videos/<libro>.json`)
  y su archivo de dibujos (por ejemplo, 1 Corintios pide `corintios.js`). Sin internet sigue igual: todo va en el núcleo de la app.
- **Los botones ya no tapan a los personajes.** En celular los personajes quedaban en la franja de la cita y los controles (Rut, Booz, Adán
  y Eva). Ahora el dibujo termina arriba de esa franja, se apoya en su piso y, si sobra alto, se recorta el cielo; la franja se funde con el
  dibujo (en pizarrón, con el papel). Los subtítulos del estilo plática bajan a la mitad de la pantalla (antes 54 %).
- **Botón ▶ en escritorio:** al pasar el mouse se volvía oscuro y casi no se veía; ahora solo se aclara un poco.
- Lo vigilan `test/escrituras-video.test.mjs` (índice sin guiones, cada video pide justo los dibujos que usa, todo en el núcleo) y las QA de
  navegador de los videos.

## Videos «Antes de leer»: voces grabadas con IA y quien pregunta según la persona (dic 2026)
- **Qué cambió:** el video de Génesis ya no usa la voz del teléfono: narra una voz grabada con IA (hombre sereno) y pregunta una joven o un joven, según si la persona eligió «mija» o «mijo». Éxodo a 1 Samuel se suman conforme se terminan de grabar; los demás libros siguen con la voz del teléfono. **Éxodo ya tiene sus voces** (40 grabaciones, dic 2026), **y también Levítico (38) y Números (40)**; Deuteronomio a 1 Samuel siguen grabándose.
- **Por qué:** el dueño escuchó las muestras, eligió la voz del narrador y pidió que la voz que pregunta vaya con el trato de cada quien.
- **Cómo:** `js/escrituras/voces.js` (rutas y elección), `video.voces` en el archivo de cada libro (solo si tiene todas sus grabaciones), perfil `curiosa` en `js/voz.js` como respaldo. Sello de IA visible; no se guarda ningún dato nuevo de la persona.

## Camino y Manejar: motor de gráficos más realista (dic 2026)
- **Qué pidió el dueño:** que el juego del Camino por México se vea más realista (luz cálida de México, sombras, atmósfera, materiales con detalle), con el código ligero. Primero preguntó qué motor de Python usa: **ninguno**; es un renderer WebGL propio en JavaScript (`js/camino/render.js`), sin librerías ni imágenes. Luego: «sube el motor de gráficos a todo lo que puedas».
- **Qué cambió (en `render.js`, que comparten el Camino, Manejar, la vista 360 y el camino de las Escrituras):**
  - Luz en espacio lineal con curva de tono (hombro suave) y salida con raíz; las paletas por hora no se tocaron (`solLineal`).
  - Sombras reales del sol (mapa de sombras, solo WebGL2, calidad 1 y 2); al atardecer salen largas. Los discos de contacto siguen.
  - Rebote cálido del piso, niebla teñida hacia el sol, cielo con azul profundo, bruma, disco y halo del sol o la luna, y estrellas de noche.
  - Detalle de material sin texturas (manchas y grano) en lo fijo del mundo; agua que refleja el cielo; viñeta leve.
  - Manejar: con lluvia el piso se moja (más oscuro, refleja el cielo) y las sombras casi no se marcan (`ambienteManejo` → `mojado`, `luz.sombra`). Manejar ahora tiene la calidad adaptable del Camino (`crearGobernador`): si el teléfono va lento baja sola, y en aparatos modestos empieza un escalón abajo.
- **Lo que no cambió:** sin librerías, sin texturas, las mallas se suben una vez, nada se reserva por cuadro, WebGL1 y calidad 0 siguen funcionando (sin sombras del sol ni detalle), y «reducir movimiento» se respeta igual (esto es luz, no movimiento).
- **Dicho con claridad:** es dibujo con código de pocas caras y color por vértice; con sombras y luz se ve con más volumen y más natural, pero no es fotografía ni el nivel de un juego de consola. El rendimiento real en teléfonos se midió solo en navegador de pruebas (sin tarjeta de video): falta que el dueño lo pruebe en su teléfono.
- **Lo que sigue (no está en este cambio):** brillo alrededor de faroles de noche, peso e inercia al caminar y cámara con anticipación, y partículas (polvo, hojas).
- Lo vigila `test/camino-luz.test.mjs`.

## Camino y Manejar: motor de gráficos, segunda tanda de realismo (dic 2026)
- **Qué pidió el dueño:** otra vez «sube el motor de gráficos a todo lo que puedas, que se vea más realista».
- **Qué cambió (en `render.js`, sin librerías ni imágenes):**
  - Nubes hechas con ruido en el cielo (`nubes`, 0 a 1), quietas y solo desde calidad 1. En Manejar: pocas con cielo despejado y cielo tapado con lluvia. En el Camino, pocas. La vista 360 sigue con las suyas.
  - Brillo de pintura (`brillo`) en las carrocerías de Manejar: reflejan el sol y, de canto, el cielo.
  - Resplandor de luces de noche (programa «halo», `mallaHalos`): faroles, faros y calaveras. Se suma a lo dibujado y de lejos se apaga. Los faros y las calaveras tienen rumbo (`haz`): deslumbran de frente y casi no se ven por detrás, para que los faros del propio coche no dejen una mancha sobre el techo.
  - El mar conserva su color al atardecer (en la primera tanda la bruma y el reflejo del cielo lo tapaban) y el cielo de la tarde queda un poco más dorado.
- **Lo que no cambió:** nada se mueve de más (las nubes están quietas), nada se reserva por cuadro, y calidad 0 y WebGL1 siguen funcionando (sin nubes; los halos sí van, son baratos).
- **Dicho con claridad:** el rendimiento en teléfonos reales sigue sin medirse aquí (el contenedor no tiene tarjeta de video). Las nubes cuestan un poco por cada punto de cielo que se ve; por eso se apagan en calidad 0.
- Lo vigila `test/camino-luz.test.mjs`.


## Camino: fase 2, peso e inercia al caminar y cámara que se anticipa (dic 2026)
- **Qué pidió el dueño:** que el personaje tenga cuerpo (que arranque y frene con peso) y que la cámara se adelante a donde va, como parte del plan de «motor de gráficos más realista». Dijo «va dale» a empezar esta fase tras las dos tandas de luz y realismo.
- **Qué cambió (sin librerías, solo código propio):**
  - **Peso a pie** (`js/camino/peso.js`, lógica pura): la dirección que la persona pide (teclas o joystick) pasa por un resorte crítico por eje (sin rebote, el mismo `resorteCritico` de la cámara). Arranca en ~0,18 s y suelta en ~0,14 s, así que el personaje **desliza unos 0,1 a 0,2 u** al soltar en vez de parar en seco. Es independiente de los cuadros por segundo (con 30 y con 120 se mueve igual). Se apaga solo cuando el objetivo y la velocidad ya son casi cero, para no dejar una cola.
  - **Peso al «caminar solo»** (`juego.fijarPeso(true)`, apagado por defecto): arranca con un resorte crítico (~0,22 s) y se frena en los últimos ~2,5 u antes del emblema (nunca baja de 1,8 u/s, así que siempre llega y avisa una sola vez). Los pasos de las pruebas viejas, que miden el tiempo exacto a `VEL_PRISA`, siguen intactos porque sin `fijarPeso` todo es como antes. Si se cambia de destino en marcha, conserva la velocidad.
  - **Cámara que se anticipa** (`js/camino/camara.js`): antes la mirada se adelantaba 0,9 u fijos en cuanto había una tecla apretada, aunque el personaje chocara con la orilla. Ahora se adelanta según su **velocidad real** (`0,14 s × velocidad`, tope 1,9 u, escalado con el acercamiento) y lo hace con su propio resorte (~0,5 s). Parado, vuelve a cero aunque mire hacia un lado; un salto de posición (un viaje) no la dispara.
  - **«Reducir movimiento»:** igual que antes. Sin peso a pie, sin peso al caminar solo y sin anticipación de la cámara (la vista pone `fijarPeso(false)` y el peso en paso directo).
- **Guardar al llegar (arreglo que salió de las pruebas, vale también sin peso):** la posición se guardaba cada ~1,5 s, pero **al llegar a un lugar no se guardaba**. Cerrar la app justo al llegar dejaba un punto del camino, a veces en el mar (en un islote como Cozumel, 15 u de diferencia en la prueba). Ahora `llegarAMeta` guarda en el momento. Lo vigila `test/camino-juego.test.mjs` (con y sin peso).
- **Medido en navegador real** (Chromium con WebGL por software, 390 y 1280 px, `scripts` locales de captura, sin subir): a pie, la distancia a los 50 ms pasó de 0,40 u a 0,20 u y a los 100 ms de 0,93 u a 0,54 u (a los 400 ms, 3,3 u a 2,9 u: ya va a la misma velocidad); al soltar desliza 0,08 a 0,17 u (antes 0); la cámara va 0,55 a 0,71 u por delante al caminar (antes 0,33 a 0,43 u, medido igual contra la posición) y vuelve a 0 parada. Con «reducir movimiento» las cifras son idénticas a las de antes.
- **Dicho con claridad:** el «sentir» en un teléfono real **no se ha probado** (el contenedor no tiene pantalla táctil ni tarjeta de video), y se midió con cuadros lentos por software. Las constantes (`RESPUESTA_ARRANQUE`, `RESPUESTA_FRENO`, `RESP_AUTO`, `HORIZONTE_LEAD`) son lo primero que conviene ajustar si en el teléfono se siente lento.
- Lo vigilan `test/camino-peso.test.mjs` (6 pruebas: respuesta en el primer cuadro, sin rebote, independiente de los cuadros, deslizar y parar, inversión de dirección sin saltos, anticipación de la cámara, y que `vistas/camino.js` conecta todo) y las dos pruebas de caminar solo con peso en `test/camino-juego.test.mjs`.


## Camino: fase 3, polvo en los pasos y hojas con el viento (dic 2026)
- **Qué pidió el dueño:** «va dale con las partículas de la fase 3», dentro del plan de «motor de gráficos más realista».
- **Qué cambió (sin librerías, solo código propio):**
  - **Polvo al caminar** (`js/camino/particulas.js`, lógica pura): se levanta solo con tierra bajo los pies y con paso de verdad (velocidad medida, más de 1,5 u/s; no la tecla apretada). Más rápido, más polvo, con tope. Cada nube nace detrás del monito, hereda un poco de la velocidad del paso, se frena sola y vive menos de un segundo. Entra en ~0,15 s y se va despacio, sin saltos, hasta ~0,37 de opacidad. Es retroalimentación: dice «el monito pisa el suelo». Sobre el agua, al cruzar el mar, en la vista de todo el mapa o junto a una parada no sale.
  - **Hojas secas con el viento:** muy pocas (hasta 10), solo en calidad alta y solo de los árboles con copa (frondosos y palmas) a entre 3 y 13 u del monito, así que nunca le caen encima. Van hacia donde van las nubes, bajan despacio con un vaivén, giran y, al tocar el suelo o al quedar lejos, se desvanecen en 0,7 s. Son ambiente, como el agua y las nubes, y solo se ven con la cámara cerca.
  - **Renderer** (`render.js`): programa nuevo `particulas` (cuadritos que miran a la cámara, con mezcla normal, sin escribir profundidad) y `subirParticulas(max)`: una malla fija que se reescribe cada cuadro con un solo `bufferSubData`, sin crear buffers. Dibuja solo las partículas vivas. Si el contexto de WebGL se pierde, los datos siguen en memoria y se vuelven a subir solos. De noche el polvo y las hojas se oscurecen.
  - **Mundo** (`mundo.js`): ahora entrega `arboles`, la lista de los árboles con copa (x, z, altura del piso, alto), para saber de dónde salen las hojas.
- **Presupuesto por calidad (lo decide el gobernador de calidad de siempre):** calidad 0, nada; calidad 1, solo polvo (hasta 20); calidad 2, polvo (hasta 32) y hojas (hasta 10). Con el modo de ahorro, sin hojas. En total son dos llamadas de dibujo y unas decenas de cuadritos.
- **Lo que no cambió:** con «reducir movimiento» no hay partículas (ni se calculan ni se dibujan) y la escena sigue sin redibujar cuadros iguales. Con la pestaña oculta no se dibuja nada (se midió: 0 o 1 cuadro en 1,5 s). Un cuadro larguísimo se acota a 0,05 s, así que no sale una nube de golpe. Nada se reserva por cuadro. Sin WebGL queda el mapa plano, sin partículas.
- **Medido en navegador real** (Chromium con WebGL por software, 390 y 1280 px, guiones locales sin subir): caminando salen de 4 a 12 nubecitas a la vez; parado, 0 a los 1,8 s; con «reducir movimiento», 0 en todas las calidades; en calidad 0, 0; en calidad 1, sin hojas; junto a los árboles de Chiapas aparecen 1 o 2 hojas (con cuadros lentos por software la simulación va más despacio). Se ven en las capturas: el polvo, como nubecitas claras detrás de los pies, y las hojas, como óvalos ocres pequeños junto a las copas.
- **Dicho con claridad:** el costo en un teléfono real **no se ha medido** (el contenedor no tiene tarjeta de video). Lo que lo protege: el gobernador baja de calidad si los cuadros se ponen lentos, y en calidad 0 no hay partículas. El tono (`ALFA_POLVO`, el color en `escena3d.js`) es lo primero que conviene ajustar si en el teléfono se ve demasiado o muy poco.
- Lo vigila `test/camino-particulas.test.mjs` (14 pruebas: presupuesto, cuándo sale el polvo y cuándo no, que no da saltos de opacidad, salto de posición, cuadro largo, hojas con viento y sin hundirse, permiso de la escena, repetible, árboles del mundo, y que la escena y el renderer respetan «reducir movimiento», la calidad y el ahorro).

## Videos «Antes de leer»: Jesús, dibujado (dic 2026)
- **Qué pidió el dueño:** mandó una imagen y tres videos de referencia y pidió: «toma lo que te sirva y acomódalo donde caiga; también a Jesús hazlo muy bonito, chido; donde deba salir solamente ponlo; diséñalo; recuerda siempre utilizar skills de diseño».
- **Qué cambió:** un personaje propio de Jesús (`jesus()` en `js/escrituras/trazos.js`) que reemplaza a la silueta sin rostro en 26 dibujos (49 escenas de 16 libros); respira muy leve (`.vivo`), llora en Lamentaciones 15 y va de blanco y oro donde el pasaje lo muestra en gloria. La tumba vacía ganó la variante `angel` para Mateo 17 y Marcos 16.
- **De la referencia solo se tomó la idea de que el yugo es para dos** (Mateo 9 y su dibujo), con palabras propias. No se copió el personaje, ni el letrero, ni frases de esos videos.
- **Voces:** Mateo todavía no tiene voz grabada, así que el cambio de texto de `mat-09` y `mat-10` no tira ninguna grabación; la lista de frases por grabar ya trae el texto nuevo.
- Detalle en `docs/specs/SPEC-video-contexto-libros.md` → «Jesús, dibujado».
- **Segundo diseño (mismo mes):** el dueño mandó la foto de un muñeco de tela y pidió «un boceto todavía mejor, sube la calidad tipo así». Se compararon tres bocetos y quedó uno: cabeza grande, ojos con brillo que parpadean (`.parpadea`), pelo con raya en medio, manto con nudo y sandalias. El dibujo es propio; la foto solo marcó el estilo.
- **«Nunca uses cabello blanco»:** regla del dueño. El pelo y la barba dejaron de ser opción del dibujo (siempre castaño, también en Apocalipsis 1) y la narración de `apo-05` ya no lo menciona.
- **El subtítulo ya no le tapa el rostro:** donde sale Jesús, el reproductor escribe el subtítulo arriba de su cabeza (antes iba fijo a media pantalla y en varios dibujos caía sobre su cara, sobre todo en pantalla ancha).

## Videos «Antes de leer»: sana doctrina y sin acusar (dic 2026)
- **Qué pidió el dueño:** «Revisa el contexto de los videos para que utilices esa doctrina sana como Pablo hablaba en sus cartas. Y no utilices acusando personas; sigue el contexto bíblico, ya que Jesús le dijo a la mujer que ni él la juzga».
- **Qué se hizo:** se leyeron los 66 guiones completos contra su pasaje y se cambiaron 9 frases narradas, 5 pasajes de respaldo y 5 preguntas; 3 frases más (`gen-14`, `num-09`, `num-13`) esperan su grabación nueva porque son de libros con voz. Cuatro puntos quedaron a decisión del dueño: pidió cambiar `jua-15` y `flm-06`, y dejar `ecl-14` y `1cr-03`.
- **Regla permanente** en `CLAUDE.md` y en la skill `contenido-granma`; el validador rechaza las etiquetas que acusan, las frases que señalan a quien ve el video y el cabello blanco, con su prueba.
- **Segunda lectura (mismo mes):** el dueño repitió el pedido. Se publicaron con su voz nueva `gen-14`, `num-09` y `num-13`, y se leyó todo otra vez solo por el tono hacia las personas, ahora también las 66 fichas de estudio: sin etiquetas ni cabello blanco; 4 ajustes menores (`jos-11`, `2ti-07`, `jud-05` y la ficha de Hageo).
- Detalle en `docs/specs/SPEC-video-contexto-libros.md` → «Sana doctrina y sin acusar».

## Videos «Antes de leer»: el narrador lee las fichas de cita (dic 2026)
- **Qué cambió:** la tarjeta con el versículo de cada video (una por libro) ya no se lee con la voz del teléfono: la lee el narrador grabado, en español (Reina-Valera 1909) y en inglés (KJV), tal cual el pasaje. 18 grabaciones para los 9 libros del piloto.
- **Por qué:** el dueño pidió narrar las fichas de cita para que todo el video suene con la misma voz.
- **Cómo:** el texto de cada grabación sale de `data/biblia/`, nunca de memoria. Cuenta para «completo o nada»: si falta la lectura de la cita, ese libro sigue con la voz del teléfono. Nada nuevo se guarda de las personas.
- **Pruebas:** `test/escrituras-video.test.mjs` (la lectura es parte de las grabaciones que exige cada libro, y no sobra ninguna) y `scripts/qa-escrituras-voces.mjs`.
- **Publicado (mismo mes):** con esto quedan completos los 9 libros del piloto: Deuteronomio, Josué, Jueces, Rut y 1 Samuel suman sus voces (212 grabaciones nuevas o rehechas, entre ellas `num-04`, `num-16`, `deu-02`, `deu-03` y `jos-11` con su texto nuevo). Cada grabación se comparó contra el texto actual del guion con el reconocedor de voz; las 4 que salieron dudosas (`rut-06`, `1sa-11`, `jos-10`, `jue-01`) se volvieron a grabar.

## Videos «Antes de leer»: fidelidad al texto de la Biblia (dic 2026)
- **Qué pidió el dueño:** «que todo salga exactamente como sale en la Biblia». Después aclaró: solo los pasajes tienen que ser iguales; el contexto (cultura, tiempos, costumbres, geografía) se queda.
- **Cómo se revisó:** tres lectores independientes compararon cada frase narrada, su pregunta y sus fichas contra el texto en RV1909, KJV y WEB: 1086 escenas del Antiguo Testamento, 755 del Nuevo y las 66 fichas. Salieron 347 hallazgos; las 201 palabras de las fichas ya eran literales en su versículo.
- **Qué se corrigió:** 1 Crónicas 3 («nadie queda olvidado» no está en el texto) y, entre los hallazgos reales, 2 y 3 Juan (el anciano dice que **no** quiere escribir con papel y tinta), Judas 1:12-13 (usa más de dos imágenes), 2 Reyes 12 (el sumo sacerdote Hilcías halló el libro), Jueces 10:13, el final de Cantares (8:14), de Oseas (14:9) y los saludos de Romanos 16. En total: 84 escenas del Nuevo Testamento, 109 del Antiguo y 23 hallazgos de fichas (46 reemplazos exactos, uno por idioma).
- **Qué se quedó (decisión del dueño):** los 45 datos de contexto de las fichas (cultura, costumbres, tiempos) no se tocaron. Concesiones para no romper la regla de las palabras clave: `num-12` («enfermó»), `eze-07` («despacio»), `ose-03` («la buscó»), `lev-05` («su lugar», en pregunta), `hab-05` («ya estoy obrando», que la WEB tiene en presente) y `3jn-06` («los recibía»).
- **Voces:** 36 grabaciones del piloto cambiaron de texto y se rehicieron (gen-20, exo-05, exo-14, lev-05, lev-15, num-06, num-12, deu-11, deu-15, jos-03, jue-06, jue-12, jue-13, rut-15, 1sa-10, 1sa-15, 1sa-17), todas con claridad de 0,8 o más. El resto de los libros (los 57 que aún no tienen voz) se graba ya con los textos corregidos.
- **Regla permanente:** en `CLAUDE.md` y en la skill `contenido-granma` quedó la aclaración de qué debe ser exacto (lo que se dice **del** pasaje) y qué se queda (contexto verdadero, con su fuente y el aviso de internet/IA).
- Detalle en `docs/specs/SPEC-video-contexto-libros.md` → «Fidelidad al texto».

## Videos «Antes de leer»: voces del lote 1 de 57 libros (dic 2026)
- **Qué cambió:** Salmos, Juan, Mateo, Romanos, Marcos y Hechos ya se escuchan con su narrador y su voz curiosa grabadas (en español e inglés), con los textos corregidos por la revisión de fidelidad. Cada libro se publica solo cuando tiene **todas** sus grabaciones; los demás siguen con la voz del teléfono.
- **Cómo se comprobó:** ffprobe en cada clip (0 malos), claridad de 0,8 o más, el reconocedor contra el guion actual (0 diferencias), `qa-escrituras-voces.mjs` por libro, build y `npm test` (1227 de 1227).
- **Pendiente del lote:** Lucas queda para el siguiente lote porque `curiosa/luc-01.es` salió con claridad 0,78 y se regraba antes de publicarlo.

## Barranca de Huentitán: recorrido en 3D (dic 2026)
- **Qué cambió:** hay una vista nueva, `#/barranca` («Granma: Recorrido de México»), para caminar en 3D por tres rutas de la barranca: Camino Empedrado, Las Vías (Funicular) y el Descenso al Río Santiago. Incluye bajar y subir con resistencia, escalar los tramos parados ([E] o [Shift]), cámara en 1ª o 3ª persona con giro 360° y el tablero que pidió el dueño (gráfica de altura, resistencia, distancia, cámaras y rutas). Se entra desde la vista 360 de la Barranca de Huentitán (parada Guadalajara) con «Recorrer en 3D».
- **Por qué:** el dueño mandó el «SPEC FINAL» con una imagen de referencia hecha con IA. La imagen no se usa ni se sube.
- **Cómo:** se usa el motor propio del Camino, sin librerías. La niebla exponencial y la geometría instanciada del pedido se resolvieron con niebla lineal azulada y mallas unidas. Es una ilustración: las distancias son del juego. El dato del lugar lleva su fuente y el aviso de internet e IA. Nada nuevo se guarda de las personas.
- **Pruebas:** `test/barranca.test.mjs` y `scripts/qa-barranca.mjs` (390 y 1280 px, y con «reducir movimiento»). Detalle en `docs/specs/SPEC-barranca-huentitan.md`.

## Barranca de Huentitán: versión realista con relieve del INEGI (dic 2026)
- **Qué cambió:** la Barranca se dibuja con un motor realista propio (`js/barranca/render.js`, WebGL2, sin librerías):
  - luz nublada difusa, sombras suaves, niebla #98a4b0, curva ACES y sRGB;
  - en equipos fuertes, además, oclusión, bloom y profundidad de campo.

  Las Vías tienen rieles oxidados, durmientes de concreto, grava, rodillos y cunetas. Hay vegetación y río. La excursionista es nueva: se inclina al subir, pone las manos en los durmientes al escalar y recupera el aliento al descansar. En primera persona se ven sus manos y la cabeza se balancea.
- **Relieve real:** el cañón sale del INEGI (CEM 3.0, 15 m) a escala real: 1 491 msnm arriba y el río unos 500 m abajo. El tablero muestra la altitud en msnm.
- **Rutas:** los caminos se trazaron sobre ese relieve y están simplificados para jugar.
  - **Las Vías ahora se suben** (antes bajaban y volvían a subir), como lo hace la gente ahí.
  - El Empedrado se desvió unos 100 m para no cruzarse con Las Vías.
- **Por qué:** el dueño mandó el «SPEC FINAL: Módulo Fotorrealista» y eligió:
  - motor propio;
  - primero una muestra;
  - los datos del INEGI.

  Google Maps no se usa porque sus términos no lo permiten.
- **Plan B:** sin WebGL2 se dibuja el mundo sencillo con el renderer del Camino.
- **Arreglos:**
  - el talud de las rutas tapaba el río y lo dejaba como un charco junto al puente; ahora el cauce siempre queda abajo (`bajoRio`);
  - la etiqueta «Agarrar durmientes» se acortó a «Agarrar» porque a 390 px la tapaba el panel de rutas.
- **Pruebas:** `test/barranca-render.test.mjs` y `test/barranca-personaje.test.mjs` (nuevas, en `npm test`), y la prueba del relieve en `test/barranca.test.mjs`. La QA en navegador ahora espera a que pase cada cosa en vez de usar tiempos fijos. Detalle en `docs/specs/SPEC-barranca-huentitan.md`.

## Voz en vivo: tope mensual para que nunca cobre (dic 2026)
- **Qué cambió:** el Worker `granma-salas` cuenta cuántas credenciales del relevo TURN pide al mes (en todas las salas) y se detiene en 10 000. Con eso el peor caso (≈ 450 GB) queda debajo de los 1 000 GB gratis de Cloudflare. Al llegar al tope, o si el contador falla, la voz responde «sin servicio» y el juego sigue igual; el mes siguiente vuelve sola. Un sub-tope diario (1/30 del mes) evita que una racha deje sin voz a todos el resto del mes.
- **Por qué:** el dueño pidió «que todo sea gratis» y aprobó «ponle el tope a la voz en vivo». La auditoría de licencias y costos encontró que el relevo TURN era lo único que podía cobrar.
- **Datos:** solo un número por mes y uno por día (`voz:AAAA-MM`, `vozd:AAAA-MM-DD`), sin apodos ni direcciones; no cambia el aviso de privacidad.
- **Pruebas:** `test/manejo-voz.test.mjs` (tope lleno sin pedir al relevo, tope del día, cambio de mes, entradas inválidas y falla cerrada). Detalle en `docs/specs/SPEC-manejo-voz.md` §5 y `servidor/salas/README.md`.

## Barranca de Huentitán: versión híbrida con piezas CC0 (dic 2026)
- **Qué cambió:** sobre el motor propio y el relieve del INEGI, la Barranca suma piezas **CC0 de Poly Haven**: un cielo real con su luz, 5 texturas (empedrado, grava, concreto, tierra y roca) y 4 modelos (tambo, dos matorrales y una roca). En Las Vías hay puestos amarillos de lámina y madera cerca de la cima; en el Empedrado hay barandales, una malla ciclónica y 3 descansos con lona.
- **Por qué:** el dueño eligió «Híbrido los 2» y «Sí, todo».
- **Cómo:** las piezas se bajan después de dibujar la escena y reemplazan a lo dibujado con código cuando llegan. Sin internet, con ahorro de datos o si algo falla, la escena se ve igual con lo dibujado con código. La carpeta pesa 1 MB (tope 3,5 MB). La luz del cielo se ajustó (`LUZ_AMBIENTE_CIELO` 0,3) para que no queme la imagen ni borre las sombras. La regenera `scripts/barranca-cc0.py`.
- **Licencias:** CC0 es dominio público y no se puede revocar. Copias fechadas de las licencias y huellas en `docs/licencias/barranca/`. Créditos en `CREDITS.md`, en «Créditos y derechos» y en «Sobre el lugar».
- **Pruebas:** `test/barranca-recursos.test.mjs` (GLB, carga y tope de peso), pruebas nuevas en `test/barranca.test.mjs` y `npm run qa:barranca` (390 y 1280 px, reducir movimiento y una pasada con las piezas bloqueadas).
- **Pendiente:** verla en GPU real y en teléfono, porque las pruebas fueron con swiftshader. La lona y la malla son primera afinación.

## Todo gratis y propiedad intelectual (dic 2026)
- **Qué cambió:**
  - `LICENSE` dice «Todos los derechos reservados» y `package.json` lleva `"license": "UNLICENSED"`.
  - En «Créditos y derechos» se avisa que el código, el diseño, los personajes, los textos y las voces no se pueden usar sin permiso.
  - Regla nueva en `CLAUDE.md`: solo licencias gratis y sin copyleft.
  - El flujo de GitHub ya no publica el repositorio en GitHub Pages; solo corre las pruebas.
- **Evidencia:**
  - `docs/licencias/` guarda copias fechadas de las licencias de la Barranca, las voces, el Oído y Figma, con sus huellas.
  - `docs/sellos-de-tiempo/` guarda dos sellos de OpenTimestamps (Bitcoin), uno de `main` y uno del trabajo en curso, que se hicieron con `scripts/sello-tiempo.mjs`. Solo se mandó la huella del manifiesto.
- **Pendiente:**
  - Que el dueño ponga privado el repositorio en GitHub.
  - ~~Completar los sellos cuando Bitcoin los confirme.~~ Hecho: bloque 980715 (19 dic 2026).
  - Quitar el código del proxy de Biblias de paga, que está apagado.
  - Cambiar las coordenadas guardadas de Google Places por una fuente libre.
  - Reforzar los términos de la app.

## Barranca de Huentitán: Las Vías con empedrado rústico (dic 2026)

Pedido del dueño, con una foto suya de Las Vías como referencia (la foto **no** se sube al repositorio: solo sirvió para comparar capturas).

- Entre los rieles el piso pasa de grava a **empedrado** de piedra volcánica (zona nueva `empvia`, independiente de la ruta «Empedrado»): gris volcánico,
  café, alguna rojiza y algunas claras y lisas, con juntas de tierra.
- Cerca de la cámara van **adoquines 3D** irregulares con hombro redondeado (hasta 10, 28 y 40 m del inicio según la calidad 0, 1 y 2; en el plan B, 6, 14 y
  20 m); más lejos, la textura CC0 de empedrado que ya estaba (no entró ninguna pieza nueva de fuera) y el relieve de la malla.
- Los durmientes que sobresalían se vuelven **franjas de piedra clara a ras del piso**; los rieles bajan a descansar sobre el empedrado.
- **Guarnición de concreto gastado** con orilla redondeada a los lados, **rodillos del cable** negros con banda roja y **hojarasca seca** quieta.
- Nada nuevo se mueve. Mismas llamadas de dibujo (27 en el motor realista, 30 en el plan B); triángulos dentro de los topes que ya vigilaban las pruebas.
  `test/barranca.test.mjs` comprueba que el centro de la vía es empedrado y fija un tope de vértices de Las Vías por calidad.
- Pendiente para otra tanda (lo trae la foto): las ramas que cierran arriba como túnel y la vegetación densa a los lados.

## Camino por México: la excursionista viaja a pie, trotando, en carro y en moto (dic 2026)

Pedido del dueño: «que se pueda bajar y subir al carro y a la moto, pueda caminar, correr por todo México conociendo lugares».

- **¿Quién viaja?** Se elige en el Camino; empieza la excursionista de la Barranca (la de 1,72 m). «Mi monito» sigue disponible.
- **Trotar:** botón «Trotar» (o `Shift`), más rápido que caminar (12 contra 8).
- **Carro y moto:** «Traer mi carro» o «Traer mi moto» lo pone junto a ella; «Subir al carro» / «Bajar» (tecla `F`, porque la `E` ya gira la cámara). Carro 22, moto 20, cada uno con su giro. En el mar no se entra: Granma avisa y se queda en tierra.
- **Cámara:** se aleja un poco con la velocidad para ver el camino por delante.
- **Privacidad:** quién viaja y dónde quedaron los vehículos se guardan **solo en el teléfono** (`S.camino.viajero` y `S.camino.vehiculos`); la cuenta no los sube.
- Detalle técnico en `docs/specs/SPEC-camino-mexico-3d.md` §14; pruebas en `test/camino-vehiculos.test.mjs` y `test/camino-viajera.test.mjs`; QA en navegador con `scripts/qa-camino-vehiculos.mjs` (390 y 1280 px, con y sin «reducir movimiento»).
- Pendiente conocido: con «Mi monito» sobre la moto se dibuja de pie (sus piernas cruzan la moto) y en la orilla la nariz del carro puede asomarse al agua antes de que Granma avise.

## Manejar: la excursionista maneja, se baja y camina (dic 2026)

Pedido del dueño (con una captura de la excursionista de la Barranca): «literal aquí donde ya conduces el coche y haces los mandados quiero que salga este personaje».

- **Qué hace:** en Manejar ella va sentada en el carro deportivo y en la moto (en el mar nada cambia). Con el vehículo casi parado sale «Bajar»; a pie camina (~1,5 m/s) o trota
  (~3,6 m/s) con el mismo control de Manejar, choca con edificios y no entra al mar, con cámara en tercera persona más cerca. Junto al vehículo (~2,2 m) sale «Subir».
  Funciona en ciudad, pueblo, sierra, desierto, malecón y zona arqueológica; no en carreras, ni siguiendo o viendo a otra persona, ni con aventón. Los mandados se
  entregan a pie al llegar a la parada. Subir y bajar es un gesto de hasta 1,3 s o, con «reducir movimiento», un fundido.
- **Teclas:** `F` baja o sube (no con Ctrl, Cmd ni Alt), flechas o `WASD` caminan, `Shift` sostenido o el botón «Trotar» trotan.
- **Tránsito:** los peatones y los autos bot no la atropellan; los bots frenan ante ella y ante el vehículo estacionado.
- **Privacidad:** nada nuevo al servidor ni a la cuenta; en las salas en línea se sigue mandando solo la posición del vehículo, que los demás ven estacionado.
- **Pendientes conocidos:** asiento de la moto sin afinar al milímetro; sin casco ligero en la moto; «bajarse a comer» puede ofrecerse ya estando a pie; la caravana lee la
  posición del vehículo; en carretera se puede caminar lejos del camino; `puedeBajar` se calcula cada cuadro con el vehículo casi parado (sin objetos nuevos).

## Hablar: Granma maestra (dic 2026)

**Pedido del dueño:** el SPEC «La Abuelita Maestra» (encuesta de personalidad, laboratorio del To Be con bloques de colores, misiones por temas y niveles, práctica tipo traductor), aprobado «respetando lo que ya hay»: la maestra es **Granma** (no otra abuela) y vive dentro de «Hablar».

**Qué se hizo**
- Rutas `#/maestra`, `/conozcamonos`, `/tobe`, `/misiones` y `/mision/<tema>/<nivel>`, `/practica`; tarjeta nueva en «Hablar» y la barra de abajo marca «Hablar».
- **Conozcámonos** (la primera vez que se entra, no en la bienvenida): pena, cómo aprendes y nivel; se repite desde la Maestra o el Perfil. Cambia la pantalla (sin temporizadores y pistas abiertas si hay pena; colores con etiqueta; audio lento primero; armar tocando o arrastrando).
- **Laboratorio del To Be** (inglés) y su espejo **Ser y estar** (español), 4 modos; «Para repasar» enlaza a Reglas claras sin duplicarlas.
- **15 misiones** (5 temas × 3 niveles), con «Sin pena», pistas, frase salvavidas y corrección con cariño; funcionan en los dos sentidos.
- **Práctica de frases:** busca en el banco de 150 frases (tolerante a acentos, mayúsculas y contracciones: «I am» = «I'm»); lo dice a la vista y no usa IA ni internet.
- Revisión adversarial y arreglos: el nivel de la Práctica ya no viaja a la cuenta; la «Pregunta» muestra la traducción natural y el palabra por palabra de la pregunta; cambiar el nivel antes de entrar ya no salta la encuesta; el «volver» de la primera vez no cae en bucle; las piezas de las misiones se arrastran en el celular (`ma-arrastra`, `touch-action:none`); la respuesta buena se reparte pareja entre a/b/c (25 cada una) y Granma ya no pronuncia formas incorrectas; «When I get home» en lugar de «By the time»; detalles de género y de traducción.

**Qué se reusó:** Granma (`pj()`), `hablar()` de `fx.js` y `voz.js` (0,75x con `ritmo`), el perezoso de `lento.js`, `state.js` (persistencia), `reglas.json`, el piso de animaciones (solo `transform`/`opacity`, ≤ 300 ms, nada en bucle) y el patrón de datos `scripts/datos/*.json` → `data/*.json`.

**Privacidad:** el perfil de aprendizaje (`shynessLevel`, `learningStyle`, `proficiencyLevel`) y el nivel de la práctica **no salen del teléfono** (`paraLaCuenta` en `js/cuenta.js`); a la cuenta solo viajan las misiones hechas (marcas y fechas) y la dirección de la práctica. Lo que se escribe en la práctica no se guarda. Nada nuevo al servidor.

**Cómo probar:** `npm run build`, `npm test` (`test/maestra*.test.mjs`) y `node scripts/qa-maestra.mjs` (navegador real a 390 y 1280 px, capturas en el directorio de QA). A mano: Hablar → Granma maestra → Conozcámonos; «Hazla pregunta» en el To Be; una misión armando la respuesta con el dedo; Práctica con «I am hungry».

## El excursionista y la excursionista (dic 2026)

**Pedido del dueño:** «otro personaje que sea mujer; a esa sí llámale mija y al hombre mijo».

**Qué se hizo:** la figura de siempre queda como **«El excursionista»** (Granma le dice «mijo») y se agrega **«La excursionista»** (le dice «mija»): mismo
esqueleto y poses, su propia ropa (sudadera verde azulada, mochila ocre) y cola de caballo. Se elige en Manejar («¿Quién maneja?»), en el Camino
(«¿Quién viaja?», ahora con tres opciones) y en la Barranca («Él / Ella»); es una sola elección para los tres, guardada solo en el teléfono, y si nunca se
eligió sale la que va con el trato del perfil. Mientras se juega, Granma trata según la figura; al salir vuelve el perfil. Contrato en
`docs/specs/SPEC-excursionista-ella.md`; pruebas en `test/excursionista-ella.test.mjs` y `npm run qa:excursionista`.

**Privacidad:** nada nuevo al servidor ni a la cuenta (`figura` se queda en el teléfono).

## Manejar a pie: lo que faltaba (dic 2026)

**Pedido del dueño:** «en la moto no trae casco; estando a pie todavía se le ofrece "Bajarse a comer"; la caravana lee la posición del vehículo, no
la de ella; en la carretera puede alejarse caminando mucho del camino; no lo he probado en un teléfono de verdad».

**Qué se hizo**
- **Casco** integral para cada figura (él rojo, ella blanco con franja coral; el de ella guarda la cola de caballo, que sale por debajo). Solo en la moto: se
  lo pone a media subida y se lo quita a media bajada (fundido y de 0,92 a 1; con «reducir movimiento», de golpe). Décima parte de la viajera, también en el Camino.
- **Paradas a pie:** «Comer aquí» / «Mirar desde aquí» en lugar de «Bajarse a comer» / «Bajarse a mirar» (de pasajera, en un aventón, sigue «Bajarse»).
- **Caravana:** la flecha, los metros, el orden y la llegada usan la posición de ella cuando camina. La sala sigue compartiendo el vehículo (sin datos nuevos).
- **Tope del camino** en carretera: resistencia que crece de 30 a 42 m del centro y ahí se detiene; de regreso, normal. 110 m en la zona arqueológica (las
  pirámides) y nunca la jala si bajó lejos. La figura camina al paso que de veras avanza. Granma: «Hasta aquí nomás, mijo: el camino queda para allá.»
- **Teléfono:** `npm run qa:manejo-telefono` (iPhone SE, iPhone 13, Pixel 7, Galaxy A55, con toque y CPU ×4) y la lista `docs/PRUEBA-EN-TELEFONO.md` para el dueño.

**Privacidad:** nada nuevo al servidor ni a la cuenta; `VERSION_LEGAL` no cambia.

**Cómo probar:** `npm run build`, `npm test`, `npm run qa:manejo-pendientes` (390 y 1280) y `npm run qa:manejo-telefono`.

## Manejar en línea: ver a quien va a pie (dic 2026)

Pedido del dueño: «la caravana lee la posición del vehículo, no la de ella» del lado de las **demás** personas. Con su «sí» (dic 2026) la sala
recibe un dato más: que vas a pie y por dónde caminas dentro del juego.

**Qué se hizo**
- Mensaje nuevo `pie` en la sala (`servidor/salas/sala.js`): se reenvía y no se guarda; mismo tope que las posiciones; no en carreras ni de pasajera.
- `en-linea.js`: `paso(dt, vehiculo, corriendo, pie)` lo manda; `pies` trae a las demás personas a pie, con fundido de 250/200 ms; su auto, `aPie`.
- La escena dibuja a cada una con la excursionista (máx. 8 a 150 m) y su auto estacionado sin conductor; el apodo flota sobre ella.
- Caravana (orden, metros, llegada), mesa de las paradas y mandados las cuentan donde caminan; no se pide aventón a un vehículo estacionado.

**Privacidad:** `VERSION_LEGAL` 2026-12-19.1 (aviso y resumen, es/en), `docs/DERECHOS-Y-LICENCIAS.md` y `CLAUDE.md`. La figura sale del número en
la sala: no se manda si la persona eligió «mijo» o «mija».

**Cómo probar:** `npm test` y `npm run qa:manejo-pie-en-linea` (dos personas reales en navegador, 390 y 1280). El Worker `granma-salas` se publica
antes que la app (la sala vieja cerraría la conexión al recibir `pie`).

## Manejar en línea: la figura que eligió cada quien (dic 2026)

Pedido del dueño («Si», dic 2026): que los demás vean caminar a cada persona con la figura que eligió («mijo» o «mija»), no una por su número.

**Qué se hizo**
- Sala: `hola` trae `quien` (`el` | `ella`) y `{t:'fig', q}` la cambia a media partida (un cambio por segundo; inválida es mensaje malo). Se reparte en
  la bienvenida, en `entra` y como `fig`. Vive solo en la memoria de la conexión; en carreras y pistas no se recibe ni se reparte.
- `en-linea.js`: manda la mía (`o.quien`, de `figuraJuego()`), `cambiarFigura(q)` (si se cambia dos veces en un segundo, el último llega al cumplirse
  el segundo) y dibuja a quien camina con la suya; si su app es vieja y no la mandó, por su número.
- `manejo.js`: al elegir otra figura en el juego, `figuraEnSala(q)` avisa a la sala.

**Privacidad:** `VERSION_LEGAL` 2026-12-19.2 (aviso y resumen, es/en), `docs/DERECHOS-Y-LICENCIAS.md`, `CLAUDE.md` y el README del Worker.
**El Worker `granma-salas` se publica antes que la app** (si no, la sala tomaría `fig` como mensaje malo).

## Manejar en línea: cada quien elige su apodo en las salas abiertas (dic 2026)

El dueño pidió que cada persona pueda elegir su nombre o apodo. Antes, en las salas abiertas (ciudad, viajes, paseos, mar y carreras en vivo) el apodo
solo era al azar («Colibrí 27»); ahora sigue siendo el de entrada, pero «Cambiar apodo» deja escribir el propio.
- Cliente: `apodoValido` (mismo filtro que `servidor/comun/apodo.js`, vigilado por `test/manejo-apodo.test.mjs`) avisa antes de entrar si no pasaría; si ya
  lo trae alguien de la sala se entra como «Chayo 2». Quien lo cambia estando dentro sale y vuelve a entrar. Se guarda solo en el teléfono (`apodoVivo`).
- El servidor **no cambia** (ya filtraba apodos): no hace falta publicar el Worker.
- **Privacidad:** `VERSION_LEGAL` 2026-12-19.3 (es/en): se puede escribir el apodo y se pide no usar el nombre completo (lo ve gente que no conoce a la persona);
  `docs/DERECHOS-Y-LICENCIAS.md`, `CLAUDE.md`, `servidor/salas/README.md` y las specs al día.
- Riesgo asumido: un apodo escrito puede ser un nombre real o ofensivo que el filtro no atrape; quien lo vea puede dejar de ver a esa persona.
