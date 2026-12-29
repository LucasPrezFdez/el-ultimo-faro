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
