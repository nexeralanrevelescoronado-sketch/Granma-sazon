# SPEC — «Convivir con cariño» (aprender a relacionarse mejor)

Pedido del dueño (dic 2026): que la enseñanza sea muy especial y versátil, y que enseñe a las personas a relacionarse mejor en todo.

## 1. Qué es

Una sección en `#/convivir`. Se llega desde el inicio («💞 Convivir con cariño») y desde la lista de consejos del Abuelo. La pestaña «Abuelo» queda marcada mientras se está en ella.

Son **8 lecciones**, una por habilidad:

| id | Lección | Idea |
|---|---|---|
| escuchar | Escuchar de verdad | Dejar lo que haces, dejar terminar y repetir lo que entendiste |
| gracias | Dar las gracias | Agradecer con detalle: nombre, qué hizo y cómo te ayudó |
| perdon | Pedir perdón de corazón | Sin «pero»: qué hiciste, cómo le afectó y cómo lo arreglas |
| calma | Calmarse antes de hablar | Notar las señales, respirar o pedir una pausa, y hablar con «yo me siento…» |
| limites | Decir que no con cariño | Agradecer, decir que no de forma clara y corta, y ofrecer otra opción |
| acuerdos | Cuando no estamos de acuerdo | Preguntar qué necesita la otra persona, decir lo propio sin atacar y buscar «la segunda olla» |
| animar | Ver y decir lo bueno | Elogiar algo concreto, pronto, y el esfuerzo más que el resultado |
| acercarse | Acercarse e incluir | Saludar primero, preguntar algo e invitar |

## 2. Qué trae cada lección

Todo va en español e inglés. Arriba se muestra el idioma que la persona aprende y abajo el suyo.

- **El consejo del Abuelo.** Una sola frase, serena. Tiene 2 palabras clave resaltadas y el mini-ejercicio «¿Qué quiso decir el Abuelo?»: una opción correcta y dos distractores amables.
- **El relato de Granma.** Es corto y lo cuenta con «mijo/mija».
- **«Cómo hacerlo».** Tres pasos.
- **«Frases que ayudan».** Tres frases, cada una con su 🔊 y su 🦥 (el botón para escucharla despacio).
- **«Practica: ¿qué harías?».** Hay una situación para cada uno de los **5 ámbitos**:
  - familia
  - amigos
  - trabajo y escuela
  - pareja
  - vecinos y gente nueva

  Cada situación tiene 3 opciones:
  - **Una ayuda.** Se marca en verde, da +5 XP la primera vez y ya no se puede cambiar.
  - **Dos «casi».** Se marcan en ámbar suave, nunca en rojo de error. Granma explica con cariño por qué no es lo mejor y deja volver a intentar.
  - Ninguna opción es hiriente ni da culpa o miedo.

  Con «Otra situación» se pasa al siguiente ámbito que falta.
- **«Reto para la vida real»** (por ejemplo: «Hoy escucha a alguien cinco minutos sin mirar el teléfono»). El botón «¡Lo hice!» guarda la fecha y da +15 XP una vez al día.

## 3. Versátil

- **El ámbito inicial sale del interés que eligió la persona:**

  | Interés | Ámbito inicial |
  |---|---|
  | trabajo | trabajo y escuela |
  | amigos | amigos |
  | biblia | familia |
  | viajes | vecinos |
  | cocina | familia |

  La persona puede cambiarlo cuando quiera, y la app lo recuerda.
- **«Una situación al azar»** lleva a una lección que todavía no practicó en ese ámbito.
- **Una lección cuenta como completa (✅)** cuando la persona practicó al menos una situación y entendió el consejo del Abuelo.

## 4. Privacidad

- Solo se guarda, en `estado().convivir`:
  - `ambito`
  - `casos` (marcas `true`)
  - `entendidos` (marcas `true`)
  - `retos` (fechas `AAAA-MM-DD`)
- No se pide escribir nada ni se guarda nada sobre la vida de la persona.
- Es parte del avance que ya describe el aviso de privacidad («Tu avance…»), así que no hace falta cambiar `VERSION_LEGAL`.

## 5. Archivos

- Texto: `scripts/datos/convivir.json`. El build lo copia a `data/convivir.json`, que va en el núcleo del service worker para funcionar sin internet y aplica «mijo/mija» con `CON_TRATO`.
- Vista: `js/vistas/convivir.js`.
- Estilos: `.cv-*` y `.opcion.casi` en `css/app.css`.
- Movimiento: la respuesta de Granma entra una vez, en 220 ms con ease-out (opacidad y desplazamiento). Con «reducir movimiento» no se mueve.
- Glosario: cada palabra nueva está en `scripts/datos/glosario/es.json` y `en.json`.

## 6. Pruebas

- `test/convivir.test.mjs`. Revisa:
  - esquema, bilingüe, 5 ámbitos y una sola opción que ayuda;
  - que no haya culpa ni burla;
  - las reglas del Abuelo y que no se repitan textos;
  - la ruta, el uso sin internet, «mija» y que solo se guarden marcas y fechas.
- `test/contenido.test.mjs`: el glosario cubre `data/convivir.json`.
- El validador de la skill `contenido-granma` revisa los 8 consejos del Abuelo.
- `scripts/qa-convivir.mjs`: navegador real a 390 y 1280 px, sin desbordes, con todo lo que se toca de al menos 44 px. Cubre el flujo completo, «reducir movimiento» y las entradas desde el inicio y desde los consejos.
