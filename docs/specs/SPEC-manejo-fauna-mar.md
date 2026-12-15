# SPEC: Vida en el mar, delfines y tortugas (Manejar, parte AO)

Delfines y tortugas marinas en la bahía de Manejar. Son de adorno y enseñan a convivir con la vida del mar: los delfines deciden si se
acercan, y las tortugas se cuidan pasando despacio.

## Archivos

| Archivo | Qué hace |
|---|---|
| `js/manejo/fauna-mar.js` | Lógica pura con semilla: `crearFauna(mar, { semilla })`, `mallaDelfin()`, `mallaTortuga()`, `MANADAS`, `TORTUGAS`, `FAUNA_TXT`. |
| `js/manejo/escena.js` | Si `mundo.fauna` existe: sube las dos mallas, dibuja a los animales cercanos (150 m) y suma sus avisos a los del árbitro. |
| `js/vistas/manejo.js` | En el mar (sin carrera) pone `mundo.fauna = crearFauna(datos, { semilla: 7 })`. |
| `test/manejo-fauna.test.mjs` | Pruebas de la lógica, las mallas, los textos y la conexión. |
| `scripts/qa-manejo-fauna.mjs` | QA en navegador a 390 px (reducir movimiento) y 1280 px (`npm run qa:manejo-fauna`). |

## Dónde viven

- **Delfines:** tres manadas (centro 4, noreste 5, oeste 3) que dan vueltas a su casa en agua honda, lejos de las islas, rocas,
  boyas de buceo y del circuito.
- **Tortugas:** seis, junto al muelle (zona de «despacio») y junto a los muellecitos de las islas, donde la lancha va despacio. Pasean
  a 0,45 m/s sin alejarse más de 22 m de su lugar.

## Cómo se portan

- Los delfines nadan con la aleta afuera y cada uno salta en arco (1,5 m, 1,15 s) cada 4 a 7 segundos.
- Si la lancha pasa a menos de 45 m de una manada a 8–45 km/h, la manada viene **solita** a nadar a un lado y tantito adelante, unos
  22 s; luego se despide y regresa a su casa. Descansa 45 s antes de volver a acercarse. Si la lancha va a más de 52 km/h un rato, se
  quedan atrás.
- Si alguien va rápido (más de 25 km/h) derecho hacia una manada que no va a venir, Granma recuerda que ellos deciden (0 puntos).
- Con la lancha a menos de 10 m, la tortuga se hace a un lado. A menos de 16 m y a más de 22 km/h, se sumerge 7 s.

## Avisos

| Cuándo | Texto (es) | Puntos |
|---|---|---|
| La manada viene a jugar | 🐬 ¡Mira, mijo, delfines! Vinieron solitos a jugar con la ola de la lancha | 0 |
| Se despiden | 🐬 Los delfines se despiden. Qué bonito es verlos libres en su mar | 0 |
| Ir tras una manada | 🐬 Con los delfines, mijo, que ellos se acerquen si quieren: no hay que seguirlos | 0 |
| Despacito junto a una tortuga (≤ 12 km/h, a menos de 30 m; una vez por minuto por tortuga) | 🐢 Una tortuga marina, mijo. Qué bien que vas despacito: así la cuidamos | +2 |
| Con prisa junto a una tortuga (> 25 km/h, a menos de 18 m) | 🐢 Más despacio, mijo: aquí nadan tortugas marinas | −3 |

Todos los textos van en español e inglés; «mijo» lo cambia la app según lo que eligió la persona.

## Movimiento y dibujo

- Mallas hechas con código (esferas y prismas): delfín de 2,4 m (lomo gris azulado, panza clara, aletas y cola) y tortuga de 1,3 m
  (caparazón con escudos, cabeza y cuatro aletas), un poco más grande que la real para que se distinga desde la lancha.
- El agua se dibuja plana en y = 0 (las olas son de luz), así que los animales solo se mecen con el 20 % de la ola.
- Con «reducir movimiento» no saltan, no cabecean ni se balancean; siguen nadando, como las personas de la ciudad siguen caminando.
- Con la pestaña oculta el juego se pausa (lo hace la escena).

## Privacidad

No guarda nada y no se comparte: cada teléfono tiene sus delfines y tortugas. No cambia el servidor ni los datos de las personas.
