# SPEC — Manejar: lugares nuevos para pasear (dic 2026)

Pedido del dueño: «agregar más lugares para manejar». Eligió cuatro y van en este orden, uno por PR:

1. **Pueblo mágico** (este documento, §2) — hecho.
2. Carretera de montaña — pendiente.
3. Desierto y dunas — pendiente.
4. Malecón de playa — pendiente.

Todo lo de los lugares es **dibujo hecho con código** (como la ciudad): no son fotos ni lugares reales, y se dice así en la tarjeta de inicio.

## 1. Cómo se elige un lugar

- El modo de la ciudad se llama ahora **«Pasear» / «Explore»**. Dentro trae una lista (`role="radiogroup"`, botones `data-mundo` de al
  menos 44 px) con **La ciudad** y los lugares extra. El que está activo lleva `aria-checked="true"`.
- El catálogo vive en `js/manejo/mundos.js` (`MUNDOS`, `MUNDOS_EXTRA`, `esMundoExtra`). La ciudad no tiene ruta propia (`#/manejar`).
  Cada lugar extra tiene la suya: `#/manejar/mundo/{id}`. Un id que no existe regresa a la ciudad.
- **Con amigos y en vivo abierto:** un lugar extra es un lugar de sala más (`#/manejar/sala/{CÓDIGO}/{id}`). Tiene cupo de paseo (8) y se
  ve a quien ande por ahí. El servidor (`functions/api/manejo/`) lo acepta con `esMundoExtra`. No cambia lo que se manda: el apodo, la sala
  y la posición mientras se juega, igual que en la ciudad. El Worker `granma-salas` no se toca, porque no valida nombres de lugar.

## 2. Pueblo mágico (`pueblo`)

Sale del mismo generador de la ciudad: `crearCiudad({ semilla: 7, estilo: 'pueblo' })` en `js/manejo/ciudad.js`. Comparte la traza, las
banquetas, el templo, la plaza, las personas que caminan, el árbitro y la física. Lo que cambia:

| Parte | Ciudad | Pueblo |
|---|---|---|
| Calles | asfalto con rayas y pasos de cebra | **empedrado**: hileras de 1,5 m partidas en piedras de ~2,6 m cuatrapeadas, en tonos de cantera cercanos entre sí, y una cintilla de laja al centro de cada calle; sin rayas ni pasos de cebra (las líneas de ALTO sí van) |
| Cruces | semáforos en la avenida y las calles principales, ALTO en las demás | **cero semáforos**: todo cruce lleva ALTO |
| Velocidad | 40 en calles, 60 en la avenida | **30 en calles, 40 en la avenida** (señales, zonas y `limite`/`limiteAvenida`) |
| Casas | de 1 a varios pisos | de **1 o 2 pisos** (45 % de un piso), tejas en el 75 % |
| Detalles | postes de luz | **faroles**; **bugambilias** (magenta y morado) en el 30 % de las fachadas; **papel picado**: dos tiras por tramo de calle interior, a 6,4 m de alto (pasa cualquier vehículo) |
| Alrededor | cerros | la **sierra** más alta (40 a 85 m) |

Tope de vértices: el mismo de la ciudad (118 000 por malla). Con la semilla 7 el pueblo mide calles ≈ 55 000, edificios ≈ 104 000 y
detalles ≈ 101 000. El empedrado se hizo con piedras grandes a propósito: con piedras de 1,1 × 1,7 m las calles pasaban de 100 000.

## 3. Cómo se comprueba

- `test/manejo-lugares.test.mjs`:
  - el catálogo;
  - el pueblo sin semáforos ni focos y con límites 30/40;
  - mallas válidas y bajo el tope;
  - el mismo número da el mismo pueblo;
  - salas (ruta, cupo y servidor);
  - la vista (ruta, botones, «Pasear»).
- `npm run qa:manejo-lugares` (navegador real a 390 y 1280 px):
  - «Pasear» con la lista y sus botones de al menos 44 px;
  - entrar al pueblo y que quede marcado, con la tarjeta que lo explica;
  - manejar, con el límite bajo;
  - primera persona y la captura del centro con el papel picado y el templo;
  - sin desborde;
  - un lugar inventado regresa a la ciudad;
  - sin errores en consola.
