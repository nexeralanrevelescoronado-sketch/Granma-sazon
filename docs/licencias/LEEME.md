# Evidencia de licencias de Granma Sazón

Aquí se guarda **la prueba** de que todo lo de terceros que usa la app es **gratis y se puede usar con fines comerciales**, y de dónde salió
cada cosa. Cada carpeta tiene la licencia o los términos tal como estaban el día que se bajaron, la fecha y un `HUELLAS.sha256` para
comprobar que nadie los cambió. Lo pidió el dueño (dic 2026): «que todo sea gratis y siempre cuidar mi propiedad intelectual».

> Explicación práctica, **no asesoría legal**. Si se vende la app o hay una disputa, un abogado puede revisar esta carpeta.

| Carpeta | Qué cubre | Licencia | ¿Pagar? | ¿Comercial? |
|---|---|---|---|---|
| `barranca/` | Cielo, texturas y modelos de Poly Haven; relieve del INEGI; Quaternius (próximo personaje) | CC0 1.0 · Términos de Libre Uso del INEGI | No | Sí |
| `voces/` | Modelo de voz Qwen3-TTS (las 5 versiones bajadas; la que hizo las voces es la 1.7B-Base) | Apache 2.0 | No | Sí |
| `oido/` | Oído de Granma: Vosk, vosk-browser 0.0.8 y los modelos de voz en español e inglés | Apache 2.0 (y componentes MIT/BSD/0BSD dentro de `vosk.js`) | No | Sí |
| `figma/` | Ilustraciones de la Lotería y fotos de platillos hechas con la IA de Figma (plan Starter del dueño) | Términos de Figma: lo generado es del cliente | No (plan gratis) | Sí, con el rótulo de IA a la vista |

**Voces (`voces/`):** las fichas `*.ficha.json` traen el número de versión exacto (`sha`) de cada modelo en Hugging Face. Coincide con el que
se usó en el equipo de trabajo (por ejemplo 1.7B-Base `fd4b2543…`), y todas dicen `license: apache-2.0`. Apache 2.0 permite el uso comercial
gratis; pide conservar el aviso de la licencia (va en Perfil → Créditos y aquí). **El timbre de la voz es otra cosa:** es de las personas
(el dueño y su mamá). Lo correcto es tener el permiso de la mamá **por escrito** (una carta sencilla: solo para la app, que lo puede retirar),
guardado fuera del repositorio.

**Figma (`figma/`):** «Customer retains all right, title, and interest in Customer's Input and Output» (Términos de IA) y una cuenta gratis
se puede usar «for business or personal purposes» (Términos de Servicio). La Política de uso aceptable pide no hacer pasar lo generado como
«solely human generated»: por eso la app siempre dice «Imagen ilustrativa generada con IA». La revisión completa está en
`docs/DERECHOS-Y-LICENCIAS.md`.

**Oído (`oido/`):** la tabla oficial de modelos de Vosk (copia del día) marca `vosk-model-small-es-0.42` y `vosk-model-small-en-us-0.15` como
«Apache 2.0»; el README del modelo en español no lo dice por sí solo, por eso guardamos la tabla. `vosk-browser-0.0.8-npm.json` es la ficha
del paquete (licencia Apache-2.0). Dentro de `vosk.js` vienen además avisos de Microsoft (licencia tipo 0BSD), Sebastian Tschan (MIT) y
Paul Johnston (BSD): todas gratis y permisivas; viajan intactos dentro del archivo.

**Sellos de tiempo:** la prueba de que **la obra del dueño** existía en una fecha está aparte, en `docs/sellos-de-tiempo/`.
