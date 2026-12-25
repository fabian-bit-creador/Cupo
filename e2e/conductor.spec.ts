import { expect, test } from '@playwright/test';
import { confirmar, hora, PATENTE, reservar } from './ayudas';

test('busca, reserva y encuentra su lugar', async ({ page }) => {
  await hora(page);
  await page.goto('/');
  await page.getByLabel('¿A dónde vas?').fill('Costanera mañana a las 18:30');
  await expect(page.getByText('Llegada a las 18:30, según lo que escribiste.')).toBeVisible();
  await page.getByRole('button', { name: 'Buscar lugares' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Costanera y Los Leones');
  await page.getByRole('link', { name: 'Parking Nueva Lyon' }).click();
  await expect(page).toHaveURL(/\/e\/nueva-lyon\?llegada=2027-01-14T18%3A30&min=120/);

  // Elegir otra plaza libre con el teclado y con el puntero.
  const libres = page.getByRole('group', { name: /Plano de/ }).getByRole('button', { pressed: false });
  const otra = (await libres.first().getAttribute('data-stall'))!;
  await libres.first().focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(`[data-stall="${otra}"]`)).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Reservar', exact: true }).click();

  await expect(page.getByText('$3.360').filter({ visible: true })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.locator('#patente-error')).toContainText('ABCD12');
  await expect(page.getByLabel('Patente del vehículo')).toBeFocused();
  await page.getByLabel('Patente del vehículo').fill('abcd-12');
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByText('Reserva confirmada')).toBeVisible();
  await expect(page.getByLabel('Comprobante')).toContainText(otra);
  await expect(page.getByLabel('Comprobante')).toContainText('Termina en 12');
  await expect(page.getByLabel('Comprobante')).not.toContainText(PATENTE);
  expect(page.url()).not.toContain(PATENTE);

  await page.reload();
  await expect(page.getByLabel('Comprobante')).toContainText(otra);
  // La plaza deja de estar libre para esa hora y vuelve al cancelar.
  await page.goto('/e/nueva-lyon?llegada=2027-01-14T19:00&min=60');
  await expect(page.locator(`[title^="${otra}, reservado"]`)).toHaveCount(1);
  await page.goto('/reservas');
  await page.getByRole('link', { name: 'Parking Nueva Lyon' }).click();
  await confirmar(page, 'Cancelar reserva', 'Cancelar reserva');
  await expect(page.getByLabel('Comprobante')).toContainText('Cancelada');
  await page.goto('/e/nueva-lyon?llegada=2027-01-14T19:00&min=60');
  await expect(page.locator(`[data-stall="${otra}"]`)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('cupo.v2.reservations'))).not.toContain(PATENTE);
});

for (const [name, now, salida] of [
  ['noche normal', '2027-01-14T23:30:00-03:00', '00:45 del día siguiente'],
  ['noche en que se adelanta el reloj', '2027-09-04T23:30:00-04:00', '01:45 del día siguiente'],
] as const)
  test(`una reserva de 23:45 termina al día siguiente: ${name}`, async ({ page }) => {
    await hora(page, now);
    const day = now.slice(0, 10);
    await page.goto(`/e/nueva-lyon?llegada=${day}T23:45&min=60`);
    await page.getByRole('link', { name: 'Reservar', exact: true }).click();
    await expect(page.getByText(salida).first()).toBeAttached();
    const pass = await reservar(page, 'nueva-lyon', `${day}T23:45`, 60);
    await expect(page.getByLabel('Comprobante')).toContainText(salida);
    await page.getByRole('button', { name: 'Ya llegué' }).click();
    // Pasa la medianoche: la caja sigue en la fecha de llegada.
    await page.clock.fastForward('01:10:00');
    await page.goto(pass);
    await confirmar(page, 'Registrar salida', 'Registrar salida');
    await expect(page.getByLabel('Comprobante')).toContainText('Salida registrada');
    await page.goto('/panel/nueva-lyon/caja');
    await expect(page.getByText('Sin reservas para el')).toBeVisible();
    await page.getByLabel('Fecha de llegada').fill(day);
    await expect(page.getByRole('row').filter({ hasText: '23:45' })).toContainText(salida);
  });

