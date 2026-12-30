# Backlog

Prioridad: P0 imprescindible, P1 importante, P2 deseable. Se actualiza con `node tools/backlog.ts`.

Hechas: 311 · Pendientes: 12 · Total: 323

## Cimientos

- [x] **T001** (P0) Repo público, licencia, .gitignore y correo noreply. *Criterio:* el primer commit usa el correo noreply y `npm run privacidad` pasa.
- [x] **T002** (P0) CI con privacidad, build y tests. *Criterio:* el flujo termina en verde en `main`.
- [x] **T003** (P0) Despliegue en Pages. *Criterio:* la URL pública responde con el build.
- [x] **T004** (P0) Azar con semilla. *Criterio:* misma semilla, misma secuencia; el estado se restaura.
- [x] **T005** (P0) Tipos del estado de partida. *Criterio:* `Partida` pasa por JSON sin perder datos.
- [x] **T006** (P0) Geometría de rejilla y distancias. *Criterio:* tests de vecinos y bordes.
- [x] **T007** (P0) Campo de visión y línea de visión simétrica. *Criterio:* si A ve a B, B ve a A en 200 mapas.
- [x] **T008** (P0) Mapa de iluminación. *Criterio:* farol, fanales, fuego y resplandor iluminan con obstáculos.
- [x] **T009** (P0) Búsqueda de caminos por BFS. *Criterio:* camino mínimo y respeta peligros.
- [x] **T010** (P0) Clonado rápido de partida. *Criterio:* clonar y jugar no altera el original.

## Mapas

- [x] **T011** (P0) Máscara circular y muros exteriores. *Criterio:* ninguna casilla transitable toca el borde.
- [x] **T012** (P0) Generador de anillos (Galería). *Criterio:* 200 semillas conexas.
- [x] **T013** (P0) Generador de salas (Viviendas). *Criterio:* 200 semillas conexas.
- [x] **T014** (P0) Generador de máquinas con columnas y vapor. *Criterio:* 200 semillas conexas.
- [x] **T015** (P0) Generador de cuevas (Coral). *Criterio:* 200 semillas conexas.
- [x] **T016** (P0) Generador de fosa con simas. *Criterio:* 200 semillas conexas sin cruzar simas.
- [x] **T017** (P0) Entrada y salida alejadas. *Criterio:* distancia de camino ≥ 14 en todas las plantas normales.
- [x] **T018** (P0) Arena de jefe. *Criterio:* espacio abierto alrededor del jefe y salida cerrada hasta vencerlo.
- [x] **T019** (P1) Colocación de cofres y fanales. *Criterio:* 2-4 cofres y 1-3 fanales por planta, siempre alcanzables.
- [x] **T020** (P1) Salas especiales. *Criterio:* mercader, altar, forja y santuario aparecen con la frecuencia prevista.
- [x] **T021** (P1) Reparto de enemigos lejos de la entrada. *Criterio:* ninguno a menos de 6 pasos al llegar.
- [x] **T022** (P1) Marea que inunda hacia la salida. *Criterio:* la salida es la última casilla en inundarse.

## Motor

- [x] **T023** (P0) Mover, esperar y bajar. *Criterio:* acciones inválidas no gastan turno.
- [x] **T024** (P0) Golpe básico y gasto de luz. *Criterio:* gasta 1; sin luz hace la mitad.
- [x] **T025** (P0) Tres modos de farol. *Criterio:* radio, gasto y detección según la tabla.
- [x] **T026** (P0) Cauterizar. *Criterio:* cambia luz por vida y se rechaza sin luz o con vida llena.
- [x] **T027** (P0) Daño, armadura, crítico y resistencias. *Criterio:* tests con valores exactos.
- [x] **T028** (P0) Estados con duración. *Criterio:* cada estado tiene test de inicio, efecto y final.
- [x] **T029** (P0) Intérprete de efectos. *Criterio:* cada tipo de `Efecto` tiene test.
- [x] **T030** (P0) Formas de puntería. *Criterio:* objetivo, línea, cono, área y cruz devuelven las casillas esperadas.
- [x] **T031** (P0) Empujones y choques. *Criterio:* chocar daña; caer a una sima elimina.
- [x] **T032** (P0) Superficies. *Criterio:* el fuego prende el aceite, el agua apaga el fuego.
- [x] **T033** (P0) Disparadores de objetos y pasivas. *Criterio:* cada momento de disparo tiene test.
- [x] **T034** (P0) Condiciones. *Criterio:* cada condición tiene test.
- [x] **T035** (P0) Regla de oscuridad. *Criterio:* +30 % de daño recibido, golpe doble a desprevenidos y mejor botín.
- [x] **T036** (P1) Botín por rareza y planta. *Criterio:* la rareza media sube a oscuras de forma medible.
- [x] **T037** (P1) Equipar o fundir. *Criterio:* fundir da luz según rareza.
- [x] **T038** (P1) Elección de talento al bajar. *Criterio:* siempre 3 opciones válidas y distintas, o renunciar por luz.
- [x] **T039** (P1) Mejoras de habilidad. *Criterio:* niveles 1 a 3 con números mayores en cada uno.
- [x] **T040** (P1) Mercader. *Criterio:* compra descuenta perlas y no permite deuda.
- [x] **T041** (P1) Altar de pactos. *Criterio:* cada pacto muestra coste y beneficio antes de aceptar.
- [x] **T042** (P1) Forja. *Criterio:* mejora una habilidad a elegir.
- [x] **T043** (P1) Santuario. *Criterio:* ofrece vida o luz, no ambas.
- [x] **T044** (P1) Vapor cíclico. *Criterio:* el aviso aparece un turno antes.
- [x] **T045** (P1) Resucitar con reliquia. *Criterio:* funciona una sola vez.
- [x] **T046** (P0) Fin de partida y resumen. *Criterio:* victoria y derrota registran causa, turnos y clase.

