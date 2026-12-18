# SPEC: videos «Antes de leer» (contexto de cada libro)

Pedido del dueño (dic 2026): antes de leer un libro en el Camino de las Escrituras, un video que explique su contexto, bien explicado, serio con la Biblia, sin sacar palabras de contexto, con cosmovisión cristiana y corazón misionero.

## Qué es
- Botón «Antes de leer: mira el contexto» arriba de la ficha de estudio del libro y en la lectura del día cuando empieza un libro que tiene video. Después de verlo dice «Ver otra vez el contexto».
- Reproductor vertical 9:16 (pantalla completa en celular, centrado en escritorio): escenas ilustradas con código (SVG), cámara lenta y paralaje, subtítulos palabra por palabra con 1 o 2 palabras clave en recuadro, la línea en el otro idioma abajo (botón ES + EN) y la referencia de cada frase.
- Fichas de cita: el versículo sale de `data/biblia/` (RV1909 en español, KJV en inglés), máximo 4 versículos.
- Pantalla final: todos los pasajes que respaldan el video (cada uno abre el pasaje), el aviso de internet e IA, y «Leer {Libro} 1».
- Controles: anterior, pausa, siguiente, idiomas, sonido (≥ 44 px). Teclado: Espacio, ← →, Escape. Pausa sola con la pestaña oculta.
- Narración: voces grabadas con IA cuando el libro las tiene todas (`voces: true` en su archivo; `js/escrituras/voces.js`), con su sello «Voz de narrador generada con IA». Si no, la voz del teléfono (perfiles `narrador`, `curioso` y `curiosa`).

## Contenido (`scripts/datos/escrituras/videos.json`)
- Cada escena: `id`, `arte`, `variante` opcional, frase `es`/`en` (≤ 190 caracteres, sin comillas), `clave` (1-2 por idioma, literales en la frase), `base` (pasajes que la respaldan) y `cita` opcional.
- Reglas que vigila `scripts/validar-escrituras.mjs`: 6 a 16 escenas, artes conocidos, referencias que existen, al menos un pasaje del Nuevo Testamento (cada libro apunta a Jesús), no termina en cita y dura ≤ 170 s por idioma.
- Reglas de redacción: nada copiado de otros videos o proyectos; la autoría tradicional se dice como tradición; nada que tome partido entre iglesias; la misión se dice con la Biblia (Gn 12:3, Mt 28:19-20, Hch 1:8), sin nombrar organizaciones.

## Movimiento
Solo `transform` y `opacity` con WAAPI y un reloj de `requestAnimationFrame`; sin librerías. Con «reducir movimiento» solo hay fundidos de 120 ms y las palabras se ven completas. La interfaz responde en ≤ 300 ms.

## Pruebas
- `test/escrituras-video.test.mjs`: validador (casos buenos y malos), todas las escenas se dibujan, palabra clave y duración.
- `npm run qa:escrituras-video`: navegador real a 390 y 1280 px, en español, en inglés y con reducir movimiento.

## Éxodo y Levítico (dic 2026)
- Éxodo (14 escenas): de la esclavitud a la tienda donde Dios vive con su pueblo; la Pascua apunta a Jesús, el Cordero de Dios, y el llamado de Éx 19:5-6 a 1 Pedro 2:9.
- Levítico (11 escenas): cómo vivir cerca de un Dios santo; ofrendas, sacerdotes, el Día de la Expiación (Heb 9-10), el amor al prójimo y al extranjero, las fiestas y el jubileo (Lc 4:18-19).
- 16 escenas nuevas y un acabado común para todas: bruma entre capas, lomas con filo de luz, nubes de cúmulo, llamas de varias lenguas, viñeta y grano de papel fijos encima de la cámara (no se mueven con ella).
- Para niños: la señal de la Pascua se dibuja como una franja en el dintel, sin escenas de violencia.

