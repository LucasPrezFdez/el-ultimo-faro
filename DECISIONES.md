# Decisiones

Decisiones tomadas sin consultar, con su motivo.

| N.º | Decisión | Motivo |
|---|---|---|
| D01 | Vite + TypeScript + Vitest y Canvas 2D, sin motor de juego ni dependencias en producción | Carga rápida y todo el arte y el sonido hechos por código |
| D02 | Motor separado de la interfaz, determinista y con semilla | Permite simular miles de partidas, guardar y reproducir fallos |
| D03 | Mapa circular de 21×21 visible entero, sin cámara | Encaja con la torre y permite leer toda la táctica de un vistazo |
| D04 | Movimiento en 4 direcciones | Más claro en teclado y táctil; las casillas amenazadas se entienden mejor |
| D05 | Vida y luz son barras separadas | La luz ya paga ver, atacar y curarse; si además fuese la vida, una mala racha sería irreversible |
| D06 | Con luz 0 se puede golpear a mitad de fuerza | Evita quedarse bloqueado |
| D07 | Sin experiencia: se progresa por planta | Quita el incentivo de limpiar por limpiar |
| D08 | Marea que inunda la planta | Impide esperar recargas indefinidamente y acota la duración |
| D09 | Sin mochila de equipo: ponerse o fundir | Menos gestión y otra decisión sobre la luz |
| D10 | Textos de reglas generados desde los datos | La descripción siempre coincide con el efecto |
| D11 | Navegador automatizado con `playwright-core` y el Chrome instalado | No descarga nada fuera de la carpeta |
| D12 | Caché de npm dentro del proyecto (`.npmrc`) | No tocar nada fuera de la carpeta |
| D13 | Identidad de git: usuario de GitHub y correo noreply, solo en este repo | Privacidad |
| D14 | `INICIO.txt` guarda la hora legible y la marca Unix; se creó al montar el repo, no después | Mide también el trabajo de preparación |
| D15 | El farol pleno gasta 0,65 por turno, y la luz de un botín que no cabe se cobra en perlas | Con pleno fijo el bot experto ganaba lo mismo que gestionando; ahora pierde más de 15 puntos |
| D16 | Para encontrar mejor botín hay que llevar 6 turnos seguidos a oscuras | Apagar el farol un instante junto al cofre era gratis |
| D17 | La contrabandista gana ataque, armadura y esquiva a oscuras | Es la clase que demuestra que la oscuridad es una forma de jugar |
| D18 | Plantas sin jefe más compactas, con patrullas que hacen rondas | Había demasiados turnos sin nadie a la vista |
| D19 | El ritmo se mide en pulsaciones, no solo en turnos | Con «Explorar», un paseo entero es una sola orden; el criterio de T189 (40 % con enemigos a la vista) se aplica a las pulsaciones y no a los turnos, donde sigue en torno al 21 % |
| D20 | Los dormidos no siempre despiertan al acercarse a oscuras | Sin eso, el golpe por sorpresa cuerpo a cuerpo era imposible |
| D21 | Los jefes no repiten seguida la misma habilidad si tienen otra disponible | Las peleas se reducían a esquivar siempre lo mismo |
| D22 | Los élites llevan un rasgo de más | Más vida y daño a secas no cambiaban la decisión de quien juega |
| D23 | El azar de cada planta sale de la semilla y del piso | Compartir una semilla solo garantizaba la primera planta |
| D24 | El valor de talentos y objetos se mide regalándolos al empezar con las mismas semillas | Comparar partidas con y sin la pieza confunde causa y efecto: quien llega lejos acumula más cosas |
| D25 | Las guardias se desbloquean por clase y el modo sereno no las desbloquea | Dan un objetivo tras la primera victoria sin castigar a quien prefiere jugar tranquilo |
| D26 | Al caer el jefe se ve la escalera | El experto daba unas 80 vueltas por una arena ya vacía |
| D27 | A oscuras se recibe un 45 % más, la sorpresa vale para un solo enemigo y pide un turno a oscuras | La segunda revisión ganó casi sin luz: con la regla anterior el bot que nunca encendía en combate ganaba casi lo mismo que el que gestionaba el farol |
| D28 | Las zonas que caen al turno siguiente se centran a un lado | Centradas en la víctima no se podía salir con un paso, y el juego decía que sí |
| D29 | Sustituir una reliquia o un consumible va en dos pasos | Hasta nueve tarjetas para tres objetos |
| D30 | El veneno acumulado sobre el jugador tiene un tope de 6 por turno | Con 12, que ignoran la armadura, era la primera causa de muerte y apenas se veía venir |
| D31 | Abrir un cofre a oscuras atrae a un enemigo, y basta un turno a oscuras | Esperar seis turnos ante cada cofre era un trámite, no una decisión |
| D32 | Un farol recién avivado no se apaga hasta el turno siguiente | Encender, leer las intenciones y apagar en el mismo turno anulaba el precio de no ver |
| D33 | El farol pleno gasta 0,8 por turno | Con 0,65, llevarlo siempre encendido ganaba solo 8 puntos menos que gestionarlo; con 0,85, 13 menos |
| D34 | El ánima de la Médium se retira herida, se recupera y vuelve en cada planta | Caía en el primer combate y no pintaba nada |
| D35 | Todo golpe fuerte de zona tiene salida andando | La quinta revisión recibió golpes que decían «sal de la zona» sin que diera tiempo; ahora hay una prueba por enemigo y fase |
| D36 | El buhonero lleva dos medidas de aceite | Con cuatro medidas y cauterizando se recuperaba toda la vida justo antes del jefe |
| D37 | Con el móvil tumbado se pide girarlo | El tablero quedaba en casillas de 10 px: es mejor decirlo que enseñarlo roto |
| D38 | Si otra pestaña sigue la partida, esta se cierra | Dos pestañas se pisaban el guardado sin avisar |
| D39 | Se cierra antes de las 12 horas | Lo pidió la persona dueña del proyecto durante la sesión, a condición de pasar todas las comprobaciones |