## Enemigos

- [x] **T047** (P0) Detección y estados de alerta. *Criterio:* dormido, patrulla y alerta según la luz.
- [x] **T048** (P0) Planificar y ejecutar intenciones. *Criterio:* siempre hay un turno del jugador entre plan y golpe.
- [x] **T049** (P0) Golpe fijado frente a seguido. *Criterio:* el fijado falla si te apartas; el seguido no.
- [x] **T050** (P0) Comportamiento cuerpo a cuerpo. *Criterio:* se acerca por el camino más corto.
- [x] **T051** (P0) Comportamiento a distancia. *Criterio:* guarda la distancia y busca línea.
- [x] **T052** (P1) Comportamiento de emboscada. *Criterio:* se oculta hasta que te acercas.
- [x] **T053** (P1) Comportamiento de apoyo. *Criterio:* cura o escuda a aliados heridos.
- [x] **T054** (P1) Comportamiento cobarde y errático. *Criterio:* huye con poca vida; se mueve al azar.
- [x] **T055** (P1) Rasgos ligados a la luz. *Criterio:* unos la temen, otros la persiguen, otros la devoran.
- [x] **T056** (P0) 12 enemigos de la Galería. *Criterio:* válidos, con intención legible y presentes en simulación.
- [x] **T057** (P0) 12 enemigos de las Viviendas. *Criterio:* igual que la anterior.
- [x] **T058** (P0) 12 enemigos de las Máquinas. *Criterio:* igual que la anterior.
- [x] **T059** (P0) 12 enemigos del Coral. *Criterio:* igual que la anterior.
- [x] **T060** (P0) 12 enemigos de la Fosa. *Criterio:* igual que la anterior.
- [x] **T061** (P0) 2 jefes de la Galería. *Criterio:* dos fases y al menos un golpe fijado cada uno.
- [x] **T062** (P0) 2 jefes de las Viviendas. *Criterio:* igual que la anterior.
- [x] **T063** (P0) 2 jefes de las Máquinas. *Criterio:* igual que la anterior.
- [x] **T064** (P0) 2 jefes del Coral. *Criterio:* igual que la anterior.
- [x] **T065** (P0) 2 jefes de la Fosa. *Criterio:* igual que la anterior.
- [x] **T066** (P2) Enemigos de élite. *Criterio:* variantes con un rasgo extra y mejor botín.

## Clases y habilidades

- [x] **T067** (P0) Definición de 6 clases. *Criterio:* cada una inicia con equipo y habilidades propias.
- [x] **T068** (P0) 10 habilidades del Farero. *Criterio:* todas usables en test.
- [x] **T069** (P0) 10 habilidades de la Arponera. *Criterio:* igual que la anterior.
- [x] **T070** (P0) 10 habilidades del Buzo. *Criterio:* igual que la anterior.
- [x] **T071** (P0) 10 habilidades de la Pirotécnica. *Criterio:* igual que la anterior.
- [x] **T072** (P0) 10 habilidades de la Contrabandista. *Criterio:* igual que la anterior.
- [x] **T073** (P0) 10 habilidades de la Médium. *Criterio:* igual que la anterior.
- [x] **T074** (P0) 20 habilidades comunes. *Criterio:* igual que la anterior.
- [x] **T075** (P1) Aliados invocados. *Criterio:* actúan, reciben golpes y desaparecen al acabar.
- [x] **T076** (P1) Descripciones generadas. *Criterio:* cada habilidad y objeto produce texto sin huecos.

## Objetos

- [x] **T077** (P0) 20 armas. *Criterio:* cada una cambia la forma de jugar, no solo números.
- [x] **T078** (P0) 16 abrigos. *Criterio:* igual que la anterior.
- [x] **T079** (P0) 14 faroles. *Criterio:* cada uno altera la economía de la luz.
- [x] **T080** (P0) 40 reliquias. *Criterio:* cada una con disparador o condición propia.
- [x] **T081** (P0) 30 consumibles. *Criterio:* cada uno usable en test.
- [x] **T082** (P1) Objetos abisales. *Criterio:* solo salen a oscuras y tienen contrapartida.
- [x] **T083** (P1) Prueba de unicidad. *Criterio:* no hay dos objetos con los mismos datos.

## Bots y equilibrio

