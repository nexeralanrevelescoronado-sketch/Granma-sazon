# Graph Report - granma-sazon  (2026-12-11)

## Corpus Check
- 331 files · ~913,499 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 5, (none) 3, .webmanifest 1)

## Summary
- 4175 nodes · 11183 edges · 165 communities (153 shown, 12 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 438 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3652aa5e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- avisos.test.mjs
- unir
- escrituras.js
- build.mjs
- validar.mjs
- glosario-biblia-auto.mjs
- u
- provider.js
- gen-personajes.mjs
- publicar.yml
- app.js
- .claude/CLAUDE.md
- mapa-escrituras.mjs
- qa-animaciones.mjs
- scripts
- qa-juntos.mjs
- qa-hablar-glosario.mjs
- Cambios frente al SPEC original
- qa-pruebas.mjs
- contenido.test.mjs
- montarUI
- mallas.js
- gen-logo.mjs
- build-biblia.py
- escena.js
- qa-escucha.mjs
- Esquemas exactos (copiados de `data/*.json`)
- Derechos y licencias de Granma Sazón
- juntos.test.mjs
- Las 54 cartas
- mar.js
- api/biblia.js
- Ejemplos: 2 buenos y 2 malos por tipo
- Contenido de Granma Sazón
- Biblia: arquitectura, versiones y derechos
- contenido.test.mjs
- sw.js
- Granma Sazón — instrucciones para Claude
- ref_node_module
- [archivo].js
- estado
- qa-historia2.mjs
- qa-cuenta.mjs
- qa-app.mjs
- Guion del Abuelo: 51 frases para grabar
- carretera.js
- permisos.js
- qa-historia1.mjs
- montarPlano
- manejo.js
- Recordatorio diario: cómo está armado
- escrituras.test.mjs
- qa-paquete-viejo.mjs
- qa-loteria.mjs
- rondas.test.mjs
- pista.js
- camino.js
- qa-pelicula.mjs
- Lotería de Granma: prompts para las 54 cartas
- manejo/escena.js
- loteria/[[ruta]].js
- crearSalaEnLinea
- qa-manejo-en-linea.mjs
- qa-loteria-familia.mjs
- mundo.js
- camino/ui.js
- camino-destinos-datos.test.mjs
- crearJuego
- Granma Sazón
- vistas/loteria.js
- qa-escrituras.mjs
- audio.test.mjs
- qa-cocina.mjs
- ref_node_fs
- montarEscena
- manejo-trafico.test.mjs
- Créditos y procedencia de Granma Sazón
- crearRenderer
- qa-camino.mjs
- qa-rondas.mjs
- receta.js
- camino-juego.test.mjs
- glosario-faltan.mjs
- crearCamara
- validar-pueblos.mjs
- qa-offline.mjs
- js/mipersonaje.js
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- qa-oido-propio.mjs
- ../js/state.js?pestanaB
- qa-camino-pueblos.mjs
- camino-camara.test.mjs
- verificar-originales.mjs
- Sala
- manejo.js
- destinos.js
- manejo-mar.test.mjs
- manejo-salas.test.mjs
- qa-cocina-paginas.mjs
- vistas/pelicula.js
- montar
- 4. Contratos de los módulos
- mezcla.js
- index.js
- unir
- camino-ui.test.mjs
- voz.js
- crearCarrera
- ref_node_fs
- qa-manejo-mar.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- SPEC · El camino por México (mapa 3D jugable)
- camino-preguntas.test.mjs
- Jugar juntos: patrimonio de juegos y convivencia
- ciudad.js
- montarManejo
- manejo/escena.js
- crearRivales
- transformar
- arboles.js
- fisica.js
- audio.js
- manejo/reglas.js
- pj
- habla.js
- SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)
- controles.js
- en-linea.js
- Recordatorio diario con servidor propio (26 nov)
- Cuentos de Granma (27 nov)
- Voz de los abuelos
- camino-persistencia.test.mjs
- svgCocina
- montar
- tgt
- mirador-vista.js
- manejo-en-linea.test.mjs
- vistas/rondas.js
- ref_node_test
- qa-actualizar.mjs
- manejo-carrera.test.mjs
- lista
- ref_node_path
- 2. `js/manejo/pista.js` (ayudante 1)
- qa-primera-vez.mjs
- qa-regiones.mjs
- SPEC — Manejar con amigos (parte D: en línea)
- sala.js
- montarCapaAmigos
- qa-manejo-carreras.mjs
- pistaDeTramos
- manejo-agua.test.mjs
- manejo-fisica.test.mjs
- s
- visibilidad.js
- salaEntrar
- Salas de «Manejar con amigos»: cómo están armadas

