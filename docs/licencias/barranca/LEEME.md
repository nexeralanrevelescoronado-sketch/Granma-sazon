# Evidencia de licencias: Barranca de Huentitán

Esta carpeta guarda **la prueba** de que todo lo que viene de fuera en la Barranca se puede usar gratis y con fines comerciales.
Se bajó el **18 de diciembre de 2026** (UTC) directamente de cada fuente y no se edita: si algún día alguien pregunta, aquí está
qué decía la licencia el día que se tomó cada pieza.

> Esto es una explicación práctica, **no es asesoría legal**. Si algún día se vende la app a una empresa o hay una disputa,
> conviene que un abogado revise esta carpeta; para eso existe.

## En corto: ¿hay que pagar o me pueden reclamar?

| Fuente | Licencia | ¿Pagar? | ¿Uso comercial? | ¿Qué hay que cumplir? | ¿Ya se cumple? |
|---|---|---|---|---|---|
| Poly Haven (cielo, 5 texturas, 4 modelos) | CC0 1.0 (dominio público) | No | Sí | Nada (el crédito es opcional) | Sí; además se da crédito en `assets/barranca/LICENCIAS.md` |
| INEGI (relieve del cañón, Continuo de Elevaciones Mexicano) | Términos de Libre Uso de la Información del INEGI | No | Sí (inciso 1e) | Dar crédito «Fuente: INEGI, …» (1f); avisar que se transformó (1g); no aparentar aval del INEGI (1h) | Sí: la vista `#/barranca` dice la fuente, «Recortado, girado y re-muestreado por Granma Sazón; el INEGI no participó en este juego ni lo avala» |
| Quaternius, Universal Animation Library 1 y 2 (**solo para la tanda del personaje**, todavía no está en la app) | CC0 1.0 | No | Sí | Nada (el crédito es opcional) | Se dará crédito igual cuando entre |
| Mixamo (Adobe) | Términos de Adobe | — | — | **No se usa**: pide cuenta de Adobe y no deja publicar el archivo tal cual, que en una app web queda descargable | No aplica |
| three.js y otras librerías | — | — | — | **No se usan**: el motor es propio | No aplica |

**Por qué CC0 no se puede «cobrar después»:** CC0 es una renuncia **irrevocable** a los derechos de autor en todo el mundo
(ver `cc0/cc0-1.0-legalcode.txt`, sección 2: «irrevocable», «for any purpose whatsoever, including without limitation commercial»).
Lo que ya se bajó bajo CC0 sigue siendo CC0 aunque el autor cambie de opinión o la página cambie mañana. Por eso guardamos la fecha y
la copia: prueban que el día que se tomó ya era CC0. Poly Haven lo dice igual en `polyhaven/polyhaven-license.txt`: «You can use our
assets for any purpose, including commercial work», «You do not need to give credit», «You can redistribute them … even in a product you sell».

**Lo que CC0 no cubre (y cómo lo evitamos):** CC0 no da permiso sobre marcas, logotipos ni la imagen de personas reales. Ninguna pieza
usada tiene marcas, logos ni personas: son cielo, suelos, metal oxidado, un tambo, dos matorrales y una roca.

## Pieza por pieza

