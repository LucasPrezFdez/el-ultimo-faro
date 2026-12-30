# Informe de «El Último Faro»

Juego: <https://lucasprezfdez.github.io/el-ultimo-faro/> · Código: <https://github.com/LucasPrezFdez/el-ultimo-faro>

> Empezado el 29 de diciembre de 2026 a las 16:01 y cerrado hacia las 02:45 del día 30, algo menos de once horas después. El encargo pedía doce; la persona dueña del proyecto permitió acabar antes a condición de pasar todas las comprobaciones.

## Qué es

Un roguelike táctico por turnos en español. Un farero baja quince plantas por un faro invertido que se hunde. La luz paga los golpes, los talentos, la vista y la cura. Con luz se ven las intenciones enemigas; a oscuras no, y duelen más, pero sorprendes a quien no te espera y encuentras mejor botín.

## Contenido

| | Pedido | Hay |
|---|---|---|
| Clases | 6 | 6 |
| Talentos | 80 | 80 |
| Enemigos | 60 | 60 |
| Jefes | 10 | 10 |
| Objetos | 120 | 120 |
| Biomas | 5 | 5 |

Además: mapas procedurales con cámaras especiales, guardado con copia de seguridad, tutorial jugable, sonido y música sintetizados, ocho guardias de dificultad, faro del día, cuaderno de 20 páginas y dos finales.

## Cómo se ha equilibrado

- Tres bots (novato, medio y experto) juegan partidas completas con el mismo motor que usa la web.
- El valor de cada talento y objeto se mide regalándolo al empezar y comparando con las mismas semillas.
- El dilema de la luz se comprueba obligando al bot a llevar el farol siempre apagado o siempre pleno: las dos cosas tienen que ganar bastante menos que gestionarlo.

### Resultado con la versión final

Bot experto, 1.980 partidas con semillas nuevas (330 por clase, margen de ±5,4 puntos):

| Clase | Victorias |
|---|---|
| Farero | 49,7 % |
| Arponera | 47,0 % |
| Buzo | 51,8 % |
| Pirotécnica | 53,0 % |
| Contrabandista | 53,6 % |
| Médium | 49,4 % |
| **Todas** | **50,8 %** |

Con 210 partidas cada uno, el bot medio gana el 14 % y el novato ninguna: cae casi siempre ante el primer jefe. Para quien empieza hay un modo sereno que reduce el daño.

| Cómo lleva el farol el experto | Victorias |
|---|---|
| Lo gestiona | 50,8 % |
| Siempre apagado (540 partidas) | 38,7 % |
| Siempre pleno (540 partidas) | 29,6 % |

Ningún bot se quedó bloqueado ni intentó una acción inválida. Una partida ganada dura unos 1.430 turnos.

## Qué cambió gracias a las revisiones

- **Vivir a oscuras era casi siempre lo mejor.** Una revisora automática ganó una partida casi sin luz. Ahora a oscuras se recibe más daño, la sorpresa vale para un solo enemigo y pide un turno a oscuras.
- **El juego decía «sal de la zona» cuando no se podía.** Las zonas que caen al turno siguiente se centran a un lado y siempre se sale con un paso si hay hueco.
- **Algunos golpes de jefe no tenían salida andando.** La quinta revisión lo sufrió jugando. Hay una prueba con cada enemigo y cada fase, que además encontró tres casos que nadie había visto.
- **En el móvil, morir pegado a un enemigo congelaba la partida.** Corregido, con una prueba táctil que falla sin el arreglo.
- **Dos pestañas se pisaban la partida.** Ahora la que se queda atrás se cierra y lo dice.
- **No se aprendía al morir.** Hay aviso de «Te mata» y el final cuenta los últimos golpes.
- **Tras vencer a un jefe había que buscar la escalera.** Ahora queda a la vista, y las partidas ganadas bajaron de unos 1.630 a unos 1.330 turnos (hoy, con jefes más duros, unos 1.430).
- **El veneno acumulado mataba sin verse venir.** Tiene un tope sobre el jugador.
- **Embate y Garfio, dos talentos iniciales, fallaban en diagonal.** Lanzaban al Buzo contra la pared del fondo y hacían que la presa pasara de largo.
- **Recargar la partida podía cambiar lo que pasaba después.** En una comprobación de 125.000 acciones, la partida viva y la recargada ya coinciden siempre.
- **Esperar seis turnos ante cada cofre compensaba siempre.** Ahora abrir a oscuras da mejor botín y atrae a alguien.
- **El Barrilete de pólvora restaba victorias.** La medición de valor lo descubrió: despertaba a enemigos dormidos. Ya no.

## Lo que queda pendiente

Está en `BACKLOG.md` (T226 y T314 a T323). Lo más importante:

- Desde media partida sobran perlas: falta en qué gastarlas.
- Las guardias suben números más que cambiar reglas.
- Los enemigos de apoyo ayudan poco a los suyos.
- Con el móvil tumbado no se juega: se pide girarlo.
- Dos reliquias abisales siguen perjudicando a los bots en la última medida: el Ancla de alma (−15,6 puntos de victoria) y, menos, el Ojo del abismo (−2,2).

## Lo que no se ha podido comprobar

- Un móvil o una tableta de verdad: solo ventanas de tamaño móvil con pantalla táctil simulada en Chrome.
- Firefox y Safari.
- Un lector de pantalla real: se comprueba el texto que recibe, no cómo suena.
- El sonido no lo ha escuchado nadie. `node tools/sonido.ts` renderiza los efectos y las pistas y comprueba que no saturan, no chasquean ni se cortan, pero no si gustan.
- La duración de 30 a 45 minutos es una estimación a partir de turnos y pulsaciones, no de personas jugando.
- El equilibrio describe a los bots. Una persona puede encontrar estrategias que ellos no ven.