## Antiguo Testamento, tanda 1: Números a Rut (dic 2026)
- Números (11): el campamento, la bendición de Nm 6:24-26, la nube, los espías, la serpiente de bronce que apunta a Jn 3:14-15 y Balaam.
- Deuteronomio (11): el Shemá (Dt 6:4-5), enseñar en casa, el amor al extranjero, escoger la vida, el monte Nebo y el profeta como Moisés (Hch 3:22).
- Josué (11): Jos 1:9, Rahab, el Jordán, Jericó, los tiempos duros contados con cuidado (Gn 15:16, Dt 9:4-5), ninguna promesa falló y Josué/Jesús, «Dios salva».
- Jueces (9): el ciclo, Débora, Gedeón, Sansón que clama, Jue 21:25 y Jesús el Rey (Lc 1:32-33).
- Rut (9): Rut 1:16, las espigas de Lv 19:9, Booz el redentor y Rut en la familia de Jesús (Mt 1:5, Gá 4:4-5).
- 19 escenas nuevas; para niños, sin batallas: Jericó se dibuja con los muros que caen y Sansón clamando entre columnas.

## Estilo plática, mapa del libro y modo pizarrón (dic 2026, piloto: Génesis)
Tomado de dos videos de referencia del dueño (solo la técnica; el guion y los dibujos son propios).
- **Guion de plática** (`platica: true`, hasta 20 escenas, ≤ 170 s): una `pregunta` central, al menos 3 escenas con `voz: "pregunta"` (sin cita ni
  palabra) y la guía que explica (`voz: "guia"`). La tarjeta de título dura `PORTADA_S` (2,6 s).
- **Mapa del libro**: el video lleva `partes` (2 a 4, `{caps:[desde,hasta], es, en}`, seguidas y hasta el último capítulo; nombres ≤ 34 letras) y,
  si la hay, `bisagra` (el capítulo donde empieza una parte). Las escenas con `mapa: true` o `mapa: "bisagra"` lo muestran; la guía lo explica.
  Obligatorio en la plática: cada libro explica primero cómo está armado.
- **Palabra original**: una escena con `palabra: {ficha, pron:{es,en}}`. La palabra sale de `fichas.json`; el reproductor muestra la escritura
  original (de derecha a izquierda si es hebreo), la transliteración, cómo se dice, el sentido, su eco en griego y el versículo.
- **Subtítulos por trozos** (`trozos` en `escenas.js`): ≤ 40 letras, cortan en la puntuación y nunca terminan en artículo o preposición.
- **Pizarrón solo al iniciar el libro** (dic 2026, lo pidió el dueño): la portada, la pregunta y las escenas del mapa van en pizarrón; desde la primera escena de la historia, los dibujos animados de siempre; el botón «Pizarrón» lo pone en todo el video para quien lo prefiera (se recuerda en el teléfono). **Modo pizarrón** (`dibujar(…, {pizarron:true})`): cada color pasa a tinta, gris o papel por su luz; el fondo (cielo, lomas,
  suelo, agua y muros) queda en papel con contorno y tono por capa. La tinta se dibuja de izquierda a derecha (1,1 s, `transform`).

- **Pausas para pensar** (`piensa: {es, en, base}` en 2 a 3 escenas de la guía, nunca en la última): al terminar la escena el video se
  detiene con la pregunta y espera a la persona («Ya lo pensé · Seguir»). **Para platicar** (`platicar`: 3 preguntas `{es, en, base}` al
  final, una apunta a Jesús con el Nuevo Testamento). Las dos son abiertas, terminan en «?», ≤ 130 letras y sin respuesta mala.
- **Libro 3D**: con dos partes, el mapa es un libro abierto cuyo lomo es la bisagra; la página derecha se abre por el lomo (820 ms,
  `rotateY`) y, en la escena de la bisagra, las páginas se doblan 14°.

## Reglas que salieron de la revisión contra Génesis
- El mapa del libro va en las primeras escenas, seguido, y siempre en papel (pizarrón).
- La palabra original abre con el idioma en que se escribió el libro: en el Nuevo Testamento la escena lleva `palabra.idioma: "gr"`.
- Todo video abre con un dibujo (pregunta o narración), nunca con el papel vacío salvo el piloto de Génesis.

