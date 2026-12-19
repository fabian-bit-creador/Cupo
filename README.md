# Cupo · Estacionamientos en Santiago

[![Pruebas de Cupo](https://github.com/fabian-bit-creador/Cupo/actions/workflows/pruebas.yml/badge.svg)](https://github.com/fabian-bit-creador/Cupo/actions/workflows/pruebas.yml)

Cupo permite buscar estacionamientos cerca de un destino en la Región Metropolitana de Chile, elegir un espacio y simular una reserva con o sin hora de salida. Cada operador puede personalizar su página, gestionar la disponibilidad, analizar la afluencia y probar descuentos.

**Prototipo para validar con conductores y operadores.** Los doce recintos, sus precios y los cupos son ficticios. No hay cobros, acceso vehicular, cuentas de empresa ni disponibilidad en vivo. Usa una patente de prueba como `ABCD12`. El repositorio es público.

![Plano de dos filas de estacionamientos y resumen de una reserva de prueba](docs/preview.webp)

## Abrir la web

Solo necesitas un navegador moderno. Puedes abrir `index.html` directamente. Para probar el almacenamiento entre pestañas y trabajar en equipo, inicia el servidor local desde la raíz del proyecto.

```sh
git clone https://github.com/fabian-bit-creador/Cupo.git
cd Cupo
python3 -m http.server 3000 --bind 127.0.0.1
```

Visita [localhost:3000](http://127.0.0.1:3000/). No necesitas una cuenta, claves externas ni instalar paquetes para usar la web.

## Recorrido de prueba

1. Abre [Explorar](http://127.0.0.1:3000/#mapa) y escribe «Voy al Estadio Nacional mañana a las 20:00». Acepta la hora sugerida. También puedes buscar por comuna, ingresar coordenadas o pulsar un punto del mapa.
2. Elige **Ver plano** y selecciona un cupo verde o usa **Ver lista**. Puedes cambiar de piso o guardar el recinto en [Favoritos](http://127.0.0.1:3000/#favoritos).
3. Revisa el precio antes de confirmar. Las ofertas no se acumulan. Si no indicas duración, verás la tarifa por minuto y podrás registrar la salida desde [Mis reservas](http://127.0.0.1:3000/#reservas) cuando llegue la hora de inicio.
4. Abre **Para empresas** en el mismo navegador. Elige el recinto y la fecha de llegada para encontrar la reserva. Cancélala desde **Mis reservas** y revisa cómo cambia el resumen.

El buscador interpreta algunas frases con reglas locales. Las distancias son en línea recta. Google Maps y Waze abren una búsqueda del sector de referencia, no del estacionamiento ficticio. La aparición en esos servicios, las recomendaciones de IA y la reserva desde terceros requieren integraciones futuras. Haz las pruebas con el vehículo estacionado.

## Herramientas de gestión

| Vista | Qué permite comprobar |
| --- | --- |
| [Reservas y caja](http://127.0.0.1:3000/#gestion) | Cupos libres ahora por piso, reservas por fecha de llegada, cancelaciones y exportación de movimientos en CSV sin patentes. |
| [Informe de afluencia](http://127.0.0.1:3000/#informes) | Comparar 7, 30, 90 o 365 días, explorar el mapa de calor por franja horaria y exportar las entradas sintéticas. |
| [Tarifas y descuentos](http://127.0.0.1:3000/#precios) | Ensayar descuentos por anticipación o baja ocupación, con fechas y horarios en Santiago. |
| Administrar cupos | Bloquear o liberar espacios manualmente. Se protegen los cupos con reservas vigentes o futuras. |
| Personalizar mi página | Modificar nombre, dirección, tarifa y promoción por duración. El enlace comparte datos comerciales básicos. |

**Cómo interpretar el dinero.** Las reservas con duración generan un monto estimado. La caja simulada suma solo salidas registradas con duración abierta y usa minutos completos. Las cancelaciones quedan fuera de ambos importes. Todos los movimientos se agrupan por fecha de llegada, aunque la salida ocurra al día siguiente. El indicador de cupos libres siempre corresponde al momento actual.

**Cómo se guardan los datos.** El historial de afluencia es sintético y reproducible. El registro de gestión se alimenta de las acciones locales y conserva hasta 1.000 reservas en este navegador. Las reservas activas de prueba pueden guardar la patente en `localStorage`. Ni el registro de caja ni los CSV la incluyen. Borra los datos del sitio para reiniciar la demo. Los recintos personalizados comparten un identificador local. Los cambios no se sincronizan entre dispositivos.

## Colaborar

- [Guía para Claude Code](CLAUDE.md) y [plan de desarrollo](docs/ROADMAP.md).
- [Informar un error](https://github.com/fabian-bit-creador/Cupo/issues/new?template=error.yml) o [proponer una mejora](https://github.com/fabian-bit-creador/Cupo/issues/new?template=mejora.yml).
- Crea una rama por tarea, incluye pruebas y abre un pull request hacia `main`. GitHub muestra una plantilla de revisión y ejecuta [las pruebas automáticas](https://github.com/fabian-bit-creador/Cupo/actions).

### Verificar cambios

Las pruebas requieren Node.js, Python 3.12 y Chromium. Desde la raíz del proyecto, en macOS o Linux, ejecuta lo siguiente.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python tests/check.py
```

En Windows puedes activar el entorno con `.venv\Scripts\Activate.ps1`. En un entorno Linux sin bibliotecas de navegador, Playwright admite `python -m playwright install --with-deps chromium`.

El comando revisa la sintaxis JavaScript, inicia un servidor temporal en la interfaz local, ejecuta pruebas de escritorio y celular y cierra el servidor. También prueba con reloj controlado una reserva de 23:45 que termina al día siguiente, incluida la noche en que Chile adelanta la hora. Las pruebas usan perfiles temporales de navegador.

## Recursos

La vista aérea y el fondo de Santiago son ilustraciones generadas para el prototipo. El mapa vectorial usa datos de [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) bajo ODbL mediante [OpenFreeMap](https://openfreemap.org/) y [OpenMapTiles](https://openmaptiles.org/). Mantén la atribución visible. Los avisos de licencia de [Lucide](assets/icons-LICENSE.txt), [Inter](assets/inter-LICENSE.txt) y [Manrope](assets/manrope-LICENSE.txt) están en `assets/`.
