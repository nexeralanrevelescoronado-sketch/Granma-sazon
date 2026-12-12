# Graph Report - granma-sazon  (2026-12-12)

## Corpus Check
- 338 files · ~929,770 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 5, (none) 3, .webmanifest 1)

## Summary
- 4255 nodes · 11282 edges · 170 communities (158 shown, 12 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 442 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `36360c5b`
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
- ejercicios.js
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
- vistas/loteria.js
- qa-paquete-viejo.mjs
- qa-loteria.mjs
- rondas.test.mjs
- pista.js
- escrituras.js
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
- js/descargas.js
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
- creditos.js
- js/mipersonaje.js
- qa-juegos.mjs
- vistas/fiesta.js
- validar-camino.mjs
- preguntas.js
- qa-oido-propio.mjs
- datos.js
- manejo/[[ruta]].js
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
- escrituras.test.mjs
- unir
- qa-camino-pueblos.mjs
- crearCarrera
- crearRivales
- voz.js
- qa-manejo-mar.mjs
- Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)
- SPEC · El camino por México (mapa 3D jugable)
- validar-escrituras.mjs
- Jugar juntos: patrimonio de juegos y convivencia
- ciudad.js
- manejo-inclinar.test.mjs
- mirador-vista.js
- juegos-calle.test.mjs
- transformar
- animaciones/fiesta.js
- fisica.js
- musica.js
- montarManejo
- nat
- qa-primera-vez.mjs
- SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)
- controles.js
- SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal
- habla.js
- salaEntrar
- s
- manejo-carrera.test.mjs
- svgCocina
- qa-manejo.mjs
- ref_node_assert
- qa-loteria-cache.mjs
- manejo.js
- vistas/rondas.js
- qa-manejo-carretera.mjs
- visibilidad.js
- manejo/escena.js
- distanciaKm
- ref_node_path
- camino-preguntas.test.mjs
- contenido.test.mjs
- qa-regiones.mjs
- SPEC — Manejar con amigos (parte D: en línea)
- svgRemendin
- animaciones/mipersonaje.js
- qa-manejo-carreras.mjs
- escrituras/mundo.js
- crearEstado
- camino-persistencia.test.mjs
- V
- armarSendero
- avisos
- Salas de «Manejar con amigos»: cómo están armadas
- qa-actualizar.mjs
- ref_node_path
- bus
- EN_FEMENINO
- MISIONES

## God Nodes (most connected - your core abstractions)
1. `u()` - 235 edges
2. `esc()` - 155 edges
3. `unir()` - 104 edges
4. `montarUI()` - 93 edges
5. `guardar()` - 92 edges
6. `estado()` - 92 edges
7. `pj()` - 89 edges
8. `Cambios frente al SPEC original` - 85 edges
9. `nat()` - 84 edges
10. `montar()` - 83 edges

