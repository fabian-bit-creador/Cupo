# Guía de colaboración en Cupo

Cupo es un prototipo web en español de Chile para probar reservas de estacionamientos y herramientas de gestión por recinto. Lee [README.md](README.md) para conocer los recorridos y [docs/ROADMAP.md](docs/ROADMAP.md) para elegir una tarea. La prioridad del piloto es que una reserva se traduzca en un cupo disponible al llegar.

## Inicio rápido

- Desde la raíz, ejecuta `python3 -m http.server 3000 --bind 127.0.0.1` y visita `http://127.0.0.1:3000/`. La web es estática, sin compilación, paquetes de ejecución ni servidor de negocio.
- Usa `#mapa`, `#reservas`, `#favoritos`, `#gestion`, `#informes` y `#precios` para probar vistas concretas. La portada corresponde al plano del primer recinto.
- Para probar una reserva usa `ABCD12`. La gestión se abre en **Para empresas**. Las claves del navegador empiezan con `cupo.v1.`.
- Para preparar las pruebas, instala `python -m pip install -r tests/requirements.txt` y `python -m playwright install chromium` dentro de un entorno virtual. Necesitas Node.js en el PATH. Corre `python tests/check.py` desde la raíz. Para un servidor ya iniciado, `BASE_URL=http://127.0.0.1:3000/ python tests/smoke.py` o `tests/reserva_nocturna.py`.

## Dónde modificar cada función

Los scripts son clásicos, comparten el ámbito global y se cargan en el orden de `index.html`. El arranque ocurre después de cargarlos. Evita declarar dos veces el mismo nombre global.

| Archivo | Responsabilidad |
| --- | --- |
| `index.html` y `style.css` | Estructura, diálogo nativo, diseño oscuro, controles táctiles y adaptación móvil. |
| `icons.js` y `assets/` | Iconos, tipografías, fondos y mapa vectorial local. Conserva licencias y atribuciones. |
| `app.js` | Estado compartido, `getSpaces`, plano y lista, navegación por fragmentos, favoritos, bloqueos y delegación de eventos en `handlers`. |
| `red.js` | Catálogo ampliado, mapa, sugerencias de hora, `quote`, reservas y salidas. La posición en `places` se corresponde con el índice del recinto en `venues`. |
| `informes.js` | Histórico sintético, filtros, mapa de calor y configuración de descuentos. |
| `gestion.js` | Registro local sin patentes, resumen por fecha de llegada, cálculo al salir y exportación CSV compartida. |
| `tests/` | `check.py` verifica sintaxis, inicia el servidor temporal y ejecuta cada recorrido. `smoke.py` recorre la interfaz con Playwright. `reserva_nocturna.py` usa reloj controlado para una reserva de 23:45 que termina al día siguiente, también en el cambio al horario de verano. |

## Reglas del producto que deben seguir cubiertas

1. Usa `America/Santiago` para las fechas que ve el usuario y `es-CL` para los importes en CLP. Verifica cambios de día y de horario de verano si cambias el manejo del tiempo.
2. Una reserva tiene un inicio y un fin opcional. El intervalo con hora de salida excluye el instante final. Sin duración, sigue bloqueando hasta registrar salida o cancelar. Verifica los solapamientos y los bloqueos antes de confirmar. Mantén alineados plano, lista, contador y búsqueda.
3. El precio debe estar visible antes de confirmar. Aplica solo la mayor promoción elegible. Si cambia la cotización durante la reserva, pide revisar el nuevo precio. Las reglas nuevas no modifican las reservas ya confirmadas.
4. Distingue el histórico sintético de los movimientos locales. Una cancelación libera el cupo y excluye el importe. No sumes estimaciones a caja. Selecciona la fecha de llegada, no la de salida, para conciliar el registro.
5. La demo usa recintos ficticios y paneles sin autenticación. Preserva las advertencias y el `noindex`. No ofrezcas pagos, rutas a accesos inventados ni disponibilidad real. El almacenamiento local no garantiza exclusión entre clientes.
6. Trata los nombres, direcciones y fragmentos de URL como datos no confiables. Usa `textContent` o `esc` antes de interpolar HTML y codifica los parámetros de enlaces. Mantén las patentes fuera de enlaces, estadísticas, caja, CSV y capturas públicas. Evita secretos en código o en el navegador.

## Preparar una contribución

- Revisa `git status` y la tarea. Trabaja en una rama acotada, por ejemplo `feat/ventana-llegada`. Conserva los cambios de otros colaboradores.
- Añade una prueba que reproduzca el problema o demuestre el comportamiento nuevo. Usa atributos `data-do` y etiquetas accesibles estables. Si cambias el diseño, revisa 320, 390 y 1366 px, foco de teclado y desplazamiento del plano.
- Ejecuta `python tests/check.py` y `git diff --check`. Explica qué verificaste, qué quedó pendiente y si se necesita migrar datos. Actualiza los documentos cuando cambie el comportamiento.
- Abre una solicitud de integración hacia `main` con la plantilla de GitHub. No se requieren claves de Anthropic para leer esta guía. La guía no concede permisos de escritura ni instala una integración automática.
