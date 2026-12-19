# Derechos y licencias de Granma Sazón

Revisión hecha sobre el contenido del repositorio. **No es asesoría legal**: es un inventario para que el dueño (y, si
la app se vende, un abogado) sepa qué hay, de quién es y qué falta. Se actualiza cada vez que entra algo de terceros.

## 1. Lo que es propio (creación original del proyecto)

| Qué | Dónde | Notas |
|---|---|---|
| Código de la app | `js/`, `css/`, `sw.js`, `scripts/` | Sin frameworks ni librerías (salvo el Oído, abajo) |
| Personajes Granma y el Abuelo, logo e íconos | `assets/personajes/`, `assets/logo/`, `assets/iconos/` | Dibujados por código (`scripts/gen-personajes.mjs`, `gen-logo.mjs`). No imitan personajes ni marcas existentes |
| Relatos, capítulos, consejos, cotorreos, vocabulario, glosarios | `scripts/datos/` | Escritos para la app. Los refranes son dichos populares de uso común, sin atribuir a personas |
| Historias 3 y 4, pláticas, frases coloquiales y reglas | `scripts/datos/*.json` | Escritas para la app. (La Historia 2, «Granma a los 25: cómo conocí a Dios», se quitó a pedido del dueño en dic 2026.) Los chistes de ejemplo son juegos de palabras populares, sin autor |
| Historia 3 y recetas de fiesta | `scripts/datos/historia3.json`, `recetas-fiestas.json` | Escritas para la app con los recuerdos del dueño. El verso de la piñata («Dale, dale, dale…») es un canto tradicional mexicano sin autor conocido; es la única letra de canción que se cita |
| Recetas | `scripts/datos/recetas.mjs` | Redacción propia de platillos tradicionales (la lista de ingredientes de un platillo tradicional no tiene dueño; la redacción sí es nuestra) |
| Ilustraciones de la Lotería | `assets/loteria/` | Las 54 cartas (la del corazón la mandó el dueño en dic 2026). Generadas con IA (Figma, con el plan del dueño) a partir de descripciones propias de `docs/loteria-prompts.md`; sin texto, sin personajes ni marcas ajenas y sin parecerse a ninguna baraja comercial. En la app se rotulan «Ilustraciones generadas con IA». «Luna» y «sol» llevan rostro (motivo popular; el dueño debe confirmar si las deja). Términos de IA de Figma (revisados en dic 2026, ver la fila de fotos de platillos) |
| Fotos de los platillos | `assets/platillos/` | Aguachile con coco y pescado zarandeado de la cocina del mar, los 17 platillos de los menús de los puestos de Manejar y el resto de las recetas: las 58 tienen foto (dic 2026, a pedido del dueño; la lista está en `js/platillos-fotos.js`). Imágenes tipo foto generadas con IA en Figma, con el plan del dueño, a partir de descripciones propias (están en `docs/specs/SPEC-manejo-recetario.md` y `docs/specs/SPEC-manejo-paradas.md`); sin texto, sin personas, sin marcas. En la app se rotulan siempre, junto a la foto y en letra chica, «Imagen ilustrativa generada con IA» («Illustrative image, AI-generated»): no son el platillo de ningún negocio ni de ninguna persona. Uso en el negocio (revisado el 15 dic 2026 en las tres páginas de Figma): (1) Términos de Servicio (figma.com/legal/tos, 1.1): una cuenta gratis puede usarse «for business or personal purposes», así que el plan Starter sí sirve para uso comercial; (2) Términos de IA (figma.com/legal/ai-terms, 2): «Customer retains all right, title, and interest in Customer's Input and Output», y lo generado cuenta como contenido del cliente; ninguna página limita publicarlo fuera de Figma ni ganar dinero con él; (3) Política de uso aceptable (figma.com/aup): no se puede hacer pasar lo generado con IA como «solely human generated» ni quitarle marcas que lo identifiquen (2(m)), ni usarlo para engañar (3(a)) o violar derechos de otros (3(h)); por eso el rótulo va siempre a la vista; también aplican las políticas de uso de quien hace el modelo de IA (sección 4) y no se usan estas imágenes para entrenar modelos de terceros (2(r)); (4) las funciones de IA de Figma son solo para mayores de 18 años (Términos de Servicio, 2.1); (5) el cliente revisa a mano lo generado («human review», Términos de IA, 6; hecho con las hojas de contacto antes de subirlas) y lo generado puede no ser exclusivo; (6) Figma no garantiza que lo generado no se parezca a algo protegido (Términos de Servicio, 5.3) y, si hubiera un reclamo, responde el dueño y debe cubrir a Figma (6.1); su protección de derechos de autor es solo para los planes Organization y Enterprise (el del dueño es Starter). Para bajar ese riesgo, las descripciones piden platillos genéricos, sin texto, sin personas reales, sin logos ni marcas y sin imitar a ningún restaurante. Revisión hecha por Claude, no es asesoría legal: el dueño decide si quiere confirmarlo con un abogado de propiedad intelectual, sobre todo si la app empieza a vender. Si una no carga, se ve el dibujo hecho con código o el platillo queda solo con su texto, como antes |
| Animaciones, sonidos | `assets/animaciones/`, `js/sound.js` | Los sonidos se sintetizan en el teléfono: no hay archivos de audio ni música de terceros |
| Tipografías | — | Solo las del sistema del teléfono (Georgia, system-ui). No se distribuye ninguna fuente |
| Fotos | — | No hay fotos. Si se agregan, deben ser del dueño o con permiso por escrito |

## 2. Lo que es de dominio público

| Qué | Estado | Cuidado |
|---|---|---|
| Reina-Valera 1909 | Dominio público | El texto no se modifica (lo vigila `scripts/datos/biblia-huella.json`) |
| King James Version (1769) | Dominio público en casi todo el mundo | En el **Reino Unido** la Corona conserva una patente de impresión. Si algún día se vende ahí, revisar |
| World English Bible | Dominio público | «World English Bible» es una marca: se puede usar el nombre solo si el texto no se altera (no se altera) |
| Forma de los 32 estados de México (`data/mapa-mexico.json`, de El camino por México) | Natural Earth, «admin-1» a 1:10 M: **dominio público** (no pide permiso ni atribución; se agradece en Perfil → Créditos) | Se simplificó y reproyectó con `scripts/mapa-mexico.mjs`; no se usan límites de otras fuentes con licencia |
| Costas del mapa bíblico (`data/mapa-escrituras.json`, de El Camino de las Escrituras) | Natural Earth, «Land» a 1:10 M (vía world-atlas): **dominio público** (se agradece en Perfil → Créditos) | Se convirtió en una rejilla de distancia a la costa con `scripts/mapa-escrituras.mjs`. Ríos, lagos y montañas son trazo propio y aproximado (`js/escrituras/geografia.js`) |

**No incluidas por tener derechos vigentes:** Reina-Valera 1960 (Sociedades Bíblicas), NTV y NLT (Tyndale House). El código para
conectarlas existe pero está apagado; ningún texto suyo está en el repositorio (lo vigila una prueba).

## 3. Lo que es de terceros (con licencia abierta)

Solo el **Oído de Granma** (`assets/oido/`): Vosk y sus modelos de inglés y español, licencia **Apache-2.0**. Detalle, titulares, huellas y
dónde consta cada licencia: `assets/oido/LICENCIAS.md`. Obligaciones que ya se cumplen: se distribuye el texto de la licencia
(`LICENSE-APACHE-2.0.txt`), se conserva el aviso de derechos, los archivos no se modificaron y los créditos aparecen en Perfil.
El modelo de español es el **0.42**, bajado de la página oficial, donde consta como Apache 2.0 (el 0.3 anterior se retiró porque su licencia no estaba a la vista).

