# Diseño de El Último Faro

## Idea

El faro de Punta Nadir se construyó al revés: su torre baja hacia el fondo del mar. Se está hundiendo. Tú eres la última persona de guardia y tienes que bajar quince plantas para encender la lámpara que hay al fondo, con el aceite que te quepa en el farol.

**Pregunta de cada turno:** ¿en qué gasto la luz?

## Pilares

1. **La luz lo paga todo.** Ver, pegar, usar habilidades y curarse salen del mismo depósito.
2. **Lo iluminado es legible.** Si un enemigo está iluminado, se ve qué hará en su próximo turno, sobre qué casillas y con cuánto daño. No hay tiradas ocultas de impacto en lo telegrafiado.
3. **La oscuridad tienta.** A oscuras los enemigos pegan más y no enseñan sus intenciones, pero detectan peor y el botín es mejor. Hay objetos (los *abisales*) que solo aparecen a oscuras.
4. **El faro se hunde.** Cada planta tiene una marea: pasado un tiempo, el agua avanza hacia la escalera. No se puede esperar para siempre.

## Estructura de una partida

- 15 plantas: 5 biomas de 3 plantas. La tercera de cada bioma es de jefe (uno de dos posibles).
- 60-110 turnos por planta; unos 30-45 minutos en total.
- Al bajar se elige 1 de 3 talentos (habilidad nueva o mejora).

| Bioma | Plantas | Carácter |
|---|---|---|
| Galería de la Linterna | 1-3 | Anillos y cristales: el cristal deja pasar la luz pero no el cuerpo |
| Viviendas Anegadas | 4-6 | Salas, puertas y agua somera (moja, conduce el rayo) |
| Sala de Máquinas | 7-9 | Columnas y rejillas de vapor que se disparan por ciclos |
| Cimientos de Coral | 10-12 | Cuevas, coral punzante y esporas |
| Fosa Abisal | 13-15 | Simas y negrura: la luz se gasta más deprisa |

## Reglas

### Tablero
Planta circular en una rejilla de 21×21. Movimiento y distancias ortogonales (Manhattan). Una acción por turno; cambiar el farol es gratis, pero subirlo cuesta 1 de luz.

### Farol
| Modo | Radio | Gasto por turno | Detección enemiga |
|---|---|---|---|
| Apagado | 1 | 0 | 2 |
| Tenue | 3 | 0,25 | 5 |
| Pleno | 6 | 0,8 | 8 |

Estás **a oscuras** si tu casilla no recibe luz: farol apagado y sin fanales, fuego ni resplandor cerca. A oscuras los enemigos hacen +45 % de daño, tu golpe a un enemigo desprevenido hace el doble y el botín de los cofres sube de rareza, aunque abrirlos atrae a alguien.

La sorpresa pide llevar al menos un turno a oscuras y alcanzar a un solo enemigo: ni encender para mirar y apagar para golpear, ni barrer una sala dormida con un ataque de área.

### Luz
- Golpe básico: 1. Sin luz se puede golpear igual, pero con la mitad de fuerza: nunca hay bloqueo.
- Habilidades: su coste.
- Cauterizar: cambia luz por vida en cualquier momento.
- Se recupera con ascuas de enemigos, aceite, fanales, al fundir objetos y al bajar.

### Turno enemigo e intenciones
Al acabar su fase cada enemigo **planifica** lo siguiente y lo ejecuta en la fase posterior. Siempre hay un turno del jugador entre plan y golpe.
- *Golpe seguido*: acierta si sigues a su alcance.
- *Golpe fijado*: cae en unas casillas concretas, hace mucho más daño y se esquiva apartándose.

### Efectos como datos
Habilidades, objetos y ataques enemigos comparten un único lenguaje de efectos (`Efecto`), condiciones (`Condicion`) y disparadores (`Gatillo`). Los textos se generan de esos datos, así que la descripción no puede contradecir a la regla.

