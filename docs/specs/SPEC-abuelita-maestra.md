# SPEC: Granma maestra (la «Abuelita Maestra»)

Estado: **hecho** (dic 2026). Ruta: `#/maestra`, dentro de «Hablar». Pedido del dueño: ver el anexo al final (se copió tal cual).

## 1. Cómo quedó (y qué se respetó de lo que ya había)

La «Abuelita Maestra» **es Granma**, el personaje que ya existe (`js/personajes.js`, `pj()`). No se inventó otra abuela. Vive en una tarjeta nueva
**«Granma maestra»** (primera de «Hablar», `js/vistas/hablar.js`) y la barra de abajo marca «Hablar» en todas sus rutas (`js/app.js`).

| Ruta | Qué es | Archivo |
|---|---|---|
| `#/maestra` | Portada: tu perfil, tu nivel (se puede cambiar), las tres secciones y «Para repasar» | `js/vistas/maestra.js` |
| `#/maestra/conozcamonos` (`?cambiar`) | Encuesta de 5 pantallas con Granma: bienvenida, pena, cómo aprendes, nivel y cierre | `js/vistas/maestra.js` |
| `#/maestra/tobe` (`/<modo>`) | Laboratorio del To Be (inglés) o «Ser y estar» (español): 4 modos | `js/vistas/maestra-tobe.js` |
| `#/maestra/misiones`, `#/maestra/mision/<tema>/<nivel>` | 5 temas × 3 niveles = 15 misiones | `js/vistas/maestra-mision.js` |
| `#/maestra/practica` | Práctica de frases (estilo traductor, **no** es traductor) | `js/vistas/maestra-practica.js` |

La primera vez que se abre `#/maestra` sin perfil, Granma empieza por «Conozcámonos». «Ahora no, después» deja valores por defecto y no vuelve a insistir
(la portada muestra «Cuando quieras, Conozcámonos»). La encuesta **no** está en la bienvenida de la app. Se repite o se cambia el nivel desde la portada,
desde el laboratorio, desde las misiones, desde la práctica y desde **Perfil** (tarjeta «Granma maestra: tu forma de aprender»).

### Qué se reusó y qué no se duplicó
- **Voz:** `decir()` de `js/voz.js` (la voz de Granma, con su grabación si existe). Solo se agregó un ritmo parejo `ritmo` (0,75 = «despacio»): `tasaDeVoz()` (pura)
  y `playbackRate` en las grabaciones. **No** es el «modo perezoso» (palabra por palabra, `pedirLenta`): ese sigue en sus 🔊 de siempre.
- **Lecciones de «Reglas claras»** (`to-be`, `to-be-no-preguntas`, `ser-estar` en `scripts/datos/reglas.json`): no se repiten; se **enlazan** como «Para repasar».
- **Patrones de pantalla:** el hilo de `platica.js` (`.charla`, `.dialogo`, `.globo`, `.yo-dice`), `.segmentos`, `.opcion`, `.pasos-onb`, `.opcion-grande`.
- **Estado:** `js/state.js` (se guarda solo), `ganarXP`, `evento`. **Datos:** `scripts/datos/*.json` → el build los copia a `data/` (como `reglas` y `platicas`).
- **No** se usó `jugar()` de `ejercicios.js` (tiene vidas y no sirve para platicar con «Sin pena»).

## 2. El perfil y sus efectos (`js/maestra.js`, lógica pura)

Se guarda en `estado().maestra.perfil` con los nombres exactos del SPEC:

```
{ shynessLevel: 'high'|'medium'|'low', learningStyle: 'visual'|'auditory'|'kinesthetic', proficiencyLevel: 'basic'|'intermediate'|'advanced', hecha, omitida, fecha }
```

| Respuesta | Efecto (`efectosDe(perfil)`) |
|---|---|
| `high` (mucha pena) | Nada de temporizadores (en ninguna parte de la Maestra); en misiones las 3 opciones van **primero**, antes de armar; el panel «Sin pena» arranca abierto |
| `visual` | Bloques de colores: sujeto verde ●, verbo azul ■, complemento ámbar ▲, «no» violeta ✕ (la forma y la etiqueta salen **siempre**, y los pares de color llegan a 4,5:1) |
| `auditory` | Los botones de audio van grandes; al tocar 🔊 1,0x se oye primero a 0,75x y luego normal |
| `kinesthetic` | Abre directo en «armar» (tocar piezas; **tocar siempre funciona**; arrastrar es un extra con Pointer Events, sin librerías) |
| nivel | Filtra los ejemplos del laboratorio (`filtrarPorNivel`, incluye los menores), sugiere la misión y ordena la búsqueda de frases |

