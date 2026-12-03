# Jugar juntos: patrimonio de juegos y convivencia

El dueño pidió (dic 2026) que la app **empuje a jugar con otras personas**: en la sala, en el patio, en la calle o con alguien que vive en
otro país. Lo que se gana es pasarla bien. Este documento es el diagnóstico, el mapa de dónde vive cada cosa y cómo probarlo. Se actualiza
al terminar cada etapa.

## Diagnóstico (antes de empezar)

| Lo que pedía el SPEC | Qué había ya | Qué faltaba |
|---|---|---|
| Música de dominio público («Sobre las olas», «La golondrina», «Jarabe Tapatío») con compases verificados | Las tres, en `js/musica.js`, tocadas por el teléfono (sin grabaciones) y con una prueba que suma cada compás | Nada |
| Gestor de audio (tocar, pausar, bucle, fundidos, volumen de música y efectos, silencio, desbloqueo) | `js/audio.js` (un solo contexto de audio para toda la app) | Nada |
| Don Quijote y La Catrina con dibujo propio | Disfraces de «Mi personaje» (`js/mipersonaje.js`); la Catrina no copia ningún mural | Sancho Panza y el muñeco propio (hechos en la etapa 5) |
| Sin Bandera ni Escudo | La app nunca los usó; el tricolor es solo confeti | Una prueba que lo vigile (hecha en la etapa 1) |
| Registro de créditos | Solo el de la música, en el perfil | El registro completo y `CREDITS.md` (hecho en la etapa 1) |
| Jugar en grupo | Lotería en familia (cada quien con su teléfono) | Pasa el teléfono, turnos, marcador, invitaciones, cierres (etapa 1) |
| Juegos de la vida real, rondas, Rayolita, Pirinola, Serpientes y escaleras | Nada | Etapas 2 y 3 hechas; la 4 (minijuegos de Rayolita, Pirinola y Serpientes y escaleras) **la descartó el dueño** en dic 2026 |

## Etapas

| # | Qué trae | Estado |
|---|---|---|
| 1 | **Jugar juntos:** quiénes juegan, turnos, sorteo, marcador, cierre cálido de ronda, retos sin teléfono, preguntas para platicar, reglas de oro, invitaciones; registro de créditos; candado de símbolos patrios | Hecha |
| 2 | Fichas de juegos de la vida real: escondidillas, bote pateado, canicas, trompo, las traes y la rayuela (recuerdo de Granma, qué se necesita, pasos, variantes, cuidados y modismos). «Rayolita» es la rayuela de Guadalajara, como la contó el dueño | Hecha |
| 3 | Nueve rondas con letra, cómo se juegan y melodía propia validada compás por compás y sílaba por nota (incluye la rima de Remendín, el muñeco propio) | Hecha |
| 4 | Minijuego de Rayolita, Pirinola y Serpientes y escaleras, por turnos | **Descartada** por el dueño (dic 2026); la rayuela queda como ficha de la etapa 2 |
| 5 | Sancho Panza (disfraz de «Mi personaje») y el dibujo de Remendín, que baila en su ronda mientras suena | Hecha |

## Mapa de integración (etapa 1)

| Qué | Dónde |
|---|---|
| Pantalla | `#/juntos` → `js/vistas/juntos.js` (ruta en `js/app.js`) |
| Turnos, marcador y guardado (sin pantalla, fácil de probar) | `js/juntos.js` |
| Textos (español e inglés) | `scripts/datos/convivencia.json` → `data/convivencia.json` (lo copia `npm run build`; viaja en el núcleo: funciona sin internet) |
| Estilos | `css/app.css` (clases `jj-*`) |
| Movimiento | `assets/animaciones/animaciones.css` (clases `jj-*`): solo `transform` y `opacity`, 200 ms o menos, una vez; nada con «reducir movimiento» |
| Entradas | Botón «Jugar juntos» del inicio (`js/vistas/inicio.js`) y el final de la lotería (`js/vistas/loteria.js`) |
| Registro de créditos | `js/creditos.js` (fuente única) → `CREDITS.md` (lo genera el build) y Perfil → «Créditos y derechos» |
| Pruebas | `test/juntos.test.mjs` (lógica, textos, privacidad, créditos, símbolos patrios) y `scripts/qa-juntos.mjs` (navegador real, 390 y 1280 px; a 320 px también comprueba que los botones no se muevan) |