## 4. Servicios que usa el teléfono (no son de la app)

| Servicio | Cuándo | Quién responde |
|---|---|---|
| Voces del teléfono (leer en voz alta) | Siempre que la voz está encendida | El sistema del teléfono; corre en el dispositivo |
| Reconocimiento de voz del teléfono | Solo si la persona elige «Que mi teléfono me escuche» | Apple o Google, con sus propias reglas de privacidad. La app pide permiso antes |
| WhatsApp (compartir) | Solo si la persona toca «compartir» | Abre WhatsApp con un texto; la app no envía datos por su cuenta |
| GitHub Pages (respaldo) | Solo si se abre la dirección de respaldo | GitHub registra las visitas como cualquier hospedaje |
| Cloudflare (hospedaje y recordatorio) | Al abrir la app, y solo si se activa el recordatorio diario | Cloudflare registra las visitas como cualquier hospedaje. El recordatorio guarda en una base propia (D1) la dirección de avisos del teléfono y la hora |
| Servicio de avisos del navegador | Solo con el recordatorio diario activado | Google, Apple, Mozilla o Microsoft entregan el aviso al teléfono. El aviso viaja sin contenido |
| Lotería en familia (opcional) | Solo si la persona crea una partida o entra con código | En la base D1 se guarda el apodo (no el nombre), cuántas cartas lleva y quién ganó; se borra solo a las 24 horas |
| Manejar en línea (activado, se puede apagar) | Al manejar por la ciudad, un viaje, un paseo o el mar con «Jugar con otras personas» prendido (viene prendido; aprobado por el dueño en dic 2026), o al crear una sala con código o entrar a una | La sala (un Durable Object de Cloudflare, Worker `granma-salas`) recibe el apodo (al azar o el que escribas en las salas abiertas; se pide no usar el nombre completo), el vehículo y por dónde va dentro del dibujo del juego mientras se juega (no es la ubicación real), y con código además el código y el tiempo de carrera. En las carreras en vivo (sala abierta de cada pista, aprobadas por el dueño en dic 2026) además si la persona se anotó para correr o solo mira y su tiempo de llegada; quien solo mira no manda posición. Con el aventón (aprobado por el dueño en dic 2026) la sala sabe, mientras dura el viaje, con quién va cada pasajera y en qué asiento (por número en la sala, nunca el nombre), y la pasajera no manda posición, y el tablero «Carreras en vivo» solo cuenta cuántos corren y miran por pista (números, sin apodos). En las salas abiertas el apodo lo pone la app al azar («Colibrí 27»): no se escribe. Sin chat: solo saludos y 8 frases fijas que se eligen de una lista (viaja la clave, nadie escribe); cada quien puede dejar de ver a otra persona. Con la voz en vivo (aprobada por el dueño en dic 2026, siempre con solicitud y solo para mayores de 18 en las salas abiertas) la voz va de teléfono a teléfono por el relevo TURN de Cloudflare, sin grabarse ni pasar por la sala; la sala solo recuerda, mientras existe, si cada quien aceptó la voz y dijo tener 18+, quién habla con quién, los bloqueos y los reportes (por número en la sala); las claves del relevo son secretos del Worker y al teléfono solo le llegan credenciales de un solo uso. Con la caravana (aprobada por el dueño en dic 2026) la sala recuerda, mientras dura, a qué parada del lugar va (su clave, nunca texto escrito), quién sigue a quién y a quién quitó la guía (por número en la sala); se olvida al terminar o al salir. A pie (aprobado por el dueño en dic 2026): quien se baja de su vehículo manda que va a pie y por dónde camina dentro del dibujo del juego (posición, rumbo y rapidez; no es la ubicación real), con el mismo tope que la posición del vehículo; la sala solo la reenvía y recuerda si va a pie para avisar cuando se sube; para dibujarla, al entrar se manda si eligió la figura de «mijo» o la de «mija» (y si la cambia a media partida), aprobado por el dueño en dic 2026; vive solo en la memoria de su conexión y en las carreras no se manda a los demás. «Manejar moviendo el celular» lee el sensor de movimiento solo dentro del teléfono: no se manda ni se guarda. No hay base de datos: vive en la memoria de la sala y se borra cuando todos salen (a más tardar a las 2 horas). Código: `servidor/salas/`, `functions/api/manejo/` |
| Cuenta con Google (opcional) | Solo si la persona toca «Entrar con Google» | Google confirma que es ella (permiso `openid`: sin correo ni nombre). En la base D1 se guarda una huella del identificador de Google y el avance, sin el nombre de la constancia ni los avisos. Se borra con «Borrar mi cuenta» |

La app **no tiene analítica, anuncios ni cookies de rastreo**. El avance vive en el teléfono; solo si la persona entra con Google se guarda también en su cuenta (la única cookie es la de esa sesión, `HttpOnly`, y no rastrea).

**Datos que salen del teléfono**, solo si la persona los activa: (1) con los avisos, la dirección de avisos que genera su navegador, la hora y los días
elegidos, en UTC; (2) con la cuenta de Google, una huella de su identificador y su avance (código: `functions/api/cuenta/`); (3) al jugar en familia, el apodo (lotería, 24 horas; manejar en línea, solo mientras dura la sala). En los avisos: No se guarda nombre, correo, idioma ni avance; el texto del aviso lo arma el propio teléfono. Se borra al quitar el recordatorio,
al borrar el progreso, cuando el teléfono deja de existir para el servicio de avisos, o tras 7 días de fallos. Código: `servidor/avisos/`.

## 5. Privacidad y voz

- La voz nunca se guarda ni se sube desde la app. La grabación de práctica vive en memoria y se borra sola en 1 minuto.
- El aviso de privacidad y los términos se aceptan al empezar y están en Perfil (`#/privacidad`, `#/terminos`), en español e inglés. Responsable: Nexer Alan Reveles Coronado, privacidad@granmasazon.app.
- **Voz del Abuelo (generada con IA a partir de la voz real del creador):** el dueño eligió (dic 2026) que el Abuelo hable con **su propio timbre de voz**, tomado de una grabación suya que él mismo subió y aprobó para este uso, y con la **manera de hablar de un abuelito de pueblo de Los Altos de Jalisco** (pausado, cantadito, de voz de pecho), diseñada con IA desde una descripción. Se hizo con el modelo de voz abierto **Qwen3-TTS** (equipo Qwen de Alibaba Cloud), con **licencia Apache 2.0**, que permite el uso comercial; corrió en un equipo propio, sin servicios de pago ni envío de datos de nadie. No imita a ninguna otra persona. La grabación original del dueño **no se sube al repositorio** ni se usa para nada más; si un día pide quitarla, se quitan los audios hechos con ella y vuelve la voz del teléfono. Cada frase del guion (`docs/GUION-ABUELO.md`) se revisó con el Oído de Granma (Vosk) para comprobar que se entiende, y se repitió la que salió mal. Los audios viven en `assets/audio/abuelo/` y viajan en el paquete «Consejos del Abuelo». **Aviso visible:** mientras suena se ve el sello «Voz generada con IA a partir de la voz real del creador / AI-generated voice based on the creator's real voice», y Perfil → Créditos lo explica. Habla en español y en inglés (103 frases en cada idioma); lo que no tiene grabación sigue con la voz del teléfono.
- **Voz de Granma (generada con IA a partir de la voz real de la mamá del creador):** el dueño eligió (dic 2026) que Granma hable con el **timbre de voz de su mamá**, tomado de dos audios cortos que él subió, con su permiso, y con la **manera de hablar de una abuelita mexicana de unos 80 años** (simpática, cantadita), diseñada con IA desde una descripción. Su timbre se mezcló un poco con el de esa abuelita diseñada para que suene de más edad, así que no es una copia exacta de su voz. Se hizo con el mismo modelo **Qwen3-TTS** (licencia **Apache 2.0**), en un equipo propio: ningún modelo se entrenó ni se ajustó con su voz (el modelo la toma solo como muestra al hablar) y no se usa para nada fuera de la app. Los audios originales **no se suben al repositorio** ni se comparten; si ella pide quitarla, se borran los audios hechos con su voz y vuelve la voz del teléfono. Cada frase de `data/frases-granma.json` se revisó con el Oído de Granma (Vosk) y se midió su tono; la que salió mal se repitió. Los audios viven en `assets/audio/granma/` (un archivo `<código>.m4a` por frase en español y `<código>.en.m4a` en inglés) y viajan en los paquetes opcionales «La voz de Granma en español» y «La voz de Granma en inglés». **Aviso visible:** mientras suena se ve el sello «Voz generada con IA a partir de la voz real de la mamá del creador / AI-generated voice based on the real voice of the creator's mother», y Perfil → Créditos lo explica. Habla en español y en inglés (603 frases en cada idioma, con los mismos códigos; las de inglés se revisaron con el Oído en inglés y por tono); en el saludo con el nombre de quien juega sigue la voz del teléfono.