### Privacidad
- **Solo en el teléfono.** `js/cuenta.js` (`paraLaCuenta`) quita `maestra.perfil` antes de subir; las marcas de misiones hechas (solo fechas) sí viajan, como las de convivir.
- `adoptar()` de `js/state.js` conserva el perfil de aquí cuando llega el avance de la cuenta (si no, sincronizar lo borraría).
- No hay servidor nuevo, ni IA, ni servicios: la Maestra **no hace ningún `fetch`** (lo vigila `test/maestra.test.mjs`). No cambió el aviso de privacidad.
- Lo que la persona escribe en la práctica **no se guarda** (solo se guardan la dirección y el nivel elegidos).
- En `S.maestra` solo hay marcas, fechas y los tres valores del perfil.

## 3. Movimiento (piso de la app)
Solo `transform` y `opacity`, ≤ 300 ms, ease-out, una vez, nada en bucle. Los botones responden con `:active` (`scale(.97)`, 160 ms). El único salto es el del bloque del
verbo en las preguntas (técnica FLIP con `Element.animate`, 260 ms): con «reducir movimiento», o si `Element.animate` no existe, el bloque cambia de lugar sin moverse.
Todo el CSS (`css/app.css`, sección «Granma maestra», prefijo `ma-`) va dentro de `prefers-reduced-motion:no-preference`.
No hay `setInterval`, ni cuenta regresiva, ni vidas (`perderVida`), ni tiempo límite.

## 4. Contratos