### Superficies
Fuego (daña, ilumina, prende el aceite), aceite, resplandor (luz sin gasto), tinta (tapa la vista), esporas (veneno), sal (daña a los enemigos, que no la pisan).

### Quien duerme y quien patrulla
Los dormidos pueden seguir dormidos aunque te acerques a oscuras; con luz despiertan. Cada 22 turnos sin pelea, la patrulla más cercana hace una ronda hacia ti; a oscuras, cada 14. A oscuras no se sabe quién es un bulto, pero sí si está a punto de golpear.

### Zonas anunciadas
Las que caen al turno siguiente se centran a un lado de la víctima: si hay un hueco libre, un paso basta para salir. Las que tardan dos turnos caen encima.

### Dónde se gasta y dónde se recupera
En la segunda planta de cada bioma siempre hay buhonero. El santuario obliga a elegir entre media vida y algo de luz. Con los huecos llenos, lo nuevo se elige en un paso y lo que se deja, en otro.

### Veneno y sangrado
Se acumulan e ignoran la armadura, con un tope de 6 por turno sobre el jugador y de 12 sobre los enemigos.

### Cofres a oscuras
Basta un turno a oscuras para que el cofre dé mejor botín. A cambio, el ruido trae a un enemigo: la recompensa es por el riesgo, no por esperar.

### Golpes de los que se puede salir
Toda zona fuerte deja salida andando en los turnos que avisa. Las centradas en ti caen algo descentradas, y una onda de radio 2 avisa con dos turnos. `tests/revision5.test.ts` lo comprueba con todos los enemigos y fases.

### Élites
Más vida, más daño, mejor botín y un rasgo de más (acorazado, espinoso, regenera, explota, rápido o pesado) que cambia cómo se les combate.

### Cámaras
La mitad de las plantas sin jefe esconde una sala de 5×5 con un problema propio: tesoro custodiado, polvorín, cisterna, nido, relicario a oscuras, salina o capilla de velas.

### Guardias
Ocho grados de dificultad acumulativos que se desbloquean al ganar con cada clase.

### Semilla
Cada planta tiene su propio azar, derivado de la semilla y del número de planta: la misma semilla da el mismo faro se juegue como se juegue.

## Clases

| Clase | Papel | Rasgo |
|---|---|---|
| Farero | Equilibrio y control de la luz | Golpea más fuerte con el farol pleno |
| Arponera | Distancia, arrastre y posición | Su golpe básico alcanza 3 casillas en línea |
| Buzo | Aguante, armadura y agua | El agua no le daña ni le frena; empieza con armadura |
| Pirotécnica | Área, aceite y fuego | El fuego no le daña y sus golpes prenden |
| Contrabandista | Sigilo, crítico y botín | A oscuras gana ataque, armadura y esquiva, y no recibe daño extra |
| Médium | Invocaciones, maldiciones y drenaje | Un ánima la acompaña |

## Objetos
Tres huecos de equipo (arma, abrigo, farol), 4 reliquias y 6 consumibles. No hay mochila: al coger equipo se decide si se pone o se **funde** en luz.

## Arquitectura
- `src/nucleo`: motor puro y determinista, sin DOM. Estado serializable; cada acción devuelve sucesos.
- `src/datos`: contenido como datos.
- `src/bots`: novato, medio y experto; juegan con las mismas acciones que una persona.
- `src/ui`, `src/audio`: consumen estado y sucesos, nunca los modifican.
- `tools`: simulador en hilos, navegador automatizado, privacidad y backlog.

## Objetivos medibles
- Bot experto: 40-60 % de victorias en cada clase. Medio: 5-30 %. Novato: menos del 5 %.
- Ninguna habilidad u objeto sin uso en las simulaciones.
- Una partida ganada, entre 900 y 1.600 turnos de media.
- Llevar siempre el farol pleno gana al menos 10 puntos menos que gestionarlo.
