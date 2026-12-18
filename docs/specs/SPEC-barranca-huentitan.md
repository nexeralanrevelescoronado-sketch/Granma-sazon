# SPEC: Granma: Recorrido de México — Barranca de Huentitán (Las Vías)

Pedido del dueño (dic 2026), en dos tandas:

- **Primera versión.** El «SPEC FINAL» con una imagen de referencia hecha con IA.
- **Versión realista.** El «SPEC FINAL: Módulo Fotorrealista de Exploración 3D», con estas decisiones del dueño:
  - motor propio, sin librerías;
  - primero una muestra (Las Vías y la excursionista nueva);
  - el relieve del cañón sale de los datos del INEGI.

La imagen de referencia sirvió solo para entender qué buscaba y **no está en el repositorio**. Tampoco se usa Google Maps: sus términos no permiten copiar su relieve ni sus imágenes a un juego.

Vista `#/barranca` (y `#/barranca/<ruta>`).

## Qué es
Es un recorrido a pie en 3D por la Barranca de Huentitán, con tres rutas que comparten el mismo cañón:

| Ruta | Id | Cómo es |
|---|---|---|
| Camino Empedrado | `empedrado` | Sale de la capilla y baja unos 616 m por la ladera poniente. Lleva empedrado con curvas y muros bajos de piedra por tramos. Ningún tramo es parado. |
| Las Vías (Funicular) | `vias` | **Se sube**, como lo hace la gente ahí. Arranca 300 m cañón adentro, unos 150 m abajo, y trepa derecho hasta el borde (344 m de recorrido). Tiene dos rieles oxidados sobre durmientes de concreto, grava, cunetas y rodillos al centro. Alterna descansos (≤ 18°) y 8 tramos parados de 40°. |
| Descenso al Río Santiago | `rio` | Una vereda de tierra con escalones de piedra. Baja unos 500 m de desnivel en 1,3 km, hasta un puente colgante sobre el río. |

Es una **ilustración dibujada con código** (en pantalla dice «Imagen ilustrativa, dibujada con código · relieve: INEGI»). Busca el aspecto de un videojuego moderno en un día nublado, no el de una foto.

- **Lo que es real:** la forma del cañón, sus alturas y por dónde corre el río. Salen del INEGI a escala real (ver «Relieve real»).
- **Lo que es del juego:** el trazo de los caminos está simplificado para jugar (tramos rectos con descansos), no es el trazo exacto. La ficha «Sobre el lugar» lo aclara.
- **El dato del lugar** viene de la vista 360 (`camino-mirador.json`), con su fuente (Wikipedia) y el aviso de internet e IA.

## Relieve real (INEGI)
- **Fuente:** INEGI, *Continuo de Elevaciones Mexicano 3.0* (CEM 3.0), resolución de 15 m.
  - Se pidió con el permiso del dueño, que agregó `www.inegi.org.mx` y `gaia.inegi.org.mx` a la red del entorno.
  - El archivo original no se sube: solo lo que sale del script.
- **Script:** `scripts/barranca-relieve.mjs <archivo.tif>` hace todo esto:
  - recorta 3,2 × 3,2 km alrededor de Las Vías;
  - gira el recorte para que la dirección del juego (−z) apunte al rumbo real 40°;
  - lo re-muestrea a una rejilla de 20 m (161 × 161);
  - escribe `js/barranca/relieve-datos.js` (unos 76 KB), con las alturas en decímetros en base64, el cauce del río cada 40 m, los tramos de las tres rutas y el crédito.
- **Referencia de altura:** `y = 0` es el inicio del Empedrado y la cima de Las Vías, a 1 491 msnm. El tablero muestra la altitud real en msnm. El río queda unos 500 m abajo.
- **Las rutas siguen el relieve:**
  - el script simula el perfil igual que el juego (rumbo que cambia metro a metro) y corrige la puntería cada ~100 m;
  - así ninguna ruta se aleja más de 3 m de su trazo;
  - la prueba exige que cada ruta quede a menos de 30 m del relieve.
- **El río siempre se ve:** cerca del cauce ninguna ladera, ni el talud de una ruta, sube por encima del agua (`bajoRio`).
- **Crédito y aclaraciones** (ficha «Sobre el lugar», en español e inglés):
  - «Fuente: INEGI, Continuo de Elevaciones Mexicano 3.0», con enlace;
  - «Recortado, girado y re-muestreado por Granma Sazón; el INEGI no participó en este juego ni lo avala».

