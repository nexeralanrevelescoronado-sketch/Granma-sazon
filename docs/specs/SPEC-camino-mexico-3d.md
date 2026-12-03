# SPEC · El camino por México (mapa 3D jugable)

Pedido del dueño (dic 2026): *«que te puedas literalmente meter al mapa, como un juego, que te enseña gastronomía, turismo y español e inglés; creativo y en 3D»*, con las ciudades de «Recetas por región» **y más**, el recorrido de Granma, el personaje de la persona caminando, y recomendaciones de qué comer, qué palabras se usan en cada región y qué lugares naturales visitar. Quiere **cero reclamos y cero regalías**.

Este documento es el **contrato** entre módulos: cada ayudante escribe sus archivos contra estas firmas. Si una firma estorba, se avisa en el reporte; no se cambia en silencio.

## 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`)

| Parte | Origen | Derechos |
|---|---|---|
| Forma de México y de los 32 estados | Natural Earth (`ne_10m_admin_1_states_provinces`), procesada por `scripts/mapa-mexico.mjs` | **Dominio público** (no pide atribución ni regalías; se acredita igual) |
| Posición de las ciudades | Coordenadas (hechos) | Sin derechos |
| Motor 3D, mundo, emblemas, monito, juego, interfaz | **Código y diseños propios** de Granma Sazón | Propios |
| Textos (comida, palabras, lugares) | Escritos de cero; los hechos (nombres de lugares y platillos) no tienen autor | Propios; ninguna copia de páginas turísticas |
| Capturas de Instagram que mandó el dueño | Solo sirvieron para entender la idea | **No se usan, no se copian, no se suben** |
| Modelos de IA / bancos 3D / librerías | **Ninguno** | n/a |

Prohibido: fotos, mapas, íconos, sonidos o texturas de terceros; librerías (Three.js, etc.); copiar descripciones de sitios de turismo o de Wikipedia (los datos sí se verifican ahí, el texto es propio); marcas comerciales; alcohol; humor sobre regiones, cuerpos, religión o profesiones.

## 1. Reglas duras del repo (aplican a todo)

- HTML/CSS/JS nativos. **Sin librerías.** WebGL propio es código propio y está permitido.
- CSS y DOM: animar **solo `transform` y `opacity`**; la interfaz responde en **≤ 300 ms**; todo dentro de `prefers-reduced-motion: no-preference`; con «reducir movimiento» (`reducirMovimiento()` de `js/util.js`, y el ajuste «sin animaciones» si existe) **nada se mueve solo**: sin nubes, olas, balanceos, giros de cámara automáticos; la cámara salta, el personaje solo se desplaza cuando la persona lo mueve (es manipulación directa, como el scroll). Con la pestaña oculta (`document.hidden` / `visibilitychange`) el bucle de dibujo **se pausa**.
- Personajes sí pueden tener movimiento de reposo y gestos de hasta 1,3 s (son actuación, no interfaz), pero respetan «reducir movimiento».
- Bilingüe: todo texto de interfaz con `u(es, en)` de `js/state.js`; el contenido de Granma pasa por `conTrato` (añadir `camino` a `CON_TRATO` en `js/datos.js`: lo hace el integrador).
- Sin culpa ni castigo: equivocarse nunca quita vidas ni XP; el mensaje es amable y se puede reintentar.
- Zonas táctiles ≥ 44 px. Contraste de texto ≥ 4,5:1. Sin desborde horizontal a 390 px.
- Comentarios en español, nombres de funciones y archivos como en el resto del repo (español).
- No se edita ningún archivo que no sea tuyo (sección 3). Si necesitas un cambio en otro, se anota en el reporte.
- `package.json`, `scripts/build.mjs`, `js/state.js`, `js/datos.js`, `js/app.js`, `js/vistas/regiones.js`, `index.html`, `sw.js`: **los toca solo el integrador**.
- Piso de rendimiento: ≤ 80 llamadas de dibujo por cuadro, ≤ 150 000 vértices, 60 fps objetivo en un iPhone reciente, DPR máximo 2 y tope de píxeles; en `data/` el camino pesa ≤ 120 KB entre mapa y contenido.

Skills que se cargan al empezar (cada ayudante carga las suyas con la herramienta Skill; si una no existe, lo dice y sigue sin simular):
`animate` y `emil-design-eng` (todo lo visual, siempre); `apple-design` (gestos, resortes, cámara); `mobile-native` (joystick, pantalla completa, 100vh, notch); `break-ui` (probar la interfaz con datos extremos); `contenido-granma` (todo texto); `review-animations` (al revisar movimiento). Las de GSAP/three.js **no** (no hay librerías).