- [x] **T084** (P0) Bot novato. *Criterio:* termina partidas sin acciones inválidas.
- [x] **T085** (P0) Bot medio. *Criterio:* gana más que el novato.
- [x] **T086** (P0) Bot experto con anticipación. *Criterio:* gana más que el medio.
- [x] **T087** (P0) Simulador en hilos. *Criterio:* 2.000 partidas en menos de 15 minutos con informe por clase.
- [x] **T088** (P0) Sin bloqueos. *Criterio:* ninguna partida supera el límite de turnos.
- [x] **T089** (P0) Equilibrio inicial de clases. *Criterio:* experto entre 40 % y 60 % en todas.
- [x] **T090** (P1) Informe de uso de habilidades y objetos. *Criterio:* lista las que nadie elige y las que siempre ganan.
- [x] **T091** (P1) Informe de muertes por enemigo y planta. *Criterio:* detecta picos de dificultad.
- [x] **T092** (P1) Ajuste de curva por planta. *Criterio:* ninguna planta concentra más del 20 % de las muertes.
- [x] **T093** (P1) Duración media. *Criterio:* 900-1.600 turnos en partidas ganadas.
- [x] **T094** (P2) Test de equilibrio reducido en CI. *Criterio:* muestra pequeña con márgenes amplios y semilla fija.

## Gráficos

- [x] **T095** (P0) Dibujo del mapa por bioma. *Criterio:* cinco paletas y texturas reconocibles.
- [x] **T096** (P0) Iluminación cálida con penumbra. *Criterio:* la luz del farol se degrada y respeta los muros.
- [x] **T097** (P0) Sprites de las 6 clases. *Criterio:* distinguibles a 32 px.
- [x] **T098** (P0) Sprites de 60 enemigos. *Criterio:* ninguno repite dibujo.
- [x] **T099** (P0) Sprites de 10 jefes. *Criterio:* más grandes y con silueta propia.
- [x] **T100** (P1) Iconos de 120 objetos. *Criterio:* cada uno con forma según su tipo y color de rareza.
- [x] **T101** (P1) Iconos de 80 habilidades. *Criterio:* cada una reconocible.
- [x] **T102** (P0) Dibujo de intenciones. *Criterio:* flecha, golpe, casillas fijadas y daño.
- [x] **T103** (P1) Animación de movimiento y golpe. *Criterio:* menos de 200 ms y se puede acelerar.
- [x] **T104** (P1) Números de daño y partículas. *Criterio:* no tapan las intenciones.
- [x] **T105** (P1) Superficies animadas. *Criterio:* fuego, aceite, tinta, esporas, sal y resplandor.
- [x] **T106** (P1) Agua y marea. *Criterio:* se ve qué casillas se inundarán.
- [x] **T107** (P2) Fondo de la torre y burbujas. *Criterio:* sin coste apreciable por fotograma.
- [x] **T108** (P2) Transición de bajada. *Criterio:* menos de un segundo y omitible.

## Interfaz

- [x] **T109** (P0) Panel de vida, luz, farol y planta. *Criterio:* se actualiza en cada turno.
- [x] **T110** (P0) Barra de habilidades con recarga y coste. *Criterio:* muestra por qué no se puede usar una.
- [x] **T111** (P0) Puntería con vista previa. *Criterio:* muestra casillas y daño antes de confirmar.
- [x] **T112** (P0) Ficha de casilla y enemigo. *Criterio:* al pasar el ratón o con el cursor de teclado.
- [x] **T113** (P0) Menú principal. *Criterio:* continuar, nueva, opciones, códice y ayuda.
- [x] **T114** (P0) Selección de clase. *Criterio:* rasgo, estadísticas y habilidades iniciales.
- [x] **T115** (P0) Diálogos de elección. *Criterio:* manejables con teclado y ratón.
- [x] **T116** (P0) Final de partida. *Criterio:* resumen con causa, turnos y botón de repetir.
- [x] **T117** (P1) Registro de sucesos. *Criterio:* últimos mensajes y panel completo.
- [x] **T118** (P1) Inventario y reliquias. *Criterio:* detalles de cada hueco.
- [x] **T119** (P1) Movimiento al hacer clic. *Criterio:* se detiene al aparecer un enemigo.
- [x] **T120** (P1) Exploración automática. *Criterio:* se detiene ante peligro u objeto.
- [x] **T121** (P1) Control táctil. *Criterio:* partida completa jugable a 390 px de ancho.
- [x] **T122** (P1) Códice. *Criterio:* enemigos, objetos y habilidades descubiertos.
- [x] **T123** (P2) Semilla compartible. *Criterio:* misma semilla, mismo faro.
- [x] **T124** (P2) Estadísticas históricas. *Criterio:* victorias por clase y mejor planta.
- [x] **T125** (P2) Logros. *Criterio:* al menos 20 con progreso guardado.

## Guardado

- [x] **T126** (P0) Guardado automático. *Criterio:* recargar la página continúa en el mismo turno.
- [x] **T127** (P0) Versión y migración. *Criterio:* un guardado antiguo o corrupto no rompe el juego.
- [x] **T128** (P1) Exportar e importar partida. *Criterio:* texto copiable que se restaura.

## Tutorial

- [x] **T129** (P0) Planta guiada. *Criterio:* enseña mover, farol, intenciones, atacar, curar y bajar.
- [x] **T130** (P1) Consejos contextuales. *Criterio:* cada uno sale una vez y se pueden desactivar.
- [x] **T131** (P1) Ayuda con reglas. *Criterio:* accesible en todo momento.