## Cada dibujo se refiere a su pasaje (dic 2026)
- Catálogo: `scripts/datos/escrituras/artes/*.json`. Cada arte dice `que` muestra y sus `pasajes` (`sal`, `gen1`, `gen12-36`, `exo2:1-10`; `NT` es cualquier libro del Nuevo Testamento). Cada grupo de libros trae su archivo; `amplia` agrega pasajes a un dibujo que ya existe.
- El validador exige que el dibujo de cada escena corresponda a uno de sus pasajes (`base`). `pergamino` es la única lámina `libre` (solo con mapa, cita, palabra o pregunta); `naciones-luz` es de `cierre` y puede terminar cualquier video.
- Código: los trazos compartidos están en `js/escrituras/trazos.js`; los dibujos de Génesis a Rut, Salmos y Juan en `js/escrituras/escenas.js`; los demás, por grupo de libros, en `js/escrituras/artes/` (cada archivo exporta sus artes; el reproductor los suma a `ARTES` con `cargarArtes` solo al abrir un video que los usa, ver «Carga por libro»).
- Revisar un dibujo: `node scripts/ver-artes.mjs <arte> [...]` (hoja en `.qa/artes/`, en color y en pizarrón).

## Carga por libro (dic 2026)
- `data/escrituras.json` es el índice: lugares, libros, fichas y, de cada video, solo `titulo` y `seg` (`es`/`en`, para «unos N min»).
- `data/escrituras/videos/<libro>.json`: el guion completo y `modulos`, los archivos de `js/escrituras/artes/` que dibujan sus escenas.
  Los arma `partirEscrituras` (en `scripts/validar-escrituras.mjs`) al correr `npm run build`.
- Al tocar «Antes de leer» se baja ese archivo y `cargarArtes(modulos)` importa solo esos dibujos; lo ya cargado no se vuelve a pedir.
  Si falla (sin internet y sin la app guardada), el botón lo dice y se puede volver a tocar.
- Todos van en el núcleo del service worker: sin internet siguen sirviendo.
- Las herramientas en Node cargan todos los dibujos con `scripts/artes-todas.mjs` (que también avisa si dos archivos usan el mismo nombre).
- El dibujo termina arriba de la franja de controles (`--ev-banda`) y se apoya en su piso (`xMidYMax slice`): si sobra alto se recorta el
  cielo, nunca los pies de los personajes.

## Antiguo Testamento, tanda 2: 1 Samuel a 2 Crónicas (dic 2026)
- Seis videos (16 o 17 escenas, 130 a 160 s): 1 Samuel, 2 Samuel, 1 Reyes, 2 Reyes, 1 Crónicas y 2 Crónicas. Mapa de tres partes en los seis.
- 46 dibujos nuevos en `js/escrituras/artes/samuel.js`, `reyes.js` y `cronicas.js`, con su catálogo en `scripts/datos/escrituras/artes/`. Solo reúsan de los anteriores el pergamino, la cruz, «todos los pueblos», el pastor (1 Samuel 16), el arpa (2 Samuel 22) y la aldea con ídolo (1 Reyes 11 y 2 Reyes 17).
- Cómo se hace cada tanda: un ayudante por grupo de libros escribe el guion y sus dibujos; se revisa texto, pasajes y cada dibujo en color y pizarrón; luego validador, pruebas y `scripts/qa-escrituras-platicas.mjs` en navegador real.
- Reglas nuevas de revisión: cada video usa al menos 7 dibujos de historia distintos, ninguno más de 3 veces y nunca dos narraciones seguidas con el mismo; nada en el dibujo que no esté en el pasaje (ni adornos de fiesta).

## Antiguo Testamento, tanda 3: Esdras a Eclesiastés (dic 2026)
- Seis videos (16 a 18 escenas, 136 a 159 s): Esdras, Nehemías, Ester, Job, Proverbios y Eclesiastés. Mapa de tres partes en cinco; Nehemías, de dos con bisagra en el capítulo 8.
- 48 dibujos nuevos en `js/escrituras/artes/retorno.js`, `ester-job.js` y `sabiduria.js`, con su catálogo. En los libros de sabiduría cada dibujo es la imagen que usa el propio pasaje (la hormiga, el compás sobre el abismo, el cordón de tres hebras). Reúsan a Ciro con la puerta abierta (Esdras 1:1-4) y a la reina de Sabá (Mateo 12:42).
- Tono: Ester sin el final de Amán ni 9:1-16; Job «fue probado», sin nombrar al acusador; de Eclesiastés 3 solo se nombran plantar, llorar, reír y abrazar.
- Reglas nuevas de revisión: la postura del dibujo sigue al versículo (sentado, de pie, de rodillas); una cita se revisa también en la King James antes de ponerla; una pausa «Piensa» no repite una pregunta «Para platicar».