## 2. Convenciones del mundo 3D

- Unidades del mapa (de `data/mapa-mexico.json`): `ancho = 10000`, `alto = 6394`, **y hacia abajo**.
- Unidades del mundo: `ESCALA = 80 / 10000` (el país mide **80 de ancho × 51,2 de fondo**). `x_mundo = x_mapa·ESCALA − 40`, `z_mundo = y_mapa·ESCALA − 25,6`, `y_mundo` es la altura (arriba = +y). **Norte = −z, sur = +z, este = +x.** Mano derecha, como WebGL.
- El monito mide **1,1** de alto. Una parada tiene **radio de llegada 1,0** (`RADIO_PARADA`); el emblema ocupa un círculo de radio ≤ **0,85** y altura ≤ **3,2**. La distancia mínima entre paradas es 2,18 (CDMX–Hidalgo): nada puede invadir al vecino.
- Ángulos en radianes. `rumbo` = ángulo del monito alrededor de +y, `0` mira a −z (norte), crece hacia +x (este).
- Matrices de 16 `Float32Array`, **column-major** (como WebGL).

### Formato de malla (todos los módulos lo usan)
```js
{ pos: Float32Array(3n), nor: Float32Array(3n), col: Float32Array(3n) /* rgb 0..1 por vértice */, idx: Uint16Array | Uint32Array }
```
Estilo visual: **diorama de juguete**, formas simples con sombreado plano (caras visibles), colores vivos y cálidos, nada realista. Es 3D de código: se dice «dibujo con volumen», nunca «foto».

## 3. Archivos y quién los escribe

```
js/camino/geo.js            YA HECHO (proyección + estadoEn). No tocar.
data/mapa-mexico.json       YA HECHO (26 KB). No tocar.
scripts/datos/camino/base.json   YA HECHO: ruta, 20 paradas, coordenadas, emblema, estado, capítulos de Granma.
scripts/validar-camino.mjs  YA HECHO: validador del contenido (esquema abajo).

[A1  Base 3D]      js/camino/mates.js · js/camino/triangular.js · js/camino/mallas.js
                   test/camino-mates.test.mjs · test/camino-mallas.test.mjs
[A2  Dibujo]       js/camino/render.js · js/camino/camara.js · test/camino-camara.test.mjs
[A5  Escena]       js/camino/escena3d.js (después de A2, A3 y A4a; revisa en navegador el mundo real y puede afinar lo visual de mundo/emblemas/monito)
[A3  Mundo]        js/camino/mundo.js · js/camino/emblemas.js · js/camino/monito.js
                   test/camino-mundo.test.mjs
[A4a Juego]        js/camino/juego.js · js/camino/preguntas.js
                   test/camino-juego.test.mjs · test/camino-preguntas.test.mjs
[A4b Interfaz]     js/camino/ui.js · js/camino/plano.js · js/vistas/camino.js · css/camino.css
                   test/camino-ui.test.mjs
[C1..C4 Contenido] scripts/datos/camino/<grupo>.json (ver §6)
[Integrador]       build.mjs, state.js, datos.js, app.js, regiones.js, package.json, docs, test/camino-contenido.test.mjs, scripts/qa-camino.mjs
```
Los tests viven en `test/` con `node:test` (como los demás) y no tocan el navegador (lo que necesita WebGL se prueba en `scripts/qa-camino.mjs`).

## 4. Contratos de los módulos

### 4.1 `mates.js` (A1)
```js
export const v3 = { sumar(a,b), restar(a,b), escalar(a,k), cruz(a,b), punto(a,b), largo(a), normalizar(a), mezclar(a,b,t), distancia(a,b) }; // arreglos [x,y,z]
export const m4 = {
  identidad(), multiplicar(a,b) /* a·b */, trasladar(x,y,z), escalar(x,y,z), rotarX(r), rotarY(r), rotarZ(r),
  perspectiva(fovY, aspecto, cerca, lejos), mirarA(ojo, objetivo, arriba=[0,1,0]), invertir(m),
  transformarPunto(m, [x,y,z]) /* → [x,y,z] con división por w */, componer({ t=[0,0,0], ry=0, rx=0, rz=0, e=[1,1,1] }),
};
export const clamp = (x,a,b)=>..., lerp = (a,b,t)=>..., suave = (t)=>t*t*(3-2*t);
```
Devuelven arreglos nuevos (nada de mutar los argumentos).