## Sonido

- [x] **T132** (P0) Motor WebAudio y volúmenes. *Criterio:* sin archivos; respeta el silencio y el primer gesto.
- [x] **T133** (P0) Efectos por suceso. *Criterio:* al menos 25 sonidos distintos.
- [x] **T134** (P1) Música generativa por bioma. *Criterio:* cinco ambientes distintos sin cortes.
- [x] **T135** (P1) Música de jefe. *Criterio:* entra y sale con fundido.
- [x] **T136** (P2) Sonido según la luz. *Criterio:* filtro más cerrado a oscuras.

## Accesibilidad

- [x] **T137** (P0) Juego completo con teclado. *Criterio:* una partida entera sin ratón.
- [x] **T138** (P0) Teclas configurables. *Criterio:* sin conflictos y con restaurar.
- [x] **T139** (P0) Región viva para lector de pantalla. *Criterio:* anuncia sucesos importantes en español.
- [x] **T140** (P1) Descripción textual del entorno. *Criterio:* una tecla lee enemigos, distancias e intenciones.
- [x] **T141** (P1) Alto contraste. *Criterio:* bordes y fondo distinguibles.
- [x] **T142** (P1) Paletas para daltonismo. *Criterio:* ninguna información depende solo del color.
- [x] **T143** (P1) Tamaño de texto. *Criterio:* de 85 % a 150 % sin solapes.
- [x] **T144** (P1) Movimiento reducido. *Criterio:* respeta la preferencia del sistema.
- [x] **T145** (P1) Subtítulos de sonido. *Criterio:* opción que muestra los sonidos relevantes.
- [x] **T146** (P2) Modo sereno. *Criterio:* daño recibido ajustable y marcado en el resumen.
- [x] **T147** (P1) Foco visible y roles. *Criterio:* navegación por tabulador en todas las pantallas.

## Calidad y publicación

- [x] **T148** (P0) Prueba automática en navegador. *Criterio:* arranca, juega 50 turnos y falla con errores de consola.
- [x] **T149** (P1) Prueba de rendimiento. *Criterio:* dibujo medio por debajo de 8 ms.
- [x] **T150** (P1) Fuzzing del motor. *Criterio:* 10.000 acciones al azar sin invariantes rotas.
- [x] **T151** (P1) Revisión crítica por subagente. *Criterio:* hallazgos añadidos al backlog.
- [x] **T152** (P1) README con capturas y enlace. *Criterio:* capturas actuales y enlace que funciona.
- [ ] **T153** (P1) INFORME.md. *Criterio:* resultados finales, equilibrio y limitaciones.
- [x] **T154** (P2) Icono y metadatos. *Criterio:* favicon por código y descripción para compartir.
- [x] **T155** (P2) Funciona sin conexión. *Criterio:* segunda visita sin red carga el juego.
- [x] **T156** (P2) Peso del paquete. *Criterio:* menos de 300 kB comprimido.

## Revisión 1: código

- [x] **T157** (P0) Las elecciones pendientes reaparecen al cerrar un panel. *Criterio:* abrir Equipo tras un cofre no bloquea la partida.
- [x] **T158** (P0) Almacenamiento lleno o bloqueado. *Criterio:* se sigue leyendo la partida y se avisa si no se guarda.
- [x] **T159** (P0) Estado de paseo tras una elección. *Criterio:* el primer clic y el primer Escape funcionan.
- [x] **T160** (P0) Superficies y marea hieren a quien se queda quieto. *Criterio:* test con fuego, sal y marea.
- [x] **T161** (P0) Tope a la reducción de daño del terreno. *Criterio:* nadie sobrevive para siempre a la marea.
- [x] **T162** (P1) Farol alquímico sin bucle de luz. *Criterio:* el ciclo con espinas pierde recursos.
- [x] **T163** (P1) Soplar las ascuas con límite por planta. *Criterio:* esperar no rellena el depósito.
- [x] **T164** (P1) Vigilia con tope de escudo. *Criterio:* el escudo se detiene en el tope.
- [x] **T165** (P1) Fanales reencendidos sin premio. *Criterio:* iluminan, pero no dan luz ni disparan objetos.
- [x] **T166** (P0) Evitar la muerte salta siempre. *Criterio:* test con cadena de explosiones.
- [x] **T167** (P1) La mejora de golpe ganada al matar se conserva. *Criterio:* test con golpe básico.
- [x] **T168** (P0) La intención coincide con el daño real. *Criterio:* 400 encuentros sin desajustes.
- [x] **T169** (P1) Raíces en pesados y en el jugador duran lo anunciado. *Criterio:* tests en ambos casos.
- [x] **T170** (P1) Esquivar y Espejo evitan también los efectos. *Criterio:* test con cepo y robo de luz.
- [x] **T171** (P1) Cambiazo sobre simas. *Criterio:* se rechaza y las superficies afectan a ambos.
- [x] **T172** (P0) El modo sereno solo cambia desde su selector. *Criterio:* tocar el volumen no lo altera.
- [x] **T173** (P1) Entrar en terreno dañino hiere una vez por turno. *Criterio:* test con coral y marea.
- [x] **T174** (P1) Resistencia al veneno efectiva. *Criterio:* los inmunes no pierden vida.
- [x] **T175** (P1) Oculto se rompe con consumibles ofensivos. *Criterio:* test.
- [x] **T176** (P1) Cegar cancela golpes fijados a distancia. *Criterio:* la marca desaparece.
- [x] **T177** (P2) El santuario anuncia la curación real. *Criterio:* coincide con la aplicada.
- [x] **T178** (P1) Progreso con dos pestañas. *Criterio:* se fusiona, no se pisa.
- [x] **T179** (P1) Validación estricta de partidas importadas. *Criterio:* rechaza datos imposibles con un aviso.
- [x] **T180** (P2) Copia de seguridad al importar. *Criterio:* se renueva y se rechazan las terminadas.
- [x] **T181** (P2) Silenciar conserva los volúmenes. *Criterio:* dos pulsaciones dejan todo igual.
- [x] **T182** (P2) Encender con 1 de luz se rechaza con motivo. *Criterio:* no gasta.
- [x] **T183** (P1) Previsión de daño, coste y recarga exactos en las fichas. *Criterio:* coinciden con lo que ocurre.
- [x] **T184** (P1) Halos y sombreros sin recortar en retratos. *Criterio:* captura de la selección de clase.

