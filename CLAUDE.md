# Guía de colaboración en Cupo

Cupo es un prototipo web en español de Chile para reservar estacionamientos y gestionar recintos. Lee [README.md](README.md) para conocer los recorridos y [docs/ROADMAP.md](docs/ROADMAP.md) para elegir una tarea. La prioridad del piloto es que una reserva se traduzca en un lugar disponible al llegar.

## Inicio rápido

- `npm install` y `npm run dev`. Visita `http://localhost:3000/` (con `127.0.0.1` la página no reacciona en desarrollo).
- Next.js 16 con App Router, React 19, TypeScript estricto y Tailwind 4. La documentación exacta de esta versión está en `node_modules/next/dist/docs/`: consúltala antes de usar una API de Next.js.
- `npm run check` corre todo. Para iterar: `npm test` (reglas, un segundo) y `npm run build && npm run e2e -- conductor` (un archivo de recorridos).
- Patente de prueba: `ABCD12`. Las claves del navegador empiezan con `cupo.v2.`.

## Dónde modificar cada función

| Carpeta | Responsabilidad |
| --- | --- |
| `src/domain/` | Reglas puras y probadas. No importa React, `window` ni `src/data` (lo exige ESLint). `time` (Santiago), `availability`, `pricing`, `reservations` (estados y caja), `layout` (plano y recorrido), `search`, `host`, `history`, `csv`. |
| `src/data/` | `venues`, `events` y `places` son datos ficticios. `repository.ts` es el contrato de datos. `local-repository.ts` lo cumple con `localStorage` y bloqueos entre pestañas. `store.tsx` entrega los datos a React. |
| `src/components/` | `ui` (botones, campos, avisos), `shell` (navegación), `search`, `plan` (plano único para elegir, guiar y editar), `venue`, `host` (vecinos) y `panel`. |
| `src/app/` | Rutas. Las páginas son delgadas: metadatos y un componente. `(sitio)` es para conductores y `panel` para recintos. |
| `src/app/globals.css` | Colores, tipografía y temas. Usa los nombres de ahí, no valores sueltos. |
| `e2e/` | `conductor`, `recinto` y `calidad` (accesibilidad, 320, 390 y 1366 px, temas claro y oscuro). |

Patrones que conviene mantener:

- `useLive()` entrega hora y datos juntos. Es `null` en el servidor y en la primera pintura: muestra `Loading` y no uses `Date.now()` al dibujar.
- La búsqueda vive en la dirección (`llegada`, `min`, `q`, `lugar`, `evento`). Así se puede compartir y volver atrás.
- Un componente que usa `useSearchParams` va dentro de `<Suspense>`.
- El color lima marca lugar libre y va solo sobre asfalto. El azul marca acciones. Libre, elegido y ocupado se distinguen también por forma.

## Reglas del producto que deben seguir cubiertas

1. Usa `America/Santiago` para las fechas que ve el usuario y `es-CL` para los importes en CLP. Verifica cambios de día y de horario de verano. Una hora que no existe se rechaza con explicación. Una hora repetida toma la primera.
2. Una reserva tiene un inicio y un fin opcional. El intervalo excluye el instante final. Sin duración, sigue ocupando hasta registrar salida o cancelar. La disponibilidad se comprueba de nuevo al confirmar. Plano, lista, contador y búsqueda usan la misma función `availability`.
3. El precio debe estar visible antes de confirmar. Aplica solo la mayor promoción elegible. Si cambia la cotización, pide aceptar el nuevo precio. Las reglas nuevas no modifican reservas confirmadas.
4. Distingue el histórico sintético de los movimientos locales. Las estimaciones, los ejemplos y las canceladas no suman a la caja. Se concilia por fecha de llegada, no de salida.
5. Los recintos y eventos son ficticios y el panel no tiene autenticación. Preserva las advertencias y el `noindex`. No ofrezcas pagos, rutas a accesos inventados ni disponibilidad real. El almacenamiento local no garantiza exclusión entre personas.
6. Un recinto por capacidad promete un lugar, nunca una plaza concreta. Si pierde la conexión, no se venden reservas nuevas y las hechas se conservan.
7. La ubicación de un vecino es aproximada en búsquedas, mapa y página. No pidas ni muestres la numeración.
8. Trata los nombres, direcciones y parámetros como datos no confiables. React los escapa: no uses `dangerouslySetInnerHTML` con ellos. Los CSV pasan por `toCsv`. Mantén las patentes fuera de enlaces, estadísticas, caja, CSV y capturas. Evita secretos en el código.

## Preparar una contribución

- Revisa `git status` y la tarea. Trabaja en una rama acotada, por ejemplo `feat/ventana-llegada`. Conserva los cambios de otros colaboradores.
- Una regla nueva va en `src/domain` con su prueba. Un recorrido nuevo va en `e2e` y busca elementos por rol y etiqueta. Una ruta nueva se agrega a `RUTAS` en `e2e/calidad.spec.ts`.
- Escribe la interfaz en segunda persona, con frases cortas y verbos concretos. El botón y su confirmación usan la misma palabra.
- Ejecuta `npm run check` y `git diff --check`. Explica qué verificaste, qué quedó pendiente y si se necesita migrar datos. Actualiza los documentos cuando cambie el comportamiento.
- Abre una solicitud de integración hacia `main` con la plantilla de GitHub. La guía no concede permisos de escritura.