## Archivos
- `js/barranca/ruta.js` es lógica pura:
  - las rutas: sus tramos salen de `RUTAS_RELIEVE`; los nombres y los pisos son propios;
  - el perfil de cada ruta, metro a metro;
  - `cercano`;
  - la marcha (`pasoMarcha`): caminar, trotar, inercia, resistencia, escalar, soltarse y resbalar.
- `js/barranca/relieve-datos.js` es generado por el script del INEGI. **No se edita a mano.**
- `js/barranca/mundo.js` arma las mallas, sin DOM:
  - el terreno cercano (1,6 km de lado, celdas de 12 o 16 m) y el lejano (toda la rejilla, celdas de 40 o 50 m);
  - la cordillera del horizonte;
  - el río con orillas claras y centro hondo, y el puente;
  - la franja de cada ruta (grava, cunetas, tierra y talud, cada zona con su material);
  - vías (rieles, durmientes de concreto, rodillos y piedras sueltas), muros y escalones;
  - vegetación (árboles, matorrales, macollas, pasto y piedras).

  Cada malla lleva su material y una oclusión horneada.
- `js/barranca/vegetal.js` tiene el constructor de mallas y los generadores de árbol, roca, matorral, macolla y tarjetas de hoja o pasto.
- `js/barranca/material.js` define los 18 materiales (rugosidad, metal y textura).
- `js/barranca/render.js` es el **motor realista**, solo WebGL2 y sin librerías ni imágenes. Su encabezado tiene el detalle:
  - luz física (difusa más especular GGX), cielo nublado dominante y un sol suave;
  - texturas generadas por código con mapeo triplanar, y sombras PCF suaves;
  - niebla exponencial al cuadrado #98a4b0, curva de tono ACES y salida sRGB;
  - en calidad 2, además, oclusión en pantalla, bloom suave y profundidad de campo solo para lo muy lejano.
- `js/barranca/personaje.js` es la excursionista nueva, por partes articuladas (unos 7 600 triángulos) con mochila, gorra y botas:
  - **subiendo**, se inclina hacia la cuesta;
  - **escalando**, pone las manos en los durmientes;
  - **en un descanso**, recupera el aliento (respiración lenta);
  - **en primera persona**, se ven sus manos al escalar y la cabeza se balancea al caminar.
- `js/barranca/escena.js` hace dos cosas:
  - maneja las cámaras (`camaraTercera` orbital 360° y `camaraPrimera`) y la luz nublada (`AMBIENTE_REAL`);
  - elige el motor: el realista o, sin WebGL2, el renderer del Camino con el mundo sencillo de antes, que es el **plan B** (`motor: 'basico'`).
- `js/vistas/barranca.js` tiene el tablero, la entrada y el bucle. `css/barranca.css` se pide con un `<link>` dinámico.
- **Entrada:** en la vista 360 de la Barranca de Huentitán (parada Guadalajara), el botón «Recorrer en 3D» (`RECORRIDOS_3D` en `js/camino/ui.js`).

## Física (§2 del pedido)
- **Subida.** Subir caminando gasta resistencia y frena un poco. Quieto en un descanso se recupera rápido. Caminar en plano recupera poco.
- **Tramos parados (> 35°).** Sin agarrarse, quien camina se detiene en la orilla y aparece el aviso «[E] Subir escalando · o mantén [Shift] Agarrar durmientes». Con `E` (alterna) o con `Shift` sostenido, trepa:
  - subir escalando gasta resistencia;
  - colgado sin moverse gasta poco.
- **Sin resistencia.** Si llega a 0 escalando, se suelta y resbala al descanso de abajo. Solo se vuelve a agarrar al 40 %.
- **Equilibrio.** Con la resistencia llena se sube un tramo parado de unos 25 m. Un bot que avanza, descansa en cada orilla hasta tener 90 % y se agarra termina las tres rutas sin soltarse (prueba).

## Cámaras (§3)
- **Cambiar de cámara:** el botón «1ª / 3ª Persona» o la tecla `V`.
- **Tercera persona:**
  - la excursionista de espaldas, con una cámara orbital libre;
  - arrastrar gira 360°, y pellizcar o la rueda acercan;
  - la cámara nunca entra en la ladera;
  - cuando se avanza y nadie la gira, vuelve sola detrás.