## Revisión 1: jugando

- [x] **T185** (P0) La luz es la decisión central. *Criterio:* en el simulador, «siempre pleno» gana al menos 10 puntos menos que gestionar el farol.
- [x] **T186** (P0) Cofres a oscuras con riesgo. *Criterio:* exige varios turnos seguidos a oscuras, con test.
- [x] **T187** (P0) Avisos fuera del tablero, de uno en uno y que se cierren al actuar. *Criterio:* captura móvil sin tapar casillas ni diálogos.
- [x] **T188** (P0) Jefes sin recortar en tablero y ficha. *Criterio:* captura de los diez jefes enteros.
- [x] **T189** (P0) Menos tedio al explorar. *Criterio:* al menos el 40 % de los turnos con enemigos a la vista y 60-110 turnos por planta normal.
- [x] **T190** (P0) Dificultad creciente entre jefes. *Criterio:* parejas de bioma parecidas y los dos finales entre los que más matan.
- [x] **T191** (P1) Los jefes no repiten siempre el mismo ataque. *Criterio:* ninguna habilidad pasa del 45 % de sus intenciones.
- [x] **T192** (P1) La oscuridad ofrece juego propio. *Criterio:* a oscuras se sabe si alguien va a golpear, aunque no quién ni cuánto.
- [x] **T193** (P1) La ficha lateral prioriza a quien más daño te va a hacer y muestra el total del turno. *Criterio:* test de la prioridad.
- [x] **T194** (P1) Pasar por suelo vacío no borra la ficha de la amenaza. *Criterio:* comprobado en navegador.
- [x] **T195** (P1) El personaje se distingue siempre. *Criterio:* contorno claro y cifra de daño fuera del cuerpo.
- [x] **T196** (P1) Una sola cifra por zona y reloj para los turnos. *Criterio:* captura con una zona de 9 casillas.
- [x] **T197** (P1) Se ve la casilla real del jefe. *Criterio:* marca en su casilla y transparencia si tapa a alguien.
- [x] **T198** (P2) Ficha de jefe con la pista arriba. *Criterio:* visible sin desplazar.
- [x] **T199** (P1) Barra de jefe con nombre, título y muescas de fase. *Criterio:* captura.
- [x] **T200** (P1) La lección de zonas usa una zona de cuatro o más casillas. *Criterio:* prueba del tutorial.
- [x] **T201** (P1) La herida del tutorial tiene una causa visible. *Criterio:* la bitácora la explica.
- [x] **T202** (P1) El tutorial enseña a bajar el farol. *Criterio:* paso para acercarse a oscuras a un dormido.
- [x] **T203** (P2) La guía del tutorial no mueve el tablero. *Criterio:* altura fija.
- [x] **T204** (P1) Las elecciones muestran la ganancia real de luz. *Criterio:* con el depósito lleno se ofrece otra cosa.
- [x] **T205** (P1) Las mejoras dicen «antes → después». *Criterio:* forja y talentos.
- [x] **T206** (P2) Daño en cifras y fórmula en segundo plano. *Criterio:* fichas en partida.
- [x] **T207** (P2) Iconos de objeto distinguibles. *Criterio:* ningún par del mismo hueco comparte dibujo y color.
- [x] **T208** (P1) Textos de intención y consejos claros. *Criterio:* plantilla con el nombre entre comillas.
- [x] **T209** (P1) La bitácora dice la causa del daño. *Criterio:* «La marea te quita 4».
- [x] **T210** (P2) Dificultad y estilo de cada clase en la selección. *Criterio:* etiqueta visible.
- [x] **T211** (P1) Tienda usable al 150 % y en móvil. *Criterio:* capturas con «Despedirse» siempre visible.
- [x] **T212** (P1) Las cifras del tablero crecen con el tamaño de texto. *Criterio:* captura al 150 %.
- [x] **T213** (P2) Barra de talentos con coste y recarga rotulados. *Criterio:* captura.
- [x] **T214** (P2) Botones táctiles de 44 px. *Criterio:* medido en navegador.
- [x] **T215** (P2) Códice con siluetas y revelado por etapas. *Criterio:* captura al empezar.
- [x] **T216** (P1) El tablero aprovecha el espacio en plantas compactas. *Criterio:* casillas al menos un 15 % mayores y puntería exacta con ratón y dedo.
- [x] **T217** (P2) «Restaurar todo» actualiza el diálogo de opciones. *Criterio:* los controles muestran los valores nuevos.
- [x] **T218** (P1) La prueba de navegador es estable. *Criterio:* diez ejecuciones seguidas en verde.
- [x] **T219** (P2) La prueba de rendimiento falla si se pasa de 8 ms. *Criterio:* código de salida distinto de cero.