Los juegos que lleguen en las etapas 2 a 4 se agregan a la lista `JUEGOS` de `js/vistas/juntos.js` y usan la misma mesa de turnos y marcador.

## Decisiones que conviene saber

- **Los apodos no salen del teléfono.** Se guardan en una casilla aparte (`granma:juntos`), fuera del avance: así no viajan a la cuenta con
  Google ni a ningún servidor (son apodos de otras personas). «Borrar mi progreso» también los borra. La invitación que se comparte lleva
  solo el texto de Granma, sin apodos.
- **El marcador no manda.** Si nadie lleva puntos no hay perdedores («¡Qué bonito jugaron!»), los empates se celebran como empates y cada
  cierre de ronda recuerda que lo mejor fue el rato juntos. Nada de dinero ni apuestas: lo vigila la prueba de los textos.
- **Dos idiomas a la vista.** Los retos, las preguntas, las reglas y las invitaciones salen en el idioma de la persona y, debajo, en el otro:
  así juega junta la familia que habla español con la que habla inglés.
- **Quién empieza.** El sorteo (o, sin sorteo, la primera persona de la lista) fija quién empezó la ronda; «Otra ronda» la empieza quien
  le sigue, para que no empiece siempre la misma persona.
- **El apodo se muestra tal cual.** No pasa por el cambio de «mijo» a «mija» que la app aplica a lo que dice Granma, así que alguien puede
  apodarse «Mijo» o «Mija» sin que se le cambie. No entran apodos que no se ven (caracteres invisibles).
- **Nada se mueve bajo el dedo.** Las variantes de cada texto (retos, preguntas, invitaciones, frases del turno) ocupan el mismo lugar y solo
  una se ve; la tarjeta mide siempre lo de la más larga. Por eso a veces queda un poco de aire debajo de un texto corto: es a propósito.
- **Cierres «de mesa».** En `convivencia.json`, los cierres con `"mesa": true` hablan del marcador o de soltar el teléfono: salen solo aquí,
  no en la lotería en familia (que también se juega cada quien desde su casa).
- **El sorteo dura 150 ms** (brinca por tres nombres y cae). Es interfaz, así que respeta el tope de 300 ms; con «reducir movimiento» sale al instante.
- **«Pin Pon»:** no se usa la canción ni el personaje de la televisión, ni su nombre. La rima y el muñeco de la app serán creación propia
  (etapa 3: la rima y la melodía de **Remendín**; etapa 5: su dibujo). Motivo: no se pudo comprobar con fuentes que esa canción sea tradición oral sin autor, y el personaje sí tiene dueño.
- **Rondas tradicionales:** las letras son tradición oral; la melodía que toque la app será composición propia (no se copia ninguna grabación ni arreglo).

## Probar en local

```bash
npm run build                      # genera data/, sw.js y CREDITS.md
npm test                           # todas las pruebas (incluye test/juntos.test.mjs)
node scripts/qa-juntos.mjs         # navegador real a 390 y 1280 px (agrega una carpeta al final para guardar capturas)
node scripts/servidor.mjs 8080     # y abre http://localhost:8080/#/juntos
```

En el teléfono: Inicio → «Jugar juntos» → apunta dos apodos → «Siguiente turno», «Sortear», suma puntos y «Terminar la ronda».

## Etapa 2: juegos de la calle (`#/juegos`)

Seis fichas en `scripts/datos/juegos-calle.json` → `data/juegos-calle.json` (viaja en el núcleo), pantalla `js/vistas/juegos.js`, entrada desde «Jugar juntos». Cada ficha trae: recuerdo de Granma (es parte del personaje, no se presenta como dato histórico), cuántos juegan y qué se necesita, un poco de historia **solo si está comprobada**, antes de empezar, pasos, variantes, cuidados, cómo le dicen en otros lugares y una idea para jugar juntos. El otro idioma se ve en un desplegable.