### 4.2 `triangular.js` (A1)
```js
/** Triangula un polígono simple (anillo plano [x0,y0,x1,y1,…], cualquier sentido) por recorte de orejas. Devuelve Uint32Array de índices (3 por triángulo) sobre los vértices del anillo. Soporta anillos cóncavos con cientos de vértices. */
export function triangular(anillo)
export function areaConSigno(anillo)  // >0 si gira en sentido horario con y hacia abajo
```
Debe ser robusto con los 32 estados reales de `data/mapa-mexico.json` (la suma de áreas de los triángulos = área del polígono, con tolerancia 1e-6 relativa).

### 4.3 `mallas.js` (A1)
```js
export const color = { hex(h /* '#rrggbb' */) → [r,g,b], mezclar(a,b,t), oscurecer(c,k), aclarar(c,k) };
// Primitivas (origen en la BASE salvo que se indique; `c` = [r,g,b] o '#rrggbb'; sombreado plano por defecto, `{ suave:true }` para suave)
export function caja(ancho, alto, fondo, c, opc)
export function cilindro(radioArriba, radioAbajo, alto, lados, c, opc)   // cono = radioArriba 0
export function esfera(radio, anillos, segmentos, c, opc)               // centro en el origen
export function prisma(poligonoXZ /* [[x,z],…] */, alto, c, opc)
export function plano(ancho, fondo, c, opc)                             // en y=0, mira a +y
export function toro(radioMayor, radioMenor, lados, segmentos, c, opc)
export function cinta(polilineaXZ /* [[x,z],…] */, ancho, alto, c, opc) // listón elevado que sigue un camino (para la ruta)
/** Extruye un anillo plano del mapa (unidades del mapa, y hacia abajo) a un bloque: tapa de arriba (triangulada) + paredes. Se coloca en coordenadas de MUNDO según ESCALA y el desplazamiento dados. */
export function extruirAnillo(anillo, alto, { cTapa, cLado, escala=1, dx=0, dz=0, y0=0, inflar=0 })
export function unir(mallas[])            // fusiona en una sola malla (reindexa)
export function transformar(m, mat4)      // devuelve malla nueva
export function teñir(m, c, k=1)          // mezcla el color de todos los vértices
export function conteos(m)                // { vertices, triangulos }
```
Todas las mallas devueltas son válidas: índices en rango, normales unitarias, sin NaN. `idx` es `Uint16Array` si caben ≤ 65 535 vértices y `Uint32Array` si no.

### 4.4 `render.js` (A2) — renderer WebGL propio
```js
export function crearRenderer(canvas, { dpiMax = 2, pixelesMax = 2.2e6, antialias = true } = {})  // null si no hay WebGL
// → {
//   api: 'webgl2' | 'webgl',
//   subir(malla, { dinamica=false }) → id,          quitar(id),
//   fijarEscena({ cielo:{ arriba:[r,g,b], horizonte:[r,g,b] }, luz:{ dir:[x,y,z], color:[r,g,b], ambiente:[r,g,b], suelo:[r,g,b] }, niebla:{ color:[r,g,b], inicio, fin } }),
//   dibujar({ vista, proyeccion, ojo:[x,y,z], tiempo /* s */, objetos:[{ id, modelo:Float32Array|null, tinte:[r,g,b]|null, programa:'solido'|'agua'|'sombra' }] }),
//   redimensionar(anchoCss, altoCss) → { ancho, alto, dpi },     calidad(nivel /* 0 baja, 1 media, 2 alta */),
//   alPerder(fn), alRecuperar(fn), estadisticas() → { llamadas, vertices, ms }, destruir()
// }
```
Programas: `solido` (color por vértice × luz direccional + hemisférica + niebla + un toque de luz de borde), `agua` (animada con `tiempo`; con `tiempo` constante queda quieta para «reducir movimiento»), `sombra` (sombras de contacto falsas: discos oscuros semitransparentes), y un cielo de degradado a pantalla completa que se pinta antes. Debe sobrevivir a `webglcontextlost`/`restored` sin romper la vista, y exponer `dibujar` barato (sin reservar memoria por cuadro).