## Tanda 2: rejugar y profundizar

- [x] **T220** (P1) Guardias: ocho grados de dificultad acumulativos. *Criterio:* cada grado baja las victorias del experto o las mantiene dentro del margen, y el octavo las deja por debajo de la mitad.
- [x] **T221** (P1) Ganar en un grado desbloquea el siguiente para esa clase. *Criterio:* test del progreso y selector en la elección de clase.
- [x] **T222** (P1) Faro del día. *Criterio:* misma semilla y clase para cualquiera en la misma fecha, con su mejor marca guardada.
- [x] **T223** (P1) Cámaras: salas con un problema propio (tesoro custodiado, polvorín, cisterna, nido, relicario a oscuras). *Criterio:* al menos seis tipos, conexas en 200 semillas y presentes en un tercio de las plantas o más.
- [x] **T224** (P2) Páginas del cuaderno de guardia. *Criterio:* 20 textos que se encuentran al jugar y se leen en el códice.
- [x] **T225** (P1) Medir el valor causal de talentos y objetos. *Criterio:* tabla con las 200 piezas frente a las mismas semillas.
- [ ] **T226** (P1) Corregir lo que reste victorias. *Criterio:* ninguna pieza no maldita queda por debajo de −0,5 plantas en una segunda medida.
- [x] **T227** (P2) Dos finales según cuánta luz quede al vencer. *Criterio:* textos y escena distintos.

## Revisión 2: una persona nueva

- [x] **T228** (P0) La sorpresa a oscuras vale para un solo objetivo y quedarse a oscuras atrae rondas antes. *Criterio:* las habilidades de área no doblan el daño; test de rondas.
- [x] **T229** (P0) Apagar el farol no da ventajas hasta el turno siguiente. *Criterio:* encender para leer y apagar para golpear en el mismo turno no dobla el daño.
- [x] **T230** (P0) Toda zona anunciada con un turno se puede esquivar con un paso en terreno abierto. *Criterio:* test con todos los enemigos y jefes.
- [x] **T231** (P0) Botín con las reliquias llenas en dos pasos. *Criterio:* qué cojo y luego cuál quito; nunca más de cinco opciones.
- [x] **T232** (P1) El golpe de la Pirotécnica es físico y prende. *Criterio:* hace daño normal a los inmunes al fuego.
- [x] **T233** (P1) Rasgo de la Pirotécnica exacto. *Criterio:* dice que solo cubre suelo en llamas y quemaduras.
- [x] **T234** (P1) Los jefes de las etapas 3 y 4 aguantan más que los anteriores. *Criterio:* vida creciente por etapa y letalidad entre el 5 % y el 20 %.
- [x] **T235** (P1) Consumible con la bolsa llena. *Criterio:* se ofrece cambiar, fundir o dejar.
- [x] **T236** (P1) La tienda vende reliquias con los huecos llenos. *Criterio:* tras pagar se elige cuál quitar.
- [x] **T237** (P1) Un buhonero garantizado por etapa. *Criterio:* está en la segunda planta de cada bioma.
- [x] **T238** (P1) Santuario con dos opciones comparables. *Criterio:* el bot experto elige cada una al menos el 25 % de las veces.
- [x] **T239** (P1) Saltar o embestir cuenta como moverse. *Criterio:* el Rey de los Cimientos pierde la coraza tras su salto.
- [x] **T240** (P0) Intro nunca gasta un consumible que no se ha señalado. *Criterio:* navegador, tras usar uno con ratón.
- [x] **T241** (P0) Explorar avisa y para a 40 y 20 turnos de la marea y con poca luz. *Criterio:* test; va antes al cofre visto y no gasta aceite que no cabe.
- [x] **T242** (P0) Aviso «Te mata» y muerte explicada. *Criterio:* ataque, daño, vida que quedaba y tres últimos golpes en el final.
- [x] **T243** (P1) Previsión con choque, escudo y estados. *Criterio:* coincide con lo que ocurre.
- [x] **T244** (P1) Dormidos a la vista no bloquean los paseos. *Criterio:* explorar sigue si nadie está alerta; «Aún no conoces el camino».
- [x] **T245** (P1) Alcances y modificadores explicados en la ficha. *Criterio:* alcance en casillas, mojado y lento reflejados.
- [x] **T246** (P1) Indicador de iluminación propia. *Criterio:* «A oscuras» o «Iluminado por…», y la bitácora no nombra lo que no se ve.
- [x] **T247** (P1) No gastar en vacío. *Criterio:* confirmar dos veces una habilidad de daño sin objetivos; marca de consumible gratis.
- [x] **T248** (P2) Panel lateral con indicio de que hay más. *Criterio:* captura a 1280×800.
- [x] **T249** (P1) Teclas de consumibles rotuladas y anuncios legibles. *Criterio:* «una casilla a la izquierda», sin duplicados.
- [x] **T250** (P1) Tutorial y textos corregidos. *Criterio:* todos los de la lista de la revisión, con test de puntuación doble y artículos.