Decisiones:
- **Sin apuestas.** El reto del trompo («reto del ruedo») se juega sin apuestas ni golpes entre trompos; en las canicas cada quien se lleva sus mismas canicas. No se explica cómo se «ganan» juguetes de otros. Los retos con nombres de barrio (como los que el pedido llama «huevos») no se pudieron comprobar en ninguna fuente, así que la ficha solo dice que los barrios les dan sus propios nombres.
- **Historia solo la comprobada.** Escondidillas, canicas y trompo llevan un dato general; bote pateado y las traes **no** llevan dato de origen (no hay fuente). El trompo dice que de dónde llegó el de México «se discute». Una prueba lo vigila.
- **Modismos prudentes.** Solo los nombres que se comprobaron; para el resto la ficha dice «si en tu barrio le dicen otra cosa, esa es la buena».
- **La rayuela** (el «rayolita» del pedido): el dueño la describió así: es un juego de Guadalajara en el que se tira algo y gana quien quede más cerca de la raya o de la pared. Se escribió con **tapita o piedrita plana, sin monedas ni dinero** (con dinero sería una apuesta), sin dato de origen, y avisando que en otros lugares «rayuela» es el avioncito. (El minijuego de la etapa 4 se descartó.)

### Fuentes de la historia
- Escondidillas (la ficha dice «muy antiguo» y «se parece mucho», sin superlativos): Britannica («hide-and-seek game» y «apodidraskinda»): el escondite parece equivaler a la *apodidraskinda*, descrita por el escritor griego Julio Pólux en el siglo II. No se afirma que sea su origen directo.
- Trompo: fuentes de divulgación (México Desconocido, Aztecajalisco, UANL) coinciden en que es antiquísimo y se contradicen sobre cómo llegó a México; la ficha solo dice lo primero y que se discute lo segundo. Pendiente: confirmar con una fuente académica o de museo.
- Canicas: la ficha solo dice que es un juego muy antiguo, jugado en muchísimos países, y que antes se hacían de barro o de piedra. Se quitó lo de Egipto y Roma: no se sabe que las bolitas halladas allá fueran juguetes. Pendiente: una fuente académica.

## Etapa 3: rondas (`#/rondas`)

Nueve rondas en `scripts/datos/rondas.json` → `data/rondas.json` (viaja en el núcleo), pantalla `js/vistas/rondas.js`, lógica y revisor en `js/rondas.js`, entrada desde «Jugar juntos». Cada ronda trae: recuerdo de Granma, la letra (siempre en español; en inglés lleva su traducción debajo, y en el desplegable solo la traducción, sin repetir la letra), un botón para **escuchar la melodía**, cómo se juega, variantes, cuidados, una idea para jugar juntos y «De dónde viene» (qué es tradición y qué es de Granma Sazón).

Rondas: Aserrín aserrán, Zapatito blanco, Que llueva, El patio de mi casa, Acitrón de un fandango, A la rueda de San Miguel, Doña Blanca, ¿Lobo, estás? y Remendín (rima propia). Quedaron fuera «A la orilla de un palmar» (canción de adultos, sin juego) y «A pares y nones» (como canción); ver `docs/DERECHOS-Y-LICENCIAS.md`.

| Qué | Dónde |
|---|---|
| Datos (letra, sílabas, pasos, melodía, bajo y acordes) | `scripts/datos/rondas.json` |
| Revisor: `revisar(ronda)` | `js/rondas.js`: cada renglón ocupa los compases que dice, trae **una nota por sílaba**, lo cantado es lo que se lee y cada compás suma lo que pide su indicador; además `armar` (de `js/musica.js`) revisa melodía, bajo y acordes |
| Sonido | `js/musica.js` (`tocar`/`parar`), el gestor único de audio; la melodía se repite en vuelta mientras suene |
| Pruebas | `test/rondas.test.mjs` (incluye un caso por cada tipo de error del revisor) y `scripts/qa-rondas.mjs` (navegador real, 390 y 1280 px) |