## 6. Lo que le toca al dueño (no se puede resolver desde el código)

1. **Marca «Granma Sazón».** Buscarla y registrarla en el IMPI (clases 9 y 41, por ser app y educación) antes de invertir en publicidad.
   Si se va a ofrecer en Estados Unidos, buscar también en USPTO. Desde aquí no se pudo consultar ninguna de las dos bases.
2. **Aviso de privacidad integral y términos de uso** revisados por un abogado (ahora con más razón: el recordatorio diario guarda un dato en un servidor) si la app se publica en tiendas, cobra, o se dirige a
   menores (en México, LFPDPPP; en Estados Unidos, COPPA para menores de 13 años).
3. **Tiendas de apps:** Apple y Google piden declarar el uso del micrófono y una política de privacidad en una dirección pública.
4. **Frase «¡Viva México!» y símbolos patrios:** la frase y los colores son de uso libre. El **Escudo y la Bandera** tienen reglas
   de uso (Ley sobre el Escudo, la Bandera y el Himno Nacionales); la app no los usa, y conviene no agregarlos.
5. **Licencias de Biblia con derechos** (RV1960, NTV, NLT): se piden por escrito a su titular (Sociedades Bíblicas Unidas para
   RV1960; Tyndale House para NTV/NLT). Suelen preguntar: nombre de la app, si es gratuita, cuántos versículos se muestran y si
   funcionará sin internet. Pasos técnicos en `docs/BIBLIA.md`.

## 7. Regla para lo que venga

Nada de terceros entra sin: (a) licencia escrita o dominio público comprobable, (b) su fila en este documento, y (c) si es un archivo,
su huella en `assets/oido/LICENCIAS.md` o equivalente. Fotos, audios y música: solo propios o con permiso por escrito.

## Lotería de Granma: cartas propias

El juego de la lotería es de todos, pero las imágenes y los versos de las barajas comerciales tienen dueño y marca. La Lotería de Granma usa
54 cartas propias, con ilustraciones generadas con IA a partir de descripciones propias (ver la tabla de arriba, «Ilustraciones de la Lotería»,
con lo que falta confirmar) y versos inventados por Granma (`scripts/datos/loteria.json`). Si una ilustración no carga, la carta se dibuja con
el emoji del teléfono (cada sistema dibuja el suyo; no se distribuye). Una prueba vigila que no se cuelen versos conocidos de otras barajas.

## Mi personaje
Dibujo, peinados y prendas tradicionales: creación original de Granma Sazón, hecha con código (SVG). No usa personajes, marcas ni imágenes de terceros.

### Disfraces de cuento (dominio público)
Regla que se sigue: en México el derecho de autor dura la vida del autor más 100 años (Ley Federal del Derecho de Autor, art. 29), así que solo entran personajes cuyo autor murió hace más de 100 años o que son folclor sin autor. Se usa el personaje y su ropa, **nunca** el diseño de una película o de una edición ilustrada; todos los dibujos son de Granma Sazón.

| Disfraz | Origen | Autor |
|---|---|---|
| Caperucita Roja | cuento popular, 1697 | Charles Perrault (†1703) |
| Hansel y Gretel | cuento popular, 1812 | hermanos Grimm (†1859 y †1863) |
| Don Quijote | novela, 1605 | Miguel de Cervantes (†1616) |
| Alicia | «Alicia en el país de las maravillas», 1865 | Lewis Carroll (†1898) |
| Pinocho | «Las aventuras de Pinocho», 1883 | Carlo Collodi (†1890) |

Charro, mariachi, china poblana, pirata y luchador son trajes y oficios, no obras de nadie; la máscara del luchador es inventada. No se usan: personajes de estudios de cine, Zorro, Sherlock Holmes, Peter Pan, personajes de la televisión mexicana ni luchadores famosos. La Catrina entró en dic 2026 por decisión del dueño, con estilo festivo: la tradición viene del grabado de José Guadalupe Posada (†1913); el dibujo es propio y no copia el mural de Rivera. Esto no es asesoría legal: conviene que un abogado lo confirme.

## Fiesta con mariachi: música, instrumentos y bailes
- **Música:** las tonadas de `js/musica.js` marcadas `propia: true` son composiciones originales de Granma Sazón. Las toca el teléfono con sonido generado; no hay grabaciones (una grabación tiene derechos aparte de los de la canción). No pagan regalías. La **Radio de Granma** de «Manejar» (parte T) toca estas mismas tonadas, generadas en el teléfono, sin grabaciones. Desde dic 2026 también toca dos canciones tradicionales, La Cucaracha y La Bamba (ver «Canciones tradicionales para manejar», abajo), y cuatro canciones movidas más: The Entertainer, Can-can, She’ll Be Coming ’Round the Mountain y Skip to My Lou (ver «Canciones movidas para manejar»).
- **Canciones que NO se usan** por tener derechos vigentes en México (vida del autor más 100 años): «Cielito Lindo» (su autor murió en 1957), y en general cualquier canción de autor muerto después de 1925. Las melodías antiguas (Jarabe Tapatío, Sobre las Olas, La Golondrina) solo entran con la fecha de muerte del autor comprobada y anotada aquí. **La Adelita** tampoco se usa: su autoría está discutida (la Defensa Nacional menciona a dos posibles autores y una familia dice tener la letra original firmada) y habla de la guerra; el dueño decidió dejarla fuera (dic 2026).
- **Instrumentos y músicos:** dibujos propios. El traje de mariachi es ropa tradicional, no una obra de nadie.
- **Bailes:** jarabe tapatío, polka norteña, vals y zapateado jarocho son bailes populares; los pasos se dibujaron aquí, sin copiar una coreografía de autor. No se usan danzas ceremoniales de pueblos indígenas o afromexicanos (Venado, Viejitos, Voladores…): la Ley Federal de Protección del Patrimonio Cultural de los Pueblos y Comunidades Indígenas y Afromexicanas (2022) pide el consentimiento de las comunidades. El zapateado jarocho, de raíz afromexicana, lo aprobó el dueño de forma expresa (dic 2026). Esto no es asesoría legal.

