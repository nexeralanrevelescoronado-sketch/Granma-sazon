# SPEC · El camino por México (mapa 3D jugable)

Pedido del dueño (dic 2026): *«que te puedas literalmente meter al mapa, como un juego, que te enseña gastronomía, turismo y español e inglés; creativo y en 3D»*, con las ciudades de «Recetas por región» **y más**, el recorrido de Granma, el personaje de la persona caminando, y recomendaciones de qué comer, qué palabras se usan en cada región y qué lugares naturales visitar. Quiere **cero reclamos y cero regalías**.

> **v2 (dic 2026, pedido del dueño):** además de las 20 paradas de la ruta, la persona puede **navegar a cualquier ciudad o pueblo y elegirlo según su interés y su zona** (incluidos Pueblos Mágicos como **Mazamitla**). Eso añade «destinos» (~45 más), un navegador «Elige tu destino», «Armar mi viaje» y un mundo el doble de grande. Está todo en el **§8**; donde el §8 choque con algo escrito antes, **manda el §8**. Las cifras de abajo ya están al día.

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
- Piso de rendimiento: ≤ 80 llamadas de dibujo por cuadro, ≤ 150 000 vértices, 60 fps objetivo en un iPhone reciente, DPR máximo 2 y tope de píxeles; en `data/` el camino pesa ≤ 320 KB sin comprimir entre mapa y contenido (≈ 65 paradas).
- Ritmo de dibujo y calidad (`js/camino/ritmo.js`, pruebas en `test/camino-ritmo.test.mjs`, QA 16): con actividad (dedo, teclas, monito o cámara en movimiento) se dibuja a ~60 cuadros por segundo aunque la pantalla sea de 120 (las de 60 a 90 van enteras; ninguna pasa de ~97); en reposo, a ~30 (con pantallas poco comunes, nunca menos de 24 ni más de ~47). El ritmo cuenta avisos del navegador en vez de comparar tiempos, así que en las pantallas comunes (60, 90, 120 y 144 Hz) un aviso que llega 1 o 2 ms antes o después no lo cambia. Los plazos de la calidad adaptable corren en tiempo real aunque solo se mida un cuadro de cada varios. Un toque despierta la escena al instante. La calidad adaptable baja un escalón con cuadros lentos sostenidos (> 24 ms durante 1,6 s; el arranque no cuenta), prueba a subir tras 12 s holgados y, si la prueba falla, descarta ese escalón (dos intentos como mucho: sin vaivén). Lo aprendido se recuerda mientras la app siga abierta, **solo en memoria** (no se guarda nada en el teléfono ni viaja a la cuenta).
- El mundo se arma una vez y se queda en memoria (`mundoEnMemoria` en `js/camino/mundo.js`): volver a entrar al camino lo reutiliza y solo pone al día cielo, luz y niebla. Se suelta a los 3 minutos de que nadie lo usa, para no ocupar memoria de más. Se mide en cada corrida: la QA de navegador (16d) exige que reutilizarlo cueste menos de la cuarta parte que armarlo, y la prueba de Node, menos de la décima parte (en una corrida del contenedor de pruebas: 194 ms armarlo contra menos de 1 ms reutilizarlo; en un teléfono modesto armarlo cuesta más).

Skills que se cargan al empezar (cada ayudante carga las suyas con la herramienta Skill; si una no existe, lo dice y sigue sin simular):
`animate` y `emil-design-eng` (todo lo visual, siempre); `apple-design` (gestos, resortes, cámara); `mobile-native` (joystick, pantalla completa, 100vh, notch); `break-ui` (probar la interfaz con datos extremos); `contenido-granma` (todo texto); `review-animations` (al revisar movimiento). Las de GSAP/three.js **no** (no hay librerías).

## 2. Convenciones del mundo 3D

- Unidades del mapa (de `data/mapa-mexico.json`): `ancho = 10000`, `alto = 6394`, **y hacia abajo**.
- Unidades del mundo: `ESCALA = 160 / 10000` (el país mide **160 de ancho × 102,4 de fondo**; 1 unidad ≈ 19 km). `x_mundo = x_mapa·ESCALA − 80`, `z_mundo = y_mapa·ESCALA − 51,2`, `y_mundo` es la altura (arriba = +y). **Norte = −z, sur = +z, este = +x.** Mano derecha, como WebGL.
- El monito mide **1,1** de alto. Una parada tiene **radio de llegada 1,0** (`RADIO_PARADA`); el emblema ocupa un círculo de radio ≤ **0,85** y altura ≤ **3,2**. La distancia mínima entre **cualquier par** de paradas o destinos es **2,6** unidades (≈ 49 km): nada puede invadir al vecino (lo comprueba `scripts/validar-destinos.mjs`).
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
[A4a Juego]        js/camino/juego.js · js/camino/preguntas.js · js/camino/destinos.js
                   test/camino-juego.test.mjs · test/camino-preguntas.test.mjs · test/camino-destinos.test.mjs
[D0  Catálogo]     scripts/datos/camino-destinos/destinos.json · scripts/validar-destinos.mjs  (los destinos y sus datos base; ver §8)
[D1..D9 Contenido de destinos]  scripts/datos/camino-destinos/<grupo>.json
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

**Luz más realista (dic 2026).** El dueño pidió subir el motor de gráficos «a todo lo que se pueda». El renderer sigue siendo propio, sin librerías y sin imágenes, y ahora:
- suma la luz en espacio lineal y la saca por una curva de tono con hombro suave (lo muy asoleado ya no se quema); las paletas de `fijarEscena` no cambiaron: `solLineal` las convierte para que de frente al sol y en sombra den el mismo color que antes;
- dibuja **sombras reales del sol** con un mapa de sombras alrededor de lo que mira la cámara (calidad 1: 1024 puntos y una muestra; calidad 2: 2048 y cuatro muestras; calidad 0 y WebGL1: sin ellas, quedan los discos de contacto). Se alargan solas al atardecer porque usan la dirección del sol de `ambienteDe(hora)`;
- agrega rebote cálido del piso asoleado, niebla que se tiñe hacia el sol, cielo por dirección real de la mirada (azul más profundo arriba, bruma en el horizonte, disco y halo del sol o de la luna, estrellas de noche), detalle de material sin texturas (manchas y grano por posición, solo en lo fijo del mundo), agua que refleja el cielo, piso mojado con lluvia y una viñeta leve;
- opciones nuevas, todas opcionales: `fijarEscena({ luz: { sombra, resplandor }, mojado, vineta, exposicion })` (`resplandor` gradúa el halo del sol en el cielo; la vista 360 lo baja porque trae el suyo), `dibujar({ sombras: { radio } })` y por objeto `sinSombra` y `detalle`; `estadisticas()` trae `sombras` (cuántas mallas entraron al mapa).
- Rendimiento: nada se reserva por cuadro; las variantes de shader se compilan una vez por calidad; la calidad adaptable de siempre decide (Manejar ahora también la tiene). Con «reducir movimiento» no cambia nada: es luz, no movimiento.