## Antiguo Testamento, tandas 4 y 5: de Cantares a Nahúm (dic 2026)
- Doce videos (15 a 17 escenas, 134 a 157 s): Cantares, Lamentaciones, Isaías, Jeremías, Ezequiel, Daniel, Oseas, Joel, Amós, Jonás, Miqueas y Nahúm. Mapa de tres partes en nueve; Daniel, de dos (historias y visiones); Jonás, de dos con bisagra.
- 87 dibujos nuevos en `js/escrituras/artes/cantos.js`, `profetas-mayores.js`, `exilio.js`, `oseas-joel.js`, `amos-jonas.js` y `miqueas-nahum.js`, con su catálogo. En los profetas el dibujo es la imagen que usa el propio pasaje (la brasa, el alfarero, el valle de huesos, la langosta, la plomada, la calabacera, las rejas de arado).
- Tono: Daniel sin el capítulo 5; la esposa de Oseas «se fue lejos»; Nahúm, por el refugio (1:7) y las buenas nuevas (1:15), sin describir la caída de Nínive.
- Reglas nuevas de revisión: cada imagen sale de su contexto y cada contexto tiene su imagen (lo que el dibujo muestra debe estar en el pasaje de su escena, y el catálogo anota de qué versículo sale cada objeto); las escenas siguen el orden de los capítulos; la narración de una visión va antes de su cita; ningún objeto moderno (ni rayas de carretera).

## Tanda 6: de Habacuc a Malaquías, y Mateo (dic 2026)
- Seis videos (16 a 18 escenas, 135 a 152 s): Habacuc, Sofonías, Hageo, Zacarías, Malaquías y Mateo. Mapa de tres partes en Habacuc, Sofonías y Zacarías; de dos con bisagra en Hageo; de cuatro en Malaquías y Mateo.
- 48 dibujos nuevos en `js/escrituras/artes/habacuc-sofonias.js`, `hageo-zacarias.js` y `malaquias-mateo.js`, con su catálogo. Mateo es el primer libro del Nuevo Testamento hecho con este procedimiento: su palabra original lleva `idioma: "gr"` y reúsa los dibujos que ya existían de la cena, el bautismo, la entrada en el asno, la cruz y la tumba vacía.
- Tono: Mateo cuenta el capítulo 27 en una sola frase suave; Zacarías 3 sin el acusador; Habacuc 1:6 como «un pueblo fuerte vendría».
- Reglas nuevas de revisión: ninguna tarjeta de cita lleva palabras duras en RV1909 ni en KJV (se revisan las dos); el dibujo no adelanta lo que el versículo dice que todavía no pasa (Hageo 2:19, plantas sin fruto); lo que el dibujo muestra se nombra en la narración (la paloma del bautismo).

## Tanda 7: de Marcos a 2 Corintios (dic 2026)
- Seis videos (15 a 17 escenas, 143 a 160 s): Marcos, Lucas, Hechos, Romanos, 1 Corintios y 2 Corintios. Mapa de tres partes en Marcos, Hechos y 2 Corintios; de cuatro en Lucas, Romanos y 1 Corintios.
- 44 dibujos nuevos en `js/escrituras/artes/marcos-lucas.js`, `hechos-romanos.js` y `corintios.js`, con su catálogo. En las cartas, cada dibujo es la imagen que usa la propia carta (el vaso de barro, el espejo, el cuerpo y sus miembros, la semilla) o lo que el texto cuenta de quien escribe y de quien recibe.
- Tono: la cruz se cuenta en una frase suave y va en su lugar según el orden de los capítulos; Lucas lleva una sola cita (19:10); 1 Corintios no entra en la cena del Señor; Hechos cuenta a Saulo en el camino sin detalles duros.
- Reglas nuevas de revisión: en un mapa de cuatro partes, ningún título lleva palabras de más de 8 letras (lo comprueba `scripts/qa-escrituras-platicas.mjs` a 390 px); en las cartas no se cuentan tradiciones ni «quizá», y el dibujo no agrega gestos, personas ni objetos que el pasaje no nombra.