### Melodías antiguas de la fiesta (dominio público)
La fiesta ofrece dos melodías antiguas además de las cuatro propias. Regla: en México los derechos duran la vida del autor más 100 años, así que solo entran si el autor murió antes de 1926. Las notas las toca el teléfono con sonido generado (no hay grabación).

| Melodía | Autor | Fecha de muerte | De dónde salen las notas |
|---|---|---|---|
| Sobre las Olas (vals, 1888) | Juventino Rosas | 1894 | Dos transcripciones públicas que coinciden: la colección «Waltz Jam» (X:27/28, en el repositorio syntithenai/abc2book) y la del repositorio baobach/abc_search. Primeros 16 compases, subidos una octava. |
| La Golondrina (1862) | Narciso Serradell | 1910 | Dos transcripciones públicas que coinciden en las notas: la hoja de OpenEWLD (repositorio adamborecki/duets, melodía de dominio público) y la del repositorio techneissa/etude (verificada nota por nota contra la edición de Carl Fischer de 1914). Ritmo de la primera; 8 compases, subidos una octava. |

Límites que hay que decir con claridad:
- Las notas se comprobaron contra **dos transcripciones públicas**, no contra la partitura original de la época (IMSLP exige aceptar un aviso en su sitio y no se evadió). Si alguien con oído nota una diferencia, se corrige.
- Las fechas de muerte salen de varias fuentes de búsqueda (Wikipedia, IMSLP, INBA, Britannica); no se leyeron todas las páginas completas.
- **Jarabe Tapatío**: la primera búsqueda solo halló una transcripción de una persona con compases que no sumaban, y no entró. Más tarde se halló otra fuente (ver abajo) y ahora entra **solo el primer tramo (A)**.

### Canciones tradicionales para manejar (dic 2026)
Pedido del dueño: «canciones de dominio público mexicanas, chidas para conducir». Entran **dos canciones tradicionales sin autor conocido**, que la
Radio de Granma y la Fiesta pueden tocar. Regla para la música tradicional: no hay año de muerte que revisar, así que entra solo si las fuentes coinciden
en que **no tiene autor conocido**, si hay **dos transcripciones públicas independientes** que coinciden en las notas y si se toma **solo la melodía**
(el bajo y los acordes son arreglo propio y no se usan letras). El crédito dice de dónde es cada una.

**Lo que dice la ley vigente** (Ley Federal del Derecho de Autor, arts. 157 a 160, reformados el 24-01-2020; texto leído en el PDF de la Cámara de
Diputados, última reforma 14-05-2026): protege las obras «derivadas de las culturas populares o de las expresiones de las culturas tradicionales» en
las que se manifiestan elementos de la cultura e identidad de los **pueblos y comunidades indígenas y afromexicanas** (art. 2o constitucional), contra
su explotación **sin la autorización por escrito del pueblo o comunidad titular** (art. 158). Si no se sabe a qué comunidad pedirla, se pide una
consulta a la Secretaría de Cultura (art. 160, para usos con fines de lucro).
- **La Cucaracha** es de origen español y no se identifica con un pueblo o comunidad: no parece entrar en ese capítulo.
- **La Bamba** (son jarocho, de raíz afromexicana) **sí podría entrar**. Se le dijo así al dueño y **decidió publicarla de todos modos (dic 2026)**,
  igual que con el zapateado jarocho. Riesgo anotado: si alguna comunidad se reconoce titular, habría que pedirle autorización o quitarla (basta
  borrar su entrada en `js/musica.js`). Esto no es asesoría legal: conviene que un abogado lo revise antes de cobrar por la app o anunciarla con esta música.

| Canción | Qué es | De dónde salen las notas | Coincidencia |
|---|---|---|---|
| La Cucaracha (estrofa y coro, en Re) | Canción tradicional de origen español, popular en México desde la Revolución (hacia 1910); sin autor conocido | Principal: folkwiki (transcripción de Johan Ronström, 2010, repositorio `ztime/polska`). Cotejo: la de Wikifonia (`oriolcolomefont/The-Sound-of-AI-workshop`) y la de Musica Viva (`syntithenai/abc2book`) | 98 %, 85 % y 92 % de los grupos de 5 intervalos |
| La Bamba (en Do, la melodía cantada) | Son jarocho tradicional de Veracruz, sin autor conocido; la grabación más antigua que se conoce es de 1938 | Principal: una hoja de MusicXML (`crescendoacademyec/inicio`, compases 3 a 20). Cotejo: una transcripción ABC hecha desde MIDI (`luxx/sbsp`) | 100 % y 69 % (la segunda mezcla en la misma voz las notas del riff de guitarra) |

Límites y decisiones que hay que decir:
- **La Bamba:** la versión más famosa (1958) tiene un arreglo con derechos (la introducción y el riff de guitarra). Aquí solo entra la **melodía
  cantada**, que es la misma en las versiones tradicionales, con bajo y acordes propios (Do, Fa, Sol7, la vuelta de siempre del son jarocho), y sin el
  riff. Las dos transcripciones salen de esa grabación, no de una partitura antigua: lo que se toma de ellas es solo la melodía tradicional. Por su
  raíz afromexicana, **el dueño la aprobó de forma expresa dos veces (dic 2026)**, la segunda ya sabiendo lo de los arts. 157 a 160 (arriba) y la Ley
  Federal de Protección del Patrimonio Cultural de los Pueblos y Comunidades Indígenas y Afromexicanas (2022).
- **La Cucaracha:** su letra más conocida habla de cosas que no van en la app; no se usa ninguna letra, solo la melodía. Las versiones regionales
  muy distintas que recogió un cancionero de 1951 no se parecen a la popular y no se usaron.
- **No entraron:** la **Marcha de Zacatecas** (Genaro Codina, murió en 1901: sí es de dominio público) porque no se halló ninguna transcripción pública
  legible por máquina, y la partitura de IMSLP pide aceptar un aviso que no se evadió; queda pendiente. **La Raspa**: no se halló ninguna transcripción
  pública. **La Adelita**: ver arriba.
- Las fuentes de origen (Wikipedia en inglés y una tesis de la UNAM que marca La Bamba como «D. P.») no son una opinión legal: conviene que un abogado lo
  confirme. Nadie ha escuchado todavía las dos canciones en un teléfono; el tempo y el timbre no están afinados de oído.

### Canciones movidas para manejar (dic 2026)
Pedido del dueño: «canciones más divertidas, movidas, mexicanas o hasta en inglés, que estén libres (dominio público)». Entran **cuatro**, en la Radio de
Granma y en la Fiesta. Dos son de autores muertos antes de 1926 (la regla de México: vida del autor más 100 años) y dos son tradicionales sin autor
conocido; de todas se toma **solo la melodía** (el bajo y los acordes son arreglo propio y no se usan letras), y cada una se cotejó con dos o más
transcripciones públicas. La coincidencia se midió con grupos de 4 o 5 intervalos (sin contar las notas repetidas, porque cada fuente escribe
distinto las sílabas).

