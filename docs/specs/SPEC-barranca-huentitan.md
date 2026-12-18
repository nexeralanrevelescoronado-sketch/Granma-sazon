# SPEC: Granma: Recorrido de México — Barranca de Huentitán (Las Vías)

Pedido del dueño (dic 2026), con una imagen de referencia hecha con IA. La imagen sirvió solo para entender qué buscaba y **no está en el repositorio**. Vista `#/barranca` (y `#/barranca/<ruta>`).

## Qué es
Es un recorrido a pie en 3D por la Barranca de Huentitán, con tres rutas que comparten el mismo cañón:

| Ruta | Id | Cómo es |
|---|---|---|
| Camino Empedrado | `empedrado` | Empedrado con curvas y muros bajos de piedra por tramos. Baja y al final sube un poco. Ningún tramo es parado. |
| Las Vías (Funicular) | `vias` | Dos rieles oxidados sobre durmientes de piedra irregulares, con cunetas de concreto y rodillos al centro. Baja hasta el fondo y vuelve a subir, alternando descansos (≤ 20°) y tramos parados (> 35°). |
| Descenso al Río Santiago | `rio` | Una vereda de tierra con escalones de piedra que baja hasta un puente colgante sobre el río. |

Es una **ilustración dibujada con código**, con el motor propio del Camino (`js/camino/render.js`, sin librerías). Las distancias y alturas son del juego, no medidas reales, y la pantalla lo dice. El único dato del lugar está en «Sobre el lugar»: viene de la vista 360 (`camino-mirador.json`), trae su fuente (Wikipedia) y el aviso de internet e IA.

## Archivos
- `js/barranca/ruta.js` es lógica pura:
  - las rutas (tramos con largo, grados y giro) y su perfil cada metro;
  - `cercano`;
  - la marcha (`pasoMarcha`): caminar, trotar, inercia, resistencia, escalar, soltarse y resbalar.
- `js/barranca/mundo.js` arma las mallas, sin DOM:
  - el cañón con paredes en escalones, el río por el fondo y las montañas azuladas;
  - la franja de cada ruta (piso, cunetas y taludes, de 14 m antes del inicio a 10 m después del final);
  - vías, durmientes y rodillos;
  - muros, escalones, vegetación seca (árboles torcidos, matorrales, piedras y pasto) y el puente;
  - la excursionista con mochila y su `pose`.
  
  Lo que se repite va unido en pocas mallas: unas 15 llamadas de dibujo.
- `js/barranca/escena.js` maneja las cámaras (`camaraTercera` orbital 360° y `camaraPrimera`), la luz de tarde nublada y el dibujo, con el gobernador de calidad del Camino.
- `js/vistas/barranca.js` tiene el tablero, la entrada y el bucle. `css/barranca.css` se pide con un `<link>` dinámico.
- Entrada: en la vista 360 de la Barranca de Huentitán (parada Guadalajara), el botón «Recorrer en 3D» (`RECORRIDOS_3D` en `js/camino/ui.js`).

## Física (§2 del pedido)
- **Bajada.** Se camina sobre los durmientes. Trotar en bajada tiene más inercia (cuesta frenar) y gasta resistencia.
- **Tramos parados (> 35°).** Sin agarrarse, quien camina se detiene en la orilla y aparece el aviso «[E] Subir escalando · o mantén [Shift] Agarrar durmientes». Con `E` (alterna) o con `Shift` sostenido, trepa:
  - subir escalando gasta resistencia;
  - colgado sin moverse gasta poco;
  - quieto en un descanso se recupera.
- **Sin resistencia.** Si llega a 0 escalando, se suelta y resbala al descanso de abajo. Solo se vuelve a agarrar al 40 %.
- **Equilibrio.** Con la resistencia llena se sube un tramo parado de unos 25 m. Un bot que avanza y se agarra en las orillas termina las tres rutas sin soltarse (prueba).

## Cámaras (§3)
- **Cambiar de cámara:** el botón «1ª / 3ª Persona» o la tecla `V`.
- **Tercera persona:**
  - la excursionista de espaldas, con una cámara orbital libre;
  - arrastrar gira 360°, y pellizcar o la rueda acercan;
  - la cámara nunca entra en la ladera;
  - cuando se avanza y nadie la gira, vuelve sola detrás.
- **Primera persona:** a la altura de los ojos, con la mirada inclinada con la pendiente al subir de frente.
- **Teclado:**
  - ▲ / `W` avanza hacia donde mira la cámara;
  - ▼ / `S` retrocede sin voltear;
  - ◀ ▶ / `A` `D` giran la vista.

## Tablero (§4)
- **Arriba a la izquierda:** título, ruta, gráfica de altura (Descenso en verde, Ascenso en naranja, con el punto de quien camina), «N m bajo el borde», resistencia (⚡, `progressbar`) y distancia (m, luego km).
- **Arriba a la derecha:** el cambio de 1ª / 3ª persona, «360° Vista 360° activa · Cámara libre» y «Sobre el lugar».
- **Abajo a la izquierda:** el aviso del momento (`aria-live`), el indicador «Escalando» (manos y barra vertical de esfuerzo), la cruceta, «[E] Subir escalando» (se resalta en la orilla) y «[Shift] Trotar / Agarrar durmientes» (según dónde se esté).
- **Abajo a la derecha:** las rutas. Cada una lleva al inicio de su ruta. En el celular se muestran con su nombre corto y el nombre completo va en `aria-label`.

## Piso de diseño y rendimiento
- **Movimiento:**
  - solo `transform` y `opacity`, y todo dura 200 ms o menos dentro de `prefers-reduced-motion:no-preference`;
  - con «reducir movimiento» la excursionista no balancea brazos ni piernas y la cámara no se suaviza;
  - no hay nada en bucle;
  - sin cambios no se redibuja, y con la pestaña oculta el bucle se detiene.
- **Interfaz:** zonas táctiles de 44 px o más, sin desborde a 390 px y las cuatro zonas del tablero no se enciman.
- **Peso del dibujo:**
  - unos 142 mil triángulos en teléfonos modestos (terreno de celdas de 14 m, sin árboles lejanos) y unos 190 mil en el resto;
  - bajo cada ruta el terreno se hunde por debajo del punto más bajo de la ruta en ±14 m, para que la malla gruesa nunca tape la vía (la prueba revisa la superficie real de los triángulos).
- **Sin WebGL:** queda el tablero con un aviso.

## Pruebas
- `test/barranca.test.mjs`: rutas, marcha, bot por las tres rutas, mallas y presupuesto, terreno debajo de la vía, río, excursionista y cámaras.
- `scripts/qa-barranca.mjs` (`npm run qa:barranca`): navegador real a 390 y 1280 px y con «reducir movimiento». Revisa el dibujo, el tablero, caminar, la orilla y «Subir escalando», las cámaras, el giro 360, las rutas, «Sobre el lugar», las zonas táctiles, que nada se encime, el desborde, la consola y la entrada desde la vista 360.

## Lo que no hace (dicho con claridad)
- La niebla exponencial y la geometría instanciada del pedido son funciones de three.js. Aquí se logran con el motor propio: niebla lineal azulada y mallas unidas (pocas llamadas de dibujo).
- No es una foto ni un modelo del lugar real: las formas son ilustración.
- No se guarda nada de las personas: el avance no se guarda al salir.