## Revisión 3: fallos del motor reproducidos

- [x] **T251** (P0) La bolsa nunca pasa de seis. *Criterio:* recoger algo con una elección abierta desvía a «¿qué dejas?».
- [x] **T252** (P0) Embestir acaba junto al objetivo también en diagonal. *Criterio:* test con (2,2), (3,1) y (4,0).
- [x] **T253** (P0) Atraer siempre acerca. *Criterio:* test con objetivos fuera de línea.
- [x] **T254** (P0) El cofre abisal da botín de oscuridad con cualquier farol. *Criterio:* salen abisales con luz.
- [x] **T255** (P0) Las zonas descentradas alcanzan a su víctima aunque haya tinta. *Criterio:* test con tinta alrededor.
- [x] **T256** (P0) Recargar tras un salto gratis no cambia el daño del suelo. *Criterio:* partida viva y recargada iguales.
- [x] **T257** (P0) Subir la vida máxima da esa vida siempre. *Criterio:* igual en viva y recargada.
- [x] **T258** (P1) La luz de un aliado que caduca se apaga. *Criterio:* test de visión.
- [x] **T259** (P1) Las mejoras de aliados valen para los presentes. *Criterio:* el ánima crece al aprender Vínculo.
- [x] **T260** (P1) La tienda no vende lo que ya tienes. *Criterio:* desaparece de la venta.
- [x] **T261** (P1) El texto de la Salina dice la verdad. *Criterio:* a quién hiere la sal.
- [x] **T262** (P1) No se golpea a los muertos. *Criterio:* un crítico por enemigo vivo.
- [x] **T263** (P1) Esquivar el Reclamo evita el arrastre. *Criterio:* test.
- [x] **T264** (P1) Los gatillos de talento conocen al objetivo desplazado y a los de las novas. *Criterio:* la Aguja imantada marca tras empujar.
- [x] **T265** (P1) «A la vista» llega a todo lo que se ve. *Criterio:* Trueno enlatado a nueve casillas.
- [x] **T266** (P1) La Tinta de la fosa hace efecto con poca luz. *Criterio:* test con 15 de luz.
- [x] **T267** (P1) Rodar cuenta como moverse. *Criterio:* condición «acabas de moverte» y «lento».
- [x] **T268** (P1) Un jefe no repite ataque al cambiar de fase. *Criterio:* test con el Ama de Llaves.
- [x] **T269** (P2) «Volver» devuelve al mismo menú. *Criterio:* igualdad exacta.
- [x] **T270** (P2) Hablar con el buhonero no cambia si te has movido. *Criterio:* «lento» sigue contando.
- [x] **T271** (P2) Cambiazo recoge lo que hay debajo. *Criterio:* test.
- [x] **T272** (P2) Lo dejado en el suelo cae en su sitio y se vuelve a ofrecer. *Criterio:* test.
- [x] **T273** (P2) Llamada con cuatro aliados no cobra. *Criterio:* impedimento con motivo.
- [x] **T274** (P2) El botín no queda dentro de una sima. *Criterio:* cae al borde.
- [x] **T275** (P2) El Autómata de prensa se describe como es. *Criterio:* texto.

## Revisión 4: Arponera, Buzo, Contrabandista y Médium