| Canción | Qué es y por qué es de dominio público | De dónde salen las notas | Coincidencia |
|---|---|---|---|
| The Entertainer (primera parte, en Do) | Ragtime de **Scott Joplin**, publicado en 1902; Joplin **murió en 1917** (Wikipedia en inglés) | Principal: `SBurrell23/Sheets` (`the-entertainer.abc`). Cotejo: la hoja de OpenEWLD en `adamborecki/duets` y una conversión de MusicXML en `edwardchang7/engg4000` | 100 %, 90 % y 73 % |
| Can-can (el tema famoso, en Do) | Galop de **Jacques Offenbach**, de su opereta de 1858; Offenbach **murió en 1880** (Wikipedia en inglés) | Principal: `SBurrell23/Sheets` (`can-can.abc`). Cotejo: la de Wikifonia (`oriolcolomefont/The-Sound-of-AI-workshop`) y la de John Chambers (`syntithenai/abc2book`) | 100 %, 89 % y 66 % |
| She’ll Be Coming ’Round the Mountain (en Do) | Canción tradicional de Estados Unidos, **sin autor conocido**; viene del canto espiritual «When the Chariot Comes» y se imprimió por primera vez en 1927, en *The American Songbag* de Carl Sandburg (Wikipedia en inglés) | Principal: `SBurrell23/Sheets` (MusicXML). Cotejo: la de Musica Viva (Frank Nordberg, en `syntithenai/abc2book`) | 93 % y 81 % |
| Skip to My Lou (en Do) | Canción y juego tradicional de Estados Unidos de la década de 1840, **sin autor conocido** (Wikipedia en inglés) | Principal: `SBurrell23/Sheets`. Cotejo: una hoja para dulcémele (`syntithenai/abc2book`) y la de `pianobooster/BoosterMusic` (el coro) | 100 % y 77 % (cada fuente cierra distinto «my darling»; se usó el cierre de la hoja para dulcémele) |

Límites y decisiones que hay que decir:
- **Mexicanas no se hallaron más.** «Las Chiapanecas» **no entra**: su música se atribuye a Bulmaro López Fernández, que murió en 1960, así que en
  México sigue protegida (hasta 2060).
  La **Marcha de Zacatecas** (Genaro Codina, murió en 1901) sí es de dominio público, pero sigue sin una transcripción pública que se pueda cotejar:
  solo apareció una conversión automática desde MIDI, con ruido. Queda pendiente.
- **The Entertainer:** solo la primera parte (16 compases); se usa la partitura original de 1902 (dominio público), no el arreglo de la película de 1973,
  que tiene derechos. Para sus notas ligadas se agregó a `js/musica.js` la ligadura «~», que alarga la nota anterior sin volver a tocarla.
- **Can-can:** el crédito dice «galop» y no nombra la opereta, porque su título en español usa una palabra que no va en la app. Aquí suena solo la melodía, sin
  baile ni letra.
- Las fuentes del autor y de la fecha son Wikipedia en inglés; no es una opinión legal. Nadie ha escuchado todavía estas canciones en un teléfono: el
  tempo y el timbre no están afinados de oído.

### Registro de créditos de la música
El registro vive en el código (`CREDITOS` en `js/musica.js`, derivado de las tonadas) y se muestra en el perfil, en «Créditos y derechos». Una prueba (`test/audio.test.mjs`) exige que cada tonada tenga origen, estatus legal y la nota de que el sonido se genera en el teléfono.

### Jarabe Tapatío (tramo A, en 6/8)
- **Atribución y estatus:** música tradicional de Jalisco, atribuida a Jesús González Rubio (murió en 1874, más de 100 años). La autoría de la forma actual del jarabe es discutida (varias fuentes lo describen como una mezcla de sones populares y su forma de «Mexican Hat Dance» se fijó en el siglo XX), así que **no se asegura un autor único ni una fecha de creación**; si alguna parte fuera una obra de autor muerto después de 1925, no podría usarse. Conviene que un abogado lo confirme.
- **De dónde salen las notas:** una parte de trompeta en formato MusicXML (repositorio público `ytplayalong/ytpa`, `Mexican_Hat.musicxml`, compases 4 a 19, todos medidos en 6/8). Solo se tomaron las alturas y duraciones de la melodía, generadas con un script a nuestro formato; **el bajo y los acordes son arreglo propio**.
- **Cruce con una segunda fuente independiente** (transcripción ABC hecha desde MIDI, repositorio `avalkon/music`): el tramo A coincide en un **89 %** de los grupos de 5 notas, y las diferencias son variantes (un «sol sol» donde la otra trae «sol fa♯ sol») que la propia partitura de trompeta trae en otro compás. El tramo B solo coincidió en un 54 % (cada fuente lo simplifica distinto), por eso **no se incluye**.
- **Cambio que se hizo a la partitura:** el último compás del segundo tramo trae la anacrusa «do si» (como el compás 11), en vez de «sol sol» que enlaza con B, para que la repetición no tenga salto.
- **Secciones y compases:** A1 (compases 4 a 11) y A2 (12 a 19), ambas en 6/8, unidad de corchea, tempo de 120 por punto de negra (0,5 s). La vuelta dura 16 s.
- **Límites:** versión incompleta del jarabe (el medley completo cambia a 3/4 y 2/4 en otros tramos que no se incluyeron por falta de una fuente fiable); nadie la ha escuchado; el tempo y el timbre no están afinados de oído.

### La voz de Granma
Desde dic 2026 Granma habla con una **voz hecha con IA a partir de la voz real de la mamá del dueño** (detalle en «Voz de Granma», sección 5).
El plan anterior era que ella grabara las 603 frases; el dueño eligió hacerlo con IA a partir de dos audios suyos. Reglas que siguen en pie:
- **Permiso.** Ella está de acuerdo en que su voz se use **solo dentro de la app Granma Sazón**, sin su nombre, y puede pedir en cualquier momento que se quite. Su voz no se comparte ni se usa para otras voces o proyectos, y ningún modelo de IA se entrena ni se ajusta con ella.
- **Es un dato personal de otra persona, no de quien usa la app.** Por eso no cambia el aviso de privacidad de las personas que juegan.
- **Dónde vive:** `assets/audio/granma/<código>.m4a` en español y `<código>.en.m4a` en inglés (un archivo por frase; los códigos están en `data/frases-granma.json` y `data/frases-granma-en.json`), en los paquetes opcionales «La voz de Granma en español» y «La voz de Granma en inglés». `scripts/audios-granma.mjs` sigue sirviendo si algún día se graban frases con voz real.
- **Respaldo:** la frase sin audio se oye con la voz del teléfono, como siempre. El nombre de la persona que juega no se graba: el saludo con nombre sigue con la voz del teléfono.

### Granma y su cocina
Granma (rediseñada en dic 2026, `js/granma.js`) y las 16 escenas de Granma cocinando (`js/cocina.js`) son dibujos originales de Granma Sazón hechos con código (SVG). No copian a ningún personaje, ilustración, marca ni cocina real; los utensilios son objetos comunes (olla de barro, comal, molcajete, anafre, licuadora sin marca).

### Lugares de la fiesta
El salón y la plaza de noche son dibujos originales de Granma Sazón hechos con código (SVG). No representan un lugar real ni usan fotos.
- **El patio de Granma (dic 2026):** también es dibujo original hecho con código (`fondoPatio` en `js/escenarios.js`): una barda con tejas, un limonero, ropa tendida, un gato, macetas, una bugambilia, una ventana y un anafre con comal. No copia una foto, una ilustración ni una casa real, no lleva letreros ni marcas, y los objetos son cosas comunes de una casa (no son artesanías con denominación ni diseños de un autor).
- **«Canción del patio»:** composición original de Granma Sazón (melodía, bajo y acordes escritos para la app, en `js/musica.js`), sin citar ninguna canción. No paga regalías. Igual que las demás: nadie la ha escuchado todavía y no está afinada de oído.