Decisiones:
- **Una nota por sílaba, escrita a mano.** La letra lleva sus sílabas cantadas (`A-se-rrín a-se-rrán`) y la prueba cuenta notas y sílabas por renglón. No se separan palabras con un programa: el que escribe dice cómo se canta.
- **Solo renglones comprobados.** Cada ronda lleva sus renglones más conocidos; lo que agregó Granma Sazón (cierres, finales sin burlas) se dice en «De dónde viene». Pendiente: cotejar las letras con cancioneros abiertos (la sesión de trabajo no pudo abrir las páginas).
- **Sin finales feos.** Aserrín no usa «piden pan, no les dan» (hambre y rechazo); San Miguel no usa el final con «burro»; el lobo no «se come» a nadie y quien es alcanzado pasa a ser el lobo; en Doña Blanca el pilar «se abre» en vez de romperse.
- **El sonido es casi el único movimiento.** La pantalla no anima nada, salvo Remendín en su ronda (etapa 5) y solo mientras suena; el botón dice con su texto si suena; si el teléfono no puede sonar, se dice; al salir de la pantalla o ocultar la app, la melodía se calla (nunca dos a la vez).
- **La letra se resalta renglón por renglón mientras suena** (dic 2026): `tiemposDeRenglones` y `renglonEn` (`js/rondas.js`) sacan cuándo toca cada renglón de los mismos compases que usa `armar`, y la pantalla lo sigue con el reloj del audio (no con un temporizador aparte), así que no se desfasa; da la vuelta junto con la melodía y se quita al parar. Es solo un cambio de fondo y de barrita al lado (sin animación, sin mover nada de lugar, sin cambiar el grosor de la letra). Límite: no compensa la latencia de salida del teléfono (unas centésimas de segundo).

### Probar en local

```bash
npm run build && npm test
node scripts/qa-rondas.mjs     # navegador real a 390, 320 y 1280 px (carpeta opcional al final para capturas)
```

## Etapa 5: Sancho Panza y el dibujo de Remendín

- **Sancho Panza** es un disfraz nuevo de «Mi personaje» (`js/mipersonaje.js`, se gana acertando 5 cotorreos): chaleco café abierto sobre camisa crema, faja terracota, alforja de rayas cruzada, polainas, montera de lana con botoncito y una hogaza de pan en la mano. Personaje de Cervantes (1605), dominio público; el dibujo es propio, hecho con código, y no copia ilustraciones de ediciones ni películas. Su crédito (`ropa-sancho`) sale solo del registro.
- **Remendín** tiene su dibujo (`js/remendin.js`, SVG hecho con código): muñeco de trapo con pelo de estambre mostaza, cuerpo de parches con puntadas, un parche en cada pie y un botón de distinto color en cada ojito, como dice su rima. Ojos cosidos con dos rayitas (no en cruz) y una sonrisa abierta, para que se vea alegre y no inquietante.
- **Baila solo mientras suena su melodía** (`.rr-muneco.suena` en `assets/animaciones/animaciones.css`): se mece desde los pies, mueve los brazos y la cabeza, medio compás por vaivén (`--t` sale del tempo de su tonada). Solo `transform`, solo con movimiento permitido; al parar, al salir o al ocultar la app se queda quieto; con «reducir movimiento» suena pero no se mueve.
- Aparece solo en `#/rondas/remendin`: en el celular arriba de la letra y en escritorio a su lado.
- Pruebas: `test/rondas.test.mjs` (dibujo válido, partes, movimiento y crédito), `test/mipersonaje.test.mjs` y `test/juntos.test.mjs` (Sancho), `scripts/qa-rondas.mjs` y `scripts/qa-personaje.mjs` (navegador real).
- Límites: el nombre «Remendín» **no se ha revisado en el IMPI**; nadie lo ha probado todavía en un teléfono real.
