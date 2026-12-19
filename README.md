# Cupo · Estacionamientos en Santiago

Demo navegable en español de Chile. Los recintos, cupos, horarios y valores son de ejemplo. La vista aérea y el fondo de Santiago son imágenes generadas para el prototipo. Cupo es un nombre de trabajo.

![Vista de la reserva en Cupo](docs/preview.webp)

## Probar la demo

Abre index.html en un navegador con JavaScript o inicia un servidor local desde esta carpeta con `python3 -m http.server 3000 --bind 127.0.0.1` y visita http://127.0.0.1:3000.

- Pulsa Explorar o Mapa de cupos para buscar por comuna y comparar precios según la duración elegida. Los indicadores del plano corresponden al piso activo.
- Usa el plano interactivo o Ver lista para elegir un cupo. En Tu reserva, modifica la duración y prueba la reserva con ABCD12. Revisa o cancela en Mis reservas.
- Usa el corazón para guardar tus recintos en Favoritos. En un celular, abre el menú superior para acceder a tus reservas, favoritos o herramientas para empresas.
- En Para empresas puedes personalizar un recinto y bloquear cupos libres. La opción Compartir incluye la configuración comercial en el fragmento de la URL. Úsala solo para información pública. Una URL privada no otorga permisos de acceso.
- Los favoritos, las reservas de prueba y los bloqueos se almacenan en localStorage. Si el navegador rechaza el almacenamiento solo se mantienen mientras la página siga cargada. Borra los datos del sitio para restablecerlo.

## Alcance

HTML, CSS y JavaScript sin servidor de aplicación ni dependencias externas en tiempo de ejecución. Las configuraciones personalizadas emplean el mismo recinto de prueba local. Los autos de la foto son fijos y los pisos aprovechan una misma imagen. Los controles de empresa están abiertos para poder probarlos. Evita usar datos personales reales.

Antes de operar con clientes se requiere un inventario central con bloqueo de reservas simultáneas, autenticación, permisos, manejo de vencimientos, sincronización con portería o sensores y revisión del tratamiento de patentes, precios y condiciones del servicio. La demo no recibe pagos, no envía mensajes y no opera barreras.

## Archivos

- index.html, style.css, app.js e icons.js componen la interfaz.
- En app.js, venues define los recintos y getSpaces asocia las posiciones del plano con el estado local.
- assets contiene la ilustración, el logotipo y las licencias de las fuentes Inter y Manrope y de los iconos de Lucide.

## Red metropolitana e informes

- Entra a #mapa para abrir el buscador. Prueba «Voy al Estadio Nacional mañana a las 20:00» y acepta la hora sugerida. El análisis de texto es local y limitado. No se envían consultas a una IA. También admite coordenadas decimales de la zona en orden latitud, longitud o selección sobre el mapa. Las distancias son orientativas en línea recta.
- El mapa reúne doce recintos ficticios con coordenadas aproximadas. Las agrupaciones con + suman sus cupos libres. Los enlaces de Google Maps apuntan a hitos del sector, ya que los estacionamientos son ficticios. La opción de tarifas está desactivada inicialmente. Siempre se muestra el cobro por minuto o una estimación antes de confirmar.
- En #informes elige el recinto, la fecha final y el período de análisis. El CSV contiene entradas de prueba por día y bloques de dos horas en horario de Santiago. El histórico sintético no se recalcula con las reservas simuladas. Las reservas locales y los cupos actuales se muestran aparte.
- En #precios puedes modificar la anticipación, el descuento y la franja horaria de baja demanda. La comparación de ocupación incluye autos fijos, bloqueos y reservas incompatibles. Se usa la mayor rebaja válida, sin acumulación. Las reglas se guardan en localStorage, no se comparten por URL.
- red.js contiene la red, el mapa y la lógica de reserva. informes.js genera datos de demostración, gráficos y controles de tarifas. Las reservas con duración bloquean un intervalo estimado. Las de salida abierta son conservadoras, impiden superposiciones posteriores hasta registrar salida o cancelar. Falta implementar llegada verificada, tolerancia, extensiones y liberación por inasistencia para operar con clientes.
- Los cupos se simulan con los vehículos de la imagen, asignaciones ilustrativas por recinto y horizonte de llegada, bloqueos y reservas locales. No son predicciones ni inventario conectado. La demo solicita no indexarse para evitar que se confunda con oferta comercial real.

## Mapa y licencias

El mapa vectorial de assets/santiago.svg se generó con datos de © OpenStreetMap contributors (https://www.openstreetmap.org/copyright) bajo ODbL, a través de OpenFreeMap (https://openfreemap.org/) y el esquema de OpenMapTiles (https://openmaptiles.org/). Conserva la atribución visible al distribuirlo.



## Verificación

Inicia el servidor local en el puerto 3000. Para correr las pruebas de navegación instala Playwright para Python en un entorno virtual y asegúrate de tener Chromium disponible. Luego ejecuta desde la raíz del proyecto

    python -m pip install playwright
    python -m playwright install chromium
    python tests/smoke.py

El script usa Chromium del sistema cuando está disponible y acepta BASE_URL para cambiar la dirección de prueba. Comprueba la selección de cupos, favoritos, reservas, búsqueda, descuentos, administración y exportación a CSV a 1366, 390 y 320 píxeles de ancho. Usa datos sintéticos y almacenamiento temporal del navegador.