## Tandas 8 a 11: de Gálatas a Apocalipsis, y los libros de un solo capítulo (dic 2026)
- Veinte videos, con los que quedan hechos **los 66 libros**: Gálatas, Efesios, Filipenses, Colosenses, 1 y 2 Tesalonicenses, 1 y 2 Timoteo, Tito, Hebreos, Santiago, 1 y 2 Pedro, 1 Juan y Apocalipsis (15 a 18 escenas, menos de 170 s), y Abdías, Filemón, Judas, 2 Juan y 3 Juan (12 a 14 escenas, de 105 a 130 s).
- 134 dibujos nuevos en once archivos de `js/escrituras/artes/` (`galatas-efesios`, `filipenses-colosenses`, `tesalonicenses`, `timoteo`, `tito-hebreos`, `santiago-pedro`, `pedro-juan`, `apocalipsis`, `abdias`, `filemon-judas` y `cartas-juan`), cada uno con su catálogo en `scripts/datos/escrituras/artes/`.
- **Mapa por versículos.** Un libro de un solo capítulo no se puede partir por capítulos. Para Abdías, Filemón, 2 Juan, 3 Juan y Judas, `partes` lleva versículos (`[[1,7],…]`): el validador exige que vayan seguidas del 1 al último versículo, la bisagra es un versículo, el video sale con `porVersos: true` y el reproductor escribe «v. 1–7». El límite de estos videos es de 10 a 14 escenas, al menos 70 s y al menos 5 dibujos propios.
- Tono: Apocalipsis cuenta las cartas, el trono, el Cordero y la ciudad nueva, y de lo demás solo dice «tiempos difíciles»; 2 Pedro 2 va en una escena suave; Judas cuenta las nubes sin agua y los árboles sin fruto (1:12) y deja fuera los ejemplos duros; Abdías cuenta que Edom se quedó mirando y deja fuera los versículos de castigo.
- Reglas nuevas de revisión: la misma persona se ve igual en todas las escenas de un video (se guarda como constante en el archivo de dibujos); quien escribe preso se dibuja en el mismo cuarto en todas sus escenas; a quien el texto describe se le dibuja como lo describe (cabellos blancos en Apocalipsis 1:14, el arco iris como esmeralda en 4:3); y en las cartas, «Para platicar» usa citas del propio libro.

## Voces grabadas (dic 2026)
- El dueño eligió la voz del hombre sereno para el narrador (muestra A) y pidió que **quien pregunta sea según la persona**: la joven con «mija», el joven con «mijo» o sin elegir (`vozDeEscena`).
- Cada escena de guía tiene `narrador/<id>.<es|en>.m4a`; cada pregunta tiene las dos voces (`curioso/` y `curiosa/`). El build marca `voces: true` solo en los libros completos y falla si sobra una grabación sin escena.
- Se generan con `Qwen3-TTS` clonando la muestra aprobada (misma voz en todas las frases), se revisan con Vosk (claridad ≥ 0,8, hasta 3 intentos) y se terminan a 48 kbps en mono.
- Las dos voces que preguntan son la versión «con más emoción» que el dueño aprobó después de oír el primer video (la primera le pareció plana).
- Primera tanda (los 9 libros del piloto): Génesis, Éxodo, Levítico, Números, Deuteronomio, Josué, Jueces, Rut y 1 Samuel ya tienen todas sus voces, también la lectura de su ficha de cita (un libro entra solo cuando tiene todas sus frases; mientras, usa la voz del teléfono). Los otros 57 se publican de 6 en 6 conforme se graban.

