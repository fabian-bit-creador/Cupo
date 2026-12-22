# Plan de desarrollo de Cupo

Esta lista ordena el trabajo pendiente. Antes de comenzar, busca una [tarea existente](https://github.com/fabian-bit-creador/Cupo/issues) o abre una [propuesta de mejora](https://github.com/fabian-bit-creador/Cupo/issues/new?template=mejora.yml). Registra allí la decisión, las pruebas y el enlace al cambio. Las prioridades son propuestas para el piloto.

## Lo que la interfaz ya permite ensayar

Todo funciona con datos ficticios en un solo navegador. Sirve para conversar con conductores, vecinos y operadores antes de construir el servicio.

- [x] Búsqueda por destino, evento y hora, con precio total y distancia a pie.
- [x] Reserva por lugar exacto o por capacidad, con tolerancia, extensión, cancelación y plan B.
- [x] Guía al lugar en recintos grandes según la puerta de destino.
- [x] Publicación de espacios de vecinos con revisión simulada y ubicación aproximada.
- [x] Panel con portería, caja, afluencia, tarifas, editor de plano y pausa por pérdida de conexión.
- [x] Reserva nocturna de 23:45 que termina al día siguiente, también cuando Chile adelanta la hora (`e2e/conductor.spec.ts`).

## 1. Validar una reserva con dos operadores

- [ ] **Probar el recorrido con portería.** Seleccionar recintos a distancia caminable de un mismo destino, verificar el acceso vehicular y definir cuántos espacios pueden apartarse. Comprobar que el encargado pueda confirmar o rechazar la solicitud antes de enviar al conductor.
- [ ] **Medir el cumplimiento.** Distinguir solicitud, confirmación, llegada, inasistencia y salida. Medir llegadas con cupo disponible sobre llegadas confirmadas y anotar cada conflicto. Comparar tiempo de búsqueda y margen por hora con días equivalentes.
- [ ] **Definir las reglas de llegada.** Acordar tolerancia, cancelaciones, salida abierta y extensión de estadía. Probar una llegada tardía, una reserva nocturna y una inasistencia. No liberar automáticamente un espacio con un vehículo dentro.

## 2. Pasar a inventario compartido

- [ ] **Servidor detrás del contrato actual.** Implementar `CupoRepository` (`src/data/repository.ts`) contra una API y elegirla en `src/data/store.tsx`. Las reglas de `src/domain` pueden ejecutarse también en el servidor.
- [ ] **Acceso y aislamiento.** Autenticar administradores y personal de acceso, limitar permisos por recinto y registrar cambios. Demostrar que una cuenta no puede leer ni modificar reservas de otro negocio.
- [ ] **Evitar reservas duplicadas.** Consultar y bloquear el espacio en una operación atómica en el servidor. Ante dos solicitudes simultáneas para el mismo cupo, aceptar una y ofrecer alternativas a la otra. Reintentar una misma solicitud no debe duplicarla.
- [ ] **Controlar la vigencia.** Registrar cuándo se actualizó el aforo y qué sistema lo informó. Suspender confirmaciones si se pierde la conexión. Un contador de barrera informa capacidad agregada. La asignación por cupo exige una fuente individual o control de portería.
- [ ] **Privacidad.** Acordar qué datos se requieren, quién los puede ver y cuándo se eliminan. Revisar la normativa chilena, la información de precios y las condiciones del piloto antes de recopilar datos de clientes.

## 3. Medir y conectar

- [ ] **Verificar a vecinos.** Definir cómo se comprueba identidad, permiso de uso y reglamento de copropiedad, y qué pasa con daños y seguros. Revisar comisión, impuestos y patente comercial con una persona especialista antes de recibir publicaciones reales.
- [ ] **Detección por plaza.** Probar cámaras en una zona pequeña, comparar con un conteo manual y medir el error antes de prometer lugares exactos.
- [ ] **Ingresos conciliados.** Separar cotizaciones, estadías verificadas, cobros, devoluciones y cierres de caja. Contrastar el total diario con los comprobantes y probar una salida al día siguiente.
- [ ] **Promociones.** Comparar ocupación y margen neto por cupo y hora entre franjas comparables. Una hora con pocas llegadas puede seguir llena.
- [ ] **Google Maps y Waze.** Sustituir las búsquedas de referencia por accesos verificados con cada operador. Probar el destino en ambos servicios. Vincular la página del recinto desde su perfil comercial cuando la categoría lo permita.
- [ ] **Asistentes de IA.** Publicar disponibilidad con vigencia y precios verificables a través de una API autorizada. Requerir confirmación del usuario y una nueva comprobación de cupo antes de reservar. Medir derivaciones efectivas a otro recinto cuando el primero esté lleno.