### Jugar juntos (dic 2026)
- **Textos** (`scripts/datos/convivencia.json`): invitaciones, cierres de ronda, reglas de oro, retos y preguntas escritos para la app. Los retos se apoyan en juegos populares de siempre (piedra, papel o tijera; las estatuas; palabras encadenadas), que no tienen autor. Sin dinero, sin apuestas y sin marcas (lo vigila `test/juntos.test.mjs`).
- **Datos de las personas:** los apodos de quienes juegan y el marcador se guardan **solo en el teléfono**, en una casilla aparte del avance; no viajan a la cuenta con Google ni a ningún servidor, y se borran con «Borrar mi progreso». Por eso no cambia el aviso de privacidad. La invitación que se comparte no lleva apodos.
- **Registro de créditos:** `CREDITS.md` (en la raíz) se genera desde `js/creditos.js` y es la lista corta de origen, autoría y estatus de cada cosa; este documento conserva el detalle y los límites de cada revisión. Regla: nada nuevo entra sin su renglón allá.
- **Símbolos patrios:** una prueba vigila que no se dibuje ni se nombre la Bandera o el Escudo. Los colores verde, blanco y rojo se usan solo como adorno.

### Juegos de la calle (dic 2026, etapa 2)
- **Textos** (`scripts/datos/juegos-calle.json`): seis fichas escritas para la app (escondidillas, bote pateado, canicas, trompo, las traes y la rayuela, esta última como la contó el dueño). Los juegos son tradición popular sin autor; los recuerdos de Granma son parte del personaje y no se presentan como datos históricos.
- **Historia solo la comprobada:** escondite, canicas y trompo llevan una nota general (fuentes en `docs/JUGAR-JUNTOS.md`; la del escondite se apoya en Britannica y las otras dos en fuentes de divulgación, con una fuente académica pendiente). Bote pateado y las traes no llevan dato de origen. Los nombres regionales se dicen con prudencia.
- **Sin apuestas ni dinero, sin marcas** (lo vigila `test/juegos-calle.test.mjs`). La pantalla (`js/vistas/juegos.js`) solo lee: no guarda ni envía datos de las personas.
- **La rayuela** se juega con tapita o piedrita plana, sin dinero, y sin dato de origen.

### Etapa 3: rondas (dic 2026)
Nueve rondas en `scripts/datos/rondas.json` (pantalla `#/rondas`). **Antes de escribir se buscó si alguna tenía autor conocido** (tres revisores de solo lectura y búsquedas aparte). Límite que hay que decir: las páginas con letras completas **no se pudieron abrir** desde la sesión de trabajo y las búsquedas solo devolvieron resúmenes, así que ninguna letra se cotejó contra dos cancioneros abiertos. Por eso cada ronda lleva **solo sus renglones más conocidos** (los que las fuentes citan) y todo lo que agregó Granma Sazón está dicho en «De dónde viene».

| Ronda | Qué se encontró | Qué se usa |
|---|---|---|
| Aserrín, aserrán | Tradición oral anónima, de origen hispano; sin autor (un poema de José Asunción Silva, muerto en 1896, se inspira en ella, pero no le da dueño) | Dos renglones tradicionales + un tercero suavizado y un cierre de Granma Sazón (abrazo; las versiones largas hablan de hambre y rechazo, no se usan) |
| Zapatito blanco | Rima de conteo de folclor; sin autor; no se pudo comprobar su origen | Sus renglones más conocidos; lo dice el crédito |
| Que llueva, que llueva | Tradición oral, atribuida a España, versiones distintas; hay discos con ese título, que **no** se usan | Primeros seis renglones; **pendiente cotejar** |
| El patio de mi casa | Ronda tradicional (México y España); sin autor en las fuentes | Cuatro renglones + un cierre de Granma Sazón; **pendiente cotejar** |
| Acitrón de un fandango | Juego de México de tradición oral; sin autor; las palabras casi no tienen significado | Dos renglones que las fuentes citan (solo en resúmenes: **pendiente cotejar**) + uno de Granma Sazón |
| A la rueda de San Miguel | Ronda de tradición oral hispana; sin autor | Tres renglones + un final de Granma Sazón (se cambió el tradicional para que no haya burlas); la forma de jugarla con una persona al centro es adaptación de Granma Sazón; **pendiente cotejar** |
| Doña Blanca | Tradición oral; sin autor; no se comprobó de dónde viene ni cuándo llegó a México. No se demostró que sea una versión de «Sur le pont d\'Avignon» (son canciones distintas) | La letra de cuatro renglones con un cambio de Granma Sazón («abriremos» en vez de «romperemos»); el diálogo del pilar es una adaptación suya; **pendiente cotejar** |
| ¿Lobo, estás? | El diálogo del juego es tradicional; la copla «Juguemos en el bosque…» aparece en grabaciones comerciales de grupos infantiles | **No se usa esa copla.** Copla y melodía propias de Granma Sazón; el diálogo del juego sí es tradicional |
| Remendín (muñeco propio) | Ver abajo | Rima y melodía originales de Granma Sazón |

- **«A la orilla de un palmar» NO entra:** es una canción para adultos, sin juego conocido, y su autoría no se pudo comprobar.
- **«A pares y nones» NO entra como canción:** su versión cantada solo apareció en un blog. El juego de manos de elegir (par o impar) no tiene autor y cabría como ficha en «Juegos de la calle»; está pendiente.
- **Melodías:** son composición original de Granma Sazón (`scripts/datos/rondas.json`), tocadas por el teléfono con sonido generado, sin grabaciones. La prueba `test/rondas.test.mjs` comprueba sílaba por nota, compás por compás, rango cantable, volumen y que ninguna comparta ocho notas seguidas con otra melodía de la app o entre sí. **Límites:** no se puede comprobar por máquina que no se parezcan a las melodías tradicionales (que no se copiaron ni se consultaron), nadie las ha escuchado todavía y no están afinadas de oído. Si alguien nota un parecido, se cambia esa melodía.
- **Remendín:** el nombre «Retacito» se descartó porque en México existe «Retacitos», un proyecto de muñecos y juguetes de trapo hechos de retazos (bazar de San Jacinto, CDMX), cuya marca se dice registrada en 2005 (solo se vio en resúmenes de búsqueda; **no** se consultó el IMPI). «Remendín» no apareció en las búsquedas, pero **eso no es una revisión de marca**: antes de venderlo o registrarlo hay que consultar MARCia (IMPI) o a un abogado. El nombre vive en un solo campo (`nombre` de la ronda `remendin`), así que cambiarlo es fácil. Esto no es asesoría legal.