## Jesús, dibujado (dic 2026)
- **Qué pidió el dueño:** que en los videos saliera Jesús, «muy bonito», solo donde le toca, y que se aprovechara lo útil de tres videos que mandó como referencia.
- **Un solo dibujo:** `jesus()` en `js/escrituras/trazos.js`. Segundo diseño (el dueño pidió subir la calidad, con un muñeco de tela como dirección de estilo): cabeza grande (cerca de un tercio del alto), ojos grandes con brillo, mejillas, sonrisa, pelo castaño largo con raya en medio y nacimiento en forma de corazón, barba, túnica clara con mangas de campana, manto terracota con nudo y caída, sandalias y un nimbo de luz. Es **el único rostro dibujado** de los videos (los demás siguen como siluetas de grabado): es a quien se mira. Diseño propio, hecho con código; no se copió ningún personaje ni el muñeco de la foto.
- **Mismas medidas que `persona`** (pies en el punto, posturas de pie, sentado y de rodillas, los mismos brazos y objetos), así que entró donde antes iba una silueta sin mover nada más. Brazos nuevos: `abiertos` y `bendice`.
- **Opciones:** `gloria` (blanco y oro: monte de la transfiguración, ascensión, resucitado, Apocalipsis), `manto: null` (solo la túnica, cuando lava los pies) y `gesto: 'llora'` (ojos cerrados, sin sonrisa y una lágrima, cuando llora por Jerusalén).
- **Nunca con cabello blanco (regla del dueño, dic 2026):** el color del pelo y de la barba ya no es una opción del dibujo; siempre es castaño, también en la visión de Apocalipsis 1, y la narración de `apo-05` ya no lo menciona (dice la ropa hasta los pies y el cinto de oro, que sí están en el texto).
- **Dónde sale:** en 26 dibujos (49 escenas de 16 libros), solo donde el pasaje habla de él en persona. **No** sale donde el texto habla de otra figura (el cuarto hombre del horno, el hijo de hombre de Daniel, el siervo de Isaías 53, el rey de Zacarías 9) ni en las láminas sin personajes (la cruz, las naciones).
- **La tumba vacía** tiene dos formas: por omisión, Jesús resucitado; con la variante `angel`, el ángel. Mateo 17 y Marcos 16 llevan `angel` porque ahí el texto dice que habló el ángel.
- **Movimiento:** el cuerpo respira muy leve (gancho `.vivo`: escala 1 → 1,006 × 1,014 en 3,8 s, desde los pies, solo `transform`), **parpadea** (gancho `.parpadea`: los ojos se cierran y abren en unos 300 ms cada 4,3 s, solo `transform`; cuando llora no parpadea porque ya tiene los ojos cerrados) y el nimbo respira con las demás luces (`.luz`). Es actuación de personaje, no interfaz; se pausa con el video y no existe con «reducir movimiento».
- **El subtítulo no le tapa el rostro:** en las escenas donde sale, el reproductor mide una vez dónde quedó su cara (`data-rostro`) y escribe el subtítulo arriba de su cabeza, o debajo de la barba si arriba no cabe (`acomodarSub` en `js/escrituras/video.js`). No es animación; se vuelve a medir al girar el teléfono. En las demás escenas el subtítulo sigue a media pantalla.
- **Modo pizarrón:** mejillas, ojos y lágrima van sin contorno (`stroke="none"`), porque ahí el CSS le pone tinta a toda figura sin trazo y el rostro se llenaba de aros.
- **De los videos de referencia se tomó una sola idea**, con palabras propias: el yugo es para dos. `mat-09` ahora dice «Un yugo une a dos para jalar juntos», su pausa para pensar pregunta por el cansancio de quien lo ve, y el dibujo `descanso-yugo` muestra un yugo de dos lugares con luz en el que queda libre. Para no pasar de 170 s, `mat-10` se acortó a «Escucha su invitación». Lo del mensajero de Isaías ya estaba en `isa-10`; el tercer video no traía contenido.
- Lo vigila `test/escrituras-video.test.mjs` («Jesús: un solo dibujo…»): posturas y brazos sin valores rotos, el gesto de llanto, que pedir otro color de pelo no cambie nada y que ningún dibujo lo pida, los contornos del pizarrón, la variante del ángel en `mat-17` y `mar-16`, y que la respiración y el parpadeo solo usen `transform` dentro del bloque que respeta «reducir movimiento».

