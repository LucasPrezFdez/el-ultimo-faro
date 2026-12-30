# El Último Faro

Roguelike táctico por turnos para navegador, en español. El faro de Punta Nadir se construyó al revés: su torre baja hacia el fondo del mar, y se está hundiendo. Eres la última persona de guardia y tienes que bajar quince plantas para encender la lámpara del fondo con el aceite que te quepa en el farol.

**[Jugar ahora](https://lucasprezfdez.github.io/el-ultimo-faro/)**. No hay que instalar nada, funciona en ordenador y en móvil, y tras la primera visita también sin conexión.

![Un espejo andante de élite marca una línea en la Galería de la Linterna](docs/capturas/galeria.jpg)

## La luz lo paga todo

Ver, pegar, usar talentos y curarte salen del mismo depósito.

- **Con luz** ves qué hará cada enemigo en su próximo turno, sobre qué casillas y con cuánto daño.
- **A oscuras** no gastas y te detectan peor. Los cofres dan mejor botín, aunque abrirlos atrae a alguien; los golpes duelen más y no sabes quién va a darlos.
- **La marea** sube si te entretienes: no se puede esperar para siempre.

| Jefe de las Viviendas Anegadas | Cimientos de Coral |
|---|---|
| ![El Inquilino del Ático marca la zona que va a cubrir de tinta](docs/capturas/jefe.jpg) | ![Combate entre coral punzante](docs/capturas/coral.jpg) |

<img src="docs/capturas/movil.jpg" alt="Partida en un móvil, en la Sala de Máquinas" width="280" />

## Qué hay dentro

- 6 clases, 80 talentos, 120 objetos y 10 pactos.
- 60 enemigos y 10 jefes repartidos en 5 biomas, con plantas distintas en cada partida.
- Tutorial jugable, códice, logros y semillas para repetir un mismo faro.
- Guardado automático en cada turno. La partida se puede exportar como texto.
- Dibujos, efectos y música creados por código: no hay ni un archivo de imagen o sonido en el juego, salvo los iconos y la imagen para compartir, que también salen de él.

## Cómo se juega

Cada acción gasta un turno; después actúan los enemigos, que ya habían enseñado lo que iban a hacer. Un golpe con casillas marcadas no te sigue: sal de ellas. Uno sin marcar te da si sigues a su alcance.

| Acción | Teclas |
|---|---|
| Moverse y golpear | Flechas o `W` `A` `S` `D` |
| Talentos y consumibles | `1`-`6` y `Mayús`+`1`-`6` |
| Cambiar el farol | `F` |
| Cauterizar (luz por vida) | `C` |
| Esperar | `Espacio` |
| Explorar solo, ir a la escalera | `O`, `E` |
| Golpear a distancia (señala y confirma) | `G` |
| Examinar el tablero, leer el entorno | `X`, `L` |
| Equipo, bitácora, ayuda, silencio | `I`, `R`, `?`, `M` |

También se juega entero con ratón o tocando la pantalla. Las teclas se cambian en Opciones.

**Accesibilidad:** teclado completo, anuncios para lector de pantalla, alto contraste, dos paletas para daltonismo, texto del 85 % al 150 %, movimiento reducido, subtítulos de sonido y un modo sereno que baja el daño recibido.

## Desarrollo

Hace falta Node 24. No hay dependencias en producción.

```sh
npm install
npm run dev          # servidor local
npm test             # pruebas
npm run build        # tipos y paquete en dist/
```

Las comprobaciones en navegador usan el Chrome instalado:

```sh
npm run navegador    # menús, partida, móvil y texto grande
npm run sinconexion  # segunda visita sin red (necesita el build)
npm run estampas     # rehace iconos y capturas
```

### Simulador

El motor no depende de la interfaz, así que tres bots (novato, medio y experto) pueden jugar miles de partidas para ajustar el equilibrio:

```sh
npm run simular -- --n 2000
npm run simular -- --niveles experto --clases buzo,medium --semilla 7
npm run simular -- --niveles experto --eq marea=180 --aj farero.vida=1.1
```

La salida incluye victorias por clase con su margen, muertes por planta, causas y qué talentos y objetos se asocian a ganar.

### Estructura

| Carpeta | Contenido |
|---|---|
| `src/nucleo` | Motor de reglas: determinista, con semilla y sin DOM |
| `src/datos` | Clases, talentos, objetos, enemigos y jefes como datos; los textos de reglas se generan de ellos |
| `src/bots` | Jugadores automáticos |
| `src/ui` | Tablero en Canvas 2D, pantallas, teclado y guardado |
| `src/audio` | Efectos y música con Web Audio |
| `tests`, `tools` | Pruebas, simulador y comprobaciones en navegador |

[DISEÑO.md](DISEÑO.md) explica las reglas, [DECISIONES.md](DECISIONES.md) el porqué de cada elección y [BACKLOG.md](BACKLOG.md) el trabajo hecho y pendiente.

## Licencia

[MIT](LICENSE)