## Surprising Connections (you probably didn't know these)
- `Manejar, parte I: lugares nuevos — la carretera de montaña (dic 2026)` --references--> `crearCarretera()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/manejo/carretera.js
- `3.1 `js/manejo/rivales.js`` --references--> `crearEstado()`  [INFERRED]
  docs/specs/SPEC-manejo-carreras.md → js/manejo/fisica.js
- `Micrófono que se trababa y modo perezoso palabra por palabra (27 nov)` --references--> `audioDelToque()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/oido-propio.js
- `Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)` --references--> `recetas()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/datos.js
- `El Camino de las Escrituras: la Biblia entera sobre su mapa (dic 2026)` --references--> `crearCamara()`  [INFERRED]
  docs/CAMBIOS-AL-SPEC.md → js/camino/camara.js

## Import Cycles
- None detected.

## Communities (170 total, 12 thin omitted)

### Community 0 - "avisos.test.mjs"
Cohesion: 0.06
Nodes (45): atender(), avisar(), b64u(), cuerpo(), DIAS_DE_FALLO, endpointValido(), firmaVapid(), huella() (+37 more)

### Community 1 - "unir"
Cohesion: 0.10
Nodes (43): emblemaDe(), abanico(), arbusto(), armarMirador(), azar(), barandal(), BARRANCA, barrancaPared() (+35 more)

### Community 2 - "escrituras.js"
Cohesion: 0.10
Nodes (42): aAltura(), azar(), frondoso(), hojaPalma(), matorral(), nivel(), palma(), pino() (+34 more)

### Community 3 - "build.mjs"
Cohesion: 0.04
Nodes (39): RAIZ, SALIDA, audioFiles, audios, bibliaFiles, capas(), esc(), fuente() (+31 more)

### Community 4 - "validar.mjs"
Cohesion: 0.10
Nodes (37): AQUI, ARCHIVO, BIBLIA_CON_DERECHOS, CAMPOS, claves(), contiene(), esc(), esTexto() (+29 more)

### Community 5 - "glosario-biblia-auto.mjs"
Cohesion: 0.08
Nodes (30): auto, B, base, derivarEn(), derivarEs(), distancia(), ESCRIBIR, esNombre() (+22 more)

### Community 6 - "u"
Cohesion: 0.08
Nodes (74): red(), FLAGS, VERSIONES, versionesDe(), versionPorId(), getPassage(), abrirAyuda(), tarjetaHTML() (+66 more)

### Community 7 - "provider.js"
Cohesion: 0.15
Nodes (11): BibleProvider, PROXY_URL, libros(), LocalPublicDomain, parsearReferencia(), listBooks(), proveedorDe(), proveedores (+3 more)

### Community 8 - "gen-personajes.mjs"
Cohesion: 0.13
Nodes (23): Granma cocinando: una escena para cada paso de cada receta (dic 2026), Manos con dedos y la pala bien agarrada (dic 2026), accionDePaso(), brazoD(), brazoI(), cuenco(), ESCENAS, f() (+15 more)

### Community 9 - "publicar.yml"
Cohesion: 0.10
Nodes (20): concurrency, cancel-in-progress, group, jobs, publicar, name, on, push (+12 more)

### Community 10 - "app.js"
Cohesion: 0.08
Nodes (41): alPonerAlDia(), encabezado, icono(), ICONOS, main, nav, navegar(), pintarCromo() (+33 more)

### Community 12 - "mapa-escrituras.mjs"
Cohesion: 0.08
Nodes (18): aMar, arcos, aristas, aTierra, CAJA, campo, COLS, FILAS (+10 more)

### Community 13 - "qa-animaciones.mjs"
Cohesion: 0.05
Nodes (28): ROPAS, ./assets/animaciones/index.js, ejs, errores, fallas, hist, malas, nom (+20 more)

### Community 14 - "scripts"
Cohesion: 0.07
Nodes (26): description, engines, node, name, private, scripts, biblia, build (+18 more)

### Community 15 - "qa-juntos.mjs"
Cohesion: 0.11
Nodes (10): ./js/cuenta.js, abrir(), { chromium }, D, errores, estado(), fallas, R (+2 more)

### Community 16 - "qa-hablar-glosario.mjs"
Cohesion: 0.13
Nodes (13): abrir(), CAPT, { chromium }, ejs, errores, estado(), fallas, glos (+5 more)

### Community 17 - "Cambios frente al SPEC original"
Cohesion: 0.03
Nodes (73): 16 playas nuevas en la vista 360 (dic 2026), Aprender hablando y escuchando, modo perezoso, porras y turnos de voz (26 nov), Arranque a prueba de fallas (iPhone nuevo que se quedaba «cargando»), Aviso de privacidad y términos al empezar; avisos desde el inicio (27 nov), Avisos con días y «Te espero en clase» (27 nov), Banco de rendimiento de la vista 360 y del mapa (dic 2026), Biblia: texto intacto y glosario formal, Cambios frente al SPEC original (+65 more)

### Community 18 - "qa-pruebas.mjs"
Cohesion: 0.14
Nodes (11): cap1, dic, errores, fallas, hist, pal, pregunta(), RAIZ (+3 more)

### Community 19 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (22): CARAS, ceja(), cejas(), cuerpoBase(), ESTADOS_GRANMA, EXTRAS, G, HOMBRO (+14 more)

### Community 20 - "montarUI"
Cohesion: 0.11
Nodes (51): montarUI(), abrirDestinos(), abrirHoja(), abrirMirador(), abrirPostal(), abrirViaje(), aceptarViaje(), actualizar() (+43 more)

### Community 21 - "mallas.js"
Cohesion: 0.09
Nodes (38): 2.4 Mallas (formato de `mallas.js`, cada una ≤ 150 000 vértices, `Uint32` solo si pasa de 65 535, todas pasan `validar`), 2.3 Lo que devuelve, Acum, aRGB(), armar(), cinta(), color, conteos() (+30 more)

### Community 22 - "gen-logo.mjs"
Cohesion: 0.25
Nodes (7): C, { chromium }, icono(), ICONOS, LOGO, olla(), RAIZ

### Community 23 - "build-biblia.py"
Cohesion: 0.31
Nodes (4): bajar(), desde_scrollmapper(), desde_web(), limpiar()

### Community 24 - "escena.js"
Cohesion: 0.09
Nodes (36): clamp(), crearGobernador(), crearRitmo(), fin(), ahora(), ANCHOS, BANCA, COLOR_ORO (+28 more)

### Community 25 - "qa-escucha.mjs"
Cohesion: 0.11
Nodes (16): abrir(), CAPT, { chromium }, errores, estado(), fallas, hist, izq (+8 more)

### Community 26 - "Esquemas exactos (copiados de `data/*.json`)"
Cohesion: 0.20
Nodes (9): Capítulo / lección — `data/historia.json` → `capitulos[]`, Consejo del Abuelo — `data/consejos.json`, Cotorreo — `data/cotorreo.json`, Esquemas exactos (copiados de `data/*.json`), Glosario al toque (obligatorio al agregar contenido), Glosario bíblico (completo), Historia 2, pláticas, frases coloquiales y reglas (fuente directa en JSON: `scripts/datos/*.json`), Receta — `data/recetas.json` (+1 more)

### Community 27 - "Derechos y licencias de Granma Sazón"
Cohesion: 0.08
Nodes (23): 1. Lo que es propio (creación original del proyecto), 2. Lo que es de dominio público, 3. Lo que es de terceros (con licencia abierta), 4. Servicios que usa el teléfono (no son de la app), 5. Privacidad y voz, 6. Lo que le toca al dueño (no se puede resolver desde el código), 7. Regla para lo que venga, Derechos y licencias de Granma Sazón (+15 more)

### Community 28 - "juntos.test.mjs"
Cohesion: 0.15
Nodes (34): enlaceWhatsApp(), urlApp(), animar(), agregar(), caja(), CLAVE, conNombre(), escoger() (+26 more)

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

### Community 35 - "ejercicios.js"
Cohesion: 0.10
Nodes (55): confetiMexicano(), tortillaPierde(), Verificador propio de voz («que me escuche Granma, aquí en mi teléfono»), BORRADO_MS, comillas(), jugar(), borrarLuego(), delegado() (+47 more)

### Community 36 - "sw.js"
Cohesion: 0.18
Nodes (11): aUrl(), CLASE, LOTERIA, MATERIA, NUCLEO, precargarLoteria(), RECORDATORIOS, textoDelAviso() (+3 more)

### Community 37 - "Granma Sazón — instrucciones para Claude"
Cohesion: 0.20
Nodes (9): Contenido de la app: usa siempre la skill `contenido-granma`, Granma Sazón — instrucciones para Claude, Mapa de Graphify, Regla permanente: diseñar, animar y dibujar siempre con las skills de diseño, Regla permanente: empezar recomendando modelo y esfuerzo, Regla permanente: este repositorio es lo único que se toca, Regla permanente: si es de internet o de IA, se avisa que puede tener errores, Regla permanente: todo va en granmasazon.app (+1 more)

### Community 38 - "ref_node_module"
Cohesion: 0.04
Nodes (41): errores, fallas, librosDistintos, RAIZ, srv, TIPOS, errores, estado (+33 more)

### Community 39 - "[archivo].js"
Cohesion: 0.67
Nodes (3): onRequest(), pedirEstatico(), PERMITIDOS

### Community 40 - "estado"
Cohesion: 0.10
Nodes (39): El camino por México (dic 2026), cadenaUnica(), canalMusica(), desbloquear(), leerVolumenes(), limitar(), ponerVolumen(), sfx() (+31 more)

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
Nodes (82): 1. Piezas y quién las escribe, 2.1 Trazo, 2.2 Sección, 2.4 Pruebas (`test/manejo-carretera.test.mjs`), 2. `js/manejo/carretera.js` (ayudante 1), 3.1 `fisica.js`: piso fuera del asfalto, 3.2 `js/manejo/reglas-carretera.js`, 3.3 `js/manejo/trafico.js` (+74 more)

### Community 46 - "permisos.js"
Cohesion: 0.10
Nodes (51): logoVapor(), «Mijo» o «mija», botón «Actualizar» y permisos con un botón (26 nov), aplicarActualizacion(), buscarActualizacion(), hayNueva(), mostrarAviso(), puedeSola(), versionInstalada() (+43 more)

### Community 47 - "qa-historia1.mjs"
Cohesion: 0.13
Nodes (10): abrir(), CAPT, errores, estado(), fallas, h1, IDS, R (+2 more)

### Community 48 - "montarPlano"
Cohesion: 0.08
Nodes (57): ajustarZonasTactiles(), ANCHO, anclarZoom(), anilloAPath(), bonito(), clamp(), COLOR_DEFECTO, colorDe() (+49 more)

### Community 49 - "manejo.js"
Cohesion: 0.17
Nodes (18): BAJA, costaDe(), hayCarretera(), lugaresManejo(), MAR_POR_ESTADO, MAR_POR_LUGAR, MAR_POR_ZONA, ok() (+10 more)

### Community 50 - "Recordatorio diario: cómo está armado"
Cohesion: 0.33
Nodes (5): Cómo saber si están llegando, Límites del plan gratis, Recordatorio diario: cómo está armado, Secretos (solo en Cloudflare, nunca en el repositorio), Volver a publicar el despertador

### Community 54 - "vistas/loteria.js"
Cohesion: 0.21
Nodes (22): convivencia(), loteria(), siguienteNivel(), mmss(), api(), montar(), celebrar(), crear() (+14 more)

### Community 55 - "qa-paquete-viejo.mjs"
Cohesion: 0.13
Nodes (12): errores, estado, fallas, idsViejas, paq, R, reg, sinaloa (+4 more)

### Community 56 - "qa-loteria.mjs"
Cohesion: 0.14
Nodes (8): CAPT, { chromium }, errores, fallas, R, srv, TIPOS, U

### Community 57 - "rondas.test.mjs"
Cohesion: 0.13
Nodes (28): Jarabe Tapatío y motor por secciones, hz(), notasDelAcorde(), unidadesPorCompas(), choques(), clase(), clasesDelAcorde(), compasesDe() (+20 more)

### Community 58 - "pista.js"
Cohesion: 0.06
Nodes (45): aabbDe(), bandera(), C, c01(), cajaO(), cifras(), Cons, crearGeoCircuito() (+37 more)

### Community 59 - "escrituras.js"
Cohesion: 0.21
Nodes (20): escrituras(), mapaEscrituras(), armarPlan(), capitulosDe(), diaDe(), guardarAvance(), lecturaDelDia(), leerAvance() (+12 more)

### Community 60 - "qa-pelicula.mjs"
Cohesion: 0.06
Nodes (20): ./js/audio.js, ./js/musica.js, abrir(), { chromium }, errores, estado(), fallas, R (+12 more)

### Community 62 - "manejo/escena.js"
Cohesion: 0.11
Nodes (19): c01(), clamp(), Cons, crearCarril(), crearPeatones(), colocar(), paso(), reiniciar() (+11 more)

### Community 63 - "loteria/[[ruta]].js"
Cohesion: 0.10
Nodes (33): atender(), codigoValido(), ESPERA_INICIO, hex(), json(), jugadorDe(), leer(), limpiarViejas() (+25 more)

### Community 64 - "crearSalaEnLinea"
Cohesion: 0.08
Nodes (37): colorDe(), COLORES, crearSalaEnLinea(), alCaer(), altaJugador(), cerrarDefinitivo(), cerrarSocket(), conectar() (+29 more)

### Community 65 - "qa-manejo-en-linea.mjs"
Cohesion: 0.09
Nodes (15): ORIGEN, CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores (+7 more)

### Community 66 - "qa-loteria-familia.mjs"
Cohesion: 0.09
Nodes (19): CAPT, [cg, cb], { chromium }, codigo, db, env, errores, estado() (+11 more)

### Community 67 - "mundo.js"
Cohesion: 0.04
Nodes (61): 10. «Mirar alrededor»: vista 360 dibujada y km en línea recta (pedido del dueño, dic 2026), EMBLEMAS, FAMILIAS, IDS_RUTA, VARIANTES, ACCESORIOS, ALTURA, ambienteDe() (+53 more)

### Community 68 - "camino/ui.js"
Cohesion: 0.07
Nodes (62): ahoraMs(), alternarInteres(), alternarZona(), ANCHO_LATERAL, armarTarjetas(), bonito(), cero(), CHIP() (+54 more)

### Community 69 - "camino-destinos-datos.test.mjs"
Cohesion: 0.09
Nodes (34): ALCOHOL, ALCOHOL_EXACTO, ARCHIVO_DESTINOS, CAMPOS, cargarContexto(), coma(), DIST_MIN_MAPA, dosDecimales() (+26 more)

### Community 70 - "crearJuego"
Cohesion: 0.14
Nodes (25): 8.6 Efectos en los demás módulos, completo(), crearJuego(), autocaminar(), cancelar(), contar(), guardarPos(), llegarAMeta() (+17 more)

### Community 71 - "Granma Sazón"
Cohesion: 0.13
Nodes (12): Animaciones (`assets/animaciones/`), Calidad medida, Cómo funciona el modo sin internet, Derechos y licencias, Ejecutar, Estructura, Flujo de trabajo, Granma Sazón (+4 more)

### Community 72 - "js/descargas.js"
Cohesion: 0.12
Nodes (36): Comida italiana, Cómo extender la app (estructura lista para crecer), Más contenido, Premium de $50 MXN, Recetas subidas por usuarios, instalar(), paquetes(), activos (+28 more)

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
Cohesion: 0.08
Nodes (24): codigos, dura(), ff(), frases, guardar(), porCodigo, RAIZ, SALIDA (+16 more)

### Community 77 - "montarEscena"
Cohesion: 0.09
Nodes (37): proyectarConMatriz(), ahora(), bonito(), difAng(), fin(), matEsc(), matPose(), montarEscena() (+29 more)

### Community 78 - "manejo-trafico.test.mjs"
Cohesion: 0.09
Nodes (33): clamp(), crearArbitroCarretera(), avance(), evento(), limiteDeS(), limiteEn(), proy(), revisar() (+25 more)

### Community 79 - "Créditos y procedencia de Granma Sazón"
Cohesion: 0.29
Nodes (6): Créditos y procedencia de Granma Sazón, De terceros, Música y sonido, Notas, Personajes y dibujos, Textos y juegos

### Community 80 - "crearRenderer"
Cohesion: 0.11
Nodes (40): 4.4 `render.js` (A2) — renderer WebGL propio, ahora(), crearRenderer(), alContextoPerdido(), alContextoRecuperado(), aplicarTamano(), atributosMalla(), calidad() (+32 more)

### Community 81 - "qa-camino.mjs"
Cohesion: 0.07
Nodes (17): abrir(), avisos, CAPT, cerrarHoja(), { chromium }, dormir(), errores, estadoBase() (+9 more)

### Community 82 - "qa-rondas.mjs"
Cohesion: 0.15
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 83 - "receta.js"
Cohesion: 0.20
Nodes (22): alternar(), avisosDisponibles(), notificar(), nuevo(), pedirPermisoDeAviso(), reiniciar(), restante(), revisar() (+14 more)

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
Nodes (19): 4.7 `mundo.js` (A3), crearProyector(), E, estadoEn(), m(), t(), CAMPOS, MAX_PUEBLOS (+11 more)

### Community 88 - "creditos.js"
Cohesion: 0.08
Nodes (21): CON_CODIGO, creditosMd(), dibujos, GRUPOS, GS, musica, NOTAS, PROPIO (+13 more)

### Community 89 - "js/mipersonaje.js"
Cohesion: 0.14
Nodes (26): resumen(), resumen(), resumen(), alcanza(), arco(), bandolon(), CUERPOS, flor() (+18 more)

### Community 90 - "qa-juegos.mjs"
Cohesion: 0.17
Nodes (9): abrir(), { chromium }, D, errores, estado(), fallas, R, srv (+1 more)

### Community 91 - "vistas/fiesta.js"
Cohesion: 0.18
Nodes (24): El patio de Granma: cuarto lugar de la fiesta, con su canción (dic 2026), actualizarLugares(), actualizarMusicos(), avanceEscenario(), ESCENARIOS, FOCOS, fondo(), fondoFeria() (+16 more)

### Community 92 - "validar-camino.mjs"
Cohesion: 0.08
Nodes (32): Reto de la vista 360 (dic 2026), RETO_INFO, INSIGNIAS, ALCANCES, ALCOHOL, armarCamino(), bil(), cargarContexto() (+24 more)

### Community 93 - "preguntas.js"
Cohesion: 0.20
Nodes (28): crearAzar(), mezclarCon(), normalizarTexto(), semillaNum(), algunoParecido(), armarComer(), armarMision(), armarOpciones() (+20 more)

### Community 94 - "qa-oido-propio.mjs"
Cohesion: 0.09
Nodes (16): ./js/oido-propio.js, CAPT, { chromium }, ejs, errores, estado, fallas, hastaHablar() (+8 more)

### Community 95 - "datos.js"
Cohesion: 0.12
Nodes (29): 1. Reglas duras del repo (aplican a todo), 4.14 `vistas/camino.js` (A4b), camino(), cargarJSON(), CARGAS, cotorreos(), historia2(), historia3() (+21 more)

### Community 96 - "manejo/[[ruta]].js"
Cohesion: 0.16
Nodes (19): atender(), codigoValido(), CUPO_PASEO, cupoDe(), INTENTOS, json(), leer(), lugarPublico() (+11 more)

### Community 97 - "camino-camara.test.mjs"
Cohesion: 0.10
Nodes (23): armar(), encuadreMapa(), DIST_MAX, DIST_MIN, distanciaParaEncuadrar(), extremosNdcY(), factorAspecto(), FOV_BASE (+15 more)

### Community 98 - "verificar-originales.mjs"
Cohesion: 0.14
Nodes (26): comprobar(), consHe(), esNT(), FINALES, formaEnAT(), griegoNT(), _he, hebreo() (+18 more)

### Community 99 - "Sala"
Cohesion: 0.20
Nodes (6): adjunto(), cerrar(), enviar(), fin(), red(), Sala

### Community 100 - "manejo.js"
Cohesion: 0.13
Nodes (27): ANIMALES, cerrarSala(), cerrarSiSalio(), claxon(), conectar(), crearPuente(), enlaceInvitacion(), entrarPublica() (+19 more)

### Community 101 - "destinos.js"
Cohesion: 0.18
Nodes (21): armarViaje(), cadena(), cmp(), coincidencias(), coordOk(), esParada(), ESTADOS_POR_ZONA, filtrar() (+13 more)

### Community 102 - "manejo-mar.test.mjs"
Cohesion: 0.24
Nodes (10): clamp(), crearArbitroMar(), evento(), limiteEn(), revisar(), cruzaPuerta(), formatoTiempo(), num() (+2 more)

### Community 103 - "manejo-salas.test.mjs"
Cohesion: 0.10
Nodes (21): SALAS_PUBLICAS, limpiarApodo(), CARRERA_MAX_MS, CUENTA_MS, ESPERA_HOLA_MS, ESPERA_VACIA_MS, GESTOS, VEHICULOS (+13 more)

### Community 104 - "qa-cocina-paginas.mjs"
Cohesion: 0.18
Nodes (7): { chromium }, errores, fallas, pasos, R, srv, T

### Community 105 - "vistas/pelicula.js"
Cohesion: 0.18
Nodes (32): ACCIONES, vozActiva(), accionDe(), anterior(), cuadrosDe(), DESPEDIDA, duracionDe(), duracionTotal() (+24 more)

### Community 106 - "montar"
Cohesion: 0.11
Nodes (42): apodoAuto(), salidaDe(), esc(), fmtReto(), fmtTiempo(), kmTxt(), montar(), avisar() (+34 more)

### Community 107 - "4. Contratos de los módulos"
Cohesion: 0.14
Nodes (15): 4.10 `juego.js` (A4a) — lógica pura (sin DOM, sin WebGL, probada en Node), 4.11 `preguntas.js` (A4a), 4.12 `ui.js` (A4b) — interfaz DOM sobre el mundo, 4.13 `plano.js` (A4b) — respaldo sin 3D (mismo juego), 4.1 `mates.js` (A1), 4.2 `triangular.js` (A1), 4.3 `mallas.js` (A1), 4.5 `camara.js` (A2) (+7 more)

### Community 108 - "mezcla.js"
Cohesion: 0.35
Nodes (13): esObj(), hoyLocal(), limpiarSello(), limpiarViaje(), masVieja(), mezclarCamino(), num(), pad() (+5 more)

### Community 109 - "escrituras.test.mjs"
Cohesion: 0.16
Nodes (16): colocarLugares(), aGeo(), aMundo(), ANCHO, CAJA, FONDO, KM_POR_UNIDAD, kmEntre() (+8 more)

### Community 110 - "unir"
Cohesion: 0.13
Nodes (65): Faro del Comercio y Cristo de las Noas con más detalle (dic 2026), 1.1 Árbitro del mar (`js/manejo/reglas-mar.js`), 1. El mar (`js/manejo/mar.js`), reconstruirEmblemas(), caja(), cilindro(), esfera(), prisma() (+57 more)

### Community 111 - "qa-camino-pueblos.mjs"
Cohesion: 0.15
Nodes (9): CAPT, { chromium }, fallas, GL, mundo, R, say, srv (+1 more)

### Community 112 - "crearCarrera"
Cohesion: 0.19
Nodes (20): clamp(), crearCarrera(), avance(), cuenta(), estado(), evento(), fase(), focosEn() (+12 more)

### Community 113 - "crearRivales"
Cohesion: 0.20
Nodes (21): crearEstado(), superficie(), azar(), clamp(), COLORES, crearRivales(), avanzar(), cajas() (+13 more)

### Community 114 - "voz.js"
Cohesion: 0.15
Nodes (22): La película de Granma: arreglos de la revisión independiente (dic 2026), La voz real de Granma: todo listo para cuando lleguen las grabaciones (dic 2026), cancelarVoz(), cargarMapa(), claveAudio(), claveGranma(), decir(), decirPreferido() (+14 more)

### Community 115 - "qa-manejo-mar.mjs"
Cohesion: 0.08
Nodes (14): CAPT, { chromium }, env, estadoApp, fallas, GL, navegadores, persona() (+6 more)

### Community 116 - "Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)"
Cohesion: 0.67
Nodes (3): Historia 1 ampliada: de 6 a 21 capítulos (dic 2026), Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026), Segunda vuelta de la lección anterior: que nadie vea «4 recetas» y encuentre una (dic 2026)

### Community 117 - "SPEC · El camino por México (mapa 3D jugable)"
Cohesion: 0.11
Nodes (18): 0. Derechos: de dónde sale cada cosa (esto se documenta en `docs/DERECHOS-Y-LICENCIAS.md` y `CREDITS.md`), 11. Pueblos ligeros: muchos pueblos y playas en el mapa (pedido del dueño, dic 2026), 2. Convenciones del mundo 3D, 3. Archivos y quién los escribe, 5. Juego: reglas, 6. Contenido de las paradas (`scripts/datos/camino/<grupo>.json`), 7. Pruebas y QA (criterios de aceptación), 8.1 Qué se agrega (+10 more)

### Community 118 - "validar-escrituras.mjs"
Cohesion: 0.25
Nodes (10): armarEscrituras(), AVISO, bil(), CAJA, contiene(), IDIOMAS, J(), norm() (+2 more)

### Community 119 - "Jugar juntos: patrimonio de juegos y convivencia"
Cohesion: 0.20
Nodes (9): Decisiones que conviene saber, Diagnóstico (antes de empezar), Etapa 2: juegos de la calle (`#/juegos`), Etapa 5: Sancho Panza y el dibujo de Remendín, Etapas, Fuentes de la historia, Jugar juntos: patrimonio de juegos y convivencia, Mapa de integración (etapa 1) (+1 more)

### Community 120 - "ciudad.js"
Cohesion: 0.11
Nodes (26): arcoL(), C, c01(), cajaL(), Cons, crearRng(), cuadL(), discoL() (+18 more)

### Community 121 - "manejo-inclinar.test.mjs"
Cohesion: 0.22
Nodes (14): anguloDelJuego(), crearInclinar(), alSensor(), anguloPantalla(), oir(), giroDeInclinacion(), INCLINACION_MAX, inclinacionLateral() (+6 more)

### Community 122 - "mirador-vista.js"
Cohesion: 0.40
Nodes (9): Giroscopio de «Mirar alrededor»: de pie, reclinado y acostado (dic 2026), abrirVisor(), diferenciaRumbo(), direccionSol(), gradosPorPixel(), inclinacionInicial(), norm360(), suave() (+1 more)

### Community 123 - "juegos-calle.test.mjs"
Cohesion: 0.20
Nodes (7): APUESTA, CULPA, D, FEO, IDS, R, textos

### Community 124 - "transformar"
Cohesion: 0.31
Nodes (17): 1. Reglas duras (las del repo), transformar(), bola(), c01(), camioneta(), COLORES, Cons, construirRueda() (+9 more)

### Community 125 - "animaciones/fiesta.js"
Cohesion: 0.25
Nodes (7): COLORES, MAX_CONFETI, GOLPE, MAX_PEGADAS, MAX_TORTILLAS, PEGADA_MS, TRICOLOR

### Community 126 - "fisica.js"
Cohesion: 0.11
Nodes (25): 2. Física de agua (`js/manejo/fisica.js`), cajaOk(), chocarUnaVez(), circulos(), dentro(), kmh(), kTierra(), limpiar() (+17 more)

### Community 127 - "musica.js"
Cohesion: 0.24
Nodes (12): fundido(), soltar(), ACORDES, armar(), leer(), MAESTRO, parar(), pico() (+4 more)

### Community 128 - "montarManejo"
Cohesion: 0.08
Nodes (41): alejarDeCajas(), crearCamaraManejo(), difAng(), fin(), FOV_EXTRA, FOV_PRIMERA, FOV_TERCERA, fovPara() (+33 more)

### Community 129 - "nat"
Cohesion: 0.10
Nodes (68): confeti(), lluviaTortillas(), Historia 3 «Las fiestas de mi familia» y ocho recetas de fiesta (26 nov), pantalla(), historia(), historiaDe(), mapaDe(), platicas() (+60 more)

### Community 132 - "qa-primera-vez.mjs"
Cohesion: 0.22
Nodes (6): { chromium }, ENTORNOS, fallas, R, srv, TIPOS

### Community 133 - "SPEC — Manejar por México (parte A: manejo, cámara y ciudad de prueba)"
Cohesion: 0.18
Nodes (10): 2. Convenciones (todas las piezas), 3. Archivos y quién los escribe, 4.1 `fisica.js`, 4.2 `reglas.js`, 4.3 `ciudad.js`, 4.4 `vehiculos.js`, 4. Contratos, 5. Escena y vista (principal) (+2 more)

### Community 134 - "controles.js"
Cohesion: 0.17
Nodes (19): crearControles(), destruir(), leer(), mando(), soltar(), fin(), giroDeArrastre(), lim() (+11 more)

### Community 135 - "SPEC — Manejar, parte E: el mar, personas, juego en vivo abierto y pantalla horizontal"
Cohesion: 0.17
Nodes (11): 3. Lancha y moto acuática (`js/manejo/vehiculos.js`), 4. Personas caminando (`js/manejo/peatones.js`), 5. En vivo abierto (salas públicas), 6. Pantalla horizontal, 7. Pruebas, 8.1 Manejar moviendo el celular (`js/manejo/inclinar.js`), 8.2 Frases fijas (`js/vistas/manejo-amigos.js`, `servidor/salas/sala.js`), 8.3 Pruebas (+3 more)

### Community 136 - "habla.js"
Cohesion: 0.12
Nodes (29): iniciarAnimaciones(), ANTIGUOS, CERRADOS, crearSvg(), estadoPj(), ESTADOS, estadoValido(), hablando() (+21 more)

### Community 137 - "salaEntrar"
Cohesion: 0.57
Nodes (7): crearSala(), normCodigo(), textoError(), avisoSala(), leerApodo(), salaCrear(), salaEntrar()

### Community 139 - "manejo-carrera.test.mjs"
Cohesion: 0.16
Nodes (17): 2.5 Pruebas (`test/manejo-pista.test.mjs`), arco(), avanzarPose(), CACHE, caminoCircuito(), jugadorEn(), pista(), pistaDeTramos() (+9 more)

### Community 140 - "svgCocina"
Cohesion: 0.21
Nodes (12): Granma nueva: más llenita y más tierna (dic 2026), fondo(), mesa(), guardar(), iniciar(), leer(), svgCocina(), cabeza() (+4 more)

### Community 141 - "qa-manejo.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 142 - "ref_node_assert"
Cohesion: 0.09
Nodes (8): PISTAS, mar, derecha(), en(), R, huella(), leer(), { paquetes }

### Community 143 - "qa-loteria-cache.mjs"
Cohesion: 0.22
Nodes (7): { chromium }, errores, estado, fallas, R, srv, T

### Community 144 - "manejo.js"
Cohesion: 0.11
Nodes (18): 1. Cómo se elige un lugar, 2. Pueblo mágico (`pueblo`), 3. Carretera de montaña (`montana`), 4. Cómo se comprueba, SPEC — Manejar: lugares nuevos para pasear (dic 2026), crearCiudad(), armarLugar(), cargarCSS() (+10 more)

### Community 145 - "vistas/rondas.js"
Cohesion: 0.20
Nodes (18): Etapa 3: rondas (`#/rondas`), Probar en local, ctxDe(), sonidoActivo(), rondas(), crearMotor(), armar(), poner() (+10 more)

### Community 146 - "qa-manejo-carretera.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 147 - "visibilidad.js"
Cohesion: 0.53
Nodes (5): alCambiar(), aplicar(), forzarOculta(), pausadas, pausarSiOculta()

### Community 148 - "manejo/escena.js"
Cohesion: 0.10
Nodes (21): D_NUBES, puntoEnAnillo(), m4, suave(), v3, mallaSombra(), SOMBRA_COLOR, UNIFORMS_MUNDO (+13 more)

### Community 149 - "distanciaKm"
Cohesion: 0.16
Nodes (18): distanciaKm(), cercanos(), coordOk(), puntoCardinal(), ROSA, rumboEntre(), bilHTML(), hablaVisibleAntes() (+10 more)

### Community 150 - "ref_node_path"
Cohesion: 0.09
Nodes (18): huellas(), RAIZ, VERSIONES_PD, {chromium}, DOCS, esc(), fmt(), md (+10 more)

### Community 151 - "camino-preguntas.test.mjs"
Cohesion: 0.12
Nodes (15): MISIONES, PREGUNTAS_POR_MISION, CDM, GDL, LAP, MAZ, palabras4(), PES (+7 more)

### Community 152 - "contenido.test.mjs"
Cohesion: 0.08
Nodes (27): CLAVE, COLOQUIAL, coloquialesEn(), notaColoquial(), TITULO, otros(), armarEscucha(), material() (+19 more)

### Community 153 - "qa-regiones.mjs"
Cohesion: 0.17
Nodes (10): CAPT, { chromium }, errores, estado, fallas, grupos, R, reg (+2 more)

### Community 154 - "SPEC — Manejar con amigos (parte D: en línea)"
Cohesion: 0.18
Nodes (10): 1. Qué se puede hacer, 2.1 Función de Pages `functions/api/manejo/[[ruta]].js`, 2.2 Durable Object `Sala` (`servidor/salas/sala.js`), 2. Arquitectura, 3. Lugares y cupo, 4. Protocolo (WebSocket, JSON), 5. Cliente `js/manejo/en-linea.js`, 6. La vista (`#/manejar/sala/{CODIGO}`) (+2 more)

### Community 155 - "svgRemendin"
Cohesion: 0.60
Nodes (5): boton(), pivote(), puntada(), rizo(), svgRemendin()

### Community 156 - "animaciones/mipersonaje.js"
Cohesion: 0.70
Nodes (4): darVida(), GESTOS, programarParpadeo(), sinMovimiento()

### Community 157 - "qa-manejo-carreras.mjs"
Cohesion: 0.20
Nodes (8): CAPT, { chromium }, estadoApp, fallas, GL, R, srv, TIPOS

### Community 158 - "escrituras/mundo.js"
Cohesion: 0.17
Nodes (21): lerp(), FALLA, MACIZOS, SIERRAS, U_POR_GRADO, VERDOR, armarMundo(), altura() (+13 more)

### Community 159 - "crearEstado"
Cohesion: 0.17
Nodes (11): 1. Piezas y quién las escribe, 2.1 Catálogo (exactamente estos 5, en este orden), 2.2 Sección y piso, 2.3 Lo que devuelve, 2. `js/manejo/pista.js` (ayudante 1), 3.1 `js/manejo/rivales.js`, 3.2 `js/manejo/carrera.js`, 3.3 Pruebas (`test/manejo-carrera.test.mjs`) (+3 more)

### Community 160 - "camino-persistencia.test.mjs"
Cohesion: 0.14
Nodes (9): MISIONES, datos, IDS, juegoDe(), mem, mundo, oyentes, puts (+1 more)

### Community 161 - "V"
Cohesion: 0.67
Nodes (4): matrices(), proyectar(), ojo(), V()

### Community 162 - "armarSendero"
Cohesion: 0.67
Nodes (3): armarSendero(), libroDeCapitulo(), sDeCapitulos()

### Community 164 - "Salas de «Manejar con amigos»: cómo están armadas"
Cohesion: 0.33
Nodes (5): Límites del plan gratis, Privacidad, Salas abiertas (en vivo, parte E), Salas de «Manejar» en línea: cómo están armadas, Volver a publicar el Worker

### Community 165 - "qa-actualizar.mjs"
Cohesion: 0.22
Nodes (8): errores, estado, fallas, ok(), R, srv, TIPOS, version()

### Community 166 - "ref_node_path"
Cohesion: 0.08
Nodes (19): Recetas por región, con su historia (fase 1, 27 nov), Revisión de riesgos de las historias (27 nov), enFrases(), oirHistoria(), textoHistoria(), B, formas, G (+11 more)

## Knowledge Gaps
- **9 isolated node(s):** `./vistas/pelicula.js`, `avisos`, `bus`, `EN_FEMENINO`, `MISIONES` (+4 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1643 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `u()` connect `u` to `nat`, `habla.js`, `salaEntrar`, `app.js`, `manejo.js`, `vistas/rondas.js`, `manejo/escena.js`, `montarUI`, `distanciaKm`, `contenido.test.mjs`, `escena.js`, `juntos.test.mjs`, `ejercicios.js`, `estado`, `permisos.js`, `montarPlano`, `vistas/loteria.js`, `escrituras.js`, `loteria/[[ruta]].js`, `camino/ui.js`, `js/descargas.js`, `montarEscena`, `receta.js`, `vistas/fiesta.js`, `datos.js`, `manejo.js`, `vistas/pelicula.js`, `montar`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `unir()` (e.g. with `1. Reglas duras (las del repo)` and `1. El mar (`js/manejo/mar.js`)`) actually correct?**
  _`unir()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **What connects `./vistas/pelicula.js`, `avisos`, `bus` to the rest of the system?**
  _9 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `avisos.test.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.06464646464646465 - nodes in this community are weakly interconnected._
- **Why does `Cambios frente al SPEC original` connect `Cambios frente al SPEC original` to `nat`, `ejercicios.js`, `ref_node_path`, `Granma Sazón`, `gen-personajes.mjs`, `svgCocina`, `unir`, `permisos.js`, `voz.js`, `Lección: el paquete bajado hace días se quedaba viejo y el aviso «Actualizar» se perdía (dic 2026)`, `rondas.test.mjs`, `mirador-vista.js`, `vistas/fiesta.js`, `validar-camino.mjs`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `montarUI()` (e.g. with `abrirViaje()` and `actualizar()`) actually correct?**
  _`montarUI()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Should `unir` be split into smaller, more focused modules?**
  _Cohesion score 0.10241545893719807 - nodes in this community are weakly interconnected._