**Segunda tanda de realismo (dic 2026).** El dueño pidió otra vez subir el motor «a todo lo que se pueda»:
- **Nubes** hechas con ruido en el cielo (`fijarEscena({ nubes })`, de 0 a 1 según cuánto cielo tapan; de fábrica 0). El lado que da al sol se aclara, la panza es gris, tapan las estrellas y de tarde toman el color del sol. Están **quietas** (no hay nada que apagar con «reducir movimiento») y solo se pintan desde calidad 1. El Camino usa 0,3; la vista 360 no las pide porque trae sus propias nubes.
- **Brillo** por objeto (`brillo`, 0 a 1): pintura y vidrio que reflejan el sol y, de canto, el cielo. Lo usan las carrocerías de Manejar.
- **Programa «halo»**: resplandor de luces con cuadritos que miran a la cámara y se suman a lo dibujado (`mallaHalos([[x, y, z, radio, r, g, b], …])`, una llamada de dibujo para todas las luces de la malla). No entran al mapa de sombras y de lejos se apagan para que una fila de faroles no se junte en una mancha.
- **Mar y cielo de la tarde**: el agua refleja más el cielo de arriba que el del horizonte y aguanta un poco más la bruma, así el mar conserva su color al atardecer; el color del horizonte sube un poco más en el cielo (atardeceres más dorados).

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
Entrada: arrastrar con un dedo/ratón gira (yaw) e inclina (pitch limitado a 18°–72°), dos dedos/rueda hacen zoom (distancia 4–130), doble toque vuelve a «seguir». `modo 'mapa'` encuadra todo el país (también en pantalla vertical de 390 px). Teclas: Q/E giran, +/− zoom. Todo con `pointer events`, `touch-action:none` en el canvas, sin desplazar la página.

### 4.6 `escena3d.js` (A2) — pegamento: renderer + cámara + mundo + monito + bucle
```js
export async function montarEscena(contenedor, { mundo, monito, juego, opciones: { reducir, ligero } }) // → null si no hay WebGL (la vista usa plano.js)
// → { tipo:'3d', canvas, etiquetas /* contenedor DOM */, entrar(idParada), salir(), modoMapa(bool), pausar(bool), alCuadro(fn), destruir(),
//     resaltar(ids|null) /* filtro por interés: realza esos lugares y atenúa el resto */, enfocar(id) /* encuadra un lugar sin ir */ }
// plano.js ofrece la MISMA API (resaltar, enfocar, modoMapa…). Ambas dibujan la cinta de «navegar» (juego.ruta()) y la de «Mi viaje» (juego.viaje.activo()).
```
Cada cuadro: lee `juego.jugador`, mueve el monito con `monito.pose`, actualiza cámara, dibuja capas del mundo + emblemas + monito + sombras, y coloca las **etiquetas HTML** de las paradas con `transform: translate()` (botones accesibles con el nombre de la ciudad y su sello; tocar uno hace `juego.autocaminar(id)`). Ajusta calidad si los cuadros tardan > 24 ms de forma sostenida (baja DPR, luego apaga antialias). Si el contexto se pierde: espera a `alRecuperar`; si no vuelve en 3 s, avisa para pasar a `plano.js`.