### `js/maestra.js` (pura, se prueba en Node)
`perfilPorDefecto()`, `normalizarPerfil(p)`, `efectosDe(perfil)`, `filtrarPorNivel(lista, nivel, {hasta})`, `cuantosPorNivel(lista)`, `bloquesDe(ej, idioma, {pregunta, contraido, vida})`,
`mezclarBloques(bloques, azar)`, `armarOracion(piezas)`, `validarArmado(colocados, objetivo, idioma)` → `{ ok, parcial, esperado, motivo }` (el `motivo` es un **código**; la pantalla lo dice con cariño),
`norm()`, `normExacta()` («I'm» = «I am»), `buscarFrase(texto, dir, nivel, banco)` → `{ exactas, parecidas (≤ 4), vacio }`, `siguienteTurno()`, `pistaDe()`, `misionPorId()`, `temasHechos()`, `avanceMaestra(S)`.

### Voz
`tasaDeVoz(quien, { lenta, ritmo })` en `js/voz.js`; `decir(texto, idioma, quien, { ritmo })` y `hablar(texto, idioma, quien, opciones)` en `js/fx.js`. Con `ritmo: 0.75` la voz del teléfono usa
la tasa de Granma × 0,75 (nunca menos de 0,45) y las grabaciones, `playbackRate = 0.75`. Si el teléfono no tiene voz del idioma, una nota lo dice y **todo se puede leer**.

### Datos (`scripts/datos/` → `data/`, con «mijo» → «mija» por `CON_TRATO` de `js/datos.js`)
- `maestra-encuesta.json`: bienvenida, 3 preguntas × 3 opciones y un cierre por respuesta.
- `maestra-tobe.json`: `en` (afirmativo, negativo, pregunta, contracción) y `es` (afirmativo, negativo, pregunta, «¿ser o estar?»); 4 ejemplos por nivel en cada modo (96 en total).
  Cada ejemplo: frase natural en los dos idiomas, traducción literal (`deEn`/`deEs`), bloques `{id, rol, t}` (el mismo `id` en afirmación y pregunta permite que el verbo «salte») y nota de Granma.
- `maestra-misiones.json`: 5 temas, 3 niveles, 15 misiones, 5 turnos cada una (75). Cada turno: lo que dice el personaje, **3 opciones** (`ok` o `cerca`; ninguna es «mala»; las `cerca` traen `mejor`), 2 pistas, `arma` opcional y la respuesta del personaje. `sinPena` trae las 3 frases salvavidas.
- `maestra-frases.json`: 10 temas × 3 niveles × 5 = **150 frases**: `{id, topic, level, es, en, otros?, literal:{deEn,deEs}, granma:{es,en}}`
  (en el SPEC se llaman `literalExplanation` y `grandmaTip`; aquí `literal` y `granma`).

## 5. Cómo probar cada sección

Todo en el celular (390 px) y en escritorio (1280 px). `npm run build && npm test` y `npm run qa:maestra` (navegador real).

1. **Conozcámonos.** Abre `#/maestra` por primera vez: te manda a la encuesta. Contesta las 3 preguntas («Siguiente» se habilita al elegir) y mira el cierre.
   Revisa en `localStorage` (`granma:v1` → `maestra.perfil`) los tres nombres: `shynessLevel`, `learningStyle`, `proficiencyLevel`. Repite desde la portada o desde Perfil (`?cambiar` precarga lo elegido).
   Prueba con «mucha pena» (en una misión: «Sin pena» abierto y las 3 opciones antes de armar), «audio» (🔊 1,0x suena primero 0,75x) y «manos» (el laboratorio abre en «armar»).
2. **Laboratorio.** Con inglés (`tgt()` = `en`) es el To Be; con español, «Ser y estar». Recorre los 4 modos: en «pregunta», toca «Hazla pregunta» y mira el bloque del verbo saltar al inicio
   (con «reducir movimiento» cambia sin moverse); en «contracciones», alterna «De libro / De la vida real»; en «¿ser o estar?», elige y lee la explicación. Toca 🐢 0,75x para el audio despacio.
3. **Misiones.** `#/maestra/misiones` → una misión → cápsula de Granma → «Vamos a platicar». En cada turno elige una opción (una `cerca` muestra «Así lo diría…» sin regaños) o toca «Prefiero armarla».
   «🤫 Sin pena» siempre está a la vista: 1.ª pista, 2.ª pista y las frases salvavidas con audio. Al terminar sale el XP la primera vez (y 2 después).
4. **Práctica de frases.** `#/maestra/practica`: elige ES → EN o EN → ES y el nivel; escribe «como estas» (sin acentos) y mira las 4 tarjetas (Natural, Palabra por palabra, Nota de Granma, Audio).
   Escribe algo que no esté: sale un mensaje cariñoso con frases parecidas. El aviso «no es un traductor automático» está siempre visible.

## 6. Dónde agregar frases y misiones

- **Frases** (práctica): `scripts/datos/maestra-frases.json` → agrega al arreglo `frases` un objeto con `id` nuevo (`f151`…), `topic` (uno de los `temas`), `level`, `es`, `en`, `literal` y `granma` (≤ 140 caracteres).
  `otros.es` / `otros.en` son otras formas de escribirla (para que la búsqueda la encuentre). Para un tema nuevo, agrégalo a `temas`.
- **Misiones:** `scripts/datos/maestra-misiones.json`. Un tema nuevo va en `temas` y necesita sus 3 misiones (`<tema>-basic`, `-intermediate`, `-advanced`). Cada turno: 3 opciones, 2 pistas, y si trae `arma`, las piezas en orden deben decir una de las opciones `ok`.
- **Laboratorio:** `scripts/datos/maestra-tobe.json` → `en.modos[].ejemplos` o `es.modos[].ejemplos` (4 por nivel; los bloques deben armar la frase).
- Después de cambiar datos: `npm run build` y `npm test`. Escribe con la skill `contenido-granma` (Granma con «mijo», sin culpa ni miedo, sin marcas ni personas reales, sin adjetivos con género dirigidos a la persona).

## 7. Pruebas
`test/maestra.test.mjs` (lógica, voz, privacidad, cableado, movimiento y contraste) y `test/maestra-contenido.test.mjs` (los 4 archivos de datos). El contenido también entra al barrido de
`test/contenido.test.mjs` (groserías, marcas, glosario). `scripts/qa-maestra.mjs` abre el navegador real a 390 y 1280 px.

---

## Anexo: el SPEC original del dueño (tal cual lo pegó)

# SPEC: Módulo Didáctico "La Abuelita Maestra" (Inglés/Español + Socialización sin Pena)

## 1. Objetivo General
Agregar a mi juego existente un módulo educativo altamente didáctico, dinámico y cálido donde una **Abuelita Maestra** enseñe inglés y español de forma intencional, ayude a los jugadores a **perder la pena al hablar y socializar**, y adapte su método de enseñanza a cada persona mediante una encuesta inicial.

## 2. Reglas de Implementación (Antes de escribir código)
1. **Inspección previa:** Analiza la estructura actual del repositorio, lenguaje, motor/framework y sistema de almacenamiento.
2. **Plan modular:** Propón qué archivos nuevos crearás y cuáles modificarás antes de aplicar cambios.
3. **Cero dependencias innecesarias:** Prioriza APIs nativas del navegador/motor (como `localStorage` y Web Speech API / síntesis de voz si es web, o equivalentes nativos del entorno) para mantener el proyecto ligero y propio.

---

## 3. Arquitectura de Componentes / Módulos

### A. Encuesta Inicial de Adaptación (`AdaptiveOnboarding`)
Un cuestionario breve (3 a 5 pantallas interactivas) presentado por la Abuelita antes de la primera lección. Debe guardar el perfil del jugador en almacenamiento persistente (`localStorage` o equivalente) con los siguientes campos:
- `shynessLevel`: `"high"` (mucha pena) | `"medium"` (media) | `"low"` (baja)
  - *Efecto dinámico:* Si es `"high"`, desactiva temporizadores de presión, ofrece opción múltiple/botones antes de pedir escritura o voz, y activa automáticamente el botón de pistas de la Abuelita.
- `learningStyle`: `"visual"` | `"auditory"` | `"kinesthetic"`
  - *Efecto dinámico:*
    - `visual`: Resalta categorías gramaticales con colores (ej. Sujeto = verde, Verbo To Be = azul, Complemento = ámbar).
    - `auditory`: Prioriza reproducción de audio lenta (0.75x) y natural (1.0x) con énfasis en pronunciación.
    - `kinesthetic`: Prioriza dinámicas de arrastrar/clicar bloques para armar oraciones.
- `proficiencyLevel`: `"basic"` (A1-A2) | `"intermediate"` (B1-B2) | `"advanced"` (C1)
  - *Efecto dinámico:* Filtra la complejidad del vocabulario, frases y retos de socialización.
- Permitir al usuario repetir la encuesta o cambiar su nivel en cualquier momento desde el menú.

### B. La Abuelita Maestra: Laboratorio del Verbo "To Be" (`ToBeLab`)
Una lección interactiva y dinámica (nada de bloques gigantes de texto estático) guiada por los diálogos cálidos de la Abuelita:
- **Concepto clave:** Explicar que *To Be* une dos ideas del español (*Ser* y *Estar*) en una sola llave.
- **4 modos interactivos con bloques de colores:**
  1. **Afirmativo:** `Sujeto + am / is / are + complemento`
  2. **Negativo:** `Sujeto + am / is / are + not` (mostrando cómo se forma `isn't` / `aren't`)
  3. **Interrogativo:** Animación o intercambio visual donde el bloque `Am/Is/Are` salta al principio de la oración (`Are you ready?`).
  4. **Contracciones naturales:** Selector para ver cómo se dice "de libro" vs. cómo se dice en la vida real (`I am` → `I'm`, `She is` → `She's`, `They are` → `They're`, etc.).
- Cada ejemplo debe permitir escuchar la pronunciación (lenta y normal) y mostrar traducción literal vs. natural.

### C. Módulos de Socialización y Competencia (`SocialMissions`)
5 misiones temáticas estructuradas en 3 niveles (`basic`, `intermediate`, `advanced`):
1. **Saludos y presentaciones** (Greetings & Introductions)
2. **Describiendo a la familia** (Describing Family)
3. **Hablar de pasatiempos** (Talking About Hobbies)
4. **Hacer planes** (Making Plans)
5. **Describir rutinas diarias** (Daily Routines)

**Flujo de cada misión:**
1. *Mini-cápsula de la Abuelita:* 2 o 3 frases clave para ese tema.
2. *Simulación social con NPC:* Una conversación guiada por turnos donde el jugador elige o construye qué responder para no quedarse en blanco.
3. *Mecánica "Sin Pena":* Un botón siempre visible donde la Abuelita le susurra 2 pistas suaves o una frase salvavidas (ej. *"I'm still learning, could you repeat that slowly?"*).
4. *Retroalimentación positiva:* Nunca castigar errores con mensajes duros; la Abuelita corrige con cariño y muestra la forma correcta.

### D. Práctica Intencional Bidireccional estilo Traductor Beta (`TranslatorPractice`)
Una interfaz limpia y rápida de intercambio **Español ↔ Inglés**:
- Selector de dirección (`ES → EN` / `EN → ES`) y selector de nivel (`Básico` / `Intermedio` / `Avanzado`).
- Al escribir o seleccionar una frase, mostrar en tarjetas separadas:
  1. **Traducción natural** (cómo realmente se dice).
  2. **Traducción literal** (para que el cerebro entienda el porqué de la estructura).
  3. **Nota de la Abuelita** (tip cultural o gramatical breve).
  4. **Controles de audio:** Velocidad normal (1.0x) y velocidad lenta (0.75x).

---

## 4. Diseño de Datos
Separa todo el contenido educativo en archivos de datos limpios (JSON o módulos dedicados) para que sea fácil ampliar frases, niveles y misiones sin tocar la lógica de la interfaz:
- `data/onboardingQuestions`
- `data/toBeLessons`
- `data/socialMissions` (indexado por los 5 temas y los 3 niveles)
- `data/translatorPhrases` (con `es`, `en`, `literalExplanation`, `grandmaTip`, `level`, `topic`)

## 5. Criterios de Calidad y UX
- Diseño responsivo (mobile-first) y amigable.
- Transiciones suaves y retroalimentación visual inmediata (colores claros para aciertos y sugerencias).
- Sin límites de tiempo estresantes por defecto (especialmente si `shynessLevel === "high"`).
- Al finalizar la implementación, indícame cómo probar cada una de las 4 secciones y dónde agregar nuevas frases fácilmente.