## God Nodes (most connected - your core abstractions)
1. `u()` - 235 edges
2. `esc()` - 155 edges
3. `../js/state.js?pestanaB` - 108 edges
4. `unir()` - 103 edges
5. `montarUI()` - 93 edges
6. `estado()` - 93 edges
7. `guardar()` - 91 edges
8. `pj()` - 89 edges
9. `nat()` - 85 edges
10. `$$` - 83 edges

## Surprising Connections (you probably didn't know these)
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js
- `4.7 `mundo.js` (A3)` --references--> `estadoEn()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/geo.js
- `4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo` --references--> `armarMision()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/preguntas.js
- `4.4 `render.js` (A2) — renderer WebGL propio` --references--> `dibujar()`  [INFERRED]
  docs/specs/SPEC-camino-mexico-3d.md → js/camino/render.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js

## Import Cycles
- None detected.

## Communities (165 total, 12 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.11
Nodes (42): abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA, barrancaPared(), casa() (+34 more)

### Community 2 - "escrituras.js"
Cohesion: 0.12
Nodes (28): arbol(), arco(), ave(), bola(), cajaDe(), casa(), disco(), dosAguas() (+20 more)

### Community 3 - "build.mjs"
Cohesion: 0.05
Nodes (36): audioFiles, audios, bibliaFiles, capas(), esc(), fuente(), glos(), hash (+28 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "u"
Cohesion: 0.08
Nodes (62): FLAGS, VERSIONES, versionesDe(), versionPorId(), getPassage(), listBooks(), proveedorDe(), proveedores (+54 more)

### Community 7 - "provider.js"
Cohesion: 0.18
Nodes (7): BibleProvider, PROXY_URL, libros(), LocalPublicDomain, parsearReferencia(), RemoteLicensed, sinAcentos()

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "app.js"
Cohesion: 0.11
Nodes (31): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+23 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.11
Nodes (14): ejs, errores, fallas, hist, malas, nom, pal, PERMITIDAS (+6 more)

### Community 14 - "scripts"
Cohesion: 0.08
Nodes (25): description, engines, node, name, private, scripts, biblia, build (+17 more)

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.03
Nodes (64): 16 playas nuevas en la vista 360 (dic 2026), Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Banco de rendimiento de la vista 360 y del mapa (dic 2026), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original, Cartas de lotería dibujadas con CSS y listas para ilustración (28 nov) (+56 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.11
Nodes (51): cicloEnfoque(), infoDe(), montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje() (+43 more)

### Community 21 - "mallas.js"
Cohesion: 0.08
Nodes (46): 2.4 Mallas (formato de `mallas.js`, cada una ≤ 150 000 vértices, `Uint32` solo si pasa de 65 535, todas pasan `validar`), 2.3 Lo que devuelve, Acum, aRGB(), armar(), cinta(), color, conteos() (+38 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.08
Nodes (38): clamp(), crearGobernador(), crearRitmo(), fin(), ahora(), ANCHOS, BANCA, colocarLugares() (+30 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (24): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+16 more)

### Community 28 - "juntos.test.mjs"
Cohesion: 0.05
Nodes (62): enlaceWhatsApp(), urlApp(), CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica (+54 more)

### Community 29 - "Las 54 cartas"
Cohesion: 0.04
Nodes (55): 01. Elote · corn, 02. Chile · chili pepper, 03. Jitomate · tomato, 04. Aguacate · avocado, 05. Cebolla · onion, 06. Limón · lime, 07. Pan · bread, 08. Queso · cheese (+47 more)

### Community 30 - "mar.js"
Cohesion: 0.11
Nodes (28): ANCHO_PUERTA, armarPuertas(), C, c01(), conNormales(), Cons, crearMar(), arriba() (+20 more)

### Community 31 - "api/biblia.js"
Cohesion: 0.43
Nodes (6): ATRIB, con_reintento(), entero(), handler(), LIBROS, sanear()

### Community 32 - "Ejemplos: 2 buenos y 2 malos por tipo"
Cohesion: 0.29
Nodes (6): 1. Consejos del Abuelo, 2. Cotorreos (chistes y juegos de palabras), 3. Capítulos y lecciones bilingües (relato de Granma), 4. Recetas, 5. Ruta Biblia (solo dominio público), Ejemplos: 2 buenos y 2 malos por tipo

### Community 33 - "Contenido de Granma Sazón"
Cohesion: 0.25
Nodes (7): Checklist de validación (pégalo al final de cada tanda), Contenido de Granma Sazón, Flujo (en este orden), «Mijo» o «mija»: lo elige la persona, Recursos, Reglas de contenido (no negociables), Voces

### Community 34 - "Biblia: arquitectura, versiones y derechos"
Cohesion: 0.29
Nodes (6): Aviso de derechos, Biblia: arquitectura, versiones y derechos, Capa BibleProvider (`js/biblia/`), Ejercicios de la ruta Biblia, Encender NTV/NLT (cuando haya licencia), Versiones

### Community 35 - "contenido.test.mjs"
Cohesion: 0.06
Nodes (73): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), historia2(), historia3(), historia4(), BORRADO_MS, hablarPausado() (+65 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.05
Nodes (34): errores, estado, RAIZ, srv, TIPOS, { chromium }, errores, estado (+26 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "estado"
Cohesion: 0.14
Nodes (35): leerVolumenes(), limitar(), ponerVolumen(), sfx(), C, cargarImg(), generarConstancia(), aleatorio() (+27 more)

### Community 41 - "qa-historia2.mjs"
Cohesion: 0.10
Nodes (16): abrir(), CAPT, { chromium }, col, errores, estado(), fallas, h2 (+8 more)

### Community 42 - "qa-cuenta.mjs"
Cohesion: 0.12
Nodes (10): bt, CAPT, { chromium }, errores, fallas, R, srv, st (+2 more)

### Community 43 - "qa-app.mjs"
Cohesion: 0.14
Nodes (12): CAPT, { chromium }, ctx3, errores, estado(), fallas, nueva(), prepararAvisos() (+4 more)

### Community 44 - "Guion del Abuelo: 51 frases para grabar"
Cohesion: 0.50
Nodes (3): Cómo grabar, Frases, Guion del Abuelo: 63 frases para grabar

### Community 45 - "carretera.js"
Cohesion: 0.05
Nodes (80): 1. Piezas y quién las escribe, 2.1 Trazo, 2.2 Sección, 2.4 Pruebas (`test/manejo-carretera.test.mjs`), 2. `js/manejo/carretera.js` (ayudante 1), 3.1 `fisica.js`: piso fuera del asfalto, 3.2 `js/manejo/reglas-carretera.js`, 3.3 `js/manejo/trafico.js` (+72 more)

### Community 46 - "permisos.js"
Cohesion: 0.06
Nodes (85): hilo(), logoVapor(), Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, aplicarActualizacion() (+77 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.10
Nodes (43): matrices(), proyectar(), anclarZoom(), clamp(), escalaAjustada(), escalaSeguir(), fin(), limitarCentro() (+35 more)

### Community 49 - "manejo.js"
Cohesion: 0.17
Nodes (18): BAJA, costaDe(), hayCarretera(), lugaresManejo(), MAR_POR_ESTADO, MAR_POR_LUGAR, MAR_POR_ZONA, ok() (+10 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "escrituras.test.mjs"
Cohesion: 0.06
Nodes (65): lerp(), aGeo(), aMundo(), ANCHO, CAJA, FALLA, FONDO, KM_POR_UNIDAD (+57 more)

### Community 55 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.12
Nodes (30): armar(), hz(), leer(), notasDelAcorde(), pico(), seccionesDe(), choques(), clase() (+22 more)

### Community 58 - "pista.js"
Cohesion: 0.06
Nodes (48): aabbDe(), bandera(), C, c01(), cajaO(), cifras(), Cons, crearGeoCircuito() (+40 more)

### Community 59 - "camino.js"
Cohesion: 0.25
Nodes (13): camino(), mapaMexico(), SinDescargar, darInsignia(), cargarCSS(), horaDelDia(), montar(), ajustarMargenes() (+5 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.06
Nodes (20): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+12 more)

### Community 62 - "manejo/escena.js"
Cohesion: 0.06
Nodes (29): m4, suave(), v3, COLORES_FOCO, DECALES, VEHICULOS_COLOR, c01(), clamp() (+21 more)

### Community 63 - "loteria/[[ruta]].js"
Cohesion: 0.10
Nodes (30): 4. Protocolo (WebSocket, JSON), atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer() (+22 more)

### Community 64 - "crearSalaEnLinea"
Cohesion: 0.27
Nodes (16): crearSalaEnLinea(), alCaer(), altaJugador(), cerrarDefinitivo(), cerrarSocket(), conectar(), emitir(), enviar() (+8 more)

### Community 65 - "qa-manejo-en-linea.mjs"
Cohesion: 0.09
Nodes (14): CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores, persona() (+6 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.04
Nodes (62): emblemaDe(), EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, puntoEnAnillo(), ambienteDe(), ANCHO (+54 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.08
Nodes (52): cercanos(), coordOk(), puntoCardinal(), ROSA, rumboEntre(), ahoraMs(), alternarZona(), ANCHO_LATERAL (+44 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.09
Nodes (34): ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma(), DIST_MIN_MAPA, dosDecimales() (+26 more)

### Community 70 - "crearJuego"
Cohesion: 0.14
Nodes (25): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+17 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "vistas/loteria.js"
Cohesion: 0.17
Nodes (29): convivencia(), cartaEn(), casillasDe(), cumple(), gruposDe(), siguienteNivel(), yaSalio(), api() (+21 more)

### Community 73 - "qa-escrituras.mjs"
Cohesion: 0.11
Nodes (13): abrir(), CAPT, cerrar(), { chromium }, dormir(), errores, estadoBase(), fallas (+5 more)

### Community 74 - "audio.test.mjs"
Cohesion: 0.20
Nodes (7): constructor(), createBiquadFilter(), createDynamicsCompressor(), createGain(), createOscillator(), cuenta, nodo()

### Community 75 - "qa-cocina.mjs"
Cohesion: 0.10
Nodes (12): ./js/cocina.js, abrir(), acciones, { chromium }, contarRelojes(), errores, estado(), fallas (+4 more)

### Community 76 - "ref_node_fs"
Cohesion: 0.05
Nodes (39): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+31 more)

### Community 77 - "montarEscena"
Cohesion: 0.10
Nodes (38): proyectarConMatriz(), ahora(), bonito(), D_NUBES, difAng(), fin(), matEsc(), matPose() (+30 more)

### Community 78 - "manejo-trafico.test.mjs"
Cohesion: 0.09
Nodes (34): clamp(), crearArbitroCarretera(), avance(), evento(), limiteDeS(), limiteEn(), proy(), resumen() (+26 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.09
Nodes (45): ahora(), BYTES_VERTICE, crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla(), calidad() (+37 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "receta.js"
Cohesion: 0.15
Nodes (29): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar() (+21 more)

### Community 84 - "camino-juego.test.mjs"
Cohesion: 0.10
Nodes (24): ACC_IDS, ACCESORIOS_SELLOS, esObj(), INSIGNIAS_SELLOS, normalizar(), RADIO_AVISO, RADIO_PARADA, textos() (+16 more)

### Community 85 - "glosario-faltan.mjs"
Cohesion: 0.32
Nodes (6): anda(), faltan, g, palabrasDe(), R, suma()

### Community 86 - "crearCamara"
Cohesion: 0.18
Nodes (27): ahora(), crearCamara(), acercarMapa(), actualizar(), alBajar(), alMover(), alRueda(), alSoltar() (+19 more)

### Community 87 - "validar-pueblos.mjs"
Cohesion: 0.13
Nodes (19): crearProyector(), E, estadoEn(), m(), t(), CAMPOS, MAX_PUEBLOS, norm() (+11 more)

### Community 88 - "qa-offline.mjs"
Cohesion: 0.06
Nodes (24): n(), R, srv, T, ejs, errores, fallas, hist (+16 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.15
Nodes (25): alcanza(), arco(), avance(), bandolon(), CUERPOS, flor(), ganada(), guitarra() (+17 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.15
Nodes (28): darVida(), GESTOS, programarParpadeo(), sinMovimiento(), El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario() (+20 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.10
Nodes (27): Reto de la vista 360 (dic 2026), 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto(), ESCENAS_MIRADOR (+19 more)

### Community 93 - "preguntas.js"
Cohesion: 0.21
Nodes (26): mezclarCon(), normalizarTexto(), algunoParecido(), armarComer(), armarMision(), armarOpciones(), armarPalabras(), armarReto() (+18 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "../js/state.js?pestanaB"
Cohesion: 0.09
Nodes (50): Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), red(), cargarJSON(), CARGAS, consejos(), cotorreos(), escrituras() (+42 more)

### Community 96 - "qa-camino-pueblos.mjs"
Cohesion: 0.15
Nodes (9): CAPT, { chromium }, fallas, GL, mundo, R, say, srv (+1 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.12
Nodes (20): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+12 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "Sala"
Cohesion: 0.19
Nodes (7): 2.2 Durable Object `Sala` (`servidor/salas/sala.js`), adjunto(), cerrar(), enviar(), fin(), red(), Sala

### Community 100 - "manejo.js"
Cohesion: 0.12
Nodes (28): crearCiudad(), PISTAS, ANIMALES, cerrarSala(), cerrarSiSalio(), conectar(), crearPuente(), crearSala() (+20 more)

### Community 101 - "destinos.js"
Cohesion: 0.17
Nodes (24): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), crearAzar(), distanciaKm(), esParada() (+16 more)

### Community 102 - "manejo-mar.test.mjs"
Cohesion: 0.10
Nodes (12): clamp(), crearArbitroMar(), evento(), limiteEn(), resumen(), revisar(), cruzaPuerta(), formatoTiempo() (+4 more)

### Community 103 - "manejo-salas.test.mjs"
Cohesion: 0.10
Nodes (26): atender(), codigoValido(), CUPO_PASEO, cupoDe(), INTENTOS, json(), leer(), lugarPublico() (+18 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.26
Nodes (18): ACCIONES, anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal(), lugar(), lugarDe() (+10 more)

### Community 106 - "montar"
Cohesion: 0.12
Nodes (37): apodoAuto(), salidaDe(), esc(), fmtReto(), fmtTiempo(), kmTxt(), montar(), avisar() (+29 more)

### Community 107 - "4. Contratos de los módulos"
Cohesion: 0.12
Nodes (18): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.14 `vistas/camino.js` (A4b), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1) (+10 more)

### Community 108 - "mezcla.js"
Cohesion: 0.33
Nodes (14): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+6 more)

### Community 109 - "index.js"
Cohesion: 0.24
Nodes (15): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+7 more)

### Community 110 - "unir"
Cohesion: 0.13
Nodes (60): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), 1.1 Árbitro del mar (`js/manejo/reglas-mar.js`), 1. El mar (`js/manejo/mar.js`), caja(), cilindro(), esfera(), unir(), cactus() (+52 more)

### Community 111 - "camino-ui.test.mjs"
Cohesion: 0.15
Nodes (17): ANCHO, anilloAPath(), bonito(), COLOR_DEFECTO, colorDe(), COLORES_ESTADO, crearMiniMapa(), crearRepartidor() (+9 more)

### Community 112 - "voz.js"
Cohesion: 0.16
Nodes (17): La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decirSintetica(), decirUna(), elegirVoz() (+9 more)

### Community 113 - "crearCarrera"
Cohesion: 0.19
Nodes (20): clamp(), crearCarrera(), avance(), cuenta(), estado(), evento(), fase(), focosEn() (+12 more)

### Community 114 - "ref_node_fs"
Cohesion: 0.11
Nodes (14): ROPAS, ./assets/animaciones/index.js, { chromium }, errores, fallas, R, srv, T (+6 more)

### Community 115 - "qa-manejo-mar.mjs"
Cohesion: 0.09
Nodes (14): CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores, persona() (+6 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.10
Nodes (19): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026), 1. Reglas duras del repo (aplican a todo), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación) (+11 more)

### Community 118 - "camino-preguntas.test.mjs"
Cohesion: 0.12
Nodes (14): MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4(), PES (+6 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "ciudad.js"
Cohesion: 0.09
Nodes (30): 2. Física de agua (`js/manejo/fisica.js`), 3. Lancha y moto acuática (`js/manejo/vehiculos.js`), 4. Personas caminando (`js/manejo/peatones.js`), 5. En vivo abierto (salas públicas), 6. Pantalla horizontal, 7. Pruebas, SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal, arcoL() (+22 more)

### Community 121 - "montarManejo"
Cohesion: 0.23
Nodes (16): alejarDeCajas(), colorDe(), info(), fin(), montarManejo(), armarObjetos(), cuadro(), evaluar() (+8 more)

### Community 122 - "manejo/escena.js"
Cohesion: 0.21
Nodes (13): crearCamaraManejo(), difAng(), fin(), FOV_EXTRA, FOV_PRIMERA, FOV_TERCERA, fovPara(), lim() (+5 more)

### Community 123 - "crearRivales"
Cohesion: 0.21
Nodes (20): superficie(), azar(), clamp(), COLORES, crearRivales(), avanzar(), cajas(), copiar() (+12 more)

### Community 124 - "transformar"
Cohesion: 0.31
Nodes (17): 1. Reglas duras (las del repo), transformar(), bola(), c01(), camioneta(), COLORES, Cons, construirRueda() (+9 more)

### Community 125 - "arboles.js"
Cohesion: 0.34
Nodes (14): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+6 more)

### Community 126 - "fisica.js"
Cohesion: 0.22
Nodes (18): cajaOk(), chocarUnaVez(), circulos(), dentro(), kmh(), kTierra(), limpiar(), MARCHAS (+10 more)

### Community 127 - "audio.js"
Cohesion: 0.15
Nodes (17): cadenaUnica(), canalMusica(), ctxDe(), desbloquear(), fundido(), soltar(), sonidoActivo(), VOLUMEN_POR_DEFECTO (+9 more)

### Community 128 - "manejo/reglas.js"
Cohesion: 0.16
Nodes (15): CICLO, clamp(), colorSemaforo(), crearArbitro(), evento(), limiteEn(), resumen(), revisar() (+7 more)

### Community 129 - "pj"
Cohesion: 0.08
Nodes (69): lluviaTortillas(), pantalla(), historia(), historiaDe(), platicas(), reglas(), comillas(), ejerciciosDeCapitulo() (+61 more)

### Community 132 - "habla.js"
Cohesion: 0.20
Nodes (15): La película de Granma: arreglos de la revisión independiente (dic 2026), cola, dividir(), escribir(), esperarTurno(), faltaParaHablar(), GESTO, hablar() (+7 more)

### Community 133 - "SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)"
Cohesion: 0.18
Nodes (10): 2. Convenciones (todas las piezas), 3. Archivos y quién los escribe, 4.1 `fisica.js`, 4.2 `reglas.js`, 4.3 `ciudad.js`, 4.4 `vehiculos.js`, 4. Contratos, 5. Escena y vista (principal) (+2 more)

### Community 134 - "controles.js"
Cohesion: 0.19
Nodes (17): crearControles(), destruir(), leer(), mando(), soltar(), fin(), giroDeArrastre(), lim() (+9 more)

### Community 135 - "en-linea.js"
Cohesion: 0.23
Nodes (14): COLORES, paso(), pasoOtros(), recibirPos(), envolverPi(), esNum(), ESPERAS_MS, FATALES (+6 more)

### Community 139 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 140 - "svgCocina"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 141 - "montar"
Cohesion: 0.40
Nodes (14): vozActiva(), accionDe(), montar(), ajusta(), arranca(), avanza(), capa(), ir() (+6 more)

### Community 142 - "tgt"
Cohesion: 0.14
Nodes (22): COLORES, confeti(), MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR (+14 more)

### Community 143 - "mirador-vista.js"
Cohesion: 0.40
Nodes (9): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360(), suave() (+1 more)

### Community 144 - "manejo-en-linea.test.mjs"
Cohesion: 0.16
Nodes (4): bienvenida(), conectado(), montar(), WSFalso

### Community 145 - "vistas/rondas.js"
Cohesion: 0.19
Nodes (19): Etapa 3: rondas (`#/rondas`), Probar en local, rondas(), unidadesPorCompas(), boton(), pivote(), puntada(), rizo() (+11 more)

### Community 146 - "ref_node_test"
Cohesion: 0.20
Nodes (8): regalaRespuesta(), RETO_INFO, camino, fuente, ids, huella(), leer(), { paquetes }

### Community 147 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 148 - "manejo-carrera.test.mjs"
Cohesion: 0.24
Nodes (9): arco(), CACHE, caminoCircuito(), jugadorEn(), pista(), pistaFalsa(), SEG(), tramosRect() (+1 more)

### Community 149 - "lista"
Cohesion: 0.15
Nodes (19): alternarInteres(), fechaCorta(), interesesDe(), leccionesDe(), limpiarIntereses(), lista(), lonLatDelJugador(), cambiarUno() (+11 more)

### Community 150 - "ref_node_path"
Cohesion: 0.08
Nodes (19): B, formas, G, RAIZ, {chromium}, DOCS, esc(), fmt() (+11 more)

### Community 151 - "2. `js/manejo/pista.js` (ayudante 1)"
Cohesion: 0.15
Nodes (12): 1. Piezas y quién las escribe, 2.1 Catálogo (exactamente estos 5, en este orden), 2.2 Sección y piso, 2.3 Lo que devuelve, 2. `js/manejo/pista.js` (ayudante 1), 3.1 `js/manejo/rivales.js`, 3.2 `js/manejo/carrera.js`, 3.3 Pruebas (`test/manejo-carrera.test.mjs`) (+4 more)

### Community 152 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 153 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 154 - "SPEC — Manejar con amigos (parte D: en línea)"
Cohesion: 0.22
Nodes (8): 1. Qué se puede hacer, 2.1 Función de Pages `functions/api/manejo/[[ruta]].js`, 2. Arquitectura, 3. Lugares y cupo, 5. Cliente `js/manejo/en-linea.js`, 6. La vista (`#/manejar/sala/{CODIGO}`), 7. Pruebas, SPEC — Manejar con amigos (parte D: en línea)

### Community 155 - "sala.js"
Cohesion: 0.22
Nodes (7): CARRERA_MAX_MS, CUENTA_MS, ESPERA_HOLA_MS, ESPERA_VACIA_MS, GESTOS, VEHICULOS, VIDA_MAX_MS

### Community 156 - "montarCapaAmigos"
Cohesion: 0.38
Nodes (10): claxon(), esc(), montarCapaAmigos(), alClic(), apodoDe(), burbuja(), carreraEnCurso(), colorDe() (+2 more)

### Community 157 - "qa-manejo-carreras.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 158 - "pistaDeTramos"
Cohesion: 0.43
Nodes (8): 2.5 Pruebas (`test/manejo-pista.test.mjs`), avanzarPose(), pistaDeTramos(), buscar(), curvaturaEn(), proyectar(), puntoEn(), superficie()

### Community 159 - "manejo-agua.test.mjs"
Cohesion: 0.33
Nodes (4): VEHICULOS, campos(), sinNaN(), TIPOS

### Community 162 - "visibilidad.js"
Cohesion: 0.53
Nodes (5): alCambiar(), aplicar(), forzarOculta(), pausadas, pausarSiOculta()

### Community 163 - "salaEntrar"
Cohesion: 0.90
Nodes (5): textoError(), avisoSala(), leerApodo(), salaCrear(), salaEntrar()

### Community 164 - "Salas de «Manejar con amigos»: cómo están armadas"
Cohesion: 0.33
Nodes (5): Límites del plan gratis, Privacidad, Salas abiertas (en vivo, parte E), Salas de «Manejar» en línea: cómo están armadas, Volver a publicar el Worker

## Knowledge Gaps
- **5 isolated node(s):** `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js`, `./js/oido-propio.js`, `./vistas/pelicula.js`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1606 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `pj`, `habla.js`, `app.js`, `montar`, `tgt`, `vistas/rondas.js`, `montarUI`, `lista`, `escena.js`, `juntos.test.mjs`, `montarCapaAmigos`, `contenido.test.mjs`, `salaEntrar`, `estado`, `permisos.js`, `montarPlano`, `escrituras.test.mjs`, `camino.js`, `camino/ui.js`, `vistas/loteria.js`, `montarEscena`, `receta.js`, `vistas/fiesta.js`, `../js/state.js?pestanaB`, `manejo.js`, `vistas/pelicula.js`, `montar`, `camino-ui.test.mjs`?**
  _High betweenness centrality (0.081) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `unir()` (e.g. with `1. Reglas duras (las del repo)` and `1. El mar (`js/manejo/mar.js`)`) actually correct?**
  _`unir()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./js/cocina.js`, `./js/audio.js`, `./js/cuenta.js` to the rest of the system?**
  _5 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `../js/state.js?pestanaB` connect `../js/state.js?pestanaB` to `pj`, `habla.js`, `u`, `app.js`, `camino-persistencia.test.mjs`, `tgt`, `vistas/rondas.js`, `ref_node_test`, `escena.js`, `juntos.test.mjs`, `contenido.test.mjs`, `estado`, `permisos.js`, `camino.js`, `camino/ui.js`, `vistas/loteria.js`, `audio.test.mjs`, `montarEscena`, `receta.js`, `vistas/fiesta.js`, `manejo.js`, `vistas/pelicula.js`, `mezcla.js`, `camino-ui.test.mjs`, `audio.js`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.10505050505050505 - nodes in this community are weakly interconnected._
- **Why does `unir()` connect `unir` to `unir`, `escrituras.js`, `mundo.js`, `camino-camara.test.mjs`, `montarEscena`, `carretera.js`, `ciudad.js`, `mallas.js`, `escrituras.test.mjs`, `mar.js`, `escena.js`, `pista.js`, `transformar`, `arboles.js`, `manejo/escena.js`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._