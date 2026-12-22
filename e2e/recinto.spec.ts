import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { confirmar, hora, PATENTE, reservar } from './ayudas';

test('portería recibe, y los ejemplos no suman a la caja', async ({ page }) => {
  await hora(page);
  await reservar(page, 'nueva-lyon', '2027-01-13T09:15', 60);
  const code = (await page.getByLabel('Comprobante').textContent())!.match(/CU-\w{4}/)![0];
  await page.goto('/panel/nueva-lyon');
  await page.getByRole('button', { name: 'Cargar llegadas de ejemplo' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'EJ-' })).toHaveCount(5);
  await page.getByLabel('Buscar una reserva').fill('12');
  const mine = page.getByRole('listitem').filter({ hasText: code });
  await expect(mine).toContainText('Patente termina en 12');
  await mine.getByRole('button', { name: 'Llegó', exact: true }).click();
  await expect(mine.getByText('En el recinto')).toBeVisible();
  await page.clock.fastForward('00:45:00');
  await mine.getByRole('button', { name: 'Registrar salida' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Registrar salida' }).click();
  await page.getByLabel('Buscar una reserva').fill('');
  const sample = page.getByRole('listitem').filter({ hasText: 'EJ-' }).filter({ has: page.getByRole('button', { name: 'No llegó' }) }).first();
  await sample.getByRole('button', { name: 'No llegó' }).click();
  await expect(page.getByText('1 de 1 llegadas de hoy')).toBeVisible();

  await page.goto('/panel/nueva-lyon/caja');
  await expect(page.getByText('1 salida registrada')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descargar CSV' }).click()]);
  expect(file.suggestedFilename()).toBe('cupo-nueva-lyon-2027-01-13.csv');
  const csv = await readFile(await file.path(), 'utf8');
  expect(csv).toContain(code);
  expect(csv).not.toContain('EJ-');
  expect(csv).not.toContain(PATENTE);
});

test('edita el plano y el conductor lo ve', async ({ page }) => {
  await hora(page);
  await page.goto('/panel/bellas-artes/lugares');
  await page.getByRole('button', { name: 'Agregar fila' }).click();
  await expect(page.getByText('Tienes cambios sin guardar')).toBeVisible();
  await page.getByRole('button', { name: 'Guardar plano' }).click();
  await expect(page.getByText('60 lugares en 2 pisos')).toBeVisible();
  const stall = (await page.locator('[data-stall][aria-label*="libre"]').first().getAttribute('data-stall'))!;
  await page.locator(`[data-stall="${stall}"]`).click();
  await expect(page.locator(`[data-stall="${stall}"]`)).toHaveAttribute('aria-label', new RegExp('bloqueado'));
  await page.goto('/e/bellas-artes');
  await expect(page.locator('[title^="E01"], [data-stall="E01"]')).toHaveCount(1);
  await expect(page.locator(`[title^="${stall}, bloqueado"]`)).toHaveCount(1);
  await page.goto('/panel/bellas-artes/lugares');
  await confirmar(page, 'Volver al plano original', 'Volver al original');
  await expect(page.getByText('48 lugares en 2 pisos')).toBeVisible();
});

test('un corte de conexión detiene las ventas', async ({ page }) => {
  await hora(page);
  await page.goto('/panel/manuel-montt/pagina');
  await page.getByRole('button', { name: 'Simular corte de conexión' }).click();
  await expect(page.getByText('Reservas en pausa').first()).toBeVisible();
  await page.goto('/e/manuel-montt');
  await expect(page.getByText('El recinto no está enviando datos')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reservar', exact: true })).toBeDisabled();
});

test('del horario tranquilo a un descuento', async ({ page }) => {
  await hora(page);
  await page.goto('/panel/nueva-lyon/afluencia');
  await page.getByRole('link', { name: /Crear descuento de/ }).click();
  await expect(page).toHaveURL(/tarifas\?desde=\d+&hasta=\d+/);
  const [, desde, hasta] = page.url().match(/desde=(\d+)&hasta=(\d+)/)!;
  await expect(page.getByLabel('Desde', { exact: true })).toHaveValue(desde!);
  await expect(page.getByLabel('Hasta', { exact: true })).toHaveValue(hasta!);
  await page.getByLabel('Hasta', { exact: true }).selectOption('1');
  await page.getByRole('button', { name: 'Guardar tarifas' }).click();
  await expect(page.getByText('Debe ser posterior al inicio.')).toBeVisible();
});

test('un vecino publica, se aprueba y aparece en la búsqueda', async ({ page }) => {
  await hora(page);
  await page.goto('/ofrecer/publicar');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByLabel('Nombre para mostrar')).toBeFocused();
  await page.getByLabel('Nombre para mostrar').fill('Patio <b>azul</b>');
  await page.getByLabel('Sector').fill('Estadio Nacional');
  await page.getByLabel('Calles cercanas').fill('Los Aromos 1234');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText('No escribas la numeración')).toBeVisible();
  await page.getByLabel('Calles cercanas').fill('Los Aromos con Maratón');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Precio por hora, en pesos').fill('900');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Soy dueño del espacio').check();
  await page.getByRole('button', { name: 'Enviar a revisión' }).click();
  await expect(page.getByText('En revisión')).toBeVisible();
  await page.goto('/buscar?q=estadio+nacional&llegada=2027-01-13T18:00&min=60');
  await expect(page.getByRole('article').first()).toBeVisible();
  await expect(page.getByRole('link', { name: 'Patio <b>azul</b>' })).toHaveCount(0);
  await page.goto('/ofrecer');
  await page.getByRole('button', { name: 'Simular aprobación' }).click();
  await expect(page.getByText('Publicado', { exact: true })).toBeVisible();
  await page.goto('/buscar?q=estadio+nacional&llegada=2027-01-13T18:00&min=60');
  await page.getByRole('link', { name: 'Patio <b>azul</b>' }).click();
  await page.getByRole('link', { name: 'Reservar', exact: true }).click();
  await page.getByLabel('Patente del vehículo').fill(PATENTE);
  await page.getByRole('button', { name: 'Confirmar reserva' }).click();
  await expect(page.getByLabel('Comprobante')).toContainText('$900');
});
