# Checkmate-Game-Repository

Juego web estático de estrategia medieval por turnos, inspirado en el ajedrez.

El ZIP descargable es un archivo binario: no se abre en el editor de texto. Descárgalo y extrae su contenido para acceder al juego y a estas instrucciones.

## Jugar en línea

El juego se publica en [GitHub Pages](https://sillyjacco.github.io/Checkmate-Game-Repository/). Cada cambio enviado a `main` inicia una nueva publicación.

## Descargar e instalar

- **PC con Windows:** extrae el ZIP y haz doble clic en `Crear acceso directo Checkmate.bat` para colocar un acceso directo con nombre e icono en el Escritorio. Ábrelo para iniciar el juego. En Microsoft Edge o Google Chrome, selecciona **Instalar Checkmate** cuando aparezca o elige **Instalar esta aplicación** en el menú del navegador para añadirla como aplicación independiente.
- **Otros PC (macOS/Linux):** el ZIP también se puede extraer en esos equipos. Para instalarlo como aplicación, publica los archivos en un alojamiento HTTPS y usa la opción de instalación de Chrome o Edge; el acceso directo `.bat` solo funciona en Windows.
- **Móvil:** publica los archivos extraídos en un alojamiento web con HTTPS y abre la dirección en el navegador. En Android, elige **Instalar aplicación** o **Añadir a pantalla de inicio**; en iPhone/iPad, usa Compartir → **Añadir a pantalla de inicio**. El ZIP se puede descargar en móviles, pero algunos navegadores no ejecutan juegos abiertos directamente desde archivos locales.

La aplicación instalada usa el nombre y el icono de Checkmate y guarda en caché los archivos del juego para abrirlo sin conexión después de la primera carga. Para iniciar la copia local en Windows se usa PowerShell, incluido con Windows:

```powershell
.\Iniciar Checkmate.bat
```

Usa `Detener Checkmate.bat` para cerrar el servidor local cuando termines.

El tablero se puede desplazar horizontalmente en pantallas estrechas; las cartas de despliegue tienen una fila desplazable y los controles respetan las áreas seguras de teléfonos con muesca.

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