### 4.5 `camara.js` (A2)
```js
export function crearCamara({ canvas, mundo /* { ancho, fondo } */, reducir /* bool: sin movimiento automático */ })
// → {
//   modo: 'seguir' | 'mapa' | 'parada',  fijarModo(modo, objetivo?:[x,z], radio?),
//   seguir(x, z, rumbo), actualizar(dt),               // suavizado crítico (sin rebotes); con reducir: salta
//   matrices(aspecto) → { vista, proyeccion, ojo },    yaw(),   // yaw para convertir el joystick a dirección de mundo
//   proyectar(x, y, z, anchoCss, altoCss) → { x, y, visible }, // para etiquetas HTML sobre el mapa
//   alCambiarEntrada(fn), destruir()
// }
```
Entrada: arrastrar con un dedo/ratón gira (yaw) e inclina (pitch limitado a 18°–72°), dos dedos/rueda hacen zoom (distancia 4–70), doble toque vuelve a «seguir». `modo 'mapa'` encuadra todo el país (también en pantalla vertical de 390 px). Teclas: Q/E giran, +/− zoom. Todo con `pointer events`, `touch-action:none` en el canvas, sin desplazar la página.

### 4.6 `escena3d.js` (A2) — pegamento: renderer + cámara + mundo + monito + bucle
```js
export async function montarEscena(contenedor, { mundo, monito, juego, opciones: { reducir, ligero } }) // → null si no hay WebGL (la vista usa plano.js)
// → { tipo:'3d', canvas, etiquetas /* contenedor DOM */, entrar(idParada), salir(), modoMapa(bool), pausar(bool), alCuadro(fn), destruir() }
```
Cada cuadro: lee `juego.jugador`, mueve el monito con `monito.pose`, actualiza cámara, dibuja capas del mundo + emblemas + monito + sombras, y coloca las **etiquetas HTML** de las paradas con `transform: translate()` (botones accesibles con el nombre de la ciudad y su sello; tocar uno hace `juego.autocaminar(id)`). Ajusta calidad si los cuadros tardan > 24 ms de forma sostenida (baja DPR, luego apaga antialias). Si el contexto se pierde: espera a `alRecuperar`; si no vuelve en 3 s, avisa para pasar a `plano.js`.

### 4.7 `mundo.js` (A3)
```js
export const ESCALA = 80 / 10000, ANCHO = 80, FONDO = 51.2, RADIO_PARADA = 1.0;
export function crearMundo({ mapa, camino /* data/camino.json */, hora = 12 /* 0..24 */ }) → {
  ancho, fondo, escala,
  capas: [{ id, malla, programa:'solido'|'agua', y?:number }],     // mar, aguas bajas, estados (relieve), bordes, ruta, decoración
  paradas: [{ id, x, z, radio, emblema:{ estatica:malla, moviles:[{ malla, anima:(t)=>mat4 }], altura } }],
  terreno: {
    tierra(x,z) → bool,   altura(x,z) → y,   estado(x,z) → id|null,
    camino(x0,z0,x1,z1) → [[x,z],…]            // ruta por tierra (rejilla + A* + suavizado); [] si no hay
  },
  ruta: [[x,z],…],                              // polilínea completa del trayecto sugerido (para la cinta y para saber «por dónde»)
  tramos: { 'idA>idB': [[x,z],…] },
  cielo, luz, niebla,                           // según `hora`: amanecer, día, tarde, noche
  nubes: [{ malla, x, y, z, vel }],
  spawn: { x, z }                                // primera parada de la ruta
}
```
- Relieve: cada estado se extruye con una altura propia (0,15–0,9) según su fama (sierras y altiplano más altos, costas y península bajos) y color de bioma (desierto, sierra, selva, altiplano…). Las paredes se ven; los bordes entre estados se ven como una línea clara.
- `tierra()` y `camino()` usan una máscara de tierra rasterizada de los anillos reales (puntos en polígono con `puntoEnAnillo`); `camino()` debe encontrar ruta entre cualquier par de paradas **salvo** las separadas por el mar (no hay: la ruta sugerida pasa solo por tierra).
- Todas las paradas deben caer **en tierra y dentro de su estado** (se prueba con `estadoEn`).