- **Primera persona:** a la altura de los ojos y con la mirada inclinada con la pendiente. Tiene balanceo de cabeza al caminar y las manos a la vista al escalar. Con «reducir movimiento» no se balancea.
- **Teclado:**
  - ▲ / `W` avanza hacia donde mira la cámara;
  - ▼ / `S` retrocede sin voltear;
  - ◀ ▶ / `A` `D` giran la vista.

## Tablero (§4)
- **Arriba a la izquierda:**
  - título y ruta;
  - gráfica de altura: Descenso en verde, Ascenso en naranja, con el punto de quien camina. Las Vías es toda de ascenso;
  - altitud real en msnm;
  - resistencia (⚡, `progressbar`) y distancia (m, luego km);
  - la nota «Imagen ilustrativa · relieve: INEGI».
- **Arriba a la derecha:** el cambio de 1ª / 3ª persona, «360° Vista 360° activa · Cámara libre» y «Sobre el lugar».
- **Abajo a la izquierda:**
  - el aviso del momento (`aria-live`);
  - el indicador «Escalando» (manos y barra vertical de esfuerzo);
  - la cruceta;
  - «[E] Subir escalando», que se resalta en la orilla;
  - «[Shift] Trotar / Agarrar», según dónde se esté. La etiqueta es corta para que no la tape el panel de rutas a 390 px.
- **Abajo a la derecha:** las rutas. Cada una lleva al inicio de su ruta. En el celular se muestran con su nombre corto y el nombre completo va en `aria-label`.

## Piso de diseño y rendimiento
- **Movimiento:**
  - solo `transform` y `opacity` en la interfaz, y todo dura 200 ms o menos dentro de `prefers-reduced-motion:no-preference`;
  - en el 3D se mueve solo lo que la persona hace, más la respiración lenta al descansar (reposo de personaje);
  - con «reducir movimiento» no se balancea nada, el agua queda quieta y la cámara no se suaviza;
  - sin cambios no se redibuja, y con la pestaña oculta el bucle se detiene.
- **Interfaz:** zonas táctiles de 44 px o más, sin desborde a 390 px y las cuatro zonas del tablero no se enciman.
- **Peso del dibujo (motor realista):**

  | Calidad | Equipos | Triángulos | Presupuesto |
  |---|---|---|---|
  | 0 | teléfonos modestos | unos 218 mil | 230 mil |
  | 2 | el resto | unos 350 mil | 360 mil |

  El gobernador de calidad del Camino baja la calidad sola si los cuadros no alcanzan.
- **Sin WebGL2:** plan B con el renderer del Camino. **Sin WebGL:** queda el tablero con un aviso.

## Pruebas
- `test/barranca.test.mjs`:
  - rutas, marcha y el bot por las tres rutas;
  - mallas y presupuesto, terreno debajo de la vía, río y cámaras;
  - relieve real: fuente, altura cero, río, rutas pegadas al relieve y terreno lejano.
- `test/barranca-render.test.mjs`: el motor realista (vértice de 24 bytes, materiales al empaquetar, mallas grandes, plan B sin WebGL2, curva ACES y su inversa, texturas sin costura).
- `test/barranca-personaje.test.mjs`: la excursionista (partes y pivotes, 1,72 m, mochila en la espalda, poses de cada estado sin balanceo con «reducir movimiento», manos en primera persona solo al escalar).
- `scripts/qa-barranca.mjs` (`npm run qa:barranca`):
  - navegador real a 390 y 1280 px y con «reducir movimiento»;
  - revisa el dibujo, el tablero, caminar, la orilla y «Subir escalando», las cámaras, el giro 360 y las rutas;
  - revisa «Sobre el lugar», con su fuente, el aviso de IA y el crédito del INEGI;
  - revisa las zonas táctiles, que nada se encime, el desborde, la consola y la entrada desde la vista 360;
  - espera a que pase cada cosa en vez de usar tiempos fijos, porque el navegador de prueba dibuja sin tarjeta de video.

## Lo que no hace (dicho con claridad)
- **No es una foto.** Las formas del terreno son reales (INEGI), pero todo se dibuja con código.
- **Los caminos están simplificados.** No son el trazo exacto de la Barranca.
- **No usa Google Maps** ni imágenes de satélite: sus términos no lo permiten.
- **No guarda nada de las personas:** el avance no se guarda al salir.