### Lo que viene con los juegos y las rondas (decidido, todavía sin hacer)
- **«Pin Pon»:** el dueño aceptó (dic 2026) que el muñeco y su rima sean **creación propia**, con otro nombre (etapa 3: la rima de Remendín; etapa 5: su dibujo). No se usa la canción, el personaje de la televisión, su vestuario ni su nombre. Motivo: desde aquí no se pudo comprobar con fuentes que la canción sea tradición oral sin autor, y el personaje televisivo tiene dueño. Esto no es asesoría legal.
- **Rondas tradicionales (ya hechas en la etapa 3, ver arriba)** («Zapatito blanco», «Aserrín, aserrán», «A pares y nones», «A la orilla de un palmar», «Que llueva, que llueva», «El patio de mi casa», «Acitrón de un fandango», «A la rueda de San Miguel», «Doña Blanca», «Jugaremos en el bosque»): se tratarán como tradición oral **solo** después de buscar si alguna tiene autor conocido; la que lo tenga y no esté en dominio público, no entra. La melodía que toque la app será composición propia: no se copia ninguna grabación ni arreglo.
- **Don Quijote y Sancho Panza:** personajes de Miguel de Cervantes (murió en 1616), dominio público. Los dos ya son disfraces de «Mi personaje» (Sancho desde la etapa 5) con dibujo propio hecho con código: no copian ilustraciones de ediciones ni películas (Sancho: chaleco, faja, alforja, montera y una hogaza de pan, ropa de campo genérica).
- **El dibujo de Remendín (etapa 5):** propio, hecho con código (`js/remendin.js`): muñeco de trapo con pelo de estambre, parches y botones por ojos. No copia el personaje, el vestuario ni la cara de «Pin Pon» (sin sombrero, sin cara de cartón) ni a ningún muñeco de juguetería que conozcamos. El nombre sigue **sin revisarse en el IMPI**.


## El camino por México (dic 2026)

Mapa de México en 3D donde se camina por 20 paradas de la ruta de Granma y se eligen 40 y tantos destinos (ciudades, pueblos, puertos, islas y rincones) por interés y zona.

- **Mapa:** la forma de los 32 estados sale de **Natural Earth** (mapa «admin-1» a 1:10 millones), que es **dominio público**: no pide permiso ni atribución y se agradece en Perfil → Créditos por cortesía. Se simplificó y se proyectó con `scripts/mapa-mexico.mjs` (cónica conforme de Lambert); el resultado es `data/mapa-mexico.json`. No se usa ningún mapa de Google, Apple, OpenStreetMap ni de guías turísticas. **Verificado el 3 de diciembre de 2026** contra el archivo de licencia del repositorio oficial de Natural Earth (`LICENSE.md` de `nvkelso/natural-earth-vector`): los datos son de dominio público, se pueden usar «de cualquier manera», también modificados y con fines comerciales, no hace falta permiso y «acreditar a los autores es innecesario» (el crédito que sugieren, «Made with Natural Earth», es opcional; aquí se agradece igual). Sus autores no responden por la exactitud de los datos: es un mapa de juego, no para medir ni navegar. La página de términos de su sitio no se pudo abrir desde la sesión de trabajo; el texto revisado es el del repositorio. La herramienta `mapshaper` solo se usa al regenerar el mapa en una computadora de desarrollo y no viaja en la app.
- **Mundo 3D, emblemas y monito:** todo con código propio (WebGL sin librerías, formas sencillas, sin modelos ni texturas ajenos, sin fotos). El monito es el personaje de «Mi personaje» de cada persona. Cada lugar tiene un emblema de formas básicas (cabañas, playa, cenote…) que no copia fotos, monumentos con marca registrada ni obras de nadie. Si el teléfono no tiene WebGL, se dibuja un mapa plano en SVG.
- **Vista 360 «Mirar alrededor» y monumentos (dic 2026):** la escena, la Minerva (Guadalajara), el Ángel de la Independencia (Ciudad de México), el Cristo de las Noas (Torreón) y, desde el 9 de diciembre de 2026, El Castillo de Chichén Itzá (Yucatán), el monumento al Pípila (Guanajuato), el Faro del Comercio (Monterrey, obra de Luis Barragán de 1984), la Catedral de Zacatecas, el Árbol del Tule (Oaxaca), el Faro de Mazatlán (Sinaloa), la Catedral de Puebla, el Arco de Cabo San Lucas, el Cañón del Sumidero (Chiapas), el Templo de las Inscripciones (Palenque) y los Prismas Basálticos (Hidalgo) son **dibujos propios y simplificados hechos con formas básicas en código** (`js/camino/monumentos.js`, `js/camino/mirador.js`): no hay fotos, modelos 3D ni texturas de nadie, y la app dice «Imagen ilustrativa, dibujada con código». Son obras visibles desde lugares públicos; la Ley Federal del Derecho de Autor (art. 148, fracc. VII) permite reproducirlas en dibujos, y se representan sin logotipos ni marcas. Si el dueño quiere certeza absoluta para un uso comercial, que lo confirme con un abogado. Los km son cálculos propios en línea recta con coordenadas verificadas (en.wikipedia.org, anotadas en `scripts/datos/camino-mirador.json` y `destinos.json`). El giroscopio (botón «Mover el teléfono») es opcional, se lee solo en el teléfono para girar la vista y no se guarda ni se envía.
- **Contenido (platillos, palabras de cada región, lugares naturales, datos):** redacción propia en `scripts/datos/camino/` y `scripts/datos/camino-destinos/`. Los datos (nombres, ubicaciones, qué significa una palabra) son hechos y se contrastaron con fuentes públicas, y falta que una persona de cada región los lea; los textos no se copiaron de ningún sitio. Lo vigila `scripts/validar-camino.mjs` (sin palabras feas, sin alcohol, sin marcas, bilingüe, con el alcance de cada palabra: local, regional o nacional) y `test/camino-contenido.test.mjs` (que los textos no traigan enlaces ni nombres de redes sociales o sitios ajenos).
- **Ideas de otras apps:** las capturas que el dueño compartió de otra red social sirvieron solo para entender qué quería ver (ciudades con platillos, palabras y lugares). No se copió ninguna imagen, texto, nombre, marca ni diseño de ellas, y no están en el repositorio.
- **Lupa (lupa.art):** no se usó. No existe la herramienta en el catálogo de esta sesión ni se pudo abrir su sitio, y no se aceptan modelos 3D generados de origen o licencia dudosos.
- **Privacidad (decidido por el dueño, dic 2026, «AB»):** a la cuenta de Google (si la persona entra) viajan solo los **sellos** y el **punto del mapa** donde va, dentro del mismo avance cifrado y con los mismos límites que el resto. **Lo que le gusta para viajar (`intereses`) y el viaje que armó (`viaje`) se quedan solo en el teléfono**: `paraLaCuenta()` (`js/cuenta.js`) los quita antes de subir y `adoptar()` (`js/state.js`) conserva los de este teléfono; lo vigila `test/camino-persistencia.test.mjs`. No se guarda ubicación real ni se pide ningún permiso del teléfono. El aviso de privacidad (`js/legal.js`) lo dice en español e inglés y `VERSION_LEGAL` pasó a `2026-12-03`, así que a todas las personas se les vuelve a mostrar una vez.
- **Pendiente humano:** que alguien de cada región lea las palabras y los datos de su zona antes de darlos por buenos (una persona no puede verificar sola 66 lugares de todo México).

## El Camino de las Escrituras (dic 2026)

Mapa en 3D de las tierras de la Biblia (de Italia a Mesopotamia) donde un pastor con su rebaño camina de Génesis a Apocalipsis según el plan de lectura de cada persona. Está en Biblia → «El Camino de las Escrituras» (`#/biblia/camino`).