### 4.8 `emblemas.js` (A3)
Un constructor por emblema de `base.json`: `ballena, bufadora, saguaro, barranca, faro, pinos, dunas, cerro-silla, cascada, catedral, arcos, mariposas, angel, prismas, volcanes, velero, tule, piramide, canon, laguna`.
```js
export const EMBLEMAS = { ballena: () => ({ estatica: malla, moviles: [{ malla, anima:(t)=>mat4 }], altura }), … }
```
Cada uno es un **diorama pequeño y reconocible** (≤ 400 triángulos), con paleta propia, base circular de radio ≤ 0,85. Ejemplos: `ballena` (cola de ballena saliendo de las olas), `bufadora` (chorro blanco que sube y baja entre rocas), `saguaro` (cactus alto con brazos), `barranca` (cañón escalonado con un trencito de juguete), `faro` (faro rojo y blanco), `pinos` (tres pinos sobre roca), `dunas`, `cerro-silla` (el cerro con forma de silla de montar), `cascada` (caída en dos niveles con poza turquesa), `catedral` (cantera rosa con dos torres), `arcos` (portales de arcos), `mariposas` (árbol con nube de mariposas naranjas que aletean), `angel` (columna con figura dorada), `prismas` (columnas hexagonales de basalto), `volcanes` (dos volcanes, uno con humo), `velero` (barquito en el muelle), `tule` (árbol enorme con copa redonda), `piramide` (pirámide escalonada de cuatro lados), `canon` (paredes altas y un río con una lanchita), `laguna` (aros turquesa concéntricos con una palma). Los `moviles` son ambientales: la escena solo los anima con movimiento permitido (con «reducir» se quedan en su pose base).

### 4.9 `monito.js` (A3) — el personaje que camina
```js
export const ACCESORIOS = [{ id, sellos /* cuántos se piden */, es, en }, …]  // 5 FIJOS (los usa también juego.js): 'sombrero' (3 sellos), 'mochila' (7), 'baston' (11, bastón de caminante con listón), 'rebozo' (15), 'corona-flores' (20, corona de flores de cempasúchil)
export function crearMonito({ cuerpo, piel /* hex */, peinado, ropa }, { sellos = 0 } = {})
// → { altura: 1.1, partes:[{ id, malla, pivote:[x,y,z] }], pose(t, vel /* 0..1 */, { saludo, celebrar } = {}) → [{ id, modelo:mat4 }], sombra:{ radio } }
```
Un muñeco de **bloques redondeados** armado con código: cabeza, torso, brazos y piernas separados; el color de piel de `S.mipj.piel`, el peinado (trenzas, suelto, chongo, corto, chino) como geometría sencilla, y la ropa con una paleta que **se parezca** a la ropa elegida en «Mi personaje» (ver `traje()` en `js/mipersonaje.js` para los colores). Poses: reposo (respira), caminar (brazos y piernas alternan según `vel`), saludo y celebración (salto con brazos arriba). Los accesorios se suman según los sellos. Con «reducir movimiento», `pose` devuelve la pose de reposo y, al caminar, solo una oscilación mínima de piernas (la persona lo está moviendo ella misma).

### 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node)
```js
export const VEL = 7.0 /* u/s */, RADIO_PARADA = 1.0, RADIO_AVISO = 1.6;
export function crearJuego({ mundo, camino, S /* estado */, ganarXP, darInsignia, guardar = () => {}, ahora = () => Date.now() })
// `guardar` y `ganarXP`/`darInsignia` llegan por parámetro (la vista pasa los de js/state.js): así juego.js no importa state.js, no toca el DOM y se prueba en Node.
// → {
//   jugador: { x, z, rumbo, vel /* 0..1 */, moviendo, enAgua /* intentó entrar al mar */ },
//   paso(dt, entrada:{ x, z } /* −1..1, ya en ejes de MUNDO */)       // mueve con colisión: si el paso cae al mar, desliza por la orilla; marca enAgua
//   autocaminar(idDestino), cancelar(), caminando() → id|null          // sigue mundo.terreno.camino(...) a VEL; cualquier entrada manual lo cancela
//   cerca() → id|null  /* parada dentro de RADIO_PARADA */,  avisar() → id|null /* dentro de RADIO_AVISO */
//   siguiente() → id|null /* primera parada de la ruta sin sello */,
//   progreso() → { sellos, total:20, estrellas, accesorios:[ids desbloqueados], nuevosAccesorios },
//   misionCompleta(idParada, mision /* 'comer'|'palabras'|'visitar' */, { aciertosALaPrimera, total }) → { sello:boolean, estrellas, xp }
//   sellos() → { [id]: { fecha, estrellas, misiones:{ comer, palabras, visitar } } },
//   guardarPos(), alEvento(fn)  // fn({ tipo:'llegar'|'agua'|'sello'|'accesorio'|'pasaporte', … })
// }
```
Persistencia en `S.camino = { v:1, sellos:{…}, pos:{ x, z, rumbo }|null, ligero:false, visto:false }` (si no existe, `crearJuego` lo crea y llama a `guardar()` —el parámetro— al cambiar). Puntos: **+3 XP** por respuesta correcta a la primera, **+15 XP** por el primer sello de una parada, insignias `viajero` (5 sellos) y `pasaporte` (20) con `darInsignia`. **Nunca se resta nada.**

