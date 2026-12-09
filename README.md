# Checkmate-Game-Repository

Juego web estático de estrategia medieval por turnos, inspirado en el ajedrez.

## Ejecutar

Abre `index.html` directamente en un navegador moderno.

También puedes iniciar un servidor local:

```powershell
python -m http.server 8080
```

Después abre `http://localhost:8080`.

## Sistema actual

- Tablero de 8 filas y 16 columnas.
- Turnos alternados entre jugador e IA.
- Despliegue del jugador únicamente en las dos primeras columnas.
- Cartas aleatorias, descarte, reposición y barajado.
- Barajar cuesta exactamente 3 Refuerzos.
- Descartar una carta otorga 0.5 Refuerzos.
- Victoria al eliminar todas las piezas enemigas.
- Dragón con fases alternadas de movimiento diagonal y ataque.
- Arquero con modos POSICIÓN y APUNTAR.
- Piezas recién desplegadas protegidas hasta el siguiente turno de su propietario.

## Controles

- Selecciona una carta y una casilla válida de las dos primeras columnas para desplegar.
- Selecciona una pieza propia para moverla o capturar.
- Pulsa `FINALIZAR TURNO` para iniciar el turno enemigo.
- Pulsa `Alt+A` para abrir el panel de administración en desarrollo.

## Sonido

Los efectos sonoros se generan localmente con WebAudio. No hay música de fondo ni API keys externas.

## Guardado

El progreso se conserva en `localStorage` bajo `checkmate.progress.v1`.

## Pruebas

Ejecuta las reglas automatizadas con:

```powershell
node tests/combat_rules.test.js
```
