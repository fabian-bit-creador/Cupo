# Cupo, estacionamientos en Santiago

[![Pruebas de Cupo](https://github.com/fabian-bit-creador/Cupo/actions/workflows/pruebas.yml/badge.svg)](https://github.com/fabian-bit-creador/Cupo/actions/workflows/pruebas.yml)

Cupo ayuda a salir de casa sabiendo dónde estacionar. Buscas un destino, comparas el precio total y reservas un lugar en un estacionamiento, un centro comercial o la casa de un vecino. Cada recinto tiene su propia página y un panel para recibir las reservas.

**Prototipo para validar con conductores y operadores.** Los recintos, eventos, precios y lugares son ficticios. No hay cobros, cuentas, acceso vehicular ni disponibilidad en vivo. Usa una patente de prueba como `ABCD12`. El repositorio es público.

![Página de un centro comercial con su plano, el recorrido al lugar elegido y el precio total](docs/preview.webp)

## Abrir la web

Necesitas Node.js 20.9 o superior.

```sh
git clone https://github.com/fabian-bit-creador/Cupo.git
cd Cupo
npm install
npm run dev
```

Visita [localhost:3000](http://localhost:3000/). Usa `localhost` y no `127.0.0.1`: Next.js bloquea los recursos de desarrollo desde otros orígenes. No necesitas claves ni una cuenta.

## Qué problema resuelve cada parte

| Problema | Qué hace Cupo | Dónde probarlo |
| --- | --- | --- |
| No sé si habrá lugar cuando llegue | Reserva para una hora, con tolerancia visible | `/buscar` |
| En el centro comercial doy vueltas | Pregunta a qué puerta vas y muestra piso, fila y recorrido | `/e/alto-canelo` |
| En los eventos no hay dónde dejar el auto | Lugares a pie del recinto, con horario y precio para toda la función | `/eventos` |
| No sé cuánto voy a pagar | Total antes de confirmar. Si cambia, hay que aceptarlo de nuevo | `/reservar/nueva-lyon` |
| Llegué y estaba lleno | Se informa desde la reserva y aparece un plan B a la misma hora | `/reservas` |
| Tengo un espacio que no uso | Publicación con ubicación aproximada, revisión y cálculo de ingresos | `/ofrecer` |

## Panel del recinto

Está en `/panel`, sin inicio de sesión porque es una demostración.

| Sección | Qué permite |
| --- | --- |
| Portería | Buscar por código, registrar llegadas, salidas, inasistencias y llegadas sin lugar. Mide cuántas personas que llegaron tenían su lugar. |
| Reservas y caja | Resumen por fecha de llegada y CSV sin patentes. |
| Afluencia | Entradas simuladas por hora y día, con acceso directo a crear un descuento en el horario tranquilo. |
| Tarifas | Descuentos por baja demanda o anticipación, y minutos de tolerancia. |
| Lugares | Editor de pisos, filas, lugares accesibles y cargadores, o cantidad de lugares fuera de uso si se reserva por capacidad. |
| Página y conexión | Dirección pública del recinto y fuente de disponibilidad. Si se corta la conexión, se pausan las reservas nuevas. |

Un recinto puede garantizar **capacidad** (un lugar, sin decir cuál) o mostrar el **lugar exacto** en un plano. Lo segundo solo tiene sentido si se sabe qué plazas están ocupadas.

**Cómo interpretar el dinero.** Una reserva con hora de salida tiene un monto estimado. La caja simulada suma solo salidas registradas y usa minutos completos. Las canceladas y los ejemplos quedan fuera. Todo se agrupa por fecha de llegada, aunque la salida sea al día siguiente.

**Cómo se guardan los datos.** Todo queda en `localStorage`, con claves `cupo.v2.`, y no se sincroniza entre dispositivos. La patente se borra al cerrar la reserva. Las reservas hechas con la versión anterior (`cupo.v1.`) no se migran ni se borran.

## Cómo está organizado

```
src/domain/      Reglas puras: tiempo, disponibilidad, precios, estados, plano, búsqueda
src/data/        Datos de ejemplo, contrato CupoRepository y su versión en localStorage
src/components/  Interfaz por tema: search, plan, venue, host, panel, shell, ui
src/app/         Rutas de Next.js: (sitio) para conductores y panel para recintos
e2e/             Recorridos en navegador, accesibilidad y pantallas angostas
```

Los componentes nunca escriben en el almacenamiento: usan la interfaz `CupoRepository` de `src/data/repository.ts`. Para pasar a un servidor real se escribe otra implementación y se cambia en `src/data/store.tsx`. Las reglas y las pantallas se mantienen.

## Verificar cambios

```sh
npx playwright install chromium   # solo la primera vez
npm run check
```

`check` ejecuta ESLint, TypeScript, las pruebas de reglas con Vitest, la compilación y los recorridos con Playwright. Por separado: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` y `npm run e2e` (necesita la compilación). Para probar un sitio ya publicado, `BASE_URL=https://… npm run e2e`.

## Colaborar

- [Guía para Claude Code](CLAUDE.md) y [plan de desarrollo](docs/ROADMAP.md).
- [Informar un error](https://github.com/fabian-bit-creador/Cupo/issues/new?template=error.yml) o [proponer una mejora](https://github.com/fabian-bit-creador/Cupo/issues/new?template=mejora.yml).
- Crea una rama por tarea, incluye pruebas y abre un pull request hacia `main`.

## Recursos

La vista aérea y la cordillera son ilustraciones generadas para el prototipo. El mapa vectorial usa datos de [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) bajo ODbL mediante [OpenFreeMap](https://openfreemap.org/) y [OpenMapTiles](https://openmaptiles.org/). Mantén la atribución visible. Las licencias de [Lucide](docs/licencias/lucide.txt) y [Overpass](docs/licencias/overpass.txt) están en `docs/licencias/`.