### 4.11 `preguntas.js` (A4a)
```js
/** Arma las preguntas de una misión. Determinista con `semilla`. Cada pregunta: un solo acierto, 3 opciones, distractores sanos tomados de otras paradas. */
export function armarMision(parada, mision /* 'comer'|'palabras'|'visitar' */, todas /* todas las paradas */, { semilla, aprende /* 'en'|'es' */ })
// → [{ tipo, enunciado:{ es, en }, opciones:[{ id, texto:{ es, en }, emoji? }], correcta:id, explicacion:{ es, en }, habla?:{ texto, idioma } }, …]
```
- `comer` (2 preguntas): «¿Cuál es el que lleva/es…?» a partir de `que`, y «¿Cómo se dice «X» en el otro idioma?» con `nombre`.
- `palabras` (3 preguntas, una por palabra): si `aprende === 'es'` (aprende español): se muestra la palabra y se elige el significado en inglés; si `aprende === 'en'` (aprende inglés): se muestra el significado en español y se elige la expresión en **inglés** (`sig.en`/`ejemplo.en`) — y en ambos casos se escucha la palabra en español con `habla`.
- `visitar` (2 preguntas): «¿Cuál de estos lugares es una cascada/playa/…?» (por `tipo`) y «¿Cuál de estos lugares está por aquí?» (uno de la parada, dos de otras).
- Los distractores nunca repiten la respuesta ni se parecen entre sí; el orden de las opciones cambia con la semilla.

### 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo
```js
export function montarUI(contenedor, { juego, camino, mundo, S, alMapa, alLigero, hablar }) // → { destruir(), anunciar(texto), abrirPostal(id), cerrarPostal(), actualizar() }
```
- **HUD**: sellos `N / 20`, estrellas, nombre del lugar donde está, botón «Siguiente parada» (camina solo hasta la próxima sin sello), botón «Ver todo el mapa», botón «Lugares» (hoja con las 20 paradas, su sello, y «Ir»), botón «Modo ligero», y salir.
- **Controles**: joystick táctil (abajo a la izquierda, ≥ 64 px, aparece solo en pantallas táctiles), flechas/WASD, y toque en una etiqueta o en la lista para caminar solo.
- **Aviso de llegada**: al entrar en `RADIO_AVISO`, un botón grande «Entrar a {ciudad}»; dentro de `RADIO_PARADA`, entra solo.
- **Postal de la parada** (hoja inferior en teléfono, panel lateral en pantalla ancha; `role="dialog"`, foco atrapado, Esc cierra): encabezado con el emblema/emoji y el nombre; Granma con `pj('granma', …)` y su globo con `intro` (botón de voz); **tres misiones** 🍽️ «A la mesa», 🗣️ «Así se habla aquí», 🏞️ «Para visitar», cada una con sus tarjetas (tocar una palabra o un platillo la dice en voz alta) y sus preguntas (`armarMision`); acierto = ⭐ y avance, error = mensaje amable y se vuelve a intentar; al terminar las tres, **sello de pasaporte** con una animación breve de «estampado» (transform/opacity, ≤ 300 ms, solo con movimiento permitido) y confeti de `js/fx.js`; botones «Cocinar con Granma» (a `#/receta/<id>/<grupo>` si hay `receta`) y, donde `granma` tiene capítulos, «Lo que Granma contó aquí» (a `#/leccion/<id>`).
- Textos con `u(es,en)` y el contenido con `Lt/Ln` (idioma que aprende / idioma nativo), como `js/vistas/regiones.js`.
- Región viva `aria-live="polite"` para «Llegaste a …», «Sello nuevo», «Desbloqueaste …».