| Dónde está en la app | Pieza original | Autor(es) | Licencia | Ficha guardada |
|---|---|---|---|---|
| `assets/barranca/cielo.webp` | Kloofendal Overcast (Pure Sky) (`kloofendal_overcast_puresky`) | Greg Zaal | CC0 1.0 | `polyhaven/kloofendal_overcast_puresky.info.json` y `.files.json` |
| `assets/barranca/tex/empedrado-*` | Cobblestone Floor 04 (`cobblestone_floor_04`) | Rob Tuytel | CC0 1.0 | `polyhaven/cobblestone_floor_04.info.json` y `.files.json` |
| `assets/barranca/tex/concreto-*` | Concrete Floor Worn 001 (`concrete_floor_worn_001`) | Dimitrios Savva, Rico Cilliers | CC0 1.0 | `polyhaven/concrete_floor_worn_001.info.json` y `.files.json` |
| `assets/barranca/tex/oxido-*` | Rusty Metal 02 (`rusty_metal_02`) | Rob Tuytel | CC0 1.0 | `polyhaven/rusty_metal_02.info.json` y `.files.json` |
| `assets/barranca/tex/grava-*` | Rocky Gravel (`rocky_gravel`) | Dario Barresi, Dimitrios Savva | CC0 1.0 | `polyhaven/rocky_gravel.info.json` y `.files.json` |
| `assets/barranca/tex/tierra-*` | Dry Ground Rocks (`dry_ground_rocks`) | Rob Tuytel | CC0 1.0 | `polyhaven/dry_ground_rocks.info.json` y `.files.json` |
| `assets/barranca/modelos/tambo.glb` | Barrel 03 (`barrel_03`) | Serhii Khromov | CC0 1.0 | `polyhaven/barrel_03.info.json` y `.files.json` |
| `assets/barranca/modelos/matorral1.glb` | Shrub 03 (`shrub_03`) | Rico Cilliers | CC0 1.0 | `polyhaven/shrub_03.info.json` y `.files.json` |
| `assets/barranca/modelos/matorral2.glb` | Shrub 04 (`shrub_04`) | Rico Cilliers | CC0 1.0 | `polyhaven/shrub_04.info.json` y `.files.json` |
| `assets/barranca/modelos/roca.glb` | Rock 07 (`rock_07`) | Jenelle van Heerden | CC0 1.0 | `polyhaven/rock_07.info.json` y `.files.json` |

Cada `.files.json` trae la dirección exacta de cada archivo original y su huella **md5** publicada por Poly Haven: con eso se puede
comprobar que el original es el mismo. Los originales no se suben (pesan mucho); `scripts/barranca-cc0.py` los vuelve a bajar y a reducir.
Lo que se les cambió a cada uno está en `assets/barranca/LICENCIAS.md`.

## Qué hay en esta carpeta

- `cc0/cc0-1.0-legalcode.txt`: texto legal oficial de CC0 1.0 (inglés, el que vale).
- `cc0/cc0-1.0-legalcode.es.txt` y `cc0/cc0-1.0-deed.es.txt`: la traducción y el resumen en español de Creative Commons.
- `polyhaven/polyhaven-license.txt`: la página de licencia de Poly Haven ese día.
- `polyhaven/<pieza>.info.json`: nombre, autores y fecha de publicación de cada pieza, tal como los da la API de Poly Haven.
- `polyhaven/<pieza>.files.json`: los archivos originales de cada pieza con su md5.
- `inegi/inegi-terminos-libre-uso.pdf`: los Términos de Libre Uso de la Información del INEGI (el documento que permite el uso comercial).
- `inegi/inegi-terminos-de-uso.txt`: los términos del sitio del INEGI, que remiten al documento anterior.
- `quaternius/UAL1-License.txt` y `UAL2-License.txt`: la licencia que viene dentro de cada paquete de Quaternius (CC0 1.0).
- `quaternius/opengameart-UAL1.txt` y `opengameart-UAL2.txt`: la página de descarga en OpenGameArt, que marca «License(s): CC0».
- `HUELLAS.sha256`: la huella SHA-256 de cada archivo de esta carpeta y de las páginas HTML originales (que no se guardan
  porque traen código de terceros). Si alguien cambia un archivo, la huella ya no coincide.

## Si se agrega algo nuevo

Antes de usar una pieza de fuera: que sea CC0 (o una licencia que permita uso comercial sin pagar), bajar su ficha y su licencia
a esta carpeta con la fecha, agregar su renglón arriba y en `assets/barranca/LICENCIAS.md`, y volver a generar `HUELLAS.sha256`.
