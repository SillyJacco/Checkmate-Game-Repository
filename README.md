# CHECKMATE

Juego web estático de estrategia medieval inspirado en el ajedrez.

## Ejecutar

Abre `index.html` directamente en un navegador moderno.

También puedes iniciar un servidor local con:

```powershell
python -m http.server 8080
```

Después abre `http://localhost:8080`.

## Controles

- Selecciona una carta y una casilla válida para preparar su despliegue.
- Pulsa `FINALIZAR TURNO` para resolver movimientos y despliegues simultáneamente.
- Usa `BARAJAR` para sustituir las cartas pagando 1 Refuerzo.
- Pulsa `Alt+A` para abrir el panel de administración en desarrollo.

## Sonido

El juego utiliza efectos sonoros originales generados localmente con WebAudio. No reproduce música de fondo ni requiere API keys.

## Guardado

El progreso se conserva en `localStorage` bajo la clave `checkmate.progress.v1`.