### 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego)
```js
export async function montarPlano(contenedor, { mapa, mundo, juego, monito?, opciones: { reducir } }) // → { tipo:'plano', etiquetas, entrar(id), salir(), modoMapa(), pausar(b), destruir() }
```
Mapa de México en **SVG** (con `mapa.estados`, mismos colores de bioma), ruta punteada, ciudades como botones, y el monito como un `<div>` (puede ser un SVG sencillo hecho con `svgPersonaje` de `js/mipersonaje.js`) que se mueve con `transform: translate()` según `juego.jugador`. Usa el **mismo `juego`** (joystick, teclas, caminar solo, misiones, sellos). Es lo que ven los teléfonos sin WebGL, con «modo ligero», o si el contexto 3D se pierde.

### 4.14 `vistas/camino.js` (A4b)
`export async function montar(main, { args })` — ruta `#/camino` y `#/camino/<id>` (si trae id, camina y entra a esa parada). Carga `data/mapa-mexico.json` y `data/camino.json` con `cargarJSON` (de `js/datos.js`: el integrador agrega los accesores `mapaMexico()` y `camino()`; mientras tanto usa `cargarJSON('data/…')`), arma mundo → intenta `montarEscena` (3D) y, si devuelve `null` o hay «modo ligero», `montarPlano`; monta `ui.js`; mantiene el bucle de lógica (`juego.paso` con `dt` acotado a 50 ms); carga `css/camino.css` con un `<link>` dinámico (y lo espera antes de mostrar); y **devuelve la función de limpieza** (quita listeners, cancela el bucle, destruye renderer, quita el `<link>`). Pantalla completa dentro de `main` (alto `100dvh` menos la barra de navegación), sin desplazar la página mientras se juega.

## 5. Juego: reglas

- Se empieza en la primera parada de la ruta (La Paz, Baja California Sur) o donde se quedó la persona (`S.camino.pos`).
- **Trayecto sugerido** (la cinta dorada en el piso, sin obligación): Baja California Sur → Baja California → Sonora → Chihuahua → Sinaloa → Durango → Torreón → Monterrey → San Luis Potosí → Zacatecas → Guadalajara → Michoacán → Ciudad de México → Hidalgo → Puebla → Veracruz → Oaxaca → Chiapas → Yucatán → Quintana Roo. Se puede caminar libre por todo el país (la tierra es lo que se pisa; el mar no: el monito «se asoma» y Granma dice algo amable).
- Cada parada: **3 misiones** → **sello**. Estrellas de la parada = misiones sin ningún error (0–3). Se puede volver a jugar para mejorar.
- Desbloqueos del monito por sellos: 3, 7, 11, 15 y 20 (accesorios definidos en `monito.js`).
- Granma acompaña: aparece en la postal; si la parada tiene `granma`, enlaza con la lección de la Historia 4.
- Todo funciona sin internet (los datos van en el núcleo de la app).
- Hora del día real del teléfono → luz del mundo (amanecer, día, tarde, noche). Solo se calcula al abrir.

### Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función)
`{ fmt:1, ruta:[ids…], paradas:[{ id, estado, region, ciudad, lugar:{es,en}, lon, lat, emblema, granma:[ids de Historia 4], intro, dato?, comer[3], palabras[3], visitar[3] }], avisos }`. Los módulos 3D solo necesitan de cada parada `id, estado, lon, lat, emblema, ciudad, lugar` y la lista `ruta`; el juego y la interfaz usan además el contenido.

## 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`)

Cada archivo es una **lista** de paradas con este esquema (lo valida `node scripts/validar-camino.mjs <archivo>`; **debe salir sin errores**; los avisos ⚠ se leen y se resuelven o se justifican):

