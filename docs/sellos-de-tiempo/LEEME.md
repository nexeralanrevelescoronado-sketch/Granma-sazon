# Sellos de tiempo de la obra (blockchain de Bitcoin)

Prueba de que **Granma Sazón existía, tal cual, en una fecha**: el código, el juego, los textos, los dibujos, las voces y los datos.
Lo pidió el dueño (dic 2026) para blindar su propiedad intelectual. Es **gratis**: usa OpenTimestamps, un sistema abierto que
ancla la huella en la blockchain de Bitcoin; nadie, ni Granma Sazón, puede cambiar la fecha después.

## Qué hay en cada carpeta (`AAAA-MM-DD-<commit>`)

- `manifiesto.txt`: la huella SHA-256 de **cada archivo** del proyecto en ese momento, con su ruta, el commit de git y la fecha.
- `manifiesto.txt.ots`: el sello. Al servidor de sellos **solo viajó la huella del manifiesto**, nunca el código.

| Carpeta | Qué selló |
|---|---|
| `2026-12-18-87bab80` | Lo publicado en granmasazon.app ese día (`main`, commit `87bab80`, 3195 archivos, toda la historia anterior). |
| `2026-12-18-7dd21d5` | Lo anterior más el trabajo en curso de ese día (Barranca híbrida, licencias y propiedad intelectual), guardado como commit `7dd21d5` en la rama `claude/sello-2026-12-18` para poder comprobarlo archivo por archivo (3256 archivos). |

## Cómo se comprueba (cualquier persona, sin pedir permiso a nadie)

1. Instalar el cliente libre: `pip install opentimestamps-client`.
2. `ots verify docs/sellos-de-tiempo/<carpeta>/manifiesto.txt.ots` → dice en qué bloque de Bitcoin y en qué fecha quedó.
3. Para un archivo: sacar el commit (`git checkout <commit>`), `sha256sum <ruta>` y compararlo con su renglón del manifiesto.

Los primeros minutos el sello queda «pendiente»: Bitcoin tarda unas horas en confirmarlo y luego se corre `ots upgrade` sobre
el `.ots` (eso lo deja completo y ya no depende de ningún servidor).

## Cuándo sellar otra vez

Después de cada cambio grande que se publique: `node scripts/sello-tiempo.mjs` (sella `origin/main`) y, unas horas después,
`ots upgrade docs/sellos-de-tiempo/<carpeta>/manifiesto.txt.ots`.

## Lo que prueba y lo que no

Prueba **que el dueño tenía esa obra en esa fecha** (anterioridad), que es lo que sirve si alguien copia algo y dice que fue primero.
No sustituye un registro: en México la obra se puede registrar en **INDAUTOR** (con un pago oficial bajo) y la marca en el **IMPI**
(con pago oficial). Guarda una copia de estos archivos fuera de GitHub (en tu computadora o en tu Drive). No es asesoría legal.

## Estado

- 19 de diciembre de 2026: los dos sellos (`2026-12-18-87bab80` y `2026-12-18-7dd21d5`) ya están **confirmados en Bitcoin, bloque 980715**. Se comprueban con `ots verify docs/sellos-de-tiempo/<carpeta>/manifiesto.txt.ots`.