- [x] **T276** (P0) Abrir un cofre a oscuras cuesta algo que no es esperar. *Criterio:* basta un turno a oscuras, pero lo que lo guardaba acude; test.
- [x] **T277** (P0) El farol se cambia una vez por turno. *Criterio:* no se puede encender, leer y apagar en el mismo turno.
- [x] **T278** (P0) Matar a oscuras no devuelve más luz. *Criterio:* mismas ascuas; el bot «siempre a oscuras» gana al menos 10 puntos menos que el que gestiona.
- [x] **T279** (P0) Vencido el jefe, se conoce el camino a la escalera. *Criterio:* E lleva hasta ella en las 10 arenas.
- [x] **T280** (P1) La vida máxima anunciada es la real. *Criterio:* cada objeto con vida máxima cambia exactamente lo que dice en las seis clases.
- [x] **T281** (P1) El ánima vuelve entera y aguanta un combate. *Criterio:* sobrevive a la planta 1 en más de la mitad de las partidas del bot.
- [x] **T282** (P1) Mejorar Llamada mejora al aliado. *Criterio:* nivel 2 y 3 suben vida y daño.
- [x] **T283** (P1) Los aliados no «dejan de alcanzarte». *Criterio:* `falla` solo para enemigos.
- [x] **T284** (P1) Los cofres guardados dan al menos un raro. *Criterio:* tesoro y relicario, 200 semillas.
- [x] **T285** (P1) El buhonero vende aceite. *Criterio:* perlas por luz, cada vez más caro en la misma visita.
- [x] **T286** (P2) Los jefes dicen cuándo resisten un control. *Criterio:* suceso y texto.
- [x] **T287** (P0) Explorar no abandona cofres. *Criterio:* al acabar dice lo que queda.
- [x] **T288** (P0) Explorar no oscila. *Criterio:* nunca deshace el paso anterior sin motivo nuevo; el motivo de parar se ve.
- [x] **T289** (P0) Los diálogos ignoran la pulsación que venía de antes. *Criterio:* 300 ms sin aceptar elecciones permanentes.
- [x] **T290** (P1) La previsión incluye los gatillos seguros y avisa del crítico. *Criterio:* Lengua de ahogado, Plomada y Máscara de cobre.
- [x] **T291** (P1) El apuntado propone a quien amenaza antes que a los dormidos. *Criterio:* test de orden.
- [x] **T292** (P1) El tablero no salta en móvil al cambiar los estados. *Criterio:* misma posición con cero y con tres estados.
- [x] **T293** (P1) Móvil: avisos fuera de los mandos, daño del golpe, bitácora y textos sin teclas. *Criterio:* capturas a 390 px.
- [x] **T294** (P1) Las zonas fijadas de los jefes se ven siempre con luz. *Criterio:* aunque el jefe quede fuera de la vista.
- [x] **T295** (P1) Ficha propia de los aliados. *Criterio:* daño en cifras, qué hace y cuándo vuelve el ánima.
- [x] **T296** (P2) Tienda: Esc cierra y «¿qué dejas?» enseña el objeto nuevo. *Criterio:* navegador.
- [x] **T297** (P2) Las crías se explican. *Criterio:* «Se parte en dos» y ficha sin el rasgo.
- [x] **T298** (P2) Duraciones que cuentan el turno en curso. *Criterio:* el texto coincide con los turnos que quedan.
- [x] **T299** (P1) Lista de textos de la cuarta revisión. *Criterio:* todos corregidos, con prueba de que ningún identificador sale en pantalla.

## Quinta revisión

- [x] **T300** (P0) En táctil, morir junto a un enemigo lleva al final. *Criterio:* navegador táctil, que falla sin el arreglo.
- [x] **T301** (P0) El primer paso del tutorial se cumple de un toque. *Criterio:* hay camino hasta la casilla señalada al empezar.
- [x] **T302** (P0) El móvil tumbado no enseña una pantalla rota. *Criterio:* pide girarlo.
- [x] **T303** (P0) Dos pestañas no se pisan la partida. *Criterio:* la que se queda atrás se cierra y lo dice.
- [x] **T304** (P0) Todo golpe fuerte de zona tiene salida andando. *Criterio:* prueba con cada enemigo y fase.
- [x] **T305** (P1) El lector de pantalla cuenta pasos, muros y peligro. *Criterio:* cada turno amenazado dice cuánta vida se pierde.
- [x] **T306** (P1) Un jefe a oscuras avisa si te va a golpear. *Criterio:* la casilla propia sale en la zona.
- [x] **T307** (P1) Esquivar se aprende esquivando. *Criterio:* matar al enemigo no completa el paso.
- [x] **T308** (P1) El tutorial no anuncia cámaras que no tiene y avisa del ruido del cofre. *Criterio:* test y texto.
- [x] **T309** (P1) Botón para subir de guardia al ganar. *Criterio:* es el principal cuando se abre una nueva.
- [x] **T310** (P1) Aceite limitado por buhonero. *Criterio:* dos medidas.
- [x] **T311** (P1) Importar pide confirmación si hay partida. *Criterio:* dice qué se pierde.
- [x] **T312** (P1) Toque doble en combate con casillas de menos de 30 px. *Criterio:* el primero señala.
- [x] **T313** (P2) Textos ambiguos de la quinta revisión. *Criterio:* los once más confusos corregidos.
- [ ] **T314** (P1) Dar salida a las perlas en la mitad profunda. *Criterio:* al menos una compra que cambie la forma de jugar desde la planta 7.
- [ ] **T315** (P1) Guardias con reglas propias, no solo números. *Criterio:* tres guardias cambian una regla.
- [ ] **T316** (P1) Los enemigos de apoyo apoyan. *Criterio:* sus curas crecen con la planta y no se quedan quietos.
- [ ] **T317** (P2) La armadura no anula a los enemigos débiles. *Criterio:* daño mínimo proporcional, medido por guardia.
- [ ] **T318** (P2) Cambiar de fase no cancela el golpe cargado. *Criterio:* la fase nueva empieza con su golpe marcado.
- [ ] **T319** (P2) Madreperla obliga a moverse a quien ataca de lejos. *Criterio:* no se gana quieto.
- [ ] **T320** (P1) Maqueta jugable con el móvil tumbado. *Criterio:* casillas de 30 px a 844×390.
- [ ] **T321** (P1) Zonas de peligro con contraste 3:1. *Criterio:* medido en los cuatro modos de color.
- [ ] **T322** (P2) Textos apagados con contraste 4,5:1. *Criterio:* los siete medidos por la revisión.
- [ ] **T323** (P2) La bitácora sobrevive a recargar. *Criterio:* últimas 50 líneas.