```json
{
  "id": "guadalajara",
  "intro":   { "es": "…", "en": "…" },
  "dato":    { "es": "…", "en": "…" },
  "comer":   [ { "id": "torta-ahogada", "nombre": {"es":"…","en":"…"}, "receta": "torta-ahogada", "que": {"es":"…","en":"…"}, "emoji": "🥪" }, /* ×3 */ ],
  "palabras":[ { "frase": "tapatío", "sig": {"es":"…","en":"…"}, "uso": {"es":"…","en":"…"}, "ejemplo": {"es":"… tapatío …","en":"…"}, "alcance": "local" }, /* ×3 */ ],
  "visitar": [ { "id": "barranca-de-huentitan", "nombre": {"es":"…","en":"…"}, "tipo": "barranca", "desc": {"es":"…","en":"…"}, "emoji": "🏞️" }, /* ×3 */ ]
}
```
- `intro`: Granma lo cuenta (2–4 frases, ≤ 320 caracteres por idioma, tierna, «mijo/mija» en español). `dato`: un dato curioso corto y **verificable**.
- `comer`: 3 platillos o bebidas **sin alcohol** típicos de la zona. `receta`: el id de la receta de Granma si existe (`data/recetas.json`; las paradas con región tienen recetas en `data/regiones.json`; Hidalgo puede enlazar `barbacoa-borrego-hidalgo`), o `null`.
- `palabras`: 3 palabras o expresiones **realmente usadas** en la zona. `alcance`: `local` (solo de esa ciudad o estado), `regional` (de una zona del país) o `nacional` (se oye en todo México). Al menos 2 de las 3 deben ser propias de la región (gentilicios, palabras de lenguas indígenas de uso cotidiano, nombres de platillos y cosas de la región, expresiones locales conocidas). Solo palabras sanas: nada vulgar ni ofensivo. `ejemplo.es` trae la frase **tal cual**.
- `visitar`: 3 **lugares naturales reales** en el estado o muy cerca (cascadas, barrancas, playas, lagunas, bosques, volcanes, reservas), con su nombre oficial. Nada de zonas arqueológicas ni de ciudades (esos son «cultura», no «naturaleza»). `tipo` ∈ barranca, cascada, playa, bosque, desierto, laguna, volcan, cueva, isla, rio, canon, reserva, mirador, formacion, manantial, duna, arrecife, selva, sierra.
- **Todo dato se verifica** con fuentes serias consultables desde aquí (p. ej. en.wikipedia.org, que sí responde; la web en español puede estar bloqueada). **El texto se escribe propio**, nunca copiado. Lo que no se pueda comprobar no se pone: es mejor un dato menos que uno dudoso. Los lugares y platillos no llevan atribuciones de «el mejor del mundo» ni cifras que no se verificaron.
- Reglas de la skill `contenido-granma`: humor sano, sin culpa, sin groserías, sin alcohol, sin marcas, sin «nada que suene feo» (veneno, muerte, guerra, diablo…; el validador las busca). Esquema estricto: **ningún campo extra**.

Reparto: **C1 norte** (baja-california-sur, baja-california, sonora, chihuahua, sinaloa) → `norte.json`; **C2 centro-norte** (durango, torreon, monterrey, san-luis-potosi, zacatecas) → `centro-norte.json`; **C3 centro-occidente y centro** (guadalajara, michoacan, cdmx, hidalgo, puebla) → `centro.json`; **C4 sur y sureste** (veracruz, oaxaca, chiapas, yucatan, quintana-roo) → `sur.json`.

## 7. Pruebas y QA (criterios de aceptación)

Node (`node --test`): matemáticas; triangulación (áreas exactas sobre los 32 estados reales); mallas (índices, normales, sin NaN); mundo (los 32 estados dan malla; cada parada en tierra y en su estado; `camino()` conecta paradas consecutivas por tierra; `tierra()` falso en el Golfo de México, el Pacífico y el Mar Caribe); monito (poses finitas, accesorios por sellos); juego (colisión y deslizamiento en la orilla, caminar solo llega a la meta, `cerca/avisar`, sellos, XP, insignias, persistencia); preguntas (un solo acierto, sin repetidos, determinista, todos los distractores sanos); contenido (validador, 20 paradas, sin palabras prohibidas, todos los `receta` existen, todas las coordenadas dentro de su estado).

Navegador (`scripts/qa-camino.mjs`, Playwright, 390 y 1280 px): con WebGL real el canvas **pinta** (píxeles no uniformes) y cambia al caminar; teclado y joystick mueven al monito; caminar solo llega a una parada y abre la postal; las 3 misiones se completan y queda el sello guardado (y sigue tras recargar); la lista de lugares funciona; **sin WebGL** (se fuerza que `getContext` devuelva `null`) sale el plano con el mismo juego; con `reducedMotion: 'reduce'` nada se mueve solo; con la pestaña oculta el bucle se pausa; sin desborde horizontal; consola sin errores; sin internet sigue funcionando; capturas revisadas a ojo.

Revisión final por lentes: WebGL y rendimiento · reglas del repo (movimiento, sin librerías, reducir movimiento) · veracidad del contenido por grupo · derechos y procedencia · accesibilidad y móvil · lógica del juego y persistencia.