### 4.7 `mundo.js` (A3)
```js
export const ESCALA = 160 / 10000, ANCHO = 160, FONDO = 102.4, RADIO_PARADA = 1.0;
export function crearMundo({ mapa, camino /* data/camino.json */, hora = 12 /* 0..24 */ }) → {
  ancho, fondo, escala,
  capas: [{ id, malla, programa:'solido'|'agua', y?:number }],     // mar, aguas bajas, estados (relieve), bordes, ruta, decoración
  paradas: [{ id, nivel:'ruta'|'destino', x, z, radio, emblema:{ estatica:malla, moviles:[{ malla, anima:(t)=>mat4 }], altura } }],   // TODAS: las 20 de la ruta + los destinos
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
- `tierra()` y `camino()` usan una máscara de tierra rasterizada de los anillos reales (relleno por barrido, celdas de 0,5 unidades); `camino()` debe encontrar ruta entre cualquier par de paradas o destinos **por tierra**; la península de Baja California y las islas no tocan tierra firme con el resto: allí `camino()` devuelve un tramo «cruce» marcado (`{ x, z, cruce:true }`: puente de cinta o ferry de juguete) que el juego camina en línea recta, y el mundo lo dibuja. Debe poder jugarse todo sin quedar atascado.
- Todas las paradas y destinos deben caer **en tierra y dentro de su estado** (se prueba con `estadoEn`; las islas incluidas en el mapa cuentan como tierra).

### 4.8 `emblemas.js` (A3)
Un constructor por emblema de `base.json`: `ballena, bufadora, saguaro, barranca, faro, pinos, cristo-noas, cerro-silla, cascada, catedral, minerva, mariposas, angel, prismas, volcanes, velero, tule, piramide, canon, laguna`.
```js
export const EMBLEMAS = { ballena: () => ({ estatica: malla, moviles: [{ malla, anima:(t)=>mat4 }], altura }), … }
```
Cada uno es un **diorama pequeño y reconocible** (≤ 400 triángulos), con paleta propia, base circular de radio ≤ 0,85. Ejemplos: `ballena` (cola de ballena saliendo de las olas), `bufadora` (chorro blanco que sube y baja entre rocas), `saguaro` (cactus alto con brazos), `barranca` (cañón escalonado con un trencito de juguete), `faro` (faro rojo y blanco), `pinos` (tres pinos sobre roca), `cristo-noas` (el Cristo blanco de brazos abiertos en lo alto de un cerro, con casitas al pie: Torreón; antes eran dunas), `cerro-silla` (el cerro con forma de silla de montar), `cascada` (caída en dos niveles con poza turquesa), `catedral` (cantera rosa con dos torres), `minerva` (la estatua de bronce sobre su pedestal en una glorieta con jardín y chorros de fuente: Guadalajara; antes eran arcos), `mariposas` (árbol con nube de mariposas naranjas que aletean), `angel` (columna con figura dorada), `prismas` (columnas hexagonales de basalto), `volcanes` (dos volcanes, uno con humo), `velero` (barquito en el muelle), `tule` (árbol enorme con copa redonda), `piramide` (pirámide escalonada de cuatro lados), `canon` (paredes altas y un río con una lanchita), `laguna` (aros turquesa concéntricos con una palma). Los `moviles` son ambientales: la escena solo los anima con movimiento permitido (con «reducir» se quedan en su pose base).

#### Familias de emblema para los destinos (§8)
Los destinos no llevan un diorama único cada uno: usan una **familia** con **variante** (0–3 cambia paleta y detalles). `emblemas.js` exporta además:
```js
export const FAMILIAS = ['pueblo','cabanas','playa','bahia','cenote','selva','colonial','isla','lago','pena','termal','sierra'];
export function emblemaDe(e /* 'ballena' | { familia:'cabanas', variante:2 } */) → { estatica, moviles, altura }   // sirve para los 20 de la ruta y para los destinos
```
`pueblo` (casitas de teja y torre de iglesia), `cabanas` (cabañas de madera entre pinos con humo de fogata: Mazamitla), `playa` (palmeras, olas y una lanchita), `bahia` (muelle y barquitos), `cenote` (pozo turquesa con raíces y escalera), `selva` (árbol grande, helechos y una cascadita), `colonial` (cúpula, arcos y casitas de colores), `isla` (islote con palmeras y casita), `lago` (lago con barquita y montañas), `pena` (monolito o cerro rocoso), `termal` (pozas con vapor), `sierra` (montañas con pinos y nieve). Mismas reglas: ≤ 400 triángulos, huella ≤ 0,85, altura ≤ 3,2, los móviles son ambientales.

### 4.9 `monito.js` (A3) — el personaje que camina
```js
export const ACCESORIOS = [{ id, sellos /* cuántos se piden */, es, en }, …]  // 5 FIJOS (los usa también juego.js): 'sombrero' (3 sellos), 'mochila' (7), 'baston' (11, bastón de caminante con listón), 'rebozo' (15), 'corona-flores' (20, corona de flores de cempasúchil)
export function crearMonito({ cuerpo, piel /* hex */, peinado, ropa }, { sellos = 0 } = {})
// → { altura: 1.1, partes:[{ id, malla, pivote:[x,y,z] }], pose(t, vel /* 0..1 */, { saludo, celebrar } = {}) → [{ id, modelo:mat4 }], sombra:{ radio } }
```
Un muñeco de **bloques redondeados** armado con código: cabeza, torso, brazos y piernas separados; el color de piel de `S.mipj.piel`, el peinado (trenzas, suelto, chongo, corto, chino) como geometría sencilla, y la ropa con una paleta que **se parezca** a la ropa elegida en «Mi personaje» (ver `traje()` en `js/mipersonaje.js` para los colores). Poses: reposo (respira), caminar (brazos y piernas alternan según `vel`), saludo y celebración (salto con brazos arriba). Los accesorios se suman según los sellos. Con «reducir movimiento», `pose` devuelve la pose de reposo y, al caminar, solo una oscilación mínima de piernas (la persona lo está moviendo ella misma).

### 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node)
```js
export const VEL = 8.0 /* u/s a pie */, VEL_PRISA = 14.0 /* autocaminar */, RADIO_PARADA = 1.0, RADIO_AVISO = 1.6;
export function crearJuego({ mundo, camino, S /* estado */, ganarXP, darInsignia, guardar = () => {}, ahora = () => Date.now() })
// `guardar` y `ganarXP`/`darInsignia` llegan por parámetro (la vista pasa los de js/state.js): así juego.js no importa state.js, no toca el DOM y se prueba en Node.
// → {
//   jugador: { x, z, rumbo, vel /* 0..1 */, moviendo, enAgua /* intentó entrar al mar */ },
//   paso(dt, entrada:{ x, z } /* −1..1, ya en ejes de MUNDO */)       // mueve con colisión: si el paso cae al mar, desliza por la orilla; marca enAgua
//   autocaminar(idDestino), cancelar(), caminando() → id|null          // sigue mundo.terreno.camino(...) a VEL_PRISA; cualquier entrada manual lo cancela
//   viajar(idDestino) → boolean                                         // «llegar en camión»: aparece en el destino al instante (el que llama pone el fundido)
//   ruta() → { id, puntos:[[x,z],…], km } | null                       // la ruta por tierra al destino activo, para dibujar la cinta de «navegar» y decir cuántos km faltan
//   cerca() → id|null  /* parada dentro de RADIO_PARADA */,  avisar() → id|null /* dentro de RADIO_AVISO */
//   siguiente() → id|null /* si hay «Mi viaje» activo, el primer destino del viaje sin sello; si no, la primera parada de la ruta sin sello */,
//   progreso() → { sellos, total /* = todas las paradas y destinos */, sellosRuta, totalRuta:20, sellosDestinos, estrellas, accesorios:[ids desbloqueados], nuevosAccesorios },
//   viaje: { armar({intereses,zona,max=5}) → [ids], activar(ids), activo() → [ids]|null, quitar() }   // «Armar mi viaje» (lógica en js/camino/destinos.js)
//   misionCompleta(idParada, mision /* 'comer'|'palabras'|'visitar' */, { aciertosALaPrimera, total }) → { sello:boolean, estrellas, xp }
//   sellos() → { [id]: { fecha, estrellas, misiones:{ comer, palabras, visitar } } },
//   guardarPos(), alEvento(fn)  // fn({ tipo:'llegar'|'agua'|'sello'|'accesorio'|'pasaporte', … })
// }
```
Persistencia en `S.camino = { v:1, sellos:{…}, pos:{ x, z, rumbo }|null, ligero:false, visto:false, intereses:[], viaje:null|{ ids:[], intereses:[], zona:null|id } }` (si no existe, `crearJuego` lo crea y llama a `guardar()` —el parámetro— al cambiar). Puntos: **+3 XP** por respuesta correcta a la primera, **+15 XP** por el primer sello de una parada, insignias `viajero` (5 sellos de cualquier lugar), `pasaporte` (las 20 de la ruta) y `explorador` (10 sellos de destinos) con `darInsignia`; los accesorios del monito se ganan por el total de sellos (3, 7, 11, 15, 20). **Nunca se resta nada.**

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
- **HUD**: sellos `N / total` (ruta y destinos), estrellas, nombre del lugar donde está, botón «Siguiente parada» (camina solo hasta la próxima sin sello), botón «Ver todo el mapa», botón «Destinos» (abre «Elige tu destino», §8.3), botón «Modo ligero», y salir.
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
- Desbloqueos del monito por sellos (de cualquier lugar): 3, 7, 11, 15 y 20 (accesorios definidos en `monito.js`).
- **Destinos** (§8): además de la ruta hay ~45 ciudades y pueblos opcionales; la persona elige adónde ir por **interés** y **zona**, y el juego la lleva (a pie con la cinta de «navegar», o en camión).
- Granma acompaña: aparece en la postal; si la parada tiene `granma`, enlaza con la lección de la Historia 4.
- Todo funciona sin internet (los datos van en el núcleo de la app).
- Hora del día real del teléfono → luz del mundo (amanecer, día, tarde, noche). Solo se calcula al abrir.

### Forma de `data/camino.json` (la arma `armarCamino` de `scripts/validar-camino.mjs`; hasta que exista, las pruebas la arman con esa función)
`{ fmt:2, ruta:[20 ids], intereses:[{id,es,en,emoji}], zonas:[{id,es,en}], paradas:[{ id, nivel:'ruta'|'destino', estado, region, ciudad, lugar:{es,en}, tipo, zona, intereses:[ids], lon, lat, emblema /* 'ballena' | {familia,variante} */, granma:[ids de Historia 4], intro, dato?, comer[3], palabras[3], visitar[3] }], avisos }`. Los módulos 3D solo necesitan de cada parada `id, estado, lon, lat, emblema, ciudad, lugar` y la lista `ruta`; el juego y la interfaz usan además el contenido.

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
- `visitar`: 3 **lugares naturales reales** en el estado o muy cerca (cascadas, barrancas, playas, lagunas, bosques, volcanes, reservas), con su nombre oficial. Nada de zonas arqueológicas ni de ciudades (esos son «cultura», no «naturaleza»). `tipo` ∈ barranca, cascada, playa, bosque, desierto, laguna, volcan, cueva, isla, rio, canon, reserva, mirador, formacion, manantial, duna, arrecife, selva, sierra, cenote, termales, presa, lago, cerro, bahia, humedal.
- **Todo dato se verifica** con fuentes serias consultables desde aquí (p. ej. en.wikipedia.org, que sí responde; la web en español puede estar bloqueada). **El texto se escribe propio**, nunca copiado. Lo que no se pueda comprobar no se pone: es mejor un dato menos que uno dudoso. Los lugares y platillos no llevan atribuciones de «el mejor del mundo» ni cifras que no se verificaron.
- Reglas de la skill `contenido-granma`: humor sano, sin culpa, sin groserías, sin alcohol, sin marcas, sin «nada que suene feo» (veneno, muerte, guerra, diablo…; el validador las busca). Esquema estricto: **ningún campo extra**.

Reparto: **C1 norte** (baja-california-sur, baja-california, sonora, chihuahua, sinaloa) → `norte.json`; **C2 centro-norte** (durango, torreon, monterrey, san-luis-potosi, zacatecas) → `centro-norte.json`; **C3 centro-occidente y centro** (guadalajara, michoacan, cdmx, hidalgo, puebla) → `centro.json`; **C4 sur y sureste** (veracruz, oaxaca, chiapas, yucatan, quintana-roo) → `sur.json`.

Los **destinos** (§8) llevan el mismo esquema de contenido, en `scripts/datos/camino-destinos/<grupo>.json`, y se validan con `node scripts/validar-camino.mjs --base scripts/datos/camino-destinos/destinos.json <archivo>`.

## 7. Pruebas y QA (criterios de aceptación)

Node (`node --test`): matemáticas; triangulación (áreas exactas sobre los 32 estados reales); mallas (índices, normales, sin NaN); mundo (los 32 estados dan malla; cada parada en tierra y en su estado; `camino()` conecta paradas consecutivas por tierra; `tierra()` falso en el Golfo de México, el Pacífico y el Mar Caribe); monito (poses finitas, accesorios por sellos); juego (colisión y deslizamiento en la orilla, caminar solo llega a la meta, `cerca/avisar`, sellos, XP, insignias, persistencia); preguntas (un solo acierto, sin repetidos, determinista, todos los distractores sanos); contenido (validador, 20 paradas y todos los destinos, sin palabras prohibidas, todos los `receta` existen, todas las coordenadas dentro de su estado y a ≥ 2,6 unidades unas de otras); destinos (filtrar por interés y zona, ordenar por cercanía, «Armar mi viaje» determinista y sin repetir, distancia en km).

Navegador (`scripts/qa-camino.mjs`, Playwright, 390 y 1280 px): con WebGL real el canvas **pinta** (píxeles no uniformes) y cambia al caminar; teclado y joystick mueven al monito; caminar solo llega a una parada y abre la postal; las 3 misiones se completan y queda el sello guardado (y sigue tras recargar); «Elige tu destino» filtra por interés y zona, «Ir caminando» y «Llegar en camión» llevan al destino (también Mazamitla), «Armar mi viaje» propone destinos y los marca; **sin WebGL** (se fuerza que `getContext` devuelva `null`) sale el plano con el mismo juego; con `reducedMotion: 'reduce'` nada se mueve solo; con la pestaña oculta el bucle se pausa; sin desborde horizontal; consola sin errores; sin internet sigue funcionando; capturas revisadas a ojo.

Revisión final por lentes: WebGL y rendimiento · reglas del repo (movimiento, sin librerías, reducir movimiento) · veracidad del contenido por grupo · derechos y procedencia · accesibilidad y móvil · lógica del juego y persistencia.


## 8. Destinos por interés: navegar a cualquier ciudad o pueblo (pedido del dueño, dic 2026)

> «Que se pueda como navegar a cada ciudad y que la persona elija cada ciudad según su interés de viajar a esa zona, pueblo, etc., como también Mazamitla.»

### 8.1 Qué se agrega
- La **ruta** sigue siendo de 20 paradas (con su diorama propio y la cinta dorada). Se suman **~45 destinos**: ciudades, Pueblos Mágicos, puertos, islas y rincones, **opcionales**, con **la misma mecánica** (3 misiones y sello) y el mismo esquema de contenido (intro, dato, comer ×3, palabras ×3, visitar ×3). **Mazamitla (Jalisco) es el primero que se agrega** (cabañas entre pinos, bosque y aire fresco; Pueblo Mágico).
- Cada lugar —de la ruta o destino— tiene una **zona** y de 1 a 3 **intereses**. Con eso la persona **navega**: elige qué le llama y el juego la lleva.
- No es un cambio de pantalla aparte: es el mismo mundo 3D (y el mismo respaldo plano) con más lugares, un navegador y un planeador de viaje.

### 8.2 Taxonomías (fijas; las usan los datos, la lógica y la interfaz)
**Intereses** (`id` → es / en · emoji): `naturaleza` Naturaleza / Nature 🌲 · `playa` Playa y mar / Beach and sea 🌊 · `pueblos` Pueblos con encanto / Charming towns 🏘 · `cultura` Historia y cultura / History and culture 🏛 · `comida` Comida / Food 🍲 · `aventura` Aventura / Adventure 🧗 · `descanso` Descanso / Rest and calm 🧘.
**Zonas** (`id` → es / en): `noroeste` Noroeste / Northwest (Baja California, Baja California Sur, Sonora, Sinaloa) · `norte` Norte / North (Chihuahua, Durango, Coahuila, Zacatecas) · `noreste` Noreste / Northeast (Nuevo León, Tamaulipas) · `occidente` Occidente / West (Jalisco, Nayarit, Colima, Michoacán, Aguascalientes) · `centro` Centro / Central (CDMX, Estado de México, Morelos, Puebla, Tlaxcala, Hidalgo, Querétaro, Guanajuato, San Luis Potosí) · `golfo` Golfo / Gulf (Veracruz, Tabasco) · `pacifico-sur` Pacífico sur / South Pacific (Guerrero, Oaxaca, Chiapas) · `peninsula` Península / Peninsula (Yucatán, Campeche, Quintana Roo).
**Tipo de lugar** (`tipo`): `ciudad`, `pueblo-magico`, `puerto`, `isla`, `rincon`.
El módulo `js/camino/destinos.js` (A4a) exporta `INTERESES`, `ZONAS` (con textos bilingües y emoji) y las funciones de §8.4; la interfaz y el validador los importan de ahí (no se duplican).

### 8.3 Navegador «Elige tu destino» (interfaz, A4b)
- Botón «Destinos» en el HUD abre una hoja (en teléfono, hoja inferior a pantalla casi completa; en pantalla ancha, panel lateral). Arriba: **barra de búsqueda por nombre** (sin acentos, sin importar mayúsculas), **chips de interés** (varios a la vez) y **chips de zona** (uno o «Todo México»). Debajo, **tarjetas** ordenadas por coincidencia de intereses y luego por cercanía al monito: nombre, estado, 2–3 chips de interés, km desde donde estás, sello si ya lo tiene (⭐ estrellas) y una línea de por qué (la `intro` abreviada).
- Cada tarjeta ofrece dos acciones: **«Ir caminando»** (autocaminar; en el piso aparece la **cinta de navegar** del monito al destino y arriba «faltan ~N km»; la cámara sigue) y **«Llegar en camión»** (viaje rápido: fundido de opacidad ≤ 250 ms y el monito aparece allí; con «reducir movimiento», sin fundido). Un toque largo o el botón «Ver en el mapa» encuadra el lugar sin ir.
- En el mundo, los lugares que coinciden con el filtro **se resaltan** (su etiqueta crece un poco y se tiñe; en 3D, un halo suave sobre el emblema; con «reducir movimiento» el resalte es estático) y los demás se atenúan. Sin filtro, todos normales. En modo mapa solo se muestran etiquetas de los destinos que importan (los resaltados, los de la ruta, el más cercano), para no amontonar.
- **«Armar mi viaje»**: asistente de 2 pasos (intereses → zona opcional) que propone **3–5 destinos** (nunca repetidos, que no tengan sello primero, ordenados en una ruta razonable por cercanía, empezando por el más cercano al monito) con vista previa en el mapa, botón «Aceptar» y «Cambiar uno» por destino. Al aceptar se dibuja la **cinta «Mi viaje»** en el piso (de otro color que la dorada), el botón «Siguiente parada» sigue **Mi viaje**, y se guarda en `S.camino.viaje`. Se puede quitar sin culpa.
- Accesible: es una lista real de botones, con `aria-pressed` en los chips, resultados anunciados («12 lugares encontrados»), foco devuelto al cerrar, todos los controles ≥ 44 px, y funciona igual con el mapa plano.
- Textos de todo lo anterior bilingües con `u(es,en)`.

### 8.4 Lógica pura: `js/camino/destinos.js` (A4a, sin DOM, probada en Node)
```js
export const INTERESES = [{ id, es, en, emoji }, …], ZONAS = [{ id, es, en }, …];
export function distanciaKm(a, b)                                  // gran círculo con lon/lat (haversine), en km
export function filtrar(paradas, { texto, intereses:[], zona }) → [parada]   // texto sin acentos/mayúsculas sobre ciudad, estado y nombre; intereses = «al menos uno»; zona exacta
export function ordenar(paradas, { intereses:[], desde:{lon,lat} }) → [{ parada, coincidencias, km }]   // más coincidencias primero, luego más cerca
export function armarViaje(paradas, { intereses:[], zona, desde:{lon,lat}, sellos:{}, max=5, semilla }) → [ids]  // distintos, con sello al final, ruta por vecino más cercano
export function normalizarTexto(s)
```
Deterministas con `semilla` (sin Math.random en la lógica). Ningún interés elegido = todos.

### 8.5 Datos de los destinos
- `scripts/datos/camino-destinos/destinos.json` (lo escribe D0): `{ fmt:1, nota, intereses, zonas, principales:{ <idRuta>:{ zona, intereses:[…] } }, paradas:[ { id, estado, region:null, ciudad, lugar:{es,en}, tipo, zona, intereses:[…], lon, lat, emblema:{ familia, variante }, granma:[] }, … ] }`. La clave `paradas` (igual que `base.json`) permite al validador de contenido usar este archivo como base con `--base`. `principales` da zona e intereses a las 20 de la ruta.
- Reglas del catálogo (las vigila `scripts/validar-destinos.mjs`): ids únicos y distintos de la ruta; `estado` existe en `data/mapa-mexico.json`; el punto proyectado (con `crearProyector`) cae **dentro de su estado** y en tierra; **≥ 2,6 unidades de mundo (≥ 162,5 unidades de mapa) de cualquier otra parada o destino**; `zona` coherente con el estado (tabla §8.2); 1–3 intereses válidos; `familia` ∈ FAMILIAS y `variante` 0–3; ningún nombre propio de marca ni de alcohol (Tequila, Parras con sus vinos…: no); cada interés y cada zona con al menos 3 lugares entre ruta y destinos; **`mazamitla` presente**; entre 40 y 48 destinos.
- `scripts/datos/camino-destinos/<grupo>.json`: contenido, mismo esquema de §6, se une por id. `armarCamino` (en `scripts/validar-camino.mjs`) une ruta + destinos y produce `data/camino.json` (`fmt:2`).
- Para agregar un destino después: una entrada en `destinos.json` + su contenido + (si hace falta) nada de código: la familia de emblema ya existe.

### 8.6 Efectos en los demás módulos
- `mundo.js`: construye **todas** las paradas (ruta + destinos) con `emblemaDe`; la cinta dorada solo recorre la ruta; `terreno.camino()` sirve para cualquier par; expone `cintaNavegar(puntos)` para dibujar la cinta de «navegar» y de «Mi viaje» (mallas pequeñas que la escena reemplaza al cambiar el destino, sin reservar por cuadro).
- `escena3d.js`/`plano.js`: etiquetas con resalte por filtro y por nivel; en modo mapa, mostrar solo las importantes (regla arriba); zoom: la cámara admite 4–130.
- `juego.js`: totales dinámicos, `viajar`, `ruta()`, `viaje`, insignias `explorador`; `S.camino` ampliado (§4.10).
- `ui.js`: HUD con «Destinos»; el resto de la postal igual; la postal de un destino muestra sus chips de interés.
- Pruebas: las paradas son datos; nada del código asume 20.

## 9. Mejoras del mapa (pedido del dueño, dic 2026)

- **Pines agrupados en «Todo el mapa»** (`escena3d.js`): cuando un lugar no cabe sin encimarse, se suma al pin que le ganó el espacio y ese pin muestra un globito «+N» (botón de 26 px con área táctil de 44, `aria-label` «Acercar el mapa: X y N lugares más aquí (…)»). Tocarlo llama `camara.acercarMapa(x, z, factor)` (solo en modo mapa; factor entre 0,4 y 1,3) hacia el centro del grupo, y los lugares se separan. No se agrupan la parada actual, la elegida ni la cercana, ni con el mapa ya muy acercado (`FACTOR_GRUPO`). El respaldo sin 3D (`plano.js`) no agrupa.
- **Hoja que se desliza** (`ui.js`, solo la hoja de abajo; la lateral no): se arrastra desde el agarre o el encabezado (que no se selecciona al arrastrar); sigue al dedo, hacia arriba resiste (máx. 16 px); al soltar se cierra si bajó más de `min(120 px, 25 % del alto)` o con un movimiento rápido, si no vuelve en 200 ms. Solo `transform`/`opacity`.
- **«Atrás» cierra la hoja** (Android y navegador): abrir una hoja agrega un paso al historial con la misma dirección; «atrás» la cierra sin salir del mapa, y cerrarla con ✕, Esc o deslizando quita ese paso (no quedan pasos de más).
- **Lugares con entrada**: `"entrada": true` en un lugar de `visitar` pinta el chip «🎟️ Con entrada (se paga)». El validador exige que el texto lo diga («se visita con entrada» / «you pay to enter») y que todo texto que lo diga lleve el chip.
- QA: sección 17 de `scripts/qa-camino.mjs` (globitos sin pines encimados, tocar acerca, deslizar con toques reales, atrás/✕/Esc sin pasos de más, chip de Tolantongo, atrás a 1280 px).

## 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026)

**Qué es.** En la postal de cada lugar, con el mapa 3D, el botón «👀 Mirar alrededor (360°)» abre una vista a la altura de los ojos
(1,6 m) que se gira con el dedo, el ratón, las flechas o moviendo el teléfono (giroscopio, solo si la persona lo pide; iOS pide permiso).
Es **ilustración dibujada con código** (no foto, no video, no «en vivo»); lo dice el panel: «Imagen ilustrativa. Dibujada con código…». El rótulo «Imagen ilustrativa» **nunca se oculta**: aunque el texto esté plegado, queda a la vista.
Sin WebGL (mapa plano) no hay vista 360; «Cerca de aquí» sí.

**Qué se ve** (`js/camino/mirador.js`, puro y probado en Node; lo dibuja `js/camino/mirador-vista.js` con su propio lienzo y el mapa en pausa):
- Suelo del color del estado y vegetación de su bioma (`infoEstado`: altiplano, costa, desierto, selva, sierra); montañas en el horizonte (`montana()` de `mallas.js`: laderas cóncavas, contorno irregular, cumbre descentrada y nieve en la sierra alta; nunca conos ni pirámides; menos en la cascada, la Minerva y el Ángel: ahí el monumento se recorta contra el cielo y el sol; se apaga con `sinCerros` del monumento).
- El **mar del lado donde de verdad está la costa**: se lee de la máscara real del mapa (`terreno.tierra`) en 32 rumbos hasta 24 km.
- Lo principal al frente: un **monumento a escala de persona** (`js/camino/monumentos.js`: la Minerva en Guadalajara, el Ángel de la
  Independencia en la Ciudad de México y el Cristo de las Noas en Torreón, ≤ 3 000 triángulos cada uno, **de frente a quien los ve**:
  su +z apunta a quien mira). La Minerva lleva su fuente con formas propias, tomando como referencia una foto que no se usa ni se sube:
  alberca grande con el agua casi a ras del suelo, fuente de campana adelante (chorros finos que se juntan arriba), 7 chorros en arco,
  muro curvo detrás con su inscripción y caídas de agua, sin árboles delante. Se mira desde 5 m (`ojo`) para que se vea la alberca, y el
  **sol va detrás** (`sol`: 8° a un lado, 22° de alto): el agua brilla a contraluz, el agua en movimiento se aclara con `tinte` y un resplandor
  HTML decorativo (`.cm-mira-sol`, sin animación) marca el sol. El **Cristo de las Noas** se dibujó con las medidas de una foto de referencia (que no se usa ni se sube):
  figura blanca de ~21,8 m con brazos abiertos de ~17 m casi horizontales, túnica larga que se ensancha hacia la base con pliegues, cabeza con cabello
  largo y barba, reja negra al pie y muro bajo de piedra en una explanada de concreto; se ve **de cerca** (`encuadre` 1,3 veces su alto) y, como el
  sol va detrás, la figura lleva `tinte` > 1 para verse blanca y no gris. Quien mira no puede rodear la estatua, así que no tiene espalda detallada. El Ángel de la Independencia (`sol`: 12° a la derecha, 26° de alto) y el Cristo de las Noas (−14°, 24°) también tienen su sol detrás y su resplandor; una parada sin monumento conserva la luz de día. O el emblema del lugar como maqueta grande. Cancún abre en su playa mirando al mar real.
- **Ciudades cercanas en su rumbo real** con sus km en línea recta (gran círculo con las coordenadas verificadas; `js/camino/distancias.js`)
  y los cuatro puntos cardinales. Los letreros son texto HTML encima del lienzo.
- Vistas extra con coordenada verificada y fuente (`puntos` en `scripts/datos/camino-mirador.json`): hoy la **Barranca de Huentitán**
  (escena «barranca», el cañón de ilustración visto desde la orilla con barandal) y la **Cascada de Huaxtla** en Zapopan (escena «cascada»:
  pared de roca con la caída de agua y su poza; coordenada 20,936477 / −103,396177 en el Camino a Huaxtla, dada por el dueño, con enlace a
  Google Maps como fuente) y **Playa Delfines** en Cancún (escena «playa»: km 17.5 del Boulevard Kukulcán; coordenada 21,060822 / −86,779555
  **confirmada con Google Places** por su dirección exacta, porque la que pasó el dueño en una captura («aproximada») caía unos 3,5 km al norte).
  La escena «mirador» ya existe para cuando haya más puntos verificados.

**Contenido.** `scripts/datos/camino-mirador.json` trae para cada parada `que` (qué se ve y un dato, ≤ 220 caracteres, español e
inglés) y sus `puntos`. Lo valida `validarMirador` (`scripts/validar-camino.mjs`) dentro de `armarCamino`: toda parada lleva `que`,
cada punto trae escena conocida, coordenada dentro de México y `fuente` https (la fuente no se copia a `data/camino.json`).
Lo que no se pudo verificar **no se agrega**: del Cristo de las Noas solo va el año de su inauguración (1983, en que coinciden las fuentes); el inicio de la obra (1966, 1973 o 1983 según la fuente) y los nombres de quienes la impulsaron no se ponen hasta comprobarlos. Una coordenada
«aproximada» (por ejemplo la de una respuesta de IA) se contrasta con una fuente real antes de usarse.

**Km.** «Cerca de aquí» en la postal (3 lugares: «a ~210 km al suroeste») y los letreros de la vista 360 dicen km **en línea recta**,
no por carretera; la lista de destinos lo aclara junto al conteo. Los lugares para visitar dentro de cada parada todavía no traen
coordenadas verificadas: sus km quedan pendientes. Cada parada lista 3 lugares para visitar; **Guadalajara lista 4** (el dueño pidió sumar la
Cascada de Huaxtla, con su chip «Con entrada (se paga)» y sin precio, porque cambia con el tiempo).

**Movimiento y accesibilidad.** Solo se mueve solo el ambiente (agua, nubes, chorros, la caída de agua), como en el mapa. Con «reducir
movimiento» nada se mueve solo y el lienzo solo se redibuja al girar; con la pestaña oculta no se dibuja. La vista entra con un fundido de
200 ms. Es un diálogo con foco atrapado; «atrás», ✕ y Esc la cierran primero y dejan la postal, sin pasos de más en el historial.
Botones de ≥ 44 px, «Ocultar texto» para ver la escena completa y «Escuchar» lee «Lo que ves» en el idioma que se aprende. **En celular (< 760 px) el panel abre con el texto plegado** (la escena se ve completa; «Ver texto» lo abre); en pantalla ancha abre con el texto a la vista.

**Pruebas.** `test/camino-mirador.test.mjs` (rumbos, cercanos, monumentos, mar, escena de las 71 paradas, visor, textos y validador) y la
sección 18 de `scripts/qa-camino.mjs` (navegador real a 390 y 1280 px: Minerva, Ángel, Cristo, Cancún, Playa Delfines, Huentitán, Huaxtla y Tolantongo,
flechas, deslizar con el dedo, atrás/✕/Esc, reducir movimiento y mapa plano).

## 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026)

El dueño quiere «casi todos los pueblos y playas» para que el Camino se sienta como un mundo abierto, sano y para pasear. Las paradas completas
(sello, misiones, 3 comidas, 3 palabras, 3 lugares) no caben a menos de 49 km unas de otras; por eso los pueblos van en una **capa aparte**,
más ligera, que no toca sellos, misiones ni los validadores de destinos.

- **Datos:** `scripts/datos/camino-pueblos.json` (`{id, nombre, estado, tipo: 'pueblo' | 'playa', lat, lon, fuente}`), cada coordenada sacada de
  Google Places y con su enlace de Google Maps en `fuente`. Lo revisa `scripts/validar-pueblos.mjs` (dentro de su estado, sin palabras que no van
  en la app, a ≥ 24 km de cualquier parada y a ≥ 6 km de otro pueblo; máximo 600). `armarCamino` lo agrega a `data/camino.json` como `pueblos`
  (sin `fuente`).
- **Mundo (`mundo.js`):** cada pueblo es un pin pequeño dibujado con código (casita blanca de techo de teja o palmera con arena) y todos van en
  **una sola malla**, así que 600 pueblos cuestan lo mismo de dibujar que uno. Si la coordenada cae en el mar simplificado del mapa, el pin se
  acerca a la tierra más cercana de su estado. Los árboles decorativos se apartan de los pines.
- **Nombres (`escena3d.js`):** solo de cerca y fuera de «Todo el mapa». Hay 8 etiquetas que se reutilizan para los pueblos más cercanos a lo que
  mira la cámara. Una etiqueta nunca se encima con las barras fijas de arriba y abajo, con los rótulos de las paradas ni con otra etiqueta de
  pueblo; si no cabe, se esconde (así un toque nunca cae en otro botón).
- **Al tocarlo:** un aviso («🌴 Sayulita, Nayarit: una playa para conocer. Pronto Granma te contará de este lugar.», en los dos idiomas). Todavía no
  tiene sello ni misiones; su comida, palabra, lugar y vista 360 llegan en la fase 3, por región.
- **Primera tanda:** 19 pueblos y playas de Nayarit, Sinaloa, Jalisco, Michoacán y Colima.

**Pruebas.** `test/camino-pueblos.test.mjs` (validador, fuentes, colocación sobre tierra, una sola malla, mundo sin pueblos) y
`scripts/qa-camino-pueblos.mjs` (`npm run qa:camino-pueblos`, navegador real a 390 y 1280 px: etiquetas visibles, máximo 8, cada una se puede
tocar, el aviso dice el pueblo y su estado, no saca del Camino, sin desborde ni errores).


## 12. Peso e inercia al caminar y cámara que se anticipa (dic 2026)

**Qué es.** El personaje deja de arrancar a 8 u/s de golpe y de parar en seco, y la cámara se adelanta a donde va. El detalle, las constantes y
las cifras medidas están en `docs/CAMBIOS-AL-SPEC.md` («Camino: fase 2…»).

**Reglas que no se mueven:**
- Todo es **manipulación directa**: la persona manda, el peso solo suaviza (resorte crítico, sin rebote, ≤ 0,22 s de respuesta). Nada se mueve solo.
- Con «reducir movimiento» (`prefers-reduced-motion: reduce`) el personaje responde de inmediato y la cámara no se adelanta, como siempre.
- `peso.js` y `juego.js` no usan DOM ni librerías; `juego.fijarPeso(true)` es opcional y apagado de fábrica (las pruebas que miden el tiempo exacto a `VEL_PRISA` siguen valiendo).
- Al llegar a un lugar la posición se **guarda en el momento** (`llegarAMeta`), además del guardado periódico.
- La cámara se adelanta por la **velocidad real** del personaje, no por la tecla apretada: contra una orilla, o parado, no se adelanta.

## 13. Polvo en los pasos y hojas con el viento (dic 2026)

**Qué es.** Partículas propias en WebGL: polvo pequeño que se levanta al caminar y unas pocas hojas secas que el viento lleva cerca de los
árboles con copa. El detalle, el presupuesto y lo medido están en `docs/CAMBIOS-AL-SPEC.md` («Camino: fase 3…»).

**Reglas que no se mueven:**
- El polvo es **retroalimentación**: nace de la velocidad real del monito sobre tierra, vive menos de un segundo y se desvanece sin saltos. Las hojas son
  **ambiente**: muy pocas, lentas, con el viento de las nubes, solo en calidad alta y nunca encima del monito.
- Con «reducir movimiento» **no hay partículas**. Con la pestaña oculta no se dibuja nada. Sin WebGL, el mapa plano no las tiene.
- Presupuesto por calidad: 0, nada; 1, solo polvo; 2, polvo y hojas (`PRESUPUESTO` en `particulas.js`). Con el modo de ahorro, sin hojas.
- `particulas.js` no usa DOM, reloj ni azar del navegador (azar repetible con semilla); el renderer reescribe una malla fija (sin buffers nuevos por cuadro).


## 14. ¿Quién viaja?, trotar, carro y moto (pedido del dueño, dic 2026)

**Qué pidió.** «Ese mismo personaje [la excursionista de la Barranca] dentro del Camino por México, que se pueda bajar y subir al carro y a la moto,
caminar y correr por todo México conociendo lugares.» Decisiones del dueño: **elegir quién viaja, empieza la excursionista** (quien quiera vuelve
a su monito con los accesorios que ganó; nadie pierde nada) y **todo** (trotar, carro y moto con subir y bajar, «Traer mi carro»).

**Qué se puede y qué no (dicho antes de empezar).** Es la misma excursionista dibujada con código de la Barranca, a escala del Camino: no es una
foto ni un modelo de Blender. El carro y la moto son los de Manejar (`js/manejo/vehiculos.js`). Solo andan por tierra; cruzar el mar sigue siendo
como a pie (el cruce marcado del trayecto) o «Llegar en camión».

### 14.1 Módulos y contratos

**`js/camino/viajera.js` (nuevo, sin DOM, probado en Node).** Adapta la excursionista (`js/barranca/personaje.js`) a la interfaz del monito:
- `crearViajera({ reducir })` → `{ altura: ALTURA (1.1), partes:[{id, malla, pivote}], pose(t, vel, { saludo, celebrar, modo, trota, sube, giro }), sombra:{radio}, fijarReducir(b), accesorios: [] }`.
  `pose()` devuelve SIEMPRE el mismo arreglo de `{ id, modelo: Float32Array(16) }` (sin reservar memoria), igual que `crearMonito`.
- Escala `K = ALTURA / ESTATURA` (1,1 / 1,72 ≈ 0,64), aplicada en la matriz (las mallas no se copian). Mira a −z y apoya las suelas en y = 0, como el monito.
- Estados que mapea a `pose(estado, fase, grados, quieto)` de la Barranca: parada → `quieto`; `vel` > 0,02 → `caminando`; con `trota` → `trotando`.
  `celebrar` → `trotando` en su lugar (brinquitos de gusto, sin avanzar). Las poses nuevas van en `viajera.js`, no en la Barranca:
  `sentadaCarro` (muslos al frente ~1,45 rad, espinillas −1,45, manos al volante) y `enMoto` (muslos ~1,0, espinillas −1,25, brazos al manubrio, inclinada −0,25).
- `subir`/`bajar` es un gesto de **≤ 0,6 s** (`sube` 0→1): da el paso hacia la puerta (o pasa la pierna sobre la moto) y se acomoda. La fase la
  lleva quien llama; `viajera.js` solo pinta la pose para cada valor de `sube`.
- Con `reducir` nada se balancea ni respira (`quieto = true`) y el gesto salta a su final.

**`js/camino/vehiculo-camino.js` (nuevo, sin DOM, probado en Node).** El carro y la moto en el Camino:
- `crearVehiculoCamino(tipo: 'carro'|'moto', { color })` → `{ tipo, partes:[{id, malla, pivote}], pose(estado) → [{id, modelo}], asiento:{x,y,z}, puerta:{x,z}, largo, ancho }`.
  Usa `mallaVehiculo` (carro = `'sedan'`, o el carro de tierra que la persona eligió en Manejar si `S.manejo` lo tiene; moto = `'moto'`), con la misma
  escala K que la viajera (1 m = 0,64 u): el carro mide ~2,9 u y la moto ~1,3 u. El `piloto` propio de la moto **no se dibuja**: va la viajera (o el monito).
- `estado = { x, y, z, rumbo, inclina, cabeceo, giroRuedas, volante }`: las ruedas giran con la distancia recorrida (`giroRuedas += avance / radio`),
  las delanteras se orientan con `volante`, la moto se **inclina en las curvas** (`inclina`, máximo 0,35 rad) y el carro cabecea un poco al acelerar o
  frenar (`cabeceo`, máximo 0,03 rad). Con «reducir movimiento» `inclina = cabeceo = 0`.

**`js/camino/juego.js` (se amplía; las pruebas viejas siguen valiendo).**
- `MODOS = { pie: { vel: VEL }, trote: { vel: VEL_TROTE = 12 }, carro: { vel: VEL_CARRO = 22 }, moto: { vel: VEL_MOTO = 20 } }`. «Caminar solo» a pie sigue
  a `VEL_PRISA`; en vehículo, a la velocidad del vehículo (con el mismo frenado al llegar).
- `jugador` gana `modo` ('pie'|'carro'|'moto'), `trota` (bool) y `giro` (rad/s del rumbo, para la inclinación). Lo demás del jugador no cambia.
- Choque con el mar igual que a pie (se desliza por la orilla). En vehículo el rumbo no salta: gira con un tope (`GIRO_CARRO = 3,2`, `GIRO_MOTO = 4,2` rad/s)
  y la velocidad sube y baja con resorte crítico (≈ 0,45 s el carro, 0,35 s la moto) si `fijarPeso(true)`; sin peso, al instante (pruebas exactas).
- API nueva: `vehiculos()` → `{ en, carro:{x,z,rumbo}, moto:{x,z,rumbo} }`; `puedeSubir(tipo)` (a ≤ `RADIO_SUBIR = 2,2` u del vehículo estacionado);
  `subir(tipo)` y `bajar()` → `true|false`; `traer(tipo)` (lo estaciona a un lado del jugador, sobre tierra; devuelve `false` si no hay lugar);
  `trotar(b)`. Eventos: `{tipo:'subir', vehiculo}`, `{tipo:'bajar', vehiculo}`, `{tipo:'traer', vehiculo}`.
- Al **llegar** a una parada en vehículo (a mano o solo), la persona **se baja sola** y el vehículo queda estacionado junto a ella; la postal se abre
  igual que a pie. «Llegar en camión» (`viajar`) baja a la persona y deja el vehículo donde estaba (para eso está «Traer mi carro»).
- **Guardado, solo en el teléfono:** `S.camino.viajero` ('excursionista' | 'monito', de fábrica 'excursionista') y `S.camino.vehiculos =
  { en, carro, moto }` (posiciones redondeadas, solo si caen en tierra; si no, null y al usarlos se estacionan junto a la persona).
  `js/cuenta.js` los quita antes de subir a la cuenta (como `intereses` y `viaje`): **no viaja ningún dato nuevo al servidor** y el aviso de privacidad no cambia.

**`js/camino/escena3d.js` (se amplía).**
- Acepta `viajero` además de `monito` (mismo contrato) y `vehiculos: { carro, moto }` (de `vehiculo-camino.js`). Dibuja los dos vehículos: el estacionado
  en su lugar con su sombra de contacto, y el que se maneja en la posición del jugador. El personaje va sentado encima (moto) o adentro (carro: se
  desvanece al cerrar la puerta y reaparece al bajar; solo `opacity`).
- La escala de pantalla `kM` (que agranda al monito de lejos) se aplica igual a personaje y vehículo, para que siempre coincidan.
- **Cámara:** en vehículo se aleja con la velocidad (`distancia × (1 + 0,4 · vel/velMax)`, suavizada); con «reducir movimiento», distancia fija por modo, sin animar.
- El polvo de las llantas reusa `particulas.js` (más polvo con más velocidad, mismo presupuesto por calidad); en el agua, nada.
- `cambiarViajero(v)` y `cambiarVehiculos(v)` como `cambiarMonito`.

**`js/camino/plano.js`.** En el mapa plano, mientras se maneja, la marca del jugador es 🚗 o 🏍️ (con su texto para lector de pantalla).

**`js/camino/ui.js` y `js/vistas/camino.js`.**
- Un botón de vehículo junto al joystick con estados: **«Subir al carro»/«Subir a la moto»** (cerca), **«Traer mi carro»/«Traer mi moto»** (lejos),
  **«Bajar»** (manejando). Un selector carro/moto de dos opciones. Un botón **«Trotar»** a pie (`aria-pressed`). Teclas: `F` subir o bajar (la `E` ya gira la cámara), `Shift` trotar mientras se aprieta.
- **«¿Quién viaja?»** en la hoja de ayuda/opciones: «La excursionista» o «Mi monito» (con sus accesorios). Cambiarlo no borra nada.
- Zonas táctiles ≥ 44 px, `:active` con `scale(0.97)` en 160 ms `cubic-bezier(0.23, 1, 0.32, 1)`, sin hover sin `@media (hover:hover) and (pointer:fine)`.
- Avisos con voz de Granma (cambian mijo/mija): al traer el vehículo, al subir la primera vez, y si se intenta subir lejos.

### 14.2 Movimiento (piso de la app)
- Solo `transform` y `opacity` en el HTML; en WebGL, matrices y alfa. Nada en bucle salvo el reposo lento de la viajera (respirar), como el monito.
- Subir/bajar: gesto de actuación de ≤ 0,6 s (piso de personajes: ≤ 1,3 s). Botones ≤ 300 ms. Con «reducir movimiento» todo salta a su final,
  sin inclinación de moto, sin cabeceo, sin polvo y con la cámara a distancia fija. Con la pestaña oculta, la escena ya se pausa.

### 14.3 Rendimiento y plan B
- La viajera son ~4,1 mil vértices (el monito, ~1,1 mil); carro ~1,2 mil, moto ~0,9 mil con ruedas: dentro del presupuesto de teléfonos.
  Se suben una vez a la GPU (nada nuevo por cuadro).
- Sin WebGL (mapa plano) todo sigue funcionando: los modos, subir y bajar y la velocidad son del juego, no de la escena.

### 14.4 Pruebas
- `test/camino-viajera.test.mjs`: contrato del adaptador (mismas ids y arreglo en cada `pose`, suelas en y ≈ 0, altura ≈ 1,1, poses sentada y en moto
  finitas, `reducir` = quieta, sin reservar memoria).
- `test/camino-vehiculos.test.mjs`: modos y velocidades, subir solo cerca, bajar, traer a tierra, nunca en el mar, bajar sola al llegar, guardado y
  normalización (basura, ids raros, NaN, mar), la cuenta no sube `vehiculos` ni `viajero`, inclinación y ruedas de `vehiculo-camino.js`.
- `scripts/qa-camino-vehiculos.mjs`: navegador real a 390 y 1280 (y con `reducedMotion: 'reduce'`): elegir quién viaja, trotar, traer, subir,
  manejar, llegar a una parada (se baja y abre la postal), mapa plano, sin errores de consola ni desborde.