test('explica la hora que no existe', async ({ page }) => {
  await hora(page, '2027-09-04T12:00:00-04:00');
  await page.goto('/e/nueva-lyon?llegada=2027-09-05T00:30&min=60');
  await expect(page.getByText('Las 00:30 no existen ese día').filter({ visible: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reservar', exact: true })).toBeDisabled();
});

test('pide aceptar el precio si cambia mientras reserva', async ({ page, context }) => {
  await hora(page);
  await page.goto('/reservar/nueva-lyon?llegada=2027-01-13T10:30&min=60');
  await page.getByLabel('Patente del vehículo').fill(PATENTE);
  const operador = await context.newPage();
  await hora(operador);
  await operador.goto('/panel/nueva-lyon/tarifas');
  await operador.getByRole('group', { name: 'Reserva anticipada' }).getByLabel('Descuento %').fill('50');
  await operador.getByLabel('Horas de anticipación').fill('1');
  await operador.getByRole('button', { name: 'Guardar tarifas' }).click();
  await expect(operador.getByText('Tarifas guardadas')).toBeVisible();
  await expect(page.getByRole('alert').filter({ hasText: 'El precio cambió' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar reserva' })).toBeDisabled();
  await page.getByRole('button', { name: 'Aceptar $1.050' }).click();
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByLabel('Comprobante')).toContainText('$1.050');
});

test('si llega y no hay lugar recibe un plan B', async ({ page }) => {
  await hora(page);
  await reservar(page, 'nueva-lyon', '2027-01-13T09:15', 60);
  await confirmar(page, 'Llegué y no hay lugar', 'Sí, no hay lugar');
  await expect(page.getByRole('heading', { name: 'Tu plan B' })).toBeVisible();
  await expect(page.getByRole('article').first()).toContainText('de Parking Nueva Lyon');
  await page.goto('/panel/nueva-lyon');
  await expect(page.getByText('0 de 1 llegadas de hoy')).toBeVisible();
});

test('guía a la zona más cercana en un centro comercial', async ({ page }) => {
  await hora(page);
  await page.goto('/e/alto-canelo?llegada=2027-01-14T11:00&min=120');
  await page.getByLabel('¿A qué puerta vas?').selectOption({ label: 'Centro médico' });
  await expect(page.getByRole('status').filter({ hasText: 'metros de Centro médico' })).toContainText('Piso -2');
  await page.getByText('Con cargador', { exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'fila H' })).toContainText('Piso -1');
});

test('reserva para un evento a pie', async ({ page }) => {
  await hora(page);
  await page.goto('/eventos');
  await page.getByRole('link', { name: 'Festival de verano' }).click();
  await page.getByRole('link', { name: 'Entrada de autos en Carlos Dittborn' }).click();
  await expect(page.getByText('min a pie de Estadio Nacional')).toBeVisible();
  await page.getByRole('link', { name: 'Reservar', exact: true }).click();
  await page.getByLabel('Patente del vehículo').fill(PATENTE);
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByLabel('Comprobante')).toContainText('Lugar garantizado');
});

test('guarda recintos y conserva los enlaces antiguos', async ({ page }) => {
  await hora(page);
  await page.goto('/#el-golf');
  await expect(page).toHaveURL(/\/e\/el-golf$/);
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  // Espera a que quede guardado antes de cambiar de página.
  await expect(page.getByRole('button', { name: 'Guardado', exact: true })).toBeVisible();
  await page.goto('/#favoritos');
  await expect(page).toHaveURL(/\/guardados$/);
  await expect(page.getByRole('link', { name: 'Parking El Golf' })).toBeVisible();
  await page.goto('/#gestion');
  await expect(page).toHaveURL(/\/panel$/);
});

test('un destino desconocido se explica y no ejecuta HTML', async ({ page }) => {
  await hora(page);
  let dialogs = 0;
  page.on('dialog', (d) => { dialogs++; void d.dismiss(); });
  await page.goto('/buscar?q=' + encodeURIComponent('<img src=x onerror=alert(1)>'));
  await expect(page.getByText('No encontramos “<img src=x onerror=alert(1)>”')).toBeVisible();
  expect(dialogs).toBe(0);
});