- **Mapa:** la costa es la real, de **Natural Earth** («Land» a 1:10 millones, **dominio público**). Los ríos, lagos, montañas y zonas verdes son un **trazo propio y aproximado**, hecho a mano sobre coordenadas conocidas; la app lo dice en su ayuda. Es una **ilustración 3D dibujada con código** (WebGL sin librerías), no una foto ni un mapa de satélite.
- **Lugares (58):** cada uno con su nombre antiguo y cómo se llama hoy, en español e inglés, y sus coordenadas. Son datos de dominio general contrastados con fuentes públicas, pero **no los ha revisado un especialista**: la hoja de cada lugar dice «ubicación aproximada» y lleva el aviso de internet e IA. Donde el lugar se discute (Ur, el monte Sinaí, Edén), el dato lo dice en su nota.
- **Texto bíblico:** solo **Reina-Valera 1909** y **King James** (más World English Bible en el lector), las tres de dominio público, leídas de `data/biblia/`. Ningún versículo se escribe a mano: las fichas guardan la referencia y la app trae el texto.
- **Fichas de estudio (las 66, una por libro):** redacción propia (contexto, costumbres, palabras en hebreo, arameo y griego, y cómo el libro apunta a Jesús). Salieron de conocimiento general y de una IA, así que **todas llevan el aviso visible**: «Estos datos salieron de internet y de una IA. La IA puede cometer errores y la información puede no estar del todo verificada.» Lo que sí se comprueba con script (`scripts/validar-escrituras.mjs`): que cada palabra citada esté literalmente en su versículo de la RV1909 y de la KJV, que las referencias existan y que todo esté en los dos idiomas. Falta que una persona con estudios bíblicos las lea.
- **Idiomas originales, solo para comprobar** (`scripts/verificar-originales.mjs`): cada palabra hebrea, aramea o griega de las fichas se coteja con el versículo en su idioma. Para eso el script baja a una carpeta que **no se sube** (`.originales/`, en `.gitignore`) el texto hebreo Westminster Leningrad Codex con lemas (Open Scriptures Hebrew Bible), el diccionario hebreo de Strong, el griego del Nuevo Testamento SBLGNT con lemas (MorphGNT) y la Septuaginta de Rahlfs de 1935 con lemas, cada uno con la licencia que indica su repositorio. **Nada de esos textos se copia al repositorio ni a la app**: en las fichas solo va la palabra suelta, su manera de leerse y su sentido con redacción propia. Las excepciones revisadas a mano están en `scripts/datos/escrituras/originales-revisados.json`, cada una con su razón.
- **Manera de leer las palabras:** con letras sencillas pensadas para leerse en voz alta en español (j para el sonido fuerte, sin rayas sobre las vocales ni apóstrofos); la prueba lo vigila.
- **Pastor, ovejas, barca y caseríos:** dibujos propios hechos con formas básicas en código (`js/escrituras/rebano.js`); no copian personajes, juegos ni ilustraciones de nadie.
- **Videos «Antes de leer» (los 66 libros de la Biblia, de Génesis a Apocalipsis):** guiones con **redacción propia**, escritos con ayuda de una IA y revisados contra la Biblia; no copian ni parafrasean videos, guiones ni dibujos de otros proyectos. Las escenas son **ilustraciones propias dibujadas con código** (SVG en `js/escrituras/escenas.js` y `js/escrituras/artes/`). Cada frase guarda los pasajes que la respaldan y la pantalla final los muestra; las fichas de cita traen el texto de la RV1909 y la KJV desde `data/biblia/`, nunca escrito a mano. Llevan el mismo aviso visible de internet e IA. **Voces del narrador y de quien pregunta (generadas con IA, dic 2026):** las voces se **diseñaron con IA desde una descripción** (un hombre mexicano sereno que explica; una joven y un joven curiosos que preguntan) con el modelo abierto **Qwen3-TTS** (licencia **Apache 2.0**), en un equipo propio y sin la voz de ninguna persona real. Quien pregunta es la joven si la persona eligió «mija» y el joven si eligió «mijo» (o no eligió); esa elección ya vivía solo en el teléfono, así que no se guarda ni se manda nada nuevo. Cada frase se revisó con el Oído de Granma (Vosk) y la que no se entendía se repitió. Los audios viven en `assets/audio/escrituras/<voz>/<escena>.<es|en>.m4a`; un libro los usa solo cuando los tiene todos, y si no, narra la voz del teléfono. **Aviso visible:** mientras suena se ve «Voz de narrador generada con IA / AI-generated narrator voice». Qué videos ya vio la persona y sus preferencias del reproductor se guardan **solo en el teléfono** (`granma:escrituras:videos-vistos` y `granma:escrituras:video`). El estilo plática, el mapa del libro y el modo pizarrón (dic 2026) aprenden la **técnica** de videos de referencia que pasó el dueño (preguntas, explicar cómo está armado el libro, una palabra original, tinta sobre papel), pero el guion, las palabras y los dibujos son propios: el pizarrón es el mismo dibujo de la app pasado a tinta por código (`pizarron` en `escenas.js`), sin trazos, letras ni personajes de otros proyectos.
- **Datos de la persona:** el plan elegido y el avance (cuántos capítulos lleva) se guardan **solo en el teléfono** (`localStorage`, llave `granma:escrituras`). No se manda nada a ningún servidor y no cambia el aviso de privacidad.

## Barranca de Huentitán: piezas CC0 de Poly Haven (dic 2026)
- **Qué entra** (`assets/barranca/`, 10 piezas): el cielo *Kloofendal Overcast (Pure Sky)* (Greg Zaal); las texturas *Cobblestone Floor 04* y *Dry Ground Rocks* (Rob Tuytel), *Concrete Floor Worn 001* (Dimitrios Savva, Rico Cilliers), *Rusty Metal 02* (Rob Tuytel) y *Rocky Gravel* (Dario Barresi, Dimitrios Savva); y los modelos *Barrel 03* (Serhii Khromov), *Shrub 03* y *Shrub 04* (Rico Cilliers) y *Rock 07* (Jenelle van Heerden).
- **Licencia:** CC0 1.0 (dominio público), sin pagar y con uso comercial. El crédito no se pide, pero se da: `assets/barranca/LICENCIAS.md` (fila por archivo), el diálogo «Sobre el lugar», `CREDITS.md` y Perfil → «Créditos y derechos» (ambos salen de `js/creditos.js`).
- **Prueba:** `docs/licencias/barranca/` guarda la licencia, las fichas de cada pieza y las huellas, tomadas el 18 de dic 2026.
- **Privacidad:** los archivos se sirven desde la propia app; nunca se piden a Poly Haven, así que no se manda nada de nadie a un tercero.
- **Si faltan:** la escena queda con lo dibujado con código (nada se rompe).

## Barranca de Huentitán: relieve del INEGI (dic 2026)
- **Qué se usa:**
  - el *Continuo de Elevaciones Mexicano 3.0* (CEM 3.0) del **INEGI**, resolución de 15 m;
  - solo lo que sale de `scripts/barranca-relieve.mjs`: alturas re-muestreadas a 20 m en `js/barranca/relieve-datos.js`, el cauce del río y los tramos de las rutas.

  El archivo original del INEGI no se sube al repositorio.
- **Términos:** la información del INEGI es de libre uso si se cita la fuente, se dicen las transformaciones y no se da a entender que el INEGI avala el uso. Así se cumple en la ficha «Sobre el lugar», en español e inglés:
  - «Fuente: INEGI, Continuo de Elevaciones Mexicano 3.0», con enlace a la página del CEM;
  - «Recortado, girado y re-muestreado por Granma Sazón; el INEGI no participó en este juego ni lo avala».

  El tablero también dice «relieve: INEGI». La QA en navegador comprueba el crédito.
- **Lo que no se usa:**
  - Google Maps, Google Earth ni imágenes de satélite: sus términos no permiten copiar su relieve ni sus imágenes a un juego;
  - la imagen de referencia hecha con IA que mandó el dueño (no está en el repositorio).

  Todo lo demás (motor, texturas, árboles, vías y la excursionista) es código propio.