## Sana doctrina y sin acusar (dic 2026)
- **Qué pidió el dueño:** que los guiones sigan la sana doctrina como Pablo la enseña en sus cartas y que no acusen a nadie, siguiendo el contexto bíblico (Juan 8:10-11, «Ni yo te condeno»).
- **Cómo se revisó:** tres lectores leyeron los 66 guiones completos contra su pasaje (RV1909/KJV) y después se barrió todo con un script. Encontraron 23 puntos; cada uno se comprobó contra el texto antes de tocarlo.
- **Qué cambió:** 9 frases narradas (`jue-09`, `1sa-11`, `isa-05`, `isa-09`, `jer-16`, `mal-12`, `apo-05`, `jud-06`, `2ti-15`), 5 escenas a las que les faltaba el pasaje que respalda lo que dicen (`2sa-16`, `2te-08`, `2pe-15`, `1jn-13`, `ecl-14`) y 5 preguntas que sonaban a regaño o a lista de culpas (`job-07`, `abd-06`, `mal-09`, Filemón y 1 Corintios). Ejemplos: de Sansón ya no se dice que «lo traicionó su debilidad», se cuenta que reveló su secreto y al final clamó a Dios; de los que dejaron a Pablo se cuenta lo que él pidió: que no se les tomara en cuenta.
- **Con su voz nueva:** `gen-14` (ya no dice que esa familia «falla mucho»: «también se equivoca»), `num-09` y `num-13` son de libros con voz grabada; su texto se publicó junto con las 6 grabaciones nuevas.
- **Segunda lectura, solo de tono (mismo mes):** el dueño repitió el pedido y se leyó todo otra vez con un solo lente (etiquetas, regaños, juicio sin gracia, cabello blanco), ahora también las **66 fichas de estudio**. No apareció ninguna etiqueta ni cabello blanco; se afinaron 4 puntos menores: `jos-11` (Génesis 15:16 no dice que Dios esperara «el cambio» de esos pueblos: ahora «esperó siglos antes de actuar»), `2ti-07` (la pregunta sonaba a ganarse los frutos trabajando), `jud-05` (la pregunta señalaba a un grupo; ahora pregunta por las imágenes de la advertencia) y la ficha de Hageo (decía que «cuidaban su comodidad», un motivo que el texto no nombra; ahora cita Hageo 1:9 y el «Yo soy con vosotros» de 1:13).
- **Lo que decidió el dueño:** cambiar `jua-15` (decía «a su casa, a su ciudad», que no está en Juan 20:21 ni en Hechos 1:8; ahora «enviado a ser su testigo hasta lo último de la tierra») y `flm-06` (ya no repite que Onésimo «fue inútil»; dice lo que Pablo afirma ahora de él: que es útil para Filemón y para él). Se quedan como están `ecl-14` («reina de Sabá», con 1 Reyes 10:1 de respaldo) y `1cr-03`.
- **Regla que queda:** `CLAUDE.md` («sana doctrina, sin acusar a nadie, y Jesús nunca con cabello blanco») y la skill `contenido-granma`. El validador (`SIN_ACUSAR`, `CABELLO_BLANCO`, `tonoDelVideo` en `scripts/validar-escrituras.mjs`) rechaza en frases y preguntas las etiquetas que acusan a una persona o a un pueblo, las frases que señalan a quien ve el video y el cabello blanco. El script no entiende doctrina: los guiones nuevos se leen completos contra su pasaje antes de publicarse.

## Fidelidad al texto (dic 2026)
- **Pedido:** todo lo que el video dice **del pasaje** sale como sale en la Biblia; el contexto verdadero (cultura, costumbres, tiempos, geografía, historia, autoría, glosas de la lengua) se queda, con su fuente y el aviso de internet/IA.
- **Método:** tres lectores (uno por parte: AT, NT, fichas) contra `data/biblia/{rv1909,kjv,web}`, solo reporte. Cuatro clases: A (contradice el texto), B (dice algo que el texto no dice), C (es contexto: se queda) y D (duda). 347 hallazgos: AT 115, NT 120, fichas 112.
- **Aplicación:** cambios por reemplazo exacto de cadenas (el archivo `videos.json` está formateado a mano y nunca se reserializa) y validador en 0 problemas; las palabras clave se mantienen literales en el texto.
- **Concesiones:** cuando la palabra clave obliga a una palabra que el texto no trae literal, se dejó la más cercana y se anotó (num-12, eze-07, ose-03, lev-05, hab-05, 3jn-06).
- **Voces:** cualquier cambio de texto obliga a regrabar su clip; `scripts/qa-escrituras-voces.mjs` y la comparación del reconocedor contra el guion detectan clips viejos.

## Siguiente
1. Los otros 9 videos pasan al estilo combinado (lo narrado + la plática), en tandas de 3: Éxodo, Levítico, Números, Deuteronomio, Josué, Jueces, Rut, Salmos y Juan ya están: los 9 quedaron en estilo combinado.
2. Voz de narrador con IA: hecha en los 9 primeros libros (ver «Voces grabadas»); faltan los demás, por tandas.
3. Los 66 libros ya tienen su video (las tandas 2 a 11, de Samuel a Apocalipsis, y los cinco libros de un solo capítulo, con el mapa por versículos).
4. Lo que sigue en el código: sacar los videos y sus dibujos a archivos por libro que se cargan al abrir cada video, para que la app no cargue todo de golpe.
